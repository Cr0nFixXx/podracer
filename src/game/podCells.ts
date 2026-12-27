// The remade engine cells (plan steps 3Q and 3MA to 3MG). Every racer has a body, a core and a way to open of its own:
//   Aurora blossom · Vrak jaws · Tenroc back plates · Quadra umbrella leaves · Hollo arrows · Tyr wing cases · Beerak shutters.
// What the racers share is the workshop (`Bau`), never a finished set of parts. Material-free, runs in the node audit.
import * as THREE from 'three';
import { ALLOY, Cell, border, ductOn, flapHinge, forgeLevel, lipOn, mixN, panelOf, pipeOn, pipePath, ringOn, soft, studs, underOf, vane, wing, type Feat, type Field, type Klappe } from './forge';
import { M4, cyl, lathe, prof, radial, rbox, sphere, torus, type MatKey, type PartBuilder } from './podKit';
import { roundNozzle } from './podEngineKit';
import { coilRing } from './podCoils';
import type { EngineGeo, EngineSpec, HardPoints } from './podParts';

const { PI, sin, cos, abs, max, min, round, sqrt } = Math;
const TAU = 2 * PI, HALF = PI / 2, D = PI / 180, GAP = 0.005;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const SIDES = [-1, 1];

export interface CellPlan {
  skin: Cell; flaps: Klappe[];
  /** radius of the core under the flaps: the rams stand on it */ core: number;
  build: (b: Bau) => Omit<EngineGeo, 'parts' | 'breakParts' | 'flaps' | 'R' | 'L' | 'petals' | 'flameOuter' | 'flameCore' | 'flameZ' | 'exhaustZ'> & { throat: number };
  /** what stays shut in the flap zone of engine `slot` on the side `out` of the pod (only where that differs from engine to engine) */ zone?: (b: Bau, slot: number, out: -1 | 1) => void;
}

/** Workshop: puts forged pieces on one engine. `q`: 0 Gegner · 1 „Niedrig“ · 2 „Hoch“ · 3 Ultra · 4 Extrem. */
export class Bau {
  readonly q: number; readonly n: number; readonly lv = forgeLevel();
  constructor(readonly pb: PartBuilder, readonly C: Cell, readonly L: number, readonly seg: number, readonly off: THREE.Matrix4 | undefined = undefined) { this.q = seg < 20 ? 0 : seg < 24 ? 1 : seg < 40 ? 2 : seg < 56 ? 3 : 4; const slim = C.r(0, 0) < 0.82; this.n = this.q >= 4 ? (slim ? 84 : 112) : this.q === 3 ? (slim ? 46 : 60) : seg; } // (a slim engine needs fewer steps round it for the same facets)
  put(k: MatKey, g: THREE.BufferGeometry, m?: THREE.Matrix4, alloy = 0, liv?: [number, number, number]) { const was = this.pb.alloy; this.pb.alloy = k === 'hull' ? ALLOY.polished : alloy; // (on paint: smooth, see `enamel`)
    this.pb.add(k, g, this.off ? this.off.clone().multiply(m ?? new THREE.Matrix4()) : m, liv); this.pb.alloy = was; }
  /** x round the engine, y outwards, z forward */
  at(phi: number, r: number, z: number, x = 0, y = 0, dz = 0) { return M4.trs(sin(phi) * r, cos(phi) * r, z, 0, 0, -phi).multiply(M4.t(x, y, dz)); }
  panel(f: Field, o: { mode?: number; th?: number; feat?: Feat[]; screws?: number; lift?: number; rad?: number; /** it stands free: give it a ribbed inside */ under?: Klappe['inside'] } = {}) {
    this.put('hull', panelOf(this.C, f, this.seg, { L: this.L, ...o })); if (o.under) this.put('hull', underOf(this.C, f, o.under, o.lift ?? 0, o.th ?? 0.026, this.L)); if (this.q >= 3 && o.screws !== 0) this.put('steel', studs(border(this.C, f, (o.screws ?? 0.14) * 1.25, 0.036, (o.lift ?? 0) - 0.001), 0.0085, this.q === 4 ? 8 : 6));
  }
  ring(k: MatKey, p: [number, number][], alloy = 0, on: Cell | number = this.C) { this.put(k, ringOn(on, p, this.n), undefined, alloy); }
  round(k: MatKey, p: [number, number, (0 | 1)?][], alloy = 0, n = this.n) { this.put(k, lathe(prof(p), n, 0), undefined, alloy); }
  bolts(r: number, n: number, size: number, z: number, out = false, k: MatKey = 'steel') { if (this.q < 3) return; const c = this.q === 4 ? n : round(n * 0.7); this.put(k, studs(Array.from({ length: c }, (_, i) => { const m = this.at((i + 0.5) / c * TAU, r, z); return out ? m : m.multiply(M4.trs(0, 0, 0, HALF)); }), size * 1.25, 6)); }
  /** service hatch: a thin lid with turn locks, `l` along the engine */
  hatch(at: number, z: number, w: number, l: number, mode = 1) {
    if (this.q < 2) return; const half = w / 2 / this.C.r(at, z), f: Field = { at, half, z0: z - l / 2, z1: z + l / 2 }; this.put('hull', panelOf(this.C, f, this.seg, { L: this.L, mode, th: 0.012, lift: 0.007, bev: 0.003, rad: 0.05 })); if (this.q < 3) return;
    for (const u of SIDES) for (const v of SIDES) { const m = this.C.frame(at + u * half * 0.72, z + v * l * 0.36, 0.007); this.put('dark', cyl(0.017, 0.018, 0.005, 9), m); this.put('steel', rbox(0.022, 0.004, 0.005, 0.001), m.clone().multiply(M4.trs(0, 0.004, 0, 0, u * v * 0.6))); }
  }
  /** grab handle along the engine */
  grip(at: number, z: number, l = 0.24) { if (this.q < 3) return; const p = (dz: number, y: number) => V(0, y, dz).applyMatrix4(this.C.frame(at, z)); this.put('steel', pipeOn([p(-l / 2, 0), p(-l / 2, 0.035), p(-l * 0.36, 0.052), p(l * 0.36, 0.052), p(l / 2, 0.035), p(l / 2, 0)], 0.009, 7)); }
  /** air data probe and a position lamp */
  probe(at: number, z: number, l = 0.34) { if (this.q < 2) return; const m = this.C.frame(at, z); this.put('dark', cyl(0.012, 0.024, 0.1, 8), m.clone().multiply(M4.t(0, 0.05, 0))); this.put('chrome', cyl(0.007, 0.011, l, 7).rotateX(HALF), m.clone().multiply(M4.t(0, 0.1, l * 0.42)), ALLOY.polished); this.put('glow', sphere(0.016, 7, 5), this.C.frame(at + 0.2, z, 0.01)); }
  pipe(k: MatKey, pts: [number, number, number][], rad: number, o: { clips?: number; ends?: boolean; bend?: number; alloy?: number; ribs?: number } = {}) {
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
const along = (p: THREE.Vector3, d: THREE.Vector3, dz = 0) => new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), d.clone().normalize()), V(1, 1, 1)).multiply(M4.t(0, 0, dz));

// ================================================================== shared machinery (each racer picks and sizes its own)
/** Tow lug of the control cable: two cheeks, a pin, a brass clevis that looks back. */
function towLug(b: Bau, y: number, z: number, s = 1) {
  b.put('dark', rbox(0.34 * s, 0.07, 0.62 * s, 0.02), M4.t(0, y + 0.02, z)); const py = y + 0.176;
  for (const d of SIDES) b.put('steel', rbox(0.045 * s, 0.24 * s, 0.3 * s, 0.02), M4.t(d * 0.098 * s, y + 0.13 * s, z + 0.02)); b.put('chrome', cyl(0.04 * s, 0.04 * s, 0.31 * s, 10).rotateZ(HALF), M4.t(0, py, z + 0.03));
  b.turn('copper', M4.t(0, py, z).multiply(M4.trs(0, 0, 0, PI)), [[0, -0.05], [0.066, -0.05], [0.072, 0.07], [0.056, 0.08, 1], [0.056, 0.2, 1], [0.04, 0.26], [0, 0.262]], 14, ALLOY.brass);
  if (b.q >= 3) for (const x of SIDES) for (const q of SIDES) b.put('chrome', cyl(0.018, 0.02, 0.02, 6), M4.t(x * 0.135 * s, y + 0.062, z + q * 0.24 * s));
  return { pylon: V(0, py, z - 0.262), top: py + 0.1 };
}
/** Electrode of the energy binder: insulator stack, windings, three claws round the glowing head. Points sideways, tip at `x`. */
function electrode(b: Bau, x: number, y: number, z: number, s: number, discs = 5) {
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
function keel(b: Bau, y: number, z0: number, z1: number, w: number, h: number, coils: number[]) {
  const len = z1 - z0, body = wing([[0, 0, len, h * 2], [0.001, 0, len, h * 2]], 1, 6); body.dispose();
  const rows: [number, number, (0 | 1)?][] = [[0.004, z0], [w * 0.55, z0 + len * 0.05], [w, z0 + len * 0.16], [w, z1 - len * 0.2], [w * 0.6, z1 - len * 0.06], [0.004, z1]];
  b.put('dark', lathe(prof(rows), b.q >= 3 ? 20 : 8, 0), M4.t(0, y, 0).multiply(M4.trs(0, 0, 0, 0, 0, 0, 1, h / w, 1))); b.put('steel', rbox(0.022, h * 0.9, len * 0.8, 0.006), M4.t(0, y - h * 0.86, (z0 + z1) / 2));
  for (const z of coils) {
    const top = -b.C.r(PI, z), l = top - y; b.put('dark', rbox(w * 0.7, l + 0.04, 0.24, 0.02), M4.t(0, y + l / 2, z)); const m = M4.t(0, y - h * 0.35, z).multiply(M4.trs(0, 0, 0, HALF));
    b.turn('dark', m, [[0, 0], [w * 1.35, 0], [w * 1.35, h * 0.5], [w * 1.1, h * 0.75, 1], [w * 1.0, h * 0.4, 1], [0, h * 0.4]], 20); b.put('glow', torus(w * 1.02, 0.012, 5, b.q >= 3 ? 26 : 12), m.clone().multiply(M4.t(0, 0, h * 0.68)));
    if (b.q >= 3) for (let i = 0; i < 3; i++) b.put('copper', torus(w * (0.4 + i * 0.2), w * 0.075, 5, 20), m.clone().multiply(M4.t(0, 0, h * 0.44)));
  }
}
/** Turbine casing: flanges with bolts, stiffeners, temper colours towards the nozzle, push rods to the petals. */
function casing(b: Bau, z0: number, z1: number, r: (z: number) => number, flanges: number[], rods: number, alloy: number = ALLOY.titan) {
  const p: [number, number, (0 | 1)?][] = [[r(z0), z0]]; for (const f of flanges) { const z = mixN(z0, z1, f), q = r(z); p.push([q, z - 0.034, 1], [q + 0.05, z - 0.026, 1], [q + 0.05, z + 0.026, 1], [q, z + 0.034, 1]); } p.push([r(z1), z1]); b.round('steel', p, alloy);
  for (const f of flanges) { const z = mixN(z0, z1, f); b.bolts(r(z) + 0.046, 34, 0.0145, z, true); }
  if (b.q >= 3) for (let i = 0; i < flanges.length - 1; i++) for (const s of [0.4, 0.6]) { const z = mixN(z0, z1, mixN(flanges[i], flanges[i + 1], s)); b.put('steel', torus(r(z) + 0.004, 0.011, 4, b.q >= 4 ? b.n : 44), M4.t(0, 0, z), alloy); }
  if (b.q >= 2) for (let i = 0; i < rods; i++) { const a = (i + 0.5) / rods * TAU, zr = z0 + 0.1, R = r(z0) + 0.075; b.put('dark', rbox(0.085, 0.075, 0.13, 0.012), b.at(a, R - 0.02, zr + 0.42)); b.put('chrome', cyl(0.017, 0.017, 0.42, 7).rotateX(HALF), b.at(a, R, zr + 0.2)); b.put('steel', cyl(0.03, 0.03, 0.18, 9).rotateX(HALF), b.at(a, R, zr + 0.33)); b.put('copper', cyl(0.027, 0.027, 0.07, 8).rotateX(HALF), b.at(a, R, zr + 0.06), ALLOY.brass, [0.12, 0, 8]); } // (the brass sleeve slides with the brake pressure, `pressureTargets`)
}
/** Bare compressor face: hub, fixed vanes, back wall. */
function inner(b: Bau, r: number, z: number, vanes: number) {
  b.round('dark', [[r + 0.02, z + 0.02], [r + 0.02, z - 0.3, 1], [0, z - 0.3]]); if (b.q >= 1) b.put('steel', radial(() => vane(0.2 * r, r, [0.16 * r, 0.2 * r], [-0.2, -0.34], 0, -0.05, 0.016, b.q >= 3 ? 5 : 2, b.q >= 3 ? 4 : 2), b.q >= 3 ? vanes : round(vanes * 0.6)), M4.t(0, 0, z - 0.14), ALLOY.titan);
}
const fanOf = (b: Bau, n: number, r0: number, r1: number, chord: [number, number], tw: [number, number], sweep: number, camber = 0.07, thick = 0.02) => radial(() => vane(r0, r1, chord, tw, sweep, camber, thick, b.q >= 4 ? 12 : b.q === 3 ? 8 : b.q === 2 ? 4 : 2, b.q >= 4 ? 7 : b.q === 3 ? 5 : b.q === 2 ? 3 : 2), b.q ? n : max(8, round(n * 0.6)));
/** Rails between the flaps: beams with a cap, rods crossing between two of them. */
function rails(b: Bau, places: number[], half: number, z0: number, z1: number, drop: number, brace = 5) {
  if (!b.q) return; const mid = (z0 + z1) / 2, len = z1 - z0;
  for (const a of places) {
    const f = (s: number, z: number) => { const p = a + s * half; return V(sin(p), cos(p), 0).multiplyScalar(b.C.r(p, z) - drop).setZ(z); };
    for (const s of SIDES) { const p0 = f(s, z0), p1 = f(s, z1), m = b.at(a + s * half, b.C.r(a + s * half, mid) - drop, mid); m.multiply(M4.trs(0, 0, 0, Math.atan2(p0.length() * 0 + Math.hypot(p0.x, p0.y) - Math.hypot(p1.x, p1.y), len))); b.put('steel', rbox(0.04, 0.075, len, 0.008), m); if (b.q >= 3) for (let i = 0; i < 9; i++) b.put('chrome', cyl(0.011, 0.012, 0.012, 6), m.clone().multiply(M4.t(0, 0.042, (i / 8 - 0.5) * len * 0.94))); }
    if (b.q >= 3) for (let i = 0; i < brace; i++) b.put('steel', pipeOn([f(i % 2 ? 1 : -1, mixN(z0 + 0.06, z1 - 0.06, i / brace)), f(i % 2 ? -1 : 1, mixN(z0 + 0.06, z1 - 0.06, (i + 1) / brace))], 0.011, 6));
  }
}
/** Bulkhead at an end of the flap zone. `face` +1 looks forward. */
function bulkhead(b: Bau, z: number, rc: number, face: number, holes = 14) {
  b.ring('dark', face < 0 ? [[z, rc - b.C.r(0, z)], [z, -0.03]] : [[z, -0.03], [z, rc - b.C.r(0, z)]]); // (an outline that runs outwards looks back, one that runs inwards looks forward)
  b.ring('steel', [[z - 0.02, -0.075], [z - 0.02, -0.012], [z + 0.02, -0.012], [z + 0.02, -0.075]]); if (b.q >= 3) for (let i = 0; i < holes; i++) { const a = (i + 0.5) / holes * TAU, r = (rc + b.C.r(a, z)) / 2 - 0.02; b.put('steel', torus(0.055, 0.011, 3, 9), b.at(a, r, z + face * 0.008)); b.put('chrome', cyl(0.012, 0.012, 0.014, 6).rotateX(HALF), b.at(a + PI / holes, b.C.r(a, z) - 0.062, z + face * 0.026)); }
}

// ------------------------------------------------------------------ cores: what shows when the flaps are open
/** Ring of burner cans on a titanium casing with fuel rail, igniters and hand-laid lines (Aurora). */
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
/** Slab-sided machine block: pressure bottles in cradles, valve banks, thick lines (Vrak). */
function coreBlock(b: Bau, r: number, z0: number, z1: number) {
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
/** Bare drum with a double manifold: light, few pieces (Tenroc has six of them). */
function coreDrum(b: Bau, r: number, z0: number, z1: number) {
  const L = z1 - z0, Z = (t: number) => z0 + t * L; b.round('steel', [[r, z0], [r * 1.04, Z(0.2)], [r * 1.12, Z(0.22), 1], [r * 1.12, Z(0.26), 1], [r, Z(0.28)], [r * 0.94, Z(0.7)], [r * 1.05, Z(0.72), 1], [r * 1.05, Z(0.76), 1], [r * 0.9, z1]], ALLOY.brass); if (b.q < 3) return;
  b.bolts(r * 1.11, 18, 0.012, Z(0.24), true); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.3; b.put('copper', cyl(0.034, 0.034, L * 0.38, 9).rotateX(HALF), b.at(a, r * 1.04, Z(0.49)), i % 2 ? ALLOY.burnt : 0); b.put('dark', rbox(0.1, 0.05, 0.12, 0.01), b.at(a + 0.26, r, Z(0.6))); }
  for (const a of [0.1, 2.2, 4.3]) b.pipe('chrome', [[a, r * 0.95, Z(0.94)], [a, r * 1.2, Z(0.88)], [a + 0.12, r * 1.2, Z(0.35)], [a + 0.12, r, Z(0.06)]], 0.014, { clips: 0.5 });
}
/** Field coils on a slim shaft (Quadra). */
function coreCoils(b: Bau, r: number, z0: number, z1: number, n: number) {
  const L = z1 - z0; b.round('dark', [[r * 0.72, z0], [r * 0.72, z1]]); if (b.q < 2) return;
  for (let i = 0; i < n; i++) { const z = z0 + (i + 0.5) / n * L, w = L / n * 0.36; b.round('steel', [[r * 0.72, z - w - 0.02], [r, z - w - 0.018, 1], [r, z - w, 1], [r * 0.86, z - w, 1], [r * 0.86, z + w, 1], [r, z + w, 1], [r, z + w + 0.018, 1], [r * 0.72, z + w + 0.02]], ALLOY.anodised, b.q >= 3 ? 32 : 14); const t = b.q >= 4 ? 4 : b.q === 3 ? 2 : 1; for (let k = 0; k < t; k++) b.put('copper', torus(r * 0.9, w / t * 1.0, 4, b.q >= 4 ? 34 : b.q === 3 ? 24 : 14), M4.t(0, 0, z + (k - (t - 1) / 2) * w * 2 / t)); }
  if (b.q >= 3) for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 1.0; b.put('steel', rbox(0.035, 0.03, L * 0.96, 0.006), b.at(a, r + 0.012, (z0 + z1) / 2)); b.pipe('rubber', [[a + 0.5, r + 0.02, z0 + 0.05], [a + 0.5, r + 0.05, z0 + L * 0.5], [a + 0.5, r + 0.02, z1 - 0.05]], 0.012, { clips: 0.3 }); }
}
/** Welded pressure vessel of titanium with gauges and one bright loop (Hollo). */
function coreVessel(b: Bau, r: number, z0: number, z1: number) {
  const L = z1 - z0, Z = (t: number) => z0 + t * L; b.round('steel', [[r * 0.6, z0], [r * 0.92, Z(0.06)], [r, Z(0.14)], [r, Z(0.86)], [r * 0.92, Z(0.94)], [r * 0.6, z1]], ALLOY.titan); if (b.q < 2) return;
  for (const t of [0.16, 0.38, 0.62, 0.84]) b.put('steel', torus(r, 0.009, 5, b.n), M4.t(0, 0, Z(t)), ALLOY.burnt); if (b.q < 3) return;
  for (let i = 0; i < 4; i++) { const a = PI / 4 + i * HALF; b.put('chrome', cyl(0.045, 0.045, 0.026, 14), b.at(a, r + 0.012, Z(0.72))); b.put('glow', cyl(0.034, 0.034, 0.004, 12), b.at(a, r + 0.027, Z(0.72))); b.pipe('copper', [[a + 0.35, r, Z(0.9)], [a + 0.35, r + 0.05, Z(0.86)], [a + 0.35, r + 0.05, Z(0.3)], [a - 0.3, r + 0.05, Z(0.22)], [a - 0.3, r, Z(0.12)]], 0.012, { clips: 0.36 }); b.pipe('chrome', [[a - 0.12, r, Z(0.66)], [a - 0.12, r + 0.04, Z(0.6)], [a - 0.12, r + 0.04, Z(0.2)]], 0.008, { clips: 0.5 }); }
}
/** Grown together from cells and veins (Tyr). */
function coreHive(b: Bau, r: number, z0: number, z1: number) {
  const L = z1 - z0, Z = (t: number) => z0 + t * L, R = (t: number) => r * (0.7 + 0.32 * sin(PI * Math.pow(t, 0.8))); b.round('dark', Array.from({ length: 9 }, (_, i): [number, number] => [R(i / 8), Z(i / 8)])); if (b.q < 2) return;
  const n = b.q >= 3 ? 11 : 7, m = b.q >= 3 ? 9 : 5; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const t = (j + 0.5) / m, a = (i + (j % 2) / 2) / n * TAU, q = R(t), s = min(L / m, TAU * q / n) * 0.52; b.put((i * 7 + j * 3) % 11 === 0 ? 'glow' : 'copper', cyl(s * 0.72, s * 0.98, 0.05, 6), b.at(a, q + 0.012, Z(t)), (i + j) % 3 ? ALLOY.burnt : ALLOY.brass); }
  if (b.q >= 3) for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + 0.2; b.pipe('rubber', [[a, R(0) + 0.02, Z(0.02)], [a + 0.3, R(0.3) + 0.055, Z(0.3)], [a - 0.05, R(0.65) + 0.055, Z(0.66)], [a + 0.2, R(1) + 0.02, Z(0.98)]], 0.021, { clips: 0, ends: false, bend: 0.3 }); }
}
/** Stacked radiator: fins on glowing tubes (Beerak). */
function coreRadiator(b: Bau, r: number, z0: number, z1: number, blocks: number) {
  const L = z1 - z0; b.round('dark', [[r * 0.86, z0], [r * 0.86, z1]]); if (b.q < 1) return;
  for (let i = 0; i < blocks; i++) { const z = z0 + (i + 0.5) / blocks * L, w = L / blocks, f = b.q >= 4 ? 12 : b.q === 3 ? 9 : 4; b.put('glow', torus(r * 0.9, 0.03, 5, b.q >= 3 ? 40 : 16), M4.t(0, 0, z)); for (let k = 0; k < f; k++) { if (b.q === 3 && k % 3 === 1) continue; const zz = z + ((k + 0.5) / f - 0.5) * w * 0.8; b.round(k % 3 ? 'steel' : 'copper', [[r * 0.86, zz - 0.006], [r, zz - 0.005, 1], [r, zz + 0.005, 1], [r * 0.86, zz + 0.006]], ALLOY.burnt, b.q >= 4 ? 44 : b.q === 3 ? 34 : 18); } b.round('steel', [[r * 0.86, z - w / 2 - 0.03], [r * 1.04, z - w / 2 - 0.022, 1], [r * 1.04, z - w / 2 + 0.022, 1], [r * 0.86, z - w / 2 + 0.03]], ALLOY.titan, b.q >= 3 ? 44 : 18); }
  if (b.q >= 3) for (let i = 0; i < 8; i++) b.put('copper', cyl(0.024, 0.024, L, 9).rotateX(HALF), b.at(i / 8 * TAU + 0.2, r + 0.022, (z0 + z1) / 2));
}

/** Planetary gearbox in the open: toothed ring, six planets, bright shafts in their bearings (Cinder). */
function coreGear(b: Bau, r: number, z0: number, z1: number) {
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
function coreTubes(b: Bau, r: number, z0: number, z1: number, n: number) {
  const L = z1 - z0, Z = (t: number) => z0 + t * L; b.round('glow', [[r * 0.82, Z(0.06)], [r * 0.82, Z(0.94)]]); b.round('steel', [[r * 0.8, z0], [r * 1.08, z0 + 0.01, 1], [r * 1.08, z0 + 0.07, 1], [r * 0.8, z0 + 0.08]], ALLOY.iron); b.round('steel', [[r * 0.8, z1 - 0.08], [r * 1.08, z1 - 0.07, 1], [r * 1.08, z1 - 0.01, 1], [r * 0.8, z1]], ALLOY.iron);
  const c = b.q >= 2 ? n : round(n / 2); for (let i = 0; i < c; i++) { const a = i / c * TAU; b.put(i % 4 === 1 ? 'copper' : 'steel', cyl(r * 0.095, r * 0.095, L * 0.94, b.q >= 3 ? 10 : 6).rotateX(HALF), b.at(a, r * 0.94, Z(0.5)), i % 4 === 1 ? 0 : ALLOY.burnt); } if (b.q < 2) return;
  for (const t of [0.33, 0.66]) b.round('dark', [[r * 0.98, Z(t) - 0.035], [r * 1.06, Z(t) - 0.03, 1], [r * 1.06, Z(t) + 0.03, 1], [r * 0.98, Z(t) + 0.035]]); if (b.q < 3) return; b.bolts(r * 1.075, 32, 0.02, z0 + 0.04, true); b.bolts(r * 1.075, 32, 0.02, z1 - 0.04, true); b.bolts(r * 1.055, 28, 0.015, Z(0.33), true); b.bolts(r * 1.055, 28, 0.015, Z(0.66), true);
  for (const a of [0.1, 1.2, 2.2]) { const m = b.at(a, r * 1.05, Z(0.5)); b.put('copper', cyl(0.05, 0.07, 0.12, 10), m.clone().multiply(M4.t(0, 0.06, 0)), ALLOY.brass); b.put('hazard', torus(0.075, 0.014, 5, 16), m.clone().multiply(M4.trs(0, 0.15, 0, HALF))); b.pipe('copper', [[a, r * 1.08, Z(0.55)], [a, r * 1.2, Z(0.6)], [a + 0.1, r * 1.2, Z(0.86)], [a + 0.1, r, Z(0.95)]], 0.026, { clips: 0 }); }
}
/** Buffer: fat coil springs between two crossheads on rubber pads (Mandrel Ram). */
function coreSpring(b: Bau, r: number, z0: number, z1: number, n: number) {
  const L = z1 - z0; b.round('dark', [[r * 0.72, z0], [r * 0.72, z1]]); for (const [z, d] of [[z0 + 0.08, 1], [z1 - 0.08, -1]]) { b.round('steel', [[r * 0.72, z - 0.06], [r * 1.12, z - 0.055, 1], [r * 1.12, z + 0.055, 1], [r * 0.72, z + 0.06]], ALLOY.iron); b.bolts(r * 1.115, 26, 0.02, z, true); if (b.q >= 2) for (let i = 0; i < n; i++) b.put('rubber', cyl(0.115, 0.125, 0.07, 12).rotateX(HALF), b.at((i + 0.5) / n * TAU, r * 0.93, z + d * 0.09)); }
  if (b.q < 2) return; const l = L - 0.38;
  for (let i = 0; i < n; i++) { const m = b.at((i + 0.5) / n * TAU, r * 0.93, (z0 + z1) / 2); b.put('chrome', cyl(0.045, 0.045, l + 0.1, 10).rotateX(HALF), m); const turns = 7, k = b.q >= 3 ? 12 : 6; b.put(i % 2 ? 'steel' : 'copper', pipeOn(Array.from({ length: turns * k + 1 }, (_, j) => { const w = j / k * TAU; return V(cos(w) * 0.092, sin(w) * 0.092, (j / (turns * k) - 0.5) * l); }), 0.02, b.q >= 3 ? 7 : 4), m, i % 2 ? 0 : ALLOY.burnt); }
}

/** Intercooler wound round the shaft: a bundle of pipes in the pitch of the flaps (VORTEX-09). */
function coreSwirl(b: Bau, r: number, z0: number, z1: number, n: number, pitch: number) {
  const L = z1 - z0; b.round('dark', [[r * 0.84, z0], [r * 0.84, z1]]); if (!b.q) return; const c = b.q >= 3 ? n : round(n / 2);
  for (let i = 0; i < c; i++) { const a = i / c * TAU; b.put(i % 3 ? 'copper' : 'steel', pipeOn(Array.from({ length: b.q >= 3 ? 15 : 7 }, (_, k) => { const t = k / (b.q >= 3 ? 14 : 6), z = z0 + 0.04 + t * (L - 0.08), p = a + pitch * 2.6 * (z - z1), q = r * (0.93 + 0.03 * sin(PI * t)); return V(sin(p) * q, cos(p) * q, z); }), r * 0.075, b.q >= 3 ? 8 : 5), undefined, i % 3 ? 0 : ALLOY.titan); }
  if (b.q >= 2) for (const t of [0.04, 0.35, 0.66, 0.97]) b.round('steel', [[r * 0.84, z0 + t * L - 0.035], [r * 1.06, z0 + t * L - 0.03, 1], [r * 1.06, z0 + t * L + 0.03, 1], [r * 0.84, z0 + t * L + 0.035]], ALLOY.anodised); if (b.q >= 3) for (const t of [0.04, 0.35, 0.66, 0.97]) b.bolts(r * 1.055, 30, 0.013, z0 + t * L, true);
}
/** Bare compressor: discs of blades on one drum, stators between them (CODEX-01). */
function coreStages(b: Bau, r: number, z0: number, z1: number, n: number) {
  const L = z1 - z0; b.round('steel', [[r * 0.6, z0], [r * 0.64, z0 + L * 0.5], [r * 0.7, z1]], ALLOY.titan); if (!b.q) return;
  for (let i = 0; i < n; i++) { const z = z0 + (i + 0.5) / n * L, c = b.q >= 3 ? 34 - i * 2 : 16; b.put(i % 2 ? 'copper' : 'steel', radial(() => vane(r * 0.62, r * (0.93 + i * 0.015), [0.1, 0.12], i % 2 ? [-0.5, -0.8] : [0.5, 0.85], 0.01, 0.05, 0.012, b.q >= 3 ? 3 : 1, b.q >= 3 ? 3 : 2), c), M4.t(0, 0, z), i % 2 ? ALLOY.burnt : ALLOY.titan); if (b.q >= 2) b.round('steel', [[r * 0.98, z - L / n * 0.5 - 0.02], [r * 1.05, z - L / n * 0.5 - 0.016, 1], [r * 1.05, z - L / n * 0.5 + 0.016, 1], [r * 0.98, z - L / n * 0.5 + 0.02]], ALLOY.own); }
  if (b.q >= 2) for (let i = 0; i < 6; i++) b.put('steel', rbox(0.05, 0.05, L, 0.01), b.at(i / 6 * TAU + 0.5, r * 1.04, (z0 + z1) / 2)); if (b.q >= 3) for (const a of [1, 2.05, 3.1, 4.15, 5.2]) b.pipe('copper', [[a, r * 1.05, z0 + 0.05], [a, r * 1.09, z0 + L * 0.3], [a, r * 1.09, z0 + L * 0.7], [a, r * 1.05, z1 - 0.05]], 0.014, { clips: 0.3 });
}
/** Forged horn along a path, thick at its root. */
function horn(b: Bau, path: THREE.Vector3[], r0: number, r1: number) {
  const N = path.length - 1, n = b.q >= 3 ? 14 : 6; for (let i = 0; i < N; i++) { const d = path[i + 1].clone().sub(path[i]), l = d.length(), a = mixN(r0, r1, i / N), c = mixN(r0, r1, (i + 1) / N); b.put('chrome', lathe(prof([[a, -0.004], [c, l + 0.004], ...(i === N - 1 ? [[0, l + c] as [number, number]] : [])]), n, 0), along(path[i], d), i % 3 === 2 ? ALLOY.brass : ALLOY.polished); }
}

// ================================================================== the racers
/** the four places of a flap set, outer flank first; the inner ones open less, the partner engine stands there */
const four = (a: number, c: number, make: (at: number, inner: boolean) => Klappe) => [a, c, -a, -c].map(at => make(at, at < 0));
const kitPoints = (e: EngineSpec, o: { /** radius the open petals reach (default: almost the body) */ open?: number; throat: number; tip: number; mouth: number; mouthZ: number; ri: number; spike: number; zA: number; zB: number; r: number; spineA: number; spineB: number; spineY: number; tailZ: number; tailY: number; side: number; bottom: number }): HardPoints => ({
  nozzle: { z: -e.L / 2, r0: o.throat * 1.04, r1: o.throat * 1.12, open: o.open ?? e.R * 0.98, tipZ: -e.L / 2 - o.tip }, mouth: { z: o.mouthZ, r: o.mouth, ri: o.ri }, spikeZ: o.spike,
  body: { zA: o.zA, zB: o.zB, r: o.r, front: o.zB }, spine: { zA: o.spineA, zB: o.spineB, y: o.spineY }, tail: { z: o.tailZ, y: o.tailY }, sideMax: o.side, bottomMax: o.bottom });

const PLANS: Record<string, (e: EngineSpec) => CellPlan> = {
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
      return { fan: fanOf(b, 22, 0.2, 0.93, [0.3, 0.36], [0.5, 1.12], 0.1), spinner: lathe(prof([[hub, 3.52, 1], [hub, 3.74], [0.2, 4.02], [0.125, 4.34], [0.098, 4.44, 1], [0.066, 4.47, 1], [0.052, 5.1], [0.03, 6.0], [0, 6.84]]), b.q >= 3 ? 40 : 12, 0), fanZ: 3.72, fanMat: 'steel', binder: V(1.3, 0.2, 0.12), frontZ: 4.5, ...lug, throat: (inner(b, 0.94, 3.56, 31), 0.83),
        hard: kitPoints({ L: 9, R: 1.15 } as EngineSpec, { throat: 0.83, tip: 0.765, mouth: 1.05, mouthZ: 4.42, ri: 0.92, spike: 6.84, zA: -2.45, zB: z0 - 0.08, r: 1.075, spineA: -0.95, spineB: 1.3, spineY: 1.15, tailZ: -2.2, tailY: 1.07, side: 1.265, bottom: 1.388 }) };
    } };
  },
  // ---------------------------------------------------------------- Vrak Splitter-X: a square, armoured fist. Four jaws hinged at the back open forwards and bite into the air
  brute: () => {
    const C = new Cell([[-4, 1.1, 1.1, 2.2], [-3.2, 1.26, 1.26, 2.6], [-2.1, 1.42, 1.4, 3.1], [-0.6, 1.49, 1.47, 3.5], [1, 1.5, 1.49, 3.6], [2.3, 1.46, 1.46, 3.4], [3.2, 1.45, 1.45, 3.1], [4, 1.42, 1.42, 2.9]]);
    const h = 33 * D, z0 = -1.35, z1 = 1.62, A = 45 * D, B = 135 * D, tooth = (at: number) => (p: number) => { const u = (p - at) / h * 2.5 + 0.5, t = abs(u - Math.floor(u) - 0.5) * 2; return z1 - 0.05 - 0.2 * soft(0.15, 0.85, t); };
    const flaps = four(A, B, (at, inn): Klappe => ({ at, half: h, z0, z1: tooth(at), dir: 1, gain: inn ? 0.36 : 0.66, th: 0.075, inside: 'waffel', paint: [1, 3], rams: [-0.34, 0.34], foot: 0.5, lug: 1.25, bar: 0.05, band: 0.12, feat: [{ k: 'raise', x0: 0.06, x1: 0.94, y0: 0.06, y1: 0.34, d: 0.014 }, { k: 'raise', x0: 0.06, x1: 0.94, y0: 0.39, y1: 0.82, d: 0.014 }, { k: 'sink', x0: 0.2, x1: 0.34, y0: 0.5, y1: 0.62, d: 0.012 }, { k: 'sink', x0: 0.66, x1: 0.8, y0: 0.5, y1: 0.62, d: 0.012 }] }));
    return { skin: C, flaps, core: 1.06, build: b => {
      const ridge = [0, HALF, PI, -HALF], w = 45 * D - h - GAP / 1.5;
      b.put('steel', ductOn(C, () => 3.4, 0.2, 0.2, 1.2, 2.55, b.n, b.q >= 3 ? 10 : 3), undefined, ALLOY.iron); b.ring('dark', [[z1 - 0.02, -0.08], [3.3, -0.08]]);
      // cheek ring behind the jaws of the nose
      for (let i = 0; i < 4; i++) { const at = A + i * HALF; b.panel({ at, half: 43.6 * D, z0: at0(flaps, at), z1: 2.42 }, { mode: 1, th: 0.05, screws: 0.2, feat: [{ k: 'raise', x0: 0.05, x1: 0.95, y0: 0.42, y1: 0.92, d: 0.012 }] }); }
      // four intake jaws with cutting edges, glowing fins stand in the gaps of the X
      b.pb.brk('petals', () => { for (let i = 0; i < 4; i++) { const at = A + i * HALF, f: Field = { at, half: 35 * D, z0: 2.46, z1: p => 3.98 - 0.32 * Math.pow(abs(p - at) / (35 * D), 1.6), wide: z => 1 - 0.14 * soft(2.6, 4, z) }; b.panel(f, { mode: i % 2 ? 3 : 1, th: 0.11, lift: 0.03, screws: 0.19, under: 'waffel', feat: [{ k: 'raise', x0: 0.1, x1: 0.9, y0: 0.08, y1: 0.55, d: 0.016 }, { k: 'groove', x0: 0.24, x1: 0.76, y0: 0.62, y1: 0.86, d: 0.006, w: 0.012 }] }); if (b.q >= 2) b.put('steel', ringOn(C, [[3.52, -0.085], [3.74, -0.03], [3.74, 0.045], [3.5, 0.05]], b.q >= 3 ? 20 : 8, { a0: at - 0.42, a1: at + 0.42 }), undefined, ALLOY.polished); } });
      for (const a of ridge) { const n = b.q >= 3 ? 9 : b.q ? 4 : 2; b.put('glow', rbox(0.16, 0.03, 0.95, 0.006), b.at(a, C.r(a, 3) - 0.1, 2.98)); for (let i = 0; i < n; i++) b.put('steel', rbox(0.36, 0.15, 0.026, 0.005), b.at(a, C.r(a, 3) - 0.045, 2.56 + i / (n - 1) * 0.86), ALLOY.burnt); b.put('steel', rbox(0.13, 0.12, 0.34, 0.02), b.at(a, C.r(a, 2.4) + 0.01, 2.42)); }
      coreBlock(b, 0.98, z0 - 0.1, z1 + 0.05); bulkhead(b, z1 + 0.02, 0.9, -1, 12); bulkhead(b, z0 - 0.04, 0.98, 1, 12);
      // ridges between the jaws: riveted beams; the cooler sits on the upper one
      for (const a of ridge) { b.panel({ at: a, half: w, z0: z0 + GAP, z1: z1 - 0.02 }, { mode: 3, th: 0.06, screws: 0.15 }); if (b.q) for (const s of SIDES) b.put('steel', rbox(0.05, 0.2, z1 - z0, 0.01), b.at(a + s * w * 0.9, C.r(a, 0.1) - 0.13, (z0 + z1) / 2), ALLOY.iron); }
      b.pb.brk('slats', () => { const n = b.q >= 3 ? 26 : b.q ? 11 : 5; b.put('dark', rbox(0.46, 0.09, 1.9, 0.02), M4.t(0, C.r(0, -2.2) + 0.03, -2.55)); for (let i = 0; i < n; i++) b.put('steel', rbox(0.5, 0.2, 0.024, 0.006), M4.trs(0, C.r(0, -2.55) + 0.13, -3.42 + i / (n - 1) * 1.74, 0.34), i % 5 ? ALLOY.burnt : 0); for (const s of SIDES) b.pipe('copper', [[s * 0.17, C.r(0, -3) + 0.12, -3.45], [s * 0.17, C.r(0, -2.5) + 0.2, -2.6], [s * 0.17, C.r(0, -1.7) + 0.12, -1.66]], 0.034, { clips: 0 }); });
      // rear: four corner castings and four flat plates with weld beads, short exhaust barrel
      const back = -2.75; for (let i = 0; i < 4; i++) { const at = A + i * HALF; b.panel({ at, half: 27 * D, z0: back, z1: z0 - GAP * 1.5 }, { mode: 1, th: 0.05, screws: 0.21, feat: [{ k: 'raise', x0: 0.08, x1: 0.92, y0: 0.1, y1: 0.9, d: 0.014 }] }); if (i) b.panel({ at: ridge[i], half: 17.2 * D, z0: back, z1: z0 - GAP * 1.5 }, { mode: 3, th: 0.04, lift: -0.012, screws: 0.21 }); }
      b.panel({ at: 0, half: 17.2 * D, z0: back, z1: z0 - GAP * 1.5 }, { mode: 3, th: 0.04, lift: -0.012, screws: 0 }); b.ring('dark', [[back - 0.03, -0.07], [z0, -0.07]]);
      casing(b, -3.92, back - 0.02, z => C.r(0, z) - 0.09, [0.14, 0.86], 8, ALLOY.iron); if (b.q >= 2) for (let i = 0; i < 4; i++) { const a = A + i * HALF; b.turn('steel', b.at(a, C.r(a, -3.3) + 0.02, -3.75), [[0.05, 0.9], [0.1, 0.86], [0.1, 0.1], [0.125, 0.06, 1], [0.125, -0.02, 1], [0.09, -0.02, 1], [0.08, 0.3]], 14, ALLOY.burnt); }
      for (const s of SIDES) b.pb.brk(s < 0 ? 'vent-' : 'vent+', () => b.panel({ at: s * HALF, half: 0.24, z0: -2.6, z1: -1.55 }, { mode: 1, lift: 0.05, th: 0.075, screws: 0.17, feat: [{ k: 'louver', x0: 0.14, x1: 0.86, y0: 0.16, y1: 0.84, d: 0.03, n: 6 }] }));
      electrode(b, 1.74, 0.3, 0.1, 1, 6); for (const s of SIDES) { b.grip(s * 0.3, 2.0, 0.34); b.grip(s * 1.1, -1.75, 0.34); b.hatch(s * 0.8, 2.02, 0.5, 0.42, 3); }
      const lug = towLug(b, C.r(0, -1.6) + 0.02, -1.72, 1.15);
      return { fan: fanOf(b, 14, 0.27, 1.18, [0.42, 0.5], [0.42, 0.98], 0.04, 0.08, 0.034), spinner: lathe(prof([[0.33, 2.5, 1], [0.33, 2.76], [0.3, 2.94, 1], [0.2, 3.02, 1], [0.19, 3.16], [0.1, 3.26], [0, 3.28]]), b.q >= 3 ? 36 : 12, 0), fanZ: 2.72, fanMat: 'steel', binder: V(1.7, 0.3, 0.1), frontZ: 4, ...lug, throat: (inner(b, 1.2, 2.54, 17), 1.08),
        hard: kitPoints({ L: 8, R: 1.5 } as EngineSpec, { throat: 1.08, tip: 0.68, mouth: 1.5, mouthZ: 3.96, ri: 1.2, spike: 3.28, zA: back, zB: z0 - 0.09, r: 1.41, spineA: 1.7, spineB: 2.4, spineY: 1.47, tailZ: -2.3, tailY: 1.37, side: 1.65, bottom: 1.78 }) };
    } };
  },
  // ---------------------------------------------------------------- Tenroc 6-Fach: six slim shells. Each lifts one single back plate, three metres long, away from its neighbours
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
      return { fan: fanOf(b, 13, 0.14, 0.61, [0.2, 0.25], [0.5, 1.08], 0.05, 0.07, 0.015), spinner: lathe(prof([[0.16, 2.36, 1], [0.16, 2.54], [0.12, 2.76], [0.07, 2.94], [0.036, 3.0, 1], [0.03, 3.4], [0, 4.56]]), b.q >= 3 ? 24 : 8, 0), fanZ: 2.52, binder: V(0.9, 0.16, 0.72), frontZ: 3, ...lug, throat: (inner(b, 0.62, 2.4, 11), 0.57),
        hard: kitPoints({ L: 6, R: 0.8 } as EngineSpec, { throat: 0.57, tip: 0.51, mouth: 0.7, mouthZ: 2.95, ri: 0.61, spike: 4.56, zA: -2.28, zB: z0 - 0.03, r: 0.735, spineA: 1.5, spineB: 2.6, spineY: 0.77, tailZ: -2.1, tailY: 0.72, side: 0.88, bottom: 0.996 }) };
    } };
  },
  // ---------------------------------------------------------------- Quadra Lumber: four spindles under a coil crown. Three leaves on the outer flank open like an umbrella
  bomquad: () => {
    const C = new Cell([[-3.8, 0.48, 0.48, 2], [-3, 0.55, 0.55, 2], [-1.5, 0.605, 0.605, 2], [0.3, 0.62, 0.62, 2.1], [1.9, 0.6, 0.6, 2.2], [3, 0.57, 0.57, 2.1], [3.8, 0.56, 0.56, 2]]);
    const z0 = -1.15, z1 = 1.95, step = PI / 3, h = step / 2 * 0.985, AT = [step / 2, HALF, PI - step / 2], leaf = (z: number) => { const t = (z - z0) / (z1 - z0); return 0.5 + 0.5 * Math.pow(sin(PI * min(0.98, max(0.02, 0.14 + t * 0.7))), 0.8); };
    const flaps = AT.map((at, i): Klappe => ({ at, half: h, z0: p => z0 + 0.5 * Math.pow(abs(p - at) / h, 2), z1, wide: leaf, dir: -1, gain: [0.78, 0.86, 0.7][i], th: 0.03, inside: 'spant', paint: [3, 0], rams: [0], foot: 0.36, lug: 1.15, band: 0.07, feat: [{ k: 'groove', x0: 0.42, x1: 0.58, y0: 0.08, y1: 0.95, d: 0.006, w: 0.012 }] }));
    return { skin: C, flaps, core: 0.42, zone: (b, _slot, out) => { for (let i = 0; i < 2; i++) b.panel({ at: -out * (HALF + (i - 0.5) * HALF), half: PI / 4 - GAP / 0.6, z0: z0 + GAP, z1: z1 - GAP }, { mode: 1, screws: 0.26 }); }, build: b => {
      b.put('chrome', lipOn(C, () => 3.8, 0.12, 0.06, b.n, b.q >= 3 ? 12 : 4), undefined, ALLOY.polished); b.put('dark', ductOn(C, () => 3.8, 0.12, 0.06, 0.5, 3.32, b.n, b.q >= 3 ? 8 : 3)); b.ring('dark', [[z1, -0.03], [3.7, -0.03]]);
      for (let i = 0; i < 3; i++) b.panel({ at: i * TAU / 3 + PI / 3, half: PI / 3 - GAP / 0.58, z0: z1 + GAP, z1: 3.02 }, { mode: 1, screws: 0.26 }); b.ring('steel', [[3.03, -0.03], [3.035, 0.006], [3.65, 0.004], [3.66, -0.03]], ALLOY.titan);
      b.pb.brk('shroud', () => coilRing(b.pb, { r: 0.835, z: 3.42, hull: 0.565, back: 0.36 }, b.seg));
      coreCoils(b, 0.4, z0 - 0.08, z1 + 0.02, 8); b.ring('dark', [[z1, -0.3], [z1, -0.03]]); b.ring('dark', [[z0 - 0.03, -0.028], [z0 - 0.03, -0.3]]); b.ring('steel', [[z1 - 0.016, -0.05], [z1 - 0.014, 0.007], [z1 + 0.014, 0.007], [z1 + 0.016, -0.05]], ALLOY.brass);
      for (let i = 0; i < 3; i++) b.panel({ at: i * TAU / 3 + 0.2, half: PI / 3 - GAP / 0.58, z0: -2.5, z1: z0 - 0.02 }, { mode: 1, screws: 0.26, feat: i === 1 ? [{ k: 'louver', x0: 0.3, x1: 0.7, y0: 0.3, y1: 0.6, d: 0.012, n: 5 }] : undefined }); casing(b, -3.74, -2.51, z => C.r(0, z) - 0.03, [0.12, 0.5, 0.9], 8, ALLOY.brass);
      for (const s of SIDES) b.pb.brk(s < 0 ? 'vent-' : 'vent+', () => b.panel({ at: s * 1.2, half: 0.46, z0: -2.45, z1: -1.3 }, { mode: 3, lift: 0.022, th: 0.034, screws: 0 }));
      electrode(b, 0.74, 0.14, 0.9, 0.5, 4); b.hatch(0.5, 2.45, 0.28, 0.4, 3); b.hatch(-1.9, -1.9, 0.3, 0.44, 3); b.grip(-0.35, 2.5); b.grip(0.4, -1.5); const lug = towLug(b, C.r(0, -1.9), -1.9, 0.62);
      return { fan: fanOf(b, 12, 0.12, 0.49, [0.18, 0.22], [0.5, 1.05], 0.04, 0.07, 0.014), spinner: lathe(prof([[0.14, 3.26, 1], [0.14, 3.42], [0.1, 3.64], [0.05, 3.84], [0.03, 3.92, 1], [0.024, 4.6], [0, 5.77]]), b.q >= 3 ? 24 : 8, 0), fanZ: 3.4, binder: V(0.72, 0.14, 0.9), frontZ: 3.8, ...lug, throat: (inner(b, 0.5, 3.3, 11), 0.46),
        hard: kitPoints({ L: 7.6, R: 0.66 } as EngineSpec, { throat: 0.46, tip: 0.65, mouth: 0.6, mouthZ: 3.78, ri: 0.49, spike: 5.77, zA: -2.45, zB: z0 - 0.05, r: 0.59, spineA: 2.05, spineB: 2.95, spineY: 0.6, tailZ: -2.3, tailY: 0.58, side: 0.726, bottom: 0.998 }) };
    } };
  },
  // ---------------------------------------------------------------- Hollo Needle: a dart. Four arrowheads, 3.2 m long, fold out of the skin into an X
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
  // ---------------------------------------------------------------- Tyr Vespa: thorax, waist, abdomen. Two wing cases lift off the back, two smaller ones below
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
      return { fan: fanOf(b, 15, 0.14, 0.59, [0.2, 0.24], [0.5, 1.06], 0.06, 0.07, 0.015), spinner: lathe(prof([[0.17, 2.34, 1], [0.17, 2.52], [0.13, 2.76], [0.07, 2.96], [0.032, 3.06], [0.025, 3.6], [0, 4.56]]), b.q >= 3 ? 24 : 8, 0), fanZ: 2.5, binder: V(0.98, 0.16, 0.72), frontZ: 3, ...lug, throat: (inner(b, 0.6, 2.38, 13), 0.5),
        hard: kitPoints({ L: 6, R: 0.85 } as EngineSpec, { throat: 0.5, tip: 0.51, mouth: 0.74, mouthZ: 2.94, ri: 0.59, spike: 4.56, zA: -2.3, zB: -1.6, r: 0.78, spineA: 1.4, spineB: 2.6, spineY: 0.72, tailZ: -2.25, tailY: 0.69, side: 1.785, bottom: 1.052 }) };
    } };
  },
  // ---------------------------------------------------------------- Beerak Fireflare: the whole outer flank is a shutter over a glowing radiator, five slats each as wide as an arm span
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
      return { fan: fanOf(b, 18, 0.18, 0.79, [0.24, 0.3], [0.5, 1.1], 0.07), spinner: lathe(prof([[0.21, 3.66, 1], [0.21, 3.86], [0.16, 4.14], [0.09, 4.4], [0.045, 4.52, 1], [0.036, 5.2], [0, 6.84]]), b.q >= 3 ? 30 : 10, 0), fanZ: 3.84, fanMat: 'copper', binder: V(1.18, 0.2, z0 - 0.42), frontZ: 4.5, ...lug, throat: (inner(b, 0.8, 3.7, 19), 0.72),
        hard: kitPoints({ L: 9, R: 1 } as EngineSpec, { throat: 0.72, tip: 0.765, mouth: 0.94, mouthZ: 4.44, ri: 0.79, spike: 6.84, zA: back, zB: z0 - 0.04, r: 0.955, spineA: 2.2, spineB: 3.9, spineY: 0.99, tailZ: -2.6, tailY: 0.95, side: 1.1, bottom: 1.22 }) };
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
      coreGear(b, 0.95, z0 - 0.1, z1 + 0.05); bulkhead(b, z1 + 0.05, 0.86, -1, 12); bulkhead(b, z0 - 0.03, 0.86, 1, 12); b.ring('dark', [[-1.52, -0.034], [z0, -0.034]]); casing(b, -3.12, -1.52, z => C.r(0, z) - 0.05, [0.12, 0.46, 0.9], 12, ALLOY.titan);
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
  // ---------------------------------------------------------------- Pagali Ironclad: four riveted boilers. A door as wide as a man is tall on the flank, a hood on top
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
  // ---------------------------------------------------------------- Mak Starling: the body of a bird. Five primaries per flank, thin as a hand, spread like a wing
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
      return { fan: fanOf(b, 13, 0.12, 0.49, [0.18, 0.22], [0.5, 1.06], 0.06, 0.07, 0.013), spinner: lathe(prof([[0.14, 3.5, 1], [0.14, 3.66], [0.105, 3.9], [0.055, 4.18], [0.032, 4.3], [0.025, 5.2], [0, 6.46]]), b.q >= 3 ? 24 : 8, 0), fanZ: 3.64, fanMat: 'chrome', binder: V(0.96, 0.14, -2.62), frontZ: 4.25, ...lug, throat: (inner(b, 0.5, 3.52, 11), 0.36),
        hard: kitPoints({ L: 8.5, R: 0.78 } as EngineSpec, { throat: 0.36, tip: 0.72, mouth: 0.62, mouthZ: 4.18, ri: 0.49, spike: 6.46, zA: back, zB: -1.82, r: 0.66, spineA: 1.95, spineB: 3.3, spineY: 0.76, tailZ: -2.25, tailY: 0.62, side: 0.858, bottom: 0.974 }) };
    } };
  },
  // ---------------------------------------------------------------- Mandrel Ram: a battering ram on springs. Four short, thick shields stand up almost square to the wind
  odo: () => {
    const C = new Cell([[-3.5, 0.98, 0.98, 2], [-2.6, 1.14, 1.14, 2.2], [-1, 1.27, 1.26, 2.5], [1, 1.3, 1.29, 2.7], [2.4, 1.3, 1.3, 2.6], [3.1, 1.26, 1.26, 2.4], [3.5, 1.2, 1.2, 2.2]]);
    const z0 = 0.42, z1 = 1.98, h = 39 * D, flaps = four(45 * D, 135 * D, (at, inn): Klappe => ({ at, half: h, z0, z1, dir: -1, gain: inn ? 0.66 : 1.16, th: 0.085, inside: 'waffel', paint: [3, 1], rams: [-0.42, 0.42], foot: 0.22, lug: 0.82, bar: 0.046, band: 0.14, feat: [{ k: 'raise', x0: 0.05, x1: 0.47, y0: 0.08, y1: 0.92, d: 0.014 }, { k: 'raise', x0: 0.53, x1: 0.95, y0: 0.08, y1: 0.92, d: 0.014 }] }));
    return { skin: C, flaps, core: 0.96, build: b => {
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
      for (const s of SIDES) { b.pb.brk(s < 0 ? 'feed-' : 'feed+', () => { b.pipe('copper', [[s * 2.0, 0.98, -2.55], [s * 2.0, 1.24, -2.42], [s * 2.0, 1.32, -1.3], [s * 1.75, 1.34, -0.95], [s * 1.75, 1.16, -0.78]], 0.085, { clips: 0, bend: 0.2 }); if (!b.q) b.put('copper', rbox(0.16, 0.16, 1.5, 0.03), b.at(s * 2.0, 1.28, -1.7)); for (const z of [-2.2, -1.75, -1.35]) b.put('steel', rbox(0.24, 0.24, 0.06, 0.02), b.at(s * 2.0, 1.27, z)); }); b.pb.brk(s < 0 ? 'vent-' : 'vent+', () => b.panel({ at: s * 1.05, half: 0.36, z0: -1.58, z1: -0.74 }, { mode: 3, lift: 0.032, th: 0.05, screws: 0.15, feat: [{ k: 'louver', x0: 0.2, x1: 0.8, y0: 0.2, y1: 0.8, d: 0.018, n: 6 }] })); b.grip(s * 0.35, -1.3); }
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
    return { skin: C, flaps, core: 0.94, build: b => {
      const z0 = z1 - 3 * w, front = (a: number) => 2.72 + 0.09 * cos(a); b.put('chrome', lipOn(C, front, 0.16, 0.11, b.n, b.q >= 3 ? 14 : 5), undefined, ALLOY.brass); b.put('dark', ductOn(C, front, 0.16, 0.11, 0.86, 2.3, b.n, b.q >= 3 ? 6 : 2)); b.ring('dark', [[z1 - 0.02, -0.05], [2.55, -0.05]]);
      for (let i = 0; i < 5; i++) { const at = i * 72 * D; b.panel({ at, half: 35.4 * D, z0: z1 + GAP, z1: p => 2.02 + 0.12 * cos((p - at) * 2.5) }, { mode: i % 2 ? 3 : 1, th: 0.045, screws: 0.17 }); b.panel({ at, half: 35.4 * D, z0: p => 2.02 + 0.12 * cos((p - at) * 2.5) + GAP * 2, z1: p => front(p) - 0.2 }, { mode: 3, th: 0.05, lift: 0.014, screws: 0.17 }); }
      coreHive(b, 0.98, z0 - 0.1, z1 + 0.03); bulkhead(b, z1 + 0.005, 0.72, -1, 10); for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) b.panel({ at: PI + (k - 1) * 75.3 * D, half: 37.2 * D, z0: z1 - (i + 1) * w + GAP, z1: z1 - i * w - GAP }, { mode: (i + k) % 2 ? 1 : 3, th: 0.045, screws: 0.19 });
      for (const i of [1, 2]) b.ring('steel', [[z1 - i * w - 0.03, -0.12], [z1 - i * w - 0.028, -0.062], [z1 - i * w + 0.028, -0.062], [z1 - i * w + 0.03, -0.12]], ALLOY.brass); // (the frames the shells are hinged to)
      for (let i = 0; i < 3; i++) b.panel({ at: (i * 120 + 60) * D, half: 59.5 * D, z0: -1.95, z1: p => z0 - GAP * 2 + (abs(((p + PI) % TAU + TAU) % TAU - PI) < h ? 0.16 * Math.pow(abs(((p + PI) % TAU + TAU) % TAU - PI) / h, 2.2) : 0) }, { mode: i === 1 ? 1 : 3, th: 0.05, screws: 0.19 }); b.ring('dark', [[-1.98, -0.045], [z0, -0.045]]); casing(b, -2.74, -1.97, z => C.r(0, z) - 0.05, [0.16, 0.86], 10, ALLOY.brass);
      for (const s of SIDES) { b.pb.brk(s < 0 ? 'guard-' : 'guard+', () => { const p = (a: number, r: number, z: number) => V(sin(s * a) * r, cos(a) * r, z); horn(b, [p(2.25, 1.16, 1.05), p(2.27, 1.33, 1.42), p(2.3, 1.4, 1.95), p(2.3, 1.36, 2.5), p(2.26, 1.22, 3.0), p(2.2, 1.0, 3.42), p(2.12, 0.82, 3.66)], 0.115, 0.022); b.put('steel', rbox(0.3, 0.14, 0.34, 0.04), b.at(s * 2.25, 1.17, 1.08), ALLOY.brass); }); b.pb.brk(s < 0 ? 'vent-' : 'vent+', () => b.panel({ at: s * 1.62, half: 0.42, z0: -1.9, z1: -1.26 }, { mode: 3, lift: 0.032, th: 0.055, screws: 0.15 })); }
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
export function cellOf(id: string): CellPlan | null {
  const make = PLANS[id]; if (!make) return null; let p = made.get(id); if (!p) made.set(id, p = make({} as EngineSpec)); return p;
}
export const isCell = (id: string) => id in PLANS;

/** Everything of the engine that does not move and is the same on both banks. */
export function buildCell(id: string, spec: EngineSpec, seg: number, pb: PartBuilder) {
  const plan = cellOf(id)!, b = new Bau(pb, plan.skin, spec.L, seg), { throat, ...rest } = plan.build(b);
  return { ...rest, ...roundNozzle(pb, throat, -spec.L / 2, spec.L, seg, seg >= 24) };
}
/** What stays shut in the flap zone of one engine of a bank. */
export function cellZone(pb: PartBuilder, plan: CellPlan, slot: number, out: -1 | 1, seg: number, L: number, off: THREE.Vector3) {
  plan.zone?.(new Bau(pb, plan.skin, L, seg, M4.t(off.x, off.y, off.z)), slot, out);
}
export { flapHinge };
