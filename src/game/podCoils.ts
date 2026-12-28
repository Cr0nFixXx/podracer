// Field coils one can see, and arms with joints (plan 3MD, Quartett V-4). The ring before each intake is no hoop any more: eight painted
// shells sit on a dark core, copper is wound in the gaps between them, and four wishbones carry it. The saucer reaches out with the same
// joints. Engine space: z forward, angles from the top towards +X. Material-free, runs in the node audit.
import * as THREE from 'three';
import { forgeLevel } from './forge';
import { M4, cyl, rbox, sphere, torus, type MatKey } from './podKit';

const UP = new THREE.Vector3(0, 1, 0);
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
