// Custom high-detail podracer engines (2026-12-20):
//   warden   – Varden IV (Oovo IV industrial twin-turbine with triple forward intake scoops & cutaway combustor)
// Geometry only: no materials, no three/webgpu, no DOM (bundled into the node CI).
// Engine space: +z = forward (intake), -z = exhaust, +y = up; axis = z.
import * as THREE from 'three';
import { PartBuilder, M4, blade, boltRing, cyl, foil, lathe, prof, radial, rbox, sphere, torus, tube } from './podKit';
import type { EngineExtent, EngineGeo, EngineSpec } from './podParts';
import { bellyStrip, cablePylon, couplers, roundNozzle, sideFlap } from './podEngineKit';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const PI = Math.PI, HALF = PI / 2, TAU = PI * 2;
const SIDES = [-1, 1] as const;
const SEC: [number, number, number] = [0, 0, 3];

/** Frame sitting on cylinder radius `r` at azimuth `a` (0 = +Y, +PI/2 = +X), local +Y pointing radially outward. */
const socket = (a: number, r: number, z: number) => M4.trs(r * Math.sin(a), r * Math.cos(a), z, 0, 0, -a);
/** Thin swept fin/plate in the YZ plane (points [z, y]). */
const fin = (pts: [number, number][], depth: number, bevel = 0.012) => foil(pts, depth, bevel).rotateY(-HALF);
/** Machined flanged ring (outer skin runs towards +z for outward normals). */
const collar = (r: number, z: number, w: number, seg: number, thick = 0.065, mode = 0) => lathe(prof([
  [r - thick, z - w / 2], [r, z - w * 0.42, 1], [r, z + w * 0.42, 1], [r - thick, z + w / 2],
]), seg, mode);
/** Straight-segment skid/brace tube (never dips below endpoints like a spline). */
function strut(pb: PartBuilder, key: 'steel' | 'dark' | 'chrome' | 'copper', a: THREE.Vector3, b: THREE.Vector3, r: number, radSeg = 6) {
  pb.add(key, tube([a, b], r, 1, radSeg));
}

// ------------------------------------------------------------------ warden: Varden IV (Oovo IV)
/** Heavy Oovo IV prison-moon twin-turbine: triple forward-swept armored air scoops on hydraulic rams,
 *  deep dual-stage axial compressor (24-blade rotor + fixed stator ring + stepped shock cone),
 *  segmented bolted armor cowlings with hazard bands, exposed 12-can combustor waist with copper
 *  coolant manifolds and detachable louvered radiator shrouds, twin canted aft fins, and lunar skids. */
function warden({ L, R, blades }: EngineSpec, seg: number): EngineGeo {
  const pb = new PartBuilder();
  const hi = seg >= 24, ultra = seg >= 40;
  const rear = -L / 2; // -3.70 for L = 7.4
  const lipZ = 3.40;
  const nCyl = ultra ? 12 : hi ? 8 : 6;

  // 1. Continuous inner pressure barrel: outer skin runs -z -> +z, then turns inward (+z -> -z) for the intake throat.
  pb.add('dark', lathe(prof([
    [0.72, rear, 1], [0.87, -3.32], [1.00, -2.98, 1], [1.02, -1.62, 1],
    [0.78, -1.40, 1], [0.73, -0.35], [0.77, 0.62, 1], [1.06, 0.90, 1],
    [1.11, 2.42], [1.07, 3.12], [1.00, lipZ, 1],
    [0.89, lipZ, 1], [0.88, 2.72], [0.82, 2.28, 1], [0, 2.22],
  ]), seg, 0));

  // Inner carbon/steel acoustic liner and recessed ionization rings inside the throat
  pb.add('chrome', lathe(prof([
    [1.085, 3.10, 1], [1.065, 3.30], [1.015, lipZ + 0.045], [0.915, lipZ + 0.045, 1], [0.882, 3.22],
  ]), seg, 0));
  pb.add('glow', torus(0.888, 0.021, 5, seg), M4.t(0, 0, 3.22));
  if (hi) {
    pb.add('steel', collar(0.91, 2.66, 0.06, seg, 0.04));
    pb.add('glow', torus(0.845, 0.015, 5, seg), M4.t(0, 0, 2.44));
    // Fixed counter-angled stator stage behind the spinning turbofan
    pb.add('steel', radial(() => blade(0.28, 0.85, 0.20, 0.022, -0.92, -0.48, 1), ultra ? 20 : 14), M4.t(0, 0, 2.52));
    // Rear compressor shaft housing + 6 deep stator struts
    pb.add('dark', cyl(0.32, 0.38, 0.42, 12).rotateX(HALF), M4.t(0, 0, 2.44));
  }
  if (ultra) {
    pb.add('chrome', boltRing(0.965, 24, 0.018, lipZ + 0.036));
    pb.add('copper', torus(0.892, 0.012, 5, seg), M4.t(0, 0, 3.31));
  }

  // Spinning 24-blade axial compressor fan + stepped fluted shock-cone spinner
  const fanZ = 2.94;
  const fan = radial(() => blade(0.25, 0.872, 0.265, 0.025, 1.06, 0.54, hi ? 3 : 1), Math.max(8, blades));
  const spinner = lathe(prof([
    [0.305, 2.74, 1], [0.318, 2.98, 1], [0.285, 3.16], [0.215, 3.34, 1],
    [0.185, 3.38], [0.105, 3.64], [0.042, 3.79], [0, 3.85],
  ]), Math.max(12, seg), 0);

  // 2. Heavy machined bulkhead & clamp rings along the whole nacelle
  const rings: [number, number, number, 'steel' | 'chrome' | 'hazard'][] = [
    [-3.40, 0.86, 0.12, 'steel'],
    [-3.00, 1.055, 0.14, 'steel'],
    [-1.60, 1.075, 0.15, 'steel'],
    [-1.42, 0.88, 0.08, 'chrome'],
    [0.64, 0.88, 0.08, 'chrome'],
    [0.88, 1.135, 0.15, 'steel'],
    [1.92, 1.195, 0.11, 'steel'],
    [2.94, 1.145, 0.14, 'hazard'],
    [3.09, 1.12, 0.075, 'steel'],
  ];
  for (const [rz, rr, rw, mat] of rings) {
    pb.add(mat, collar(rr, rz, rw, seg, 0.075));
    if (ultra && mat === 'steel' && rw >= 0.11) pb.add('chrome', boltRing(rr, 20, 0.021, rz, true));
  }
  if (hi) {
    pb.add('chrome', boltRing(1.135, 14, 0.02, 0.88, true));
    pb.add('chrome', boltRing(1.075, 14, 0.019, -1.60, true));
  }

  // 3. Segmented bolted forward & aft armor cowlings (6 plates with crisp recessed seams)
  const pSeg = Math.max(3, Math.ceil(seg / 6));
  for (let i = 0; i < 6; i++) {
    const a0 = i * (TAU / 6) + 0.045, span = TAU / 6 - 0.09, am = a0 + span / 2;
    const isShoulder = i === 0 || i === 5;
    // Forward compressor armor plate (livery pattern on main, crisp amber inset band)
    pb.add('hull', lathe(prof([
      [1.06, 0.94, 1], [1.165, 1.02, 1], [1.185, 1.88, 1], [1.11, 1.92],
    ]), pSeg, 1, a0, span));
    pb.add('hull', lathe(prof([
      [1.11, 1.96], [1.18, 2.02, 1], [1.16, 2.78, 1], [1.08, 2.86, 1],
    ]), pSeg, isShoulder ? 3 : 1, a0, span));
    // Secondary amber accent stripe on forward-mid flank panels
    if (!isShoulder) {
      pb.add('hull', lathe(prof([[1.178, 2.40], [1.172, 2.66]]), Math.max(2, pSeg - 1), 3, a0 + 0.04, span - 0.08));
    }
    // Aft turbine armor plate
    pb.add('hull', lathe(prof([
      [0.98, -2.96, 1], [1.065, -2.86, 1], [1.07, -1.72, 1], [0.99, -1.64, 1],
    ]), pSeg, i % 3 === 1 ? 3 : 1, a0, span));
    // Recessed seam clamping spine
    const seam = i * (TAU / 6);
    if (hi) {
      pb.add('steel', rbox(0.068, 0.075, 1.82, 0.01), socket(seam, 1.13, 1.90));
      pb.add('dark', rbox(0.06, 0.065, 1.22, 0.01), socket(seam, 1.03, -2.30));
    }
    if (ultra) {
      // Corner rivets and flush inspection latches on every forward & aft armor plate
      for (const da of [0.09, span - 0.09]) {
        for (const rz of [1.08, 1.80, 2.10, 2.70]) pb.add('chrome', cyl(0.018, 0.022, 0.036, 6), socket(a0 + da, 1.172, rz));
        for (const rz of [-2.78, -1.80]) pb.add('chrome', cyl(0.016, 0.02, 0.034, 6), socket(a0 + da, 1.062, rz));
      }
      pb.add('dark', rbox(0.22, 0.042, 0.34, 0.008), socket(am, 1.178, 1.48));
      for (let k = -2; k <= 2; k++) pb.add('steel', rbox(0.18, 0.022, 0.02), socket(am, 1.198, 1.48 + k * 0.055));
      // Rear tapered diffuser stiffening ribs
      for (const sub of [-0.22, 0.22]) {
        pb.add('steel', rbox(0.048, 0.065, 0.42, 0.008), socket(am + sub, 0.90, -3.20).multiply(M4.trs(0, 0, 0, -0.34)));
      }
    }
  }
  // Aft tapered transition shroud (carbon/steel industrial heat collar)
  pb.add('carbon', lathe(prof([[0.76, -3.66, 1], [0.89, -3.34], [1.02, -3.02, 1]]), seg, 0));
  pb.add('hull', collar(1.072, -2.74, 0.16, seg, 0.04, 3));

  // 4. Iconic triple forward-swept armored intake scoops (top + two lower-flank Bruchteile)
  //    Azimuths: 0 (top), +2.06 (lower +X), -2.06 (lower -X).
  const scoopAngles = [0, 2.06, -2.06];
  scoopAngles.forEach((ang, idx) => {
    const buildScoop = () => {
      const m = socket(ang, 0, 0);
      const sSpan = 0.66, sSeg = ultra ? 12 : hi ? 8 : 4;
      const rIn = 1.24, rOut = 1.35;
      // Closed curved armored scoop shell (outer +z, lip, inner -z, rear cap)
      pb.add('hull', lathe(prof([
        [rIn - 0.02, 2.02, 1], [rOut - 0.01, 2.16, 1], [rOut + 0.02, 2.98],
        [rOut - 0.04, 3.86, 1], [rIn - 0.05, 3.92, 1], [rIn - 0.04, 3.00],
        [rIn - 0.02, 2.02, 1],
      ]), sSeg, 0, ang - sSpan / 2, sSpan));
      // Bold amber leading-edge nose cap & longitudinal dorsal crest stripe
      pb.add('hull', lathe(prof([
        [rOut + 0.026, 3.12, 1], [rOut - 0.028, 3.84, 1], [rIn - 0.045, 3.90, 1], [rIn - 0.035, 3.68],
      ]), sSeg, 3, ang - sSpan * 0.48, sSpan * 0.96));
      // Side cheek walls sealing the scoop arc + machined steel hinge brackets anchoring to the barrel
      for (const sd of SIDES) {
        const edge = socket(ang + sd * (sSpan * 0.48), 0, 0);
        pb.add('steel', fin([[2.04, 1.12], [2.16, 1.34], [3.84, 1.30], [3.32, 1.04], [2.52, 1.12]], 0.055), edge);
        if (hi) {
          // Hydraulic actuator ram bridging barrel to scoop underside
          const ramA = ang + sd * 0.19;
          const p0 = V(Math.sin(ramA) * 1.11, Math.cos(ramA) * 1.11, 2.22);
          const p1 = V(Math.sin(ramA) * 1.24, Math.cos(ramA) * 1.24, 3.18);
          strut(pb, 'chrome', p0, p1, 0.032, 6);
          pb.add('dark', cyl(0.054, 0.054, 0.46, 7).rotateX(HALF + 0.13), socket(ramA, 1.15, 2.48));
        }
      }
      // Central spine ridge & glowing subtle intake-sensor slit
      pb.add('dark', rbox(0.16, 0.085, 1.48, 0.015), m.clone().multiply(M4.t(0, 1.355, 2.86)));
      pb.add('steel', rbox(0.28, 0.14, 0.34, 0.015), m.clone().multiply(M4.t(0, 1.22, 2.18)));
      pb.add('glow', rbox(0.055, 0.024, 0.46), m.clone().multiply(M4.t(0, 1.398, 3.18)));
      if (ultra) {
        pb.add('hazard', rbox(0.26, 0.035, 0.14), m.clone().multiply(M4.t(0, 1.375, 2.34)));
        for (let k = 0; k < 5; k++) {
          for (const sd of SIDES) pb.add('chrome', cyl(0.016, 0.02, 0.032, 6), socket(ang + sd * 0.24, 1.345 - k * 0.008, 2.28 + k * 0.34));
        }
        // Inner aerodynamic splitter vane
        pb.add('chrome', rbox(0.03, 0.18, 0.62), m.clone().multiply(M4.t(0, 1.16, 3.36)));
      }
    };
    if (idx === 0) buildScoop();
    else pb.brk(idx === 1 ? 'scoop+' : 'scoop-', buildScoop);
  });

  // 5. Exposed cutaway mechanical combustor waist (z = -1.40 .. +0.62)
  const nFins = ultra ? 15 : hi ? 9 : 4;
  for (let i = 0; i < nFins; i++) {
    const fz = -1.26 + i * (1.76 / Math.max(1, nFins - 1));
    pb.add(i % 3 === 1 ? 'copper' : 'steel', collar(0.845, fz, 0.042, hi ? Math.min(28, seg) : 12, 0.11));
  }
  for (const gz of [-0.96, -0.38, 0.20]) {
    pb.add('glow', torus(0.775, 0.022, 5, hi ? 24 : 12), M4.t(0, 0, gz));
  }
  // Circumferential combustor cans / injector chambers
  const nCans = hi ? 12 : 6;
  for (let i = 0; i < nCans; i++) {
    const a = (i + 0.5) * (TAU / nCans);
    pb.add('steel', cyl(0.105, 0.112, 1.62, nCyl).rotateX(HALF), socket(a, 0.91, -0.38));
    pb.add('dark', cyl(0.125, 0.125, 0.26, nCyl).rotateX(HALF), socket(a, 0.91, -1.08));
    pb.add('dark', cyl(0.125, 0.125, 0.26, nCyl).rotateX(HALF), socket(a, 0.91, 0.32));
    if (hi) {
      pb.add('copper', cyl(0.124, 0.124, 0.16, 8).rotateX(HALF), socket(a, 0.91, -0.66));
      pb.add('copper', cyl(0.124, 0.124, 0.16, 8).rotateX(HALF), socket(a, 0.91, -0.08));
      pb.add('chrome', cyl(0.055, 0.075, 0.28, 6).rotateX(HALF), socket(a, 0.91, 0.58));
    }
    if (ultra) {
      pb.add('glow', rbox(0.036, 0.018, 0.34), socket(a, 1.015, -0.38));
      for (const cz of [-0.88, -0.38, 0.12]) pb.add('chrome', torus(0.115, 0.012, 4, 10), socket(a, 0.91, cz));
      // Individual curved fuel-injector pigtail into the forward bulkhead
      const r0 = 0.91, r1 = 1.03;
      pb.add('copper', tube([
        V(Math.sin(a) * r0, Math.cos(a) * r0, 0.44),
        V(Math.sin(a + 0.07) * (r1 + 0.04), Math.cos(a + 0.07) * (r1 + 0.04), 0.66),
        V(Math.sin(a + 0.11) * r1, Math.cos(a + 0.11) * r1, 0.86),
      ], 0.022, 8, 5));
    }
  }
  // Four heavy structural longeron girders bridging the cutaway waist + dorsal spine conduit
  for (const a of [-0.52, 0.52, -2.56, 2.56]) {
    pb.add('steel', rbox(0.16, 0.13, 2.58, 0.014), socket(a, 1.045, -0.36));
    if (hi) {
      for (const gz of [-1.42, -0.36, 0.70]) pb.add('dark', rbox(0.22, 0.18, 0.18, 0.012), socket(a, 1.04, gz));
    }
    if (ultra) {
      for (let k = 0; k < 6; k++) pb.add('chrome', cyl(0.018, 0.022, 0.036, 6), socket(a, 1.115, -1.25 + k * 0.36));
    }
  }
  // Dorsal armored spine cable-raceway spanning waist to forward bulkhead
  pb.add('dark', rbox(0.28, 0.14, 2.48, 0.02), M4.t(0, 1.03, -0.36));
  pb.add('hull', rbox(0.20, 0.06, 2.15, 0.012), M4.t(0, 1.11, -0.36), SEC);

  // 6. External sweeping copper coolant manifolds, braided rubber hoses & detachable flank radiator shrouds
  for (const s of SIDES) {
    // Upper copper coolant return loop
    pb.add('copper', tube([
      V(s * 0.78, 0.76, 1.05), V(s * 0.98, 0.78, 0.58), V(s * 1.02, 0.68, -0.40),
      V(s * 0.96, 0.72, -1.35), V(s * 0.76, 0.68, -1.85),
    ], 0.056, ultra ? 26 : hi ? 16 : 7, hi ? 7 : 5));
    // Lower braided rubber hydraulic line
    pb.add('rubber', tube([
      V(s * 0.68, -0.84, 1.02), V(s * 0.88, -0.82, 0.42), V(s * 0.90, -0.78, -0.48),
      V(s * 0.82, -0.80, -1.32), V(s * 0.66, -0.74, -1.86),
    ], 0.052, ultra ? 24 : hi ? 14 : 6, hi ? 7 : 5));
    if (hi) {
      for (const [px, py, pz] of [[0.98, 0.78, 0.58], [1.02, 0.68, -0.40], [0.96, 0.72, -1.35]]) {
        pb.add('chrome', cyl(0.078, 0.078, 0.08, 8).rotateX(HALF), M4.t(s * px, py, pz));
      }
    }
    if (ultra) {
      // Secondary slim chrome high-pressure sense line hugging the upper copper pipe
      pb.add('chrome', tube([
        V(s * 0.68, 0.86, 1.18), V(s * 0.88, 0.90, 0.48), V(s * 0.92, 0.82, -0.52), V(s * 0.72, 0.80, -1.78),
      ], 0.024, 20, 5));
      // Diagonal truss braces on the aft waist
      strut(pb, 'steel', V(s * 0.52, 0.92, -1.42), V(s * 0.92, 0.48, -0.92), 0.026, 5);
      strut(pb, 'steel', V(s * 0.52, 0.92, 0.68), V(s * 0.92, 0.48, 0.18), 0.026, 5);
    }

    // Detachable lower-flank radiator armor shroud (Bruchteil 'shroudL' / 'shroudR' at 35 % HP)
    pb.brk(s < 0 ? 'shroud-' : 'shroud+', () => {
      const m = M4.trs(s * 1.19, -0.42, -0.34, 0, 0, s * 0.24);
      pb.add('dark', rbox(0.28, 0.44, 2.08, 0.025), m);
      pb.add('hull', rbox(0.11, 0.48, 1.94, 0.02), m.clone().multiply(M4.t(s * 0.12, 0.01, 0)));
      pb.add('hull', rbox(0.13, 0.12, 1.72, 0.012), m.clone().multiply(M4.t(s * 0.13, 0.16, 0)), SEC);
      pb.add('hazard', rbox(0.26, 0.40, 0.12, 0.01), m.clone().multiply(M4.t(0, 0, 1.00)));
      pb.add('steel', rbox(0.32, 0.12, 0.22, 0.012), M4.t(s * 0.98, -0.38, 0.52));
      pb.add('steel', rbox(0.32, 0.12, 0.22, 0.012), M4.t(s * 0.98, -0.38, -1.20));
      if (hi) {
        const nL = ultra ? 12 : 7;
        for (let k = 0; k < nL; k++) {
          const lz = -0.78 + k * (1.56 / (nL - 1));
          pb.add('steel', rbox(0.04, 0.24, 0.036).rotateY(s * 0.38), m.clone().multiply(M4.t(s * 0.175, -0.06, lz)));
        }
        pb.add('copper', cyl(0.05, 0.05, 1.88, 7).rotateX(HALF), m.clone().multiply(M4.t(s * 0.04, -0.24, 0)));
      }
      if (ultra) {
        pb.add('glow', rbox(0.025, 0.032, 1.18), m.clone().multiply(M4.t(s * 0.18, 0.16, -0.06)));
        for (let k = 0; k < 6; k++) pb.add('chrome', cyl(0.015, 0.018, 0.03, 6).rotateZ(HALF), m.clone().multiply(M4.t(s * 0.18, 0.20, -0.75 + k * 0.30)));
      }
    });

    // Twin canted aft dorsal stabilizer fins (straddling the cable pylon)
    const finM = M4.trs(s * 0.38, 0, 0, 0, 0, -s * 0.34);
    pb.add('hull', fin([[-3.36, 0.88], [-3.52, 1.56], [-2.94, 1.58], [-2.02, 0.94]], 0.092), finM);
    pb.add('hull', fin([[-3.48, 1.40], [-3.52, 1.56], [-2.94, 1.58], [-2.82, 1.42]], 0.115), finM, SEC);
    pb.add('steel', rbox(0.14, 0.14, 1.12, 0.014), M4.trs(s * 0.68, 0.82, -2.68, 0, 0, -s * 0.34));
    if (ultra) pb.add('glow', rbox(0.03, 0.026, 0.42), finM.clone().multiply(M4.t(0, 1.575, -3.22)));

    // Twin straight-segment Oovo IV lunar landing skid rails (lowest point = -1.30 m)
    const sx = s * 0.46;
    const skPts = [V(sx, -0.96, 1.68), V(sx, -1.26, 1.12), V(sx, -1.26, -2.18), V(sx, -0.92, -2.72)];
    for (let i = 0; i < skPts.length - 1; i++) strut(pb, 'steel', skPts[i], skPts[i + 1], 0.044, 6);
    for (const sz of [1.12, -2.18]) pb.add('dark', sphere(0.052, 6, 4), M4.t(sx, -1.26, sz));
    if (hi) {
      for (const sz of [0.88, -0.38, -1.68]) {
        strut(pb, 'dark', V(sx, -0.90, sz), V(sx, -1.25, sz), 0.036, 6);
        pb.add('chrome', cyl(0.05, 0.05, 0.08, 6), M4.t(sx, -1.08, sz));
      }
    }
  }

  // Belly repulsor emitter plate (sits safely above skid bottom -1.30)
  bellyStrip(pb, 0.56, 3.6, -1.05, -0.25);

  // 7. Heavy Oovo IV magnetic energy-binder couplers (2.55 m behind intake front)
  const binder = V(1.32, 0.08, 1.18);
  couplers(pb, 1.16, binder.y, binder.z, 1.38);
  if (hi) {
    for (const s of SIDES) {
      pb.add('steel', rbox(0.14, 0.46, 0.54, 0.016), M4.t(s * 1.15, binder.y, binder.z));
      for (const dy of [-0.17, 0.17]) pb.add('copper', cyl(0.032, 0.042, 0.24, 6).rotateZ(HALF), M4.t(s * 1.24, binder.y + dy, binder.z));
    }
  }

  // 8. Recessed control-cable pylon, hinged airbrake flaps, and animated iris nozzle
  const { pylon, py } = cablePylon(pb, 1.04, -2.28);
  const flaps = SIDES.map(s => sideFlap(0.068, 0.46, 1.35, V(s * 1.24, 0.165, -0.63), -s));
  const jet = roundNozzle(pb, 0.72, rear, L, seg, hi);

  return {
    parts: pb.build(),
    breakParts: pb.buildBreaks(),
    spinner, fan, fanZ, fanMat: 'steel', fanSpin: 0.92, openRotor: true,
    ...jet, binder, flaps, R, L, pylon, top: py, frontZ: 3.92,
    hard: {
      nozzle: { z: rear, r0: 0.735, r1: 0.85, tipZ: rear - 0.085 * L, open: 0.99 },
      mouth: { z: lipZ, r: 1.06, ri: 0.885 },
      spikeZ: 3.85,
      body: { zA: -2.92, zB: -1.68, r: 1.05 },
      spine: { zA: 0.92, zB: 1.88, y: 1.18 },
      tail: { z: -2.98, y: 1.01 },
      sideMax: 1.48,
      bottomMax: 1.36,
    },
  };
}

export const forgeEngines = { warden };
export const forgeExtents: Record<keyof typeof forgeEngines, (s: EngineSpec) => EngineExtent> = {
  warden: ({ L }) => ({ coll: 1.38, side: 1.54, bottom: 1.38, top: 1.24, halfL: L / 2 }),
};
