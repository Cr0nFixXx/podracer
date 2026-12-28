// ===== The floor of the rain forest (plan step 2O, Baroonda) =====
// The road is a path that the forest wants back: trodden clay in the middle, dark and damp where the racers press it, leaves blown to the edges,
// moss on what nobody touches, roots that creep in from both sides, small pools that never dry out. Everything comes from the noise of the
// land and the metres of the road. No picture of its own: the ground needs its room for textures.
import * as TSLmod from 'three/tsl';
import { macroTexture } from '../textures';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { abs, clamp, cos, dot, float, floor, fract, fwidth, max, mix, oneMinus, positionWorld, sin, smoothstep, step, texture, vec2, vec3 } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

const hash = (p: N): N => fract(sin(dot(p, vec2(127.1, 311.7))).mul(43758.5453));
/** Size of a fallen leaf (m) and the colours it can have: fresh brown, ochre, wine, half rotten (linear). */
export const LEAF = 0.19;
export const LITTER: readonly (readonly [number, number, number])[] = [[0.115, 0.062, 0.028], [0.17, 0.112, 0.04], [0.09, 0.034, 0.022], [0.05, 0.036, 0.022]];
export const MOSS: readonly [number, number, number] = [0.052, 0.074, 0.017];

/** Leaves of the last weeks: single ones close to the eye, further away the mean of all of them. Three layers, each on a grid of its own that is
 *  turned against the others, every leaf thrown somewhere into its cell: one grid with full cells looked like cobbles (2026-12-28). */
const LAYERS: readonly (readonly [turn: number, size: number, shift: number, share: number])[] = [[0.37, 1.95, 0, 0.8], [1.31, 1.62, 13.7, 0.74], [2.23, 2.35, 41.3, 0.7]];
export function litter(P: N): { col: N; edge: N; tilt: N } {
  const foot = max(fwidth(P.x), fwidth(P.y)), near = oneMinus(smoothstep(0.016, 0.07, foot)), mac = macroTexture(), soft = texture(mac, P.mul(1 / 2.7)).rg, fine = texture(mac, P.mul(1 / 0.83).add(0.31)).rg;
  const mean = vec3(0.082, 0.051, 0.0255).mul(soft.x.mul(0.62).add(fine.x.mul(0.34)).add(0.52)); let one: N = mean.mul(0.6), rim: N = float(0), tilt: N = fine.sub(0.5).mul(0.3);
  for (const [turn, size, shift, share] of LAYERS) {
    const c = Math.cos(turn), s = Math.sin(turn), q = vec2(P.x.mul(c).sub(P.y.mul(s)), P.x.mul(s).add(P.y.mul(c))).div(LEAF * size).add(shift), id = floor(q), h = hash(id), k = hash(id.add(7.7)), l = hash(id.add(3.1)), f = fract(q).sub(0.5).sub(vec2(k, l).sub(0.5).mul(0.4)), a = h.mul(6.2832), ca = cos(a), sa = sin(a);
    // a lens that runs out into two points, with a rib along it and one half a little in the shade of the other
    const u = f.x.mul(ca).add(f.y.mul(sa)), v = f.y.mul(ca).sub(f.x.mul(sa)), d = abs(v).div(k.mul(0.05).add(0.1)).add(u.mul(u).mul(12.5)), lies = oneMinus(smoothstep(0.84, 1, d)).mul(step(l, share)), rib = oneMinus(smoothstep(0.004, 0.016, abs(v))), half = smoothstep(-0.02, 0.02, v);
    const tone = mix(mix(mix(vec3(...LITTER[0]), vec3(...LITTER[1]), smoothstep(0.38, 0.62, h)), vec3(...LITTER[2]), step(0.84, k)), vec3(...LITTER[3]), step(0.78, l.mul(0.5).add(h.mul(0.5)))).mul(k.mul(0.55).add(0.72)).mul(half.mul(0.26).add(0.86)).mul(rib.mul(0.4).add(1));
    one = mix(one.mul(oneMinus(oneMinus(smoothstep(0.9, 1.5, d)).mul(step(l, share)).mul(0.34))), tone, lies); rim = max(rim, lies); tilt = mix(tilt, vec2(ca, sa).mul(h.sub(0.5).mul(0.7)).add(vec2(sa.negate(), ca).mul(half.sub(0.5).mul(0.42))), lies);
  }
  return { col: mix(mean, one, near), edge: rim.mul(near), tilt: tilt.mul(near).mul(0.9) };
}

/** What grows on the limestone of the forest: cushions on all that is level, curtains that hang from the ledges, pale rings of lichen on the bare
 *  rest. `up` = how level the face is, `grain` = the height of the rock's picture (both 0 … 1). */
export function mossRock(up: N, grain: N): { m: N; col: N; tone: N } {
  const p = positionWorld, mac = macroTexture(), side = p.x.mul(0.8).add(p.z.mul(0.6)), wide = texture(mac, p.xz.mul(1 / 43).add(p.y.mul(vec2(0.007, -0.005))).add(0.17)), hang = texture(mac, vec2(side.mul(1 / 6.3), p.y.mul(1 / 27)).add(0.31)), small = texture(mac, vec2(side.mul(1 / 2.9), p.y.mul(1 / 2.4).add(p.z.mul(0.05))).add(0.53));
  const m = smoothstep(0.44, 0.74, up.mul(0.86).add(wide.g.mul(0.42)).add(hang.r.mul(0.36)).sub(grain.mul(0.22)).add(small.r.sub(0.5).mul(0.22))).mul(0.94);
  const col = mix(mix(vec3(...MOSS), vec3(0.108, 0.112, 0.031), smoothstep(0.42, 0.72, small.r.mul(0.55).add(wide.b.mul(0.45)))), vec3(0.074, 0.056, 0.024), smoothstep(0.6, 0.8, small.g).mul(0.55)).mul(small.b.mul(0.7).add(0.62));
  const ring = smoothstep(0.58, 0.68, small.g.mul(0.55).add(hang.g.mul(0.45))), damp = smoothstep(0.5, 0.72, hang.b.mul(0.6).add(wide.r.mul(0.4)));
  return { m, col, tone: mix(vec3(1), vec3(1.24, 1.26, 1.1), ring.mul(0.75)).mul(mix(vec3(1), vec3(0.6, 0.62, 0.55), damp.mul(0.7))) };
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
