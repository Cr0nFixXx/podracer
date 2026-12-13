// Engines of the Session 20 pods. Each style has a builder of its own with the same EngineGeo contract as the round turbine in
// podParts.ts:  rotor (Tarn Cyclone) · hoop (Lyss Halo-9) · slab (Dorn Manta) · cage (Quill Voltspire)
// Geometry only: no materials, no three/webgpu, no DOM (this file is bundled into the node CI).
// Engine space: +z = forward (intake), -z = exhaust, +y = up; the engine axis is the z axis.
import * as THREE from 'three';
import type { EngineStyle } from './data';
import { PartBuilder, M4, blade, boltRing, cyl, extrude, flameGeo, lathe, loft, prof, radial, rbox, sphere, torus, tube, type Section } from './podKit';
import type { EngineExtent, EngineGeo, EngineSpec, FlapGeo } from './podParts';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const HALF = Math.PI / 2;
const SEC: [number, number, number] = [0, 0, 3]; // solid secondary paint

// ------------------------------------------------------------------ shared pieces
/** Animated nozzle petals (petalMaterial): every vertex carries its petal's outward direction (aPet.xy) and how far it moves when
 *  the nozzle is wide open (aPet.z: 0 at the hinge, `swing` at the tip). */
function petalsFrom(pos: number[], pet: number[], idx: number[]) {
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
function roundNozzle(pb: PartBuilder, rN: number, z0: number, L: number, seg: number, hi: boolean) {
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
/** Cable pylon on the spine (body top at `topR`): returns the cable anchor and the height of the pylon top. */
function cablePylon(pb: PartBuilder, topR: number, z: number) {
  const py = topR + 0.42;
  pb.add('steel', rbox(0.16, 0.46, 0.34, 0.04), M4.t(0, topR + 0.2, z));
  pb.add('chrome', torus(0.1, 0.03, 8, 16), M4.trs(0, py + 0.06, z, 0, HALF, 0));
  return { py, pylon: V(0, py + 0.06, z) };
}
/** Induction couplers of the energy binder on both flanks (the bolt anchors at the one that faces the partner engine). */
function couplers(pb: PartBuilder, x: number, y: number, z: number, s: number) {
  for (const sd of [-1, 1]) {
    pb.add('dark', cyl(0.15 * s, 0.19 * s, 0.1 * s, 10), M4.trs(sd * (x + 0.02 * s), y, z, 0, 0, sd * -HALF));
    pb.add('copper', torus(0.13 * s, 0.024 * s, 5, 12), M4.trs(sd * (x + 0.06 * s), y, z, 0, HALF, 0));
    pb.add('glow', sphere(0.075 * s, 8, 6), M4.t(sd * (x + 0.075 * s), y, z));
  }
}
/** Air-brake flap: a plate hinged at its front edge (`pivot`) that swings out about the vertical axis. `sign` = -1 opens towards +x. */
function sideFlap(w: number, h: number, len: number, pivot: THREE.Vector3, sign: number): FlapGeo {
  const g = rbox(w, h, len, 0.015).translate(0, 0, -len / 2);
  return { geo: new PartBuilder().add('hull', g, undefined, SEC).build().get('hull')!, pivot, sign };
}
/** Belly repulsor: dark plate with a glow strip. */
function bellyStrip(pb: PartBuilder, w: number, len: number, y: number, z: number) {
  pb.add('dark', rbox(w, 0.1, len, 0.03), M4.t(0, y - 0.03, z));
  pb.add('glow', rbox(w * 0.6, 0.035, len * 0.88, 0.01), M4.t(0, y - 0.09, z));
}

// ------------------------------------------------------------------ rotor: Tarn Cyclone
/** Guard hoop radius of the rotor engine relative to its body radius. */
const HOOP = 1.42;
function rotorExtent({ R, L }: EngineSpec): EngineExtent { const Rh = HOOP * R; return { coll: Rh + 0.04, bottom: Rh + 0.07, side: Rh + 0.07, top: R, halfL: L * 0.5 }; }

/** A short fat body that drives a big open rotor; the rotor turns inside a guard hoop held by four struts. */
function rotorEngine(spec: EngineSpec, seg: number): EngineGeo {
  const { L, R } = spec; const pb = new PartBuilder(); const Z = (t: number) => -L / 2 + t * L;
  const hi = seg >= 24, ultra = seg >= 40;
  const Rh = HOOP * R, zR = Z(0.88), th = 0.036; // hoop centre radius, rotor plane, half skin thickness of the hoop
  // fat barrel that necks down into the rotor hub
  const bodyR = (t: number) => (t < 0.12 ? 0.7 + 0.3 * Math.sin((t / 0.12) * HALF) : t < 0.58 ? 1 : 1 - 0.52 * Math.pow((t - 0.58) / 0.24, 1.6));
  const pts: [number, number, (0 | 1)?][] = [[0.66 * R, Z(0), 1]];
  for (let t = 0.02; t < 0.815; t += 0.04) pts.push([bodyR(t) * R, Z(t)]);
  pts.push([bodyR(0.82) * R, Z(0.82), 1]);
  pb.add('hull', lathe(prof(pts), seg, 1));
  const rHub = bodyR(0.82) * R;
  pb.add('steel', lathe(prof([[rHub, Z(0.82), 1], [rHub * 1.04, Z(0.835)], [rHub * 0.98, zR - 0.09, 1], [rHub * 0.7, zR - 0.09]]), seg, 0)); // hub collar
  pb.add('chrome', lathe(prof([[0.4 * R, zR + 0.08, 1], [0.37 * R, zR + 0.2], [0.24 * R, Z(0.97)], [0.1 * R, Z(1.0) + 0.02 * L], [0, Z(1.0) + 0.045 * L]]), Math.max(10, Math.round(seg * 0.5)), 0)); // spinner

  // the rotor: broad scimitar blades on a hub disc (its own turning mesh)
  const fpb = new PartBuilder();
  fpb.add('steel', radial(() => blade(0.36 * R, Rh - 0.13, 0.46 * R, 0.05 * R, 0.95, 0.3, 3), Math.max(3, spec.blades)));
  fpb.add('steel', cyl(0.42 * R, 0.44 * R, 0.17, Math.max(12, Math.round(seg * 0.6))).rotateX(HALF));
  const fan = fpb.build().get('steel')!; fan.computeBoundingSphere();
  // the same rotor with one blade torn off (Bruchteil "Rotorblatt")
  const nBl = Math.max(3, spec.blades);
  for (let i = 1; i < nBl; i++) fpb.add('steel', blade(0.36 * R, Rh - 0.13, 0.46 * R, 0.05 * R, 0.95, 0.3, 3), new THREE.Matrix4().makeRotationZ((i / nBl) * Math.PI * 2));
  fpb.add('steel', cyl(0.42 * R, 0.44 * R, 0.17, Math.max(12, Math.round(seg * 0.6))).rotateX(HALF));
  const fanLost = fpb.build().get('steel')!; fanLost.computeBoundingSphere();

  // guard hoop: a ring with an aerofoil section (secondary paint), light strip on the lip, warning band
  const zf = zR + 0.2, zb = zR - 0.52;
  pb.add('hull', lathe(prof([[Rh, zb, 1], [Rh + th, zb + 0.16], [Rh + th * 1.1, zf - 0.14], [Rh, zf], [Rh - th, zf - 0.1], [Rh - th * 0.85, zb + 0.14], [Rh, zb]]), seg, 3));
  pb.add('glow', torus(Rh, 0.017, 5, seg), M4.t(0, 0, zf + 0.004));
  pb.add('hazard', torus(Rh + th * 1.05, 0.018, 5, seg), M4.t(0, 0, zb + 0.22));
  { // four struts from the body shoulder to the rear of the hoop (they pass behind the rotor)
    const ri = bodyR(0.7) * R - 0.05, zi = Z(0.7), ro = Rh - th * 0.5, zo = zb + 0.12, len = Math.hypot(ro - ri, zo - zi), a = Math.atan2(zo - zi, ro - ri);
    pb.add('steel', radial(() => rbox(0.07, len, 0.2, 0.02).rotateX(a).translate(0, (ri + ro) / 2, (zi + zo) / 2), 4, Math.PI / 4));
    if (hi) pb.add('dark', radial(() => sphere(0.085, 8, 6).translate(0, ri + 0.03, zi), 4, Math.PI / 4)); // root fairings
  }

  // band rings, armour cheeks (secondary paint), exhaust stacks, cooling gills, fuel line
  for (const tb of [0.2, 0.36, 0.52]) {
    pb.add('steel', torus(R * 1.012, 0.034 * R, 6, seg), M4.t(0, 0, Z(tb)));
    if (hi) pb.add('chrome', boltRing(R * 1.045, Math.round(seg * 0.45), 0.018 * R, Z(tb), true));
  }
  { const r0 = R + 0.012, r1 = r0 + 0.04 * R, plate = prof([[r1, Z(0.31), 1], [r1, Z(0.57), 1], [r0, Z(0.57), 1], [r0, Z(0.31), 1], [r1, Z(0.31)]]);
    for (const c of [HALF, HALF * 3]) pb.add('hull', lathe(plate, Math.max(6, Math.round(seg * 0.2)), 3, c - 0.45, 0.9)); }
  for (const sd of [-1, 1]) for (let i = 0; i < 4; i++) {
    const phi = sd * 0.92, m = M4.trs(Math.sin(phi) * R * 1.06, Math.cos(phi) * R * 1.06, Z(0.3 + i * 0.075) - 0.05, -0.55, 0, -phi);
    pb.add('dark', cyl(0.05 * R, 0.062 * R, 0.36 * R, 8), m);
    if (hi) pb.add('copper', torus(0.066 * R, 0.014 * R, 5, 10), m.clone().multiply(M4.trs(0, -0.1 * R, 0, HALF, 0, 0)));
  }
  for (let i = 0; i < 5; i++) { const tt = 0.07 + i * 0.03; pb.add('dark', rbox(0.5 * R, 0.03 * R, 0.018 * L, 0.006), M4.t(0, bodyR(tt) * R + 0.004, Z(tt))); }
  { const pp: THREE.Vector3[] = [];
    for (let k = 0; k <= 8; k++) { const tt = 0.1 + 0.5 * (k / 8), rr = bodyR(tt) * R * (1 + 0.07 * Math.sin((k / 8) * Math.PI)) + 0.05 * R; pp.push(V(Math.sin(0.42) * rr, Math.cos(0.42) * rr, Z(tt))); }
    pb.add('copper', tube(pp, 0.034 * R, Math.max(12, Math.round(seg * 0.55)), 6));
    if (hi) for (let k = 1; k < 8; k += 2) pb.add('dark', torus(0.05 * R, 0.016 * R, 5, 10), M4.t(pp[k].x, pp[k].y, pp[k].z)); }

  bellyStrip(pb, 0.36 * R, 0.44 * L, -R, Z(0.34));
  const { py, pylon } = cablePylon(pb, R, Z(0.42));
  pb.add('dark', cyl(0.025, 0.025, 0.5, 6), M4.trs(-0.2 * R, R * 0.98 + 0.22, Z(0.6), 0.25, 0, 0));
  pb.add('glow', sphere(0.045, 8, 6), M4.t(-0.2 * R, R * 0.98 + 0.47, Z(0.6) + 0.06));
  couplers(pb, R * 0.985, 0.2 * R, Z(0.45), R * 0.8);
  if (hi) {
    pb.add('chrome', boltRing(rHub * 0.86, 10, 0.02 * R, zR - 0.09));                                             // hub bolts
    pb.add('chrome', boltRing(Rh + th * 1.1 + 0.004, Math.round(seg * 0.9), 0.014 * R, zb + 0.36, true));        // hoop rivets
    for (const sd of [-1, 1]) { const h = sd * 0.5; pb.add('chrome', torus(0.05 * R + 0.03, 0.008 * R + 0.005, 5, 8, Math.PI), M4.trs(Math.sin(h) * R, Math.cos(h) * R, Z(0.24), 0, HALF, -h)); } // grab handles
    for (const sd of [-1, 1]) pb.add('chrome', cyl(0.018 * R, 0.018 * R, 0.1 * L, 5).rotateX(HALF), M4.t(sd * (R + 0.03 * R), -0.24 * R, Z(0.3)));    // flap rams
    if (ultra) {
      pb.add('glow', radial(() => sphere(0.03, 6, 4).translate(0, Rh + th * 1.1, zb + 0.5), 4));                 // marker lights on the hoop
      pb.add('chrome', boltRing(Rh - th - 0.004, Math.round(seg * 0.6), 0.012 * R, zf - 0.16, true));
      pb.add('dark', radial(() => cyl(0.005 * R + 0.003, 0.005 * R + 0.003, 0.12 * R + 0.05, 4).rotateX(HALF).translate(0, 0.67 * R, Z(0) - 0.05 * R), 6, 0.4)); // static wicks
    }
  }

  const flaps = [-1, 1].map(sd => sideFlap(0.05 * R, 0.6 * R, 0.2 * L, V(sd * (R + 0.075 * R), 0.05 * R, Z(0.28)), -sd));
  const nz = roundNozzle(pb, 0.66 * R, Z(0), L, seg, hi);
  return {
    parts: pb.build(), fan, fanLost, fanZ: zR, fanMat: 'steel', fanSpin: 0.36, openRotor: true, flaps, ...nz,
    pylon, frontZ: Z(1.0) + 0.045 * L, top: py, R, L, binder: V(R * 0.97, R * 0.2, Z(0.45)), breakParts: pb.buildBreaks(),
    hard: {
      nozzle: { z: Z(0), r0: 0.7 * R, r1: bodyR(0.3 / L) * R, open: 0.92 * R, tipZ: Z(0) - 0.085 * L },
      mouth: { z: zf + 0.07, r: Rh + th * 1.1, ri: Rh - th }, spikeZ: Z(1.0) + 0.045 * L,
      body: { zA: Z(0.14), zB: Z(0.56), r: R }, spine: { zA: Z(0.42) + 0.28, zB: Z(0.64), y: R * 0.99 }, tail: { z: Z(0.1), y: bodyR(0.12) * R },
      sideMax: Rh + 0.07, bottomMax: Rh + 0.07,
    },
  };
}

// ------------------------------------------------------------------ hoop: Lyss Halo-9
/** Radius of the ring wing relative to the core radius, and its chord relative to the engine length. */
/** ring wing of the hoop engine: radius = RING × engine radius, chord = RING_CHORD × engine length */
export const RING = 3.4, RING_CHORD = 0.2;
/** end plate of a ring segment: [place along the chord from the trailing edge (0..1), metres off the ring's centre line] – inside `wingProf` everywhere */
export const END_PLATE: [number, number][] = [[0.05, 0], [0.3, 0.026], [0.86, 0.037], [0.96, 0], [0.86, -0.037], [0.3, -0.026]];
/** bevel that `plateYZ` puts round a plate of thickness `t` (it widens the outline by this much) */
export const plateBevel = (t: number) => Math.min(0.012, t * 0.3);
function hoopExtent({ R, L }: EngineSpec): EngineExtent { const Rw = RING * R; return { coll: Rw + 0.06, bottom: Rw + 0.09, side: Rw + 0.12, top: R, halfL: L * 0.5 }; }

/** A slim turbine core inside a big ring wing: the ring carries light strips, the air brakes and the binder couplers. */
function hoopEngine(spec: EngineSpec, seg: number): EngineGeo {
  const { L, R } = spec; const pb = new PartBuilder(); const Z = (t: number) => -L / 2 + t * L;
  const hi = seg >= 24, ultra = seg >= 40, segS = Math.max(10, Math.round(seg * 0.5));
  const Rw = RING * R, c = RING_CHORD * L, zc = Z(0.56), zLE = zc + c / 2, zTE = zc - c / 2;
  // slim core: needle body, intake with fan and a long probe spike
  const bodyR = (t: number) => (t < 0.25 ? 0.72 + 0.28 * Math.sin((t / 0.25) * HALF) : t < 0.78 ? 1 : 1 - 0.14 * ((t - 0.78) / 0.22));
  const rf = bodyR(0.93), faceZ = Z(0.915);
  const pts: [number, number, (0 | 1)?][] = [[0.74 * R, Z(0), 1]];
  for (let t = 0.03; t < 0.9; t += 0.05) pts.push([bodyR(t) * R, Z(t)]);
  pts.push([rf * R, Z(0.92)], [rf * 1.035 * R, Z(0.955)], [rf * 1.02 * R, Z(0.985)], [rf * 0.95 * R, Z(1.0), 1]);
  pb.add('hull', lathe(prof(pts), seg, 1));
  pb.add('steel', lathe(prof([[rf * 0.95 * R, Z(1.0)], [rf * 0.885 * R, Z(0.992)], [rf * 0.86 * R, Z(0.97)], [rf * 0.86 * R, faceZ, 1], [rf * 0.6 * R, faceZ]]), seg, 0));
  pb.add('dark', lathe(prof([[rf * 0.6 * R, faceZ], [0.2 * R, faceZ]]), seg, 0));
  pb.add('chrome', lathe(prof([[0.22 * R, faceZ, 1], [0.2 * R, faceZ + 0.03 * L], [0.12 * R, Z(1.0)], [0.02 * R, Z(1.0) + 0.14 * L], [0, Z(1.0) + 0.16 * L]]), segS, 0));
  const nb = hi ? spec.blades : Math.max(8, Math.round(spec.blades * 0.65));
  const fan = radial(() => blade(0.21 * R, 0.83 * rf * R, (Math.PI * 2 * 0.52 * R / nb) * 1.25, 0.03 * R, 1.0, 0.38, 3), nb); fan.computeBoundingSphere();
  for (const tb of [0.14, 0.3, 0.74, 0.86]) pb.add('steel', torus(bodyR(tb) * R + 0.01, 0.028 * R + 0.006, 6, seg), M4.t(0, 0, Z(tb)));

  // ring wing: aerofoil section swept round the core (secondary paint), light strips on the leading edge and round both skins.
  // Built in arcs (phi from the top towards +x): on each flank an upper and a lower arc are Bruchteile ("ringA", "ringB" – they break
  // on the pod's outer flank only). They keep clear of the struts (±60°, 180°), the air brakes and the binder couplers (±90°).
  const wingProf = prof([[Rw, zTE, 1], [Rw + 0.03, zTE + 0.25 * c], [Rw + 0.05, zTE + 0.6 * c], [Rw + 0.045, zLE - 0.12 * c], [Rw, zLE],
    [Rw - 0.045, zLE - 0.12 * c], [Rw - 0.05, zTE + 0.6 * c], [Rw - 0.03, zTE + 0.25 * c], [Rw, zTE]]);
  const strip = (r: number, z: number, t: number) => prof([[r + t, z], [r, z + t], [r - t, z], [r, z - t], [r + t, z]]); // diamond section of a light strip
  const TAU = Math.PI * 2, onRing = (phi: number, r: number, z: number) => M4.trs(Math.sin(phi) * r, Math.cos(phi) * r, z, 0, 0, -phi);
  const ringArc = (p0: number, p1: number) => {
    const len = p1 - p0, n = Math.max(2, Math.round(seg * len / TAU)), inside = (a: number) => (((a - p0) % TAU) + TAU) % TAU < len;
    pb.add('hull', lathe(wingProf, n, 3, p0, len));
    pb.add('glow', lathe(strip(Rw, zLE + 0.006, 0.02), n, 0, p0, len));
    pb.add('glow', lathe(strip(Rw + 0.054, zc + 0.1 * c, 0.011), n, 0, p0, len));
    pb.add('glow', lathe(strip(Rw - 0.054, zc + 0.1 * c, 0.011), n, 0, p0, len));
    pb.add('chrome', lathe(strip(Rw, zTE - 0.004, 0.014), n, 0, p0, len));
    for (let q = 0; q < 4; q++) { const a = Math.PI / 4 + q * HALF; if (inside(a)) pb.add('dark', rbox(0.03, 0.2, 0.26, 0.008), onRing(a, Rw + 0.02, zTE - 0.05)); } // trim vanes on the trailing edge
    if (hi) { // rivets on the outer skin; Ultra: on the inner skin too, and static wicks on the trailing edge
      // (a rivet is a pin sunk into the skin: its head stands 4 mm proud at a rib of the ring and can never float over the flat between
      //  two ribs. `skin` = half thickness of the ring section where the rivets sit, 0.3 c behind the trailing edge.)
      const nb = Math.round(seg * 0.9), skin = 0.03 + 0.02 * (0.05 / 0.35), bolt = (a: number, out: number) => pb.add('chrome', cyl(0.012, 0.012, 0.03, 6), onRing(a, Rw + out * (skin - 0.011), zTE + 0.3 * c));
      for (let i = 0; i < nb; i++) { const a = (i / nb) * TAU; if (!inside(a)) continue; bolt(a, 1); if (ultra) bolt(a, -1); }
      if (ultra) for (let i = 0; i < 12; i++) { const a = 0.2 + (i / 12) * TAU; if (inside(a)) pb.add('dark', cyl(0.006, 0.006, 0.16, 4).rotateX(HALF), onRing(a, Rw, zTE - 0.1)); }
    }
  };
  const A0 = 0.17, A1 = 0.96, B0 = 2.18, B1 = 2.97; // upper arc 10°–55°, lower arc 125°–170° from the top
  ringArc(-A0, A0); ringArc(A1, B0); ringArc(-B0, -A1); ringArc(B1, TAU - B1); // top, both flanks, bottom
  for (const sd of [-1, 1]) {
    const f = sd < 0 ? '-' : '+';
    pb.brk('ringA' + f, () => (sd > 0 ? ringArc(A0, A1) : ringArc(-A1, -A0)));
    pb.brk('ringB' + f, () => (sd > 0 ? ringArc(B0, B1) : ringArc(-B1, -B0)));
    // end plates (seen only once an arc is gone): the ring's own section, a little smaller – a plain bar stood up to 4 cm proud of the skin at both edges
    for (const a of [A0, A1, B0, B1]) pb.add('dark', plateYZ(END_PLATE.map(([t, y]) => [zTE + t * c, y] as [number, number]), 0.012), onRing(sd * a, Rw, 0));
  }
  { // three struts carry the ring (none on top: the control cable leaves there)
    const ri = R * 0.96, ro = Rw - 0.035;
    pb.add('steel', radial(() => rbox(0.055, ro - ri, 0.4 * c, 0.02).translate(0, (ri + ro) / 2, zc - 0.04 * c), 3, Math.PI / 3));
    pb.add('dark', radial(() => rbox(0.14, 0.12, 0.5 * c, 0.03).translate(0, ri + 0.03, zc - 0.04 * c), 3, Math.PI / 3));
    if (hi) pb.add('chrome', radial(() => rbox(0.1, 0.05, 0.34 * c, 0.012).translate(0, ro - 0.03, zc - 0.04 * c), 3, Math.PI / 3));
  }

  // copper line, belly repulsor, cable pylon behind the ring, sensor, binder couplers on the ring
  { const pp: THREE.Vector3[] = [];
    for (let k = 0; k <= 6; k++) { const tt = 0.08 + 0.3 * (k / 6), rr = bodyR(tt) * R * (1 + 0.08 * Math.sin((k / 6) * Math.PI)) + 0.04; pp.push(V(Math.sin(0.7) * rr, Math.cos(0.7) * rr, Z(tt))); }
    pb.add('copper', tube(pp, 0.022, Math.max(10, Math.round(seg * 0.4)), 5)); }
  bellyStrip(pb, 0.3 * R + 0.06, 0.3 * L, -R, Z(0.24));
  const { py, pylon } = cablePylon(pb, R, Z(0.34));
  pb.add('dark', cyl(0.02, 0.02, 0.4, 6), M4.trs(0.1, R + 0.17, Z(0.8), 0.25, 0, 0));
  pb.add('glow', sphere(0.035, 8, 6), M4.t(0.1, R + 0.37, Z(0.8) + 0.05));
  const zB = zc + 0.18 * c;
  couplers(pb, Rw + 0.03, 0, zB, 0.55);
  if (hi) {
    pb.add('chrome', boltRing(rf * 0.985 * R, Math.round(seg * 0.5), 0.02 * R, Z(1.0) - 0.01));
    for (const tb of [0.3, 0.74]) pb.add('chrome', boltRing(bodyR(tb) * R + 0.03, Math.round(seg * 0.45), 0.012, Z(tb), true));
  }

  // air brakes: two plates on the outer flanks of the ring, hinged at their front edge (a dark hinge fairing carries each)
  const zH = zTE + 0.38 * c;
  for (const sd of [-1, 1]) pb.add('dark', rbox(0.07, 0.32 * Rw, 0.08, 0.02), M4.t(sd * (Rw + 0.05), 0, zH + 0.02));
  const flaps = [-1, 1].map(sd => sideFlap(0.04, 0.3 * Rw, 0.36 * c, V(sd * (Rw + 0.068), 0, zH), -sd));
  const nz = roundNozzle(pb, 0.74 * R, Z(0), L, seg, hi);
  return {
    parts: pb.build(), fan, fanZ: faceZ + 0.03 * L, flaps, ...nz,
    pylon, frontZ: Z(1.0), top: py, R, L, binder: V(Rw + 0.07, 0, zB), breakParts: pb.buildBreaks(),
    hard: {
      nozzle: { z: Z(0), r0: 0.78 * R, r1: bodyR(0.3 / L) * R, open: 1.03 * R, tipZ: Z(0) - 0.085 * L },
      mouth: { z: Z(1.0), r: rf * 1.035 * R, ri: rf * 0.86 * R }, spikeZ: Z(1.0) + 0.16 * L,
      body: { zA: Z(0.1), zB: Z(0.42), r: R }, spine: { zA: Z(0.68), zB: Z(0.88), y: R * 0.96 }, tail: { z: Z(0.08), y: bodyR(0.12) * R },
      sideMax: Rw + 0.12, bottomMax: Rw + 0.09,
    },
  };
}

// ------------------------------------------------------------------ slab: Dorn Manta
/** Half width of the slab relative to its half thickness `R`. */
const SLAB_W = 3;
function slabExtent({ R, L }: EngineSpec): EngineExtent { const W = SLAB_W * R; return { coll: W + 0.12, bottom: R + 0.14, side: W + 0.56, top: R + 0.05, halfL: L * 0.5 }; }
/** thin plate in the YZ plane (points [z, y]), `t` thick */
const plateYZ = (pts: [number, number][], t: number) => { const g = extrude(pts, t, plateBevel(t)); g.rotateY(-HALF); return g; };
/** Lip flaps of a slot nozzle (upper and lower row of `n` panels): they open up / down when the nozzle is wide open. */
function slotPetals(ws: number, hs: number, zH: number, zT: number, swing: number, n: number) {
  const pos: number[] = [], pet: number[] = [], idx: number[] = [];
  for (const sy of [-1, 1]) for (let q = 0; q < n; q++) {
    const x0 = -ws + (q + 0.04) / n * 2 * ws, x1 = -ws + (q + 0.96) / n * 2 * ws, b = pos.length / 3;
    for (const [x, z, y, d] of [[x0, zH, hs, 0], [x1, zH, hs, 0], [x0, zT, hs * 0.82, swing], [x1, zT, hs * 0.82, swing]]) { pos.push(x, sy * y, z); pet.push(0, sy, d); }
    if (sy > 0) idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); else idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
  }
  return petalsFrom(pos, pet, idx);
}

/** A flat wide plate: letterbox intake with a small ram turbine, slot nozzle, spine fairing, twin fins with split rudders, drooped winglets. */
function slabEngine(spec: EngineSpec, seg: number): EngineGeo {
  const { L, R } = spec; const pb = new PartBuilder(); const Z = (t: number) => -L / 2 + t * L;
  const hi = seg >= 24, ultra = seg >= 40, W = SLAB_W * R, segL = Math.max(20, seg);
  // cross sections rear → front (half width, half height top / bottom, corner sharpness)
  const rows: [number, number, number, number, number][] = [[0, 0.9, 0.62, 0.62, 6], [0.06, 0.96, 0.86, 0.82, 5], [0.2, 1, 1, 0.9, 4.5], [0.5, 1, 1, 0.9, 4.5], [0.72, 0.94, 0.92, 0.84, 4.2], [0.9, 0.8, 0.74, 0.7, 4], [1, 0.72, 0.6, 0.56, 5]];
  const secs: Section[] = rows.map(([t, w, hT, hB, n]) => ({ z: Z(t), w: w * W, hT: hT * R, hB: hB * R, n }));
  const at = (t: number, grow = 1): Section => { // section at any station (for straps that hug the body)
    let i = 0; while (i < rows.length - 2 && rows[i + 1][0] < t) i++;
    const a = rows[i], b = rows[i + 1], f = (t - a[0]) / (b[0] - a[0]), m = (k: number) => a[k] + (b[k] - a[k]) * f;
    return { z: Z(t), w: m(1) * W * grow + (grow - 1) * 0.4, hT: m(2) * R * grow + (grow - 1) * 0.4, hB: m(3) * R * grow + (grow - 1) * 0.4, n: m(4) };
  };
  pb.add('hull', loft(secs, segL, 1));
  for (const tb of [0.14, 0.42, 0.66].slice(0, Math.max(1, spec.bands))) pb.add('steel', loft([at(tb - 0.006, 1.012), at(tb + 0.006, 1.012)], segL, 0, [false, false]));

  // letterbox intake: dark mouth, steel lip, guide vanes, a small ram turbine in the middle
  const mw = 0.72 * W * 0.88, mh = 0.58 * R * 0.66, zF = Z(1);
  pb.add('dark', rbox(mw * 2, mh * 2, 0.06, 0.02), M4.t(0, 0.01 * R, zF));
  for (const sy of [-1, 1]) pb.add('steel', rbox(mw * 2 + 0.08, 0.05, 0.12, 0.015), M4.t(0, 0.01 * R + sy * (mh + 0.02), zF + 0.01));
  for (const sx of [-1, 1]) pb.add('steel', rbox(0.05, mh * 2 + 0.08, 0.12, 0.015), M4.t(sx * (mw + 0.02), 0.01 * R, zF + 0.01));
  const rFan = Math.min(mh * 0.94, 0.3), nv = hi ? 4 : 2;
  for (const sx of [-1, 1]) for (let i = 0; i < nv; i++) pb.add('steel', rbox(0.022, mh * 1.9, 0.07, 0.006), M4.trs(sx * (rFan + 0.14 + (i / nv) * (mw - rFan - 0.2)), 0.01 * R, zF + 0.035, 0, sx * 0.3, 0));
  pb.add('chrome', lathe(prof([[0.09, zF + 0.05, 1], [0.07, zF + 0.12], [0, zF + 0.3]]), 10, 0), M4.t(0, 0.01 * R, 0));
  pb.add('glow', rbox(mw * 1.7, 0.016, 0.02, 0.004), M4.t(0, 0.01 * R + mh * 0.82, zF + 0.035));
  const nb = Math.max(6, Math.round(spec.blades * (hi ? 1 : 0.7)));
  const fan = radial(() => blade(0.08, rFan, (Math.PI * 2 * 0.6 * rFan / nb) * 1.2, 0.012, 1.0, 0.4, 3), nb); fan.computeBoundingSphere();

  // slot nozzle: dark throat, glowing slot, steel lips, copper injector bar
  const ws = 0.9 * W * 0.9, hs = 0.62 * R * 0.6, z0 = Z(0);
  pb.add('dark', rbox(ws * 2, hs * 2, 0.06, 0.02), M4.t(0, 0, z0));
  pb.add('glow', rbox(ws * 1.9, hs * 1.3, 0.02, 0.006), M4.t(0, 0, z0 - 0.035));
  for (const sy of [-1, 1]) pb.add('steel', rbox(ws * 2 + 0.1, 0.05, 0.16, 0.015), M4.t(0, sy * (hs + 0.03), z0 + 0.02));
  if (hi) { pb.add('copper', cyl(0.03, 0.03, ws * 2, 8).rotateZ(HALF), M4.t(0, hs + 0.1, z0 + 0.3)); for (let i = -3; i <= 3; i++) pb.add('copper', cyl(0.014, 0.02, 0.1, 5), M4.trs(i * ws * 0.28, hs + 0.06, z0 + 0.26, 0.6, 0, 0)); }
  const petals = slotPetals(ws, hs + 0.03, z0 + 0.03, z0 - 0.045 * L, 0.5 * hs + 0.06, Math.max(4, Math.round(seg * 0.22)));
  const fsx = ws * 0.94 / 0.3, fsy = hs * 1.25 / 0.3;
  const flameOuter = flameGeo(0.3, L * 0.62, Math.max(12, Math.round(seg * 0.5))).scale(fsx, fsy, 1), flameCore = flameGeo(0.126, L * 0.32, 12).scale(fsx, fsy, 1);

  // spine fairing (secondary paint) with the cable pylon, cooling grilles left and right of it
  pb.add('hull', loft([{ z: Z(0.1), w: 0.05, hT: 0.02, hB: 0.01 }, { z: Z(0.24), w: 0.3, hT: 0.2, hB: 0.02 }, { z: Z(0.6), w: 0.34, hT: 0.24, hB: 0.02 }, { z: Z(0.84), w: 0.2, hT: 0.1, hB: 0.02 }, { z: Z(0.93), w: 0.04, hT: 0.02, hB: 0.01 }], hi ? 12 : 8, 3), M4.t(0, R * 0.96, 0));
  const { py, pylon } = cablePylon(pb, R * 0.96 + 0.22, Z(0.5));
  for (const sd of [-1, 1]) for (let i = 0; i < (hi ? 8 : 4); i++) pb.add('dark', rbox(0.56 * W - 0.3, 0.03, 0.05, 0.008), M4.t(sd * (0.3 + (0.56 * W - 0.3) / 2 + 0.1), R + 0.004, Z(0.3 + i * (hi ? 0.035 : 0.07))));
  pb.add('dark', cyl(0.022, 0.022, 0.44, 6), M4.trs(-0.5 * W, R * 0.95 + 0.2, Z(0.8), 0.25, 0, 0));
  pb.add('glow', sphere(0.04, 8, 6), M4.t(-0.5 * W, R * 0.95 + 0.42, Z(0.8) + 0.055));

  // twin fins on the stern (secondary paint); their rudders are the air brakes (see flaps)
  const finX = 0.62 * W, finY = R * 0.84;
  for (const sd of [-1, 1]) {
    pb.add('hull', plateYZ([[Z(0.27), 0], [Z(0.04), 0], [Z(0) - 0.12, 0.98], [Z(0.11), 1.06]], 0.07), M4.t(sd * finX, finY, 0), SEC);
    pb.add('dark', rbox(0.11, 0.07, 0.24 * L, 0.02), M4.t(sd * finX, finY + 0.02, Z(0.155)));
    if (hi) pb.add('glow', sphere(0.03, 6, 4), M4.t(sd * finX, finY + 1.04, Z(0.07)));
  }
  // drooped winglets on both edges (secondary paint) with tip lights, side strakes
  for (const sd of [-1, 1]) {
    pb.brk('winglet' + (sd < 0 ? '-' : '+'), () => { // Bruchteil on the outer flank
      pb.add('hull', rbox(0.62, 0.045, 0.3 * L, 0.015), M4.trs(sd * (W + 0.24), -0.14 * R - 0.06, Z(0.32), 0, 0, sd * -0.36), SEC);
      pb.add('steel', rbox(0.07, 0.07, 0.3 * L + 0.1, 0.02), M4.t(sd * (W + 0.52), -0.14 * R - 0.165, Z(0.32)));
      pb.add('glow', sphere(0.035, 6, 4), M4.t(sd * (W + 0.52), -0.14 * R - 0.165, Z(0.32) + 0.15 * L + 0.07));
    });
    pb.add('dark', rbox(0.05, 0.5 * R, 0.24 * L, 0.012), M4.t(sd * (W * 0.985), 0.02, Z(0.62)));
  }
  // belly: two repulsor strips; binder couplers on both edges
  for (const sd of [-1, 1]) { pb.add('dark', rbox(0.5, 0.09, 0.46 * L, 0.03), M4.t(sd * 0.5 * W, -R * 0.9 - 0.02, Z(0.42))); pb.add('glow', rbox(0.3, 0.035, 0.4 * L, 0.01), M4.t(sd * 0.5 * W, -R * 0.9 - 0.075, Z(0.42))); }
  couplers(pb, W * 0.985, 0, Z(0.6), 0.62);
  if (hi) {
    for (const sd of [-1, 1]) for (let i = 0; i < 12; i++) pb.add('chrome', cyl(0.012, 0.012, 0.012, 6), M4.t(sd * 0.84 * W, R * 0.985, Z(0.2 + i * 0.045)));   // rivet rows
    // heat pipes from the cooling grilles to the injector bar, panel seams, filler caps, intake fences, vents ahead of the fins
    for (const sd of [-1, 1]) {
      pb.add('copper', tube([V(sd * 0.76 * W, R + 0.03, Z(0.56)), V(sd * 0.78 * W, R * 0.98 + 0.03, Z(0.3)), V(sd * 0.74 * W, R * 0.9 + 0.03, Z(0.1)), V(sd * 0.6 * W, hs + 0.1, z0 + 0.32)], 0.024, 14, 5));
      pb.add('chrome', cyl(0.06, 0.06, 0.02, 12), M4.t(sd * 0.3 * W, R * 0.99, Z(0.78))); pb.add('dark', cyl(0.03, 0.03, 0.024, 8), M4.t(sd * 0.3 * W, R * 0.99, Z(0.78)));
      for (let i = 0; i < 3; i++) pb.add('steel', rbox(0.02, 0.07, 0.5, 0.006), M4.t(sd * (0.22 + i * 0.2) * W, R * 0.86 + 0.03, Z(0.9)));
      for (let i = 0; i < 5; i++) pb.add('dark', rbox(0.2, 0.02, 0.035, 0.005), M4.t(sd * 0.36 * W, R + 0.004, Z(0.2 + i * 0.016)));
    }
    for (const ts of [0.33, 0.6, 0.76]) pb.add('dark', rbox(1.8 * W * (ts > 0.7 ? 0.92 : 1), 0.008, 0.02, 0.002), M4.t(0, R * (ts > 0.7 ? 0.94 : 1) + 0.002, Z(ts)));
    for (const sd of [-1, 1]) pb.add('hull', rbox(0.5 * W, 0.016, 0.16 * L, 0.004), M4.t(sd * 0.5 * W, R * 1.0, Z(0.7)), SEC);                               // access panels
    if (ultra) {
      for (const sd of [-1, 1]) for (let i = 0; i < 6; i++) pb.add('chrome', cyl(0.01, 0.01, 0.012, 5), M4.t(sd * (0.26 + i * 0.07 * W), R * 1.005, Z(0.78)));
      for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) pb.add('dark', cyl(0.005, 0.005, 0.16, 4).rotateX(HALF), M4.t(sx * (0.2 + i * 0.3) * ws, hs + 0.07, z0 - 0.06)); // static wicks
    }
  }

  const flaps = [-1, 1].map(sd => sideFlap(0.04, 0.6, 0.11 * L, V(sd * (finX + 0.058), finY + 0.42, Z(0.15)), -sd)); // split rudders: each opens outwards
  return {
    parts: pb.build(), fan, fanZ: zF + 0.06, flaps, petals, flameOuter, flameCore, flameZ: z0 - 0.05, exhaustZ: z0 - 0.12 * L,
    pylon, frontZ: zF, top: py, R, L, binder: V(W + 0.05, 0, Z(0.6)), breakParts: pb.buildBreaks(),
    hard: {
      nozzle: { z: z0, r0: hs + 0.06, r1: 0.9 * R, open: 1.5 * hs + 0.09, tipZ: z0 - 0.045 * L, slot: [ws, hs] },
      mouth: { z: zF, r: mh + 0.06, ri: mh, slot: [mw, mh] }, spikeZ: zF + 0.3,
      body: { zA: Z(0.2), zB: Z(0.72), r: R, slot: [W, R] }, spine: { zA: Z(0.5) + 0.3, zB: Z(0.82), y: R * 0.96 + 0.2 }, tail: { z: Z(0.05), y: R * 0.84 },
      sideMax: W + 0.56, bottomMax: R + 0.14,
    },
  };
}

// ------------------------------------------------------------------ cage: Quill Voltspire
/** Spacing of the three arc electrodes along the engine (the layout's binder `zOff` values are ± this). */
export const CAGE_ARC_STEP = 1.3;
function cageExtent({ R, L }: EngineSpec): EngineExtent { return { coll: R * 1.08, bottom: R * 1.06 + 0.16, side: R + 0.36, top: R * 1.06, halfL: L * 0.5 }; }

/** A reactor engine: closed cowls at both ends and, between them, a caged window on the plasma coil in which a squirrel-cage rotor
 *  turns. Box spars, ring frames and a dense lattice hold the window; three arc electrodes sit on each flank.
 *  (First version: an open truss over the whole length – the user found it too open.) */
function cageEngine(spec: EngineSpec, seg: number): EngineGeo {
  const { L, R } = spec; const pb = new PartBuilder(); const Z = (t: number) => -L / 2 + t * L;
  const hi = seg >= 24, ultra = seg >= 40, segC = Math.max(10, Math.round(seg * 0.6));
  const tA = 0.33, tB = 0.67, Rc = R * 1.04, wl = (tB - tA) * L; // the caged window spans tA..tB; cowl radius; window length

  // rear cowl (engine livery) with band rings and a cooling-fin ring; its front wall closes the window
  pb.add('hull', lathe(prof([[0.62 * R, Z(0), 1], [0.8 * R, Z(0.035)], [0.97 * R, Z(0.09)], [Rc, Z(0.15)], [Rc, Z(tA - 0.02)], [R * 0.99, Z(tA), 1]]), seg, 1));
  pb.add('dark', lathe(prof([[R * 0.99, Z(tA)], [0.36 * R, Z(tA)]]), seg, 0));
  for (const tb of [0.165, 0.295]) pb.add('steel', torus(Rc + 0.012, 0.03, 6, seg), M4.t(0, 0, Z(tb)));
  pb.add('dark', radial(() => rbox(0.02, 0.13, 0.5, 0.006).translate(0, Rc + 0.06, Z(0.23)), hi ? 18 : 9, 0.1));
  // front cowl (engine livery) + intake ring (secondary paint) with a glow lip, intake duct, emitter spike on three vanes
  pb.add('hull', lathe(prof([[R * 0.99, Z(tB), 1], [Rc, Z(tB + 0.02)], [Rc, Z(0.88)], [R + 0.02, Z(0.9), 1]]), seg, 1));
  pb.add('dark', lathe(prof([[0.36 * R, Z(tB)], [R * 0.99, Z(tB)]]), seg, 0));
  pb.add('hull', lathe(prof([[R + 0.02, Z(0.9), 1], [R + 0.07, Z(0.93)], [R + 0.06, Z(0.985)], [R - 0.02, Z(1.0), 1], [R - 0.09, Z(0.985), 1], [R - 0.05, Z(0.9), 1]]), seg, 3));
  pb.add('dark', lathe(prof([[R - 0.05, Z(0.9)], [R - 0.12, Z(0.84)], [0.62 * R, Z(0.76), 1], [0.14 * R, Z(0.76)]]), seg, 0));
  pb.add('glow', torus(R - 0.03, 0.02, 5, seg), M4.t(0, 0, Z(1.0) + 0.005));
  pb.add('glow', torus(0.6 * R, 0.014, 5, segC), M4.t(0, 0, Z(0.762)));
  pb.add('chrome', lathe(prof([[0.16 * R, Z(0.76), 1], [0.14 * R, Z(0.93)], [0.05 * R, Z(1.0) + 0.04 * L], [0, Z(1.0) + 0.1 * L]]), segC, 0));
  pb.add('steel', radial(() => rbox(0.03, 0.8 * R, 0.16, 0.008).translate(0, 0.56 * R, Z(0.93)), 3));
  pb.add('steel', torus(Rc + 0.012, 0.03, 6, seg), M4.t(0, 0, Z(0.7)));

  // the window: glowing core, copper windings, bearing blocks at both ends
  pb.add('glow', cyl(0.1 * R, 0.1 * R, wl, 10).rotateX(HALF), M4.t(0, 0, Z(0.5)));
  const nW = ultra ? 20 : hi ? 14 : 7;
  for (let i = 0; i < nW; i++) pb.add('copper', torus(0.3 * R, 0.03 * R, 5, segC), M4.t(0, 0, Z(tA + 0.035 + (tB - tA - 0.07) * (i / (nW - 1)))));
  for (const [tt, sg] of [[tA, 1], [tB, -1]] as const) {
    pb.add('dark', cyl(0.44 * R, 0.44 * R, 0.03 * L, segC).rotateX(HALF), M4.t(0, 0, Z(tt) + sg * 0.015 * L));
    pb.add('glow', torus(0.445 * R, 0.02 * R, 5, segC), M4.t(0, 0, Z(tt) + sg * 0.03 * L));
  }
  // squirrel-cage rotor round the coil (its own turning mesh): eight bars between two end rings on spokes
  const fpb = new PartBuilder();
  fpb.add('copper', radial(() => cyl(0.028, 0.028, 0.8 * wl, 5).rotateX(HALF).translate(0, 0.62 * R, 0), 8));
  for (const sg of [-1, 1]) {
    fpb.add('copper', torus(0.62 * R, 0.036, 5, segC), M4.t(0, 0, sg * 0.4 * wl));
    fpb.add('copper', radial(() => rbox(0.04, 0.2 * R, 0.04, 0.008).translate(0, 0.52 * R, sg * 0.4 * wl), 4, Math.PI / 4));
  }
  const fan = fpb.build().get('copper')!; fan.computeBoundingSphere();
  // the cage round the window: four box spars (secondary paint), ring frames, longerons and a lattice of diagonals
  for (let q = 0; q < 4; q++) { const a = Math.PI / 4 + q * HALF; pb.add('hull', rbox(0.2, 0.1, wl + 0.12, 0.02), M4.trs(Math.sin(a) * R, Math.cos(a) * R, Z(0.5), 0, 0, -a), SEC); }
  for (const tf of [tA + 0.012, 0.5, tB - 0.012]) pb.add('steel', torus(R, 0.04, 6, seg), M4.t(0, 0, Z(tf)));
  pb.add('steel', radial(() => cyl(0.03, 0.03, wl, 6).rotateX(HALF).translate(0, R, Z(0.5)), 4));
  if (hi) for (const tf of [(tA + 0.5) / 2, (tB + 0.5) / 2]) pb.add('steel', torus(R, 0.018, 4, seg), M4.t(0, 0, Z(tf)));
  for (let b = 0; b < 2; b++) for (let q = 0; q < 8; q++) {
    const z0 = Z(b === 0 ? tA + 0.012 : 0.5), z1 = Z(b === 0 ? 0.5 : tB - 0.012), a0 = q * Math.PI / 4, a1 = a0 + Math.PI / 4;
    const P = (a: number, z: number) => V(Math.sin(a) * R, Math.cos(a) * R, z);
    pb.add('steel', tube([P((q + b) % 2 ? a0 : a1, z0), P((q + b) % 2 ? a1 : a0, z1)], 0.014, 1, 4));
    if (hi) pb.add('steel', tube([P((q + b) % 2 ? a1 : a0, z0), P((q + b) % 2 ? a0 : a1, z1)], 0.014, 1, 4)); // full detail: crossed
  }
  // spine and belly covers over the window (secondary paint) carry the cable pylon and the repulsor strip
  { const r0 = Rc + 0.005, r1 = Rc + 0.05, cover = prof([[r1, Z(tA - 0.035), 1], [r1, Z(tB + 0.035), 1], [r0, Z(tB + 0.035), 1], [r0, Z(tA - 0.035), 1], [r1, Z(tA - 0.035)]]);
    for (const c of [0, Math.PI]) pb.add('hull', lathe(cover, Math.max(4, Math.round(seg * 0.14)), 3, c - 0.35, 0.7)); }
  bellyStrip(pb, 0.34 * R, 0.38 * L, -(Rc + 0.05), Z(0.5));
  const { py, pylon } = cablePylon(pb, Rc + 0.05, Z(0.56));

  // arc electrodes on both flanks: insulator stack, copper ring, glowing tip (the energy binder jumps between the tips)
  const zB = -0.3;
  for (const sd of [-1, 1]) for (const k of [-1, 0, 1]) {
    const z = zB + k * CAGE_ARC_STEP, m = (x: number) => M4.trs(sd * (R + x), 0, z, 0, 0, sd * -HALF);
    pb.add('dark', cyl(0.085, 0.1, 0.08, 10), m(0.04)); pb.add('dark', cyl(0.07, 0.085, 0.07, 10), m(0.115)); pb.add('dark', cyl(0.055, 0.07, 0.06, 10), m(0.18));
    pb.add('copper', torus(0.06, 0.016, 5, 10), M4.trs(sd * (R + 0.225), 0, z, 0, HALF, 0));
    pb.add('glow', sphere(0.05, 8, 6), M4.t(sd * (R + 0.27), 0, z));
    if (hi && k >= 0) pb.add('copper', tube([V(sd * 0.44 * R, 0.1, z), V(sd * 0.74 * R, 0.2, z), V(sd * R, 0.03, z)], 0.014, 4, 4)); // bus bar from the coil
  }
  // equipment on the cowls: capacitor boxes with tell-tales, cable looms across the window, bolts on the cowl edges
  for (let q = 0; q < 4; q++) {
    const a = Math.PI / 4 + q * HALF, m = M4.trs(Math.sin(a) * (Rc + 0.05), Math.cos(a) * (Rc + 0.05), Z(0.79), 0, 0, -a);
    pb.add('dark', rbox(0.3, 0.12, 0.52, 0.03), m);
    if (hi) { pb.add('glow', rbox(0.05, 0.02, 0.05, 0.006), m.clone().multiply(M4.t(0.08, 0.062, 0.14))); pb.add('copper', rbox(0.2, 0.03, 0.06, 0.008), m.clone().multiply(M4.t(0, 0.065, -0.14))); }
  }
  if (hi) {
    for (const sd of [-1, 1]) { const a = sd * 0.62, P = (z: number, lift: number) => V(Math.sin(a) * (R + lift), Math.cos(a) * (R + lift), z);
      pb.add('rubber', tube([P(Z(tA - 0.04), 0.08), P(Z(0.42), 0.13), P(Z(0.58), 0.13), P(Z(tB + 0.04), 0.08)], 0.032, 12, 6)); }
    for (const tf of [tA - 0.03, tB + 0.03, 0.885]) pb.add('chrome', boltRing(Rc + 0.008, Math.round(seg * 0.6), 0.014, Z(tf), true));
    if (ultra) { for (const tf of [tA + 0.012, 0.5, tB - 0.012]) pb.add('glow', radial(() => sphere(0.016, 5, 4).translate(0, R + 0.05, Z(tf)), 8, Math.PI / 8)); pb.add('chrome', boltRing(Rc + 0.008, Math.round(seg * 0.6), 0.014, Z(0.1), true)); }
  }

  const flaps = [-1, 1].map(sd => sideFlap(0.04, 0.5 * R, 0.18 * L, V(sd * (Rc + 0.035), 0, Z(0.87)), -sd)); // air brakes on the flanks of the front cowl
  const nz = roundNozzle(pb, 0.6 * R, Z(0), L, seg, hi);
  return {
    parts: pb.build(), fan, fanZ: Z(0.5), fanMat: 'copper', fanSpin: 0.6, flaps, ...nz,
    pylon, frontZ: Z(1.0) + 0.1 * L, top: py, R, L, binder: V(R + 0.3, 0, zB), breakParts: [],
    hard: {
      nozzle: { z: Z(0), r0: 0.64 * R, r1: 0.83 * R, open: 0.83 * R, tipZ: Z(0) - 0.085 * L },
      mouth: { z: Z(1.0), r: R + 0.07, ri: R - 0.09 }, spikeZ: Z(1.0) + 0.1 * L,
      body: { zA: Z(0.12), zB: Z(0.31), r: Rc }, spine: { zA: Z(0.7), zB: Z(0.88), y: Rc }, tail: { z: Z(0.1), y: R * 0.98 },
      sideMax: R + 0.36, bottomMax: R * 1.06 + 0.16,
    },
  };
}

// ------------------------------------------------------------------ Arena drives
// All four have the same rear connections. Ahead of the bulkhead each drive has
// a different load-bearing section, intake, rotor and service access.
const TAU = 2 * Math.PI;
const atAngle = (a: number, r: number, z: number) => M4.trs(Math.sin(a) * r, Math.cos(a) * r, z, 0, 0, -a);
type ArenaRotor = Pick<EngineGeo, 'fan' | 'fanMat' | 'fanZ' | 'fanSpin' | 'openRotor'>;
interface Drive {
  pb: PartBuilder; spec: EngineSpec; seg: number; hi: boolean; ultra: boolean;
  Z: (t: number) => number; shell: (points: [number, number, (0 | 1)?][]) => void;
}
interface DriveShape {
  radius: number; lip: number; throat: number; nose: number; exhaust: number;
  extent: (s: EngineSpec) => EngineExtent;
  build: (d: Drive) => ArenaRotor;
}

function turbine({ spec: { R, blades }, Z, hi }: Drive, outer: number, inner: number, z: number, speed: number): ArenaRotor {
  const n = hi ? blades : Math.min(10, blades);
  const fan = radial(() => blade(inner * R, outer * R, (outer + inner) * 3.35 * R / n, 0.031 * R, 0.95, 0.34, hi ? 4 : 2), n);
  return { fan, fanZ: Z(z), fanSpin: speed, fanMat: 'steel' };
}

/** Sirocco: a deep turbine in two scoops, chrome lip and long fluted spinner. */
const sail: DriveShape = {
  radius: 0.94, lip: 1.135, throat: 0.947, nose: 0.125, exhaust: 0.705,
  extent: ({ R, L }) => ({ coll: R * 1.19, bottom: R * 1.27, side: R * 1.24, top: R * 1.16, halfL: L * 0.5 }),
  build(d) {
    const { pb, spec: { R }, Z, shell, hi, seg } = d;
    shell([[0.705, 0], [0.825, 0.06], [0.935, 0.17], [0.953, 0.26], [0.927, 0.49], [0.95, 0.64], [1.03, 0.77], [1.06, 0.93], [1.09, 0.987], [0.96, 1, 1], [0.94, 0.954], [0.887, 0.865], [0, 0.865]]);
    pb.add('steel', lathe(prof([[R * 1.08, Z(0.982)], [R * 1.117, Z(0.991)], [R * 1.056, Z(1), 1], [R * 0.96, Z(1)], [R * 0.93, Z(0.978)]]), seg, 0));
    pb.add('dark', lathe(prof([[0.941 * R, Z(0.982)], [0.88 * R, Z(0.875)], [0, Z(0.875)]]), seg, 0));
    pb.add('glow', torus(R * 0.925, 0.025, 5, seg), M4.t(0, 0, Z(0.963)));
    pb.add('chrome', lathe(prof([[R * 0.25, Z(0.883)], [R * 0.243, Z(0.927)], [R * 0.145, Z(0.975)], [R * 0.09, Z(1.063)], [0, Z(1.125)]]), Math.max(10, seg >> 1), 0));
    pb.add('copper', torus(0.162 * R, 0.022, 5, seg), M4.t(0, 0, Z(0.973)));
    for (const sign of [-1, 1]) {
      const a = sign * 1.18;
      pb.brk(sign < 0 ? 'scoop-' : 'scoop+', () => {
        const skin = prof([[0.9 * R, Z(0.51)], [1.14 * R, Z(0.69)], [1.225 * R, Z(0.9)], [1.18 * R, Z(0.974), 1], [1.1 * R, Z(0.974)], [1.055 * R, Z(0.85)], [0.885 * R, Z(0.51)]]);
        pb.add('hull', lathe(skin, Math.max(8, seg >> 1), 3, a - 0.55, 1.1));
        for (let i = 0; i < 5; i++) {
          const t = 0.7 + 0.037 * i, h = R * (1.161 + 0.013 * i);
          pb.add('dark', rbox(R * 0.5, 0.04, 0.15), atAngle(a, h, Z(t)));
          if (hi) pb.add('chrome', rbox(R * 0.52, 0.041, 0.042), atAngle(a, h + 0.015, Z(t) - 0.072));
        }
        pb.add('glow', rbox(0.042, 0.045, 0.96), atAngle(a + 0.4 * sign, R * 1.216, Z(0.881)));
      });
      const angle = sign * 0.45;
      const m = atAngle(angle, R * 0.91, Z(0.41));
      pb.add('hull', plateYZ([[-2.67, -0.14], [1.95, -0.04], [1.18, 0.24], [-1.48, 0.36]], 0.11), m, SEC);
      pb.add('dark', rbox(0.19, 0.105, 1.6, 0.03), m.clone().multiply(M4.t(0, 0.009, -0.38)));
      if (hi) pb.add('copper', tube([V(0, 0.21, 1.31), V(0, 0.324, 0.88), V(0, 0.419, -1.08), V(0, 0.305, -1.7)], 0.04, 15, 6), m);
    }
    return turbine(d, 0.895, 0.224, 0.919, 1.18);
  },
};

/** Vesper: an annular rotor exposes a deep, luminous throat instead of a spinner. */
const vortex: DriveShape = {
  radius: 1, lip: 1.28, throat: 1.08, nose: 0, exhaust: 0.877,
  extent: ({ R, L }) => ({ coll: 1.32 * R, bottom: 1.39 * R, side: 1.35 * R, top: R * 1.3, halfL: L * 0.5 }),
  build(d) {
    const { pb, spec: { R }, hi, seg, Z, shell } = d;
    shell([[0.877, 0], [0.995, 0.17], [1.025, 0.35], [0.98, 0.5], [1.06, 0.69], [1.25, 0.86], [1.26, 0.96], [1.14, 1], [1.07, 0.978]]);
    pb.add('dark', lathe(prof([[R * 1.07, Z(0.978)], [R * 1.01, Z(0.91)], [R * 0.57, Z(0.68)], [R * 0.49, Z(0.46)], [R * 0.51, Z(0.21)], [R * 0.71, Z(0.045)]]), seg, 0));
    for (const [t, r] of [[0.36, 0.49], [0.69, 0.592], [0.965, 1.058]]) pb.add('glow', torus(R * r, R * 0.025, 5, seg), M4.t(0, 0, Z(t)));
    // Four electrically isolated field shoes with illuminated rims.
    for (let i = 0; i < 4; ++i) {
      const a = i * HALF;
      pb.brk(i === 1 ? 'stator+' : i === 3 ? 'stator-' : 'fixed', () => {
        const shoe = prof([[R * 1.08, Z(0.697)], [R * 1.306, Z(0.85)], [R * 1.309, Z(0.93)], [R * 1.27, Z(0.977), 1], [R * 1.22, Z(0.985)], [R * 1.17, Z(0.83)], [R, Z(0.697)]]);
        pb.add('hull', lathe(shoe, seg >> 1, 3, a - 0.63, 1.26));
        pb.add('glow', lathe(prof([[R * 1.311, Z(0.886)], [R * 1.312, Z(0.903)]]), seg >> 1, 0, a - 0.55, 1.1));
        if (hi) for (let j = -2; j <= 2; ++j) pb.add('copper', rbox(0.054, 0.06, 0.22), atAngle(a + j * 0.176, R * 1.294, Z(0.852)));
      });
    }
    const rotor = turbine(d, 1.016, 0.5, 0.91, -0.37);
    const assembly = new PartBuilder();
    assembly.add('chrome', rotor.fan);
    assembly.add('chrome', torus(0.5 * R, 0.048 * R, 7, seg));
    return { ...rotor, fan: assembly.build().get('chrome')!, openRotor: true, fanMat: 'chrome' };
  },
};

/** Kiln: faceted pressure vessel, shuttered cheek armour and a ceramic honeycomb. */
const forge: DriveShape = {
  radius: 1, lip: 1.08, throat: 0.86, nose: 0.008, exhaust: 0.81,
  extent: ({ R, L }) => ({ coll: R * 1.19, bottom: R * 1.24, side: R * 1.24, top: R * 1.12, halfL: L * 0.5 }),
  build(d) {
    const { pb, spec: { R }, seg, hi, ultra, Z } = d;
    const oct = Math.PI / 8;
    pb.add('hull', lathe(prof([[R * 0.81, Z(0)], [R * 1.084, Z(0.14), 1], [R * 1.084, Z(0.74)], [R * 1.167, Z(0.85)], [R * 1.167, Z(0.95)], [R * 1.025, Z(1), 1], [R * 0.95, Z(1)], [R * 0.9, Z(0.88)], [0, Z(0.88)]]), 8, 1, oct));
    for (const t of [0.16, 0.495, 0.725, 0.86, 0.938]) {
      const r = R * (t > 0.8 ? 1.185 : 1.108);
      pb.add(t === 0.86 ? 'hazard' : 'steel', lathe(prof([[r - 0.09, Z(t) - 0.088], [r, Z(t) - 0.055, 1], [r, Z(t) + 0.061, 1], [r - 0.08, Z(t) + 0.085]]), 8, 0, oct));
    }
    pb.add('dark', lathe(prof([[R * 0.94, Z(0.989)], [R * 0.86, Z(0.892)], [0, Z(0.892)]]), 8, 0, oct));
    pb.add('glow', torus(0.738 * R, 0.054, 5, seg), M4.t(0, 0, Z(0.91)));
    const cell = 0.235 * R;
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
      const x = (i + (j % 2) * 0.5) * Math.sqrt(3) * cell, y = j * 1.5 * cell;
      if (Math.hypot(x, y) > R * 0.85) continue;
      const frame = prof([[cell * 0.97, Z(0.958)], [cell, Z(0.995)], [cell * 0.86, Z(1.003), 1], [cell * 0.82, Z(0.963)]]);
      pb.add('steel', lathe(frame, 6, 0), M4.t(x, y, 0));
    }
    for (const sd of [-1, 1]) pb.brk(sd < 0 ? 'tile-' : 'tile+', () => {
      for (let i = 0; i < 4; i++) {
        const m = M4.t(sd * (R + 0.09), 0.014, Z(0.305 + 0.126 * i));
        pb.add('hull', rbox(0.185, 0.85, 0.803, 0.06), m, SEC);
        pb.add('hazard', rbox(0.036, 0.11, 0.679), m.clone().multiply(M4.t(sd * 0.088, 0.263, 0)));
        if (hi) for (const dy of [-0.17, 0, 0.17]) pb.add('dark', rbox(0.031, 0.38, 0.077), m.clone().multiply(M4.trs(sd * 0.095, -0.106, dy, 0.38, 0, 0)));
        if (ultra) for (const f of [-1, 1]) pb.add('chrome', cyl(0.046, 0.046, 0.041, 6).rotateZ(HALF), m.clone().multiply(M4.t(sd * 0.099, -0.32, f * 0.293)));
      }
    });
    return turbine(d, 0.784, 0.08, 0.927, 0.54);
  },
};

/** Helix: exposed luminous core. Two helical conductor runs disappear under both end caps. */
const spiral: DriveShape = {
  radius: 0.98, lip: 1.03, throat: 0.76, nose: 0.07, exhaust: 0.66,
  extent: ({ R, L }) => ({ coll: R * 1.19, bottom: R * 1.28, side: R * 1.22, top: R * 1.14, halfL: L * 0.5 }),
  build(d) {
    const { pb, spec: { R, bands }, hi, ultra, Z, shell, seg } = d;
    shell([[0.66, 0], [0.955, 0.1], [0.98, 0.29, 1], [0.58, 0.306, 1], [0.58, 0.695], [0.93, 0.701, 1], [1.019, 0.846], [0.985, 0.976], [0.8, 1, 1], [0.77, 0.88], [0, 0.88]]);
    pb.add('glow', lathe(prof([[R * 0.64, Z(0.3)], [R * 0.64, Z(0.7)]]), seg, 0));
    for (const t of [0.28, 0.708, 0.948]) pb.add('steel', torus(R * 0.98, 0.057 * R, 5, seg), M4.t(0, 0, Z(t)));
    for (const a of [0, HALF, Math.PI, -HALF]) {
      pb.add('dark', rbox(0.104, 0.126, Z(0.747) - Z(0.25), 0.026), atAngle(a, 0.97 * R, 0));
      if (hi) pb.add('hull', rbox(0.067, 0.02, Z(0.716) - Z(0.27)), atAngle(a, 0.97 * R + 0.062, 0), SEC);
    }
    const n = hi ? 38 : 16;
    for (const s of [-1, 1]) {
      const coil: THREE.Vector3[] = [];
      for (let i = 0; i <= n; ++i) {
        const t = i / n, a = 0.65 + t * TAU * (bands - 1) * 0.68;
        coil.push(V(Math.sin(a) * s * R * 0.804, Math.cos(a) * s * R * 0.804, Z(0.283 + 0.433 * t)));
      }
      pb.add(s < 0 ? 'copper' : 'steel', tube(coil, 0.117 * R, n, ultra ? 10 : 5));
    }
    pb.add('chrome', lathe(prof([[0.245 * R, Z(0.89)], [0.295 * R, Z(0.988)], [0.116 * R, Z(1.066)], [0, Z(1.07)]]), Math.max(8, seg >> 1), 0));
    return turbine(d, 0.746, 0.231, 0.929, 1.37);
  },
};

function arenaEngine(drive: DriveShape) {
  return (spec: EngineSpec, seg: number): EngineGeo => {
    const pb = new PartBuilder(), { R, L } = spec, Z = (t: number) => (t - 0.5) * L;
    const hi = seg >= 24, ultra = seg >= 40, ext = drive.extent(spec), r = drive.radius * R;
    const rotor = drive.build({ pb, spec, seg, hi, ultra, Z, shell: pts => {
      pb.add('hull', lathe(prof(pts.map(([rad, t, hard]) => [rad * R, Z(t), hard])), seg, 1));
    } });
    const rN = drive.exhaust * R, nz = roundNozzle(pb, rN, Z(0), L, seg, hi);
    const { pylon, py } = cablePylon(pb, r, Z(0.545));
    couplers(pb, r, 0.1 * R, Z(0.493), R);
    bellyStrip(pb, 0.38 * R, L * 0.46, -r, 0);
    for (const t of [0.116, 0.198, 0.586]) {
      if (drive === spiral && t > 0.3) continue;
      const rr = r * (t === 0.116 ? 0.978 : 1.007);
      pb.add(t < 0.19 ? 'copper' : 'dark', torus(rr, 0.045 * R, 5, seg), M4.t(0, 0, Z(t)));
      if (hi) pb.add('steel', torus(rr, 0.014 * R, 4, seg), M4.t(0, 0, Z(t) + 0.065));
      if (ultra) pb.add('chrome', boltRing(rr + 0.041 * R, 16, 0.023, Z(t), true));
    }
    if (drive !== spiral) for (const sd of [-1, 1]) {
      for (let i = 0; i < (hi ? 3 : 1); i++) {
        const a = sd * (0.81 + i * 0.096);
        const point = (t: number, radius: number) => V(Math.sin(a) * radius * r, Math.cos(a) * radius * r, Z(t));
        pb.add(i === 0 ? 'copper' : 'dark', tube([point(0.08, 0.83), point(0.18, 1.08), point(0.4, 1.115), point(0.662, 1.088), point(0.74, 1)], (i === 0 ? 0.052 : 0.035) * R, hi ? 14 : 6, hi ? 7 : 4));
      }
    }
    const flaps = [-1, 1].map(sd => sideFlap(0.047, 0.48 * R, 0.153 * L, V(sd * (r + 0.037), -0.08, Z(0.251)), -sd));
    const frontZ = Z(1 + drive.nose);
    return {
      ...rotor, ...nz, parts: pb.build(), breakParts: pb.buildBreaks(), flaps, R, L, frontZ, pylon, top: py,
      binder: V(r + 0.099 * R, R * 0.1, Z(0.493)),
      hard: {
        nozzle: { z: Z(0), r0: rN, r1: rN * 1.12, open: rN * 1.38, tipZ: Z(0) - 0.085 * L },
        mouth: { z: Z(1), r: drive.lip * R, ri: drive.throat * R }, spikeZ: frontZ,
        body: { zA: Z(0.172), zB: Z(drive === spiral ? 0.309 : 0.68), r },
        spine: { zA: Z(0.72), zB: Z(0.91), y: drive.lip * R * 0.98 }, tail: { z: Z(0.19), y: r },
        sideMax: ext.side, bottomMax: ext.bottom,
      },
    };
  };
}

// ------------------------------------------------------------------ registry
export const OWN_ENGINES: Partial<Record<EngineStyle, (spec: EngineSpec, seg: number) => EngineGeo>> = {
  rotor: rotorEngine, hoop: hoopEngine, slab: slabEngine, cage: cageEngine,
  sail: arenaEngine(sail), vortex: arenaEngine(vortex), forge: arenaEngine(forge), spiral: arenaEngine(spiral),
};
export const OWN_EXTENTS: Partial<Record<EngineStyle, (spec: EngineSpec) => EngineExtent>> = {
  rotor: rotorExtent, hoop: hoopExtent, slab: slabExtent, cage: cageExtent,
  sail: sail.extent, vortex: vortex.extent, forge: forge.extent, spiral: spiral.extent,
};
