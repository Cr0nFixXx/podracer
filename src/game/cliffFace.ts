// ===== Faces of rock (2KR, third round, 2026-12-28) =====
// The first faces were a sheet of evenly spaced points, two metres apart. Joints and beds are finer than that: they blurred into even waves,
// and a canyon hung like a curtain. Here the points follow the rock instead of a raster:
//  - BEDS: every row has points on the lower and upper edge of each bed, so a ledge is an edge and runs on for hundreds of metres,
//  - STOREYS of some beds each break along joints of their own: a crack never runs from the foot to the rim, blocks stand in front of
//    scars, whole pillars have come down,
//  - the RIM is broken pillar by pillar, each has its own height, and hollows the size of a house open under the hard beds.
// Rows stand half a metre apart where the wall is close to the road and two metres where it is far away; the points of two pieces meet in
// the same places. Look only: nothing here ever stands in front of the border the physics knows.
// Fourth round (2026-12-29): nothing may be finer than the rows that carry it (`spacing`, `fades`), far walls had a fold at every row. And
// steep land without a road beside it, round the end of a wall or between two roads, gets the same rock along its contour (`looseFaces`).
import { opened } from './riverCourse';
import * as THREE from 'three/webgpu';
import { FOLD_MOST, foldAt, WALL_RISE, wallBack, type CanyonPlan } from './canyon';
import { coursePlaces } from './courses';
import { deckGap, decksOf } from './decks';
import { valueNoise, type RimStone } from './landRim';
import { wander } from './roadBank';
import type { Sample, TrackData } from './trackBuilder';

/** `marks`: what was there before each wall was built. Several machines build a share each (`WallInput.deal`, wallCrew.ts), and only in the order of the walls
 *  does everything that is dealt out afterwards (stones, ribs of rock) come out the same. */
export interface Walls { parts: THREE.BufferGeometry[]; stones: RimStone[]; /** where a hillside cuts a wall, see `Seam` */ seams: Seam[]; marks: { wall: number; parts: number; stones: number; seams: number }[] }
/** Which of `n` builders gets which wall: the heaviest first, always to the one who has the least to do so far. */
export function dealWalls(weights: ArrayLike<number>, n: number): Uint8Array {
  const out = new Uint8Array(weights.length), load = new Float64Array(n);
  for (const i of Array.from(weights, (_, k) => k).sort((a, b) => weights[b] - weights[a] || a - b)) { let k = 0; for (let q = 1; q < n; q++) if (load[q] < load[k]) k = q; out[i] = k; load[k] += weights[i]; }
  return out;
}
export interface WallInput { /** build only the walls that fall to builder k of n */ deal?: [k: number, n: number]; td: TrackData; plan: CanyonPlan; /** height of the drawn land */ land: (x: number, z: number) => number; /** highest ground allowed under a bridge, rock may rise `most` over it further out */ ceil: (x: number, z: number, most?: number) => number; /** metres to the nearest road edge */ edgeDist: (x: number, z: number) => number; cell: number; geometry: number; detail: number; /** gets the profile of every wall that stands at the road: metres beyond the edge, height, from foot to rim */ faces?: Map<Sample, (Float32Array | undefined)[]> }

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
  /** `least`: narrowest pillar the rows at that place can still carry */
  constructor(from: number, to: number, width: number, seed: number, least: (a: number) => number) {
    const at: number[] = [from - 30]; for (let k = 0; at[at.length - 1] < to + 30; k++) { const a = at[at.length - 1]; at.push(a + Math.max(least(a), width * (0.34 + 1.55 * h1(k * 1.37 + seed * 3.1) ** 1.7))); }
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

/** A wall as the places its cross-sections stand at, taken from a road or from the land itself. */
interface Stand {
  L: number; /** foot of the wall */ X: Float64Array; Z: Float64Array; /** direction into the rock */ OX: Float32Array; OZ: Float32Array; /** lowest and highest ground */ y0: Float32Array; y1: Float32Array;
  /** metres to the edge of the road */ free: Float32Array; /** metres in front of the foot where nothing flies: behind them begins open land or a river the pods may use, 1e9 = there is none */ keep: Float32Array; /** how far the land begins to rise behind the foot, and over how many metres */ BK: Float32Array; RI: Float32Array; /** where the lid on top ends */ lid: Float32Array;
  hard: Uint8Array; other: Uint8Array; under: Uint8Array; /** sample of the road, −1 without one */ at: Int32Array; S: readonly Sample[] | null; gorge: boolean; side: 1 | -1; sd: 0 | 1; seed: number; loop: boolean;
}

/** three points of a list weighed 1 2 1, the ends stay */
function smooth(a: Float32Array | Float64Array, n: number) { let p = a[0]; for (let r = 1; r < n - 1; r++) { const v = a[r]; a[r] = (p + 2 * v + a[r + 1]) / 4; p = v; } }

interface LooseInput { td: TrackData; land: (x: number, z: number) => number; ceil: (x: number, z: number) => number; edgeDist: (x: number, z: number) => number; cell: number; back: number; seed: number; stands: Stand[]; /** metres between two cross-sections */ pace: number; /** land from this slope on is rock */ steep: number }
/** Steep land that no wall covers: round the end of a wall, between two roads, behind a basin. It was the bare coarse terrain, a smooth ramp
 *  with a stretched texture. The contour half way up is followed, and a wall of the usual kind is set in front of it. */
function looseFaces({ td, land, ceil, edgeDist, cell, back, seed, stands, pace, steep }: LooseInput) {
  const places = coursePlaces(td), key = (x: number, z: number) => `${Math.floor(x / 9)},${Math.floor(z / 9)}`, tried = new Set<string>(), E = cell * 0.7, first = td.main.samples[0], turn = Math.sign(first.tx * first.rz - first.tz * first.rx) || 1;
  const mark = (x: number, z: number) => { for (const [u, v] of [[0, 0], [7, 0], [-7, 0], [0, 7], [0, -7]]) tried.add(key(x + u, z + v)); };
  // Which slope has rock in front of it already? The walls are asked, row by row, at that height and from that side. A raster of the ground called it done as soon as any
  // wall had come near: the last thirty metres of one, where it weathers away and covers nothing, or the wall on the other side of a narrow ridge. What lay between two such
  // ends stood there as the bare coarse land, 90 m high and drawn with a ruler against the sky (Mos-Espa-Arena at 64 % and 46 %, issue #33).
  const C = 36, rows = new Map<number, number[]>(), cellKey = (a: number, b: number) => a * 65536 + b, enter = (k: number) => { const w = stands[k]; for (let r = 0; r < w.L; r++) { const q = cellKey(Math.floor(w.X[r] / C), Math.floor(w.Z[r] / C)), l = rows.get(q); if (l) l.push(k, r); else rows.set(q, [k, r]); } };
  const covered = (x: number, z: number, y: number, ox: number, oz: number) => {
    const a = Math.floor(x / C), b = Math.floor(z / C);
    for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) { const l = rows.get(cellKey(i, j)); if (l) for (let n = 0; n < l.length; n += 2) {
      const v = stands[l[n]], q = l[n + 1]; if (v.OX[q] * ox + v.OZ[q] * oz < 0.3 || v.y1[q] < y - 5 || v.y0[q] > y + 5) continue; const dx = x - v.X[q], dz = z - v.Z[q], deep = dx * v.OX[q] + dz * v.OZ[q];
      if (deep < -4 || deep > v.BK[q] + v.RI[q] * 0.6 + 8 || Math.abs(dx * v.OZ[q] - dz * v.OX[q]) > 4.5) continue; if (!v.loop && Math.min(q, v.L - 1 - q) < Math.min(15, v.L / 3)) continue; return true;
    } }
    return false;
  };
  for (let k = 0; k < stands.length; k++) enter(k);
  const slope = (x: number, z: number) => { const gx = (land(x + E, z) - land(x - E, z)) / (2 * E), gz = (land(x, z + E) - land(x, z - E)) / (2 * E), g = Math.hypot(gx, gz); return { g, ox: g > 1e-4 ? gx / g : 1, oz: g > 1e-4 ? gz / g : 0 }; };
  // (what stands on a pillar keeps its top, the flanks below it are rock like any other)
  const tops = places.map(p => land(p.x, p.z)), shut = (x: number, z: number) => edgeDist(x, z) < 3.5 || !!td.river?.flown(x, z) || places.some((p, k) => { const d = (p.x - x) ** 2 + (p.z - z) ** 2; return d < (p.r + 5) ** 2 && (d < (p.r * 0.8) ** 2 || Math.abs(land(x, z) - tops[k]) < 12); });
  type Spot = { x: number; z: number; ox: number; oz: number };
  /** Along the contour of height `y`, first towards (dx, dz). `round` = it came back to its own beginning: the hill stands free and has rock all round it now. Nothing asked for that until
   *  2027-01-02. On the Kronendach-Ring one wall ran round a hill of 60 m six times in either direction, a dozen faces stood inside one another and looked out of each other like the
   *  blades of a fan (issue #50). */
  const follow = (x: number, z: number, y: number, dx: number, dz: number, most: number): { spots: Spot[]; round: boolean } => {
    const out: Spot[] = [], own = new Map<string, number[]>(); let weak = 0, seen = 0, sharp = 0, back0 = 0;
    const again = (k: number, ox: number, oz: number) => { const i = Math.floor(x / 9), j = Math.floor(z / 9); for (let u = i - 1; u <= i + 1; u++) for (let v = j - 1; v <= j + 1; v++) for (const q of own.get(`${u},${v}`) ?? []) { const s = out[q]; if (k - q > 30 / pace && (s.x - x) ** 2 + (s.z - z) ** 2 < 20 && s.ox * ox + s.oz * oz > 0.4) return true; } return false; };
    for (let k = 0; k < most; k++) {
      const { g, ox, oz } = slope(x, z); if (g < 0.5) { if (++weak > 2) break; } else weak = 0;
      const c = Math.max(-2, Math.min(2, (y - land(x, z)) / Math.max(g, 0.6))); x += ox * c; z += oz * c; if (shut(x, z)) break; if (tried.has(key(x, z)) || covered(x, z, y, ox, oz)) { if (++seen > Math.round(34 / pace)) break; } /* (as far as its own end needs to dive into the hill: at 12 m both walls ended in the same place, and the bare land showed between them) */ else seen = 0;
      if (again(k, ox, oz)) { if (++back0 > Math.round(34 / pace)) return { spots: out, round: true }; } else back0 = 0;
      let tx = -oz, tz = ox; if (tx * dx + tz * dz < 0) { tx = -tx; tz = -tz; }
      // (round a corner of the land in turns of fifty degrees. It broke off there, and the corner itself stayed bare)
      if (k && tx * dx + tz * dz < 0.35) { if (++sharp > 4) break; const w = Math.sign(dx * tz - dz * tx) * 0.87, c5 = Math.cos(w), s5 = Math.sin(w); [tx, tz] = [dx * c5 - dz * s5, dx * s5 + dz * c5]; } else sharp = 0;
      { const c9 = key(x, z), l = own.get(c9); if (l) l.push(out.length); else own.set(c9, [out.length]); } out.push({ x, z, ox, oz }); dx = tx; dz = tz; x += tx * pace; z += tz * pace;
    }
    return { spots: out, round: false };
  };
  /** Only the stretches that look at a road are built, the back of a hill is never seen: walking away from the face, does a road come closer? */
  const inSight = (spots: Spot[], hit: number) => {
    const n = spots.length, sees = new Uint8Array(n), wide = Math.round(60 / pace), on = Math.round(34 / pace); /* (the last thirty metres of a face weather away: it goes on that far where nobody looks) */ sees.fill(1, Math.max(0, hit - wide), Math.min(n, hit + wide)); // (`hit`: a look from the road has found this place)
    for (let i = 0; i < n; i += 4) { const s = spots[i], e = edgeDist(s.x, s.z); if ([24, 60, 110].some(k => edgeDist(s.x - s.ox * k, s.z - s.oz * k) < e - 0.22 * k)) for (let k = Math.max(0, i - on); k < Math.min(n, i + on); k++) sees[k] = 1; }
    for (let i = 0, from = -1; i <= n; i++) { if (i < n && sees[i]) { if (from < 0) from = i; continue; } if (from >= 0) raise(spots.slice(from, i)); from = -1; }
    // (the back is not marked as done: on a narrow ridge that would close the front, ten metres before it)
  };
  const raise = (spots: Spot[]): boolean => {
    const L = spots.length; if (L * pace < 16) return false; const x = Float64Array.from(spots, s => s.x), z = Float64Array.from(spots, s => s.z); for (let k = 0; k < 7; k++) { smooth(x, L); smooth(z, L); }
    const w: Stand = { L, X: x, Z: z, OX: new Float32Array(L), OZ: new Float32Array(L), y0: new Float32Array(L), y1: new Float32Array(L), free: new Float32Array(L), keep: new Float32Array(L).fill(1e9), BK: new Float32Array(L), RI: new Float32Array(L), lid: new Float32Array(L), hard: new Uint8Array(L), other: new Uint8Array(L), under: new Uint8Array(L), at: new Int32Array(L).fill(-1), S: null, gorge: false, side: 1, sd: 1, seed: seed + stands.length * 23, loop: false };
    let tall = 0, votes = 0;
    for (let r = 0; r < L; r++) {
      // Straight into the hill, square to the smoothed line. The hill is on the same side all the way: asked row by row, a narrow ridge answered now this and now that, and the
      // wall turned about between two rows, with triangles of 60 m across the ridge and the raised way beside it.
      const a = Math.max(0, r - 1), b = Math.min(L - 1, r + 1), tl = Math.hypot(x[b] - x[a], z[b] - z[a]) || 1; const ox = (z[b] - z[a]) / tl, oz = -(x[b] - x[a]) / tl; votes += ox * spots[r].ox + oz * spots[r].oz; w.OX[r] = ox; w.OZ[r] = oz;
    }
    if (votes < 0) for (let r = 0; r < L; r++) { w.OX[r] = -w.OX[r]; w.OZ[r] = -w.OZ[r]; }
    // (the rock stands up to sixty metres behind this line: three degrees more or less from one section to the next are three metres there, and the face was a row of pleats, issue #50.
    //  So the directions are evened out over some twenty metres, not over four like the line itself)
    for (let k = 0; k < (pace < 3 ? 46 : 9); k++) { smooth(w.OX, L); smooth(w.OZ, L); } for (const o of [w.OX, w.OZ]) { o[0] = o[1]; o[L - 1] = o[L - 2]; }
    const fx = new Float64Array(L), fz = new Float64Array(L);
    for (let r = 0; r < L; r++) {
      const l = Math.hypot(w.OX[r], w.OZ[r]) || 1, ox = (w.OX[r] /= l), oz = (w.OZ[r] /= l), at = (u: number) => land(x[r] + ox * u, z[r] + oz * u);
      let lo = 0, hi = 0; while (lo > -24 && at(lo) - at(lo - 1.5) > 0.6) lo -= 1.5; while (hi < 26 && at(hi + 1.5) - at(hi) > 0.6) hi += 1.5;
      // the face stands in front of the slope, as far as there is room
      let pull = back; while (pull > 2 && [0, -3].some(m => shut(x[r] + ox * (lo - pull + m), z[r] + oz * (lo - pull + m)))) pull -= 1; w.BK[r] = pull; w.RI[r] = Math.max(3, (hi - lo) * 0.9);
      fx[r] = x[r] + ox * (lo - pull); fz[r] = z[r] + oz * (lo - pull); w.y0[r] = at(lo - pull - 1.5); w.y1[r] = at(hi + 2.5); w.lid[r] = pull + hi - lo + 6; w.free[r] = Math.max(3, edgeDist(fx[r], fz[r])); tall += w.y1[r] - w.y0[r];
    }
    if (tall / L < 8) return false; for (let k = 0; k < 5; k++) for (const a of [fx, fz, w.y0, w.y1, w.BK, w.RI, w.lid, w.free]) smooth(a, L); w.X = fx; w.Z = fz;
    const spur = new Uint8Array(L);
    for (let r = 0; r < L; r++) {
      // round a spur the lines into the rock meet: nothing may reach that far back
      const a = Math.max(0, r - 1), b = Math.min(L - 1, r + 1), d0 = Math.hypot(fx[b] - fx[a], fz[b] - fz[a]), d1 = Math.hypot(fx[b] + w.OX[b] * 8 - fx[a] - w.OX[a] * 8, fz[b] + w.OZ[b] * 8 - fz[a] - w.OZ[a] * 8); if (d1 < d0 * 0.99) { const round = (8 * d0) / (d0 - d1); w.lid[r] = Math.min(w.lid[r], round * 0.85); w.BK[r] = Math.min(w.BK[r], Math.max(3.2, round * 0.6)); spur[r] = 1; }
      if (w.free[r] < 18 || [0, 0.35, 0.7, 1].some(k => edgeDist(fx[r] + w.OX[r] * w.lid[r] * k, fz[r] + w.OZ[r] * w.lid[r] * k) < 16)) w.other[r] = 1; // (every point of it is asked whether it stands on a road)
      for (const d of [0, w.BK[r], w.lid[r]]) if (ceil(fx[r] + w.OX[r] * d, fz[r] + w.OZ[r] * d) < 1e6) w.under[r] = 1; for (const d of [2, w.BK[r], w.BK[r] + 7]) mark(fx[r] + w.OX[r] * d, fz[r] + w.OZ[r] * d);
    }
    // There the lid is short, and the crest of the spur climbed on behind it, bare, as one straight line against the sky. The rock at the tip is as high as what it stands in front of.
    if (spur.some(v => v)) { const up = Float32Array.from(w.y1); for (let r = 0; r < L; r++) if (spur[r]) for (let u = w.lid[r]; u < w.lid[r] + 27; u += 3) up[r] = Math.max(up[r], Math.min(w.y0[r] + 130, land(fx[r] + w.OX[r] * u, fz[r] + w.OZ[r] * u))); const wide = up.map((_, r) => Math.max(...up.subarray(Math.max(0, r - 5), r + 6))); for (let k = 0; k < 5; k++) smooth(wide, L); for (let r = 0; r < L; r++) w.y1[r] = Math.max(w.y1[r], wide[r]); }
    const m = L >> 1, n = Math.min(L - 1, m + 1), way = Math.sign((fx[n] - fx[m - 1]) * w.OZ[m] - (fz[n] - fz[m - 1]) * w.OX[m]) || 1;
    if (way !== turn) { for (const k of ['X', 'Z', 'OX', 'OZ', 'y0', 'y1', 'free', 'BK', 'RI', 'lid', 'other', 'under'] as const) w[k].reverse(); }
    stands.push(w); enter(stands.length - 1); return true;
  };
  // whatever steep land can be seen from a road
  for (const path of td.paths) for (const side of [-1, 1]) for (let i = 0; i < path.samples.length; i += 6) {
    const s = path.samples[i]; if (s.tun || s.zeroG) continue;
    let ahead = land(s.x + s.rx * side * (s.hw + 5), s.z + s.rz * side * (s.hw + 5));
    for (let d = s.hw + 5, far = s.hw + (steep > 1 ? 440 : 300); d < far; d += 5) { // (mountains stand further off and are seen from further away)
      const x = s.x + s.rx * side * d, z = s.z + s.rz * side * d, here = ahead; ahead = land(x + s.rx * side * 5, z + s.rz * side * 5); if (ahead - here < 4) continue; if (tried.has(key(x, z)) || shut(x, z)) continue; // (go on: what stands behind the first wall is seen above it)
      const { g, ox, oz } = slope(x, z); if (g < steep) continue; let y = land(x, z), top = y; for (let u = 2; u < 24; u += 2) top = Math.max(top, land(x + ox * u, z + oz * u)); y += (top - y) * 0.4; if (covered(x, z, y, ox, oz)) continue;
      const { spots: a, round } = follow(x, z, y, -oz, ox, Math.round(260 / pace)), b = round ? [] : follow(x, z, y, oz, -ox, Math.round(260 / pace)).spots; inSight([...b.slice(1).reverse(), ...a], Math.max(0, b.length - 1)); mark(x, z);
    }
  }
}

/** A place where the smooth hillside covers the end of a wall, or where that end lies on the hill like a skin. The cut, and the outline of the corner, ran as one
 *  straight line from the rim to the foot: ribs of rock stand there now (outcrops.ts). */
export interface Seam { x: number; z: number }

/** points of a cross-section that belong to the rubble at its foot and to the lid on top, by the setting "Geometrie" */
export const WALL_GRID: Record<number, readonly [foot: number, lid: number]> = { 1: [4, 4], 2: [7, 6], 3: [13, 9] };

/** basalt: width of a column, how far its edge stands out, height of a storey (m), number of the set */
const COLUMNS = [[7.4, 1.25, 19, 1], [2.5, 0.72, 10.5, 2]] as const;
/** sulphur: distance of the gullies, their depth (m), number of the set (1 = the deep ones at the foot) */
const GULLIES = [[11.5, 2.9, 1], [4.6, 1.15, 2], [1.9, 0.36, 3]] as const;

/** The faces of the canyons as fine meshes in the material of the land, one per 300 m of wall, and the blocks that have come down from them. */
export function canyonWalls({ td, plan, land, ceil, edgeDist, cell, geometry, detail, faces, deal }: WallInput): Walls {
  const seams: Seam[] = [], LIFT = Math.max(7, plan.style.bed * 2.1), air = (x: number, z: number) => ceil(x, z, LIFT);
  const parts: THREE.BufferGeometry[] = [], stones: RimStone[] = [], st = plan.style, back = wallBack(cell), step = geometry >= 2 ? 1 : 3, best = geometry >= 3;
  /** points of rubble, on top, and per bed */
  const [Ct, Cl] = WALL_GRID[Math.max(1, Math.min(3, geometry))], K0 = Math.max(3, Math.min(9, Math.round(st.bed / (best ? 0.82 : geometry === 2 ? 1.25 : 2.2)) + 2)), CHUNK = Math.round(74 / step), NEAR = best ? 0.7 : 1.1, stands: Stand[] = [];
  /** metres between two rows of a wall that stands `free` metres from the road. Changes smoothly, a jump would show as a seam */
  const spacing = (free: number, rock: boolean) => (rock ? NEAR : NEAR * (1 + 0.4 * ss(10, 24, free) + 0.55 * ss(26, 52, free) + 1.1 * ss(60, 150, free)));
  /** how much of a detail `size` metres wide rows `sp` metres apart can carry: finer than that it turns into folds */
  const fades = (sp: number, size: number) => 1 - ss(0.5, 1.05, sp / size);
  const basalt = plan.land === 'basalt', wash = plan.land === 'badland';
  const share = (K: number) => Float64Array.from({ length: K }, (_, j) => (j === 0 ? 0.04 : j === K - 1 ? 0.955 : 0.04 + 0.915 * (j / (K - 1)))), fineFR = share(K0), farFR = share(Math.max(3, Math.min(5, K0 - 1)));
  for (const path of td.paths) for (const side of [-1, 1] as const) {
    const S = path.samples, n = S.length, sd = side > 0 ? 1 : 0, F = plan.foot[path.id][sd], seed = st.seed * 3 + path.id * 41 + sd * 17, R = Math.floor((n - 1) / step) + 1;
    const good = new Uint8Array(R), hard = new Uint8Array(R), other = new Uint8Array(R), under = new Uint8Array(R), ends = new Float32Array(R).fill(back + WALL_RISE + 6), /* (inside a bend the lid stops before the rows cross) */ B = new Float32Array(R), Y0 = new Float32Array(R), Y1 = new Float32Array(R);
    for (let r = 0; r < R; r++) {
      const q = S[r * step], wall = side > 0 ? q.wallR : q.wallL, rock = side > 0 ? q.hR > 0 && !q.rockR : q.hL > 0 && !q.rockL, f = F[r * step]; hard[r] = rock ? 1 : 0;
      if ((q.bridge && f < 24) || (q.gap && !q.drop && !rock) || q.tun === 3 || q.zeroG || ((side > 0 ? q.openR : q.openL) && !opened(q, side)) || f > 245) continue; // (across an abyss or a basin too: from the coarse land alone those walls were smooth ramps)
      // (rock stands right at the road, except where the gorge opens for something that stands there)
      const b = rock ? Math.max(wall, q.hw) + (plan.bays[path.id]?.[r * step] ? Math.max(0.4, f) : 0.4) : Math.max(q.hw + f, wall + 1), c = q.curv * side; if (c > 0 && (b + back + 7) * c > 0.9) continue; if (c > 0) ends[r] = Math.min(ends[r], 0.96 / c - b);
      if ((rock ? [b + 5, b + back + WALL_RISE + 6] : [b - Math.min(f * 0.6, 16), b, b + back + WALL_RISE + 6]).some(d => edgeDist(q.x + q.rx * side * d, q.z + q.rz * side * d) < 1.2)) continue; // (another road)
      if (Math.min(edgeDist(q.x + q.rx * side * (b + back + WALL_RISE + 6), q.z + q.rz * side * (b + back + WALL_RISE + 6)), 2 * edgeDist(q.x + q.rx * side * (b + 6), q.z + q.rz * side * (b + 6))) < 11) other[r] = 1; // (one that is close: every point is asked)
      if ([b, b + back, b + back + WALL_RISE + 6].some(d => ceil(q.x + q.rx * side * d, q.z + q.rz * side * d) < 1e6)) under[r] = 1;
      const at = (d: number) => land(q.x + q.rx * side * d, q.z + q.rz * side * d), low = at(b - 1.5), top = at(b + back + WALL_RISE + 2.5), edge = q.y + q.ramp - side * q.hw * q.bank;
      B[r] = b; Y0[r] = rock ? Math.min(low, edge - 0.9) : low; Y1[r] = rock ? Math.max(top, edge + Math.min(15, side > 0 ? q.hR : q.hL)) : top; if (Y1[r] - Y0[r] > (rock ? 3 : 8)) good[r] = 1;
    }
    const at0 = path.closed ? Math.max(0, good.findIndex(v => !v)) : 0, runs: number[][] = []; let cur: number[] | null = null;
    for (let k = 0; k < R; k++) { const r = (at0 + k) % R; if (good[r]) { if (!cur) runs.push(cur = []); cur.push(r); } else cur = null; }
    for (const run of runs) {
      const L = run.length; if (L * step < 9) continue; const b = Float32Array.from(run, r => B[r]), y0 = Float32Array.from(run, r => Y0[r]), y1 = Float32Array.from(run, r => Y1[r]), of = (r: number) => S[run[r] * step], pick = (from: Uint8Array) => Uint8Array.from(run, r => from[r]);
      for (let pass = 0; pass < 3; pass++) for (const a of [b, y0, y1]) smooth(a, L);
      stands.push({ L, X: Float64Array.from(run, (_, r) => of(r).x + of(r).rx * side * b[r]), Z: Float64Array.from(run, (_, r) => of(r).z + of(r).rz * side * b[r]), OX: Float32Array.from(run, (_, r) => of(r).rx * side), OZ: Float32Array.from(run, (_, r) => of(r).rz * side), y0, y1,
        free: Float32Array.from(run, (_, r) => b[r] - of(r).hw), keep: new Float32Array(L).fill(1e9), BK: new Float32Array(L).fill(back), RI: new Float32Array(L).fill(9), lid: Float32Array.from(run, r => ends[r]), hard: pick(hard), other: pick(other), under: pick(under), at: Int32Array.from(run, r => r * step), S, gorge: path.id === 0 || path.alt === 'gorge', side, sd, seed, loop: !!path.closed && L === R });
    }
  }
  looseFaces({ td, land, ceil, edgeDist, cell, back, seed: st.seed * 3 + 977, stands, pace: geometry >= 2 ? 2 : 5, steep: plan.alps ? 1.3 : 0.8 }); // (snow holds on a mountain where sand has long slid off: only what is steeper is a wall)
  // `free` knew the roads on the ground alone: the rubble of a wall 193 m high ran a hundred metres out, right across a raised way (2026-12-30).
  const deck = decksOf(td), gap = deckGap(td); for (const w of stands) for (let r = 0; r < w.L; r++) w.free[r] = Math.min(w.free[r], Math.max(3, gap(w.X[r], w.Z[r], w.y0[r] - 6, w.y0[r] + 60)));
  // how far in front of its foot a wall may put rock and rubble before it reaches ground the pods fly over (glades and banks, riverCourse.ts)
  const open = td.river; if (open) for (const w of stands) {
    // (a face that comes from the shape of the land can have its very foot out there: it steps back to the border, and its neighbours follow)
    if (!w.S) { const by = Float32Array.from({ length: w.L }, (_, r) => { let d = 0; while (d < 18 && open.flown(w.X[r] + w.OX[r] * d, w.Z[r] + w.OZ[r] * d)) d += 1.5; return d; });
      if (by.some(v => v > 0)) { const wide = by.map((v, r) => Math.max(v, (by[r - 1] ?? 0) * 0.8, (by[r + 1] ?? 0) * 0.8)); for (let k = 0; k < 2; k++) smooth(wide, w.L); for (let r = 0; r < w.L; r++) { const d = Math.max(by[r], wide[r]); w.X[r] += w.OX[r] * d; w.Z[r] += w.OZ[r] * d; w.free[r] += d; w.BK[r] = Math.max(2, w.BK[r] - d); w.lid[r] = Math.max(w.BK[r] + 4, w.lid[r] - d); } } }
    // (asked a few metres to either side as well: where a hill curves round the land its cross-sections run together, and the rubble between two of them closes over it)
    for (let r = 0; r < w.L; r++) for (let d = 0; d < 60; d += 1.5) if ([0, -6, 6, -3, 3].some(q => open.flown(w.X[r] - w.OX[r] * d - w.OZ[r] * q, w.Z[r] - w.OZ[r] * d + w.OX[r] * q))) { w.keep[r] = Math.max(0, d - 1.5); break; }
  }
  const marks: Walls['marks'] = [], mine = deal ? dealWalls(stands.map(w => { let v = 0; for (let r = 0; r < w.L; r++) v += (Ct + Cl + Math.max(0, w.y1[r] - w.y0[r] + 8) / st.bed * K0) * (w.under[r] ? 1.6 : 1) / spacing(w.free[r], w.hard[r] === 1); return v; }), deal[1]) : null;
  for (const [no, wall] of stands.entries()) {
      if (mine && mine[no] !== deal![0]) continue; marks.push({ wall: no, parts: parts.length, stones: stones.length, seams: seams.length });
      const { L, X, Z, OX, OZ, y0, y1, free: FREE, keep: KEEP, BK, RI, lid: LID, hard, other, under, at: AT, S, side, sd, seed } = wall, reach = S ? 11 / step : 11, endOf = (r: number) => (wall.loop ? 1 : Math.min(ss(0, reach, r), ss(0, reach, L - 1 - r)));
      const PX = Float64Array.from(X, (x, r) => x + OX[r] * (1 - endOf(r)) * BK[r] * 0.92), PZ = Float64Array.from(Z, (z, r) => z + OZ[r] * (1 - endOf(r)) * BK[r] * 0.92), arcs = new Float64Array(L); arcs[0] = Math.max(0, AT[0]) * 2;
      for (let r = 1; r < L; r++) arcs[r] = arcs[r - 1] + Math.max(0.2, Math.min(14, Math.hypot(PX[r] - PX[r - 1], PZ[r] - PZ[r - 1])));
      // the slope as it is behind the foot, every 2 m, never falling: whatever the wall does, it stands in front of that
      const STEP = 2, deepest = Array.from(LID, (v, r) => Math.max(v, BK[r] + RI[r]) + 4).reduce((a, v) => Math.max(a, v), 0), Q = Math.ceil(deepest / STEP) + 1, slope = new Float32Array(L * Q);
      for (let r = 0; r < L; r++) if (!(r & 1) || r === L - 1) for (let k = 0, top = -1e9; k < Q; k++) { const u = k * STEP; if (u <= LID[r] + 5) top = Math.max(top, land(PX[r] + OX[r] * u, PZ[r] + OZ[r] * u)); slope[r * Q + k] = top; }
      for (let r = 1; r < L - 1; r += 2) for (let k = 0; k < Q; k++) slope[r * Q + k] = Math.max(slope[(r - 1) * Q + k], slope[(r + 1) * Q + k]); // (land asks its price: every second section is enough, the higher neighbour counts)
      /** metres from the foot to where the land has risen to `y`, at one cross-section */
      // (a row between two sections takes the land between them. It took the nearer of the two: where the ground at the foot climbs along the wall that was 34 m here and 0 m one row further,
      //  and the rock stood back by as much, issue #33)
      const reaches = (r: number, t: number, y: number) => { const o = r * Q, q = Math.min(L - 1, r + 1) * Q, at = (k: number) => slope[o + k] + (slope[q + k] - slope[o + k]) * t; if (at(0) >= y) return 0; let k = 1; while (k < Q && at(k) < y) k++; if (k >= Q) return Q * STEP; const a = at(k - 1), b = at(k); return (k - 1 + (y - a) / Math.max(0.01, b - a)) * STEP; };
      // Behind the end of a high wall the hill stands much further back than that profile looks, because it is less steep than the wall: 50 to 150 m at the rim. The end was let go
      // there, and up to 200 m of cut edge stood in the open: 447 of them in the view of a driver on the Frostspalt-Ring alone (2027-01-01, issue #48: "half mountains").
      const FAR = 5, FARN = 34, deepOf = new Map<number, Float32Array>(), deep = (r: number) => { let f = deepOf.get(r); if (!f) { f = new Float32Array(FARN); for (let k = 0, top = -1e9; k < FARN; k++) f[k] = top = Math.max(top, land(PX[r] + OX[r] * k * FAR, PZ[r] + OZ[r] * k * FAR)); deepOf.set(r, f); } return f; };
      const between = (r: number, t: number) => { const r0 = r - (r & 3), r1 = Math.min(L - 1, r0 + 4), q = r1 > r0 ? Math.min(1, (r + t - r0) / (r1 - r0)) : 0, A = deep(r0), B = deep(r1); return (k: number) => A[k] + (B[k] - A[k]) * q; };
      /** the highest the hill gets behind a cross-section */ const crest = (r: number, t: number) => between(r, t)(FARN - 1);
      /** metres back to the hill at the height `y`, as far as it is; 1e3 = it is lower than that */
      const hillAt = (r: number, t: number, y: number) => { const near = reaches(r, t, y); if (near < LID[r] + 3) return near; const at = between(r, t); let k = 0; while (k < FARN && at(k) < y) k++; if (k >= FARN) return 1e3; if (!k) return 0; const v = at(k - 1); return Math.max(near, (k - 1 + (y - v) / Math.max(0.01, at(k) - v)) * FAR); };
      /** metres to the nearer end of the wall. Every end gets a side of its own: some were called joined with the next wall, and those were the cut edges that stayed (176 of 188) */ const openEnd = (a: number) => (wall.loop ? 1e9 : Math.min(a - arcs[0], arcs[L - 1] - a));
      let lk = 0; const least = (a: number) => { if (arcs[lk] > a) lk = 0; while (lk < L - 1 && arcs[lk + 1] < a) lk++; return 2.5 * spacing(FREE[lk], hard[lk] === 1); };
      const a0 = arcs[0], a1 = arcs[L - 1]; let yLo = 1e9, yHi = -1e9; for (let r = 0; r < L; r++) { yLo = Math.min(yLo, y0[r]); yHi = Math.max(yHi, y1[r]); }
      // the beds of this wall, thick and thin, hard and soft, and which storey each belongs to
      const bent0 = plan.alps ? FOLD_MOST : 0, T: number[] = [Math.floor((yLo - 12 - bent0) / st.bed) * st.bed], bed0 = Math.round(T[0] / st.bed), storeyOf: number[] = [], storeys: Joints[] = []; let left = 0;
      for (let k = 0; T[k] < yHi + 16 + bent0; k++) { T.push(T[k] + st.bed * (0.42 + 1.16 * h1((bed0 + k) * 1.93 + seed * 0.01))); if (left <= 0) { storeys.push(new Joints(a0, a1, st.joint * (0.72 + 0.7 * h1(k * 4.1 + seed)), seed + k * 13.3, least)); left = st.bed * (1.6 + 2.6 * h1(k * 2.9 + seed)) * (plan.glacial ? 2.4 : 1) + 3.5; /* (the joints of an ice break run through many layers) */ } storeyOf.push(storeys.length - 1); left -= T[k + 1] - T[k]; }
      const beds = T.length - 1, soft = new Float32Array(beds), stain = new Float32Array(beds), hue = new Float32Array(beds), bw = new Float32Array(beds);
      for (let k = 0; k < beds; k++) { const g = bed0 + k, h = h1(g * 3.7 + 11 + seed * 0.013); soft[k] = h > 0.6 ? (h - 0.6) * 4.2 + 0.25 : 0; stain[k] = 0.84 + 0.27 * h1(g * 3.31 + 5 + seed * 0.01); hue[k] = (h1(g * 7.7 + 2) - 0.45) * 0.17; bw[k] = (1.1 + 3.6 * h1(g * 1.9 + 7)) * Math.min(1.4, st.bed / 2.6); }
      // the rim: broader pillars, each broken off at a height of its own
      const rim = new Joints(a0, a1, st.joint * 1.5, seed + 911, least), crown = new Float32Array(rim.n);
      for (let k = 0, r = 0; k < rim.n; k++) { const mid = (rim.at[k] + rim.at[k + 1]) / 2; while (r < L - 1 && arcs[r + 1] < mid) r++; const H = y1[r] - y0[r], g = h1(k * 6.1 + seed * 0.7), e = wall.loop ? 1e3 : Math.min(mid - a0, a1 - mid); const sag = H * 0.3 * ss(0.5, 0.82, valueNoise(mid / 88, seed * 0.71 + 4)), gate = h1(k * 11.7 + seed * 1.3) > 0.93 ? H * (0.22 + 0.2 * g) : 0; // (the skyline: wide saddles, and here and there a gap where a whole pillar is gone)
        // (in the high mountains the slope goes on behind the band of rock: pillars that stood free on its edge made a battlement of it, the outline of a mesa)
        crown[k] = y1[r] - (plan.alps ? 0.4 + 2.4 * g * g : g > 0.8 ? -1.2 - 2.6 * h1(k * 3.3 + seed) : H * 0.2 * (g / 0.8) ** 2.4 + sag + gate) * Math.min(1, H / 30) - H * 0.42 * (1 - ss(-4, 34, e)) * (0.4 + 0.6 * h1(k * 8.9 + seed)); }

      // Where a wall ends the land behind it is one smooth ramp. Fallen pillars lie in front of that place, the largest as high as a house.
      for (const r of [0, L - 1]) { const H = y1[r] - y0[r], dir = r ? 1 : -1, r1 = r ? r - 1 : 1, tl = Math.hypot(X[r] - X[r1], Z[r] - Z[r1]) || 1, tx = (X[r] - X[r1]) / tl, tz = (Z[r] - Z[r1]) / tl; void dir; if (wall.loop) break; if (H < 14) continue;
        for (let k = 0; k < 7; k++) { const g = h1(k * 5.7 + (AT[r] + r) * 0.31 + seed), big = Math.min(11, H * 0.17) * (k ? 0.24 + 0.62 * g : 1), out = big * 0.5 + (k ? 15 * h1(k * 2.9 + seed + AT[r] + r) : 4), along = k ? (h1(k * 8.3 + AT[r] + r) - 0.35) * 26 : 5, x = X[r] + OX[r] * out + tx * along, z = Z[r] + OZ[r] * out + tz * along; if (edgeDist(x, z) < big * 1.25 + 1.6) continue; const y = land(x, z); if ([[big, 0], [-big, 0], [0, big], [0, -big]].some(([u, v]) => Math.abs(land(x + u, z + v) - y0[r]) > 4 + big * 0.35)) continue; /* (on a slope it would stick in the ground and show as a round patch) */ stones.push({ x, y, z, r: big, ox: OX[r], oz: OZ[r] }); } }

      // Round a corner of a hill the cross-sections start side by side at the foot and run apart behind it, like the ribs of a fan. Everything was measured along the foot: pillars three
      // metres wide came out thirty metres wide at the rim, and the rock hung there in pleats from top to bottom (Kronendach-Ring, issue #50). `fan` = how much further apart two rows stand
      // per metre of depth, `open1` = that summed up from the start, so `a + open1 * u` are the metres along the rock where it really is.
      const fan = new Float32Array(L), open1 = new Float32Array(L);
      for (let r = 0; r < L - 1; r++) { const dx = PX[r + 1] - PX[r], dz = PZ[r + 1] - PZ[r], l = Math.hypot(dx, dz); fan[r] = l > 1e-3 ? Math.max(-0.5, Math.min(0.9, ((OX[r + 1] - OX[r]) * dx + (OZ[r + 1] - OZ[r]) * dz) / (l * Math.max(0.35, l)))) : 0; } fan[L - 1] = fan[L - 2] ?? 0; smooth(fan, L);
      for (let r = 1; r < L; r++) open1[r] = open1[r - 1] + fan[r - 1] * (arcs[r] - arcs[r - 1]);

      // where the rows stand: closer together the nearer the wall is to the road, measured on the rock (outside a bend a step of the road is a long one there)
      const rows: number[] = []; for (let r = 0; r < L - 1; r++) { const foot1 = arcs[r + 1] - arcs[r], gap = fan[r] > 0.01 ? foot1 * Math.min(4, 1 + fan[r] * 0.8 * Math.min(60, reaches(r, 0.5, y0[r] + 0.8 * (y1[r] - y0[r])))) : foot1, want = spacing(FREE[r], hard[r] === 1) * (S ? 1 : 1.2), m = geometry < 2 ? 1 : Math.max(1, Math.ceil(gap / want - 0.12)); for (let k = 0; k < m; k++) rows.push(r + k / m); } rows.push(L - 1);
      const airy = new Float32Array(Math.ceil((deepest + 4) / 1.5) + 4);
      const held = new Int8Array(beds).fill(-1); // is the bed pressed against the hill in the row before?
      const firstOf: number[] = []; { let next = 0; rows.forEach((f, i) => { if (f >= next) { firstOf.push(i); next = Math.floor(f) + CHUNK; } }); if (rows.length - firstOf[firstOf.length - 1] < 24 && firstOf.length > 1) firstOf.pop(); }
      // Every cross-section first, with nothing built yet. A row does not know its neighbours: where a raised way begins to limit one of them the rock stood back 20 m from one
      // row to the next, and between the two hung a single flat slab 40 m high with the texture drawn out over it (Mos-Espa-Arena at 46 %, issue #33). Rubble ended the same
      // way. So each row says what it needs, and then makes way for what the others need: a bed comes forward again by about its own distance along the wall.
      const stand = rows.map(f => {
        const r = Math.min(L - 2, Math.floor(f)), t = f - r, near = t < 0.5 ? r : r + 1;
        let ox = mix(OX[r], OX[r + 1], t), oz = mix(OZ[r], OZ[r + 1], t); const ol = Math.hypot(ox, oz) || 1; ox /= ol; oz /= ol;
        const a = mix(arcs[r], arcs[r + 1], t), rock = hard[near] === 1, free = mix(FREE[r], FREE[r + 1], t), x0 = mix(PX[r], PX[r + 1], t), z0 = mix(PZ[r], PZ[r + 1], t);
        // (how far the rock may come forward: `free` is the smoothed distance to the nearest road, and a wall high on a mountain can look past it at another one. One section of a spur stood
        //  on the second way of the Frostspalt-Ring, 2026-12-30)
        let lead = rock ? 0 : 0.42 * free; if (!rock && !S) for (let d = 3; d < lead + 3; d += 3) if (edgeDist(x0 - ox * d, z0 - oz * d) < 3) { lead = Math.max(0, d - 6); break; }
        // (nor over ground the pods fly on: nothing that is drawn may stand where they meet no border, issue #39)
        const shut = Math.max(fan[r], fan[r + 1]), keep = Math.max(0, Math.min(KEEP[r], KEEP[r + 1], shut > 0.01 ? 0.72 / shut : 1e9)); lead = Math.min(lead, keep * 0.8); /* (and the fan closes in front: rows that cross there fold the rubble over itself) */
        // (and how far back: the end of a wall dives into the hill, and there another road may have been cut into it. On the Frostspalt-Ring one end came out on the second way, 38 m behind
        //  its foot, 14 m high)
        let hind = 1e9; if (!wall.loop && Math.min(a - a0, a1 - a) < 50) for (let d = 4; d < 72; d += 4) if (edgeDist(x0 + ox * d, z0 + oz * d) < 3 || open?.flown(x0 + ox * d, z0 + oz * d)) { hind = Math.max(1, d - 5); break; } // (or open land: on the Kronendach-Ring one came out in a glade 60 m behind its foot)
        return { r, t, ox, oz, a, rock, free, x0, z0, lead, hind, keep };
      });
      for (const by of [1, -1]) for (let i = by > 0 ? 1 : rows.length - 2; i >= 0 && i < rows.length; i += by) { const b = stand[i], q = stand[i - by], d = Math.abs(b.a - q.a); b.lead = Math.min(b.lead, q.lead + d * 0.7); b.hind = Math.min(b.hind, q.hind + d * 1.2); }
      const bones = stand.map(({ r, t, ox, oz, a, rock, free, x0, z0, lead, hind, keep }) => {
        const sp = spacing(free, rock), foot = mix(y0[r], y0[r + 1], t), top = mix(y1[r], y1[r + 1], t);
        // A face of 190 m in one plane looked like a cooling tower from the road (Frostspalt-Ring at 26 %). High mountains send spurs down, broad at the foot and gone at the rim. Only where
        // there is room in front, and the rock starts as deep as the ground lies out there, so that no spur hangs over a slope that falls away.
        const s0 = 1 - Math.abs(2 * valueNoise(a / 61 + 11, seed * 0.53) - 1), s1 = 1 - Math.abs(2 * valueNoise(a / 23 + 3, seed * 0.91) - 1), reach0 = bent0 ? Math.max(0, Math.min((top - foot - 55) * 0.34, (free - 42) * 0.45, 52)) * (0.75 * s0 ** 1.6 + 0.25 * s1 ** 1.4) : 0;
        const out = Math.min(reach0, lead), base = out > 2 ? Math.min(foot, land(x0 - ox * out, z0 - oz * out) - 1.5, land(x0 - ox * out * 0.5, z0 - oz * out * 0.5) - 1.5) : foot;
        const shy = other[r] === 1 || other[r + 1] === 1, sharp = rock ? 1 : 1 - ss(13, 36, free), w = (len: number, k: number) => wander(a / len, seed + k), ci = rim.find(a), rimD = Math.min(a - rim.at[ci], rim.at[ci + 1] - a);
        // (an ice break ends in towers that lean and have slipped against each other: flat tops side by side were the battlements of a castle, plan step 2R)
        const slip = plan.glacial ? Math.max(-4.6, Math.min(4.6, (a - (rim.at[ci] + rim.at[ci + 1]) / 2) * (h1(ci * 6.13 + seed * 0.7) - 0.5) * 1.9)) * Math.min(1, (top - base) / 30) : 0;
        let yT = Math.max(base + 2, Math.min(top + 4.2, crown[ci] + slip) - 0.5 * (1 - ss(0, 0.9, rimD)) + (0.25 + 0.45 * sharp) * fades(sp, 2.3) * (valueNoise(a / 2.3, seed + 3) - 0.5) + 1.1 * (valueNoise(a / 8.5, seed + 13) - 0.5)); if (rock) yT = Math.max(yT, base + Math.min(top - base, 13));
        const tipB = openEnd(a); if (!rock && tipB < 42) { const most = crest(r, t) - 1.2; if (yT > most) yT = Math.max(base + 2, mix(most, yT, ss(0, 42, tipB))); } // (a rim above the hill behind it has nothing to dive into)
        const warp = 2.6 * valueNoise(a / 74, seed) + 0.8 * valueNoise(a / 17, seed + 5) + (bent0 ? foldAt(x0, z0) : 0);
        // A road that runs overhead keeps the space below it clear with a slanting plane (`ceil`). Cut by that plane the rim ran down to the sand as one ruled
        // line, 34 m over 31 m (Dünenpass at 60 %, issue #33): here the rock ends on top of the next bed below the plane, so it comes down in steps.
        // Ninth round: and beside the deck the land lies ON that plane, a smooth ramp of fifty degrees that filled half the view from every elevated way. The rock goes
        // on there as a staircase: a bed stands as far back as it needs to have air above it, and the further it is from the deck the higher it may rise over the plane.
        const roofed = under[r] === 1 || under[r + 1] === 1, room = roofed ? Math.ceil((mix(LID[r], LID[r + 1], t) + 2) / 1.5) : 0;
        let backs: Float32Array | null = null, cap = 1e9, cut = false;
        if (roofed) {
          const back0 = new Float32Array(beds); if (!bent0) backs = back0; for (let q = 0; q <= room; q++) { const u = q * 1.5, x = x0 + ox * u, z = z0 + oz * u; airy[q] = air(x, z); }
          let q = 0, up = base, k = 0; while (k < beds - 1 && T[k + 1] - warp <= base) k++;
          for (; k < beds; k++) {
            // (one to three beds break off together, otherwise every step would be equally high)
            let m = k; while (m < beds - 1 && m < k + 2 && h1((bed0 + m) * 2.71 + seed * 0.19) < 0.42) m++; const most = Math.min(yT, T[m + 1] - warp), top1 = Math.min(yT, T[k + 1] - warp);
            let p = q; while (p <= room && airy[p] < most) p++; let need = most; if (p > room) { m = k; need = top1; p = q; while (p <= room && airy[p] < need) p++; } if (p > room || (bent0 && p > 0)) break; // (under a road in the mountains the rock ends and snow lies on the slope: a staircase of slabs beside the deck looked cut with a knife)
            const u = p === 0 || p === q ? p * 1.5 : (p - 1 + (need - airy[p - 1]) / Math.max(0.01, airy[p] - airy[p - 1])) * 1.5; for (let n = k; n <= m; n++) back0[n] = u + (u > 0 ? 2.6 * valueNoise(a / 17, (bed0 + k) * 3.1 + seed) : 0); q = p; up = need; k = m; if (up >= yT) break;
          }
          cut = up < yT; yT = Math.max(base + 2, up); cap = Math.max(0.6, airy[0] - base - 1.5);
        }
        // How far the rubble may really run: along its own line, to the first road on it (`free` is only the distance of the nearest one) or to where the land falls away
        // more steeply than rubble lies. It ran out level before, whatever was below: beside the wide bend at 17 % of the Frostspalt-Ring nine metres over the road, and
        // from a face high on the mountain into the open air (2026-12-30).
        // (the rubble too: at the glades of the Dschungelfluss-Sprint it lay up to 18 m deep in the open land, and the pods flew through it, 2027-01-02)
        let way = free; if (!rock && free > 12) { let e0 = free, g0 = -1.5; for (let d = 6, most = Math.min(free, (yT - base) * 0.72 + 6); d < most; d += 6) { const x = x0 - ox * d, z = z0 - oz * d, e = edgeDist(x, z), deep = base - land(x, z) - 0.6 * d - 1.5; if (e < 4) { way = Math.max(4, d - 6 * Math.min(1, (4 - e) / Math.max(0.1, e0 - e))); break; } if (deep > 0) { way = Math.max(4, d - 6 * Math.min(1, deep / Math.max(0.1, deep - g0))); break; } e0 = e; g0 = deep; } } way = Math.min(way, keep);
        return { r, t, ox, oz, a, rock, free, sp, x0, z0, base, out, lead, hind, shy, sharp, w, yT, warp, roofed, backs, cut, cap, way, ci, keep };
      });
      // Where a road overhead cuts a row short, the rim beside it comes down to that height, one pillar after the other. Before, every row ended for itself: a rim of 27, 35, 26 and 35 m within
      // three metres, and because the beds above it were drawn up to forty metres back for the neighbours' sake, a fan of splinters as long as a house stood between the rows. Beside a road
      // that had just crossed a bridge of its own one looked through the wall (Frostspalt-Ring at 47 %, issues #33 and #48).
      if (bones.some(b => b.cut)) {
        const most = bones.map(b => (b.cut ? b.yT : 1e9)); for (const by of [1, -1]) for (let i = by > 0 ? 1 : rows.length - 2; i >= 0 && i < rows.length; i += by) most[i] = Math.min(most[i], most[i - by] + Math.abs(bones[i].a - bones[i - by].a) * (bent0 ? 0.55 : 1.25));
        // (in the mountains the band of rock climbs out of the snow instead: single pillars stood there like blocks somebody had put down)
        if (bent0) {
          // (the lowest within nine metres, then the mean of that: rounded backs of rock, not a row of gables)
          const span = (i: number, of: (v: number[]) => number, from: ArrayLike<number>) => { const v: number[] = []; for (let k = i; k >= 0 && bones[i].a - bones[k].a < 9; k--) v.push(from[k]); for (let k = i + 1; k < bones.length && bones[k].a - bones[i].a < 9; k++) v.push(from[k]); return of(v); };
          const low = most.map((_, i) => span(i, v => Math.min(...v), most)), even = low.map((_, i) => span(i, v => v.reduce((x, y) => x + y, 0) / v.length, low)); bones.forEach((b, i) => { b.yT = Math.min(b.yT, Math.max(b.base + 2, even[i])); });
        }
        else for (let i = 0; i < bones.length;) { let e = i, low = 1e9; while (e < bones.length && bones[e].ci === bones[i].ci) low = Math.min(low, most[e++]); for (; i < e; i++) bones[i].yT = Math.min(bones[i].yT, Math.max(bones[i].base + 2, low)); }
      }
      const sets = bones.some(b => b.backs) ? new Float32Array(rows.length * beds) : null, turn = Float32Array.from({ length: beds }, (_, k) => 0.7 + 0.95 * h1((bed0 + k) * 2.31 + seed * 0.11)); if (sets) bones.forEach((b, i) => { if (b.backs) sets.set(b.backs, i * beds); });
      for (const by of [1, -1]) for (let i = by > 0 ? 1 : rows.length - 2; i >= 0 && i < rows.length; i += by) {
        const b = bones[i], q = bones[i - by], d = Math.abs(b.a - q.a); b.way = Math.min(b.way, q.way + d * 0.7); b.cap = Math.min(b.cap, q.cap + d * 0.6);
        if (sets) for (let k = 0, m = i * beds, n = m - by * beds; k < beds; k++, m++, n++) { const v = sets[n] - d * turn[k]; if (v > sets[m]) sets[m] = v; }
      }
      /** One cross-section: how high its rubble lies, where its steps run, and what the face does in each bed. */
      const cross = (row: number) => {
        const { r, t, a, rock, sp, base, out, lead, hind, sharp, w, yT, warp, cap, way } = bones[row];
        const H = yT - base, small = Math.min(1, H / 20), /* a low band in the mountains is no staircase of thin slabs but a bank of snow with rock looking out of it */ bank = bent0 ? 1 - ss(8, 19, H) : 0;
        // the bones of this cross-section: how high the rubble lies, where the steps run, how wide they are
        // Where a wall ends its rubble runs out as well, over some thirty metres and unevenly. Only the beds did: twenty metres of scree were cut off in one
        // straight line there, beside the mouth of a tunnel right in front of the driver (Dünenpass at 28 %, issue #33).
        const tip = openEnd(a), thin = tip > 60 ? 1 : ss(1, 34, tip + 15 * (valueNoise(a / 5.2, seed + 77) - 0.5)) ** 1.3;
        const little = Math.min(1.6, H * 0.02 + 0.5); // (and it never lies higher than the room at its foot allows: 17 m of it stood on 4 m beside a road, and where the room fell below 7 m the heap ended in one step)
        const heap = (rock ? little : Math.min(H * 0.42, H * st.talus * (0.45 + 1.25 * w(47, 1)) * (0.8 + 0.4 * w(13, 9)), little + Math.max(0, way - 4) * 0.8, cap) + bank * Math.max(0, Math.min(H * (0.5 + 0.4 * w(23, 31)), Math.max(0, way - 3) * 0.6))) * (0.03 + 0.97 * thin), run0 = heap * (1.15 + 0.5 * w(29, 2)), run1 = Math.min(run0 + out, Math.max(0.6, way - 3.5)), yF = base + heap, span = Math.max(1, yT - yF);
        const s1 = yF + span * (0.26 + 0.3 * w(83, 3)), s2 = s1 + (yT - s1) * (0.42 + 0.34 * w(61, 4)), l1 = small * (1 - bank) * st.bench * (0.4 + 6.6 * w(57, 5) ** 2), l2 = small * (1 - bank) * st.bench * (0.3 + 5.6 * w(43, 6) ** 2), lean = 0.03 + 0.045 * w(37, 7) + (wash ? 0.16 + 0.14 * w(71, 12) : 0); // (washed-out ground lies back, rock stands)
        const big = small * 5.2 * valueNoise(a / 39, seed * 0.37), fine1 = fades(sp, 1.25), fine2 = fades(sp, 3.9), fineV = fades(sp, 1.9), crackW = Math.max(0.26 + 0.6 * (1 - sharp), 0.62 * sp), crackD = Math.sqrt((0.26 + 0.6 * (1 - sharp)) / crackW), worn = Math.max(0.8, 1.1 * sp);
        const cellA = Math.floor(a / 170), hollow = h1(cellA * 4.7 + seed) < 0.5 && H > 26, ha = (cellA + 0.28 + 0.44 * h1(cellA * 2.1 + seed)) * 170, hwid = 9 + 13 * h1(cellA * 3.9 + seed), hhi = span * (0.3 + 0.34 * h1(cellA * 6.3 + seed)), hx = (a - ha) / hwid;

        let plane = 0, dark = 0, tn = 1;
        /** how far the face stands back in bed `k` at the share `fr` of its height */
        const setback = (k: number, fr: number, y: number) => {
          const s = storeys[storeyOf[k]], i = s.find(a), dl = a - s.at[i], dr = s.at[i + 1] - a, d = Math.min(dl, dr), tt = (y - yF) / span, belly = Math.sin(Math.PI * Math.min(1, 0.1 + tt * 0.86));
          plane = (y - yF) * lean + (T[k] - warp >= s1 ? l1 : 0) + (T[k] - warp >= s2 ? l2 : 0) + big * belly - out * (1 - Math.max(0, Math.min(1, tt))) ** 1.25; dark = 0;
          let u = plane + small * st.relief * (s.off[i] * Math.min(1, 0.35 + tt * 2) + s.yaw[i] * (dl - dr) * 0.5);
          // the joint itself, and the corners of the blocks beside it, which are worn
          if (d < 2.3 * crackW) { const cr = s.crack[dl < dr ? i : i + 1] * (0.45 + 0.55 * sharp) * crackD * Math.exp(-((d / crackW) ** 2)); u += small * (cr * (0.6 + st.flute * 0.6) + 0.42 * (1 - ss(0, worn, d))); dark += cr * 0.3; }
          // hard beds stand out with a worn edge, soft ones are hollowed out below them
          const so = soft[k] * (plan.glacial ? 0.3 : basalt ? 0.22 : 1); /* (meltwater hollows no layer of ice out: with hollows the wall stood there like a row of frozen waves) */ if (so > 0) { const v = so * (0.35 + 0.95 * valueNoise(a / 9.5, k * 1.7 + seed)) * Math.sqrt(Math.sin(Math.PI * Math.max(0.02, Math.min(0.98, fr)))); u += small * st.relief * v; dark += v * 0.16; }
          else u += (0.2 * Math.exp(-fr / 0.07) + 0.26 * Math.exp(-(1 - fr) / 0.08) - 0.16) * (plan.glacial ? 0.3 : basalt ? 0.25 : 1);
          // ice breaks along slanting planes: two sets of them, each facet turned a little its own way
          if (plan.glacial) for (const [ka, ky, wide, deep] of [[0.82, 0.46, 9.4, 1.5], [0.9, -0.34, 5.1, 0.7]]) { const q = (a * ka + y * ky) / wide + 0.5 * valueNoise(a / 23, y / 19 + seed), n = Math.floor(q), f = q - n; u += small * deep * fades(sp, wide * 0.4) * ((h1(n * 5.7 + seed * 1.1 + wide) - 0.5) * (f - 0.5) * 2 + 0.5 * h1(n * 3.3 + seed + wide)); }
          // basalt cools into columns: prisms with an edge towards the road, each stands out a little its own way and has broken off at a height of its own
          if (basalt) for (const [wide, deep, tall, no] of COLUMNS) {
            const f = fades(sp, wide * 0.46); if (f <= 0) continue; const q = (a + 1.5 * valueNoise(y / 23 + no * 7, seed * 0.31) * wide * 0.3) / wide + 0.4 * valueNoise(a / 43, seed + no * 3), n = Math.floor(q), e = Math.abs(q - n - 0.5) * 2;
            const t0 = y / tall + 7 * h1(n * 2.7 + seed * 0.9 + no), m = Math.floor(t0), stump = h1(n * 5.3 + m * 9.1 + seed * 0.7 + no), lost = stump < 0.34 ? ss(stump * 1.5, stump * 1.5 + 0.05, t0 - m) * (0.5 + 1.1 * h1(n * 3.1 + m * 4.7 + no)) : 0;
            u += small * f * deep * (e ** 1.7 + 0.75 * h1(n * 3.9 + seed * 1.3 + no) + lost); dark += f * (0.2 * e ** 5 + 0.1 * lost);
          }
          // rain runs down the sulphur in gullies: many small ones under the rim, they join on the way down into few deep ones, and between them stand rounded ribs
          if (wash) for (const [wide, deep, no] of GULLIES) {
            const f = fades(sp, wide * 0.3); if (f <= 0) continue; const where = no === 1 ? ss(0.95, 0.15, tt) : ss(0.1, 0.55, tt) * (1 - 0.5 * ss(0.85, 1, tt)), q = (a + 0.55 * wide * (valueNoise(y / (wide * 1.6) + no * 5, a / (wide * 5) + seed) - 0.5) * 2) / wide + 0.5 * valueNoise(a / (wide * 4.3), seed + no * 11), n = Math.floor(q), c = Math.abs(q - n - 0.3 - 0.4 * h1(n * 4.3 + seed + no));
            const v = Math.exp(-((c / 0.2) ** 2)) * (0.45 + 0.75 * h1(n * 2.9 + seed * 1.7 + no)) * where; u += small * f * deep * v; dark += f * 0.17 * v;
          }
          // blocks within a bed, laid like masonry: no two beds share their joints
          const bq = a / bw[k] + k * 0.618 + 0.55 * valueNoise(a / 6.3, k * 2.3), bn = Math.floor(bq), be = Math.min(bq - bn, 1 - bq + bn) * bw[k], bh = h1(bn * 3.71 + k * 17.3 + seed); const fb = fades(sp, bw[k] * 0.62); const laid = plan.glacial ? 0.3 : basalt ? 0.16 : wash ? 0.45 : 1; /* (ice does not lie in courses like masonry) */ u += small * fb * (0.25 + 0.37 * sharp) * bh * bh * laid; if (be < 0.3) dark += 0.1 * fb * laid;
          // a hollow the size of a house, arched under a hard bed
          if (hollow) { const hy = (y - yF) / hhi, q = 1 - hx * hx - hy * hy; if (q > 0) { const v = 6.4 * Math.sqrt(Math.min(1, q * 1.9)); u += v; dark += v * 0.05; } }
          const n1 = valueNoise(a / 1.25 + 3.1, y / 0.85 + seed), n2 = valueNoise(a / 3.9, y / 2.7 + seed + 9); u += (n1 - 0.5) * 0.3 * sharp * fine1 + (n2 - 0.5) * (0.2 + 0.35 * sharp) * fine2;
          if (tt > 0.86) u -= small * ss(0.86, 0.97, tt) * (0.4 + 0.8 * w(9, 14)); // (the last bed hangs over)
          // desert varnish: dark water marks that start under a ledge
          const vn = mix(valueNoise(a / 8.7 + 7, y / 31 + seed), valueNoise(a / 1.9 + 31, y / 17 + seed), 0.35 + 0.65 * fineV > 0.99 ? 1 : 0.6 * fineV), va = so > 0 ? 0 : ss(0.56, 0.8, vn) * ss(0.02, 0.2, tt); tn = s.tone[i] * (1 + 0.14 * (bh - 0.5) * fb) * (1 - 0.3 * va);
          const bk = sets ? sets[row * beds + k] : 0; return bk > 0 ? Math.max(u, bk + (u - plane) * 0.8) : u;
        };
        // (a scar deeper than the land behind it let the teeth of its coarse triangles through. Where the slope sets the limit the face still
        //  breaks in beds and blocks: pressed flat against it, it showed the triangles themselves)
        // Where a wall ends it lies on the slope like a skin, and the skin was cut off in one straight line from the rim to the foot (issue #33).
        // Now each bed ends at a place of its own, up to 36 m before the last row, and dives into the hill there: rock and slope grip into each other.
        const last = a - a0 < a1 - a ? 0 : 57;
        const dive = (k: number, y: number) => tip > 48 ? 0 : 1 - ss(-3.5, 3.5, tip - 4 - 32 * h1((bed0 + k) * 5.31 + seed * 0.37 + last) ** 1.25 + 7 * (valueNoise(y / 2.3 + last, a / 7 + seed) - 0.5));
        // (a corner of the hill is one straight ridge, and the wall on it had that outline: there it breaks off in blocks up to three times as deep)
        const r1 = Math.max(0, r - 6), r2 = Math.min(L - 1, r + 7), bent = Math.min(1, 7 * Math.max(0, 1 - (OX[r1] * OX[r2] + OZ[r1] * OZ[r2]))) * ss(2, 14, Math.min(a - a0, a1 - a));
        const spread = mix(open1[r], open1[Math.min(L - 1, r + 1)], t), crisp = (0.3 + 0.5 * fades(sp, 2.2)) * (1 + 1.1 * bent), bound = (u: number, y: number, k: number) => { const hill = reaches(r, t, y), wall = hill - 0.7; if (u > wall - 3.4) u = Math.min(u, wall - crisp * Math.max(0, crag(a + spread * Math.min(hill, 90), y, seed + 5, st.bed))); if (tip < 48 && hill - u < 11) { /* (every bed ends at a place of its own, as far as the wall is a skin on the hill. Up to 30 m deep that made shelves in the air, one bed gone and the next still out there: what is deeper belongs to the side below) */ const q = dive(k, y) * (1 - ss(4.5, 11, hill - u)); if (q > 0) u = Math.max(u, mix(u, hill + 2.4, q)); }
          // … and where the hill is further back the wall gets a side: rock that runs back to it, in steps of a block, never a cut edge
          if (tip < 48) { let to = hillAt(r, t, y); if (to > 900) to = hillAt(r, t, crest(r, t) - 1.5); const back = to + 2.4, D = back - u; if (D > 0 && to < 900) { const rate = Math.max(D / 44, 3 + 1.3 * valueNoise(y / 26 + last, seed * 0.7)), on = tip - 2.2 + 1.3 * (h1((bed0 + k) * 3.37 + seed * 0.21 + last) - 0.5) + 1.7 * (valueNoise(y / 2.1 + last, a / 5.3 + seed) - 0.5); u = Math.max(u, Math.min(back, back - rate * on)); } }
          u = Math.min(u, hind); return rock ? Math.max(u, 0.05) : Math.max(u, -lead); };
        const light = (k: number, u: number, y: number) => stain[k] * tn * (1 - 0.3 * Math.min(1, Math.max(0, u - plane - 1.4) / 5)) * (1 - Math.min(0.5, dark)) * mix(0.8, 1, ss(0, 0.16, (y - base) / H));
        return { H, heap, run1, yF, setback, bound, light };
      };
      // (2026-12-31, issue #48) On Ando Prime the beds are folded: walking along a wall, each of them climbs over the height of a step again and again, and stood several metres further back
      // from one row to the next. 247,000 m² of rock were drawn out that way near the road of the Frostspalt-Ring, thin blades with nothing behind them. Where the hill sets the limit the same
      // thing happened, everywhere. So every bed is asked first how far back it wants to stand in each row, and then no bed may step back faster than it runs along the wall. `ease` = by how
      // much it has to come forward for that. A step of about the size of a block stays a step, and at the end of a wall the beds may dive into the hill as steeply as before.
      const ease = new Float32Array(rows.length * beds); {
        const want = ease.slice().fill(1e9), block = bent0 ? 1.8 : 3.6;
        for (let i = 0; i < rows.length; i++) { const { warp, yT } = bones[i], { yF, setback, bound } = cross(i); for (let k = 0; k < beds; k++) { const lo = T[k] - warp, hi = T[k + 1] - warp; if (hi < yF - 3 || lo > yT + 3) continue; const y = Math.max(yF, Math.min(yT, (lo + hi) / 2)); want[i * beds + k] = bound(setback(k, Math.max(0, Math.min(1, (y - lo) / (hi - lo))), y), y, k); } }
        const may = want.slice(); for (const by of [1, -1]) for (let i = by > 0 ? 1 : rows.length - 2; i >= 0 && i < rows.length; i += by) { const d = Math.abs(bones[i].a - bones[i - by].a), steep = openEnd(bones[i].a) < 48 ? 4.5 : 0; for (let k = 0, m = i * beds, n = m - by * beds; k < beds; k++, m++, n++) { const v = may[n] + d * (steep || turn[k]); if (v < may[m]) may[m] = v; } }
        for (let m = 0; m < ease.length; m++) if (want[m] < 1e8) ease[m] = Math.max(0, want[m] - may[m] - block);
      }
      for (let c = 0; c < firstOf.length; c++) {
        const i0 = firstOf[c], i1 = c + 1 < firstOf.length ? firstOf[c + 1] : rows.length - 1, M = i1 - i0 + 1; if (M < 2) continue;
        // the beds this piece can meet
        let lo = 1e9, hi = -1e9, close = 1e9; for (let i = i0; i <= i1; i++) { const r = Math.floor(rows[i]); lo = Math.min(lo, y0[r]); hi = Math.max(hi, y1[r] + 5); close = Math.min(close, FREE[r]); }
        // (folded beds: this piece meets the ones between its lowest and its highest fold)
        if (bent0) { let f0 = 1e9, f1 = -1e9; for (let i = i0; i <= i1; i++) { const f = foldAt(PX[Math.floor(rows[i])], PZ[Math.floor(rows[i])]); f0 = Math.min(f0, f); f1 = Math.max(f1, f); } lo += f0 - 1.5; hi += f1 + 1.5; }
        const FR = close > (S ? 48 : 30) ? farFR : fineFR, K = FR.length;
        let k0 = 0; while (k0 < beds - 1 && T[k0 + 1] < lo - 1) k0++; let k1 = k0; while (k1 < beds - 1 && T[k1] < hi + 5) k1++;
        const P = Ct + (k1 - k0 + 1) * K + Cl, G = M + 2, pos = new Float32Array(G * P * 3), tone = new Float32Array(G * P * 3), spl = new Float32Array(G * P * 4), lid0 = P - Cl;
        for (let g = 0; g < G; g++) {
          const row = Math.max(0, Math.min(rows.length - 1, i0 + g - 1)), { r, t, ox, oz, a, rock, free, x0, z0, base, lead, shy, w, yT, warp, roofed, keep } = bones[row], { H, heap, run1, yF, setback, bound, light } = cross(row), at0 = row * beds, front = rock ? 0.05 : -lead, e0 = g * P, held0 = (u: number, k: number) => Math.max(front, u - ease[at0 + k]);
          const put = (e: number, u: number, y: number, lit: number, warm: number, dry: number, low: number) => { const x = x0 + ox * u, z = z0 + oz * u, i = e * 3; if (shy) { const d = edgeDist(x, z); if (d < 0.5) y = Math.min(y, land(x, z) - (d < -0.3 ? 7 : 0.7)); } pos[i] = x; pos[i + 1] = roofed ? Math.min(y, air(x, z)) : y; pos[i + 2] = z; tone[i] = lit * (1 + warm); tone[i + 1] = lit; tone[i + 2] = lit * (1 - warm * 1.35); spl[e * 4] = dry; spl[e * 4 + 2] = low; };
          const bedOf = (y: number) => { let k = k0; while (k < k1 && T[k + 1] - warp <= y) k++; return k; };
          const kF = bedOf(yF), kT = bedOf(yT), uF = held0(bound(setback(kF, Math.max(0, Math.min(1, (yF + warp - T[kF]) / (T[kF + 1] - T[kF]))), yF), yF, kF), kF), lF = light(kF, uF, yF), uT = held0(bound(setback(kT, Math.max(0, Math.min(1, (yT + warp - T[kT]) / (T[kT + 1] - T[kT]))), yT), yT, kT), kT), lT = light(kT, uT, yT) * 1.05;
          // rubble against the foot, coarse and gullied. It lies on the slope: `fall` = how far the land has sunk under its outer edge
          const fall = rock || run1 < 3 ? 0 : Math.max(0, Math.min(0.7 * run1 + 2, base - land(x0 - ox * run1, z0 - oz * run1)));
          for (let j = 0; j < Ct; j++) { const tt = j / Ct, u = mix(-run1, uF, tt) + (j ? (valueNoise(a / 2.7, j * 1.3 + seed) - 0.5) * 1.2 * Math.min(1, free / 12) : 0), v = j ? heap * Math.pow(tt, 1.25) + ((valueNoise(a / 1.9, j * 1.9 + seed) - 0.5) * 1.1 + (valueNoise(a / 6.4, j * 0.5 + seed + 7) - 0.5) * 1.4) * Math.min(1, heap / 5) * Math.sin(Math.PI * Math.min(1, tt * 1.15)) - fall * (1 - tt) : -1.8 - fall; put(e0 + j, rock ? Math.max(u, j ? 0.05 : -0.3) : u, base + v, 0.97 * (0.93 + 0.14 * valueNoise(a / 3, j + seed)), bent0 ? 0 : 0.03, bent0 ? 0.3 * ss(0.62, 0.8, valueNoise(a / 4.3, j * 0.7 + seed + 3)) : 0.85, 0.25); }
          for (let k = k0, j = Ct; k <= k1; k++) { const yb = T[k] - warp, th = T[k + 1] - T[k]; for (let m = 0; m < K; m++, j++) { const y = yb + th * FR[m]; if (y <= yF) put(e0 + j, uF, yF, lF, hue[kF], 0.08, 0); else if (y >= yT) put(e0 + j, uT, yT, lT, hue[kT], 0.08, 0); else { const raw = setback(k, FR[m], y), u = held0(bound(raw, y, k), k); put(e0 + j, u, y, light(k, u, y), hue[k], 0.08, 0); if (m === K >> 1 && !rock && g > 0 && g <= M && Math.min(a - a0, a1 - a) < 80) { const hill = reaches(r, t, y), on = raw > hill - 4.1 ? 1 : 0; if (hill < 70 && ((held[k] >= 0 && held[k] !== on) || (on && Math.min(a - a0, a1 - a) < 46 && h1(a * 1.31 + k * 7.7 + seed) < 0.1))) seams.push({ x: x0 + ox * hill, z: z0 + oz * hill }); held[k] = on; } } } }
          const lidEnd = Math.max(uT + 1.5, mix(LID[r], LID[r + 1], t)), g3 = [uT + 0.4, mix(uT + 0.4, lidEnd, 0.5), lidEnd].map(u => land(x0 + ox * u, z0 + oz * u));
          for (let j = 0; j < Cl; j++) { const tt = j / (Cl - 1), pt = Math.pow(tt, 1.2), u = mix(uT + 0.4, lidEnd, pt), gy = pt < 0.5 ? mix(g3[0], g3[1], pt * 2) : mix(g3[1], g3[2], pt * 2 - 1); put(e0 + lid0 + j, u, tt > 0.98 ? gy - 1.1 : mix(yT + 0.1, gy + 0.22, ss(0, 0.62, tt)) + (valueNoise(a / 2.1, j * 1.7 + seed) - 0.5) * 0.9 * Math.sin(Math.PI * tt), 1.0, bent0 ? 0 : 0.03, bent0 ? 0 : 0.42, 0.25); }

          if (g > 0 && g <= M && t === 0 && (g < M || c + 1 === firstOf.length)) {
            if (S && faces && rock && H > 14 && wall.gorge) { const q = S[AT[r]]; const prof: number[] = []; for (let j = Ct; j < lid0; j += 2) { const e = (e0 + j) * 3, y = pos[e + 1]; if (prof.length && y <= prof[prof.length - 1]) continue; prof.push((pos[e] - q.x) * ox + (pos[e + 2] - q.z) * oz - q.hw, y); } const list = Float32Array.from(prof); for (let k = 0; k < step; k++) { const s = S[AT[r] + k]; if (!s) break; const both = faces.get(s) ?? [undefined, undefined]; both[sd] = list; faces.set(s, both); } }
            // blocks lie where they fell: on the rubble and out on the floor, in groups
            if (!rock && free > 7 && free < 90 && r % Math.ceil(5 / step) === 0 && w(39, 21) > 0.4) for (let k = 0, m = Math.round((2 + 5 * h1(a * 0.37)) * Math.min(1.6, 0.4 + detail * 0.75)); k < m; k++) {
              const p = h1(a * 1.7 + k * 9.1), size = (0.32 + 3.9 * h1(a * 0.9 + k * 4.3) ** 4) * (H > 30 ? 1.2 : 0.8), d = run1 * (0.1 + 1.5 * p) + size; if (Math.min(free, keep) - d < size + 1.5) continue; const x = x0 - ox * d, z = z0 - oz * d; if (!S && edgeDist(x, z) < size + 1.5) continue; stones.push({ x, y: land(x, z), z, r: size, ox, oz });
            }
          }
        }
        // normals, and how steep the steepest face at a point is (the material turns to rock by that). One more row on either side keeps the light even across the joint of two pieces
        const nor = new Float32Array(G * P * 3), index = new Uint32Array((M - 1) * (P - 1) * 6); let ni = 0;
        let roofy = false; for (let i = i0; i <= i1 && !roofy; i++) roofy = bones[i].roofed;
        const tri = (p: number, q: number, s: number) => {
          const px = pos[p * 3], py = pos[p * 3 + 1], pz = pos[p * 3 + 2], ax = pos[q * 3] - px, ay = pos[q * 3 + 1] - py, az = pos[q * 3 + 2] - pz, bx = pos[s * 3] - px, by = pos[s * 3 + 1] - py, bz = pos[s * 3 + 2] - pz, nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, l = Math.sqrt(nx * nx + ny * ny + nz * nz); if (l < 1e-6) return false;
          // (in the high mountains the foot of a wall may lie 200 m lower one step on: the strip between the two hung there like a curtain, white and as thin as paper.
          //  The slope itself is behind it, so nothing is missing without it)
          if (plan.alps) { const y0 = Math.min(py, py + ay, py + by), up = Math.max(py, py + ay, py + by) - y0; if (up > 25 && Math.max(0, ax, bx) - Math.min(0, ax, bx) + Math.max(0, az, bz) - Math.min(0, az, bz) < up * 0.5) return false; }
          // (between a step under a raised way and the next one far behind it the rock would stand right across the road. The land behind closes that gap, the driver must not meet a wall)
          if (roofy) { const far = Math.sqrt(Math.max(ax * ax + ay * ay + az * az, bx * bx + by * by + bz * bz, (bx - ax) ** 2 + (by - ay) ** 2 + (bz - az) ** 2)); if (far > 7) { const m = Math.ceil(far / 2.5); for (let u = 0; u <= m; u++) for (let v = 0; v <= m - u; v++) { const e = u / m, i = v / m, y = py + ay * e + by * i; if (deck(px + ax * e + bx * i, pz + az * e + bz * i, y - 0.3, y + 0.1, 0, 0.7)) return false; } } }
          const sl = Math.min(1, 1 - ny / l); for (const v of [p, q, s]) { nor[v * 3] += nx; nor[v * 3 + 1] += ny; nor[v * 3 + 2] += nz; if (sl > spl[v * 4 + 3]) spl[v * 4 + 3] = sl; } return true;
        };
        for (let g = 0; g + 1 < G; g++) for (let j = 0; j + 1 < P; j++) { const p = g * P + j, q = p + 1, s = p + P, v = s + 1, own = g > 0 && g < G - 2; if (side > 0) { if (tri(p, q, s) && own) { index[ni++] = p - P; index[ni++] = q - P; index[ni++] = s - P; } if (tri(q, v, s) && own) { index[ni++] = q - P; index[ni++] = v - P; index[ni++] = s - P; } } else { if (tri(p, s, q) && own) { index[ni++] = p - P; index[ni++] = s - P; index[ni++] = q - P; } if (tri(q, s, v) && own) { index[ni++] = q - P; index[ni++] = s - P; index[ni++] = v - P; } } }
        for (let e = 0; e < G * P; e++) { const l = Math.sqrt(nor[e * 3] ** 2 + nor[e * 3 + 1] ** 2 + nor[e * 3 + 2] ** 2); if (l > 0) { nor[e * 3] /= l; nor[e * 3 + 1] /= l; nor[e * 3 + 2] /= l; } else nor[e * 3 + 1] = 1; }
        // (40 bytes a point instead of 60: normal and weights in bytes)
        const V = M * P, geo = new THREE.BufferGeometry(), uv = new Float32Array(V * 2), col = tone.slice(P * 3, (M + 1) * P * 3), n8 = new Int8Array(V * 4), w8 = new Uint8Array(V * 4);
        for (let e = 0, f = P; e < V; e++, f++) { uv[e * 2] = pos[f * 3] / 30; uv[e * 2 + 1] = pos[f * 3 + 2] / 30; for (let k = 0; k < 3; k++) n8[e * 4 + k] = Math.round(nor[f * 3 + k] * 127); for (let k = 0; k < 4; k++) w8[e * 4 + k] = Math.round(spl[f * 4 + k] * 255); }
        geo.setAttribute('position', new THREE.BufferAttribute(pos.slice(P * 3, (M + 1) * P * 3), 3)); geo.setAttribute('normal', new THREE.BufferAttribute(n8, 4, true)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setAttribute('aSplat', new THREE.BufferAttribute(w8, 4, true)); geo.setIndex(new THREE.BufferAttribute(index.slice(0, ni), 1)); if (!S) geo.userData.loose = true; geo.computeBoundingSphere(); geo.computeBoundingBox(); parts.push(geo);
      }
    }
  return { parts, stones, seams, marks };
}
