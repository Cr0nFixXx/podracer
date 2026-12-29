// Engines with an architecture of their own (plan step 3ZC, issue 32). Nothing here is cut out of a round skin: the bodies, the flaps and the rudders
// are modelled in Blender (src/assets/pods/blender/triebwerk.py), this file mounts them, hangs the wheels in and says what moves how.
//   Widder: V-ten with two turbochargers and a crash cage · Nautil: centrifugal compressor with nine cans · Kestrel: raked intake, bare turbine
//   stages, spring leaves · Helix: lattice girder with five bare wheels. (Second draft, 29.12.2026: the first one drew the names and looked like a cartoon.)
// `skin` stays the round body the racer had: damage, markings and add-on parts measure on it. Material-free, runs in the node audit.
import * as THREE from 'three';
import { ALLOY, Cell, type Klappe } from './forge';
import { M4, PartBuilder, cyl, lathe, prof, rbox, torus, tube } from './podKit';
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

interface Wheel { z: number; n: number; r0: number; r1: number; chord?: [number, number]; tw?: [number, number]; /** band round the tips */ rim?: boolean }
/** Bare wheels on one shaft: they turn as one mesh. */
function wheels(b: Bau, fanZ: number, list: Wheel[], shaft?: [number, number, number]) {
  const pb = new PartBuilder(), n = b.q >= 4 ? 56 : b.q === 3 ? 36 : 16;
  for (const w of list) {
    const m = M4.t(0, 0, w.z - fanZ); pb.add('steel', fanOf(b, b.q >= 3 || !w.rim ? w.n : Math.round(w.n * 0.4), w.r0, w.r1, w.chord ?? [0.17, 0.22], w.tw ?? [0.62, 1.12], 0.03, 0.10, 0.02), m);
    pb.add('steel', lathe(prof([[w.r0 * 0.55, -0.07, 1], [w.r0 * 1.02, -0.06], [w.r0 * 1.06, 0, 1], [w.r0 * 1.02, 0.06], [w.r0 * 0.55, 0.07, 1]]), n, 0), m);
    if (w.rim) pb.add('steel', lathe(prof([[w.r1 - 0.012, -0.045, 1], [w.r1 + 0.012, -0.045, 1], [w.r1 + 0.012, 0.045, 1], [w.r1 - 0.012, 0.045, 1], [w.r1 - 0.012, -0.045]]), n, 0), m);
  }
  if (shaft) pb.add('steel', cyl(shaft[2], shaft[2], shaft[1] - shaft[0], b.q >= 3 ? 20 : 8).rotateX(HALF), M4.t(0, 0, (shaft[0] + shaft[1]) / 2 - fanZ));
  const g = pb.build().get('steel')!; if (list.length > 1) g.userData.wheels = list.map((w): WheelSpan => [w.z - fanZ - 0.24, w.z - fanZ + 0.24, w.r0, w.r1]); return g;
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

/** Banks of the V-ten: angle, height of the shaft of the rockers over the crank, stations of the barrels (as in triebwerk.py). */
const BANK = 42 * D, CRANK = -0.24, ROCK = 1.285, BORE = [1.72, 1.0, 0.28, -0.44, -1.16];

export const FRAMES: Record<string, (e: EngineSpec) => CellPlan> = {
  // ---------------------------------------------------------------- Widder W-3: ten barrels in the open, rockers that work, two turbochargers in the valley, a crash cage. Shields on both flanks swing out like barn doors
  odo: () => {
    const skin = new Cell([[-3.5, 0.84, 0.84, 2], [-2.3, 0.92, 0.92, 2], [-1.5, 0.98, 1.1, 2.4], [0, 1.02, 1.25, 2.6], [2.3, 1.04, 1.1, 3], [3.5, 1.05, 1.0, 3.6]]);
    const flaps: Klappe[] = [
      ...SIDES.map(s => leaf('widder_schild', s * 98 * D, [s * 1.0, -0.34, 1.98], 1.0, 1.9, 0.87, { struts: [[[s * 0.60, -0.36, 1.12], [0.0, -0.07, -0.86]]] })),
      leaf('widder_nacken', 0, [0, 0.99, -0.86], 1.0, 1.22, 0.9, { lag: 0.2, struts: [[[-0.24, 0.62, -1.30], [-0.24, -0.09, -0.52]], [[0.24, 0.62, -1.30], [0.24, -0.09, -0.52]]] }),
      ...SIDES.map(s => leaf('widder_lenk', s * 90 * D, [s * 0.99, 0.06, -2.24], 0.6, 0.86, 0.92, { drive: 'lenk' })),
      ...SIDES.map(s => { const a = s * 14 * D, z = -2.80; return rudder('widder_ruder', a, [s * 0.50, 0.74, z], 0.46, 0.96, 0.5); }),
    ];
    return { skin, flaps, core: 0.6, paint: { front: null, rear: null },
      plates: [{ mark: 'name', p: [1.014, 0.36, 2.96], n: [1, 0, 0], up: UP, w: 0.38 }, { mark: 'emblem', p: [1.014, -0.44, 2.96], n: [1, -0.045, 0], up: UP, w: 0.33 }, { mark: 'intake', p: [-0.30, 0.957, 2.96], n: [0, 1, 0], up: [-1, 0, 0], w: 0.36 }, { mark: 'volt', p: [0.42, 0.952, 2.96], n: [0.02, 1, 0], up: [-1, 0, 0], w: 0.22 }],
      levers: SIDES.flatMap(s => BORE.map((z, i) => ({ cast: 'widder_kipp', at: s * BANK, p: [sin(s * BANK) * ROCK, CRANK + cos(BANK) * ROCK, z] as P3, gain: 0.17, phase: (i * 3 + (s > 0 ? 1 : 0)) % 4 }))),
      build: b => {
        b.body('widder_motor');
        for (const s of SIDES) vent(b, s, M4.trs(s * 0.86, -0.52, -2.80, 0, 0, -s * 0.54), 0.42, 1.0); jacks(b, 0.83, -3.42, 7);
        b.probe(0.5, 2.9, 0.3); electrode(b, 1.40, -0.62, 2.53, 0.72);
        const lug = towLug(b, 0.86, -3.06, 0.8), fanZ = 2.88;
        return { fan: wheels(b, fanZ, [{ z: fanZ, n: 14, r0: 0.27, r1: 0.88, chord: [0.32, 0.38], tw: [0.46, 1.0] }, { z: -1.98, n: 26, r0: 0.34, r1: 0.79, chord: [0.15, 0.19], rim: true }]), fanZ, fanMat: 'steel', fanSpin: 0.9, openRotor: true,
          spinner: lathe(prof([[0.27, 2.70, 1], [0.29, 2.94], [0.25, 3.10, 1], [0.12, 3.30], [0.05, 3.46], [0, 3.48]]), b.q >= 3 ? 36 : 12, 0), binder: V(1.36, -0.62, 2.53), frontZ: 3.5, ...lug, throat: (inner(b, 0.90, 2.62, 13), 0.69),
          hard: kitPoints(E(7, 1.3), { open: 0.96, throat: 0.69, tip: 0.595, mouth: 1.03, mouthZ: 3.38, ri: 0.89, spike: 3.48, zA: -3.2, zB: -2.36, r: 0.93, spineA: 2.46, spineB: 3.16, spineY: 0.97, tailZ: -2.95, tailY: 0.88, side: 1.43, bottom: 1.556 }) };
      } };
  },
  // ---------------------------------------------------------------- Nautil IX: nine cans hang free behind a caged compressor. Three lids lie over the gaps between them and rise one after another
  nautil: () => {
    const skin = new Cell([[-3.36, 0.58, 0.58, 2], [-2.2, 0.72, 0.72, 2], [-1.5, 0.74, 0.74, 2], [0, 0.82, 0.82, 2], [1.4, 0.96, 0.96, 2], [2.2, 0.99, 0.99, 2], [2.6, 0.80, 0.80, 2], [3.36, 0.8, 0.8, 2]]);
    const LID: [string, number, number, number, number, number, number[]][] = [ // (part, angle, width, length, way, delay, places of its rams across): over the gaps between the cans
      ['nautil_kammer1', 0, 0.64, 1.95, 0.92, 0, [-0.17, 0.17]], ['nautil_kammer2', 120, 0.58, 1.80, 0.98, 0.15, [0]], ['nautil_kammer3', -120, 0.58, 1.58, 0.98, 0.3, [0]]];
    const flaps: Klappe[] = [
      ...LID.map(([cast, deg, w, l, gain, lag, xs]) => { const a = deg * D, at = (x: number, r: number, z: number): P3 => [sin(a) * r + cos(a) * x, cos(a) * r - sin(a) * x, z]; return leaf(cast, a, at(0, 0.985, 1.10), w, l, gain, { lag, bar: 0.022, struts: xs.map((x): [P3, P3] => [at(x * 0.5, 0.52, 0.72), [x, -0.105, -0.74]]) }); }),
      ...SIDES.map(s => leaf('nautil_lenk', s * 90 * D, [s * 0.785, 0, -1.10], 0.54, 0.98, 0.9, { drive: 'lenk', bar: 0.022, struts: [[[s * 0.46, 0, -1.22], [0, -0.07, -0.60]]] })),
      rudder('nautil_ruder', 0, [0, 0.60, -2.68], 0.42, 0.78, 0.52),
      ...SIDES.map(s => ({ ...rudder('nautil_ruder', s * 90 * D, [s * 0.60, 0, -2.64], 0.42, 0.6, 0.4), cast: ['nautil_ruder', 0.76] as [string, number], dir: (s > 0 ? -1 : 1) as 1 | -1 })),
    ];
    const on = (mark: Plate['mark'], a: number, z: number, w: number): Plate => ({ mark, p: [sin(a * D) * 0.735, cos(a * D) * 0.735, z], n: [sin(a * D), cos(a * D), 0], up: [-cos(a * D), sin(a * D), 0], w, bend: 0.735 });
    return { skin, flaps, core: 0.5, paint: { front: null, rear: null }, plates: [{ mark: 'name', p: [0.025, 0.862, -2.39], n: [1, 0, 0], up: UP, w: 0.45 }, on('emblem', 32, -2.47, 0.33), on('lift', 150, -2.47, 0.34), { mark: 'volt', p: [0.025, 1.10, -2.48], n: [1, 0, 0], up: UP, w: 0.22 }], build: b => {
      b.body('nautil_motor');
      for (const s of SIDES) {
        b.pb.brk(pm('cooler', s), () => b.body('nautil_kuehler', M4.t(s * 0.19, 0, 0)));
        vent(b, s, M4.trs(s * 0.62, -0.44, -2.66, 0, 0, -s * 0.62), 0.38, 1.0);
      }
      jacks(b, 0.60, -3.24, 6);
      electrode(b, 0.96, 0, -0.72, 0.62); const lug = towLug(b, 1.36, -2.44, 0.52), fanZ = 2.62;
      return { fan: wheels(b, fanZ, [{ z: fanZ, n: 19, r0: 0.17, r1: 0.70, chord: [0.20, 0.26], tw: [0.55, 1.05] }, { z: 2.36, n: 23, r0: 0.24, r1: 0.64, chord: [0.13, 0.16], tw: [-0.5, -0.9] }]), fanZ, fanMat: 'steel', fanSpin: 1.25, openRotor: true,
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
      ...SIDES.flatMap(s => F.map(([a, gain, lag, l]) => leaf(l > 2 ? 'kestrel_feder1' : 'kestrel_feder2', s * a * D, [sin(s * a * D) * 0.95, cos(a * D) * 0.95, 0.72], 0.42, l, gain, { lag, struts: [[[sin(s * a * D) * 0.70, cos(a * D) * 0.70, 0.66], [0, -0.13, -0.60]]] }))),
      ...SIDES.map(s => ({ ...rudder('kestrel_canard', s * 90 * D, [s * 0.98, 0.03, 2.28], 0.5, 0.42, 0.42), dir: (s > 0 ? -1 : 1) as 1 | -1 })),
      ...SIDES.map(s => { const a = s * 36 * D; return rudder('kestrel_ruder', a, [sin(a) * 0.80, cos(a) * 0.80, -2.26], 0.4, 0.86, 0.5); }),
    ];
    const tile = (k: number, t: number): P3[] => [corner(KS[k], 0, t), corner(KS[k], 0, t + 0.5), corner(KS[k + 1], 0, t + 0.5), corner(KS[k + 1], 0, t)];
    return { skin, flaps, core: 0.62, paint: { front: null, rear: null }, plates: [onFacet('name', tile(0, 0), 0.38), onFacet('emblem', tile(0, 0.5), 0.31), onFacet('intake', tile(1, 0), 0.30), onFacet('step', tile(1, 0.5), 0.30)], build: b => {
      b.body('kestrel_motor');
      for (const s of SIDES) {
        b.pb.brk(pm('scoop', s), () => b.body('kestrel_kieme', s < 0 ? M4.mirrorX() : undefined));
        vent(b, s, M4.trs(s * 0.88, -0.52, -1.96, 0, 0, -s * 0.72), 0.36, 1.02);
      }
      jacks(b, 0.86, -3.40, 8);
      electrode(b, 1.34, 0.01, -1.86, 0.70); const lug = towLug(b, 0.80, -2.42, 0.8), fanZ = 2.26;
      return { fan: wheels(b, fanZ, [{ z: fanZ, n: 18, r0: 0.28, r1: 0.86, chord: [0.27, 0.33], tw: [0.48, 1.05] }, { z: 0.32, n: 34, r0: 0.27, r1: 0.65, chord: [0.10, 0.13], rim: true }, { z: -0.28, n: 32, r0: 0.26, r1: 0.60, chord: [0.10, 0.12], tw: [0.5, 1.0], rim: true }, { z: -0.88, n: 30, r0: 0.25, r1: 0.56, chord: [0.09, 0.11], rim: true }]), fanZ, fanMat: 'steel', fanSpin: 0.95, openRotor: true,
        spinner: lathe(prof([[0.28, 2.08, 1], [0.29, 2.20], [0.27, 2.31], [0, 2.32]]), b.q >= 3 ? 36 : 12, 0), binder: V(1.30, 0.01, -1.86), frontZ: 3.88, ...lug, throat: (inner(b, 0.87, 2.02, 19), 0.69),
        hard: kitPoints(E(6.86, 1.26), { open: 0.98, throat: 0.69, tip: 0.583, mouth: 0.95, mouthZ: 2.7, ri: 0.86, spike: 3.88, zA: -2.5, zB: -1.3, r: 0.95, spineA: 0.95, spineB: 2.45, spineY: 1.0, tailZ: -1.9, tailY: 0.9, side: 1.512, bottom: 1.474 }) };
    } };
  },
  // ---------------------------------------------------------------- Helix Q-7: a girder of four longerons with bare wheels in its bays. Six leaves stand over its diagonals, braking runs down them as a wave
  helix: () => {
    const skin = new Cell([[-4.34, 0.54, 0.54, 2], [-3.1, 0.56, 0.56, 2], [-2.2, 0.9, 0.9, 2], [-1, 0.94, 0.94, 2], [2.2, 0.95, 0.95, 2], [3.3, 0.94, 0.94, 2], [4.34, 0.78, 0.78, 2]]);
    const HOOP = [2.18, 1.08, 1.08, -0.02, -1.12, -1.12]; // the frames of the girder (`BAY` in bauart.py), the rams of the leaves stand on them
    const ON = [45, -45, 135, -135, 45, -45];
    const flaps: Klappe[] = [
      ...ON.map((deg, i): Klappe => { const z = 2.62 - i * 0.74, a = deg * D, d = HOOP[i] - z; return leaf('helix_blatt', a, [sin(a) * 0.955, cos(a) * 0.955, z], 0.58, 1.14, 1.02, { lag: i * 0.1, bar: 0.018, struts: [[[sin(a) * 0.87, cos(a) * 0.87, z + Math.max(-0.10, d + 0.30)], [0, -0.065, -0.46]]] }); }),
      rudder('helix_ruder', 0, [0, 0.58, -3.24], 0.34, 0.8, 0.5), { ...rudder(['helix_ruder', 0.75], PI, [0, -0.58, -3.24], 0.34, 0.6, 0.5), dir: -1 as const },
      ...SIDES.map(s => ({ ...rudder(['helix_ruder', 0.8], s * 90 * D, [s * 0.58, 0, -3.24], 0.34, 0.64, 0.4), dir: (s > 0 ? -1 : 1) as 1 | -1 })),
    ];
    return { skin, flaps, core: 0.4, paint: { front: null, rear: null }, plates: [{ mark: 'name', p: [0.0265, 0.842, -3.0], n: [1, 0.032, 0], up: UP, w: 0.41 }, { mark: 'emblem', p: [0.80, 0.0275, -2.95], n: [0.03, 1, 0], up: [-1, 0, 0], w: 0.24 }, { mark: 'volt', p: [0.0195, 1.06, -3.07], n: [1, 0.032, 0], up: UP, w: 0.19 }], build: b => {
      b.body('helix_motor'); const hi = b.q >= 3;
      for (const s of SIDES) {
        b.pb.brk(pm('helix', s), () => { for (let i = 0; i < 3; i++) b.put('copper', torus(0.72 - i * 0.012, 0.046, hi ? 9 : 5, hi ? 34 : 12, 2.5), M4.trs(0, 0, -3.62 - i * 0.12, 0, 0, s > 0 ? -1.25 : PI - 1.25), i % 2 ? ALLOY.burnt : 0); for (const a of [0.5, 1.57, 2.64]) b.put('steel', rbox(0.06, 0.18, 0.46, 0.014), b.at(s * a, 0.66, -3.74), ALLOY.titan); });
        vent(b, s, M4.trs(s * 0.82, -0.40, 3.52, 0, 0, -s * 0.45), 0.40, 1.02);
      }
      jacks(b, 0.50, -4.24, 6);
      for (const z of [2.97, -1.8]) electrode(b, z > 0 ? 1.2 : 1.18, 0, z, 0.56);
      const lug = towLug(b, 1.24, -2.98, 0.5), fanZ = 2.74;
      return { fan: wheels(b, fanZ, [{ z: fanZ, n: 17, r0: 0.16, r1: 0.80, chord: [0.20, 0.26], tw: [0.5, 1.06], rim: true }, { z: 1.63, n: 29, r0: 0.24, r1: 0.79, chord: [0.11, 0.15], tw: [0.5, 1.0], rim: true }, { z: 0.53, n: 31, r0: 0.24, r1: 0.77, chord: [0.10, 0.14], tw: [0.5, 1.0], rim: true }, { z: -0.57, n: 33, r0: 0.25, r1: 0.75, chord: [0.10, 0.13], tw: [0.5, 1.0], rim: true }, { z: -1.62, n: 35, r0: 0.26, r1: 0.72, chord: [0.09, 0.12], tw: [0.5, 1.0], rim: true }], [-2.1, 3.3, 0.062]), fanZ, fanMat: 'steel', fanSpin: 1.1, openRotor: true,
        spinner: lathe(prof([[0.10, 2.80, 1], [0.105, 3.20], [0.115, 3.90, 1], [0.12, 4.02], [0.08, 4.12], [0, 4.15]]), hi ? 32 : 10, 0), binder: V(1.17, 0, 2.97), frontZ: 4.716, ...lug, throat: 0.42,
        hard: kitPoints(E(8.68, 0.845), { open: 0.62, throat: 0.42, tip: 0.738, mouth: 0.82, mouthZ: 4.26, ri: 0.66, spike: 4.72, zA: -4.0, zB: -3.3, r: 0.6, spineA: 3.2, spineB: 3.32, spineY: 0.96, tailZ: -2.3, tailY: 0.9, side: 1.206, bottom: 1.213 }) };
    } };
  },
};

/** Struts of the skid plates under the Widder and the ram in front of it (engine-mounted Bruchteile of its layout). */
export function skidStruts(pb: PartBuilder, x: number, z: number) {
  for (const s of SIDES) for (const q of SIDES) pb.add('steel', tube([V(x + s * 0.24, -1.04, z + q * 0.5), V(x + s * 0.40, -1.40, z + q * 0.8)], 0.03, 2, 6));
}
