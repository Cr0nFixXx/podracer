
import type { EngineExtent, EngineSpec } from './podParts';

export const seriesExtents: Record<'compressor' | 'scythe' | 'stack', (s: EngineSpec) => EngineExtent> = {
  compressor: ({ L }) => ({ coll: 1.342, side: 1.46, bottom: 1.396, top: 1.297, halfL: L / 2 }),
  scythe: ({ L }) => ({ coll: 1.067, side: 1.377, bottom: 1.495, top: 1.007, halfL: L / 2 }),
  stack: ({ L }) => ({ coll: 1.425, side: 1.55, bottom: 1.689, top: 1.449, halfL: L / 2 }),
};