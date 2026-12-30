// ===== The ground within 64 m of the eye, the part without three.js (plan step 2A, point 3) =====
// The terrain mesh has cells of 2 to 7 m along the track: beside the road the ground is a plain of large flat triangles. Two rings with cells of
// 0.5 m and 1 m follow the camera (nearGround.ts draws them). They stand on exactly the surface the terrain mesh has – same corners, same
// triangles, same colours – and add what is too small for it: wind ripples, hummocks, broken slabs, small craters.
// Whatever stands on the ground asks `groundWithRelief`, so that nothing floats. The node checks use this file (unit.ts, "near ground: …").
import type { Extent } from './terrain';
import { TileNoise } from './texCore';
import { mulberry32 } from './trackBuilder';

/** half width of the inner and of the outer ring · their cells · metres of one repeat of the relief and its cells along one side */
export const RING_HALF = [32, 64] as const, RING_CELL = [0.5, 1] as const, TILE = 128, TILE_N = 256;
/** The relief is nothing up to this many metres beside a road edge (shoulders and aprons lie there, up to 10.6 m) and whole from the second on. */
export const CLEAR: readonly [number, number] = [12, 21];
/** it fades towards the rim of the outer ring between these distances from its middle, as shares of its half width */
export const FADE: readonly [number, number] = [0.7, 0.94];

interface Style { /** m, crest to trough: waves of the wind */ ripple?: number; /** their length, m */ wave?: number; /** m: soft humps */ hump?: number; /** humps along one tile */ humps?: number; /** m: plates that broke and tilted */ slab?: number; slabs?: number; /** m: rims of small impacts */ crater?: number }
/** What each world has under the foot. Own shapes for each: nothing here follows a picture. */
export const NEAR: Record<string, Style> = {
  desert: { ripple: 0.1, wave: 4.1, hump: 0.16, humps: 13 }, mesa: { slab: 0.09, slabs: 34, hump: 0.2, humps: 17 },
  ice: { ripple: 0.17, wave: 5.6, hump: 0.12, humps: 9 }, lava: { slab: 0.26, slabs: 30, hump: 0.12, humps: 15 },
  jungle: { hump: 0.3, humps: 24 }, malastare: { hump: 0.27, humps: 21, slab: 0.05, slabs: 40 },
  aquilaris: { ripple: 0.08, wave: 3.4, hump: 0.18, humps: 15 }, oovo: { crater: 0.24, hump: 0.12, humps: 19 }, crystal: { slab: 0.15, slabs: 26, hump: 0.12, humps: 14 },
};

const sm = (t: number) => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u); };
export const ramp = (a: number, b: number, x: number) => sm((x - a) / (b - a));

/** Height in metres on a grid of TILE_N × TILE_N, the same at both ends in either direction, middle 0. */
export function reliefTile(theme: string): Float32Array {
  const st = NEAR[theme] ?? NEAR.desert, n = TILE_N, h = new Float32Array(n * n), noise = new TileNoise(9173 + theme.length * 31 + theme.charCodeAt(0)), rnd = mulberry32(5521 + theme.charCodeAt(0) * 7 + theme.length);
  const mod = (a: number) => ((a % n) + n) % n;
  if (st.hump) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const f = noise.fbm(i / n, j / n, st.humps!, 3) - 0.5; h[j * n + i] += st.hump * 1.9 * (f > 0 ? f : f * 0.75); }
  if (st.ripple) {
    // whole waves per tile in both directions, or the tile would show its edge; the crests lie across the wind (seaState.ts) and fork where the noise bends them
    const k = TILE / st.wave!, kx = Math.round(k * 0.93), kz = Math.round(k * 0.37);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const u = i / n, v = j / n, bend = noise.fbm(u, v, 6, 3), p = kx * u + kz * v + 3.4 * bend, t = p - Math.floor(p), strong = 0.35 + 0.9 * sm(noise.fbm(u + 0.31, v + 0.62, 5, 2) * 1.7 - 0.35);
      h[j * n + i] += st.ripple * strong * ((t < 0.68 ? sm(t / 0.68) : sm((1 - t) / 0.32)) - 0.5); // (a long side up the wind, a short one in its lee)
    }
  }
  if (st.slab) {
    const c = st.slabs!, px = new Float32Array(c * c * 5), plate = new Float32Array(n * n);
    for (let k = 0; k < c * c; k++) { px[k * 5] = rnd(); px[k * 5 + 1] = rnd(); px[k * 5 + 2] = rnd() - 0.5; px[k * 5 + 3] = rnd() - 0.5; px[k * 5 + 4] = rnd() - 0.5; }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = (i / n) * c + (noise.fbm(i / n, j / n, 20, 2) - 0.5) * 0.7, y = (j / n) * c + (noise.fbm(i / n + 0.4, j / n, 20, 2) - 0.5) * 0.7, X = Math.floor(x), Y = Math.floor(y); let d1 = 9, d2 = 9, at = 0, ax = 0, ay = 0;
      for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const q = (((Y + b) % c + c) % c) * c + (((X + a) % c + c) % c), ex = X + a + px[q * 5] - x, ey = Y + b + px[q * 5 + 1] - y, d = Math.hypot(ex, ey); if (d < d1) { d2 = d1; d1 = d; at = q; ax = ex; ay = ey; } else if (d < d2) d2 = d; }
      const crack = 1 - sm((d2 - d1) / 0.24); // every plate at its own height and lean, a gap between them
      plate[j * n + i] = st.slab * (px[at * 5 + 2] * 0.9 - (px[at * 5 + 3] * ax + px[at * 5 + 4] * ay) * 0.8 - crack * 0.55 + 0.12);
    }
    // (a mesh of half a metre cannot stand a wall: the edges are worn round over one cell to each side)
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const p = (a: number, b: number) => plate[mod(j + b) * n + mod(i + a)]; h[j * n + i] += (4 * p(0, 0) + 2 * (p(1, 0) + p(-1, 0) + p(0, 1) + p(0, -1)) + p(1, 1) + p(-1, 1) + p(1, -1) + p(-1, -1)) / 16; }
  }
  if (st.crater) for (let k = 0; k < 170; k++) {
    const r = (0.9 + 3.4 * rnd() ** 3) * n / TILE, cx = rnd() * n, cz = rnd() * n, a = st.crater * Math.min(1, r * TILE / n / 2.6) * (0.5 + 0.6 * rnd()), R = Math.ceil(r * 1.9);
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
      const X = Math.floor(cx) + i, Z = Math.floor(cz) + j, d = Math.hypot(X - cx, Z - cz) / r; if (d > 1.9) continue;
      h[mod(Z) * n + mod(X)] += a * (d < 1 ? -1 + 1.42 * d * d : 0.42 * (1 - sm((d - 1) / 0.9)));
    }
  }
  let s = 0; for (const v of h) s += v; s /= h.length; for (let i = 0; i < h.length; i++) h[i] -= s;
  return h;
}

/** What one corner of the finest terrain mesh carries, as `terrainLeafMaker` writes it, and how much of the relief it bears. */
export const CORNER = 12; // height · normal x, z · steepest face │ colour r, g, b · gravel │ basin · crest · relief · 0
export interface Corners { /** side of a cell, m */ c: number; /** corner (0, 0) in the world */ x0: number; z0: number; read: (i: number, j: number, out: Float32Array, at?: number) => void; /** height and share of the relief only, remembered */ foot: (i: number, j: number) => readonly [number, number]; /** after `calm` has changed */ forget: () => void }

export interface NearOptions {
  /** `field.edgeDist`: metres beside the nearest road edge */ edge: (x: number, z: number) => number;
  /** level of open water or lava, m */ water: number; /** places with a ground of their own: no relief there */ calm: { x: number; z: number; r: number }[];
}
/** How much of the relief a place bears (0 … 1.15): none beside a road, on steep rock, at the water, under a building; elsewhere more here, less there. */
export function bears(x: number, z: number, y: number, steep: number, basin: number, o: NearOptions): number {
  const e = o.edge(x, z); if (e <= CLEAR[0]) return 0;
  let k = ramp(CLEAR[0], CLEAR[1], e) * (1 - ramp(0.1, 0.3, steep)) * ramp(0.4, 2.2, y - o.water) * (1 - 0.72 * Math.min(1, basin));
  for (const p of o.calm) { if (k <= 0) break; const dx = x - p.x, dz = z - p.z, r = p.r + 9; if (dx * dx + dz * dz < r * r) k *= ramp(p.r, r, Math.hypot(dx, dz)); }
  return k * (0.82 + 0.32 * Math.sin(x * 0.031 + 1.3 * Math.sin(z * 0.017)) * Math.sin(z * 0.027 + 1.1 * Math.sin(x * 0.019)));
}

/** metres of height one diagonal of a cell has to be better by before the cell is split along it */
export const RIDGE = 2.5;
/** Is a cell split from a to c instead of from b to d? Every cell had the same diagonal: where the rim of a mountain ran across it there was a notch
 *  between every two corners, a comb of teeth along the whole ridge (Frostspalt-Ring at 86 %, 2026-12-30). A steep cell is split along its rim now,
 *  level ground stays as it was. The mesh, the height function and the fine rings round the camera all ask this. */
export const rimCell = (a: number, b: number, c: number, d: number): boolean => Math.abs(a - c) + RIDGE < Math.abs(b - d) || Math.min(a, c) > Math.max(b, d) + RIDGE;
/** Weights of the four corners a (i, j) · b (i, j+1) · c (i+1, j+1) · d (i+1, j) at u, v inside a cell: the triangles a-b-d and b-c-d of the mesh,
 *  or a-b-c and a-c-d where the cell is `rimCell`. */
export const share = (u: number, v: number, along = false): [number, number, number, number] => (along ? (v >= u ? [1 - v, v - u, u, 0] : [1 - u, 0, v, u - v]) : u + v <= 1 ? [1 - u - v, v, 0, u] : [0, 1 - u, u + v - 1, 1 - v]);

/** Bilinear height of the relief at a point of the world, 0 where the tile is not there. */
export function tileHeight(h: Float32Array, x: number, z: number): number {
  const s = TILE_N / TILE, fx = x * s, fz = z * s, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, m = TILE_N - 1, at = (a: number, b: number) => h[((j + b) & m) * TILE_N + ((i + a) & m)];
  return (at(0, 0) * (1 - u) + at(1, 0) * u) * (1 - v) + (at(0, 1) * (1 - u) + at(1, 1) * u) * v;
}

/** The rings follow a camera on or above the road: ground further beside it than this (m) never gets their relief. */
export const NEVER = 84;
/** The drawn ground with its relief as a height function: for stones, litter and rocks near the track. With `quick` most questions – what stands beside
 *  the road edge or far from it – are answered from the plain mesh; a rock field asks some hundred thousand times while a track loads. */
export function groundWithRelief(corners: Corners, tile: Float32Array, quick?: { base: (x: number, z: number) => number; edge: (x: number, z: number) => number }): (x: number, z: number) => number {
  return (x, z) => {
    if (quick) { const e = quick.edge(x, z); if (e <= CLEAR[0] || e >= NEVER) return quick.base(x, z); }
    const fi = (x - corners.x0) / corners.c, fj = (z - corners.z0) / corners.c, i = Math.floor(fi), j = Math.floor(fj);
    const f = [corners.foot(i, j), corners.foot(i, j + 1), corners.foot(i + 1, j + 1), corners.foot(i + 1, j)], w = share(fi - i, fj - j, rimCell(f[0][0], f[1][0], f[2][0], f[3][0]));
    let y = 0, k = 0; for (let q = 0; q < 4; q++) { y += w[q] * f[q][0]; k += w[q] * f[q][1]; }
    return k > 0 ? y + k * tileHeight(tile, x, z) : y;
  };
}

/** Finest cell of the terrain mesh for this extent: `buildTerrain` halves the square until a leaf is no larger than `leafMax`, 16 cells each. */
export function finestCell(ext: Extent, leafMax: number) { const S = Math.max(ext.W, ext.D); let leaf = S; while (leaf > leafMax) leaf /= 2; return { c: leaf / 16, x0: ext.cx - S / 2, z0: ext.cz - S / 2 }; }

/** A window of n × n corners that follows the camera; a corner keeps its place in it (index modulo n), only what enters is worked out. */
export class CornerWindow {
  readonly data: [Float32Array, Float32Array, Float32Array]; /** low corner of the window */ i0 = NaN; j0 = NaN; private readonly todo: number[] = []; private readonly one = new Float32Array(CORNER); dirty = false;
  constructor(readonly corners: Corners, readonly n: number) { const k = n * n * 4; this.data = [new Float32Array(k), new Float32Array(k), new Float32Array(k)]; }
  get ready() { return this.todo.length === 0; }
  /** moves the window to have the corner (ci, cj) in its middle. Returns true after a jump: nothing of it is there yet. */
  moveTo(ci: number, cj: number): boolean {
    const n = this.n, i0 = ci - (n >> 1), j0 = cj - (n >> 1); if (i0 === this.i0 && j0 === this.j0) return false;
    const jump = !(Math.abs(i0 - this.i0) < n && Math.abs(j0 - this.j0) < n), a = this.i0, b = this.j0; if (jump) this.todo.length = 0;
    for (let j = j0; j < j0 + n; j++) for (let i = i0; i < i0 + n; i++) if (jump || i < a || i >= a + n || j < b || j >= b + n) this.todo.push(i, j);
    this.i0 = i0; this.j0 = j0; return jump;
  }
  /** works out up to `most` of the corners that entered */
  fill(most: number) {
    const { n, one, data, todo } = this;
    for (let q = 0; q < most && todo.length; q++) {
      const j = todo.pop()!, i = todo.pop()!; if (i < this.i0 || i >= this.i0 + n || j < this.j0 || j >= this.j0 + n) continue;
      this.corners.read(i, j, one); const at = ((((j % n) + n) % n) * n + (((i % n) + n) % n)) * 4;
      for (let t = 0; t < 3; t++) for (let k = 0; k < 4; k++) data[t][at + k] = one[t * 4 + k];
      this.dirty = true;
    }
  }
}
