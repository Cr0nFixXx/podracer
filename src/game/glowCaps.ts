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
import type { TrackData } from './trackBuilder';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { attribute, clamp, float, instancedBufferAttribute, max, mix, oneMinus, positionLocal, positionWorld, pow, sin, smoothstep, texture, time, uv, varying, vec2, vec3, vec4 } = TSL;

export interface Cap { x: number; y: number; z: number; size: number; yaw: number; /** 0 blue green … 1 violet */ kind: number; beat: number }
/** Metres between two clusters on one side, how far from the edge of the road they stand, and their light (linear). */
export const CAP_EVERY = 17, CAP_OUT: [number, number] = [0.9, 5.4], CAP_LIGHT: [number, number, number][] = [[0.07, 0.95, 0.62], [0.62, 0.2, 1]];
export function capsOf(td: TrackData, g: Land, seed: number, density = 1): Cap[] {
  const r = dice(seed), out: Cap[] = [], step = Math.max(3, Math.round(CAP_EVERY / density / 2));
  for (const path of td.paths) { const S = path.samples; for (let i = 6; i < S.length - 6; i += step) for (const side of [-1, 1]) {
    const s = S[i + Math.floor((r() - 0.5) * step * 0.8)] ?? S[i], lat = side * (s.hw + CAP_OUT[0] + (CAP_OUT[1] - CAP_OUT[0]) * r() ** 1.6), x = s.x + s.rx * lat, z = s.z + s.rz * lat, kind = Math.sin(i * 0.013 + side + path.id * 2) > 0.45 ? 1 : 0, beat = r(), size = 0.55 + 0.85 * r() * r(), yaw = r() * 6.283;
    if (s.bridge || s.lake || s.gap || s.roof > 0 || r() < 0.18) continue; const y = g.heightAt(x, z); if (Math.abs(y - s.y - s.ramp) > 5 || g.wet?.(x, z) || g.edgeDist(x, z) < CAP_OUT[0] * 0.7) continue; out.push({ x, y, z, size, yaw, kind, beat });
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
/** What a cluster throws on the ground around it. */
export function capGlow(kind: unknown): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), k = varying(kind as never), r = positionLocal.xz.length(), mac = macroTexture(), ground = texture(mac, positionWorld.xz.mul(1 / 3.1)).r.mul(0.8).add(0.35); m.name = 'Pilzschein';
  m.colorNode = vec4(mix(vec3(...CAP_LIGHT[0]), vec3(...CAP_LIGHT[1]), k.x).mul(pow(max(oneMinus(clamp(varying(r), 0, 1)), 0), 2.2)).mul(ground).mul(NIGHT()).mul(float(0.055)), 1); return m;
}
export class GlowCaps {
  readonly group = new THREE.Group(); private readonly gone: { dispose(): void }[] = [];
  constructor(readonly caps: Cap[], g: Land, fine: boolean) {
    this.group.name = 'Leuchtpilze'; if (!caps.length) return; const tag = new THREE.InstancedBufferAttribute(new Float32Array(caps.flatMap(c => [c.kind, c.beat])), 2), kind = instancedBufferAttribute(tag), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), s = new THREE.Vector3(), n = new THREE.Vector3();
    const geo = capGeometry(fine), body = new THREE.InstancedMesh(geo, capSkin(kind), caps.length), ring = new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2), glow = new THREE.InstancedMesh(ring, capGlow(kind), caps.length); body.name = 'Leuchtpilz'; glow.name = 'Pilzschein'; glow.renderOrder = 4; body.castShadow = false; body.receiveShadow = true;
    caps.forEach((c, i) => { body.setMatrixAt(i, M.compose(p.set(c.x, c.y, c.z), Q.setFromAxisAngle(Y, c.yaw), s.setScalar(c.size))); const R = 2.6 + 3 * c.size, e = 1.6; n.set(g.heightAt(c.x - e, c.z) - g.heightAt(c.x + e, c.z), 2 * e, g.heightAt(c.x, c.z - e) - g.heightAt(c.x, c.z + e)).normalize(); glow.setMatrixAt(i, M.compose(p.set(c.x + n.x * 0.2, c.y + 0.2, c.z + n.z * 0.2), Q.setFromUnitVectors(Y, n), s.setScalar(R))); });
    for (const m of [body, glow]) { m.computeBoundingSphere(); m.frustumCulled = false; this.gone.push(m.geometry, m.material as THREE.Material, m); this.group.add(m); }
  }
  dispose() { for (const d of this.gone) d.dispose(); this.group.removeFromParent(); }
}
