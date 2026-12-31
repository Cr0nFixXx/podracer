// What does a driver see of the buildings beside the road? (2026-12-31, issue #48: "a few deco assets are missing")
//
// Both tracks of Ando Prime had more than 220 buildings and still looked bare from the seat: they stood behind swells of the land, down in an
// abyss, or so far out that they were a few pixels high. A list of places cannot show that, a picture shows one spot. This walks the whole course:
// eye of the chase camera, its field of view, the land in between, height of every thing on a screen of 720 lines.
//
//   npx esbuild tools/ci/sicht.ts --bundle --platform=node --format=esm --outfile=tools/ci/out/sicht.mjs --log-level=error
//   node tools/ci/out/sicht.mjs frost howler          share of the open road with something to see, the longest bare stretches
import { TRACKS, THEMES } from '../../src/game/data';
import { buildTrack } from '../../src/game/trackBuilder';
import { makeTerrainField } from '../../src/game/terrain';
import { landOf, settleLand } from '../../src/game/courses/tatooine';
import { loadKit, kitPart } from '../../src/game/kits';
import { sightOf, SEEN } from '../../src/game/courses/sight';
import { berthsOf, onTide } from '../../src/game/courses/tide';

await loadKit(); await loadKit('aquilaris'); // (OHNE=1: the floating town of Aquilaris without its quarters on pillars)
for (const id of process.argv.slice(2).length ? process.argv.slice(2) : ['frost', 'howler']) {
  const td = buildTrack(TRACKS.find(t => t.id === id)!), f = makeTerrainField(td, THEMES[td.def.theme], 7, false), S = td.main.samples, N = S.length;
  settleLand(td, f.heightAt, f.edgeDist);
  const things = onTide(td) ? berthsOf(td, f.heightAt, f.edgeDist).filter(b => !process.env.OHNE || !b.up).map(b => { const K = kitPart(b.part)!; return { x: b.x, z: b.z, y: b.y, high: K.size.y * b.k, wide: 2 * Math.max(K.size.x, K.size.z) * b.k, part: b.part }; }) : landOf(td).flatMap(s => { const K = kitPart(s.part); return K ? [{ x: s.x, z: s.z, y: s.y ?? s.floor ?? f.heightAt(s.x, s.z), high: K.size.y * s.k, wide: 2 * Math.max(K.size.x, K.size.z) * s.k, part: s.part }] : []; });
  let open = 0, seen = 0, bare = 0; const gaps: [number, number][] = [], used = new Map<string, number>();
  for (let i = 0; i < N; i += 8) {
    const s = S[i]; if (s.roof > 0 || s.gap || s.zeroG) { if (bare) gaps.push([i - bare * 8, bare * 16]); bare = 0; continue; } open++;
    const v = sightOf(td.main, i, things, f.heightAt); if (v.best >= SEEN) { seen++; used.set(v.part, (used.get(v.part) ?? 0) + 1); if (bare) gaps.push([i - bare * 8, bare * 16]); bare = 0; } else bare++;
  }
  if (bare) gaps.push([N - bare * 8, bare * 16]);
  gaps.sort((a, b) => b[1] - a[1]);
  console.log(`${id}: ${things.length} Bauten, auf ${(seen / open * 100).toFixed(0)} % der offenen Strecke ist etwas ab ${SEEN} Bildzeilen Höhe zu sehen`);
  console.log(`  längste leere Stücke: ${gaps.slice(0, 12).map(([i, m]) => `${(i / N * 100).toFixed(1)} % ${m} m`).join(' · ')}`);
  if (process.env.BLICKE) { const v = Array.from({ length: Math.floor(N / 8) }, (_, k) => ({ i: k * 8, ...sightOf(td.main, k * 8, things, f.heightAt) })).filter(q => process.env.BLICKE!.split(',').includes(q.part) && !(S[q.i].roof > 0)).sort((a, b) => b.best - a.best), pick: typeof v = []; for (const q of v) if (pick.length < 10 && pick.every(p => Math.abs(p.i - q.i) > 140 && p.part !== q.part)) pick.push(q); console.log(`  Blicke: ${pick.map(q => `c@${(q.i / N * 100).toFixed(1)} ${q.part} ${q.best.toFixed(0)}`).join(' · ')}`); }
  console.log(`  am häufigsten im Blick: ${[...used].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([p, n]) => `${p} ${n}`).join(' · ')}`);
}
