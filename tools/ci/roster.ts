// The 11 pods of a CI run (tools/ci/sim.ts).
import { PODS, type PodDef } from '../../src/game/data';

/** Grid of track number `track`: keep the original reference driver on each track.
 *  routeRun compares speeds at the forks using slot zero. Changing that driver
 *  when the roster grows would change the experiment as well as the field.
 *  The following ten grid slots rotate through the entire current field.
 *  `old` = the Session 19 grid (first ten pods + the first one again) for A/B runs against the old table. */
export function ciRoster(track: number, old = false): PodDef[] {
  const out: PodDef[] = [];
  const lead = (track * 3) % 14;
  for (let g = 0; g < 11; g++) out.push(old ? PODS[g % 10] : PODS[(g + lead) % PODS.length]);
  return out;
}
