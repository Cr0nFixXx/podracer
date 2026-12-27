import type { Sample, TrackData } from './trackBuilder';

/** metres of air between such rock and the lowest edge of the road above it · metres beside that road the rock keeps down as well (pipes and brackets hang there) */
export const LID = { room: 2.4, side: 4.8, over: 8 };

/** The wall of a canyon leans back with its height, 24 m at 40 m. Where another road runs there, higher than the canyon, the wall lay on top of it: a
 *  hill across the high road of the Methan-Derby (seen 2026-12-27). Asked for a cross-section of a road; the answer tells how high rock may stand at
 *  a place, or is null when no other road comes near. A roofed road does not count, it has its own shell in the rock. */
export function wallLid(td: TrackData): (path: number, i: number, s: Sample, side?: number) => ((x: number, z: number) => number) | null {
  const cell = 48, grid = new Map<number, { p: number; i: number; s: Sample }[]>(), key = (x: number, z: number) => Math.floor(x / cell) * 100003 + Math.floor(z / cell);
  td.paths.forEach((p, k) => { for (let i = 0; i < p.samples.length; i += 2) { const s = p.samples[i]; if (s.roof > 0 || s.gap) continue; const q = key(s.x, s.z), a = grid.get(q); if (a) a.push({ p: k, i, s }); else grid.set(q, [{ p: k, i, s }]); } });
  return (path, i, s, side = LID.side) => {
    const near: Sample[] = [], own = s.y + s.ramp + LID.over, n = td.paths[path].samples.length, reach = s.hw + 30 + side;
    for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (const q of grid.get(key(s.x + a * cell, s.z + b * cell)) ?? []) {
      if (q.s.y + q.s.ramp < own || (q.p === path && Math.min(Math.abs(q.i - i), n - Math.abs(q.i - i)) < 90)) continue;
      if ((q.s.x - s.x) ** 2 + (q.s.z - s.z) ** 2 < (reach + q.s.hw) ** 2) near.push(q.s);
    }
    if (!near.length) return null;
    return (x, z) => { let low = Infinity; for (const o of near) { const r = o.hw + side; if ((x - o.x) ** 2 + (z - o.z) ** 2 < r * r) low = Math.min(low, o.y + o.ramp - Math.abs(o.bank) * o.hw - LID.room); } return low; };
  };
}

/** The hood over an underpass: rock from foot to foot, level across the road below. That road may be banked, the hood tilts with it and stood up to 11 m
 *  higher at one side: there it covered the road above (the hill of the Methan-Derby). `lat` and the answer as `put` in `buildTunnel` takes them. */
export const HOOD_SIDE = 12;
export function underLid(cap: ((x: number, z: number) => number) | null, s: Sample, lat: number, y: number): number { return cap ? Math.min(y, cap(s.x + s.rx * lat, s.z + s.rz * lat) - (s.y + s.ramp - lat * s.bank)) : y; }
