// ===== The arc of a tunnel wall (out of world.ts, 2027-01-02) =====
// Points of even spacing along the superellipse of `tunnelArc`, from the foot on the right over the crown to the foot on the left: parts of half width and height.
import { tunnelArc } from './trackBuilder';

export const TUN_SEG = 28;
export const TUN_ARC: [number, number][] = (() => {
  const M = 480, pts: [number, number][] = [], len: number[] = [0];
  for (let k = 0; k <= M; k++) pts.push(tunnelArc(Math.PI * k / M));
  for (let k = 1; k <= M; k++) len.push(len[k - 1] + Math.hypot((pts[k][0] - pts[k - 1][0]) * 33, (pts[k][1] - pts[k - 1][1]) * 27));
  const out: [number, number][] = []; let j = 0;
  for (let a = 0; a <= TUN_SEG; a++) { const t = len[M] * a / TUN_SEG; while (j < M - 1 && len[j + 1] < t) j++; const f = (t - len[j]) / Math.max(1e-6, len[j + 1] - len[j]); out.push([pts[j][0] + (pts[j + 1][0] - pts[j][0]) * f, pts[j][1] + (pts[j + 1][1] - pts[j][1]) * f]); }
  out[0] = [1, 0]; out[TUN_SEG] = [-1, 0];
  return out;
})();
