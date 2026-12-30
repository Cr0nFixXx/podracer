// ===== Canyons of the desert world (remake, 2026-12-28) =====
// Until now the land beside every road of this world was pressed flat (12 cm per metre) and a canyon was two sheets with a straight top edge.
// Here the road runs at the bottom of a landscape that has been cut: a plateau with its own height, and into it slots, gorges, valleys,
// basins and ledges with an abyss on one side. A plan per course says what a stretch is on its left and on its right (`PLANS`); the
// terrain (`terrain.ts`) cuts the coarse shape, `canyonWalls` (cliffFace.ts) lays the face in front of it: talus, benches, joints, overhanging beds.
// Collision and racing line keep the borders the track builder knows (`wallL` / `wallR`): rock only ever stands behind them.
import { coursePlaces } from './courses';
import type { River } from './riverCourse';
import { wander } from './wander';
import { bays } from './suites';
import type { Sample, TrackData } from './trackBuilder';

/** part of the key under which the browser keeps the worked-out land: raise it whenever the shape of the canyons changes */
export const CANYON_REV = 11;

/** High mountains are pushed together, not laid down: their beds are bent into chevrons, they climb and fall by up to forty degrees. Level beds made every
 *  wall of Ando Prime a canyon of the desert in grey (issue #37). `amp`: height of a fold, m · `long`: from one ridge to the next, m · `turn`: across which
 *  direction it runs. The faces (cliffFace.ts) and the picture of the rock (`strataTint`) bend by the same sum. */
export const FOLDS = [{ amp: 15, long: 131, turn: [0.819, 0.574] }, { amp: 5.2, long: 46, turn: [-0.391, 0.92] }] as const;
export const FOLD_MOST = FOLDS.reduce((a, f) => a + f.amp, 0);
/** how far the beds stand above their level at a place, metres */
export function foldAt(x: number, z: number): number { let y = 0; for (const { amp, long, turn: [a, b] } of FOLDS) { const q = (x * a + z * b) / long + 0.3 * Math.sin((x * b - z * a) / (long * 1.7)), d = Math.abs(q - Math.floor(q) - 0.5) * 4 - 1; y += amp * d * (1.24 - 0.24 * d * d); } return y; }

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
/** High mountains (Ando Prime, 2026-12-29): the same kinds of country, but what stands at the road is a band of slate and no wall up to a plateau.
 *  Above it the land goes on rising (`Alps`): snow slopes, ribs, a ridge, a summit. */
const ALPINE = {
  S: [3, 27, 0, 0.5], G: [11, 21, 0, 0.6], T: [30, 13, 0, 0.55], V: [62, 6, 0, 0.5], B: [150, 7, 0, 0.3], A: [128, 6, 0, 0.12], D: [150, 11, 64, 0.22], O: [230, 4, 0, 0.3],
} satisfies Record<Kind, Cut>;
/** Limestone in the rain forest (Baroonda, 2026-12-30): lower walls than the desert, and on the plateau stand towers with steep sides (`tower` in terrain.ts). */
const KARST = {
  S: [2.6, 50, 0, 0.5], G: [10, 44, 0, 0.6], T: [27, 33, 0, 0.55], V: [50, 35, 0, 0.5], B: [140, 38, 0, 0.3], A: [118, 28, 0, 0.14], D: [150, 26, 20, 0.22], O: [230, 18, 0, 0.3],
} satisfies Record<Kind, Cut>;
/** `peak`: height of a summit over the band of rock, m · `spur`: height of the ribs that run down from it · `width`: distance from one summit to the
 *  next · `run`: metres behind the band at which half of the height is reached */
export interface Alps { peak: number; spur: number; width: number; run: number }
/** from this fraction of the course on: left, right */
type Stretch = readonly [at: number, left: Kind, right: Kind];

/** How the rock of a course breaks. `bed`: thickness of a bed, m · `bench`: width of the steps · `talus`: height of the rubble (share) ·
 *  `flute`: depth of the open joints, m · `relief`: how far soft beds stand back · `notch`: share of side valleys ·
 *  `joint`: width of a pillar between two joints, m */
export interface RockStyle { bed: number; bench: number; talus: number; flute: number; relief: number; notch: number; joint: number; seed: number }

const PLANS: Record<string, { stretches: Stretch[]; style: RockStyle; alps?: Alps; karst?: true }> = {
  // a river has cut this one: broad steps, long fans of rubble, two basins of salt and sand between the gorges
  boonta: { style: { bed: 3.1, bench: 1.15, talus: 0.24, flute: 0.7, relief: 1, notch: 0.5, joint: 9.5, seed: 11 }, stretches: [
    [0, 'A', 'A'], [0.022, 'V', 'T'], [0.05, 'T', 'V'], [0.086, 'G', 'G'], [0.105, 'S', 'S'], [0.2, 'T', 'G'], [0.215, 'S', 'S'], [0.276, 'G', 'D'], [0.305, 'D', 'T'], [0.33, 'D', 'D'], [0.363, 'T', 'T'],
    [0.386, 'S', 'S'], [0.433, 'B', 'V'], [0.47, 'B', 'B'], [0.532, 'T', 'D'], [0.578, 'D', 'D'], [0.617, 'V', 'G'], [0.63, 'D', 'S'], [0.664, 'V', 'S'], [0.716, 'V', 'V'], [0.75, 'T', 'V'], [0.78, 'V', 'T'], [0.8, 'S', 'S'], [0.886, 'V', 'V'], [0.905, 'D', 'D'], [0.972, 'A', 'A']] },
  // the town lives on a shelf half way up the wall: rock on one side, nothing on the other
  mosespa: { style: { bed: 1.7, bench: 0.55, talus: 0.1, flute: 0.35, relief: 1.35, notch: 0.75, joint: 5.2, seed: 53 }, stretches: [
    [0, 'A', 'A'], [0.02, 'V', 'V'], [0.056, 'T', 'D'], [0.09, 'T', 'T'], [0.1, 'S', 'D'], [0.139, 'S', 'V'], [0.164, 'S', 'D'], [0.19, 'T', 'V'], [0.221, 'V', 'T'], [0.25, 'T', 'D'], [0.265, 'S', 'D'], [0.325, 'T', 'T'], [0.352, 'V', 'B'], [0.4, 'B', 'B'], [0.438, 'S', 'S'], [0.476, 'G', 'G'],
    [0.49, 'T', 'G'], [0.52, 'S', 'S'], [0.62, 'G', 'G'], [0.638, 'D', 'T'], [0.686, 'D', 'D'], [0.72, 'D', 'V'], [0.754, 'V', 'D'], [0.79, 'G', 'G'], [0.872, 'V', 'V'], [0.93, 'V', 'A'], [0.955, 'A', 'A']] },
  // from the high plateau down through sheer red rock to the dunes
  dunepass: { style: { bed: 5.4, bench: 0.4, talus: 0.15, flute: 1.7, relief: 0.8, notch: 0.35, joint: 14, seed: 97 }, stretches: [
    [0, 'O', 'O'], [0.045, 'D', 'T'], [0.088, 'S', 'S'], [0.136, 'D', 'G'], [0.19, 'G', 'V'], [0.238, 'S', 'S'], [0.306, 'T', 'D'], [0.35, 'V', 'V'], [0.4, 'D', 'T'], [0.43, 'V', 'G'], [0.478, 'S', 'S'], [0.556, 'G', 'D'], [0.608, 'S', 'S'],
    [0.711, 'T', 'V'], [0.74, 'D', 'T'], [0.773, 'S', 'G'], [0.816, 'V', 'B'], [0.85, 'B', 'B'], [0.93, 'A', 'A']] },
  // round the summit of a glacier mountain: out of the terrace of the start, along a drop, through two clefts, over the lake and back
  frost: { alps: { peak: 640, spur: 200, width: 1180, run: 225 }, style: { bed: 2.6, bench: 3.1, talus: 0.36, flute: 1.0, relief: 0.8, notch: 0.65, joint: 7.5, seed: 131 }, stretches: [
    [0, 'A', 'A'], [0.02, 'V', 'D'], [0.05, 'S', 'S'], [0.072, 'G', 'T'], [0.095, 'S', 'G'], [0.122, 'B', 'V'], [0.16, 'V', 'B'], [0.182, 'G', 'G'], [0.194, 'S', 'S'], [0.22, 'T', 'D'], [0.258, 'V', 'T'], [0.284, 'D', 'D'], [0.318, 'D', 'T'],
    [0.344, 'S', 'V'], [0.38, 'D', 'D'], [0.4, 'G', 'G'], [0.438, 'V', 'G'], [0.49, 'B', 'B'], [0.566, 'T', 'G'], [0.602, 'G', 'S'], [0.644, 'S', 'G'], [0.69, 'V', 'D'], [0.74, 'G', 'V'], [0.774, 'S', 'S'], [0.808, 'G', 'T'], [0.835, 'D', 'V'], [0.87, 'T', 'D'],
    [0.9, 'V', 'T'], [0.95, 'A', 'A']] },
  // from the high lake down the gorge the storm has made, teeth of slate on both sides, to the pass over the clouds
  howler: { alps: { peak: 720, spur: 235, width: 940, run: 185 }, style: { bed: 3.9, bench: 2.2, talus: 0.28, flute: 1.9, relief: 0.7, notch: 0.5, joint: 10.5, seed: 173 }, stretches: [
    [0, 'A', 'A'], [0.02, 'T', 'V'], [0.039, 'B', 'B'], [0.111, 'V', 'T'], [0.15, 'D', 'D'], [0.18, 'S', 'G'], [0.205, 'S', 'S'], [0.23, 'D', 'D'], [0.248, 'G', 'S'], [0.27, 'T', 'G'], [0.278, 'S', 'S'], [0.308, 'D', 'T'], [0.342, 'D', 'D'], [0.362, 'S', 'S'],
    [0.392, 'G', 'T'], [0.423, 'S', 'G'], [0.44, 'T', 'D'], [0.453, 'S', 'S'], [0.471, 'D', 'G'], [0.492, 'S', 'S'], [0.515, 'V', 'D'], [0.55, 'S', 'S'], [0.583, 'S', 'G'], [0.604, 'G', 'S'], [0.62, 'D', 'V'], [0.67, 'D', 'D'], [0.71, 'T', 'V'], [0.742, 'B', 'V'],
    [0.78, 'V', 'B'], [0.804, 'V', 'T'], [0.84, 'G', 'D'], [0.88, 'G', 'G'], [0.908, 'S', 'S'], [0.944, 'T', 'V'], [0.97, 'A', 'A']] },
  // down from the highland with the river (river.ts): it keeps the valley on its own side, the forest wall stands on the other
  jungle: { karst: true, style: { bed: 4.4, bench: 1.5, talus: 0.2, flute: 1.6, relief: 1.1, notch: 0.62, joint: 7.8, seed: 211 }, stretches: [
    [0, 'A', 'A'], [0.02, 'T', 'V'], [0.043, 'G', 'G'], [0.082, 'T', 'G'], [0.107, 'G', 'V'], [0.126, 'B', 'B'], [0.187, 'G', 'T'], [0.205, 'G', 'V'], [0.262, 'T', 'G'], [0.3, 'G', 'G'], [0.343, 'T', 'V'], [0.389, 'G', 'T'], [0.4, 'S', 'V'], [0.438, 'G', 'G'],
    [0.48, 'T', 'T'], [0.497, 'D', 'D'], [0.525, 'T', 'G'], [0.569, 'G', 'V'], [0.6, 'G', 'G'], [0.66, 'T', 'G'], [0.7, 'G', 'V'], [0.726, 'V', 'G'], [0.741, 'S', 'V'], [0.775, 'T', 'G'], [0.791, 'G', 'V'], [0.825, 'G', 'G'], [0.862, 'T', 'S'], [0.882, 'G', 'V'],
    [0.922, 'V', 'T'], [0.935, 'T', 'V'], [0.964, 'A', 'A']] },
};

const ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const h1 = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

/** Three passes of a box filter along a path, `r` samples to either side. */
function soften(a: Float32Array, r: number, closed: boolean) {
  const n = a.length, b = new Float32Array(n), at = (i: number) => closed ? ((i % n) + n) % n : Math.max(0, Math.min(n - 1, i));
  for (let pass = 0; pass < 3; pass++) { let s = 0; for (let k = -r; k <= r; k++) s += a[at(k)]; for (let i = 0; i < n; i++) { b[i] = s / (2 * r + 1); s += a[at(i + r + 1)] - a[at(i - r)]; } a.set(b); }
}

export class CanyonPlan {
  /** per path: metres a gorge leaves free for the pieces standing along it (suites.ts), 0 or null = none */ readonly bays: (Float32Array | null)[] = [];
  /** per path: [left, right] by sample */
  readonly foot: [Float32Array, Float32Array][] = [];
  readonly fall: [Float32Array, Float32Array][] = [];
  /** height of the plateau over the region of the road, by sample */
  readonly high: Float32Array[] = [];
  private where = new Map<Sample, [number, number]>();
  /** the water that runs beside this course */ readonly river: River | null;
  /** what `ask` found */
  F = 0; D = 0;

  constructor(readonly td: TrackData, readonly style: RockStyle, stretches: Stretch[], edgeDist: (x: number, z: number) => number, /** mountains instead of a plateau */ readonly alps?: Alps, /** towers of limestone on it */ readonly karst = false) {
    const river = (this.river = td.river ?? null);
    const main = td.main, M = main.samples.length, places = coursePlaces(td);
    const kindAt = (f: number, side: 0 | 1): Kind => { let k: Kind = stretches[0][1 + side as 1 | 2]; for (const q of stretches) if (f >= q[0]) k = q[1 + side as 1 | 2]; return k; };
    for (const path of td.paths) {
      const S = path.samples, n = S.length, feet: [Float32Array, Float32Array] = [new Float32Array(n), new Float32Array(n)], falls: [Float32Array, Float32Array] = [new Float32Array(n), new Float32Array(n)], high = new Float32Array(n), bay = bays(path);
      for (let i = 0; i < n; i++) this.where.set(S[i], [path.id, i]);
      for (const sd of [0, 1] as const) {
        const side = sd ? 1 : -1, foot = feet[sd], fall = falls[sd], room = new Float32Array(n).fill(400), seed = this.style.seed + path.id * 31 + sd * 7;
        for (let i = 0; i < n; i++) {
          const q = S[i], kind: Kind = path === main ? kindAt(i / M, sd) : path.alt === 'gorge' ? 'S' : 'G', [F, H, down, vary] = (alps ? ALPINE : karst ? KARST : CUTS)[kind], s = i * 2, rock = sd ? q.hR > 0 && !q.rockR : q.hL > 0 && !q.rockL;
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
        for (let i = 0; i < n; i++) { const q = S[i], rock = sd ? q.hR > 0 && !q.rockR : q.hL > 0 && !q.rockL, far = tight[i]; foot[i] = Math.exp(rock ? Math.min(foot[i], wish[i] + 0.7) : foot[i]); if (bay && bay[i]) foot[i] = Math.max(foot[i], bay[i] * (0.94 + 0.3 * wander(i / 9, seed + 11))); if (far < 399) { foot[i] = Math.min(foot[i], Math.max(1.4, far * 0.52)); fall[i] *= ss(46, 120, far); } if (q.gap || q.bridge) fall[i] = Math.max(fall[i], 20);
          // the walls leave the river its bed (riverCourse.ts has asked how close the next road is)
          const need = path === main && river ? river.room(i, side) : 0; if (need > 0) { foot[i] = Math.max(foot[i], need); fall[i] = 0; } }
        // inside a passage the wall of the gorge runs on behind the rock of the cave, whose bays are up to 6 m deep: at 2 m it came through the pale reef in orange patches
        const roofed = (i: number) => S[closed ? ((i % n) + n) % n : Math.max(0, Math.min(n - 1, i))].roof > 0; for (let i = 0; i < n; i++) if (roofed(i) && roofed(i - 5) && roofed(i + 5)) foot[i] = Math.max(foot[i], 7.5);
        // a wall opens and closes at 45 degrees at most: any faster and its face would stand along the line of sight
        for (let pass = 0; pass < 2; pass++) { for (let i = closed ? 0 : 1; i < n; i++) foot[i] = Math.min(foot[i], foot[(i - 1 + n) % n] + 1.9); for (let i = closed ? n - 1 : n - 2; i >= 0; i--) foot[i] = Math.min(foot[i], foot[(i + 1) % n] + 1.9); }
      }
      soften(high, 40, path.closed); this.bays.push(bay); this.foot.push(feet); this.fall.push(falls); this.high.push(high);
    }
  }

  /** foot (`F`) and abyss (`D`) of the side `lat` of a sample, `along` metres further down the road */
  ask(s: Sample, lat: number, along: number): boolean {
    const w = this.where.get(s); if (!w) return false; const [p, i] = w, sd = lat >= 0 ? 1 : 0, a = this.foot[p][sd], b = this.fall[p][sd], n = a.length, closed = this.td.paths[p].closed, f = i + Math.max(-6, Math.min(6, along / 2)), k = Math.floor(f), t = f - k, i0 = closed ? (k + n) % n : Math.max(0, Math.min(n - 1, k)), i1 = closed ? (k + 1 + n) % n : Math.max(0, Math.min(n - 1, k + 1));
    this.F = a[i0] + (a[i1] - a[i0]) * t; this.D = b[i0] + (b[i1] - b[i0]) * t; return true;
  }
  /** how far the canyon of a sample reaches to its wider side, metres from the road edge */
  reach(s: Sample) { const w = this.where.get(s); return w ? Math.max(this.foot[w[0]][0][w[1]], this.foot[w[0]][1][w[1]]) : 0; }
  highOf(s: Sample) { const w = this.where.get(s); return w ? this.high[w[0]][w[1]] : 55; }
}

export function canyonPlan(td: TrackData, edgeDist: (x: number, z: number) => number): CanyonPlan | null { const p = PLANS[td.def?.id]; return p ? new CanyonPlan(td, p.style, p.stretches, edgeDist, p.alps, !!p.karst) : null; }
export const hasCanyon = (id: string | undefined) => !!(id && PLANS[id]);
export const isAlpine = (id: string | undefined) => !!(id && PLANS[id]?.alps);
/** courses whose gates, signs, bridges and buildings are a set of their own from Blender (hochland.py, urwald.py) */
export const ownKit = (id: string | undefined) => isAlpine(id) || !!(id && PLANS[id]?.karst);

/** Where the terrain itself rises behind the foot of a wall: it stands `back` metres behind it (no triangle of the coarse mesh may reach
 *  through the fine face, however deep its scars and hollows are) and is up after `rise` more. */
export const WALL_RISE = 10;
export const wallBack = (cell: number) => cell * 1.5 + 5;
