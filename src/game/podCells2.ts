// The remade engine cells, second half (plan step 3Q, racers 3MK to 3MY). Workshop and shared machinery: podCellShop.ts.
//   Manta ray · Voltspire double beak · Kestrel falcon tail · Vanta jaws
//   Vesper sickles · Bastion barn doors · Silex clover · Nautil shell · Helix strands.
import * as THREE from 'three';
import { ALLOY, Cell, lipOn, mixN, pipeOn, vane, wing, type Field, type Klappe } from './forge';
import { M4, cyl, flameGeo, lathe, prof, radial, rbox, sphere, torus } from './podKit';
import { Bau, D, GAP, HALF, PI, SIDES, TAU, V, electrode, towLug, type CellPlan } from './podCellShop';
import type { EngineSpec } from './podParts';

const { cos, max, round, sin } = Math;
type Row = [number, number, (0 | 1)?];
const fine = (b: Bau, hi: number, lo: number) => (b.q >= 3 ? hi : lo);
/** turned spinner, stations in engine space */
export const nose = (b: Bau, p: Row[], n = 36) => lathe(prof(p), fine(b, n, 12), 0);
const pm = (id: string, s: number) => id + (s < 0 ? '-' : '+');
export const vent = (b: Bau, s: number, f: Omit<Field, 'at'> & { at: number }, mode = 3, n = 6) => b.pb.brk(pm('vent', s), () => b.panel({ ...f, at: s * f.at }, { mode, lift: 0.03, th: 0.046, screws: 0.15, feat: [{ k: 'louver', x0: 0.18, x1: 0.82, y0: 0.18, y1: 0.82, d: 0.018, n }] }));

// ================================================================== cores
/** Plasma column behind glass between ring frames and insulated rods (Quill Voltspire). */
export function coreReactor(b: Bau, r: number, z0: number, z1: number) {
  const L = z1 - z0, turns = 9, k = fine(b, 12, 6), helix = (q: number, w0: number) => Array.from({ length: turns * k + 1 }, (_, i) => { const w = i / k * TAU + w0; return V(cos(w) * q, sin(w) * q, z0 + 0.1 + (L - 0.2) * i / (turns * k)); });
  b.round('glow', [[r * 0.2, z0], [r * 0.26, z0 + L * 0.5], [r * 0.2, z1]], 0, fine(b, 14, 8)); if (!b.q) return;
  b.put('glow', pipeOn(helix(r * 0.62, 0), 0.036, fine(b, 7, 4))); if (b.q >= 2) b.put('copper', pipeOn(helix(r * 0.62, PI), 0.03, fine(b, 7, 4)));
  if (b.q >= 3) b.round('glass', [[r * 0.86, z0 + 0.03], [r * 0.86, z1 - 0.03]]);
  for (const t of [0, 0.25, 0.5, 0.75, 1]) { const z = z0 + 0.06 + t * (L - 0.12); b.round('steel', [[r * 0.88, z - 0.05], [r * 1.04, z - 0.042, 1], [r * 1.04, z + 0.042, 1], [r * 0.88, z + 0.05]], t % 0.5 ? ALLOY.brass : ALLOY.anodised); b.bolts(r * 1.035, 24, 0.014, z, true); }
  for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU; b.put('steel', cyl(0.022, 0.022, L, 8).rotateX(HALF), b.at(a, r * 0.98, (z0 + z1) / 2)); if (b.q >= 3) for (const t of [0.125, 0.375, 0.625, 0.875]) b.turn('chrome', b.at(a, r * 0.98, z0 + t * L), [[0.022, -0.1], [0.05, -0.08], [0.05, -0.06], [0.034, -0.05], [0.05, -0.03], [0.05, -0.01], [0.034, 0], [0.05, 0.02], [0.05, 0.04], [0.022, 0.06]], 12, ALLOY.polished); }
}
/** Field coils of flat copper wire, light stands between them (Vesper). */
export function coreField(b: Bau, r: number, z0: number, z1: number, n: number) {
  const L = z1 - z0, w = L / n; b.round('dark', [[r * 0.5, z0], [r * 0.5, z1]]); if (!b.q) return;
  for (let i = 0; i < n; i++) {
    const z = z0 + (i + 0.5) * w, wires = b.q >= 4 ? 6 : b.q === 3 ? 4 : 2; b.round('glow', [[r * 0.5, z - w * 0.5], [r * 0.7, z - w * 0.49, 1], [r * 0.7, z - w * 0.4, 1], [r * 0.5, z - w * 0.39]], 0, fine(b, 30, 14));
    for (let k = 0; k < wires; k++) b.put('copper', torus(r * 0.86, w * 0.3 / wires, 6, fine(b, 36, 16)), M4.t(0, 0, z + ((k + 0.5) / wires - 0.5) * w * 0.6 + w * 0.05), k % 2 ? ALLOY.burnt : 0);
    if (b.q >= 2) for (const s of SIDES) b.round('steel', [[r * 0.5, z + w * 0.05 + s * w * 0.33 - 0.014], [r, z + w * 0.05 + s * w * 0.33 - 0.012, 1], [r, z + w * 0.05 + s * w * 0.33 + 0.012, 1], [r * 0.5, z + w * 0.05 + s * w * 0.33 + 0.014]], ALLOY.anodised, fine(b, 34, 16));
  }
  if (b.q >= 3) for (let i = 0; i < 4; i++) { const a = i * HALF + 0.78; b.put('steel', rbox(0.045, 0.035, L * 0.97, 0.008), b.at(a, r * 1.02, (z0 + z1) / 2)); b.pipe('rubber', [[a + 0.4, r, z0 + 0.06], [a + 0.4, r * 1.07, z0 + 0.2], [a + 0.4, r * 1.07, z1 - 0.2], [a + 0.4, r, z1 - 0.06]], 0.016, { clips: 0.35 }); }
}
/** Winch drums, a gear train and roller chains of an ore ferry (Bastion). */
export function coreHoist(b: Bau, r: number, z0: number, z1: number) {
  const L = z1 - z0, Z = (t: number) => z0 + t * L; b.round('steel', [[r * 0.9, z0], [r * 0.9, Z(0.08)], [r, Z(0.09), 1], [r, Z(0.14), 1], [r * 0.74, Z(0.15), 1], [r * 0.74, Z(0.44), 1], [r, Z(0.45), 1], [r, Z(0.52), 1], [r * 0.74, Z(0.53), 1], [r * 0.74, Z(0.84), 1], [r, Z(0.85), 1], [r, Z(0.9), 1], [r * 0.9, Z(0.91)], [r * 0.9, z1]], ALLOY.iron); if (!b.q) return;
  const wraps = b.q >= 3 ? 11 : 5; for (const [t0, t1] of [[0.17, 0.42], [0.55, 0.82]]) for (let i = 0; i < wraps; i++) b.put('steel', torus(r * 0.79, r * 0.036, 5, fine(b, 34, 16)), M4.t(0, 0, Z(mixN(t0, t1, i / (wraps - 1)))), i % 4 ? 0 : ALLOY.burnt);
  if (b.q < 2) return; b.put('copper', radial(() => rbox(0.06, 0.08, L * 0.05, 0.008).translate(0, r * 1.0, 0), fine(b, 44, 22)), M4.t(0, 0, Z(0.485)), ALLOY.brass); for (const t of [0.115, 0.875]) b.bolts(r * 0.995, 28, 0.024, Z(t), true);
  if (b.q >= 3) for (let i = 0; i < 4; i++) { const a = PI / 4 + i * HALF; for (let k = 0; k < 30; k++) b.put(k % 2 ? 'steel' : 'dark', rbox(k % 2 ? 0.07 : 0.11, 0.035, L / 30 * 0.92, 0.008), b.at(a, r * 1.09, Z((k + 0.5) / 30)), ALLOY.iron); for (const t of [0.03, 0.97]) b.put('chrome', cyl(0.12, 0.12, 0.16, 16).rotateZ(HALF), b.at(a, r * 1.02, Z(t))); }
}
/** Induction stack: glowing rings between copper plates on a square shaft (Silex). */
export function coreStack(b: Bau, r: number, z0: number, z1: number, n: number) {
  const L = z1 - z0, w = L / n; b.round('dark', [[r * 0.6, z0], [r * 0.6, z1]]); if (!b.q) return;
  for (let i = 0; i < n; i++) { const z = z0 + (i + 0.5) * w; b.round(i % 2 ? 'copper' : 'steel', [[r * 0.6, z - w * 0.34], [r * 0.98, z - w * 0.3, 1], [r * 0.98, z - w * 0.06, 1], [r * 0.6, z - w * 0.02]], i % 2 ? 0 : ALLOY.titan, fine(b, 40, 18)); b.put('glow', torus(r * 0.76, w * 0.13, 6, fine(b, 40, 16)), M4.t(0, 0, z + w * 0.22)); }
  if (b.q >= 2) for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 6 * TAU; b.put('steel', rbox(0.05, 0.06, L, 0.01), b.at(a, r * 1.01, (z0 + z1) / 2)); if (b.q >= 3) for (let k = 0; k < n; k++) b.put('chrome', cyl(0.014, 0.014, 0.03, 6), b.at(a, r * 1.05, z0 + (k + 0.33) * w)); }
}

// ================================================================== the racers
/** Place on a flat body: `x` metres off the middle, `w` half its width. */
const flat = (x: number, w: number, z0: Field['z0'], z1: Field['z1'], belly = false, wide?: Field['wide']): Field => ({ at: belly ? PI : 0, half: w / 0.5, x: [x, w], z0, z1, wide });

export const LATE: Record<string, (e: EngineSpec) => CellPlan> = {
  // ---------------------------------------------------------------- Dorn Manta: a flat ray. Two wings, each wider than a man is tall, lift off its back; a plate as wide as the belly drops below
  manta: () => {
    const C = new Cell([[-4.3, 1.34, 0.36, 5], [-3.7, 1.45, 0.46, 4.6], [-2.4, 1.5, 0.5, 4.4], [0, 1.5, 0.5, 4.4], [1.9, 1.43, 0.47, 4.2], [3.3, 1.23, 0.4, 4], [4.3, 1.07, 0.32, 4.4]]);
    const z1 = 0.72, x = 0.755, w = 0.585, wide = (z: number) => C.wideAt(z) / 1.5, tail = (s: number) => (p: number) => -2.15 - s * 0.42 * p / (w / 0.5);
    const flaps: Klappe[] = [...SIDES.map((s): Klappe => ({ ...flat(-s * x, w, tail(-s), z1), dir: -1, gain: 0.6, th: 0.05, inside: 'waffel', paint: [1, 3], rams: [-0.31, 0.31], foot: 0.42, lug: 1.35, bar: 0.036, band: 0.1, feat: [{ k: 'groove', x0: 0.1, x1: 0.9, y0: 0.08, y1: 0.95, d: 0.005, w: 0.011 }, { k: 'louver', x0: 0.3, x1: 0.7, y0: 0.55, y1: 0.8, d: 0.018, n: 6 }] })),
      { ...flat(0, 1.2, -1.36, 0.32, true), dir: -1, gain: 0.34, th: 0.045, inside: 'waffel', paint: [3, 1], rams: [-0.6, 0.6], foot: 0.3, lug: 1.0, bar: 0.032, band: 0.08 }];
    return { skin: C, flaps, core: 0.1, build: b => {
      b.put('chrome', lipOn(C, () => 4.3, 0.14, 0.055, b.n * 2, fine(b, 12, 4)), undefined, ALLOY.polished); b.ring('dark', [[z1 - 0.02, -0.04], [4.18, -0.04]]);
      // letterbox intake: guide vanes beside a small ram turbine
      const ws = 1.215, hs = 0.186, mw = 0.93, mh = 0.215; b.put('dark', rbox(mw * 2.1, mh * 2.2, 0.05, 0.02), M4.t(0, 0, 4.02)); b.put('glow', rbox(mw * 1.7, 0.014, 0.02, 0.004), M4.t(0, mh * 0.86, 4.06)); if (b.q) for (const s of SIDES) for (let i = 0; i < fine(b, 7, 3); i++) b.put('steel', rbox(0.02, mh * 2, 0.18, 0.006), M4.trs(s * (0.32 + i * (0.58 / fine(b, 7, 3))), 0, 4.12, 0, s * 0.24, 0), ALLOY.titan);
      // deck and belly: rows of plates that narrow with the bow
      for (const s of SIDES) for (const belly of [false, true]) { const X = belly ? 0.665 : x, W = belly ? 0.655 : w, from = belly ? 0.32 : z1, mid = belly ? 1.9 : 2.2; b.panel(flat(s * X, W, from + GAP, mid - GAP, belly, wide), { mode: belly ? 3 : 1, screws: 0.18, feat: belly ? undefined : [{ k: 'louver', x0: 0.22, x1: 0.78, y0: 0.18, y1: 0.55, d: 0.016, n: 7 }] }); b.panel(flat(s * X, W, mid + GAP, 4.1, belly, wide), { mode: belly ? 1 : 3, screws: 0.18 }); b.panel(flat(s * X, W, -3.54, belly ? -1.36 - GAP * 1.4 : p => tail(s)(p) - GAP * 1.6, belly), { mode: s > 0 === belly ? 1 : 3, screws: 0.19 }); if (belly) b.panel(flat(s * 1.275, 0.068, -1.36, 0.32, true), { mode: 3, screws: 0 }); }
      for (const s of SIDES) for (const [i, a] of [-3.54, -1.3, 0.95, 2.6].entries()) b.panel({ at: s * HALF, half: 16.2 * D, z0: a + GAP, z1: [-1.3, 0.95, 2.6, 4.1][i] - GAP }, { mode: i % 2 ? 1 : 3, screws: 0.2 });
      b.put('hull', lathe(prof([[0.004, -3.45], [0.1, -3.1], [0.145, -2.2], [0.15, 0.5], [0.13, 1.9], [0.07, 2.9], [0.004, 3.4]]), fine(b, 22, 8), 3), M4.trs(0, 0.44, 0, 0, 0, 0, 1, 1.25, 1));
      // what lies under the wings: spar box, two ducts, coolers with a light between them
      b.put('dark', rbox(2.72, 0.2, 6.1, 0.03), M4.t(0, 0, -0.45)); b.ring('dark', [[-3.58, -0.036], [-2.62, -0.036]]);
      if (b.q) for (const s of SIDES) { for (const [q, key, r] of [[0.42, 'copper', 0.1], [1.12, 'steel', 0.115]] as const) b.put(key, cyl(r, r, 2.7, fine(b, 16, 7)).rotateX(HALF), M4.t(s * q, 0.23, -0.86), key === 'steel' ? ALLOY.burnt : 0); b.put('glow', rbox(0.05, 0.05, 2.5, 0.01), M4.t(s * 0.77, 0.13, -0.86)); const n = fine(b, 24, 8); for (let i = 0; i < n; i++) b.put('steel', rbox(0.4, 0.2, 0.014, 0.004), M4.t(s * 0.77, 0.23, 0.32 - i * (2.36 / n)), i % 4 ? ALLOY.titan : ALLOY.burnt); if (b.q >= 3) for (const z of [0.3, -0.5, -1.3, -2.0]) for (const q of [0.42, 1.12]) b.put('dark', torus(q < 1 ? 0.104 : 0.119, 0.014, 5, 16), M4.t(s * q, 0.23, z)); }
      if (b.q) for (const q of [-0.72, 0, 0.72]) { const m = M4.trs(q, -0.12, -0.5, HALF); b.turn('dark', m, [[0, 0], [0.3, 0], [0.3, 0.1], [0.26, 0.14, 1], [0.24, 0.1, 1], [0, 0.1]], 22); b.put('glow', torus(0.23, 0.014, 5, fine(b, 26, 12)), m.clone().multiply(M4.t(0, 0, 0.12))); if (b.q >= 3) for (let i = 0; i < 3; i++) b.put('copper', torus(0.08 + i * 0.05, 0.02, 5, 20), m.clone().multiply(M4.t(0, 0, 0.11))); }
      // stern: slot nozzle between bare titanium, twin fins, drooping wing tips
      b.ring('steel', [[-4.27, -0.06], [-4.25, -0.02], [-4.02, -0.02], [-4.0, 0.018], [-3.92, 0.018], [-3.9, -0.02], [-3.6, -0.02], [-3.57, -0.06]], ALLOY.titan); b.put('dark', rbox(ws * 2, hs * 2, 0.06, 0.02), M4.t(0, 0, -4.28)); b.put('glow', rbox(ws * 1.9, hs * 1.3, 0.02, 0.006), M4.t(0, 0, -4.315)); for (const s of SIDES) b.put('steel', rbox(ws * 2 + 0.1, 0.05, 0.16, 0.015), M4.t(0, s * (hs + 0.03), -4.28), ALLOY.burnt);
      if (b.q >= 2) for (const s of SIDES) for (const q of [0.34, 0.82]) { b.put('dark', rbox(0.1, 0.08, 0.14, 0.012), M4.t(s * q, 0.5, -3.62)); b.put('chrome', cyl(0.018, 0.018, 0.4, 7).rotateX(HALF), M4.t(s * q, 0.52, -3.86)); b.put('steel', cyl(0.032, 0.032, 0.2, 9).rotateX(HALF), M4.t(s * q, 0.52, -3.74)); b.put('copper', cyl(0.028, 0.028, 0.08, 8).rotateX(HALF), M4.t(s * q, 0.52, -4.0), ALLOY.brass, [0.12, 0, 8]); } // rams of the slot nozzle, their brass sleeves slide
      for (const s of SIDES) {
        b.put('hull', wing([[0, 0.64, 1.3, 0.075], [0.55, 0.26, 0.98, 0.05], [1.02, -0.16, 0.6, 0.028]], fine(b, 10, 2), fine(b, 8, 3), { mode: 3 }), M4.trs(s * 1.2, 0.34, -3.32, 0, 0, HALF - s * 0.2)); if (b.q >= 2) b.put('glow', sphere(0.026, 7, 5), M4.t(s * 1.4, 1.37, -3.85));
        b.pb.brk(pm('winglet', s), () => { const m = M4.trs(s * 1.38, -0.05, 0, 0, 0, -0.34 * s, s, 1, 1); b.put('hull', wing([[0, -0.45, 2.4, 0.09], [0.34, -0.85, 1.75, 0.055], [0.66, -1.35, 1.05, 0.03]], fine(b, 10, 2), fine(b, 8, 3), { mode: 3 }), m); b.put('steel', lathe(prof([[0, -2.5], [0.035, -2.2], [0.05, -1.6], [0.03, -1.2], [0, -1.0]]), fine(b, 12, 6), 0), M4.trs(s * 2.0, -0.27, 0), ALLOY.titan); b.put('hull', wing([[0, -1.28, 1.2, 0.05], [0.26, -1.24, 1.02, 0.044], [0.48, -1.42, 0.64, 0.026]], fine(b, 7, 2), fine(b, 7, 3), { mode: 1 }), M4.trs(s * 2.0, -0.34, 0, 0, 0, HALF)); }); // (end plate: it keeps the vortex off the wing)
        vent(b, s, { at: HALF, half: 14 * D, z0: -3.46, z1: -2.46 }, 1, 6); b.put('dark', rbox(0.42, 0.07, 1.9, 0.03), M4.t(s * 0.72, -0.5, 1.5)); b.put('glow', rbox(0.24, 0.03, 1.6, 0.01), M4.t(s * 0.72, -0.54, 1.5));
      }
      electrode(b, 1.73, 0, 1.3, 0.55, 4); const lug = towLug(b, 0.5, -3.05, 0.8), petals = new THREE.BufferGeometry(), sx = ws * 0.94 / 0.3, sy = hs * 1.25 / 0.3;
      return { fan: radial(() => vane(0.06, 0.205, [0.1, 0.13], [0.5, 1.0], 0.02, 0.06, 0.01, fine(b, 4, 2), fine(b, 4, 2)), b.q ? 9 : 6), spinner: nose(b, [[0.075, 4.04, 1], [0.07, 4.18], [0.04, 4.34], [0, 4.46]], 18), fanZ: 4.1, binder: V(1.7, 0, 1.3), frontZ: 4.3, ...lug, throat: 0,
        jet: { petals, flameOuter: flameGeo(0.3, 5.33, max(12, round(b.seg * 0.5))).scale(sx, sy, 1), flameCore: flameGeo(0.126, 2.75, 12).scale(sx, sy, 1), flameZ: -4.35, exhaustZ: -5.33 },
        hard: { nozzle: { z: -4.3, r0: hs + 0.06, r1: 0.45, open: 1.5 * hs + 0.09, tipZ: -4.687, slot: [ws, hs] }, mouth: { z: 4.3, r: 0.27, ri: 0.21, slot: [mw, mh] }, spikeZ: 4.6, body: { zA: -3.5, zB: -2.7, r: 0.5, front: -2.7, slot: [1.5, 0.5] }, spine: { zA: 0.95, zB: 2.9, y: 0.6 }, tail: { z: -3.9, y: 0.43 }, sideMax: 2.06, bottomMax: 0.64 } };
    } };
  },

};
