// ===== What stands in the desert of Tatooine (remake, 2026-12-28) =====
// Three courses, three stories, no part on two of them that is seen from the road at the same size: the wreck of an ore freighter on the
// Boonta-Kessel, the town round the Mos-Espa-Arena, the storm watch along the Dünenpass. All designs are our own (tools/blender/tatooine.py).
// Where everything stands follows from the track alone (`landOf`), so that rocks, animals and stories can keep clear of it. Look only: nothing
// here stands on a road, the ribs of the freighter have their feet beside it.
import * as THREE from 'three/webgpu';
import { desertDetail } from '../desertDetail';
import { kitGeometry, kitPart } from '../kits';
import { gorgeMarks } from '../gorgeMarks';
import { shortcutLining } from '../shortcutLining';
import { TUNNEL_SHOULDER, type Sample, type TrackData } from '../trackBuilder';
import { beside, h2, LEFT, overRoad, PI, reach, RIGHT, type Input, type Place } from './shared';

interface Spot { part: string; /** sample of the main road it stands beside */ i?: number; x: number; z: number; yaw: number; k: number; /** metres it keeps free */ r: number; sink?: number; /** leans forward, to the side */ lean?: number; roll?: number; /** height of the road where it belongs to one */ y?: number; /** half its length, for something that lies on the land instead of standing on one spot */ half?: number; /** height it stands at once there is land (`settleLand`) */ base?: number; /** no ground near its place carries it */ gone?: boolean }
const seen = new WeakMap<TrackData, Spot[]>();
const COURSES = ['boonta', 'mosespa', 'dunepass'];
export const onTatooine = (td: TrackData) => COURSES.includes(td.def.id);

export function landOf(td: TrackData): Spot[] {
  let out = seen.get(td); if (out) return out; out = []; seen.set(td, out); if (!onTatooine(td)) return out;
  const all = out, S = td.main.samples, N = S.length, W = (i: number) => S[td.main.closed ? ((Math.round(i) % N) + N) % N : Math.max(0, Math.min(N - 1, Math.round(i)))], roads = td.paths.flatMap(p => p.samples.filter((_, i) => i % 4 === 0));
  /** metres to the nearest road edge */
  const gap = (x: number, z: number) => { let d = 1e9; for (const s of roads) d = Math.min(d, Math.hypot(s.x - x, s.z - z) - s.hw); return d; };
  const calm = (s: Sample) => !s.gap && !s.roof && !s.bridge && !s.underpass && s.ramp === 0 && !s.openL && !s.openR && !s.lake && !s.canyon, free = (x: number, z: number, r: number) => all.every(o => Math.hypot(o.x - x, o.z - z) > (o.r + r) * 0.92);
  /** puts a part `off` metres beside the road edge at `f` of the course, further out if there is no room; it looks at the road unless told otherwise */
  const put = (part: string, f: number, side: number, off: number, k: number, r: number, o: Partial<Spot> & { turn?: number; along?: boolean } = {}) => {
    const i = Math.round(f * N), s = W(i); for (let more = 0; more < 150; more += 12) {
      const p = beside(s, side * (s.hw + off + more)); if (gap(p.x, p.z) < r + 5 || !free(p.x, p.z, r)) continue;
      const yaw = o.along ? Math.atan2(s.tx, s.tz) : Math.atan2(-side * s.rx, -side * s.rz); all.push({ part, i, ...p, yaw: yaw + (o.turn ?? 0), k, r, sink: o.sink, lean: o.lean, roll: o.roll }); return true;
    } return false;
  };
  /** something long beside the road, clear over its whole length */
  const lay = (part: string, i0: number, side: number, off: number, k: number, half: number, wide: number, turn: number, o: Partial<Spot> = {}) => {
    for (let more = 0; more < 220; more += 14) { const s = W(i0), p = beside(s, side * (s.hw + off + more)), yaw = Math.atan2(s.tx, s.tz) + turn, ok = [-1, -0.5, 0, 0.5, 1].every(u => gap(p.x + Math.sin(yaw) * half * u, p.z + Math.cos(yaw) * half * u) > wide + 4); if (ok && free(p.x, p.z, half * 0.8)) { all.push({ part, i: i0, ...p, yaw, k, r: half * 0.8, half, ...o }); return true; } } return false;
  };
  /** the straightest open stretch of `len` samples between two places */
  const straight = (a: number, b: number, len: number) => { let best = -1, least = 1e9; for (let i = Math.round(a * N); i < b * N - len; i += 6) { let bend = 0; for (let j = 0; j <= len; j += 4) { const s = W(i + j); bend = Math.max(bend, calm(s) ? Math.abs(s.curv) * 400 + Math.max(0, s.hw - 40) * 0.1 : 1e6); } if (bend < least) { least = bend; best = i; } } return least < 1e5 ? best : -1; };
  /** a group of parts around a place, the big ones first */
  const cluster = (f: number, wide: number, side: number, near: number, deep: number, list: [string, number, number, number][], seed: number) => { let n = 0; for (const [part, count, k, r] of list) for (let c = 0; c < count; c++, n++) put(part, f + (h2(n, seed) - 0.5) * wide, side || (n % 2 ? 1 : -1), near + r + deep * h2(n, seed + 3) ** 1.4, k * (0.88 + 0.26 * h2(n, seed + 5)), r * k, { turn: (h2(n, seed + 7) - 0.5) * 1.1 }); };

  if (td.def.id === 'boonta') {
    // the freighter came down along the road: stern, ribs of the middle ship over the road, bow
    const LEN = 168, i0 = Math.max(straight(0.7, 0.81, LEN), 0) || straight(0.44, 0.56, LEN);
    if (i0 > 0) {
      for (let k = 0; k < 7; k++) { const s = W(i0 + 14 + k * 23); if (!calm(s)) continue; all.push({ part: k === 2 || k === 5 ? 'rippe2' : 'rippe', i: i0 + 14 + k * 23, x: s.x, z: s.z, y: s.y - s.hw * Math.abs(s.bank) * 0.5 - 0.6 * k, yaw: Math.atan2(s.tx, s.tz) + (h2(k, 4) - 0.5) * 0.1 + (k % 2 ? PI : 0), k: (s.hw + 9.5) / 36, r: 0, roll: (h2(k, 9) - 0.5) * 0.07 }); }
      lay('bug', i0 + LEN + 78, 1, 74, 1.75, 118, 46, 0.32, { sink: 7, lean: -0.05, roll: 0.1 }); for (const [di, sd, t] of [[-66, -1, -0.38], [-66, 1, 0.3], [-110, -1, -0.2], [-110, 1, 0.2], [-30, -1, -0.3], [40, -1, -0.5], [120, -1, 0.4]] as const) if (lay('heck', i0 + di, sd, 60, 1.55, 58, 44, t, { sink: 8, lean: 0.07, roll: -0.12 })) break;
      cluster((i0 + 90) / N, 0.05, 0, 5, 50, [['schrott', 8, 1, 14], ['glocke', 3, 1, 11]], 11);
    }
    cluster(0.075, 0.045, 0, 5, 46, [['glocke', 3, 1.1, 11], ['schrott', 9, 1.1, 14], ['kuppel_a', 2, 1, 16]], 21); cluster(0.33, 0.05, 0, 5, 70, [['nebelharfe', 20, 1.6, 5], ['kuppel_a', 3, 1.05, 16]], 31);
    cluster(0.475, 0.03, -1, 8, 50, [['kuppel_b', 1, 1.1, 27], ['kuppel_a', 3, 1, 16], ['nebelharfe', 5, 1.4, 5]], 41); cluster(0.955, 0.045, 0, 8, 70, [['block_b', 1, 0.8, 34], ['turm', 2, 1.15, 16], ['klipper', 3, 1.25, 20], ['kuppel_b', 2, 1.1, 27], ['kuppel_a', 9, 1.05, 16], ['nebelharfe', 9, 1.4, 5]], 51); cluster(0.6, 0.03, 0, 6, 60, [['nebelharfe', 8, 1.5, 5], ['schrott', 3, 1, 14], ['kuppel_a', 2, 1, 16]], 57);
    // (2KZI: two places that tell a story, where nothing stood and where one sees them from the road (looked at one by one, what a wall hid was left out). They come last, so that everything before them stays where it was. `sink: -3`: they
    // stand on a table of rock of their own, or the ledges of the canyon would hide them)
    for (const [n, f, sd, k] of [['tiefbrunnen', 0.0642, 1, 1.2], ['zerlegeplatz', 0.4983, 1, 1.25], ['tiefbrunnen', 0.5073, -1, 1.25], ['zerlegeplatz', 0.91, -1, 1.2]] as const) put(n, f, sd, 8, k, 17 * k, { sink: -3 });
  } else if (td.def.id === 'mosespa') {
    // the town comes right up to the road: arcades along the edge (`arcades`), courtyard houses behind them, landing towers over the roofs
    for (const [f, w, n, seed] of [[0.945, 0.075, 15, 61], [0.045, 0.055, 10, 71]] as const) cluster(f, w, 0, 16, 46, [['block_a', (n >> 1) + 2, 0.95, 24], ['block_b', ((n + 1) >> 1) + 2, 0.95, 24], ['turm', 3, 1.45, 14], ['kuppel_b', 2, 1.35, 26], ['kuppel_a', 8, 1.15, 16], ['nebelharfe', 6, 1.6, 5]], seed);
    for (const [f, sd] of [[0.88, 1], [0.8855, 1], [0.88, -1], [0.8855, -1]] as const) put('tribuene', f, sd, 19, 1.02, 15, { turn: PI });
    cluster(0.1515, 0.014, 1, 7, 34, [['turm', 1, 1.25, 15], ['kuppel_a', 2, 0.95, 15], ['nebelharfe', 4, 1.35, 5]], 83); // (a landing place in a bay of the ledge)
    cluster(0.84, 0.05, 0, 9, 60, [['klipper', 6, 1.35, 21], ['turm', 2, 1.3, 15], ['kuppel_a', 4, 1, 16], ['nebelharfe', 6, 1.5, 5]], 81); cluster(0.255, 0.035, 0, 8, 50, [['block_b', 1, 0.8, 33], ['kuppel_b', 1, 1.1, 27], ['kuppel_a', 6, 1.05, 16], ['nebelharfe', 8, 1.5, 5]], 91);
    cluster(0.415, 0.035, 0, 8, 50, [['block_a', 1, 0.8, 33], ['kuppel_a', 6, 1.1, 16], ['klipper', 2, 1.3, 21], ['nebelharfe', 9, 1.5, 5]], 101); cluster(0.755, 0.035, 0, 8, 56, [['block_b', 2, 0.85, 33], ['turm', 1, 1.2, 15], ['kuppel_a', 6, 1.05, 16], ['nebelharfe', 6, 1.5, 5]], 111);
    for (const [n, f, sd, k] of [['tonwerk', 0.2266, -1, 1.2], ['windorgel', 0.369, 1, 1.2], ['tonwerk', 0.385, -1, 1.25]] as const) put(n, f, sd, 8, k, 16 * k, { sink: -3 }); // (2KZI)
  } else {
    for (let n = 0; n < 17; n++) { const f = 0.035 + n * 0.0575 + (h2(n, 3) - 0.5) * 0.02, sd = n % 2 ? 1 : -1; put('pylon', f, sd, 27 + 30 * h2(n, 5), 0.95 + 0.4 * h2(n, 7), 19, { along: true, turn: (sd > 0 ? 0 : PI) + (h2(n, 9) - 0.5) * 0.5, ...(n % 5 === 3 ? { lean: 0.16, roll: 0.12, sink: 9 } : {}) }); }
    lay('pflug', Math.round(0.255 * N), -1, 44, 1.5, 50, 24, 0.4, { sink: 3.5, roll: 0.06 }); lay('pflug', Math.round(0.67 * N), 1, 48, 1.5, 50, 24, -0.5, { sink: 5, lean: -0.07 }); cluster(0.67, 0.035, -1, 8, 50, [['kuppel_a', 5, 1.05, 16], ['nebelharfe', 7, 1.5, 5], ['turm', 1, 1.05, 20]], 121); cluster(0.26, 0.03, 0, 6, 50, [['schrott', 5, 1, 14]], 131); cluster(0.45, 0.03, 0, 8, 60, [['kuppel_a', 3, 1, 16], ['nebelharfe', 6, 1.5, 5]], 137); cluster(0.93, 0.03, 0, 9, 50, [['klipper', 2, 1.3, 21], ['kuppel_a', 4, 1, 16]], 141);
    for (const [n, f, sd, k] of [['sturmbunker', 0.2052, -1, 1.2], ['sandzug', 0.1758, 1, 1.25], ['sandzug', 0.3795, 1, 1.3], ['sturmbunker', 0.335, -1, 1.2], ['sandzug', 0.9056, -1, 1.25], ['sturmbunker', 0.872, -1, 1.2]] as const) put(n, f, sd, 7, k, 17 * k, n === 'sandzug' ? {} : { sink: -3 }); // (2KZI; the train got stuck in the sand, it has no table)
  }
  return out;
}
/** The spots of `landOf` are laid out on the plan of the course, before there is any land. This looks for ground that carries the WHOLE foot of each
 *  of them, at its place or as near to it as possible, and gives it the height its foundation can bridge. (2KZ: five points under the middle used to
 *  decide. Beside a canyon half a house, a mast or the bow of the freighter stood over the edge, up to 68 m above the ground.) */
export function settleLand(td: TrackData, land: (x: number, z: number) => number, edgeDist: (x: number, z: number) => number): { moved: number; gone: number } {
  const all = landOf(td); let moved = 0, gone = 0;
  for (const s of all) {
    if (s.y !== undefined || s.r <= 0 || s.base !== undefined) continue; const K = kitPart(s.part); if (!K) continue; if (!K.geometry.boundingBox) K.geometry.computeBoundingBox();
    const b = K.geometry.boundingBox!, dz = s.part === 'bug' ? -62 : s.part === 'heck' ? -34 : 0, x0 = b.min.x * s.k * 0.94, x1 = b.max.x * s.k * 0.94, z0 = (b.min.z + dz) * s.k * 0.96, z1 = (b.max.z + dz) * s.k * 0.96, wide = Math.max(x1 - x0, z1 - z0), deep = /^(block|kuppel|turm|zeile|hof|zerlegeplatz|tiefbrunnen|tonwerk|windorgel|sturmbunker)/.test(s.part) ? Math.max(0, -b.min.y * s.k - 0.35 + Math.min(0, s.sink ?? 0)) : 0 /* (masts, sails and wrecks have pegs in the ground, not a foundation) */, limit = deep + (s.half ? 8 : 0.6 + wide * 0.03);
    const ask = (x: number, z: number, yaw: number) => { const c = Math.cos(yaw), q = Math.sin(yaw), G = s.half ? 8 : 5; let lo = 1e9, hi = -1e9, near = 1e9; for (let i = 0; i <= G; i++) for (let j = 0; j <= 4; j++) { const w = z0 + (z1 - z0) * i / G, u = x0 + (x1 - x0) * j / 4, X = x + u * c + w * q, Z = z - u * q + w * c, y = land(X, Z); if (y < lo) lo = y; if (y > hi) hi = y; if (i % G === 0 || j % 4 === 0) near = Math.min(near, edgeDist(X, Z)); } return { lo, hi, near }; };
    let best: { x: number; z: number; yaw: number; lo: number; hi: number; bad: number } | undefined;
    search: for (const d of [0, 6, 12, 18, 25, 34, 44, 56, 70, 88, 110]) for (let k = 0; k < (d ? 12 : 1); k++) for (const turn of s.half ? [0, 0.3, -0.3, 0.6, -0.6, 1, -1] : [0]) {
      const a = k * PI / 6 + d * 0.7, x = s.x + Math.cos(a) * d, z = s.z + Math.sin(a) * d; if (d && !all.every(o => o === s || o.gone || o.r <= 0 || Math.hypot(o.x - x, o.z - z) > (o.r + s.r) * 0.86)) continue;
      const q = ask(x, z, s.yaw + turn); if (q.near < 3) continue; const bad = Math.max(0, q.hi - q.lo - limit) + d * 0.04 + Math.abs(turn); if (!best || bad < best.bad) best = { x, z, yaw: s.yaw + turn, lo: q.lo, hi: q.hi, bad }; if (q.hi - q.lo <= limit) break search;
    }
    if (!best || best.hi - best.lo > limit * 1.5 + 2.5) { s.gone = true; s.r = 0; gone++; continue; }
    if (best.x !== s.x || best.z !== s.z || best.yaw !== s.yaw) moved++; s.x = best.x; s.z = best.z; s.yaw = best.yaw; s.base = best.lo + Math.min(best.hi - best.lo, deep);
  }
  return { moved, gone };
}

export interface Hanger { i: number; n: number; side: 1 | -1; seed: number }
const hung = new WeakMap<TrackData, Hanger[]>();
/** What hangs between the walls of the narrowest canyons, one kind per course: the wreck across the gorge, the sails of the shade market, the
 *  mills of the pass. The places follow from the track alone, so that the checks and the stories know them without a world. */
export function hangers(td: TrackData): Hanger[] {
  let out = hung.get(td); if (out) return out; out = []; hung.set(td, out); if (!onTatooine(td)) return out;
  const S = td.main.samples, N = S.length, open = (s: Sample) => !s.roof && !s.bridge && !s.underpass && !s.gap, L = (s: Sample) => s.hL > 14 && !s.rockL, R = (s: Sample) => s.hR > 14 && !s.rockR, both = (i: number) => { const s = S[((i % N) + N) % N]; return open(s) && L(s) && R(s); };
  if (td.def.id === 'boonta') { let at = -1, most = 5; for (const [a, b] of [[0.105, 0.122], [0.856, 0.886], [0.138, 0.156]]) for (let i = Math.round(a * N); i < b * N; i += 3) { let n = 0; for (let j = -18; j <= 18; j += 4) if (both(i + j)) n++; if (n > most) { most = n; at = i; } } if (at >= 0) out.push({ i: at, n: 0, side: 1, seed: 1 }); } else if (td.def.id === 'mosespa') {
    for (const [a, b, seed] of [[0.4385, 0.4545, 5], [0.521, 0.543, 9], [0.566, 0.606, 13]] as const) for (let i = Math.round(a * N), n = 0; i < b * N; i += 6 + Math.round(7 * h2(n, seed)), n++) if (both(i)) out.push({ i, n, side: 1, seed });
  } else { let last = -1e9, n = 0; for (let i = 20; i < N - 20; i += 4) { if (i - last < 44 + 62 * h2(n, 3)) continue; const free = (k: number, side: number) => { const s = S[i + k]; return open(s) && (side > 0 ? R(s) : L(s)); }, ok = (side: number) => [-8, -4, 0, 4, 8].every(k => free(k, side)), first = n % 2 ? LEFT : RIGHT, side = ok(first) ? first : ok(-first) ? -first : 0; if (!side) continue; out.push({ i, n, side: side as 1 | -1, seed: 3 }); last = i; n++; } }
  return out;
}
/** samples of the main road where the courses of the desert have something of their own to look at */
export const landMarks = (td: TrackData): number[] => [...hangers(td).map(h => h.i), ...landOf(td).filter(s => s.i !== undefined && s.k * (s.r || 20) > 12).map(s => s.i!)];
/** The arcades of Mos Espa: one bay of 24 m each, from sample `i` to `i + 12`, on one side of the road. */
const rows = new WeakMap<TrackData, { i: number; side: number }[]>();
export function arcades(td: TrackData): { i: number; side: number }[] {
  let out = rows.get(td); if (out) return out; out = []; rows.set(td, out); if (td.def.id !== 'mosespa') return out;
  const S = td.main.samples, N = S.length, roads = td.paths.flatMap(p => p.samples.map((s, j) => ({ s, j, main: p === td.main })).filter((_, j) => j % 3 === 0)), fits = (i: number, side: number) => { for (let j = i; j <= i + 12; j++) { const s = S[(j + N) % N]; if (s.gap || s.roof || s.bridge || s.underpass || s.ramp || s.lake || s.canyon || s.openL || s.openR || Math.abs(s.curv) > 0.0045) return false; } const m = S[(i + 6) % N], p = beside(m, side * (m.hw + 8)), deep = [-5, 6, 17].flatMap(k => [3, 13, 23].map(u => { const c = S[((i + k) % N + N) % N]; return beside(c, side * (c.hw + u)); })); /* (2KZC: the houses are 21 m deep, and an end piece of 10 m may follow) */ return roads.every(q => (q.main && Math.min(Math.abs(q.j - i - 6), N - Math.abs(q.j - i - 6)) < 60) || (Math.hypot(q.s.x - p.x, q.s.z - p.z) > q.s.hw + 15 && deep.every(d => Math.hypot(q.s.x - d.x, q.s.z - d.z) > q.s.hw + 4))); };
  for (const [a, b] of [[0.902, 0.99], [0.0125, 0.074], [0.752, 0.768]]) for (const side of [-1, 1]) for (let i = Math.round(a * N); i + 12 <= b * N; i += 12) if (fits(i, side) && h2(i, side + 5) > 0.07) out.push({ i, side });
  return out;
}
/** where the arcades stand there is no edge of rock */
/** Bays that stand wall to wall, as one stretch of road: first and last sample. */
export function rowRuns(td: TrackData): { from: number; to: number; side: number }[] { const out: { from: number; to: number; side: number }[] = []; for (const side of [-1, 1]) for (const { i } of arcades(td).filter(a => a.side === side).sort((a, b) => a.i - b.i)) { const l = out[out.length - 1]; if (l && l.side === side && l.to === i) l.to = i + 12; else out.push({ from: i, to: i + 12, side }); } return out; }
export function builtUp(td: TrackData): (s: Sample, side: number) => boolean { const on = [new Set<Sample>(), new Set<Sample>()], S = td.main.samples; for (const { i, side } of arcades(td)) for (let j = i - 5; j <= i + 17; j++) on[side > 0 ? 1 : 0].add(S[((j % S.length) + S.length) % S.length]); return (s, side) => on[side > 0 ? 1 : 0].has(s); }
export const landPlaces = (td: TrackData): Place[] => landOf(td).filter(s => s.r > 0).map(s => ({ x: s.x, z: s.z, r: s.r }));

/** A vault lined with a drawn relief: `x` 0 … 60 of the part runs over the arch, `y` into the room, `z` along the road. */
function lining(o: Input, S: Sample[], ra: number, rb: number, part: string, holes: { i: number; lat: number; along: number; across: number }[], at: THREE.Vector3): THREE.BufferGeometry[] {
  const K = kitPart(part); if (!K || !o.arc) return []; const n = K.pos.length / 3, ARC = o.arc, last = ARC.length - 1, out: THREE.BufferGeometry[] = [], arc = (a: number) => { const q = Math.max(0, Math.min(last - 1e-6, a * last)), i = Math.floor(q), f = q - i; return [ARC[i][0] + (ARC[i + 1][0] - ARC[i][0]) * f, ARC[i][1] + (ARC[i + 1][1] - ARC[i][1]) * f]; };
  for (let from = ra + 1; from < rb - 3; from += 12) {
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), lat = new Float32Array(n), high = new Float32Array(n), along = new Float32Array(n);
    for (let v = 0; v < n; v++) {
      const a = Math.max(0, Math.min(1, K.pos[v * 3] / 60)), i = Math.min(rb - 0.01, from + K.pos[v * 3 + 2] / 2), j = Math.floor(i), f = i - j, A = S[j], B = S[Math.min(S.length - 1, j + 1)], m = (p: number, q: number) => p + (q - p) * f, Wd = m(A.hw, B.hw) + TUNNEL_SHOULDER, H = m(A.roof || B.roof, B.roof || A.roof);
      const [u0, v0] = arc(Math.max(0, a - 0.006)), [u1, v1] = arc(Math.min(1, a + 0.006)), [u, w] = arc(a); let tx = (u1 - u0) * Wd, ty = (v1 - v0) * H; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l; let nx = -ty, ny = tx; if (nx * -u * Wd + ny * (H * 0.45 - w * H) < 0) { nx = -nx; ny = -ny; }
      const d = K.pos[v * 3 + 1] + 0.42, x = u * Wd + nx * d, y = w * H + ny * d, rx = m(A.rx, B.rx), rz = m(A.rz, B.rz), bank = m(A.bank, B.bank), px = m(A.x, B.x) + rx * x, py = m(A.y + A.ramp, B.y + B.ramp) - x * bank + y, pz = m(A.z, B.z) + rz * x;
      pos[v * 3] = px - at.x; pos[v * 3 + 1] = py - at.y; pos[v * 3 + 2] = pz - at.z; lat[v] = x; high[v] = w; along[v] = from + K.pos[v * 3 + 2] / 2;
      const a1 = K.nor[v * 3], a2 = K.nor[v * 3 + 1], a3 = K.nor[v * 3 + 2], sx = tx * a1 + nx * a2, sy = ty * a1 + ny * a2; nor[v * 3] = rx * sx + A.tx * a3; nor[v * 3 + 1] = sy; nor[v * 3 + 2] = rz * sx + A.tz * a3;
    }
    const idx: number[] = []; for (let t = 0; t < K.idx.length; t += 3) {
      const [a, b, c] = [K.idx[t], K.idx[t + 1], K.idx[t + 2]]; if (Math.max(along[a], along[b], along[c]) > rb - 0.6) continue; const i = (along[a] + along[b] + along[c]) / 3, q = (lat[a] + lat[b] + lat[c]) / 3;
      if (high[a] > 0.5 && holes.some(h => ((i - h.i) / (h.along * 1.12)) ** 2 + ((q - h.lat) / (h.across * 1.12)) ** 2 < 1)) continue; idx.push(a, c, b);
    }
    out.push(kitGeometry({ pos, nor, uv: K.uv, tint: K.tint, mask: K.mask, idx: new Uint32Array(idx) }));
  }
  return out;
}

export class Umland {
  readonly group = new THREE.Group(); private readonly gone: { dispose(): void }[] = []; private readonly things: { m: THREE.Object3D; x: number; z: number; far: number }[] = []; private readonly rotors: { m: THREE.Object3D; speed: number; from: number }[] = [];
  constructor(o: Input, skylights: (ra: number, rb: number) => { i: number; lat: number; along: number; across: number }[]) {
    const { td, heightAt, edgeDist } = o, S = td.main.samples, N = S.length, G = this.group, solid = o.skins.solid; G.name = 'Umland'; if (!onTatooine(td)) return;
    const show = (g: THREE.BufferGeometry, name: string) => { const m = new THREE.Mesh(g, solid); m.name = name; m.castShadow = m.receiveShadow = true; G.add(m); return m; };
    for (const s of landOf(td)) {
      if (s.gone) continue; const K = kitPart(s.part); if (!K) continue; const m = show(K.geometry, s.part), r = Math.max(4, s.r * 0.55), g = s.y ?? s.base ?? (s.half ? [-0.8, -0.4, 0, 0.4, 0.8].reduce((t, u) => t + heightAt(s.x + Math.sin(s.yaw) * s.half! * u, s.z + Math.cos(s.yaw) * s.half! * u) / 5, 0) : Math.min(heightAt(s.x, s.z), heightAt(s.x + r, s.z), heightAt(s.x - r, s.z), heightAt(s.x, s.z + r), heightAt(s.x, s.z - r)) + 0.3);
      m.position.set(s.x, g - (s.sink ?? 0), s.z); m.rotation.set(s.lean ?? 0, s.yaw, s.roll ?? 0, 'YXZ'); m.scale.setScalar(s.k); if (s.part === 'bug') m.translateZ(-62 * s.k); if (s.part === 'heck') m.translateZ(-34 * s.k);
      this.things.push({ m, x: s.x, z: s.z, far: (430 + Math.max(K.size.x, K.size.y, K.size.z) * s.k * 15) ** 2 }); // (the walls of the canyon hide the rest)
    }
    for (const g of desertDetail({ td, spots: landOf(td).filter(s => !s.gone), heightAt, edgeDist, geometry: o.geometry })) { const m = show(g, 'Ausstattung'), c = g.boundingSphere!.center; this.gone.push(g); this.things.push({ m, x: c.x, z: c.z, far: 620 ** 2 }); } // (2KV)
    for (const g of shortcutLining(td, o.geometry)) { const m = show(g, 'Abkürzung'), c = g.boundingSphere!; this.gone.push(g); this.things.push({ m, x: c.center.x, z: c.center.z, far: (c.radius + 380) ** 2 }); }
    // the rows of the town: houses of rammed earth wall to wall, each end closed by a stepped buttress with a cistern (2KZC)
    { const edge = (k: number, side: number) => { const s = S[((k % N) + N) % N], p = beside(s, side * (s.hw + 0.7)); return new THREE.Vector3(p.x, s.y + s.ramp - side * s.hw * s.bank - 0.15, p.z); };
      /** a part of the row from `a` to `b` (its street side looks at the road), `long` metres in the model; `back`: it grows the other way */
      const set = (name: string, a: THREE.Vector3, b: THREE.Vector3, long: number, back = false) => { const K = kitPart(name); if (!K) return; const d = b.clone().sub(a), flat = Math.hypot(d.x, d.z), m = show(K.geometry, 'Zeile'); m.position.copy(back ? b : a); m.rotation.set(-Math.atan2(d.y, flat), Math.atan2(d.x, d.z), 0, 'YXZ'); m.scale.z = (back ? -1 : 1) * (Math.hypot(flat, d.y) / long + (back ? 0 : 0.004)); this.things.push({ m, x: a.x, z: a.z, far: 1900 ** 2 }); };
      for (const { i, side } of arcades(td)) { const a = edge(i, side), b = edge(i + 12, side), kind = ['zeile_a', 'zeile_c', 'zeile_b'][(Math.floor(i / 12) * 2 + (side > 0 ? 1 : 0) + (h2(i, 3) > 0.72 ? 1 : 0)) % 3]; if (side > 0) set(kind, b, a, 24); else set(kind, a, b, 24); }
      const open = (k: number, side: number) => { for (let q = 0; q <= 5; q++) for (const u of [2, 11, 21]) { const s = S[((k + q) % N + N) % N], p = beside(s, side * (s.hw + u)); if (s.gap || s.bridge || s.openL || s.openR || edgeDist(p.x, p.z) < 1.4) return false; } return true; };
      for (const { from, to, side } of rowRuns(td)) { if (open(to, side)) { if (side > 0) set('kopf', edge(to + 5, side), edge(to, side), 10, true); else set('kopf', edge(to, side), edge(to + 5, side), 10); } if (open(from - 5, side)) { if (side > 0) set('kopf', edge(from, side), edge(from - 5, side), 10); else set('kopf', edge(from - 5, side), edge(from, side), 10, true); } } }
    // One landmark per course that hangs between the walls of its narrowest canyon and is found nowhere else (`hangers`).
    const wall = overRoad(o.faceOf), seen2 = (m: THREE.Object3D, s: Sample, far: number) => this.things.push({ m, x: s.x, z: s.z, far: far ** 2 });
    /** where the walls stand `y` metres above the road, left and right of its middle */
    const span = (s: Sample, y: number): [number, number] => { const l = wall(s, LEFT), r = wall(s, RIGHT); return [-s.hw - (l ? reach(l, Math.min(y, l[l.length - 1] - 1)) : 6), s.hw + (r ? reach(r, Math.min(y, r[r.length - 1] - 1)) : 6)]; };
    for (const { i, n, side, seed } of hangers(td)) {
      const s = S[i];
      if (td.def.id === 'boonta') { // the stern of the freighter came down across the gorge and has been stuck there ever since
        const K = kitPart('heck'); if (!K) break; const w = span(s, 32), k = (w[1] - w[0] + 10) / 67, m = show(K.geometry, 'Wrackriegel'), p = beside(s, (w[0] + w[1]) / 2); m.position.set(p.x, s.y + s.ramp + 22.5 + 4 * k, p.z); m.rotation.set(-0.07, Math.atan2(s.rx, s.rz), 0.1, 'YXZ'); m.scale.setScalar(k); m.translateZ(-33.5 * k); seen2(m, s, 2600);
      } else if (td.def.id === 'mosespa') { // the shade market: sails from wall to wall over the road
        const y = (seed === 5 ? 27 : 21) + 16 * h2(n, seed + 1), w = span(s, y), K = kitPart(h2(n, seed + 2) > 0.45 ? 'segel_a' : 'segel_b'); if (!K) break; if (w[1] - w[0] > 78) continue; const p = beside(s, (w[0] + w[1]) / 2), m = show(K.geometry, 'Sonnensegel');
        m.position.set(p.x, s.y + s.ramp + y, p.z); m.rotation.set((h2(n, seed + 3) - 0.5) * 0.3, Math.atan2(s.tx, s.tz) + (h2(n, seed + 4) - 0.5) * 0.26 + (n % 2 ? PI : 0), (h2(n, seed + 5) - 0.5) * 0.16, 'YXZ'); m.scale.set((w[1] - w[0]) / 47, 1, 0.72 + 0.62 * h2(n, seed + 6)); seen2(m, s, 1500);
      } else { // the mills of the pass: upright rotors in the wind that the narrows squeeze out
        const arm = kitPart('klammarm'), rotor = kitPart('klammrad'), f = wall(s, side); if (!arm || !rotor) break; if (!f) continue; const k = 1 + 0.25 * h2(n, 5), y = Math.max(17, Math.min(21 + 7 * h2(n, 7), f[f.length - 1] - 20 * k)), lat = side * (s.hw + Math.max(reach(f, y), reach(f, Math.min(f[f.length - 1] - 1, y + 25 * k)) - 5)), p = beside(s, lat), dx = -side * s.rx, dz = -side * s.rz, h = s.y + s.ramp + y;
        const m = show(arm.geometry, 'Klammarm'); m.position.set(p.x, h, p.z); m.rotation.y = Math.atan2(-dz, dx); m.scale.setScalar(k); seen2(m, s, 1500);
        const q = show(rotor.geometry, 'Klammrad'); q.position.set(p.x + dx * 13 * k, h + 0.6 * k, p.z + dz * 13 * k); q.scale.setScalar(k); this.rotors.push({ m: q, speed: (1.3 + 0.9 * h2(n, 9)) * (n % 2 ? -1 : 1), from: 6 * h2(n, 11) }); seen2(q, s, 1500);
      }
    }
    // and something of its own for the gorge beside the main road (2KY)
    for (const k of gorgeMarks({ td, geometry: o.geometry, span, rim: s => { const l = wall(s, LEFT), r = wall(s, RIGHT); return l && r ? Math.min(l[l.length - 1], r[r.length - 1]) : 0; } })) { const m = show(k.geometry, k.name), c = k.geometry.boundingSphere!; this.gone.push(k.geometry); this.things.push({ m, x: c.center.x, z: c.center.z, far: (c.radius + 1100) ** 2 }); }
    // gates of start and finish
    for (const i of td.main.closed ? [td.startIdx] : [td.startIdx, td.finishIdx]) { const K = kitPart(`tor_${td.def.id}`), s = S[i]; if (!K) continue; const m = show(K.geometry, 'Tor'); m.position.set(s.x, s.y, s.z); m.rotation.y = Math.atan2(s.tx, s.tz); m.scale.set((s.hw + 2) / 38, 1, 1); }
    // marks along the open road, on the outside of bends and at uneven distances
    { const K = kitPart('poller'), list: THREE.Matrix4[] = [], q = new THREE.Quaternion(); if (K) { for (let i = 40, n = 0; i < N - 40; i += Math.abs(S[i].curv) > 0.0025 ? 11 + Math.round(5 * h2(n, 6)) : 26 + Math.round(38 * h2(n, 6)), n++) { const s = S[i], side = s.curv > 0.0015 ? -1 : s.curv < -0.0015 ? 1 : n % 2 ? 1 : -1, wall = side > 0 ? s.wallR : s.wallL; if (!(side > 0 ? s.rockR : s.rockL)) continue; const p = beside(s, side * (wall + 2.4 + 3 * h2(n, 8))); if (edgeDist(p.x, p.z) < 1.2 || heightAt(p.x, p.z) < s.y + s.ramp - side * s.hw * s.bank - 0.9) continue; q.setFromEuler(new THREE.Euler((h2(n, 1) - 0.5) * 0.34, h2(n, 2) * 6.28, (h2(n, 3) - 0.5) * 0.34)); list.push(new THREE.Matrix4().compose(new THREE.Vector3(p.x, Math.max(heightAt(p.x, p.z), s.y + s.ramp - side * s.hw * s.bank + 0.9), p.z), q, new THREE.Vector3(1.35, 1.35 + 0.5 * h2(n, 4), 1.35))); }
      const m = new THREE.InstancedMesh(K.geometry, solid, Math.max(1, list.length)); list.forEach((x, i) => m.setMatrixAt(i, x)); m.count = list.length; m.name = 'Streckenmarken'; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; G.add(m); this.gone.push(m); } }
    // tunnels: each of them something else
    let run = 0; for (let i = 0; i < N; i++) { const on = (s: Sample) => s.roof > 0 && s.tun !== 3; if (!on(S[i])) continue; const ra = i; while (i < N - 1 && on(S[i + 1])) i++; const rb = i, n = run++; if (rb - ra < 8) continue;
      const part = td.def.id === 'mosespa' ? (n % 3 === 2 ? '' : 'relief_stadt') : td.def.id === 'boonta' ? (n % 2 ? '' : 'relief_rumpf') : 'relief_sturm'; if (!part) continue;
      const at = new THREE.Vector3(S[ra].x, S[ra].y, S[ra].z), holder = new THREE.Group(); holder.position.copy(at); G.add(holder); for (const g of lining(o, S, ra, rb, part, skylights(ra, rb), at)) { const m = new THREE.Mesh(g, solid); m.name = 'Auskleidung'; m.receiveShadow = true; holder.add(m); this.gone.push(g); } }
  }
  update(eye: THREE.Vector3) { const now = performance.now() / 1000; for (const r of this.rotors) r.m.rotation.y = r.from + now * r.speed; for (const t of this.things) t.m.visible = (t.x - eye.x) ** 2 + (t.z - eye.z) ** 2 < t.far; }
  dispose() { for (const g of this.gone) g.dispose(); this.group.removeFromParent(); }
}
