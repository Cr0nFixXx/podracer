// ===== Where the river runs (plan step 2OA, 2026-12-30) =====
// Limestone lets its rivers go under and come up again: every reach here rises out of the foot of a wall, runs beside the road for a while,
// falls over steps where the road has a hill, narrows to a brook and turns away under the rock. Data only, nothing is drawn here (river.ts does):
// the track builder reads it too, because a pod may leave the road and fly over the water (user, issue #39). `canyon.ts` keeps the walls
// away from it, `terrain.ts` digs its bed.
import { kindAt, type Kind } from './cuts';
import type { Path, Sample } from './trackBuilder';
import { wander } from './wander';

/** from, to: share of the course · side: -1 left, 1 right · width, m · metres from the road edge to the near bank · way: 1 = where the road is level it runs with the race */
type Run = readonly [from: number, to: number, side: -1 | 1, width: number, gap: number, way: 1 | -1];
/** The sprint falls from the highland into the delta, and so does the water. It keeps to the low side of the banked bends: on the high side the edge of
 *  the road itself hid it. A calm reach at the start, falls into the swamp, white water that comes towards the driver on the long climb, slow bends in
 *  the forest, a last fall and the wide delta at the finish. */
const RUNS: Record<string, readonly Run[]> = {
  jungle: [[0, 0.02, -1, 48, 6, 1], [0.022, 0.0745, 1, 46, 3.6, 1], [0.109, 0.1255, 1, 26, 3.6, 1], [0.206, 0.262, 1, 50, 3.6, 1], [0.345, 0.3885, 1, 46, 3.6, 1], [0.402, 0.437, 1, 34, 3.6, -1], [0.571, 0.6, 1, 34, 3.6, 1],
    [0.7, 0.7255, 1, 42, 3.6, 1], [0.742, 0.7745, 1, 46, 3.6, 1], [0.792, 0.8245, 1, 42, 3.6, 1], [0.883, 0.921, 1, 62, 3.6, 1], [0.936, 0.962, 1, 42, 3.6, -1], [0.968, 0.9995, -1, 64, 3.6, 1]],
  // The ring has brooks instead of a river: each one drains a hollow of the forest. The outflow of the swamp, steps beside the two long hills, still water
  // where the road is at its lowest, and a pool before the last cleft
  canopy: [[0.0235, 0.0445, 1, 38, 3.6, 1], [0.322, 0.3505, -1, 32, 3.6, 1], [0.356, 0.3665, 1, 28, 3.6, 1], [0.3715, 0.396, -1, 36, 3.6, -1], [0.4055, 0.4215, 1, 32, 3.6, -1], [0.5005, 0.5385, -1, 36, 3.6, 1],
    [0.651, 0.686, 1, 54, 3.6, 1], [0.8065, 0.8245, 1, 34, 3.6, -1], [0.834, 0.8555, 1, 38, 3.6, -1], [0.923, 0.9385, 1, 40, 3.6, 1]],
};
export const hasRiver = (id: string | undefined) => !!(id && RUNS[id]);

/** what stands in the glades: a house on posts where seeds are dried, and a rack with strips of cloth */
export type Shed = 'trockenhaus' | 'gestell';

/** how far the river draws away from the road where it rises and where it goes under, samples (2 m) */
const MOUTH = 24;
/** The water stands this much below the edge of the road, m. The eye of the driver is 5 m above a road that is 60 m wide: at 2.6 m the edge hid all of it, at 1.5 m most (2026-12-30). At half a metre the water begins to show four metres behind the edge. */
const BELOW = 0.45, STEP = 0.8;
/** the far bank swings out this fast at the upper end and comes back this slowly at the lower one, metres per metre: whoever flies over the water is led back to
 *  the road at nine degrees, along a bank he can see */
const WIDEN = 0.62, LEAD = 0.17;
const DS = 2;
/** height of the road edge on a side, camber and all */
export const edgeOf = (s: Sample, side: number) => s.y + s.ramp - side * s.hw * s.bank;
const ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** one stretch of river along the main road, everything by sample from `i0` on */
export interface Reach {
  i0: number; n: number; side: -1 | 1; /** which way it runs: 1 with the race, -1 against it, 0 = it stands */ flow: Float32Array; gap: Float32Array; width: Float32Array; level: Float32Array; /** 0 still … 1 white water */ white: Float32Array; /** 0 under the rock … 1 open */ open: Float32Array;
  /** metres beside the road edge a pod may fly, 0 = the road ends as it always did */ fly: Float32Array;
  /** coves behind the far bank: still water where people live. `at` = sample of the reach, `bank` = metres from the road edge to where the flight path ends, `deep` = metres of water behind it */ coves: { at: number; bank: number; deep: number }[];
}
/** what a sample of the road knows of the river beside it: enough for the ground under a pod */
export interface Shore { side: -1 | 1; gap: number; level: number; /** metres beside the road edge that are open to the pods */ fly: number }

/** Height of the water under a pod that has left the road, null = it is not over the river. */
export function overRiver(s: Sample | undefined, lat: number): number | null { const w = s?.shore; return w && w.fly > 0 && lat * w.side > s!.hw + w.gap - 0.5 ? w.level : null; }

/** a side of the road without a border of its own: a river or a glade */
export const opened = (s: Sample, side: number): boolean => s.shore?.side === side || !!gladeOn(s, side);
/** the glade on the side `lat` points to. Both sides of a road can be open at once: with room for one only, the second took the ground away from the first (2026-12-31) */
export const gladeOn = (s: Sample, lat: number): Shore | undefined => (lat * (s.glade?.side ?? 0) > 0 ? s.glade : lat * (s.gladeToo?.side ?? 0) > 0 ? s.gladeToo : undefined);

/** a road goes on in the open here and nothing else begins or ends on this side */
const plain = (s: Sample, side: number) => !(s.roof > 0) && !s.tun && !s.bridge && !s.underpass && !s.gap && !s.zeroG && !s.lake && s.ramp === 0 && !(side > 0 ? s.openR : s.openL);

/** How far a pod may leave the road where there is no water, metres, by the kind of country (cuts.ts): out to the foot of the rock where a valley is wide.
 *  A gorge stays a gorge, over an abyss there is nothing to fly on, and at the start and the finish people stand (user, issue #39). */
const BACK = 0.3, GLADE: Partial<Record<Kind, number>> = { T: 24, V: 42, B: 62, O: 62 };
/** samples (2 m) without a glade before a fork */
const FORK = 78;
/** … and this many without houses on the open land. A rival that sees something ahead, however far beside the road, leaves its line for a moment: 400 m after the last
 *  house it still came into the fork two metres further out and touched the wedge at 81 % of its speed (unit check „alts:“, 2027-01-02). It leaves the view of the fork free as well */
const CALM = 360;
/** Where the open land ends stands a row of boulders (borderRocks.ts), lowest height and how much more, m: on dry land, along the far bank. The physics takes a border
 *  of rock for solid up to its top. Without one `hL` / `hR` were 0 and the pod slid along a field nobody saw (user, issue #39: „crash into the border“). A pod hovers
 *  with its belly 1.7 m above the edge of the road: a lower row would let it go over and into that field again */
export const RIM_LOW = 2.6; const RIM = { dry: 2.7, wet: 1.5 };
/** Where somebody lives or something stands beside the road the glade ends: share of the course, side, half its length (samples). The places themselves are in
 *  courses/tatooine.ts, a unit check holds the two together. */
const LIVED: Record<string, readonly (readonly [f: number, side: -1 | 1, half: number])[]> = {
  jungle: [[0.05, -1, 50], [0.095, 1, 50], [0.283, -1, 50], [0.33, 1, 50], [0.452, -1, 50], [0.545, -1, 50], [0.632, 1, 50], [0.683, -1, 50], [0.846, 1, 50], [0.868, -1, 50], [0.139, -1, 38], [0.154, 1, 40], [0.173, -1, 38], [0.512, 1, 36], [0.733, -1, 36], [0.928, -1, 36],
    [0.03, 1, 18], [0.131, 1, 22], [0.163, 1, 22], [0.181, -1, 20], [0.504, -1, 22], [0.518, 1, 20], [0.727, -1, 18], [0.924, -1, 18]],
  canopy: [[0.0305, -1, 46], [0.157, 1, 46], [0.18, -1, 46], [0.229, -1, 46], [0.2465, 1, 46], [0.296, -1, 46], [0.337, 1, 46], [0.361, -1, 46], [0.385, 1, 46], [0.4135, -1, 46], [0.432, -1, 46], [0.4725, 1, 46], [0.513, 1, 46], [0.53, 1, 46], [0.641, -1, 46], [0.668, -1, 46],
    [0.712, -1, 46], [0.817, -1, 46], [0.8455, -1, 46], [0.93, -1, 46], [0.1645, 1, 30], [0.3645, -1, 30], [0.468, 1, 30], [0.7165, -1, 30], [0.881, -1, 30], [0.2365, 1, 34], [0.15, -1, 30], [0.6325, 1, 28], [0.8865, -1, 28]],
};

export class River {
  readonly reaches: Reach[] = []; /** open land beside the road without water */ readonly glades: Reach[] = []; /** what `ask` found is a glade */ dry = false; /** metres beside the road that are open there */ fly = 0; private readonly where = new Map<Sample, number>();
  /** what `ask` found */ gap = 0; width = 0; level = 0; white = 0; open = 0;

  constructor(readonly id: string, readonly road: Path, private readonly others: readonly Path[], /** the climb, the edge and the landing of every Abwurf: the road keeps its borders there */ shut: readonly (readonly [number, number])[] = []) {
    const S = road.samples, N = S.length; for (let i = 0; i < N; i++) this.where.set(S[i], i);
    /** room beside the road at a sample until the next road begins, m */
    const room = (i: number, side: number) => {
      const s = S[i]; let free = 400;
      const look = (list: readonly Sample[], own: boolean) => { for (let k = 0; k < list.length; k += 3) { if (own && Math.abs(k - i) < 110) continue; const q = list[k], x = q.x - s.x, z = q.z - s.z; if (x * x + z * z > 52000) continue; const across = (x * s.rx + z * s.rz) * side, along = x * s.tx + z * s.tz; if (across > 0 && Math.abs(along) < q.hw + 12) free = Math.min(free, across - s.hw - q.hw - 15); } };
      look(S, true); for (const p of others) if (p !== road) look(p.samples, false); return free;
    };
    for (const [k, [from, to, side, wide, away, way]] of (RUNS[id] ?? []).entries()) {
      const a0 = Math.round(from * (N - 1)), b0 = Math.round(to * (N - 1)), seed = 17 + k * 29, starts = from < 0.001, ends = to > 0.999;
      // the longest stretch in it where the road is an open road and nothing else is near
      let i0 = a0, n = 0; for (let i = a0, first = a0; i <= b0; i++) { const ok = plain(S[i], side) && !shut.some(([a, b]) => i > a && i < b) && (i % 4 || room(i, side) > away + 15); if (!ok) first = i + 1; else if (i - first + 1 > n) { i0 = first; n = i - first + 1; } }
      if (n < 3 * MOUTH) continue;
      const at = (j: number) => S[Math.max(0, Math.min(N - 1, i0 + j))], f = () => new Float32Array(n), r: Reach = { i0, n, side, flow: f(), gap: f(), width: f(), level: f(), white: f(), open: f(), fly: f(), coves: [] };
      // ---- height: the edge of the road on its side, long hills only, never above the lowest edge nearby. Water comes up where the road has a crest and runs
      // off to both sides, in a hollow it goes under: a river that could only fall lay ten metres below the road wherever the road climbs again
      const y = Float32Array.from({ length: n }, (_, j) => { let sum = 0, low = 1e9; for (let q = -21; q <= 21; q += 3) { const v = edgeOf(at(j + q), side); sum += v; if (q >= -6 && q <= 6) low = Math.min(low, v); } return Math.min(sum / 15, low + 0.55) - BELOW; });
      // Water does not lie on a slope: it stands in pools and falls from one to the next, a step of `STEP` metres at a time. On a steep hill the pools are short
      for (let j = 0; j < n; j++) { const q = y[j] / STEP, k = Math.floor(q); r.level[j] = STEP * (k + ss(0.52, 1, q - k)); }
      for (let j = 0; j < n; j++) { let low = 1e9; for (let q = -4; q <= 4; q++) low = Math.min(low, edgeOf(at(j + q), side)); r.level[j] = Math.min(r.level[j], low - 0.42); }
      const calm = (v: Float32Array, reach: number, passes: number) => { for (let pass = 0; pass < passes; pass++) { const c = v.slice(); for (let j = 0; j < n; j++) { const m = Math.min(reach, j, n - 1 - j); let sum = 0; for (let q = -m; q <= m; q++) sum += c[j + q]; v[j] = sum / (2 * m + 1); } } };
      calm(r.level, 2, 2); const slope = (j: number, m: number) => (r.level[Math.min(n - 1, j + m)] - r.level[Math.max(0, j - m)]) / ((Math.min(n - 1, j + m) - Math.max(0, j - m)) * DS);
      for (let j = 0; j < n; j++) r.flow[j] = Math.max(-1, Math.min(1, way * 0.3 - slope(j, 9) * 90)); calm(r.flow, 6, 2);
      // ---- plan: the far bank swings out where the river rises and comes back to the road before it leaves it
      const far = f();
      for (let j = 0; j < n; j++) {
        const s = (i0 + j) * DS, end = Math.min(starts ? 1e9 : j, ends ? 1e9 : n - 1 - j), drop = Math.abs(slope(j, 3)); r.open[j] = ss(0, MOUTH, end);
        r.gap[j] = away * (0.86 + 0.34 * wander(s / 58, seed + 9)); r.white[j] = Math.min(1, Math.max(0, drop - 0.02) * 7);
        let e = r.gap[j] + wide * (0.8 + 0.44 * wander(s / 82, seed)) * (1 - 0.2 * Math.min(1, drop * 5)); const q = at(j), turn = q.curv * side;
        if (turn > 0) e = Math.min(e, 0.84 / turn - q.hw); // (inside a bend the rows would cross before they reach the far bank)
        far[j] = Math.max(r.gap[j] + 7, Math.min(e, j % 4 ? 1e9 : room(i0 + j, side)));
      }
      for (let j = 0; j < n; j++) if (j % 4) far[j] = Math.min(far[j], Math.max(far[j - (j % 4)], far[Math.min(n - 1, j - (j % 4) + 4)]));
      const slow = (v: Float32Array, up: number, back: number) => { for (let j = 1; j < n; j++) v[j] = Math.min(v[j], v[j - 1] + DS * up); for (let j = n - 2; j >= 0; j--) v[j] = Math.min(v[j], v[j + 1] + DS * back); };
      if (!starts) for (let j = 0; j < Math.min(n, MOUTH); j++) far[j] = r.gap[j] + 8; if (!ends) for (let j = Math.max(0, n - MOUTH); j < n; j++) far[j] = r.gap[j] + 8; slow(far, WIDEN, ends ? 9 : LEAD);
      calm(far, 5, 3); calm(r.gap, 5, 3); calm(r.white, 2, 2);
      // ---- where the pods may go: up to the far bank. Not at the start and not at the finish, people stand there
      for (let j = 0; j < n; j++) { const u = j / (n - 1); r.fly[j] = starts || (ends && u > 0.72) ? 0 : Math.max(0, far[j] - 2.4); }
      if (!starts) { r.fly[0] = 0; r.fly[n - 1] = 0; slow(r.fly, WIDEN, LEAD); } if (Math.max(...r.fly) < away + 12) r.fly.fill(0);
      // ---- coves: here and there the water reaches further back than the pods may fly (user, issue #39: more bays)
      const cove = f(), long = r.fly.reduce((k, v) => k + (v > 20 ? 1 : 0), 0);
      for (const u of long > 260 ? [0.3, 0.62] : long > 100 ? [0.46] : ends && n > 70 ? [0.5] : []) {
        const c = Math.round(u * n), half = 34, turn = Math.max(0, at(c).curv * side), most = Math.min(turn > 0 ? 0.86 / turn - at(c).hw : 400, room(i0 + c, side), room(i0 + c - 20, side), room(i0 + c + 20, side)) - far[c] - 3, deep = Math.min(26 + 10 * wander(c / 7, seed + 21), most); if (deep < 14) continue;
        for (let j = Math.max(0, c - half); j <= Math.min(n - 1, c + half); j++) cove[j] = Math.max(cove[j], deep * ss(0, 0.62, 1 - Math.abs(j - c) / half) * (0.88 + 0.24 * wander(j / 5, seed + 23))); r.coves.push({ at: c, bank: far[c], deep });
      }
      calm(cove, 3, 2); for (let j = 0; j < n; j++) far[j] += cove[j];
      for (let j = 0; j < n; j++) { r.width[j] = far[j] - r.gap[j]; r.gap[j] += (1 - r.open[j]) * 46; } // (at its ends it draws away under the rock)
      this.reaches.push(r);
    }
    // ---- glades: wherever the valley is wide, nobody lives and no water runs
    const lived = [...(LIVED[id] ?? []).map(([f, sd, half]) => [f * (N - 1), sd, half] as const), ...this.reaches.flatMap(r => r.coves.map(c => [r.i0 + c.at, -r.side, 44] as const))];
    // A rival on its way into a branch takes an open side for the mouth of it (`enteringShortcut` in physics.ts): with a glade right before the fork it left the
    // road there and came in at 79 % of its speed (unit check „alts:“, 2026-12-31). The road keeps its edge until the fork
    const junction = (i: number) => others.some(p => p !== road && i > p.mainFrom - FORK && i < p.mainFrom + 6);
    for (const side of [-1, 1] as const) {
      const most = new Float32Array(N);
      for (let i = Math.round(N * 0.022); i < N * 0.955; i++) {
        const want = GLADE[kindAt(id, i / N, side > 0 ? 1 : 0) ?? 'S'] ?? 0; if (!want || junction(i) || shut.some(([a, b]) => i > a && i < b) || !plain(S[i], side) || lived.some(([at, sd, half]) => sd === side && Math.abs(i - at) < half) || this.reaches.some(r => r.side === side && i > r.i0 - 14 && i < r.i0 + r.n + 14)) continue;
        const turn = S[i].curv * side; let e = want * (0.72 + 0.5 * wander(i / 44, 311 + side * 7)); if (turn > 0) e = Math.min(e, 0.8 / turn - S[i].hw); most[i] = i % 4 ? e : Math.min(e, room(i, side) - 6);
      }
      for (let i = 0; i < N; i++) if (i % 4) most[i] = Math.min(most[i], most[i - (i % 4)], most[Math.min(N - 1, i - (i % 4) + 4)]);
      for (let a = 0; a < N; a++) {
        if (most[a] < 9) continue; let b = a; while (b + 1 < N && most[b + 1] >= 9) b++; const n = b - a + 1, i0 = a; a = b; if (n < 40) continue;
        const f = () => new Float32Array(n), r: Reach = { i0, n, side, flow: f(), gap: f().fill(5.6), width: f(), level: f(), white: f(), open: f(), fly: Float32Array.from(most.subarray(i0, i0 + n)), coves: [] };
        // (opens fast and closes at seventeen degrees: whoever is out there is led back along rock he can see. `BACK` is steeper than the river's `LEAD`, on dry land the wall stands in plain view. The ground follows the road, a hand lower)
        r.fly[0] = r.fly[n - 1] = 0; for (let j = 1; j < n; j++) r.fly[j] = Math.min(r.fly[j], r.fly[j - 1] + DS * WIDEN); for (let j = n - 2; j >= 0; j--) r.fly[j] = Math.min(r.fly[j], r.fly[j + 1] + DS * BACK);
        for (let j = 0; j < n; j++) { let sum = 0; for (let q = -4; q <= 4; q++) sum += edgeOf(S[Math.max(0, Math.min(N - 1, i0 + j + q))], side); r.level[j] = Math.min(sum / 9, edgeOf(S[i0 + j], side) + 0.1) - 0.3; }
        if (r.fly.reduce((m, v) => Math.max(m, v), 0) > 10) this.glades.push(r);
      }
    }
  }

  /** what every sample of the road has to know. The sides that are open to the pods have no border of their own */
  mark() {
    for (const list of [this.reaches, this.glades]) for (const r of list) for (let j = 0; j < r.n; j++) {
      const s = this.road.samples[r.i0 + j], fly = r.fly[j]; if (fly < 1.5) continue; const open: Shore = { side: r.side, gap: r.gap[j], level: r.level[j], fly };
      if (list !== this.glades) s.shore = open; else if (s.glade) s.gladeToo = open; else s.glade = open;
      // (measured from the highest edge within ten metres: on a hill of 14 % the nose of a pod stood over the lower border ahead of it)
      const S = this.road.samples, i = r.i0 + j; let top = -1e9; for (let q = -5; q <= 5; q++) top = Math.max(top, edgeOf(S[Math.max(0, Math.min(S.length - 1, i + q))], r.side));
      const rim = RIM_LOW + top - edgeOf(s, r.side) + (list === this.glades ? RIM.dry : RIM.wet) * wander(i / 7, 911 + r.side * 3) ** 1.6;
      if (r.side > 0) { s.wallR = s.hw + fly; s.hR = rim; s.rockR = true; s.openR = true; } else { s.wallL = s.hw + fly; s.hL = rim; s.rockL = true; s.openL = true; }
    }
  }

  /** Small things on the open land, in loose groups. Seven metres of free way stay between them and the road, four and a half in front of the boulders: a pod can always go round */
  sheds(): { i: number; lat: number; r: number; dress: Shed }[] {
    const out: { i: number; lat: number; r: number; dress: Shed }[] = [], calm = (i: number) => this.others.some(p => p !== this.road && i > p.mainFrom - CALM && i < p.mainFrom + 6);
    this.glades.forEach((g, k) => {
      const put = (j: number, r: number, u: number, dress: Shed) => {
        if (j < 14 || j > g.n - 15 || calm(g.i0 + j)) return; let free = 1e9; for (let q = -8; q <= 8; q += 2) free = Math.min(free, g.fly[j + q]); const room = free - 11.5 - 2 * r; if (room < 0) return;
        out.push({ i: g.i0 + j, lat: g.side * (this.road.samples[g.i0 + j].hw + 7 + r + room * u), r, dress });
      };
      for (let j = 20 + Math.round(12 * wander(k * 3.7, 401)), n = 0; j < g.n - 18; j += 27 + Math.round(24 * wander(n * 1.9 + k, 409)), n++) {
        const u = wander(n * 2.3 + k * 5.1, 419); put(j, 2.8 + 0.5 * wander(n + k, 421), u, 'trockenhaus'); put(j + 7, 2.1, 1 - u, 'gestell'); if (wander(n * 3.1 + k, 431) > 0.55) put(j - 8, 2.5, 1 - u * 0.6, 'trockenhaus');
      }
    });
    return out;
  }

  /** the river beside a sample on the side `lat`, `along` metres further down the road */
  ask(s: Sample, lat: number, along: number): boolean {
    const i = this.where.get(s); if (i === undefined) return false; const sd = lat >= 0 ? 1 : -1;
    for (const list of [this.reaches, this.glades]) for (const r of list) {
      if (r.side !== sd) continue; const f = i - r.i0 + Math.max(-6, Math.min(6, along / DS)); if (f < 0 || f > r.n - 1) continue;
      const a = Math.floor(f), b = Math.min(r.n - 1, a + 1), t = f - a, m = (v: Float32Array) => v[a] + (v[b] - v[a]) * t;
      this.gap = m(r.gap); this.width = m(r.width); this.level = m(r.level); this.white = m(r.white); this.open = m(r.open); this.fly = m(r.fly); this.dry = list === this.glades; return true;
    }
    return false;
  }
  /** metres beside the road a wall has to leave free at sample `i` of the main road, 0 = there is no water */
  room(i: number, side: number): number { for (const list of [this.reaches, this.glades]) for (const r of list) { const j = i - r.i0; if (r.side === side && j >= 0 && j < r.n) return Math.max(r.open[j] > 0.35 ? (r.gap[j] + r.width[j] + 11) * ss(0.35, 0.8, r.open[j]) : 0, r.fly[j] > 0 ? r.fly[j] + (list === this.glades ? 6 : 4) : 0); } return 0; }
  /** height of the bed or the bank at `e` metres from the road edge, given the ground `h` that would lie there without the river (after `ask`) */
  dig(e: number, h: number, rough: number): number {
    // (a glade: level ground from the edge of the road out to its rim, then whatever the land does. Under the road the land stays where it was: at the height
    //  of the edge it came up through the middle of every banked bend, 2026-12-30)
    if (this.dry) { const y = this.level + 0.02 + (rough - 0.5) * 0.2 * ss(4, 14, e); return this.fly < 1.5 ? h : h + (y - h) * ss(-2.2, -0.2, e) * (1 - ss(this.fly - 1, this.fly + 9, e)); }
    const half = this.width / 2, out = Math.abs(e - this.gap - half) - half;
    if (out < 0) { const u = 1 + out / half; return Math.min(h, this.level - 0.3 - Math.min(3.4, half * 0.17) * (1 - u * u) * (0.8 + 0.4 * rough)); }
    // the near bank is a flat bar of sand and gravel: it keeps the water in, whatever the land does behind it, and hides nothing. The far one climbs
    const near = e < this.gap + half; return Math.max(Math.min(h, this.level + 0.18 + out * (near ? 0.07 + 0.05 * rough : 0.4 + 0.5 * rough) + (near ? 0 : 2.4 * rough * Math.min(1, out / 7))), out < 9 ? this.level + (near ? 0.16 : 0.4) * Math.min(1, out / 1.6) : -1e9);
  }
  private flight: Set<number> | null = null;
  /** do pods fly over this point beside the road? For whoever builds without knowing which sample he stands at (cliffFace.ts) */
  flown(x: number, z: number): boolean {
    const key = (px: number, pz: number) => (Math.round(px / 2) + 20000) * 65536 + Math.round(pz / 2) + 20000;
    if (!this.flight) { const c = (this.flight = new Set<number>()), S = this.road.samples; for (const list of [this.reaches, this.glades]) for (const r of list) for (let j = 0; j < r.n - 1; j++) for (const t of [0, 0.5]) {
      const a = S[r.i0 + j], b = S[r.i0 + j + 1], fly = r.fly[j] + (r.fly[j + 1] - r.fly[j]) * t; for (let e = 0; e < fly; e += 1.3) { const la = r.side * (a.hw + e), lb = r.side * (b.hw + e), xa = a.x + a.rx * la, za = a.z + a.rz * la; c.add(key(xa + (b.x + b.rx * lb - xa) * t, za + (b.z + b.rz * lb - za) * t)); }
    } }
    return this.flight.has(key(x, z));
  }
  /** something as wide as `r` would stand in the water or on its very edge (after `ask`) */
  wets(e: number, r: number): boolean { return !this.dry && e > this.gap - 1.5 - r && e < this.gap + this.width + 1.5 + r; }

  /** nothing solid may stand here: water, or ground the pods fly over (after `ask`) */
  keeps(e: number, r: number): boolean { return this.wets(e, r) || (this.dry && this.fly > 1.5 && e < this.fly + 1.5 + r); }

  /** Stones the water has left lying: in the steps between the pools and along the far bank. Where pods fly they stay lower than a pod floats. Places on the bed, sizes in metres */
  stones(land: (x: number, z: number) => number, amount: number): { x: number; y: number; z: number; r: number; ox: number; oz: number }[] {
    const S = this.road.samples, out: { x: number; y: number; z: number; r: number; ox: number; oz: number }[] = [], h = (n: number) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
    this.reaches.forEach((r, k) => { for (let j = 0; j < r.n; j++) {
      const s = S[r.i0 + j], many = (0.05 + 0.85 * r.white[j]) * amount, open = r.fly[j] > 0; let q = j * 3.1 + k * 977;
      for (let c = 0; c < 3; c++) { q += 11.7; if (h(q) > many) continue; const bank = h(q + 1) > 0.3 + 0.6 * r.white[j], u = bank ? 1.02 + 0.1 * h(q + 3) : open ? 0.7 + 0.3 * h(q + 3) : 0.08 + 0.84 * h(q + 3), size = Math.min(open && !bank ? 0.9 : 9, 0.45 + 2.9 * h(q + 4) ** 3.2 * (bank ? 0.8 : 1));
        const e = r.gap[j] + r.width[j] * u; if (e < 5 + size) continue; const x = s.x + s.rx * r.side * (s.hw + e), z = s.z + s.rz * r.side * (s.hw + e); out.push({ x, y: land(x, z), z, r: size, ox: s.rx * r.side, oz: s.rz * r.side }); }
    } });
    return out;
  }
}
