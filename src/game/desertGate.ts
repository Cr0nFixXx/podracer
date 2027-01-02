// ===== Lock gates of the desert (step 2KZB, 2026-12-28) =====
// Three shutters come down in turn across the road. They were boxes with a picture of tiles on them: seen from a pod at speed that reads as a fault
// of the picture, lying across the course. Here each course closes its road with a machine of its own, modelled down to ribs, bolts and winches.
// Boonta-Kessel: armour of the freighter between iron ribs, on two leaning trestles. Mos-Espa-Arena: slats of bronze in frames, between towers of
// rammed earth. Dünenpass: upright storm blades between piers of stacked rock. All shapes are our own. Look only: where the shutters are and when
// they fall is the business of `gateDrop`, and nothing here is wider or lower than the old gate was.
import * as THREE from 'three/webgpu';
import { Body, BRONZE, CLAY, CLAY2, deckStyle, HULL, IRON, m, STEEL } from './desertBridges';
import { valueNoise } from './landRim';
import type { TrackData } from './trackBuilder';

const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), h1 = (a: number, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }, PI = Math.PI;
const DARK = m(0x24211e, 0.78, 1), ROCK = m(0x8f6a50, 0.95, 2), ROCK2 = m(0x7a5642, 0.95, 2), OCHRE = m(0xb98a3c, 0.6, 0), ROPE = m(0x5a4632, 0.92, 3);
export const gateStyle = (td: TrackData) => deckStyle(td);
type Style = NonNullable<ReturnType<typeof deckStyle>>;

/** a box with broken edges: middle, size */
export const box = (b: Body, x: number, y: number, z: number, w: number, h: number, d: number, mat: Parameters<Body['bar']>[3], sky = 0.8) => b.bar([v3(x, y - h / 2, z), v3(x, y + h / 2, z)], w, d, mat, v3(1, 0, 0), sky);
/** heads of bolts along a line, on the side `z` looks to */
export const bolts = (b: Body, x0: number, y0: number, x1: number, y1: number, z: number, gap: number, r = 0.075) => { const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / gap)), s = Math.sign(z); for (let i = 0; i <= n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t; b.rod(v3(x, y, z - s * 0.03), v3(x, y, z + s * 0.07), r, r * 0.8, STEEL, 6, 0.9); } };
/** a plate that has been bent and patched, its outside towards `s` */
const plate = (b: Body, x0: number, x1: number, y0: number, y1: number, z: number, s: number, mat: Parameters<Body['sheet']>[1], seed: number, fine: number) => {
  const C = 5 * fine + 1, R = 5 * fine + 1, tone = 0.82 + 0.3 * h1(seed, 3), rows = Array.from({ length: R }, (_, i) => Array.from({ length: C }, (_, j) => { const u = j / (C - 1), w = i / (R - 1), rim = Math.min(u, 1 - u, w, 1 - w), dent = 0.1 * (valueNoise(u * 3.1 + seed, w * 2.7 + seed) - 0.5) * Math.min(1, rim * 5); return v3(x0 + (x1 - x0) * u, y0 + (y1 - y0) * w, z + s * (Math.min(1, rim * 14) * 0.06 + dent)); }));
  if ((x1 - x0) * s < 0) rows.forEach(r => r.reverse()); b.sheet(rows.map(r => r.slice()), mat, { edge: (j, i) => (j === 0 || i === 0 || j === C - 1 || i === R - 1 ? 0.95 : 0.12), sky: () => 0.85, shade: (i, j) => tone * (0.94 + 0.12 * valueNoise(j * 0.8 + seed, i * 0.8)) });
  bolts(b, x0 + 0.16, y0 + 0.16, x1 - 0.16, y0 + 0.16, z + s * 0.07, 0.62); bolts(b, x0 + 0.16, y1 - 0.16, x1 - 0.16, y1 - 0.16, z + s * 0.07, 0.62);
};
/** a drum with rope round it, lying across the road */
export const winch = (b: Body, x: number, y: number, z: number, w: number, r: number, n: number) => { const ring = (px: number, q: number) => Array.from({ length: n }, (_, k) => v3(px, y + Math.cos(k / n * 2 * PI) * q, z + Math.sin(k / n * 2 * PI) * q)); const prof: V3[][] = [ring(x - w / 2, r * 0.2), ring(x - w / 2, r * 1.5), ring(x - w / 2 + 0.16, r * 1.5), ring(x - w / 2 + 0.18, r)]; b.sheet(prof, IRON, { closed: true, edge: () => 0.6 }); const turns = Math.round((w - 0.4) / 0.2); b.sheet(Array.from({ length: turns * 2 + 1 }, (_, i) => ring(x - w / 2 + 0.2 + i * (w - 0.4) / (turns * 2), r * (i % 2 ? 1.08 : 0.98))), ROPE, { closed: true, edge: () => 0.2 }); b.sheet([ring(x + w / 2 - 0.18, r), ring(x + w / 2 - 0.16, r * 1.5), ring(x + w / 2, r * 1.5), ring(x + w / 2, r * 0.2)], IRON, { closed: true, edge: () => 0.6 }); };
type V3 = THREE.Vector3;

/** One shutter: its lower edge at y = 0, it hangs from two racks that run up into the head of the gate. */
export function desertLeaf(style: Style, o: { w: number; h: number; seed: number; geometry: number }): THREE.BufferGeometry {
  const b = new Body(), { w, h, seed } = o, fine = o.geometry >= 2 ? 2 : 1, X = w / 2, y0 = 1.25, T = 0.42;
  // the shoe: a wedge that beds into the sand, striped as a warning
  const n = Math.max(6, Math.round(w / 1.15)); for (let i = 0; i < n; i++) { const a = -X + i * w / n, c = a + w / n, mat = i % 2 ? OCHRE : DARK, sect = (x: number) => [v3(x, 0, -0.14), v3(x, 0, 0.14), v3(x, 0.55, 0.62), v3(x, 1.12, 0.66), v3(x, 1.2, 0.5), v3(x, 1.2, -0.5), v3(x, 1.12, -0.66), v3(x, 0.55, -0.62)]; b.sheet([sect(a + 0.015).map(p => p.lerp(v3(a, 0.6, 0), 0.9)), sect(a + 0.015), sect(c - 0.015), sect(c - 0.015).map(p => p.lerp(v3(c, 0.6, 0), 0.9))], mat, { closed: true, edge: () => 0.5, sky: () => 0.8 }); }
  for (const e of [-1, 1]) { box(b, e * (X - 0.3), (y0 + h) / 2, 0, 0.6, h - y0, 1.2, IRON); for (const s of [-1, 1]) bolts(b, e * (X - 0.3), y0 + 0.4, e * (X - 0.3), h - 0.4, s * 0.62, 0.7, 0.09); }
  box(b, 0, h - 0.3, 0, w, 0.62, 1.24, IRON); box(b, 0, y0 + 0.16, 0, w, 0.36, 1.1, IRON);
  const L = -X + 0.6, W = w - 1.2;
  if (style === 'hull') {
    const cols = Math.max(4, Math.round(W / 2.7)), rowsN = 3; for (let i = 0; i <= cols; i++) if (i && i < cols) for (const s of [-1, 1]) { const x = L + W * i / cols; box(b, x, (y0 + h) / 2, s * 0.44, 0.24, h - y0 - 0.5, 0.36, IRON); box(b, x, (y0 + h) / 2, s * 0.64, 0.46, h - y0 - 0.5, 0.07, STEEL); bolts(b, x - 0.16, y0 + 0.5, x - 0.16, h - 0.8, s * 0.69, 0.8, 0.055); }
    for (let j = 1; j < rowsN; j++) for (const s of [-1, 1]) box(b, 0, y0 + (h - y0) * j / rowsN, s * 0.5, W, 0.34, 0.2, IRON);
    for (let i = 0; i < cols; i++) for (let j = 0; j < rowsN; j++) for (const s of [-1, 1]) { const id = i * 7 + j * 31 + seed + (s > 0 ? 3 : 0), a = L + W * i / cols + 0.2, c = L + W * (i + 1) / cols - 0.2, p = y0 + (h - y0 - 0.5) * j / rowsN + 0.32, q = y0 + (h - y0 - 0.5) * (j + 1) / rowsN - 0.12; plate(b, a, c, p, q, s * T * 0.82, s, HULL[[0, 0, 1, 1, 2, 4, 3][Math.floor(h1(id, 5) * 7)]], id, fine); if (h1(id, 8) > 0.72) plate(b, a + 0.5, a + 0.5 + (c - a) * 0.5, p + 0.4, p + 1.5, s * (T * 0.82 + 0.12), s, HULL[Math.floor(h1(id, 9) * 5)], id + 50, fine); }
  } else if (style === 'clay') {
    // slats of bronze, each tilted a little, held by three frames; a disc with the mark of the gate keepers in the middle
    const nS = Math.round((h - y0 - 0.9) / 0.52); for (let j = 0; j < nS; j++) { const y = y0 + 0.62 + j * 0.52, t = 0.9 + 0.2 * h1(j, seed); for (const s of [-1, 1]) { const C = 6 * fine + 1, sect = (k: number) => { const x = L + W * k / (C - 1), sag = 0.03 * (h1(j * 3 + k, seed) - 0.5); return [v3(x, y - 0.24 + sag, s * 0.5), v3(x, y - 0.2 + sag, s * 0.58), v3(x, y + 0.2 + sag, s * 0.36), v3(x, y + 0.24 + sag, s * 0.3), v3(x, y + 0.1 + sag, s * 0.24)]; }; b.sheet(Array.from({ length: C }, (_, k) => sect(k)), j % 5 === 2 ? m(0x6f7a5e, 0.55, 1) : BRONZE, { closed: true, edge: q => (q === 1 || q === 3 ? 0.9 : 0.2), sky: () => 0.75, shade: () => t }); } }
    for (const f of [0.25, 0.5, 0.75]) for (const s of [-1, 1]) { box(b, -X + w * f, (y0 + h) / 2, s * 0.6, 0.42, h - y0 - 0.4, 0.16, IRON); bolts(b, -X + w * f, y0 + 0.6, -X + w * f, h - 0.7, s * 0.68, 0.9, 0.08); }
    for (const s of [-1, 1]) { const ring = (r: number, z: number) => Array.from({ length: 28 }, (_, k) => v3(Math.cos(k / 28 * 2 * PI) * r, (y0 + h) / 2 + Math.sin(k / 28 * 2 * PI) * r, s * z)); b.sheet([ring(0.05, 0.84), ring(0.62, 0.84), ring(0.7, 0.92), ring(0.95, 0.92), ring(1.02, 0.84), ring(1.55, 0.8), ring(1.62, 0.88), ring(1.86, 0.88), ring(1.94, 0.6)], BRONZE, { closed: true, edge: (_, i) => (i === 3 || i === 7 ? 0.95 : 0.3), sky: () => 0.9 }); for (let k = 0; k < 12; k++) { const a = k / 12 * 2 * PI; b.bar([v3(Math.cos(a) * 1.05, (y0 + h) / 2 + Math.sin(a) * 1.05, s * 0.88), v3(Math.cos(a) * 1.5, (y0 + h) / 2 + Math.sin(a) * 1.5, s * 0.86)], 0.12, 0.08, DARK); } }
  } else {
    // upright blades that turn their edge into the wind, no two of the same length worn off
    const nB = Math.round(W / 0.62); for (let i = 0; i < nB; i++) { const x = L + W * (i + 0.5) / nB, a = 0.5 + 0.12 * (h1(i, seed) - 0.5), t = 0.84 + 0.28 * h1(i, seed + 4), c = Math.cos(a), q = Math.sin(a), sect = (y: number) => ([[-0.36, 0], [-0.1, 0.075], [0.24, 0.07], [0.38, 0], [0.24, -0.07], [-0.1, -0.075]] as const).map(([p, r]) => v3(x + p * q + r * c, y, p * c * 1.15 - r * q)); const R = 5 * fine; b.sheet(Array.from({ length: R + 1 }, (_, k) => sect(y0 + 0.2 + (h - y0 - 0.6) * k / R)), i % 7 === 3 ? HULL[2] : i % 5 === 1 ? BRONZE : STEEL, { closed: true, edge: k => (k === 0 || k === 3 ? 0.95 : 0.15), sky: () => 0.75, shade: k => t * (0.95 + 0.1 * h1(k, i)) }); }
    for (let j = 1; j < 4; j++) for (const s of [-1, 1]) { const y = y0 + (h - y0) * j / 4; box(b, 0, y, s * 0.6, W, 0.3, 0.16, IRON); bolts(b, L + 0.4, y, L + W - 0.4, y, s * 0.68, 0.95, 0.07); }
  }
  for (const e of [-0.32, 0.32]) { box(b, e * w, h + 4.2, 0, 0.42, 8.4, 0.34, STEEL); for (let y = h + 0.3; y < h + 8.2; y += 0.42) box(b, e * w, y, 0.24, 0.34, 0.16, 0.16, IRON); }
  return b.kit();
}

/** Towers, head and winches. `x` to the left of the road, `y` over its middle; `ground` is where the towers stand, left and right. */
export function desertGate(style: Style, o: { span: number; bays: number[]; ground: [number, number]; low: number; top: number; seed: number; geometry: number }): THREE.BufferGeometry {
  const b = new Body(), fine = o.geometry >= 2, { span, low, top, seed } = o, SX = span + 0.2;
  for (const s of [1, -1]) {
    const foot = o.ground[s > 0 ? 0 : 1] - 1.6, H = top - foot, x = s * SX;
    if (style === 'hull') {
      // a trestle: two pairs of legs lean against each other, plates of armour over the lower half
      for (const z of [-1, 1]) for (const e of [0, 1]) { const a = v3(x + s * (e ? 5.6 : 0), foot, z * 3.4), c = v3(x + s * (e ? 1.4 : 0), top - 0.4, z * 1.7), K = 8; b.bar(Array.from({ length: K + 1 }, (_, k) => a.clone().lerp(c, k / K)), 0.86, 0.86, IRON, v3(1, 0, 0), 0.75); for (let k = 0; k < K; k++) { const p = a.clone().lerp(c, (k + 0.5) / K); b.rod(p.clone().add(v3(0, 0, z * 0.4)), p.clone().add(v3(0, 0, z * 0.52)), 0.13, 0.1, STEEL, 6); } }
      const lev = Math.max(4, Math.round(H / 4.6)); for (let k = 0; k <= lev; k++) { const t = k / lev, y = foot + (H - 0.8) * t, wO = 5.6 + (1.4 - 5.6) * t, zz = 3.4 - 1.7 * t; for (const z of [-1, 1]) b.bar([v3(x, y, z * zz), v3(x + s * wO, y, z * zz)], 0.34, 0.42, STEEL); for (const q of [0, wO]) b.bar([v3(x + s * q, y, -zz), v3(x + s * q, y, zz)], 0.34, 0.42, STEEL); if (k < lev) { const t2 = (k + 1) / lev, y2 = foot + (H - 0.8) * t2, w2 = 5.6 + (1.4 - 5.6) * t2, z2 = 3.4 - 1.7 * t2; for (const z of [-1, 1]) b.rod(v3(x + (k % 2 ? 0 : s * wO), y, z * zz), v3(x + (k % 2 ? s * w2 : 0), y2, z * z2), 0.13, 0.13, STEEL, 7); if (h1(k, seed + s) < 0.78) for (const z of [-1, 1]) plate(b, x + s * 0.3, x + s * (wO * 0.94), y + 0.3, y2 - 0.35, z * (zz + 0.34), z, HULL[Math.floor(h1(k * 3 + z, seed) * 5)], k * 13 + seed + z, fine ? 2 : 1); } }
    } else if (style === 'clay') {
      // rammed earth in lifts, drawn in towards the top, beams of the scaffold left in it, bands of rope
      const lifts = Math.max(6, Math.round(H / 1.5)), C = fine ? 32 : 18, soft = (v: number) => Math.sign(v) * Math.abs(v) ** 0.5, rows: V3[][] = []; for (let k = 0; k <= lifts * 2; k++) { const t = k / (lifts * 2), y = foot + H * t, wx = 3.4 - 1.35 * t + 0.4 * Math.exp(-t * 14), wz = 4 - 1.5 * t + 0.5 * Math.exp(-t * 14), bulge = k % 2 ? 0.07 : -0.04; rows.push(Array.from({ length: C }, (_, j) => { const a = j / C * 2 * PI, u = soft(Math.cos(a)) * (wx + bulge + 0.12 * (valueNoise(j * 0.7, k * 0.5 + seed) - 0.5)), w = soft(Math.sin(a)) * (wz + bulge + 0.12 * (valueNoise(j * 0.7 + 9, k * 0.5 + seed) - 0.5)); return v3(x + s * 2.3 + u, y, w); })); } rows.push(rows[rows.length - 1].map(p => p.clone().lerp(v3(x + s * 2.3, top + 0.2, 0), 0.9)));
      b.sheet(rows, CLAY, { closed: true, edge: (_, i) => (i % 2 ? 0.35 : 0.05), sky: () => 0.8, shade: i => [0.96, 0.86, 1.02, 0.9][Math.floor(i / 2) % 4] }); for (let y = foot + 4, n = 0; y < top - 2; y += 3.1, n++) for (const z of [-1, 1]) for (const u of [-0.9, 0.9]) { const t = (y - foot) / H, wz = 4 - 1.5 * t; b.rod(v3(x + s * 2.3 + u + (n % 2 ? 0.4 : -0.3), y, z * (wz - 0.6)), v3(x + s * 2.3 + u + (n % 2 ? 0.4 : -0.3), y + 0.06, z * (wz + 0.9 + 0.5 * h1(n, u))), 0.17, 0.14, m(0x683f2a, 0.8, 2), 7); }
      box(b, x + s * 2.3, top + 0.35, 0, 5, 0.7, 5.6, CLAY2);
    } else {
      // blocks set on each other without mortar, the largest below
      let y = foot, k = 0; while (y < top - 0.6) { const t = (y - foot) / H, hh = Math.min(top - y, 1.5 + 1.1 * h1(k, seed + s) * (1 - t * 0.5)), wx = (3.5 - 1.3 * t) * (0.94 + 0.12 * h1(k, 3)), wz = (4.2 - 1.6 * t) * (0.94 + 0.12 * h1(k, 5)), cx = x + s * 2.4 + 0.3 * (h1(k, 7) - 0.5), C = fine ? 26 : 14, turn = 0.1 * (h1(k, 9) - 0.5), row = (q: number, f: number) => Array.from({ length: C }, (_, j) => { const a = j / C * 2 * PI + turn, soft = (v: number) => Math.sign(v) * Math.abs(v) ** 0.34, u = soft(Math.cos(a)) * wx * f, w = soft(Math.sin(a)) * wz * f, r = 0.22 * (valueNoise(j * 0.9 + k * 5, q * 1.7) - 0.5); return v3(cx + u * (1 + r * 0.25), q, w * (1 + r * 0.25)); }); b.sheet([row(y + 0.02, 0.2), row(y + 0.02, 0.95), row(y + 0.16, 1), row(y + hh * 0.5, 1.012), row(y + hh - 0.16, 0.995), row(y + hh - 0.02, 0.94), row(y + hh - 0.02, 0.2)], k % 3 ? ROCK : ROCK2, { closed: true, edge: (_, i) => (i === 2 || i === 4 ? 0.7 : 0.15), sky: () => 0.78, shade: (i, j) => 0.86 + 0.24 * valueNoise(j * 0.8 + k, i + k * 3) }); y += hh; k++; }
      for (const z of [-1, 1]) b.bar([v3(x + s * 0.4, foot, z * 2.9), v3(x + s * 1.2, top, z * 2.2)], 0.4, 0.5, IRON);
    }
  }
  // the head: a lattice girder that carries the drums, open enough to see the sky through it
  const y1 = low + 0.5, y2 = top - 0.7, half = span + 1.4, N = Math.round(half * 2 / 3.1), mat = style === 'clay' ? BRONZE : IRON; for (const z of [-1.75, 1.75]) { for (const y of [y1, y2]) b.bar(Array.from({ length: 9 }, (_, k) => v3(-half + k * half / 4, y, z)), 0.62, 0.7, mat, undefined, 0.8); for (let i = 0; i <= N; i++) { const x = -half + i * 2 * half / N; b.bar([v3(x, y1, z), v3(x, y2, z)], 0.3, 0.3, STEEL); if (i < N) { const c = -half + (i + 1) * 2 * half / N; b.rod(v3(x, i % 2 ? y2 : y1, z), v3(c, i % 2 ? y1 : y2, z), 0.13, 0.13, STEEL, 7); } } }
  for (let i = 0; i <= N; i += 2) { const x = -half + i * 2 * half / N; for (const y of [y1, y2]) b.bar([v3(x, y, -1.75), v3(x, y, 1.75)], 0.3, 0.36, STEEL); }
  const third = (2 * (o.bays.length ? Math.abs(o.bays[0] - o.bays[1]) : span)) / 2; for (let k = -1; k <= 1; k++) for (const e of [-0.32, 0.32]) winch(b, k * third + e * third, (y1 + y2) / 2, 0, 1.7, 0.72, fine ? 20 : 12);
  // a gangway with a rail along the back, posts between the bays
  b.bar([v3(-half, y2 + 0.5, 2.6), v3(half, y2 + 0.5, 2.6)], 1.3, 0.14, STEEL); for (let i = 0; i <= N; i++) { const x = -half + i * 2 * half / N; b.rod(v3(x, y2 + 0.5, 3.2), v3(x, y2 + 1.7, 3.2), 0.05, 0.05, IRON, 5); } for (const y of [1.1, 1.7]) b.bar([v3(-half, y2 + y, 3.2), v3(half, y2 + y, 3.2)], 0.07, 0.07, STEEL);
  for (const x of o.bays) for (const z of [-1, 1]) { b.bar([v3(x, low - 5.4, z * 0.95), v3(x, y1, z * 1.3)], 0.62, 0.34, IRON); bolts(b, x, low - 5, x, y1 - 0.4, z * 1.2, 0.8, 0.08); }
  return b.kit();
}

/** The post a swinging barrier turns on. */
export function desertPost(style: Style, o: { ground: number; top: number; seed: number; geometry: number }): THREE.BufferGeometry {
  const b = new Body(), fine = o.geometry >= 2, C = fine ? 26 : 14, foot = o.ground - 1.4, H = o.top - foot, n = Math.max(6, Math.round(H / (style === 'rock' ? 1.15 : 0.62))), ring = (y: number, r: number, q: number) => Array.from({ length: C }, (_, k) => { const a = k / C * 2 * PI, e = style === 'rock' ? Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.5 : Math.cos(a), f = style === 'rock' ? Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.5 : Math.sin(a), w = r * (1 + 0.06 * (valueNoise(k * 0.8 + o.seed, q * 0.9) - 0.5)); return v3(e * w, y, f * w * 1.12); });
  for (let k = 0; k < n; k++) { const y = foot + H * k / n, h = H / n, r = 1.26 - 0.26 * (k / n), mat = style === 'hull' ? (k % 5 === 2 ? HULL[2] : k % 5 === 4 ? HULL[4] : HULL[k % 2]) : style === 'clay' ? (k % 4 === 1 ? CLAY2 : CLAY) : k % 3 ? ROCK : ROCK2; b.sheet([ring(y, r * 0.95, k), ring(y + 0.05, r, k), ring(y + h * 0.5, r * 1.012, k), ring(y + h - 0.05, r, k), ring(y + h, r * 0.95, k)], mat, { closed: true, edge: (_, i) => (i === 1 || i === 3 ? 0.6 : 0.1), sky: () => 0.8, shade: () => 0.86 + 0.24 * h1(k, o.seed) }); }
  const hoop = (y: number, r: number, h: number, mat: Parameters<Body['sheet']>[1]) => b.sheet([ring(y, r * 0.9, 0), ring(y, r, 0), ring(y + h, r, 0), ring(y + h, r * 0.9, 0)], mat, { closed: true, edge: () => 0.7 }); for (const t of [0.35, 0.62, 0.86]) hoop(foot + H * t, 1.36 - 0.24 * t, 0.26, style === 'clay' ? BRONZE : IRON); hoop(o.top - 0.1, 1.24, 0.34, IRON); b.sheet([ring(o.top + 0.24, 1.2, 0), ring(o.top + 0.5, 0.9, 0), ring(o.top + 0.62, 0.3, 0), ring(o.top + 0.62, 0.02, 0)], IRON, { closed: true });
  for (const z of [-1, 1]) for (let y = foot + 2; y < o.top - 1; y += 1.1) b.rod(v3(0.4 * z, y, 1.2 * z), v3(0.4 * z, y, 1.42 * z), 0.12, 0.1, STEEL, 6);
  return b.kit();
}

/** The swinging barrier itself: a lattice arm with armour in its panels, a counterweight behind the post. It turns about the origin and reaches to `len` along `dir`. */
export function desertBoom(style: Style, o: { len: number; dir: number; seed: number; geometry: number }): THREE.BufferGeometry {
  const b = new Body(), fine = o.geometry >= 2 ? 2 : 1, d = o.dir > 0 ? 1 : -1, a = 1.1, e = o.len + 1.1, n = Math.max(4, Math.round((e - a) / 2.3)), at = (i: number) => a + (e - a) * i / n, low = -1.05, high = (x: number) => 1.75 - 0.75 * Math.max(0, (x - a) / (e - a)) ** 1.5, frame = style === 'clay' ? BRONZE : IRON;
  for (const z of [-0.5, 0.5]) { b.bar([v3(-3.2 * d, low, z), v3(a * d, low, z), v3(e * d, low, z)], 0.3, 0.34, frame); b.bar([v3(-3.2 * d, 0.9, z), ...Array.from({ length: n + 1 }, (_, i) => v3(at(i) * d, high(at(i)), z))], 0.3, 0.32, frame); for (let i = 0; i <= n; i++) b.bar([v3(at(i) * d, low, z), v3(at(i) * d, high(at(i)), z)], 0.22, 0.24, STEEL); for (let i = 0; i < n; i++) b.rod(v3(at(i) * d, i % 2 ? high(at(i)) : low, z * 0.55), v3(at(i + 1) * d, i % 2 ? low : high(at(i + 1)), z * 0.55), 0.09, 0.09, STEEL, 6); bolts(b, a * d, low, e * d, low, z * 1.3, 1.15, 0.08); }
  for (let i = 0; i <= n; i++) for (const y of [low, high(at(i))]) b.bar([v3(at(i) * d, y, -0.5), v3(at(i) * d, y, 0.5)], 0.2, 0.22, STEEL);
  const tint = style === 'clay' ? [BRONZE, m(0x6f7a5e, 0.55, 1), BRONZE, CLAY2] : style === 'rock' ? [STEEL, HULL[2], STEEL, BRONZE] : HULL; for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const id = i * 5 + s + o.seed; if (h1(id, 7) < 0.16) continue; const x0 = Math.min(at(i), at(i + 1)) + 0.16, x1 = Math.max(at(i), at(i + 1)) - 0.16; plate(b, d > 0 ? x0 : -x1, d > 0 ? x1 : -x0, low + 0.24, high(at(i + 1)) - 0.22, s * 0.56, s, tint[Math.floor(h1(id, 9) * tint.length)], id, fine); }
  const k = Math.max(6, Math.round((e - a) / 1.1)); for (let i = 0; i < k; i++) { const x = a + (i + 0.5) * (e - a) / k; box(b, x * d, low - 0.32, 0, (e - a) / k - 0.02, 0.36, 1.3, i % 2 ? OCHRE : DARK); }
  box(b, -2.7 * d, 0.1, 0, 1.7, 2.2, 1.9, style === 'rock' ? ROCK : style === 'clay' ? CLAY2 : HULL[1]); for (const z of [-1, 1]) bolts(b, -3.4 * d, 0.9, -2 * d, 0.9, z * 0.96, 0.7, 0.09); box(b, (e + 0.2) * d, 0.2, 0, 0.5, 2.1, 1.35, m(0x2a2522, 0.9, 3)); const drum = (y: number, r: number) => Array.from({ length: 20 }, (_, q) => v3(Math.cos(q / 20 * 2 * PI) * r, y, Math.sin(q / 20 * 2 * PI) * r)); b.sheet([drum(-1.5, 0.3), drum(-1.5, 1.5), drum(-1.2, 1.55), drum(1.9, 1.5), drum(2.05, 1.3), drum(2.05, 0.2)], IRON, { closed: true, edge: (_, i) => (i === 1 || i === 3 ? 0.7 : 0.15) });
  return b.kit();
}
