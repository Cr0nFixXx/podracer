import * as THREE from 'three';
import type { ThemeDef } from './data';
import type { GfxSettings } from './settings';
import type { Sample, TrackData } from './trackBuilder';
import type { StaticBatcher } from './trackMesh';
import { SURFACES } from './surfaces';
import { impactSection } from './impacts';
import { erode, EROSION, EROSION_N, EROSION_REV, layers as noiseLayers, packErosion, unpackErosion, type ErosionMap } from './terrainErosion';
import { readBytes, texPut, textureFingerprint } from './texStore';
import { bears, finestCell, type Corners, type NearOptions, rimCell } from './nearRelief';
import { CANYON_REV, WALL_RISE, canyonPlan, wallBack, type CanyonPlan } from './canyon';
import { valueNoise } from './landRim';
import { hallLand } from './courses/moonPlan';

/* ------------------------------------------------------------------------------------------------
 * Open terrain model:
 *  - Biome-specific geomorphology: asymmetric desert dunes + gravelly wadi channels + terraced mesas,
 *    glaciated alpine arêtes, karst jungle hills & river valleys, volcanic rift channels, ocean atolls
 *  - Open land stays below road sightlines near the track with sculpted embankments & talus aprons
 *  - Stratified massifs behind real cliff walls (per side, tapered at gorge ends; supports half-canyons)
 *  - Quadtree LOD mesh with macro curvature AO baked into vertex colours + 3-channel splat (aSplat)
 *  - Fast single-lookup sampleCover() cutting ground-cover placement cost by ~3×
 *  - Three-layer biome-authentic skyline silhouettes fading into horizon haze
 * ---------------------------------------------------------------------------------------------- */

function h2(x: number, y: number) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
function vnoise(x: number, y: number) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = h2(ix, iy), b = h2(ix + 1, iy), c = h2(ix, iy + 1), d = h2(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}
function fbm(x: number, y: number, o = 5) { let s = 0, a = 0.5, f = 1, n = 0; for (let i = 0; i < o; i++) { s += vnoise(x * f, y * f) * a; n += a; a *= 0.5; f *= 2.02; } return s / n; }
function ridged(x: number, y: number, o = 5) { let s = 0, a = 0.5, f = 1, n = 0; for (let i = 0; i < o; i++) { const v = 1 - Math.abs(vnoise(x * f, y * f) * 2 - 1); s += v * v * a; n += a; a *= 0.5; f *= 2.03; } return s / n; }
const sstep = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const terrace = (v: number, k: number) => { const s = v * k, f = s - Math.floor(s); return (Math.floor(s) + sstep(0.24, 0.62, f)) / k; };
/** Asymmetric dune wave in [0,1]: gentle windward back, steep leeward slipface */
function duneWave(p: number) { const f = p - Math.floor(p); return f < 0.72 ? sstep(0, 0.72, f) : 1 - sstep(0.72, 1, f); }

/** height fraction of the canyon-wall profile (world.ts) at lateral distance u (units of H/25) */
function wallFrac(u: number) {
  const P = [[0, 0], [1.4, 0.3], [2.6, 0.58], [5.2, 0.76], [9.2, 0.9], [15, 1]];
  if (u <= 0) return 0;
  for (let i = 1; i < P.length; i++) if (u <= P[i][0]) { const t = (u - P[i - 1][0]) / (P[i][0] - P[i - 1][0]); return P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t; }
  return 1;
}

export interface TerrainField {
  heightAt: (x: number, z: number) => number;
  /** Single spatial-lookup height + road edge distance + gradient (gx = dh/dx, gz = dh/dz) for fast cover placement */
  sampleCover: (x: number, z: number, out: { y: number; edge: number; gx: number; gz: number }) => void;
  splat: { g: number; b: number; c: number }; // splat weights of last heightAt(): gravel, basin, crest/talus
  nearest: (x: number, z: number) => { d: number; s: Sample };
  roadClear: (x: number, z: number, r: number, margin?: number) => boolean;
  /** metres to the nearest road edge of any stretch (negative: on a road) – unlike `distToTrack` it does not favour the narrower road */
  edgeDist: (x: number, z: number) => number;
  distToTrack: (x: number, z: number) => number;
  avgY: number;
  /** what water and slides made of the land (plan step 2A), with its maps of water, silt and open sky; null: the land as the noises left it */
  erosion: ErosionMap | null;
  /** the same land for a coarse mesh far from the road: read from the erosion grid (with `splat`) instead of asking every stretch of road.
   *  null: too near to the road or outside the grid, `heightAt` has to answer */
  farAt: (x: number, z: number) => number | null;
  /** the river beside the road (`river.ts`): metres to its nearest bank, negative in the water. `between`: on the side of the road. null = none here */
  riverAt: (x: number, z: number) => { d: number; between: boolean } | null;
  /** how this course is cut into the land (desert world only, `canyon.ts`) */
  canyon: CanyonPlan | null;
  /** highest ground a bridge allows here */
  /** the same as `ceil`, asked the long way: only for the test */ ceilSlow: (x: number, z: number, most?: number) => number;
  ceil: (x: number, z: number, /** rock that is only looked at may rise this far over the plane, 0.6 m per metre beyond the strip beside a deck that stays free */ most?: number) => number;
}
export interface Extent { cx: number; cz: number; W: number; D: number }

// open-land amplitude, far-range start / full distance (beyond the road edge), far-range amplitude
const PARAMS: Record<string, [number, number, number, number]> = {
  canyon: [18, 400, 1480, 260], mountains: [25, 320, 1650, 500], jungle: [22, 360, 1560, 235], lava: [20, 360, 1480, 320], dunes: [28, 560, 1950, 140],
  prison: [11, 480, 1900, 240], // Session 20: Oovo IV has a real moon surface (regolith plains, craters, distant crater-rim ranges)
};
/** Mustafar: on both sides of every road the ground drops into a trench. It starts LAVA_TRENCH[0] m beyond the road edge and is
 *  LAVA_TRENCH[2] m deep where it ends, LAVA_TRENCH[1] m beyond the edge – there the ground steps back up to the land, where that
 *  lies higher (also behind a canyon wall: the massif starts beyond the trench). Whatever stands beside a road of this world
 *  stands beyond the trench or rises out of it (ambience.ts). */
export const LAVA_TRENCH: [number, number, number] = [4, 30, 14];
/** Large impacts and their younger satellite field. Candidate cells have
 * fixed centres; no random state is shared with track or prop placement. */
function craters(x: number, z: number, C: number, seed: number) {
  const cx = Math.floor(x / C), cz = Math.floor(z / C); let h = 0;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    const gx = cx + i, gz = cz + j, r0 = h2(gx*1.37+seed, gz*2.11-7.7); if (r0 > 0.68) continue;
    const R = C*(0.151 + 0.278*h2(gx+11.3, gz-seed)**2);
    const dx = (x - (gx+0.17+0.66*h2(gx-seed,gz+8.4))*C)/R;
    const dz = (z - (gz+0.17+0.66*h2(gx+5.6,gz+seed))*C)/R;
    if (dx*dx+dz*dz > 3.8) continue;
    const a = Math.atan2(dz,dx) + r0*13;
    const rays = Math.sin(a*7) + 0.49*Math.cos(a*19) + 0.36*Math.sin(a*31);
    const t = Math.hypot(dx + dz*(r0-0.34)*0.21, dz) * (1 + 0.026*rays);
    h += R*impactSection(t, sstep(54,94,R))*(1 + 0.165*rays*sstep(0.44,1,t));
  }
  return h;
}

/** Edge length of the finest terrain cells (the ones along the track) for a geometry quality 1..3 – `buildTerrain` and the field share it. */
export const terrainLeaf = (geoQ: number) => geoQ >= 3 ? 72 : geoQ === 2 ? 112 : 220;
export const terrainCell = (geoQ: number) => terrainLeaf(geoQ) / 16;

/** `meshCell` = edge length of the terrain mesh along the track (`terrainCell`): the rock massif behind a canyon wall starts that far
 *  behind the wall, so that no terrain triangle can reach across the wall sheet or the road edge (2026-11-22). */
export function makeTerrainField(td: TrackData, theme: ThemeDef, meshCell = 7, eroded = true): TerrainField {
  // Ground-shaping samples skip elevated overpass bridges (`!s.bridge`) so terrain hugs the lower road cleanly beneath every viaduct!
  // `allGrid` still holds bridges too so `roadClear()` keeps trees, rocks & bridge piers completely off both upper & lower roadways.
  const coarse: Sample[] = [], allCoarse: Sample[] = [];
  for (const p of td.paths) for (let i = 0; i < p.samples.length; i += 4) { const s = p.samples[i]; allCoarse.push(s); if (!s.bridge) coarse.push(s); }
  const cell = 40; const grid = new Map<number, Sample[]>(), allGrid = new Map<number, Sample[]>();
  const key = (cx: number, cz: number) => cx * 100003 + cz;
  // Which stretch a coarse sample belongs to: path id · 1e6 + sample index (parallel to `grid`). Two samples are different stretches when
  // they lie on different paths or more than 200 m apart along the same path (a fork, a hairpin, a parallel run).
  const gridM = new Map<number, number[]>(), pathN = td.paths.map(p => p.samples.length), pathClosed = td.paths.map(p => p.closed);
  for (const p of td.paths) for (let i = 0; i < p.samples.length; i += 4) {
    const s = p.samples[i]; if (s.bridge) continue;
    const k = key(Math.floor(s.x / cell), Math.floor(s.z / cell)); let a = grid.get(k), m = gridM.get(k); if (!a || !m) { a = []; m = []; grid.set(k, a); gridM.set(k, m); }
    a.push(s); m.push(p.id * 1e6 + i);
  }
  const otherStretch = (m: number, n: number) => { const pm = Math.floor(m / 1e6); if (pm !== Math.floor(n / 1e6)) return true; let di = Math.abs(m - n); if (pathClosed[pm]) di = Math.min(di, pathN[pm] - di); return di > 100; };
  for (const s of allCoarse) { const k = key(Math.floor(s.x / cell), Math.floor(s.z / cell)); let a = allGrid.get(k); if (!a) { a = []; allGrid.set(k, a); } a.push(s); }
  const sparse: Sample[] = []; for (let i = 0; i < td.main.samples.length; i += 20) if (!td.main.samples[i].bridge) sparse.push(td.main.samples[i]);
  const avgY = td.main.samples.reduce((a, s) => a + s.y, 0) / td.N;

  // Every question about the land begins with "which road is near?", and a world asks it some twenty million times. Each time 49 bins were looked up
  // and their samples visited one by one. The samples round a bin now lie side by side, in the order in which the bins were visited: the same answer to
  // the last bit, and most questions fall into the bin of the one before (2026-12-30: the rocks of the Boonta-Kessel took 45 s to find their footing).
  interface Round { n: number; X: Float64Array; Z: Float64Array; /** stretch, as in `gridM` */ M: Float64Array; S: Sample[] }
  const rounds = new Map<number, Round | null>(); let atX = NaN, atZ = NaN, here: Round | null = null;
  const roundOf = (cx: number, cz: number): Round | null => {
    if (cx === atX && cz === atZ) return here; atX = cx; atZ = cz; const at = key(cx, cz), old = rounds.get(at); if (old !== undefined) return (here = old);
    const S: Sample[] = [], M: number[] = []; for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { const k = key(cx + i, cz + j), arr = grid.get(k); if (arr) { S.push(...arr); M.push(...gridM.get(k)!); } }
    here = S.length ? { n: S.length, X: Float64Array.from(S, s => s.x), Z: Float64Array.from(S, s => s.z), M: Float64Array.from(M), S } : null; rounds.set(at, here); return here;
  };
  // Far from every road the whole course used to be gone through, some 330 samples, and most rocks of the land stand there. For a square of `WIDE` metres
  // only those can be the nearest whose way to its middle is at most a diagonal longer than the shortest one: a handful, in their old order.
  const WIDE = 96, few = new Map<number, Sample[]>();
  const farOf = (x: number, z: number): Sample[] => {
    const i = Math.floor(x / WIDE), j = Math.floor(z / WIDE), k = key(i, j); let l = few.get(k); if (l) return l;
    const mx = (i + 0.5) * WIDE, mz = (j + 0.5) * WIDE, d = sparse.map(s => Math.hypot(s.x - mx, s.z - mz)), most = d.reduce((a, v) => Math.min(a, v), Infinity) + WIDE * Math.SQRT2 + 1e-3; l = sparse.filter((_, q) => d[q] <= most); few.set(k, l); return l;
  };
  const nearest = (x: number, z: number) => {
    const q = roundOf(Math.floor(x / cell), Math.floor(z / cell)); let bd = 1e12, bs: Sample | null = null;
    if (q) { const { n, X, Z } = q; let b = -1; for (let i = 0; i < n; i++) { const d = (X[i] - x) ** 2 + (Z[i] - z) ** 2; if (d < bd) { bd = d; b = i; } } if (b >= 0) bs = q.S[b]; }
    if (!bs) for (const s of farOf(x, z)) { const d = (s.x - x) ** 2 + (s.z - z) ** 2; if (d < bd) { bd = d; bs = s; } }
    return { d: Math.sqrt(bd), s: bs! };
  };
  // The nearest sample AND the nearest sample of another stretch (results in c0 / c1, centre distances cd0 / cd1; c1 = null: none within reach).
  let c0: Sample | null = null, c1: Sample | null = null, cd0 = 0, cd1 = 0;
  const near2 = (x: number, z: number) => {
    const q = roundOf(Math.floor(x / cell), Math.floor(z / cell)); let b0 = 1e12, b1 = 1e12; c0 = null; c1 = null;
    if (q) {
      const { n, X, Z, M } = q; let i0 = -1, i1 = -1;
      for (let i = 0; i < n; i++) {
        const d = (X[i] - x) ** 2 + (Z[i] - z) ** 2;
        if (d < b0) { if (i0 >= 0 && otherStretch(M[i], M[i0])) { i1 = i0; b1 = b0; } i0 = i; b0 = d; }
        else if (d < b1 && otherStretch(M[i], M[i0])) { i1 = i; b1 = d; }
      }
      if (i0 >= 0) c0 = q.S[i0]; if (i1 >= 0) c1 = q.S[i1];
    }
    cd0 = Math.sqrt(b0); cd1 = Math.sqrt(b1);
  };
  const edgeDist = (x: number, z: number) => { near2(x, z); if (!c0) { const n = nearest(x, z); return n.d - n.s.hw; } const e0 = cd0 - (c0 as Sample).hw; return c1 ? Math.min(e0, cd1 - (c1 as Sample).hw) : e0; };
  const canyon = canyonPlan(td, edgeDist), wallGap = wallBack(meshCell);
  /** in the face of a wall or on the slope into an abyss nothing can stand */
  const onWall = (x: number, z: number, r: number) => {
    if (!canyon) return false; near2(x, z); const s = c0 as Sample | null; if (!s || !canyon.ask(s, (x - s.x) * s.rx + (z - s.z) * s.rz, (x - s.x) * s.tx + (z - s.z) * s.tz)) return false;
    const e = cd0 - s.hw, q = r * 0.7; return (e > canyon.F - 3 - q && e < canyon.F + wallGap + WALL_RISE + 4 + q) || (canyon.D > 8 && e > 3 - q && e < 36 + q) || (!!canyon.river && canyon.river.ask(s, (x - s.x) * s.rx + (z - s.z) * s.rz, (x - s.x) * s.tx + (z - s.z) * s.tz) && canyon.river.keeps(e, r)); // (nor in the river, nor where the pods fly beside the road)
  };
  const riverAt = (x: number, z: number) => { const v = canyon?.river; if (!v) return null; near2(x, z); const s = c0 as Sample | null; if (!s || !v.ask(s, (x - s.x) * s.rx + (z - s.z) * s.rz, (x - s.x) * s.tx + (z - s.z) * s.tz)) return null; const e = cd0 - s.hw; return v.dry ? { d: v.fly > 1.5 ? e - v.fly : 99, between: false } : { d: Math.max(v.gap - e, e - v.gap - v.width), between: e < v.gap + v.width / 2 }; };
  const roadClear = (x: number, z: number, r: number, margin = 3) => {
    if (onWall(x, z, r)) return false;
    const cx = Math.floor(x / cell), cz = Math.floor(z / cell); const reach = Math.ceil((r + margin + 40) / cell) + 1;
    for (let i = -reach; i <= reach; i++) for (let j = -reach; j <= reach; j++) {
      const arr = allGrid.get(key(cx + i, cz + j)); if (!arr) continue;
      for (const q of arr) if (Math.hypot(q.x - x, q.z - z) - q.hw - 1 < r + margin) return false;
    }
    return true;
  };
  const distToTrack = (x: number, z: number) => { const { d, s } = nearest(x, z); return d - s.hw; };

  // regional level: Gaussian-weighted ground-road height on a 64 m grid (excludes elevated bridge decks so valleys stay low)
  const b = td.bounds; const RM = 3400, G = 64;
  const gx0 = b.minX - RM, gz0 = b.minZ - RM;
  const gnx = Math.ceil((b.maxX - b.minX + 2 * RM) / G) + 2, gnz = Math.ceil((b.maxZ - b.minZ + 2 * RM) / G) + 2;
  const reg = new Float32Array(gnx * gnz), regHigh = new Float32Array(canyon ? gnx * gnz : 0); const sig2 = 2 * 240 * 240, cut2 = 720 * 720;
  const regS: Sample[] = []; for (const p of td.paths) for (let i = 0; i < p.samples.length; i += 10) if (!p.samples[i].bridge) regS.push(p.samples[i]);
  for (let j = 0; j < gnz; j++) for (let i = 0; i < gnx; i++) {
    const x = gx0 + i * G, z = gz0 + j * G; let sw = 0.02, sy = 0.02 * avgY, sh = 0.02 * 58;
    for (const s of regS) { const dx = s.x - x, dz = s.z - z; const d2 = dx * dx + dz * dz; if (d2 > cut2) continue; const w = Math.exp(-d2 / sig2); sw += w; sy += w * s.y; if (canyon) sh += w * canyon.highOf(s); }
    reg[j * gnx + i] = sy / sw; if (canyon) regHigh[j * gnx + i] = sh / sw;
  }
  const regAt = (x: number, z: number, reg_ = reg) => {
    const fx = Math.max(0, Math.min(gnx - 1.001, (x - gx0) / G)), fz = Math.max(0, Math.min(gnz - 1.001, (z - gz0) / G));
    const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * gnx + i;
    return (reg_[k] * (1 - u) + reg_[k + 1] * u) * (1 - v) + (reg_[k + gnx] * (1 - u) + reg_[k + gnx + 1] * u) * v;
  };

  const T = theme.terrain; const id = theme.id;
  const isDesert = id === 'desert' || id === 'mesa';
  const splat = { g: 0, b: 0, c: 0 };
  // Session 20: depth of the ground below the road edge, smoothed along the track – 3.1 m embankment under built decks, 1.25 m under
  // natural ground passages (the track runs ON the terrain there), 1.6 m lake bed, and deep under the station decks of Oovo IV
  // (the decks stand on piers above the moon surface; zero-G tubes hang highest).
  const emb = new Map<Sample, number>();
  for (const p of td.paths) {
    const n = p.samples.length, W = T === 'prison' ? 30 : 12;
    // 2026-11-22: on a grade the ground beside the road is as high as the road was one mesh cell uphill – the depth grows with the grade
    // and the cell size (a 19 % descent on 13.75 m cells put the ground 1.5 m above the low road edge)
    const grade = (i: number) => { const a = p.samples[p.closed ? (i - 4 + n) % n : Math.max(0, i - 4)], b = p.samples[p.closed ? (i + 4) % n : Math.min(n - 1, i + 4)]; return Math.abs(b.y + b.ramp - a.y - a.ramp) / Math.max(1, Math.hypot(b.x - a.x, b.z - a.z)); };
    const raw = p.samples.map((q, i) => q.lake ? 1.6 : Math.max(q.surf > 0 && !(T === 'prison' && SURFACES[q.surf].id === 'deck') ? 1.25 : T === 'prison' ? (q.zeroG ? 46 : 28) : 3.1, 1.25 + meshCell * 1.1 * grade(i)));
    const pre = new Float64Array(n + 1); for (let i = 0; i < n; i++) pre[i + 1] = pre[i] + raw[i];
    for (let i = 0; i < n; i += 4) {
      let sum = 0, cnt = 0;
      if (p.closed) { for (let k = -W; k <= W; k += 2) { sum += raw[((i + k) % n + n) % n]; cnt++; } } else { const a = Math.max(0, i - W), b = Math.min(n - 1, i + W); sum = pre[b + 1] - pre[a]; cnt = b - a + 1; }
      emb.set(p.samples[i], sum / cnt);
    }
  }

  const bare = eroded; // the open land without its ranges
  /** High mountains start right behind the band of rock at the road (`Alps`): what they add to it `u` metres further back. Summits stand `width` apart,
   *  ribs run down from them, and the slope is that of snow that just holds, not that of a wall. */
  const alps = canyon?.alps, mountain = (x: number, z: number, u: number) => {
    if (!alps || u <= 0) return 0; const { peak, spur, width, run } = alps, wx = x + (fbm(x * 0.0019 + 5.1, z * 0.0019, 3) - 0.5) * 190, wz = z + (fbm(x * 0.0019 - 3.3, z * 0.0019 + 8.7, 3) - 0.5) * 190;
    const top = Math.pow(ridged(wx / width - 2.2, wz / width + 0.7, 4), 1.35), rib = ridged(wx * 3.1 / width + 3.7, wz * 3.1 / width - 1.2, 4), k = u / (u + run);
    return k * (14 + peak * top + spur * (rib - 0.32)) + Math.min(u, 260) * 0.2;
  };
  /** what the rain has left of a plateau of limestone: towers with steep sides, thirty to seventy metres high, close together here and far apart there */
  const tower = (x: number, z: number) => sstep(0.5, 0.64, vnoise(x / 92 + 3.3, z / 92 - 7.1) * 0.7 + vnoise(x / 37 - 2.4, z / 37 + 5.8) * 0.3) * (30 + 42 * vnoise(x / 230 + 9.2, z / 230 + 1.4));
  /** the badlands of Malastare: sharp ridges between washed-out gullies, higher the further back. `u` = metres behind the wall */
  const mounds = (x: number, z: number, u: number) => { if (u <= 0) return 0; const a = 1 - Math.abs(2 * valueNoise(x / 83 + 5.3, z / 83 - 2.7) - 1), b = 1 - Math.abs(2 * valueNoise(x / 29 - 1.9, z / 29 + 8.1) - 1); return sstep(4, 90, u) * (15 * a * a + 5.5 * b * b * a) + 13 * sstep(120, 420, u) * a; };
  /** the lava field of Mustafar: cones of cinders with a crater, here and there in rows along a crack */
  const cones = (x: number, z: number, u: number) => {
    if (u <= 12) return 0; let y = 0; const C = 310, cx = Math.floor(x / C), cz = Math.floor(z / C), h = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const k = (cx + i) * 37.3 + (cz + j) * 91.7; if (h(k) > 0.46) continue; const R = 62 + 78 * h(k + 1.3), px = (cx + i + 0.24 + 0.52 * h(k + 2.1)) * C, pz = (cz + j + 0.24 + 0.52 * h(k + 3.7)) * C, d = Math.hypot(x - px, z - pz) / R; if (d >= 1) continue;
      const rim = 0.17, H = R * 0.56, q = d < rim ? (1 - rim) ** 1.2 - (rim - d) * 1.5 : (1 - d) ** 1.2; y = Math.max(y, H * q * (0.93 + 0.14 * valueNoise(x / 13, z / 13))); }
    return y * sstep(12, 80, u);
  };
  /** the ice cap of Ilum (`glacial`): its rim is broken into blocks, pressure has pushed up ridges, and far out dark peaks stand in it. `u` = metres behind the wall */
  const cap = (x: number, z: number, u: number) => {
    const rim = 1 - sstep(10, 95, u), block = sstep(0.5, 0.57, vnoise(x / 15 + 4.4, z / 15 - 1.9) * 0.68 + vnoise(x / 6.3 - 8.1, z / 6.3 + 2.2) * 0.32) * (4 + 7 * vnoise(x / 41 - 3.7, z / 41 + 6.6)) * rim;
    const press = Math.pow(ridged(x / 210 + 1.9, z / 210 - 4.2, 3), 2.2) * 11 * sstep(20, 120, u), peak = Math.pow(sstep(0.5, 0.9, ridged(x / 1150 - 2.7, z / 1150 + 5.3, 5)), 1.25) * 250 * sstep(90, 620, u);
    return block + press + peak + Math.min(u, 420) * 0.045;
  };
  const evalWithSample = (x: number, z: number, s: Sample, d: number, writeSplat: boolean) => {
    if (writeSplat) { splat.g = 0; splat.b = 0; splat.c = 0; }
    const latS = (x - s.x) * s.rx + (z - s.z) * s.rz, eb = emb.get(s) ?? 3.1;
    // natural passages: the ground follows the cambered road surface right up to its edges; built decks: classic embankment below the low edge
    const roadLow = s.surf > 0 && !s.lake ? s.y - Math.max(-s.hw, Math.min(s.hw, latS)) * s.bank - eb : s.y - eb - Math.abs(s.bank) * s.hw;
    if (T === 'ocean') {
      // Sculpted volcanic atolls: sandy shoals + rugged coastal islets + dramatic distant sea stacks
      const isleN = fbm(x * 0.0036, z * 0.0036, 5);
      const shoal = sstep(0.5, 0.72, isleN) * 34;
      const stack = bare ? 0 : Math.pow(sstep(0.66, 0.84, ridged(x * 0.0028 + 2.1, z * 0.0028, 4)), 1.4) * 58;
      const far = avgY - 31 + shoal + stack;
      const bs = s.hw + 8;
      let h = roadLow + (far - roadLow) * sstep(bs, bs + 115, d);
      if (s.gap && !s.drop && d < s.hw + 40) h = Math.min(h, s.y - 55 + sstep(s.hw, s.hw + 40, d) * 40);
      if (s.lake) h = Math.min(h, (s.lakeY ?? s.y) - 3 + sstep(0, 60, d - s.hw - (latS >= 0 ? s.lakeR ?? 0 : s.lakeL ?? 0)) * 3); // open water: the sea itself is the road
      if (writeSplat) {
        splat.g = Math.max(1 - sstep(6, 26, d - s.hw), sstep(0.56, 0.72, isleN) * 0.45);
        splat.c = sstep(avgY - 12, avgY + 14, h) * 0.8;
      }
      return h;
    }
    const e = d - s.hw;
    const [amp, R0, R1, A] = PARAMS[T] ?? PARAMS.canyon;
    const n1 = fbm(x * 0.0021, z * 0.0021, 5), n2 = fbm(x * 0.0088 + 7.1, z * 0.0088 - 3.3, 3);
    const n3 = vnoise(x * 0.028, z * 0.028) - 0.5;
    const rg = regAt(x, z);
    // The desert: a plateau at its own height, and the canyon of this stretch cut into it (canyon.ts)
    if (canyon && canyon.ask(s, latS, (x - s.x) * s.tx + (z - s.z) * s.tz)) {
      const F = canyon.F, D = canyon.D, lakeOut = s.lake ? (latS >= 0 ? s.lakeR : s.lakeL) ?? 0 : 0, plate = !!s.lake && SURFACES[s.surf].id === 'plateau', out = e - lakeOut, near = sstep(5, 42, out);
      let fl = roadLow + Math.min(3.4, Math.max(0, out - 5) * 0.075) + ((n2 - 0.5) * 3.4 + n3 * 1.1) * near;
      // floor of a wide canyon: drifts of sand, a dry watercourse
      const dune = F > 44 ? sstep(0.42, 0.62, n1) * sstep(18, 60, out) * sstep(4, 34, F - e) : 0, dw = dune > 0 ? duneWave(x * 0.0085 + z * 0.0032 + n2 * 1.45) : 0, wadi = F > 20 ? (1 - sstep(0, 0.045, Math.abs(fbm(x * 0.0052 + 4.3, z * 0.0052 - 1.9, 3) - 0.5))) * near * (1 - dune) : 0;
      fl += (dw - 0.25) * 7.5 * dune - wadi * 2.6;
      // In the mountains and in the forest people live beside the road, and half of their houses stood behind a wave of the ground four metres high: the
      // tracks looked empty (user, issue #48). What a driver looks across from his seat stays below that line, a wave is only hinted at there
      if (alps || canyon.karst || canyon.glacial || canyon.land) { const line = s.y + s.ramp - Math.max(-s.hw, Math.min(s.hw, latS)) * s.bank + 0.6 + Math.max(0, out - 20) * 0.11, over = fl - line; if (over > 0) fl = line + over * 0.16; }
      const a0 = lakeOut + (plate ? 1 : 6) + 10 * n2, gone = D > 0.5 ? sstep(a0, a0 + 12 + 14 * n1, e) : 0; fl -= gone * (D + n2 * 8);
      if (canyon.land && s.tun === 3) fl -= 1.5; // (under the floor of a cave nobody sees the land, but the coarse mesh of the low settings came up through it where a side arm of the cave returns)
      const heap = (5 + 12 * n2) * Math.min(1, Math.max(0, F - 9) / 24), fan = heap > 0.4 ? sstep(Math.max(6, F - heap * 1.9), F + 5, e) : 0; // (rubble never reaches the road)
      fl += heap * Math.pow(fan, 1.4);
      const river = canyon.river, wet = !!river && river.ask(s, latS, (x - s.x) * s.tx + (z - s.z) * s.tz); if (wet) fl = river!.dig(e, fl, n2);
      const hard = latS >= 0 ? (s.hR > 0 && !s.rockR ? s.hR : 0) : s.hL > 0 && !s.rockL ? s.hL : 0, k = sstep(F + wallGap, F + wallGap + WALL_RISE, e);
      const top = Math.max(rg + regAt(x, z, regHigh) + (fbm(x * 0.0019 + 9.3, z * 0.0019 + 2.1, 3) - 0.5) * 30 + (alps ? (n2 - 0.5) * 7 + mountain(x, z, e - F - wallGap) : canyon.karst ? (n2 - 0.5) * 8 + tower(x, z) : canyon.glacial ? (n2 - 0.5) * 5 + cap(x, z, e - F - wallGap) : canyon.land === 'badland' ? (terrace(n2, 4) - 0.5) * 11 + mounds(x, z, e - F - wallGap) : canyon.land === 'basalt' ? (n2 - 0.5) * 7 + cones(x, z, e - F - wallGap) : (terrace(n2, 3) - 0.5) * 9), hard ? s.y + Math.min(hard, 24) * (1 - sstep(F + 40, F + 140, e)) : -1e9);
      let h = fl + Math.max(0, top - fl) * k;
      if (writeSplat) {
        splat.g = Math.max((1 - sstep(1.5, 13 + 14 * n2, e)) * 0.88, sstep(0.52, 0.76, n2) * 0.72, wadi * 0.8, fan * (1 - k) * 0.75);
        splat.b = F > 90 ? sstep(0.52, 0.38, n1) * near * (1 - dune) * (1 - gone) * (1 - fan) : 0;
        splat.c = Math.min(1, sstep(0.55, 0.9, dw) * dune);
        if (wet && river!.wets(e, 4)) { splat.g = 1; splat.b = splat.c = 0; } // (gravel under the water and along it)
        else if (wet && river!.dry && river!.fly > 1.5) { const g = sstep(1.5, 9, e) * (1 - sstep(river!.fly, river!.fly + 9, e)); splat.b = Math.max(splat.b, g * (0.3 + 0.6 * sstep(0.35, 0.62, n2))); splat.g *= 1 - 0.7 * g; } // (moss on a glade, bare earth where the pods come through)
      }
      if (s.gap && !s.drop && d < s.hw + 40) h = Math.min(h, s.y - 55 + sstep(s.hw, s.hw + 40, d) * 40);
      if (s.lake) {
        const yL = s.lakeY ?? s.y;
        if (plate) { if (e < lakeOut) h = yL - 0.8; } else { const bank = yL + 1.1 + (vnoise(x * 0.05, z * 0.05) - 0.3) * 1.6; h = e < lakeOut + 5 ? yL - 1.6 + (bank - (yL - 1.6)) * sstep(lakeOut - 6, lakeOut + 5, e) : h + (Math.max(h, bank) - h) * (1 - sstep(lakeOut + 5, lakeOut + 60, e)); }
        if (writeSplat) { const shore = sstep(lakeOut - 2, lakeOut + 38, e + 12 * (n2 - 0.5)); splat.g = Math.max(splat.g, 1 - shore); splat.b *= shore; }
      }
      return h;
    }
    let open = rg - 7 + (n1 - 0.5) * amp + (n2 - 0.5) * amp * 0.3 + n3 * 1.1;

    // Biome-specific midground landform relief (stays clear of immediate road edge via eFade)
    const eFade = sstep(16, 75, e);
    let crest = 0, wadiGravel = 0;
    if (isDesert) {
      // Sculpted barchan/transverse dune belts + winding gravelly dry wadi washes
      const duneMask = sstep(0.46, 0.68, n1) * eFade;
      const dw = duneWave(x * 0.0085 + z * 0.0032 + n2 * 1.45);
      open += (dw - 0.35) * 8.5 * duneMask;
      crest = sstep(0.58, 0.92, dw) * duneMask;
      const wadi = (1 - sstep(0.0, 0.036, Math.abs(fbm(x * 0.0026 + 4.3, z * 0.0026 - 1.9, 4) - 0.5))) * eFade * (1 - duneMask);
      open -= wadi * 3.8; wadiGravel = wadi * 0.82;
    } else if (T === 'mountains') {
      // Glacial drumlins, moraine ridges & crisp fluted snowdrifts
      const ridge = ridged(x * 0.0048 + 1.2, z * 0.0048, 4);
      open += (ridge - 0.45) * 9.5 * eFade;
      crest = sstep(0.58, 0.85, ridge) * eFade;
      wadiGravel = sstep(0.68, 0.82, ridge) * 0.55 * eFade;
    } else if (T === 'jungle') {
      // Meandering river/swamp channels + lush terraced hummocks
      const chan = (1 - sstep(0.0, 0.042, Math.abs(fbm(x * 0.0024 - 2.7, z * 0.0024 + 5.1, 4) - 0.5))) * eFade;
      const mound = sstep(0.55, 0.78, n1) * (n2 * 6.5) * eFade;
      open += mound - chan * 5.2;
      crest = sstep(0.56, 0.8, n1) * 0.7 * eFade;
      wadiGravel = chan * 0.65;
    } else if (T === 'prison') {
      // Lunar surface: gently rolling regolith plains pocked with craters (kept clear of the track), ejecta gravel on the rims
      const cr = eFade ? (craters(x,z,246,3.1) + craters(x,z,86,17.9))*eFade : 0;
      open += cr; crest = sstep(0.33, 3.15, cr); wadiGravel = sstep(0.4, 3.3, Math.abs(cr))*0.68;
    } else if (T === 'lava') {
      // Collapsed glowing volcanic rift channels & jagged aa-lava pressure ridges
      const rift = sstep(0.44, 0.72, fbm(x * 0.0035 + 3, z * 0.0035, 4));
      const pRidge = Math.pow(ridged(x * 0.0065, z * 0.0065, 3), 1.5) * (1 - rift) * eFade;
      open += pRidge * 7.5 - rift * 23;
      crest = sstep(0.45, 0.8, pRidge) * 0.85;
    }

    // Flattened lowland basins: salt flats (desert), frozen lakes (ice), mossy/methane swamps (jungle/malastare), cooled lava crusts (lava)
    const bas = T === 'lava'
      ? sstep(0.36, 0.27, n1) * sstep(34, 85, e) * 0.85
      : sstep(0.34, 0.28, n1) * sstep(30, 75, e);
    if (bas > 0) open += (rg - 7 - amp * 0.17 - open) * bas * 0.86;

    open = Math.min(open, roadLow + Math.max(0, e - 8) * 0.125); // preserve clean racing sightlines
    open = Math.max(open, roadLow - Math.max(0, e) * 0.72);      // sculpted road embankment shoulder

    // Distant mountain ranges (multi-tiered mesas, alpine horns, karst towers, volcanic cordilleras)
    const fr = bare ? 0 : sstep(R0, R1, e); // (they grow in terrainErosion.ts now, this is the shape of before)
    if (fr > 0) {
      const nx = x * 0.0011, nz = z * 0.0011;
      let shape: number;
      if (T === 'canyon') {
        const rd = ridged(nx + 1.7, nz - 2.2, 5);
        shape = terrace(rd, id === 'mesa' ? 5 : 4) * 0.88 + n2 * 0.08;
      } else if (T === 'jungle') {
        shape = fbm(nx * 1.55, nz * 1.55, 5) * 0.85 + Math.pow(ridged(nx * 2.1, nz * 2.1, 4), 1.6) * 0.42;
      } else {
        shape = Math.pow(ridged(nx + 0.3, nz + 0.9, 6), 1.22);
      }
      open += fr * shape * A;
      crest = Math.max(crest, fr * sstep(0.45, 0.82, shape));
    }

    let h = open;
    // Stratified massif behind cliff walls (per side, tapered at gorge entrances)
    const lat = (x - s.x) * s.rx + (z - s.z) * s.rz;
    // (2026-11-23: a rock border – `rockL` / `rockR` – is a row of free-standing rocks on open ground: no massif behind it)
    const H = (lat >= 0 ? s.rockR : s.rockL) ? 0 : lat >= 0 ? s.hR : s.hL;
    let talus = 0;
    if (H > 0 && !s.gap && s.tun !== 3) { // (caves flag their rock barrier with hL/hR = 2 – no massif there)
      // `dm`: the massif stands 1.5 mesh cells behind the wall sheet (a terrain triangle spans up to 1.42 cells: none reaches across the
      // sheet or over the road edge any more – before, slanted terrain faces stood in front of the wall and on the edge of the road)
      const rim = s.y + H, foot = s.hw + 0.6 + H * 0.6, dm = Math.max(s.hw, d - meshCell * 1.5);
      const rimTerrace = id === 'mesa' || id === 'desert' ? (terrace(n2, 3) - 0.5) * 12 : (n2 - 0.5) * 11;
      const ch = dm < foot
        ? roadLow + (rim - 3 - roadLow) * Math.pow(wallFrac(Math.max(0, dm - s.hw) / Math.max(0.5, H / 25)), 1.48)
        : rim + rimTerrace - sstep(foot, foot + 175 + H * 3.1, dm) * Math.max(0, rim - open);
      talus = sstep(0, 2.4, ch - open) * (1 - sstep(foot, foot + 45, dm));
      h = Math.max(h, ch);
    }
    if (writeSplat) {
      // Let fans of grit recede unevenly instead of tracing the road outline.
      const shoulder = (1 - sstep(1.5, 13 + 14 * n2, e)) * 0.88;
      const patch = sstep(0.55, 0.79, n2) * 0.72 * (1 - fr);
      splat.g = Math.max(shoulder, patch, wadiGravel, talus * 0.55);
      splat.b = bas * (1 - fr) * (1 - sstep(0, 2.4, h - open));
      splat.c = Math.min(1, crest);
    }
    if (s.gap && !s.drop && d < s.hw + 40) h = Math.min(h, s.y - 55 + sstep(s.hw, s.hw + 40, d) * 40); // (the gap behind the edge of an Abwurf is no chasm: the road goes on at its foot)
    if (T === 'lava' && d < s.hw + LAVA_TRENCH[1] && !s.lake) h = Math.min(h, roadLow - sstep(s.hw + LAVA_TRENCH[0], s.hw + LAVA_TRENCH[1], d) * LAVA_TRENCH[2]);
    // Session 20: level basins. Lakes / frozen lakes: a bed 1.6 m below the surface out to the shoreline (`lakeL` / `lakeR` beyond the
    // road edge), a bank that always rises above the liquid, then back to the natural ground. Plateaus: flat top, then the mesa edge drops.
    if (s.lake) {
      const yL = s.lakeY ?? s.y, ext = latS >= 0 ? s.lakeR ?? 0 : s.lakeL ?? 0;
      if (SURFACES[s.surf].id === 'plateau') h = e < ext ? yL - 0.8 : Math.min(h, yL - 0.8 - 15 * sstep(ext, ext + 20, e));
      else {
        const bank = yL + 1.1 + (vnoise(x * 0.05, z * 0.05) - 0.3) * 1.6;
        h = e < ext + 5 ? yL - 1.6 + (bank - (yL - 1.6)) * sstep(ext - 6, ext + 5, e) : h + (Math.max(h, bank) - h) * (1 - sstep(ext + 5, ext + 60, e));
      }
      if (writeSplat) {
        const shore = sstep(ext - 2, ext + 38, e + 12 * (n2 - 0.5));
        splat.g = Math.max(splat.g, 1 - shore);
        splat.b *= shore;
      }
    }
    return h;
  };

  // Two stretches of road near one point (a fork, a reunion, a hairpin): each stretch only knows its own road and its own canyon wall.
  // Judged from the nearest sample alone, the massif of one road stood on the edge of the other and the ground jumped where the nearest
  // sample changed sides. Now both stretches vote and the LOWER ground wins; a stretch whose road edge is further away than the other's
  // is handicapped by SLOPE metres per metre beyond R_IN, so far from a road its vote fades out without a step. (2026-11-22)
  const R_IN = 6, SLOPE = 1.6;
  let wS: Sample, wEdge = 0, wK = 0; // the winning stretch of the last `evalMulti`: its sample and handicap – and the nearest road edge
  const evalVote = (x: number, z: number, writeSplat: boolean) => {
    near2(x, z);
    wK = 0;
    if (!c0) { const n = nearest(x, z); wS = n.s; wEdge = n.d - n.s.hw; return evalWithSample(x, z, n.s, n.d, writeSplat); }
    const s0 = c0, d0 = cd0, e0 = d0 - s0.hw; wS = s0; wEdge = e0;
    if (!c1) return evalWithSample(x, z, s0, d0, writeSplat);
    const s1: Sample = c1, d1 = cd1, e1 = d1 - s1.hw, em = Math.min(e0, e1); wEdge = em;
    const k0 = SLOPE * (Math.max(0, e0 - R_IN) - Math.max(0, em - R_IN)), k1 = SLOPE * (Math.max(0, e1 - R_IN) - Math.max(0, em - R_IN));
    if (k1 > 90) return evalWithSample(x, z, s0, d0, writeSplat); // the other road is too far away to matter
    const h1 = evalWithSample(x, z, s1, d1, writeSplat) + k1, g = splat.g, b = splat.b, c = splat.c;
    const h0 = k0 > 90 ? 1e9 : evalWithSample(x, z, s0, d0, writeSplat) + k0;
    // A fork still takes the lower height, but a close vote should not flip
    // every material from one side to the other at a single mesh vertex.
    if (writeSplat) {
      const t = sstep(-3, 3, h0 - h1);
      splat.g += (g - splat.g) * t;
      splat.b += (b - splat.b) * t;
      splat.c += (c - splat.c) * t;
    }
    if (h1 < h0) { wS = s1; wK = k1; return h1; }
    wK = k0; return h0;
  };
  // 2026-11-23 – a bridge deck is a ceiling for the ground. Bridge samples take no part in shaping it (the ground belongs to the road
  // that passes below), so near a bridge it is judged from the samples before and behind the bridge alone – and whatever stands beside
  // THEIR road (the massif behind a canyon wall, the hill behind a rock kerb) wrapped around the end of that stretch onto the deck: on the
  // Methan-Derby a rock massif stood across the right half of both bridges, up to 18 m high. Under the deck and for 2 m + 1.5 mesh cells
  // beside it (a terrain triangle spans up to 1.42 cells) the ground now stays 1.5 m below the low edge of the deck; further out the
  // ceiling rises by 1.2 m per metre.
  const bridgeBins = new Map<number, Sample[]>();
  for (const p of td.paths) for (const q of p.samples) {
    if (!q.bridge || q.gap) continue;
    const cx = Math.floor(q.x / cell), cz = Math.floor(q.z / cell);
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const k = key(cx + i, cz + j); let a = bridgeBins.get(k); if (!a) { a = []; bridgeBins.set(k, a); } a.push(q); }
  }
  const BRIDGE_CLEAR = 1.5, bridgeSide = 2 + meshCell * 1.5;
  const underBridges = (x: number, z: number, h: number) => Math.min(h, ceil(x, z));
  // (2026-12-30) In the mountains of Ando Prime nothing stands in front of that plane: a ruled ramp of fifty degrees filled half the view from the raised way.
  // There the land falls back behind it in gullies and comes forward in spurs. Never above the plane, the room beside the deck stays as it was.
  // Further out the plane bends upwards until it limits nothing any more (`OPEN`). It used to end at 80 m from one point to the next: a wall of rock stood
  // 0 m high on one side of that line and 193 m on the other, cut off as with a knife (Frostspalt-Ring, raised way at 88 %).
  const OPEN = 34, high = !!canyon?.alps, spurs = (x: number, z: number) => 0.3 + 0.9 * sstep(0.24, 0.76, 0.56 * valueNoise(x / 47 + 3.1, z / 47 - 8.7) + 0.29 * valueNoise(x / 19 - 5.3, z / 19 + 2.9) + 0.15 * valueNoise(x / 8.3 + 1.7, z / 8.3));
  // The walls of a canyon ask this for each of their ten million corners, and each time every piece of deck within 80 m was measured: 64 of the 141 seconds
  // the Boonta-Kessel took to build its walls (2026-12-30). A square of `FELD` metres now keeps the pieces that can be the lowest anywhere in it. A piece
  // is left out only if another one is lower at every point of the square: the answer is the same to the last digit (`ceilSlow` for the test).
  const FELD = cell / Math.max(1, Math.round(cell / 6)) /* (a whole number of squares in a bin: a point asks the same bin as before) */, HALF = FELD * Math.SQRT1_2 + 1e-6, felder = new Map<number, Sample[] | null>(), LEAST = high ? 0.3 : 1.2;
  const lowest = (cx: number, cz: number): Sample[] | null => {
    const x = (cx + 0.5) * FELD, z = (cz + 0.5) * FELD, near = bridgeBins.get(key(Math.floor(x / cell), Math.floor(z / cell))); if (!near) return null;
    const all = near.map(q => { const e = Math.hypot(q.x - x, q.z - z) - q.hw; return { q, e, out: Math.max(0, e - bridgeSide), base: q.y + q.ramp - Math.abs(q.bank) * q.hw }; }).filter(p => p.e - HALF <= 80); if (!all.length) return null;
    let best: (typeof all)[number] | undefined; for (const p of all) if (p.e + HALF <= 80 && (!best || p.base + p.out * LEAST < best.base + best.out * LEAST)) best = p;
    return all.filter(p => { if (!best || p === best) return true; const d = p.out - best.out - 2 * HALF; return !(d >= 0 && p.base - best.base + LEAST * d > 0); }).map(p => p.q);
  };
  const ceil = (x: number, z: number, most = 0) => {
    if (!bridgeBins.size) return Infinity; const cx = Math.floor(x / FELD), cz = Math.floor(z / FELD), k = cx * 1048576 + cz; let list = felder.get(k); if (list === undefined) felder.set(k, list = lowest(cx, cz));
    return list ? under(list, x, z, most) : Infinity;
  };
  const ceilSlow = (x: number, z: number, most = 0) => { const arr = bridgeBins.get(key(Math.floor(x / cell), Math.floor(z / cell))); return arr ? under(arr, x, z, most) : Infinity; };
  const under = (arr: Sample[], x: number, z: number, most: number) => {
    let low = Infinity; const climb = high ? spurs(x, z) : 1.2;
    for (const q of arr) {
      const e = Math.hypot(q.x - x, q.z - z) - q.hw; if (e > 80) continue;
      const out = Math.max(0, e - bridgeSide), c = q.y + q.ramp - Math.abs(q.bank) * q.hw - BRIDGE_CLEAR + out * climb + (high && out > OPEN ? 0.16 * (out - OPEN) ** 2 : 0) + (most ? Math.min(most, out * 0.6) : 0); // (every deck asks for itself: where two cross the lower one alone would let rock through the upper)
      if (c < low) low = c;
    }
    return low;
  };
  const evalMulti = (x: number, z: number, writeSplat: boolean) => underBridges(x, z, evalVote(x, z, writeSplat));
  // ---- Erosion (2026-12-26, terrainErosion.ts): worked out once per track on the finished land and added as a difference.
  let ero: ErosionMap | null = null;
  const halls = hallLand(td), heightAt = (x: number, z: number) => { const raw = evalMulti(x, z, true), h = halls ? halls(x, z, raw) : raw; if (!ero) return h; moisten(ero, x, z); return h + ero.at(x, z); };
  /** what water and silt do to the ground: gravel in the channels, fine sand on the fans */
  const moisten = (e: ErosionMap, x: number, z: number) => {
    const water = e.read(e.flow, x, z), silt = e.read(e.silt, x, z);
    if (water > 0.02) {
      if (T === 'jungle' || T === 'lava') splat.b = Math.max(splat.b, sstep(0.5, 0.86, water) * (T === 'lava' ? 0.95 : 0.8)); // mud in the valleys, on Mustafar the lava runs there
      splat.g = Math.max(splat.g, sstep(0.22, 0.7, water) * 0.85 * (1 - splat.b));
    }
    if (silt > 0.02) { splat.g *= 1 - silt * 0.5; splat.c = Math.max(splat.c, silt * 0.7); }
  };
  const sampleCover = (x: number, z: number, out: { y: number; edge: number; gx: number; gz: number }) => {
    const yM = evalMulti(x, z, false), s = wS, y0 = yM - wK; // (slope: taken on the winning stretch alone, without its handicap)
    out.edge = wEdge;
    out.y = yM;
    const eps = 1.25;
    const dX = Math.hypot(s.x - (x + eps), s.z - z), dZ = Math.hypot(s.x - x, s.z - (z + eps));
    out.gx = (evalWithSample(x + eps, z, s, dX, false) - y0) / eps;
    out.gz = (evalWithSample(x, z + eps, s, dZ, false) - y0) / eps;
    if (ero) { const e0 = ero.at(x, z); out.y += e0; out.gx += (ero.at(x + eps, z) - e0) / eps; out.gz += (ero.at(x, z + eps) - e0) / eps; }
  };
  if (eroded) ero = erosionOf(td, theme, evalMulti, splat, canyon ? s => canyon.reach(s) + wallGap + WALL_RISE + 14 : undefined);
  const farAt = (x: number, z: number) => {
    const e = ero as Eroded | null; if (!e) return null; const i = Math.round((x - e.x0) / e.cell), j = Math.round((z - e.z0) / e.cell); if (i < 2 || j < 2 || i > e.nx - 3 || j > e.nz - 3 || e.free[j * e.nx + i] < 0.999) return null;
    const k = ((j >> 1) + 1) * e.mx + (i >> 1) + 1; splat.g = e.ground[k * 3] / 255; splat.b = e.ground[k * 3 + 1] / 255; splat.c = e.ground[k * 3 + 2] / 255; moisten(e, x, z); return e.high(x, z);
  };
  return { heightAt, sampleCover, nearest, roadClear, edgeDist, distToTrack, avgY, splat, erosion: ero, farAt, canyon, riverAt, ceil, ceilSlow };
}

/** How far beyond the track the land is eroded, metres, and how wide its difference fades out towards that border. */
const ERODED = 2600, ERODED_RIM = 240;
/** The last tracks only: the checks build every one of them, the game one after the other. */
/** `ground`: gravel, basin and crest of every second point (row length `mx`, one point of margin) */
type Eroded = ErosionMap & { ground: Uint8Array; mx: number };
const eroMemo = new Map<string, Eroded>();
const eroId = (td: TrackData, theme: ThemeDef) => (td.def?.id ? `${td.def.id}|${theme.id}|${td.N}` : '');
const eroKey = (td: TrackData, theme: ThemeDef) => `land|${eroId(td, theme)}|${textureFingerprint(JSON.stringify([EROSION_REV, EROSION_N, ERODED, EROSION[theme.id], PARAMS[theme.terrain], td.def, Object.values(td.bounds), ...(theme.id === 'desert' || theme.id === 'mesa' ? [CANYON_REV] : [])]))}`;
/** Before `makeTerrainField`: fetches the land of this track if the browser has kept it (it takes two or three seconds to work out). */
export async function recallLand(td: TrackData, theme: ThemeDef): Promise<boolean> {
  const id = eroId(td, theme); if (!id) return false; if (eroMemo.has(id)) return true;
  const raw = await readBytes(eroKey(td, theme)), got = raw && unpackErosion(raw); if (!got) return false; const mx = Math.ceil(got.map.nx / 2) + 3; if (got.extra.length !== mx * (Math.ceil(got.map.nz / 2) + 3) * 3) return false;
  eroMemo.set(id, { ...got.map, ground: got.extra, mx }); return true;
}
/** Afterwards: keeps it for the next start. Nothing waits for this. */
export function keepLand(td: TrackData, theme: ThemeDef) { const id = eroId(td, theme), e = eroMemo.get(id); if (e) void texPut([[eroKey(td, theme), packErosion(e, e.ground)]]); }
function erosionOf(td: TrackData, theme: ThemeDef, land: (x: number, z: number, splat: boolean) => number, splat: TerrainField['splat'], wide?: (s: Sample) => number): Eroded {
  const id = eroId(td, theme), old = id ? eroMemo.get(id) : undefined; if (old) return old;
  const b = td.bounds, W = b.maxX - b.minX + 2 * ERODED, D = b.maxZ - b.minZ + 2 * ERODED, cell = Math.max(W, D) / (EROSION_N - 1);
  const nx = Math.ceil(W / cell) + 1, nz = Math.ceil(D / cell) + 1, x0 = b.minX - ERODED, z0 = b.minZ - ERODED, base = new Float32Array(nx * nz), free = new Float32Array(nx * nz).fill(1);
  // Every second point is asked, the ones between are rounded in (Catmull-Rom): the land costs ten microseconds a point.
  const mx = Math.ceil(nx / 2) + 3, mz = Math.ceil(nz / 2) + 3, half = new Float32Array(mx * mz), ground = new Uint8Array(mx * mz * 3);
  for (let j = 0; j < mz; j++) for (let i = 0; i < mx; i++) { const k = j * mx + i; half[k] = land(x0 + (i - 1) * 2 * cell, z0 + (j - 1) * 2 * cell, true); ground[k * 3] = 255 * Math.min(1, splat.g); ground[k * 3 + 1] = 255 * Math.min(1, splat.b); ground[k * 3 + 2] = 255 * Math.min(1, splat.c); }
  const row = new Float32Array(nx * mz), mid = (a: number, p: number, q: number, z: number) => (9 * (p + q) - a - z) / 16;
  for (let j = 0; j < mz; j++) for (let i = 0; i < nx; i++) { const k = j * mx + (i >> 1) + 1; row[j * nx + i] = i & 1 ? mid(half[k - 1], half[k], half[k + 1], half[k + 2]) : half[k]; }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = ((j >> 1) + 1) * nx + i; base[j * nx + i] = j & 1 ? mid(row[k - nx], row[k], row[k + nx], row[k + 2 * nx]) : row[k]; }
  // Nothing changes at the road, behind its walls and under its lakes; from there on the land is set free over 75 m.
  for (const p of td.paths) for (let i = 0; i < p.samples.length; i += 4) {
    const s = p.samples[i], keep = s.hw + 12 + 1.6 * cell /* the reach of the spline */ + Math.max(s.hL, s.hR) * 0.95 + (s.lake ? Math.max(s.lakeL ?? 0, s.lakeR ?? 0) + 25 : 0) + (s.gap ? 45 : 0) + (wide?.(s) ?? 0), out = keep + 75, a = Math.floor((s.x - out - x0) / cell), e = Math.ceil((s.x + out - x0) / cell), c = Math.floor((s.z - out - z0) / cell), f = Math.ceil((s.z + out - z0) / cell);
    for (let j = Math.max(0, c); j <= Math.min(nz - 1, f); j++) for (let q = Math.max(0, a); q <= Math.min(nx - 1, e); q++) { const v = sstep(keep, out, Math.hypot(x0 + q * cell - s.x, z0 + j * cell - s.z)); const k = j * nx + q; if (v < free[k]) free[k] = v; }
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const rim = Math.min(i, j, nx - 1 - i, nz - 1 - j) * cell; if (rim < ERODED_RIM) free[j * nx + i] *= sstep(0, ERODED_RIM, rim); }
  // The ranges begin where the far mountains of each kind of land always did (PARAMS): distance to the road on a coarse grid.
  const [, R0, R1] = theme.terrain === 'ocean' ? [0, 260, 900] : PARAMS[theme.terrain] ?? PARAMS.canyon, cs = 4, qx = Math.ceil(nx / cs) + 2, qz = Math.ceil(nz / cs) + 2, away = new Float32Array(qx * qz), road: Sample[] = [];
  for (const p of td.paths) for (let i = 0; i < p.samples.length; i += 24) road.push(p.samples[i]);
  for (let j = 0; j < qz; j++) for (let i = 0; i < qx; i++) { const x = x0 + i * cs * cell, z = z0 + j * cs * cell; let d = 1e12; for (const s of road) { const v = (s.x - x) ** 2 + (s.z - z) ** 2; if (v < d) d = v; } away[j * qx + i] = Math.sqrt(d) - 18; }
  const ranges = new Float32Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = i / cs, b2 = j / cs, p = a | 0, q = b2 | 0, u = a - p, v = b2 - q, k = q * qx + p, x = x0 + i * cell, z = z0 + j * cell; ranges[j * nx + i] = sstep(R0 * 0.8, R1 * 0.72, (away[k] * (1 - u) + away[k + 1] * u) * (1 - v) + (away[k + qx] * (1 - u) + away[k + qx + 1] * u) * v + noiseLayers(x / 620, z / 620, 81, 3) * 330); } // (the foot of the ranges reaches out and draws back)
  const made: Eroded = { ...erode({ base, free, ranges, nx, nz, cell, x0, z0, style: EROSION[theme.id] ?? EROSION.desert }), ground, mx };
  if (id) { eroMemo.set(id, made); if (eroMemo.size > 2) eroMemo.delete(eroMemo.keys().next().value!); }
  return made;
}

/** the square of land round a course, `reach` = setting "Sichtweite" */
export function terrainExtent(td: TrackData, reach: number): Extent { const b = td.bounds, m = 2600 * reach; return { cx: (b.minX + b.maxX) / 2, cz: (b.minZ + b.maxZ) / 2, W: b.maxX - b.minX + m * 2, D: b.maxZ - b.minZ + m * 2 }; }

/** The terrain MESH near the track as a height function (2026-11-23): `buildTerrain` lays its finest leaves on a fixed grid (root
 *  square halved until a leaf is no larger than `terrainLeaf`, 16 cells per leaf, every cell split along the same diagonal). Within
 *  about 100 m of the road every leaf is of the finest kind, so this is exactly the surface that gets drawn there – unlike
 *  `field.heightAt`, which the mesh only meets at its vertices (between them it cuts every corner of the field by up to a metre).
 *  Whatever has to lie ON the drawn ground (the shoulder of a natural road, rocks) asks this function. Corner heights are memoised. */
export function terrainMeshHeight(field: TerrainField, ext: Extent, geoQ: number): (x: number, z: number) => number {
  const S0 = Math.max(ext.W, ext.D), x0 = ext.cx - S0 / 2, z0 = ext.cz - S0 / 2;
  let leaf = S0; while (leaf > terrainLeaf(geoQ)) leaf /= 2;
  const c = leaf / 16, memo = new Map<number, number>();
  const H = (i: number, j: number) => { const k = i * 200003 + j; let v = memo.get(k); if (v === undefined) { v = field.heightAt(x0 + i * c, z0 + j * c); memo.set(k, v); } return v; };
  return (x, z) => {
    const fi = (x - x0) / c, fj = (z - z0) / c, i = Math.floor(fi), j = Math.floor(fj), u = fi - i, v = fj - j;
    const a = H(i, j), b = H(i, j + 1), cc = H(i + 1, j + 1), d = H(i + 1, j); // (triangles a-b-d and b-c-d, as `baseIdx` in buildTerrain, or a-b-c and a-c-d on a rim)
    if (rimCell(a, b, cc, d)) return v >= u ? a + v * (b - a) + u * (cc - b) : a + u * (d - a) + v * (cc - d);
    return u + v <= 1 ? a + u * (d - a) + v * (b - a) : cc + (1 - u) * (b - cc) + (1 - v) * (d - cc);
  };
}

/** 1 − normal.y of a right-angled terrain triangle whose legs of `c` metres along x and z rise by dx and dz. */
const faceSlope = (dx: number, dz: number, c: number) => 1 - c / Math.sqrt(c * c + dx * dx + dz * dz);
/** the steeper of the two faces a-b-c and a-c-d of a cell that is split along its rim (`rimCell`), 0 for every other cell */
const rimSlope = (a: number, b: number, cc: number, d: number, c: number) => (rimCell(a, b, cc, d) ? Math.max(faceSlope(cc - b, b - a, c), faceSlope(d - a, cc - d, c)) : 0);
/** the same for the four cells round a vertex: its height, left, right, down, up, up-left, down-right, up-right, down-left */
const rimSlopes = (y: number, l: number, r: number, d: number, u: number, ul: number, dr: number, ur: number, dl: number, c: number) => Math.max(rimSlope(y, u, ur, r, c), rimSlope(l, ul, u, y, c), rimSlope(d, y, r, dr, c), rimSlope(dl, l, y, d, c));

/** Normal, colour and splat of one vertex of the terrain mesh from the heights around it (cells of `c` metres): the leaves use it and the fine
 *  rings round the camera, so both show the same ground. Writes normal.x, normal.y, normal.z, steepest face, red, green, blue, crest. */
function dresser(field: TerrainField, theme: ThemeDef) {
  const hueAmt = theme.id === 'desert' || theme.id === 'mesa' ? 0.11 : theme.id === 'jungle' || theme.id === 'malastare' ? 0.08 : 0.05;
  return (o: Float64Array, x: number, z: number, c: number, hc: number, hl: number, hr: number, hd: number, hu: number, hA: number, hB: number, crest: number, hC: number, hD: number) => {
    let nx = (hl - hr) / (2 * c), ny = 1, nz = (hd - hu) / (2 * c); const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    // Macro Laplacian curvature AO: concave gullies & cliff feet darken softly, sunlit ridges lift gently
    const lap = (hc - (hl + hr + hd + hu) * 0.25) / Math.max(3, c);
    const open = field.erosion ? Math.max(0.6, Math.min(1.2, 0.5 + field.erosion.read(field.erosion.sky, x, z))) : 1; // valleys see less of the sky than ridges
    const ao = Math.max(0.59, Math.min(1.14, 1 + lap * 0.84)) * open;
    const v = (0.71 + fbm(x * 0.004, z * 0.004, 3) * 0.466) * ao;
    const hue = (fbm(x * 0.0017 + 5, z * 0.0017, 2) - 0.5) * hueAmt * 2;
    // Rock weight (aSplat.w, 2026-11-23): the slope (1 − normal.y) of the STEEPEST of the six faces that meet in this vertex. The
    // material blended rock in by the vertex normal alone – a central difference, flat at the foot and at the rim of a low cliff –
    // so steep faces ran out into sand at such corners: a row of rock teeth along every low cliff. With this value a steep face
    // is rock in all three corners and the change to sand lies on the flat ground beside it. The faces are those of `baseIdx`
    // (a-b-d, b-c-d); the neighbouring leaf computes the same from the same heights, so there is no seam.
    o[0] = nx; o[1] = ny; o[2] = nz; o[4] = v * (1 + hue); o[5] = v; o[6] = v * (1 - hue * 1.2); o[7] = Math.min(1, crest + Math.max(0, lap * 1.4));
    o[3] = Math.max(faceSlope(hr - hc, hu - hc, c), faceSlope(hc - hl, hA - hl, c), faceSlope(hu - hA, hu - hc, c), faceSlope(hB - hd, hc - hd, c), faceSlope(hr - hc, hr - hB, c), faceSlope(hc - hl, hc - hd, c), rimSlopes(hc, hl, hr, hd, hu, hA, hB, hC, hD, c));
  };
}

/** The corners of the finest cells of the terrain mesh, one at a time and exactly as the leaves have them (2026-12-26, plan step 2A, point 3).
 *  Heights are remembered, a corner needs its eight neighbours. */
export function terrainCorners(field: TerrainField, theme: ThemeDef, ext: Extent, geoQ: number, near: NearOptions): Corners {
  const { c, x0, z0 } = finestCell(ext, terrainLeaf(geoQ)), dress = dresser(field, theme), raw = new Map<number, Float32Array>(), feet = new Map<number, readonly [number, number]>(), d = new Float64Array(8), feather = Math.min(0.84, 4.8 / c);
  const key = (i: number, j: number) => i * 200003 + j;
  const at = (i: number, j: number): Float32Array => { const k = key(i, j); let v = raw.get(k); if (!v) { if (raw.size > 90000) raw.clear(); const y = field.heightAt(x0 + i * c, z0 + j * c); raw.set(k, v = Float32Array.of(y, field.splat.g, field.splat.b, field.splat.c)); } return v; };
  const soft = (i: number, j: number, q: 1 | 2) => at(i, j)[q] + feather * (2 * (at(i - 1, j)[q] + at(i + 1, j)[q] + at(i, j - 1)[q] + at(i, j + 1)[q]) + at(i - 1, j - 1)[q] + at(i + 1, j - 1)[q] + at(i - 1, j + 1)[q] + at(i + 1, j + 1)[q] - 12 * at(i, j)[q]) / 16;
  const foot = (i: number, j: number): readonly [number, number] => {
    const k = key(i, j); let f = feet.get(k); if (f) return f;
    const x = x0 + i * c, z = z0 + j * c, y = at(i, j)[0], h = (a: number, b: number) => at(i + a, j + b)[0], hl = h(-1, 0), hr = h(1, 0), hd = h(0, -1), hu = h(0, 1), hA = h(-1, 1), hB = h(1, -1);
    const steep = Math.max(faceSlope(hr - y, hu - y, c), faceSlope(y - hl, hA - hl, c), faceSlope(hu - hA, hu - y, c), faceSlope(hB - hd, y - hd, c), faceSlope(hr - y, hr - hB, c), faceSlope(y - hl, y - hd, c), rimSlopes(y, hl, hr, hd, hu, hA, hB, h(1, 1), h(-1, -1), c));
    if (feet.size > 200000) feet.clear(); feet.set(k, f = [y, bears(x, z, y, steep, soft(i, j, 2), near)]); return f;
  };
  return { c, x0, z0, foot, forget: () => feet.clear(), read: (i, j, out, o = 0) => {
    const y = at(i, j), h = (a: number, b: number) => at(i + a, j + b)[0]; dress(d, x0 + i * c, z0 + j * c, c, y[0], h(-1, 0), h(1, 0), h(0, -1), h(0, 1), h(-1, 1), h(1, -1), y[3], h(1, 1), h(-1, -1));
    out[o] = y[0]; out[o + 1] = d[0]; out[o + 2] = d[2]; out[o + 3] = d[3]; out[o + 4] = d[4]; out[o + 5] = d[5]; out[o + 6] = d[6]; out[o + 7] = soft(i, j, 1); out[o + 8] = soft(i, j, 2); out[o + 9] = d[7]; out[o + 10] = foot(i, j)[1]; out[o + 11] = 0;
  } };
}

/** Builder of one terrain leaf (16 × 16 cells of `sz / 16` metres from the corner x0, z0; a skirt hangs from its four edges).
 *  `buildTerrain` calls it for every leaf; exported so that the unit checks can look at the mesh that is really drawn. */
export function terrainLeafMaker(field: TerrainField, theme: ThemeDef): (x0: number, z0: number, sz: number) => THREE.BufferGeometry {
  const R = 16, dress = dresser(field, theme), dr = new Float64Array(8);
  const n = R + 1, E = R + 3;
  const hg = new Float32Array(E * E), sg = new Float32Array(E * E), sb = new Float32Array(E * E), sc = new Float32Array(E * E);
  const baseIdx: number[] = [];
  for (let j = 0; j < R; j++) for (let i = 0; i < R; i++) { const a = j * n + i, b = (j + 1) * n + i, c = (j + 1) * n + i + 1, d = j * n + i + 1; baseIdx.push(a, b, d, b, c, d); }
  const edges: number[][] = [[], [], [], []];
  for (let i = 0; i < n; i++) { edges[0].push(i); edges[1].push((n - 1) * n + i); edges[2].push(i * n); edges[3].push(i * n + n - 1); }
  // Filter the one-cell halo shared by adjacent tiles. Keep the actual bed
  // and the steepest incident slope sharp for clearance and cliff coverage.
  const fringe = (channel: Float32Array, i: number, blend: number) => {
    const axial = channel[i-1] + channel[i+1] + channel[i-E] + channel[i+E];
    const corners = channel[i-E-1] + channel[i-E+1] + channel[i+E-1] + channel[i+E+1];
    return channel[i] + blend * (2 * axial + corners - 12 * channel[i]) / 16;
  };
  return (x0, z0, sz) => {
    const c = sz / R, feather = Math.min(0.84, 4.8 / c);
    for (let j = 0; j < E; j++) for (let i = 0; i < E; i++) {
      const k0 = j * E + i, px = x0 + (i - 1) * c, pz = z0 + (j - 1) * c; hg[k0] = (c > 11.5 ? field.farAt?.(px, pz) : null) ?? field.heightAt(px, pz);
      sg[k0] = field.splat.g; sb[k0] = field.splat.b; sc[k0] = field.splat.c;
    }
    const H = (i: number, j: number) => hg[(j + 1) * E + (i + 1)];
    const vCount = n * n + 4 * n;
    const pos = new Float32Array(vCount * 3), nor = new Float32Array(vCount * 3), uvs = new Float32Array(vCount * 2), col = new Float32Array(vCount * 3), spl = new Float32Array(vCount * 4);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const k = j * n + i, x = x0 + i * c, z = z0 + j * c;
      const hc = H(i, j), hl = H(i - 1, j), hr = H(i + 1, j), hd = H(i, j - 1), hu = H(i, j + 1);
      const ks = (j + 1) * E + (i + 1); dress(dr, x, z, c, hc, hl, hr, hd, hu, H(i - 1, j + 1), H(i + 1, j - 1), sc[ks], H(i + 1, j + 1), H(i - 1, j - 1));
      pos[k * 3] = x; pos[k * 3 + 1] = hc; pos[k * 3 + 2] = z; nor[k * 3] = dr[0]; nor[k * 3 + 1] = dr[1]; nor[k * 3 + 2] = dr[2];
      uvs[k * 2] = x / 30; uvs[k * 2 + 1] = z / 30; col[k * 3] = dr[4]; col[k * 3 + 1] = dr[5]; col[k * 3 + 2] = dr[6];
      spl[k * 4] = fringe(sg, ks, feather); spl[k * 4 + 1] = fringe(sb, ks, feather);
      spl[k * 4 + 2] = dr[7]; spl[k * 4 + 3] = dr[3];
    }
    const idx = baseIdx.slice(); let v = n * n;
    // (a steep cell is split along its rim, see `rimCell`)
    for (let j = 0, q = 0; j < R; j++) for (let i = 0; i < R; i++, q += 6) if (rimCell(H(i, j), H(i, j + 1), H(i + 1, j + 1), H(i + 1, j))) { const a = j * n + i, b = a + n, c2 = b + 1, d = a + 1; idx[q] = a; idx[q + 1] = b; idx[q + 2] = c2; idx[q + 3] = a; idx[q + 4] = c2; idx[q + 5] = d; }
    const drop = c * 0.5 + 2.5;
    for (const e of edges) {
      for (let q = 0; q < n; q++) {
        const src = e[q], dst = v + q;
        pos[dst * 3] = pos[src * 3]; pos[dst * 3 + 1] = pos[src * 3 + 1] - drop; pos[dst * 3 + 2] = pos[src * 3 + 2];
        for (let t = 0; t < 3; t++) { nor[dst * 3 + t] = nor[src * 3 + t]; col[dst * 3 + t] = col[src * 3 + t]; }
        for (let t = 0; t < 4; t++) spl[dst * 4 + t] = spl[src * 4 + t];
        uvs[dst * 2] = uvs[src * 2]; uvs[dst * 2 + 1] = uvs[src * 2 + 1];
      }
      for (let q = 0; q < n - 1; q++) { const a = e[q], b2 = e[q + 1], a2 = v + q, b3 = v + q + 1; idx.push(a, a2, b2, b2, a2, b3, a, b2, a2, b2, b3, a2); }
      v += n;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aSplat', new THREE.BufferAttribute(spl, 4)); g.setIndex(idx);
    g.computeBoundingBox(); g.computeBoundingSphere();
    return g;
  };
}

/** Quadtree LOD terrain: leaves of 16×16 cells, fine near track, coarse far away; skirts hide T-junction cracks. */
export async function buildTerrain(field: TerrainField, theme: ThemeDef, gfx: GfxSettings, mat: THREE.Material, batcher: StaticBatcher, ext: Extent, progress: (p: number, m: string) => void) {
  const geoQ = gfx.geometry;
  const minLeaf = terrainLeaf(geoQ), maxLeaf = 1700;
  const S0 = Math.max(ext.W, ext.D);
  const rx0 = ext.cx - ext.W / 2, rx1 = ext.cx + ext.W / 2, rz0 = ext.cz - ext.D / 2, rz1 = ext.cz + ext.D / 2;
  const leaves: [number, number, number][] = [];
  /** metres between the highest and the lowest of what the erosion map adds in a leaf */
  const rough = (x0: number, z0: number, sz: number) => { const e = field.erosion; if (!e) return 0; let lo = 1e9, hi = -1e9; for (let j = 0; j <= 6; j++) for (let i = 0; i <= 6; i++) { const q = Math.round((x0 + sz * i / 6 - e.x0) / e.cell), p = Math.round((z0 + sz * j / 6 - e.z0) / e.cell); if (q < 0 || p < 0 || q >= e.nx || p >= e.nz) continue; const v = e.delta[p * e.nx + q]; if (v < lo) lo = v; if (v > hi) hi = v; } return hi - lo; };
  const stack: [number, number, number][] = [[ext.cx - S0 / 2, ext.cz - S0 / 2, S0]];
  while (stack.length) {
    const [x0, z0, sz] = stack.pop()!;
    if (x0 > rx1 || x0 + sz < rx0 || z0 > rz1 || z0 + sz < rz0) continue;
    const dT = field.distToTrack(x0 + sz / 2, z0 + sz / 2) - sz * 0.7072;
    // mountains need a finer mesh than a plain: their ridges are the outline of the picture
    const steep = sz > minLeaf && sz <= 1200 && rough(x0, z0, sz) > 34 ? 2.4 : 1.55;
    if (sz > minLeaf && (dT < sz * steep || sz > maxLeaf)) { const hs = sz / 2; stack.push([x0, z0, hs], [x0 + hs, z0, hs], [x0, z0 + hs, hs], [x0 + hs, z0 + hs, hs]); }
    else leaves.push([x0, z0, sz]);
  }
  const leafGeo = terrainLeafMaker(field, theme);
  for (let li = 0; li < leaves.length; li++) {
    const [x0, z0, sz] = leaves[li];
    batcher.add(leafGeo(x0, z0, sz), mat, false);
    if (li % 28 === 27) { progress(li / leaves.length, `Generiere Terrain (LOD ${li}/${leaves.length}) …`); await new Promise(r => setTimeout(r, 0)); }
  }
  return leaves.length;
}

/** The land beyond the edge of the terrain, up to the horizon (2026-12-26, plan step 2A): the ranges of this world once more, higher, as real
 *  mountains with slopes that catch the light. Replaces the three painted rings of `addSkyline` in the next chain. The big valleys come from
 *  the erosion grid, the broken ridges from a mesh that is finest across the view: their outline is what one sees at five kilometres.
 *  `SkyPhotos.paintSkyline` gives it its colours. */
export function addFarLand(theme: ThemeDef, group: THREE.Group, disp: { dispose: () => void }[], floorY: number, ext: Extent): boolean {
  const near = EROSION[theme.id]; if (!near || near.lift === 'rims') return false;
  const OUT = 2700, W = ext.W + 2 * OUT, D = ext.D + 2 * OUT, cell = Math.max(W, D) / 256, nx = Math.ceil(W / cell) + 1, nz = Math.ceil(D / cell) + 1, x0 = ext.cx - W / 2, z0 = ext.cz - D / 2, n = nx * nz, isles = near.lift === 'isles', alps = theme.id === 'ice', rise = near.rise * (isles ? 1.6 : alps ? 2.35 : near.lift === 'chain' ? 1.35 : 1.9); // (Ando Prime lies in the highest mountains of its sector: peaks of eleven hundred metres over the road)
  const beyond = (x: number, z: number) => Math.max(Math.abs(x - ext.cx) - ext.W / 2, Math.abs(z - ext.cz) - ext.D / 2), ranges = new Float32Array(n);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = x0 + i * cell, z = z0 + j * cell; ranges[j * nx + i] = sstep(-120, 900, beyond(x, z) + noiseLayers(x / 1100, z / 1100, 83, 2) * 420); }
  const m = erode({ base: new Float32Array(n), free: new Float32Array(n).fill(1), ranges, nx, nz, cell, x0, z0, style: { ...near, rise, size: near.size * 1.8, bands: [0, 0, 0], settle: 0.1, round: 0.05 }, plan: [[2, 58], [1, 14]] });
  const A = alps ? 2400 : 1600, R = alps ? 52 : 32, pos = new Float32Array((A + 1) * (R + 1) * 3), info = new Float32Array((A + 1) * (R + 1) * 2), idx: number[] = [], up = new Float32Array((A + 1) * (R + 1)), step = near.bands[0] * 1.9;
  const crag = (x: number, z: number) => { let v = 0, a = 1, f = alps ? 1 / 980 : 1 / 560, w = 1; for (let o = 0; o < (alps ? 6 : 4); o++) { const q = 1 - Math.min(1, Math.abs(noiseLayers(x * f, z * f, 120 + o, 1)) * 1.9); v += q * q * a * w; w = 0.35 + 0.65 * q; a *= 0.52; f *= 2.17; } return v / 1.9; };
  for (let i = 0; i <= A; i++) {
    const t = (i % A) / A * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), edge = Math.min(ext.W / 2 / Math.max(1e-6, Math.abs(c)), ext.D / 2 / Math.max(1e-6, Math.abs(s)));
    for (let j = 0; j <= R; j++) {
      const k = i * (R + 1) + j, d = edge - 70 + 2700 * (j / R) ** 1.2, x = ext.cx + c * d, z = ext.cz + s * d; let h = Math.max(0, m.at(x, z));
      const share = Math.min(1, h / (rise * 0.4)); h += (crag(x, z) - 0.42) * share * rise * (near.lift === 'cones' ? 0.2 : alps ? 0.68 : 0.42);
      if (step) { const q = h / step, f = q - Math.floor(q); h = (Math.floor(q) + sstep(0.42, 0.68, f) * 0.86 + f * 0.14) * step; } // layers of hard rock: walls and ledges
      up[k] = h; pos[k * 3] = x; pos[k * 3 + 1] = floorY + h - (j ? 0 : 40); pos[k * 3 + 2] = z; info[k * 2] = m.read(m.sky, x, z); info[k * 2 + 1] = share;
      if (i && j) { const p = k - R - 1; if (isles && Math.max(h, up[k - 1], up[p], up[p - 1]) < 5) continue; idx.push(p - 1, k - 1, p, k - 1, k, p); } // (between islands lies the open sea)
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aLand', new THREE.BufferAttribute(info, 2)); g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere();
  { const v = g.attributes.normal as THREE.BufferAttribute; if (v.getY(20) < 0) { for (let i = 0; i < v.count; i++) v.setXYZ(i, -v.getX(i), -v.getY(i), -v.getZ(i)); } }
  const mat = new THREE.MeshBasicMaterial({ color: theme.fogColor, fog: false, side: THREE.DoubleSide }), mesh = new THREE.Mesh(g, mat); mesh.name = 'farland'; mesh.renderOrder = -6; mesh.userData.snow = theme.id === 'ice'; group.add(mesh); disp.push(g, mat);
  return true;
}

/** Three atmospheric silhouette rings beyond the terrain edge: terraced mesas, alpine horns, volcanoes, city megatowers or atolls. */
export function addSkyline(theme: ThemeDef, group: THREE.Group, disp: { dispose: () => void }[], avgY: number, ext: Extent) {
  if (theme.terrain === 'prison') return;
  const fog = new THREE.Color(theme.fogColor), top = new THREE.Color(theme.skyTop);
  const half = Math.hypot(ext.W, ext.D) / 2;
  const layers = [
    { r: 1.02, amp: 0.92, mixTop: 0.34, dark: 0.7, seed: 1.3 },
    { r: 1.15, amp: 1.22, mixTop: 0.22, dark: 0.82, seed: 5.1 },
    { r: 1.3, amp: 1.5, mixTop: 0.12, dark: 0.91, seed: 9.7 },
  ];
  layers.forEach((L, li) => {
    const seg = 1480, R = half * L.r; const pos: number[] = [], col: number[] = [], idx: number[] = [];
    const cBot = fog.clone(), cTop = fog.clone().lerp(top, L.mixTop).multiplyScalar(L.dark);
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * Math.PI * 2; const px = Math.cos(a) * 3.2 + L.seed, pz = Math.sin(a) * 3.2;
      let h: number;
      if (theme.terrain === 'ocean') {
        const isle = Math.max(0, ridged(px * 2.2, pz * 2.2, 5) - 0.36);
        h = (8 + isle * 280) * L.amp;
      } else if (theme.terrain === 'canyon') {
        // Iconic Monument-Valley / Tatooine flat-topped terraced mesas & slender sandstone needles
        const rd = ridged(px * 1.4, pz * 1.4, 5);
        const flat = terrace(rd, 5) * 580;
        const needle = Math.pow(Math.max(0, vnoise(px * 9, pz * 9) - 0.72), 1.5) * 480;
        h = (110 + flat + needle) * L.amp;
      } else if (theme.terrain === 'lava') {
        // Broad volcanic cones with truncated caldera rims + jagged basalt ridges
        const cone = Math.min(0.78, Math.pow(ridged(px * 1.3, pz * 1.3, 5), 1.15));
        h = (150 + cone * 860) * L.amp;
      } else {
        const mult = theme.terrain === 'mountains' ? 1.38 : 0.92;
        h = (140 + Math.pow(ridged(px * 1.55, pz * 1.55, 6), 1.12) * 780 * mult) * L.amp;
      }
      // A folded ridge instead of a uniformly tinted cutout. Soft scree at
      // the foot, broken rock high up and uneven snow caps on Ando Prime.
      const bite = ridged(px * 17, pz * 17, 3);
      h *= 1 + (bite - 0.4) * (theme.terrain === 'canyon' ? 0.073 : 0.162);
      const bands = [0, 0.45, 0.72, 0.893 + bite * 0.07, 1];
      for (let j = 0; j < bands.length; j++) {
        const f = bands[j], ridge = ridged(px * 4.1 + f, pz * 4.1 - f, 4);
        const r = R * (1 - (1-f) * (0.025 + 0.043 * ridge));
        const x = ext.cx + Math.cos(a) * r, z = ext.cz + Math.sin(a) * r;
        const v = cBot.clone().lerp(cTop, f);
        const folds = (ridge - 0.411) * 0.36 + (bite - 0.4) * 0.134;
        v.multiplyScalar(1 + folds * f * (1 - li * 0.29));
        if (theme.id === 'ice' && j >= 3) v.lerp(fog, Math.min(0.731, (j === 4 ? 0.49 : 0.321) * (ridge + 0.627)));
        pos.push(x, avgY - 420 + f*(h + 420), z); col.push(v.r, v.g, v.b);
        if (i && j) { const k = i * bands.length + j, p = k - bands.length; idx.push(p - 1, p, k - 1, p, k, k - 1); }
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeBoundingSphere();
    const m = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = -8 + li; mesh.name = 'skyline'; mesh.userData.layer = li; group.add(mesh); disp.push(g, m);
  });
}
