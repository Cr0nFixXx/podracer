// The far stage of a Gegner, measured off its near model. What is left of a racer at 60 m is its outline and its paint, so both are read from the
// real thing instead of being drawn a second time: a racer that gets a new shape takes its far stage along.
//   1 points spread evenly over the near surface, each knows its material (`scatter`)
//   2 a ring that stands free (ring wing, rotor duct) shows as a gap in the view along the axis (`gapOf`)
//   3 the closed body becomes one skin with its edges and stations where the outline bends most (`shape`, `pick`)
//   4 what stands off it (fins, claws, rails, hoops) becomes a bar or a band each, the biggest first (`outer`)
// One mesh with vertex colours. Material-free and without chance: the audit counts the same triangles on every build.
import * as THREE from 'three';
import { ALLOY, MASK } from './forge';

const { PI, abs, atan2, ceil, cos, floor, hypot, max, min, round, sin } = Math, TAU = 2 * PI;
/** sub-steps round the axis, metres per step along it, area per point (m²), and how far something stands off before it is a part of its own */
const NA = 48, STEP = 0.14, GRAIN = 0.009, STAND = 0.17;

/** What metals and fabrics of the near stage look like from afar. Paint keeps its own two colours, suit and skin come from the driver. */
const TONE: Record<string, string> = {
  steel: '#7f858c', dark: '#1b1d20', chrome: '#a3a9b1', copper: '#865e44', brass: '#b3904e', titan: '#8b857d', burnt: '#554a46', iron: '#53575c',
  rubber: '#161618', carbon: '#1f2226', glass: '#21303b', interior: '#25272b', leather: '#463229', visor: '#101a24', hazard: '#a47f1f', suit: '#555555', skin: '#9a7a62',
};
const KEYS = Object.keys(TONE), PAINT = KEYS.length, toneOf = (k: string) => max(0, KEYS.indexOf(k)), DARK = toneOf('dark');
const METAL: Record<number, number> = { [ALLOY.titan]: toneOf('titan'), [ALLOY.brass]: toneOf('brass'), [ALLOY.burnt]: toneOf('burnt'), [ALLOY.iron]: toneOf('iron'), [ALLOY.polished]: toneOf('chrome') };

/** A piece of the near model: where it sits, and the runs of its index that stay out. */
export interface NearPart { g: THREE.BufferGeometry; key: string; at: THREE.Vector3; bank: boolean; skip?: { start: number; count: number }; /** first corner of the index that counts */ from?: number; /** corners from here on stay out (cables) */ upTo?: number }
/** The line a body is measured round: `n` edges, `s` stations, at most `bars` parts that stand off. */
export interface FarAxis { x: number; y: number; z: number; R: number; reach: number; n: number; s: number; bars: number; /** triangles it may use */ room: number; /** an engine breathes at the front, a cockpit has a nose */ open: boolean }
interface Cloud { x: number[]; y: number[]; z: number[]; tone: number[]; second: number[] }
const cloud = (): Cloud => ({ x: [], y: [], z: [], tone: [], second: [] });
const wrap = (a: number) => a - TAU * round(a / TAU);

/** Spreads points over every triangle, one per `GRAIN` of surface. `own` says which body a point belongs to. */
function scatter(parts: NearPart[], own: (x: number, y: number, z: number, bank: boolean) => number, out: Cloud[], c1: THREE.Color, c2: THREE.Color) {
  const dr = c2.r - c1.r, dg = c2.g - c1.g, db = c2.b - c1.b, len = dr * dr + dg * dg + db * db; let carry = 0, n = 0;
  for (const { g, key, at, bank, skip, from = 0, upTo = Infinity } of parts) {
    const p = g.attributes.position, idx = g.index, col = key === 'hull' ? g.attributes.color : undefined, fin = g.attributes.aFinish, mask = g.attributes[MASK], count = idx ? idx.count : p.count, first = key === 'hull' ? PAINT : toneOf(key);
    for (let t = from; t < count; t += 3) {
      if (skip && t >= skip.start && t < skip.start + skip.count) continue;
      const i = idx ? idx.getX(t) : t, j = idx ? idx.getX(t + 1) : t + 1, k = idx ? idx.getX(t + 2) : t + 2; if (i >= upTo) continue;
      const ax = p.getX(i), ay = p.getY(i), az = p.getZ(i), bx = p.getX(j) - ax, by = p.getY(j) - ay, bz = p.getZ(j) - az, cx = p.getX(k) - ax, cy = p.getY(k) - ay, cz = p.getZ(k) - az;
      carry += hypot(by * cz - bz * cy, bz * cx - bx * cz, bx * cy - by * cx) / 2; if (carry < GRAIN) continue;
      let tone = first, second = 0;
      if (col && len > 1e-5) second = max(0, min(1, (((col.getX(i) + col.getX(j) + col.getX(k)) / 3 - c1.r) * dr + ((col.getY(i) + col.getY(j) + col.getY(k)) / 3 - c1.g) * dg + ((col.getZ(i) + col.getZ(j) + col.getZ(k)) / 3 - c1.b) * db) / len));
      else if (key === 'steel' || key === 'copper' || key === 'chrome') { if (fin && fin.getX(i) > 0.5) tone = toneOf(key === 'steel' ? 'dark' : 'chrome'); else if (mask) tone = METAL[round(mask.getW(i) * 8)] ?? first; }
      while (carry >= GRAIN) {
        carry -= GRAIN; n++; let u = (n * 0.7548776662466927) % 1, v = (n * 0.5698402909980532) % 1; if (u + v > 1) { u = 1 - u; v = 1 - v; }
        const x = at.x + ax + u * bx + v * cx, y = at.y + ay + u * by + v * cy, z = at.z + az + u * bz + v * cz, o = out[own(x, y, z, bank)]; if (!o) continue;
        o.x.push(x); o.y.push(y); o.z.push(z); o.tone.push(tone); o.second.push(second);
      }
    }
  }
}

/** Radius of an open gap round the axis: hardly anything in it, seen along the axis, but nearly closed rings inside and outside. */
function gapOf(r: Float32Array, a: Uint8Array) {
  const NR = 50, W = 0.06, hit = new Uint8Array(NA * NR), cover = new Float32Array(NR);
  for (let i = 0; i < r.length; i++) { const k = floor(r[i] / W); if (k < NR) hit[a[i] * NR + k] = 1; }
  for (let k = 0; k < NR; k++) { let n = 0; for (let j = 0; j < NA; j++) n += hit[j * NR + k]; cover[k] = n / NA; }
  for (let k = 4; k < NR - 3; k++) {
    if (cover[k] >= 0.42) continue; let e = k; while (e < NR && cover[e] < 0.42) e++;
    if (e - k >= 3) { let ring = false; for (let q = e; q < NR; q++) if (cover[q] >= 0.62) ring = true; return ring ? (k + e) / 2 * W : Infinity; } k = e;
  }
  return Infinity;
}

/** Corners and paint of the far stage. Every face has one colour. */
class Mesh {
  get count() { return this.pos.length / 9; }
  readonly pos: number[] = []; readonly nor: number[] = []; readonly col: number[] = []; readonly tag: number[] = [];
  tri(p: number[][], n: number[][], c: THREE.Color, tag: number) { for (let i = 0; i < 3; i++) { this.pos.push(p[i][0], p[i][1], p[i][2]); this.nor.push(n[i][0], n[i][1], n[i][2]); this.col.push(c.r, c.g, c.b); this.tag.push(0, 0, tag); } }
  /** flat quad, corners counter-clockwise from outside */
  flat(p: number[][], c: THREE.Color, tag: number) { const n = facing(p[0], p[1], p[2], p[3]); this.tri([p[0], p[1], p[2]], [n, n, n], c, tag); this.tri([p[0], p[2], p[3]], [n, n, n], c, tag); }
  build() {
    const g = new THREE.BufferGeometry(), n = this.pos.length / 3; g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3)); g.setAttribute('aLiv', new THREE.Float32BufferAttribute(this.tag, 3)); g.setIndex(Array.from({ length: n }, (_, i) => i)); g.computeBoundingSphere(); return g;
  }
}
/** normal of a quad from its two diagonals, so a corner that has shrunk to a point does no harm */
function facing(a: number[], b: number[], c: number[], d: number[]) {
  const ux = c[0] - a[0], uy = c[1] - a[1], uz = c[2] - a[2], vx = d[0] - b[0], vy = d[1] - b[1], vz = d[2] - b[2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = hypot(x, y, z) || 1;
  return [x / l, y / l, z / l];
}

/** Adds stations to `at` where straight lines between them miss the shape most, until `n` of them or none is further off than `tol`. */
function pick(at: number[], n: number, tol: number, miss: (a: number, i: number, b: number) => number) {
  while (at.length < n) {
    let worst = tol, best = -1; for (let k = 0; k + 1 < at.length; k++) for (let i = at[k] + 1; i < at[k + 1]; i++) { const d = miss(at[k], i, at[k + 1]); if (d > worst) { worst = d; best = i; } }
    if (best < 0) break; at.push(best); at.sort((p, q) => p - q);
  }
  return at;
}
const most = (votes: Float32Array | number[]) => { let k = 0; for (let i = 1; i < votes.length; i++) if (votes[i] > votes[k]) k = i; return k; };

interface Face { quad: number[][]; normals: number[][]; tone: number; share: number; area: number; front: boolean }

function shape(m: Mesh, C: Cloud, ax: FarAxis, colors: THREE.Color[], c1: THREE.Color, c2: THREE.Color, tag: number) {
  const N = C.x.length, start = m.count; if (N < 40) return;
  const r = new Float32Array(N), phi = new Float32Array(N), ia = new Uint8Array(N); let z0 = Infinity, z1 = -Infinity;
  for (let i = 0; i < N; i++) { const dx = C.x[i] - ax.x, dy = C.y[i] - ax.y; r[i] = hypot(dx, dy); phi[i] = atan2(dx, dy); ia[i] = ((round(phi[i] / TAU * NA) % NA) + NA) % NA; z0 = min(z0, C.z[i]); z1 = max(z1, C.z[i]); }
  const nz = max(6, min(80, ceil((z1 - z0) / STEP))), dz = (z1 - z0) / nz, iz = new Uint8Array(N); for (let i = 0; i < N; i++) iz[i] = min(nz - 1, floor((C.z[i] - z0) / dz));
  const gap = gapOf(r, ia), top = new Float32Array(nz * NA), B = new Float32Array(nz * NA), at = (z: number, a: number) => z * NA + ((a % NA) + NA) % NA;
  for (let i = 0; i < N; i++) if (r[i] < gap) { const q = at(iz[i], ia[i]); if (r[i] > top[q]) top[q] = r[i]; }
  for (let z = 0; z < nz; z++) {
    for (let a = 0; a < NA; a++) if (!top[at(z, a)]) { const p = top[at(z, a - 1)], q = top[at(z, a + 1)]; if (p && q) top[at(z, a)] = (p + q) / 2; } // (a step no point fell into)
    // thin things that stand on the body are cut off it: shrink round the axis, then grow back
    const mid = Array.from(top.subarray(z * NA, z * NA + NA)).sort((p, q) => p - q)[NA >> 1], w = max(1, min(4, round(0.17 / (max(0.3, mid) * TAU / NA)))), low = new Float32Array(NA);
    for (let a = 0; a < NA; a++) { let v = Infinity; for (let d = -w; d <= w; d++) v = min(v, top[at(z, a + d)]); low[a] = v; }
    for (let a = 0; a < NA; a++) { let v = 0; for (let d = -w; d <= w; d++) v = max(v, low[((a + d) % NA + NA) % NA]); const t = top[at(z, a)]; B[at(z, a)] = t - v < STAND ? t : v; }
  }
  // an open tub is closed by a deck from rim to rim
  const chord = (F: Float32Array, z: number, a: number, i: number, b: number) => { const p = F[at(z, a)], q = F[at(z, b)], u = (i - a) / NA * TAU, w = (b - i) / NA * TAU; return p * q * sin(u + w) / max(1e-4, p * sin(u) + q * sin(w)); };
  const cover = new Float32Array(nz); for (let z = 0; z < nz; z++) { for (let a = 0; a < NA; a++) if (B[at(z, a)] > 0.12) cover[z] += 1 / NA; }
  if (!ax.open) for (let z = 0; z < nz; z++) { if (cover[z] < 0.42 || cover[z] > 0.99) continue; const was = B.slice(z * NA, z * NA + NA), full = (a: number) => was[((a % NA) + NA) % NA] > 0.12; for (let a = 0; a < NA; a++) if (!full(a)) { let u = a, w = a; while (!full(u)) u--; while (!full(w)) w++; if (w - u < NA * 0.48) B[at(z, a)] = max(0.08, chord(B, z, u, a, w)); } cover[z] = 1; }
  // the closed part: the longest stretch that is covered nearly all round
  const runs: [number, number][] = []; for (let z = 0, from = -1, miss = 0; z <= nz; z++) { const shut = z < nz && cover[z] >= 0.72; if (shut) { if (from < 0) from = z; miss = 0; } else if (++miss > 2 || z === nz) { if (from >= 0) runs.push([from, z - miss]); from = -1; } }
  // two long pieces with an open stretch between them (bare coils, a shaft) are one body, single hoops in front of it are not
  for (let k = 0; k + 1 < runs.length;) { const [p, q] = [runs[k], runs[k + 1]]; if (p[1] - p[0] >= 5 && q[1] - q[0] >= 5 && q[0] - p[1] < 11) { p[1] = q[1]; runs.splice(k + 1, 1); } else k++; }
  let [i0, i1] = runs.reduce((p, q) => (q[1] - q[0] > p[1] - p[0] ? q : p), [0, -1] as [number, number]);
  const body = i1 > i0; let front = 0;
  if (body) {
    i1 = min(nz - 1, i1);
    // a spinner in front of the intake is not the body
    const mid = (z: number) => Array.from(B.subarray(z * NA, z * NA + NA)).sort((p, q) => p - q)[NA >> 1], mids = Array.from({ length: nz }, (_, z) => (z >= i0 && z <= i1 ? mid(z) : 0));
    if (ax.open) while (i1 > i0 + 4 && mids[i1] < 0.6 * max(mids[i1 - 1], mids[i1 - 2], mids[i1 - 3], mids[i1 - 4], mids[max(0, i1 - 5)])) i1--;
    front = mids[i1];
    // the rim of an intake is raked: where the last steps look past it onto the vanes, it keeps the radius it had
    if (ax.open) for (let z = max(i0 + 1, i1 - 4); z <= i1; z++) for (let a = 0; a < NA; a++) if (B[at(z, a)] < B[at(z - 1, a)] * 0.78) B[at(z, a)] = B[at(z - 1, a)];
    for (let z = i0; z <= i1; z++) for (let a = 0; a < NA; a++) if (B[at(z, a)] < 0.12) { let v = 0, n = 0; for (let d = 1; d < 5; d++) for (const q of [B[at(z, a - d)], B[at(z, a + d)], z - d >= i0 ? B[at(z - d, a)] : 0, z + d <= i1 ? B[at(z + d, a)] : 0]) if (q > 0.12) { v += q / d; n += 1 / d; } if (n) B[at(z, a)] = v / n; }
    // edges: evenly round a barrel, on the corners of everything else
    const off = (a: number, i: number, b: number) => { let d = 0; for (let z = i0; z <= i1; z++) d += abs(B[at(z, i)] - chord(B, z, a, i, b)); return d / (i1 - i0 + 1); };
    const even = Array.from({ length: ax.n + 1 }, (_, i) => round(i * NA / ax.n)); let far = 0; for (let k = 0; k < ax.n; k++) for (let i = even[k] + 1; i < even[k + 1]; i++) far = max(far, off(even[k], i, even[k + 1]));
    const edge = far < 0.07 ? even : pick([0, NA / 4, NA / 2, NA * 3 / 4, NA], ax.n + 1, 0.012, off), n = edge.length - 1;
    const stops = pick([i0, i1], ax.s, 0.018, (a, i, b) => { let d = 0; for (let k = 0; k < n; k++) d += abs(B[at(i, edge[k])] - (B[at(a, edge[k])] + (B[at(b, edge[k])] - B[at(a, edge[k])]) * (i - a) / (b - a))); return d / n; }), S = stops.length;
    // what each face is made of: every point near the skin votes
    const rowOf = new Uint8Array(nz), colOf = new Uint8Array(NA), votes = Array.from({ length: (S - 1) * n }, () => new Float32Array(PAINT + 1)), second = new Float32Array((S - 1) * n), nose = [new Float32Array(PAINT + 1), new Float32Array(PAINT + 1)];
    for (let z = i0, s = 0; z <= i1; z++) { while (s < S - 2 && z >= stops[s + 1]) s++; rowOf[z] = s; } for (let a = 0, k = 0; a < NA; a++) { while (k < n - 1 && a >= edge[k + 1]) k++; colOf[a] = k; }
    for (let i = 0; i < N; i++) {
      if (iz[i] < i0 || iz[i] > i1 || r[i] > gap) continue; const b = B[at(iz[i], ia[i])], t = C.tone[i];
      if (iz[i] > i1 - 3 && r[i] < b * 0.8) nose[1][t]++; if (iz[i] < i0 + 3 && r[i] < b * 0.8) nose[0][t]++;
      if (r[i] < min(b, top[at(iz[i], ia[i])]) - 0.045 || r[i] > b + STAND) continue; const f = rowOf[iz[i]] * n + colOf[ia[i]]; votes[f][t]++; if (t === PAINT) second[f] += C.second[i];
    }
    const swell = edge === even ? 1 + 0.5 * (1 - cos(PI / n)) : 1, zAt = (s: number) => z0 + dz * (s === 0 ? i0 : s === S - 1 ? i1 + 1 : stops[s] + 0.5);
    const P = stops.map((z, s) => Array.from({ length: n }, (_, k) => { const a = edge[k] / NA * TAU, q = B[at(z, edge[k])] * swell; return [ax.x + sin(a) * q, ax.y + cos(a) * q, zAt(s)]; }));
    const faces: Face[] = [], FN: number[][] = []; for (let s = 0; s < S - 1; s++) for (let k = 0; k < n; k++) { const quad = [P[s][k], P[s + 1][k], P[s + 1][(k + 1) % n], P[s][(k + 1) % n]], v = votes[s * n + k], sum = v.reduce((p, q) => p + q, 0), nn = facing(quad[0], quad[1], quad[2], quad[3]);
      if (nn[0] * (quad[0][0] + quad[2][0] - 2 * ax.x) + nn[1] * (quad[0][1] + quad[2][1] - 2 * ax.y) < 0) { nn[0] = -nn[0]; nn[1] = -nn[1]; nn[2] = -nn[2]; quad.reverse(); }
      const area = hypot(quad[2][0] - quad[0][0], quad[2][1] - quad[0][1], quad[2][2] - quad[0][2]) * hypot(quad[3][0] - quad[1][0], quad[3][1] - quad[1][1], quad[3][2] - quad[1][2]) / 2, tone = sum ? most(v) : -1;
      FN.push(nn); faces.push({ quad, normals: [], tone, share: tone === PAINT ? second[s * n + k] / v[PAINT] : 0, area, front: zAt(s) + zAt(s + 1) > z0 * 2 + dz * (i0 + i1 + 1) }); }
    // a face nothing voted for takes the one beside it
    faces.forEach((f, i) => { if (f.tone >= 0) return; const s = floor(i / n), k = i % n, by = [faces[s * n + (k + 1) % n], faces[s * n + (k + n - 1) % n], faces[i - n], faces[i + n]].find(q => q && q.tone >= 0); f.tone = by?.tone ?? DARK; f.share = by?.share ?? 0; });
    // round where the skin is round, sharp where it turns by more than 45 degrees
    faces.forEach((f, i) => { const s = floor(i / n), k = i % n; f.normals = f.quad.map(q => { const vs = q === P[s][k] || q === P[s][(k + 1) % n] ? s : s + 1, vk = q === P[vs][k] ? k : (k + 1) % n; let x = 0, y = 0, z = 0; for (const [a, b] of [[vs - 1, vk], [vs - 1, vk + n - 1], [vs, vk], [vs, vk + n - 1]]) { if (a < 0 || a > S - 2) continue; const o = FN[a * n + b % n]; if (o[0] * FN[i][0] + o[1] * FN[i][1] + o[2] * FN[i][2] > 0.7) { x += o[0]; y += o[1]; z += o[2]; } } const l = hypot(x, y, z) || 1; return [x / l, y / l, z / l]; }); });
    // One of the two colours per face, never a mixture (red and white would be pink). The faces that show most of the second one get it, until front and rear show as much of it as they do from near.
    for (const front of [true, false]) { const own = faces.filter(f => f.front === front && f.tone === PAINT).sort((p, q) => q.share - p.share); let due = 0, done = 0; for (const f of own) due += f.share * f.area; for (const f of own) { const two = done + f.area / 2 <= due; if (two) done += f.area; f.share = two ? 1 : 0; } }
    const tint = (tone: number, share: number) => (tone === PAINT ? share > 0.5 ? c2 : c1 : colors[tone]);
    for (const f of faces) { const c = tint(f.tone, f.share), t = f.tone === PAINT ? tag : 9; m.tri([f.quad[0], f.quad[1], f.quad[2]], [f.normals[0], f.normals[1], f.normals[2]], c, t); m.tri([f.quad[0], f.quad[2], f.quad[3]], [f.normals[0], f.normals[2], f.normals[3]], c, t); }
    // both ends: a lip and the dark behind it, or a closed nose
    for (const e of [1, 0]) {
      const s = e ? S - 1 : 0, dir = e ? 1 : -1, lip = ax.open ? 0.86 : 0.55, deep = ax.open ? -0.12 * dir : 0.05 * dir, ring = P[s], in_ = ring.map(q => [ax.x + (q[0] - ax.x) * lip, ax.y + (q[1] - ax.y) * lip, q[2] + deep]), hub = [ax.x, ax.y, ring[0][2] + deep * 1.4], row = (e ? S - 2 : 0) * n, end = most(nose[e]), c = ax.open ? colors[DARK] : tint(end, 0), N1 = [0, 0, dir];
      for (let k = 0; k < n; k++) { const q = (k + 1) % n, f = faces[row + k], a = [ring[k], ring[q], in_[q], in_[k]]; if (facing(a[0], a[1], a[2], a[3])[2] * dir < 0) a.reverse(); m.flat(a, tint(f.tone, f.share), f.tone === PAINT ? tag : 9); const b = [in_[k], in_[q], hub]; const cr = (b[1][0] - b[0][0]) * (b[2][1] - b[0][1]) - (b[1][1] - b[0][1]) * (b[2][0] - b[0][0]); if (cr * dir < 0) b.reverse(); m.tri(b, [N1, N1, N1], c, !ax.open && end === PAINT ? tag : 9); }
    }
  }
  // ---- what stands off: inside the gap on the body, outside it the free rings
  const parts: { size: number; cost: number; make: () => void }[] = [];
  for (const outside of gap < Infinity ? [false, true] : [false]) {
    const lab = new Int16Array(nz * NA), pts = new Map<number, number[]>(); let labels = 0;
    const is = (i: number) => (outside ? r[i] >= gap : r[i] < gap && (!body || iz[i] < i0 || iz[i] > i1 ? r[i] > 0.1 : r[i] > B[at(iz[i], ia[i])] + 0.09));
    const mask = new Uint8Array(nz * NA), high = new Uint8Array(nz * NA); for (let i = 0; i < N; i++) if (is(i)) { const q = at(iz[i], ia[i]); mask[q] = 1; if (outside || !body || iz[i] < i0 || iz[i] > i1 || r[i] > B[q] + STAND) high[q] = 1; }
    // thin hoops that bridge rails are taken out first, the rails run on through them
    const ringAt = new Uint8Array(nz); if (!outside) { const full = Array.from({ length: nz }, (_, z) => { let n = 0; for (let a = 0; a < NA; a++) n += high[at(z, a)]; return n / NA; }); for (let z = 0; z < nz; z++) if (full[z] > 0.66 && min(full[z - 2] ?? 0, full[z + 2] ?? 0, full[z - 1] ?? 0, full[z + 1] ?? 0) < 0.6 && !(body && z >= i0 && z <= i1)) ringAt[z] = 1; }
    for (let z = 0; z < nz; z++) if (ringAt[z]) { let e = z; while (e + 1 < nz && ringAt[e + 1]) e++; labels++; const list: number[] = []; for (let i = 0; i < N; i++) if (iz[i] >= z && iz[i] <= e && r[i] < gap && r[i] > front * 0.6) list.push(i); pts.set(labels, list); for (let k = z; k <= e; k++) for (let a = 0; a < NA; a++) mask[at(k, a)] = high[at(k, a)] = 0; z = e; }
    for (let q = 0; q < lab.length; q++) { if (!high[q] || lab[q]) continue; labels++; const todo = [q]; lab[q] = labels; while (todo.length) { const c = todo.pop()!, z = floor(c / NA), a = c % NA; for (let u = -2; u <= 2; u++) for (let v = -1; v <= 1; v++) { if (z + u < 0 || z + u >= nz) continue; const o = at(z + u, a + v); if (mask[o] && !lab[o]) { lab[o] = labels; todo.push(o); } } } }
    for (let i = 0; i < N; i++) { const l = is(i) && !ringAt[iz[i]] ? lab[at(iz[i], ia[i])] : 0; if (l) { const list = pts.get(l); if (list) list.push(i); else pts.set(l, [i]); } }
    for (const list of pts.values()) {
      if (list.length < 8) continue; let sx = 0, cx = 0; for (const i of list) { sx += sin(phi[i]); cx += cos(phi[i]); } const ref = atan2(sx, cx);
      const lo = new Float32Array(nz).fill(Infinity), hi = new Float32Array(nz), a0 = new Float32Array(nz).fill(9), a1 = new Float32Array(nz).fill(-9), round_ = new Uint8Array(NA), v = new Float32Array(PAINT + 1), thin = !!ringAt[iz[list[0]]]; let sec = 0, f = nz, l = -1;
      for (const i of list) { const z = iz[i], d = wrap(phi[i] - ref); lo[z] = min(lo[z], r[i]); hi[z] = max(hi[z], r[i]); a0[z] = min(a0[z], d); a1[z] = max(a1[z], d); round_[ia[i]] = 1; f = min(f, z); l = max(l, z); v[C.tone[i]]++; if (C.tone[i] === PAINT) sec += C.second[i]; }
      const hoop = round_.reduce((p, q) => p + q, 0) / NA > 0.8, has = Array.from({ length: l - f + 1 }, (_, k) => f + k).filter(z => hi[z] > 0); if (!has.length) continue;
      let reach = 0, core = Infinity, side = 0, shell = 0; for (const z of has) { reach = max(reach, hi[z]); core = min(core, lo[z]); side += (hi[z] - lo[z]) * dz; shell += 2 * ((a1[z] - a0[z]) * (hi[z] + lo[z]) / 2 + hi[z] - lo[z]) * dz; }
      if (ax.open && body && f > i1 - 2 && (l - i1 < 7 || (reach < front * 1.08 && core < front * 0.5))) continue; // (the rest of the lip, spinner and vanes: they belong to the intake)
      if (!hoop && (list.length * GRAIN < side * 0.85 || (ax.open && f > i1 - 2 && list.length * GRAIN < shell * 0.6))) continue; // (wires and feelers have far less surface than the plate they would become)
      if (!hoop) { // (a pair of feelers: a plate between them would be wrong, so only steps that are filled across their width count)
        const cells = new Float32Array(nz), seen = new Set<number>(); for (const i of list) { const q = at(iz[i], ia[i]); if (!seen.has(q)) { seen.add(q); cells[iz[i]]++; } }
        for (let k = has.length - 1; k >= 0; k--) if (cells[has[k]] < ((a1[has[k]] - a0[has[k]]) / TAU * NA + 1) * 0.55) has.splice(k, 1); if (has.length < 2) continue;
      }
      if (thin) for (const z of has) lo[z] = hi[z] - 0.11;
      let size = 0; for (const z of has) { if (!outside && body && z >= i0 && z <= i1 && !hoop) lo[z] = min(lo[z], max(0.05, B[at(z, round(ref / TAU * NA))] - 0.05)); size += (hi[z] - lo[z] + (hoop ? 0.5 : (a1[z] - a0[z]) * hi[z] * 0.3)) * dz; } if (size < 0.1) continue;
      const tone = most(v), c = tone === PAINT ? sec / v[PAINT] > 0.5 ? c2 : c1 : colors[tone], t = tone === PAINT ? 3 : 9;
      const line = pick([0, has.length - 1], hoop ? 3 : 4, 0.05, (a, i, b) => { const k = (i - a) / (b - a), e = (w: Float32Array, s: number) => abs(w[has[i]] - (w[has[a]] + (w[has[b]] - w[has[a]]) * k)) * s; return max(e(hi, 1), e(lo, 1), hoop ? 0 : e(a0, hi[has[i]]), hoop ? 0 : e(a1, hi[has[i]])); });
      const rows = (line[0] === line[line.length - 1] ? [line[0], line[0]] : line).map((q, k, all) => ({ q: has[q], z: z0 + dz * (k === 0 ? has[q] : k === all.length - 1 ? has[q] + 1 : has[q] + 0.5) }));
      const arcs = max(1, min(3, round(Math.max(...rows.map(row => a1[row.q] - a0[row.q])) / 0.75)));
      parts.push({ size: size * (hoop ? 3 : 1), cost: hoop ? 14 * 4 * rows.length : (arcs + 1) * 4 * (rows.length - 1) + 4 * arcs, make: () => {
        const corner = (row: { q: number; z: number }, a: number, rad: number) => [ax.x + sin(a) * rad, ax.y + cos(a) * rad, row.z];
        // `p`: the edges along the part, first the inner ones over its width, then back along the outer ones
        const box = (p: number[][][]) => { const E = p.length, h = E / 2, end = rows.length - 1;
          for (let s = 0; s < end; s++) for (let e = 0; e < E; e++) { const q = (e + 1) % E; m.flat(solid([p[e][s], p[q][s], p[q][s + 1], p[e][s + 1]], [e, q, E - 1 - e, E - 1 - q].map(k => p[k]), s), c, t); }
          for (const [k, dir] of [[0, -1], [end, 1]] as const) for (let j = 0; j + 1 < h; j++) m.flat(solid([p[j][k], p[j + 1][k], p[E - 2 - j][k], p[E - 1 - j][k]], p, 0, dir), c, t); };
        if (hoop) { const seg = 14, R = rows.length - 1, cell = Array.from({ length: seg * R }, () => new Float32Array(PAINT + 2)), rowOf = (z: number) => { let q = 0; while (q < R - 1 && z >= rows[q + 1].q) q++; return q; };
          for (const i of list) { const o = cell[rowOf(iz[i]) * seg + min(seg - 1, floor(ia[i] / NA * seg))]; o[C.tone[i]]++; if (C.tone[i] === PAINT) o[PAINT + 1] += C.second[i]; }
          // like the skin: the pieces that show most of the second colour take it, until the ring as a whole shows as much of it as from near
          const kind = cell.map(o => { const q = most(o.subarray(0, PAINT + 1)); return o[q] ? q : tone; }), paint = kind.map((_, i) => i).filter(i => kind[i] === PAINT).sort((p, q) => cell[q][PAINT + 1] / max(1, cell[q][PAINT]) - cell[p][PAINT + 1] / max(1, cell[p][PAINT])); let due = 0, done = 0; for (const i of paint) due += cell[i][PAINT + 1] / max(1, cell[i][PAINT]);
          const dye = kind.map(q => (q === PAINT ? c1 : colors[q])); for (const i of paint) if (done + 0.5 <= due) { done++; dye[i] = c2; }
          for (let k = 0; k < seg; k++) { const a = k / seg * TAU, b = (k + 1) / seg * TAU, inn = (z: number) => max(lo[z], hi[z] - 0.3), grow = 1 / cos(PI / seg) * 0.5 + 0.5;
          for (let s = 0; s + 1 < rows.length; s++) { const u = rows[s], w = rows[s + 1], C1 = dye[s * seg + k], T1 = kind[s * seg + k] === PAINT ? 3 : 9; m.flat(away([corner(u, a, hi[u.q] * grow), corner(w, a, hi[w.q] * grow), corner(w, b, hi[w.q] * grow), corner(u, b, hi[u.q] * grow)], ax, 1), C1, T1); m.flat(away([corner(u, a, inn(u.q)), corner(w, a, inn(w.q)), corner(w, b, inn(w.q)), corner(u, b, inn(u.q))], ax, -1), C1, T1); }
          for (const [row, dir] of [[rows[0], -1], [rows[rows.length - 1], 1]] as const) { const q = [corner(row, a, inn(row.q)), corner(row, b, inn(row.q)), corner(row, b, hi[row.q] * grow), corner(row, a, hi[row.q] * grow)]; if (facing(q[0], q[1], q[2], q[3])[2] * dir < 0) q.reverse(); const e = (dir < 0 ? 0 : R - 1) * seg + k; m.flat(q, dye[e], kind[e] === PAINT ? 3 : 9); } } return; }
        const wide = (z: number) => { const half_ = max((a1[z] - a0[z]) / 2, 0.035 / max(0.2, hi[z])), mid = (a0[z] + a1[z]) / 2 + ref; return [mid - half_, mid + half_]; };
        box(Array.from({ length: 2 * (arcs + 1) }, (_, e) => rows.map(row => { const [p, q] = wide(row.q), inside = e <= arcs, k = (inside ? e : 2 * arcs + 1 - e) / arcs; return corner(row, p + (q - p) * k, inside ? lo[row.q] : hi[row.q]); })));
      } });
    }
  }
  let n = 0; for (const p of parts.sort((a, b) => b.size - a.size)) if (n < ax.bars && m.count - start + p.cost <= ax.room) { p.make(); n++; }
}
/** Turns a quad of a bar outwards: away from the middle of the bar at this stretch (`end` for its two caps). */
function solid(q: number[][], p: number[][][], s: number, end = 0) {
  const n = facing(q[0], q[1], q[2], q[3]); if (end) return n[2] * end < 0 ? q.reverse() : q;
  let x = 0, y = 0, z = 0; const w = 1 / (2 * p.length); for (const e of p) for (const k of [s, s + 1]) { x += e[k][0] * w; y += e[k][1] * w; z += e[k][2] * w; }
  const mx = (q[0][0] + q[1][0] + q[2][0] + q[3][0]) / 4 - x, my = (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4 - y, mz = (q[0][2] + q[1][2] + q[2][2] + q[3][2]) / 4 - z; return n[0] * mx + n[1] * my + n[2] * mz < 0 ? q.reverse() : q;
}
const away = (q: number[][], ax: FarAxis, dir: number) => { const n = facing(q[0], q[1], q[2], q[3]); return (n[0] * (q[0][0] + q[2][0] - 2 * ax.x) + n[1] * (q[0][1] + q[2][1] - 2 * ax.y)) * dir < 0 ? q.reverse() : q; };

/** Head and shoulders of the driver, in the colours one sees from near. */
function driver(m: Mesh, parts: NearPart[], colors: THREE.Color[], c1: THREE.Color, c2: THREE.Color) {
  const C = cloud(); scatter(parts, () => 0, [C], c1, c2); const n = C.x.length; if (n < 12) return;
  const top = Math.max(...C.y), head = new Float32Array(PAINT + 1), chest = new Float32Array(PAINT + 1); let hx = 0, hz = 0, h = 0, sec = 0;
  for (let i = 0; i < n; i++) { const d = top - C.y[i]; if (d < 0.36) { hx += C.x[i]; hz += C.z[i]; h++; head[C.tone[i]]++; if (C.tone[i] === PAINT) sec += C.second[i]; } else if (d < 0.8) chest[C.tone[i]]++; } if (!h) return; hx /= h; hz /= h;
  const tint = (v: Float32Array) => { const t = most(v); return t === PAINT ? sec / max(1, head[PAINT]) > 0.5 ? c2 : c1 : colors[t]; }, H = tint(head), S = tint(chest), y = top - 0.17, e = 6;
  const ball = (v: number, k: number) => { const a = k / e * TAU, b = -PI / 2 + PI * v / 3; return [hx + sin(a) * cos(b) * 0.145, y + sin(b) * 0.175, hz + cos(a) * cos(b) * 0.16]; }, dir = (p: number[]) => { const l = hypot(p[0] - hx, p[1] - y, p[2] - hz) || 1; return [(p[0] - hx) / l, (p[1] - y) / l, (p[2] - hz) / l]; };
  for (let v = 0; v < 3; v++) for (let k = 0; k < e; k++) { const q = [ball(v, k), ball(v, k + 1), ball(v + 1, k + 1), ball(v + 1, k)]; if (v > 0) m.tri([q[0], q[1], q[2]], [q[0], q[1], q[2]].map(dir), H, 9); if (v > 0 && v < 2) m.tri([q[0], q[2], q[3]], [q[0], q[2], q[3]].map(dir), H, 9); if (v === 0) m.tri([q[0], q[2], q[3]], [q[0], q[2], q[3]].map(dir), H, 9); }
  const b = [[-0.23, -0.13], [0.23, -0.13], [0.23, 0.12], [-0.23, 0.12]], lo = top - 0.72, hi = top - 0.33; for (let k = 0; k < 4; k++) { const p = b[k], q = b[(k + 1) % 4]; const f = [[hx + p[0], lo, hz + p[1]], [hx + q[0], lo, hz + q[1]], [hx + q[0] * 0.8, hi, hz + q[1] * 0.8], [hx + p[0] * 0.8, hi, hz + p[1] * 0.8]], n2 = facing(f[0], f[1], f[2], f[3]); if (n2[0] * (p[0] + q[0]) + n2[2] * (p[1] + q[1]) < 0) f.reverse(); m.flat(f, S, 9); }
}

/** Builds hull, rings, fins and driver of the far stage in one mesh. `axes`: the engines, then the cockpit. */
export function farHull(near: NearPart[], pilot: NearPart[], axes: FarAxis[], ck: { hw: number; len: number }, look: { colors: readonly [string, string, string]; suit: string; skin: string }) {
  const c1 = new THREE.Color(look.colors[0]), c2 = new THREE.Color(look.colors[1]), tones = KEYS.map(k => new THREE.Color(k === 'suit' ? look.suit : k === 'skin' ? look.skin : TONE[k])), last = axes.length - 1, cab = axes[last], clouds = axes.map(cloud);
  scatter(near, (x, y, z, bank) => { let best = 0, d = Infinity; for (let i = 0; i < last; i++) { const e = axes[i], q = hypot(x - e.x, y - e.y) / e.R + max(0, abs(z - e.z) - e.reach) * 2; if (q < d) { d = q; best = i; } } return bank || (d < 2.4 && !(abs(x) < ck.hw * 1.7 && z < cab.z + ck.len * 0.62)) ? best : last; }, clouds, c1, c2);
  const m = new Mesh(); clouds.forEach((c, i) => shape(m, c, axes[i], tones, c1, c2, i === last ? 2 : 1)); driver(m, pilot, tones, c1, c2); return m.build();
}
