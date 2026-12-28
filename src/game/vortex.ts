// VORTEX-09 from the viewer, converted to the game's material buckets and race envelope.

import type { EngineExtent, EngineSpec } from './podParts';

export function vortexExtent({ L }: EngineSpec): EngineExtent {
  return { coll:1.419, side:1.54, bottom:1.458, top:1.385, halfL:L/2 };
}