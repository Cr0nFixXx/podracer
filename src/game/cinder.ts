// Cinder CX-32: the CODEX viewer's axial engine, in native race coordinates.
// The old forward axis was -X. Keep the station spacing, with z = -x - 2.89.

import type { EngineExtent } from './podParts';

export function axialExtent(): EngineExtent {
  return { coll:1.419, side:1.531, bottom:1.78, top:1.414, halfL:3.6 };
}