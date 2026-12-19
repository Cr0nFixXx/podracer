// Shared animated exhausts, hinged brakes and attachment points in engine space.
import * as THREE from 'three';
import { PartBuilder, M4, cyl, flameGeo, lathe, prof, radial, rbox, sphere, torus } from './podKit';
import type { FlapGeo } from './podParts';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const HALF = Math.PI / 2;
const SEC: [number, number, number] = [0, 0, 3]; // solid secondary paint

// ------------------------------------------------------------------ shared pieces
/** Animated nozzle petals (petalMaterial): every vertex carries its petal's outward direction (aPet.xy) and how far it moves when
 *  the nozzle is wide open (aPet.z: 0 at the hinge, `swing` at the tip). */
export function petalsFrom(pos: number[], pet: number[], idx: number[]) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aPet', new THREE.Float32BufferAttribute(pet, 3)); g.setIndex(idx); g.computeVertexNormals();
  const out = g.toNonIndexed(); g.dispose(); return out;
}
/** Iris of `np` petals around a round exit: hinge ring (rH, zH) → tip ring (rT, zT). */
function irisPetals(np: number, rH: number, rT: number, zH: number, zT: number, swing: number) {
  const pos: number[] = [], pet: number[] = [], idx: number[] = [];
  for (let q = 0; q < np; q++) {
    const a0 = (q + 0.05) / np * Math.PI * 2, a1 = (q + 0.95) / np * Math.PI * 2, am = (a0 + a1) / 2, b = pos.length / 3;
    for (const [a, z, r, d] of [[a0, zH, rH, 0], [a1, zH, rH, 0], [a0, zT, rT, swing], [a1, zT, rT, swing]]) { pos.push(Math.cos(a) * r, Math.sin(a) * r, z); pet.push(Math.cos(am), Math.sin(am), d); }
    idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
  }
  return petalsFrom(pos, pet, idx);
}
/** Round exhaust nozzle with exit radius `rN` at the rear end `z0`: dark cone, glowing throat, steel rim, iris petals, flames. */
export function roundNozzle(pb: PartBuilder, rN: number, z0: number, L: number, seg: number, hi: boolean) {
  const zi = z0 + 0.07 * L; // throat plane
  pb.add('dark', lathe(prof([[0, zi], [rN * 0.78, zi, 1], [rN * 0.81, zi - 0.01 * L], [rN * 0.89, z0, 1], [rN, z0]]), seg, 0));
  pb.add('glow', new THREE.CircleGeometry(rN * 0.68, seg).rotateY(Math.PI).translate(0, 0, zi - 0.01));
  pb.add('glow', torus(rN * 0.81, rN * 0.024, 6, seg), M4.t(0, 0, z0 + 0.035 * L));
  pb.add('steel', torus(rN * 1.01, rN * 0.04, 6, seg), M4.t(0, 0, z0 + 0.005 * L));
  if (hi) {
    pb.add('copper', torus(rN * 1.04, rN * 0.03, 6, seg), M4.t(0, 0, z0 + 0.055 * L));
    pb.add('copper', radial(() => cyl(rN * 0.02, rN * 0.03, rN * 0.1, 6).rotateX(HALF).translate(0, rN * 0.95, z0 + 0.085 * L), 12)); // injector ring
  }
  const rn = rN * 0.68;
  return {
    petals: irisPetals(Math.max(10, Math.round(seg * 0.35)), rN * 1.007, rN * 0.81, z0 + 0.012 * L, z0 - 0.085 * L, rN * 0.57),
    flameOuter: flameGeo(rn, L * 0.75, Math.max(12, Math.round(seg * 0.5))), flameCore: flameGeo(rn * 0.42, L * 0.38, 12), flameZ: zi - 0.02, exhaustZ: z0 - 0.12 * L,
  };
}
/** Recessed tow socket with a load-spreading saddle, tapered gland and compression collar. */
export function cablePylon(pb: PartBuilder, topR: number, z: number) {
  const y = topR + 0.176;
  pb.add('dark', rbox(0.53, 0.162, 0.798, 0.025), M4.t(0, topR + 0.026, z + 0.06));
  for (const s of [-1, 1]) {
    pb.add('steel', rbox(0.107, 0.184, 0.655, 0.01), M4.trs(0.164*s, topR + 0.12, z + 0.049, -0.085, 0, 0.24*s));
    pb.add('chrome', cyl(0.045, 0.045, 0.061, 6), M4.t(0.186*s, topR + 0.193, z + 0.202));
  }
  pb.add('steel', cyl(0.156, 0.124, 0.46, 10).rotateX(HALF), M4.t(0, y, z));
  pb.add('chrome', torus(0.128, 0.026, 5, 10), M4.t(0, y, z - 0.179));
  pb.add('dark', cyl(0.109, 0.079, 0.214, 9).rotateX(HALF), M4.t(0, y, z - 0.283));
  return { py: y + 0.157, pylon: V(0, y, z - 0.264) };
}
/** Induction couplers of the energy binder on both flanks (the bolt anchors at the one that faces the partner engine). */
export function couplers(pb: PartBuilder, x: number, y: number, z: number, s: number) {
  for (const sd of [-1, 1]) {
    pb.add('dark', cyl(0.15 * s, 0.19 * s, 0.1 * s, 10), M4.trs(sd * (x + 0.02 * s), y, z, 0, 0, sd * -HALF));
    pb.add('copper', torus(0.13 * s, 0.024 * s, 5, 12), M4.trs(sd * (x + 0.06 * s), y, z, 0, HALF, 0));
    pb.add('glow', sphere(0.075 * s, 8, 6), M4.t(sd * (x + 0.075 * s), y, z));
  }
}
/** Air-brake flap: a plate hinged at its front edge (`pivot`) that swings out about the vertical axis. `sign` = -1 opens towards +x. */
export function sideFlap(w: number, h: number, len: number, pivot: THREE.Vector3, sign: number): FlapGeo {
  const g = rbox(w * 0.64, h, len, 0.007).translate(0, 0, -len / 2);
  return { geo: new PartBuilder().add('hull', g, undefined, SEC).build().get('hull')!, pivot, sign };
}
/** Belly repulsor: dark plate with a glow strip. */
export function bellyStrip(pb: PartBuilder, w: number, len: number, y: number, z: number) {
  pb.add('dark', rbox(w, 0.1, len, 0.03), M4.t(0, y - 0.03, z));
  pb.add('glow', rbox(w * 0.6, 0.035, len * 0.88, 0.01), M4.t(0, y - 0.09, z));
}
