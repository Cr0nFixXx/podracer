// Older designs that stay as a look to choose beside the rework (plan step 3ZH, issue 32): the round, closed bodies of the racers before they got an architecture
// of their own. Taken over unchanged from the state before 7b8e256. Stiletto, Boreas and Starling followed with block B (3ZJ). The others the client named
// (Vanta, CODEX, GPT, VORTEX) follow with their block: until then the design they fly today is the only one they have. Material-free, runs in the node audit.
import { ALLOY, Cell, ductOn, lipOn, mixN, type Field, type Klappe } from './forge';
import { M4, cyl, lathe, prof, radial, rbox, sphere, torus, type MatKey } from './podKit';
import { Bau, D, GAP, HALF, PI, SIDES, TAU, V, bulkhead, casing, coreRadiator, coreVessel, electrode, fanOf, four, inner, keel, kitPoints, rails, towLug, type CellPlan } from './podCellShop';
import type { EngineSpec } from './podParts';

const { abs, cos, min } = Math;

/** Burner drum with its cans, the machinery under the petals of the older Aurora. */
function coreBurner(b: Bau, r: number, z0: number, z1: number, n: number) {
  const L = z1 - z0, Z = (t: number) => z0 + t * L;
  b.round('steel', [[r * 0.97, z0], [r, Z(0.28)], [r * 1.1, Z(0.3), 1], [r * 1.1, Z(0.33), 1], [r * 0.99, Z(0.35)], [r * 0.95, Z(0.62)], [r * 1.05, Z(0.64), 1], [r * 1.05, Z(0.67), 1], [r * 0.9, Z(0.7)], [r * 0.84, z1]], ALLOY.titan); if (b.q < 2) return;
  b.bolts(r * 1.095, 40, 0.013, Z(0.315), true); b.bolts(r * 1.045, 36, 0.013, Z(0.655), true);
  for (let i = 0; i < 5; i++) b.put('steel', torus(r * 0.9, 0.018, 4, b.q >= 4 ? b.n : 40), M4.t(0, 0, Z(0.75 + i * 0.05)));
  for (let i = 0; i < n; i++) {
    const a = (i + 0.5) / n * TAU, m = b.at(a, r * 1.09, Z(0.37)), l = L * 0.26;
    b.turn('copper', m, [[0, 0], [0.036, 0], [0.062, 0.04], [0.066, l * 0.42], [0.076, l * 0.44, 1], [0.076, l * 0.52, 1], [0.066, l * 0.54], [0.056, l * 0.92], [0.03, l], [0, l]], 14, i % 3 ? ALLOY.burnt : ALLOY.brass); if (b.q < 3) continue;
    b.pipe('copper', [[a + 0.03, r * 1.12, Z(0.63)], [a + 0.05, r * 1.24, Z(0.665)], [a + 0.02, r * 1.2, Z(0.72)]], 0.0095, { clips: 0, ends: false, bend: 0.04 });
    if (i % 2) { b.put('chrome', cyl(0.018, 0.024, 0.075, 8), b.at(a, r * 1.09 + 0.098, Z(0.47)), ALLOY.polished); b.pipe('rubber', [[a, r * 1.09 + 0.13, Z(0.47)], [a + 0.09, r * 1.09 + 0.135, Z(0.42)], [a + 0.14, r * 1.09, Z(0.26)]], 0.009, { clips: 0, ends: false, bend: 0.05 }); }
  }
  b.put('copper', torus(r * 1.2, 0.017, 6, b.n), M4.t(0, 0, Z(0.72))); b.put('copper', torus(r * 1.13, 0.013, 6, b.n), M4.t(0, 0, Z(0.24))); b.put('rubber', torus(r * 1.1, 0.012, 5, b.n), M4.t(0, 0, Z(0.2)));
  if (b.q < 3) return;
  for (const [a, z, w, l] of [[0.6, 0.1, 0.2, 0.26], [2.2, 0.12, 0.22, 0.24], [-0.9, 0.1, 0.18, 0.28], [-2.4, 0.13, 0.2, 0.22], [2.7, 0.86, 0.18, 0.2], [-0.5, 0.87, 0.2, 0.2]]) {
    const m = b.at(a, r + 0.045, Z(z)); b.put('dark', rbox(w, 0.085, l, 0.014), m); for (let i = 0; i < 5; i++) b.put('steel', rbox(w * 0.84, 0.016, 0.014, 0.003), m.clone().multiply(M4.t(0, 0.05, (i - 2) * l * 0.17))); b.put('glow', sphere(0.009, 6, 4), m.clone().multiply(M4.t(w * 0.36, 0.048, l * 0.42)));
  }
  b.pipe('chrome', [[0.35, r * 0.96, Z(0.95)], [0.35, r * 1.2, Z(0.9)], [0.35, r * 1.27, Z(0.4)], [0.62, r * 1.26, Z(0.3)], [0.62, r * 1.05, Z(0.02)]], 0.024); b.pipe('steel', [[2.0, r * 0.96, Z(0.95)], [2.0, r * 1.2, Z(0.88)], [1.9, r * 1.28, Z(0.35)], [1.9, r * 1.05, Z(0.02)]], 0.026, { alloy: ALLOY.titan });
  b.pipe('steel', [[-0.62, r * 0.96, Z(0.95)], [-0.62, r * 1.2, Z(0.9)], [-0.55, r * 1.28, Z(0.38)], [-0.55, r * 1.05, Z(0.02)]], 0.026, { alloy: ALLOY.titan }); b.pipe('chrome', [[-2.3, r * 0.96, Z(0.95)], [-2.3, r * 1.2, Z(0.86)], [-2.1, r * 1.27, Z(0.42)], [-2.1, r * 1.05, Z(0.02)]], 0.022);
  b.loom([[1.05, r * 1.24, Z(0.97)], [1.0, r * 1.29, Z(0.5)], [1.05, r * 1.2, Z(0.03)]], 6, 0.0085, ['rubber', 'copper', 'rubber']); b.loom([[-1.2, r * 1.24, Z(0.97)], [-1.15, r * 1.29, Z(0.5)], [-1.2, r * 1.2, Z(0.03)]], 6, 0.0085, ['rubber', 'rubber', 'copper']);
}

export const CLASSICS: Record<string, (e: EngineSpec) => CellPlan> = {
  // ---------------------------------------------------------------- Aurora XR-7: a smooth nacelle that opens like a blossom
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
};
