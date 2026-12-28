// ===== 3B-3: the condition of a pod grows over the race =====
// Four values 0..1 per pod, all start at 0 (= as delivered: every shader term that reads them is multiplied by 0, the picture is bit for bit the old one):
//   dust    Rennstaub  – a matte film of the world, grows with the distance driven (speed), settles in recesses first
//   soot    Ruß        – black deposit behind the nozzles, grows with throttle, boost and overheating
//   scratch Schrammen  – every hit (`hitMark`) adds to it, it only ever grows (a respawn does not wash it off)
//   burn    Brandspuren – burnt paint at the rear, grows with boost and with heat above the limit
// Pure numbers, no three.js: the unit checks and the Node bundles may import it. A value approaches 1 exponentially (x += (1 - x) * dt * rate),
// so it never overshoots and the first minutes show the most change.
export interface RaceWear { dust: number; soot: number; scratch: number; burn: number }

export const newWear = (): RaceWear => ({ dust: 0, soot: 0, scratch: 0, burn: 0 });

/** per second, at full effect. dust: ~0.77 after 5 min at 80 m/s; soot: ~0.7 after 25 s of boost in a 5 min race; burn: ~0.2 after 25 s of boost */
export const WEAR_RATE = {
  dust: 1 / 130,
  sootRun: 1 / 900, sootBoost: 1 / 22, sootHeat: 1 / 16,
  burnBoost: 1 / 110, burnHeat: 1 / 24,
} as const;
/** 3B-4c: rain washes the dust off: per second at full rain (`wet` 1) the dust falls by this share of what lies there (steady rain: 0.37 after 28 s, 0.1 after 65 s). Soot, scratches and burns stay. */
export const WASH_RATE = 1 / 28;
/** a hit adds this share of the room that is left: `HIT_BASE + HIT_GAIN * k`, k = 0.4..1 as in `hitMark` */
export const HIT_BASE = 0.03, HIT_GAIN = 0.07;
/** heat above this value (0..1 of the limit) soots and burns */
export const HEAT_LIMIT = 0.7;
/** what the look adds to the existing shader inputs: Schrammen widen `uWear`, Brandspuren add to `uScorch` */
export const SCRATCH_TO_WEAR = 0.18, BURN_TO_SCORCH = 0.5;

const clamp01 = (v: number) => (v > 0 ? (v < 1 ? v : 1) : 0);
/** 0 standing still, 0.5 at 40 m/s, towards 1 at speed: soft, no top speed needed */
export const speedK = (v: number) => (v > 0 ? v / (v + 40) : 0);

/** One step of the race clock. `speed` m/s (0 or missing = standing: nothing grows from driving), `throttle`/`boost` 0..1, `heat` 0..1 of the limit (may exceed 1), `wet` 0..1 how wet the hull is (3B-4c, `COAT.wet`; default 0 = dry: every term is the old one, bit for bit; NaN and below 0 count as 0, above 1 as 1): a wet hull collects no dust and the rain washes off what lies there. */
export function stepWear(w: RaceWear, dt: number, speed: number, throttle: number, boost: number, heat: number, wet = 0): RaceWear {
  if (!(dt > 0)) return w;
  const d = dt < 0.1 ? dt : 0.1;
  const sk = speedK(speed), thr = clamp01(throttle), bst = clamp01(boost), wt = clamp01(wet);
  const hot = Math.min(1.5, Math.max(0, (heat - HEAT_LIMIT) / (1 - HEAT_LIMIT)));
  w.dust += (1 - w.dust) * d * sk * WEAR_RATE.dust * (1 - wt);
  w.dust -= w.dust * d * wt * WASH_RATE;
  w.soot += (1 - w.soot) * d * (sk * thr * WEAR_RATE.sootRun + bst * WEAR_RATE.sootBoost + hot * WEAR_RATE.sootHeat);
  w.burn += (1 - w.burn) * d * (bst * WEAR_RATE.burnBoost + hot * WEAR_RATE.burnHeat);
  return w;
}

/** A hit of `strength` (impact speed, m/s): the same k as the Treffermarke (0.4 at a light touch, 1 from 28 m/s). */
export function scratchWear(w: RaceWear, strength: number): RaceWear {
  const k = Math.max(0.4, Math.min(1, strength / 28));
  w.scratch += (1 - w.scratch) * (HIT_BASE + HIT_GAIN * k);
  return w;
}

export interface WearLook { dust: number; soot: number; wearAdd: number; scorchAdd: number }
/** The shader inputs of a state. A fresh state gives exactly 0 in all four. */
export function wearLook(w: RaceWear, out: WearLook = { dust: 0, soot: 0, wearAdd: 0, scorchAdd: 0 }): WearLook {
  out.dust = w.dust; out.soot = w.soot;
  out.wearAdd = w.scratch * SCRATCH_TO_WEAR; out.scorchAdd = w.burn * BURN_TO_SCORCH;
  return out;
}
