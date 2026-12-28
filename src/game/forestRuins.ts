// ===== What a forgotten people left in the forest (plan step 2O, Baroonda) =====
// They built in turns: ramps of giant blocks that wind up a mound, gates of stacked stone, halls of fluted pillars, and everywhere discs with a
// spiral on them. Nobody knows what for. Our own design, no temple of any real people. All of it is old: courses have slipped, stones are missing,
// slabs lie in the undergrowth. Moss and grime come with the skin of the buildings, the ivy from flora/climb.ts. Looks only, beside every road.
// Frame of a ruin: +z towards the road, y = 0 the ground in front of it.
import * as THREE from 'three/webgpu';
import { dice, type BuildingSet } from './buildings';
import { stuff } from './buildings/kit';
import { Works } from './buildings/parts';
import { done, type Piece } from './buildings/pieces';
import type { TrackData } from './trackBuilder';

type V = THREE.Vector3;
const PI = Math.PI, v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const QUADER = stuff(0x8f8872, 0.88, 2), PALE = stuff(0xa79e84, 0.86, 2), OLD = stuff(0x6f6a57, 0.92, 2), DEEP = stuff(0x4f4b3e, 0.94, 2);

export interface Ruin { x: number; y: number; z: number; yaw: number; kind: number; size: number; /** sample of the road it belongs to */ at: number }
export interface Land { heightAt(x: number, z: number): number; edgeDist(x: number, z: number): number; wet?: (x: number, z: number) => boolean }
/** Radius a ruin of size 1 needs, metres between two of them, how many there are at most, and the gap to the edge of a road. */
export const RUIN_ROOM = 25, RUIN_APART = 230, RUIN_MOST = 26, RUIN_GAP = 7;
export function ruinSites(td: TrackData, g: Land, clear: (x: number, z: number, r: number) => boolean, seed: number): Ruin[] {
  const r = dice(seed), S = td.main.samples, out: Ruin[] = []; let turn = 0;
  for (let i = 90; i < S.length - 40 && out.length < RUIN_MOST; i += 19) for (const side of r() < 0.5 ? [-1, 1] : [1, -1]) {
    const s = S[i], size = 0.86 + 0.42 * r(), need = RUIN_ROOM * size, lat = side * (s.hw + need + RUIN_GAP + 46 * r() * r()), x = s.x + s.rx * lat, z = s.z + s.rz * lat; if (s.roof > 0 || s.bridge || s.lake) continue;
    if (g.edgeDist(x, z) < need + RUIN_GAP * 0.8 || out.some(p => Math.hypot(p.x - x, p.z - z) < RUIN_APART)) continue;
    let lo = 1e9, hi = -1e9, dry = true; for (let k = 0; k < 9; k++) { const a = (k / 8) * PI * 2, d = k < 8 ? need * 0.75 : 0, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d, y = g.heightAt(X, Z); lo = Math.min(lo, y); hi = Math.max(hi, y); if (g.wet?.(X, Z)) dry = false; }
    if (!dry || hi - lo > 12 || !clear(x, z, need)) continue; out.push({ x, y: lo * 0.6 + hi * 0.4, z, yaw: Math.atan2(s.x - x, s.z - z) + (r() - 0.5) * 0.8, kind: turn++ % MAKE.length, size, at: i }); if (out.length >= RUIN_MOST) break;
  } return out;
}

const stone = (k: Works) => { const c = k.dice(); k.use(c < 0.5 ? QUADER : c < 0.78 ? OLD : PALE); };
/** Blocks one on the other from `low` up to `top`, each slipped a little. */
function pile(k: Works, x: number, z: number, low: number, top: number, w: number, d: number, course: number, yaw = 0, slip = 0.16) { for (let y = low; y < top - 0.4;) { const h = Math.min(top - y, course * (0.8 + 0.4 * k.dice())); stone(k); k.block(x + (k.dice() - 0.5) * slip, y, z + (k.dice() - 0.5) * slip, w * (0.95 + 0.08 * k.dice()), h - 0.05, d * (0.95 + 0.08 * k.dice()), 0.16, yaw + (k.dice() - 0.5) * 0.05); y += h; } }
/** A disc on edge with a spiral on both faces. `sunk` = how much of its radius is in the ground. */
export function disc(k: Works, x: number, z: number, r: number, thick: number, yaw: number, lean: number, sunk = 0.3, y = 0) {
  const n = k.fine ? 40 : 22, T = thick / 2; k.at(x, y + r * (1 - sunk), z, lean, yaw, 0); k.use(QUADER); k.turn([[-T, 0.02], [-T, r * 0.93], [-T * 0.55, r], [T * 0.55, r], [T, r * 0.93], [T, 0.02]], n, 0.08, { mod: (a, _z, w) => (w > r * 0.5 ? w * (1 + 0.016 * Math.sin(a * 5 + x) + 0.011 * Math.sin(a * 11 + z)) : w) });
  k.use(PALE); const J = k.fine ? 84 : 36; for (const e of [-1, 1]) { const p: V[] = []; for (let j = 0; j <= J; j++) { const u = j / J, a = e * u * 2.4 * PI * 2, q = r * (0.82 - 0.7 * u); p.push(v3(Math.cos(a) * q, Math.sin(a) * q, e * (T + 0.02))); } k.tube(p, r * 0.046, k.fine ? 7 : 5, { cap: true }); } k.pop();
}
/** Loose blocks in the grass around, more of them below what has fallen. */
function rubble(k: Works, n: number, from: number, to: number) { for (let i = 0; i < n; i++) { const a = k.dice() * PI * 2, d = from + (to - from) * k.dice(), s = 0.9 + 1.7 * k.dice() ** 2; stone(k); k.at(Math.cos(a) * d, 0.1, Math.sin(a) * d, (k.dice() - 0.5) * 0.7, k.dice() * PI, (k.dice() - 0.5) * 0.7); k.box(s * 1.5, s, s * 1.1, 0.14, k.fine ? 2 : 1); k.pop(); } }

/** A ramp that winds up in two and a half turns, a disc on its top. */
function ramp(q: number, seed: number): Piece {
  const k = new Works(q, dice(seed)), D = k.dice, turns = 2.45, n = k.fine ? 58 : 34; k.use(DEEP); k.prism(0, -15, 0, 23, 15.3, 14, 0.2, 0.3); k.prism(0, -1, 0, 9.5, 14.5, 10, 0.1, 0.3);
  for (let i = 0; i < n; i++) { const t = i / (n - 1), a = 0.6 - t * turns * PI * 2, R = 19.2 - 10.6 * t, top = 2.6 + 15.4 * t, w = ((PI * 2 * turns * R) / n) * 1.03, d = 5.4 - 1.5 * t, yaw = PI / 2 - a; if (i > 8 && D() < 0.06) { pile(k, Math.cos(a) * R, Math.sin(a) * R, -0.6, top * (0.35 + 0.3 * D()), w, d * 0.92, 2.5, yaw); continue; } pile(k, Math.cos(a) * R, Math.sin(a) * R, -0.6, top, w, d, 2.7, yaw); if (i % 5 === 2 && D() < 0.8) { stone(k); k.at(Math.cos(a) * (R + d * 0.36), top, Math.sin(a) * (R + d * 0.36), 0, yaw, 0); k.block(0, 0, 0, 1.1, 1.3 + 0.9 * D(), 0.9, 0.12); k.pop(); } }
  k.use(QUADER); k.prism(0, 13.4, 0, 6.6, 4.8, 10, 0.3, 0.24); disc(k, 0, 0, 5.1, 1.5, 0.35, -0.07, 0.12, 18.2); rubble(k, k.fine ? 26 : 10, 21, 25); return done(k);
}
/** Two stacked pillars, half of the beam between them has come down; the disc they framed still stands. */
function gate(q: number, seed: number): Piece {
  const k = new Works(q, dice(seed)), D = k.dice; k.use(DEEP); k.block(0, -14, -2, 34, 14.25, 22, 0.3); for (let s = 0; s < 3; s++) { stone(k); k.block(0, 0.2 + s * 0.75, 6.4 - s * 1.5, 20 - s * 1.6, 0.78, 3.2, 0.1); }
  for (const e of [-1, 1]) { pile(k, e * 10.2, 0, 0, 16.4 + e * 0.6, 5.3, 5.2, 3.1, 0, 0.34); pile(k, e * 14.6, -3.4, 0, 8 + 3 * D(), 4.2, 4.6, 2.8, 0, 0.3); pile(k, e * 15.6, 3.2, 0, 3.4 + 2 * D(), 3.6, 3.6, 2.2, 0, 0.3); }
  stone(k); k.at(-5.6, 17.9, 0, 0, 0, -0.035); k.box(14.4, 3, 5.4, 0.24, k.fine ? 2 : 1); k.pop(); stone(k); k.at(7.4, 1.5, 6.6, 0.12, 0.5, 0.36); k.box(9.6, 2.9, 5, 0.24, k.fine ? 2 : 1); k.pop(); disc(k, 0, -3.8, 7.1, 1.9, 0, 0.05, 0.16, 1.6); rubble(k, k.fine ? 24 : 9, 12, 21); return done(k);
}
/** Two rows of fluted pillars, some of the slabs still lie on them. At the back a block with a small disc. */
function hall(q: number, seed: number): Piece {
  const k = new Works(q, dice(seed)), D = k.dice, high: number[][] = [[], []]; k.use(DEEP); k.block(0, -14, 0, 25, 14.2, 38, 0.3); for (let j = 0; j < 7; j++) for (let i = 0; i < 4; i++) { if (D() < 0.12) continue; stone(k); k.block(-9 + i * 6, 0.05 + 0.16 * D(), -15.4 + j * 5.2, 5.8, 0.6, 5, 0.09, (D() - 0.5) * 0.03); }
  for (const [n, e] of [-1, 1].entries()) for (let j = 0; j < 6; j++) { const whole = D() < 0.68, h = whole ? 9.6 : 2.4 + 4.6 * D(), z = -13.5 + j * 5.4; high[n].push(whole ? h : 0); stone(k); k.up(e * 7.6, 0.6, z); k.turn([[0, 2], [0.7, 2], [0.8, 1.55], [h - 1, 1.36], [h - 0.9, 1.9], [h, 1.95], [h, 0.02]], k.fine ? 30 : 16, 0.06, { mod: (a, y, w) => (y > 0.8 && y < h - 1 && w > 1 ? w * (1 + 0.045 * Math.cos(a * 10)) : w) }); k.pop(); }
  for (let j = 0; j < 6; j++) { const z = -13.5 + j * 5.4; if (high[0][j] && high[1][j] && D() < 0.8) { stone(k); k.block(0, 10.2, z, 19.4, 1.5, 4.9, 0.16, (D() - 0.5) * 0.02); } else if (high[0][j] || high[1][j]) { const e = high[0][j] ? -1 : 1; stone(k); k.at(e * 1.6, 5.2, z, 0, 0, -e * 0.62); k.box(16.5, 1.4, 4.6, 0.16, k.fine ? 2 : 1); k.pop(); } }
  stone(k); k.block(0, 0.6, -15.2, 6.4, 2.2, 3.2, 0.16); disc(k, 0, -17.6, 3.6, 1.1, 0, 0, 0.1, 0.6); rubble(k, k.fine ? 22 : 8, 13, 23); return done(k);
}
/** A field of discs, half sunk, each leaning its own way. */
function field(q: number, seed: number): Piece {
  const k = new Works(q, dice(seed)), D = k.dice; for (const [x, z, r, yaw, lean, sunk] of [[-2, -3, 6.4, 0.15, -0.09, 0.34], [9.5, 1.5, 4.1, -0.5, 0.2, 0.3], [-12, 3.6, 4.6, 0.7, 0.13, 0.42], [4, 10.5, 2.7, 0.1, -0.3, 0.36], [-7.5, 13, 2.2, 1.4, 0.1, 0.22], [15.5, -8, 3.4, 0.9, -0.12, 0.4]]) { k.use(DEEP); k.block(x, -5, z, r * 1.5, 5.3, r * 0.75, 0.2, yaw); disc(k, x, z, r, r * 0.27, yaw, lean, sunk); }
  { stone(k); k.at(-13, 0.5, -9, PI / 2 - 0.1, 0.3, 0); k.turn([[-0.6, 0.02], [-0.6, 3.6], [0.6, 3.6], [0.6, 0.02]], k.fine ? 32 : 18, 0.1); k.pop(); } for (let i = 0; i < 5; i++) pile(k, 18 - i * 2.4 + D(), -15 + 0.8 * D(), -1, 1.4 + 2.2 * D(), 2.3, 2.6, 1.4, 0.1, 0.3); rubble(k, k.fine ? 30 : 12, 6, 24); return done(k);
}
const MAKE = [ramp, gate, field, hall];

export class ForestRuins {
  readonly group = new THREE.Group(); private readonly gone: { dispose(): void }[] = [];
  constructor(readonly sites: Ruin[], skins: BuildingSet, q: number, seed: number) {
    this.group.name = 'Ruinen'; const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = v3(0, 1, 0);
    MAKE.forEach((make, kind) => { const mine = sites.filter(p => p.kind === kind); if (!mine.length) return; const piece = make(q, seed + kind); piece.cloth?.dispose(); const im = new THREE.InstancedMesh(piece.solid, skins.solid, mine.length); im.name = 'Ruine'; im.castShadow = im.receiveShadow = true; mine.forEach((p, i) => im.setMatrixAt(i, M.compose(v3(p.x, p.y, p.z), Q.setFromAxisAngle(Y, p.yaw), v3(p.size, p.size, p.size)))); im.computeBoundingSphere(); this.gone.push(piece.solid, im); this.group.add(im); });
  }
  dispose() { for (const d of this.gone) d.dispose(); this.group.removeFromParent(); }
}
