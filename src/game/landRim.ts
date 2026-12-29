// ===== The edge of a natural road: land that rises (remake of Tatooine, 2026-12-28) =====
// Until now a row of single rocks stood along the collision line. However good a rock is, two hundred of them in a line are a garden wall.
// Here the land itself comes up beside the road: beds of hard rock that broke off in blocks, sand the wind has laid against them, slopes of
// rubble. One mesh in the material of the land, so there is no seam between road, edge and country. Which of the three a stretch is made
// of, how high it is and how far it reaches back wanders along the road, every thirty to ninety metres it is something else.
// Look only: collision and racing line keep the border the track builder knows (`wallL` / `wallR`, `hL` / `hR`).
import * as THREE from 'three/webgpu';
import { wander } from './roadBank';
import type { Sample, TrackData } from './trackBuilder';

export interface RimStone { x: number; y: number; z: number; r: number; ox: number; oz: number }
export interface RimPerch { path: number; at: number; side: 1 | -1; x: number; y: number; z: number; r: number }
export interface Rim { parts: THREE.BufferGeometry[]; stones: RimStone[]; perches: RimPerch[] }
export interface RimInput { td: TrackData; /** height of the drawn land */ land: (x: number, z: number) => number; /** metres to the nearest road edge */ edgeDist: (x: number, z: number) => number; /** height of the road surface at a place: what reaches over the edge of a road thins out to nothing there */ road?: (x: number, z: number) => number; geometry: number; /** 0 … 1.6, amount of loose stones */ detail: number; /** something else stands on this side of the road */ skip?: (s: Sample, side: number) => boolean; /** metres beyond the road edge that belong to the rim: a canyon wall begins there */ room?: (s: Sample, side: number) => number }

const h1 = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const at2 = (i: number, j: number) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
export function valueNoise(x: number, y: number) { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), a = at2(i, j), b = at2(i + 1, j), c = at2(i, j + 1), d = at2(i + 1, j + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
const layers = (x: number, y: number, o = 4) => { let s = 0, a = 0.5, f = 1, w = 0; for (let k = 0; k < o; k++) { s += valueNoise(x * f + k * 19.7, y * f - k * 7.3) * a; w += a; a *= 0.5; f *= 2.07; } return s / w; };
const ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** points across the edge: 0 … FRONT from the road to the crest, the rest down to the land */
const FRONT = 16, BACK = [0.1, 0.2, 0.31, 0.43, 0.56, 0.7, 0.84, 1], P = FRONT + 1 + BACK.length;

/** Cross-section at `s` metres of road: `u` metres outwards from the collision line, `h` metres above the road edge. */
function section(s: number, H: number, seed: number, u: Float64Array, h: Float64Array) {
  const w = (x: number, k: number) => wander(x, seed + k), a = w(s / 9.5, 1), b = w(s / 7.1, 2), c = w(s / 13, 3), g = w(s / 38, 5);
  // a gully here and there: water has cut the edge down
  const cell = Math.floor(s / 47), mid = (cell + 0.2 + 0.6 * h1(cell * 3.1 + seed)) * 47, cut = Math.max(0, 1 - Math.abs(s - mid) / (3.5 + 4 * h1(cell + seed * 0.7))), C = Math.max(1.45, H * (0.92 + 0.36 * w(s / 23, 7)) * (1 - 0.4 * cut * cut * (3 - 2 * cut)));
  // rock breaks along joints: whole blocks stand forward or back
  const q = s / 3.6 + 0.4 * Math.sin(s * 0.83 + seed), n = Math.floor(q), jog = (k: number) => h1(n * 7.3 + k * 13.7 + seed) - 0.5, slab = Math.floor(s / 9.4 + 0.3 * Math.sin(s * 0.31)), lean = 0.18 + 0.4 * w(s / 4.3, 4);
  const y1 = C * (0.24 + 0.2 * a + 0.1 * jog(1)), y2 = Math.max(y1 + 0.4, C * (0.56 + 0.2 * b + 0.12 * (h1(slab + seed) - 0.5))), t1 = Math.max(0.3, 0.5 + 3.4 * b * b + 1.3 * jog(2)), t2 = Math.max(0.35, 0.7 + 5 * c * c + 1.7 * jog(3)), f0 = 0.15 + 0.55 * Math.max(0, jog(4) + 0.3);
  const e1 = f0 + 0.4 + t1, e2 = e1 + 0.45 + t2, L: [number, number][] = [
    [-2.2 - 1.3 * a, -0.7], [-1 - 1.1 * b, -0.1], [-0.3 - 0.5 * c, 0.12 + 0.12 * a], [f0, 0.3], [f0 - lean * 0.5, y1 * 0.55], [f0 - lean, y1 * 0.93], [f0 + 0.35, y1 + 0.04],
    [f0 + 0.4 + t1 * 0.5, y1 + 0.08], [e1, y1 + 0.24 + 0.2 * c], [e1 - lean * 0.7, mix(y1, y2, 0.55)], [e1 - lean, mix(y1, y2, 0.94)], [e1 + 0.4, y2 + 0.03], [e1 + 0.45 + t2 * 0.55, y2 + 0.1], [e2, y2 + 0.3], [e2 - lean * 0.6, mix(y2, C, 0.6)], [e2 - lean * 0.4, C * 0.97], [e2 + 0.6, C]];
  const uD = 3.4 + 7 * g + C * 0.85, hD = C * (0.74 + 0.22 * c), uT = 1.2 + C * (1.15 + 0.5 * a);
  let k1 = Math.exp(9 * (w(s / 84, 20) + (H > 6 ? 0.16 : 0.03))), k2 = Math.exp(9 * w(s / 67, 21)), k3 = Math.exp(9 * (w(s / 73, 22) - 0.04)); const kk = k1 + k2 + k3; k1 /= kk; k2 /= kk; k3 /= kk;
  for (let j = 0; j <= FRONT; j++) {
    const t = j / FRONT, x = Math.pow(t, 0.95), ripple = 0.05 * Math.sin(s * 1.9 + j * 1.3) * t;
    u[j] = L[j][0] * k1 + (-2.7 + (uD + 2.7) * x) * k2 + (-1.9 + (uT + 1.9) * t) * k3 + (j > 2 && j < FRONT ? (valueNoise(s / 1.9, j * 0.9 + seed) - 0.5) * 0.5 : 0);
    h[j] = L[j][1] * k1 + (j ? hD * Math.pow(ss(0, 1, x), 0.86) + ripple - 0.12 * (1 - t) : -0.6) * k2 + (j ? C * Math.pow(t, 0.9) - 0.1 + 0.55 * (valueNoise(s / 1.6, j * 0.8 + seed + 40) - 0.5) * Math.min(1, t * 3) : -0.6) * k3 + (j > 3 ? (valueNoise(s / 2.7, j * 0.6 + seed + 9) - 0.5) * 0.34 : 0);
  }
  return { rock: k1, sand: k2, rubble: k3, C };
}

/** How far a cliff of layered rock stands back at a point of its face, metres (never forward): beds of unequal hardness that lie level in the
 *  world, joints that split the wall into pillars, and every hundred metres a hollow. `f` 0 foot … 1 rim. */
export function butte(along: number, y: number, f: number, side: number, H: number): number {
  const small = Math.min(1, H / 14), belly = Math.sin(Math.PI * Math.min(1, f * 1.08)), bed = (y + 2.2 * valueNoise(along / 61, side * 3 + 1)) / 2.9, b0 = Math.floor(bed), bf = bed - b0;
  const soft = (0.15 + 1.35 * h1(b0 * 3.7 + 11)) * Math.pow(Math.sin(Math.PI * bf), 0.6) * (0.6 + 0.8 * valueNoise(along / 11, b0 * 1.7));
  const q = along / 8.2 + 3.4 * valueNoise(along / 37, side * 5.1) + 0.9 * valueNoise(along / 11, side * 2.3), /* (2KZD: 1.1 left the joints eight metres apart, a curtain) */ n = Math.floor(q), e = Math.min(q - n, 1 - q + n), step = 3.2 * h1(n * 5.1 + side * 9 + 3) * (0.45 + 0.55 * f), crack = 1.5 * Math.exp(-((e / 0.09) ** 2)) * h1(n * 2.3 + side);
  const hollow = Math.max(0, layers(along / 64, side * 7.7 + 2, 2) - 0.55) * 24 * belly;
  return small * (soft * Math.min(1, f * 6) + step + crack + hollow);
}

export function landRim({ td, land, edgeDist, road, geometry, detail, skip, room }: RimInput): Rim {
  const parts: THREE.BufferGeometry[] = [], stones: RimStone[] = [], perches: RimPerch[] = [], fine = geometry >= 3 ? 2 : 1, every = geometry >= 2 ? 1 : 2;
  const u = new Float64Array(P), h = new Float64Array(P);
  for (const path of td.paths) for (const side of [-1, 1] as const) {
    const S = path.samples, n = S.length, on = (q: Sample) => !!(side > 0 ? q.rockR : q.rockL) && (side > 0 ? q.hR : q.hL) > 0 && !(side > 0 ? q.openR : q.openL) && !skip?.(q, side); if (!S.some(on)) continue;
    let i0 = 0; if (path.closed) { i0 = S.findIndex(q => !on(q)); if (i0 < 0) i0 = 0; }
    const runs: number[][] = []; let cur: number[] | null = null;
    for (let k = 0; k < n; k++) { const i = (i0 + k) % n; if (on(S[i])) { if (!cur) runs.push(cur = []); cur.push(i); } else cur = null; }
    for (const run of runs) {
      if (run.length < 4) continue; const rows = Math.floor((run.length - 1) * fine / every) + 1, seed = path.id * 37 + (side > 0 ? 113 : 241), pos = new Float32Array(rows * P * 3), up = new Float32Array(rows * P), kinds: { rock: number; rubble: number }[] = [], tops: number[] = [];
      // (2KZA: how far the rim may lie on the land, asked before anything is laid. It used to reach 35 m back whatever stood there: at the foot of a
      //  canyon it climbed the wall as a smooth cloth 30 m high, at an abyss it hung down as one, with triangles of 56 m. Now it ends where a wall
      //  begins or the land breaks away, and it draws in towards such a place over some metres instead of being cut off.)
      const lims = new Float32Array(rows), wants = new Float32Array(rows);
      for (let r = 0; r < rows; r++) {
        const f = Math.min(run.length - 1, r * every / fine), i = Math.min(run.length - 2, Math.floor(f)), t = f - i, A = S[run[i]], B = S[run[i + 1]], v = (a: number, b: number) => a + (b - a) * t;
        let ox = v(A.rx, B.rx) * side, oz = v(A.rz, B.rz) * side; const l = Math.hypot(ox, oz) || 1; ox /= l; oz /= l;
        const wall = v(side > 0 ? A.wallR : A.wallL, side > 0 ? B.wallR : B.wallL), hw = v(A.hw, B.hw), x0 = v(A.x, B.x) + ox * wall, z0 = v(A.z, B.z) + oz * wall, y0 = v(A.y + A.ramp, B.y + B.ramp) - side * hw * v(A.bank, B.bank), H = v(side > 0 ? A.hR : A.hL, side > 0 ? B.hR : B.hL), s = A.s + (B.s >= A.s ? (B.s - A.s) * t : 2 * t);
        section(s, H, seed, u, h); const end = ss(0, 9, Math.min(f, run.length - 1 - f)), curv = v(A.curv, B.curv) * side, W = mix(u[FRONT] + 2.5, u[FRONT] + 5 + 30 * wander(s / 52, seed + 31) ** 1.5 + H, end); let lim = W; if (curv > 1e-4) lim = Math.min(lim, 0.62 / curv - hw);
        for (let d = 3; d < W; d += 3) if (edgeDist(x0 + ox * d, z0 + oz * d) < 0.7 * d - 0.5) { lim = Math.min(lim, d - 3); break; }
        const crest = Math.max(2.4, h[FRONT]); for (let d = 3; d <= lim; d += 1.5) { const g = land(x0 + ox * d, z0 + oz * d) - y0; if (g > crest + 0.9 + 0.2 * d || g < -4.5 - 0.3 * d) { lim = d - 3; break; } }
        // (2KZD: it does not know the walls. Where one stood close it climbed to the plateau in front of it, a cloth thirty metres high.)
        if (room) lim = Math.min(lim, hw + v(room(A, side), room(B, side)) - wall);
        lims[r] = Math.max(2.5, lim); wants[r] = W;
      }
      for (let r = 1; r < rows; r++) lims[r] = Math.min(lims[r], lims[r - 1] + 1.1 / fine); for (let r = rows - 2; r >= 0; r--) lims[r] = Math.min(lims[r], lims[r + 1] + 1.1 / fine);
      for (let r = 0; r < rows; r++) {
        const f = Math.min(run.length - 1, r * every / fine), i = Math.min(run.length - 2, Math.floor(f)), t = f - i, A = S[run[i]], B = S[run[i + 1]], v = (a: number, b: number) => a + (b - a) * t;
        let ox = v(A.rx, B.rx) * side, oz = v(A.rz, B.rz) * side; const l = Math.hypot(ox, oz) || 1; ox /= l; oz /= l;
        const wall = v(side > 0 ? A.wallR : A.wallL, side > 0 ? B.wallR : B.wallL), hw = v(A.hw, B.hw), x0 = v(A.x, B.x) + ox * wall, z0 = v(A.z, B.z) + oz * wall, y0 = v(A.y + A.ramp, B.y + B.ramp) - side * hw * v(A.bank, B.bank), H = v(side > 0 ? A.hR : A.hL, side > 0 ? B.hR : B.hL), s = A.s + (B.s >= A.s ? (B.s - A.s) * t : 2 * t);
        const end = ss(0, 9, Math.min(f, run.length - 1 - f)), k = section(s, H, seed, u, h); kinds.push(k); tops.push(H);
        const W = Math.max(2.5, Math.min(wants[r], lims[r]));
        // no room for it all: narrower and lower
        const squeeze = Math.min(1, (W * 0.8) / Math.max(0.5, u[FRONT])); if (squeeze < 1) { const low = Math.min(1, (1.4 + W * 0.7) / Math.max(1, h[FRONT])); for (let j = 0; j <= FRONT; j++) { if (u[j] > 0) u[j] *= squeeze; if (h[j] > 0) h[j] *= low; } }
        const uC = u[FRONT], hC = h[FRONT], gA = land(x0 + ox * mix(uC, W, 0.45), z0 + oz * mix(uC, W, 0.45)) - y0, gB = land(x0 + ox * W, z0 + oz * W) - y0, tier = H * 1.7 * Math.max(0, wander(s / 71, seed + 33) - 0.46) * end * Math.min(1, W / 16), flat = 0.04 + 0.3 * wander(s / 33, seed + 34);
        const busy = road && edgeDist(x0 + ox * Math.min(6, W * 0.5), z0 + oz * Math.min(6, W * 0.5)) < 20; // (another road close by, or a border inside the own edge)
        for (let j = 0; j < P; j++) {
          let uu = u[j], hh = h[j];
          if (j > FRONT) {
            const b = BACK[j - FRONT - 1]; uu = mix(uC, W, b); const ground = b < 0.45 ? mix(Math.min(hC, gA + 1), gA, b / 0.45) : mix(gA, gB, (b - 0.45) / 0.55);
            hh = mix(hC, ground, ss(flat, 0.94, b)) + tier * ss(0.12, 0.28, b) * (1 - ss(0.46, 0.86, b)) + (layers((x0 + ox * uu) / 8.5, (z0 + oz * uu) / 8.5, 3) - 0.5) * 2 * (1 - b * 0.7) * end; if (j === P - 1) hh = gB - 0.7; else if (j === P - 2) hh = Math.max(hh, ground - 0.1);
          }
          const X = x0 + ox * uu, Z = z0 + oz * uu;
          // sand laps over the edge of a road and is gone after a metre and a half; nothing of the rim stands on a road, not even at a fork
          if (road && (busy || j < 8 || wall + uu < hw)) { const e = edgeDist(X, Z); if (e < -0.2) hh = Math.min(hh, road(X, Z) - y0 + 0.16 + 0.12 * Math.max(-9, e)); else if (e < 1.2 && busy) hh = Math.min(hh, Math.max(-0.7, road(X, Z) - y0 + 0.2 + (e + 0.2) * 1.1)); }
          const o = (r * P + j) * 3; pos[o] = X; pos[o + 1] = y0 + hh; pos[o + 2] = Z; up[r * P + j] = hh;
        }
        if (r % (4 * fine) === 2) { const o = (r * P + FRONT) * 3; perches.push({ path: path.id, at: run[i] + t, side, x: pos[o] + ox * 0.6, y: pos[o + 1], z: pos[o + 2] + oz * 0.6, r: 1.6 }); }
      }
      // normals over the whole run, so that the pieces it is cut into do not show
      const nor = new Float32Array(rows * P * 3), steep = new Float32Array(rows * P);
      for (let r = 0; r + 1 < rows; r++) for (let j = 0; j + 1 < P; j++) {
        const a = r * P + j, b = a + 1, c = a + P, d = c + 1;
        for (const [p, q, w] of side > 0 ? [[a, b, c], [b, d, c]] : [[a, c, b], [b, c, d]]) {
          const ax = pos[q * 3] - pos[p * 3], ay = pos[q * 3 + 1] - pos[p * 3 + 1], az = pos[q * 3 + 2] - pos[p * 3 + 2], bx = pos[w * 3] - pos[p * 3], by = pos[w * 3 + 1] - pos[p * 3 + 1], bz = pos[w * 3 + 2] - pos[p * 3 + 2];
          const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, l = Math.hypot(nx, ny, nz) || 1, k = 1 - Math.max(0, ny / l);
          for (const e of [p, q, w]) { nor[e * 3] += nx; nor[e * 3 + 1] += ny; nor[e * 3 + 2] += nz; if (k > steep[e]) steep[e] = k; }
        }
      }
      const col = new Float32Array(rows * P * 3), spl = new Float32Array(rows * P * 4), uv = new Float32Array(rows * P * 2);
      for (let r = 0; r < rows; r++) for (let j = 0; j < P; j++) {
        const e = r * P + j, l = Math.hypot(nor[e * 3], nor[e * 3 + 1], nor[e * 3 + 2]) || 1; for (let c = 0; c < 3; c++) nor[e * 3 + c] /= l;
        // light collects on edges and is lost in corners
        const lap = up[e] - (up[j ? e - 1 : e] + up[j < P - 1 ? e + 1 : e]) / 2, x = pos[e * 3], z = pos[e * 3 + 2], v = Math.max(0.66, Math.min(1.12, 0.97 + lap * 0.3 + (valueNoise(x / 6.1, z / 6.1) - 0.5) * 0.12)), hue = (valueNoise(x / 37, z / 37) - 0.5) * 0.11;
        col[e * 3] = v * (1 + hue); col[e * 3 + 1] = v; col[e * 3 + 2] = v * (1 - hue * 1.2); uv[e * 2] = x / 30; uv[e * 2 + 1] = z / 30;
        const k = kinds[r]; spl[e * 4] = Math.min(1, 0.12 + 0.75 * k.rubble + 0.5 * Math.max(0, layers(x / 9, z / 9, 3) - 0.5)); spl[e * 4 + 1] = 0; spl[e * 4 + 2] = j === FRONT ? 0.5 : j > 8 ? 0.25 : 0; spl[e * 4 + 3] = steep[e] * (0.72 + 0.28 * k.rock) * ss(0.05, 0.9, up[e] + 0.2);
      }
      const PIECE = 60 * fine; for (let r0 = 0; r0 < rows - 1; r0 += PIECE) {
        const r1 = Math.min(rows - 1, r0 + PIECE), m = r1 - r0 + 1, idx: number[] = [], part = (a: Float32Array, c: number) => new THREE.BufferAttribute(a.slice(r0 * P * c, (r1 + 1) * P * c), c), g = new THREE.BufferGeometry();
        for (let r = 0; r + 1 < m; r++) for (let j = 0; j + 1 < P; j++) { const a = r * P + j, b = a + 1, c = a + P, d = c + 1; if (side > 0) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d); }
        g.setAttribute('position', part(pos, 3)); g.setAttribute('normal', part(nor, 3)); g.setAttribute('uv', part(uv, 2)); g.setAttribute('color', part(col, 3)); g.setAttribute('aSplat', part(spl, 4)); g.setIndex(idx); g.computeBoundingSphere(); g.computeBoundingBox(); parts.push(g);
      }
      // what has broken off lies in groups, half sunk, never in a line
      for (let c = 0, step = 26 * fine; c * step < rows; c++) {
        const s0 = h1(c * 5.7 + seed + run[0]), r0 = Math.floor((c + s0) * step), mass = h1(c * 9.1 + seed); if (mass < 0.42) continue; const count = Math.round((2 + 8 * mass * mass) * Math.min(1.3, 0.4 + detail * 0.6));
        for (let k = 0; k < count; k++) {
          const a = h1(c * 31 + k * 7.7 + seed), b = h1(c * 17 + k * 3.3), r = Math.max(0, Math.min(rows - 1, r0 + Math.round((a - 0.5) * 15 * fine))), j = Math.min(P - 3, 4 + Math.floor(b * b * 17)), e = (r * P + j) * 3, H = tops[r], size = Math.min(0.42 * H + 0.3, 0.45 + 2.6 * h1(c + k * 11.3) ** 3 + (k === 0 ? 0.9 * mass : 0));
          const q = S[run[Math.min(run.length - 1, Math.round(r * every / fine))]], out = (pos[e] - q.x) * q.rx * side + (pos[e + 2] - q.z) * q.rz * side - (side > 0 ? q.wallR : q.wallL); if (out < size * 0.9 + 0.2 || edgeDist(pos[e], pos[e + 2]) < size + 0.4) continue;
          stones.push({ x: pos[e], y: pos[e + 1], z: pos[e + 2], r: size, ox: q.rx * side, oz: q.rz * side });
        }
      }
    }
  }
  return { parts, stones, perches };
}
