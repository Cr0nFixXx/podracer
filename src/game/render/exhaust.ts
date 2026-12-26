// Exhaust plume of the player's pod (plan step 3D): a short ray march through the jet instead of two painted cones. Core, mantle and shock
// cells are densities in the space of the nozzle, so the jet has depth from every side, also from right behind it.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { Fn, Loop, abs, cameraPosition, clamp, cos, dot, exp, float, length, max, min, mix, modelWorldMatrixInverse, normalize, oneMinus, positionLocal, pow, sin, smoothstep, uniform, vec3, vec4 } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

/** The box reaches this far past the outlet radius and past the length of the plain flame. */
const WIDE = 1.55, LONG = 1.3;

/** Box round one jet in the frame of `flameGeo`: outlet at z = 0, flowing towards -z. Its size stays in `userData.jet`. */
export function plumeBox(flame: THREE.BufferGeometry) {
  if (!flame.boundingBox) flame.computeBoundingBox();
  const b = flame.boundingBox!, r = Math.max(b.max.x, b.max.y), len = -b.min.z, g = new THREE.BoxGeometry(2 * r * WIDE, 2 * r * WIDE, len * LONG);
  g.translate(0, 0, -len * LONG / 2); g.userData.jet = { r, len };
  return g;
}

/** Same uniforms as `flameMaterial`, so the drive of the pod steers both kinds of flame alike. */
export function plumeMaterial(color: THREE.Color, jet: { r: number; len: number }, steps: number) {
  const mat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.FrontSide });
  const u = { uColor: uniform(color.clone()), uTime: uniform(0), uPower: uniform(1), uPinch: uniform(0.2), uPhase: uniform(new THREE.Vector2()) };
  const R = jet.r, L = jet.len;
  mat.colorNode = Fn(() => {
    const eye = modelWorldMatrixInverse.mul(vec4(cameraPosition, 1)).xyz.toVar(), way = positionLocal.sub(eye).toVar(), t0 = length(way).toVar(), dir = normalize(way).toVar();
    // where the ray leaves the box
    const inv = vec3(1).div(dir.add(vec3(1e-5))), hi = vec3(R * WIDE, R * WIDE, 0), lo = vec3(-R * WIDE, -R * WIDE, -L * LONG), far = max(hi.sub(eye).mul(inv), lo.sub(eye).mul(inv));
    const dt = max(min(far.x, min(far.y, far.z)).sub(t0), 0).div(steps).toVar(), light = vec3(0).toVar(), pinch = u.uPinch, clock = u.uTime;
    Loop(steps, ({ i }: N) => {
      const p = eye.add(dir.mul(t0.add(dt.mul(float(i).add(0.5))))).toVar(), z = p.z.div(-L).toVar(), x = p.x.div(R).toVar(), y = p.y.div(R).toVar();
      // eddies carried along with the gas, three sizes; the edge frays more the further it gets
      const flow = z.mul(9).sub(clock.mul(9)).add(u.uPhase.x).toVar();
      const eddy = sin(x.mul(3.1).add(flow.mul(1.3))).mul(sin(y.mul(2.7).sub(flow.mul(1.1)))).mul(0.52)
        .add(sin(x.mul(6.3).sub(flow.mul(2.3)).add(1.7)).mul(sin(y.mul(5.9).add(flow.mul(1.9)))).mul(0.3))
        .add(sin(x.mul(11.3).add(flow.mul(3.7))).mul(sin(y.mul(9.7).sub(flow.mul(3.1)))).mul(0.18)).toVar();
      const q = length(vec3(x, y, 0)).add(eddy.mul(z.mul(0.62).add(0.07))).max(0).toVar();
      const coreR = mix(mix(float(0.72), float(0.56), pinch), float(0.2), smoothstep(0, 0.7, z)), wrapR = z.mul(0.62).add(0.95);
      const core = exp(q.div(coreR).pow(2).mul(-2.5)).mul(exp(z.mul(-2.7)));
      const wrap = exp(q.div(wrapR).pow(2).mul(-2.8)).mul(exp(z.mul(-2.1))).mul(eddy.mul(0.85).add(0.6).max(0.03));
      // shock cells: they stand still in the jet and draw together under thrust
      const cell = z.div(mix(float(0.25), float(0.175), pinch)).mul(6.28318).add(u.uPhase.y.mul(0.12)), beat = cos(cell).mul(0.5).add(0.5);
      // (a diamond: wide and bright where the waves meet, pinched to a thread between two cells)
      const shock = pow(beat, 5).mul(exp(q.div(beat.mul(0.3).add(0.12)).pow(2).mul(-2.2))).mul(exp(z.mul(-2.1))).mul(smoothstep(0.12, 0.62, pinch));
      const ends = smoothstep(0, 0.02, z).mul(oneMinus(smoothstep(0.85, LONG, z))).mul(oneMinus(smoothstep(1.15, WIDE - 0.05, max(abs(x), abs(y)))));
      const cool = mix(u.uColor, vec3(1, 0.33, 0.09), smoothstep(0.18, 0.95, z).mul(0.55));
      light.addAssign(cool.mul(wrap).mul(1.05).add(mix(u.uColor, vec3(1, 0.94, 0.86), 0.6).mul(core).mul(mix(float(1.5), float(0.62), smoothstep(0.2, 0.7, pinch)))).add(vec3(1, 0.93, 0.84).mul(shock).mul(4.6)).mul(ends).mul(dt.div(R)));
    });
    // looking straight into the jet the way through it is long: let it saturate, not burn out
    const lum = dot(light, vec3(0.3, 0.59, 0.11)), power = clamp(u.uPower, 0, 1.6);
    return light.mul(power).div(lum.mul(power).mul(0.36).add(1)).mul(1.15);
  })();
  mat.opacityNode = float(1);
  mat.userData.u = u;
  return mat;
}
