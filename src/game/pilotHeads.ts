// Heads of the drivers in full quality (plan step 3J): nine kinds, all our own designs. A head is an egg pushed into shape by soft bumps
// (brow, socket, muzzle, jaw), eyes are balls behind lids, everything a driver wears is cut from the same surface.
// Built round the middle of the head: x to the pod's +x, y up, z forward. Material-free, runs in the node audit.
import * as THREE from 'three';
import { ALLOY, boltParts, turned, type Surf } from './forge';
import { M4, lathe, prof, rbox, sphere, torus, tube, type MatKey, type PartBuilder } from './podKit';
import type { PilotHead } from './data';
import { forgeHelmet, limb, patch, skin } from './pilotForge';

type P3 = THREE.Vector3;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), HALF = Math.PI / 2, SIDES = [-1, 1] as const;

/** One soft push: `a` round the head (0 = nose), `e` up, `wa` `we` its reach (rad). `out` along the radius, x y z straight. Mirrored unless on the middle. */
interface Bump { a: number; e: number; wa: number; we: number; out?: number; x?: number; y?: number; z?: number }
type Head = (a: number, e: number, o: P3, lift?: number) => P3;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
function sculpt(rx: number, ry: number, rz: number, bumps: Bump[]): Head {
  return (a, e, o, lift = 0) => {
    const c = Math.cos(e), dx = Math.sin(a) * c, dy = Math.sin(e), dz = Math.cos(a) * c; let r = lift, X = 0, Y = 0, Z = 0;
    for (const b of bumps) for (const s of b.a === 0 || b.a === Math.PI ? [1] : SIDES) { const g = Math.exp(-((wrap(a - s * b.a) * Math.max(0.2, c) / b.wa) ** 2) - ((e - b.e) / b.we) ** 2); r += (b.out ?? 0) * g; X += s * (b.x ?? 0) * g; Y += (b.y ?? 0) * g; Z += (b.z ?? 0) * g; }
    return o.set(dx * (rx + r) + X, dy * (ry + r) + Y, dz * (rz + r) + Z);
  };
}
/** Turns a closed body the right way round, whatever the winding of its rows. */
function outward(g: THREE.BufferGeometry) {
  const p = g.attributes.position, n = g.attributes.normal, a = V(0, 0, 0), b = V(0, 0, 0), mid = V(0, 0, 0); let sum = 0;
  for (let i = 0; i < p.count; i++) mid.add(a.fromBufferAttribute(p, i)); mid.divideScalar(p.count); for (let i = 0; i < p.count; i++) sum += a.fromBufferAttribute(p, i).sub(mid).dot(b.fromBufferAttribute(n, i));
  if (sum < 0) { const ix = g.index!; for (let i = 0; i < ix.count; i += 3) { const t = ix.getX(i + 1); ix.setX(i + 1, ix.getX(i + 2)); ix.setX(i + 2, t); } for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); }
  return g;
}

/** density of the meshes: 1, less where the engines of a racer use up its budget */
let dense = 1;
const cut = (n: number) => Math.max(8, Math.round(n * dense)), body = (nu: number, nv: number, at: (u: number, v: number, o: P3) => void) => skin(cut(nu), cut(nv), at), arm = (pts: P3[], w: (t: number) => number, nu: number, nv: number, fold?: (t: number, a: number) => number) => limb(pts, w, cut(nu), cut(nv), fold);

class Bust {
  constructor(readonly pp: PartBuilder, readonly H: THREE.Matrix4, readonly S: Head) {}
  add(key: MatKey, g: THREE.BufferGeometry, m?: THREE.Matrix4, liv?: [number, number, number]) { this.pp.add(key, g, m ? this.H.clone().multiply(m) : this.H, liv); return this; }
  alloy(a: number, make: () => void) { const was = this.pp.alloy; this.pp.alloy = a; make(); this.pp.alloy = was; }
  /** the skull itself */
  skull(key: MatKey, nu = 72, nv = 48) { const o = V(0, 0, 0); return this.add(key, outward(body(nu, nv, (u, v, q) => { this.S(u * Math.PI * 2 - Math.PI, -HALF + v * Math.PI, o); q.copy(o); }))); }
  /** a piece of clothing on the head: a … a round, e … e up, `lift` thick */
  wear(key: MatKey, a0: number, a1: number, e0: number, e1: number, lift: number, nu = 40, nv = 16, liv?: [number, number, number]) { const f: Surf = (a, e, o) => { this.S(a, e, o, lift); }, g = patch(f, a0, a1, e0, e1, cut(nu), Math.max(3, Math.round(nv * dense)), 0); return this.add(key, faceOut(g), undefined, liv); }
  /** place on the skin and the way it faces */
  spot(a: number, e: number, lift = 0) { const p = this.S(a, e, V(0, 0, 0), lift), u = this.S(a + 0.02, e, V(0, 0, 0), lift).sub(p), v = this.S(a, e + 0.02, V(0, 0, 0), lift).sub(p), n = v.cross(u).normalize(); if (n.dot(p) < 0) n.negate(); return { p, n, m: new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), n), V(1, 1, 1)) }; }
  seam(key: MatKey, pts: [number, number][], r: number, lift: number) { return this.add(key, tube(pts.map(([a, e]) => this.S(a, e, V(0, 0, 0), lift)), r, pts.length * 5, 6)); }
  /** Eye behind lids: wet dark ball, iris, lids of skin. `look` = share of the ball that stays free. */
  eye(a: number, e: number, r: number, sink: number, iris: MatKey, slit = false, look = 0.6) {
    const { p, n } = this.spot(a, e), c = p.addScaledVector(n, -sink), face = n.clone().setY(n.y * 0.4).setX(n.x * 0.55).normalize(), q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), face), at = (m: THREE.Matrix4) => new THREE.Matrix4().compose(c, q, V(1, 1, 1)).multiply(m);
    this.add('visor', sphere(r, 20, 14), at(M4.t(0, 0, 0))); this.add(iris, sphere(r * 0.56, 16, 10), at(M4.trs(0, 0, r * 0.62, 0, 0, 0, 1, 1, 0.72))); this.add('visor', sphere(r * 0.3, 12, 8), at(M4.trs(0, 0, r * 0.94, 0, 0, 0, slit ? 0.42 : 1, slit ? 1.6 : 1, 0.55)));
    const up = HALF * (1.02 - look * 0.62), low = HALF * (0.86 - look * 0.5); this.add('skin', sphere(r * 1.13, 20, 8, 0, Math.PI * 2, 0, up), at(M4.trs(0, 0, 0, 0.34, 0, 0))); this.add('skin', sphere(r * 1.11, 20, 6, 0, Math.PI * 2, Math.PI - low, low), at(M4.trs(0, 0, 0, -0.2, 0, 0))); return this;
  }
  /** Goggle: seal, rim with a knurl, lens. */
  goggle(x: number, y: number, z: number, r: number, out: number, key: MatKey = 'chrome') {
    for (const s of SIDES) { const m = M4.trs(s * x, y, z, -0.04, s * out, 0); this.add('rubber', lathe(prof([[r * 1.28, -r * 0.75], [r * 1.24, -r * 0.1, 1], [r * 1.02, 0.001, 1]]), 28, 0), m); this.add(key, lathe(prof([[r * 1.12, -r * 0.2, 1], [r * 1.16, r * 0.24], [r * 1.02, r * 0.38, 1], [r * 0.93, r * 0.3, 1], [r * 0.92, r * 0.05]]), 32, 0), m); this.add('visor', sphere(r * 0.94, 24, 8, 0, Math.PI * 2, 0, HALF), m.clone().multiply(M4.trs(0, 0, r * 0.1, HALF, 0, 0, 1, 0.34, 1))); for (let i = 0; i < 4; i++) { const a = i * HALF + 0.78; this.add('dark', turned(r * 0.075, r * 0.075, r * 0.06, 6).rotateX(HALF), m.clone().multiply(M4.t(Math.cos(a) * r * 1.07, Math.sin(a) * r * 1.07, r * 0.33))); } }
    return this.add('dark', rbox(x * 0.7, r * 0.42, r * 0.3, 0.002), M4.t(0, y, z + r * 0.05));
  }
  cone(key: MatKey, r: number, len: number, m: THREE.Matrix4) { return this.add(key, lathe(prof([[r, 0], [r * 0.72, len * 0.5], [0.0004, len]]), 12, 0), m); }
}
/** Pieces of clothing look away from the middle of the head. */
function faceOut(g: THREE.BufferGeometry) {
  const p = g.attributes.position, n = g.attributes.normal; let sum = 0; for (let i = 0; i < p.count; i++) sum += p.getX(i) * n.getX(i) + p.getY(i) * n.getY(i) + p.getZ(i) * n.getZ(i);
  if (sum < 0) { const ix = g.index!; for (let i = 0; i < ix.count; i += 3) { const t = ix.getX(i + 1); ix.setX(i + 1, ix.getX(i + 2)); ix.setX(i + 2, t); } for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); }
  return g;
}
/** Fur: flat pointed strands that lie back along the skin, in one body. */
function fur(S: Head, n: number, len: number, free: (a: number, e: number) => boolean, seed: number) {
  let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [], p = V(0, 0, 0), t = V(0, 0, 0);
  for (let i = 0; i < n; i++) {
    const a = rnd() * Math.PI * 2 - Math.PI, e = Math.asin(rnd() * 1.86 - 0.93); if (!free(a, e)) continue; S(a, e, p); const up = p.clone().normalize(), back = V(p.x * 0.35, -0.55 - rnd() * 0.3, -0.75 + rnd() * 0.3); back.addScaledVector(up, -back.dot(up)).normalize(); const side = up.clone().cross(back).multiplyScalar(0.0038 + rnd() * 0.0025), L = len * (0.6 + rnd() * 0.7), b = pos.length / 3;
    p.addScaledVector(up, -0.002); t.copy(p).addScaledVector(back, L * 0.55).addScaledVector(up, L * 0.34); const tip = p.clone().addScaledVector(back, L).addScaledVector(up, L * 0.2);
    for (const [q, k] of [[p, 1], [p, -1], [t, 0.8], [t, -0.8], [tip, 0]] as const) { pos.push(q.x + side.x * k, q.y + side.y * k, q.z + side.z * k); nor.push(up.x + side.x * k * 60, up.y + side.y * k * 60, up.z + side.z * k * 60); uv.push(k * 0.01, 0); } idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2, b + 2, b + 3, b + 4, b, b + 2, b + 1, b + 1, b + 2, b + 3, b + 2, b + 4, b + 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}
/** Thin ridge along the middle of the head from `e0` over the crown down to `e1` behind it, `high(v)` tall. */
function ridge(S: Head, e0: number, e1: number, high: (v: number) => number, thick: number) {
  const p = V(0, 0, 0), q = V(0, 0, 0);
  return outward(body(18, 56, (u, v, o) => { const e = e0 + (e1 - e0) * v, over = e > HALF; S(over ? Math.PI : 0, over ? Math.PI - e : e, p); q.copy(p).normalize(); const a = u * Math.PI * 2, h = high(v); o.copy(p).addScaledVector(q, h * (0.5 + 0.5 * Math.cos(a)) - 0.012); o.x = Math.sin(a) * thick * (0.4 + 0.6 * Math.sin(Math.min(1, v * 6, (1 - v) * 6) * HALF)); }));
}

const headset = (b: Bust, a: number, e: number, r = 0.03) => { for (const s of SIDES) { const m = b.spot(s * a, e, 0.004).m; b.add('rubber', lathe(prof([[r * 1.2, -0.012], [r * 1.22, 0.006], [r, 0.014, 1], [0, 0.014]]), 26, 0), m); b.add('chrome', turned(r * 0.55, r * 0.7, 0.008, 20).rotateX(HALF), m.clone().multiply(M4.t(0, 0, 0.018))); } const p = b.spot(-a, e, 0.018).p, q = b.S(0, -0.62, V(0, 0, 0), 0.03); b.add('dark', tube([p, p.clone().lerp(q, 0.5).add(V(-0.022, -0.012, 0.02)), q], 0.0042, 16, 7)); b.add('rubber', sphere(0.0105, 12, 8), M4.t(q.x, q.y, q.z)); };

// ------------------------------------------------------------------ the kinds
const face: Bump[] = [{ a: 0, e: -0.02, wa: 0.15, we: 0.26, z: 0.021 }, { a: 0, e: -0.16, wa: 0.13, we: 0.09, z: 0.013 }, { a: 0.12, e: -0.19, wa: 0.07, we: 0.06, z: 0.006 }, { a: 0.36, e: 0.17, wa: 0.34, we: 0.09, out: 0.007 }, { a: 0.37, e: 0.02, wa: 0.19, we: 0.1, out: -0.011 }, { a: 0.62, e: -0.16, wa: 0.28, we: 0.18, out: 0.006 },
  { a: 0, e: -0.36, wa: 0.24, we: 0.045, z: 0.006 }, { a: 0, e: -0.425, wa: 0.28, we: 0.022, z: -0.007 }, { a: 0, e: -0.49, wa: 0.21, we: 0.045, z: 0.007 }, { a: 0, e: -0.82, wa: 0.3, we: 0.17, z: 0.017, y: -0.006 }, { a: 1.05, e: -0.72, wa: 0.4, we: 0.3, out: 0.006 }];

const KINDS: Record<Exclude<PilotHead, 'aero'>, (pp: PartBuilder, H: THREE.Matrix4) => void> = {
  /** human under a stitched leather cap */
  goggles: (pp, H) => {
    const b = new Bust(pp, H, sculpt(0.096, 0.127, 0.108, face)); b.skull('skin', 84, 60); b.wear('leather', -Math.PI, Math.PI, 0.46, HALF, 0.0085, 60, 16).wear('leather', 0.98, Math.PI * 2 - 0.98, -0.98, 0.5, 0.0085, 56, 22);
    b.seam('dark', [[0, 0.46], [0, 0.9], [0, 1.4], [Math.PI, 1.2], [Math.PI, 0.6], [Math.PI, -0.3]], 0.0022, 0.0098); for (const s of SIDES) b.seam('dark', [[s * 0.62, 0.47], [s * 0.72, 0.85], [s * 1.1, 1.2], [s * 2.2, 1.1], [s * 2.6, 0.5], [s * 2.6, -0.4]], 0.0019, 0.0095).seam('leather', [[s * 0.98, -0.3], [s * 0.86, -0.72], [s * 0.5, -1.05], [0, -1.18]], 0.0062, 0.006).seam('leather', [[s * 0.99, 0.5], [s * 0.985, 0.1], [s * 0.98, -0.4], [s * 0.98, -0.95]], 0.0055, 0.008);
    b.wear('rubber', 0.72, Math.PI * 2 - 0.72, 0.0, 0.16, 0.0125, 56, 3).goggle(0.034, 0.009, 0.1, 0.0265, 0.3); headset(b, 1.52, -0.02);
  },
  /** Morrak: long muzzle, heavy brow with two short horns, tusks */
  snout: (pp, H) => {
    const b = new Bust(pp, H, sculpt(0.104, 0.108, 0.108, [{ a: 0, e: -0.2, wa: 0.4, we: 0.34, z: 0.09, y: -0.008 }, { a: 0, e: 0.0, wa: 0.17, we: 0.2, z: 0.018, y: 0.01 }, { a: 0.17, e: -0.13, wa: 0.1, we: 0.09, z: 0.012, y: 0.004 }, { a: 0.46, e: 0.34, wa: 0.3, we: 0.13, out: 0.02 }, { a: 0.48, e: 0.1, wa: 0.2, we: 0.13, out: -0.012 }, { a: 0.3, e: -0.4, wa: 0.55, we: 0.035, out: -0.009 }, { a: 0.8, e: -0.62, wa: 0.4, we: 0.3, out: 0.014 }, { a: 0, e: -0.95, wa: 0.4, we: 0.2, y: -0.012, z: 0.02 }]));
    b.skull('skin', 88, 60); for (const s of SIDES) { b.add('dark', sphere(0.0085, 12, 8), M4.trs(s * 0.018, -0.008, 0.196, 0.4, s * 0.5, 0, 1, 0.8, 0.6)); b.alloy(ALLOY.titan, () => b.cone('chrome', 0.0085, 0.042, M4.trs(s * 0.05, -0.056, 0.15, -0.95, s * 0.25, 0))); const h = b.spot(s * 0.6, 0.62); b.add('leather', outward(arm([h.p.clone().addScaledVector(h.n, -0.01), h.p.clone().addScaledVector(h.n, 0.03).add(V(s * 0.012, 0.018, -0.012)), h.p.clone().addScaledVector(h.n, 0.05).add(V(s * 0.012, 0.052, -0.045))], t => 0.0165 * (1 - t * 0.86), 16, 34, (t, a) => 0.0013 * Math.sin(t * 60) * (1 - t) + 0.0004 * Math.cos(a * 5)))); }
    b.eye(0.47, 0.13, 0.0205, 0.006, 'copper', true); b.wear('leather', -Math.PI, Math.PI, 0.72, HALF, 0.009, 50, 10).wear('leather', 1.25, Math.PI * 2 - 1.25, -0.7, 0.75, 0.009, 44, 18); for (const s of SIDES) b.seam('dark', [[s * 1.25, 0.72], [s * 1.25, 0.2], [s * 1.25, -0.68]], 0.003, 0.0095); headset(b, 1.62, 0.02, 0.028);
  },
  /** tall fin of bone over the skull, two tails behind it, gills */
  crest: (pp, H) => {
    const b = new Bust(pp, H, sculpt(0.094, 0.126, 0.116, [{ a: 0, e: -0.08, wa: 0.2, we: 0.3, z: 0.014 }, { a: 0.5, e: 0.24, wa: 0.34, we: 0.11, out: 0.01 }, { a: 0.55, e: 0.05, wa: 0.22, we: 0.14, out: -0.012 }, { a: 0, e: -0.42, wa: 0.32, we: 0.026, z: -0.006 }, { a: 0, e: -0.52, wa: 0.24, we: 0.06, z: 0.006 }, { a: 0, e: -0.85, wa: 0.24, we: 0.2, z: 0.012, y: -0.012 }, { a: Math.PI, e: 0.5, wa: 0.7, we: 0.5, z: -0.028, y: 0.012 }, ...[0, 1, 2].map(i => ({ a: 1.18 + i * 0.13, e: -0.3 - i * 0.05, wa: 0.035, we: 0.2, out: -0.007 }))]));
    b.skull('skin', 96, 58).add('skin', ridge(b.S, 0.62, 3.0, v => 0.074 * Math.sin(Math.min(1, v * 1.25) * Math.PI * 0.86) ** 0.8 * (1 + 0.1 * Math.abs(Math.sin(v * 25))), 0.0075)); for (const s of SIDES) b.add('skin', outward(arm([V(s * 0.062, 0.03, -0.086), V(s * 0.088, -0.05, -0.15), V(s * 0.09, -0.16, -0.17), V(s * 0.074, -0.27, -0.145)], t => 0.03 * (1 - t * 0.74), 18, 40, (t, a) => 0.0016 * Math.sin(t * 44) * (0.5 + 0.5 * Math.cos(a)))));
    b.eye(0.55, 0.06, 0.0245, 0.0075, 'glow', false, 0.8); b.wear('dark', -2.6, 2.6, 0.4, 0.5, 0.004, 60, 3); for (const s of SIDES) { const m = b.spot(s * 1.0, 0.45, 0.006).m; b.add('steel', turned(0.0095, 0.012, 0.007, 16).rotateX(HALF), m); b.add('glow', sphere(0.004, 8, 6), m.clone().multiply(M4.t(0, 0, 0.006))); } headset(b, 1.72, 0.06, 0.024);
  },
  /** pressure helmet: shell with bolted seams, a wide pane, range finder and two rods */
  dome: (pp, H) => {
    const b = new Bust(pp, H, sculpt(0.143, 0.137, 0.14, [{ a: 0, e: -0.05, wa: 1.0, we: 0.42, out: -0.006 }, { a: Math.PI, e: -0.2, wa: 0.6, we: 0.4, out: 0.016 }])); b.skull('chrome', 72, 44).wear('visor', -1.02, 1.02, -0.26, 0.42, 0.0035, 44, 14); for (const e of [-0.3, 0.46]) b.seam('dark', Array.from({ length: 11 }, (_, i) => [(i / 5 - 1) * 1.08, e] as [number, number]), 0.0065, 0.004); for (const s of SIDES) b.seam('dark', [[s * 1.08, -0.3], [s * 1.1, 0.1], [s * 1.08, 0.46]], 0.0065, 0.004);
    b.wear('steel', -Math.PI, Math.PI, -0.96, -0.74, 0.006, 60, 3); for (let i = 0; i < 16; i++) for (const g of boltParts(0.0042, false)) b.add('dark', g.rotateX(HALF), b.spot(i / 16 * 6.283, -0.85, 0.007).m); for (const [a, e] of [[1.45, 0.1], [2.1, 0.1], [-1.45, 0.1], [-2.1, 0.1]] as const) for (const g of boltParts(0.005, false)) b.add('dark', g.rotateX(HALF), b.spot(a, e, 0.001).m);
    const m = b.spot(1.24, 0.34, 0.012).m; b.add('dark', rbox(0.05, 0.042, 0.06, 0.008), m).add('chrome', lathe(prof([[0.015, 0, 1], [0.017, 0.022, 1], [0.012, 0.024, 1], [0.011, 0.012]]), 22, 0), M4.trs(m.elements[12], m.elements[13], m.elements[14] + 0.032, 0, 0.12, 0)).add('glow', sphere(0.0095, 12, 8), M4.t(m.elements[12] + 0.001, m.elements[13], m.elements[14] + 0.044)); for (const s of SIDES) { b.add('steel', tube([V(s * 0.1, 0.1, -0.045), V(s * 0.125, 0.165, -0.06), V(s * 0.128, 0.235, -0.085)], 0.0034, 14, 6)); b.add('glow', sphere(0.006, 10, 6), M4.t(s * 0.128, 0.238, -0.086)); }
    b.add('rubber', tube([V(0.07, -0.085, 0.09), V(0.11, -0.13, 0.11), V(0.1, -0.19, 0.08), V(0.07, -0.22, 0.04)], 0.0115, 22, 8)); headset(b, 1.75, -0.12, 0.03);
  },
  /** Ursk: broad furry head, round ears, short muzzle, fangs, leather brow band */
  maul: (pp, H) => {
    const S = sculpt(0.126, 0.121, 0.114, [{ a: 0, e: -0.2, wa: 0.34, we: 0.28, z: 0.058, y: -0.004 }, { a: 0, e: 0.02, wa: 0.2, we: 0.16, z: 0.02 }, { a: 0.45, e: 0.28, wa: 0.3, we: 0.12, out: 0.012 }, { a: 0.42, e: 0.1, wa: 0.17, we: 0.11, out: -0.013 }, { a: 0.24, e: -0.38, wa: 0.4, we: 0.035, out: -0.008 }, { a: 0.95, e: -0.35, wa: 0.45, we: 0.4, out: 0.016 }]), b = new Bust(pp, H, S); b.skull('skin', 84, 56);
    b.add('skin', fur(S, 1500, 0.036, (a, e) => Math.abs(a) > 0.62 || e > 0.42 || e < -0.62, 71)); b.add('dark', sphere(0.0185, 18, 12), M4.trs(0, -0.006, 0.18, 0, 0, 0, 1.15, 0.8, 0.8)); for (const s of SIDES) { const e = b.spot(s * 1.25, 0.72); b.add('skin', sphere(0.041, 20, 14), M4.trs(e.p.x, e.p.y + 0.012, e.p.z, 0.1, s * 0.5, s * -0.3, 1, 1.05, 0.42)); b.add('leather', sphere(0.03, 16, 10), M4.trs(e.p.x + s * 0.002, e.p.y + 0.01, e.p.z + 0.011, 0.1, s * 0.5, s * -0.3, 1, 1.05, 0.36)); b.alloy(ALLOY.titan, () => b.cone('chrome', 0.0062, 0.024, M4.trs(s * 0.027, -0.046, 0.146, HALF + 0.12, 0, 0))); }
    b.eye(0.42, 0.13, 0.0165, 0.005, 'copper'); b.wear('leather', -Math.PI, Math.PI, 0.5, 0.74, 0.017, 60, 5); for (const e of [0.5, 0.74]) b.seam('dark', Array.from({ length: 17 }, (_, i) => [(i / 8 - 1) * Math.PI, e] as [number, number]), 0.0026, 0.0175); b.goggle(0.042, 0.092, 0.112, 0.02, 0.34, 'copper'); headset(b, 1.6, -0.05, 0.03);
  },
  /** Nerai: slender skull, a sail of thin skin on spines, dark band for eyes, long tendrils */
  veil: (pp, H) => {
    const S = sculpt(0.085, 0.143, 0.104, [{ a: 0, e: -0.5, wa: 0.35, we: 0.4, z: 0.014, y: -0.012 }, { a: 0, e: -0.06, wa: 0.12, we: 0.22, z: 0.007 }, { a: 0.6, e: 0.12, wa: 0.4, we: 0.12, out: -0.006 }, { a: 0.7, e: -0.2, wa: 0.3, we: 0.14, out: 0.008 }, { a: 0, e: -0.5, wa: 0.2, we: 0.022, z: -0.005 }, { a: Math.PI, e: 0.7, wa: 0.8, we: 0.5, z: -0.03, y: 0.016 }]), b = new Bust(pp, H, S); b.skull('skin', 80, 60).wear('visor', -1.18, 1.18, 0.0, 0.25, 0.0035, 48, 8);
    for (const e of [-0.02, 0.27]) b.seam('chrome', Array.from({ length: 11 }, (_, i) => [(i / 5 - 1) * 1.18, e] as [number, number]), 0.0022, 0.0042); const tips: [P3, P3][] = []; for (let i = 0; i < 6; i++) { const e = 0.72 + i * 0.36, over = e > HALF, p = S(over ? Math.PI : 0, over ? Math.PI - e : e, V(0, 0, 0)), d = V(0, Math.sin(e - 0.12), Math.cos(e + 0.18)), t = p.clone().addScaledVector(d, 0.1 + 0.055 * Math.sin((i + 0.6) / 6 * Math.PI)); tips.push([p, t]); b.add('skin', outward(arm([p.clone().addScaledVector(d, -0.012), p.clone().lerp(t, 0.5), t], q => 0.0052 * (1 - q * 0.8), 8, 12))); }
    const pos: number[] = [], idx: number[] = [], uv: number[] = []; tips.forEach(([p, t], i) => { for (const k of [0, 0.5, 0.86]) { const q = p.clone().lerp(t, k); pos.push(q.x, q.y, q.z); uv.push(i * 0.05, k * 0.1); } if (i) { const o = i * 3; for (const j of [0, 1]) idx.push(o + j - 3, o + j, o + j + 1, o + j - 3, o + j + 1, o + j - 2); } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); b.add('glass', g);
    for (const s of SIDES) { b.add('skin', outward(arm([V(s * 0.058, 0.05, -0.08), V(s * 0.088, -0.05, -0.17), V(s * 0.082, -0.2, -0.2), V(s * 0.06, -0.36, -0.165)], t => 0.0175 * (1 - t * 0.82), 14, 44, (t, a) => 0.0009 * Math.sin(t * 70 + a)))); for (const y of [0.32, 0.62]) b.add('chrome', torus(0.0155 * (1.25 - y), 0.0026, 8, 20), M4.trs(s * (0.09 - y * 0.02), 0.05 - y * 0.36, -0.17 - y * 0.03, HALF - 0.2, 0, 0)); } b.add('chrome', torus(0.074, 0.0075, 10, 40).rotateX(HALF), M4.t(0, -0.135, 0)); headset(b, 1.6, 0.1, 0.02);
  },
  /** Brakkan: broad skull, plate over the brow, ringed horns that curve forward, bolted jaw guard */
  horn: (pp, H) => {
    const b = new Bust(pp, H, sculpt(0.132, 0.115, 0.12, [{ a: 0.28, e: 0.3, wa: 0.5, we: 0.12, out: 0.022 }, { a: 0.42, e: 0.1, wa: 0.2, we: 0.1, out: -0.014 }, { a: 0, e: -0.1, wa: 0.26, we: 0.2, z: 0.026 }, { a: 0.14, e: -0.14, wa: 0.08, we: 0.07, z: 0.008 }, { a: 1.0, e: -0.4, wa: 0.4, we: 0.3, out: 0.012 }, { a: 0, e: -0.8, wa: 0.6, we: 0.25, z: 0.02, y: -0.006 }, { a: Math.PI, e: 0.2, wa: 0.9, we: 0.5, out: 0.01 }]));
    b.skull('skin', 84, 54).wear('leather', -0.92, 0.92, 0.36, 0.78, 0.0075, 40, 10); b.alloy(ALLOY.iron, () => b.wear('steel', -1.25, 1.25, -1.0, -0.46, 0.009, 44, 10)); for (const e of [-0.46, -1.0]) b.seam('steel', Array.from({ length: 11 }, (_, i) => [(i / 5 - 1) * 1.25, e] as [number, number]), 0.005, 0.0085); for (let i = 0; i < 9; i++) for (const g of boltParts(0.0042, false)) b.add('chrome', g.rotateX(HALF), b.spot((i / 4 - 1) * 1.1, -0.57, 0.0095).m); for (let i = 0; i < 6; i++) b.add('dark', rbox(0.0045, 0.034, 0.006, 0.0015), b.spot((i - 2.5) * 0.11, -0.78, 0.0095).m);
    for (const s of SIDES) { const h = b.spot(s * 1.15, 0.5); b.add('leather', outward(arm([h.p.clone().addScaledVector(h.n, -0.018), h.p.clone().add(V(s * 0.062, 0.026, 0.004)), h.p.clone().add(V(s * 0.106, 0.088, 0.05)), h.p.clone().add(V(s * 0.094, 0.15, 0.128))], t => 0.0265 * (1 - t * 0.93), 20, 72, (t, a) => 0.0022 * Math.abs(Math.sin(t * 52)) * (1 - t) + 0.0005 * Math.cos(a * 3)))); b.alloy(ALLOY.brass, () => b.add('steel', torus(0.0255, 0.0042, 8, 26), new THREE.Matrix4().compose(h.p.clone().addScaledVector(h.n, 0.012), new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), V(s * 0.95, 0.3, 0).normalize()), V(1, 1, 1)))); }
    b.eye(0.42, 0.13, 0.0165, 0.0055, 'glow', false, 0.5); headset(b, 1.75, -0.12, 0.026);
  },
  /** Synth: a camera head – lens group with iris blades, two side lenses, cooling fins, gimbal */
  optic: (pp, H) => {
    const b = new Bust(pp, H, sculpt(0.1, 0.1, 0.1, [])), ring = (key: MatKey, r: [number, number, (0 | 1)?][], m: THREE.Matrix4, n = 40) => b.add(key, lathe(prof(r), n, 0), m); const up = M4.trs(0, 0, 0, -HALF, 0, 0); ring('steel', [[0.02, -0.105, 1], [0.098, -0.1, 1], [0.112, -0.082, 1], [0.112, -0.02, 1], [0.106, -0.014, 1], [0.106, -0.006, 1], [0.112, 0, 1], [0.112, 0.06, 1], [0.09, 0.09], [0.05, 0.104, 1], [0, 0.104]], up, 56);
    b.add('hull', lathe(prof([[0.1135, 0.012, 1], [0.1145, 0.014, 1], [0.1145, 0.048, 1], [0.1135, 0.05, 1]]), 56, 0), up); const F = M4.t(0, 0.012, 0.085); ring('dark', [[0.075, -0.03, 1], [0.075, 0.018, 1], [0.068, 0.03, 1], [0.056, 0.032, 1], [0.05, 0.012]], F, 48); ring('chrome', [[0.0765, 0.002, 1], [0.079, 0.004, 1], [0.079, 0.012, 1], [0.0765, 0.014, 1]], F, 48); b.add('visor', sphere(0.049, 32, 10, 0, Math.PI * 2, 0, HALF), F.clone().multiply(M4.trs(0, 0, 0.012, HALF, 0, 0, 1, 0.4, 1))); b.add('glow', torus(0.0225, 0.0036, 8, 32), F.clone().multiply(M4.t(0, 0, 0.0315))); for (let i = 0; i < 8; i++) b.add('dark', rbox(0.022, 0.011, 0.0012, 0.0004), F.clone().multiply(M4.trs(Math.cos(i * 0.785) * 0.0365, Math.sin(i * 0.785) * 0.0365, 0.0245, 0, 0, i * 0.785 + 0.9)));
    for (const s of SIDES) { const m = M4.trs(s * 0.074, 0.052, 0.077, -0.1, s * 0.62, 0); ring('dark', [[0.0155, -0.02, 1], [0.0155, 0.014, 1], [0.0115, 0.016, 1], [0.0105, 0.006]], m, 24); b.add('visor', sphere(0.0108, 16, 6, 0, Math.PI * 2, 0, HALF), m.clone().multiply(M4.trs(0, 0, 0.006, HALF, 0, 0, 1, 0.5, 1))); b.add('steel', tube([V(s * 0.1, 0.06, -0.03), V(s * 0.118, 0.15, -0.05), V(s * 0.122, 0.225, -0.07)], 0.003, 14, 6)); b.add('copper', sphere(0.0062, 10, 6), M4.t(s * 0.122, 0.228, -0.071)); b.add('steel', turned(0.03, 0.034, 0.016, 28).rotateZ(-s * HALF), M4.t(s * 0.114, 0.0, -0.01)); for (const g of boltParts(0.0058, false)) b.add('dark', g.rotateZ(-s * HALF), M4.t(s * 0.123, 0.0, -0.01)); }
    for (let i = 0; i < 9; i++) b.add('dark', rbox(0.13, 0.0036, 0.036, 0.001), M4.t(0, -0.056 + i * 0.0145, -0.106)); for (const [r, y] of [[0.07, -0.118], [0.058, -0.134]] as const) b.add('copper', torus(r, 0.0085, 10, 40).rotateX(HALF), M4.trs(0, y, 0, y * 0.5, 0, 0)); b.add('rubber', tube([V(0.05, -0.09, -0.09), V(0.07, -0.16, -0.12), V(0.05, -0.24, -0.1)], 0.0085, 18, 8));
  },
};

/** What sets the helmets of the seven drivers with a full-face shell apart from Yara's. */
const TRIM: Record<string, (b: Bust) => void> = {
  mavik: b => { b.add('hull', ridge(b.S, 0.95, 2.75, v => 0.075 * Math.sin(v * Math.PI) ** 0.7 * (0.55 + v * 0.7), 0.0065), undefined, [0, 0, 3]); },
  aldo: b => { for (const s of SIDES) for (let i = 0; i < 5; i++) b.add('copper', rbox(0.0032, 0.05 - i * 0.004, 0.034, 0.001), b.spot(s * (1.7 + i * 0.13), 0.12, 0.012).m); b.seam('copper', [[-2.4, 0.42], [-1.2, 0.62], [0, 0.72], [1.2, 0.62], [2.4, 0.42]], 0.0062, 0.006); },
  odo: b => { b.alloy(ALLOY.iron, () => b.wear('steel', -0.62, 0.62, -0.98, -0.5, 0.013, 24, 8)); for (let i = 0; i < 5; i++) for (const g of boltParts(0.0045, false)) b.add('chrome', g.rotateX(HALF), b.spot((i - 2) * 0.25, -0.58, 0.0135).m); b.seam('rubber', Array.from({ length: 13 }, (_, i) => [(i / 6 - 1) * Math.PI, 0.86] as [number, number]), 0.0105, 0.004); },
  kestrel: b => { for (const s of SIDES) { const m = b.spot(s * 1.5, 0.1, 0.004).m; b.add('hull', lathe(prof([[0.032, -0.006, 1], [0.034, 0.012, 1], [0.022, 0.026], [0, 0.03]]), 30, 0), m, [0, 0, 3]); b.add('dark', rbox(0.007, 0.052, 0.08, 0.003), M4.trs(s * 0.142, 0.07, -0.085, 0.55, s * 0.2, 0)); } },
  codex: b => { const m = b.spot(-1.32, 0.52, 0.008).m; b.add('dark', rbox(0.034, 0.026, 0.04, 0.006), m).add('glow', sphere(0.0085, 12, 8), m.clone().multiply(M4.t(0, 0, 0.02))).add('steel', tube([V(0.11, 0.09, -0.05), V(0.125, 0.17, -0.075), V(0.12, 0.25, -0.12)], 0.0032, 14, 6)); b.wear('hull', -0.12, 0.12, 0.5, HALF, 0.004, 6, 14, [0, 0, 3]); },
  vortex: b => { for (const s of SIDES) b.add('carbon', ridge((a, e, o, l) => { b.S(a, e, o, l); o.x += s * 0.045; return o; }, 1.0, 2.6, v => 0.03 * Math.sin(v * Math.PI), 0.005)); b.wear('hull', -0.36, 0.36, 0.42, 0.56, 0.009, 18, 4, [0, 0, 3]); },
};
const shell = sculpt(0.135, 0.152, 0.158, [{ a: 0, e: -0.5, wa: 0.6, we: 0.4, z: 0.012 }]);

/** The head of a driver round `head`, in the frame `at`. `design` tells the helmets of one kind apart. */
export function forgeHead(pp: PartBuilder, at: (m: THREE.Matrix4) => THREE.Matrix4, head: P3, kind: PilotHead, design: string) {
  dense = design === 'gasvaro' ? 0.5 : 1;
  if (kind === 'aero') { forgeHelmet(pp, at, head, true); TRIM[design]?.(new Bust(pp, at(M4.t(head.x, head.y + 0.012, head.z)), shell)); return; }
  KINDS[kind](pp, at(M4.t(head.x, head.y, head.z - 0.01)));
}
