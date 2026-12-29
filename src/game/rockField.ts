// ===== Rock as a volume (plan step 2B, 2026-12-26) =====
// Pure numbers, no three and no DOM: the node checks read the same shapes the game draws.
//
// A rock is described the way it came about: a BODY cut out along the joints of its mountain (planes that meet), several bodies grown into
// each other or broken off, then the RELIEF of the stone itself – beds of different hardness, cracks along the joints, rills of the rain, grain.
// All of it is one function f(x, y, z): negative inside, positive outside, roughly metres to the surface. Every level of detail is taken from
// that same function (`carve`), so a far twin has the outline of the near one and nothing jumps when they change.
//
// Units: a tower or stone has a footprint of about 1 (radius), y = 0 is the ground, everything below is buried.

export type Field = (x: number, y: number, z: number) => number;
export type P3 = [number, number, number];
const { floor, abs, min, max, hypot, cos, sin, PI, exp, sqrt } = Math, TAU = PI * 2;

export function dice(seed: number) { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ---- noise: gradient noise on a permutation table, about −1 … 1
const PERM = new Uint8Array(512); { const r = dice(20261226), p = Array.from({ length: 256 }, (_, i) => i); for (let i = 255; i > 0; i--) { const j = floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) PERM[i] = p[i & 255]; }
const GRAD = new Float32Array(256 * 3); { const r = dice(77); for (let i = 0; i < 256; i++) { const y = r() * 2 - 1, a = r() * TAU, q = sqrt(1 - y * y); GRAD[i * 3] = q * cos(a) * 1.6; GRAD[i * 3 + 1] = y * 1.6; GRAD[i * 3 + 2] = q * sin(a) * 1.6; } }
export function noise(x: number, y: number, z: number): number {
  const X = floor(x), Y = floor(y), Z = floor(z), a = x - X, b = y - Y, c = z - Z, i = X & 255, j = Y & 255, k = Z & 255;
  const u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), w = c * c * (3 - 2 * c);
  const at = (h: number, p: number, q: number, s: number) => { const g = h * 3; return GRAD[g] * p + GRAD[g + 1] * q + GRAD[g + 2] * s; };
  const A = PERM[i] + j, B = PERM[i + 1] + j, AA = PERM[A & 511] + k, AB = PERM[(A + 1) & 511] + k, BA = PERM[B & 511] + k, BB = PERM[(B + 1) & 511] + k;
  const l = (p: number, q: number, t: number) => p + (q - p) * t;
  return l(l(l(at(PERM[AA & 511], a, b, c), at(PERM[BA & 511], a - 1, b, c), u), l(at(PERM[AB & 511], a, b - 1, c), at(PERM[BB & 511], a - 1, b - 1, c), u), v),
    l(l(at(PERM[(AA + 1) & 511], a, b, c - 1), at(PERM[(BA + 1) & 511], a - 1, b, c - 1), u), l(at(PERM[(AB + 1) & 511], a, b - 1, c - 1), at(PERM[(BB + 1) & 511], a - 1, b - 1, c - 1), u), v), w);
}
/** Broken stone: every cell of an uneven grid has its own flat face with its own tilt, so faces meet in edges and small steps (−1 … 1). */
export function facets(x: number, y: number, z: number): number {
  const X = floor(x - 0.5), Y = floor(y - 0.5), Z = floor(z - 0.5); let best = 1e9, v = 0;
  for (let k = 0; k < 2; k++) for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
    const h = PERM[(PERM[(PERM[(X + i) & 255] + Y + j) & 511] + Z + k) & 511], g = h * 3, a = x - (X + i + 0.5 + GRAD[g] * 0.21), b = y - (Y + j + 0.5 + GRAD[g + 1] * 0.21), c = z - (Z + k + 0.5 + GRAD[g + 2] * 0.21), d = a * a + b * b + c * c;
    if (d < best) { best = d; const q = ((h * 37 + 11) & 255) * 3; v = (GRAD[q] * a + GRAD[q + 1] * b + GRAD[q + 2] * c) * 0.62 + (PERM[h + 3] / 255 - 0.5) * 0.9; }
  }
  return v;
}
const cellHash = (n: number, seed: number) => { const s = sin(n * 127.1 + seed * 311.7) * 43758.5453; return s - floor(s); };

// ---- putting volumes together
/** the harder of two cuts with a worn edge, k = width of the wear */
export const smax = (a: number, b: number, k: number) => { if (k <= 0) return max(a, b); const h = max(k - abs(a - b), 0) / k; return max(a, b) + h * h * k * 0.25; };
export const smin = (a: number, b: number, k: number) => -smax(-a, -b, k);
const step = (a: number, b: number, x: number) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** How the stone of a world weathers. Lengths in units of the shape (a tower of radius 1). */
export interface Stone {
  /** directions of its joints, degrees: bodies are cut along them and cracks run along them */ joints: number[];
  /** thickness of a bed, how far soft ones step back, and how the beds dip (rise along x and z) */ bed: number; shelf: number; dip: [number, number];
  /** wear of the edges */ wear: number;
  /** depth of the cracks along the joints and their spacing */ crack: number; every: number;
  /** rills of running water down the faces */ rill: number;
  /** roughness of the broken face and its size (cycles per unit) */ grain: number; fine: number;
  /** hollows eaten by salt and wind, or bubbles of a lava */ pits: number;
  /** what lies at the foot: height of the debris against the wall and its reach beyond the foot */ scree: number; spread: number;
}

/** A convex body between planes: `n` cuts along the joints with their own distance, leaning in by `batter`, a tilted top. */
interface Cut { x: number; z: number; p: number[]; top: number; k: number; /** nothing of it lies farther from its axis */ wide: number }
function cutBody(r: () => number, st: Stone, o: { x?: number; z?: number; wide: number; deep?: number; high: number; batter?: number; turn?: number; tilt?: number; cuts?: number; low?: number }): Cut {
  const p: number[] = [], turn = o.turn ?? 0, deep = o.deep ?? 1, b = o.batter ?? 0.08, n = o.cuts ?? 4;
  const plane = (a: number, h: number, up: number) => { const c = cos(up); p.push(cos(a) * c, sin(up), sin(a) * c, h * c); };
  for (let i = 0; i < n; i++) { // two opposite faces per joint
    const a = (st.joints[i % st.joints.length] + (i >= st.joints.length ? 37 + 11 * i : 0)) * PI / 180 + turn + (r() - 0.5) * 0.16, w = o.wide * (i % 2 ? deep : 1);
    plane(a, w * (0.8 + r() * 0.24), b * (0.4 + r())); plane(a + PI, w * (0.8 + r() * 0.24), b * (0.4 + r()));
  }
  const t = o.tilt ?? 0.12, ta = r() * TAU, tl = 1 / hypot(1, t); p.push(cos(ta) * t * tl, tl, sin(ta) * t * tl, o.high * tl); // the top
  if (r() < 0.75) { const a = r() * TAU, u = 0.5 + r() * 0.35, c = cos(u); p.push(cos(a) * c, sin(u), sin(a) * c, o.wide * 0.72 * c + o.high * 0.72 * sin(u)); } // a corner broken off
  p.push(0, -1, 0, -(o.low ?? -0.45));
  return { x: o.x ?? 0, z: o.z ?? 0, p, top: o.high, k: st.wear, wide: o.wide * max(1, deep) * 1.5 };
}
const inCut = (c: Cut, x: number, y: number, z: number) => { const p = c.p, a = x - c.x, b = z - c.z; let d = -1e9; for (let i = 0; i < p.length; i += 4) { const v = p[i] * a + p[i + 1] * y + p[i + 2] * b - p[i + 3]; d = c.k > 0 ? (i ? smax(d, v, c.k) : v) : max(d, v); } return d; };
/** several bodies grown together (`k` > 0) or lying against each other */
const inCuts = (cs: Cut[], k: number): Field => (x, y, z) => { let d = 1e9; for (const c of cs) { if (d < 1e8 && max(hypot(x - c.x, z - c.z) - c.wide, y - c.top * 1.2 - 0.1) > d + k) continue; d = k > 0 ? smin(d, inCut(c, x, y, z), k) : min(d, inCut(c, x, y, z)); } return d; };

/** The stone's own relief, added to a body: beds, cracks, rills, pits, grain. Never thicker than `reliefDepth`. */
function relief(st: Stone, seed: number): Field {
  const jo = st.joints.slice(0, 2).map(a => [cos(a * PI / 180), sin(a * PI / 180)]), o = seed * 7.31;
  return (x, y, z) => {
    let d = 0; const slow = noise(x * 0.9 + o, y * 0.9, z * 0.9 - o);
    if (st.shelf > 0) {
      const h = y + st.dip[0] * x + st.dip[1] * z, v = (h + 0.55 * st.bed * noise(3.1, h / st.bed * 0.37 + o, 0.7) + slow * 0.045) / st.bed + o, i = floor(v), t = v - i, soft = cellHash(i, seed), e = min(t, 1 - t);
      // (a soft bed steps back with a clear edge above and a slope of its own crumbs below, a hard one only shows its joint)
      d += st.shelf * (soft < 0.4 ? (1.15 - soft) * step(0, 0.09, 1 - t) * step(0, 0.3, t) : 0.25 * soft * step(0, 0.12, e)) + st.shelf * 0.3 * exp(-((e * st.bed) ** 2) / 0.0004);
    }
    if (st.crack > 0) for (let k = 0; k < 2; k++) {
      const [cx, cz] = jo[k], w = (x * cx + z * cz + slow * 0.2 + noise(y * 1.1 + k * 9, o, x * 0.7) * 0.11) / st.every + o * (k + 1), n = Math.round(w), q = abs(w - n) * st.every;
      if (q < 0.06) d += st.crack * (0.45 + 0.75 * cellHash(n, seed + k)) * exp(-(q * q) / 0.0005) * step(-0.12, 0.3, noise(x * 1.1 - o, y * 0.7 + n * 3.3, z * 1.1));
    }
    if (st.rill > 0) d += st.rill * (0.5 - abs(noise(x * 4.1 + o, y * 0.42, z * 4.1)));
    if (st.pits > 0) { const h = noise(x * 3.4 - o, y * 4.6, z * 3.4 + o); if (h > 0.16) d += st.pits * step(0.16, 0.5, h); }
    d += st.grain * (facets(x * st.fine + o, y * st.fine * 1.25, z * st.fine) * 0.9 + noise(x * st.fine * 2.1 + 9, y * st.fine * 2.1, z * st.fine * 2.1 - o) * 0.3 + facets(x * st.fine * 2.7, y * st.fine * 2.7 + o, z * st.fine * 2.7) * 0.2);
    return d;
  };
}
const reliefDepth = (st: Stone) => st.shelf * 1.35 + st.crack * 1.2 + st.rill * 0.6 + st.pits + st.grain * 1.1 + 0.02;

/** A shape ready to be carved: where to look for its surface, the smooth body, and body + relief. */
export interface Rock { name: string; box: [P3, P3]; body: Field; full: Field; depth: number }

/** Debris leaning against the foot: a cone of rubble the wall grows out of. */
function withScree(body: Field, st: Stone, wide: number, seed: number): { body: Field; rubble: Field | null; reach: number } {
  if (st.scree <= 0) return { body, rubble: null, reach: wide };
  const R = wide + st.spread, H = st.scree, sl = H / R * 1.7, c = 1 / hypot(1, sl), o = seed * 3.7;
  const cone: Field = (x, y, z) => { const q = hypot(x, z) * (1 + 0.16 * noise(x * 0.8 + o, 0, z * 0.8)); return (y - (q > R ? (R - q) * 1.5 : max(H - q * sl, (R - q) * 0.36))) * c; };
  const rubble: Field = (x, y, z) => 0.045 * (abs(noise(x * 6.1 + o, y * 6.1, z * 6.1)) - 0.25) + 0.03 * noise(x * 13, y * 13 + o, z * 13);
  return { body: (x, y, z) => smin(body(x, y, z), cone(x, y, z), 0.1), rubble: (x, y, z) => (cone(x, y, z) < body(x, y, z) ? rubble(x, y, z) : NaN), reach: R * 1.16 + 0.3 };
}

/** `heart`: what the weather never gets through, so that a pile does not lose its upper half in the air */
type Make = (r: () => number, st: Stone, seed: number) => { body: Field; wide: number; high: number; scree?: boolean; calm?: number; heart?: Field };
/** a rod of radius `q` along a line of points */
const rod = (line: P3[], q: number): Field => (x, y, z) => { let d = 1e9; for (let i = 1; i < line.length; i++) { const a = line[i - 1], b = line[i], bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], t = min(1, max(0, ((x - a[0]) * bx + (y - a[1]) * by + (z - a[2]) * bz) / (bx * bx + by * by + bz * bz))); d = min(d, hypot(x - a[0] - bx * t, y - a[1] - by * t, z - a[2] - bz * t)); } return d - q; };
/** The ways a rock can have come about. `v` = one free number per recipe. */
const FORMS = {
  /** harder cap on a waist the wind has narrowed */
  hut: (v = 0.5): Make => r => {
    const H = 3.4 + v * 1.6, a0 = r() * TAU, faces = Array.from({ length: 7 }, (_, i) => [cos(a0 + i / 7 * TAU + (r() - 0.5) * 0.3), sin(a0 + i / 7 * TAU), 0.9 + r() * 0.2]), lx = (r() - 0.5) * 0.3, lz = (r() - 0.5) * 0.3, w = 0.36 + r() * 0.1;
    const prof = (t: number) => (t < 0.12 ? 0.98 - t * 1.6 : 0.79 - (0.79 - w) * step(0.12, 0.72, t)) + (t > 0.8 ? step(0.8, 0.86, t) * (0.3 + v * 0.12) * (1 - step(0.93, 1.04, t) * 0.75) : 0);
    return { wide: 1, high: H, scree: true, body: (x, y, z) => { const t = y / H, a = x - lx * t * t, b = z - lz * t * t; let q = -1e9; for (const [c, s, h] of faces) q = smax(q, (a * c + b * s) / h, 0.12); return smax(smax((q - prof(t)) * 0.8, y - H, 0.14), -y - 0.45, 0); } };
  },
  /** a wall left standing between two joints, its skyline broken */
  fin: (v = 0.3, crown = 1): Make => (r, st) => {
    const H = 2.3 + r() * 0.9, a = st.joints[0] * PI / 180, c = cos(a), s = sin(a), o = r() * 50, main = cutBody(r, st, { wide: 1.15, deep: v, high: H, batter: 0.05, cuts: 2, tilt: 0.05 });
    return { wide: 1.2, high: H, scree: true, body: (x, y, z) => { const u = x * c + z * s; return smax(inCut(main, x, y, z), (y - H * (0.72 + (1 - crown) * 0.2 + 0.3 * crown * noise(u * 1.9 + o, 0, 3)) - 0.24 * crown * noise(u * 5.1, o, 1)) * 0.7, 0.05); } };
  },
  /** flat slabs piled up, each turned and pushed a little */
  pile: (v = 6): Make => (r, st) => {
    const cs: Cut[] = [], line: P3[] = [[0, -0.3, 0]]; let y = -0.45, x = 0, z = 0; const n = round(v);
    for (let i = 0; i < n; i++) { const t = (i ? 0.3 : 0.75) + r() * 0.42, w = (i ? 0.62 + r() * 0.34 : 0.92) * (1 - i * 0.045); x = x * 0.7 + (r() - 0.5) * 0.24; z = z * 0.7 + (r() - 0.5) * 0.24; const c = cutBody(r, st, { x, z, wide: w, deep: 0.76 + r() * 0.24, high: y + t, batter: 0.02, turn: (r() - 0.5) * 0.7, tilt: 0.05 + r() * 0.05, low: y - 0.16 }); c.k = st.wear * 1.6; cs.push(c); line.push([x, y + t * 0.5, z]); y += t; }
    return { wide: 1.05, high: y, scree: true, body: inCuts(cs, 0), heart: rod(line, 0.27) };
  },
  /** a pillar cut by joints on every side, smaller ones broken away beside it */
  tower: (v = 1): Make => (r, st) => {
    const H = 3.1 + v * 1.7, cs = [cutBody(r, st, { wide: 0.72, deep: 0.8 + r() * 0.2, high: H, batter: 0.1, tilt: 0.2 })], n = 2 + floor(r() * 2.99);
    for (let i = 0; i < n; i++) { const a = st.joints[i % 2] * PI / 180 + (i > 1 ? PI : 0) + r() * 0.5; cs.push(cutBody(r, st, { x: cos(a) * 0.52, z: sin(a) * 0.52, wide: 0.36 + r() * 0.14, high: H * (0.28 + r() * 0.44), batter: 0.1, tilt: 0.3 })); }
    return { wide: 1, high: H, scree: true, body: inCuts(cs, 0.03), heart: rod([[0, -0.3, 0], [0, H * 0.9, 0]], 0.21) };
  },
  /** two pillars from one root */
  twins: (v = 0.7): Make => (r, st) => {
    const H = 3 + r(), a = st.joints[1] * PI / 180, c = cos(a) * 0.55, s = sin(a) * 0.55;
    return { wide: 1.12, high: H, scree: true, body: inCuts([cutBody(r, st, { x: c, z: s, wide: 0.52, high: H, batter: 0.09, tilt: 0.3 }), cutBody(r, st, { x: -c, z: -s, wide: 0.56, high: H * v, batter: 0.1, tilt: 0.3 }), cutBody(r, st, { wide: 0.86, deep: 0.62, high: H * 0.26, batter: 0.2, turn: a })], 0.12) };
  },
  /** a wall with a hole worn through it */
  gate: (v = 0.42): Make => (r, st, seed) => {
    const f = FORMS.fin(0.36, 0.3)(r, st, seed), a = st.joints[0] * PI / 180, c = cos(a), s = sin(a), y0 = f.high * v * 0.86, u0 = (r() - 0.5) * 0.26, rw = 0.36 + r() * 0.08, rh = 0.44 + r() * 0.12;
    return { ...f, body: (x, y, z) => { const u = x * c + z * s - u0, q = hypot(u / rw, (y - y0) / rh); return smax(f.body(x, y, z), (1 - q) * 0.42, 0.09); } };
  },
  /** thick layers standing askew, broken off at the top */
  tilt: (v = 0.5): Make => (r, st) => {
    const cs: Cut[] = [], a = st.joints[0] * PI / 180, n = 4 + floor(r() * 2.99), lean = v;
    for (let i = 0; i < n; i++) { const u = (i / (n - 1) - 0.5) * 1.5, H = (2.6 - abs(u) * 1.3) * (0.68 + r() * 0.42), c = cutBody(r, st, { x: cos(a) * u, z: sin(a) * u, wide: 0.21 + r() * 0.07, deep: 1, high: H, batter: 0.02, cuts: 1, tilt: 0.5 }); const w = 0.5 + r() * 0.28, b = a + PI / 2; c.p.push(cos(b), 0.12, sin(b), w, -cos(b), 0.12, -sin(b), w * (0.75 + r() * 0.4)); c.k = st.wear * 0.5; cs.push(c); }
    const f = inCuts(cs, 0), cx = cos(a) * lean, cz = sin(a) * lean; return { wide: 1.15, high: 2.5, scree: true, body: (x, y, z) => f(x - cx * max(0, y) * 0.5, y, z - cz * max(0, y) * 0.5) * 0.9 };
  },
  /** columns of a cooled flow, six-sided, broken off at different heights */
  organ: (v = 0.21): Make => (r, _st, seed) => {
    const H = 2.2 + r() * 1.1, S = v * 1.732, o = r() * 9;
    const hexes: Field = (x, y, z) => {
      let d = 1e9; const row = Math.round(z / (v * 1.5));
      for (let j = row - 1; j <= row + 1; j++) { const cz = j * v * 1.5, off = (j & 1) * 0.5, col = Math.round(x / S - off); for (let i = col - 1; i <= col + 1; i++) {
        const cx = (i + off) * S, q = hypot(cx, cz); if (q > 0.95) continue; const h = H * (1 - q * q * 0.62) * (0.74 + 0.42 * cellHash(i * 13 + j * 57, seed)) + 0.02 * o, a = x - cx, b = z - cz;
        d = min(d, max(max(abs(a), abs(a) * 0.5 + abs(b) * 0.866) - S * 0.487, y - h - (a + b) * 0.16)); } }
      return max(d, -y - 0.45);
    };
    return { wide: 1, high: H * 1.1, scree: true, calm: 0.45, body: hexes };
  },
  /** limestone the rain has rounded, eaten away at the foot */
  dome: (v = 0.6): Make => r => {
    const H = 2 + v * 1.6, e = 2.6 + r(), sx = 0.8 + r() * 0.2, sz = 0.72 + r() * 0.2, o = r() * 40, under = 0.24;
    return { wide: 1, high: H, body: (x, y, z) => { const w = 0.16 * noise(x * 1.1 + o, y * 0.6, z * 1.1), q = (abs(x / sx) ** e + abs(max(0, y) / H) ** (e * 0.9) + abs(z / sz) ** e) ** (1 / e); return max((q - 1 + w) * 0.72 + under * exp(-(((y - 0.16) / 0.2) ** 2)), -y - 0.45); } };
  },
  /** blades that broke along their cleavage and lean together */
  shards: (v = 7): Make => (r, st) => {
    const cs: Cut[] = [], n = round(v), lean: number[][] = [];
    for (let i = 0; i < n; i++) { const a = i * 2.4 + r(), q = i ? 0.24 + r() * 0.42 : 0, H = (i ? 1 + r() * 1.5 : 2.9) * (1 - q * 0.35), c = cutBody(r, st, { wide: i ? 0.25 + r() * 0.13 : 0.4, deep: 0.55 + r() * 0.25, high: H, batter: 0.13, turn: a, tilt: 1.1, cuts: 3 }); c.k = 0; cs.push(c); lean.push([cos(a) * q, sin(a) * q, cos(a) * (0.12 + r() * 0.3), sin(a) * (0.12 + r() * 0.3)]); }
    return { wide: 1, high: 2.9, scree: true, calm: 0.5, heart: rod([[0, -0.3, 0], [lean[0][2] * 2.35, 2.35, lean[0][3] * 2.35]], 0.12), body: (x, y, z) => { let d = 1e9; for (let i = 0; i < n; i++) { const l = lean[i]; d = min(d, inCut(cs[i], x - l[0] - l[2] * y, y, z - l[1] - l[3] * y) * 0.93); } return d; } };
  },
  /** a heap of sharp fragments, as an impact leaves it */
  heap: (v = 9): Make => (r, st) => {
    const cs: Cut[] = [], n = round(v); for (let i = 0; i < n; i++) { const a = i * 2.4 + r() * 0.8, q = i ? 0.3 + 0.36 * sqrt(i / n) : 0, h = i ? 0.35 + r() * 1.1 * (1.1 - q) : 1.7; cs.push(cutBody(r, st, { x: cos(a) * q, z: sin(a) * q, wide: i ? 0.26 + r() * 0.2 : 0.55, deep: 0.6 + r() * 0.5, high: h, batter: 0.25 + r() * 0.2, turn: r() * 3, tilt: 0.7, cuts: 3 })); }
    return { wide: 1.1, high: 1.8, body: inCuts(cs, 0) };
  },
  // ---- stones: lie on the ground, about as wide as high
  /** cut out by three sets of joints */
  block: (v = 0.8): Make => (r, st) => { const h = v * (0.95 + r() * 0.2); return { wide: 1, high: h, body: inCuts([cutBody(r, st, { wide: 0.92, deep: 0.72 + r() * 0.22, high: h, batter: 0.12, cuts: 3, tilt: 0.22, low: -0.56 })], 0) }; },
  /** a flat plate that slid off, one end up */
  slab: (v = 0.42): Make => (r, st) => { const c = cutBody(r, st, { wide: 1, deep: 0.68, high: v, batter: 0.05, cuts: 3, tilt: 0.06, low: -v * 0.7 }), a = r() * TAU, s = 0.24 + r() * 0.2, sx = cos(a) * s, sz = sin(a) * s; return { wide: 1.02, high: v + 0.35, body: (x, y, z) => inCut(c, x, y - 0.1 - sx * x - sz * z, z) * 0.95 }; },
  /** split by frost, the halves have drifted apart */
  split: (v = 0.11): Make => (r, st) => { const h = 0.95 + r() * 0.25, c = cutBody(r, st, { wide: 0.94, deep: 0.85, high: h, batter: 0.16, cuts: 4, tilt: 0.2, low: -0.56 }), a = st.joints[1] * PI / 180 + 0.2, nx = cos(a), nz = sin(a), o = r() * 9; return { wide: 1, high: h, body: (x, y, z) => { const u = x * nx + z * nz + 0.05 * noise(y * 3, x * 2 + o, z * 2), g = v * (0.35 + max(0, y)); return smax(inCut(c, x, y, z), (g - abs(u)) * 0.9, 0.03); } }; },
  /** worn round, shells of it peeling off */
  round: (v = 0.86): Make => r => { const sx = 0.98, sy = v, sz = 0.8 + r() * 0.16, o = r() * 30; return { wide: 1, high: sy, body: (x, y, z) => { const q = hypot(x / sx, y < 0 ? y / 0.62 : y / sy, z / sz), n = noise(x * 1.5 + o, y * 1.5, z * 1.5); return (q - 1) * 0.84 + 0.13 * n + 0.05 * step(0.02, 0.1, noise(x * 2.1, y * 2.1 + o, z * 2.1)); } }; },
  /** beds stepping back one above the other */
  steps: (v = 4): Make => (r, st) => { const cs: Cut[] = [], line: P3[] = [[0, -0.3, 0]], n = round(v); let y = -0.56; for (let i = 0; i < n; i++) { const t = i ? 0.2 + r() * 0.2 : 0.76, a = r() * TAU, q = i * 0.09; const c = cutBody(r, st, { x: cos(a) * q, z: sin(a) * q, wide: 1 - i * 0.16, deep: 0.8, high: y + t, batter: 0.06, cuts: 3, tilt: 0.05, low: y - 0.14 }); cs.push(c); line.push([cos(a) * q, y + t * 0.5, sin(a) * q]); y += t; } return { wide: 1.02, high: y, body: inCuts(cs, 0.02), heart: rod(line, 0.2) }; },
  /** a wedge standing on its edge */
  wedge: (v = 1.25): Make => (r, st) => { const c = cutBody(r, st, { wide: 0.86, deep: 0.66, high: v, batter: 0.34, cuts: 3, tilt: 0.75, low: -0.56 }), l = 0.2 + r() * 0.2, a = r() * TAU; return { wide: 1, high: v, body: (x, y, z) => inCut(c, x - cos(a) * l * y, y, z - sin(a) * l * y) * 0.94 }; },
  /** three or four that fell together */
  group: (v = 4): Make => (r, st) => { const cs: Cut[] = [], n = round(v); for (let i = 0; i < n; i++) { const a = i * 2.2 + r(), q = i ? 0.44 + r() * 0.12 : 0.12; cs.push(cutBody(r, st, { x: cos(a) * q, z: sin(a) * q, wide: i ? 0.36 + r() * 0.16 : 0.62, high: i ? 0.42 + r() * 0.36 : 1, batter: 0.2, turn: r() * 3, cuts: 3, tilt: 0.35, low: -0.56 })); } return { wide: 1.02, high: 1.05, body: inCuts(cs, 0) }; },
  /** a piece of a basalt flow, columns lying or standing */
  prisms: (v = 0.27): Make => (r, st, seed) => { const f = FORMS.organ(v)(r, st, seed), s = 0.42 + r() * 0.12, a = r() * TAU, c = cos(a) * 0.5, d = sin(a) * 0.5; return { wide: 1.05, high: 1.25, calm: 0.45, body: (x, y, z) => f.body(x - c * y, y / s, z - d * y) * 0.62 }; },
  // ---- broad forms
  /** table mountain: cliff, bench, cliff, and the slope of its own debris */
  table: (v = 0.5): Make => r => {
    const H = 0.46 + r() * 0.12, o = r() * 60, n = 9, a0 = r() * TAU, faces = Array.from({ length: n }, (_, i) => [cos(a0 + (i + (r() - 0.5) * 0.5) / n * TAU), sin(a0 + (i + (r() - 0.5) * 0.5) / n * TAU), 0.74 + r() * 0.2]), bench = 0.4 + v * 0.25;
    return { wide: 0.95, high: H, body: (x, y, z) => { let q = -1e9; for (const [c, s, h] of faces) q = smax(q, x * c + z * s - h * 0.8, 0.12); const t = y / H, bay = 0.085 * abs(noise(x * 3.3 + o, 0, z * 3.3)) + 0.05 * noise(x * 7 + o, y * 1.4, z * 7); const inset = t > bench ? 0.09 + 0.03 * t : 0.025 * t; const skirt = max(0, 0.32 - t) * 0.62; return smax(smax((q + bay + inset - skirt) * 0.85, (y - H - 0.02 * noise(x * 2.4, o, z * 2.4)) * 0.95, 0.02), -y - 0.16, 0); } };
  },
};
const round = Math.round;
export type FormName = keyof typeof FORMS;
export type Recipe = [FormName, number?];
/** what a family of shapes is for: stones lie, towers stand, tables are hills, shelves are beds that come out of the ground */
export type Family = 'stone' | 'tower' | 'table' | 'shelf';

const base: Stone = { joints: [12, 98], bed: 0.3, shelf: 0.07, dip: [0.03, -0.02], wear: 0.09, crack: 0.07, every: 0.62, rill: 0.03, grain: 0.042, fine: 3.4, pits: 0, scree: 0.34, spread: 0.26 };
interface World { stone: Stone; tower: Recipe[]; lie: Recipe[]; table: number[] }
/** Eight towers and eight stones per world, out of the ways its rock breaks. No two worlds share a row. */
export const ROCK_WORLDS: Record<string, World> = {
  desert: { stone: { ...base, bed: 0.26, shelf: 0.1, rill: 0.035 }, table: [0.35, 0.62, 0.2, 0.8],
    tower: [['hut', 0.4], ['tower', 0.52], ['tower', 0.86], ['fin', 0.32], ['twins', 0.92], ['twins', 0.68], ['gate', 0.42], ['fin', 0.2]], lie: [['steps', 4], ['block', 0.86], ['round', 0.78], ['split', 0.12], ['slab', 0.4], ['group', 4], ['wedge', 1.2], ['steps', 3]] },
  mesa: { stone: { ...base, joints: [4, 91], bed: 0.44, shelf: 0.075, wear: 0.05, crack: 0.1, every: 0.44, rill: 0.02 }, table: [0.6, 0.3, 0.85, 0.48],
    tower: [['tower', 1.1], ['fin', 0.24], ['twins', 0.8], ['hut', 0.2], ['tower', 0.4], ['gate', 0.5], ['tower', 0.74], ['fin', 0.42]], lie: [['block', 1], ['steps', 3], ['group', 3], ['slab', 0.5], ['block', 0.7], ['split', 0.16], ['wedge', 1.4], ['pile', 3]] },
  ice: { stone: { ...base, joints: [24, 80, 140], bed: 0.2, shelf: 0.035, dip: [0.32, 0.14], wear: 0.02, crack: 0.06, every: 0.4, rill: 0, grain: 0.045, scree: 0.34 }, table: [0.5, 0.7, 0.3, 0.9],
    tower: [['shards', 7], ['tilt', 0.5], ['tower', 0.8], ['fin', 0.22], ['shards', 5], ['twins', 0.6], ['tilt', 0.8], ['heap', 9]], lie: [['slab', 0.36], ['wedge', 1.3], ['split', 0.14], ['heap', 5], ['block', 0.8], ['round', 0.6], ['tilt', 0.3], ['group', 4]] },
  lava: { stone: { ...base, joints: [0, 60, 120], bed: 0.5, shelf: 0.02, wear: 0.03, crack: 0.05, every: 0.5, rill: 0, grain: 0.05, fine: 4, pits: 0.04, scree: 0.3 }, table: [0.4, 0.6, 0.75, 0.25],
    tower: [['organ', 0.21], ['tower', 0.9], ['heap', 10], ['organ', 0.16], ['fin', 0.36], ['twins', 0.75], ['organ', 0.27], ['hut', 0.5]], lie: [['prisms', 0.27], ['heap', 6], ['block', 0.8], ['round', 0.8], ['prisms', 0.2], ['split', 0.15], ['wedge', 1.2], ['group', 4]] },
  jungle: { stone: { ...base, bed: 0.4, shelf: 0.05, wear: 0.14, crack: 0.05, every: 0.8, rill: 0.075, grain: 0.04, pits: 0.05, scree: 0.26 }, table: [0.7, 0.5, 0.3, 0.6],
    tower: [['dome', 0.9], ['dome', 0.4], ['tower', 0.9], ['twins', 0.7], ['dome', 1.3], ['gate', 0.38], ['pile', 5], ['dome', 0.7]], lie: [['round', 0.9], ['dome', -0.7], ['split', 0.1], ['steps', 4], ['round', 0.66], ['group', 3], ['block', 0.8], ['slab', 0.46]] },
  malastare: { stone: { ...base, bed: 0.34, shelf: 0.085, dip: [0.1, 0.04], wear: 0.13, crack: 0.06, every: 0.7, rill: 0.05, pits: 0.045, scree: 0.38 }, table: [0.45, 0.8, 0.6, 0.3],
    tower: [['pile', 7], ['dome', 0.6], ['hut', 0.6], ['twins', 0.6], ['pile', 5], ['tower', 0.5], ['gate', 0.46], ['dome', 1.1]], lie: [['pile', 3], ['round', 0.8], ['steps', 5], ['slab', 0.5], ['round', 1], ['block', 0.74], ['group', 4], ['split', 0.13]] },
  crystal: { stone: { ...base, joints: [15, 75, 135], bed: 0.7, shelf: 0.02, dip: [0.2, -0.16], wear: 0.012, crack: 0.045, every: 0.42, rill: 0, grain: 0.028, fine: 5, scree: 0.3 }, table: [0.55, 0.35, 0.8, 0.65],
    tower: [['shards', 9], ['tower', 1], ['tilt', 0.7], ['shards', 6], ['fin', 0.2], ['twins', 0.75], ['shards', 7], ['gate', 0.44]], lie: [['wedge', 1.35], ['heap', 6], ['slab', 0.34], ['tilt', 0.4], ['block', 0.9], ['split', 0.12], ['heap', 4], ['group', 4]] },
  aquilaris: { stone: { ...base, bed: 0.22, shelf: 0.09, dip: [0.24, 0.1], wear: 0.1, crack: 0.06, every: 0.6, rill: 0.03, pits: 0.05, scree: 0.26 }, table: [0.5, 0.7, 0.4, 0.85],
    tower: [['gate', 0.36], ['dome', 0.8], ['pile', 6], ['tilt', 0.4], ['tower', 0.6], ['twins', 0.7], ['hut', 0.3], ['fin', 0.4]], lie: [['steps', 4], ['slab', 0.44], ['round', 0.8], ['tilt', 0.25], ['steps', 3], ['block', 0.76], ['group', 4], ['split', 0.12]] },
  oovo: { stone: { ...base, joints: [33, 111], bed: 0.6, shelf: 0.03, wear: 0.06, crack: 0.06, every: 0.7, rill: 0, grain: 0.055, fine: 3, pits: 0.03, scree: 0.28 }, table: [0.6, 0.4, 0.7, 0.5],
    tower: [['heap', 10], ['tower', 0.6], ['tilt', 0.55], ['twins', 0.5], ['heap', 7], ['fin', 0.38], ['hut', 0.3], ['shards', 5]], lie: [['heap', 5], ['round', 0.72], ['block', 0.86], ['split', 0.14], ['wedge', 1.2], ['group', 4], ['slab', 0.5], ['heap', 7]] },
};
const code = (s: string) => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 99991; return h; };
export const FAMILY_SIZE: Record<Family, number> = { stone: 8, tower: 8, table: 4, shelf: 4 };

/** Shape number `i` of a family. The same call always gives the same rock. */
export function rockOf(theme: string, family: Family, i: number): Rock {
  const w = ROCK_WORLDS[theme] ?? ROCK_WORLDS.desert, seed = code(theme) + i * 173 + family.length * 7001, r = dice(seed);
  const [form, v]: Recipe = family === 'tower' ? w.tower[i % 8] : family === 'stone' ? w.lie[i % 8] : family === 'table' ? ['table', w.table[i % 4]] : [i % 2 ? 'steps' : 'pile', i % 2 ? 5 : 3];
  // (a table is a hundred times a stone: its beds and cracks are small against it. A shelf lies in the beds of its world and dips with them)
  const st: Stone = family === 'table' ? { ...w.stone, bed: 0.075, shelf: w.stone.shelf * 0.32, wear: w.stone.wear * 0.4, crack: w.stone.crack * 0.5, every: 0.17, rill: w.stone.rill * 0.6 + 0.012, grain: 0.016, fine: 9, pits: 0, scree: 0 }
    : family === 'stone' ? { ...w.stone, scree: 0, crack: w.stone.crack * 0.8, shelf: w.stone.shelf * 0.8 } : family === 'shelf' ? { ...w.stone, scree: 0.16, spread: 0.3 } : w.stone;
  const m = (FORMS[form] as (v?: number) => Make)(v)(r, st, seed), cover = withScree(m.body, m.scree === false || (family === 'tower' && !m.scree && form !== 'dome' && form !== 'heap') ? { ...st, scree: 0 } : st, m.wide * 0.86, seed);
  const rel = relief(st, seed % 97), calm = m.calm ?? 1, depth = max(reliefDepth(st) * calm, cover.rubble ? 0.09 : 0) + 0.03, wide = max(m.wide * 1.16, cover.reach) + depth;
  // beds and cracks fade out towards the buried part and never reach into the rubble
  const full: Field = (x, y, z) => { const d = cover.body(x, y, z), q = cover.rubble ? cover.rubble(x, y, z) : NaN; const e = d + (q === q ? q : rel(x, y, z) * calm); return m.heart && e > 0 ? min(e, m.heart(x, y, z)) : e; };
  return { name: `${theme}/${family}/${i} ${form}`, box: [[-wide, family === 'table' ? -0.17 : family === 'stone' ? -1.2 : -0.46, -wide], [wide, m.high + depth + 0.12, wide]], body: cover.body, full, depth };
}

/** A natural arch over a road, cut from the same rock. Unit = 1.25 × `tube`. The centre line is a half ellipse of radius `span` and height
 *  `span × sy`; the stone never reaches farther in than 1.3 × `tube` – that is the clearance the physics knows. `root` = depth of the feet. */
export function archRock(theme: string, seed: number, span: number, sy: number, tube: number, root: number): Rock & { unit: number } {
  const w = ROCK_WORLDS[theme] ?? ROCK_WORLDS.desert, st: Stone = { ...w.stone, scree: 0, grain: w.stone.grain * 0.8, shelf: w.stone.shelf * 0.9 }, unit = tube * 1.25, R = span / unit, T = 0.8, deep = root / unit, o = seed * 3.1, rel = relief(st, seed % 89), depth = reliefDepth(st) + 0.03;
  const body: Field = (x, y, z) => {
    const u = max(0, y) / sy, r = hypot(x, u) || 1e-6, e = (r - R) / hypot(x / r, u / (r * sy)), t = max(0, y) / (R * sy), n = noise(x * 0.55 + o, y * 0.55, o), foot = 1 + 0.3 * min(4, max(0, -y));
    const thick = T * (1.12 - 0.3 * t + 0.1 * n) * (y < 0 ? foot : 1), wide = T * (1.95 - 0.62 * t + 0.32 * noise(x * 0.4 - o, y * 0.5, 7)) * (y < 0 ? foot : 1), a = abs(e / thick), b = abs((z + 0.25 * n) / wide);
    return max(((a ** 3 + b ** 3) ** (1 / 3) - 1) * thick * 0.92, -y - deep);
  };
  return { name: `${theme}/arch`, unit, depth, body, full: (x, y, z) => body(x, y, z) + rel(x, y, z), box: [[-R - T * 3.2, -deep - 0.1, -T * 3.4], [R + T * 3.2, R * sy + T * 1.6, T * 3.4]] };
}

/** A wall of rock the wind has bored through: `long` × `high` units, highest at -x, three round holes. `root` = how deep it goes down. */
export function windWall(theme: string, seed: number, long: number, high: number, root: number): Rock & { /** x, y, radius */ holes: P3[] } {
  const w = ROCK_WORLDS[theme] ?? ROCK_WORLDS.desert, st: Stone = { ...w.stone, scree: 0, grain: w.stone.grain * 0.8, shelf: w.stone.shelf * 0.9 }, rel = relief(st, abs(seed) % 83), depth = reliefDepth(st) + 0.03, r = dice(abs(seed) + 5), o = seed * 2.3, half = long / 2;
  const holes: P3[] = [[0.25, 0.6, 1.08], [0.52, 0.47, 0.8], [0.76, 0.4, 0.58]].map(([x, y, q]): P3 => [-half + long * (x + 0.05 * (r() - 0.5)), high * (y + 0.06 * (r() - 0.5)), q * (0.9 + 0.25 * r())]);
  const top = (x: number) => high * (1 - 0.4 * max(0, (x + half) / long) ** 1.4) * (0.94 + 0.12 * noise(x * 0.8 + o, 3, o));
  const body: Field = (x, y, z) => {
    const n = noise(x * 0.5 + o, y * 0.5, o), t = max(0, y) / high, end = max(0, abs(x) - half * 0.62) / (half * 0.38), thick = (0.92 - 0.4 * t + 0.2 * n) * (1 - 0.3 * end * end) * (y < 0 ? 1 + 0.3 * min(3, -y) : 1);
    let d = smax(smax(abs(z + 0.45 * noise(x * 0.33, 1, o)) - thick, y - top(x), 0.4), max(abs(x) - half, -y - root), 0.3);
    for (const [a, b, c] of holes) d = smax(d, c - hypot((x - a) * 0.92, (y - b) * 1.12), 0.34);
    return d;
  };
  return { name: `${theme}/wall`, depth, body, full: (x, y, z) => body(x, y, z) + rel(x, y, z), box: [[-half - 0.4, -root - 0.1, -2.3], [half + 0.4, high * 1.12, 2.3]], holes };
}

/** A wall that leans out over the road (towards -z). In its middle a chute that rock comes down, under a roof of the same rock. `long` × `high` units, `root` = how deep it goes. */
export function leanWall(theme: string, seed: number, long: number, high: number, root: number): Rock {
  const w = ROCK_WORLDS[theme] ?? ROCK_WORLDS.desert, st: Stone = { ...w.stone, scree: 0 }, rel = relief(st, abs(seed) % 83), depth = reliefDepth(st) + 0.03, o = seed * 1.9, half = long / 2;
  const body: Field = (x, y, z) => {
    const t = max(0, y) / high, n = noise(x * 0.42 + o, y * 0.6, o), out = -2.1 * t * t - 0.9 * smax(0, t - 0.55, 0.2), end = max(0, abs(x) - half * 0.6) / (half * 0.4), thick = (1.35 - 0.35 * t + 0.3 * n) * (1 - 0.4 * end * end) * (y < 0 ? 1 + 0.25 * min(3, -y) : 1), top = high * (1 - 0.36 * end * end) * (0.93 + 0.12 * noise(x * 0.45 + o, 5, o)), roof = high * 0.6 + 0.5 * noise(x * 0.9, 6, o) - 0.42 * x * x;
    const d = smax(smax(abs(z - out + 0.4 * noise(x * 0.3, 2, o)) - thick, y - top, 0.45), max(abs(x) - half, -y - root), 0.3), gully = 0.88 + 0.16 * t + 0.22 * noise(y * 1.3, 4, o) - abs(x + 0.35 * noise(y * 0.7, 9, o)); return smax(d, min(min(gully, y + 0.2), roof - y), 0.35);
  };
  return { name: `${theme}/lean`, depth, body, full: (x, y, z) => body(x, y, z) + rel(x, y, z), box: [[-half - 0.4, -root - 0.1, -5.6], [half + 0.4, high * 1.14, 2.6]] };
}
/** A crest of upturned beds: thin and notched on top, falling by the share `fall` towards +x. */
export function ridgeWall(theme: string, seed: number, long: number, high: number, root: number, fall: number): Rock {
  const w = ROCK_WORLDS[theme] ?? ROCK_WORLDS.desert, st: Stone = { ...w.stone, scree: 0 }, rel = relief(st, abs(seed) % 83), depth = reliefDepth(st) + 0.03, o = seed * 2.7, half = long / 2;
  const top = (x: number) => high * (1 - fall * max(0, Math.min(1, (x + half) / long)) ** 1.25) * (0.78 + 0.34 * noise(x * 0.31 + o, 7, o) + 0.13 * noise(x * 0.83 + 1.7 * o, 3, o) + 0.05 * noise(x * 2.3 + o, 5, o));
  const body: Field = (x, y, z) => {
    const h = max(0.6, top(x)), t = Math.min(1, max(0, y) / h), n = noise(x * 0.5 + o, y * 0.4, o), end = max(0, abs(x) - half * 0.8) / (half * 0.2), thick = (1.5 * (1 - t) ** 0.8 + 0.2 + 0.25 * n) * (1 - 0.25 * end * end) * (y < 0 ? 1 + 0.3 * min(3, -y) : 1);
    return smax(smax(abs(z - 0.55 * t - 0.35 * noise(x * 0.3, 1, o)) - thick, y - h, 0.3), max(abs(x) - half, -y - root), 0.3);
  };
  return { name: `${theme}/ridge`, depth, body, full: (x, y, z) => body(x, y, z) + rel(x, y, z), box: [[-half - 0.4, -root - 0.1, -3.2], [half + 0.4, high * 1.32, 3.6]] };
}

/** A fang of upturned slate: a thin blade, hooked over by the wind (towards +x), every other one bored through by a slit the wind has worked at longest. `holes`: x, y, half width;
 *  `lee(t)`: x of its sheltered edge at the share `t` of its height – that is where snow is torn off it. */
export function fangRock(theme: string, seed: number, high: number, root: number): Rock & { holes: P3[]; lee: (t: number) => number } {
  const w = ROCK_WORLDS[theme] ?? ROCK_WORLDS.desert, st: Stone = { ...w.stone, scree: 0, grain: w.stone.grain * 0.8, shelf: w.stone.shelf * 0.8 }, rel = relief(st, abs(seed) % 83), depth = reliefDepth(st) + 0.03, r = dice(abs(seed) + 11), o = seed * 1.7, hook = 0.13 + 0.1 * r(), fat = 0.8 + 0.26 * r(), thin = 0.36 + 0.1 * r(), pierced = abs(seed) % 2 === 1;
  const mid = (t: number) => hook * high * t ** 2.2 + 0.1 * sin(t * 7 + o), half = (t: number) => fat * (1 - t) ** 0.66 * (1 - 0.17 * sin(t * 8 + o)) + 0.06, holes: P3[] = pierced ? [[0.4 + 0.12 * r(), 0.2]].map(([t, q]): P3 => [mid(t) + 0.16 * half(t), t * high, q * (0.9 + 0.4 * r())]) : [];
  const body: Field = (x, y, z) => {
    const t = Math.min(1, max(0, y) / high), deep = y < 0 ? 1 + 0.3 * min(3, -y) : 1, b = (thin * (1 - t) ** 0.5 + 0.05) * deep, u = abs((x - mid(t) + 0.16 * noise(y * 0.7 + o, 3, o)) / (half(t) * deep)), v = abs((z + 0.2 * noise(x * 0.5, y * 0.4, o)) / b);
    let d = smax(smax(((u ** 1.6 + v ** 1.6) ** (1 / 1.6) - 1) * b * 0.92, y - high * (0.985 + 0.05 * noise(x * 3, 1, o)), 0.08), -y - root, 0.3); for (const [a, c, q] of holes) d = smax(d, q - hypot((x - a - 0.12 * (y - c) + 0.07 * noise(y * 2.1, x, o)) * 1.12, (y - c) * 0.34), 0.1); return d;
  };
  return { name: `${theme}/fang`, depth, body, full: (x, y, z) => body(x, y, z) + rel(x, y, z) * 0.8, box: [[-1.9, -root - 0.1, -1.5], [mid(1) + 1.1, high * 1.06, 1.5]], holes, lee: t => mid(t) + half(t) };
}

/** Towers of glacier ice: blocks that broke off upright, lean, and are split by clefts. Some 2.4 units high. */
export function seracRock(seed: number): Rock {
  const r = dice(seed * 7 + 3), n = 3 + Math.floor(r() * 2.2), parts = Array.from({ length: n }, (_, i) => { const a = r() * 6.28, d = i ? 0.5 + 0.34 * r() : 0; return { x: Math.cos(a) * d, z: Math.sin(a) * d, h: i ? 0.8 + 1.15 * r() : 2.3, w: 0.42 + 0.2 * r(), c: Math.cos(a * 1.7), s: Math.sin(a * 1.7), lx: (r() - 0.5) * 0.3, lz: (r() - 0.5) * 0.3, cuts: Array.from({ length: 4 }, (): P3 => [r() * 6.28, 0.7 + 0.34 * r(), (r() - 0.5) * 0.4]) }; });
  const body: Field = (x, y, z) => {
    let d = 9; for (const p of parts) {
      const u = x - p.x - p.lx * y, v = z - p.z - p.lz * y, a = u * p.c + v * p.s, b = v * p.c - u * p.s, w = p.w * (1 + 0.14 * noise(y * 1.1 + p.w * 9, 3, seed) + 0.07 * y / p.h);
      let e = smax(abs(a) - w, abs(b) - w * 0.82, 0.07); for (const [q, o, k] of p.cuts) e = smax(e, Math.cos(q) * a + Math.sin(q) * b + k * (y - p.h * 0.5) - o * w, 0.05); d = smin(d, smax(e, y - p.h * (0.97 + 0.12 * a), 0.09), 0.07);
    } return smax(d, -y - 0.7, 0.05);
  };
  return { name: 'ice/serac', depth: 0.16, body, full: (x, y, z) => { const bed = y * 3.1 + 0.8 * noise(x * 0.9, y * 0.5, z * 0.9), k = bed - Math.floor(bed) - 0.5; return body(x, y, z) + 0.05 * facets(x * 2.4 + seed, y * 1.5, z * 2.4) + 0.022 * facets(x * 6.5, y * 5.2, z * 6.5 + seed) + 0.035 * Math.exp(-k * k / 0.004); }, box: [[-2, -0.8, -2], [2, 2.75, 2]] };
}

export interface Carved { pos: Float32Array; nor: Float32Array; /** light that reaches the point past its own stone, 0 … 1 */ open: Float32Array; idx: Uint32Array }
const CORNER = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]], EDGE = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
/** the corners of the six faces of a cell: −x +x −y +y −z +z */
const FACE = [0b01010101, 0b10101010, 0b00110011, 0b11001100, 0b00001111, 0b11110000];
/** The surface of a rock as triangles: one point per cell it passes through, pulled onto the true surface. `cell` = edge of a cell.
 *  It starts where the rock leaves the ground and follows the surface from cell to cell. So nothing is worked out inside or outside the
 *  stone, and pieces the weather has cut off entirely – they would hang in the air – are never reached. */
export function carve(rock: Rock, cell: number): Carved {
  const [lo, hi] = rock.box, nx = Math.ceil((hi[0] - lo[0]) / cell) + 1, ny = Math.ceil((hi[1] - lo[1]) / cell) + 1, nz = Math.ceil((hi[2] - lo[2]) / cell) + 1;
  // (coarse cells cut off what is thinner than they are: a far twin is a little fuller, so a needle keeps its tip and the outline its place)
  const fuller = max(0, cell - 0.06) * 0.34, f: Field = fuller ? (x, y, z) => rock.full(x, y, z) - fuller : rock.full;
  const V = new Float32Array(nx * ny * nz).fill(NaN), step3 = [1, nx, nx * ny], off = CORNER.map(([a, b, c]) => a + b * nx + c * nx * ny);
  const value = (i: number, j: number, k: number, n: number) => {
    let v = V[n]; if (v === v) return v; const x = lo[0] + i * cell, y = lo[1] + j * cell, z = lo[2] + k * cell;
    v = rock.body(x, y, z); if (v > -rock.depth - cell && v < rock.depth + fuller) v = f(x, y, z);
    if (i === 0 || j === 0 || k === 0 || i === nx - 1 || j === ny - 1 || k === nz - 1) v = max(v, cell * 0.2); // (closed at the edge of its box)
    return (V[n] = v || 1e-6);
  };
  const seen = new Uint8Array(V.length), at = new Int32Array(V.length).fill(-1), P: number[] = [], G: number[] = [], cells: number[] = [], todo: number[] = [], w = [0, 0, 0, 0, 0, 0, 0, 0];
  // the outline just below the ground
  const j0 = max(1, min(ny - 3, floor((-0.06 - lo[1]) / cell))); for (let k = 0; k < nz - 1; k++) for (let i = 0; i < nx - 1; i++) { const n = i + j0 * nx + k * nx * ny; if (value(i, j0, k, n) < 0 !== value(i + 1, j0, k, n + 1) < 0 || value(i, j0, k, n) < 0 !== value(i, j0, k + 1, n + nx * ny) < 0) { seen[n] = 1; todo.push(i, j0, k); } }
  while (todo.length) {
    const k = todo.pop()!, j = todo.pop()!, i = todo.pop()!, n = i + j * nx + k * nx * ny; let mask = 0;
    for (let c = 0; c < 8; c++) { const q = CORNER[c]; if ((w[c] = value(i + q[0], j + q[1], k + q[2], n + off[c])) < 0) mask |= 1 << c; } if (mask === 0 || mask === 255) continue;
    let x = 0, y = 0, z = 0, m = 0, gx = 0, gy = 0, gz = 0;
    for (const [a, b] of EDGE) { if (((mask >> a) & 1) === ((mask >> b) & 1)) continue; const t = w[a] / (w[a] - w[b]), p = CORNER[a], q = CORNER[b]; x += p[0] + (q[0] - p[0]) * t; y += p[1] + (q[1] - p[1]) * t; z += p[2] + (q[2] - p[2]) * t; m++; }
    for (let c = 0; c < 8; c++) { gx += c & 1 ? w[c] : -w[c]; gy += c & 2 ? w[c] : -w[c]; gz += c & 4 ? w[c] : -w[c]; }
    at[n] = P.length / 3; cells.push(i, j, k); P.push(lo[0] + (i + x / m) * cell, lo[1] + (j + y / m) * cell, lo[2] + (k + z / m) * cell); G.push(gx, gy, gz);
    for (let s = 0; s < 6; s++) { const part = mask & FACE[s]; if (part === 0 || part === FACE[s]) continue; const d = s & 1 ? 1 : -1, a = s >> 1, i2 = i + (a === 0 ? d : 0), j2 = j + (a === 1 ? d : 0), k2 = k + (a === 2 ? d : 0); if (i2 < 0 || j2 < 0 || k2 < 0 || i2 > nx - 2 || j2 > ny - 2 || k2 > nz - 2) continue; const q = n + d * step3[a]; if (!seen[q]) { seen[q] = 1; todo.push(i2, j2, k2); } }
  }
  // every grid edge that crosses the surface joins the four cells around it
  const m = P.length / 3, idx: number[] = [], [sx, sy, sz] = step3;
  const quad = (a: number, b: number, c: number, d: number, turn: boolean) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; const q = (i: number, j: number) => (P[i * 3] - P[j * 3]) ** 2 + (P[i * 3 + 1] - P[j * 3 + 1]) ** 2 + (P[i * 3 + 2] - P[j * 3 + 2]) ** 2; if (turn) { const t = b; b = d; d = t; } if (q(a, c) <= q(b, d)) idx.push(a, b, c, a, c, d); else idx.push(a, b, d, b, c, d); };
  for (let q = 0; q < cells.length; q += 3) {
    const i = cells[q], j = cells[q + 1], k = cells[q + 2], n = i + j * sy + k * sz, s = V[n] < 0;
    // (at the edge of the box too. Only the cut at its bottom, deep in the ground, stays open: nobody sees it, and it would cost a tenth of the triangles)
    if (j && k && s !== V[n + sx] < 0) quad(at[n], at[n - sy], at[n - sy - sz], at[n - sz], !s);
    if (i && j && k && s !== V[n + sy] < 0) quad(at[n], at[n - sz], at[n - sx - sz], at[n - sx], !s);
    if (i && j && s !== V[n + sz] < 0) quad(at[n], at[n - sx], at[n - sx - sy], at[n - sy], !s);
  }
  const pos = new Float32Array(m * 3), nor = new Float32Array(m * 3), open = new Float32Array(m), e = min(cell * 0.6, 0.05);
  for (let i = 0; i < m; i++) {
    let x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; const hx = G[i * 3], hy = G[i * 3 + 1], hz = G[i * 3 + 2], gl = hypot(hx, hy, hz) || 1, d = max(-cell * 0.5, min(cell * 0.5, f(x, y, z) / max(0.55, gl / (4 * cell)))) / gl;
    x -= hx * d; y -= hy * d; z -= hz * d;
    const here = f(x, y, z); let gx = f(x + e, y, z) - here, gy = f(x, y + e, z) - here, gz = f(x, y, z + e) - here; const l = hypot(gx, gy, gz) || 1;
    // (a face right at an edge can lean the wrong way: half of the coarse direction keeps the light calm)
    gx = gx / l + hx * 0.45 / gl; gy = gy / l + hy * 0.45 / gl; gz = gz / l + hz * 0.45 / gl; const u = 1 / (hypot(gx, gy, gz) || 1); gx *= u; gy *= u; gz *= u;
    pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; nor[i * 3] = gx; nor[i * 3 + 1] = gy; nor[i * 3 + 2] = gz;
    const a = f(x + gx * 0.09, y + gy * 0.09, z + gz * 0.09) / 0.09, b = rock.body(x + gx * 0.36, y + gy * 0.36, z + gz * 0.36) / 0.36; open[i] = 1 - 0.55 * min(1, max(0, 1 - a)) - 0.4 * min(1, max(0, 1 - b));
  }
  return { pos, nor, open, idx: new Uint32Array(idx) };
}

// ---- no rock twice in one view
/** Two rocks of the same shape look alike when they are turned alike. Whoever sets a rock asks here for shape and turn: within `SIGHT`
 *  metres at most two of a look stand within `ALIKE` degrees of each other. A look is a shape or, for stones, a shape on its head. */
export const SIGHT = 300, ALIKE = 15;
export class Variety {
  private readonly cells = new Map<number, number[]>(); private readonly seen: Uint8Array;
  constructor(readonly looks: number) { this.seen = new Uint8Array(looks * BINS); }
  /** Every neighbour is counted once, into the 3° step of its turn: a row of three thousand rocks takes milliseconds, not seconds. */
  pick(x: number, z: number, rnd: () => number): { look: number; yaw: number } {
    const c = SIGHT / 2, i = floor(x / c) + 4096, k = floor(z / c) + 4096, { cells, seen, looks } = this, first = floor(rnd() * looks) % looks, turn = rnd(); seen.fill(0);
    for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const l = cells.get((i + a) * 8192 + k + b); if (l) for (let q = 0; q < l.length; q += 3) if ((l[q] - x) ** 2 + (l[q + 1] - z) ** 2 < SIGHT * SIGHT) seen[l[q + 2]]++; }
    // the first look, from a random one on, with a gap for this turn – right beside a neighbour, so that the gaps hold as many as they can;
    // failing that the widest compromise
    let look = first, bin = floor(turn * BINS), least = 1e9;
    for (let l = 0; l < looks && least > -1; l++) { const o = (first + l) % looks * BINS; let any = false; for (let t = 0; t < BINS && !any; t++) any = seen[o + t] > 0; for (let t = 0; t < BINS && least > -1; t++) { const at = (floor(turn * BINS) + t * 29) % BINS; let n = 0; for (let w = -NEAR; w <= NEAR; w++) n += seen[o + (at + w + BINS) % BINS]; if (!any || seen[o + (at + NEAR + 1) % BINS] || seen[o + (at - NEAR - 1 + BINS) % BINS]) n -= 1; if (n < least) { least = n; look = (first + l) % looks; bin = at; } } }
    const key = i * 8192 + k, cell = cells.get(key); if (cell) cell.push(x, z, look * BINS + bin); else cells.set(key, [x, z, look * BINS + bin]);
    return { look, yaw: (bin + turn * BINS % 1) / BINS * TAU };
  }
}
/** steps of the turn, and how many to each side count as turned alike (one more than needed: the turn lies anywhere within its step) */
const BINS = 120, NEAR = Math.ceil(ALIKE / (360 / BINS));
