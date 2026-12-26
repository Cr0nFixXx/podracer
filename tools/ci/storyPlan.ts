// Where the story places stand, one line per track (plan step 2D): npx esbuild tools/ci/storyPlan.ts --bundle --platform=node --format=esm --outfile=tools/ci/out/storyPlan.mjs && node tools/ci/out/storyPlan.mjs
import { TRACKS, THEMES } from '../../src/game/data';
import { buildTrack, DS } from '../../src/game/trackBuilder';
import { makeTerrainField, terrainCell } from '../../src/game/terrain';
import { ambienceSpots } from '../../src/game/ambience';
import { prisonSpots } from '../../src/game/prison';
import { storySites, eyeCatchers, bareStretches } from '../../src/game/storySites';
const only = process.env.TRACK;
for (const t of TRACKS) {
  if (only && t.id !== only) continue;
  const td = buildTrack(t), f = makeTerrainField(td, THEMES[t.theme], terrainCell(+(process.env.GEO ?? 3)), !process.env.FLAT), taken: { x: number; z: number; r: number }[] = [];
  const pr = t.theme === 'oovo' ? prisonSpots(td, f.heightAt, 1.6, 4711 + td.N, taken, true) : null; if (pr) for (const q of pr.towers) taken.push({ x: q.x, z: q.z, r: 7 });
  const am = ambienceSpots(td, f.heightAt, +(process.env.DETAIL ?? 1.6), 5381 + td.N, taken); for (const a of am.sites) taken.push(a);
  const marks = eyeCatchers(td, am.sites, pr?.towers ?? []), why: Record<string, number> = {}, t0 = performance.now();
  const sites = storySites(td, { land: f.heightAt, clear: f.roadClear, sea: td.seaY ?? -1e9 }, 7331 + td.N, marks, taken, why), ms = performance.now() - t0;
  const rest = bareStretches(td, [...marks, ...sites.map(s => s.i)]), c: Record<string, number> = {}; for (const s of sites) c[s.kind] = (c[s.kind] ?? 0) + 1;
  console.log(`${t.id.padEnd(12)} vorher ${String(bareStretches(td, marks).length).padStart(2)}  Orte ${String(sites.length).padStart(2)}  offen ${rest.length} ${rest.map(([a, b]) => `${a}-${b}=${(b - a) * DS}m`).join(' ')} | ${Object.entries(c).map(([k, v]) => `${k} ${v}`).join(', ')} | ${Math.round(ms)} ms | ${process.env.WHY ? JSON.stringify(why) : ''}`);
}
