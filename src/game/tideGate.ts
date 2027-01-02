// ===== Tide locks of the ocean world (step 2PG, 2027-01-02) =====
// Both courses closed their road with the shutters of every other world: flat boards with coloured stripes. Now each has a lock of its own, all shapes are ours.
// Küstenlauf: shutters cast of shell lime, ribbed like a scallop, hung between two towers that wind up like the house of a snail. Hufeisenriff: a lattice of
// coral trained over plates of reef, between trunks that were left to grow. Look only: where the shutters are and when they fall is the business of
// `gateDrop`, and nothing here is wider or lower than the old gate was.
import * as THREE from 'three/webgpu';
import { onReef, onTide } from './courses/aquilaris';
import { Body, IRON, m, STEEL, type Mat } from './desertBridges';
import { bolts, box, winch } from './desertGate';
import { CORAL, COPPER, GLOW, grown, LIME, LIME2, PATINA, REEF, REEF2 } from './tideBridges';
import type { TrackData } from './trackBuilder';

const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), h1 = (a: number, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }, PI = Math.PI;
const SIGNAL = m(0xbe6233, 0.62, 0), DEEP = m(0x24424a, 0.6, 0), PALE = m(0xe2d9cc, 0.5, 0);
type V3 = THREE.Vector3;
export type TideGate = 'lime' | 'coral';
export const tideGateStyle = (td: TrackData): TideGate | null => (onTide(td) ? (onReef(td) ? 'coral' : 'lime') : null);
const soft = (v: number, p: number) => Math.sign(v) * Math.abs(v) ** p;
/** a disc with raised rings on one side of a shutter */
const boss = (b: Body, y: number, z: number, r: number, mats: [Mat, Mat], n: number) => { const ring = (q: number, d: number) => Array.from({ length: n }, (_, k) => v3(Math.cos(k / n * 2 * PI) * q * r, y + Math.sin(k / n * 2 * PI) * q * r, z + Math.sign(z) * d)); b.sheet([ring(0.03, 0.2), ring(0.3, 0.2), ring(0.36, 0.3), ring(0.52, 0.3), ring(0.58, 0.16), ring(0.84, 0.1), ring(0.9, 0.2), ring(1, 0.18), ring(1.04, -0.1)], mats[0], { closed: true, edge: (_, i) => (i === 3 || i === 7 ? 0.95 : 0.3), sky: () => 0.9 }); for (let k = 0; k < 9; k++) { const a = k / 9 * 2 * PI; b.bar([v3(Math.cos(a) * r * 0.58, y + Math.sin(a) * r * 0.58, z + Math.sign(z) * 0.18), v3(Math.cos(a + 0.5) * r * 0.86, y + Math.sin(a + 0.5) * r * 0.86, z + Math.sign(z) * 0.14)], 0.14, 0.1, mats[1]); } };

/** One shutter: its lower edge at y = 0, it hangs from two racks that run up into the head of the gate. */
export function tideLeaf(style: TideGate, o: { w: number; h: number; seed: number; geometry: number }): THREE.BufferGeometry {
  const b = new Body(), { w, h, seed } = o, fine = o.geometry >= 2, X = w / 2, y0 = 1.25, L = -X + 0.55, W = w - 1.1, lime = style === 'lime', rim = lime ? COPPER : REEF2;
  // the lip that meets the road: striped, so that one reads from afar where the shutter ends
  const n = Math.max(6, Math.round(w / 1.3)); for (let i = 0; i < n; i++) { const a = -X + i * w / n, c = a + w / n, sect = (x: number) => [v3(x, 0, -0.14), v3(x, 0, 0.14), v3(x, 0.5, 0.6), v3(x, 1.1, 0.66), v3(x, 1.2, 0.48), v3(x, 1.2, -0.48), v3(x, 1.1, -0.66), v3(x, 0.5, -0.6)]; b.sheet([sect(a + 0.015).map(p => p.lerp(v3(a, 0.6, 0), 0.9)), sect(a + 0.015), sect(c - 0.015), sect(c - 0.015).map(p => p.lerp(v3(c, 0.6, 0), 0.9))], i % 2 ? SIGNAL : lime ? PALE : DEEP, { closed: true, edge: () => 0.5, sky: () => 0.8 }); }
  for (const e of [-1, 1]) { box(b, e * (X - 0.28), (y0 + h) / 2, 0, 0.56, h - y0, 1.2, rim); if (lime) for (const s of [-1, 1]) bolts(b, e * (X - 0.28), y0 + 0.4, e * (X - 0.28), h - 0.4, s * 0.62, 0.8, 0.09); }
  box(b, 0, h - 0.3, 0, w, 0.6, 1.24, rim); box(b, 0, y0 + 0.14, 0, w, 0.32, 1.1, rim);
  if (lime) {
    // ribs like those of a scallop: each a rounded body from the lip to the head, thickest in the middle
    const N = Math.round(W / 1.02), C = fine ? 16 : 10, R = fine ? 9 : 5, pitch = W / N; for (let i = 0; i < N; i++) { const cx = L + pitch * (i + 0.5), t = 0.88 + 0.2 * h1(i, seed), fan = (cx / X) * 0.0, sect = (y: number) => { const u = (y - y0) / (h - y0), d = 0.34 + 0.24 * Math.sin(u * PI) ** 0.7; return Array.from({ length: C }, (_, k) => { const a = k / C * 2 * PI; return v3(cx + fan + soft(Math.cos(a), 0.7) * pitch * 0.5, y, soft(Math.sin(a), 0.85) * d); }); }; b.sheet(Array.from({ length: R }, (_, k) => sect(y0 + 0.24 + (h - y0 - 0.8) * k / (R - 1))), i % 4 === 2 ? LIME2 : LIME, { closed: true, edge: k => (k % (C / 2) === 0 ? 0 : 0.3), sky: k => (Math.abs(Math.sin(k / C * 2 * PI)) > 0.5 ? 0.95 : 0.4), shade: k => t * (0.92 + 0.14 * h1(k, i + seed)) }); }
    for (const f of [0.22, 0.5, 0.78]) for (const s of [-1, 1]) { const y = y0 + (h - y0) * f, z = s * (0.36 + 0.24 * Math.sin(f * PI) ** 0.7); box(b, 0, y, z, W, 0.3, 0.14, COPPER); bolts(b, L + 0.5, y, L + W - 0.5, y, z + s * 0.07, 1.02, 0.07); }
    for (const s of [-1, 1]) boss(b, (y0 + h) / 2, s * 0.66, 1.9, [PATINA, COPPER], fine ? 36 : 20);
  } else {
    // plates of reef, and over them two layers of coral trained crosswise
    const cols = Math.max(4, Math.round(W / 3)); for (let i = 0; i < cols; i++) for (let j = 0; j < 3; j++) { const t = 0.8 + 0.34 * h1(i * 5 + j, seed), cw = W / cols, ch = (h - y0 - 0.6) / 3, x = L + cw * (i + 0.5), y = y0 + 0.3 + ch * (j + 0.5), C = fine ? 18 : 10, face = (q: number, d: number) => Array.from({ length: C }, (_, k) => { const a = k / C * 2 * PI; return v3(x + soft(Math.cos(a), 0.45) * cw * 0.5 * q, y + soft(Math.sin(a), 0.45) * ch * 0.5 * q, d); }); b.sheet([face(0.05, -0.36), face(0.8, -0.36), face(0.97, -0.24), face(0.97, 0.24), face(0.8, 0.36), face(0.05, 0.36)], (i + j) % 3 ? REEF : REEF2, { closed: true, edge: (_, k) => (k === 1 || k === 4 ? 0.5 : 0.1), sky: () => 0.7, shade: () => t }); }
    const M = Math.round(W / 1.9), run = 5.2, K = fine ? 12 : 7; for (const s of [-1, 1]) for (const dir of [1, -1]) for (let i = -3; i <= M + 3; i++) { const from = L + W * i / M, pts: V3[] = []; for (let k = 0; k <= K; k++) { const u = k / K, x = from + dir * run * (u - 0.5) + 0.16 * Math.sin(u * 9 + i); if (x < L + 0.25 || x > L + W - 0.25) continue; pts.push(v3(x, y0 + 0.25 + (h - y0 - 0.7) * u, s * (0.48 + (dir > 0 ? 0.1 : 0) + 0.05 * Math.sin(u * 13 + i * 2)))); } if (pts.length > 2) grown(b, pts, t => 0.2 - 0.05 * t, CORAL[(i + 30 + (dir > 0 ? 0 : 3)) % 3], i * 1.7 + seed + s, fine ? 9 : 6, 0.18); }
    for (const s of [-1, 1]) boss(b, (y0 + h) / 2, s * 0.62, 1.7, [REEF2, CORAL[5]], fine ? 30 : 18);
  }
  for (const e of [-0.32, 0.32]) { box(b, e * w, h + 4.2, 0, 0.42, 8.4, 0.34, lime ? COPPER : STEEL); for (let y = h + 0.3; y < h + 8.2; y += 0.42) box(b, e * w, y, 0.24, 0.34, 0.16, 0.16, IRON); }
  return b.kit();
}

/** Towers, head and drums. `x` to the left of the road, `y` over its middle; `ground` is where the towers stand, left and right. */
export function tideGate(style: TideGate, o: { span: number; bays: number[]; ground: [number, number]; low: number; top: number; seed: number; geometry: number }): THREE.BufferGeometry {
  const b = new Body(), fine = o.geometry >= 2, { span, low, top, seed } = o, SX = span + 0.2, lime = style === 'lime';
  for (const s of [1, -1]) {
    const foot = o.ground[s > 0 ? 0 : 1] - 1.6, H = top - foot, x = s * SX;
    if (lime) {
      // a tower wound up like the house of a snail: every turn a little smaller and set off by a lip
      const C = fine ? 48 : 24, turns = Math.max(4, Math.round(H / 4.2)), K = turns * (fine ? 7 : 4), rows = Array.from({ length: K + 1 }, (_, k) => { const t = k / K, u = (t * turns) % 1, r = (3.5 - 1.5 * t) * (0.94 + 0.1 * Math.sin(Math.min(1, u * 1.02) * PI) ** 0.6) + 0.9 * Math.exp(-t * 16); return Array.from({ length: C }, (_, j) => { const a = j / C * 2 * PI, q = r * (1 + 0.022 * Math.cos(a * 16 + t * turns * 2)); return v3(x + s * 3.7 + Math.cos(a) * q * (Math.cos(a) * s < 0 ? 0.92 : 1), foot + H * t, Math.sin(a) * q * 1.08); }); });
      b.sheet(rows, LIME, { closed: true, edge: (_, i) => (i % (fine ? 7 : 4) === 0 ? 0.6 : 0.08), sky: () => 0.85, shade: i => 0.86 + 0.2 * h1(Math.floor(i / (fine ? 7 : 4)), seed + s) });
      const ring = (y: number, r: number) => Array.from({ length: C }, (_, j) => { const a = j / C * 2 * PI; return v3(x + s * 3.7 + Math.cos(a) * r, y, Math.sin(a) * r * 1.08); }); for (const t of [0.24, 0.5, 0.76]) { const y = foot + H * t, r = 3.62 - 1.5 * t; b.sheet([ring(y - 0.16, r), ring(y - 0.16, r + 0.16), ring(y + 0.16, r + 0.16), ring(y + 0.16, r)], COPPER, { closed: true, edge: () => 0.7 }); } b.sheet([ring(top, 2.05), ring(top + 0.5, 1.9), ring(top + 1.5, 1.05), ring(top + 2.5, 0.25), ring(top + 2.7, 0.02)], PATINA, { closed: true, edge: () => 0.3 });
      for (let y = Math.max(foot + 3, -2), k = 0; y < top - 2; y += 3.1, k++) { const t = (y - foot) / H, a = (s > 0 ? PI : 0) + (k % 2 ? 0.7 : -0.7), r = 3.5 - 1.5 * t, p = v3(x + s * 3.7 + Math.cos(a) * r * 0.9, y, Math.sin(a) * r * 1.06), q = v3(Math.cos(a), 0, Math.sin(a)); b.rod(p, p.clone().addScaledVector(q, 0.34), 0.5, 0.42, COPPER, 14); b.rod(p.clone().addScaledVector(q, 0.3), p.clone().addScaledVector(q, 0.4), 0.34, 0.3, GLOW, 12); }
    } else {
      // three trunks that were left to grow, plates of table coral between them
      for (const [dx, dz, r, c, lean] of [[2.7, 0, 2.3, 4, 0], [4.6, 2.5, 1.5, 0, 0.5], [4.9, -2.4, 1.6, 1, 0.4]] as const) { const K = fine ? 16 : 8, hh = dx > 3 ? H * (dz > 0 ? 0.82 : 0.68) : H + 0.2; grown(b, Array.from({ length: K + 1 }, (_, k) => { const t = k / K; return v3(x + s * (dx + lean * Math.sin(t * 4)), foot + hh * t, dz + 0.25 * Math.sin(t * 7 + seed)); }), t => r * (1.22 - 0.42 * t + 0.35 * Math.max(0, t - 0.86) / 0.14), dx > 3 ? CORAL[c] : REEF, seed + dx * 3 + s, fine ? 22 : 12, 0.16); }
      for (let y = Math.max(foot + 4, 1), k = 0; y < top - 4; y += 4.4, k++) { const C = fine ? 30 : 16, cx = x + s * (4.4 + 0.5 * (k % 2)), cz = k % 2 ? 2.2 : -2.2, R = 2.3 + 0.7 * h1(k, seed), ring = (q: number, d: number) => Array.from({ length: C }, (_, j) => { const a = j / C * 2 * PI; return v3(cx + Math.cos(a) * R * q * (1 + 0.05 * Math.sin(a * 5 + k)), y + d, cz + Math.sin(a) * R * q * (1 + 0.05 * Math.sin(a * 5 + k))); }); b.sheet([ring(0.2, -0.9), ring(0.7, -0.2), ring(1, 0), ring(0.98, 0.2), ring(0.5, 0.12), ring(0.04, 0.16)], CORAL[(k + 2) % 5], { closed: true, edge: (_, i) => (i === 2 || i === 3 ? 0.5 : 0.1), sky: () => 0.9 }); const p = v3(cx - s * R * 0.7, y + 0.2, cz); b.rod(p, p.clone().add(v3(0, 1, 0)), 0.07, 0.06, STEEL, 6); b.rod(p.clone().add(v3(0, 0.95, 0)), p.clone().add(v3(0, 1.4, 0)), 0.26, 0.2, GLOW, 10); }
    }
  }
  // the head: chords along the road's width with ribs between them, open enough to see the sky through it
  const y1 = low + 0.5, y2 = top - 0.7, half = span + 1.4, N = Math.round(half * 2 / (lime ? 2.6 : 3.1)), K = fine ? 24 : 12;
  for (const z of [-1.7, 1.7]) for (const y of [y1, y2]) { const line = Array.from({ length: K + 1 }, (_, k) => v3(-half + 2 * half * k / K, y, z)); if (lime) b.bar(line, 0.58, 0.66, COPPER, undefined, 0.8); else grown(b, line, t => 0.42 + 0.06 * Math.sin(t * 40), y === y1 ? REEF2 : REEF, seed + y + z, fine ? 12 : 8, 0.16); }
  for (let i = 0; i <= N; i++) { const x = -half + i * 2 * half / N; if (lime) { const C = fine ? 18 : 10, sect = (y: number) => { const u = (y - y1) / (y2 - y1), d = 1.55 + 0.5 * Math.sin(u * PI); return Array.from({ length: C }, (_, k) => { const a = k / C * 2 * PI; return v3(x + soft(Math.cos(a), 0.8) * 0.2, y, soft(Math.sin(a), 0.6) * d); }); }; b.sheet(Array.from({ length: fine ? 8 : 4 }, (_, k, q = (fine ? 7 : 3)) => sect(y1 + 0.2 + (y2 - y1 - 0.4) * k / q)), i % 3 === 1 ? LIME2 : LIME, { closed: true, edge: k => (k % (C / 2) === 0 ? 0.7 : 0.1), sky: () => 0.8 }); } else if (i < N) { const c = -half + (i + 1) * 2 * half / N; for (const z of [-1.7, 1.7]) grown(b, [v3(x, i % 2 ? y2 : y1, z), v3((x + c) / 2, (y1 + y2) / 2, z * 1.12), v3(c, i % 2 ? y1 : y2, z)], () => 0.24, CORAL[i % 3], i + z + seed, fine ? 9 : 6, 0.2); } }
  for (let i = 0; i <= N; i += 2) { const x = -half + i * 2 * half / N; for (const y of [y1, y2]) b.bar([v3(x, y, -1.7), v3(x, y, 1.7)], 0.3, 0.34, lime ? COPPER : REEF2); }
  const third = (2 * (o.bays.length ? Math.abs(o.bays[0] - o.bays[1]) : span)) / 2; for (let k = -1; k <= 1; k++) for (const e of [-0.32, 0.32]) winch(b, k * third + e * third, (y1 + y2) / 2, 0, 1.7, 0.72, fine ? 20 : 12);
  for (const x of o.bays) for (const z of [-1, 1]) { b.bar([v3(x, low - 5.4, z * 0.95), v3(x, y1, z * 1.3)], 0.62, 0.34, lime ? COPPER : REEF2); bolts(b, x, low - 5, x, y1 - 0.4, z * 1.2, 0.9, 0.08); }
  return b.kit();
}
