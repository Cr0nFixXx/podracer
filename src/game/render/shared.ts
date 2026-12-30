// ===== Uniforms that are the same for every object (plan step 4B, 30.12.2026, Issue #33) =====
// `uniform()` of three.js puts its value into the buffer of EVERY object that uses the material. Time, wetness, the matrices of the shadow
// boxes: on the Boonta-Kessel that made 1,365 buffer writes and 35,000 comparisons per picture for values all objects agree on, and the
// processor is what the frame rate hangs on. Made here they live in the buffer of the pass and are written once per pass.
// Use these two everywhere instead of the ones of three/tsl. A value that differs from object to object has to come from `onObjectUpdate`
// (it then goes back into the object's own buffer); never change such a value in `onBeforeRender`.
import * as TSLmod from 'three/tsl';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

const share = (n: N): N => {
  n.setGroup(TSL.renderGroup); const own = n.onObjectUpdate;
  n.onObjectUpdate = (f: unknown) => { n.setGroup(TSL.objectGroup); return own.call(n, f); };
  return n;
};
export const uniform = (...a: unknown[]): N => share(TSL.uniform(...a));
export const uniformArray = (...a: unknown[]): N => share(TSL.uniformArray(...a));
