// ===== Hides and worn machines (plan step 2J) =====
// The animals and the craft carry their colours in the vertices and no texture coordinates. What makes a skin of them is read from the coarse
// noise every world has loaded anyway, at the place on the body: folds and flecks on a hide; streaks, chips and dust on a machine.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { COAT } from './render/coat';
import { macroTexture } from './textures';
import { uniform } from './render/shared';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { abs, attribute, bumpMap, clamp, float, min, mix, normalGeometry, oneMinus, positionGeometry, smoothstep, texture, vec2, vec3, vec4 } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
type Lit = THREE.MeshStandardNodeMaterial;

/** `size` = length of the body in metres. The colours of the vertices stay, folds darken them and the light finds an edge on each. */
export function hide(mat: Lit, size: number, coarse = 1): Lit {
  const p = positionGeometry.div(uniform(size)) as N, m = macroTexture(), a = texture(m, vec2(p.z.add(p.x.mul(0.4)), p.y.mul(1.2)).mul(1.7)), folds = vec2(p.z.mul(4.6).add(p.x.mul(2.2)), p.y.mul(8.5).add(p.z.mul(1.3))), b = texture(m, folds), c = texture(m, vec2(p.z.mul(17).add(p.x.mul(9)), p.y.mul(15)));
  const crease = smoothstep(0.42, 0.86, b.b), fleck = smoothstep(0.55, 0.72, c.r);
  mat.colorNode = vec4(vec3(mix(0.7, 1.12, a.r.mul(0.6).add(c.g.mul(0.4)))).mul(oneMinus(crease.mul(0.34 * coarse))).mul(mix(vec3(1), vec3(0.72, 0.68, 0.66), fleck.mul(0.5))), 1);
  mat.roughnessNode = clamp(float(0.93).sub(crease.mul(0.12)).sub(a.g.mul(0.12)), 0.5, 1);
  mat.normalNode = bumpMap(texture(m, folds), float(size * 0.011 * coarse)); return mat;
}

/** Paint that has been out for years: rain and oil ran down it, stones chipped it, the dust of this world lies on what looks up. */
export function wear(mat: Lit, size: number, metal = 0.3, rough = 0.58): Lit {
  const p = positionGeometry.div(uniform(size)) as N, n = normalGeometry as N, m = macroTexture(), own = min(attribute('color', 'vec3'), vec3(1)); mat.vertexColors = false;
  const a = texture(m, p.xz.mul(1.9).add(p.y.mul(0.7))), run = texture(m, vec2(p.x.add(p.z).mul(14.5), p.y.mul(0.9).add(0.3))), fine = texture(m, vec2(p.z.mul(8.3).add(p.x.mul(5.1)), p.y.mul(8.9).add(p.x.mul(2.7))));
  const side = oneMinus(abs(n.y)), streak = smoothstep(0.54, 0.8, run.r).mul(side).mul(smoothstep(0.34, 0.66, a.g)), chip = smoothstep(0.66, 0.76, fine.b.mul(0.55).add(a.g.mul(0.45))), dust = smoothstep(0.1, 0.9, n.y).mul(smoothstep(0.3, 0.68, a.b.mul(0.45).add(fine.g.mul(0.55)))).mul(0.62), under = clamp(n.y.negate(), 0, 1);
  let c: N = own.mul(mix(0.68, 1.1, a.r.mul(0.5).add(fine.r.mul(0.5)))); c = mix(c, c.mul(vec3(0.36, 0.31, 0.27)), streak.mul(0.5).add(under.mul(0.28))); c = mix(c, vec3(0.19, 0.185, 0.18), chip.mul(0.6)); c = mix(c, COAT.colour, dust);
  mat.colorNode = vec4(c, 1); mat.roughnessNode = clamp(float(rough).add(fine.r.sub(0.5).mul(0.4)).add(streak.mul(0.16)).add(dust.mul(0.3)), 0.22, 1); mat.metalnessNode = float(metal).mul(oneMinus(dust)).add(chip.mul(0.35)); return mat;
}
export const wornSkin = (size: number, metal?: number, rough?: number) => wear(new THREE.MeshStandardNodeMaterial(), size, metal, rough);
