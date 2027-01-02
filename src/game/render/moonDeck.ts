// ===== What the road of the moon is made of (steps 2Q, 2QA, 2QB, 2026-12-29) =====
// Both courses ran over grey street plates with coloured dashes. At the prison the road is sintered now: machines have melted the dust of the moon into six-sided tiles,
// each of another shade, the seams full of dust, the lane rubbed smooth and dark by jets, with the prints of tracked carriers beside it. In the pit of the Henker-Sprint nobody
// has laid anything: broken floor of an open cast, grooves of the bucket wheel across it, veins of ore, patches of hull plate riveted over the holes, soot and spilled dust.
// There is no water and no wind here, so nothing is wet and nothing is rippled. Shapes and colours are our own.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { macroTexture } from '../textures';
import type { Pan } from './quayDeck';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
const { abs, attribute, clamp, dot, float, floor, fract, fwidth, max, mix, mod, oneMinus, sin, smoothstep, step, texture, uv, vec2, vec3 } = TSLmod as N;

/** a number for every tile; the count starts again after 613 of them, a sine of large numbers has no digits left */
const pick = (v: N, k: number): N => fract(sin(fract(v.div(613)).mul(613).mul(12.9898 + k * 7.13).add(k * 3.7)).mul(43758.5453));

/** six-sided tiles of width `size`: distance to the nearest seam (0 at the seam, 0.5 in the middle, times `size` in metres) and a number for the tile */
function hexes(p: N, size: number): { edge: N; id: N } {
  const r = vec2(1, 1.7320508), h = r.mul(0.5), q = p.div(size), a = mod(q, r).sub(h), b = mod(q.sub(h), r).sub(h), near = step(dot(a, a), dot(b, b)), g = mix(b, a, near), c = q.sub(g), e = abs(g);
  return { edge: float(0.5).sub(max(dot(e, vec2(0.5, 0.8660254)), e.x)), id: floor(c.x.mul(2).add(0.5)).add(floor(c.y.mul(1.1547005).add(0.5)).mul(57)) };
}

/** `P` metres in the world, `across` -1 … 1 over the lane, `half` its half width, `along` metres on the way */
export function sinterPan(P: N, across: N, half: number, along: N, ground = false): Pan {
  const mac = macroTexture(), foot = max(fwidth(P.x), fwidth(P.y)), near = oneMinus(smoothstep(0.035, 0.2, foot)), here = oneMinus(smoothstep(0.2, 1.1, foot)), lat: N = ground ? P.x : across.mul(half), way: N = ground ? P.y : along, W = vec2(lat, way), road = ground ? 0 : 1;
  const wide = texture(mac, P.mul(1 / 73)), mid = texture(mac, P.mul(1 / 14.3).add(0.27)), small = texture(mac, P.mul(1 / 3.3).add(0.61)), SIZE = 3.4;
  const { edge, id } = hexes(W, SIZE), tone = pick(id, 2), sunk = smoothstep(0.86, 0.87, pick(id, 5)), seam = smoothstep(0.03, 0.012, edge).mul(here), lip = smoothstep(0.075, 0.035, edge).mul(oneMinus(seam)).mul(here);
  // ---- the melt: glassy where the beam stood longest, crumbly towards the seams
  const glass = smoothstep(0.52, 0.7, mid.g.mul(0.55).add(tone.mul(0.45))), body = mix(vec3(0.112, 0.111, 0.109), vec3(0.242, 0.236, 0.226), clamp(mix(float(0.5), tone, here).mul(0.55).add(mid.r.mul(0.42)).add(wide.r.sub(0.5).mul(0.4)), 0, 1));
  let col: N = mix(body, body.mul(0.56), glass.mul(0.8)), rough: N = mix(float(0.88), float(0.42), glass), tilt: N = small.rg.sub(0.5).mul(near.mul(0.34).add(0.05)).add(vec2(pick(id, 7), pick(id, 9)).sub(0.5).mul(here).mul(0.05));
  const bubble = smoothstep(0.66, 0.72, small.b).mul(near); col = col.mul(oneMinus(bubble.mul(0.45))); rough = mix(rough, float(0.95), bubble);
  col = col.mul(oneMinus(sunk.mul(0.34).mul(here))); col = mix(col, vec3(0.255, 0.25, 0.236), lip.mul(0.5)); // (worn edges are paler, sunken tiles hold a shadow)
  // ---- where they fly: soot and polish in two lanes, beside it the prints of tracked carriers
  const lane = smoothstep(0.62, 0.16, abs(abs(across).sub(0.34)).mul(2.4)).mul(mid.b.mul(0.5).add(0.6)).mul(road); col = col.mul(oneMinus(lane.mul(0.36))); rough = rough.sub(lane.mul(0.12));
  const bend = lat.add(texture(mac, vec2(way.mul(1 / 310), 0.37)).r.sub(0.5).mul(half * 1.1)), belt = smoothstep(0.62, 0.5, abs(abs(bend).sub(half * 0.62)).sub(0.05)), cleat = smoothstep(0.3, 0.42, abs(fract(way.div(0.46)).sub(0.5))), print = belt.mul(cleat).mul(here).mul(smoothstep(0.4, 0.55, mid.r.mul(0.5).add(wide.g.mul(0.5)))).mul(road);
  // ---- dust lies in the seams, in drifts from the sides, thicker the further out
  const out = abs(across).add(mid.g.sub(0.5).mul(0.42)), dust = clamp(smoothstep(0.7, 1.06, out).mul(0.95).add(smoothstep(0.56, 0.7, mid.b.mul(0.6).add(small.g.mul(0.4))).mul(0.42)).add(seam.mul(0.55)), 0, 1), grey = mix(vec3(0.168, 0.165, 0.157), vec3(0.262, 0.257, 0.243), small.r);
  col = mix(col, grey, dust); rough = mix(rough, float(0.97), dust); col = mix(col, grey.mul(0.52), print.mul(0.7)); tilt = tilt.add(vec2(0, fract(way.div(0.46)).sub(0.5)).mul(print).mul(0.5)); col = col.mul(oneMinus(seam.mul(0.5)));
  // ---- every forty metres a bar of steel across: the ground works in heat and cold
  const bar = float(20).sub(abs(fract(way.div(40)).sub(0.5)).mul(40)), steel = smoothstep(0.34, 0.3, bar).mul(road), slot = smoothstep(0.075, 0.045, bar).mul(road), bolt = smoothstep(0.075, 0.05, max(abs(fract(lat.div(1.3)).sub(0.5).mul(1.3)), abs(bar.sub(0.2)))).mul(near), scuff = steel.mul(oneMinus(dust.mul(0.7)));
  col = mix(col, mix(vec3(0.15, 0.155, 0.165), vec3(0.3, 0.19, 0.055), smoothstep(0.5, 0.52, fract(lat.div(2.6))).mul(smoothstep(0.42, 0.6, mid.g))), scuff); col = mix(col, vec3(0.05), slot.mul(0.9)); col = mix(col, vec3(0.3), bolt.mul(scuff)); rough = mix(rough, float(0.5), scuff);
  return { col: ground ? col : col.mul(0.66) /* (2QH: the sun on it was the friendliest thing in the prison, and the glass threw it back like a mirror) */, tilt, rough: ground ? clamp(rough, 0.3, 1) : clamp(rough.mul(0.55).add(0.42), 0.5, 1), metal: scuff.mul(0.55).mul(oneMinus(slot)) };
}

/** the floor of the pit */
export function pitPan(P: N, across: N, half: number, along: N, ground = false): Pan {
  const mac = macroTexture(), foot = max(fwidth(P.x), fwidth(P.y)), near = oneMinus(smoothstep(0.035, 0.2, foot)), here = oneMinus(smoothstep(0.2, 1.1, foot)), lat: N = ground ? P.x : across.mul(half), way: N = ground ? P.y : along, road = ground ? 0 : 1;
  const wide = texture(mac, P.mul(1 / 69)), mid = texture(mac, P.mul(1 / 12.9).add(0.43)), small = texture(mac, P.mul(1 / 2.9).add(0.19)), bent = P.add(mid.rg.sub(0.5).mul(6));
  let col: N = mix(vec3(0.07, 0.065, 0.06), vec3(0.195, 0.178, 0.16), clamp(mid.r.mul(0.62).add(small.g.mul(0.4)).add(wide.r.sub(0.5).mul(0.5)).sub(0.05), 0, 1)), rough: N = float(0.93).sub(small.r.mul(0.1)), tilt: N = small.rg.sub(0.5).mul(near.mul(0.6).add(0.08)).add(mid.rb.sub(0.5).mul(0.2)), metal: N = float(0);
  // ---- broken floor: joints of two lengths, plates between them lie at different heights
  const crack = (q: N, s: number): N => smoothstep(0.04, 0.008, abs(texture(mac, q.mul(1 / s)).r.sub(0.5))), joint = max(crack(bent.mul(vec2(1, 0.6)), 39), crack(bent.yx.mul(vec2(1, 0.7)).add(5), 23).mul(0.85)); col = col.mul(oneMinus(joint.mul(0.62)));
  // ---- the bucket wheel cut the floor in shallow arcs, one beside the other
  const arc = way.add(ground ? lat.mul(0.31) : lat.mul(lat).mul(0.021)).add(mid.g.sub(0.5).mul(1.6)), g = fract(arc.div(1.9)), groove = smoothstep(0.32, 0.5, abs(g.sub(0.5))).mul(smoothstep(0.42, 0.58, wide.b.mul(0.6).add(mid.b.mul(0.4)))).mul(here); col = col.mul(oneMinus(groove.mul(0.32))); tilt = tilt.add(vec2(0, g.sub(0.5).mul(groove).mul(0.55)));
  // ---- copper ore in thin veins, polished where jets pass
  const vein = smoothstep(0.012, 0.002, abs(texture(mac, bent.mul(vec2(1 / 57, 1 / 31))).b.sub(0.5))).mul(smoothstep(0.52, 0.66, wide.g)).mul(smoothstep(0.42, 0.6, small.r)); col = mix(col, vec3(0.2, 0.118, 0.074), vein.mul(0.4)); rough = mix(rough, float(0.46), vein); metal = vein.mul(0.6);
  // ---- plates of hull over the worst holes: every third place in a loose grid, turned a little, riveted, rusty at the rim
  const CELL = vec2(8.6, 6.4), q = vec2(lat, way).div(CELL), cell = floor(q), id = cell.x.add(cell.y.mul(37)), on = step(0.7, pick(id, 3)), at = fract(q).sub(0.5).sub(vec2(pick(id, 1), pick(id, 2)).sub(0.5).mul(0.26)).mul(CELL), turn = pick(id, 4).sub(0.5).mul(0.5), r = vec2(at.x.sub(at.y.mul(turn)), at.y.add(at.x.mul(turn))), size = vec2(pick(id, 5).mul(1.1).add(1.7), pick(id, 6).mul(0.8).add(1.2)), box = max(abs(r.x).sub(size.x), abs(r.y).sub(size.y)).add(small.g.sub(0.5).mul(0.12));
  const plate = smoothstep(0.03, -0.03, box).mul(on).mul(here), rim = smoothstep(-0.32, -0.05, box).mul(plate), rivet = smoothstep(0.075, 0.05, max(abs(fract(r.x.div(0.7)).sub(0.5).mul(0.7)), abs(fract(r.y.div(0.7)).sub(0.5).mul(0.7)))).mul(smoothstep(-0.42, -0.3, box)).mul(plate).mul(near), under = smoothstep(0.34, 0.02, box).mul(on).mul(oneMinus(plate)).mul(here), rust = clamp(rim.mul(0.8).add(smoothstep(0.5, 0.66, mid.b.mul(0.5).add(small.r.mul(0.5)))), 0, 1);
  col = col.mul(oneMinus(under.mul(0.5))); col = mix(col, mix(mix(vec3(0.17, 0.165, 0.155), vec3(0.24, 0.215, 0.18), pick(id, 8)), vec3(0.142, 0.068, 0.036), rust), plate); col = mix(col, vec3(0.27, 0.25, 0.22), rivet.mul(0.8)); rough = mix(rough, mix(float(0.52), float(0.86), rust), plate); metal = mix(metal, oneMinus(rust).mul(0.7), plate); tilt = mix(tilt, small.rg.sub(0.5).mul(0.1), plate);
  // ---- soot in the lane, pale dust that has come down the benches at both sides
  const lane = smoothstep(0.7, 0.1, abs(across)).mul(mid.g.mul(0.5).add(0.55)).mul(road); col = col.mul(oneMinus(lane.mul(0.24))); const out = abs(across).add(mid.r.sub(0.5).mul(0.5)), dust = clamp(smoothstep(0.62, 1.05, out).mul(0.9).add(smoothstep(0.55, 0.72, wide.b.mul(0.4).add(mid.b.mul(0.35)).add(small.g.mul(0.25))).mul(0.55)), 0, 1).mul(oneMinus(plate.mul(0.55)));
  col = mix(col, mix(vec3(0.132, 0.118, 0.102), vec3(0.215, 0.193, 0.168), small.r), dust); rough = mix(rough, float(0.97), dust); metal = metal.mul(oneMinus(dust));
  return { col, tilt, rough: clamp(rough, 0.3, 1), metal: clamp(metal, 0, 0.8) };
}

/** The tubes without weight: a lattice of six-sided frames through which one sees the sky. Some fields are closed – with sheet and a lit slot at the prison, with hull plates and
 *  gold foil in the pit. The picture comes from the unrolled tube (`uv`: metres / 14 along, turns × 4 round it). */
export function latticeSkin(pit: boolean): THREE.Material {
  const m = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide }), W = vec2(uv().x.mul(14), uv().y.mul(42)), SIZE = 8.4, { edge, id } = hexes(W, SIZE), e = edge.mul(SIZE), foot = fwidth(W.x).add(fwidth(W.y)), mac = macroTexture(), n = texture(mac, W.mul(1 / 7.3)), f = texture(mac, W.mul(1 / 1.9).add(0.3)); m.name = 'Gitterröhre';
  const frame = smoothstep(float(0.62).add(foot), float(0.58), e), shut = step(pit ? 0.5 : 0.63, pick(id, 2)), foil = pit ? step(0.8, pick(id, 6)) : float(0), torn = pit ? step(0.56, n.g.mul(0.7).add(pick(id, 5).mul(0.42))) : float(0), cover = shut.mul(oneMinus(torn)).mul(smoothstep(0.7, 0.78, e));
  const groove = smoothstep(0.1, 0.02, abs(e.sub(1.35))).mul(cover), bolt = smoothstep(0.12, 0.08, abs(e.sub(0.32))).mul(step(0.62, fract(W.x.add(W.y).mul(1.7)))).mul(frame), slot = pit ? float(0) : step(0.52, pick(id, 8)).mul(smoothstep(3.0, 3.25, e)).mul(cover), worn = smoothstep(0.42, 0.62, n.r.mul(0.6).add(f.g.mul(0.4)));
  const steel = pit ? mix(vec3(0.12, 0.105, 0.09), vec3(0.15, 0.075, 0.042), worn) : mix(vec3(0.085, 0.09, 0.1), vec3(0.13, 0.135, 0.145), worn), sheet = pit ? mix(mix(vec3(0.24, 0.215, 0.18), vec3(0.14, 0.075, 0.045), worn), vec3(0.62, 0.36, 0.085), foil) : mix(vec3(0.235, 0.24, 0.25), vec3(0.33, 0.335, 0.345), pick(id, 4)).mul(oneMinus(worn.mul(0.22)));
  m.colorNode = mix(sheet.mul(oneMinus(groove.mul(0.6))), steel, frame).add(bolt.mul(0.12)); m.roughnessNode = mix(mix(float(0.58), float(0.26), foil), float(0.6), frame); m.metalnessNode = mix(foil.mul(0.9), float(0.55), frame); m.emissiveNode = vec3(1, 0.6, 0.28).mul(slot).mul(1.5); m.opacityNode = max(frame, cover); m.alphaTest = 0.5; return m;
}

/** (2QF) The tunnels of the prison are corridors of the station, not holes in the moon: six-sided plates of sheet metal, some sunk, a few in ochre, a few with a pane of warm light.
 *  `aLit` is the light of the lamps that `buildTunnel` bakes into the vault. */
export function liningSkin(lamp: THREE.Color): THREE.MeshStandardNodeMaterial {
  const m = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide }), W = uv().mul(15), SIZE = 3.4, { edge, id } = hexes(W, SIZE), e = edge.mul(SIZE), foot = fwidth(W.x).add(fwidth(W.y)), here = oneMinus(smoothstep(0.3, 1.5, foot)), mac = macroTexture(), n = texture(mac, W.mul(1 / 9.1)), f = texture(mac, W.mul(1 / 2.3).add(0.3));
  const seam = smoothstep(float(0.1).add(foot), float(0.05), e).mul(here), lip = smoothstep(0.36, 0.3, e).mul(oneMinus(seam)).mul(here), deep = step(0.8, pick(id, 5)).mul(here), mark = step(0.955, pick(id, 8)).mul(here), pane = step(0.93, pick(id, 9)).mul(smoothstep(1.12, 1.18, e)).mul(here);
  let col: N = mix(vec3(0.165, 0.17, 0.18), vec3(0.31, 0.315, 0.325), mix(float(0.5), pick(id, 3), here)); col = mix(col, vec3(0.062, 0.067, 0.077), deep); col = mix(col, vec3(0.43, 0.245, 0.055), mark.mul(0.85)); col = col.mul(n.r.mul(0.55).add(0.7)).mul(oneMinus(max(f.g.sub(0.48), 0).mul(0.9))); col = mix(col, col.mul(1.4), lip.mul(0.55)).mul(oneMinus(seam.mul(0.78)));
  m.colorNode = col; m.roughnessNode = clamp(n.g.mul(0.3).add(0.42).add(seam.mul(0.3)), 0.3, 1); m.metalnessNode = float(0.3); m.emissiveNode = col.mul(vec3(lamp.r, lamp.g, lamp.b)).mul(attribute('aLit', 'float')).add(vec3(1, 0.72, 0.42).mul(pane).mul(1.3)); m.envMapIntensity = 0.22; m.name = 'Stationsgang'; return m;
}
