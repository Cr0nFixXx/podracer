// ===== Where something has happened (plan step 2D, 2026-12-26) =====
// No stretch of road longer than 400 m without something to look at, and what stands there tells what happened. This file only says WHERE:
// no three.js, the node checks run it on every track. `storyPlaces.ts` builds the places. They are scenery: nothing here is solid, nothing
// stands closer to a road than `CLEAR`, and no existing thing moves for it.
import { onAndo, standsOf } from './courses/ando';
import { onForest, covesOf } from './courses/baroonda';
import { landMarks } from './courses/tatooine';
import { DS, mulberry32, type Sample, type TrackData } from './trackBuilder';

/** Every kind is a design of this game. `span` hangs over a canyon, `duct` under the ceiling of a tunnel, `raft` lies on a lake. */
export type StoryKind = 'crash' | 'hull' | 'drill' | 'mast' | 'dump' | 'pipe' | 'crawler' | 'cairn' | 'tents' | 'boat' | 'capsule' | 'ruin' | 'span' | 'duct' | 'raft' | 'relay' | 'gondola' | 'slide' | 'niche';
/** How large each kind is built (1 = the measures in storyPlaces.ts). The roads are 60 to 110 m wide and the pods do 110 m/s: what stands beside
 *  them has to be of the size of a machine hall to be more than a dot. */
export const STORY_SCALE: Partial<Record<StoryKind, number>> = { hull: 1.9, dump: 1.6, pipe: 1.7, crawler: 2, cairn: 1.8, tents: 1.6, boat: 1.9, capsule: 1.9, ruin: 1.9, raft: 1.8, duct: 1.3, crash: 1.15, gondola: 1.9, slide: 1.7, niche: 1.9 };
/** Footprint (radius, m) and height of the tallest part (m). */
export const STORY_SIZE: Record<StoryKind, { r: number; top: number }> = {
  crash: { r: 14, top: 7.5 }, hull: { r: 21, top: 13.5 }, drill: { r: 10, top: 30 }, mast: { r: 6, top: 25 }, dump: { r: 11, top: 6 }, pipe: { r: 20, top: 7.4 }, crawler: { r: 15, top: 12 },
  cairn: { r: 8, top: 9.5 }, tents: { r: 14, top: 7.6 }, boat: { r: 14, top: 8.6 }, capsule: { r: 14, top: 8.6 }, ruin: { r: 19, top: 15 }, span: { r: 4, top: 0 }, duct: { r: 4, top: 0 }, raft: { r: 10, top: 10 }, relay: { r: 5, top: 30 }, gondola: { r: 16, top: 24 }, slide: { r: 19, top: 10 }, niche: { r: 13, top: 11.5 },
};
/** What tells a story by itself; the rest only keeps the eye awake. Every track gets at least `STORIES` of them. */
export const TELLS: StoryKind[] = ['crash', 'hull', 'drill', 'dump', 'pipe', 'crawler', 'cairn', 'tents', 'boat', 'capsule', 'ruin', 'raft', 'gondola', 'slide', 'niche'];
export const STORIES = 5;
/** What stays a surprise only if it is rare: no more of them on one track. */
export const MOST: Partial<Record<StoryKind, number>> = { gondola: 2, slide: 2, niche: 1 };
/** These grow with the depth of the land under the road, up to so many metres: many roads run 10 to 45 m above it. */
const GROWS: Partial<Record<StoryKind, number>> = { mast: 38, drill: 44, relay: 72 };
/** Smallest picture of a place that counts, height by breadth in radians (0.01 = 5° by 7°, some 60 by 80 pixels of a small screen). */
const LEAST = 0.01;
/** Trees and loose rocks give way (`storyClearing`), what is larger than this (radius, m) does not. */
const SMALL = 9.5;
/** What each world has, in the order it is dealt out: neighbours always differ. The first five are the big ones. */
export const STORY_KINDS: Record<string, StoryKind[]> = {
  desert: ['crash', 'hull', 'drill', 'dump', 'cairn', 'capsule', 'pipe', 'mast'], mesa: ['hull', 'crash', 'cairn', 'drill', 'capsule', 'dump', 'mast', 'pipe'],
  ice: ['slide', 'niche', 'mast', 'crash', 'tents', 'capsule', 'ruin', 'dump'], malastare: ['pipe', 'crawler', 'crash', 'hull', 'dump', 'mast', 'capsule'], lava: ['crawler', 'crash', 'drill', 'pipe', 'capsule', 'mast'],
  jungle: ['ruin', 'crash', 'dump', 'hull', 'mast', 'capsule', 'cairn'], aquilaris: ['boat', 'crash', 'dump', 'hull', 'mast', 'capsule'],
  oovo: ['hull', 'crawler', 'crash', 'capsule', 'mast', 'dump'], crystal: ['tents', 'hull', 'ruin', 'crash', 'mast', 'capsule', 'cairn'],
};
export interface StorySite { kind: StoryKind; /** sample of the main road */ i: number; side: number; x: number; y: number; z: number; r: number; top: number; /** the way the pods fly there */ yaw: number; seed: number; /** span, duct, raft: width of the road (m) and height over it */ wide?: number; high?: number }

/** longest stretch without an eye-catcher that is allowed (m) · the planner's own aim · free space to every road edge (m) */
export const LONGEST = 400, AIM = 385, CLEAR = 5;
/** The same kind of place comes again after this much road at the earliest (m). */
export const APART = 600;
/** The middle of a place lies its radius and this much beyond the road edge (m, tried in this order). */
const OFF = [5.5, 9, 14, 21, 30, 42, 56], WIDE = [...OFF, 74, 96, 120]; // (the wide ones only where nothing else was found)
/** height of a pilot's eye · from these distances ahead a place has to be seen (m): 110 m of flight, one second at racing speed */
const EYE = 4.2, FROM = [150, 110, 70, 40];

/** Where the road itself or what stands beside it already gives the eye something: samples of the main road, sorted. */
export function eyeCatchers(td: TrackData, sites: { path: number; i: number }[] = [], towers: { i: number }[] = []): number[] {
  const S = td.main.samples, N = td.N, closed = td.main.closed, out = new Set<number>([td.startIdx, td.finishIdx]);
  for (const p of td.setPieces) out.add(p.idx);
  for (let i = closed ? 0 : 1; i < N; i++) { const a = S[(i - 1 + N) % N], b = S[i]; if ((a.roof > 0) !== (b.roof > 0) || !!a.lake !== !!b.lake || !!a.bridge !== !!b.bridge || a.gap !== b.gap || a.zeroG !== b.zeroG) out.add(i); }
  if (onAndo(td) || onForest(td)) for (let i = closed ? 0 : 1; i < N; i++) if (!!S[(i - 1 + N) % N].underpass !== !!S[i].underpass) out.add(i); // (2LT: the bridges of the fork pass over the road there)
  for (const r of td.zgRocks) out.add(r.idx); // (boulders of several metres drift through the tubes without gravity)
  for (const s of sites) if (s.path === 0) out.add(s.i); for (const t of towers) out.add(t.i); for (const i of landMarks(td)) out.add(i); for (const c of covesOf(td)) out.add(c.i); /* (2OC: a village on the water) */ for (const q of standsOf(td)) if (q.part !== 'winde') out.add(q.i);
  return [...out].map(i => ((i % N) + N) % N).sort((a, b) => a - b);
}
/** Stretches longer than `LONGEST` between neighbours: [from, to] in samples (`to` may run past N on a closed track). */
export function bareStretches(td: TrackData, marks: number[], longest = LONGEST): [number, number][] {
  const N = td.N, m = [...marks].sort((a, b) => a - b), out: [number, number][] = [];
  if (!td.main.closed) { if (m[0] > 0) m.unshift(0); if (m[m.length - 1] < N - 1) m.push(N - 1); }
  for (let k = 0; k < m.length; k++) { const a = m[k], b = k + 1 < m.length ? m[k + 1] : td.main.closed ? m[0] + N : a; if ((b - a) * DS > longest) out.push([a, b]); }
  return out;
}

export interface StoryGround { /** height of the land */ land: (x: number, z: number) => number; /** nothing of a road within `margin` of the circle */ clear: (x: number, z: number, r: number, margin?: number) => boolean; /** level of a sea, or −1e9 */ sea: number }

export function storySites(td: TrackData, g: StoryGround, seed: number, marks: number[], taken: { x: number; z: number; r: number }[] = [], why?: Record<string, number>): StorySite[] {
  const S = td.main.samples, N = td.N, closed = td.main.closed, kinds = STORY_KINDS[td.def.theme] ?? STORY_KINDS.desert, out: StorySite[] = [], rnd = mulberry32(seed), used = [...taken];
  const W = (i: number): Sample => S[closed ? ((i % N) + N) % N : Math.max(0, Math.min(N - 1, i))], no = (w: string) => { if (why) why[w] = (why[w] ?? 0) + 1; return null; };

  /** How much of a thing `top` high and `2 r` broad stands in the pilot's view, over the land, the rim and the row of rocks or the wall on
   *  it: height by breadth in radians, the mean of the distances in `FROM`. 0 where it stays hidden from one of them. */
  const shows = (i: number, side: number, lat: number, x: number, y: number, z: number, top: number, r: number) => {
    let sum = 0;
    for (const d of FROM) {
      const e = W(i - Math.round(d / DS)); if (e.roof > 0) return 0; const ey = e.y + EYE, dist = Math.hypot(x - e.x, z - e.z); let over = (y - ey) / dist;
      for (let k = 2; k < 10; k++) { const t = k / 10; over = Math.max(over, (g.land(e.x + (x - e.x) * t, e.z + (z - e.z) * t) - ey) / (dist * t)); }
      const t = W(i).hw / lat, s = W(i - Math.round(d * (1 - t) / DS)); over = Math.max(over, (s.y - s.hw * side * s.bank + (side > 0 ? s.hR : s.hL) + 0.6 - ey) / (dist * t));
      const up = (y + top - ey) / dist - over; if (up < 0.018) return 0; sum += up * Math.min(0.6, 2 * r / dist);
    }
    return sum / FROM.length;
  };
  /** the best place beside the road at sample `i` for a thing of this kind, with what it shows from the road */
  const beside = (i: number, kind: StoryKind, side: number, offs = OFF): { hit: StorySite; view: number } | null => {
    const s = W(i), { r, top: size } = STORY_SIZE[kind]; if (s.roof > 0 || s.gap || s.lake || s.bridge || s.zeroG || /* (a road overhead: `clear` keeps away from every deck. The stretch that counts as an underpass is far longer than the deck) */ (side > 0 ? s.openR : s.openL)) return no('no land beside the road');
    const edge = s.y - side * s.hw * s.bank; let best: { hit: StorySite; view: number } | null = null;
    for (const off of offs) {
      const lat = s.hw + r + off, x = s.x + s.rx * side * lat, z = s.z + s.rz * side * lat; if (!g.clear(x, z, r, CLEAR)) { no('a road'); continue; }
      if (used.some(b => b.r >= SMALL && (b.x - x) ** 2 + (b.z - z) ** 2 < (b.r + r * 0.8) ** 2)) { no('taken'); continue; }
      const q = r * 0.62, h = [g.land(x, z), g.land(x + q, z), g.land(x - q, z), g.land(x, z + q), g.land(x, z - q)], lo = Math.min(...h), hi = Math.max(...h);
      if (hi - lo > (kind === 'relay' || kind === 'slide' /* (an avalanche lies at the foot of a slope) */ ? 13 : kind === 'niche' ? 8.5 : size > 10 ? 7 : 4.4) + r * 0.12) { no('slope'); continue; } if (lo < g.sea + 0.6) { no('under water'); continue; }
      const y = (h[0] + lo) / 2, most = GROWS[kind] ?? size, top = Math.max(size, Math.min(most, edge - y + (kind === 'relay' ? 20 + (side > 0 ? s.hR : s.hL) : 15) + 7 * rnd())); /* (a relay tower also looks over a canyon wall) */ if (y + top < edge + 2 || y > edge + 38) { no('too low or too high'); continue; }
      const view = shows(i, side, lat, x, y, z, top, r) * (kind === 'crash' ? 1.6 : 1); /* (its smoke stands far above it) */ if (view < (kind === 'mast' || kind === 'relay' ? 0.004 : LEAST)) { no('out of sight'); continue; }
      if (!best || view > best.view) best = { view, hit: { kind, i: ((i % N) + N) % N, side, x, y, z, r, top, yaw: Math.atan2(s.tx, s.tz), seed: Math.floor(rnd() * 1e9) } };
    }
    return best;
  };
  /** in a canyon, in a tunnel, on a lake: something over or on the road's own room, out of everybody's way */
  const within = (i: number): StorySite | null => {
    const s = W(i), put = (kind: StoryKind, high: number, side = 1, lat = 0): StorySite => ({ kind, i: ((i % N) + N) % N, side, x: s.x + s.rx * side * lat, y: s.y, z: s.z + s.rz * side * lat, r: STORY_SIZE[kind].r, top: high, yaw: Math.atan2(s.tx, s.tz), seed: Math.floor(rnd() * 1e9), wide: s.hw * 2, high });
    if (s.gap || s.zeroG) return no('open air');
    if (s.roof > 9) return put('duct', s.roof);
    if (s.lake) { const side = rnd() < 0.5 ? -1 : 1; return put('raft', 0, side, s.hw + 9); }
    if (s.hL > 13 && s.hR > 13 && !s.rockL && !s.rockR && !s.openL && !s.openR) return put('span', Math.min(s.hL, s.hR) * 0.82);
    return no('neither walls nor ceiling');
  };

  const count = (k: StoryKind) => out.filter(o => o.kind === k).length, apart = (a: number, b: number) => { const d = Math.abs(((a % N) + N) % N - ((b % N) + N) % N); return (closed ? Math.min(d, N - d) : d) * DS; };
  /** no second one of its kind within this distance along the road (m) */ const again = (k: StoryKind, i: number) => out.some(o => o.kind === k && apart(o.i, i) < APART);
  /** The best place of the samples `at`: what shows most, and rather what this track has little of. */
  const story = (at: number[], offs = OFF, of: StoryKind[] = kinds): { hit: StorySite; where: number } | null => {
    const free = of.filter(k => count(k) < (MOST[k] ?? 99)), fewest = Math.min(...free.map(count)); let best: { hit: StorySite; where: number } | null = null, top = 0;
    for (const kind of free) {
      const rare = 1 / (1 + 1.5 * (count(kind) - fewest)) * (TELLS.includes(kind) ? 1 : 0.4);
      for (const i of at) if (!again(kind, i)) for (const side of [-1, 1]) { const b = beside(i, kind, side, offs); if (b && Math.min(0.09, b.view) * rare > top) { top = Math.min(0.09, b.view) * rare; best = { hit: b.hit, where: i }; } }
    }
    return best;
  };
  const inside = (at: number[]) => { for (const i of at) { const hit = within(i); if (hit) return { hit, where: i }; } return null; };
  const keep = (hit: StorySite) => { out.push(hit); if (hit.kind !== 'span' && hit.kind !== 'duct') used.push(hit); };
  // (2LY: what belongs to the high mountains and nowhere else gets its place first, before the camps and wrecks of every world have taken it)
  if (td.def.theme === 'ice') for (let k = 0; k < 160; k++) { const at = Math.floor((0.11 + k * 0.618034) % 1 * N), hit = story([at, at + 9, at + 18], WIDE, ['slide', 'niche']); if (hit) { keep(hit.hit); break; } }
  for (const [a, b] of bareStretches(td, marks, LONGEST)) {
    let last = a;
    while ((b - last) * DS > LONGEST) {
      // not too close to the last one, not further on than allowed
      const far = Math.min(b - 12, last + Math.floor(AIM / DS)), near = last + Math.max(50, Math.round((b - last) / Math.ceil((b - last) * DS / AIM) * 0.55)), at: number[] = []; for (let i = far; i > near; i -= 9) at.push(i);
      const found = story(at) ?? inside(at) ?? story(at, OFF, ['relay']) ?? story(at, WIDE, [...kinds, 'relay']);
      if (!found) { last = far; no('stretch left bare'); continue; }
      keep(found.hit); last = found.where;
    }
  }
  // enough places that tell something, evenly round the track, also where the road itself has something to show
  for (let k = 0; out.filter(o => TELLS.includes(o.kind)).length < STORIES && k < 40; k++) { const at = Math.floor((k * 0.618034 % 1) * N), hit = story([at, at + 12, at + 24], OFF, TELLS.filter(q => kinds.includes(q))); if (hit) keep(hit.hit); }
  return out;
}

/** Does something at (x, z) stand on one of the places or between it and the road the pilot looks from? Trees and loose rocks give way there. */
export function storyClearing(td: TrackData, sites: StorySite[]): (x: number, z: number) => boolean {
  const list = sites.filter(s => s.kind !== 'span' && s.kind !== 'duct').map(s => { const q = td.main.samples[s.i]; return { s, q, lat: Math.abs((s.x - q.x) * q.rx + (s.z - q.z) * q.rz) }; });
  return (x, z) => list.some(({ s, q, lat }) => {
    const dx = x - s.x, dz = z - s.z; if (dx * dx + dz * dz < (s.r + (s.kind === 'raft' ? 14 : 2)) ** 2) return true; /* (and no trunk in the water beside the platform) */ if (dx * dx + dz * dz > 170 ** 2) return false;
    const ax = x - q.x, az = z - q.z, u = ax * q.tx + az * q.tz, v = (ax * q.rx + az * q.rz) * s.side, t = (v - q.hw) / (lat - q.hw); // (u along the road, t = 0 at its rim … 1 at the place)
    return t > 0 && t < 1.05 && u < s.r + 2 && u > -s.r - 2 - 95 * (1 - t);
  });
}
