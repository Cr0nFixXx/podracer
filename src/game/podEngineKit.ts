// Shared animated exhausts, hinged brakes and attachment points in engine space.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PartBuilder, M4, cyl, flameGeo, lathe, prof, radial, torus } from './podKit';
import type { SplitJet } from './podNozzleForms';
const HALF = Math.PI / 2;
/** An engine with several exhausts burns behind each of them: a ring of small cones instead of the one in the middle. `aJet` keeps every corner in the frame of
 *  its own exhaust, so the jets of a Gegner fall apart by themselves (`jetRuns`), `userData.jets` tells the ray march of the player's pod where they stand. */
export function splitFlame(eg: { flameOuter: THREE.BufferGeometry; flameCore: THREE.BufferGeometry }, J: SplitJet, L: number, seg: number) {
  const cones = (r: number, len: number, n: number) => {
    const g = mergeGeometries(Array.from({ length: J.n }, (_, i) => { const a = HALF + i / J.n * 2 * Math.PI, c = flameGeo(r, len, n); c.setAttribute('aJet', c.attributes.position.clone()); return c.translate(Math.cos(a) * J.at, Math.sin(a) * J.at, 0); }), false)!;
    g.userData.jets = J; return g;
  };
  eg.flameOuter.dispose(); eg.flameCore.dispose(); eg.flameOuter = cones(J.r, L * 0.66, Math.max(8, Math.round(seg * 0.34))); eg.flameCore = cones(J.r * 0.45, L * 0.36, 8);
}
/** Round exhaust nozzle base: dark throat, glowing core, steel rim, flames (bespoke petals built in `podNozzles.ts`). */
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
    petals: new THREE.BufferGeometry(),
    flameOuter: flameGeo(rn, L * 0.75, Math.max(12, Math.round(seg * 0.5))), flameCore: flameGeo(rn * 0.42, L * 0.38, 12), flameZ: zi - 0.02, exhaustZ: z0 - 0.12 * L,
  };
}
