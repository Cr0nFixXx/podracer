// ===== Whatever stands in the land reaches into it (2026-12-29, issue #33) =====
// Rocks, table mountains and houses were put on the ground at ONE point, their middle. On a slope the side that looks into the valley hung in
// the air, up to 90 m on the Boonta-Kessel. Here every form is asked for its whole underside:
//  - rock grows downwards until its lowest edge is buried (`root`), and where the land breaks away too steeply it is left out,
//  - a house looks for level ground nearby (`levelGround`) and gets a foundation of masonry for what is left (`plinth`),
//  - sand and rubble lie against every foot (`apron`), in the material of the land itself, so that nothing ends in a ruled line.
// Pure numbers apart from the geometry it returns: the node checks ask the same functions as the game.
import * as THREE from 'three';

export type Ground = (x: number, z: number) => number;
const CELLS = 14, feet = new WeakMap<THREE.BufferGeometry, Float32Array>();

/** The underside of a form: the lowest corner in every cell of its footprint (x, y, z in its own units). Overhangs are left out. */
export function footOf(g: THREE.BufferGeometry): Float32Array {
  const old = feet.get(g); if (old) return old;
  const p = g.attributes.position; if (!g.boundingBox) g.computeBoundingBox();
  const b = g.boundingBox!, w = Math.max(1e-6, b.max.x - b.min.x), d = Math.max(1e-6, b.max.z - b.min.z), h = b.max.y - b.min.y, low = new Float32Array(CELLS * CELLS).fill(1e9), at = new Int32Array(CELLS * CELLS).fill(-1), out: number[] = [];
  for (let i = 0; i < p.count; i++) { const k = Math.min(CELLS - 1, Math.floor((p.getZ(i) - b.min.z) / d * CELLS)) * CELLS + Math.min(CELLS - 1, Math.floor((p.getX(i) - b.min.x) / w * CELLS)), y = p.getY(i); if (y < low[k]) { low[k] = y; at[k] = i; } }
  at.forEach((i, k) => { if (i >= 0 && low[k] < b.min.y + h * 0.45) out.push(p.getX(i), p.getY(i), p.getZ(i)); });
  const f = new Float32Array(out); feet.set(g, f); return f;
}

/** Lets a rock grow down into the ground: stretched below its top until every point of its foot lies `bury` metres deep. `most` = how much taller
 *  it may become; a rock that would need more sinks by a third first. null: the land breaks away under it, it cannot stand here. */
export function root(m: THREE.Matrix4, g: THREE.BufferGeometry, ground: Ground, bury: number, most = 1.9): THREE.Matrix4 | null {
  const F = footOf(g), e = m.elements, b = g.boundingBox!, cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2, n = F.length / 3; if (!n) return m;
  let top = e[1] * cx + e[5] * b.max.y + e[9] * cz + e[13], low = 1e9; const y = new Float32Array(n), to = new Float32Array(n);
  for (let i = 0; i < n; i++) { const X = F[i * 3], Y = F[i * 3 + 1], Z = F[i * 3 + 2]; y[i] = e[1] * X + e[5] * Y + e[9] * Z + e[13]; to[i] = ground(e[0] * X + e[4] * Y + e[8] * Z + e[12], e[2] * X + e[6] * Y + e[10] * Z + e[14]) - bury; low = Math.min(low, y[i]); }
  const stretch = (sink: number) => { let k = 1; for (let i = 0; i < n; i++) if (y[i] - sink > to[i]) k = Math.max(k, (top - sink - to[i]) / Math.max(top - y[i], (top - low) * 0.12, 0.5)); return k; };
  let sink = 0, k = stretch(0); if (k === 1) return m;
  if (k > most) { sink = (top - low) * 0.34; k = stretch(sink); if (k > most) return null; }
  const out = m.clone(), o = out.elements; top -= sink; for (let c = 0; c < 3; c++) o[1 + 4 * c] *= k; o[13] = k * (e[13] - sink) + top * (1 - k); return out;
}

const rims = new WeakMap<THREE.BufferGeometry, Float32Array>();
/** The open edge of a form that was modelled to lie against something: corners of triangles without a neighbour, welded by place. Closed forms: empty. */
export function rimOf(g: THREE.BufferGeometry): Float32Array {
  const old = rims.get(g); if (old) return old;
  const P = g.attributes.position, I = g.index, n = I ? I.count : P.count, first = new Map<string, number>(), id = new Int32Array(P.count), seen = new Map<number, number>();
  for (let i = 0; i < P.count; i++) { const k = `${Math.round(P.getX(i) * 500)},${Math.round(P.getY(i) * 500)},${Math.round(P.getZ(i) * 500)}`, j = first.get(k); if (j === undefined) first.set(k, i); id[i] = j ?? i; }
  for (let t = 0; t + 2 < n; t += 3) { const v = [0, 1, 2].map(k => id[I ? I.getX(t + k) : t + k]); if (v[0] === v[1] || v[1] === v[2] || v[0] === v[2]) continue; for (let k = 0; k < 3; k++) { const a = Math.min(v[k], v[(k + 1) % 3]), b = Math.max(v[k], v[(k + 1) % 3]), e = a * P.count + b; seen.set(e, (seen.get(e) ?? 0) + 1); } }
  const at = new Set<number>(); for (const [e, c] of seen) if (c === 1) { at.add(Math.floor(e / P.count)); at.add(e % P.count); }
  const list = [...at], step = Math.max(1, Math.floor(list.length / 220)), out: number[] = []; for (let i = 0; i < list.length; i += step) out.push(P.getX(list[i]), P.getY(list[i]), P.getZ(list[i]));
  const f = new Float32Array(out); rims.set(g, f); return f;
}
/** how far the open edge of a form stands above the ground at worst, metres (below 0: it is buried all the way) */
export function rimGap(m: THREE.Matrix4, g: THREE.BufferGeometry, ground: Ground): number {
  const R = rimOf(g), e = m.elements; let gap = -1e9; for (let i = 0; i < R.length; i += 3) { const x = R[i], y = R[i + 1], z = R[i + 2]; gap = Math.max(gap, e[1] * x + e[5] * y + e[9] * z + e[13] - ground(e[0] * x + e[4] * y + e[8] * z + e[12], e[2] * x + e[6] * y + e[10] * z + e[14])); } return gap;
}
/** A form with an open edge goes down until that edge is buried, by a third of its size at most. Where that is not enough a smaller one is tried, down
 *  to half the size. null: a cut would show, the place stays empty
 *  (ribs of rock hung over the lip of the canyon, their sawn-off back up to 77 m above the valley). */
export function bury(m: THREE.Matrix4, g: THREE.BufferGeometry, ground: Ground, size: number, sink = 0.33): THREE.Matrix4 | null {
  for (const k of [1, 0.78, 0.62, 0.5]) {
    const out = m.clone(), e = out.elements; if (k < 1) { for (const i of [0, 1, 2, 4, 5, 6, 8, 9, 10]) e[i] *= k; e[13] = ground(e[12], e[14]) + (m.elements[13] - ground(m.elements[12], m.elements[14])) * k; }
    const gap = rimGap(out, g, ground); if (gap <= 0.1) return k < 1 ? out : m; if (gap <= size * k * sink) { e[13] -= gap + 0.15; return out; }
  }
  return null;
}

export interface Stand { x: number; z: number; /** height of its floor */ y: number; /** how far the ground drops away under it, metres */ drop: number }
/** The most level place for a building near where it was meant to stand. `free` says whether it may be there; the floor lies on the highest
 *  ground under it (never dug into a slope by more than `dig`). */
export function levelGround(F: Float32Array, at: { x: number; z: number; yaw: number; k: number }, ground: Ground, free: (x: number, z: number) => boolean, dig = 1.6, look = 46): Stand {
  const c = Math.cos(at.yaw), s = Math.sin(at.yaw), base: number[] = []; let low = 1e9; for (let i = 1; i < F.length; i += 3) low = Math.min(low, F[i]);
  for (let i = 0; i < F.length; i += 3) if (F[i + 1] < low + 1.6) base.push((F[i] * c + F[i + 2] * s) * at.k, (F[i + 2] * c - F[i] * s) * at.k);
  const try1 = (x: number, z: number): Stand & { cost: number } => { let lo = 1e9, hi = -1e9; for (let i = 0; i < base.length; i += 2) { const h = ground(x + base[i], z + base[i + 1]); if (h < lo) lo = h; if (h > hi) hi = h; } const y = Math.max(lo, hi - dig); return { x, z, y, drop: y - lo, cost: hi - lo + 0.05 * Math.hypot(x - at.x, z - at.z) }; };
  let best = try1(at.x, at.z); if (best.cost > 1.2) for (const r of [7, 14, 22, 32, look]) for (let k = 0; k < 12; k++) { const a = (k + r * 0.1) / 12 * Math.PI * 2, x = at.x + r * Math.cos(a), z = at.z + r * Math.sin(a); if (!free(x, z)) continue; const q = try1(x, z); if (q.cost < best.cost) best = q; }
  return best;
}

/** outline of a footprint, counter-clockwise, `out` metres wider (convex hull of the foot in the world) */
export function outline(F: Float32Array, m: THREE.Matrix4, out: number, above = 2.2): [number, number][] {
  const e = m.elements, p: [number, number][] = []; let low = 1e9; for (let i = 1; i < F.length; i += 3) low = Math.min(low, F[i]);
  for (let i = 0; i < F.length; i += 3) if (F[i + 1] < low + above) p.push([e[0] * F[i] + e[4] * F[i + 1] + e[8] * F[i + 2] + e[12], e[2] * F[i] + e[6] * F[i + 1] + e[10] * F[i + 2] + e[14]]);
  p.sort((a, b) => a[0] - b[0] || a[1] - b[1]); if (p.length < 3) return p;
  const cross = (o: number[], a: number[], b: number[]) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = (l: [number, number][]) => { const h: [number, number][] = []; for (const q of l) { while (h.length > 1 && cross(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q); } h.pop(); return h; };
  const h = [...half(p), ...half([...p].reverse())], cx = h.reduce((t, q) => t + q[0], 0) / h.length, cz = h.reduce((t, q) => t + q[1], 0) / h.length;
  return h.map(([x, z]) => { const d = Math.hypot(x - cx, z - cz) || 1; return [x + (x - cx) / d * out, z + (z - cz) / d * out]; });
}
/** the outline in steps of about `step` metres, corners rounded */
export function rounded(h: [number, number][], step: number): [number, number][] {
  const out: [number, number][] = []; for (let i = 0; i < h.length; i++) { const a = h[i], b = h[(i + 1) % h.length], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); for (let k = 0; k < n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
  for (let pass = 0; pass < 2; pass++) { const src = out.map(q => [...q] as [number, number]); for (let i = 0; i < out.length; i++) { const p = src[(i + src.length - 1) % src.length], q = src[(i + 1) % src.length]; out[i] = [src[i][0] * 0.5 + (p[0] + q[0]) * 0.25, src[i][1] * 0.5 + (p[1] + q[1]) * 0.25]; } }
  return out;
}

const rand = (a: number, b: number) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
export interface Masonry { pos: number[]; nor: number[]; uv: number[]; tint: number[]; mask: number[]; idx: number[] }
export const masonry = (): Masonry => ({ pos: [], nor: [], uv: [], tint: [], mask: [], idx: [] });
/** colour of the stone 0 … 255 and its kind in the skin of the buildings (2 = stone, tools/blender/tatooine.py) */
export interface Ashlar { tone: [number, number, number]; course?: number; long?: number }

/** A foundation of rough blocks from the floor of a building down into the ground, leaning in a little, with a ledge on top. */
export function plinth(o: Masonry, h: [number, number][], top: number, ground: Ground, { tone, course = 1.05, long = 1.9 }: Ashlar, seed: number) {
  const line = rounded(h, long), n = line.length; if (n < 6) return; const cx = line.reduce((t, q) => t + q[0], 0) / n, cz = line.reduce((t, q) => t + q[1], 0) / n;
  const block = (a: [number, number], b: [number, number], y0: number, y1: number, outA: number, outB: number, r: number) => { // a stone with worn edges: its face stands out a little from its rim
    const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; let nx = dz / l, nz = -dx / l; if (nx * (a[0] - cx) + nz * (a[1] - cz) < 0) { nx = -nx; nz = -nz; }
    const g = 0.045, e = 0.11 + 0.05 * r, face = 0.1 + 0.16 * r, P = (u: number, y: number, d: number) => [a[0] + dx * u + nx * (d + outA + (outB - outA) * u), y, a[1] + dz * u + nz * (d + outA + (outB - outA) * u)], base = o.pos.length / 3, eu = e / l, gu = g / l, shade = 0.82 + 0.3 * r;
    const rows: [number, number, number][] = [[gu, y0 + g, 0], [1 - gu, y0 + g, 0], [1 - gu, y1 - g, 0], [gu, y1 - g, 0], [gu + eu, y0 + g + e, face], [1 - gu - eu, y0 + g + e, face], [1 - gu - eu, y1 - g - e, face], [gu + eu, y1 - g - e, face]];
    rows.forEach(([u, y, d], k) => { const p = P(u, y, d), edge = k < 4 ? 1 : 0, sx = u < 0.5 ? -1 : 1, sy = k % 4 < 2 ? -1 : 1, t = 0.45, q = Math.hypot(1, t, t); o.pos.push(...p); o.nor.push((nx + dx / l * sx * t) / q, sy * t / q, (nz + dz / l * sx * t) / q); o.uv.push(Math.abs(nx) > Math.abs(nz) ? p[2] : p[0], y); o.tint.push(...tone.map(v => Math.min(255, Math.round(v * shade))), 242); o.mask.push(edge ? 150 : 30, edge ? 96 : 235, 0, 64); });
    const Q = (i: number, j: number, k: number, m: number) => { const A = o.pos, at = (v: number) => [A[(base + v) * 3], A[(base + v) * 3 + 1], A[(base + v) * 3 + 2]], [p, q, r2] = [at(i), at(j), at(k)], ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], vx = r2[0] - p[0], vy = r2[1] - p[1], vz = r2[2] - p[2], c = (uy * vz - uz * vy) * nx + (ux * vy - uy * vx) * nz; if (c >= 0) o.idx.push(base + i, base + j, base + k, base + i, base + k, base + m); else o.idx.push(base + i, base + k, base + j, base + i, base + m, base + k); };
    Q(4, 5, 6, 7); Q(0, 1, 5, 4); Q(1, 2, 6, 5); Q(2, 3, 7, 6); Q(3, 0, 4, 7);
  };
  let low = 1e9; const g = line.map(([x, z]) => { const y = ground(x, z); low = Math.min(low, y); return y; }), rows = Math.min(60, Math.ceil((top - low + 1.4) / course));
  for (let c = 0; c < rows; c++) for (let i = 0; i < n; i++) {
    const y1 = top - c * course, y0 = y1 - course, j = (i + 1) % n; if (y1 < Math.min(g[i], g[j]) - 0.8) continue;
    const lean = 0.075 * c * course + (c === 0 ? 0.28 : 0), s = c % 2 ? 0.5 : 0, A = line[i], B = line[j], C = line[(j + 1) % n], a: [number, number] = [A[0] + (B[0] - A[0]) * s, A[1] + (B[1] - A[1]) * s], b: [number, number] = [B[0] + (C[0] - B[0]) * s, B[1] + (C[1] - B[1]) * s]; block(a, b, y0, y1, lean, lean, rand(i * 7 + c * 131, seed));
  }
  { const base = o.pos.length / 3; line.forEach(([x, z], i) => { const d = Math.hypot(x - cx, z - cz) || 1; o.pos.push(x + (x - cx) / d * 0.3, top, z + (z - cz) / d * 0.3); o.nor.push(0, 1, 0); o.uv.push(x, z); o.tint.push(...tone, 245); o.mask.push(60, 230, 0, 64); void i; }); o.pos.push(cx, top, cz); o.nor.push(0, 1, 0); o.uv.push(cx, cz); o.tint.push(...tone, 245); o.mask.push(0, 230, 0, 64);
    for (let i = 0; i < n; i++) { const a = base + i, b = base + (i + 1) % n, m = base + n, A = o.pos, up = (A[b * 3 + 2] - A[a * 3 + 2]) * (A[m * 3] - A[a * 3]) - (A[b * 3] - A[a * 3]) * (A[m * 3 + 2] - A[a * 3 + 2]); if (up > 0) o.idx.push(a, b, m); else o.idx.push(a, m, b); } }
}

/** Sand and rubble against a foot: rings from the wall (`high` metres up) out to the ground, `wide` metres away. Rows of a grid, `n + 1` columns. */
export function apron(h: [number, number][], foot: (x: number, z: number) => number, ground: Ground, high: number, wide: number, seed: number): { pos: Float32Array; cols: number; rows: number } | null {
  const line = rounded(h, 1.5), n = line.length; if (n < 6) return null; const cx = line.reduce((t, q) => t + q[0], 0) / n, cz = line.reduce((t, q) => t + q[1], 0) / n, U = [-0.14, 0, 0.1, 0.22, 0.38, 0.56, 0.76, 1, 1.18], pos = new Float32Array(U.length * (n + 1) * 3);
  U.forEach((u, r) => { for (let i = 0; i <= n; i++) {
    const [x, z] = line[i % n], d = Math.hypot(x - cx, z - cz) || 1, a = Math.atan2(z - cz, x - cx), v = 0.62 + 0.38 * Math.sin(a * 3 + seed) * Math.cos(a * 5 - seed * 1.7), w = wide * (0.55 + 0.75 * v), px = x + (x - cx) / d * w * u, pz = z + (z - cz) / d * w * u, g = ground(px, pz), t = Math.max(0, Math.min(1, u)), lie = (1 - t) ** 1.7;
    const y = u >= 1 ? g + (u > 1 ? -0.9 : 0.02) : g + 0.04 + Math.max(0, foot(x, z) - ground(x, z) + high * v) * lie * (u < 0 ? 1.04 : 1); pos.set([px, y, pz], (r * (n + 1) + i) * 3);
  } });
  return { pos, cols: n + 1, rows: U.length };
}

/** Aprons as one sheet of land: the same attributes as the mesh of the terrain, so that its material carries on without a seam. */
export function landSheet(list: { pos: Float32Array; cols: number; rows: number }[]): THREE.BufferGeometry | null {
  if (!list.length) return null; const n = list.reduce((t, a) => t + a.pos.length / 3, 0), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), col = new Float32Array(n * 3), spl = new Float32Array(n * 4), idx: number[] = []; let at = 0;
  for (const a of list) {
    pos.set(a.pos, at * 3);
    for (let r = 0; r + 1 < a.rows; r++) for (let c = 0; c + 1 < a.cols; c++) { const i = at + r * a.cols + c, j = i + 1, k = i + a.cols, m = k + 1; for (const [p, q, w] of [[i, j, k], [j, m, k]]) {
      const ax = pos[q * 3] - pos[p * 3], ay = pos[q * 3 + 1] - pos[p * 3 + 1], az = pos[q * 3 + 2] - pos[p * 3 + 2], bx = pos[w * 3] - pos[p * 3], by = pos[w * 3 + 1] - pos[p * 3 + 1], bz = pos[w * 3 + 2] - pos[p * 3 + 2]; let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const up = ny >= 0; if (!up) { nx = -nx; ny = -ny; nz = -nz; }
      if (up) idx.push(p, q, w); else idx.push(p, w, q); for (const e of [p, q, w]) { nor[e * 3] += nx; nor[e * 3 + 1] += ny; nor[e * 3 + 2] += nz; } } }
    for (let r = 0; r < a.rows; r++) { const i = at + r * a.cols, j = i + a.cols - 1; for (let c = 0; c < 3; c++) nor[i * 3 + c] = nor[j * 3 + c] = nor[i * 3 + c] + nor[j * 3 + c]; }
    for (let i = at; i < at + a.pos.length / 3; i++) {
      const l = Math.hypot(nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]) || 1; for (let c = 0; c < 3; c++) nor[i * 3 + c] /= l; const x = pos[i * 3], z = pos[i * 3 + 2], v = 0.94 + 0.1 * rand(Math.floor(x / 3), Math.floor(z / 3));
      uv[i * 2] = x / 30; uv[i * 2 + 1] = z / 30; col[i * 3] = v * 1.02; col[i * 3 + 1] = v; col[i * 3 + 2] = v * 0.97; spl[i * 4] = 0.1 + 0.35 * rand(Math.floor(x / 5) + 7, Math.floor(z / 5)); spl[i * 4 + 2] = 0.15;
    }
    at += a.pos.length / 3;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aSplat', new THREE.BufferAttribute(spl, 4));
  g.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
}
