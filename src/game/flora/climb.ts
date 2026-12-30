// ===== What was built gets overgrown (plan step 2F, point 4) =====
// Climbers start at the ground and get as high as they had time for: whole stretches are old, others bare. Walls carry leaves, edges that
// hang over carry roots and strands, level tops ferns. Moss and grime come with the material of the building itself.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { macroTexture } from '../textures';
import type { Plants } from './index';
import type { LeafAtlas } from './leafAtlas';
import { Growth, rand, type V3 } from './plant';
import { coverOf, FLORA } from './species';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { clamp, float, mix, normalWorldGeometry, positionWorld, smoothstep, texture, vec2, vec3, vec4, color } = TSL;

/** A mat of climbing leaves on a wall: the wall is the plane z = 0, the plant looks along +z. */
export function growClimber(atlas: LeafAtlas, seed: number, fine: boolean): THREE.BufferGeometry {
  const g = new Growth(atlas, fine), r = rand(seed), wood: V3 = [0.5, 0.4, 0.3];
  for (let s = 0; s < (fine ? 4 : 2); s++) { let x = (s - 1.5) * 0.3 + (r() - 0.5) * 0.2; const pts: V3[] = []; for (let j = 0; j <= 5; j++) { pts.push([x, -0.75 + j * 0.3, 0.02 + r() * 0.03]); x += (r() - 0.5) * 0.24; } g.stem(pts, pts.map((_, j) => 0.022 * (1 - j * 0.11)), 4, wood, { ao: 0.6, phase: r() }); }
  for (let k = 0; k < (fine ? 7 : 3); k++) { const x = (r() - 0.5) * 0.9, y = -0.75 + (k / (fine ? 7 : 3)) * 1.1 + (r() - 0.5) * 0.2, a = (r() - 0.5) * 1.5, L = (fine ? 0.72 : 1.05) * (0.85 + r() * 0.4), t = 0.7 + r() * 0.5; g.card('efeu', [x, y, 0.035 + r() * 0.07], [Math.sin(a), Math.cos(a), 0.06], [0, 0.12, 1], L, L, { ao: 0.72 + r() * 0.28, heart: [x, y - 0.3, -1.1], round: 0.6, droop: -0.03, flutter: 0.3, tint: [t * 0.95, t, t * 0.8], phase: r(), bend: 0.12, segs: 2 }); }
  return g.build();
}
/** Roots and strands that hang down in front of a wall or from an edge. */
export function growRoots(atlas: LeafAtlas, seed: number, fine: boolean): THREE.BufferGeometry {
  const g = new Growth(atlas, fine), r = rand(seed);
  for (let s = 0; s < (fine ? 6 : 3); s++) { let x = (r() - 0.5) * 1.1, z = 0.05 + r() * 0.1; const L = 1.4 + r() * 1.9, pts: V3[] = []; for (let j = 0; j <= 6; j++) { pts.push([x, 0.25 - (j / 6) * L, z]); x += (r() - 0.5) * 0.17; z = Math.max(0.03, z + (r() - 0.5) * 0.07); } const w = 0.022 + r() * 0.045; g.stem(pts, pts.map((_, j) => w * (1 - 0.72 * (j / 6))), fine ? 6 : 4, [0.56, 0.46, 0.34], { ao: 0.75, phase: r(), free: 0.35 }); }
  for (let k = 0; k < (fine ? 3 : 2); k++) { const L = 1.3 + r() * 1.1; g.card('strang', [(r() - 0.5) * 0.9, 0.2, 0.09], [(r() - 0.5) * 0.1, -1, 0.05], [0, 0, 1], L, L * 0.5, { ao: 0.85, heart: [0, -0.6, -1], round: 0.5, droop: 0, flutter: 0.8, tint: [0.95, 1, 0.72], phase: r(), bend: 0.06, segs: 3 }); }
  return g.build();
}
/** Long strands that hang from high boughs, some of them in loops. The origin is where they are tied, they reach 6 … 14 m down. */
export function growLianas(atlas: LeafAtlas, seed: number, fine: boolean): THREE.BufferGeometry {
  const g = new Growth(atlas, fine), r = rand(seed), J = fine ? 11 : 6;
  for (let s = 0; s < (fine ? 6 : 3); s++) {
    let x = (r() - 0.5) * 3, z = (r() - 0.5) * 3; const L = 6 + r() * 8, loop = r() < 0.36, turn = r() * 6.283, wide = 2.6 + r() * 3, pts: V3[] = []; for (let j = 0; j <= J; j++) { const t = j / J, a = loop ? (t - 0.5) * wide : 0; pts.push([x + Math.cos(turn) * a, loop ? -L * 2.4 * t * (1 - t) : -L * t, z + Math.sin(turn) * a]); x += (r() - 0.5) * 0.3; z += (r() - 0.5) * 0.3; }
    const w = 0.035 + r() * 0.06; g.stem(pts, pts.map((_, j) => w * (loop ? 1 : 1 - 0.55 * (j / J))), fine ? 6 : 4, [0.5, 0.42, 0.3], { ao: 0.8, phase: r(), free: 0.4 });
    for (let k = 0; k < (fine ? 7 : 3); k++) { const p = pts[1 + Math.floor(r() * (J - 1))], a = r() * 6.283, l = 0.9 + r() * 1.3, t = 0.66 + r() * 0.4; g.card(r() < 0.55 ? 'strang' : 'efeu', p, [Math.cos(a) * 0.3, -1, Math.sin(a) * 0.3], [Math.cos(a), 0.2, Math.sin(a)], l * (fine ? 1 : 1.5), l * 0.55, { ao: 0.85, heart: [p[0], p[1], p[2]], round: 0.5, droop: 0.05, flutter: 0.6, tint: [t * 0.92, t, t * 0.68], phase: r(), bend: 0.1, segs: 2 }); }
  }
  return g.build();
}

const smooth = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export interface ClimbInput { meshes: THREE.Object3D[]; /** height of the drawn land */ land: (x: number, z: number) => number; detail: number; seed: number; /** a building of its own age: 0 new … 1 ruin, on top of what the place says */ age?: number }
/** Sets climbers, roots and ferns on the outsides of buildings. Returns how many. */
/** What `climbOver` plants. A world with ivy (`efeu` among its tiles) needs the leaf tiles of all of them. */
export const CLIMBERS = ['kletterranke', 'wurzelhang', 'farnhorst'];
export function climbOver(plants: Plants, theme: string, o: ClimbInput): number {
  const F = FLORA[theme]; if (!F || !F.tiles.includes('efeu')) return 0;
  const r = rand(o.seed), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), u = new THREE.Vector3(), M = new THREE.Matrix4(), I = new THREE.Matrix4(), g = [0, 0, 0, 0], rich = 0.35 + F.cover.wet * 0.75, cap = Math.round(5200 * Math.min(1.6, o.detail)); let set = 0;
  for (const root of o.meshes) { root.updateWorldMatrix(true, false); root.traverse(q => {
    const m = q as THREE.InstancedMesh; if (!m.isMesh || !m.geometry.attributes.position || set >= cap) return; const pos = m.geometry.attributes.position, idx = m.geometry.index, tris = (idx ? idx.count : pos.count) / 3, count = m.isInstancedMesh ? m.count : 1;
    for (let k = 0; k < count; k++) {
      if (m.isInstancedMesh) { m.getMatrixAt(k, I); M.multiplyMatrices(m.matrixWorld, I); } else M.copy(m.matrixWorld);
      for (let t = 0; t < tris && set < cap; t++) {
        const i = (j: number) => (idx ? idx.getX(t * 3 + j) : t * 3 + j); a.fromBufferAttribute(pos, i(0)).applyMatrix4(M); b.fromBufferAttribute(pos, i(1)).applyMatrix4(M); c.fromBufferAttribute(pos, i(2)).applyMatrix4(M); n.crossVectors(u.subVectors(b, a), c.clone().sub(a)); const area = n.length() * 0.5; if (area < 0.02) continue; n.multiplyScalar(0.5 / area);
        const mx = (a.x + b.x + c.x) / 3, my = (a.y + b.y + c.y) / 3, mz = (a.z + b.z + c.z) / 3; plants.ground(mx, mz, g); const old = Math.min(1, plants.patch(mx * 0.03 + 11, mz * 0.03 + 5) + (o.age ?? 0) * 0.45), reach = 1.2 + 15 * smooth(0.4, 0.86, old), low = o.land(mx, mz); if (my - low > reach + 9) continue;
        const want = area * 0.95 * rich * (0.45 + 0.55 * g[2]); let left = Math.floor(want + r()); if (left > 60) left = 60;
        while (left-- > 0 && set < cap) {
          let p = r(), q2 = r(); if (p + q2 > 1) { p = 1 - p; q2 = 1 - q2; } const x = a.x + (b.x - a.x) * p + (c.x - a.x) * q2, y = a.y + (b.y - a.y) * p + (c.y - a.y) * q2, z = a.z + (b.z - a.z) * p + (c.z - a.z) * q2, h = y - low, spot = plants.patch(x * 0.23 + 3, (z + y * 1.3) * 0.23); if (h < -0.4 || spot < 0.36) continue;
          const alive = smooth(0, 0.55, 1 - h / reach) * smooth(0.36, 0.6, spot); if (r() > alive) continue; const yaw = Math.atan2(n.x, n.z), size = 0.75 + r() * 0.75, tone = 0.82 + r() * 0.3, dry = g[3] * 0.3;
          if (n.y > 0.62) { if (r() < 0.3) plants.plant('farnhorst', x, y - 0.04, z, r() * 6.28, 0.32 + r() * 0.4, 1, [tone, tone, tone]); else continue; }
          else if (n.y < -0.3 || (n.y < 0.2 && r() < 0.12 + 0.2 * old)) plants.plant('wurzelhang', x + n.x * 0.02, y, z + n.z * 0.02, yaw, size, 0.8 + r() * 0.6, [tone, tone * 0.97, tone * 0.92]);
          else plants.plant('kletterranke', x + n.x * 0.02, y, z + n.z * 0.02, yaw, size, 0.9 + r() * 0.3, [tone * (1 + dry), tone, tone * (1 - dry)]);
          set++;
        }
      }
    }
  }); }
  return set;
}

/** Metal or concrete that has stood in the damp for long: grime runs down from the edges, moss sits on what is level and in the shade of old stretches. */
export function weathered(o: { color: string; metalness: number; roughness: number }, theme: string): THREE.Material {
  const c = coverOf(theme); if (!c || !c.moss || c.wet < 0.3) return new THREE.MeshStandardMaterial(o);
  const m = new THREE.MeshStandardNodeMaterial(), p = positionWorld, up = smoothstep(0.15, 0.85, normalWorldGeometry.y), noise = macroTexture(), wide = texture(noise, p.xz.mul(0.0195).add(p.y.mul(0.011))), near = texture(noise, vec2(p.x.add(p.z), p.y.add(p.x.mul(0.3))).mul(0.093)), run = texture(noise, vec2(p.x.add(p.z).mul(0.31), p.y.mul(0.017)));
  const moss = smoothstep(0.52, 0.72, wide.r.mul(0.5).add(near.g.mul(0.32)).add(up.mul(0.3)).add(run.r.mul(0.12)).add(c.wet * 0.06)), grime = smoothstep(0.42, 0.78, run.g.add(near.r.mul(0.2))).mul(up.oneMinus()).mul(0.75), base = color(o.color);
  m.name = 'Bau verwittert'; m.colorNode = vec4(mix(mix(base, base.mul(vec3(0.4, 0.37, 0.3)), grime), mix(vec3(...c.mossTint[0]), vec3(...c.mossTint[1]), near.r), moss.mul(0.94)), 1);
  m.metalnessNode = float(o.metalness).mul(moss.oneMinus()).mul(grime.mul(0.75).oneMinus()); m.roughnessNode = clamp(mix(float(o.roughness).add(grime.mul(0.38)), float(0.96), moss), 0.1, 1); return m;
}
