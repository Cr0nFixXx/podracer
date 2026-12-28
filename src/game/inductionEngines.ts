// Two purpose-built drive trains. Geometry stays on the model's own axis, +Z forward.

import type { EngineExtent, EngineSpec } from './podParts';

export const inductionExtents: Record<'carapace' | 'induction', (s: EngineSpec) => EngineExtent> = {
  carapace: () => ({coll:1.468,side:1.721,bottom:1.562,top:1.532,halfL:3.7}),
  induction: () => ({coll:1.089,side:1.214,bottom:1.218,top:1.148,halfL:4.716}),
};