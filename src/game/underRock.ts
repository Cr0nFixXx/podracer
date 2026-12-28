// ===== Rock over the underpasses of the desert (step 2KZA, 2026-12-28) =====
// Where a course passes beneath itself the lower road runs in a cut-and-cover tunnel. From outside that was a hood of a few long triangles: a
// box of 40 m with a flat lid, seen from every road above it. In the desert the land closes over the tunnel instead: a low table of the same
// beds as the canyons, stepped down on both sides, with a brow over each portal. It lies in the material of the land, so there is no seam.
// Look only. It keeps below the road that crosses above (`underLid`) and never stands on another road.
import * as THREE from 'three/webgpu';
import { butte, valueNoise } from './landRim';
import { TUNNEL_SHOULDER, type Sample, type TrackData } from './trackBuilder';
import { HOOD_SIDE, underLid, wallLid } from './wallLid';

export interface UnderInput { td: TrackData; /** height of the drawn land */ land: (x: number, z: number) => number; /** metres to the nearest road edge */ edgeDist: (x: number, z: number) => number; geometry: number }
const ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Rock over the arch of the tunnel, metres. */
const ROOF = 1.5;

/** Stretches of a path that lie in such a tunnel. */
export function underRuns(S: Sample[]): [number, number][] { const out: [number, number][] = []; for (let i = 0; i < S.length; i++) { if (!(S[i].roof > 0 && S[i].tun === 4)) continue; const a = i; while (i + 1 < S.length && S[i + 1].roof > 0 && S[i + 1].tun === 4) i++; if (i - a > 3) out.push([a, i]); } return out; }

export function underRock({ td, land, edgeDist, geometry }: UnderInput): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [], fine = geometry >= 3 ? 2 : 1, ROOFS = 14 * fine, SIDE = 26 * fine, C = ROOFS + 1 + 2 * SIDE, lids = wallLid(td);
  td.paths.forEach((path, pi) => { for (const [a, b] of underRuns(path.samples)) {
    const S = path.samples, R = (b - a) * fine, rows = R + 5, seed = pi * 17 + a * 0.37, P = new Float32Array(rows * C * 3);
    for (let r = 0; r < rows; r++) {
      // (two rows at either end are the brow over the portal: its upper edge, and the foot of its face, which follows the arch and stands on the ground beside it)
      const brow = r < 2 ? -1 : r > rows - 3 ? 1 : 0, sill = r === 0 || r === rows - 1, f = Math.max(0, Math.min(R, r - 2)) / fine, i = Math.min(b - a - 1, Math.floor(f)), t = f - i, A = S[a + i], B = S[a + i + 1], v = (p: number, q: number) => p + (q - p) * t;
      const x0 = v(A.x, B.x) + v(A.tx, B.tx) * brow * 0.7, z0 = v(A.z, B.z) + v(A.tz, B.tz) * brow * 0.7, y0 = v(A.y + A.ramp, B.y + B.ramp), rx = v(A.rx, B.rx), rz = v(A.rz, B.rz), bank = v(A.bank, B.bank), hw = v(A.hw, B.hw), D = v(A.roof, B.roof) + ROOF, dw = hw + TUNNEL_SHOULDER + 1.4;
      const end = ss(0, 9, Math.min(f, b - a - f)), cap = lids(pi, a + i, A, HOOD_SIDE), s = (a + f) * 2, reach = 20 + D * 0.95 + 9 * valueNoise(s / 34, seed);
      for (let c = 0; c < C; c++) {
        const k = c - SIDE, sd = k < 0 ? -1 : k > ROOFS ? 1 : 0; let lat: number, y: number;
        const top = D + 0.5 + 2.4 * valueNoise((x0 + c * 1.7) / 15, z0 / 15 + seed) + 0.7 * valueNoise(s / 4.3, c * 0.6 + seed);
        if (!sd) { lat = dw * (2 * k / ROOFS - 1); y = top; } else {
          const e = (sd < 0 ? -k : k - ROOFS) / SIDE, out2 = dw + reach * e ** 1.12, gx = x0 + rx * sd * out2, gz = z0 + rz * sd * out2, low = land(gx, gz) - (y0 - sd * out2 * bank);
          // beds of hard rock: short faces, narrow steps with sand on them
          const fall = (1 - e) ** 1.25 * (0.74 + 0.26 * end), h = low + (top - low) * fall, bed = 3.2, q = h / bed + 0.7 * valueNoise(s / 41, sd * 3 + seed), n = Math.floor(q), step = (n + ss(0.3, 0.72, q - n)) * bed - 0.7 * valueNoise(s / 41, sd * 3 + seed) * bed;
          const face = 0.5 * butte(s, y0 + h, 0.5, sd, 16) * Math.sin(Math.PI * Math.min(1, e * 1.1)) + 1.6 * (valueNoise(s / 6.4, e * 9 + seed) - 0.5) * Math.min(1, e * 5);
          lat = sd * Math.max(dw, out2 - face); y = e >= 1 ? low - 1.1 : Math.max(low - 1.1 * e, step + (valueNoise(s / 2.2, e * 22 + seed) - 0.5) * 0.5);
        }
        const x = x0 + rx * lat, z = z0 + rz * lat, ground = land(x, z) - (y0 - lat * bank);
        if (Math.abs(lat) > dw + 0.5) { if (brow) y = Math.min(y, ground - 0.6); const e = edgeDist(x, z); if (e < Math.min(5, Math.abs(lat) - hw - 3)) y = Math.min(y, ground + Math.max(-0.7, (e - 2.2) * 0.9)); } // (another road runs there)
        else if (brow) y = sill ? (D - ROOF) * Math.max(0, 1 - Math.abs(lat / (hw + TUNNEL_SHOULDER + 0.6)) ** 2.5) ** 0.4 + 0.5 : Math.min(y, D + 0.9 + 0.8 * valueNoise(c * 0.45, seed));
        y = underLid(cap, A, lat, y); const o = (r * C + c) * 3; P[o] = x; P[o + 1] = y0 - lat * bank + y; P[o + 2] = z;
      }
    }
    out.push(asLand(P, rows, C));
  } });
  return out;
}

/** A grid of points as a piece of land: normals upwards, light and beds as the rim of the roads has them, for the material of the terrain. */
export function asLand(P: Float32Array, rows: number, C: number): THREE.BufferGeometry {
  const N = new Float32Array(rows * C * 3), steep = new Float32Array(rows * C), idx: number[] = [];
  for (let r = 0; r + 1 < rows; r++) for (let c = 0; c + 1 < C; c++) { const p = r * C + c, q = p + 1, w = p + C; idx.push(p, w, q, q, w, w + 1); }
  for (let k = 0; k < idx.length; k += 3) { const [p, q, w] = [idx[k] * 3, idx[k + 1] * 3, idx[k + 2] * 3], ax = P[q] - P[p], ay = P[q + 1] - P[p + 1], az = P[q + 2] - P[p + 2], bx = P[w] - P[p], by = P[w + 1] - P[p + 1], bz = P[w + 2] - P[p + 2], nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, l = Math.hypot(nx, ny, nz) || 1; for (const e of [p, q, w]) { N[e] += nx; N[e + 1] += ny; N[e + 2] += nz; steep[e / 3] = Math.max(steep[e / 3], 1 - Math.max(0, Math.abs(ny) / l)); } }
  let up = 0; for (let k = 1; k < N.length; k += 3) up += N[k]; if (up < 0) { for (let k = 0; k < N.length; k++) N[k] = -N[k]; for (let k = 0; k < idx.length; k += 3) { const q = idx[k + 1]; idx[k + 1] = idx[k + 2]; idx[k + 2] = q; } }
  const col = new Float32Array(rows * C * 3), spl = new Float32Array(rows * C * 4), uv = new Float32Array(rows * C * 2);
  for (let e = 0; e < rows * C; e++) { const l = Math.hypot(N[e * 3], N[e * 3 + 1], N[e * 3 + 2]) || 1; for (let c = 0; c < 3; c++) N[e * 3 + c] /= l; const x = P[e * 3], z = P[e * 3 + 2], g = 0.95 + (valueNoise(x / 6.1, z / 6.1) - 0.5) * 0.14, hue = (valueNoise(x / 37, z / 37) - 0.5) * 0.11; col[e * 3] = g * (1 + hue); col[e * 3 + 1] = g; col[e * 3 + 2] = g * (1 - hue * 1.2); uv[e * 2] = x / 30; uv[e * 2 + 1] = z / 30; spl[e * 4] = 0.12 + 0.4 * valueNoise(x / 9, z / 9) * (1 - steep[e]); spl[e * 4 + 2] = 0.25; spl[e * 4 + 3] = steep[e]; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aSplat', new THREE.BufferAttribute(spl, 4)); g.setIndex(idx); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
}
