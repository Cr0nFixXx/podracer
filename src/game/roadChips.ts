import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mulberry32, type Sample } from './trackBuilder';
import { rockGeometry } from './decorGeo';
import { canScatter } from './roadBed';
import { surfacePalette, SURF, SURFACES } from './surfaces';
import { THEMES } from './data';

/** 0 = cleaved shale slab · 1 = angular coarse cobble · 2 = multi-stone rubble cluster · 3 = chunky fractured boulder-slab */
type ShardKind = 0 | 1 | 2 | 3;

interface Sector {
  x: number; z: number; kind: ShardKind; transforms: THREE.Matrix4[]; colors: THREE.Color[];
}

export interface ScreeTex { map: THREE.Texture; normalMap: THREE.Texture; }

/** Planar/box-like UVs and baked base contact-AO vertex shading so every seated stone looks grounded and crisp. */
function shadeAndUv(g: THREE.BufferGeometry, uvScale: number, tint = 1) {
  const p = g.attributes.position, n = p.count;
  const colors = new Float32Array(n * 3), uvs = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    // Dark contact-AO collar at the seated base rising to crisp sunlit upper facets
    const ao = (0.24 + 0.84 * THREE.MathUtils.smoothstep(y, -0.22, 0.48)) * (1 + 0.14 * z) * tint;
    colors[i * 3] = ao; colors[i * 3 + 1] = ao * 0.99; colors[i * 3 + 2] = ao * 0.97;
    uvs[i * 2] = (x + y * 0.37) * uvScale + 0.5;
    uvs[i * 2 + 1] = (z - y * 0.29) * uvScale + 0.5;
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere();
  return g;
}

/** Four distinct, low-cost fractured rock/rubble silhouettes with seated flat bottoms (min.y < 0). */
function buildShard(kind: ShardKind): THREE.BufferGeometry {
  if (kind === 0) {
    // 0: Wide cleaved shale / broken bedrock plate
    const g = rockGeometry(0, 328);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      const y = Math.min(0.40 + 0.24 * x, p.getY(i));
      p.setXYZ(i, x * 1.18 + 0.22 * z, y, z * 0.92);
    }
    return shadeAndUv(g, 0.62);
  }
  if (kind === 1) {
    // 1: Angular coarse cobble / fractured rock chunk
    const g = rockGeometry(1, 371);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      const y = Math.min(0.78, p.getY(i));
      p.setXYZ(i, x, y, z);
    }
    return shadeAndUv(g, 0.72);
  }
  if (kind === 2) {
    // 2: Multi-stone rubble/scree cluster (4 jagged stones in 1 instance = 4× visual debris density!)
    const parts: THREE.BufferGeometry[] = [];
    const layout: [number, number, number, number, number, number, number][] = [
      [0.0, 0.0, 0.56, 0.44, 0.48, 0.3, 1.0],
      [0.62, 0.24, 0.38, 0.32, 0.34, 1.9, 0.88],
      [-0.54, 0.31, 0.42, 0.30, 0.36, 3.4, 0.94],
      [0.18, -0.58, 0.34, 0.26, 0.40, 4.7, 0.84],
    ];
    layout.forEach(([ox, oz, sx, sy, sz, rot, tint], idx) => {
      const sub = rockGeometry(0, 610 + idx * 37);
      sub.scale(sx, sy, sz); sub.rotateY(rot); sub.translate(ox, -0.02, oz);
      shadeAndUv(sub, 0.85, tint);
      parts.push(sub);
    });
    const merged = mergeGeometries(parts, false)!;
    parts.forEach(x => x.dispose());
    merged.computeBoundingBox(); merged.computeBoundingSphere();
    return merged;
  }
  // 3: Heavy blocky fractured boulder-slab / protruding ledge (casts crisp shadows on verges & canyon toes)
  const g = rockGeometry(1, 809);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    const step = x > 0.08 ? 0.88 : 0.62;
    const y = Math.min(step - 0.14 * z, p.getY(i) * 0.95);
    p.setXYZ(i, x * 1.12, y, z * 1.04 - 0.12 * x);
  }
  return shadeAndUv(g, 0.52);
}

const ROCKY = new Set<number>([SURF.rock, SURF.basalt, SURF.gravel, SURF.crust, SURF.reef, SURF.regolith]);

/** Coarse rock, scree, rubble clusters and broken slabs seated directly on the rendered road triangles
 *  (never added to collision lists; heights stay safely inside pod hover clearance). */
export function roadChips(theme: string, detail: number) {
  const cells = new Map<string, Sector>();
  const rng = mulberry32(731608);
  const edge = 198, pad = edge * Math.SQRT1_2;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const point = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const normal = new THREE.Vector3(), axis = new THREE.Quaternion(), spin = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  const cTmp = new THREE.Color(), cAlt = new THREE.Color();

  function scatter(s: Sample, next: Sample, pos: number[], start: number, stride: number, across: number) {
    if (!canScatter(s) || !canScatter(next) || s.surf !== next.surf) return;
    const metres = Math.hypot(next.x - s.x, next.z - s.z);
    const built = s.surf === SURF.road, dunes = s.surf === SURF.dunes, rocky = ROCKY.has(s.surf);
    const cave = s.tun === 3, hasWall = s.hL > 0 || s.hR > 0 || cave;
    // Patchy geological pockets so stretches alternate between rugged rubble fields and clearer compacted lanes
    const pockets = 0.78 + 0.38 * Math.sin(s.x * 0.074 + s.z * 0.043) + 0.26 * Math.sin(s.z * 0.098 - s.x * 0.031);
    const spacing = built ? (hasWall ? 7.2 : 9.8) : dunes ? 7.2 : rocky || cave ? 3.2 : 4.1;
    const wallBoost = hasWall ? 1.32 : 1.0;
    const expected = pockets * wallBoost * Math.max(0.25, detail) * metres / spacing;
    const bursts = Math.floor(expected) + (rng() < expected - Math.floor(expected) ? 1 : 0);
    if (bursts <= 0) return;

    const pal = built ? THEMES[theme].palette.road : surfacePalette(theme, SURFACES[s.surf]);
    for (let bi = 0; bi < Math.min(2, bursts); bi++) {
      // Bias talus spills toward the side that actually has a canyon wall or the outside of a bend
      const sign = s.hL > 0 && s.hR <= 0 && rng() < 0.72 ? -1
        : s.hR > 0 && s.hL <= 0 && rng() < 0.72 ? 1
        : Math.abs(s.curv) > 0.004 && rng() < 0.65 ? -Math.sign(s.curv)
        : rng() < 0.5 ? -1 : 1;
      const fan = rng() < (built ? 0.34 : rocky || cave ? 0.62 : 0.54);
      const lip = fan ? rng() * 0.68 : 0.52 + 0.39 * Math.sqrt(rng());
      const length = (built ? 7 : rocky || cave ? 14 : 11) + Math.floor((built ? 8 : 13) * rng());
      const sweep = (rng() - 0.5) * 0.48;
      for (let i = 0; i < length; i++) {
        const t = rng(), band = Math.min(0.94, Math.max(0, lip + (rng() - 0.5) * 0.28 + (t - 0.5) * sweep));
        const u = (1 + sign * band) * 0.5 * across, j = Math.min(across - 1, Math.floor(u));
        let fx = u - j, fy = t;
        const base = start + j;
        b.fromArray(pos, 3 * (base + 1)); c.fromArray(pos, 3 * (base + stride));
        if (fx + fy <= 1) a.fromArray(pos, 3 * base);
        else { a.fromArray(pos, 3 * (base + stride + 1)); fx = 1 - t; fy = 1 - (u - j); }
        b.sub(a); c.sub(a);
        normal.crossVectors(b, c).normalize();
        if (normal.y < 0) normal.negate();
        if (normal.y < 0.70) continue;

        const outer = band >= 0.52;
        const pick = rng();
        const kind: ShardKind = i === 0 && outer && !dunes ? 3
          : i < 3 && pick < 0.55 ? (outer && pick < 0.28 ? 3 : 0)
          : pick < 0.32 ? 2
          : pick < 0.62 ? 0
          : pick < 0.88 ? 1
          : (outer ? 3 : 2);

        // Larger, bolder coarse rock on verges & canyon toes; crisp low-profile slabs/rubble across the racing line
        const baseR = kind === 3 ? (0.58 + 0.56 * rng())
          : kind === 2 ? (0.48 + 0.68 * rng())
          : i < 3 ? (0.46 + 0.44 * rng())
          : (0.14 + 0.48 * rng() ** 1.6);
        const r = baseR * (built ? 0.72 : rocky || cave ? 1.08 : 0.92) * (outer ? 0.88 + 0.28 * band : 0.70);
        const syRaw = kind === 0 ? r * (0.18 + 0.14 * rng())
          : kind === 2 ? r * (0.34 + 0.22 * rng())
          : kind === 3 ? r * (0.34 + 0.24 * rng())
          : r * (0.28 + 0.20 * rng());
        // Strict hover-clearance cap: centre lane stays <= ~0.29 m, outer verge stays <= ~0.52 m (never looks like a solid wall)
        const maxSy = outer ? (kind === 3 ? 0.56 : 0.46) : (kind === 2 ? 0.42 : 0.34);
        const sy = Math.min(syRaw, maxSy);
        const sz = r * ((kind === 0 ? 0.42 : 0.58) + 0.44 * rng());

        point.copy(a).addScaledVector(b, fx).addScaledVector(c, fy).addScaledVector(normal, 0.02 * sy);
        axis.setFromUnitVectors(up, normal).multiply(spin.setFromAxisAngle(up, rng() * Math.PI * 2));
        scale.set(r, sy, sz);
        const x = Math.floor(point.x / edge), z = Math.floor(point.z / edge), id = `${x}/${z}/${kind}`;
        let cell = cells.get(id);
        if (!cell) { cell = { x: (x + 0.5) * edge, z: (z + 0.5) * edge, kind, transforms: [], colors: [] }; cells.set(id, cell); }
        cell.transforms.push(new THREE.Matrix4().compose(point, axis, scale));
        cTmp.set(pal[1]).lerp(cAlt.set(pal[rng() < 0.62 ? 0 : 2]), 0.22 + rng() * 0.68);
        cell.colors.push(cTmp.clone());
      }
    }
  }

  function build(group: THREE.Group, disposables: { dispose(): void }[], rockTex?: ScreeTex) {
    if (!cells.size) return [];
    const geos = ([0, 1, 2, 3] as const).map(buildShard);
    const mat = rockTex
      ? new THREE.MeshStandardMaterial({
          map: rockTex.map, normalMap: rockTex.normalMap, normalScale: new THREE.Vector2(1.35, 1.35),
          roughness: 0.90, metalness: 0.04, envMapIntensity: 0.58, vertexColors: true,
        })
      : new THREE.MeshStandardMaterial({ roughness: 0.91, vertexColors: true });
    mat.name = 'laneScree';
    disposables.push(...geos, mat);
    const white = new THREE.Color(1, 1, 1), tint = new THREE.Color();
    return Array.from(cells.values(), ({ x, z, kind, transforms, colors }) => {
      const mesh = new THREE.InstancedMesh(geos[kind], mat, transforms.length);
      transforms.forEach((m, i) => {
        mesh.setMatrixAt(i, m);
        if (rockTex) {
          // rockTex.map already carries the world's rock albedo: keep instance tint bright & mineral-varied (no double-darkening!)
          const lum = 0.2126 * colors[i].r + 0.7152 * colors[i].g + 0.0722 * colors[i].b;
          const norm = lum > 0.04 ? Math.min(1.8, 0.95 / lum) : 1;
          tint.copy(colors[i]).multiplyScalar(norm).lerp(white, 0.55).multiplyScalar(0.76 + ((i * 37) % 19) * 0.024);
          mesh.setColorAt(i, tint);
        } else {
          mesh.setColorAt(i, colors[i]);
        }
      });
      mesh.name = 'laneScree'; mesh.receiveShadow = true; mesh.computeBoundingSphere();
      group.add(mesh); disposables.push(mesh);
      // Only coarse boulder-slabs (kind 3) enter the shadow pass (pad > 0); small scree relies on baked base AO + SSAO.
      const reach = kind === 3 || kind === 0 ? 195 : 150;
      return { mesh, x, z, pad: kind === 3 ? pad : 0, shMax: kind === 3 ? 120 : undefined, view2: (pad + reach) ** 2 };
    });
  }
  return { scatter, build };
}
