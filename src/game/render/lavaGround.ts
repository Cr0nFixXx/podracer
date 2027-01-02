// ===== Ground that is still being made (plan step 2N, the lava world) =====
// The road: slabs of cooled crust, each a little askew, some of them ropes of frozen flow, some glass. Between them gaps of every width, most
// full of ash. Only over hot stretches one looks down into a gap and sees the glow, brighter the wider it is – no net of lines any more.
// The land: ash on what is level, bare basalt where the wind takes it off, sheets of glass, glowing cracks only low down near the melt.
// The rock: columns, as basalt cools. Nothing here loads a picture of its own, the ground needs its room for textures.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { meltLight, RAFT, raftAt } from '../lavaCrust';
import { WX, WZ } from '../duneSand';
import { macroTexture } from '../textures';
import { uniform } from './shared';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { abs, attribute, clamp, dot, exp, float, floor, fract, fwidth, max, min, mix, normalWorldGeometry, oneMinus, positionWorld, select, sin, smoothstep, step, texture, time, uv, vec2, vec3 } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

/** Mean size of a slab (m), half width of a gap between two of them from … to (m). Few gaps are wide: the share goes with the third power. */
export const SLAB = 5.6, GAP: [number, number] = [0.018, 0.2];
export const ASH: [number, number, number] = [0.128, 0.1245, 0.12], GLASS: [number, number, number] = [0.0115, 0.012, 0.0135];
const hash = (x: N): N => fract(sin(x.mul(91.3458)).mul(47453.5453));

/** 1 = the course on which ash falls all the time (plan step 2NB), 0 = every other one. Set by world.ts before the materials are drawn. */
export const ASHEN: { value: number } & N = uniform(0);
/** ash that has just come down is paler than what the rain has beaten into the ground */
export const FRESH: [number, number, number] = [0.215, 0.207, 0.197];
const ashTone = (grain: N): N => mix(vec3(...ASH), vec3(...FRESH), ASHEN).mul(grain);
/** Ash on the tops and steps of a rock. `up` = how much a face looks up, `grain` = its relief, 0 … 1. */
export function ashTop(up: N, grain: N): { m: N; col: N } {
  const n = texture(macroTexture(), positionWorld.xz.mul(1 / 5.3).add(positionWorld.y.mul(0.07))).rg; return { m: smoothstep(0.3, 0.68, up.add(grain.sub(0.5).mul(-0.4)).add(n.x.sub(0.5).mul(0.5))).mul(ASHEN).mul(0.93), col: ashTone(n.y.mul(0.4).add(0.74)) };
}

/** Ash on a road without lanes of its own (loose ground, gravel, bare basalt): in broad patches, a film of it everywhere. */
export function ashRoad(P: N): { m: N; col: N } {
  const mac = macroTexture(), wide = texture(mac, P.mul(1 / 71).add(0.37)), mid = texture(mac, P.mul(1 / 17).add(0.11)), small = texture(mac, P.mul(1 / 4.1).add(0.53));
  return { m: smoothstep(0.36, 0.62, wide.g.mul(0.48).add(mid.r.mul(0.34)).add(small.g.mul(0.2))).mul(0.66).add(0.2), col: ashTone(small.r.mul(0.34).add(mid.b.mul(0.14)).add(0.63)) };
}

/** `P` = metres in the world, `across` = −1 … 1 from edge to edge, `half` = half the width of the road, `along` = metres along it. */
export function crustPan(P: N, across: N, half: number, along: N): { col: N; tilt: N; rough: N; metal: N; glow: N } {
  void half; void along;
  const mac = macroTexture(), foot = max(fwidth(P.x), fwidth(P.y)), near = oneMinus(smoothstep(0.02, 0.13, foot)), wide = texture(mac, P.mul(1 / 63)), mid = texture(mac, P.mul(1 / 13.7).add(0.23)), small = texture(mac, P.mul(1 / 3.1).add(0.61)), hair = texture(mac, P.mul(1 / 1.7).add(0.13)).b;
  const k = RAFT / SLAB, slab = raftAt(P.add(mid.rg.sub(0.5).mul(2.6)).add(small.rg.sub(0.5).mul(0.55)).mul(k), float(0)).toVar(), edge = slab.get('edge').div(k), away = slab.get('away'), id = slab.get('id'), pair = slab.get('pair');
  // ---- how hot it is below: broad patches, they breathe slowly
  const hot = smoothstep(0.53, 0.72, wide.g.mul(0.62).add(mid.b.mul(0.42))).toVar(), beat = texture(mac, vec2(pair.mul(7.3).add(time.mul(0.013)), 0.37)).r.mul(0.7).add(0.55);
  const open = mix(float(GAP[0]), float(GAP[1]), pair.mul(pair).mul(pair)).mul(hot.mul(0.75).add(0.7)), soft = max(foot.mul(0.8), 0.012), gap = oneMinus(smoothstep(open.sub(soft).max(0), open.add(soft), edge)), brow = exp(edge.sub(open).max(0).mul(-7));
  // ---- slabs: basalt of two greys, ropes of frozen flow on some, glass on a few
  let col: N = mix(vec3(0.026, 0.026, 0.0265), vec3(0.082, 0.079, 0.075), clamp(id.x.mul(0.5).add(mid.g.mul(0.4)).add(small.r.mul(0.35)).sub(0.12), 0, 1)), rough: N = float(0.83).sub(small.g.mul(0.16));
  const turn = id.y.mul(6.2832), dir = vec2(sin(turn), sin(turn.add(1.5708))), ropes = smoothstep(0.5, 0.62, id.y).mul(smoothstep(0.3, 0.55, small.b.mul(0.4).add(mid.r.mul(0.6)))), wave = dot(P, dir).mul(8.4).add(mid.rg.x.mul(26)).add(small.g.mul(5)), rope = sin(wave);
  col = col.mul(rope.mul(ropes).mul(near).mul(0.2).add(1)); const pits = smoothstep(0.8, 0.93, hair).mul(near).mul(oneMinus(ropes.mul(0.6))); col = col.mul(oneMinus(pits.mul(0.55)));
  const glass = step(0.86, id.z).mul(smoothstep(0.36, 0.52, small.r.mul(0.5).add(mid.g.mul(0.5)))), shell = sin(dot(P.sub(away.mul(edge)), dir.yx).mul(5.1).add(small.r.mul(9)));
  col = mix(col, vec3(...GLASS), glass); rough = mix(rough, small.g.mul(0.16).add(0.085), glass);
  let tilt: N = id.xy.sub(0.5).mul(0.085).add(dir.mul(rope).mul(ropes).mul(near).mul(0.34)).add(small.rg.sub(0.5).mul(near.mul(0.36).add(0.06))).sub(away.mul(brow).mul(near.mul(0.42).add(0.05))); tilt = mix(tilt, dir.yx.mul(shell).mul(0.13).add(id.xy.sub(0.5).mul(0.12)), glass);
  // ---- ash: fills the gaps that are cold, lies in drifts towards the edges, thin where the pods run
  const drift = smoothstep(0.5, 0.74, wide.r.mul(0.42).add(mid.r.mul(0.36)).add(small.g.mul(0.2)).add(smoothstep(0.45, 1, abs(across)).mul(0.2)).sub(glass.mul(0.12))), old = max(drift.mul(0.88), gap.mul(oneMinus(hot)).mul(0.9));
  // … where it falls all the time it lies on the whole road: deep along the edges, in the middle the field blows it into streaks along the way. That is
  // what makes the line readable on black rock: the clear lane is the dark one.
  const wake = texture(mac, vec2(across.mul(0.62).add(0.19), along.mul(1 / 210))).r, thread = texture(mac, vec2(across.mul(2.7), along.mul(1 / 74)).add(0.43)).g, bank = smoothstep(0.16, 0.82, abs(across).add(wide.g.sub(0.5).mul(0.34)));
  const lies = smoothstep(0.3, 0.72, bank.mul(0.62).add(wake.mul(0.42)).add(thread.mul(0.26)).add(small.g.sub(0.5).mul(0.22)).sub(glass.mul(0.1))).mul(0.8).add(0.14).mul(oneMinus(gap.mul(hot))), ash = max(old, lies.mul(ASHEN)).toVar();
  col = mix(col, ashTone(small.r.mul(0.34).add(0.7)), ash); rough = mix(rough, float(0.97), ash); tilt = tilt.mul(oneMinus(ash.mul(0.72)));
  // ---- the depth of an open gap: black walls, light only from the middle, and a breath of it on the brows
  const deep = gap.mul(hot); col = mix(col, vec3(0.006, 0.0052, 0.005), deep.mul(0.92)); rough = mix(rough, float(0.95), deep);
  const core = oneMinus(smoothstep(0, 1, edge.div(open))).mul(deep), heat = clamp(core.mul(0.62).add(open.mul(2.1)).mul(beat), 0, 1).mul(smoothstep(0.02, 0.09, open));
  const glow = meltLight(heat).mul(core).mul(1.7).add(vec3(0.5, 0.105, 0.012).mul(exp(edge.sub(open).max(0).mul(-3.4))).mul(hot).mul(smoothstep(0.03, 0.12, open)).mul(beat).mul(0.075).mul(oneMinus(ash.mul(0.4))));
  return { col, tilt, rough: clamp(rough, 0.07, 1), metal: float(0), glow };
}

/** What lies on the land. `up` = 0 a wall … 1 level, `rock` and `low` = how much of the ground is rock and hollow, `level` = height of the melt. `light` is
 *  what the melt throws on it from below: the only lamp of this world at night, gone some 40 m above it. */
export function lavaLand(p: { xz: N; y: N; up: N; rock: N; low: N; level: number }): { col: N; share: N; rough: N; tilt: N; glow: N; light: N } {
  const P = p.xz, mac = macroTexture(), foot = max(fwidth(P.x), fwidth(P.y)), near = oneMinus(smoothstep(0.05, 0.4, foot)), wide = texture(mac, P.mul(1 / 171)), mid = texture(mac, P.mul(1 / 37).add(0.41)), small = texture(mac, P.mul(1 / 8.7).add(0.17)), fine = texture(mac, P.mul(1 / 2.3).add(0.67)), above = p.y.sub(p.level).max(0);
  const soil = oneMinus(p.rock), ash = smoothstep(mix(float(0.47), float(0.25), ASHEN), mix(float(0.64), float(0.47), ASHEN), wide.r.mul(0.44).add(mid.g.mul(0.34)).add(small.r.mul(0.2)).add(p.up.sub(0.93).mul(1.7)).sub(0.01)).mul(oneMinus(p.low.mul(0.6))).mul(0.93);
  const glass = smoothstep(0.66, 0.74, mid.r.mul(0.6).add(small.b.mul(0.42))).mul(oneMinus(ash)).mul(smoothstep(0.75, 0.95, p.up)), ropes = sin(dot(P, vec2(0.83, 0.56)).mul(4.1).add(mid.r.mul(34)).add(small.g.mul(6)));
  let col: N = mix(vec3(0.021, 0.0208, 0.021), vec3(0.058, 0.0565, 0.055), clamp(mid.b.mul(0.5).add(small.r.mul(0.35)).add(fine.g.mul(0.3)).sub(0.1), 0, 1)).mul(ropes.mul(near).mul(0.13).add(1)); // (the wind combs deep ash into ripples of some two metres)
  const comb = sin(dot(P, vec2(WX, WZ)).mul(3.1).add(mid.r.mul(23)).add(small.g.mul(6))).mul(ash).mul(ASHEN).mul(near); col = mix(col, ashTone(fine.r.mul(0.24).add(small.g.mul(0.24)).add(0.66).add(comb.mul(0.07))), ash); col = mix(col, vec3(...GLASS), glass);
  const rough = mix(mix(float(0.86).sub(fine.g.mul(0.12)), float(0.97), ash), fine.r.mul(0.14).add(0.1), glass), tilt = small.rg.sub(0.5).mul(0.3).add(fine.rg.sub(0.5).mul(near).mul(0.42)).add(vec2(0.83, 0.56).mul(ropes).mul(near).mul(0.12).mul(oneMinus(ash))).mul(oneMinus(ash.mul(0.55))).add(vec2(WX, WZ).mul(comb).mul(0.17));
  // cracks: a net of noise, seen into only close to the melt and over a few hot fields
  const melt = p.level > -1e8, close = melt ? exp(above.mul(-1 / 13)) : float(0), field = smoothstep(0.6, 0.78, wide.b.mul(0.6).add(mid.b.mul(0.42))), hot = clamp(close.mul(0.9).add(field.mul(0.55)), 0, 1).mul(soil).mul(oneMinus(ash.mul(0.85))), net = mix(mid.b, small.b, 0.55), crack = smoothstep(0.735, 0.84, net), core = smoothstep(0.79, 0.93, net);
  const beat = texture(mac, vec2(wide.r.mul(3.1).add(time.mul(0.011)), 0.71)).r.mul(0.6).add(0.62), glow = meltLight(clamp(core.mul(0.7).add(0.18).mul(beat).mul(hot.mul(0.5).add(0.5)), 0, 1)).mul(core).mul(smoothstep(0.22, 0.6, hot)).mul(1.25);
  col = mix(col, vec3(0.008, 0.007, 0.0065), crack.mul(smoothstep(0.12, 0.4, hot)).mul(0.85));
  const light = melt ? vec3(1, 0.27, 0.045).mul(exp(above.mul(-1 / 11))).mul(oneMinus(p.up).mul(1.1).add(0.24)).mul(wide.g.mul(0.7).add(0.55)).mul(1.5) : vec3(0);
  return { col, share: soil.mul(0.94), rough, tilt, glow, light };
}

/** Columns in a wall of basalt: some 1.2 m wide, broken across, each its own shade, dark joints between. `m` = where the wall shows them. */
export function basaltColumns(): { m: N; tone: N } {
  const p = positionWorld, n = normalWorldGeometry, mac = macroTexture(), run = select(abs(n.x).greaterThan(abs(n.z)), p.z, p.x), bend = texture(mac, vec2(run.mul(1 / 41), p.y.mul(1 / 67))), u = run.add(bend.r.sub(0.5).mul(5)).add(p.y.mul(bend.g.sub(0.5)).mul(0.3)).div(1.24), id = floor(u), f = fract(u), own = hash(id.add(7.7)), foot = fwidth(u);
  const side = min(f, oneMinus(f)).sub(own.mul(0.05)), joint = oneMinus(smoothstep(0.02, max(foot.mul(1.4), 0.085), side)), v = p.y.div(own.mul(1.5).add(1.7)).add(hash(id.add(31.1)).mul(9)), q = fract(v), cross = oneMinus(smoothstep(0.012, max(fwidth(v).mul(1.4), 0.05), min(q, oneMinus(q)))).mul(0.6), block = hash(id.mul(3.1).add(floor(v)).add(0.5));
  const m = smoothstep(0.42, 0.56, texture(mac, vec2(run.mul(1 / 97), p.y.mul(1 / 260)).add(0.19)).r.mul(0.62).add(bend.b.mul(0.4))).mul(oneMinus(smoothstep(0.3, 0.62, abs(n.y)))).mul(oneMinus(smoothstep(0.16, 0.5, foot)));
  return { m, tone: own.mul(0.42).add(block.mul(0.22)).add(0.72).mul(f.sub(0.5).mul(0.26).add(1)).mul(oneMinus(max(joint, cross).mul(0.72))) };
}

/** Single lamps instead of one line of light, on the foot of a tunnel and on top of the rails: a plate of glass behind a ceramic hood every nine
 *  metres. `along` = the axis of the UVs that counts metres of road. */
export function footLamps(tint: THREE.Color, along: 'x' | 'y' = 'y'): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }), at = fract((along === 'x' ? uv().x : uv().y).div(9)).mul(9), lit = smoothstep(0.12, 0.3, at).mul(oneMinus(smoothstep(1.35, 1.55, at))), rim = smoothstep(0, 0.12, at).mul(oneMinus(smoothstep(1.55, 1.7, at)));
  m.name = 'Fusslampe'; m.colorNode = mix(vec3(0.012, 0.0115, 0.011), mix(vec3(0.05, 0.047, 0.043), vec3(tint.r, tint.g, tint.b).mul(1.5), lit), rim); return m;
}

/** The foot of a lava tube has torn away from its floor: cracks that wander, open and close, with melt deep in them. uv.x = across, uv.y = metres along. */
export function footCracks(): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }), mac = macroTexture(), P = positionWorld.xz, a = texture(mac, P.mul(1 / 19)), b = texture(mac, P.mul(1 / 4.3).add(0.37)), c = texture(mac, P.mul(1 / 57).add(0.11));
  const off = uv().x.sub(0.5).sub(a.r.sub(0.5).mul(0.62)).sub(b.g.sub(0.5).mul(0.34)).abs(), open = smoothstep(0.5, 0.72, c.g.mul(0.6).add(a.b.mul(0.42))).mul(b.r.mul(0.6).add(0.5)).mul(0.2), core = oneMinus(smoothstep(open.mul(0.35), open.max(0.004), off)).mul(step(0.012, open));
  const beat = texture(mac, vec2(c.r.mul(5).add(time.mul(0.013)), 0.27)).r.mul(0.6).add(0.6); m.name = 'Fussriss'; m.maskNode = core.greaterThan(0.02);
  m.colorNode = meltLight(clamp(core.mul(open.mul(2.4).add(0.42)).mul(beat), 0, 1)).mul(1.35); return m;
}

/** Rock that a cold main has chilled for decades, on top of a cave material: dark, hoar frost on it in patches. */
export function rimedLining(m: THREE.MeshStandardNodeMaterial, /** how much of the rock the frost covers */ share = 1): THREE.MeshStandardNodeMaterial {
  const P = positionWorld, mac = macroTexture(), n = texture(mac, P.xz.add(P.y.mul(0.63)).mul(1 / 13.1)), f = texture(mac, P.xy.add(P.z.mul(0.41)).mul(1 / 1.9)), g = texture(mac, P.yz.add(P.x.mul(0.37)).mul(1 / 0.63)).b, rime = smoothstep(0.5, 0.62, n.r.mul(0.5).add(f.g.mul(0.3)).add(g.mul(0.22))).mul(share).mul(g.mul(0.5).add(0.36)).toVar(); // (fine needles, not clouds)
  m.colorNode = mix((m.colorNode as N).mul(vec3(0.44, 0.48, 0.53)), vec3(0.36, 0.42, 0.47), rime); if (m.emissiveNode) m.emissiveNode = (m.emissiveNode as N).mul(mix(float(0.5), float(3.1), rime)); m.roughnessNode = mix(m.roughnessNode as N, float(0.9), rime); return m;
}

/** (2NZA, 2027-01-02) The cooling tunnel of the Aschefall-Sprint. Frost over rough rock looked like crumpled foil: white spots everywhere, in no order. Now the main runs through a
 *  lining of cast basalt: rings of staggered slabs, every fourth held by a band of steel. The frost grows out of the joints and hangs down the vault in tongues, only where it is coldest.
 *  Needs the uv of a vault (15 m each way) and the light of the lamps in `aLit`. */
export function coldLining(lamp: THREE.Color): THREE.MeshStandardNodeMaterial {
  const m = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide }), W = uv().mul(15), RING = 3.4, TILE = 2.5, mac = macroTexture(), foot = fwidth(W.x).add(fwidth(W.y)), near = oneMinus(smoothstep(0.35, 1.6, foot));
  const row = floor(W.x.div(RING)), v = W.y.div(TILE).add(fract(row.mul(0.5))), cx = fract(W.x.div(RING)), cy = fract(v), edge = min(min(cx, oneMinus(cx)).mul(RING), min(cy, oneMinus(cy)).mul(TILE)), id = row.mul(17.31).add(floor(v).mul(5.77)), tone = fract(sin(id).mul(43758.5453)), deep = step(0.87, fract(sin(id.add(3.7)).mul(24634.63))).mul(near);
  const seam = smoothstep(float(0.085).add(foot.mul(0.7)), float(0.03), edge).mul(near), lip = smoothstep(0.3, 0.12, edge).mul(oneMinus(seam)).mul(near), band = smoothstep(0.56, 0.5, fract(W.x.div(RING * 4)).mul(RING * 4));
  const n = texture(mac, W.mul(1 / 12.7)), f = texture(mac, W.mul(1 / 2.9).add(0.37)), run = texture(mac, vec2(W.x.mul(1 / 2.3), W.y.mul(1 / 19))), cold = smoothstep(0.4, 0.74, n.r);
  const rime = clamp(smoothstep(0.5, 0.04, edge).mul(cold.mul(0.55).add(0.1)).mul(near.mul(0.7).add(0.3)).add(smoothstep(0.5, 0.8, run.r.mul(0.72).add(f.g.mul(0.28))).mul(cold).mul(0.6)), 0, 0.8).mul(f.b.mul(0.4).add(0.6)).mul(oneMinus(band.mul(0.6)));
  let col: N = mix(vec3(0.046, 0.05, 0.058), vec3(0.094, 0.099, 0.11), mix(float(0.5), tone, near)).mul(n.g.mul(0.5).add(0.72)); col = mix(col, col.mul(0.48), deep); col = mix(col, vec3(0.082, 0.058, 0.044).mul(f.r.mul(0.7).add(0.6)), band); col = col.add(lip.mul(0.016)); col = mix(col, vec3(0.3, 0.335, 0.365), rime).mul(oneMinus(seam.mul(0.72)));
  m.colorNode = col; m.roughnessNode = clamp(mix(float(0.5), float(0.94), rime).add(f.g.mul(0.14)), 0.3, 1); m.metalnessNode = band.mul(0.5); m.emissiveNode = col.mul(vec3(lamp.r, lamp.g, lamp.b)).mul(attribute('aLit', 'float')); m.envMapIntensity = 0.2; m.name = 'Kühlstollen'; return m;
}

/** The lining of a lava tube, on top of a cave material: dark basalt that ran down in sheets and froze, glassy where it froze last. `marks` = the
 *  levels the melt once stood at, drawn along the tube (needs the uv of a vault: u along it, v round it, 15 m each). */
export function tubeLining(m: THREE.MeshStandardNodeMaterial, marks: boolean): THREE.MeshStandardNodeMaterial {
  const P = positionWorld, mac = macroTexture(), side = P.x.add(P.z), run = texture(mac, vec2(side.mul(1 / 11.3), P.y.mul(1 / 71))).r, thin = texture(mac, vec2(P.x.sub(P.z).mul(1 / 2.9), P.y.mul(1 / 29))).g, wide = texture(mac, P.xz.mul(1 / 43)).b;
  const sheet = smoothstep(0.42, 0.68, run.mul(0.62).add(thin.mul(0.42))), glaze = sheet.mul(smoothstep(0.3, 0.6, wide)).toVar(); let k: N = mix(float(0.36), float(0.74), sheet);
  if (marks) { const v = uv().y.mul(15).add(run.mul(1.1)), line = abs(fract(v.mul(1 / 2.6)).sub(0.5)).mul(2.6), low = oneMinus(smoothstep(0.2, 1.5, uv().y)); k = k.mul(oneMinus(oneMinus(smoothstep(0.05, 0.32, line)).mul(low).mul(0.5))); }
  m.colorNode = (m.colorNode as N).mul(k).mul(vec3(0.97, 0.99, 1.03)); m.roughnessNode = mix(m.roughnessNode as N, float(0.26), glaze.mul(0.8));
  m.aoNode = m.aoNode ? (m.aoNode as N).mul(0.1) : float(0.1); // (what the glaze mirrors is the sky outside: under the roof it stood as ragged white patches)
  return m;
}
