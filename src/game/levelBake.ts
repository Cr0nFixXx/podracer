// ===== Coarser versions of a mesh, the part that runs in the workers (2026-12-30, issue #33) =====
// A version is nothing but another list of triangles over the SAME corners: no new points, no new memory for them, and the open edge of a piece stays
// where it is – a wall made of pieces shows no gap, whichever version its neighbour is drawn in. Each version may leave the original by a fixed
// distance in metres. Which one is good enough is then a question of how far away it stands (meshLevels.ts).
import { MeshoptSimplifier } from 'three/examples/jsm/libs/meshopt_simplifier.module.js';

/** how far a version may leave the original, metres */
export const LEVEL_ERRORS = [0.03, 0.1, 0.3, 0.9, 2.7] as const;
/** What a corner carries besides its place (normal, colour, weights of the materials) counts as well: a full step of any of them like this many metres. */
const CARRY = 0.35;

export interface LevelJob { pos: Float32Array; /** `stride` numbers a corner */ carry: Float32Array | null; stride: number; idx: Uint32Array; /** the largest scale the mesh is drawn at */ scale: number; /** a piece of something larger: its open edge has to stay where it is */ piece: boolean }
/** `idx`: the versions one behind the other, the original first · `steps`: start, count and error (m) of each */
export interface LevelList { idx: Uint32Array; steps: number[] }
const S = MeshoptSimplifier;

export async function bakeLevels({ pos, carry, stride, idx, scale, piece }: LevelJob): Promise<LevelList> {
  await S.ready;
  const lists: Uint32Array[] = [idx], errors = [0], extent = S.getScale(pos, 3), flags = piece ? ['LockBorder', 'ErrorAbsolute'] as const : ['ErrorAbsolute', 'Prune', 'Permissive'] as const, weight = CARRY / Math.max(extent * scale, 0.5); let from = idx;
  // (what stands by itself is made of many small parts with a seam at every edge: there corners may join across a seam, and a part smaller than the
  //  error may go. Kept like a piece of a wall, a house of 9000 triangles never got below 6000)
  for (const e of LEVEL_ERRORS) {
    const [next] = (carry ? S.simplifyWithAttributes(from, pos, 3, carry, stride, new Array(stride).fill(weight), null, 36, e / scale, [...flags])
      : S.simplify(from, pos, 3, 36, e / scale, [...flags]));
    if (next.length > from.length * 0.6 || next.length < 36) continue; // (not worth a version of its own: every list costs memory on the card. The next one starts from the same list)
    lists.push(next); errors.push(e); from = next;
  }
  let n = 0; for (const l of lists) n += l.length; const all = new Uint32Array(n), steps: number[] = []; let at = 0;
  lists.forEach((l, k) => { all.set(l, at); steps.push(at, l.length, errors[k]); at += l.length; });
  return { idx: all, steps };
}
