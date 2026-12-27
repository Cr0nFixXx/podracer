// ===== The floor of a refinery (plan step 2M, Malastare) =====
// Old concrete under a crust of dried minerals: cakes with dark joints, pale salts, sulphur where it stayed wet longest, oil that soaked in.
// Steel plates lie where heavy loads have turned, gratings cover the drains across and beside the lanes. No painted lines.
// Everything comes from the noise of the land and the metres of the road. No picture of its own: the ground needs its room for textures.
import * as TSLmod from 'three/tsl';
import { macroTexture } from '../textures';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { abs, clamp, dot, float, floor, fract, fwidth, max, min, mix, oneMinus, positionWorld, sin, smoothstep, step, texture, vec2, vec3 } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

const hash = (p: N): N => fract(sin(dot(p, vec2(127.1, 311.7))).mul(43758.5453));
/** Metres between two drains across the road, half the width of one, and how far out the drains beside the lanes lie (share of the half width). */
export const DRAIN = { every: 68, half: 0.85, lane: 0.56, wide: 0.055 };

/** `P` = metres in the world, `across` = −1 … 1 from edge to edge, `half` = half the width of the road, `along` = metres along it. */
export function refineryPan(P: N, across: N, half: number, along: N): { col: N; tilt: N; rough: N; metal: N } {
  const mac = macroTexture(), foot = max(fwidth(P.x), fwidth(P.y)), near = oneMinus(smoothstep(0.015, 0.1, foot)), x = across.mul(half);
  const wide = texture(mac, P.mul(1 / 57)), mid = texture(mac, P.mul(1 / 14.3).add(0.31)), small = texture(mac, P.mul(1 / 3.3).add(0.57)), net = texture(mac, P.mul(1 / 6.1).add(0.13)).b, hair = texture(mac, P.mul(1 / 1.9).add(0.7)).b;
  // ---- the crust
  let col: N = mix(vec3(0.088, 0.075, 0.045), vec3(0.205, 0.178, 0.108), smoothstep(0.27, 0.74, wide.r.mul(0.48).add(mid.g.mul(0.34)).add(small.r.mul(0.18))));
  const salt = smoothstep(0.5, 0.74, mid.r.mul(0.62).add(small.g.mul(0.38))).mul(smoothstep(0.36, 0.6, wide.g)), sulphur = smoothstep(0.56, 0.8, wide.b.mul(0.6).add(small.r.mul(0.4))).mul(smoothstep(0.45, 0.7, mid.b.mul(0.5).add(mid.g.mul(0.5))));
  col = mix(col, vec3(0.37, 0.335, 0.235), salt.mul(0.6)); col = mix(col, vec3(0.4, 0.315, 0.07), sulphur.mul(0.62));
  const joint = smoothstep(0.8, 0.93, net), fine = smoothstep(0.84, 0.95, hair).mul(near); col = mix(col, vec3(0.032, 0.027, 0.019), max(joint.mul(0.78), fine.mul(0.55)));
  // ---- oil: black where it is fresh, a brown shade where it has soaked in; most of it between the lanes
  const spill = texture(mac, P.mul(1 / 21).add(0.77)).g.mul(0.66).add(small.b.mul(0.2)).add(oneMinus(smoothstep(0.05, 0.5, abs(across))).mul(0.07)), soaked = smoothstep(0.42, 0.6, spill), wet = smoothstep(0.575, 0.66, spill);
  col = mix(col, col.mul(vec3(0.5, 0.45, 0.4)), soaked); col = mix(col, vec3(0.016, 0.0145, 0.0125), wet.mul(0.86));
  let rough: N = mix(mix(float(0.88).sub(small.g.mul(0.14)), float(0.62), soaked), float(0.2), wet), metal: N = float(0);
  let tilt: N = mid.rb.sub(0.5).mul(0.1).add(small.rg.sub(0.5).mul(near.mul(0.34).add(0.05))).add(vec2(joint.sub(fine), fine.sub(joint)).mul(0.2)).mul(oneMinus(wet.mul(0.85)));
  // ---- steel plates, laid in rows over stretches of 54 m, each a little askew in its shade; rust, tracks worn bright
  const bay = floor(along.div(54)), laid = step(0.52, hash(vec2(bay, 7.3))).mul(step(abs(across.sub(hash(vec2(bay, 1.7)).sub(0.5).mul(0.7))), 0.34)), cell = vec2(x.div(3.05), along.div(2.42)), id = floor(cell), f = fract(cell), lift = laid.mul(step(0.12, hash(id.add(3.1))));
  const rimX = min(f.x, oneMinus(f.x)).mul(3.05), rimY = min(f.y, oneMinus(f.y)).mul(2.42), rim = min(rimX, rimY), plate = lift.mul(smoothstep(0.012, 0.03, rim)), shade = hash(id.add(11.7)), rust = smoothstep(0.34, 0.66, small.r.mul(0.5).add(mid.b.mul(0.3)).add(shade.mul(0.3))), worn = smoothstep(0.42, 0.72, small.b.mul(0.55).add(mid.r.mul(0.45)));
  const bolt = oneMinus(smoothstep(0.026, 0.04, vec2(rimX.sub(0.14), rimY.sub(0.14)).length())).mul(near), steel = mix(mix(vec3(0.155, 0.146, 0.13), vec3(0.142, 0.078, 0.047), rust), vec3(0.25, 0.237, 0.214), worn.mul(0.5)).mul(shade.mul(0.24).add(0.86));
  col = mix(col, mix(steel, vec3(0.12, 0.07, 0.045), bolt.mul(0.6)).mul(oneMinus(soaked.mul(0.35))), plate); col = mix(col, vec3(0.015), lift.mul(oneMinus(smoothstep(0.0, 0.026, rim))).mul(0.85)); // (the gap between two plates)
  rough = mix(rough, mix(float(0.46), float(0.78), rust).sub(wet.mul(0.22)), plate); metal = mix(metal, mix(float(0.92), float(0.35), rust), plate); tilt = mix(tilt, small.rg.sub(0.5).mul(0.1).add(vec2(smoothstep(0.05, 0.012, min(f.x, oneMinus(f.x)).mul(3.05)), 0).mul(0.2)), plate);
  // ---- gratings: one across the road at every drain, one beside each lane. Bars on edge, black below; from afar the mean of both.
  const cross = abs(fract(along.div(DRAIN.every)).sub(0.5)).mul(DRAIN.every), inCross = oneMinus(smoothstep(DRAIN.half - 0.015, DRAIN.half, cross)), side = abs(abs(across).sub(DRAIN.lane)), inLane = oneMinus(smoothstep(DRAIN.wide - 0.0008, DRAIN.wide, side)), grate = max(inCross, inLane);
  const u = mix(along, x, inCross), v = mix(x, along, inCross), bars = abs(fract(u.div(0.115)).sub(0.5)).mul(2), ties = abs(fract(v.div(0.62)).sub(0.5)).mul(2), clear = oneMinus(smoothstep(0.02, 0.075, foot)), bar = max(smoothstep(0.62, 0.7, bars), smoothstep(0.93, 0.955, ties)), open = mix(float(0.42), bar, clear);
  const edge = max(inCross.mul(smoothstep(DRAIN.half - 0.16, DRAIN.half - 0.13, cross)), inLane.mul(smoothstep(DRAIN.wide - 0.0075, DRAIN.wide - 0.006, side))).mul(oneMinus(inCross.mul(inLane)));
  const iron = mix(vec3(0.3, 0.275, 0.245), vec3(0.2, 0.098, 0.052), smoothstep(0.4, 0.7, small.g.mul(0.6).add(mid.r.mul(0.4)))); col = mix(col, mix(mix(vec3(0.007, 0.0065, 0.006), iron, open), iron.mul(0.8), edge), grate);
  rough = mix(rough, mix(float(0.9), float(0.44), max(open, edge)), grate); metal = mix(metal, max(open, edge).mul(0.85), grate); tilt = mix(tilt, vec2(fract(u.div(0.115)).sub(0.5).mul(clear).mul(open).mul(1.1), 0), grate);
  return { col, tilt, rough: clamp(rough, 0.16, 1), metal };
}

/** Films of oil that seep out of a rock and run down it, 0 … 1: broad above, combed into streaks below. Dark, and as smooth as glass. */
export function oilFilm(): N {
  const p = positionWorld, mac = macroTexture(), wide = texture(mac, p.xz.mul(1 / 67).add(p.y.mul(vec2(0.004, -0.003))).add(0.41)).g, comb = texture(mac, vec2(p.x.mul(0.8).add(p.z.mul(0.6)).mul(1 / 9.5), p.y.mul(1 / 71))).r, thin = texture(mac, vec2(p.x.mul(0.6).sub(p.z.mul(0.8)).mul(1 / 3.1), p.y.mul(1 / 24)).add(0.23)).g;
  return smoothstep(0.47, 0.63, wide.mul(0.46).add(comb.mul(0.36)).add(thin.mul(0.2)));
}
export const OILED = [0.4, 0.375, 0.33] as const;
