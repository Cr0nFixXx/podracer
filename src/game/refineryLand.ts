// ===== The refinery that has outgrown its land (plan step 2M, both courses of Malastare) =====
// Four plants of our own drawing, set out over the hills on both sides of the road: distillation columns, a farm of ball tanks, a flare on a
// lattice mast, a hall of compressors. Pipes on trestles join neighbours. Flares burn all the time and carry the picture at dusk and at night;
// in a thunderstorm the gas over the hollows catches fire at every flash. Looks only, far from every road.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { dice, type BuildingSet } from './buildings';
import { stuff } from './buildings/kit';
import { ALARM, DARK, GAP, IRON, STEEL, WARM, Works } from './buildings/parts';
import { done } from './buildings/pieces';
import { WX, WZ } from './duneSand';
import { macroTexture } from './textures';
import type { TrackData } from './trackBuilder';
import { uniform } from './render/shared';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { attribute, cameraProjectionMatrix, cameraViewMatrix, clamp, exp, float, mix, oneMinus, smoothstep, texture, time, uv, vec2, vec3, vec4 } = TSL;
type V = THREE.Vector3;
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI;

export interface Plant { x: number; y: number; z: number; yaw: number; kind: number; size: number; side: number; at: number }
export interface Ground { heightAt: (x: number, z: number) => number; edgeDist: (x: number, z: number) => number; wet?: (x: number, z: number) => boolean }
/** Ground a plant takes (m round its middle), and how near its middle comes to the edge of a road. */
export const PLANT_ROOM = 27, PLANT_OFF = 41;
const TIP = 47.5;

/** Places for the plants: on fairly level land, off every road and lake, never two in one spot, the four kinds in turn. */
export function refinerySites(td: TrackData, g: Ground, clear: (x: number, z: number, r: number) => boolean, seed: number): Plant[] {
  const r = dice(seed), S = td.main.samples, out: Plant[] = []; let turn = 0;
  for (let i = 34; i < S.length - 20; i += 41) for (const side of r() < 0.5 ? [-1, 1] : [1, -1]) {
    if (out.length >= 46) return out; const s = S[i], far = r() < 0.36, lat = side * (s.hw + PLANT_OFF + 3 + (far ? 110 + 170 * r() : 46 * r())), along = (r() - 0.5) * 80, size = far ? 1.25 + 0.5 * r() : 0.98 + 0.22 * r(), x = s.x + s.rx * lat + s.tx * along, z = s.z + s.rz * lat + s.tz * along;
    if (g.edgeDist(x, z) < Math.max(PLANT_OFF, size * 30 + 5) || out.some(p => Math.hypot(p.x - x, p.z - z) < 118)) continue;
    let lo = 1e9, hi = -1e9, dry = true; for (let k = 0; k < 9; k++) { const a = (k / 8) * PI * 2, d = k < 8 ? PLANT_ROOM * 0.8 : 0, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d, y = g.heightAt(X, Z); lo = Math.min(lo, y); hi = Math.max(hi, y); if (g.wet?.(X, Z)) dry = false; }
    if (!dry || hi - lo > 10 || !clear(x, z, PLANT_ROOM)) continue;
    out.push({ x, y: lo * 0.35 + hi * 0.65, z, yaw: Math.atan2(s.x - x, s.z - z) + (r() - 0.5) * 0.9, kind: turn++ % 4, size, side, at: i });
  } return out;
}

// ---------------------------------------------------------------- the plants, +z towards the road
const CREAM = stuff(0xb9b196, 0.52, 0), DRAB = stuff(0x7c7a63, 0.58, 0), GREY = stuff(0x8b897f, 0.5, 0), RUST = stuff(0x84543a, 0.75, 0), PIPE = stuff(0x9c9a8c, 0.42, 1), YELLOW = stuff(0xc79f3a, 0.55, 0), STONE = stuff(0x6b675a, 0.9, 2), SULPHUR = stuff(0xb59a3c, 0.9, 2);
const plinth = (k: Works, x: number, z: number, w: number, d: number) => { k.use(STONE); k.block(x, -13, z, w, 13.5, d, 0.12); };
const deck = (k: Works, x: number, y: number, z: number, r: number) => { k.use(DARK); k.up(x, y, z); k.turn([[-0.14, r], [-0.14, r + 1.3], [0.03, r + 1.3], [0.03, r]], 26, 0.02); k.pop(); k.rail(Array.from({ length: 13 }, (_, j) => v3(x + Math.cos((j / 12) * 2 * PI) * (r + 1.22), y, z + Math.sin((j / 12) * 2 * PI) * (r + 1.22))), 1.05, YELLOW); };
function columns(q: number, seed: number) {
  const k = new Works(q, dice(seed)), D = k.dice; plinth(k, 0, 0, 34, 18);
  const one = (x: number, z: number, r: number, h: number, m: typeof CREAM) => { k.vessel(x, 0.5, z, r, h, m, RUST, Math.round(h / 5)); for (let y = 8; y < h - 3; y += 8.5) { deck(k, x, y, z, r); if (D() < 0.8) k.lamp(x + r + 0.9, y + 1.9, z + 0.6, 0.34, WARM, DARK, PI / 2); } k.ladder(x, 0.6, z + r + 0.3, h * 0.88, PI, YELLOW); k.line([v3(x - r - 0.5, 0.6, z), v3(x - r - 0.5, h * 0.95, z), v3(x - r * 0.3, h + 1.7, z), v3(x, h + 0.2, z)], 0.3, PIPE, 1.1, 4); k.use(ALARM); k.at(x, h + 1.1, z); k.box(0.55, 0.55, 0.55, 0.12, 1); k.pop(); };
  one(-9.5, -1, 2.7, 41, CREAM); one(-1.5, 1.5, 2.1, 31, DRAB); one(5.8, -2, 1.7, 24, GREY); one(12, 1, 2.3, 17, CREAM);
  for (const [a, b, y] of [[-9.5, -1.5, 27], [-1.5, 5.8, 20], [5.8, 12, 13.5]]) for (const o of [0, 1.5]) k.line([v3(a + 1, y + o, 0), v3((a + b) / 2, y + o + 0.8, 0.4), v3(b - 1, y + o, 0)], 0.26, o ? RUST : PIPE, 0.9, 4);
  for (let i = 0; i < 4; i++) { const x = -11 + i * 7; k.at(x, 2.6, 6.6, 0, PI / 2, 0); k.use(i % 2 ? DRAB : CREAM); k.turn([[-2.9, 0.2], [-2.9, 1], [-2.4, 1.25], [2.4, 1.25], [2.9, 1], [2.9, 0.2]], 22, 0.1); k.pop(); k.use(DARK); for (const e of [-1.8, 1.8]) k.block(x + e, 0.4, 6.6, 0.5, 1.2, 2, 0.04); k.line([v3(x, 3.8, 6.6), v3(x, 5.6, 6.6), v3(x, 5.6, 3), v3(x, 4.2, 1.5)], 0.22, PIPE, 0.7, 4); }
  k.use(SULPHUR); for (let i = 0; i < 9; i++) { const s = 0.5 + 1.1 * D(); k.at((D() - 0.5) * 34, 0.2, 8.6 + D() * 2, D(), D() * 3, D()); k.box(s * 1.7, s * 0.7, s * 1.3, s * 0.25, 1); k.pop(); } return done(k);
}
function balls(q: number, seed: number) {
  const k = new Works(q, dice(seed)), D = k.dice; plinth(k, 0, 0, 44, 20);
  ([[-14, 0, 7.6, CREAM], [3.2, 1.5, 8.4, GREY], [18, -1.5, 5.8, DRAB]] as [number, number, number, typeof CREAM][]).forEach(([x, z, R, m], n) => {
    const y = R + 2.6; k.use(m); k.up(x, y - R, z); k.turn(Array.from({ length: 23 }, (_, i) => { const a = (i / 22) * PI; return [R - Math.cos(a) * R, Math.max(0.01, Math.sin(a) * R)] as [number, number]; }), k.fine ? 46 : 30, 0); k.use(RUST); for (const a of [0.55, 1, 1.45]) { const e = Math.sqrt(Math.max(0, 1 - (a - 1) ** 2)) * R; k.turn([[R * a - 0.12, e - 0.05], [R * a - 0.12, e + 0.14], [R * a + 0.12, e + 0.14], [R * a + 0.12, e - 0.05]], 40, 0.02); } k.pop();
    for (let i = 0; i < 9; i++) { const a = (i / 9) * PI * 2, c = Math.cos(a) * R * 0.97, s = Math.sin(a) * R * 0.97; k.use(m); k.bar(v3(x + c, 0.4, z + s), v3(x + c, y + 0.4, z + s), 0.36, 9); const b = ((i + 1) / 9) * PI * 2; k.use(IRON); k.bar(v3(x + c, 0.9, z + s), v3(x + Math.cos(b) * R * 0.97, y - 1.2, z + Math.sin(b) * R * 0.97), 0.09, 5); }
    // a stair winds round the ball to a deck on its top
    const way: V[] = Array.from({ length: 21 }, (_, i) => { const t = i / 20, a = -0.6 + t * 3.6, h = 0.8 + t * (2 * R + 1.6), e = Math.sqrt(Math.max(0.05, R * R - (h - y) ** 2)); return v3(x + Math.cos(a) * (Math.max(e, R * 0.24) + 0.7), h, z + Math.sin(a) * (Math.max(e, R * 0.24) + 0.7)); }); k.use(DARK); for (let i = 0; i < 20; i++) k.beam(way[i], way[i + 1], 0.85, 0.09); k.rail(way, 1, YELLOW); deck(k, x, y + R + 0.1, z, 0.9); k.use(PIPE); k.bar(v3(x, y + R - 0.3, z), v3(x, y + R + 1.6, z), 0.3, 9); k.use(ALARM); k.at(x, y + R + 2, z); k.box(0.45, 0.45, 0.45, 0.1, 1); k.pop();
    k.line([v3(x, y - R + 0.2, z), v3(x, 1.2, z), v3(x, 1.2, 9.2), v3(x + (n - 1) * -5, 1.2, 9.2)], 0.34, n % 2 ? RUST : PIPE, 0.9, 4); k.lamp(x + R * 0.98, 4.2, z + 1, 0.36, WARM, DARK, PI / 2);
  }); for (let i = 0; i < 6; i++) k.drum(-6 + i * 1.1 + D() * 0.4, 0.5, 9.4 - (i % 2) * 0.9, i % 3 ? RUST : YELLOW, 0.4, 1.15); return done(k);
}
function flare(q: number, seed: number) {
  const k = new Works(q, dice(seed)), H = TIP - 2.5; plinth(k, 0, 0, 13, 13); plinth(k, 12, 3, 13, 9);
  k.truss(v3(0, 0.4, 0), v3(0, H - 6, 0), 3.1, 3.1, 0.15, 13, YELLOW, DARK); k.use(PIPE); k.bar(v3(0, 0.6, 0), v3(0, H, 0), 0.5, 14); k.use(RUST); k.up(0, H - 0.6, 0); k.turn([[0, 0.5], [0, 1], [1.5, 1.35], [2.6, 1.2], [2.6, 0.95], [1.4, 1.05], [0.4, 0.5]], 20, 0.03); k.pop(); for (const y of [15, 29]) deck(k, 0, y, 0, 1.9); k.ladder(0, 0.6, 1.9, H - 8, PI, YELLOW);
  k.use(IRON); for (let i = 0; i < 3; i++) { const a = 0.5 + (i / 3) * PI * 2; k.cable(v3(0, H - 9, 0), v3(Math.cos(a) * 21, -1.5, Math.sin(a) * 21), 0.7, 0.06, 7); k.block(Math.cos(a) * 21, -4, Math.sin(a) * 21, 1.8, 4.4, 1.8, 0.1); }
  k.at(12, 3.4, 3, 0, PI / 2, 0); k.use(CREAM); k.turn([[-4.8, 0.3], [-4.8, 1.4], [-4, 2], [4, 2], [4.8, 1.4], [4.8, 0.3]], 28, 0.2); k.pop(); k.use(DARK); for (const e of [-2.8, 2.8]) k.block(12 + e, 0.4, 3, 0.7, 1.7, 3.4, 0.05); k.line([v3(8.6, 5.4, 3), v3(8.6, 7.4, 3), v3(2, 7.4, 1), v3(0.4, 7.4, 0)], 0.42, PIPE, 1.2, 4); k.line([v3(15, 3.4, 5), v3(15, 1.3, 5), v3(15, 1.3, 9)], 0.34, RUST, 0.9); k.use(DRAB); k.block(-9, -10, 2, 6.4, 13.6, 5.4, 0.1); k.use(GAP); k.block(-9, 0.9, 4.75, 1.3, 2.1, 0.1, 0.02); k.lamp(-9, 3.4, 4.9, 0.34, WARM, DARK, 0); k.use(ALARM); for (const y of [15.6, 29.6, H - 5]) { k.at(1.9, y, 0); k.box(0.42, 0.42, 0.42, 0.1, 1); k.pop(); } return done(k);
}
function hall(q: number, seed: number) {
  const k = new Works(q, dice(seed)), D = k.dice; plinth(k, 0, 0, 40, 19); k.clad(-3, 0.5, -1.5, 28, 9.5, 12, { tints: [DRAB, GREY, DRAB, RUST], big: 3.4, things: 0.25 }); k.use(DARK); for (let i = 0; i < 7; i++) { const x = -15 + i * 4; k.at(x, 11, -1.5, 0, 0, -0.5); k.box(3.7, 0.24, 12.4, 0.04, 1); k.pop(); k.use(i % 3 === 1 ? WARM : GAP); k.block(x + 1.75, 10.1, -1.5, 0.16, 1.6, 11.2, 0.03); k.use(DARK); }
  for (let i = 0; i < 6; i++) { k.use(i % 4 === 2 ? GAP : WARM); k.block(-14.4 + i * 4.6, 4.4, 4.56, 2.6, 1.3, 0.12, 0.03); } for (let i = 0; i < 4; i++) { const x = -13 + i * 6.6, h = 19 + 3 * (i % 2); k.use(i % 2 ? RUST : PIPE); k.up(x, 9.5, -5); k.turn([[0, 0.7], [0, 1.15], [h - 10, 0.95], [h - 9.6, 1.2], [h - 9.2, 1.2], [h - 9.2, 0.8]], 18, 0.04); k.pop(); k.use(GAP); k.up(x, h + 0.2, -5); k.turn([[0, 0], [0, 0.8]], 14, 0); k.pop(); k.use(ALARM); k.at(x, h + 0.8, -3.9); k.box(0.34, 0.34, 0.34, 0.08, 1); k.pop(); }
  k.vessel(15.4, 0.5, -1, 3.1, 14, CREAM, RUST, 4); deck(k, 15.4, 13.4, -1, 3.1); k.ladder(15.4, 0.6, 2.4, 13, PI, YELLOW); for (const [y, r, m] of [[2.2, 0.42, PIPE], [3.2, 0.3, RUST], [6.6, 0.34, CREAM]] as [number, number, typeof PIPE][]) k.line([v3(-17.6, y, 6.6), v3(11, y, 6.6), v3(13.4, y, 3), v3(14.4, y, 1.6)], r, m, 1.1, 5); k.use(STEEL); for (let i = 0; i < 6; i++) { const x = -16 + i * 5.2; k.beam(v3(x, 0.4, 6.6), v3(x, 7.2, 6.6), 0.24); k.beam(v3(x, 0.4, 6.6), v3(x, 3, 4.7), 0.14); } for (let i = 0; i < 5; i++) k.crate(-16 + D() * 5, 0.5, 8 + D(), 1.1 + D(), 0.9, 1, i % 2 ? YELLOW : DRAB, D()); return done(k);
}
/** Three pipes on trestles over the land from one plant to its neighbour, with a loop that lets them stretch. In the frame of `home`. */
function pipeRun(a: Plant, b: Plant, home: V, heightAt: Ground['heightAt'], q: number, seed: number) {
  const k = new Works(q, dice(seed)), L = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(3, Math.round(L / 13)), dx = (b.x - a.x) / L, dz = (b.z - a.z) / L, rows: V[][] = [[], [], []], at = (t: number, off: number, up: number) => { const x = a.x + (b.x - a.x) * t - dz * off, z = a.z + (b.z - a.z) * t + dx * off; return v3(x - home.x, up - home.y, z - home.z); };
  let last = heightAt(a.x, a.z) + 3; for (let i = 0; i <= n; i++) { const t = i / n, X = a.x + (b.x - a.x) * t, Z = a.z + (b.z - a.z) * t, y = Math.max(heightAt(X, Z) + 2.6, last - 2.2); last = y; const loop = i % 7 === 4; rows.forEach((r, c) => { const o = (c - 1) * 0.95; if (loop) r.push(at(t - 0.18 / n, o, y), at(t - 0.18 / n, o, y + 3.1), at(t + 0.18 / n, o, y + 3.1), at(t + 0.18 / n, o, y)); else r.push(at(t, o, y)); }); const g = heightAt(X, Z) - 1; k.use(IRON); for (const o of [-1.35, 1.35]) k.bar(at(t, o * 1.25, g), at(t, o, y - 0.35), 0.13, 5); k.beam(at(t, -1.6, y - 0.45), at(t, 1.6, y - 0.45), 0.22); if (y - g > 5) k.bar(at(t, -1.6, g + 0.6), at(t, 1.35, y - 0.8), 0.07, 4); }
  rows.forEach((r, c) => { k.use([PIPE, RUST, CREAM][c]); k.tube(r, [0.44, 0.3, 0.36][c], k.fine ? 11 : 7, { cap: false }); }); return done(k);
}

// ---------------------------------------------------------------- fire
const FIRE = { burn: uniform(0), dark: uniform(0) };
/** A flame that streams off the tip of a flare: a clear root, a body that tears, sparks of itself at the end. uv.y = root … end. */
export function flareSkin(): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false }), u = uv(), sd = attribute('aSeed', 'float'), mac = macroTexture(), t = time.mul(0.55).add(sd.mul(9.7)); m.name = 'Fackelflamme';
  const big = texture(mac, vec2(u.x.mul(0.34).add(sd), u.y.mul(0.42).sub(t))).r, thin = texture(mac, vec2(u.x.mul(1.1).add(sd.mul(2.3)), u.y.mul(1.25).sub(t.mul(2.1)))).g, wide = mix(float(0.3), float(1), smoothstep(0, 0.4, u.y)).mul(oneMinus(u.y.mul(0.35))), d = u.x.sub(0.5).add(big.sub(0.5).mul(u.y).mul(0.55)).abs().mul(2).div(wide);
  const body = oneMinus(smoothstep(0.25, 1, d.add(thin.sub(0.4).mul(u.y.mul(1.2).add(0.2))))), end = oneMinus(smoothstep(0.35, 1, u.y.add(big.sub(0.45).mul(0.9)))), k = clamp(body.mul(end).mul(1.5), 0, 1), heat = k.mul(oneMinus(u.y.mul(0.62))), beat = texture(mac, vec2(sd.add(time.mul(0.31)), 0.4)).g.mul(0.5).add(0.75);
  m.colorNode = vec4(mix(mix(vec3(0.85, 0.09, 0.008), vec3(1, 0.32, 0.03), smoothstep(0.08, 0.5, heat)), vec3(1, 0.74, 0.26), smoothstep(0.5, 0.95, heat)).mul(k).mul(beat).mul(smoothstep(0, 0.05, oneMinus(u.y))).mul(mix(float(2.1), float(3), FIRE.dark)), 1); return m;
}
/** The haze round a flame: a soft disc that always faces the eye. `aHome` = its middle, `aSize` = its radius (m). */
export function haloSkin(): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), u = uv().sub(0.5).mul(2), sd = attribute('aSeed', 'float'), beat = texture(macroTexture(), vec2(sd.add(time.mul(0.31)), 0.4)).g.mul(0.5).add(0.75); m.name = 'Fackelschein';
  m.vertexNode = cameraProjectionMatrix.mul(cameraViewMatrix.mul(vec4(attribute('aHome', 'vec3'), 1)).add(vec4(u.mul(attribute('aSize', 'vec2').x), 0, 0)));
  m.colorNode = vec4(vec3(1, 0.36, 0.07).mul(exp(u.length().mul(-3.4)).sub(0.033).max(0)).mul(beat).mul(mix(float(0.1), float(0.62), FIRE.dark)), 1); return m;
}
/** Gas over a hollow that a flash has set alight: a front runs along it, the fire eats itself up behind. Nothing to see without a flash. */
export function gasFlagSkin(): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false }), u = uv(), sd = attribute('aSeed', 'float'), mac = macroTexture(); m.name = 'Gasfahne';
  const age = clamp(FIRE.burn.sub(sd.mul(0.35)).mul(1.5), 0, 1), run = oneMinus(age).mul(1.7), front = oneMinus(smoothstep(0, 0.12, u.x.sub(run))), tail = smoothstep(0, 0.85, u.x.sub(run).add(0.95)), big = texture(mac, vec2(u.x.mul(0.9).add(sd), u.y.mul(0.3).sub(time.mul(0.34)))).r, thin = texture(mac, vec2(u.x.mul(3.1), u.y.mul(0.9).sub(time.mul(0.8)).add(sd))).g;
  const k = smoothstep(0.3, 0.75, big.mul(0.75).add(thin.mul(0.45)).sub(u.y.mul(0.62))).mul(front).mul(tail).mul(smoothstep(0, 0.12, u.x)).mul(smoothstep(0, 0.12, oneMinus(u.x))).mul(smoothstep(0, 0.02, age));
  m.colorNode = vec4(mix(vec3(0.16, 0.5, 0.16), vec3(1, 0.5, 0.1), smoothstep(0.15, 0.7, k)).mul(k).mul(1.9), 1); return m;
}
/** Sheets of fire, three that cross in one axis. `long` × `wide` metres, bent by the wind; `lie` = the sheet lies over the land along +x instead. */
export function sheets(list: { p: V; long: number; wide: number; seed: number }[], lie: boolean): THREE.BufferGeometry {
  const pos: number[] = [], uvs: number[] = [], sd: number[] = [], idx: number[] = [], A = lie ? 14 : 4, B = lie ? 4 : 12;
  for (const { p, long, wide, seed } of list) for (let c = 0; c < (lie ? 1 : 3); c++) { const from = pos.length / 3, a = lie ? seed * 6.28 : (c / 3) * PI; for (let i = 0; i <= A; i++) for (let j = 0; j <= B; j++) { const u = i / A, v = j / B, w = (u - 0.5) * wide, h = v * long, lean = lie ? 0 : 0.55 * long * v ** 1.7; pos.push(p.x + Math.cos(a) * w + WX * lean, p.y + (lie ? h : h * 0.86), p.z + Math.sin(a) * w + WZ * lean); uvs.push(u, v); sd.push(seed); } for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) { const e = from + i * (B + 1) + j, f = e + B + 1; idx.push(e, f, e + 1, e + 1, f, f + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setAttribute('aSeed', new THREE.Float32BufferAttribute(sd, 1)); g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere(); return g;
}

export class RefineryLand {
  readonly group = new THREE.Group(); readonly pipes: [Plant, Plant][] = []; private readonly gone: { dispose(): void }[] = []; private burn = 0; private clock = 0;
  constructor(readonly plants: Plant[], g: Ground, skins: BuildingSet, q: number, seed: number) {
    this.group.name = 'Raffinerieland'; const keep = <T extends { dispose(): void }>(d: T): T => { this.gone.push(d); return d; }, solid = (geo: THREE.BufferGeometry, name: string) => { const m = new THREE.Mesh(keep(geo), skins.solid); m.name = name; m.castShadow = m.receiveShadow = true; this.group.add(m); return m; };
    [columns, balls, flare, hall].forEach((make, kind) => {
      const mine = plants.filter(p => p.kind === kind); if (!mine.length) return; const piece = make(q, seed + kind); piece.cloth?.dispose(); const im = new THREE.InstancedMesh(keep(piece.solid), skins.solid, mine.length), m = new THREE.Matrix4(), Y = v3(0, 1, 0);
      mine.forEach((p, i) => im.setMatrixAt(i, m.compose(v3(p.x, p.y, p.z), new THREE.Quaternion().setFromAxisAngle(Y, p.yaw), v3(p.size, p.size, p.size)))); im.name = 'Raffinerie'; im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); keep(im); this.group.add(im);
    });
    // pipes between neighbours on one side of the road, as long as they never come near one
    for (let i = 0; i < plants.length; i++) { const a = plants[i], b = plants.slice(i + 1).filter(p => p.side === a.side && Math.hypot(p.x - a.x, p.z - a.z) < 430).sort((p, o) => Math.hypot(p.x - a.x, p.z - a.z) - Math.hypot(o.x - a.x, o.z - a.z))[0]; if (!b) continue; let free = true; const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 9); for (let k = 0; k <= n && free; k++) { const x = a.x + ((b.x - a.x) * k) / n, z = a.z + ((b.z - a.z) * k) / n; if (g.edgeDist(x, z) < 16 || g.wet?.(x, z)) free = false; } if (!free) continue; this.pipes.push([a, b]); const home = v3((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2), p = pipeRun(a, b, home, g.heightAt, q, seed + 40 + i); p.cloth?.dispose(); solid(p.solid, 'Rohrtrasse').position.copy(home); }
    const fires = plants.filter(p => p.kind === 2).map((p, i) => ({ p: v3(p.x, p.y + TIP * p.size, p.z), long: 16 * p.size + 3, wide: 6.4 * p.size, seed: (i * 0.377 + 0.13) % 1 }));
    if (fires.length) {
      const f = new THREE.Mesh(keep(sheets(fires, false)), keep(flareSkin())); f.name = 'Fackelflamme'; f.renderOrder = 6; this.group.add(f); const n = fires.length * 4, home = new Float32Array(n * 3), size = new Float32Array(n * 2), sd = new Float32Array(n), uvs = new Float32Array(n * 2), idx: number[] = [];
      fires.forEach((o, i) => { for (let c = 0; c < 4; c++) { const k = i * 4 + c; home.set([o.p.x + WX * o.long * 0.2, o.p.y + o.long * 0.36, o.p.z + WZ * o.long * 0.2], k * 3); size.set([o.long * 4.8, 0], k * 2); sd[k] = o.seed; uvs.set([c & 1, c >> 1], k * 2); } idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2); });
      const h = keep(new THREE.BufferGeometry()); h.setAttribute('position', new THREE.BufferAttribute(home.slice(), 3)); h.setAttribute('aHome', new THREE.BufferAttribute(home, 3)); h.setAttribute('aSize', new THREE.BufferAttribute(size, 2)); h.setAttribute('aSeed', new THREE.BufferAttribute(sd, 1)); h.setAttribute('uv', new THREE.BufferAttribute(uvs, 2)); h.setIndex(idx); const o = new THREE.Mesh(h, keep(haloSkin())); o.name = 'Fackelschein'; o.frustumCulled = false; o.renderOrder = 5; this.group.add(o);
    }
    const flags = plants.filter((_, i) => i % 2 === 1).map((p, i) => { const a = i * 2.4, x = p.x + Math.cos(a) * 60, z = p.z + Math.sin(a) * 60; return { p: v3(x, g.heightAt(x, z) + 0.5, z), long: 27 + 15 * ((i * 0.61) % 1), wide: 84 + 42 * ((i * 0.37) % 1), seed: (i * 0.618) % 1 }; }).filter(f => [-0.5, 0, 0.5].every(t => g.edgeDist(f.p.x + Math.cos(f.seed * 6.28) * f.wide * t, f.p.z + Math.sin(f.seed * 6.28) * f.wide * t) > 24));
    if (flags.length) { const f = new THREE.Mesh(keep(sheets(flags, true)), keep(gasFlagSkin())); f.name = 'Gasfahne'; f.renderOrder = 6; f.visible = false; this.group.add(f); }
  }
  /** a flash of lightning, 0 … 1: every hollow with gas in it catches fire */
  strike(flash: number) { if (flash > 0.45 && this.burn < 0.35) this.burn = 1; }
  update(t: number, dark: number) { const dt = Math.min(0.1, Math.max(0, t - this.clock)); this.clock = t; this.burn = Math.max(0, this.burn - dt / 3.2); FIRE.burn.value = this.burn; FIRE.dark.value = dark; const f = this.group.getObjectByName('Gasfahne'); if (f) f.visible = this.burn > 0; }
  dispose() { for (const d of this.gone) d.dispose(); this.group.removeFromParent(); }
}
