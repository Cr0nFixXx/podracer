// ===== Methan-Derby: what stands only on this course (plan step 2MB) =====
// The long cave is a store for gas: carpets of glowing blisters light it, resin hangs from the haunches, well heads stand at the foot of the
// wall. The three side roads tell themselves apart at a glance: the high one runs between two mains whose valves blow one after the other,
// the gorge is hung with condensate that froze out of leaking pipes, the gallery is a pump room whose cranks turn. Behind the cavern
// a settlement of workers has sunk half into the lake, and people watch the start from trains of pressure capsules.
// Everything here is looks only: it keeps off the road, or hangs high above it. The shapes the physics knows stay as they are.
import * as THREE from 'three/webgpu';
import { dice } from '../buildings';
import { stuff, type Mat } from '../buildings/kit';
import { ALARM, COOL, DARK, IRON, STEEL, WARM, Works, type Seat as Chair } from '../buildings/parts';
import { done, type Piece } from '../buildings/pieces';
import { bakeLamps, lampLit, plumeSkin, poolSkin, RACE, spoutGeometry, type Lamp, type Spout } from '../render/plumes';
import { blisterGeometry, blisterSkin, capsuleGlass, drip, gasColour, resinSkin, rimeSkin, seepLight, strandGeometry, type Blister, type Strand } from '../render/seep';
import { tunnelArc, tunnelCeiling, TUNNEL_SHOULDER, type Sample, type TrackData } from '../trackBuilder';
import { glowPatch, seatOf, vaultAt } from './howler';
import { BLACK, collar, CREAM, DRAB, MOSS, OLIVE, pathOf, PIPE, pools, roofedRun, RUST, RUST2, section, STONE, wheel, YELLOW, type Light } from './pipeworks';
import { beside, CourseSet, h2, overRoad, PI, reach, v3, type Input, type Place } from './shared';

type V = THREE.Vector3;
type RGB = [number, number, number];
const SODIUM = stuff(0xffa94a, 0.5, 4, 0), PLANK = stuff(0x6a5a44, 0.9, 2), PLANK2 = stuff(0x54483a, 0.92, 2), ROOF = [stuff(0x7d6a4c, 0.7, 0), stuff(0x6d7058, 0.66, 0), stuff(0x8d5f45, 0.76, 0)], PANE = stuff(0x171a16, 0.08, 3), SUIT = [stuff(0xb98d3a, 0.8, 3), stuff(0x8d8a62, 0.82, 3), stuff(0xa36a3c, 0.8, 3)], SEAT = stuff(0x6e4a34, 0.7, 3), LAGGING = stuff(0xa9a68f, 0.7, 1);

/** whether a road runs through or closely under a point: `m` metres of air beside it, 16 m above, in a cave up to its vault. `own` = the road it belongs to */
function clearing(td: TrackData, own?: Sample[]) { const all = td.paths.filter(p => p.samples !== own).map(p => p.samples.filter((_, i) => i % 2 === 0)); return (p: V, m: number) => { for (const S of all) for (const s of S) { const dx = p.x - s.x, dz = p.z - s.z, r = s.hw + m; if (dx * dx + dz * dz < r * r && p.y > s.y + s.ramp - 4 && p.y < s.y + s.ramp + Math.max(16, s.roof + 1)) return false; } return true; }; }
/** angle on the vault at which the wall stands `lat` metres from the middle of the road */
const angleAt = (s: Sample, lat: number) => { const W = s.hw + TUNNEL_SHOULDER + (s.caveW ?? 0); let a = 0.01; while (a < PI / 2 && tunnelArc(a)[0] * W > lat) a += 0.008; return a; };

// ---------------------------------------------------------------- 1 the gas cavern
/** first and last sample of the long cave of the main road */
export const cavernRun = (td: TrackData): [number, number] | null => (td.def.id === 'methane' ? roofedRun(td.main.samples) : null);
/** where along the cave (0 … 1) · side · angle on the vault (0 = foot, 1.57 = top) · size · tone of the gas */
export const CARPETS: [number, number, number, number, number][] = [[0.03, 1, 0.42, 1.05, 0.4], [0.075, -1, 0.1, 1.2, 0.62], [0.12, 1, 1.12, 0.9, 0.5], [0.165, -1, 0.62, 1.3, 0.22], [0.215, 1, 0.1, 1.15, 0.8], [0.26, -1, 1.25, 0.85, 0.55], [0.31, 1, 0.55, 1.35, 0.36], [0.36, -1, 0.11, 1.25, 0.18], [0.41, -1, 0.92, 1, 0.72], [0.455, 1, 0.1, 1.3, 0.52], [0.51, 1, 1.2, 0.95, 0.34], [0.555, -1, 0.5, 1.4, 0.66], [0.605, 1, 0.12, 1.05, 0.2], [0.655, -1, 0.1, 1.25, 0.74], [0.71, 1, 0.75, 1.3, 0.45], [0.765, -1, 1.15, 0.9, 0.6], [0.815, 1, 0.11, 1.3, 0.3], [0.87, -1, 0.55, 1.15, 0.5], [0.92, -1, 0.1, 1.1, 0.7], [0.96, 1, 0.45, 1.05, 0.26]];
/** Blisters on the drawn wall: a few large ones, small ones fill the gaps and run out at the rim. Places relative to the root of the seat. */
export function carpet(S: Sample[], mid: number, side: number, ang: number, size: number, tone: number, seed: number, n: number, swell?: Input['swell']): { root: V; out: V; list: Blister[]; wide: number } {
  const wide = 9.5 * size, seat = seatOf(S, mid, side, ang, wide, swell), r = dice(seed), list: Blister[] = [], road = S[mid].y + S[mid].ramp, foot = seat.root.y - road;
  for (let t = 0; t < n * 6 && list.length < n; t++) {
    const a = r() * PI * 2, d = Math.sqrt(r()), x = Math.cos(a) * d * wide * 1.75, y = Math.sin(a) * d * wide * 0.8, k = list.length / n, p = seat.on(x, y, 0); let big = (0.2 + 1.3 * (1 - k) ** 2.6 * (0.55 + 0.45 * r())) * (1 - 0.62 * d * d) * (0.8 + 0.25 * size); if (y < -foot * 0.94 || Math.abs(p.y) > wide * 1.4 || p.y + foot < 0.25) continue;
    if (list.some(o => o.p.distanceTo(p) < (o.r + big) * 0.74)) continue; const X = seat.on(x + 0.6, y, 0).sub(seat.on(x - 0.6, y, 0)), Y = seat.on(x, y + 0.5, 0).sub(seat.on(x, y - 0.5, 0)), nn = X.cross(Y); if (nn.lengthSq() < 1e-8) continue; nn.normalize(); if (nn.dot(seat.out) < 0) nn.negate();
    // (where the wall leans over the road the race needs the room: a blister shrinks until it keeps within two and a half metres of the vault)
    const s = S[Math.max(0, Math.min(S.length - 1, mid + Math.round(x / 2)))], low = (r: number) => [0, 0.8].some(d => { const wx = seat.root.x + p.x + nn.x * r * 1.32 - s.x, wz = seat.root.z + p.z + nn.z * r * 1.32 - s.z, lat = wx * s.rx + wz * s.rz, up = seat.root.y + p.y + nn.y * r * 1.32 - d * r - s.y - s.ramp + lat * s.bank; return Math.abs(lat) < s.hw + 0.15 && up < tunnelCeiling(s, lat) - 2.45; }); while (big > 0.12 && low(big)) big *= 0.75; if (low(big)) continue;
    list.push({ p, n: nn, r: big, seed: r(), tone: Math.max(0, Math.min(1, tone + (r() - 0.5) * 0.34)) });
  }
  return { root: seat.root, out: seat.out, list, wide };
}
/** strands from the haunch down to the road's edge, candles that grew up under them, short drops above the road */
export function resinOf(S: Sample[], [a, b]: [number, number], free: (p: V, m: number) => boolean, swell: Input['swell'], fine: boolean): Strand[][] {
  const out: Strand[][] = []; for (let n = 0; n < 26; n++) {
    const D = dice(2300 + n), i = Math.round(a + 16 + ((b - a - 32) * (n + 0.5 * h2(n, 4))) / 26), side = n % 2 ? 1 : -1, s = S[i], list: Strand[] = [], N = fine ? 11 + Math.floor(D() * 9) : 5;
    for (let c = 0; c < N; c++) { const u = (D() - 0.5) * 15 * (0.4 + 0.6 * D()), lat = s.hw + 0.95 + 1.8 * D(), p = vaultAt(S, i, side, u, angleAt(s, lat), 0.05, swell), high = p.y - s.y - s.ramp + side * lat * s.bank, len = high * (0.16 + 0.56 * D() ** 1.5), r = Math.min(0.2 + 0.05 * len * (0.7 + 0.6 * D()), (lat - s.hw - 0.35) / 1.7); if (!free(p.clone().add(v3(0, -len, 0)), 1.2)) continue; list.push(rooted(drip(p, v3((D() - 0.5) * 0.5, -len, (D() - 0.5) * 0.5), r, D(), fine ? 13 : 7), v3(s.rx * side, 0, s.rz * side))); if (c % 3 === 0) { const q = v3(p.x, s.y + s.ramp - side * lat * s.bank - 0.3, p.z), h = 0.8 + 2.6 * D(); list.push(drip(q, v3((D() - 0.5) * 0.3, h, (D() - 0.5) * 0.3), 0.4 + 0.42 * D(), D(), fine ? 9 : 5, 0)); } }
    // (above the road the race needs the room: nothing there hangs lower than two metres under the vault)
    for (let c = 0; c < (fine ? 9 : 3); c++) { const p = vaultAt(S, i, side, (D() - 0.5) * 12, 0.75 + 0.75 * D(), 0.02, swell); list.push(drip(p, v3(0, -(0.5 + 1.3 * D()), 0), 0.13 + 0.14 * D(), D(), fine ? 8 : 5)); }
    if (list.length) out.push(list);
  } return out;
}
/** its first point lies in the rock, wide and out of sight: a strand that starts at the wall shows a flat top where the wall leans */
const rooted = (s: Strand, out: V): Strand => { const p = s.pts[0], r = s.r[0]; s.pts.unshift(p.clone().addScaledVector(out, 1.5 + r).add(v3(0, 1.3 + r, 0))); s.r.unshift(r * 1.7); s.r[1] = r * 1.25; return s; };
const WELLS = [0.05, 0.185, 0.335, 0.48, 0.63, 0.79, 0.945];
/** a well head: flanges on flanges, two arms with hand wheels, a pipe that climbs the wall. +x = towards the road */
function wellHead(k: Works, climb: V[], n: number) {
  k.use(STONE); k.block(0, -0.8, 0, 2.3, 1.1, 3.4, 0.12); k.use([RUST, OLIVE, DRAB][n % 3]); k.up(0, 0.3, 0); k.turn([[0, 0.98], [0.3, 0.98], [0.3, 0.56], [0.95, 0.56], [0.95, 0.86], [1.2, 0.86], [1.2, 0.48], [2.3, 0.48], [2.3, 0.78], [2.52, 0.78], [2.52, 0.4], [3.6, 0.4], [3.95, 0.24], [3.95, 0.01]], 22, 0.03); if (k.fine) { k.boltRing(0.78, 0.3, 14, 0.07); k.boltRing(0.7, 1.2, 12, 0.06); } k.pop();
  for (const z of [-1, 1]) { k.use(PIPE); k.bar(v3(0, 1.95, 0), v3(0, 1.95, z * 1.5), 0.24, 10); collar(k, v3(0, 1.95, z * 0.95), v3(0, 0, 1), 0.24, RUST2, 0.1); wheel(k, v3(0.72, 1.95, z * 0.95), v3(1, 0, 0), 0.5); } wheel(k, v3(0.85, 3.2, 0), v3(1, 0, 0), 0.62); k.use(CREAM); k.up(0, 4.5, 0); k.turn([[-0.2, 0.01], [-0.2, 0.42], [0.2, 0.42], [0.2, 0.01]], 18, 0.04); k.pop();
  k.use(LAGGING); k.tube(climb, 0.3, 11, { cap: false }); for (let i = 2; i < climb.length; i += 3) collar(k, climb[i], climb[i].clone().sub(climb[i - 1]), 0.3, RUST, 0.12);
  k.use(IRON); k.bar(v3(-0.5, 0.2, 2.4), v3(-0.5, 5.2, 2.4), 0.09, 7); k.lamp(-0.1, 5.3, 2.4, 0.62, SODIUM, DARK, PI / 2); k.use(ALARM); k.at(0, 4.95, 0); k.box(0.3, 0.3, 0.3, 0.08, 1); k.pop();
}

// ---------------------------------------------------------------- 2 the road between the mains
/** metres from the road edge to the middle of a main, its height, its size; every how many samples a valve stands */
export const MAIN = { off: 2.75, y: 0.62, r: 0.92, every: 25 };
const CROSSINGS = [0.27, 0.6], SWAP = 9;
export interface Stretch { e: number; a: number; b: number }
/** runs of samples on which a main has room beside the high road (e = 1 left, −1 right) */
export function mainsOf(td: TrackData, swaps: number[]): Stretch[] {
  const D = pathOf(td, 'deck'), free = clearing(td, D), out: Stretch[] = []; for (const e of [1, -1]) { let from = -1; for (let i = 8; i <= D.length - 8; i += 2) { const s = D[i], p = beside(s, -e * (s.hw + MAIN.off)), ok = i < D.length - 9 && free(v3(p.x, s.y + s.ramp + e * (s.hw + MAIN.off) * s.bank, p.z), 2.4) && !swaps.some(w => Math.abs(i - w) < SWAP); if (ok && from < 0) from = i; if (!ok && from >= 0) { if (i - from > 12) out.push({ e, a: from, b: i - 2 }); from = -1; } } } return out;
}
export const swapsOf = (td: TrackData): number[] => { const D = pathOf(td, 'deck'), free = clearing(td, D); return CROSSINGS.map(t => Math.round(t * (D.length - 1))).map(w => { for (let d = 0; d < 60; d++) for (const i of [w + d, w - d]) { let ok = true; for (let j = i - SWAP; j <= i + SWAP && ok; j += 3) for (const e of [1, -1]) { const s = D[j], p = s && beside(s, -e * (s.hw + MAIN.off)); if (!s || !p || !free(v3(p.x, s.y + s.ramp, p.z), 2.6)) ok = false; } if (ok) return i; } return -1; }).filter(i => i > 0); };
/** a valve as high as a house on the main. +x = away from the road when `e` = 1 */
function valve(k: Works, e: number, n: number): Spout[] {
  const m = [RUST, OLIVE, CREAM][n % 3], y = MAIN.y; k.at(0, y, 0); k.use(m); k.turn([[-2, 0.92], [-2, 1.36], [-1.74, 1.36], [-1.6, 1.02], [-1.15, 1.5], [-0.4, 1.86], [0.4, 1.86], [1.15, 1.5], [1.6, 1.02], [1.74, 1.36], [2, 1.36], [2, 0.92]], 30, 0.08); if (k.fine) for (const a of [-1.74, 1.74]) k.boltRing(1.2, a, 16, 0.07, a < 0 ? 1 : -1); k.pop();
  k.use(m); k.up(0, y + 1.6, 0); k.turn([[0, 1.05], [0.32, 1.2], [0.6, 1.2], [0.6, 0.72], [1.9, 0.55], [1.9, 0.92], [2.15, 0.92], [2.15, 0.2]], 24, 0.04); k.pop(); k.use(YELLOW); for (const z of [-0.5, 0.5]) k.beam(v3(0, y + 3.6, z), v3(0, y + 5.4, z * 0.8), 0.16, 0.24); k.use(PIPE); k.bar(v3(0, y + 3.4, 0), v3(0, y + 6.2, 0), 0.11, 9); wheel(k, v3(0, y + 5.7, 0), v3(0, 1, 0), 1.3);
  // a stand on brackets round its outer side
  k.use(DARK); k.at(e * 2.5, y + 2.2, 0); k.box(1.5, 0.08, 5.2, 0.02, 1); k.pop(); k.rail([v3(e * 1.8, y + 2.24, -2.6), v3(e * 3.2, y + 2.24, -2.6), v3(e * 3.2, y + 2.24, 2.6), v3(e * 1.8, y + 2.24, 2.6)], 1.05, YELLOW); k.use(IRON); for (const z of [-2.2, 0, 2.2]) k.beam(v3(e * 1.2, y - 0.4, z), v3(e * 3.1, y + 2.1, z), 0.13); k.ladder(e * 3.35, y - 2.6, 1.6, 4.9, e > 0 ? PI / 2 : -PI / 2, YELLOW);
  // the stack its steam leaves by
  k.line([v3(e * 0.4, y + 1.2, -1.1), v3(e * 2.1, y + 1.2, -1.1), v3(e * 2.1, y + 10.4, -1.1), v3(e * 3.4, y + 11.9, -1.1)], 0.3, PIPE, 0.9, 3); k.use(BLACK); k.aim(v3(e * 3.5, y + 12, -1.1), v3(e, 1.15, 0)); k.turn([[-0.5, 0.3], [-0.5, 0.52], [0.2, 0.42], [0.2, 0.3]], 14, 0.03); k.pop(); k.lamp(e * 2.1, y + 7.2, 1.9, 0.5, n % 3 ? WARM : ALARM, DARK, 0);
  const tip = v3(e * 3.8, y + 12.4, -1.1), beat = { period: 6.6, phase: (n * 0.83) % 1, duty: 0.3 }; return [{ at: tip, way: v3(e * 9, 10, 0), from: 0.5, to: 5.6, n: 20, life: 2.6, seed: h2(n, 3), thick: 0.6, beat, wild: 1.4 }, { at: tip, way: v3(e * 1.6, 3.4, 0), from: 0.25, to: 1.7, n: 6, life: 2.4, seed: h2(n, 5), thick: 0.34, wild: 0.5 }];
}

// ---------------------------------------------------------------- 3 the gorge of frozen condensate
export const gorgeOf = (td: TrackData): [number, number] | null => { const S = pathOf(td, 'gorge'); let a = 0; while (a < S.length && !S[a].canyon) a++; let b = a; while (b < S.length && S[b].canyon) b++; return b > a + 60 ? [a + 8, b - 9] : null; };
export const FALLS = 13, SPANS = 6;
const smoothTip = (t: number) => { const k = Math.max(0, Math.min(1, (t - 0.55) / 0.45)); return k * k; };
/** strands that ran down the drawn wall from its rim, and tongues along its foot; +e = left */
export function cascade(S: Sample[], i: number, e: number, home: THREE.Matrix4, faceAt: (s: Sample, side: number) => Float32Array | undefined, seed: number, fine: boolean): { list: Strand[]; rim: number; far: number } | null {
  const face = faceAt(S[i], -e); if (!face || face.length < 4) return null; const D = dice(seed), rim = Math.min(26, face[face.length - 1]), far = face[face.length - 2], N = fine ? 27 : 9, list: Strand[] = []; if (rim < 6) return null;
  const own = (z: number) => faceAt(S[Math.max(0, Math.min(S.length - 1, Math.round(i + z / 2)))], -e) ?? face, at = (z: number, x: number, y: number) => { const j = Math.max(0, Math.min(S.length - 2, Math.floor(i + z / 2))), f = Math.max(0, Math.min(1, i + z / 2 - j)); return section(home, S, j)(x, y).lerp(section(home, S, j + 1)(x, y), f); };
  for (let c = 0; c < N; c++) { const u = (c + 0.5) / N * 2 - 1 + (D() - 0.5) * 0.14, z = 9.5 * u * (0.75 + 0.25 * Math.abs(u)), mid = 1 - u * u * 0.72, top = rim * (0.6 + 0.38 * mid * (0.7 + 0.3 * D())), low = c % 5 === 3 ? top * (0.25 + 0.3 * D()) : 0.05, fat = (0.4 + 0.75 * D() ** 1.4) * (0.55 + 0.45 * mid), J = fine ? 24 : 9, pts: V[] = [], r: number[] = []; for (let j = 0; j <= J; j++) { const t = j / J, y = top + (low - top) * t, face = own(z), tip = low > 1 ? 1 - smoothTip(t) : 1, w = Math.max(0.01, fat * (0.3 + 0.7 * t ** 0.7) * tip * (1 + 0.13 * Math.sin(t * 15 + c) + 0.07 * Math.sin(t * 47 + c * 3) + 0.05 * Math.sin(t * 83))); pts.push(at(z + 0.45 * Math.sin(t * 3 + c * 2) * t, e * (S[i].hw + Math.max(w * 1.2 + 0.12, reach(face, y) - w * 0.3)), y)); r.push(w); } list.push({ pts, r, seed: D() }); }
  // icicles along its lips, a crust that crept out along the foot
  for (let c = 0; c < (fine ? 34 : 8); c++) { const u = D() * 2 - 1, y = rim * (0.35 + 0.5 * D()) * (1 - 0.4 * u * u), p = at(u * 9.5, e * (S[i].hw + Math.max(0.5, reach(own(u * 9.5), y) - 0.55)), y); list.push(drip(p, v3(0, -(0.5 + 1.9 * D() ** 2), 0), 0.07 + 0.1 * D(), D(), fine ? 7 : 4, 0.5)); }
  for (let c = 0; c < (fine ? 15 : 5); c++) { const z = (D() + D() - 1) * 11.5, w = 0.2 + 0.42 * D(), L = 1.4 + 2.4 * D(), x = e * (S[i].hw + w * 1.2 + 0.14); list.push({ pts: [0, 0.2, 0.5, 0.8, 1].map(t => at(z + (t - 0.5) * L, x, w * 0.26)), r: [0.02, w * 0.75, w, w * 0.7, 0.02], seed: D() }); }
  return { list, rim, far };
}

// ---------------------------------------------------------------- 4 the pump room
export const pumpRun = (td: TrackData): [number, number] | null => { const r = roofedRun(pathOf(td, 'mine')); return td.def.id === 'methane' && r ? [r[0] + 5, r[1] - 5] : null; };
/** every how many samples a pump stands, metres from the road edge to its middle, height of its shaft, throw of its cranks, turns in rad/s */
export const PUMP = { every: 24, off: 1.86, shaft: 4.5, throw: 0.36, speed: 2.3 };
const BARRELS = [-2.1, 0, 2.1];
/** what stands still: bed, barrels, frame, manifold. +x = towards the road */
function pumpBed(k: Works, n: number) {
  const m = [OLIVE, RUST, DRAB][n % 3]; k.use(STONE); k.block(0, -0.6, 0, 2.5, 1, 9, 0.12); k.use(DARK); k.block(0, 0.4, 0, 2.1, 0.22, 8.4, 0.04);
  for (const z of BARRELS) { k.use(m); k.up(0, 0.6, z); k.turn([[0, 0.74], [0.24, 0.74], [0.24, 0.52], [1.45, 0.52], [1.45, 0.72], [1.68, 0.72], [1.68, 0.34], [1.9, 0.34], [1.9, 0.16]], 22, 0.04); if (k.fine) k.boltRing(0.62, 1.68, 10, 0.05); k.pop(); k.use(PIPE); k.bar(v3(-0.3, 1.3, z), v3(-1, 1.3, z), 0.2, 9); }
  k.use(m); for (const z of [-3.4, -1.05, 1.05, 3.4]) { for (const x of [-1, 1]) k.beam(v3(x * 0.92, 0.6, z), v3(x * 0.3, PUMP.shaft - 0.2, z), 0.24, 0.3); k.block(0, PUMP.shaft - 0.42, z, 0.95, 0.84, 0.5, 0.08); if (k.fine) { k.use(YELLOW); k.block(0, PUMP.shaft + 0.42, z, 0.5, 0.12, 0.52, 0.03); k.use(m); } }
  k.use(CREAM); k.tube([v3(-1, 1.3, -4.4), v3(-1, 1.3, 4.4)], 0.36, 12); for (const z of [-3.6, -1.05, 1.05, 3.6]) collar(k, v3(-1, 1.3, z), v3(0, 0, 1), 0.36, RUST2, 0.12); k.up(-0.9, 1.6, 4); k.use(RUST); k.turn([[0, 0.3], [0.3, 0.55], [1.2, 0.55], [1.6, 0.3], [1.7, 0.01]], 18, 0.08); k.pop(); k.use(YELLOW); k.rail([v3(1.22, 0.42, -4.3), v3(1.22, 0.42, 4.3)], 1, YELLOW);
}
/** what turns: shaft, three cranks, two flywheels, round +z */
function crank(k: Works) {
  k.use(STEEL); k.bar(v3(0, 0, -4.15), v3(0, 0, 4.15), 0.14, 10); for (const [i, z] of BARRELS.entries()) { const a = (i * 2 * PI) / 3; k.use(PIPE); k.at(Math.cos(a) * PUMP.throw, Math.sin(a) * PUMP.throw, z); k.turn([[-0.16, 0.01], [-0.16, 0.3], [0.16, 0.3], [0.16, 0.01]], 20, 0.02); k.pop(); k.use(IRON); for (const d of [-0.3, 0.3]) { k.at(Math.cos(a) * PUMP.throw * 0.5, Math.sin(a) * PUMP.throw * 0.5, z + d, 0, 0, a); k.box(0.95, 0.42, 0.14, 0.05, 1); k.pop(); } }
  for (const z of [-3.95, 3.95]) { k.use(RUST); k.at(0, 0, z); k.turn([[-0.13, 0.96], [-0.13, 1.16], [0.13, 1.16], [0.13, 0.96]], 40, 0.03); k.turn([[-0.2, 0.01], [-0.2, 0.26], [0.2, 0.26], [0.2, 0.01]], 18, 0.03); for (let i = 0; i < 6; i++) { const a = (i * PI) / 3; k.beam(v3(Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0), v3(Math.cos(a) * 1, Math.sin(a) * 1, 0), 0.12, 0.16); } k.use(YELLOW); k.at(0.72, 0.5, 0.15); k.box(0.34, 0.16, 0.03, 0.01, 1); k.pop(); k.pop(); }
}
/** a plunger with the slotted yoke its crank slides in: it only moves up and down */
function plunger(k: Works) { k.use(STEEL); k.bar(v3(0, -PUMP.shaft + 1.75, 0), v3(0, -0.4, 0), 0.13, 10); k.use(RUST2); for (const y of [-0.4, 0.4]) { k.at(0, y, 0); k.box(1.25, 0.16, 0.26, 0.04, 1); k.pop(); } for (const x of [-0.56, 0.56]) { k.at(x, 0, 0); k.box(0.14, 0.72, 0.26, 0.03, 1); k.pop(); } }

// ---------------------------------------------------------------- 5 the settlement in the lake
/** The course drives over two lakes of methane. The settlement stands in the one behind the cavern, on its left: sample it lies beside, metres from the road edge to its middle. */
export const HOMES = { at: 2236, off: 40, size: 1.3 };
export interface Lake { from: number; to: number; level: number }
export const lakesOf = (td: TrackData): Lake[] => { const S = td.main.samples, out: Lake[] = []; let a = -1; for (let i = 0; i <= S.length; i++) { const on = i < S.length && !!S[i].lake; if (on && a < 0) a = i; if (!on && a >= 0) { out.push({ from: a, to: i - 1, level: (S[a].lakeY ?? S[a].y) - 0.22 }); a = -1; } } return out; };
export const homesAt = (td: TrackData): { s: Sample; lake: Lake } | null => { if (td.def.id !== 'methane') return null; const lake = lakesOf(td).find(l => l.from < HOMES.at && l.to > HOMES.at); return lake ? { s: td.main.samples[HOMES.at], lake } : null; };
/** a cabin with a barrel roof, 9 m long. Origin in the middle of its floor. `lit` = somebody left the light on */
function cabin(k: Works, n: number, lit: boolean) {
  const W = 2.75, H = 2.1, L = 4.6, half = (g: number): [number, number][] => [[-W - g, -0.1], [W + g, -0.1], ...Array.from({ length: 13 }, (_, i): [number, number] => { const a = (i / 12) * PI; return [Math.cos(a) * (W + g), H + Math.sin(a) * (W * 0.86 + g)]; })], skin = ROOF[n % 3];
  k.use(skin); k.extrude(half(0), -L, L, 0.05, 0.05); k.use(n % 2 ? RUST2 : BLACK); for (let i = 0; i <= 5; i++) { const z = -L + (i * 2 * L) / 5; k.extrude(half(0.09), z - 0.09, z + 0.09, 0.02, 0.02); }
  for (const e of [-1, 1]) for (const z of [-2.8, 0, 2.8]) { k.aim(v3(e * (W + 0.06), 1.35, z), v3(e, 0, 0)); k.use(BLACK); k.torus(0.52, 0.09, 0, 20, 6); k.use(lit && z === 0 ? WARM : PANE); k.turn([[-0.02, 0.01], [-0.02, 0.5]], 18, 0); k.pop(); }
  for (const e of [-1, 1]) { k.use(BLACK); k.at(e * 0.7, 1.05, e * (L + 0.05)); k.box(1.15, 2.15, 0.12, 0.05, 1); k.pop(); k.use(IRON); k.at(e * 0.7 + 0.35, 1.05, e * (L + 0.14)); k.box(0.08, 0.3, 0.08, 0.02, 1); k.pop(); }
  k.use(RUST); k.up(1.1, H + W * 0.7, -2.2); k.turn([[0, 0.24], [1.5, 0.24], [1.5, 0.42], [1.72, 0.42], [1.95, 0.05]], 12, 0.03); k.pop(); k.use(PIPE); k.tube([v3(-W - 0.2, 0.2, -3.6), v3(-W - 0.2, 2.2, -3.6), v3(-W * 0.6, H + W * 0.75, -3.6), v3(0.4, H + W * 0.9, -3.6)], 0.1, 7); for (const x of [-1, 1]) for (const z of [-3.6, 0, 3.6]) { k.use(PLANK2); k.bar(v3(x * 2.2, -4.4, z), v3(x * 2.2, 0, z), 0.17, 7); }
}
/** a suit for bad air on its hook: a hood with one round pane, a hose, boots. Origin = the hook */
function suit(k: Works, x: number, y: number, z: number, yaw: number, n: number) {
  const m = SUIT[n % 3]; k.at(x, y, z, 0.04 * Math.sin(n * 3), yaw, 0.05 * Math.sin(n * 5)); k.use(IRON); k.bar(v3(0, 0, 0), v3(0, -0.12, 0), 0.02, 5); k.use(m); k.at(0, -0.34, 0.02); k.turn([[-0.2, 0.06], [-0.16, 0.2], [0, 0.235], [0.14, 0.2], [0.2, 0.08]], 14, 0.05); k.pop(); k.use(BLACK); k.at(0, -0.33, 0.2); k.torus(0.13, 0.026, 0, 16, 6); k.use(PANE); k.turn([[0.01, 0.01], [0.01, 0.125]], 14, 0); k.pop();
  k.use(m); k.up(0, -1.42, 0); k.turn([[0, 0.17], [0.1, 0.25], [0.55, 0.22], [0.86, 0.28], [0.96, 0.1]], 12, 0.06, { mod: (t, _a, r) => r * (1 - 0.24 * Math.abs(Math.sin(t))) }); k.pop(); for (const e of [-1, 1]) { k.use(m); k.tube([v3(e * 0.24, -0.56, 0), v3(e * 0.33, -0.95, 0.03), v3(e * 0.3, -1.3, 0.07)], t => 0.1 - 0.03 * t, 8); k.tube([v3(e * 0.11, -1.36, 0), v3(e * 0.12, -1.8, 0.02)], 0.105, 8); k.use(BLACK); k.at(e * 0.12, -1.86, 0.06); k.box(0.16, 0.16, 0.32, 0.05, 1); k.pop(); k.at(e * 0.3, -1.36, 0.08); k.box(0.1, 0.17, 0.07, 0.03, 1); k.pop(); } k.use(DARK); k.tube([v3(0.05, -0.5, 0.24), v3(0.2, -0.8, 0.27), v3(0.12, -1.1, 0.2)], 0.035, 6); k.pop();
}

// ---------------------------------------------------------------- 6 trains of capsules along the straight
/** samples before the line, samples between two capsules, metres from the road edge to their middle, height of the middle over the road */
export const CAPSULES = { from: 74, to: 212, every: 17, off: 13.5, y: 6.4 };
const CAP = { long: 4.9, r: 2.95, open: 0.92 };
const hull = (grow = 0): [number, number][] => [[-CAP.long - 1.5 - grow, 0.5], [-CAP.long - 1.25 - grow, 1.5 + grow], [-CAP.long, CAP.r + grow], [CAP.long, CAP.r + grow], [CAP.long + 1.25 + grow, 1.5 + grow], [CAP.long + 1.5 + grow, 0.5]];
/** A capsule lies along the road, its long window faces it (+x · d). People sit in two rows behind the pane. */
function capsule(k: Works, g: Works, d: number, n: number, ground: number) {
  const m = [CREAM, OLIVE, DRAB][n % 3], mid = d > 0 ? 0.1 : PI - 0.1, a0 = mid + CAP.open, a1 = mid + 2 * PI - CAP.open; k.use(m); k.turn(hull(), 44, 0.5, { t0: a0, t1: a1, maxLen: 2.4 }); k.use(BLACK); k.turn(hull(-0.12).reverse(), 30, 0.4, { t0: a0, t1: a1 }); for (const e of [-1, 1]) { k.use(m); k.turn([[e * (CAP.long + 0.35), 2.62], [e * (CAP.long + 1.25), 1.5], [e * (CAP.long + 1.5), 0.01]].map(q => q as [number, number]).sort((p, q) => (e > 0 ? 1 : -1) * (p[0] - q[0]) * e || 0), 34, 0.3); }
  for (const z of [-CAP.long, -CAP.long / 2, 0, CAP.long / 2, CAP.long]) { k.use(z % CAP.long ? RUST2 : RUST); k.at(0, 0, z); k.turn([[-0.1, CAP.r - 0.02], [-0.1, CAP.r + 0.14], [0.1, CAP.r + 0.14], [0.1, CAP.r - 0.02]], 44, 0.03); k.pop(); }
  for (const a of [a0, a1]) { const x = Math.cos(a) * (CAP.r + 0.02), y = Math.sin(a) * (CAP.r + 0.02); k.use(RUST); k.beam(v3(x, y, -CAP.long), v3(x, y, CAP.long), 0.2, 0.26); } g.use(PANE); g.turn([[-CAP.long, CAP.r - 0.05], [CAP.long, CAP.r - 0.05]], 40, 0, { t0: mid - CAP.open, t1: mid + CAP.open, maxLen: 2.45 });
  // floor, two steps of seats, a strip of light on the back wall
  k.use(DARK); k.block(0, -1.72, 0, 4.2, 0.12, CAP.long * 2, 0.02); k.block(-d * 1, -1.6, 0, 2, 0.5, CAP.long * 2 - 0.2, 0.03); k.use(SEAT); for (const [x, y] of [[d * 0.85, -1.6], [-d * 0.85, -1.1]]) { k.block(x, y + 0.3, 0, 0.55, 0.14, CAP.long * 1.8, 0.04); k.block(x - d * 0.32, y + 0.4, 0, 0.12, 0.6, CAP.long * 1.8, 0.04); } k.use(WARM); for (const z of [-3.4, -1.15, 1.15, 3.4]) k.block(-d * 2.35, 0.55, z, 0.12, 0.8, 1.5, 0.04); k.block(d * 0.5, 2.5, 0, 0.34, 0.07, CAP.long * 1.6, 0.02);
  for (let i = 0; i < 8; i++) for (const [x, y, r] of [[d * 0.85, -1.18, 0], [-d * 0.85, -0.68, 1]]) if (h2(i + n * 9, r) > 0.16) k.crew(x, y, -CAP.long * 0.82 + (i * CAP.long * 1.64) / 7, d > 0 ? PI / 2 : -PI / 2, h2(i, n + r * 3) > 0.8);
  // it stands on two pairs of legs, a stair leads to the hatch at its back
  k.use(IRON); for (const z of [-3.4, 3.4]) { k.truss(v3(-1.9, ground - 0.5, z), v3(-1.2, -2.6, z), 0.7, 0.7, 0.09, 4, IRON, IRON); k.truss(v3(1.9, ground - 0.5, z), v3(1.2, -2.6, z), 0.7, 0.7, 0.09, 4, IRON, IRON); k.use(STONE); for (const x of [-1.9, 1.9]) k.block(x, ground - 1.2, z, 1.6, 1.3, 1.6, 0.08); k.use(RUST); k.block(0, -3.1, z, 3.6, 0.4, 0.9, 0.06); }
  k.use(BLACK); k.at(-d * (CAP.r + 0.05), -0.55, 0); k.box(0.2, 2.1, 1.25, 0.1, 1); k.pop(); if (k.fine) wheel(k, v3(-d * (CAP.r + 0.22), -0.5, 0), v3(-d, 0, 0), 0.3); const rise = Math.max(1, -1.72 - ground), steps = Math.max(4, Math.round(rise / 0.2)); k.stairs(-d * (CAP.r + 1.4 + steps * 0.28), ground, 0, (d * PI) / 2, 1.2, steps, rise / steps, 0.28, DARK);
}

// ---------------------------------------------------------------- the course
export function derbyPlaces(td: TrackData): Place[] {
  const h = homesAt(td); if (!h) return []; const M = td.main.samples, N = M.length, out: Place[] = [], e = M[h.lake.from - 14]; for (const a of [-66, -22, 22, 66]) out.push({ ...beside(h.s, -(h.s.hw + HOMES.off), a), r: 44 }); out.push({ ...beside(e, -(e.hw + 8.2)), r: 11 });
  for (let i = CAPSULES.from; i < CAPSULES.to; i += CAPSULES.every) for (const e of [-1, 1]) out.push({ ...beside(M[N - i], e * (M[N - i].hw + CAPSULES.off)), r: 11 }); return out;
}
interface Mover { turn: THREE.Object3D; rods: THREE.Object3D[]; at: V; phase: number }
export class Gasspeicher extends CourseSet {
  private readonly pumps: Mover[] = [];
  constructor(o: Input) {
    super(o, 'Methan-Derby'); const { td, heightAt } = o, S = td.main.samples, q = this.q, fine = q >= 0.6, next = o.dust, G = this.group;
    const lit = this.keep(lampLit(o.skins.solid, 'beacon', 'Gasspeicher bei Lampenlicht')), pale = this.keep(resinSkin('pale')), steam = this.keep(plumeSkin({ tint: [0.88, 0.88, 0.8], drift: 4 }, 'Ventildampf')), haze = this.keep(plumeSkin({ tint: [0.4, 0.5, 0.2], drift: 2 }, 'Methandunst')), rime = this.keep(rimeSkin()), cold = this.keep(plumeSkin({ tint: [0.74, 0.78, 0.72], drift: 1.5 }, 'Kältenebel'));
    const air = (g: THREE.BufferGeometry, m: THREE.Material, to: THREE.Object3D, name: string, order = 5) => { const x = new THREE.Mesh(this.keep(g), m); x.name = name; x.renderOrder = order; x.castShadow = x.receiveShadow = false; to.add(x); return x; };
    const blow = (list: Spout[], m: THREE.Material, to: THREE.Object3D, name: string) => { if (next && list.length) air(spoutGeometry(list), m, to, name); };
    const place = (p: Piece, to: THREE.Object3D, name: string, light?: Lamp[]) => { if (light?.length) { this.solid(bakeLamps(p.solid, light), lit, to, name); if (p.cloth) this.solid(p.cloth, o.skins.cloth, to, name); } else this.put(p, to, name); };
    const into = (f: THREE.Object3D, list: Lamp[]): Lamp[] => { f.updateMatrixWorld(true); const back = f.matrixWorld.clone().invert(); return list.map(l => ({ ...l, p: l.p.clone().applyMatrix4(back) })); };

    // 1. the cavern
    const cave = cavernRun(td); if (cave) {
      const [a, b] = cave, free = clearing(td, S), skin = this.keep(blisterSkin()), shine = this.keep(seepLight()), tar = this.keep(resinSkin('tar')), glow: Lamp[] = [], mist: Spout[] = [], sheet = (g: THREE.BufferGeometry, name: string) => { if (next) air(g, shine, G, name, 4); else g.dispose(); };
      CARPETS.forEach(([t, side, ang, size, tone], n) => {
        const i = Math.round(a + (b - a) * t), c = carpet(S, i, side, ang, size, tone, 2100 + n, Math.round((fine ? 230 : 70) * size), o.swell), keep = c.list.filter(l => free(c.root.clone().add(l.p), 1.4)); if (keep.length < 8) return;
        const m = this.solid(blisterGeometry(keep, fine ? 13 : 8, fine ? 7 : 4), skin, G, 'Leuchtblasen'); m.position.copy(c.root); m.castShadow = false; const seed = n * 3 + tone, R = c.wide * 2.5; sheet(glowPatch(S, i, side, ang, R, seed, o), 'Blasenschein'); if (ang < 1) sheet(glowPatch(S, i, side, ang, R * 1.1, seed, o, true), 'Pistenschein');
        glow.push({ p: c.root.clone().addScaledVector(c.out, 3.2), c: gasColour(tone), k: 74 * size }); if (ang < 0.2) mist.push({ at: c.root.clone().addScaledVector(c.out, 1.6), way: c.out.clone().multiplyScalar(7).add(v3(0, 4.5, 0)), from: 1.4, to: 6.5, n: 9, life: 8, seed: h2(n, 2), thick: 0.2, wild: 2.6 });
      });
      for (const [n, list] of resinOf(S, cave, free, o.swell, fine).entries()) { const root = list[0].pts[0].clone(); for (const s of list) for (const p of s.pts) p.sub(root); this.solid(strandGeometry(list, fine ? 9 : 6), tar, G, 'Harz').position.copy(root); void n; }
      blow(mist, haze, G, 'Grubengas'); const spots: { i: number; x: number; r: number; c: RGB; beat: boolean }[] = [];
      WELLS.forEach((t, n) => {
        const i = Math.round(a + (b - a) * t), side = n % 2 ? 1 : -1, s = S[i], lat = s.hw + 1.75, f = this.frame(s, side * lat, 0, -side * lat * s.bank); f.rotation.y += side > 0 ? 0 : PI; f.updateMatrixWorld(true); if (!free(f.position.clone().add(v3(0, 3, 0)), 2)) { f.removeFromParent(); return; }
        const back = f.matrixWorld.clone().invert(), climb = [v3(0, 4.55, 0), v3(-0.6, 5.2, 0)]; for (let c = 0; c <= 12; c++) climb.push(vaultAt(S, i, side, 0, angleAt(s, s.hw + 1.1) + c * 0.07, 0.55, o.swell).applyMatrix4(back)); const k = new Works(q, dice(2400 + n)); wellHead(k, climb, n); const own: Lamp = { p: v3(0.7, 4.8, 2.4).applyMatrix4(f.matrixWorld), c: [1, 0.66, 0.32], k: 26 }; glow.push(own); place(done(k), f, 'Bohrkopf', into(f, glow)); spots.push({ i, x: -side * (s.hw - 4), r: 11, c: [0.42, 0.21, 0.055], beat: false });
      });
      if (next && spots.length) air(pools(S, spots), this.keep(poolSkin()), G, 'Lampenschein', 3);
      // two service pipes along the foot of the left wall
      for (let i = a + 4, n = 0; i < b - 4; i += 30, n++) { const to = Math.min(b - 4, i + 30), f = this.frame(S[(i + to) >> 1]); f.updateMatrixWorld(true); const k = new Works(q, dice(2450 + n)); for (const [off, y, r, m] of [[2.55, 0.75, 0.34, LAGGING], [2.75, 1.5, 0.2, RUST]] as [number, number, number, Mat][]) { let run: V[] = []; const flush = () => { if (run.length > 1) { k.use(m); k.tube(run, r, 10, { cap: false }); for (let c = 0; c + 1 < run.length; c += 2) { collar(k, run[c].clone().lerp(run[c + 1], 0.5), run[c + 1].clone().sub(run[c]), r, RUST2, 0.09); if (r > 0.3) { k.use(IRON); k.at(run[c].x, run[c].y - 0.6, run[c].z); k.box(0.7, 0.5, 0.35, 0.04, 1); k.pop(); } } } run = []; }; for (let j = i; j <= to; j += 5) { const s = S[j], w = beside(s, -(s.hw + off)); if (free(v3(w.x, s.y + 1, w.z), 1.2)) run.push(section(f.matrixWorld, S, j)(s.hw + off, y)); else flush(); } flush(); } const p = done(k); if (p.solid.attributes.position.count) place(p, f, 'Grubenleitung', into(f, glow).filter(l => l.p.length() < 110)); else { p.solid.dispose(); f.removeFromParent(); } }
    }

    // 2. the high road between the mains
    const D = pathOf(td, 'deck'); if (D.length) {
      const swaps = swapsOf(td), runs = mainsOf(td, swaps), vents: Spout[] = [], ice: Strand[] = []; let n = 0;
      for (const { e, a, b } of runs) for (let i = a; i < b; i += 28, n++) {
        const to = b - i < 40 ? b : i + 28, s0 = D[(i + to) >> 1], f = this.frame(s0); f.updateMatrixWorld(true); const k = new Works(q, dice(2500 + n)), pts: V[] = [], X = (s: Sample) => e * (s.hw + MAIN.off); for (let j = i; j < to; j += 4) pts.push(section(f.matrixWorld, D, j)(X(D[j]), MAIN.y)); pts.push(section(f.matrixWorld, D, to)(X(D[to]), MAIN.y)); k.use(e > 0 ? LAGGING : CREAM); k.tube(pts, MAIN.r, 20, { cap: i === a || to === b });
        for (let c = 0; c + 1 < pts.length; c++) { const d = pts[c + 1].clone().sub(pts[c]); collar(k, pts[c].clone().lerp(pts[c + 1], 0.5), d, MAIN.r, e > 0 ? RUST : PIPE, 0.1); k.use(IRON); const j = Math.min(to, i + c * 4), P = section(f.matrixWorld, D, j); k.beam(P(e * (D[j].hw + 0.7), -0.62), P(e * (D[j].hw + 3.9), -0.42), 0.32, 0.42); k.beam(P(e * (D[j].hw + 3.6), -0.5), P(e * (D[j].hw + 0.7), -2.2), 0.16, 0.2); }
        k.use(e > 0 ? PIPE : RUST); k.tube(pts.map((_, c) => { const j = Math.min(to, i + c * 4); return section(f.matrixWorld, D, j)(e * (D[j].hw + MAIN.off + 1.35), MAIN.y - 0.5); }), 0.24, 9, { cap: false }); this.put(done(k), f, 'Hauptleitung');
        if (e < 0) for (let c = 0; c < (fine ? 30 : 9); c++) { const u = h2(c, n) * (to - i), j = Math.floor(i + u), s = D[j], x = -(s.hw + MAIN.off + (h2(c, n + 40) - 0.5) * 1.1), p = section(new THREE.Matrix4(), D, j)(x, MAIN.y - MAIN.r * 0.82); p.x += s.tx * (u % 1) * 2; p.z += s.tz * (u % 1) * 2; ice.push(drip(p, v3(0, -(0.35 + 1.5 * h2(c, n + 80) ** 2), 0), 0.08 + 0.09 * h2(c, n + 5), h2(c, n + 7), fine ? 6 : 4, 0.4)); }
        if (to === b) break;
      }
      let count = 0; for (let i = 18; i < D.length - 18; i += MAIN.every) { const e = count % 2 ? 1 : -1, s = D[i]; count++; if (!runs.some(r => r.e === e && r.a < i - 4 && r.b > i + 4)) continue; const x = e * (s.hw + MAIN.off), f = this.frame(s, -x, 0, x * s.bank), k = new Works(q, dice(2560 + i)); f.updateMatrixWorld(true); const list = valve(k, e, count); this.put(done(k), f, 'Dampfventil'); for (const v of list) vents.push({ ...v, at: v.at.clone().applyMatrix4(f.matrixWorld), way: v.way.clone().transformDirection(f.matrixWorld).multiplyScalar(v.way.length()) }); }
      // both mains change sides over the road: two arches that cross like an X
      for (const [w, i] of swaps.entries()) { const f = this.frame(D[i]); f.updateMatrixWorld(true); const k = new Works(q, dice(2600 + w)); for (const [e, high, m] of [[1, 18.6, LAGGING], [-1, 21, CREAM]] as [number, number, Mat][]) { const A = section(f.matrixWorld, D, i - SWAP), B = section(f.matrixWorld, D, i + SWAP), A2 = section(f.matrixWorld, D, i - 5), B2 = section(f.matrixWorld, D, i + 5), x = (s: Sample) => s.hw + MAIN.off, y = MAIN.y; k.line([A(e * x(D[i - SWAP]), y), A2(e * x(D[i - 5]), y), A2(e * x(D[i - 5]), high), B2(-e * x(D[i + 5]), high), B2(-e * x(D[i + 5]), y), B(-e * x(D[i + SWAP]), y)], MAIN.r, m, 2.4, 6); for (const [P, side, j] of [[A2, e, i - 5], [B2, -e, i + 5]] as [typeof A2, number, number][]) { const l = side * (x(D[j]) + 1.9), foot = P(l, -1.4), top = P(l, high - 1.2); k.truss(foot, top, 1.1, 1.1, 0.11, 9, YELLOW, DARK); k.use(ALARM); const p = P(l, high + 0.2); k.at(p.x, p.y, p.z); k.box(0.42, 0.42, 0.42, 0.1, 1); k.pop(); } } this.put(done(k), f, 'Leitungskreuz'); }
      blow(vents, steam, G, 'Ventildampf'); if (ice.length) { const root = ice[0].pts[0].clone(); for (const s of ice) for (const p of s.pts) p.sub(root); this.solid(strandGeometry(ice, fine ? 6 : 4), pale, G, 'Leitungseis').position.copy(root); }
    }

    // 3. the gorge
    const K = pathOf(td, 'gorge'), gorge = gorgeOf(td); if (gorge) {
      const [a, b] = gorge, face = overRoad(o.faceOf), fog: Spout[] = [];
      for (let n = 0; n < FALLS; n++) { const i = Math.round(a + 14 + ((b - a - 28) * (n + 0.15 + 0.5 * h2(n, 61))) / FALLS), e = n % 2 ? 1 : -1, s = K[i], f = this.frame(s); f.updateMatrixWorld(true); const c = cascade(K, i, e, f.matrixWorld, face, 2700 + n, fine); if (!c) { f.removeFromParent(); continue; } this.solid(strandGeometry(c.list, fine ? 9 : 6), pale, f, 'Kondensatfall');
        const k = new Works(q, dice(2740 + n)), P = section(f.matrixWorld, K, i), x = e * (s.hw + c.far), y = c.rim, lip = P(x - e * 1.1, y + 1.5); k.line([P(x + e * 13, y + 4.6), P(x + e * 6, y + 3.6), P(x + e * 2.2, y + 2.1), lip], 0.72, n % 3 ? RUST : LAGGING, 1.6, 4); for (let j = 0; j < 7; j++) { const t = (j / 7) * 2 * PI, r = v3(0, Math.sin(t), Math.cos(t)); k.use(RUST2); k.beam(lip.clone().addScaledVector(r, 0.72), lip.clone().addScaledVector(r, 1.15 + 0.35 * h2(j, n)).add(v3(-e * (0.5 + 0.5 * h2(n, j)), 0, 0)), 0.07, 0.5); } k.use(IRON); for (const u of [3, 9]) k.beam(P(x + e * u, y - 1.4), P(x + e * u, y + 2 + u * 0.22), 0.34); k.lamp(lip.x + e * 1.6, lip.y + 1.7, lip.z + 1.6, 0.6, n % 3 ? WARM : ALARM, DARK, 0); this.put(done(k), f, 'Leckrohr'); fog.push({ at: P(e * (s.hw + 1.4), y * 0.8).applyMatrix4(f.matrixWorld), way: v3(0, -y * 0.72, 0), from: 1, to: 5, n: 9, life: 5, seed: h2(n, 6), thick: 0.24, wild: 2.2 }); }
      for (let n = 0; n < SPANS; n++) { const i = Math.round(a + ((b - a) * (n + 0.7)) / SPANS), s = K[i], L = face(s, -1), R = face(s, 1); if (!L || !R) continue; const f = this.frame(s); f.updateMatrixWorld(true); const xl = s.hw + L[L.length - 2] + 2.4, xr = -(s.hw + R[R.length - 2] + 2.4), yl = L[L.length - 1] + xl * s.bank, yr = R[R.length - 1] + xr * s.bank, Y = Math.max(20.4, yl + 1.8, yr + 1.8), k = new Works(q, dice(2780 + n)); for (const [z, r, m] of [[-0.9, 0.62, CREAM], [0.75, 0.42, RUST]] as [number, number, Mat][]) { k.use(m); k.tube([v3(xr - 3, Y, z), v3(xl + 3, Y, z)], r, 16); for (let x = xr; x < xl; x += 5.4) collar(k, v3(x, Y, z), v3(1, 0, 0), r, RUST2, 0.13); } for (const [x, y] of [[xl, yl], [xr, yr]]) { k.use(STONE); k.block(x, y - 2.4, 0, 3, 2.6, 4.4, 0.15); k.truss(v3(x, y, -1.7), v3(x, Y - 0.6, -0.9), 0.9, 0.9, 0.1, 4, YELLOW, DARK); k.truss(v3(x, y, 1.7), v3(x, Y - 0.6, 0.9), 0.9, 0.9, 0.1, 4, YELLOW, DARK); k.lamp(x * 0.93, Y - 1.1, -1.8, 0.7, WARM, DARK, 0); } this.put(done(k), f, 'Klammleitung');
        const hang: Strand[] = [], D2 = dice(2800 + n); for (let c = 0; c < (fine ? 64 : 20); c++) { const x = xr + (xl - xr) * D2(), z = -0.9 + (D2() - 0.5) * 0.9, over = Math.abs(x) < s.hw + 2 ? 3.6 : 7; hang.push(drip(v3(x, Y - 0.42, z), v3((D2() - 0.5) * 0.3, -(0.5 + over * D2() ** 1.7), (D2() - 0.5) * 0.3), 0.1 + 0.17 * D2(), D2(), fine ? 9 : 5, 0.6)); } this.solid(strandGeometry(hang, fine ? 7 : 5), pale, f, 'Zapfenvorhang'); for (const x of [-9, 0, 9]) fog.push({ at: v3(x, Y - 1.5, 0).applyMatrix4(f.matrixWorld), way: v3(0, -13, 0), from: 0.9, to: 5.2, n: 8, life: 5.5, seed: h2(n, x), thick: 0.17, wild: 2.4 }); }
      blow(fog, cold, G, 'Kältenebel');
    }

    // 4. the pump room
    const M = pathOf(td, 'mine'), room = pumpRun(td); if (room) {
      const [a, b] = room, list: Light[] = [], pits: number[] = []; for (let i = a + 12; i < b - 10; i += PUMP.every) pits.push(i); pits.forEach((i, n) => { const s = M[i]; list.push({ i: i + 6, x: -(s.hw + 1.5), y: 7, c: [1, 0.72, 0.42], k: 34, beat: false }, { i: i + 14, x: s.hw + 1.9, y: 7.6, c: [0.72, 0.9, 1], k: 24, beat: false }); if (n % 3 === 1) list.push({ i: i - 5, x: -(s.hw + 1.5), y: 8, c: [1, 0.05, 0.02], k: 26, beat: true }); });
      const lamps = list.map((l): Lamp => ({ p: section(new THREE.Matrix4(), M, l.i)(l.x - Math.sign(l.x) * 0.5, l.y), c: l.c, k: l.k, beat: l.beat })), still = (f: THREE.Object3D) => into(f, lamps).filter(l => l.p.length() < 74);
      pits.forEach((i, n) => {
        const s = M[i], lat = s.hw + PUMP.off, f = this.frame(s, lat, 0, -lat * s.bank); f.name = 'Pumpe'; const k = new Works(q, dice(2850 + n)); pumpBed(k, n); f.updateMatrixWorld(true); place(done(k), f, 'Kolbenpumpe', still(f));
        const wheelhouse = new THREE.Group(); wheelhouse.position.y = PUMP.shaft; f.add(wheelhouse); const c = new Works(q, dice(2900)); crank(c); place(done(c), wheelhouse, 'Kurbelwelle', into(wheelhouse, lamps).filter(l => l.p.length() < 40)); const rods = BARRELS.map(z => { const g = new THREE.Group(); g.position.set(0, PUMP.shaft, z); f.add(g); const p = new Works(q, dice(2901)); plunger(p); place(done(p), g, 'Kolben', into(g, lamps).filter(l => l.p.length() < 40)); return g; }); this.pumps.push({ turn: wheelhouse, rods, at: f.position.clone(), phase: n * 1.7 });
      });
      const jets: Spout[] = []; for (let i = a, n = 0; i < b; i += 28, n++) {
        const to = Math.min(b, i + 28), f = this.frame(M[(i + to) >> 1]); f.updateMatrixWorld(true); const k = new Works(q, dice(2950 + n)), st: number[] = []; for (let j = i; j < to; j += 4) st.push(j); st.push(to); const secs = st.map(j => section(f.matrixWorld, M, j));
        for (const [off, y, r, m] of [[1.7, 1.15, 0.72, CREAM], [2.3, 2.75, 0.44, OLIVE], [2.5, 3.9, 0.24, RUST]] as [number, number, number, Mat][]) { const pts = st.map((j, c) => secs[c](M[j].hw + off, y)); k.use(m); k.tube(pts, r, r > 0.4 ? 16 : 9, { cap: false }); for (let c = 0; c + 1 < pts.length; c++) { collar(k, pts[c].clone().lerp(pts[c + 1], 0.5), pts[c + 1].clone().sub(pts[c]), r, RUST2, 0.12); if (r > 0.6) { k.use(STONE); const p = secs[c](M[st[c]].hw + off, 0.1); k.at(p.x, p.y, p.z, 0, Math.atan2(pts[c + 1].x - pts[c].x, pts[c + 1].z - pts[c].z)); k.box(1.7, 0.9, 0.7, 0.06, 1); k.pop(); } } }
        // every second pump sends a pipe over the road, close under the vault; lamps; resin that found its way in
        for (const [c, l] of list.entries()) if (l.i >= i && l.i < to) { const e = Math.sign(l.x), p = section(f.matrixWorld, M, l.i)(l.x + e * 0.4, l.y), n2 = section(f.matrixWorld, M, l.i)(0, l.y - 4).sub(p).normalize(); k.aim(p, n2); k.use(DARK); k.box(1, 0.6, 0.34, 0.06, 1); k.use(l.beat ? ALARM : e < 0 ? SODIUM : COOL); k.at(0, 0, 0.2); k.box(l.beat ? 0.5 : 0.78, 0.38, l.beat ? 0.4 : 0.14, 0.05, 1); k.pop(); k.pop(); void c; }
        pits.forEach((j, c) => { if (c % 2 || j < i || j >= to) return; const back = f.matrixWorld.clone().invert(), way = Array.from({ length: 23 }, (_, u) => { const t = 0.02 + (u / 22) * (PI - 0.04), side = t < PI / 2 ? 1 : -1; return vaultAt(M, j, side, 0, t < PI / 2 ? t : PI - t, 0.75, o.swell).applyMatrix4(back); }); /* (from the mains on the left over the road to the bed of the pump) */ k.use(LAGGING); k.tube(way, 0.34, 11, { cap: false }); for (let u = 1; u < 22; u += 3) collar(k, way[u], way[u + 1].clone().sub(way[u]), 0.34, RUST, 0.11); }); place(done(k), f, 'Pumpstollen', still(f));
        if (n % 3 === 1) { const j = st[2], s = M[j], p = section(new THREE.Matrix4(), M, j)(s.hw + 1.6, 1.9), inn = section(new THREE.Matrix4(), M, j)(0, 4).sub(p).normalize(); jets.push({ at: p, way: inn.clone().multiplyScalar(6.5).add(v3(0, 4.4, 0)), from: 0.22, to: 3.8, n: 20, life: 1.6, seed: h2(n, 7), thick: 0.5, wild: 0.9 }); }
      }
      blow(jets, this.keep(plumeSkin({ tint: [0.84, 0.86, 0.8], inside: 0.17, glow: [0.05, 0.034, 0.014] }, 'Stollendampf')), G, 'Leckdampf'); const tears: Strand[] = []; for (let n = 0; n < 40; n++) { const i = Math.round(a + (b - a) * h2(n, 91)), side = h2(n, 92) > 0.5 ? 1 : -1, s = M[i], lat = s.hw + 0.9 + 1.6 * h2(n, 93), p = vaultAt(M, i, side, 0, angleAt(s, lat), 0.03, o.swell); tears.push(rooted(drip(p, v3(0, -(0.7 + 3.4 * h2(n, 94) ** 2), 0), 0.12 + 0.2 * h2(n, 95), h2(n, 96), fine ? 9 : 5), v3(s.rx * side, 0, s.rz * side))); } const root = tears[0].pts[0].clone(); for (const s of tears) for (const p of s.pts) p.sub(root); this.solid(strandGeometry(tears, fine ? 8 : 5), this.keep(resinSkin('tar')), G, 'Stollenharz').position.copy(root);
      if (next) air(pools(M, list.map(l => ({ i: l.i, x: l.x - Math.sign(l.x) * 5, r: l.beat ? 12 : 9.5, c: (l.beat ? [0.4, 0.01, 0.005] : l.x < 0 ? [0.4, 0.2, 0.055] : [0.16, 0.22, 0.27]) as RGB, beat: l.beat }))), this.keep(poolSkin()), G, 'Lampenschein', 3);
    }

    // 5. the settlement in the lake
    const h = homesAt(td); if (h) {
      const f = this.frame(h.s, -(h.s.hw + HOMES.off)), Y = h.lake.level - f.position.y, D3 = dice(3001), w3 = v3(); f.rotation.y += PI; f.updateMatrixWorld(true); // (+x = back towards the road)
      const low = (x: number, z: number) => { w3.set(x, 0, z).applyMatrix4(f.matrixWorld); return heightAt(w3.x, w3.z) - f.position.y; };
      const homes: [number, number][] = [[25, -74], [28, -54], [24, -33], [29, -13], [25, 8], [28, 29], [24, 50], [28, 70], [5, -62], [3, -40], [7, -18], [2, 4], [6, 26], [4, 48], [-17, -46], [-20, -21], [-16, 6], [-19, 32]]; const free = clearing(td); homes.forEach(([x0, z], n) => { let x = x0; while (x > -40 && !free(v3(x, Y + 1, z).applyMatrix4(f.matrixWorld), 9)) x -= 2; /* (the road bends towards some of them) */ const k = new Works(q, dice(3010 + n)), sunk = [0.2, 0.9, 1.9, 0.4, 2.6, 1.1, 0.5, 2.2, 1.6, 3.1, 1, 2.3, 3.4, 1.3, 2.4, 3.6, 2.7, 1.8][n], t = 0.05 + 0.2 * h2(n, 31), a = h2(n, 32) * 6.28; k.at(x, Y + 1.7 - sunk, z, Math.sin(a) * t, (h2(n, 33) - 0.5) * 1.1 + (n % 2 ? PI / 2 : 0), Math.cos(a) * t, HOMES.size); cabin(k, n, n % 5 === 3); k.pop(); this.put(done(k), f, 'Tonnenhaus'); });
      // a boardwalk on posts, half its planks are gone; the water tower leans
      const k = new Works(q, dice(3040)), walk: [V, V][] = [[v3(17, Y + 1.1, -80), v3(17, Y + 0.7, 74)], [v3(17, Y + 0.8, -26), v3(-8, Y + 0.5, -26)], [v3(17, Y + 0.7, 38), v3(-6, Y + 0.4, 38)]]; for (const [A, B] of walk) { const L = A.distanceTo(B), d = B.clone().sub(A).normalize(), yaw = Math.atan2(d.x, d.z); for (let t = 0; t < L; t += 0.42) { if (h2(t * 3, L) < 0.2 + 0.25 * (t / L)) continue; const p = A.clone().addScaledVector(d, t); k.use(D3() > 0.5 ? PLANK : PLANK2); k.at(p.x, p.y + 0.03 * D3(), p.z, (D3() - 0.5) * 0.09, yaw + (D3() - 0.5) * 0.12, (D3() - 0.5) * 0.1); k.box(1.9, 0.07, 0.36, 0.015, 1); k.pop(); } for (let t = 0; t <= L; t += 4) for (const u of [-0.85, 0.85]) { const p = A.clone().addScaledVector(d, t).add(v3(Math.cos(yaw) * u, 0, -Math.sin(yaw) * u)); k.use(PLANK2); k.bar(v3(p.x, Math.min(low(p.x, p.z), Y) - 0.8, p.z), v3(p.x + (D3() - 0.5) * 0.3, p.y + (h2(t, u) > 0.5 ? 1.05 : -0.05), p.z), 0.11, 6); } }
      k.at(-6, Y - 2, 64, 0.16, 0.4, -0.13); for (let i = 0; i < 4; i++) { const a = PI / 4 + (i * PI) / 2, c = Math.cos(a), s = Math.sin(a), a2 = a + PI / 2; k.use(RUST2); k.bar(v3(c * 4.4, -2, s * 4.4), v3(c * 2.9, 13, s * 2.9), 0.26, 8); for (const y of [2, 7]) k.bar(v3(c * (4.2 - y * 0.1), y, s * (4.2 - y * 0.1)), v3(Math.cos(a2) * (3.7 - y * 0.1), y + 5, Math.sin(a2) * (3.7 - y * 0.1)), 0.09, 6); } k.use(RUST); k.up(0, 13, 0); k.turn([[0, 0.4], [0.6, 2.6], [1.4, 3.7], [6.4, 3.7], [6.8, 3.9], [8.7, 0.2]], 30, 0.1); k.use(YELLOW); k.turn([[3.6, 3.72], [3.6, 3.78], [4.6, 3.78], [4.6, 3.72]], 30, 0.01); k.pop(); k.ladder(3, 0, 0, 18, PI / 2, STEEL); k.use(ALARM); k.at(0, 22, 0); k.box(0.5, 0.5, 0.5, 0.1, 1); k.pop(); k.pop(); this.put(done(k), f, 'Steg und Wasserturm');
      blow(Array.from({ length: 24 }, (_, n) => ({ at: v3(34 - 76 * h2(n, 41), Y + 0.6, (h2(n, 42) - 0.5) * 190), way: v3(0, 4 + 5 * h2(n, 43), 0), from: 2.4, to: 10, n: 8, life: 10, seed: h2(n, 44), thick: 0.2, wild: 4 })), haze, f, 'Seedunst');
      // on the shore before the lake: a shelter with suits on their hooks, all of them still there but one
      const e = S[h.lake.from - 14], g = this.frame(e, -(e.hw + 8.2)), y0 = Math.max(0.15, heightAt(g.position.x, g.position.z) - g.position.y), w = new Works(q, dice(3050)); g.rotation.y += PI; w.foot(0, 0, 6.4, 11, y0 + 0.15, heightAt(g.position.x, g.position.z) - g.position.y, STONE); w.at(0, y0, 0); w.use(ROOF[2]); for (const z of [-5, 0, 5]) { w.beam(v3(-2.7, 0.1, z), v3(-2.7, 3.5, z), 0.2); w.beam(v3(2.7, 0.1, z), v3(2.5, 2.9, z), 0.2); } for (let i = 0; i < 12; i++) { if (i === 7) continue; w.use(ROOF[(i * 5) % 3]); w.at(0, 3.32, -5.1 + i * 0.93, 0, 0, -0.12); w.box(6.4, 0.08, 0.88, 0.02, 1); w.pop(); } w.use(RUST2); w.at(-2.8, 1.7, 0); w.box(0.12, 3.2, 10.4, 0.03, 1); w.pop(); w.use(IRON); w.bar(v3(-2.3, 2.45, -4.7), v3(-2.3, 2.45, 4.7), 0.05, 6); for (let i = 0; i < 8; i++) if (i !== 5) suit(w, -2.3, 2.42, -4.1 + i * 1.17, PI / 2 + (h2(i, 71) - 0.5) * 0.5, i); w.use(PLANK); w.block(-1.7, 0.15, 0, 0.5, 0.42, 8, 0.03); w.lamp(1.9, 2.55, -2.4, 0.5, WARM, DARK, -PI / 2); w.drum(1.6, 0.15, 3.8, YELLOW); w.drum(0.9, 0.15, 4.4, RUST); w.pop(); this.put(done(w), g, 'Anzughaken');
    }
    // rime where the liquid of both lakes meets the land
    if (td.def.id === 'methane') for (const l of lakesOf(td)) for (const e of [-1, 1]) {
      const rp: number[] = [], rr: number[] = [], ri: number[] = [], C: [number, number][] = [[-6.5, 0], [-2.8, 0.85], [-0.4, 1], [2.4, 0]]; const free = clearing(td, S); let last = -1; for (let i = l.from + 8; i <= l.to - 8; i += 2) {
        const s = S[i], ext = (e < 0 ? s.lakeL : s.lakeR) ?? 0, pts = C.map(([d]) => { const p = beside(s, e * (s.hw + ext + d)); return v3(p.x, Math.max(heightAt(p.x, p.z), l.level) + 0.07, p.z); }); if (ext < 9 || !pts.every(p => free(p, 2.5))) { last = -1; continue; } // (a side road may leave through the shore)
        const from = rr.length; for (const [n, p] of pts.entries()) { rp.push(p.x, p.y, p.z); rr.push(C[n][1]); } if (last >= 0) for (let n = 0; n < 3; n++) { const a = last + n, b = from + n; ri.push(a, a + 1, b, a + 1, b + 1, b); } last = from; }
      const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3)); m.setAttribute('aRim', new THREE.Float32BufferAttribute(rr, 1)); m.setIndex(ri); m.setAttribute('normal', new THREE.Float32BufferAttribute(rp.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); m.computeBoundingSphere(); air(m, rime, G, 'Reifrand', 1).receiveShadow = true;
    }

    // 6. the capsules
    if (td.def.id === 'methane') {
      const N = S.length, glass = this.keep(capsuleGlass()); for (const e of [-1, 1]) { let last: V | null = null; for (let i = CAPSULES.from, n = 0; i < CAPSULES.to; i += CAPSULES.every, n++) {
        const s = S[N - i], lat = e * (s.hw + CAPSULES.off), f = this.frame(s, lat, 0, CAPSULES.y), k = new Works(q, dice(3100 + n + (e > 0 ? 40 : 0))), g = new Works(q, dice(3100)); f.updateMatrixWorld(true); const ground = heightAt(f.position.x, f.position.z) - f.position.y; capsule(k, g, e, n, ground); // the air they breathe comes through a pipe from one to the next
        k.use(YELLOW); k.bar(v3(0, CAP.r, 0), v3(0, CAP.r + 0.9, 0), 0.2, 9); if (last) { const p = last.clone().applyMatrix4(f.matrixWorld.clone().invert()); k.line([v3(0, CAP.r + 0.9, 0), p], 0.2, YELLOW, 0.5, 4); } last = v3(0, CAP.r + 0.9, 0).applyMatrix4(f.matrixWorld); this.put(done(k), f, 'Druckkapsel'); air(g.build(), glass, f, 'Kapselglas', 7); const seats: Chair[] = k.seats; this.people(seats, f, 0.92, 3200 + n + (e > 0 ? 50 : 0)); } }
    }
    RACE.value = 0; void MOSS;
  }
  update(t: number, eye?: THREE.Vector3, pods?: { pos: THREE.Vector3; dead: number }[]) {
    super.update(t, eye, pods); RACE.value = t;
    // (only what the eye can reach moves: seventeen shafts with three plungers each)
    for (const p of this.pumps) { const near = !eye || p.at.distanceTo(eye) < 260; p.turn.visible = near; for (const r of p.rods) r.visible = near; if (!near) continue; const a = t * PUMP.speed + p.phase; p.turn.rotation.z = a; p.rods.forEach((r, i) => { r.position.y = PUMP.shaft + Math.sin(a + (i * 2 * PI) / 3) * PUMP.throw; }); }
  }
}
