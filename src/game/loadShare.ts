// ===== The loading bar says how much of the time is over (plan step 4C, 31.12.2026) =====
// It used to be at 92 % after two thirds of the time and stood at 96 % for the last ten seconds. The marks below are times: how much of the
// loading was over when a stage began, first start on Ultra, middle of Boonta-Kessel and Dschungelfluss-Sprint.
/** stage of `buildWorld` → share of the whole */
const WORLD: readonly [number, number][] = [[0, 0.01], [0.05, 0.025], [0.12, 0.03], [0.25, 0.13], [0.35, 0.2], [0.55, 0.35], [0.8, 0.45], [0.82, 0.46], [0.9, 0.55], [0.92, 0.61], [0.95, 0.655], [1, 0.69]];
export const PODS_AT = 0.69, WARM_AT = 0.766;
export function worldShare(p: number): number {
  const at = Math.min(1, Math.max(0, p)); let k = 1; while (k < WORLD.length - 1 && WORLD[k][0] < at) k++;
  const [a, x] = WORLD[k - 1], [b, y] = WORLD[k]; return x + (y - x) * (at - a) / (b - a);
}
export const warmShare = (done: number): number => WARM_AT + (1 - WARM_AT) * Math.min(1, Math.max(0, done));
