// Twenty-one ways to build an exhaust (3Y, 2026-12-28; the six with hinged flaps, as behind a fighter engine, 2026-12-29). Until then every racer wore the same cone of flat petals, 84 to 414 triangles an engine, told apart only by
// the cut of its tips. Here the form itself differs, so a racer is known by the part its driver's camera looks at all race long. Everything lands in the one
// petal mesh of the engine (`petalMaterial`), so no form costs a draw call. Free of three/webgpu and the DOM (bundled in node CI).
import * as THREE from 'three';
import { M4, PartBuilder, cyl, lathe, prof, rbox, torus } from './podKit';
import { pipeOn } from './forge';

export type NozzleForm =
  | 'plug'    // annular slot round a long spike
  | 'cluster' // n small bells on a bulkhead
  | 'lobes'   // folded mixer, a flower of n lobes (turn: a star with straight edges)
  | 'horn'    // trumpet: narrow throat, wide rolled bell
  | 'scarf'   // smooth double tube cut at a slant
  | 'claw'    // n curved talons round a small bell
  | 'grille'  // n slats across the duct (turn: a honeycomb of n rings)
  | 'box'     // round to square, two paddles between cheeks
  | 'split'   // two pipes that part like a swallow's tail
  | 'stack'   // n rings pushed into each other, light in the gaps
  | 'ring'    // small bell inside a free ring wing
  | 'cage'    // n bowed rods and glowing coils
  | 'rift'    // domed cap, torn open by a jagged crack
  | 'jaws'    // two half shells, above and below (turn: left and right, pointed like wing cases)
  | 'swirl'   // n twisted blades standing free round a small duct
  | 'drall'   // n hinged flaps that wind from their hinge to their end and close like an iris
  | 'kragen'  // a heavy collar and n short, thick flaps, two jacks each
  | 'delta'   // n broad flaps, round at the hinge and flat at the end: the exit is a triangle (n = 3) or a square (n = 4), a slim sliding seal in every corner
  | 'gimbal'  // n flaps behind a ball joint: two shells of a sphere, the whole nozzle can swing
  | 'kranz'   // n slim flaps inside a free ring wing on long struts, copper round the ring
  | 'falten'  // n broad flaps, between two of them a seal in pleats like a bellows: it folds as the nozzle closes
  | 'glieder' // three wreaths of short flaps pushed into each other (n, n-1, n-2), every one narrower than the one before
  // n flat flaps hinged on the barrel, seals under their joints, a throat inside that narrows and opens again. All four breathe with the thrust
  | 'jet'     // broad flaps, worked by rods from a ring outside
  | 'ejector' // short flaps stand clear of the barrel, air comes in through the slot, the hot nozzle sits deep inside
  | 'teeth'   // long smooth flaps, every end cut to a blunt point
  | 'lance'   // narrow flaps, very long, behind a fixed ring of plates and tied by two bands of links
  | 'battery' // n equal ones side by side on a thrust plate, one behind each burner of the engine
  | 'organ';  // one great one in the middle, n small pipes round it (turn: the small ones stand in the diagonals)

type Move = (x: number, y: number, z: number) => readonly [number, number, number, number];
type P3 = [number, number, number];
const { PI, sin, cos, min, max, round, sqrt, abs, floor, atan2, hypot } = Math, TAU = 2 * PI, HALF = PI / 2;
const unit = (v: number) => min(1, max(0, v)), mix = (a: number, b: number, t: number) => a + (b - a) * t, ease = (t: number) => { const v = unit(t); return v * v * (3 - 2 * v); };
/** Kinds of `petalMaterial`: skin in the finish of the racer, ceramic lining (glows where one sees its back), dark casing, chrome, copper that takes the light of the jet. */
const SKIN = 0, LINING = 1, DARK = 2, CHROME = 3, COPPER = 4;
/** Added to the finish: this vertex sits on a stiff part, `petalMaterial` tilts its normal by the way it really moves and not like a petal. */
export const STIFF = 8;

interface Wall {
  /** outer radius at angle a, place v (0 hinge .. 1 lip) and place u across an open shell */
  r: (a: number, v: number, u: number) => number;
  /** metres aft of the hinge */
  t: (a: number, v: number, u: number) => number;
  th: number; na: number; nv: number; move: Move;
  /** open shell: its two edges, may change along v */
  arc?: (v: number) => [number, number];
  x?: (v: number) => number; y?: (v: number) => number; from?: number; kind?: number; lip?: number; lining?: number;
}

/** Several exhausts on one engine, standing in a ring, the first at the top (`splitFlame`, podEngineKit.ts, and `plumeBox`, render/exhaust.ts). */
export interface SplitJet { n: number; at: number; r: number; lip: number }
export interface NozzleSite { rH: number; zH: number; len: number; open: number; seg: number; finish: number; still?: PartBuilder; /** the lit disc in the throat of the engine: place and radius */ zT: number; rT: number }

/** Collects the parts of one nozzle and gives every vertex its movement. */
class Shop {
  private P: number[] = []; private N: number[] = []; private A: number[] = []; private M: number[] = [];
  /** every ring of flaps: axis and radius at the hinge */ readonly rings: { x: number; y: number; r: number }[] = [];
  /** several equal exhausts: how many, how far from the axis, radius of one, its lip behind the throat plane of the engine */ jets?: SplitJet;
  readonly rH: number; readonly zH: number; readonly len: number; readonly open: number; readonly q: number; private readonly fin: number; private readonly pb?: PartBuilder; private readonly zT: number; private readonly rT: number;
  constructor(s: NozzleSite) { this.rH = s.rH; this.zH = s.zH; this.len = s.len; this.open = s.open; this.q = s.seg >= 56 ? 4 : s.seg >= 40 ? 3 : s.seg >= 24 ? 2 : 1; this.fin = s.finish + STIFF; this.pb = s.still; this.zT = s.zT; this.rT = s.rT; }
  /** One number per level: middle stage, „Hoch“ and near rivals, Ultra, Extrem. */
  lod(a: number, b: number, c: number, d: number) { return [a, b, c, d][this.q - 1]; }

  // ---- movement: outward direction, travel at full aperture, place along the part
  still(L: number): Move { return (_x, _y, z) => [0, 0, 0, unit((this.zH - z) / L)]; }
  breathe(sw: number, L: number): Move { return (x, y, z) => { const t = unit((this.zH - z) / L), h = hypot(x, y) || 1; return [x / h, y / h, sw * t, t]; }; }
  lean(ox: number, oy: number, sw: number, L: number, from = 0): Move { return (_x, _y, z) => { const t = unit((this.zH - from - z) / L); return [ox, oy, sw * t * t, t]; }; }

  /** a flap that starts `from` behind the hinge line and swings as a stiff plate */
  swing(ox: number, oy: number, sw: number, L: number, from = 0): Move { return (_x, _y, z) => { const t = unit((this.zH - from - z) / L); return [ox, oy, sw * t, t]; }; }

  lip(t: number) { return this.zT - 0.02 - this.zH + t; }
  private push(p: P3, n: P3, m: readonly number[], kind: number, u: number) { this.P.push(...p); this.N.push(...n); this.A.push(m[0], m[1], m[2]); this.M.push(m[3], kind, this.fin, u); }
  /** A finished body from the kit. */
  add(g: THREE.BufferGeometry, kind: number, move: Move, at?: THREE.Matrix4) {
    const s = g.index ? g.toNonIndexed() : g; if (at) s.applyMatrix4(at); const p = s.attributes.position, n = s.attributes.normal;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); this.push([x, y, z], [n.getX(i), n.getY(i), n.getZ(i)], move(x, y, z), kind, 0.25); }
    if (s !== g) s.dispose(); g.dispose();
  }
  /** Smooth surface; its front faces du x -dv, so v has to run aft for an outer skin. */
  patch(nu: number, nv: number, closed: boolean, f: (u: number, v: number) => P3, kind: number, move: Move, uOf?: (u: number) => number) {
    const w = closed ? nu : nu + 1, pos: number[] = [], idx: number[] = [], us: number[] = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i < w; i++) { pos.push(...f(i / nu, j / nv)); us.push(uOf ? uOf(i / nu) : 0.25); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * w + i, b = j * w + (i + 1) % w, c = a + w, d = b + w; idx.push(a, c, d, a, d, b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const n = g.attributes.normal;
    for (const i of idx) { const p: P3 = [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]], q: P3 = [n.getX(i), n.getY(i), n.getZ(i)]; this.push(p, hypot(...q) > 0.5 ? q : [0, 0, -1], move(...p), kind, us[i]); }
    g.dispose();
  }
  /** Sheet with real thickness: skin, rounded lip, lining, and the two edges of an open shell. */
  wall(o: Wall) {
    const { r, t, th, na, nv, move, arc, from = 0, kind = SKIN, lip = CHROME, lining = LINING } = o, X = o.x ?? (() => 0), Y = o.y ?? (() => 0);
    const at = (u: number, v: number, d: number, e = 0): P3 => { const [a0, a1] = arc ? arc(v) : [0, TAU], a = mix(a0, a1, u), R = r(a, v, u) - d; return [X(v) + cos(a) * R, Y(v) + sin(a) * R, this.zH - t(a, v, u) - e]; };
    this.patch(na, nv, !arc, (u, v) => at(u, v, 0), kind, move, arc ? u => u : undefined);
    this.patch(na, this.lod(1, 2, 3, 4), !arc, (u, v) => at(u, 1, th * v, th * 0.5 * sin(PI * v)), lip, move);
    this.patch(na, max(2, round(nv * (1 - from))), !arc, (u, v) => at(u, mix(from, 1, v), th), lining, move);
    if (arc) for (const s of [0, 1]) this.patch(1, nv, false, (u, v) => at(s, v, th * u), lip, move);
  }
  hoop(R: number, t: number, w: number, kind: number, move: Move, x = 0, y = 0) { this.add(torus(R, w, this.lod(3, 4, 6, 8), this.lod(12, 22, 40, 56)), kind, move, M4.t(x, y, this.zH - t)); }
  /** Glowing disc at the bottom of a pipe (static, in the glow mesh the engine has anyway). */
  glow(r: number, x: number, y: number, t: number) { this.pb?.add('glow', new THREE.CircleGeometry(r, this.lod(10, 14, 24, 32)).rotateY(PI), M4.t(x, y, this.zH - t)); }
  /** Burner in the throat of an open duct: rings and spokes in front of the fire, another pattern on every racer. */
  burner(spokes: number, rings: number[]) {
    if (this.q < 3 || !this.pb) return; const z = this.zT - 0.05, r = this.rT; for (const k of rings) this.pb.add('dark', torus(r * k, r * 0.035, 5, 28), M4.t(0, 0, z));
    const a = rings[0], b = 1.04; for (let i = 0; i < spokes; i++) this.pb.add('dark', rbox(r * 0.05, r * (b - a), 0.05, 0.004), turned(0, i / spokes * TAU, -sin(i / spokes * TAU) * r * (a + b) / 2, cos(i / spokes * TAU) * r * (a + b) / 2, z));
  }
  /** Ring of hinged flaps: flat plates side by side, a dark seal under every joint, on Ultra a stiffener and a hinge on every back. */
  flaps(o: { n: number; r0: number; r1: number; L: number; sw: number; th: number; from?: number; belly?: number; /** share of its length the flap loses towards its edges */ point?: number; rib?: number; /** rad a flap winds from its hinge to its end */ tw?: number; /** share of its length one of its edges loses */ skew?: number; /** axis of this ring of flaps */ x?: number; y?: number }) {
    const { n, r0, r1, L, sw, th, from = 0, belly = 0.03, point = 0, rib = 0, tw = 0, skew = 0, x: X = 0, y: Y = 0 } = o, w = PI / n, h = w * 0.94, nv = this.lod(2, 3, 5, 7), R = (v: number) => mix(r0, r1, v) + belly * r0 * sin(PI * v), lean = atan2(r0 - r1, L); this.rings.push({ x: X, y: Y, r: r0 });
    for (let i = 0; i < n; i++) {
      const c = HALF + i / n * TAU, q = (v: number) => c + tw * v, move = this.swing(cos(c), sin(c), sw, L, from), lie = (v: number, up: number) => new THREE.Matrix4().makeRotationZ(q(v) - HALF).multiply(new THREE.Matrix4().makeRotationX(-lean)).setPosition(X + cos(q(v)) * (R(v) * cos(h) + up), Y + sin(q(v)) * (R(v) * cos(h) + up), this.zH - from - L * v);
      this.wall({ x: () => X, y: () => Y, arc: v => [q(v) - h, q(v) + h], r: (a, v) => R(v) * cos(h) / cos(a - q(v)), t: (_a, v, u) => from + L * v * (1 - point * abs(2 * u - 1) - skew * u), th, na: point || skew ? this.lod(2, 2, 4, 6) : this.lod(1, 2, 2, 4), nv: tw ? this.lod(3, 5, 9, 12) : nv, move });
      const d = c + w, a = (u: number, v: number) => d + tw * v + (u - 0.5) * w * 0.7; this.patch(1, tw ? this.lod(3, 5, 9, 12) : nv, false, (u, v) => { const k = R(v) - th * 1.3; return [X + cos(a(u, v)) * k, Y + sin(a(u, v)) * k, this.zH - from - L * v * (1 - point - skew) * 0.97]; }, DARK, this.swing(cos(d), sin(d), sw, L, from));
      if (this.q < 3) continue; const wide = r0 * h * 2;
      this.add(rbox(wide * 0.8, th * 1.9, L * 0.055, 0.004), DARK, move, lie(0.045, th * 0.7)); // hinge
      if (rib && !tw) { this.add(rbox(wide * rib, th * 1.1, L * 0.60, 0.005), SKIN, move, lie(0.47, th * 0.35)); for (const v of [0.24, 0.70]) this.add(rbox(wide * 0.72, th * 0.9, L * 0.030, 0.003), SKIN, move, lie(v, th * 0.3)); }
    }
  }
  /** Inside of such a nozzle: plates that narrow to the throat (`rt`, `tt` behind the hinge) and open again behind it. */
  throat(n: number, r0: number, rt: number, r1: number, tt: number, L: number, sw: number, X = 0, Y = 0) {
    const w = PI / n, h = w * 0.96;
    for (let i = 0; i < n; i++) {
      const c = HALF + (i + 0.5) / n * TAU, move = this.swing(cos(c), sin(c), sw, L), plate = (ra: number, rb: number, ta: number, tb: number, nv: number) => this.patch(this.lod(1, 1, 2, 3), nv, false, (u, v) => { const a = c + (2 * u - 1) * h, q = mix(ra, rb, v) * cos(h) / cos(a - c); return [X + cos(a) * q, Y + sin(a) * q, this.zH - mix(ta, tb, v)]; }, LINING, move);
      plate(r0, rt, 0, tt, this.lod(1, 1, 2, 3)); plate(rt, r1, tt, L, this.lod(1, 2, 3, 4));
    }
  }
  /** Stiffening ribs down the outside of a pipe. */
  ribs(n: number, R: (v: number) => number, L: number, v0: number, v1: number, w: number, move: Move, x: (v: number) => number = () => 0, y = 0) {
    if (this.q < 3) return; for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * TAU; this.pipe(Array.from({ length: 6 }, (_, j) => { const v = mix(v0, v1, j / 5); return V(x(v) + cos(a) * (R(v) + w * 0.35), y + sin(a) * (R(v) + w * 0.35), this.zH - L * v); }), w, SKIN, move, 4); }
  }
  /** Bulkhead that closes the engine, with a bolted rim. */
  dish(R: number) {
    const z = this.zH, d = this.len * 0.05, rest = this.still(this.len * 4); this.add(lathe(prof([[0, z - d * 0.4], [R * 0.86, z - d * 0.4, 1], [R * 0.89, z - d * 1.5], [R * 0.99, z - d * 1.5, 1], [R, z - d], [R, z + 0.08, 1]]), this.lod(18, 30, 52, 68), 0), DARK, rest);
    if (this.q >= 3) { const n = this.q === 4 ? 30 : 20; for (let i = 0; i < n; i++) { const a = i / n * TAU; this.add(cyl(0.0125, 0.0125, 0.02, 6).rotateX(HALF), CHROME, rest, M4.t(cos(a) * R * 0.94, sin(a) * R * 0.94, z - d * 1.5 - 0.008)); } }
  }
  /** One small de Laval bell with hoops and its own fire. */
  bell(x: number, y: number, r: number, l: number, move: Move, lit = true, lean = false) {
    const R = (v: number) => r * (0.52 + 0.48 * unit(v) ** 0.55);
    this.wall({ r: (_a, v) => R(v), t: (_a, v) => l * v, th: r * 0.06 + 0.006, na: lean ? 22 : this.lod(9, 16, 28, 36), nv: lean ? 5 : this.lod(2, 3, 6, 9), move, x: () => x, y: () => y, from: 0.06 });
    if (this.q >= 3) for (const v of lean ? [0.4] : [0.24, 0.46, 0.7]) this.add(torus(R(v) + r * 0.012, r * 0.03, lean ? 4 : 6, lean ? 22 : 36), v === 0.24 || v === 0.7 ? CHROME : COPPER, move, M4.t(x, y, this.zH - l * v));
    if (!lean) this.ribs(12, R, l, 0.1, 0.9, r * 0.022, move, () => x, y);
    if (lit) { this.glow(R(0.07) * 0.94, x, y, l * 0.07); if (this.q >= 3) { for (const k of lean ? [0.55] : [0.32, 0.68]) this.add(torus(r * 0.6 * k, r * 0.026, 4, lean ? 14 : 22), DARK, move, M4.t(x, y, this.zH - l * 0.1)); if (!lean) for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; this.add(rbox(r * 0.03, r * 0.42, 0.02, 0.003), DARK, move, turned(0, a, x - sin(a) * r * 0.4, y + cos(a) * r * 0.4, this.zH - l * 0.1)); } } }
  }
  pipe(path: THREE.Vector3[], w: number, kind: number, move: Move, sides = this.lod(4, 5, 8, 10)) { this.add(pipeOn(path, w, sides), kind, move); }
  build() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3));
    g.setAttribute('aPet', new THREE.Float32BufferAttribute(this.A, 3)); g.setAttribute('aPetMeta', new THREE.Float32BufferAttribute(this.M, 4)); g.userData.rings = this.rings; if (this.jets) g.userData.jets = this.jets; return g;
  }
}

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const turned = (rx: number, rz: number, x: number, y: number, z: number) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, 0, rz)).setPosition(x, y, z);
/** Small spindle in the middle of an open duct. */
const spindle = (s: Shop, r: number, t0: number, t1: number, kind = DARK) => s.add(lathe(prof([[0.004, s.zH - t1], [r * 0.4, s.zH - mix(t0, t1, 0.72)], [r * 0.8, s.zH - mix(t0, t1, 0.4)], [r, s.zH - mix(t0, t1, 0.12)], [r * 0.9, s.zH - t0]]), s.lod(8, 12, 22, 28), 0), kind, s.still(t1 * 1.6));

const FORMS: Record<NozzleForm, (s: Shop, n: number, turn: boolean) => void> = {
  plug(s) {
    const { rH, len } = s, L = len * 0.85, tip = len * 0.7 + rH * 2.5, R = rH * 0.7, k = s.lod(7, 11, 24, 34), body: [number, number][] = [];
    s.wall({ r: (_a, v) => rH * (1 - 0.12 * ease(v)), t: (_a, v) => L * v, th: rH * 0.05 + 0.008, na: s.lod(16, 30, 60, 76), nv: s.lod(2, 4, 8, 11), move: s.breathe(rH * 0.07, L), from: 0.1 });
    const at = (v: number) => R * (v < 0.3 ? mix(0.5, 1, sin(v / 0.3 * HALF)) : (1 - (v - 0.3) / 0.7) ** 1.5), T = (v: number) => mix(-0.2 * len, tip, v);
    for (let i = k; i >= 0; i--) body.push([max(0.007, at(i / k)), s.zH - T(i / k)]); // (from the tip forward: a lathe faces outward when z climbs)
    s.add(lathe(prof(body), s.lod(14, 24, 48, 60), 0), SKIN, s.still(tip * 1.1));
    if (s.q >= 2) for (const v of [0.42, 0.52, 0.61]) s.hoop(at(v) + 0.002, T(v), rH * 0.022, COPPER, s.still(tip));
    if (s.q >= 3) { s.hoop(rH * 1.005, L * 0.22, rH * 0.03, CHROME, s.still(L)); s.hoop(rH * 0.965, L * 0.55, rH * 0.022, CHROME, s.breathe(rH * 0.07, L)); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.3; s.add(rbox(0.018, rH * 0.32, len * 0.34, 0.004), DARK, s.still(L), turned(0, a - HALF, cos(a) * rH * 0.76, sin(a) * rH * 0.76, s.zH - len * 0.22)); } }
  },
  cluster(s, n) {
    const R = min(s.open * 0.97, s.rH * 1.05), k = sin(PI / n), rb = R * k / (1 + k) * 0.95, c = R - rb * 1.03, L = s.len * (n > 4 ? 1.3 : 1.65), lean = n > 4 && s.q === 3; s.dish(R); // (lean: seven bells an engine)
    for (let i = 0; i < n; i++) { const a = HALF + i / n * TAU, x = cos(a), y = sin(a); s.bell(x * c, y * c, rb, L, s.lean(x, y, max(0.004, min(s.rH * 0.05, (c - rb) * 0.3)), L), true, lean); }
    if (n > 4) s.bell(0, 0, (c - rb) * 0.93, L * 0.78, s.still(L), true, lean); else { spindle(s, R * 0.13, 0, L * 0.7, CHROME); }
    if (s.q >= 3) for (let i = 0; i < n; i++) { // feed lines between the bells
      const a = HALF + (i + 0.5) / n * TAU, q = n > 4 ? R * 0.72 : R * 0.7, p = (d: number, t: number) => V(cos(a + d) * q, sin(a + d) * q, s.zH - t); s.pipe([p(0, 0.01), p(0, L * 0.2), p(0.16, L * 0.32), p(0.3, L * 0.32)], R * 0.022, COPPER, s.still(L * 2)); }
  },
  lobes(s, n, star) {
    const { rH, len } = s, L = len * 1.4, amp = star ? 0.36 : 0.27, mean = min(0.84, s.open * 0.96 / rH / (1 + amp));
    const wave = (a: number) => { const p = (a - HALF) * n / TAU; return star ? 1 - 4 * abs(p + 0.5 - floor(p + 0.5) - 0.5) : cos(p * TAU); };
    const R = (a: number, v: number) => rH * mix(1, mean, ease(v)) * (1 + amp * v ** 1.25 * wave(a)), move = s.breathe(rH * 0.06, L), small = n > 5 && !star && s.q === 3; // (Sextant: six engines)
    s.wall({ r: R, t: (_a, v) => L * v, th: rH * 0.045 + 0.006, na: n * (small ? 8 : s.lod(4, 6, 12, 16)), nv: small ? 5 : s.lod(3, 4, 10, 14), move, from: 0.12 });
    if (s.q >= 3 && !small) for (let i = 0; i < n; i++) { const a = HALF + i / n * TAU; s.pipe(Array.from({ length: 8 }, (_, j) => { const v = 0.04 + j / 7 * 0.9, q = R(a, v) + rH * 0.012; return V(cos(a) * q, sin(a) * q, s.zH - L * v); }), rH * 0.018, CHROME, move); }
    if (!small) s.burner(star ? 5 : n, star ? [0.42] : [0.3, 0.66]); spindle(s, rH * (star ? 0.2 : 0.24), len * 0.1, L * (star ? 0.8 : 0.95), star ? CHROME : DARK);
  },
  horn(s) {
    const { rH } = s, R1 = min(s.open * 0.95, rH * 1.34), r0 = rH * 0.6, L = s.len * 1.5, R = (v: number) => (v < 0.24 ? mix(rH, r0, ease(v / 0.24)) : r0 + (R1 - r0) * ((v - 0.24) / 0.76) ** 2.3), move = s.breathe(rH * 0.03, L), small = s.q === 3;
    s.wall({ r: (_a, v) => R(v), t: (_a, v) => L * v, th: rH * 0.03 + 0.006, na: small ? 34 : s.lod(14, 16, 48, 60), nv: small ? 13 : s.lod(5, 5, 18, 26), move, from: 0.22, lip: CHROME, lining: SKIN });
    if (s.q >= 2) s.add(torus(R1 - rH * 0.01, rH * 0.045, s.lod(3, 3, 6, 8), small ? 34 : s.lod(12, 16, 40, 56)), SKIN, move, M4.t(0, 0, s.zH - L)); // (four engines)
    if (!small) { s.burner(4, [0.36, 0.7]); s.ribs(10, R, L, 0.42, 0.95, rH * 0.014, move); }
    if (s.q >= 3) for (const v of [0.24, 0.34]) s.add(torus(R(v) + rH * 0.012, rH * 0.032, 5, small ? 20 : 34), COPPER, move, M4.t(0, 0, s.zH - L * v));
  },
  scarf(s) {
    const { rH, len } = s, L = len * 1.1, cut = len * 0.68, move = s.breathe(rH * 0.06, L + cut), T = (a: number, v: number) => v * (L + cut * sin(a));
    s.wall({ r: (_a, v) => rH * (0.97 - 0.15 * ease(v)), t: T, th: rH * 0.055, na: s.lod(18, 30, 52, 76), nv: s.lod(3, 5, 9, 14), move, from: 0.1 });
    s.wall({ r: (_a, v) => rH * (1.07 - 0.06 * v), t: (a, v) => T(a, v) * 0.52, th: rH * 0.035, na: s.lod(18, 30, 52, 76), nv: s.lod(1, 2, 4, 6), move: s.still(L), kind: SKIN });
    if (s.q >= 2) { s.add(rbox(rH * 0.07, rH * 0.09, (L + cut) * 0.86, 0.01), CHROME, move, turned(-0.09, 0, 0, rH * 0.93, s.zH - (L + cut) * 0.47)); spindle(s, rH * 0.2, len * 0.05, len * 0.9); }
    s.burner(3, [0.34, 0.6, 0.86]);
    if (s.q >= 3) for (const v of [0.3, 0.62]) s.add(torus(rH * (0.915 - 0.15 * ease(v)), rH * 0.014, 5, 44), COPPER, move, M4.t(0, 0, s.zH - L * v * 0.5));
  },
  claw(s, n) {
    const { rH, len } = s, L = len * 2.05, half = PI / n * 0.8; s.bell(0, 0, rH * 0.7, len, s.breathe(rH * 0.05, len), false); s.hoop(rH * 0.97, 0, rH * 0.05, DARK, s.still(L)); s.burner(n * 2, [0.45]);
    for (let i = 0; i < n; i++) {
      const c = HALF + i / n * TAU, x = cos(c), y = sin(c), move = s.lean(x, y, rH * 0.17, L), w = (v: number) => half * (1 - 0.94 * v ** 1.6), R = (v: number, u: number) => rH * (mix(1, 0.34, v ** 1.9) + 0.17 * sin(PI * min(1, v * 1.12)) + 0.075 * (1 - abs(2 * u - 1)) * (1 - 0.6 * v));
      s.wall({ arc: v => [c - w(v), c + w(v)], r: (_a, v, u) => R(v, u), t: (_a, v) => L * v, th: rH * 0.06, na: s.lod(2, 4, 8, 12), nv: s.lod(5, 8, 18, 26), move, lip: CHROME });
      if (s.q >= 3) { // hinge block, ram and a row of vents down the back
        s.add(rbox(rH * 0.34, rH * 0.12, len * 0.2, 0.012), DARK, s.still(L), turned(0, c - HALF, x * rH * 1.05, y * rH * 1.05, s.zH + len * 0.02));
        for (const d of [-0.1, 0.1]) s.pipe([V(cos(c + d) * rH * 1.1, sin(c + d) * rH * 1.1, s.zH), V(cos(c + d * 0.7) * rH * 1.27, sin(c + d * 0.7) * rH * 1.27, s.zH - L * 0.26)], rH * 0.022, CHROME, move);
        for (let j = 0; j < 4; j++) { const v = 0.36 + j * 0.11, q = R(v, 0.5) + 0.004; s.add(rbox(rH * (0.17 - j * 0.025), rH * 0.02, len * 0.06, 0.003), COPPER, move, turned(0, c - HALF, x * q, y * q, s.zH - L * v)); }
      }
    }
  },
  grille(s, n, hex) {
    const { rH, len } = s, L = len * 1.1, Ri = rH * 0.87, rest = s.still(L * 1.25);
    s.wall({ r: (_a, v) => rH * (1 - 0.06 * ease(v)), t: (_a, v) => L * v, th: rH * 0.06, na: s.lod(18, 30, 56, 72), nv: s.lod(2, 3, 6, 8), move: rest, from: 0.1 });
    if (s.q >= 3) for (const v of [0.2, 0.55]) s.hoop(rH * (1 - 0.06 * ease(v)) + 0.004, L * v, rH * 0.026, CHROME, rest);
    if (hex) { // honeycomb: every wall once
      const e = Ri / (n * 1.62), seen = new Set<string>(), h = len * 0.34;
      for (let a = -n * 2; a <= n * 2; a++) for (let b = -n * 2; b <= n * 2; b++) {
        const cx = e * sqrt(3) * (a + b / 2), cy = e * 1.5 * b; if (hypot(cx, cy) > Ri - e * 0.55) continue;
        for (let k = 0; k < 6; k++) { const an = k / 6 * TAU, mx = cx + cos(an) * e * sqrt(3) / 2, my = cy + sin(an) * e * sqrt(3) / 2, key = `${round(mx * 500)}/${round(my * 500)}`; if (seen.has(key)) continue; seen.add(key); s.add(rbox(e * 0.98, rH * 0.026, h, 0.003), SKIN, rest, turned(0, an + HALF, mx, my, s.zH - L * 0.78)); }
      }
      return;
    }
    for (let i = 0; i < n; i++) { const y = Ri * (-0.86 + 1.72 * (i + 0.5) / n), w = 2 * sqrt(Ri * Ri - y * y) * 0.985; s.add(rbox(w, rH * 0.034, len * 0.46, 0.008, s.q >= 3 ? 2 : 1), SKIN, rest, turned(-0.42 * y / Ri, 0, 0, y, s.zH - L * 0.74)); if (s.q >= 3) s.add(cyl(rH * 0.02, rH * 0.02, w, 7).rotateZ(HALF), CHROME, rest, M4.t(0, y, s.zH - L * 0.74 - len * 0.235)); }
    for (const x of [-0.36, 0.36]) s.add(rbox(rH * 0.045, Ri * 1.84, len * 0.1, 0.006), DARK, rest, M4.t(x * rH, 0, s.zH - L * 0.62));
  },
  box(s) {
    const { rH, len } = s, a = rH * 0.8, L = len * 0.85, Lp = len * 1.5, zP = L * 0.92, slope = atan2(a * 0.4, Lp), rest = s.still(L + Lp);
    s.wall({ r: (t, v) => { const p = mix(2, 11, ease(v * 1.5)); return mix(rH, a, ease(v * 1.35)) / (abs(cos(t)) ** p + abs(sin(t)) ** p) ** (1 / p); }, t: (_a, v) => L * v, th: rH * 0.055, na: s.lod(20, 36, 72, 96), nv: s.lod(3, 5, 10, 14), move: rest, from: 0.1 });
    s.burner(4, [0.3, 0.62]);
    for (const x of [-1, 1]) { s.add(rbox(rH * 0.075, a * 1.72, len * 1.2, 0.014), SKIN, rest, M4.t(x * a * 0.99, 0, s.zH - L - len * 0.52)); if (s.q >= 3) for (let i = 0; i < 4; i++) s.add(rbox(rH * 0.05, rH * 0.05, len * 1.05, 0.008), DARK, rest, M4.t(x * a * 1.05, a * (-0.6 + i * 0.4), s.zH - L - len * 0.5)); }
    for (const y of [-1, 1]) {
      const move = s.lean(0, y, rH * 0.17, Lp, zP), at = (dy: number, dz: number, x = 0) => new THREE.Matrix4().makeRotationX(-y * slope).setPosition(x, y * (a * 0.97 - a * 0.4 * (dz / Lp) + dy), s.zH - zP - dz);
      s.add(rbox(a * 1.84, rH * 0.085, Lp, 0.016), SKIN, move, at(0, Lp * 0.5));
      if (s.q >= 2) { s.add(cyl(rH * 0.065, rH * 0.065, a * 2.02, s.lod(6, 8, 14, 18)).rotateZ(HALF), CHROME, rest, M4.t(0, y * a * 0.98, s.zH - zP)); for (let i = 0; i < 5; i++) s.add(rbox(rH * 0.04, rH * 0.075, Lp * 0.88, 0.008), DARK, move, at(rH * 0.075, Lp * 0.52, a * (-0.8 + i * 0.4))); }
      if (s.q >= 3) for (const x of [-0.6, 0.6]) { s.pipe([V(x * a, y * a * 1.2, s.zH - len * 0.1), V(x * a, y * a * 1.13, s.zH - zP - Lp * 0.42)], rH * 0.03, CHROME, move); s.pipe([V(x * a, y * a * 1.21, s.zH + len * 0.06), V(x * a, y * a * 1.18, s.zH - len * 0.5)], rH * 0.05, DARK, rest); }
    }
  },
  split(s) {
    const { rH, len } = s, R = min(s.open * 0.98, rH * 1.8), rp = R * 0.42, L = len * 1.55, cut = len * 0.62, x0 = max(rH * 0.46, rp * 0.74 + 0.065); s.dish(min(s.open * 0.96, max(rH * 1.01, x0 + rp * 0.8)));
    for (const d of [-1, 1]) {
      const move = s.lean(d, 0, rH * 0.07, L), x = (v: number) => d * mix(x0, max(x0, R - rp), ease(v)), r = (v: number) => rp * mix(0.74, 1, ease(v * 1.5));
      s.wall({ r: (_a, v) => r(v), t: (a, v) => v * (L + cut * d * cos(a)), th: rp * 0.075, na: s.lod(12, 20, 40, 52), nv: s.lod(4, 7, 16, 22), move, x, from: 0.06 }); s.ribs(12, r, L, 0.16, 0.6, rp * 0.02, move, x); s.glow(rp * 0.66, d * x0, 0, len * 0.1);
      if (s.q >= 3) for (const v of [0.12, 0.3, 0.42]) s.hoop(r(v) + 0.004, L * v, rp * 0.05, v === 0.3 ? COPPER : CHROME, move, x(v));
    }
    s.add(rbox(rH * 0.95, rH * 0.09, len * 0.85, 0.014), DARK, s.still(L), M4.t(0, 0, s.zH - len * 0.45)); if (s.q >= 2) for (const y of [-1, 1]) s.pipe([V(0, y * rH * 0.62, s.zH), V(0, y * rH * 0.3, s.zH - len * 0.55), V(0, y * rH * 0.1, s.zH - len * 0.95)], rH * 0.04, COPPER, s.still(L));
  },
  stack(s, n) {
    const { rH, len } = s, step = len * (n > 3 ? 0.46 : 0.58), all = step * (n + 0.5);
    for (let i = 0; i < n; i++) {
      const R = rH * (1.0 - i * (n > 3 ? 0.155 : 0.19)), t0 = i ? i * step - len * 0.16 : 0, l = step * 1.34, move = s.breathe(rH * 0.03 * i, all);
      s.wall({ r: (_a, v) => R * (1 - 0.05 * v + 0.035 * sin(PI * v)), t: (_a, v) => t0 + l * v, th: rH * 0.045, na: s.lod(16, 28, 54, 70), nv: s.lod(2, 3, 6, 9), move, from: 0 });
      if (i < n - 1) s.add(torus(R * 0.86, rH * 0.03, s.lod(3, 4, 6, 8), s.lod(14, 24, 44, 56)), COPPER, move, M4.t(0, 0, s.zH - t0 - l * 0.8)); // the light in the gap
      if (s.q >= 3) { s.add(torus(R + 0.004, rH * 0.02, 5, 48), CHROME, move, M4.t(0, 0, s.zH - t0 - l * 0.3)); for (let k = 0; k < 8; k++) { const a = (k + 0.5 * (i % 2)) / 8 * TAU; s.add(rbox(rH * 0.1, rH * 0.045, l * 0.5, 0.008), DARK, move, turned(0, a - HALF, cos(a) * R * 1.015, sin(a) * R * 1.015, s.zH - t0 - l * 0.6)); } }
    }
    s.burner(8, [0.52]); spindle(s, rH * 0.2, 0, len * 1.1);
  },
  ring(s) {
    const { rH, len } = s, R = min(s.open * 0.94, rH * 1.55), c = len * 0.95, t0 = len * 0.62, L = t0 + c, inner = s.breathe(rH * 0.05, len * 1.15), rest = s.still(L);
    s.wall({ r: (_a, v) => rH * mix(0.98, 0.6, ease(v)), t: (_a, v) => len * 1.15 * v, th: rH * 0.05, na: s.lod(14, 24, 48, 60), nv: s.lod(3, 5, 10, 14), move: inner, from: 0.1 });
    const foil = (k: number) => 2.6 * (0.2969 * sqrt(k) - 0.126 * k - 0.3516 * k * k + 0.2843 * k ** 3 - 0.1036 * k ** 4);
    s.patch(s.lod(18, 30, 60, 76), s.lod(6, 10, 22, 30), true, (u, v) => { const k = 0.5 * (1 - cos(TAU * v)), h = rH * 0.17 * foil(k) * (v < 0.5 ? 1 : -0.7), a = u * TAU, q = R - 0.05 * rH + h; return [cos(a) * q, sin(a) * q, s.zH - t0 - c * k]; }, SKIN, rest);
    for (let i = 0; i < 5; i++) { const a = HALF + i / 5 * TAU, r0 = rH * 0.72, m = (r0 + R) / 2; s.add(rbox(rH * 0.045, R - r0, c * 0.4, 0.008), i ? CHROME : COPPER, rest, turned(-0.3, a - HALF, cos(a) * m, sin(a) * m, s.zH - t0 - c * 0.38)); }
    if (s.q >= 2) s.hoop(R - rH * 0.13, t0 + c * 0.5, rH * 0.018, COPPER, rest); spindle(s, rH * 0.2, 0, len * 1.25, CHROME); s.burner(5, [0.44]);
    if (s.q >= 3) for (let i = 0; i < 20; i++) { const a = (i + 0.5) / 20 * TAU, q = R + rH * 0.055; s.add(rbox(rH * 0.02, rH * 0.018, c * 0.5, 0.003), CHROME, rest, turned(0.04, a - HALF, cos(a) * q, sin(a) * q, s.zH - t0 - c * 0.42)); }
  },
  cage(s, n) {
    const { rH, len } = s, L = len * 2, R = (v: number) => rH * (0.95 + 0.13 * sin(PI * v * 0.95) - 0.4 * v * v), move = s.breathe(rH * 0.09, L);
    for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * TAU; s.pipe(Array.from({ length: s.lod(5, 8, 14, 18) }, (_, j, ) => { const v = j / (s.lod(5, 8, 14, 18) - 1); return V(cos(a) * R(v), sin(a) * R(v), s.zH - L * v); }), rH * 0.042, SKIN, move); if (s.q >= 3) for (const v of [0.26, 0.5, 0.74]) s.add(cyl(rH * 0.062, rH * 0.062, len * 0.12, 8).rotateX(HALF), DARK, move, M4.t(cos(a) * R(v), sin(a) * R(v), s.zH - L * v)); }
    for (const v of [0.26, 0.5, 0.74]) for (const d of s.q >= 2 ? [-0.035, 0.035] : [0]) s.hoop(R(v) - rH * 0.075, L * (v + d), rH * 0.038, COPPER, move);
    s.wall({ r: () => R(1) + rH * 0.03, t: (_a, v) => L * mix(0.95, 1.05, v), th: rH * 0.07, na: s.lod(14, 24, 44, 56), nv: 2, move }); spindle(s, rH * 0.17, 0, L * 0.72, CHROME);
  },
  rift(s) {
    const { rH, len } = s, D = len * 1.15, g = rH * 0.1, nv = s.lod(4, 7, 16, 22), F = 2.6;
    const zig = (y: number) => { const p = y * F + 0.25; return rH * 0.15 * (1 - 4 * abs(p - floor(p) - 0.5)) * (1 - 0.35 * abs(y)); };
    // rows of the net run through every corner of the crack, otherwise its edge would cut them off
    const ys = [-0.996]; for (let k = -5; k <= 6; k++) { const y = (k * 0.5 - 0.25) / F; if (abs(y) < 0.96) ys.push(y); } ys.push(0.996);
    const m = s.lod(1, 2, 4, 5), Y: number[] = []; for (let i = 0; i < ys.length - 1; i++) for (let j = 0; j < m; j++) Y.push(mix(ys[i], ys[i + 1], j / m)); Y.push(0.996); const nu = Y.length - 1;
    for (const d of [-1, 1]) {
      const move: Move = (x, _y, z) => { const w = 1 - unit(abs(x) / rH); return [d, 0, rH * 0.045 * w * w, unit((s.zH - z) / (D * 1.1))]; };
      const at = (i: number, v: number, e = 0): P3 => { const y = Y[i], x = mix(d * rH * sqrt(1 - y * y), zig(y) + d * g, v), h = sqrt(max(0, 1 - (x * x) / (rH * rH) - y * y)), ledge = s.q >= 3 ? 0.035 * len * (floor(h * 4.999) / 4 - h) : 0; return [x, y * rH, s.zH - D * h * 0.82 - ledge + e]; };
      const row = (u: number) => { const i = round(u * nu); return d > 0 ? i : nu - i; };
      s.patch(nu, nv, false, (u, v) => at(row(u), v), SKIN, move); s.patch(nu, 2, false, (u, v) => at(row(u), 1, v * len * 0.4), COPPER, move); // (dome and the lit flank of the crack)
      if (s.q >= 2) s.pipe(Y.map((_, i) => { const p = at(i, 1); return V(p[0] + d * rH * 0.022, p[1], p[2] - 0.004); }), rH * 0.018, CHROME, move);
    }
    s.glow(rH * 0.9, 0, 0, -0.02); s.hoop(rH * 1.0, 0.0, rH * 0.045, DARK, s.still(D * 4)); if (s.q >= 3) for (let i = 0; i < 16; i++) { const a = (i + 0.5) / 16 * TAU; s.add(rbox(rH * 0.12, rH * 0.05, len * 0.16, 0.008), CHROME, s.still(D * 4), turned(0, a - HALF, cos(a) * rH * 1.03, sin(a) * rH * 1.03, s.zH - len * 0.02)); }
  },
  jaws(s, _n, side) {
    const { rH, len } = s, L = len * (side ? 2.1 : 1.75), base = side ? 0 : HALF, half = HALF - 0.2, small = s.q === 3 && !side, R = (v: number) => rH * (1.05 - 0.45 * v ** 2.1); s.bell(0, 0, rH * 0.74, len * 0.95, s.breathe(rH * 0.04, len), false, small); if (!small) s.burner(6, [0.3, 0.72]);
    for (const d of [0, PI]) {
      const c = base + d, x = cos(c), y = sin(c), move = s.lean(x, y, rH * 0.1, L), w = (v: number) => half * (1 - (side ? 0.55 * v ** 2.4 : 0.06 * v));
      s.wall({ arc: v => [c - w(v), c + w(v)], r: (_a, v) => R(v), t: (_a, v, u) => L * v * (side ? 1 : 1 - 0.13 * (2 * u - 1) ** 2), th: rH * 0.065, na: small ? 9 : s.lod(5, 9, 20, 28), nv: small ? 8 : s.lod(4, 7, 16, 22), move });
      if (s.q >= 2) for (const v of small ? [0.3, 0.66] : [0.22, 0.45, 0.68]) s.add(torus(R(v) + rH * 0.012, rH * 0.03, 4, small ? 10 : s.lod(6, 9, 18, 24), w(v) * 1.9).rotateZ(c - w(v) * 0.95), v === 0.45 ? COPPER : DARK, move, M4.t(0, 0, s.zH - L * v));
      const hx = cos(c + HALF), hy = sin(c + HALF); s.add(cyl(rH * 0.17, rH * 0.17, rH * 0.1, s.lod(8, 10, small ? 12 : 20, 26)), DARK, s.still(L), turned(0, c, hx * rH * 1.03, hy * rH * 1.03, s.zH - len * 0.12)); if (s.q >= 3) s.add(cyl(rH * 0.08, rH * 0.08, rH * 0.13, 8), CHROME, s.still(L), turned(0, c, hx * rH * 1.04, hy * rH * 1.04, s.zH - len * 0.12));
      if (s.q >= 3) s.pipe([V(x * rH * 1.13, y * rH * 1.13, s.zH + len * 0.06), V(x * rH * 1.12, y * rH * 1.12, s.zH - L * 0.4)], rH * 0.032, CHROME, move);
    }
  },
  swirl(s, n) {
    const { rH, len } = s, L = len * 1.75, w = TAU / n, top = min(s.open * 0.97, rH * 1.26), move = s.breathe(rH * 0.07, L); s.hoop(rH * 0.99, 0, rH * 0.045, DARK, s.still(L));
    // each blade leaves the rim, winds a quarter turn and lifts one edge clear of its neighbour, so that light falls through between them
    for (let i = 0; i < n; i++) s.wall({ arc: v => { const c = i * w + 1.45 * v ** 1.2; return [c - w * mix(0.44, 0.2, v), c + w * mix(0.44, 0.3, v)]; }, r: (_a, v, u) => mix(rH, top * 0.8, ease(v)) + (top - rH * 0.8) * 0.62 * (u - 0.3) * sin(PI * min(1, v * 0.75 + 0.1)), t: (_a, v, u) => L * v * (1 - 0.2 * u), th: rH * 0.04, na: s.lod(2, 3, 7, 9), nv: s.lod(5, 8, 20, 28), move });
    s.wall({ r: (_a, v) => rH * mix(0.82, 0.5, ease(v)), t: (_a, v) => L * 0.5 * v, th: rH * 0.04, na: s.lod(12, 20, 40, 52), nv: s.lod(2, 3, 7, 10), move: s.still(L), from: 0.1 });
    if (s.q >= 2) s.hoop(rH * 0.62, L * 0.32, rH * 0.03, COPPER, s.still(L)); s.burner(n, [0.4]); spindle(s, rH * 0.17, 0, L * 0.7);
  },
  kragen(s, n) {
    const { rH } = s, R0 = min(s.open * 0.97, rH * 1.15), L = R0 * 0.64, R1 = R0 * 0.83, th = R0 * 0.052, sw = R0 * 0.10, rest = s.still(L * 4);
    s.wall({ r: (_a, v) => R0 * (1.10 - 0.05 * v), t: (_a, v) => R0 * mix(-0.20, 0.07, v), th: th * 1.5, na: s.lod(14, 24, 48, 60), nv: s.lod(1, 1, 2, 3), move: rest }); s.flaps({ n, r0: R0, r1: R1, L, sw, th, belly: 0.02, rib: 0.62 });
    s.throat(n, rH * 0.96, R0 * 0.64, R1 - th * 1.35, L * 0.42, L * 0.97, sw); s.burner(4, [0.30, 0.56, 0.82]); spindle(s, rH * 0.34, -0.04, L * 0.9); if (s.q < 2) return;
    for (const t of [-0.19, 0.05]) s.hoop(R0 * 1.085, R0 * t, R0 * 0.032, t < 0 ? DARK : CHROME, rest); if (s.q < 3) return;
    for (let i = 0; i < n; i++) for (const d of [-0.5, 0.5]) { // two jacks push every flap, a block on its back takes them
      const c = HALF + (i + d * 0.5) / n * TAU, b = HALF + i / n * TAU, move = s.swing(cos(b), sin(b), sw, L), at = (r: number, t: number) => V(cos(c) * r, sin(c) * r, s.zH - t), q = mix(R0, R1, 0.6) * cos(PI / n * 0.94) / cos(c - b) + th * 1.5;
      s.pipe([at(R0 * 1.13, -R0 * 0.12), at(mix(R0 * 1.13, q, 0.5), L * 0.26)], R0 * 0.030, DARK, move, 7); s.pipe([at(mix(R0 * 1.13, q, 0.5), L * 0.26), at(q, L * 0.60)], R0 * 0.017, CHROME, move, 6); s.add(rbox(R0 * 0.085, th * 1.8, L * 0.10, 0.005), COPPER, move, turned(0, c - HALF, cos(c) * q, sin(c) * q, s.zH - L * 0.61));
    }
  },
  delta(s, n) {
    const { rH } = s, R0 = min(s.open * 0.97, rH * 1.16), L = R0 * (n > 3 ? 0.94 : 1.42), H = R0 * (n > 3 ? 0.68 : 0.52), th = R0 * 0.046, sw = R0 * 0.10, rest = s.still(L * 3), wide = PI / n;
    s.rings.push({ x: 0, y: 0, r: R0 });
    // distance of a flap from the axis: an arc at the hinge, a straight edge at the end, rounded off towards the corner
    const flat = (d: number) => H / max(cos(d), 0.56), R = (d: number, v: number) => mix(R0, flat(d), ease(v)), half = (v: number) => mix(wide * 0.97, wide * 0.80, ease(v));
    for (let i = 0; i < n; i++) {
      const c = -HALF + i / n * TAU, e = c + wide, move = s.swing(cos(c), sin(c), sw, L), corner = s.swing(cos(e), sin(e), sw * 0.9, L);
      s.wall({ arc: v => [c - half(v), c + half(v)], r: (a, v) => R(a - c, v), t: (_a, v, u) => L * v * (1 - 0.09 * (2 * u - 1) ** 2), th, na: s.lod(3, 5, 10, 16), nv: s.lod(3, 4, 9, 12), move });
      s.wall({ arc: v => [e - mix(0.10, 0.30, ease(v)), e + mix(0.10, 0.30, ease(v))], r: (a, v) => R(wide - abs(a - e), v) - th * 1.5, t: (_a, v, u) => L * (0.90 + 0.08 * (1 - abs(2 * u - 1))) * v, th: th * 0.6, na: s.lod(2, 2, 4, 6), nv: s.lod(3, 4, 8, 10), move: corner, kind: COPPER });
      if (s.q < 3) continue;
      const at = (d: number, v: number, up = 0) => { const q = R(d, v) + up; return V(cos(c + d) * q, sin(c + d) * q, s.zH - L * v); };
      for (const d of [-0.52, 0, 0.52]) { s.pipe([0.08, 0.24, 0.40, 0.56, 0.72, d ? 0.80 : 0.90].map(v => at(d * (1 - 0.12 * v), v, th * 0.45)), R0 * 0.026, SKIN, move, 6); } // ribs
      for (const d of [-0.26, 0.26]) { // two rams work every flap
        s.pipe([at(d, -0.05, R0 * 0.07), at(d, 0.16, R0 * 0.055)], R0 * 0.034, DARK, move, 8); s.pipe([at(d, 0.16, R0 * 0.055), at(d, 0.38, R0 * 0.03)], R0 * 0.018, CHROME, move, 6);
        s.add(rbox(R0 * 0.11, th * 1.7, L * 0.06, 0.004), DARK, move, turned(0, c + d - HALF, cos(c + d) * (R(d, 0.39) + th * 0.5), sin(c + d) * (R(d, 0.39) + th * 0.5), s.zH - L * 0.39));
      }
      for (let j = 0; j < 3; j++) { const v = 0.52 + j * 0.09, q = R(0.27, v) + th * 0.12; for (const d of [-0.27, 0.27]) s.add(rbox(R0 * 0.20, th * 0.5, L * 0.030, 0.003), COPPER, move, turned(0, c + d - HALF, cos(c + d) * q, sin(c + d) * q, s.zH - L * v)); } // slots of the cooling film
    }
    s.throat(6, rH * 0.95, R0 * 0.50, H * 0.90, L * 0.44, L * 0.78, sw * 0.5); s.burner(6, [0.26, 0.62]); spindle(s, rH * 0.16, -0.04, L * 0.42);
    s.wall({ r: (_a, v) => R0 * (1.07 - 0.02 * v), t: (_a, v) => R0 * mix(-0.16, 0.05, v), th: th * 1.3, na: s.lod(14, 24, 48, 60), nv: s.lod(1, 1, 2, 3), move: rest }); if (s.q >= 2) s.hoop(R0 * 1.062, R0 * 0.03, R0 * 0.024, CHROME, rest);
  },
  gimbal(s, n) {
    const { rH } = s, R0 = min(s.open * 0.98, rH * 1.24), B = R0 * 1.02, t0 = R0 * 0.34, r0 = R0 * 0.845, r1 = R0 * 0.62, L = R0 * 1.02, from = R0 * 0.80, th = R0 * 0.036, sw = R0 * 0.10, rest = s.still(R0 * 4);
    // the ball: an outer shell that stands still, an inner one that carries the flaps; both are cut out of a sphere round one point
    const ball = (q: number, a0: number, a1: number) => ({ r: (_a: number, v: number) => q * cos(mix(a0, a1, v)), t: (_a: number, v: number) => t0 + q * sin(mix(a0, a1, v)) });
    s.wall({ ...ball(B, -0.62, 0.10), th: th * 1.5, na: s.lod(14, 24, 48, 60), nv: s.lod(2, 3, 7, 9), move: rest, kind: DARK }); s.wall({ ...ball(B * 0.945, -0.10, 0.45), th: th * 1.2, na: s.lod(14, 24, 48, 60), nv: s.lod(2, 3, 7, 9), move: rest, lining: DARK });
    s.flaps({ n, r0, r1, L, from, sw, th, belly: 0.05, rib: 0.42 }); s.throat(n, rH * 0.92, R0 * 0.47, r1 - th * 1.35, from + L * 0.34, from + L * 0.97, sw); s.burner(5, [0.34, 0.70]); spindle(s, rH * 0.2, -0.04, from * 0.9); if (s.q < 2) return;
    s.hoop(B * 0.995, t0 + B * 0.10, R0 * 0.026, CHROME, rest); s.hoop(r0 * 1.02, from - R0 * 0.015, R0 * 0.028, COPPER, rest); if (s.q < 3) return;
    for (const a of [-0.44, -0.16]) s.hoop(B * cos(a) * 1.002, t0 + B * sin(a), R0 * 0.014, SKIN, rest); // beads on the outer shell, its bolts between them
    for (let i = 0; i < 20; i++) { const c = (i + 0.5) / 20 * TAU, q = B * cos(-0.30) * 1.006; s.add(rbox(R0 * 0.05, R0 * 0.022, R0 * 0.05, 0.004), CHROME, rest, turned(0, c - HALF, cos(c) * q, sin(c) * q, s.zH - t0 - B * sin(-0.30))); }
    for (let i = 0; i < 4; i++) { // four rams swing it, their blocks sit on the outer shell
      const c = HALF / 2 + i * HALF, at = (r: number, t: number) => V(cos(c) * r, sin(c) * r, s.zH - t);
      s.add(rbox(R0 * 0.17, R0 * 0.13, R0 * 0.20, 0.008), DARK, rest, turned(0, c - HALF, cos(c) * B * 1.02, sin(c) * B * 1.02, s.zH - t0 + R0 * 0.18)); s.pipe([at(B * 1.06, t0 - R0 * 0.10), at(B * 1.04, t0 + R0 * 0.20)], R0 * 0.034, DARK, rest, 8); s.pipe([at(B * 1.04, t0 + R0 * 0.20), at(r0 * 1.07, from + R0 * 0.02)], R0 * 0.019, CHROME, rest, 7);
    }
    for (let i = 0; i < n; i++) { const c = HALF + i / n * TAU, q = mix(r0, r1, 0.5) * cos(PI / n * 0.94) + th * 1.6, move = s.swing(cos(c), sin(c), sw, L, from); s.pipe([V(cos(c) * r0 * 1.06, sin(c) * r0 * 1.06, s.zH - from), V(cos(c) * q, sin(c) * q, s.zH - from - L * 0.5)], R0 * 0.014, CHROME, move, 6); }
  },
  kranz(s, n) {
    const { rH } = s, W = min(s.open * 0.96, rH * 1.50), R0 = min(W * 0.76, rH * 1.04), L = R0 * 1.62, R1 = R0 * 0.70, th = R0 * 0.042, sw = R0 * 0.09, t0 = L * 0.50, c = L * 0.60, rest = s.still(L * 3);
    s.flaps({ n, r0: R0, r1: R1, L, sw, th, belly: 0.045, rib: 0.30, point: 0.05 }); s.throat(n, rH * 0.94, R0 * 0.50, R1 - th * 1.35, L * 0.36, L * 0.84, sw); s.burner(5, [0.34, 0.70]); spindle(s, rH * 0.18, -0.04, L * 0.34);
    const foil = (k: number) => 2.6 * (0.2969 * sqrt(k) - 0.126 * k - 0.3516 * k * k + 0.2843 * k ** 3 - 0.1036 * k ** 4);
    s.patch(s.lod(18, 30, 60, 76), s.lod(6, 10, 20, 28), true, (u, v) => { const k = 0.5 * (1 - cos(TAU * v)), h = W * 0.115 * foil(k) * (v < 0.5 ? 1 : -0.8), a = u * TAU, q = W * 0.955 + h; return [cos(a) * q, sin(a) * q, s.zH - t0 - c * k]; }, SKIN, rest);
    s.wall({ r: (_a, v) => R0 * (1.10 - 0.03 * v), t: (_a, v) => R0 * mix(-0.20, 0.05, v), th: th * 1.4, na: s.lod(14, 24, 48, 60), nv: s.lod(1, 1, 2, 3), move: rest }); if (s.q < 2) return;
    for (const v of [0.34, 0.52, 0.70]) s.hoop(W * (0.99 + 0.045 * sin(PI * v)), t0 + c * v, R0 * 0.018, COPPER, rest);
    for (let i = 0; i < 6; i++) { // long struts carry the ring, the flaps move freely inside it
      const a = HALF + (i + 0.5) / 6 * TAU, p = (q: number, t: number) => V(cos(a) * q, sin(a) * q, s.zH - t); s.pipe([p(R0 * 1.08, -R0 * 0.14), p(R0 * 1.16, L * 0.16), p(W * 0.965, t0 + c * 0.22)], R0 * 0.030, CHROME, rest, 8);
      if (s.q >= 3) { s.add(rbox(R0 * 0.13, R0 * 0.07, c * 0.30, 0.004), DARK, rest, turned(0, a - HALF, cos(a) * W * 0.95, sin(a) * W * 0.95, s.zH - t0 - c * 0.28)); s.add(rbox(R0 * 0.12, R0 * 0.08, R0 * 0.14, 0.004), DARK, rest, turned(0, a - HALF, cos(a) * R0 * 1.09, sin(a) * R0 * 1.09, s.zH + R0 * 0.10)); }
    }
  },
  falten(s, n) {
    const { rH } = s, R0 = min(s.open * 0.97, rH * 1.16), L = R0 * 1.20, R1 = R0 * 0.95, th = R0 * 0.044, sw = R0 * 0.11, wide = PI / n, k = 4, rest = s.still(L * 3);
    s.rings.push({ x: 0, y: 0, r: R0 });
    const R = (v: number) => mix(R0, R1, v) + R0 * 0.055 * sin(PI * v), half = (v: number) => wide * mix(0.66, 0.50, ease(v)), fold = (u: number) => 1 - abs((u * k) % 1 * 2 - 1);
    for (let i = 0; i < n; i++) {
      const c = -HALF + i / n * TAU, e = c + wide, move = s.swing(cos(c), sin(c), sw, L), bend = s.swing(cos(e), sin(e), sw * 0.86, L);
      // a flap, drawn down to a tip like the scoops in front of it
      s.wall({ arc: v => [c - half(v), c + half(v)], r: (_a, v) => R(v), t: (_a, v, u) => L * v * (1.06 - 0.20 * (2 * u - 1) ** 2), th, na: s.lod(3, 5, 10, 16), nv: s.lod(3, 4, 9, 12), move });
      s.wall({ arc: v => [c + half(v) * 0.97, c + 2 * wide - half(v) * 0.97], r: (_a, v, u) => R(v) - th * 0.9 - R0 * mix(0.015, 0.19, v) * fold(u), t: (_a, v, u) => L * v * (0.86 - 0.06 * (1 - abs(2 * u - 1))), th: th * 0.42, na: s.lod(4, 8, 8, 16), nv: s.lod(2, 3, 6, 9), move: bend, kind: COPPER });
      if (s.q < 3) continue;
      const at = (d: number, v: number, up = 0) => { const q = R(v) + up; return V(cos(c + d) * q, sin(c + d) * q, s.zH - L * v); };
      for (const d of [-0.56, 0, 0.56]) s.pipe([0.06, 0.24, 0.42, 0.60, d ? 0.76 : 0.94].map(v => at(d * half(v), v, th * 0.5)), R0 * 0.024, SKIN, move, 6); // ribs
      for (const d of [-0.28, 0.28]) { // two rams work every flap
        s.pipe([at(d * half(0), -0.06, R0 * 0.07), at(d * half(0.16), 0.16, R0 * 0.055)], R0 * 0.034, DARK, move, 8); s.pipe([at(d * half(0.16), 0.16, R0 * 0.055), at(d * half(0.4), 0.40, R0 * 0.03)], R0 * 0.018, CHROME, move, 6);
        s.add(rbox(R0 * 0.10, th * 1.7, L * 0.06, 0.004), DARK, move, turned(0, c + d * half(0.4) - HALF, cos(c + d * half(0.4)) * (R(0.41) + th * 0.5), sin(c + d * half(0.4)) * (R(0.41) + th * 0.5), s.zH - L * 0.41));
      }
      for (const v of [0.30, 0.62]) s.pipe(Array.from({ length: 2 * k + 1 }, (_, j) => { const u = j / (2 * k), a = mix(c + half(v) * 0.99, c + 2 * wide - half(v) * 0.99, u), q = R(v) - th * 0.5 - R0 * mix(0.015, 0.19, v) * fold(u); return V(cos(a) * q, sin(a) * q, s.zH - L * 0.84 * v); }), R0 * 0.0095, CHROME, bend, 5); // springs that lay the pleats
    }
    s.throat(n * 2, rH * 0.95, R0 * 0.49, R0 * 0.77, L * 0.42, L * 0.80, sw * 0.6); s.burner(5, [0.30, 0.68]); spindle(s, rH * 0.18, -0.04, L * 0.40);
    s.wall({ r: (_a, v) => R0 * (1.07 - 0.02 * v), t: (_a, v) => R0 * mix(-0.16, 0.05, v), th: th * 1.3, na: s.lod(14, 24, 48, 60), nv: s.lod(1, 1, 2, 3), move: rest }); if (s.q >= 2) s.hoop(R0 * 1.062, R0 * 0.03, R0 * 0.024, CHROME, rest);
  },
  glieder(s, all) {
    const { rH } = s, n = s.q >= 3 ? all : round(all * 0.7), R0 = min(s.open * 0.97, rH * 1.16), l = R0 * 0.62, th = R0 * 0.036, rest = s.still(R0 * 4);
    // where a wreath starts, its radius at the hinge and at the end, its length, its stroke: a step inwards from each to the next
    const W = [[0, 1, 0.89, 1, 0.05], [0.80, 0.82, 0.72, 1, 0.075], [1.60, 0.67, 0.59, 0.96, 0.10]] as const;
    W.forEach(([t0, a, b, k, sw], i) => {
      const m = n - i, from = l * t0, L = l * k; s.flaps({ n: m, r0: R0 * a, r1: R0 * b, L, from, sw: R0 * sw, th, belly: 0.03, rib: 0.36 });
      if (s.q >= 2) s.hoop(R0 * a * 1.025, from + R0 * 0.012, R0 * 0.028, i ? COPPER : CHROME, rest); if (s.q < 3) return;
      for (let j = 0; j < m; j++) { const c = HALF + j / m * TAU, q = R0 * mix(a, b, 0.55) * cos(PI / m * 0.94) + th * 1.5, move = s.swing(cos(c), sin(c), R0 * sw, L, from); s.pipe([V(cos(c) * R0 * a * 1.05, sin(c) * R0 * a * 1.05, s.zH - from - R0 * 0.01), V(cos(c) * q, sin(c) * q, s.zH - from - L * 0.55)], R0 * 0.0135, CHROME, move, 6); } // a link pulls every flap from its ring
    });
    s.throat(n, rH * 0.95, R0 * 0.49, R0 * 0.59 - th * 1.35, l * 1.70, l * 2.52, R0 * 0.10); s.burner(8, [0.34, 0.70]); spindle(s, rH * 0.2, -0.04, l * 0.5);
  },
  drall(s, n) {
    const { rH } = s, R0 = min(s.open * 0.96, rH * 1.13), L = R0 * 1.46, R1 = R0 * 0.70, th = R0 * 0.036, sw = R0 * 0.11, tw = 0.72, R = (v: number) => mix(R0, R1, v) + 0.05 * R0 * sin(PI * v);
    s.flaps({ n, r0: R0, r1: R1, L, sw, th, belly: 0.05, tw, skew: 0.13 }); s.throat(n, rH * 0.96, R0 * 0.58, R1 - th * 1.5, L * 0.36, L * 0.84, sw); s.burner(n, [0.34, 0.78]); spindle(s, rH * 0.2, -0.04, L * 0.3);
    // a flared collar carries the ring of the flaps, nothing stands clear of the barrel
    s.wall({ r: (_a, v) => mix(R0 * 0.80, R0 * 1.035, ease(v)), t: (_a, v) => L * mix(-0.17, 0.035, v), th: th * 1.2, na: s.lod(14, 24, 48, 60), nv: s.lod(1, 2, 4, 5), move: s.still(L * 2), kind: DARK, lining: DARK });
    if (s.q >= 2) s.hoop(R0 * 1.035, L * 0.01, R0 * 0.022, CHROME, s.still(L * 2)); if (s.q < 3) return;
    for (let i = 0; i < n; i++) { // two beads run along every flap with its twist, a link pulls it from the ring
      const c = HALF + i / n * TAU, h = PI / n * 0.94, move = s.swing(cos(c), sin(c), sw, L), at = (v: number, d: number) => { const a = c + tw * v + h * d, k = R(v) * cos(h) / cos(h * d) + th * 0.75; return V(cos(a) * k, sin(a) * k, s.zH - L * v * 0.96); };
      s.pipe([0.10, 0.24, 0.38, 0.52, 0.66, 0.80].map(v => at(v, -0.42)), R0 * 0.0085, SKIN, move, 5); s.pipe([0.10, 0.24, 0.38, 0.52, 0.66].map(v => at(v, 0.38)), R0 * 0.0085, SKIN, move, 5);
      s.pipe([V(cos(c) * R0 * 1.05, sin(c) * R0 * 1.05, s.zH - L * 0.01), at(0.30, 0)], R0 * 0.0145, CHROME, move, 6);
    }
  },
  jet(s, n) {
    const { rH } = s, R0 = min(s.open * 0.96, rH * 1.13), L = R0 * 1.02, R1 = R0 * 0.80, th = R0 * 0.034, sw = R0 * 0.12, rest = s.still(L * 2);
    s.flaps({ n, r0: R0, r1: R1, L, sw, th, belly: 0.035, rib: 0.34 }); s.throat(n, rH * 0.96, R0 * 0.64, R1 - th * 1.35, L * 0.36, L * 0.985, sw); s.burner(8, [0.3, 0.6, 0.9]); spindle(s, rH * 0.2, -0.04, L * 0.3);
    if (s.q >= 2) s.hoop(R0 * 1.075, -L * 0.085, R0 * 0.026, CHROME, rest); if (s.q < 3) return;
    for (let i = 0; i < n; i++) { const c = HALF + i / n * TAU, at = (r: number, t: number, d = 0) => V(cos(c + d) * r, sin(c + d) * r, s.zH - t), move = s.swing(cos(c), sin(c), sw, L), q = mix(R0, R1, 0.5) + 0.035 * R0 + th * 2.2; s.pipe([at(R0 * 1.09, -L * 0.085), at(q + th * 0.6, L * 0.46)], R0 * 0.0145, CHROME, move, 6); s.pipe([at(R0 * 1.09, -L * 0.085), at(mix(R0 * 1.09, q, 0.42) + th * 0.3, L * 0.14)], R0 * 0.024, DARK, move, 6); s.add(rbox(R0 * 0.05, th * 2.4, L * 0.06, 0.004), CHROME, move, turned(0, c - HALF, cos(c) * q, sin(c) * q, s.zH - L * 0.47)); }
  },
  ejector(s, all) {
    const { rH } = s, n = s.q >= 3 ? all : round(all * 0.6), R0 = min(s.open * 0.93, rH * 1.22), slot = R0 * 0.22, L = R0 * 0.98, th = R0 * 0.034, sw = R0 * 0.08, R1 = R0 * 0.83, m = round(n * 0.6), l = slot + L * 0.46, rest = s.still(L * 3);
    s.flaps({ n, r0: R0, r1: R1, L, from: slot, sw, th, belly: 0.03, rib: 0.3 }); s.patch(s.lod(14, 24, 48, 60), s.lod(1, 1, 3, 4), true, (u, v) => { const a = u * TAU, q = mix(R0 * 0.93, R1 * 0.95, v); return [cos(a) * q, sin(a) * q, s.zH - slot - L * 0.96 * v]; }, LINING, s.breathe(sw, slot + L));
    s.flaps({ n: m, r0: rH * 0.99, r1: rH * 0.68, L: l, sw: rH * 0.12, th: th * 0.9, belly: 0.03, rib: 0.4 }); s.throat(m, rH * 0.92, rH * 0.55, rH * 0.68 - th * 1.2, l * 0.42, l * 0.98, rH * 0.12); s.burner(6, [0.36, 0.78]); spindle(s, rH * 0.2, -0.04, l * 0.4);
    if (s.q >= 2) { s.hoop(R0 * 0.985, slot * 0.9, R0 * 0.036, CHROME, rest); for (let i = 0; i < n / 2; i++) { const c = HALF + (i + 0.25) / (n / 2) * TAU; s.add(rbox(R0 * 0.05, R0 * 0.10, slot * 1.25, 0.006), DARK, rest, turned(0, c - HALF, cos(c) * R0 * 0.95, sin(c) * R0 * 0.95, s.zH - slot * 0.4)); } }
  },
  teeth(s, n) {
    const { rH } = s, R0 = min(s.open * 0.96, rH * 1.13), L = R0 * 1.58, R1 = R0 * 0.66, th = R0 * 0.036, sw = R0 * 0.11;
    s.flaps({ n, r0: R0, r1: R1, L, sw, th, belly: 0.025, point: 0.075, rib: 0.5 }); s.throat(n, rH * 0.96, R0 * 0.57, R1 - th * 1.35, L * 0.36, L * 0.91, sw); s.burner(12, [0.42, 0.86]); spindle(s, rH * 0.23, -0.04, L * 0.3);
    if (s.q < 3) return; for (let i = 0; i < n; i++) { const c = HALF + i / n * TAU, h = PI / n * 0.94, move = s.swing(cos(c), sin(c), sw, L), at = (v: number) => { const q = (mix(R0, R1, v) + 0.025 * R0 * sin(PI * v)) * cos(h) + th * 0.95; return V(cos(c) * q, sin(c) * q, s.zH - L * v); }; s.pipe([0.10, 0.3, 0.5, 0.7, 0.9].map(at), R0 * 0.010, CHROME, move, 5); } // (a bright crease down every flap)
  },
  lance(s, n) {
    const { rH } = s, R0 = min(s.open * 0.94, rH * 1.16), fix = R0 * 0.44, L = R0 * 1.75, R1 = R0 * 0.68, th = R0 * 0.036, sw = R0 * 0.10, w = TAU / n, R = (v: number) => mix(R0 * 0.985, R1, v) + 0.03 * R0 * sin(PI * v);
    s.wall({ r: (_a, v) => R0 * (1.05 - 0.02 * v), t: (_a, v) => fix * v, th: th * 1.4, na: s.lod(14, 24, 48, 60), nv: s.lod(1, 1, 2, 3), move: s.still(L * 2) }); s.flaps({ n, r0: R0 * 0.985, r1: R1, L, from: fix * 0.9, sw, th, belly: 0.03 });
    s.throat(n, rH * 0.95, R0 * 0.56, R1 - th * 1.35, fix + L * 0.30, fix * 0.9 + L * 0.98, sw * 0.9); s.burner(6, [0.32, 0.64]); spindle(s, rH * 0.2, -0.04, L * 0.3);
    if (s.q < 2) return; for (const v of [0.2, 0.82]) s.hoop(R0 * (1.056 - 0.02 * v), fix * v, R0 * 0.022, CHROME, s.still(L * 2));
    if (s.q >= 3) for (const v of [0.34, 0.68]) for (let i = 0; i < n; i++) { const c = HALF + (i + 0.5) * w, q = R(v) + th * 0.5; s.add(rbox(R0 * w * 0.52, th * 1.2, L * 0.035, 0.004), v < 0.5 ? CHROME : COPPER, s.swing(cos(c), sin(c), sw, L, fix * 0.9), turned(0, c - HALF, cos(c) * q, sin(c) * q, s.zH - fix * 0.9 - L * v)); }
  },
  battery(s, m) {
    const R = s.open * 0.975, k = sin(PI / m), R0 = R * k / (1 + k) * 0.955, c = R - R0 * 1.05, L = R0 * 1.42, R1 = R0 * 0.78, th = R0 * 0.042, sw = R0 * 0.10, fix = R0 * 0.34, many = m > 4, n = many ? s.lod(5, 7, 11, 13) : s.lod(6, 8, 13, 15), rest = s.still(L * 2.4); s.dish(R); s.jets = { n: m, at: c, r: R0 * 0.60, lip: s.lip(fix * 0.85 + L * 0.9) };
    for (let i = 0; i < m; i++) {
      const a = HALF + i / m * TAU, x = cos(a) * c, y = sin(a) * c, move = s.swing(0, 0, 0, L);
      s.wall({ r: (_a, v) => R0 * (1.045 - 0.02 * v), t: (_a, v) => fix * v - R0 * 0.12, th: th * 1.3, na: s.lod(many ? 7 : 10, many ? 14 : 18, 36, 48), nv: s.lod(1, 1, 2, 3), move: rest, x: () => x, y: () => y });
      s.flaps({ n, r0: R0 * 0.975, r1: R1, L, from: fix * 0.85, sw, th, belly: 0.035, rib: 0.36, x, y }); s.throat(n, R0 * 0.90, R0 * 0.60, R1 - th * 1.35, fix + L * 0.30, fix * 0.85 + L * 0.97, sw, x, y); s.glow(R0 * 0.72, x, y, R0 * 0.02);
      if (s.q >= 2) for (const v of [0.12, 0.86]) s.hoop(R0 * (1.05 - 0.02 * v), fix * v - R0 * 0.12, R0 * 0.030, CHROME, rest, x, y);
      if (s.q < 3) continue; for (const q of [0.30, 0.56]) s.add(torus(R0 * q, R0 * 0.026, 5, 24), DARK, move, M4.t(x, y, s.zH - R0 * 0.10));
      for (let j = 0; j < 6; j++) { const w = j / 6 * TAU; s.add(rbox(R0 * 0.045, R0 * 0.56, 0.03, 0.003), DARK, move, turned(0, w, x - sin(w) * R0 * 0.44, y + cos(w) * R0 * 0.44, s.zH - R0 * 0.10)); }
      const b = a + PI / m, q = R * 0.66, p = (d: number, t: number) => V(cos(b + d) * q, sin(b + d) * q, s.zH - t); s.pipe([p(-0.16, 0.0), p(-0.16, R0 * 0.34), p(0.16, R0 * 0.34), p(0.16, 0.0)], R0 * 0.055, COPPER, rest); // (balance pipe in the valley between two of them)
    }
    spindle(s, R0 * 0.30, 0, R0 * 0.9, CHROME);
  },
  organ(s, m, diagonal) {
    const R = s.open * 0.975, few = m < 6, rp = few ? R * 0.155 : min(R * 0.13, R * 0.87 * sin(PI / m) * 0.86), c = R - rp * 1.12, R0 = min(c - rp * 1.22, s.rH * 1.05), L = R0 * (few ? 1.75 : 1.36), R1 = R0 * 0.74, th = R0 * 0.036, sw = R0 * 0.10, n = s.lod(8, 12, 18, 20), rest = s.still(L * 2), Lp = rp * (few ? 4.6 : 3.4); s.dish(R);
    s.flaps({ n, r0: R0, r1: R1, L, sw, th, belly: 0.03, rib: few ? 0 : 0.36, point: few ? 0.05 : 0 }); s.throat(n, R0 * 0.94, R0 * 0.58, R1 - th * 1.35, L * 0.36, L * (few ? 0.92 : 0.98), sw); s.burner(8, [0.32, 0.66]); spindle(s, R0 * 0.20, -0.04, L * 0.3);
    if (s.q >= 2) s.hoop(R0 * 1.03, R0 * 0.02, R0 * 0.034, CHROME, rest);
    if (s.q >= 3) for (const v of few ? [0.34, 0.66] : [0.52]) for (let i = 0; i < n; i++) { const w = HALF + (i + 0.5) / n * TAU, q = mix(R0, R1, v) + 0.03 * R0 + th * 0.4; s.add(rbox(R0 * TAU / n * 0.5, th * 1.2, L * 0.04, 0.004), v < 0.5 ? CHROME : COPPER, s.swing(cos(w), sin(w), sw, L), turned(0, w - HALF, cos(w) * q, sin(w) * q, s.zH - L * v)); }
    for (let i = 0; i < m; i++) {
      const a = HALF + (i + (diagonal ? 0.5 : 0)) / m * TAU, x = cos(a) * c, y = sin(a) * c, r = (v: number) => rp * (v < 0.55 ? mix(1, 0.80, v / 0.55) : mix(0.80, 0.96, (v - 0.55) / 0.45));
      s.wall({ r: (_a, v) => r(v), t: (_a, v) => Lp * v, th: rp * 0.12, na: s.lod(7, 10, few ? 24 : 18, 28), nv: s.lod(1, 2, 5, 8), move: rest, from: 0.08, x: () => x, y: () => y }); s.glow(rp * 0.80, x, y, Lp * 0.10);
      if (s.q >= 2) s.hoop(rp * 1.04, 0.012, rp * 0.13, DARK, rest, x, y); if (s.q >= 3) for (const v of few ? [0.30, 0.52] : [0.46]) s.hoop(r(v) + rp * 0.03, Lp * v, rp * 0.075, v > 0.5 ? COPPER : CHROME, rest, x, y);
    }
  },
};

/** Builds one exhaust. Its discs of fire go into the static parts of the engine (`still`), everything else into the petal mesh. */
export function buildNozzleForm(form: NozzleForm, site: NozzleSite, n = 6, turn = false): THREE.BufferGeometry { const s = new Shop(site); FORMS[form](s, n, turn); return s.build(); }
