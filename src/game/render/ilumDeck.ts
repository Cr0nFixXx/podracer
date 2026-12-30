// ===== What the road of the ice desert is made of (steps 2R, 2RA, 2RB, 2026-12-30) =====
// Both courses ran over violet street plates. In the Kristallschlucht one flies over snow the wind has packed hard, with ridges across the wind and windows of dark blue ice where
// jets have polished it; every now and then a sill of slate that the listeners laid, with a seam of crystal in it. On the Prismen-Ring the road is paved with three-sided slabs of
// pale stone, a few of them glass, snow in the joints. Both are colder and paler than the walls beside them, so the way is always the brightest thing below the horizon.
// Shapes and colours are our own.
import * as TSLmod from 'three/tsl';
import { macroTexture } from '../textures';
import type { Pan } from './quayDeck';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
const { abs, clamp, dot, float, floor, fract, fwidth, max, min, mix, oneMinus, sin, smoothstep, texture, vec2, vec3, vec4 } = TSLmod as N;

/** a number for every slab; the count starts again after 613 of them, a sine of large numbers has no digits left */
const pick = (v: N, k: number): N => fract(sin(fract(v.div(613)).mul(613).mul(12.9898 + k * 7.13).add(k * 3.7)).mul(43758.5453));

/** `P` metres in the world, `across` -1 … 1 over the lane, `half` its half width, `along` metres on the way, `ground` = land beside it (no lane, no sills) */
export function harschPan(P: N, across: N, half: number, along: N, ground = false): Pan {
  const mac = macroTexture(), foot = max(fwidth(P.x), fwidth(P.y)), near = oneMinus(smoothstep(0.035, 0.22, foot)), here = oneMinus(smoothstep(0.2, 1.2, foot)), lat: N = ground ? P.x : across.mul(half), way: N = ground ? P.y : along, road = ground ? 0 : 1;
  const wind = vec2(P.x.mul(0.8).add(P.y.mul(0.6)), P.y.mul(0.8).sub(P.x.mul(0.6))), wide = texture(mac, P.mul(1 / 77)), mid = texture(mac, P.mul(1 / 14.9).add(0.33)), small = texture(mac, P.mul(1 / 3.2).add(0.71)), ridge = texture(mac, wind.mul(vec2(1 / 11.5, 1 / 3.1)).add(mid.r.mul(0.12))), fine = texture(mac, wind.mul(vec2(1 / 2.7, 1 / 0.9)));
  // ---- packed snow: long ridges the wind has cut, their lee in blue shade
  const cut = smoothstep(0.38, 0.68, ridge.g), packed = clamp(ridge.r.mul(0.55).add(mid.g.mul(0.35)).add(wide.r.mul(0.25)), 0, 1); let col: N = mix(vec3(0.6, 0.665, 0.725), vec3(0.815, 0.838, 0.862), packed).mul(oneMinus(cut.mul(here).mul(0.12)));
  let rough: N = float(0.72).sub(cut.mul(0.12)).add(small.r.mul(0.1)), tilt: N = ridge.rg.sub(0.5).mul(vec2(0.35, 0.8)).mul(here.mul(0.42).add(0.05)).add(fine.rg.sub(0.5).mul(near).mul(0.3));
  // ---- windows of blue ice: in the lanes where jets pass, else only where the wind keeps it bare
  const lane = smoothstep(0.42, 0.06, abs(abs(across).sub(0.32))).mul(road), bare = smoothstep(0.5, 0.62, mid.b.mul(0.5).add(wide.g.mul(0.34)).add(small.b.mul(0.12)).add(lane.mul(0.2)).sub(ground ? 0.03 : 0)), deep = clamp(wide.b.mul(0.7).add(mid.r.mul(0.5)), 0, 1);
  let ice: N = mix(vec3(0.075, 0.155, 0.205), vec3(0.2, 0.325, 0.385), deep); const vein = (q: N, s: number, w: number): N => smoothstep(w, w * 0.2, abs(texture(mac, q.mul(1 / s)).r.sub(0.5))), crack = max(vein(P.add(mid.rg.mul(3)), 31, 0.013), vein(P.yx.add(9), 17, 0.011).mul(0.75)).mul(here), air = smoothstep(0.6, 0.72, small.g).mul(near); ice = mix(ice, vec3(0.62, 0.72, 0.78), max(crack.mul(0.85), air.mul(0.35)));
  col = mix(col, ice, bare); rough = mix(rough, float(0.16).add(crack.mul(0.35)).add(small.r.mul(0.14)), bare); tilt = mix(tilt, small.rg.sub(0.5).mul(0.05).add(vec2(crack.mul(0.12), 0)), bare); col = col.mul(oneMinus(crack.mul(oneMinus(bare)).mul(0.3)));
  if (!ground) {
    // ---- two shallow furrows of those who came before, wandering over the way
    const bend = lat.add(texture(mac, vec2(way.mul(1 / 340), 0.41)).r.sub(0.5).mul(half * 1.2)), rut = smoothstep(1.5, 0.5, abs(abs(bend).sub(half * 0.36))).mul(smoothstep(0.35, 0.6, wide.r.mul(0.5).add(mid.g.mul(0.5)))).mul(oneMinus(bare)); col = col.mul(oneMinus(rut.mul(0.14))); rough = rough.sub(rut.mul(0.16));
    // ---- a sill of slate every 56 m: long slabs with their joints, a pale seam along the middle, half blown over
    const bar = float(28).sub(abs(fract(way.div(56)).sub(0.5)).mul(56)), no = floor(way.div(56).add(0.5)), slab = floor(lat.div(3.7).add(pick(no, 3))), joint = smoothstep(0.03, 0.012, abs(fract(lat.div(3.7).add(pick(no, 3))).sub(0.5)).sub(0.5).abs()), sill = smoothstep(0.98, 0.9, bar.add(pick(slab.add(no.mul(17)), 5).mul(0.22))), seam = smoothstep(0.09, 0.05, bar), blown = smoothstep(0.42, 0.66, mid.r.mul(0.6).add(small.b.mul(0.3)).add(abs(across).mul(0.2))), show = sill.mul(oneMinus(blown.mul(0.88)));
    const stone = mix(vec3(0.088, 0.094, 0.108), vec3(0.142, 0.15, 0.168), pick(slab.add(no.mul(31)), 2).mul(0.6).add(small.g.mul(0.4))).mul(oneMinus(joint.mul(near).mul(0.6))); col = mix(col, stone, show); rough = mix(rough, float(0.62), show); tilt = mix(tilt, small.rg.sub(0.5).mul(0.14), show); col = mix(col, vec3(0.52, 0.68, 0.78), seam.mul(show).mul(0.85)); rough = mix(rough, float(0.14), seam.mul(show));
  }
  // ---- fresh drift comes in from both sides
  const out = abs(across).add(mid.g.sub(0.5).mul(0.46)), drift = ground ? float(0) : smoothstep(0.74, 1.05, out); col = mix(col, mix(vec3(0.76, 0.8, 0.842), vec3(0.88, 0.895, 0.915), small.r), drift.mul(0.92)); rough = mix(rough, float(0.8), drift); tilt = mix(tilt, fine.rg.sub(0.5).mul(near).mul(0.4), drift.mul(0.7));
  return { col, tilt, rough: clamp(rough, 0.12, 1), metal: float(0) };
}

/** three-sided slabs: how far the nearest joint is (times `size` in metres) and a number for the slab */
function triangles(p: N, size: number): { edge: N; id: N } {
  const q = p.div(size), a = q.y, b = q.x.mul(0.8660254).sub(q.y.mul(0.5)), c = q.x.mul(0.8660254).add(q.y.mul(0.5)), d = (v: N): N => min(fract(v), oneMinus(fract(v)));
  return { edge: min(d(a), min(d(b), d(c))), id: floor(a).add(floor(b).mul(57)).add(floor(c).mul(131)) };
}

/** the paving of the Prismen-Ring */
export function quarzPan(P: N, across: N, half: number, along: N, ground = false): Pan {
  const mac = macroTexture(), foot = max(fwidth(P.x), fwidth(P.y)), near = oneMinus(smoothstep(0.035, 0.2, foot)), here = oneMinus(smoothstep(0.22, 1.2, foot)), lat: N = ground ? P.x : across.mul(half), way: N = ground ? P.y : along, road = ground ? 0 : 1, SIZE = 4.3;
  const wide = texture(mac, P.mul(1 / 71)), mid = texture(mac, P.mul(1 / 13.3).add(0.47)), small = texture(mac, P.mul(1 / 2.9).add(0.13)), { edge, id } = triangles(vec2(lat, way), SIZE), tone = pick(id, 2), joint = smoothstep(0.0125, 0.004, edge).mul(oneMinus(smoothstep(0.1, 0.55, foot))), lip = smoothstep(0.05, 0.022, edge).mul(oneMinus(joint)).mul(here), sunk = smoothstep(0.8, 0.81, pick(id, 5)), glass = smoothstep(0.885, 0.89, pick(id, 6)).mul(here).mul(ground ? 0.4 : 1);
  // ---- pale stone, each slab of its own bed, layers run through it in one direction
  const turn = pick(id, 8).mul(6.28), bed = texture(mac, vec2(dot(vec2(lat, way), vec2(sin(turn), sin(turn.add(1.57)))).mul(0.9), id.mul(0.137))).r, body = mix(vec3(0.3, 0.297, 0.285), vec3(0.485, 0.478, 0.452), clamp(mix(float(0.5), tone, here).mul(0.5).add(bed.mul(0.32)).add(mid.r.mul(0.25)).add(wide.r.sub(0.5).mul(0.3)), 0, 1));
  let col: N = body.mul(oneMinus(sunk.mul(0.16).mul(here))), rough: N = float(0.78).sub(small.g.mul(0.12)), tilt: N = small.rg.sub(0.5).mul(near.mul(0.2).add(0.03)).add(vec2(pick(id, 7), pick(id, 9)).sub(0.5).mul(here).mul(0.05)); col = mix(col, vec3(0.56, 0.555, 0.53), lip.mul(0.22)); col = col.mul(oneMinus(joint.mul(0.62))); const chip = smoothstep(0.66, 0.73, small.b).mul(near); col = col.mul(oneMinus(chip.mul(0.24)));
  // ---- slabs of glass: dark and smooth, with a spread of pale colour where light breaks in them
  const band = fract(dot(vec2(lat, way), vec2(0.31, 0.19)).add(pick(id, 4))), hue = mix(mix(vec3(0.2, 0.3, 0.42), vec3(0.24, 0.38, 0.38), smoothstep(0.1, 0.45, band)), vec3(0.42, 0.36, 0.3), smoothstep(0.5, 0.9, band)); col = mix(col, mix(vec3(0.05, 0.085, 0.105), hue, smoothstep(0.42, 0.62, mid.g).mul(0.4)), glass.mul(oneMinus(joint))); rough = mix(rough, float(0.09).add(small.r.mul(0.12)), glass); tilt = mix(tilt, vec2(pick(id, 10), pick(id, 11)).sub(0.5).mul(0.05), glass);
  // ---- polish and soot in the lanes, ice where it was warm and froze again
  const lane = smoothstep(0.44, 0.08, abs(abs(across).sub(0.33))).mul(mid.b.mul(0.5).add(0.55)).mul(road); col = col.mul(oneMinus(lane.mul(oneMinus(glass)).mul(0.22))); rough = rough.sub(lane.mul(0.14)); const sheet = smoothstep(0.56, 0.68, mid.g.mul(0.5).add(wide.b.mul(0.5))); col = mix(col, col.mul(vec3(0.62, 0.76, 0.86)).add(vec3(0.012, 0.03, 0.042)), sheet.mul(0.7)); rough = mix(rough, float(0.17), sheet.mul(0.8));
  // ---- snow: in every joint, in tongues across the way, deep at the edges
  const wind = vec2(P.x.mul(0.8).add(P.y.mul(0.6)), P.y.mul(0.8).sub(P.x.mul(0.6))), tongue = texture(mac, wind.mul(vec2(1 / 27, 1 / 6.4))), out = abs(across).add(mid.r.sub(0.5).mul(0.44)), full = smoothstep(0.44, 0.6, mid.b.mul(0.55).add(small.g.mul(0.45))), snow = clamp(joint.mul(full).mul(0.85).add(smoothstep(0.56, 0.72, tongue.r.mul(0.62).add(small.r.mul(0.2)).add(wide.g.mul(0.24))).mul(oneMinus(lane.mul(0.45)))).add(ground ? smoothstep(0.42, 0.6, mid.r) : smoothstep(0.7, 1.04, out)), 0, 1);
  col = mix(col, mix(vec3(0.7, 0.75, 0.8), vec3(0.87, 0.888, 0.91), small.r.mul(0.6).add(tongue.g.mul(0.4))), snow.mul(0.95)); rough = mix(rough, float(0.8), snow); tilt = mix(tilt, small.rg.sub(0.5).mul(near).mul(0.34), snow.mul(0.8));
  return { col, tilt, rough: clamp(rough, 0.09, 1), metal: float(0) };
}

/** old ice under pale stone: hardly any blue is left in it (tunnels of the Prismen-Ring) */
export const paleIce = (c: N): N => { const v = vec4(c), l = dot(v.rgb, vec3(0.24, 0.62, 0.14)); return vec4(mix(vec3(l).mul(vec3(0.93, 1.0, 1.05)), v.rgb, 0.36), v.a); };
