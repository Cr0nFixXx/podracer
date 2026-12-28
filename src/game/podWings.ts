// Schwenkflügel (plan step 3C, first on the Stiletto N-2): four slender blades lie flush in titanium trays round the bow. They are hinged at
// the front and fold out into an X, like the ribs of an umbrella. All of them are swept the same way round, so from the front the open cross
// looks like a pinwheel. Also here: canards on a leaf spring, they bend while the racer brakes.
// Engine space: z forward, phi = 0 on top, increasing towards +X. Material-free, runs in the node audit.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ALLOY, forgeLevel } from './forge';
import { M4, cyl, foil, lathe, prof, rbox, type PartBuilder } from './podKit';
import { cowlArc, plateOf } from './podFans';
import { hingeOf, liveryTag, paintOf, skinAt, thickOf, type SegmentRing } from './podRings';
import { winding } from './podCoils';

const { PI, sin, cos, sqrt, max, sign } = Math;
/** depth of a tray under the skin (m) */
const DEEP = 0.07;
/** Outline at `s` (0 hinge … 1 tip): middle and half width as shares of half the tray. One edge runs almost straight, the other falls back to the tip. */
export const outline = (s: number): [number, number] => {
  const w = s < 0.1 ? 1 : 1 - 0.68 * ((s - 0.1) / 0.9) ** 1.2, tip = s > 0.92 ? sqrt(max(0, 1 - ((s - 0.92) / 0.08) ** 2 * 0.85)) : 1;
  return [0.66 * (1 - w), w * tip];
};

/** Wing of an insect: narrow at the hinge, widest at two thirds, round at the end. */
const wasp = (s: number): [number, number] => [0, (0.5 + 0.48 * sin(Math.min(1, s / 0.66) * PI / 2)) * (s > 0.7 ? sqrt(max(0, 1 - ((s - 0.7) / 0.3) ** 2 * 0.93)) : 1)];
const formOf = (ring: SegmentRing) => (ring.wings!.form === 'wasp' ? wasp : outline);

/** The blade in the space of its hinge: outside flush with the cowling, inside bellied like a wing section. */
export function wingBlade(ring: SegmentRing, seg: number) {
  const lv = forgeLevel(), W = ring.wings!, t = thickOf(ring), half = W.half - 0.004 / skinAt(ring, ring.z1), [outside, inside] = paintOf(ring), h = hingeOf(ring);
  const g = plateOf(ring, -half, half, 0, t, lv === 2 ? 16 : lv ? 10 : seg >= 24 ? 6 : 3, lv === 2 ? 10 : lv ? 6 : seg >= 24 ? 4 : 2, { form: formOf(ring), thick: (s, q) => t * (1 - 0.62 * q * q) * (1 - 0.3 * s) });
  const parts = [liveryTag(g.top, outside), liveryTag(g.under, inside)]; g.top = g.under = null!;
  if (seg >= 24) { const z = ring.z1 - 0.62, [m] = formOf(ring)(0.55); parts.push(liveryTag(rbox(0.045, 0.034, 0.1, 0.005).translate(m * half * skinAt(ring, z) * 0.6, skinAt(ring, z) - h.r - t - 0.008, z - h.z), inside)); } // lug of the ram
  const out = mergeGeometries(parts, false)!; parts.forEach(p => p.dispose()); return out;
}

/** What stays on the engine: the cowling between the blades and the four trays. */
export function wingBay(pb: PartBuilder, ring: SegmentRing, seg: number, L: number) {
  const W = ring.wings!, lv = forgeLevel(), turn = 2 * PI, [rA, zA] = ring.skin[0], [rB, zB] = ring.skin[ring.skin.length - 1], mid = (zA + zB) / 2, rm = skinAt(ring, mid), long = Math.hypot(zB - zA, rB - rA), slope = Math.atan2(rA - rB, zB - zA);
  const slots = W.at.map(a => ((a % turn) + turn) % turn).sort((a, b) => a - b), at = (a: number, r: number, z: number) => M4.trs(sin(a) * r, cos(a) * r, z, 0, 0, -a), O = new THREE.Vector3();
  slots.forEach((a, i) => cowlArc(pb, ring, a + W.half, (slots[i + 1] ?? slots[0] + turn) - W.half, seg, L, O));
  for (const a of slots) {
    pb.alloy = ALLOY.titan; pb.add('steel', lathe(prof([[rA - DEEP, zA + 0.004], [rB - DEEP, zB - 0.004]]), lv ? 5 : seg >= 24 ? 3 : 1, 0, a - W.half, W.half * 2));
    if (seg >= 20) for (const s of [-1, 1]) pb.add('steel', new THREE.BoxGeometry(0.008, DEEP, long * 0.99), at(a + s * W.half, rm - DEEP / 2 - 0.001, mid).multiply(M4.trs(0, 0, 0, slope, 0, 0)));
    pb.alloy = ALLOY.own; if (seg < 24) continue;
    const wide = 2 * sin(W.half) * rm; for (const f of lv ? [0.2, 0.42, 0.64] : [0.42]) { const z = zA + (zB - zA) * f; pb.add('dark', lv ? rbox(wide * 0.9, 0.016, 0.022, 0.003) : new THREE.BoxGeometry(wide * 0.9, 0.016, 0.022), at(a, skinAt(ring, z) - DEEP + 0.008, z)); }
    pb.add('dark', lv ? rbox(0.075, 0.034, 0.11, 0.006) : new THREE.BoxGeometry(0.075, 0.034, 0.11), at(a, skinAt(ring, ring.z1 - 0.24) - DEEP + 0.014, ring.z1 - 0.24)); // foot of the ram
    pb.add('chrome', cyl(0.012, 0.012, 0.07, 6).rotateZ(PI / 2), at(a + formOf(ring)(0.93)[0] * W.half, skinAt(ring, ring.z0 + 0.09) - 0.034, ring.z0 + 0.09)); // the catch under the tip
  }
}
/** Hinge pin of a blade. */
export const wingPin = (ring: SegmentRing) => cyl(0.011, 0.011, 2 * sin(ring.wings!.half) * skinAt(ring, ring.z1) * 0.82 * formOf(ring)(0)[1], 6).rotateZ(PI / 2).translate(0, -0.026, -0.012);

/** Shells like the back of an insect: rings with flat facets, each one slides out from under the one before it. From `z1` back to `z0`, `r` = cowling. `lip` = the raised edge, already in the second colour. */
export function facetShells(z0: number, z1: number, r: number, count: number, facets: number) {
  const out: { g: THREE.BufferGeometry; lip: boolean }[] = [], len = (z1 - z0) / count, flat = (rows: [number, number, 1][], mode: number, lip: boolean) => { const g = lathe(prof(rows), facets, mode).toNonIndexed(); g.computeVertexNormals(); out.push({ g, lip }); };
  for (let i = 0; i < count; i++) {
    const b = z1 - i * len, a = b - len * 1.05; // the lip stands proud in the second colour, the back runs down to the shell before it
    flat([[r - 0.02, a, 1], [r + 0.062, a, 1], [r + 0.06, a + 0.085, 1]], 3, true); flat([[r + 0.056, a + 0.085, 1], [r + 0.004, b, 1]], 1, false);
  }
  return out;
}

/** Feeler of the Cicada: three links with knuckles, a faceted sensor head with a lens at the end. `a` = side it leans to. */
export function feeler(pb: PartBuilder, x: number, a: number, hi: boolean) {
  const P = [[0.2, 0.84, 4.55], [0.36, 1.2, 5.0], [0.5, 1.36, 5.55], [0.56, 1.4, 6.05]].map(([u, y, z]) => new THREE.Vector3(x + a * u, y, z)), Y = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < 3; i++) { const d = P[i + 1].clone().sub(P[i]), l = d.length(); pb.add(i === 1 ? 'steel' : 'dark', cyl(0.019 - i * 0.004, 0.024 - i * 0.004, l, hi ? 7 : 4), new THREE.Matrix4().compose(P[i].clone().addScaledVector(d, 0.5), new THREE.Quaternion().setFromUnitVectors(Y, d.normalize()), new THREE.Vector3(1, 1, 1))); }
  if (hi) for (const i of [1, 2]) pb.add('chrome', cyl(0.03 - i * 0.004, 0.03 - i * 0.004, 0.06, 7).rotateZ(PI / 2), M4.t(P[i].x, P[i].y, P[i].z));
  const head = lathe(prof([[0.012, -0.1, 1], [0.05, -0.04, 1], [0.054, 0.03, 1], [0.036, 0.06, 1]]), 6, 3).toNonIndexed(); head.computeVertexNormals(); pb.add('hull', head, M4.t(P[3].x, P[3].y, P[3].z + 0.08));
  pb.add('glow', lathe(prof([[0.035, 0.058], [0.024, 0.074], [0, 0.082]]), hi ? 8 : 5, 0), M4.t(P[3].x, P[3].y, P[3].z + 0.08));
  if (hi) { pb.add('steel', rbox(0.09, 0.05, 0.12, 0.01), M4.t(P[0].x, P[0].y, P[0].z)); for (const s of [-1, 1]) pb.add('chrome', cyl(0.004, 0.004, 0.16, 4).rotateZ(PI / 2 - 0.3 * s), M4.t(P[3].x + s * 0.09, P[3].y + 0.03, P[3].z + 0.05)); }
}

/** A canard on a leaf spring: titanium, 44 cm of span. `m` puts its root on the cowling (y outwards, z forward), `up` = side it bends to while braking. */
export function springCanard(pb: PartBuilder, m: THREE.Matrix4, up: number, hi: boolean) {
  const span = 0.44, g = foil([[-0.24, 0], [0.24, 0], [0.02, span], [-0.13, span]], 0.022, 0.006).rotateY(-PI / 2), at = g.attributes.position, n = at.count, bend = new Float32Array(3 * n), side = new THREE.Vector3(sign(up), 0, 0).transformDirection(m);
  for (let i = 0; i < n; i++) { const d = 0.055 * max(0, at.getY(i) / span) ** 2; bend[3 * i] = side.x * d; bend[3 * i + 1] = side.y * d; bend[3 * i + 2] = 9; } // (9 = moves with the pressure in the brake lines, podMechanics.ts)
  g.setAttribute('aLiv', new THREE.BufferAttribute(bend, 3)); pb.alloy = ALLOY.titan; pb.add('steel', g, m); pb.alloy = ALLOY.own;
  const put = (x: number, y: number, z: number) => m.clone().multiply(M4.t(x, y, z)); pb.add('dark', rbox(0.1, 0.07, 0.4, 0.014), put(0, 0.015, 0));
  if (!hi) return;
  for (const z of [-0.13, 0.13]) winding((k, q, w) => pb.add(k, q, w), 0.03, 0.07, put(0, 0.062, z).multiply(M4.trs(0, 0, 0, 0, PI / 2, 0))); // the springs at its root
  pb.add('chrome', cyl(0.011, 0.011, 0.44, 6).rotateX(PI / 2), put(0, 0.062, 0));
}
