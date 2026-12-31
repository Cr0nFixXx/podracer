// ===== The floor of a refinery (plan step 2M, Malastare) =====
// Old concrete under a crust of dried minerals: cakes with dark joints, pale salts, sulphur where it stayed wet longest, oil that soaked in.
// Steel road plates lie where heavy loads have turned, gratings cover the drains across and beside the lanes. No painted lines.
// (2MS, 31.12.2026: the plates were small squares, every one with a rust of its own, half of them missing: red, blue and beige like bathroom tiles, and
//  veins of smoke ran over them. They are long now and laid in bond, all of one steel. Rust and dust lie in patches across them, wear runs the way one drives.)
// Everything comes from the noise of the land and the metres of the road. No picture of its own: the ground needs its room for textures.
import * as TSLmod from 'three/tsl';
import { macroTexture } from '../textures';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { abs, clamp, dot, float, floor, fract, fwidth, length, max, min, mix, mod, oneMinus, positionWorld, sin, smoothstep, step, texture, vec2, vec3 } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

const hash = (p: N): N => fract(sin(dot(p, vec2(127.1, 311.7))).mul(43758.5453));
/** Metres between two drains across the road, half the width of one, and how far out the drains beside the lanes lie (share of the half width). */
export const DRAIN = { every: 68, half: 0.85, lane: 0.56, wide: 0.055 };
/** a road plate: metres across the road and along it; metres of road that are laid with them or are not */
export const PLATE = { wide: 6.1, long: 2.44, bay: 54 };

/** `P` = metres in the world, `across` = −1 … 1 from edge to edge, `half` = half the width of the road, `along` = metres along it. */
export function refineryPan(P: N, across: N, half: number, along: N): { col: N; tilt: N; rough: N; metal: N } {
  const mac = macroTexture(), foot = max(fwidth(P.x), fwidth(P.y)), near = oneMinus(smoothstep(0.015, 0.1, foot)), x = across.mul(half);
  const wide = texture(mac, P.mul(1 / 57)), mid = texture(mac, P.mul(1 / 14.3).add(0.31)), small = texture(mac, P.mul(1 / 3.3).add(0.57)), net = texture(mac, P.mul(1 / 6.1).add(0.13)).b, hair = texture(mac, P.mul(1 / 1.9).add(0.7)).b;
  // (grain: two layers, turned against each other and pushed about by the wider noise. One layer alone repeats every metre, and the ground looks knitted)
  const W = P.add(mid.rg.sub(0.5).mul(5.2)).add(wide.gr.sub(0.5).mul(9)), layer = (c: number, d: number, tile: number, off: number): N => texture(mac, vec2(W.x.mul(c).sub(W.y.mul(d)), W.x.mul(d).add(W.y.mul(c))).mul(1 / tile).add(off));
  const grain = mix(layer(0.883, 0.469, 1.61, 0.19), layer(-0.342, 0.94, 0.97, 0.61), 0.5).sub(0.5).mul(1.45).add(0.5), speck = layer(0.555, -0.832, 0.41, 0.43), crisp = grain.r.sub(0.5).mul(0.3).add(small.g.sub(0.5).mul(0.24)), close = oneMinus(smoothstep(0.02, 0.2, foot));
  // ---- the crust (its colours end at the grain, not in a soft blur, and close by one sees what it is made of)
  let col: N = mix(vec3(0.088, 0.075, 0.045), vec3(0.205, 0.178, 0.108), smoothstep(0.27, 0.74, wide.r.mul(0.48).add(mid.g.mul(0.34)).add(small.r.mul(0.18))));
  const salt = smoothstep(0.55, 0.69, mid.r.mul(0.62).add(small.g.mul(0.38)).add(crisp.mul(0.45))).mul(smoothstep(0.36, 0.6, wide.g)), sulphur = smoothstep(0.62, 0.75, wide.b.mul(0.6).add(small.r.mul(0.4)).add(crisp.mul(0.5))).mul(smoothstep(0.45, 0.7, mid.b.mul(0.5).add(mid.g.mul(0.5))));
  col = mix(col, vec3(0.37, 0.335, 0.235), salt.mul(0.6)); col = mix(col, vec3(0.4, 0.315, 0.07), sulphur.mul(0.62)); col = col.mul(mix(float(1), grain.r.mul(0.66).add(speck.g.mul(0.5)).add(0.42), close));
  const joint = smoothstep(0.86, 0.95, net), fine = smoothstep(0.84, 0.95, hair).mul(near); col = mix(col, vec3(0.032, 0.027, 0.019), max(joint.mul(0.52), fine.mul(0.55)));
  // ---- oil: black where it is fresh, a brown shade where it has soaked in; most of it between the lanes
  const spill = texture(mac, P.mul(1 / 21).add(0.77)).g.mul(0.66).add(small.b.mul(0.2)).add(oneMinus(smoothstep(0.05, 0.5, abs(across))).mul(0.07)), soaked = smoothstep(0.42, 0.6, spill), wet = smoothstep(0.575, 0.66, spill);
  col = mix(col, col.mul(vec3(0.68, 0.64, 0.59)), soaked); col = mix(col, vec3(0.016, 0.0145, 0.0125), wet.mul(0.86));
  let rough: N = mix(mix(float(0.88).sub(small.g.mul(0.14)), float(0.62), soaked), float(0.2), wet), metal: N = float(0);
  let tilt: N = mid.rb.sub(0.5).mul(0.1).add(small.rg.sub(0.5).mul(near.mul(0.34).add(0.05))).add(grain.rg.sub(0.5).add(speck.gr.sub(0.5).mul(0.7)).mul(close.mul(0.3))).add(vec2(joint.sub(fine), fine.sub(joint)).mul(0.2)).mul(oneMinus(wet.mul(0.85)));
  // ---- steel road plates in bond. Whether one lies there is asked for the middle of the plate, so none is cut; towards the ends of a stretch more and more are missing
  const row = floor(along.div(PLATE.long)), shift = mod(row, 2).mul(0.5), cell = vec2(x.div(PLATE.wide).add(shift), along.div(PLATE.long)), id = floor(cell), f = fract(cell), at = row.add(0.5).mul(PLATE.long / PLATE.bay), bay = floor(at), end = min(fract(at), oneMinus(fract(at))).mul(PLATE.bay);
  const centre = id.x.add(0.5).sub(shift).mul(PLATE.wide / half), lift = step(0.52, hash(vec2(bay, 7.3))).mul(step(abs(centre.sub(hash(vec2(bay, 1.7)).sub(0.5).mul(0.6))), 0.42)).mul(step(mix(float(0.62), float(0.02), smoothstep(1.5, 9, end)), hash(id.add(3.1))));
  const left = f.x.mul(PLATE.wide), near1 = f.y.mul(PLATE.long), right = oneMinus(f.x).mul(PLATE.wide), far = oneMinus(f.y).mul(PLATE.long), rimX = min(left, right), rimY = min(near1, far), rim = min(rimX, rimY), plate = lift.mul(smoothstep(0.012, 0.03, rim)), shade = hash(id.add(11.7)).sub(0.5);
  // (every mask gets a hard edge from the grain, else plate and dust run into each other like water colours)
  const drawn = texture(mac, vec2(x.mul(1 / 2.3), along.mul(1 / 37)).add(shade.mul(0.21))), scored = texture(mac, vec2(x.mul(0.93), along.mul(1 / 13)).add(shade.mul(0.4))).b;
  const rust = clamp(oneMinus(smoothstep(0.1, 0.24, rim.add(crisp.mul(0.9)))).mul(0.85).add(smoothstep(0.55, 0.62, wide.g.mul(0.5).add(mid.r.mul(0.5)).add(crisp.mul(0.5))).mul(0.6)), 0, 1), worn = smoothstep(0.5, 0.62, drawn.r.add(crisp.mul(0.6))).mul(oneMinus(abs(across).mul(0.55))).mul(oneMinus(rust.mul(0.8))), scratch = smoothstep(0.83, 0.93, scored).mul(oneMinus(smoothstep(0.03, 0.16, foot))).mul(oneMinus(rust));
  // (tread pattern: lozenges a hand long, turned by turns. Only close by, from afar it is the mean of itself)
  const g2 = vec2(x, along).div(0.17), turn = mod(floor(g2.x).add(floor(g2.y)), 2), q = fract(g2).sub(0.5), a45 = q.x.add(q.y).mul(0.7071), b45 = q.x.sub(q.y).mul(0.7071), thin = mix(b45, a45, turn), tread = oneMinus(smoothstep(0.7, 1, length(vec2(mix(a45, b45, turn).div(0.43), thin.div(0.12))))).mul(oneMinus(smoothstep(0.03, 0.13, foot)));
  const bolt = oneMinus(smoothstep(0.028, 0.042, length(vec2(rimX.sub(0.16), rimY.sub(0.16))))).mul(near), dust = smoothstep(0.53, 0.61, mid.g.mul(0.58).add(wide.r.mul(0.42)).add(crisp.mul(0.62))).mul(0.72).mul(oneMinus(tread.mul(0.6)));
  const steel = mix(mix(vec3(0.112, 0.107, 0.099), vec3(0.128, 0.081, 0.055), rust), vec3(0.245, 0.236, 0.22), worn.mul(0.34).add(tread.mul(0.2)).add(scratch.mul(0.4))).mul(shade.mul(0.13).add(0.86).add(grain.g.mul(0.28))), lies = plate.mul(oneMinus(dust));
  col = mix(col, mix(steel, vec3(0.05, 0.042, 0.036), bolt.mul(0.6)).mul(oneMinus(soaked.mul(0.22))), lies); col = mix(col, vec3(0.017, 0.015, 0.012), lift.mul(oneMinus(smoothstep(0.0, 0.026, rim))).mul(0.85)); // (the gap between two plates)
  rough = mix(rough, mix(mix(float(0.6), float(0.4), max(worn, scratch)), float(0.84), rust).add(grain.r.sub(0.5).mul(0.2)).sub(wet.mul(0.2)), lies); metal = mix(metal, mix(float(0.86), float(0.3), rust), lies);
  tilt = mix(tilt, small.rg.sub(0.5).mul(0.09).add(grain.rg.sub(0.5).mul(rust.mul(0.34).add(0.1)).mul(near)).add(vec2(hash(id.add(5.3)).sub(0.5), hash(id.add(8.9)).sub(0.5)).mul(0.035)).add(vec2(smoothstep(0.05, 0.012, left).sub(smoothstep(0.05, 0.012, right)), smoothstep(0.05, 0.012, near1).sub(smoothstep(0.05, 0.012, far))).mul(0.24)).add(mix(vec2(0.7071, -0.7071), vec2(0.7071, 0.7071), turn).mul(clamp(thin.mul(9), -1, 1)).mul(tread).mul(0.3)), lies);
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
