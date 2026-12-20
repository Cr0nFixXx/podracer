// Custom high-detail podracer engines (2026-12-20):
//   warden   – Varden IV (Oovo IV industrial twin-turbine with triple forward intake scoops & cutaway combustor)
//   helix    – Helion S-8 (futuristic double-venturi twin-helix magneto-plasma ramjet with dual binders)
//   mandible – Korsak M-6 (brutalist split-jaw 6-barrel revolver-drum turbine with armored sponsons)
// Geometry only: no materials, no three/webgpu, no DOM (bundled into the node CI).
// Engine space: +z = forward (intake), -z = exhaust, +y = up; axis = z.
import * as THREE from 'three';
import { PartBuilder, M4, blade, boltRing, cyl, foil, lathe, loft, prof, radial, rbox, sphere, torus, tube } from './podKit';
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
/** Remap a partial livery-mode-1 lathe's axial `aLiv.y` onto the full engine span `[z0, z0 + len]`
 *  so forward cowlings stay cool under `uHeat` and livery bands do not repeat per panel. */
function spanLiv(g: THREE.BufferGeometry, z0: number, len: number) {
  const liv = g.attributes.aLiv, pos = g.attributes.position;
  if (liv && pos && len > 0) {
    for (let i = 0; i < liv.count; i++) liv.setY(i, Math.max(0, Math.min(1, (pos.getZ(i) - z0) / len)));
  }
  return g;
}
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
    pb.add('hull', spanLiv(lathe(prof([
      [1.06, 0.94, 1], [1.165, 1.02, 1], [1.185, 1.88, 1], [1.11, 1.92],
    ]), pSeg, 1, a0, span), rear, L));
    pb.add('hull', spanLiv(lathe(prof([
      [1.11, 1.96], [1.18, 2.02, 1], [1.16, 2.78, 1], [1.08, 2.86, 1],
    ]), pSeg, isShoulder ? 3 : 1, a0, span), rear, L));
    // Secondary amber accent stripe on forward-mid flank panels
    if (!isShoulder) {
      pb.add('hull', lathe(prof([[1.178, 2.40], [1.172, 2.66]]), Math.max(2, pSeg - 1), 3, a0 + 0.04, span - 0.08));
    }
    // Aft turbine armor plate
    pb.add('hull', spanLiv(lathe(prof([
      [0.98, -2.96, 1], [1.065, -2.86, 1], [1.07, -1.72, 1], [0.99, -1.64, 1],
    ]), pSeg, i % 3 === 1 ? 3 : 1, a0, span), rear, L));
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

// ------------------------------------------------------------------ helix: Helion S-8
/** Futuristic twin-helix magneto-plasma ramjet: detached double-venturi forward annular shroud
 *  (outer quadrants detachable as `cowl-`/`cowl+`), long needle shock-cone spinner with 16 chrome blades,
 *  windowed plasma-pinch chamber wrapped in two counter-wound 3D helical copper/chrome induction coils,
 *  forward-swept cantilevered gull-wing blades (`vane-`/`vane+`), dual energy-binder couplers,
 *  and a secondary aft mini-venturi cooling ring. */
function helix({ L, R, blades }: EngineSpec, seg: number): EngineGeo {
  const pb = new PartBuilder();
  const hi = seg >= 24, ultra = seg >= 40;
  const rear = -L / 2; // -4.20 for L = 8.4
  const lipZ = 3.68;

  // 1. Sculpted inner core & compressor barrel (outer -z -> +z, inner throat +z -> -z)
  pb.add('dark', lathe(prof([
    [0.58, rear, 1], [0.74, -3.76], [0.83, -3.22, 1], [0.84, -1.88, 1],
    [0.54, -1.58, 1], [0.46, -1.18], [0.46, 0.96], [0.54, 1.34, 1],
    [0.80, 1.68, 1], [0.83, 3.18], [0.76, lipZ, 1],
    [0.68, lipZ, 1], [0.67, 3.06], [0.62, 2.74, 1], [0, 2.68],
  ]), seg, 0));

  // Sleek painted aft & forward inner-barrel cowlings + champagne-gold trim bands
  pb.add('hull', spanLiv(lathe(prof([
    [0.66, -3.96, 1], [0.79, -3.56], [0.865, -3.14], [0.87, -1.94, 1], [0.78, -1.82],
  ]), seg, 1), rear, L));
  pb.add('hull', spanLiv(lathe(prof([
    [0.77, 1.66], [0.845, 1.78, 1], [0.865, 2.98], [0.815, 3.44, 1], [0.77, 3.52],
  ]), seg, 1), rear, L));
  pb.add('hull', collar(0.878, -2.92, 0.22, seg, 0.035, 3));
  pb.add('hull', collar(0.872, 2.02, 0.24, seg, 0.035, 3));
  pb.add('chrome', lathe(prof([
    [0.82, 3.42, 1], [0.79, 3.64], [0.74, lipZ + 0.04], [0.685, lipZ + 0.03, 1], [0.672, 3.46],
  ]), seg, 0));
  pb.add('glow', torus(0.678, 0.02, 5, seg), M4.t(0, 0, 3.50));
  if (hi) {
    pb.add('steel', radial(() => blade(0.20, 0.65, 0.17, 0.018, -0.88, -0.44, 1), ultra ? 16 : 10), M4.t(0, 0, 2.92));
    pb.add('glow', torus(0.64, 0.014, 5, seg), M4.t(0, 0, 2.84));
  }

  // Long fluted needle shock-cone spinner + 16 swept chrome compressor blades
  const fanZ = 3.28;
  const fan = radial(() => blade(0.20, 0.665, 0.23, 0.022, 1.12, 0.48, hi ? 3 : 1), Math.max(8, blades));
  const spinner = lathe(prof([
    [0.225, 3.10, 1], [0.242, 3.32, 1], [0.195, 3.56], [0.125, 3.88],
    [0.068, 4.18], [0.024, 4.35], [0, 4.42],
  ]), Math.max(12, seg), 0);

  // Machined chrome & steel bulkhead rings
  for (const [rz, rr, rw, mat] of [
    [-3.68, 0.78, 0.075, 'chrome'], [-3.18, 0.885, 0.09, 'steel'], [-1.90, 0.89, 0.11, 'chrome'],
    [-1.56, 0.60, 0.08, 'steel'], [1.32, 0.60, 0.08, 'steel'], [1.72, 0.87, 0.11, 'chrome'],
    [3.12, 0.865, 0.07, 'chrome'],
  ] as const) {
    pb.add(mat, collar(rr, rz, rw, seg, 0.055));
    if (ultra && rw >= 0.09) pb.add('chrome', boltRing(rr, 18, 0.016, rz, true));
  }

  // 2. Detached double-venturi forward annular shroud (4 sculpted quadrants; outer flanks = Bruchteil 'cowl-'/'cowl+')
  const qSeg = ultra ? 12 : hi ? 8 : 4;
  const qSpan = HALF - 0.08;
  const shroudProf: [number, number, (0 | 1)?][] = [
    [1.14, 2.12, 1], [1.22, 2.32], [1.26, 3.12], [1.20, 3.74],
    [1.12, 3.88, 1], [1.06, 3.74], [1.09, 3.08], [1.09, 2.28], [1.14, 2.12, 1],
  ];
  const lipProf: [number, number, (0 | 1)?][] = [
    [1.245, 3.38, 1], [1.208, 3.75], [1.122, 3.895, 1], [1.055, 3.74], [1.07, 3.52],
  ];
  const buildQuad = (centerA: number, isFlank: boolean) => {
    const a0 = centerA - qSpan / 2;
    pb.add('hull', spanLiv(lathe(prof(shroudProf), qSeg, isFlank ? 0 : 1, a0, qSpan), rear, L));
    pb.add('hull', lathe(prof(lipProf), qSeg, 3, a0 + 0.01, qSpan - 0.02));
    // Inner glowing ionization arc along the venturi throat
    pb.add('glow', lathe(prof([[1.062, 3.66], [1.072, 3.56]]), Math.max(3, qSeg - 1), 0, a0 + 0.06, qSpan - 0.12));
    // End-cap seal plates + swept stator struts tying the quadrant to the inner compressor barrel
    for (const sd of SIDES) {
      const ea = centerA + sd * (qSpan * 0.49);
      pb.add('chrome', fin([[2.14, 1.10], [2.32, 1.21], [3.12, 1.25], [3.74, 1.19], [3.86, 1.12], [3.72, 1.07], [2.30, 1.09]], 0.03), socket(ea, 0, 0));
    }
    const strutAngles = isFlank ? [centerA - 0.34, centerA + 0.34] : [centerA];
    for (const sa of strutAngles) {
      pb.add('steel', fin([[2.08, 0.80], [2.34, 1.13], [3.38, 1.11], [3.08, 0.80]], 0.068), socket(sa, 0, 0));
      if (hi) pb.add('chrome', fin([[3.04, 0.81], [3.36, 1.11], [3.50, 1.10], [3.18, 0.81]], 0.082), socket(sa, 0, 0));
    }
    if (hi) {
      // Sculpted exterior dorsal/flank speed-rib on each venturi quadrant
      pb.add('chrome', rbox(0.065, 0.048, 1.12, 0.01), socket(centerA, 1.245, 2.86));
      if (isFlank) pb.add('hull', fin([[2.18, 1.21], [2.52, 1.40], [3.26, 1.38], [3.62, 1.20]], 0.06), socket(centerA, 0, 0), SEC);
    }
    if (ultra) {
      for (let k = 0; k < 5; k++) {
        const ra = a0 + 0.14 + k * ((qSpan - 0.28) / 4);
        pb.add('chrome', cyl(0.014, 0.018, 0.03, 6), socket(ra, 1.235, 2.42));
        pb.add('copper', cyl(0.016, 0.016, 0.03, 6), socket(ra, 1.225, 3.28));
      }
      pb.add('dark', rbox(0.24, 0.038, 0.42, 0.008), socket(centerA + 0.28, 1.238, 2.82));
      for (let k = -2; k <= 2; k++) pb.add('steel', rbox(0.19, 0.018, 0.02), socket(centerA + 0.28, 1.258, 2.82 + k * 0.068));
    }
  };
  buildQuad(0, false);
  buildQuad(PI, false);
  pb.brk('cowl+', () => buildQuad(HALF, true));
  pb.brk('cowl-', () => buildQuad(-HALF, true));

  // Secondary aft mini-venturi cooling ring (distinctive layered chase-camera silhouette)
  pb.add('hull', lathe(prof([
    [0.95, -3.72, 1], [1.02, -3.56], [1.04, -3.14], [0.97, -2.98, 1],
    [0.93, -3.12], [0.92, -3.56], [0.95, -3.72, 1],
  ]), seg, 3));
  pb.add('glow', torus(0.945, 0.018, 5, seg), M4.t(0, 0, -3.66));
  for (let i = 0; i < 4; i++) {
    const a = (i + 0.5) * HALF;
    pb.add('chrome', fin([[-3.62, 0.72], [-3.54, 0.96], [-3.08, 0.96], [-3.06, 0.82]], 0.055), socket(a, 0, 0));
  }

  // 3. Exposed plasma-pinch core + counter-wound twin 3D helical induction coils (z = -1.52 .. +1.28)
  const nPinch = ultra ? 13 : hi ? 8 : 5;
  for (let i = 0; i < nPinch; i++) {
    const pz = -1.36 + i * (2.48 / (nPinch - 1));
    pb.add(i % 2 === 0 ? 'copper' : 'glow', collar(i % 2 === 0 ? 0.555 : 0.515, pz, i % 2 === 0 ? 0.085 : 0.055, hi ? 22 : 10, 0.09));
  }
  // Glowing continuous plasma-core axial slits
  for (let i = 0; i < (hi ? 6 : 4); i++) {
    const a = i * (TAU / (hi ? 6 : 4));
    pb.add('glow', rbox(0.036, 0.032, 2.38), socket(a, 0.475, -0.12));
  }
  // Two counter-wound 3D helical accelerator coils (copper primary + chrome secondary)
  const hPts = ultra ? 48 : hi ? 28 : 14;
  const hSeg = ultra ? 56 : hi ? 28 : 12;
  const hRad = ultra ? 7 : hi ? 6 : 4;
  for (const [dir, rad, rTube, mat, phase] of [
    [1, 0.67, 0.052, 'copper', 0],
    [-1, 0.745, 0.034, 'chrome', PI * 0.5],
  ] as const) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= hPts; i++) {
      const u = i / hPts, ang = phase + dir * u * TAU * 2.25;
      pts.push(V(Math.sin(ang) * rad, Math.cos(ang) * rad, -1.48 + u * 2.72));
    }
    pb.add(mat, tube(pts, rTube, hSeg, hRad));
  }
  if (ultra) {
    // Third fine offset copper feedback helix + ceramic standoff rings
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 40; i++) {
      const u = i / 40, ang = PI + u * TAU * 2.25;
      pts.push(V(Math.sin(ang) * 0.67, Math.cos(ang) * 0.67, -1.48 + u * 2.72));
    }
    pb.add('copper', tube(pts, 0.028, 44, 5));
    for (const cz of [-0.95, -0.12, 0.71]) pb.add('steel', torus(0.79, 0.022, 5, 28), M4.t(0, 0, cz));
  }

  // Four sculpted longitudinal carbon/hull bridge-fairings + dorsal spine beam (mounts kit spine cleanly)
  for (const a of [-0.66, 0.66, -2.48, 2.48]) {
    pb.add('carbon', rbox(0.16, 0.095, 3.46, 0.016), socket(a, 0.825, -0.10));
    pb.add('hull', rbox(0.11, 0.055, 3.10, 0.01), socket(a, 0.875, -0.10), SEC);
    if (hi) for (const bz of [-1.42, -0.12, 1.18]) pb.add('steel', rbox(0.22, 0.14, 0.16, 0.012), socket(a, 0.81, bz));
    if (ultra) for (let k = 0; k < 7; k++) pb.add('chrome', cyl(0.014, 0.017, 0.032, 6), socket(a, 0.905, -1.32 + k * 0.40));
  }
  pb.add('hull', rbox(0.24, 0.11, 3.55, 0.02), M4.t(0, 0.83, -0.10));
  pb.add('chrome', rbox(0.06, 0.03, 3.20), M4.t(0, 0.89, -0.10));
  // Mid-chamber clamping frame ring
  pb.add('steel', collar(0.86, -0.44, 0.12, seg, 0.055));

  // 4. Forward-swept cantilevered twin-blade gull-wing stabilizers (Bruchteil 'vane-'/'vane+' at 50 % HP)
  for (const s of SIDES) {
    // Sleek braided cryo-return conduit along lower bridge
    pb.add('rubber', tube([
      V(s * 0.56, -0.60, 1.72), V(s * 0.68, -0.72, 0.82), V(s * 0.68, -0.72, -1.05), V(s * 0.56, -0.60, -1.96),
    ], 0.038, ultra ? 22 : hi ? 12 : 6, 5));

    pb.brk(s < 0 ? 'vane-' : 'vane+', () => {
      // Root mounting saddle bridging the upper-outer and lower-outer coil frame
      pb.add('steel', rbox(0.18, 0.24, 1.68, 0.018), M4.t(s * 0.84, 0.02, -0.12));
      // Upper forward-swept futuristic dagger blade
      const upM = M4.trs(s * 0.82, 0.08, 0, 0, 0, -s * 1.18);
      pb.add('hull', fin([[-1.38, 0.0], [-0.28, 0.58], [1.18, 0.64], [0.56, 0.02]], 0.085), upM);
      pb.add('hull', fin([[0.18, 0.58], [1.18, 0.64], [0.82, 0.30], [0.56, 0.02]], 0.105), upM, SEC);
      // Lower counter-swept aerodynamic strake
      const loM = M4.trs(s * 0.80, -0.06, 0, 0, 0, -s * 2.02);
      pb.add('hull', fin([[-1.12, 0.0], [-0.62, 0.44], [0.46, 0.48], [0.16, 0.0]], 0.068), loM, SEC);
      // Sculpted metallic wingtip pod + turquoise marker
      pb.add('chrome', rbox(0.055, 0.06, 1.28, 0.01), M4.trs(s * 1.38, 0.31, 0.42, 0, 0, -s * 0.22));
      pb.add('glow', rbox(0.032, 0.028, 0.72), M4.trs(s * 1.40, 0.32, 0.52, 0, 0, -s * 0.22));
      if (hi) {
        strut(pb, 'chrome', V(s * 0.68, 0.56, -0.44), V(s * 1.18, 0.24, -0.22), 0.024, 5);
        pb.add('copper', cyl(0.038, 0.038, 1.22, 6).rotateX(HALF), M4.t(s * 0.90, 0.04, -0.10));
      }
      if (ultra) {
        for (let k = 0; k < 5; k++) pb.add('dark', rbox(0.04, 0.024, 0.16), M4.trs(s * 1.12, 0.22, -0.42 + k * 0.24, 0, 0, -s * 0.38));
      }
    });

    // Slim aft dorsal speed-fin straddling the cable pylon
    const tf = M4.trs(s * 0.30, 0, 0, 0, 0, -s * 0.42);
    pb.add('hull', fin([[-3.68, 0.78], [-3.98, 1.36], [-3.34, 1.34], [-2.28, 0.80]], 0.072), tf, SEC);
    if (ultra) pb.add('glow', rbox(0.022, 0.022, 0.48), tf.clone().multiply(M4.t(0, 1.35, -3.64)));

    // Slim straight ventral keel skid under the aft & mid core (lowest y = -1.16, above venturi -1.26)
    const kx = s * 0.34;
    strut(pb, 'chrome', V(kx, -0.78, 1.52), V(kx, -1.04, 0.96), 0.028, 5);
    strut(pb, 'chrome', V(kx, -1.04, 0.96), V(kx, -1.04, -2.35), 0.028, 5);
    strut(pb, 'chrome', V(kx, -1.04, -2.35), V(kx, -0.78, -2.92), 0.028, 5);
  }

  bellyStrip(pb, 0.42, 3.2, -0.86, -0.15);

  // 5. Dual energy-binder couplers (front primary at z = 1.48, aft auxiliary at z = -0.44 -> zOff = -1.92)
  pb.add('steel', collar(0.86, 1.48, 0.16, seg, 0.22));
  const binder = V(1.02, 0.04, 1.48);
  for (const off of [0, -1.92]) {
    couplers(pb, 0.86, binder.y, binder.z + off, 1.05);
    for (const s of SIDES) pb.add('steel', rbox(0.14, 0.28, 0.32, 0.012), M4.t(s * 0.83, binder.y, binder.z + off));
  }

  const { pylon, py } = cablePylon(pb, 0.86, -2.48);
  const flaps = SIDES.map(s => sideFlap(0.056, 0.42, 1.35, V(s * 0.96, 0.14, -2.06), -s));
  const jet = roundNozzle(pb, 0.58, rear, L, seg, hi);

  return {
    parts: pb.build(),
    breakParts: pb.buildBreaks(),
    spinner, fan, fanZ, fanMat: 'chrome', fanSpin: 1.05, openRotor: true,
    ...jet, binder, flaps, R, L, pylon, top: py, frontZ: 4.42,
    hard: {
      nozzle: { z: rear, r0: 0.60, r1: 0.72, tipZ: rear - 0.085 * L, open: 0.84 },
      mouth: { z: lipZ, r: 0.80, ri: 0.675 },
      spikeZ: 4.42,
      body: { zA: -3.10, zB: -1.96, r: 0.86 },
      spine: { zA: -1.32, zB: 1.05, y: 0.88 },
      tail: { z: -3.18, y: 0.85 },
      sideMax: 1.44,
      bottomMax: 1.30,
    },
  };
}

// ------------------------------------------------------------------ mandible: Korsak M-6
/** Brutalist Outer-Rim heavy mechanical "split-jaw revolver" turbine:
 *  twin vertically-split chamfered armored jaw-mandibles (upper jaw = Bruchteil `jaw`),
 *  recessed 8-blade wide-chord copper compressor rotor with blunt armored dome spinner,
 *  exposed 6-barrel radial revolver combustion-drum cluster with ribbed cooling fins & angled
 *  exhaust stub-stacks, flanking strut-mounted armored sponson-pods (`sponson-`/`sponson+`),
 *  octagonal faceted aft armor shroud, and dual heavy ventral crusher-skids. */
function mandible({ L, R, blades }: EngineSpec, seg: number): EngineGeo {
  const pb = new PartBuilder();
  const hi = seg >= 24, ultra = seg >= 40;
  const rear = -L / 2; // -3.25 for L = 6.5
  const lipZ = 2.68;
  const nCan = ultra ? 14 : hi ? 10 : 6;

  // 1. Inner cylindrical pressure core + recessed revolver spindle + intake throat
  pb.add('dark', lathe(prof([
    [0.68, rear, 1], [0.85, -2.88], [0.92, -2.55, 1], [0.92, -1.52, 1],
    [0.58, -1.32, 1], [0.52, -0.18], [0.58, 0.96, 1], [0.94, 1.22, 1],
    [0.96, 2.48], [0.90, lipZ, 1],
    [0.80, lipZ, 1], [0.79, 2.12], [0.74, 1.82, 1], [0, 1.76],
  ]), seg, 0));

  // Heavy faceted octagonal outer armor cowls (aft & forward) for a brutalist machined silhouette
  pb.add('hull', spanLiv(lathe(prof([
    [0.78, -3.02, 1], [0.99, -2.74, 1], [1.01, -1.58, 1], [0.91, -1.48, 1],
  ]), 8, 1, PI / 8), rear, L));
  pb.add('hull', spanLiv(lathe(prof([
    [0.92, 1.20, 1], [1.03, 1.32, 1], [1.03, 2.42, 1], [0.93, 2.58, 1],
  ]), 8, 1, PI / 8), rear, L));
  // Terracotta secondary armor collar & hazard trim around intake & aft shroud
  pb.add('hull', lathe(prof([
    [1.005, -2.58, 1], [1.028, -2.50, 1], [1.028, -2.18, 1], [1.005, -2.10, 1],
  ]), 8, 3, PI / 8));
  pb.add('hazard', collar(0.99, 2.48, 0.13, 8, 0.06));
  pb.add('steel', lathe(prof([
    [0.95, 2.52, 1], [0.92, lipZ + 0.04, 1], [0.81, lipZ + 0.04, 1], [0.792, 2.48],
  ]), seg, 0));
  pb.add('glow', torus(0.798, 0.024, 5, seg), M4.t(0, 0, 2.52));
  if (hi) {
    pb.add('steel', radial(() => blade(0.24, 0.77, 0.22, 0.026, -0.82, -0.40, 1), 10), M4.t(0, 0, 1.98));
    pb.add('chrome', boltRing(0.865, 16, 0.02, lipZ + 0.032));
  }

  // Heavy 8-blade wide-chord copper scimitar rotor + blunt bolted bullet-dome spinner
  const fanZ = 2.30;
  const fan = radial(() => blade(0.24, 0.785, 0.36, 0.04, 0.96, 0.40, hi ? 3 : 1), Math.max(6, blades));
  const spinner = lathe(prof([
    [0.295, 2.12, 1], [0.305, 2.36, 1], [0.275, 2.58], [0.205, 2.78], [0.105, 2.90], [0, 2.94],
  ]), Math.max(12, seg), 0);

  // Heavy octagonal steel bulkhead clamping yokes framing the revolver drum
  for (const [yz, yr, yw] of [[-2.78, 1.03, 0.14], [-1.50, 1.05, 0.16], [-0.18, 0.98, 0.12], [1.14, 1.06, 0.16]] as const) {
    pb.add('steel', lathe(prof([
      [yr - 0.14, yz - yw / 2], [yr, yz - yw * 0.42, 1], [yr, yz + yw * 0.42, 1], [yr - 0.14, yz + yw / 2],
    ]), 8, 0, PI / 8));
    if (ultra) pb.add('chrome', boltRing(yr - 0.02, 16, 0.022, yz, true));
  }

  // 2. Twin vertically-split chamfered armored jaw-mandibles (upper = Bruchteil 'jaw' at 35 % HP)
  const buildJaw = (sy: -1 | 1) => {
    const jSeg = ultra ? 16 : hi ? 12 : 8;
    const secs = [
      { z: 1.24, w: 0.78, hT: 0.14, hB: 0.14, y: sy * 0.98, n: 4.8 },
      { z: 1.88, w: 0.88, hT: 0.19, hB: 0.16, y: sy * 1.12, n: 5.0 },
      { z: 2.78, w: 0.82, hT: 0.18, hB: 0.14, y: sy * 1.13, n: 5.0 },
      { z: 3.34, w: 0.62, hT: 0.12, hB: 0.10, y: sy * 1.04, n: 4.6 },
      { z: 3.52, w: 0.46, hT: 0.05, hB: 0.05, y: sy * 0.98, n: 4.2 },
    ];
    pb.add('hull', loft(secs, jSeg, 0));
    // Burnt-terracotta armored brow plate & hazard bumper lip
    pb.add('hull', rbox(1.12, 0.09, 1.38, 0.018), M4.trs(0, sy * 1.27, 2.34, sy * 0.02), SEC);
    pb.add('hazard', rbox(0.84, 0.08, 0.16, 0.01), M4.t(0, sy * 1.06, 3.34));
    pb.add('dark', rbox(1.26, 0.18, 0.42, 0.02), M4.t(0, sy * 0.98, 1.48));
    pb.add('glow', rbox(0.56, 0.036, 0.05), M4.t(0, sy * 1.00, 3.51));
    // Side pincer-cheek plates & hydraulic jaw-actuator rams
    for (const s of SIDES) {
      pb.add('steel', fin([[1.32, sy * 0.72], [1.56, sy * 1.16], [3.22, sy * 1.12], [3.44, sy * 0.94], [2.56, sy * 0.76]], 0.085), M4.t(s * 0.72, 0, 0));
      strut(pb, 'chrome', V(s * 0.56, sy * 0.86, 1.56), V(s * 0.56, sy * 1.02, 2.74), 0.038, 6);
      if (hi) {
        pb.add('dark', cyl(0.064, 0.064, 0.52, 7).rotateX(HALF), M4.t(s * 0.56, sy * 0.92, 1.88));
        pb.add('copper', cyl(0.032, 0.032, 0.22, 6).rotateZ(HALF), M4.t(s * 0.76, sy * 1.04, 1.62));
      }
      if (ultra) {
        for (let k = 0; k < 5; k++) pb.add('chrome', cyl(0.018, 0.022, 0.035, 6), M4.t(s * 0.48, sy * 1.315, 1.76 + k * 0.29));
      }
    }
    if (ultra) {
      // Recessed cooling louver grille on the jaw crown
      pb.add('dark', rbox(0.62, 0.04, 0.68, 0.008), M4.t(0, sy * 1.31, 2.28));
      for (let k = -3; k <= 3; k++) pb.add('steel', rbox(0.54, 0.026, 0.032), M4.t(0, sy * 1.332, 2.28 + k * 0.085));
    }
  };
  pb.brk('jaw', () => buildJaw(1));
  buildJaw(-1);
  // Exposed bare hinge lugs on top of the intake barrel (visible once upper jaw shears off!)
  for (const s of SIDES) pb.add('steel', rbox(0.16, 0.14, 0.36, 0.012), M4.t(s * 0.48, 0.96, 1.62));

  // 3. Exposed 6-barrel radial "revolver" combustion-drum cluster (z = -1.32 .. +0.96)
  for (const gz of [-0.82, -0.18, 0.46]) pb.add('glow', torus(0.565, 0.022, 5, hi ? 20 : 10), M4.t(0, 0, gz));
  for (let i = 0; i < 6; i++) {
    const a = (i + 0.5) * (TAU / 6); // 30°, 90°, 150°, 210°, 270°, 330°
    const rOrb = 0.74;
    pb.add('dark', cyl(0.24, 0.24, 2.30, nCan).rotateX(HALF), socket(a, rOrb, -0.18));
    pb.add('steel', cyl(0.265, 0.265, 0.30, nCan).rotateX(HALF), socket(a, rOrb, -1.16));
    pb.add('steel', cyl(0.265, 0.265, 0.30, nCan).rotateX(HALF), socket(a, rOrb, 0.80));
    pb.add('hull', cyl(0.258, 0.258, 0.62, nCan).rotateX(HALF), socket(a, rOrb, -0.18), SEC);
    // Glowing amber plasma-ignition sight-slot on each barrel
    pb.add('glow', rbox(0.055, 0.028, 0.52), socket(a, rOrb + 0.245, 0.38));
    pb.add('glow', rbox(0.055, 0.028, 0.52), socket(a, rOrb + 0.245, -0.74));
    // Ribbed cooling-fin collars
    const nRib = ultra ? 8 : hi ? 4 : 0;
    for (let k = 0; k < nRib; k++) {
      const rz = -0.92 + k * (1.48 / Math.max(1, nRib - 1));
      if (Math.abs(rz + 0.18) < 0.22) continue;
      pb.add(k % 2 ? 'copper' : 'steel', cyl(0.278, 0.278, 0.042, nCan).rotateX(HALF), socket(a, rOrb, rz));
    }
    // Angled mechanical exhaust stub-stacks kicking out & aft on the 4 diagonal barrels
    if (i !== 1 && i !== 4) {
      for (const ez of [-0.62, 0.26]) {
        const sm = socket(a, rOrb + 0.28, ez).multiply(M4.trs(0, 0, 0, -0.62, 0, 0));
        pb.add('dark', cyl(0.068, 0.082, 0.34, hi ? 8 : 5), sm);
        if (hi) pb.add('copper', torus(0.082, 0.016, 5, 10), sm.clone().multiply(M4.trs(0, -0.09, 0, HALF)));
      }
    }
    if (ultra) {
      // Twin chrome pushrod tubes flanking each revolver barrel + end-cap bolts + braided cross-hose
      for (const sd of SIDES) {
        pb.add('chrome', cyl(0.022, 0.022, 2.08, 6).rotateX(HALF), socket(a + sd * 0.22, rOrb + 0.16, -0.18));
      }
      for (let b = 0; b < 6; b++) {
        const ba = b * (TAU / 6);
        pb.add('chrome', cyl(0.016, 0.02, 0.03, 6).rotateX(HALF), socket(a, rOrb, 0.96).multiply(M4.t(Math.cos(ba) * 0.20, Math.sin(ba) * 0.20, 0)));
      }
      const aNext = a + TAU / 6;
      pb.add('rubber', tube([
        V(Math.sin(a) * 0.88, Math.cos(a) * 0.88, -1.06),
        V(Math.sin((a + aNext) / 2) * 0.98, Math.cos((a + aNext) / 2) * 0.98, -0.96),
        V(Math.sin(aNext) * 0.88, Math.cos(aNext) * 0.88, -1.06),
      ], 0.028, 10, 5));
    }
  }
  // Heavy dorsal steel spine girder over the revolver drum (clean mount for kit spine parts)
  pb.add('steel', rbox(0.30, 0.14, 2.68, 0.016), M4.t(0, 0.96, -0.18));
  pb.add('dark', rbox(0.18, 0.08, 2.38, 0.01), M4.t(0, 1.03, -0.18));

  // 4. Flanking strut-mounted armored sponson-pods (Bruchteil 'sponson-'/'sponson+' at 50 % HP)
  for (const s of SIDES) {
    pb.brk(s < 0 ? 'sponson-' : 'sponson+', () => {
      const sx = s * 1.28, sy = -0.38;
      pb.add('hull', loft([
        { z: -1.12, w: 0.14, hT: 0.18, hB: 0.18, n: 4.2 },
        { z: -0.78, w: 0.20, hT: 0.28, hB: 0.26, n: 4.6 },
        { z: 0.82, w: 0.20, hT: 0.28, hB: 0.26, n: 4.6 },
        { z: 1.28, w: 0.13, hT: 0.16, hB: 0.14, n: 4.0 },
      ], hi ? 12 : 8, 0), M4.t(sx, sy, 0));
      pb.add('hull', rbox(0.10, 0.24, 1.56, 0.014), M4.t(sx + s * 0.16, sy + 0.04, 0.02), SEC);
      pb.add('hazard', rbox(0.34, 0.36, 0.14, 0.01), M4.t(sx, sy, 0.94));
      pb.add('dark', cyl(0.12, 0.15, 0.22, hi ? 10 : 6).rotateX(HALF), M4.t(sx, sy, -1.16));
      pb.add('glow', rbox(0.12, 0.03, 1.18), M4.t(sx, sy - 0.265, 0.02));
      // Triangulated steel A-frame struts & chrome damper linking sponson to main bulkheads
      for (const sz of [-0.72, 0.72]) {
        strut(pb, 'steel', V(s * 0.84, -0.18, sz), V(sx - s * 0.08, sy + 0.10, sz), 0.048, 6);
        strut(pb, 'steel', V(s * 0.78, -0.58, sz), V(sx - s * 0.08, sy - 0.12, sz), 0.044, 6);
      }
      pb.add('copper', tube([
        V(s * 0.86, -0.32, 1.18), V(sx - s * 0.04, sy + 0.24, 0.62), V(sx - s * 0.04, sy + 0.24, -0.62), V(s * 0.86, -0.32, -1.48),
      ], 0.042, hi ? 16 : 6, 6));
      if (hi) {
        strut(pb, 'chrome', V(s * 0.88, -0.16, 0.12), V(sx - s * 0.06, sy + 0.16, -0.18), 0.032, 6);
        pb.add('glow', torus(0.085, 0.018, 5, 10), M4.t(sx, sy, -1.27));
      }
      if (ultra) {
        for (let k = 0; k < 6; k++) pb.add('chrome', cyl(0.015, 0.018, 0.03, 6).rotateZ(HALF), M4.t(sx + s * 0.21, sy + 0.10, -0.62 + k * 0.26));
      }
    });

    // Lateral intake debris-guard bumper bar between upper & lower jaws
    strut(pb, 'steel', V(s * 0.94, 0.42, 2.38), V(s * 0.96, 0.42, 2.98), 0.036, 5);
    strut(pb, 'steel', V(s * 0.94, -0.42, 2.38), V(s * 0.96, -0.42, 2.98), 0.036, 5);
    strut(pb, 'steel', V(s * 0.96, -0.42, 2.98), V(s * 0.96, 0.42, 2.98), 0.036, 5);

    // Chunky angled aft dorsal stabilizer fins (straddling cable pylon)
    const fm = M4.trs(s * 0.40, 0, 0, 0, 0, -s * 0.28);
    pb.add('hull', fin([[-2.92, 0.84], [-3.06, 1.44], [-2.32, 1.44], [-1.72, 0.88]], 0.11), fm);
    pb.add('hull', fin([[-3.04, 1.28], [-3.06, 1.44], [-2.32, 1.44], [-2.22, 1.28]], 0.135), fm, SEC);
    if (ultra) {
      for (const rz of [-2.82, -2.28, -1.78]) pb.add('chrome', cyl(0.018, 0.022, 0.035, 6), socket(s * 0.78, 1.00, rz));
    }

    // Twin heavy straight-tube ventral crusher-skids (lowest point = -1.39 m)
    const kx = s * 0.48;
    const pts = [V(kx, -0.92, 1.22), V(kx, -1.34, 0.74), V(kx, -1.34, -2.02), V(kx, -0.88, -2.56)];
    for (let i = 0; i < pts.length - 1; i++) strut(pb, 'steel', pts[i], pts[i + 1], 0.052, 6);
    for (const kz of [0.74, -2.02]) pb.add('dark', sphere(0.058, 6, 4), M4.t(kx, -1.34, kz));
    if (hi) for (const kz of [0.56, -0.62, -1.68]) strut(pb, 'dark', V(kx, -0.90, kz), V(kx, -1.32, kz), 0.042, 6);
  }

  bellyStrip(pb, 0.56, 2.9, -1.04, -0.45);
  // Octagonal outer carbon/steel nozzle heat-shield collar
  pb.add('carbon', lathe(prof([[0.72, -3.22, 1], [0.88, -2.92, 1], [0.96, -2.76, 1]]), 8, 0, PI / 8));

  // 5. Heavy side energy-binder couplers (seated between the jaws on the solid forward housing)
  const binder = V(1.18, 0.22, 1.48);
  couplers(pb, 1.02, binder.y, binder.z, 1.28);

  const { pylon, py } = cablePylon(pb, 0.98, -2.14);
  const flaps = SIDES.map(s => sideFlap(0.068, 0.46, 1.25, V(s * 1.14, 0.26, -1.40), -s));
  const jet = roundNozzle(pb, 0.68, rear, L, seg, hi);

  return {
    parts: pb.build(),
    breakParts: pb.buildBreaks(),
    spinner, fan, fanZ, fanMat: 'copper', fanSpin: 0.58, openRotor: true,
    ...jet, binder, flaps, R, L, pylon, top: py, frontZ: 3.52,
    hard: {
      nozzle: { z: rear, r0: 0.70, r1: 0.82, tipZ: rear - 0.085 * L, open: 0.94 },
      mouth: { z: lipZ, r: 0.94, ri: 0.795 },
      spikeZ: 2.94,
      body: { zA: -2.72, zB: -1.58, r: 0.96 },
      spine: { zA: -1.18, zB: 0.85, y: 1.04 },
      tail: { z: -2.78, y: 0.95 },
      sideMax: 1.50,
      bottomMax: 1.44,
    },
  };
}

export const forgeEngines = { warden, helix, mandible };
export const forgeExtents: Record<keyof typeof forgeEngines, (s: EngineSpec) => EngineExtent> = {
  warden: ({ L }) => ({ coll: 1.38, side: 1.54, bottom: 1.38, top: 1.24, halfL: L / 2 }),
  helix: ({ L }) => ({ coll: 1.32, side: 1.48, bottom: 1.32, top: 1.02, halfL: L / 2 }),
  mandible: ({ L }) => ({ coll: 1.42, side: 1.58, bottom: 1.46, top: 1.18, halfL: L / 2 }),
};
