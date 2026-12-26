// ===== Mountains and erosion of the open land (plan step 2A) =====
// The land of a track was a sum of noises: round hills without a reason. Here the ranges GROW: the ground rises where a world has its
// mountains, water runs down, cuts valleys that join on their way, loose rock slides off what became too steep, and what was cut out
// settles where the slope ends. Hard and soft layers in turn make steps, a glacier a wide floor, a volcano ribs that run from its top.
// The result is a DIFFERENCE to the open land (`delta`), so that everything the track needs stays as it is: around the road, behind
// canyon walls, in lakes and under bridges it is zero.
//
// Pure numbers: no three.js, no DOM. The Node checks run it, and a worker could.
// Method: drainage area along the steepest way down and the implicit stream power law with uplift (Braun & Willett 2013), hollows routed
// with a priority flood (Barnes et al. 2014), worked out on three grids from coarse to fine.

export interface ErosionStyle {
  /** height of the ranges, metres (what the uplift aims at) */ rise: number;
  /** how deep running water cuts (0 = no water: the moon) */ cut: number;
  /** steepest slope loose rock keeps (rise per metre) */ talus: number;
  /** share of what was cut that settles where the slope ends */ settle: number;
  /** 0 … 1: valleys with a round floor (glaciers) instead of a notch */ round: number;
  /** 0 … 1: how patchy the rain falls – dry worlds have few, deep channels */ patchy: number;
  /** layers of rock: thickness of one pair (m), share that is hard, how much harder; 0 = no layers */ bands: [number, number, number];
  /** what lifts the ground: a chain, single blocks, cones of volcanoes, islands, the walls of great craters */ lift: 'chain' | 'blocks' | 'cones' | 'isles' | 'rims';
  /** size of one mountain (m) */ size: number;
}
/** Every world was shaped by something else. */
export const EROSION: Record<string, ErosionStyle> = {
  desert: { rise: 210, cut: 1.0, talus: 0.8, settle: 0.6, round: 0.1, patchy: 0.75, bands: [46, 0.36, 0.1], lift: 'blocks', size: 900 },
  mesa: { rise: 250, cut: 1.05, talus: 0.85, settle: 0.5, round: 0.05, patchy: 0.65, bands: [62, 0.46, 0.06], lift: 'blocks', size: 620 },
  ice: { rise: 470, cut: 0.85, talus: 1.25, settle: 0.35, round: 0.75, patchy: 0.2, bands: [0, 0, 0], lift: 'chain', size: 1500 },
  lava: { rise: 330, cut: 0.62, talus: 0.95, settle: 0.4, round: 0.1, patchy: 0.4, bands: [0, 0, 0], lift: 'cones', size: 1150 },
  jungle: { rise: 220, cut: 1.35, talus: 0.95, settle: 0.4, round: 0.25, patchy: 0.15, bands: [0, 0, 0], lift: 'blocks', size: 520 },
  malastare: { rise: 200, cut: 1.0, talus: 0.9, settle: 0.45, round: 0.35, patchy: 0.3, bands: [38, 0.3, 0.16], lift: 'chain', size: 1100 },
  crystal: { rise: 400, cut: 0.6, talus: 1.9, settle: 0.25, round: 0.05, patchy: 0.4, bands: [0, 0, 0], lift: 'chain', size: 950 },
  aquilaris: { rise: 175, cut: 1.05, talus: 1.0, settle: 0.45, round: 0.2, patchy: 0.25, bands: [0, 0, 0], lift: 'isles', size: 800 },
  oovo: { rise: 105, cut: 0, talus: 0.66, settle: 0.5, round: 0, patchy: 0, bands: [0, 0, 0], lift: 'rims', size: 1700 },
};

/** Cells along the longer side. */
export const EROSION_N = 640;

export interface ErosionMap {
  x0: number; z0: number; cell: number; nx: number; nz: number;
  /** metres to add to the old height */ delta: Float32Array;
  /** 0 … 255: how much water passes (logarithm of the area that drains through) */ flow: Uint8Array;
  /** 0 … 255: how much has settled */ silt: Uint8Array;
  /** 0 … 255: how much of the sky a point sees (128 = open plain) */ sky: Uint8Array;
  /** rise per metre along x and z of the finished land, 128 = level, ±127 = ±`SLOPE_MAX` */ slope: Uint8Array;
  /** the finished land in metres (as good as the grid: for far away) */ land: Float32Array;
  /** 0 … 1: where the difference counts in full */ free: Float32Array;
  /** `delta` at a point, smooth across the cells */ at(x: number, z: number): number;
  /** `land` at a point */ high(x: number, z: number): number;
  /** one of the byte maps at a point, 0 … 1 */ read(map: Uint8Array, x: number, z: number): number;
}
export const SLOPE_MAX = 2.2;

const hash = (i: number, k: number) => { let h = Math.imul(i ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(k + 77, 0xc2b2ae35); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
/** smooth step; `a` may lie above `b` */
const ramp = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Fills every hollow just enough for water to leave it (binary heap from the rim inwards). */
function flood(h: Float32Array, nx: number, nz: number): Float32Array {
  const n = nx * nz, out = new Float32Array(h), done = new Uint8Array(n), heap = new Int32Array(n + 1); let size = 0;
  const push = (i: number) => { let k = ++size; const v = out[i]; while (k > 1 && out[heap[k >> 1]] > v) { heap[k] = heap[k >> 1]; k >>= 1; } heap[k] = i; };
  const pop = () => { const top = heap[1], last = heap[size--], v = out[last]; let k = 1; for (;;) { let c = k * 2; if (c > size) break; if (c < size && out[heap[c + 1]] < out[heap[c]]) c++; if (out[heap[c]] >= v) break; heap[k] = heap[c]; k = c; } heap[k] = last; return top; };
  for (let i = 0; i < nx; i++) for (const j of [0, nz - 1]) { const k = j * nx + i; if (!done[k]) { done[k] = 1; push(k); } }
  for (let j = 0; j < nz; j++) for (const i of [0, nx - 1]) { const k = j * nx + i; if (!done[k]) { done[k] = 1; push(k); } }
  while (size) {
    const k = pop(), x = k % nx, z = (k / nx) | 0;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const a = x + dx, b = z + dz; if ((!dx && !dz) || a < 0 || b < 0 || a >= nx || b >= nz) continue; const q = b * nx + a; if (done[q]) continue;
      done[q] = 1; if (out[q] <= out[k]) out[q] = out[k] + 0.002; push(q);
    }
  }
  return out;
}

const blur = (a: Float32Array, nx: number, nz: number, times: number) => {
  const t = new Float32Array(a.length);
  for (let r = 0; r < times; r++) {
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; t[k] = (a[i ? k - 1 : k] + 2 * a[k] + a[i < nx - 1 ? k + 1 : k]) / 4; }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; a[k] = (t[j ? k - nx : k] + 2 * t[k] + t[j < nz - 1 ? k + nx : k]) / 4; }
  }
  return a;
};

/** gradient noise, −1 … 1: no creases along the grid, unlike the value noise of the plains */
function grad(x: number, y: number, seed: number) {
  const a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b, su = u * u * u * (u * (u * 6 - 15) + 10), sv = v * v * v * (v * (v * 6 - 15) + 10);
  const g = (i: number, j: number, p: number, q: number) => { const t = hash(i * 7919 + j * 104729, seed) * 6.2831853; return Math.cos(t) * p + Math.sin(t) * q; };
  const n0 = g(a, b, u, v), n1 = g(a + 1, b, u - 1, v), n2 = g(a, b + 1, u, v - 1), n3 = g(a + 1, b + 1, u - 1, v - 1);
  return (n0 + (n1 - n0) * su + (n2 - n0) * sv + (n0 - n1 - n2 + n3) * su * sv) * 1.55;
}
export const layers = (x: number, y: number, seed: number, o: number) => { let v = 0, a = 1, n = 0; for (let i = 0; i < o; i++) { v += grad(x, y, seed + i) * a; n += a; a *= 0.5; x = x * 2.03 + 5.7; y = y * 2.03 - 3.1; } return v / n; };

/** Where a world lifts its ground, 0 … about 1.4. */
export function uplift(x: number, z: number, st: ErosionStyle): number {
  const S = st.size, wx = x + layers(x / S * 1.7, z / S * 1.7, 91, 2) * S * 0.35, wz = z + layers(x / S * 1.7, z / S * 1.7, 95, 2) * S * 0.35;
  if (st.lift === 'rims') { // old impacts: a slumped wall around a low floor, later ones on top
    let v = 0; for (const [s, w] of [[S, 1], [S * 0.47, 0.42]]) { const a = Math.floor(x / s), b = Math.floor(z / s); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const id = (a + i) * 7919 + (b + j) * 104729, h = hash(id, 17); if (h > 0.7) continue; const R = s * (0.3 + 0.32 * hash(id, 18)), t = Math.hypot(wx * 0.22 + x * 0.78 - (a + i + 0.2 + 0.6 * hash(id, 19)) * s, wz * 0.22 + z * 0.78 - (b + j + 0.2 + 0.6 * hash(id, 20)) * s) / R; if (t > 2.1) continue; v += w * (0.55 + 0.6 * h) * (t < 1 ? Math.exp(-(((1 - t) / 0.2) ** 2)) - 0.16 * (1 - ramp(0.45, 0.85, t)) : Math.exp(-(((t - 1) / 0.36) ** 2))); } }
    return v * (1 + 0.35 * layers(x / 300, z / 300, 23, 3));
  }
  if (st.lift === 'cones') { // a few volcanoes, each with its own reach; between them broken ground
    const a = Math.floor(x / S), b = Math.floor(z / S); let v = 0.12 + 0.16 * Math.max(0, layers(wx / 420, wz / 420, 7, 3));
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const h = hash((a + i) * 7919 + (b + j) * 104729, 11); if (h > 0.62) continue; const R = S * (0.34 + 0.5 * hash((a + i) * 31 + (b + j) * 977, 12)), px = (a + i + 0.2 + 0.6 * hash((a + i) * 131 + (b + j) * 17, 13)) * S, pz = (b + j + 0.2 + 0.6 * hash((a + i) * 71 + (b + j) * 313, 14)) * S, r = Math.hypot(wx * 0.3 + x * 0.7 - px, wz * 0.3 + z * 0.7 - pz) / R; if (r < 1) v = Math.max(v, (1 - r) ** 1.25 * (0.75 + 0.9 * R / S)); }
    return v;
  }
  if (st.lift === 'chain') { const r = 1 - Math.abs(layers(wx / S, wz / S, 21, 2)) * 2.1; return 0.2 + 1.1 * ramp(0.05, 0.95, r) * (0.7 + 0.5 * layers(x / S * 1.9, z / S * 1.9, 27, 2)); }
  const n = layers(wx / S, wz / S, st.lift === 'isles' ? 41 : 33, 3);
  return st.lift === 'isles' ? 1.25 * ramp(0.02, 0.42, n) : 0.1 + 1.15 * ramp(-0.12, 0.3, n);
}

export interface ErosionInput {
  /** the open land without mountains, row by row from (x0, z0) */ base: Float32Array;
  /** 0 = nothing may change here (road, wall, lake) … 1 = open land */ free: Float32Array;
  /** 0 = plain … 1 = here the ranges have their full height */ ranges: Float32Array;
  nx: number; nz: number; cell: number; x0: number; z0: number; style: ErosionStyle;
  /** grids from coarse to fine: divisor and rounds */ plan?: [number, number][];
}

interface Grid { nx: number; nz: number; cell: number; H: Float32Array; up: Float32Array; free: Float32Array; soft: Float32Array; rain: Float32Array; pond: Uint8Array }

/** One grid with its rivers. `run` lets the land rise and the water cut for some rounds. */
function river(g: Grid, st: ErosionStyle) {
  const { nx, nz, cell, H: W, up, free, soft, rain, pond } = g, n = nx * nz, rec = new Int32Array(n), order = new Int32Array(n), donors = new Uint8Array(n), area = new Float32Array(n), can = cell * cell;
  const D = [1, -1, nx, -nx, nx + 1, nx - 1, -nx + 1, -nx - 1], far = [1, 1, 1, 1, Math.SQRT1_2, Math.SQRT1_2, Math.SQRT1_2, Math.SQRT1_2].map(v => v / cell);
  // the way down is not decided by eight compass points alone: a fixed throw of the dice per cell keeps valleys from running along the grid
  const bias = new Float32Array(1024 * 8); for (let i = 0; i < bias.length; i++) bias[i] = 0.78 + 0.44 * hash(i, 3);
  const drain = () => {
    donors.fill(0);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const k = j * nx + i; rec[k] = k; if (!i || !j || i === nx - 1 || j === nz - 1) continue;
      const h = W[k], o = (Math.imul(k, 2654435761 | 0) >>> 22) * 8; let best = 0, to = k;
      for (let d = 0; d < 8; d++) { const s = (h - W[k + D[d]]) * far[d] * bias[o + d]; if (s > best) { best = s; to = k + D[d]; } }
      rec[k] = to; if (to !== k) donors[to]++;
    }
    let head = 0, tail = 0; for (let k = 0; k < n; k++) { area[k] = rain[k] * can; if (!donors[k]) order[tail++] = k; }
    while (head < tail) { const k = order[head++], r = rec[k]; if (r === k) continue; area[r] += area[k]; if (!--donors[r]) order[tail++] = r; }
    return tail;
  };
  const [band, hard, tough] = st.bands, stone = (h: number) => { if (!band) return 1; const f = h / band - Math.floor(h / band); return f < hard ? tough : 1; };
  const slide = (share: number) => {
    for (let j = 1; j < nz - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const k = j * nx + i, m0 = free[k]; if (m0 <= 0) continue; const lim = (band && stone(W[k]) < 1 ? st.talus * 3.4 : st.talus) * cell; let worst = 0, to = 0;
      for (let d = 0; d < 8; d++) { const q = k + D[d], over = W[k] - W[q] - lim * (d < 4 ? 1 : Math.SQRT2); if (over > worst) { worst = over; to = q; } }
      if (worst > 0) { const m = worst * share * Math.min(m0, free[to] + (up[k] > 0 ? 0.25 : 0)); W[k] -= m; if (free[to] > 0) W[to] += m * 0.8; } // (a fifth is ground to dust and blown away)
    }
  };
  /** `cut` = metres the river law takes per round at one unit of slope and one metre of root area; `lift` = metres of uplift per round */
  const run = (rounds: number, lift: number, cut: number) => {
    let used = 0;
    for (let round = 0; round < rounds; round++) {
      if (lift > 0) for (let k = 0; k < n; k++) W[k] += up[k] * lift;
      if (cut > 0) {
        used = drain();
        // downstream first: every cell follows the one it drains into, the more water the closer
        for (let q = used - 1; q >= 0; q--) {
          const k = order[q], r = rec[k]; if (r === k || free[k] <= 0 || pond[k]) continue; const s = r - k, step = s === 1 || s === -1 || s === nx || s === -nx ? cell : cell * Math.SQRT2;
          const f = cut * Math.sqrt(area[k]) * soft[k] * stone(W[k]) * free[k] * (up[k] > 0 ? 1 : 0.35) / step; W[k] = (W[k] + f * W[r]) / (1 + f);
        }
      }
      slide(0.5);
    }
    return used;
  };
  return { run, drain, rec, order, area };
}

/** Bilinear change of grid (corner points shared). */
function regrid(a: Float32Array, nx: number, nz: number, mx: number, mz: number): Float32Array {
  const o = new Float32Array(mx * mz), sx = (nx - 1) / (mx - 1), sz = (nz - 1) / (mz - 1);
  for (let j = 0; j < mz; j++) { const fz = j * sz, b = Math.min(nz - 2, Math.floor(fz)), v = fz - b; for (let i = 0; i < mx; i++) { const fx = i * sx, q = Math.min(nx - 2, Math.floor(fx)), u = fx - q, k = b * nx + q; o[j * mx + i] = (a[k] * (1 - u) + a[k + 1] * u) * (1 - v) + (a[k + nx] * (1 - u) + a[k + nx + 1] * u) * v; } }
  return o;
}

export function erode({ base, free, ranges, nx, nz, cell, x0, z0, style, plan: grids }: ErosionInput): ErosionMap {
  const n = nx * nz, W = (nx - 1) * cell, D = (nz - 1) * cell;
  // rounds per grid, coarse to fine: the big valleys are found on the coarse one, the fine one only sharpens them
  const plan: [number, number][] = style.cut > 0 ? grids ?? [[4, 64], [2, 22], [1, 9]] : [[1, 12]];
  // steady state of the river law: slope = lift / (cut · √area). `ratio` is what makes a range of `rise` metres out of it.
  const ratio = style.rise * 0.062 / Math.max(0.2, style.cut), LIFT = style.rise / 26;
  // what changes slowly from place to place is worked out on the coarse grid only
  const qx = Math.round((nx - 1) / 4) + 1, qz = Math.round((nz - 1) / 4) + 1, qc = W / (qx - 1), qLift = new Float32Array(qx * qz), qSoft = new Float32Array(qx * qz), qRain = new Float32Array(qx * qz);
  for (let j = 0; j < qz; j++) for (let i = 0; i < qx; i++) {
    const k = j * qx + i, x = x0 + i * qc, z = z0 + j * D / (qz - 1);
    qLift[k] = uplift(x, z, style); qSoft[k] = Math.exp(layers(x / 260, z / 260, 61, 2) * 0.9); qRain[k] = 1 - style.patchy + style.patchy * 3.2 * ramp(-0.05, 0.5, layers(x / 380, z / 380, 71, 2));
  }
  let high: { H: Float32Array; nx: number; nz: number } | null = null, last: ReturnType<typeof river> | null = null, land!: Grid, before = base, used = 0;
  for (const [div, rounds] of plan) {
    const mx = Math.max(9, Math.round((nx - 1) / div) + 1), mz = Math.max(9, Math.round((nz - 1) / div) + 1), c = W / (mx - 1), m = mx * mz, fine = div === 1;
    const own = fine ? base : regrid(base, nx, nz, mx, mz), f = fine ? free : regrid(free, nx, nz, mx, mz), r = fine ? ranges : regrid(ranges, nx, nz, mx, mz);
    const up = regrid(qLift, qx, qz, mx, mz), soft = regrid(qSoft, qx, qz, mx, mz), rain = regrid(qRain, qx, qz, mx, mz), H = new Float32Array(own), grown = high && regrid(high.H, high.nx, high.nz, mx, mz);
    for (let k = 0; k < m; k++) {
      up[k] = r[k] > 0.004 ? r[k] * f[k] * up[k] : 0;
      if (style.cut <= 0) H[k] += up[k] * style.rise; // (no water to work against: the wall is thrown up at once and slumps)
      else if (grown) H[k] = up[k] > 0 ? grown[k] + (hash(k, 5) - 0.5) * c * 0.12 : own[k];
    }
    // hollows of the plains hold water: they are crossed, not cut
    const full = style.cut > 0 ? flood(H, mx, mz) : H, pond = new Uint8Array(m); for (let k = 0; k < m; k++) if (up[k] <= 0 && full[k] - H[k] > 0.25) pond[k] = 1; else if (up[k] > 0) H[k] = full[k];
    if (fine) before = new Float32Array(H);
    land = { nx: mx, nz: mz, cell: c, H, up, free: f, soft, rain, pond }; last = river(land, style); used = last.run(rounds, style.cut > 0 ? LIFT : 0, style.cut > 0 ? LIFT / ratio : 0); high = { H, nx: mx, nz: mz };
  }
  const H1 = land.H, { rec, order, area } = last!, load = new Float32Array(n), silt = new Float32Array(n);

  // What the last rounds cut travels down and stays where the water gets slow: fans at the foot of a slope, bars on a valley floor.
  if (style.cut > 0) {
    used = last!.drain();
    for (let q = 0; q < used; q++) {
      const k = order[q], r = rec[k]; load[k] += Math.min(3, Math.max(0, before[k] + land.up[k] * LIFT * 9 - H1[k])); if (r === k) continue;
      const s = Math.max(0, H1[k] - H1[r]) / cell, can = Math.sqrt(area[k]) / cell * s * 24, rest = (load[k] - can) * 0.1 * style.settle * ramp(0.3, 0.08, s);
      if (rest > 0) { const m = Math.min(rest, 5) * (land.pond[k] ? 0.4 : 1); silt[k] = m; load[k] -= m; } load[r] += load[k];
    }
    blur(silt, nx, nz, 4);
  } else for (let k = 0; k < n; k++) silt[k] = Math.max(0, H1[k] - before[k]);

  const delta = new Float32Array(n); for (let k = 0; k < n; k++) delta[k] = H1[k] - base[k];
  if (style.round > 0) { // a glacier scours a wide floor: the notch is taken over by its surroundings
    const wide = blur(new Float32Array(delta), nx, nz, 6); for (let k = 0; k < n; k++) { const t = style.round * ramp(9, 14.5, Math.log2(1 + area[k] / 40)); delta[k] += (wide[k] - delta[k]) * t * 0.8; }
  }
  // (rock keeps its edges, the soft ground of the plains does not)
  const calm = blur(new Float32Array(delta), nx, nz, 1); for (let k = 0; k < n; k++) delta[k] = (delta[k] + (calm[k] - delta[k]) * (land.up[k] > 0 ? 0.45 : 1) + (style.cut > 0 ? silt[k] : 0)) * free[k];

  // ---- maps for the material, the scatter and the plants
  const flow = new Uint8Array(n), sediment = new Uint8Array(n), sky = new Uint8Array(n), slope = new Uint8Array(n * 2), H = new Float32Array(n);
  for (let k = 0; k < n; k++) { H[k] = base[k] + delta[k]; flow[k] = style.cut > 0 && !land.pond[k] ? 255 * ramp(12.4, 19, Math.log2(1 + area[k])) * free[k] : 0; sediment[k] = Math.min(255, 255 * ramp(0.5, 3.4, silt[k]) * free[k]); }
  // how open a point lies: its height against the mean of its surroundings, near and wide
  const near = blur(new Float32Array(H), nx, nz, 3), hx = Math.round((nx - 1) / 3) + 1, hz = Math.round((nz - 1) / 3) + 1, wide = regrid(blur(regrid(H, nx, nz, hx, hz), hx, hz, 3), hx, hz, nx, nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i, l = H[i ? k - 1 : k], r = H[i < nx - 1 ? k + 1 : k], d = H[j ? k - nx : k], u = H[j < nz - 1 ? k + nx : k], e = (v: number) => Math.max(0, Math.min(255, Math.round(128 + v / SLOPE_MAX * 127)));
    slope[k * 2] = e((r - l) / (2 * cell)); slope[k * 2 + 1] = e((u - d) / (2 * cell));
    sky[k] = Math.max(0, Math.min(255, 128 + (H[k] - near[k]) / cell * 190 + (H[k] - wide[k]) / cell * 24));
  }

  return mapOf({ x0, z0, cell, nx, nz, delta, flow, silt: sediment, sky, slope, land: H, free });
}

/** The arrays with their ways to read them. */
function mapOf(m: Omit<ErosionMap, 'at' | 'read' | 'high'>): ErosionMap {
  const { x0, z0, cell, nx, nz, delta, land, sky } = m;
  /** quadratic B-spline: no crease from cell to cell */
  const spline = (get: ArrayLike<number>, x: number, z: number) => {
    const fx = Math.max(1, Math.min(nx - 2.001, (x - x0) / cell)), fz = Math.max(1, Math.min(nz - 2.001, (z - z0) / cell)), i = Math.round(fx), j = Math.round(fz), u = fx - i, v = fz - j;
    const a0 = 0.5 * (0.5 - u) ** 2, a1 = 0.75 - u * u, a2 = 0.5 * (0.5 + u) ** 2, b0 = 0.5 * (0.5 - v) ** 2, b1 = 0.75 - v * v, b2 = 0.5 * (0.5 + v) ** 2, k = j * nx + i;
    return (get[k - nx - 1] * a0 + get[k - nx] * a1 + get[k - nx + 1] * a2) * b0 + (get[k - 1] * a0 + get[k] * a1 + get[k + 1] * a2) * b1 + (get[k + nx - 1] * a0 + get[k + nx] * a1 + get[k + nx + 1] * a2) * b2;
  };
  const inside = (x: number, z: number) => x > x0 && z > z0 && x < x0 + (nx - 1) * cell && z < z0 + (nz - 1) * cell;
  return { ...m, at: (x, z) => (inside(x, z) ? spline(delta, x, z) : 0), high: (x, z) => spline(land, x, z), read: (map, x, z) => (inside(x, z) ? spline(map, x, z) / 255 : map === sky ? 0.5 : 0) };
}

/** Change it whenever `erode`, `uplift` or what goes into them changes: the browser keeps finished maps. */
export const EROSION_REV = 1;
const HEAD = 6 * 8, FINE = 50; // (heights in steps of two centimetres)
/** One map as bytes for the cache of the browser, some 3.5 MB; `extra` travels along. */
export function packErosion(m: ErosionMap, extra: Uint8Array): Uint8Array {
  const n = m.nx * m.nz, o = new Uint8Array(HEAD + n * 10 + extra.length), h = new Float64Array(o.buffer, 0, 6), v = new Int16Array(o.buffer, HEAD, n * 2); h.set([m.x0, m.z0, m.cell, m.nx, m.nz, extra.length]);
  for (let k = 0; k < n; k++) { v[k] = Math.max(-32768, Math.min(32767, Math.round(m.delta[k] * FINE))); v[n + k] = Math.max(-32768, Math.min(32767, Math.round(m.land[k] * FINE))); }
  let at = HEAD + n * 4; for (const a of [m.flow, m.silt, m.sky, m.slope]) { o.set(a, at); at += a.length; } for (let k = 0; k < n; k++) o[at + k] = Math.round(m.free[k] * 255); o.set(extra, at + n); return o;
}
/** null: not one of ours, or cut short */
export function unpackErosion(o: Uint8Array): { map: ErosionMap; extra: Uint8Array } | null {
  if (o.byteLength < HEAD) return null; const b = o.slice().buffer, [x0, z0, cell, nx, nz, more] = new Float64Array(b, 0, 6), n = nx * nz;
  if (!Number.isInteger(n) || !(n > 0) || !(cell > 0) || !Number.isFinite(x0 + z0) || o.byteLength !== HEAD + n * 10 + more) return null;
  const v = new Int16Array(b, HEAD, n * 2), delta = new Float32Array(n), land = new Float32Array(n), free = new Float32Array(n), all = new Uint8Array(b), part = (i: number, len = n) => all.subarray(HEAD + n * i, HEAD + n * i + len);
  const f = part(9); for (let k = 0; k < n; k++) { delta[k] = v[k] / FINE; land[k] = v[n + k] / FINE; free[k] = f[k] / 255; }
  return { map: mapOf({ x0, z0, cell, nx, nz, delta, land, free, flow: part(4), silt: part(5), sky: part(6), slope: part(7, n * 2) }), extra: all.slice(HEAD + n * 10) };
}
