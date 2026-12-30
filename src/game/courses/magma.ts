// ===== Magma-Inferno: what stands only on this course (plan step 2NA) =====
// A smelter that nobody runs any more has grown into the gorge: a drive on a bridge turns the rotor, weights on chains lift the doors of the gate, a
// channel of melt crosses the road between them. The block that rolls over the road is a bomb out of a crater, it glows and trails smoke. In the long
// cave, a tube melt has left behind, veins in the wall light up one after the other as if something came past, melt drips beside the road and
// the floor is glass in places. Every minute the ground shakes: cracks beside the road open, glow, and close again.
// Everything here is looks only: it keeps off the road or hangs high above it. All of it follows from the clock of the world or of the race.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { dice } from '../buildings';
import { stuff } from '../buildings/kit';
import { ALARM, DARK, GAP, IRON, Works } from '../buildings/parts';
import { done } from '../buildings/pieces';
import { meltLight } from '../lavaCrust';
import { GLASS } from '../render/lavaGround';
import { macroTexture } from '../textures';
import { boulderShape } from '../setPieces';
import { boulderState, gateDrop, rotorAngle, type Sample, type SetPiece, type TrackData } from '../trackBuilder';
import { vaultAt } from './howler';
import { pathOf, pieceOf } from './pipeworks';
import { beside, CourseSet, h2, overRoad, PI, v3, type FaceOf, type Input, type Place } from './shared';
import { uniform } from '../render/shared';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { abs, attribute, cameraProjectionMatrix, cameraViewMatrix, clamp, exp, float, fract, max, mix, oneMinus, positionLocal, positionWorld, smoothstep, texture, time, uv, vec2, vec3, vec4 } = TSL;
type V = THREE.Vector3;
const FIRED = stuff(0x928b82, 0.7, 0), FADED = stuff(0x7d766e, 0.74, 0), SCORCH = stuff(0x57514b, 0.8, 0), PLATE = stuff(0x5c5650, 0.6, 1), STONE = stuff(0x413e3b, 0.92, 2);

// ---------------------------------------------------------------- the clock of the ground
/** Seconds from one tremor to the next, and when the first one comes. */
export const QUAKE_EVERY = 53, QUAKE_FIRST = 24;
/** `shake` = how hard the ground trembles, `open` = how far the cracks gape, both 0 … 1. */
export function quakeAt(t: number): { shake: number; open: number } {
  if (t < QUAKE_FIRST) return { shake: 0, open: 0 }; const u = (t - QUAKE_FIRST) % QUAKE_EVERY, r = (a: number, b: number) => { const c = Math.min(1, Math.max(0, (u - a) / (b - a))); return c * c * (3 - 2 * c); };
  return { shake: r(0, 0.7) * (1 - r(2.6, 4.6)) * (0.82 + 0.18 * Math.sin(u * 7)), open: r(0.1, 1.5) * Math.exp(-Math.max(0, u - 3) / 8) };
}
const GAPE = uniform(0);

// ---------------------------------------------------------------- places
/** samples of the long cave of the main road */
export function tubesOf(S: Sample[]): [number, number][] { const out: [number, number][] = []; let a = -1; for (let i = 0; i <= S.length; i++) { const on = i < S.length && S[i].roof > 0 && S[i].tun === 3; if (on && a < 0) a = i; if (!on && a >= 0) { if (i - a > 8) out.push([a, i - 1]); a = -1; } } return out; }
export function tubeOf(S: Sample[]): [number, number] | null { let best: [number, number] | null = null, a = -1; for (let i = 0; i <= S.length; i++) { const on = i < S.length && S[i].roof > 0 && S[i].tun === 3; if (on && a < 0) a = i; if (!on && a >= 0) { if (!best || i - a > best[1] - best[0]) best = [a, i - 1]; a = -1; } } return best; }
export interface Crack { pts: [number, number][]; wide: number; seed: number }
/** Cracks in the open land, 9 … 24 m beside the road and clear of every other one: points in the plan (x, z). */
export function cracksOf(td: TrackData): Crack[] {
  const S = td.main.samples, r = dice(4711), roads = td.paths.flatMap(p => p.samples.filter((_, i) => i % 3 === 0)), free = (x: number, z: number) => roads.every(s => (s.x - x) ** 2 + (s.z - z) ** 2 > (s.hw + 6) ** 2), out: Crack[] = [];
  for (let i = 90; i < S.length - 90; i += 118) for (const side of [-1, 1]) {
    const s = S[i]; if (r() < 0.25 || s.canyon || s.roof > 0 || s.lake || s.gap || s.bridge || s.ramp > 0) continue; let lat = side * (s.hw + 9 + 13 * r()), k = i, turn = 0; const pts: [number, number][] = [], n = 13 + Math.floor(9 * r());
    for (let j = 0; j < n; j++) { const q = S[Math.min(S.length - 1, k)], p = beside(q, lat); if (!free(p.x, p.z)) break; pts.push([p.x, p.z]); turn = turn * 0.4 + (r() - 0.5) * 3.4; lat += turn; lat = side * Math.max(q.hw + 7.5, Math.min(q.hw + 27, Math.abs(lat))); k += 1 + Math.floor(r() * 2); }
    if (pts.length > 8) out.push({ pts, wide: 1.3 + 1.5 * r(), seed: r() });
  } return out;
}
export function magmaPlaces(td: TrackData): Place[] { return cracksOf(td).map(c => { const a = c.pts[0], b = c.pts[c.pts.length - 1]; return { x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, r: Math.min(20, Math.hypot(a[0] - b[0], a[1] - b[1]) / 2 + 3) }; }); }

/** Where the rims of the gorge stand at a sample: metres from the middle of the road and over it. */
const rimOf = (face: FaceOf, s: Sample, side: number) => { const f = face(s, side); return f ? { lat: s.hw + f[f.length - 2], y: Math.max(f[f.length - 1], 19) } : { lat: s.hw + 12, y: 19 }; };

// ---------------------------------------------------------------- the smelter in the gorge. Frame of a sample: +x = left, +z = along the road
interface Span { l: { lat: number; y: number }; r: { lat: number; y: number }; y: number }
/** Two lattice girders from rim to rim on blocks of masonry, tiles hang below them where the heat comes up. */
function bridge(k: Works, { l, r, y }: Span, wide: number) {
  const a = l.lat + 6, b = -(r.lat + 6); for (const e of [-1, 1]) k.truss(v3(a, y, e * wide), v3(b, y, e * wide), 3.4, 1.7, 0.2, Math.round((a - b) / 4.2), PLATE, IRON);
  for (const [x, rim] of [[a, l.y], [b, r.y]] as const) { k.use(STONE); k.block(x, rim - 9, 0, 9, 10.4, wide * 2 + 5, 0.3); k.use(SCORCH); k.block(x, rim + 1.4, 0, 6.6, y - rim - 0.2, wide * 2 + 3, 0.24); k.lamp(x - Math.sign(x) * 3.4, y + 3.1, 0, 0.8, ALARM, DARK, 0); }
  const n = Math.round((a - b) / (k.fine ? 3.1 : 6)); for (let i = 1; i < n; i++) { const x = a + ((b - a) * i) / n; k.use(h2(i, 3) < 0.6 ? FADED : SCORCH); for (const e of [-1, 1]) { k.at(x, y - 2.9 - 0.3 * h2(i, 7 + e), e * (wide + 0.5), e * 0.16, 0, 0); k.plate(k.fine ? 2.9 : 5.7, 3.1, 0.22, 0.05); k.pop(); } if (k.fine && i % 2) { k.use(DARK); k.beam(v3(x, y - 1.6, -wide), v3(x, y - 1.6, wide), 0.3, 0.4); } }
}
/** The drive over the rotor: a gear house, four motors round it, a collar in which the shaft turns. `hub` = x of the shaft. */
function drive(q: number, sp: Span, hub: number) {
  const k = new Works(q, dice(8101)), y = sp.y; bridge(k, sp, 5.2); k.use(FIRED); k.block(hub, y + 1.4, 0, 9.6, 5.6, 9.6, 0.35); k.use(SCORCH); k.block(hub, y + 7, 0, 6.4, 1.6, 6.4, 0.25); k.use(IRON); k.up(hub, 0, 0); k.turn([[y - 4.4, 1.3], [y - 4.4, 2.7], [y - 2.6, 3.4], [y + 1.5, 3.4], [y + 1.5, 1.3]], 30, 0.1); k.pop();
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { k.vessel(hub + x * 7.4, y + 1.6, z * 2.6, 1.5, 4.8, PLATE, SCORCH, 3); k.line([v3(hub + x * 7.4, y + 6.6, z * 2.6), v3(hub + x * 7.4, y + 8, z * 2.6), v3(hub + x * 3, y + 8, z * 2.6)], 0.3, SCORCH, 0.8, 3); } k.lamp(hub, y + 9.4, 0, 0.9, ALARM, DARK); return done(k);
}
/** The shaft itself, from the gear house to the head of the rotor: a screw, so that one sees it turn. */
function shaft(q: number, from: number, to: number) {
  const k = new Works(q, dice(8102)); k.use(PLATE); k.up(0, 0, 0); k.turn([[from, 0.1], [from, 0.92], [from + 1.2, 0.92], [from + 1.6, 0.6], [to, 0.6]], 20, 0.05); k.pop(); k.use(SCORCH); const n = Math.round((to - from - 2) * 3); k.tube(Array.from({ length: n + 1 }, (_, i) => { const t = i / n, a = t * (to - from) * 0.9; return v3(Math.cos(a) * 0.68, from + 1.8 + (to - from - 2) * t, Math.sin(a) * 0.68); }), 0.13, 6, { cap: true }); return done(k);
}
/** The hoist over the gate: three drums under a tiled hood. */
function hoistHouse(q: number, sp: Span, half: number) {
  const k = new Works(q, dice(8111)), y = sp.y; bridge(k, sp, 4.4); for (const x of [-half * 0.6, 0, half * 0.6]) { k.at(x, y + 3.5, 0, 0, PI / 2, 0); k.use(IRON); k.turn([[-3, 0.3], [-3, 2], [-2.6, 2], [-2.6, 1.4], [2.6, 1.4], [2.6, 2], [3, 2], [3, 0.3]], 26, 0.06); k.use(DARK); for (let i = -4; i <= 4; i++) k.torus(1.46, 0.12, i * 0.52, 24, 5); k.pop(); for (const e of [-1, 1]) { k.use(SCORCH); k.block(x + e * 3.5, y + 1.6, 0, 0.7, 4.2, 5, 0.1); } }
  k.use(FADED); for (const e of [-1, 1]) { k.at(0, y + 7.2, e * 2.6, e * 0.5, 0, 0); k.plate(half * 1.75, 6, 0.3, 0.06); k.pop(); } k.lamp(0, y + 9.3, 0, 0.8, ALARM, DARK); return done(k);
}
/** One weight of tiles in an iron cage, its eye at y = 0. */
function weight(q: number) { const k = new Works(q, dice(8112)); k.use(SCORCH); k.block(0, -5.2, 0, 1.7, 4.6, 2.6, 0.12); k.use(FIRED); for (let i = 0; i < 3; i++) k.block(0, -5 + i * 1.5, 0, 1.86, 1.2, 2.76, 0.1); k.use(IRON); for (const e of [-1, 1]) k.beam(v3(0, -5.4, e * 1.45), v3(0, 0, e * 0.2), 0.24, 0.3); return done(k); }
/** A channel of fired clay on the bridge; the melt in it is a mesh of its own. */
function channel(q: number, sp: Span) {
  const k = new Works(q, dice(8121)), y = sp.y + 2, a = sp.l.lat + 9, b = -(sp.r.lat + 9), L = a - b; bridge(k, sp, 2.6); k.use(FADED); k.block((a + b) / 2, y - 0.5, 0, L, 0.7, 4.6, 0.1); const n = Math.round(L / 4); for (let i = 0; i < n; i++) for (const e of [-1, 1]) { if (h2(i * 3 + e, 17) < 0.24) continue; /* (here a tile has come off, the melt shows) */ k.use(h2(i, e) < 0.5 ? FIRED : h2(i, e) < 0.85 ? FADED : SCORCH); k.block(b + (i + 0.5) * (L / n), y, e * 2.05, L / n - 0.12, 1.7 + 0.2 * h2(e, i), 0.55, 0.06); } k.use(GAP); return done(k);
}

// ---------------------------------------------------------------- ribbons on walls and land
interface Ribbon { p: V[]; across: V[]; wide: number[]; way: number[]; seed: number }
function ribbons(list: Ribbon[], grow = 1): THREE.BufferGeometry {
  const pos: number[] = [], uvs: number[] = [], way: number[] = [], sd: number[] = [], idx: number[] = []; for (const r of list) { const from = pos.length / 3; let l = 0; r.p.forEach((p, i) => { if (i) l += p.distanceTo(r.p[i - 1]); const a = r.across[i], w = r.wide[i] * grow; for (const e of [-1, 1]) { pos.push(p.x + a.x * w * e, p.y + a.y * w * e, p.z + a.z * w * e); uvs.push((e + 1) / 2, l); way.push(r.way[i]); sd.push(r.seed); } if (i) { const k = from + i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); } }); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setAttribute('aWay', new THREE.Float32BufferAttribute(way, 1)); g.setAttribute('aSeed', new THREE.Float32BufferAttribute(sd, 1)); g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere(); return g;
}
/** Veins that wander over the vault of a cave from its foot towards the haunch, never over the middle of the road. */
export function veinsOf(S: Sample[], [a, b]: [number, number], n: number, swell: Input['swell'], size = 1): Ribbon[] {
  const out: Ribbon[] = []; for (let c = 0; c < n; c++) {
    const r = dice(5200 + c + Math.round(size * 90)), mid = Math.round(a + 10 + ((b - a - 20) * (c + 0.2 + 0.6 * r())) / n), side = c % 2 ? 1 : -1, p: V[] = [], across: V[] = [], wide: number[] = [], way: number[] = [], len = 16 + Math.floor(14 * r()); let u = -9 * size, ang = 0.06 + 0.5 * r(), dir = 0.03 + 0.05 * r();
    const spot = (x: number, w: number) => vaultAt(S, mid, side, x, Math.max(0.02, Math.min(1.22, w)), 0.07, swell); for (let i = 0; i < len; i++) { const q = spot(u, ang), e = spot(u, ang + 0.05).sub(spot(u, ang - 0.05)).normalize(), f = spot(u + 0.8, ang).sub(spot(u - 0.8, ang)).normalize(); p.push(q); across.push(e.multiplyScalar(0.72).addScaledVector(f, -0.5 * Math.sign(dir)).normalize()); wide.push(size * (0.1 + 0.34 * Math.sin((PI * (i + 0.4)) / len) * (0.6 + 0.8 * r()))); way.push(S[Math.max(0, Math.min(S.length - 1, mid + Math.round(u / 2)))].s); u += size * (0.8 + 0.9 * r()); dir = dir * 0.62 + (r() - 0.44) * 0.075; ang += dir; if (ang > 1.18) dir = -0.05; if (ang < 0.04) dir = 0.05; }
    out.push({ p, across, wide, way, seed: r() });
  } return out;
}

// ---------------------------------------------------------------- the terrace beside the start
/** A tongue of a flow that came to rest: `long` × `wide` m from its middle, `high` m thick at the front, `hot` 0 … 1 = how much still glows in its toe. */
export interface Tongue { x: number; z: number; yaw: number; long: number; wide: number; high: number; /** m it lies over the land, on older ones */ lift: number; seed: number; hot: number }
/** Tongues that ran over each other on both sides of the start, which is a bridge some thirty metres over the land here. They pile up towards it, step by step.
 *  None reaches a road. */
export function tonguesOf(td: TrackData, edgeDist: Input['edgeDist'], n: number): Tongue[] {
  const S = td.main.samples, N = S.length, r = dice(6600), out: Tongue[] = []; for (let t = 0; t < n * 5 && out.length < n; t++) {
    const s = S[(Math.round(-105 + 260 * r()) + N) % N], side = r() < 0.5 ? -1 : 1, far = r() ** 1.5, long = 17 + 23 * r(), wide = long * (0.44 + 0.24 * r()), lat = side * (s.hw + 9 + long + 105 * far), p = beside(s, lat, (r() - 0.5) * 5), o: Tongue = { ...p, yaw: Math.atan2(side * s.rx, side * s.rz) + (r() - 0.5) * 1.2, long, wide, high: 2.4 + 3.4 * r(), lift: (1 - far) ** 2 * 9 * r(), seed: r(), hot: Math.max(0, r() * 1.5 - 0.55) }; if (edgeDist(p.x, p.z) < long * 1.25 + 5) continue; out.push(o);
  } return out;
}
/** All tongues in one mesh, draped over the land: level on top, steep and round at the rim, the front swollen. uv: x = 0 middle … 1 rim, y = metres down the flow. */
export function tongueGeometry(list: Tongue[], heightAt: Input['heightAt'], fine: boolean): THREE.BufferGeometry {
  const pos: number[] = [], uvs: number[] = [], sd: number[] = [], hot: number[] = [], idx: number[] = [], A = fine ? 48 : 24, R = fine ? [0, 0.3, 0.55, 0.74, 0.86, 0.93, 0.97, 1, 1.035] : [0, 0.45, 0.8, 0.96, 1.03];
  for (const o of list) { const from = pos.length / 3, c = Math.cos(o.yaw), s = Math.sin(o.yaw), mid = heightAt(o.x, o.z); R.forEach((q, j) => { for (let i = 0; i <= A; i++) {
    const w = (i / A) * PI * 2, ahead = Math.cos(w), out = 1 + 0.13 * Math.sin(w * 3 + o.seed * 40) + 0.08 * Math.sin(w * 5 + o.seed * 90) + 0.05 * Math.sin(w * 9 + o.seed * 23), along = ahead * o.long * q * out, across = Math.sin(w) * o.wide * q * out * (0.82 + 0.3 * (ahead + 1) / 2), x = o.x + s * along + c * across, z = o.z + c * along - s * across, land = heightAt(x, z), thick = o.high * (0.62 + 0.38 * Math.max(0, ahead) * q) * Math.sqrt(Math.max(0, 1 - Math.min(1, q) ** 5));
    pos.push(x, j === R.length - 1 ? land - 1.4 : land * 0.55 + Math.max(land, mid - 2) * 0.45 + thick + o.lift * (q < 0.95 ? 1 : 0.86), z); uvs.push(q, along); sd.push(o.seed); hot.push(o.hot * Math.max(0, ahead)); if (j && i) { const k = from + j * (A + 1) + i, l = k - A - 1; idx.push(l - 1, l, k - 1, l, k, k - 1); } } }); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setAttribute('aSeed', new THREE.Float32BufferAttribute(sd, 1)); g.setAttribute('aHot', new THREE.Float32BufferAttribute(hot, 1)); g.setIndex(idx); g.computeVertexNormals(); if (g.attributes.normal.getY((A + 1) * 2 + 3) < 0) { /* (not the middle: its triangles have no area and no normal) */ for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]]; g.setIndex(idx); g.computeVertexNormals(); } g.computeBoundingSphere(); return g;
}
/** Frozen flow: folds like ropes that bow down the slope, a skin of glass on some, ash in the hollows, embers in the toe. */
export function tongueSkin(): THREE.MeshStandardNodeMaterial {
  const m = new THREE.MeshStandardNodeMaterial({ metalness: 0 }), mac = macroTexture(), P = positionWorld.xz.add(vec2(positionWorld.y.mul(0.79), positionWorld.y.mul(-0.61))) /* (slanted: on the steep front a plan would be drawn out into stripes) */, q = uv(), sd = attribute('aSeed', 'float'), hot = attribute('aHot', 'float'), n = texture(mac, P.mul(1 / 17)), f = texture(mac, P.mul(1 / 3.3)), far = oneMinus(smoothstep(35, 130, positionWorld.sub(TSL.cameraPosition).length())); m.name = 'Lavazunge';
  const fold = q.y.sub(q.x.mul(q.x).mul(2.6)).mul(5.1).add(n.r.mul(13)).add(f.g.mul(3.4)), rope = TSL.sin(fold), slope = TSL.cos(fold).mul(far).mul(smoothstep(0.35, 0.62, n.g)), top = smoothstep(0.55, 0.9, TSL.normalWorldGeometry.y), ash = smoothstep(0.5, 0.72, n.b.mul(0.6).add(f.r.mul(0.42)).sub(rope.mul(0.1))).mul(top), glass = smoothstep(0.66, 0.74, fract(sd.mul(7.7)).mul(0.6).add(n.g.mul(0.5)));
  m.colorNode = mix(mix(vec3(0.021, 0.0205, 0.0205), vec3(0.068, 0.065, 0.062), f.b.mul(0.7).add(rope.mul(0.14)).add(0.1)), vec3(0.12, 0.117, 0.113), ash.mul(0.5)); m.roughnessNode = mix(mix(float(0.78), float(0.3), glass), float(0.95), ash);
  m.normalNode = TSL.normalize(TSL.normalView.add(cameraViewMatrix.mul(vec4(vec3(slope.mul(0.3).add(f.r.sub(0.5).mul(0.5)), 0, slope.mul(0.22).add(f.g.sub(0.5).mul(0.5))), 0)).xyz));
  const crack = smoothstep(0.5, 0.66, f.b.mul(0.55).add(n.r.mul(0.5))).mul(smoothstep(0.7, 0.93, q.x)).mul(clamp(hot.mul(1.3), 0, 1)); m.emissiveNode = meltLight(clamp(crack.mul(0.8), 0, 1)).mul(crack).mul(1.5); return m;
}

// ---------------------------------------------------------------- what glows
/** Metres between two waves of light in the tube and how fast they run (m/s). */
export const PULSE = 330, PULSE_PACE = 62;
const wave = (): N => { const d = fract(attribute('aWay', 'float').sub(time.mul(PULSE_PACE)).div(PULSE)).sub(0.5).mul(PULSE); return exp(d.div(24).pow2().negate()); };
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
/** A vein: it always glows a little, and flares when the wave comes past. */
export function veinSkin(): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }), mac = macroTexture(), sd = attribute('aSeed', 'float'), l = uv().y, a = texture(mac, vec2(l.mul(0.043).add(sd.mul(7)), sd)).r, b = texture(mac, vec2(l.mul(0.19).add(sd.mul(3)), 0.31)).g, off = abs(uv().x.sub(0.5).mul(2).sub(b.sub(0.5).mul(0.7))), open = smoothstep(0.28, 0.62, a).mul(0.7).add(0.12), core = oneMinus(smoothstep(open.mul(0.3), open, off)); m.name = 'Glutader'; m.maskNode = core.greaterThan(0.03);
  m.colorNode = meltLight(clamp(core.mul(a.mul(0.3).add(0.36).add(wave().mul(0.5))), 0, 1)).mul(1.35); return m;
}
/** The light a vein throws on the rock round it. */
export function veinGlow(): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), x = abs(uv().x.sub(0.5).mul(2)); m.name = 'Aderschein';
  m.colorNode = vec4(vec3(1, 0.29, 0.05).mul(exp(x.mul(-3.4)).sub(0.034).max(0)).mul(wave().mul(0.42).add(0.055)), 1); return m;
}
/** Melt that flows in a channel, faster in the middle. uv.x = across, uv.y = metres along. */
export function flowSkin(): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }), mac = macroTexture(), x = abs(uv().x.sub(0.5).mul(2)), run = uv().y.sub(time.mul(mix(float(2.6), float(1.2), x))), a = texture(mac, vec2(run.mul(0.031), uv().x.mul(0.11))), b = texture(mac, vec2(run.mul(0.12).add(0.3), uv().x.mul(0.34))); m.name = 'Schmelzstrom';
  m.colorNode = meltLight(clamp(smoothstep(0.3, 0.75, a.r.mul(0.6).add(b.b.mul(0.5))).mul(0.62).add(0.36).sub(smoothstep(0.6, 1, x).mul(0.3)), 0, 1)).mul(1.4); return m;
}
/** A crack in the land: black walls, melt deep in it. How far it gapes is one number for all of them. */
export function crackSkin(): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), mac = macroTexture(), sd = attribute('aSeed', 'float'), l = uv().y, a = texture(mac, vec2(l.mul(0.037).add(sd.mul(5)), sd)).r, b = texture(mac, vec2(l.mul(0.21), sd.add(0.4))).g, off = abs(uv().x.sub(0.5).mul(2).sub(b.sub(0.5).mul(0.5))), open = mix(float(0.1), float(0.72), GAPE).mul(a.mul(0.9).add(0.4)); m.name = 'Erdspalte'; m.maskNode = off.lessThan(open);
  const deep = oneMinus(off.div(max(open, 0.01))); m.colorNode = mix(vec3(0.007, 0.006, 0.0055), meltLight(clamp(deep.mul(GAPE.mul(0.62).add(0.3)).mul(b.mul(0.5).add(0.7)), 0, 1)).mul(1.4), smoothstep(0.25, 0.75, deep)); return m;
}
/** Glass on the floor of the tube: black, smooth, its rim eaten by ash. uv −1 … 1. */
export function glassFloor(): THREE.MeshStandardNodeMaterial {
  const m = new THREE.MeshStandardNodeMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), mac = macroTexture(), P = positionWorld.xz, n = texture(mac, P.mul(1 / 9)), f = texture(mac, P.mul(1 / 2.7)), r = uv().length(); m.name = 'Glasboden';
  m.colorNode = vec4(mix(vec3(...GLASS), vec3(0.05, 0.048, 0.046), smoothstep(0.62, 0.8, f.b).mul(0.6)), smoothstep(0, 0.16, oneMinus(r).add(n.r.sub(0.5).mul(0.7)).add(f.g.sub(0.5).mul(0.25))).mul(0.94)); m.roughnessNode = f.r.mul(0.1).add(0.045); m.metalnessNode = float(0); m.envMapIntensity = 0.022; return m; // (under a roof there is no sky to mirror, only the lamps)
}
/** Light over the road of a tube. The road is lit by the sky everywhere, also under rock: this sheet takes most of that away (its alpha is what stays) and
 *  adds what lamps and veins throw down, the same by day and by night. `aLit`: x = lamps, y = veins, z = how deep under the rock (0 at the mouth), `aWay`
 *  as on the veins. */
export function tubeLight(floor?: THREE.Texture, look: { /** melt that lies open all the time, no wave of light */ steady?: boolean; /** colour of its lamps */ lamp?: [number, number, number]; /** how much of the light that is there already stays, deep under the rock */ keep?: number } = {}): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), lit = attribute('aLit', 'vec3'), mac = macroTexture(), P = positionWorld.xz; m.name = 'Röhrenlicht';
  // (`floor` = the colour map of the road there, at the same place and scale: light needs something to fall on)
  const broad = texture(mac, P.mul(1 / 31)).r.mul(0.7).add(0.62), stone = (floor ? texture(floor, P.mul(1 / 12)).rgb.mul(1.15) : vec3(texture(mac, P.mul(1 / 5)).r.mul(0.05).add(0.012))).mul(broad), lamps = vec3(...(look.lamp ?? [0.6, 0.46, 0.36])).mul(lit.x.add(0.13)), veins = vec3(3.6, 0.95, 0.17).mul(lit.y).mul(look.steady ? texture(mac, vec2(time.mul(0.19).add(lit.y.mul(0.3)), 0.43)).g.mul(0.34).add(0.42) : wave().mul(0.95).add(0.09));
  m.colorNode = vec4(stone.mul(lamps.add(veins)).mul(lit.z), mix(float(1), float(look.keep ?? 0.3), lit.z)); return m;
}
/** That sheet: along samples `a` … `b`, from edge to edge. Lamps hang over the middle every 24 m, `veins` as `veinsOf` made them. Where a side road lies on
 *  the main one (`main`) its sheet ends: two of them on one spot would darken it twice. */
export function lightSheet(S: Sample[], [a, b]: [number, number], veins: Ribbon[], fine: boolean, main?: Sample[]): THREE.BufferGeometry {
  const over = main && main.filter((m, i) => i % 2 === 0 && m.roof > 0), free = (x: number, z: number) => { if (!over) return 1; let best = 1e9, lat = 0, hw = 0; for (const m of over) { const dx = x - m.x, dz = z - m.z, d = dx * dx + dz * dz; if (d < best) { best = d; lat = Math.abs(dx * m.rx + dz * m.rz); hw = m.hw; } } return best > 70 ** 2 ? 1 : Math.min(1, Math.max(0, (lat - hw - 0.2) / 2)); };
  const pos: number[] = [], lit: number[] = [], way: number[] = [], idx: number[] = [], A = fine ? 16 : 8, step = fine ? 2 : 4, spots = veins.map(v => { const low = v.p.reduce((m, p) => (p.y < m.y ? p : m), v.p[0]), mid = v.p[v.p.length >> 1]; return { list: [low, mid], k: Math.max(...v.wide) / 0.5 }; }); let rows = 0;
  for (let i = a; ; i = Math.min(b, i + step)) {
    const s = S[i], deep = Math.min(1, Math.max(0, Math.min(i - a, b - i) * 2 - 3) / 30), d = deep * deep * (3 - 2 * deep), lampAt = (((i - a) % 12) - 6) * 2, near = spots.filter(o => o.list.some(q => (q.x - s.x) ** 2 + (q.z - s.z) ** 2 < 58 ** 2));
    for (let j = 0; j <= A; j++) { const lat = ((j / A) * 2 - 1) * (s.hw + 0.25), e = Math.min(1, Math.abs(lat) / s.hw), x = s.x + s.rx * lat, y = s.y + s.ramp - lat * s.bank + (1 - e * e) * 0.2 + 0.31, z = s.z + s.rz * lat; pos.push(x, y, z); let v = 0; for (const o of near) for (const q of o.list) v += (o.k * 0.5) / (1 + ((q.x - x) ** 2 + (q.y - y) ** 2 + (q.z - z) ** 2) / 46); lit.push(Math.exp(-(lat * lat + (12 - Math.abs(lampAt)) ** 2) / 190), Math.min(1.4, v), d * free(x, z)); way.push(s.s); }
    if (rows++) for (let j = 0; j < A; j++) { const c = rows * (A + 1) - (A + 1) + j, p = c - A - 1; idx.push(p, p + 1, c, p + 1, c + 1, c); } if (i >= b) break;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aLit', new THREE.Float32BufferAttribute(lit, 3)); g.setAttribute('aWay', new THREE.Float32BufferAttribute(way, 1)); g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere(); return g;
}
/** Cracks in the shell of the bomb: the block is cold outside and white hot within. */
export function bombSkin(): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), mac = macroTexture(), p = positionLocal, n = texture(mac, p.xy.mul(0.105).add(p.z.mul(0.043))).b.mul(0.6).add(texture(mac, p.yz.mul(0.19).add(p.x.mul(0.061))).b.mul(0.44)), k = smoothstep(0.56, 0.74, n); m.name = 'Bombenriss'; m.maskNode = k.greaterThan(0.04);
  m.colorNode = meltLight(clamp(k.mul(0.72).add(0.24), 0, 1)).mul(1.5); return m;
}
/** Smoke behind the bomb: discs that face the eye, dark, lit from the bomb where they are young. `aAge` 0 … 1. */
export function trailSkin(): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false }), u = uv().sub(0.5).mul(2), age = attribute('aAge', 'float'), n = texture(macroTexture(), uv().mul(0.34).add(attribute('aSeed', 'float'))).r; m.name = 'Bombenrauch'; m.vertexNode = cameraProjectionMatrix.mul(cameraViewMatrix.mul(vec4(attribute('aHome', 'vec3'), 1)).add(vec4(u.mul(attribute('aWide', 'float')), 0, 0)));
  m.colorNode = vec4(mix(vec3(0.62, 0.2, 0.035), vec3(0.045, 0.042, 0.04), smoothstep(0, 0.22, age)), smoothstep(0, 0.6, oneMinus(u.length()).add(n.sub(0.5).mul(0.9))).mul(oneMinus(age)).mul(0.6)); return m;
}
/** A drop of melt. */
export function dropSkin(): THREE.MeshBasicNodeMaterial { const m = new THREE.MeshBasicNodeMaterial(); m.name = 'Schmelztropfen'; m.colorNode = meltLight(texture(macroTexture(), positionLocal.xy.mul(0.2)).r.mul(0.35).add(0.6)).mul(1.6); return m; }

// ---------------------------------------------------------------- the drops
export interface Drip { p: V; foot: number; every: number; phase: number; r: number }
/** Places on the vault from which melt drips, all of them outside the road. */
export function dripsOf(S: Sample[], [a, b]: [number, number], n: number, swell: Input['swell']): Drip[] {
  const out: Drip[] = [], r = dice(6100); for (let c = 0; c < n * 3 && out.length < n; c++) { const i = Math.round(a + 6 + (b - a - 12) * r()), side = r() < 0.5 ? -1 : 1, s = S[i], p = vaultAt(S, i, side, 0, 0.32 + 0.3 * r(), 0.1, swell), lat = Math.abs((p.x - s.x) * s.rx + (p.z - s.z) * s.rz); if (lat < s.hw + 0.7 || lat > s.hw + 6) continue; out.push({ p, foot: s.y + s.ramp - side * lat * s.bank + 0.45, every: 3.6 + 4.4 * r(), phase: r(), r: 0.16 + 0.16 * r() }); } return out;
}
/** `y` = height over the foot (0 … 1 of the fall), `size` = how far the drop has grown, `splash` 0 … 1 after it has landed (−1 = none). */
export function dripAt(d: Drip, t: number): { y: number; size: number; splash: number } { const u = (((t / d.every + d.phase) % 1) + 1) % 1 * d.every, hang = d.every - 1.9, H = Math.max(0.5, d.p.y - d.foot); if (u < hang) return { y: 1, size: 0.25 + 0.75 * (u / hang) ** 2, splash: u < 0.7 ? u / 0.7 : -1 }; return { y: Math.max(0, 1 - (4.9 * (u - hang) ** 2) / H), size: 1, splash: -1 }; }

export class Schmelzgrund extends CourseSet {
  /** how hard the ground trembles right now, 0 … 1 (for the camera) */ quake = 0;
  private readonly turning: { o: THREE.Object3D; sp: SetPiece } | null = null; private readonly weights: THREE.InstancedMesh | null = null; private readonly chains: THREE.InstancedMesh | null = null; private gate: { sp: SetPiece; at: THREE.Matrix4; x: number[]; top: number } | null = null;
  private readonly bomb: { sp: SetPiece; s: Sample; shell: THREE.Mesh; trail: THREE.Mesh } | null = null; private readonly drops: THREE.InstancedMesh | null = null; private readonly drips: Drip[] = []; private readonly m = new THREE.Matrix4();
  constructor(o: Input) {
    super(o, 'Schmelzgrund'); const { td } = o, S = td.main.samples, face = overRoad(o.faceOf), fine = this.q > 0.5, span = (s: Sample, more: number): Span => { const l = rimOf(face, s, -1), r = rimOf(face, s, 1); return { l, r, y: Math.max(l.y, r.y) + more }; };
    // the smelter in the gorge
    const rotor = pieceOf(td, 'rotor'), gate = pieceOf(td, 'gate'); if (rotor) { const s = S[rotor.idx], f = this.frame(s), sp = span(s, 4), hub = -((rotor.x - s.x) * s.rx + (rotor.z - s.z) * s.rz); this.put(drive(this.q, sp, hub), f, 'Rührwerk'); const g = new THREE.Group(); g.position.x = hub; f.add(g); this.put(shaft(this.q, 7.4, sp.y - 3), g, 'Rührwelle'); this.turning = { o: g, sp: rotor }; }
    if (gate) {
      const s = S[gate.idx], f = this.frame(s), sp = span(s, 5.5); this.put(hoistHouse(this.q, sp, gate.hw), f, 'Hebewerk'); f.updateMatrixWorld(true); const x = [s.hw + 2.7, s.hw + 2.7, -(s.hw + 2.7)], w = weight(this.q), one = (geo: THREE.BufferGeometry, name: string) => { const im = new THREE.InstancedMesh(this.keep(geo), o.skins.solid, 3); im.name = name; im.castShadow = im.receiveShadow = true; im.frustumCulled = false; this.keep(im); this.group.add(im); return im; };
      w.cloth?.dispose(); this.weights = one(w.solid, 'Gegengewicht'); const k = new Works(this.q, dice(8113)); k.use(IRON); k.block(0, 0, 0, 0.2, 1, 0.34, 0.03); const c = done(k); c.cloth?.dispose(); this.chains = one(c.solid, 'Zugkette'); this.gate = { sp: gate, at: f.matrixWorld.clone(), x, top: sp.y - 2 };
    }
    if (rotor && gate) { const s = S[Math.round(rotor.idx * 0.45 + gate.idx * 0.55)], sp = span(s, 4), f = this.frame(s); this.put(channel(this.q, sp), f, 'Schmelzrinne'); const a = sp.l.lat + 9, b = -(sp.r.lat + 9), y = sp.y + 3, n = 24, p = Array.from({ length: n + 1 }, (_, i) => v3(a + ((b - a) * i) / n, y, 0)); const face = (z: number, dy: number, up: V, w: number): Ribbon => ({ p: p.map(q => v3(q.x, q.y + dy, z)), across: p.map(() => up.clone()), wide: p.map(() => w), way: p.map(() => 0), seed: 0.3 }); const m = new THREE.Mesh(this.keep(ribbons([face(0, 0, v3(0, 0, 1), 1.75), face(1.76, -0.55, v3(0, 1, 0), 0.6), face(-1.76, -0.55, v3(0, 1, 0), 0.6)])), this.keep(flowSkin())); m.name = 'Schmelzstrom'; f.add(m); }
    // the bomb
    const ball = pieceOf(td, 'boulder'); if (ball) {
      const shell = new THREE.Mesh(this.keep(boulderShape(ball.armLen)), this.keep(bombSkin())); shell.name = 'Bombenriss'; shell.scale.setScalar(1.006); this.group.add(shell); const n = PUFFS * 4, uvs = new Float32Array(n * 2), sd = new Float32Array(n), idx: number[] = []; for (let i = 0; i < PUFFS; i++) { for (let c = 0; c < 4; c++) { uvs.set([c & 1, c >> 1], (i * 4 + c) * 2); sd[i * 4 + c] = h2(i, 5); } idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2); }
      const g = this.keep(new THREE.BufferGeometry()); for (const [name, w] of [['position', 3], ['aHome', 3], ['aWide', 1], ['aAge', 1]] as const) { const at = new THREE.BufferAttribute(new Float32Array(n * w), w); at.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, at); } g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2)); g.setAttribute('aSeed', new THREE.BufferAttribute(sd, 1)); g.setIndex(idx);
      const trail = new THREE.Mesh(g, this.keep(trailSkin())); trail.name = 'Bombenrauch'; trail.frustumCulled = false; trail.renderOrder = 6; this.group.add(trail); this.bomb = { sp: ball, s: S[ball.idx], shell, trail };
    }
    // the tube
    const run = tubeOf(S), mine = pathOf(td, 'mine'), low = mine.length ? tubeOf(mine) : null, veins = [...(run ? veinsOf(S, run, fine ? 34 : 18, o.swell) : []), ...(low ? veinsOf(mine, low, fine ? 30 : 14, undefined, 0.55) : [])];
    const shade = (T: Sample[], r: [number, number], main?: Sample[]) => { const m = new THREE.Mesh(this.keep(lightSheet(T, r, veins, fine, main)), this.keep(tubeLight(o.floor))); m.name = 'Röhrenlicht'; m.renderOrder = 2; this.group.add(m); }; if (o.dust) for (const path of td.paths) for (const r of tubesOf(path.samples)) shade(path.samples, r, path.samples === S ? undefined : S);
    if (veins.length) { const a = new THREE.Mesh(this.keep(ribbons(veins)), this.keep(veinSkin())), b = new THREE.Mesh(this.keep(ribbons(veins, 5.5)), this.keep(veinGlow())); a.name = 'Glutader'; b.name = 'Aderschein'; b.renderOrder = 4; this.group.add(a, b); }
    if (run) {
      this.drips = dripsOf(S, run, fine ? 40 : 20, o.swell); const ball = new THREE.SphereGeometry(1, 9, 7); ball.scale(1, 1.5, 1); this.drops = new THREE.InstancedMesh(this.keep(ball), this.keep(dropSkin()), this.drips.length * 2); this.drops.name = 'Schmelztropfen'; this.drops.frustumCulled = false; this.keep(this.drops); this.group.add(this.drops);
      const pos: number[] = [], uvs: number[] = [], idx: number[] = [], r = dice(6200), A = 10; for (let c = 0; c < (fine ? 17 : 10); c++) { const mid = Math.round(run[0] + 16 + (run[1] - run[0] - 32) * ((c + r()) / 17)), R = 5 + 6 * r(), lat0 = (r() - 0.5) * 1.5 * (S[mid].hw - 4), from = pos.length / 3; for (let i = 0; i <= A; i++) for (let j = 0; j <= A; j++) { const u = (i / A) * 2 - 1, v = (j / A) * 2 - 1, s = S[Math.max(0, Math.min(S.length - 1, mid + Math.round((u * R * 1.5) / 2)))], lat = Math.max(-s.hw + 0.3, Math.min(s.hw - 0.3, lat0 + v * R)), e = Math.abs(lat) / s.hw; pos.push(s.x + s.rx * lat, s.y + s.ramp - lat * s.bank + (1 - e * e) * 0.2 + 0.28, s.z + s.rz * lat); uvs.push(u, v); if (i && j) { const k = from + i * (A + 1) + j; idx.push(k - A - 2, k - A - 1, k - 1, k - A - 1, k, k - 1); } } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(idx); g.computeVertexNormals(); const n = g.attributes.normal; if (n.getY(0) < 0) { for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]]; g.setIndex(idx); g.computeVertexNormals(); } const m = new THREE.Mesh(this.keep(g), this.keep(glassFloor())); m.name = 'Glasboden'; m.receiveShadow = true; m.renderOrder = 1; this.group.add(m); // (under the sheet of light: it takes the sky out of the mirror too)
    }
    // the terrace beside the start
    if (o.dust) { const m = new THREE.Mesh(this.keep(tongueGeometry(tonguesOf(td, o.edgeDist, fine ? 58 : 34), o.heightAt, fine)), this.keep(tongueSkin())); m.name = 'Lavazunge'; m.receiveShadow = true; this.group.add(m); }
    // the cracks
    const cracks = cracksOf(td).map((c): Ribbon => { const p = c.pts.map(([x, z]) => v3(x, o.heightAt(x, z) + 0.12, z)); return { p, across: p.map((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], d = v3(-(b.z - a.z), 0, b.x - a.x).normalize(); d.y = (o.heightAt(q.x + d.x, q.z + d.z) - o.heightAt(q.x - d.x, q.z - d.z)) / 2; return d; }), wide: p.map((_, i) => c.wide * Math.sin((PI * (i + 0.35)) / p.length) ** 0.7), way: p.map(() => 0), seed: c.seed }; }); if (cracks.length) { const m = new THREE.Mesh(this.keep(ribbons(cracks)), this.keep(crackSkin())); m.name = 'Erdspalte'; this.group.add(m); }
    this.update(0); this.ride(0);
  }
  override update(t: number, eye?: THREE.Vector3, pods?: { pos: THREE.Vector3; dead: number }[]) {
    super.update(t, eye, pods); const q = quakeAt(t), { m } = this; this.quake = q.shake; GAPE.value = q.open;
    if (this.drops) { const none = new THREE.Matrix4().makeScale(0, 0, 0); this.drips.forEach((d, i) => { const s = dripAt(d, t), y = d.foot + (d.p.y - d.foot) * s.y; this.drops!.setMatrixAt(i * 2, m.makeScale(d.r * s.size, d.r * s.size * (s.y < 1 ? 1.5 : 1), d.r * s.size).setPosition(d.p.x, y, d.p.z)); const w = d.r * (1.4 + 3 * Math.max(0, s.splash)); this.drops!.setMatrixAt(i * 2 + 1, s.splash < 0 ? none : m.makeScale(w, 0.05 * (1 - s.splash) + 0.01, w).setPosition(d.p.x, d.foot, d.p.z)); }); this.drops.instanceMatrix.needsUpdate = true; }
  }
  /** What goes with the obstacles of the course follows the clock of the race, in the same breath as they do: a bomb whose glow came one picture late
   *  would trail it by half a metre. */
  ride(race: number, frozen = false) {
    const { m } = this;
    if (this.turning) this.turning.o.rotation.y = -rotorAngle(this.turning.sp, race) - this.turning.o.parent!.rotation.y;
    if (this.gate) { const { sp, at, x, top } = this.gate, id = new THREE.Quaternion(); x.forEach((X, k) => { const y = 9 + (top - 12) * gateDrop(sp, k, race), z = k === 1 ? 4.2 : k === 0 ? -4.2 : 0; this.weights!.setMatrixAt(k, m.compose(v3(X, y + 1.4, z), id, v3(1, 1, 1)).premultiply(at)); this.chains!.setMatrixAt(k, m.compose(v3(X, y + 1.4, z), id, v3(1, Math.max(0.1, top - y - 1.4), 1)).premultiply(at)); }); this.weights!.instanceMatrix.needsUpdate = this.chains!.instanceMatrix.needsUpdate = true; }
    if (this.bomb) {
      const { sp, s, shell, trail } = this.bomb, where = (time: number) => { const b = boulderState(sp, frozen ? 0 : time), l = Math.max(-sp.hw, Math.min(sp.hw, b.lat)); return { b, p: v3(s.x + s.rx * b.lat, s.y - l * s.bank + sp.armLen * 0.85 + b.hop, s.z + s.rz * b.lat) }; }, now = where(race); shell.visible = trail.visible = now.b.active || now.b.warn; shell.position.copy(now.p); shell.rotation.set(now.b.spin * 0.4, Math.atan2(s.tx, s.tz), sp.lat * now.b.spin);
      const home = trail.geometry.attributes.aHome as THREE.BufferAttribute, wide = trail.geometry.attributes.aWide as THREE.BufferAttribute, age = trail.geometry.attributes.aAge as THREE.BufferAttribute; for (let i = 0; i < PUFFS; i++) { const back = 0.02 + i * 0.085, o = where(race - back), a = i / PUFFS, live = o.b.active || o.b.warn; for (let c = 0; c < 4; c++) { const k = i * 4 + c; home.setXYZ(k, o.p.x, o.p.y + 0.4 + a * 7, o.p.z); wide.setX(k, live ? sp.armLen * (0.55 + 1.5 * a) : 0); age.setX(k, a); } } home.needsUpdate = wide.needsUpdate = age.needsUpdate = true;
    }
  }
}
/** Discs in the smoke of the bomb. */
const PUFFS = 14;
