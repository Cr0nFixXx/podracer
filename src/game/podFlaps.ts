// Individual sculpted airbrake / steering flap geometry and telescoping hydraulic rams
// for all 25 podracers. Material-free (no three/webgpu, TSL or DOM imports — bundled in node CI).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { EngineStyle } from './data';
import { M4, PartBuilder, cyl, extrude, rbox } from './podKit';
import type { EngineGeo, EngineSpec } from './podParts';

export type FlapFamily = 'scoop' | 'chevron' | 'shield' | 'crescent' | 'delta' | 'rudder' | 'vane';

export interface FlapPlan {
  /** Silhouette family shared with a small cluster of racers, never identical in proportions. */
  family: FlapFamily;
  /** Hinge station as a fraction of barrel length L (0 = middle, + = toward intake). */
  station: number;
  /** Vertical offset of the hinge midpoint from the engine axis (m). */
  y: number;
  /** Flap span / height along Y (m). */
  h: number;
  /** Flap chord along -Z from the front hinge (m). */
  chord: number;
  /** Trailing-edge vertical sweep as a fraction of h (+ sweeps up, - sweeps down). */
  sweep: number;
  /** Tip taper ratio relative to root height h (0.42..0.92). */
  taper: number;
  /** Inward cylindrical barrel camber at y = ±h/2 (m; 0 on flat slab/stack engines). */
  camber: number;
  /** Optional twin/single rib count per flap on the sculpted face. */
  ribs: 1 | 2;
  /** Contrasting center racing stripe width ratio (0.14..0.34). */
  stripe: number;
  /** Radial stance multiplier or explicit extra inset from engine barrel (m). */
  inset?: number;
}

const PLAN: Record<EngineStyle, FlapPlan> = {
  // ---- Signature GEMINI MK-IV tapered beveled curved intake scoops ----
  vortex:     { family: 'scoop',    station: -0.098, y: -0.31,  h: 0.98, chord: 1.92, sweep:  0.11, taper: 0.52, camber: 0.065, ribs: 2, stripe: 0.24 },
  cryofan:    { family: 'scoop',    station:  0.105, y:  0.048, h: 1.18, chord: 1.96, sweep:  0.16, taper: 0.56, camber: 0.072, ribs: 2, stripe: 0.22 },
  compressor: { family: 'scoop',    station: -0.042, y: -0.148, h: 1.16, chord: 2.02, sweep: -0.13, taper: 0.54, camber: 0.070, ribs: 2, stripe: 0.26 },
  sunburst:   { family: 'scoop',    station:  0.295, y: -0.205, h: 1.24, chord: 1.88, sweep: -0.06, taper: 0.58, camber: 0.068, ribs: 2, stripe: 0.20 },
  turbine:    { family: 'scoop',    station:  0.185, y:  0.215, h: 1.22, chord: 2.48, sweep:  0.14, taper: 0.50, camber: 0.075, ribs: 2, stripe: 0.25 },
  // ---- Sharp swept interceptor chevrons ----
  needle:     { family: 'chevron',  station:  0.205, y:  0.194, h: 0.96, chord: 2.38, sweep:  0.30, taper: 0.46, camber: 0.042, ribs: 1, stripe: 0.19 }, // elana (L=8.5); mavik (L=8) handled below
  blade:      { family: 'chevron',  station:  0.018, y:  0.315, h: 0.96, chord: 1.84, sweep:  0.19, taper: 0.46, camber: 0.048, ribs: 1, stripe: 0.21 },
  scythe:     { family: 'chevron',  station: -0.128, y: -0.195, h: 0.88, chord: 2.08, sweep: -0.18, taper: 0.42, camber: 0.045, ribs: 1, stripe: 0.18 },
  // ---- Heavy chamfered armored cowl blast-doors ----
  split:      { family: 'shield',   station:  0.094, y: -0.115, h: 1.44, chord: 2.24, sweep: -0.07, taper: 0.78, camber: 0.062, ribs: 2, stripe: 0.28 },
  heavy:      { family: 'shield',   station:  0.136, y: -0.202, h: 1.38, chord: 2.22, sweep: -0.09, taper: 0.82, camber: 0.058, ribs: 2, stripe: 0.30 }, // odo (L=7); teemo (L=5) handled below
  stack:      { family: 'shield',   station: -0.048, y:  0.225, h: 1.30, chord: 2.32, sweep:  0.06, taper: 0.84, camber: 0.000, ribs: 2, stripe: 0.27 },
  // ---- Curved organic / ring-hugging crescent shells ----
  hoop:       { family: 'crescent', station:  0.072, y:  0.305, h: 1.16, chord: 1.66, sweep:  0.22, taper: 0.56, camber: 0.032, ribs: 1, stripe: 0.20 },
  carapace:   { family: 'crescent', station: -0.182, y:  0.084, h: 1.24, chord: 1.72, sweep: -0.10, taper: 0.62, camber: 0.074, ribs: 2, stripe: 0.26 },
  ring:       { family: 'crescent', station:  0.208, y:  0.118, h: 0.86, chord: 2.10, sweep:  0.18, taper: 0.54, camber: 0.038, ribs: 1, stripe: 0.21 },
  // ---- Clipped low-drag delta brakes ----
  talon:      { family: 'delta',    station: -0.076, y:  0.056, h: 1.02, chord: 2.20, sweep:  0.12, taper: 0.48, camber: 0.052, ribs: 1, stripe: 0.20 },
  triad:      { family: 'delta',    station: -0.111, y:  0.126, h: 1.04, chord: 2.42, sweep:  0.17, taper: 0.46, camber: 0.044, ribs: 1, stripe: 0.18 },
  long:       { family: 'delta',    station: -0.018, y:  0.098, h: 1.22, chord: 2.54, sweep: -0.06, taper: 0.52, camber: 0.056, ribs: 1, stripe: 0.22 },
  // ---- Tall swept split-rudder panels ----
  slab:       { family: 'rudder',   station: -0.252, y:  0.765, h: 0.94, chord: 1.64, sweep:  0.05, taper: 0.60, camber: 0.000, ribs: 1, stripe: 0.21, inset: 0.05 },
  rotor:      { family: 'rudder',   station: -0.122, y:  0.072, h: 1.22, chord: 1.52, sweep:  0.14, taper: 0.66, camber: 0.055, ribs: 2, stripe: 0.24 },
  // ---- High-tech notched skeletal induction vanes ----
  cage:       { family: 'vane',     station:  0.398, y:  0.088, h: 1.14, chord: 1.88, sweep: -0.12, taper: 0.60, camber: 0.050, ribs: 1, stripe: 0.19 },
  induction:  { family: 'vane',     station: -0.255, y:  0.238, h: 0.92, chord: 1.98, sweep:  0.18, taper: 0.55, camber: 0.046, ribs: 1, stripe: 0.19 },
  gyre:       { family: 'vane',     station: -0.168, y: -0.104, h: 1.08, chord: 1.84, sweep: -0.16, taper: 0.58, camber: 0.052, ribs: 1, stripe: 0.22 },
  quad:       { family: 'vane',     station:  0.275, y:  0.092, h: 0.80, chord: 1.70, sweep:  0.11, taper: 0.62, camber: 0.036, ribs: 1, stripe: 0.20 },
};

const MAVIK_PLAN: FlapPlan = { family: 'chevron', station: -0.028, y: 0.068, h: 0.80, chord: 2.26, sweep: 0.13, taper: 0.43, camber: 0.038, ribs: 1, stripe: 0.17 };
const TEEMO_PLAN: FlapPlan = { family: 'shield',  station:  0.202, y: 0.236, h: 1.32, chord: 1.64, sweep: 0.07, taper: 0.80, camber: 0.054, ribs: 2, stripe: 0.26 };

export function flapPlanFor(spec: EngineSpec): FlapPlan {
  if (spec.style === 'needle' && spec.L <= 8) return MAVIK_PLAN;
  if (spec.style === 'heavy' && spec.L <= 6) return TEEMO_PLAN;
  return PLAN[spec.style];
}

/**
 * Generates a crisp 2D flap silhouette in (z, y) coordinates where z = 0 is the front hinge
 * and z = -chord is the trailing edge (matching `foil(...).rotateY(-Math.PI/2)`).
 * Notice: `foil` maps (x, y) -> after `rotateY(-PI/2)`, (x, y, z) -> (-z, y, x), so x in [-chord, 0] -> z in [-chord, 0].
 */
function silhouetteFor(p: FlapPlan, lite = false): [number, number][] {
  const { family, h, chord: c, sweep: sw, taper: tp } = p;
  const hh = h * 0.5;
  const tipH = hh * tp;
  const sy = h * sw;
  if (lite && (family === 'vane' || family === 'shield')) {
    return [
      [0, -hh * 0.84], [0, hh * 0.84],
      [-c * 0.22, hh * 0.98 + sy * 0.2],
      [-c * 0.90, tipH * 1.04 + sy * 0.92],
      [-c, sy],
      [-c * 0.90, -tipH * 1.04 + sy * 0.72],
      [-c * 0.22, -hh * 0.96],
    ];
  }
  switch (family) {
    case 'scoop':
      // Signature GEMINI MK-IV curved tapered scoop with proud shoulder & clipped tip.
      return [
        [0, -hh * 0.84], [0, hh * 0.84],
        [-c * 0.24, hh * 1.02 + sy * 0.18],
        [-c * 0.62, hh * 0.86 + sy * 0.58],
        [-c * 0.90, tipH * 1.08 + sy * 0.88],
        [-c, tipH * 0.62 + sy],
        [-c, -tipH * 0.62 + sy],
        [-c * 0.90, -tipH * 1.08 + sy * 0.88],
        [-c * 0.62, -hh * 0.86 + sy * 0.58],
        [-c * 0.24, -hh * 1.02 + sy * 0.18],
      ];
    case 'chevron':
      // Aggressive swept razor interceptor blade.
      return [
        [0, -hh * 0.78], [0, hh * 0.78],
        [-c * 0.20, hh * 0.98 + sy * 0.25],
        [-c * 0.78, tipH * 1.32 + sy * 0.86],
        [-c, tipH * 0.45 + sy],
        [-c * 0.84, -tipH * 0.92 + sy * 0.82],
        [-c * 0.36, -hh * 0.94 + sy * 0.28],
      ];
    case 'shield':
      // Broad rugged chamfered armored blast-door with notched trailing bevel.
      return [
        [0, -hh * 0.88], [0, hh * 0.88],
        [-c * 0.14, hh * 1.00],
        [-c * 0.82, hh * 0.94 + sy * 0.72],
        [-c, tipH * 0.92 + sy],
        [-c, tipH * 0.22 + sy],
        [-c * 0.91, sy * 0.92],
        [-c, -tipH * 0.22 + sy],
        [-c, -tipH * 0.92 + sy],
        [-c * 0.82, -hh * 0.94 + sy * 0.48],
        [-c * 0.14, -hh * 1.00],
      ];
    case 'crescent':
      // Smooth curved arc shell for ring/carapace pods.
      return [
        [0, -hh * 0.76], [0, hh * 0.76],
        [-c * 0.28, hh * 1.04 + sy * 0.22],
        [-c * 0.68, hh * 0.92 + sy * 0.68],
        [-c * 0.94, tipH * 0.95 + sy * 0.92],
        [-c, sy],
        [-c * 0.94, -tipH * 0.95 + sy * 0.76],
        [-c * 0.64, -hh * 0.90 + sy * 0.42],
        [-c * 0.22, -hh * 0.98 + sy * 0.10],
      ];
    case 'delta':
      // Crisp angular stealth delta brake with clipped rear notch.
      return [
        [0, -hh * 0.82], [0, hh * 0.82],
        [-c * 0.16, hh * 0.98 + sy * 0.12],
        [-c * 0.88, tipH * 1.15 + sy * 0.92],
        [-c, tipH * 0.55 + sy],
        [-c * 0.94, -tipH * 0.78 + sy * 0.86],
        [-c * 0.52, -hh * 0.88 + sy * 0.35],
        [-c * 0.12, -hh * 0.96],
      ];
    case 'rudder':
      // Swept trapezoidal split-rudder panel.
      return [
        [0, -hh * 0.88], [0, hh * 0.86],
        [-c * 0.26, hh * 1.02 + sy * 0.42],
        [-c * 0.92, tipH * 1.18 + sy],
        [-c, tipH * 0.65 + sy],
        [-c * 0.90, -tipH * 0.88 + sy * 0.62],
        [-c * 0.18, -hh * 0.96],
      ];
    case 'vane':
      // Stepped skeletal induction vane with mid-chord aerodynamic relief notch.
      return [
        [0, -hh * 0.84], [0, hh * 0.84],
        [-c * 0.20, hh * 0.98 + sy * 0.2],
        [-c * 0.58, hh * 0.82 + sy * 0.55],
        [-c * 0.66, hh * 0.64 + sy * 0.62],
        [-c * 0.94, tipH * 1.04 + sy * 0.92],
        [-c, tipH * 0.48 + sy],
        [-c, -tipH * 0.48 + sy],
        [-c * 0.94, -tipH * 1.04 + sy * 0.92],
        [-c * 0.66, -hh * 0.64 + sy * 0.42],
        [-c * 0.20, -hh * 0.98],
      ];
  }
}

/**
 * Tapers thickness from sturdy hinge (z = 0) to crisp aerodynamic trailing edge (z = -chord),
 * and curves the plate gently inward toward the engine barrel (-out) as |y| grows.
 */
function shapeFlapPlate(g: THREE.BufferGeometry, h: number, chord: number, camber: number, out: number) {
  const pos = g.attributes.position as THREE.BufferAttribute;
  const half = Math.max(0.05, h * 0.5);
  const invC = 1 / Math.max(0.15, chord);
  for (let i = 0; i < pos.count; i++) {
    const z = pos.getZ(i);
    const u = THREE.MathUtils.clamp(-z * invC, 0, 1);
    const taper = 1 - 0.44 * u;
    const zt = THREE.MathUtils.clamp(-z / Math.max(0.15, chord * 0.36), 0, 1);
    const yt = THREE.MathUtils.clamp(Math.abs(pos.getY(i)) / half, 0, 1);
    const bend = camber > 0.001 ? -out * camber * yt * yt * zt : 0;
    pos.setX(i, pos.getX(i) * taper + bend);
  }
  g.computeVertexNormals();
}

/** Metadata stored on each FlapGeo so `buildFlapRams` can anchor real telescoping hydraulic pistons. */
export interface FlapRamMount {
  /** Inward inset from flap pivot X to cowl anchor X (m). */
  inset: number;
  /** Flap span height (m) for vertical placement of single/twin rams. */
  h: number;
  /** Flap chord (m) for axial placement of cowl & flap anchors. */
  chord: number;
  /** Outward radial direction (-1 or +1) in engine space. */
  out: number;
}

/**
 * Rebuilds every engine's airbrake / steering flaps with its own sculpted, beveled, cambered
 * silhouette, contrasting racing stripe, stiffening ribs, and machined hinge knuckle.
 * Optionally adds static cowl-side hinge clevis brackets to `staticPb` (`seg >= 24`).
 */
export function buildSculptedFlaps(eg: EngineGeo, spec: EngineSpec, seg: number, staticPb?: PartBuilder): void {
  const { R, L, style } = spec;
  const p = flapPlanFor(spec);
  const { station, y, h, chord, sweep, camber, ribs, stripe } = p;
  const bevel = seg >= 40 ? 0.011 : seg >= 28 ? 0.006 : 0;
  const thick = THREE.MathUtils.clamp(0.062 + 0.016 * R, 0.068, 0.094);
  const pts = silhouetteFor(p, seg < 20);
  const sweepAng = Math.atan2(h * sweep * 0.85, chord);
  const inset = p.inset ?? THREE.MathUtils.clamp(0.09 + 0.04 * R, 0.08, 0.14);
  const SEC: [number, number, number] = [0, 0, 3];
  const PRI: [number, number, number] = [0, 0, 0];

  for (const flap of eg.flaps) {
    const out = -flap.sign;
    const x = Math.max(Math.abs(flap.pivot.x), style === 'slab' ? 0 : Math.min(eg.hard.sideMax, R * 1.07));
    flap.pivot.set(out * x, y, L * station);

    const pb = new PartBuilder();
    // 1. Primary sculpted beveled scoop plate (secondary paint), sturdy at hinge and tapering aft.
    const plate = extrude(pts, thick * 0.54, bevel).rotateY(-Math.PI / 2);
    shapeFlapPlate(plate, h, chord, camber, out);
    pb.add('hull', plate, undefined, SEC);

    // 2. Machined vertical leading-edge hinge spine directly covering the pivot axis (x = 0, z = 0).
    pb.add('hull', new THREE.BoxGeometry(0.058, h * 0.86, 0.092), M4.t(-out * 0.004, 0, -0.022), PRI);

    // 3. Bold contrasting central racing stripe along the outer face (signature GEMINI MK-IV detail).
    if (seg >= 20) {
      const sLen = chord * (p.family === 'shield' ? 0.82 : 0.78);
      const sH = h * stripe;
      pb.add(
        'hull',
        new THREE.BoxGeometry(0.018, sH, sLen),
        M4.trs(out * 0.024, h * sweep * 0.36, -sLen * 0.5 - 0.08, -sweepAng, 0, 0),
        PRI
      );
      // Structural stiffening rib(s) running along the underside & outer shoulder.
      const ribOffsets = ribs === 2 ? [-0.26, 0.26] : [0];
      const rLen = chord * 0.68;
      for (const ro of ribOffsets) {
        const ry = ro * h + h * sweep * 0.30;
        const cambShift = camber * (Math.abs(ro) * 2) ** 2;
        pb.add(
          'hull',
          new THREE.BoxGeometry(0.022, 0.052 + 0.012 * R, rLen),
          M4.trs(-out * (0.018 + cambShift * 0.5), ry, -rLen * 0.5 - 0.12, -sweepAng * (1 - Math.abs(ro)), 0, 0),
          PRI
        );
      }
    }

    // 4. Ultra-detail: twin rounded hinge clevis knuckles, rear cross-brace, and inner actuator lugs.
    if (seg >= 40) {
      for (const end of [-1, 1]) {
        pb.add('hull', cyl(0.048, 0.048, h * 0.11, 8), M4.t(-out * 0.004, end * h * 0.35, -0.015), PRI);
        // Underside piston attachment lug boss.
        const ly = end * h * 0.22 + h * sweep * 0.28;
        pb.add('hull', new THREE.BoxGeometry(0.044, 0.068, 0.11), M4.t(-out * 0.028, ly, -chord * 0.44), SEC);
      }
      // Subtle rear stiffening spar linking the ribs (distinct industrial aircraft feel).
      pb.add(
        'hull',
        new THREE.BoxGeometry(0.020, h * (0.34 + 0.14 * p.taper), 0.062),
        M4.trs(-out * 0.022, h * sweep * 0.62, -chord * 0.72, 0.18, 0, 0),
        PRI
      );
    }

    const built = pb.build().get('hull')!;
    built.userData.ramMount = { inset, h, chord, out } satisfies FlapRamMount;
    flap.geo.dispose();
    flap.geo = built;

    // 5. Static cowl-side hinge clevis & piston-foot mounts on the engine body (dark/chrome contrast).
    if (staticPb && seg >= 40) {
      const px = flap.pivot.x, py = flap.pivot.y, pz = flap.pivot.z;
      for (const end of [-1, 1]) {
        const ky = py + end * h * 0.35;
        staticPb.add('dark', rbox(0.088, 0.082, 0.11, 0.008), M4.t(px - out * 0.055, ky, pz + 0.015));
        staticPb.add('chrome', cyl(0.022, 0.022, 0.125, 6), M4.t(px, ky, pz - 0.015));
      }
      // Cowl-side hydraulic actuator foot anchor bracket.
      staticPb.add('dark', new THREE.BoxGeometry(0.065, h * 0.52, 0.12), M4.t(px - out * inset, py + h * sweep * 0.12, pz - chord * 0.22));
    }
  }
}

interface RamSpec {
  cowl: THREE.Vector3;
  flap: THREE.Vector3;
  hx: number;
  hz: number;
  signedGain: number;
  radius: number;
  kind: 0 | 1 | 2; // 0 = dark barrel, 1 = chrome rod, 2 = copper gland ring
  sides: number;
}

function makeRamTube(r: RamSpec): THREE.BufferGeometry {
  const { cowl, flap, hx, hz, signedGain, radius, kind, sides } = r;
  const dx = flap.x - cowl.x, dz = flap.z - cowl.z;
  const restLen = Math.max(0.08, Math.hypot(dx, dz));
  const ax = dx / restLen, az = dz / restLen;
  // Horizontal axis -> perpendicular `side` = cross((0,1,0), axis) = (az, 0, -ax), `up` = (0, 1, 0).
  const sx = az, sz = -ax;
  const t0 = kind === 0 ? 0.0 : kind === 1 ? 0.14 : 0.54;
  const t1 = kind === 0 ? 0.58 : kind === 1 ? 1.0 : 0.61;
  const rad = kind === 0 ? radius : kind === 1 ? radius * 0.54 : radius * 1.18;

  const verts = (sides + 1) * 2;
  const pos = new Float32Array(verts * 3);
  const nrm = new Float32Array(verts * 3);
  const uv = new Float32Array(verts * 2);
  const liv = new Float32Array(verts * 3);
  const aCowl = new Float32Array(verts * 3);
  const aFlap = new Float32Array(verts * 3);
  const aHinge = new Float32Array(verts * 4);
  const idx: number[] = [];

  for (let row = 0; row < 2; row++) {
    const t = row === 0 ? t0 : t1;
    const along = t * restLen;
    for (let i = 0; i <= sides; i++) {
      const phi = (i / sides) * Math.PI * 2;
      const cs = Math.cos(phi), sn = Math.sin(phi);
      const rx = cs * rad, ry = sn * rad;
      const k = row * (sides + 1) + i;
      const nx = sx * cs, ny = sn, nz = sz * cs;
      pos[k * 3] = cowl.x + ax * along + sx * rx;
      pos[k * 3 + 1] = cowl.y + ry;
      pos[k * 3 + 2] = cowl.z + az * along + sz * rx;
      nrm[k * 3] = nx; nrm[k * 3 + 1] = ny; nrm[k * 3 + 2] = nz;
      uv[k * 2] = rx; uv[k * 2 + 1] = ry;
      liv[k * 3] = restLen; liv[k * 3 + 1] = kind === 1 ? 1 : 0; liv[k * 3 + 2] = kind;
      aCowl[k * 3] = cowl.x; aCowl[k * 3 + 1] = cowl.y; aCowl[k * 3 + 2] = cowl.z;
      aFlap[k * 3] = flap.x; aFlap[k * 3 + 1] = flap.y; aFlap[k * 3 + 2] = flap.z;
      aHinge[k * 4] = hx; aHinge[k * 4 + 1] = hz; aHinge[k * 4 + 2] = signedGain; aHinge[k * 4 + 3] = t;
    }
  }
  for (let i = 0; i < sides; i++) {
    const a = i, b = i + 1, c = sides + 1 + i, d = c + 1;
    idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('aLiv', new THREE.BufferAttribute(liv, 3));
  g.setAttribute('aCowl', new THREE.BufferAttribute(aCowl, 3));
  g.setAttribute('aFlapPt', new THREE.BufferAttribute(aFlap, 3));
  g.setAttribute('aHinge', new THREE.BufferAttribute(aHinge, 4));
  g.setIndex(idx);
  return g;
}

/**
 * Builds one merged telescoping hydraulic piston geometry per engine bank (hero pod).
 * Driven on the GPU by `flapRamMaterial()` via `mesh.userData.flapAngle` with zero extra draw calls per flap.
 * Rest vertex positions preserve accurate bounding boxes and `bomquad` floating-stack morph splitting.
 */
export function buildFlapRams(
  engines: { off: THREE.Vector3; spec: EngineSpec; flaps: { hinge: THREE.Vector3; sign: number; gain?: number; geo: THREE.BufferGeometry }[] }[],
  bankSide: -1 | 1,
  seg: number
): THREE.BufferGeometry | null {
  const ultra = seg >= 40;
  const sides = ultra ? 7 : 5;
  const pieces: THREE.BufferGeometry[] = [];
  for (const eng of engines) {
    const plan = flapPlanFor(eng.spec);
    const radius = THREE.MathUtils.clamp(0.019 + 0.008 * eng.spec.R, 0.02, 0.03);
    for (const f of eng.flaps) {
      // Attach telescoping rams to primary/inner leaves only (double-flap outer leaf has its own kit strut).
      if (f.gain !== undefined && f.gain > 1.05) continue;
      const mount = (f.geo.userData.ramMount as FlapRamMount | undefined) ?? {
        inset: plan.inset ?? THREE.MathUtils.clamp(0.09 + 0.04 * eng.spec.R, 0.08, 0.14),
        h: plan.h, chord: plan.chord, out: -f.sign,
      };
      const out = mount.out;
      // Match inboard damping applied in `podModel.ts` so the piston stays locked onto the flap.
      const inboardScale = out === bankSide ? 1.0 : 0.86;
      const signedGain = f.sign * (f.gain ?? 1) * inboardScale;
      const rows = ultra ? [-0.22, 0.22] : [0];
      for (const frac of rows) {
        const ry = f.hinge.y + frac * mount.h + mount.h * plan.sweep * 0.22;
        const cowl = new THREE.Vector3(f.hinge.x - out * mount.inset, ry, f.hinge.z - mount.chord * 0.22);
        const flap = new THREE.Vector3(f.hinge.x - out * 0.018, ry, f.hinge.z - mount.chord * 0.44);
        pieces.push(makeRamTube({ cowl, flap, hx: f.hinge.x, hz: f.hinge.z, signedGain, radius, kind: 0, sides }));
        pieces.push(makeRamTube({ cowl, flap, hx: f.hinge.x, hz: f.hinge.z, signedGain, radius, kind: 1, sides }));
        if (ultra) {
          pieces.push(makeRamTube({ cowl, flap, hx: f.hinge.x, hz: f.hinge.z, signedGain, radius, kind: 2, sides }));
        }
      }
    }
  }
  if (!pieces.length) return null;
  const merged = mergeGeometries(pieces, false)!;
  pieces.forEach(g => g.dispose());
  merged.computeBoundingSphere();
  merged.boundingSphere!.radius += 1.2;
  return merged;
}
