// ===== Dünenpass-Sprint: what stands only on this course (plan step 2KC) =====
// Crescent dunes march beside the open stretches, the wind tears sand off their crests. Where rock rolls onto the road a wall leans out over it,
// split by the gully it comes from. At the turning beam stands a village that lived off the wind: towers that caught it for the rooms below.
// Behind the finish the land breaks off at a ridge, two fires mark the gap.
// Everything here is looks only. It keeps off the road, the shapes the physics knows stay as they are.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { dice } from '../buildings';
import { DARK, FIRE, IRON, WARM, Works } from '../buildings/parts';
import { done, type Piece } from '../buildings/pieces';
import { HOT } from '../render/hotLand';
import { carve, leanWall, windWall } from '../rockField';
import { rockGeometryOf } from '../rockKit';
import { WIND_DIR } from '../seaState';
import type { TerrainField } from '../terrain';
import { macroTexture } from '../textures';
import type { TrackData } from '../trackBuilder';
import { beside, CLAY, CLOTH, CourseSet, h2, heap, JAR, OCHRE, PI, PLASTER, RUST, TEAL, v3, WOOD, WOOD2, type Input, type Lump, type Place } from './shared';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { abs, clamp, dot, normalView, oneMinus, positionViewDirection, smoothstep, texture, time, uniform, uv, vec2, vec3, vec4 } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
const smooth = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- dunes
interface Dune { x: number; z: number; /** half width */ R: number; H: number }
const WX = WIND_DIR[0] / Math.hypot(...WIND_DIR), WZ = WIND_DIR[1] / Math.hypot(...WIND_DIR);
/** Crescents beside the open stretches. None closer to any road than its own half width. */
export function dunesOf(td: TrackData): Dune[] {
  if (td.def.id !== 'dunepass') return []; const S = td.main.samples, out: Dune[] = [];
  for (let i = 0; i < S.length; i += 26) { const s = S[i]; if (s.hw < 44 || s.canyon || s.roof > 0 || s.bridge) continue; for (const sd of [-1, 1]) for (const ring of [0, 1]) {
    const n = i + sd * 7 + ring * 13; if (h2(n, 1) < 0.2) continue; const R = 30 + 26 * h2(n, 2) + ring * 14, lat = sd * (s.hw + R * 1.3 + 9 + ring * (66 + 40 * h2(n, 3))), p = beside(s, lat, (h2(n, 4) - 0.5) * 40); if (out.some(d => Math.hypot(d.x - p.x, d.z - p.z) < (d.R + R) * 1.05)) continue;
    if (td.paths.some(q => q.samples.some((o, j) => j % 5 === 0 && Math.hypot(o.x - p.x, o.z - p.z) < o.hw + R * 1.25 + 8))) continue; out.push({ ...p, R, H: R * (0.27 + 0.07 * h2(n, 5)) }); } }
  return out;
}
/** height of one dune at a point: a long back towards the wind, a steep face in the shelter of its horns */
export function duneAt(d: Dune, x: number, z: number) { const dx = x - d.x, dz = z - d.z, a = (dx * WX + dz * WZ) / d.R, b = (dz * WX - dx * WZ) / d.R, w = b + 0.05 * Math.sin(a * 5 + d.x), body = 1 - (a < 0 ? (a / 1.5) ** 2 : (a / 1.15) ** 2) - w * w; if (body <= 0) return 0; return d.H * body ** 0.85 * smooth(0.82, 1.06, Math.hypot(a - 0.98, w * 0.92) / 0.98); }
export function duneLand(td: TrackData, field: TerrainField): TerrainField {
  const list = dunesOf(td); if (!list.length) return field; const base = field.heightAt, cell = 120, grid = new Map<string, Dune[]>(); for (const d of list) for (let gx = Math.floor((d.x - d.R * 1.6) / cell); gx <= Math.floor((d.x + d.R * 1.6) / cell); gx++) for (let gz = Math.floor((d.z - d.R * 1.6) / cell); gz <= Math.floor((d.z + d.R * 1.6) / cell); gz++) { const k = `${gx}/${gz}`; (grid.get(k) ?? grid.set(k, []).get(k)!).push(d); }
  field.heightAt = (x, z) => { const h = base(x, z), near = grid.get(`${Math.floor(x / cell)}/${Math.floor(z / cell)}`); if (!near) return h; let up = 0; for (const d of near) up = Math.max(up, duneAt(d, x, z)); return up > 0 ? h + up * smooth(6, 22, field.edgeDist(x, z)) : h; }; return field;
}
/** The loose sand of the dunes in one square of land, over the terrain, thinning out where they run flat. */
function duneSkin(list: Dune[], heightAt: Input['heightAt'], at: THREE.Vector3, n: number): THREE.BufferGeometry {
  const pos: number[] = [], uv: number[] = [], fade: number[] = [], idx: number[] = []; for (const d of list) { const base = pos.length / 3; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const a = (i / n - 0.5) * 3.1 * d.R - 0.12 * d.R, b = (j / n - 0.5) * 2.2 * d.R, x = d.x + a * WX - b * WZ, z = d.z + a * WZ + b * WX, h = duneAt(d, x, z); pos.push(x - at.x, heightAt(x, z) + 0.12 - at.y, z - at.z); uv.push(x / 11, z / 11); fade.push(smooth(0.05, 0.9, h)); }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = base + j * (n + 1) + i; if (fade[a] + fade[a + 1] + fade[a + n + 1] + fade[a + n + 2] < 0.01) continue; idx.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aFade', new THREE.Float32BufferAttribute(fade, 1)); g.setIndex(idx); g.computeVertexNormals();
  const N = g.attributes.normal as THREE.BufferAttribute; let up = 0; for (let i = 0; i < N.count; i++) up += N.getY(i); if (up < 0) { for (let i = 0; i < idx.length; i += 3) { const t = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = t; } g.setIndex(idx); g.computeVertexNormals(); } return g;
}
/** Sand torn off a crest: a thin sheet along it that streams away with the wind and frays. u along the crest, v downwind. */
export function plumeSkin(sand: THREE.Color) {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }), u = uv().x, v = uv().y; m.name = 'Sandfahne'; const seed = uniform(0).onObjectUpdate(({ object }: N) => object?.userData.seed ?? 0);
  const big = texture(macroTexture(), vec2(u.mul(1.7).add(seed), v.mul(0.22).sub(time.mul(0.16)))).r, thin = texture(macroTexture(), vec2(u.mul(6.5).add(seed), v.mul(0.55).sub(time.mul(0.52)))).g, gust = texture(macroTexture(), vec2(seed.add(time.mul(0.031)), u.mul(0.4))).r;
  const ends = smoothstep(0, 0.16, u).mul(smoothstep(0, 0.16, oneMinus(u))), body = smoothstep(0.44, 0.82, big.mul(0.52).add(thin.mul(0.42)).add(oneMinus(v).mul(0.16)));
  m.colorNode = vec4(vec3(sand.r, sand.g, sand.b).mul(HOT.dust).mul(1.06), clamp(body.mul(ends).mul(smoothstep(0, 0.05, v)).mul(smoothstep(0.2, 1, v).oneMinus()).mul(gust.mul(1.1).add(0.12)).mul(smoothstep(0.02, 0.3, abs(dot(normalView, positionViewDirection))).mul(0.6).add(0.4)), 0, 0.62)); return m;
}
function plume(d: Dune, y: (x: number, z: number) => number): THREE.BufferGeometry {
  const U = 26, V = 8, pos: number[] = [], uvs: number[] = [], idx: number[] = []; for (let i = 0; i <= U; i++) { const t = i / U, w = (t - 0.5) * 2 * 1.02, a = 0.98 - Math.cos(Math.asin(Math.max(-1, Math.min(1, w * 0.92 / 1.02)))) * 1.02, x0 = d.x + (a * WX - w * WZ) * d.R, z0 = d.z + (a * WZ + w * WX) * d.R, y0 = y(x0, z0); for (let j = 0; j <= V; j++) { const v = j / V, l = v * (9 + d.R * 0.24); pos.push(x0 + WX * l, y0 + 0.1 + Math.sin(v * 2.2) * (1.2 + d.H * 0.16), z0 + WZ * l); uvs.push(t, v); } }
  for (let i = 0; i < U; i++) for (let j = 0; j < V; j++) { const a = i * (V + 1) + j, b = a + V + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

// ---------------------------------------------------------------- places
const mill = (td: TrackData) => { const p = td.setPieces.find(q => q.type === 'rotor'); return p ? { p, s: td.main.samples[p.idx], side: p.lat > 0 ? -1 : 1 } : null; };
/** the houses round the towers: metres away from the road edge, along it, size, height */
const HOUSES: [number, number, number, number][] = [[17, 0, 7.4, 33], [31, 17, 5.6, 23], [35, -15, 5.2, 19]];
export function dunepassPlaces(td: TrackData): Place[] {
  if (td.def.id !== 'dunepass') return []; const S = td.main.samples, out: Place[] = dunesOf(td).map(d => ({ x: d.x, z: d.z, r: d.R * 0.95 })), m = mill(td), end = S[S.length - 1];
  for (const p of td.setPieces) if (p.type === 'boulder') { const s = S[p.idx]; for (const a of [-24, -8, 8, 24]) out.push({ ...beside(s, p.lat * (s.hw + 19), a), r: 13 }); }
  if (m) for (const [l, a, w] of HOUSES) out.push({ ...beside(m.s, m.side * (m.s.hw + l), a), r: w * 1.6 }); for (const sd of [-1, 1]) for (const a of [40, 66, 92]) out.push({ ...beside(end, sd * (end.hw + 30), a), r: 16 }); return out;
}

/** A tower that catches the wind: a shaft of clay with timber through it, open slots under the roof, scoops of cloth on their windward side. */
function windTower(w: number, h: number, ground: number, turn: number, seed: number, q: number): Piece {
  const k = new Works(q, dice(seed)), D = k.dice, head = h * 0.3, body = h - head; k.at(0, 0, 0, 0, turn, 0);
  for (let i = 0; i < 6; i++) { const y0 = ground - 1.5 + i * (body - ground + 1.5) / 6, y1 = (body - ground + 1.5) / 6, W = w * (1.12 - 0.035 * i); k.use(i % 3 === 1 ? CLAY : PLASTER); k.block(0, y0, 0, W, y1 + 0.04, W, 0.22); }
  k.use(WOOD); for (let r = 0; r < 4; r++) for (const [sx, sz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const e of [-0.28, 0.28]) { const y = body * (0.3 + r * 0.19) + D() * 0.3, W = w * 0.52; k.bar(v3(sx * (W - 0.6) + (sx ? 0 : e * w), y, sz * (W - 0.6) + (sz ? 0 : e * w)), v3(sx * (W + 0.9 + D() * 0.5) + (sx ? 0 : e * w), y + 0.05, sz * (W + 0.9 + D() * 0.5) + (sz ? 0 : e * w)), 0.13, 7); }
  // the head: corner posts, fins between them, a cross wall that parts the four winds
  k.use(CLAY); k.block(0, body - 0.1, 0, w * 1.04, 0.5, w * 1.04, 0.08); for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.block(sx * w * 0.42, body + 0.35, sz * w * 0.42, w * 0.16, head - 1, w * 0.16, 0.08); k.use(DARK); for (const t of [PI / 4, -PI / 4]) { k.at(0, body + head / 2, 0, 0, t, 0); k.box(w * 1.05, head - 1.2, 0.16, 0.02, 1); k.pop(); }
  k.use(PLASTER); for (const t of [0, PI / 2, PI, -PI / 2]) { k.at(0, 0, 0, 0, t, 0); for (let i = 0; i < 4; i++) k.block((i - 1.5) * w * 0.165, body + 0.35, w * 0.43, 0.24, head - 1.2, 0.62, 0.04); k.use(WOOD2); k.beam(v3(-w * 0.45, body + head * 0.46, w * 0.47), v3(w * 0.45, body + head * 0.46, w * 0.47), 0.2, 0.24); k.use(PLASTER); k.pop(); }
  k.use(CLAY); k.block(0, h - 0.9, 0, w * 1.14, 0.55, w * 1.14, 0.1); k.use(PLASTER); k.block(0, h - 0.4, 0, w * 0.9, 0.7, w * 0.9, 0.2); k.use(WOOD); k.bar(v3(0, h, 0), v3(0, h + 5.4, 0), 0.12, 7); k.flag(0, h, 0, 5.2, 1.3, 2.6, h > 25 ? RUST : TEAL, WOOD, 0.6);
  // scoops: two booms and a sheet that turns the wind into the slots
  for (const t of [0, PI]) { k.at(0, 0, 0, 0, t, 0); const y = body + head * 0.95, z = w * 0.5; k.use(WOOD2); for (const s of [-1, 1]) k.beam(v3(s * w * 0.4, y - 0.8, z - 0.4), v3(s * w * 0.56, y + 1.2, z + 3.6), 0.17, 0.17); k.sail([v3(-w * 0.56, y + 1.2, z + 3.6), v3(w * 0.56, y + 1.2, z + 3.6), v3(w * 0.42, body + head * 0.2, z + 0.5), v3(-w * 0.42, body + head * 0.2, z + 0.5)], 0.8, t ? OCHRE : CLOTH, 1, 10); k.pop(); }
  // door, steps, jars
  k.at(0, ground, w * 0.56); k.use(DARK); k.block(0, 0, 0, 2, 2.9, 0.5, 0.05); k.use(WOOD); k.beam(v3(-1.5, 3.05, 0.2), v3(1.5, 3.05, 0.2), 0.4, 0.4); k.lamp(1.7, 2.5, 0.3, 0.3, WARM, DARK, PI); k.use(JAR); for (let i = 0; i < 4; i++) { const r = 0.34 + D() * 0.3; k.up(-2.2 - i * 0.85, 0, 0.5 + D() * 0.5); k.turn([[0, r * 0.45], [r * 0.9, r], [r * 1.9, r * 0.7], [r * 2.3, r * 0.4], [r * 2.6, r * 0.5]], 14, 0.05); k.pop(); } k.pop(); k.pop(); return done(k);
}
/** low rooms with domed roofs, a wall round the yard, awnings, a dry basin that the towers cooled */
function yard(ground: (x: number, z: number) => number, side: number, seed: number, q: number): Piece {
  const k = new Works(q, dice(seed)), D = k.dice; const room = (x: number, z: number, w: number, l: number, h: number) => { const g = ground(x, z); k.use(PLASTER); k.block(x, g - 1.4, z, w, h + 1.4, l, 0.3); k.use(CLAY); k.up(x, g + h - 0.15, z); k.turn([[0, w * 0.46], [w * 0.16, w * 0.4], [w * 0.28, w * 0.24], [w * 0.33, 0.12]], 26, 0.06); k.pop(); k.use(DARK); k.block(x - side * (w / 2 - 0.1), g, z, 0.3, 2.3, 1.5, 0.04); for (const e of [-0.32, 0.32]) k.block(x - side * (w / 2 - 0.1), g + h * 0.55, z + e * l, 0.3, 0.7, 0.55, 0.03); k.use(WOOD); for (let i = -2; i <= 2; i++) k.bar(v3(x - side * (w / 2 - 0.3), g + h - 0.5, z + i * l * 0.18), v3(x - side * (w / 2 + 0.7), g + h - 0.5, z + i * l * 0.18), 0.1, 6); };
  room(0, 0, 7, 9, 4.4); room(8.4 * side, 8, 6, 7, 3.8); room(6.5 * side, -9, 6.4, 6.4, 4); k.use(CLAY); for (let i = 0; i < 9; i++) { const z = -19 + i * 4.6, x = -side * (6.8 + 0.8 * Math.sin(i)), g = ground(x, z); if (i === 4 || h2(i, seed) < 0.15) continue; k.block(x, g - 1, z, 0.7, 2.1 + 0.7 * h2(i, 3), 4.7, 0.16, 0.06 * (h2(i, 5) - 0.5)); }
  const gy = ground(-side * 3, 11); k.use(WOOD2); const c = [v3(-side * 5.6, gy + 3.4, 7), v3(-side * 5.6, gy + 3, 15), v3(side * 1.2, gy + 3.9, 15), v3(side * 1.2, gy + 4.2, 7)] as [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3]; for (const p of c) k.beam(v3(p.x, gy - 0.6, p.z), p, 0.18, 0.18); k.sail(c, 0.7, RUST, 1, 10); for (let i = 0; i < 5; i++) { k.crate(-side * (1 + D() * 3), gy, 8.5 + D() * 5, 0.8 + D() * 0.5, 0.6 + D() * 0.4, 0.8, k.pick([WOOD, OCHRE, TEAL]), D() * 3); } k.bulbs(c[0], c[3], 0.6, 7); return done(k);
}
/** a bowl of fire on a pillar of stone */
function beacon(ground: number, seed: number, q: number): Piece { const k = new Works(q, dice(seed)); for (let i = 0; i < 5; i++) { k.use(i % 2 ? CLAY : PLASTER); k.block(0, ground - 1 + i * 2.1, 0, 3.4 - i * 0.3, 2.14, 3.4 - i * 0.3, 0.16, i * 0.12); } const y = ground + 9.5; k.use(IRON); k.up(0, y, 0); k.turn([[0, 0.5], [0.3, 1.5], [1.2, 2], [1.2, 1.8], [0.5, 1.2]], 26, 0.05); k.pop(); k.use(FIRE); k.up(0, y + 0.7, 0); k.turn([[0, 1.5], [0.5, 1.2], [1.4, 0.5], [2.3, 0.08]], 12, 0.05); k.pop(); k.use(DARK); for (let i = 0; i < 6; i++) { k.at(Math.cos(i) * 0.9, y + 0.9, Math.sin(i) * 0.9, 1.2, i, 0); k.box(0.26, 0.26, 1.7, 0.04, 1); k.pop(); } return done(k); }

export class Dunepass extends CourseSet {
  private readonly plumes: THREE.Mesh[] = [];
  constructor(o: Input) {
    super(o, 'Dünenpass-Sprint'); const { td, edgeDist } = o, S = td.main.samples, q = this.q, cell = o.geometry >= 3 ? 0.085 : o.geometry >= 2 ? 0.12 : 0.18;
    const rock = (g: THREE.BufferGeometry, foot: number, to: THREE.Object3D, name: string) => { const seat = new Float32Array(g.attributes.position.count * 4); for (let i = 0; i < seat.length; i += 4) { seat[i] = foot; seat[i + 3] = 2.6; } g.setAttribute('aSeat', new THREE.BufferAttribute(seat, 4)); return this.solid(g, o.carved, to, name); };
    // 1. the skin of the dunes, sand off their crests
    if (o.loose) { const cells = new Map<string, Dune[]>(); for (const d of dunesOf(td)) { const k = `${Math.round(d.x / 420)}/${Math.round(d.z / 420)}`; (cells.get(k) ?? cells.set(k, []).get(k)!).push(d); } for (const list of cells.values()) { const at = v3(list[0].x, o.heightAt(list[0].x, list[0].z), list[0].z), g = new THREE.Group(); g.position.copy(at); this.group.add(g); this.solid(duneSkin(list, o.heightAt, at, o.geometry >= 3 ? 40 : o.geometry >= 2 ? 28 : 18), o.loose, g, 'Düne').castShadow = false; } }
    if (o.dust) { const skin = this.keep(plumeSkin(o.sand)); dunesOf(td).forEach((d, n) => { const g = this.keep(plume(d, o.heightAt)), m = new THREE.Mesh(g, skin); m.name = 'Sandfahne'; m.userData.seed = n * 0.37; m.renderOrder = 4; this.group.add(m); this.plumes.push(m); }); }
    // 2. walls that lean over the road where rock comes down
    td.setPieces.filter(p => p.type === 'boulder').forEach((p, n) => {
      const s = S[p.idx], U = 6.4, long = 9, lat = p.lat * (s.hw + 19.5), f = this.frame(s, lat), land = this.land(s), ys = [-26, 0, 26].map(z => land(-lat, z)), base = Math.max(-8, Math.min(2, ys[1])), root = Math.max(1.4, (base - Math.min(...ys)) / U + 1.6), side = p.lat; f.rotation.y += side > 0 ? -PI / 2 : PI / 2; f.position.y += base; // (its -z looks at the road)
      const g = rockGeometryOf(carve(leanWall(td.def.theme, p.idx + 3, long, 5.4, root), cell), 'Überhang'); g.scale(U, U, U); if (edgeDist(f.position.x, f.position.z) > 6) rock(g, f.position.y, f, 'Überhang');
      const list: Lump[] = [], g2 = this.frame(s), from = this.land(s); for (let c = 0; c < 130; c++) { const spread = h2(c, 61 + n) + h2(c, 63 + n) - 1, z = spread * 30, d = 1.2 + 17 * h2(c, 65 + n) ** 1.5, r = 0.3 + 1.7 * h2(c, 67 + n) ** 2.6, x = -side * (s.hw + d + r * 1.4); if (Math.abs(z) < 7 && d < 9) continue; list.push({ x, y: from(x, z) + r * 0.3, z, r }); } this.solid(heap(list, 3100 + n * 7, v3()), o.stone, g2, 'Bergsturz');
    });
    // 3. the village of the wind towers
    const m = mill(td); if (m) { const { s, side } = m, land = this.land(s); HOUSES.forEach(([l, a, w, h], n) => { const lat = side * (s.hw + l), c = beside(s, lat, a); if (edgeDist(c.x, c.z) < w * 0.8 + 3) return; this.put(windTower(w, h, Math.min(0.5, land(-lat, a)), side > 0 ? PI / 2 : -PI / 2, 610 + n, q), this.frame(s, lat, a), 'Windfänger'); }); const lat = side * (s.hw + 47), c = beside(s, lat, 2); if (edgeDist(c.x, c.z) > 22) this.put(yard((x, z) => land(x - lat, z + 2), -side, 640, q), this.frame(s, lat, 2), 'Hof'); }
    // 4. the ridge behind the finish
    const end = S[S.length - 1], land = this.land(end); for (const sd of [-1, 1]) {
      const U = 8, l = 8.5, lat = sd * (end.hw + 34), a = 70, base = Math.max(-10, Math.min(4, land(-lat, a))), p = beside(end, lat, a); if (edgeDist(p.x, p.z) < 12) continue; const f = this.frame(end, lat, a, base); f.rotation.y += sd > 0 ? PI + 0.42 : -0.42; const g = rockGeometryOf(carve(windWall(td.def.theme, 77 + sd * 5, l, 4.6, 2.6), cell), 'Grat'); g.scale(U, U, U); rock(g, f.position.y, f, 'Grat');
      const b = sd * (end.hw + 9), at = beside(end, b, 26); if (edgeDist(at.x, at.z) > 3) this.put(beacon(land(-b, 26), 660 + sd, q), this.frame(end, b, 26), 'Signalfeuer');
    }
  }
  update(t: number, eye?: THREE.Vector3, pods?: { pos: THREE.Vector3; dead: number }[]) { super.update(t, eye, pods); const on = HOT.columns.value > 0.02; for (const m of this.plumes) m.visible = on; }
}
