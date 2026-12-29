// ===== What the road of the ocean world is made of (steps 2P, 2PA, 2PB, 2026-12-29) =====
// It was a street of black slabs with a yellow line. On the Küstenlauf it is a row of pontoons now: planks bleached by salt, some decks cast of shell lime, copper
// lips where one float meets the next, and the sea comes up through the joints. On the Hufeisenriff one drives on the reef itself: worn limestone with the rings of
// old corals in it and pools that the last wave has left. Both follow the lane, so a joint lies square to the way one flies. Shapes and colours are our own.
import * as TSLmod from 'three/tsl';
import { macroTexture } from '../textures';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
const { abs, clamp, float, floor, fract, fwidth, length, max, mix, oneMinus, sin, smoothstep, texture, vec2, vec3 } = TSLmod as N;
export interface Pan { col: N; tilt: N; rough: N; metal: N }

/** a number for every plank; the count starts again after 613 of them, a sine of large numbers has no digits left */
const pick = (v: N, k: number): N => fract(sin(fract(v.div(613)).mul(613).mul(12.9898 + k * 7.13).add(k * 3.7)).mul(43758.5453));

/** `P` metres in the world, `across` -1 … 1 over the lane, `half` its half width, `along` metres on the way */
export function quayPan(P: N, across: N, half: number, along: N): Pan {
  const mac = macroTexture(), foot = max(fwidth(P.x), fwidth(P.y)), near = oneMinus(smoothstep(0.035, 0.2, foot)), here = oneMinus(smoothstep(0.16, 0.9, foot));
  const wide = texture(mac, P.mul(1 / 71)), mid = texture(mac, P.mul(1 / 13.7).add(0.31)), small = texture(mac, P.mul(1 / 3.1).add(0.17)), lat = across.mul(half), SEC = 10.4, PL = 0.52, BAY = 7.4;
  const sec = floor(along.div(SEC)), joint = float(SEC / 2).sub(abs(fract(along.div(SEC)).sub(0.5)).mul(SEC)), bay = floor(lat.div(BAY)), side = float(BAY / 2).sub(abs(fract(lat.div(BAY)).sub(0.5)).mul(BAY));
  // ---- planks lie across the way, some floats have a deck of shell lime instead
  const plank = floor(along.div(PL)), tone = pick(plank.add(bay.mul(57)), 2), gap = smoothstep(0.84, 0.97, abs(fract(along.div(PL)).sub(0.5)).mul(2)), grain = texture(mac, vec2(lat.mul(0.13).add(tone.mul(9)), along.mul(1.7))).r, cast = smoothstep(0.66, 0.67, pick(sec.add(bay.mul(31)), 5));
  const wood = mix(vec3(0.125, 0.112, 0.092), vec3(0.335, 0.31, 0.262), clamp(mix(float(0.5), tone, here).mul(0.55).add(grain.mul(0.5)).add(mid.r.sub(0.5).mul(0.35)), 0, 1)).mul(oneMinus(gap.mul(near).mul(0.78)));
  const lime = mix(vec3(0.3, 0.272, 0.226), vec3(0.47, 0.435, 0.37), clamp(mid.g.mul(0.6).add(small.r.mul(0.5)).sub(0.05), 0, 1)).mul(oneMinus(smoothstep(0.62, 0.7, small.b).mul(near).mul(0.35))); // (bits of shell lie in it as darker crumbs)
  let col: N = mix(wood, lime, cast), rough: N = mix(float(0.86), float(0.72), cast).sub(small.g.mul(0.1)), metal: N = float(0), tilt: N = small.rg.sub(0.5).mul(near.mul(0.16).add(0.03)).add(vec2(pick(plank, 7), pick(plank, 9)).sub(0.5).mul(oneMinus(cast)).mul(here).mul(0.06));
  // ---- the joints: a slot in which one sees the water, on both sides a lip of copper gone green
  const slot = smoothstep(0.15, 0.09, joint), lip = smoothstep(0.42, 0.37, joint).mul(oneMinus(slot)), seam = smoothstep(0.085, 0.05, side).mul(oneMinus(lip)), bolt = smoothstep(0.075, 0.05, length(vec2(fract(lat.div(0.9)).sub(0.5).mul(0.9), joint.sub(0.27)))).mul(near), green = smoothstep(0.42, 0.62, mid.b.mul(0.6).add(small.r.mul(0.4)));
  col = mix(col, mix(vec3(0.2, 0.108, 0.06), vec3(0.105, 0.165, 0.138), green), lip.mul(0.92)); rough = mix(rough, float(0.46).add(green.mul(0.22)), lip); metal = lip.mul(oneMinus(green)).mul(0.85); col = mix(col, vec3(0.34, 0.22, 0.13), bolt.mul(lip)); col = mix(col, vec3(0.006, 0.016, 0.018), max(slot, seam.mul(near).mul(0.8)));
  // ---- salt, weed at the edges, and what the last wave has left
  const out = abs(across).add(mid.r.sub(0.5).mul(0.3)), salt = smoothstep(0.56, 0.74, mid.b.mul(0.58).add(small.g.mul(0.42))).mul(oneMinus(lip)), weed = smoothstep(0.8, 1.04, out); col = mix(col, vec3(0.5, 0.485, 0.45), salt.mul(0.32)); col = mix(col, mix(vec3(0.026, 0.038, 0.014), vec3(0.085, 0.092, 0.036), small.r), weed.mul(0.8)); rough = mix(rough, float(0.62), weed);
  const low = wide.g.mul(0.5).add(mid.g.mul(0.34)).add(small.r.mul(0.13)).add(smoothstep(1.6, 0, joint).mul(0.07)).add(weed.mul(0.05)), damp = smoothstep(0.5, 0.6, low), pool = smoothstep(0.595, 0.625, low).mul(oneMinus(slot)); col = col.mul(oneMinus(damp.mul(0.46))); rough = mix(rough, float(0.3), damp); rough = mix(rough, float(0.045), pool); col = mix(col, col.mul(0.55).add(vec3(0, 0.004, 0.005)), pool); tilt = tilt.mul(oneMinus(pool.mul(0.95))); metal = metal.mul(oneMinus(pool));
  return { col, tilt, rough: clamp(rough, 0.045, 1), metal };
}

/** The platform the sea has cut into the chalk: pale, jointed in long cracks, nodules of flint in it, pools with weed in the hollows. */
export function chalkPan(P: N): Pan {
  const mac = macroTexture(), foot = max(fwidth(P.x), fwidth(P.y)), near = oneMinus(smoothstep(0.03, 0.18, foot)), wide = texture(mac, P.mul(1 / 67)), mid = texture(mac, P.mul(1 / 13.3).add(0.41)), small = texture(mac, P.mul(1 / 2.9).add(0.13));
  let col: N = mix(vec3(0.215, 0.2, 0.17), vec3(0.52, 0.5, 0.445), clamp(mid.r.mul(0.6).add(small.g.mul(0.4)).add(wide.r.sub(0.5).mul(0.45)).sub(0.03), 0, 1)), rough: N = float(0.9).sub(small.r.mul(0.1)), tilt: N = small.rg.sub(0.5).mul(near.mul(0.42).add(0.06)).add(mid.rb.sub(0.5).mul(0.14));
  const bent = P.add(mid.rg.sub(0.5).mul(7)), crack = (q: N, s: number): N => smoothstep(0.035, 0.008, abs(texture(mac, q.mul(1 / s)).r.sub(0.5))), joints = max(crack(bent.mul(vec2(1, 0.55)), 41), crack(bent.yx.mul(vec2(1, 0.6)).add(9), 33).mul(0.8)); col = col.mul(oneMinus(joints.mul(0.62))); rough = mix(rough, float(0.95), joints);
  const flint = smoothstep(0.655, 0.685, small.b.mul(0.62).add(mid.g.mul(0.38))).mul(near); col = mix(col, vec3(0.045, 0.045, 0.047), flint.mul(0.9)); rough = mix(rough, float(0.34), flint);
  const low = wide.g.mul(0.46).add(mid.b.mul(0.38)).add(small.g.mul(0.12)).add(joints.mul(0.05)), damp = smoothstep(0.49, 0.58, low), pool = smoothstep(0.585, 0.605, low), deep = smoothstep(0.61, 0.7, low), weed = damp.mul(oneMinus(pool)).mul(smoothstep(0.45, 0.6, small.r)); col = col.mul(oneMinus(damp.mul(0.36))); col = mix(col, vec3(0.05, 0.066, 0.022), weed.mul(0.6)); rough = mix(rough, float(0.36), damp); col = mix(col, mix(col.mul(vec3(0.6, 0.92, 0.88)), vec3(0.014, 0.09, 0.09), deep), pool); rough = mix(rough, float(0.04), pool); tilt = tilt.mul(oneMinus(pool.mul(0.96)));
  return { col, tilt, rough: clamp(rough, 0.04, 1), metal: float(0) };
}

export function reefPan(P: N, across: N, half: number, along: N): Pan {
  void half; void along; const mac = macroTexture(), foot = max(fwidth(P.x), fwidth(P.y)), near = oneMinus(smoothstep(0.03, 0.18, foot)), wide = texture(mac, P.mul(1 / 63)), mid = texture(mac, P.mul(1 / 12.1).add(0.23)), small = texture(mac, P.mul(1 / 2.7).add(0.57));
  let col: N = mix(vec3(0.225, 0.188, 0.15), vec3(0.56, 0.49, 0.405), clamp(mid.r.mul(0.6).add(small.g.mul(0.42)).add(wide.r.sub(0.5).mul(0.4)).sub(0.04), 0, 1)), rough: N = float(0.88).sub(small.r.mul(0.12)), tilt: N = small.rg.sub(0.5).mul(near.mul(0.5).add(0.07)).add(mid.rb.sub(0.5).mul(0.12));
  // ---- the rings of corals that the road has ground flat: one in most cells of a bent grid, each of another size and colour
  const Q = P.add(mid.rg.sub(0.5).mul(1.6)).div(2.6), cell = floor(Q), id = cell.x.add(cell.y.mul(37)), c = vec2(pick(id, 1), pick(id, 2)).sub(0.5).mul(0.42).add(0.5), r = length(fract(Q).sub(c)), R = pick(id, 3).mul(0.2).add(0.14), inside = oneMinus(smoothstep(R.sub(0.02), R, r)).mul(smoothstep(0.32, 0.34, pick(id, 4))).mul(near), rays = sin(r.mul(95)).mul(0.5).add(0.5), hue = pick(id, 6);
  const coral = mix(mix(vec3(0.46, 0.31, 0.24), vec3(0.44, 0.36, 0.2), smoothstep(0.35, 0.4, hue)), vec3(0.5, 0.47, 0.4), smoothstep(0.7, 0.75, hue)); col = mix(col, coral.mul(rays.mul(0.4).add(0.62)), inside.mul(0.75)); col = col.mul(oneMinus(smoothstep(0.035, 0, abs(r.sub(R))).mul(inside).mul(0.5)));
  // ---- crusts of weed at the edges, then the pools: shallow, clear, turquoise where they are deeper
  const out = abs(across).add(mid.g.sub(0.5).mul(0.4)), weed = smoothstep(0.74, 1.02, out); col = mix(col, mix(vec3(0.07, 0.05, 0.05), vec3(0.16, 0.085, 0.07), small.r), weed.mul(0.7));
  const low = wide.g.mul(0.46).add(mid.b.mul(0.38)).add(small.g.mul(0.12)).add(weed.mul(0.04)), damp = smoothstep(0.5, 0.58, low), pool = smoothstep(0.585, 0.605, low), deep = smoothstep(0.61, 0.7, low); col = col.mul(oneMinus(damp.mul(0.36))); rough = mix(rough, float(0.4), damp); col = mix(col, mix(col.mul(vec3(0.62, 0.95, 0.9)), vec3(0.012, 0.085, 0.085), deep), pool); rough = mix(rough, float(0.04), pool); tilt = tilt.mul(oneMinus(pool.mul(0.96)));
  return { col, tilt, rough: clamp(rough, 0.04, 1), metal: float(0) };
}
