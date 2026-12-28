
import type { EngineExtent, EngineSpec } from './podParts';

export const foundryExtents: Record<'cryofan' | 'triad' | 'gyre', (s: EngineSpec) => EngineExtent> = {
  cryofan: ({ L }) => ({ coll: 1.434, side: 1.683, bottom: 1.383, top: 1.28, halfL: L/2 }),
  triad: ({ L }) => ({ coll: 1.261, side: 1.49, bottom: 1.107, top: 1.511, halfL: L/2 }),
  gyre: ({ L }) => ({ coll: 1.291, side: 1.418, bottom: 1.714, top: 1.01, halfL: L/2 }),
};