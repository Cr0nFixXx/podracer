// Engines of the Session 20 pods. Each style has a builder of its own with the same EngineGeo contract as the round turbine in
// podParts.ts:  rotor (Tarn Cyclone) · hoop (Lyss Halo-9) · slab (Dorn Manta) · cage (Quill Voltspire)
// Geometry only: no materials, no three/webgpu, no DOM (this file is bundled into the node CI).
// Engine space: +z = forward (intake), -z = exhaust, +y = up; the engine axis is the z axis.

import type { EngineStyle } from './data';
import type { EngineExtent, EngineSpec } from './podParts';
import { seriesExtents } from './podSeries';
import { foundryExtents } from './podFoundry';
import { vortexExtent } from './vortex';
import { axialExtent } from './cinder';
import { inductionExtents } from './inductionEngines';

// ------------------------------------------------------------------ rotor: Tarn Cyclone
/** Guard hoop radius of the rotor engine relative to its body radius. */
const HOOP = 1.42;
function rotorExtent({ R, L }: EngineSpec): EngineExtent { const Rh = HOOP * R; return { coll: Rh + 0.04, bottom: Rh + 0.07, side: Rh + 0.07, top: R, halfL: L * 0.5 }; }

// ------------------------------------------------------------------ hoop: Lyss Halo-9
/** Radius of the ring wing relative to the core radius, and its chord relative to the engine length. */
/** ring wing of the hoop engine: radius = RING × engine radius, chord = RING_CHORD × engine length */
export const RING = 3.4;
function hoopExtent({ R, L }: EngineSpec): EngineExtent { const Rw = RING * R; return { coll: Rw + 0.06, bottom: Rw + 0.09, side: Rw + 0.12, top: R, halfL: L * 0.5 }; }

// ------------------------------------------------------------------ slab: Dorn Manta
/** Half width of the slab relative to its half thickness `R`. */
const SLAB_W = 3;
function slabExtent({ R, L }: EngineSpec): EngineExtent { const W = SLAB_W * R; return { coll: W + 0.12, bottom: R + 0.14, side: W + 0.56, top: R + 0.05, halfL: L * 0.5 }; }

// ------------------------------------------------------------------ cage: Quill Voltspire
/** Spacing of the three arc electrodes along the engine (the layout's binder `zOff` values are ± this). */
export const CAGE_ARC_STEP = 1.3;
function cageExtent({ R, L }: EngineSpec): EngineExtent { return { coll: R * 1.08, bottom: R * 1.06 + 0.16, side: R + 0.36, top: R * 1.06, halfL: L * 0.5 }; }

// Kestrel: a flared bell, a split armoured intake and a narrow, exposed two-stage compressor.
function sunburstExtent({ R, L }: EngineSpec): EngineExtent {
  return { coll: 1.1 * R, bottom: 1.17 * R, side: 1.2 * R, top: 1.09 * R, halfL: L / 2 };
}

// Vanta has a rotating, luminous induction cell suspended between a pair of ceramic claws.
function talonExtent({ R, L }: EngineSpec): EngineExtent {
  return { coll: 1.26 * R, bottom: R * 1.86, side: R * 1.47, top: R * 1.22, halfL: L / 2 };
}
export const OWN_EXTENTS: Partial<Record<EngineStyle, (spec: EngineSpec) => EngineExtent>> = { ...seriesExtents, ...foundryExtents, ...inductionExtents, vortex: vortexExtent, axial: axialExtent, rotor: rotorExtent, hoop: hoopExtent, slab: slabExtent, cage: cageExtent, sunburst: sunburstExtent, talon: talonExtent };
