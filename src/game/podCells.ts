// The remade engine cells (plan steps 3Q and 3MA to 3MG). Every racer has a body, a core and a way to open of its own:
//   Aurora blossom · Gabbro jaws · Sextant back plates · Quartett umbrella leaves · Stiletto arrows · Tyr wing cases · Boreas shutters.
// What the racers share is the workshop (`Bau`), never a finished set of parts. Material-free, runs in the node audit.
// Workshop and shared machinery: podCellShop.ts. The other eleven racers: podCells2.ts.
import * as THREE from 'three';
import { ALLOY, Cell, ductOn, flapHinge, lipOn, mixN, pipeOn, soft, wing, type Feat, type Field, type Klappe } from './forge';
import { M4, cyl, lathe, prof, rbox, torus, type PartBuilder } from './podKit';
import { roundNozzle } from './podEngineKit';
import { Bau, D, GAP, HALF, PI, SIDES, TAU, V, fanOf, four, kitPoints, towLug, electrode, casing, inner, bulkhead, coreDrum, coreCoils, coreHive, coreRadiator, coreSwirl, coreStages, horn, type CellPlan } from './podCellShop';
import { LATE } from './podCells2';
import POSTS from './podPosts.json';
import { FRAMES } from './podCells3';
import { CLASSICS } from './podClassics';
import { fitTrim, splitTrim } from './podTrim';
import type { EngineSpec } from './podParts';

const { sin, cos, abs, max, min } = Math;

const PLANS: Record<string, (e: EngineSpec) => CellPlan> = {
  ...LATE,
  ...FRAMES,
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
      b.round('dark', [[0.6, 3.3], [0.49, 3.3]]); b.round('steel', [[0.578, 3.28], [0.578, 3.345, 1], [0.5, 3.345, 1], [0.5, 3.24]], ALLOY.titan);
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

const made = new Map<string, CellPlan>();
/** The remade cell of a racer, or null while it still has its old engine. */
/** Flaps that would touch a neighbour or the other side of the pod before they are wide open: racer, number of the flap, farthest opening (measured). */
const TIGHT: Record<string, Record<number, number>> = { mavik: { 2: 0.56, 3: 0.56 }, brute: { 2: 0.46, 3: 0.46 }, rattis: { 1: 0.43, 3: 0.74 }, khepra: { 1: 0.62 }, silex: { 0: 0.72, 2: 0.7 }, helix: { 2: 0.56 }, aldo: { 3: 0.9, 4: 0.86 }, manta: { 1: 0.6 }, bastion: { 2: 0.46 }, cyclone: { 4: 0.76 }, halo: { 3: 0.98 } };
/** From the chase camera a flap is as big as it is tall: it stands up as far as it can, but its end never leaves the skin by more than `REACH` m (rock walls). */
const WIDER = 1.42, REACH = 2.4;
function standUp(id: string, plan: CellPlan) {
  const at = (v: Field['z0'], a: number) => (typeof v === 'number' ? v : v(a));
  plan.flaps.forEach((f, i) => { if (f.cast) return; /* (its way is set by its own frame) */ const long = abs(at(f.z1, f.at) - at(f.z0, f.at)), most = min(long * 0.966 > REACH ? Math.asin(REACH / long) / 1.05 : 1.24, TIGHT[id]?.[i] ?? 9); f.gain = max(f.gain, min(f.gain * WIDER, most)); });
  return plan;
}
export function cellOf(id: string): CellPlan | null {
  const [own, key] = splitTrim(id), make = (key[0] === '1' && CLASSICS[own]) || PLANS[own]; if (!make) return null;
  let p = made.get(id); if (!p) { p = !key || key[0] === '1' ? standUp(own, make({} as EngineSpec)) : cellOf(own)!; made.set(id, p = key ? fitTrim(p, key) : p); } return p;
}
export const isCell = (id: string) => splitTrim(id)[0] in PLANS;
/** Paint of the racers with an architecture of their own: matt and chipped. Their older look keeps the smooth one. */
export const worksPaint = (id: string) => { const [own, key] = splitTrim(id); return own in FRAMES && !(key[0] === '1' && own in CLASSICS); };

/** Everything of the engine that does not move and is the same on both banks. */
export function buildCell(id: string, spec: EngineSpec, seg: number, pb: PartBuilder) {
  const plan = cellOf(id)!, b = new Bau(pb, plan.skin, spec.L, seg); b.id = splitTrim(id)[0]; b.sheets = plan.sheets && { ...plan.sheets, gone: [] }; const { throat, jet, ...rest } = plan.build(b); b.bare(); b.posts((POSTS as Record<string, number[][]>)[b.id] ?? []);
  const on = plan.paint?.skin && b.guest ? b.guest : b;
  return { ...rest, busy: on.busy, relief: on.relief, ...(jet ?? roundNozzle(pb, throat, -spec.L / 2, spec.L, seg, seg >= 24)) };
}
/** What stays shut in the flap zone of one engine of a bank. */
export function cellZone(pb: PartBuilder, plan: CellPlan, slot: number, out: -1 | 1, seg: number, L: number, off: THREE.Vector3) {
  plan.zone?.(new Bau(pb, plan.skin, L, seg, M4.t(off.x, off.y, off.z)), slot, out);
}
export { flapHinge };
export type { CellPlan } from './podCellShop';
