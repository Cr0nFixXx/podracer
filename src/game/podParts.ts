import * as THREE from 'three';
import type { EngineStyle } from './data';
import { PartBuilder, heatAlong, type MatKey } from './podKit';
import { OWN_EXTENTS } from './podEngines';
import { fitSpinner } from './rotor';
import { buildEngineFlapsForSpec, podIdForSpec } from './podFlaps';
import { buildPodNozzle } from './podNozzles';
import { markOutlet, splitFlame } from './podEngineKit';
import { forge, heatMask, setAlloy, PAINT } from './forge';
import { buildCell, isCell, worksPaint } from './podCells';
import { withTrim } from './podTrim';

/** Parametric podracer engine. Geometry is merged per material and cached per spec. */
export interface EngineSpec { L: number; R: number; style: EngineStyle; bands: number; blades: number; spike: boolean; fins: number; /** sheets and flaps of the player's choice (podTrim.ts) */ trim?: string }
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
  /** height of the turning part over the axis, and whether it turns about the cross axis (a wheel that lies across the engine) */ fanY?: number; fanTurn?: boolean;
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
  const key = `${spec.L}|${spec.R}|${spec.style}|${spec.bands}|${spec.blades}|${spec.spike}|${spec.fins}|${seg}|${spec.trim ?? ''}`;
  const hit = cache.get(key); if (hit) return hit;
  if (spec.trim) { const own = [...cache.keys()].filter(k => !k.endsWith('|')); while (own.length > 5) cache.delete(own.shift()!); } // (the hangar can click through hundreds of outfits)
  const made = forge(seg, () => makeEngine(spec, seg)); cache.set(key, made); return made;
}
function makeEngine(spec: EngineSpec, seg: number): EngineGeo {
  const { L, R } = spec, id = withTrim(podIdForSpec(spec), spec.trim);
  if (isCell(id)) { // every racer has a body of its own
    const pb = new PartBuilder(), made = buildCell(id, spec, seg, pb), eg = { ...made, R, L, cell: true, parts: new Map(), breakParts: [], flaps: buildEngineFlapsForSpec(spec, made.hard, seg, 1) } as EngineGeo;
    fitSpinner(eg, spec); eg.petals.dispose(); eg.petals = buildPodNozzle(spec, eg.hard, seg, seg < 20 ? undefined : pb); if (eg.petals.userData.jets) splitFlame(eg, eg.petals.userData.jets, spec.L, seg); markOutlet(eg, eg.petals, eg.hard.nozzle.slot); eg.parts = pb.build(); eg.breakParts = pb.buildBreaks(); for (const set of [eg.parts, ...eg.breakParts.map(b => b.parts)]) { const h = set.get('hull'); if (h) setAlloy(h, worksPaint(id) ? PAINT.worn : PAINT.smooth); } return placeHeat(eg, L); // (all of its paint is smooth, `enamel`)
  }
  throw new Error(`podParts: no cell for racer "${id}"`);
}
