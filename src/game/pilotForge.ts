// Drivers in full quality (plan step 3J), first used by the Cinder: suit with folds, harness, gloves that really grip the levers, a sculpted
// helmet. Everything is our own design. Same joints as the plain figure in podCockpits.ts (pilotMotion.ts moves both alike):
//   1 torso · 2 head · 3 / 6 upper arm · 4 / 7 forearm · 5 / 8 hand and lever
// Built in the pilot's own frame: x to the pod's +x, y up, z forward, origin at the hip. Material-free, runs in the node audit.
import * as THREE from 'three';
import { boltParts, plate, turned, type Surf } from './forge';
import { M4, rbox, torus, tube, type PartBuilder } from './podKit';

type P3 = THREE.Vector3;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), HALF = Math.PI / 2;
const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v), ease = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const table = (rows: [number, number][]) => (t: number) => { let i = 0; while (i < rows.length - 2 && t > rows[i + 1][0]) i++; const [a, p] = rows[i], [b, q] = rows[i + 1]; return p + (q - p) * ease(a, b, t); };

/** Closed skin from rings: `at(u, v)` with u round the body (0 … 1) and v along it. Normals run through the seam. */
export function skin(nu: number, nv: number, at: (u: number, v: number, o: P3) => void) {
  const w = nu + 1, pos = new Float32Array(w * (nv + 1) * 3), uv = new Float32Array(w * (nv + 1) * 2), idx: number[] = [], p = V(0, 0, 0), last = V(0, 0, 0); let run = 0;
  for (let j = 0; j <= nv; j++) {
    let round = 0;
    for (let i = 0; i <= nu; i++) {
      const k = j * w + i; at((i % nu) / nu, j / nv, p); pos.set([p.x, p.y, p.z], k * 3); if (i) round += p.distanceTo(last); last.copy(p);
      if (i === 0 && j) run += Math.hypot(p.x - pos[(k - w) * 3], p.y - pos[(k - w) * 3 + 1], p.z - pos[(k - w) * 3 + 2]); uv.set([round, run], k * 2);
      if (i < nu && j < nv) idx.push(k, k + 1, k + w + 1, k, k + w + 1, k + w);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const n = g.attributes.normal as THREE.BufferAttribute, a = V(0, 0, 0), b = V(0, 0, 0);
  for (let j = 0; j <= nv; j++) { const k = j * w; a.fromBufferAttribute(n, k).add(b.fromBufferAttribute(n, k + nu)).normalize(); n.setXYZ(k, a.x, a.y, a.z); n.setXYZ(k + nu, a.x, a.y, a.z); }
  return g;
}
/** Sleeve, finger or strap: a round body along a smooth line, with its own radius everywhere and closed ends. `fold` moves the skin out or in. */
export function limb(pts: P3[], r: (t: number) => number, nu: number, nv: number, fold?: (t: number, a: number) => number) {
  const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), f = c.computeFrenetFrames(nv, false), q = V(0, 0, 0);
  // one frame carried along, so the skin never twists
  let side = f.normals[0].clone(); const N: P3[] = [], B: P3[] = [];
  for (let j = 0; j <= nv; j++) { side = side.clone().addScaledVector(f.tangents[j], -side.dot(f.tangents[j])).normalize(); N.push(side); B.push(V(0, 0, 0).crossVectors(f.tangents[j], side)); }
  return skin(nu, nv, (u, v, o) => {
    const j = Math.round(v * nv), a = u * Math.PI * 2, end = Math.min(1, Math.sqrt(Math.max(0, 1 - (1 - Math.min(v, 1 - v) * nv / 1.6) ** 2)) + (Math.min(v, 1 - v) * nv > 1.6 ? 1 : 0));
    const R = (r(v) + (fold ? fold(v, a) : 0)) * (j === 0 || j === nv ? 0 : Math.max(0.35, end)); c.getPointAt(v, q); o.copy(q).addScaledVector(N[j], Math.cos(a) * R).addScaledVector(B[j], Math.sin(a) * R);
  });
}

/** Open piece of a surface without thickness: the plain stages use it instead of a forged plate. `lift` moves it away from the middle. */
export function patch(S: Surf, u0: number, u1: number, v0: number, v1: number, nu: number, nv: number, lift: number) {
  const w = nu + 1, pos: number[] = [], uv: number[] = [], idx: number[] = [], p = V(0, 0, 0);
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { S(u0 + (u1 - u0) * i / nu, v0 + (v1 - v0) * j / nv, p); p.multiplyScalar(1 + lift / Math.max(0.02, p.length())); pos.push(p.x, p.y, p.z); uv.push(i / nu * 0.1, j / nv * 0.1); if (i < nu && j < nv) { const k = j * w + i; idx.push(k, k + 1, k + w + 1, k, k + w + 1, k + w); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

// ------------------------------------------------------------------ body
/** Half width and half depth of the body between hip (0) and neck (1), and how far its middle line leans forward. */
const WIDE = table([[0, 0.17], [0.14, 0.178], [0.36, 0.163], [0.62, 0.188], [0.8, 0.205], [0.9, 0.17], [0.965, 0.088], [1, 0.07]]), DEEP = table([[0, 0.118], [0.2, 0.125], [0.42, 0.112], [0.68, 0.132], [0.84, 0.118], [0.95, 0.075], [1, 0.064]]);
const LEAN = (v: number) => 0.02 + 0.105 * v, TALL = 0.575;
/** a point of the chest: `x` across (-1 … 1), v up the body, on the front (+1) or back (-1) */
const chest: (front: 1 | -1) => Surf = front => (x, v, o) => { const e = 2.35, q = Math.max(0, 1 - Math.abs(x) ** e) ** (1 / e); o.set(x * WIDE(v), v * TALL, LEAN(v) + front * q * DEEP(v)); };

export function forgeTorso(pp: PartBuilder, at: (m: THREE.Matrix4) => THREE.Matrix4, fine: boolean) {
  const I = at(new THREE.Matrix4()), e = 2.35;
  pp.add('suit', skin(fine ? 56 : 18, fine ? 44 : 12, (u, v, o) => {
    const a = u * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), w = WIDE(v), d = DEEP(v), r = (Math.abs(c / w) ** e + Math.abs(s / d) ** e) ** (-1 / e), shut = v <= 0 || v >= 1 ? 0 : 1;
    // the cloth gathers at the waist and is pulled tight over chest and shoulders
    const fold = 0.0045 * Math.sin(v * 58 + Math.sin(a * 2 + 0.6) * 2.4) * Math.sin(a * 3 + v * 7) * (1 - ease(0.4, 0.75, v)) + 0.002 * Math.sin(a * 9 + v * 31);
    o.set(c * (r + fold) * shut, clamp(v, 0, 1) * TALL, LEAN(v) + s * (r + fold) * shut);
  }), I);
  const band = (S: Surf, x: (v: number) => number, half: number, v0: number, v1: number, key: 'leather' | 'rubber' | 'carbon', th = 0.005) => pp.add(key, plate((u, v, o) => S(x(v) + u, v, o), -half, half, v0, v1, { th, bev: 0.0015, rad: 0.006, lift: 0.004, out: S === F ? 1 : -1, cell: 0.03 }).skin, I);
  if (!fine) {
    pp.add('carbon', rbox(0.12, 0.074, 0.034, 0), at(M4.trs(0, 0.37, 0.236, -0.2, 0, 0))); pp.add('leather', torus(0.071, 0.017, 6, 14), at(M4.trs(0, 0.562, 0.122, HALF - 0.12, 0, 0, 1.08, 1, 1)));
    for (const s of [-1, 1]) pp.add('rubber', patch(chest(1), s * 0.33 - 0.1, s * 0.33 + 0.1, 0.42, 0.92, 1, 5, 0.007), I); return;
  }
  const F = chest(1), R = chest(-1), fromTo = (a: number, b: number, v0: number, v1: number) => (v: number) => a + (b - a) * clamp((v - v0) / (v1 - v0));
  for (const s of [-1, 1]) {
    band(F, fromTo(s * 0.1, s * 0.52, 0.4, 0.93), 0.1, 0.4, 0.93, 'rubber'); band(F, fromTo(s * 0.85, s * 0.12, 0.12, 0.36), 0.12, 0.13, 0.35, 'rubber'); band(R, fromTo(s * 0.16, s * 0.5, 0.5, 0.93), 0.1, 0.5, 0.93, 'rubber');
    // shoulder shells on foam, two bolts each
    const S: Surf = (u, v, o) => { const l = 0.092; o.set(Math.sin(u) * Math.cos(v) * l * 1.05, Math.cos(u) * Math.cos(v) * l * 0.82, Math.sin(v) * l * 1.2); };
    const pad = at(M4.trs(s * 0.222, 0.438, 0.093, 0.1, 0, -s * 0.52)); pp.add('rubber', plate(S, -0.95, 0.95, -0.85, 0.85, { th: 0.009, bev: 0.004, rad: 0.035, cell: 0.03, out: -1 }).skin, pad);
    pp.add('carbon', plate(S, -0.8, 0.8, -0.7, 0.7, { th: 0.007, bev: 0.003, rad: 0.03, lift: 0.009, cell: 0.026, out: -1, feat: [{ k: 'groove', x0: 0.12, x1: 0.88, y0: 0.12, y1: 0.88, d: 0.002, w: 0.004 }] }).skin, pad);
    for (const z of [-0.055, 0.055]) for (const g of boltParts(0.0038, false)) pp.add('steel', g, pad.clone().multiply(M4.t(0, 0.0855 - z * z * 4, z)));
    // straps end in a buckle
    const q = V(0, 0, 0); F(s * 0.33, 0.7, q); pp.add('steel', rbox(0.05, 0.016, 0.01, 0.003), at(M4.trs(q.x, q.y, q.z + 0.012, -0.25, 0, -s * 0.24))); pp.add('chrome', rbox(0.032, 0.006, 0.012, 0.002), at(M4.trs(q.x, q.y + 0.002, q.z + 0.014, -0.25, 0, -s * 0.24)));
  }
  // rotary lock, telemetry pack with its loom, padded collar
  const lock = V(0, 0, 0); F(0, 0.385, lock); pp.add('steel', turned(0.031, 0.034, 0.014, 28).rotateX(HALF), at(M4.trs(lock.x, lock.y, lock.z + 0.012, -0.08, 0, 0))); pp.add('hull', turned(0.019, 0.021, 0.01, 24).rotateX(HALF), at(M4.trs(0, lock.y, lock.z + 0.022, -0.08, 0, 0)), [0, 0, 3]);
  const pack = V(0, 0, 0); F(0, 0.64, pack); pp.add('carbon', rbox(0.12, 0.074, 0.034, 0.008), at(M4.trs(0, pack.y, pack.z + 0.016, -0.2, 0, 0))); pp.add('glow', rbox(0.026, 0.005, 0.003, 0.001), at(M4.trs(0.03, pack.y + 0.018, pack.z + 0.037, -0.2, 0, 0)));
  for (let i = 0; i < 3; i++) pp.add('steel', turned(0.006, 0.0065, 0.012, 10).rotateX(HALF), at(M4.trs(-0.034 + i * 0.019, pack.y - 0.012, pack.z + 0.036, -0.2, 0, 0)));
  pp.add('rubber', tube([V(-0.05, pack.y - 0.03, pack.z + 0.02), V(-0.1, pack.y - 0.09, pack.z + 0.01), V(-0.17, pack.y - 0.16, pack.z - 0.05), V(-0.2, pack.y - 0.27, pack.z - 0.15)], 0.007, fine ? 18 : 8, 7).applyMatrix4(I));
  for (const [y, r, z, k] of [[0.553, 0.072, 0.12, 0.0165], [0.577, 0.065, 0.125, 0.0135]] as const) pp.add('leather', torus(r, k, fine ? 12 : 8, fine ? 36 : 18), at(M4.trs(0, y, z, HALF - 0.12, 0, 0, 1.08, 1, 1)));
}

// ------------------------------------------------------------------ arms and hands
/** Upper arm (body, hidden from the seat camera) and forearm (stays in view). Points in cockpit space, `s` = size of the figure. */
export function forgeArm(body: PartBuilder, view: PartBuilder, shoulder: P3, elbow: P3, hand: P3, s: number, side: number, fine: boolean, joint: number) {
  const nu = fine ? 26 : 9, crease = (n: number, a: number) => (t: number, u: number) => a * Math.sin(t * n + Math.sin(u + 0.7) * 1.7) * (0.55 + 0.45 * Math.sin(u * 2 + t * 5));
  body.joint = joint; view.joint = joint + 1;
  const mid = shoulder.clone().lerp(elbow, 0.5).add(V(side * 0.006, -0.004, 0)); body.add('suit', limb([shoulder.clone().add(V(-side * 0.02, 0.01, 0)), mid, elbow], table([[0, 0.066 * s], [0.25, 0.063 * s], [0.75, 0.05 * s], [1, 0.047 * s]]), nu, fine ? 30 : 7, crease(34, fine ? 0.0032 : 0)));
  const wrist = wristOf(elbow, hand, s, side), half = elbow.clone().lerp(wrist, 0.45).add(V(side * 0.008, 0.004, 0));
  view.add('suit', limb([elbow, half, wrist], table([[0, 0.05 * s], [0.3, 0.052 * s], [0.8, 0.037 * s], [1, 0.033 * s]]), nu, fine ? 34 : 8, crease(40, fine ? 0.0028 : 0)));
  if (!fine) return;
  // elbow cap with a strap
  const dir = V(0, 0, 0).subVectors(wrist, shoulder).normalize(), out = V(side * 0.75, -0.55, -0.3).addScaledVector(dir, -V(side * 0.75, -0.55, -0.3).dot(dir)).normalize();
  const cap = new THREE.Matrix4().makeBasis(V(0, 0, 0).crossVectors(out, dir), out, dir).setPosition(elbow.clone().addScaledVector(out, 0.012 * s));
  const S: Surf = (u, v, o) => o.set(Math.sin(u) * Math.cos(v) * 0.05 * s, Math.cos(u) * Math.cos(v) * 0.05 * s, Math.sin(v) * 0.062 * s);
  view.add('carbon', plate(S, -0.85, 0.85, -0.8, 0.8, { th: 0.006, bev: 0.0025, rad: 0.02, lift: 0.004, cell: 0.03, out: -1, feat: [{ k: 'raise', x0: 0.34, x1: 0.66, y0: 0.2, y1: 0.8, d: 0.003 }] }).skin, cap);
}
/** where the sleeve ends: behind and outside of the lever */
const wristOf = (elbow: P3, hand: P3, s: number, side: number) => hand.clone().add(V(side * 0.026 * s, -0.05 * s, -0.052 * s)).lerp(elbow, 0.1);

/** Joint of the left glove, the right one follows. The levers keep joints 5 and 8, so a hand can let go of them (cheer, pilotMotion.ts). */
export const GLOVE = 9;
/** Right or left hand closed round the grip of a lever that stands upright through `hand` (its top end). */
export function forgeGlove(pb: PartBuilder, elbow: P3, hand: P3, s: number, side: number, fine: boolean, joint: number) {
  pb.joint = GLOVE + (joint - 3) / 3; const at = (x: number, y: number, z: number) => V(hand.x + side * x * s, hand.y + y * s, hand.z + z * s), n = fine ? 14 : 6, wrist = wristOf(elbow, hand, s, side);
  // back of the hand: broad at the knuckles, narrow at the wrist
  pb.add('suit', limb([wrist, at(0.036, -0.05, -0.026), at(0.044, -0.046, 0.004), at(0.04, -0.045, 0.026)], table([[0, 0.031 * s], [0.4, 0.035 * s], [0.75, 0.039 * s], [1, 0.03 * s]]), fine ? 22 : 8, fine ? 16 : 5, (t, a) => 0.0012 * Math.sin(a * 5 + t * 20)));
  for (let j = 0; j < 4; j++) { // fingers curl round the front to the inner side, the little finger tucks in
    const y = -0.014 - j * 0.0208, k = [0.98, 1.05, 1, 0.86][j], r = [0.0106, 0.011, 0.0107, 0.0095][j] * s, tip = [0.0, 0.004, 0.002, -0.004][j];
    pb.add('leather', limb([at(0.044 * k, y - 0.002, 0.012), at(0.043 * k, y, 0.036), at(0.022, y + 0.001, 0.0515 * k), at(-0.008, y, 0.05 * k), at(-0.031, y - 0.001, 0.033), at(-0.035, y - 0.002, 0.012 + tip)], t => r * (1 + 0.1 * Math.exp(-(((t - 0.24) * 13) ** 2)) + 0.07 * Math.exp(-(((t - 0.6) * 13) ** 2)) - 0.12 * ease(0.85, 1, t)), n, fine ? 26 : 6));
    // armour over the first joint, grip pad on the last
    if (fine) { const kn = at(0.0475 * k, y, 0.024); pb.add('carbon', rbox(0.0095 * s, 0.0165 * s, 0.026 * s, 0.0036 * s), M4.trs(kn.x, kn.y, kn.z, 0, side * -0.18, 0)); const pd = at(0.0225, y + 0.001, 0.0605 * k); pb.add('rubber', rbox(0.02 * s, 0.0125 * s, 0.006 * s, 0.002 * s), M4.trs(pd.x, pd.y, pd.z, 0, side * 0.72, 0)); }
  }
  // thumb over the top, on the button
  pb.add('leather', limb([at(0.03, -0.036, -0.03), at(0.016, -0.012, -0.036), at(-0.006, 0.006, -0.026), at(-0.012, 0.0145, -0.004), at(-0.008, 0.015, 0.012)], table([[0, 0.017 * s], [0.35, 0.0145 * s], [0.75, 0.0118 * s], [1, 0.0098 * s]]), n, fine ? 22 : 6));
  // gauntlet: flared cuff along the forearm with a strap and its buckle
  const dir = V(0, 0, 0).subVectors(wrist, elbow).normalize(), M = new THREE.Matrix4().compose(wrist, new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir), V(1, 1, 1)), nz = fine ? 30 : 9;
  pb.add('carbon', turned(0.036 * s, 0.047 * s, 0.07 * s, nz), M.clone().multiply(M4.t(0, -0.028 * s, 0))); if (!fine) { pb.joint = 0; return; } pb.add('suit', torus(0.0475 * s, 0.0034 * s, 8, nz).rotateX(HALF), M.clone().multiply(M4.t(0, -0.063 * s, 0)));
  pb.add('rubber', turned(0.0405 * s, 0.0415 * s, 0.016 * s, nz), M.clone().multiply(M4.t(0, -0.022 * s, 0))); pb.add('steel', rbox(0.02 * s, 0.02 * s, 0.006 * s, 0.002), M.clone().multiply(M4.trs(side * 0.03 * s, -0.022 * s, -0.029 * s, 0, side * 2.35, 0)));
  pb.joint = 0;
}

/** Throttle lever: slotted gate with marks on the floor, shaft, ribbed grip, button under the thumb, boost trigger. `foot` = where it turns. */
export function forgeLever(pb: PartBuilder, foot: P3, hand: P3, s: number, side: number, fine: boolean, joint: number) {
  pb.add('carbon', rbox(0.12, 0.03, 0.25, 0.008), M4.t(foot.x, foot.y - 0.03, foot.z)); pb.add('steel', rbox(0.094, 0.008, 0.22, 0.003), M4.t(foot.x, foot.y - 0.012, foot.z)); pb.add('dark', rbox(0.022, 0.004, 0.18, 0.001), M4.t(foot.x, foot.y - 0.0075, foot.z));
  if (fine) for (let i = 0; i < 9; i++) pb.add('hull', rbox(i % 4 ? 0.01 : 0.018, 0.002, 0.003, 0.0005), M4.t(foot.x + side * 0.026, foot.y - 0.0075, foot.z - 0.08 + i * 0.02), [0, 0, 3]);
  pb.joint = joint + 2; const top = hand.clone(), low = hand.clone().add(V(0, -0.115 * s, 0));
  pb.add('steel', tube([foot, foot.clone().lerp(low, 0.5).add(V(0, 0, -0.012)), low], 0.0125, fine ? 14 : 3, fine ? 14 : 6)); pb.add('rubber', turned(0.03, 0.036, 0.05, fine ? 24 : 7), M4.t(foot.x, foot.y + 0.012, foot.z));
  pb.add('rubber', turned(0.0215 * s, 0.0235 * s, 0.108 * s, fine ? 28 : 8), M4.t(top.x, top.y - 0.056 * s, top.z)); if (fine) for (let i = 0; i < 7; i++) pb.add('rubber', torus(0.0228 * s, 0.0016 * s, 6, 24).rotateX(HALF), M4.t(top.x, top.y - (0.018 + i * 0.014) * s, top.z));
  pb.add('steel', turned(0.0245 * s, 0.0225 * s, 0.009 * s, fine ? 28 : 8), M4.t(top.x, top.y + 0.001 * s, top.z)); pb.add('steel', turned(0.026 * s, 0.026 * s, 0.007 * s, fine ? 28 : 8), M4.t(low.x, low.y + 0.003 * s, low.z));
  pb.add('glow', turned(0.0085 * s, 0.0095 * s, 0.006 * s, 16), M4.t(top.x, top.y + 0.0075 * s, top.z)); pb.add('hull', rbox(0.011 * s, 0.03 * s, 0.012 * s, 0.003 * s), M4.trs(top.x, top.y - 0.006 * s, top.z + 0.026 * s, 0.25, 0, 0), [0, 0, 3]);
  if (fine) pb.add('rubber', tube([V(low.x, low.y, low.z - 0.02), V(low.x + side * 0.01, low.y - 0.06, low.z - 0.05), V(foot.x + side * 0.02, foot.y + 0.09, foot.z - 0.06), V(foot.x + side * 0.03, foot.y - 0.01, foot.z - 0.07)], 0.0055, fine ? 16 : 6, 6)); pb.joint = 0;
}

// ------------------------------------------------------------------ helmet of Yara Venn
/* Our own shape: a shell drawn back like a drop, chin bar with a keel, brow edge over the visor, low comb that splits into two fins at the back. */
const shellAt: Surf = (az, el, o) => {
  const c = Math.cos(el), x = Math.sin(az) * c, y = Math.sin(el), z = Math.cos(az) * c, front = ease(0.1, 0.95, z), low = ease(0.05, 0.85, -y), back = ease(0.1, 1, -z), top = ease(0.1, 0.9, y);
  const comb = 0.0085 * Math.exp(-((x / 0.13) ** 2)) * ease(-0.05, 0.45, y), brow = 0.0055 * ease(0.36, 0.44, y) * front;
  const rx = 0.121 * (1 - 0.17 * low) + brow * 0.4, ry = 0.144 * (y < 0 ? 0.97 : 1) + comb, rz = 0.153 + 0.034 * front * low + 0.036 * back * (0.3 + 0.7 * top) + brow;
  const flat = (Math.abs(x) ** 2.5 + Math.abs(z) ** 2.5 + 1e-9) ** (-1 / 2.5) * Math.hypot(x, z) || 1, sq = 1 + (Math.min(1.16, flat) - 1) * 0.6; // fuller at the temples than a ball
  o.set(x * rx * sq * (1 - 0.12 * back * top), y * ry - 0.014 * back * top, z * rz * (1 + (sq - 1) * 0.5));
};
export function forgeHelmet(pp: PartBuilder, at: (m: THREE.Matrix4) => THREE.Matrix4, head: P3, fine: boolean) {
  const H = at(M4.t(head.x, head.y + 0.012, head.z)), on = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => H.clone().multiply(M4.trs(x, y, z, rx, ry, rz)), cell = fine ? 0.016 : 0.04, p = V(0, 0, 0), q = V(0, 0, 0);
  pp.add('suit', skin(fine ? 88 : 22, fine ? 60 : 13, (u, v, o) => { const el = -1.16 + v * (HALF + 1.16); shellAt(u * Math.PI * 2 - Math.PI, el, o); }).applyMatrix4(H));
  // visor in its gasket, both cut from the surface of the shell
  const half = 1.24, lowE = -0.27, topE = 0.37;
  if (!fine) {
    pp.add('visor', patch(shellAt, -half, half, lowE, topE, 12, 3, 0.004).applyMatrix4(H)); pp.add('leather', torus(0.093, 0.017, 5, 14).rotateX(HALF), on(0, -0.128, -0.006, 0.08));
    for (const s of [-1, 1]) { pp.add('carbon', patch(shellAt, s * 0.4 - 0.23, s * 0.4 + 0.23, -0.74, -0.42, 2, 2, 0.003).applyMatrix4(H)); shellAt(s * 1.42, 0.03, p); pp.add('carbon', turned(0.0225, 0.031, 0.02, 9), on(p.x * 0.985, p.y, p.z, 0, 0, -s * HALF)); }
    return;
  }
  pp.add('rubber', plate(shellAt, -half - 0.05, half + 0.05, lowE - 0.055, topE + 0.045, { th: 0.0036, bev: 0.0016, rad: 0.05, lift: 0.0006, cell }).skin.applyMatrix4(H));
  pp.add('visor', plate(shellAt, -half, half, lowE, topE, { th: 0.0032, bev: 0.0014, rad: 0.042, lift: 0.0034, cell }).skin.applyMatrix4(H));
  // chin: three slots each side behind a mesh, breathing hose
  for (const s of [-1, 1]) {
    pp.add('carbon', plate(shellAt, s * 0.4 - 0.23, s * 0.4 + 0.23, -0.74, -0.42, { th: 0.0045, bev: 0.0018, rad: 0.014, lift: 0.0005, cell: 0.014, feat: [{ k: 'louver', x0: 0.12, x1: 0.88, y0: 0.16, y1: 0.84, d: 0.0036, n: 4 }] }).skin.applyMatrix4(H));
    // hinge of the visor with a knurled cap
    shellAt(s * 1.42, 0.03, p); shellAt(s * 1.42, 0.03, q); const hub = on(p.x * 0.985, p.y, p.z, 0, 0, -s * HALF); pp.add('carbon', turned(0.027, 0.031, 0.013, fine ? 30 : 14), hub.clone().multiply(M4.t(0, 0.004, 0))); pp.add('steel', turned(0.0165, 0.0185, 0.008, fine ? 24 : 12), hub.clone().multiply(M4.t(0, 0.0135, 0)));
    if (fine) { for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; pp.add('dark', rbox(0.0022, 0.0065, 0.0045, 0.0006), hub.clone().multiply(M4.trs(Math.cos(a) * 0.0175, 0.0135, Math.sin(a) * 0.0175, 0, -a, 0))); } for (const g of boltParts(0.0042, true)) pp.add('dark', g, hub.clone().multiply(M4.t(0, 0.0165, 0))); }
    // comb: a rail along the crown that ends in a fin
    pp.add('carbon', plate((u, v, o) => { shellAt(0, 0, o); const e = v < HALF ? v : Math.PI - v, b = v > HALF; shellAt(b ? Math.PI : 0, e, o); o.x = s * (0.021 + 0.018 * ease(1.2, 2.5, v)) + u; }, -0.0055, 0.0055, 0.72, 2.62, { th: 0.0085, bev: 0.003, rad: 0.004, lift: -0.0015, cell: 0.02 }).skin.applyMatrix4(H));
    pp.add('carbon', plate((u, v, o) => o.set(s * 0.037, u, v), -0.02, 0.026, -0.05, 0.05, { th: 0.004, bev: 0.0016, rad: 0.012, lift: -0.002, cell: 0.02 }).skin.applyMatrix4(on(0, 0.055, -0.168, 0.55)));
    pp.add('glow', plate(shellAt, s * 2.35 - 0.12, s * 2.35 + 0.12, -0.02, 0.03, { th: 0.002, bev: 0.0006, rad: 0.003, lift: 0.0002, cell: 0.03 }).skin.applyMatrix4(H));
  }
  // air scoop over the brow, band in the second colour, number plate free of numbers
  pp.add('carbon', plate(shellAt, -0.2, 0.2, 0.52, 0.72, { th: 0.007, bev: 0.0028, rad: 0.014, lift: 0, cell: 0.014, feat: [{ k: 'sink', x0: 0.14, x1: 0.86, y0: 0.2, y1: 0.62, d: 0.005 }] }).skin.applyMatrix4(H));
  for (const s of [-1, 1]) pp.add('hull', plate(shellAt, s * 1.75 - 0.3, s * 1.75 + 0.3, 0.3, 0.41, { th: 0.0012, bev: 0.0004, rad: 0.004, lift: 0.0001, cell: 0.03 }).skin.applyMatrix4(H), undefined, [0, 0, 3]);
  // roll under the shell and the hose to the pack on the chest
  pp.add('leather', torus(0.093, 0.017, fine ? 12 : 8, fine ? 40 : 20).rotateX(HALF), on(0, -0.128, -0.006, 0.08));
  pp.add('rubber', tube([V(0.05, -0.108, 0.115), V(0.078, -0.16, 0.13), V(0.085, -0.215, 0.09), V(0.06, -0.26, 0.05)], 0.0105, fine ? 22 : 8, 8).applyMatrix4(H));
}
