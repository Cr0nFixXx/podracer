// The remade engine cells (plan steps 3Q and 3MA to 3MG). Every racer has a body, a core and a way to open of its own:
//   Aurora blossom · Gabbro jaws · Sextant back plates · Quartett umbrella leaves · Stiletto arrows · Tyr wing cases · Boreas shutters.
// What the racers share is the workshop (`Bau`), never a finished set of parts. Material-free, runs in the node audit.
// Workshop and shared machinery: podCellShop.ts. The other eleven racers: podCells2.ts.
import * as THREE from 'three';
import { ALLOY, Cell, ductOn, flapHinge, lipOn, mixN, pipeOn, pipePath, ringOn, soft, wing, type Feat, type Field, type Klappe } from './forge';
import { M4, cyl, lathe, prof, radial, rbox, torus, type MatKey, type PartBuilder } from './podKit';
import { roundNozzle } from './podEngineKit';
import { Bau, D, GAP, HALF, PI, SIDES, TAU, V, fanOf, four, kitPoints, towLug, electrode, keel, casing, inner, rails, bulkhead, coreBurner, coreBlock, coreDrum, coreCoils, coreVessel, coreHive, coreRadiator, coreBays, coreTubes, coreSpring, coreSwirl, coreStages, horn, type CellPlan } from './podCellShop';
import { LATE } from './podCells2';
import type { EngineSpec } from './podParts';

const { sin, cos, abs, max, min, sqrt } = Math;

const PLANS: Record<string, (e: EngineSpec) => CellPlan> = {
  ...LATE,
  // ---------------------------------------------------------------- Aurora XR-7: a sailplane of an engine, four petals 2.5 m long open like a blossom
  aurora: () => {
    const C = new Cell([[-4.5, 0.86, 0.86, 2], [-3.6, 0.97, 0.97, 2], [-2.5, 1.06, 1.06, 2], [-1.2, 1.115, 1.115, 2.05], [0.2, 1.135, 1.145, 2.15], [1.45, 1.13, 1.16, 2.3], [2.8, 1.09, 1.16, 2.5], [3.8, 1.02, 1.11, 2.65], [4.5, 0.96, 1.05, 2.7]]);
    const A = 45 * D, B = 136 * D, h = 29 * D, z0 = -1.12, z1 = 1.4, front = (a: number) => 4.3 + 0.2 * cos(a), seam = (at: number) => (p: number) => z0 + 0.26 * Math.pow(abs(p - at) / h, 2.4);
    const flaps = four(A, B, (at, inn): Klappe => ({ at, half: h, z0: seam(at), z1, dir: -1, gain: inn ? 0.62 : 0.92, th: 0.034, inside: 'waffel', paint: [1, 3], rams: [-0.2, 0.2], foot: 0.34, lug: 1.02, band: 0.09, feat: [{ k: 'groove', x0: 0.09, x1: 0.91, y0: 0.07, y1: 0.95, d: 0.004, w: 0.008 }, { k: 'louver', x0: 0.34, x1: 0.66, y0: 0.45, y1: 0.68, d: 0.016, n: 5 }] }));
    return { skin: C, flaps, core: 0.8, build: b => {
      const strips: [number, number][] = [[0, A - h], [90.5 * D, (B - A) / 2 - h], [PI, PI - B - h], [-90.5 * D, (B - A) / 2 - h]], j = GAP / 1.12;
      b.put('chrome', lipOn(C, front, 0.21, 0.1, b.n, b.q >= 3 ? 16 : b.q ? 8 : 4), undefined, ALLOY.polished); b.put('steel', ductOn(C, front, 0.21, 0.1, 0.94, 3.58, b.n, b.q >= 3 ? 10 : 4), undefined, ALLOY.anodised); b.ring('dark', [[z1 - 0.03, -0.034], [2.8, -0.034], [4.1, -0.034]]);
      if (b.q >= 3) for (const t of [0.34, 0.66]) b.put('dark', ductOn(C, front, 0.21, 0.1, 0.94, 3.58, b.n, 1, t, t + 0.06, 0.007));
      // nose cowl: four quarters in two rows, a conduit channel on each flank, the second row split on a slant
      for (const [i, at] of [45 * D, 135 * D, 225 * D, 315 * D].entries()) { const hw = 37.4 * D, cut = (p: number) => 2.86 + 0.14 * cos(p * 2 + 0.5), low = i === 1 || i === 2; b.panel({ at, half: hw, z0: z1 + GAP, z1: p => cut(p) - GAP }, { mode: 1, feat: low ? undefined : [{ k: 'groove', x0: 0.36, x1: 0.68, y0: 0.24, y1: 0.7, d: 0.004, w: 0.007 }] }); b.panel({ at, half: hw, z0: p => cut(p) + GAP, z1: p => front(p) - 0.25 }, { mode: low ? 3 : 1, feat: low ? [{ k: 'louver', x0: 0.3, x1: 0.62, y0: 0.2, y1: 0.55, d: 0.014, n: 6 }] : undefined }); }
      b.ring('steel', [[4.03, -0.03], [4.035, 0.008], [4.075, 0.008], [4.08, -0.03]]);
      for (const a of [HALF, -HALF]) { for (const [d, k, q] of [[-0.07, 'copper', 0.017], [-0.02, 'chrome', 0.014], [0.03, 'rubber', 0.017], [0.076, 'copper', 0.013]] as [number, MatKey, number][]) b.pipe(k, [[a + d, C.r(a, 1.5) - 0.004, 1.44], [a + d, C.r(a, 2.8) - 0.004, 2.8], [a + d, C.r(a, 3.95) - 0.006, 3.95]], q, { clips: 0, ends: false }); if (b.q >= 2) for (let i = 0; i < 7; i++) { const z = 1.62 + i * 0.37; b.put('steel', rbox(0.25, 0.022, 0.034, 0.005), b.at(a, C.r(a, z) + 0.014, z)); } }
      for (const a of [0, PI]) { b.put('steel', rbox(0.15, 0.05, 2.3, 0.014), b.at(a, C.r(a, 2.7) + 0.004, 2.68)); b.put('glow', rbox(0.026, 0.018, 1.7, 0.005), b.at(a, C.r(a, 2.7) + 0.03, 2.68)); }
      // flap zone
      coreBurner(b, 0.74, z0 - 0.12, z1 + 0.02, 10); bulkhead(b, z1 + 0.005, 0.6, -1); bulkhead(b, z0 - 0.05, 0.74, 1);
      for (const [i, [at, w]] of strips.entries()) b.panel({ at, half: w - j, z0: z0 + GAP, z1: z1 - GAP }, { mode: i === 0 ? 3 : 1, screws: 0.16 }); rails(b, strips.map(s => s[0]), min(...strips.map(s => s[1])) * 0.8, z0, z1, 0.07);
      // rear barrel: its edge follows the petals, then bare titanium
      const back = -2.5; for (const f of flaps) b.panel({ at: f.at, half: h, z0: back, z1: p => seam(f.at)(p) - GAP * 1.6 }, { mode: 1 }); for (const [i, [at, w]] of strips.entries()) b.panel({ at, half: w - j, z0: back, z1: z0 - GAP }, { mode: i % 2 ? 1 : 3 }); b.ring('dark', [[back - 0.02, -0.034], [z0, -0.034]]);
      casing(b, -4.42, back - 0.01, z => C.r(0, z) - 0.05, [0.12, 0.5, 0.9], 14); b.ring('steel', [[back - 0.045, -0.06], [back - 0.04, 0.004], [back - 0.008, 0.004], [back - 0.003, -0.06]]);
      for (const s of SIDES) b.pb.brk(s < 0 ? 'vent-' : 'vent+', () => { const f: Field = { at: s * 90 * D, half: 0.3, z0: -2.3, z1: -1.32 }; b.panel(f, { mode: 3, lift: 0.032, th: 0.05, feat: [{ k: 'louver', x0: 0.16, x1: 0.84, y0: 0.14, y1: 0.62, d: 0.02, n: 7 }, { k: 'sink', x0: 0.36, x1: 0.64, y0: 0.74, y1: 0.88, d: 0.008 }] }); if (b.q >= 3) b.put('chrome', cyl(0.018, 0.018, 0.2, 8).rotateZ(HALF), b.at(f.at, C.r(f.at, -1.5) + 0.04, -1.5)); });
      keel(b, -1.27, -2.5, 2.4, 0.075, 0.085, [-1.7, 1.75]); for (const s of SIDES) { b.hatch(s * 0.62, 2.12, 0.42, 0.5); b.hatch(s * 2.3, 2.2, 0.36, 0.44, 3); b.grip(s * 0.34, 3.2); b.grip(s * 0.34, -1.5); b.hatch(s * 0.9, -1.9, 0.34, 0.4); } b.probe(0.24, 3.9); electrode(b, 1.34, 0.2, 0.12, 0.8);
      const lug = towLug(b, C.r(0, -1.75), -1.75), hub = 0.24;
      return { fan: fanOf(b, 22, 0.2, 0.93, [0.3, 0.36], [0.5, 1.12], 0.1), spinner: lathe(prof([[hub, 3.52, 1], [hub, 3.74], [0.226, 3.98], [0.176, 4.28], [0.098, 4.55], [0.034, 4.69], [0, 4.72]]), b.q >= 3 ? 40 : 12, 0), fanZ: 3.72, fanMat: 'steel', binder: V(1.3, 0.2, 0.12), frontZ: 4.5, ...lug, throat: (inner(b, 0.94, 3.56, 31), 0.83),
        hard: kitPoints({ L: 9, R: 1.15 } as EngineSpec, { throat: 0.83, tip: 0.765, mouth: 1.05, mouthZ: 4.42, ri: 0.92, spike: 4.72, zA: -2.45, zB: z0 - 0.08, r: 1.075, spineA: -0.95, spineB: 1.3, spineY: 1.15, tailZ: -2.2, tailY: 1.07, side: 1.265, bottom: 1.388 }) };
    } };
  },
  // ---------------------------------------------------------------- Gabbro TB-4: a tunnel borer. A spoked cutter head with rolling discs in front, four jaws hinged at the back open forwards like excavator buckets
  brute: () => {
    const C = new Cell([[-4, 1.1, 1.1, 2.2], [-3.2, 1.26, 1.26, 2.6], [-2.1, 1.42, 1.4, 3.1], [-0.6, 1.49, 1.47, 3.5], [1, 1.5, 1.49, 3.6], [2.3, 1.46, 1.46, 3.4], [3.2, 1.45, 1.45, 3.1], [4, 1.42, 1.42, 2.9]]);
    const h = 33 * D, z0 = -1.35, z1 = 1.62, A = 45 * D, B = 135 * D, tooth = (at: number) => (p: number) => { const u = (p - at) / h * 2.5 + 0.5, t = abs(u - Math.floor(u) - 0.5) * 2; return z1 - 0.05 - 0.2 * soft(0.15, 0.85, t); };
    const flaps = four(A, B, (at, inn): Klappe => ({ at, half: h, z0, z1: tooth(at), dir: 1, gain: inn ? 0.36 : 0.66, th: 0.075, inside: 'waffel', paint: [1, 3], rams: [-0.34, 0.34], foot: 0.5, lug: 1.25, bar: 0.05, band: 0.12, feat: [{ k: 'raise', x0: 0.06, x1: 0.94, y0: 0.06, y1: 0.34, d: 0.014 }, { k: 'raise', x0: 0.06, x1: 0.94, y0: 0.39, y1: 0.82, d: 0.014 }, { k: 'sink', x0: 0.2, x1: 0.34, y0: 0.5, y1: 0.62, d: 0.012 }, { k: 'sink', x0: 0.66, x1: 0.8, y0: 0.5, y1: 0.62, d: 0.012 }] }));
    return { skin: C, flaps, core: 1.06, build: b => {
      const ridge = [0, HALF, PI, -HALF], w = 45 * D - h - GAP / 1.5;
      b.put('steel', ductOn(C, () => 3.4, 0.2, 0.2, 1.2, 2.55, b.n, b.q >= 3 ? 10 : 3), undefined, ALLOY.iron); b.ring('dark', [[z1 - 0.02, -0.08], [3.3, -0.08]]);
      // cheek ring behind the jaws of the nose
      for (let i = 0; i < 4; i++) { const at = A + i * HALF; b.panel({ at, half: 43.6 * D, z0: at0(flaps, at), z1: 2.42 }, { mode: 1, th: 0.05, screws: 0.2, feat: [{ k: 'raise', x0: 0.05, x1: 0.95, y0: 0.42, y1: 0.92, d: 0.012 }] }); }
      // nose cowl in four castings, a lit seam behind the shield ring
      for (let i = 0; i < 4; i++) b.panel({ at: A + i * HALF, half: 44.2 * D, z0: 2.44, z1: 3.3 }, { mode: i % 2 ? 1 : 3, th: 0.06, screws: 0.2, feat: [{ k: 'raise', x0: 0.07, x1: 0.93, y0: 0.12, y1: 0.6, d: 0.013 }, { k: 'groove', x0: 0.07, x1: 0.93, y0: 0.74, y1: 0.88, d: 0.006, w: 0.012 }] });
      b.block(0, PI, 3.24, 4); b.put('glow', torus(1.4, 0.022, 5, b.q >= 3 ? 64 : 20), M4.t(0, 0, 3.335)); b.round('steel', [[1.2, 3.34], [1.42, 3.34, 1], [1.465, 3.4], [1.465, 3.62], [1.43, 3.71, 1], [1.27, 3.71, 1], [1.2, 3.64], [1.2, 3.34]], ALLOY.iron);
      const teeth = b.q >= 4 ? 24 : b.q === 2 ? 18 : 12; for (let i = 0; i < teeth; i++) b.put('steel', rbox(0.15, 0.13, 0.17, 0.02), b.at((i + 0.5) / teeth * TAU, 1.37, 3.715).multiply(M4.trs(0, 0, 0, 0.42)), ALLOY.burnt); // scrapers on the rim
      // cutter head: six spokes, each with rolling discs whose edges stand proud, a bolted hub with three discs of its own
      const disc = (m: THREE.Matrix4, r: number) => {
        b.put('steel', lathe(prof(b.q >= 4 ? [[r * 0.42, -0.05], [r * 0.74, -0.045, 1], [r * 0.8, -0.026], [r, 0], [r * 0.8, 0.026], [r * 0.74, 0.045, 1], [r * 0.42, 0.05]] : [[r * 0.42, -0.05], [r * 0.78, -0.04], [r, 0, 1], [r * 0.78, 0.04], [r * 0.42, 0.05]]), b.q >= 4 ? 34 : b.q === 3 ? 14 : 9, 0).rotateX(-HALF), m, ALLOY.polished);
        b.put('dark', cyl(r * 0.44, r * 0.44, 0.17, 10), m); if (b.q >= 4) for (const d of SIDES) b.put('chrome', cyl(r * 0.24, r * 0.24, 0.03, 6), m.clone().multiply(M4.t(0, d * 0.095, 0)));
      };
      b.pb.brk('petals', () => { for (let i = 0; i < 6; i++) {
        const a = i / 6 * TAU + PI / 6, arm = b.at(a, 0.8, 3.63).multiply(M4.trs(0, 0, 0, 0.13));
        b.put('hull', rbox(0.25, 0.94, 0.2, 0.03), arm, 0, [0, 0, i % 2 ? 1 : 3]); if (b.q >= 2) for (const d of SIDES) b.put('steel', rbox(0.03, 0.9, 0.27, 0.008), arm.clone().multiply(M4.t(d * 0.135, 0, 0.01)), ALLOY.iron);
        for (const [k, y] of [-0.27, 0.03, 0.32].entries()) if (b.q >= 2 || k !== 1) disc(arm.clone().multiply(M4.t(k === 1 ? 0.03 : -0.03, y, 0.125)), 0.118);
        if (b.q >= 4) for (const y of [-0.42, -0.12, 0.175, 0.43]) for (const d of SIDES) b.put('chrome', cyl(0.018, 0.02, 0.022, 6).rotateX(HALF), arm.clone().multiply(M4.t(d * 0.085, y, 0.106)));
      }
      b.round('steel', [[0.24, 3.36], [0.4, 3.4, 1], [0.42, 3.46], [0.42, 3.7], [0.37, 3.79, 1], [0.2, 3.84, 1], [0, 3.84]], ALLOY.iron, b.q >= 3 ? 40 : 14); b.bolts(0.31, 12, 0.02, 3.815);
      for (let i = 0; i < 3; i++) disc(b.at(i / 3 * TAU, 0.13, 3.845), 0.075); });
      coreBlock(b, 0.98, z0 - 0.1, z1 + 0.05); bulkhead(b, z1 + 0.02, 0.9, -1, 12); bulkhead(b, z0 - 0.04, 0.98, 1, 12);
      // ridges between the jaws: riveted beams; the cooler sits on the upper one
      for (const a of ridge) { b.panel({ at: a, half: w, z0: z0 + GAP, z1: z1 - 0.02 }, { mode: 3, th: 0.06, screws: 0.15 }); if (b.q) for (const s of SIDES) b.put('steel', rbox(0.05, 0.2, z1 - z0, 0.01), b.at(a + s * w * 0.9, C.r(a, 0.1) - 0.13, (z0 + z1) / 2), ALLOY.iron); }
      b.pb.brk('slats', () => { const n = b.q >= 4 ? 26 : b.q === 3 ? 19 : b.q ? 11 : 5; b.put('dark', rbox(0.46, 0.09, 1.9, 0.02), M4.t(0, C.r(0, -2.2) + 0.03, -2.55)); for (let i = 0; i < n; i++) b.put('steel', rbox(0.5, 0.2, 0.024, 0.006), M4.trs(0, C.r(0, -2.55) + 0.13, -3.42 + i / (n - 1) * 1.74, 0.34), i % 5 ? ALLOY.burnt : 0); for (const s of SIDES) b.pipe('copper', [[s * 0.17, C.r(0, -3) + 0.12, -3.45], [s * 0.17, C.r(0, -2.5) + 0.2, -2.6], [s * 0.17, C.r(0, -1.7) + 0.12, -1.66]], 0.034, { clips: 0 }); });
      // rear: four corner castings and four flat plates with weld beads, short exhaust barrel
      const back = -2.75; for (let i = 0; i < 4; i++) { const at = A + i * HALF; b.panel({ at, half: 27 * D, z0: back, z1: z0 - GAP * 1.5 }, { mode: 1, th: 0.05, screws: 0.21, feat: [{ k: 'raise', x0: 0.08, x1: 0.92, y0: 0.1, y1: 0.9, d: 0.014 }] }); if (i) b.panel({ at: ridge[i], half: 17.2 * D, z0: back, z1: z0 - GAP * 1.5 }, { mode: 3, th: 0.04, lift: -0.012, screws: 0.21 }); }
      b.panel({ at: 0, half: 17.2 * D, z0: back, z1: z0 - GAP * 1.5 }, { mode: 3, th: 0.04, lift: -0.012, screws: 0 }); b.ring('dark', [[back - 0.03, -0.07], [z0, -0.07]]);
      casing(b, -3.92, back - 0.02, z => C.r(0, z) - 0.09, [0.14, 0.86], 8, ALLOY.iron); if (b.q >= 2) for (let i = 0; i < 4; i++) { const a = A + i * HALF; b.turn('steel', b.at(a, C.r(a, -3.3) + 0.02, -3.75), [[0.05, 0.9], [0.1, 0.86], [0.1, 0.1], [0.125, 0.06, 1], [0.125, -0.02, 1], [0.09, -0.02, 1], [0.08, 0.3]], 14, ALLOY.burnt); }
      for (const s of SIDES) b.pb.brk(s < 0 ? 'vent-' : 'vent+', () => b.panel({ at: s * HALF, half: 0.24, z0: -2.6, z1: -1.55 }, { mode: 1, lift: 0.05, th: 0.075, screws: 0.17, feat: [{ k: 'louver', x0: 0.14, x1: 0.86, y0: 0.16, y1: 0.84, d: 0.03, n: 6 }] }));
      electrode(b, 1.74, 0.3, 0.1, 1, 6); for (const s of SIDES) { b.grip(s * 0.3, 2.0, 0.34); b.grip(s * 1.1, -1.75, 0.34); b.hatch(s * 0.8, 2.02, 0.5, 0.42, 3); }
      const lug = towLug(b, C.r(0, -1.6) + 0.02, -1.72, 1.15);
      return { fan: fanOf(b, 14, 0.27, 1.18, [0.42, 0.5], [0.42, 0.98], 0.04, 0.08, 0.034), spinner: lathe(prof([[0.33, 2.5, 1], [0.33, 2.76], [0.29, 2.94, 1], [0.21, 3.0, 1], [0.2, 3.26], [0, 3.28]]), b.q >= 3 ? 36 : 12, 0), fanZ: 2.72, fanMat: 'steel', binder: V(1.7, 0.3, 0.1), frontZ: 4, ...lug, throat: (inner(b, 1.2, 2.54, 17), 1.08),
        hard: kitPoints({ L: 8, R: 1.5 } as EngineSpec, { throat: 1.08, tip: 0.68, mouth: 1.47, mouthZ: 3.72, ri: 1.2, spike: 3.92, zA: back, zB: z0 - 0.09, r: 1.41, spineA: 1.7, spineB: 2.4, spineY: 1.47, tailZ: -2.3, tailY: 1.37, side: 1.65, bottom: 1.78 }) };
    } };
  },
  // ---------------------------------------------------------------- Sextant S-6: six slim shells. Each lifts one single back plate, three metres long, away from its neighbours
  gasvaro: () => {
    const C = new Cell([[-3, 0.6, 0.6, 2], [-2.3, 0.7, 0.7, 2], [-1.2, 0.77, 0.77, 2.1], [0, 0.8, 0.79, 2.2], [1.2, 0.79, 0.79, 2.3], [2.2, 0.74, 0.77, 2.45], [3, 0.67, 0.71, 2.5]]);
    const z0 = -1.72, z1 = 1.3, h = 0.66, AT = [PI, 1.68, 0.7], tip = (at: number) => (p: number) => z0 + 0.75 * Math.pow(abs(p - at) / h, 2.1);
    const flaps = AT.map((at, slot): Klappe => ({ at, half: h, z0: tip(at), z1, dir: -1, gain: [0.44, 0.72, 0.72][slot], th: 0.034, slot, inside: 'waffel', paint: [3, 0], rams: [0], foot: 0.4, lug: 1.25, band: 0.08, feat: [{ k: 'groove', x0: 0.12, x1: 0.88, y0: 0.1, y1: 0.95, d: 0.004, w: 0.009 }, { k: 'louver', x0: 0.36, x1: 0.64, y0: 0.6, y1: 0.82, d: 0.014, n: 5 }] }));
    return { skin: C, flaps, core: 0.5, zone: (b, slot, out) => { // three shells close the rest of the drum, their edges follow the plate
      const at = out * AT[slot], rest = TAU - 2 * h, w = rest / 3; for (let i = 0; i < 3; i++) b.panel({ at: at + h + w * (i + 0.5), half: w / 2 - GAP / 0.78, z0: z0 + 0.02, z1: z1 - GAP }, { mode: 1, screws: 0.24 });
      for (const s of SIDES) b.put('steel', rbox(0.028, 0.06, z1 - z0 - 0.6, 0.006), b.at(at + s * (h + 0.05), C.r(0, 0) - 0.055, (z0 + z1) / 2 + 0.3));
    }, build: b => {
      const front = (a: number) => 2.88 + 0.12 * cos(a); b.put('chrome', lipOn(C, front, 0.14, 0.075, b.n, b.q >= 3 ? 12 : 4), undefined, ALLOY.polished); b.put('dark', ductOn(C, front, 0.14, 0.075, 0.62, 2.42, b.n, b.q >= 3 ? 8 : 3)); b.ring('dark', [[z1, -0.034], [2.75, -0.034]]);
      for (let i = 0; i < 4; i++) { const at = i * HALF + PI / 4; b.panel({ at, half: PI / 4 - GAP / 0.76, z0: z1 + GAP, z1: p => front(p) - 0.17 }, { mode: 1, screws: 0.24, feat: i === 1 ? [{ k: 'louver', x0: 0.3, x1: 0.7, y0: 0.3, y1: 0.6, d: 0.012, n: 5 }] : undefined }); }
      coreDrum(b, 0.48, z0 - 0.1, z1 + 0.03); b.ring('dark', [[z1, -0.3], [z1, -0.03]]); b.ring('dark', [[z0 - 0.04, -0.03], [z0 - 0.04, -0.3]]); b.ring('steel', [[z1 - 0.02, -0.06], [z1 - 0.018, 0.007], [z1 + 0.018, 0.007], [z1 + 0.02, -0.06]]);
      for (let i = 0; i < 3; i++) b.panel({ at: i * TAU / 3 + 0.5, half: PI / 3 - GAP / 0.72, z0: -2.3, z1: z0 - 0.02 }, { mode: 1, screws: 0.24 }); casing(b, -2.95, -2.31, z => C.r(0, z) - 0.03, [0.2, 0.85], 8);
      for (const s of SIDES) b.pb.brk(s < 0 ? 'vent-' : 'vent+', () => b.panel({ at: s * HALF, half: 0.86, z0: -2.27, z1: -1.76 }, { mode: 3, lift: 0.024, th: 0.036, screws: 0 }));
      electrode(b, 0.92, 0.16, 0.72, 0.42, 3); b.hatch(0.7, 1.98, 0.32, 0.4, 3); b.hatch(-2.2, 2.0, 0.3, 0.34, 3); b.grip(-0.4, 1.8); b.probe(0.3, 2.6, 0.26); const lug = towLug(b, C.r(0, -2.05), -2.05, 0.7);
      return { fan: fanOf(b, 13, 0.14, 0.61, [0.2, 0.25], [0.5, 1.08], 0.05, 0.07, 0.015), spinner: lathe(prof([[0.16, 2.36, 1], [0.16, 2.6], [0.135, 2.655, 1], [0.05, 2.66, 1], [0.105, 2.77, 1], [0.105, 2.82, 1], [0, 2.845]]), b.q >= 3 ? 24 : 8, 0), fanZ: 2.52, binder: V(0.9, 0.16, 0.72), frontZ: 3, ...lug, throat: (inner(b, 0.62, 2.4, 11), 0.57),
        hard: kitPoints({ L: 6, R: 0.8 } as EngineSpec, { throat: 0.57, tip: 0.51, mouth: 0.7, mouthZ: 2.95, ri: 0.61, spike: 2.845, zA: -2.28, zB: z0 - 0.03, r: 0.735, spineA: 1.5, spineB: 2.6, spineY: 0.77, tailZ: -2.1, tailY: 0.72, side: 0.88, bottom: 0.996 }) };
    } };
  },
  // ---------------------------------------------------------------- Quartett V-4: four wind instruments. A brass bell in front, round keys on the flank that lift one behind the other
  bomquad: () => {
    const C = new Cell([[-3.8, 0.48, 0.48, 2], [-3, 0.55, 0.55, 2], [-1.5, 0.605, 0.605, 2], [0.3, 0.62, 0.62, 2.1], [1.9, 0.6, 0.6, 2.2], [3, 0.57, 0.57, 2.1], [3.8, 0.56, 0.56, 2]]);
    const z0 = -1.15, z1 = 1.95, R = 0.765, KEYS: [number, number, number][] = [[76 * D, 1.175, 0.82], [104 * D, -0.375, 0.98]]; // place round the engine, middle, opening
    const flaps = KEYS.map(([at, zc, gain]): Klappe => ({ at, half: 69 * D, z0: zc - R, z1: zc + R, wide: z => max(0.36, Math.pow(max(0, 1 - Math.pow(abs(z - zc) / R, 2.5)), 0.4)), dir: -1, gain, th: 0.032, inside: 'waben', paint: [1, 3], rams: [-0.16, 0.16], foot: 0.26, lug: 0.8, bar: 0.03, band: 0.06, feat: [{ k: 'raise', x0: 0.26, x1: 0.74, y0: 0.26, y1: 0.74, d: 0.012 }] }));
    return { skin: C, flaps, core: 0.42, zone: (b, _slot, out) => { for (let i = 0; i < 2; i++) b.panel({ at: -out * (HALF + (i - 0.5) * HALF), half: PI / 4 - GAP / 0.6, z0: z0 + GAP, z1: z1 - GAP }, { mode: 1, screws: 0.26 }); }, build: b => {
      for (let i = 0; i < 3; i++) b.panel({ at: i * TAU / 3 + PI / 3, half: PI / 3 - GAP / 0.58, z0: z1 + GAP, z1: 2.86 }, { mode: 1, screws: 0.26 }); b.ring('dark', [[z1, -0.03], [2.95, -0.03]]);
      // the bell: spun brass with a rolled rim, two ferrules where it is plugged on, a ring of stays inside
      b.block(0, PI, 2.84, 4); b.pb.brk('shroud', () => { b.round('copper', [[0.56, 2.88], [0.612, 2.89, 1], [0.625, 2.95], [0.612, 3.0, 1], [0.592, 3.02], [0.6, 3.16], [0.632, 3.36], [0.7, 3.56], [0.79, 3.7], [0.865, 3.765], [0.89, 3.772], [0.905, 3.795], [0.89, 3.82], [0.858, 3.812], [0.78, 3.745], [0.68, 3.59], [0.61, 3.4], [0.578, 3.2], [0.56, 3.04]], ALLOY.brass, b.q >= 3 ? 72 : b.q ? 30 : 16);
        if (b.q >= 2) { b.put('copper', torus(0.655, 0.014, 6, 44), M4.t(0, 0, 3.41), ALLOY.brass); b.bolts(0.625, 18, 0.01, 2.95, true); } });
      b.round('dark', [[0.6, 3.3], [0.49, 3.3]]); b.round('steel', [[0.578, 3.28], [0.578, 3.345, 1], [0.5, 3.345, 1], [0.5, 3.24]], ALLOY.titan); if (b.q >= 3) for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + 0.3; b.put('copper', pipeOn([V(sin(a) * 0.13, cos(a) * 0.13, 3.56), V(sin(a) * 0.4, cos(a) * 0.4, 3.52), V(sin(a) * 0.665, cos(a) * 0.665, 3.55)], 0.012, 6), undefined, ALLOY.brass); }
      coreCoils(b, 0.4, z0 - 0.08, z1 + 0.02, 8); b.ring('dark', [[z1, -0.3], [z1, -0.03]]); b.ring('dark', [[z0 - 0.03, -0.028], [z0 - 0.03, -0.3]]); b.ring('steel', [[z1 - 0.016, -0.05], [z1 - 0.014, 0.007], [z1 + 0.014, 0.007], [z1 + 0.016, -0.05]], ALLOY.brass);
      for (let i = 0; i < 3; i++) b.panel({ at: i * TAU / 3 + 0.2, half: PI / 3 - GAP / 0.58, z0: -2.5, z1: z0 - 0.02 }, { mode: 1, screws: 0.26, feat: i === 1 ? [{ k: 'louver', x0: 0.3, x1: 0.7, y0: 0.3, y1: 0.6, d: 0.012, n: 5 }] : undefined }); casing(b, -3.74, -2.51, z => C.r(0, z) - 0.03, [0.12, 0.5, 0.9], 8, ALLOY.brass);
      for (const s of SIDES) b.pb.brk(s < 0 ? 'vent-' : 'vent+', () => b.panel({ at: s * 1.2, half: 0.46, z0: -2.45, z1: -1.3 }, { mode: 3, lift: 0.022, th: 0.034, screws: 0 }));
      // key work: a long rod on posts along the crest and one along the belly, clear of the swinging keys, levers run out to the hinges
      if (b.q >= 2) for (const [a, k] of [[0, 0], [PI, 1]] as const) {
        b.pipe('copper', [[a, 0.668, z0 + 0.1], [a, 0.676, 0.4], [a, 0.668, z1 + 0.32]], 0.019, { clips: 0, ends: false, alloy: ALLOY.brass });
        for (const z of [z0 + 0.14, -0.1, 0.9, z1 + 0.28]) { const m = b.C.frame(a, z, 0); b.put('copper', cyl(0.014, 0.024, 0.075, 8), m.clone().multiply(M4.t(0, 0.035, 0)), ALLOY.brass); b.put('copper', torus(0.026, 0.008, 5, 10), m.clone().multiply(M4.t(0, 0.075, 0)), ALLOY.brass); }
        if (b.q >= 3) for (const s of SIDES) { const z = (k ? -0.375 : 1.175) + R - 0.03, q = a + s * (k ? -0.2 : 0.2); b.put('copper', pipeOn([V(sin(a) * 0.672, cos(a) * 0.672, z - 0.05), V(sin(q) * 0.668, cos(q) * 0.668, z + 0.05)], 0.014, 6), undefined, ALLOY.brass); }
      }
      electrode(b, 0.74, 0.14, 0.9, 0.5, 4); b.hatch(0.5, 2.45, 0.28, 0.4, 3); b.hatch(-1.9, -1.9, 0.3, 0.44, 3); b.grip(-0.35, 2.5); b.grip(0.4, -1.5); const lug = towLug(b, C.r(0, -1.9), -1.9, 0.62);
      return { fan: fanOf(b, 12, 0.12, 0.49, [0.18, 0.22], [0.5, 1.05], 0.04, 0.07, 0.014), spinner: lathe(prof([[0.14, 3.26, 1], [0.14, 3.42], [0.12, 3.5, 1], [0.075, 3.51, 1], [0.07, 3.56], [0.1, 3.62], [0.075, 3.67], [0, 3.69]]), b.q >= 3 ? 28 : 8, 0), fanZ: 3.4, binder: V(0.72, 0.14, 0.9), frontZ: 3.82, ...lug, throat: (inner(b, 0.5, 3.3, 11), 0.46),
        hard: kitPoints({ L: 7.6, R: 0.66 } as EngineSpec, { throat: 0.46, tip: 0.65, mouth: 0.9, mouthZ: 3.8, ri: 0.58, spike: 3.69, zA: -2.45, zB: z0 - 0.05, r: 0.59, spineA: 2.05, spineB: 2.95, spineY: 0.6, tailZ: -2.3, tailY: 0.58, side: 0.726, bottom: 0.998 }) };
    } };
  },
  // ---------------------------------------------------------------- Stiletto N-2: a dart. Four arrowheads, 3.2 m long, fold out of the skin into an X
  mavik: () => {
    const C = new Cell([[-4, 0.42, 0.42, 2], [-3.2, 0.5, 0.5, 2], [-1.6, 0.58, 0.58, 2], [0.2, 0.605, 0.605, 2.05], [2, 0.56, 0.57, 2.2], [3.2, 0.49, 0.51, 2.35], [4, 0.44, 0.46, 2.4]]);
    const h = 0.47, z0 = -1.7, z1 = 1.5, A = 47 * D, B = 133 * D, point = (at: number) => (p: number) => z0 + 1.15 * Math.pow(abs(p - at) / h, 1.15);
    const flaps = four(A, B, (at, inn): Klappe => ({ at, half: h, z0: point(at), z1, dir: -1, gain: inn ? 0.34 : 0.6, th: 0.028, inside: 'spant', paint: [1, 3], rams: [0], foot: 0.3, lug: 1.0, band: 0.05, feat: [{ k: 'raise', x0: 0.42, x1: 0.58, y0: 0.24, y1: 0.95, d: 0.007 }] }));
    return { skin: C, flaps, core: 0.41, build: b => {
      const strips: [number, number][] = [[0, A - h], [HALF, (B - A) / 2 - h], [PI, PI - B - h], [-HALF, (B - A) / 2 - h]], j = GAP / 0.6, front = (a: number) => 3.94 + 0.06 * cos(a);
      b.put('chrome', lipOn(C, front, 0.1, 0.05, b.n, b.q >= 3 ? 12 : 4), undefined, ALLOY.polished); b.put('dark', ductOn(C, front, 0.1, 0.05, 0.39, 3.5, b.n, b.q >= 3 ? 8 : 3)); b.ring('dark', [[z1 - 0.02, -0.03], [2.6, -0.03], [3.85, -0.03]]);
      for (let i = 0; i < 2; i++) { const at = i ? -HALF : HALF; b.panel({ at, half: HALF - GAP / 0.55, z0: p => 2.62 + 0.5 * abs(cos(p)) + GAP, z1: p => front(p) - 0.13 }, { mode: 3, screws: 0.2 }); b.panel({ at, half: HALF - GAP / 0.55, z0: z1 + GAP, z1: p => 2.62 + 0.5 * abs(cos(p)) - GAP }, { mode: 1, screws: 0.2 }); }
      coreVessel(b, 0.4, z0 - 0.06, z1 + 0.02); b.ring('dark', [[z1 + 0.01, -0.3], [z1 + 0.01, -0.03]]); b.ring('dark', [[z0 - 0.05, -0.028], [z0 - 0.05, -0.3]]); b.ring('steel', [[z1 - 0.012, -0.05], [z1 - 0.01, 0.006], [z1 + 0.014, 0.006], [z1 + 0.016, -0.05]], ALLOY.titan);
      for (const [i, [at, w]] of strips.entries()) if (w > 0.06) b.panel({ at, half: w - j, z0: z0 + 0.2, z1: z1 - GAP }, { mode: i % 2 ? 3 : 1, screws: 0.22 });
      // the tail: paint ends on the arrows, behind it bare welded titanium
      for (const f of flaps) b.panel({ at: f.at, half: h, z0: p => -2.45 + 0.5 * abs(p - f.at) / h, z1: p => point(f.at)(p) - GAP * 1.6 }, { mode: 3, screws: 0.22 }); for (const [at, w] of strips) if (w > 0.06) b.panel({ at, half: w - j, z0: -1.95, z1: z0 + 0.2 - GAP }, { mode: 3, screws: 0 });
      casing(b, -3.94, -1.6, z => C.r(0, z) - 0.03, [0.08, 0.34, 0.62], 6); b.ring('dark', [[-2.4, -0.028], [z0 + 0.2, -0.028]]);
      for (const s of SIDES) b.pb.brk(s < 0 ? 'vent-' : 'vent+', () => b.panel({ at: s * HALF, half: 0.4, z0: -3.12, z1: -2.02 }, { mode: 1, lift: 0.03, th: 0.05, screws: 0, feat: [{ k: 'louver', x0: 0.2, x1: 0.8, y0: 0.2, y1: 0.8, d: 0.016, n: 6 }] }));
      electrode(b, 0.8, 0.12, 0.3, 0.5, 4); for (const s of SIDES) b.hatch(s * 0.9, 2.2, 0.26, 0.46, 3); b.grip(0.3, 1.9, 0.2); const lug = towLug(b, C.r(0, -2.5) - 0.01, -2.5, 0.62);
      return { fan: fanOf(b, 11, 0.1, 0.38, [0.16, 0.2], [0.5, 1.02], 0.05, 0.07, 0.013), spinner: lathe(prof([[0.12, 3.46, 1], [0.12, 3.6], [0.09, 3.82], [0.05, 4.05], [0.03, 4.15], [0.022, 5], [0, 6.08]]), b.q >= 3 ? 24 : 8, 0), fanZ: 3.58, fanMat: 'chrome', binder: V(0.78, 0.12, 0.3), frontZ: 4, ...lug, throat: (inner(b, 0.39, 3.48, 9), 0.4),
        hard: kitPoints({ L: 8, R: 0.62 } as EngineSpec, { throat: 0.4, tip: 0.68, mouth: 0.48, mouthZ: 3.96, ri: 0.385, spike: 6.08, zA: -3.1, zB: -2.05, r: 0.53, spineA: 1.65, spineB: 2.9, spineY: 0.57, tailZ: -2.85, tailY: 0.52, side: 0.682, bottom: 0.794 }) };
    } };
  },
  // ---------------------------------------------------------------- Cicada C-5: thorax, waist, abdomen. Two wing cases lift off the back, two smaller ones below
  rattis: () => {
    const C = new Cell([[-3, 0.52, 0.5, 2], [-2.4, 0.68, 0.66, 2], [-1.4, 0.83, 0.81, 2], [-0.2, 0.85, 0.86, 2], [0.9, 0.76, 0.79, 2], [1.55, 0.67, 0.7, 2.05], [2.2, 0.72, 0.74, 2.2], [2.75, 0.735, 0.75, 2.25], [3, 0.72, 0.73, 2.25]]);
    const z0 = -2.35, z1 = 1.28, h = 0.62, A = 0.655, h2 = 0.42, B = 2.5, z2 = -1.15, round_ = (at: number, w: number, z: number, d: number) => (p: number) => z + d * (1 - sqrt(max(0, 1 - Math.pow(abs(p - at) / w, 2.2))));
    const flaps: Klappe[] = [...[A, -A].map((at): Klappe => ({ at, half: h, z0: round_(at, h * 1.02, z0, 1.1), z1, dir: -1, gain: at > 0 ? 0.74 : 0.42, th: 0.036, inside: 'waben', paint: [1, 3], rams: [0], foot: 0.4, lug: 1.3, feat: [{ k: 'groove', x0: 0.1, x1: 0.9, y0: 0.3, y1: 0.95, d: 0.006, w: 0.012 }, { k: 'raise', x0: 0.46, x1: 0.54, y0: 0.12, y1: 0.95, d: 0.008 }] })),
      ...[B, -B].map((at): Klappe => ({ at, half: h2, z0: round_(at, h2 * 1.02, z2, 0.6), z1, dir: -1, gain: at > 0 ? 0.66 : 0.4, th: 0.032, inside: 'waben', paint: [3, 0], rams: [0], foot: 0.32, lug: 0.95 }))];
    return { skin: C, flaps, core: 0.56, build: b => {
      const front = (a: number) => 2.86 + 0.14 * cos(a), j = GAP / 0.8; b.put('chrome', lipOn(C, front, 0.14, 0.085, b.n, b.q >= 3 ? 12 : 4), undefined, ALLOY.polished); b.put('dark', ductOn(C, front, 0.14, 0.085, 0.6, 2.4, b.n, b.q >= 3 ? 8 : 3)); b.ring('dark', [[z1 - 0.02, -0.034], [1.6, -0.034], [2.75, -0.034]]);
      // thorax: five overlapping plates like the neck of a beetle
      for (let i = 0; i < 5; i++) { const at = i / 5 * TAU + PI; b.panel({ at, half: PI / 5 - j, z0: z1 + GAP, z1: p => 1.96 + 0.16 * cos((p - at) * 2.5) - GAP }, { mode: i ? 1 : 3, screws: 0 }); b.panel({ at, half: PI / 5 - j, z0: p => 1.96 + 0.16 * cos((p - at) * 2.5) + GAP, z1: p => front(p) - 0.17 }, { mode: 3, screws: 0, lift: 0.012, th: 0.04 }); }
      coreHive(b, 0.6, z0 + 0.15, z1 + 0.02); b.ring('dark', [[z1 + 0.005, -0.34], [z1 + 0.005, -0.03]]);
      // what the cases leave free: spine, flanks, belly
      const gap = B - h2 - (A + h); b.panel({ at: 0, half: A - h - j, z0: -1.9, z1: z1 - GAP }, { mode: 3, screws: 0 }); for (const s of SIDES) b.panel({ at: s * (A + h + gap / 2), half: gap / 2 - j, z0: -1.75, z1: z1 - GAP }, { mode: 1, screws: 0.2 }); b.panel({ at: PI, half: PI - B - h2 - j, z0: -1.6, z1: z1 - GAP }, { mode: 3, screws: 0.2 });
      for (const s of SIDES) b.panel({ at: s * B, half: h2, z0: -1.75, z1: p => round_(s * B, h2 * 1.02, z2, 0.6)(p) - GAP * 1.5 }, { mode: 1, screws: 0.2 });
      // rings of the abdomen, each slipped over the next
      for (let i = 0; i < 3; i++) { const z = -1.72 - i * 0.29; b.ring('dark', [[z - 0.3, -0.05], [z, -0.02]]); b.put('hull', ringOn(C, [[z - 0.3, -0.03], [z - 0.3, 0.012 - i * 0.008], [z - 0.04, -0.012 - i * 0.008], [z - 0.035, -0.05]], b.n, { a0: A + h * 1.0, a1: TAU - A - h * 1.0 }), undefined, 0, [0.25, 0.2, i % 2 ? 3 : 0]); }
      casing(b, -2.95, -2.36, z => C.r(0, z) - 0.03, [0.2, 0.9], 8, ALLOY.burnt); b.put('hull', ringOn(C, [[-2.6, -0.04], [-2.6, 0.012], [-2.3, -0.004], [-2.29, -0.05]], b.n), undefined, 0, [0.25, 0.15, 3]);
      for (const s of SIDES) { b.pb.brk('blade' + (s < 0 ? '-' : '+'), () => { b.put('hull', wing([[0, 0.55, 1.5, 0.075], [0.3, 0.6, 1.75, 0.055], [0.62, 0.3, 1.6, 0.036], [0.86, -0.25, 1.05, 0.024], [0.98, -0.72, 0.42, 0.016]], b.q >= 3 ? 16 : 4, b.q >= 3 ? 9 : 3, { mode: 3 }), M4.trs(s * 0.7, 0.02, 0.5, 0, 0, s * 0.06, s, 1, 1)); if (b.q >= 3) for (let i = 0; i < 4; i++) b.put('steel', pipeOn([V(s * 0.72, 0.075, 0.9 - i * 0.34), V(s * (1.1 + i * 0.03), 0.075, 0.6 - i * 0.36), V(s * (1.5 - i * 0.06), 0.07, -0.05 - i * 0.24)], 0.011, 6)); }); b.pb.brk(s < 0 ? 'vent-' : 'vent+', () => b.panel({ at: s * 1.68, half: 0.27, z0: -1.68, z1: -0.58 }, { mode: 3, lift: 0.024, th: 0.036, screws: 0 })); }
      electrode(b, 1.0, 0.16, 0.72, 0.5, 4); b.probe(0.9, 2.62, 0.3); b.probe(-1.1, 2.62, 0.3); const lug = towLug(b, C.r(0, -2.1) + 0.0, -2.12, 0.62);
      return { fan: fanOf(b, 15, 0.14, 0.59, [0.2, 0.24], [0.5, 1.06], 0.06, 0.07, 0.015), spinner: lathe(prof([[0.17, 2.34, 1], [0.172, 2.48, 1], [0.158, 2.6, 1], [0.122, 2.7, 1], [0.066, 2.775, 1], [0, 2.8]]), b.q >= 3 ? 24 : 8, 0), fanZ: 2.5, binder: V(0.98, 0.16, 0.72), frontZ: 3, ...lug, throat: (inner(b, 0.6, 2.38, 13), 0.5),
        hard: kitPoints({ L: 6, R: 0.85 } as EngineSpec, { throat: 0.5, tip: 0.51, mouth: 0.74, mouthZ: 2.94, ri: 0.59, spike: 2.8, zA: -2.3, zB: -1.6, r: 0.78, spineA: 1.4, spineB: 2.6, spineY: 0.72, tailZ: -2.25, tailY: 0.69, side: 1.785, bottom: 1.052 }) };
    } };
  },
  // ---------------------------------------------------------------- Boreas B-8: the whole outer flank is a shutter over a glowing radiator, five slats each as wide as an arm span
  aldo: () => {
    const C = new Cell([[-4.5, 0.76, 0.76, 2], [-3.6, 0.88, 0.88, 2], [-2.4, 0.97, 0.97, 2.15], [0, 1, 1, 2.4], [2.4, 1, 1, 2.4], [3.7, 0.95, 0.97, 2.5], [4.5, 0.89, 0.92, 2.6]]);
    const n = 5, h = 0.86, at = 1.42, z0 = -1.75, z1 = 2.05, w = (z1 - z0) / n;
    const flaps = Array.from({ length: n }, (_, i): Klappe => ({ at, half: h, z0: z1 - (i + 1) * w + GAP, z1: z1 - i * w, dir: -1, gain: 1.02 - i * 0.04, th: 0.03, inside: 'rohr', paint: i % 2 ? [3, 0] : [1, 3], rams: i === 2 ? [-0.5, 0.5] : [-0.5], foot: 0.12, lug: 0.42, bar: 0.024, feat: [{ k: 'groove', x0: 0.05, x1: 0.95, y0: 0.2, y1: 0.9, d: 0.004, w: 0.008 }, { k: 'louver', x0: 0.3, x1: 0.7, y0: 0.3, y1: 0.78, d: 0.012, n: 4 }] }));
    return { skin: C, flaps, core: 0.8, zone: (b, _slot, out) => { for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) b.panel({ at: -out * at + (i - 1) * 1.02 * 1.0, half: 0.5, z0: mixN(z0, z1, k / 2) + GAP, z1: mixN(z0, z1, (k + 1) / 2) - GAP }, { mode: (i + k) % 2 ? 1 : 3, screws: 0.22 }); }, build: b => {
      const front = (a: number) => 4.36 + 0.14 * cos(a); b.put('chrome', lipOn(C, front, 0.18, 0.1, b.n, b.q >= 3 ? 14 : 4), undefined, ALLOY.polished); b.put('dark', ductOn(C, front, 0.18, 0.1, 0.8, 3.72, b.n, b.q >= 3 ? 10 : 3)); b.ring('dark', [[z1 - 0.02, -0.034], [4.2, -0.034]]);
      for (let i = 0; i < 4; i++) { const p = i * HALF; b.panel({ at: p, half: PI / 4 - GAP, z0: z1 + GAP, z1: 3.05 - GAP }, { mode: 1, screws: 0.2 }); b.panel({ at: p + PI / 4, half: PI / 4 - GAP, z0: 3.05 + GAP, z1: q => front(q) - 0.22 }, { mode: i % 2 ? 1 : 3, screws: 0.2, feat: [{ k: 'louver', x0: 0.34, x1: 0.66, y0: 0.24, y1: 0.7, d: 0.014, n: 6 }] }); }
      coreRadiator(b, 0.79, z0 - 0.05, z1 + 0.02, n); bulkhead(b, z1 + 0.005, 0.68, -1, 12); bulkhead(b, z0 - 0.03, 0.68, 1, 12);
      // spine and belly between the shutters: raised beams with the coolant mains
      const free = (PI - 2 * h) / 2 + 0.02; for (const [p, m] of [[0, 3], [PI, 1]]) { const hw = p ? PI - at - h - 0.006 : at - h - 0.006; b.panel({ at: p, half: hw, z0: z0 + GAP, z1: z1 - GAP }, { mode: m, screws: 0.2 }); for (const s of SIDES) b.pipe('copper', [[p + s * hw * 0.55, C.r(p, z1 + 0.6) + 0.005, z1 + 0.62], [p + s * hw * 0.55, C.r(p, z1) + 0.055, z1 + 0.4], [p + s * hw * 0.55, C.r(p, 0) + 0.055, 0], [p + s * hw * 0.55, C.r(p, z0) + 0.055, z0 - 0.35], [p + s * hw * 0.55, C.r(p, z0 - 0.6), z0 - 0.6]], 0.036, { clips: 0.5 }); } void free;
      const back = -2.7; for (let i = 0; i < 4; i++) b.panel({ at: i * HALF + PI / 4, half: PI / 4 - GAP, z0: back, z1: z0 - GAP * 2 }, { mode: i % 2 ? 3 : 1, screws: 0.2 }); b.ring('dark', [[back - 0.02, -0.034], [z0, -0.034]]);
      casing(b, -4.42, back - 0.01, z => C.r(0, z) - 0.05, [0.1, 0.34, 0.62, 0.92], 10, ALLOY.burnt); if (b.q >= 1) b.put('dark', radial(() => rbox(0.018, 0.13, 0.86, 0.005).translate(0, C.r(0, -3.6) + 0.02, -3.52), b.q >= 3 ? 36 : 14)); // heat-sink fins round the hot barrel
      for (const s of SIDES) b.pb.brk(s < 0 ? 'vent-' : 'vent+', () => b.panel({ at: s * 1.3, half: 0.46, z0: -2.64, z1: -1.84 }, { mode: 3, lift: 0.03, th: 0.045, screws: 0.17 }));
      electrode(b, 1.2, 0.2, z0 - 0.42, 0.62); for (const s of SIDES) { b.hatch(s * 0.5, 2.6, 0.34, 0.42, 3); b.hatch(s * 2.2, 2.6, 0.34, 0.42, 3); b.grip(s * 0.9, -2.2); } b.probe(0.3, 3.9); const lug = towLug(b, C.r(0, -2.3), -2.32, 0.9);
      return { fan: fanOf(b, 18, 0.18, 0.79, [0.24, 0.3], [0.5, 1.1], 0.07), spinner: lathe(prof([[0.21, 3.66, 1], [0.21, 3.84, 1], [0.15, 3.85, 1], [0.15, 3.88, 1], [0.192, 3.89, 1], [0.192, 3.95, 1], [0.13, 3.96, 1], [0.13, 3.99, 1], [0.17, 4.0, 1], [0.17, 4.06, 1], [0.1, 4.07, 1], [0.1, 4.1, 1], [0.14, 4.11, 1], [0.14, 4.17, 1], [0.07, 4.2], [0, 4.23]]), b.q >= 3 ? 30 : 10, 0), fanZ: 3.84, fanMat: 'copper', binder: V(1.18, 0.2, z0 - 0.42), frontZ: 4.5, ...lug, throat: (inner(b, 0.8, 3.7, 19), 0.72),
        hard: kitPoints({ L: 9, R: 1 } as EngineSpec, { throat: 0.72, tip: 0.765, mouth: 0.94, mouthZ: 4.44, ri: 0.79, spike: 4.23, zA: back, zB: z0 - 0.04, r: 0.955, spineA: 2.2, spineB: 3.9, spineY: 0.99, tailZ: -2.6, tailY: 0.95, side: 1.1, bottom: 1.22 }) };
    } };
  },
  // ---------------------------------------------------------------- Cinder CX-32: 32 bare blades, behind them a ruff of five broad shields that opens towards the wind over a planetary gear
  cinder: () => {
    const C = new Cell([[-3.21, 0.8, 0.8, 2], [-2.4, 1.0, 1.0, 2], [-1.3, 1.13, 1.13, 2], [0, 1.21, 1.2, 2.1], [1.1, 1.29, 1.28, 2.25], [2.3, 1.3, 1.3, 2.3], [3.0, 1.25, 1.25, 2.2], [3.21, 1.21, 1.21, 2.1]]);
    const z0 = 0.3, z1 = 2.36, h = 25 * D, AT = [36 * D, HALF, 144 * D, -36 * D, -144 * D], brow = (at: number) => (p: number) => z1 - 0.44 * Math.pow(abs(p - at) / h, 3);
    const flaps = AT.map((at): Klappe => ({ at, half: h, z0, z1: brow(at), dir: 1, gain: at > 0 ? 0.68 : 0.36, th: 0.046, inside: 'waben', paint: [at === HALF ? 3 : 1, at === HALF ? 0 : 3], rams: [-0.24, 0.24], foot: 0.42, lug: 1.12, bar: 0.034, band: 0.1, feat: [{ k: 'groove', x0: 0.1, x1: 0.9, y0: 0.07, y1: 0.9, d: 0.005, w: 0.01 }, { k: 'louver', x0: 0.3, x1: 0.7, y0: 0.26, y1: 0.56, d: 0.018, n: 5 }] }));
    return { skin: C, flaps, core: 0.95, build: b => {
      const j = GAP / 1.25, six = [...AT, -HALF], brim = (at: number) => brow(at); b.put('chrome', lipOn(C, () => 3.2, 0.17, 0.12, b.n, b.q >= 3 ? 14 : 5), undefined, ALLOY.polished); b.put('steel', ductOn(C, () => 3.2, 0.17, 0.12, 1.04, 2.86, b.n, b.q >= 3 ? 5 : 2), undefined, ALLOY.anodised); b.ring('dark', [[z1 - 0.02, -0.05], [3.1, -0.045]]);
      for (const [i, at] of six.entries()) { b.panel({ at, half: h, z0: p => brim(at)(p) + GAP * 1.6, z1: 3.0 }, { mode: i % 2 ? 1 : 3, th: 0.034, screws: 0.16 }); b.panel({ at, half: h, z0: -1.5, z1: z0 - GAP }, { mode: i % 2 ? 3 : 1, screws: 0.18, feat: i === 0 || i === 3 ? [{ k: 'louver', x0: 0.3, x1: 0.7, y0: 0.5, y1: 0.82, d: 0.014, n: 6 }] : undefined }); }
      for (const at of [0, PI]) { b.panel({ at, half: 10.6 * D, z0: z0 + GAP, z1: 3.0 }, { mode: 3, screws: 0.18 }); b.panel({ at, half: 10.6 * D, z0: -1.5, z1: z0 - GAP }, { mode: 3, screws: 0.18 }); } b.panel({ at: -HALF, half: h - j, z0: z0 + GAP, z1: brow(-HALF) }, { mode: 1, screws: 0.18 }); b.panel({ at: HALF, half: h - j, z0: z0 + GAP, z1: z0 + 0.02 }, { screws: 0 });
      for (const a of [63, 117, -63, -117]) { b.put('steel', rbox(0.05, 0.09, 2.62, 0.01), b.at(a * D, C.r(a * D, 1.6) - 0.05, 1.68)); b.put('steel', rbox(0.045, 0.05, 1.76, 0.01), b.at(a * D, C.r(a * D, -0.6) - 0.028, -0.6)); }
      coreBays(b, 0.77, z0 - 0.1, z1 + 0.05, AT.map((a, i) => [a, `cinder_${['getriebe', 'tauscher', 'speicher', 'speicher', 'getriebe'][i]}`])); bulkhead(b, z1 + 0.05, 0.86, -1, 12); bulkhead(b, z0 - 0.03, 0.86, 1, 12); b.ring('dark', [[-1.52, -0.034], [z0, -0.034]]); casing(b, -3.12, -1.52, z => C.r(0, z) - 0.05, [0.12, 0.46, 0.9], 12, ALLOY.titan);
      // open rams on the shoulders: they work the shields
      for (const s of SIDES) b.pb.brk(s < 0 ? 'ram-' : 'ram+', () => { for (const a of [57 * D, 123 * D]) { const m = b.at(s * a, C.r(a, -0.6) + 0.1, -0.62); b.put('chrome', cyl(0.05, 0.05, 1.5, b.q >= 3 ? 14 : 7).rotateX(HALF), m, ALLOY.polished); b.put('copper', cyl(0.085, 0.085, 0.72, b.q >= 3 ? 16 : 7).rotateX(HALF), m.clone().multiply(M4.t(0, 0, -0.32)), ALLOY.brass); for (const z of [-0.72, 0.04, 0.66]) b.put('dark', rbox(0.2, 0.2, 0.12, 0.02), m.clone().multiply(M4.t(0, -0.03, z))); if (b.q >= 3) { for (const z of [-0.6, -0.04]) b.put('steel', torus(0.09, 0.013, 5, 18), m.clone().multiply(M4.t(0, 0, z))); b.put('copper', pipeOn(pipePath([[0.09, 0.02, -0.55], [0.09, 0.11, -0.5], [0.09, 0.11, 0.3], [0.05, 0.02, 0.5]], 0.05).map(p => p.set(p.x + 0.1, p.y, p.z)), 0.014, 7), m); } } });
      // the number in enamel strokes on both flanks
      const X: [number, number, number, number][] = [...[0, 0.544].flatMap(x => [0, 0.418, 0.836].map((y): [number, number, number, number] => [x, y, 0.453, 0.164])), [0.321, 0.164, 0.132, 0.254], [0.321, 0.582, 0.132, 0.254], [0.865, 0.164, 0.132, 0.254], [0.544, 0.582, 0.132, 0.254]];
      for (const s of SIDES) b.pb.brk(s < 0 ? 'vent-' : 'vent+', () => { b.panel({ at: s * HALF, half: 0.31, z0: -1.24, z1: -0.12 }, { mode: 3, lift: 0.032, th: 0.05, screws: 0.15 }); if (b.q >= 2) for (const [x, y, w, l] of X) { const zc = -0.68 - s * (x + w / 2 - 0.5) * 0.7; b.panel({ at: s * (HALF + (y + l / 2 - 0.5) * 0.42), half: l * 0.21, z0: zc - w * 0.35, z1: zc + w * 0.35 }, { mode: 0, th: 0.008, lift: 0.039, screws: 0, rad: 0.012 }); } });
      for (const a of [30, -30, 150, -150]) b.put('hull', wing([[0, 0.1, 1.35, 0.11], [0.22, -0.14, 1.08, 0.075], [0.4, -0.46, 0.76, 0.045]], b.q >= 3 ? 8 : 2, b.q >= 3 ? 7 : 3, { mode: 3 }), b.at(a * D, C.r(a * D, -1.7) - 0.05, -1.35).multiply(M4.trs(0, 0, 0, 0, 0, HALF)));
      for (const s of SIDES) { b.hatch(s * 0.62, -1.0, 0.36, 0.34, 3); b.grip(s * 0.3, -0.5); } b.probe(0.12, 2.8); electrode(b, 1.52, 0.2, 0.11, 0.62); const lug = towLug(b, C.r(0, -0.95), -0.98);
      return { fan: fanOf(b, 32, 0.3, 1.02, [0.27, 0.3], [0.5, 1.06], 0.1, 0.08, 0.018), spinner: lathe(prof([[0.34, 2.7, 1], [0.345, 2.92], [0.31, 3.08, 1], [0.25, 3.14, 1], [0.21, 3.22], [0.11, 3.33], [0, 3.367]]), b.q >= 3 ? 48 : 16, 0), fanZ: 2.9, fanMat: 'steel', fanSpin: 0.76, openRotor: true, binder: V(1.48, 0.2, 0.11), frontZ: 3.6, ...lug, throat: (inner(b, 1.04, 2.82, 25), 0.72),
        hard: kitPoints({ L: 6.42, R: 1.311 } as EngineSpec, { throat: 0.72, tip: 0.554, mouth: 1.24, mouthZ: 3.16, ri: 1.02, spike: 3.367, zA: -1.46, zB: 0.18, r: 1.17, spineA: 2.42, spineB: 2.96, spineY: 1.29, tailZ: -1.3, tailY: 1.12, side: 1.492, bottom: 1.779 }) };
    } };
  },
  // ---------------------------------------------------------------- Ironclad M-4: four riveted boilers. A door as wide as a man is tall on the flank, a hood on top
  teemo: () => {
    const C = new Cell([[-2.5, 0.95, 0.95, 2], [-1.9, 1.1, 1.1, 2.1], [-1.0, 1.22, 1.2, 2.25], [0.6, 1.25, 1.22, 2.35], [1.6, 1.25, 1.22, 2.35], [2.2, 1.21, 1.19, 2.25], [2.5, 1.15, 1.13, 2.1]]);
    const z0 = -1.02, z1 = 1.36, H = 49 * D, A = 100 * D, B = -8 * D, bands: Feat[] = [0.1, 0.42, 0.74].map(y => ({ k: 'raise', x0: 0.03, x1: 0.97, y0: y, y1: y + 0.16, d: 0.012 }));
    const flaps: Klappe[] = [{ at: A, half: H, z0: p => z0 + 0.12 * Math.pow(abs(p - A) / H, 6), z1, dir: -1, gain: 0.52, th: 0.08, inside: 'spant', paint: [1, 3], rams: [-0.5, 0.5], foot: 0.42, lug: 1.25, bar: 0.046, band: 0.12, feat: bands }, { at: B, half: H - 0.02, z0: p => z0 + 0.12 * Math.pow(abs(p - B) / H, 6), z1, dir: -1, gain: 0.4, th: 0.08, inside: 'spant', paint: [1, 3], rams: [-0.45, 0.45], foot: 0.42, lug: 1.25, bar: 0.046, band: 0.12, feat: bands }];
    return { skin: C, flaps, core: 0.88, zone: (b, _slot, out) => { for (let i = 0; i < 2; i++) b.panel({ at: out * (187.5 + i * 76) * D, half: 37.6 * D, z0: z0 + GAP, z1: z1 - GAP }, { mode: i ? 1 : 3, th: 0.05, screws: 0.17, feat: bands }); b.put('steel', rbox(0.1, 0.1, z1 - z0, 0.02), b.at(out * 46 * D, C.r(46 * D, 0) - 0.045, (z0 + z1) / 2), ALLOY.iron); }, build: b => {
      b.put('steel', lipOn(C, () => 2.5, 0.2, 0.17, b.n, b.q >= 3 ? 14 : 5), undefined, ALLOY.iron); b.put('dark', ductOn(C, () => 2.5, 0.2, 0.17, 0.98, 1.85, b.n, b.q >= 3 ? 6 : 2)); b.ring('dark', [[z1, -0.055], [2.35, -0.055]]); b.bolts(C.r(0, 2.3) - 0.05, 30, 0.024, 2.49);
      // cast grate in front of the fan
      if (b.q) { for (let i = 0; i < 8; i++) b.put('steel', rbox(0.055, 0.74, 0.085, 0.014), b.at(i / 8 * TAU + 0.2, 0.62, 2.36), ALLOY.iron); for (const r of [0.34, 0.66]) b.put('steel', torus(r, 0.034, 5, b.q >= 3 ? 36 : 16), M4.t(0, 0, 2.37), ALLOY.iron); }
      for (let i = 0; i < 4; i++) b.panel({ at: i * HALF + PI / 4, half: PI / 4 - GAP / 1.2, z0: z1 + GAP, z1: 2.27 }, { mode: i % 2 ? 3 : 1, th: 0.055, screws: 0.15, feat: [{ k: 'raise', x0: 0.05, x1: 0.95, y0: 0.3, y1: 0.72, d: 0.012 }] }); b.ring('steel', [[z1 - 0.05, -0.05], [z1 - 0.045, 0.026], [z1 + 0.045, 0.026], [z1 + 0.05, -0.05]], ALLOY.iron); b.bolts(C.r(0, z1) + 0.024, 40, 0.019, z1, true);
      coreTubes(b, 0.92, z0 - 0.06, z1 + 0.02, 26); bulkhead(b, z1 - 0.06, 0.9, -1, 10); for (let i = 0; i < 4; i++) b.panel({ at: i * HALF, half: PI / 4 - GAP / 1.1, z0: -1.86, z1: z0 - GAP * 2 }, { mode: i % 2 ? 1 : 3, th: 0.05, screws: 0.15 }); b.ring('dark', [[-1.9, -0.055], [z0, -0.055]]); casing(b, -2.44, -1.88, z => C.r(0, z) - 0.05, [0.2, 0.86], 8, ALLOY.iron);
      for (const s of SIDES) b.pb.brk(s < 0 ? 'vent-' : 'vent+', () => b.panel({ at: s * HALF, half: 0.46, z0: -1.8, z1: -1.1 }, { mode: 1, lift: 0.045, th: 0.07, screws: 0.13, feat: [{ k: 'louver', x0: 0.16, x1: 0.84, y0: 0.18, y1: 0.82, d: 0.026, n: 4 }] }));
      if (b.q) for (const s of SIDES) b.turn('steel', b.at(s * 2.5, C.r(2.5, -1.6) + 0.06, -2.3), [[0.05, 1.0], [0.085, 0.95], [0.09, 0.1], [0.115, 0.06, 1], [0.115, -0.04, 1], [0.08, -0.04, 1], [0.07, 0.3]], 14, ALLOY.burnt); // (soot pipes under the belly)
      electrode(b, 1.46, 0.25, -1.45, 0.72); const lug = towLug(b, C.r(0, -1.5), -1.5, 1.05);
      return { fan: fanOf(b, 20, 0.24, 0.97, [0.3, 0.36], [0.48, 1.0], 0.03, 0.08, 0.028), spinner: lathe(prof([[0.28, 1.72, 1], [0.28, 1.98], [0.24, 2.2], [0.14, 2.42], [0, 2.5]]), b.q >= 3 ? 30 : 12, 0), fanZ: 1.96, fanMat: 'copper', binder: V(1.42, 0.25, -1.45), frontZ: 2.5, ...lug, throat: (inner(b, 0.98, 1.82, 17), 0.9),
        hard: kitPoints({ L: 5, R: 1.25 } as EngineSpec, { throat: 0.9, tip: 0.425, mouth: 1.18, mouthZ: 2.46, ri: 0.97, spike: 2.5, zA: -1.84, zB: z0 - 0.06, r: 1.17, spineA: 1.45, spineB: 2.2, spineY: 1.22, tailZ: -1.7, tailY: 1.12, side: 1.375, bottom: 1.5 }) };
    } };
  },
  // ---------------------------------------------------------------- Starling F-2: the body of a bird. Five primaries per flank, thin as a hand, spread like a wing
  elana: () => {
    const C = new Cell([[-4.25, 0.37, 0.37, 2], [-3.4, 0.5, 0.5, 2], [-1.8, 0.68, 0.68, 2], [0, 0.77, 0.76, 2.1], [1.6, 0.78, 0.78, 2.15], [3, 0.7, 0.72, 2.2], [4.25, 0.56, 0.6, 2.3]]);
    const z1 = 1.75, h = 13.4 * D, AT = [34, 62, 90, 118, 146].map(v => v * D), len = [2.7, 3.2, 3.5, 3.2, 2.7], quill = (i: number) => (p: number) => z1 - len[i] + 0.62 * Math.pow(abs(p - AT[i]) / h, 1.9), back = -2.35;
    const flaps = AT.map((at, i): Klappe => ({ at, half: h, z0: quill(i), z1, dir: -1, gain: [0.44, 0.6, 0.74, 0.58, 0.42][i], th: 0.02, inside: 'spant', paint: [i % 2 ? 1 : 3, i % 2 ? 3 : 0], rams: [0], foot: 0.28, lug: 0.95, bar: 0.02, band: 0.05, feat: [{ k: 'raise', x0: 0.46, x1: 0.54, y0: 0.06, y1: 0.97, d: 0.006 }] }));
    return { skin: C, flaps, core: 0.52, zone: (b, _slot, out) => { for (const [i, at] of AT.entries()) b.panel({ at: out * at, half: h, z0: back, z1: p => quill(i)(abs(p)) - GAP * 1.5 }, { mode: 1, screws: 0 }); for (let i = 0; i < 3; i++) b.panel({ at: out * (160 + (i + 0.5) * 73.3) * D, half: 36.2 * D, z0: back, z1: z1 - GAP }, { mode: i === 1 ? 3 : 1, screws: 0.24 }); }, build: b => {
      const front = (a: number) => 4.14 + 0.11 * cos(a); b.put('chrome', lipOn(C, front, 0.12, 0.06, b.n, b.q >= 3 ? 12 : 4), undefined, ALLOY.polished); b.put('dark', ductOn(C, front, 0.12, 0.06, 0.5, 3.56, b.n, b.q >= 3 ? 7 : 3)); b.ring('dark', [[z1 - 0.02, -0.03], [3, -0.03], [4.02, -0.03]]);
      const wave = (p: number) => 2.75 + 0.3 * cos(p * 2); for (const s of SIDES) { b.panel({ at: s * HALF, half: HALF - GAP / 0.75, z0: z1 + GAP, z1: p => wave(p) - GAP }, { mode: 1, screws: 0.22 }); b.panel({ at: s * HALF, half: HALF - GAP / 0.7, z0: p => wave(p) + GAP, z1: p => front(p) - 0.15 }, { mode: 3, screws: 0.22 }); b.hatch(s * 0.8, 2.3, 0.3, 0.42, 3); }
      coreVessel(b, 0.52, -1.9, z1 + 0.02); b.ring('dark', [[z1 + 0.01, -0.3], [z1 + 0.01, -0.03]]); b.ring('steel', [[z1 - 0.012, -0.05], [z1 - 0.01, 0.006], [z1 + 0.014, 0.006], [z1 + 0.016, -0.05]], ALLOY.anodised); b.ring('dark', [[back - 0.02, -0.03], [-1.9, -0.03]]); casing(b, -4.18, back - 0.01, z => C.r(0, z) - 0.03, [0.1, 0.36, 0.64, 0.94], 6);
      for (const s of SIDES) b.pb.brk(s < 0 ? 'vent-' : 'vent+', () => b.panel({ at: s * 1.7, half: 0.92, z0: -2.3, z1: -1.84 }, { mode: 3, lift: 0.02, th: 0.032, screws: 0 }));
      b.probe(0.5, 3.7, 0.3); b.grip(0.3, 2.0, 0.2); electrode(b, 0.98, 0.14, -2.62, 0.5, 4); const lug = towLug(b, C.r(0, -2.05), -2.05, 0.62);
      return { fan: fanOf(b, 13, 0.12, 0.49, [0.18, 0.22], [0.5, 1.06], 0.06, 0.07, 0.013), spinner: lathe(prof([[0.14, 3.5, 1], [0.142, 3.68], [0.128, 3.9], [0.096, 4.12], [0.052, 4.34], [0.02, 4.46], [0, 4.49]]), b.q >= 3 ? 24 : 8, 0), fanZ: 3.64, fanMat: 'chrome', binder: V(0.96, 0.14, -2.62), frontZ: 4.25, ...lug, throat: (inner(b, 0.5, 3.52, 11), 0.36),
        hard: kitPoints({ L: 8.5, R: 0.78 } as EngineSpec, { throat: 0.36, tip: 0.72, mouth: 0.62, mouthZ: 4.18, ri: 0.49, spike: 4.49, zA: back, zB: -1.82, r: 0.66, spineA: 1.95, spineB: 3.3, spineY: 0.76, tailZ: -2.25, tailY: 0.62, side: 0.858, bottom: 0.974 }) };
    } };
  },
  // ---------------------------------------------------------------- Widder W-3: a battering ram on springs. Four short, thick shields stand up almost square to the wind
  odo: () => {
    const C = new Cell([[-3.5, 0.98, 0.98, 2], [-2.6, 1.14, 1.14, 2.2], [-1, 1.27, 1.26, 2.5], [1, 1.3, 1.29, 2.7], [2.4, 1.3, 1.3, 2.6], [3.1, 1.26, 1.26, 2.4], [3.5, 1.2, 1.2, 2.2]]);
    const z0 = 0.42, z1 = 1.98, h = 39 * D, flaps = four(45 * D, 135 * D, (at, inn): Klappe => ({ at, half: h, z0, z1, dir: -1, gain: inn ? 0.66 : 1.16, th: 0.085, inside: 'waffel', paint: [3, 1], rams: [-0.42, 0.42], foot: 0.22, lug: 0.82, bar: 0.046, band: 0.14, feat: [{ k: 'raise', x0: 0.05, x1: 0.47, y0: 0.08, y1: 0.92, d: 0.014 }, { k: 'raise', x0: 0.53, x1: 0.95, y0: 0.08, y1: 0.92, d: 0.014 }] }));
    return { skin: C, flaps, core: 0.96, paint: { front: [z1 + 0.04, 2.33] }, build: b => {
      const j = 6 * D - GAP / 1.3; b.put('steel', lipOn(C, () => 3.5, 0.22, 0.2, b.n, b.q >= 3 ? 14 : 5), undefined, ALLOY.iron); b.put('dark', ductOn(C, () => 3.5, 0.22, 0.2, 1.0, 2.7, b.n, b.q >= 3 ? 6 : 3)); b.ring('dark', [[z1, -0.06], [3.2, -0.06]]);
      // the ram ring: forged steel with notches, carried by rubber blocks
      b.ring('steel', [[2.5, -0.02], [2.54, 0.09], [2.7, 0.14], [3.05, 0.15], [3.22, 0.09], [3.28, -0.03]], ALLOY.iron); if (b.q >= 2) for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * TAU; b.put('rubber', rbox(0.26, 0.1, 0.17, 0.025), b.at(a, C.r(a, 2.42) + 0.03, 2.42)); b.put('chrome', cyl(0.03, 0.03, 0.05, 6), b.at(a, C.r(a, 2.42) + 0.09, 2.42)); if (i % 3) b.put('dark', rbox(0.1, 0.05, 0.3, 0.012), b.at(a + 0.2, C.r(a, 2.9) + 0.14, 2.9)); }
      for (let i = 0; i < 4; i++) b.panel({ at: i * HALF, half: PI / 4 - GAP / 1.3, z0: z1 + GAP, z1: 2.36 }, { mode: i % 2 ? 1 : 3, th: 0.055, screws: 0.16 });
      coreSpring(b, 0.98, z0 - 0.1, z1 + 0.04, 8); bulkhead(b, z1 + 0.03, 0.9, -1, 10); bulkhead(b, z0 - 0.05, 0.9, 1, 10); for (let i = 0; i < 4; i++) { const a = i * HALF; b.panel({ at: a, half: j, z0: z0 + GAP, z1: z1 - GAP }, { mode: 1, th: 0.055, screws: 0.16 }); if (b.q) b.put('steel', rbox(0.12, 0.13, z1 - z0, 0.02), b.at(a, C.r(a, 1.2) - 0.11, (z0 + z1) / 2), ALLOY.iron); }
      const back = -2.35; for (let i = 0; i < 4; i++) { b.panel({ at: i * HALF + PI / 4, half: PI / 4 - GAP / 1.2, z0: -0.95 + GAP, z1: z0 - GAP * 1.6 }, { mode: 1, th: 0.05, screws: 0.18, feat: [{ k: 'raise', x0: 0.07, x1: 0.93, y0: 0.14, y1: 0.86, d: 0.012 }] }); b.panel({ at: i * HALF, half: PI / 4 - GAP / 1.2, z0: back, z1: -0.95 - GAP }, { mode: i % 2 ? 3 : 1, th: 0.05, screws: 0.18 }); } b.ring('dark', [[back - 0.03, -0.055], [z0, -0.055]]);
      casing(b, -3.42, back - 0.02, z => C.r(0, z) - 0.06, [0.14, 0.86], 8, ALLOY.iron); if (b.q) b.put('dark', radial(() => rbox(0.03, 0.14, 0.7, 0.008).translate(0, C.r(0, -2.9) + 0.0, -2.88), b.q >= 3 ? 28 : 12));
      for (const s of SIDES) { b.pb.brk(s < 0 ? 'vent-' : 'vent+', () => b.panel({ at: s * HALF, half: 0.27, z0: -2.2, z1: -1.15 }, { mode: 3, lift: 0.045, th: 0.07, screws: 0.16, feat: [{ k: 'louver', x0: 0.14, x1: 0.86, y0: 0.14, y1: 0.86, d: 0.026, n: 6 }] })); b.hatch(s * 0.8, -0.3, 0.44, 0.4, 3); b.grip(s * 0.32, -1.4, 0.32); }
      electrode(b, 1.52, 0.26, -0.05, 0.8); const lug = towLug(b, C.r(0, -1.7), -1.72, 1.1);
      return { fan: fanOf(b, 16, 0.26, 0.99, [0.34, 0.4], [0.46, 1.0], 0.04, 0.08, 0.028), spinner: lathe(prof([[0.3, 2.62, 1], [0.3, 2.86], [0.26, 3.02, 1], [0.17, 3.08, 1], [0.14, 3.2], [0, 3.26]]), b.q >= 3 ? 30 : 12, 0), fanZ: 2.84, fanMat: 'steel', binder: V(1.48, 0.26, -0.05), frontZ: 3.5, ...lug, throat: (inner(b, 1.0, 2.66, 17), 0.94),
        hard: kitPoints({ L: 7, R: 1.3 } as EngineSpec, { throat: 0.94, tip: 0.595, mouth: 1.24, mouthZ: 3.45, ri: 0.99, spike: 3.26, zA: back, zB: z0 - 0.08, r: 1.22, spineA: 2.0, spineB: 2.36, spineY: 1.3, tailZ: -2.0, tailY: 1.18, side: 1.43, bottom: 1.556 }) };
    } };
  },
  // ---------------------------------------------------------------- VORTEX-09: everything turns the same way. Five wound flaps over a wound intercooler
  vortex: () => {
    const C = new Cell([[-3.1, 0.84, 0.84, 2], [-2.3, 1.02, 1.02, 2], [-1.2, 1.17, 1.17, 2], [0, 1.28, 1.28, 2], [1.2, 1.35, 1.35, 2], [2.3, 1.35, 1.35, 2], [2.9, 1.3, 1.3, 2], [3.1, 1.26, 1.26, 2]]);
    const z0 = -0.62, z1 = 1.72, h = 20 * D, AT = [30, 90, 150, -30, -150].map(v => v * D), pitch = 0.27, twist: [number, number] = [pitch, z1], end = (at: number) => (p: number) => z0 + 0.5 * Math.pow(abs(p - at) / h, 2.4);
    const flaps = AT.map((at, i): Klappe => ({ at, half: h, z0: end(at), z1, twist, dir: -1, gain: at > 0 ? 0.74 : 0.4, th: 0.034, inside: 'waffel', paint: [3, 1], rams: [0], foot: 0.36, lug: 0.95, band: 0.07, feat: [{ k: 'groove', x0: 0.14, x1: 0.86, y0: 0.12, y1: 0.95, d: 0.005, w: 0.01 }, ...(i % 2 ? [{ k: 'louver', x0: 0.34, x1: 0.66, y0: 0.5, y1: 0.78, d: 0.014, n: 5 } as Feat] : [])] }));
    return { skin: C, flaps, core: 0.98, build: b => {
      b.put('chrome', lipOn(C, () => 3.1, 0.17, 0.13, b.n, b.q >= 3 ? 14 : 5), undefined, ALLOY.polished); b.put('steel', ductOn(C, () => 3.1, 0.17, 0.13, 1.12, 2.72, b.n, b.q >= 3 ? 5 : 2), undefined, ALLOY.anodised); b.ring('dark', [[z1 - 0.02, -0.036], [2.95, -0.036]]);
      for (let i = 0; i < 6; i++) { const at = i * 60 * D + 30 * D, tw: [number, number] = [pitch, z1]; b.panel({ at, half: 29.6 * D, z0: z1 + GAP, z1: 2.34, twist: tw }, { mode: i % 2 ? 1 : 3, screws: 0.17 }); b.panel({ at: at + 30 * D, half: 29.6 * D, z0: 2.34 + GAP * 2, z1: 2.9, twist: tw }, { mode: 1, screws: 0.17 }); b.panel({ at: i * 60 * D, half: 9.6 * D, z0: z0 + GAP, z1: z1 - GAP, twist: tw }, { mode: 1, screws: 0.19 }); }
      b.panel({ at: -HALF, half: h - GAP / 1.3, z0: z0 + GAP, z1: z1 - GAP, twist }, { mode: 3, screws: 0.19 }); coreSwirl(b, 0.99, z0 - 0.08, z1 + 0.02, 22, pitch); bulkhead(b, z1 + 0.005, 0.86, -1, 12); bulkhead(b, z0 - 0.04, 0.86, 1, 12);
      for (const at of [...AT, -HALF]) b.panel({ at, half: h, z0: -1.62, z1: p => (at === -HALF ? z0 : end(at)(p)) - GAP * 1.6, twist }, { mode: 1, screws: 0.19 }); for (let i = 0; i < 6; i++) b.panel({ at: i * 60 * D, half: 9.6 * D, z0: -1.62, z1: z0 - GAP, twist }, { mode: 3, screws: 0.19 }); b.ring('dark', [[-1.65, -0.034], [z0, -0.034]]);
      casing(b, -3.02, -1.64, z => C.r(0, z) - 0.05, [0.12, 0.44, 0.9], 12);
      for (const s of SIDES) { b.pb.brk(s < 0 ? 'feed-' : 'feed+', () => { b.pipe('copper', [[s * 2.0, 0.86, -2.66], [s * 2.0, 1.27, -2.3], [s * 2.0, 1.32, -1.34], [s * 1.8, 1.32, -0.92], [s * 1.74, 1.0, -0.56]], 0.078, { clips: 0, bend: 0.3 }); if (!b.q) b.put('copper', rbox(0.16, 0.16, 1.5, 0.03), b.at(s * 2.0, 1.28, -1.7)); for (const z of [-2.2, -1.75, -1.35]) b.put('steel', rbox(0.24, 0.24, 0.06, 0.02), b.at(s * 2.0, 1.27, z)); }); b.pb.brk(s < 0 ? 'vent-' : 'vent+', () => b.panel({ at: s * 1.05, half: 0.36, z0: -1.58, z1: -0.74 }, { mode: 3, lift: 0.032, th: 0.05, screws: 0.15, feat: [{ k: 'louver', x0: 0.2, x1: 0.8, y0: 0.2, y1: 0.8, d: 0.018, n: 6 }] })); b.grip(s * 0.35, -1.3); }
      b.probe(0.3, 2.7); electrode(b, 1.56, -0.26, 2.12, 0.6); const lug = towLug(b, C.r(0, -1.95) + 0.0, -1.98);
      return { fan: fanOf(b, 28, 0.35, 1.1, [0.28, 0.32], [0.52, 1.08], 0.12, 0.08, 0.018), spinner: lathe(prof([[0.4, 2.52, 1], [0.4, 2.76], [0.35, 2.92], [0.22, 3.04], [0.1, 3.09], [0, 3.1]]), b.q >= 3 ? 48 : 14, 0), fanZ: 2.72, fanMat: 'steel', fanSpin: 0.81, openRotor: true, binder: V(1.52, -0.26, 2.12), frontZ: 3.1, ...lug, throat: (inner(b, 1.12, 2.62, 23), 0.75),
        hard: kitPoints({ L: 6.2, R: 1.36 } as EngineSpec, { open: 1.0, throat: 0.75, tip: 0.53, mouth: 1.28, mouthZ: 3.05, ri: 1.09, spike: 3.1, zA: -1.6, zB: z0 - 0.07, r: 1.16, spineA: 1.85, spineB: 2.75, spineY: 1.35, tailZ: -2.0, tailY: 1.07, side: 1.5, bottom: 1.46 }) };
    } };
  },
  // ---------------------------------------------------------------- CODEX-01: a compressor without a coat. Two staggered rows of short shingles bare four stages of blades
  codex: () => {
    const C = new Cell([[-3.13, 0.72, 0.72, 2], [-2.3, 0.9, 0.9, 2], [-1.3, 1.05, 1.05, 2], [-0.2, 1.16, 1.16, 2], [1, 1.24, 1.24, 2.1], [2.4, 1.25, 1.25, 2.2], [3.13, 1.17, 1.17, 2.1]]);
    const h = 23.5 * D, rows: [number, number, number[]][] = [[0.92, 1.98, [40, 90, 140]], [-0.24, 0.88, [65, 115, 165]]];
    const flaps = rows.flatMap(([a, z, at], k) => at.map((v): Klappe => ({ at: v * D, half: h, z0: p => a + 0.16 * Math.pow(abs(p - v * D) / h, 4), z1: z, dir: -1, gain: k ? 0.86 : 0.98, th: 0.032, inside: 'spant', paint: [k ? 3 : 1, k ? 1 : 3], rams: [0], foot: 0.18, lug: 0.62, bar: 0.028, band: 0.06, feat: [{ k: 'raise', x0: 0.12, x1: 0.88, y0: 0.16, y1: 0.86, d: 0.006 }] })));
    return { skin: C, flaps, core: 0.72, zone: (b, _slot, out) => { for (const [k, [a, z, at]] of rows.entries()) { const from = at[2] + 25, w = (360 - 150) / 3; for (let i = 0; i < 3; i++) b.panel({ at: out * (from + (i + 0.5) * w) * D, half: (w / 2 - 0.4) * D, z0: a + GAP, z1: z - GAP }, { mode: (i + k) % 2 ? 1 : 3, screws: 0.19 }); } }, build: b => {
      b.put('chrome', lipOn(C, () => 3.13, 0.16, 0.12, b.n, b.q >= 3 ? 14 : 5), undefined, ALLOY.polished); b.put('steel', ductOn(C, () => 3.13, 0.16, 0.12, 1.03, 2.8, b.n, b.q >= 3 ? 5 : 2), undefined, ALLOY.anodised); b.ring('dark', [[1.96, -0.036], [3.0, -0.036]]);
      for (let i = 0; i < 6; i++) b.panel({ at: (i * 60 + 15) * D, half: 29.6 * D, z0: 1.98 + GAP, z1: 2.95 }, { mode: i % 2 ? 1 : 3, screws: 0.17, feat: i === 2 ? [{ k: 'louver', x0: 0.3, x1: 0.7, y0: 0.3, y1: 0.7, d: 0.014, n: 5 }] : undefined });
      b.ring('steel', [[0.885, -0.05], [0.89, 0.007], [0.915, 0.007], [0.92, -0.05]], ALLOY.anodised); coreStages(b, 1.0, -0.3, 2.0, 7); bulkhead(b, 1.99, 0.78, -1, 12); bulkhead(b, -0.28, 0.7, 1, 12);
      for (let i = 0; i < 5; i++) b.panel({ at: (i * 72 + 36) * D, half: 35.6 * D, z0: -1.5, z1: -0.24 - GAP * 1.4 }, { mode: i % 2 ? 1 : 3, screws: 0.18 }); b.ring('dark', [[-1.53, -0.034], [-0.24, -0.034]]); casing(b, -3.05, -1.52, z => C.r(0, z) - 0.05, [0.12, 0.42, 0.9], 10);
      for (const s of SIDES) { b.pb.brk(s < 0 ? 'runner-' : 'runner+', () => { const a = 127 * D; b.panel({ at: s * a, half: 0.24, z0: 2.06, z1: 3.02, wide: z => 1 - 0.35 * soft(2.4, 3.0, z) }, { mode: 3, lift: 0.09, th: 0.06, screws: 0.16 }); b.put('steel', rbox(0.07, 0.09, 1.0, 0.02), b.at(s * a, C.r(a, 2.5) + 0.11, 2.52), ALLOY.iron); for (const z of [2.2, 2.8]) b.put('dark', rbox(0.2, 0.12, 0.07, 0.015), b.at(s * a, C.r(a, z) + 0.02, z)); }); b.pb.brk(s < 0 ? 'vent-' : 'vent+', () => b.panel({ at: s * 1.35, half: 0.36, z0: -1.44, z1: -0.42 }, { mode: 1, lift: 0.03, th: 0.05, screws: 0.15, feat: [{ k: 'louver', x0: 0.2, x1: 0.8, y0: 0.18, y1: 0.7, d: 0.018, n: 7 }] })); b.grip(s * 0.35, -1.1); }
      b.probe(0.25, 2.75); electrode(b, 1.48, 0.38, 2.45, 0.66); const lug = towLug(b, C.r(0, -1.2), -1.22, 0.95);
      return { fan: fanOf(b, 26, 0.3, 1.01, [0.26, 0.3], [0.5, 1.08], 0.1, 0.08, 0.017), spinner: lathe(prof([[0.33, 2.62, 1], [0.33, 2.88], [0.29, 3.08], [0.18, 3.34], [0.08, 3.58], [0, 3.7]]), b.q >= 3 ? 40 : 14, 0), fanZ: 2.84, fanSpin: 0.76, openRotor: true, binder: V(1.44, 0.38, 2.45), frontZ: 3.7, ...lug, throat: (inner(b, 1.03, 2.72, 21), 0.6),
        hard: kitPoints({ L: 6.26, R: 1.27 } as EngineSpec, { open: 0.81, throat: 0.6, tip: 0.53, mouth: 1.18, mouthZ: 3.08, ri: 1.0, spike: 3.7, zA: -1.48, zB: -0.32, r: 1.1, spineA: 2.05, spineB: 2.85, spineY: 1.25, tailZ: -1.35, tailY: 1.03, side: 1.47, bottom: 1.4 }) };
    } };
  },
  // ---------------------------------------------------------------- GPT-01: a cooling machine. Four grilles, louvred from edge to edge, over iced fins
  gpt01: () => {
    const C = new Cell([[-2.96, 0.76, 0.76, 2], [-2.2, 0.98, 0.98, 2], [-1.2, 1.15, 1.15, 2.1], [0, 1.25, 1.24, 2.4], [1.2, 1.27, 1.26, 2.65], [2.2, 1.25, 1.25, 2.6], [2.96, 1.17, 1.17, 2.3]]);
    const z0 = -0.78, z1 = 1.02, h = 31 * D, flaps = four(45 * D, 135 * D, (at, inn): Klappe => ({ at, half: h, z0, z1, dir: -1, gain: inn ? 0.44 : 0.86, th: 0.05, inside: 'rohr', paint: [1, 3], rams: [-0.36, 0.36], foot: 0.3, lug: 0.9, bar: 0.03, feat: [{ k: 'louver', x0: 0.07, x1: 0.48, y0: 0.08, y1: 0.92, d: 0.026, n: 9 }, { k: 'louver', x0: 0.52, x1: 0.93, y0: 0.08, y1: 0.92, d: 0.026, n: 9 }] }));
    return { skin: C, flaps, core: 0.94, build: b => {
      b.put('chrome', lipOn(C, () => 2.96, 0.17, 0.12, b.n, b.q >= 3 ? 14 : 5), undefined, ALLOY.polished); b.put('steel', ductOn(C, () => 2.96, 0.17, 0.12, 1.03, 2.56, b.n, b.q >= 3 ? 5 : 2), undefined, ALLOY.anodised); b.ring('dark', [[z1 - 0.02, -0.045], [2.8, -0.045]]);
      for (let i = 0; i < 4; i++) { const a = i * HALF; b.panel({ at: a + PI / 4, half: 44.6 * D, z0: z1 + GAP, z1: 1.9 - GAP }, { mode: i % 2 ? 3 : 1, screws: 0.18 }); b.panel({ at: a, half: 44.6 * D, z0: 1.9 + GAP, z1: 2.76 }, { mode: i % 2 ? 1 : 3, screws: 0.18 }); b.panel({ at: a, half: 13.6 * D, z0: z0 + GAP, z1: z1 - GAP }, { mode: 3, screws: 0.18 }); b.panel({ at: a + PI / 4, half: 44.6 * D, z0: -1.55, z1: z0 - GAP * 1.4 }, { mode: i % 2 ? 1 : 3, screws: 0.18 }); }
      coreRadiator(b, 0.93, z0 - 0.06, z1 + 0.02, 4); if (b.q >= 2) for (let i = 0; i < 4; i++) { const z = mixN(z0, z1, (i + 0.5) / 4); b.put('chrome', torus(0.985, 0.022, 5, b.q >= 3 ? 40 : 18), M4.t(0, 0, z + 0.12), ALLOY.polished); } bulkhead(b, z1 + 0.005, 0.8, -1, 12); bulkhead(b, z0 - 0.04, 0.8, 1, 12); b.ring('dark', [[-1.58, -0.034], [z0, -0.034]]); casing(b, -2.88, -1.57, z => C.r(0, z) - 0.05, [0.12, 0.46, 0.9], 10);
      for (const s of SIDES) { b.pb.brk(s < 0 ? 'foil-' : 'foil+', () => { b.put('hull', wing([[1.16, 0.95, 1.75, 0.09], [1.34, 0.7, 1.35, 0.06], [1.54, 0.25, 0.8, 0.032]], b.q >= 3 ? 8 : 2, b.q >= 3 ? 8 : 3, { mode: 3 }), M4.trs(0, -0.03, 0, 0, 0, 0, s, 1, 1)); }); b.pb.brk(s < 0 ? 'vent-' : 'vent+', () => b.panel({ at: s * HALF, half: 0.42, z0: -1.5, z1: -0.88 }, { mode: 1, lift: 0.03, th: 0.05, screws: 0.15 })); for (const a of [0.09, 0.17]) b.pipe('copper', [[s * a, C.r(a, 1.6), 1.5], [s * a, C.r(a, 1.2) + 0.05, 1.3], [s * a, C.r(a, 0) + 0.05, 0], [s * a, C.r(a, -1) + 0.05, -1.1], [s * a, C.r(a, -1.35), -1.35]], 0.026, { clips: 0.4 }); b.grip(s * 0.4, 2.3); b.hatch(s * 1.2, 1.45, 0.4, 0.4, 3); }
      b.probe(0.2, 2.55); electrode(b, 1.5, 0.16, 1.62, 0.62); const lug = towLug(b, C.r(0, -1.25) + 0.0, -1.28);
      return { fan: fanOf(b, 25, 0.3, 1.01, [0.27, 0.31], [0.5, 1.07], 0.1, 0.08, 0.018), spinner: lathe(prof([[0.35, 2.36, 1], [0.35, 2.62], [0.31, 2.8, 1], [0.25, 2.84, 1], [0.16, 3.05], [0, 3.21]]), b.q >= 3 ? 40 : 14, 0), fanZ: 2.58, fanSpin: 0.86, openRotor: true, binder: V(1.46, 0.16, 1.62), frontZ: 3.21, ...lug, throat: (inner(b, 1.03, 2.46, 21), 0.66),
        hard: kitPoints({ L: 5.93, R: 1.27 } as EngineSpec, { open: 0.89, throat: 0.66, tip: 0.51, mouth: 1.18, mouthZ: 2.92, ri: 1.0, spike: 3.21, zA: -1.53, zB: z0 - 0.07, r: 1.16, spineA: 1.95, spineB: 2.7, spineY: 1.25, tailZ: -1.45, tailY: 1.1, side: 1.55, bottom: 1.38 }) };
    } };
  },
  // ---------------------------------------------------------------- Khepra S6: a beetle that rolls up. Three armour rings span the whole back and rise one behind the other, two horns guard the mouth
  khepra: () => {
    const C = new Cell([[-2.81, 0.88, 0.86, 2], [-2.0, 1.1, 1.08, 2], [-1, 1.24, 1.22, 2.1], [0.2, 1.25, 1.25, 2.1], [1.4, 1.18, 1.17, 2.1], [2.2, 1.06, 1.05, 2.2], [2.81, 0.98, 0.97, 2.2]]);
    const h = 67 * D, w = 0.86, z1 = 1.42, flaps = [0, 1, 2].map((i): Klappe => ({ at: 0, half: h, z0: p => z1 - (i + 1) * w + 0.012 + 0.16 * Math.pow(abs(p) / h, 2.2), z1: z1 - i * w, dir: -1, gain: 0.5 + i * 0.12, th: 0.055, inside: 'waben', paint: i % 2 ? [3, 1] : [1, 3], rams: [-0.55, 0.55], foot: 0.16, lug: 0.5, bar: 0.03, band: 0.06, feat: [{ k: 'raise', x0: 0.05, x1: 0.95, y0: 0.2, y1: 0.9, d: 0.01 }, { k: 'groove', x0: 0.46, x1: 0.54, y0: 0.05, y1: 0.95, d: 0.008, w: 0.014 }] }));
    return { skin: C, flaps, core: 0.94, paint: { front: [z1 + 0.05, 1.98] }, build: b => {
      const z0 = z1 - 3 * w, front = (a: number) => 2.72 + 0.09 * cos(a); b.put('chrome', lipOn(C, front, 0.16, 0.11, b.n, b.q >= 3 ? 14 : 5), undefined, ALLOY.brass); b.put('dark', ductOn(C, front, 0.16, 0.11, 0.86, 2.3, b.n, b.q >= 3 ? 6 : 2)); b.ring('dark', [[z1 - 0.02, -0.05], [2.55, -0.05]]);
      for (let i = 0; i < 5; i++) { const at = i * 72 * D; b.panel({ at, half: 35.4 * D, z0: z1 + GAP, z1: p => 2.02 + 0.12 * cos((p - at) * 2.5) }, { mode: i % 2 ? 3 : 1, th: 0.045, screws: 0.17 }); b.panel({ at, half: 35.4 * D, z0: p => 2.02 + 0.12 * cos((p - at) * 2.5) + GAP * 2, z1: p => front(p) - 0.2 }, { mode: 3, th: 0.05, lift: 0.014, screws: 0.17 }); }
      coreHive(b, 0.98, z0 - 0.1, z1 + 0.03); bulkhead(b, z1 + 0.005, 0.72, -1, 10); for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) b.panel({ at: PI + (k - 1) * 75.3 * D, half: 37.2 * D, z0: z1 - (i + 1) * w + GAP, z1: z1 - i * w - GAP }, { mode: (i + k) % 2 ? 1 : 3, th: 0.045, screws: 0.19 });
      for (const i of [1, 2]) b.ring('steel', [[z1 - i * w - 0.03, -0.12], [z1 - i * w - 0.028, -0.062], [z1 - i * w + 0.028, -0.062], [z1 - i * w + 0.03, -0.12]], ALLOY.brass); // (the frames the shells are hinged to)
      for (let i = 0; i < 3; i++) b.panel({ at: (i * 120 + 60) * D, half: 59.5 * D, z0: -1.95, z1: p => z0 - GAP * 2 + (abs(((p + PI) % TAU + TAU) % TAU - PI) < h ? 0.16 * Math.pow(abs(((p + PI) % TAU + TAU) % TAU - PI) / h, 2.2) : 0) }, { mode: i === 1 ? 1 : 3, th: 0.05, screws: 0.19 }); b.ring('dark', [[-1.98, -0.045], [z0, -0.045]]); casing(b, -2.74, -1.97, z => C.r(0, z) - 0.05, [0.16, 0.86], 10, ALLOY.brass);
      for (const s of SIDES) { b.pb.brk(s < 0 ? 'guard-' : 'guard+', () => { const p = (a: number, r: number, z: number) => V(sin(s * a) * r, cos(a) * r, z); horn(b, [p(2.25, 1.16, 1.05), p(2.27, 1.33, 1.42), p(2.3, 1.4, 1.95), p(2.3, 1.36, 2.5), p(2.26, 1.22, 3.0), p(2.2, 1.0, 3.42), p(2.12, 0.82, 3.66)], 0.115, 0.022); b.put('steel', rbox(0.3, 0.14, 0.34, 0.04), b.at(s * 2.25, 1.17, 1.08), ALLOY.brass); b.panel({ at: s * 2.25, half: 0.19, z0: 0.78, z1: 1.3 }, { mode: 1, lift: 0.055, th: 0.06, screws: 0.14 }); /* a painted shoe round the root */ }); b.pb.brk(s < 0 ? 'vent-' : 'vent+', () => b.panel({ at: s * 1.62, half: 0.42, z0: -1.9, z1: -1.26 }, { mode: 3, lift: 0.032, th: 0.055, screws: 0.15 })); }
      electrode(b, 1.56, -0.12, 0.98, 0.7); const lug = towLug(b, C.r(0, -1.62) + 0.0, -1.66);
      return { fan: fanOf(b, 12, 0.24, 0.85, [0.32, 0.38], [0.46, 1.0], 0.08, 0.08, 0.022), spinner: lathe(prof([[0.28, 2.16, 1], [0.28, 2.38], [0.22, 2.52], [0.1, 2.6], [0, 2.62]]), b.q >= 3 ? 32 : 12, 0), fanZ: 2.36, fanMat: 'copper', fanSpin: 0.49, openRotor: true, binder: V(1.52, -0.12, 0.98), frontZ: 3.73, ...lug, throat: (inner(b, 0.86, 2.26, 13), 0.8),
        hard: kitPoints({ L: 5.62, R: 1.246 } as EngineSpec, { open: 1.09, throat: 0.8, tip: 0.48, mouth: 1.0, mouthZ: 2.7, ri: 0.84, spike: 2.62, zA: -1.92, zB: z0 - 0.08, r: 1.17, spineA: 1.5, spineB: 2.4, spineY: 1.14, tailZ: -1.85, tailY: 1.1, side: 1.56, bottom: 1.55 }) };
    } };
  },
};
/** rear edge of the ring that a toothed jaw closes against */
function at0(flaps: Klappe[], at: number) { const f = flaps.find(k => abs(((k.at - at) % TAU + TAU + PI) % TAU - PI) < 0.2)!, z = f.z1 as (p: number) => number; return (p: number) => { const u = p - at; return abs(u) < f.half ? z(f.at + u) + GAP * 1.6 : 1.64; }; }

const made = new Map<string, CellPlan>();
/** The remade cell of a racer, or null while it still has its old engine. */
/** Flaps that would touch a neighbour or the other side of the pod before they are wide open: racer, number of the flap, farthest opening (measured). */
const TIGHT: Record<string, Record<number, number>> = { mavik: { 2: 0.56, 3: 0.56 }, brute: { 2: 0.46, 3: 0.46 }, rattis: { 1: 0.43, 3: 0.74 }, khepra: { 1: 0.62 }, silex: { 0: 0.72, 2: 0.7 }, helix: { 2: 0.56 }, aldo: { 3: 0.9, 4: 0.86 }, manta: { 1: 0.6 }, bastion: { 2: 0.46 }, cyclone: { 4: 0.76 }, halo: { 3: 0.98 } };
/** From the chase camera a flap is as big as it is tall: it stands up as far as it can, but its end never leaves the skin by more than `REACH` m (rock walls). */
const WIDER = 1.42, REACH = 2.4;
function standUp(id: string, plan: CellPlan) {
  const at = (v: Field['z0'], a: number) => (typeof v === 'number' ? v : v(a));
  plan.flaps.forEach((f, i) => { const long = abs(at(f.z1, f.at) - at(f.z0, f.at)), most = min(long * 0.966 > REACH ? Math.asin(REACH / long) / 1.05 : 1.24, TIGHT[id]?.[i] ?? 9); f.gain = max(f.gain, min(f.gain * WIDER, most)); });
  return plan;
}
export function cellOf(id: string): CellPlan | null {
  const make = PLANS[id]; if (!make) return null; let p = made.get(id); if (!p) made.set(id, p = standUp(id, make({} as EngineSpec))); return p;
}
export const isCell = (id: string) => id in PLANS;

/** Everything of the engine that does not move and is the same on both banks. */
export function buildCell(id: string, spec: EngineSpec, seg: number, pb: PartBuilder) {
  const plan = cellOf(id)!, b = new Bau(pb, plan.skin, spec.L, seg); b.id = id; const { throat, jet, ...rest } = plan.build(b);
  const on = plan.paint?.skin && b.guest ? b.guest : b;
  return { ...rest, busy: on.busy, relief: on.relief, ...(jet ?? roundNozzle(pb, throat, -spec.L / 2, spec.L, seg, seg >= 24)) };
}
/** What stays shut in the flap zone of one engine of a bank. */
export function cellZone(pb: PartBuilder, plan: CellPlan, slot: number, out: -1 | 1, seg: number, L: number, off: THREE.Vector3) {
  plan.zone?.(new Bau(pb, plan.skin, L, seg, M4.t(off.x, off.y, off.z)), slot, out);
}
export { flapHinge };
export type { CellPlan } from './podCellShop';
