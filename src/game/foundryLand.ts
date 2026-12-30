// ===== The works that run by themselves (plan step 2N, both courses of the lava world) =====
// Few plants of our own drawing, but large ones: walls of ceramic heat shields that lean over the melt, cooling towers on stilts, casting pits under
// a crane bridge, slag heaps fed by a belt. A rail on pylons joins neighbours, a claw car carries glowing blocks along it, back and forth, for
// nobody. No window anywhere. What glows here is work, not decoration. Looks only, far from every road.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { dice, type BuildingSet } from './buildings';
import { stuff } from './buildings/kit';
import { ALARM, DARK, GAP, IRON, Works } from './buildings/parts';
import { done } from './buildings/pieces';
import { meltLight } from './lavaCrust';
import type { Ground, Plant } from './refineryLand';
import { macroTexture } from './textures';
import type { TrackData } from './trackBuilder';
import { uniform } from './render/shared';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { attribute, cameraProjectionMatrix, cameraViewMatrix, clamp, exp, float, max, mix, oneMinus, positionWorld, smoothstep, texture, time, uv, vec2, vec3, vec4 } = TSL;
type V = THREE.Vector3;
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI;

/** Ground a plant takes (m round its middle, times its size), how near its middle comes to the edge of a road, and how far two of them stay apart. */
export const WORKS_ROOM = 32, WORKS_OFF = 58, WORKS_APART = 215;
const KINDS = 4, MOST = 18;

/** Few places, the four kinds in turn: on fairly level land well off every road and out of the melt. */
export function foundrySites(td: TrackData, g: Ground, clear: (x: number, z: number, r: number) => boolean, seed: number): Plant[] {
  const r = dice(seed), S = td.main.samples, out: Plant[] = []; let turn = 0;
  for (let i = 46; i < S.length - 24 && out.length < MOST; i += 27) for (const side of r() < 0.5 ? [-1, 1] : [1, -1]) {
    if (out.length >= MOST) break; const s = S[i], far = r() < 0.3, size = far ? 1.7 + 0.5 * r() : 1.15 + 0.35 * r(), lat = side * (s.hw + WORKS_OFF + 6 + (far ? 130 + 190 * r() : 58 * r())), along = (r() - 0.5) * 60, x = s.x + s.rx * lat + s.tx * along, z = s.z + s.rz * lat + s.tz * along;
    if (g.edgeDist(x, z) < Math.max(WORKS_OFF, size * WORKS_ROOM + 14) || out.some(p => Math.hypot(p.x - x, p.z - z) < WORKS_APART)) continue;
    let lo = 1e9, hi = -1e9, dry = true; for (let k = 0; k < 9; k++) { const a = (k / 8) * PI * 2, d = k < 8 ? WORKS_ROOM * size * 0.7 : 0, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d, y = g.heightAt(X, Z); lo = Math.min(lo, y); hi = Math.max(hi, y); if (g.wet?.(X, Z)) dry = false; }
    if (!dry || hi - lo > 13 * size || !clear(x, z, WORKS_ROOM * size)) continue;
    out.push({ x, y: lo * 0.35 + hi * 0.65, z, yaw: Math.atan2(s.x - x, s.z - z) + (r() - 0.5) * 0.7, kind: turn++ % KINDS, size, side, at: i });
  } return out;
}

// ---------------------------------------------------------------- the plants, +z towards the road
const FIRED = stuff(0x928b82, 0.7, 0), FADED = stuff(0x7d766e, 0.74, 0), SCORCH = stuff(0x57514b, 0.8, 0), GLAZE = stuff(0x2f2d2d, 0.32, 0), SLAG = stuff(0x2b2928, 0.94, 2), STONE = stuff(0x413e3b, 0.92, 2), PLATE = stuff(0x5c5650, 0.6, 1);
const plinth = (k: Works, w: number, d: number) => { k.use(STONE); k.block(0, -14, 0, w, 14.5, d, 0.14); };

/** Three walls of tiles, each leaning over the melt like a wave, iron ribs and struts behind them. Some tiles are gone. */
function shields(q: number, seed: number) {
  const k = new Works(q, dice(seed)), D = k.dice; plinth(k, 54, 24);
  for (let n = 0; n < 3; n++) {
    const cx = (n - 1) * 17.8, H = 24 + (n === 1 ? 8 : 0) + D() * 3, zo = n === 1 ? -1.6 : 1.2, W = 16.4, nc = k.fine ? 9 : 7, nr = k.fine ? 14 : 10, at = (t: number) => v3(0, 0.4 + H * (t - 0.09 * t ** 3), zo - 5 + 8.6 * t ** 2.4);
    for (let j = 0; j < nr; j++) { const a = at(j / nr), b = at((j + 1) / nr), mid = a.clone().add(b).multiplyScalar(0.5), len = a.distanceTo(b), lean = Math.atan2(b.z - a.z, b.y - a.y); for (let i = 0; i < nc; i++) { if (D() < 0.035) continue; const low = 1 - j / nr, c = D(); k.use(c < 0.5 * low * low + 0.05 ? SCORCH : c < 0.5 ? FADED : c < 0.975 ? FIRED : GLAZE); /* sooty at the foot, where the heat is */ k.at(cx + (i - (nc - 1) / 2) * (W / nc), mid.y, mid.z, lean + (D() - 0.5) * 0.02, 0, 0); k.plate(W / nc - 0.14, len - 0.12, 0.34 + D() * 0.14, 0.05); k.pop(); } }
    k.use(IRON); for (const e of [-0.42, -0.14, 0.14, 0.42]) { k.tube(Array.from({ length: 12 }, (_, i) => at(i / 11).add(v3(cx + e * W, 0, -0.75))), 0.34, k.fine ? 9 : 6, { cap: true }); const top = at(0.74).add(v3(cx + e * W, 0, -0.9)); k.beam(top, v3(top.x, 0.2, zo - 11), 0.5, 0.7); k.beam(at(0.4).add(v3(cx + e * W, 0, -0.9)), v3(top.x, 0.2, zo - 9.4), 0.36, 0.5); }
    k.use(DARK); for (const t of [0.2, 0.45, 0.7, 0.93]) { const p = at(t); k.beam(v3(cx - W / 2, p.y, p.z - 0.7), v3(cx + W / 2, p.y, p.z - 0.7), 0.3, 0.42); }
    if (n < 2) { k.use(SCORCH); k.block(cx + 8.9, 0.3, zo - 2, 1.5, H * 0.5, 4.6, 0.12); k.lamp(cx + 8.9, H * 0.5 + 0.9, zo + 0.3, 0.4, ALARM, DARK); }
  }
  k.line([v3(-26, 2.1, -8.6), v3(26, 2.1, -8.6)], 0.8, PLATE, 1, 5); k.line([v3(-26, 4, -9.4), v3(26, 4, -9.4)], 0.42, SCORCH, 1, 6); return done(k);
}
/** Two cooling towers of different size on slanted stilts, tiled in courses, joined by one thick main. */
function towers(q: number, seed: number) {
  const k = new Works(q, dice(seed)); plinth(k, 50, 27);
  ([[-11.5, 0, 9.8, 41], [12, -2.5, 7.3, 28]] as [number, number, number, number][]).forEach(([x, z, R, H]) => {
    const waist = (t: number) => R * (0.63 + 0.4 * (1 - t * 1.32) ** 2), ring = (n: number, e: number): [number, number][] => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [6.4 + (H - 6.4) * t, waist(t) + e]; }), seg = k.fine ? 52 : 28;
    k.use(FIRED); k.up(x, 0, z); k.turn([[6.4, waist(0) - 0.7], ...ring(k.fine ? 18 : 9, 0), [H, waist(1) - 0.6], [H - 5, waist(0.9) - 0.7]], seg, 0.05);
    for (let c = 0; c < 7; c++) { const t0 = (c + 0.08) / 7, t1 = (c + 0.92) / 7; k.use([SCORCH, FADED, FIRED, FADED, FIRED, FADED, SCORCH][c]); k.turn([[6.4 + (H - 6.4) * t0, waist(t0)], [6.4 + (H - 6.4) * t0, waist(t0) + 0.22], [6.4 + (H - 6.4) * (t0 + t1) / 2, waist((t0 + t1) / 2) + 0.22], [6.4 + (H - 6.4) * t1, waist(t1) + 0.22], [6.4 + (H - 6.4) * t1, waist(t1)]], seg, 0.04); }
    k.use(STONE); k.turn([[0.2, R * 1.36], [2, R * 1.33], [2, R * 1.24], [0.2, R * 1.22]], seg, 0.05); k.pop();
    const n = 14; k.use(IRON); for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const a = (i / n) * PI * 2, b = a + (s * PI) / n; k.bar(v3(x + Math.cos(a) * R * 1.13, 0.4, z + Math.sin(a) * R * 1.13), v3(x + Math.cos(b) * waist(0) * 0.97, 6.7, z + Math.sin(b) * waist(0) * 0.97), 0.32, k.fine ? 9 : 6); }
    if (k.fine) { k.use(DARK); for (let i = 0; i < 26; i++) { const a = (i / 26) * PI * 2; k.tube(Array.from({ length: 9 }, (_, j) => { const t = j / 8, r = waist(t) + 0.3; return v3(x + Math.cos(a) * r, 6.4 + (H - 6.4) * t, z + Math.sin(a) * r); }), 0.1, 5, { cap: false }); } }
    for (let i = 0; i < 3; i++) { const a = 0.6 + (i / 3) * PI * 2; k.lamp(x + Math.cos(a) * (waist(1) + 0.4), H - 0.7, z + Math.sin(a) * (waist(1) + 0.4), 0.42, ALARM, DARK, PI / 2 - a); }
  }); k.line([v3(-1.6, 3.4, 7), v3(4.6, 3.4, 7), v3(4.6, 3.4, 12), v3(20, 3.4, 12)], 1.15, PLATE, 3, 4); k.use(SCORCH); k.block(-22, 0.4, 9, 6, 5, 6, 0.2); k.use(GAP); k.block(-22, 2, 12.05, 3.6, 1.6, 0.12, 0.03); return done(k);
}
const PIT = { r: 11.4, rim: 3.3, deck: 23, reach: 17.5 };
/** A round pit of melt with a tiled rim under a crane bridge. The melt, the claw and its block are meshes of their own. */
function pit(q: number, seed: number) {
  const k = new Works(q, dice(seed)), D = k.dice; plinth(k, 50, 31); const seg = k.fine ? 56 : 30, { r, rim, deck, reach } = PIT;
  k.use(STONE); k.up(0, 0, 0); k.turn([[0.3, r + 3.4], [rim - 0.6, r + 2.1], [rim - 0.6, r + 0.2], [0.8, r - 0.1]], seg, 0.08); k.pop();
  const n = k.fine ? 30 : 16; for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2; if (D() < 0.04) continue; k.use(D() < 0.45 ? FADED : D() < 0.75 ? SCORCH : GLAZE); k.at(Math.cos(a) * (r + 1.2), rim - 0.35, Math.sin(a) * (r + 1.2), 0, -a, 0.1 + (D() - 0.5) * 0.05); k.box(2.7, 0.62, ((r + 1.2) * 2 * PI) / n - 0.16, 0.07, 1); k.pop(); }
  for (const s of [-1, 1]) { for (const e of [-1, 1]) { k.truss(v3(s * (reach + 4.5), 0.3, e * 7), v3(s * (reach + 2.6), deck - 1.4, e * 2), 1.5, 1.5, 0.13, 9, PLATE, IRON); } k.use(IRON); k.beam(v3(s * (reach + 3.4), 11, -4.5), v3(s * (reach + 3.4), 11, 4.5), 0.7, 0.9); k.use(SCORCH); k.block(s * (reach + 4.6), 0.4, 0, 3, 3.4, 17, 0.12); k.lamp(s * (reach + 2.8), deck + 1.9, 0, 0.5, ALARM, DARK, 0); }
  for (const e of [-2.2, 2.2]) k.truss(v3(-reach - 5, deck, e), v3(reach + 5, deck, e), 2.4, 1.2, 0.15, 16, PLATE, IRON); k.use(DARK); for (let i = -4; i <= 4; i++) k.beam(v3(i * 4.6, deck - 1.3, -2.8), v3(i * 4.6, deck - 1.3, 2.8), 0.34, 0.4);
  k.line([v3(-14.5, 1.2, 12.5), v3(14.5, 1.2, 12.5)], 0.55, PLATE, 1, 4); return done(k);
}
const HEAP = 10, BELT: [V, V] = [v3(-23, 3.4, 6), v3(HEAP - 4.5, 17.6, 0)];
/** A heap of slag and the belt that has fed it for decades. The blocks on the belt are a mesh of their own. */
function heap(q: number, seed: number) {
  const k = new Works(q, dice(seed)), D = k.dice, [a, b] = BELT, seg = k.fine ? 44 : 24; plinth(k, 46, 34);
  k.use(SLAG); k.up(HEAP, 0, 0); k.turn([[-1, 20], [2, 17.4], [5.2, 12.6], [9, 7.6], [12.6, 2.8], [13.8, 0.02]], seg, 0.4); k.pop();
  for (let i = 0; i < (k.fine ? 120 : 46); i++) { const t = D() ** 0.7, an = D() * PI * 2, rr = 19.5 * t, y = 13.8 * (1 - t) ** 1.08, s = 0.8 + 1.7 * D(); k.use(D() < 0.75 ? SLAG : STONE); k.at(HEAP + Math.cos(an) * rr, y + s * 0.1, Math.sin(an) * rr, D() * 3, D() * 3, D() * 3); k.box(s * 1.5, s, s * 1.2, s * 0.24, 1); k.pop(); }
  k.truss(a, b, 1.8, 3, 0.16, 15, PLATE, IRON); const d = b.clone().sub(a), l = d.length(); k.aim(a.clone().add(b).multiplyScalar(0.5).add(v3(0, 1.15, 0)), d); k.use(GAP); k.box(2.3, 0.16, l + 1, 0.03, 1); k.pop();
  k.use(IRON); for (const t of [0.24, 0.52, 0.8]) { const p = a.clone().lerp(b, t); for (const e of [-1.5, 1.5]) k.beam(v3(p.x, p.y - 0.8, p.z + e), v3(p.x + (t - 0.5) * 2, -3, p.z + e * 1.9), 0.42, 0.5); }
  k.use(FIRED); k.at(b.x + 0.6, b.y + 1.9, b.z, 0, 0.2, 0.42); k.box(4.4, 2.5, 4.4, 0.24, 2); k.pop(); k.use(SCORCH); k.block(a.x - 2, -6, a.z + 0.4, 8, 10.6, 8, 0.24); k.use(FIRED); k.block(a.x - 2, 4.6, a.z + 0.4, 6, 4, 6.4, 0.3); k.lamp(a.x - 2, 9.4, a.z + 0.4, 0.5, ALARM, DARK); return done(k);
}

// ---------------------------------------------------------------- the rail between two plants
/** Points of a rail from one plant to its neighbour (m, world): high enough over the land, never steeper than one in seven. */
export function railWay(a: Plant, b: Plant, heightAt: Ground['heightAt']): V[] {
  const L = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(4, Math.round(L / 11)), p: V[] = Array.from({ length: n + 1 }, (_, i) => { const x = a.x + ((b.x - a.x) * i) / n, z = a.z + ((b.z - a.z) * i) / n; return v3(x, Math.max(heightAt(x, z), i ? -1e9 : a.y) + 10.5, z); }), step = L / n / 7;
  for (let i = 1; i <= n; i++) p[i].y = Math.max(p[i].y, p[i - 1].y - step); for (let i = n - 1; i >= 0; i--) p[i].y = Math.max(p[i].y, p[i + 1].y - step); return p;
}
/** Where the claw car stands after `t` seconds: along the rail, a rest at each end, back again. `s` = 0 … 1 along it, `way` = its heading, `loaded` going out. */
export function carAt(t: number, length: number, seed: number): { s: number; way: 1 | -1; loaded: boolean } {
  const run = length / 13, rest = 5, turn = 2 * (run + rest), u = (((t / turn + seed) % 1) + 1) % 1 * turn, ease = (x: number) => { const c = Math.min(1, Math.max(0, x)); return c * c * (3 - 2 * c); };
  return u < run + rest ? { s: ease(u / run), way: 1, loaded: true } : { s: 1 - ease((u - run - rest) / run), way: -1, loaded: false };
}
function railRun(way: V[], home: V, heightAt: Ground['heightAt'], q: number, seed: number) {
  const k = new Works(q, dice(seed)), p = way.map(o => o.clone().sub(home)); k.use(PLATE); for (let i = 1; i < p.length; i++) k.beam(p[i - 1], p[i], 0.9, 1.5); k.use(DARK); for (let i = 1; i < p.length; i++) k.beam(p[i - 1].clone().add(v3(0, 0.95, 0)), p[i].clone().add(v3(0, 0.95, 0)), 1.5, 0.22);
  for (let i = 1; i < p.length - 1; i += 2) { const w = way[i], foot = heightAt(w.x, w.z) - home.y, dx = p[i + 1].x - p[i - 1].x, dz = p[i + 1].z - p[i - 1].z, yaw = Math.atan2(dx, dz), h = p[i].y - foot; k.use(STONE); k.block(p[i].x, foot - 3, p[i].z, 3, 4, 3, 0.16, yaw); k.use(FIRED); k.block(p[i].x, foot + 1, p[i].z, 1.7, Math.max(0.5, h - 2.4), 1.3, 0.12, yaw); k.use(IRON); k.block(p[i].x, p[i].y - 1.5, p[i].z, 2.6, 0.8, 1.7, 0.08, yaw); }
  return done(k);
}
/** The claw car: a carriage that rides on the rail, a mast through it and four fingers below. +z = the way it goes, 0 = the top of the rail. */
function claw(q: number, seed: number) {
  const k = new Works(q, dice(seed)); k.use(SCORCH); k.block(0, 0.25, 0, 2.7, 1.5, 5.2, 0.18); k.use(FIRED); k.block(0, 1.7, -0.5, 2.1, 1, 3.4, 0.16); k.use(IRON); for (const s of [-1, 1]) { k.block(s * 1.25, -2.5, 0, 0.3, 3, 2.6, 0.05); for (const e of [-1.7, 1.7]) { k.at(s * 0.9, 0.2, e, 0, 0, PI / 2); k.turn([[-0.16, 0.05], [-0.16, 0.5], [0.16, 0.5], [0.16, 0.05]], 18, 0.03); k.pop(); } }
  k.use(PLATE); k.block(0, -3.1, 0, 3.2, 0.7, 2.8, 0.1); k.use(DARK); for (const s of [-1, 1]) for (const e of [-1, 1]) k.tube([v3(s * 1.1, -3, e * 0.9), v3(s * 1.75, -4.1, e * 1.25), v3(s * 1.6, -5.4, e * 1.15), v3(s * 1.15, -5.9, e * 0.85)], 0.17, 7, { cap: true }); k.lamp(0, 2.9, 1.4, 0.34, ALARM, DARK); return done(k);
}

// ---------------------------------------------------------------- what glows
const NIGHT = uniform(0);
/** Melt in a pit: dark skin that is torn all the time, hottest where the claw has just been. uv = the disc. */
export function pitSkin(): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial(), p = positionWorld.xz, mac = macroTexture(), a = texture(mac, p.mul(1 / 17).add(vec2(time.mul(0.013), 0))), b = texture(mac, p.mul(1 / 6.1).sub(vec2(0, time.mul(0.021)))), rim = uv().sub(0.5).length().mul(2); m.name = 'Schmelzgrube';
  const seam = smoothstep(0.5, 0.86, a.b.mul(0.62).add(b.b.mul(0.42))), open = smoothstep(0.52, 0.72, a.r.mul(0.6).add(b.g.mul(0.42))); m.colorNode = vec4(meltLight(clamp(max(seam.mul(0.9), open.mul(b.r.mul(0.5).add(0.42))).add(0.1).sub(smoothstep(0.8, 1, rim).mul(0.35)), 0, 1)).mul(1.5), 1); return m;
}
/** A block fresh from the pit: bright, darker towards its edges where it has begun to cool. `cool` = 0 fresh … 1 at the end of the belt. */
export function billetSkin(): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial(), e = uv().sub(0.5).abs().mul(2), edge = max(e.x, e.y), n = texture(macroTexture(), uv().mul(0.21).add(positionWorld.xz.mul(0.013))).b; m.name = 'Gluhblock';
  m.colorNode = vec4(meltLight(clamp(float(0.95).sub(smoothstep(0.55, 1, edge).mul(0.36)).sub(n.mul(0.3)), 0, 1)).mul(1.7), 1); return m;
}
/** The light over a pit in the smoke: a soft disc that faces the eye. */
export function pitGlow(): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), u = uv().sub(0.5).mul(2), beat = texture(macroTexture(), vec2(attribute('aSeed', 'float').add(time.mul(0.06)), 0.4)).g.mul(0.4).add(0.8); m.name = 'Grubenschein';
  m.vertexNode = cameraProjectionMatrix.mul(cameraViewMatrix.mul(vec4(attribute('aHome', 'vec3'), 1)).add(vec4(u.mul(attribute('aWide', 'float')), 0, 0)));
  m.colorNode = vec4(vec3(1, 0.34, 0.06).mul(exp(u.length().mul(-3.2)).sub(0.041).max(0)).mul(beat).mul(mix(float(0.09), float(0.5), NIGHT)).mul(oneMinus(smoothstep(0.7, 1, u.length()))), 1); return m;
}

interface Pit { p: Plant; seed: number } interface Run { way: V[]; length: number; seed: number }
export class FoundryLand {
  readonly group = new THREE.Group(); readonly runs: Run[] = []; readonly pits: Pit[] = []; readonly heaps: Plant[] = []; private readonly gone: { dispose(): void }[] = [];
  private readonly cars: THREE.InstancedMesh | null = null; private readonly hooks: THREE.InstancedMesh | null = null; private readonly loads: THREE.InstancedMesh | null = null; private readonly m = new THREE.Matrix4(); private readonly q = new THREE.Quaternion(); private readonly one = v3(1, 1, 1);
  constructor(readonly plants: Plant[], g: Ground, skins: BuildingSet, q: number, seed: number) {
    this.group.name = 'Automatenwerke'; const keep = <T extends { dispose(): void }>(d: T): T => { this.gone.push(d); return d; }, Y = v3(0, 1, 0);
    const many = (geo: THREE.BufferGeometry, mat: THREE.Material, n: number, name: string, casts = true) => { const im = new THREE.InstancedMesh(keep(geo), mat, n); im.name = name; im.castShadow = im.receiveShadow = casts; im.frustumCulled = false; keep(im); this.group.add(im); return im; };
    [shields, towers, pit, heap].forEach((make, kind) => {
      const mine = plants.filter(p => p.kind === kind); if (!mine.length) return; const piece = make(q, seed + kind); piece.cloth?.dispose(); const im = many(piece.solid, skins.solid, mine.length, 'Automatenwerk');
      mine.forEach((p, i) => im.setMatrixAt(i, this.m.compose(v3(p.x, p.y, p.z), this.q.setFromAxisAngle(Y, p.yaw), v3(p.size, p.size, p.size)))); im.frustumCulled = true; im.computeBoundingSphere();
    });
    this.pits = plants.filter(p => p.kind === 2).map((p, i) => ({ p, seed: (i * 0.377 + 0.11) % 1 })); this.heaps = plants.filter(p => p.kind === 3);
    for (let i = 0; i < plants.length; i++) {
      const a = plants[i], b = plants.slice(i + 1).filter(p => p.side === a.side && Math.hypot(p.x - a.x, p.z - a.z) < 640).sort((p, o) => Math.hypot(p.x - a.x, p.z - a.z) - Math.hypot(o.x - a.x, o.z - a.z))[0]; if (!b) continue; const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 9); let free = true;
      for (let k = 0; k <= n && free; k++) if (g.edgeDist(a.x + ((b.x - a.x) * k) / n, a.z + ((b.z - a.z) * k) / n) < 22) free = false; if (!free) continue;
      const way = railWay(a, b, g.heightAt), home = way[Math.floor(way.length / 2)].clone(), p = railRun(way, home, g.heightAt, q, seed + 60 + i), m = new THREE.Mesh(keep(p.solid), skins.solid); p.cloth?.dispose(); m.name = 'Greiferbahn'; m.position.copy(home); m.castShadow = m.receiveShadow = true; this.group.add(m);
      let length = 0; for (let k = 1; k < way.length; k++) length += way[k].distanceTo(way[k - 1]); this.runs.push({ way, length, seed: (this.runs.length * 0.618 + 0.2) % 1 });
    }
    const hung = this.runs.length + this.pits.length; if (hung) { const c = claw(q, seed + 9); c.cloth?.dispose(); this.cars = many(c.solid, skins.solid, hung, 'Greifer'); }
    const ropes = this.pits.length; if (ropes) { const box = new THREE.BoxGeometry(0.16, 1, 0.16); box.translate(0, 0.5, 0); const set = skins.solid; this.hooks = many(paint(box, IRON), set, ropes * 2, 'Greiferseil', false); }
    const blocks = hung + this.heaps.length * BELT_LOAD; if (blocks) this.loads = many(new THREE.BoxGeometry(2.1, 1.5, 1.7), keep(billetSkin()), blocks, 'Gluhblock', false);
    if (this.pits.length) {
      const disc = new THREE.CircleGeometry(PIT.r + 0.2, 40); disc.rotateX(-PI / 2); const im = many(disc, keep(pitSkin()), this.pits.length, 'Schmelzgrube', false); this.pits.forEach(({ p }, i) => im.setMatrixAt(i, this.m.compose(v3(p.x, p.y + 1.5 * p.size, p.z), this.q.setFromAxisAngle(Y, p.yaw), v3(p.size, p.size, p.size))));
      this.shine(this.pits.map(({ p, seed: e }) => ({ x: p.x, y: p.y + 6 * p.size, z: p.z, r: 46 * p.size, seed: e })));
    } this.update(0, 0);
  }
  /** Light in the smoke round places where melt lies open (m, world; `r` = how far it reaches). */
  shine(list: { x: number; y: number; z: number; r: number; seed: number }[]) {
    if (!list.length) return; const n = list.length * 4, home = new Float32Array(n * 3), wide = new Float32Array(n), sd = new Float32Array(n), uvs = new Float32Array(n * 2), idx: number[] = []; list.forEach((o, i) => { for (let c = 0; c < 4; c++) { const e = i * 4 + c; home.set([o.x, o.y, o.z], e * 3); wide[e] = o.r; sd[e] = o.seed; uvs.set([c & 1, c >> 1], e * 2); } idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2); });
    const h = new THREE.BufferGeometry(); for (const [name, data, w] of [['position', home.slice(), 3], ['aHome', home, 3], ['aWide', wide, 1], ['aSeed', sd, 1], ['uv', uvs, 2]] as const) h.setAttribute(name, new THREE.BufferAttribute(data, w)); h.setIndex(idx); const mat = pitGlow(), o = new THREE.Mesh(h, mat); this.gone.push(h, mat); o.name = 'Grubenschein'; o.frustumCulled = false; o.renderOrder = 5; this.group.add(o);
  }
  /** `t` = seconds of the world, `dark` = 0 day … 1 night. Every machine follows from the time alone, so that a replay and a second player see the same. */
  update(t: number, dark: number) {
    NIGHT.value = dark; const { m, q, one } = this, Y = v3(0, 1, 0), p = v3(), s = v3(), away = m.clone().makeScale(0, 0, 0); let n = 0;
    this.runs.forEach((r, i) => {
      const c = carAt(t, r.length, r.seed), f = c.s * (r.way.length - 1), k = Math.min(r.way.length - 2, Math.floor(f)), a = r.way[k], b = r.way[k + 1]; p.lerpVectors(a, b, f - k); p.y += 1.06; q.setFromAxisAngle(Y, Math.atan2(b.x - a.x, b.z - a.z)); this.cars!.setMatrixAt(i, m.compose(p, q, one));
      if (c.loaded) { p.y -= 5.1; this.loads!.setMatrixAt(n, m.compose(p, q, one)); } else this.loads!.setMatrixAt(n, away); n++;
    });
    this.pits.forEach(({ p: o, seed }, i) => {
      const h = hoist(t, seed), Z = o.size, x = h.x * PIT.reach * 0.86, top = PIT.deck - 1.7, y = top - h.down * (top - PIT.rim - 3.6), c = Math.cos(o.yaw), e = Math.sin(o.yaw), at = (dx: number, dy: number) => p.set(o.x + c * dx * Z, o.y + dy * Z, o.z - e * dx * Z); q.setFromAxisAngle(Y, o.yaw + PI / 2);
      this.cars!.setMatrixAt(this.runs.length + i, m.compose(at(x, y), q, s.setScalar(Z))); for (const w of [0, 1]) this.hooks!.setMatrixAt(i * 2 + w, m.compose(at(x + (w - 0.5) * 1.6, y + 2.6), q, s.set(Z, Math.max(0.05, (top + 0.6 - y - 2.6) * Z), Z)));
      this.loads!.setMatrixAt(n, h.loaded ? m.compose(at(x, y - 5.3), q, s.setScalar(Z)) : away); n++;
    });
    const [a, b] = BELT, yaw = Math.atan2(b.x - a.x, b.z - a.z), up = -Math.atan2(b.y - a.y, Math.hypot(b.x - a.x, b.z - a.z)), lie = new THREE.Quaternion().setFromEuler(new THREE.Euler(up, yaw, 0, 'YXZ')), turn = new THREE.Quaternion();
    for (const o of this.heaps) for (let k = 0; k < BELT_LOAD; k++) { const f = (((k + t * 0.16) / BELT_LOAD) % 1 + 1) % 1; p.lerpVectors(a, b, f); p.y += 2; p.multiplyScalar(o.size).applyQuaternion(turn.setFromAxisAngle(Y, o.yaw)); p.x += o.x; p.y += o.y; p.z += o.z; q.copy(turn).multiply(lie); this.loads!.setMatrixAt(n++, m.compose(p, q, s.setScalar(o.size * 0.92))); }
    for (const im of [this.cars, this.hooks, this.loads]) if (im) im.instanceMatrix.needsUpdate = true;
  }
  dispose() { for (const d of this.gone) d.dispose(); this.group.removeFromParent(); }
}
/** Blocks on one belt at a time. */
const BELT_LOAD = 9;
/** The crane over a pit, one round in 22 s: down into the melt, up with a block, across, down on the far side, back empty. `x` −1 … 1, `down` 0 … 1. */
export function hoist(t: number, seed: number): { x: number; down: number; loaded: boolean } {
  const u = (((t / 22 + seed) % 1) + 1) % 1, r = (a: number, b: number) => { const c = Math.min(1, Math.max(0, (u - a) / (b - a))); return c * c * (3 - 2 * c); };
  return { x: r(0.34, 0.54) - r(0.76, 0.94), down: r(0, 0.14) - r(0.18, 0.32) + 0.72 * (r(0.55, 0.66) - r(0.68, 0.76)), loaded: u > 0.16 && u < 0.67 };
}
/** a plain box in one tint of the kit, for the building skin */
function paint(g: THREE.BufferGeometry, mat: ReturnType<typeof stuff>): THREE.BufferGeometry { const k = new Works(0.3, dice(1)); k.use(mat); k.at(0, 0.5, 0); k.box(0.16, 1, 0.16, 0.02, 1); k.pop(); g.dispose(); return done(k).solid; }
