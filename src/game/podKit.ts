import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { TILE, bevelBox, boltParts, ensureMask, forgeLevel, revolve, setAlloy, sheet, turned, type ProfilePt } from './forge';

/**
 * Geometry toolkit for the podracers.
 * Every generator returns an indexed BufferGeometry with world-scale UVs (1 texture repeat = TILE metres)
 * and an `aLiv` attribute (x = circumference 0..1 with 0 = top, y = length 0 rear .. 1 front, z = livery mode).
 * Livery modes: 0 = plain paint, 1 = engine livery, 2 = cockpit livery, 3 = solid secondary paint.
 * From „Ultra“ on the same calls build with the pod forge (forge/, plan step 3A): chamfers, rounded corners, plates with a thickness and
 * the wear mask `aMask`. Up to „Hoch“ every triangle stays where it was.
 */
export { TILE };

export type MatKey = 'hull' | 'chrome' | 'steel' | 'dark' | 'copper' | 'rubber' | 'carbon' | 'glow' | 'glass' | 'interior' | 'leather' | 'suit' | 'skin' | 'visor' | 'hazard';

const V3 = THREE.Vector3;

function ensureAttrs(g: THREE.BufferGeometry, liv: [number, number, number]) {
  for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'aLiv', 'aMask'].includes(name)) g.deleteAttribute(name);
  if (!g.attributes.normal) g.computeVertexNormals();
  const n = g.attributes.position.count;
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2));
  if (!g.attributes.aLiv) {
    const a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = liv[0]; a[i * 3 + 1] = liv[1]; a[i * 3 + 2] = liv[2]; }
    g.setAttribute('aLiv', new THREE.Float32BufferAttribute(a, 3));
  }
  if (!g.index) { const idx = new Uint32Array(n); for (let i = 0; i < n; i++) idx[i] = i; g.setIndex(new THREE.BufferAttribute(idx, 1)); }
  ensureMask(g);
  g.morphAttributes = {}; g.clearGroups();
  return g;
}

function flipWinding(g: THREE.BufferGeometry) {
  const idx = g.index!; const a = idx.array as Uint32Array | Uint16Array;
  for (let i = 0; i < a.length; i += 3) { const t = a[i + 1]; a[i + 1] = a[i + 2]; a[i + 2] = t; }
  idx.needsUpdate = true;
}

/** Collects geometry per material key and merges every bucket into one geometry (one draw call). */
export class PartBuilder {
  /** Non-painted pilot geometry stores its joint in an unused negative livery id.
   * It survives batching and the cockpit camera's existing draw-range cut. */
  joint = 0;
  /** alloy of the parts added next (`ALLOY` in forge/stage.ts); 0 = what the bucket stands for */
  alloy = 0;
  buckets = new Map<MatKey, THREE.BufferGeometry[]>();
  /** Bruchteile: geometry added inside `brk(id, …)` goes into a set of its own (`buildBreaks`), never into `build()` */
  private breaks = new Map<string, PartBuilder>();
  private into: PartBuilder | null = null;
  /** Everything `make` adds becomes part of the Bruchteil `id` (several calls with one id add up).
   *  Engine builders: an id ending in '-' / '+' sits on the engine's left / right flank – it is a Bruchteil only on the pod's outer flank. */
  /** true while a Bruchteil is being built */
  get breaking() { return !!this.into; }
  brk(id: string, make: () => void) {
    const was = this.into; let sub = this.breaks.get(id);
    if (!sub) { sub = new PartBuilder(); this.breaks.set(id, sub); }
    this.into = sub; try { make(); } finally { this.into = was; }
    return this;
  }
  /** The Bruchteile collected by `brk`: one geometry set each, with the centre of its bounding box. Call once, like `build`. */
  buildBreaks() {
    const out: { id: string; parts: Map<MatKey, THREE.BufferGeometry>; center: THREE.Vector3 }[] = [];
    for (const [id, sub] of this.breaks) {
      const parts = sub.build(); if (!parts.size) continue;
      const box = new THREE.Box3(); for (const g of parts.values()) box.union(g.boundingBox!);
      out.push({ id, parts, center: box.getCenter(new THREE.Vector3()) });
    }
    this.breaks.clear();
    return out;
  }
  add(key: MatKey, g: THREE.BufferGeometry, m?: THREE.Matrix4, liv: [number, number, number] = [0, 0, 0]) {
    if (this.into) { this.into.alloy = this.alloy; this.into.add(key, g, m, liv); return this; }
    const geo = ensureAttrs(g, liv); if (this.alloy) setAlloy(geo, this.alloy);
    if (this.joint) {
      const tag = geo.attributes.aLiv;
      for (let i = 0; i < tag.count; i++) tag.setZ(i, -this.joint);
    }
    if (m) { geo.applyMatrix4(m); if (m.determinant() < 0) flipWinding(geo); }
    let list = this.buckets.get(key); if (!list) { list = []; this.buckets.set(key, list); }
    list.push(geo);
    return this;
  }
  /** Height of the skin right above a place, among the parts added so far, between `low` and `top`. Where nothing lies above it: the height of the
   *  nearest corner that looks down. Struts from below are set to length with it. */
  underside(key: MatKey, x: number, z: number, low = -Infinity, top = Infinity) {
    let near = Infinity, corner: number | undefined, skin = Infinity;
    for (const g of this.buckets.get(key) ?? []) {
      const p = g.attributes.position, n = g.attributes.normal, ix = g.index, at = (i: number) => (ix ? ix.getX(i) : i);
      for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (n.getY(i) > -0.15 || y < low || y > top) continue; const d = (p.getX(i) - x) ** 2 + (p.getZ(i) - z) ** 2; if (d < near) { near = d; corner = y; } }
      for (let i = 0, e = ix ? ix.count : p.count; i < e; i += 3) {
        const a = at(i), b = at(i + 1), c = at(i + 2), ax = p.getX(a) - x, az = p.getZ(a) - z, bx = p.getX(b) - x, bz = p.getZ(b) - z, cx = p.getX(c) - x, cz = p.getZ(c) - z;
        const u = bx * cz - cx * bz, v = cx * az - ax * cz, w = ax * bz - bx * az, sum = u + v + w; if (Math.abs(sum) < 1e-9 || Math.min(u / sum, v / sum, w / sum) < 0) continue;
        const y = (u * p.getY(a) + v * p.getY(b) + w * p.getY(c)) / sum; if (y >= low && y <= top && y < skin) skin = y;
      }
    }
    return skin < Infinity ? skin : corner;
  }
  build() {
    const out = new Map<MatKey, THREE.BufferGeometry>();
    for (const [k, list] of this.buckets) {
      if (!list.length) continue;
      const merged = mergeGeometries(list, false);
      if (!merged) continue;
      merged.computeBoundingSphere(); merged.computeBoundingBox();
      out.set(k, merged);
      list.forEach(g => g.dispose());
    }
    this.buckets.clear();
    return out;
  }
}

export const M4 = {
  t: (x: number, y: number, z: number) => new THREE.Matrix4().makeTranslation(x, y, z),
  /** translate * rotation(euler XYZ) * scale */
  trs: (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) =>
    new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new V3(sx, sy, sz)),
  mirrorX: () => new THREE.Matrix4().makeScale(-1, 1, 1),
};

/** Box-projected world UVs, good for plates, boxes and brackets. */
export function projUV(g: THREE.BufferGeometry, tile = TILE) {
  const p = g.attributes.position, n = g.attributes.normal;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    let u: number, v: number;
    if (ax >= ay && ax >= az) { u = p.getZ(i); v = p.getY(i); } else if (ay >= az) { u = p.getX(i); v = p.getZ(i); } else { u = p.getX(i); v = p.getY(i); }
    uv[i * 2] = u / tile; uv[i * 2 + 1] = v / tile;
  }
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

/** Rounded (bevelled) box – crisp BoxGeometry for sub-8cm micro-fins/louvres (25× fewer tris), bevelled for larger machined parts. */
export function rbox(w: number, h: number, d: number, r = 0.04, seg = 1) {
  const minDim = Math.min(w, h, d), lv = forgeLevel();
  if (lv) {
    const small = minDim < 0.085 || r < 0.014, b = small ? Math.max(0.0012, Math.min(0.009, minDim * 0.17)) : Math.max(0.004, Math.min(r, minDim * 0.45));
    return bevelBox(w, h, d, b, lv === 2 ? Math.max(w, h, d) > 0.2 : b > 0.02);
  }
  if (minDim < 0.085 || r < 0.014) return projUV(new THREE.BoxGeometry(w, h, d));
  const rr = Math.max(0.004, Math.min(r, minDim * 0.45));
  const s = Math.max(w, h, d) > 1.8 ? Math.min(2, seg) : 1;
  const g = new RoundedBoxGeometry(w, h, d, s, rr);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', g.attributes.position); geo.setAttribute('normal', g.attributes.normal); geo.setIndex(g.index);
  return projUV(geo);
}

function scaleUV(g: THREE.BufferGeometry, su: number, sv: number) {
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  return g;
}

export function cyl(rTop: number, rBot: number, h: number, seg: number, open = false, hSeg = 1) {
  const lv = forgeLevel(), big = Math.max(rTop, rBot);
  if (lv && !open && hSeg === 1 && h > 0.004) { // six sides and flat = a nut, it keeps its faces; every other coarse rod becomes round
    const nut = seg === 6 && h < big * 1.7, round = big < 0.03 ? (lv === 2 ? 12 : 9) : lv === 2 ? 18 : 11;
    return turned(rTop, rBot, h, nut ? 6 : Math.max(seg, round));
  }
  const g = new THREE.CylinderGeometry(rTop, rBot, h, seg, hSeg, open);
  if (!open && g.groups.length > 1) {
    // Planar caps have affine UVs and one normal. Triangulate across the rim
    // instead of repeating a centre vertex and two extra faces on every bolt.
    const idx = g.index!.array;
    let write = g.groups[0].count;
    for (const cap of g.groups.slice(1)) {
      const top = cap.materialIndex === 1;
      const start = idx[cap.start + (top ? 0 : 1)];
      const count = cap.count / 3;
      cap.start = write;
      let a = start, b = start + count - 1;
      while (a + 1 < b) {
        const c = (b - a) % 2 ? a + 1 : b - 1;
        idx[write++] = a; idx[write++] = top ? c : b; idx[write++] = top ? b : c;
        if (c === a + 1) a++; else b--;
      }
      cap.count = write - cap.start;
    }
    g.setIndex(new THREE.BufferAttribute(idx.slice(0, write), 1));
  }
  return scaleUV(g, Math.PI * (rTop + rBot) / TILE, h / TILE);
}
export function sphere(r: number, ws: number, hs: number, phiS = 0, phiL = Math.PI * 2, thS = 0, thL = Math.PI) {
  return scaleUV(new THREE.SphereGeometry(r, ws, hs, phiS, phiL, thS, thL), Math.PI * 2 * r / TILE, Math.PI * r / TILE);
}
export function torus(R: number, r: number, radSeg: number, tubSeg: number, arc = Math.PI * 2) {
  const lv = forgeLevel(); if (lv) { radSeg = Math.max(radSeg, lv === 2 ? 10 : 6); tubSeg = lv === 2 ? Math.round(tubSeg * 1.3) : tubSeg; }
  return scaleUV(new THREE.TorusGeometry(R, r, radSeg, tubSeg, arc), R * arc / TILE, Math.PI * 2 * r / TILE);
}
export function tube(points: THREE.Vector3[], r: number, segs = 24, radial = 8) {
  const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal'), lv = forgeLevel();
  if (lv && radial > 4) { radial = Math.max(radial, r < 0.02 ? 6 : lv === 2 ? 12 : 8); segs = Math.round(segs * (lv === 2 ? 1.6 : 1.2)); } // (four sides: a coil whose strokes are tagged per ring)
  const g = new THREE.TubeGeometry(curve, segs, r, radial, false);
  return scaleUV(g, curve.getLength() / TILE, Math.PI * 2 * r / TILE);
}
export function extrude(pts: [number, number][], depth: number, bevel = 0.02) {
  const lv = forgeLevel(); if (lv) return sheet(pts, depth, bevel, lv === 2);
  const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1, curveSegments: 4 });
  g.translate(0, 0, -depth / 2);
  g.computeVertexNormals();
  return projUV(g);
}

/** A swept sheet rather than a moulded slab. Keep the original planform and
 * root position; reduce thickness towards the free edge. Widths above 32 cm
 * describe ducts or structural boxes, not the thickness of a fin. */
export function foil(pts: [number, number][], depth: number, bevel = 0.012, span: 'x' | 'y' = 'y') {
  if (depth > 0.32 || depth < 0.018) return extrude(pts, depth, bevel);
  const thin = depth * (depth > 0.16 ? 0.4 : 0.54);
  const g = extrude(pts, thin, Math.min(bevel, thin * 0.13));
  const axis = pts.map(p => p[span === 'x' ? 0 : 1]);
  const root = Math.min(...axis), length = Math.max(0.01, Math.max(...axis) - root);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = THREE.MathUtils.clamp(((span === 'x' ? p.getX(i) : p.getY(i)) - root) / length, 0, 1);
    p.setZ(i, p.getZ(i) * (1 - 0.46 * t));
  }
  if (!forgeLevel()) g.computeVertexNormals(); // (a forged sheet has split normals at its chamfers)
  return g;
}

export type { ProfilePt };

/**
 * Surface of revolution around the Z axis. Profile ordered along the surface (any direction);
 * outward normals are derived from the profile tangent, `hard` points become creases.
 * phi = 0 is the top (+Y), increasing towards +X.
 */
export function lathe(profile: ProfilePt[], seg: number, mode = 1, phiStart = 0, phiLen = Math.PI * 2) {
  const lv = forgeLevel(); return lv ? revolve(profile, seg, mode, phiStart, phiLen, lv === 2) : spun(profile, seg, mode, phiStart, phiLen);
}
/** The plain surface, row by row as drawn: below „Ultra“, and for flames on every level. */
function spun(profile: ProfilePt[], seg: number, mode: number, phiStart = 0, phiLen = Math.PI * 2) {
  // rows with normals in (r,z) plane
  const rows: { r: number; z: number; nr: number; nz: number; s: number }[] = [];
  const segN = (a: ProfilePt, b: ProfilePt) => { const dr = b.r - a.r, dz = b.z - a.z; const l = Math.hypot(dr, dz) || 1; return [dz / l, -dr / l]; };
  let s = 0; let zmin = Infinity, zmax = -Infinity;
  for (const p of profile) { zmin = Math.min(zmin, p.z); zmax = Math.max(zmax, p.z); }
  for (let i = 0; i < profile.length; i++) {
    const p = profile[i];
    if (i > 0) s += Math.hypot(p.r - profile[i - 1].r, p.z - profile[i - 1].z);
    const nIn = i > 0 ? segN(profile[i - 1], p) : null, nOut = i < profile.length - 1 ? segN(p, profile[i + 1]) : null;
    if (p.hard && nIn && nOut) { rows.push({ r: p.r, z: p.z, nr: nIn[0], nz: nIn[1], s }); rows.push({ r: p.r, z: p.z, nr: nOut[0], nz: nOut[1], s }); }
    else { const a = nIn ?? nOut!, b = nOut ?? nIn!; const nr = a[0] + b[0], nz = a[1] + b[1]; const l = Math.hypot(nr, nz) || 1; rows.push({ r: p.r, z: p.z, nr: nr / l, nz: nz / l, s }); }
  }
  const cols = seg + 1; const R = rows.length;
  const pos = new Float32Array(R * cols * 3), nrm = new Float32Array(R * cols * 3), uv = new Float32Array(R * cols * 2), liv = new Float32Array(R * cols * 3);
  const zr = Math.max(1e-4, zmax - zmin);
  for (let j = 0; j < R; j++) {
    const row = rows[j];
    for (let i = 0; i < cols; i++) {
      const phi = phiStart + (i / seg) * phiLen; const sp = Math.sin(phi), cp = Math.cos(phi);
      const k = j * cols + i;
      pos[k * 3] = row.r * sp; pos[k * 3 + 1] = row.r * cp; pos[k * 3 + 2] = row.z;
      nrm[k * 3] = row.nr * sp; nrm[k * 3 + 1] = row.nr * cp; nrm[k * 3 + 2] = row.nz;
      uv[k * 2] = (phi * Math.max(0.12, row.r)) / TILE; uv[k * 2 + 1] = row.s / TILE;
      liv[k * 3] = ((phi / (Math.PI * 2)) % 1 + 1) % 1; liv[k * 3 + 1] = (row.z - zmin) / zr; liv[k * 3 + 2] = mode;
    }
  }
  const idx: number[] = [];
  for (let j = 0; j < R - 1; j++) {
    if (rows[j].r === rows[j + 1].r && rows[j].z === rows[j + 1].z) continue; // crease duplicate
    for (let i = 0; i < seg; i++) {
      const a = j * cols + i, b = a + 1, c = a + cols, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('aLiv', new THREE.BufferAttribute(liv, 3));
  g.setIndex(idx);
  return g;
}

/** Helper to write a lathe profile compactly: [r, z, hard?] */
export const prof = (pts: [number, number, (0 | 1)?][]): ProfilePt[] => pts.map(([r, z, h]) => ({ r, z, hard: !!h }));

export interface Section { z: number; w: number; hT: number; hB: number; y?: number; n?: number; rot?: number; open?: number }

export function sectionPoint(s: Section, phi: number): [number, number] {
  const n = s.n ?? 2; const e = 2 / n;
  const sp = Math.sin(phi), cp = Math.cos(phi);
  let x = s.w * Math.sign(sp) * Math.pow(Math.abs(sp), e);
  let y = (cp >= 0 ? s.hT : s.hB) * Math.sign(cp) * Math.pow(Math.abs(cp), e);
  if (s.rot) { const c = Math.cos(s.rot), si = Math.sin(s.rot); const nx = x * c - y * si, ny = x * si + y * c; x = nx; y = ny; }
  return [x, y + (s.y ?? 0)];
}

/**
 * Loft through super-elliptic cross sections along Z (sections sorted by z).
 * `open` (0..0.9) removes the top arc of a section – used for open cockpit tubs.
 */
export function loft(sections: Section[], seg: number, mode = 0, caps: [boolean, boolean] = [true, true], inward = false) {
  const R = sections.length, cols = seg + 1;
  const pos = new Float32Array(R * cols * 3), uv = new Float32Array(R * cols * 2), liv = new Float32Array(R * cols * 3);
  const z0 = sections[0].z, z1 = sections[R - 1].z; const zr = Math.max(1e-4, z1 - z0);
  let vAcc = 0;
  for (let j = 0; j < R; j++) {
    const s = sections[j]; const gap = (s.open ?? 0) * Math.PI;
    if (j > 0) { const p = sections[j - 1]; vAcc += Math.hypot(s.z - p.z, (s.y ?? 0) - (p.y ?? 0), (s.hT - p.hT) * 0.5); }
    let uAcc = 0; let px = 0, py = 0;
    for (let i = 0; i < cols; i++) {
      const phi = gap / 2 + (i / seg) * (Math.PI * 2 - gap);
      const [x, y] = sectionPoint(s, phi);
      if (i > 0) uAcc += Math.hypot(x - px, y - py); px = x; py = y;
      const k = j * cols + i;
      pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = s.z;
      uv[k * 2] = uAcc / TILE; uv[k * 2 + 1] = vAcc / TILE;
      liv[k * 3] = phi / (Math.PI * 2); liv[k * 3 + 1] = (s.z - z0) / zr; liv[k * 3 + 2] = mode;
    }
  }
  const idx: number[] = [];
  for (let j = 0; j < R - 1; j++) for (let i = 0; i < seg; i++) {
    const a = j * cols + i, b = a + 1, c = a + cols, d = c + 1;
    if (inward) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('aLiv', new THREE.BufferAttribute(liv, 3));
  g.setIndex(idx); g.computeVertexNormals();
  // weld seam normals of closed rings
  const nrm = g.attributes.normal as THREE.BufferAttribute;
  for (let j = 0; j < R; j++) {
    if ((sections[j].open ?? 0) > 0) continue;
    const a = j * cols, b = j * cols + seg;
    const nx = nrm.getX(a) + nrm.getX(b), ny = nrm.getY(a) + nrm.getY(b), nz = nrm.getZ(a) + nrm.getZ(b); const l = Math.hypot(nx, ny, nz) || 1;
    nrm.setXYZ(a, nx / l, ny / l, nz / l); nrm.setXYZ(b, nx / l, ny / l, nz / l);
  }
  const parts = [g];
  // flat caps
  caps.forEach((on, ci) => {
    if (!on) return; const s = sections[ci === 0 ? 0 : R - 1]; if (s.w < 0.01 && s.hT < 0.01) return;
    const cp: number[] = [], cu: number[] = [], ci2: number[] = [], cn: number[] = [], cl: number[] = [];
    const dir = (ci === 0 ? -1 : 1) * (inward ? -1 : 1);
    cp.push(0, s.y ?? 0, s.z); cu.push(0, 0); cn.push(0, 0, dir); cl.push(0, ci, mode);
    for (let i = 0; i <= seg; i++) { const [x, y] = sectionPoint(s, (i / seg) * Math.PI * 2); cp.push(x, y, s.z); cu.push(x / TILE, y / TILE); cn.push(0, 0, dir); cl.push(i / seg, ci, mode); }
    for (let i = 1; i <= seg; i++) { if (dir > 0) ci2.push(0, i + 1, i); else ci2.push(0, i, i + 1); }
    const cg = new THREE.BufferGeometry();
    cg.setAttribute('position', new THREE.Float32BufferAttribute(cp, 3)); cg.setAttribute('normal', new THREE.Float32BufferAttribute(cn, 3));
    cg.setAttribute('uv', new THREE.Float32BufferAttribute(cu, 2)); cg.setAttribute('aLiv', new THREE.Float32BufferAttribute(cl, 3)); cg.setIndex(ci2);
    parts.push(cg);
  });
  if (parts.length === 1) return g;
  const m = mergeGeometries(parts, false)!; parts.forEach(p => p.dispose()); return m;
}

/** Strip that closes the gap between outer and inner shell of an open loft (the cockpit rim). */
export function loftRim(outer: Section[], inner: Section[], seg: number) {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  let v = 0, acc = 0;
  for (const side of [0, 1]) {
    acc = 0;
    for (let j = 0; j < outer.length; j++) {
      const so = outer[j], si = inner[j]; const gapO = (so.open ?? 0) * Math.PI, gapI = (si.open ?? 0) * Math.PI;
      const i = side === 0 ? 0 : seg;
      const phiO = gapO / 2 + (i / seg) * (Math.PI * 2 - gapO), phiI = gapI / 2 + (i / seg) * (Math.PI * 2 - gapI);
      const [xo, yo] = sectionPoint(so, phiO), [xi, yi] = sectionPoint(si, phiI);
      if (j > 0) acc += Math.abs(so.z - outer[j - 1].z);
      pos.push(xo, yo, so.z, xi, yi, si.z); uv.push(acc / TILE, 0, acc / TILE, 0.05);
      if (j > 0) { if (side === 0) idx.push(v - 2, v - 1, v, v - 1, v + 1, v); else idx.push(v - 2, v, v - 1, v - 1, v, v + 1); }
      v += 2;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

/** N copies of a geometry rotated around the Z axis. */
export function radial(make: () => THREE.BufferGeometry, n: number, phase = 0) {
  const list: THREE.BufferGeometry[] = [];
  for (let i = 0; i < n; i++) { const g = ensureAttrs(make(), [0, 0, 0]); g.rotateZ(phase + (i / n) * Math.PI * 2); list.push(g); }
  const m = mergeGeometries(list, false)!; list.forEach(g => g.dispose()); return m;
}

/** Exhaust flame: a tapering body of revolution from the nozzle (z = 0, radius `rn`) backwards over `len`. */
/**
 * Heat glow and soot spread along an engine from its nozzle: the hull shader reads `aLiv.y` (0 rear .. 1 front) for that. The paint of parts
 * in plain or solid secondary colour (livery modes 0 and 3) does not use the coordinate, so here it gets their true place along the engine,
 * `(z + dz - z0) / len`. Without it a flat plate (built without livery coordinates: y = 0) glows white-hot and soots like the nozzle
 * wherever it sits. Parts with a livery pattern (modes 1 and 2) keep their own coordinate.
 */
export function heatAlong(g: THREE.BufferGeometry, z0: number, len: number, dz = 0) {
  const liv = g.attributes.aLiv, pos = g.attributes.position; if (!liv || !(len > 0)) return g;
  for (let i = 0; i < liv.count; i++) {
    const mode = liv.getZ(i); if (mode > 0.5 && mode < 2.5) continue;
    liv.setY(i, Math.max(0, Math.min(1, (pos.getZ(i) + dz - z0) / len)));
  }
  return g;
}

export function flameGeo(rn: number, len: number, seg: number) {
  const pts: [number, number, 0][] = [];
  for (let i = 0; i <= 12; i++) { const t = 1 - i / 12; const r = rn * Math.pow(1 - t, 0.55) * (1 + 0.18 * Math.sin(Math.PI * t)) + 0.01; pts.push([r, -t * len, 0]); }
  return spun(prof(pts), seg, 0);
}

/** Plain washer for rings of bolts on Ultra: its chamfer would be smaller than a pixel and cost more than the bolt itself. */
function washer(r: number) {
  const n = 8, h = r * 0.28, pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, x = Math.cos(a), z = Math.sin(a), R = r * 1.48; pos.push(x * R, 0, z * R, x * R, h, z * R, x * R, h, z * R); nor.push(x, 0, z, x, 0, z, 0, 1, 0); uv.push(a * R, 0, a * R, h, x * R, z * R); if (i < n) { const o = i * 3; idx.push(o, o + 1, o + 4, o, o + 4, o + 3); } }
  const c = pos.length / 3; pos.push(0, h, 0); nor.push(0, 1, 0); uv.push(0, 0); for (let i = 0; i < n; i++) idx.push(c, i * 3 + 5, i * 3 + 2);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return ensureMask(g);
}

/** Ring of bolt heads facing +Z (or outward when `radialOut`). */
export function boltRing(R: number, count: number, r: number, z: number, radialOut = false) {
  const lv = forgeLevel();
  return radial(() => {
    if (lv) { // hexagon head on a washer, as tall as the plain one
      const p = boltParts(r, lv === 2); if (lv === 1) { p[0].dispose(); p[0] = washer(r); } const b = mergeGeometries(p, false)!; p.forEach(x => x.dispose());
      if (radialOut) b.translate(0, R - r * 0.35, z); else { b.rotateX(Math.PI / 2); b.translate(0, R, z - r * 0.33); }
      return b;
    }
    const g = cyl(r, r, r * 0.7, 6);
    if (radialOut) g.translate(0, R + r * 0.25, z); else { g.rotateX(Math.PI / 2); g.translate(0, R, z + r * 0.3); }
    return g;
  }, count, Math.PI / count);
}
