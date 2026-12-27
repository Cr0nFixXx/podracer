// ===== Boonta-Kessel: what stands only on this course (plan step 2KA) =====
// Three passages under the road have fallen in here and there: holes in vault and hood let both suns in, rubble lies at the walls, timber holds
// what is left. At the arch the wind has bored through a wall of rock and sand runs out of the holes. At the rolling rock nets hold a slope
// that has already crushed a cargo glider. The turbine once watered fields: its channel stands dry and broken on both sides of the road.
// Everything here is looks only. It keeps off the road, the shapes the physics knows stay as they are.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { dice, type BuildingSet } from '../buildings';
import { stuff, type P2 } from '../buildings/kit';
import { ALARM, DARK, IRON, STEEL, WARM, Works } from '../buildings/parts';
import { done, type Piece } from '../buildings/pieces';
import { HOT } from '../render/hotLand';
import { carve, windWall } from '../rockField';
import { rockGeometryOf } from '../rockKit';
import { macroTexture } from '../textures';
import type { Sample, TrackData } from '../trackBuilder';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { abs, clamp, dot, float, length, normalView, oneMinus, positionLocal, positionViewDirection, pow, smoothstep, texture, time, uniform, uv, vec2, vec3, vec4 } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
const PI = Math.PI, v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), h2 = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const WOOD = stuff(0x6b4b33, 0.86, 2), WOOD2 = stuff(0x7d6047, 0.88, 2), CLAY = stuff(0xa98a68, 0.93, 2), PLASTER = stuff(0xcdb896, 0.92, 2), RUST = stuff(0x7d5540, 0.74, 0), TIN = stuff(0x95908a, 0.5, 1), OCHRE = stuff(0xb48d54, 0.62, 0), TEAL = stuff(0x5b7f79, 0.62, 0), CLOTH = stuff(0x9a7a58, 0.9, 3), JAR = stuff(0x9c6f50, 0.82, 2);

// ---------------------------------------------------------------- holes in the passages
/** a hole in vault and hood: sample, metres beside the centre line, half length in samples, half width in metres */
export interface Skylight { i: number; lat: number; along: number; across: number }
const SHARES = [0.17, 0.4, 0.62, 0.85];
/** The holes of one passage (samples ra … rb). None under another road: the bridge above needs its hood. */
export function skylightsOf(td: TrackData, path: { id: number; samples: Sample[] }, ra: number, rb: number): Skylight[] {
  if (td.def.id !== 'boonta' || path.id !== 0 || path.samples[ra].tun !== 4) return [];
  const S = path.samples, out: Skylight[] = [];
  const covered = (x: number, z: number) => td.paths.some(p => p.samples.some((q, j) => j % 3 === 0 && !(p.id === path.id && j > ra - 70 && j < rb + 70) && Math.hypot(q.x - x, q.z - z) < q.hw + 15));
  SHARES.forEach((f, k) => {
    const i = Math.round(ra + (rb - ra) * f), s = S[i], lat = (k % 2 ? 1 : -1) * s.hw * (0.3 + 0.26 * h2(i, 7)); if (covered(s.x + s.rx * lat, s.z + s.rz * lat)) return;
    out.push({ i, lat, along: 3.2 + 2.2 * h2(i, 11), across: 5.2 + 3.4 * h2(i, 13) });
  });
  return out;
}
/** whether the cell between two rings at `lat` is open. The edge is torn: no two cells of the rim agree. */
export const openAt = (list: Skylight[], i0: number, i1: number, lat: number) => { const m = (i0 + i1) / 2; return list.some(l => ((m - l.i) / l.along) ** 2 + ((lat - l.lat) / l.across) ** 2 < 0.82 + 0.36 * h2(m, Math.round(lat * 0.4))); };

// ---------------------------------------------------------------- broken rock
/** One broken block. Flat faces and hard edges, not a pebble. */
function block(r: number, seed: number) {
  const g0 = new THREE.IcosahedronGeometry(r, 1), g = g0.index ? g0.toNonIndexed() : g0, p = g.attributes.position as THREE.BufferAttribute, q = dice(seed), cut = Array.from({ length: 5 }, () => { const a = q() * PI * 2, b = q() * 2 - 1, c = Math.sqrt(1 - b * b); return [c * Math.cos(a), b, c * Math.sin(a), 0.52 + q() * 0.3]; }), sx = 0.8 + q() * 0.7, sy = 0.55 + q() * 0.4, sz = 0.8 + q() * 0.6;
  for (let i = 0; i < p.count; i++) { let x = p.getX(i) / r, y = p.getY(i) / r, z = p.getZ(i) / r; for (const [a, b, c, d] of cut) { const e = x * a + y * b + z * c - d; if (e > 0) { x -= a * e; y -= b * e; z -= c * e; } } p.setXYZ(i, x * r * sx, y * r * sy, z * r * sz); }
  g.computeVertexNormals(); const u = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) u.setXY(i, (p.getX(i) + p.getZ(i)) / 4.6, p.getY(i) / 4.6);
  const c = new Float32Array(p.count * 3).fill(0.86 + q() * 0.14); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
}
interface Lump { x: number; y: number; z: number; r: number }
/** many blocks in one mesh, places relative to `at` */
function heap(list: Lump[], seed: number, at: THREE.Vector3) {
  const parts = list.map((l, i) => { const g = block(l.r, seed + i * 17); g.applyMatrix4(new THREE.Matrix4().compose(v3(l.x - at.x, l.y - at.y, l.z - at.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(h2(i, 1) * 6, h2(i, 2) * 6, h2(i, 3) * 6)), v3(1, 1, 1))); return g; });
  const g = mergeGeometries(parts)!; parts.forEach(q => q.dispose()); return g;
}

// ---------------------------------------------------------------- sand that runs and dust that turns (next chain only: they take their light from HOT)
function pourSkin(sand: THREE.Color, drops: number) {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }), a = uv().x, h = uv().y; m.name = 'Rieselsand';
  const seed = uniform(0).onObjectUpdate(({ object }: N) => object?.userData.seed ?? 0), T = time.add(seed);
  const big = texture(macroTexture(), vec2(a, h.mul(drops * 0.11).add(T.mul(0.62)))), thin = texture(macroTexture(), vec2(a.mul(3), h.mul(drops * 0.3).add(T.mul(1.45))));
  const body = smoothstep(0.3, 0.72, big.r.mul(0.6).add(thin.g.mul(0.5))), rim = pow(abs(dot(normalView, positionViewDirection)), 1.2);
  m.colorNode = vec4(vec3(sand.r, sand.g, sand.b).mul(HOT.dust).mul(1.12), clamp(body.mul(rim).mul(smoothstep(0, 0.05, oneMinus(h))).mul(smoothstep(0, 0.1, h)).mul(0.82), 0, 0.8)); return m;
}
function swirlSkin(sand: THREE.Color, R: number) {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }), p = positionLocal.xz, r = length(p).div(R), a = TSL.atan(p.y, p.x).div(PI * 2); m.name = 'Turbinenstaub';
  const arm = a.add(r.mul(0.55)).sub(time.mul(0.09)), big = texture(macroTexture(), vec2(arm.mul(2), r.mul(0.8).sub(time.mul(0.05)))), thin = texture(macroTexture(), vec2(arm.mul(5), r.mul(1.9).sub(time.mul(0.12))));
  const body = smoothstep(0.42, 0.8, big.r.mul(0.62).add(thin.g.mul(0.5))); m.colorNode = vec4(vec3(sand.r, sand.g, sand.b).mul(HOT.dust), clamp(body.mul(smoothstep(0.12, 0.4, r)).mul(smoothstep(0.62, 1, r).oneMinus()).mul(float(0.5)), 0, 0.5)); return m;
}

// ---------------------------------------------------------------- the pieces, in the frame of a sample: +z along the road, +x to its LEFT (lat = -x)
/** Timber along both walls of a passage, with jars and bales of the caravans that used it. */
function shoring(S: Sample[], ra: number, rb: number, at: THREE.Vector3, seed: number, q: number): Piece {
  const k = new Works(q, dice(seed));
  for (let i = ra + 5, n = 0; i < rb - 4; i += 9, n++) for (const sd of [-1, 1]) {
    const s = S[i], x = -sd * (s.hw + 1.45), y0 = -sd * s.hw * s.bank, lean = (k.dice() - 0.5) * 0.07; k.at(s.x - at.x, s.y + s.ramp - at.y, s.z - at.z, 0, Math.atan2(s.tx, s.tz), 0);
    const H = 8.4 + k.dice() * 1.4, out = -sd * 1.5; k.use(n % 3 ? WOOD : WOOD2); k.beam(v3(x, y0 - 0.8, 0), v3(x + lean * H, y0 + H, lean * 3), 0.42, 0.46); k.beam(v3(x - out * 0.2, y0 + H - 0.2, 0), v3(x + out * 1.35, y0 + H + 0.35, 0), 0.4, 0.36); k.beam(v3(x, y0 + H - 2.6, 0), v3(x + out, y0 + H - 0.1, 0), 0.22, 0.24);
    if (k.fine) { k.use(IRON); for (const h of [0.6, H - 0.7]) { k.at(x + lean * h, y0 + h, lean * h * 0.3); k.box(0.5, 0.12, 0.54, 0.02, 1); k.pop(); } }
    k.use(WOOD2); for (let r = 0; r < 5; r++) if (k.dice() < 0.72) { const y = y0 + 1 + r * 1.35 + k.dice() * 0.2, z0 = 0.3 + k.dice() * 0.8; k.beam(v3(x + out * 0.4, y, z0), v3(x + out * 0.4, y + (k.dice() - 0.5) * 0.5, z0 + 7 + k.dice() * 8), 0.09, 0.3); }
    if (n % 2 === (sd > 0 ? 0 : 1)) { k.use(IRON); k.bar(v3(x - out * 0.34, y0 + H - 0.4, 0), v3(x - out * 0.34, y0 + H - 1.5, 0), 0.025, 5); k.use(DARK); k.up(x - out * 0.34, y0 + H - 2.1, 0); k.turn([[0, 0.05], [0.05, 0.2], [0.5, 0.2], [0.62, 0.05]], 14, 0.02); k.pop(); k.use(WARM); k.up(x - out * 0.34, y0 + H - 2, 0); k.turn([[0, 0.05], [0.04, 0.23], [0.34, 0.23], [0.38, 0.05]], 12, 0.02); k.pop(); }
    if (k.dice() < 0.5) for (let j = 0; j < 2 + Math.floor(k.dice() * 4); j++) { // jars and bales between the posts
      const z = 1.4 + j * 1.25 + k.dice() * 0.4, r = 0.34 + k.dice() * 0.26, jx = x + out * (0.1 + k.dice() * 0.5);
      if (k.dice() < 0.66) { const tall = r * (2.2 + k.dice()), prof: P2[] = [[0, r * 0.45], [tall * 0.36, r], [tall * 0.72, r * 0.72], [tall * 0.88, r * 0.36], [tall, r * 0.46]]; k.use(k.dice() < 0.7 ? JAR : PLASTER); k.at(jx, y0 - 0.1, z, k.dice() < 0.2 ? 1.35 : 0, k.dice() * 6, 0); k.up(0, 0, 0); k.turn(prof, 16, r * 0.12); k.pop(); k.pop(); }
      else { k.use(CLOTH); k.block(jx, y0 - 0.1, z, 0.9, 0.62, 1.1, 0.16, k.dice() * 0.6); }
    }
    k.pop();
  }
  return done(k);
}
/** Posts with a net of cable along the foot of the slope; it bulges where something lies in it. `ground(x, z)` from the road. */
function nets(z0: number, z1: number, x: number, ground: (x: number, z: number) => number, seed: number, q: number): Piece {
  const k = new Works(q, dice(seed)), n = Math.round((z1 - z0) / 5), step = (z1 - z0) / n, H = 5.2, top: THREE.Vector3[] = [], low: THREE.Vector3[] = [];
  for (let i = 0; i <= n; i++) { const z = z0 + i * step, y = ground(x, z), tilt = 0.5 + k.dice() * 0.5; k.use(i % 4 ? RUST : OCHRE); k.bar(v3(x, y - 1.2, z), v3(x - tilt, y + H, z), 0.13, 10); k.use(CLAY); k.block(x, y - 0.6, z, 1.1, 0.95, 1.1, 0.1); k.use(IRON); k.bar(v3(x - tilt, y + H - 0.15, z), v3(x - 6.4, ground(x - 6.4, z) - 0.2, z + 0.7), 0.028, 5); top.push(v3(x - tilt, y + H - 0.1, z)); low.push(v3(x, y + 0.25, z)); }
  k.use(STEEL); const rows = 6, cols = q >= 0.6 ? 6 : 3, belly = (i: number, u: number, w: number) => 1.5 * Math.sin(PI * u) * Math.sin(PI * w) * (0.35 + 0.65 * h2(i, seed));
  const pt = (i: number, u: number, w: number) => { const a = low[i].clone().lerp(low[i + 1], u), b = top[i].clone().lerp(top[i + 1], u); a.lerp(b, w); a.x += belly(i, u, w); return a; };
  for (let i = 0; i < n; i++) { for (let r = 0; r <= rows; r++) k.tube(Array.from({ length: 7 }, (_, j) => pt(i, j / 6, r / rows)), r === 0 || r === rows ? 0.05 : 0.026, 4, { cap: false }); for (let c = 1; c < cols; c++) k.tube(Array.from({ length: 6 }, (_, j) => pt(i, c / cols, j / 5)), 0.026, 4, { cap: false }); }
  return done(k);
}
/** A cargo glider that stood in the wrong place: flat hull, broken in two, a lift ring torn off, bales thrown out. Nose along +z, belly at 0. */
function crushedGlider(seed: number, q: number): Piece {
  const k = new Works(q, dice(seed)), skin = { tints: [OCHRE, TEAL, TIN, OCHRE, RUST, PLASTER], big: 1.7, things: 0.35, thick: 0.07 };
  const ring = (x: number, y: number, z: number, rx: number, rz: number) => { k.at(x, y, z, PI / 2 + rx, 0, rz); k.use(RUST); k.torus(1.25, 0.26, 0, 28, 9); k.use(DARK); for (let b = 0; b < 5; b++) { k.at(0, 0, 0, 0, 0, (b / 5) * PI * 2); k.box(0.16, 2.3, 0.07, 0.02, 1); k.pop(); } k.pop(); };
  k.at(0.2, 0.7, 4.3, 0.1, 0.12, -0.16); k.clad(0, 0, 0, 4.4, 1.6, 6.6, { ...skin, sides: '+x-x+z' }); k.use(TIN); k.at(0, 1.62, 0); k.plate(4.5, 0.12, 6.4, 0.03); k.pop(); k.use(DARK); k.at(0, 1.5, 3.0, 0.5, 0, 0); k.box(2.6, 0.9, 0.12, 0.04, 1); k.pop(); ring(3.4, 0.7, 1.4, 0.16, 0.24); k.use(RUST); k.beam(v3(2.1, 0.9, 1.4), v3(2.6, 0.8, 1.4), 0.5, 0.36); k.pop();
  k.at(-0.6, 0.25, -3.4, -0.26, -0.34, 0.2); k.clad(0, 0, 0, 4.4, 2.1, 5.8, { ...skin, sides: '+x-x-z' }); ring(-3.4, 0.8, -0.6, -0.2, -0.3); k.use(RUST); k.beam(v3(-2.1, 1, -0.6), v3(-2.6, 0.9, -0.6), 0.5, 0.36); for (const s of [-1, 1]) { k.at(s * 1.5, 2.1, -2.2, 0.16, 0, s * 0.2); k.plate(0.12, 1.9, 1.5, 0.03); k.pop(); }
  k.use(RUST); for (let i = 0; i < 4; i++) { k.at(0, 1, 3 + i * 0.5); k.box(4.2 - i * 0.3, 0.14, 0.14, 0.02, 1); k.pop(); for (const s of [-1, 1]) k.bar(v3(s * (2.1 - i * 0.16), 0.1, 3 + i * 0.5), v3(s * (2 - i * 0.2), 2 - i * 0.22, 3.05 + i * 0.5), 0.07, 6); } k.pop();
  ring(5.4, 0.35, -4.6, 1.2, 0.3); for (let i = 0; i < 9; i++) { k.use(i % 3 ? CLOTH : TEAL); k.block(2.6 + k.dice() * 4, -0.12, -3 + k.dice() * 7, 0.8 + k.dice() * 0.5, 0.55 + k.dice() * 0.4, 0.9 + k.dice() * 0.5, 0.12, k.dice() * 3); }
  k.use(IRON); k.cable(v3(1.8, 1.6, 0.6), v3(-1.2, 1.5, -0.9), 0.5, 0.05); k.cable(v3(0.4, 1.9, 0.8), v3(0.2, 1.7, -0.8), 0.8, 0.04); return done(k);
}
/** A dry water channel on trestles, `l` metres outwards along +x, its near end broken off and hanging. `ground(x)` from its foot. */
function channel(l: number, y: number, ground: (x: number) => number, seed: number, q: number): Piece {
  const k = new Works(q, dice(seed)), n = Math.max(2, Math.round(l / 9)), step = l / n;
  for (let i = 0; i <= n; i++) { const x = i * step, g = ground(x); k.use(CLAY); for (const z of [-1, 1]) { k.beam(v3(x, g - 1, z * 1.75), v3(x, y - 0.5, z * 1.05), 0.62, 0.7); } k.use(PLASTER); k.block(x, y - 0.75, 0, 1.1, 0.6, 3.6, 0.1); k.use(WOOD); for (let h = g + 2.2; h < y - 2; h += 3.1) k.beam(v3(x, h, -1.6), v3(x, h + 1.4, 1.6), 0.16, 0.18); }
  for (let i = 0; i < n; i++) { const x = (i + 0.5) * step, hang = i === 0 ? 1 : 0; if (i > 0 && k.dice() < 0.12) continue; k.at(hang ? x + 0.8 : x, hang ? y - 1.4 : y, 0, 0, 0, hang ? 0.3 : (k.dice() - 0.5) * 0.02); k.use(i % 3 ? CLAY : PLASTER); k.block(0, -0.2, 0, step - 0.15, 0.32, 2.5, 0.05); for (const z of [-1, 1]) k.block(0, 0.05, z * 1.1, step - 0.15, 1.15, 0.3, 0.05); k.use(RUST); for (const e of [-0.4, 0.05, 0.42]) { k.at(e * step, 0.55, 0); k.box(0.18, 1.5, 2.7, 0.03, 1); k.pop(); } k.pop(); }
  k.line([v3(l * 0.55, y + 0.9, 1.5), v3(l * 0.55, y + 0.9, 3.2), v3(l * 0.55, ground(l * 0.55) + 1.1, 3.2), v3(l * 0.55 - 7, ground(l * 0.5) + 1, 3.6)], 0.34, RUST, 1); return done(k);
}
/** A guyed radio mast with dishes and a hut at its foot. */
function mast(h: number, ground: (x: number, z: number) => number, seed: number, q: number): Piece {
  const k = new Works(q, dice(seed)), g = ground(0, 0); k.foot(0, 0, 3, 3, g + 0.4, g, CLAY); k.truss(v3(0, g + 0.2, 0), v3(0, g + h, 0), 1.1, 1.1, 0.075, Math.round(h / 2.3), RUST, TIN);
  k.use(IRON); for (let a = 0; a < 3; a++) for (const f of [0.52, 0.94]) { const w = (a / 3) * PI * 2 + 0.4, R = 9 + f * 9, x = Math.cos(w) * R, z = Math.sin(w) * R; k.cable(v3(0, g + h * f, 0), v3(x, ground(x, z), z), 0.5, 0.04); }
  for (let i = 0; i < 4; i++) { const y = g + h * (0.42 + i * 0.14), w = k.dice() * 6.28, r = 0.8 + k.dice() * 0.9; k.at(Math.cos(w) * 1, y, Math.sin(w) * 1, 0, -w + PI / 2, 0); k.use(i % 2 ? PLASTER : TIN); k.turn([[0, r * 0.16], [r * 0.1, r * 0.5], [r * 0.32, r], [r * 0.36, r * 0.98], [r * 0.14, r * 0.46]], 26, 0.02); k.use(DARK); k.bar(v3(0, 0, 0.1), v3(0, 0, r * 0.9), 0.04, 6); k.pop(); }
  k.use(ALARM); k.at(0, g + h + 0.5, 0); k.box(0.3, 0.5, 0.3, 0.06, 1); k.pop(); k.clad(3.4, g - 0.1, 0.6, 3.2, 2.7, 2.6, { tints: [PLASTER, CLAY, TEAL, TIN], big: 1.6, things: 0.5 }); k.use(WOOD); k.at(3.4, g + 2.75, 0.6, 0, 0, 0.05); k.box(4, 0.16, 3.4, 0.03, 1); k.pop(); return done(k);
}

// ---------------------------------------------------------------- putting it up
interface Place { x: number; z: number; r: number }
interface Input { td: TrackData; heightAt: (x: number, z: number) => number; /** metres to the nearest edge of a road */ edgeDist: (x: number, z: number) => number; skins: BuildingSet; /** masonry of the land, and the skin of carved rock */ stone: THREE.Material; carved: THREE.Material; sand: THREE.Color; /** geometry setting 1 … 3 */ geometry: number; /** the next chain lights dust and sand */ dust: boolean }
const LEFT = -1, RIGHT = 1;
const runsOf = (S: Sample[]) => { const out: [number, number][] = []; let a = -1; S.forEach((s, i) => { const on = s.roof > 0 && s.tun === 4; if (on && a < 0) a = i; if (!on && a >= 0) { out.push([a, i - 1]); a = -1; } }); return out; };
const beside = (s: Sample, lat: number, along = 0) => ({ x: s.x + s.rx * lat + s.tx * along, z: s.z + s.rz * lat + s.tz * along });
/** how far the wall at the arch and the channel reach before they would meet another road */
function room(s: Sample, from: number, to: number, side: number, edgeDist: Input['edgeDist'], margin: number) { let l = from; for (let d = from; d <= to; d += 3) { const p = beside(s, side * d); if (edgeDist(p.x, p.z) < margin && d > from + 6) break; l = d; } return l; }

/** Ground the set pieces of this course take: rocks and stories keep clear of it. */
export function boontaPlaces(td: TrackData): Place[] {
  if (td.def.id !== 'boonta') return []; const S = td.main.samples, out: Place[] = [];
  for (const sp of td.setPieces) {
    const s = S[sp.idx]; if (sp.type === 'arch') for (const sd of [LEFT, RIGHT]) for (let d = 14; d < 56; d += 10) out.push({ ...beside(s, sd * (s.hw + d)), r: 8 });
    if (sp.type === 'boulder') for (const a of [-40, -24, 14, 30, 42]) out.push({ ...beside(s, sp.lat * (s.hw + 13), a), r: 13 });
    if (sp.type === 'rotor') for (const sd of [LEFT, RIGHT]) for (let d = 10; d < 60; d += 8) out.push({ ...beside(s, sd * (s.hw + d)), r: 5 });
  }
  const s = S[td.startIdx]; for (const [lat, along] of MASTS) out.push({ ...beside(s, Math.sign(lat) * (s.hw + Math.abs(lat)), along), r: 6 }); return out;
}
const MASTS: [number, number][] = [[-60, -46], [64, 22], [72, -78]];

export class BoontaKessel {
  readonly group = new THREE.Group(); readonly gone: { dispose(): void }[] = []; private readonly runs: THREE.Mesh[] = []; private readonly arch: { state?: number } | null = null;
  constructor(o: Input) {
    const { td, heightAt, edgeDist } = o, S = td.main.samples, q = o.geometry >= 3 ? 0.85 : o.geometry >= 2 ? 0.62 : 0.4, G = this.group; G.name = 'Boonta-Kessel';
    const keep = <T extends { dispose(): void }>(d: T) => { this.gone.push(d); return d; }, frame = (s: Sample, lat = 0, along = 0, y = 0) => { const g = new THREE.Group(), p = beside(s, lat, along); g.position.set(p.x, s.y + s.ramp + y, p.z); g.rotation.y = Math.atan2(s.tx, s.tz); G.add(g); return g; };
    const solid = (g: THREE.BufferGeometry, m: THREE.Material, to: THREE.Object3D, name: string) => { const x = new THREE.Mesh(keep(g), m); x.castShadow = x.receiveShadow = true; x.name = name; to.add(x); return x; };
    const put = (p: Piece, to: THREE.Object3D, name: string) => { solid(p.solid, o.skins.solid, to, name); if (p.cloth) solid(p.cloth, o.skins.cloth, to, name); };
    /** height of the land from the road at a point in the frame of a sample (x to the left) */
    const from = (s: Sample) => (x: number, z: number) => { const p = beside(s, -x, z); return Math.max(-30, heightAt(p.x, p.z) - s.y - s.ramp); };

    // 1. the passages
    for (const [ra, rb] of runsOf(S)) {
      const at = v3(S[ra].x, S[ra].y + S[ra].ramp, S[ra].z), holder = new THREE.Group(); holder.position.copy(at); G.add(holder); put(shoring(S, ra, rb, at, 4100 + ra, q), holder, 'Verbau');
      skylightsOf(td, td.main, ra, rb).forEach((l, n) => {
        const list: Lump[] = [], s = S[l.i], add = (i: number, lat: number, up: number, r: number) => { const f = Math.floor(i), a = S[f], b = S[f + 1] ?? a, t = i - f, y = a.y + (b.y - a.y) * t + a.ramp; list.push({ x: a.x + (b.x - a.x) * t + a.rx * lat, y: y - lat * a.bank + up, z: a.z + (b.z - a.z) * t + a.rz * lat, r }); };
        for (let c = 0; c < 26; c++) { const w = (c / 26) * PI * 2, k = 1.02 + 0.2 * h2(c, l.i); add(l.i + Math.cos(w) * l.along * k, l.lat + Math.sin(w) * l.across * k, s.roof + 0.55 - 0.5 * h2(c, 5), 1.15 + 1.1 * h2(c, l.i + 3)); } // the torn rim
        const sd = Math.sign(l.lat); for (let c = 0; c < 34; c++) { const d = Math.abs(h2(c, n + 7) + h2(c, n + 9) - 1), z = (h2(c, n + 7) + h2(c, n + 9) - 1) * 8.5, out = 1.15 + h2(c, 21) * 2.1, r = 0.3 + 0.95 * h2(c, 33) ** 2 * (1 - d * 0.5); add(l.i + z / 2, sd * (s.hw + out), r * 0.3 + (1 - d) * (out - 0.9) * 0.62 * h2(c, 41), r); } // what fell, at the foot of the wall
        solid(heap(list, 900 + l.i, at), o.stone, holder, 'Bruch');
      });
    }
    // 2. the wall the wind has bored through, with the sand that runs out of it
    const sand = o.sand, pour = o.dust ? keep(pourSkin(sand, 26)) : null, stream = (to: THREE.Object3D, x: number, y1: number, z: number, y0: number, r: number, seed: number) => { if (!pour || y1 - y0 < 2) return; const g = keep(new THREE.CylinderGeometry(r * 0.55, r * 1.25, y1 - y0, 12, 6, true)), m = new THREE.Mesh(g, pour); m.position.set(x, (y0 + y1) / 2, z); m.userData.seed = seed; m.renderOrder = 4; to.add(m); return m; };
    const arch = td.setPieces.find(p => p.type === 'arch'); if (arch) {
      this.arch = arch as { state?: number }; const s = S[arch.idx], U = 6, f = frame(s), land = from(s);
      for (const sd of [LEFT, RIGHT]) {
        const near = s.hw + 13.5, far = room(s, near, near + 45, sd, edgeDist, 9), l = far - near; if (l < 16) continue;
        const mid = near + l / 2, low = Math.min(...[0, 0.5, 1].map(t => land(-sd * (near + l * t), 0))), base = Math.max(-6, Math.min(2, land(-sd * mid, 0))), rock = windWall(td.def.theme, arch.idx + sd * 7, l / U, 4.3, Math.max(1.4, (base - low) / U + 1.6)), g = rockGeometryOf(carve(rock, o.geometry >= 3 ? 0.085 : o.geometry >= 2 ? 0.12 : 0.18), 'Windwand');
        g.scale(U, U, U); if (sd === RIGHT) g.rotateY(PI); const w = solid(g, o.carved, f, 'Windwand'); w.position.set(-sd * mid, base, 0); // (its high end stands at the arch)
        for (const [hx, hy, hr] of rock.holes) stream(f, -sd * mid + (sd === RIGHT ? -1 : 1) * hx * U, base + (hy - hr * 0.86) * U, 0.6, land(-sd * mid - sd * hx * U, 0), 0.5 + hr * 0.4, hx * 9 + sd);
      }
      const R = arch.hw + 8; for (const [lat, r, seed] of [[-0.46, 0.34, 3], [0.2, 0.26, 11], [0.55, 0.42, 23]] as const) { const x = -lat * arch.hw, y = -3 + Math.sqrt(Math.max(0, 1 - (x / R) ** 2)) * R * 1.18 - 5.6, m = stream(f, x, y, 0.5, -lat * arch.hw * s.bank, r, seed); if (m) this.runs.push(m); }
    }
    // 3. the slope that comes down
    const roll = td.setPieces.find(p => p.type === 'boulder'); if (roll) {
      const s = S[roll.idx], sd = roll.lat >= 0 ? RIGHT : LEFT, f = frame(s), land = from(s), X = (d: number) => -sd * (s.hw + d), flip = (p: Piece) => p;
      for (const [a, b, seed] of [[-50, -10, 61], [11, 46, 67]] as const) { const g = new THREE.Group(); g.scale.x = 1; f.add(g); put(flip(nets(a, b, X(4.2) * 1, (x, z) => land(x, z), seed, q)), g, 'Fangnetz'); }
      const list: Lump[] = [], at = v3(); for (let c = 0; c < 70; c++) { const z = -50 + 96 * h2(c, 71); if (Math.abs(z) < 11) continue; const near = h2(c, 73) ** 1.7, d = 6 + near * 24, r = 0.45 + 1.9 * h2(c, 79) ** 2.4, x = X(d); list.push({ x, y: land(x, z) + r * 0.22, z, r }); }
      const gx = X(15.5), gz = 27, gy = land(gx, gz); list.push({ x: gx + 0.6, y: gy + 3.1, z: gz + 4.6, r: 2.7 }, { x: gx - 1.8, y: gy + 0.9, z: gz + 7.6, r: 1.9 }, { x: gx + 3, y: gy + 0.7, z: gz + 1.2, r: 1.3 });
      solid(heap(list, 1700, at), o.stone, f, 'Bergsturz'); const g = new THREE.Group(); g.position.set(gx, gy + 0.05, gz); g.rotation.y = sd * 0.5; f.add(g); put(crushedGlider(77, q), g, 'Lastgleiter');
    }
    // 4. the turbine and its dry channel
    const wheel = td.setPieces.find(p => p.type === 'rotor'); if (wheel) {
      const s = S[wheel.idx]; for (const sd of [LEFT, RIGHT]) { const near = s.hw + 7.5, far = room(s, near, near + 54, sd, edgeDist, 8), l = far - near; if (l < 14) continue; const f = frame(s, sd * near), land = from(s), top = 9.5; if (sd === RIGHT) f.rotation.y += PI; put(channel(l, top, x => land(-sd * (near + x), 0), 83 + sd, q), f, 'Wasserrinne'); }
      if (o.dust) { const R = wheel.armLen + 9, g = keep(new THREE.RingGeometry(2.6, R, 56, 5)); g.rotateX(-PI / 2); const m = new THREE.Mesh(g, keep(swirlSkin(sand, R))); m.position.set(wheel.x, wheel.y + 0.55, wheel.z); m.renderOrder = 4; G.add(m); const m2 = m.clone(); m2.position.y += 0.85; m2.rotation.y = 1.9; m2.scale.setScalar(0.86); G.add(m2); }
    }
    // 5. masts round the start
    { const s = S[td.startIdx], land = from(s); MASTS.forEach(([lat, along], i) => { const L = Math.sign(lat) * (s.hw + Math.abs(lat)), p = beside(s, L, along); if (edgeDist(p.x, p.z) < 12) return; put(mast(34 + i * 6, (x, z) => land(-L + x, along + z), 91 + i, q), frame(s, L, along), 'Funkmast'); }); }
  }
  /** the streams over the road end when the arch has come down */
  update() { const on = HOT.columns.value > 0.02 && !((this.arch?.state ?? 0) > 0); for (const m of this.runs) m.visible = on; }
  dispose() { for (const d of this.gone) d.dispose(); this.group.removeFromParent(); }
}
