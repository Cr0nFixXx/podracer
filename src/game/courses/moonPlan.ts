// ===== Where the road runs INSIDE the station (issue #60, 2027-01-01) =====
// The prison is not something one passes, one flies through it: wherever the road of the moon has room for walls and a roof it gets a hall. This file only
// says where the halls are and how large. Nothing here changes what a pod can touch: walls stand behind the borders the track builder knows, roofs high
// above every flight. Left open on purpose: the start, jumps and their landing, bridges, crossings and forks. There one sees the moon and the planet.
import type { Sample, TrackData } from '../trackBuilder';

/** cells in tiers, the works where the prisoners crush ore, docks for the transports */
export type HallKind = 'zellen' | 'erz' | 'hangar';
export interface Hall { /** first and last sample of the main path, `to` may run past the end of a lap */ from: number; to: number; /** what stands along its walls, section by section */ parts: { from: number; to: number; kind: HallKind }[] }
/** inside of a hall at one sample: from the middle of the road to the wall, and from the road to the roof (m) */
export interface HallRoom { half: number; high: number }

/** the strip between the edge of the road and the wall (m), samples between two frames (24 m), and how the height follows the width */
export const SIDE = 6.5, BAY = 12;
export const highOf = (half: number) => 21 + 0.34 * half;
/** cross-section, in parts of half width and height: upright walls, two slants, a level roof. Half a honeycomb, like everything this station is made of */
export const PROFILE: [number, number][] = [[1, 0], [1, 0.5], [0.79, 0.84], [0.44, 1]];

const rooms = new WeakMap<Sample, HallRoom>(), plans = new WeakMap<TrackData, Hall[]>();
/** the hall round a sample of the main path, once `moonHalls` has been asked for its track */
export const hallOf = (s: Sample | undefined | null): HallRoom | undefined => (s ? rooms.get(s) : undefined);
/** is there a roof of any kind over this sample? */
export const roofed = (s: Sample) => s.roof > 0 || s.zeroG || rooms.has(s);

export function moonHalls(td: TrackData, natural: (surf: number) => boolean = s => s === 21): Hall[] {
  if (td.def.theme !== 'oovo') return []; const had = plans.get(td); if (had) return had;
  const path = td.main, S = path.samples, N = S.length, loop = !!path.closed, at = (i: number) => (loop ? ((i % N) + N) % N : Math.max(0, Math.min(N - 1, i)));
  // the walls run straight past every bay and bulge of the road: widest place within 40 m, then smoothed
  const wide = new Float64Array(N), half = new Float64Array(N);
  for (let i = 0; i < N; i++) { let w = 0; for (let k = -20; k <= 20; k += 2) { const q = S[at(i + k)]; w = Math.max(w, q.hw, q.openL || q.openR ? 0 : Math.max(q.wallL, q.wallR)); } wide[i] = w; }
  for (let i = 0; i < N; i++) { let w = 0; for (let k = -18; k <= 18; k += 2) w += wide[at(i + k)]; half[i] = w / 19 + SIDE; }

  // every other road: a hall keeps clear of it unless it passes well above the roof or deep in the rock
  interface Other { s: Sample; path: number; i: number }
  const C = 80, cells = new Map<string, Other[]>();
  for (const p of td.paths) p.samples.forEach((s, i) => { if (i % 3) return; const k = `${Math.floor(s.x / C)}/${Math.floor(s.z / C)}`, l = cells.get(k), o = { s, path: p.id, i }; if (l) l.push(o); else cells.set(k, [o]); });
  const apart = (a: number, b: number) => { const d = Math.abs(a - b); return loop ? Math.min(d, N - d) : d; };
  const free = (i: number) => {
    const s = S[i], h = half[i], high = highOf(h), a = Math.floor(s.x / C), b = Math.floor(s.z / C);
    for (let u = a - 3; u <= a + 3; u++) for (let v = b - 3; v <= b + 3; v++) for (const o of cells.get(`${u}/${v}`) ?? []) {
      if (o.path === path.id && apart(o.i, i) < 70) continue; const q = o.s, d = Math.hypot(q.x - s.x, q.z - s.z); if (d > h + q.hw + (q.roof > 0 ? 12 : 5)) continue;
      const up = q.y - s.y; if (up > high + 7 || (q.roof > 0 && up + q.roof + 9 < 0)) continue; return false;
    }
    return true;
  };
  const start = td.startIdx ?? 0, good = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    const s = S[i]; if (s.roof > 0 || s.zeroG || s.gap || s.ramp > 0 || s.bridge || s.underpass || s.land || s.openL || s.openR || s.lake) continue;
    if (loop ? apart(i, start) < 74 : i < start + 60 || i > N - 70) continue;
    good[i] = free(i) ? 1 : 0;
  }
  // a little air on both sides of what was left out: the lips of a jump, the head of a bridge, the mouth of a tunnel with its frame
  const calm = (i: number) => { for (let k = 1; k <= 26; k++) for (const d of [-k, k]) { const q = S[at(i + d)]; if ((q.gap || q.ramp > 0) && k <= 26) return false; if ((q.bridge || q.underpass) && k <= 7) return false; if ((q.roof > 0 || q.zeroG) && k <= 5) return false; } return true; };
  const keep = Uint8Array.from(good, (g, i) => (g && calm(i) ? 1 : 0));
  const out: Hall[] = []; let first = 0; if (loop) { first = keep.findIndex(g => !g); if (first < 0) first = 0; }
  for (let k = 0; k < N; k++) {
    const i = first + k; if (!keep[at(i)]) continue; let e = i; while (e + 1 < first + N && keep[at(e + 1)]) e++; k = e - first;
    const bays = Math.floor((e - i) / BAY); if (bays < 4) continue; const from = i + Math.floor((e - i - bays * BAY) / 2), to = from + bays * BAY;
    // sections of 190 to 340 m: dust on the floor = the works, a broad road = the docks, otherwise cells, and never the same for half a kilometre
    const parts: Hall['parts'] = []; let p = from, n = out.length;
    while (p < to) {
      let len = (8 + ((n * 5 + out.length * 3) % 7)) * BAY; if (to - p - len < 6 * BAY) len = to - p; const q = Math.min(to, p + len); let dust = 0, hw = 0, c = 0;
      for (let j = p; j < q; j += 4) { const s = S[at(j)]; if (natural(s.surf)) dust++; hw += s.hw; c++; }
      let kind: HallKind = dust > c * 0.5 ? 'erz' : hw / c > 42 ? 'hangar' : 'zellen'; const last = parts[parts.length - 1]?.kind;
      if (kind === last && parts.length > 1 && parts[parts.length - 2].kind === kind) kind = kind === 'zellen' ? 'hangar' : 'zellen';
      parts.push({ from: p, to: q, kind }); p = q; n++;
    }
    for (let j = from; j <= to; j++) { const s = S[at(j)]; rooms.set(s, { half: half[at(j)], high: highOf(half[at(j)]) }); }
    out.push({ from, to, parts });
  }
  plans.set(td, out); return out;
}

/** share of a lap with a roof over it, tunnels and tubes counted */
export function indoors(td: TrackData): number { moonHalls(td); const S = td.main.samples; return S.reduce((n, s) => n + (roofed(s) ? 1 : 0), 0) / S.length; }

/** Metres from a point to the wall of the nearest hall, negative inside. Without halls always far. */
export function hallDist(td: TrackData): (x: number, z: number) => number {
  const halls = moonHalls(td); if (!halls.length) return () => 1e9;
  const S = td.main.samples, N = S.length, C = 90, cells = new Map<string, { x: number; z: number; h: number }[]>();
  for (const h of halls) for (let i = h.from; i <= h.to; i += 3) { const s = S[((i % N) + N) % N], k = `${Math.floor(s.x / C)}/${Math.floor(s.z / C)}`, l = cells.get(k), o = { x: s.x, z: s.z, h: rooms.get(s)!.half }; if (l) l.push(o); else cells.set(k, [o]); }
  return (x, z) => { let best = 1e9; const a = Math.floor(x / C), b = Math.floor(z / C); for (let u = a - 2; u <= a + 2; u++) for (let v = b - 2; v <= b + 2; v++) for (const o of cells.get(`${u}/${v}`) ?? []) { const d = Math.hypot(o.x - x, o.z - z) - o.h; if (d < best) best = d; } return best; };
}
