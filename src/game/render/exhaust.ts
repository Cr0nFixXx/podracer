// Exhaust plume (plan step 3D): a short ray march through the jet instead of painted cones, so it has depth from every side, also from right behind it.
// Since 2026-12-29 (issue 32) it is drawn in metres and hangs on the lip of its nozzle, not on the fire deep inside: at the lip it is as wide as the
// opening, whatever the thrust does further aft. Before, the whole mesh was pinched to 65 % under thrust and had faded before it left the nozzle, so the jet
// stood free in front of the outlet. What it looks like behind the lip is written per racer in podJets.ts.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { JetLook } from '../podJets';
import type { SplitJet } from '../podNozzleForms';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { Fn, Loop, abs, atan, attribute, cameraPosition, clamp, cos, dot, exp, float, length, max, min, mix, modelWorldMatrixInverse, normalize, oneMinus, pow, sin, smoothstep, step, uniform, userData, varying, vec2, vec3, vec4, vertexColor } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

/** The mouth of a nozzle (`markOutlet`, podEngineKit.ts): distance of the lip behind the root of the jet, clear radius, slant of the lip across x and y. */
export type Port = [number, number, number, number];
/** `r`, `rx`: half height and half width of the opening (the same but for a slot), `gape`: how far the lip travels at full aperture, `len`: length of the plain flame. */
export interface JetSize { r: number; rx: number; len: number; gape: number; split?: SplitJet; port: Port }

/** Hull: `SIDES` corners round it, one ring just inside the lip, one on it, two behind it. `LONG` times the plain flame. */
const SIDES = 14, LONG = 1.3, RINGS = [-1, 0, 0.26, 1], GROW = 1.25;
export const JET_INDEX = SIDES * 6 * RINGS.length;
/** Corner of the hull in metres: direction round the axis, ring `t`. The same sum as `hullNode`. */
function hullPoint(x: number, y: number, t: number, j: JetSize, wide: number) {
  const o = Math.max(0, t), k = t < 0 ? 0.92 : 1.045 + o * (wide * GROW + 0.35), at = j.split?.at ?? 0, X = x * (j.rx * k + at), Y = y * (j.r * k + at);
  return [X, Y, (j.port[2] * X + j.port[3] * Y) * (1 - o) ** 4 - j.port[0] + (t < 0 ? j.r * 0.14 : -o * j.len * LONG)];
}
function hullNode(h: N, R: N, L: N, port: N, wide: N, at: number): N {
  const o = h.z.max(0), k = mix(o.mul(wide.mul(GROW).add(0.35)).add(1.045), float(0.92), step(h.z, -0.5)), xy = h.xy.mul(R.mul(k).add(at));
  return vec3(xy, dot(port.zw, xy).mul(pow(oneMinus(o), 4)).sub(port.x).add(mix(o.mul(L).mul(-LONG), R.y.mul(0.14), step(h.z, -0.5))));
}
function hullGeo(j: JetSize, wide = 0.6) {
  const P: number[] = [], H: number[] = [], I: number[] = [], put = (x: number, y: number, t: number) => { P.push(...hullPoint(x, y, t, j, wide)); H.push(x, y, t); };
  for (const t of RINGS) for (let i = 0; i < SIDES; i++) { const a = i / SIDES * 2 * Math.PI; put(Math.cos(a), Math.sin(a), t); }
  put(0, 0, RINGS[0]); put(0, 0, RINGS[RINGS.length - 1]); const c = RINGS.length * SIDES, e = c - SIDES;
  for (let i = 0; i < SIDES; i++) {
    const n = (i + 1) % SIDES; for (let k = 0; k < RINGS.length - 1; k++) { const a = k * SIDES + i, d = k * SIDES + n; I.push(a, a + SIDES, d + SIDES, a, d + SIDES, d); }
    I.push(c, i, n, c + 1, e + n, e + i);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aHull', new THREE.Float32BufferAttribute(H, 3)); g.setIndex(I); return g;
}

/** A box that only adds light. It covers as much as it shines: with full opacity (what three adds up for `AdditiveBlending`) it turned the
 *  see-through picture of the main menu into a black block round the pod (user, 2026-12-27). */
export function lightOnly(mat: THREE.MeshBasicNodeMaterial, light: N) {
  mat.blending = THREE.CustomBlending; mat.blendSrc = THREE.OneFactor; mat.blendDst = THREE.OneFactor; mat.blendSrcAlpha = THREE.OneFactor; mat.blendDstAlpha = THREE.OneMinusSrcAlphaFactor;
  const l = light.toVar(); mat.colorNode = l; mat.opacityNode = clamp(max(l.x, max(l.y, l.z)), 0, 1); return mat;
}

/** Size and mouth of the jet whose cone this is, as `markOutlet` wrote them on every corner. */
export function jetOf(flame: THREE.BufferGeometry, i = 0): JetSize {
  const p = flame.attributes.aPort, m = flame.attributes.aGape, port: Port = [p.getX(i), p.getY(i), p.getZ(i), p.getW(i)];
  return { r: port[1], rx: m.getY(i), len: m.getZ(i), gape: m.getX(i), port, split: flame.userData.jets as SplitJet | undefined };
}
/** Hull round one jet (all of them, if the engine has several) in the frame of `flameGeo`: root at z = 0, flowing towards -z. Its size stays in `userData.jet`. */
export function plumeBox(flame: THREE.BufferGeometry, wide?: number) { const jet = jetOf(flame), g = hullGeo(jet, wide); g.userData.jet = jet; return g; }

interface Shape { wide: N; cells: N; rag: N; hollow: N; twist: N; hot: N; folds?: number; deep?: number }
interface Drive { colour: N; time: N; power: N; pinch: N; phase: N }
/** Height of the plane of the lip over (x, y). What lies in front of it is inside the nozzle. */
const lipAt = (xy: N, port: N) => dot(port.zw, xy).sub(port.x);
/** Distance from the axis in outlet radii; a slot is a box with round corners */
const span = (xy: N, R: N) => { const v = xy.div(R), s = v.mul(v); return mix(length(v), pow(dot(s, s), 0.25), step(1.35, R.x.div(R.y))); };

/** Light gathered along one ray through a jet, in metres in the frame of the nozzle. `eye` and `hit` = camera and near side of the hull. */
function march(eye: N, hit: N, R: N, L: N, port: N, steps: number, u: Drive, s: Shape, split?: SplitJet): N {
  const way = hit.sub(eye).toVar(), t0 = length(way).toVar(), dir = normalize(way).toVar(), pinch = u.pinch, clock = float(u.time), at = split?.at ?? 0;
  // where the ray leaves the box round it; ahead it reaches a little into the nozzle
  const half = R.mul(s.wide.mul(GROW).add(1.4)).add(at).toVar(), tilt = dot(abs(port.zw), R.add(at)).toVar(), inv = vec3(1).div(dir.add(vec3(1e-5)));
  const hi = vec3(half, tilt.sub(port.x).add(min(port.x, R.y.mul(1.7)))), lo = vec3(half.negate(), L.mul(-LONG).sub(port.x).sub(tilt)), out = max(hi.sub(eye).mul(inv), lo.sub(eye).mul(inv));
  const dt = max(min(out.x, min(out.y, out.z)).sub(t0), 0).div(steps).toVar(), light = vec3(0).toVar();
  // several jets for the price of one: turn the point into the sector of the nearest exhaust. Further aft they draw together
  const fold = (p: N, z: N) => { if (!split) return p; const w = Math.PI * 2 / split.n, k = atan(p.x, p.y).div(w).add(0.5).floor().mul(w).toVar(), y = p.x.mul(sin(k)).add(p.y.mul(cos(k))); return vec2(p.x.mul(cos(k)).sub(p.y.mul(sin(k))), y.sub(oneMinus(smoothstep(0, 0.8, z).mul(0.5)).mul(split.at))); };
  // Inside the nozzle the jet is only seen through the mouth: a ray that would pass through the wall gathers nothing in front of the plane of the lip
  // (until 2026-12-29 the fire shone through the side of the nozzle).
  const rise = dir.z.sub(dot(port.zw, dir.xy)).toVar(), start = lipAt(eye.xy, port).sub(eye.z).toVar();
  const open = start.greaterThan(0).and(rise.greaterThan(0)).select(oneMinus(smoothstep(0.93, 1.0, span(fold(eye.xy.add(dir.xy.mul(start.div(rise.max(1e-4)))), float(0)), R))), float(0)).toVar();
  Loop(steps, ({ i }: N) => {
    const p = eye.add(dir.mul(t0.add(dt.mul(float(i).add(0.5))))).toVar(), d = lipAt(p.xy, port).sub(p.z).toVar(), z = d.max(0).div(L).toVar(), f = fold(p.xy, z).toVar(), v = f.div(R).toVar();
    // eddies carried along with the gas, three sizes; the edge frays more the further it gets, the streaks of a swirl are wound round the axis
    const flow = z.mul(9).sub(clock.mul(9)).add(u.phase.x).toVar(), turn = s.twist.mul(z.mul(2.6).add(clock.mul(1.6))).toVar();
    const x = v.x.mul(cos(turn)).sub(v.y.mul(sin(turn))).toVar(), y = v.x.mul(sin(turn)).add(v.y.mul(cos(turn))).toVar();
    const eddy = sin(x.mul(3.1).add(flow.mul(1.3))).mul(sin(y.mul(2.7).sub(flow.mul(1.1)))).mul(0.52)
      .add(sin(x.mul(6.3).sub(flow.mul(2.3)).add(1.7)).mul(sin(y.mul(5.9).add(flow.mul(1.9)))).mul(0.3))
      .add(sin(x.mul(11.3).add(flow.mul(3.7))).mul(sin(y.mul(9.7).sub(flow.mul(3.1)))).mul(0.18)).mul(s.rag).toVar();
    // the edge: on the wall of the nozzle at the lip, then a short neck under thrust, then wider and softer. Lobes of the lip live on for a while
    let edge: N = z.mul(s.wide).mul(1.15).add(1).sub(sin(min(z.mul(s.cells).mul(1.4), 1).mul(Math.PI)).mul(exp(z.mul(-3))).mul(pinch).mul(0.13));
    if (s.folds) edge = edge.sub(oneMinus(cos(atan(v.y, v.x).mul(s.folds))).mul(0.5 * (s.deep ?? 0)).mul(exp(z.mul(-5))));
    const q = span(f, R).add(eddy.mul(z.mul(0.55).add(0.02))).max(0).toVar(), far = d.max(0).div(R.y).toVar(), soft = max(z.mul(0.85), far.mul(0.075)).add(0.045).toVar(), E = edge.toVar(); // (a slim jet frays as fast as a wide one, counted in its own radii)
    const pit = s.hollow.mul(oneMinus(smoothstep(0, 0.42, z))).toVar(), solid = mix(float(1), smoothstep(pit.sub(0.14), pit.add(0.10), q), step(0.02, pit)).toVar();
    const torn = smoothstep(0.5, 7, far).toVar(); // (0 at the lip, 1 some radii behind it)
    // the gas burns where it meets the air: its skin shines, the inside is thin. Evenly filled it looked like a solid, orange body in front of dark ground
    const skin = smoothstep(0.30, 0.95, q.div(E.max(0.1))).mul(0.42).add(0.58);
    const body = oneMinus(smoothstep(E.sub(soft), E.add(soft.mul(0.35)), q)).mul(exp(z.mul(-2.1))).mul(eddy.mul(mix(float(0.45), float(0.95), torn)).add(mix(float(0.80), float(0.66), torn)).max(0.03)).mul(skin).mul(solid);
    const off = q.sub(E).add(0.05).div(z.mul(0.5).add(0.055)).toVar(), rim = exp(off.mul(off).mul(-2.5)).mul(exp(z.mul(-9))); // (squared by hand: `pow` of a negative number is no number on a GPU and put the whole jet out)
    // white fire: a cone that stands on the outlet and closes behind it, longer under thrust
    const tip = mix(float(1.5), float(3.5), pinch).mul(s.hot), rc = oneMinus(far.div(tip)).mul(0.86);
    const core = oneMinus(smoothstep(rc.sub(0.42), rc.add(0.06), q)).mul(step(far, tip)).mul(oneMinus(far.div(tip).clamp(0, 1).mul(0.55))).mul(solid);
    // shock cells: they stand still in the jet, wide and bright where the waves meet, drawn to a slender neck between two of them. (Long and run together: short round ones looked like
    // pearls on a string)
    const beat = cos(z.mul(s.cells).mul(6.28318 / 0.64).add(u.phase.y.mul(0.12))).mul(0.5).add(0.5);
    const shock = pow(beat, 1.25).mul(0.75).add(0.25).mul(exp(q.div(beat.mul(0.24).add(0.13)).pow(2).mul(-2.2))).mul(exp(z.mul(-3.4))).mul(smoothstep(0.12, 0.62, pinch)).mul(smoothstep(0.02, 0.12, z)).mul(solid);
    const cool = mix(u.colour, vec3(1, 0.36, 0.11), smoothstep(0.25, 1.0, z).mul(0.45)), white = mix(u.colour, vec3(1, 0.94, 0.86), 0.62);
    const gas = cool.mul(body.mul(oneMinus(smoothstep(1.5, 9, far)).mul(0.30).add(0.42)).add(rim.mul(0.5))).add(white.mul(core).mul(mix(float(0.62), float(0.95), pinch)).mul(s.hot)).add(vec3(1, 0.93, 0.84).mul(shock).mul(1.9).mul(s.hot));
    light.addAssign(gas.mul(oneMinus(smoothstep(0.78, LONG * 0.98, z))).mul(mix(open.mul(mix(float(0.42), float(0.16), smoothstep(0.35, 0.9, q))), float(1), smoothstep(-0.05, 0.03, d))).mul(dt.div(R.y))); // (inside it burns in the middle and leaves the lining and the flame holders to be seen)
  });
  // looking straight into the jet the way through it is long: let it saturate, not burn out
  const lum = dot(light, vec3(0.3, 0.59, 0.11)), power = clamp(u.power, 0, 1.6).mul(0.86);
  return light.mul(power).div(lum.mul(power).mul(0.36).add(1)).mul(1.1);
}

/** Opening at this moment: the flaps breathe with the thrust, those of a slot only up and down */
const mouth = (size: N, gape: N, open: N) => vec2(size.x.add(gape.mul(open).mul(oneMinus(step(1.35, size.x.div(size.y))))), size.y.add(gape.mul(open))).max(0.05);

/** Same uniforms as `flameMaterial`, so the drive of the pod steers both kinds of flame alike. What belongs to one nozzle travels with its mesh (`jetData`). */
export function plumeMaterial(color: THREE.Color, jet: JetSize, steps: number, look: JetLook) {
  const mat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.FrontSide });
  const u = { uColor: uniform(color.clone()), uTime: uniform(0), uPower: uniform(1), uPinch: uniform(0.2), uPhase: uniform(new THREE.Vector2()) };
  const size = userData('size', 'vec3'), port = userData('port', 'vec4'), R = mouth(size.xy, userData('gape', 'float'), userData('open', 'float')), L = size.z.mul(userData('reach', 'float')).max(0.05), k = (v: number) => float(v);
  const M = hullNode(attribute('aHull', 'vec3'), R, L, port, k(look.wide), jet.split?.at ?? 0); mat.positionNode = M;
  lightOnly(mat, Fn(() => march(modelWorldMatrixInverse.mul(vec4(cameraPosition, 1)).xyz.toVar(), varying(M), R.toVar(), L.toVar(), port.toVar(), steps, { colour: u.uColor, time: u.uTime, power: u.uPower, pinch: u.uPinch, phase: u.uPhase },
    { wide: k(look.wide), cells: k(look.cells), rag: k(look.rag), hollow: k(look.hollow), twist: k(look.twist), hot: k(look.hot), folds: look.folds, deep: look.deep }, jet.split))());
  mat.userData.u = u;
  return mat;
}
/** What the mesh of a marched jet carries: size, mouth, how far the lip travels, where the flaps stand (`open`) and how long the jet burns (`reach`). */
export const jetData = (j: JetSize, long: number) => ({ size: new THREE.Vector3(j.rx, j.r, j.len * long), port: new THREE.Vector4(...j.port), gape: j.gape, open: 0, reach: 1 });

/** One jet in the merged flames of a Gegner: its run in the index, the middle of its nozzle and its size. */
export interface JetRun { start: number; count: number; at: THREE.Vector3; r: number; rx: number; len: number; gape: number; flat: boolean; port: Port }
/** The assembly merges the cones of a bank. `aJet` keeps each corner in the frame of its own nozzle, so position - aJet names the nozzle. */
export function jetRuns(flames: THREE.BufferGeometry): JetRun[] {
  const p = flames.attributes.position, l = flames.attributes.aJet, ix = flames.index, out: JetRun[] = []; if (!l) return [];
  for (let i = 0, n = ix ? ix.count : p.count; i < n; i++) {
    const k = ix ? ix.getX(i) : i, x = p.getX(k) - l.getX(k), y = p.getY(k) - l.getY(k), z = p.getZ(k) - l.getZ(k); let j = out[out.length - 1];
    if (!j || Math.hypot(j.at.x - x, j.at.y - y, j.at.z - z) > 1e-3) { const o = jetOf(flames, k); out.push(j = { start: i, count: 0, at: new THREE.Vector3(x, y, z), r: o.r, rx: o.rx, len: o.len, gape: o.gape, flat: o.rx > 1.35 * o.r, port: o.port }); }
    j.count++;
  }
  return out;
}
/** One hull of `JET_INDEX` corners per jet, in the order of `runs`. */
export function jetBoxes(runs: JetRun[], colour: THREE.Color, look: JetLook) {
  const parts = runs.map(j => {
    const g = hullGeo(j, look.wide), n = g.attributes.position.count, fill = (w: number, v: number[]) => new THREE.BufferAttribute(new Float32Array(n * w).map((_, i) => v[i % w]), w);
    g.setAttribute('aBase', fill(3, [j.at.x, j.at.y, j.at.z])); g.setAttribute('aSize', fill(4, [j.rx, j.r, j.len * look.long, j.gape])); g.setAttribute('aPort', fill(4, j.port)); g.setAttribute('color', fill(3, [colour.r, colour.g, colour.b]));
    return g.translate(j.at.x, j.at.y, j.at.z);
  });
  const g = mergeGeometries(parts, false)!; parts.forEach(q => q.dispose()); g.computeBoundingSphere(); g.boundingSphere!.radius *= 1.6; // (`reach` stretches the jet)
  return g;
}
/** The look of a racer for `rivalPlume`, which all Gegner share: two vectors on the mesh. Lobes are too small to see on a Gegner. */
export const rivalLook = (l: JetLook) => ({ look: new THREE.Vector4(l.wide, l.cells, l.rag, l.hollow), spin: new THREE.Vector2(l.twist, l.hot) });
let rivals: THREE.MeshBasicNodeMaterial | null = null;
/** The jets of all near Gegner on Ultra and Extrem: the same gas as the player's, with fewer steps. Values travel with each mesh as in `sharedOpponentFlameMaterial`. */
export function rivalPlume(time: N) {
  if (rivals) return rivals;
  const mat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.FrontSide });
  const base = attribute('aBase', 'vec3'), size = attribute('aSize', 'vec4'), port = attribute('aPort', 'vec4'), pinch = userData('pinch', 'float'), aim = userData('aim', 'vec3'), look = userData('look', 'vec4'), spin = userData('spin', 'vec2');
  const R = mouth(size.xy, size.w, userData('open', 'float')), L = size.z.mul(userData('reach', 'float')).max(0.05), M = hullNode(attribute('aHull', 'vec3'), R, L, port, look.x, 0);
  mat.positionNode = base.add(vec3(M.xy, 0)).sub(aim.mul(M.z)); // (`aim` points the way the gas flows, z is negative behind the nozzle)
  lightOnly(mat, Fn(() => {
    // back into the frame of the nozzle: undo the turn, which is linear, so the ray stays straight
    const q = modelWorldMatrixInverse.mul(vec4(cameraPosition, 1)).xyz.sub(varying(base)), s = q.z.div(min(aim.z, -0.02)), eye = vec3(q.xy.sub(aim.xy.mul(s)), s.negate()).toVar();
    return march(eye, varying(M), varying(R), varying(L), varying(port), 9, { colour: varying(vertexColor().rgb), time, power: userData('power', 'float'), pinch, phase: userData('jetPhase', 'vec2') }, { wide: look.x, cells: look.y, rag: look.z, hollow: look.w, twist: spin.x, hot: spin.y });
  })()); mat.userData.shared = true;
  return rivals = mat;
}
