// ===== Building parts in the size of buildings (plan step 2G) =====
// The kit knows round and square shapes; here they become walls, towers, trusses, stairs, sails, tanks. Everything is made for two looks:
// from 5 m (rails, bolts, hatches) and from 500 m (big plates and outlines). `q` below 0.6 is the build for the distance: outlines only.
import * as THREE from 'three/webgpu';
import { bend3, Kit, type Mat, type P2, stuff, v3 } from './kit';

export type V = THREE.Vector3;
export type Dice = () => number;
const PI = Math.PI;

export const STEEL = stuff(0x8b9096, 0.42, 1), DARK = stuff(0x3a3d42, 0.55, 1), IRON = stuff(0x4b4744, 0.62, 1), RUBBER = stuff(0x1f1f21, 0.8, 3), BRASS = stuff(0xb08a4a, 0.36, 1), GAP = stuff(0x191a1c, 0.85, 2);
export const WARM = stuff(0xffc98a, 0.5, 4, 0), COOL = stuff(0xbfe6ff, 0.5, 4, 0), GO = stuff(0xffffff, 0.5, 4, 1), ALARM = stuff(0xff8a1e, 0.5, 4, 2), FIRE = stuff(0xff7a26, 0.5, 4, 3), SIGN = stuff(0xffffff, 0.6, 5);

export interface Seat { x: number; y: number; z: number; yaw: number; stand: boolean }
export interface Clad { /** plates of the wall, picked by chance */ tints: Mat[]; /** largest plate, m */ big?: number; gap?: number; /** share of plates that carry something */ things?: number; /** which sides: +x -x +z -z top */ sides?: string; thick?: number; /** plates up to this far apart belong together and share one colour, a few have been replaced (m). Without it every plate has a colour of its own */ field?: number }

export class Works extends Kit {
  /** sails, flags and tents: drawn from both sides, moved by the wind */ readonly cloth: Kit; readonly seats: Seat[] = []; readonly fine: boolean;
  constructor(q: number, readonly dice: Dice) { super(q); this.cloth = new Kit(q); this.fine = q >= 0.6; }
  pick<T>(l: T[]): T { return l[Math.floor(this.dice() * l.length) % l.length]; }
  /** One of `l` for a place on a wall. Plates of one field came from one batch; about one in nine has been replaced since. Takes one throw of the dice, as
   *  `pick` does, so that nothing behind it moves. (Each plate with a colour of its own made a mosaic of every tower on Mustafar and the moon, 2027-01-01) */
  batch<T>(l: T[], u: number, v: number, field?: number): T { const d = this.dice(); if (!field || d < 0.11) return l[Math.floor((field ? d / 0.11 : d) * l.length) % l.length]; const s = Math.sin(Math.floor(u / field + 0.35 * Math.sin(v / field * 2.1)) * 127.1 + Math.floor(v / (field * 0.72) + 0.3 * Math.sin(u / field * 1.7)) * 311.7 + 5.3) * 43758.5453; return l[Math.floor((s - Math.floor(s)) * l.length) % l.length]; }

  // ---- axes: `up` for turned shapes (a = height), `rise` for extruded ones (z = height)
  up(x: number, y: number, z: number) { return this.at(x, y, z, PI / 2, 0, 0); }
  rise(x: number, y: number, z: number, yaw = 0) { this.at(x, y, z, 0, yaw, 0); this.at(0, 0, 0, -PI / 2, 0, 0); return this; }
  down() { this.pop(); return this.pop(); }
  block(x: number, y: number, z: number, w: number, h: number, d: number, b = 0.05, yaw = 0) { this.at(x, y + h / 2, z, 0, yaw, 0); this.box(w, h, d, b, this.fine ? 2 : 1); return this.pop(); }
  prism(x: number, y: number, z: number, r: number, h: number, sides = 6, turn = 0, b = 0.06) { const p: P2[] = Array.from({ length: sides }, (_, i) => { const a = turn + (i / sides) * PI * 2; return [Math.cos(a) * r, Math.sin(a) * r]; }); this.rise(x, y, z); this.extrude(p, 0, h, b, b); return this.down(); }
  bar(a: V, b: V, r: number, nr = 8) { return this.tube([a, b], r, nr, { cap: this.fine }); }
  beam(a: V, b: V, w: number, h = w) { const d = b.clone().sub(a), l = d.length(); this.aim(a.clone().add(b).multiplyScalar(0.5), d); this.box(w, h, l, Math.min(w, h) * 0.12, 1); return this.pop(); }
  cable(a: V, b: V, sag: number, r = 0.045, n = 14) { const p: V[] = []; for (let i = 0; i <= n; i++) { const t = i / n; p.push(v3(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t - sag * 4 * t * (1 - t), a.z + (b.z - a.z) * t)); } this.tube(p, r, this.fine ? 6 : 4, { cap: false }); return p; }

  // ---- steel
  /** box girder of tubes from a to b; `s` = its height and width */
  truss(a: V, b: V, s: number, w: number, r: number, bays: number, chord: Mat, web: Mat) {
    const d = b.clone().sub(a), l = d.length(); this.aim(a, d);
    const c = (i: number, x: number, y: number) => v3(x * w / 2, y * s / 2, (i / bays) * l), corners: P2[] = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    this.use(chord); for (const [x, y] of corners) this.bar(c(0, x, y), c(bays, x, y), r, 10);
    this.use(web); for (let i = 0; i <= bays; i++) for (let k = 0; k < 4; k++) { const [x, y] = corners[k], [u, v] = corners[(k + 1) % 4]; if (this.fine || i % 2 === 0) this.bar(c(i, x, y), c(i, u, v), r * 0.55, 6); if (i < bays) this.bar(c(i, x, y), c(i + 1, u, v), r * 0.5, 6); }
    if (this.fine) { this.use(chord); for (let i = 1; i < bays; i += 2) for (const [x, y] of corners) { this.at(x * w / 2, y * s / 2, (i / bays) * l); this.box(r * 3.4, r * 3.4, r * 4.5, r * 0.4, 1); this.pop(); } }
    return this.pop();
  }
  rail(p: V[], h = 1.05, m: Mat = STEEL) {
    this.use(m); for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], l = a.distanceTo(b), n = Math.max(1, Math.round(l / 1.6)), lift = (q: V, y: number) => v3(q.x, q.y + y, q.z); this.bar(lift(a, h), lift(b, h), 0.035, 6); if (!this.fine) continue; this.bar(lift(a, h * 0.55), lift(b, h * 0.55), 0.022, 5); for (let k = i === 1 ? 0 : 1; k <= n; k++) { const q = a.clone().lerp(b, k / n); this.bar(q, lift(q, h), 0.026, 5); } }
    return this;
  }
  /** a ladder up from (x, y, z), its rungs across `yaw` */
  ladder(x: number, y: number, z: number, h: number, yaw = 0, m: Mat = STEEL) { if (!this.fine) return this; this.use(m); this.at(x, y, z, 0, yaw, 0); for (const s of [-0.24, 0.24]) this.bar(v3(s, 0, 0), v3(s, h, 0), 0.03, 5); for (let k = 0.35; k < h; k += 0.34) this.bar(v3(-0.24, k, 0), v3(0.24, k, 0), 0.017, 5); for (let k = 2.6; k < h; k += 1.7) this.torus(0.42, 0.02, 0, 14, 5); return this.pop(); }
  /** a gangway of grating along x, `l` long, with rails on both sides */
  gangway(x: number, y: number, z: number, l: number, w: number, yaw = 0, m: Mat = DARK) {
    this.at(x, y, z, 0, yaw, 0); this.use(m); for (const s of [-w / 2, w / 2]) { this.at(0, -0.1, s); this.box(l, 0.2, 0.09, 0.015, 1); this.pop(); } const n = this.fine ? Math.round(l / 0.22) : 0; for (let k = 0; k < n; k++) { this.at(-l / 2 + (k + 0.5) * (l / n), -0.03, 0); this.box(0.05, 0.05, w, 0.008, 1); this.pop(); } if (!n) { this.at(0, -0.05, 0); this.box(l, 0.05, w, 0.01, 1); this.pop(); }
    for (const s of [-1, 1]) this.rail([v3(-l / 2, 0, s * w / 2), v3(l / 2, 0, s * w / 2)]); return this.pop();
  }
  stairs(x: number, y: number, z: number, yaw: number, w: number, n: number, rise = 0.19, run = 0.28, m: Mat = DARK) { this.at(x, y, z, 0, yaw, 0); this.use(m); for (let k = 0; k < n; k += this.fine ? 1 : 3) { this.at(0, (k + 1) * rise - 0.03, k * run); this.box(w, 0.06, run * 1.05, 0.01, 1); this.pop(); } for (const s of [-w / 2, w / 2]) { this.beam(v3(s, 0, 0), v3(s, n * rise, n * run), 0.06, 0.24); this.rail([v3(s, 0.1, 0), v3(s, n * rise + 0.1, n * run)]); this.use(m); } return this.pop(); }
  /** pipe with flanges */
  line(p: V[], r: number, m: Mat, bend = r * 3, every = 3) { this.use(m); const q = bend3(p, bend, 5); this.tube(q, r, this.fine ? 12 : 6, { cap: false }); if (!this.fine) return this; for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], l = a.distanceTo(b), n = Math.floor(l / every); for (let k = 0; k <= n; k++) { const t = (0.5 + k) / (n + 1), o = a.clone().lerp(b, t); this.aim(o, b.clone().sub(a)); this.turn([[-0.06, 0], [-0.06, r * 1.55], [0.06, r * 1.55], [0.06, 0]], 14, 0.012); this.pop(); } } return this; }
  /** upright pressure vessel */
  vessel(x: number, y: number, z: number, r: number, h: number, m: Mat, ring: Mat, n = 3) { this.use(m); this.up(x, y, z); this.turn([[0, r * 0.55], [0.02, r * 0.8], [r * 0.28, r], [h - r * 0.45, r], [h - r * 0.12, r * 0.72], [h, 0.01]], 40, r * 0.16); this.use(ring); for (let k = 0; k < n; k++) { const a = r * 0.4 + (h - r * 1.1) * ((k + 0.5) / n); this.turn([[a - 0.09, r * 0.98], [a - 0.09, r * 1.07], [a + 0.09, r * 1.07], [a + 0.09, r * 0.98]], 40, 0.02); if (this.fine) this.boltRing(r * 1.035, a - 0.09, 22, 0.035); } return this.pop(); }

  // ---- walls
  /** A solid clad in plates of three sizes: cut until no plate is larger than `big`, some carry a vent, a hatch, a box or a lamp. */
  clad(x: number, y: number, z: number, w: number, h: number, d: number, o: Clad, yaw = 0) {
    const big = (o.big ?? 3) * (this.fine ? 1 : 2.4), gap = o.gap ?? 0.05, t0 = o.thick ?? 0.09, sides = o.sides ?? '+x-x+z-z'; this.at(x, y + h / 2, z, 0, yaw, 0); this.use(GAP); this.box(w, h, d, 0.03, 1);
    const face = (dx: number, dz: number, turn: number, W: number) => {
      this.at(dx, 0, dz, 0, turn, 0); const cut = (x0: number, y0: number, x1: number, y1: number) => {
        const a = x1 - x0, b = y1 - y0; if (a > big || b > big * 0.8 || ((a > big * 0.6 || b > big * 0.5) && this.dice() < 0.4)) { const t = 0.34 + this.dice() * 0.32; if (a / big > b / (big * 0.8)) { cut(x0, y0, x0 + a * t, y1); cut(x0 + a * t, y0, x1, y1); } else { cut(x0, y0, x1, y0 + b * t); cut(x0, y0 + b * t, x1, y1); } return; }
        const t = t0 * (0.6 + this.dice() * 0.9), pw = a - gap, ph = b - gap, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; if (pw < 0.12 || ph < 0.12) return; this.use(this.batch(o.tints, cx + dx * 1.3 + x, cy + y, o.field)); this.at(cx, cy, t / 2 - 0.02); this.plate(pw, ph, t, 0.022); if (this.fine && this.dice() < (o.things ?? 0.3)) this.thing(pw, ph, t / 2); this.pop();
      }; cut(-W / 2, -h / 2, W / 2, h / 2); this.pop();
    };
    if (sides.includes('+x')) face(w / 2, 0, PI / 2, d); if (sides.includes('-x')) face(-w / 2, 0, -PI / 2, d); if (sides.includes('+z')) face(0, d / 2, 0, w); if (sides.includes('-z')) face(0, -d / 2, PI, w); return this.pop();
  }
  /** something useful on a plate of w x h, whose face lies at z */
  private thing(w: number, h: number, z: number) {
    const k = this.dice(), W = Math.min(w * 0.7, 1.3), H = Math.min(h * 0.66, 1.0); if (W < 0.25 || H < 0.2) return;
    if (k < 0.34) { this.use(DARK); this.at(0, 0, z + 0.02); this.box(W, H, 0.05, 0.015, 1); this.pop(); const n = Math.max(3, Math.round(H / 0.13)); this.use(STEEL); for (let i = 0; i < n; i++) { this.at(0, -H / 2 + (i + 0.5) * (H / n), z + 0.07, -0.6, 0, 0); this.plate(W * 0.92, 0.09, 0.018, 0.004); this.pop(); } }
    else if (k < 0.62) { this.at(0, 0, z + 0.035); this.box(W * 0.8, H, 0.07, 0.03, 1); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) this.bolt(v3(a * W * 0.34, b * H * 0.42, 0.035), v3(0, 0, 1), 0.03); this.use(STEEL); this.tube(bend3([v3(W * 0.2, -0.12, 0.03), v3(W * 0.2, -0.12, 0.12), v3(W * 0.2, 0.12, 0.12), v3(W * 0.2, 0.12, 0.03)], 0.03, 3), 0.014, 5); this.pop(); }
    else if (k < 0.82) { this.use(IRON); this.at(0, H * 0.1, z + 0.1); this.box(W * 0.45, H * 0.6, 0.2, 0.025, 1); this.pop(); this.use(RUBBER); this.tube([v3(-W * 0.1, -H * 0.18, z + 0.08), v3(-W * 0.12, -h * 0.32, z + 0.05), v3(-W * 0.12, -h * 0.5, z + 0.04)], 0.024, 5); }
    else { this.use(DARK); this.at(0, h * 0.25, z + 0.07); this.box(0.34, 0.16, 0.14, 0.02, 1); this.pop(); this.use(WARM); this.at(0, h * 0.25 - 0.02, z + 0.145); this.box(0.26, 0.07, 0.012, 0.003, 1); this.pop(); }
  }
  /** a foundation from `top` down into the ground */
  foot(x: number, z: number, w: number, d: number, top: number, ground: number, m: Mat, yaw = 0) { const D = Math.min(46, Math.max(1.6, top - ground + 1.6)); this.use(m); this.block(x, top - D, z, w, D, d, 0.08, yaw); return this; }

  // ---- cloth
  /** a sail between four corners (round about); its belly hangs `sag` deep, its middle moves with the wind */
  sail(c: [V, V, V, V], sag: number, m: Mat, free = 1, nu = 14) {
    const n = this.fine ? nu : 5, K = this.cloth; K.push(this.m); K.use(m); K.grid(n, n, (u, v, g) => { const e = 1 - 0.1 * Math.sin(PI * v) * (Math.abs(u - 0.5) * 2) ** 3, uu = 0.5 + (u - 0.5) * e, w = 1 - 0.1 * Math.sin(PI * u) * (Math.abs(v - 0.5) * 2) ** 3, vv = 0.5 + (v - 0.5) * w, f = (k: 'x' | 'y' | 'z') => (c[0][k] * (1 - uu) + c[1][k] * uu) * (1 - vv) + (c[3][k] * (1 - uu) + c[2][k] * uu) * vv, b = Math.sin(PI * uu) * Math.sin(PI * vv); g.x = f('x'); g.y = f('y') - sag * b; g.z = f('z'); g.s = u * c[0].distanceTo(c[1]); g.t = v * c[0].distanceTo(c[3]); g.e = b * free; g.c = 0; }); K.pop();
    return this;
  }
  /** a long flag on a pole */
  flag(x: number, y: number, z: number, h: number, w: number, l: number, m: Mat, pole: Mat, yaw = 0) { this.use(pole); this.bar(v3(x, y, z), v3(x, y + h, z), 0.07, 8); this.at(x, y + h, z); this.box(0.24, 0.12, 0.24, 0.03, 1); this.pop(); const a = v3(Math.sin(yaw), 0, Math.cos(yaw)), top = y + h - 0.3, K = this.cloth; K.push(this.m); K.use(m); K.grid(this.fine ? 6 : 2, this.fine ? 12 : 3, (u, v, g) => { g.x = x + a.x * w * u; g.z = z + a.z * w * u; g.y = top - l * v + (v > 0.99 ? (u - 0.5) * 0.5 : 0); g.s = u * w; g.t = v * l; g.e = u * (0.25 + 0.75 * v); g.c = 0; }); K.pop(); return this; }

  // ---- signs, lamps
  /** a board with a row of the sign atlas, looking along +z of `yaw` */
  board(x: number, y: number, z: number, w: number, row: [number, number, number, number], yaw: number, frame: Mat, back = true) { const h = w / 8; this.at(x, y, z, 0, yaw, 0); this.use(frame); if (back) { this.at(0, 0, -0.09); this.box(w + 0.24, h + 0.24, 0.16, 0.03, 1); this.pop(); } this.use(SIGN); this.grid(4, 1, (u, v, g) => { g.x = (u - 0.5) * w; g.y = (v - 0.5) * h; g.z = 0.012; g.s = row[0] + u * row[2]; g.t = row[1] + v * row[3]; g.e = 0; g.c = 0; g.h = 0; }); return this.pop(); }
  /** a housing with a lens that looks along -z (towards the drivers) */
  lamp(x: number, y: number, z: number, s: number, light: Mat, shell: Mat = DARK, yaw = 0) { this.at(x, y, z, 0, yaw, 0); this.use(shell); this.box(s * 1.25, s * 1.45, s, s * 0.12, 1); this.at(0, s * 0.66, -s * 0.72); this.box(s * 1.3, 0.05, s * 0.55, 0.01, 1); this.pop(); if (this.fine) { this.use(STEEL); this.turn([[s * 0.5, s * 0.36], [s * 0.5, s * 0.5], [s * 0.62, s * 0.5], [s * 0.62, s * 0.4]], 22, 0.015); } this.use(light); this.turn([[s * 0.5, s * 0.41], [s * 0.6, s * 0.33], [s * 0.66, 0.001]], this.fine ? 20 : 8, 0.02); return this.pop(); }
  /** hanging bulbs along a cable */
  bulbs(a: V, b: V, sag: number, n: number, light: Mat = WARM) { this.use(RUBBER); const p = this.cable(a, b, sag, 0.03); for (let k = 1; k < n; k++) { const q = p[Math.round((k / n) * (p.length - 1))]; this.use(DARK); this.at(q.x, q.y - 0.09, q.z); this.box(0.09, 0.14, 0.09, 0.02, 1); this.pop(); this.use(light); this.at(q.x, q.y - 0.23, q.z); this.box(0.15, 0.16, 0.15, 0.06, 1); this.pop(); } return this; }

  // ---- what lies about in a pit
  crate(x: number, y: number, z: number, w: number, h: number, d: number, m: Mat, yaw = 0) { this.at(x, y + h / 2, z, 0, yaw, 0); this.use(m); this.box(w, h, d, 0.03, 1); if (this.fine) { this.use(IRON); for (const s of [-1, 1]) { this.at(s * w * 0.42, 0, 0); this.box(0.07, h + 0.03, d + 0.03, 0.01, 1); this.pop(); } this.at(0, h * 0.12, d / 2 + 0.02); this.box(0.18, 0.1, 0.04, 0.01, 1); this.pop(); } return this.pop(); }
  drum(x: number, y: number, z: number, m: Mat, r = 0.32, h = 0.95) { this.use(m); this.up(x, y, z); this.turn([[0, 0], [0, r], [0.05, r], [h * 0.33, r], [h * 0.35, r * 1.05], [h * 0.37, r], [h * 0.64, r], [h * 0.66, r * 1.05], [h * 0.68, r], [h - 0.04, r], [h, r * 0.96], [h, 0]], 20, 0.012); return this.pop(); }
  bench(x: number, y: number, z: number, yaw: number, top: Mat) { this.at(x, y, z, 0, yaw, 0); this.use(top); this.at(0, 0.92, 0); this.box(2.6, 0.08, 0.85, 0.02, 1); this.pop(); this.use(STEEL); for (const a of [-1.15, 1.15]) for (const b of [-0.34, 0.34]) this.bar(v3(a, 0, b), v3(a, 0.9, b), 0.035, 6); if (this.fine) { this.use(IRON); this.at(0, 0.35, 0); this.box(2.3, 0.04, 0.7, 0.01, 1); this.pop(); for (let k = 0; k < 7; k++) { this.use(this.pick([STEEL, BRASS, DARK, RUBBER])); this.at(-1 + this.dice() * 2, 1.0, (this.dice() - 0.5) * 0.6, 0, this.dice() * 6, 0); this.box(0.08 + this.dice() * 0.3, 0.05 + this.dice() * 0.12, 0.06 + this.dice() * 0.1, 0.01, 1); this.pop(); } this.use(DARK); this.at(0.4, 1.55, -0.36); this.box(1.5, 0.75, 0.05, 0.01, 1); this.pop(); } return this.pop(); }
  /** an engine on its stand, opened for work: our own, a finned drum between two rings */
  engine(x: number, y: number, z: number, yaw: number, skin: Mat) { this.at(x, y, z, 0, yaw, 0); this.use(IRON); for (const s of [-1, 1]) { this.beam(v3(s * 0.7, 0, -0.55), v3(s * 0.5, 1.0, 0), 0.09); this.beam(v3(s * 0.7, 0, 0.55), v3(s * 0.5, 1.0, 0), 0.09); } this.at(0, 1.35, 0, 0, PI / 2, 0); this.use(skin); this.turn([[-1.3, 0.3], [-1.3, 0.5], [-0.5, 0.56], [-0.5, 0.3]], 28, 0.03); this.use(STEEL); this.turn([[-0.45, 0.3], [0.7, 0.34], [1.25, 0.24], [1.25, 0.1]], 24, 0.02); if (this.fine) for (let k = 0; k < 8; k++) { this.use(k % 2 ? BRASS : DARK); this.turn([[-0.38 + k * 0.13, 0.3], [-0.38 + k * 0.13, 0.43], [-0.33 + k * 0.13, 0.43], [-0.33 + k * 0.13, 0.3]], 24, 0.006); } this.pop(); return this.pop(); }
  /** a person at a place of the current frame */
  crew(x: number, y: number, z: number, yaw: number, stand: boolean) { const p = v3(x, y, z).applyMatrix4(this.m), e = this.m.elements; this.seats.push({ x: p.x, y: p.y, z: p.z, yaw: yaw + Math.atan2(e[8], e[10]), stand }); return this; }
}
