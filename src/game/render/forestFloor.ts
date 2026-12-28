// ===== The floor of the rain forest (plan step 2O, Baroonda) =====
// The road is a path that the forest wants back: trodden clay in the middle, dark and damp where the racers press it, leaves blown to the edges,
// moss on what nobody touches, roots that creep in from both sides, small pools that never dry out. Everything comes from the noise of the
// land and the metres of the road. No picture of its own: the ground needs its room for textures.
import * as TSLmod from 'three/tsl';
import { macroTexture } from '../textures';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { abs, clamp, dot, float, floor, fract, fwidth, max, mix, oneMinus, sin, smoothstep, texture, vec2, vec3 } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

const hash = (p: N): N => fract(sin(dot(p, vec2(127.1, 311.7))).mul(43758.5453));
/** Size of a fallen leaf (m) and the colours it can have: fresh brown, ochre, wine, half rotten (linear). */
export const LEAF = 0.19;
export const LITTER: readonly (readonly [number, number, number])[] = [[0.115, 0.062, 0.028], [0.17, 0.112, 0.04], [0.09, 0.034, 0.022], [0.05, 0.036, 0.022]];
export const MOSS: readonly [number, number, number] = [0.052, 0.074, 0.017];

/** Leaves of the last weeks: single ones close to the eye, further away the mean of all of them. */
export function litter(P: N): { col: N; edge: N; tilt: N } {
  const foot = max(fwidth(P.x), fwidth(P.y)), near = oneMinus(smoothstep(0.03, 0.12, foot)), mac = macroTexture(), soft = texture(mac, P.mul(1 / 2.7)).rg;
  const lay = (k: number, dx: number): { c: N; rim: N; lean: N } => { const q = P.mul(k / LEAF).add(soft.mul(1.3)).add(dx), id = floor(q), f = fract(q).sub(0.5), h = hash(id), a = h.mul(6.2832), u = f.x.mul(sin(a.add(1.5708))).add(f.y.mul(sin(a))), v = f.y.mul(sin(a.add(1.5708))).sub(f.x.mul(sin(a))), d = abs(v).mul(2.3).add(u.mul(u).mul(3.2)); const h2 = hash(id.add(7.7)); return { c: mix(mix(vec3(...LITTER[0]), vec3(...LITTER[1]), smoothstep(0.3, 0.55, h2)), mix(vec3(...LITTER[2]), vec3(...LITTER[3]), smoothstep(0.75, 0.9, h2)), smoothstep(0.55, 0.72, h2)).mul(h.mul(0.5).add(0.72)), rim: oneMinus(smoothstep(0.62, 0.9, d)), lean: vec2(sin(a), sin(a.add(1.5708))).mul(v) }; };
  const a = lay(1, 0), b = lay(1.31, 13.7), one = mix(mix(vec3(...LITTER[3]).mul(0.62), b.c, b.rim), a.c, a.rim), mean = vec3(0.092, 0.057, 0.028).mul(soft.x.mul(0.6).add(0.7));
  return { col: mix(mean, one, near), edge: a.rim, tilt: a.lean.mul(a.rim).mul(near).mul(0.9) };
}

/** What lies on the loose grounds of this world (`m` = how much of it is covered): litter in drifts, moss where it is quiet. */
export function forestCover(P: N): { m: N; col: N } {
  const mac = macroTexture(), wide = texture(mac, P.mul(1 / 61).add(0.23)), mid = texture(mac, P.mul(1 / 14).add(0.57)), leaves = litter(P), green = smoothstep(0.52, 0.68, wide.g.mul(0.55).add(mid.b.mul(0.45)));
  return { m: smoothstep(0.42, 0.64, wide.r.mul(0.5).add(mid.g.mul(0.34)).add(mid.r.mul(0.16))).mul(0.86).add(0.06), col: mix(leaves.col, vec3(...MOSS).mul(mid.r.mul(0.8).add(0.55)), green.mul(0.8)) };
}

/** `P` = metres in the world, `across` = −1 … 1 from edge to edge, `half` = half the width of the road, `along` = metres along it. */
export function forestPan(P: N, across: N, half: number, along: N): { col: N; tilt: N; rough: N; metal: N } {
  void half;
  const mac = macroTexture(), foot = max(fwidth(P.x), fwidth(P.y)), near = oneMinus(smoothstep(0.02, 0.14, foot)), wide = texture(mac, P.mul(1 / 67)), mid = texture(mac, P.mul(1 / 15.3).add(0.29)), small = texture(mac, P.mul(1 / 3.7).add(0.61)), out = abs(across).add(wide.g.sub(0.5).mul(0.42)).add(mid.r.sub(0.5).mul(0.24));
  // ---- clay: pressed smooth and dark where the field runs, crumbly and paler beside it
  const track = texture(mac, vec2(across.mul(0.8).add(0.37), along.mul(1 / 160))).r, pressed = oneMinus(smoothstep(0.2, 0.62, out)).mul(smoothstep(0.34, 0.62, track.mul(0.7).add(0.22)));
  let col: N = mix(vec3(0.046, 0.031, 0.0195), vec3(0.122, 0.085, 0.053), clamp(mid.g.mul(0.5).add(small.r.mul(0.42)).add(wide.r.mul(0.24)).sub(0.1), 0, 1)).mul(oneMinus(pressed.mul(0.3))), rough: N = float(0.9).sub(small.g.mul(0.12)).sub(pressed.mul(0.24));
  let tilt: N = small.rg.sub(0.5).mul(near.mul(0.42).add(0.06)).mul(oneMinus(pressed.mul(0.5))).add(mid.rb.sub(0.5).mul(0.1));
  // ---- moss, then leaves over it: both thicken towards the edges
  const quiet = smoothstep(0.42, 0.86, out), moss = smoothstep(0.5, 0.66, wide.b.mul(0.3).add(mid.b.mul(0.42)).add(small.g.mul(0.16)).add(quiet.mul(0.2))).mul(quiet).toVar(); col = mix(col, vec3(...MOSS).mul(small.r.mul(0.9).add(0.5)), moss.mul(0.9)); rough = mix(rough, float(0.97), moss);
  const leaves = litter(P), fallen = smoothstep(0.42, 0.66, quiet.mul(0.4).add(mid.g.mul(0.3)).add(wide.r.mul(0.28)).add(small.b.mul(0.16)).sub(pressed.mul(0.2))).toVar(); col = mix(col, leaves.col, fallen.mul(0.94)); rough = mix(rough, float(0.78), fallen); tilt = mix(tilt, leaves.tilt.add(small.rg.sub(0.5).mul(0.12)), fallen.mul(0.85));
  // ---- roots: ridges of the noise, thick at the edge, thin towards the middle, worn bright on top
  const bent = P.add(mid.rg.sub(0.5).mul(5)), at = (d: N): N => texture(mac, bent.add(d).mul(1 / 21)).b, r0 = at(vec2(0)), span = smoothstep(0.34, 0.78, out), root = smoothstep(oneMinus(span.mul(0.16)).sub(0.06), oneMinus(span.mul(0.16)).add(0.03), r0).mul(span).toVar(), side = vec2(r0.sub(at(vec2(0.22, 0))), r0.sub(at(vec2(0, 0.22))));
  col = mix(col, mix(vec3(0.06, 0.044, 0.029), vec3(0.17, 0.132, 0.092), smoothstep(0.35, 0.9, root).mul(small.g)), root.mul(0.92)); rough = mix(rough, float(0.72), root); tilt = tilt.add(side.mul(root).mul(9).clamp(-0.9, 0.9));
  // ---- pools: black water with leaves at its rim
  const low = wide.g.mul(0.5).add(mid.r.mul(0.36)).add(small.r.mul(0.12)).add(pressed.mul(0.06)), damp = smoothstep(0.53, 0.63, low), pool = smoothstep(0.625, 0.65, low).mul(oneMinus(root)).toVar(); col = col.mul(oneMinus(damp.mul(0.42))); rough = rough.sub(damp.mul(0.3)); col = mix(col, vec3(0.008, 0.0085, 0.006), pool.mul(0.92)); rough = mix(rough, float(0.05), pool); tilt = tilt.mul(oneMinus(pool.mul(0.985)));
  return { col, tilt, rough: clamp(rough, 0.05, 1), metal: float(0) };
}
