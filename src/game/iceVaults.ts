// ===== Vaults of the ice courses (step 2LX, 2026-12-29) =====
// A tunnel was a ring of 28 facets every two metres, whatever picture lay on it: a drain pipe. Here the same shell (with every opening a fork has cut
// into it) is split finer and then shaped in the world: the draught melts deep cups into glacier ice, slate breaks along its beds into blocks, and
// where people cut the way there are the smaller marks of their tools. The shape depends on the place alone, so two tubes that meet fit together.
// Looks only: a wall moves back, or forward less than the shoulder of the road is wide, the vault the physics knows stays as it is.
import * as THREE from 'three/webgpu';

export type VaultStyle = 'glacier' | 'slate' | 'hewn' | 'split' | 'karst' | 'holz';

const H = (i: number, j: number, k: number) => { let n = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 1274126177)) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const S = (t: number) => t * t * (3 - 2 * t);
export function noise3(x: number, y: number, z: number): number {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = S(x - i), v = S(y - j), w = S(z - k), m = (a: number, b: number, t: number) => a + (b - a) * t;
  return m(m(m(H(i, j, k), H(i + 1, j, k), u), m(H(i, j + 1, k), H(i + 1, j + 1, k), u), v), m(m(H(i, j, k + 1), H(i + 1, j, k + 1), u), m(H(i, j + 1, k + 1), H(i + 1, j + 1, k + 1), u), v), w);
}
/** depth of a cup at a point: 1 in its middle, 0 on the sharp rim between two of them */
function cup(x: number, y: number, z: number, seed: number): number {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let best = 9;
  for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) for (let c = k - 1; c <= k + 1; c++) {
    const h = H(a + seed, b, c), h1 = h * 57.31 % 1, h2 = h * 1733.7 % 1, d = (a + 0.15 + 0.7 * h - x) ** 2 + (b + 0.15 + 0.7 * h1 - y) ** 2 + (c + 0.15 + 0.7 * h2 - z) ** 2; if (d < best) best = d;
  }
  return Math.max(0, 1 - best / 0.52);
}

/** How far the wall stands back at a point of the world, metres (negative: it comes forward). */
export function vaultRelief(style: VaultStyle, x: number, y: number, z: number): number {
  if (style === 'glacier') return Math.max(-0.85, Math.min(2.1, -0.75 + 2.1 * (noise3(x / 19, y / 13, z / 19) - 0.42) + 1.5 * cup(x / 5.8, y / 4.4, z / 5.8, 3) + 0.34 * cup(x / 1.9, y / 1.5, z / 1.9, 11)));
  if (style === 'hewn') return -0.3 + 0.7 * (noise3(x / 11, y / 9, z / 11) - 0.5) + 0.5 * cup(x / 2.7, y / 2.1, z / 2.7, 7) + 0.17 * cup(x / 1.1, y / 0.8, z / 1.1, 19);
  // (2OA) limestone that water has worked on: tall pockets, upright flutes, soft swellings between them
  if (style === 'karst') return Math.max(-0.9, Math.min(2.3, -0.62 + 2.3 * (noise3(x / 17, y / 23, z / 17) - 0.43) + 1.25 * cup(x / 4.7, y / 7.6, z / 4.7, 23) + 0.62 * Math.abs(noise3(x / 1.9, y / 11, z / 1.9) * 2 - 1) - 0.2 + 0.2 * cup(x / 1.5, y / 2.1, z / 1.5, 41)));
  // (2OB) the inside of a giant that lies under the hill: grooves of the grain along the tunnel, knots, here and there a hollow that has rotted out
  if (style === 'holz') return Math.max(-0.85, Math.min(1.7, -0.5 + 1.0 * (noise3(x / 23, y / 8, z / 23) - 0.45) + 0.6 * Math.abs(Math.sin(y * 1.25 + 5 * noise3(x / 31, y / 14, z / 31))) + 0.34 * Math.abs(noise3(x / 11, y / 0.85, z / 11) * 2 - 1) + 0.8 * Math.max(0, cup(x / 6.8, y / 5.1, z / 6.8, 53) - 0.45)));
  // beds of slate, tilted, each broken into blocks of its own length
  const big = style === 'slate' ? 1 : 0.55, t = (y + 0.21 * x - 0.13 * z + 3.4 * noise3(x / 29, y / 29, z / 29)) / 1.35, b = Math.floor(t), f = t - b, wide = 2.6 + 2.8 * H(b, 5, 1);
  const p = (x * 0.83 + z * 0.55) / wide + 9 * H(b, 1, 2), q = (z * 0.83 - x * 0.55) / wide + 9 * H(b, 3, 4), block = H(b, Math.floor(p), Math.floor(q)), lip = Math.min(1, Math.min(f, 1 - f) * 7);
  return big * (-0.7 + 1.9 * block * block + 0.28 * lip + 1.1 * (noise3(x / 13, y / 9, z / 13) - 0.45)) + 0.12 * (noise3(x / 1.4, y / 1.1, z / 1.4) - 0.5);
}

/** Bays of a cave: here and there its wall draws back several metres, so that it is a row of halls and not a pipe. `high` 0 wall … 1 crown: over the road the
 *  hill that covers the cave is thin, there it stays as it is. Only the two natural caves have them. */
export const vaultBay = (style: VaultStyle, x: number, y: number, z: number, high: number) => style === 'hewn' || style === 'split' || style === 'holz' ? 0 : Math.min(5, 15 * Math.max(0, noise3(x / 23, y / 70, z / 23) - 0.46)) * Math.max(0, 1 - 1.5 * high);
/** how far the finished wall stands behind the profile the physics knows */
export const vaultDepth = (style: VaultStyle, x: number, y: number, z: number, high: number) => Math.max(-0.95 + 0.35 * high, vaultRelief(style, x, y, z)) + vaultBay(style, x, y, z, high);

/** The shell of `buildTunnel` (rings of `per` corners, foot to foot), `levels` times split and shaped. Attributes are carried over. */
export function refineVault(g: THREE.BufferGeometry, style: VaultStyle, levels: number, per: number): THREE.BufferGeometry {
  if (!g.index || levels < 1) return g; g.computeVertexNormals();
  const P = g.attributes.position.array as ArrayLike<number>, N = g.attributes.normal.array as ArrayLike<number>, UV = g.attributes.uv.array as ArrayLike<number>, L = g.attributes.aLit?.array as ArrayLike<number> | undefined, n0 = P.length / 3;
  let idx = Array.from(g.index.array as ArrayLike<number>); const pos = Array.from(P), nor = Array.from(N), uv = Array.from(UV), lit = L ? Array.from(L) : null, calm = new Array<number>(n0).fill(1);
  // at a mouth, and where a fork has cut the shell, the wall keeps its place: portals and floors were built to it. Its long foot may move.
  const seen = new Map<number, number>(), key = (a: number, b: number) => (a < b ? a * 1e7 + b : b * 1e7 + a), edge = (a: number) => a % per === 0 || a % per === per - 1;
  for (let t = 0; t < idx.length; t += 3) for (let e = 0; e < 3; e++) { const k = key(idx[t + e], idx[t + (e + 1) % 3]); seen.set(k, (seen.get(k) ?? 0) + 1); }
  for (const [k, c] of seen) if (c === 1) { const b = k % 1e7, a = Math.round((k - b) / 1e7); if (!(edge(a) && edge(b))) calm[a] = calm[b] = 0; }
  for (let pass = 0; pass < 4; pass++) for (const k of seen.keys()) { const b = k % 1e7, a = Math.round((k - b) / 1e7); if (calm[a] > calm[b] + 0.3) calm[a] = calm[b] + 0.3; else if (calm[b] > calm[a] + 0.3) calm[b] = calm[a] + 0.3; }
  let up = 0; for (let v = per >> 1; v < n0; v += per) up += N[v * 3 + 1]; const out = up >= 0 ? 1 : -1;
  for (let l = 0; l < levels; l++) {
    const mids = new Map<number, number>(), next: number[] = [], mid = (a: number, b: number) => {
      const k = key(a, b); let m = mids.get(k); if (m !== undefined) return m; m = pos.length / 3; mids.set(k, m);
      for (let c = 0; c < 3; c++) { pos.push((pos[a * 3 + c] + pos[b * 3 + c]) / 2); nor.push((nor[a * 3 + c] + nor[b * 3 + c]) / 2); } uv.push((uv[a * 2] + uv[b * 2]) / 2, (uv[a * 2 + 1] + uv[b * 2 + 1]) / 2); lit?.push((lit[a] + lit[b]) / 2); calm.push((calm[a] + calm[b]) / 2); return m;
    };
    for (let t = 0; t < idx.length; t += 3) { const a = idx[t], b = idx[t + 1], c = idx[t + 2], ab = mid(a, b), bc = mid(b, c), ca = mid(c, a); next.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca); }
    idx = next;
  }
  const n = pos.length / 3, xyz = new Float32Array(pos), depth = new Float32Array(n);
  for (let v = 0; v < n; v++) {
    const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2], l = Math.hypot(nor[v * 3], nor[v * 3 + 1], nor[v * 3 + 2]) || 1, high = Math.max(0, out * nor[v * 3 + 1] / l), d = vaultDepth(style, x, y, z, high) * calm[v] * out / l; depth[v] = Math.min(2, d * out * l);
    xyz[v * 3] = x + nor[v * 3] * d; xyz[v * 3 + 1] = y + nor[v * 3 + 1] * d; xyz[v * 3 + 2] = z + nor[v * 3 + 2] * d;
  }
  const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.BufferAttribute(xyz, 3)); r.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); if (lit) r.setAttribute('aLit', new THREE.Float32BufferAttribute(lit, 1)); r.setIndex(idx); r.computeVertexNormals();
  // The light of the lamps is worked into the corners (`aLit`) and knows nothing of this relief: a rim that looks at the lamps catches more of it, the
  // flank of a cup less, its floor least. Without this the finest shape stayed flat.
  if (lit) { const rock = style === 'slate' || style === 'split' /* (its faces are flat: the full contrast made fur of them) */, Q = r.attributes.normal.array as Float32Array, A = r.attributes.aLit.array as Float32Array; for (let v = 0; v < n; v++) { const l = Math.hypot(nor[v * 3], nor[v * 3 + 1], nor[v * 3 + 2]) || 1, face = Math.max(0, (Q[v * 3] * nor[v * 3] + Q[v * 3 + 1] * nor[v * 3 + 1] + Q[v * 3 + 2] * nor[v * 3 + 2]) / l), side = -out * (Q[v * 3] * 0.55 + Q[v * 3 + 1] * 0.3 + Q[v * 3 + 2] * 0.78); A[v] *= Math.max(0.12, (rock ? 0.52 + 0.5 * face * face : 0.18 + 0.92 * face ** 5) * (1 + (rock ? 0.24 : 0.42) * side) * (1.22 - 0.36 * Math.max(-0.6, Math.min(2, depth[v])))) * 1.25; } }
  return r;
}
