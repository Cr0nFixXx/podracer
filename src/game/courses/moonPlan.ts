// ===== Where the road runs INSIDE the station (issue #60, 2027-01-01) =====
// The prison is not something one passes, one flies through it: wherever the road of the moon has room for walls and a roof it gets a hall. This file only
// says where the halls are and how large. Nothing here changes what a pod can touch: walls stand behind the borders the track builder knows, roofs high
// above every flight. Left open on purpose: the start, jumps and their landing, bridges, crossings and forks. There one sees the moon and the planet.
import { type Sample, type TrackData, TUNNEL_SHOULDER } from '../trackBuilder';
import { TUN_ARC, TUN_SEG } from '../tunnelShell';
import { detentionLayout } from '../detention';

/** cells in tiers, the works where the prisoners crush ore, docks for the transports */
export type HallKind = 'zellen' | 'erz' | 'hangar';
export interface Hall { /** first and last sample of the main path, `to` may run past the end of a lap */ from: number; to: number; /** what stands along its walls, section by section. `grow` > 0: it widens by twice as much towards the side `wide` */ parts: { from: number; to: number; kind: HallKind; grow: number; wide: number; /** the wall on the side `wide` is missing: pillars, and behind them the moon */ gallery: boolean }[] }
/** Inside of a hall at one sample (m): half its width, from the road to the roof, how much of that the walls stand upright (0 … 1), and how far the middle of
 *  the hall lies to the right of the middle of the road */
export interface HallRoom { half: number; high: number; up: number; mid: number }
/** from the middle of the road to the wall on one side */
export const wallAt = (r: HallRoom, sd: number) => r.half + sd * r.mid;

/** the strip between the edge of the road and the wall (m), samples between two frames (24 m), and how the height follows the width */
export const SIDE = 6.5, BAY = 12;
export const highOf = (half: number) => 21 + 0.34 * half;
/** cross-section, in parts of half width and height: upright walls, two slants, a level roof. Half a honeycomb, like everything this station is made of */
export const profileOf = (up: number): [number, number][] => [[1, 0], [1, up], [0.79, up + (1 - up) * 0.68], [0.44, 1]];

// A hall of one cross-section is a tunnel, however much stands along its walls (user on a sister version, issue #67: "too much like a tunnel"). So every
// section opens into a room of its own and closes again to a narrow neck before the next: a shaft with ranks of cells up into the dark, the works, the docks.
// One wall stays close to the road, the other goes back by up to 36 m. What the land or another road does not allow is built smaller.
const ROOMS: Record<HallKind, { grow: number; rise: number; up: number }> = { zellen: { grow: 15, rise: 50, up: 0.82 }, erz: { grow: 18, rise: 27, up: 0.66 }, hangar: { grow: 17, rise: 24, up: 0.7 } };
/** samples over which a room opens and closes */
const FLARE = 18;
const roll = (a: number, b: number) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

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
      parts.push({ from: p, to: q, kind, grow: 0, wide: 1, gallery: false }); p = q; n++;
    }
    for (let j = from; j <= to; j++) { const s = S[at(j)]; rooms.set(s, { half: half[at(j)], high: highOf(half[at(j)]), up: 0.5, mid: 0 }); }
    out.push({ from, to, parts });
  }
  // now that every hall has its place, its sections open up as far as the others and the cell blocks outside leave room
  const blocks = detentionLayout(td), open = (p: Hall['parts'][number], j: number) => { const t = Math.max(0, Math.min(1, Math.min(j - p.from, p.to - j) / FLARE)); return t * t * (3 - 2 * t); };
  const fits = (p: Hall['parts'][number], grow: number, sd: number, rise: number) => {
    let px = 0, pz = 0; for (let j = p.from; j <= p.to; j += 3) {
      const i = at(j), s = S[i], w = open(p, j), b = half[i], h = b + grow * w, m = sd * grow * w, x = s.x + s.rx * m, z = s.z + s.rz * m, top = highOf(b) + rise * w, ex = s.x + s.rx * (m + sd * h), ez = s.z + s.rz * (m + sd * h);
      if (j > p.from && (ex - px) * s.tx + (ez - pz) * s.tz < 2) return false; px = ex; pz = ez; // (on the inner side of a bend the far wall would fold over itself)
      for (const q of blocks) if (Math.hypot(q.x - x, q.z - z) < h + q.r + 4) return false;
      const a = Math.floor(x / C), c = Math.floor(z / C); for (let u = a - 3; u <= a + 3; u++) for (let v = c - 3; v <= c + 3; v++) for (const o of cells.get(`${u}/${v}`) ?? []) {
        if (o.path === path.id && apart(o.i, i) < 70) continue; const q = o.s, r = rooms.get(q), d = Math.hypot(q.x - x, q.z - z); if (d > h + (r ? r.half + Math.abs(r.mid) + 4 : q.hw + (q.roof > 0 ? 14 : 8))) continue;
        const up = q.y - s.y; if (up > top + 9 || (r ? up + r.high + 6 < 0 : q.roof > 0 && up + q.roof + 9 < 0)) continue; return false;
      }
    }
    return true;
  };
  out.forEach((h, n) => h.parts.forEach((p, k) => {
    if (p.to - p.from < FLARE * 2 + 12) return; const R = ROOMS[p.kind], first = roll(n * 13 + k, 5) > 0.5 ? 1 : -1;
    for (const f of [1, 0.75, 0.5, 0]) for (const sd of f ? [first, -first] : [first]) for (const g of f ? [1, 0.6] : [1, 0.5]) {
      const grow = R.grow * f, rise = R.rise * g; if (!fits(p, grow, sd, rise)) continue; p.grow = grow; p.wide = sd; p.gallery = grow === 0; // (no room to widen: then it opens to the outside)
      for (let j = p.from; j <= p.to; j++) { const i = at(j), w = open(p, j), b = half[i]; rooms.set(S[i], { half: b + grow * w, high: highOf(b) + rise * w, up: 0.5 + (R.up - 0.5) * w * (0.4 + 0.6 * g), mid: sd * grow * w }); } return;
    }
    // it stays as narrow as it is: then the side with more air in front of it opens, if there is any
    const air = [-1, 1].map(sd => { let best = 1e9; for (let j = p.from; j <= p.to; j += 6) { const i = at(j), s = S[i], u = sd * (half[i] + 22), x = s.x + s.rx * u, z = s.z + s.rz * u, a = Math.floor(x / C), c = Math.floor(z / C); for (const q of blocks) best = Math.min(best, Math.hypot(q.x - x, q.z - z) - q.r); for (let v = a - 1; v <= a + 1; v++) for (let w = c - 1; w <= c + 1; w++) for (const o of cells.get(`${v}/${w}`) ?? []) { if (o.path === path.id && apart(o.i, i) < 70) continue; const r = rooms.get(o.s); best = Math.min(best, Math.hypot(o.s.x - x, o.s.z - z) - (r ? r.half + Math.abs(r.mid) : o.s.hw)); } } return best; });
    const sd = air[1] > air[0] ? 1 : -1; if (Math.max(...air) > 4) { p.gallery = true; p.wide = sd; }
  }));
  plans.set(td, out); return out;
}

/** is the wall of a hall missing at sample `i` (as the hall counts) on side `sd`? The ends of a section keep theirs */
export const gapAt = (h: Hall, i: number, sd: number) => h.parts.some(p => p.gallery && sd === p.wide && i >= p.from + BAY && i < p.to - BAY);

/** The land under a hall: below its floor as far as its walls reach, and rising again outside. `h` is the height it would have without one. */
export function hallLand(td: TrackData): ((x: number, z: number, h: number) => number) | null {
  const halls = moonHalls(td); if (!halls.length) return null; const S = td.main.samples, N = S.length, C = 96, cells = new Map<string, number[]>();
  for (const q of halls) for (let i = q.from; i <= q.to; i += 2) { const s = S[((i % N) + N) % N], r = rooms.get(s)!, x = s.x + s.rx * r.mid, z = s.z + s.rz * r.mid, k = `${Math.floor(x / C)}/${Math.floor(z / C)}`, l = cells.get(k), low = s.y + s.ramp - Math.abs(s.bank) * s.hw - 3.4; if (l) l.push(x, z, r.half, low); else cells.set(k, [x, z, r.half, low]); }
  for (const q of moonAisles(td)) for (let i = q.from; i <= q.to; i += 2) { const s = S[i], half = tunnelHalf(s) + AISLE, k = `${Math.floor(s.x / C)}/${Math.floor(s.z / C)}`, l = cells.get(k), low = s.y + s.ramp - Math.abs(s.bank) * half - 3.4; if (l) l.push(s.x, s.z, half, low); else cells.set(k, [s.x, s.z, half, low]); }
  return (x, z, h) => { const a = Math.floor(x / C), b = Math.floor(z / C); let out = h; for (let u = a - 1; u <= a + 1; u++) for (let v = b - 1; v <= b + 1; v++) { const l = cells.get(`${u}/${v}`); if (l) for (let k = 0; k < l.length; k += 4) { const d = Math.hypot(l[k] - x, l[k + 1] - z) - l[k + 2] - 2; if (d < 30) { const top = l[k + 3] + Math.max(0, d) * 0.9; if (top < out) out = top; } } } return out; };
}

// ---------------------------------------------------------------- side aisles of the old tunnels (2027-01-02)
// A tunnel of the old road was a pipe with rows of golden lamps under a hill of spoil. On the moon that hill is gone: a block of the station stands there,
// and the road runs through its middle like through a nave. Between two pillars the plates of the wall are bars – at the very place where the wall was, so
// what a pod can touch has not changed – and behind them an aisle 18 m deep lies in the dark, its back wall full of cells.
/** how far an aisle reaches beyond the foot of the tunnel wall, how high its back wall stands (m), samples from pillar to pillar, and how many of them are open */
export const AISLE = 18, RANK = 16.5, GATE = 12, OPEN = 10;
/** the strips of the wall (`TUN_ARC`) that are bars: from the road up into the vault, 23 m high (from 5 to 21 m they looked like windows in a pipe) */
export const BARS: [number, number] = [0, 7];
export interface Aisle { /** samples of the main path, a multiple of `GATE` apart */ from: number; to: number; /** 1 = right */ side: number }
/** half the clear width of a tunnel at its foot (m) */
export const tunnelHalf = (s: Sample) => s.hw + TUNNEL_SHOULDER;
const aisles = new WeakMap<TrackData, Aisle[]>(), beside = new WeakMap<Sample, [left: boolean, right: boolean]>();
/** is there an aisle on the left, on the right of this sample? */
export const aislesAt = (s: Sample | undefined | null) => (s ? beside.get(s) : undefined);
export function moonAisles(td: TrackData): Aisle[] {
  const had = aisles.get(td); if (had) return had; const out: Aisle[] = []; aisles.set(td, out); if (!moonHalls(td).length) return out;
  const S = td.main.samples, N = S.length, loop = !!td.main.closed, blocks = detentionLayout(td), C = 80, cells = new Map<string, { s: Sample; main: boolean; i: number }[]>();
  for (const p of td.paths) p.samples.forEach((s, i) => { if (i % 3) return; const k = `${Math.floor(s.x / C)}/${Math.floor(s.z / C)}`, l = cells.get(k), o = { s, main: p.id === td.main.id, i }; if (l) l.push(o); else cells.set(k, [o]); });
  /** one bay on one side: nothing else may stand or run within the block, and on the inner side of a bend its back wall must not fold over itself */
  const fits = (i0: number, sd: number) => {
    let px = 0, pz = 0; for (let i = i0; i <= i0 + GATE; i += 2) {
      const s = S[i], u = sd * (tunnelHalf(s) + AISLE + 2), x = s.x + s.rx * u, z = s.z + s.rz * u; if (i > i0 && (x - px) * s.tx + (z - pz) * s.tz < 1.6) return false; px = x; pz = z;
      const mx = s.x + s.rx * u * 0.78, mz = s.z + s.rz * u * 0.78; for (const q of blocks) if (Math.hypot(q.x - mx, q.z - mz) < q.r + 14) return false;
      const a = Math.floor(x / C), c = Math.floor(z / C); for (let v = a - 2; v <= a + 2; v++) for (let w = c - 2; w <= c + 2; w++) for (const o of cells.get(`${v}/${w}`) ?? []) {
        if (o.main && (loop ? Math.min(Math.abs(o.i - i), N - Math.abs(o.i - i)) : Math.abs(o.i - i)) < 90) continue; const q = o.s, r = rooms.get(q), d = Math.hypot(q.x - mx, q.z - mz); if (d > 14 + (r ? r.half + Math.abs(r.mid) + 3 : q.hw + (q.roof > 0 ? 12 : 7))) continue;
        const up = q.y - s.y; if (up > 36 || up + (r ? r.high : q.roof > 0 ? q.roof : 0) + 40 < 0) continue; return false;
      }
    }
    return true;
  };
  for (let i = 0; i < N; i++) {
    if (!(S[i].roof > 0)) continue; let e = i; while (e + 1 < N && S[e + 1].roof > 0) e++;
    // (28 m at either mouth stay closed: there the frame of the portal stands)
    if ((S[i].tun ?? 1) === 1) { const a = i + 14, n = Math.floor((e - 14 - a) / GATE); for (const sd of [-1, 1]) for (let k = 0; k < n; k++) { if (!fits(a + k * GATE, sd)) continue; let m = k; while (m + 1 < n && fits(a + (m + 1) * GATE, sd)) m++; if (m - k >= 1) out.push({ from: a + k * GATE, to: a + (m + 1) * GATE, side: sd }); k = m + 1; } }
    i = e;
  }
  for (const q of out) for (let j = q.from; j <= q.to; j++) { const b = beside.get(S[j]) ?? [false, false]; b[q.side > 0 ? 1 : 0] = true; beside.set(S[j], b); }
  return out;
}
/** For the builder of the tunnels: is strip `a` of the wall between two samples a row of bars, and has side `sd` a block of the station instead of its hill? */
export function aisleCut(td: TrackData): { open: (from: number, to: number, a: number) => boolean; block: (from: number, to: number, sd: number) => boolean } | null {
  const all = moonAisles(td); if (!all.length) return null; const on = (f: number, t: number, sd: number) => all.find(q => q.side === sd && f >= q.from && t <= q.to);
  return { block: (f, t, sd) => !!on(f, t, sd), open: (f, t, a) => { const right = TUN_ARC[a][0] + TUN_ARC[a + 1][0] > 0, k = right ? a : TUN_SEG - 1 - a; if (k < BARS[0] || k >= BARS[1]) return false; const q = on(f, t, right ? 1 : -1); return !!q && (f - q.from) % GATE < OPEN && (t - 1 - q.from) % GATE < OPEN; } };
}

/** share of a lap with a roof over it, tunnels and tubes counted */
export function indoors(td: TrackData): number { moonHalls(td); const S = td.main.samples; return S.reduce((n, s) => n + (roofed(s) ? 1 : 0), 0) / S.length; }

/** Metres from a point to the wall of the nearest hall, negative inside. Without halls always far. */
export function hallDist(td: TrackData): (x: number, z: number) => number {
  const halls = moonHalls(td); if (!halls.length) return () => 1e9;
  const S = td.main.samples, N = S.length, C = 90, cells = new Map<string, { x: number; z: number; h: number }[]>();
  for (const h of halls) for (let i = h.from; i <= h.to; i += 3) { const s = S[((i % N) + N) % N], k = `${Math.floor(s.x / C)}/${Math.floor(s.z / C)}`, l = cells.get(k), r = rooms.get(s)!, o = { x: s.x + s.rx * r.mid, z: s.z + s.rz * r.mid, h: r.half }; if (l) l.push(o); else cells.set(k, [o]); }
  for (const q of moonAisles(td)) for (let i = q.from; i <= q.to; i += 3) { const s = S[i], u = q.side * (tunnelHalf(s) + AISLE / 2 + 0.5), o = { x: s.x + s.rx * u, z: s.z + s.rz * u, h: AISLE / 2 + 2 }, /* (the block beside the road only: a ring round all of it reached 46 m past its end) */ k = `${Math.floor(o.x / C)}/${Math.floor(o.z / C)}`, l = cells.get(k); if (l) l.push(o); else cells.set(k, [o]); }
  return (x, z) => { let best = 1e9; const a = Math.floor(x / C), b = Math.floor(z / C); for (let u = a - 2; u <= a + 2; u++) for (let v = b - 2; v <= b + 2; v++) for (const o of cells.get(`${u}/${v}`) ?? []) { const d = Math.hypot(o.x - x, o.z - z) - o.h; if (d < best) best = d; } return best; };
}
