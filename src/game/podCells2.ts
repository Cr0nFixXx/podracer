// Shared machinery of the remade engine cells (plan step 3Q): spinner, vents and the cores of a reactor, a field engine, a hoist and an induction stack.
// Used by the older looks in podClassics.ts. The racers themselves moved there with blocks A to E. Workshop: podCellShop.ts.
import { ALLOY, mixN, pipeOn, type Field } from './forge';
import { M4, cyl, lathe, prof, radial, rbox, torus } from './podKit';
import { Bau, HALF, PI, SIDES, TAU, V } from './podCellShop';

const { cos, sin } = Math;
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
