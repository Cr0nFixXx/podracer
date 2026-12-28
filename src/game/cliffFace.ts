// ===== Faces of rock (2KR, third round, 2026-12-28) =====
// The first faces were a sheet of evenly spaced points, two metres apart. Joints and beds are finer than that: they blurred into even waves,
// and a canyon hung like a curtain. Here the points follow the rock instead of a raster:
//  - BEDS: every row has points on the lower and upper edge of each bed, so a ledge is an edge and runs on for hundreds of metres,
//  - STOREYS of some beds each break along joints of their own: a crack never runs from the foot to the rim, blocks stand in front of
//    scars, whole pillars have come down,
//  - the RIM is broken pillar by pillar, each has its own height, and hollows the size of a house open under the hard beds.
// Rows stand half a metre apart where the wall is close to the road and two metres where it is far away; the points of two pieces meet in
// the same places. Look only: nothing here ever stands in front of the border the physics knows.
import * as THREE from 'three/webgpu';
import { WALL_RISE, wallBack, type CanyonPlan } from './canyon';
import { valueNoise, type RimStone } from './landRim';
import { wander } from './roadBank';
import type { Sample, TrackData } from './trackBuilder';

export interface WallInput { td: TrackData; plan: CanyonPlan; /** height of the drawn land */ land: (x: number, z: number) => number; /** highest ground allowed under a bridge */ ceil: (x: number, z: number) => number; /** metres to the nearest road edge */ edgeDist: (x: number, z: number) => number; cell: number; geometry: number; detail: number; /** gets the profile of every wall that stands at the road: metres beyond the edge, height, from foot to rim */ faces?: Map<Sample, (Float32Array | undefined)[]> }

const ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const h1 = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

/** Broken, layered rock for faces that are no wall of a canyon (round the mouth of a tunnel): how far it stands out at a point, about 0 … 4 m.
 *  `a` = metres along the face, `y` = height, `bed` = thickness of a bed. */
export function crag(a: number, y: number, seed: number, bed: number): number {
  const b = (y + 1.3 * valueNoise(a / 21, seed)) / bed, k = Math.floor(b), f = b - k, floor = Math.floor(k / 3), width = 2.6 + 4.4 * h1(floor * 2.3 + seed), q = a / width + floor * 0.618 + 0.5 * valueNoise(a / 9, floor + seed), n = Math.floor(q), e = Math.min(q - n, 1 - q + n) * width, h = h1(n * 3.7 + floor * 17 + seed);
  const soft = h1(k * 3.7 + seed) > 0.58 ? (0.5 + 0.7 * valueNoise(a / 4, k + seed)) * Math.sqrt(Math.sin(Math.PI * Math.max(0.02, f))) : 0;
  return 1.1 + 2.7 * h * h - soft - 0.85 * Math.exp(-((e / 0.3) ** 2)) - 0.24 * Math.exp(-f / 0.08) - 0.26 * Math.exp(-(1 - f) / 0.08) + 0.55 * (valueNoise(a / 1.2, y / 0.85 + seed) - 0.5);
}

/** Pillars between the joints of one storey (or of the rim), in order along the wall. */
class Joints {
  readonly at: Float64Array; readonly off: Float32Array; readonly yaw: Float32Array; readonly crack: Float32Array; readonly tone: Float32Array; readonly n: number; i = 0;
  constructor(from: number, to: number, width: number, seed: number) {
    const at: number[] = [from - 30]; for (let k = 0; at[at.length - 1] < to + 30; k++) at.push(at[at.length - 1] + width * (0.34 + 1.55 * h1(k * 1.37 + seed * 3.1) ** 1.7));
    const n = this.n = at.length - 1; this.at = Float64Array.from(at); this.off = new Float32Array(n); this.yaw = new Float32Array(n); this.crack = new Float32Array(n + 1); this.tone = new Float32Array(n);
    for (let k = 0; k < n; k++) {
      // most blocks stand in line, some have slipped, a few have come down and left a scar
      const h = h1(k * 5.31 + seed * 1.7), g = h1(k * 2.17 + seed * 0.9); this.off[k] = h < 0.56 ? 0.75 * g : h < 0.86 ? 0.7 + 1.5 * g : 2.1 + 1.9 * g;
      this.yaw[k] = (h1(k * 3.77 + seed) - 0.5) * 0.3; this.tone[k] = 0.9 + 0.2 * h1(k * 9.13 + seed * 2.3);
    }
    for (let k = 0; k <= n; k++) this.crack[k] = 0.35 + 1.9 * h1(k * 7.7 + seed * 5.9) ** 2;
  }
  /** the pillar at `a`; rows come in order, so the search starts where the last one ended */
  find(a: number) { let i = this.i; while (i > 0 && this.at[i] > a) i--; while (i < this.n - 1 && this.at[i + 1] <= a) i++; return (this.i = i); }
}

/** The faces of the canyons as fine meshes in the material of the land, one per 300 m of wall, and the blocks that have come down from them. */
export function canyonWalls({ td, plan, land, ceil, edgeDist, cell, geometry, detail, faces }: WallInput): { parts: THREE.BufferGeometry[]; stones: RimStone[] } {
  const parts: THREE.BufferGeometry[] = [], stones: RimStone[] = [], st = plan.style, back = wallBack(cell), step = geometry >= 2 ? 1 : 3, best = geometry >= 3;
  /** points of rubble, on top, and per bed */
  const Ct = best ? 13 : geometry === 2 ? 7 : 4, Cl = best ? 9 : geometry === 2 ? 6 : 4, K0 = Math.max(3, Math.min(9, Math.round(st.bed / (best ? 0.82 : geometry === 2 ? 1.25 : 2.2)) + 2)), CHUNK = Math.round(74 / step), NEAR = best ? 0.7 : 1.1;
  const share = (K: number) => Float64Array.from({ length: K }, (_, j) => (j === 0 ? 0.04 : j === K - 1 ? 0.955 : 0.04 + 0.915 * (j / (K - 1)))), fineFR = share(K0), farFR = share(Math.max(3, Math.min(5, K0 - 1)));
  for (const path of td.paths) for (const side of [-1, 1] as const) {
    const S = path.samples, n = S.length, sd = side > 0 ? 1 : 0, F = plan.foot[path.id][sd], seed = st.seed * 3 + path.id * 41 + sd * 17, R = Math.floor((n - 1) / step) + 1;
    const good = new Uint8Array(R), hard = new Uint8Array(R), other = new Uint8Array(R), under = new Uint8Array(R), ends = new Float32Array(R).fill(back + WALL_RISE + 6), /* (inside a bend the lid stops before the rows cross) */ B = new Float32Array(R), Y0 = new Float32Array(R), Y1 = new Float32Array(R);
    for (let r = 0; r < R; r++) {
      const q = S[r * step], wall = side > 0 ? q.wallR : q.wallL, rock = side > 0 ? q.hR > 0 && !q.rockR : q.hL > 0 && !q.rockL, f = F[r * step]; hard[r] = rock ? 1 : 0;
      if ((q.bridge && f < 24) || (q.gap && !q.drop && !rock) || q.tun === 3 || q.zeroG || (side > 0 ? q.openR : q.openL) || f > 245) continue; // (across an abyss or a basin too: from the coarse land alone those walls were smooth ramps)
      const b = rock ? Math.max(wall, q.hw) + 0.4 : Math.max(q.hw + f, wall + 1), c = q.curv * side; if (c > 0 && (b + back + 7) * c > 0.9) continue; if (c > 0) ends[r] = Math.min(ends[r], 0.96 / c - b);
      if ((rock ? [b + 5, b + back + WALL_RISE + 6] : [b - Math.min(f * 0.6, 16), b, b + back + WALL_RISE + 6]).some(d => edgeDist(q.x + q.rx * side * d, q.z + q.rz * side * d) < 1.2)) continue; // (another road)
      if (Math.min(edgeDist(q.x + q.rx * side * (b + back + WALL_RISE + 6), q.z + q.rz * side * (b + back + WALL_RISE + 6)), 2 * edgeDist(q.x + q.rx * side * (b + 6), q.z + q.rz * side * (b + 6))) < 11) other[r] = 1; // (one that is close: every point is asked)
      if ([b, b + back, b + back + WALL_RISE + 6].some(d => ceil(q.x + q.rx * side * d, q.z + q.rz * side * d) < 1e6)) under[r] = 1;
      const at = (d: number) => land(q.x + q.rx * side * d, q.z + q.rz * side * d), low = at(b - 1.5), top = at(b + back + WALL_RISE + 2.5), edge = q.y + q.ramp - side * q.hw * q.bank;
      B[r] = b; Y0[r] = rock ? Math.min(low, edge - 0.9) : low; Y1[r] = rock ? Math.max(top, edge + Math.min(15, side > 0 ? q.hR : q.hL)) : top; if (Y1[r] - Y0[r] > (rock ? 3 : 8)) good[r] = 1;
    }
    const at0 = path.closed ? Math.max(0, good.findIndex(v => !v)) : 0, runs: number[][] = []; let cur: number[] | null = null;
    for (let k = 0; k < R; k++) { const r = (at0 + k) % R; if (good[r]) { if (!cur) runs.push(cur = []); cur.push(r); } else cur = null; }
    for (const run of runs) {
      const L = run.length; if (L * step < 9) continue; const b = Float32Array.from(run, r => B[r]), y0 = Float32Array.from(run, r => Y0[r]), y1 = Float32Array.from(run, r => Y1[r]);
      for (let pass = 0; pass < 3; pass++) for (const a of [b, y0, y1]) { let p = a[0]; for (let r = 1; r < L - 1; r++) { const v = a[r]; a[r] = (p + 2 * v + a[r + 1]) / 4; p = v; } }
      const reach = 11 / step, endOf = (r: number) => ss(0, reach, Math.min(r, L - 1 - r)), arcs = new Float64Array(L); arcs[0] = run[0] * step * 2;
      for (let r = 0, lx = 0, lz = 0; r < L; r++) { const q = S[run[r] * step], f = b[r] + (1 - endOf(r)) * back * 0.92, x = q.x + q.rx * side * f, z = q.z + q.rz * side * f; if (r) arcs[r] = arcs[r - 1] + Math.max(0.2, Math.min(14, Math.hypot(x - lx, z - lz))); lx = x; lz = z; }
      const a0 = arcs[0], a1 = arcs[L - 1]; let yLo = 1e9, yHi = -1e9; for (let r = 0; r < L; r++) { yLo = Math.min(yLo, y0[r]); yHi = Math.max(yHi, y1[r]); }
      // the beds of this wall, thick and thin, hard and soft, and which storey each belongs to
      const T: number[] = [Math.floor((yLo - 12) / st.bed) * st.bed], bed0 = Math.round(T[0] / st.bed), storeyOf: number[] = [], storeys: Joints[] = []; let left = 0;
      for (let k = 0; T[k] < yHi + 16; k++) { T.push(T[k] + st.bed * (0.42 + 1.16 * h1((bed0 + k) * 1.93 + seed * 0.01))); if (left <= 0) { storeys.push(new Joints(a0, a1, st.joint * (0.72 + 0.7 * h1(k * 4.1 + seed)), seed + k * 13.3)); left = st.bed * (1.6 + 2.6 * h1(k * 2.9 + seed)) + 3.5; } storeyOf.push(storeys.length - 1); left -= T[k + 1] - T[k]; }
      const beds = T.length - 1, soft = new Float32Array(beds), stain = new Float32Array(beds), hue = new Float32Array(beds), bw = new Float32Array(beds);
      for (let k = 0; k < beds; k++) { const g = bed0 + k, h = h1(g * 3.7 + 11 + seed * 0.013); soft[k] = h > 0.6 ? (h - 0.6) * 4.2 + 0.25 : 0; stain[k] = 0.84 + 0.27 * h1(g * 3.31 + 5 + seed * 0.01); hue[k] = (h1(g * 7.7 + 2) - 0.45) * 0.17; bw[k] = (1.1 + 3.6 * h1(g * 1.9 + 7)) * Math.min(1.4, st.bed / 2.6); }
      // the rim: broader pillars, each broken off at a height of its own
      const rim = new Joints(a0, a1, st.joint * 1.5, seed + 911), crown = new Float32Array(rim.n);
      for (let k = 0, r = 0; k < rim.n; k++) { const mid = (rim.at[k] + rim.at[k + 1]) / 2; while (r < L - 1 && arcs[r + 1] < mid) r++; const H = y1[r] - y0[r], g = h1(k * 6.1 + seed * 0.7), e = Math.min(mid - a0, a1 - mid); const sag = H * 0.3 * ss(0.5, 0.82, valueNoise(mid / 88, seed * 0.71 + 4)), gate = h1(k * 11.7 + seed * 1.3) > 0.93 ? H * (0.22 + 0.2 * g) : 0; // (the skyline: wide saddles, and here and there a gap where a whole pillar is gone)
        crown[k] = y1[r] - (g > 0.8 ? -1.2 - 2.6 * h1(k * 3.3 + seed) : H * 0.2 * (g / 0.8) ** 2.4 + sag + gate) * Math.min(1, H / 30) - H * 0.42 * (1 - ss(-4, 34, e)) * (0.4 + 0.6 * h1(k * 8.9 + seed)); }

      // Where a wall ends the land behind it is one smooth ramp. Fallen pillars lie in front of that place, the largest as high as a house.
      for (const r of [0, L - 1]) { const H = y1[r] - y0[r], q = S[run[r] * step], dir = r ? 1 : -1; if (path.closed && L === R) break; if (H < 14) continue;
        for (let k = 0; k < 7; k++) { const g = h1(k * 5.7 + run[r] * 0.31 + seed), big = Math.min(11, H * 0.17) * (k ? 0.24 + 0.62 * g : 1), out = b[r] + big * 0.5 + (k ? 15 * h1(k * 2.9 + seed + run[r]) : 4), along = dir * (k ? (h1(k * 8.3 + run[r]) - 0.35) * 26 : 5), x = q.x + q.rx * side * out + q.tx * along, z = q.z + q.rz * side * out + q.tz * along; if (edgeDist(x, z) < big * 1.25 + 1.6) continue; const y = land(x, z); if ([[big, 0], [-big, 0], [0, big], [0, -big]].some(([u, v]) => Math.abs(land(x + u, z + v) - y0[r]) > 4 + big * 0.35)) continue; /* (on a slope it would stick in the ground and show as a round patch) */ stones.push({ x, y, z, r: big, ox: q.rx * side, oz: q.rz * side }); } }

      // where the rows stand: closer together the nearer the wall is to the road, measured on the rock (outside a bend a step of the road is a long one there)
      const rows: number[] = []; for (let r = 0; r < L - 1; r++) { const q = S[run[r] * step], free = b[r] - q.hw, gap = arcs[r + 1] - arcs[r], want = hard[run[r]] || free < 15 ? NEAR : free < 34 ? NEAR * 1.7 : free < 70 ? NEAR * 2.7 : NEAR * 4.4, m = geometry < 2 ? 1 : Math.max(1, Math.ceil(gap / want - 0.12)); for (let k = 0; k < m; k++) rows.push(r + k / m); } rows.push(L - 1);
      const firstOf: number[] = []; { let next = 0; rows.forEach((f, i) => { if (f >= next) { firstOf.push(i); next = Math.floor(f) + CHUNK; } }); if (rows.length - firstOf[firstOf.length - 1] < 24 && firstOf.length > 1) firstOf.pop(); }
      for (let c = 0; c < firstOf.length; c++) {
        const i0 = firstOf[c], i1 = c + 1 < firstOf.length ? firstOf[c + 1] : rows.length - 1, M = i1 - i0 + 1; if (M < 2) continue;
        // the beds this piece can meet
        let lo = 1e9, hi = -1e9, close = 1e9; for (let i = i0; i <= i1; i++) { const r = Math.floor(rows[i]); lo = Math.min(lo, y0[r]); hi = Math.max(hi, y1[r] + 5); close = Math.min(close, b[r] - S[run[r] * step].hw); }
        const FR = close > 60 ? farFR : fineFR, K = FR.length;
        let k0 = 0; while (k0 < beds - 1 && T[k0 + 1] < lo - 1) k0++; let k1 = k0; while (k1 < beds - 1 && T[k1] < hi + 5) k1++;
        const P = Ct + (k1 - k0 + 1) * K + Cl, G = M + 2, pos = new Float32Array(G * P * 3), tone = new Float32Array(G * P * 3), spl = new Float32Array(G * P * 4), lid0 = P - Cl;
        for (let g = 0; g < G; g++) {
          const f = rows[Math.max(0, Math.min(rows.length - 1, i0 + g - 1))], r = Math.min(L - 2, Math.floor(f)), t = f - r, qa = S[run[r] * step], qb = S[run[r + 1] * step], near = t < 0.5 ? r : r + 1;
          let ox = mix(qa.rx, qb.rx, t) * side, oz = mix(qa.rz, qb.rz, t) * side; const ol = Math.hypot(ox, oz) || 1; ox /= ol; oz /= ol;
          const a = mix(arcs[r], arcs[r + 1], t), rock = hard[run[near]] === 1, bb = mix(b[r], b[r + 1], t), hw = mix(qa.hw, qb.hw, t), free = bb - hw, end = ss(0, reach, Math.min(f, L - 1 - f)), foot = bb + (1 - end) * back * 0.92, x0 = mix(qa.x, qb.x, t) + ox * foot, z0 = mix(qa.z, qb.z, t) + oz * foot, base = mix(y0[r], y0[r + 1], t), top = mix(y1[r], y1[r + 1], t);
          const shy = other[run[r]] === 1 || other[run[r + 1]] === 1, sharp = rock ? 1 : 1 - ss(13, 36, free), w = (len: number, k: number) => wander(a / len, seed + k), ci = rim.find(a), rimD = Math.min(a - rim.at[ci], rim.at[ci + 1] - a);
          let yT = Math.max(base + 2, Math.min(top + 4.2, crown[ci]) - 0.5 * (1 - ss(0, 0.9, rimD)) + (0.25 + 0.45 * sharp) * (valueNoise(a / 2.3, seed + 3) - 0.5)); if (rock) yT = Math.max(yT, base + Math.min(top - base, 13)); const H = yT - base, small = Math.min(1, H / 20);
          // the bones of this cross-section: how high the rubble lies, where the steps run, how wide they are
          const heap = rock || free < 7 ? Math.min(1.6, H * 0.02 + 0.5) : Math.min(H * 0.42, H * st.talus * (0.45 + 1.25 * w(47, 1)) * (0.8 + 0.4 * w(13, 9))), run1 = Math.min(heap * (1.15 + 0.5 * w(29, 2)), Math.max(0.6, free - 3.5)), yF = base + heap, span = Math.max(1, yT - yF);
          const s1 = yF + span * (0.26 + 0.3 * w(83, 3)), s2 = s1 + (yT - s1) * (0.42 + 0.34 * w(61, 4)), l1 = small * st.bench * (0.4 + 6.6 * w(57, 5) ** 2), l2 = small * st.bench * (0.3 + 5.6 * w(43, 6) ** 2), lean = 0.03 + 0.045 * w(37, 7);
          const warp = 2.6 * valueNoise(a / 74, seed) + 0.8 * valueNoise(a / 17, seed + 5), big = small * 5.2 * valueNoise(a / 39, seed * 0.37), far = back - 3.2;
          const cellA = Math.floor(a / 170), hollow = h1(cellA * 4.7 + seed) < 0.5 && H > 26, ha = (cellA + 0.28 + 0.44 * h1(cellA * 2.1 + seed)) * 170, hwid = 9 + 13 * h1(cellA * 3.9 + seed), hhi = span * (0.3 + 0.34 * h1(cellA * 6.3 + seed)), hx = (a - ha) / hwid, e0 = g * P;

          let plane = 0, dark = 0, tn = 1;
          /** how far the face stands back in bed `k` at the share `fr` of its height */
          const setback = (k: number, fr: number, y: number) => {
            const s = storeys[storeyOf[k]], i = s.find(a), dl = a - s.at[i], dr = s.at[i + 1] - a, d = Math.min(dl, dr), tt = (y - yF) / span, belly = Math.sin(Math.PI * Math.min(1, 0.1 + tt * 0.86));
            plane = (y - yF) * lean + (T[k] - warp >= s1 ? l1 : 0) + (T[k] - warp >= s2 ? l2 : 0) + big * belly; dark = 0;
            let u = plane + small * st.relief * (s.off[i] * Math.min(1, 0.35 + tt * 2) + s.yaw[i] * (dl - dr) * 0.5);
            // the joint itself, and the corners of the blocks beside it, which are worn
            if (d < 1.1) { const cr = s.crack[dl < dr ? i : i + 1] * (0.45 + 0.55 * sharp) * Math.exp(-((d / (0.26 + 0.6 * (1 - sharp))) ** 2)); u += small * (cr * (0.6 + st.flute * 0.6) + 0.42 * (1 - ss(0, 0.8, d))); dark += cr * 0.3; }
            // hard beds stand out with a worn edge, soft ones are hollowed out below them
            const so = soft[k]; if (so > 0) { const v = so * (0.35 + 0.95 * valueNoise(a / 9.5, k * 1.7 + seed)) * Math.sqrt(Math.sin(Math.PI * Math.max(0.02, Math.min(0.98, fr)))); u += small * st.relief * v; dark += v * 0.16; }
            else u += 0.2 * Math.exp(-fr / 0.07) + 0.26 * Math.exp(-(1 - fr) / 0.08) - 0.16;
            // blocks within a bed, laid like masonry: no two beds share their joints
            const bq = a / bw[k] + k * 0.618 + 0.55 * valueNoise(a / 6.3, k * 2.3), bn = Math.floor(bq), be = Math.min(bq - bn, 1 - bq + bn) * bw[k], bh = h1(bn * 3.71 + k * 17.3 + seed); u += small * ((0.25 + 0.37 * sharp) * bh * bh + (be < 0.5 ? 0.3 * sharp * Math.exp(-((be / 0.14) ** 2)) : 0)); if (be < 0.3) dark += 0.1;
            // a hollow the size of a house, arched under a hard bed
            if (hollow) { const hy = (y - yF) / hhi, q = 1 - hx * hx - hy * hy; if (q > 0) { const v = 6.4 * Math.sqrt(Math.min(1, q * 1.9)); u += v; dark += v * 0.05; } }
            const n1 = valueNoise(a / 1.25 + 3.1, y / 0.85 + seed), n2 = valueNoise(a / 3.9, y / 2.7 + seed + 9); u += (n1 - 0.5) * 0.3 * sharp + (n2 - 0.5) * (0.2 + 0.35 * sharp);
            if (tt > 0.86) u -= small * ss(0.86, 0.97, tt) * (0.4 + 0.8 * w(9, 14)); // (the last bed hangs over)
            // desert varnish: dark water marks that start under a ledge
            const vn = valueNoise(a / 1.9 + 31, y / 17 + seed), va = so > 0 ? 0 : ss(0.56, 0.8, vn) * ss(0.02, 0.2, tt); tn = s.tone[i] * (0.93 + 0.14 * bh) * (1 - 0.3 * va);
            return u;
          };
          // (the land behind rises in an S over `WALL_RISE` metres and its triangles are coarse: a scar deeper than this let their teeth through)
          const bound = (u: number, y: number) => { const f = Math.max(0, Math.min(1, (y - base) / Math.max(4, top - base))); u = Math.min(u, far + 9 * (0.5 - Math.sin(Math.asin(1 - 2 * f) / 3))); return rock ? Math.max(u, 0.05) : Math.max(u, -0.42 * free); };
          const roofed = under[run[r]] === 1 || under[run[r + 1]] === 1;
          const put = (e: number, u: number, y: number, lit: number, warm: number, dry: number, low: number) => { const x = x0 + ox * u, z = z0 + oz * u, i = e * 3; if (shy) { const d = edgeDist(x, z); if (d < 0.5) y = Math.min(y, land(x, z) - (d < -0.3 ? 7 : 0.7)); } pos[i] = x; pos[i + 1] = roofed ? Math.min(y, ceil(x, z)) : y; pos[i + 2] = z; tone[i] = lit * (1 + warm); tone[i + 1] = lit; tone[i + 2] = lit * (1 - warm * 1.35); spl[e * 4] = dry; spl[e * 4 + 2] = low; };
          const bedOf = (y: number) => { let k = k0; while (k < k1 && T[k + 1] - warp <= y) k++; return k; }, light = (k: number, u: number, y: number) => stain[k] * tn * (1 - 0.3 * Math.min(1, Math.max(0, u - plane - 1.4) / 5)) * (1 - Math.min(0.5, dark)) * mix(0.8, 1, ss(0, 0.16, (y - base) / H));
          const kF = bedOf(yF), kT = bedOf(yT), uF = bound(setback(kF, Math.max(0, Math.min(1, (yF + warp - T[kF]) / (T[kF + 1] - T[kF]))), yF), yF), lF = light(kF, uF, yF), uT = bound(setback(kT, Math.max(0, Math.min(1, (yT + warp - T[kT]) / (T[kT + 1] - T[kT]))), yT), yT), lT = light(kT, uT, yT) * 1.05;
          // rubble against the foot, coarse and gullied
          for (let j = 0; j < Ct; j++) { const tt = j / Ct, u = mix(-run1, uF, tt) + (j ? (valueNoise(a / 2.7, j * 1.3 + seed) - 0.5) * 1.2 * Math.min(1, free / 12) : 0), v = j ? heap * Math.pow(tt, 1.25) + ((valueNoise(a / 1.9, j * 1.9 + seed) - 0.5) * 1.1 + (valueNoise(a / 6.4, j * 0.5 + seed + 7) - 0.5) * 1.4) * Math.min(1, heap / 5) * Math.sin(Math.PI * Math.min(1, tt * 1.15)) : -1.8; put(e0 + j, rock ? Math.max(u, j ? 0.05 : -0.3) : u, base + v, 0.97 * (0.93 + 0.14 * valueNoise(a / 3, j + seed)), 0.03, 0.85, 0.25); }
          for (let k = k0, j = Ct; k <= k1; k++) { const yb = T[k] - warp, th = T[k + 1] - T[k]; for (let m = 0; m < K; m++, j++) { const y = yb + th * FR[m]; if (y <= yF) put(e0 + j, uF, yF, lF, hue[kF], 0.08, 0); else if (y >= yT) put(e0 + j, uT, yT, lT, hue[kT], 0.08, 0); else { const u = bound(setback(k, FR[m], y), y); put(e0 + j, u, y, light(k, u, y), hue[k], 0.08, 0); } } }
          const lidEnd = Math.max(uT + 1.5, mix(ends[run[r]], ends[run[r + 1]], t)), g3 = [uT + 0.4, mix(uT + 0.4, lidEnd, 0.5), lidEnd].map(u => land(x0 + ox * u, z0 + oz * u));
          for (let j = 0; j < Cl; j++) { const tt = j / (Cl - 1), pt = Math.pow(tt, 1.2), u = mix(uT + 0.4, lidEnd, pt), gy = pt < 0.5 ? mix(g3[0], g3[1], pt * 2) : mix(g3[1], g3[2], pt * 2 - 1); put(e0 + lid0 + j, u, tt > 0.98 ? gy - 1.1 : mix(yT + 0.1, gy + 0.22, ss(0, 0.62, tt)) + (valueNoise(a / 2.1, j * 1.7 + seed) - 0.5) * 0.9 * Math.sin(Math.PI * tt), 1.0, 0.03, 0.42, 0.25); }

          if (g > 0 && g <= M && t === 0 && (g < M || c + 1 === firstOf.length)) {
            const q = S[run[r] * step];
            if (faces && rock && H > 14 && (path.id === 0 || path.alt === 'gorge')) { const prof: number[] = []; for (let j = Ct; j < lid0; j += 2) { const e = (e0 + j) * 3, y = pos[e + 1]; if (prof.length && y <= prof[prof.length - 1]) continue; prof.push((pos[e] - q.x) * ox + (pos[e + 2] - q.z) * oz - q.hw, y); } const list = Float32Array.from(prof); for (let k = 0; k < step; k++) { const s = S[run[r] * step + k]; if (!s) break; const both = faces.get(s) ?? [undefined, undefined]; both[sd] = list; faces.set(s, both); } }
            // blocks lie where they fell: on the rubble and out on the floor, in groups
            if (!rock && free > 7 && free < 90 && r % Math.ceil(5 / step) === 0 && w(39, 21) > 0.4) for (let k = 0, m = Math.round((2 + 5 * h1(a * 0.37)) * Math.min(1.6, 0.4 + detail * 0.75)); k < m; k++) {
              const p = h1(a * 1.7 + k * 9.1), size = (0.32 + 3.9 * h1(a * 0.9 + k * 4.3) ** 4) * (H > 30 ? 1.2 : 0.8), d = bb - run1 * (0.1 + 1.5 * p) - size; if (d < hw + size + 1.5) continue; const x = q.x + ox * d, z = q.z + oz * d; stones.push({ x, y: land(x, z), z, r: size, ox, oz });
            }
          }
        }
        // normals, and how steep the steepest face at a point is (the material turns to rock by that). One more row on either side keeps the light even across the joint of two pieces
        const nor = new Float32Array(G * P * 3), index = new Uint32Array((M - 1) * (P - 1) * 6); let ni = 0;
        const tri = (p: number, q: number, s: number) => {
          const px = pos[p * 3], py = pos[p * 3 + 1], pz = pos[p * 3 + 2], ax = pos[q * 3] - px, ay = pos[q * 3 + 1] - py, az = pos[q * 3 + 2] - pz, bx = pos[s * 3] - px, by = pos[s * 3 + 1] - py, bz = pos[s * 3 + 2] - pz, nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, l = Math.sqrt(nx * nx + ny * ny + nz * nz); if (l < 1e-6) return false;
          const sl = Math.min(1, 1 - ny / l); for (const v of [p, q, s]) { nor[v * 3] += nx; nor[v * 3 + 1] += ny; nor[v * 3 + 2] += nz; if (sl > spl[v * 4 + 3]) spl[v * 4 + 3] = sl; } return true;
        };
        for (let g = 0; g + 1 < G; g++) for (let j = 0; j + 1 < P; j++) { const p = g * P + j, q = p + 1, s = p + P, v = s + 1, own = g > 0 && g < G - 2; if (side > 0) { if (tri(p, q, s) && own) { index[ni++] = p - P; index[ni++] = q - P; index[ni++] = s - P; } if (tri(q, v, s) && own) { index[ni++] = q - P; index[ni++] = v - P; index[ni++] = s - P; } } else { if (tri(p, s, q) && own) { index[ni++] = p - P; index[ni++] = s - P; index[ni++] = q - P; } if (tri(q, s, v) && own) { index[ni++] = q - P; index[ni++] = s - P; index[ni++] = v - P; } } }
        for (let e = 0; e < G * P; e++) { const l = Math.sqrt(nor[e * 3] ** 2 + nor[e * 3 + 1] ** 2 + nor[e * 3 + 2] ** 2); if (l > 0) { nor[e * 3] /= l; nor[e * 3 + 1] /= l; nor[e * 3 + 2] /= l; } else nor[e * 3 + 1] = 1; }
        // (40 bytes a point instead of 60: normal and weights in bytes)
        const V = M * P, geo = new THREE.BufferGeometry(), uv = new Float32Array(V * 2), col = tone.slice(P * 3, (M + 1) * P * 3), n8 = new Int8Array(V * 4), w8 = new Uint8Array(V * 4);
        for (let e = 0, f = P; e < V; e++, f++) { uv[e * 2] = pos[f * 3] / 30; uv[e * 2 + 1] = pos[f * 3 + 2] / 30; for (let k = 0; k < 3; k++) n8[e * 4 + k] = Math.round(nor[f * 3 + k] * 127); for (let k = 0; k < 4; k++) w8[e * 4 + k] = Math.round(spl[f * 4 + k] * 255); }
        geo.setAttribute('position', new THREE.BufferAttribute(pos.slice(P * 3, (M + 1) * P * 3), 3)); geo.setAttribute('normal', new THREE.BufferAttribute(n8, 4, true)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setAttribute('aSplat', new THREE.BufferAttribute(w8, 4, true)); geo.setIndex(new THREE.BufferAttribute(index.slice(0, ni), 1)); geo.computeBoundingSphere(); geo.computeBoundingBox(); parts.push(geo);
      }
    }
  }
  return { parts, stones };
}
