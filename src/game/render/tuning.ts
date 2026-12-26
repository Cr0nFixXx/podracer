// ===== Settings that reach into the shaders at once (plan step 1O) =====
// One number each, shared by every material of a race. 1 = as designed. Set by the game from the graphics settings, read by the next chain.
import { uniform } from 'three/tsl';
import type { GfxSettings } from '../settings';

type Num = { value: number };
const num = (): Num => uniform(1) as unknown as Num;
export const TUNE = { /** water in the hollows of a wet ground */ puddles: num(), /** streaks and grime on rock */ grime: num(), /** width of the soft rim of sun shadows */ shadowSoft: num() };
export function applyTuning(g: GfxSettings) { TUNE.puddles.value = g.puddles ?? 1; TUNE.grime.value = g.weathering ?? 1; TUNE.shadowSoft.value = g.shadowSoft ?? 1; }
