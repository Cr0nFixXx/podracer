// ===== Rivers one can fly on (step 2OC, 2026-12-30, Issue #39) =====
// The river of the Dschungelfluss-Sprint ran beside the road and could only be looked at. On the stretches named in `TrackDef.streams` the border of the road is
// gone on that side: a pod slides over the bank onto the water, follows it as far as it likes and comes back wherever it likes. In between the river widens into coves.
//
// How it is built: the water is a road of its own (`Path.alt = 'river'`) that overlaps the edge of the main road by LAP metres. The physics changes from one road to
// the other wherever both sides are open and linked, so nothing had to be added there. It looks for the way back within 65 samples of a branch's two ends only,
// therefore a river is laid as a chain of pieces that overlap (PIECE, OVER) and hand the pod on without a step.
// What is DRAWN of it is the bed (terrain.ts → `streamBed`) and the sheet of water (river.ts). The builders of the world never see these roads (`landView`): they would
// put a road, rails and rock borders on them.
import { SURF } from './surfaces';
import type { Path, Sample, TrackData } from './trackBuilder';

/** how far the water lies under the edge of the road, metres */
export const RIVER_DROP = 1.6;
/** the water reaches this far into the main road, metres · half width at both ends, samples over which it swings out of the road */
const LAP = 3, END_HW = 12, EASE = 46;
/** longest piece and overlap of two pieces, in samples of the main road */
const PIECE = 126, OVER = 12;

/** One stretch: laps fractions, side of the road, half width (m). `coves`: where (0 … 1 of the stretch), metres more half width, half its length (m). */
export interface StreamDef { from: number; to: number; side: 1 | -1; hw?: number; coves?: [at: number, more: number, half: number][] }
/** What a sample of the main road knows about the water beside it: `a` … `b` metres from the centreline, level of the water, height a pod's ground has at both
 *  edges, `k` 0 at the ends … 1, `rim` metres of water beyond `b` before the shore (in a cove: room for jetties and boats) */
export interface StreamAt { side: 1 | -1; a: number; b: number; y: number; g0: number; g1: number; k: number; rim: number }

const ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** height of the road's edge on one side */
export const roadEdge = (s: Sample, side: number) => s.y + s.ramp - side * s.bank * s.hw;

/** Level of the river on one side of a road, by sample. It does not follow every hump, and it never comes closer to the edge on ITS side than a good metre.
 *  (Until 2OC the lower of both edges counted: beside the raised edge of a bend the water lay up to sixteen metres down.) `lie` = the smoothed ground it follows. */
export function riverLevel(S: Sample[], side: number): { y: Float32Array; lie: Float32Array } {
  const n = S.length, edge = Float32Array.from(S, s => roadEdge(s, side)), lie = Float32Array.from(S, (s, i) => Math.min(s.y + s.ramp, edge[i])), R = 26;
  for (let pass = 0; pass < 3; pass++) { const from = lie.slice(), at = (k: number) => from[Math.max(0, Math.min(n - 1, k))]; let sum = 0; for (let k = -R; k <= R; k++) sum += at(k); for (let i = 0; i < n; i++) { lie[i] = sum / (2 * R + 1); sum += at(i + R + 1) - at(i - R); } }
  return { lie, y: Float32Array.from(lie, (v, i) => Math.min(v - RIVER_DROP, edge[i] - 1.2)) };
}

export interface StreamTools { ds: number; inset: number; make: (x: number, y: number, z: number, hw: number, s: number) => Sample; finish: (S: Sample[]) => void; fail: (why: string) => void }

/** Lays the rivers of a course: opens the border of the main road and appends their pieces to `paths`. */
export function addStreams(defs: readonly StreamDef[], paths: Path[], o: StreamTools) {
  const S = paths[0].samples, N = S.length, level = [riverLevel(S, -1).y, riverLevel(S, 1).y];
  for (const d of defs) {
    const i0 = Math.round(d.from * N), n = Math.round(d.to * N) - i0, sd = d.side, right = sd > 0, water = level[right ? 1 : 0]; let why = n < 2 * EASE + 40 ? 'it is too short' : '';
    for (let i = i0 - 4; i <= i0 + n + 4 && !why; i++) {
      const q = S[i]; if (!q) { why = 'it leaves the course'; break; }
      const odd = q.gap ? 'a gap' : q.ramp > 0 ? 'a ramp' : q.zeroG ? 'a tube' : q.roof > 0 ? 'a roof' : q.bridge ? 'a bridge' : q.underpass ? 'an underpass' : q.lake ? 'a lake' : q.land ? 'a landing' : q.openL || q.openR || q.link >= 0 ? 'a fork' : ''; if (odd) why = `${odd} at sample ${i}`;
      // (the edge must not stand high over the middle of the road: on that side one would jump into the water, not slide)
      else if (roadEdge(q, sd) - q.y - q.ramp > 3) why = `the edge lies ${(roadEdge(q, sd) - q.y).toFixed(1)} m over the road at sample ${i}`;
    }
    if (why) { o.fail(`river ${d.from} … ${d.to}: ${why}`); continue; }
    const lane = Array.from({ length: n + 1 }, (_, j) => {
      const m = S[i0 + j], u = ss(0, 1, Math.min(j, n - j) / EASE), top = Math.max(1, ...(d.coves ?? []).map(q => q[1])), cove = (d.coves ?? []).reduce((a, [at, more, half]) => { const t = Math.abs(j - at * n) * o.ds / half; return t < 1 ? a + more * (0.5 + 0.5 * Math.cos(Math.PI * t)) : a; }, 0);
      const half = mix(END_HW, (d.hw ?? 15) + cove, u), off = mix(m.hw * 0.5, m.hw + half - LAP, u), w = water[i0 + j], g0 = roadEdge(m, sd) - 0.12, g1 = w + 0.15;
      // The ground of the water's road turns round the edge of the main one: on it, it is that road (a pod must not sink into what it sees), beyond it, it falls to
      // the water. `out` = share of its width that lies beyond the edge.
      const beyond = Math.max(0, off + half - m.hw), out = Math.min(1, beyond / (2 * half - LAP)) ** 2, fall = mix(sd * m.bank, (g0 - g1) / Math.max(6, beyond), out), y = roadEdge(m, sd) - 0.12 * out - (off - m.hw) * fall, bank = sd * fall;
      return { m, u, half, off, w, y, bank, x: m.x + m.rx * sd * off, z: m.z + m.rz * sd * off, open: off + half >= m.hw + 4, rim: 9 * u * Math.min(1, cove / top) };
    });
    for (const q of lane) if (q.open) {
      const at = (out: number) => q.y - sd * (out - q.off) * q.bank, b = q.off + q.half; q.m.stream = { side: sd, a: q.m.hw, b, y: q.w, g0: at(q.m.hw), g1: at(b), k: q.u, rim: q.rim };
      if (right) { q.m.openR = true; q.m.hR = 0; q.m.rockR = false; q.m.wallR = q.m.hw + 30; } else { q.m.openL = true; q.m.hL = 0; q.m.rockL = false; q.m.wallL = q.m.hw + 30; }
    }
    // the border of the road eases down to a kerb where it opens
    for (let i = i0 - 18; i <= i0 + n + 18; i++) { const q = S[i]; if (!q || q.stream) continue; let far = 99; for (let k = 1; k <= 18; k++) if (S[i - k]?.stream || S[i + k]?.stream) { far = k; break; } if (far > 18) continue; const f = ss(2, 18, far); if (right) { if (q.hR > 1.2) q.hR = 1.2 + (q.hR - 1.2) * f; } else if (q.hL > 1.2) q.hL = 1.2 + (q.hL - 1.2) * f; }
    const count = Math.max(1, Math.ceil((n - OVER) / (PIECE - OVER))), step = (n - OVER) / count;
    for (let c = 0; c < count; c++) {
      const f = Math.round(c * step), t = c === count - 1 ? n : Math.round((c + 1) * step) + OVER, way = [0]; for (let j = f + 1; j <= t; j++) way.push(way[way.length - 1] + Math.hypot(lane[j].x - lane[j - 1].x, lane[j].z - lane[j - 1].z));
      const long = way[way.length - 1], m = Math.max(12, Math.round(long / o.ds) + 1), P: Sample[] = [], bank: number[] = [], outer: number[] = []; let j = 0;
      for (let i = 0; i < m; i++) {
        const at = long * i / (m - 1); while (j < way.length - 2 && way[j + 1] < at) j++; const e = Math.max(0, Math.min(1, (at - way[j]) / Math.max(1e-6, way[j + 1] - way[j]))), a = lane[f + j], b = lane[f + j + 1], v = (k: 'x' | 'y' | 'z' | 'half' | 'w' | 'bank' | 'off') => mix(a[k], b[k], e);
        const q = o.make(v('x'), v('y'), v('z'), v('half'), i * o.ds); q.surf = SURF.river; q.lake = true; q.lakeY = v('w'); q.lakeL = q.lakeR = 2; q.lvl = 1; P.push(q); bank.push(v('bank')); outer.push(a.open ? q.hw : Math.max(4, Math.min(q.hw, a.m.hw - v('off'))));
      }
      o.finish(P); P.forEach((q, i) => { q.bank = bank[i]; q.link = 0; const shore = outer[i] - o.inset; if (right) { q.openL = true; q.wallL = q.hw + 30; q.wallR = shore; } else { q.openR = true; q.wallR = q.hw + 30; q.wallL = shore; } });
      const id = paths.length; paths.push({ id, samples: P, closed: false, length: long, mainFrom: i0 + f, mainTo: i0 + t, side: sd, sideB: sd, alt: 'river' });
      for (let i = i0 + f + (c ? 5 : 0); i <= i0 + t; i++) if (S[i].stream) S[i].link = id;
    }
  }
}

/** The bed of a river one flies on. `out` = metres from the centreline on its side, `h` = the land as it would be there, `n` = 0 … 1, wanders with the place. Nothing
 *  stands higher than what a pod flies over, the water gets deep within a few metres, and beyond it lies a bar of gravel for the forest to stand on. */
export function streamBed(w: StreamAt, out: number, h: number, n: number, m = 0.5): number {
  if (out <= w.a) return h;
  // (`m` = 0 … 1, quicker than `n`: the near bank is one to seven metres wide, no shore runs beside a road like a kerb)
  const near = w.a + 0.4 + 4.6 * m, lane = mix(w.g0, w.g1, Math.min(1, (out - w.a) / (w.b - w.a))) - 0.14 - 0.3 * ss(w.a, w.a + 6, out), bed = Math.min(lane, w.y - 0.7 - (1.4 + 1.7 * n) * ss(near + 1, near + 12, out)), low = mix(Math.min(h, lane), bed, ss(near, near + 5.5, out) * w.k);
  const shore = w.b + w.rim; return out <= shore - 3 ? low : mix(low, mix(h, Math.max(h, w.y + 0.8 + 1.5 * n), w.k), ss(shore - 2.5, shore + 6.5, out));
}

const LANES = new WeakMap<Path, Set<number>>(), CELL = 4, cellOf = (i: number, j: number) => i * 65536 + j;
/** For everything that is scattered along a course: does a pod fly over this place on its way along a river (within `r` metres)? */
export function overStream(td: Pick<TrackData, 'main'>): (x: number, z: number, r?: number) => boolean {
  let set = LANES.get(td.main); if (!set) { set = new Set(); LANES.set(td.main, set); for (const s of td.main.samples) if (s.stream) for (let o = s.stream.a - 2; o <= s.stream.b + 1; o += 3) set.add(cellOf(Math.floor((s.x + s.rx * s.stream.side * o) / CELL), Math.floor((s.z + s.rz * s.stream.side * o) / CELL))); }
  const S = set; return (x, z, r = 0) => { if (!S.size) return false; const n = Math.ceil(r / CELL), a = Math.floor(x / CELL), b = Math.floor(z / CELL); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) if (S.has(cellOf(a + i, b + j))) return true; return false; };
}

const VIEWS = new WeakMap<TrackData, TrackData>();
/** The course as the builders of the world see it: without the roads on the water. (What they write on it reaches the real one.) */
export function landView(td: TrackData): TrackData {
  if (!td.paths.some(p => p.alt === 'river')) return td;
  let d = VIEWS.get(td); if (!d) { const paths = td.paths.filter(p => p.alt !== 'river'); d = new Proxy(td, { get: (t, k) => (k === 'paths' ? paths : Reflect.get(t, k)) }); VIEWS.set(td, d); }
  return d;
}
