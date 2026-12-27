// Field coils one can see, and arms with joints (plan 3MD, Quadra Lumber). The ring before each intake is no hoop any more: eight painted
// shells sit on a dark core, copper is wound in the gaps between them, and four wishbones carry it. The saucer reaches out with the same
// joints. Engine space: z forward, angles from the top towards +X. Material-free, runs in the node audit.
import * as THREE from 'three';
import { forgeLevel } from './forge';
import { M4, cyl, lathe, prof, rbox, sphere, torus, type MatKey, type PartBuilder } from './podKit';

const TAU = Math.PI * 2, UP = new THREE.Vector3(0, 1, 0);
type Add = (k: MatKey, g: THREE.BufferGeometry, m?: THREE.Matrix4, liv?: [number, number, number]) => unknown;
/** turns the Y axis of a part into the way from `a` to `b` and puts its middle between them */
const between = (a: THREE.Vector3, b: THREE.Vector3) => new THREE.Matrix4().compose(a.clone().lerp(b, 0.5), new THREE.Quaternion().setFromUnitVectors(UP, b.clone().sub(a).normalize()), new THREE.Vector3(1, 1, 1));
const rod = (add: Add, k: MatKey, a: THREE.Vector3, b: THREE.Vector3, r: number, n: number) => add(k, cyl(r, r, a.distanceTo(b), n), between(a, b));
/** a short hydraulic ram: dark barrel, bright rod */
function ram(add: Add, a: THREE.Vector3, b: THREE.Vector3, r: number, n: number) {
  rod(add, 'dark', a, a.clone().lerp(b, 0.58), r, n); rod(add, 'chrome', a.clone().lerp(b, 0.5), b, r * 0.55, n);
}

/** Copper wound round an axis along X: single turns from Ultra on, below that one drum. `r` = radius of the winding, `w` = its width.
 *  `key`: a Gegner has no copper in the bucket of its cockpit, a new one would cost a draw. */
export function winding(add: Add, r: number, w: number, m: THREE.Matrix4, key: MatKey = 'copper') {
  const lv = forgeLevel(); if (!lv) { add(key, cyl(r, r, w, 6).rotateZ(Math.PI / 2), m); return; }
  const turns = lv === 2 ? 5 : 3, wire = w / turns / 2.15;
  for (let i = 0; i < turns; i++) add(key, torus(r - wire, wire, lv === 2 ? 6 : 3, lv === 2 ? 20 : 8).rotateY(Math.PI / 2).translate(((i + 0.5) / turns - 0.5) * w, 0, 0), m);
}

export interface CoilRing { /** middle of the ring */ r: number; z: number; /** cowling under it */ hull: number; /** the arms stand this far behind the ring */ back: number }
export function coilRing(pb: PartBuilder, o: CoilRing, seg: number) {
  const { r, z, hull, back } = o, n = 8, step = TAU / n, gap = 0.17 / r, half = (step - gap) / 2, lv = forgeLevel(), hi = seg >= 24, add: Add = (k, g, m, liv) => pb.add(k, g, m, liv);
  const at = (a: number, q: number, zz: number) => M4.trs(Math.sin(a) * q, Math.cos(a) * q, zz, 0, 0, -a), P = (a: number, side: number, q: number, zz: number) => new THREE.Vector3(Math.sin(a) * q + Math.cos(a) * side, Math.cos(a) * q - Math.sin(a) * side, zz);
  const full = lv === 2, box = (w: number, h: number, d: number) => (full ? rbox(w, h, d, 0.006) : new THREE.BoxGeometry(w, h, d));
  // shells: a chamfered section, first and second colour in turn, a flange at each end holds the winding (which fills the gap)
  const shell = prof(lv ? [[r + 0.07, z - 0.07, 1], [r + 0.07, z + 0.055, 1], [r + 0.038, z + 0.1, 1], [r - 0.045, z + 0.1, 1], [r - 0.07, z + 0.065, 1], [r - 0.07, z - 0.08, 1], [r - 0.035, z - 0.105, 1], [r + 0.045, z - 0.105, 1], [r + 0.07, z - 0.07, 1]]
    : hi ? [[r + 0.07, z - 0.07, 1], [r + 0.07, z + 0.055, 1], [r + 0.03, z + 0.1, 1], [r - 0.07, z + 0.1, 1], [r - 0.07, z - 0.1, 1], [r + 0.04, z - 0.1, 1], [r + 0.07, z - 0.07, 1]]
    : [[r + 0.07, z - 0.1, 1], [r + 0.07, z + 0.1, 1], [r - 0.07, z + 0.1, 1], [r - 0.07, z - 0.1, 1], [r + 0.07, z - 0.1, 1]]);
  for (let i = 0; i < n; i++) {
    const a = i * step; pb.add('hull', lathe(shell, full ? 7 : lv ? 5 : hi ? 3 : 2, i % 2 ? 3 : 0, a - half, half * 2));
    for (const s of [-1, 1]) add('steel', box(0.014, 0.16, 0.225), at(a + s * half, r, z));
    winding(add, 0.072, gap * r - 0.02, at(a + step / 2, r, z));
    if (full) for (const s of [-1, 1]) for (const f of [-1, 1]) add('chrome', cyl(0.009, 0.009, 0.014, 6), at(a + s * half * 0.72, r + 0.073, z + f * 0.03 - 0.006));
  }
  if (hi) add('glow', torus(r - 0.074, 0.0065, 3, lv ? seg : 14), M4.t(0, 0, z - 0.01));
  // wishbones: two rods from the cowling meet in one joint under the ring, a small damper stands between them
  for (let q = 0; q < 4; q++) {
    const a = TAU / 8 + q * TAU / 4, top = P(a, 0, r - 0.088, z - 0.02);
    if (!hi) { rod(add, 'steel', P(a, 0, hull - 0.02, z - back * 0.6), top, 0.035, 4); continue; }
    for (const s of [-1, 1]) {
      const foot = P(a, s * 0.075, hull + 0.034, z - back); rod(add, 'steel', foot, top, 0.0165, lv ? 7 : 5);
      add('dark', box(0.05, 0.06, 0.09), at(a + s * 0.075 / hull, hull + 0.012, z - back));
    }
    if (!lv) { add('dark', box(0.075, 0.05, 0.08), at(a, r - 0.083, z - 0.02)); continue; }
    add('chrome', cyl(0.017, 0.017, 0.21, 7).rotateZ(Math.PI / 2), at(a, hull + 0.034, z - back));
    add('dark', box(0.075, 0.05, 0.08), at(a, r - 0.083, z - 0.02)); add('chrome', cyl(0.018, 0.018, 0.1, 7).rotateZ(Math.PI / 2), at(a, r - 0.095, z - 0.02));
    ram(add, P(a, 0, hull + 0.022, z - back + 0.06), P(a, 0, r - 0.1, z - 0.07), 0.017, 6);
  }
}

/** Outrigger of the saucer: root on the hull, elbow, forearm, a coil at its tip. `detail` 0 = Gegner, 1 = own racer, 2 = from Ultra. */
export function jointArm(add: Add, root: THREE.Vector3, elbow: THREE.Vector3, tip: THREE.Vector3, detail: 0 | 1 | 2) {
  const n = detail > 1 ? 9 : detail ? 7 : 5, flat = new THREE.Vector3().subVectors(tip, root).setY(0).normalize(), side = new THREE.Vector3(-flat.z, 0, flat.x), off = (p: THREE.Vector3, s: number, y = 0) => p.clone().addScaledVector(side, s).add(new THREE.Vector3(0, y, 0));
  const pin = new THREE.Matrix4().compose(elbow, new THREE.Quaternion().setFromUnitVectors(UP, side), new THREE.Vector3(1, 1, 1));
  for (const s of detail ? [-0.042, 0.042] : [0]) rod(add, 'steel', off(root, s), off(elbow, s), detail ? 0.02 : 0.038, n);
  add('dark', cyl(0.056, 0.056, detail ? 0.06 : 0.1, n + 2), pin); if (detail) add('chrome', cyl(0.022, 0.022, 0.14, n), pin);
  const fore = between(elbow, tip), len = elbow.distanceTo(tip); add('hull', detail ? rbox(0.062, len, 0.075, 0.012) : new THREE.BoxGeometry(0.062, len, 0.075), fore, [0, 0, 3]);
  if (detail) ram(add, off(root.clone().lerp(elbow, 0.3), 0, 0.045), off(elbow.clone().lerp(tip, 0.42), 0, 0.055), 0.019, n - 1);
  // the coil: its axis points away from the hull
  const c = new THREE.Matrix4().compose(tip, new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), flat), new THREE.Vector3(1, 1, 1)), put = (x: number) => c.clone().multiply(M4.t(x, 0, 0));
  winding(add, 0.078, 0.13, c, detail ? 'copper' : 'steel');
  for (const x of [-0.072, 0.072]) add('dark', cyl(0.094, 0.094, 0.018, n + 3).rotateZ(Math.PI / 2), put(x));
  add('dark', cyl(0.03, 0.058, 0.05, n + 1).rotateZ(-Math.PI / 2), put(0.105)); add('glow', sphere(0.036, detail ? 8 : 6, detail ? 6 : 4), put(0.135));
}
