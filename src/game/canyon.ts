// ===== Canyons of the desert world (remake, 2026-12-28) =====
// Until now the land beside every road of this world was pressed flat (12 cm per metre) and a canyon was two sheets with a straight top edge.
// Here the road runs at the bottom of a landscape that has been cut: a plateau with its own height, and into it slots, gorges, valleys,
// basins and ledges with an abyss on one side. A plan per course says what a stretch is on its left and on its right (`PLANS`); the
// terrain (`terrain.ts`) cuts the coarse shape, `canyonWalls` (cliffFace.ts) lays the face in front of it: talus, benches, joints, overhanging beds.
// Collision and racing line keep the borders the track builder knows (`wallL` / `wallR`): rock only ever stands behind them.
import { ALPINE, BADLAND, BASALT, CUTS, GLACIAL, KARST, PLANS, type Alps, type Kind, type Land, type RockStyle, type Stretch } from './cuts';
import { coursePlaces } from './courses';
import type { River } from './riverCourse';
import { wander } from './wander';
import { bays } from './suites';
import type { Sample, TrackData } from './trackBuilder';

export type { Alps, RockStyle } from './cuts';

/** part of the key under which the browser keeps the worked-out land: raise it whenever the shape of the canyons changes */
export const CANYON_REV = 13;

/** High mountains are pushed together, not laid down: their beds are bent into chevrons, they climb and fall by up to forty degrees. Level beds made every
 *  wall of Ando Prime a canyon of the desert in grey (issue #37). `amp`: height of a fold, m · `long`: from one ridge to the next, m · `turn`: across which
 *  direction it runs. The faces (cliffFace.ts) and the picture of the rock (`strataTint`) bend by the same sum. */
export const FOLDS = [{ amp: 15, long: 131, turn: [0.819, 0.574] }, { amp: 5.2, long: 46, turn: [-0.391, 0.92] }] as const;
export const FOLD_MOST = FOLDS.reduce((a, f) => a + f.amp, 0);
/** how far the beds stand above their level at a place, metres */
export function foldAt(x: number, z: number): number { let y = 0; for (const { amp, long, turn: [a, b] } of FOLDS) { const q = (x * a + z * b) / long + 0.3 * Math.sin((x * b - z * a) / (long * 1.7)), d = Math.abs(q - Math.floor(q) - 0.5) * 4 - 1; y += amp * d * (1.24 - 0.24 * d * d); } return y; }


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

  constructor(readonly td: TrackData, readonly style: RockStyle, stretches: Stretch[], edgeDist: (x: number, z: number) => number, /** mountains instead of a plateau */ readonly alps?: Alps, /** towers of limestone on it */ readonly karst = false, /** an ice cap on it */ readonly glacial = false, /** washed-out sulphur, or a field of basalt */ readonly land?: Land) {
    const river = (this.river = td.river ?? null);
    const main = td.main, M = main.samples.length, places = coursePlaces(td);
    // an abyss of these two worlds ends in what fills them: lava, methane. As deep as that lies below the road, a cliff in reason
    const sea = land ? td.bounds.minY - (land === 'basalt' ? 8 : 12) - 6 : 0, deepest = land === 'basalt' ? 100 : 72;
    const kindAt = (f: number, side: 0 | 1): Kind => { let k: Kind = stretches[0][1 + side as 1 | 2]; for (const q of stretches) if (f >= q[0]) k = q[1 + side as 1 | 2]; return k; };
    for (const path of td.paths) {
      const S = path.samples, n = S.length, feet: [Float32Array, Float32Array] = [new Float32Array(n), new Float32Array(n)], falls: [Float32Array, Float32Array] = [new Float32Array(n), new Float32Array(n)], high = new Float32Array(n), bay = bays(path);
      for (let i = 0; i < n; i++) this.where.set(S[i], [path.id, i]);
      for (const sd of [0, 1] as const) {
        const side = sd ? 1 : -1, foot = feet[sd], fall = falls[sd], room = new Float32Array(n).fill(400), seed = this.style.seed + path.id * 31 + sd * 7;
        for (let i = 0; i < n; i++) {
          const q = S[i], kind: Kind = path === main ? kindAt(i / M, sd) : path.alt === 'gorge' ? 'S' : 'G', [F, H, down, vary] = (alps ? ALPINE : karst ? KARST : glacial ? GLACIAL : land === 'badland' ? BADLAND : land === 'basalt' ? BASALT : CUTS)[kind], s = i * 2, rock = sd ? q.hR > 0 && !q.rockR : q.hL > 0 && !q.rockL;
          // the foot wanders in long bays and short ones, and here and there a side valley opens
          let f = F * (1 + vary * (1.5 * (wander(s / 88, seed) - 0.5) + 0.9 * (wander(s / 31, seed + 3) - 0.5)));
          const cell = Math.floor(s / 270), mid = (cell + 0.22 + 0.56 * h1(cell * 3.7 + seed)) * 270, wide = 13 + 17 * h1(cell * 1.9 + seed), k = Math.max(0, 1 - Math.abs(s - mid) / wide);
          if (!rock && kind !== 'S' && down === 0 && h1(cell * 5.3 + seed * 1.7) < this.style.notch) f += (34 + 46 * h1(cell * 2.3 + seed)) * k * k * (3 - 2 * k);
          if (q.lake) f = Math.max(f, ((sd ? q.lakeR : q.lakeL) ?? 0) + 46);
          foot[i] = Math.log(Math.max(rock ? 0.6 : 1.4, f)); fall[i] = q.lake && !down ? 0 : down && land ? Math.max(down, Math.min(deepest, q.y - sea)) : down; high[i] += H / 2;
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

export function canyonPlan(td: TrackData, edgeDist: (x: number, z: number) => number): CanyonPlan | null { const p = PLANS[td.def?.id]; return p ? new CanyonPlan(td, p.style, p.stretches, edgeDist, p.alps, !!p.karst, !!p.glacial, p.land) : null; }
export const hasCanyon = (id: string | undefined) => !!(id && PLANS[id]);
export const isAlpine = (id: string | undefined) => !!(id && PLANS[id]?.alps);
/** sulphur or basalt, undefined = neither */
export const landOfCourse = (id: string | undefined): Land | undefined => (id ? PLANS[id]?.land : undefined);
/** courses whose gates, signs, bridges and buildings are a set of their own from Blender (hochland.py, urwald.py) */
export const ownKit = (id: string | undefined) => isAlpine(id) || !!(id && PLANS[id]?.karst);

/** Where the terrain itself rises behind the foot of a wall: it stands `back` metres behind it (no triangle of the coarse mesh may reach
 *  through the fine face, however deep its scars and hollows are) and is up after `rise` more. */
export const WALL_RISE = 10;
export const wallBack = (cell: number) => cell * 1.5 + 5;
