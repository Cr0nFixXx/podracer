// Workshop for the remade engine cells (plan step 3Q): `Bau` puts forged pieces on one engine; machinery and cores the racers pick from.
// The racers themselves: podCells.ts and podCells2.ts. Material-free, runs in the node audit.
import * as THREE from 'three';
import { ALLOY, border, forgeLevel, mixN, panelOf, pipeOn, pipePath, ringOn, studs, underOf, vane, wing, type Cell, type Feat, type Field, type Klappe } from './forge';
import { M4, cyl, lathe, prof, radial, rbox, sphere, torus, type MatKey, type PartBuilder } from './podKit';
import type { EngineGeo, EngineSpec, HardPoints } from './podParts';

const { sin, cos, abs, max, min, round } = Math;
export const PI = Math.PI, TAU = 2 * PI, HALF = PI / 2, D = PI / 180, GAP = 0.005;
export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export const SIDES = [-1, 1];

export interface CellPlan {
  skin: Cell; flaps: Klappe[];
  /** painted lengths for the markings (podMarks.ts), where they are not simply the skin in front of the flaps and behind them; null = none. `skin` = another body that carries them */ paint?: { skin?: Cell; front?: [number, number] | null; rear?: [number, number] | null };
  /** radius of the core under the flaps: the rams stand on it */ core: number;
  build: (b: Bau) => Omit<EngineGeo, 'parts' | 'breakParts' | 'flaps' | 'R' | 'L' | 'petals' | 'flameOuter' | 'flameCore' | 'flameZ' | 'exhaustZ'> & { throat: number; /** jet of an engine without a round nozzle */ jet?: Pick<EngineGeo, 'petals' | 'flameOuter' | 'flameCore' | 'flameZ' | 'exhaustZ'> };
  /** what stays shut in the flap zone of engine `slot` on the side `out` of the pod (only where that differs from engine to engine) */ zone?: (b: Bau, slot: number, out: -1 | 1) => void;
}

/** Workshop: puts forged pieces on one engine. `q`: 0 Gegner · 1 „Niedrig“ · 2 „Hoch“ · 3 Ultra · 4 Extrem. */
export class Bau {
  readonly q: number; readonly n: number; readonly lv = forgeLevel();
  /** racer this engine belongs to: picks the cover of the turbine (`SHROUDS`) */ id = '';
  constructor(readonly pb: PartBuilder, readonly C: Cell, readonly L: number, readonly seg: number, readonly off: THREE.Matrix4 | undefined = undefined) { this.q = seg < 20 ? 0 : seg < 24 ? 1 : seg < 40 ? 2 : seg < 56 ? 3 : 4; const slim = C.r(0, 0) < 0.82; this.n = this.q >= 4 ? (slim ? 84 : 112) : this.q === 3 ? (slim ? 46 : 60) : seg; } // (a slim engine needs fewer steps round it for the same facets)
  put(k: MatKey, g: THREE.BufferGeometry, m?: THREE.Matrix4, alloy = 0, liv?: [number, number, number]) { const was = this.pb.alloy; this.pb.alloy = k === 'hull' ? ALLOY.polished : alloy; // (on paint: smooth, see `enamel`)
    this.pb.add(k, g, this.off ? this.off.clone().multiply(m ?? new THREE.Matrix4()) : m, liv); this.pb.alloy = was; }
  /** x round the engine, y outwards, z forward */
  at(phi: number, r: number, z: number, x = 0, y = 0, dz = 0) { return M4.trs(sin(phi) * r, cos(phi) * r, z, 0, 0, -phi).multiply(M4.t(x, y, dz)); }
  /** what stands proud of the skin, for the markings (podMarks.ts): angle, half width, rear and front end */
  readonly busy: [number, number, number, number][] = [];
  /** workshop of a second body inside this one, when that one carries the markings (`CellPlan.paint.skin`) */ guest?: Bau;
  /** raised fields of the panels: the same four and the height, a marking follows them */
  readonly relief: [number, number, number, number, number][] = [];
  block(at: number, half: number, z0: number, z1: number) { this.busy.push([at, half + 0.02, min(z0, z1) - 0.03, max(z0, z1) + 0.03]); }
  panel(f: Field, o: { mode?: number; th?: number; feat?: Feat[]; screws?: number; lift?: number; rad?: number; /** it stands free: give it a ribbed inside */ under?: Klappe['inside'] } = {}) {
    const e = (v: Field['z0']) => (typeof v === 'number' ? v : v(f.at)), z0 = e(f.z0), z1 = e(f.z1); if ((o.lift ?? 0) > 0.01 || this.pb.breaking) this.block(f.at, f.half, z0, z1); // (what can tear off carries no letters)
    for (const q of o.feat ?? []) { const at = f.at + f.half * (q.x0 + q.x1 - 1), half = f.half * abs(q.x1 - q.x0), a = mixN(z0, z1, q.y0), b = mixN(z0, z1, q.y1); if (q.k === 'raise') this.relief.push([at, half, a, b, q.d]); else if (q.k !== 'groove') this.block(at, half, a, b); }
    this.put('hull', panelOf(this.C, f, this.seg, { L: this.L, ...o })); if (o.under) this.put('hull', underOf(this.C, f, o.under, o.lift ?? 0, o.th ?? 0.026, this.L)); if (this.q >= 3 && o.screws !== 0) this.put('steel', studs(border(this.C, f, (o.screws ?? 0.14) * 1.25, 0.036, (o.lift ?? 0) - 0.001), 0.0085, this.q === 4 ? 8 : 6));
  }
  ring(k: MatKey, p: [number, number][], alloy = 0, on: Cell | number = this.C) { this.put(k, ringOn(on, p, this.n), undefined, alloy); }
  round(k: MatKey, p: [number, number, (0 | 1)?][], alloy = 0, n = this.n) { this.put(k, lathe(prof(p), n, 0), undefined, alloy); }
  bolts(r: number, n: number, size: number, z: number, out = false, k: MatKey = 'steel') { if (this.q < 3) return; const c = this.q === 4 ? n : round(n * 0.7); this.put(k, studs(Array.from({ length: c }, (_, i) => { const m = this.at((i + 0.5) / c * TAU, r, z); return out ? m : m.multiply(M4.trs(0, 0, 0, HALF)); }), size * 1.25, 6)); }
  /** service hatch: a thin lid with turn locks, `l` along the engine */
  hatch(at: number, z: number, w: number, l: number, mode = 1) {
    this.block(at, w / 2 / this.C.r(at, z), z - l / 2, z + l / 2);
    if (this.q < 2) return; const half = w / 2 / this.C.r(at, z), f: Field = { at, half, z0: z - l / 2, z1: z + l / 2 }; this.put('hull', panelOf(this.C, f, this.seg, { L: this.L, mode, th: 0.012, lift: 0.007, bev: 0.003, rad: 0.05 })); if (this.q < 3) return;
    for (const u of SIDES) for (const v of SIDES) { const m = this.C.frame(at + u * half * 0.72, z + v * l * 0.36, 0.007); this.put('dark', cyl(0.017, 0.018, 0.005, 9), m); this.put('steel', rbox(0.022, 0.004, 0.005, 0.001), m.clone().multiply(M4.trs(0, 0.004, 0, 0, u * v * 0.6))); }
  }
  /** grab handle along the engine */
  grip(at: number, z: number, l = 0.24) { this.block(at, 0.03, z - l / 2, z + l / 2); if (this.q < 3) return; const p = (dz: number, y: number) => V(0, y, dz).applyMatrix4(this.C.frame(at, z)); this.put('steel', pipeOn([p(-l / 2, 0), p(-l / 2, 0.035), p(-l * 0.36, 0.052), p(l * 0.36, 0.052), p(l / 2, 0.035), p(l / 2, 0)], 0.009, 7)); }
  /** air data probe and a position lamp */
  probe(at: number, z: number, l = 0.34) { this.block(at, 0.03, z - 0.16, z + 0.2); if (this.q < 2) return; const m = this.C.frame(at, z); this.put('dark', cyl(0.012, 0.024, 0.1, 8), m.clone().multiply(M4.t(0, 0.05, 0))); this.put('chrome', cyl(0.007, 0.011, l, 7).rotateX(HALF), m.clone().multiply(M4.t(0, 0.1, l * 0.42)), ALLOY.polished); this.put('glow', sphere(0.016, 7, 5), this.C.frame(at + 0.2, z, 0.01)); }
  pipe(k: MatKey, pts: [number, number, number][], rad: number, o: { clips?: number; ends?: boolean; bend?: number; alloy?: number; ribs?: number } = {}) {
    for (let i = 1; i < pts.length; i++) { const [a0, r0, z0] = pts[i - 1], [a1, r1, z1] = pts[i]; if (max(r0, r1) > this.C.r(a0, (z0 + z1) / 2) - 0.04) this.block((a0 + a1) / 2, abs(a1 - a0) / 2 + rad / r0, z0, z1); }
    if (!this.q) return; const path = pipePath(pts, o.bend ?? rad * 4.5); this.put(k, pipeOn(path, rad, this.q >= 4 ? 12 : this.q === 3 ? 8 : 5, o.ribs && this.q >= 3 ? { ribs: o.ribs } : {}), undefined, o.alloy); if (this.q < 3) return;
    const ends = [[0, 1], [path.length - 1, path.length - 2]]; if (o.ends !== false) for (const [i, j] of ends) this.put('copper', cyl(rad * 1.7, rad * 1.7, rad * 2.4, 6).rotateX(HALF), along(path[i], path[j].clone().sub(path[i]), rad), ALLOY.brass);
    let acc = 0; const gap = o.clips ?? 0.42; if (gap) for (let i = 1; i < path.length - 1; i++) { acc += path[i].distanceTo(path[i - 1]); if (acc > gap) { acc = 0; this.put('chrome', torus(rad * 1.12, rad * 0.34, 4, 9), along(path[i], path[i + 1].clone().sub(path[i - 1]))); } }
  }
  /** wires side by side, tied together */
  loom(pts: [number, number, number][], n: number, rad: number, keys: MatKey[] = ['rubber']) {
    if (this.q < 3) return; for (let i = 0; i < n; i++) { const t = i / n * TAU, w = rad * (n > 4 ? 1.7 : 1.15); this.put(keys[i % keys.length], pipeOn(pipePath(pts.map(([a, r, z], j) => [a + cos(t + j * 0.8) * w / r, r + sin(t + j * 0.8) * w, z]), 0.07), rad, 5)); }
    for (let j = 1; j < pts.length; j++) for (const s of [0.3, 0.7]) { const [a0, r0, z0] = pts[j - 1], [a1, r1, z1] = pts[j], a = mixN(a0, a1, s), r = mixN(r0, r1, s); if (abs(a1 - a0) < 0.3) this.put('dark', cyl(rad * 3.3, rad * 3.3, 0.016, 8).rotateX(HALF), this.at(a, r, mixN(z0, z1, s))); }
  }
  /** turned part along z, standing at a place of the engine */
  turn(k: MatKey, m: THREE.Matrix4, p: [number, number, (0 | 1)?][], n = 14, alloy = 0) { this.put(k, lathe(prof(p), this.q >= 4 ? n + 6 : this.q === 3 ? n : max(6, round(n * 0.6)), 0), m, alloy); }
}
/** A part built along z set on `p`, looking along `d`. */
export const along = (p: THREE.Vector3, d: THREE.Vector3, dz = 0) => new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), d.clone().normalize()), V(1, 1, 1)).multiply(M4.t(0, 0, dz));

// ================================================================== shared machinery (each racer picks and sizes its own)
/** Tow lug of the control cable: two cheeks, a pin, a brass clevis that looks back. */
export function towLug(b: Bau, y: number, z: number, s = 1) {
  b.block(0, 0.19 * s / y, z - 0.33 * s, z + 0.33 * s);
  b.put('dark', rbox(0.34 * s, 0.07, 0.62 * s, 0.02), M4.t(0, y + 0.02, z)); const py = y + 0.176;
  for (const d of SIDES) b.put('steel', rbox(0.045 * s, 0.24 * s, 0.3 * s, 0.02), M4.t(d * 0.098 * s, y + 0.13 * s, z + 0.02)); b.put('chrome', cyl(0.04 * s, 0.04 * s, 0.31 * s, 10).rotateZ(HALF), M4.t(0, py, z + 0.03));
  b.turn('copper', M4.t(0, py, z).multiply(M4.trs(0, 0, 0, PI)), [[0, -0.05], [0.066, -0.05], [0.072, 0.07], [0.056, 0.08, 1], [0.056, 0.2, 1], [0.04, 0.26], [0, 0.262]], 14, ALLOY.brass);
  if (b.q >= 3) for (const x of SIDES) for (const q of SIDES) b.put('chrome', cyl(0.018, 0.02, 0.02, 6), M4.t(x * 0.135 * s, y + 0.062, z + q * 0.24 * s));
  return { pylon: V(0, py, z - 0.262), top: py + 0.1 };
}
/** Electrode of the energy binder: insulator stack, windings, three claws round the glowing head. Points sideways, tip at `x`. */
export function electrode(b: Bau, x: number, y: number, z: number, s: number, discs = 5) {
  for (const d of SIDES) b.block(d * Math.atan2(x, y), 0.16 * s / x, z - 0.15 * s, z + 0.15 * s);
  for (const d of SIDES) {
    const l = 0.44 * s, m = M4.t(d * (x - l), y, z).multiply(M4.trs(0, 0, 0, 0, d * HALF)), u = l / 0.44;
    b.put('dark', rbox(0.26 * s, 0.24 * s, 0.07, 0.014), m.clone().multiply(M4.t(0, 0, 0.02))); const p: [number, number, (0 | 1)?][] = [[0.07 * u, 0.05]];
    for (let i = 0; i < discs; i++) { const t = 0.06 * u + i * 0.034 * u; p.push([0.1 * u, t], [0.1 * u, t + 0.012 * u], [0.066 * u, t + 0.02 * u]); } b.turn('chrome', m, [...p, [0.05 * u, 0.06 * u + discs * 0.034 * u], [0, 0.065 * u + discs * 0.034 * u]], 18, ALLOY.polished);
    const e = 0.07 * u + discs * 0.034 * u; if (b.q >= 2) for (let i = 0; i < 4; i++) b.put('copper', torus(0.074 * u, 0.0095 * u, 5, 16), m.clone().multiply(M4.t(0, 0, e + i * 0.019 * u)));
    b.put('glow', sphere(0.05 * u, b.q >= 3 ? 12 : 7, b.q >= 3 ? 8 : 5), m.clone().multiply(M4.t(0, 0, e + 0.12 * u)));
    if (b.q >= 2) for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.5, q = (r: number, h: number) => V(cos(a) * r * u, sin(a) * r * u, e + h * u); b.put('steel', pipeOn([q(0.05, 0.03), q(0.088, 0.075), q(0.09, 0.13), q(0.04, 0.19)], 0.012 * u, 6), m, ALLOY.polished); }
    if (b.q >= 3) for (const i of SIDES) for (const j of SIDES) b.put('chrome', cyl(0.014, 0.015, 0.016, 6).rotateX(HALF), m.clone().multiply(M4.t(i * 0.1 * s, j * 0.09 * s, 0.06)));
  }
}
/** Hover keel: a faired rail with a steel runner and lifting coils under it. */
export function keel(b: Bau, y: number, z0: number, z1: number, w: number, h: number, coils: number[]) {
  const len = z1 - z0, body = wing([[0, 0, len, h * 2], [0.001, 0, len, h * 2]], 1, 6); body.dispose();
  const rows: [number, number, (0 | 1)?][] = [[0.004, z0], [w * 0.55, z0 + len * 0.05], [w, z0 + len * 0.16], [w, z1 - len * 0.2], [w * 0.6, z1 - len * 0.06], [0.004, z1]];
  b.put('dark', lathe(prof(rows), b.q >= 3 ? 20 : 8, 0), M4.t(0, y, 0).multiply(M4.trs(0, 0, 0, 0, 0, 0, 1, h / w, 1))); b.put('steel', rbox(0.022, h * 0.9, len * 0.8, 0.006), M4.t(0, y - h * 0.86, (z0 + z1) / 2));
  for (const z of coils) {
    const top = -b.C.r(PI, z), l = top - y; b.put('dark', rbox(w * 0.7, l + 0.04, 0.24, 0.02), M4.t(0, y + l / 2, z)); const m = M4.t(0, y - h * 0.35, z).multiply(M4.trs(0, 0, 0, HALF));
    b.turn('dark', m, [[0, 0], [w * 1.35, 0], [w * 1.35, h * 0.5], [w * 1.1, h * 0.75, 1], [w * 1.0, h * 0.4, 1], [0, h * 0.4]], 20); b.put('glow', torus(w * 1.02, 0.012, 5, b.q >= 3 ? 26 : 12), m.clone().multiply(M4.t(0, 0, h * 0.68)));
    if (b.q >= 3) for (let i = 0; i < 3; i++) b.put('copper', torus(w * (0.4 + i * 0.2), w * 0.075, 5, 20), m.clone().multiply(M4.t(0, 0, h * 0.44)));
  }
}
/** What covers the turbine between its flanges. Until 2026-12-28 it was bare metal in temper colours on every racer, and the rear third of fifteen of them
 *  looked the same. fins: cooling fins along the flow · coil: a cooling pipe wound round it · discs: stacked plates · tiles: staggered blocks · jacket: painted
 *  sheets that carry the body on to the nozzle · wrap: heat tape with clamps · tubes: pipes side by side. */
export type Shroud = 'fins' | 'coil' | 'discs' | 'tiles' | 'jacket' | 'wrap' | 'tubes';
/** Racer → cover, material, alloy, livery field. The Cinder keeps its bare casing. */
export const SHROUDS: Record<string, [Shroud, MatKey, number?, [number, number, number]?]> = {
  aurora: ['jacket', 'hull'], brute: ['tiles', 'dark'], gasvaro: ['tubes', 'copper'], bomquad: ['discs', 'copper', ALLOY.brass], mavik: ['jacket', 'hull'], rattis: ['discs', 'dark'], aldo: ['fins', 'copper'],
  teemo: ['tiles', 'copper'], elana: ['tubes', 'chrome'], odo: ['wrap', 'dark'], cyclone: ['discs', 'steel', ALLOY.iron], halo: ['coil', 'hull'], volt: ['discs', 'hull'], kestrel: ['wrap', 'dark'], vanta: ['fins', 'dark'],
  vesper: ['jacket', 'hull'], codex: ['fins', 'hull', 0, [0, 0, 3]], bastion: ['tubes', 'dark'], gpt01: ['tubes', 'hull'], silex: ['tiles', 'hull', 0, [0, 0, 3]], nautil: ['wrap', 'copper', ALLOY.brass], vortex: ['coil', 'dark'], khepra: ['tiles', 'copper', ALLOY.brass], helix: ['coil', 'copper'],
};
function shroud(b: Bau, [look, key, alloy = 0, liv]: [Shroud, MatKey, number?, [number, number, number]?], z0: number, z1: number, r: (z: number) => number, flanges: number[]) {
  const bays: [number, number][] = []; for (let i = 0; i < flanges.length - 1; i++) { const a = mixN(z0, z1, flanges[i]) + 0.045, c = mixN(z0, z1, flanges[i + 1]) - 0.045; if (c - a > 0.12) bays.push([a, c]); }
  if (look === 'jacket') { // three sheets, flush with the skin in front of them; the push rods stay in view behind it
    const [, end] = bays[bays.length - 1], from = bays.length > 1 ? bays[1][0] : bays[0][0];
    if (b.id === 'aurora' && b.q < 4) { // (its engines leave no room for forged sheets below „Extrem“ once tuning parts are on: the same three sheets, turned)
      const n = b.q === 3 ? 6 : 3, skin = (t: number, d = 0) => { const z = mixN(from, end, t); return [b.C.r(0, z) - d, z] as const; }, p: [number, number, (0 | 1)?][] = [[...skin(0, 0.03), 1]]; for (let i = 0; i <= n; i++) p.push([...skin(i / n), i === 0 || i === n ? 1 : 0]); p.push([...skin(1, 0.03), 1]);
      for (let i = 0; i < 3; i++) b.put('hull', lathe(prof(p), max(5, round(b.n / 3)), 0, i / 3 * TAU + 0.012, TAU / 3 - 0.024)); return;
    }
    for (let i = 0; i < 3; i++) b.panel({ at: i / 3 * TAU + PI / 3, half: PI / 3 - 0.012, z0: from, z1: end }, { mode: 1, th: 0.02, screws: 0.2, feat: b.q >= 3 ? [{ k: 'groove', x0: 0.05, x1: 0.95, y0: 0.08, y1: 0.92, d: 0.004, w: 0.008 }, { k: 'louver', x0: 0.38, x1: 0.62, y0: 0.2, y1: 0.42, d: 0.014, n: 5 }] : [] }); return;
  }
  for (const [za, zc] of bays) {
    const len = zc - za, zm = (za + zc) / 2, ra = r(za), rc = r(zc), rm = (ra + rc) / 2, lie = (h: number, x = 0) => M4.trs(x, rm + h, zm).multiply(M4.trs(0, 0, 0, -Math.atan2(rc - ra, len)));
    if (b.q < 2) { if (key !== 'steel') b.put(key, lathe(prof([[ra + 0.034, za, 1], [rc + 0.034, zc, 1]]), b.n, 0), undefined, alloy, liv); continue; } // (from afar and on „Niedrig“ its colour is enough)
    if (look === 'fins') { const c = b.q >= 4 ? 54 : b.q === 3 ? 42 : 22; b.put(key, radial(() => rbox(0.016, 0.085, len, 0.003).applyMatrix4(lie(0.04)), c), undefined, alloy, liv); }
    else if (look === 'tubes') { const c = b.q >= 4 ? 56 : b.q === 3 ? 44 : 26, w = PI * rm / c * 0.96; b.put(key, radial(() => cyl(w, w, len, b.q >= 4 ? 10 : b.q === 3 ? 7 : 5, true).rotateX(HALF).applyMatrix4(lie(w * 0.7)), c), undefined, alloy, liv); if (b.q >= 3 && b.id !== 'gasvaro') for (const s of [0.24, 0.76]) b.put('dark', torus(mixN(ra, rc, s) + w * 1.7, 0.011, 5, b.n), M4.t(0, 0, mixN(za, zc, s))); }
    else if (look === 'coil') { const w = b.q >= 3 ? 0.028 : 0.045, turns = max(2, round(len / (w * 2.35))), N = turns * (b.q >= 4 ? 22 : b.q === 3 ? 16 : 10), path = Array.from({ length: N + 1 }, (_, i) => { const t = i / N, a = t * turns * TAU, q = mixN(ra, rc, t) + w * 0.85; return V(sin(a) * q, cos(a) * q, mixN(za + w, zc - w, t)); }); b.put(key, pipeOn(path, w, b.q >= 4 ? 8 : b.q === 3 ? 6 : 4), undefined, alloy, liv); }
    else if (look === 'discs') { const c = max(2, round(len / (b.q >= 3 ? 0.082 : 0.15))); for (let i = 0; i < c; i++) { const t = (i + 0.5) / c, z = mixN(za, zc, t), q = mixN(ra, rc, t), h = 0.05 + 0.022 * sin(PI * t); b.put(key, lathe(prof([[q, z - 0.02, 1], [q + h, z - 0.01], [q + h + 0.006, z], [q + h, z + 0.01], [q, z + 0.02, 1]]), b.n, 0), undefined, alloy, liv); } }
    else if (look === 'wrap') { const c = max(3, round(len / 0.062)), p: [number, number, (0 | 1)?][] = []; for (let i = 0; i < c; i++) { const u = mixN(za, zc, i / c), v = mixN(za, zc, (i + 1) / c); p.push([mixN(ra, rc, i / c) + 0.016, u, 1], [mixN(ra, rc, (i + 1) / c) + 0.036, v - 0.006], [mixN(ra, rc, (i + 1) / c) + 0.03, v, 1]); } b.put(key, lathe(prof(p), b.n, 0), undefined, alloy, liv); for (const s of len > 0.5 ? [0.2, 0.55, 0.88] : [0.5]) { const z = mixN(za, zc, s), q = mixN(ra, rc, s) + 0.041; b.round('steel', [[q - 0.01, z - 0.02, 1], [q, z - 0.018], [q, z + 0.018], [q - 0.01, z + 0.02, 1]], ALLOY.polished); b.put('dark', rbox(0.06, 0.03, 0.05, 0.004), b.at(0.6 + s * 2, q + 0.01, z)); } }
    else { const slabs = b.id === 'brute', lean = (slabs || b.id === 'teemo') && b.q < 4, rows = lean ? 1 : slabs ? 2 : max(1, round(len / 0.17)), c = lean ? 14 : slabs ? 20 : max(12, round(TAU * rm / 0.2)), h = len / rows; // (Gabbro: armour slabs; both are close to their budget on Ultra)
      for (let j = 0; j < rows; j++) { const t = (j + 0.5) / rows, q = mixN(ra, rc, t); b.put(key, radial(() => rbox(TAU * q / c * 0.93, 0.034, h * 0.92, 0.004).applyMatrix4(M4.trs(0, q + 0.018, mixN(za, zc, t)).multiply(M4.trs(0, 0, 0, -Math.atan2(rc - ra, len)))), c, j % 2 ? PI / c : 0), undefined, alloy, liv); } }
  }
}
/** Turbine casing: flanges with bolts, its cover (`SHROUDS`) or bare metal with stiffeners and temper colours, push rods to the petals. */
export function casing(b: Bau, z0: number, z1: number, r: (z: number) => number, flanges: number[], rods: number, alloy: number = ALLOY.titan) {
  const p: [number, number, (0 | 1)?][] = [[r(z0), z0]]; for (const f of flanges) { const z = mixN(z0, z1, f), q = r(z); p.push([q, z - 0.034, 1], [q + 0.05, z - 0.026, 1], [q + 0.05, z + 0.026, 1], [q, z + 0.034, 1]); } p.push([r(z1), z1]); b.round('steel', p, alloy);
  for (const f of flanges) { const z = mixN(z0, z1, f); b.bolts(r(z) + 0.046, 34, 0.0145, z, true); }
  const cover = SHROUDS[b.id]; if (cover) shroud(b, cover, z0, z1, r, flanges);
  if (b.q >= 3 && !cover) for (let i = 0; i < flanges.length - 1; i++) for (const s of [0.4, 0.6]) { const z = mixN(z0, z1, mixN(flanges[i], flanges[i + 1], s)); b.put('steel', torus(r(z) + 0.004, 0.011, 4, b.q >= 4 ? b.n : 44), M4.t(0, 0, z), alloy); }
  if (b.q >= 2) for (let i = 0; i < rods; i++) { const a = (i + 0.5) / rods * TAU, zr = z0 + 0.1, R = r(z0) + 0.075; b.put('dark', rbox(0.085, 0.075, 0.13, 0.012), b.at(a, R - 0.02, zr + 0.42)); b.put('chrome', cyl(0.017, 0.017, 0.42, 7).rotateX(HALF), b.at(a, R, zr + 0.2)); b.put('steel', cyl(0.03, 0.03, 0.18, 9).rotateX(HALF), b.at(a, R, zr + 0.33)); b.put('copper', cyl(0.027, 0.027, 0.07, 8).rotateX(HALF), b.at(a, R, zr + 0.06), ALLOY.brass, [0.12, 0, 8]); } // (the brass sleeve slides with the brake pressure, `pressureTargets`)
}
/** Bare compressor face: hub, fixed vanes, back wall. */
export function inner(b: Bau, r: number, z: number, vanes: number) {
  b.round('dark', [[r + 0.02, z + 0.02], [r + 0.02, z - 0.3, 1], [0, z - 0.3]]); if (b.q >= 1) b.put('steel', radial(() => vane(0.2 * r, r, [0.16 * r, 0.2 * r], [-0.2, -0.34], 0, -0.05, 0.016, b.q >= 3 ? 5 : 2, b.q >= 3 ? 4 : 2), b.q >= 3 ? vanes : round(vanes * 0.6)), M4.t(0, 0, z - 0.14), ALLOY.titan);
}
export const fanOf = (b: Bau, n: number, r0: number, r1: number, chord: [number, number], tw: [number, number], sweep: number, camber = 0.07, thick = 0.02) => radial(() => vane(r0, r1, chord, tw, sweep, camber, thick, b.q >= 4 ? 12 : b.q === 3 ? 8 : b.q === 2 ? 4 : 2, b.q >= 4 ? 7 : b.q === 3 ? 5 : b.q === 2 ? 3 : 2), b.q ? n : max(8, round(n * 0.6)));
/** Rails between the flaps: beams with a cap, rods crossing between two of them. */
export function rails(b: Bau, places: number[], half: number, z0: number, z1: number, drop: number, brace = 5) {
  if (!b.q) return; const mid = (z0 + z1) / 2, len = z1 - z0;
  for (const a of places) {
    const f = (s: number, z: number) => { const p = a + s * half; return V(sin(p), cos(p), 0).multiplyScalar(b.C.r(p, z) - drop).setZ(z); };
    for (const s of SIDES) { const p0 = f(s, z0), p1 = f(s, z1), m = b.at(a + s * half, b.C.r(a + s * half, mid) - drop, mid); m.multiply(M4.trs(0, 0, 0, Math.atan2(p0.length() * 0 + Math.hypot(p0.x, p0.y) - Math.hypot(p1.x, p1.y), len))); b.put('steel', rbox(0.04, 0.075, len, 0.008), m); if (b.q >= 3) for (let i = 0; i < 9; i++) b.put('chrome', cyl(0.011, 0.012, 0.012, 6), m.clone().multiply(M4.t(0, 0.042, (i / 8 - 0.5) * len * 0.94))); }
    if (b.q >= 3) for (let i = 0; i < brace; i++) b.put('steel', pipeOn([f(i % 2 ? 1 : -1, mixN(z0 + 0.06, z1 - 0.06, i / brace)), f(i % 2 ? -1 : 1, mixN(z0 + 0.06, z1 - 0.06, (i + 1) / brace))], 0.011, 6));
  }
}
/** Bulkhead at an end of the flap zone. `face` +1 looks forward. */
export function bulkhead(b: Bau, z: number, rc: number, face: number, holes = 14) {
  b.ring('dark', face < 0 ? [[z, rc - b.C.r(0, z)], [z, -0.03]] : [[z, -0.03], [z, rc - b.C.r(0, z)]]); // (an outline that runs outwards looks back, one that runs inwards looks forward)
  b.ring('steel', [[z - 0.02, -0.075], [z - 0.02, -0.012], [z + 0.02, -0.012], [z + 0.02, -0.075]]); if (b.q >= 3) for (let i = 0; i < holes; i++) { const a = (i + 0.5) / holes * TAU, r = (rc + b.C.r(a, z)) / 2 - 0.02; b.put('steel', torus(0.055, 0.011, 3, 9), b.at(a, r, z + face * 0.008)); b.put('chrome', cyl(0.012, 0.012, 0.014, 6).rotateX(HALF), b.at(a + PI / holes, b.C.r(a, z) - 0.062, z + face * 0.026)); }
}

// ------------------------------------------------------------------ cores: what shows when the flaps are open
/** Ring of burner cans on a titanium casing with fuel rail, igniters and hand-laid lines (Aurora). */
export function coreBurner(b: Bau, r: number, z0: number, z1: number, n: number) {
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
/** Slab-sided machine block: pressure bottles in cradles, valve banks, thick lines (Gabbro). */
export function coreBlock(b: Bau, r: number, z0: number, z1: number) {
  const L = z1 - z0, Z = (t: number) => z0 + t * L;
  b.round('steel', [[r, z0], [r, Z(0.18)], [r * 1.09, Z(0.2), 1], [r * 1.09, Z(0.25), 1], [r * 0.96, Z(0.27)], [r * 0.96, Z(0.72)], [r * 1.09, Z(0.74), 1], [r * 1.09, Z(0.79), 1], [r * 0.93, Z(0.81)], [r * 0.93, z1]], ALLOY.iron); if (b.q < 2) return;
  b.bolts(r * 1.08, 28, 0.02, Z(0.225), true); b.bolts(r * 1.08, 28, 0.02, Z(0.765), true);
  for (let i = 0; i < 4; i++) for (const s of SIDES) {
    const a = PI / 4 + i * HALF + s * 0.24, m = b.at(a, r + 0.115, Z(0.33)), l = L * 0.34; b.turn(s > 0 ? 'copper' : 'steel', m, [[0, -0.02], [0.05, 0], [0.105, 0.07], [0.112, 0.12], [0.112, l - 0.12], [0.105, l - 0.07], [0.05, l], [0, l + 0.02]], 18, s > 0 ? ALLOY.brass : ALLOY.own);
    for (const t of [0.24, 0.76]) if (b.q >= 3) b.put('dark', torus(0.117, 0.014, 4, 14), m.clone().multiply(M4.t(0, 0, l * t))); if (b.q >= 3) { b.put('chrome', cyl(0.026, 0.026, 0.07, 8).rotateX(HALF), m.clone().multiply(M4.t(0, 0, l + 0.04))); b.pipe('copper', [[a, r + 0.115, Z(0.33) + l + 0.07], [a, r + 0.16, Z(0.33) + l + 0.15], [a - s * 0.2, r + 0.16, Z(0.88)], [a - s * 0.2, r, Z(0.93)]], 0.017, { clips: 0 }); }
  }
  if (b.q < 3) return;
  for (let i = 0; i < 4; i++) { const a = PI / 4 + i * HALF, m = b.at(a, r + 0.09, Z(0.1)); b.put('dark', rbox(0.42, 0.17, 0.3, 0.03), m); for (let k = 0; k < 4; k++) { b.put('chrome', cyl(0.03, 0.03, 0.09, 8), m.clone().multiply(M4.t((k - 1.5) * 0.095, 0.12, 0.05))); b.put('hazard', cyl(0.037, 0.037, 0.02, 8), m.clone().multiply(M4.t((k - 1.5) * 0.095, 0.16, 0.05))); } b.pipe('steel', [[a + 0.1, r + 0.18, Z(0.14)], [a + 0.12, r + 0.27, Z(0.3)], [a + 0.12, r + 0.27, Z(0.7)], [a + 0.06, r + 0.05, Z(0.86)]], 0.032, { alloy: ALLOY.titan }); b.pipe('rubber', [[a - 0.1, r + 0.18, Z(0.14)], [a - 0.1, r + 0.26, Z(0.3)], [a - 0.04, r + 0.26, Z(0.74)], [a - 0.1, r + 0.05, Z(0.9)]], 0.028, { ribs: 26 }); }
}
/** Bare drum with a double manifold: light, few pieces (Sextant has six of them). */
export function coreDrum(b: Bau, r: number, z0: number, z1: number) {
  const L = z1 - z0, Z = (t: number) => z0 + t * L; b.round('steel', [[r, z0], [r * 1.04, Z(0.2)], [r * 1.12, Z(0.22), 1], [r * 1.12, Z(0.26), 1], [r, Z(0.28)], [r * 0.94, Z(0.7)], [r * 1.05, Z(0.72), 1], [r * 1.05, Z(0.76), 1], [r * 0.9, z1]], ALLOY.brass); if (b.q < 3) return;
  b.bolts(r * 1.11, 18, 0.012, Z(0.24), true); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.3; b.put('copper', cyl(0.034, 0.034, L * 0.38, 9).rotateX(HALF), b.at(a, r * 1.04, Z(0.49)), i % 2 ? ALLOY.burnt : 0); b.put('dark', rbox(0.1, 0.05, 0.12, 0.01), b.at(a + 0.26, r, Z(0.6))); }
  for (const a of [0.1, 2.2, 4.3]) b.pipe('chrome', [[a, r * 0.95, Z(0.94)], [a, r * 1.2, Z(0.88)], [a + 0.12, r * 1.2, Z(0.35)], [a + 0.12, r, Z(0.06)]], 0.014, { clips: 0.5 });
}
/** Field coils on a slim shaft (Quartett). */
export function coreCoils(b: Bau, r: number, z0: number, z1: number, n: number) {
  const L = z1 - z0; b.round('dark', [[r * 0.72, z0], [r * 0.72, z1]]); if (b.q < 2) return;
  for (let i = 0; i < n; i++) { const z = z0 + (i + 0.5) / n * L, w = L / n * 0.36; b.round('steel', [[r * 0.72, z - w - 0.02], [r, z - w - 0.018, 1], [r, z - w, 1], [r * 0.86, z - w, 1], [r * 0.86, z + w, 1], [r, z + w, 1], [r, z + w + 0.018, 1], [r * 0.72, z + w + 0.02]], ALLOY.anodised, b.q >= 3 ? 32 : 14); const t = b.q >= 4 ? 4 : b.q === 3 ? 2 : 1; for (let k = 0; k < t; k++) b.put('copper', torus(r * 0.9, w / t * 1.0, 4, b.q >= 4 ? 34 : b.q === 3 ? 24 : 14), M4.t(0, 0, z + (k - (t - 1) / 2) * w * 2 / t)); }
  if (b.q >= 3) for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 1.0; b.put('steel', rbox(0.035, 0.03, L * 0.96, 0.006), b.at(a, r + 0.012, (z0 + z1) / 2)); b.pipe('rubber', [[a + 0.5, r + 0.02, z0 + 0.05], [a + 0.5, r + 0.05, z0 + L * 0.5], [a + 0.5, r + 0.02, z1 - 0.05]], 0.012, { clips: 0.3 }); }
}
/** Welded pressure vessel of titanium with gauges and one bright loop (Stiletto). */
export function coreVessel(b: Bau, r: number, z0: number, z1: number) {
  const L = z1 - z0, Z = (t: number) => z0 + t * L; b.round('steel', [[r * 0.6, z0], [r * 0.92, Z(0.06)], [r, Z(0.14)], [r, Z(0.86)], [r * 0.92, Z(0.94)], [r * 0.6, z1]], ALLOY.titan); if (b.q < 2) return;
  for (const t of [0.16, 0.38, 0.62, 0.84]) b.put('steel', torus(r, 0.009, 5, b.n), M4.t(0, 0, Z(t)), ALLOY.burnt); if (b.q < 3) return;
  for (let i = 0; i < 4; i++) { const a = PI / 4 + i * HALF; b.put('chrome', cyl(0.045, 0.045, 0.026, 14), b.at(a, r + 0.012, Z(0.72))); b.put('glow', cyl(0.034, 0.034, 0.004, 12), b.at(a, r + 0.027, Z(0.72))); b.pipe('copper', [[a + 0.35, r, Z(0.9)], [a + 0.35, r + 0.05, Z(0.86)], [a + 0.35, r + 0.05, Z(0.3)], [a - 0.3, r + 0.05, Z(0.22)], [a - 0.3, r, Z(0.12)]], 0.012, { clips: 0.36 }); b.pipe('chrome', [[a - 0.12, r, Z(0.66)], [a - 0.12, r + 0.04, Z(0.6)], [a - 0.12, r + 0.04, Z(0.2)]], 0.008, { clips: 0.5 }); }
}
/** Grown together from cells and veins (Tyr). */
export function coreHive(b: Bau, r: number, z0: number, z1: number) {
  const L = z1 - z0, Z = (t: number) => z0 + t * L, R = (t: number) => r * (0.7 + 0.32 * sin(PI * Math.pow(t, 0.8))); b.round('dark', Array.from({ length: 9 }, (_, i): [number, number] => [R(i / 8), Z(i / 8)])); if (b.q < 2) return;
  const n = b.q >= 3 ? 11 : 7, m = b.q >= 3 ? 9 : 5; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const t = (j + 0.5) / m, a = (i + (j % 2) / 2) / n * TAU, q = R(t), s = min(L / m, TAU * q / n) * 0.52; b.put((i * 7 + j * 3) % 11 === 0 ? 'glow' : 'copper', cyl(s * 0.72, s * 0.98, 0.05, 6), b.at(a, q + 0.012, Z(t)), (i + j) % 3 ? ALLOY.burnt : ALLOY.brass); }
  if (b.q >= 3) for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + 0.2; b.pipe('rubber', [[a, R(0) + 0.02, Z(0.02)], [a + 0.3, R(0.3) + 0.055, Z(0.3)], [a - 0.05, R(0.65) + 0.055, Z(0.66)], [a + 0.2, R(1) + 0.02, Z(0.98)]], 0.021, { clips: 0, ends: false, bend: 0.3 }); }
}
/** Stacked radiator: fins on glowing tubes (Boreas). */
export function coreRadiator(b: Bau, r: number, z0: number, z1: number, blocks: number) {
  const L = z1 - z0; b.round('dark', [[r * 0.86, z0], [r * 0.86, z1]]); if (b.q < 1) return;
  for (let i = 0; i < blocks; i++) { const z = z0 + (i + 0.5) / blocks * L, w = L / blocks, f = b.q >= 4 ? 12 : b.q === 3 ? 9 : 4; b.put('glow', torus(r * 0.9, 0.03, 5, b.q >= 3 ? 40 : 16), M4.t(0, 0, z)); for (let k = 0; k < f; k++) { if (b.q === 3 && k % 3 === 1) continue; const zz = z + ((k + 0.5) / f - 0.5) * w * 0.8; b.round(k % 3 ? 'steel' : 'copper', [[r * 0.86, zz - 0.006], [r, zz - 0.005, 1], [r, zz + 0.005, 1], [r * 0.86, zz + 0.006]], ALLOY.burnt, b.q >= 4 ? 44 : b.q === 3 ? 34 : 18); } b.round('steel', [[r * 0.86, z - w / 2 - 0.03], [r * 1.04, z - w / 2 - 0.022, 1], [r * 1.04, z - w / 2 + 0.022, 1], [r * 0.86, z - w / 2 + 0.03]], ALLOY.titan, b.q >= 3 ? 44 : 18); }
  if (b.q >= 3) for (let i = 0; i < 8; i++) b.put('copper', cyl(0.024, 0.024, L, 9).rotateX(HALF), b.at(i / 8 * TAU + 0.2, r + 0.022, (z0 + z1) / 2));
}

/** Planetary gearbox in the open: toothed ring, six planets, bright shafts in their bearings (Cinder). */
export function coreGear(b: Bau, r: number, z0: number, z1: number) {
  const L = z1 - z0, Z = (t: number) => z0 + t * L; b.round('steel', [[r * 0.92, z0], [r * 0.92, Z(0.3)], [r, Z(0.32), 1], [r, Z(0.36), 1], [r * 0.7, Z(0.38), 1], [r * 0.7, Z(0.62), 1], [r, Z(0.64), 1], [r, Z(0.68), 1], [r * 0.9, Z(0.7)], [r * 0.84, z1]], ALLOY.iron); if (b.q < 2) return;
  const teeth = (n: number, rad: number, w: number, l: number) => radial(() => rbox(w, w * 1.1, l, 0.003).translate(0, rad, 0), n), nt = b.q >= 4 ? 72 : b.q === 3 ? 48 : 24;
  b.put('steel', teeth(nt, r * 1.0, r * 0.075, L * 0.05), M4.t(0, 0, Z(0.34))); b.put('copper', teeth(nt, r * 1.0, r * 0.075, L * 0.05), M4.t(0, 0, Z(0.66)), ALLOY.brass); b.bolts(r * 0.93, 30, 0.015, Z(0.29), true); b.bolts(r * 0.91, 30, 0.015, Z(0.72), true);
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * TAU + 0.26, m = b.at(a, r * 0.86, Z(0.5)); b.put('chrome', cyl(0.035, 0.035, L * 0.34, 10).rotateX(HALF), m); for (const e of SIDES) { b.put('copper', cyl(r * 0.17, r * 0.17, L * 0.05, b.q >= 3 ? 18 : 9).rotateX(HALF), m.clone().multiply(M4.t(0, 0, e * L * 0.075)), ALLOY.brass); if (b.q >= 3) b.put('copper', teeth(16, r * 0.18, r * 0.05, L * 0.045), m.clone().multiply(M4.t(0, 0, e * L * 0.075)), ALLOY.brass); }
    b.put('dark', rbox(0.15, 0.13, 0.1, 0.02), b.at(a, r * 0.98, Z(0.2))); b.put('dark', rbox(0.15, 0.13, 0.1, 0.02), b.at(a, r * 0.97, Z(0.82))); b.put('chrome', cyl(0.026, 0.026, L * 0.56, 9).rotateX(HALF), b.at(a, r * 1.02, Z(0.51)));
  }
  for (const [a, k] of [[0.8, 'copper'], [2.4, 'copper'], [-0.8, 'copper'], [-2.4, 'copper']] as [number, MatKey][]) b.pipe(k, [[a, r * 0.86, Z(0.93)], [a, r * 1.13, Z(0.88)], [a + 0.12, r * 1.16, Z(0.5)], [a + 0.12, r * 1.13, Z(0.14)], [a + 0.12, r * 0.92, Z(0.05)]], 0.022);
  b.loom([[1.5, r * 1.1, Z(0.95)], [1.55, r * 1.17, Z(0.5)], [1.5, r * 1.06, Z(0.04)]], 6, 0.009, ['rubber', 'rubber', 'copper']); b.loom([[-1.5, r * 1.1, Z(0.95)], [-1.55, r * 1.17, Z(0.5)], [-1.5, r * 1.06, Z(0.04)]], 5, 0.009, ['rubber', 'copper']);
}
/** Boiler: a bundle of tubes between two riveted plates, valves on top, fire behind it (Ironclad). */
export function coreTubes(b: Bau, r: number, z0: number, z1: number, n: number) {
  const L = z1 - z0, Z = (t: number) => z0 + t * L; b.round('glow', [[r * 0.82, Z(0.06)], [r * 0.82, Z(0.94)]]); b.round('steel', [[r * 0.8, z0], [r * 1.08, z0 + 0.01, 1], [r * 1.08, z0 + 0.07, 1], [r * 0.8, z0 + 0.08]], ALLOY.iron); b.round('steel', [[r * 0.8, z1 - 0.08], [r * 1.08, z1 - 0.07, 1], [r * 1.08, z1 - 0.01, 1], [r * 0.8, z1]], ALLOY.iron);
  const c = b.q >= 2 ? n : round(n / 2); for (let i = 0; i < c; i++) { const a = i / c * TAU; b.put(i % 4 === 1 ? 'copper' : 'steel', cyl(r * 0.095, r * 0.095, L * 0.94, b.q >= 3 ? 10 : 6).rotateX(HALF), b.at(a, r * 0.94, Z(0.5)), i % 4 === 1 ? 0 : ALLOY.burnt); } if (b.q < 2) return;
  for (const t of [0.33, 0.66]) b.round('dark', [[r * 0.98, Z(t) - 0.035], [r * 1.06, Z(t) - 0.03, 1], [r * 1.06, Z(t) + 0.03, 1], [r * 0.98, Z(t) + 0.035]]); if (b.q < 3) return; b.bolts(r * 1.075, 32, 0.02, z0 + 0.04, true); b.bolts(r * 1.075, 32, 0.02, z1 - 0.04, true); b.bolts(r * 1.055, 28, 0.015, Z(0.33), true); b.bolts(r * 1.055, 28, 0.015, Z(0.66), true);
  for (const a of [0.1, 1.2, 2.2]) { const m = b.at(a, r * 1.05, Z(0.5)); b.put('copper', cyl(0.05, 0.07, 0.12, 10), m.clone().multiply(M4.t(0, 0.06, 0)), ALLOY.brass); b.put('hazard', torus(0.075, 0.014, 5, 16), m.clone().multiply(M4.trs(0, 0.15, 0, HALF))); b.pipe('copper', [[a, r * 1.08, Z(0.55)], [a, r * 1.2, Z(0.6)], [a + 0.1, r * 1.2, Z(0.86)], [a + 0.1, r, Z(0.95)]], 0.026, { clips: 0 }); }
}
/** Buffer: fat coil springs between two crossheads on rubber pads (Widder W-3). */
export function coreSpring(b: Bau, r: number, z0: number, z1: number, n: number) {
  const L = z1 - z0; b.round('dark', [[r * 0.72, z0], [r * 0.72, z1]]); for (const [z, d] of [[z0 + 0.08, 1], [z1 - 0.08, -1]]) { b.round('steel', [[r * 0.72, z - 0.06], [r * 1.12, z - 0.055, 1], [r * 1.12, z + 0.055, 1], [r * 0.72, z + 0.06]], ALLOY.iron); b.bolts(r * 1.115, 26, 0.02, z, true); if (b.q >= 2) for (let i = 0; i < n; i++) b.put('rubber', cyl(0.115, 0.125, 0.07, 12).rotateX(HALF), b.at((i + 0.5) / n * TAU, r * 0.93, z + d * 0.09)); }
  if (b.q < 2) return; const l = L - 0.38;
  for (let i = 0; i < n; i++) { const m = b.at((i + 0.5) / n * TAU, r * 0.93, (z0 + z1) / 2); b.put('chrome', cyl(0.045, 0.045, l + 0.1, 10).rotateX(HALF), m); const turns = 7, k = b.q >= 3 ? 12 : 6; b.put(i % 2 ? 'steel' : 'copper', pipeOn(Array.from({ length: turns * k + 1 }, (_, j) => { const w = j / k * TAU; return V(cos(w) * 0.092, sin(w) * 0.092, (j / (turns * k) - 0.5) * l); }), 0.02, b.q >= 3 ? 7 : 4), m, i % 2 ? 0 : ALLOY.burnt); }
}

/** Intercooler wound round the shaft: a bundle of pipes in the pitch of the flaps (VORTEX-09). */
export function coreSwirl(b: Bau, r: number, z0: number, z1: number, n: number, pitch: number) {
  const L = z1 - z0; b.round('dark', [[r * 0.84, z0], [r * 0.84, z1]]); if (!b.q) return; const c = b.q >= 3 ? n : round(n / 2);
  for (let i = 0; i < c; i++) { const a = i / c * TAU; b.put(i % 3 ? 'copper' : 'steel', pipeOn(Array.from({ length: b.q >= 3 ? 15 : 7 }, (_, k) => { const t = k / (b.q >= 3 ? 14 : 6), z = z0 + 0.04 + t * (L - 0.08), p = a + pitch * 2.6 * (z - z1), q = r * (0.93 + 0.03 * sin(PI * t)); return V(sin(p) * q, cos(p) * q, z); }), r * 0.075, b.q >= 3 ? 8 : 5), undefined, i % 3 ? 0 : ALLOY.titan); }
  if (b.q >= 2) for (const t of [0.04, 0.35, 0.66, 0.97]) b.round('steel', [[r * 0.84, z0 + t * L - 0.035], [r * 1.06, z0 + t * L - 0.03, 1], [r * 1.06, z0 + t * L + 0.03, 1], [r * 0.84, z0 + t * L + 0.035]], ALLOY.anodised); if (b.q >= 3) for (const t of [0.04, 0.35, 0.66, 0.97]) b.bolts(r * 1.055, 30, 0.013, z0 + t * L, true);
}
/** Bare compressor: discs of blades on one drum, stators between them (CODEX-01). */
export function coreStages(b: Bau, r: number, z0: number, z1: number, n: number) {
  const L = z1 - z0; b.round('steel', [[r * 0.6, z0], [r * 0.64, z0 + L * 0.5], [r * 0.7, z1]], ALLOY.titan); if (!b.q) return;
  for (let i = 0; i < n; i++) { const z = z0 + (i + 0.5) / n * L, c = b.q >= 3 ? 34 - i * 2 : 16; b.put(i % 2 ? 'copper' : 'steel', radial(() => vane(r * 0.62, r * (0.93 + i * 0.015), [0.1, 0.12], i % 2 ? [-0.5, -0.8] : [0.5, 0.85], 0.01, 0.05, 0.012, b.q >= 3 ? 3 : 1, b.q >= 3 ? 3 : 2), c), M4.t(0, 0, z), i % 2 ? ALLOY.burnt : ALLOY.titan); if (b.q >= 2) b.round('steel', [[r * 0.98, z - L / n * 0.5 - 0.02], [r * 1.05, z - L / n * 0.5 - 0.016, 1], [r * 1.05, z - L / n * 0.5 + 0.016, 1], [r * 0.98, z - L / n * 0.5 + 0.02]], ALLOY.own); }
  if (b.q >= 2) for (let i = 0; i < 6; i++) b.put('steel', rbox(0.05, 0.05, L, 0.01), b.at(i / 6 * TAU + 0.5, r * 1.04, (z0 + z1) / 2)); if (b.q >= 3) for (const a of [1, 2.05, 3.1, 4.15, 5.2]) b.pipe('copper', [[a, r * 1.05, z0 + 0.05], [a, r * 1.09, z0 + L * 0.3], [a, r * 1.09, z0 + L * 0.7], [a, r * 1.05, z1 - 0.05]], 0.014, { clips: 0.3 });
}
/** Forged horn along a path, thick at its root. */
export function horn(b: Bau, path: THREE.Vector3[], r0: number, r1: number) {
  const N = path.length - 1, n = b.q >= 3 ? 14 : 6; for (let i = 0; i < N; i++) { const d = path[i + 1].clone().sub(path[i]), l = d.length(), a = mixN(r0, r1, i / N), c = mixN(r0, r1, (i + 1) / N); b.put('chrome', lathe(prof([[a, -0.004], [c, l + 0.004], ...(i === N - 1 ? [[0, l + c] as [number, number]] : [])]), n, 0), along(path[i], d), i % 3 === 2 ? ALLOY.brass : ALLOY.polished); }
}

/** the four places of a flap set, outer flank first; the inner ones open less, the partner engine stands there */
export const four = (a: number, c: number, make: (at: number, inner: boolean) => Klappe) => [a, c, -a, -c].map(at => make(at, at < 0));
export const kitPoints = (e: EngineSpec, o: { /** radius the open petals reach (default: almost the body) */ open?: number; throat: number; tip: number; mouth: number; mouthZ: number; ri: number; spike: number; zA: number; zB: number; r: number; spineA: number; spineB: number; spineY: number; tailZ: number; tailY: number; side: number; bottom: number }): HardPoints => ({
  nozzle: { z: -e.L / 2, r0: o.throat * 1.04, r1: o.throat * 1.12, open: o.open ?? e.R * 0.98, tipZ: -e.L / 2 - o.tip }, mouth: { z: o.mouthZ, r: o.mouth, ri: o.ri }, spikeZ: o.spike,
  body: { zA: o.zA, zB: o.zB, r: o.r, front: o.zB }, spine: { zA: o.spineA, zB: o.spineB, y: o.spineY }, tail: { z: o.tailZ, y: o.tailY }, sideMax: o.side, bottomMax: o.bottom });
