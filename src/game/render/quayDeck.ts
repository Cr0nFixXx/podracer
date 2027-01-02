// ===== What the road of the ocean world is made of (steps 2P, 2PA, 2PB, 2026-12-29) =====
// (2PJ, 2027-01-02, Issue #71: planks, shell lime and rings of bright corals looked like a holiday pier.) On the Küstenlauf one drives over the lids of the pressure works:
// armour plates of dark composite, some of bare ceramic, bronze lips where one caisson meets the next, and the sea comes up through the joints. On the Hufeisenriff one drives
// on the reef itself: dark, worn stone and pools that the last wave has left. Both follow the lane, so a joint lies square to the way one flies. Shapes and colours are our own.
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
  const wide = texture(mac, P.mul(1 / 71)), mid = texture(mac, P.mul(1 / 13.7).add(0.31)), small = texture(mac, P.mul(1 / 3.1).add(0.17)), lat = across.mul(half), SEC = 10.4, PL = 2.6, BAY = 7.4;
  const sec = floor(along.div(SEC)), joint = float(SEC / 2).sub(abs(fract(along.div(SEC)).sub(0.5)).mul(SEC)), bay = floor(lat.div(BAY)), side = float(BAY / 2).sub(abs(fract(lat.div(BAY)).sub(0.5)).mul(BAY));
  // ---- plates lie across the way, some caissons have a lid of ceramic instead
  const plank = floor(along.div(PL)), tone = pick(plank.add(bay.mul(57)), 2), gap = smoothstep(0.955, 0.985, abs(fract(along.div(PL)).sub(0.5)).mul(2)), grain = texture(mac, vec2(lat.mul(0.9).add(tone.mul(9)), along.mul(0.34))).r, cast = smoothstep(0.66, 0.67, pick(sec.add(bay.mul(31)), 5));
  const wood = mix(vec3(0.048, 0.056, 0.061), vec3(0.138, 0.153, 0.162), clamp(mix(float(0.5), tone, here).mul(0.55).add(grain.mul(0.5)).add(mid.r.sub(0.5).mul(0.35)), 0, 1)).mul(oneMinus(gap.mul(near).mul(0.78)));
  const lime = mix(vec3(0.082, 0.094, 0.1), vec3(0.185, 0.203, 0.212), clamp(mid.g.mul(0.6).add(small.r.mul(0.5)).sub(0.05), 0, 1)).mul(oneMinus(smoothstep(0.62, 0.7, small.b).mul(near).mul(0.35))); // (worn through to the darker core)
  let col: N = mix(wood, lime, cast), rough: N = mix(float(0.62), float(0.5), cast).sub(small.g.mul(0.12)), metal: N = oneMinus(cast).mul(0.25), tilt: N = small.rg.sub(0.5).mul(near.mul(0.16).add(0.03)).add(vec2(pick(plank, 7), pick(plank, 9)).sub(0.5).mul(oneMinus(cast)).mul(here).mul(0.06));
  // ---- the joints: a slot in which one sees the water, on both sides a lip of dark bronze
  const slot = smoothstep(0.15, 0.09, joint), lip = smoothstep(0.42, 0.37, joint).mul(oneMinus(slot)), seam = smoothstep(0.085, 0.05, side).mul(oneMinus(lip)), bolt = smoothstep(0.075, 0.05, length(vec2(fract(lat.div(0.9)).sub(0.5).mul(0.9), joint.sub(0.27)))).mul(near), green = smoothstep(0.42, 0.62, mid.b.mul(0.6).add(small.r.mul(0.4)));
  col = mix(col, mix(vec3(0.098, 0.072, 0.05), vec3(0.052, 0.066, 0.064), green), lip.mul(0.92)); rough = mix(rough, float(0.46).add(green.mul(0.22)), lip); metal = lip.mul(oneMinus(green)).mul(0.85); col = mix(col, vec3(0.2, 0.17, 0.14), bolt.mul(lip)); col = mix(col, vec3(0.006, 0.016, 0.018), max(slot, seam.mul(near).mul(0.8)));
  // ---- salt, weed at the edges, and what the last wave has left
  const out = abs(across).add(mid.r.sub(0.5).mul(0.3)), salt = smoothstep(0.56, 0.74, mid.b.mul(0.58).add(small.g.mul(0.42))).mul(oneMinus(lip)), weed = smoothstep(0.8, 1.04, out); col = mix(col, vec3(0.34, 0.35, 0.345), salt.mul(0.24)); col = mix(col, mix(vec3(0.018, 0.024, 0.018), vec3(0.05, 0.058, 0.044), small.r), weed.mul(0.8)); rough = mix(rough, float(0.62), weed);
  const low = wide.g.mul(0.5).add(mid.g.mul(0.34)).add(small.r.mul(0.13)).add(smoothstep(1.6, 0, joint).mul(0.07)).add(weed.mul(0.05)), damp = smoothstep(0.5, 0.6, low), pool = smoothstep(0.595, 0.625, low).mul(oneMinus(slot)); col = col.mul(oneMinus(damp.mul(0.46))); rough = mix(rough, float(0.3), damp); rough = mix(rough, float(0.045), pool); col = mix(col, col.mul(0.55).add(vec3(0, 0.004, 0.005)), pool); tilt = tilt.mul(oneMinus(pool.mul(0.95))); metal = metal.mul(oneMinus(pool));
  return { col, tilt, rough: clamp(rough, 0.045, 1), metal };
}

/** The platform the sea has cut into the slate: dark, jointed in long cracks, nodules of flint in it, pools with weed in the hollows. */
export function chalkPan(P: N): Pan {
  const mac = macroTexture(), foot = max(fwidth(P.x), fwidth(P.y)), near = oneMinus(smoothstep(0.03, 0.18, foot)), wide = texture(mac, P.mul(1 / 67)), mid = texture(mac, P.mul(1 / 13.3).add(0.41)), small = texture(mac, P.mul(1 / 2.9).add(0.13));
  let col: N = mix(vec3(0.046, 0.053, 0.057), vec3(0.15, 0.164, 0.172), clamp(mid.r.mul(0.6).add(small.g.mul(0.4)).add(wide.r.sub(0.5).mul(0.45)).sub(0.03), 0, 1)), rough: N = float(0.9).sub(small.r.mul(0.1)), tilt: N = small.rg.sub(0.5).mul(near.mul(0.42).add(0.06)).add(mid.rb.sub(0.5).mul(0.14));
  const bent = P.add(mid.rg.sub(0.5).mul(7)), crack = (q: N, s: number): N => smoothstep(0.035, 0.008, abs(texture(mac, q.mul(1 / s)).r.sub(0.5))), joints = max(crack(bent.mul(vec2(1, 0.55)), 41), crack(bent.yx.mul(vec2(1, 0.6)).add(9), 33).mul(0.8)); col = col.mul(oneMinus(joints.mul(0.62))); rough = mix(rough, float(0.95), joints);
  const flint = smoothstep(0.655, 0.685, small.b.mul(0.62).add(mid.g.mul(0.38))).mul(near); col = mix(col, vec3(0.045, 0.045, 0.047), flint.mul(0.9)); rough = mix(rough, float(0.34), flint);
  const low = wide.g.mul(0.46).add(mid.b.mul(0.38)).add(small.g.mul(0.12)).add(joints.mul(0.05)), damp = smoothstep(0.49, 0.58, low), pool = smoothstep(0.585, 0.605, low), deep = smoothstep(0.61, 0.7, low), weed = damp.mul(oneMinus(pool)).mul(smoothstep(0.45, 0.6, small.r)); col = col.mul(oneMinus(damp.mul(0.36))); col = mix(col, vec3(0.026, 0.034, 0.024), weed.mul(0.6)); rough = mix(rough, float(0.36), damp); col = mix(col, mix(col.mul(vec3(0.6, 0.74, 0.76)), vec3(0.006, 0.021, 0.027), deep), pool); rough = mix(rough, float(0.04), pool); tilt = tilt.mul(oneMinus(pool.mul(0.96)));
  return { col, tilt, rough: clamp(rough, 0.04, 1), metal: float(0) };
}

export function reefPan(P: N, across: N, half: number, along: N): Pan {
  void half; void along; const mac = macroTexture(), foot = max(fwidth(P.x), fwidth(P.y)), near = oneMinus(smoothstep(0.03, 0.18, foot)), wide = texture(mac, P.mul(1 / 63)), mid = texture(mac, P.mul(1 / 12.1).add(0.23)), small = texture(mac, P.mul(1 / 2.7).add(0.57));
  let col: N = mix(vec3(0.044, 0.05, 0.052), vec3(0.158, 0.168, 0.17), clamp(mid.r.mul(0.6).add(small.g.mul(0.42)).add(wide.r.sub(0.5).mul(0.4)).sub(0.04), 0, 1)), rough: N = float(0.88).sub(small.r.mul(0.12)), tilt: N = small.rg.sub(0.5).mul(near.mul(0.5).add(0.07)).add(mid.rb.sub(0.5).mul(0.12));
  // ---- crusts of weed at the edges, then the pools: shallow, clear, black where they are deeper
  const out = abs(across).add(mid.g.sub(0.5).mul(0.4)), weed = smoothstep(0.74, 1.02, out); col = mix(col, mix(vec3(0.02, 0.026, 0.022), vec3(0.058, 0.064, 0.05), small.r), weed.mul(0.7));
  const low = wide.g.mul(0.46).add(mid.b.mul(0.38)).add(small.g.mul(0.12)).add(weed.mul(0.04)), damp = smoothstep(0.5, 0.58, low), pool = smoothstep(0.585, 0.605, low), deep = smoothstep(0.61, 0.7, low); col = col.mul(oneMinus(damp.mul(0.36))); rough = mix(rough, float(0.4), damp); col = mix(col, mix(col.mul(vec3(0.62, 0.76, 0.78)), vec3(0.006, 0.02, 0.026), deep), pool); rough = mix(rough, float(0.04), pool); tilt = tilt.mul(oneMinus(pool.mul(0.96)));
  return { col, tilt, rough: clamp(rough, 0.04, 1), metal: float(0) };
}
