// ===== Canyons of the desert world (remake, 2026-12-28) =====
// Until now the land beside every road of this world was pressed flat (12 cm per metre) and a canyon was two sheets with a straight top edge.
// Here the road runs at the bottom of a landscape that has been cut: a plateau with its own height, and into it slots, gorges, valleys,
// basins and ledges with an abyss on one side. A plan per course says what a stretch is on its left and on its right (`PLANS`); the
// terrain (`terrain.ts`) cuts the coarse shape, `canyonWalls` lays the face in front of it: talus, benches, joints, overhanging beds.
// Collision and racing line keep the borders the track builder knows (`wallL` / `wallR`): rock only ever stands behind them.
import * as THREE from 'three/webgpu';
import { coursePlaces } from './courses';
import { valueNoise, type RimStone } from './landRim';
import { wander } from './roadBank';
import { Strata, within } from './strata';
import type { Sample, TrackData } from './trackBuilder';

/** part of the key under which the browser keeps the worked-out land: raise it whenever the shape of the canyons changes */
export const CANYON_REV = 10;

/** metres from the road edge to the foot of the wall · height of the plateau over the region of the road · depth of an abyss beside the road ·
 *  how much the foot wanders (share) · 1: no wall at all, the land climbs from here as the flank of a mountain */
type Cut = readonly [foot: number, high: number, fall: number, vary: number, flank?: number];
const CUTS = {
  /** slot: rock at both elbows */ S: [2.2, 80, 0, 0.5],
  /** gorge: a few metres of rubble, then the wall */ G: [9, 66, 0, 0.6],
  /** terraces */ T: [25, 58, 0, 0.55],
  /** valley with a floor of its own */ V: [54, 58, 0, 0.5],
  /** basin, walls far away */ B: [150, 64, 0, 0.3],
  /** room for stands, pits and crowds */ A: [128, 60, 0, 0.12],
  /** ledge: the ground falls away, the far wall stands across the abyss */ D: [150, 54, 48, 0.22],
  /** out on the plateau */ O: [230, 34, 0, 0.3],
  // (2LW, 2026-12-29: high mountains are no canyons. On the ice the land rises from the road as snow and rock, the summits stand close behind it.)
  /** flank: the slope begins beside the road */ H: [17, 104, 0, 0.5, 1],
  /** valley between two flanks */ W: [66, 108, 0, 0.38, 1],
  /** bowl of snow under the summits, room for places with a story */ K: [140, 116, 0, 0.26, 1],
  /** defile: rock at both elbows for thirty metres, above it the slopes lean back to the summits */ E: [2.2, 98, 0, 0.5, 0.56],
  // (2OA, 2026-12-29: the river world. The ground goes down to a bed beside the road, the wall of karst stands across the water, see river.ts.)
  /** river bank */ R: [80, 58, 5, 0.26],
} satisfies Record<string, Cut>;
type Kind = keyof typeof CUTS;
/** from this fraction of the course on: left, right */
type Stretch = readonly [at: number, left: Kind, right: Kind];

/** How the rock of a course breaks. `bed`: thickness of a bed, m · `bench`: width of the steps · `talus`: height of the rubble (share) ·
 *  `flute`: depth of the upright grooves, m · `relief`: how far soft beds stand back · `notch`: share of side valleys */
export interface RockStyle { bed: number; bench: number; talus: number; flute: number; relief: number; notch: number; seed: number; /** height of the plateau against that of the desert */ tall?: number; /** samples over which a wall comes down to the ground where it ends (2OA) */ taper?: number }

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
  // (step 2LR, 2026-12-29: the ice courses ran over flat snow between two sheets of tin. Each has a landscape of its own now.)
  // a glacier: thick banks that break into upright blocks, narrow crevasses, ledges over the drop where the ice has calved
  frost: { style: { bed: 6.4, bench: 0.5, talus: 0.11, flute: 1.9, relief: 0.5, notch: 0.38, seed: 29, tall: 0.92 }, stretches: [
    [0, 'A', 'A'], [0.022, 'W', 'H'], [0.045, 'H', 'W'], [0.072, 'H', 'H'], [0.092, 'E', 'E'], [0.127, 'H', 'H'], [0.14, 'K', 'W'], [0.178, 'H', 'H'], [0.188, 'E', 'E'], [0.218, 'D', 'H'], [0.268, 'W', 'D'], [0.306, 'H', 'H'], [0.343, 'W', 'H'], [0.37, 'H', 'D'], [0.403, 'D', 'H'], [0.42, 'H', 'W'], [0.438, 'E', 'E'], [0.479, 'H', 'H'],
    [0.492, 'K', 'K'], [0.566, 'H', 'H'], [0.598, 'E', 'E'], [0.702, 'W', 'H'], [0.738, 'E', 'E'], [0.832, 'H', 'W'], [0.875, 'D', 'H'], [0.915, 'W', 'W'], [0.945, 'H', 'D'], [0.97, 'A', 'A']] },
  // a gorge the wind has worked on: thin beds of dark slate, snow on every step, walls that lean over the road, one bowl of powder low down
  howler: { style: { bed: 1.6, bench: 0.95, talus: 0.2, flute: 1.15, relief: 1.35, notch: 0.62, seed: 71, tall: 1.22 }, stretches: [
    [0, 'A', 'A'], [0.036, 'K', 'K'], [0.078, 'E', 'E'], [0.112, 'H', 'W'], [0.156, 'D', 'H'], [0.178, 'E', 'E'], [0.272, 'H', 'H'], [0.308, 'D', 'H'], [0.342, 'H', 'D'], [0.36, 'W', 'H'], [0.395, 'H', 'W'], [0.42, 'H', 'H'], [0.442, 'H', 'W'], [0.47, 'W', 'H'], [0.49, 'H', 'H'], [0.516, 'H', 'D'], [0.547, 'E', 'E'],
    [0.622, 'H', 'H'], [0.674, 'W', 'H'], [0.702, 'H', 'W'], [0.735, 'K', 'K'], [0.845, 'D', 'H'], [0.885, 'H', 'H'], [0.898, 'E', 'E'], [0.971, 'W', 'W'], [0.985, 'A', 'A']] },
  // (step 2OA, 2026-12-29: a brown road between two green hedges. Now a river has cut its way down through limestone: fluted walls, side valleys, cones of karst behind
  //  them, forest on every slope that holds soil, and the water beside the road from the highland to the delta)
  jungle: { style: { bed: 2.7, bench: 0.8, talus: 0.2, flute: 2.1, relief: 1.1, notch: 0.72, seed: 37, tall: 0.8, taper: 22 }, stretches: [
    [0, 'A', 'A'], [0.02, 'R', 'H'], [0.046, 'S', 'S'], [0.072, 'R', 'G'], [0.09, 'V', 'V'], [0.109, 'R', 'V'], [0.127, 'B', 'B'], [0.187, 'R', 'V'], [0.205, 'R', 'G'], [0.222, 'R', 'V'], [0.262, 'S', 'S'], [0.296, 'V', 'V'], [0.316, 'S', 'S'], [0.342, 'H', 'R'], [0.36, 'G', 'R'], [0.4, 'V', 'R'], [0.413, 'R', 'G'], [0.428, 'R', 'V'],
    [0.442, 'S', 'S'], [0.482, 'V', 'R'], [0.503, 'V', 'V'], [0.522, 'R', 'G'], [0.556, 'R', 'V'], [0.576, 'V', 'R'], [0.612, 'R', 'V'], [0.64, 'G', 'G'], [0.654, 'R', 'G'], [0.67, 'G', 'G'], [0.68, 'R', 'G'], [0.703, 'B', 'R'], [0.745, 'S', 'S'], [0.768, 'R', 'V'], [0.825, 'S', 'S'], [0.857, 'V', 'R'], [0.9, 'R', 'V'], [0.953, 'B', 'R'], [0.98, 'A', 'A']] },
  // (step 2OB, 2026-12-29: the floor of a forest of giants. Low steps of limestone under deep soil, wide hollows where a storm has made room, a gorge under each jump,
  //  and only where the course has walls anyway does the rock come close)
  canopy: { style: { bed: 3.6, bench: 1.25, talus: 0.34, flute: 1.3, relief: 0.85, notch: 0.66, seed: 83, tall: 0.6, taper: 24 }, stretches: [
    [0, 'A', 'A'], [0.03, 'V', 'V'], [0.044, 'B', 'B'], [0.099, 'S', 'S'], [0.129, 'V', 'T'], [0.15, 'T', 'V'], [0.19, 'V', 'V'], [0.222, 'B', 'T'], [0.252, 'V', 'V'], [0.27, 'D', 'D'], [0.292, 'T', 'V'], [0.32, 'V', 'G'], [0.343, 'B', 'V'], [0.392, 'D', 'D'], [0.41, 'V', 'T'], [0.434, 'S', 'S'], [0.464, 'T', 'V'],
    [0.495, 'V', 'T'], [0.522, 'T', 'V'], [0.536, 'S', 'S'], [0.6, 'V', 'T'], [0.608, 'G', 'G'], [0.626, 'D', 'V'], [0.65, 'B', 'T'], [0.69, 'V', 'V'], [0.704, 'T', 'T'], [0.724, 'V', 'G'], [0.754, 'S', 'S'], [0.797, 'T', 'V'], [0.812, 'V', 'T'], [0.835, 'B', 'B'], [0.87, 'V', 'V'], [0.889, 'T', 'T'], [0.907, 'V', 'D'], [0.924, 'V', 'B'], [0.939, 'S', 'S'], [0.969, 'T', 'T'], [0.985, 'A', 'A']] },
};

/** is the land of this course cut by a plan? Then the browser may keep it only together with `CANYON_REV`. */
export const isCut = (id: string | undefined) => !!id && id in PLANS;

const ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const h1 = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

/** Three passes of a box filter along a path, `r` samples to either side. */
function soften(a: Float32Array, r: number, closed: boolean) {
  const n = a.length, b = new Float32Array(n), at = (i: number) => closed ? ((i % n) + n) % n : Math.max(0, Math.min(n - 1, i));
  for (let pass = 0; pass < 3; pass++) { let s = 0; for (let k = -r; k <= r; k++) s += a[at(k)]; for (let i = 0; i < n; i++) { b[i] = s / (2 * r + 1); s += a[at(i + r + 1)] - a[at(i - r)]; } a.set(b); }
}

/** The five throws of the dice for one block of the rubble, kept: every point of the slope asks for the nine blocks round it (4C, 30.12.2026). */
const BLOCKS = 1 << 14, blockOf = new Float64Array(BLOCKS).fill(NaN), thrown = new Float64Array(BLOCKS * 5);
const block5 = (own: number) => { const k = (Math.imul(Math.floor(own * 10), 668265263) >>> 13) & (BLOCKS - 1), at = k * 5; if (blockOf[k] !== own) { blockOf[k] = own; thrown[at] = h1(own); thrown[at + 1] = h1(own * 1.7 + 1); thrown[at + 2] = h1(own * 2.3 + 2); thrown[at + 3] = h1(own * 0.7 + 3); thrown[at + 4] = h1(own * 3.1 + 4); } return at; };

/** Relief of the rubble at the foot of a wall, metres (step 2KZD): it came down in tongues, water has cut runnels between them, and blocks of every size stick
 *  out. It used to be a smooth ramp of seven points. `arc` along the wall · `d` up the slope from its toe · `run` its whole width · `heap` its height. */
export function scree(arc: number, d: number, run: number, heap: number, seed: number): number {
  const t = d / Math.max(0.5, run), a = arc + 3.4 * (valueNoise(d / 8.5, seed + 3) - 0.5), tongue = (Math.pow(Math.abs(valueNoise(a / 8.7, seed + 31) * 2 - 1), 0.8) - 0.4) * 2 * Math.min(1, heap / 9) * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.8)); let block = 0;
  for (const [cell, size, share] of [[6.5, 2.3, 0.36], [3.4, 1.1, 0.5]] as const) {
    const i = Math.floor(arc / cell), j = Math.floor(d / cell), big = Math.min(1, heap / (cell * 1.1));
    for (let p = i - 1; p <= i + 1; p++) for (let q = j - 1; q <= j + 1; q++) {
      const at = block5(p * 12.9 + q * 78.2 + seed + cell); if (thrown[at] > share) continue;
      const e = Math.hypot(arc - (p + 0.2 + 0.6 * thrown[at + 1]) * cell, d - (q + 0.2 + 0.6 * thrown[at + 2]) * cell) / (cell * (0.24 + 0.28 * thrown[at + 3])); if (e < 1) block = Math.max(block, size * (0.3 + 0.7 * thrown[at + 4]) * Math.min(1, (1 - e) * 2.4) * big);
    }
  }
  return ss(0, 0.16, t) * (tongue + block + 0.5 * (valueNoise(arc / 1.3, d / 1.1 + seed) - 0.5));
}

export class CanyonPlan {
  /** per path: [left, right] by sample */
  readonly foot: [Float32Array, Float32Array][] = [];
  readonly fall: [Float32Array, Float32Array][] = [];
  /** 0 wall … 1 flank of a mountain */
  readonly flank: [Float32Array, Float32Array][] = [];
  /** height of the plateau over the region of the road, by sample */
  readonly high: Float32Array[] = [];
  private where = new Map<Sample, [number, number]>();
  /** what `ask` found */
  F = 0; D = 0; L = 0;

  constructor(readonly td: TrackData, readonly style: RockStyle, stretches: Stretch[], edgeDist: (x: number, z: number) => number) {
    const main = td.main, M = main.samples.length, places = coursePlaces(td);
    const kindAt = (f: number, side: 0 | 1): Kind => { let k: Kind = stretches[0][1 + side as 1 | 2]; for (const q of stretches) if (f >= q[0]) k = q[1 + side as 1 | 2]; return k; };
    for (const path of td.paths) {
      const S = path.samples, n = S.length, feet: [Float32Array, Float32Array] = [new Float32Array(n), new Float32Array(n)], falls: [Float32Array, Float32Array] = [new Float32Array(n), new Float32Array(n)], leans: [Float32Array, Float32Array] = [new Float32Array(n), new Float32Array(n)], high = new Float32Array(n);
      for (let i = 0; i < n; i++) this.where.set(S[i], [path.id, i]);
      for (const sd of [0, 1] as const) {
        const side = sd ? 1 : -1, foot = feet[sd], fall = falls[sd], lean = leans[sd], room = new Float32Array(n).fill(400), seed = this.style.seed + path.id * 31 + sd * 7;
        for (let i = 0; i < n; i++) {
          const q = S[i], kind: Kind = path === main ? kindAt(i / M, sd) : path.alt === 'gorge' ? 'S' : 'G', [F, H, down, vary, flank = 0] = CUTS[kind] as Cut, s = i * 2, rock = sd ? q.hR > 0 && !q.rockR : q.hL > 0 && !q.rockL;
          // the foot wanders in long bays and short ones, and here and there a side valley opens
          let f = F * (1 + vary * (1.5 * (wander(s / 88, seed) - 0.5) + 0.9 * (wander(s / 31, seed + 3) - 0.5)));
          const cell = Math.floor(s / 270), mid = (cell + 0.22 + 0.56 * h1(cell * 3.7 + seed)) * 270, wide = 13 + 17 * h1(cell * 1.9 + seed), k = Math.max(0, 1 - Math.abs(s - mid) / wide);
          if (!rock && kind !== 'S' && down === 0 && h1(cell * 5.3 + seed * 1.7) < this.style.notch) f += (34 + 46 * h1(cell * 2.3 + seed)) * k * k * (3 - 2 * k);
          if (q.lake) f = Math.max(f, ((sd ? q.lakeR : q.lakeL) ?? 0) + 46);
          const water = q.stream?.side === side ? q.stream : null; if (water) f = Math.max(f, water.b + water.rim - q.hw + 14); // (2OC: the wall stands behind the river one flies on)
          foot[i] = Math.log(Math.max(rock ? 0.6 : 1.4, f)); fall[i] = water ? Math.max(5, down) : q.lake && !down ? 0 : down; lean[i] = rock ? Math.min(0.56, flank) : flank; high[i] += H * (style.tall ?? 1) / 2;
          if (i % 4 === 0) {
            // ground that something else is built on stays open, and the ridge to the next road keeps its own half
            for (let d = 6; d < 150; d += 8) { const x = q.x + q.rx * side * (q.hw + d), z = q.z + q.rz * side * (q.hw + d); if (edgeDist(x, z) < d * 0.74 - 2) { room[i] = d; break; } }
            for (const p of places) { const dx = p.x - q.x, dz = p.z - q.z, along = Math.abs(dx * q.tx + dz * q.tz), out = (dx * q.rx + dz * q.rz) * side - q.hw; if (along < p.r + 22 && out > -2 && out < 190) foot[i] = Math.max(foot[i], Math.log(out + p.r + 9)); }
          } else { room[i] = room[i - (i % 4)]; foot[i] = Math.max(foot[i], i % 4 ? foot[i - 1] * 0.6 + foot[i] * 0.4 : foot[i]); }
        }
        const closed = path.closed; soften(fall, 13, closed); soften(lean, 9, closed); const wish = foot.slice(); soften(foot, 7, closed);
        // the narrowest neighbour counts, eased in over forty metres; a built wall keeps the rock at its line
        const tight = room.slice(); for (let i = 0; i < n; i++) for (let k = -10; k <= 10; k += 2) { const j = closed ? (i + k + n) % n : Math.max(0, Math.min(n - 1, i + k)); tight[i] = Math.min(tight[i], room[j] + Math.abs(k) * 1.2); }
        for (let i = 0; i < n; i++) { const q = S[i], rock = sd ? q.hR > 0 && !q.rockR : q.hL > 0 && !q.rockL, far = tight[i]; foot[i] = Math.exp(rock ? Math.min(foot[i], wish[i] + 0.7) : foot[i]); if (far < 399) { foot[i] = Math.min(foot[i], Math.max(1.4, far * 0.52)); fall[i] *= ss(46, 120, far); } if (q.gap || q.bridge) fall[i] = Math.max(fall[i], 20); }
        // a wall opens and closes at 45 degrees at most: any faster and its face would stand along the line of sight
        for (let pass = 0; pass < 2; pass++) { for (let i = closed ? 0 : 1; i < n; i++) foot[i] = Math.min(foot[i], foot[(i - 1 + n) % n] + 1.9); for (let i = closed ? n - 1 : n - 2; i >= 0; i--) foot[i] = Math.min(foot[i], foot[(i + 1) % n] + 1.9); }
        // (2KW: and it turns its corners in a curve. The mouth of a side valley used to be folded like paper.)
        const round = foot.slice(); soften(round, 5, closed); for (let i = 0; i < n; i++) { const q = S[i], rock = sd ? q.hR > 0 && !q.rockR : q.hL > 0 && !q.rockL; if (!rock) foot[i] = Math.min(round[i], tight[i] < 399 ? Math.max(1.4, tight[i] * 0.56) : 1e9); }
      }
      soften(high, 40, path.closed); this.foot.push(feet); this.fall.push(falls); this.flank.push(leans); this.high.push(high);
    }
  }

  /** foot (`F`) and abyss (`D`) of the side `lat` of a sample, `along` metres further down the road */
  ask(s: Sample, lat: number, along: number): boolean {
    const w = this.where.get(s); if (!w) return false; const [p, i] = w, sd = lat >= 0 ? 1 : 0, a = this.foot[p][sd], b = this.fall[p][sd], c = this.flank[p][sd], n = a.length, closed = this.td.paths[p].closed, f = i + Math.max(-6, Math.min(6, along / 2)), k = Math.floor(f), t = f - k, i0 = closed ? (k + n) % n : Math.max(0, Math.min(n - 1, k)), i1 = closed ? (k + 1 + n) % n : Math.max(0, Math.min(n - 1, k + 1));
    this.F = a[i0] + (a[i1] - a[i0]) * t; this.D = b[i0] + (b[i1] - b[i0]) * t; this.L = c[i0] + (c[i1] - c[i0]) * t; return true;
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

/** points per part of a cross-section, by the setting "Geometrie": talus, wall, bench, wall, bench, wall, lid */
const profile = (geometry: number) => geometry >= 3 ? [16, 18, 5, 17, 5, 13, 11] : geometry === 2 ? [9, 12, 3, 11, 3, 8, 7] : [3, 5, 2, 5, 2, 4, 3];
/** the grid of a finished wall, for the tools: points of rubble at the foot, points of the lid, points per row */
export const WALL_GRID = (geometry: number) => { const c = profile(geometry); return { foot: c[0], lid: c[6], all: c.reduce((a, b) => a + b, 0) }; };

/** 4CF: several workers build the walls of one course. Every stretch of wall has a number, a share builds only its own ones, `joinWalls` in landWork.ts puts them back in order. */
export interface WallShare { of: number; n: number; /** work the first share has besides, in rows of wall */ first?: number }
/** what a share has built: per stretch its number and where its meshes and stones begin; the profiles as [stretch, path, sample, side, face] */
export interface WallMarks { runs: [run: number, part: number, stone: number][]; profiles: [run: number, path: number, sample: number, side: 0 | 1, face: Float32Array][] }
/** Which share builds which stretch: the longest first, each to the one that has least to do. The same for everybody who asks. */
export function dealWalls(cost: number[], { n, first = 0 }: Pick<WallShare, 'n' | 'first'>): number[] {
  const load = Array.from({ length: n }, (_, i) => i ? 0 : first), out = new Array<number>(cost.length).fill(0);
  for (const i of cost.map((_, k) => k).sort((a, b) => cost[b] - cost[a] || a - b)) { let k = 0; for (let j = 1; j < n; j++) if (load[j] < load[k]) k = j; load[k] += cost[i]; out[i] = k; } return out;
}

export interface WallInput { td: TrackData; plan: CanyonPlan; /** height of the drawn land */ land: (x: number, z: number) => number; /** highest ground allowed under a bridge; `own`: decks that do not count */ ceil: (x: number, z: number, own?: (q: Sample) => boolean) => number; /** metres to the nearest road edge */ edgeDist: (x: number, z: number) => number; /** height of the road surface at a place */ road?: (x: number, z: number) => number; cell: number; geometry: number; detail: number; /** gets the profile of every wall that stands at the road: metres beyond the edge, height, from foot to rim */ faces?: Map<Sample, (Float32Array | undefined)[]>; /** is told why a place gets no wall (`tools/ci/nackt.ts`) */ skipped?: (path: number, sample: number, side: number, why: string) => void; /** only the stretches of one worker (4CF) */ share?: WallShare }

/** The faces of the canyons as fine meshes in the material of the land, and the blocks that have come down from them. */
export function canyonWalls({ td, plan, land, ceil, edgeDist, road, cell, geometry, detail, faces, skipped, share }: WallInput): { parts: THREE.BufferGeometry[]; stones: RimStone[]; marks: WallMarks } {
  const parts: THREE.BufferGeometry[] = [], stones: RimStone[] = [], marks: WallMarks = { runs: [], profiles: [] }, st = plan.style, back = wallBack(cell), rise = landBack(cell), step = geometry >= 3 ? 1 : geometry === 2 ? 2 : 3;
  /** feet of the walls that stand, by place: where two roads run side by side out of a fork each of them had its own wall on the same side, a metre
   *  or two apart, and their relief stuck through each other as long thin splinters (2KZA). Of two that look the same way the first one stands. */
  const feet = new Map<string, { x: number; z: number; y: number; ox: number; oz: number; p: number }[]>(), slot = (x: number, z: number) => `${Math.floor(x / 9)},${Math.floor(z / 9)}`;
  const twin = (x: number, z: number, y: number, ox: number, oz: number, p: number) => { const a = Math.floor(x / 9), b = Math.floor(z / 9); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const f of feet.get(`${a + i},${b + j}`) ?? []) if (f.p !== p && Math.abs(f.y - y) < 16 && ox * f.ox + oz * f.oz > 0.35 && Math.abs((x - f.x) * f.ox + (z - f.z) * f.oz) < 6.5 && Math.hypot(x - f.x, z - f.z) < 9) return true; return false; };
  const C = profile(geometry), P = C.reduce((a, b) => a + b, 0), strata = new Strata(st.bed, st.seed), /* a low wall beside the road shows one or two beds of the canyon and no more: three smooth steps, cast in a mould. It breaks along thinner ones (2KZD) */ thin = new Strata(Math.max(0.95, st.bed * 0.36), st.seed + 5);
  const jobs: { path: TrackData['paths'][number]; side: -1 | 1; ok: Uint8Array; hard: Uint8Array; B: Float32Array; Y0: Float32Array; Y1: Float32Array; /** places where the rock stands behind a built wall */ behind?: Uint8Array; /** metres back to the rock behind a built wall: its top is a terrace that ends there */ terrace?: Float32Array; /** it runs round the tip of a ridge, along no road */ nose?: boolean }[] = [];
  for (const path of td.paths) for (const side of [-1, 1] as const) {
    const S = path.samples, n = S.length, sd = side > 0 ? 1 : 0, F = plan.foot[path.id][sd], R = Math.floor((n - 1) / step) + 1;
    const okB = new Uint8Array(R), BB = new Float32Array(R), YB0 = new Float32Array(R), YB1 = new Float32Array(R), deepB = new Float32Array(R); let built = 0;
    const ok = new Uint8Array(R), low1 = new Uint8Array(R), hard = new Uint8Array(R), B = new Float32Array(R), Y0 = new Float32Array(R), Y1 = new Float32Array(R);
    for (let r = 0; r < R; r++) {
      const q = S[r * step], wall = side > 0 ? q.wallR : q.wallL, rock = side > 0 ? q.hR > 0 && !q.rockR : q.hL > 0 && !q.rockL, f = F[r * step]; hard[r] = rock ? 1 : 0;
      const deck = !!q.bridge && !q.gap; // (2KW: a bridge that runs through the plateau has walls like any other road, they stand clear of its ribs and legs)
      const none = (why: string) => { skipped?.(path.id, r * step, side, why); };
      if ((q.gap && !q.drop && !rock) || q.tun === 3 || q.zeroG || (side > 0 ? q.openR : q.openL) || f > 300) { none('open'); continue; }
      const b = rock ? Math.max(wall, q.hw) + 0.4 : Math.max(q.hw + (deck ? Math.max(f, 5.5) : f), wall + 1), c = q.curv * side; if (c > 0 && (b + rise + WALL_RISE) * c > (rock ? 0.74 : 0.9)) { none('bend'); continue; }
      // (2KZD: walls more than 112 m away were left out. Behind every basin and across every abyss stood the bare coarse land, with an edge like a saw. A place
      //  that far away can belong to another stretch of road: that one builds the wall there.)
      if (f > 40 && [b, b + rise + WALL_RISE].some(d => edgeDist(q.x + q.rx * side * d, q.z + q.rz * side * d) < d - q.hw - 6)) { none('other'); continue; }
      if ((rock ? [b + 5, b + rise + WALL_RISE + 6] : [b - Math.min(f * 0.6, 16), b, b + rise * 0.45, b + rise]).some(d => edgeDist(q.x + q.rx * side * d, q.z + q.rz * side * d) < Math.min(1.2, d - q.hw - 0.5))) { none('road'); continue; } // (another road. 2KZD: in a slot the foot stands two metres beside the road, and its own road was taken for the other one: the narrowest places of all had no wall)
      // (2KZD: a ridge between two roads may be thinner than a wall is deep. Such ridges had no wall at all, 38 of 100 at the Dünenpass. Its crest is the top, and `half` keeps both faces apart.)
      const at = (d: number) => land(q.x + q.rx * side * d, q.z + q.rz * side * d), low = at(b - 1.5); let crest = b + rise + WALL_RISE + 2.5; if (!rock) for (let d = b + rise * 0.6; d < crest; d += 1.5) if (edgeDist(q.x + q.rx * side * d, q.z + q.rz * side * d) < d - q.hw - 1.2) { crest = d; break; }
      const top = Math.max(at(crest), crest > b + rise ? at((b + rise + crest) / 2) : -1e9), edge = q.y + q.ramp - side * q.hw * q.bank; if (deck && top < edge + 6) { none('deck'); continue; }
      B[r] = b; Y0[r] = rock ? Math.min(low, edge - 0.9) : low; Y1[r] = rock ? Math.max(top, edge + Math.min(15, side > 0 ? q.hR : q.hL)) : top; if (Y1[r] - Y0[r] > (rock ? 3 : 8)) ok[r] = 1; else { none('low'); low1[r] = 1; }
      // (2KZD: behind a low built wall the canyon goes on, on a terrace. Both used to be one sheet, and where the built one began the edge of the rock fell
      //  from seventy metres to fifteen along one slanting line. The rock runs on behind now, the built wall has a sheet of its own in front of it.)
      if (rock && ok[r] && f > wall - q.hw + 5) { const b2 = q.hw + f, l2 = at(b2 - 1.5); let c2 = b2 + rise + WALL_RISE + 2.5; for (let d = b2 + rise * 0.6; d < c2; d += 1.5) if (edgeDist(q.x + q.rx * side * d, q.z + q.rz * side * d) < d - q.hw - 1.2) { c2 = d; break; }
        const h2 = at(c2); if (h2 - l2 > 14 && h2 - Y1[r] > 10 && !(c > 0 && (b2 + rise + WALL_RISE) * c > 0.9)) { okB[r] = 1; BB[r] = b; YB0[r] = Y0[r]; YB1[r] = Math.min(Y1[r], l2 + 2.5); deepB[r] = b2 - b + 3.5; built++; B[r] = b2; Y0[r] = l2; Y1[r] = h2; hard[r] = 0; } }
    }
    // (2KZD: a dip of a few metres in the land behind used to cut the wall in two, with a ramp on either side of the gap)
    for (let r = 1; r < R; r++) if (low1[r] && ok[r - 1]) { let e = r; while (e < R && low1[e]) e++; if (e < R && ok[e] && (e - r) * step <= 8) for (let k = r; k < e; k++) { const t = (k - r + 1) / (e - r + 1); Y1[k] = Math.max(Y1[k], Y0[k] + mix(Y1[r - 1] - Y0[r - 1], Y1[e] - Y0[e], t) * 0.8); ok[k] = 1; } r = e; }
    for (let r = 0; r < R; r++) if (ok[r]) { const q = S[r * step], ox = q.rx * side, oz = q.rz * side, x = q.x + ox * B[r], z = q.z + oz * B[r]; if (twin(x, z, Y0[r], ox, oz, path.id)) { ok[r] = 0; skipped?.(path.id, r * step, side, 'twin'); continue; } const k = slot(x, z), l = feet.get(k), f = { x, z, y: Y0[r], ox, oz, p: path.id }; if (l) l.push(f); else feet.set(k, [f]); }
    // (2OA: a wall broke off upright, like a slab of concrete. It comes down over some forty metres now, unless it ends at the mouth of a tunnel.)
    if (st.taper) { const T = st.taper / step, far = new Float32Array(R).fill(1e9), hole = (r: number) => { const q = S[Math.max(0, Math.min(n - 1, r * step))]; return r < 0 || r >= R || q.roof > 0; }; let d = 1e9; for (let r = 0; r < R; r++) { d = ok[r] ? d + 1 : hole(r) ? 1e9 : 0; far[r] = Math.min(far[r], d); } d = 1e9; for (let r = R - 1; r >= 0; r--) { d = ok[r] ? d + 1 : hole(r) ? 1e9 : 0; far[r] = Math.min(far[r], d); }
      for (let r = 0; r < R; r++) if (ok[r] && far[r] < T) { const H = Y1[r] - Y0[r]; Y1[r] = Y0[r] + Math.max(Math.min(H, 1.8), H * ss(0, 1, far[r] / T) * (0.86 + 0.28 * h1(Math.floor(r * step / 5) + st.seed))); } }
    jobs.push({ path, side, ok, hard, B, Y0, Y1, behind: built ? okB : undefined }); if (built) jobs.push({ path, side, ok: okB, hard: okB, B: BB, Y0: YB0, Y1: YB1, terrace: deepB });
  }
  // (2KZD: the tip of a ridge between two roads faces neither of them. It had no wall: at a fork one looked straight at sixty metres of bare coarse land, a
  //  cloth hung between the ends of both walls. A wall of its own runs round it now, from one to the other.)
  { interface End { j: (typeof jobs)[number]; r: number; d: 1 | -1; x: number; z: number; y: number; top: number; ox: number; oz: number; tx: number; tz: number }
    const ends: End[] = [], used = new Set<End>(), from = rise + WALL_RISE * 0.5, g0 = td.main.samples[0], hand = Math.sign(g0.tx * g0.rz - g0.tz * g0.rx) || 1; let id = 900;
    for (const j of jobs) { if (j.terrace) continue; const S = j.path.samples, R = j.ok.length; for (let r = 0; r < R; r++) if (j.ok[r]) for (const d of [1, -1] as const) { const p = r - d; if (j.path.closed ? j.ok[(p + R) % R] : p >= 0 && p < R && j.ok[p]) continue; const q = S[r * step], ox = q.rx * j.side, oz = q.rz * j.side; ends.push({ j, r, d, x: q.x + ox * j.B[r], z: q.z + oz * j.B[r], y: j.Y0[r], top: j.Y1[r], ox, oz, tx: q.tx * d, tz: q.tz * d }); } }
    for (const a of ends) {
      if (used.has(a)) continue; let b: End | null = null, D = 130;
      for (const c of ends) { if (c.j.path === a.j.path || used.has(c)) continue; const dx = c.x - a.x, dz = c.z - a.z, l = Math.hypot(dx, dz); if (l < 12 || l >= D || Math.abs(a.y - c.y) > 20 || a.tx * c.tx + a.tz * c.tz < 0.25 || a.ox * dx + a.oz * dz < 0.2 * l || c.ox * dx + c.oz * dz > -0.2 * l) continue; D = l; b = c; }
      const say = (w: string) => skipped?.(id, a.r * step, a.j.side, `Nase ${a.j.path.id}/${a.r * step}${b ? ` bis ${b.j.path.id}/${b.r * step}` : ''}: ${w}`);
      if (!b) { say('allein'); continue; } let nx = a.tx + b.tx, nz = a.tz + b.tz; const nl = Math.hypot(nx, nz) || 1; nx /= nl; nz /= nl; const K = Math.max(6, Math.round(D / 2)), off = new Float32Array(K + 1), hit = new Uint8Array(K + 1); let hits = 0;
      for (let k = 1; k < K; k++) { // where the land rises, seen from the fork
        const t = k / K, px = mix(a.x, b.x, t), pz = mix(a.z, b.z, t), m = mix((a.y + a.top) / 2, (b.y + b.top) / 2, t), up = (s: number) => land(px + nx * s, pz + nz * s) > m; let s = -76; if (up(s)) continue; while (s < 74 && !(up(s) && up(s + 6))) s += 2; if (s >= 74) continue;
        let f = s - from; while (f < s - 3 && edgeDist(px + nx * f, pz + nz * f) < 2.4) f += 1; off[k] = f; hit[k] = 1; hits++; }
      if (hits < K * 0.3) { say(`Land steigt nur an ${hits} von ${K} Stellen`); continue; } for (let k = 0; k <= K; k++) if (!hit[k]) { let u = k, v = k; while (u > 0 && !hit[u]) u--; while (v < K && !hit[v]) v++; off[k] = mix(off[u], off[v], v > u ? (k - u) / (v - u) : 0); }
      for (let pass = 0; pass < 4; pass++) { let p = off[0]; for (let k = 1; k < K; k++) { const v = off[k]; off[k] = (p + 2 * v + off[k + 1]) / 4; p = v; } }
      // the line it follows: a few steps behind the first wall, round the tip, a few steps behind the other
      const line: [number, number][] = [], lead = (e: End, m: number) => { const r = e.r + e.d * m, q = e.j.path.samples[r * step]; if (!q || !e.j.ok[r]) return; const l = e.j.B[r] + 1.5; line.push([q.x + q.rx * e.j.side * l, q.z + q.rz * e.j.side * l]); }, M = Math.round(7 / step);
      for (let m = M; m > 0; m--) lead(a, m); for (let k = 0; k <= K; k++) line.push([mix(a.x, b.x, k / K) + nx * off[k], mix(a.z, b.z, k / K) + nz * off[k]]); for (let m = 1; m <= M; m++) lead(b, m);
      for (let pass = 0; pass < 6; pass++) { let p = line[0]; for (let k = 1; k < line.length - 1; k++) { const v = line[k]; line[k] = [(p[0] + 2 * v[0] + line[k + 1][0]) / 4, (p[1] + 2 * v[1] + line[k + 1][1]) / 4]; p = v; } }
      const pts: [number, number][] = [line[0]]; let rest = 2; for (let k = 1; k < line.length; k++) { const [x0, z0] = line[k - 1], [x1, z1] = line[k], l = Math.hypot(x1 - x0, z1 - z0); let at = rest; while (at <= l) { pts.push([x0 + (x1 - x0) * at / l, z0 + (z1 - z0) * at / l]); at += 2; } rest = at - l; }
      const n = pts.length, tan = (i: number) => { const p = pts[Math.max(0, i - 1)], q = pts[Math.min(n - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; }; if (n < 10 || n > 90) { say(`${n * 2} m lang`); continue; } const [mx, mz] = tan(n >> 1), into = -mz * nx + mx * nz > 0 ? 1 : -1, side = (into * hand > 0 ? 1 : -1) as 1 | -1;
      const R = Math.floor((n - 1) / step) + 1, ok = new Uint8Array(R), Y0 = new Float32Array(R), Y1 = new Float32Array(R), like = a.j.path.samples[a.r * step], samples = pts.map(([x, z], i): Sample => { const [tx, tz] = tan(i); return { ...like, x, z, tx, tz, rx: -tz * into * side, rz: tx * into * side, hw: -Math.max(0, edgeDist(x, z)), roof: 0, tun: undefined, bridge: false, gap: false, curv: 0, bank: 0, ramp: 0, hR: 0, hL: 0, openR: false, openL: false } as unknown as Sample; }), spots: { x: number; z: number; y: number; ox: number; oz: number; p: number }[] = [];
      for (let r = 0; r < R; r++) { const q = samples[r * step], ox = q.rx * side, oz = q.rz * side, at = (d: number) => land(q.x + ox * d, q.z + oz * d); Y0[r] = at(-1.5); Y1[r] = Math.max(at(rise + WALL_RISE + 2.5), at(rise + WALL_RISE * 0.6)); if (Y1[r] - Y0[r] > 8 && -q.hw > 0.6) ok[r] = 1; spots.push({ x: q.x, z: q.z, y: Y0[r], ox, oz, p: id }); }
      if (ok.reduce((s, v) => s + v, 0) < R * 0.6) { say('zu niedrig oder auf einer Strasse'); continue; } used.add(a); used.add(b); say(`gebaut, ${n * 2} m`);
      for (const f of spots) { const k = slot(f.x, f.z), l = feet.get(k); if (l) l.push(f); else feet.set(k, [f]); }
      jobs.push({ path: { ...a.j.path, id: id++, samples, closed: false } as TrackData['paths'][number], side, ok, hard: new Uint8Array(R), B: new Float32Array(R), Y0, Y1, nose: true });
    } }
  /** does another wall stand at a place? */
  const joins = (x: number, z: number, y: number, p: number) => { const a = Math.floor(x / 9), b = Math.floor(z / 9); for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (const f of feet.get(`${a + i},${b + j}`) ?? []) if (f.p !== p && Math.abs(f.y - y) < 20 && Math.hypot(x - f.x, z - f.z) < 21) return true; return false; };
  const stretches = jobs.map(({ path, ok }) => {
    const R = ok.length, at0 = path.closed ? Math.max(0, ok.findIndex(v => !v)) : 0, runs: number[][] = []; let cur: number[] | null = null;
    for (let k = 0; k < R; k++) { const r = (at0 + k) % R; if (ok[r]) { if (!cur) runs.push(cur = []); cur.push(r); } else cur = null; } return runs;
  });
  // (rows of a stretch, roughly as `sub` below will have them: only for a fair deal, the rock does not depend on it)
  const mine = share && share.n > 1 ? dealWalls(jobs.flatMap(({ path, side, B, nose }, j) => stretches[j].map(run => { let near = 1e9, len = 0; const F = nose ? null : plan.foot[path.id][side > 0 ? 1 : 0]; for (let r = 0; r < run.length; r++) { near = Math.min(near, F ? F[run[r] * step] : 10); if (r) { const p = path.samples[run[r - 1] * step], q = path.samples[run[r] * step]; len += Math.min(14 * step, Math.hypot(q.x + q.rx * side * B[run[r]] - p.x - p.rx * side * B[run[r - 1]], q.z + q.rz * side * B[run[r]] - p.z - p.rz * side * B[run[r - 1]])); } } return geometry < 3 ? run.length : Math.max(run.length, len / (near < 75 ? 1.1 : 1.8)); })), share) : null; let nr = -1;
  for (const [job, { path, side, ok, hard, B, Y0, Y1, terrace, behind, nose }] of jobs.entries()) {
    const S = path.samples, n = S.length, sd = side > 0 ? 1 : 0, F = nose ? null : plan.foot[path.id][sd], seed = st.seed * 3 + path.id * 41 + sd * 17, R = ok.length;
    for (const run of stretches[job]) {
      nr++; if (mine && mine[nr] !== share!.of) continue; marks.runs.push([nr, parts.length, stones.length]);
      const L = run.length; if (L * step < 9) { run.forEach(r => skipped?.(path.id, r * step, side, 'short')); continue; } const b = Float32Array.from(run, r => B[r]), y0 = Float32Array.from(run, r => Y0[r]), y1 = Float32Array.from(run, r => Y1[r]);
      for (let pass = 0; pass < 3; pass++) for (const a of [b, y0, y1]) { let p = a[0]; for (let r = 1; r < L - 1; r++) { const v = a[r]; a[r] = (p + 2 * v + a[r + 1]) / 4; p = v; } }
      // (2KZA: where a bridge passes close by, the wall as a whole sinks to a saddle below it. Each point for itself used to be pressed under the deck and
      //  its neighbour not: beside the bridge out of the first fork of the arena the face was torn into loose splinters.)
      const roof = new Float32Array(L).fill(1e9); { for (let r = 0; r < L; r++) { const here = run[r] * step, q = S[here], own = (d: Sample) => { const w = plan.place(d); if (!w || w[0] !== path.id) return false; const g = Math.abs(w[1] - here); return Math.min(g, path.closed ? n - g : g) < 90; }; for (let d = 0; d <= rise + WALL_RISE + 6; d += 2.5) roof[r] = Math.min(roof[r], ceil(q.x + q.rx * side * (b[r] + d), q.z + q.rz * side * (b[r] + d), own)); }
        for (let r = 1; r < L; r++) roof[r] = Math.min(roof[r], roof[r - 1] + 1.35 * step); for (let r = L - 2; r >= 0; r--) roof[r] = Math.min(roof[r], roof[r + 1] + 1.35 * step); } // (the beds stay level, the saddle is cut into them)
      let nearest = 1e9; for (const r of run) nearest = Math.min(nearest, F ? F[r * step] : 10); /* how far apart the feet of two rows really are: on the outside of a bend, across a basin, three or four times as far as the samples of the road (the rim of such a wall was all wedges, 2KZD) */ const apart = Array.from({ length: L - 1 }, (_, r) => { const p = S[run[r] * step], q = S[run[r + 1] * step]; return Math.hypot(q.x + q.rx * side * b[r + 1] - p.x - p.rx * side * b[r], q.z + q.rz * side * b[r + 1] - p.z - p.rz * side * b[r]); }).sort((x, y) => x - y)[Math.floor((L - 1) * 0.82)] ?? 2; const /** rows per sample: a metre apart beside the road, two across a basin */ sub = geometry < 3 ? 1 : Math.max(nearest < 75 ? 2 : 1, Math.min(5, Math.round(apart / (nearest < 75 ? 1.2 : 1.9)))), rows = (L - 1) * sub + 1, pos = new Float32Array(rows * P * 3), tone = new Float32Array(rows * P * 3), spl = new Float32Array(rows * P * 4), U = new Float64Array(P), V = new Float64Array(P), W = new Uint8Array(P), cuts = new Float64Array(P), run0 = run[0] * step * 2; let arc = run0, lx = 0, lz = 0;
      // an end in the open comes down as a spur; beside a tunnel or a built wall it keeps its height (`landSeal.ts` closes it)
      // (2KZD: a free end used to sink along one straight line, sixty metres over a stretch of thirty, and stood in front of the next wall like a flap of
      //  paper. It breaks down layer by layer now, as the saddles do, and only its last metres dive into the land.)
      const meets = [false, false], free0 = [0, 1].map(e => { const i = run[e ? L - 1 : 0] * step, d = e ? 1 : -1; { const q = S[i], c = b[e ? L - 1 : 0]; meets[e] = joins(q.x + q.rx * side * c, q.z + q.rz * side * c, y0[e ? L - 1 : 0], path.id); if (meets[e]) return false; } if (hard[run[e ? L - 1 : 0]]) return false; /* (2KZD: the wall of a side road begins where that of the main road leaves it. It goes on into that one, it does not come down in front of it) */ for (let k = 0; k < 14; k++) { const s = S[path.closed ? (i + d * k + n) % n : Math.max(0, Math.min(n - 1, i + d * k))]; if (s.roof > 0 || s.tun) return false; }
        // (2KZA: where the land goes on as high beyond the end, a spur that comes down in front of it is a flap cut out of the mountain. It keeps its height there and runs into the land.)
        const m = e ? L - 1 : 0, s = S[path.closed ? (i + d * 7 + n) % n : Math.max(0, Math.min(n - 1, i + d * 7))], far = b[m] + rise + WALL_RISE + 3; return land(s.x + s.rx * side * far, s.z + s.rz * side * far) - y0[m] < 0.55 * (y1[m] - y0[m]); }), DIVE = 5 / step;
      for (const e of [0, 1]) skipped?.(path.id, run[e ? L - 1 : 0] * step, side, `Ende ${hard[run[e ? L - 1 : 0]] ? 'gebaute Wand' : meets[e] ? 'trifft Wand' : free0[e] ? 'frei' : 'hohes Land oder Tunnel'}`);
      // (2KZD: every end that keeps its height breaks off within two metres. It used to be left open, and `sealLand` hung a foot twelve metres wide from it, a table cloth.)
      const whole2 = path.closed && L === R, steepEnd = [!free0[0] && !whole2, !free0[1] && !whole2];
      if (free0[0] && free0[1] && L * step < 26) { run.forEach(r => skipped?.(path.id, r * step, side, 'leaf')); continue; } // (a leaf of rock that stands alone: the land has a slope of its own there)
      for (const e of [0, 1]) if (free0[e]) { const m = e ? L - 1 : 0, len = Math.min(L, Math.max(9, Math.min(27, 0.38 * (y1[m] - y0[m]))) / step); for (let k = 0; k < len; k++) { const r = e ? L - 1 - k : k; roof[r] = Math.min(roof[r], y0[r] + 3 + (y1[r] - y0[r]) * Math.pow(k / len, 0.85) * 1.06); } }
      // (2KZA: a ridge between two roads belongs half to each of them. Its two walls lean and step back into it, and where it was thin the relief of the
      //  one stuck out of the face of the other as loose splinters. No wall goes further than the middle, where another road is as near as its own.)
      const half = new Float32Array(L).fill(1e4); if (!nose) for (let r = 0; r < L; r++) { const q = S[run[r] * step], ox = q.rx * side, oz = q.rz * side, own = b[r] - q.hw; for (let d = 1.5; d < rise + WALL_RISE + 8; d += 1.5) if (edgeDist(q.x + ox * (b[r] + d), q.z + oz * (b[r] + d)) < own + d - 1.2) { half[r] = Math.max(0.6, d - 1.6); break; } }
      for (let r = 1; r < L; r++) half[r] = Math.min(half[r], half[r - 1] + 1.3 * step); for (let r = L - 2; r >= 0; r--) half[r] = Math.min(half[r], half[r + 1] + 1.3 * step);
      // how far a point of the face may stand back before a triangle of the coarse land behind it would show
      const limit0 = (f: number) => back - 1.2 + WALL_RISE * 0.8 * Math.max(0, Math.min(1, f)), between = (a: Float32Array, r: number, t: number) => t ? a[r] + (a[r + 1] - a[r]) * t : a[r];
      const frame = (r2: number) => {
        const r = Math.min(L - 1, Math.floor(r2 / sub)), t0 = r2 / sub - r, whole = t0 === 0, rf = r + t0, here = run[r] * step, q = S[here], q1 = whole ? q : S[run[r + 1] * step], end = ss(0, 11 / step, Math.min(rf, L - 1 - rf)), rock = hard[run[r]] === 1 || (!whole && hard[run[r + 1]] === 1);
        let ox = q.rx + (q1.rx - q.rx) * t0, oz = q.rz + (q1.rz - q.rz) * t0; const turn = side / (Math.hypot(ox, oz) || 1); ox *= turn; oz *= turn;
        const px = q.x + (q1.x - q.x) * t0, pz = q.z + (q1.z - q.z) * t0, hw = q.hw + (q1.hw - q.hw) * t0, bR = between(b, r, t0), foot = bR + (1 - end) * rise * 0.92, x0 = px + ox * foot, z0 = pz + oz * foot, base = between(y0, r, t0), H = Math.max(2, between(y1, r, t0) - base - (1 - end) * 2.5);
        return { r, t0, whole, rf, here, q, rock, ox, oz, bR, foot, x0, z0, base, H, free: bR - hw };
      };
      // Benches run along the layers. Where one gives out and the next takes over there is no ramp between them: both have run out before (a slanting step,
      // lit from above, was the brightest line in the picture). So the first walk only finds out where that happens.
      // (2KZD: which way is into the rock? Across the road, as long as the wall runs along it. Where it turns into a side valley its relief and its ledges were
      //  still shifted across the road, that is along the face: it sheared, and a straight slanting edge sixty metres high was left at every corner.)
      const NX = new Float32Array(rows), NZ = new Float32Array(rows), TURN = new Float32Array(rows).fill(1); { const fx = new Float64Array(rows), fz = new Float64Array(rows), reach = 7 * sub; for (let r2 = 0; r2 < rows; r2++) { const f = frame(r2); fx[r2] = f.x0; fz[r2] = f.z0; NX[r2] = f.ox; NZ[r2] = f.oz; }
        for (let r2 = 0; r2 < rows; r2++) { let tx = 0, tz = 0; for (const k of [reach, reach >> 1, reach * 2]) { const a = Math.max(0, r2 - k), c = Math.min(rows - 1, r2 + k), dx = fx[c] - fx[a], dz = fz[c] - fz[a], l = Math.hypot(dx, dz) || 1; tx += dx / l; tz += dz / l; } const l = Math.hypot(tx, tz); if (l < 0.4) continue;
          let nx = -tz / l, nz = tx / l; const ax = NX[r2], az = NZ[r2]; if (nx * ax + nz * az < 0) { nx = -nx; nz = -nz; } nx = nx * 0.66 + ax * 0.34; nz = nz * 0.66 + az * 0.34; const m = Math.hypot(nx, nz) || 1; NX[r2] = nx / m; NZ[r2] = nz / m; TURN[r2] = Math.max(0.55, (nx * ax + nz * az) / m); } }
      const ARC = new Float64Array(rows), HEAP = new Float32Array(rows), T1 = new Float32Array(rows), T2 = new Float32Array(rows), whole1 = new Float32Array(rows).fill(60); { let a1 = NaN, a2 = NaN;
        for (let r2 = 0; r2 < rows; r2++) {
          const { rock, x0, z0, base, H, free } = frame(r2); if (r2) arc += Math.min(14, Math.hypot(x0 - lx, z0 - lz)); lx = x0; lz = z0; ARC[r2] = arc; const w = (len: number, k: number) => wander(arc / len, seed + k), bend = 2.6 * valueNoise(arc / 74, seed);
          const heap = rock || free < 7 ? H * 0.02 + 0.5 : Math.min(H * 0.42, H * st.talus * (0.45 + 1.25 * w(47, 1)) * (0.8 + 0.4 * w(13, 9))), shelf = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, strata.shelf(base + v + bend, st.bed * 1.6) - bend - base));
          const t1 = shelf(heap + (H - heap) * (0.28 + 0.3 * w(83, 3)), heap + H * 0.12, H * 0.72), t2 = shelf(t1 + (H - t1) * (0.42 + 0.34 * w(61, 4)), t1 + H * 0.08, H * 0.92); HEAP[r2] = heap; T1[r2] = t1; T2[r2] = t2;
          const b1 = base + t1 + bend, b2 = base + t2 + bend; if (Math.abs(b1 - a1) > 0.45 || Math.abs(b2 - a2) > 0.45) whole1[r2] = whole1[r2 - 1] = 0; a1 = b1; a2 = b2;
        }
        for (let r2 = 1; r2 < rows; r2++) whole1[r2] = Math.min(whole1[r2], whole1[r2 - 1] + ARC[r2] - ARC[r2 - 1]); for (let r2 = rows - 2; r2 >= 0; r2--) whole1[r2] = Math.min(whole1[r2], whole1[r2 + 1] + ARC[r2 + 1] - ARC[r2]); }
      for (let r2 = 0; r2 < rows; r2++) {
        const { r, t0, whole, rf, here, q, rock, ox, oz, bR, foot, x0, z0, base, H, free } = frame(r2); arc = ARC[r2]; const nx = NX[r2], nz = NZ[r2], limit = (f: number) => limit0(f) * TURN[r2];
        const ownDeck = (d: Sample) => { const w = plan.place(d); if (!w || w[0] !== path.id) return false; const g = Math.abs(w[1] - here); return Math.min(g, path.closed ? n - g : g) < 90; }; // (the deck this wall stands beside is no roof over it)
        const last = L - 1 - rf, sink = Math.min(free0[0] ? ss(0, DIVE, rf) : steepEnd[0] ? Math.min(1, rf) : 1, free0[1] ? ss(0, DIVE, last) : steepEnd[1] ? Math.min(1, last) : 1), gone1 = (steepEnd[0] && rf < 1) || (steepEnd[1] && last < 1), roofR = between(roof, r, t0), halfR = (between(half, r, t0) - (foot - bR)) * TURN[r2], w = (len: number, k: number) => wander(arc / len, seed + k), small = Math.min(1, H / 22), low = H < 19, beds = low ? thin : strata, rough = low ? Math.min(1, 0.42 + H / 17) : small, bend = 2.6 * valueNoise(arc / 74, seed), col = beds.column(arc, seed), calm = ss(0, 26 / step, Math.min(rf, L - 1 - rf)), ledge = calm * (whole1[r2] < 1.6 ? 0 : whole1[r2] < 4.2 ? 0.4 : whole1[r2] < 8.5 ? 0.75 : 1); // (it grows block by block; a smooth curve looked molten)

        // the bones of this cross-section: how high the rubble lies, along which layers the benches run, how wide they are, what is missing at the rim
        const heap = HEAP[r2], t1 = T1[r2], t2 = T2[r2], run1 = Math.min(heap * (1.15 + 0.5 * w(29, 2)), Math.max(0.6, free - 3.5)), lean = 0.02 + 0.036 * w(37, 7);
        const l1 = Math.min(Math.max(0.3, limit(t1 / H) - 5.4 - lean * t1), ledge * small * st.bench * (0.5 + 7.4 * w(57, 5) ** 2)), l2 = Math.min(Math.max(0.3, limit(t2 / H) - 5.4 - lean * t2 - l1), ledge * small * st.bench * (0.4 + 6.2 * w(43, 6) ** 2)); // (the steps run out before the wall comes down: they lay across it as slanting lines)
        const gone = H > 14 ? strata.rim(col, H) * calm * (rock ? 0.6 : 1) : 0, level = strata.edge(base + H - gone + bend) - bend - base, top = Math.max(t2 + H * 0.05, gone > 0.4 && Math.abs(level - H + gone) < 2.4 && level < H + 0.6 ? level : H - gone);
        let j = 0; const put = (u: number, v: number, wall: number) => { U[j] = u; V[j] = v; W[j++] = wall; };
        const face = (c: number, u: number, lo: number, hi: number) => { const gap = (hi - lo) / (c - 1); for (let k = 0; k < c; k++) { const t = k / (c - 1); let v = mix(lo, hi, t); if (k && k < c - 1) { const e = strata.edge(base + v + bend) - bend - base; if (Math.abs(e - v) < gap * 0.45) v = e + (k & 1 ? 0.05 : -0.05); } put(u + (hi - lo) * t * lean, v, 1 + Math.round(t * 200)); } return u + (hi - lo) * lean; }; // (a point near the edge of a layer lies on it: the edges run level and sharp)
        const bench = (c: number, u: number, v: number, l: number) => { for (let k = 0; k < c; k++) { const t = (k + 1) / (c + 1); put(u + l * t, v + l * 0.26 * t * t + 0.12 + Math.min(1, l / 2.5) * (1.25 * valueNoise(arc / 2.9, k * 1.31 + seed) * valueNoise(arc / 9.7, seed + 17) + 0.3 * valueNoise(arc / 1.1, k * 2.7 + seed)), 0); } }; // (rubble lies on it)
        for (let k = 0; k < C[0]; k++) { const t = k / C[0]; put(-run1 * (1 - t), k ? heap * Math.pow(t, 1.25) : -1.8, 0); }
        let u = face(C[1], 0, heap, t1); bench(C[2], u, t1, l1); u = face(C[3], u + l1, t1 + l1 * 0.26, t2); bench(C[4], u, t2, l2); u = face(C[5], u + l2, t2 + l2 * 0.26, Math.max(t2 + l2 * 0.26 + 0.4, top));
        const lid0 = j, crest = V[j - 1]; for (let k = 0; k < C[6]; k++) put(0, crest, 0);
        const flute = 0.95 * Math.abs(wander(arc / 5.7, seed + 12) * 2 - 1) * st.flute * Math.min(1, 2.2 * w(39, 23));
        // how far the face stands back at each of its points; the benches between two faces follow both, else the sheet would fold over itself
        const cutAt = (k: number) => { const v = V[k], y = base + v, t = (W[k] - 1) / 200, cap = ss(0.86, 0.97, t) * (0.5 + 0.9 * w(9, 14)); // the hardest bed stands out over the ones below
          return rough * (beds.cut(col, y + bend, Math.max(0, Math.min(1, v / H)), st.relief) + flute * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.8)) - cap) + 0.5 * (valueNoise(arc / 1.7, y / 1.2 + seed) - 0.5) + 0.2 * (valueNoise(arc / 0.83, y / 0.71 + seed) - 0.5); };
        for (let k = C[0]; k < lid0; k++) cuts[k] = W[k] ? cutAt(k) : -1e3;
        // (2KZD: a ledge only ever goes into the rock. Where the face below it stood further back than the one above, it folded outwards and showed its smooth
        //  underside, a sheet of paper stuck into the wall. The upper metres of the lower face come forward there and carry it.)
        for (const [from, a, c] of [[C[0], C[0] + C[1] - 1, C[0] + C[1] + C[2]], [C[0] + C[1] + C[2], C[0] + C[1] + C[2] + C[3] - 1, C[0] + C[1] + C[2] + C[3] + C[4]]] as const) { const lack = U[a] + cuts[a] + 0.25 - U[c] - cuts[c]; if (lack > 0) for (let k = from; k <= a; k++) cuts[k] -= lack * ss(7.5, 0.5, V[a] - V[k]); }
        for (let k = C[0]; k < lid0; k++) if (cuts[k] === -1e3) { let a = k, b2 = k; while (!W[a]) a--; while (!W[b2]) b2++; cuts[k] = mix(cuts[a], cuts[b2], (k - a) / (b2 - a)); }
        const open = roofR > base + H + 9; /* (`roof` is the lowest deck over the whole cross-section: where it is higher than the wall there is none to ask for, and asking took a third of the time) */
        let crown = 0; const bare: number[] = []; // (places on a saddle or on a spur, for the blocks that lie on it)
        for (let k = 0; k < P; k++) {
          const e = r2 * P + k, wall = W[k]; let uu = U[k], v = V[k]; const y = base + v, f = v / H, bi = strata.index(y + bend);
          if (k >= C[0] && k < lid0) uu += cuts[k]; else { const d = run1 * k / C[0]; uu += (valueNoise(arc / 3.1, d / 2.4 + seed) - 0.5) * 1.1 * Math.min(1, free / 12); if (k) v += scree(arc, d, run1, heap, seed); }
          if (k < lid0) { if (k >= C[0]) uu = within(uu, limit(f)); crown = Math.max(rock ? 0.05 : -9, uu); } else uu = mix(crown + 0.5, terrace ? Math.max(crown + 1, terrace[run[r]]) : rise + WALL_RISE + 6, (k - lid0) / (C[6] - 1)); if (rock) uu = Math.max(uu, k ? 0.05 : -0.3); if (uu > halfR) { uu = Math.max(rock ? 0.05 : -9, halfR - 0.25 * (k < lid0 ? (k - C[0]) / (lid0 - C[0]) : 0)); if (k < lid0) crown = Math.min(crown, uu); }
          let flat = 0, over = -1e9; const x = x0 + nx * uu, z = z0 + nz * uu; let Y = base + v;
          if (k >= lid0) { // the top is no slab: rubble lies on it, and where the rim is broken it climbs to the land behind
            const t = (k - lid0) / (C[6] - 1), g = terrace ? Math.min(land(x, z), base + crest + 0.6) : land(x, z), early = H - crest > 1.5; Y = t > 0.98 ? g - 1.1 : mix(base + crest + 0.12, g + 0.22, early ? ss(0.2, 0.85, t) : ss(0.5, 0.95, t)) + Math.sin(Math.PI * Math.min(1, t * 1.05)) * (1.7 * (valueNoise(x / 6.3, z / 6.3) - 0.45) + 0.8 * (valueNoise(x / 2.1, z / 2.1) - 0.5));
            // (behind a broken rim the coarse land looked over it, a row of pointed triangles against the sky: the fine sheet always lies on top of it now)
            if (t > 0 && t <= 0.98 && !terrace) { over = g + 0.3 + 0.9 * valueNoise(x / 4.7, z / 4.7 + seed); Y = Math.max(Y, over); } }
          if (roofR < 1e8) { // the saddle breaks off layer by layer, never in a straight line
            // (2KZD: the steps ran straight across it, a flight of stairs under the bridge. They follow blocks in both directions now, and rubble lies between them)
            const yy = roofR - 1.2 - 8.5 * valueNoise(x / 15, z / 15 + seed) - 3.2 * valueNoise(x / 5.3, z / 5.3 + seed) + bend, tread = 1.35 + 0.5 * valueNoise(x / 21, z / 21), n3 = Math.floor(yy / tread), cap = Math.max(base + 1.4, (n3 + 0.3 * (yy / tread - n3)) * tread - bend) + 1.2 * (valueNoise(x / 2.4, z / 2.4) - 0.5); if (cap < Y) { Y = cap; flat = 1; } }
          if (sink < 1 && (!rock || gone1)) Y = mix(Math.min(Y, land(x, z) - 0.9), Y, sink);
          const under = open && k < lid0 ? 1e9 : ceil(x, z, ownDeck); Y = Math.min(sink < 1 ? Y : Math.max(Y, over), under); if (road && !rock && k <= C[0] && edgeDist(x, z) < 0) Y = Math.min(Y, road(x, z) + 0.08); // (rubble never lies on a road, not even on the one beside a fork)
          pos[e * 3] = x; pos[e * 3 + 1] = Y; pos[e * 3 + 2] = z;
          // beds of different sand: pale, rust, ochre, the same all over the course. Hollows and the foot get less light, edges are bleached
          const stain = h1(bi * 3.31 + 5), hue = (h1(bi * 7.7 + 2) - 0.45) * 0.17, deep = wall ? Math.min(1, Math.max(0, cuts[k] - 3.6) / 6) : 0, lit = (wall ? 0.83 + 0.25 * stain + 0.05 * strata.beds[bi].hard : 0.97) * (1 - 0.3 * deep) * mix(0.8, 1, ss(0, 0.16, f)) * (wall > 176 ? 1.07 : 1) * (0.95 + 0.1 * valueNoise(arc / 6, y / 5));
          tone[e * 3] = lit * (1 + hue * (wall ? 1 : 0.4)); tone[e * 3 + 1] = lit; tone[e * 3 + 2] = lit * (1 - hue * (wall ? 1.35 : 0.5));
          const shelfPt = !wall && k >= C[0] && k < lid0; spl[e * 4] = wall ? 0.08 : k < C[0] ? 0.85 : shelfPt ? 0.2 : 0.42; spl[e * 4 + 2] = wall ? 0 : 0.25; if (flat) { spl[e * 4] = 0.26; if (whole && sink > 0.99) bare.push(e); } if (shelfPt || flat) for (let c = 0; c < 3; c++) tone[e * 3 + c] *= 0.86; // (a ledge is rubble of its own wall, not sand)
        }
        if (whole && faces && (rock || behind?.[run[r]]) && H > 14 && /* (what hangs from the walls asks for this, the mills of the pass for one) */ (path.id === 0 || path.alt === 'gorge')) {
          const f = new Float32Array((lid0 - C[0]) * 2); for (let k = C[0]; k < lid0; k++) { const e = (r2 * P + k) * 3, i = (k - C[0]) * 2; f[i] = (pos[e] - q.x) * ox + (pos[e + 2] - q.z) * oz - q.hw; f[i + 1] = pos[e + 1]; }
          for (let k = 0; k < step; k++) { const s = S[run[r] * step + k]; if (!s) break; marks.profiles.push([nr, path.id, run[r] * step + k, sd, f]); const both = faces.get(s) ?? [undefined, undefined]; both[sd] = f; faces.set(s, both); }
        }
        // (2KZD: saddles beside bridges and the spurs at the end of a wall were bare ramps. Blocks lie on them now, as thick as the slope is steep.)
        if (bare.length > 3 && r % Math.max(1, Math.round(2 / step)) === 0) for (let c = 0; c < 2 + Math.round(detail); c++) {
          const e = bare[Math.floor(h1(arc * 0.71 + c * 5.3) * bare.length)], size = (0.8 + 3.3 * h1(arc * 1.3 + c * 7.7) ** 1.8) * small, x = pos[e * 3], y = pos[e * 3 + 1], z = pos[e * 3 + 2]; if (edgeDist(x, z) < size + 2.5 || y + size * 0.9 > ceil(x, z) + 0.6) continue; stones.push({ x, y, z, r: size, ox, oz });
        }
        // the rubble itself is full of stones, most of them small, the big ones further down
        if (whole && !rock && heap > 2.2 && run1 > 3 && free > 6 && r % Math.max(1, Math.round(4 / step)) === 0) for (let c = 0, m = 1 + Math.round(1.7 * detail * h1(arc * 0.53 + seed)); c < m; c++) {
          const t = 0.06 + 0.86 * h1(arc * 2.1 + c * 3.3 + seed) ** 1.4, size = (0.35 + 1.6 * h1(arc * 1.1 + c * 6.1 + seed) ** 2.6) * (1.15 - 0.5 * t) * Math.min(1, heap / 6), x = x0 - nx * run1 * (1 - t), z = z0 - nz * run1 * (1 - t), y = base + heap * Math.pow(t, 1.25) + scree(arc, run1 * t, run1, heap, seed);
          if (edgeDist(x, z) > size + 1.5 && y + size < ceil(x, z)) stones.push({ x, y, z, r: size, ox, oz });
        }
        // blocks lie where they fell: on the rubble and out on the floor, in groups
        if (whole && !rock && free > 9 && r % Math.ceil(9 / step) === 0 && w(39, 21) > 0.5) for (let c = 0, m = Math.round((1 + 3 * h1(arc * 0.37)) * Math.min(1.3, 0.4 + detail * 0.6)); c < m; c++) {
          const a = h1(arc * 1.7 + c * 9.1), size = (0.5 + 3.4 * h1(arc * 0.9 + c * 4.3) ** 3) * (H > 30 ? 1.25 : 0.8), d = bR - run1 * (0.1 + 1.5 * a) - size; if (d < q.hw + size + 1.5) continue; const x = q.x + ox * d, z = q.z + oz * d; stones.push({ x, y: land(x, z), z, r: size, ox, oz });
        }
      }
      // normals, and how steep the steepest face at a point is (the material turns to rock by that)
      const nor = new Float32Array(rows * P * 3), steep = new Float32Array(rows * P), idx: number[] = [], A = new THREE.Vector3(), Bv = new THREE.Vector3(), Q = new THREE.Vector3();
      const tri = (a: number, c: number, d: number) => { A.set(pos[c * 3] - pos[a * 3], pos[c * 3 + 1] - pos[a * 3 + 1], pos[c * 3 + 2] - pos[a * 3 + 2]); Bv.set(pos[d * 3] - pos[a * 3], pos[d * 3 + 1] - pos[a * 3 + 1], pos[d * 3 + 2] - pos[a * 3 + 2]); Q.crossVectors(A, Bv); const l = Q.length(); if (l < 1e-6) return; const sl = 1 - Q.y / l; for (const v of [a, c, d]) { nor[v * 3] += Q.x; nor[v * 3 + 1] += Q.y; nor[v * 3 + 2] += Q.z; if (sl > steep[v]) steep[v] = sl; } };
      for (let r = 0; r + 1 < rows; r++) for (let j = 0; j + 1 < P; j++) { const a = r * P + j, e = a + 1, c = a + P, d = c + 1; if (side > 0) { tri(a, e, c); tri(e, d, c); } else { tri(a, c, e); tri(e, c, d); } }
      for (let e = 0; e < rows * P; e++) { const l = Math.hypot(nor[e * 3], nor[e * 3 + 1], nor[e * 3 + 2]) || 1; for (let c = 0; c < 3; c++) nor[e * 3 + c] /= l; spl[e * 4 + 3] = Math.min(1, steep[e]); }
      const PIECE = Math.ceil(56 / step) * sub; for (let r0 = 0; r0 < rows - 1; r0 += PIECE) {
        const r1 = Math.min(rows - 1, r0 + PIECE), m = r1 - r0 + 1, g = new THREE.BufferGeometry(), cut = (a: Float32Array, c: number) => new THREE.BufferAttribute(a.slice(r0 * P * c, (r1 + 1) * P * c), c), uv = new Float32Array(m * P * 2); idx.length = 0;
        for (let e = 0; e < m * P; e++) { uv[e * 2] = pos[(r0 * P + e) * 3] / 30; uv[e * 2 + 1] = pos[(r0 * P + e) * 3 + 2] / 30; }
        for (let r = 0; r + 1 < m; r++) for (let j = 0; j + 1 < P; j++) { const a = r * P + j, e = a + 1, c = a + P, d = c + 1; if (side > 0) idx.push(a, e, c, e, d, c); else idx.push(a, c, e, e, c, d); }
        g.setAttribute('position', cut(pos, 3)); g.setAttribute('normal', cut(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', cut(tone, 3)); g.setAttribute('aSplat', cut(spl, 4)); g.setIndex(idx.slice()); g.userData.from = `${path.id}${side > 0 ? 'R' : 'L'} ${run[0] * step}…${run[L - 1] * step}`; /* (path, side and samples: the tools ask for it) */ g.computeBoundingSphere(); g.computeBoundingBox(); parts.push(g);
      }
    }
  }
  return { parts, stones, marks };
}
