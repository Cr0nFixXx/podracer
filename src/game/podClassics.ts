// Older designs that stay as a look to choose beside the rework (plan step 3ZH, issue 32): the round, closed bodies of the racers before they got an architecture
// of their own. Taken over unchanged from the state before 7b8e256. Stiletto, Boreas and Starling followed with block B (3ZJ), Vanta, CODEX, GPT-01
// and VORTEX-09 with block C, Khepra, Bastion, Silex, Vesper, Voltspire, Tarn Cyclone and Halo-9 with block D. Material-free, runs in the node audit.
import { ALLOY, Cell, clamp01, ductOn, lipOn, mixN, panelOf, pipeOn, ringOn, soft, underOf, vane, wing, type Feat, type Field, type Klappe } from './forge';
import { M4, PartBuilder, cyl, lathe, prof, radial, rbox, sphere, torus, type MatKey } from './podKit';
import { Bau, D, GAP, HALF, PI, SIDES, TAU, V, bulkhead, casing, coreHive, coreRadiator, coreStages, coreSwirl, coreVessel, electrode, fanOf, four, horn, inner, keel, kitPoints, rails, towLug, type CellPlan } from './podCellShop';
import { coreField, coreHoist, coreReactor, coreStack, nose, vent } from './podCells2';
import type { EngineSpec } from './podParts';

const { abs, cos, floor, max, min, pow, sin } = Math;
const E = (L: number, R: number) => ({ L, R } as EngineSpec);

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

/** value for „Ultra“ and above, value below */ const fine = (b: Bau, hi: number, lo: number) => (b.q >= 3 ? hi : lo);
/** part of the right (+) or left (-) flank, see podCells2.ts */ const pm = (id: string, s: number) => id + (s < 0 ? '-' : '+');
/** Light behind ribs of black ceramic (Vanta Rift). */
function coreRift(b: Bau, r: number, z0: number, z1: number) {
  const L = z1 - z0, n = b.q >= 3 ? 18 : 10; b.round('glow', [[r * 0.5, z0], [r * 0.72, z0 + L * 0.35], [r * 0.78, z0 + L * 0.7], [r * 0.6, z1]]); if (!b.q) return;
  for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * TAU; b.put('dark', wing([[0, L * 0.47, L * 0.94, 0.05], [0.12, L * 0.45, L * 0.9, 0.04], [0.24, L * 0.4, L * 0.8, 0.022]], 3, fine(b, 6, 3)), b.at(a, r * 0.76, (z0 + z1) / 2).multiply(M4.trs(0, 0, 0, 0, 0, HALF))); }
  if (b.q < 2) return; for (const t of [0.12, 0.5, 0.88]) b.round('chrome', [[r * 0.9, z0 + t * L - 0.03], [r * 1.05, z0 + t * L - 0.024, 1], [r * 1.05, z0 + t * L + 0.024, 1], [r * 0.9, z0 + t * L + 0.03]], ALLOY.polished);
  if (b.q >= 3) for (const t of [0.12, 0.5, 0.88]) b.bolts(r * 1.045, 26, 0.012, z0 + t * L, true);
}

/** Hub of an open rotor: cone, a ring on twelve vanes that carries the rams, oil lines (Tarn Cyclone). */
function coreHub(b: Bau, z0: number, z1: number) {
  b.round('steel', [[1.08, z0], [1.03, z0 + 0.5], [0.87, z0 + 1.15], [0.71, z1 - 0.1], [0.66, z1 + 0.22]], ALLOY.titan); if (!b.q) return;
  b.round('steel', [[0.9, 0.95], [1.0, 0.965, 1], [1.0, 1.235, 1], [0.9, 1.25]], ALLOY.iron); b.bolts(0.995, 30, 0.016, 1.1, true);
  b.put('steel', radial(() => vane(0.68, 0.94, [0.2, 0.22], [0.25, 0.3], 0, 0.05, 0.02, 2, fine(b, 4, 2)), 12), M4.t(0, 0, 1.12)); if (b.q < 2) return;
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * TAU + 0.26; b.pipe('copper', [[a, 1.02, z0 + 0.06], [a, 1.15, z0 + 0.24], [a + 0.22, 1.1, 0.42], [a + 0.22, 1.02, 0.94]], 0.021, { clips: 0.3 }); if (b.q < 3) continue;
    const m = b.at(a + 0.55, 1.07, z0 + 0.4); b.put('dark', rbox(0.22, 0.12, 0.34, 0.02), m); for (let k = 0; k < 5; k++) b.put('steel', rbox(0.19, 0.03, 0.02, 0.004), m.clone().multiply(M4.t(0, 0.07, (k - 2) * 0.06)));
  }
  b.put('copper', torus(1.09, 0.022, 6, b.n), M4.t(0, 0, z0 + 0.16), ALLOY.brass); b.bolts(1.05, 34, 0.015, z0 + 0.08, true);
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
  // ---------------------------------------------------------------- Vanta Rift: four claws around a cell of light. The body itself is a mouth: two jaws, hinged at the neck, gape towards the wind
  vanta: () => {
    const C = new Cell([[-4.1, 0.7, 0.7, 2], [-3.2, 0.85, 0.86, 2], [-2, 0.95, 0.98, 2.1], [-0.6, 1.01, 1.07, 2.3], [0.8, 1.05, 1.12, 2.5], [2, 1.03, 1.09, 2.4], [2.9, 0.98, 1.02, 2.2], [3.45, 0.93, 0.96, 2]]);
    const claw = new Cell([[1.9, 1.08, 1.14, 2.3], [2.7, 1.19, 1.24, 2.2], [3.6, 1.2, 1.24, 2.1], [4.4, 1.04, 1.08, 2], [5.02, 0.82, 0.84, 2]]);
    const z0 = -0.95, h = 57 * D, beak = (at: number) => (p: number) => 1.72 + 0.32 * pow(max(0, 1 - abs(p - at) / h), 1.4);
    const flaps = [0, PI].map((at, i): Klappe => ({ at, half: h, z0, z1: beak(at), dir: 1, gain: i ? 0.27 : 0.46, th: 0.055, inside: 'waffel', paint: i ? [3, 1] : [1, 3], rams: [-0.46, 0.46], foot: 0.4, lug: 1.45, bar: 0.04, band: 0.1, feat: [{ k: 'raise', x0: 0.46, x1: 0.54, y0: 0.06, y1: 0.92, d: 0.012 }, { k: 'louver', x0: 0.18, x1: 0.38, y0: 0.2, y1: 0.55, d: 0.018, n: 6 }, { k: 'louver', x0: 0.62, x1: 0.82, y0: 0.2, y1: 0.55, d: 0.018, n: 6 }] }));
    return { skin: C, flaps, core: 0.76, build: b => {
      b.put('chrome', lipOn(C, () => 3.45, 0.15, 0.09, b.n, fine(b, 12, 5)), undefined, ALLOY.anodised); b.put('dark', ductOn(C, () => 3.45, 0.15, 0.09, 0.86, 2.6, b.n, fine(b, 6, 2))); b.ring('dark', [[1.7, -0.05], [3.32, -0.05]]);
      for (let i = 0; i < 4; i++) { const a = i * HALF; b.panel({ at: a, half: PI / 4 - GAP, z0: p => (i % 2 ? 1.72 : beak(i ? PI : 0)(p)) + GAP * 1.6, z1: 2.5 - GAP }, { mode: i % 2 ? 1 : 3, th: 0.04, screws: 0.18 }); b.panel({ at: a + PI / 4, half: PI / 4 - GAP, z0: 2.5 + GAP, z1: 3.27 }, { mode: 1, th: 0.04, screws: 0.18 }); }
      // flank: two plates of black ceramic, the rift glows between them
      for (const s of SIDES) { for (const e of SIDES) b.panel({ at: s * HALF + e * 17.4 * D, half: 15.2 * D, z0: z0 + GAP, z1: 1.72 - GAP }, { mode: 3, th: 0.045, screws: 0.18 }); b.put('glow', ringOn(C, [[z0 + 0.06, -0.075], [z0 + 0.08, -0.05], [1.62, -0.05], [1.64, -0.075]], 3, { a0: s * HALF - 0.05, a1: s * HALF + 0.05 })); }
      coreRift(b, 0.78, z0 - 0.04, 1.74); bulkhead(b, 1.73, 0.62, -1, 12); bulkhead(b, z0 - 0.02, 0.5, 1, 12);
      const back = -2.5; for (let i = 0; i < 4; i++) { const a = i * HALF + PI / 4; b.panel({ at: a, half: PI / 4 - GAP, z0: back, z1: -1.75 - GAP }, { mode: i % 2 ? 3 : 1, screws: 0.19 }); b.panel({ at: i * HALF, half: PI / 4 - GAP, z0: -1.75 + GAP, z1: z0 - GAP * 1.6 }, { mode: i % 2 ? 1 : 3, screws: 0.19 }); } b.ring('dark', [[back - 0.03, -0.034], [z0, -0.034]]); casing(b, -4.02, back - 0.02, z => C.r(0, z) - 0.045, [0.1, 0.38, 0.66, 0.92], 9, ALLOY.anodised);
      for (const s of SIDES) {
        b.pb.brk(pm('talon', s), () => { for (const a of [47, 133]) { const f: Field = { at: s * a * D, half: 0.47, z0: 2.02, z1: 5.0, wide: z => 1 - 0.86 * pow(clamp01((z - 2.3) / 2.7), 1.7) }; b.put('hull', panelOf(claw, f, b.seg, { L: b.L, mode: 3, th: 0.075, lift: 0.03, rad: 0.03, feat: [{ k: 'raise', x0: 0.42, x1: 0.58, y0: 0.05, y1: 0.9, d: 0.014 }] })); b.put('hull', underOf(claw, f, 'spant', 0.03, 0.075, b.L)); if (b.q) { b.put('glow', pipeOn([2.3, 2.9, 3.5, 4.1, 4.6].map(z => { const q = claw.r(a * D, z) - 0.075; return V(sin(s * a * D) * q, cos(a * D) * q, z); }), 0.02, 6)); b.put('steel', rbox(0.34, 0.16, 0.5, 0.04), b.at(s * a * D, C.r(a * D, 2.3) + 0.05, 2.3), ALLOY.anodised); } } });
        b.pb.brk(pm('vent', s), () => b.panel({ at: s * HALF, half: 0.46, z0: -2.44, z1: -1.58 }, { mode: 3, lift: 0.03, th: 0.046, screws: 0.15, feat: [{ k: 'louver', x0: 0.18, x1: 0.82, y0: 0.18, y1: 0.82, d: 0.018, n: 6 }] })); b.hatch(s * 0.7, -1.35, 0.36, 0.4, 3); b.grip(s * 0.5, -2.1);
      }
      for (const z of [0.3, -1.33]) electrode(b, 1.33, 0.02, z, 0.62); const lug = towLug(b, C.r(0, -1.6), -1.62, 0.9);
      return { fan: fanOf(b, 9, 0.24, 0.845, [0.32, 0.46], [0.5, 1.08], 0.1, 0.09, 0.026), spinner: lathe(prof([[0.28, 2.5, 1], [0.28, 2.76], [0.23, 3.02], [0.13, 3.24], [0.05, 3.36], [0, 3.4]]), fine(b, 36, 12), 0), fanZ: 2.76, fanMat: 'chrome', fanSpin: 0.37, openRotor: true, binder: V(1.3, 0.02, 0.3), frontZ: 5.02, ...lug, throat: (inner(b, 0.86, 2.56, 15), 0.62),
        hard: kitPoints({ L: 8.2, R: 0.93 } as EngineSpec, { open: 0.84, throat: 0.62, tip: 0.697, mouth: 0.97, mouthZ: 3.4, ri: 0.84, spike: 3.4, zA: -2.46, zB: -1.04, r: 0.96, spineA: 2.12, spineB: 2.7, spineY: 1.08, tailZ: -2.9, tailY: 0.9, side: 1.367, bottom: 1.73 }) };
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
  // ---------------------------------------------------------------- Quill Voltspire: a reactor under eight leaves. They meet in a zigzag and part like four beaks, front half backwards, rear half forwards
  volt: () => {
    const C = new Cell([[-3.5, 0.72, 0.72, 2], [-2.7, 0.89, 0.89, 2], [-1.7, 0.99, 0.99, 2.15], [0, 1.02, 1.02, 2.35], [1.7, 1.0, 1.0, 2.25], [2.8, 0.97, 0.97, 2.1], [3.5, 0.91, 0.91, 2]]);
    const z0 = -1.8, z1 = 1.62, h = 28 * D, places = [42, 138, -42, -138], bolt = (at: number) => (p: number) => { const u = (p - at) / h * 1.25 + 0.25; return -0.09 + 0.2 * (1 - 4 * abs(u - floor(u) - 0.5)); };
    const flaps = places.flatMap((v, i): Klappe[] => { const at = v * D, seam = bolt(at), out = v > 0, same = { at, half: h, th: 0.036, inside: 'spant' as const, rams: [0], bar: 0.026, band: 0.05 }; return [
      { ...same, z0: p => seam(p) + GAP, z1, dir: -1, gain: out ? 0.8 : 0.46, paint: i % 2 ? [3, 1] : [1, 3], foot: 0.34, lug: 1.02, feat: [{ k: 'raise', x0: 0.44, x1: 0.56, y0: 0.24, y1: 0.95, d: 0.008 }] },
      { ...same, z0, z1: p => seam(p) - GAP, dir: 1, gain: out ? 0.6 : 0.36, paint: i % 2 ? [1, 3] : [3, 1], foot: 0.34, lug: 1.02, feat: [{ k: 'raise', x0: 0.44, x1: 0.56, y0: 0.05, y1: 0.76, d: 0.008 }] }]; });
    return { skin: C, flaps, core: 0.66, build: b => {
      const j = GAP / 1.0; b.put('chrome', lipOn(C, () => 3.5, 0.17, 0.1, b.n, fine(b, 14, 5)), undefined, ALLOY.polished); b.put('steel', ductOn(C, () => 3.5, 0.17, 0.1, 0.79, 2.9, b.n, fine(b, 6, 2)), undefined, ALLOY.anodised); b.ring('dark', [[z1 - 0.02, -0.036], [3.35, -0.036]]);
      for (let i = 0; i < 4; i++) { const a = i * HALF; b.panel({ at: a + PI / 4, half: PI / 4 - j, z0: z1 + GAP, z1: 2.46 - GAP }, { mode: i % 2 ? 1 : 3, screws: 0.18 }); b.panel({ at: a, half: PI / 4 - j, z0: 2.46 + GAP, z1: 3.32 }, { mode: i % 2 ? 3 : 1, screws: 0.18, feat: i ? undefined : [{ k: 'louver', x0: 0.36, x1: 0.64, y0: 0.25, y1: 0.7, d: 0.014, n: 6 }] }); b.panel({ at: a + PI / 4, half: PI / 4 - j, z0: -2.36, z1: z0 - GAP * 1.4 }, { mode: i % 2 ? 3 : 1, screws: 0.18 }); }
      // spine and keel are closed, the flanks stay an open lattice: the light of the reactor always shows
      for (const a of [0, PI]) b.panel({ at: a, half: 13.6 * D, z0: z0 + GAP, z1: z1 - GAP }, { mode: 3, screws: 0.18 }); rails(b, [HALF, -HALF], 17.5 * D, z0, z1, 0.05, 6); if (b.q >= 1) for (const s of SIDES) for (const z of [-0.95, 0.35]) b.put('steel', ringOn(C, [[z - 0.03, -0.1], [z - 0.026, -0.02], [z + 0.026, -0.02], [z + 0.03, -0.1]], fine(b, 10, 4), { a0: s * HALF - 0.32, a1: s * HALF + 0.32 }), undefined, ALLOY.titan);
      coreReactor(b, 0.62, z0 - 0.06, z1 + 0.02); bulkhead(b, z1 + 0.005, 0.6, -1, 12); bulkhead(b, z0 - 0.03, 0.6, 1, 12); b.ring('dark', [[-2.39, -0.034], [z0, -0.034]]); casing(b, -3.42, -2.38, z => C.r(0, z) - 0.045, [0.14, 0.5, 0.9], 8);
      for (const s of SIDES) { vent(b, s, { at: HALF, half: 0.52, z0: 1.72, z1: 2.4 }, 1, 5); b.hatch(s * 0.62, 2.9, 0.3, 0.42, 3); b.grip(s * 0.7, -2.08); } b.probe(0.3, 3.1, 0.3); for (const z of [-1.6, -0.3, 1.0]) electrode(b, 1.31, 0, z, 0.62); const lug = towLug(b, C.r(0, -2.08), -2.08, 0.8);
      return { fan: fanOf(b, 6, 0.2, 0.775, [0.36, 0.48], [0.5, 1.06], 0.07, 0.08, 0.026), spinner: nose(b, [[0.25, 2.84, 1], [0.25, 3.06], [0.2, 3.3], [0.11, 3.5], [0.05, 3.62], [0.034, 3.9], [0, 4.2]]), fanZ: 3.04, fanMat: 'copper', binder: V(1.28, 0, -0.3), frontZ: 4.2, ...lug, throat: (inner(b, 0.79, 2.86, 15), 0.585),
        hard: kitPoints({ L: 7, R: 0.95 } as EngineSpec, { open: 0.79, throat: 0.585, tip: 0.595, mouth: 0.94, mouthZ: 3.45, ri: 0.77, spike: 4.2, zA: -2.34, zB: -1.88, r: 0.95, spineA: 1.7, spineB: 3.2, spineY: 0.98, tailZ: -2.6, tailY: 0.88, side: 1.31, bottom: 1.167 }) };
    } };
  },
  // ---------------------------------------------------------------- Vesper K-6: crescent moons. Four sickles taper to a point and bow towards the flank, field coils of copper lie under them
  vesper: () => {
    const C = new Cell([[-3.78, 0.58, 0.58, 2], [-3, 0.7, 0.7, 2], [-1.8, 0.8, 0.8, 2], [-0.3, 0.845, 0.845, 2], [1.2, 0.87, 0.87, 2.05], [2.5, 0.86, 0.87, 2.2], [3.4, 0.81, 0.82, 2.3], [3.78, 0.76, 0.78, 2.3]]);
    const z0 = -1.78, z1 = 1.56, h = 27.5 * D, g = GAP / 0.8, t = (z: number) => clamp01((z1 - z) / (z1 - z0)), w = (z: number) => h * pow(1 - pow(t(z), 2.6), 0.9) + 0.03, mid = (at: number, s: number) => (z: number) => at + s * 0.5 * t(z) * t(z), U = mid(40 * D, 1), O = mid(140 * D, -1);
    const sickle = (s: number, m: (z: number) => number): [(z: number) => number, (z: number) => number] => (s > 0 ? [z => m(z) - w(z), z => m(z) + w(z)] : [z => -m(z) - w(z), z => -m(z) + w(z)]);
    const flaps = [[40, 1, 0.7], [140, 1, 0.58], [40, -1, 0.42], [140, -1, 0.38]].map(([a, s, gain], i): Klappe => ({ at: s * a * D, half: h, edges: sickle(s, a < 90 ? U : O), z0, z1, dir: -1, gain, th: 0.034, inside: 'spant', paint: i % 2 ? [3, 1] : [1, 3], rams: [0], foot: 0.32, lug: 0.98, bar: 0.03, band: 0, feat: [{ k: 'groove', x0: 0.16, x1: 0.84, y0: 0.3, y1: 0.95, d: 0.005, w: 0.01 }] }));
    return { skin: C, flaps, core: 0.6, build: b => {
      const front = (a: number) => 3.72 + 0.06 * cos(a), j = GAP / 0.84; b.put('chrome', lipOn(C, front, 0.15, 0.08, b.n, fine(b, 14, 5)), undefined, ALLOY.brass); b.put('dark', ductOn(C, front, 0.15, 0.08, 0.68, 3.2, b.n, fine(b, 7, 3))); b.ring('dark', [[z1 - 0.02, -0.034], [3.56, -0.034]]);
      const wave = (p: number) => 2.5 + 0.2 * cos(2 * p); for (const s of SIDES) { b.panel({ at: s * HALF, half: HALF - j, z0: z1 + GAP, z1: p => wave(p) - GAP }, { mode: 1, screws: 0.2 }); b.panel({ at: s * HALF, half: HALF - j, z0: p => wave(p) + GAP, z1: p => front(p) - 0.18 }, { mode: 3, screws: 0.2 }); }
      // the skin between the sickles follows their edges
      for (const [a, c] of [[z0, -0.1], [-0.1, z1]]) { const e = { z0: a + GAP, z1: c - GAP, half: 0.5 }; b.panel({ ...e, at: 0, edges: [z => -(U(z) - w(z) - g), z => U(z) - w(z) - g] }, { mode: a === z0 ? 3 : 1, screws: 0.2 }); b.panel({ ...e, at: PI, edges: [z => O(z) + w(z) + g, z => TAU - O(z) - w(z) - g] }, { mode: a === z0 ? 1 : 3, screws: 0.2 }); for (const s of SIDES) b.panel({ ...e, at: s * HALF, edges: s > 0 ? [z => U(z) + w(z) + g, z => O(z) - w(z) - g] : [z => -(O(z) - w(z) - g), z => -(U(z) + w(z) + g)] }, { mode: a === z0 ? 1 : 3, screws: 0.2 }); }
      coreField(b, 0.62, z0 - 0.04, z1 + 0.03, 8); bulkhead(b, z1 + 0.005, 0.5, -1, 10); b.ring('dark', [[z0 - 0.03, -0.03], [z0 - 0.03, -0.4]]); const back = -2.62; for (let i = 0; i < 3; i++) b.panel({ at: i * TAU / 3, half: PI / 3 - j, z0: back, z1: z0 - GAP * 1.5 }, { mode: i ? 1 : 3, screws: 0.2 }); b.ring('dark', [[back - 0.03, -0.032], [z0, -0.032]]); casing(b, -3.7, back - 0.02, z => C.r(0, z) - 0.04, [0.12, 0.5, 0.9], 7, ALLOY.brass);
      for (const s of SIDES) {
        b.pb.brk(pm('sickle', s), () => { const m = M4.trs(0, -0.02, 0, 0, 0, 0, s, 1, 1); b.put('hull', wing([[0.8, 2.75, 1.5, 0.085], [0.97, 2.98, 1.32, 0.06], [1.12, 3.4, 0.98, 0.042], [1.22, 3.95, 0.6, 0.028], [1.255, 4.52, 0.2, 0.014]], fine(b, 16, 4), fine(b, 9, 3), { mode: 1 }), m); if (b.q >= 3) b.put('copper', pipeOn([V(0.84, 0.03, 2.6), V(0.98, 0.045, 2.84), V(1.12, 0.036, 3.28), V(1.215, 0.026, 3.84), V(1.25, 0.018, 4.36)], 0.012, 6), m); });
        vent(b, s, { at: 0.76, half: 0.42, z0: 1.7, z1: 2.62 }, 3, 6); b.hatch(s * 1.2, -2.2, 0.3, 0.38, 3); b.grip(s * 0.42, -2.2, 0.2);
      }
      b.probe(0.3, 3.3, 0.28); for (const z of [0.92, -1.39]) electrode(b, 1.13, -0.02, z, 0.6); const lug = towLug(b, C.r(0, -2.2), -2.22, 0.72);
      return { fan: fanOf(b, 12, 0.18, 0.67, [0.22, 0.27], [0.5, 1.06], 0.08, 0.07, 0.017), spinner: nose(b, [[0.2, 3.16, 1], [0.2, 3.36], [0.16, 3.6], [0.09, 3.8], [0.04, 3.92], [0, 3.99]]), fanZ: 3.32, fanMat: 'copper', fanSpin: 0.62, binder: V(1.1, -0.02, 0.92), frontZ: 4.54, ...lug, throat: (inner(b, 0.68, 3.16, 13), 0.485),
        hard: kitPoints({ L: 7.56, R: 0.81 } as EngineSpec, { open: 0.66, throat: 0.485, tip: 0.643, mouth: 0.8, mouthZ: 3.74, ri: 0.665, spike: 3.99, zA: -2.58, zB: -1.86, r: 0.76, spineA: 1.66, spineB: 3.4, spineY: 0.85, tailZ: -2.9, tailY: 0.69, side: 1.377, bottom: 1.495 }) };
    } };
  },
  // ---------------------------------------------------------------- Silex V3: three rails carry the field far ahead of the mouth. Between them the skin opens like a clover leaf
  silex: () => {
    const C = new Cell([[-4.5, 0.62, 0.62, 2], [-3.6, 0.76, 0.76, 2], [-2.2, 0.85, 0.85, 2], [-0.6, 0.88, 0.88, 2], [1, 0.88, 0.88, 2], [2, 0.87, 0.87, 2], [2.5, 0.84, 0.84, 2]]);
    const rail = new Cell([[-1.9, 1.02, 1.02, 2], [-1.2, 1.2, 1.2, 2], [0.4, 1.33, 1.33, 2], [2.4, 1.38, 1.38, 2], [3.8, 1.3, 1.3, 2], [4.5, 1.18, 1.18, 2]]);
    const z1 = 1.78, h = 46.5 * D, leaf = (at: number, z: number) => (p: number) => z + 0.6 * pow(abs(p - at) / h, 2.6), P: [number, number, number][] = [[60 * D, -1.44, 0.64], [PI, -0.12, 0.24], [-60 * D, -1.44, 0.4]];
    const flaps = P.map(([at, z, gain], i): Klappe => ({ at, half: h, z0: leaf(at, z), z1, dir: -1, gain, th: 0.034, inside: 'rohr', paint: i === 1 ? [3, 1] : [1, 3], rams: [-0.3, 0.3], foot: 0.32, lug: 1.05, bar: 0.028, band: 0.06, feat: [{ k: 'raise', x0: 0.47, x1: 0.53, y0: 0.1, y1: 0.95, d: 0.008 }, { k: 'groove', x0: 0.08, x1: 0.92, y0: 0.24, y1: 0.95, d: 0.005, w: 0.01 }] }));
    return { skin: C, flaps, core: 0.62, build: b => {
      const j = GAP / 0.86, back = -2.6; b.put('chrome', lipOn(C, () => 2.5, 0.15, 0.09, b.n, fine(b, 14, 5)), undefined, ALLOY.polished); b.put('dark', ductOn(C, () => 2.5, 0.15, 0.09, 0.72, 2.12, b.n, fine(b, 5, 2))); b.ring('dark', [[z1 - 0.02, -0.034], [2.38, -0.034]]);
      for (let i = 0; i < 3; i++) { const a = (i * 120 + 60) * D, r = i * 120 * D; b.panel({ at: a, half: 60 * D - j, z0: z1 + GAP, z1: 2.33 }, { mode: 1, screws: 0.18 }); b.panel({ at: r, half: 13 * D, z0: -1.44, z1: z1 - GAP }, { mode: 3, screws: 0.18 }); }
      for (const [at, z] of P) b.panel({ at, half: h, z0: back, z1: p => leaf(at, z)(p) - GAP * 1.6 }, { mode: at === PI ? 1 : 3, screws: 0.2 }); for (let i = 0; i < 3; i++) b.panel({ at: i * 120 * D, half: 13 * D, z0: back, z1: -1.44 - GAP }, { mode: 1, screws: 0.2 });
      coreStack(b, 0.64, -1.5, z1 + 0.02, 11); bulkhead(b, z1 + 0.005, 0.5, -1, 10); b.ring('dark', [[-1.48, -0.03], [-1.48, -0.42]]); b.ring('dark', [[back - 0.03, -0.034], [-1.46, -0.034]]); casing(b, -4.42, back - 0.02, z => C.r(0, z) - 0.04, [0.1, 0.36, 0.64, 0.93], 8, ALLOY.titan);
      // rails: broad ribs on feet, each with its third of the field rings in front of the mouth
      for (let i = 0; i < 3; i++) b.pb.brk(['crest', 'spar+', 'spar-'][i], () => {
        const a = [0, 120 * D, -120 * D][i], f: Field = { at: a, half: 0.17, z0: -1.75, z1: 4.46, wide: z => 0.45 + 0.55 * soft(-1.75, -0.6, z) * (1 - 0.6 * soft(3.0, 4.5, z)) }; b.put('hull', panelOf(rail, f, b.seg, { L: b.L, mode: 3, th: 0.11, rad: 0.04, feat: [{ k: 'groove', x0: 0.2, x1: 0.8, y0: 0.04, y1: 0.95, d: 0.01, w: 0.02 }, { k: 'raise', x0: 0.4, x1: 0.6, y0: 0.1, y1: 0.62, d: 0.016 }] })); b.put('hull', underOf(rail, f, 'spant', 0, 0.11, b.L));
        for (const z of [-1.3, 0.35, 2.05]) { const r0 = C.r(a, z), r1 = rail.r(a, z) - 0.08; b.put('steel', rbox(0.13, r1 - r0 + 0.08, 0.34, 0.03), b.at(a, (r0 + r1) / 2, z), ALLOY.titan); if (b.q >= 3) for (const s of SIDES) for (const e of SIDES) b.put('chrome', cyl(0.018, 0.02, 0.03, 6), b.at(a, r0 + 0.02, z, s * 0.1, 0, e * 0.13)); }
        for (const [k, z] of [2.9, 3.5, 4.1].entries()) { const r = rail.r(a, z) - 0.27; b.put('copper', torus(r, 0.045, fine(b, 8, b.q ? 5 : 3), fine(b, 22, b.q ? 9 : 6), 1.7), M4.trs(0, 0, z, 0, 0, HALF - a - 0.85), k % 2 ? ALLOY.brass : 0); if (b.q) b.put('glow', torus(r - 0.052, 0.018, 5, fine(b, 22, 9), 1.6), M4.trs(0, 0, z, 0, 0, HALF - a - 0.8)); b.put('dark', rbox(0.16, 0.14, 0.18, 0.02), b.at(a, r + 0.06, z)); }
        if (b.q >= 2) b.put('glow', pipeOn([-0.9, 0.2, 1.4, 2.6].map(z => { const r = rail.r(a, z) - 0.115; return V(sin(a) * r, cos(a) * r, z); }), 0.018, 6));
      });
      for (const s of SIDES) { vent(b, s, { at: 1.6, half: 0.44, z0: -2.54, z1: -1.62 }, 1, 6); b.grip(s * 0.36, -2.0); b.hatch(s * 0.8, -2.2, 0.3, 0.36, 1); } electrode(b, 1.13, 0, 2.05, 0.55, 4); const lug = towLug(b, C.r(0, -2.1), -2.14, 0.74);
      return { fan: fanOf(b, 11, 0.18, 0.705, [0.24, 0.3], [0.5, 1.06], 0.06, 0.08, 0.02), spinner: nose(b, [[0.21, 2.1, 1], [0.21, 2.32], [0.17, 2.58], [0.1, 2.84], [0.045, 3.02], [0, 3.119]]), fanZ: 2.28, fanMat: 'copper', fanSpin: 0.52, openRotor: true, binder: V(1.1, 0, 2.05), frontZ: 4.5, ...lug, throat: (inner(b, 0.72, 2.1, 13), 0.59),
        hard: kitPoints({ L: 9, R: 0.815 } as EngineSpec, { open: 0.78, throat: 0.59, tip: 0.765, mouth: 0.86, mouthZ: 2.46, ri: 0.7, spike: 3.119, zA: -2.54, zB: -1.54, r: 0.84, spineA: -2.52, spineB: -1.62, spineY: 0.86, tailZ: -3.0, tailY: 0.8, side: 1.49, bottom: 1.107 }) };
    } };
  },
  // ---------------------------------------------------------------- Bastion R-4: an ore ferry with walls. Three barn doors, ten centimetres thick, swing out on chains and rams
  bastion: () => {
    const C = new Cell([[-4.07, 1.0, 1.0, 3], [-3.4, 1.14, 1.14, 4.5], [-2.4, 1.2, 1.2, 6], [0, 1.23, 1.23, 7], [2.2, 1.23, 1.25, 7], [3.4, 1.21, 1.24, 6.5], [4.07, 1.17, 1.2, 6]]);
    const z0 = -1.22, z1 = 1.74, h = 36 * D, flaps = [HALF, 0, -HALF].map((at, i): Klappe => ({ at, half: h, z0, z1, dir: -1, gain: [0.82, 0.6, 0.4][i], th: 0.1, inside: 'waben', paint: i === 1 ? [3, 1] : [1, 3], rams: [-0.5, 0.5], foot: 0.46, lug: 1.55, bar: 0.052, band: 0.16, feat: [{ k: 'raise', x0: 0.05, x1: 0.47, y0: 0.1, y1: 0.93, d: 0.016 }, { k: 'raise', x0: 0.53, x1: 0.95, y0: 0.1, y1: 0.93, d: 0.016 }] }));
    return { skin: C, flaps, core: 0.98, build: b => {
      b.put('steel', lipOn(C, () => 4.07, 0.26, 0.15, b.n * 2, fine(b, 14, 5)), undefined, ALLOY.iron); b.put('dark', ductOn(C, () => 4.07, 0.26, 0.15, 0.98, 3.2, b.n * 2, fine(b, 7, 3))); b.ring('dark', [[z1 - 0.02, -0.07], [3.84, -0.07]]);
      for (let i = 0; i < 4; i++) { const a = i * HALF; b.panel({ at: a, half: PI / 4 - GAP, z0: z1 + GAP, z1: 2.72 - GAP }, { mode: i % 2 ? 1 : 3, th: 0.06, screws: 0.2, feat: [{ k: 'raise', x0: 0.1, x1: 0.9, y0: 0.14, y1: 0.86, d: 0.014 }] }); b.panel({ at: a, half: PI / 4 - GAP, z0: 2.72 + GAP, z1: 3.8 }, { mode: i % 2 ? 3 : 1, th: 0.06, screws: 0.2, feat: i % 2 ? undefined : [{ k: 'louver', x0: 0.3, x1: 0.7, y0: 0.22, y1: 0.74, d: 0.026, n: 6 }] }); }
      coreHoist(b, 0.95, z0 - 0.08, z1 + 0.04); bulkhead(b, z1 + 0.02, 0.86, -1, 12); bulkhead(b, z0 - 0.03, 0.86, 1, 12);
      // corner posts with a warning edge, a closed floor in three plates
      for (let i = 0; i < 4; i++) { const a = PI / 4 + i * HALF; b.panel({ at: a, half: 8.5 * D, z0: z0 + GAP, z1: z1 - GAP }, { mode: 3, th: 0.07, screws: 0.2 }); if (b.q) b.put('hazard', ringOn(C, [[z0 + 0.03, 0.002], [z0 + 0.034, 0.01], [z0 + 0.2, 0.01], [z0 + 0.204, 0.002]], fine(b, 6, 3), { a0: a - 0.13, a1: a + 0.13 })); } for (let i = 0; i < 3; i++) b.panel({ at: PI, half: 36 * D, z0: mixN(z0, z1, i / 3) + GAP, z1: mixN(z0, z1, (i + 1) / 3) - GAP }, { mode: i % 2 ? 3 : 1, th: 0.06, screws: 0.2 });
      const back = -2.62; for (let i = 0; i < 4; i++) b.panel({ at: i * HALF, half: PI / 4 - GAP, z0: back, z1: z0 - GAP * 2 }, { mode: i % 2 ? 1 : 3, th: 0.06, screws: 0.2, feat: [{ k: 'raise', x0: 0.1, x1: 0.9, y0: 0.12, y1: 0.88, d: 0.014 }] }); b.ring('dark', [[back - 0.02, -0.06], [z0, -0.06]]); b.ring('dark', [[back - 0.03, -0.05], [back - 0.03, -0.55]]);
      casing(b, -3.98, back - 0.02, z => mixN(0.9, 1.05, (z + 3.98) / 1.36), [0.12, 0.5, 0.92], 10, ALLOY.iron); if (b.q) for (let i = 0; i < 4; i++) { const a = PI / 4 + i * HALF, m = b.at(a, 1.3, -3.72); b.turn(i % 2 ? 'copper' : 'steel', m, [[0, -0.02], [0.07, 0], [0.13, 0.08], [0.135, 0.14], [0.135, 0.92], [0.12, 1.02], [0.12, 1.1]], 18, i % 2 ? ALLOY.brass : ALLOY.burnt); if (b.q >= 3) for (const z of [0.24, 0.72]) b.put('dark', torus(0.14, 0.018, 5, 18), m.clone().multiply(M4.t(0, 0, z))); } // (pressure bottles in the corners)
      for (const s of SIDES) {
        b.pb.brk(pm('apron', s), () => { b.panel({ at: s * HALF, half: 33 * D, z0: 1.98, z1: 3.62 }, { mode: 3, lift: 0.15, th: 0.09, screws: 0.17, under: 'waffel', feat: [{ k: 'raise', x0: 0.08, x1: 0.92, y0: 0.12, y1: 0.88, d: 0.016 }] }); for (const z of [2.25, 3.35]) for (const e of SIDES) b.put('rubber', rbox(0.22, 0.14, 0.22, 0.03), b.at(s * HALF + e * 0.36, C.r(HALF + 0.36, z) + 0.01, z)); });
        vent(b, s, { at: HALF, half: 0.5, z0: -2.52, z1: -1.4 }, 1, 6); b.grip(s * 0.35, -1.7, 0.34); b.hatch(s * 0.4, 2.2, 0.44, 0.44, 3);
      }
      electrode(b, 1.58, -0.12, -1.98, 0.78); const lug = towLug(b, C.r(0, -1.9), -1.95, 1.2);
      return { fan: fanOf(b, 16, 0.26, 0.94, [0.32, 0.38], [0.48, 1.02], 0.04, 0.08, 0.026), spinner: nose(b, [[0.3, 3.1, 1], [0.3, 3.36], [0.26, 3.5, 1], [0.18, 3.54, 1], [0.12, 3.62], [0, 3.66]]), fanZ: 3.32, fanMat: 'chrome', fanSpin: 0.52, binder: V(1.54, -0.12, -1.98), frontZ: 4.07, ...lug, throat: (inner(b, 0.98, 3.14, 17), 0.79),
        hard: { ...kitPoints({ L: 8.14, R: 1.21 } as EngineSpec, { open: 1.1, throat: 0.79, tip: 0.692, mouth: 1.24, mouthZ: 4.02, ri: 0.94, spike: 4.1, zA: -2.56, zB: -1.32, r: 1.18, spineA: 1.85, spineB: 3.7, spineY: 1.25, tailZ: -3.0, tailY: 1.04, side: 1.55, bottom: 1.689 }) } };
    } };
  },  // ---------------------------------------------------------------- Khepra S6: a beetle that rolls up. Three armour rings span the whole back and rise one behind the other, two horns guard the mouth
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

  // ---------------------------------------------------------------- Tarn Cyclone: a cup behind the great rotor. Six petals close it to the body, open they turn it into a flower three metres wide
  cyclone: () => {
    const C = new Cell([[-2.6, 0.9, 0.9, 2], [-1.9, 1.1, 1.1, 2], [-1, 1.25, 1.25, 2], [0, 1.41, 1.41, 2], [1, 1.66, 1.66, 2], [1.6, 1.755, 1.755, 2], [2.1, 1.775, 1.775, 2], [2.6, 1.74, 1.74, 2]]);
    const z0 = -0.42, z1 = 1.5, h = 25.5 * D, places = [40, 95, 150], leaf = (at: number) => (p: number) => z0 + 0.5 * pow(abs(p - at) / h, 2.4);
    const flaps = [...places, ...places.map(v => -v)].map((v, i): Klappe => ({ at: v * D, half: h, z0: leaf(v * D), z1, dir: -1, gain: [0.8, 0.95, 0.62, 0.56, 0.5, 0.48][i], th: 0.04, inside: 'spant', paint: i % 2 ? [3, 1] : [1, 3], rams: [0], foot: 0.38, lug: 1.15, bar: 0.034, band: 0.08, feat: [{ k: 'groove', x0: 0.12, x1: 0.88, y0: 0.14, y1: 0.95, d: 0.005, w: 0.01 }, ...(i % 3 === 1 ? [{ k: 'louver', x0: 0.32, x1: 0.68, y0: 0.42, y1: 0.7, d: 0.016, n: 5 } as Feat] : [])] }));
    return { skin: C, flaps, core: 1.0, build: b => {
      const front = () => 2.34, blades = (from: number) => { const p = new PartBuilder(); for (let i = from; i < 5; i++) p.add('steel', vane(0.4, 1.63, [0.52, 0.86], [0.44, 1.02], 0.16, 0.09, 0.05, fine(b, 12, b.q ? 5 : 3), fine(b, 7, 3)), M4.trs(0, 0, 0, 0, 0, i / 5 * TAU)); p.add('steel', cyl(0.47, 0.5, 0.24, fine(b, 28, 12)).rotateX(HALF)); return p.build().get('steel')!; };
      b.put('chrome', lipOn(C, front, 0.2, 0.11, b.n, fine(b, 14, 5)), undefined, ALLOY.polished); b.put('steel', ductOn(C, front, 0.2, 0.11, 1.655, 1.42, b.n, fine(b, 6, 2)), undefined, ALLOY.anodised); b.ring('dark', [[z1 - 0.02, -0.05], [2.16, -0.05]]); b.ring('dark', [[z1 - 0.04, -0.1], [z1 - 0.04, -0.03]]);
      for (let i = 0; i < 6; i++) b.panel({ at: (i * 60 + 30) * D, half: 29.7 * D, z0: z1 + GAP, z1: 1.86 }, { mode: i % 2 ? 1 : 3, screws: 0.16 }); b.ring('hazard', [[1.872, -0.03], [1.876, 0.006], [1.956, 0.006], [1.96, -0.03]]); b.ring('steel', [[1.972, -0.03], [1.976, 0.004], [2.12, 0.002], [2.125, -0.03]], ALLOY.iron); b.bolts(C.r(0, 2.05) + 0.002, 48, 0.016, 2.05, true);
      b.put('glow', torus(1.638, 0.012, 5, b.n), M4.t(0, 0, 2.08)); b.put('steel', radial(() => vane(0.62, 1.66, [0.34, 0.42], [-0.2, -0.35], 0, -0.05, 0.034, fine(b, 6, 2), fine(b, 5, 2)), 9), M4.t(0, 0, 1.58), ALLOY.titan);
      coreHub(b, -0.52, z1); bulkhead(b, z0 - 0.04, 1.0, 1, 14);
      // ribs between the petals carry the hoop, the broad one on top the tow lug
      for (const a of [67.5, 122.5, -67.5, -122.5]) b.panel({ at: a * D, half: 1.75 * D, z0: -1.48, z1: z1 - GAP }, { mode: 3, th: 0.055, screws: 0 }); b.panel({ at: 0, half: 14.2 * D, z0: -1.48, z1: z1 - GAP }, { mode: 3, th: 0.045, screws: 0.17 }); b.panel({ at: PI, half: 4.2 * D, z0: -1.48, z1: z1 - GAP }, { mode: 3, th: 0.045, screws: 0 });
      for (const [i, k] of flaps.entries()) b.panel({ at: k.at, half: h, z0: -1.48, z1: p => leaf(k.at)(p) - GAP * 1.6 }, { mode: i % 2 ? 1 : 3, screws: 0.19 }); b.ring('dark', [[-1.52, -0.034], [z0, -0.034]]); casing(b, -2.5, -1.51, z => C.r(0, z) - 0.05, [0.14, 0.5, 0.9], 10);
      for (const s of SIDES) { vent(b, s, { at: 0.94, half: 0.25, z0: -1.42, z1: -0.68 }); if (b.q) for (let i = 0; i < 4; i++) { const z = -0.66 - i * 0.2; b.turn('steel', b.at(s * 2.06, C.r(0, z) - 0.02, z).multiply(M4.trs(0, 0, 0, -2.45)), [[0.05, 0], [0.06, 0.03], [0.06, 0.24], [0.076, 0.26, 1], [0.076, 0.31, 1], [0.056, 0.31, 1], [0.05, 0.14]], 12, ALLOY.burnt); } b.grip(s * 0.18, -0.72); b.hatch(s * 1.62, -1.1, 0.34, 0.36, 3); } // (exhaust stubs in a row)
      b.probe(0.12, 1.7, 0.26); electrode(b, 1.56, 0.2, -0.98, 0.72); const lug = towLug(b, C.r(0, -1.15), -1.18);
      return { fan: blades(0), fanLost: blades(1), spinner: nose(b, [[0.46, 1.86, 1], [0.46, 2.08], [0.41, 2.32], [0.26, 2.6], [0.12, 2.77], [0, 2.834]], 44), fanZ: 1.93, fanMat: 'steel', fanSpin: 0.36, openRotor: true, binder: V(1.52, 0.2, -0.98), frontZ: 2.834, ...lug, throat: 0.8,
        hard: kitPoints(E(5.2, 1.25), { open: 1.12, throat: 0.8, tip: 0.442, mouth: 1.77, mouthZ: 2.28, ri: 1.64, spike: 2.834, zA: -1.46, zB: -0.54, r: 1.22, spineA: -0.62, spineB: 0.1, spineY: 1.3, tailZ: -1.9, tailY: 1.08, side: 1.845, bottom: 1.845 }) };
    } };
  },

  // ---------------------------------------------------------------- Lyss Halo-9: a needle inside a floating ring. The ring is the brake: four sails, each a quarter of it, fold up into a cross
  halo: () => {
    const C = new Cell([[-3.75, 1.6, 1.6, 2], [-0.95, 1.62, 1.62, 2], [-0.2, 1.675, 1.675, 2], [0.6, 1.7, 1.7, 2], [1.15, 1.69, 1.69, 2], [1.55, 1.63, 1.63, 2], [3.75, 1.6, 1.6, 2]]);
    const K = new Cell([[-3.75, 0.39, 0.39, 2], [-3, 0.455, 0.455, 2], [-1.6, 0.5, 0.5, 2], [0.4, 0.5, 0.5, 2], [2, 0.49, 0.5, 2.1], [3.1, 0.46, 0.48, 2.3], [3.75, 0.42, 0.44, 2.4]]);
    const z0 = -0.92, z1 = 0.55, h = 43 * D, sail = (at: number) => (p: number) => z0 + 0.34 * pow(abs(p - at) / h, 3.2);
    const flaps = [0, HALF, PI, -HALF].map((at, i): Klappe => ({ at, half: h, z0: sail(at), z1, dir: -1, gain: [0.82, 0.95, 0.4, 0.46][i], th: 0.045, inside: 'waben', paint: i % 2 ? [3, 1] : [1, 3], rams: [-0.5, 0.5], foot: 0.2, lug: 0.72, bar: 0.026, band: 0.07, feat: [{ k: 'groove', x0: 0.06, x1: 0.94, y0: 0.14, y1: 0.93, d: 0.005, w: 0.01 }, { k: 'raise', x0: 0.485, x1: 0.515, y0: 0.16, y1: 0.9, d: 0.007 }] }));
    return { skin: C, flaps, core: 1.56, paint: { skin: K, front: [1.95, 3.2], rear: null }, build: b => {
      const k = b.guest = new Bau(b.pb, K, b.L, b.seg, b.off), front = () => 1.55; k.id = b.id;
      // the ring: warm leading edge, fixed segments that can break off, a light in the joint of the hinges
      b.put('chrome', lipOn(C, front, 0.2, 0.11, b.n, fine(b, 14, 5)), undefined, ALLOY.polished); b.put('steel', ductOn(C, front, 0.2, 0.11, 1.52, -0.14, b.n, fine(b, 6, 2)), undefined, ALLOY.anodised); b.ring('dark', [[z1 + 0.03, -0.05], [1.36, -0.05]]);
      for (const s of SIDES) { b.pb.brk(pm('ringA', s), () => b.panel({ at: s * 47 * D, half: 40 * D, z0: z1 + 0.05, z1: 1.33 }, { mode: 3, th: 0.04, screws: 0.17, feat: [{ k: 'groove', x0: 0.08, x1: 0.92, y0: 0.2, y1: 0.8, d: 0.005, w: 0.01 }] })); b.pb.brk(pm('ringB', s), () => b.panel({ at: s * 133 * D, half: 40 * D, z0: z1 + 0.05, z1: 1.33 }, { mode: 1, th: 0.04, screws: 0.17, feat: [{ k: 'louver', x0: 0.4, x1: 0.6, y0: 0.25, y1: 0.75, d: 0.014, n: 5 }] })); }
      for (const a of [0, PI]) b.panel({ at: a, half: 6.6 * D, z0: z1 + 0.05, z1: 1.33 }, { mode: a ? 1 : 3, screws: 0.17 }); for (const s of SIDES) b.put('steel', rbox(0.13, 0.05, 0.74, 0.012), b.at(s * HALF, C.r(HALF, 0.95) - 0.024, 0.96), ALLOY.titan);
      b.put('glow', torus(C.r(0, z1) - 0.014, 0.013, 5, b.n), M4.t(0, 0, z1 + 0.026)); b.put('glow', torus(1.535, 0.01, 5, b.n), M4.t(0, 0, 1.3));
      b.round('steel', [[1.53, -0.24], [1.61, -0.23, 1], [1.61, -0.17, 1], [1.555, -0.16], [1.555, 0.42], [1.62, 0.44]], ALLOY.anodised); b.ring('dark', [[z1, -0.15], [z1, -0.03]]);
      if (b.q >= 2) { for (const z of [0.0, 0.12]) b.put('copper', torus(1.578, 0.014, 5, b.n), M4.t(0, 0, z)); if (b.q >= 3) for (let i = 0; i < 16; i++) b.put('dark', rbox(0.2, 0.05, 0.12, 0.01), b.at((i + 0.5) / 16 * TAU, 1.575, 0.3)); }
      for (let i = 0; i < 4; i++) b.put('hull', wing([[0.42, 1.28, 1.24, 0.12], [1, 1.14, 1.0, 0.085], [1.57, 1.02, 0.84, 0.075]], fine(b, 8, 2), fine(b, 8, 3), { mode: 3 }), M4.trs(0, 0, 0, 0, 0, (45 + 90 * i) * D));
      // the needle: painted front, an open waist with its pressure vessel, bare titanium behind
      const mouth = (a: number) => 3.7 + 0.05 * cos(a), w0 = -1.75, w1 = -0.34; k.put('chrome', lipOn(K, mouth, 0.1, 0.05, k.n, fine(b, 12, 4)), undefined, ALLOY.polished); k.put('dark', ductOn(K, mouth, 0.1, 0.05, 0.375, 3.24, k.n, fine(b, 7, 3))); k.ring('dark', [[w1 - 0.02, -0.03], [3.58, -0.03]]);
      for (let i = 0; i < 3; i++) { const at = i * TAU / 3; k.panel({ at: at + PI / 3, half: PI / 3 - GAP / 0.48, z0: 2.05 + GAP, z1: p => mouth(p) - 0.13 }, { mode: i ? 1 : 3, screws: 0.22 }); k.panel({ at, half: PI / 3 - GAP / 0.48, z0: w1 + GAP, z1: 2.05 - GAP }, { mode: 1, screws: 0.22 }); }
      k.ring('dark', [[w1, -0.3], [w1, -0.03]]); k.ring('dark', [[w0 - 0.01, -0.03], [w0 - 0.01, -0.3]]); coreVessel(k, 0.4, w0 - 0.02, w1 + 0.02); rails(k, [0, HALF, PI, -HALF], 0.17, w0, w1, 0.045, 4); casing(k, -3.68, w0 - 0.01, z => K.r(0, z) - 0.03, [0.1, 0.36, 0.64, 0.94], 6);
      for (const s of SIDES) vent(k, s, { at: HALF, half: 0.52, z0: 2.14, z1: 3.3 }, 3, 7); k.probe(0.5, 3.3, 0.26); electrode(b, 1.94, 0, 0.95, 0.55, 4); const lug = towLug(k, K.r(0, -2.15), -2.2, 0.62);
      return { fan: fanOf(b, 10, 0.1, 0.365, [0.17, 0.21], [0.5, 1.02], 0.05, 0.07, 0.013), spinner: nose(b, [[0.12, 3.22, 1], [0.12, 3.38], [0.09, 3.6], [0.05, 3.8], [0.03, 3.9], [0.022, 4.4], [0, 4.95]], 24), fanZ: 3.36, fanMat: 'chrome', binder: V(1.91, 0, 0.95), frontZ: 3.75, ...lug, throat: (inner(k, 0.375, 3.24, 9), 0.36),
        hard: kitPoints(E(7.5, 0.5), { open: 0.515, throat: 0.36, tip: 0.6375, mouth: 0.46, mouthZ: 3.72, ri: 0.365, spike: 4.95, zA: -3.3, zB: -1.95, r: 0.46, spineA: 2.2, spineB: 3.4, spineY: 0.49, tailZ: -3.1, tailY: 0.44, side: 1.82, bottom: 1.79 }) };
    } };
  },
};
