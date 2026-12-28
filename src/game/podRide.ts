// Engines that float on their own inside their bank (plan 3MC): the upper pair of the Quartett V-4, all six of the Sextant.
// One relative morph target per engine: no extra draw, and nothing is uploaded per picture. Every engine moves only TOWARDS the middle of
// the pod (`PodLayout.ride`), so the measured hull and the collision shape stay as they are. No browser code in here, the node checks load it.
import * as THREE from 'three';
import type { PodLayout } from './podLayouts';
import { cyl, PartBuilder, rbox, tube, type MatKey } from './podKit';
import { forge } from './forge';

/** The upper pair of the Quartett V-4 sinks up to 15.8 cm towards the lower one. */
export const STACK_TRAVEL = 0.158;
export const stackPhase = (side: number, t: number) => 0.5 + 0.34*Math.sin(t*(2.48 + side*0.28) + side) + 0.16*Math.sin(t*5.1 - side*1.7);

/** Springs of the Sextant: neighbours have different ones, so the three of a side never nod together. (rad/s, share of critical damping) */
const PITCH = [17.6, 21.4, 14.2], DAMP = 0.2;

/** Where the engines of one pod are right now. One instance per pod; near and middle stage of a Gegner share it. */
export class Ride {
  /** offset against the bank (m) and its speed, how far a dead engine has sunk (0..1) – per engine of the layout */
  private readonly y: Float64Array; private readonly v: Float64Array; private readonly low: Float64Array;
  private last = -1; private readonly was = [0, 0]; private readonly fast = [0, 0];
  /** engines that have flamed out: they hang on their stop */
  out: readonly boolean[] = [];
  constructor(private readonly L: PodLayout) { const n = L.engines.length; this.y = new Float64Array(n); this.v = new Float64Array(n); this.low = new Float64Array(n); }

  /** `left` / `right`: how high the two banks stand (m). A bank that jumps leaves its engines behind for a moment. */
  step(t: number, left: number, right: number) {
    if (this.L.floatingStack) return;
    const fresh = this.last < 0 || t < this.last || t - this.last > 0.5, dt = fresh ? 0 : t - this.last, now = [left, right]; this.last = t;
    if (fresh) { this.y.fill(0); this.v.fill(0); this.fast.fill(0); this.was[0] = left; this.was[1] = right; return; }
    if (dt < 1e-6) return;
    const n = Math.min(24, Math.ceil(dt * 160)), h = dt / n;
    for (const b of [0, 1]) { const speed = (now[b] - this.was[b]) / dt, kick = THREE.MathUtils.clamp(speed - this.fast[b], -3, 3); this.fast[b] = speed; this.was[b] = now[b];
      this.L.engines.forEach((e, i) => {
        if ((e.x < 0 ? 0 : 1) !== b || !this.L.ride?.[i]) return;
        const w = PITCH[(i >> 1) % 3];
        for (let k = 0; k < n; k++) { this.v[i] -= kick / n; this.v[i] += (-w * w * this.y[i] - 2 * DAMP * w * this.v[i]) * h; this.y[i] += this.v[i] * h; }
        this.low[i] += ((this.out[i] ? 1 : 0) - this.low[i]) * (1 - Math.exp(-2.6 * dt));
      });
    }
  }
  /** share of its way engine `i` has gone, 0..1 */
  at(i: number, t: number) {
    const e = this.L.engines[i], way = this.L.ride?.[i]; if (!way) return 0;
    if (this.L.floatingStack) return stackPhase(e.x < 0 ? -1 : 1, t);
    const idle = 0.17 * Math.sin(t * (2.1 + 0.37 * i) + 1.9 * i) + 0.08 * Math.sin(t * (5.3 + 0.23 * i) - 2.3 * i);
    const free = 0.5 + 0.5 * Math.tanh(2 * (idle + this.y[i] / way)); // (runs softly into both stops)
    return free + ((way > 0 ? 0.03 : 0.97) - free) * this.low[i];
  }
  /** height against the place it was built at (m) */
  lift(i: number, t: number) { return (this.L.ride?.[i] ?? 0) * this.at(i, t); }
}

/** Who carries a run of vertices: one engine, the coil between two of them, or (`null`) whatever engine is near – a pipe from one to the other bends. */
export interface Link { a: number; b: number; /** lower end and way to the upper one, in the space of the geometry */ from: THREE.Vector3; way: THREE.Vector3 }
export type Carrier = number | Link | null;
export interface Run { n: number; who: Carrier }

/** One target per moving engine out of `engines` (indices into the layout). `runs` name the carriers in the order the vertices were merged,
 *  `at` = where an engine sits in the space of the geometry. */
export function rideTargets(g: THREE.BufferGeometry, runs: Run[], L: PodLayout, engines: number[], at: (i: number) => THREE.Vector3) {
  const movers = engines.filter(i => L.ride?.[i]); if (!movers.length) return;
  const pos = g.attributes.position, n = pos.count, sum = runs.reduce((s, r) => s + r.n, 0);
  if (sum !== n) throw new Error(`podRide: ${sum} vertices have a carrier, the mesh has ${n}`);
  const delta = movers.map(() => new Float32Array(3 * n)), seats = engines.map(at), q = new THREE.Vector3(), w = new Map<number, number>();
  let i = 0;
  for (const { n: count, who } of runs) for (const end = i + count; i < end; i++) {
    if (typeof who === 'number') { const k = movers.indexOf(who); if (k >= 0) delta[k][3*i+1] = L.ride![who]; continue; }
    q.fromBufferAttribute(pos, i); w.clear();
    if (who) { const s = THREE.MathUtils.clamp(q.sub(who.from).dot(who.way) / who.way.lengthSq(), 0, 1); w.set(who.a, 1 - s); w.set(who.b, s); }
    else { let all = 0; engines.forEach((e, k) => { const d = Math.max(0.03, Math.hypot(q.x - seats[k].x, q.y - seats[k].y) - L.engines[e].spec.R), s = 1 / (d * d); all += s; w.set(e, s); }); for (const e of engines) w.set(e, w.get(e)! / all); }
    movers.forEach((e, k) => { delta[k][3*i+1] = L.ride![e] * (w.get(e) ?? 0); });
  }
  addTargets(g, movers, delta);
}
export function addTargets(g: THREE.BufferGeometry, movers: number[], delta: Float32Array[]) {
  g.morphTargetsRelative = true; g.morphAttributes.position = delta.map(d => new THREE.BufferAttribute(d, 3));
  g.userData.suspension = movers;
}
/** The same for the energy binder of a coupling: each end stays on its engine (`uv.x` runs from a to b). */
export function binderTargets(g: THREE.BufferGeometry, L: PodLayout, a: number, b: number) {
  const n = g.attributes.position.count, uv = g.attributes.uv, movers = [a, b].filter(i => L.ride?.[i]); if (!movers.length) return;
  addTargets(g, movers, movers.map(e => { const d = new Float32Array(3 * n); for (let i = 0; i < n; i++) d[3*i+1] = L.ride![e] * (e === b ? uv.getX(i) : 1 - uv.getX(i)); return d; }));
}

const UP = new THREE.Vector3(0, 1, 0);
/** Spring struts of one side in body space (`PodLayout.struts` describes the right one): the rod rides on the lower engine, the barrel on the
 *  upper one, and the coil between them is really pressed together. `fine` 0 = Gegner, 1 = own racer, 2 = own racer from Ultra. */
export function springStruts(L: PodLayout, side: -1 | 1, seg: number, fine: 0 | 1 | 2): { who: Carrier; parts: Map<MatKey, THREE.BufferGeometry> }[] {
  const out: { who: Carrier; parts: Map<MatKey, THREE.BufferGeometry> }[] = [], n = fine > 1 ? 9 : fine ? 7 : 5;
  for (const s of (L.struts ?? []).filter(q => fine || !q.near)) forge(seg, () => {
    const a = side > 0 ? s.a : s.a ^ 1, b = side > 0 ? s.b : s.b ^ 1; // (the engines of a pair are neighbours in the layout)
    const from = new THREE.Vector3(side * s.from[0], s.from[1], s.from[2]), to = new THREE.Vector3(side * s.to[0], s.to[1], s.to[2]), way = to.clone().sub(from), len = way.length();
    const m = new THREE.Matrix4().compose(from, new THREE.Quaternion().setFromUnitVectors(UP, way.clone().normalize()), new THREE.Vector3(1, 1, 1));
    const put = (pb: PartBuilder, k: MatKey, g: THREE.BufferGeometry, y: number) => pb.add(k, g.translate(0, y, 0), m);
    /** the arm that carries one end: from the skin of its engine out to the pin */
    const arm = (pb: PartBuilder, e: number, pin: THREE.Vector3) => { const q = L.engines[e], d = Math.hypot(pin.x - q.x, pin.y - q.y), k = (q.spec.R * 0.93) / d, root = new THREE.Vector3(q.x + (pin.x - q.x) * k, q.y + (pin.y - q.y) * k, pin.z), out = pin.clone().sub(root), l = out.length() + 0.05;
      const g = fine > 1 ? rbox(0.12, l, 0.2, 0.014) : new THREE.BoxGeometry(0.12, l, 0.2); pb.add('dark', g.translate(0, l / 2, 0), new THREE.Matrix4().compose(root, new THREE.Quaternion().setFromUnitVectors(UP, out.normalize()), new THREE.Vector3(1, 1, 1)));
      if (fine) pb.add('steel', cyl(0.05, 0.05, 0.26, 7).rotateX(Math.PI / 2), new THREE.Matrix4().setPosition(pin)); };
    const rod = new PartBuilder(), barrel = new PartBuilder(), coil = new PartBuilder();
    arm(rod, a, from); put(rod, 'chrome', cyl(0.03, 0.03, len * 0.62, n), len * 0.31); put(rod, 'dark', cyl(0.1, 0.106, 0.03, n + 2), len * 0.13);
    arm(barrel, b, to); put(barrel, 'steel', cyl(0.058, 0.058, len * 0.5, n), len * 0.75); put(barrel, 'dark', cyl(0.108, 0.096, 0.04, n + 2), len * 0.84);
    if (fine > 1) put(barrel, 'chrome', cyl(0.07, 0.07, 0.026, 10), len * 0.89);
    const turns = fine ? 5.5 : 4.5, steps = fine > 1 ? 10 : fine ? 7 : 5, pts: THREE.Vector3[] = [], y0 = len * 0.15, y1 = len * 0.82;
    for (let i = 0; i <= turns * steps; i++) { const w = i / steps * 2 * Math.PI; pts.push(new THREE.Vector3(Math.cos(w) * 0.084, y0 + (y1 - y0) * i / (turns * steps), Math.sin(w) * 0.084)); }
    coil.add('hull', tube(pts, 0.0165, pts.length - 1, 3), m, [0, 0, 3]); // (second paint channel)
    out.push({ who: a, parts: rod.build() }, { who: b, parts: barrel.build() }, { who: { a, b, from, way }, parts: coil.build() });
  });
  return out;
}
