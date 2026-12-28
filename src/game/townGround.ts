// ===== Ground of the town at the Mos-Espa-Arena (step 2KZC, 2026-12-28) =====
// The rows of houses stood on the plain like scenery on a stage: nothing led up to them and nothing lay against them. Here the wind has done its
// work: sand banked up behind each row up to the sills, and at both ends of it a drift that runs out into the open. In the material of the land,
// so that house, drift and plain are one. Look only: it keeps a metre off every road.
import * as THREE from 'three/webgpu';
import { rowRuns } from './courses/tatooine';
import { valueNoise } from './landRim';
import type { TrackData } from './trackBuilder';
import { asLand } from './underRock';

const ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** metres beyond the edge of the road */
const U = [1, 1.8, 2.8, 4, 5.4, 7, 8.8, 10.8, 13, 15.4, 17.6, 19.2, 20.2, 20.9, 21.8, 22.9, 24.2, 25.7, 27.4, 29.3, 31.4, 33.7, 36.2, 39];

export function townGround({ td, land, edgeDist, geometry }: { td: TrackData; land: (x: number, z: number) => number; edgeDist: (x: number, z: number) => number; geometry: number }): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [], S = td.main.samples, N = S.length, C = U.length, fine = geometry >= 2 ? 2 : 1;
  for (const { from, to, side } of rowRuns(td)) {
    const OUT = 14, R = (to - from + 2 * OUT) * fine + 1, P = new Float32Array(R * C * 3);
    for (let r = 0; r < R; r++) {
      const f = from - OUT + r / fine, i = Math.floor(f), t = f - i, A = S[((i % N) + N) % N], B = S[(((i + 1) % N) + N) % N], v = (a: number, b: number) => a + (b - a) * t, rx = v(A.rx, B.rx) * side, rz = v(A.rz, B.rz) * side, hw = v(A.hw, B.hw);
      const x0 = v(A.x, B.x) + rx * hw, z0 = v(A.z, B.z) + rz * hw, y0 = v(A.y + A.ramp, B.y + B.ramp) - side * hw * v(A.bank, B.bank) - 0.15, past = Math.max(0, from - f, f - to) * 2, run = f * 2;
      const bank = 1.3 + 2.1 * valueNoise(run / 21, side * 3 + 5), deep = 10 + 8 * valueNoise(run / 33, side * 5 + 1), fan = Math.max(0, 1 - Math.max(0, past - 7) / 19) ** 1.6;
      for (let c = 0; c < C; c++) {
        const u = U[c], x = x0 + rx * u, z = z0 + rz * u, g = land(x, z); let h: number;
        // behind the row: up to the sills at the wall, then out into the plain; past its end: a drift as deep as the house
        if (past < 7) h = u < 19 ? -9 : bank * (1 - ss(20.4, 20.4 + deep, u)); else h = (0.6 + bank) * fan * ss(1.2, 6.5, u) * (1 - ss(17, 21 + deep, u)) - 0.35 * (1 - fan);
        h += (valueNoise(x / 5.2, z / 5.2) - 0.5) * 0.5 * Math.min(1, Math.max(0, h)); let y = h > 0.03 ? Math.max(g - 0.25, y0 + h) : g - 0.5; const e = edgeDist(x, z); if (e < 1) y = Math.min(y, g - 0.3); else if (e < 4) y = Math.min(y, Math.max(g - 0.3, y0 + (e - 1) * 0.5));
        if (c === C - 1 || r === 0 || r === R - 1) y = g - 0.7; const o = (r * C + c) * 3; P[o] = x; P[o + 1] = y; P[o + 2] = z;
      }
    }
    out.push(asLand(P, R, C));
  }
  return out;
}
