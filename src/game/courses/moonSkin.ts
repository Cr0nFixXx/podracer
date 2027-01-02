// ===== The plates of the station as one sees them from inside (issue #60, 2027-01-01) =====
// Outside, in the hard sun, the hull is light grey steel with warm stains. Inside the same plates made a friendly brown ceiling with rows of golden lamps.
// This is a copy for the inside: cold, darker, and its lamps pale and weak or out.
import type * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;

/** The same skin of the buildings, lit by a lamp that hangs in front of every part: no light of the race reaches an aisle, and without one its cells were a
 *  black wall. The lamp stands in the measures of the part itself (x along the wall, y up, z into the room): `at` metres, `reach` = where half of it is left. */
export function lampLit<T extends THREE.Material>(skin: T, name: string, at: [number, number, number], reach: number, strength: number): T {
  const m = skin.clone() as T & { colorNode?: unknown; emissiveNode?: unknown }, { color, dot, float, max, normalLocal, normalize, positionLocal, vec3 } = TSL; m.name = name;
  const to = vec3(...at).sub(positionLocal), d2 = dot(to, to), light = max(dot(normalize(normalLocal), normalize(to)), 0).mul(0.86).add(0.14).mul(float(reach * reach).div(d2.add(reach * reach))).mul(strength), own = vec3(m.colorNode ?? vec3(0.1)).mul(color('#a8c0be')).mul(light);
  m.emissiveNode = m.emissiveNode ? vec3(m.emissiveNode).add(own) : own; return m;
}

/** `bright`: what is left of the light of the plates, `lamps`: of the lamps painted on them (0 = out) */
export function coldPlates<T extends THREE.Material>(hull: T, name: string, bright: number, lamps: number): T {
  const m = hull.clone() as T & { colorNode?: unknown; emissiveNode?: unknown }, { dot, mix, vec3 } = TSL, weigh = vec3(0.3, 0.59, 0.11); m.name = name;
  if (m.colorNode) { const c = vec3(m.colorNode); m.colorNode = mix(vec3(dot(c, weigh)), c, 0.18).mul(vec3(0.91, 1, 1.05).mul(bright)); }
  if (m.emissiveNode) m.emissiveNode = lamps > 0 ? vec3(dot(vec3(m.emissiveNode), weigh)).mul(vec3(0.72, 0.86, 0.85).mul(lamps)) : vec3(0);
  return m;
}
