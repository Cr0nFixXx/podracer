// Lays a part that was modelled flat onto the surface of another one (plan step 3ZP, issue 32, 31.12.2026: „die meisten Klappen nicht an den jeweiligen Pod
// angepasst: zu klein oder unförmig, gerade-eckig auf runden Karosserieformen“). The flaps to swap come from Blender as one flat rectangle for all racers. Here the
// flap they replace is measured, its two borders, its length and its curve, and the flat one is drawn over it: a feather stays a feather, a shield a shield.
// Before that long triangles are split, or a frame would stay a straight bar on a round body. No material in here, runs in the node audit.
import * as THREE from 'three';

const ROWS = 24, COLS = 12, IN = 0.02, SPAN = 0.965;
/** A flap in the frame of its hinge: x across, y outwards, z along the engine. `dir` -1: it lies behind the hinge, +1: in front of it. */
export interface Outline { long: number; dir: 1 | -1; /** left and right border of every row, row 0 at the hinge */ l: number[]; r: number[]; /** outer surface, ROWS + 1 rows of COLS + 1 places from border to border */ y: Float64Array }

const smooth = (a: number[]) => a.map((v, i) => (i === 0 || i === a.length - 1 ? v : (a[i - 1] + 2 * v + a[i + 1]) / 4));

/** Measures a flap: cuts it across at every row. */
export function outlineOf(geos: THREE.BufferGeometry[], dir: 1 | -1): Outline {
  const tris: number[] = []; let long = 0;
  for (const g of geos) { const P = g.attributes.position, I = g.index, n = I ? I.count : P.count; for (let i = 0; i < n; i++) { const k = I ? I.getX(i) : i, t = P.getZ(k) * dir; tris.push(P.getX(k), P.getY(k), t); if (t > long) long = t; } }
  const l: number[] = [], r: number[] = [], y = new Float64Array((ROWS + 1) * (COLS + 1)).fill(NaN);
  for (let j = 0; j <= ROWS; j++) {
    const t = long * (IN + SPAN * j / ROWS), cut: number[] = [];
    for (let i = 0; i < tris.length; i += 9) {
      const p: number[] = [];
      for (let k = 0; k < 3; k++) { const a = i + k * 3, b = i + ((k + 1) % 3) * 3, da = tris[a + 2] - t, db = tris[b + 2] - t; if (da * db < 0) { const f = da / (da - db); p.push(tris[a] + (tris[b] - tris[a]) * f, tris[a + 1] + (tris[b + 1] - tris[a + 1]) * f); } }
      if (p.length === 4) cut.push(...p);
    }
    let lo = Infinity, hi = -Infinity; for (let i = 0; i < cut.length; i += 2) { lo = Math.min(lo, cut[i]); hi = Math.max(hi, cut[i]); }
    if (!cut.length) { lo = j ? l[j - 1] : -0.1; hi = j ? r[j - 1] : 0.1; }
    l.push(lo); r.push(hi);
    for (let c = 0; c <= COLS; c++) {
      const x = lo + (hi - lo) * (0.04 + 0.92 * c / COLS); let best = -Infinity;
      for (let i = 0; i < cut.length; i += 4) { const x0 = cut[i], x1 = cut[i + 2]; if (x < Math.min(x0, x1) || x > Math.max(x0, x1)) continue; best = Math.max(best, cut[i + 1] + (cut[i + 3] - cut[i + 1]) * (Math.abs(x1 - x0) < 1e-9 ? 0 : (x - x0) / (x1 - x0))); }
      if (best > -Infinity) y[j * (COLS + 1) + c] = best;
    }
  }
  // holes take the height of their neighbours, first across, then from the row before
  const W = COLS + 1; for (let j = 0; j <= ROWS; j++) for (let c = 0; c <= COLS; c++) { const k = j * W + c; if (!Number.isNaN(y[k])) continue; let v = NaN; for (let d = 1; d <= COLS && Number.isNaN(v); d++) { const a = c - d >= 0 ? y[k - d] : NaN, b = c + d <= COLS ? y[k + d] : NaN; v = Number.isNaN(a) ? b : Number.isNaN(b) ? a : (a + b) / 2; } y[k] = Number.isNaN(v) ? (j ? y[k - W] : 0) : v; }
  for (let n = 0; n < 2; n++) { const o = y.slice(); for (let j = 0; j <= ROWS; j++) for (let c = 0; c <= COLS; c++) { const at = (a: number, b: number) => o[Math.min(ROWS, Math.max(0, a)) * W + Math.min(COLS, Math.max(0, b))]; y[j * W + c] = (4 * at(j, c) + at(j - 1, c) + at(j + 1, c) + at(j, c - 1) + at(j, c + 1)) / 8; } }
  // a point is no place for a frame with bolts: nowhere narrower than a quarter of its widest place
  const L = smooth(l), R = smooth(r), most = Math.max(...L.map((v, i) => R[i] - v));
  for (let j = 0; j <= ROWS; j++) { const m = (L[j] + R[j]) / 2, h = Math.max((R[j] - L[j]) / 2, most * 0.13); L[j] = m - h; R[j] = m + h; }
  return { long, dir, l: L, r: R, y };
}

/** Place on the measured surface. `u` -1 … 1 from border to border, `v` 0 … 1 from the hinge to the free end. */
export function onOutline(o: Outline, u: number, v: number, out: THREE.Vector3) {
  const f = Math.min(ROWS, Math.max(0, (v - IN) / SPAN * ROWS)), j = Math.min(ROWS - 1, Math.floor(f)), t = f - j, l = o.l[j] + (o.l[j + 1] - o.l[j]) * t, r = o.r[j] + (o.r[j + 1] - o.r[j]) * t;
  const g = Math.min(COLS, Math.max(0, ((u + 1) / 2 - 0.04) / 0.92 * COLS)), c = Math.min(COLS - 1, Math.floor(g)), q = g - c, W = COLS + 1, a = j * W + c, y = o.y;
  return out.set((l + r) / 2 + u * (r - l) / 2, (y[a] * (1 - q) + y[a + 1] * q) * (1 - t) + (y[a + W] * (1 - q) + y[a + W + 1] * q) * t, o.dir * v * o.long);
}

const E = 0.012, X = new THREE.Vector3(), Z = new THREE.Vector3(), Y = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), M = new THREE.Vector3();
/** The frame of the surface at a place of the flat part (`w` wide, `l` long, hinge at z = 0, the rest at z < 0). */
function frame(o: Outline, x: number, z: number, w: number, l: number) {
  const u = 2 * x / w, v = -z / l, e = E;
  onOutline(o, u + e, v, X).sub(onOutline(o, u - e, v, A)).multiplyScalar(1 / (e * w)); onOutline(o, u, v - e, Z).sub(onOutline(o, u, v + e, A)).multiplyScalar(1 / (2 * e * l));
  Y.crossVectors(Z, X); if (Y.y < 0) Y.negate(); Y.normalize(); onOutline(o, u, v, M);
}
/** Where a point of the flat part ends up. */
export function drapePoint(o: Outline, x: number, y: number, z: number, w: number, l: number): [number, number, number] { frame(o, x, z, w, l); return [M.x + Y.x * y, M.y + Y.y * y, M.z + Y.z * y]; }

/** Splits triangles until no edge is longer than `limit` across or a quarter more along (24 cm on a body with a radius of 1 m leaves 7 mm of the curve). Neighbours split the same edge at the same place, so no gap opens. */
function finer(g: THREE.BufferGeometry, limit: number, sx: number, sz: number) {
  const names = Object.keys(g.attributes), raw = names.map(n => Array.from(g.attributes[n].array as ArrayLike<number>)), size = names.map(n => g.attributes[n].itemSize), P = raw[names.indexOf('position')];
  let I = Array.from(g.index!.array as ArrayLike<number>);
  for (let pass = 0; pass < 5; pass++) {
    const mid = new Map<number, number>(), next: number[] = []; let any = false;
    const far = (a: number, b: number) => Math.abs(P[a * 3] - P[b * 3]) * sx > limit || Math.abs(P[a * 3 + 2] - P[b * 3 + 2]) * sz > limit * 1.25;
    const half = (a: number, b: number) => { const key = a < b ? a * 4194304 + b : b * 4194304 + a; let m = mid.get(key); if (m === undefined) { m = P.length / 3; mid.set(key, m); raw.forEach((q, n) => { for (let c = 0; c < size[n]; c++) q.push((q[a * size[n] + c] + q[b * size[n] + c]) / 2); }); } return m; };
    for (let i = 0; i < I.length; i += 3) {
      const [a, b, c] = [I[i], I[i + 1], I[i + 2]], ab = far(a, b), bc = far(b, c), ca = far(c, a); if (!ab && !bc && !ca) { next.push(a, b, c); continue; } any = true;
      if (ab && bc && ca) { const p = half(a, b), q = half(b, c), r = half(c, a); next.push(a, p, r, p, b, q, r, q, c, p, q, r); }
      else if (ab && bc) { const p = half(a, b), q = half(b, c); next.push(p, b, q, a, p, q, a, q, c); }
      else if (bc && ca) { const q = half(b, c), r = half(c, a); next.push(q, c, r, a, b, q, a, q, r); }
      else if (ca && ab) { const r = half(c, a), p = half(a, b); next.push(a, p, r, p, b, c, p, c, r); }
      else if (ab) { const p = half(a, b); next.push(a, p, c, p, b, c); } else if (bc) { const q = half(b, c); next.push(a, b, q, a, q, c); } else { const r = half(c, a); next.push(a, b, r, b, c, r); }
    }
    I = next; if (!any) break;
  }
  const out = new THREE.BufferGeometry(); names.forEach((n, i) => { const a = g.attributes[n] as THREE.BufferAttribute; out.setAttribute(n, new THREE.BufferAttribute(new (a.array.constructor as Float32ArrayConstructor)(raw[i]), size[i], a.normalized)); });
  out.setIndex(I); return out;
}

/** Draws a flat part over a measured flap. `limit` = longest edge it may keep (m), 0 = leave its triangles alone. `most` = triangles it may grow to before the split gets coarser. */
export function drape(flat: THREE.BufferGeometry, o: Outline, w: number, l: number, limit: number, mirror = false, most = Infinity) {
  const wide = Math.max(...o.r.map((v, i) => v - o.l[i])); let g = flat;
  if (limit && flat.index) { g = finer(flat, limit, wide / w, o.long / l); while (g.index!.count / 3 > most && limit < 0.6) { limit *= 1.35; g.dispose(); g = finer(flat, limit, wide / w, o.long / l); } }
  const P = g.attributes.position, N = g.attributes.normal, n = new THREE.Vector3(), side = mirror ? -1 : 1;
  for (let i = 0; i < P.count; i++) {
    const y = P.getY(i), nx = N.getX(i), ny = N.getY(i), nz = N.getZ(i); frame(o, P.getX(i), P.getZ(i), w, l); P.setXYZ(i, side * (M.x + Y.x * y), M.y + Y.y * y, M.z + Y.z * y);
    A.crossVectors(Y, Z); B.crossVectors(Z, X); n.copy(A).multiplyScalar(nx).addScaledVector(B, ny).addScaledVector(A.crossVectors(X, Y), nz); if (A.dot(Z) < 0) n.negate(); n.normalize(); N.setXYZ(i, side * n.x, n.y, n.z);
  }
  if (!g.index) return g; const I = g.index.array, sum = new Float64Array(P.count * 3);
  if ((o.dir > 0) !== mirror) for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; }
  // where a flap runs out into a point the surface turns within one triangle: such a corner takes the normal of its own faces
  for (let i = 0; i < I.length; i += 3) { A.fromBufferAttribute(P, I[i]); B.fromBufferAttribute(P, I[i + 1]).sub(A); X.fromBufferAttribute(P, I[i + 2]).sub(A); B.cross(X); for (let k = 0; k < 3; k++) { const j = I[i + k] * 3; sum[j] += B.x; sum[j + 1] += B.y; sum[j + 2] += B.z; } }
  for (let i = 0; i < P.count; i++) { A.fromArray(sum, i * 3); const q = A.length(); if (q > 1e-9 && A.dot(n.fromBufferAttribute(N, i)) < 0.3 * q) { A.multiplyScalar(1 / q); N.setXYZ(i, A.x, A.y, A.z); } }
  return g;
}
