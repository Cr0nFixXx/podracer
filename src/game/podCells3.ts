// Engines with an architecture of their own (plan step 3ZC, issue 32). Nothing here is cut out of a round skin: the bodies, the flaps and the rudders
// are modelled in Blender (src/assets/pods/blender/triebwerk.py), this file mounts them, hangs the wheels in and says what moves how.
//   Widder: one compressor, three burner tubes, three exhausts · Nautil: centrifugal compressor, nine free cans round a hot core · Kestrel: closed core
//   with four bypass ducts under spring leaves · Helix: reaction tube with coolant wound round it. (Fourth draft, 29.12.2026: the third was nothing but
//   wheels. Bare machinery in front of a closed core reads as an engine, one open row of blades is enough. Fifth: cables, hoses, lamellae, grilles and
//   electronics on all four (`*_technik`, bausatz.py), slim spinners, new mouths, larger flaps.)
// Block A (29.12.2026, block_a.py): Cinder: stepped pressure case, bare burner in a truss · Aurora: slim core in half a duct · Gabbro: open mouth with cutters on
//   its lip, gears and a ribbed block · Ironclad: cast vessels held by tie rods.
// Block B (30.12.2026, block_b.py and karosserie.py), since 31.12. also the four samples (muster.py): a bare engine, finished without a sheet, and forged bodywork bolted round it (`Bau.sheet`, podShell.ts).
//   Boreas: twelve coolers, angular plates · Stiletto: needle jet, stealth facets · Starling: ten bent cans, smooth shells · Cicada: two halves, patched.
// Block C (01.01.2027, block_c.py): Vanta: two yokes round a cell of light, a jagged crack down either flank, shards for sheets and flaps · CODEX: blocks of leaves between
//   bands of brass, three leaves on either shoulder fan out one after another · GPT-01: a cold vessel in a basket of cooler tubes, four doors of corrugated sheet ·
//   VORTEX-09: a slim axial compressor in three wound ducts, all of it turns one way, six sickles on a spiral stair.
// Block D (02.01.2027, block_d.py): Khepra: six ring casings on bellows of bronze, bleed air from every one into two collectors, two hoods over the back, under each a folded cooler · Bastion: one fan, four slim turbines in a cast cross, flat armour, three gates · Tarn Cyclone: an open rotor on a planet gear, five cast arms, five scoops over fields of turning vanes · Halo-9: a needle in a ring of 24 coils, four sails and four behind them.
// `skin` stays the round body the racer had: damage, markings and add-on parts measure on it. Material-free, runs in the node audit.
import * as THREE from 'three';
import { ALLOY, Cell, pipeOn, vane, wing, type Klappe, DeltaCell } from './forge';
import { M4, PartBuilder, cyl, flameGeo, lathe, prof, radial, rbox, torus, tube } from './podKit';
import { Bau, D, HALF, PI, SIDES, V, electrode, fanOf, inner, kitPoints, towLug, type CellPlan } from './podCellShop';
import type { Plate } from './podMarks';
import type { WheelSpan } from './podVeil';
import type { EngineSpec } from './podParts';

const { sin, cos } = Math;
const E = (L: number, R: number) => ({ L, R } as EngineSpec);
const pm = (id: string, s: number) => id + (s < 0 ? '-' : '+');
/** part of the right (…1) or of the left flank (…2), see `both` in block_b.py */ const num = (id: string, s: number) => id + (s > 0 ? 1 : 2);
type P3 = [number, number, number];

/** A flap from Blender: hinge in engine space of the right bank, angle from the top, size for the area rule and the damage model. */
const leaf = (cast: Klappe['cast'], at: number, p: P3, w: number, l: number, gain: number, o: Partial<Klappe> = {}): Klappe => ({ cast, at, hinge: p, half: w / 2 / Math.max(0.3, Math.hypot(p[0], p[1])), z0: p[2] - l, z1: p[2], dir: -1, gain, th: 0.05, inside: 'spant', paint: [1, 3], rams: [], foot: 0.2, lug: 0.6, ...o });
/** Rudder on a post that points away from the axis at `at`; `lie` = its hinge line lies across, it steers the roll. */
const rudder = (cast: Klappe['cast'], at: number, p: P3, w: number, l: number, gain: number): Klappe => leaf(cast, at - HALF + 1e-6, p, w, l, gain, { drive: 'ruder', dir: 1 });

/** place round the axis: degrees from the top, radius, station */ const polar = (a: number, r: number, z: number): P3 => [sin(a * D) * r, cos(a * D) * r, z];
const UP: P3 = [0, 1, 0];
/** Sign on a body that is not round: it follows the face it lies on, with the bend the skin has there. */
function signOn(skin: Cell, mark: Plate['mark'], a: number, z: number, w: number, on: [string, string]): Plate {
  const at = (d: number) => skin.frame((a + d) * D, z, 0.002).elements, e = at(0), p = at(4), q = at(-4);
  const turn = Math.acos(Math.min(1, p[4] * q[4] + p[5] * q[5] + p[6] * q[6])), way = Math.hypot(p[12] - q[12], p[13] - q[13], p[14] - q[14]);
  return { mark, p: [e[12], e[13], e[14]], n: [e[4], e[5], e[6]], up: [-e[0], -e[1], -e[2]], w, bend: Math.min(60, way / Math.max(1e-4, turn)), on };
}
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
  // ---------------------------------------------------------------- Widder W-3: three burner tubes behind an armoured collar and a crash cage. Two rings on the pressure case turn the guide vanes with the thrust. Shields on both flanks swing out like barn doors
  odo: () => {
    const skin = new Cell([[-3.5, 0.84, 0.84, 2], [-2.3, 0.92, 0.92, 2], [-1.5, 0.98, 1.1, 2.4], [0, 1.02, 1.25, 2.6], [2.3, 1.04, 1.1, 3], [3.5, 1.05, 1.0, 3.6]]);
    const flaps: Klappe[] = [
      ...SIDES.map(s => leaf('widder_schild', s * 98 * D, [s * 1.0, -0.34, 1.98], 1.16, 2.01, 0.82, { struts: [[[s * 0.84, -0.34, 0.27], [0.0, -0.07, -0.91]]] })),
      leaf('widder_nacken', 0, [0, 0.99, -0.86], 1.14, 1.34, 0.94, { lag: 0.2, struts: [[[-0.27, 0.84, -0.62], [-0.27, -0.09, -0.57]], [[0.27, 0.84, -0.62], [0.27, -0.09, -0.57]]] }),
      ...SIDES.map(s => leaf('widder_lenk', s * 90 * D, [s * 0.99, 0.06, -2.19], 0.72, 0.96, 0.95, { drive: 'lenk' })),
      ...SIDES.map(s => { const a = s * 14 * D, z = -2.80; return rudder('widder_ruder', a, [s * 0.50, 0.74, z], 0.46, 1.09, 0.54); }),
    ];
    return { skin, flaps, core: 0.6, paint: { front: null, rear: null },
      plates: [{ mark: 'name', p: [1.0225, 0.36, 2.945], n: [1, 0.012, 0], up: UP, w: 0.36, on: ['widder_kragen1', 'widder_kragen2'] }, { mark: 'emblem', p: [1.0205, -0.44, 2.96], n: [1, -0.055, 0], up: UP, w: 0.33, on: ['widder_kragen1', 'widder_kragen2'] },
        { mark: 'intake', p: [-0.30, 0.9635, 2.945], n: [-0.015, 1, 0], up: [-1, 0, 0], w: 0.35, on: ['widder_kragendach', 'widder_kragendach'] }, { mark: 'volt', p: [0.42, 0.9615, 2.96], n: [0.02, 1, 0], up: [-1, 0, 0], w: 0.22, on: ['widder_kragendach', 'widder_kragendach'] }],
      levers: [[1.768, 0.800], [1.498, 0.786]].flatMap(([z, r], ring) => Array.from({ length: 22 }, (_, i) => { const a = (i + 0.5) / 22 * 2 * PI; return { cast: 'widder_leit', at: a - HALF, p: [sin(a) * r, cos(a) * r, z] as P3, gain: 0.46, ring }; })),
      build: b => {
        b.body('widder_motor'); b.body('widder_technik'); if (b.q >= 3) b.body('widder_innen'); for (const a of [0, 120, 240]) b.body('widder_brenner', b.at(a * D, 0, 0));
        for (const [n, hold] of [['kragendach', 1.15], ['kragen1', 1.25], ['kragen2', 1.25], ['kragenboden', 1.15], ['rohr1', 0.9], ['rohr2', 0.9], ['rohr3', 0.9], ['rohr4', 0.9], ['rohr5', 0.9], ['schuerze1', 1.05], ['schuerze2', 1.05]] as const) b.sheet(`widder_${n}`, hold); b.sheet('widder_voll1', 1.1); for (let i = 2; i <= 11; i++) b.cover(`widder_voll${i}`, 1.1);
        guides(b, [[2.22, 36, 0.40, 0.905]], [0.13, 0.15], [-0.20, -0.42], ALLOY.titan);
        for (const s of SIDES) vent(b, s, M4.trs(s * 0.86, -0.52, -2.80, 0, 0, -s * 0.54), 0.42, 1.0); jacks(b, 0.83, -3.42, 7);
        b.probe(0.5, 2.9, 0.3, 0.065); electrode(b, 1.40, -0.62, 2.53, 0.72, 5, 0.085);
        const lug = towLug(b, 0.86, -3.06, 0.8), fanZ = 2.88;
        return { fan: wheels(b, fanZ, [{ z: fanZ, n: 18, r0: 0.185, r1: 0.88, chord: [0.24, 0.36], tw: [0.36, 1.02] }, ...stages([[2.03, 26, 0.455, 0.895]], [0.17, 0.20])]), fanZ, fanMat: 'steel', fanSpin: 0.9, openRotor: true,
          spinner: lathe(prof([[0.185, 2.70, 1], [0.190, 2.92], [0.168, 3.02], [0.120, 3.11], [0.058, 3.17], [0, 3.185]]), b.q >= 3 ? 36 : 12, 0), binder: V(1.36, -0.62, 2.53), frontZ: 3.5, ...lug, throat: (inner(b, 0.90, 2.62, 13), 0.69),
          hard: kitPoints(E(7, 1.3), { open: 0.96, throat: 0.69, tip: 0.595, mouth: 1.03, mouthZ: 3.38, ri: 0.89, spike: 3.48, zA: -3.2, zB: -2.36, r: 0.93, spineA: 2.46, spineB: 3.16, spineY: 0.97, tailZ: -2.95, tailY: 0.88, side: 1.43, bottom: 1.556 }) };
      } };
  },
  // ---------------------------------------------------------------- Nautil IX: nine elbows and nine free cans behind a caged compressor. Three lids lie over the gaps between them and rise one after another
  nautil: () => {
    const skin = new Cell([[-3.36, 0.58, 0.58, 2], [-2.2, 0.72, 0.72, 2], [-1.5, 0.74, 0.74, 2], [0, 0.82, 0.82, 2], [1.4, 0.96, 0.96, 2], [2.2, 0.99, 0.99, 2], [2.6, 0.80, 0.80, 2], [3.36, 0.8, 0.8, 2]]);
    const LID: [string, number, number, number, number, number, number[]][] = [ // (part, angle, width, length, way, delay, places of its rams across): each of them a hood over two cans
      ['nautil_kammer1', 0, 1.34, 2.14, 0.95, 0, [-0.204, 0.204]], ['nautil_kammer2', 120, 1.27, 1.98, 1.0, 0.15, [0]], ['nautil_kammer3', -120, 1.27, 1.58, 1.0, 0.3, [0]]];
    const flaps: Klappe[] = [
      ...LID.map(([cast, deg, w, l, gain, lag, xs]) => { const a = deg * D, at = (x: number, r: number, z: number): P3 => [sin(a) * r + cos(a) * x, cos(a) * r - sin(a) * x, z]; return leaf(cast, a, at(0, 1.087, 1.10), w, l, gain, { lag, bar: 0.022, struts: xs.map((x): [P3, P3] => [at(x * 0.5, 0.52, 0.72), [x, -0.105, l > 1.7 ? -0.81 : -0.74]]) }); }),
      ...SIDES.map(s => leaf('nautil_lenk', s * 90 * D, [s * 0.785, 0, -1.10], 0.65, 1.14, 0.94, { drive: 'lenk', bar: 0.022, struts: [[[s * 0.46, 0, -1.22], [0, -0.07, -0.70]]] })),
      ...SIDES.map(s => ({ ...rudder(['nautil_ruder', 1.15], s * 58 * D, [s * sin(58 * D) * 0.60, cos(58 * D) * 0.60, -2.66], 0.48, 0.90, 0.48), dir: (s > 0 ? -1 : 1) as 1 | -1 })),
      { ...rudder(['nautil_ruder', 0.76], PI, [0, -0.60, -2.66], 0.42, 0.60, 0.54), dir: -1 as const },
    ];
    const HALF_JACKET: [string, string] = ['nautil_mantel1', 'nautil_mantel2'];
    const on = (mark: Plate['mark'], a: number, z: number, w: number, sheets = HALF_JACKET): Plate => ({ mark, p: [sin(a * D) * 0.735, cos(a * D) * 0.735, z], n: [sin(a * D), cos(a * D), 0], up: [-cos(a * D), sin(a * D), 0], w, bend: 0.735, on: sheets });
    return { skin, flaps, core: 0.5, paint: { front: null, rear: null }, plates: [on('name', 90, -2.47, 0.30), on('emblem', 32, -2.47, 0.33), on('lift', 150, -2.47, 0.34), on('volt', -30, -2.47, 0.26, ['nautil_mantel2', 'nautil_mantel1'])], build: b => {
      b.body('nautil_motor'); b.body('nautil_technik'); if (b.q >= 3) b.body('nautil_innen'); for (let i = 0; i < 9; i++) b.body('nautil_rohr', b.at((20 + 40 * i) * D, 0, 0), { [ALLOY.burnt]: [ALLOY.burnt, ALLOY.titan, 0][i % 3], [ALLOY.titan]: i % 2 ? 0 : ALLOY.titan });
      for (const [n, hold] of [['gesicht1', 1], ['gesicht2', 1], ['guertel', 0.95], ['bauch', 0.95], ['haube1', 0.9], ['haube2', 0.9], ['mantel1', 1.1], ['mantel2', 1.1], ['rohrblech1', 0.85], ['rohrblech2', 0.85], ['rohrblech3', 0.85]] as const) b.sheet(`nautil_${n}`, hold);
      for (let i = 1; i <= 8; i++) if (i === 3 || i === 4) b.sheet(`nautil_voll${i}`, 0.9); else b.cover(`nautil_voll${i}`, 0.9); // (the upper half of the collar is there from the factory on)
      for (const s of SIDES) {
        b.pb.brk(pm('cooler', s), () => b.body('nautil_kuehler', M4.t(s * 0.19, 0, 0)));
        vent(b, s, M4.trs(s * 0.62, -0.44, -2.66, 0, 0, -s * 0.62), 0.38, 1.0);
      }
      jacks(b, 0.60, -3.24, 6);
      electrode(b, 0.96, 0, -0.72, 0.62, 5, 0.18); const lug = towLug(b, 0.742, -2.40, 0.62), fanZ = 2.62; // (on the case between the fins: until 29.12. it sat on the tip of the top fin)
      return { fan: wheels(b, fanZ, [{ z: fanZ, n: 19, r0: 0.115, r1: 0.70, chord: [0.16, 0.26], tw: [0.42, 1.06] }, { z: 2.36, n: 23, r0: 0.20, r1: 0.64, chord: [0.13, 0.16], tw: [-0.5, -0.9] }]), fanZ, fanMat: 'steel', fanSpin: 1.25, openRotor: true,
        spinner: lathe(prof([[0.114, 2.50, 1], [0.118, 2.62], [0.098, 2.71], [0.056, 2.775], [0, 2.79]]), b.q >= 3 ? 28 : 10, 0),
        binder: V(0.93, 0, -0.72), frontZ: 3.36, ...lug, throat: 0.47,
        hard: kitPoints(E(6.72, 0.914), { open: 0.7, throat: 0.47, tip: 0.571, mouth: 0.8, mouthZ: 3.2, ri: 0.6, spike: 3.3, zA: -2.7, zB: -2.2, r: 0.74, spineA: -0.95, spineB: -0.25, spineY: 0.62, tailZ: -2.3, tailY: 0.74, side: 1.418, bottom: 1.714 }) };
    } };
  },
  // ---------------------------------------------------------------- Kestrel VX-9: six plates of three scales each lie over the bare core and bend out from the shoulder, the middle one first
  kestrel: () => {
    const skin = new Cell([[-3.43, 0.86, 0.86, 2], [-2.5, 0.9, 0.84, 2.6], [-1.8, 0.98, 0.9, 2.8], [-1.1, 0.8, 0.78, 2.2], [0.5, 0.86, 0.84, 2.2], [1.2, 1.02, 0.98, 3], [2, 1.06, 1.0, 3], [3.43, 0.7, 0.8, 2.6]]);
    const F: [number, number, number, number][] = [[60, 1.06, 0.20, 1.54], [92, 1.22, 0, 1.76], [124, 1.02, 0.20, 1.54]]; // (the middle one lies on its neighbours and opens first)
    const flaps: Klappe[] = [
      ...SIDES.flatMap(s => F.map(([a, gain, lag, l]) => leaf(l > 1.6 ? 'kestrel_feder1' : 'kestrel_feder2', s * a * D, polar(s * a, l > 1.6 ? 0.985 : 0.95, 0.72), l > 1.6 ? 0.72 : 0.67, l, gain, { lag, struts: [[[sin(s * a * D) * 0.766, cos(a * D) * 0.766, 0.50], [0, -0.13, -0.73]]] }))),
      ...SIDES.map(s => ({ ...rudder(['kestrel_canard', 1.16], s * 90 * D, [s * 0.98, 0.03, 2.28], 0.58, 0.49, 0.46), dir: (s > 0 ? -1 : 1) as 1 | -1 })),
      ...SIDES.map(s => { const a = s * 36 * D; return rudder(['kestrel_ruder', 1.15], a, [sin(a) * 0.80, cos(a) * 0.80, -2.26], 0.46, 0.99, 0.54); }),
    ];
    const tile = (k: number, t: number): P3[] => [corner(KS[k], 0, t), corner(KS[k], 0, t + 0.5), corner(KS[k + 1], 0, t + 0.5), corner(KS[k + 1], 0, t)];
    return { skin, flaps, core: 0.62, paint: { front: null, rear: null }, plates: [onFacet('name', tile(0, 0), 0.38), onFacet('emblem', tile(0, 0.5), 0.31), onFacet('intake', tile(1, 0), 0.30), onFacet('step', tile(1, 0.5), 0.30)].map(p => ({ ...p, on: ['kestrel_schulter1', 'kestrel_schulter2'] as [string, string] })), build: b => {
      b.body('kestrel_motor'); b.body('kestrel_technik'); if (b.q >= 3) b.body('kestrel_innen');
      for (const [n, hold] of [['nasedach', 0.95], ['nase1', 1], ['nase2', 1], ['naseboden', 0.95], ['schulterdach', 2], ['schulter1', 2], ['schulter2', 2], ['schulterboden', 2], ['ruecken', 1.4]] as const) b.sheet(`kestrel_${n}`, hold); b.sheet('kestrel_voll1', 1); for (let i = 2; i <= 7; i++) b.cover(`kestrel_voll${i}`, 0.9);
      guides(b, [[0.57, 36, 0.434, 0.735]], [0.09, 0.104], [-0.38, -0.62], ALLOY.titan);
      for (const s of SIDES) {
        b.pb.brk(pm('scoop', s), () => b.body('kestrel_kieme', s < 0 ? M4.mirrorX() : undefined));
        vent(b, s, M4.trs(s * 0.88, -0.52, -1.96, 0, 0, -s * 0.72), 0.36, 1.02);
      }
      jacks(b, 0.86, -3.40, 8);
      electrode(b, 1.34, 0.01, -1.86, 0.70, 5, 0.14); const lug = towLug(b, 0.80, -2.42, 0.8), fanZ = 2.26;
      return { fan: wheels(b, fanZ, [{ z: fanZ, n: 18, r0: 0.28, r1: 0.86, chord: [0.27, 0.33], tw: [0.48, 1.05] }, ...stages([[0.78, 30, 0.443, 0.745]], [0.165, 0.19])]), fanZ, fanMat: 'steel', fanSpin: 0.95, openRotor: true,
        spinner: lathe(prof([[0.28, 2.08, 1], [0.29, 2.20], [0.27, 2.31], [0, 2.32]]), b.q >= 3 ? 36 : 12, 0), binder: V(1.30, 0.01, -1.86), frontZ: 3.88, ...lug, throat: (inner(b, 0.87, 2.02, 19), 0.69),
        hard: kitPoints(E(6.86, 1.26), { open: 0.98, throat: 0.69, tip: 0.583, mouth: 0.95, mouthZ: 2.7, ri: 0.86, spike: 3.88, zA: -2.5, zB: -1.3, r: 0.95, spineA: 0.95, spineB: 2.45, spineY: 1.0, tailZ: -1.9, tailY: 0.9, side: 1.512, bottom: 1.474 }) };
    } };
  },
  // ---------------------------------------------------------------- Helix Q-7: a closed reaction tube with coolant wound round it, a girder of four longerons, coil stages and painted sashes in turn. Six leaves stand over its diagonals, braking runs down them as a wave
  helix: () => {
    const skin = new Cell([[-4.34, 0.54, 0.54, 2], [-3.1, 0.56, 0.56, 2], [-2.2, 0.9, 0.9, 2], [-1, 0.94, 0.94, 2], [2.2, 0.95, 0.95, 2], [3.3, 0.94, 0.94, 2], [4.34, 0.78, 0.78, 2]]);
    const HOOP = [2.18, 1.08, 1.08, -0.02, -1.12, -1.12]; // the frames of the girder (`BAY` in bauart.py), the rams of the leaves stand on them
    const ON = [45, -45, 135, -135, 45, -45];
    const flaps: Klappe[] = [
      ...ON.map((deg, i): Klappe => { const z = 2.62 - i * 0.74, a = deg * D, d = HOOP[i] - z; return leaf('helix_blatt', a, [sin(a) * 1.027, cos(a) * 1.027, z], 0.97, 1.62, 1.06, { lag: i * 0.1, bar: 0.018, inside: 'rohr', struts: [[[sin(a) * 0.87, cos(a) * 0.87, z + Math.max(-0.10, d + 0.30)], [0, -0.065, -0.53]]] }); }),
      ...[45, -45, 135, -135].map((deg): Klappe => { const a = deg * D, up = Math.abs(deg) < 90; return { ...rudder(['helix_ruder', up ? 1.06 : 0.85], a, [sin(a) * 0.58, cos(a) * 0.58, -3.24], 0.39, up ? 0.72 : 0.58, 0.54), dir: up ? 1 : -1 }; }),
    ];
    const on = (mark: Plate['mark'], a: number, z: number, w: number): Plate => ({ mark, p: [sin(a * D) * 0.985, cos(a * D) * 0.985, z], n: [sin(a * D), cos(a * D), 0], up: [-cos(a * D), sin(a * D), 0], w, bend: 0.985, on: ['helix_schild1', 'helix_schild2'] }); // (on the burst shields)
    return { skin, flaps, core: 0.4, paint: { front: null, rear: null }, plates: [on('name', 75, 1.66, 0.44), on('emblem', 105, 1.72, 0.27), on('volt', 75, 1.18, 0.24)], build: b => {
      b.body('helix_motor'); b.body('helix_technik'); if (b.q >= 3) b.body('helix_innen'); const hi = b.q >= 3;
      for (const [n, hold] of [['binde1', 0.95], ['binde2', 0.95], ['binde3', 0.95], ['binde4', 0.95], ['binde5', 0.95], ['binde6', 0.95], ['schild1', 0.85], ['schild2', 0.85], ['maul1', 1], ['maul2', 1]] as const) b.sheet(`helix_${n}`, hold); for (let i = 1; i <= 13; i++) if (i < 3) b.sheet(`helix_voll${i}`, 0.9); else b.cover(`helix_voll${i}`, 0.9);
      guides(b, [[2.585, 30, 0.380, 0.830]], [0.09, 0.12], [-0.20, -0.48], ALLOY.graphite); // (behind the first wheel: nothing stands in the mouth)
      for (let i = 0; i < 9; i++) { if (!b.q && i % 3 !== 1) continue; const a = (Math.floor(i / 3) * 120 + (i % 3 - 1) * 8.5) * D, k = [10, 16, 22, 54, 80][b.q]; // coolant in three bundles, five eighths of a turn round the tube, beside the sashes (`PITCH` in bauart.py)
        b.put(i % 3 === 1 ? 'copper' : 'steel', tube(Array.from({ length: k + 1 }, (_, j) => { const t = j / k, w = a - 3.9 * t, r = 0.690 - 0.05 * Math.max(0, 1 - Math.min(t, 1 - t) * 22); return V(sin(w) * r, cos(w) * r, 2.09 - 4.18 * t); }), 0.036, k, [4, 4, 4, 8, 12][b.q]), undefined, i % 3 === 1 ? 0 : ALLOY.titan); }
      for (const s of SIDES) {
        b.pb.brk(pm('helix', s), () => { for (let i = 0; i < 3; i++) b.put('copper', torus(0.72 - i * 0.012, 0.046, hi ? 9 : 5, hi ? 34 : 12, 2.5), M4.trs(0, 0, -3.62 - i * 0.12, 0, 0, s > 0 ? -1.25 : PI - 1.25), i % 2 ? ALLOY.burnt : 0); for (const a of [0.5, 1.57, 2.64]) b.put('steel', rbox(0.06, 0.18, 0.46, 0.014), b.at(s * a, 0.66, -3.74), ALLOY.titan); });
        vent(b, s, M4.trs(s * 0.82, -0.40, 3.52, 0, 0, -s * 0.45), 0.40, 1.02);
      }
      jacks(b, 0.50, -4.24, 6);
      for (const z of [2.97, -1.8]) electrode(b, z > 0 ? 1.2 : 1.18, 0, z, 0.56, 5, 0.04);
      const lug = towLug(b, 0.945, -2.36, 0.5), fanZ = 2.74; // (on its saddle in front of the fins)
      return { fan: wheels(b, fanZ, [{ z: fanZ, n: 20, r0: 0.305, r1: 0.80, chord: [0.17, 0.25], tw: [0.42, 1.02] }, ...stages([[2.44, 28, 0.450, 0.812]], [0.165, 0.19])]), fanZ, fanMat: 'steel', fanSpin: 1.1, openRotor: true,
        spinner: lathe(prof([[0.298, 2.86, 1], [0.292, 2.98], [0.262, 3.12], [0.198, 3.29], [0.112, 3.43], [0.040, 3.505], [0, 3.52]]), hi ? 36 : 12, 0), binder: V(1.17, 0, 2.97), frontZ: 4.716, ...lug, throat: 0.42,
        hard: kitPoints(E(8.68, 0.845), { open: 0.62, throat: 0.42, tip: 0.738, mouth: 0.82, mouthZ: 4.26, ri: 0.66, spike: 4.72, zA: -4.0, zB: -3.3, r: 0.6, spineA: 3.2, spineB: 3.32, spineY: 0.96, tailZ: -2.3, tailY: 0.9, side: 1.206, bottom: 1.213 }) };
    } };
  },
  // ---------------------------------------------------------------- Cinder CX-32: a pressure case in four steps, the burner bare in a truss. Five shields hang on their rear edge and open into the wind like a ruff, the outer ones wider
  cinder: () => {
    const skin = new Cell([[-3.21, 0.8, 0.8, 2], [-2.4, 1.0, 1.0, 2], [-1.3, 1.08, 1.08, 2], [0, 1.18, 1.18, 2], [1.1, 1.24, 1.24, 2], [2.3, 1.27, 1.27, 2], [3.0, 1.28, 1.28, 2], [3.21, 1.24, 1.24, 2]]);
    const AT: [number, number, number][] = [[36, 0.74, 0.05], [90, 0.86, 0], [144, 0.70, 0.10], [-36, 0.44, 0.05], [-144, 0.40, 0.10]], at = (a: number, x: number, r: number, z: number): P3 => [sin(a * D) * r + cos(a * D) * x, cos(a * D) * r - sin(a * D) * x, z];
    const flaps: Klappe[] = [
      ...AT.map(([a, gain, lag]): Klappe => ({ ...leaf('cinder_schild', a * D, at(a, 0, 1.215, 0.31), 0.96, 1.98, gain, { lag, bar: 0.024, struts: [-0.16, 0.16].map((x): [P3, P3] => [at(a, x * 0.8, 0.86, 0.62), [x, -0.085, 0.98]]) }), dir: 1, z0: 0.31, z1: 2.31 })),
      ...SIDES.map(s => leaf('cinder_lenk', s * 90 * D, [s * 1.055, 0, -1.60], 0.62, 0.84, 0.92, { drive: 'lenk', bar: 0.02, struts: [[[s * 0.96, 0, -1.74], [0, -0.06, -0.42]]] })),
      ...SIDES.map(s => rudder('cinder_ruder', s * 37 * D, at(s * 37, 0, 0.985, -2.50), 0.40, 0.74, 0.54)),
    ];
    const on = (mark: Plate['mark'], a: number, z: number, w: number, r: number, sheets: [number, number]): Plate => ({ mark, p: [sin(a * D) * r, cos(a * D) * r, z], n: [sin(a * D), cos(a * D), 0.015], up: [-cos(a * D), sin(a * D), 0], w, bend: r, on: [`cinder_guss${sheets[0]}`, `cinder_guss${sheets[1]}`] }); // (the raised band is 29 cm wide)
    return { skin, flaps, core: 0.90, paint: { front: null, rear: null }, plates: [on('name', 80, 2.80, 0.26, 1.309, [2, 5]), on('emblem', 102, 2.80, 0.24, 1.309, [2, 4]), on('intake', 27, 2.80, 0.26, 1.311, [1, 5]), on('volt', -44, 2.80, 0.24, 1.309, [5, 1])], build: b => {
      b.body('cinder_motor'); b.body('cinder_technik'); if (b.q >= 3) b.body('cinder_innen');
      for (const [n, hold] of [['guss1', 1.1], ['guss2', 1.1], ['guss3', 1.1], ['guss4', 1.1], ['guss5', 1.1], ['ruecken1', 0.95], ['ruecken2', 1], ['flanke', 0.95], ['mantel1', 1.15], ['mantel2', 1.15]] as const) b.sheet(`cinder_${n}`, hold); for (let i = 1; i <= 4; i++) b.cover(`cinder_voll${i}`, 0.9);
      guides(b, [[2.68, 38, 0.30, 1.04]], [0.13, 0.16], [-0.20, -0.44], ALLOY.titan);
      for (const s of SIDES) {
        b.pb.brk(pm('ram', s), () => { for (const a of [57, 123]) { const m = b.at(s * a * D, 1.20, -0.60); b.put('chrome', cyl(0.034, 0.034, 1.36, b.q >= 3 ? 14 : 7).rotateX(HALF), m, ALLOY.polished); b.put('dark', cyl(0.062, 0.062, 0.70, b.q >= 3 ? 18 : 7).rotateX(HALF), m.clone().multiply(M4.t(0, 0, 0.30)), ALLOY.graphite); for (const z of [0.64, -0.06, -0.66]) b.put('steel', rbox(0.15, 0.17, 0.10, 0.014), m.clone().multiply(M4.t(0, -0.03, z)), ALLOY.graphite); if (b.q >= 3) b.put('copper', torus(0.064, 0.011, 6, 20), m.clone().multiply(M4.t(0, 0, 0.42)), ALLOY.brass); } });
        vent(b, s, M4.trs(s * 0.90, -0.54, -2.06, 0, 0, -s * 0.54), 0.36, 1.04);
      }
      b.probe(0.3, 2.9, 0.3); jacks(b, 0.905, -3.10, 9); electrode(b, 1.52, 0.2, 0.15, 0.62, 5, 0.07); const lug = towLug(b, 1.02, -1.86, 0.9), fanZ = 2.90; // (on the jacket of the stern, in front of it the turbine lies bare)
      return { fan: wheels(b, fanZ, [{ z: fanZ, n: 32, r0: 0.235, r1: 1.035, chord: [0.25, 0.29], tw: [0.48, 1.06] }, ...stages([[2.50, 36, 0.62, 1.03]], [0.14, 0.16])]), fanZ, fanMat: 'steel', fanSpin: 0.76, openRotor: true,
        spinner: lathe(prof([[0.235, 2.74, 1], [0.238, 2.94], [0.206, 3.07], [0.142, 3.20], [0.062, 3.31], [0, 3.345]]), b.q >= 3 ? 40 : 14, 0), binder: V(1.48, 0.2, 0.15), frontZ: 3.6, ...lug, throat: (b.round('dark', [[0.98, 2.33], [0.90, 2.28, 1], [0, 2.28]]), 0.78),
        hard: kitPoints(E(6.42, 1.311), { open: 0.94, throat: 0.78, tip: 0.60, mouth: 1.24, mouthZ: 3.16, ri: 1.02, spike: 3.36, zA: -1.46, zB: 0.02, r: 1.14, spineA: 0.32, spineB: 2.30, spineY: 1.19, tailZ: -1.3, tailY: 1.12, side: 1.492, bottom: 1.60 }) };
    } };
  },
  // ---------------------------------------------------------------- Aurora XR-7: bypass engine. Its duct goes on only as a back and a keel, between them lies the slim core. Four wings of two elements rise over the core, the air goes through the gap in them
  aurora: () => {
    const skin = new Cell([[-4.5, 0.88, 0.88, 2], [-3.6, 1.02, 1.02, 2], [-2.4, 1.09, 1.09, 2], [0, 1.12, 1.12, 2], [1.6, 1.13, 1.13, 2], [3.0, 1.10, 1.10, 2], [4.1, 1.03, 1.03, 2], [4.5, 0.97, 0.97, 2]]);
    const at = (a: number, r: number, z: number): P3 => [sin(a * D) * r, cos(a * D) * r, z];
    const flaps: Klappe[] = [
      ...SIDES.flatMap(s => ([[68, 0], [116.5, 0.15]] as const).map(([a, lag]) => leaf('aurora_klinge', s * a * D, at(s * a, 1.138, 1.52), 0.78, 2.34, s > 0 ? 0.98 : 0.62, { lag, bar: 0.02, struts: [[at(s * a, 0.70, 1.00), [0, -0.075, -0.92]]] }))),
      ...SIDES.map(s => leaf('aurora_lenk', s * 90 * D, [s * 1.115, 0, -2.42], 0.50, 0.90, 0.94, { drive: 'lenk', bar: 0.018, struts: [[[s * 1.05, 0, -2.56], [0, -0.055, -0.44]]] })),
      ...SIDES.map(s => rudder('aurora_ruder', s * 34 * D, at(s * 34, 1.0, -3.71), 0.34, 0.97, 0.52)),
    ];
    const on = (mark: Plate['mark'], a: number, z: number, w: number, r: number, lean: number, sheets: [string, string]): Plate => ({ mark, p: at(a, r, z), n: [sin(a * D), cos(a * D), lean], up: [-cos(a * D), sin(a * D), 0], w, bend: r, on: sheets }); // (`lean`: the nacelle narrows towards its mouth, a sign has to follow)
    return { skin, flaps, core: 0.62, paint: { front: null, rear: null }, plates: [on('name', 66, 2.86, 0.50, 1.102, 0.033, ['aurora_viertel1', 'aurora_viertel4']), on('emblem', 66, 3.68, 0.30, 1.066, 0.056, ['aurora_bug1', 'aurora_bug2']), on('intake', 28, 3.70, 0.32, 1.064, 0.056, ['aurora_bug1', 'aurora_bug2']), on('volt', -62, 2.86, 0.27, 1.102, 0.033, ['aurora_viertel4', 'aurora_viertel1'])], build: b => {
      b.body('aurora_motor'); b.body('aurora_technik'); if (b.q >= 3) b.body('aurora_innen');
      for (const [n, hold] of [['bug1', 1.05], ['bug2', 1.05], ['viertel1', 1.15], ['viertel2', 1.15], ['viertel3', 1.15], ['viertel4', 1.15], ['ruecken1', 1.2], ['ruecken2', 1.1], ['kiel', 1.1], ['heck1', 1.05], ['heck2', 1.05]] as const) b.sheet(`aurora_${n}`, hold);
      guides(b, [[3.06, 30, 0.42, 0.912]], [0.16, 0.20], [-0.22, -0.46], ALLOY.titan);
      for (const s of SIDES) vent(b, s, M4.trs(s * 0.74, -0.78, -2.92, 0, 0, -s * 0.80), 0.38, 1.04);
      b.probe(0.24, 3.9, 0.3); jacks(b, 0.915, -4.36, 8); electrode(b, 1.42, 0.32, 1.74, 0.60, 5, 0.10); const lug = towLug(b, 1.122, -1.75, 0.9), fanZ = 3.74; // (on the frame in front of the blades)
      return { fan: wheels(b, fanZ, [{ z: fanZ, n: 24, r0: 0.185, r1: 0.905, chord: [0.24, 0.33], tw: [0.46, 1.10] }, ...stages([[3.32, 30, 0.44, 0.905]], [0.15, 0.17])]), fanZ, fanMat: 'steel', fanSpin: 0.95, openRotor: true,
        spinner: lathe(prof([[0.184, 3.58, 1], [0.187, 3.78], [0.168, 3.94], [0.126, 4.12], [0.066, 4.27], [0, 4.33]]), b.q >= 3 ? 36 : 12, 0), binder: V(1.38, 0.32, 1.74), frontZ: 4.6, ...lug, throat: (b.round('dark', [[0.92, 2.62], [0.90, 2.56, 1], [0.50, 2.40], [0, 2.40]]), 0.80),
        hard: kitPoints(E(9, 1.15), { open: 0.95, throat: 0.80, tip: 0.70, mouth: 1.02, mouthZ: 4.30, ri: 0.90, spike: 4.45, zA: -2.45, zB: -1.2, r: 1.09, spineA: -0.95, spineB: 1.3, spineY: 1.13, tailZ: -2.2, tailY: 1.10, side: 1.265, bottom: 1.20 }) };
    } };
  },
  // ---------------------------------------------------------------- Gabbro TB-4: a round tunnel borer with an open mouth, its disc cutters sit on the shoulder of the lip. Gears and a ribbed block between eight jacks, four shovels with teeth dig into the wind (hull: gabbro.py, issue 32)
  brute: () => {
    const girth = (z: number) => 1.215 + 0.02614 * z + 0.001536 * z * z; // (as in gabbro.py)
    const skin = new Cell([-4, -3, -1.6, 0, 1.4, 2.6, 3.4].map((z): [number, number, number, number] => [z, girth(z), girth(z), 2]).concat([[4, 1.20, 1.20, 2]]));
    const at = (a: number, x: number, r: number, z: number): P3 => [sin(a * D) * r + cos(a * D) * x, cos(a * D) * r - sin(a * D) * x, z];
    const flaps: Klappe[] = [
      ...SIDES.flatMap(s => ([[45, 0], [135, 0.1]] as const).map(([a, lag]) => leaf('gabbro_schaufel', s * a * D, at(s * a, 0, 1.262, 0.96), 0.98, 1.98, s > 0 ? 0.74 : 0.36, { lag, inside: 'waffel', bar: 0.032, struts: [-0.24, 0.24].map((x): [P3, P3] => [at(s * a, x, 0.94, 0.46), [x, -0.12, -0.92]]) }))),
      ...SIDES.map(s => leaf('gabbro_lenk', s * 90 * D, [s * 1.185, 0, -1.80], 0.72, 0.92, 0.86, { drive: 'lenk', bar: 0.024, struts: [[[s * 1.07, 0, -1.96], [0, -0.09, -0.46]]] })),
      ...SIDES.map(s => rudder('gabbro_ruder', s * 45 * D, at(s * 45, 0, 1.145, -2.93), 0.42, 0.53, 0.50)),
    ];
    const on = (mark: Plate['mark'], a: number, z: number, w: number, sheets: [string, string]): Plate => { const r = girth(z) + 0.007; return { mark, p: at(a, 0, r, z), n: [sin(a * D), cos(a * D), -0.02614 - 0.003072 * z], up: [-cos(a * D), sin(a * D), 0], w, bend: r, on: sheets }; }; // (the hull widens towards the mouth, a sign has to follow)
    return { skin, flaps, core: 0.92, paint: { front: null, rear: null }, plates: [on('name', 66, 1.92, 0.50, ['gabbro_mantel1', 'gabbro_mantel4']), on('emblem', 62, 3.00, 0.30, ['gabbro_stirn1', 'gabbro_stirn2']), on('intake', 116, 3.00, 0.27, ['gabbro_stirn1', 'gabbro_stirn2']), on('volt', -66, 1.92, 0.25, ['gabbro_mantel4', 'gabbro_mantel1'])], build: b => {
      b.body('gabbro_motor'); b.body('gabbro_technik'); if (b.q >= 3) b.body('gabbro_innen'); b.pb.brk('petals', () => b.body('gabbro_kopf'));
      for (const [n, hold] of [['stirn1', 1.4], ['stirn2', 1.4], ['mantel1', 1.2], ['mantel2', 1.2], ['mantel3', 1.2], ['mantel4', 1.2], ['heck1', 1.05], ['heck2', 1.05], ['heck3', 1.05], ['heck4', 1.05]] as const) b.sheet(`gabbro_${n}`, hold); for (let i = 1; i <= 12; i++) if (i < 4) b.sheet(`gabbro_voll${i}`, 1.2); else b.cover(`gabbro_voll${i}`, 1.2);
      guides(b, [[2.98, 30, 0.36, 1.085]], [0.15, 0.18], [-0.18, -0.40], ALLOY.titan);
      b.pb.brk('slats', () => { for (const s of SIDES) b.put('steel', rbox(0.045, 0.08, 0.80, 0.010), M4.t(s * 0.27, 1.095, -3.02), ALLOY.graphite); for (let i = 0, n = b.q >= 3 ? 9 : 5; i < n; i++) b.put(i % 3 === 1 ? 'hull' : 'steel', rbox(0.52, 0.020, 0.105, 0.006), M4.trs(0, 1.112, -3.36 + i * 0.68 / (n - 1), 0.62), ALLOY.graphite); });
      for (const s of SIDES) vent(b, s, M4.trs(s * 0.812, -0.812, -2.62, 0, 0, -s * PI / 4), 0.52, 1.06);
      jacks(b, 1.050, -3.90, 12); electrode(b, 1.60, 0.3, 1.72, 0.9, 6); const lug = towLug(b, 1.165, -1.92, 0.95), fanZ = 3.28;
      return { fan: wheels(b, fanZ, [{ z: fanZ, n: 22, r0: 0.235, r1: 1.072, chord: [0.29, 0.37], tw: [0.44, 1.02] }, ...stages([[2.72, 28, 0.56, 1.07]], [0.16, 0.18])]), fanZ, fanMat: 'steel', fanSpin: 0.85, openRotor: true,
        spinner: lathe(prof([[0.234, 3.12, 1], [0.238, 3.32], [0.212, 3.46], [0.150, 3.60], [0.070, 3.69], [0, 3.715]]), b.q >= 3 ? 36 : 12, 0), binder: V(1.56, 0.3, 1.72), frontZ: 3.95, ...lug, throat: 1.02,
        hard: kitPoints(E(8, 1.5), { open: 1.13, throat: 1.02, tip: 0.66, mouth: 1.33, mouthZ: 3.62, ri: 1.085, spike: 3.92, zA: -2.9, zB: -1.8, r: 1.17, spineA: 1.6, spineB: 2.6, spineY: 1.27, tailZ: -2.3, tailY: 1.15, side: 1.47, bottom: 1.44 }) };
    } };
  },
  // ---------------------------------------------------------------- Ironclad M-4: two cast vessels between end plates, held by eight tie rods, armour only in front. Three boiler doors, two barrels on top of each other. It has four engines, so each of them is built plainer
  teemo: () => {
    const skin = new Cell([[-2.5, 0.92, 0.98, 2.2], [-1.9, 0.98, 1.04, 2.2], [-1.0, 1.14, 1.14, 2.1], [0.6, 1.20, 1.20, 2.1], [1.6, 1.22, 1.22, 2.1], [2.2, 1.20, 1.20, 2.1], [2.5, 1.14, 1.14, 2.1]]);
    const at = (a: number, x: number, r: number, z: number): P3 => [sin(a * D) * r + cos(a * D) * x, cos(a * D) * r - sin(a * D) * x, z];
    const flaps: Klappe[] = [
      ...([[42, 0.58, 0], [96, 0.54, 0.1], [-22, 0.40, 0.05]] as const).map(([a, gain, lag]) => leaf('ironclad_luke', a * D, at(a, 0, 1.235, 1.35), 0.96, 1.60, gain, { lag, bar: 0.032, struts: [-0.22, 0.22].map((x): [P3, P3] => [at(a, x, 1.02, 1.02), [x, -0.105, -0.78]]) })),
      ...SIDES.map(s => leaf('ironclad_lenk', s * 90 * D, [s * 0.86, 0, -1.25], 0.58, 0.70, 0.86, { drive: 'lenk', bar: 0.022, struts: [[[s * 0.76, 0, -1.38], [0, -0.08, -0.36]]] })),
      ...SIDES.map(s => rudder('ironclad_ruder', s * 38 * D, at(s * 38, 0, 0.915, -1.93), 0.38, 0.53, 0.50)),
    ];
    const on = (mark: Plate['mark'], a: number, z: number, w: number, r: number, sheets: [number, number], lean = 0.036): Plate => ({ mark, p: at(a, 0, r, z), n: [sin(a * D), cos(a * D), lean], up: [-cos(a * D), sin(a * D), 0], w, bend: r, on: [`ironclad_panzer${sheets[0]}`, `ironclad_panzer${sheets[1]}`] }); // (`lean`: the armour narrows towards the mouth)
    return { skin, flaps, core: 0.98, paint: { front: null, rear: null }, plates: [on('name', 60, 2.02, 0.44, 1.184, [2, 3]), on('emblem', 120, 1.94, 0.32, 1.194, [4, 5], 0.023), on('intake', 0, 2.10, 0.34, 1.183, [1, 1]), on('volt', -60, 2.02, 0.28, 1.184, [3, 2])], build: b => {
      b.body('ironclad_motor'); b.body('ironclad_technik'); if (b.q >= 3) b.body('ironclad_innen');
      for (const [n, hold] of [['panzer1', 1.35], ['panzer2', 1.35], ['panzer3', 1.35], ['panzer4', 1.35], ['panzer5', 1.35], ['panzer6', 1.35], ['rohr1', 1], ['rohr2', 1], ['ring1', 1], ['ring2', 1]] as const) b.sheet(`ironclad_${n}`, hold); for (let i = 1; i <= 7; i++) if (i < 4) b.sheet(`ironclad_voll${i}`, 1.2); else b.cover(`ironclad_voll${i}`, 1.2);
      guides(b, [[1.82, 22, 0.32, 0.93]], [0.13, 0.15], [-0.18, -0.38], ALLOY.iron);
      for (const s of SIDES) vent(b, s, M4.trs(s * 0.78, -0.78, -0.42, 0, 0, -s * PI / 4), 0.42, 1.00);
      jacks(b, 0.985, -2.40, 6); electrode(b, 1.42, 0.0, -1.03, 0.66); const lug = towLug(b, 0.995, -1.58, 0.8), fanZ = 2.04;
      return { fan: wheels(b, fanZ, [{ z: fanZ, n: 18, r0: 0.22, r1: 0.92, chord: [0.27, 0.34], tw: [0.46, 1.0] }, ...stages([[1.66, 24, 0.52, 0.92]], [0.14, 0.16])]), fanZ, fanMat: 'steel', fanSpin: 1.0, openRotor: true,
        spinner: lathe(prof([[0.22, 1.90, 1], [0.223, 2.08], [0.192, 2.21], [0.116, 2.33], [0, 2.385]]), b.q >= 3 ? 30 : 12, 0), binder: V(1.38, 0.0, -1.03), frontZ: 2.6, ...lug, throat: 0.86,
        hard: kitPoints(E(5, 1.25), { open: 0.965, throat: 0.86, tip: 0.44, mouth: 1.16, mouthZ: 2.40, ri: 0.95, spike: 2.42, zA: -1.84, zB: -1.15, r: 1.08, spineA: 1.45, spineB: 2.2, spineY: 1.20, tailZ: -1.7, tailY: 1.0, side: 1.375, bottom: 1.30 }) };
    } };
  },
  // ---------------------------------------------------------------- Boreas B-8: angular. Twelve coolers in a belt between two frames, plates with sharp ridges round them. Two flaps on every flank, bent along their ridge
  aldo: () => {
    const skin = new Cell([[-4.5, 0.80, 0.80, 2], [-3.3, 0.93, 0.90, 2], [-2, 1.03, 0.98, 2.05], [0.3, 1.06, 1.0, 2.1], [2.3, 1.05, 0.995, 2.1], [3.5, 1.0, 0.95, 2.05], [4.36, 0.93, 0.90, 2], [4.5, 0.92, 0.90, 2]]);
    const R = [[-3.3, 0.95, 0.92], [-2, 1.05, 1.0], [2.3, 1.07, 1.02], [3.5, 1.02, 0.98], [4.36, 0.95, 0.92]], flat = (z0: number, z1: number): P3[] => { const at = (z: number) => { const i = Math.max(0, R.findIndex(r => r[0] >= z) - 1), t = (z - R[i][0]) / (R[i + 1][0] - R[i][0]); return [1, 2].map(k => R[i][k] + (R[i + 1][k] - R[i][k]) * t); }, a = at(z0), b = at(z1); return [polar(112, a[1], z0), polar(72, a[0], z0), polar(72, b[0], z1), polar(112, b[1], z1)]; }; // (the upright facet of the flank, as in `BOREAS`)
    const flaps: Klappe[] = [
      ...SIDES.map(s => { const a = s * 92 * D, foot = (x: number): P3 => [sin(a) * 0.80 + cos(a) * x, cos(a) * 0.80 - sin(a) * x, 0.36]; return leaf(num('boreas_klappe', s), a, polar(s * 92, 0.968, 2.30), 1.26, 2.42, s > 0 ? 0.92 : 0.40, { bar: 0.026, struts: [-0.2, 0.2].map((x): [P3, P3] => [foot(x), [x, -0.100, -1.06]]) }); }), // (one door per flank, its radiator faces the coolers)
      ...SIDES.map(s => leaf(num('boreas_lenk', s), s * 92 * D, polar(s * 92, 0.864, -3.32), 0.60, 0.84, 0.90, { drive: 'lenk', bar: 0.02, struts: [[polar(s * 92, 0.80, -3.46), [0, -0.080, -0.42]]] })),
      ...SIDES.map((s): Klappe => ({ ...rudder('boreas_ruder', s * 150 * D, polar(s * 150, 0.84, -3.70), 0.40, 0.50, 0.54), dir: -1 })), // (below, clear of the parts of the nozzle)
    ];
    const cheek: [string, string] = ['boreas_wange1', 'boreas_wange2'], stern: [string, string] = ['boreas_heck1', 'boreas_heck2'];
    return { skin, flaps, core: 0.62, paint: { front: null, rear: null }, plates: [{ ...onFacet('name', flat(3.10, 3.88), 0.60, 0.018), on: cheek }, { ...onFacet('emblem', flat(-2.96, -2.22), 0.32, 0.018), on: stern }, { ...onFacet('volt', flat(-2.10, -1.76), 0.22, 0.016), on: stern }], build: b => {
      b.body('boreas_kern'); b.body('boreas_technik'); if (b.q >= 2) b.body('boreas_innen'); guides(b, [[3.66, 32, 0.46, 0.79]], [0.13, 0.16], [-0.20, -0.46], ALLOY.titan);
      for (const [n, hold] of [['stirn', 1], ['wange1', 0.85], ['wange2', 0.85], ['kinn', 0.95], ['ruecken', 1.25], ['kiel', 1.2], ['heck1', 1], ['heck2', 1]] as const) b.sheet(`boreas_${n}`, hold); for (let i = 1; i <= 7; i++) b.cover(`boreas_voll${i}`, 0.95);
      for (const s of SIDES) vent(b, s, M4.trs(s * 0.60, -0.735, -0.52, 0, 0, -s * 0.89), 0.30, 1.08);
      b.probe(0.3, 3.9, 0.3); jacks(b, 0.79, -4.34, 9); electrode(b, 1.2, 0.2, -2.17, 0.62, 5, 0.25); const lug = towLug(b, 0.93, -2.30, 0.9), fanZ = 3.88; // (on the frame in front of the burner)
      return { fan: wheels(b, fanZ, [{ z: fanZ, n: 22, r0: 0.20, r1: 0.786, chord: [0.24, 0.30], tw: [0.46, 1.06] }, ...stages([[3.47, 30, 0.56, 0.786]], [0.14, 0.16])]), fanZ, fanMat: 'steel', fanSpin: 0.9, openRotor: true,
        spinner: lathe(prof([[0.198, 3.74, 1], [0.201, 3.94], [0.176, 4.07], [0.122, 4.20], [0.058, 4.31], [0, 4.355]]), b.q >= 3 ? 36 : 12, 0), binder: V(1.18, 0.2, -2.17), frontZ: 4.53, ...lug, throat: 0.72,
        hard: kitPoints(E(9, 1.0), { open: 0.97, throat: 0.72, tip: 0.76, mouth: 0.93, mouthZ: 4.42, ri: 0.79, spike: 4.36, zA: -3.05, zB: -1.86, r: 0.99, spineA: 2.2, spineB: 3.9, spineY: 0.93, tailZ: -2.6, tailY: 0.93, side: 1.1, bottom: 1.22 }) };
    } };
  },
  // ---------------------------------------------------------------- Stiletto N-2: stealth. A needle jet in four beams under few flat facets, a sharp chine on both flanks, every joint toothed
  mavik: () => {
    const skin = new Cell([[-4, 0.44, 0.44, 2], [-3.3, 0.52, 0.44, 2.2], [-1.8, 0.60, 0.48, 2.2], [0.4, 0.655, 0.51, 2.2], [2.2, 0.645, 0.50, 2.2], [3.2, 0.60, 0.485, 2.2], [3.84, 0.54, 0.465, 2.1], [4, 0.44, 0.44, 2]]);
    const upper = (z0: number, z1: number, r: [number, number, number, number]): P3[] => [polar(90, r[0], z0), polar(30, r[1], z0), polar(30, r[2], z1), polar(90, r[3], z1)];
    const flaps: Klappe[] = [
      ...SIDES.map((s): Klappe => ({ ...leaf(num('stiletto_unterklappe', s), s * 150 * D, polar(s * 150, 0.537, -1.06), 0.55, 2.52, s > 0 ? 0.70 : 0.44, { lag: 0.1, bar: 0.02, struts: [[polar(s * 150, 0.40, -0.40), [0, -0.072, 0.92]]] }), dir: 1, z0: -1.06, z1: 1.46 })), // (hinged behind: a scoop against the wind)
      ...SIDES.map(s => leaf(num('stiletto_klappe', s), s * 30 * D, polar(s * 30, 0.569, 1.60), 0.57, 2.80, s > 0 ? 0.74 : 0.46, { bar: 0.02, struts: [[polar(s * 30, 0.40, 0.10), [0, -0.072, -0.92]]] })),
      ...SIDES.map(s => leaf(num('stiletto_lenk', s), s * 90 * D, polar(s * 90, 0.597, -1.94), 0.44, 1.0, 0.86, { drive: 'lenk', bar: 0.016, struts: [[polar(s * 90, 0.46, -2.02), [0, -0.062, -0.44]]] })),
      ...SIDES.map(s => rudder('stiletto_ruder', s * 40 * D, polar(s * 40, 0.46, -3.30), 0.32, 0.40, 0.5)), // (any further aft and it swings where the parts of the nozzle sit)
    ];
    return { skin, flaps, core: 0.40, paint: { front: null, rear: null }, plates: [{ ...onFacet('name', upper(2.34, 3.20, [0.660, 0.578, 0.562, 0.612]), 0.52, 0.014), on: ['stiletto_nase', 'stiletto_nase'] }, { mark: 'emblem', p: [0, 0.508, 2.50], n: [0, 1, 0.02], up: [0, 0, 1], w: 0.24, on: ['stiletto_nase', 'stiletto_nase'] }, { ...onFacet('intake', upper(3.34, 3.66, [0.603, 0.559, 0.545, 0.565]), 0.20, 0.010), on: ['stiletto_nase', 'stiletto_nase'] }], build: b => {
      b.body('stiletto_kern'); b.body('stiletto_technik'); if (b.q >= 2) b.body('stiletto_innen'); guides(b, [[3.46, 22, 0.20, 0.355]], [0.08, 0.10], [-0.20, -0.44], ALLOY.titan);
      for (const [n, hold] of [['nase', 0.95], ['kinn', 0.9], ['ruecken', 1.2], ['kiel', 1.15], ['flanke1', 1.4], ['flanke2', 1.4], ['heck', 1], ['heckboden', 0.95]] as const) b.sheet(`stiletto_${n}`, hold);
      for (const s of SIDES) vent(b, s, M4.trs(s * 0.235, -0.452, -2.62, 0, 0, -s * 1.10), 0.20, 1.08);
      b.probe(0.3, 3.3, 0.3); jacks(b, 0.415, -3.88, 5); electrode(b, 0.8, 0.12, 0.3, 0.5, 4, 0.13); const lug = towLug(b, 0.452, -2.5, 0.62), fanZ = 3.60;
      return { fan: wheels(b, fanZ, [{ z: fanZ, n: 18, r0: 0.095, r1: 0.354, chord: [0.13, 0.17], tw: [0.50, 1.06] }, ...stages([[3.35, 24, 0.24, 0.354]], [0.09, 0.10])]), fanZ, fanMat: 'steel', fanSpin: 1.2, openRotor: true,
        spinner: lathe(prof([[0.094, 3.46, 1], [0.096, 3.62], [0.074, 3.84], [0.044, 4.06], [0.028, 4.2], [0.020, 5], [0, 6.08]]), b.q >= 3 ? 24 : 8, 0), binder: V(0.78, 0.12, 0.3), frontZ: 3.97, ...lug, throat: 0.385,
        hard: kitPoints(E(8, 0.62), { open: 0.48, throat: 0.385, tip: 0.56, mouth: 0.45, mouthZ: 3.92, ri: 0.355, spike: 6.08, zA: -3.1, zB: -2.05, r: 0.50, spineA: 1.9, spineB: 2.9, spineY: 0.50, tailZ: -2.85, tailY: 0.45, side: 0.682, bottom: 0.794 }) };
    } };
  },
  // ---------------------------------------------------------------- Starling F-2: smooth. A burner that turns the air round in ten bent cans, long shells with swinging joints, three pointed feathers on every flank
  elana: () => {
    const skin = new Cell([[-4.25, 0.56, 0.56, 2], [-3.4, 0.62, 0.62, 2], [-1.8, 0.724, 0.72, 2], [0, 0.785, 0.776, 2.05], [1.6, 0.79, 0.786, 2.1], [3, 0.724, 0.732, 2.15], [4.02, 0.622, 0.646, 2.2], [4.25, 0.60, 0.60, 2]]);
    const flaps: Klappe[] = [
      ...SIDES.flatMap(s => ([[50, 0.1, 0.775], [90, 0, 0.812], [130, 0.15, 0.775]] as const).map(([a, lag, r]) => leaf('starling_feder', s * a * D, polar(s * a, r, 1.42), 0.60, 2.82, s > 0 ? 0.88 : 0.34, { lag, bar: 0.018, struts: [[polar(s * a, 0.70, -0.40), [0, -0.074, -1.02]]] }))),
      ...SIDES.map(s => leaf('starling_lenk', s * 90 * D, polar(s * 90, 0.701, 3.12), 0.42, 0.86, 0.72, { drive: 'lenk' })),
      ...SIDES.map((s): Klappe => ({ ...rudder('starling_ruder', s * 150 * D, polar(s * 150, 0.60, -3.46), 0.34, 0.44, 0.5), dir: -1 })),
    ];
    const on = (mark: Plate['mark'], a: number, z: number, w: number, r: number, lean: number, sheets: [string, string]): Plate => ({ mark, p: polar(a, r, z), n: [sin(a * D), cos(a * D), lean], up: [-cos(a * D), sin(a * D), 0], w, bend: r, on: sheets });
    return { skin, flaps, core: 0.62, paint: { front: null, rear: null }, plates: [on('name', 90, 3.55, 0.52, 0.681, 0.09, ['starling_bug1', 'starling_bug2']), on('emblem', 90, -2.26, 0.26, 0.707, -0.062, ['starling_heck1', 'starling_heck2']), on('intake', 150, 3.42, 0.26, 0.703, 0.085, ['starling_bug1', 'starling_bug2'])], build: b => {
      b.body('starling_kern'); b.body('starling_technik'); if (b.q >= 2) b.body('starling_innen'); guides(b, [[3.53, 26, 0.32, 0.488]], [0.10, 0.12], [-0.20, -0.44], ALLOY.titan);
      for (const [n, hold] of [['bug1', 0.9], ['bug2', 0.9], ['ruecken', 1.15], ['bauch', 1.1], ['heck1', 0.95], ['heck2', 0.95], ['kragen', 1.2]] as const) b.sheet(`starling_${n}`, hold);
      for (const s of SIDES) vent(b, s, M4.trs(s * 0.452, -0.512, -2.72, 0, 0, -s * 0.85), 0.24, 1.08);
      b.probe(0.5, 3.7, 0.3); jacks(b, 0.52, -4.10, 6); electrode(b, 0.98, 0.14, -2.62, 0.5, 4, 0.09); const lug = towLug(b, 0.70, -2.05, 0.62), fanZ = 3.68;
      return { fan: wheels(b, fanZ, [{ z: fanZ, n: 22, r0: 0.125, r1: 0.488, chord: [0.16, 0.21], tw: [0.50, 1.08] }, ...stages([[3.41, 28, 0.36, 0.488]], [0.10, 0.12])]), fanZ, fanMat: 'steel', fanSpin: 1.05, openRotor: true,
        spinner: lathe(prof([[0.124, 3.54, 1], [0.127, 3.72], [0.112, 3.88], [0.078, 4.04], [0.036, 4.16], [0, 4.20]]), b.q >= 3 ? 30 : 10, 0), binder: V(0.96, 0.14, -2.62), frontZ: 4.19, ...lug, throat: 0.46,
        hard: kitPoints(E(8.5, 0.78), { open: 0.57, throat: 0.46, tip: 0.54, mouth: 0.60, mouthZ: 4.12, ri: 0.49, spike: 4.20, zA: -3.5, zB: -1.86, r: 0.66, spineA: 1.95, spineB: 3.3, spineY: 0.76, tailZ: -2.25, tailY: 0.70, side: 0.858, bottom: 0.974 }) };
    } };
  },
  // ---------------------------------------------------------------- Cicada C-5: scrap. The front half of a large engine welded to the hot end of a small one, five cans of five makers, sheets of everything that was at hand
  rattis: () => {
    const skin = new Cell([[-3, 0.56, 0.545, 2], [-2.3, 0.684, 0.665, 2], [-1.3, 0.822, 0.812, 2], [-0.2, 0.85, 0.86, 2], [0.9, 0.77, 0.79, 2], [1.55, 0.704, 0.722, 2], [2.2, 0.73, 0.746, 2.1], [2.8, 0.72, 0.736, 2.2], [3, 0.70, 0.70, 2]]);
    const flaps: Klappe[] = [
      ...SIDES.map(s => leaf(num('cicada_decke', s), s * 39 * D, polar(s * 39, 0.760, 0.98), 0.90, 2.40, s > 0 ? 0.80 : 0.40, { bar: 0.024, struts: [[polar(s * 39, 0.70, -0.46), [0, -0.092, -0.98]]] })),
      ...SIDES.map(s => leaf(num('cicada_unterdecke', s), s * 143.5 * D, polar(s * 143.5, 0.746, 1.10), 0.62, 2.30, s > 0 ? 0.72 : 0.38, { lag: 0.2, bar: 0.02, struts: [[polar(s * 143.5, 0.70, -0.46), [0, -0.086, -0.86]]] })),
      ...SIDES.map(s => leaf(num('cicada_lenk', s), s * 97 * D, polar(s * 97, 0.838, -0.62), 0.50, 0.80, 0.94, { drive: 'lenk', bar: 0.018, struts: [[polar(s * 97, 0.70, -0.90), [0, -0.070, -0.40]]] })),
      ...([[140, 1], [-146, 0.8]] as const).map(([a, k]): Klappe => ({ ...rudder(['cicada_ruder', k], a * D, polar(a, 0.68, -2.20), 0.34 * k, 0.46 * k, 0.46), dir: -1 })), // (no two of a size, below: on top and further aft stand the parts the player adds)
    ];
    const on = (mark: Plate['mark'], a: number, z: number, w: number, r: number, lean: number, sheets: [string, string]): Plate => ({ mark, p: polar(a, r, z), n: [sin(a * D), cos(a * D), lean], up: [-cos(a * D), sin(a * D), 0], w, bend: r, on: sheets });
    return { skin, flaps, core: 0.62, paint: { front: null, rear: null }, plates: [on('name', 62, 1.72, 0.42, 0.7252, -0.048, ['cicada_bug', 'cicada_bugblech']), on('emblem', 65, -2.08, 0.27, 0.724, -0.14, ['cicada_heck', 'cicada_heck']), on('intake', 74, 2.36, 0.16, 0.742, 0, ['cicada_bug', 'cicada_bugblech'])], build: b => {
      b.body('cicada_kern'); b.body('cicada_technik'); if (b.q >= 2) b.body('cicada_innen'); guides(b, [[2.475, 24, 0.36, 0.585]], [0.09, 0.11], [-0.20, -0.42], ALLOY.iron);
      for (const [n, hold] of [['bug', 0.8], ['bugflicken', 0.65], ['bugblech', 0.7], ['bauch', 0.9], ['heck', 0.75], ['heckflicken', 0.65], ['ring', 1.1]] as const) b.sheet(`cicada_${n}`, hold); // (half of the rivets are missing)
      for (const s of SIDES) {
        b.pb.brk(pm('blade', s), () => { b.put('hull', wing([[0, 0.55, 1.5, 0.075], [0.3, 0.6, 1.75, 0.055], [0.62, 0.3, 1.6, 0.036], [0.86, -0.25, 1.05, 0.024], [0.98, -0.72, 0.42, 0.016]], b.q >= 3 ? 16 : 4, b.q >= 3 ? 9 : 3, { mode: 3 }), M4.trs(s * 0.7, 0.02, 0.5, 0, 0, s * 0.06, s, 1, 1)); if (b.q >= 3) for (let i = 0; i < 4; i++) b.put('steel', pipeOn([V(s * 0.72, 0.075, 0.9 - i * 0.34), V(s * (1.1 + i * 0.03), 0.075, 0.6 - i * 0.36), V(s * (1.5 - i * 0.06), 0.07, -0.05 - i * 0.24)], 0.011, 6)); });
        vent(b, s, M4.trs(s * 0.752, -0.188, 2.05, 0, 0, -s * 0.245), 0.24, 1.06); // (it goes with the feelers of the bow)
      }
      b.probe(0.9, 2.5, 0.3); jacks(b, 0.50, -2.90, 5); electrode(b, 1.0, 0.16, 0.72, 0.5, 4); const lug = towLug(b, 0.69, -2.12, 0.62), fanZ = 2.60;
      return { fan: wheels(b, fanZ, [{ z: fanZ, n: 19, r0: 0.16, r1: 0.584, chord: [0.20, 0.24], tw: [0.50, 1.06] }, ...stages([[2.36, 26, 0.42, 0.584]], [0.10, 0.12])]), fanZ, fanMat: 'steel', fanSpin: 1.0, openRotor: true,
        spinner: lathe(prof([[0.158, 2.46, 1], [0.161, 2.64], [0.140, 2.74], [0.094, 2.83], [0.040, 2.88], [0, 2.895]]), b.q >= 3 ? 28 : 9, 0), binder: V(0.98, 0.16, 0.72), frontZ: 2.93, ...lug, throat: 0.44,
        hard: kitPoints(E(6, 0.85), { open: 0.67, throat: 0.44, tip: 0.47, mouth: 0.70, mouthZ: 2.86, ri: 0.59, spike: 2.90, zA: -2.5, zB: -1.6, r: 0.72, spineA: 1.4, spineB: 2.6, spineY: 0.73, tailZ: -2.25, tailY: 0.69, side: 1.785, bottom: 1.052 }) };
    } };
  },
  // ---------------------------------------------------------------- Vanta Rift: broken. Two halves of a magnet round a cell of light, a jagged crack down either flank. Four shards, each over 1.2 m wide, open into the wind and the crack gapes
  vanta: () => {
    const skin = new Cell([[-4.1, 0.7, 0.7, 2], [-3.2, 0.85, 0.86, 2], [-2, 0.95, 0.98, 2.1], [-0.6, 1.01, 1.07, 2.3], [0.8, 1.05, 1.12, 2.5], [2, 1.03, 1.09, 2.4], [2.9, 0.98, 1.02, 2.2], [3.45, 0.93, 0.96, 2]]);
    const shard = (name: string, a: number, s: number, gain: number, lag: number): Klappe => ({ ...leaf(num(name, s), s * a * D, polar(s * a, 1.007, -0.925), 1.20, 2.62, gain, { lag, inside: 'waffel', bar: 0.026, struts: [[polar(s * a, 0.80, 0.34), [-0.20, -0.088, 1.06]], [polar(s * a, 0.80, 0.34), [0.20, -0.088, 1.06]]] }), dir: 1, z0: -0.925, z1: 1.70 }); // (hinged behind, like the jaws of the older design)
    const flaps: Klappe[] = [
      ...SIDES.map(s => shard('vanta_scherbe', 38, s, s > 0 ? 0.52 : 0.34, 0)),
      ...SIDES.map(s => shard('vanta_unterscherbe', 142, s, s > 0 ? 0.40 : 0.28, 0.1)),
      ...SIDES.map(s => leaf(num('vanta_lenk', s), s * 49.5 * D, polar(s * 49.5, 1.0, -0.985), 0.82, 1.43, 0.80, { drive: 'lenk', bar: 0.02, struts: [[polar(s * 49.5, 0.66, -1.20), [0, -0.078, -0.60]]] })),
      ...SIDES.map(s => rudder('vanta_ruder', s * 34 * D, polar(s * 34, 0.80, -2.74), 0.34, 0.50, 0.5)),
    ];
    return { skin, flaps, core: 0.72, paint: { front: null, rear: null }, plates: [
      { mark: 'name', p: [0.985, 0, 2.69], n: [1, 0, 0.04], up: [0, 1, 0], w: 0.56, on: ['vanta_wange1', 'vanta_wange2'] }, { mark: 'intake', p: [0.962, -0.34, 3.0], n: [1, 0, 0.05], up: [0, 1, 0], w: 0.24, on: ['vanta_wange1', 'vanta_wange2'] },
      { mark: 'emblem', p: [0, 0.925, -2.12], n: [0, 1, -0.065], up: [0, 0, 1], w: 0.25, on: ['vanta_heck', 'vanta_heck'] }], build: b => {
      b.body('vanta_kern'); b.body('vanta_technik'); if (b.q >= 3) b.body('vanta_innen');
      for (const [n, hold] of [['stirn', 0.95], ['kinn', 0.9], ['wange1', 0.9], ['wange2', 0.9], ['grat', 1.2], ['kiel', 1.2], ['lippe1', 1.15], ['lippe2', 1.15], ['heck', 1.3], ['hecklippe1', 1.1], ['hecklippe2', 1.1], ['heckboden', 1]] as const) b.sheet(`vanta_${n}`, hold);
      for (const s of SIDES) { b.cover(num('vanta_voll_mantel', s), 0.9); b.cover(num('vanta_voll_blende', s), 0.9); b.pb.brk(pm('talon', s), () => { for (const a of [47, 133]) b.body('vanta_klaue', b.at(s * a * D, 0, 0)); }); vent(b, s, M4.trs(s * 0.786, 0, -3.08), 0.25, 1.06); }
      for (const z of [0.3, -1.33]) electrode(b, 1.33, 0.02, z, 0.62, 5, z > 0 ? 0.10 : 0.16); const lug = towLug(b, 0.945, -1.62, 0.8), fanZ = 2.84; b.probe(0.3, 2.9, 0.3); jacks(b, 0.70, -3.94, 6); guides(b, [[2.655, 26, 0.42, 0.85]], [0.10, 0.12], [-0.20, -0.44], ALLOY.titan);
      return { fan: wheels(b, fanZ, [{ z: fanZ, n: 9, r0: 0.25, r1: 0.848, chord: [0.34, 0.50], tw: [0.48, 1.06] }, ...stages([[2.545, 30, 0.44, 0.85]], [0.11, 0.13])]), fanZ, fanMat: 'steel', fanSpin: 0.5, openRotor: true,
        spinner: lathe(prof([[0.25, 2.50, 1], [0.256, 2.84], [0.232, 3.04], [0.168, 3.26], [0.080, 3.43], [0.030, 3.50], [0, 3.51]]), b.q >= 3 ? 34 : 10, 0), binder: V(1.3, 0.02, 0.3), frontZ: 5.03, ...lug, throat: 0.62,
        hard: kitPoints(E(8.2, 0.93), { open: 0.84, throat: 0.62, tip: 0.697, mouth: 0.97, mouthZ: 3.4, ri: 0.84, spike: 3.51, zA: -2.5, zB: -1.04, r: 0.90, spineA: 2.06, spineB: 2.86, spineY: 1.0, tailZ: -2.9, tailY: 0.84, side: 1.367, bottom: 1.73 }) };
    } };
  },
  // ---------------------------------------------------------------- CODEX-01: bound. Blocks of thin leaves between bands of brass round a short core, like the pages of a book. Three leaves lie on each other on either shoulder and fan out, the cover first
  codex: () => {
    const skin = new Cell([[-3.13, 0.72, 0.72, 2], [-2.3, 0.9, 0.9, 2], [-1.3, 1.05, 1.05, 2], [-0.2, 1.16, 1.16, 2], [1, 1.24, 1.24, 2.1], [2.4, 1.25, 1.25, 2.2], [3.13, 1.17, 1.17, 2.1]]);
    const page = (name: string, s: number, l: number, out: number, inn: number, lag: number, x: number, y: number): Klappe => leaf(num(name, s), s * 48 * D, polar(s * 48, 1.244, 1.965), 1.36, l, s > 0 ? out : inn, { lag, inside: 'waben', bar: 0.02, struts: [[polar(s * 48, 0.82, 1.30), [x, y - 0.078, -1.06]]] });
    const flaps: Klappe[] = [
      ...SIDES.map(s => page('codex_deckel', s, 2.06, 0.94, 0.62, 0, 0, 0.006)), ...SIDES.map(s => page('codex_blatt', s, 2.20, 0.62, 0.42, 0.05, -0.20, -0.034)), ...SIDES.map(s => page('codex_seite', s, 2.34, 0.32, 0.24, 0.1, 0.20, -0.066)),
      ...SIDES.map(s => leaf(num('codex_lenk', s), s * 90 * D, polar(s * 90, 1.122, -0.48), 0.82, 1.04, 0.72, { drive: 'lenk', bar: 0.018, struts: [[polar(s * 90, 0.94, -0.64), [0, -0.076, -0.46]]] })),
      ...SIDES.map(s => rudder('codex_ruder', s * 38 * D, polar(s * 38, 0.87, -1.78), 0.34, 0.46, 0.5)),
    ];
    const on = (mark: Plate['mark'], a: number, z: number, w: number, r: number, lean: number, sheets: [string, string]): Plate => ({ mark, p: polar(a, r, z), n: [sin(a * D), cos(a * D), lean], up: [-cos(a * D), sin(a * D), 0], w, bend: r, on: sheets });
    return { skin, flaps, core: 0.74, paint: { front: null, rear: null }, plates: [on('name', 46, 2.38, 0.58, 1.250, 0.068, ['codex_bug1', 'codex_bug2']), on('intake', 116, 2.62, 0.28, 1.225, 0.082, ['codex_bug1', 'codex_bug2']), { mark: 'emblem', p: [0, 1.242, 0.76], n: [0, 1, -0.06], up: [0, 0, 1], w: 0.30, on: ['codex_ruecken', 'codex_ruecken'] }], build: b => {
      b.body('codex_kern'); b.body('codex_technik'); if (b.q >= 2) b.body('codex_innen'); guides(b, [[2.63, 30, 0.40, 1.02]], [0.12, 0.14], [-0.20, -0.44], ALLOY.titan);
      for (const [n, hold] of [['bug1', 0.9], ['bug2', 0.9], ['ruecken', 1.3], ['bauch', 1.05], ['schliesse1', 1.2], ['schliesse2', 1.2], ['heck', 1.25], ['heckboden', 1]] as const) b.sheet(`codex_${n}`, hold);
      for (const s of SIDES) { b.cover(num('codex_voll_mantel', s), 0.9); b.cover(num('codex_voll_schnitt', s), 0.9); b.pb.brk(pm('runner', s), () => b.body('codex_kufe', b.at(s * 127 * D, 0, 0))); vent(b, s, M4.trs(s * 1.003, -0.756, 0.76, 0, 0, -s * 0.646), 0.20, 1.06); }
      b.probe(0.25, 2.72); electrode(b, 1.48, 0.38, 2.45, 0.66, 5, 0.09); const lug = towLug(b, 1.082, -1.06, 0.9), fanZ = 2.84; jacks(b, 0.70, -2.98, 6);
      return { fan: wheels(b, fanZ, [{ z: fanZ, n: 26, r0: 0.32, r1: 1.018, chord: [0.24, 0.29], tw: [0.50, 1.08] }, ...stages([[2.43, 34, 0.42, 1.022]], [0.13, 0.16])]), fanZ, fanMat: 'steel', fanSpin: 0.76, openRotor: true,
        spinner: lathe(prof([[0.31, 2.30, 1], [0.332, 2.62], [0.332, 2.90], [0.29, 3.10], [0.18, 3.36], [0.08, 3.59], [0, 3.70]]), b.q >= 3 ? 40 : 12, 0), binder: V(1.44, 0.38, 2.45), frontZ: 3.7, ...lug, throat: 0.6,
        hard: kitPoints(E(6.26, 1.27), { open: 0.81, throat: 0.6, tip: 0.53, mouth: 1.18, mouthZ: 3.08, ri: 1.0, spike: 3.7, zA: -1.48, zB: -0.46, r: 1.06, spineA: 2.06, spineB: 2.82, spineY: 1.25, tailZ: -1.9, tailY: 0.93, side: 1.47, bottom: 1.4 }) };
    } };
  },
  // ---------------------------------------------------------------- GPT-01: cold. A polished vessel in a basket of bent cooler tubes, like a transformer. Four doors of corrugated sheet with evaporator coils inside
  gpt01: () => {
    const skin = new Cell([[-2.96, 0.76, 0.76, 2], [-2.2, 0.98, 0.98, 2], [-1.2, 1.15, 1.15, 2.1], [0, 1.25, 1.24, 2.4], [1.2, 1.27, 1.26, 2.65], [2.2, 1.25, 1.25, 2.6], [2.96, 1.17, 1.17, 2.3]]);
    const door = (name: string, a: number, s: number, gain: number, lag: number): Klappe => leaf(num(name, s), s * a * D, polar(s * a, 1.248, 1.845), 1.32, 2.56, gain, { lag, inside: 'rohr', bar: 0.026, struts: [[polar(s * a, 0.86, 0.62), [-0.24, -0.084, -1.05]], [polar(s * a, 0.86, 0.62), [0.24, -0.084, -1.05]]] });
    const flaps: Klappe[] = [
      ...SIDES.map(s => door('gpt_tuer', 45, s, s > 0 ? 0.84 : 0.46, 0)), ...SIDES.map(s => door('gpt_bodentuer', 135, s, s > 0 ? 0.66 : 0.38, 0.1)),
      ...SIDES.map(s => leaf(num('gpt_lenk', s), s * 90 * D, polar(s * 90, 1.183, -0.795), 1.10, 0.90, 0.72, { drive: 'lenk', bar: 0.018, struts: [[polar(s * 90, 0.95, -0.94), [0, -0.078, -0.42]]] })),
      ...SIDES.map(s => rudder('gpt_ruder', s * 38 * D, polar(s * 38, 0.87, -1.84), 0.34, 0.44, 0.5)),
    ];
    const on = (mark: Plate['mark'], a: number, z: number, w: number, r: number, lean: number, sheets: [string, string]): Plate => ({ mark, p: polar(a, r, z), n: [sin(a * D), cos(a * D), lean], up: [-cos(a * D), sin(a * D), 0], w, bend: r, on: sheets });
    return { skin, flaps, core: 0.82, paint: { front: null, rear: null }, plates: [on('name', 30, 2.31, 0.42, 1.248, 0.075, ['gpt_stirn', 'gpt_stirn']), on('intake', 114, 2.50, 0.26, 1.223, 0.08, ['gpt_kinn', 'gpt_kinn']), { mark: 'emblem', p: [0, 1.248, 2.31], n: [0, 1, 0.075], up: [0, 0, 1], w: 0.28, on: ['gpt_stirn', 'gpt_stirn'] }], build: b => {
      b.body('gpt_kern'); b.body('gpt_technik'); if (b.q >= 2) b.body('gpt_innen'); guides(b, [[2.39, 30, 0.40, 1.02]], [0.12, 0.14], [-0.20, -0.44], ALLOY.titan);
      for (const [n, hold] of [['stirn', 0.9], ['kinn', 0.9], ['grat', 1.3], ['kiel', 1.2], ['flanke1', 1.15], ['flanke2', 1.15], ['heck', 1.25], ['heckboden', 1]] as const) b.sheet(`gpt_${n}`, hold);
      for (const s of SIDES) { b.cover(num('gpt_voll_mantel', s), 0.9); b.pb.brk(pm('foil', s), () => b.body('gpt_flosse', b.at(s * HALF, 0, 0))); vent(b, s, M4.trs(s * 0.872, 0, -2.27, 0, s * 0.17), 0.24, 1.06); }
      b.probe(0.25, 2.55); electrode(b, 1.5, 0.16, 1.62, 0.62, 5, 0.10); const lug = towLug(b, 1.143, -1.22, 0.9), fanZ = 2.60; jacks(b, 0.725, -2.82, 6);
      return { fan: wheels(b, fanZ, [{ z: fanZ, n: 25, r0: 0.34, r1: 1.018, chord: [0.24, 0.29], tw: [0.50, 1.08] }, ...stages([[2.20, 32, 0.42, 1.022]], [0.13, 0.16])]), fanZ, fanMat: 'steel', fanSpin: 0.86, openRotor: true,
        spinner: lathe(prof([[0.32, 2.07, 1], [0.35, 2.36], [0.35, 2.66], [0.31, 2.83, 1], [0.25, 2.87, 1], [0.16, 3.07], [0, 3.21]]), b.q >= 3 ? 40 : 12, 0), binder: V(1.46, 0.16, 1.62), frontZ: 3.21, ...lug, throat: 0.66,
        hard: kitPoints(E(5.93, 1.27), { open: 0.89, throat: 0.66, tip: 0.51, mouth: 1.18, mouthZ: 2.92, ri: 1.0, spike: 3.21, zA: -1.62, zB: -0.78, r: 1.12, spineA: 1.95, spineB: 2.66, spineY: 1.25, tailZ: -1.9, tailY: 0.94, side: 1.55, bottom: 1.38 }) };
    } };
  },

  // ---------------------------------------------------------------- Voltspire: a column under high voltage. Corona rings and porcelain round a core of plasma, and the guard in front of that window is its
  // brake: four grid fins of 1.1 by 3.3 m, a lattice with twelve windows in each (never more: this racer was „zu offen“ once). Nothing covers the cooling fins of the barrel
  volt: () => {
    const skin = new Cell([[-3.5, 0.72, 0.72, 2], [-2.7, 0.89, 0.89, 2], [-1.7, 0.99, 0.99, 2], [0, 1.02, 1.02, 2], [1.7, 1.0, 1.0, 2], [2.8, 0.97, 0.97, 2], [3.4, 0.915, 0.915, 2]]);
    const gitter = (a: number, gain: number): Klappe => leaf('volt_gitter', a * D, polar(a, 0.9875, 1.62), 1.12, 3.32, gain, { bar: 0.027, struts: SIDES.map((q): [P3, P3] => [polar(a + q * 20, 0.872, 0.18), [q * 0.344, -0.208, -1.02]]) });
    const flaps: Klappe[] = [
      gitter(45, 0.80), gitter(135, 0.52), gitter(-45, 0.42), gitter(-135, 0.34),
      ...SIDES.map(s => leaf(num('volt_lenk', s), s * HALF, polar(s * 90, 0.962, -1.825), 0.98, 0.62, 0.62, { drive: 'lenk', bar: 0.018, struts: [[polar(s * 90, 0.76, -1.94), [0, -0.096, -0.3]]] })),
      ...SIDES.map(s => rudder('volt_ruder', s * 36 * D, polar(s * 36, 0.79, -2.60), 0.46, 0.52, 0.5)),
    ];
    const sign = (mark: Plate['mark'], a: number, z: number, w: number, sheets: [string, string]) => signOn(skin, mark, a, z, w, sheets);
    return { skin, flaps, core: 0.66, paint: { front: null, rear: null }, plates: [sign('name', 78, 2.92, 0.40, ['volt_bug2', 'volt_bug4']), sign('intake', 168, 2.92, 0.24, ['volt_bug3', 'volt_bug3']), sign('emblem', 12, 2.92, 0.26, ['volt_bug1', 'volt_bug1'])], build: b => {
      b.body('volt_kern'); b.body('volt_technik'); if (b.q >= 2) b.body('volt_innen'); guides(b, [[2.845, 24, 0.28, 0.772]], [0.10, 0.12], [-0.20, -0.44], ALLOY.titan);
      for (const [n, hold] of [['bug1', 0.9], ['bug2', 0.9], ['bug3', 0.9], ['bug4', 0.9], ['schulter1', 1], ['schulter2', 1], ['grat', 1.3], ['kiel', 1.3], ['flanke1', 1.35], ['flanke2', 1.35], ['heck1', 1.2], ['heck2', 1]] as const) b.sheet(`volt_${n}`, hold);
      for (const s of SIDES) vent(b, s, M4.trs(s * 0.868, 0, -3.0, 0, s * 0.16), 0.22, 1.06);
      b.probe(0.62, 3.05, 0.3); for (const z of [-1.44, -0.3, 1.0]) electrode(b, 1.31, 0, z, 0.62, 5, 0.12); const lug = towLug(b, 0.962, -2.08, 0.8), fanZ = 3.02; jacks(b, 0.672, -3.40, 6);
      return { fan: wheels(b, fanZ, [{ z: fanZ, n: 11, r0: 0.24, r1: 0.764, chord: [0.27, 0.34], tw: [0.50, 1.04] }, ...stages([[2.67, 28, 0.30, 0.770]], [0.10, 0.12])]), fanZ, fanMat: 'copper', fanSpin: 0.5, openRotor: true,
        spinner: lathe(prof([[0.23, 2.64, 1], [0.25, 2.84], [0.25, 3.06], [0.2, 3.3], [0.11, 3.5], [0.05, 3.62], [0.034, 3.9], [0, 4.2]]), b.q >= 3 ? 40 : 12, 0), binder: V(1.28, 0, -0.3), frontZ: 4.2, ...lug, throat: 0.585,
        hard: kitPoints(E(7, 0.95), { open: 0.79, throat: 0.585, tip: 0.595, mouth: 0.94, mouthZ: 3.45, ri: 0.77, spike: 4.2, zA: -2.29, zB: -1.88, r: 0.95, spineA: 1.7, spineB: 3.2, spineY: 0.98, tailZ: -2.6, tailY: 0.88, side: 1.31, bottom: 1.167 }) };
    } };
  },

  // ---------------------------------------------------------------- Tarn Cyclone: a bell for the storm. A planet gear turns an open rotor of more than three metres, five cast arms carry its hoop. Five scoops of
  // 1.8 by 2 m close the bell; under each stands a field of turning vanes: once the scoop is open the wind of the rotor leaves there, forwards
  cyclone: () => {
    const skin = new Cell([[-2.6, 0.9, 0.9, 2], [-1.9, 1.1, 1.1, 2], [-1, 1.25, 1.25, 2], [0, 1.41, 1.41, 2], [1, 1.66, 1.66, 2], [1.6, 1.755, 1.755, 2], [2.1, 1.775, 1.775, 2], [2.6, 1.74, 1.74, 2]]);
    const scoop = (a: number, gain: number): Klappe => leaf('cyclone_blatt', a * D, polar(a, 1.7072, 1.335), 1.82, 1.955, gain, { bar: 0.03, struts: SIDES.map((q): [P3, P3] => [polar(a + q * 26, 1.172, 0.05), [q * 0.5723, -0.5338, -1.035]]) });
    const flaps: Klappe[] = [
      scoop(0, 0.72), scoop(72, 0.92), scoop(144, 0.50), scoop(-72, 0.42), scoop(-144, 0.38),
      ...SIDES.map(s => leaf(num('cyclone_lenk', s), s * HALF, polar(s * 90, 1.1989, -1.24), 1.10, 0.80, 0.66, { drive: 'lenk', bar: 0.019, struts: [[polar(s * 90, 0.995, -1.395), [0, -0.092, -0.33]]] })),
      ...SIDES.map(s => rudder('cyclone_ruder', s * 40 * D, polar(s * 40, 1.125, -1.84), 0.42, 0.46, 0.5)),
    ];
    const sign = (mark: Plate['mark'], a: number, z: number, w: number, sheets: [string, string]) => signOn(skin, mark, a, z, w, sheets);
    return { skin, flaps, core: 0.90, paint: { front: null, rear: null }, plates: [sign('name', 72, 1.80, 0.46, ['cyclone_reif2', 'cyclone_reif5']), sign('intake', 130, 1.86, 0.28, ['cyclone_reif3', 'cyclone_reif4']), sign('emblem', 21, 1.86, 0.30, ['cyclone_reif1', 'cyclone_reif1'])], build: b => {
      b.body('cyclone_kern'); b.body('cyclone_technik'); if (b.q >= 2) b.body('cyclone_innen'); guides(b, [[1.60, 25, 0.56, 1.655]], [0.17, 0.21], [-0.20, -0.36], ALLOY.titan);
      for (let i = 1; i <= 5; i++) { b.sheet(`cyclone_reif${i}`, 0.9); if (i !== 3) b.sheet(`cyclone_arm${i}`, 1.35); }
      b.body('cyclone_arm3'); // (the keel carries the runners, its cover is welded on)
      for (const [n, hold] of [['heck', 1.2], ['heckboden', 1], ['flanke1', 1.2], ['flanke2', 1.2]] as const) b.sheet(`cyclone_${n}`, hold);
      for (const s of SIDES) vent(b, s, M4.t(s * sin(146 * D) * 1.196, cos(146 * D) * 1.196, -1.53).multiply(M4.trs(0, 0, 0, 0, 0, -s * 56 * D)).multiply(M4.trs(0, 0, 0, 0, s * 0.185)), 0.22, 1.06);
      b.ring('hazard', [[2.246, -0.062], [2.250, 0.010], [2.326, 0.008], [2.330, -0.040]]); b.put('glow', torus(1.645, 0.012, 5, b.n), M4.t(0, 0, 2.10));
      b.probe(0.62, 2.16, 0.26); electrode(b, 1.56, 0.2, -0.93, 0.72, 5, 0.25); const lug = towLug(b, skin.r(0, -1.15), -1.18), fanZ = 1.93; jacks(b, 0.826, -2.50, 6);
      // seven blades swept back like sickles, each in a cuff on the hub
      const blades = (from: number) => {
        const p = new PartBuilder(), n = b.q >= 4 ? [14, 8] : b.q === 3 ? [9, 6] : b.q === 2 ? [6, 4] : [3, 2];
        for (let i = from; i < 7; i++) {
          const m = M4.trs(0, 0, 0, 0, 0, i / 7 * 2 * PI); p.add('steel', vane(0.44, 1.628, [0.44, 0.60], [0.42, 1.06], 0.32, 0.085, 0.036, n[0], n[1]), m);
          if (b.q >= 2) p.add('steel', cyl(0.090, 0.120, 0.15, b.q >= 3 ? 20 : 9), m.clone().multiply(M4.t(0, 0.525, 0)));
        }
        p.add('steel', lathe(prof([[0.30, -0.15, 1], [0.44, -0.15, 1], [0.475, -0.11], [0.475, 0.11], [0.45, 0.16, 1], [0.30, 0.16, 1]]), b.q >= 4 ? 56 : b.q >= 2 ? 28 : 12, 0));
        // a small wheel behind it feeds the core: it turns on a collar round the nose of the gear
        p.add('steel', lathe(prof([[0.46, -0.145, 1], [0.596, -0.145, 1], [0.604, -0.19], [0.604, -0.31], [0.590, -0.32, 1], [0.590, -0.160, 1], [0.46, -0.160, 1]]), b.q >= 4 ? 48 : b.q >= 2 ? 24 : 12, 0));
        p.add('steel', radial(() => (b.q >= 3 ? vane(0.600, 0.740, [0.10, 0.12], [0.50, 0.98], 0.02, 0.09, 0.014, 3, 3) : sheet(0.600, 0.740, [0.10, 0.12], [0.50, 0.98], 0.09)), b.q >= 2 ? 24 : 12), M4.t(0, 0, -0.25));
        const g = p.build().get('steel')!; g.userData.wheels = [[-0.19, 0.17, 0.475, 1.628], [-0.33, -0.17, 0.604, 0.740]] satisfies WheelSpan[]; return g;
      };
      return { fan: blades(0), fanLost: blades(1), fanZ, fanMat: 'steel', fanSpin: 0.36, openRotor: true,
        spinner: lathe(prof([[0.44, 2.08, 1], [0.45, 2.16], [0.40, 2.36], [0.28, 2.58], [0.15, 2.73], [0.07, 2.80, 1], [0.05, 2.834], [0, 2.840]]), b.q >= 3 ? 44 : 14, 0), binder: V(1.52, 0.2, -0.93), frontZ: 2.84, ...lug, throat: 0.8,
        hard: kitPoints(E(5.2, 1.25), { open: 1.12, throat: 0.8, tip: 0.442, mouth: 1.77, mouthZ: 2.28, ri: 1.64, spike: 2.84, zA: -1.46, zB: -0.66, r: 1.22, spineA: 1.48, spineB: 2.20, spineY: 1.79, tailZ: -1.9, tailY: 1.08, side: 1.845, bottom: 1.845 }) };
    } };
  },

  // ---------------------------------------------------------------- Lyss Halo-9: a needle in a coil. A ring wing on four struts and a wheel of taut spokes; inside it 24 packs of copper, from there the binder jumps.
  // It opens as a double blossom: four mirrored sails of 2.3 by 1.7 m, and between them four smaller ones a moment later
  halo: () => {
    const skin = new Cell([[-3.75, 1.6, 1.6, 2], [-0.95, 1.62, 1.62, 2], [-0.2, 1.675, 1.675, 2], [0.6, 1.7, 1.7, 2], [1.15, 1.69, 1.69, 2], [1.55, 1.63, 1.63, 2], [3.75, 1.6, 1.6, 2]]);
    const K = new Cell([[-3.75, 0.39, 0.39, 2], [-3, 0.455, 0.455, 2], [-1.6, 0.5, 0.5, 2], [0.4, 0.5, 0.5, 2], [2, 0.495, 0.495, 2], [3.1, 0.47, 0.47, 2], [3.75, 0.43, 0.43, 2]]);
    const sail = (a: number, gain: number): Klappe => leaf('halo_segel', a * D, polar(a, 1.6863, 0.62), 2.28, 1.72, gain, { bar: 0.021, struts: SIDES.map((q): [P3, P3] => [polar(a + q * 15, 1.545, 0.42), [q * 0.4017, -0.187, -1.06]]) });
    const inner_ = (a: number, gain: number): Klappe => leaf('halo_blatt', a * D, polar(a, 1.4932, -0.402), 1.96, 0.66, gain, { lag: 0.2, own: true, bar: 0.017, struts: [[polar(a, 1.405, -0.16), [0, -0.0422, -0.358]]] });
    const flaps: Klappe[] = [
      sail(0, 0.82), sail(90, 0.95), sail(180, 0.40), sail(-90, 0.46), inner_(45, 0.90), inner_(135, 0.82), inner_(-45, 0.80), inner_(-135, 0.80),
      ...SIDES.map(s => leaf(num('halo_lenk', s), s * HALF, polar(s * 90, K.r(HALF, -1.85) - 0.014, -1.85), 0.50, 0.78, 0.66, { drive: 'lenk', bar: 0.012, struts: [[polar(s * 90, 0.405, -1.98), [0, -0.05, -0.33]]] })),
      ...SIDES.map(s => rudder('halo_ruder', s * 36 * D, polar(s * 36, 0.415, -2.70), 0.40, 0.40, 0.5)),
    ];
    const sign = (mark: Plate['mark'], a: number, z: number, w: number, sheets: [string, string]) => signOn(K, mark, a, z, w, sheets);
    return { skin, flaps, core: 1.5, paint: { skin: K, front: null, rear: null }, plates: [sign('name', 74, 2.56, 0.40, ['halo_nase2', 'halo_nase4']), sign('intake', 108, 2.96, 0.17, ['halo_nase2', 'halo_nase4']), sign('emblem', 0, 3.14, 0.20, ['halo_nase1', 'halo_nase1'])], build: b => {
      const k = b.guest = new Bau(b.pb, K, b.L, b.seg, b.off); k.id = b.id;
      b.body('halo_kern'); b.body('halo_technik'); if (b.q >= 2) b.body('halo_innen'); guides(b, [[3.25, 18, 0.16, 0.363]], [0.06, 0.075], [-0.20, -0.44], ALLOY.titan);
      for (let i = 1; i <= 4; i++) { b.sheet(`halo_nase${i}`, 0.9); b.sheet(`halo_hals${i}`, 1.3); }
      for (const [n, hold] of [['taille1', 1.1], ['taille2', 1.1], ['heck', 1.25], ['heckboden', 1]] as const) b.sheet(`halo_${n}`, hold);
      b.body('halo_scheitel'); b.body('halo_sohle'); // (between the segments that can break off)
      for (const s of SIDES) { b.pb.brk(pm('ringA', s), () => b.body(num('halo_ringa', s))); b.pb.brk(pm('ringB', s), () => b.body(num('halo_ringb', s))); vent(b, s, M4.t(s * 0.532, 0, 0.94), 0.20, 1.06); }
      b.put('glow', torus(1.680, 0.011, 5, b.n), M4.t(0, 0, 0.649)); b.put('glow', torus(1.462, 0.010, 5, b.n), M4.t(0, 0, 1.27));
      k.probe(0.5, 3.3, 0.26); electrode(b, 1.94, 0, 0.95, 0.55, 4); const lug = towLug(k, K.r(0, -2.15), -2.2, 0.62), fanZ = 3.36; jacks(b, 0.372, -3.62, 5);
      return { fan: wheels(b, fanZ, [{ z: fanZ, n: 13, r0: 0.12, r1: 0.361, chord: [0.13, 0.17], tw: [0.50, 1.04] }, ...stages([[3.14, 20, 0.16, 0.363]], [0.07, 0.085])]), fanZ, fanMat: 'chrome', openRotor: true,
        spinner: lathe(prof([[0.11, 3.06, 1], [0.12, 3.2], [0.12, 3.42], [0.09, 3.62], [0.05, 3.8], [0.03, 3.9], [0.022, 4.4], [0, 4.95]]), b.q >= 3 ? 32 : 10, 0), binder: V(1.91, 0, 0.95), frontZ: 3.75, ...lug, throat: 0.345,
        hard: kitPoints(E(7.5, 0.5), { open: 0.515, throat: 0.345, tip: 0.6375, mouth: 0.46, mouthZ: 3.72, ri: 0.365, spike: 4.95, zA: -3.3, zB: -1.95, r: 0.46, spineA: 2.2, spineB: 3.4, spineY: 0.49, tailZ: -3.1, tailY: 0.44, side: 1.82, bottom: 1.79 }) };
    } };
  },

  // ---------------------------------------------------------------- Dorn Manta: a flat ray. Ram air runs through two tube coolers as wide as a table, a slim turbine between them. Three slats, 2.6 m wide, lie across its back, a fourth one in two halves steers as well, and they
  // rise one after another: when it brakes a wave runs from the shoulders to the stern
  manta: () => {
    const skin = new Cell([[-4.3, 1.34, 0.36, 5], [-3.7, 1.42, 0.435, 4], [-2.4, 1.49, 0.49, 3.1], [-0.4, 1.5, 0.51, 2.7], [1.2, 1.47, 0.505, 2.6], [2.6, 1.33, 0.455, 2.7], [3.6, 1.13, 0.39, 3], [4.3, 1, 0.335, 3.4]]);
    const top = (x: number, z: number) => { let lo = 0, hi = HALF; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (sin(m) * skin.r(m, z) < x) lo = m; else hi = m; } return cos(lo) * skin.r(lo, z); };
    const flaps: Klappe[] = [
      ...[1.6, 0.61, -0.38].map((z, i): Klappe => leaf(`manta_welle${i + 1}`, 0, [0, skin.r(0, z) - 0.014, z], 2.6, 1.04, [0.56, 0.66, 0.74][i], { lag: i * 0.1, bar: 0.021, struts: SIDES.map((q): [P3, P3] => [[q * 0.62, 0.325, z - 0.16], [q * 0.62, top(0.62, z - 0.62) - 0.1 - (skin.r(0, z) - 0.014), -0.62]]) })),
      leaf('manta_bauch', PI, [0, -(skin.r(PI, 0.48) - 0.014), 0.48], 2.64, 1.90, 0.44, { bar: 0.024, struts: SIDES.map((q): [P3, P3] => [[q * 0.62, -0.25, -0.20], [q * 0.62, -0.10, -0.90]]) }),
      ...SIDES.map(s => leaf(num('manta_lenk', s), s * 4.69 * D, [s * 0.6689, 0.4722, -1.37], 1.32, 1.04, 0.74, { drive: 'lenk', same: true, bar: 0.021, struts: [[[s * 0.62, 0.325, -1.53], [-s * 0.0416, -0.0881, -0.62]]] })), // (each half hangs in the frame of the skin, as Blender printed it)
      ...SIDES.map(s => rudder('manta_ruder', s * 0.2, [s * 1.26, 0.60, -4.02], 0.62, 0.40, 0.5)),
    ];
    return { skin, flaps, core: 0.1, paint: { front: null, rear: null }, plates: [signOn(skin, 'name', 53, 2.28, 0.44, ['manta_bug1', 'manta_bug2']), signOn(skin, 'emblem', 37, 3.62, 0.22, ['manta_bug1', 'manta_bug2']), signOn(skin, 'intake', 63, 3.64, 0.20, ['manta_bug1', 'manta_bug2'])], build: b => {
      b.body('manta_kern'); b.body('manta_technik'); b.body('manta_kinn'); b.body('manta_schuerze'); for (const s of SIDES) b.body(num('manta_lappen', s));
      for (const [n, hold] of [['bug1', 0.9], ['bug2', 0.9], ['grat', 1.1], ['kehle', 0.9], ['flanke1', 1.3], ['flanke2', 1.3], ['heck', 1.25], ['heckboden', 1]] as const) b.sheet(`manta_${n}`, hold);
      const ws = 1.215, hs = 0.186; b.put('glow', rbox(ws * 1.9, hs * 1.3, 0.02, 0.006), M4.t(0, 0, -3.668));
      for (const s of SIDES) {
        b.body(num('manta_finne', s)); b.pb.brk(pm('winglet', s), () => b.body(num('manta_schwinge', s)));
        vent(b, s, M4.t(s * 1.47, 0, -3.06), 0.20, 1.06);
        if (b.q >= 2) for (const q of [0.34, 0.80]) { const x = s * q, y = top(q, -3.60) + 0.035; b.put('dark', rbox(0.1, 0.085, 0.15, 0.012), M4.t(x, y, -3.58)); b.put('chrome', cyl(0.017, 0.017, 0.46, 8).rotateX(HALF), M4.t(x, y + 0.01, -3.85)); b.put('steel', rbox(0.07, 0.11, 0.05, 0.008), M4.t(x, y - 0.025, -4.08), ALLOY.titan); b.put('copper', cyl(0.03, 0.03, 0.12, b.q >= 3 ? 12 : 7).rotateX(HALF), M4.t(x, y + 0.01, -3.93), ALLOY.brass, [0.12, 0, 8]); } // rams of the slot nozzle, their brass sleeves slide
      }
      electrode(b, 1.73, 0, 1.3, 0.55, 4); const lug = towLug(b, 0.5, -3.05, 0.8), petals = new THREE.BufferGeometry(), sx = ws * 0.94 / 0.3, sy = hs * 1.25 / 0.3, fanZ = 3.52;
      return { fan: wheels(b, fanZ, [{ z: fanZ, n: 14, r0: 0.09, r1: 0.262, chord: [0.10, 0.13], tw: [0.50, 1.04] }, ...stages([[3.42, 18, 0.12, 0.262]], [0.05, 0.06])]), fanZ, openRotor: true,
        spinner: lathe(prof([[0.085, 3.40, 1], [0.09, 3.56], [0.07, 3.70], [0.035, 3.82], [0, 3.90]]), b.q >= 3 ? 28 : 10, 0), binder: V(1.7, 0, 1.3), frontZ: 4.3, ...lug, throat: 0,
        jet: { petals, flameOuter: flameGeo(0.3, 5.33, Math.max(12, Math.round(b.seg * 0.5))).scale(sx, sy, 1), flameCore: flameGeo(0.126, 2.75, 12).scale(sx, sy, 1), flameZ: -4.35, exhaustZ: -5.33 },
        hard: { nozzle: { z: -4.3, r0: hs + 0.06, r1: 0.45, open: 1.5 * hs + 0.09, tipZ: -4.687, slot: [ws, hs] }, mouth: { z: 4.3, r: 0.27, ri: 0.21, slot: [0.93, 0.215] }, spikeZ: 4.6, body: { zA: -3.5, zB: -2.7, r: 0.5, front: -2.7, slot: [1.5, 0.5] }, spine: { zA: 1.9, zB: 2.9, y: 0.5 }, tail: { z: -3.9, y: 0.43 }, sideMax: 2.06, bottomMax: 0.64 } };
    } };
  },

  // ---------------------------------------------------------------- Vesper K-6: a flat lens. It changes its line fastest and stands heat worst: a slim turbine between two long field coils, four blades
  // on its back that open like a fan, every one wider than the one before, golden foil against the heat on their inside. Its jet hangs in a ball joint
  vesper: () => {
    const skin = new Cell([[-3.72, 0.59, 0.59, 2], [-2.66, 0.74, 0.71, 2], [-1.92, 0.9, 0.79, 1.88], [-0.3, 1.01, 0.85, 1.8], [1.3, 1.035, 0.865, 1.8], [2.6, 0.95, 0.845, 1.88], [3.62, 0.8, 0.79, 2]]);
    /** place beside a hinge, in its frame (degrees, as Blender printed them) */ const by = (p: P3, a: number, y: number, z: number): P3 => [p[0] + sin(a * D) * y, p[1] + cos(a * D) * y, p[2] + z];
    const blatt = (i: number, a: number, p: P3, l: number, gain: number, lag: number): Klappe => leaf(`vesper_blatt${i}`, a * D, p, 0.67, l, gain, { bar: 0.021, lag, struts: [[by(p, a, -0.19, -1.44), [0, -0.092, -0.94]]] });
    const keel: P3 = [0, -0.8507, 1.42], flaps: Klappe[] = [
      blatt(1, -48.5, [-0.8104, 0.4647, 1.4198], 2.60, 0.30, 0.15), blatt(2, -17.92, [-0.2923, 0.7995, 1.42], 2.84, 0.46, 0.10), blatt(3, 17.92, [0.2923, 0.7995, 1.42], 3.08, 0.66, 0.05), blatt(4, 48.5, [0.8104, 0.4647, 1.4198], 3.30, 0.88, 0),
      leaf('vesper_bauch', PI, keel, 2.04, 3.31, 0.20, { bar: 0.026, struts: [[[-0.43, -0.65, -0.02], [0.43, -0.11, -0.94]], [[0.43, -0.65, -0.02], [-0.43, -0.11, -0.94]]] }),
      ...SIDES.map(s => { const p: P3 = [s * 0.7602, 0.3686, -1.9337]; return leaf(num('vesper_lenk', s), s * 55.88 * D, p, 0.88, 0.72, 0.62, { drive: 'lenk', bar: 0.018, struts: [[by(p, s * 55.88, -0.25, -0.10), [0, -0.096, -0.33]]] }); }),
      ...SIDES.map(s => rudder('vesper_ruder', s * 36 * D, polar(s * 36, 0.655, -2.98), 0.50, 0.54, 0.5)),
    ];
    const sign = (mark: Plate['mark'], a: number, z: number, w: number, sheets: [string, string]) => signOn(skin, mark, a, z, w, sheets);
    const top = skin.r(0, 3.26) + 0.002;
    return { skin, flaps, core: 0.66, paint: { front: null, rear: null }, plates: [sign('name', 71, 3.15, 0.34, ['vesper_nase1', 'vesper_nase1']), sign('intake', 112, 3.17, 0.22, ['vesper_nase2', 'vesper_nase2']), { mark: 'emblem', p: [0, top, 3.26], n: [0, 1, 0.055], up: [0, 0, 1], w: 0.30, on: ['vesper_nase1', 'vesper_nase1'] }], build: b => {
      b.body('vesper_kern'); b.body('vesper_technik'); if (b.q >= 2) b.body('vesper_innen'); guides(b, [[3.11, 24, 0.24, 0.668]], [0.09, 0.11], [-0.20, -0.44], ALLOY.titan);
      for (const [n, hold] of [['nase1', 0.9], ['nase2', 0.9], ['schulter1', 1], ['schulter2', 1], ['flanke1', 1.4], ['flanke2', 1.4], ['ruecken', 1.25], ['kiel', 1], ['mantel1', 1.05], ['mantel2', 1.05]] as const) b.sheet(`vesper_${n}`, hold);
      for (const s of SIDES) { b.pb.brk(pm('sickle', s), () => b.body(num('vesper_sichel', s))); vent(b, s, M4.trs(s * 0.728, 0, -3.06, 0, s * 0.12), 0.22, 1.06); }
      b.probe(0.42, 3.3, 0.28); electrode(b, 1.262, -0.02, 0.92, 0.6, 5, 0.21); electrode(b, 1.262, -0.02, -1.39, 0.6, 5, 0.25); const lug = towLug(b, 0.765, -2.22, 0.72), fanZ = 3.27; jacks(b, 0.602, -3.66, 6);
      return { fan: wheels(b, fanZ, [{ z: fanZ, n: 15, r0: 0.19, r1: 0.659, chord: [0.20, 0.25], tw: [0.50, 1.05] }, ...stages([[2.94, 26, 0.26, 0.666]], [0.095, 0.115])]), fanZ, fanMat: 'copper', fanSpin: 0.62, openRotor: true,
        spinner: lathe(prof([[0.18, 2.9, 1], [0.2, 3.08], [0.2, 3.34], [0.16, 3.6], [0.09, 3.8], [0.04, 3.92], [0, 3.99]]), b.q >= 3 ? 40 : 12, 0), binder: V(1.232, -0.02, 0.92), frontZ: 4.54, ...lug, throat: 0.485,
        hard: kitPoints(E(7.56, 0.81), { open: 0.66, throat: 0.485, tip: 0.643, mouth: 0.8, mouthZ: 3.74, ri: 0.665, spike: 3.99, zA: -2.58, zB: -1.86, r: 0.76, spineA: 1.66, spineB: 3.4, spineY: 0.86, tailZ: -2.9, tailY: 0.69, side: 1.377, bottom: 1.495 }) };
    } };
  },

  // ---------------------------------------------------------------- Silex V3: three-sided. Three linear motors pull the air into a slender turbine and reach two metres out in front of it.
  // Every flat face of the body is one sail of 1.5 by 3 m, finned copper on its inside: it brakes by the wind and by the currents the rails drive through it
  silex: () => {
    const skin = new DeltaCell([[-4.4, 0.545, 0.64, 0], [-3.75, 0.6, 0.7, 0.25], [-2.5, 0.735, 0.8, 0.85], [-1.46, 0.8, 0.86, 1], [0.2, 0.825, 0.9, 1], [1.6, 0.825, 0.9, 1], [2.42, 0.8, 0.862, 0.12]]);
    /** place over a face: along it, out of it, station */ const on = (a: number, x: number, y: number, z: number): P3 => [x * cos(a * D) + y * sin(a * D), -x * sin(a * D) + y * cos(a * D), z];
    const segel = (a: number, gain: number): Klappe => leaf('silex_segel', a * D, polar(a, 0.811, 1.585), 1.49, 2.985, gain, { bar: 0.026, struts: [[on(a, -0.505, 0.590, 0.115), [-0.505, -0.1, -1.05]], [on(a, 0.505, 0.590, 0.115), [0.505, -0.1, -1.05]]] });
    const flaps: Klappe[] = [
      segel(60, 0.66), segel(180, 0.25), segel(-60, 0.40),
      ...SIDES.map(s => leaf('silex_lenk', s * 60 * D, polar(s * 60, 0.785, -1.47), 1.17, 0.99, 0.62, { drive: 'lenk', bar: 0.02, struts: [[polar(s * 60, 0.62, -1.62), [0, -0.092, -0.44]]] })),
      ...SIDES.map(s => rudder('silex_ruder', s * 34 * D, polar(s * 34, 0.69, -3.56), 0.60, 0.66, 0.5)),
    ];
    const sign = (mark: Plate['mark'], a: number, z: number, w: number, sheets: [string, string]) => signOn(skin, mark, a, z, w, sheets);
    return { skin, flaps, core: 0.62, paint: { front: null, rear: null }, plates: [sign('name', 68, 2.17, 0.42, ['silex_bug1', 'silex_bug3']), sign('intake', 142, 2.19, 0.22, ['silex_bug2', 'silex_bug2']), sign('emblem', 33, 2.20, 0.20, ['silex_bug1', 'silex_bug3'])], build: b => {
      b.body('silex_kern'); b.body('silex_technik'); if (b.q >= 2) b.body('silex_innen'); guides(b, [[2.145, 24, 0.24, 0.718]], [0.09, 0.11], [-0.20, -0.44], ALLOY.titan);
      ['crest', 'spar+', 'spar-'].forEach((id, i) => b.pb.brk(id, () => b.body('silex_schiene', b.at([0, 120, -120][i] * D, 0, 0))));
      for (const [n, hold] of [['bug1', 0.9], ['bug2', 0.9], ['bug3', 0.9], ['grat1', 1.3], ['grat2', 1.3], ['grat3', 1.3], ['boden', 1], ['mantel1', 1.05], ['mantel2', 1.05], ['mantel3', 1.05]] as const) b.sheet(`silex_${n}`, hold);
      for (const s of SIDES) vent(b, s, M4.trs(s * 0.792, 0, -3.10, 0, s * 0.09), 0.22, 1.06);
      b.probe(2.22, 2.02, 0.30); electrode(b, 1.13, 0, 1.92, 0.55, 4, 0.16); const lug = towLug(b, 0.985, -2.14, 0.74), fanZ = 2.29; jacks(b, 0.632, -4.36, 6);
      return { fan: wheels(b, fanZ, [{ z: fanZ, n: 13, r0: 0.20, r1: 0.708, chord: [0.21, 0.27], tw: [0.50, 1.04] }, ...stages([[2.02, 26, 0.26, 0.716]], [0.095, 0.115])]), fanZ, fanMat: 'copper', fanSpin: 0.52, openRotor: true,
        spinner: lathe(prof([[0.19, 1.95, 1], [0.21, 2.12], [0.21, 2.34], [0.17, 2.58], [0.1, 2.84], [0.045, 3.02], [0, 3.119]]), b.q >= 3 ? 40 : 12, 0), binder: V(1.1, 0, 1.92), frontZ: 4.5, ...lug, throat: 0.59,
        hard: kitPoints(E(9, 0.815), { open: 0.78, throat: 0.59, tip: 0.765, mouth: 0.86, mouthZ: 2.46, ri: 0.7, spike: 3.119, zA: -2.54, zB: -1.54, r: 0.91, spineA: -3.42, spineB: -2.56, spineY: 0.84, tailZ: -3.0, tailY: 0.82, side: 1.49, bottom: 1.107 }) };
    } };
  },

  // ---------------------------------------------------------------- Bastion R-4: squared. One fan feeds four slim turbines that stand in a cast cross, five yokes hold them. Flat armour with pressed
  // pyramids, three gates of 1.6 by 3 m are its brakes
  bastion: () => {
    // (its corners are chamfered: with sharper ones the plan stood 20 cm off the armour there)
    const skin = new Cell([[-4.07, 1.0, 1.0, 3], [-3.4, 1.14, 1.14, 3.7], [-2.4, 1.2, 1.2, 4.2], [0, 1.23, 1.23, 4.3], [2.2, 1.23, 1.25, 4.3], [3.4, 1.21, 1.24, 4.2], [4.07, 1.17, 1.2, 4.1]]);
    /** place on a side: along it, out of it, station */ const on = (a: number, x: number, y: number, z: number): P3 => [x * cos(a * D) + y * sin(a * D), -x * sin(a * D) + y * cos(a * D), z];
    const gate = (i: number, a: number, gain: number): Klappe => leaf(`bastion_tor${i}`, a * D, polar(a, 1.186, 1.745), 1.68, 3.015, gain, { bar: 0.034, struts: [[on(a, -0.52, 0.845, -0.32), [-0.52, -0.19, -1.66]], [on(a, 0.52, 0.845, -0.32), [0.52, -0.19, -1.66]]] });
    const flaps: Klappe[] = [
      gate(1, 90, 0.72), gate(2, -90, 0.38), gate(3, 0, 0.62),
      ...SIDES.map(s => leaf(num('bastion_lenk', s), s * 90 * D, polar(s * 90, 1.173, -1.35), 1.9, 1.34, 0.56, { drive: 'lenk', bar: 0.026, struts: [[polar(s * 90, 0.90, -1.66), [0, -0.15, -0.64]]] })),
      ...SIDES.map(s => rudder('bastion_ruder', s * 38 * D, polar(s * 38, 1.10, -3.08), 0.43, 0.52, 0.5)),
    ];
    return { skin, flaps, core: 0.98, paint: { front: null, rear: null }, plates: [{ mark: 'name', p: [1.199, 0.36, 3.165], n: [1, 0, 0.018], up: [0, 1, 0], w: 0.56, on: ['bastion_wange1', 'bastion_wange2'] }, { mark: 'intake', p: [-0.36, -1.191, 3.393], n: [0, -1, 0.030], up: [1, 0, 0], w: 0.40, on: ['bastion_kinn', 'bastion_kinn'] }, { mark: 'emblem', p: [0, 1.191, 3.393], n: [0, 1, 0.026], up: [0, 0, 1], w: 0.34, on: ['bastion_stirn', 'bastion_stirn'] }], build: b => {
      b.body('bastion_kern'); b.body('bastion_technik'); if (b.q >= 2) b.body('bastion_innen'); guides(b, [[3.20, 28, 0.40, 0.965]], [0.12, 0.15], [-0.20, -0.44], ALLOY.iron);
      for (const [n, hold] of [['stirn', 1.1], ['kinn', 1.1], ['wange1', 1.1], ['wange2', 1.1], ['boden', 1.3], ['eck1', 1.4], ['eck2', 1.4], ['eck3', 1.4], ['eck4', 1.4], ['heck', 1.3], ['heckboden', 1.1]] as const) b.sheet(`bastion_${n}`, hold);
      for (const s of SIDES) {
        b.pb.brk(pm('apron', s), () => { // bars to grind along a wall, on rubber blocks over the lower corner
          const a = s * 135 * D; b.put('hull', rbox(0.46, 0.07, 1.62, 0.02), b.at(a, 1.545, 2.72)); if (b.q >= 2) b.put('steel', rbox(0.18, 0.03, 1.50, 0.01), b.at(a, 1.592, 2.72), ALLOY.polished);
          for (const z of [2.16, 3.28]) b.put('dark', rbox(0.20, 0.13, 0.20, 0.02), b.at(a, 1.475, z)); });
        vent(b, s, M4.trs(s * 1.035, 0, -3.30, 0, s * 0.10), 0.28, 1.06);
      }
      b.probe(0.3, 3.5); electrode(b, 1.62, 0, 2.71, 0.78, 5, 0.25); const lug = towLug(b, 1.215, -2.015, 1.1), fanZ = 3.36; jacks(b, 0.915, -3.86, 8);
      return { fan: wheels(b, fanZ, [{ z: fanZ, n: 18, r0: 0.30, r1: 0.955, chord: [0.28, 0.34], tw: [0.48, 1.02] }, ...stages([[3.045, 30, 0.40, 0.958]], [0.12, 0.15])]), fanZ, fanMat: 'chrome', fanSpin: 0.52, openRotor: true,
        spinner: lathe(prof([[0.29, 2.92, 1], [0.31, 3.10], [0.31, 3.46], [0.27, 3.60, 1], [0.20, 3.64, 1], [0.12, 3.76], [0, 3.84]]), b.q >= 3 ? 40 : 12, 0), binder: V(1.58, 0, 2.71), frontZ: 4.02, ...lug, throat: 0.79,
        hard: kitPoints(E(8.14, 1.21), { open: 1.1, throat: 0.79, tip: 0.692, mouth: 1.24, mouthZ: 4.02, ri: 0.96, spike: 3.84, zA: -2.56, zB: -1.32, r: 1.30, spineA: 1.85, spineB: 3.55, spineY: 1.25, tailZ: -3.0, tailY: 1.04, side: 1.55, bottom: 1.689 }) };
    } };
  },

  // ---------------------------------------------------------------- Khepra S6: jointed. Six ring casings on bellows of bronze, each blows bleed air into a collector on either flank.
  // Two hoods span the back. Under each a folded cooler of brass follows it into the wind: braking is when the engine gets rid of its heat
  khepra: () => {
    const skin = new Cell([[-2.81, 0.88, 0.86, 2], [-2.0, 1.1, 1.08, 2], [-1, 1.24, 1.22, 2.1], [0.2, 1.25, 1.25, 2.1], [1.4, 1.18, 1.17, 2.1], [2.2, 1.06, 1.05, 2.2], [2.81, 0.98, 0.97, 2.2]]);
    const flaps: Klappe[] = [
      ...SIDES.map(s => leaf(num('khepra_haube', s), s * 49 * D, polar(s * 49, 1.156, 1.474), 1.66, 2.45, s > 0 ? 0.88 : 0.50, { bar: 0.026, struts: [[polar(s * 49 - 33, 0.886, 0.234), [-0.645, -0.17, -1.06]], [polar(s * 49 + 33, 0.886, 0.234), [0.645, -0.17, -1.06]]] })),
      ...SIDES.map(s => leaf(num('khepra_kuehler', s), s * 49 * D, polar(s * 49, 1.017, 1.318), 0.94, 2.16, s > 0 ? 0.46 : 0.26, { lag: 0.2, bar: 0.02, struts: [[polar(s * 49, 0.866, 0.71), [0, -0.116, -0.42]]] })),
      ...SIDES.map(s => leaf(num('khepra_lenk', s), s * 90 * D, polar(s * 90, 1.214, -1.022), 1.14, 0.80, 0.72, { drive: 'lenk', bar: 0.018, struts: [[polar(s * 90, 0.95, -1.15), [0, -0.08, -0.4]]] })),
      ...SIDES.map(s => rudder('khepra_ruder', s * 38 * D, polar(s * 38, 0.91, -1.96), 0.34, 0.42, 0.5)),
    ];
    const on = (mark: Plate['mark'], a: number, z: number, w: number, r: number, lean: number, sheets: [string, string]): Plate => ({ mark, p: polar(a, r, z), n: [sin(a * D), cos(a * D), lean], up: [-cos(a * D), sin(a * D), 0], w, bend: r, on: sheets });
    return { skin, flaps, core: 0.82, paint: { front: null, rear: null }, plates: [on('name', 61, 2.05, 0.40, 1.089, 0.162, ['khepra_schild', 'khepra_schild']), on('intake', 118, 2.30, 0.26, 1.052, 0.139, ['khepra_kinn', 'khepra_kinn']), { mark: 'emblem', p: [0, 1.101, 2.02], n: [0, 1, 0.165], up: [0, 0, 1], w: 0.26, on: ['khepra_schild', 'khepra_schild'] }], build: b => {
      b.body('khepra_kern'); b.body('khepra_technik'); if (b.q >= 2) b.body('khepra_innen'); guides(b, [[2.215, 26, 0.34, 0.862]], [0.10, 0.12], [-0.20, -0.44], ALLOY.titan);
      for (const [n, hold] of [['schild', 0.9], ['kinn', 0.9], ['grat', 1.3], ['flanke1', 1.1], ['flanke2', 1.1], ['bauch1', 1], ['bauch2', 1], ['bauch3', 1], ['heck', 1.25], ['heckboden', 1]] as const) b.sheet(`khepra_${n}`, hold);
      for (const s of SIDES) { b.cover(num('khepra_voll_mantel', s), 0.9); b.pb.brk(pm('guard', s), () => b.body('khepra_buegel', b.at(s * 129 * D, 0, 0))); vent(b, s, M4.trs(s * 0.908, 0, -2.29, 0, s * 0.10), 0.24, 1.06); }
      b.probe(0.3, 2.3); electrode(b, 1.56, -0.30, 0.95, 0.7, 5, 0.36); const lug = towLug(b, 1.192, -1.40, 0.9), fanZ = 2.42; jacks(b, 0.838, -2.72, 6);
      return { fan: wheels(b, fanZ, [{ z: fanZ, n: 16, r0: 0.27, r1: 0.852, chord: [0.25, 0.31], tw: [0.50, 1.04] }, ...stages([[2.055, 28, 0.34, 0.862]], [0.11, 0.13])]), fanZ, fanMat: 'copper', fanSpin: 0.49, openRotor: true,
        spinner: lathe(prof([[0.26, 1.95, 1], [0.28, 2.16], [0.28, 2.50], [0.24, 2.64, 1], [0.18, 2.68, 1], [0.11, 2.82], [0, 2.91]]), b.q >= 3 ? 40 : 12, 0), binder: V(1.52, -0.30, 0.95), frontZ: 3.04, ...lug, throat: 0.74,
        hard: kitPoints(E(5.62, 1.246), { open: 1.02, throat: 0.74, tip: 0.48, mouth: 1.0, mouthZ: 2.7, ri: 0.86, spike: 2.91, zA: -1.92, zB: -1.02, r: 1.17, spineA: 1.5, spineB: 2.4, spineY: 1.14, tailZ: -1.85, tailY: 1.1, side: 1.56, bottom: 1.55 }) };
    } };
  },

  // ---------------------------------------------------------------- VORTEX-09: wound. Three ducts turn round an axial compressor, rails and sheets follow one drift (12.5 degrees per metre,
  // the same way on both engines: `same`). Six sickles stand round it like the steps of a spiral stair and open one after another
  vortex: () => {
    const skin = new Cell([[-3.1, 0.84, 0.84, 2], [-2.3, 1.02, 1.02, 2], [-1.2, 1.17, 1.17, 2], [0, 1.28, 1.28, 2], [1.2, 1.35, 1.35, 2], [2.3, 1.35, 1.35, 2], [2.9, 1.3, 1.3, 2], [3.1, 1.26, 1.26, 2]]);
    const drift = (z: number) => 12.5 * (1.92 - z), turn = (a: number) => ((a + 540) % 360) - 180;
    const step = (i: number, p: P3, gain: number, q: [number, number], eyes: [P3, P3]): Klappe => {
      const a = 240 + 60 * i, z = i < 4 ? 0.86 : -0.02; // (the ring its rams stand on)
      return leaf(`vortex_sichel${i + 1}`, turn(a + drift(p[2])) * D, p, 1.17, 2.2, gain, { same: true, lag: Math.round(i) * 0.05, bar: 0.022, struts: [[polar(a + q[0] + drift(z), 0.92, z), eyes[0]], [polar(a + q[1] + drift(z), 0.92, z), eyes[1]]] });
    };
    const flaps: Klappe[] = [
      step(0, [-1.145, -0.661, 1.92], 0.62, [-12, 12], [[-0.027, -0.076, -0.856], [0.482, -0.172, -0.856]]), step(1, [-1.121, 0.714, 1.72], 0.90, [-12, 12], [[-0.027, -0.091, -0.856], [0.479, -0.187, -0.856]]),
      step(2, [0.116, 1.326, 1.52], 0.96, [4, 20], [[0.313, -0.144, -0.855], [0.628, -0.276, -0.855]]), step(3, [1.228, 0.509, 1.32], 0.76, [-12, 12], [[-0.027, -0.113, -0.855], [0.47, -0.208, -0.855]]),
      step(4, [1.014, -0.851, 1.12], 0.66, [-12, 12], [[-0.026, -0.12, -0.854], [0.466, -0.213, -0.854]]), step(5, [-0.285, -1.284, 0.92], 0.46, [-12, 12], [[-0.026, -0.125, -0.854], [0.46, -0.217, -0.854]]),
      ...([['vortex_lenk1', 97.25], ['vortex_lenk2', -82.75]] as const).map(([name, a]) => leaf(name, a * D, polar(a, 1.1545, -1.06), 0.98, 0.64, 0.72, { same: true, drive: 'lenk', bar: 0.017, struts: [[polar(a + 2, 0.97, -1.25), [0.077, -0.112, -0.329]]] })),
      ...SIDES.map(s => rudder('vortex_ruder', s * 44 * D, polar(s * 44, 0.87, -1.86), 0.36, 0.44, 0.5)),
    ];
    const on = (mark: Plate['mark'], a: number, z: number, w: number, r: number, lean: number, sheets: [string, string]): Plate => ({ mark, p: polar(a, r, z), n: [sin(a * D), cos(a * D), lean], up: [-cos(a * D), sin(a * D), 0], w, bend: r, on: sheets });
    return { skin, flaps, core: 0.84, framed: true, paint: { front: null, rear: null }, plates: [on('name', 60, 2.06, 0.42, 1.339, 0.05, ['vortex_bug2', 'vortex_bug1']), on('intake', 118, 2.38, 0.26, 1.321, 0.058, ['vortex_bug3', 'vortex_bug1']), { mark: 'emblem', p: [0, 1.332, 2.20], n: [0, 1, 0.055], up: [0, 0, 1], w: 0.28, on: ['vortex_bug2', 'vortex_bug2'] }], build: b => {
      b.body('vortex_kern'); b.body('vortex_technik'); if (b.q >= 2) b.body('vortex_innen'); guides(b, [[2.46, 32, 0.42, 1.098]], [0.12, 0.14], [-0.20, -0.44], ALLOY.titan);
      for (const [n, hold] of [['bug1', 0.9], ['bug2', 0.9], ['bug3', 0.9], ['band1', 1.35], ['band2', 1.35], ['heck1', 1.05], ['heck2', 1.05], ['heck3', 1.05]] as const) b.sheet(`vortex_${n}`, hold);
      for (const s of SIDES) {
        b.cover(num('vortex_voll_mantel', s), 0.9); vent(b, s, M4.trs(s * 0.885, 0, -2.27, 0, s * 0.17), 0.24, 1.06);
        b.pb.brk(pm('feed', s), () => { // pressure lines over the stern, open to every knock
          if (!b.q) { b.put('copper', rbox(0.24, 0.10, 1.05, 0.02), b.at(s * 19.5 * D, 1.13, -1.76)); return; }
          for (const [a, key] of [[15.5, 'copper'], [23.5, 'steel']] as const) b.pipe(key, [[s * a * D, 1.06, -1.20], [s * a * D, 1.215, -1.33], [s * a * D, 1.16, -1.75], [s * a * D, 1.06, -2.20], [s * a * D, 0.80, -2.42]], 0.054, { clips: 0, bend: 0.14 });
          for (const [z, r] of [[-1.44, 1.19], [-1.80, 1.14], [-2.12, 1.07]]) b.put('steel', rbox(0.30, 0.075, 0.05, 0.012), b.at(s * 19.5 * D, r, z), ALLOY.graphite);
        });
      }
      b.probe(0.3, 2.62); electrode(b, 1.56, -0.26, 2.20, 0.6); const lug = towLug(b, skin.r(0, -1.95), -1.98), fanZ = 2.72; jacks(b, 0.775, -2.86, 7);
      return { fan: wheels(b, fanZ, [{ z: fanZ, n: 28, r0: 0.35, r1: 1.098, chord: [0.28, 0.32], tw: [0.52, 1.08] }, ...stages([[2.24, 34, 0.44, 1.098]], [0.14, 0.17])]), fanZ, fanMat: 'steel', fanSpin: 0.81, openRotor: true,
        spinner: lathe(prof([[0.34, 2.04, 1], [0.37, 2.50], [0.37, 2.78], [0.33, 2.93, 1], [0.22, 3.04], [0.1, 3.09], [0, 3.1]]), b.q >= 3 ? 48 : 14, 0), binder: V(1.52, -0.26, 2.20), frontZ: 3.1, ...lug, throat: 0.75,
        hard: kitPoints(E(6.2, 1.36), { open: 1.0, throat: 0.75, tip: 0.53, mouth: 1.28, mouthZ: 3.05, ri: 1.09, spike: 3.1, zA: -1.62, zB: -0.78, r: 1.16, spineA: 1.95, spineB: 2.70, spineY: 1.35, tailZ: -2.0, tailY: 1.07, side: 1.5, bottom: 1.46 }) };
    } };
  },
};
