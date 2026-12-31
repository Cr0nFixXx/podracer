// Schwenkflügel (plan step 3C, first on the Stiletto N-2): four slender blades lie flush in titanium trays round the bow. They are hinged at
// the front and fold out into an X, like the ribs of an umbrella. All of them are swept the same way round, so from the front the open cross
// looks like a pinwheel. Also here: canards on a leaf spring, they bend while the racer brakes.
// Engine space: z forward, phi = 0 on top, increasing towards +X. Material-free, runs in the node audit.
import * as THREE from 'three';
import { ALLOY } from './forge';
import { M4, cyl, foil, lathe, prof, rbox, type PartBuilder } from './podKit';
import { winding } from './podCoils';

const { PI, max, sign } = Math;

/** Feeler of the Cicada: three links with knuckles, a faceted sensor head with a lens at the end. `a` = side it leans to. */
export function feeler(pb: PartBuilder, x: number, a: number, hi: boolean) {
  const P = [[0.2, 0.735, 4.55], [0.36, 1.2, 5.0], [0.5, 1.36, 5.55], [0.56, 1.4, 6.05]].map(([u, y, z]) => new THREE.Vector3(x + a * u, y, z)), Y = new THREE.Vector3(0, 1, 0);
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
