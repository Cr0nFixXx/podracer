// what lies about on every track, by cause (plan step 2D)
import { TRACKS, THEMES } from '../../src/game/data';
import { buildTrack } from '../../src/game/trackBuilder';
import { makeTerrainField, terrainCell } from '../../src/game/terrain';
import { ambienceSpots } from '../../src/game/ambience';
import { litterSpots, type LitterStore } from '../../src/game/litter';
const only = process.env.TRACK;
for (const t of TRACKS) {
  if (only && t.id !== only) continue;
  const td = buildTrack(t), f = makeTerrainField(td, THEMES[t.theme], terrainCell(2), !process.env.FLAT), am = ambienceSpots(td, f.heightAt, 1.6, 5381 + td.N, []), T = THEMES[t.theme].terrain;
  const sea = T === 'ocean' ? td.seaY ?? f.avgY - 26 : T === 'jungle' || t.theme === 'ice' ? Math.min(f.avgY - 12, td.bounds.minY - 12) : -1e9, s0 = td.main.samples[td.startIdx];
  const stores: LitterStore[] = [...am.sites.map(a => ({ x: a.x, z: a.z, r: a.r, kind: 'camp' as const })), ...[-1, 1].map(k => ({ x: s0.x + s0.rx * k * (s0.hw + 14), z: s0.z + s0.rz * k * (s0.hw + 14), r: 5, kind: 'pit' as const }))], t0 = performance.now();
  const l = litterSpots(td, { land: f.heightAt, clear: f.roadClear, sea }, 9241 + td.N, stores, 1.2), ms = performance.now() - t0, c: Record<string, number> = {}, r = [0, 0, 0]; for (const q of l) { c[q.cause] = (c[q.cause] ?? 0) + 1; r[q.ring]++; }
  console.log(`${t.id.padEnd(12)} ${String(l.length).padStart(5)} Stück | ${Object.entries(c).map(([k, v]) => `${k} ${v}`).join(', ').padEnd(48)} | Ringe ${r.join('/')} | ${Math.round(ms)} ms`);
}
