// ===== What lies about, and why (plan step 2D, 2026-12-26) =====
// Every piece has a reason to lie where it lies: scree has come down a slope, driftwood was left by the water, spare parts belong to a store,
// splinters to the outside of a bend that has cost somebody a racer. This file says WHERE and WHAT, without three.js, so that the node checks
// can ask every piece for its reason. `storyPlaces.ts` builds the pieces, the stones come from the rock kit. Nothing here is solid.
import { DS, mulberry32, type Sample, type TrackData } from './trackBuilder';

export type LitterCause = 'slope' | 'water' | 'store' | 'bend';
export type LitterKind = 'stone' | 'log' | 'plank' | 'net' | 'drum' | 'crate' | 'rotor' | 'pipe' | 'panel' | 'shard' | 'strut';
export interface LitterSpot { cause: LitterCause; kind: LitterKind; x: number; z: number; /** largest measure, m */ size: number; yaw: number; /** 0 … 1, for whatever varies on it */ tint: number; /** 0 seen from close by, 1 from the middle distance, 2 from afar */ ring: 0 | 1 | 2 }
export interface LitterGround { land: (x: number, z: number) => number; /** nothing of a road within `margin` of the circle */ clear: (x: number, z: number, r: number, margin?: number) => boolean; /** level of open water of the world, or −1e9 */ sea: number }
export interface LitterStore { x: number; z: number; r: number; /** what is kept there */ kind: 'camp' | 'works' | 'pit' }

/** Seen up to so many metres, by ring. A piece is drawn while it is larger than a few pixels, not longer. */
export const LITTER_VIEW = [130, 330, 760] as const;
/** From these sizes on a piece belongs to the middle and the far ring (m). */
export const RING_FROM = [0, 0.75, 1.9] as const;
/** Land counts as the foot of a slope where it is flatter than the first and rises steeper than the second value `ABOVE` metres further up. */
export const FOOT = [0.5, 0.62] as const, ABOVE = 13;
/** Between these heights over the level of the water it leaves what it has carried (m): the sea has a swell of half a metre, a lake lies still. */
export const WASH = { sea: [0.5, 1.45], lake: [0.02, 0.6] } as const;
/** What each world's water leaves behind, and how much of it. */
const WATER: Record<string, [LitterKind[], number]> = { aquilaris: [['log', 'plank', 'net', 'drum', 'plank', 'log'], 0.34], jungle: [['log', 'log', 'plank', 'log'], 1], malastare: [['drum', 'log', 'pipe', 'plank'], 0.6], ice: [['plank', 'log', 'crate'], 0.35], crystal: [['plank', 'crate'], 0.25] };
const KEPT: Record<LitterStore['kind'], LitterKind[]> = { camp: ['drum', 'crate', 'crate', 'plank', 'panel'], works: ['pipe', 'drum', 'rotor', 'strut', 'crate', 'panel'], pit: ['rotor', 'crate', 'drum', 'panel', 'strut', 'pipe'] };
const SIZE: Record<LitterKind, [number, number]> = { stone: [0.3, 2.4], log: [1.8, 6.5], plank: [1.1, 2.8], net: [1.4, 2.6], drum: [0.9, 1.05], crate: [0.6, 1.2], rotor: [1.6, 2.6], pipe: [1.4, 3.4], panel: [0.7, 2.1], shard: [0.16, 0.9], strut: [0.6, 1.7] };
const ringOf = (size: number): 0 | 1 | 2 => (size >= RING_FROM[2] ? 2 : size >= RING_FROM[1] ? 1 : 0);

/** Clumps: 0 … 1, half of the land has next to nothing and some of it a lot. A soft noise of 90 m. */
export function clump(x: number, z: number, salt = 0): number {
  const u = x / 90 + salt * 7.31, v = z / 90 - salt * 3.77, i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, s = (t: number) => t * t * (3 - 2 * t);
  const h = (a: number, b: number) => { const q = Math.sin(a * 127.1 + b * 311.7 + salt * 17.3) * 43758.5453; return q - Math.floor(q); };
  const n = (h(i, j) * (1 - s(f)) + h(i + 1, j) * s(f)) * (1 - s(g)) + (h(i, j + 1) * (1 - s(f)) + h(i + 1, j + 1) * s(f)) * s(g);
  return Math.max(0, Math.min(1, (n - 0.42) / 0.42));
}
/** rise per metre along x and z, over ±`d` metres */
const rise = (g: LitterGround, x: number, z: number, d = 3): [number, number] => [(g.land(x + d, z) - g.land(x - d, z)) / (2 * d), (g.land(x, z + d) - g.land(x, z - d)) / (2 * d)];
/** How steep it is `ABOVE` metres further up from here. */
export function steepAbove(g: LitterGround, x: number, z: number): { here: number; above: number; ux: number; uz: number } {
  const [a, b] = rise(g, x, z), here = Math.hypot(a, b), l = here || 1, ux = a / l, uz = b / l, [c, d] = rise(g, x + ux * ABOVE, z + uz * ABOVE);
  return { here, above: Math.hypot(c, d), ux, uz };
}
/** level of the water next to a point: the lake a stretch of road crosses, or the sea of the world */
export const levelAt = (g: LitterGround, s: Sample): number => (s.lake ? s.lakeY ?? s.y : g.sea);

/** The sharpest bends, best first: where racers leave the road. */
export function hardBends(td: TrackData, most: number): { i: number; side: number }[] {
  const S = td.main.samples, N = td.N, W = (i: number) => S[td.main.closed ? ((i % N) + N) % N : Math.max(0, Math.min(N - 1, i))], out: { i: number; side: number; k: number }[] = [];
  const bend = (i: number) => { let k = 0; for (let j = -8; j <= 8; j += 4) k += W(i + j).curv; return k / 5; };
  for (let i = 40; i < N - 40; i += 6) { const k = bend(i), a = Math.abs(k); if (a < 0.0035 || a < Math.abs(bend(i - 6)) || a <= Math.abs(bend(i + 6))) continue; const s = W(i); if (s.roof > 0 || s.gap || s.bridge || s.zeroG || s.lake) continue; out.push({ i, side: k > 0 ? -1 : 1, k: a }); }
  const kept: { i: number; side: number; k: number }[] = []; for (const b of out.sort((p, q) => q.k - p.k)) if (kept.length < most && !kept.some(q => Math.abs(q.i - b.i) * DS < 260)) kept.push(b);
  return kept.map(({ i, side }) => ({ i, side }));
}

export function litterSpots(td: TrackData, g: LitterGround, seed: number, stores: LitterStore[], detail: number, taken: { x: number; z: number; r: number }[] = [], only: LitterCause[] = ['slope', 'water', 'store', 'bend']): LitterSpot[] {
  const S = td.main.samples, N = td.N, out: LitterSpot[] = [], W = (i: number) => S[td.main.closed ? ((i % N) + N) % N : Math.max(0, Math.min(N - 1, i))];
  let rnd = mulberry32(seed); /** (every reason throws its own dice: what one leaves out does not move the others) */ const asks = (c: LitterCause, k: number) => { rnd = mulberry32(seed + 7919 * k); return only.includes(c); };
  const share = Math.max(0.35, Math.min(1.35, detail)), between = (k: LitterKind, t: number) => SIZE[k][0] + (SIZE[k][1] - SIZE[k][0]) * t;
  const free = (x: number, z: number, r: number, own = -1) => g.clear(x, z, r, 0.8) && !taken.some((t, i) => i !== own && (t.x - x) ** 2 + (t.z - z) ** 2 < (t.r * 0.85 + r) ** 2);
  const put = (cause: LitterCause, kind: LitterKind, x: number, z: number, size: number, yaw: number, own = -1): boolean => { if (!free(x, z, size * 0.5, own)) return false; out.push({ cause, kind, x, z, size, yaw, tint: rnd(), ring: ringOf(size) }); return true; };

  // ---- scree at the foot of a slope: the small pieces stay high up, the big ones roll on
  if (asks('slope', 1)) for (let i = 0; i < N; i += 14) for (const side of [-1, 1]) {
    const s = W(i); if (s.roof > 0 || s.gap || s.lake || s.zeroG) continue;
    for (let off = 7 + rnd() * 9; off < 170; off += 13 + off * 0.12) {
      const lat = side * (s.hw + off), x = s.x + s.rx * lat, z = s.z + s.rz * lat, much = clump(x, z, 1); if (rnd() > much * 0.85 * share) continue;
      const q = steepAbove(g, x, z); if (q.here > FOOT[0] || q.above < FOOT[1]) continue;
      const n = Math.round((3 + 9 * much) * share);
      for (let k = 0; k < n; k++) { const t = Math.pow(rnd(), 2.4), along = (rnd() + rnd() - 1) * 13, down = 1 - 9 * t - 3 * rnd(), px = x + q.ux * down - q.uz * along, pz = z + q.uz * down + q.ux * along, e = steepAbove(g, px, pz); if (e.here > FOOT[0] || e.above < FOOT[1] * 0.8) continue; put('slope', 'stone', px, pz, between('stone', t), rnd() * 6.283); }
    }
  }
  // ---- what the water has left, along its edge and lying along it
  const [kinds, wet] = WATER[td.def.theme] ?? [[], 0];
  if (asks('water', 2) && kinds.length) for (let i = 0; i < N; i += 9) for (const side of [-1, 1]) {
    const s = W(i), level = levelAt(g, s); if (level < -1e8 || s.roof > 0) continue; const P = (off: number): [number, number] => { const lat = side * (s.hw + off); return [s.x + s.rx * lat, s.z + s.rz * lat]; };
    let last = g.land(...P(3)) - level;
    for (let off = 9; off < 190; off += 6) {
      const h = g.land(...P(off)) - level, was = last; last = h; if (was > 0 === h > 0) continue;
      let a = off - 6, b = off; for (let k = 0; k < 7; k++) { const m = (a + b) / 2; if (g.land(...P(m)) - level > 0 === was > 0) a = m; else b = m; }
      const [x, z] = P((a + b) / 2), much = clump(x, z, 2), [low, high] = WASH[td.def.theme === 'aquilaris' && !s.lake ? 'sea' : 'lake']; if (rnd() > much * wet * share) break;
      const [gx, gz] = rise(g, x, z, 2), l = Math.hypot(gx, gz) || 1, ux = gx / l, uz = gz / l; if (l > 0.9) break; // (a cliff keeps nothing)
      const n = Math.round((2 + 5 * much) * share); let big = true;
      for (let k = 0; k < n; k++) { const kind = big ? kinds[0] : kinds[Math.floor(rnd() * kinds.length)], t = big ? 0.55 + 0.45 * rnd() : Math.pow(rnd(), 1.6), along = (rnd() - 0.5) * 16, up = (low + (high - low) * (0.1 + 0.8 * rnd())) / Math.max(l, 0.07), px = x + ux * up - uz * along, pz = z + uz * up + ux * along, over = g.land(px, pz) - level; if (over < low || over > high) continue; if (put('water', kind, px, pz, between(kind, t), Math.atan2(-uz, ux) + (rnd() - 0.5) * 0.7)) big = false; }
      break;
    }
  }
  // ---- spare parts and stores around whoever needs them, fewer the further away
  if (asks('store', 3)) for (const q of stores) {
    const n = Math.round((q.kind === 'pit' ? 16 : 9) * share), own = taken.findIndex(t => Math.abs(t.x - q.x) + Math.abs(t.z - q.z) < 0.5), list = KEPT[q.kind]; let a = rnd() * 6.283, left = 0, kind: LitterKind = list[0];
    for (let k = 0; k < n; k++) {
      if (left-- <= 0) { a = rnd() * 6.283; left = 1 + Math.floor(rnd() * 3); kind = list[Math.floor(rnd() * list.length)]; } // (two to four of a kind stand together)
      const d = q.r * (0.86 + 0.1 * rnd()) + 1 + 9 * Math.pow(rnd(), 2), b = a + (rnd() - 0.5) * 3 / Math.max(4, d), x = q.x + Math.cos(b) * d, z = q.z + Math.sin(b) * d, [gx, gz] = rise(g, x, z, 2); if (Math.hypot(gx, gz) > 0.6) continue;
      put('store', kind, x, z, between(kind, rnd()), a + (rnd() - 0.5) * 0.8, own);
    }
  }
  // ---- splinters at the outside of the hardest bends, thrown on the way the racers fly there
  if (asks('bend', 4)) for (const { i, side } of hardBends(td, 3 + Math.round(N * DS / 2600))) {
    const n = Math.round((14 + 14 * rnd()) * share);
    for (let k = 0; k < n; k++) {
      const s = W(i + Math.round((4 + 34 * Math.pow(rnd(), 1.4)) / DS)), off = 1.6 + 12 * Math.pow(rnd(), 1.8), lat = side * (s.hw + off), x = s.x + s.rx * lat, z = s.z + s.rz * lat, edge = s.y - lat * s.bank; if (Math.abs(g.land(x, z) - edge) > 5) continue;
      const kind: LitterKind = rnd() < 0.62 ? 'shard' : rnd() < 0.6 ? 'strut' : 'panel'; put('bend', kind, x, z, between(kind, Math.pow(rnd(), 2)), rnd() * 6.283);
    }
  }
  return out;
}
