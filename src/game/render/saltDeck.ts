// ===== What the road of the Methan-Derby is made of (step 2MR, 2026-12-30) =====
// It had the crust, the oil and the plates of the other course of its world. Here one flies over a dried lake: clay that has cracked into fields as wide as a hut, salt that has
// grown out of the cracks and stands along them as low ridges, wet mud where gas keeps it from drying, and polished tracks where the jets pass. Shapes and colours are our own.
import * as TSLmod from 'three/tsl';
import { macroTexture } from '../textures';
import type { Pan } from './quayDeck';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
const { abs, clamp, dot, float, floor, fract, fwidth, length, max, min, mix, oneMinus, sin, smoothstep, texture, vec2, vec3 } = TSLmod as N;
const roll = (c: N, k: number): N => fract(sin(dot(fract(c.div(97)).mul(97), vec2(12.9898 + k, 78.233))).mul(43758.5453));

/** Fields of cracked clay: metres to the nearest crack and a number for the field. Nine neighbours are asked, the nearest two decide. */
function fields(P: N, size: number): { edge: N; id: N } {
  const p = P.div(size), c = floor(p), f = fract(p); let a: N = float(9), b: N = float(9), id: N = float(0);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const o = vec2(i, j), q = c.add(o), d = length(o.add(vec2(roll(q, 0), roll(q, 3.7))).sub(f)), near = d.lessThan(a); b = near.select(a, min(b, d)); id = near.select(roll(q, 9.1), id); a = min(a, d); }
  return { edge: b.sub(a).mul(size * 0.5), id };
}

/** `P` metres in the world, `across` -1 … 1 over the lane, `half` its half width, `along` metres on the way, `ground` = land beside it (no tracks) */
export function saltPan(P: N, across: N, half: number, along: N, ground = false): Pan {
  void half; void along;
  const mac = macroTexture(), foot = max(fwidth(P.x), fwidth(P.y)), near = oneMinus(smoothstep(0.035, 0.22, foot)), here = oneMinus(smoothstep(0.25, 1.4, foot)), wide = texture(mac, P.mul(1 / 83)), mid = texture(mac, P.mul(1 / 15.7).add(0.41)), small = texture(mac, P.mul(1 / 3.4).add(0.19)), hair = texture(mac, P.mul(1 / 1.3).add(0.6));
  const warp = P.add(mid.rg.sub(0.5).mul(2.4)).add(small.rg.sub(0.5).mul(0.5)), { edge, id } = fields(warp, 6.8), fine = fields(warp.add(31), 1.35), soft = max(foot.mul(0.9), 0.02), crack = oneMinus(smoothstep(float(0.04), float(0.04).add(soft), edge)).mul(here), hairs = oneMinus(smoothstep(0.012, 0.05, fine.edge)).mul(near).mul(smoothstep(0.35, 0.6, mid.b));
  // ---- clay: every field dried in its own tone, its rim curls up a little
  let col: N = mix(vec3(0.205, 0.19, 0.158), vec3(0.4, 0.375, 0.318), clamp(id.mul(0.42).mul(here).add(wide.r.mul(0.34)).add(mid.g.mul(0.32)).add(small.r.mul(0.16)).sub(0.06), 0, 1)), rough: N = float(0.88).sub(small.g.mul(0.12)), tilt: N = small.rg.sub(0.5).mul(near.mul(0.26).add(0.04)).add(vec2(id, fract(id.mul(7.3))).sub(0.5).mul(here).mul(0.06));
  const lane = ground ? float(0) : smoothstep(0.46, 0.07, abs(abs(across).sub(0.32))).mul(mid.b.mul(0.5).add(0.55)), curl = smoothstep(0.75, 0.12, edge).mul(here); col = col.mul(curl.mul(0.14).add(1)); col = col.mul(oneMinus(hairs.mul(0.42)));
  // ---- salt: ridges along the cracks, blooms where the ground was wet for long, thin in the tracks
  const ridge = smoothstep(0.62, 0.1, edge.add(small.b.sub(0.5).mul(0.34))).mul(smoothstep(0.34, 0.6, wide.b.mul(0.5).add(mid.r.mul(0.55)))), bloom = smoothstep(0.54, 0.72, wide.g.mul(0.52).add(mid.g.mul(0.36)).add(small.r.mul(0.18))), edges = ground ? float(0) : smoothstep(0.7, 1.03, abs(across).add(mid.r.sub(0.5).mul(0.42))), salt = clamp(max(ridge.mul(0.9), bloom.mul(0.8)).add(edges.mul(0.72)).mul(oneMinus(lane.mul(0.62))), 0, 1);
  col = mix(col, mix(vec3(0.53, 0.505, 0.44), vec3(0.735, 0.715, 0.655), hair.r.mul(0.5).add(small.g.mul(0.5))), salt.mul(0.93)); rough = mix(rough, float(0.7), salt); tilt = mix(tilt, hair.rg.sub(0.5).mul(near).mul(0.5).add(small.rg.sub(0.5).mul(0.12)), salt.mul(0.8));
  // ---- the crack itself, dark, half filled where salt has grown
  col = mix(col, vec3(0.07, 0.062, 0.05), crack.mul(oneMinus(salt.mul(0.45)))); rough = mix(rough, float(0.9), crack);
  // ---- wet mud over the vents: dark, smooth, with rings that rising bubbles have left
  const wet = smoothstep(0.6, 0.7, wide.r.mul(0.5).add(mid.b.mul(0.42)).add(small.g.mul(0.1))).mul(oneMinus(edges)), ring = sin(length(fract(P.div(5.3).add(mid.rg.mul(0.3))).sub(0.5)).mul(44)); col = mix(col, vec3(0.098, 0.09, 0.074), wet.mul(0.9)); rough = mix(rough, float(0.17).add(small.r.mul(0.16)), wet); tilt = mix(tilt, vec2(ring.mul(0.05).mul(near), small.r.sub(0.5).mul(0.05)), wet);
  col = col.mul(oneMinus(lane.mul(0.2))); rough = rough.sub(lane.mul(oneMinus(wet)).mul(0.15));
  return { col, tilt, rough: clamp(rough, 0.12, 1), metal: float(0) };
}
