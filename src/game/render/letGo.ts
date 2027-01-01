// ===== After a race: what Three.js still holds on to (plan step 4D, 2027-01-01) =====
// Its global nodes serve every renderer, and each remembers what it was last asked about until the next picture: `modelWorldMatrix` the object drawn last, and with it
// the whole course that object hangs in, `toneMappingExposure` the renderer. In the menu nothing is drawn. So a finished race stayed in memory until the next one was on
// the screen, and while that one loaded there were two (found with a heap snapshot, `tools/harness/halter.mjs`).
import type * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';

/** what the nodes of Three.js call the thing they look at now, and the field that says it was given to them for good */
const LOOKS: readonly [string, string | null][] = [['object3d', null], ['reference', 'object'], ['reference', 'renderer'], ['reference', 'material'], ['reference', 'userData']];

/** Lets go of it. Every one of these nodes is told its object anew before it is read, so a stage that is still drawing loses nothing. Returns how many held something. */
export function letGo(): number {
  let n = 0;
  for (const node of Object.values(TSL) as unknown as (Record<string, unknown> | null)[]) {
    if (!node || typeof node !== 'object' || node.isNode !== true) continue;
    // (`ModelNode` looks at whatever is drawn, its parent class at the object it was given: only the first is global)
    for (const [field, given] of LOOKS) if (node[field] && (given ? given in node && node[given] === null : true)) { node[field] = null; n++; }
  }
  return n;
}

const TIES = ['geometry', 'material', 'instanceMatrix', 'instanceColor'] as const;
/** A course that is over falls apart: no object leads to the next one, to its corners or to its shaders any more. Besides the nodes above some fifteen places of Three.js keep one light, one pass or one
 *  quad of it, each was enough to keep all of it. Corners and materials that serve the next race too are not touched, only the way to them. For a scene nobody draws any more, and nobody is still building. */
export function takeApart(scene: THREE.Object3D): number {
  const all: THREE.Object3D[] = []; scene.traverse(o => { all.push(o); });
  for (const o of all) { o.parent = null; o.children = []; const q = o as unknown as Record<string, unknown>; for (const k of TIES) if (q[k]) q[k] = null; }
  return all.length;
}
