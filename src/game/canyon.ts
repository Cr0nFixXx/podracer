// ===== Canyons of the desert world (remake, 2026-12-28) =====
// Until now the land beside every road of this world was pressed flat (12 cm per metre) and a canyon was two sheets with a straight top edge.
// Here the road runs at the bottom of a landscape that has been cut: a plateau with its own height, and into it slots, gorges, valleys,
// basins and ledges with an abyss on one side. A plan per course says what a stretch is on its left and on its right (`PLANS`); the
// terrain (`terrain.ts`) cuts the coarse shape, `canyonWalls` lays the face in front of it: talus, benches, joints, overhanging beds.
// Collision and racing line keep the borders the track builder knows (`wallL` / `wallR`): rock only ever stands behind them.
import * as THREE from 'three/webgpu';
import { coursePlaces } from './courses';
import { butte, valueNoise, type RimStone } from './landRim';
import { wander } from './roadBank';
import type { Sample, TrackData } from './trackBuilder';

/** part of the key under which the browser keeps the worked-out land: raise it whenever the shape of the canyons changes */
export const CANYON_REV = 3;

/** metres from the road edge to the foot of the wall · height of the plateau over the region of the road · depth of an abyss beside the road ·
 *  how much the foot wanders (share) */
type Cut = readonly [foot: number, high: number, fall: number, vary: number];
const CUTS = {
  /** slot: rock at both elbows */ S: [2.2, 80, 0, 0.5],
  /** gorge: a few metres of rubble, then the wall */ G: [9, 66, 0, 0.6],
  /** terraces */ T: [25, 58, 0, 0.55],
  /** valley with a floor of its own */ V: [54, 58, 0, 0.5],
  /** basin, walls far away */ B: [150, 64, 0, 0.3],
  /** room for stands, pits and crowds */ A: [128, 60, 0, 0.12],
  /** ledge: the ground falls away, the far wall stands across the abyss */ D: [150, 54, 48, 0.22],
  /** out on the plateau */ O: [230, 34, 0, 0.3],
} satisfies Record<string, Cut>;
type Kind = keyof typeof CUTS;
/** from this fraction of the course on: left, right */
type Stretch = readonly [at: number, left: Kind, right: Kind];

/** How the rock of a course breaks. `bed`: thickness of a bed, m · `bench`: width of the steps · `talus`: height of the rubble (share) ·
 *  `flute`: depth of the upright grooves, m · `relief`: how far soft beds stand back · `notch`: share of side valleys */
export interface RockStyle { bed: number; bench: number; talus: number; flute: number; relief: number; notch: number; seed: number }

const PLANS: Record<string, { stretches: Stretch[]; style: RockStyle }> = {
  // a river has cut this one: broad steps, long fans of rubble, two basins of salt and sand between the gorges
  boonta: { style: { bed: 3.1, bench: 1.15, talus: 0.24, flute: 0.7, relief: 1, notch: 0.5, seed: 11 }, stretches: [
    [0, 'A', 'A'], [0.022, 'V', 'T'], [0.05, 'T', 'V'], [0.086, 'G', 'G'], [0.105, 'S', 'S'], [0.2, 'T', 'G'], [0.215, 'S', 'S'], [0.276, 'G', 'D'], [0.305, 'D', 'T'], [0.33, 'D', 'D'], [0.363, 'T', 'T'],
    [0.386, 'S', 'S'], [0.433, 'B', 'V'], [0.47, 'B', 'B'], [0.532, 'T', 'D'], [0.578, 'D', 'D'], [0.617, 'V', 'G'], [0.63, 'D', 'S'], [0.664, 'V', 'S'], [0.716, 'V', 'V'], [0.75, 'T', 'V'], [0.78, 'V', 'T'], [0.8, 'S', 'S'], [0.886, 'V', 'V'], [0.905, 'D', 'D'], [0.972, 'A', 'A']] },
  // the town lives on a shelf half way up the wall: rock on one side, nothing on the other
  mosespa: { style: { bed: 1.7, bench: 0.55, talus: 0.1, flute: 0.35, relief: 1.35, notch: 0.75, seed: 53 }, stretches: [
    [0, 'A', 'A'], [0.02, 'V', 'V'], [0.056, 'T', 'D'], [0.09, 'T', 'T'], [0.1, 'S', 'D'], [0.139, 'S', 'V'], [0.164, 'S', 'D'], [0.19, 'T', 'V'], [0.221, 'V', 'T'], [0.25, 'T', 'D'], [0.265, 'S', 'D'], [0.325, 'T', 'T'], [0.352, 'V', 'B'], [0.4, 'B', 'B'], [0.438, 'S', 'S'], [0.476, 'G', 'G'],
    [0.49, 'T', 'G'], [0.52, 'S', 'S'], [0.62, 'G', 'G'], [0.638, 'D', 'T'], [0.686, 'D', 'D'], [0.72, 'D', 'V'], [0.754, 'V', 'D'], [0.79, 'G', 'G'], [0.872, 'V', 'V'], [0.93, 'V', 'A'], [0.955, 'A', 'A']] },
  // from the high plateau down through sheer red rock to the dunes
  dunepass: { style: { bed: 5.4, bench: 0.4, talus: 0.15, flute: 1.7, relief: 0.8, notch: 0.35, seed: 97 }, stretches: [
    [0, 'O', 'O'], [0.045, 'D', 'T'], [0.088, 'S', 'S'], [0.136, 'D', 'G'], [0.19, 'G', 'V'], [0.238, 'S', 'S'], [0.306, 'T', 'D'], [0.35, 'V', 'V'], [0.4, 'D', 'T'], [0.43, 'V', 'G'], [0.478, 'S', 'S'], [0.556, 'G', 'D'], [0.608, 'S', 'S'],
    [0.711, 'T', 'V'], [0.74, 'D', 'T'], [0.773, 'S', 'G'], [0.816, 'V', 'B'], [0.85, 'B', 'B'], [0.93, 'A', 'A']] },
};

const ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const h1 = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

/** Three passes of a box filter along a path, `r` samples to either side. */
function soften(a: Float32Array, r: number, closed: boolean) {
  const n = a.length, b = new Float32Array(n), at = (i: number) => closed ? ((i % n) + n) % n : Math.max(0, Math.min(n - 1, i));
  for (let pass = 0; pass < 3; pass++) { let s = 0; for (let k = -r; k <= r; k++) s += a[at(k)]; for (let i = 0; i < n; i++) { b[i] = s / (2 * r + 1); s += a[at(i + r + 1)] - a[at(i - r)]; } a.set(b); }
}

export class CanyonPlan {
  /** per path: [left, right] by sample */
  readonly foot: [Float32Array, Float32Array][] = [];
  readonly fall: [Float32Array, Float32Array][] = [];
  /** height of the plateau over the region of the road, by sample */
  readonly high: Float32Array[] = [];
  private where = new Map<Sample, [number, number]>();
  /** what `ask` found */
  F = 0; D = 0;

  constructor(readonly td: TrackData, readonly style: RockStyle, stretches: Stretch[], edgeDist: (x: number, z: number) => number) {
    const main = td.main, M = main.samples.length, places = coursePlaces(td);
    const kindAt = (f: number, side: 0 | 1): Kind => { let k: Kind = stretches[0][1 + side as 1 | 2]; for (const q of stretches) if (f >= q[0]) k = q[1 + side as 1 | 2]; return k; };
    for (const path of td.paths) {
      const S = path.samples, n = S.length, feet: [Float32Array, Float32Array] = [new Float32Array(n), new Float32Array(n)], falls: [Float32Array, Float32Array] = [new Float32Array(n), new Float32Array(n)], high = new Float32Array(n);
      for (let i = 0; i < n; i++) this.where.set(S[i], [path.id, i]);
      for (const sd of [0, 1] as const) {
        const side = sd ? 1 : -1, foot = feet[sd], fall = falls[sd], room = new Float32Array(n).fill(400), seed = this.style.seed + path.id * 31 + sd * 7;
        for (let i = 0; i < n; i++) {
          const q = S[i], kind: Kind = path === main ? kindAt(i / M, sd) : path.alt === 'gorge' ? 'S' : 'G', [F, H, down, vary] = CUTS[kind], s = i * 2, rock = sd ? q.hR > 0 && !q.rockR : q.hL > 0 && !q.rockL;
          // the foot wanders in long bays and short ones, and here and there a side valley opens
          let f = F * (1 + vary * (1.5 * (wander(s / 88, seed) - 0.5) + 0.9 * (wander(s / 31, seed + 3) - 0.5)));
          const cell = Math.floor(s / 270), mid = (cell + 0.22 + 0.56 * h1(cell * 3.7 + seed)) * 270, wide = 13 + 17 * h1(cell * 1.9 + seed), k = Math.max(0, 1 - Math.abs(s - mid) / wide);
          if (!rock && kind !== 'S' && down === 0 && h1(cell * 5.3 + seed * 1.7) < this.style.notch) f += (34 + 46 * h1(cell * 2.3 + seed)) * k * k * (3 - 2 * k);
          if (q.lake) f = Math.max(f, ((sd ? q.lakeR : q.lakeL) ?? 0) + 46);
          foot[i] = Math.log(Math.max(rock ? 0.6 : 1.4, f)); fall[i] = q.lake && !down ? 0 : down; high[i] += H / 2;
          if (i % 4 === 0) {
            // ground that something else is built on stays open, and the ridge to the next road keeps its own half
            for (let d = 6; d < 150; d += 8) { const x = q.x + q.rx * side * (q.hw + d), z = q.z + q.rz * side * (q.hw + d); if (edgeDist(x, z) < d * 0.74 - 2) { room[i] = d; break; } }
            for (const p of places) { const dx = p.x - q.x, dz = p.z - q.z, along = Math.abs(dx * q.tx + dz * q.tz), out = (dx * q.rx + dz * q.rz) * side - q.hw; if (along < p.r + 22 && out > -2 && out < 190) foot[i] = Math.max(foot[i], Math.log(out + p.r + 9)); }
          } else { room[i] = room[i - (i % 4)]; foot[i] = Math.max(foot[i], i % 4 ? foot[i - 1] * 0.6 + foot[i] * 0.4 : foot[i]); }
        }
        const closed = path.closed; soften(fall, 13, closed); const wish = foot.slice(); soften(foot, 7, closed);
        // the narrowest neighbour counts, eased in over forty metres; a built wall keeps the rock at its line
        const tight = room.slice(); for (let i = 0; i < n; i++) for (let k = -10; k <= 10; k += 2) { const j = closed ? (i + k + n) % n : Math.max(0, Math.min(n - 1, i + k)); tight[i] = Math.min(tight[i], room[j] + Math.abs(k) * 1.2); }
        for (let i = 0; i < n; i++) { const q = S[i], rock = sd ? q.hR > 0 && !q.rockR : q.hL > 0 && !q.rockL, far = tight[i]; foot[i] = Math.exp(rock ? Math.min(foot[i], wish[i] + 0.7) : foot[i]); if (far < 399) { foot[i] = Math.min(foot[i], Math.max(1.4, far * 0.52)); fall[i] *= ss(46, 120, far); } if (q.gap || q.bridge) fall[i] = Math.max(fall[i], 20); }
        // a wall opens and closes at 45 degrees at most: any faster and its face would stand along the line of sight
        for (let pass = 0; pass < 2; pass++) { for (let i = closed ? 0 : 1; i < n; i++) foot[i] = Math.min(foot[i], foot[(i - 1 + n) % n] + 1.9); for (let i = closed ? n - 1 : n - 2; i >= 0; i--) foot[i] = Math.min(foot[i], foot[(i + 1) % n] + 1.9); }
        // (2KW: and it turns its corners in a curve. The mouth of a side valley used to be folded like paper.)
        const round = foot.slice(); soften(round, 5, closed); for (let i = 0; i < n; i++) { const q = S[i], rock = sd ? q.hR > 0 && !q.rockR : q.hL > 0 && !q.rockL; if (!rock) foot[i] = Math.min(round[i], tight[i] < 399 ? Math.max(1.4, tight[i] * 0.56) : 1e9); }
      }
      soften(high, 40, path.closed); this.foot.push(feet); this.fall.push(falls); this.high.push(high);
    }
  }

  /** foot (`F`) and abyss (`D`) of the side `lat` of a sample, `along` metres further down the road */
  ask(s: Sample, lat: number, along: number): boolean {
    const w = this.where.get(s); if (!w) return false; const [p, i] = w, sd = lat >= 0 ? 1 : 0, a = this.foot[p][sd], b = this.fall[p][sd], n = a.length, closed = this.td.paths[p].closed, f = i + Math.max(-6, Math.min(6, along / 2)), k = Math.floor(f), t = f - k, i0 = closed ? (k + n) % n : Math.max(0, Math.min(n - 1, k)), i1 = closed ? (k + 1 + n) % n : Math.max(0, Math.min(n - 1, k + 1));
    this.F = a[i0] + (a[i1] - a[i0]) * t; this.D = b[i0] + (b[i1] - b[i0]) * t; return true;
  }
  /** foot of the wall beside a sample, metres from the road edge */
  footAt(s: Sample, side: number) { const w = this.where.get(s); return w ? this.foot[w[0]][side >= 0 ? 1 : 0][w[1]] : 9; }
  /** path and place of a sample */
  place(s: Sample) { return this.where.get(s); }
  /** how far the canyon of a sample reaches to its wider side, metres from the road edge */
  reach(s: Sample) { const w = this.where.get(s); return w ? Math.max(this.foot[w[0]][0][w[1]], this.foot[w[0]][1][w[1]]) : 0; }
  highOf(s: Sample) { const w = this.where.get(s); return w ? this.high[w[0]][w[1]] : 55; }
}

export function canyonPlan(td: TrackData, edgeDist: (x: number, z: number) => number): CanyonPlan | null { const p = PLANS[td.def?.id]; return p ? new CanyonPlan(td, p.style, p.stretches, edgeDist) : null; }

/** Where the terrain itself rises behind the foot of a wall: it stands `back` metres behind it (no triangle of the coarse mesh may reach
 *  through the fine face) and is up after `rise` more. */
export const WALL_RISE = 10;
export const wallBack = (cell: number) => cell * 1.5 + 1.5;
/** Where the land behind a wall begins to rise. (2KW: it began at `wallBack` too, and a triangle of the coarse mesh reaches 1.4 cells: long thin
 *  splinters of terrain stuck out of the faces wherever a bench leaned back. Now there is a cell between them, and the lid of the wall bridges it.) */
export const landBack = (cell: number) => cell * 2.6 + 1.5;

export interface WallInput { td: TrackData; plan: CanyonPlan; /** height of the drawn land */ land: (x: number, z: number) => number; /** highest ground allowed under a bridge; `own`: decks that do not count */ ceil: (x: number, z: number, own?: (q: Sample) => boolean) => number; /** metres to the nearest road edge */ edgeDist: (x: number, z: number) => number; /** height of the road surface at a place */ road?: (x: number, z: number) => number; cell: number; geometry: number; detail: number; /** gets the profile of every wall that stands at the road: metres beyond the edge, height, from foot to rim */ faces?: Map<Sample, (Float32Array | undefined)[]> }

/** The faces of the canyons as fine meshes in the material of the land, and the blocks that have come down from them. */
export function canyonWalls({ td, plan, land, ceil, edgeDist, road, cell, geometry, detail, faces }: WallInput): { parts: THREE.BufferGeometry[]; stones: RimStone[] } {
  const parts: THREE.BufferGeometry[] = [], stones: RimStone[] = [], st = plan.style, back = wallBack(cell), rise = landBack(cell), step = geometry >= 3 ? 1 : geometry === 2 ? 2 : 3;
  /** points per part of the profile: talus, wall, bench, wall, bench, wall, lid */
  /** feet of the walls that stand, by place: where two roads run side by side out of a fork each of them had its own wall on the same side, a metre
   *  or two apart, and their relief stuck through each other as long thin splinters (2KZA). Of two that look the same way the first one stands. */
  const feet = new Map<string, { x: number; z: number; y: number; ox: number; oz: number; p: number }[]>(), slot = (x: number, z: number) => `${Math.floor(x / 9)},${Math.floor(z / 9)}`;
  const twin = (x: number, z: number, y: number, ox: number, oz: number, p: number) => { const a = Math.floor(x / 9), b = Math.floor(z / 9); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const f of feet.get(`${a + i},${b + j}`) ?? []) if (f.p !== p && Math.abs(f.y - y) < 16 && ox * f.ox + oz * f.oz > 0.35 && Math.abs((x - f.x) * f.ox + (z - f.z) * f.oz) < 6.5 && Math.hypot(x - f.x, z - f.z) < 9) return true; return false; };
  const C = geometry >= 3 ? [6, 13, 4, 12, 4, 9, 5] : geometry === 2 ? [4, 9, 3, 8, 3, 6, 4] : [3, 5, 2, 5, 2, 4, 3], P = C.reduce((a, b) => a + b, 0);
  for (const path of td.paths) for (const side of [-1, 1] as const) {
    const S = path.samples, n = S.length, sd = side > 0 ? 1 : 0, F = plan.foot[path.id][sd], seed = st.seed * 3 + path.id * 41 + sd * 17, R = Math.floor((n - 1) / step) + 1;
    const ok = new Uint8Array(R), hard = new Uint8Array(R), B = new Float32Array(R), Y0 = new Float32Array(R), Y1 = new Float32Array(R);
    for (let r = 0; r < R; r++) {
      const q = S[r * step], wall = side > 0 ? q.wallR : q.wallL, rock = side > 0 ? q.hR > 0 && !q.rockR : q.hL > 0 && !q.rockL, f = F[r * step]; hard[r] = rock ? 1 : 0;
      const deck = !!q.bridge && !q.gap; // (2KW: a bridge that runs through the plateau has walls like any other road, they stand clear of its ribs and legs)
      if ((q.gap && !q.drop && !rock) || q.tun === 3 || q.zeroG || (side > 0 ? q.openR : q.openL) || f > 112) continue;
      const b = rock ? Math.max(wall, q.hw) + 0.4 : Math.max(q.hw + (deck ? Math.max(f, 5.5) : f), wall + 1), c = q.curv * side; if (c > 0 && (b + rise + WALL_RISE) * c > 0.74) continue;
      if ((rock ? [b + 5, b + rise + WALL_RISE + 6] : [b - Math.min(f * 0.6, 16), b, b + rise * 0.45, b + rise, b + rise + WALL_RISE + 6]).some(d => edgeDist(q.x + q.rx * side * d, q.z + q.rz * side * d) < 1.2)) continue; // (another road)
      const at = (d: number) => land(q.x + q.rx * side * d, q.z + q.rz * side * d), low = at(b - 1.5), top = at(b + rise + WALL_RISE + 2.5), edge = q.y + q.ramp - side * q.hw * q.bank; if (deck && top < edge + 6) continue;
      B[r] = b; Y0[r] = rock ? Math.min(low, edge - 0.9) : low; Y1[r] = rock ? Math.max(top, edge + Math.min(15, side > 0 ? q.hR : q.hL)) : top; if (Y1[r] - Y0[r] > (rock ? 3 : 8)) ok[r] = 1;
    }
    for (let r = 0; r < R; r++) if (ok[r]) { const q = S[r * step], ox = q.rx * side, oz = q.rz * side, x = q.x + ox * B[r], z = q.z + oz * B[r]; if (twin(x, z, Y0[r], ox, oz, path.id)) { ok[r] = 0; continue; } const k = slot(x, z), l = feet.get(k), f = { x, z, y: Y0[r], ox, oz, p: path.id }; if (l) l.push(f); else feet.set(k, [f]); }
    const at0 = path.closed ? Math.max(0, ok.findIndex(v => !v)) : 0, runs: number[][] = []; let cur: number[] | null = null;
    for (let k = 0; k < R; k++) { const r = (at0 + k) % R; if (ok[r]) { if (!cur) runs.push(cur = []); cur.push(r); } else cur = null; }
    for (const run of runs) {
      const L = run.length; if (L * step < 9) continue; const b = Float32Array.from(run, r => B[r]), y0 = Float32Array.from(run, r => Y0[r]), y1 = Float32Array.from(run, r => Y1[r]);
      for (let pass = 0; pass < 3; pass++) for (const a of [b, y0, y1]) { let p = a[0]; for (let r = 1; r < L - 1; r++) { const v = a[r]; a[r] = (p + 2 * v + a[r + 1]) / 4; p = v; } }
      // (2KZA: where a bridge passes close by, the wall as a whole sinks to a saddle below it. Each point for itself used to be pressed under the deck and
      //  its neighbour not: beside the bridge out of the first fork of the arena the face was torn into loose splinters.)
      const roof = new Float32Array(L).fill(1e9); { for (let r = 0; r < L; r++) { const here = run[r] * step, q = S[here], own = (d: Sample) => { const w = plan.place(d); if (!w || w[0] !== path.id) return false; const g = Math.abs(w[1] - here); return Math.min(g, path.closed ? n - g : g) < 90; }; for (let d = 0; d <= rise + WALL_RISE + 6; d += 2.5) roof[r] = Math.min(roof[r], ceil(q.x + q.rx * side * (b[r] + d), q.z + q.rz * side * (b[r] + d), own)); }
        for (let r = 1; r < L; r++) roof[r] = Math.min(roof[r], roof[r - 1] + 1.35 * step); for (let r = L - 2; r >= 0; r--) roof[r] = Math.min(roof[r], roof[r + 1] + 1.35 * step); } // (the beds stay level, the saddle is cut into them)
      const pos = new Float32Array(L * P * 3), tone = new Float32Array(L * P * 3), spl = new Float32Array(L * P * 4), U = new Float64Array(P), V = new Float64Array(P), W = new Uint8Array(P), cuts = new Float64Array(P), run0 = run[0] * step * 2; let arc = run0, lx = 0, lz = 0;
      // an end in the open comes down as a spur and dives into the land; beside a tunnel or a built wall it keeps its height (`landSeal.ts` closes it)
      const free0 = [0, 1].map(e => { const i = run[e ? L - 1 : 0] * step, d = e ? 1 : -1; if (hard[run[e ? L - 1 : 0]]) return false; for (let k = 0; k < 14; k++) { const s = S[path.closed ? (i + d * k + n) % n : Math.max(0, Math.min(n - 1, i + d * k))]; if (s.roof > 0 || s.tun) return false; }
        // (2KZA: where the land goes on as high beyond the end, a spur that comes down in front of it is a flap cut out of the mountain. It keeps its height there and runs into the land.)
        const m = e ? L - 1 : 0, s = S[path.closed ? (i + d * 7 + n) % n : Math.max(0, Math.min(n - 1, i + d * 7))], far = b[m] + rise + WALL_RISE + 3; return land(s.x + s.rx * side * far, s.z + s.rz * side * far) - y0[m] < 0.55 * (y1[m] - y0[m]); }), SPUR = 15 / step;
      if (free0[0] && free0[1] && L * step < 26) continue; // (a leaf of rock that stands alone: the land has a slope of its own there)
      // (2KZA: a ridge between two roads belongs half to each of them. Its two walls lean and step back into it, and where it was thin the relief of the
      //  one stuck out of the face of the other as loose splinters. No wall goes further than the middle, where another road is as near as its own.)
      const half = new Float32Array(L).fill(1e4); for (let r = 0; r < L; r++) { const q = S[run[r] * step], ox = q.rx * side, oz = q.rz * side, own = b[r] - q.hw; for (let d = 1.5; d < rise + WALL_RISE + 8; d += 1.5) if (edgeDist(q.x + ox * (b[r] + d), q.z + oz * (b[r] + d)) < own + d - 1.2) { half[r] = Math.max(0.6, d - 1.6); break; } }
      for (let r = 1; r < L; r++) half[r] = Math.min(half[r], half[r - 1] + 1.3 * step); for (let r = L - 2; r >= 0; r--) half[r] = Math.min(half[r], half[r + 1] + 1.3 * step);
      for (let r = 0; r < L; r++) {
        const here = run[r] * step, ownDeck = (d: Sample) => { const w = plan.place(d); if (!w || w[0] !== path.id) return false; const g = Math.abs(w[1] - here); return Math.min(g, path.closed ? n - g : g) < 90; }; // (the deck this wall stands beside is no roof over it)
        const sink = Math.min(free0[0] ? ss(0, SPUR, r) : 1, free0[1] ? ss(0, SPUR, L - 1 - r) : 1);
        const q = S[run[r] * step], end = ss(0, 11 / step, Math.min(r, L - 1 - r)), rock = hard[run[r]] === 1, foot = b[r] + (1 - end) * rise * 0.92, ox = q.rx * side, oz = q.rz * side, x0 = q.x + ox * foot, z0 = q.z + oz * foot, base = y0[r], H = Math.max(2, y1[r] - base - (1 - end) * 2.5);
        if (r) arc += Math.min(14, Math.hypot(x0 - lx, z0 - lz)); lx = x0; lz = z0;
        const w = (len: number, k: number) => wander(arc / len, seed + k), free = b[r] - q.hw, small = Math.min(1, H / 22);
        // the bones of this cross-section: how high the rubble lies, where the benches run, how wide they are
        const heap = rock || free < 7 ? H * 0.02 + 0.5 : Math.min(H * 0.42, H * st.talus * (0.45 + 1.25 * w(47, 1)) * (0.8 + 0.4 * w(13, 9))), run1 = Math.min(heap * (1.15 + 0.5 * w(29, 2)), Math.max(0.6, free - 3.5));
        const t1 = heap + (H - heap) * (0.28 + 0.3 * w(83, 3)), t2 = t1 + (H - t1) * (0.42 + 0.34 * w(61, 4)), calm = ss(0, 26 / step, Math.min(r, L - 1 - r)), l1 = calm * small * st.bench * (0.5 + 7.4 * w(57, 5) ** 2), l2 = calm * small * st.bench * (0.4 + 6.2 * w(43, 6) ** 2), // (the steps run out before the wall comes down: they lay across it as slanting lines)
          lean = 0.035 + 0.05 * w(37, 7);
        let j = 0; const put = (u: number, v: number, wall: number) => { U[j] = u; V[j] = v; W[j++] = wall; }, face = (c: number, u: number, lo: number, hi: number) => { for (let k = 0; k < c; k++) { const t = k / (c - 1); put(u + (hi - lo) * t * lean, mix(lo, hi, t), 1 + Math.round(t * 200)); } return u + (hi - lo) * lean; }, bench = (c: number, u: number, v: number, l: number) => { for (let k = 0; k < c; k++) { const t = (k + 1) / (c + 1); put(u + l * t, v + l * 0.26 * t * t + 0.12, 0); } };
        for (let k = 0; k < C[0]; k++) { const t = k / C[0]; put(-run1 * (1 - t), k ? heap * Math.pow(t, 1.25) : -1.8, 0); }
        let u = face(C[1], 0, heap, t1); bench(C[2], u, t1, l1); u = face(C[3], u + l1, t1 + l1 * 0.26, t2); bench(C[4], u, t2, l2); u = face(C[5], u + l2, t2 + l2 * 0.26, H);
        const lid0 = j; for (let k = 0; k < C[6]; k++) put(0, H, 0);
        const flute = (0.55 * Math.abs(Math.sin(arc / 2.9 + 1.4 * Math.sin(arc / 13))) + 0.9 * Math.abs(wander(arc / 5.7, seed + 12) * 2 - 1)) * st.flute;
        // how far the face stands back at each of its points; the benches between two faces follow both, else the sheet would fold over itself
        const cutAt = (k: number) => { const v = V[k], y = base + v, f = v / H, t = (W[k] - 1) / 200, cap = ss(0.86, 0.97, t) * (0.5 + 0.9 * w(9, 14)); // the hardest bed stands out over the ones below
          return butte(arc, y, Math.max(0.02, Math.min(1, f)), side, H) * st.relief * 0.9 + flute * small * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.8)) - cap * small + 0.5 * (valueNoise(arc / 1.7, y / 1.2 + seed) - 0.5); };
        for (let k = C[0]; k < lid0; k++) cuts[k] = W[k] ? cutAt(k) : -1e3;
        for (let k = C[0]; k < lid0; k++) if (cuts[k] === -1e3) { let a = k, b2 = k; while (!W[a]) a--; while (!W[b2]) b2++; cuts[k] = mix(cuts[a], cuts[b2], (k - a) / (b2 - a)); }
        let crown = 0;
        for (let k = 0; k < P; k++) {
          const e = r * P + k, wall = W[k]; let uu = U[k], v = V[k]; const y = base + v, f = v / H, bed = (y + 2.6 * valueNoise(arc / 74, seed)) / st.bed, bi = Math.floor(bed);
          if (wall) {
            uu += cuts[k];
          } else if (k >= C[0] && k < lid0) uu += cuts[k]; else if (k < C[0]) { uu += (valueNoise(arc / 3.1, k + seed) - 0.5) * 1.1 * Math.min(1, free / 12); if (k) v += (valueNoise(arc / 2.3, k * 1.7 + seed) - 0.5) * 0.7 * Math.min(1, heap / 4); }
          if (k < lid0) { uu = Math.min(uu, back - 1.2 + WALL_RISE * 0.8 * Math.max(0, Math.min(1, f))); crown = Math.max(rock ? 0.05 : -9, uu); } else uu = mix(crown + 0.5, rise + WALL_RISE + 6, (k - lid0) / (C[6] - 1)); if (rock) uu = Math.max(uu, k ? 0.05 : -0.3); if (uu > half[r] - (foot - b[r])) { uu = Math.max(rock ? 0.05 : -9, half[r] - (foot - b[r]) - 0.25 * (k < lid0 ? (k - C[0]) / (lid0 - C[0]) : 0)); if (k < lid0) crown = Math.min(crown, uu); }
          const x = x0 + ox * uu, z = z0 + oz * uu; let Y = base + v;
          if (k >= lid0) { const t = (k - lid0) / (C[6] - 1), g = land(x, z); Y = t > 0.98 ? g - 1.1 : mix(base + H + 0.12, g + 0.22, ss(0.5, 0.95, t)); }
          if (sink < 1 && !rock) Y = mix(Math.min(Y, land(x, z) - 0.9), Y, sink);
          if (roof[r] < 1e8) { // the saddle breaks off bed by bed, never in a straight line
            const B2 = st.bed * 2.1, c = (roof[r] - 1.2 - 5 * valueNoise(arc / 14, seed + 5) - 1.6 * valueNoise(arc / 4.7, seed + 9)) / B2, n2 = Math.floor(c); Y = Math.min(Y, Math.max(base + 1.4, (n2 + 0.12 * (c - n2)) * B2) + 0.8 * (valueNoise(arc / 4.3, k * 0.3 + seed) - 0.5)); }
          Y = Math.min(Y, ceil(x, z, ownDeck)); if (road && !rock && k <= C[0] && edgeDist(x, z) < 0) Y = Math.min(Y, road(x, z) + 0.08); // (rubble never lies on a road, not even on the one beside a fork)
          pos[e * 3] = x; pos[e * 3 + 1] = Y; pos[e * 3 + 2] = z;
          // beds of different sand: pale, rust, ochre. Hollows and the foot get less light, edges are bleached
          const stain = h1(bi * 3.31 + 5 + seed * 0.01), hue = (h1(bi * 7.7 + 2) - 0.45) * 0.17, deep = wall ? Math.min(1, Math.max(0, uu - U[k] - 1.2) / 5) : 0, lit = (wall ? 0.84 + 0.27 * stain : 0.97) * (1 - 0.3 * deep) * mix(0.8, 1, ss(0, 0.16, f)) * (wall > 176 ? 1.07 : 1) * (0.95 + 0.1 * valueNoise(arc / 6, y / 5));
          tone[e * 3] = lit * (1 + hue * (wall ? 1 : 0.4)); tone[e * 3 + 1] = lit; tone[e * 3 + 2] = lit * (1 - hue * (wall ? 1.35 : 0.5));
          spl[e * 4] = wall ? 0.08 : k < C[0] ? 0.85 : 0.42; spl[e * 4 + 2] = wall ? 0 : 0.25;
        }
        if (faces && rock && H > 14 && (path.id === 0 || path.alt === 'gorge')) {
          const f = new Float32Array((lid0 - C[0]) * 2); for (let k = C[0]; k < lid0; k++) { const e = (r * P + k) * 3, i = (k - C[0]) * 2; f[i] = (pos[e] - q.x) * ox + (pos[e + 2] - q.z) * oz - q.hw; f[i + 1] = pos[e + 1]; }
          for (let k = 0; k < step; k++) { const s = S[run[r] * step + k]; if (!s) break; const both = faces.get(s) ?? [undefined, undefined]; both[sd] = f; faces.set(s, both); }
        }
        // blocks lie where they fell: on the rubble and out on the floor, in groups
        if (!rock && free > 9 && r % Math.ceil(9 / step) === 0 && w(39, 21) > 0.5) for (let c = 0, m = Math.round((1 + 3 * h1(arc * 0.37)) * Math.min(1.3, 0.4 + detail * 0.6)); c < m; c++) {
          const a = h1(arc * 1.7 + c * 9.1), size = (0.5 + 3.4 * h1(arc * 0.9 + c * 4.3) ** 3) * (H > 30 ? 1.25 : 0.8), d = b[r] - run1 * (0.1 + 1.5 * a) - size; if (d < q.hw + size + 1.5) continue; const x = q.x + ox * d, z = q.z + oz * d; stones.push({ x, y: land(x, z), z, r: size, ox, oz });
        }
      }
      // normals, and how steep the steepest face at a point is (the material turns to rock by that)
      const nor = new Float32Array(L * P * 3), steep = new Float32Array(L * P), idx: number[] = [], A = new THREE.Vector3(), Bv = new THREE.Vector3(), Q = new THREE.Vector3();
      const tri = (a: number, c: number, d: number) => { A.set(pos[c * 3] - pos[a * 3], pos[c * 3 + 1] - pos[a * 3 + 1], pos[c * 3 + 2] - pos[a * 3 + 2]); Bv.set(pos[d * 3] - pos[a * 3], pos[d * 3 + 1] - pos[a * 3 + 1], pos[d * 3 + 2] - pos[a * 3 + 2]); Q.crossVectors(A, Bv); const l = Q.length(); if (l < 1e-6) return; const sl = 1 - Q.y / l; for (const v of [a, c, d]) { nor[v * 3] += Q.x; nor[v * 3 + 1] += Q.y; nor[v * 3 + 2] += Q.z; if (sl > steep[v]) steep[v] = sl; } };
      for (let r = 0; r + 1 < L; r++) for (let j = 0; j + 1 < P; j++) { const a = r * P + j, e = a + 1, c = a + P, d = c + 1; if (side > 0) { tri(a, e, c); tri(e, d, c); } else { tri(a, c, e); tri(e, c, d); } }
      for (let e = 0; e < L * P; e++) { const l = Math.hypot(nor[e * 3], nor[e * 3 + 1], nor[e * 3 + 2]) || 1; for (let c = 0; c < 3; c++) nor[e * 3 + c] /= l; spl[e * 4 + 3] = Math.min(1, steep[e]); }
      const PIECE = Math.ceil(56 / step); for (let r0 = 0; r0 < L - 1; r0 += PIECE) {
        const r1 = Math.min(L - 1, r0 + PIECE), m = r1 - r0 + 1, g = new THREE.BufferGeometry(), cut = (a: Float32Array, c: number) => new THREE.BufferAttribute(a.slice(r0 * P * c, (r1 + 1) * P * c), c), uv = new Float32Array(m * P * 2); idx.length = 0;
        for (let e = 0; e < m * P; e++) { uv[e * 2] = pos[(r0 * P + e) * 3] / 30; uv[e * 2 + 1] = pos[(r0 * P + e) * 3 + 2] / 30; }
        for (let r = 0; r + 1 < m; r++) for (let j = 0; j + 1 < P; j++) { const a = r * P + j, e = a + 1, c = a + P, d = c + 1; if (side > 0) idx.push(a, e, c, e, d, c); else idx.push(a, c, e, e, c, d); }
        g.setAttribute('position', cut(pos, 3)); g.setAttribute('normal', cut(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', cut(tone, 3)); g.setAttribute('aSplat', cut(spl, 4)); g.setIndex(idx.slice()); g.computeBoundingSphere(); g.computeBoundingBox(); parts.push(g);
      }
    }
  }
  return { parts, stones };
}
