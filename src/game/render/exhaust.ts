// Exhaust plume of the player's pod (plan step 3D): a short ray march through the jet instead of two painted cones. Core, mantle and shock
// cells are densities in the space of the nozzle, so the jet has depth from every side, also from right behind it.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { SplitJet } from '../podNozzleForms';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { Fn, Loop, atan, attribute, cameraPosition, clamp, cos, dot, exp, float, length, max, min, mix, modelScale, modelWorldMatrixInverse, normalize, oneMinus, positionLocal, pow, sin, smoothstep, uniform, userData, varying, vec3, vec4, vertexColor } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

/** Hull of a jet: `SIDES` corners round it, `MOUTH` outlet radii wide where it starts, `WIDE` at its end, `LONG` times the plain flame. It starts at the
 *  throat, deep inside the nozzle. Until 2026-12-29 it was a box as wide there as at its end, and its corners stood out through flaps that narrow aft. */
const SIDES = 12, MOUTH = 0.5, WIDE = 1.62, LONG = 1.3;
export const JET_INDEX = SIDES * 12;
const jetHull = (r: number, len: number) => new THREE.CylinderGeometry(r * MOUTH, r * WIDE, len * LONG, SIDES, 1).rotateX(Math.PI / 2).translate(0, 0, -len * LONG / 2);

/** A box that only adds light. It covers as much as it shines: with full opacity (what three adds up for `AdditiveBlending`) it turned the
 *  see-through picture of the main menu into a black block round the pod (user, 2026-12-27). */
export function lightOnly(mat: THREE.MeshBasicNodeMaterial, light: N) {
  mat.blending = THREE.CustomBlending; mat.blendSrc = THREE.OneFactor; mat.blendDst = THREE.OneFactor; mat.blendSrcAlpha = THREE.OneFactor; mat.blendDstAlpha = THREE.OneMinusSrcAlphaFactor;
  const l = light.toVar(); mat.colorNode = l; mat.opacityNode = clamp(max(l.x, max(l.y, l.z)), 0, 1); return mat;
}

/** Radius and length of a jet; `split`: several of them in a ring, all in one hull that starts at their lips. */
/** The mouth of its nozzle (`markOutlet`, podEngineKit.ts): distance of the lip behind the root of the jet, clear radius, slant of the lip across x and y. */
export type Port = [number, number, number, number];
export interface JetSize { r: number; len: number; split?: SplitJet; port?: Port }
const portOf = (g: THREE.BufferGeometry, i = 0): Port | undefined => { const a = g.attributes.aPort; return a && a.getX(i) > 0 ? [a.getX(i), a.getY(i), a.getZ(i), a.getW(i)] : undefined; };
/** The same mouth in the frame of a jet that is stretched by `z` and pinched by `x`. */
const portIn = (port: N, x: N, z: N) => vec4(port.x.div(z), port.y.div(x), port.zw.mul(x).div(z));
/** Hull round one jet in the frame of `flameGeo`: outlet at z = 0, flowing towards -z. Its size stays in `userData.jet`. */
export function plumeBox(flame: THREE.BufferGeometry) {
  if (!flame.boundingBox) flame.computeBoundingBox();
  const J = flame.userData.jets as SplitJet | undefined, b = flame.boundingBox!, len = -b.min.z;
  if (J) { const r = J.r * 1.18, l = len * LONG, g = new THREE.CylinderGeometry(J.at + r * 1.3, J.at + r * 2, l, SIDES, 1).rotateX(Math.PI / 2).translate(0, 0, -J.lip - l / 2); g.userData.jet = { r, len, split: J }; return g; }
  const r = Math.max(b.max.x, b.max.y), g = jetHull(r, len);
  g.userData.jet = { r, len, port: portOf(flame) };
  return g;
}

/** Light gathered along one ray through a jet, in the frame of the nozzle (outlet at z = 0, flow towards -z). `eye` and `hit` = camera and near side of the hull. */
function march(eye: N, hit: N, R: N, L: N, steps: number, u: { colour: N; time: N; power: N; pinch: N; phase: N }, split?: SplitJet, port?: N): N {
  const way = hit.sub(eye).toVar(), t0 = length(way).toVar(), dir = normalize(way).toVar(), pinch = u.pinch, clock = u.time;
  // where the ray leaves the box
  const inv = vec3(1).div(dir.add(vec3(1e-5))), half = split ? R.mul(2).add(split.at) : R.mul(WIDE), nose = -(split?.lip ?? 0), hi = vec3(half, half, nose), lo = vec3(half.negate(), half.negate(), L.mul(-LONG).add(nose)), far = max(hi.sub(eye).mul(inv), lo.sub(eye).mul(inv));
  const dt = max(min(far.x, min(far.y, far.z)).sub(t0), 0).div(steps).toVar(), light = vec3(0).toVar();
  // Inside the nozzle the jet is only seen through the mouth. The hull is wider than the lip further aft, and a ray that entered it there ran on through the
  // flaps into the fire behind them: the jet shone through the side of the nozzle (user, issue 32, 2026-12-29). `inside` > 0 = in front of the plane of the lip.
  const inside = (p: N) => p.z.add(port.x).sub(dot(port.zw, p.xy)), rise = port && dir.z.sub(dot(port.zw, dir.xy)).toVar(), start = port && inside(eye).toVar();
  const open = port && start.lessThan(0).and(rise.greaterThan(0)).select(oneMinus(smoothstep(0.92, 1.0, length(vec3(eye.xy.sub(dir.xy.mul(start.div(rise.max(1e-4)))), 0)).div(port.y))), float(0)).toVar();
  Loop(steps, ({ i }: N) => {
    const p = eye.add(dir.mul(t0.add(dt.mul(float(i).add(0.5))))).toVar(), z = p.z.sub(nose).div(L.negate()).toVar(), x = p.x.div(R).toVar(), y = p.y.div(R).toVar(), rho = length(vec3(x, y, 0)).toVar();
    if (split) { // several jets for the price of one: turn the point into the sector of the nearest exhaust. Further aft they draw together
      const s = Math.PI * 2 / split.n, k = atan(x, y).div(s).add(0.5).floor().mul(s).toVar(), tx = x.mul(cos(k)).sub(y.mul(sin(k))).toVar(), ty = x.mul(sin(k)).add(y.mul(cos(k))).toVar();
      x.assign(tx); y.assign(ty.sub(float(split.at).div(R).mul(oneMinus(smoothstep(0, 0.8, z).mul(0.5)))));
    }
    // eddies carried along with the gas, three sizes; the edge frays more the further it gets
    const flow = z.mul(9).sub(clock.mul(9)).add(u.phase.x).toVar();
    const eddy = sin(x.mul(3.1).add(flow.mul(1.3))).mul(sin(y.mul(2.7).sub(flow.mul(1.1)))).mul(0.52)
      .add(sin(x.mul(6.3).sub(flow.mul(2.3)).add(1.7)).mul(sin(y.mul(5.9).add(flow.mul(1.9)))).mul(0.3))
      .add(sin(x.mul(11.3).add(flow.mul(3.7))).mul(sin(y.mul(9.7).sub(flow.mul(3.1)))).mul(0.18)).toVar();
    const q = length(vec3(x, y, 0)).add(eddy.mul(z.mul(0.62).add(0.07))).max(0).toVar();
    const coreR = mix(mix(float(0.72), float(0.56), pinch), float(0.2), smoothstep(0, 0.7, z)), wrapR = z.mul(0.62).add(0.95);
    const core = exp(q.div(coreR).pow(2).mul(-2.5)).mul(exp(z.mul(-2.7)));
    const wrap = exp(q.div(wrapR).pow(2).mul(-2.8)).mul(exp(z.mul(-2.1))).mul(eddy.mul(0.85).add(0.6).max(0.03));
    // shock cells: they stand still in the jet and draw together under thrust
    const cell = z.div(mix(float(0.25), float(0.175), pinch)).mul(6.28318).add(u.phase.y.mul(0.12)), beat = cos(cell).mul(0.5).add(0.5);
    // (a diamond: wide and bright where the waves meet, pinched to a thread between two cells)
    // (long and slender, running into the next one: short round cells looked like balls strung on the jet, 2026-12-27)
    const shock = pow(beat, 2.4).mul(exp(q.div(beat.mul(0.17).add(0.1)).pow(2).mul(-2.2))).mul(exp(z.mul(-3))).mul(smoothstep(0.12, 0.62, pinch));
    const ends = smoothstep(0, 0.02, z).mul(oneMinus(smoothstep(0.85, LONG, z))).mul(oneMinus(smoothstep(0.72, 0.95, rho.div(split ? z.mul(0.7 / LONG).add(1.3).add(float(split.at).div(R)) : z.mul((WIDE - MOUTH) / LONG).add(MOUTH)))));
    const cool = mix(u.colour, vec3(1, 0.33, 0.09), smoothstep(0.18, 0.95, z).mul(0.55));
    light.addAssign(cool.mul(wrap).mul(1.05).add(mix(u.colour, vec3(1, 0.94, 0.86), 0.6).mul(core).mul(mix(float(1.5), float(0.62), smoothstep(0.2, 0.7, pinch)))).add(vec3(1, 0.93, 0.84).mul(shock).mul(4.2)).mul(ends).mul(port ? mix(float(1), open, smoothstep(-0.02, 0.02, inside(p))) : float(1)).mul(dt.div(R)));
  });
  // looking straight into the jet the way through it is long: let it saturate, not burn out
  const lum = dot(light, vec3(0.3, 0.59, 0.11)), power = clamp(u.power, 0, 1.6);
  return light.mul(power).div(lum.mul(power).mul(0.36).add(1)).mul(1.15);
}

/** Same uniforms as `flameMaterial`, so the drive of the pod steers both kinds of flame alike. */
export function plumeMaterial(color: THREE.Color, jet: JetSize, steps: number) {
  const mat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.FrontSide });
  const u = { uColor: uniform(color.clone()), uTime: uniform(0), uPower: uniform(1), uPinch: uniform(0.2), uPhase: uniform(new THREE.Vector2()) };
  lightOnly(mat, Fn(() => march(modelWorldMatrixInverse.mul(vec4(cameraPosition, 1)).xyz.toVar(), positionLocal, float(jet.r), float(jet.len), steps, { colour: u.uColor, time: u.uTime, power: u.uPower, pinch: u.uPinch, phase: u.uPhase }, jet.split, jet.port && portIn(vec4(...jet.port), modelScale.x, modelScale.z)))()); // (the pod stretches and pinches the mesh of its jet, the nozzle stays)
  mat.userData.u = u;
  return mat;
}

/** One jet in the merged flames of a Gegner: its run in the index, the middle of its nozzle and its size. */
export interface JetRun { start: number; count: number; at: THREE.Vector3; r: number; len: number; flat: boolean; port: Port }
/** The assembly merges the cones of a bank. `aJet` keeps each corner in the frame of its own nozzle, so position - aJet names the nozzle. */
export function jetRuns(flames: THREE.BufferGeometry): JetRun[] {
  const p = flames.attributes.position, l = flames.attributes.aJet, ix = flames.index, out: (JetRun & { x: number; y: number })[] = []; if (!l) return [];
  for (let i = 0, n = ix ? ix.count : p.count; i < n; i++) {
    const k = ix ? ix.getX(i) : i, x = p.getX(k) - l.getX(k), y = p.getY(k) - l.getY(k), z = p.getZ(k) - l.getZ(k); let j = out[out.length - 1];
    if (!j || Math.hypot(j.at.x - x, j.at.y - y, j.at.z - z) > 1e-3) out.push(j = { start: i, count: 0, at: new THREE.Vector3(x, y, z), r: 0, len: 0, flat: false, port: portOf(flames, k) ?? [0, 9, 0, 0], x: 0, y: 0 });
    j.count++; j.x = Math.max(j.x, Math.abs(l.getX(k))); j.y = Math.max(j.y, Math.abs(l.getY(k))); j.len = Math.max(j.len, -l.getZ(k));
  }
  return out.map(({ x, y, ...j }) => ({ ...j, r: Math.max(x, y), flat: Math.max(x, y) > 1.35 * Math.min(x, y) }));
}
/** One hull of `JET_INDEX` corners per jet, in the order of `runs`. */
export function jetBoxes(runs: JetRun[], colour: THREE.Color) {
  const parts = runs.map(j => {
    const g = jetHull(j.r, j.len), n = g.attributes.position.count, fill = (w: number, v: number[]) => new THREE.BufferAttribute(new Float32Array(n * w).map((_, i) => v[i % w]), w);
    g.setAttribute('aJet', g.attributes.position.clone()); g.setAttribute('aBase', fill(3, [j.at.x, j.at.y, j.at.z])); g.setAttribute('aSize', fill(2, [j.r, j.len])); g.setAttribute('aPort', fill(4, j.port)); g.setAttribute('color', fill(3, [colour.r, colour.g, colour.b]));
    return g.translate(j.at.x, j.at.y, j.at.z);
  });
  const g = mergeGeometries(parts, false)!; parts.forEach(q => q.dispose()); g.computeBoundingSphere(); g.boundingSphere!.radius *= 1.6; // (`reach` stretches the jet)
  return g;
}
let rivals: THREE.MeshBasicNodeMaterial | null = null;
/** The jets of all near Gegner on Ultra and Extrem: the same gas as the player's, with fewer steps. Values travel with each mesh as in `sharedOpponentFlameMaterial`. */
export function rivalPlume(time: N) {
  if (rivals) return rivals;
  const mat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.FrontSide });
  const base = attribute('aBase', 'vec3'), size = varying(attribute('aSize', 'vec2')), port = varying(attribute('aPort', 'vec4')), local = attribute('aJet', 'vec3'), pinch = userData('pinch', 'float'), aim = userData('aim', 'vec3'), reach = userData('reach', 'float');
  const slim = mix(float(1.1), float(0.62), pinch);
  mat.positionNode = base.add(vec3(local.xy.mul(slim), 0)).sub(aim.mul(local.z).mul(reach));
  lightOnly(mat, Fn(() => {
    // back into the frame of the nozzle: undo the turn, the length and the pinch, which are linear, so the ray stays straight
    const at = varying(base), jet = (p: N) => { const q = p.sub(at), s = q.z.div(min(aim.z.mul(reach), -0.02)); return vec3(q.xy.sub(aim.xy.mul(s).mul(reach)).div(slim), s.negate()); };
    return march(jet(modelWorldMatrixInverse.mul(vec4(cameraPosition, 1)).xyz).toVar(), jet(positionLocal), size.x, size.y, 9, { colour: varying(vertexColor().rgb), time, power: userData('power', 'float'), pinch, phase: userData('jetPhase', 'vec2') }, undefined, portIn(port, slim, aim.z.abs().mul(reach).max(0.02)));
  })()); mat.userData.shared = true;
  return rivals = mat;
}
