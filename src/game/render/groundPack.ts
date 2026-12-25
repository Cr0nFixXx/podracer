// ===== Occlusion and contact shadow in one number (2026-12-25) =====
// With the scattered light (SSGI) the lit pass needs three things from the pre-pass: a colour, the occlusion and the contact shadow. As
// two textures they took the ground of a world from 16 to 17 textures per shader stage. WebGPU allows 16 and drops the whole material
// then: the country beside the road was gone. Now the colour fills rgb of ONE half-float texture and the other two share its alpha.
// A half float holds every whole number up to 2048 exactly: 64 steps of occlusion times 32 steps of shadow use 0 … 2047.
export const OCC_STEPS = 63, SUN_STEPS = 31, SUN_ROOM = SUN_STEPS + 1;

const step = (v: number, n: number, dither: number) => Math.min(n, Math.floor(Math.min(1, Math.max(0, v)) * n + dither));
/** `dither` 0 … 1 (exclusive) decides which of the two neighbouring steps is taken; TRAA averages them */
export function packGround(occlusion: number, sun: number, dither = 0.5): number { return step(occlusion, OCC_STEPS, dither) * SUN_ROOM + step(sun, SUN_STEPS, dither); }
export function unpackGround(a: number): [occlusion: number, sun: number] { const o = Math.floor(a / SUN_ROOM); return [o / OCC_STEPS, (a - o * SUN_ROOM) / SUN_STEPS]; }
