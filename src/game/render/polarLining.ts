// ===== The lining of a built gallery in the cold (2026-12-31, issue #48) =====
// The avalanche gallery of the ring had a vault of bare layered rock: from the road its beds read as rough old beams. It is lined like the hulls beside it now
// (courses/polarParts.ts): insulated plates in rows, each with its own paint, a joint round every one, hoar frost that grows out of the joints, dirt that ran down.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { macroTexture } from '../textures';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { attribute, cameraViewMatrix, dot, float, floor, fract, fwidth, length, max, min, mix, normalView, normalize, normalWorldGeometry, oneMinus, positionView, positionWorld, sign, sin, smoothstep, step, texture, uv, vec2, vec3, vec4 } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

/** Snow the wind and the pods have packed between two roads of ice. Lit like the cave round it: `aLit` = light of the lamps. */
export function packedSnow(): THREE.MeshStandardNodeMaterial {
  const m = new THREE.MeshStandardNodeMaterial(), P = positionWorld, mac = macroTexture(), a = texture(mac, P.xz.mul(1 / 17)), b = texture(mac, P.xz.mul(1 / 3.1).add(0.3)), g = texture(mac, vec2(P.x.sub(P.z).mul(1 / 0.9), P.x.add(P.z).mul(1 / 5.3)));
  const ice = smoothstep(0.52, 0.66, a.r.mul(0.62).add(b.g.mul(0.42))), c = mix(vec3(0.7, 0.75, 0.81), vec3(0.52, 0.64, 0.74), ice.mul(0.4)).mul(g.g.mul(0.14).add(0.9)).mul(texture(mac, P.xz.mul(0.83)).r.sub(0.5).mul(0.22).add(texture(mac, P.xz.mul(3.7).add(0.4)).g.sub(0.5).mul(0.2)).add(1)); m.name = 'Schneekeil'; m.side = THREE.DoubleSide;
  m.colorNode = c; m.metalnessNode = float(0); m.roughnessNode = float(0.92); m.envMapIntensity = 0.22; // (dull: what it mirrored was the dark under the roof, it looked like a ditch full of oil)
  m.emissiveNode = c.mul(vec3(0.92, 0.96, 1)).mul(attribute('aLit', 'float')).mul(0.46); return m;
}

/** a plate, metres along the road and round the vault */
const LONG = 3.1, WIDE = 2.35;
/** On top of a cave material whose mesh has the uv of a vault (u along it, v round it, 15 m each) and `aLit`, the light of its lamps. */
export function hullLining(m: THREE.MeshStandardNodeMaterial, lamp: THREE.Color): THREE.MeshStandardNodeMaterial {
  const q = uv().mul(15), mac = macroTexture(), row = floor(q.y.div(WIDE)), cell = vec2(q.x.div(LONG).add(fract(sin(row.mul(12.9898)).mul(4375.85))), q.y.div(WIDE)), id = floor(cell), f = fract(cell), rnd: N = fract(sin(dot(id, vec2(12.9898, 78.233))).mul(43758.5453)).toVar();
  const near = vec2(min(f.x, oneMinus(f.x)).mul(LONG), min(f.y, oneMinus(f.y)).mul(WIDE)), edge = min(near.x, near.y).toVar(), foot = max(fwidth(q.x), fwidth(q.y)).toVar(), sharp = oneMinus(smoothstep(0.25, 1.1, foot)), dist = length(positionView);
  const wide = texture(mac, q.mul(1 / 21)), fine = texture(mac, q.mul(1 / 3.7).add(rnd)), run = texture(mac, vec2(q.x.mul(1 / 1.9), q.y.mul(1 / 27))).r;
  const joint = oneMinus(smoothstep(0.022, max(foot, 0.012).add(0.03), edge)).mul(sharp), rime = oneMinus(smoothstep(0.02, 0.5, edge)).mul(smoothstep(0.46, 0.68, fine.g.mul(0.6).add(wide.b.mul(0.45)))).mul(0.8);
  let c: N = mix(vec3(0.105, 0.135, 0.165), vec3(0.42, 0.44, 0.435), step(0.36, rnd)); c = mix(c, vec3(0.36, 0.2, 0.055), step(0.955, rnd));
  c = c.mul(fract(rnd.mul(7.31)).mul(0.24).add(0.86)).mul(mix(float(1), float(0.62), smoothstep(0.5, 0.78, run.mul(0.7).add(fine.r.mul(0.34))))).mul(wide.r.mul(0.3).add(0.84));
  c = mix(mix(c, vec3(0.014, 0.015, 0.017), joint.mul(0.88)), vec3(0.62, 0.68, 0.73), rime.mul(oneMinus(joint)));
  // a rounded edge on every plate, felt as a tilt of the normal along the vault
  const bevel = oneMinus(smoothstep(0.03, 0.13, near.x)).mul(sign(f.x.sub(0.5))).mul(sharp).mul(oneMinus(smoothstep(30, 90, dist)));
  m.colorNode = c; m.roughnessNode = mix(mix(float(0.46), float(0.7), fine.b), float(0.88), rime); m.metalnessNode = float(0);
  m.normalNode = normalize(normalize(normalView).add(cameraViewMatrix.mul(vec4(normalWorldGeometry.zxy.mul(bevel).mul(0.42), 0)).xyz)); m.aoNode = oneMinus(joint.mul(0.6));
  m.emissiveNode = c.mul(vec3(lamp.r, lamp.g, lamp.b)).mul(attribute('aLit', 'float')); return m;
}
