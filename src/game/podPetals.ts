// ===== 3D-1: every nozzle petal moves on its own =====
// Until 3D-1 all petals of an engine read ONE value `open` (rotor.ts `Outlet.open`, written to `userData.open`), so the whole iris moved as a single piece, flutter included.
// A real convergent nozzle has an actuator per petal (or per pair): each one lags a little behind the common command when the throttle changes, each one flutters out of step
// with its neighbours in the exhaust, and under load the ring is never perfectly even. This file holds the numbers of that, in the units of `open` (the petals move
// `aPet.z * open` radially, `open` runs -0.86 ... +0.86).
//
// Per petal the CPU computes three numbers once, when the nozzle is built, and writes them as the vertex attribute `aPetVar` (`petalVar`): `lag` 0.25 ... 1 (how slowly this
// actuator follows), `phase` 0 ... 1 (where in the flutter cycle it is), `bias` -1 ... 1 (its static offset under load). Per frame the engine contributes four plain numbers
// (`userData.petalRate`, `petalFlutter`, `petalSpread`, `petalPhase`, from `Outlet.step`). The shader builds
//     open_i = clamp(open - lag * PETAL_LAG * rate + flutter * sin(phase0 + phase * TAU) + spread * bias, -PETAL_OPEN_MAX, PETAL_OPEN_MAX)
// from them (`petalMaterial` in podMaterials.ts), and `petalOpen` below is its CPU twin, so a unit check can read the numbers the picture uses.
// **At rest `rate`, `flutter` and `spread` are exactly 0**, so `open_i` is exactly `open`: a resting nozzle keeps its picture bit for bit.
// Pure numbers, no three.js: the unit checks and the Node bundles may import it.
export const TAU = Math.PI * 2;

/** Seconds the slowest actuator (lag 1) trails the common command. At a throttle step (`rate` about -2 per second) that is 0.18 of `open`, a few centimetres of radial travel. */
export const PETAL_LAG = 0.09;
/** Flutter amplitude in `open` units at full boost (the common flutter of `Outlet.open` is 0.016 and stays). */
export const PETAL_FLUTTER = 0.03;
/** Flutter angular speed in rad/s: the same 47 as the common flutter, so both stay in one rhythm. */
export const PETAL_FLUTTER_OMEGA = 47;
/** Static offset (bias = 1) in `open` units at full throttle and at full boost; they add. */
export const PETAL_SPREAD_THROTTLE = 0.008;
export const PETAL_SPREAD_BOOST = 0.022;
/** The petals never leave the range the nozzle was built for (`hard.nozzle.open` is calibrated to `open` = 0.86 in podNozzles.ts). */
export const PETAL_OPEN_MAX = 0.86;
/** The rate of the common command is clamped to this (open units per second) and low-passed with this speed (1/s). */
export const PETAL_RATE_MAX = 6;
export const PETAL_RATE_SMOOTH = 14;

/** `[lag, phase, bias]`, the value of the vertex attribute `aPetVar`. */
export type PetalVar = [number, number, number];

/** 32-bit integer mixer (the finalizer of murmur3): the same numbers on every machine. */
function mix32(x: number): number {
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  return (x ^ (x >>> 16)) >>> 0;
}

/** One seed per nozzle design (style, finish, petal count): two racers with the same design share their pattern, two designs differ. */
export function petalSeed(style: string, finish: number, petals: number): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < style.length; i++) h = Math.imul(h ^ style.charCodeAt(i), 0x01000193);
  return mix32((h ^ Math.imul(finish + 1, 0x9e3779b1) ^ Math.imul(petals, 0x85ebca77)) >>> 0);
}

/**
 * The three numbers of petal `q` of `np`: lag 0.25 ... 1, phase 0 ... 1 (exclusive), bias -1 ... 1 (exclusive). Rounded to float32, because the vertex attribute is float32:
 * the shader reads exactly these numbers.
 */
export function petalVar(q: number, np: number, seed: number, out: PetalVar = [0, 0, 0]): PetalVar {
  const h0 = mix32((seed ^ Math.imul(q + 1, 0x9e3779b1) ^ Math.imul(np, 0x27d4eb2f)) >>> 0);
  const h1 = mix32((h0 + 0x7f4a7c15) >>> 0);
  const h2 = mix32((h1 + 0x7f4a7c15) >>> 0);
  const U = 1 / 4294967296;
  out[0] = Math.fround(0.25 + 0.75 * h0 * U);
  out[1] = Math.fround(h1 * U);
  out[2] = Math.fround(2 * h2 * U - 1);
  return out;
}

/** The seal between two petals follows both of them: the mean of the two neighbours (float32 again). */
export function petalMean(a: Readonly<PetalVar>, b: Readonly<PetalVar>, out: PetalVar = [0, 0, 0]): PetalVar {
  out[0] = Math.fround((a[0] + b[0]) * 0.5); out[1] = Math.fround((a[1] + b[1]) * 0.5); out[2] = Math.fround((a[2] + b[2]) * 0.5);
  return out;
}

/** The opening of one petal. CPU twin of the node in `petalMaterial`. With `rate`, `flutter` and `spread` all 0 the result is exactly `open` (for `open` within +-PETAL_OPEN_MAX). */
export function petalOpen(open: number, rate: number, flutter: number, spread: number, phase0: number, v: Readonly<PetalVar>): number {
  const o = open - v[0] * PETAL_LAG * rate + flutter * Math.sin(phase0 + v[1] * TAU) + spread * v[2];
  return o < -PETAL_OPEN_MAX ? -PETAL_OPEN_MAX : o > PETAL_OPEN_MAX ? PETAL_OPEN_MAX : o;
}

/** Flutter amplitude from the boost (0 without boost, capped at full boost). */
export function petalFlutter(boost: number): number {
  return PETAL_FLUTTER * Math.min(1, Math.max(0, boost));
}

/** Static offset from throttle and boost (0 at rest, capped at full each). */
export function petalSpread(throttle: number, boost: number): number {
  return PETAL_SPREAD_THROTTLE * Math.min(1, Math.max(0, throttle)) + PETAL_SPREAD_BOOST * Math.min(1, Math.max(0, boost));
}

/** The flutter phase at race time `t`: the common flutter is `sin(t * 47)`, this is `t * 47` wrapped to one turn (float32-safe over a long race). */
export function petalPhase(time: number): number {
  return (time * PETAL_FLUTTER_OMEGA) % TAU;
}

/** One frame of the rate of the common command: `dOpen` is the change of the unflattered `open` over `dt`. Low-passed, clamped, and unchanged for `dt <= 0` (no division). */
export function stepPetalRate(rate: number, dOpen: number, dt: number): number {
  if (!(dt > 0)) return rate;
  const r = Math.min(PETAL_RATE_MAX, Math.max(-PETAL_RATE_MAX, dOpen / dt));
  return rate + (r - rate) * (1 - Math.exp(-dt * PETAL_RATE_SMOOTH));
}
