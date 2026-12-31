// Bodywork (plan step 3ZJ, issue 32): the racers of block B are a bare engine with forged sheets bolted round it. A sheet is no Bruchteil of the damage model:
// it costs nothing and nobody is told. It holds on to the crush cage below it (softBody.ts). Where the cage gives way further than its bolts bear, the sheet
// goes, and the machinery that was always there comes into view. When the pod blows up the rest follows, the side that was hit first.
// Looks only: the race takes nothing from here, so an online race needs no message for it. No material in here, runs in the node audit.
import * as THREE from 'three';
import type { BreakShow } from './podAssembly';
import { RINGS, SPOKES, type Chassis, type CrushCage } from './softBody';

/** Ids of the sheets among the breakable parts of an assembly: `#name:hold` from the engine builder, `@` and the number of the engine behind it. */
export const isSheet = (id: string) => id.charCodeAt(0) === 35;
export const sheetId = (name: string, hold: number) => `#${name}:${hold}`;
export const mounted = (id: string, engine: number) => `${id}@${engine}`;
/** Id of a flap of the player's pod among the pieces that fly: no sheet, it stays on its hinge until the pod blows up. */
export const flapId = (k: number) => `~${k}`;
/** number of the flap, or -1 for a sheet */
export const flapOf = (id: string) => (id.charCodeAt(0) === 126 ? Number(id.slice(1)) : -1);
/** name of the part, share of the usual strength of its bolts, engine it sits on */
export function readSheet(id: string) { const [head, engine] = id.slice(1).split('@'), i = head.lastIndexOf(':'); return { name: head.slice(0, i), hold: Number(head.slice(i + 1)), engine: Number(engine) }; }

/** A sheet goes when the frame below it has given way by this share of the deepest dent its cage can take. Measured 2026-12-30: a scrape (force 3 to 6) gives
 *  0.02 to 0.2, a hard blow (15) 0.2 to 0.5 below the place it hit, a crash (34) 0.5 to 1.4. */
export const GIVE = 0.2;
/** share of their strength the bolts of a wrecked side still have */
export const WORN = 0.6;
/** Deepest dent of a cage, m (the limit in `CrushCage.step`). */
export const deepest = (c: CrushCage) => Math.min(0.48, c.box.rx * 0.415, c.box.ry * 0.49);
const { floor, hypot, min, max } = Math;

/** How far a cage has given way at a place of the body, m: between its four nearest masses, as the skin does it (softSkin.ts). */
export function dentAt(c: CrushCage, x: number, y: number, z: number) {
  const { box, delta: d } = c, a = (Math.atan2((y - box.y) / box.ry, (x - box.x) / box.rx) / (2 * Math.PI) + 1) * SPOKES, s = min(1, max(0, ((z - box.z) / box.rz + 1) / 2)) * (RINGS - 1);
  const ring = min(RINGS - 2, floor(s)), v = s - ring, j = floor(a), u = a - j, n = (r: number, k: number) => (r * SPOKES + ((j + k) % SPOKES)) * 3; let q = 0;
  for (let i = 0; i < 3; i++) { const at = (r: number) => d[n(r, 0) + i] * (1 - u) + d[n(r, 1) + i] * u, w = at(ring) * (1 - v) + at(ring + 1) * v; q += w * w; }
  return Math.sqrt(q);
}

export interface Sheet { id: string; /** which cage carries it: 0 left bank, 1 right bank */ cage: 0 | 1; at: THREE.Vector3; hold: number }

/** The sheets of one racer and which of them are still there. */
export class Shell {
  readonly sheets: Sheet[] = []; private readonly off = new Set<string>(); private frame?: Chassis; private seen = -1; private fresh: string[] = []; private blown = false;
  /** `show` takes a sheet out of the picture or puts it back */
  constructor(breaks: Map<string, BreakShow>, private readonly show: (ids: string[], gone: boolean) => void, /** ids of its flaps */ private readonly flaps: readonly string[] = []) {
    for (const [id, b] of breaks) if (isSheet(id)) this.sheets.push({ id, cage: b.center.x < 0 ? 0 : 1, at: b.center, hold: readSheet(id).hold });
  }
  get lost(): ReadonlySet<string> { return this.off; }
  /** Looks after the cages. Only after a hit there is anything to do. `left`, `right` = state of the two sides, 0 … 1 */
  step(c?: Chassis, left = 1, right = 1) {
    if (!this.sheets.length && !this.flaps.length) return;
    // the next racer stands on the road. (A pod that burst from heat alone never had a frame: nothing below would notice, and it would drive on naked)
    if (this.blown && min(left, right) > 0.02) this.reset();
    if (c !== this.frame) { this.frame = c; this.seen = -1; if (this.off.size) this.reset(); } // (a new racer after the wreck: `physics` hands out a new frame with the first hit)
    if (!c) return; const v = c.cages[0].version + c.cages[1].version; if (v === this.seen) return; this.seen = v;
    const now: string[] = [];
    for (const s of this.sheets) {
      if (this.off.has(s.id)) continue; const cage = c.cages[s.cage], { x, y, z } = s.at, bear = deepest(cage) * GIVE * s.hold * (WORN + (1 - WORN) * min(1, max(0, s.cage ? right : left)));
      if (max(dentAt(cage, x, y, z), dentAt(cage, x, y, z + 0.4), dentAt(cage, x, y, z - 0.4)) > bear) now.push(s.id);
    }
    this.drop(now);
  }
  private drop(ids: string[]) { if (!ids.length) return; for (const id of ids) this.off.add(id); this.show(ids, true); this.fresh.push(...ids); }
  /** the pod blows up: everything that still hangs on it, the crushed side first */
  burst() { this.blown = true; const c = this.frame, load = (s: Sheet) => (c ? dentAt(c.cages[s.cage], s.at.x, s.at.y, s.at.z) / s.hold : 0); this.drop([...this.sheets.filter(s => !this.off.has(s.id)).map(s => [load(s), s.id] as const).sort((a, b) => b[0] - a[0]).map(([, id]) => id), ...this.flaps.filter(id => !this.off.has(id))]); }
  /** sheets that went since the last call */
  shed() { const f = this.fresh; if (f.length) this.fresh = []; return f; }
  /** all sheets are back */
  reset() { const ids = [...this.off]; this.off.clear(); this.fresh = []; this.blown = false; if (ids.length) this.show(ids, false); }
  /** how much of the bodywork is left, 0 … 1 */ get whole() { return this.sheets.length ? 1 - this.sheets.filter(s => this.off.has(s.id)).length / this.sheets.length : 1; }
}

/** furthest a place of a sheet is from its middle, for the checks */
export const reachOf = (s: Sheet, p: THREE.Vector3) => hypot(p.x - s.at.x, p.y - s.at.y, p.z - s.at.z);
