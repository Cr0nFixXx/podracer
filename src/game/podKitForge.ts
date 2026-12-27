// Workbench of the Tuning-Teile and Style-Teile (plan step 3L): flanges, pipes with fittings, wing sections with a rudder, bottles, radiators, ram
// scoops, a compressor snail, hydraulic rams. Every add-on part is made of these, so it looks built on and not stuck on.
// Geometry only: this file is bundled into the node audit. Below „Ultra“ each call falls back to the plain shape it had before.
import * as THREE from 'three';
import { Stock, aim, bend, forgeLevel, sweep, weave } from './forge';
import type { HardPoints } from './podParts';
import { M4, cyl, foil, lathe, loft, prof, radial, rbox, torus, tube, type MatKey, type PartBuilder, type Section } from './podKit';

const { PI, max, min, sqrt, cos, sin, abs, round } = Math, HALF = PI / 2;
export type P2 = [number, number];
export type Tag = [number, number, number];
export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** A sheet woven the wrong way round is turned inside out (judged from its middle, so open parts work too). */
function outward(g: THREE.BufferGeometry) {
  const p = g.attributes.position.array, n = g.attributes.normal.array as Float32Array, i = g.index!.array, c = p.length / 3;
  let x = 0, y = 0, z = 0, sum = 0; for (let k = 0; k < p.length; k += 3) { x += p[k] / c; y += p[k + 1] / c; z += p[k + 2] / c; }
  for (let k = 0; k < i.length; k += 3) {
    const a = i[k] * 3, b = i[k + 1] * 3, d = i[k + 2] * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[d] - p[a], vy = p[d + 1] - p[a + 1], vz = p[d + 2] - p[a + 2];
    sum += (uy * vz - uz * vy) * (p[a] - x) + (uz * vx - ux * vz) * (p[a + 1] - y) + (ux * vy - uy * vx) * (p[a + 2] - z);
  }
  if (sum < 0) { for (let k = 0; k < i.length; k += 3) { const t = i[k + 1]; i[k + 1] = i[k + 2]; i[k + 2] = t; } for (let k = 0; k < n.length; k++) n[k] = -n[k]; }
  return g;
}

/** half thickness of a symmetric wing section at `x` (0 nose .. 1 tail) for thickness 1 */
const section = (x: number) => 5 * (0.2969 * sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1015 * x ** 4);
/** rear and front edge of an outline [z, y] at height `y` */
export function chordAt(pts: P2[], y: number): P2 {
  let a = Infinity, b = -Infinity;
  pts.forEach(([z0, y0], i) => {
    const [z1, y1] = pts[(i + 1) % pts.length]; if ((y0 - y) * (y1 - y) > 1e-12) return;
    if (abs(y1 - y0) < 1e-6) { a = min(a, z0, z1); b = max(b, z0, z1); return; }
    const z = z0 + (z1 - z0) * (y - y0) / (y1 - y0); a = min(a, z); b = max(b, z);
  });
  return a > b ? [0, 0] : [a, b];
}
/** Wing through any outline in the YZ plane (points [z, y], the air comes from +z): round nose, thin tail, rounded tip, `th` thick at the root.
 *  `from` .. `to` = the part of the chord it covers: the fixed fin 0 .. 0.68, its rudder 0.69 .. 1. */
export function airfoil(pts: P2[], th: number, from = 0, to = 1, fine = false) {
  let y0 = Infinity, y1 = -Infinity; for (const p of pts) { y0 = min(y0, p[1]); y1 = max(y1, p[1]); }
  const h = y1 - y0, cap = min(h * 0.1, th * 0.55), top = y1 - cap, at = [y0, top];
  for (const p of pts) if (p[1] > y0 + 0.012 && p[1] < top - 0.012) at.push(p[1]);
  at.sort((a, b) => a - b); const rows: P2[] = [[at[0], 1]]; // [height, scale of the thickness]
  for (let i = 1; i < at.length; i++) { const n = max(1, round((at[i] - at[i - 1]) / (h * 0.4))); for (let k = 1; k <= n; k++) rows.push([at[i - 1] + (at[i] - at[i - 1]) * k / n, 1]); }
  for (const t of fine ? [0.55, 0.88, 1] : [0.72, 1]) rows.push([top + cap * t, sqrt(max(0, 1 - t * t))]);
  const n = fine ? 9 : 6, xs = Array.from({ length: n + 1 }, (_, i) => from + (to - from) * (1 - cos(PI * i / n)) / 2);
  const loop: P2[] = []; xs.forEach(x => loop.push([x, 1])); for (let i = n; i >= (from === 0 ? 1 : 0); i--) loop.push([xs[i], -1]);
  const st = new Stock(), N = loop.length;
  weave(st, N, rows.length - 1, (i, j, k) => {
    const [y, f] = rows[j], [x, sg] = loop[i % N], [a, b] = chordAt(pts, min(y, y1 - 1e-5)), c = max(b - a, 0.004), t = min(th * (1 - 0.42 * (y - y0) / h), c * 0.24);
    k.x = sg * f * max(0.0016, t * section(x)); k.y = y; k.z = b - x * c; k.s = x * c * sg; k.t = y; k.edge = x < 0.05 || x > 0.97 || j >= rows.length - 2 ? 1 : 0;
    if ((from > 0 && x < from + 0.02) || (to < 1 && x > to - 0.02)) k.hollow = 0.6;
  }, { wrap: true });
  return outward(st.build());
}

/** Ring with a wing section round the Z axis: chord `c`, thickness `t`, middle at `z`; `from`, `arc` for a bow instead of a full ring. */
export const foilRing = (R: number, c: number, t: number, z: number, n: number, from = 0, arc = PI * 2) => lathe(prof([[R - t * 0.15, z - c / 2, 1], [R + t * 0.42, z - c * 0.22], [R + t * 0.5, z + c * 0.12], [R + t * 0.3, z + c * 0.38], [R, z + c / 2],
  [R - t * 0.4, z + c * 0.32], [R - t * 0.5, z + c * 0.06], [R - t * 0.42, z - c * 0.24], [R - t * 0.15, z - c / 2, 1]]), n, 0, from, arc);

/** Where an add-on part stands: a point on the skin and the direction away from it. */
export interface Seat { p: THREE.Vector3; n: THREE.Vector3 }
export type Step = 50 | 35 | 20;
/** Everything the builders of the parts need to know about one engine. */
export interface Fit {
  pb: PartBuilder; K: Bench; hp: HardPoints; pylon: THREE.Vector3; L: number; seg: number; /** size of the engine, 0.45 .. 1.3 */ s: number; hi: boolean; ul: boolean; rich: boolean; len: number; zm: number;
  /** slab engine: half width and half height */ flat?: P2; W: number; LIV: Tag;
  shell: (ex: MatKey, g: THREE.BufferGeometry, m?: THREE.Matrix4) => void;
  /** One part with its feet. `flank`: on one side of the engine; `step`: on the outer side of the pod it tears off with the Bruchteil of that damage step. */
  set: (seats: Seat[], make: () => void, flank?: -1 | 0 | 1, step?: Step) => void;
  /** seat on the barrel at angle `a` from the top · on a flat place looking up or down */ on: (a: number, r: number, z: number) => Seat; at: (x: number, y: number, z: number, up?: number) => Seat;
  /** a place no flap swings through (podKeepOut.ts `findRoom`), null = there is none */ room: (us: number[], du: number, z0: number, z1: number, top: number, lo?: number, hi?: number, around?: boolean) => { u: number; dz: number } | null;
  /** side of the engine that is the pod's outer flank */ out: -1 | 1;
  /** those of the angles (on a slab: places across) at which a part of radius `r` and half width `half` stays inside the pod's width and clear of its middle */ fits: (us: number[], r: number, half?: number) => number[];
  /** Builds parts drawn for the top of the engine at another place: turned round the axis by `u`, on a slab moved across by `u`. The seats go along. */ over: (u: number, dy: number, seats: Seat[], make: () => void) => void;
  P: (a: number, r: number, z: number) => THREE.Vector3; onBody: (a: number, r: number, z: number) => THREE.Matrix4;
}

export class Bench {
  /** chamfers and wing sections: from „Ultra“ on, on every pod */ private readonly forged = forgeLevel() > 0;
  constructor(private readonly pb: PartBuilder, /** flanges, bolts, rams: pods with triangles to spare */ readonly ul: boolean, /** full detail */ readonly rich: boolean, readonly hi: boolean,
    /** paintable shell, `ex` ex works */ private readonly shell: (ex: MatKey, g: THREE.BufferGeometry, m?: THREE.Matrix4) => void, private readonly LIV: Tag) {}
  private on(m: THREE.Matrix4, x: number, y: number, z: number) { return m.clone().multiply(M4.t(x, y, z)); }

  /** bolt heads on the plane `y` of a part frame */
  bolts(m: THREE.Matrix4, spots: P2[], y = 0.015, r = 0.011) { if (this.rich) for (const [x, z] of spots) this.pb.add('chrome', cyl(r, r, r * 1.2, 6), this.on(m, x, y + r * 0.5, z)); }
  /** Flange: a plate on the skin with a bolt in each corner. What stands on it is fastened, not glued. */
  foot(m: THREE.Matrix4, w: number, l: number, key: MatKey = 'dark', h = 0.03) {
    if (!this.ul) return; this.pb.add(key, rbox(w, h, l, 0.01), this.on(m, 0, h * 0.2, 0));
    const x = w / 2 - 0.02, z = l / 2 - 0.02; this.bolts(m, [[-x, -z], [x, -z], [x, z], [-x, z]], h * 0.7, min(0.012, w * 0.12));
  }
  /** Pipe with bending radii, a nut at both ends and clips on its long runs. */
  line(pts: THREE.Vector3[], r: number, key: MatKey = 'copper', m?: THREE.Matrix4) {
    if (!this.ul) { this.pb.add(key, tube(pts, r, 8, 5), m); return; }
    const path = bend(pts, max(r * 3.2, 0.05), this.rich ? 4 : 2), n = path.length - 1, put = (k: MatKey, g: THREE.BufferGeometry, at: THREE.Matrix4) => this.pb.add(k, g, m ? m.clone().multiply(at) : at);
    this.pb.add(key, sweep(path, r, this.rich ? 9 : 6), m);
    for (const [i, j] of [[0, 1], [n, n - 1]]) { const at = aim(path[i], path[j].clone().sub(path[i])); put('steel', cyl(r * 1.8, r * 1.8, r * 1.9, 6).translate(0, r * 0.9, 0), at); if (this.rich) put('chrome', cyl(r * 1.35, r * 1.35, r * 1.3, 8).translate(0, r * 2.4, 0), at); }
    if (this.rich) for (let i = 1; i <= n; i++) { const d = path[i].clone().sub(path[i - 1]); if (d.length() > 0.2) put('dark', cyl(r * 1.55, r * 1.55, r * 1.7, 9), aim(path[i].clone().lerp(path[i - 1], 0.5), d)); }
  }
  /** Hydraulic ram between two eyes: barrel at `a`, polished rod at `b`. */
  ram(a: THREE.Vector3, b: THREE.Vector3, r: number, m?: THREE.Matrix4) {
    const d = b.clone().sub(a), l = d.length(), base = aim(a, d), at = m ? m.clone().multiply(base) : base, n = this.rich ? 12 : this.ul ? 8 : 6;
    this.pb.add('dark', cyl(r, r, l * 0.56, n).translate(0, l * 0.28, 0), at); this.pb.add('chrome', cyl(r * 0.5, r * 0.5, l * 0.5, this.rich ? 8 : 5).translate(0, l * 0.75, 0), at);
    if (!this.rich) return; this.pb.add('steel', cyl(r * 1.18, r * 1.18, r * 0.9, n).translate(0, l * 0.55, 0), at);
    for (const y of [0, l]) this.pb.add('steel', cyl(r * 0.95, r * 0.95, r * 1.7, 9).rotateZ(HALF).translate(0, y, 0), at);
  }
  /** Pressure bottle along Z with two straps and a valve in front. */
  bottle(m: THREE.Matrix4, r: number, l: number, ex: MatKey = 'steel') {
    const z = l / 2, n = this.rich ? 20 : this.ul ? 12 : 8;
    this.shell(ex, lathe(prof([[0.001, -z], [r * 0.5, -z + r * 0.12], [r * 0.87, -z + r * 0.42], [r, -z + r * 0.95], [r, z - r * 0.95], [r * 0.87, z - r * 0.42], [r * 0.5, z - r * 0.12], [0.001, z]]), n, 0), m);
    this.pb.add('chrome', cyl(r * 0.3, r * 0.34, r * 0.6, 6).rotateX(HALF), this.on(m, 0, 0, z + r * 0.2)); if (!this.ul) return;
    for (const f of [-0.26, 0.26]) {
      if (!this.rich) { this.pb.add('dark', cyl(r * 1.06, r * 1.06, 0.036, n).rotateX(HALF), this.on(m, 0, 0, f * l)); this.pb.add('dark', rbox(r * 1.3, r * 0.9, 0.05, 0.008), this.on(m, 0, -r * 0.9, f * l)); continue; }
      this.pb.add('dark', lathe(prof([[r, f * l - 0.02], [r * 1.05 + 0.003, f * l - 0.018, 1], [r * 1.05 + 0.003, f * l + 0.018, 1], [r, f * l + 0.02]]), n, 0), m);
      this.pb.add('dark', rbox(r * 1.3, r * 0.9, 0.05, 0.008), this.on(m, 0, -r * 0.9, f * l));
      this.pb.add('steel', cyl(0.009, 0.009, r * 0.9, 6).rotateZ(HALF), this.on(m, 0, r * 1.07 + 0.006, f * l));
    }
    if (this.rich) this.pb.add('steel', torus(r * 0.34, r * 0.09, 5, 12), this.on(m, 0, 0, z + r * 0.52));
  }
  /** Radiator pack lying on the XZ plane, coolant tanks front and rear, `h` thick. */
  core(m: THREE.Matrix4, w: number, l: number, h: number) {
    if (!this.ul) {
      this.shell('dark', rbox(w, h * 0.6, l, 0.02), m); for (let i = 0; i < 6; i++) this.pb.add('steel', rbox(w * 1.045, 0.03, 0.016, 0.004), this.on(m, 0, h * 0.36, (i - 2.5) * l * 0.16)); return;
    }
    const rail = 0.018 + w * 0.03, r = h * 0.56, n = this.rich ? 20 : 8, run = l - r * 2.4;
    for (const sd of [-1, 1]) { this.shell('dark', rbox(rail, h, run, 0.006), this.on(m, sd * (w - rail) / 2, 0, 0)); this.shell('steel', cyl(r, r, w, this.rich ? 16 : 8).rotateZ(HALF), this.on(m, 0, 0, sd * (l / 2 - r))); }
    for (let i = 0; i < n; i++) this.pb.add('steel', rbox(w - rail * 1.7, h * 0.8, 0.004, 0.001).rotateX(0.3), this.on(m, 0, 0, ((i + 0.5) / n - 0.5) * run * 0.97));
    for (const x of this.rich ? [-0.3, -0.1, 0.1, 0.3] : []) this.pb.add('copper', cyl(h * 0.13, h * 0.13, run, 7).rotateX(HALF), this.on(m, x * w, 0, 0));
    this.pb.add('dark', rbox(w * 0.96, h * 0.12, 0.022, 0.004), this.on(m, 0, h * 0.46, 0)); this.pb.add('chrome', cyl(r * 0.5, r * 0.5, r * 0.5, 6), this.on(m, w * 0.33, r * 1.05, l / 2 - r));
  }
  /** Ram scoop on y = 0: mouth at z = 0, `w` × `h`, its back sinks into the skin after `l` metres. */
  scoop(m: THREE.Matrix4, w: number, h: number, l: number, ex: MatKey = 'steel') {
    const n = this.rich ? 22 : this.ul ? 12 : 10, c = w / 2, S = (z: number, kw: number, kt: number, kb: number, y: number, e = 3.2): Section => ({ z, w: c * kw, hT: h * kt, hB: h * kb, y: h * y, n: e });
    const t = this.ul ? 0.86 : 0.8;
    this.shell(ex, loft([S(-l, 0.24, 0.06, 0.1, 0.02, 2.2), S(-l * 0.66, 0.66, 0.34, 0.3, 0.16, 2.6), S(-l * 0.3, 0.94, 0.5, 0.44, 0.42), S(-0.012, 1, 0.52, 0.48, 0.48)], n, 0, [false, false]), m);
    this.pb.add('chrome', loft([S(-0.012, 1, 0.52, 0.48, 0.48), S(0, 0.96, 0.5, 0.46, 0.48), S(0.001, t, t * 0.52, t * 0.48, 0.48)], n, 0, [false, false]), m);
    this.pb.add('dark', loft([S(-l * 0.34, t * 0.8, t * 0.42, t * 0.4, 0.42), S(0.001, t, t * 0.52, t * 0.48, 0.48)], n, 0, [true, false], true), m);
    if (this.ul) for (const y of this.rich ? [0.3, 0.52, 0.74] : [0.5]) this.pb.add('steel', rbox(w * t * 0.94, 0.006, l * 0.1, 0.002), this.on(m, 0, h * y - h * 0.02, -l * 0.1));
  }
  /** Compressor: a snail of radius `R` with its inlet to the front (+z), a wheel in the inlet and the pressure port down to the skin (−y). */
  snail(m: THREE.Matrix4, R: number, ex: MatKey = 'steel') {
    const turn = 1.74 * PI, n = this.rich ? 30 : this.ul ? 15 : 11, k0 = this.rich ? 10 : this.ul ? 6 : 5, st = new Stock();
    weave(st, k0, n, (i, j, k) => {
      const t = j / n, q = R * (0.13 + 0.21 * t), c = R * (0.47 + 0.19 * t), a = HALF - turn * (1 - t), b = i / k0 * 2 * PI, d = c + cos(b) * q;
      k.x = sin(a) * d; k.y = cos(a) * d; k.z = sin(b) * q; k.s = b * q; k.t = t * turn * c; k.edge = j === n ? 1 : 0;
    }, { wrap: true });
    const g = outward(st.build()); this.shell(ex, g, m);
    this.pb.add(ex, cyl(R * 0.33, R * 0.33, R * 0.86, this.ul ? 12 : 6), this.on(m, R * 0.66, -R * 0.42, 0)); this.pb.add('steel', cyl(R * 0.42, R * 0.42, R * 0.1, this.ul ? 12 : 6), this.on(m, R * 0.66, -R * 0.06, 0));
    const e = this.rich ? 24 : this.ul ? 12 : 8;
    this.shell(ex, lathe(prof([[R * 0.44, -R * 0.2], [R * 0.44, R * 0.3], [R * 0.5, R * 0.44, 1], [R * 0.46, R * 0.46, 1], [R * 0.35, R * 0.3], [R * 0.34, R * 0.05]]), e, 0), m); // housing and inlet bell
    this.pb.add('dark', lathe(prof([[R * 0.35, R * 0.06, 1], [0.002, R * 0.02]]), e, 0), m); this.pb.add('dark', cyl(R * 0.3, R * 0.42, R * 0.5, e).rotateX(-HALF), this.on(m, 0, 0, -R * 0.44)); // back wall, hot side
    if (!this.hi) return;
    this.pb.add('chrome', radial(() => rbox(R * 0.025, R * 0.24, R * 0.16, 0.002).rotateY(0.62).translate(0, R * 0.2, R * 0.14), this.rich ? 9 : 6), m); this.pb.add('chrome', cyl(0.004, R * 0.09, R * 0.26, 8).rotateX(HALF), this.on(m, 0, 0, R * 0.17));
    if (this.rich) this.pb.add('steel', torus(R * 0.46, R * 0.035, 5, e), this.on(m, 0, 0, -R * 0.24));
  }
  /** Painted fin through an outline [z, y]: a wing section, its rudder behind a gap from `split` on, a shoe with bolts. Plain sheet below „Ultra“. */
  fin(pts: P2[], depth: number, m: THREE.Matrix4, o: { split?: number; key?: MatKey; shoe?: boolean } = {}) {
    const key = o.key ?? 'hull', add = (g: THREE.BufferGeometry) => { if (key === 'hull') this.pb.add('hull', g, m, this.LIV); else this.shell(key, g, m); };
    if (!this.forged) { add(foil(pts, depth, min(0.012, depth * 0.3)).rotateY(-HALF)); return; }
    let y0 = Infinity, y1 = -Infinity; for (const p of pts) { y0 = min(y0, p[1]); y1 = max(y1, p[1]); }
    const [a, b] = chordAt(pts, y0 + 1e-4), c = b - a, th = max(depth * 0.7, min(depth * 1.25, c * 0.085)), cut = this.rich ? o.split : undefined;
    if (cut) {
      add(airfoil(pts, th, 0, cut, true)); add(airfoil(pts, th, cut + 0.007 / max(0.2, c), 1, true));
      for (const f of [0.2, 0.5, 0.78]) { const y = y0 + (y1 - y0) * f, [p, q] = chordAt(pts, y); this.pb.add('steel', rbox(th * 1.04 * (1 - 0.42 * f), 0.016, 0.05, 0.004), this.on(m, 0, y, q - cut * (q - p))); }
    } else add(airfoil(pts, th, 0, 1, this.rich));
    if (o.shoe && this.ul) { const z = (a + b) / 2, w = th * 2 + 0.05; this.foot(this.on(m, 0, y0 + 0.03, z), w, c * 0.86, 'dark', 0.034); if (this.rich) this.pb.add('steel', rbox(th * 1.35, 0.05, c * 0.72, 0.014), this.on(m, 0, y0 + 0.055, z)); }
  }
  /** Lamp strip in a dark bezel. */
  lamp(m: THREE.Matrix4, w: number, l: number, h = 0.022) { if (this.ul) this.pb.add('dark', rbox(w + 0.022, h, l + 0.022, 0.005), this.on(m, 0, -h * 0.35, 0)); this.pb.add('glow', rbox(w, h, l, 0.004), m); }
}
