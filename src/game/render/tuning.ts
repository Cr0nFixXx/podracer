// ===== Settings that reach into the shaders at once (plan step 1O) =====
// One number each, shared by every material of a race. 1 = as designed. Set by the game from the graphics settings, read by the next chain.
import { uniform } from 'three/tsl';
import type { GfxSettings } from '../settings';

type Num = { value: number };
const num = (): Num => uniform(1) as unknown as Num;
export const TUNE = { /** water in the hollows of a wet ground */ puddles: num(), /** streaks and grime on rock */ grime: num(), /** width of the soft rim of sun shadows */ shadowSoft: num(),
  /** how far from the eye fine relief of rock and ground is still drawn, times the designed distance */ reach: num(), /** number of the picture, 0 … 63, for patterns TRAA averages; stands still without it */ tick: num() };
/** Fine relief faded out fifty metres ahead whatever the level: on a large screen it seemed to load right in front of the pod (issue #60). It follows „LOD-Distanz“ now,
 *  a little more than that: 1 on „Hoch“, 2.6 on „Ultra“ and „Extrem“. What is finer than a pixel fades by itself (`fwidth` in the materials). */
export const detailReach = (lodBias: number): number => Math.max(0.7, Math.min(2.7, lodBias ** 1.4));
export function applyTuning(g: GfxSettings) { TUNE.puddles.value = g.puddles ?? 1; TUNE.grime.value = g.weathering ?? 1; TUNE.shadowSoft.value = g.shadowSoft ?? 1; TUNE.reach.value = detailReach(g.lodBias ?? 1); }
