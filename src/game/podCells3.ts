// Engines with an architecture of their own (plan step 3ZC, issue 32). Nothing here is cut out of a round skin: the bodies, the flaps and the rudders
// are modelled in Blender (src/assets/pods/blender/triebwerk.py), this file mounts them, hangs the wheels in and says what moves how.
//   Widder: two-spool turbine in an open frame · Nautil: centrifugal compressor and six stages inside nine ribs · Kestrel: five stages between two
//   bulkheads under spring leaves · Helix: ten wheels on one long drum in a girder. (Third draft, 29.12.2026: the second had cylinders, manifolds
//   and gaps one could look through. A pod flies on turbines, and nothing shows that better than full rows of blades.)
// `skin` stays the round body the racer had: damage, markings and add-on parts measure on it. Material-free, runs in the node audit.
import * as THREE from 'three';
import { ALLOY, Cell, vane, type Klappe } from './forge';
import { M4, PartBuilder, cyl, lathe, prof, radial, rbox, torus, tube } from './podKit';
import { Bau, D, HALF, PI, SIDES, V, electrode, fanOf, inner, kitPoints, towLug, type CellPlan } from './podCellShop';
import type { Plate } from './podMarks';
import type { WheelSpan } from './podVeil';
import type { EngineSpec } from './podParts';

const { sin, cos } = Math;
const E = (L: number, R: number) => ({ L, R } as EngineSpec);
const pm = (id: string, s: number) => id + (s < 0 ? '-' : '+');
type P3 = [number, number, number];

/** A flap from Blender: hinge in engine space of the right bank, angle from the top, size for the area rule and the damage model. */
const leaf = (cast: Klappe['cast'], at: number, p: P3, w: number, l: number, gain: number, o: Partial<Klappe> = {}): Klappe => ({ cast, at, hinge: p, half: w / 2 / Math.max(0.3, Math.hypot(p[0], p[1])), z0: p[2] - l, z1: p[2], dir: -1, gain, th: 0.05, inside: 'spant', paint: [1, 3], rams: [], foot: 0.2, lug: 0.6, ...o });
/** Rudder on a post that points away from the axis at `at`; `lie` = its hinge line lies across, it steers the roll. */
const rudder = (cast: Klappe['cast'], at: number, p: P3, w: number, l: number, gain: number): Klappe => leaf(cast, at - HALF + 1e-6, p, w, l, gain, { drive: 'ruder', dir: 1 });

const UP: P3 = [0, 1, 0];
/** Sign on a facet given by its corners a, b (behind: lower, upper) and c, d (in front: upper, lower), as triebwerk.py lays it. */
function onFacet(mark: Plate['mark'], [a, b, c, d]: P3[], w: number, stand = 0.016): Plate {
  const A = V(...a), n = V(...c).sub(A).cross(V(...d).sub(V(...b))).normalize(), up = V(...b).sub(A), m = V(...b).add(A).add(V(...c)).add(V(...d)).multiplyScalar(0.25); if (n.x < 0) n.negate(); // (the outer flank)
  m.addScaledVector(n, stand); return { mark, p: m.toArray() as P3, n: n.toArray() as P3, up: up.toArray() as P3, w };
}
/** corner `i` (0 ridge of the flank, 1 shoulder) of the Kestrel's cross section at a station */
const KS: [number, number, number, number][] = [[1.05, 0.99, 0.02, 1.48], [1.07, 1.0, 0.03, 1.94], [1.04, 0.96, 0.03, 2.32]];
const corner = ([w, h, y, z]: typeof KS[number], i: number, t = 0): P3 => { const p: P3 = i ? [w * 0.55, y + h, z] : [w, y + 0.12 * h, z]; return t ? [p[0] + (w * 0.55 - w) * t, p[1] + (0.88 * h) * t, z] : p; };

interface Wheel { z: number; n: number; r0: number; r1: number; chord?: [number, number]; tw?: [number, number]; /** row behind the first one: plainer blades, guide rings stand on both sides of it */ stage?: boolean }
/** Rows of blades with the measures of a compressor: `n` blades from the drum (r0) to the open air (r1). */
const stages = (rows: [z: number, n: number, r0: number, r1: number][], chord: [number, number], tw: [number, number] = [0.5, 0.98]): Wheel[] => rows.map(([z, n, r0, r1]) => ({ z, n, r0, r1, chord, tw, stage: true }));
/** Thin blade for „Hoch“ and the Gegner: one bent sheet with a front and a back, 8 triangles, standing where `vane` would. With so few corners `vane` has
 *  no thickness, the normals of its two sides cancel each other and the wheel turns black. */
function sheet(r0: number, r1: number, chord: [number, number], tw: [number, number], camber: number) {
  const at = (t: number, u: number) => { const r = r0 + (r1 - r0) * t, c = chord[0] + (chord[1] - chord[0]) * t, a = tw[0] + (tw[1] - tw[0]) * Math.pow(t, 0.8), h = camber * c * (1 - (2 * u - 1) ** 2), x = (0.42 - u) * c, g = (x * sin(a) + h * cos(a)) / r; return V(sin(g) * r, cos(g) * r, x * cos(a) - h * sin(a)); };
  const P: number[] = [], N: number[] = [], U: number[] = [], I: number[] = [], e = 0.02;
  for (const s of [1, -1]) {
    const o = P.length / 3;
    for (const t of [0, 1]) for (const u of [0, 0.5, 1]) { const p = at(t, u), n = at(t, u + e).sub(at(t, u - e)).cross(at(Math.min(1, t + e), u).sub(at(Math.max(0, t - e), u))).normalize().multiplyScalar(s); p.addScaledVector(n, 0.0015); P.push(p.x, p.y, p.z); N.push(n.x, n.y, n.z); U.push(u * chord[0], t * (r1 - r0)); }
    for (const k of [0, 1]) { const a = o + k, b = a + 1, c = a + 3, d = a + 4; I.push(...(s > 0 ? [a, b, d, a, d, c] : [a, d, b, a, c, d])); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
}
/** Bare wheels on one drum: they turn as one mesh, every row a little ahead of the one before it. */
function wheels(b: Bau, fanZ: number, list: Wheel[]) {
  const pb = new PartBuilder(), n = b.q >= 4 ? 56 : b.q === 3 ? 36 : 14, fine = b.q >= 4 ? [7, 5] : [4, 4];
  list.forEach((w, i) => {
    const m = M4.trs(0, 0, w.z - fanZ, 0, 0, i * 0.13), chord = w.chord ?? [0.17, 0.22], tw = w.tw ?? [0.62, 1.12];
    pb.add('steel', w.stage ? radial(() => (b.q >= 3 ? vane(w.r0, w.r1, chord, tw, 0.02, 0.09, 0.016, fine[0], fine[1]) : sheet(w.r0, w.r1, chord, tw, 0.09)), b.q >= 2 ? w.n : Math.round(w.n * 0.55)) : fanOf(b, w.n, w.r0, w.r1, chord, tw, 0.03, 0.10, 0.02), m);
    pb.add('steel', lathe(prof([[w.r0 * 0.55, -0.07, 1], [w.r0 * 1.02, -0.06], [w.r0 * 1.06, 0, 1], [w.r0 * 1.02, 0.06], [w.r0 * 0.55, 0.07, 1]]), n, 0), m);
  });
  const g = pb.build().get('steel')!, half = (i: number) => Math.min((list[i].chord?.[1] ?? 0.22) * 0.6 + 0.02, ...[i - 1, i + 1].filter(k => list[k]).map(k => Math.abs(list[k].z - list[i].z) / 2));
  g.userData.wheels = list.map((w, i): WheelSpan => [w.z - fanZ - half(i), w.z - fanZ + half(i), w.r0, w.r1]); return g;
}
/** Guide vanes between the wheels: they stand still and against the turn of the blades. Far Gegner do without, the drum behind them closes the view. */
function guides(b: Bau, rows: [z: number, n: number, r0: number, r1: number][], chord: [number, number], tw: [number, number], alloy: number) {
  if (b.q < 2) return; const [ns, nc] = b.q >= 4 ? [6, 5] : [4, 3];
  for (const [z, n, r0, r1] of rows) b.put('steel', radial(() => (b.q >= 3 ? vane(r0, r1, chord, tw, 0, 0.06, 0.012, ns, nc) : sheet(r0, r1, chord, tw, 0.06)), b.q >= 3 ? n : Math.round(n * 0.7)), M4.t(0, 0, z), alloy);
}
/** Service box on a flank, the part that tears off first. */
function vent(b: Bau, s: number, m: THREE.Matrix4, w: number, l: number) {
  b.pb.brk(pm('vent', s), () => {
    b.put('hull', rbox(0.07, w, l, 0.02), m); if (b.q < 2) return;
    const n = b.q >= 3 ? 7 : 4; for (let i = 0; i < n; i++) b.put(i % 2 ? 'dark' : 'steel', rbox(0.03, w * 0.72, 0.03, 0.004), m.clone().multiply(M4.trs(s * 0.036, 0, (i / (n - 1) - 0.5) * l * 0.66, 0, s * 0.5)), ALLOY.graphite);
  });
}

/** Jacks of the nozzle on the barrel of the stern: the copper sleeves travel with the pressure (`pressureTargets`, podMechanics.ts). */
function jacks(b: Bau, r: number, z: number, n: number) {
  if (b.q < 2) return; if (b.q === 2) n = Math.ceil(n / 2);
  for (let i = 0; i < n; i++) {
    const a = (i + 0.5) / n * 2 * PI; b.put('dark', rbox(0.08, 0.075, 0.12, 0.012), b.at(a, r + 0.03, z + 0.40)); b.put('chrome', cyl(0.016, 0.016, 0.42, 7).rotateX(HALF), b.at(a, r + 0.05, z + 0.19));
    b.put('copper', cyl(0.030, 0.030, 0.13, b.q >= 3 ? 12 : 7).rotateX(HALF), b.at(a, r + 0.05, z + 0.12), 0, [0.11, 0, 8]);
  }
}

export const FRAMES: Record<string, (e: EngineSpec) => CellPlan> = {
  // ---------------------------------------------------------------- Widder W-3: a turbine in an open frame behind an armoured collar and a crash cage. Two rings turn the guide vanes with the thrust. Shields on both flanks swing out like barn doors
  odo: () => {
    const skin = new Cell([[-3.5, 0.84, 0.84, 2], [-2.3, 0.92, 0.92, 2], [-1.5, 0.98, 1.1, 2.4], [0, 1.02, 1.25, 2.6], [2.3, 1.04, 1.1, 3], [3.5, 1.05, 1.0, 3.6]]);
    const flaps: Klappe[] = [
      ...SIDES.map(s => leaf('widder_schild', s * 98 * D, [s * 1.0, -0.34, 1.98], 1.0, 1.9, 0.87, { struts: [[[s * 0.84, -0.34, 0.30], [0.0, -0.07, -0.86]]] })),
      leaf('widder_nacken', 0, [0, 0.99, -0.86], 1.0, 1.22, 0.9, { lag: 0.2, struts: [[[-0.24, 0.84, -0.62], [-0.24, -0.09, -0.52]], [[0.24, 0.84, -0.62], [0.24, -0.09, -0.52]]] }),
      ...SIDES.map(s => leaf('widder_lenk', s * 90 * D, [s * 0.99, 0.06, -2.24], 0.6, 0.86, 0.92, { drive: 'lenk' })),
      ...SIDES.map(s => { const a = s * 14 * D, z = -2.80; return rudder('widder_ruder', a, [s * 0.50, 0.74, z], 0.46, 0.96, 0.5); }),
    ];
    return { skin, flaps, core: 0.6, paint: { front: null, rear: null },
      plates: [{ mark: 'name', p: [1.014, 0.36, 2.96], n: [1, 0, 0], up: UP, w: 0.38 }, { mark: 'emblem', p: [1.014, -0.44, 2.96], n: [1, -0.045, 0], up: UP, w: 0.33 }, { mark: 'intake', p: [-0.30, 0.957, 2.96], n: [0, 1, 0], up: [-1, 0, 0], w: 0.36 }, { mark: 'volt', p: [0.42, 0.952, 2.96], n: [0.02, 1, 0], up: [-1, 0, 0], w: 0.22 }],
      levers: [[0.608, 0.800], [0.338, 0.786]].flatMap(([z, r], ring) => Array.from({ length: 22 }, (_, i) => { const a = (i + 0.5) / 22 * 2 * PI; return { cast: 'widder_leit', at: a - HALF, p: [sin(a) * r, cos(a) * r, z] as P3, gain: 0.46, ring }; })),
      build: b => {
        b.body('widder_motor');
        guides(b, [[2.20, 36, 0.43, 0.905]], [0.13, 0.15], [-0.20, -0.42], ALLOY.titan); guides(b, [[1.70, 38, 0.48, 0.900], [1.18, 42, 0.545, 0.875]], [0.15, 0.17], [-0.34, -0.56], ALLOY.titan);
        guides(b, [[-0.845, 40, 0.53, 0.800], [-1.225, 40, 0.53, 0.785]], [0.115, 0.125], [0.42, 0.66], ALLOY.burnt); guides(b, [[-2.21, 38, 0.36, 0.800]], [0.11, 0.12], [0.40, 0.62], ALLOY.burnt);
        for (const s of SIDES) vent(b, s, M4.trs(s * 0.86, -0.52, -2.80, 0, 0, -s * 0.54), 0.42, 1.0); jacks(b, 0.83, -3.42, 7);
        b.probe(0.5, 2.9, 0.3); electrode(b, 1.40, -0.62, 2.53, 0.72);
        const lug = towLug(b, 0.86, -3.06, 0.8), fanZ = 2.88;
        return { fan: wheels(b, fanZ, [{ z: fanZ, n: 16, r0: 0.27, r1: 0.88, chord: [0.30, 0.37], tw: [0.46, 1.0] }, ...stages([[1.96, 24, 0.452, 0.895], [1.44, 28, 0.522, 0.872], [0.92, 32, 0.574, 0.846]], [0.21, 0.24]), ...stages([[-1.04, 36, 0.536, 0.785], [-1.40, 34, 0.530, 0.770]], [0.13, 0.15], [-0.45, -0.92]), { z: -1.98, n: 28, r0: 0.36, r1: 0.79, chord: [0.15, 0.19], tw: [-0.45, -0.95] }]), fanZ, fanMat: 'steel', fanSpin: 0.9, openRotor: true,
          spinner: lathe(prof([[0.27, 2.70, 1], [0.29, 2.94], [0.25, 3.10, 1], [0.12, 3.30], [0.05, 3.46], [0, 3.48]]), b.q >= 3 ? 36 : 12, 0), binder: V(1.36, -0.62, 2.53), frontZ: 3.5, ...lug, throat: (inner(b, 0.90, 2.62, 13), 0.69),
          hard: kitPoints(E(7, 1.3), { open: 0.96, throat: 0.69, tip: 0.595, mouth: 1.03, mouthZ: 3.38, ri: 0.89, spike: 3.48, zA: -3.2, zB: -2.36, r: 0.93, spineA: 2.46, spineB: 3.16, spineY: 0.97, tailZ: -2.95, tailY: 0.88, side: 1.43, bottom: 1.556 }) };
      } };
  },
  // ---------------------------------------------------------------- Nautil IX: six bare stages behind a caged compressor, nine swept ribs round them. Three lids lie over the gaps between the ribs and rise one after another
  nautil: () => {
    const skin = new Cell([[-3.36, 0.58, 0.58, 2], [-2.2, 0.72, 0.72, 2], [-1.5, 0.74, 0.74, 2], [0, 0.82, 0.82, 2], [1.4, 0.96, 0.96, 2], [2.2, 0.99, 0.99, 2], [2.6, 0.80, 0.80, 2], [3.36, 0.8, 0.8, 2]]);
    const LID: [string, number, number, number, number, number, number[]][] = [ // (part, angle, width, length, way, delay, places of its rams across): over the gaps between the ribs
      ['nautil_kammer1', 0, 0.64, 1.95, 0.92, 0, [-0.17, 0.17]], ['nautil_kammer2', 120, 0.58, 1.80, 0.98, 0.15, [0]], ['nautil_kammer3', -120, 0.58, 1.58, 0.98, 0.3, [0]]];
    const flaps: Klappe[] = [
      ...LID.map(([cast, deg, w, l, gain, lag, xs]) => { const a = deg * D, at = (x: number, r: number, z: number): P3 => [sin(a) * r + cos(a) * x, cos(a) * r - sin(a) * x, z]; return leaf(cast, a, at(0, 0.985, 1.10), w, l, gain, { lag, bar: 0.022, struts: xs.map((x): [P3, P3] => [at(x * 0.6, 0.860, 0.93), [x, -0.105, -0.74]]) }); }),
      ...SIDES.map(s => leaf('nautil_lenk', s * 90 * D, [s * 0.785, 0, -1.10], 0.54, 0.98, 0.9, { drive: 'lenk', bar: 0.022, struts: [[[s * 0.46, 0, -1.22], [0, -0.07, -0.60]]] })),
      ...SIDES.map(s => ({ ...rudder('nautil_ruder', s * 58 * D, [s * sin(58 * D) * 0.60, cos(58 * D) * 0.60, -2.66], 0.42, 0.78, 0.44), dir: (s > 0 ? -1 : 1) as 1 | -1 })),
      { ...rudder(['nautil_ruder', 0.66], PI, [0, -0.60, -2.66], 0.42, 0.52, 0.52), dir: -1 as const },
    ];
    const on = (mark: Plate['mark'], a: number, z: number, w: number): Plate => ({ mark, p: [sin(a * D) * 0.735, cos(a * D) * 0.735, z], n: [sin(a * D), cos(a * D), 0], up: [-cos(a * D), sin(a * D), 0], w, bend: 0.735 });
    return { skin, flaps, core: 0.5, paint: { front: null, rear: null }, plates: [on('name', 90, -2.47, 0.30), on('emblem', 32, -2.47, 0.33), on('lift', 150, -2.47, 0.34), on('volt', -30, -2.47, 0.26)], build: b => {
      b.body('nautil_motor');
      guides(b, [[0.93, 34, 0.462, 0.832], [0.47, 34, 0.460, 0.806], [0.01, 34, 0.448, 0.776]], [0.105, 0.12], [-0.36, -0.60], ALLOY.titan); guides(b, [[-0.45, 34, 0.428, 0.742], [-0.91, 34, 0.408, 0.706]], [0.105, 0.12], [-0.36, -0.60], ALLOY.burnt);
      for (const s of SIDES) {
        b.pb.brk(pm('cooler', s), () => b.body('nautil_kuehler', M4.t(s * 0.19, 0, 0)));
        vent(b, s, M4.trs(s * 0.62, -0.44, -2.66, 0, 0, -s * 0.62), 0.38, 1.0);
      }
      jacks(b, 0.60, -3.24, 6);
      electrode(b, 0.96, 0, -0.72, 0.62); const lug = towLug(b, 0.742, -2.40, 0.62), fanZ = 2.62; // (on the case between the fins: until 29.12. it sat on the tip of the top fin)
      return { fan: wheels(b, fanZ, [{ z: fanZ, n: 19, r0: 0.17, r1: 0.70, chord: [0.20, 0.26], tw: [0.55, 1.05] }, { z: 2.36, n: 23, r0: 0.24, r1: 0.64, chord: [0.13, 0.16], tw: [-0.5, -0.9] }, ...stages([[1.16, 30, 0.452, 0.846], [0.70, 32, 0.468, 0.822], [0.24, 34, 0.458, 0.794], [-0.22, 34, 0.440, 0.762], [-0.68, 36, 0.420, 0.728], [-1.14, 36, 0.404, 0.694]], [0.17, 0.195])]), fanZ, fanMat: 'steel', fanSpin: 1.25, openRotor: true,
        spinner: lathe(prof([[0.17, 2.50, 1], [0.18, 2.66], [0.15, 2.76, 1], [0.11, 2.80], [0, 2.81]]), b.q >= 3 ? 28 : 10, 0),
        binder: V(0.93, 0, -0.72), frontZ: 3.36, ...lug, throat: 0.47,
        hard: kitPoints(E(6.72, 0.914), { open: 0.7, throat: 0.47, tip: 0.571, mouth: 0.8, mouthZ: 3.2, ri: 0.6, spike: 3.3, zA: -2.7, zB: -2.2, r: 0.74, spineA: -0.95, spineB: -0.25, spineY: 0.62, tailZ: -2.3, tailY: 0.74, side: 1.418, bottom: 1.714 }) };
    } };
  },
  // ---------------------------------------------------------------- Kestrel VX-9: six drilled spring leaves lie along the bare turbine stages and bend out from the shoulder, the middle one first
  kestrel: () => {
    const skin = new Cell([[-3.43, 0.86, 0.86, 2], [-2.5, 0.9, 0.84, 2.6], [-1.8, 0.98, 0.9, 2.8], [-1.1, 0.8, 0.78, 2.2], [0.5, 0.86, 0.84, 2.2], [1.2, 1.02, 0.98, 3], [2, 1.06, 1.0, 3], [3.43, 0.7, 0.8, 2.6]]);
    const F: [number, number, number, number][] = [[62, 1.02, 0.20, 1.82], [92, 1.18, 0, 2.10], [122, 0.98, 0.20, 1.82]];
    const flaps: Klappe[] = [
      ...SIDES.flatMap(s => F.map(([a, gain, lag, l]) => leaf(l > 2 ? 'kestrel_feder1' : 'kestrel_feder2', s * a * D, [sin(s * a * D) * 0.95, cos(a * D) * 0.95, 0.72], 0.42, l, gain, { lag, struts: [[[sin(s * a * D) * 0.766, cos(a * D) * 0.766, 0.57], [0, -0.13, -0.60]]] }))),
      ...SIDES.map(s => ({ ...rudder('kestrel_canard', s * 90 * D, [s * 0.98, 0.03, 2.28], 0.5, 0.42, 0.42), dir: (s > 0 ? -1 : 1) as 1 | -1 })),
      ...SIDES.map(s => { const a = s * 36 * D; return rudder('kestrel_ruder', a, [sin(a) * 0.80, cos(a) * 0.80, -2.26], 0.4, 0.86, 0.5); }),
    ];
    const tile = (k: number, t: number): P3[] => [corner(KS[k], 0, t), corner(KS[k], 0, t + 0.5), corner(KS[k + 1], 0, t + 0.5), corner(KS[k + 1], 0, t)];
    return { skin, flaps, core: 0.62, paint: { front: null, rear: null }, plates: [onFacet('name', tile(0, 0), 0.38), onFacet('emblem', tile(0, 0.5), 0.31), onFacet('intake', tile(1, 0), 0.30), onFacet('step', tile(1, 0.5), 0.30)], build: b => {
      b.body('kestrel_motor');
      guides(b, [[0.57, 36, 0.434, 0.735], [0.19, 36, 0.428, 0.705], [-0.19, 36, 0.418, 0.675]], [0.09, 0.104], [-0.38, -0.62], ALLOY.titan); guides(b, [[-0.57, 36, 0.406, 0.645], [-0.95, 36, 0.394, 0.615]], [0.09, 0.104], [-0.38, -0.62], ALLOY.burnt);
      for (const s of SIDES) {
        b.pb.brk(pm('scoop', s), () => b.body('kestrel_kieme', s < 0 ? M4.mirrorX() : undefined));
        vent(b, s, M4.trs(s * 0.88, -0.52, -1.96, 0, 0, -s * 0.72), 0.36, 1.02);
      }
      jacks(b, 0.86, -3.40, 8);
      electrode(b, 1.34, 0.01, -1.86, 0.70); const lug = towLug(b, 0.80, -2.42, 0.8), fanZ = 2.26;
      return { fan: wheels(b, fanZ, [{ z: fanZ, n: 18, r0: 0.28, r1: 0.86, chord: [0.27, 0.33], tw: [0.48, 1.05] }, ...stages([[0.76, 30, 0.443, 0.745], [0.38, 32, 0.438, 0.718], [0.00, 32, 0.430, 0.690], [-0.38, 34, 0.418, 0.660], [-0.76, 34, 0.404, 0.630]], [0.145, 0.165])]), fanZ, fanMat: 'steel', fanSpin: 0.95, openRotor: true,
        spinner: lathe(prof([[0.28, 2.08, 1], [0.29, 2.20], [0.27, 2.31], [0, 2.32]]), b.q >= 3 ? 36 : 12, 0), binder: V(1.30, 0.01, -1.86), frontZ: 3.88, ...lug, throat: (inner(b, 0.87, 2.02, 19), 0.69),
        hard: kitPoints(E(6.86, 1.26), { open: 0.98, throat: 0.69, tip: 0.583, mouth: 0.95, mouthZ: 2.7, ri: 0.86, spike: 3.88, zA: -2.5, zB: -1.3, r: 0.95, spineA: 0.95, spineB: 2.45, spineY: 1.0, tailZ: -1.9, tailY: 0.9, side: 1.512, bottom: 1.474 }) };
    } };
  },
  // ---------------------------------------------------------------- Helix Q-7: ten bare wheels on one long drum, a girder of four longerons round it. Six leaves stand over its diagonals, braking runs down them as a wave
  helix: () => {
    const skin = new Cell([[-4.34, 0.54, 0.54, 2], [-3.1, 0.56, 0.56, 2], [-2.2, 0.9, 0.9, 2], [-1, 0.94, 0.94, 2], [2.2, 0.95, 0.95, 2], [3.3, 0.94, 0.94, 2], [4.34, 0.78, 0.78, 2]]);
    const HOOP = [2.18, 1.08, 1.08, -0.02, -1.12, -1.12]; // the frames of the girder (`BAY` in bauart.py), the rams of the leaves stand on them
    const ON = [45, -45, 135, -135, 45, -45];
    const flaps: Klappe[] = [
      ...ON.map((deg, i): Klappe => { const z = 2.62 - i * 0.74, a = deg * D, d = HOOP[i] - z; return leaf('helix_blatt', a, [sin(a) * 0.955, cos(a) * 0.955, z], 0.58, 1.14, 1.02, { lag: i * 0.1, bar: 0.018, struts: [[[sin(a) * 0.87, cos(a) * 0.87, z + Math.max(-0.10, d + 0.30)], [0, -0.065, -0.46]]] }); }),
      ...[45, -45, 135, -135].map((deg): Klappe => { const a = deg * D, up = Math.abs(deg) < 90; return { ...rudder(['helix_ruder', up ? 0.92 : 0.74], a, [sin(a) * 0.58, cos(a) * 0.58, -3.24], 0.34, up ? 0.63 : 0.50, 0.5), dir: up ? 1 : -1 }; }),
    ];
    const on = (mark: Plate['mark'], a: number, z: number, w: number): Plate => ({ mark, p: [sin(a * D) * 0.985, cos(a * D) * 0.985, z], n: [sin(a * D), cos(a * D), 0], up: [-cos(a * D), sin(a * D), 0], w, bend: 0.985 }); // (on the burst shields)
    return { skin, flaps, core: 0.4, paint: { front: null, rear: null }, plates: [on('name', 75, 1.66, 0.44), on('emblem', 105, 1.72, 0.27), on('volt', 75, 1.18, 0.24)], build: b => {
      b.body('helix_motor'); const hi = b.q >= 3;
      guides(b, [3.36, 2.18, 1.08, -0.02, -1.12, -2.16].map((z): [number, number, number, number] => [z, 32, z > 0 ? 0.535 : 0.515, 0.852]), [0.15, 0.17], [-0.30, -0.52], ALLOY.graphite); // (in the frames of the girder)
      guides(b, [[1.63, 34, 0.538, 0.806], [0.53, 34, 0.538, 0.786]], [0.115, 0.13], [-0.34, -0.58], ALLOY.titan); guides(b, [[-0.57, 34, 0.518, 0.766], [-1.62, 34, 0.518, 0.736]], [0.115, 0.13], [-0.34, -0.58], ALLOY.burnt); // (in the coil rings)
      for (const s of SIDES) {
        b.pb.brk(pm('helix', s), () => { for (let i = 0; i < 3; i++) b.put('copper', torus(0.72 - i * 0.012, 0.046, hi ? 9 : 5, hi ? 34 : 12, 2.5), M4.trs(0, 0, -3.62 - i * 0.12, 0, 0, s > 0 ? -1.25 : PI - 1.25), i % 2 ? ALLOY.burnt : 0); for (const a of [0.5, 1.57, 2.64]) b.put('steel', rbox(0.06, 0.18, 0.46, 0.014), b.at(s * a, 0.66, -3.74), ALLOY.titan); });
        vent(b, s, M4.trs(s * 0.82, -0.40, 3.52, 0, 0, -s * 0.45), 0.40, 1.02);
      }
      jacks(b, 0.50, -4.24, 6);
      for (const z of [2.97, -1.8]) electrode(b, z > 0 ? 1.2 : 1.18, 0, z, 0.56);
      const lug = towLug(b, 0.945, -2.36, 0.5), fanZ = 2.74; // (on its saddle in front of the fins)
      return { fan: wheels(b, fanZ, [{ z: fanZ, n: 20, r0: 0.532, r1: 0.80, chord: [0.20, 0.25], tw: [0.55, 1.0] }, ...stages([[2.45, 28, 0.546, 0.812], [1.91, 30, 0.546, 0.808], [1.36, 30, 0.546, 0.802], [0.81, 32, 0.545, 0.796], [0.26, 32, 0.541, 0.788], [-0.29, 34, 0.536, 0.778], [-0.84, 34, 0.529, 0.766], [-1.38, 36, 0.522, 0.750], [-1.89, 36, 0.514, 0.735]], [0.165, 0.19])]), fanZ, fanMat: 'steel', fanSpin: 1.1, openRotor: true,
        spinner: lathe(prof([[0.540, 2.90, 1], [0.530, 3.08], [0.470, 3.33], [0.345, 3.57], [0.185, 3.74], [0, 3.82]]), hi ? 36 : 12, 0), binder: V(1.17, 0, 2.97), frontZ: 4.716, ...lug, throat: 0.42,
        hard: kitPoints(E(8.68, 0.845), { open: 0.62, throat: 0.42, tip: 0.738, mouth: 0.82, mouthZ: 4.26, ri: 0.66, spike: 4.72, zA: -4.0, zB: -3.3, r: 0.6, spineA: 3.2, spineB: 3.32, spineY: 0.96, tailZ: -2.3, tailY: 0.9, side: 1.206, bottom: 1.213 }) };
    } };
  },
};

/** Struts of the skid plates under the Widder and the ram in front of it (engine-mounted Bruchteile of its layout). */
export function skidStruts(pb: PartBuilder, x: number, z: number) {
  for (const s of SIDES) for (const q of SIDES) pb.add('steel', tube([V(x + s * 0.24, -1.04, z + q * 0.5), V(x + s * 0.40, -1.40, z + q * 0.8)], 0.03, 2, 6));
}
