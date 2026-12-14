import { mulberry32, type TrackData } from './trackBuilder';
import type { TerrainField } from './terrain';

export type Industry = 'wheel' | 'derrick' | 'crane' | 'smelter' | 'breaker' | 'heap' | 'belt' | 'crusher' | 'stern';
export interface Footprint { x: number; z: number; r: number }
export interface Works extends Footprint {
  kind: Industry; y: number; yaw: number; scale: number; seed: number; top: number;
}

// Radius includes the complete working sweep, so even the moving magnet and
// the buckets of the reclaimer stay outside every road on every elevation.
const extents: Record<Industry, [number, number]> = {
  wheel: [65, 78], derrick: [29, 84], crane: [55, 92], smelter: [41, 105],
  breaker: [39, 34], heap: [16, 15], belt: [59, 46], crusher: [19, 45], stern: [29, 38],
};

export function gazzaSites(td: TrackData, field: TerrainField, detail: number, taken: Footprint[] = []) {
  const sites: Works[] = [];
  if (td.def.theme !== 'gazza') return sites;
  const pit = td.main.closed;
  const cycle: Industry[] = pit
    ? ['wheel', 'belt', 'derrick', 'wheel', 'smelter', 'derrick', 'crane', 'belt', 'breaker']
    : ['crane', 'smelter', 'breaker', 'crane', 'belt', 'breaker', 'smelter', 'wheel', 'derrick'];
  const seed = td.N * 353;
  const random = mulberry32(seed);
  const track = td.main.samples;
  // Large silhouettes first. The second pass inserts the close junk piles in
  // the spaces left between industrial yards. Never bury a junction sign.
  const place = (index: number, kind: Industry, side: number, skyline: boolean) => {
    const [r0, roof] = extents[kind];
    const scale = (skyline ? 1.46 : 0.73) + random() * (skyline ? 0.79 : 0.44);
    const r = r0 * scale;
    for (let n = 0; n < 14; n++) {
      const i = index + Math.floor(n / 2) * (n % 2 ? 9 : -9);
      const q = track[i];
      if (!q || q.roof > 0 || q.openL || q.openR || q.gap || q.underpass || q.bridge || i < 90) continue;
      const sd = n < 8 ? side : -side;
      const cliff = sd > 0 ? q.hR : q.hL;
      if (cliff > 7 && !skyline) continue;
      const near = kind === 'heap' || kind === 'crusher' || kind === 'stern';
      const d = sd * (q.hw + r + (skyline ? 127 + random() * 230 : 8 + random() * (near ? 27 : 86)));
      const x = q.x + q.rx * d, z = q.z + q.rz * d;
      const meets = (f: Footprint) => (x - f.x) ** 2 + (z - f.z) ** 2 < (r + f.r + 4) ** 2;
      if (!field.roadClear(x, z, r, 9) || sites.some(meets) || taken.some(meets)) continue;
      const h = field.heightAt, b = r * 0.48;
      const heights = [h(x, z), h(x + b, z), h(x - b, z), h(x, z + b), h(x, z - b)];
      const lo = Math.min(...heights), hi = Math.max(...heights);
      if (hi - lo > Math.min(0.49 * roof, 21) * scale || (!skyline && (lo < q.y - roof * scale * 0.57 || hi > q.y + 19))) continue;
      const yaw = Math.atan2(-q.tz, q.tx) + (sd > 0 ? Math.PI : 0) + (random() - 0.5) * (kind === 'stern' ? 1.48 : 0.83);
      sites.push({ kind, x, z, y: hi - 0.7 * scale, r, yaw, seed: Math.floor(random() * 1e7), scale, top: hi + roof * scale });
      return;
    }
  };
  let cursor = 0;
  for (let i = 132; i < td.N - 48; i += 104 + Math.floor(random() * 58)) {
    const sd = cursor % 2 === 0 ? -1 : 1;
    place(i, cycle[cursor % cycle.length], sd, false);
    if (cursor % 3 === 0) place(i + 32, cycle[(cursor + 4) % cycle.length], -sd, true);
    cursor++;
  }
  // The spiral borders an active quarry. The last half of the sprint runs
  // through the breaker docks, with ship sections waiting to be stripped.
  for (let i = pit ? 171 : Math.floor(td.N * 0.47); i < td.N - 25; i += pit ? 228 : i > td.N * 0.84 ? 48 : 149) {
    place(i, pit ? 'crusher' : 'stern', random() < 0.5 ? -1 : 1, false);
  }
  const cadence = Math.round((pit ? 57 : 39) / Math.max(0.56, Math.min(1.34, detail)));
  for (let i = 93; i < td.N - 44; i += cadence) place(i, 'heap', random() > 0.5 ? 1 : -1, false);
  return sites;
}