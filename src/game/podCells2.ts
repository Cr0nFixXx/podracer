// The remade engine cells, second half (plan step 3Q, racers 3MK to 3MY). Workshop and shared machinery: podCellShop.ts.
//   Cyclone rotor cup · Halo ring cross · Manta ray · Voltspire double beak · Kestrel falcon tail · Vanta jaws
//   Vesper sickles · Bastion barn doors · Silex clover · Nautil shell · Helix strands.
import * as THREE from 'three';
import { ALLOY, Cell, clamp01, ductOn, lipOn, mixN, panelOf, pipeOn, ringOn, soft, underOf, vane, wing, type Feat, type Field, type Klappe } from './forge';
import { M4, PartBuilder, cyl, flameGeo, lathe, prof, radial, rbox, sphere, torus } from './podKit';
import { Bau, D, GAP, HALF, PI, SIDES, TAU, V, bulkhead, casing, coreVessel, electrode, fanOf, inner, kitPoints, rails, towLug, type CellPlan } from './podCellShop';
import type { EngineSpec } from './podParts';

const { abs, cos, floor, max, pow, round, sin } = Math;
type Row = [number, number, (0 | 1)?];
const fine = (b: Bau, hi: number, lo: number) => (b.q >= 3 ? hi : lo);
/** turned spinner, stations in engine space */
const nose = (b: Bau, p: Row[], n = 36) => lathe(prof(p), fine(b, n, 12), 0);
const pm = (id: string, s: number) => id + (s < 0 ? '-' : '+');
const vent = (b: Bau, s: number, f: Omit<Field, 'at'> & { at: number }, mode = 3, n = 6) => b.pb.brk(pm('vent', s), () => b.panel({ ...f, at: s * f.at }, { mode, lift: 0.03, th: 0.046, screws: 0.15, feat: [{ k: 'louver', x0: 0.18, x1: 0.82, y0: 0.18, y1: 0.82, d: 0.018, n }] }));
const E = (L: number, R: number) => ({ L, R } as EngineSpec);

// ================================================================== cores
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
/** Plasma column behind glass between ring frames and insulated rods (Quill Voltspire). */
function coreReactor(b: Bau, r: number, z0: number, z1: number) {
  const L = z1 - z0, turns = 9, k = fine(b, 12, 6), helix = (q: number, w0: number) => Array.from({ length: turns * k + 1 }, (_, i) => { const w = i / k * TAU + w0; return V(cos(w) * q, sin(w) * q, z0 + 0.1 + (L - 0.2) * i / (turns * k)); });
  b.round('glow', [[r * 0.2, z0], [r * 0.26, z0 + L * 0.5], [r * 0.2, z1]], 0, fine(b, 14, 8)); if (!b.q) return;
  b.put('glow', pipeOn(helix(r * 0.62, 0), 0.036, fine(b, 7, 4))); if (b.q >= 2) b.put('copper', pipeOn(helix(r * 0.62, PI), 0.03, fine(b, 7, 4)));
  if (b.q >= 3) b.round('glass', [[r * 0.86, z0 + 0.03], [r * 0.86, z1 - 0.03]]);
  for (const t of [0, 0.25, 0.5, 0.75, 1]) { const z = z0 + 0.06 + t * (L - 0.12); b.round('steel', [[r * 0.88, z - 0.05], [r * 1.04, z - 0.042, 1], [r * 1.04, z + 0.042, 1], [r * 0.88, z + 0.05]], t % 0.5 ? ALLOY.brass : ALLOY.anodised); b.bolts(r * 1.035, 24, 0.014, z, true); }
  for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU; b.put('steel', cyl(0.022, 0.022, L, 8).rotateX(HALF), b.at(a, r * 0.98, (z0 + z1) / 2)); if (b.q >= 3) for (const t of [0.125, 0.375, 0.625, 0.875]) b.turn('chrome', b.at(a, r * 0.98, z0 + t * L), [[0.022, -0.1], [0.05, -0.08], [0.05, -0.06], [0.034, -0.05], [0.05, -0.03], [0.05, -0.01], [0.034, 0], [0.05, 0.02], [0.05, 0.04], [0.022, 0.06]], 12, ALLOY.polished); }
}
/** Bare shaft with two radial impellers and their bearing cages (Kestrel). */
function coreShaft(b: Bau, r: number, z0: number, z1: number) {
  const L = z1 - z0; b.round('chrome', [[0.3, z0], [0.3, z0 + L * 0.3], [0.36, z0 + L * 0.34], [0.3, z0 + L * 0.4], [0.3, z1]], ALLOY.polished); b.round('steel', [[r * 0.62, z0], [r * 0.62, z0 + 0.16], [0.32, z0 + 0.36]], ALLOY.titan); if (!b.q) return;
  for (const [t, key, n] of [[0.42, 'copper', 26], [0.8, 'steel', 30]] as const) {
    const z = z0 + t * L, c = b.q >= 3 ? n : round(n * 0.6); b.round(key, [[0.32, z - 0.34], [0.46, z - 0.2], [r * 0.94, z - 0.05, 1], [r * 0.94, z + 0.02, 1], [0.32, z + 0.03]], key === 'copper' ? ALLOY.brass : ALLOY.titan);
    b.put(key, radial(() => vane(0.34, r * 0.92, [0.42, 0.13], [0.1, 0.62], -0.06, 0.05, 0.02, fine(b, 4, 2), fine(b, 4, 2)), c), M4.t(0, 0, z + 0.16), key === 'copper' ? ALLOY.brass : ALLOY.titan); // (the golden sun wheel)
    if (b.q >= 2) { b.round('dark', [[r * 0.94, z + 0.2], [r * 1.02, z + 0.21, 1], [r * 1.02, z + 0.31, 1], [r * 0.94, z + 0.32]]); b.bolts(r * 1.015, 28, 0.014, z + 0.26, true); }
  }
  if (b.q >= 2) for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.3; b.put('steel', rbox(0.05, 0.05, L, 0.01), b.at(a, r * 1.02, (z0 + z1) / 2)); b.pipe('copper', [[a + 0.3, r * 0.6, z0 + 0.12], [a + 0.3, r * 0.98, z0 + 0.3], [a + 0.36, r * 1.0, z0 + L * 0.6], [a + 0.36, 0.4, z0 + L * 0.64]], 0.018, { clips: 0.4 }); }
}
/** Light behind ribs of black ceramic (Vanta Rift). */
function coreRift(b: Bau, r: number, z0: number, z1: number) {
  const L = z1 - z0, n = b.q >= 3 ? 18 : 10; b.round('glow', [[r * 0.5, z0], [r * 0.72, z0 + L * 0.35], [r * 0.78, z0 + L * 0.7], [r * 0.6, z1]]); if (!b.q) return;
  for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * TAU; b.put('dark', wing([[0, L * 0.47, L * 0.94, 0.05], [0.12, L * 0.45, L * 0.9, 0.04], [0.24, L * 0.4, L * 0.8, 0.022]], 3, fine(b, 6, 3)), b.at(a, r * 0.76, (z0 + z1) / 2).multiply(M4.trs(0, 0, 0, 0, 0, HALF))); }
  if (b.q < 2) return; for (const t of [0.12, 0.5, 0.88]) b.round('chrome', [[r * 0.9, z0 + t * L - 0.03], [r * 1.05, z0 + t * L - 0.024, 1], [r * 1.05, z0 + t * L + 0.024, 1], [r * 0.9, z0 + t * L + 0.03]], ALLOY.polished);
  if (b.q >= 3) for (const t of [0.12, 0.5, 0.88]) b.bolts(r * 1.045, 26, 0.012, z0 + t * L, true);
}
/** Field coils of flat copper wire, light stands between them (Vesper). */
function coreField(b: Bau, r: number, z0: number, z1: number, n: number) {
  const L = z1 - z0, w = L / n; b.round('dark', [[r * 0.5, z0], [r * 0.5, z1]]); if (!b.q) return;
  for (let i = 0; i < n; i++) {
    const z = z0 + (i + 0.5) * w, wires = b.q >= 4 ? 6 : b.q === 3 ? 4 : 2; b.round('glow', [[r * 0.5, z - w * 0.5], [r * 0.7, z - w * 0.49, 1], [r * 0.7, z - w * 0.4, 1], [r * 0.5, z - w * 0.39]], 0, fine(b, 30, 14));
    for (let k = 0; k < wires; k++) b.put('copper', torus(r * 0.86, w * 0.3 / wires, 6, fine(b, 36, 16)), M4.t(0, 0, z + ((k + 0.5) / wires - 0.5) * w * 0.6 + w * 0.05), k % 2 ? ALLOY.burnt : 0);
    if (b.q >= 2) for (const s of SIDES) b.round('steel', [[r * 0.5, z + w * 0.05 + s * w * 0.33 - 0.014], [r, z + w * 0.05 + s * w * 0.33 - 0.012, 1], [r, z + w * 0.05 + s * w * 0.33 + 0.012, 1], [r * 0.5, z + w * 0.05 + s * w * 0.33 + 0.014]], ALLOY.anodised, fine(b, 34, 16));
  }
  if (b.q >= 3) for (let i = 0; i < 4; i++) { const a = i * HALF + 0.78; b.put('steel', rbox(0.045, 0.035, L * 0.97, 0.008), b.at(a, r * 1.02, (z0 + z1) / 2)); b.pipe('rubber', [[a + 0.4, r, z0 + 0.06], [a + 0.4, r * 1.07, z0 + 0.2], [a + 0.4, r * 1.07, z1 - 0.2], [a + 0.4, r, z1 - 0.06]], 0.016, { clips: 0.35 }); }
}
/** Winch drums, a gear train and roller chains of an ore ferry (Bastion). */
function coreHoist(b: Bau, r: number, z0: number, z1: number) {
  const L = z1 - z0, Z = (t: number) => z0 + t * L; b.round('steel', [[r * 0.9, z0], [r * 0.9, Z(0.08)], [r, Z(0.09), 1], [r, Z(0.14), 1], [r * 0.74, Z(0.15), 1], [r * 0.74, Z(0.44), 1], [r, Z(0.45), 1], [r, Z(0.52), 1], [r * 0.74, Z(0.53), 1], [r * 0.74, Z(0.84), 1], [r, Z(0.85), 1], [r, Z(0.9), 1], [r * 0.9, Z(0.91)], [r * 0.9, z1]], ALLOY.iron); if (!b.q) return;
  const wraps = b.q >= 3 ? 11 : 5; for (const [t0, t1] of [[0.17, 0.42], [0.55, 0.82]]) for (let i = 0; i < wraps; i++) b.put('steel', torus(r * 0.79, r * 0.036, 5, fine(b, 34, 16)), M4.t(0, 0, Z(mixN(t0, t1, i / (wraps - 1)))), i % 4 ? 0 : ALLOY.burnt);
  if (b.q < 2) return; b.put('copper', radial(() => rbox(0.06, 0.08, L * 0.05, 0.008).translate(0, r * 1.0, 0), fine(b, 44, 22)), M4.t(0, 0, Z(0.485)), ALLOY.brass); for (const t of [0.115, 0.875]) b.bolts(r * 0.995, 28, 0.024, Z(t), true);
  if (b.q >= 3) for (let i = 0; i < 4; i++) { const a = PI / 4 + i * HALF; for (let k = 0; k < 30; k++) b.put(k % 2 ? 'steel' : 'dark', rbox(k % 2 ? 0.07 : 0.11, 0.035, L / 30 * 0.92, 0.008), b.at(a, r * 1.09, Z((k + 0.5) / 30)), ALLOY.iron); for (const t of [0.03, 0.97]) b.put('chrome', cyl(0.12, 0.12, 0.16, 16).rotateZ(HALF), b.at(a, r * 1.02, Z(t))); }
}
/** Induction stack: glowing rings between copper plates on a square shaft (Silex). */
function coreStack(b: Bau, r: number, z0: number, z1: number, n: number) {
  const L = z1 - z0, w = L / n; b.round('dark', [[r * 0.6, z0], [r * 0.6, z1]]); if (!b.q) return;
  for (let i = 0; i < n; i++) { const z = z0 + (i + 0.5) * w; b.round(i % 2 ? 'copper' : 'steel', [[r * 0.6, z - w * 0.34], [r * 0.98, z - w * 0.3, 1], [r * 0.98, z - w * 0.06, 1], [r * 0.6, z - w * 0.02]], i % 2 ? 0 : ALLOY.titan, fine(b, 40, 18)); b.put('glow', torus(r * 0.76, w * 0.13, 6, fine(b, 40, 16)), M4.t(0, 0, z + w * 0.22)); }
  if (b.q >= 2) for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 6 * TAU; b.put('steel', rbox(0.05, 0.06, L, 0.01), b.at(a, r * 1.01, (z0 + z1) / 2)); if (b.q >= 3) for (let k = 0; k < n; k++) b.put('chrome', cyl(0.014, 0.014, 0.03, 6), b.at(a, r * 1.05, z0 + (k + 0.33) * w)); }
}
/** Two banks of cylinders over an open crankshaft, copper runners between them (Nautil). */
function corePistons(b: Bau, r: number, z0: number, z1: number, n: number) {
  const L = z1 - z0, w = L / n; b.round('dark', [[r * 0.52, z0], [r * 0.52, z1]]); if (!b.q) return;
  for (let i = 0; i < n; i++) for (let j = 0; j < 5; j++) {
    const a = j / 5 * TAU + (i % 2) * 0.63 + 0.2, z = z0 + (i + 0.5) * w, m = b.at(a, r * 0.48, z).multiply(M4.trs(0, 0, 0, -HALF)), h = r * 0.5;
    b.turn((i + j) % 2 ? 'copper' : 'steel', m, [[w * 0.36, 0], [w * 0.36, h * 0.3], [w * 0.42, h * 0.32, 1], [w * 0.42, h * 0.4, 1], [w * 0.34, h * 0.42], [w * 0.42, h * 0.5, 1], [w * 0.42, h * 0.58, 1], [w * 0.34, h * 0.6], [w * 0.4, h * 0.7, 1], [w * 0.4, h * 0.86, 1], [w * 0.2, h * 0.9], [0, h * 0.92]], 14, (i + j) % 2 ? ALLOY.brass : ALLOY.own);
    if (b.q >= 3) { b.put('chrome', cyl(0.024, 0.024, 0.09, 8), b.at(a, r * 0.98, z)); if (i < n - 1) b.pipe('copper', [[a + 0.16, r * 0.8, z], [a + 0.22, r * 1.0, z + w * 0.3], [a + 0.42, r * 1.0, z + w * 0.7], [a + 0.47, r * 0.8, z + w]], 0.02, { clips: 0, ends: false, bend: 0.06 }); }
  }
  for (const t of [0.01, 0.5, 0.99]) b.round('steel', [[r * 0.5, z0 + t * L - 0.03], [r * 1.02, z0 + t * L - 0.026, 1], [r * 1.02, z0 + t * L + 0.026, 1], [r * 0.5, z0 + t * L + 0.03]], ALLOY.brass);
}
/** Two strands wound against each other round a bright core, rungs between them (Helix). */
function coreHelix(b: Bau, r: number, z0: number, z1: number, pitch: number) {
  const L = z1 - z0, k = fine(b, 44, 16), strand = (q: number, w0: number, p: number) => Array.from({ length: k + 1 }, (_, i) => { const z = z0 + 0.05 + (L - 0.1) * i / k, a = w0 + p * (z - z0); return V(sin(a) * q, cos(a) * q, z); });
  b.round('glow', [[r * 0.3, z0], [r * 0.36, z0 + L * 0.5], [r * 0.3, z1]], 0, fine(b, 18, 8)); if (!b.q) return;
  for (let i = 0; i < 3; i++) { b.put('copper', pipeOn(strand(r * 0.84, i * TAU / 3, pitch * 4), 0.05, fine(b, 9, 5)), undefined, i % 2 ? ALLOY.burnt : 0); if (b.q >= 2) b.put('steel', pipeOn(strand(r * 0.7, i * TAU / 3 + 0.5, -pitch * 4), 0.034, fine(b, 8, 4)), undefined, ALLOY.anodised); }
  if (b.q >= 2) for (const t of [0.02, 0.26, 0.5, 0.74, 0.98]) { const z = z0 + t * L; b.round('steel', [[r * 0.88, z - 0.03], [r * 1.03, z - 0.026, 1], [r * 1.03, z + 0.026, 1], [r * 0.88, z + 0.03]], ALLOY.titan); b.bolts(r * 1.025, 24, 0.013, z, true); }
  if (b.q >= 3) for (let i = 0; i < 14; i++) { const a = i * 0.9, z = z0 + (i + 0.5) / 14 * L; b.put('chrome', cyl(0.018, 0.018, r * 1.5, 7), b.at(a, 0, z)); }
}

// ================================================================== the racers
/** Place on a flat body: `x` metres off the middle, `w` half its width. */
const flat = (x: number, w: number, z0: Field['z0'], z1: Field['z1'], belly = false, wide?: Field['wide']): Field => ({ at: belly ? PI : 0, half: w / 0.5, x: [x, w], z0, z1, wide });

export const LATE: Record<string, (e: EngineSpec) => CellPlan> = {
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
        hard: kitPoints(E(7, 0.95), { open: 0.79, throat: 0.585, tip: 0.595, mouth: 0.94, mouthZ: 3.45, ri: 0.77, spike: 4.2, zA: -2.34, zB: -1.88, r: 0.95, spineA: 1.7, spineB: 3.2, spineY: 0.98, tailZ: -2.6, tailY: 0.88, side: 1.31, bottom: 1.167 }) };
    } };
  },
  // ---------------------------------------------------------------- Kestrel VX-9: a falcon that brakes. Three tail feathers, three metres long, fan out over the back; the belly opens a shield
  kestrel: () => {
    const C = new Cell([[-3.43, 0.93, 0.93, 2], [-2.7, 1.07, 1.07, 2], [-1.8, 1.1, 1.1, 2], [-0.6, 1.08, 1.08, 2], [0.5, 1.15, 1.15, 2], [1.5, 1.28, 1.28, 2.1], [2.5, 1.33, 1.33, 2.2], [3.1, 1.3, 1.3, 2.1], [3.43, 1.24, 1.24, 2]]);
    const z1 = 1.16, h = 21.7 * D, S = 44 * D, B = 30 * D, feather = (at: number, l: number) => (p: number) => z1 - l + 0.62 * pow(abs(p - at) / h, 2.1), len = [3.0, 2.72, 2.72];
    const flaps: Klappe[] = [...[0, S, -S].map((at, i): Klappe => ({ at, half: h, z0: feather(at, len[i]), z1, dir: -1, gain: i ? 0.52 : 0.64, th: 0.034, inside: 'waben', paint: i ? [1, 3] : [3, 1], rams: [0], foot: 0.36, lug: 1.2, bar: 0.034, band: 0.08, feat: [{ k: 'raise', x0: 0.46, x1: 0.54, y0: 0.08, y1: 0.96, d: 0.008 }, { k: 'groove', x0: 0.13, x1: 0.87, y0: 0.2, y1: 0.95, d: 0.005, w: 0.01 }] })),
      { at: PI, half: B, z0: p => -0.78 + 0.2 * pow(abs(p - PI) / B, 3), z1, dir: -1, gain: 0.46, th: 0.045, inside: 'waben', paint: [3, 1], rams: [-0.3, 0.3], foot: 0.34, lug: 1.0, bar: 0.034, band: 0.08 }];
    return { skin: C, flaps, core: 0.84, build: b => {
      const back = -2.36, lo = -1.94, j = GAP / 1.1; b.put('chrome', lipOn(C, () => 3.43, 0.18, 0.12, b.n, fine(b, 14, 5)), undefined, ALLOY.polished); b.put('steel', ductOn(C, () => 3.43, 0.18, 0.12, 1.11, 2.94, b.n, fine(b, 6, 2)), undefined, ALLOY.anodised); b.ring('dark', [[z1 - 0.02, -0.036], [3.26, -0.036]]);
      for (let i = 0; i < 5; i++) { const at = i * 72 * D; b.panel({ at, half: 36 * D - j, z0: z1 + GAP, z1: 2.26 - GAP }, { mode: i % 2 ? 1 : 3, screws: 0.18 }); b.panel({ at: at + 36 * D, half: 36 * D - j, z0: 2.26 + GAP, z1: 3.23 }, { mode: i % 2 ? 3 : 1, screws: 0.18, feat: i === 2 ? [{ k: 'louver', x0: 0.34, x1: 0.66, y0: 0.3, y1: 0.7, d: 0.014, n: 6 }] : undefined }); }
      // under the feathers and in the windows of the flanks: the shaft with its two sun wheels
      coreShaft(b, 0.82, lo, z1 + 0.04); bulkhead(b, z1 + 0.02, 0.8, -1, 12); bulkhead(b, lo + 0.02, 0.5, 1, 10); rails(b, [107 * D, -107 * D], 19 * D, lo, z1, 0.05, 6);
      for (const s of SIDES) { b.panel({ at: s * 76.4 * D, half: 10 * D, z0: lo + GAP, z1: z1 - GAP }, { mode: 1, screws: 0.18 }); b.panel({ at: s * 138.4 * D, half: 10.8 * D, z0: lo + GAP, z1: z1 - GAP }, { mode: 3, screws: 0.18 }); }
      for (const k of flaps) b.panel({ at: k.at, half: k.half, z0: back, z1: p => (k.at === PI ? -0.78 + 0.2 * pow(abs(p - PI) / B, 3) : feather(k.at, k.at ? len[1] : len[0])(p)) - GAP * 1.6 }, { mode: k.at ? 1 : 3, screws: 0.19 }); for (const s of SIDES) b.panel({ at: s * 107.8 * D, half: 41.6 * D, z0: back, z1: lo - GAP }, { mode: 3, screws: 0.19 }); b.ring('dark', [[back - 0.03, -0.034], [lo, -0.034]]); casing(b, -3.35, back - 0.02, z => C.r(0, z) - 0.05, [0.14, 0.5, 0.9], 12, ALLOY.brass);
      for (const s of SIDES) {
        b.pb.brk(pm('scoop', s), () => { const f: Field = { at: s * 1.86, half: 0.3, z0: 1.26, z1: 2.42, wide: z => 0.72 + 0.28 * soft(1.4, 2.4, z) }; b.panel(f, { mode: 1, lift: 0.13, th: 0.034, screws: 0.15, under: 'spant', feat: [{ k: 'groove', x0: 0.14, x1: 0.86, y0: 0.12, y1: 0.85, d: 0.005, w: 0.01 }] }); for (const e of SIDES) b.put('steel', rbox(0.03, 0.13, 1.02, 0.008), b.at(s * 1.86 + e * 0.26, C.r(1.86, 1.8) + 0.05, 1.8)); b.put('dark', rbox(0.62, 0.1, 0.05, 0.01), b.at(s * 1.86, C.r(1.86, 1.4) + 0.05, 1.38)); });
        vent(b, s, { at: 138.4 * D, half: 0.165, z0: -1.72, z1: -0.22 }, 1, 9); b.hatch(s * 0.72, 1.72, 0.4, 0.42, 3); b.grip(s * 0.3, 2.0);
      }
      b.probe(0.2, 2.95); electrode(b, 1.59, 0.18, 1.72, 0.66); const lug = towLug(b, C.r(0, -2.12), -2.13);
      return { fan: fanOf(b, 22, 0.34, 1.09, [0.28, 0.33], [0.5, 1.08], 0.12, 0.08, 0.019), spinner: nose(b, [[0.38, 2.84, 1], [0.38, 3.06], [0.33, 3.28], [0.21, 3.5], [0.1, 3.64], [0, 3.69]], 44), fanZ: 3.04, fanMat: 'steel', fanSpin: 0.79, openRotor: true, binder: V(1.55, 0.18, 1.72), frontZ: 3.69, ...lug, throat: (inner(b, 1.11, 2.9, 23), 0.86),
        hard: kitPoints(E(6.86, 1.26), { open: 1.17, throat: 0.86, tip: 0.583, mouth: 1.27, mouthZ: 3.38, ri: 1.08, spike: 3.69, zA: -2.32, zB: -1.98, r: 1.09, spineA: 1.24, spineB: 3.1, spineY: 1.3, tailZ: -2.6, tailY: 1.05, side: 1.512, bottom: 1.474 }) };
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
        vent(b, s, { at: HALF, half: 0.46, z0: -2.44, z1: -1.58 }, 3, 6); b.hatch(s * 0.7, -1.35, 0.36, 0.4, 3); b.grip(s * 0.5, -2.1);
      }
      for (const z of [0.3, -1.33]) electrode(b, 1.33, 0.02, z, 0.62); const lug = towLug(b, C.r(0, -1.6), -1.62, 0.9);
      return { fan: fanOf(b, 9, 0.24, 0.845, [0.32, 0.46], [0.5, 1.08], 0.1, 0.09, 0.026), spinner: nose(b, [[0.28, 2.5, 1], [0.28, 2.76], [0.23, 3.02], [0.13, 3.24], [0.05, 3.36], [0, 3.4]]), fanZ: 2.76, fanMat: 'chrome', fanSpin: 0.37, openRotor: true, binder: V(1.3, 0.02, 0.3), frontZ: 5.02, ...lug, throat: (inner(b, 0.86, 2.56, 15), 0.62),
        hard: kitPoints(E(8.2, 0.93), { open: 0.84, throat: 0.62, tip: 0.697, mouth: 0.97, mouthZ: 3.4, ri: 0.84, spike: 3.4, zA: -2.46, zB: -1.04, r: 0.96, spineA: 2.12, spineB: 2.7, spineY: 1.08, tailZ: -2.9, tailY: 0.9, side: 1.367, bottom: 1.73 }) };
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
        hard: kitPoints(E(7.56, 0.81), { open: 0.66, throat: 0.485, tip: 0.643, mouth: 0.8, mouthZ: 3.74, ri: 0.665, spike: 3.99, zA: -2.58, zB: -1.86, r: 0.76, spineA: 1.66, spineB: 3.4, spineY: 0.85, tailZ: -2.9, tailY: 0.69, side: 1.377, bottom: 1.495 }) };
    } };
  },
  // ---------------------------------------------------------------- Bastion R-4: an ore ferry with walls. Three barn doors, ten centimetres thick, swing out on chains and rams
  bastion: () => {
    const C = new Cell([[-4.07, 1.0, 1.0, 3], [-3.4, 1.14, 1.14, 4.5], [-2.4, 1.2, 1.2, 6], [0, 1.23, 1.23, 7], [2.2, 1.23, 1.25, 7], [3.4, 1.21, 1.24, 6.5], [4.07, 1.17, 1.2, 6]]);
    const z0 = -1.22, z1 = 1.74, h = 36 * D, flaps = [HALF, 0, -HALF].map((at, i): Klappe => ({ at, half: h, z0, z1, dir: -1, gain: [0.82, 0.6, 0.4][i], th: 0.1, inside: 'waben', paint: i === 1 ? [3, 1] : [1, 3], rams: [-0.5, 0.5], foot: 0.46, lug: 1.55, bar: 0.052, band: 0.16, feat: [{ k: 'raise', x0: 0.05, x1: 0.47, y0: 0.1, y1: 0.93, d: 0.016 }, { k: 'raise', x0: 0.53, x1: 0.95, y0: 0.1, y1: 0.93, d: 0.016 }] }));
    return { skin: C, flaps, core: 0.98, build: b => {
      b.put('steel', lipOn(C, () => 4.07, 0.26, 0.15, b.n * 2, fine(b, 14, 5)), undefined, ALLOY.iron); b.put('dark', ductOn(C, () => 4.07, 0.26, 0.15, 0.98, 3.2, b.n * 2, fine(b, 7, 3))); b.ring('dark', [[z1 - 0.02, -0.07], [3.84, -0.07]]);
      // two shafts: a cast beam divides the mouth, bars in front of the turbine
      b.put('steel', rbox(2.06, 0.24, 0.42, 0.04), M4.t(0, 0, 3.78), ALLOY.iron); b.put('hazard', rbox(1.8, 0.1, 0.02, 0.005), M4.t(0, 0, 3.997)); if (b.q) for (const s of SIDES) for (let i = 0; i < 7; i++) b.put('steel', rbox(0.055, 0.86, 0.1, 0.014), M4.t((i - 3) * 0.27, s * 0.55, 3.76), ALLOY.iron);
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
        hard: { ...kitPoints(E(8.14, 1.21), { open: 1.1, throat: 0.79, tip: 0.692, mouth: 1.24, mouthZ: 4.02, ri: 0.94, spike: 4.1, zA: -2.56, zB: -1.32, r: 1.18, spineA: 1.85, spineB: 3.7, spineY: 1.25, tailZ: -3.0, tailY: 1.04, side: 1.55, bottom: 1.689 }) } };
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
        hard: kitPoints(E(9, 0.815), { open: 0.78, throat: 0.59, tip: 0.765, mouth: 0.86, mouthZ: 2.46, ri: 0.7, spike: 3.119, zA: -2.54, zB: -1.54, r: 0.84, spineA: -2.52, spineB: -1.62, spineY: 0.86, tailZ: -3.0, tailY: 0.8, side: 1.49, bottom: 1.107 }) };
    } };
  },
  // ---------------------------------------------------------------- Nautil IX: a shell. Four chambers wind round the body, each longer than the one before, and open like a spiral staircase
  nautil: () => {
    const C = new Cell([[-3.36, 0.76, 0.76, 2], [-2.6, 0.92, 0.92, 2], [-1.5, 1.02, 1.02, 2], [-0.2, 1.06, 1.06, 2], [1.1, 1.05, 1.05, 2], [2.3, 0.99, 0.99, 2], [3, 0.95, 0.95, 2], [3.36, 0.9, 0.9, 2]]);
    const h = 31.6 * D, T: [number, number, number, number][] = [[-66, 1.86, 1.2, 0.46], [-2, 1.46, 1.58, 0.68], [62, 1.0, 1.98, 0.82], [126, 0.5, 2.4, 0.56]], edge = (i: number) => (p: number) => T[i][1] - T[i][2] + 0.34 * pow(abs(p - T[i][0] * D) / h, 2.4), top = 2.34, back = -2.32;
    const flaps = T.map(([a, z, , gain], i): Klappe => ({ at: a * D, half: h, z0: edge(i), z1: z, dir: -1, gain, th: 0.042, inside: 'waben', paint: i % 2 ? [3, 1] : [1, 3], rams: [0], foot: 0.3, lug: 0.62 + i * 0.16, bar: 0.034, band: 0.08, feat: [0.24, 0.42, 0.6, 0.78].slice(0, i + 1).map((y): Feat => ({ k: 'raise', x0: 0.06, x1: 0.94, y0: y, y1: y + 0.07, d: 0.009 })) }));
    return { skin: C, flaps, core: 0.8, zone: (b, _slot, out) => {
      // what the chambers leave free, sector by sector: a plate before and one behind each of them, two broad ones under the belly
      T.forEach(([a, z], i) => { const at = out * a * D; b.panel({ at, half: h, z0: z + GAP, z1: top - GAP }, { mode: i % 2 ? 1 : 3, th: 0.036, screws: 0.19 }); b.panel({ at, half: h, z0: back, z1: p => edge(i)(out * p) - GAP * 1.6 }, { mode: i % 2 ? 1 : 3, th: 0.036, screws: 0.19 }); }); for (const [k, q] of [[back, -0.1], [-0.1, top]].entries()) b.panel({ at: out * 210 * D, half: 51.6 * D, z0: q[0] + (k ? GAP : 0), z1: q[1] - GAP }, { mode: k ? 1 : 3, th: 0.036, screws: 0.2 });
    }, build: b => {
      b.put('chrome', lipOn(C, () => 3.36, 0.18, 0.1, b.n, fine(b, 14, 5)), undefined, ALLOY.brass); b.put('dark', ductOn(C, () => 3.36, 0.18, 0.1, 0.8, 2.8, b.n, fine(b, 6, 2))); b.ring('dark', [[top - 0.02, -0.04], [3.2, -0.04]]); b.ring('steel', [[top - 0.012, -0.05], [top - 0.01, 0.008], [top + 0.03, 0.008], [top + 0.032, -0.05]], ALLOY.brass);
      for (let i = 0; i < 4; i++) b.panel({ at: i * HALF, half: PI / 4 - GAP, z0: top + 0.04, z1: 3.16 }, { mode: i % 2 ? 3 : 1, th: 0.036, screws: 0.18 }); corePistons(b, 0.8, -1.95, 1.9, 7); bulkhead(b, 1.93, 0.42, -1, 12); b.ring('dark', [[-1.98, -0.036], [-1.98, -0.55]]); b.ring('dark', [[back - 0.03, -0.038], [-1.96, -0.038]]); casing(b, -3.28, back - 0.01, z => C.r(0, z) - 0.05, [0.14, 0.52, 0.9], 9, ALLOY.brass);
      for (const s of SIDES) {
        b.pb.brk(pm('cooler', s), () => { const x = s * 0.24, n = fine(b, 26, 9); b.put('dark', rbox(0.3, 0.12, 2.7, 0.03), M4.t(x, -1.1, -0.1)); for (let i = 0; i < n; i++) b.put('copper', rbox(0.28, 0.42, 0.016, 0.004), M4.t(x, -1.36, 1.1 - i * (2.4 / (n - 1))), i % 3 ? ALLOY.burnt : 0); for (const y of [-1.26, -1.46]) b.put('steel', cyl(0.03, 0.03, 2.7, 8).rotateX(HALF), M4.t(x, y, -0.1)); b.put('steel', rbox(0.3, 0.05, 2.74, 0.02), M4.t(x, -1.6, -0.1), ALLOY.brass); });
        vent(b, s, { at: 0.72, half: 0.54, z0: 2.42, z1: 3.1 }, 3, 5); b.grip(s * 0.4, -2.1, 0.2);
      }
      b.probe(0.2, 3.0, 0.3); electrode(b, 1.3, 0.05, 2.12, 0.66); const lug = towLug(b, C.r(0, -2.14), -2.17, 0.86);
      return { fan: fanOf(b, 15, 0.2, 0.785, [0.26, 0.3], [0.5, 1.06], 0.08, 0.08, 0.018), spinner: nose(b, [[0.24, 2.76, 1], [0.24, 2.98], [0.2, 3.16], [0.11, 3.32], [0.04, 3.39], [0, 3.412]]), fanZ: 2.94, fanMat: 'copper', fanSpin: 0.72, openRotor: true, binder: V(1.27, 0.05, 2.12), frontZ: 3.412, ...lug, throat: (inner(b, 0.8, 2.78, 15), 0.645),
        hard: kitPoints(E(6.72, 0.914), { open: 0.87, throat: 0.645, tip: 0.571, mouth: 0.93, mouthZ: 3.3, ri: 0.78, spike: 3.412, zA: -2.28, zB: -2.02, r: 0.96, spineA: 2.42, spineB: 3.1, spineY: 0.97, tailZ: -2.6, tailY: 0.89, side: 1.418, bottom: 1.714 }) };
    } };
  },
  // ---------------------------------------------------------------- Helix Q-7: wound like a thread of life. Three strands of skin run round the body and lift off, between them the coils lie bare
  helix: () => {
    const C = new Cell([[-4.34, 0.55, 0.55, 2], [-3.6, 0.7, 0.7, 2], [-2.4, 0.82, 0.82, 2], [-1, 0.87, 0.87, 2], [0.6, 0.9, 0.9, 2], [2.2, 0.9, 0.9, 2], [3.4, 0.84, 0.84, 2.1], [4.34, 0.74, 0.74, 2]]);
    const z0 = -1.32, z1 = 2.32, h = 27 * D, pitch = 0.27, twist: [number, number] = [pitch, z1], P: [number, number][] = [[34, 0.62], [154, 0.42], [-86, 0.34]], tip = (at: number) => (p: number) => z0 + 0.7 * pow(abs(p - at) / h, 2.2);
    const flaps = P.map(([a, gain], i): Klappe => ({ at: a * D, half: h, z0: tip(a * D), z1, twist, dir: -1, gain, th: 0.034, inside: 'waffel', paint: i === 1 ? [3, 1] : [1, 3], rams: [0], foot: 0.32, lug: 1.02, bar: 0.03, band: 0.06, feat: [{ k: 'groove', x0: 0.14, x1: 0.86, y0: 0.2, y1: 0.95, d: 0.005, w: 0.01 }, { k: 'raise', x0: 0.47, x1: 0.53, y0: 0.16, y1: 0.95, d: 0.007 }] }));
    return { skin: C, flaps, core: 0.64, paint: { rear: null }, zone: (b, _slot, out) => {
      for (const [i, [a]] of P.entries()) { const at = out * a * D, r = at + 60 * D; b.panel({ at: r, half: 15 * D, z0: z0 - 0.06, z1: z1 - GAP, twist }, { mode: i ? 1 : 3, screws: 0.2 }); for (const s of SIDES) b.pipe('copper', [0, 0.25, 0.5, 0.75, 1].map((t): [number, number, number] => { const z = mixN(z0 - 0.02, z1 - 0.02, t); return [r + s * 24 * D + pitch * (z - z1), C.r(0, z) - 0.06, z]; }), 0.032, { clips: 0.4, bend: 0.5 }); }
    }, build: b => {
      const j = GAP / 0.86, front = 4.3, back = -2.5; b.put('chrome', lipOn(C, () => front, 0.16, 0.08, b.n, fine(b, 14, 5)), undefined, ALLOY.polished); b.put('dark', ductOn(C, () => front, 0.16, 0.08, 0.62, 3.62, b.n, fine(b, 7, 3))); b.ring('dark', [[z1 - 0.02, -0.034], [4.15, -0.034]]);
      for (let i = 0; i < 3; i++) { const at = i * 120 * D; b.panel({ at, half: 60 * D - j, z0: z1 + GAP, z1: 3.3 - GAP, twist }, { mode: i ? 3 : 1, screws: 0.2 }); b.panel({ at: at + 60 * D, half: 60 * D - j, z0: 3.3 + GAP, z1: 4.12, twist }, { mode: i ? 1 : 3, screws: 0.2, feat: [{ k: 'louver', x0: 0.4, x1: 0.6, y0: 0.25, y1: 0.7, d: 0.014, n: 5 }] }); b.panel({ at, half: 60 * D - j, z0: back, z1: z0 - 0.08, twist: [pitch, z0] }, { mode: i ? 1 : 3, screws: 0.2 }); }
      coreHelix(b, 0.66, z0 - 0.06, z1 + 0.02, pitch); bulkhead(b, z1 + 0.005, 0.52, -1, 10); b.ring('steel', [[z0 - 0.075, -0.05], [z0 - 0.07, 0.006], [z0 - 0.02, 0.006], [z0 - 0.015, -0.05]], ALLOY.titan); b.ring('dark', [[z0 - 0.05, -0.04], [z0 - 0.05, -0.4]]); b.ring('dark', [[back - 0.03, -0.034], [z0 - 0.06, -0.034]]); casing(b, -4.27, back - 0.02, z => C.r(0, z) - 0.04, [0.1, 0.36, 0.64, 0.93], 8);
      // field coil round the stern: a half on each flank
      for (const s of SIDES) {
        b.pb.brk(pm('helix', s), () => { for (let i = 0; i < 4; i++) b.put('copper', torus(0.985 - i * 0.012, 0.058, fine(b, 9, 5), fine(b, 34, 12), 2.5), M4.trs(0, 0, -2.0 - i * 0.135, 0, 0, s > 0 ? -1.25 : PI - 1.25), i % 2 ? ALLOY.burnt : 0); for (const a of [0.5, 1.57, 2.64]) b.put('steel', rbox(0.07, 0.2, 0.62, 0.016), b.at(s * a, 0.94, -2.2), ALLOY.titan); b.put('glow', torus(0.9, 0.016, 5, fine(b, 30, 10), 2.4), M4.trs(0, 0, -1.9, 0, 0, s > 0 ? -1.2 : PI - 1.2)); });
        vent(b, s, { at: 0.74, half: 0.5, z0: 2.46, z1: 3.24 }, 3, 6); b.grip(s * 0.4, 3.5, 0.2);
      }
      b.probe(0.3, 3.9, 0.3); for (const z of [2.97, -1.8]) electrode(b, z > 0 ? 1.15 : 1.14, 0, z, 0.6); const lug = towLug(b, C.r(0, -2.8), -2.84, 0.72);
      return { fan: fanOf(b, 11, 0.16, 0.605, [0.22, 0.27], [0.5, 1.06], 0.07, 0.08, 0.016), spinner: nose(b, [[0.19, 3.58, 1], [0.19, 3.8], [0.15, 4.06], [0.09, 4.34], [0.04, 4.54], [0, 4.716]]), fanZ: 3.76, fanMat: 'chrome', fanSpin: 1.46, openRotor: true, binder: V(1.12, 0, 2.97), frontZ: 4.716, ...lug, throat: (inner(b, 0.62, 3.6, 13), 0.47),
        hard: kitPoints(E(8.68, 0.845), { open: 0.66, throat: 0.47, tip: 0.738, mouth: 0.77, mouthZ: 4.26, ri: 0.605, spike: 4.716, zA: -3.2, zB: -2.62, r: 0.74, spineA: 2.42, spineB: 3.9, spineY: 0.87, tailZ: -3.4, tailY: 0.72, side: 1.206, bottom: 1.213 }) };
    } };
  },
};
