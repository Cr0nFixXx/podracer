// ===== Wood from the inside (step 2OB, 2026-12-29) =====
// The built tunnels of the Kronendach-Ring lead through giants that lie buried under the hill. Their walls are heartwood: streaks and grooves that run along the
// tunnel, dark cracks, and veins in which resin still stands and glows a little. Costs no texture of its own.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { macroTexture } from '../textures';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { attribute, cameraViewMatrix, clamp, float, length, mix, normalView, normalWorldGeometry, normalize, oneMinus, positionView, positionWorld, smoothstep, texture, vec2, vec3, vec4 } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

/** `lamp` = light of the lamps in the tunnel, worked into the corners as `aLit` (or `level` where a mesh has none) */
export function logVault(o: { lamp: THREE.Color; level?: number }): THREE.MeshStandardNodeMaterial {
  const m = new THREE.MeshStandardNodeMaterial({ metalness: 0, side: THREE.DoubleSide }); m.name = 'Stammgang'; m.envMapIntensity = 0.3;
  const mac = macroTexture(), p = positionWorld, along = p.x.mul(0.74).add(p.z.mul(0.67)), over = p.x.mul(0.67).sub(p.z.mul(0.74)), n = normalize(normalWorldGeometry), crown = smoothstep(0.55, 0.9, n.y.abs()).toVar(), far = length(positionView);
  // height runs across the grain on the walls; under the crown, where it hardly changes, the way across the tunnel does
  const bend = texture(mac, p.xz.mul(1 / 47).add(p.y.mul(0.011))).rg.sub(0.5), across = mix(p.y, over.mul(0.8).add(p.y), crown).add(bend.x.mul(3.4)), grain = (a: number, b: number, k: number): N => texture(mac, vec2(across.mul(1 / a).add(k), along.mul(1 / b).add(bend.y.mul(0.2))));
  const wide = grain(7.1, 96, 0.1), mid = grain(1.7, 33, 0.37).toVar(), fine = grain(0.43, 11, 0.71).toVar(), hold = oneMinus(smoothstep(70, 190, far));
  let col: N = mix(vec3(0.034, 0.021, 0.0135), vec3(0.138, 0.09, 0.056), smoothstep(0.26, 0.72, wide.r.mul(0.5).add(mid.g.mul(0.5)))); col = mix(col, vec3(0.225, 0.168, 0.112), smoothstep(0.56, 0.8, mid.r.mul(0.6).add(fine.g.mul(0.4))).mul(0.6));
  const crack = smoothstep(0.62, 0.8, mid.b.mul(0.7).add(fine.b.mul(0.3))), hair = smoothstep(0.6, 0.78, fine.r).mul(hold); col = col.mul(oneMinus(crack.mul(0.72))).mul(oneMinus(hair.mul(0.34)));
  const vein = smoothstep(0.735, 0.8, wide.b.mul(0.72).add(mid.r.mul(0.28))).toVar(); col = mix(col, vec3(0.5, 0.19, 0.03), vein.mul(0.8)); m.colorNode = vec4(col, 1);
  // the grooves of the picture lean the light: a slope up and down the wall, none along it
  const tilt = vec3(0, mid.g.sub(0.5).mul(0.9).add(fine.g.sub(0.5).mul(hold).mul(1.1)).sub(crack.mul(0.35)), 0); m.normalNode = normalize(normalize(normalView).add(cameraViewMatrix.mul(vec4(tilt, 0)).xyz)); m.roughnessNode = mix(float(0.82).sub(mid.g.mul(0.14)), float(0.22), vein);
  const amount: N = o.level === undefined ? attribute('aLit', 'float') : float(o.level), lamp = vec3(o.lamp.r, o.lamp.g, o.lamp.b);
  m.emissiveNode = col.mul(lamp).mul(amount).mul(clamp(tilt.y.mul(0.9).add(1), 0.35, 1.7)).mul(1.5).add(vec3(1, 0.36, 0.05).mul(vein).mul(0.1)); return m;
}
