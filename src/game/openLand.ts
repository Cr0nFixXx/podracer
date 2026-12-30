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
//  - `guide` leads a pod back before the land ends and keeps a short cut over land from paying off.
// No three, no DOM: the checks in node use the same numbers as the game.
import { SURF } from './surfaces';
import type { Obstacle, Path, Sample, TrackData } from './trackBuilder';

/** One open stretch: laps fractions, side of the road */
export type FreeDef = [from: number, to: number, side: 1 | -1];
/** metres between two columns, samples between two rows, widest apron */
export const APRON_STEP = 4, APRON_ROW = 4, APRON_MAX = 92;
const COLS = APRON_MAX / APRON_STEP + 1;
/** steepest rise and drop over one column (m): 40 degrees up, 49 degrees down */
const RISE = 3.4, DROP = 4.6;
/** the reach grows and shrinks by at most this much per metre of road (39 degrees): a pod is led back in time where the land closes */
const TAPER = 0.8;
/** below this a side counts as closed: nobody can fly on a strip that narrow */
export const APRON_MIN = 9;

export interface Apron { /** metres beyond the edge of the road, per sample */ reach: Float32Array; /** height against the edge of the road: rows × COLS */ rise: Float32Array; /** 1 = water carries the pod there */ wet: Uint8Array; rows: number }
export interface LandProbe { height: (x: number, z: number) => number; /** level of the river on this side, `d` metres beyond the edge; -Infinity: none */ water?: (i: number, side: number, d: number) => number; /** something wide and solid stands here */ blocked?: (x: number, z: number) => boolean; /** measure sides that are not in `TrackDef.free` as well (for the tool) */ all?: boolean }
/** Why the land ends where it ends (for the tool that looks for places to open) */
export type EndReason = 'max' | 'shut' | 'rise' | 'drop' | 'road' | 'bend' | 'solid';

const ss = (t: number) => { const u = Math.max(0, Math.min(1, t)); return u * u * (3 - 2 * u); };
/** height of the road's edge as `frameAt` gives it (camber and lip included) */
export const edgeTop = (s: Sample, side: number) => s.y + s.ramp - side * s.bank * s.hw + 0.26;
const isFree = (s: Sample, side: number) => !!(side > 0 ? s.freeR : s.freeL);
/** Can land open beside this sample at all? Built things keep their borders. */
const shut = (s: Sample, side: number) => !(s.surf > 0) || s.surf === SURF.deck || s.gap || s.zeroG || s.roof > 0 || !!s.bridge || !!s.underpass || s.ramp > 0 || (s.stream?.side !== side && (side > 0 ? s.openR : s.openL)) || ((side > 0 ? s.hR : s.hL) > 0 && !(side > 0 ? s.rockR : s.rockL));

/** Takes the rock border away where a course is open. Its ends come down to a kerb, as beside a river. */
export function freeSides(defs: readonly FreeDef[], S: Sample[]) {
  const n = S.length;
  for (const [from, to, side] of defs) {
    const a = Math.round(from * n), b = Math.round(to * n), R = side > 0;
    for (let i = Math.max(0, a); i <= Math.min(n - 1, b); i++) { const s = S[i]; if (shut(s, side)) continue; if (R) { s.freeR = true; s.rockR = false; s.hR = 0; } else { s.freeL = true; s.rockL = false; s.hL = 0; } }
    for (const [at, dir] of [[a, -1], [b, 1]]) for (let k = 1; k <= 18; k++) { const s = S[at + dir * k]; if (!s || isFree(s, side)) break; const f = ss((k - 2) / 16); if (R) { if (s.hR > 1.2) s.hR = 1.2 + (s.hR - 1.2) * f; } else if (s.hL > 1.2) s.hL = 1.2 + (s.hL - 1.2) * f; }
  }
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
    // nothing sticks into the way between two rows, and the limit runs along the road without corners
    const m = Float32Array.from(raw, (_, r) => Math.min(raw[Math.max(0, r - 1)], raw[r], raw[Math.min(rows - 1, r + 1)])), step = TAPER * APRON_ROW * 2;
    for (let pass = 0; pass < (closed ? 2 : 1); pass++) { for (let r = 0; r < rows; r++) { const p = r > 0 ? r - 1 : closed ? rows - 1 : r; m[r] = Math.min(m[r], m[p] + step); } for (let r = rows - 1; r >= 0; r--) { const p = r < rows - 1 ? r + 1 : closed ? 0 : r; m[r] = Math.min(m[r], m[p] + step); } }
    // strips too narrow or too short to fly on stay closed
    for (let r = 0; r < rows;) { if (m[r] <= 0.01) { r++; continue; } let e = r, top = 0; while (e < rows && m[e] > 0.01) top = Math.max(top, m[e++]); if (top < APRON_MIN || e - r < 8) m.fill(0, r, e); r = e; }
    return { rows, rise, wet, reach: Float32Array.from(S, (_, i) => { const u = i / APRON_ROW, r = Math.min(rows - 2, Math.floor(u)), f = Math.min(1, u - r); return m[r] + (m[r + 1] - m[r]) * f; }) };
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
export interface Solid { x: number; y: number; z: number; r: number }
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

/** The track as a person's pod meets it: the walls stand where the open land ends. Same samples, same numbering, so every index stays valid. */
export function openView(td: TrackData, aprons: [Apron, Apron] | null, solids: readonly Solid[] = []): TrackData {
  if (!aprons) return td;
  const [L, R] = aprons, main = td.main, paths: Path[] = td.paths.map(p => {
    if (p === main) return { ...p, apron: aprons, samples: p.samples.map((s, i) => { const l = L.reach[i], r = R.reach[i]; if (l <= 0 && r <= 0) return s; const q = { ...s }; if (l > 0) q.wallL = s.hw + l; if (r > 0) q.wallR = s.hw + r; return q; }) };
    if (p.alt !== 'river') return p;
    // The far shore of a river that can be flown is land as well: beyond it the pod belongs to the main road again, whose apron covers both.
    const n = p.samples.length, a = p.side > 0 ? R : L;
    return { ...p, samples: p.samples.map((s, i) => { const at = Math.round(p.mainFrom + (p.mainTo - p.mainFrom) * i / (n - 1)), m = main.samples[at], w = m?.stream, more = w ? a.reach[at] - (w.b - m.hw) : 0; if (!w || more < 3) return s; const q = { ...s }; if (p.side > 0) { q.openR = true; q.wallR = s.hw + more; } else { q.openL = true; q.wallL = s.hw + more; } return q; }) };
  });
  // solid things: only where a pod can come to them
  const S = main.samples, cell = 64, grid = new Map<number, number[]>(), key = (a: number, b: number) => a * 100003 + b; for (let i = 0; i < S.length; i += 2) { const k = key(Math.floor(S[i].x / cell), Math.floor(S[i].z / cell)), l = grid.get(k); if (l) l.push(i); else grid.set(k, [i]); }
  const more = new Map<number, Obstacle[]>(); let count = 0;
  for (const o of solids) {
    let best = -1, bd = 1e12; const a = Math.floor(o.x / cell), b = Math.floor(o.z / cell); for (let u = -2; u <= 2; u++) for (let v = -2; v <= 2; v++) for (const i of grid.get(key(a + u, b + v)) ?? []) { const d = (S[i].x - o.x) ** 2 + (S[i].z - o.z) ** 2; if (d < bd) { bd = d; best = i; } }
    if (best < 0) continue; const s = S[best], lat = (o.x - s.x) * s.rx + (o.z - s.z) * s.rz, out = Math.abs(lat) - s.hw, reach = (lat > 0 ? R : L).reach[best]; if (reach <= 0 || out < o.r + 1 || out - o.r > reach + 3) continue;
    const bk = Math.floor(best / 10), l = more.get(bk), q: Obstacle = { path: 0, idx: best, lat, r: o.r, kind: 4, x: o.x, y: o.y, z: o.z }; if (l) l.push(q); else more.set(bk, [q]); count++;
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
/** metres before the end of the open land over which a pod is turned back */
export const GUIDE_BAND = 30;
/** half the width of a pod with its engines: they touch the end of the land before its middle does */
const WINGS = 7.5;
/** Leads a pod back to the road before the land ends, and slows it on land: soft ground, and inside a bend so much that nobody is faster there than at the edge of
 *  the road. `vmax` = top speed of the pod. After every step of the physics, for pods flown by people. Returns how strongly it leads, 0 … 1. */
export function guide(p: Flyer, view: TrackData, dt: number, vmax: number): number {
  const path = view.main, A = path.apron, own = view.paths[p.path]; if (!A || p.dead > 0) return 0; const S = path.samples, n = S.length, wrap = (i: number) => (path.closed ? ((i % n) + n) % n : Math.max(0, Math.min(n - 1, i)));
  // (on a river the pod is on a road of its own: the place beside the main road is what counts there as well)
  let i = p.idx; if (own !== path) { if (own.alt !== 'river') return 0; const g = Math.round(own.mainFrom + (own.mainTo - own.mainFrom) * p.idx / (own.samples.length - 1)); let bd = 1e12; for (let k = -9; k <= 9; k++) { const q = S[wrap(g + k)], d = (q.x - p.pos.x) ** 2 + (q.z - p.pos.z) ** 2; if (d < bd) { bd = d; i = wrap(g + k); } } }
  const s = S[i], lat = (p.pos.x - s.x) * s.rx + (p.pos.z - s.z) * s.rz, sd = lat < 0 ? -1 : 1, out = Math.abs(lat) - s.hw; if (out <= 0.5) return 0;
  const a = A[sd > 0 ? 1 : 0], reach = a.reach[i]; if (reach <= 0) return 0;
  // speed
  let bend = 0, c = 0; for (let k = -8; k <= 8; k += 4) { bend += sd * S[wrap(i + k)].curv; c++; } bend /= c;
  const inner = bend > 1e-4 ? Math.max(0.5, (1 - bend * Math.abs(lat)) / Math.max(0.1, 1 - bend * s.hw)) : 1, soft = 1 - (apronWet(a, i, out) ? 0.03 : 0.13) * Math.min(1, out / 8), top = vmax * inner * soft, v = Math.hypot(p.vel.x, p.vel.z);
  // (a limit alone comes too late: a bend takes two seconds. So land also drags from the first metre, the more the shorter the way round is there)
  if (v > 24) { const f = Math.exp(-(0.55 * (1 - soft) + 3.4 * (1 - inner)) * dt) * (v > top ? (top + (v - top) * Math.exp(-1.25 * dt)) / v : 1); p.vel.x *= f; p.vel.z *= f; }
  // way back: the limit of the next second counts, not the one beside
  const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw), along = fx * s.tx + fz * s.tz, dir = along < 0 ? -1 : 1, away = (fx * s.rx + fz * s.rz) * sd; let room = reach - out - WINGS;
  for (const k of [0.2, 0.4, 0.6, 0.8, 1]) { const far = v * 0.85 * k, j = wrap(i + Math.round(dir * far * Math.abs(along) / 2)); room = Math.min(room, a.reach[j] + S[j].hw - Math.abs(lat) - WINGS - away * far - Math.max(0, -bend) * far * far * 0.5); } // (on the outside of a bend the road turns away from under a pod that flies straight on)
  if (room >= GUIDE_BAND) return 0; const t = ss(1 - room / GUIDE_BAND), want = Math.atan2(s.tx * dir - s.rx * sd * 0.8 * t, s.tz * dir - s.rz * sd * 0.8 * t); let turn = want - p.yaw; turn = Math.atan2(Math.sin(turn), Math.cos(turn));
  const most = 3 * t * dt, dy = Math.max(-most, Math.min(most, turn)); p.yaw += dy; const co = Math.cos(dy), si = Math.sin(dy), vx = p.vel.x; p.vel.x = vx * co + p.vel.z * si; p.vel.z = p.vel.z * co - vx * si; return t;
}
