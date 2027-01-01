// ===== The underside of natural ground at a fork (2NZ, 2027-01-01, rest of 2NY) =====
// Sand, snow and rock on the road are a sheet that is only drawn from above. Beside the road an embankment closes it off, but not where a fork is open:
// there the embankment would stand across the mouth. If the other road lies lower, one looked through the gap at tents, peaks and sky behind the road
// (Heulerschlucht, path 3: 8.5 % of the picture). Here the road gets a body of rock at those places: two flanks and a belly, 85 cm thick. It is the sheet
// of the cliffs, so it is merged with them and costs no draw call of its own.
import * as THREE from 'three/webgpu';
import type { Sample } from './trackBuilder';

/** how thick the road is there, in metres. Ruts and footprints go down by less than half of it, so nothing of it ever shows from above */
export const BELLY = 0.85;

/** Natural ground whose embankment is missing on one side because a fork opens there. (`stream`: a bank, not a fork. Water reaches beyond the edge of the road.) */
const solidGround = (s: Sample): boolean => s.surf > 0 && !s.gap && !s.bridge && !s.lake;
export const needsBelly = (s: Sample): boolean => solidGround(s) && ((!!s.openL && s.stream?.side !== -1) || (!!s.openR && s.stream?.side !== 1));

/** The strip of ground beside the road on one side (-1 left, 1 right): its width, whether its outer edge hangs over lower land, its height `d` metres beside the road. */
export type Rim = (s: Sample, side: -1 | 1) => { w: number; hangs: boolean; y: (d: number) => number } | null;

/** corners of one row: left edge, left foot of the flank, six points of the belly from left to right, right foot of the flank, right edge. Flank and belly share
 *  no corner, so the edge between them stays sharp. */
export const ROW = 10;

/** The body below the samples `idxs` of a path, or null where there is nothing to close. Two rows more at either end, so it runs in behind the embankment.
 *  With `rim` it reaches to the outer edge of the strips beside the road: in the arena those hang over the lower road, the embankment stands further in. */
export function roadBelly(S: readonly Sample[], idxs: readonly number[], rim?: Rim): THREE.BufferGeometry | null {
  const n = idxs.length, on = new Uint8Array(n), hangs = (s: Sample): boolean => !!rim && solidGround(s) && (!!rim(s, -1)?.hangs || !!rim(s, 1)?.hangs);
  for (let k = 0; k < n; k++) if (needsBelly(S[idxs[k]]) || hangs(S[idxs[k]])) for (let j = Math.max(0, k - 2); j <= Math.min(n - 1, k + 2); j++) if (solidGround(S[idxs[j]])) on[j] = 1;
  const pos: number[] = [], uv: number[] = [], idx: number[] = []; let way = 0, prev = -1;
  const quad = (a: number, b: number, c: number, d: number): void => { idx.push(a, b, c, c, b, d); };
  for (let k = 0; k < n; k++) {
    const s = S[idxs[k]]; if (k) { const p = S[idxs[k - 1]]; way += Math.hypot(s.x - p.x, s.z - p.z); }
    if (!on[k]) { prev = -1; continue; }
    const at = pos.length / 3, point = (lat: number, y: number, v: number): void => { pos.push(s.x + s.rx * lat, y, s.z + s.rz * lat); uv.push(way / 18, v / 18); };
    // the underside follows the ground at every one of its points: a straight one would come out of the road where the strips rise towards a wall
    const half = ([-1, 1] as const).map(side => { const r = rim?.(s, side), w = Math.max(0, r?.w ?? 0), road = s.y + s.ramp - side * s.hw * s.bank; return [w, w * 0.6, 0].map(d => ({ lat: side * (s.hw + d), y: (d > 0 ? r!.y(d) : road) - 0.02 })); }), [l, r] = half, lf = l[0].lat + 0.3, rf = r[0].lat - 0.3;
    point(l[0].lat, l[0].y, 0); point(lf, l[0].y - BELLY, BELLY);
    for (const q of [l[0], l[1], l[2], r[2], r[1], r[0]]) { const lat = Math.max(lf, Math.min(rf, q.lat)); point(lat, q.y - BELLY, BELLY + lat - lf); }
    point(rf, r[0].y - BELLY, BELLY); point(r[0].lat, r[0].y, 0);
    if (prev >= 0) { quad(prev, at, prev + 1, at + 1); for (let j = 2; j < 7; j++) quad(prev + j, at + j, prev + j + 1, at + j + 1); quad(prev + 8, at + 8, prev + 9, at + 9); }
    // the ends are closed as well: beside a jump one looks straight at the cut
    if (prev < 0 || k === n - 1 || !on[k + 1]) { const c = pos.length / 3; point(l[0].lat, l[0].y, 0); point(r[0].lat, r[0].y, 0); point(lf, l[0].y - BELLY, BELLY); point(rf, r[0].y - BELLY, BELLY); if (prev < 0) quad(c, c + 2, c + 1, c + 3); else quad(c, c + 1, c + 2, c + 3); }
    prev = at;
  }
  if (!idx.length) return null;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
