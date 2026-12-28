import * as THREE from 'three';
import type { EngineStyle } from './data';
import { PartBuilder, M4, blade, boltRing, cyl, foil, flameGeo, heatAlong, lathe, prof, radial, rbox, sphere, torus, tube, type MatKey } from './podKit';
import { OWN_ENGINES, OWN_EXTENTS } from './podEngines';
import { fitSpinner } from './rotor';
import { driveTrain } from './podMechanics';
import { cablePylon } from './podEngineKit';
import { buildEngineFlapsForSpec, flapConfigFor, podIdForSpec } from './podFlaps';
import { fanBay } from './podFans';
import { gillBay, patches, spineCooler, weldRound } from './podGills';
import { isLean, onCowling, ringBay, ringFixed } from './podRings';
import { coilRing } from './podCoils';
import { facetShells, wingBay } from './podWings';
import { slatBay } from './podSlats';
import { buildPodNozzle } from './podNozzles';
import { ALLOY, forge, heatMask, setAlloy } from './forge';
import { buildCell, isCell } from './podCells';

/** Parametric podracer engine. Geometry is merged per material and cached per spec. */
export interface EngineSpec { L: number; R: number; style: EngineStyle; bands: number; blades: number; spike: boolean; fins: number; }
/** Radial airbrake / steering scoop flap. `phi`: radial mount angle around +Z (0 = top, +PI/2 = +X). `dir`: +1 forward, -1 aft. `sign`: -dir. */
export interface FlapGeo { geo: THREE.BufferGeometry; pivot: THREE.Vector3; sign: number; phi?: number; dir?: 1 | -1; gain?: number; }
/** Hard points of an engine: where Tuning-Teile and Style-Teile attach (podKitParts.ts). Engine space, metres.
 *  `slot` = the part is flat (slab engine): [half width, half height] instead of a radius. */
export interface HardPoints {
  /** nozzle: exit plane z, skin radius at the exit (r0) and 0.3 m ahead of it (r1), radius the open petals reach, z of the petal tips */
  nozzle: { z: number; r0: number; r1: number; open: number; tipZ: number; slot?: [number, number] };
  /** intake: plane of the front rim, outer radius of the rim (r), radius of the throat (ri) */
  mouth: { z: number; r: number; ri: number; slot?: [number, number] };
  /** tip of the nose spike */ spikeZ: number;
  /** barrel of the body between zA (rear) and zB (front) with radius r */
  body: { zA: number; zB: number; r: number; slot?: [number, number]; /** what is bolted to the outside of the barrel ends here: further forward the gills open */ front?: number };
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
  flameOuter: THREE.BufferGeometry; flameCore: THREE.BufferGeometry; flameZ: number;
  exhaustZ: number; pylon: THREE.Vector3; frontZ: number; top: number; R: number; L: number;
  /** where the energy binder couples, relative to the engine axis: x = sideways towards the partner engine, y up, z along the engine */
  binder: THREE.Vector3;
  /** parts that can break off (Bruchteile): own geometry sets, never merged into `parts` (the assembly adds them and remembers
   *  where they are). An id ending in '-' / '+' sits on the engine's left / right flank and breaks only on the pod's outer flank. */
  breakParts: BreakPart[];
  /** where Tuning-Teile and Style-Teile attach */
  hard: HardPoints;
  /** remade cell (podCells.ts): it brings its own service covers and mechanics */ cell?: boolean;
  /** what stands proud of the skin (podMarks.ts keeps clear of it): angle, half width, rear and front end */ busy?: [number, number, number, number][];
  /** raised fields of the skin: the same and their height */ relief?: [number, number, number, number, number][];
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

/** Refit the service ports and sculpted airbrake flaps on every design.
 *  All of this merges at cache creation. A distant rival still draws the original cheap geometry. */
function refit(eg: EngineGeo, spec: EngineSpec, seg: number) {
  fitSpinner(eg, spec);
  eg.flaps.forEach(f => f.geo.dispose());
  eg.flaps = buildEngineFlapsForSpec(spec, eg.hard, seg, 1);
  if (seg < 20) {
    eg.petals.dispose();
    eg.petals = buildPodNozzle(spec, eg.hard, seg);
    return eg;
  }
  const { body, nozzle, mouth } = eg.hard, pb = new PartBuilder();
  eg.petals.dispose();
  eg.petals = buildPodNozzle(spec, eg.hard, seg, pb);
  driveTrain(pb, eg, seg);
  const ultra = seg >= 40, z = body.zA * 0.548 + body.zB * 0.452;
  const s = Math.max(0.46, Math.min(1.04, body.r)), width = 0.42 * s;
  const len = Math.max(0.47, Math.min(1.18, (body.zB - body.zA) * 0.53));
  const V = (x: number, y: number, zz: number) => new THREE.Vector3(x, y, zz);
  const HALF = Math.PI / 2;
  if (seg >= 24) for (const dir of [-1, 1]) {
    const a = dir * 0.756;
    const anchor = body.slot ? M4.t(dir * body.slot[0] * 0.65, body.slot[1], z) : M4.trs(body.r * Math.sin(a), body.r * Math.cos(a), z, 0, 0, -a);
    const loc = (x: number, y: number, dz: number) => anchor.clone().multiply(M4.t(x, y, dz));
    pb.brk(dir < 0 ? 'vent-' : 'vent+', () => {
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
    const lip = spec.style === 'turbine' ? () => { // blank lip: a thin light and the slots of the de-icing deep in the throat, nothing on the rim
      pb.add('glow', torus(ri * 0.994, ri * 0.007, 5, seg), M4.t(0, 0, mouth.z - 0.47));
      pb.add('dark', radial(() => rbox(ri * 0.075, 0.012, 0.022, 0.003).translate(0, ri * 0.996, mouth.z - 0.4), 28));
    } : () => {
      pb.add('glow', torus(ri * 0.982, ri * 0.013, 5, seg), M4.t(0, 0, mouth.z - 0.019));
      pb.add('dark', radial(() => rbox(ri * 0.063, ri * 0.087, 0.117).translate(0, ri * 1.014, mouth.z - 0.037), 12));
      pb.add('chrome', boltRing(ri * 1.011, 12, 0.017, mouth.z + 0.021));
    };
    if (eg.breakParts.some(b => b.id === 'petals')) pb.brk('petals', lip); else lip(); // (the lip of the split nose is made of its petals)
    pb.add('chrome', radial(() => cyl(0.024, 0.024, 0.349, 6).rotateX(1.73).translate(0, nozzle.r0, nozzle.z + 0.153), 14));
    pb.add('copper', torus(nozzle.r0, 0.027, 5, seg), M4.t(0, 0, nozzle.z + 0.028));
  }
  // ---- ultra outfit: service machinery that belongs to every engine family ----
  // It sits on the same hard points as the wings and nozzles, so narrow, flat, ringed and truss engines all get a version.
  if (ultra) {
    const flat = body.slot, topY = flat ? flat[1] : body.r;
    const zr = body.zA + (body.zB - body.zA) * (0.17 + (spec.style.length % 4) * 0.014);
    const zm = body.zA + (body.zB - body.zA) * 0.48;
    const zf = Math.min(body.zA + (body.zB - body.zA) * 0.78, spec.style === 'split' ? -0.32 : Infinity); // (behind the gills)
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
    // (an open cage has no skin to carry them: there they hang on the service cover and leave with it)
    for (const sd of [-1, 1]) { const cassette = () => {
      const a = flat ? sd * 0.764 : sd * 1.02;
      const anchor = flat ? M4.t(sd * body.slot![0] * 0.86, 0.03, zm) : at(a, body.r * 0.985, zm);
      pb.add('dark', flat ? rbox(0.055 * s, 0.22 * s, 0.57 * s, 0.025) : rbox(0.27 * s, 0.096 * s, 0.58 * s, 0.022), anchor);
      const face = local(anchor, 0, flat ? 0 : 0.052 * s, 0);
      pb.add('steel', flat ? rbox(0.024 * s, 0.185 * s, 0.48 * s, 0.009) : rbox(0.23 * s, 0.026 * s, 0.49 * s, 0.009), local(face, 0, flat ? 0.035 : 0.014, 0));
      for (let k = 0; k < 6; k++) pb.add(k % 2 ? 'steel' : 'dark', rbox(flat ? 0.034 * s : 0.2 * s, 0.018 * s, 0.042 * s, 0.005), local(face, 0, flat ? 0.05 : 0.032, (k - 2.5) * 0.075 * s));
      for (const e of [-1, 1]) pb.add('chrome', cyl(0.018 * s, 0.018 * s, 0.15 * s, 7).rotateX(HALF), local(anchor, flat ? 0.055 * s : 0.14 * s, flat ? 0.13 * s : 0.03 * s, e * 0.27 * s).multiply(M4.trs(0, 0, e * 0.04)));
      pb.add('glow', rbox(0.07 * s, 0.016 * s, 0.019 * s), local(anchor, flat ? 0.032 * s : 0.02 * s, flat ? 0.13 * s : 0.096 * s, 0));
      pb.add('hazard', rbox(flat ? 0.06 * s : 0.17 * s, 0.006, 0.055 * s), local(face, 0, flat ? 0.08 : 0.037 * s, 0.205 * s));
    }; if (spec.style === 'cage') pb.brk(sd < 0 ? 'vent-' : 'vent+', cassette); else cassette(); }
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
  return eg;
}

/** Plain and secondary-paint hull parts of an engine take their heat place from where they sit along it (`heatAlong`; flaps are hinge-local). */
function placeHeat(eg: EngineGeo, L: number) {
  const hull = eg.parts.get('hull'); if (hull) heatAlong(hull, -L / 2, L);
  for (const bp of eg.breakParts) { const g = bp.parts.get('hull'); if (g) heatAlong(g, -L / 2, L); }
  for (const f of eg.flaps) heatAlong(f.geo, -L / 2, L, f.pivot.z);
  // temper colours of the metals: hottest at the nozzle plane, gone after a third of the engine
  for (const set of [eg.parts, ...eg.breakParts.map(b => b.parts)]) for (const [k, g] of set) if (k !== 'glow' && k !== 'glass') heatMask(g, -L / 2, L * 0.36);
  return eg;
}

export function engineGeo(spec: EngineSpec, seg: number): EngineGeo {
  const key = `${spec.L}|${spec.R}|${spec.style}|${spec.bands}|${spec.blades}|${spec.spike}|${spec.fins}|${seg}`;
  const hit = cache.get(key); if (hit) return hit;
  const made = forge(seg, () => makeEngine(spec, seg)); cache.set(key, made); return made;
}
function makeEngine(spec: EngineSpec, seg: number): EngineGeo {
  const { L, R, style } = spec, id = podIdForSpec(spec);
  if (isCell(id)) { // the remake: a body of its own, none of the shared outfit of `refit`
    const pb = new PartBuilder(), made = buildCell(id, spec, seg, pb), eg = { ...made, R, L, cell: true, parts: new Map(), breakParts: [], flaps: buildEngineFlapsForSpec(spec, made.hard, seg, 1) } as EngineGeo;
    fitSpinner(eg, spec); eg.petals.dispose(); eg.petals = buildPodNozzle(spec, eg.hard, seg, seg < 20 ? undefined : pb); eg.parts = pb.build(); eg.breakParts = pb.buildBreaks(); for (const set of [eg.parts, ...eg.breakParts.map(b => b.parts)]) { const h = set.get('hull'); if (h) setAlloy(h, ALLOY.polished); } return placeHeat(eg, L); // (all of its paint is smooth, `enamel`)
  }
  const own = OWN_ENGINES[style]; // Session 20 styles have builders of their own (podEngines.ts)
  if (own) return placeHeat(refit(own(spec, seg), spec, seg), L);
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
  /** Aurora (plan 3MA): the paint ends at a joint, in front of it sits a blank domed lip without bolts */
  const polished = style === 'turbine';
  if (polished) { P(0.92, rf); P(0.944, rf * 1.022, true); P(0.944, rf * 0.98, true); }
  else if (!split) { P(0.92, rf); P(0.955, rf * 1.035); P(0.985, rf * 1.02); P(1.0, rf * 0.95, true); }
  else { P(bodyEnd - 0.02, rf, true); P(bodyEnd, rf * 0.97, true); }
  /** Segmentring: the cowling ends behind it and goes on in front of it, the bay of the flaps lies between */
  const ring = flapConfigFor(podIdForSpec(spec)).ring, lean = !!ring && isLean(ring);
  if (ring) {
    const [rA, zA] = ring.skin[0], [rB, zB] = ring.skin[ring.skin.length - 1], cowl = (p: typeof pts) => pb.add('hull', onCowling(lathe(prof(p), seg, 1), L));
    // Stiletto N-2 (plan 3ME): the rear third is a bare pressure vessel of titanium, welded together from three rings
    const vessel = podIdForSpec(spec) === 'mavik' ? Z(0.372) : -Infinity, rv = bodyR(0.372) * R;
    // Cicada C-5 (plan 3MF): faceted shells over the rear half, like the rings of an abdomen
    if (style === 'blade') for (const { g, lip } of facetShells(Z(0.135), Z(0.56), bodyR(0.3) * R, 4, 12)) pb.add('hull', lip ? g : onCowling(g, L));
    cowl([...(vessel > -9 ? [[rv - 0.02, vessel, 1], [rv, vessel, 1]] as typeof pts : []), ...pts.filter(p => p[1] > vessel && p[1] < zA - 0.001), [rA, zA, 1], [rA - 0.045, zA, 1]]);
    if (vessel > -9) {
      pb.alloy = ALLOY.titan; pb.add('steel', lathe(prof([...pts.filter(p => p[1] <= vessel), [rv, vessel - 0.008, 1], [rv - 0.02, vessel - 0.008, 1]]), seg, 0));
      if (seg >= 40) { for (const t of [0.15, 0.205, 0.302]) pb.add('steel', torus(bodyR(t) * R, 0.0055, 4, seg), M4.t(0, 0, Z(t))); for (const [a, t, l] of [[0.9, 0.178, 0.4], [2.6, 0.178, 0.4], [-1.9, 0.178, 0.4], [1.9, 0.275, 0.36], [-0.8, 0.275, 0.36], [-2.7, 0.275, 0.36]]) pb.add('steel', cyl(0.005, 0.005, l, 5).rotateX(Math.PI / 2 + (t < 0.2 ? 0.16 : 0.05)), M4.trs(Math.sin(a) * bodyR(t) * R, Math.cos(a) * bodyR(t) * R, Z(t), 0, 0, -a)); }
      pb.alloy = ALLOY.own;
    }
    cowl([[rB - 0.045, zB, 1], [rB, zB, 1], ...pts.filter(p => p[1] > zB + 0.001)]);
    pb.add('dark', lathe(prof([[rA - 0.02, zA, 1], [ring.floor, zA + 0.03, 1], [ring.floor, zB - 0.03, 1], [rB - 0.02, zB, 1]]), seg, 0));
    if (ring.slats) slatBay(pb, ring, seg, L); else if (ring.wings) wingBay(pb, ring, seg, L); else if (ring.fan) fanBay(pb, ring, seg); else { ringFixed(pb, ring, seg, L); if (ring.gills) gillBay(pb, ring, seg); else ringBay(pb, ring, seg); }
    // machined rims round the opening, bolted to the cowling
    if (seg >= 20 || !ring.fan) for (const [r, z, d] of [[rA, zA, -1], [rB, zB, 1]]) {
      const rim: [number, number, (0 | 1)?][] = [[r - 0.02, z - d * 0.004, 1], [r + 0.01, z - d * 0.002], [r + 0.01, z + d * 0.014], [r - 0.02, z + d * 0.02, 1]]; if (lean || ring.fan) rim.shift();
      pb.add('steel', lathe(prof(d > 0 ? rim : rim.reverse()), seg, 0)); if (seg >= (ring.fan ? 56 : 40) && !lean) pb.add('chrome', boltRing(r + 0.004, Math.round(seg * 0.5), 0.012, z + d * 0.045, true));
    }
  } else pb.add('hull', lathe(prof(pts), seg, 1));

  // ---------------- intake: throat, fan face, spinner ----------------
  const thr = rf * 0.95 * R, faceZ = Z(0.915);
  if (polished) {
    pb.alloy = ALLOY.polished; pb.add('chrome', lathe(prof([[rf * 0.98 * R, Z(0.945), 1], [rf * 1.026 * R, Z(0.947)], [rf * 1.035 * R, Z(0.965)], [rf * 1.026 * R, Z(0.984)], [rf * 0.996 * R, Z(0.996)], [rf * 0.95 * R, Z(1.0)], [rf * 0.904 * R, Z(0.994)], [rf * 0.872 * R, Z(0.979)], [rf * 0.86 * R, Z(0.958)]]), seg, 0)); pb.alloy = ALLOY.own;
    pb.add('steel', lathe(prof([[rf * 0.86 * R, Z(0.958)], [rf * 0.86 * R, faceZ, 1], [rf * 0.6 * R, faceZ]]), seg, 0));
  } else pb.add('steel', lathe(prof([[split ? rf * 0.97 * R : thr, split ? Z(bodyEnd) : Z(1.0)], [rf * 0.885 * R, split ? Z(bodyEnd - 0.01) : Z(0.992)], [rf * 0.86 * R, split ? Z(bodyEnd - 0.03) : Z(0.97)], [rf * 0.86 * R, faceZ, 1], [rf * 0.6 * R, faceZ]]), seg, 0));
  pb.add('dark', lathe(prof([[rf * 0.6 * R, faceZ], [0.2 * R, faceZ]]), seg, 0));
  const spinner = lathe(prof(spec.spike
    ? [[0.22 * R, faceZ, 1], [0.2 * R, faceZ + L * 0.03], [0.12 * R, Z(1.0)], [0.015 * R, Z(1.0) + L * 0.26]]
    : [[0.22 * R, faceZ, 1], [0.21 * R, faceZ + L * 0.035], [0.14 * R, faceZ + L * 0.07], [0.0, faceZ + L * 0.085]]), segS, 0);
  const detailHi = seg >= 24, bolts = style === 'quad' ? 0.2 : style === 'ring' ? 0.34 : 0.45; // (six or four small engines: fewer bolts round each)
  if (!split && !polished && detailHi) pb.add('chrome', boltRing(rf * 0.985 * R, Math.round(seg * (bolts + 0.05)), 0.02 * R, Z(1.0) - 0.01));
  if (style === 'heavy') pb.add('hazard', torus(rf * 1.005 * R, 0.022 * R, 5, seg), M4.t(0, 0, Z(0.965)));

  // fan (rotating) – twisted blades
  const nb = detailHi ? spec.blades : Math.max(8, Math.round(spec.blades * 0.65)); const rMid = 0.52 * R;
  const fan = radial(() => blade(0.21 * R, 0.83 * rf * R, (Math.PI * 2 * rMid / nb) * 1.25, 0.03 * R, 1.0, 0.38, 3), nb);
  fan.computeBoundingSphere();

  // ---------------- exhaust nozzle ----------------
  pb.add('dark', lathe(prof([[0, Z(0.07)], [0.58 * R, Z(0.07), 1], [0.6 * R, Z(0.06)], [0.66 * R, Z(0), 1], [0.74 * R, Z(0)]]), seg, 0));
  pb.add('glow', new THREE.CircleGeometry(0.5 * R, seg).rotateY(Math.PI).translate(0, 0, Z(0.07) - 0.01));
  pb.add('glow', torus(0.6 * R, 0.018 * R, 6, seg), M4.t(0, 0, Z(0.035)));
  // Bespoke 3D nozzle petals & throat internals are constructed per pod in `podNozzles.ts` during `refit()`.
  const petals = new THREE.BufferGeometry();
  pb.add('steel', torus(0.75 * R, 0.03 * R, 6, seg), M4.t(0, 0, Z(0.005)));
  // Upgraded intake stator vanes + glowing inner intake telemetry ring + copper afterburner fuel manifold
  if (detailHi) {
    if (!polished) pb.add('glow', torus(rf * 0.895 * R, 0.012 * R, 5, seg), M4.t(0, 0, Z(split ? bodyEnd - 0.02 : 0.975)));
    pb.add('copper', torus(0.77 * R, 0.022 * R, 6, seg), M4.t(0, 0, Z(0.055)));
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI * 0.5 + 0.38, rm = rf * 0.53 * R;
      pb.add('chrome', rbox(0.024 * R, rf * 0.62 * R, 0.045 * R, 0.005), M4.trs(Math.sin(a) * rm, Math.cos(a) * rm, faceZ + 0.03 * L, 0, 0, -a));
    }
  }

  /** the opening of the Segmentring: nothing runs across it */
  const overBay = (z: number) => !!ring && z > ring.skin[0][1] - 0.02 && z < ring.skin[ring.skin.length - 1][1] + 0.02;
  // ---------------- band rings + bolts ----------------
  bandTs.forEach((tb, i) => {
    if (tb > bodyEnd - 0.04 || overBay(Z(tb))) return;
    const rb = bodyR(tb) * 0.955 * R;
    pb.add(style === 'heavy' ? 'dark' : 'steel', torus(rb + 0.012 * R, (style === 'heavy' ? 0.045 : 0.032) * R, lean ? 5 : 6, seg), M4.t(0, 0, Z(tb)));
    if (detailHi && i % 2 === 0) pb.add('chrome', boltRing(rb + 0.035 * R, Math.round(seg * bolts), 0.018 * R, Z(tb), true));
  });

  // ---------------- armour side plates (secondary paint) ----------------
  {
    const a0 = 0.3, a1 = split ? 0.62 : 0.7; let rmax = 0; for (let s = a0; s <= a1; s += 0.02) rmax = Math.max(rmax, bodyR(s));
    const r0 = rmax * R + 0.01, r1 = r0 + (style === 'heavy' ? 0.06 : 0.035) * R;
    const plate = prof([[r1, Z(a0), 1], [r1, Z(a1), 1], [r0, Z(a1), 1], [r0, Z(a0), 1], [r1, Z(a0), 1]]);
    const span = style === 'heavy' ? 1.1 : split ? 0.72 : 0.8; // (on the split engine it lies between two gills)
    for (const c of [Math.PI / 2, Math.PI * 1.5]) pb.add('hull', lathe(plate, Math.max(6, Math.round(seg * 0.2)), 3, c - span / 2, span));
    if (detailHi) for (const sd of [-1, 1]) for (let s = a0 + 0.04; s < a1 - 0.01; s += 0.08) for (const dy of [-0.3, 0.3]) {
      pb.add('chrome', cyl(0.018 * R, 0.018 * R, 0.02 * R, 6), M4.trs(sd * (r1 + 0.005) * Math.cos(dy), r1 * Math.sin(dy), Z(s), 0, 0, Math.PI / 2));
    }
  }

  // ---------------- pipes & clamps ----------------
  const pipeSides = style === 'needle' ? [1] : [-1, 1];
  const pipeSeg = Math.max(12, Math.round(seg * 0.55));
  for (const sd of pipeSides) for (const [ang, mat, rad] of [[0.62, 'copper', 0.036], [0.85, 'steel', 0.028]] as [number, MatKey, number][]) {
    const pp: THREE.Vector3[] = []; const tA = 0.16, tB = ring ? (ring.skin[0][1] - 0.11) / L + 0.5 : split ? 0.74 : 0.86;
    for (let k = 0; k <= 8; k++) {
      const tt = tA + (tB - tA) * (k / 8); const lift = Math.sin((k / 8) * Math.PI);
      const rr = bodyR(tt) * R * (0.985 + 0.1 * lift) + rad * R * 1.2;
      const a = sd * ang;
      pp.push(new THREE.Vector3(Math.sin(a) * rr, Math.cos(a) * rr, Z(tt)));
    }
    pb.add(mat, tube(pp, rad * R, pipeSeg, 6));
    if (detailHi) for (let k = 1; k < 8; k += 2) { const p = pp[k]; pb.add('dark', torus(rad * R * 1.5, rad * R * 0.45, lean ? 4 : 5, lean ? 7 : 10), M4.t(p.x, p.y, p.z)); }
    if (ring && (seg >= 20 || !ring.fan)) { // the line ends in a terminal block behind the ring, its feeds go on inside the bay
      const e = pp[8], a = sd * ang, block = rad * R * 3.1; pb.add('dark', rbox(block, 0.085, 0.1, 0.012), M4.trs(Math.sin(a) * (R + 0.03), Math.cos(a) * (R + 0.03), e.z + 0.05, 0, 0, -a));
      if (detailHi && !lean) pb.add('chrome', cyl(rad * R * 1.4, rad * R * 1.4, 0.05, 10).rotateX(Math.PI / 2), M4.t(e.x, e.y, e.z - 0.01));
    }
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
  const mastZ = ring?.fan || ring?.wings || ring?.slats ? ring.skin[0][1] - 0.2 : Z(0.85); // (a fan opens up there)
  pb.add('dark', cyl(0.025, 0.025, 0.5, 6), M4.trs(0.18 * R, bodyR(0.85) * R + 0.22, mastZ, 0.25, 0, 0));
  pb.add('glow', sphere(0.045, 8, 6), M4.t(0.18 * R, bodyR(0.85) * R + 0.47, mastZ + 0.06));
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
    for (const tt of [0.3, ring?.fan || ring?.wings || ring?.slats ? 0.7 : 0.76]) { const r = bodyR(tt) * R; pb.add('steel', rbox(0.2 * R, 0.07 * R, 0.16 * R + 0.06, 0.012), M4.t(0, r + 0.03 * R, Z(tt))); pb.add('glow', sphere(0.018 * R + 0.008, 6, 4), M4.t(0.06 * R, r + 0.075 * R, Z(tt))); }
    pb.add('dark', tube([new THREE.Vector3(0, bodyR(0.3) * R + 0.05 * R, Z(0.3)), new THREE.Vector3(0.06 * R, bodyR(0.45) * R + 0.07 * R, Z(0.45)), new THREE.Vector3(0, topR + 0.06, Z(0.56))], 0.014 * R + 0.006, 8, 5));
    // strakes along the lower flanks (secondary paint) and grab handles for the pit crew
    for (const sd of [-1, 1]) {
      const a = sd * 2.25, r = bodyR(0.45) * R + 0.035 * R, end = Math.min(Z(0.65), ring?.gills ? ring.skin[0][1] - 0.05 : Infinity); // (it ends behind the gills)
      pb.add('hull', rbox(0.02 * R + 0.008, 0.09 * R, end - Z(0.29), 0.004), M4.trs(Math.sin(a) * r, Math.cos(a) * r, (Z(0.29) + end) / 2, 0, 0, -a), [0, 0, 3]);
      const h = sd * 0.52, rh = bodyR(0.42) * R;
      pb.add('chrome', torus(0.05 * R + 0.03, 0.008 * R + 0.005, 5, 8, Math.PI), M4.trs(Math.sin(h) * rh, Math.cos(h) * rh, Z(0.42), 0, Math.PI / 2, -h));
    }
    // (static ram stubs replaced by live GPU-telescoping hydraulic pistons in HeroBank.rams)
    if (seg >= 40) { // Ultra: static wicks on the nozzle rim, bolts on every band
      pb.add('dark', radial(() => cyl(0.004 * R + 0.003, 0.004 * R + 0.003, 0.12 * R + 0.05, 4).rotateX(Math.PI / 2).translate(0, 0.76 * R, Z(0) - 0.05 * R), 6, 0.4));
      bandTs.forEach((tb, i) => { if (tb > bodyEnd - 0.04 || i % 2 === 0 || overBay(Z(tb))) return; pb.add('chrome', boltRing(bodyR(tb) * 0.955 * R + 0.035 * R, Math.round(seg * bolts), 0.018 * R, Z(tb), true)); });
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
    // cooler along the spine, split like the intake (Bruchteil)
    pb.brk('slats', () => spineCooler(pb, R, Z(0.255), Z(0.645), ring!.skin[0][1] - 0.05, Z(0.525), seg));
    // welded armour: beads round both side plates, two repairs on the barrel
    for (const c of [Math.PI / 2, -Math.PI / 2]) weldRound(pb, R + 0.012, c, 0.368, Z(0.3) - 0.006, Z(0.62) + 0.006);
    patches(pb, R, [[2.36, 0.17, -1.22, -0.8], [-2.2, 0.2, -2.62, -2.2]]);
  }
  if (style === 'ring') {
    pb.brk('shroud', () => coilRing(pb, { r: 1.265 * R, z: Z(0.95), hull: rf * R, back: 0.36 }, seg)); // Bruchteil: shells, windings and wishbones go together
    // the coupling on the inner flank feeds the crossed arcs: a stack of field coils on a dark foot
    if (detailHi) for (const sd of [-1, 1]) for (let k = 0; k < 2; k++) pb.add('copper', torus((0.215 - k * 0.03) * R, 0.028 * R, 3, 9), M4.trs(sd * (cR + (0.02 + k * 0.05) * R), 0.2 * R, Z(0.62), 0, Math.PI / 2, 0));
  }
  if (style === 'blade') {
    for (const sd of [-1, 1]) {
      const g = foil([[0, 0], [1.25 * R, -0.25 * L], [1.3 * R, -0.42 * L], [0.0, -0.6 * L]], 0.05 * R, 0.015);
      g.rotateX(-Math.PI / 2); if (sd < 0) g.scale(-1, 1, 1);
      pb.brk('blade' + (sd < 0 ? '-' : '+'), () => pb.add('hull', g, M4.t(sd * bodyR(0.6) * R * 0.9, 0, Z(0.8)), [0, 0, 3])); // Bruchteil on the outer flank
    }
  }
  if (style === 'needle') pb.add('chrome', torus(rf * 0.75 * R, 0.02 * R, 6, seg), M4.t(0, 0, Z(0.97)));

  // Radial airbrake scoop flaps are built individually per pod in `podFlaps.ts`.
  const flaps: FlapGeo[] = [];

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
        body: { zA: Z(0.2), zB: Z(bodyEnd - 0.12), r: bodyR(0.45) * R, front: ring?.gills ? ring.skin[0][1] - 0.05 : undefined },
        spine: { zA: Z(0.58) + 0.3, zB: Z(bodyEnd - 0.1), y: bodyR(0.75) * R },
        tail: { z: Z(0.13), y: bodyR(0.2) * R },
        sideMax: ext.side, bottomMax: ext.bottom,
      };
    })(),
  };
  return placeHeat(refit(out, spec, seg), L);
}
