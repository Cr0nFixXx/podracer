// ===== Dünenpass-Sprint: what stands only on this course (plan step 2KC) =====
// Crescent dunes march beside the open stretches, the wind tears sand off their crests. Where rock rolls onto the road a wall leans out over it,
// split by the gully it comes from. At the turning beam stands a village that lived off the wind: towers that caught it for the rooms below.
// Behind the finish the land breaks off at a ridge, two fires mark the gap.
// Everything here is looks only. It keeps off the road, the shapes the physics knows stay as they are.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { dice } from '../buildings';
import { DARK, GAP, IRON, WARM, Works } from '../buildings/parts';
import { stuff } from '../buildings/kit';
import { done, type Piece } from '../buildings/pieces';
import { duneMap, WX, WZ, type DuneMap } from '../duneSand';
import { HOT } from '../render/hotLand';
import { THEMES } from '../data';
import { carve, leanWall, ridgeWall } from '../rockField';
import { rockGeometryOf } from '../rockKit';
import type { TerrainField } from '../terrain';
import { SURF, surfacePalette, SURFACES } from '../surfaces';
import { macroTexture } from '../textures';
import type { TrackData } from '../trackBuilder';
import { beside, CLAY, CLOTH, CourseSet, flameGeometry, flameSkin, h2, heap, JAR, loam, OCHRE, PI, PLASTER, RUST, TEAL, v3, WOOD, WOOD2, type Input, type Lump, type Place } from './shared';
import { uniform } from '../render/shared';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { abs, clamp, dot, normalView, oneMinus, positionViewDirection, smoothstep, texture, time, uv, vec2, vec3, vec4 } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
const smooth = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- dunes
interface Dune { x: number; z: number; /** half width */ R: number; H: number }
/** Crescents beside the open stretches. None closer to any road than its own half width. */
export function dunesOf(td: TrackData): Dune[] {
  if (td.def.id !== 'dunepass') return []; const S = td.main.samples, out: Dune[] = [];
  for (let i = 0; i < S.length; i += 26) { const s = S[i]; if (s.hw < 34 || s.canyon || s.roof > 0 || s.bridge) continue; for (const sd of [-1, 1]) for (const ring of [0, 1]) {
    const n = i + sd * 7 + ring * 13; if (h2(n, 1) < 0.2) continue; const R = 30 + 26 * h2(n, 2) + ring * 14, lat = sd * (s.hw + R * 1.3 + 9 + ring * (66 + 40 * h2(n, 3))), p = beside(s, lat, (h2(n, 4) - 0.5) * 40); if (out.some(d => Math.hypot(d.x - p.x, d.z - p.z) < (d.R + R) * 1.05)) continue;
    if (td.paths.some(q => q.samples.some((o, j) => j % 5 === 0 && Math.hypot(o.x - p.x, o.z - p.z) < o.hw + R * 1.25 + 8))) continue; out.push({ ...p, R, H: R * (0.27 + 0.07 * h2(n, 5)) }); } }
  return out;
}
/** height of one dune at a point: a long back towards the wind, a steep face in the shelter of its horns */
export function duneAt(d: Dune, x: number, z: number) { const dx = x - d.x, dz = z - d.z, a = (dx * WX + dz * WZ) / d.R, b = (dz * WX - dx * WZ) / d.R, w = b + 0.05 * Math.sin(a * 5 + d.x), body = 1 - (a < 0 ? (a / 1.5) ** 2 : (a / 1.15) ** 2) - w * w; if (body <= 0) return 0; return d.H * body ** 0.85 * smooth(0.82, 1.06, Math.hypot(a - 0.98, w * 0.92) / 0.98); }
export function duneLand(td: TrackData, field: TerrainField): TerrainField {
  const list = dunesOf(td); if (!list.length) return field; const base = field.heightAt, cell = 120, grid = new Map<string, Dune[]>(); for (const d of list) for (let gx = Math.floor((d.x - d.R * 1.6) / cell); gx <= Math.floor((d.x + d.R * 1.6) / cell); gx++) for (let gz = Math.floor((d.z - d.R * 1.6) / cell); gz <= Math.floor((d.z + d.R * 1.6) / cell); gz++) { const k = `${gx}/${gz}`; (grid.get(k) ?? grid.set(k, []).get(k)!).push(d); }
  const e = td.main.samples[td.main.samples.length - 1], cx = e.x + e.tx * 18, cz = e.z + e.tz * 18;
  // from the finish the land falls away towards both suns: hills stood in front of them, 10 degrees high all round
  const open = (x: number, z: number, h: number) => { const dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz); if (d < 60) return h; let a = Math.atan2(dx, dz) - GAP_AZ; a = Math.abs(a - 2 * PI * Math.round(a / (2 * PI))); if (a > 0.38) return h; const low = e.y - 5 + (d - 60) * 0.012; return h <= low ? h : h - (h - low) * 0.94 * smooth(0.38, 0.15, a) * smooth(60, 150, d); };
  field.heightAt = (x, z) => { let h = base(x, z); const near = grid.get(`${Math.floor(x / cell)}/${Math.floor(z / cell)}`), low = open(x, z, h); if (low < h) h += (low - h) * smooth(8, 45, field.edgeDist(x, z)); if (!near) return h; let up = 0; for (const d of near) up = Math.max(up, duneAt(d, x, z)); return up > 0 ? h + up * smooth(6, 22, field.edgeDist(x, z)) : h; };
  if (field.farAt) { const far = field.farAt; field.farAt = (...p: Parameters<typeof far>) => { const h = far(...p); return typeof h === 'number' ? open(p[0], p[1], h) as never : h; }; }
  return field;
}
/** where the soft sand lies, for the terrain material */
export function dunepassSand(td: TrackData): DuneMap {
  const list = dunesOf(td), S = td.paths.flatMap(p => p.samples.filter((_, i) => i % 4 === 0)), edge = (x: number, z: number) => { let m = 1e9; for (const o of S) m = Math.min(m, Math.hypot(o.x - x, o.z - z) - o.hw); return m; };
  return duneMap(list.map(d => ({ x: d.x, z: d.z, r: d.R * 1.6 })), (x, z) => { let up = 0; for (const d of list) if (Math.abs(d.x - x) < d.R * 1.7 && Math.abs(d.z - z) < d.R * 1.7) up = Math.max(up, duneAt(d, x, z)); return up > 0.05 ? smooth(0.05, 1.5, up) * smooth(5, 16, edge(x, z)) : 0; }, surfacePalette(td.def.theme, SURFACES[SURF.dunes]));
}
/** Sand torn off a crest: a thin sheet along it that streams away with the wind and frays. u along the crest, v downwind. */
export function plumeSkin(sand: THREE.Color) {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }), u = uv().x, v = uv().y; m.name = 'Sandfahne'; const seed = uniform(0).onObjectUpdate(({ object }: N) => object?.userData.seed ?? 0);
  const big = texture(macroTexture(), vec2(u.mul(1.7).add(seed), v.mul(0.22).sub(time.mul(0.16)))).r, thin = texture(macroTexture(), vec2(u.mul(6.5).add(seed), v.mul(0.55).sub(time.mul(0.52)))).g, gust = texture(macroTexture(), vec2(seed.add(time.mul(0.031)), u.mul(0.4))).r;
  const ends = smoothstep(0, 0.16, u).mul(smoothstep(0, 0.16, oneMinus(u))), body = smoothstep(0.44, 0.82, big.mul(0.52).add(thin.mul(0.42)).add(oneMinus(v).mul(0.16)));
  m.colorNode = vec4(vec3(sand.r, sand.g, sand.b).mul(HOT.dust).mul(1.06), clamp(body.mul(ends).mul(smoothstep(0, 0.05, v)).mul(smoothstep(0.2, 1, v).oneMinus()).mul(gust.mul(1.1).add(0.12)).mul(smoothstep(0.06, 0.5, abs(dot(normalView, positionViewDirection)))), 0, 0.55)); return m;
}
function plume(d: Dune, y: (x: number, z: number) => number): THREE.BufferGeometry {
  const U = 26, V = 8, pos: number[] = [], uvs: number[] = [], idx: number[] = []; for (let i = 0; i <= U; i++) { const t = i / U, w = (t - 0.5) * 2 * 1.02, a = 0.98 - Math.cos(Math.asin(Math.max(-1, Math.min(1, w * 0.92 / 1.02)))) * 1.02, x0 = d.x + (a * WX - w * WZ) * d.R, z0 = d.z + (a * WZ + w * WX) * d.R, y0 = y(x0, z0); for (let j = 0; j <= V; j++) { const v = j / V, l = v * (9 + d.R * 0.24); pos.push(x0 + WX * l, y0 + 0.1 + Math.sin(v * 2.2) * (1.2 + d.H * 0.16), z0 + WZ * l); uvs.push(t, v); } }
  for (let i = 0; i < U; i++) for (let j = 0; j < V; j++) { const a = i * (V + 1) + j, b = a + V + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

// ---------------------------------------------------------------- places
const mill = (td: TrackData) => { const p = td.setPieces.find(q => q.type === 'rotor'); return p ? { p, s: td.main.samples[p.idx], side: p.lat > 0 ? -1 : 1 } : null; };
/** the houses round the towers: metres away from the road edge, along it, size, height */
const HOUSES: [number, number, number, number][] = [[17, 0, 7.4, 33], [31, 17, 5.6, 23], [35, -15, 5.2, 19]];
/** The crest behind the finish, in pieces on an arc round it. It is open where both suns stand low over the land. x, z, turn, and how far from the gap it stands (0 … 1) */
const GAP_AZ = THEMES.mesa.sunAz * PI / 180, ARC = 27 * PI / 180, RIDGE = 128;
export function ridgeOf(td: TrackData): [number, number, number, number][] {
  if (td.def.id !== 'dunepass') return []; const e = td.main.samples[td.main.samples.length - 1], x = e.x + e.tx * 18, z = e.z + e.tz * 18;
  return [-3, -2, -1, 1, 2].map(k => { const az = GAP_AZ + Math.sign(k) * (0.35 + (Math.abs(k) - 0.5) * ARC); return [x + RIDGE * Math.sin(az), z + RIDGE * Math.cos(az), k < 0 ? az : az + PI, (Math.abs(k) - 1) / 2]; });
}
export function dunepassPlaces(td: TrackData): Place[] {
  if (td.def.id !== 'dunepass') return []; const S = td.main.samples, out: Place[] = dunesOf(td).map(d => ({ x: d.x, z: d.z, r: d.R * 0.95 })), m = mill(td);
  for (const p of td.setPieces) if (p.type === 'boulder') { const s = S[p.idx]; for (const a of [-34, -17, 0, 17, 34]) out.push({ ...beside(s, p.lat * (s.hw + 19), a), r: 13 }); }
  if (m) for (const [l, a, w] of HOUSES) out.push({ ...beside(m.s, m.side * (m.s.hw + l), a), r: w * 1.6 }); for (const [x, z] of ridgeOf(td)) out.push({ x, z, r: 34 }); return out;
}

const SHADE = stuff(0x3d2e24, 0.95, 6);
/** A tower that catches the wind: a shaft of mud brick laid by hand, a stair of beams round it, open slots under the crown, scoops of cloth on two sides. */
function windTower(w: number, h: number, ground: number, low: number, turn: number, seed: number, q: number): Piece {
  const k = new Works(q, dice(seed)), D = k.dice, head = h * 0.28, body = h - head, foot = Math.min(ground, low) - 1.4, up = ground - foot, B = body - foot, mod = loam(seed), shape: [number, number][] = [[0, w * 0.68], [up, w * 0.635], [up + 1.9, w * 0.565], [up + (B - up) * 0.5, w * 0.525], [B, w * 0.485]]; k.at(0, 0, 0, 0, turn, 0);
  const wall = (y: number) => { const a = y - foot; for (let i = 1; i < shape.length; i++) if (a <= shape[i][0]) { const [p, q0] = shape[i - 1], [s, t] = shape[i]; return q0 + (t - q0) * Math.max(0, a - p) / (s - p); } return w * 0.485; };
  const ring = (y: number, out: number, tall: number) => { const r = wall(y); k.up(0, y, 0); k.turn([[0, r - 0.1], [0, r + out], [tall, r + out * 0.8], [tall, r - 0.1]], 72, 0.06, { mod }); k.pop(); };
  k.use(PLASTER); k.up(0, foot, 0); k.turn(shape, 72, 0.4, { mod, maxLen: 1.6 }); k.pop(); k.use(CLAY); ring(foot + B * 0.36, 0.16, 0.42); ring(foot + B * 0.7, 0.14, 0.36);
  const faces = [0, PI / 2, PI, -PI / 2];
  // slits with a lintel of wood, more of them high up; ends of the floor beams between them
  for (const t of faces) { k.at(0, 0, 0, 0, t, 0); for (let i = 0; i < 6; i++) { const y = ground + 3.6 + i * (body - ground - 5) / 5.6 + D() * 0.8, e = (D() - 0.5) * w * 0.5, z = wall(y) + 0.02; if (D() < 0.3 || (t === 0 && i === 0)) continue; k.use(GAP); k.block(e, y, z, 0.5, 1.45, 0.24, 0.02); k.use(WOOD); k.block(e, y + 1.42, z + 0.06, 1.1, 0.2, 0.42, 0.03, (D() - 0.5) * 0.06); k.use(CLAY); k.block(e, y - 0.18, z + 0.05, 0.86, 0.2, 0.42, 0.05); for (const s of [-1, 1]) k.block(e + s * 0.33, y, z + 0.05, 0.16, 1.45, 0.34, 0.05); }
    k.use(WOOD); for (const y of [foot + B * 0.42, foot + B * 0.76]) for (const e of [-0.33, -0.12, 0.11, 0.31]) k.bar(v3(e * w, y, wall(y) - 0.5), v3(e * w + (D() - 0.5) * 0.1, y - 0.04, wall(y) + 0.5 + D() * 0.6), 0.12, 7); k.pop(); }
  // the stair: beams let into the wall, a landing at every corner
  let s = w * 0.86, y = ground + 0.45; const pace = k.fine ? 1 : 2; while (y < foot + B * 0.68) { const rr = wall(y), L = 2 * rr, u = (s / L) % 4, f = Math.floor(u), e = (u - f - 0.5) * L; k.at(0, 0, 0, 0, f * PI / 2, 0); if (Math.abs(e) > rr - 0.75) { k.use(WOOD2); k.block(Math.sign(e) * (rr - 0.1), y - 0.1, rr + 0.42, 1.5, 0.12, 1.3, 0.02); } else { k.use(WOOD); k.beam(v3(e, y, rr - 0.3), v3(e, y, rr + 1.02), 0.36, 0.13); } k.pop(); s += 0.6 * pace; y += 0.29 * pace; }
  // the head: corner posts, fins between them, a cross wall that parts the four winds
  k.use(CLAY); ring(body - 0.3, 0.3, 0.55); k.use(PLASTER); for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.block(sx * w * 0.4, body + 0.2, sz * w * 0.4, w * 0.17, head - 0.9, w * 0.17, 0.12); k.use(SHADE); for (const t of [PI / 4, -PI / 4]) { k.at(0, body + head / 2, 0, 0, t, 0); k.box(w * 1.02, head - 1, 0.22, 0.03, 1); k.pop(); }
  for (const t of faces) { k.at(0, 0, 0, 0, t, 0); k.use(PLASTER); for (let i = 0; i < 4; i++) k.block((i - 1.5) * w * 0.155, body + 0.2, w * 0.42, 0.26, head - 1, 0.66, 0.09); k.use(WOOD2); k.beam(v3(-w * 0.44, body + head * 0.46, w * 0.46), v3(w * 0.44, body + head * 0.46, w * 0.46), 0.2, 0.24); k.pop(); }
  k.use(CLAY); k.up(0, h - 0.95, 0); k.turn([[0, w * 0.46], [0.28, w * 0.57], [0.72, w * 0.58], [0.95, w * 0.5], [1.7, w * 0.4], [2.05, w * 0.16], [2.1, 0.02]], 72, 0.12, { mod }); k.pop(); k.use(WOOD); for (const [x, z, l] of [[-0.3, 0.2, 3.4], [0.05, -0.1, 5], [0.32, 0.16, 2.6]]) k.bar(v3(x * w, h, z * w), v3(x * w, h + l, z * w), 0.1, 7); k.flag(0.05 * w, h, -0.1 * w, 4.8, 1.2, 2.4, h > 25 ? RUST : TEAL, WOOD, 0.6);
  // scoops: two booms and a sheet that turns the wind into the slots
  for (const t of [0, PI]) { k.at(0, 0, 0, 0, t, 0); const top = body + head * 0.95, z = w * 0.5; k.use(WOOD2); for (const e of [-1, 1]) k.beam(v3(e * w * 0.4, top - 0.8, z - 0.4), v3(e * w * 0.56, top + 1.2, z + 3.6), 0.17, 0.17); k.use(WOOD2); k.beam(v3(-w * 0.58, top + 1.2, z + 3.6), v3(w * 0.58, top + 1.2, z + 3.6), 0.14, 0.14); const dye = t ? [CLOTH, OCHRE, CLOTH, TEAL, CLOTH] : [OCHRE, CLOTH, RUST, CLOTH, OCHRE]; for (let i = 0; i < 5; i++) { const u0 = i / 2.5 - 1 + 0.015, u1 = (i + 1) / 2.5 - 1 - 0.015, lift = 0.25 * D(); k.sail([v3(u0 * w * 0.55, top + 1.15, z + 3.6), v3(u1 * w * 0.55, top + 1.15, z + 3.6), v3(u1 * w * 0.41, body + head * 0.22 + lift, z + 0.5), v3(u0 * w * 0.41, body + head * 0.22 + lift, z + 0.5)], 1.1 + 0.5 * D(), dye[i], 1, 8); } k.pop(); }
  // door, a stone before it, jars in the shade
  k.at(0, ground, w * 0.62); k.use(GAP); k.block(0, 0, 0, 1.7, 2.7, 0.4, 0.03); k.use(CLAY); for (const e of [-1, 1]) k.block(e * 1.15, -0.4, 0.06, 0.6, 3.2, 0.6, 0.14); k.use(WOOD); k.beam(v3(-1.7, 2.95, 0.12), v3(1.7, 2.95, 0.12), 0.5, 0.34); k.use(CLAY); k.block(0, -0.6, 0.9, 2.6, 0.75, 1.5, 0.1); k.lamp(1.75, 2.2, 0.35, 0.3, WARM, DARK, PI); k.use(JAR); for (let i = 0; i < 4; i++) { const r = 0.32 + D() * 0.28; k.up(-2.3 - i * 0.82, 0, 0.5 + D() * 0.5); k.turn([[0, r * 0.45], [r * 0.9, r], [r * 1.9, r * 0.7], [r * 2.3, r * 0.4], [r * 2.6, r * 0.5]], 18, 0.05); k.pop(); } k.pop(); k.pop(); return done(k);
}
/** A roof like half a pipe: closed and low at the back, its mouth lifted into the wind, so that the draught goes down into the room. */
function throat(k: Works, w: number, l: number, rim: ReturnType<typeof stuff>) {
  const R = w * 0.47, at = (v: number) => ({ r: R * (0.74 + 0.26 * v), up: 0.05 + 2.1 * v ** 2.3, z: (v - 0.5) * l * 1.1 }), nu = k.fine ? 24 : 12, nv = k.fine ? 12 : 6;
  for (const [skin, flip, m] of [[0, false, PLASTER], [-0.17, true, SHADE]] as const) { k.use(m); k.grid(nu, nv, (u, v, o) => { const p = at(v), a = PI * u, r = p.r + skin; o.x = Math.cos(a) * r; o.y = Math.sin(a) * r * 0.84 + p.up; o.z = p.z; o.s = a * R; o.t = v * l; }, { flip }); }
  for (const e of [-1, 1]) for (const [skin, flip, m] of [[0, e < 0, PLASTER], [-0.17, e > 0, SHADE]] as const) { k.use(m); k.grid(nv, 1, (u, v, o) => { const p = at(u); o.x = e * (p.r + skin); o.y = -0.15 + (p.up + 0.16) * v; o.z = p.z; o.s = u * l; o.t = v * p.up; }, { flip }); }
  k.use(PLASTER); k.grid(nu, 3, (u, v, o) => { const p = at(0), a = PI * u; o.x = Math.cos(a) * p.r * v; o.y = Math.sin(a) * p.r * 0.84 * v + p.up - 0.02; o.z = p.z; o.s = o.x; o.t = o.y; });
  const p = at(1); k.use(rim); k.tube(Array.from({ length: 15 }, (_, i) => v3(Math.cos(PI * i / 14) * (p.r - 0.08), Math.sin(PI * i / 14) * (p.r - 0.08) * 0.84 + p.up, p.z)), 0.17, 8); for (const e of [-1, 1]) k.bar(v3(e * (p.r - 0.08), -0.1, p.z), v3(e * (p.r - 0.08), p.up, p.z), 0.17, 8);
  k.use(WOOD); for (const v of [0.35, 0.7]) { const o = at(v); k.tube(Array.from({ length: 13 }, (_, i) => v3(Math.cos(PI * i / 12) * (o.r + 0.03), Math.sin(PI * i / 12) * (o.r + 0.03) * 0.84 + o.up, o.z)), 0.075, 6); }
}
/** low rooms with roofs that swallow the wind, a wall round the yard, awnings, stores */
function yard(ground: (x: number, z: number) => number, side: number, seed: number, q: number): Piece {
  const k = new Works(q, dice(seed)), D = k.dice, room = (x: number, z: number, w: number, l: number, h: number, turn: number, rim: ReturnType<typeof stuff>) => { const g = ground(x, z), out = -side, deep = Math.min(...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([u, v]) => ground(x + u * w * 0.55, z + v * l * 0.55)), g) - 0.8; k.use(PLASTER); k.block(x, deep, z, w, g + h - deep, l, 0.32); k.use(CLAY); for (const e of [-1, 1]) for (const f of [-1, 1]) k.block(x + e * (w / 2 - 0.2), deep, z + f * (l / 2 - 0.2), 1, g + h + 0.5 - deep, 1, 0.24); k.at(x, g + h, z, 0, turn, 0); throat(k, w, l, rim); k.pop();
    const face = x + out * (w / 2 + 0.02); k.use(GAP); k.block(face, g, z, 0.24, 2.25, 1.3, 0.03); for (const e of [-0.31, 0.31]) k.block(face, g + h * 0.5, z + e * l, 0.24, 0.8, 0.5, 0.02); k.use(WOOD); k.block(face + out * 0.05, g + 2.22, z, 0.4, 0.2, 1.9, 0.03); for (const e of [-0.31, 0.31]) k.block(face + out * 0.05, g + h * 0.5 + 0.8, z + e * l, 0.36, 0.14, 0.9, 0.02); };
  room(0, 0, 6.8, 9.4, 3.9, 0, TEAL); room(9 * side, 8.5, 6, 7.6, 3.4, 0.12, RUST); room(7 * side, -9.6, 6.2, 7.2, 3.6, -0.16, OCHRE); k.use(CLAY); for (let i = 0; i < 9; i++) { const z = -19 + i * 4.6, x = -side * (6.8 + 0.8 * Math.sin(i)), g = ground(x, z); if (i === 4 || h2(i, seed) < 0.15) continue; k.block(x, g - 1, z, 0.8, 2.1 + 0.7 * h2(i, 3), 4.7, 0.2, 0.06 * (h2(i, 5) - 0.5)); }
  const gy = ground(-side * 3, 11); k.use(WOOD2); const c = [v3(-side * 5.6, gy + 3.4, 7), v3(-side * 5.6, gy + 3, 15), v3(side * 1.2, gy + 3.9, 15), v3(side * 1.2, gy + 4.2, 7)] as [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3]; for (const p of c) k.beam(v3(p.x, gy - 0.6, p.z), p, 0.18, 0.18); k.sail(c, 0.7, RUST, 1, 10); for (let i = 0; i < 5; i++) { k.crate(-side * (1 + D() * 3), gy, 8.5 + D() * 5, 0.8 + D() * 0.5, 0.6 + D() * 0.4, 0.8, k.pick([WOOD, OCHRE, TEAL]), D() * 3); } k.bulbs(c[0], c[3], 0.6, 7); return done(k);
}
/** a pillar of mud brick with a bowl of iron on it; the fire is a mesh of its own (`flameSkin`) */
const BOWL = 9.2;
function beacon(ground: number, seed: number, q: number): Piece {
  const k = new Works(q, dice(seed)), mod = loam(seed, 5); k.use(PLASTER); k.up(0, ground - 1.2, 0); k.turn([[0, 2.1], [1.6, 2], [2.4, 1.55], [BOWL * 0.6, 1.2], [BOWL + 0.4, 0.95], [BOWL + 0.5, 0.02]], 56, 0.2, { mod, maxLen: 1.4 }); k.pop(); k.use(CLAY); for (const y of [2.9, 5.6]) { k.up(0, ground + y, 0); k.turn([[0, 1.1], [0, 1.62 - y * 0.05], [0.32, 1.6 - y * 0.05], [0.32, 1.1]], 56, 0.05, { mod }); k.pop(); }
  const y = ground + BOWL - 0.8; k.use(IRON); k.up(0, y, 0); k.turn([[0, 0.7], [0.25, 1.35], [1.1, 1.95], [1.16, 1.86], [0.5, 1.15], [0.45, 0.02]], 36, 0.04); k.pop(); k.use(WOOD); for (let i = 0; i < 7; i++) { const a = i * 0.9; k.bar(v3(Math.cos(a) * 1.3, y + 0.75, Math.sin(a) * 1.3), v3(-Math.cos(a) * 0.35, y + 1.5, -Math.sin(a) * 0.35), 0.13, 6); } return done(k);
}

export class Dunepass extends CourseSet {
  private readonly plumes: THREE.Mesh[] = [];
  constructor(o: Input) {
    super(o, 'Dünenpass-Sprint'); const { td, edgeDist } = o, S = td.main.samples, q = this.q, cell = o.geometry >= 3 ? 0.085 : o.geometry >= 2 ? 0.12 : 0.18;
    const rock = (g: THREE.BufferGeometry, foot: number, to: THREE.Object3D, name: string) => { const seat = new Float32Array(g.attributes.position.count * 4); for (let i = 0; i < seat.length; i += 4) { seat[i] = foot; seat[i + 3] = 2.6; } g.setAttribute('aSeat', new THREE.BufferAttribute(seat, 4)); return this.solid(g, o.carved, to, name); };
    // 1. sand off the crests of the dunes (the dunes themselves are terrain: `duneLand`, `dunepassSand`)
    if (o.dust) { const skin = this.keep(plumeSkin(o.sand)); dunesOf(td).forEach((d, n) => { const g = this.keep(plume(d, o.heightAt)), m = new THREE.Mesh(g, skin); m.name = 'Sandfahne'; m.userData.seed = n * 0.37; m.renderOrder = 4; this.group.add(m); this.plumes.push(m); }); }
    // 2. walls that lean over the road where rock comes down
    td.setPieces.filter(p => p.type === 'boulder').forEach((p, n) => {
      const s = S[p.idx], U = 6.4, long = 13, lat = p.lat * (s.hw + 19.5), f = this.frame(s, lat), land = this.land(s), ys = [-38, 0, 38].map(z => land(-lat, z)), base = Math.max(-8, Math.min(2, ys[1])), root = Math.max(1.4, (base - Math.min(...ys)) / U + 1.6), side = p.lat; f.rotation.y += side > 0 ? -PI / 2 : PI / 2; f.position.y += base; // (its -z looks at the road)
      const g = rockGeometryOf(carve(leanWall(td.def.theme, p.idx + 3, long, 6, root), cell), 'Überhang'); g.scale(U, U, U); if (edgeDist(f.position.x, f.position.z) > 6) rock(g, f.position.y, f, 'Überhang');
      const list: Lump[] = [], g2 = this.frame(s), from = this.land(s); for (let c = 0; c < 130; c++) { const spread = h2(c, 61 + n) + h2(c, 63 + n) - 1, z = spread * 30, d = 1.2 + 17 * h2(c, 65 + n) ** 1.5, r = 0.3 + 1.7 * h2(c, 67 + n) ** 2.6, x = -side * (s.hw + d + r * 1.4); if (Math.abs(z) < 7 && d < 9) continue; list.push({ x, y: from(x, z) + r * 0.3, z, r }); } this.solid(heap(list, 3100 + n * 7, v3()), o.stone, g2, 'Bergsturz');
    });
    // 3. the village of the wind towers
    const m = mill(td); if (m) { const { s, side } = m, land = this.land(s); HOUSES.forEach(([l, a, w, h], n) => { const lat = side * (s.hw + l), c = beside(s, lat, a); if (edgeDist(c.x, c.z) < w * 0.8 + 3) return; const low = Math.min(...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([u, v]) => land(-lat + u * w * 0.66, a + v * w * 0.66))); this.put(windTower(w, h, Math.min(0.5, land(-lat, a)), low, side > 0 ? PI / 2 : -PI / 2, 610 + n, q), this.frame(s, lat, a), 'Windfänger'); }); const lat = side * (s.hw + 47), c = beside(s, lat, 2); if (edgeDist(c.x, c.z) > 22) this.put(yard((x, z) => land(x - lat, z + 2), -side, 640, q), this.frame(s, lat, 2), 'Hof'); }
    // 4. the ridge behind the finish, open where the suns stand, a fire on either side of the gap
    const U = 9.2, long = 8.4, fire = this.keep(flameSkin()); ridgeOf(td).forEach(([x, z, turn, far], n) => {
      if (edgeDist(x, z) < 14) return; const base = o.heightAt(x, z), half = long * U * 0.45, lows = [-1, -0.5, 0.5, 1].map(e => o.heightAt(x + Math.cos(turn) * half * e, z - Math.sin(turn) * half * e)), root = Math.max(2, (base - Math.min(...lows)) / U + 1.5), g = rockGeometryOf(carve(ridgeWall(td.def.theme, 71 + n * 9, long, 4.9 + 1.2 * far, root, far > 0 ? 0.12 : 0.36), cell * 1.35), 'Grat'), f = new THREE.Group(); g.scale(U, U, U); f.position.set(x, base, z); f.rotation.y = turn; this.group.add(f); rock(g, base, f, 'Grat');
    });
    const end = S[S.length - 1]; for (const sd of [-1, 1]) { const az = GAP_AZ + sd * 0.27, x = end.x + end.tx * 18 + 92 * Math.sin(az), z = end.z + end.tz * 18 + 92 * Math.cos(az); if (edgeDist(x, z) < 8) continue; const f = new THREE.Group(), y = o.heightAt(x, z); f.position.set(x, y, z); this.group.add(f); this.put(beacon(0, 660 + sd, q), f, 'Signalfeuer'); const m2 = new THREE.Mesh(this.keep(flameGeometry(2.7, 4.6)), fire); m2.position.y = BOWL + 0.35; m2.userData.seed = sd * 3.7; m2.renderOrder = 4; m2.name = 'Flamme'; f.add(m2); }
  }
  update(t: number, eye?: THREE.Vector3, pods?: { pos: THREE.Vector3; dead: number }[]) { super.update(t, eye, pods); const on = HOT.columns.value > 0.02; for (const m of this.plumes) m.visible = on; }
}
