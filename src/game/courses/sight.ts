// ===== What a driver sees beside the road (2026-12-31, issue #48) =====
// Used twice: `settleLand` closes stretches of a mountain track where nothing at all is in view, tools/ci/sicht.ts measures the result.
import type { Path } from '../trackBuilder';

export interface Thing { x: number; z: number; /** ground it stands on */ y: number; /** metres */ high: number; wide: number; part: string }
/** From this many lines of a 720-line screen on a thing counts as seen: a hut of 6 m at 130 m. */
export const SEEN = 28;
/** The chase camera: behind the pod and above the road, metres · how far it looks · tangent of half its field of view, upright and across. */
const BACK = 9, EYE = 5, FAR = 290, NEAR = 24, UP = Math.tan(Math.PI / 6), ACROSS = UP * 16 / 9 * 0.86; // (what only brushes the rim of the picture is gone before one has seen it: the first count took it in and was too kind)

/** Lines on the screen that `t` covers for a driver at sample `i`, 0 = out of the picture or behind the land. */
export function linesOf(road: Path, i: number, t: Thing, heightAt: (x: number, z: number) => number): number {
  const S = road.samples, N = S.length, at = (k: number) => S[road.closed ? ((k % N) + N) % N : Math.max(0, Math.min(N - 1, k))], s = at(i), a = at(i + 22);
  let dx = a.x - s.x, dz = a.z - s.z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
  const ex = s.x - dx * BACK, ez = s.z - dz * BACK, ey = s.y + s.ramp + EYE, x = t.x - ex, z = t.z - ez, deep = x * dx + z * dz; if (deep < NEAR || deep > FAR) return 0;
  if (Math.abs(x * dz - z * dx) > deep * ACROSS) return 0;
  // the land in between: how much of the thing stands above it
  let low = t.y; const far = Math.hypot(x, z);
  for (let k = 1; k < 16; k++) { const u = k / 16, d = far * u; if (d > far - t.wide * 0.6 - 1) break; const h = heightAt(ex + x * u, ez + z * u); low = Math.max(low, ey + (h - ey) / u); if (low >= t.y + t.high) return 0; }
  return (t.y + t.high - low) / deep / UP * 360;
}

/** the largest thing in view of a driver at sample `i` */
export function sightOf(road: Path, i: number, things: readonly Thing[], heightAt: (x: number, z: number) => number): { best: number; part: string; count: number } {
  let best = 0, part = '', count = 0; const s = road.samples[((i % road.samples.length) + road.samples.length) % road.samples.length];
  for (const t of things) { if ((t.x - s.x) ** 2 + (t.z - s.z) ** 2 > (FAR + 20) ** 2) continue; const v = linesOf(road, i, t, heightAt); if (v >= SEEN) count++; if (v > best) { best = v; part = t.part; } }
  return { best, part, count };
}
