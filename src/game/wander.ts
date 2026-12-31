// Chance along a line, the same in every run. Pure: the track builder and the workers use it too.
/** a throw of the dice for a place on the line, 0 … 1, the same in every run */
export const dice = (n: number, seed: number) => { let h = Math.imul(n ^ (seed * 374761393), 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** One number 0 … 1 that wanders along the road, smooth. */
export function wander(x: number, seed: number): number { const i = Math.floor(x), f = x - i, k = f * f * (3 - 2 * f); return dice(i, seed) * (1 - k) + dice(i + 1, seed) * k; }
