// ===== Lamps of the forest: fungi that glow at night (plan step 2O, Baroonda) =====
// Clusters of caps along both edges of the road, denser where it is damp. By day they are pale mushrooms in the grass, at night they show where the
// road ends: that is what one steers by under the trees. Two kinds, one blue green, one violet, each patch of the forest has its own. Looks only.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { dice } from './buildings';
import type { Land } from './forestRuins';
import { DAYLIGHT } from './render/glacier';
import { macroTexture } from './textures';
import { overStream } from './riverRun';
import type { TrackData } from './trackBuilder';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { attribute, clamp, float, instancedBufferAttribute, max, mix, oneMinus, positionLocal, positionWorld, pow, sin, smoothstep, texture, time, uv, varying, vec2, vec3, vec4 } = TSL;

export interface Cap { x: number; y: number; z: number; size: number; yaw: number; /** 0 blue green … 1 violet */ kind: number; beat: number; /** where its light falls on the edge of the road, and which way that lies */ on: [number, number, number]; up: [number, number, number] }
/** The top of a stone in the row along the road (world.ts, `addBorderRocks`): there the clusters sit, on damp stone and in sight. */
export interface Perch { path: number; at: number; side: number; x: number; y: number; z: number; r: number }
/** Metres between two clusters on one side, how far from the edge of the road they stand where no stones are, and their light (linear). */
export const CAP_EVERY = 15, CAP_OUT: [number, number] = [0.9, 3.4], CAP_LIGHT: [number, number, number][] = [[0.07, 0.95, 0.62], [0.62, 0.2, 1]];
/** a cluster is hidden or hangs in the air when its foot is further below or above the edge of the road than this (m) */
export const CAP_LOW = 0.7, CAP_HIGH = 4.2;
export function capsOf(td: TrackData, g: Land, seed: number, density = 1, perches: Perch[] = []): Cap[] {
  const wet = overStream(td), r = dice(seed), out: Cap[] = [], every = CAP_EVERY / density, cells = new Map<string, Perch[]>(), key = (path: number, side: number, m: number) => `${path}/${side}/${Math.floor(m / every)}`;
  for (const p of perches) { const k = key(p.path, p.side, p.at * 2), l = cells.get(k); if (l) l.push(p); else cells.set(k, [p]); }
  for (const path of td.paths) { const S = path.samples; for (let c = 0; c * every < (S.length - 7) * 2; c++) for (const side of [-1, 1]) {
    const m = (c + r()) * every, i = Math.max(6, Math.min(S.length - 7, Math.round(m / 2))), stones = cells.get(key(path.id, side, m)), stone = stones?.[Math.floor(r() * stones.length)], pick = r(), big = r(), out0 = r(), yaw = r() * 6.283, beat = r(), s = S[stone ? Math.min(S.length - 1, Math.round(stone.at)) : i], kind = Math.sin(i * 0.013 + side + path.id * 2) > 0.45 ? 1 : 0;
    if (s.bridge || s.lake || s.gap || s.roof > 0 || pick < 0.16) continue; const lat = side * (s.hw + CAP_OUT[0] + (CAP_OUT[1] - CAP_OUT[0]) * out0 ** 1.6), edge = s.y + s.ramp - side * s.hw * s.bank;
    // on the stone a little towards the road, its foot sunk into the round of it
    const x = stone ? stone.x - s.rx * side * stone.r * 0.24 : s.x + s.rx * lat, z = stone ? stone.z - s.rz * side * stone.r * 0.24 : s.z + s.rz * lat, y = stone ? stone.y - 0.16 - stone.r * 0.09 : g.heightAt(x, z);
    if (y - edge < -CAP_LOW || y - edge > CAP_HIGH || wet(x, z, 1) || (!stone && (g.wet?.(x, z) || g.edgeDist(x, z) < CAP_OUT[0] * 0.7))) continue;
    const l = side * (s.hw - 1.1), n = Math.hypot(1, s.bank); out.push({ x, y, z, size: 0.72 + 0.86 * big * big, yaw, kind, beat, on: [s.x + s.rx * l, s.y + s.ramp - l * s.bank, s.z + s.rz * l], up: [(s.rx * s.bank) / n, 1 / n, (s.rz * s.bank) / n] });
  } } return out;
}
/** Seven caps of different age on thin, bent stems. `aCap` 0 on the stem … 1 under the edge of a cap. */
export function capGeometry(fine: boolean): THREE.BufferGeometry {
  const r = dice(4411), parts: THREE.BufferGeometry[] = [], n = fine ? 14 : 8; for (let i = 0; i < 7; i++) {
    const h = i ? 0.35 + 0.75 * r() : 1.35, R = h * (0.36 + 0.16 * r()), a = r() * 6.283, d = i ? 0.25 + 0.62 * r() : 0, lean = i ? 0.1 + 0.22 * r() : 0.05, m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(Math.sin(a) * lean, 0, -Math.cos(a) * lean)).setPosition(Math.cos(a) * d, -0.1, Math.sin(a) * d);
    const line = [[0.05 * h, 0], [0.036 * h, h * 0.5], [0.05 * h, h * 0.93], [R * 0.55, h * 0.9], [R, h * 0.84], [R * 0.98, h * 0.9], [R * 0.74, h * 1.05], [R * 0.36, h * 1.14], [0.001, h * 1.17]].map(([x, y]) => new THREE.Vector2(x, y)), g = new THREE.LatheGeometry(line, n), v = g.attributes.uv, cap = new Float32Array(v.count); for (let j = 0; j < v.count; j++) { const t = v.getY(j) * 8; cap[j] = t < 2.5 ? 0.12 : t < 4.5 ? 1 : t < 5.5 ? 0.8 : 0.42; } g.setAttribute('aCap', new THREE.BufferAttribute(cap, 1)); g.applyMatrix4(m); parts.push(g);
  } const all = mergeGeometries(parts)!; parts.forEach(p => p.dispose()); return all;
}
const NIGHT = () => oneMinus(DAYLIGHT).mul(1.06).clamp(0, 1);
export function capSkin(kind: unknown): THREE.MeshStandardNodeMaterial {
  const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.55, metalness: 0, side: THREE.DoubleSide }), k = varying(kind as never), cap = attribute('aCap', 'float'), spots = smoothstep(0.55, 0.68, texture(macroTexture(), vec2(uv().x.mul(2.3), uv().y.mul(1.1))).g), light = mix(vec3(...CAP_LIGHT[0]), vec3(...CAP_LIGHT[1]), k.x), beat = sin(time.mul(0.7).add(k.y.mul(37))).mul(0.16).add(0.84); m.name = 'Leuchtpilz';
  m.colorNode = mix(mix(vec3(0.42, 0.4, 0.33), vec3(0.4, 0.33, 0.42), k.x), vec3(0.62, 0.6, 0.52), spots.mul(cap)); m.emissiveNode = light.mul(pow(cap, 1.4).mul(1.5).add(spots.mul(0.4))).mul(beat).mul(NIGHT()).mul(1.5); return m;
}
/** What a cluster throws on the edge of the road. */
export function capGlow(kind: unknown): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), k = varying(kind as never), r = positionLocal.xz.length(), mac = macroTexture(), ground = texture(mac, positionWorld.xz.mul(1 / 3.1)).r.mul(0.8).add(0.35); m.name = 'Pilzschein';
  m.colorNode = vec4(mix(vec3(...CAP_LIGHT[0]), vec3(...CAP_LIGHT[1]), k.x).mul(pow(max(oneMinus(clamp(varying(r), 0, 1)), 0), 2.2)).mul(ground).mul(NIGHT()).mul(float(0.16)), 1); return m;
}
export class GlowCaps {
  readonly group = new THREE.Group(); private readonly gone: { dispose(): void }[] = [];
  constructor(readonly caps: Cap[], fine: boolean) {
    this.group.name = 'Leuchtpilze'; if (!caps.length) return; const tag = new THREE.InstancedBufferAttribute(new Float32Array(caps.flatMap(c => [c.kind, c.beat])), 2), kind = instancedBufferAttribute(tag), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), s = new THREE.Vector3(), n = new THREE.Vector3();
    const geo = capGeometry(fine), body = new THREE.InstancedMesh(geo, capSkin(kind), caps.length), ring = new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2), glow = new THREE.InstancedMesh(ring, capGlow(kind), caps.length); body.name = 'Leuchtpilz'; glow.name = 'Pilzschein'; glow.renderOrder = 4; body.castShadow = false; body.receiveShadow = true;
    caps.forEach((c, i) => { body.setMatrixAt(i, M.compose(p.set(c.x, c.y, c.z), Q.setFromAxisAngle(Y, c.yaw), s.setScalar(c.size))); n.set(...c.up); glow.setMatrixAt(i, M.compose(p.set(c.on[0] + n.x * 0.14, c.on[1] + 0.14 * n.y, c.on[2] + n.z * 0.14), Q.setFromUnitVectors(Y, n), s.setScalar(3.4 + 2.2 * c.size))); });
    for (const m of [body, glow]) { m.computeBoundingSphere(); m.frustumCulled = false; this.gone.push(m.geometry, m.material as THREE.Material, m); this.group.add(m); }
  }
  dispose() { for (const d of this.gone) d.dispose(); this.group.removeFromParent(); }
}

/** The tall ones between the trees, 4 … 11 m: a fibrous stem with a torn skirt, a ribbed hood the colour of bark, gills that hold a little light at
 *  night. They stand in threes, an old one and two young ones. (Pink caps with white dots stood here, 27 m high, until plan step 2O.) */
export interface Hood { x: number; y: number; z: number; size: number; yaw: number }
export function hoodGeometry(fine: boolean): THREE.BufferGeometry {
  const r = dice(7717), parts: THREE.BufferGeometry[] = [], n = fine ? 44 : 20, turn = (line: [number, number, number][], ribs: number, deep: number, m: THREE.Matrix4) => {
    // `line`: radius, height, how much of the light of the gills (aCap); ribs run in the skin of the hood and are the gills below it
    const pos: number[] = [], uvs: number[] = [], cap: number[] = [], idx: number[] = []; line.forEach(([R, y, c], j) => { for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, w = 1 + deep * Math.cos(a * ribs) * (c > 0.5 ? 1 : 0.35) + 0.03 * Math.sin(a * 3 + y * 2); pos.push(Math.cos(a) * R * w, y + (c > 0.5 ? 0.05 * R * Math.cos(a * ribs) : 0), Math.sin(a) * R * w); uvs.push(i / n, j / (line.length - 1)); cap.push(c); } });
    for (let j = 0; j < line.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setAttribute('aCap', new THREE.Float32BufferAttribute(cap, 1)); g.setIndex(idx); g.computeVertexNormals(); g.applyMatrix4(m); parts.push(g);
  };
  for (const [h, x, z, lean] of [[6, 0, 0, 0.05], [3.9, 1.55, 0.7, 0.2], [2.5, -1.05, 1.35, -0.24]] as const) {
    const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(lean * 0.6, r() * 6, lean)).setPosition(x, -0.25, z), w = h * 0.058, R = h * (0.27 + 0.05 * r());
    turn([[w * 1.9, 0, 0], [w * 1.25, h * 0.08, 0], [w, h * 0.3, 0], [w * 0.86, h * 0.6, 0], [w * 1.05, h * 0.86, 0.1]], 7, 0.05, m);
    turn([[w * 1.02, h * 0.68, 0], [w * 1.7, h * 0.655, 0], [w * 2.5, h * 0.6, 0.08], [w * 2.65, h * 0.57, 0.1]], 5, 0.16, m);
    turn([[w * 0.9, h * 0.87, 1], [R * 0.6, h * 0.835, 1], [R * 0.95, h * 0.76, 0.9], [R * 1.02, h * 0.735, 0.35], [R * 0.99, h * 0.77, 0.1], [R * 0.8, h * 0.88, 0], [R * 0.48, h * 0.97, 0], [R * 0.17, h * 1.03, 0], [0.002, h * 1.05, 0]], fine ? 22 : 9, 0.035, m);
  }
  const all = mergeGeometries(parts)!; parts.forEach(g => g.dispose()); return all;
}
export function hoodSkin(): THREE.MeshStandardNodeMaterial {
  const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.82, metalness: 0, side: THREE.DoubleSide }), cap = attribute('aCap', 'float'), mac = macroTexture(), u = uv(), grain = texture(mac, vec2(u.x.mul(3.1), u.y.mul(0.7)).add(positionWorld.xz.mul(0.03))), top = smoothstep(0.35, 0.9, u.y), gill = smoothstep(0.6, 0.95, cap); m.name = 'Großpilz';
  const bark = mix(vec3(0.13, 0.082, 0.047), vec3(0.3, 0.215, 0.128), grain.r), stem = mix(vec3(0.34, 0.3, 0.225), vec3(0.2, 0.165, 0.115), grain.g);
  m.colorNode = mix(mix(stem, bark, top.mul(oneMinus(cap))), vec3(0.42, 0.36, 0.26), gill); m.emissiveNode = vec3(0.09, 0.62, 0.44).mul(gill).mul(sin(time.mul(0.5).add(positionWorld.x.mul(0.21))).mul(0.14).add(0.86)).mul(NIGHT()).mul(0.62); return m;
}
export class Hoods {
  readonly group = new THREE.Group(); private readonly gone: { dispose(): void }[] = [];
  constructor(list: Hood[], fine: boolean) {
    this.group.name = 'Großpilze'; if (!list.length) return; const g = hoodGeometry(fine), im = new THREE.InstancedMesh(g, hoodSkin(), list.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0); im.name = 'Großpilz'; im.castShadow = im.receiveShadow = true;
    list.forEach((c, i) => im.setMatrixAt(i, M.compose(new THREE.Vector3(c.x, c.y, c.z), Q.setFromAxisAngle(Y, c.yaw), new THREE.Vector3(c.size, c.size, c.size)))); im.computeBoundingSphere(); this.gone.push(g, im.material as THREE.Material, im); this.group.add(im);
  }
  dispose() { for (const d of this.gone) d.dispose(); this.group.removeFromParent(); }
}
