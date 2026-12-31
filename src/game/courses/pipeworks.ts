// ===== Malastare-100-Sprint: what stands only on this course (plan step 2MA) =====
// The road runs through the plant itself. The gate is the middle of a pressure lock: a cage of pipe hoops between six vessels, its valves blow
// when a door moves. The long tunnel is the main collector of the refinery: a lining of plates, torn open where it leaks, bundles of pipes on
// both walls, warning lamps. The three side roads tell themselves apart at a glance: the high one flies under a roof of pipes between columns,
// the gallery is a sulphur mine with a belt that still carries ore, the gorge a swamp with pale shelf fungus and slime on old pipes. A
// hood over the rotor sucks the vapour off the lake. Before the finish three pipelines cross a hollow full of methane, and it burns.
// Everything here is looks only: it keeps off the road, or hangs 15 m above it. The shapes the physics knows stay as they are.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { dice } from '../buildings';
import { stuff, type Mat } from '../buildings/kit';
import { ALARM, DARK, GAP, IRON, RUBBER, STEEL, WARM, Works } from '../buildings/parts';
import { done, type Piece } from '../buildings/pieces';
import { flareSkin, sheets } from '../refineryLand';
import { bakeLamps, blazeGeometry, blazeSkin, drawSkin, lampLit, plumeSkin, poolSkin, RACE, slickSkin, spoutGeometry, type Lamp, type Spout } from '../render/plumes';
import type { TerrainField } from '../terrain';
import { tunnelArc, TUNNEL_SHOULDER, type Sample, type SetPiece, type TrackData } from '../trackBuilder';
import { edgesOf } from './howler';
import { beside, CourseSet, h2, overRoad, PI, reach, v3, type FaceOf, type Input, type Place } from './shared';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { attribute, cos, float, floor, fract, instanceIndex, mix, normalGeometry, positionGeometry, sin, time, transformNormalToView, vec3, vec4 } = TSL;
type V = THREE.Vector3;
export const smooth = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export const OLIVE = stuff(0x74745a, 0.56, 0), MOSS = stuff(0x67684c, 0.6, 0), DRAB = stuff(0x86846b, 0.55, 0), CREAM = stuff(0xbdb596, 0.5, 0), RUST = stuff(0x8c6750, 0.74, 0), RUST2 = stuff(0x6b4f3f, 0.8, 0), PIPE = stuff(0x9c9a8c, 0.42, 1), YELLOW = stuff(0xc79f3a, 0.55, 0), BLACK = stuff(0x26261f, 0.7, 0), STONE = stuff(0x6b675a, 0.9, 2);
export const SULPHUR = stuff(0xb99a34, 0.88, 2), SULPHUR2 = stuff(0xd0b559, 0.8, 2), PALE = stuff(0xf2ead0, 0.72, 3), PALE2 = stuff(0xdcc995, 0.78, 3), SLIME = stuff(0x9a8534, 0.3, 2), SODIUM = stuff(0xffa94a, 0.5, 4, 0), ZINC = stuff(0x77766c, 0.55, 1), ZINC2 = stuff(0x605f56, 0.6, 1), WOOD = stuff(0x5e4c39, 0.86, 2), /** plates of a hood: one tone, a little apart (2MU: far tones and one plate in eight in brown looked like patchwork) */ LINING = [ZINC, stuff(0x707063, 0.58, 1), OLIVE, stuff(0x7c7b70, 0.54, 1), ZINC, stuff(0x6d6d5f, 0.6, 1)];

/** local frame of a sample (+z along the road, +x to its left) seen from another frame */
export const into = (home: THREE.Matrix4, s: Sample) => home.clone().invert().multiply(new THREE.Matrix4().makeRotationY(Math.atan2(s.tx, s.tz)).setPosition(s.x, s.y + s.ramp, s.z));
/** a point of the cross-section at sample `i`: x metres left of the middle, y above the road there */
export const section = (home: THREE.Matrix4, S: Sample[], i: number) => { const s = S[Math.max(0, Math.min(S.length - 1, i))], m = into(home, s); return (x: number, y: number) => v3(x, y + x * s.bank, 0).applyMatrix4(m); };
/** puts the kit on a panel: x along `a`, z out of it towards `eye` */
function onPanel(k: Works, a: V, b: V, c: V, eye: V, lift = 0) { const X = b.clone().sub(a).normalize(), n = X.clone().cross(c.clone().sub(a)).normalize(), mid = b.clone().add(c).multiplyScalar(0.5); if (n.dot(eye.clone().sub(mid)) < 0) n.negate(); const Y = n.clone().cross(X); return k.push(new THREE.Matrix4().makeBasis(X, Y, n).setPosition(mid.addScaledVector(n, lift))); }
export const collar = (k: Works, p: V, dir: V, r: number, m: Mat, wide = 0.12) => { k.aim(p, dir); k.use(m); k.turn([[-wide, r * 0.97], [-wide, r * 1.18], [wide, r * 1.18], [wide, r * 0.97]], k.fine ? 18 : 10, 0.02); k.pop(); };
export const wheel = (k: Works, p: V, n: V, r: number) => { k.aim(p, n); k.use(RUST); k.torus(r, r * 0.1, 0, 22, 6); for (let i = 0; i < 4; i++) { const a = (i * PI) / 2; k.bar(v3(), v3(Math.cos(a) * r, Math.sin(a) * r, 0), r * 0.06, 5); } k.use(PIPE); k.bar(v3(0, 0, -r * 0.7), v3(0, 0, r * 0.12), r * 0.14, 7); k.pop(); };
export const pathOf = (td: TrackData, alt: string) => td.paths.find(p => p.alt === alt)?.samples ?? [];
export const pieceOf = (td: TrackData, type: string): SetPiece | undefined => td.setPieces.find(p => p.type === type);
/** first and last sample under a roof, from sample `from` on */
export function roofedRun(S: Sample[], from = 0): [number, number] | null { let a = from; while (a < S.length && !(S[a].roof > 0)) a++; let b = a; while (b < S.length && S[b].roof > 0) b++; return b > a + 40 ? [a, b - 1] : null; }

// ---------------------------------------------------------------- 1 the pressure lock round the gate
/** half its length, m; its hoops stand at ±15 and ±30 m from the doors */
export const LOCK = 30;
/** a hoop over the road, almost square: t = 0 right foot … 1 left foot. It clears the road edge by 21 m. */
const hoop = (half: number, high: number, grow = 0) => (t: number): [number, number] => { const a = PI * t, c = Math.cos(a), s = Math.max(0, Math.sin(a)); return [-Math.sign(c) * Math.sqrt(Math.abs(c)) * (half + grow), Math.sqrt(s) * (high + grow)]; };
function pressureLock(sp: SetPiece, s: Sample, ground: (x: number, z: number) => number, q: number): { piece: Piece; spouts: Spout[] } {
  const k = new Works(q, dice(1301)), D = k.dice, half = sp.hw + 5.4, H = 27.5, arc = hoop(half, H), spouts: Spout[] = [], bank = (x: number) => x * s.bank, P = (t: number, z: number, grow = 0) => { const [x, y] = hoop(half, H, grow)(t); return v3(x, y + bank(x), z); };
  for (const z of [-LOCK, -15, 15, LOCK]) {
    const big = Math.abs(z) > 20, r = big ? 1.05 : 0.72; k.use(big ? YELLOW : OLIVE); k.tube(Array.from({ length: 45 }, (_, i) => P(i / 44, z)), r, 12); for (let i = 1; i < 12; i++) { const t = i / 12, a = P(t - 0.01, z), b = P(t + 0.01, z); collar(k, P(t, z), b.sub(a), r, i % 2 ? RUST : BLACK, 0.2); }
    for (const e of [-1, 1]) { const x = e * half, y = bank(x); k.foot(x, z, 4.4, 4.4, y + 0.7, ground(x, z), STONE); k.use(RUST); k.up(x, y + 0.6, z); k.turn([[0, 1.7], [0.5, 1.7], [0.7, 1.35], [0.7, r]], 22, 0.05); k.pop(); }
  }
  // pipes along the cage, plates on its flanks, a walk along its foot
  [0.1, 0.18, 0.27, 0.37, 0.63, 0.73, 0.82, 0.9].forEach((t, n) => { const r = [0.62, 0.34, 0.5, 0.26][n % 4], z = LOCK + 2.4; k.use([CREAM, RUST, PIPE, DRAB][n % 4]); k.tube([P(t, -z, 1.5), P(t, z, 1.5)], r, 12); for (let i = -3; i <= 3; i++) if (i) collar(k, P(t, i * 9.4, 1.5), v3(0, 0, 1), r, RUST); });
  for (const e of [-1, 1]) for (let bay = 0; bay < 4; bay++) for (let c = 0; c < 3; c++) for (let row = 0; row < 4; row++) {
    const z0 = [-LOCK + 1.4, -14, 1.9, 16][bay] + c * 4.05, t0 = 0.018 + row * 0.042, T = (t: number) => (e < 0 ? t : 1 - t); if (h2(bay * 7 + c, row + e * 3) < 0.13) continue;
    const a = P(T(t0), z0, 0.35), b = P(T(t0), z0 + 4.05, 0.35), d = P(T(t0 + 0.042), z0, 0.35), w = 4.05 - 0.07, h = a.distanceTo(d) - 0.07; onPanel(k, a, b, d, v3(0, 6, z0)); k.use(k.pick(LINING)); k.box(w, h, 0.16, 0.035, 1); if (k.fine) { k.use(STEEL); for (const u of [-0.42, 0.42]) for (const v of [-0.4, 0, 0.4]) k.bolt(v3(u * w, v * h, 0.08), v3(0, 0, 1), 0.045); } k.pop();
  }
  // six vessels, fed from a header; what they hold goes into the cage
  for (const e of [-1, 1]) {
    const x = e * (sp.hw + 15.5), hx = e * (sp.hw + 9.6), top = 25 + bank(x);
    [-22, 0, 22].forEach((z, n) => {
      const h = [27, 33, 24][n], base = bank(x) - 1.5; k.foot(x, z, 8.6, 8.6, base + 0.1, ground(x, z), STONE); k.vessel(x, base, z, 4.3, h, [CREAM, OLIVE, DRAB][(n + (e > 0 ? 1 : 0)) % 3], RUST, 5); k.ladder(x - e * 4.55, base + 0.5, z + 1.2, h * 0.86, e > 0 ? PI / 2 : -PI / 2, YELLOW);
      for (const y of [h * 0.36, h * 0.72]) { k.use(DARK); k.up(x, base + y, z); k.turn([[-0.14, 4.3], [-0.14, 5.7], [0.03, 5.7], [0.03, 4.3]], 28, 0.02); k.pop(); k.rail(Array.from({ length: 15 }, (_, j) => v3(x + Math.cos((j / 14) * 2 * PI) * 5.62, base + y, z + Math.sin((j / 14) * 2 * PI) * 5.62)), 1.05, YELLOW); }
      k.line([v3(x, base + h - 0.4, z), v3(x, base + h + 1.8, z), v3(hx, base + h + 1.8, z), v3(hx, top, z)], 0.55, PIPE, 1.6, 5); k.line([v3(x - e * 3.9, base + 5, z), v3(hx, base + 5, z), v3(hx, base + 5, z * 0.72), v3(e * (half + 0.4), base + 5, z * 0.72)], 0.62, RUST, 1.6, 4); if (k.fine) wheel(k, v3(hx, base + 5.9, z * 0.86), v3(0, 1, 0), 0.72);
      k.use(ALARM); k.at(x, base + h + 2.6, z); k.box(0.5, 0.5, 0.5, 0.12, 1); k.pop(); k.lamp(x - e * 4.8, base + h * 0.36 + 2.3, z, 0.5, WARM, DARK, 0);
    });
    k.use(CREAM); k.tube([v3(hx, top, -27), v3(hx, top, 27)], 1.15, 16); for (let i = -4; i <= 4; i++) collar(k, v3(hx, top, i * 6), v3(0, 0, 1), 1.15, RUST, 0.16); for (const z of [-9, 9]) k.line([v3(hx, top, z), v3(hx, top + 4.4, z), v3(e * 13, top + 4.4 - bank(x) + bank(e * 13), z), v3(e * 13, H + 0.6 + bank(e * 13), z)], 0.48, OLIVE, 1.6, 5);
    // a gauge as large as a door, read from the road, and the board with the number of the lock
    k.at(e * (half - 0.2), 12.4 + bank(e * half), -LOCK - 1.5); k.use(RUST); k.turn([[0, 0.01], [0, 2.75], [0.5, 2.75], [0.5, 2.4], [0.36, 2.35]], 44, 0.06); k.use(CREAM); k.turn([[0.34, 2.4], [0.37, 0.01]], 44, 0); for (let i = 0; i <= 20; i++) { const a = -0.75 * PI + (i / 20) * 1.5 * PI, r = 2.02, l = i % 5 ? 0.24 : 0.5; k.use(i > 15 ? RUST : BLACK); k.at(Math.sin(-a) * r, Math.cos(a) * r, -0.4, 0, 0, a); k.box(i % 5 ? 0.06 : 0.12, l, 0.03, 0.006, 1); k.pop(); } { const a = 0.42 * PI * (e > 0 ? 1 : 0.86); k.use(BLACK); k.at(0, 0, -0.45, 0, 0, a); k.at(0, 0.72, 0); k.box(0.13, 2.1, 0.04, 0.01, 1); k.pop(); k.pop(); k.cyl(0.24, 0.36, 0.52, 16); } k.pop();
    for (const z of [-LOCK, LOCK]) for (let i = 0; i < 3; i++) { const p = P(e < 0 ? 0.06 + i * 0.05 : 0.94 - i * 0.05, z); k.lamp(p.x - e * 1.4, p.y, z - 1.1, 0.62, i === 1 ? ALARM : WARM, DARK, 0); }
  }
  // the valves on its back: they blow whenever one of the three doors falls
  const beat = { period: sp.period / 3, phase: ((sp.phase / sp.period) * 3) % 1, duty: 0.34 };
  for (const e of [-1, 1]) for (const z of [-22, -7.5, 7.5, 22]) { const x = e * (z * z > 100 ? 17 : 8), y = H - (z * z > 100 ? 1.1 : 0.1) + bank(x); k.use(RUST); k.up(x, y - 0.4, z); k.turn([[0, 0.5], [0, 0.85], [2.2, 0.62], [2.6, 0.95], [2.9, 0.95], [2.9, 0.66]], 18, 0.04); k.pop(); k.use(GAP); k.up(x, y + 2.4, z); k.turn([[0, 0.7], [0.01, 0.01]], 14, 0); k.pop(); spouts.push({ at: v3(x, y + 2.7, z), way: v3(e * 3, 21, 0), from: 0.7, to: 6.4, n: 16, life: 1.9, seed: D(), thick: 0.62, beat, wild: 1.6 }); }
  for (const e of [-1, 1]) for (const z of [-LOCK - 1, LOCK + 1]) spouts.push({ at: v3(e * (half - 1.4), 2.2 + bank(e * half), z), way: v3(-e * 5, 2.4, Math.sign(z) * 11), from: 0.3, to: 3.4, n: 12, life: 1.3, seed: D(), thick: 0.5, beat, wild: 0.8 });
  void arc; return { piece: done(k), spouts };
}

// ---------------------------------------------------------------- 2 the main collector
/** places where it leaks, as a share of its length, and on which side (+1 = left) */
export const LEAKS: [number, number][] = [[0.09, 1], [0.24, -1], [0.38, 1], [0.5, -1], [0.63, 1], [0.77, -1], [0.9, 1]];
/** cross-section of its lining at equal steps along the wall, right foot … left foot: x and y as shares */
const RING = ((): [number, number][] => { const n = 400, p = Array.from({ length: n + 1 }, (_, i) => tunnelArc((PI * i) / n)), len = [0]; for (let i = 1; i <= n; i++) len.push(len[i - 1] + Math.hypot((p[i][0] - p[i - 1][0]) * 34, (p[i][1] - p[i - 1][1]) * 27)); const K = 24; return Array.from({ length: K + 1 }, (_, k) => { let i = 0; while (i < n && len[i] < (len[n] * k) / K) i++; return p[i]; }); })();
/** pipes on a wall: metres off the road edge, height, radius, colour */
const BUNDLE: Record<number, [number, number, number, Mat][]> = { 1: [[1.52, 1.15, 0.88, CREAM], [1.98, 2.86, 0.52, RUST], [2.12, 4.1, 0.36, PIPE], [1.94, 5.32, 0.56, OLIVE], [2.2, 6.5, 0.24, YELLOW], [2.2, 7.1, 0.24, PIPE]], [-1]: [[1.62, 0.98, 0.72, OLIVE], [1.62, 2.62, 0.72, RUST], [2.16, 4.0, 0.3, PIPE], [2.1, 4.95, 0.4, CREAM], [2.24, 5.95, 0.2, YELLOW], [2.24, 6.5, 0.2, RUST], [2.24, 7.05, 0.2, PIPE]] };
export interface Light { i: number; x: number; y: number; c: [number, number, number]; k: number; beat: boolean }
function collectorLights(S: Sample[], [a, b]: [number, number]): Light[] {
  const out: Light[] = []; for (let i = a + 6, n = 0; i < b - 3; i += 9, n++) { const s = S[i], e = n % 2 ? 1 : -1; out.push({ i, x: e * (s.hw + 1.9), y: 8.9, c: [1, 0.74, 0.46], k: 17, beat: false }); if (n % 3 === 1) out.push({ i: i + 4, x: -e * (s.hw + 1.7), y: 10.4, c: [1, 0.05, 0.02], k: 30, beat: true }); if (n % 2) out.push({ i: i + 2, x: 0, y: s.roof - 2.4, c: [1, 0.9, 0.72], k: 66, beat: false }); } return out;
}
function collector(S: Sample[], run: [number, number], from: number, to: number, home: THREE.Matrix4, seed: number, q: number): { piece: Piece; spouts: Spout[] } {
  const k = new Works(q, dice(seed)), D = k.dice, [a, b] = run, spouts: Spout[] = [], leaks = LEAKS.map(([t, e]) => ({ i: a + (b - a) * t, e })), mid = section(home, S, (from + to) >> 1)(0, 9);
  // the lining: plates of 4 × 4.5 m, a hand off the rock; gone round every leak, bent at the rim of the hole
  const spot = (i: number, n: number, back = 0) => { const s = S[Math.min(S.length - 1, i)], [ax, ay] = RING[n]; return section(home, S, i)(-ax * (s.hw + TUNNEL_SHOULDER - 0.55 - 0.75 * (1 - smooth(0.1, 0.5, ay)) + back), ay * (s.roof - 0.5 + back)); };
  for (let i = from; i < to; i += 2) for (let n = 0; n < RING.length - 1; n++) {
    const e = n < (RING.length - 1) / 2 ? 1 : -1, up = Math.min(n, RING.length - 2 - n), hole = Math.min(...leaks.filter(l => l.e === e).map(l => Math.hypot((i + 1 - l.i) * 2, (up - 1.6) * 4.4)), 99), r = h2(i * 3 + n * 17, seed); if (hole < 7 + 5 * r || r < 0.035 || (up < 1 && r < 0.3)) continue;
    const A = spot(i, n), B = spot(i + 2, n), C = spot(i, n + 1), bent = hole < 15 && r > 0.55 && up <= 2; onPanel(k, A, B, C, mid, bent ? 0.16 : 0); if (bent) k.at(0, 0, 0.1, (r - 0.7) * 1.1, (r - 0.8) * 0.8, (r - 0.75) * 0.5); k.use(hole < 16 ? (r > 0.62 ? RUST : RUST2) : LINING[Math.min(LINING.length - 1, Math.floor(h2(Math.floor((i - a) / 10) * 5 + (n >> 2), 7) * 4 + r * 3.6))], 0, hole < 20 ? 0.45 : 0.08); k.plate(A.distanceTo(B) - 0.06, A.distanceTo(C) - 0.06, 0.16, 0.04); if (k.fine && r > 0.86) { k.use(DARK); k.at(0, 0, 0.1); k.box(1.5, 1.1, 0.12, 0.04, 1); k.pop(); } if (bent) k.pop(); k.pop();
  }
  // ribs that hold it, a hoop of doubled plate every 20 m
  for (let i = from + ((10 - ((from - a) % 10)) % 10); i < to; i += 10) { const s = S[i], P = section(home, S, i), L = Array.from({ length: 41 }, (_, n) => { const [x, y] = tunnelArc((PI * n) / 40); return P(x * (s.hw + TUNNEL_SHOULDER - 0.62), y * (s.roof - 0.8)); }); k.use(RUST2); k.tube(L.slice(2, -2), 0.3, 6); k.use(YELLOW); for (let n = 5; n < 36; n += 5) { const p = L[n]; /* (beside the road or close under the vault, never in between) */ k.aim(p, mid.clone().sub(p)); k.box(0.8, 0.8, 0.8, 0.08, 1); if (k.fine) for (const u of [-0.26, 0.26]) k.bolt(v3(u, u * 0.8, 0.4), v3(0, 0, 1), 0.07); k.pop(); } }
  // the pipes on both walls, a pair under each haunch, trays with cables
  const st: number[] = []; for (let i = from; i < to; i += 4) st.push(i); st.push(to); const secs = st.map(i => section(home, S, i));
  for (const e of [1, -1]) {
    BUNDLE[e].forEach(([off, y, r, m], n) => {
      const pts = st.map((i, c) => secs[c](e * (S[i].hw + off), y)); k.use(m); k.tube(pts, r, r > 0.4 ? 16 : 9, { cap: false }); for (let c = 0; c + 1 < pts.length; c++) { const d = pts[c + 1].clone().sub(pts[c]); if ((c + n) % 2 === 0) collar(k, pts[c].clone().lerp(pts[c + 1], 0.4), d, r, r > 0.4 ? RUST2 : RUST, r > 0.4 ? 0.14 : 0.08); if (r > 0.6 && k.fine && (st[c] + n) % 3 === 0) { k.use(YELLOW); k.aim(pts[c].clone().lerp(pts[c + 1], 0.7), d); k.turn([[-0.35, r * 1.005], [-0.35, r * 1.02], [0.35, r * 1.02], [0.35, r * 1.005]], 18, 0.004); k.pop(); } }
    });
    for (let c = 0; c + 1 < st.length; c++) { const s = S[st[c]], P = secs[c], h = s.hw; k.use(IRON); k.bar(P(e * (h + 2.75), 0), P(e * (h + 2.75), 7.9), 0.13, 6); for (const y of [2.05, 3.55, 4.6, 6.1, 7.6]) k.bar(P(e * (h + 2.8), y), P(e * (h + 1.5), y), 0.09, 5); k.use(STONE); const f = P(e * (h + 1.6), 0.12); k.aim(f, section(home, S, st[c] + 1)(e * (h + 1.6), 0.12).sub(f)); k.box(2.1, 0.5, 0.9, 0.06, 1); k.pop(); if (k.fine && (st[c] + (e > 0 ? 0 : 8)) % 16 === 0) { const n = P(0, 5).sub(P(e * h, 5)).normalize(); wheel(k, P(e * (h + 0.62), 2.7), n, 0.62); wheel(k, P(e * (h + 1.1), 5.3), n, 0.4); } }
    for (const [ang, r, m] of [[0.3, 0.36, RUST], [0.33, 0.24, PIPE], [0.27, 0.2, CREAM]] as [number, number, Mat][]) { const pts = st.map((i, c) => { const [x, y] = tunnelArc(e > 0 ? PI * ang : PI * (1 - ang)), s = S[i]; return secs[c](x * (s.hw + TUNNEL_SHOULDER - 1.35), y * (s.roof - 1.35)); }); k.use(m); k.tube(pts, r, 9, { cap: false }); for (let c = 0; c + 1 < pts.length; c += 2) collar(k, pts[c].clone().lerp(pts[c + 1], 0.2), pts[c + 1].clone().sub(pts[c]), r, IRON, 0.1); }
    k.use(RUBBER); for (let c = 0; c + 1 < st.length; c++) for (const o of [0, 0.16, 0.3]) k.cable(secs[c](e * (S[st[c]].hw + 2.3), 7.95 + o * 0.5), secs[c + 1](e * (S[st[c + 1]].hw + 2.3), 7.95 + o * 0.5), 0.35 + o, 0.045, 6);
  }
  // lamps: bulkhead lights under a guard, red ones that turn
  for (const l of collectorLights(S, run)) if (l.i >= from && l.i < to && l.x) { const e = Math.sign(l.x), p = section(home, S, l.i)(l.x + e * 0.35, l.y), n = section(home, S, l.i)(0, l.y - 3).sub(p).normalize(); k.aim(p, n); k.use(DARK); k.box(0.95, 0.6, 0.34, 0.06, 1); k.use(l.beat ? ALARM : SODIUM); if (l.beat) { k.at(0, 0, 0.2); k.box(0.5, 0.5, 0.4, 0.16, 1); k.pop(); } else { k.at(0, 0, 0.2); k.box(0.74, 0.36, 0.14, 0.05, 1); k.pop(); } k.use(IRON); for (const u of [-0.26, 0, 0.26]) k.bar(v3(u, -0.32, 0.32), v3(u, 0.32, 0.32), 0.025, 4); k.pop(); }
  // the leaks: a burst flange, steam, and what has set below it over the years
  leaks.forEach((l, n) => {
    const i = Math.round(l.i); if (i < from || i >= to) return; const s = S[i], P = section(home, S, i), e = l.e, src = P(e * (s.hw + 1.5), 4.6), fwd = section(home, S, i + 3)(0, 0).sub(P(0, 0)).normalize(), inn = P(0, 4.6).sub(src).normalize(); k.use(RUST2); k.aim(src, inn.clone().addScaledVector(fwd, 0.5)); k.turn([[-0.9, 0.3], [-0.9, 0.5], [-0.1, 0.42], [0.2, 0.7], [0.2, 0.55], [0, 0.3]], 16, 0.03); k.pop();
    for (let c = 0; c < (k.fine ? 26 : 9); c++) { const o = (D() - 0.5) * 7, h = 1 + 3.7 * D() * (1 - Math.abs(o) / 9), x = e * (s.hw + 0.75 + 1.4 * D()), top = P(x, h).addScaledVector(fwd, o), foot = P(x - e * 0.1, -0.2).addScaledVector(fwd, o * 1.1); k.use(c % 3 ? SULPHUR2 : c % 2 ? SULPHUR : PALE); k.tube([top, top.clone().lerp(foot, 0.5).addScaledVector(inn, 0.12), foot], t => 0.1 + 0.34 * t ** 1.4 * (0.6 + 0.6 * h2(c, n)), 7); }
    for (let c = 0; c < (k.fine ? 18 : 6); c++) { const z = 0.35 + 0.9 * D(), p = P(e * (s.hw + 0.3 + z * 0.95 + 0.5 * D()), z * 0.12).addScaledVector(fwd, (D() - 0.5) * 9); k.use(c % 3 ? SULPHUR : SULPHUR2); k.at(p.x, p.y, p.z, D(), D() * 6, D()); k.box(z * 1.4, z * 0.7, z, z * 0.24, 1); k.pop(); }
    spouts.push({ at: src, way: inn.clone().multiplyScalar(9.5).addScaledVector(fwd, 5).add(v3(0, 3.4, 0)), from: 0.28, to: 4.4, n: 26, life: 1.5, seed: h2(n, 3), thick: 0.6, wild: 0.9 }, { at: P(e * (s.hw + 1.2), 0.7), way: inn.clone().multiplyScalar(3.4).add(v3(0, 6.5, 0)), from: 0.9, to: 5, n: 10, life: 4.2, seed: h2(n, 4), thick: 0.24, wild: 1.6 });
  });
  return { piece: done(k), spouts };
}
/** Pools of light on the road: flat, a hand above it, bent as the road is. */
export function pools(S: Sample[], list: { i: number; x: number; r: number; c: [number, number, number]; beat: boolean }[]): THREE.BufferGeometry {
  const pos: number[] = [], uvs: number[] = [], tint: number[] = [], idx: number[] = [], A = 7; for (const l of list) { const from = pos.length / 3; for (let i = 0; i <= A; i++) for (let j = 0; j <= A; j++) { const u = (i / A) * 2 - 1, v = (j / A) * 2 - 1, s = S[Math.max(0, Math.min(S.length - 1, l.i + Math.round((u * l.r) / 2)))], lat = -Math.max(-s.hw - 0.3, Math.min(s.hw + 0.3, l.x + v * l.r)), e = Math.min(1, Math.abs(lat) / s.hw); pos.push(s.x + s.rx * lat, s.y + s.ramp - lat * s.bank + (1 - e * e) * 0.2 + 0.24, s.z + s.rz * lat); uvs.push(u, (-lat - l.x) / l.r); tint.push(...l.c, l.beat ? 1 : 0); } for (let i = 0; i < A; i++) for (let j = 0; j < A; j++) { const a = from + i * (A + 1) + j, b = a + A + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setAttribute('aTint', new THREE.Float32BufferAttribute(tint, 4)); g.setIndex(idx); g.computeBoundingSphere(); return g;
}

// ---------------------------------------------------------------- 3 the road under a roof of pipes
interface Post { i: number; left: boolean; right: boolean }
/** portals over the high road; a leg stands only where it meets no other road, and where the main road runs at the same height there is none */
export function portalsOf(td: TrackData, edge: (x: number, z: number) => number): Post[] { const S = pathOf(td, 'deck'), out: Post[] = []; for (let i = 36; i < S.length - 34; i += 29) { const s = S[i], free = (lat: number) => { const p = beside(s, lat); return edge(p.x, p.z) > 2.3; }, level = td.main.samples.some(o => Math.hypot(o.x - s.x, o.z - s.z) < o.hw + s.hw + 6 && o.y + o.ramp > s.y + s.ramp - 1.5 && o.y < s.y + 30); if (level) continue; out.push({ i, left: free(-(s.hw + 2.9)), right: free(s.hw + 2.9) }); } return out; }
const ROOF: [number, number, Mat][] = [[-9.6, 0.82, CREAM], [-7.3, 0.46, RUST], [-5.7, 0.3, PIPE], [6.2, 0.36, YELLOW], [8.1, 0.62, OLIVE], [10.2, 0.44, PIPE]];
function portal(p: Post, s: Sample, drop: (x: number) => number, q: number): Piece {
  const k = new Works(q, dice(1500 + p.i)), L = s.hw + 2.9, bank = (x: number) => x * s.bank; k.truss(v3(-L - 0.6, 17.5, 0), v3(L + 0.6, 17.5, 0), 2.1, 1.7, 0.15, 10, YELLOW, DARK);
  for (const [e, on] of [[1, p.left], [-1, p.right]] as [number, boolean][]) { const x = e * L; if (!on) { k.use(DARK); k.block(x, 16.4, 0, 1.2, 1.4, 1.9, 0.08); continue; } const g = drop(x), y0 = Math.max(g - 0.5, bank(x) - 45); k.foot(x, 0, 3, 3, g + 1.2, g, STONE); k.use(OLIVE); k.bar(v3(x, y0, 0), v3(x, 18.4, 0), 0.52, 14); for (let y = Math.ceil(y0 / 6) * 6; y < 15; y += 6) collar(k, v3(x, y, 0), v3(0, 1, 0), 0.52, RUST, 0.16); k.ladder(x + e * 0.75, bank(x) + 0.5, 0, 15, e > 0 ? PI / 2 : -PI / 2, YELLOW); k.lamp(x - e * 1.1, 13.6, -0.9, 0.55, WARM, DARK, 0); if (k.fine) { k.use(DARK); k.block(x - e * 0.2, bank(x) + 1.1, -0.75, 0.9, 1.3, 0.4, 0.04); } }
  k.use(ALARM); for (const x of [-L, L]) { k.at(x, 19.1, 0); k.box(0.4, 0.4, 0.4, 0.1, 1); k.pop(); } k.use(YELLOW); for (let i = 0; i < 9; i++) { k.use(i % 2 ? BLACK : YELLOW); k.at(-8 + i * 2, 16.65, -0.98); k.box(1.9, 0.5, 0.06, 0.01, 1); k.pop(); } return done(k);
}
/** the pipes from one portal to the next, in the frame `home`; every third stretch has a loop that takes up the heat */
function roofPipes(S: Sample[], a: number, b: number, home: THREE.Matrix4, n: number, q: number): Piece {
  const k = new Works(q, dice(1550 + n)), st = Array.from({ length: 8 }, (_, i) => Math.round(a + ((b - a) * i) / 7)), secs = st.map(i => section(home, S, i)); ROOF.forEach(([x, r, m], c) => {
    const lvl = 18.65 + r, pts = secs.map(P => { const p = P(x, 0); p.y = P(0, 0).y + lvl; return p; }); if (n % 3 === 1 && c < 3) { const p = pts[3], o = pts[4], up = 4.2 - c * 0.9; pts.splice(4, 0, p.clone().add(v3(0, up, 0)), o.clone().add(v3(0, up, 0))); k.line(pts, r, m, r * 2.4, 14); } else { k.use(m); k.tube(pts, r, r > 0.4 ? 14 : 8, { cap: false }); for (let i = 0; i + 1 < pts.length; i += 2) collar(k, pts[i].clone().lerp(pts[i + 1], 0.5), pts[i + 1].clone().sub(pts[i]), r, RUST2, 0.12); }
  }); return done(k);
}
export interface Tower { i: number; e: number; r: number; high: number; fire: boolean }
/** columns that rise beside the high road: x and z from the sample, clear of every road */
export function towersOf(td: TrackData, edge: (x: number, z: number) => number): Tower[] { const S = pathOf(td, 'deck'), out: Tower[] = []; for (let i = 52, n = 0; i < S.length - 40; i += 27, n++) for (const e of n % 2 ? [1, -1] : [-1, 1]) { const s = S[i], p = beside(s, -e * (s.hw + 11.5)); if (edge(p.x, p.z) < 7.5) continue; out.push({ i, e, r: 2.4 + 1.1 * h2(i, 3), high: 20 + 19 * h2(i, 5), fire: out.length % 4 === 1 }); break; } return out; }
/** origin = the foot, `deck` = height of the road above it, -e x = towards the road */
function tower(t: Tower, deckAt: number, q: number): { piece: Piece; top: number } {
  const k = new Works(q, dice(1600 + t.i)), r = t.r, H = deckAt + t.high, m = [CREAM, DRAB, OLIVE][t.i % 3]; k.use(STONE); k.block(0, -4, 0, r * 3.1, 5, r * 3.1, 0.15); k.vessel(0, 0.8, 0, r, H, m, RUST, Math.round(H / 5)); const rim = (y: number) => { k.use(DARK); k.up(0, y, 0); k.turn([[-0.15, r], [-0.15, r + 1.6], [0.03, r + 1.6], [0.03, r]], 28, 0.02); k.pop(); k.rail(Array.from({ length: 13 }, (_, j) => v3(Math.cos((j / 12) * 2 * PI) * (r + 1.52), y, Math.sin((j / 12) * 2 * PI) * (r + 1.52))), 1.05, YELLOW); for (const a of [0.7, 2.5, 4.4]) k.lamp(Math.cos(a) * (r + 0.4), y + 2, Math.sin(a) * (r + 0.4), 0.36, WARM, DARK, PI / 2 - a); };
  for (let y = deckAt + 1.4; y < H - 3; y += 9) rim(y); if (deckAt > 14) rim(deckAt * 0.5); k.ladder(t.e * (r + 0.32), 0.8, 0, H * 0.9, t.e > 0 ? PI / 2 : -PI / 2, YELLOW); k.line([v3(0, H + 0.5, 0), v3(0, H + 2.4, 0), v3(-t.e * (r + 1.4), H + 2.4, 0), v3(-t.e * (r + 1.4), deckAt + 22.1, 0), v3(-t.e * 7.6, deckAt + 22.1, 0)], 0.42, PIPE, 1.4, 5); k.line([v3(t.e * (r + 1), 1.5, 1), v3(t.e * (r + 1), H * 0.8, 1), v3(t.e * r * 0.4, H * 0.8 + 1, 1)], 0.26, RUST, 0.9, 5);
  if (t.fire) { k.use(RUST2); k.up(0, H + 2, 0); k.turn([[0, 0.4], [0, 0.6], [5, 0.5], [5.4, 0.95], [6.2, 0.95], [6.2, 0.6]], 16, 0.04); k.pop(); } k.use(ALARM); k.at(r * 0.6, H + 1, 0); k.box(0.45, 0.45, 0.45, 0.1, 1); k.pop(); return { piece: done(k), top: H + (t.fire ? 8.2 : 2.6) };
}

// ---------------------------------------------------------------- 4 the sulphur mine
/** metres from the road edge to the middle of the belt (it runs on the right), height of its top, metres between two lumps */
const BELT = { off: 1.32, y: 1.78, step: 1.25, wide: 1.16 };
export const mineRun = (td: TrackData): [number, number] | null => { const S = pathOf(td, 'mine'), r = roofedRun(S); return r && [r[0] + 4, r[1] - 4]; };
const mineLights = (S: Sample[], [a, b]: [number, number]): Light[] => { const out: Light[] = []; for (let i = a + 3, n = 0; i < b; i += 9, n++) { const s = S[i]; out.push({ i, x: n % 2 ? s.hw + 1.7 : -(s.hw + 2.05), y: 6.7, c: [1, 0.7, 0.38], k: h2(n, 2) < 0.14 ? 4 : 24, beat: false }); if (n % 6 === 3) out.push({ i: i + 4, x: -(s.hw + 1.9), y: 7.6, c: [1, 0.05, 0.02], k: 20, beat: true }); } return out; };
const CHUTES = 118;
function mineWorks(S: Sample[], run: [number, number], from: number, to: number, home: THREE.Matrix4, seed: number, q: number): { piece: Piece; spouts: Spout[] } {
  const k = new Works(q, dice(seed)), D = k.dice, [a] = run, spouts: Spout[] = [], P = (i: number) => section(home, S, i);
  for (let i = from; i < to; i += 3) { // the belt on its trestles
    const s = S[i], A = P(i), B = P(Math.min(i + 3, to)), t = S[Math.min(i + 3, to)], x = -(s.hw + BELT.off), y = -(t.hw + BELT.off), W = BELT.wide / 2, bay = Math.floor((i - a) / 3); k.use(RUBBER); k.beam(A(x, BELT.y - 0.04), B(y, BELT.y - 0.04), 0.05, BELT.wide); k.beam(A(x, BELT.y - 0.62), B(y, BELT.y - 0.62), 0.04, BELT.wide * 0.94); k.use(YELLOW); for (const o of [-W - 0.09, W + 0.09]) k.beam(A(x + o, BELT.y - 0.08), B(y + o, BELT.y - 0.08), 0.26, 0.09); k.use(IRON); for (const o of [-W, W]) { k.bar(A(x + o * 1.16, -0.1), A(x + o, BELT.y - 0.1), 0.07, 6); } k.bar(A(x - W, 0.5), A(x + W, BELT.y - 0.7), 0.045, 5); k.use(STEEL); for (const u of [0.15, 0.48, 0.81]) { const p = A(x, BELT.y - 0.16).lerp(B(y, BELT.y - 0.16), u), c = A(x + W, BELT.y - 0.16).sub(A(x - W, BELT.y - 0.16)).multiplyScalar(0.5); k.bar(p.clone().sub(c), p.clone().add(c), 0.09, 8); }
    if (bay % 7 === 2 || bay % 7 === 3) { k.use(bay % 14 < 7 ? RUST : DRAB); k.grid(k.fine ? 10 : 5, 1, (u, v, o) => { const an = PI * u, p = (v ? B : A)((v ? y : x) + Math.cos(an) * (W + 0.16), BELT.y + 0.15 + Math.sin(an) * 0.78); o.x = p.x; o.y = p.y; o.z = p.z; o.s = u * 2; o.t = v * 6; }, { flip: true }); }
    k.use(SULPHUR); if (D() < 0.5) { const z = 0.25 + 0.5 * D(), p = A(x + (D() - 0.4) * 1.2, z * 0.1); k.at(p.x, p.y, p.z, D(), D() * 6, D()); k.box(z * 1.5, z * 0.6, z, z * 0.25, 1); k.pop(); }
  }
  for (let i = from + ((4 - ((from - a) % 4)) % 4); i < to; i += 4) { // steel sets, boards behind them, veins of sulphur in the wall
    const s = S[i], A = P(i), W = s.hw + TUNNEL_SHOULDER, n = Math.round((i - a) / 4), next = i + 4 <= to ? S[i + 4] : null, B = next && P(i + 4); const at = (Q: (x: number, y: number) => V, u: Sample, g: number, off = 0.5): V => { const [x, y] = tunnelArc(PI * g); return Q(x * (u.hw + TUNNEL_SHOULDER - off), y * (u.roof - off)); };
    k.use(n % 4 ? RUST2 : IRON); k.tube(Array.from({ length: 23 }, (_, c) => at(A, s, 0.035 + (0.93 * c) / 22)), 0.2, 6); for (const g of [0.3, 0.5, 0.7]) { const p = at(A, s, g, 0.62); k.at(p.x, p.y, p.z); k.box(0.62, 0.62, 0.62, 0.06, 1); k.pop(); }
    if (next && B) for (let c = 0; c < 13; c++) { const g = 0.1 + c * 0.066; if (h2(n * 13 + c, seed) > 0.42) continue; k.use(D() < 0.62 ? WOOD : D() < 0.5 ? RUST2 : ZINC2); const p = at(A, s, g, 0.24), r = at(B, next, g + (D() - 0.5) * 0.012, 0.24); k.beam(p.lerp(r, 0.04), r.clone().lerp(p, 0.04), 0.09, 0.5 + 0.3 * D()); }
    if (h2(n, seed + 3) < 0.6) for (let c = 0; c < (k.fine ? 13 : 5); c++) { const e = h2(n, 9) < 0.5 ? 1 : -1, y = 2.4 + 6.4 * D(), z = 0.28 + 0.7 * D() ** 2, p = A(e * (W - 0.15 - 0.5 * D()), y), d = (D() - 0.5) * 5; const f = P(i + 1)(0, 0).sub(A(0, 0)).normalize(); p.addScaledVector(f, d); k.use(c % 3 ? SULPHUR2 : SULPHUR); k.at(p.x, p.y, p.z, D() * 3, D() * 3, D() * 3); k.box(z, z * 0.7, z * 1.2, z * 0.16, 1); k.pop(); }
  }
  for (const l of mineLights(S, run)) if (l.i >= from && l.i < to) { const e = Math.sign(l.x), A = P(l.i), p = A(l.x, l.y); k.use(IRON); k.bar(A(l.x + e * 1.2, l.y + 0.7), A(l.x, l.y + 0.5), 0.06, 5); k.at(p.x, p.y, p.z); k.use(DARK); k.up(0, 0.1, 0); k.turn([[0, 0.5], [0.06, 0.52], [0.3, 0.16], [0.42, 0.12]], 16, 0.02); k.pop(); k.use(l.beat ? ALARM : l.k > 10 ? SODIUM : GAP); k.box(0.3, 0.34, 0.3, 0.1, 1); k.pop(); }
  for (let i = a + 60; i < to; i += CHUTES) if (i >= from) { // a chute from the level above, ore falls on the belt
    const s = S[i], A = P(i), x = -(s.hw + BELT.off), hi = A(x + 0.1, 13.4), lo = A(x - 0.1, 3.1), d = lo.clone().sub(hi); k.aim(hi.clone().lerp(lo, 0.5), d); k.use(ZINC2); const l = d.length(); for (const [o, w, h] of [[-0.75, 0.1, 1.3], [0.75, 0.1, 1.3]]) { k.at(o, 0, 0); k.box(w, h, l, 0.02, 1); k.pop(); } k.at(0, -0.6, 0); k.box(1.6, 0.1, l, 0.02, 1); k.pop(); k.at(0, 0.6, l * 0.1); k.box(1.6, 0.1, l * 0.8, 0.02, 1); k.pop(); k.pop(); k.use(YELLOW); for (const z of [-1.3, 1.3]) { const f = P(i + 1)(0, 0).sub(A(0, 0)).normalize().multiplyScalar(z); k.bar(A(x - 0.8, 0).add(f), hi.clone().add(f), 0.11, 6); } k.use(ALARM); const b = A(x + 0.9, 3.9); k.at(b.x, b.y, b.z); k.box(0.3, 0.3, 0.3, 0.08, 1); k.pop();
    spouts.push({ at: lo.clone().add(v3(0, 0.4, 0)), way: A(x + 3.4, 5.2).sub(lo), from: 0.5, to: 3.4, n: 14, life: 3.4, seed: h2(i, 5), thick: 0.42, wild: 1.2 });
  }
  return { piece: done(k), spouts };
}
/** Ore on the belt. Every lump runs to the place of the next one and hands its shape on, so the belt never jumps. */
export function oreSkin(): THREE.MeshStandardNodeMaterial {
  const m = new THREE.MeshStandardNodeMaterial({ metalness: 0, roughness: 0.92 }), run = time.mul(2.1).div(BELT.step), id = floor(float(instanceIndex).sub(floor(run))), rnd = (n: number) => fract(sin(id.mul(12.9898).add(n)).mul(43758.5453)); m.name = 'Fördergut';
  const a = rnd(1.7).mul(6.283), c = cos(a), s = sin(a), turn = (p: typeof TSL) => vec3(p.x.mul(c).sub(p.z.mul(s)), p.y, p.x.mul(s).add(p.z.mul(c))); m.positionNode = attribute('aFrom', 'vec3').add(attribute('aNext', 'vec3').mul(fract(run))).add(turn(positionGeometry).mul(vec3(rnd(3.1).mul(0.5).add(0.6), rnd(5.3).mul(0.55).add(0.4), rnd(7.9).mul(0.5).add(0.6))));
  m.normalNode = transformNormalToView(turn(normalGeometry)); const col = mix(vec3(0.46, 0.33, 0.045), vec3(0.2, 0.125, 0.05), rnd(9.7)); m.colorNode = vec4(col, 1); m.emissiveNode = col.mul(vec3(1, 0.6, 0.26)).mul(0.34); return m;
}
function ore(S: Sample[], [a, b]: [number, number], skin: THREE.Material): THREE.InstancedMesh {
  const at = (d: number) => { const f = a + d / 2, i = Math.min(b - 1, Math.floor(f)), t = f - i, s = S[i], n = S[i + 1], p = (u: Sample) => v3(u.x - u.rx * -(u.hw + BELT.off), u.y + u.ramp - (u.hw + BELT.off) * u.bank + BELT.y + 0.04, u.z - u.rz * -(u.hw + BELT.off)); return p(s).lerp(p(n), t); };
  const N = Math.floor(((b - a) * 2 - 2) / BELT.step), from = new Float32Array(N * 3), next = new Float32Array(N * 3), g = new THREE.IcosahedronGeometry(0.52, 1); { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const h = 0.78 + 0.34 * h2(Math.round(p.getX(i) * 9) + Math.round(p.getY(i) * 9) * 31, Math.round(p.getZ(i) * 9)); p.setXYZ(i, p.getX(i) * h, Math.max(-0.1, p.getY(i) * h * 0.8), p.getZ(i) * h); } g.computeVertexNormals(); }
  for (let i = 0; i < N; i++) { const p = at(i * BELT.step), q = at((i + 1) * BELT.step).sub(p); from.set([p.x, p.y, p.z], i * 3); next.set([q.x, q.y, q.z], i * 3); } g.setAttribute('aFrom', new THREE.InstancedBufferAttribute(from, 3)); g.setAttribute('aNext', new THREE.InstancedBufferAttribute(next, 3));
  const im = new THREE.InstancedMesh(g, skin, N), one = new THREE.Matrix4(); for (let i = 0; i < N; i++) im.setMatrixAt(i, one); im.name = 'Fördergut'; im.frustumCulled = false; im.receiveShadow = true; return im;
}

// ---------------------------------------------------------------- 5 the swamp gorge
export const gorgeRun = (td: TrackData): [number, number] | null => { const S = pathOf(td, 'gorge'); let a = 0; while (a < S.length && !S[a].canyon) a++; let b = a; while (b < S.length && S[b].canyon) b++; return b > a + 60 ? [a + 8, b - 8] : null; };
/** pale shelves on the rock, slime off them, a walkway, old pipes across with curtains of slime */
function swamp(S: Sample[], [a, b]: [number, number], from: number, to: number, home: THREE.Matrix4, faceOf: FaceOf, seed: number, q: number): Piece {
  const k = new Works(q, dice(seed)), D = k.dice, wall = (i: number, e: number, y: number) => { const f = faceOf(S[i], -e), l = faceOf(S[Math.max(0, i - 5)], -e), n = faceOf(S[Math.min(S.length - 1, i + 5)], -e); return f && l && n && y < Math.min(f[f.length - 1], l[l.length - 1], n[n.length - 1]) * 0.66 ? Math.max(0.55, reach(f, y)) : null; }; // (well below the rim, here and beside it: above it there is no rock to grow on)
  // (the wall leans back with height: big shelves have room only from 7 m up, lower ones stay small)
  for (let i = from; i < to; i += 3) for (const e of [1, -1]) {
    if (h2(i, e + 5) > 0.66) continue; const n = 4 + Math.floor(5 * D()), y0 = 3.4 + 13 * D(); for (let c = 0; c < n; c++) {
      const j = Math.min(S.length - 1, i + Math.round((D() - 0.5) * 5)), y = y0 + c * (0.75 + 0.6 * D()), w = wall(j, e, y); if (w === null) continue; const s = S[j], x = e * (s.hw + w + 0.25), r = Math.min(0.8 + 2.9 * D() * (1 - c / (n + 3)), (w + 0.05) / 1.2); if (r < 0.4) continue; // (its lip never reaches over the road)
      const p = section(home, S, j)(x, y), f = section(home, S, j + 1)(x, y).sub(p); k.aim(p, f); k.at(0, 0, 0, PI / 2, 0, 0);
      // (half a disc: thick at the rock, thin and a little drooping at its lip; rings of growth in two shades)
      const t0 = e > 0 ? PI / 2 : -PI / 2; k.use(c % 3 ? PALE : PALE2); k.turn([[-0.34 * r, r * 0.2], [-0.12 * r, r * 0.72], [0.02, r * 0.99], [0.1 * r, r], [0.17 * r, r * 0.6], [0.25 * r, r * 0.1]], k.fine ? 22 : 10, 0.02, { t0, t1: t0 + PI, mod: (th, _a, rr) => rr * (1 + 0.09 * Math.sin(th * 5 + c * 2) + 0.05 * Math.sin(th * 11 + i)) }); k.pop(); k.pop();
      if (k.fine) { k.use(SLIME); for (let d = 0; d < 3; d++) { const th = (D() - 0.5) * 2, o = p.clone().add(section(home, S, j)(x - e * r * 0.8 * Math.cos(th), y - 0.1).sub(p)).addScaledVector(f.clone().normalize(), Math.sin(th) * r * 0.8), l = 0.5 + 2.4 * D() ** 2; if (y - l > 0.6) k.tube([o, o.clone().add(v3(0.04, -l * 0.5, 0)), o.clone().add(v3(0, -l, 0))], t => 0.055 * (1 - t) + 0.012, 5, { cap: false }); } }
    }
  }
  for (let i = from + ((6 - ((from - a) % 6)) % 6); i < to; i += 6) { // the walkway on the left wall: grating on brackets, bays missing
    const w = wall(i, 1, 6.6), v = i + 6 <= b ? wall(Math.min(S.length - 1, i + 6), 1, 6.6) : null, n = Math.round((i - a) / 6); if (w === null || v === null) continue; const s = S[i], t = S[Math.min(S.length - 1, i + 6)], x = s.hw + Math.max(1.05, w - 0.45), y = t.hw + Math.max(1.05, v - 0.45), A = section(home, S, i), B = section(home, S, i + 6); k.use(RUST2); k.bar(A(x + 1.4, 5.2), A(x - 0.55, 6.4), 0.08, 5); k.bar(A(x + 1.6, 6.42), A(x - 0.6, 6.42), 0.09, 5); if (h2(n, 41) < 0.2) continue;
    k.use(DARK); k.beam(A(x, 6.55), B(y, 6.55), 0.07, 1.05); k.rail([A(x - 0.52, 6.58), B(y - 0.52, 6.58)], 1.05, n % 3 ? RUST : YELLOW); if (n % 5 === 2) { const p = A(x - 0.1, 8.7); k.use(IRON); k.bar(A(x + 0.5, 6.6), A(x + 0.5, 9), 0.05, 5); k.at(p.x, p.y, p.z); k.use(DARK); k.box(0.5, 0.2, 0.5, 0.05, 1); k.use(n % 10 === 2 ? SODIUM : GAP); k.at(0, -0.2, 0); k.box(0.3, 0.26, 0.3, 0.08, 1); k.pop(); k.pop(); } if (h2(n, 43) < 0.3) { k.use(SLIME); for (let c = 0; c < 6; c++) { const p = A(x - 0.4 + D() * 0.7, 6.4).lerp(B(y, 6.4), D()), l = 0.6 + 2.2 * D(); k.tube([p, p.clone().add(v3(0, -l, 0))], u => 0.05 * (1 - u) + 0.01, 4, { cap: false }); } }
  }
  for (let i = a + 44; i < to; i += 92) if (i >= from) { // an old pipe from wall to wall, one of two is torn
    const rim = (e: number) => { const f = faceOf(S[i], -e); return f ? reach(f, 21) : null; }, L = rim(1), R = rim(-1); if (L === null || R === null) continue; const s = S[i], A = section(home, S, i), xl = s.hw + L + 1, xr = -(s.hw + R + 1), torn = Math.round((i - a - 44) / 92) % 2 === 1, y = 21; for (const [r, h, m] of [[0.7, 0, RUST], [0.32, 1.5, PIPE]] as [number, number, Mat][]) { const seg = torn && r > 0.5 ? [[xr, -2.4], [3.6, xl]] : [[xr, xl]]; for (const [p, z] of seg) { k.use(m); const u = A(p, y + h), w = A(z, y + h - (torn && r > 0.5 && p > 0 ? 0 : 0)); k.tube([u, w], r, 14); for (let c = 0; c < 4; c++) collar(k, u.clone().lerp(w, (c + 0.5) / 4), w.clone().sub(u), r, RUST2, 0.13); } }
    for (let c = 0; c < (k.fine ? 34 : 12); c++) { const x = xr + (xl - xr) * D(); if (torn && x > -2.4 && x < 3.6) continue; const l = 1.2 + 3.8 * D() * D() + 1.1 * Math.sin((x - xr) * 0.6), p = A(x, y - 0.6), d = (D() - 0.5) * 0.9, f = section(home, S, i + 1)(0, 0).sub(A(0, 0)).normalize().multiplyScalar(d); p.add(f); k.use(c % 4 ? SLIME : PALE2); k.tube([p, p.clone().add(v3(0.05, -l * 0.55, 0)), p.clone().add(v3(0, -Math.min(5.2, Math.max(0.6, l)), 0))], u => 0.16 * (1 - u) ** 0.7 + 0.015, 5, { cap: false }); }
  }
  return done(k);
}
/** Puddles of methane at the foot of the walls: flat, a finger over the road. */
function puddles(S: Sample[], [a, b]: [number, number]): { geo: THREE.BufferGeometry; at: { i: number; x: number; r: number }[] } {
  const pos: number[] = [], rim: number[] = [], nor: number[] = [], uvs: number[] = [], idx: number[] = [], list: { i: number; x: number; r: number }[] = []; for (let i = a + 10, n = 0; i < b - 10; i += 13 + Math.floor(20 * h2(n, 71)), n++) { const s = S[i], e = h2(n, 73) < 0.5 ? 1 : -1, r = 3.4 + 5 * h2(n, 75); list.push({ i, x: e * (s.hw - r * 0.35), r }); }
  for (const { i, x, r } of list) { const from = pos.length / 3, A = 30, B = 5, seed = i * 0.7; for (let c = 0; c <= A; c++) for (let d = 0; d <= B; d++) { const an = (c / A) * 2 * PI, t = d / B, w = r * t * (1 + 0.22 * Math.sin(an * 3 + seed) + 0.13 * Math.sin(an * 7 + seed * 2)), along = Math.cos(an) * w * 1.9, s = S[Math.max(0, Math.min(S.length - 1, i + Math.round(along / 2)))], lat = -Math.max(-s.hw - 0.4, Math.min(s.hw + 0.4, x + Math.sin(an) * w)), e = Math.min(1, Math.abs(lat) / s.hw), off = along - Math.round(along / 2) * 2; pos.push(s.x + s.rx * lat + s.tx * off, s.y + s.ramp - lat * s.bank + (1 - e * e) * 0.2 + 0.2, s.z + s.rz * lat + s.tz * off); rim.push(1 - t * t); nor.push(0, 1, 0); uvs.push(t, c / A); } for (let c = 0; c < A; c++) for (let d = 0; d < B; d++) { const p = from + c * (B + 1) + d, q = p + B + 1; idx.push(p, p + 1, q, p + 1, q + 1, q); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setAttribute('aRim', new THREE.Float32BufferAttribute(rim, 1)); g.setIndex(idx); g.computeBoundingSphere(); return { geo: g, at: list };
}

// ---------------------------------------------------------------- 6 the hood over the rotor
/** its mouth hangs this high above the road, and this far reach the streaks it pulls in (m) */
export const HOOD = { low: 15.8, mouth: 14.6, far: 33 };
/** how far the road rises under the mouth, m: it climbs and leans there, the hood hangs level */
const hoodLift = (S: Sample[], at: number, x0: number) => { const s = S[at], R = HOOD.mouth + 1.5; let up = 0; for (let j = at - 9; j <= at + 9; j++) { const o = S[j]; if (!o) continue; const a = (o.x - s.x) * s.tx + (o.z - s.z) * s.tz, w = Math.sqrt(Math.max(0, R * R - a * a)); for (const x of [x0 - w, x0 + w]) if (Math.abs(x) < o.hw + 2) up = Math.max(up, o.y + o.ramp + x * o.bank + 0.2 - s.y - s.ramp); } return up; };
/** +x = left. `x0` = the axis of the rotor, `stack` = where the chimney stands (x), `ground` its height there. */
function exhaustHood(x0: number, half: number, stack: number, ground: (x: number, z: number) => number, bank: number, up: number, q: number): Piece {
  const k = new Works(q, dice(1801)), y = HOOD.low + up, L = half + 5.4, e = Math.sign(stack); k.up(x0, y, 0); k.use(OLIVE); k.turn([[-0.2, HOOD.mouth], [0, HOOD.mouth + 0.7], [0.7, HOOD.mouth + 0.7], [2.6, HOOD.mouth - 1.4], [6.4, 7.8], [8.4, 6.6], [11.6, 6.4]], 72, 0.12); k.use(DRAB); k.turn([[11.6, 6.1], [8.4, 6.3], [6.4, 7.5], [2.6, HOOD.mouth - 1.7], [0.7, HOOD.mouth + 0.35], [-0.2, HOOD.mouth - 0.05]], 72, 0.12); k.use(RUST); for (const [a, r] of [[2.6, HOOD.mouth - 1.4], [6.4, 7.8], [9.6, 6.55]]) k.turn([[a - 0.2, r - 0.1], [a - 0.2, r + 0.35], [a + 0.2, r + 0.35], [a + 0.2, r - 0.1]], 60, 0.03); k.pop();
  for (let i = 0; i < 16; i++) { const a = (i / 16) * 2 * PI; k.use(i % 2 ? YELLOW : BLACK); k.at(x0 + Math.cos(a) * (HOOD.mouth + 0.62), y + 0.36, Math.sin(a) * (HOOD.mouth + 0.62), 0, -a, 0); k.box(0.3, 0.74, 5.4, 0.04, 1); k.pop(); k.use(i % 4 === 0 ? ALARM : WARM); k.at(x0 + Math.cos(a) * (HOOD.mouth + 0.2), y - 0.26, Math.sin(a) * (HOOD.mouth + 0.2)); k.box(0.5, 0.2, 0.5, 0.05, 1); k.pop(); k.use(IRON); k.bar(v3(x0 + Math.cos(a) * (HOOD.mouth - 1.5), y + 2.6, Math.sin(a) * (HOOD.mouth - 1.5)), v3(x0 + Math.cos(a) * 7.9, y + 6.5, Math.sin(a) * 7.9), 0.12, 5); }
  // the gantry that carries it: two lattice girders over the road on four legs
  for (const z of [-8.6, 8.6]) { k.truss(v3(-L, 29.5 + up, z), v3(L, 29.5 + up, z), 3.2, 2.2, 0.24, 18, YELLOW, DARK); for (const s of [-1, 1]) { const g = ground(s * L, z), base = Math.min(g, s * L * bank); k.foot(s * L, z, 4, 4, base + 1, g, STONE); k.truss(v3(s * L, base + 0.4, z), v3(s * L, 29 + up, z), 2.1, 2.1, 0.2, Math.round((28 + up - base) / 3.2), YELLOW, DARK); k.lamp(s * (L - 1.4), 11, z - 1.6, 0.7, WARM, DARK, 0); } for (const s of [-1, 1]) { k.use(STEEL); k.bar(v3(x0 + s * 5.6, 28 + up, z), v3(x0 + s * 5.2, 26.6 + up, z * 0.5), 0.22, 7); k.bar(v3(x0 + s * 10, 28 + up, z), v3(x0 + s * 11.2, y + 3, z * 0.86), 0.14, 6); } }
  // duct, fan house and chimney beside the road
  const top = 33.4 + up; k.use(OLIVE); const way = [v3(x0, y + 11.4, 0), v3(x0, top, 0), v3(stack - e * 6, top, 0)], bow = [...Array.from({ length: 9 }, (_, i) => { const t = (i / 8) * (PI / 2), r = 7; return v3(x0 + e * r * (1 - Math.cos(t)), top - r + r * Math.sin(t), 0); }), way[2]]; k.tube([v3(x0, y + 11.2, 0), ...bow], 5.4, 26, { cap: false }); for (let i = 1; i < 7; i++) { const x = x0 + e * 8 + ((stack - e * 6 - x0 - e * 8) * i) / 7; collar(k, v3(x, top, 0), v3(1, 0, 0), 5.4, RUST, 0.22); }
  const g = ground(stack, 0); k.foot(stack, 0, 17, 15, g + 1.2, g - 1, STONE); k.clad(stack, g + 1, 0, 14, 40.5 + up - g, 12.5, { tints: LINING, big: 3.6, things: 0.3 }); k.use(DARK); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { k.at(stack, g + 6 + i * 3.4, s * 6.5, s * 0.5, 0, 0); k.box(9, 1.7, 0.16, 0.04, 1); k.pop(); } k.use(RUST); k.up(stack + e * 1.5, 40 + up, 0); k.turn([[0, 4.6], [1.5, 4.3], [27, 3.6], [27.6, 4.1], [28.6, 4.1], [28.6, 3.4]], 34, 0.1); k.pop(); k.use(CREAM); for (const a of [11, 20]) { k.up(stack + e * 1.5, 40 + up + a, 0); k.turn([[0, 3.9], [0, 4.25], [2.6, 4.2], [2.6, 3.8]], 34, 0.03); k.pop(); } k.use(ALARM); for (const a of [0.5, 2.6, 4.7]) { k.at(stack + e * 1.5 + Math.cos(a) * 4.2, 68 + up, Math.sin(a) * 4.2); k.box(0.6, 0.6, 0.6, 0.12, 1); k.pop(); } k.ladder(stack + e * 1.5, 41 + up, 4.9, 24, 0, YELLOW); return done(k);
}
function impeller(q: number): Piece { const k = new Works(q, dice(1811)); k.use(STEEL); k.up(0, 0, 0); k.turn([[-1.6, 0.01], [-1.1, 1.1], [0.4, 1.5], [1.3, 1.2], [1.3, 0.01]], 26, 0.1); k.pop(); for (let i = 0; i < 7; i++) { const a = (i / 7) * 2 * PI; k.use(i ? DRAB : YELLOW); k.at(0, 0, 0, 0, a, 0); k.grid(7, 3, (u, v, o) => { const r = 1.3 + 4.75 * u, w = (v - 0.5) * (1.5 + 1.7 * u), t = 0.75 - 0.4 * u; o.x = r; o.y = w * Math.sin(t); o.z = w * Math.cos(t) + 0.5 * u * u; o.s = r; o.t = w; }); k.grid(7, 3, (u, v, o) => { const r = 1.3 + 4.75 * u, w = (v - 0.5) * (1.5 + 1.7 * u), t = 0.75 - 0.4 * u; o.x = r; o.y = w * Math.sin(t) - 0.09; o.z = w * Math.cos(t) + 0.5 * u * u; o.s = r; o.t = w; }, { flip: true }); k.pop(); } return done(k); }
/** three funnels inside each other from the ground into the mouth, and streaks over the ground towards them */
function suction(x0: number, low: number, floorAt: (x: number, z: number) => number): THREE.BufferGeometry {
  const pos: number[] = [], uvs: number[] = [], sd: number[] = [], th: number[] = [], idx: number[] = [], add = (A: number, B: number, seed: number, thick: number, f: (u: number, v: number) => V) => { const from = pos.length / 3; for (let i = 0; i <= A; i++) for (let j = 0; j <= B; j++) { const p = f(i / A, j / B); pos.push(p.x, p.y, p.z); uvs.push(i / A, j / B); sd.push(seed); th.push(thick); } for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) { const a = from + i * (B + 1) + j, b = a + B + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); } };
  for (const [n, size] of [1, 0.74, 0.5].entries()) add(40, 14, n * 0.31, 0.5 - n * 0.1, (u, v) => { const r = (HOOD.mouth * 0.82 + 12 * (1 - v) ** 2.4) * size, a = u * 2 * PI, x = x0 + Math.cos(a) * r, z = Math.sin(a) * r, g = floorAt(x, z); return v3(x, g + 0.4 + (low + 2.4 - g) * v ** 1.35, z); });
  add(48, 10, 0.67, 0.62, (u, v) => { const r = HOOD.far - (HOOD.far - 9) * v, a = u * 2 * PI, x = x0 + Math.cos(a) * r, z = Math.sin(a) * r; return v3(x, floorAt(x, z) + 0.55 + 0.9 * v * v, z); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setAttribute('aSeed', new THREE.Float32BufferAttribute(sd, 1)); g.setAttribute('aThick', new THREE.Float32BufferAttribute(th, 1)); g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere(); return g;
}

// ---------------------------------------------------------------- 7 the burning hollow
/** half length along the road, half width, middle of each side beyond the road edge, level of the liquid below the road at the bridge (m) */
export const HOLLOW = { long: 96, wide: 40, off: 50, level: -14.4, deep: 3.4 };
export const hollowAt = (td: TrackData): Sample | null => { const b = pieceOf(td, 'bridge'); return td.def.id === 'malastare' && b ? td.main.samples[Math.min(td.main.samples.length - 1, b.idx + 14)] : null; };
/** 0 = outside, 1 = where the ground lies deepest */
const inHollow = (s: Sample, x: number, z: number) => { const dx = x - s.x, dz = z - s.z, a = dx * s.tx + dz * s.tz, l = Math.abs(dx * s.rx + dz * s.rz) - s.hw - HOLLOW.off, w = 1 + 0.12 * Math.sin(a * 0.07) + 0.08 * Math.sin(a * 0.19 + 1.3); return 1 - smooth(0.62, 1.06, Math.hypot(a / HOLLOW.long, l / (HOLLOW.wide * w))); };
export function pipeworksLand(td: TrackData, field: TerrainField): TerrainField {
  const s = hollowAt(td); if (!s) return field; const base = field.heightAt, floor = s.y + HOLLOW.level - HOLLOW.deep; field.heightAt = (x, z) => { const h = base(x, z), k = inHollow(s, x, z); return k > 0 && h > floor ? h + (floor - h) * k * smooth(5, 17, field.edgeDist(x, z)) : h; }; return field;
}
/** three pipes across the road on lattice pylons, one of them burst on the left. +x = left, y from the road. */
function pipeCrossing(half: number, ground: (x: number, z: number) => number, q: number): { piece: Piece; tear: V } {
  const k = new Works(q, dice(1901)), Y = 19.4, far = half + 96, tear = v3(half + 25, Y + 1.7, -2.6); for (const x of [half + 6.5, half + 48, half + 84, -half - 6.5, -half - 48, -half - 84]) { const g = Math.max(-34, ground(x, 0) - 1.5), n = Math.max(5, Math.round((Y - g) / 4)); for (const z of [-4.4, 4.4]) { k.truss(v3(x, g, z), v3(x, Y - 1.4, z * 0.66), 2, 2, 0.2, n, ZINC2, IRON); k.use(STONE); k.block(x, g - 2, z, 4.4, 3.4, 4.4, 0.2); } k.use(YELLOW); k.block(x, Y - 1.4, 0, 2.6, 1.3, 9.6, 0.08); k.use(ALARM); k.at(x, Y + 4.6, 0); k.box(0.5, 0.5, 0.5, 0.1, 1); k.pop(); k.lamp(x, Y - 2.6, -5, 0.8, WARM, DARK, 0); }
  const run = (z: number, r: number, m: Mat, from: number, to: number, y: number) => { k.use(m); k.tube([v3(from, y, z), v3(to, y, z)], r, 22); const n = Math.round(Math.abs(to - from) / 7); for (let i = 0; i <= n; i++) collar(k, v3(from + ((to - from) * i) / Math.max(1, n), y, z), v3(1, 0, 0), r, RUST2, 0.2); };
  run(2.7, 1.55, CREAM, -far, far, Y + 1.5); run(0, 0.8, OLIVE, -far, far, Y + 0.8); run(-2.6, 1.2, DRAB, -far, tear.x - 3, Y + 1.2); run(-2.6, 1.2, DRAB, tear.x + 4, far, Y + 1.2); for (const e of [-1, 1]) for (const [z, r, m] of [[2.7, 1.55, CREAM], [0, 0.8, OLIVE], [-2.6, 1.2, DRAB]] as [number, number, Mat][]) { const g = ground(e * (far + 9), z); k.line([v3(e * far, Y + r, z), v3(e * (far + 8), Y + r, z), v3(e * (far + 8), g - 1, z)], r, m, r * 2, 8); }
  // the lips of the burst pipe, bent outwards; a walk over the top
  for (const [x, d] of [[tear.x - 3, 1], [tear.x + 4, -1]]) for (let i = 0; i < 7; i++) { const a = (i / 7) * 2 * PI, o = v3(x, Y + 1.2 + Math.cos(a) * 1.15, -2.6 + Math.sin(a) * 1.15), t = o.clone().add(v3(d * (1.1 + 0.8 * h2(i, d)), Math.cos(a) * 1.1, Math.sin(a) * 1.1)); k.use(RUST2); k.beam(o, t, 0.1, 0.72); }
  k.gangway(0, Y + 3.3, 2.7, far * 2, 1.3, 0, DARK); return { piece: done(k), tear };
}

// ---------------------------------------------------------------- the course
export function pipeworksPlaces(td: TrackData): Place[] {
  if (td.def.id !== 'malastare') return []; const S = td.main.samples, out: Place[] = [], g = pieceOf(td, 'gate'), r = pieceOf(td, 'rotor'), h = hollowAt(td); if (g) for (const e of [-1, 1]) for (const z of [-20, 20]) out.push({ ...beside(S[g.idx], e * (g.hw + 13), z), r: 19 }); if (r) { const s = S[r.idx]; out.push({ ...beside(s, -(s.hw + 19)), r: 14 }); for (const e of [-1, 1]) out.push({ ...beside(s, e * (s.hw + 6)), r: 13 }); }
  if (h) for (const e of [-1, 1]) for (const z of [-58, 0, 58]) out.push({ ...beside(h, e * (h.hw + HOLLOW.off), z), r: 47 }); const edge = edgesOf(td), D = pathOf(td, 'deck'); for (const t of towersOf(td, edge)) out.push({ ...beside(D[t.i], -t.e * (D[t.i].hw + 11.5)), r: 8 }); return out;
}
export class Rohrwerk extends CourseSet {
  private readonly fan: THREE.Object3D[] = [];
  constructor(o: Input) {
    super(o, 'Malastare-100-Sprint'); const { td, heightAt } = o, S = td.main.samples, q = this.q, edge = edgesOf(td), next = o.dust, G = this.group;
    const vapour = this.keep(plumeSkin({ tint: [0.86, 0.86, 0.78], glow: [0.1, 0.05, 0.015], drift: 5 }, 'Dampf')), jet = this.keep(plumeSkin({ tint: [0.9, 0.88, 0.76], glow: [0.2, 0.095, 0.03] }, 'Leckdampf')), dusty = this.keep(plumeSkin({ tint: [0.3, 0.235, 0.09], glow: [0.055, 0.031, 0.007] }, 'Schwefelstaub')), swampy = this.keep(plumeSkin({ tint: [0.34, 0.44, 0.17], drift: 2 }, 'Methandunst')), soot = this.keep(plumeSkin({ tint: [0.05, 0.046, 0.04], glow: [0.62, 0.17, 0.02], root: 11, drift: 58 }, 'Ruß')), fall = this.keep(plumeSkin({ tint: [1, 1, 1], fire: true }, 'Brandfall'));
    const lit = this.keep(lampLit(o.skins.solid, 'beacon', 'Rohrwerk bei Lampenlicht')), glare = this.keep(lampLit(o.skins.solid, 'fire', 'Rohrwerk bei Feuerschein'));
    const air = (g: THREE.BufferGeometry, m: THREE.Material, to: THREE.Object3D, name: string, order = 5) => { const x = new THREE.Mesh(this.keep(g), m); x.name = name; x.renderOrder = order; x.castShadow = x.receiveShadow = false; to.add(x); return x; };
    const blow = (list: Spout[], m: THREE.Material, to: THREE.Object3D, name: string) => { if (next && list.length) air(spoutGeometry(list), m, to, name); };
    const lamps = (list: Light[], P: Sample[], home: THREE.Matrix4, from: number, to: number): Lamp[] => list.filter(l => l.i > from - 20 && l.i < to + 20).map(l => ({ p: section(home, P, l.i)(l.x - Math.sign(l.x) * 0.3, l.y), c: l.c, k: l.k, beat: l.beat }));
    const place = (p: Piece, to: THREE.Object3D, name: string, light?: Lamp[], skin = lit) => { if (light) { this.solid(bakeLamps(p.solid, light), skin, to, name); if (p.cloth) this.solid(p.cloth, o.skins.cloth, to, name); } else this.put(p, to, name); };
    // 1. the lock
    const gate = pieceOf(td, 'gate'); if (gate) { const s = S[gate.idx], f = this.frame(s), w = (x: number, z: number) => { const p = beside(s, -x, z); return heightAt(p.x, p.z) - s.y - s.ramp; }, l = pressureLock(gate, s, w, q); this.put(l.piece, f, 'Druckschleuse'); blow(l.spouts, vapour, f, 'Ventildampf'); }
    // 2. the collector
    const run = roofedRun(S); if (run) {
      const [a, b] = run, all = collectorLights(S, run), CH = 24; for (let i = a, n = 0; i < b; i += CH, n++) { const to = Math.min(b, i + CH), f = this.frame(S[(i + to) >> 1]); f.updateMatrixWorld(true); const c = collector(S, run, i, to, f.matrixWorld, 1400 + n, q); place(c.piece, f, 'Hauptsammler', lamps(all, S, f.matrixWorld, i, to)); blow(c.spouts, jet, f, 'Leckdampf'); }
      if (next) air(pools(S, all.filter(l => l.x).map(l => ({ i: l.i, x: l.x - Math.sign(l.x) * (l.beat ? 7 : 4.5), r: l.beat ? 15 : 10, c: (l.beat ? [0.5, 0.012, 0.006] : [0.34, 0.17, 0.05]) as [number, number, number], beat: l.beat }))), this.keep(poolSkin()), G, 'Lampenschein', 3);
    }
    // 3. the high road
    const D = pathOf(td, 'deck'); if (D.length) {
      const posts = portalsOf(td, edge); posts.forEach((p, n) => { const s = D[p.i], f = this.frame(s); this.put(portal(p, s, x => { const w = beside(s, -x); return heightAt(w.x, w.z) - s.y - s.ramp; }, q), f, 'Rohrportal'); const e = posts[n + 1]; if (!e) return; const h = this.frame(D[(p.i + e.i) >> 1]); h.updateMatrixWorld(true); this.put(roofPipes(D, p.i, e.i, h.matrixWorld, n, q), h, 'Rohrdach'); });
      const fires: { p: V; long: number; wide: number; seed: number }[] = [], steam: Spout[] = []; towersOf(td, edge).forEach((t, n) => { const s = D[t.i], w = beside(s, -t.e * (s.hw + 11.5)), g = heightAt(w.x, w.z), f = new THREE.Group(); f.position.set(w.x, g, w.z); f.rotation.y = Math.atan2(s.tx, s.tz); G.add(f); const b = tower(t, Math.max(2, s.y + s.ramp - g), q); this.put(b.piece, f, 'Kolonne'); const top = v3(w.x, g + b.top, w.z); if (t.fire) fires.push({ p: top, long: 15, wide: 6.5, seed: (n * 0.37) % 1 }); else if (n % 2) steam.push({ at: top, way: v3(0, 19, 0), from: 0.8, to: 7, n: 15, life: 5.5, seed: h2(n, 6), thick: 0.42, wild: 2 }); });
      if (next && fires.length) air(sheets(fires, false), this.keep(flareSkin()), G, 'Kolonnenfackel', 6); blow(steam, vapour, G, 'Kolonnendampf');
    }
    // 4. the mine
    const M = pathOf(td, 'mine'), mine = mineRun(td); if (mine) {
      const [a, b] = mine, all = mineLights(M, mine), CH = 27, dust: Spout[] = []; for (let i = a, n = 0; i < b; i += CH, n++) { const to = Math.min(b, i + CH), f = this.frame(M[(i + to) >> 1]); f.updateMatrixWorld(true); const w = mineWorks(M, mine, i, to, f.matrixWorld, 1700 + n, q); place(w.piece, f, 'Schwefelstollen', lamps(all, M, f.matrixWorld, i, to)); for (const s of w.spouts) dust.push({ ...s, at: s.at.clone().applyMatrix4(f.matrixWorld), way: s.way.clone().transformDirection(f.matrixWorld).multiplyScalar(s.way.length()) }); }
      blow(dust, dusty, G, 'Schwefelstaub'); if (next) { const im = ore(M, mine, this.keep(oreSkin())); this.keep(im.geometry); this.keep(im); G.add(im); air(pools(M, all.filter(l => l.k > 10).map(l => ({ i: l.i, x: l.x - Math.sign(l.x) * 4, r: 9, c: (l.beat ? [0.4, 0.01, 0.005] : [0.4, 0.19, 0.045]) as [number, number, number], beat: l.beat }))), this.keep(poolSkin()), G, 'Lampenschein', 3); }
    }
    // 5. the gorge
    const K = pathOf(td, 'gorge'), gorge = gorgeRun(td); if (gorge) {
      const [a, b] = gorge, CH = 30, face = overRoad(o.faceOf); for (let i = a, n = 0; i < b; i += CH, n++) { const to = Math.min(b, i + CH), f = this.frame(K[(i + to) >> 1]); f.updateMatrixWorld(true); const p = swamp(K, gorge, i, to, f.matrixWorld, face, 2000 + n, q); if (p.solid.attributes.position.count) this.put(p, f, 'Sumpfklamm'); else p.solid.dispose(); }
      const { geo, at } = puddles(K, gorge); if (next) { air(geo, this.keep(slickSkin(false)), G, 'Methanlache', 2).receiveShadow = true; blow(at.map((p, n) => { const s = K[p.i], w = beside(s, -p.x); return { at: v3(w.x, s.y + s.ramp + p.x * s.bank + 0.5, w.z), way: v3(0, 4.4 + 3 * h2(n, 8), 0), from: 1.2, to: 4.6, n: 7, life: 6.5, seed: h2(n, 9), thick: 0.3, wild: 2.4 }; }), swampy, G, 'Methandunst'); } else geo.dispose();
    }
    // 6. the hood
    const rotor = pieceOf(td, 'rotor'); if (rotor) {
      const s = S[rotor.idx], f = this.frame(s), x0 = -rotor.lat, up = hoodLift(S, rotor.idx, x0), e = Math.sign(x0) || 1, stack = e * (s.hw + 19), low = (x: number, z: number) => { const p = beside(s, -x, z); return heightAt(p.x, p.z) - s.y - s.ramp; }, floorAt = (x: number, z: number) => (Math.abs(x) < s.hw + 1 ? x * s.bank + 0.2 : Math.max(low(x, z), -6)); this.put(exhaustHood(x0, s.hw, stack, low, s.bank, up, q), f, 'Absaughaube'); const w = new THREE.Group(); w.position.set(x0, HOOD.low + up + 8.2, 0); f.add(w); this.put(impeller(q), w, 'Laufrad'); this.fan.push(w); if (next) air(suction(x0, HOOD.low + up, floorAt), this.keep(drawSkin()), f, 'Methansog');
      blow([{ at: v3(stack + e * 1.5, 69 + up, 0), way: v3(0, 34, 0), from: 3, to: 17, n: 26, life: 9, seed: 0.3, thick: 0.4, wild: 5 }], vapour, f, 'Abluft');
    }
    // 7. the burning hollow
    const h = hollowAt(td); if (h) {
      const f = this.frame(h), low = (x: number, z: number) => { const p = beside(h, -x, z); return heightAt(p.x, p.z) - h.y - h.ramp; }, c = pipeCrossing(h.hw, low, q), Y = HOLLOW.level, fires: { p: V; wide: number; high: number; seed: number }[] = [], smoke: Spout[] = [], burn: Lamp[] = [], sheet: number[] = [], idx: number[] = [];
      for (const e of [-1, 1]) for (let n = 0; n < 46; n++) { const a = h2(n, e + 11) * 2 * PI, r = 0.86 * Math.sqrt(h2(n, e + 13)), z = Math.cos(a) * r * HOLLOW.long, x = e * (h.hw + HOLLOW.off + Math.sin(a) * r * HOLLOW.wide); if (Math.abs(x) < h.hw + 15) continue; const big = h2(n, e + 17), p = v3(x, Y - 0.2, z); fires.push({ p, wide: 10 + 17 * big, high: 5 + 13 * big * big, seed: h2(n, e + 19) }); if (n % 4 === 0) smoke.push({ at: p.clone().add(v3(0, 4 + 6 * big, 0)), way: v3(0, 62 + 26 * big, 0), from: 3.4, to: 21, n: 24, life: 11, seed: h2(n, e), thick: 0.55, wild: 6 }); if (n % 3 === 0) burn.push({ p: p.clone().add(v3(0, 4, 0)), c: [1, 0.4, 0.1], k: 95, beat: true }); }
      burn.push({ p: c.tear.clone().add(v3(0, -2, 0)), c: [1, 0.4, 0.1], k: 90, beat: true }); this.solid(bakeLamps(c.piece.solid, burn, 90), glare, f, 'Leitungsbrücke'); if (c.piece.cloth) this.solid(c.piece.cloth, o.skins.cloth, f, 'Leitungsbrücke');
      if (next) {
        for (const e of [-1, 1]) { const from = sheet.length / 3, A = 24, B = 10; for (let i = 0; i <= A; i++) for (let j = 0; j <= B; j++) sheet.push(e * (h.hw + 7 + (HOLLOW.wide * 2 + 18) * (j / B)), Y, (i / A - 0.5) * 2.3 * HOLLOW.long); for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) { const a = from + i * (B + 1) + j, b = a + B + 1; if (e > 0) idx.push(a, b, a + 1, a + 1, b, b + 1); else idx.push(a, a + 1, b, a + 1, b + 1, b); } }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(sheet, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(sheet.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((sheet.length / 3) * 2), 2)); g.setIndex(idx); g.computeBoundingSphere(); air(g, this.keep(slickSkin(true)), f, 'Brennender See', 0).receiveShadow = true;
        air(blazeGeometry(fires), this.keep(blazeSkin()), f, 'Seebrand', 6); blow(smoke, soot, f, 'Ruß'); blow([{ at: c.tear, way: v3(2, Y - c.tear.y + 1, 0), from: 1.2, to: 4.6, n: 40, life: 1.5, seed: 0.2, thick: 0.85, wild: 1.3 }, { at: c.tear, way: v3(0, 7, 0), from: 1.4, to: 5, n: 18, life: 1.1, seed: 0.6, thick: 0.8, wild: 1.4 }], fall, f, 'Brandfall');
      }
    }
    RACE.value = 0;
  }
  update(t: number, eye?: THREE.Vector3, pods?: { pos: THREE.Vector3; dead: number }[]) { super.update(t, eye, pods); RACE.value = t; for (const f of this.fan) f.rotation.y = -t * 5.2; }
}
