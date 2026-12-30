// ===== No land hangs in the air (step 2KR, 2026-12-28) =====
// The faces of the canyons and the rim beside the road are open sheets laid in front of the terrain. Where such a sheet ends – at a fork, over
// an abyss, where the plateau behind it falls away – its last edge used to stop up to 69 m above the ground: a slope without a foot. `sealLand`
// finds every edge that belongs to one triangle only and lies over the drawn ground, and grows rock from it down into the ground. The foot
// leans outwards like the rest of the wall, breaks along beds and joints, and never reaches over a road. Same attributes as the sheets, so it
// is merged into their meshes and costs no draw call. `tools/ci/schweben.ts` measures the result, the unit check `canyons` keeps it at zero.
import * as THREE from 'three/webgpu';
import { valueNoise } from './landRim';

export interface SealInput { parts: THREE.BufferGeometry[]; /** height of the drawn land */ land: (x: number, z: number) => number; /** metres to the nearest road edge */ edgeDist: (x: number, z: number) => number; /** highest ground allowed under a bridge */ ceil?: (x: number, z: number) => number; /** height of the road surface at a place */ road?: (x: number, z: number) => number }

/** edges closer to the ground than this are left alone: the terrain covers them */
const LOW = 0.12, DEEP = 1.3;
const GRID = 50;

/** Numbers for keys, open addressing, in the order they came: a text for every point and a Map of all edges took 9.5 s at the Boonta-Kessel (4C, 30.12.2026). */
const spread = (a: number, b: number, c: number) => { let h = Math.imul(a, 374761393) ^ Math.imul(b, 668265263) ^ Math.imul(c, 1274126177); h ^= h >>> 15; h = Math.imul(h, 2246822519); return h ^ (h >>> 13); };
const sizeFor = (n: number) => { let s = 1024; while (s < n * 2) s *= 2; return s; };

/** Every edge of the sheets that only one triangle uses, points at one place counted as one: [point a, point b, the third point of its triangle]. */
export function rims(parts: THREE.BufferGeometry[]) {
  let points = 0, corners = 0; for (const g of parts) { points += g.getAttribute('position').count; corners += g.index!.count; }
  const at: number[] = [], tone: number[] = [], P = sizeFor(points), slotP = new Int32Array(P).fill(-1), px = new Int32Array(points), py = new Int32Array(points), pz = new Int32Array(points);
  const E = sizeFor(corners), slotE = new Int32Array(E).fill(-1), ea = new Int32Array(corners), eb = new Int32Array(corners), ew = new Int32Array(corners); let edges = 0;
  // (the value remembers the third corner; −1 = the edge has a second triangle and is closed)
  const edge = (u: number, v: number, w: number) => { const a = Math.min(u, v), b = Math.max(u, v); let k = spread(a, b, 0) & (E - 1); for (; ;) { const e = slotE[k]; if (e < 0) { slotE[k] = edges; ea[edges] = a; eb[edges] = b; ew[edges++] = w; return; } if (ea[e] === a && eb[e] === b) { ew[e] = -1; return; } k = (k + 1) & (E - 1); } };
  for (const g of parts) {
    const p = g.getAttribute('position').array as Float32Array, c = g.getAttribute('color')?.array as Float32Array | undefined, ix = g.index!.array, of = new Int32Array(p.length / 3);
    for (let i = 0; i < of.length; i++) {
      const x = Math.round(p[i * 3] * GRID), y = Math.round(p[i * 3 + 1] * GRID), z = Math.round(p[i * 3 + 2] * GRID); let k = spread(x, y, z) & (P - 1), id = -1;
      while ((id = slotP[k]) >= 0 && !(px[id] === x && py[id] === y && pz[id] === z)) k = (k + 1) & (P - 1);
      if (id < 0) { id = at.length / 3; slotP[k] = id; px[id] = x; py[id] = y; pz[id] = z; at.push(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]); tone.push(c ? c[i * 3] : 1, c ? c[i * 3 + 1] : 1, c ? c[i * 3 + 2] : 1); } of[i] = id;
    }
    for (let t = 0; t < ix.length; t += 3) { const a = of[ix[t]], b = of[ix[t + 1]], d = of[ix[t + 2]]; if (a === b || b === d || d === a) continue; edge(a, b, d); edge(b, d, a); edge(d, a, b); }
  }
  const out: [number, number, number][] = []; for (let e = 0; e < edges; e++) if (ew[e] >= 0) out.push([ea[e], eb[e], ew[e]]);
  return { at, tone, out };
}

export function sealLand({ parts, land, edgeDist, ceil }: SealInput): THREE.BufferGeometry[] {
  const { at, tone, out } = rims(parts), over = (i: number) => at[i * 3 + 1] - land(at[i * 3], at[i * 3 + 2]), high = new Map<number, number>(), H = (i: number) => { let v = high.get(i); if (v === undefined) high.set(i, v = over(i)); return v; };
  const open = out.filter(([a, b]) => { if (H(a) > LOW || H(b) > LOW) return true; const x = (at[a * 3] + at[b * 3]) / 2, z = (at[a * 3 + 2] + at[b * 3 + 2]) / 2; return (at[a * 3 + 1] + at[b * 3 + 1]) / 2 - land(x, z) > LOW; });
  if (!open.length) return [];
  // which way is out: away from the triangles the point belongs to, level
  const dir = new Map<number, [number, number]>();
  for (const [a, b, w] of open) {
    const ex = at[b * 3] - at[a * 3], ez = at[b * 3 + 2] - at[a * 3 + 2], l = Math.hypot(ex, ez), mx = (at[a * 3] + at[b * 3]) / 2 - at[w * 3], mz = (at[a * 3 + 2] + at[b * 3 + 2]) / 2 - at[w * 3 + 2]; let nx = mx, nz = mz;
    if (l > 0.02) { nx = -ez / l; nz = ex / l; if (nx * mx + nz * mz < 0) { nx = -nx; nz = -nz; } } else { const q = Math.hypot(mx, mz) || 1; nx = mx / q; nz = mz / q; }
    for (const v of [a, b]) { const d = dir.get(v); if (d) { d[0] += nx; d[1] += nz; } else dir.set(v, [nx, nz]); }
  }
  // one column of points under every point of the edge
  const cols = new Map<number, Float32Array>();
  const column = (v: number) => {
    let c = cols.get(v); if (c) return c; const x = at[v * 3], y = at[v * 3 + 1], z = at[v * 3 + 2], [dx0, dz0] = dir.get(v)!, l = Math.hypot(dx0, dz0) || 1, dx = dx0 / l, dz = dz0 / l, drop = Math.max(0, H(v)), rows = Math.max(2, Math.min(9, 2 + Math.ceil(drop / 6.5))); c = new Float32Array(rows * 3);
    let lean = Math.min(drop * 0.34, 12); while (lean > 0.4 && edgeDist(x + dx * lean, z + dz * lean) < 1.4) lean *= 0.55; if (lean <= 0.4) lean = 0; const foot = Math.min(land(x + dx * lean, z + dz * lean), ceil ? ceil(x + dx * lean, z + dz * lean) : 1e9) - DEEP, bottom = Math.min(y - 0.05, foot);
    for (let r = 0; r < rows; r++) {
      const t = r / (rows - 1), yy = y + (bottom - y) * t, rough = r && r < rows - 1 ? Math.min(1, drop / 9) : 0, bed = valueNoise((x + z) / 5.3, yy / 2.3), joint = valueNoise((x - z) / 3.7 + 40, yy / 7.1), u = lean * (0.3 * t + 0.7 * t * t) + rough * ((bed - 0.4) * 1.5 + (joint - 0.5) * 1.3), safe = lean > 0 || rough === 0 ? u : Math.min(0, u);
      c[r * 3] = x + dx * safe; c[r * 3 + 1] = yy; c[r * 3 + 2] = z + dz * safe;
    }
    cols.set(v, c); return c;
  };
  // between two columns the points are sewn together one by one: a column with nine points beside one with two leaves no crack
  interface Cell { pos: number[]; uv: number[]; col: number[]; spl: number[]; idx: number[]; at: Map<number, number> }
  const cells = new Map<string, Cell>();
  for (const [a, b] of open) {
    const ca = column(a), cb = column(b), na = ca.length / 3, nb = cb.length / 3, k = `${Math.round(at[a * 3] / 300)},${Math.round(at[a * 3 + 2] / 300)}`; let m = cells.get(k); if (!m) cells.set(k, m = { pos: [], uv: [], col: [], spl: [], idx: [], at: new Map() });
    const cell = m, base = (v: number, c: Float32Array) => {
      let e = cell.at.get(v); if (e !== undefined) return e; e = cell.pos.length / 3; cell.at.set(v, e); const n = c.length / 3;
      for (let r = 0; r < n; r++) { const x = c[r * 3], y = c[r * 3 + 1], z = c[r * 3 + 2], t = r / (n - 1), dark = r ? (0.97 - 0.17 * t) * (0.9 + 0.2 * valueNoise(Math.floor(y / 3.1) * 7.3, (x + z) / 40)) : 1; cell.pos.push(x, y, z); cell.uv.push(x / 30, z / 30); cell.col.push(tone[v * 3] * dark, tone[v * 3 + 1] * dark, tone[v * 3 + 2] * dark); cell.spl.push(0.1 + 0.6 * t * t, 0, 0, 0); }
      return e;
    }, ea = base(a, ca), eb = base(b, cb), [ox, oz] = dir.get(a)!, [px, pz] = dir.get(b)!;
    const tri = (i: number, j: number, h: number) => {
      const P = cell.pos, ux = P[j * 3] - P[i * 3], uy = P[j * 3 + 1] - P[i * 3 + 1], uz = P[j * 3 + 2] - P[i * 3 + 2], vx = P[h * 3] - P[i * 3], vy = P[h * 3 + 1] - P[i * 3 + 1], vz = P[h * 3 + 2] - P[i * 3 + 2];
      if ((uy * vz - uz * vy) * (ox + px) + (ux * vy - uy * vx) * (oz + pz) >= 0) cell.idx.push(i, j, h); else cell.idx.push(i, h, j);
    };
    for (let i = 0, j = 0; i < na - 1 || j < nb - 1;) { if (j === nb - 1 || (i < na - 1 && (i + 1) / (na - 1) <= (j + 1) / (nb - 1))) { tri(ea + i, eb + j, ea + i + 1); i++; } else { tri(ea + i, eb + j, eb + j + 1); j++; } }
  }
  return [...cells.values()].map(m => {
    const n = m.pos.length / 3, nor = new Float32Array(n * 3), P = m.pos;
    for (let t = 0; t < m.idx.length; t += 3) {
      const [i, j, h] = [m.idx[t], m.idx[t + 1], m.idx[t + 2]], ux = P[j * 3] - P[i * 3], uy = P[j * 3 + 1] - P[i * 3 + 1], uz = P[j * 3 + 2] - P[i * 3 + 2], vx = P[h * 3] - P[i * 3], vy = P[h * 3 + 1] - P[i * 3 + 1], vz = P[h * 3 + 2] - P[i * 3 + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      for (const v of [i, j, h]) { nor[v * 3] += nx; nor[v * 3 + 1] += ny; nor[v * 3 + 2] += nz; }
    }
    for (let v = 0; v < n; v++) { const l = Math.hypot(nor[v * 3], nor[v * 3 + 1], nor[v * 3 + 2]) || 1; for (let c = 0; c < 3; c++) nor[v * 3 + c] /= l; m.spl[v * 4 + 3] = Math.min(1, 1.12 - Math.max(0, nor[v * 3 + 1])); }
    const g = new THREE.BufferGeometry(); for (const [name, list, size] of [['position', m.pos, 3], ['normal', nor, 3], ['uv', m.uv, 2], ['color', m.col, 3], ['aSplat', m.spl, 4]] as const) g.setAttribute(name, new THREE.BufferAttribute(Float32Array.from(list), size)); g.setIndex(m.idx); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  });
}
