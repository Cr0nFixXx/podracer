import * as THREE from 'three';
import type { EngineStyle } from './data';
import { PartBuilder, M4, TILE, blade, boltRing, cyl, foil, flameGeo, heatAlong, lathe, prof, radial, rbox, sphere, torus, tube, type MatKey } from './podKit';
import { OWN_ENGINES, OWN_EXTENTS } from './podEngines';
import { fitSpinner } from './rotor';
import { buildEngineMech, driveTrain } from './podMechanics';
import { cablePylon, flameHolder, irisPetals } from './podEngineKit';

/** Parametric podracer engine. Geometry is merged per material and cached per spec. */
export interface EngineSpec { L: number; R: number; style: EngineStyle; bands: number; blades: number; spike: boolean; fins: number; }
/** Cylindrical curvature descriptor of a steering/airbrake flap so tuned/double leaves stay strictly concentric. */
export interface FlapCurve {
  out: number; r: number; cy: number; y0: number; h: number; chord: number;
  sweep: number; thick: number; seg: number; flat: boolean; taper: number;
}
/** `gain`: how far this flap opens compared with a normal one (outer leaf of a double flap, default 1). */
export interface FlapGeo { geo: THREE.BufferGeometry; pivot: THREE.Vector3; sign: number; gain?: number; curve?: FlapCurve; }
/** Hard points of an engine: where Tuning-Teile and Style-Teile attach (podKitParts.ts). Engine space, metres.
 *  `slot` = the part is flat (slab engine): [half width, half height] instead of a radius. */
export interface HardPoints {
  /** nozzle: exit plane z, skin radius at the exit (r0) and 0.3 m ahead of it (r1), radius the open petals reach, z of the petal tips */
  nozzle: { z: number; r0: number; r1: number; open: number; tipZ: number; slot?: [number, number] };
  /** intake: plane of the front rim, outer radius of the rim (r), radius of the throat (ri) */
  mouth: { z: number; r: number; ri: number; slot?: [number, number] };
  /** tip of the nose spike */ spikeZ: number;
  /** barrel of the body between zA (rear) and zB (front) with radius r */
  body: { zA: number; zB: number; r: number; slot?: [number, number] };
  /** free strip on the spine ahead of the cable pylon (a central fin stands there) and its surface height */
  spine: { zA: number; zB: number; y: number };
  /** station on the rear spine (twin fins straddle the cable there) and its surface height */
  tail: { z: number; y: number };
  /** how far a part may reach sideways / downwards from the axis (the physics shapes cover that much) */
  sideMax: number; bottomMax: number;
}
export interface EngineGeo {
  parts: Map<MatKey, THREE.BufferGeometry>;
  /** the turning part: turbine fan, open rotor or armature (its own mesh on the player pod) */
  spinner: THREE.BufferGeometry; fan: THREE.BufferGeometry; fanZ: number;
  /** material of the fan (default 'dark') and how fast it turns compared with a turbine fan (default 1) */
  fanMat?: MatKey; fanSpin?: number;
  /** the fan is a big open rotor: a Gegner pod shows it as its own turning mesh too instead of merging it into the static parts */
  openRotor?: boolean;
  /** the same fan with a blade torn off (Bruchteil of a pod whose layout names this engine in `fanLoss`) */
  fanLost?: THREE.BufferGeometry;
  flaps: FlapGeo[];
  /** animated nozzle petals (attribute aPet), see petalMaterial() */
  petals: THREE.BufferGeometry;
  /** single merged GPU-animated moving-parts mesh (rear turbine, pistons, gills, flap rams, boost shroud, trim vanes) */
  mech?: THREE.BufferGeometry;
  flameOuter: THREE.BufferGeometry; flameCore: THREE.BufferGeometry; flameZ: number;
  exhaustZ: number; pylon: THREE.Vector3; frontZ: number; top: number; R: number; L: number;
  /** where the energy binder couples, relative to the engine axis: x = sideways towards the partner engine, y up, z along the engine */
  binder: THREE.Vector3;
  /** parts that can break off (Bruchteile): own geometry sets, never merged into `parts` (the assembly adds them and remembers
   *  where they are). An id ending in '-' / '+' sits on the engine's left / right flank and breaks only on the pod's outer flank. */
  breakParts: BreakPart[];
  /** where Tuning-Teile and Style-Teile attach */
  hard: HardPoints;
}
export interface BreakPart { id: string; parts: Map<MatKey, THREE.BufferGeometry>; center: THREE.Vector3 }

/** Size of an engine as physics and cable routing see it – pure numbers, the single source for collision, ground clamp and wake.
 *  The pod audit (tools/ci/pods.ts) compares them with the real geometry. */
export interface EngineExtent {
  /** radius of the collision circles */ coll: number;
  /** lowest point below the engine axis (ground clamp) */ bottom: number;
  /** outermost point sideways from the axis (ground clamp, dust wake) */ side: number;
  /** highest solid point above the axis besides the cable pylon (cable routing) */ top: number;
  /** half length */ halfL: number;
}
export function engineExtent(spec: EngineSpec): EngineExtent {
  const { R, L, style } = spec;
  const own = OWN_EXTENTS[style]; if (own) return own(spec); // Session 20 styles (podEngines.ts)
  return {
    coll: R * 1.05 + (style === 'blade' ? 0.45 : 0) + (style === 'ring' ? 0.3 : 0),
    bottom: R * (style === 'ring' ? 1.36 : 1.12) + 0.1,
    side: R * (style === 'blade' ? 2.1 : 1.1),
    top: R,
    halfL: L * 0.5,
  };
}

const cache = new Map<string, EngineGeo>();

// Hinge station as a fraction of the barrel length, vertical offset in metres,
// height, chord and sweep. Engines sharing a family use distinct hard points.
type BladePlan = [number, number, number, number, number];
const controlPlans: Partial<Record<EngineStyle, BladePlan>> = {
  turbine: [0.19, 0.21, 1.28, 2.58, 0.2], split: [0.096, -0.12, 1.54, 2.29, -0.09],
  quad: [0.28, 0.091, 0.81, 1.74, 0.13], ring: [0.21, 0.12, 0.87, 2.16, 0.24],
  blade: [0.02, 0.32, 0.97, 1.86, 0.22], long: [-0.016, 0.095, 1.26, 2.66, -0.08],
  rotor: [-0.124, 0.07, 1.27, 1.51, 0.16], hoop: [0.074, 0.32, 1.18, 1.67, 0.28],
  slab: [-0.259, 0.77, 0.95, 1.65, 0.05], cage: [0.408, 0.09, 1.17, 1.92, -0.15],
  sunburst: [0.315, -0.222, 1.28, 1.87, -0.08], talon: [-0.078, 0.054, 1.04, 2.24, 0.14],
  compressor: [-0.04, -0.152, 1.17, 1.98, -0.18], scythe: [-0.132, -0.21, 0.86, 2.12, -0.23],
  stack: [-0.045, 0.23, 1.33, 2.38, 0.09], cryofan: [0.11, 0.044, 1.21, 1.96, 0.24],
  triad: [-0.113, 0.123, 1.06, 2.5, 0.22], gyre: [-0.17, -0.107, 1.09, 1.87, -0.21],
  warden: [-0.085, 0.165, 1.19, 2.08, 0.17],
  helix: [-0.245, 0.14, 0.98, 1.88, 0.26],
  mandible: [-0.215, 0.26, 1.12, 1.72, -0.14],
};

/** Radial taper (metres) of a curved flap at hinge-local axial offset `z <= 0`. Shared by concentric double leaves. */
export function flapTaperAt(c: FlapCurve, z: number) {
  if (!c.taper) return 0;
  const k = Math.max(0, Math.min(1, -z / Math.max(0.2, c.chord)));
  return -c.taper * k * k;
}

/** Builds a smooth, cylinder-hugging, airfoil-tapered steering/airbrake flap in hinge space (for `out = ±1`).
 *  Every vertex stays strictly inside radial offset `[-0.5*thick*tScale, +0.5*thick*tScale]` around `r + rShift + flapTaperAt(z)`
 *  so concentric double-brake leaves maintain an exact 12 mm gap across the entire curved arc. */
export function buildCurvedFlap(c: FlapCurve, sy = 1, sz = 1, rShift = 0, tScale = 1): THREE.BufferGeometry {
  const rEff = c.r + rShift, th = c.thick * tScale, halfT = th * 0.5;
  const hEff = c.h * sy * (c.flat ? 1 : 1.07), chord = c.chord * sz;
  const a0 = Math.asin(THREE.MathUtils.clamp((c.y0 - c.cy) / c.r, -0.5, 0.5));
  const maxA = c.flat ? 0.35 : 0.96;
  const hi = c.seg >= 24, ultra = c.seg >= 40;
  const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
  const piece = (u: number, pts: [number, number][]) => {
    for (let i = 1; i < pts.length; i++) {
      if (u <= pts[i][0]) return lerp(pts[i - 1][1], pts[i][1], (u - pts[i - 1][0]) / Math.max(1e-5, pts[i][0] - pts[i - 1][0]));
    }
    return pts[pts.length - 1][1];
  };
  const sw = c.sweep;
  const hiPts: [number, number][] = [[0, 0.39], [0.12, 0.48], [0.28, 0.50], [0.62, 0.46 + sw * 0.55], [0.88, 0.41 + sw], [1, 0.25 + sw]];
  const loPts: [number, number][] = [[0, -0.40], [0.10, -0.49], [0.32, -0.49 + sw * 0.12], [0.64, -0.43 + sw * 0.48], [0.90, -0.30 + sw * 0.88], [1, -0.18 + sw]];
  const angAt = (u: number, v: number) => {
    const s = lerp(piece(u, loPts), piece(u, hiPts), v) * hEff;
    return THREE.MathUtils.clamp(a0 + s / rEff, -maxA, maxA);
  };
  // Subtle sculpted concave trailing-edge notch (corners stay at -chord)
  const zAt = (u: number, v: number) => {
    const notch = u > 0.72 ? ((u - 0.72) / 0.28) * 0.045 * (1 - 4 * (v - 0.5) * (v - 0.5)) : 0;
    return -(u - notch) * chord;
  };
  // Build for out = +1, then mirror cleanly via M4.mirrorX() when out < 0 (PartBuilder flips winding)
  const pt = (u: number, v: number, dr: number): [number, number, number, number, number] => {
    const a = angAt(u, v), z = zAt(u, v), rr = rEff + flapTaperAt(c, z) + dr;
    return [rr * Math.cos(a) - rEff, c.cy - c.y0 + rr * Math.sin(a), z, -z / TILE, (a * rEff) / TILE];
  };
  /** Closed curved shell patch with smooth outer/inner normals and crisp hard-edged perimeter rims. */
  const patch = (us: number[], vs: number[], drIn: (u: number, v: number) => number, drOut: (u: number, v: number) => number) => {
    const nu = us.length, nv = vs.length, pos: number[] = [], uvs: number[] = [], idx: number[] = [];
    const pushV = (p: [number, number, number, number, number], uu = p[3], vv = p[4]) => {
      const k = pos.length / 3; pos.push(p[0], p[1], p[2]); uvs.push(uu, vv); return k;
    };
    const quad = (a: number, b: number, cc: number, d: number) => { idx.push(a, b, cc, a, cc, d); };
    const oBase = 0;
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) pushV(pt(us[i], vs[j], drOut(us[i], vs[j])));
    const iBase = pos.length / 3;
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) pushV(pt(us[i], vs[j], drIn(us[i], vs[j])));
    for (let i = 0; i < nu - 1; i++) for (let j = 0; j < nv - 1; j++) {
      const a = i * nv + j, b = (i + 1) * nv + j, cc = b + 1, d = a + 1;
      quad(oBase + a, oBase + b, oBase + cc, oBase + d);
      quad(iBase + a, iBase + d, iBase + cc, iBase + b);
    }
    const rim = (seq: [number, number][], flip: boolean) => {
      for (let k = 0; k < seq.length - 1; k++) {
        const [u0, v0] = seq[k], [u1, v1] = seq[k + 1];
        const pI0 = pushV(pt(u0, v0, drIn(u0, v0))), pO0 = pushV(pt(u0, v0, drOut(u0, v0)));
        const pO1 = pushV(pt(u1, v1, drOut(u1, v1))), pI1 = pushV(pt(u1, v1, drIn(u1, v1)));
        if (flip) quad(pO0, pI0, pI1, pO1); else quad(pI0, pO0, pO1, pI1);
      }
    };
    rim(vs.map(v => [us[0], v]), false);              // leading edge (+Z)
    rim(vs.map(v => [us[nu - 1], v]), true);          // trailing edge (-Z)
    rim(us.map(u => [u, vs[nv - 1]]), false);         // upper edge (+Y)
    rim(us.map(u => [u, vs[0]]), true);               // lower edge (-Y)
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  };
  const range = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n));
  // Airfoil half-thickness: plump rounded leading section, crisp tapered trailing edge with subtle Gurney lip
  const skinH = (u: number) => halfT * (u < 0.14 ? lerp(0.56, 0.78, u / 0.14) : lerp(0.78, 0.28, (u - 0.14) / 0.86));
  const gurney = (u: number) => (u > 0.9 ? ((u - 0.9) / 0.1) * halfT * 0.18 : 0);

  const pb = new PartBuilder();
  const mirror = c.out < 0 ? M4.mirrorX() : undefined;
  const lite = c.seg < 20;
  const us = ultra ? [0, 0.10, 0.26, 0.46, 0.66, 0.88, 1] : hi ? [0, 0.11, 0.30, 0.64, 0.89, 1] : lite ? [0, 0.28, 1] : [0, 0.14, 0.55, 0.88, 1];
  const nv = ultra ? 8 : hi ? 6 : lite ? 3 : 5;
  // 1. Main curved airfoil shell (secondary paint)
  pb.add('hull', patch(us, range(0, 1, nv), u => (lite && u === 0 ? -halfT : -skinH(u)), u => (lite && u === 0 ? halfT : skinH(u) + gurney(u))), mirror, [0, 0, 3]);
  // 2. Curved leading-edge armor cuff (primary paint; Ultra knuckles stand slightly proud to reach exact ±halfT without z-fighting)
  if (!lite) {
    const cuffT = ultra ? halfT * 0.90 : halfT;
    pb.add('hull', patch([0, 0.11], range(0.03, 0.97, Math.max(3, nv - 1)), () => -cuffT, () => cuffT), mirror, [0, 0, 0]);
  }
  if (c.seg >= 20) {
    // 3. Twin slim curved longitudinal stiffening strakes (body-matched secondary paint so the outer skin stays sleek, not plaid)
    const strakeU = hi ? [0.10, 0.48, 0.88] : [0.10, 0.86];
    for (const vc of [0.26, 0.74]) {
      pb.add('hull', patch(strakeU, [vc - 0.032, vc + 0.032], u => -Math.min(halfT, skinH(u) + halfT * 0.22), u => Math.min(halfT, skinH(u) + halfT * 0.20)), mirror, [0, 0, 3]);
    }
  }
  if (hi) {
    // 4. Internal transverse structural speedbrake ribs on the INNER face only (revealed when the flap swings open!)
    const ribUs = ultra ? [0.34, 0.56, 0.78] : [0.42, 0.74];
    for (const ru of ribUs) {
      pb.add('hull', patch([ru, ru + 0.036], range(0.09, 0.91, ultra ? 5 : 3), u => -Math.min(halfT, skinH(u) + halfT * 0.28), u => -skinH(u) * 0.22), mirror, [0, 0, 0]);
    }
  }
  if (ultra) {
    // 5. Sleek top/bottom boundary-layer edge fences + 3 machined leading-edge hinge knuckles (kept inside ±halfT)
    for (const [va, vb] of [[0.0, 0.055], [0.945, 1.0]] as const) {
      pb.add('hull', patch([0.10, 0.55, 0.92], [va, vb], u => -Math.min(halfT, skinH(u) + halfT * 0.20), u => Math.min(halfT, skinH(u) + halfT * 0.20)), mirror, [0, 0, 0]);
    }
    for (const vk of [0.16, 0.5, 0.84]) {
      pb.add('hull', patch([0.0, 0.065], [vk - 0.055, vk + 0.055], () => -halfT, () => halfT), mirror, [0, 0, 3]);
    }
  }
  return pb.build().get('hull')!;
}

function refitLeaves(eg: EngineGeo, spec: EngineSpec, seg: number) {
  const { R, L, style } = spec;
  const plan: BladePlan = style === 'needle'
    ? (L > 8 ? [0.21, 0.194, 0.96, 2.4, 0.31] : [-0.029, 0.066, 0.79, 2.32, 0.14])
    : style === 'heavy'
      ? (L > 6 ? [0.138, -0.21, 1.43, 2.28, -0.12] : [0.205, 0.24, 1.34, 1.63, 0.08])
      : controlPlans[style] ?? [0.12, 0, R, 0.3*L, 0.12];
  const [station, y, h, chord, sweep] = plan;
  const flat = style === 'slab';
  const z0 = L * station;
  const aftEnd = z0 - chord;
  const taper = !flat && aftEnd < -0.22 * L && eg.hard.nozzle.r0 < eg.hard.body.r * 0.92
    ? Math.min(0.055, (eg.hard.body.r - eg.hard.nozzle.r0) * 0.18) : 0;
  for (const flap of eg.flaps) {
    const out = -flap.sign;
    const x = Math.max(Math.abs(flap.pivot.x), flat ? 0 : Math.min(eg.hard.sideMax, R * 1.07));
    const r = flat ? 3.2 : Math.max(x, h * 0.84);
    // Center of curvature sits on the engine axis (y = 0) when possible; gently clamped so the equator a = 0 stays inside the leaf
    const maxOff = Math.min(r * 0.28, h * 0.25);
    const cy = flat ? y : y - THREE.MathUtils.clamp(y, -maxOff, maxOff);
    const thick = 0.058 + 0.018 * R;
    const curve: FlapCurve = { out, r, cy, y0: y, h, chord, sweep, thick, seg, flat, taper };
    flap.pivot.set(out * x, y, z0);
    flap.curve = curve;
    flap.geo.dispose();
    flap.geo = buildCurvedFlap(curve);
  }
}

/** Refit the service ports on every design. The mounts use the same hard points as add-ons, including the flat intakes.
 *  All of this merges at cache creation. A distant rival still draws the original cheap geometry. */
function refit(eg: EngineGeo, spec: EngineSpec, seg: number) {
  fitSpinner(eg, spec);
  refitLeaves(eg, spec, seg);
  if (seg < 20) return eg;
  const { body, nozzle, mouth } = eg.hard, pb = new PartBuilder();
  driveTrain(pb, eg, seg);
  // Machined static hinge-mount clevis brackets bridging the engine barrel to each curved flap's leading edge
  if (seg >= 24) for (const f of eg.flaps) {
    const c = f.curve; if (!c) continue;
    const out = c.out, a0 = Math.asin(THREE.MathUtils.clamp((c.y0 - c.cy) / c.r, -0.5, 0.5));
    const reach = c.flat ? 0.14 : Math.max(0.14, Math.min(0.32, Math.abs(f.pivot.x) - body.r * 0.86));
    for (const fv of seg >= 40 ? [-0.28, 0, 0.28] : [-0.24, 0.24]) {
      const a = THREE.MathUtils.clamp(a0 + (fv * c.h) / c.r, -0.85, 0.85);
      const hx = f.pivot.x + out * c.r * (Math.cos(a) - 1), hy = c.cy + c.r * Math.sin(a);
      const bm = M4.trs(hx - out * Math.cos(a) * reach * 0.5, hy - Math.sin(a) * reach * 0.5, f.pivot.z - 0.04, 0, 0, out * a);
      pb.add('dark', new THREE.BoxGeometry(reach, 0.068, 0.11), bm);
      pb.add('chrome', cyl(0.022, 0.022, 0.105, 6), M4.t(hx - out * 0.008, hy, f.pivot.z - 0.025));
    }
  }
  const ultra = seg >= 40, z = body.zA * 0.548 + body.zB * 0.452;
  const s = Math.max(0.46, Math.min(1.04, body.r)), width = 0.42 * s;
  const len = Math.max(0.47, Math.min(1.18, (body.zB - body.zA) * 0.53));
  const V = (x: number, y: number, zz: number) => new THREE.Vector3(x, y, zz);
  const HALF = Math.PI / 2;
  // Large sculpted detachable curved body/cowling panels over exposed dark mechanical substructure (ribs + copper conduits).
  // Kept strictly on the solid `hard.body` barrel so open combustors/helixes stay uncovered and `sideMax`/`bottomMax` hold.
  {
    const bSpan = Math.max(0.6, body.zB - body.zA), isOwn = !!OWN_ENGINES[spec.style];
    const addCowl = (tag: 'cowl50' | 'cowl20', dir: -1 | 1, phiC: number, arc: number, z0: number, z1: number, mode: 0 | 3) => {
      const pLen = z1 - z0; if (pLen < 0.45) return;
      const zM = (z0 + z1) * 0.5, id = tag + (dir < 0 ? '-' : '+');
      if (body.slot) {
        const [W, H] = body.slot, pw = W * (tag === 'cowl50' ? 0.44 : 0.36), px = dir * W * (tag === 'cowl50' ? 0.56 : 0.34);
        // Permanent exposed bulkhead frame + copper pipes underneath
        pb.add('dark', new THREE.BoxGeometry(pw * 0.9, 0.018, pLen * 0.9), M4.t(px, H + 0.004, zM));
        for (const fz of [-0.32, 0, 0.32]) pb.add('steel', new THREE.BoxGeometry(pw * 0.86, 0.026, 0.045), M4.t(px, H + 0.012, zM + fz * pLen));
        pb.add('copper', cyl(0.016, 0.016, pLen * 0.82, 5).rotateX(HALF), M4.t(px - dir * pw * 0.16, H + 0.016, zM));
        pb.brk(id, () => {
          pb.add('hull', rbox(pw, 0.036, pLen, 0.008), M4.t(px, H + 0.026, zM), [0, 0, mode]);
          pb.add('steel', new THREE.BoxGeometry(pw * 0.96, 0.014, 0.07), M4.t(px, H + 0.042, z0 + 0.08));
        });
        return;
      }
      const rCap = Math.min(eg.hard.sideMax - 0.04, eg.hard.bottomMax - 0.04);
      const rIn = Math.min(body.r + 0.012 * s, rCap - 0.042 * s);
      if (rIn < body.r * 0.9) return;
      const rOut = rIn + 0.038 * s, cPhi = dir * phiC, aSeg = ultra ? 7 : seg >= 24 ? 5 : 4;
      const bev = Math.min(0.09, pLen * 0.09);
      // Permanent exposed dark substructure (recessed liner, curved steel bulkhead ribs, twin copper fuel lines)
      const liner = prof([[rIn + 0.004, z0 + bev * 0.6], [rIn + 0.004, z1 - bev * 0.6]]);
      pb.add('dark', lathe(liner, Math.max(3, aSeg - 1), 0, cPhi - arc * 0.44, arc * 0.88));
      for (const fz of seg >= 24 ? [-0.34, 0, 0.34] : [-0.25, 0.25]) {
        const rz = zM + fz * pLen, rib = prof([[rIn + 0.002, rz - 0.03], [rIn + 0.022 * s, rz - 0.022, 1], [rIn + 0.022 * s, rz + 0.022, 1], [rIn + 0.002, rz + 0.03]]);
        pb.add('steel', lathe(rib, Math.max(3, aSeg - 1), 0, cPhi - arc * 0.42, arc * 0.84));
      }
      for (const da of seg >= 24 ? [-arc * 0.2, arc * 0.18] : [0]) {
        const pa = cPhi + da, pr = rIn + 0.014 * s;
        pb.add('copper', cyl(0.016 * s, 0.016 * s, pLen * 0.82, 5).rotateX(HALF), M4.t(Math.sin(pa) * pr, Math.cos(pa) * pr, zM));
      }
      // Large beveled curved painted cowling shell (shears off as a whole tumbling piece in Wreckage!)
      const shellP = prof([
        [rIn + 0.016 * s, z0, 1], [rOut, z0 + bev, 1], [rOut, z1 - bev, 1],
        [rIn + 0.016 * s, z1, 1], [rIn + 0.016 * s, z0, 1],
      ]);
      pb.brk(id, () => {
        pb.add('hull', lathe(shellP, aSeg, mode, cPhi - arc * 0.5, arc));
        // Contrasting chamfered edge-trim rail so the panel reads as sculpted layered armor before & after tearing off
        if (seg >= 24) {
          const trimP = prof([[rOut - 0.004, z0 + bev * 1.1], [rOut + 0.012 * s, z0 + bev * 1.4, 1], [rOut + 0.012 * s, z1 - bev * 1.4, 1], [rOut - 0.004, z1 - bev * 1.1]]);
          pb.add('hull', lathe(trimP, Math.max(3, aSeg - 2), mode === 0 ? 3 : 0, cPhi - arc * 0.14, arc * 0.28));
          const lr = rOut + 0.004;
          for (const fz of [z0 + bev * 1.3, z1 - bev * 1.3]) {
            pb.add('steel', new THREE.BoxGeometry(0.07 * s, 0.022 * s, 0.09 * s), M4.trs(Math.sin(cPhi) * lr, Math.cos(cPhi) * lr, fz, 0, 0, -cPhi));
          }
        }
      });
    };
    const zA = Math.max(nozzle.z + 0.18, body.zA + 0.04);
    const len50 = Math.min(2.35, Math.max(1.02, bSpan * 0.88));
    const len20 = Math.min(2.05, Math.max(0.96, bSpan * 0.68));
    for (const dir of [-1, 1] as const) {
      // Classic engines already convert their full 0.30..0.70·L side armor plates into cowl50±; custom engines get a big lower-flank carapace
      if (isOwn) addCowl('cowl50', dir, 1.92, 0.82, zA, Math.min(body.zB, zA + len50), 0);
      // Every engine gets a large chase-visible upper-flank rear-quarter cowling shell at 20 % HP
      addCowl('cowl20', dir, 1.12, 0.72, zA, Math.min(body.zB, zA + len20), isOwn ? 3 : 0);
    }
  }
  if (seg >= 24) for (const dir of [-1, 1]) {
    const a = dir * 0.756;
    const anchor = body.slot ? M4.t(dir * body.slot[0] * 0.65, body.slot[1], z) : M4.trs(body.r * Math.sin(a), body.r * Math.cos(a), z, 0, 0, -a);
    const loc = (x: number, y: number, dz: number) => anchor.clone().multiply(M4.t(x, y, dz));
    pb.brk(dir < 0 ? 'vent-' : 'vent+', () => {
      pb.add('hull', rbox(width * 1.42, 0.065 * s, len * 1.28, 0.014), loc(0, 0.032 * s, 0), [0, 0, 0]);
      pb.add('dark', rbox(width, 0.15 * s, len, 0.032), loc(0, 0.04 * s, 0));
      pb.add('steel', rbox(width * 1.021, 0.041, len * 0.182), loc(0, 0.106 * s, -0.4 * len));
      for (let i = 0; i < 6; i++) {
        const dz = (i * 0.11 - 0.19) * len;
        pb.add('steel', rbox(width * 0.8, 0.041, len * 0.041).rotateX(0.45), loc(0, 0.118 * s, dz));
      }
      pb.add('glow', rbox(width * 0.56, 0.022, 0.038), loc(0, 0.121 * s, 0.437 * len));
    });
    const p = eg.pylon;
    const end = new THREE.Vector3(0.065 * dir, p.y - 0.16, p.z);
    const base = new THREE.Vector3(-0.24 * dir * s, 0.067 * s, -0.291 * len).applyMatrix4(anchor);
    const mid = base.clone().lerp(end, 0.52); mid.y = Math.max(end.y - 0.038, mid.y + s * 0.135);
    pb.add('copper', tube([base, mid, end], s * 0.033, ultra ? 18 : 8, ultra ? 7 : 5));
    pb.add('chrome', cyl(0.039 * s, 0.058 * s, 0.125 * s, 7), loc(-0.231 * dir * s, 0.067 * s, -0.291 * len));
    if (ultra) {
      pb.add('dark', tube([base.clone().add(new THREE.Vector3(0, 0, 0.111)), mid.clone().add(new THREE.Vector3(0, 0, 0.132)), end.clone().add(new THREE.Vector3(0, 0, 0.112))], s * 0.048, 16, 6));
      for (const x of [-0.36, 0.36]) pb.add('chrome', cyl(0.021, 0.024, 0.028, 6), loc(width * x, 0.108 * s + 0.022, -0.4 * len));
      if (dir === 1) for (let j = 0; j < 3; j++) pb.add('copper', torus(0.083 - 0.008 * j, 0.014, 5, 14), M4.trs(0, p.y - 0.263 + j * 0.047, p.z, Math.PI / 2));
    }
  }
  if (ultra && !mouth.slot) {
    const ri = mouth.ri;
    pb.add('glow', torus(ri * 0.982, ri * 0.013, 5, seg), M4.t(0, 0, mouth.z - 0.019));
    pb.add('dark', radial(() => rbox(ri * 0.063, ri * 0.087, 0.117).translate(0, ri * 1.014, mouth.z - 0.037), 12));
    pb.add('chrome', boltRing(ri * 1.011, 12, 0.017, mouth.z + 0.021));
    pb.add('chrome', radial(() => cyl(0.024, 0.024, 0.349, 6).rotateX(1.73).translate(0, nozzle.r0, nozzle.z + 0.153), 14));
    pb.add('copper', torus(nozzle.r0, 0.027, 5, seg), M4.t(0, 0, nozzle.z + 0.028));
  }
  // ---- ultra outfit: service machinery that belongs to every engine family ----
  // It sits on the same hard points as the wings and nozzles, so narrow, flat, ringed and truss engines all get a version.
  if (ultra) {
    const flat = body.slot, topY = flat ? flat[1] : body.r;
    const zr = body.zA + (body.zB - body.zA) * (0.17 + (spec.style.length % 4) * 0.014);
    const zm = body.zA + (body.zB - body.zA) * 0.48;
    const zf = body.zA + (body.zB - body.zA) * 0.78;
    const at = (a: number, r: number, zz: number) => M4.trs(Math.sin(a) * r, Math.cos(a) * r, zz, 0, 0, -a);
    const local = (m: THREE.Matrix4, x: number, y: number, zz: number) => m.clone().multiply(M4.t(x, y, zz));
    // auxiliary gearbox with a bolted lid, oil filler and braided feed
    if (flat) {
      for (const sd of [-1, 1]) {
        const x = sd * flat[0] * 0.73;
        pb.add('dark', rbox(0.23 * s, 0.095 * s, 0.55 * s, 0.025), M4.t(x, topY + 0.045 * s, zr));
        pb.add('steel', rbox(0.19 * s, 0.027 * s, 0.39 * s, 0.012), M4.t(x, topY + 0.098 * s, zr));
        for (let k = 0; k < 4; k++) pb.add('chrome', cyl(0.012, 0.014, 0.021, 6), M4.t(x + (k % 2 ? 0.074 : -0.074) * s, topY + 0.117 * s, zr + (k > 1 ? 0.15 : -0.15) * s));
        pb.add('rubber', cyl(0.044 * s, 0.044 * s, 0.075 * s, 10), M4.t(x - 0.05 * s, topY + 0.117 * s, zr + 0.06 * s));
        pb.add('copper', tube([V(x - 0.05 * s, topY + 0.119 * s, zr + 0.06 * s), V(x - 0.065 * s, topY + 0.08 * s, zr - 0.25 * s), V(x - 0.042 * s, topY + 0.02 * s, zf)], 0.018 * s, 12, 5));
      }
    } else {
      pb.add('dark', rbox(0.3 * s, 0.12 * s, 0.5 * s, 0.03), M4.t(0, topY * 0.94, zr));
      pb.add('steel', rbox(0.245 * s, 0.033 * s, 0.37 * s, 0.012), M4.t(0, topY * 0.94 + 0.061 * s, zr));
      pb.add('rubber', cyl(0.057 * s, 0.057 * s, 0.088 * s, 10), M4.t(0.085 * s, topY * 0.94 + 0.08 * s, zr - 0.06 * s));
      pb.add('copper', tube([V(0.085 * s, topY * 0.94 + 0.08 * s, zr - 0.06 * s), V(0.22 * s, topY * 0.81, zr - 0.27 * s), V(0.28 * s, topY * 0.49, zf - 0.06 * s)], 0.016 * s, 12, 5));
      for (let k = 0; k < 4; k++) pb.add('chrome', cyl(0.012, 0.014, 0.021, 6), M4.t((k % 2 ? 0.075 : -0.075) * s, topY * 0.94 + 0.08 * s, zr + (k > 1 ? 0.14 : -0.14) * s));
      pb.add('glow', rbox(0.13 * s, 0.02 * s, 0.022), M4.t(0, topY * 0.94 + 0.069 * s, zr + 0.225 * s));
    }
    // hinged cooling cassettes on both flanks: base, shutter, hinge pins and a safety latch
    for (const sd of [-1, 1]) {
      const a = flat ? sd * 0.764 : sd * 1.02;
      const anchor = flat ? M4.t(sd * body.slot![0] * 0.86, 0.03, zm) : at(a, body.r * 0.985, zm);
      pb.add('dark', flat ? rbox(0.055 * s, 0.22 * s, 0.57 * s, 0.025) : rbox(0.27 * s, 0.096 * s, 0.58 * s, 0.022), anchor);
      const face = local(anchor, 0, flat ? 0 : 0.052 * s, 0);
      pb.add('steel', flat ? rbox(0.024 * s, 0.185 * s, 0.48 * s, 0.009) : rbox(0.23 * s, 0.026 * s, 0.49 * s, 0.009), local(face, 0, flat ? 0.035 : 0.014, 0));
      for (let k = 0; k < 6; k++) pb.add(k % 2 ? 'steel' : 'dark', rbox(flat ? 0.034 * s : 0.2 * s, 0.018 * s, 0.042 * s, 0.005), local(face, 0, flat ? 0.05 : 0.032, (k - 2.5) * 0.075 * s));
      for (const e of [-1, 1]) pb.add('chrome', cyl(0.018 * s, 0.018 * s, 0.15 * s, 7).rotateX(HALF), local(anchor, flat ? 0.055 * s : 0.14 * s, flat ? 0.13 * s : 0.03 * s, e * 0.27 * s).multiply(M4.trs(0, 0, e * 0.04)));
      pb.add('glow', rbox(0.07 * s, 0.016 * s, 0.019 * s), local(anchor, flat ? 0.032 * s : 0.02 * s, flat ? 0.13 * s : 0.096 * s, 0));
      pb.add('hazard', rbox(flat ? 0.06 * s : 0.17 * s, 0.006, 0.055 * s), local(face, 0, flat ? 0.08 : 0.037 * s, 0.205 * s));
    }
    // underbody radiator stack: protected frame, six heat-exchange blades and a drain bolt
    const under = at(Math.PI, body.r * 0.87, zm);
    pb.add('dark', rbox(0.34 * s, 0.07 * s, 0.48 * s, 0.02), under);
    for (let k = 0; k < 6; k++) pb.add(k % 2 ? 'steel' : 'dark', rbox(0.28 * s, 0.019 * s, 0.36 * s, 0.004), local(under, 0, -0.049 * s, (k - 2.5) * 0.045 * s));
    pb.add('chrome', cyl(0.021, 0.026, 0.045, 7), local(under, 0.15 * s, -0.035 * s, 0.17 * s));
    // two reinforcement collars, each bolted and paired with a replaceable wear strip
    for (const [zc, rr] of [[zr + 0.05 * s, Math.min(body.r, topY) * 1.01], [zf - 0.02 * s, Math.min(body.r, topY) * 0.99]]) {
      pb.add('dark', flat ? rbox(0.73 * s, 0.05 * s, 0.075 * s, 0.012) : torus(rr, 0.018 * s, 4, seg), flat ? M4.t(0, topY * 0.6, zc) : M4.t(0, 0, zc));
      if (!flat) pb.add('steel', boltRing(rr * 1.006, 18, 0.012 * s, zc + 0.052 * s));
      pb.add('steel', flat ? rbox(0.7 * s, 0.009, 0.028 * s) : torus(rr * 1.012, 0.008 * s, 4, seg), flat ? M4.t(0, topY * 0.6 - 0.029 * s, zc) : M4.t(0, 0, zc + 0.021 * s));
    }
    // remote hydraulic pack and sleeved pressure lines
    const hangerA = flat ? M4.t(body.slot![0] * 0.58, topY * 0.45, zf) : at(0.42, body.r * 0.92, zf);
    pb.add('dark', rbox(0.16 * s, 0.11 * s, 0.3 * s, 0.025), hangerA);
    pb.add('copper', cyl(0.054 * s, 0.054 * s, 0.17 * s, 10).rotateX(HALF), local(hangerA, 0, 0.076 * s, 0));
    pb.add('steel', cyl(0.02 * s, 0.02 * s, 0.25 * s, 7).rotateX(HALF), local(hangerA, 0.073 * s, 0.077 * s, 0.045 * s));
    pb.add('chrome', tube([V(0, 0, 0), V(0.105 * s, 0.035 * s, -0.09 * s), V(0.14 * s, -0.02 * s, -0.19 * s)].map(v => v.applyMatrix4(hangerA)), 0.012 * s, 10, 5));
    pb.add('glow', sphere(0.022 * s, 6, 4), local(hangerA, 0.02 * s, 0.105 * s, 0.12 * s));
    // small guarded sensor mast on the crown, away from the control-cable eye
    if (!flat) {
      const mast = at(0.47, Math.min(body.r * 0.95, topY * 0.94), zr - 0.22 * s);
      pb.add('dark', rbox(0.16 * s, 0.07 * s, 0.19 * s), mast);
      pb.add('chrome', cyl(0.009, 0.012, 0.22 * s, 6), local(mast, 0, 0.12 * s, 0));
      pb.add('dark', sphere(0.033 * s, 8, 5), local(mast, 0, 0.245 * s, 0));
      pb.add('glow', sphere(0.018 * s, 6, 4), local(mast, 0, 0.268 * s, 0));
    }
  }
  for (const [mat, g] of eg.parts) pb.add(mat, g);
  eg.breakParts.push(...pb.buildBreaks());
  eg.parts = pb.build();
  eg.mech = buildEngineMech(eg, spec, seg);
  return eg;
}

/** Plain and secondary-paint hull parts of an engine take their heat place from where they sit along it (`heatAlong`; flaps are hinge-local). */
function placeHeat(eg: EngineGeo, L: number) {
  const hull = eg.parts.get('hull'); if (hull) heatAlong(hull, -L / 2, L);
  for (const bp of eg.breakParts) { const g = bp.parts.get('hull'); if (g) heatAlong(g, -L / 2, L); }
  for (const f of eg.flaps) heatAlong(f.geo, -L / 2, L, f.pivot.z);
  return eg;
}

export function engineGeo(spec: EngineSpec, seg: number): EngineGeo {
  const key = `${spec.L}|${spec.R}|${spec.style}|${spec.bands}|${spec.blades}|${spec.spike}|${spec.fins}|${seg}`;
  const hit = cache.get(key); if (hit) return hit;
  const { L, R, style } = spec;
  const own = OWN_ENGINES[style]; // Session 20 styles have builders of their own (podEngines.ts)
  if (own) { const made = placeHeat(refit(own(spec, seg), spec, seg), L); cache.set(key, made); return made; }
  const pb = new PartBuilder();
  const Z = (t: number) => -L / 2 + t * L;
  const segS = Math.max(10, Math.round(seg * 0.5));
  const bodyR = (t: number) => {
    switch (style) {
      case 'needle': return t < 0.3 ? 0.66 + 0.34 * Math.sin((t / 0.3) * Math.PI / 2) : 1 - 0.26 * Math.pow((t - 0.3) / 0.7, 1.5);
      case 'heavy': return 0.86 + 0.14 * Math.sin(Math.PI * t);
      case 'long': return t < 0.45 ? 0.82 + 0.18 * (t / 0.45) : 1.0;
      case 'ring': return 0.92;
      case 'blade': return 0.95;
      default: return 1.0;
    }
  };
  const split = style === 'split';
  const bodyEnd = split ? 0.8 : 1.0;

  // ---------------- outer cowling (painted, livery mode 1) ----------------
  const pts: [number, number, (0 | 1)?][] = [];
  const P = (t: number, r: number, hard = false) => pts.push([r * R, Z(t), hard ? 1 : 0]);
  P(0, 0.74, true); P(0.025, 0.8); P(0.08, bodyR(0.08) * 0.94); P(0.13, bodyR(0.13));
  const bandTs: number[] = []; for (let i = 0; i < spec.bands; i++) bandTs.push(0.2 + ((i + 0.5) / spec.bands) * 0.6);
  let t0 = 0.13;
  for (const tb of bandTs) {
    if (tb > bodyEnd - 0.04) break;
    for (let s = t0 + 0.05; s < tb - 0.03; s += 0.05) P(s, bodyR(s));
    const rb = bodyR(tb);
    P(tb - 0.013, rb, true); P(tb - 0.007, rb * 0.955, true); P(tb + 0.007, rb * 0.955, true); P(tb + 0.013, rb, true);
    t0 = tb + 0.013;
  }
  for (let s = t0 + 0.05; s < bodyEnd - 0.07; s += 0.05) P(s, bodyR(s));
  const rf = bodyR(0.93);
  if (!split) { P(0.92, rf); P(0.955, rf * 1.035); P(0.985, rf * 1.02); P(1.0, rf * 0.95, true); }
  else { P(bodyEnd - 0.02, rf, true); P(bodyEnd, rf * 0.97, true); }
  pb.add('hull', lathe(prof(pts), seg, 1));

  // ---------------- intake: throat, fan face, spinner ----------------
  const thr = rf * 0.95 * R, faceZ = Z(0.915);
  pb.add('steel', lathe(prof([[split ? rf * 0.97 * R : thr, split ? Z(bodyEnd) : Z(1.0)], [rf * 0.885 * R, split ? Z(bodyEnd - 0.01) : Z(0.992)], [rf * 0.86 * R, split ? Z(bodyEnd - 0.03) : Z(0.97)], [rf * 0.86 * R, faceZ, 1], [rf * 0.6 * R, faceZ]]), seg, 0));
  pb.add('dark', lathe(prof([[rf * 0.6 * R, faceZ], [0.2 * R, faceZ]]), seg, 0));
  const spinner = lathe(prof(spec.spike
    ? [[0.22 * R, faceZ, 1], [0.2 * R, faceZ + L * 0.03], [0.12 * R, Z(1.0)], [0.015 * R, Z(1.0) + L * 0.26]]
    : [[0.22 * R, faceZ, 1], [0.21 * R, faceZ + L * 0.035], [0.14 * R, faceZ + L * 0.07], [0.0, faceZ + L * 0.085]]), segS, 0);
  const detailHi = seg >= 24;
  if (!split && detailHi) pb.add('chrome', boltRing(rf * 0.985 * R, Math.round(seg * 0.5), 0.02 * R, Z(1.0) - 0.01));
  if (style === 'heavy' || style === 'turbine') pb.add('hazard', torus(rf * 1.005 * R, 0.022 * R, 5, seg), M4.t(0, 0, Z(0.965)));

  // fan (rotating) – twisted blades
  const nb = detailHi ? spec.blades : Math.max(8, Math.round(spec.blades * 0.65)); const rMid = 0.52 * R;
  const fan = radial(() => blade(0.21 * R, 0.83 * rf * R, (Math.PI * 2 * rMid / nb) * 1.25, 0.03 * R, 1.0, 0.38, 3), nb);
  fan.computeBoundingSphere();

  // ---------------- exhaust nozzle ----------------
  pb.add('dark', lathe(prof([[0, Z(0.07)], [0.58 * R, Z(0.07), 1], [0.6 * R, Z(0.06)], [0.66 * R, Z(0), 1], [0.74 * R, Z(0)]]), seg, 0));
  pb.add('glow', new THREE.CircleGeometry(0.5 * R, seg).rotateY(Math.PI).translate(0, 0, Z(0.07) - 0.01));
  pb.add('glow', torus(0.6 * R, 0.018 * R, 6, seg), M4.t(0, 0, Z(0.035)));
  // 3D-thickened interleaved iris petals around the nozzle exit (open on boost, vector with steer/pitch)
  const np = seg >= 20 ? Math.max(12, Math.round(seg * 0.35) & ~1) : Math.max(10, Math.round(seg * 0.35));
  const petals = irisPetals(np, 0.745 * R, 0.6 * R, Z(0) + 0.012 * L, Z(0) - 0.085 * L, 0.42 * R, seg >= 20 ? Math.max(0.02, 0.038 * R) : 0, seg >= 40);
  if (detailHi) flameHolder(pb, 0.74 * R, Z(0.07), L, seg);
  pb.add('steel', torus(0.75 * R, 0.03 * R, 6, seg), M4.t(0, 0, Z(0.005)));
  // Upgraded intake stator vanes + glowing inner intake telemetry ring + copper afterburner fuel manifold
  if (detailHi) {
    pb.add('glow', torus(rf * 0.895 * R, 0.012 * R, 5, seg), M4.t(0, 0, Z(split ? bodyEnd - 0.02 : 0.975)));
    pb.add('copper', torus(0.77 * R, 0.022 * R, 6, seg), M4.t(0, 0, Z(0.055)));
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI * 0.5 + 0.38, rm = rf * 0.53 * R;
      pb.add('chrome', rbox(0.024 * R, rf * 0.62 * R, 0.045 * R, 0.005), M4.trs(Math.sin(a) * rm, Math.cos(a) * rm, faceZ + 0.03 * L, 0, 0, -a));
    }
  }

  // ---------------- band rings + bolts ----------------
  bandTs.forEach((tb, i) => {
    if (tb > bodyEnd - 0.04) return;
    const rb = bodyR(tb) * 0.955 * R;
    pb.add(style === 'heavy' ? 'dark' : 'steel', torus(rb + 0.012 * R, (style === 'heavy' ? 0.045 : 0.032) * R, 6, seg), M4.t(0, 0, Z(tb)));
    if (detailHi && i % 2 === 0) pb.add('chrome', boltRing(rb + 0.035 * R, Math.round(seg * 0.45), 0.018 * R, Z(tb), true));
  });

  // ---------------- large detachable armour side plates (secondary paint, shears off at 50 % HP) ----------------
  {
    const a0 = 0.3, a1 = split ? 0.62 : 0.7; let rmax = 0; for (let s = a0; s <= a1; s += 0.02) rmax = Math.max(rmax, bodyR(s));
    const r0 = rmax * R + 0.01, r1 = r0 + (style === 'heavy' ? 0.06 : 0.035) * R;
    const plate = prof([[r1, Z(a0), 1], [r1, Z(a1), 1], [r0, Z(a1), 1], [r0, Z(a0), 1], [r1, Z(a0), 1]]);
    const span = style === 'heavy' ? 1.1 : 0.8, pLen = Z(a1) - Z(a0), zMid = (Z(a0) + Z(a1)) * 0.5;
    for (const sd of [-1, 1] as const) {
      const c = sd > 0 ? Math.PI / 2 : Math.PI * 1.5;
      // Exposed dark bulkhead liner, curved steel ribs & copper conduits revealed when the armor plate tears off
      if (seg >= 20) {
        const rSub = r0 - 0.004;
        pb.add('dark', lathe(prof([[rSub, Z(a0) + 0.06], [rSub, Z(a1) - 0.06]]), 4, 0, c - span * 0.44, span * 0.88));
        for (const fz of [-0.34, 0, 0.34]) {
          const rz = zMid + fz * pLen;
          pb.add('steel', lathe(prof([[rSub, rz - 0.035], [r0 + 0.018 * R, rz - 0.025, 1], [r0 + 0.018 * R, rz + 0.025, 1], [rSub, rz + 0.035]]), 4, 0, c - span * 0.42, span * 0.84));
        }
        for (const da of [-0.18, 0.18]) {
          const pa = c + da, pr = r0 + 0.012 * R;
          pb.add('copper', cyl(0.016 * R, 0.016 * R, pLen * 0.86, 5).rotateX(Math.PI / 2), M4.t(Math.sin(pa) * pr, Math.cos(pa) * pr, zMid));
        }
      }
      pb.brk(sd < 0 ? 'cowl50-' : 'cowl50+', () => {
        pb.add('hull', lathe(plate, Math.max(6, Math.round(seg * 0.2)), 3, c - span / 2, span));
        if (detailHi) for (let s = a0 + 0.04; s < a1 - 0.01; s += 0.08) for (const dy of [-0.3, 0.3]) {
          pb.add('chrome', cyl(0.018 * R, 0.018 * R, 0.02 * R, 6), M4.trs(sd * (r1 + 0.005) * Math.cos(dy), r1 * Math.sin(dy), Z(s), 0, 0, Math.PI / 2));
        }
      });
    }
  }

  // ---------------- pipes & clamps ----------------
  const pipeSides = style === 'needle' ? [1] : [-1, 1];
  const pipeSeg = Math.max(12, Math.round(seg * 0.55));
  for (const sd of pipeSides) for (const [ang, mat, rad] of [[0.62, 'copper', 0.036], [0.85, 'steel', 0.028]] as [number, MatKey, number][]) {
    const pp: THREE.Vector3[] = []; const tA = 0.16, tB = split ? 0.74 : 0.86;
    for (let k = 0; k <= 8; k++) {
      const tt = tA + (tB - tA) * (k / 8); const lift = Math.sin((k / 8) * Math.PI);
      const rr = bodyR(tt) * R * (0.985 + 0.1 * lift) + rad * R * 1.2;
      const a = sd * ang;
      pp.push(new THREE.Vector3(Math.sin(a) * rr, Math.cos(a) * rr, Z(tt)));
    }
    pb.add(mat, tube(pp, rad * R, pipeSeg, 6));
    if (detailHi) for (let k = 1; k < 8; k += 2) { const p = pp[k]; pb.add('dark', torus(rad * R * 1.5, rad * R * 0.45, 5, 10), M4.t(p.x, p.y, p.z)); }
  }

  // ---------------- louvre vents on the flanks ----------------
  for (const sd of [-1, 1]) for (let i = 0; i < 6; i++) {
    const tt = 0.17 + i * 0.022; const r = bodyR(tt) * R;
    pb.add('dark', rbox(0.03 * R, 0.34 * R, 0.016 * L, 0.006), M4.trs(sd * (r + 0.01 * R), -0.05 * R, Z(tt), 0, sd * 0.5, 0));
  }

  // ---------------- heat-sink fins ----------------
  if (style === 'long' || style === 'heavy' || spec.fins > 0) {
    const nf = Math.max(12, spec.fins * 3); const rr = bodyR(0.22) * R;
    pb.add('dark', radial(() => rbox(0.022 * R, 0.2 * R, 0.13 * L, 0.006).translate(0, rr + 0.09 * R, Z(0.22)), nf, 0.13));
  }

  // ---------------- belly repulsor + top pylon + sensor ----------------
  const bellyR = bodyR(0.5) * R;
  pb.add('dark', rbox(0.34 * R, 0.08 * R, 0.5 * L, 0.03), M4.t(0, -bellyR - 0.02 * R, Z(0.5)));
  pb.add('glow', rbox(0.2 * R, 0.03 * R, 0.44 * L, 0.01), M4.t(0, -bellyR - 0.07 * R, Z(0.5)));
  const topR = bodyR(0.58) * R;
  const { pylon, py } = cablePylon(pb, topR, Z(0.58));
  pb.add('dark', cyl(0.025, 0.025, 0.5, 6), M4.trs(0.18 * R, bodyR(0.85) * R + 0.22, Z(0.85), 0.25, 0, 0));
  pb.add('glow', sphere(0.045, 8, 6), M4.t(0.18 * R, bodyR(0.85) * R + 0.47, Z(0.85) + 0.06));
  // Lateral plasma-binder induction coupler rings + copper field coils on both flanks (around Z = +0.12·L where the energy bolt anchors!)
  const cR = bodyR(0.62) * R;
  for (const sd of [-1, 1]) {
    pb.add('dark', cyl(0.15 * R, 0.19 * R, 0.1 * R, 10), M4.trs(sd * (cR + 0.02 * R), 0.2 * R, Z(0.62), 0, 0, sd * -Math.PI / 2));
    pb.add('copper', torus(0.13 * R, 0.024 * R, 5, 12), M4.trs(sd * (cR + 0.06 * R), 0.2 * R, Z(0.62), 0, Math.PI / 2, 0));
    pb.add('glow', sphere(0.075 * R, 8, 6), M4.t(sd * (cR + 0.075 * R), 0.2 * R, Z(0.62)));
  }

  // ---------------- Session 20 detail pass (player pod, Gegner on Ultra) ----------------
  if (detailHi) {
    // injector ring: copper nozzles feeding the afterburner
    pb.add('copper', radial(() => cyl(0.014 * R, 0.022 * R, 0.07 * R, 6).rotateX(Math.PI / 2).translate(0, 0.705 * R, Z(0.085)), 12));
    // junction boxes on the spine with a status light, linked by a conduit to the cable pylon
    for (const tt of [0.3, 0.76]) { const r = bodyR(tt) * R; pb.add('steel', rbox(0.2 * R, 0.07 * R, 0.16 * R + 0.06, 0.012), M4.t(0, r + 0.03 * R, Z(tt))); pb.add('glow', sphere(0.018 * R + 0.008, 6, 4), M4.t(0.06 * R, r + 0.075 * R, Z(tt))); }
    pb.add('dark', tube([new THREE.Vector3(0, bodyR(0.3) * R + 0.05 * R, Z(0.3)), new THREE.Vector3(0.06 * R, bodyR(0.45) * R + 0.07 * R, Z(0.45)), new THREE.Vector3(0, topR + 0.06, Z(0.56))], 0.014 * R + 0.006, 8, 5));
    // strakes along the lower flanks (secondary paint) and grab handles for the pit crew
    for (const sd of [-1, 1]) {
      const a = sd * 2.25, r = bodyR(0.45) * R + 0.035 * R;
      pb.add('hull', rbox(0.02 * R + 0.008, 0.09 * R, 0.36 * L, 0.004), M4.trs(Math.sin(a) * r, Math.cos(a) * r, Z(0.47), 0, 0, -a), [0, 0, 3]);
      const h = sd * 0.52, rh = bodyR(0.42) * R;
      pb.add('chrome', torus(0.05 * R + 0.03, 0.008 * R + 0.005, 5, 8, Math.PI), M4.trs(Math.sin(h) * rh, Math.cos(h) * rh, Z(0.42), 0, Math.PI / 2, -h));
    }
    // air-brake actuators: a ram behind each side flap
    { const fr = bodyR(0.5) * R; for (const sd of [-1, 1]) { pb.add('dark', cyl(0.03 * R, 0.03 * R, 0.13 * L, 6).rotateX(Math.PI / 2), M4.t(sd * (fr + 0.02 * R), -0.2 * R, Z(0.55))); pb.add('chrome', cyl(0.015 * R, 0.015 * R, 0.1 * L, 5).rotateX(Math.PI / 2), M4.t(sd * (fr + 0.02 * R), -0.2 * R, Z(0.45))); } }
    if (seg >= 40) { // Ultra: static wicks on the nozzle rim, bolts on every band
      pb.add('dark', radial(() => cyl(0.004 * R + 0.003, 0.004 * R + 0.003, 0.12 * R + 0.05, 4).rotateX(Math.PI / 2).translate(0, 0.76 * R, Z(0) - 0.05 * R), 6, 0.4));
      bandTs.forEach((tb, i) => { if (tb > bodyEnd - 0.04 || i % 2 === 0) return; pb.add('chrome', boltRing(bodyR(tb) * 0.955 * R + 0.035 * R, Math.round(seg * 0.45), 0.018 * R, Z(tb), true)); });
    }
  }

  // ---------------- style specific ----------------
  if (split) {
    // Split-X: four armoured petals around the intake, hinged open
    const petal = prof([[rf * 1.02 * R, Z(bodyEnd), 1], [rf * 1.06 * R, Z(0.9)], [rf * 1.05 * R, Z(0.98)], [rf * 0.98 * R, Z(1.0), 1], [rf * 0.93 * R, Z(1.0), 1], [rf * 0.95 * R, Z(bodyEnd), 1], [rf * 1.02 * R, Z(bodyEnd)]]);
    for (let q = 0; q < 4; q++) {
      const c = Math.PI / 4 + q * Math.PI / 2; const gap = 0.12;
      const g = lathe(petal, Math.max(8, Math.round(seg / 4)), 3, c - Math.PI / 4 + gap / 2, Math.PI / 2 - gap);
      const hinge = new THREE.Vector3(Math.sin(c) * rf * R, Math.cos(c) * rf * R, Z(bodyEnd));
      const axis = new THREE.Vector3(Math.cos(c), -Math.sin(c), 0);
      const m = new THREE.Matrix4().makeTranslation(hinge.x, hinge.y, hinge.z).multiply(new THREE.Matrix4().makeRotationAxis(axis, -0.22)).multiply(new THREE.Matrix4().makeTranslation(-hinge.x, -hinge.y, -hinge.z));
      pb.brk('petals', () => pb.add('hull', g, m)); // Bruchteil: the petals tear off, their hinge blocks stay
      pb.add('steel', rbox(0.12 * R, 0.12 * R, 0.08 * L, 0.02), new THREE.Matrix4().makeTranslation(hinge.x * 1.02, hinge.y * 1.02, hinge.z));
    }
    // radial cooling slats on top (Bruchteil)
    pb.brk('slats', () => { for (let i = 0; i < 9; i++) pb.add('steel', rbox(0.035 * R, 0.32 * R, 0.4 * L, 0.01), M4.t((i - 4) * 0.11 * R, R * 1.08, Z(0.45))); });
  }
  if (style === 'ring') {
    const rr = 1.24 * R;
    pb.brk('shroud', () => { // Bruchteil: the ring shroud with its four struts
      pb.add('hull', torus(rr, 0.11 * R, 12, seg), M4.t(0, 0, Z(0.95)), [0, 0, 3]);
      pb.add('chrome', torus(rr - 0.11 * R, 0.025 * R, 6, seg), M4.t(0, 0, Z(0.95) + 0.06 * R));
      for (let q = 0; q < 4; q++) { const a = Math.PI / 4 + q * Math.PI / 2; const mid = (rr + rf * R) / 2; pb.add('steel', rbox(0.08 * R, rr - rf * R + 0.1 * R, 0.1 * R, 0.02), M4.trs(Math.sin(a) * mid, Math.cos(a) * mid, Z(0.95), 0, 0, -a)); }
    });
  }
  if (style === 'blade') {
    for (const sd of [-1, 1]) {
      const g = foil([[0, 0], [1.25 * R, -0.25 * L], [1.3 * R, -0.42 * L], [0.0, -0.6 * L]], 0.05 * R, 0.015);
      g.rotateX(-Math.PI / 2); if (sd < 0) g.scale(-1, 1, 1);
      pb.brk('blade' + (sd < 0 ? '-' : '+'), () => pb.add('hull', g, M4.t(sd * bodyR(0.6) * R * 0.9, 0, Z(0.8)), [0, 0, 3])); // Bruchteil on the outer flank
    }
  }
  if (style === 'needle') pb.add('chrome', torus(rf * 0.75 * R, 0.02 * R, 6, seg), M4.t(0, 0, Z(0.97)));

  // ---------------- airbrake flaps (side, hinged at front edge) ----------------
  const flaps: FlapGeo[] = [];
  {
    const fr = bodyR(0.5) * R; const len = 0.22 * L;
    for (const sd of [-1, 1]) {
      const g = rbox(0.032 * R, 0.62 * R, len, 0.007).translate(0, 0, -len / 2);
      const gg = new PartBuilder().add('hull', g, undefined, [0, 0, 3]).build().get('hull')!;
      flaps.push({ geo: gg, pivot: new THREE.Vector3(sd * (fr + 0.06 * R), 0.05 * R, Z(0.62)), sign: -sd });
    }
  }

  const rn = 0.5 * R;
  const out: EngineGeo = {
    parts: pb.build(), spinner, fan, fanZ: faceZ + 0.06 * L * 0.5,
    flaps, petals, flameOuter: flameGeo(rn, L * 0.75, Math.max(12, Math.round(seg * 0.5))), flameCore: flameGeo(rn * 0.42, L * 0.38, 12), flameZ: Z(0.07) - 0.02,
    exhaustZ: Z(0) - 0.12 * L, pylon, frontZ: Z(1.0), top: py, R, L,
    binder: new THREE.Vector3(R * 0.97, R * 0.2, L * 0.12), breakParts: pb.buildBreaks(),
    hard: (() => { // (data only – the geometry above does not depend on it)
      const ext = engineExtent(spec), t3 = 0.3 / L;
      const skin3 = (t3 < 0.025 ? 0.74 + 0.06 * (t3 / 0.025) : t3 < 0.08 ? 0.8 + (bodyR(0.08) * 0.94 - 0.8) * ((t3 - 0.025) / 0.055) : bodyR(t3)) * R;
      return {
        nozzle: { z: Z(0), r0: 0.75 * R, r1: skin3, open: 1.02 * R, tipZ: Z(0) - 0.085 * L },
        mouth: { z: Z(1.0), r: rf * (split ? 1.06 : 1.035) * R, ri: rf * (split ? 0.93 : 0.86) * R },
        spikeZ: spec.spike ? Z(1.0) + L * 0.26 : faceZ + L * 0.085,
        body: { zA: Z(0.2), zB: Z(bodyEnd - 0.12), r: bodyR(0.45) * R },
        spine: { zA: Z(0.58) + 0.3, zB: Z(bodyEnd - 0.1), y: bodyR(0.75) * R },
        tail: { z: Z(0.13), y: bodyR(0.2) * R },
        sideMax: ext.side, bottomMax: ext.bottom,
      };
    })(),
  };
  cache.set(key, placeHeat(refit(out, spec, seg), L));
  return out;
}
