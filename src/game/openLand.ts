// ===== Land beside the road that can be flown (step 2OD, 2026-12-30, Issue #39) =====
// Until now the border of the physics stood at the edge of the road nearly everywhere, also where the player saw open land. Here every place of a course is measured
// against the land as it is: how far out can a pod fly before something really stands there (a wall, a steep slope, a drop, another road)? The result is an APRON per
// side of the main road: its reach in metres and the height of the ground (or of the water), as a small grid (rows along the road, columns outwards).
//
//  - WHERE a side is open is written down in `TrackDef.free` (found with tools/ci/seitenland.ts), so that the track, the worker that builds the rock beside the road
//    and every check agree about it: no rock border and no wall of stone on such a side.
//  - HOW FAR it is open is measured when the world stands, against the land that is drawn.
//  - `openView` makes a second view of the track for pods flown by people. Rivals keep the track as it was built, so they cannot leave their line, and `physics.ts`
//    needs no change: it reads walls, widths and heights from the samples and from `frameAt` as before.
//  - Where the land ends a pod CRASHES (2OH, 2027-01-01, Issue #39): `limits` is that end as a line in the world, landEdge.ts lets a pod hit it from any side with the
//    direction it really has. Until then a pod was turned back by an invisible hand. `looseEnds` names the places where nothing stands on that line: rocks are put there.
//  - `landDrag` slows a pod on land, so that a short cut does not pay off.
// No three, no DOM: the checks in node use the same numbers as the game.
import { SURF } from './surfaces';
import type { Obstacle, Path, Sample, TrackData } from './trackBuilder';

/** One open stretch: laps fractions, side of the road */
export type FreeDef = [from: number, to: number, side: 1 | -1];
/** metres between two columns, samples between two rows, widest apron */
export const APRON_STEP = 4, APRON_ROW = 4, APRON_MAX = 140;
const COLS = APRON_MAX / APRON_STEP + 1;
/** steepest rise and drop over one column (m): 40 degrees up, 49 degrees down */
const RISE = 3.4, DROP = 4.6;
/** below this a side counts as closed: nobody can fly on a strip that narrow */
export const APRON_MIN = 9;

export interface Apron { /** metres beyond the edge of the road, per sample */ reach: Float32Array; /** height against the edge of the road: rows × COLS */ rise: Float32Array; /** 1 = water carries the pod there */ wet: Uint8Array; rows: number; /** the end of the land in the world, x and z per row, where the side is open or near to it; NaN elsewhere */ line: Float32Array }
export interface LandProbe { height: (x: number, z: number) => number; /** level of the river on this side, `d` metres beyond the edge; -Infinity: none */ water?: (i: number, side: number, d: number) => number; /** something wide and solid stands here */ blocked?: (x: number, z: number) => boolean; /** measure sides that are not in `TrackDef.free` as well (for the tool) */ all?: boolean }
/** Why the land ends where it ends (for the tool that looks for places to open) */
export type EndReason = 'max' | 'shut' | 'rise' | 'drop' | 'road' | 'bend' | 'solid';

const ss = (t: number) => { const u = Math.max(0, Math.min(1, t)); return u * u * (3 - 2 * u); };
/** height of the road's edge as `frameAt` gives it (camber and lip included) */
export const edgeTop = (s: Sample, side: number) => s.y + s.ramp - side * s.bank * s.hw + 0.26;
const isFree = (s: Sample, side: number) => !!(side > 0 ? s.freeR : s.freeL);
/** Can land open beside this sample at all? Built things keep their borders. (Paved ground was shut as well until 2OH: on a ninth of the course a pod could not leave the
 *  road although flat land lay beside it, seventy metres of it.) */
const shut = (s: Sample, side: number) => s.surf === SURF.deck || s.gap || s.zeroG || s.roof > 0 || !!s.bridge || !!s.underpass || s.ramp > 0 || (s.stream?.side !== side && (side > 0 ? s.openR : s.openL)) || ((side > 0 ? s.hR : s.hL) > 0 && !(side > 0 ? s.rockR : s.rockL));

/** Takes the rock border away where a course is open. Its ends come down to a kerb, as beside a river. */
export function freeSides(defs: readonly FreeDef[], S: Sample[]) {
  const n = S.length;
  for (const [from, to, side] of defs) {
    const a = Math.round(from * n), b = Math.round(to * n), R = side > 0;
    for (let i = Math.max(0, a); i <= Math.min(n - 1, b); i++) { const s = S[i]; if (shut(s, side)) continue; if (R) { s.freeR = true; s.rockR = false; s.hR = 0; } else { s.freeL = true; s.rockL = false; s.hL = 0; } }
    for (const [at, dir] of [[a, -1], [b, 1]]) for (let k = 1; k <= 18; k++) { const s = S[at + dir * k]; if (!s || isFree(s, side)) break; const f = ss((k - 2) / 16); if (R) { if (s.hR > 1.2) s.hR = 1.2 + (s.hR - 1.2) * f; } else if (s.hL > 1.2) s.hL = 1.2 + (s.hL - 1.2) * f; }
  }
  // (2OH: a rest of rock border too short for a rock to stand on it, next to open land, would be a wall nobody sees: it opens as well)
  for (const side of [1, -1] as const) { const rock = (q: Sample | undefined) => !!q && !!(side > 0 ? q.rockR : q.rockL); for (let i = 0; i < n;) { if (!rock(S[i])) { i++; continue; } let e = i; while (e < n && rock(S[e])) e++; const near = (a: number, d: number) => { for (let k = 0; k < 3; k++) if (S[a + d * k] && isFree(S[a + d * k], side)) return true; return false; }; if (e - i < 8 && (near(i - 1, -1) || near(e, 1))) for (let k = i; k < e; k++) { const q = S[k]; if (side > 0) { q.freeR = true; q.rockR = false; q.hR = 0; } else { q.freeL = true; q.rockL = false; q.hL = 0; } } i = e; } }
}

/** All roads in a grid: how near is another stretch? */
function otherRoads(td: TrackData) {
  const cell = 48, grid = new Map<number, { x: number; z: number; hw: number; at: number; path: number }[]>(), key = (a: number, b: number) => a * 100003 + b;
  for (const p of td.paths) { if (p.alt === 'river') continue; for (let i = 0; i < p.samples.length; i += 3) { const s = p.samples[i], k = key(Math.floor(s.x / cell), Math.floor(s.z / cell)); let l = grid.get(k); if (!l) grid.set(k, l = []); l.push({ x: s.x, z: s.z, hw: s.hw, at: i, path: p.id }); } }
  const n = td.main.samples.length;
  return (x: number, z: number, i: number, own: number) => {
    let best = 1e9; const a = Math.floor(x / cell), b = Math.floor(z / cell);
    for (let u = -2; u <= 2; u++) for (let v = -2; v <= 2; v++) for (const q of grid.get(key(a + u, b + v)) ?? []) { if (q.path === 0) { let d = Math.abs(q.at - i); if (td.main.closed) d = Math.min(d, n - d); if (d < own) continue; } best = Math.min(best, Math.hypot(q.x - x, q.z - z) - q.hw); }
    return best;
  };
}

/** Measures both sides of the main road. `why`: filled with the reason per row, for the tool. */
export function measureLand(td: TrackData, probe: LandProbe, why?: [EndReason[], EndReason[]]): [Apron, Apron] {
  const S = td.main.samples, n = S.length, closed = td.main.closed, rows = Math.ceil((n - 1) / APRON_ROW) + 1, near = otherRoads(td), at = (i: number) => S[closed ? ((i % n) + n) % n : Math.max(0, Math.min(n - 1, i))];
  return ([-1, 1] as const).map((side, k) => {
    const rise = new Float32Array(rows * COLS), wet = new Uint8Array(rows * COLS), raw = new Float32Array(rows);
    for (let r = 0; r < rows; r++) {
      const i = Math.min(n - 1, r * APRON_ROW), s = S[i], top = edgeTop(s, side); let last = top, end: EndReason = 'max', reach = APRON_MAX, over = false;
      if (shut(s, side) || (!probe.all && !isFree(s, side))) { if (why) why[k][r] = 'shut'; continue; }
      let bend = 0; for (let q = -12; q <= 12; q += 3) bend = Math.max(bend, side * at(i + q).curv); const fold = bend > 1e-5 ? 0.82 / bend - s.hw : 1e9; // (inside a bend the lines across the road meet)
      for (let c = 0; c < COLS; c++) {
        const d = c * APRON_STEP, x = s.x + s.rx * side * (s.hw + d), z = s.z + s.rz * side * (s.hw + d), sea = c ? probe.water?.(i, side, d) ?? -Infinity : -Infinity, ground = c && !over ? probe.height(x, z) : top - 0.1, h = c === 0 ? top : Math.max(ground, sea) + 0.1, on = sea > ground ? 1 : 0;
        if (!over && c > 0) {
          const step = h - last, soft = on || wet[r * COLS + c - 1]; // (over a bank into the water or out of it: a slope, however short)
          const stop: EndReason | null = d > fold ? 'bend' : near(x, z, i, Math.ceil((s.hw + d) * 1.7 / 2) + 60) < 14 ? 'road' : step > (soft ? RISE + 1.4 : RISE) ? 'rise' : -step > (soft || c === 1 ? DROP + 2.5 : DROP) ? 'drop' : probe.blocked?.(x, z) ? 'solid' : null;
          if (stop) { over = true; end = stop; reach = Math.max(0, d - APRON_STEP); }
        }
        // (beyond the end the ground goes on level: a pod at the very limit must not be thrown up a wall)
        const q = r * COLS + c; rise[q] = over ? rise[q - 1] : h - top; wet[q] = over ? wet[q - 1] : on; if (!over) last = h;
      }
      raw[r] = reach; if (why) why[k][r] = end;
    }
    // nothing sticks into the way between two rows (the limit itself may have corners: a pod hits it, it is not led along it)
    const m = Float32Array.from(raw, (_, r) => Math.min(raw[Math.max(0, r - 1)], raw[r], raw[Math.min(rows - 1, r + 1)]));
    // strips too narrow or too short to fly on stay closed
    for (let r = 0; r < rows;) { if (m[r] <= 0.01) { r++; continue; } let e = r, top = 0; while (e < rows && m[e] > 0.01) top = Math.max(top, m[e++]); if (top < APRON_MIN || e - r < 8) m.fill(0, r, e); r = e; }
    const line = new Float32Array(rows * 2).fill(NaN), near4 = (r: number) => { for (let q = -4; q <= 4; q++) { const v = m[closed ? ((r + q) % rows + rows) % rows : Math.max(0, Math.min(rows - 1, r + q))]; if (v > 0) return true; } return false; };
    for (let r = 0; r < rows; r++) { if (!near4(r)) continue; const s = S[Math.min(n - 1, r * APRON_ROW)], o = side * Math.max(s.hw + m[r], side > 0 ? s.wallR : s.wallL); line[r * 2] = s.x + s.rx * o; line[r * 2 + 1] = s.z + s.rz * o; }
    return { rows, rise, wet, line, reach: Float32Array.from(S, (_, i) => { const u = i / APRON_ROW, r = Math.min(rows - 2, Math.floor(u)), f = Math.min(1, u - r); return m[r] + (m[r + 1] - m[r]) * f; }) };
  }) as [Apron, Apron];
}

/** Height of the ground against the road's edge, `out` metres beyond it. `u` = place along the road in samples. */
export function apronRise(a: Apron, u: number, out: number): number {
  const ru = Math.max(0, Math.min(a.rows - 1.001, u / APRON_ROW)), cu = Math.max(0, Math.min(COLS - 1.001, out / APRON_STEP)), r = Math.floor(ru), c = Math.floor(cu), f = ru - r, g = cu - c, k = r * COLS + c, h = a.rise;
  return (h[k] * (1 - g) + h[k + 1] * g) * (1 - f) + (h[k + COLS] * (1 - g) + h[k + COLS + 1] * g) * f;
}
const apronWet = (a: Apron, i: number, out: number) => a.wet[Math.min(a.rows - 1, Math.round(i / APRON_ROW)) * COLS + Math.min(COLS - 1, Math.max(0, Math.round(out / APRON_STEP)))] > 0;

/** Rows of the drawn river (river.ts, `riverRows`) and the basins of the road itself as a question: how high does the water stand here? */
export function riverProbe(reaches: readonly (readonly { path: number; i: number; side: 1 | -1; e0: number; e1: number; y: number }[])[], lakes?: readonly Sample[]): NonNullable<LandProbe['water']> {
  const at = new Map<number, { e0: number; e1: number; y: number }>(); for (const l of reaches) for (const q of l) if (q.path === 0) at.set(q.i * 2 + (q.side > 0 ? 1 : 0), q);
  return (i, side, d) => { const k = side > 0 ? 1 : 0, l = lakes?.[i]; if (l?.lake) return d <= (side > 0 ? l.lakeR ?? 0 : l.lakeL ?? 0) - 6 ? l.lakeY ?? -Infinity : -Infinity; for (const o of [0, 1, -1, 2, -2, 4, -4]) { const q = at.get((i + o) * 2 + k); if (q) return d >= q.e0 && d <= q.e1 ? q.y : -Infinity; } return -Infinity; };
}

/** A trunk, a rock, a post in the open land: solid within `r` metres round its middle */
export interface Solid { x: number; y: number; z: number; r: number; /** a fast pod goes through it (breakage/kitBreak.ts); `is` is told which obstacle it became */ breakable?: boolean; is?: (o: Obstacle) => void }
/** What a buckets map of obstacles gives plus what stands in the land. (Rocks that fall during a race are added to the first one, so it is asked every time.) */
class WithSolids extends Map<number, Obstacle[]> {
  private readonly memo = new Map<number, { n: number; list: Obstacle[] }>();
  constructor(private readonly own: Map<number, Obstacle[]>, private readonly more: Map<number, Obstacle[]>) { super(); }
  override get(k: number) { const a = this.own.get(k), b = this.more.get(k); if (!b) return a; if (!a) return b; let m = this.memo.get(k); if (!m || m.n !== a.length) this.memo.set(k, m = { n: a.length, list: [...a, ...b] }); return m.list; }
}

/** Is a place in the open land, `r` metres of it included? And does it belong to one of the islands of forest in it? Between them nothing stands that would stop a pod:
 *  trees and rocks all over the land made it a slalom, thirty-five to the kilometre on every straight line (measured 30.12.2026). */
export function openGrove(td: TrackData, aprons: [Apron, Apron]): { inside: (x: number, z: number, r?: number) => boolean; grove: (x: number, z: number) => boolean } {
  // (a map of fields four metres wide: it is asked for every tree and stone that looks for a place, some hundred thousand times)
  const F = 4, on = new Set<number>(), key = (x: number, z: number) => (Math.floor(x / F) + 32768) * 65536 + Math.floor(z / F) + 32768;
  td.main.samples.forEach((s, i) => { for (const k of [0, 1]) { const reach = aprons[k].reach[i], sd = k ? 1 : -1; if (reach > 0) for (let d = 0; d <= reach + 2; d += 2.8) { const o = sd * (s.hw + d); on.add(key(s.x + s.rx * o, s.z + s.rz * o)); } } });
  const inside = (x: number, z: number, r = 0) => { const q = Math.max(r, 2.2); return on.has(key(x, z)) || on.has(key(x + q, z)) || on.has(key(x - q, z)) || on.has(key(x, z + q)) || on.has(key(x, z - q)); };
  const h = (i: number, j: number) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); }, W = 46;
  // (one island per field of 46 m at most, a third of the fields has one, seven to eleven metres across to each side)
  const grove = (x: number, z: number) => { const a = Math.floor(x / W), b = Math.floor(z / W); for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) { const i = a + u, j = b + v; if (h(i, j) > 0.34) continue; const cx = (i + 0.25 + 0.5 * h(i + 7, j)) * W, cz = (j + 0.25 + 0.5 * h(i, j + 7)) * W; if ((x - cx) ** 2 + (z - cz) ** 2 < (7 + 4 * h(i + 3, j + 5)) ** 2) return true; } return false; };
  return { inside, grove };
}

/** metres between the end of the land and the walls of the physics */
export const BEHIND = 12;
/** The track as a person's pod meets it: the walls stand where the open land ends. Same samples, same numbering, so every index stays valid. */
export function openView(td: TrackData, aprons: [Apron, Apron] | null, solids: readonly Solid[] = []): TrackData {
  if (!aprons) return td;
  // (the walls of the physics stand BEHIND the end of the land, where landEdge.ts has missed a pod: they know one direction only, straight to the road)
  const spread = (a: Apron) => { const n = a.reach.length, out = new Float32Array(n); for (let i = 0; i < n; i++) { let v = 0; for (let k = -12; k <= 12; k += 2) v = Math.max(v, a.reach[td.main.closed ? ((i + k) % n + n) % n : Math.max(0, Math.min(n - 1, i + k))]); out[i] = v; } return out; };
  const [L, R] = aprons, wl = spread(L), wr = spread(R), main = td.main, paths: Path[] = td.paths.map(p => {
    if (p === main) return { ...p, apron: aprons, samples: p.samples.map((s, i) => { if (wl[i] <= 0 && wr[i] <= 0) return s; const q = { ...s }; if (wl[i] > 0) q.wallL = Math.max(s.wallL, s.hw + wl[i] + BEHIND); if (wr[i] > 0) q.wallR = Math.max(s.wallR, s.hw + wr[i] + BEHIND); return q; }) };
    if (p.alt !== 'river') return p;
    // The far shore of a river that can be flown is land as well: beyond it the pod belongs to the main road again, whose apron covers both.
    const n = p.samples.length, a = p.side > 0 ? R : L;
    return { ...p, samples: p.samples.map((s, i) => { const at = Math.round(p.mainFrom + (p.mainTo - p.mainFrom) * i / (n - 1)), m = main.samples[at], w = m?.stream, more = w ? a.reach[at] - (w.b - m.hw) : 0; if (!w || more < 3) return s; const q = { ...s }; if (p.side > 0) { q.openR = true; q.wallR = s.hw + more + BEHIND; } else { q.openL = true; q.wallL = s.hw + more + BEHIND; } return q; }) };
  });
  // solid things: only where a pod can come to them
  const S = main.samples, cell = 64, grid = new Map<number, number[]>(), key = (a: number, b: number) => a * 100003 + b; for (let i = 0; i < S.length; i += 2) { const k = key(Math.floor(S[i].x / cell), Math.floor(S[i].z / cell)), l = grid.get(k); if (l) l.push(i); else grid.set(k, [i]); }
  const more = new Map<number, Obstacle[]>(); let count = 0;
  for (const o of solids) {
    let best = -1, bd = 1e12; const a = Math.floor(o.x / cell), b = Math.floor(o.z / cell); for (let u = -2; u <= 2; u++) for (let v = -2; v <= 2; v++) for (const i of grid.get(key(a + u, b + v)) ?? []) { const d = (S[i].x - o.x) ** 2 + (S[i].z - o.z) ** 2; if (d < bd) { bd = d; best = i; } }
    if (best < 0) continue; const s = S[best], lat = (o.x - s.x) * s.rx + (o.z - s.z) * s.rz, out = Math.abs(lat) - s.hw, reach = (lat > 0 ? R : L).reach[best]; if (reach <= 0 || out < o.r + 1 || out - o.r > reach + 3) continue;
    const bk = Math.floor(best / 10), l = more.get(bk), q: Obstacle = { path: 0, idx: best, lat, r: o.r, kind: 4, x: o.x, y: o.y, z: o.z }; if (o.breakable) { q.breakable = true; o.is?.(q); } if (l) l.push(q); else more.set(bk, [q]); count++;
  }
  const byPath = count ? td.obstaclesByPath.map((m, i) => (i === 0 ? new WithSolids(m, more) : m)) : td.obstaclesByPath;
  return new Proxy(td, { get: (t, k) => (k === 'paths' ? paths : k === 'main' ? paths[0] : k === 'obstaclesByPath' ? byPath : Reflect.get(t, k)) });
}

const rivers = new WeakMap<Sample, Sample>();
/** The sample under a pod, for everything that looks at the ground: beside the road over water it is one of a river (spray, sound, waves instead of dust). */
export function groundUnder(view: TrackData, p: { path: number; idx: number; lat: number }): Sample | undefined {
  const path = view.paths[p.path], s = path?.samples[p.idx]; if (!s || !path.apron) return s; const out = Math.abs(p.lat) - s.hw; if (out <= 1 || !apronWet(path.apron[p.lat > 0 ? 1 : 0], p.idx, out)) return s;
  let q = rivers.get(s); if (!q) rivers.set(s, q = { ...s, surf: SURF.river, lake: true, roof: 0 }); return q;
}

export interface Flyer { path: number; idx: number; yaw: number; dead: number; pos: { x: number; y: number; z: number }; vel: { x: number; y: number; z: number } }
/** Where a pod is beside the main road, also while it flies over a river, which is a road of its own. Null: this path has no open land. */
export function besideRoad(p: Flyer, view: TrackData): { i: number; lat: number } | null {
  const path = view.main, own = view.paths[p.path]; if (!path.apron || !own) return null; const S = path.samples, n = S.length, wrap = (i: number) => (path.closed ? ((i % n) + n) % n : Math.max(0, Math.min(n - 1, i))); let i = p.idx;
  if (own !== path) { if (own.alt !== 'river') return null; const g = Math.round(own.mainFrom + (own.mainTo - own.mainFrom) * p.idx / (own.samples.length - 1)); let bd = 1e12; for (let k = -9; k <= 9; k++) { const q = S[wrap(g + k)], d = (q.x - p.pos.x) ** 2 + (q.z - p.pos.z) ** 2; if (d < bd) { bd = d; i = wrap(g + k); } } }
  const s = S[i]; return { i, lat: (p.pos.x - s.x) * s.rx + (p.pos.z - s.z) * s.rz };
}
/** a pod on land leaves the ground with at most this speed (m/s): a bank is a slope to climb, no ramp (at 110 m/s it threw a pod sixty metres up) */
const LIFT = 11;
/** Slows a pod on land: soft ground, and inside a bend so much that nobody is faster there than at the edge of the road. `vmax` = top speed of the pod. After every step
 *  of the physics, for pods flown by people. It never steers. */
export function landDrag(p: Flyer, view: TrackData, dt: number, vmax: number): void {
  if (p.dead > 0) return; const at = besideRoad(p, view); if (!at) return; const path = view.main, S = path.samples, n = S.length, wrap = (i: number) => (path.closed ? ((i % n) + n) % n : Math.max(0, Math.min(n - 1, i))), { i, lat } = at, s = S[i], sd = lat < 0 ? -1 : 1, out = Math.abs(lat) - s.hw; if (out <= 0.5) return;
  const a = path.apron![sd > 0 ? 1 : 0]; if (a.reach[i] <= 0) return;
  if (p.vel.y > LIFT && out > 3) { const over = p.vel.y - LIFT; p.vel.y = LIFT + over * Math.exp(-26 * dt); const v = Math.hypot(p.vel.x, p.vel.z); if (v > 30) { const f = 1 - Math.min(0.02, over * 0.0006); p.vel.x *= f; p.vel.z *= f; } } // (the climb costs way instead)
  let bend = 0, c = 0; for (let k = -8; k <= 8; k += 4) { bend += sd * S[wrap(i + k)].curv; c++; } bend /= c;
  const inner = bend > 1e-4 ? Math.max(0.5, (1 - bend * Math.abs(lat)) / Math.max(0.1, 1 - bend * s.hw)) : 1, soft = 1 - (apronWet(a, i, out) ? 0.03 : 0.13) * Math.min(1, out / 8), top = vmax * inner * soft, v = Math.hypot(p.vel.x, p.vel.z);
  // (a limit alone comes too late: a bend takes two seconds. So land also drags from the first metre, the more the shorter the way round is there)
  if (v > 24) { const f = Math.exp(-(0.6 * (1 - soft) + 3.9 * (1 - inner)) * dt) * (v > top ? (top + (v - top) * Math.exp(-1.25 * dt)) / v : 1); p.vel.x *= f; p.vel.z *= f; }
}

/** A place on the end of the land where nothing stands that a pod could crash into: `nx`, `nz` point outwards, `room` = how wide the land is there */
export interface LooseEnd { x: number; /** what a pod flies over there, land or water */ y: number; z: number; nx: number; nz: number; room: number; i: number; side: 1 | -1 }
/** Walks along the end of the land, a step every `gap` metres, and asks whether the land rises behind it. Level ground, water or a brink: a pod would hit thin air. */
export function looseEnds(td: TrackData, aprons: [Apron, Apron], height: (x: number, z: number) => number, gap: (room: number) => number): LooseEnd[] {
  const S = td.main.samples, out: LooseEnd[] = [];
  aprons.forEach((a, k) => {
    const side = k ? 1 as const : -1 as const; let left = 0;
    for (let r = 0; r + 1 < a.rows; r++) {
      const x0 = a.line[r * 2], z0 = a.line[r * 2 + 1], x1 = a.line[r * 2 + 2], z1 = a.line[r * 2 + 3]; if (!(x0 === x0 && x1 === x1)) { left = 0; continue; }
      const i = Math.min(S.length - 1, r * APRON_ROW), i1 = Math.min(S.length - 1, i + APRON_ROW), room = Math.max(a.reach[i], a.reach[i1]); if (room <= 0) { left = 0; continue; }
      const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz); if (L < 0.05) continue; let nx = dz / L, nz = -dx / L; const s = S[i], mx = (x0 + x1) / 2, mz = (z0 + z1) / 2; if ((mx - s.x) * nx + (mz - s.z) * nz < 0) { nx = -nx; nz = -nz; }
      const step = gap(room); for (let d = left; d < L; d += step) {
        left = d + step - L; const x = x0 + dx * d / L, z = z0 + dz * d / L, top = edgeTop(s, side), o = (x - s.x) * s.rx * side + (z - s.z) * s.rz * side - s.hw, here = Math.max(height(x, z), top + apronRise(a, i, Math.max(0, o)) - 1);
        if (height(x + nx * 3, z + nz * 3) - here > 1.9 || height(x + nx * 6, z + nz * 6) - here > 3.4) continue; // (a bank or a wall of rock: that is the end one sees)
        out.push({ x, y: here, z, nx, nz, room, i, side });
      }
    }
  });
  return out;
}

/** Ground under any point near the main road: the road, then the land or the water beside it, as the pods feel it. `hint` = a sample near by. */
export function landUnder(td: TrackData, aprons: [Apron, Apron]): (x: number, z: number, hint: number) => { y: number; i: number } {
  const S = td.main.samples, n = S.length, wrap = (i: number) => (td.main.closed ? ((i % n) + n) % n : Math.max(0, Math.min(n - 1, i)));
  return (x, z, hint) => {
    let i = wrap(Math.round(hint)), bd = (S[i].x - x) ** 2 + (S[i].z - z) ** 2; for (let go = 0; go < 60; go++) { let m = i; for (const k of [-8, -3, -1, 1, 3, 8]) { const j = wrap(i + k), d = (S[j].x - x) ** 2 + (S[j].z - z) ** 2; if (d < bd) { bd = d; m = j; } } if (m === i) break; i = m; }
    const s = S[i], lat = (x - s.x) * s.rx + (z - s.z) * s.rz, side = lat < 0 ? -1 : 1, out = Math.abs(lat) - s.hw; return { i, y: out <= 0 ? s.y + s.ramp - lat * s.bank : edgeTop(s, side) + apronRise(aprons[side > 0 ? 1 : 0], i, Math.min(out, APRON_MAX)) - 0.15 };
  };
}

/** Where markers of cloth show that the land is open: where it opens, where it closes, and every ninety metres between. They stand on dry ground, clear of everything else. */
export function landMarks(td: TrackData, aprons: [Apron, Apron], solids: readonly { x: number; z: number; r: number }[]): { x: number; y: number; z: number; yaw: number; i: number; k: number }[] {
  const S = td.main.samples, out: { x: number; y: number; z: number; yaw: number; i: number; k: number }[] = [], h = (a: number, b: number) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
  aprons.forEach((a, k) => {
    const side = k ? 1 : -1; for (let i = 0; i < S.length;) {
      if (a.reach[i] < 14) { i++; continue; } let e = i; while (e < S.length && a.reach[e] >= 14) e++;
      const n = Math.max(1, Math.round((e - i - 16) * 2 / 90)); if (e - i > 24) for (let q = 0; q <= n; q++) for (const o of [0, 5, -5, 10, -10]) {
        const at = Math.round(i + 8 + (e - i - 16) * q / n) + o, s = S[at]; if (!s || at < i || at >= e) continue; const d = 5.5 + 2.5 * h(at, k), x = s.x + s.rx * side * (s.hw + d), z = s.z + s.rz * side * (s.hw + d);
        if ([0, 4, 8].some(w => apronWet(a, at, w)) || solids.some(p => (p.x - x) ** 2 + (p.z - z) ** 2 < (p.r + 3.5) ** 2) || out.some(p => (p.x - x) ** 2 + (p.z - z) ** 2 < 625)) continue;
        out.push({ x, y: edgeTop(s, side) + apronRise(a, at, d) - 0.2, z, yaw: Math.atan2(s.rx * side, s.rz * side) - Math.PI / 2 + (h(at, 7) - 0.5) * 0.9, i: at, k: 0.95 + 0.3 * h(at, 3) }); break;
      }
      i = e;
    }
  });
  return out;
}
