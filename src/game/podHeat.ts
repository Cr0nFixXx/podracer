// ===== 3B-5: the colour of hot metal =====
// Until 3B-5 every glowing part had its own little ramp: the hull three colours mixed with two smoothsteps (`hullMaterial`, `hCol`), the nozzle petals two colours plus the
// colour of the plasma (`ember`). The same temperature looked different on two parts. This file is the one table of the colour of glowing metal over a temperature value
// `h` (0 ... 1.3, the range of the hull's `hT`), in the linear working space, before the shader multiplies the brightness. The shader builds its piecewise-linear chain
// from these very stops (`blackbodyNode` in podMaterials.ts), and `blackbody` below is its CPU twin, so a unit check can read the numbers the picture uses.
// Pure numbers, no three.js: the unit checks and the Node bundles may import it. A real black body goes dull red, cherry red, orange, yellow, white: red never falls below
// green and green never below blue, and every channel only rises with the temperature (the checks hold the table to that).
export interface Rgb { r: number; g: number; b: number }

/** Stops `[h, r, g, b]`, `h` strictly rising. Below the second stop the colour is the dull red the hull always had (a cold engine keeps its old picture). */
export const BLACKBODY: readonly (readonly [number, number, number, number])[] = [
  [0.00, 0.50, 0.03, 0.00], // dull red, the old first colour of the hull ramp
  [0.10, 0.50, 0.03, 0.00], // still dull red: the old ramp stayed here up to hT 0.1
  [0.30, 0.85, 0.10, 0.01], // cherry red
  [0.55, 1.00, 0.30, 0.04], // orange, the old middle colour
  [0.85, 1.00, 0.58, 0.14], // amber
  [1.05, 1.00, 0.88, 0.40], // yellow-white, the old last colour
  [1.30, 1.00, 0.97, 0.78], // white hot, the top of the hull's range
];

/** The temperature value the table ends at (the largest `hT` of the hull shader). */
export const BLACKBODY_MAX = BLACKBODY[BLACKBODY.length - 1][0];

/** The colour of glowing metal at temperature `h`: piecewise linear through `BLACKBODY`, the first colour below 0 and for a NaN, the last above `BLACKBODY_MAX`. `out` is written and returned. */
export function blackbody(h: number, out: Rgb): Rgb {
  const x = h === h ? h : 0;
  const n = BLACKBODY.length;
  if (x <= BLACKBODY[0][0]) { out.r = BLACKBODY[0][1]; out.g = BLACKBODY[0][2]; out.b = BLACKBODY[0][3]; return out; }
  if (x >= BLACKBODY[n - 1][0]) { out.r = BLACKBODY[n - 1][1]; out.g = BLACKBODY[n - 1][2]; out.b = BLACKBODY[n - 1][3]; return out; }
  let i = 1;
  while (i < n - 1 && x > BLACKBODY[i][0]) i++;
  const a = BLACKBODY[i - 1], b = BLACKBODY[i];
  const t = (x - a[0]) / (b[0] - a[0]);
  out.r = a[1] + (b[1] - a[1]) * t; out.g = a[2] + (b[2] - a[2]) * t; out.b = a[3] + (b[3] - a[3]) * t;
  return out;
}
