// ===== Wie weit ist das Land neben der Strecke befliegbar? (2OD, 30.12.2026, Issue #39) =====
// Misst mit `measureLand` aus dem Spiel und nennt je Seite, woran das offene Land endet. Mit `liste` kommen die Zeilen fuer `TrackDef.free` dazu.
//   npx esbuild tools/ci/seitenland.ts --bundle --platform=node --format=esm --outfile=tools/ci/out/seitenland.mjs --log-level=error
//   node tools/ci/out/seitenland.mjs jungle [liste]
import { courseBlocks } from '../../src/game/courses';
import { THEMES, TRACKS } from '../../src/game/data';
import { APRON_ROW, measureLand, riverProbe, type Apron, type EndReason, type LandProbe } from '../../src/game/openLand';
import { riverRows } from '../../src/game/river';
import { makeTerrainField, terrainCell } from '../../src/game/terrain';
import { buildTrack, type TrackData } from '../../src/game/trackBuilder';

/** Das Land einer Strecke, wie das Spiel es misst (ohne Erosion: die aendert neben der Piste nur Zentimeter) */
export function probeOf(td: TrackData, all = false): LandProbe {
  const f = makeTerrainField(td, THEMES[td.def.theme], terrainCell(3), false), places = courseBlocks(td);
  return { height: f.heightAt, water: riverProbe(f.canyon ? riverRows(td, f.canyon, f.heightAt) : [], td.main.samples), blocked: (x, z) => places.some(p => (p.x - x) ** 2 + (p.z - z) ** 2 < (p.r + 2) ** 2), all };
}
export const openShare = (A: [Apron, Apron], m: number) => A.map(a => a.reach.filter(v => v >= m).length / a.reach.length) as [number, number];

if (process.argv[1]?.endsWith('seitenland.mjs')) for (const id of (process.argv[2] ?? 'jungle').split(',')) {
  const def = TRACKS.find(t => t.id === id); if (!def) { console.log(`${id}: unbekannt`); continue; }
  const list = process.argv[3] === 'liste', td = buildTrack(def), S = td.main.samples, probe = probeOf(td, list), why: [EndReason[], EndReason[]] = [[], []], t0 = performance.now(), A = measureLand(td, probe, why), ms = performance.now() - t0;
  console.log(`${id}: ${S.length} Stuetzstellen, ${(S[S.length - 1].s / 1000).toFixed(1)} km, gemessen in ${ms.toFixed(0)} ms, Seen ${S.filter(s => s.lake).length}, Kunstbelag ${S.filter(s => !(s.surf > 0)).length}`);
  for (const k of [0, 1]) {
    const reach = A[k].reach, part = (m: number) => (100 * openShare(A, m)[k]).toFixed(0), n = new Map<string, number>(); for (const w of why[k]) n.set(w, (n.get(w) ?? 0) + 1);
    let mean = 0, wet = 0, cells = 0; for (const v of reach) mean += v / reach.length; A[k].wet.forEach((w, i) => { const w24 = A[k].wet.length / A[k].rows, r = Math.floor(i / w24), c = i % w24; if (c * 4 <= reach[Math.min(reach.length - 1, r * APRON_ROW)] && c) { cells++; wet += w; } });
    console.log(`  ${k ? 'rechts' : 'links '}: offen ${part(0.1)} %, ab 20 m ${part(20)} %, ab 40 m ${part(40)} %, ab 60 m ${part(60)} %, im Mittel ${mean.toFixed(0)} m, davon Wasser ${(100 * wet / Math.max(1, cells)).toFixed(0)} % | Ende: ${[...n].sort((a, b) => b[1] - a[1]).map(([w, c]) => `${w} ${(100 * c / why[k].length).toFixed(0)} %`).join(', ')}`);
    if (list) { const out: string[] = []; for (let i = 0; i < reach.length;) { if (reach[i] <= 0) { i++; continue; } let e = i, top = 0; while (e < reach.length && reach[e] > 0) top = Math.max(top, reach[e++]); if (top >= 14 && e - i >= 40) out.push(`[${(i / S.length).toFixed(4)}, ${((e - 1) / S.length).toFixed(4)}, ${k ? 1 : -1}]`); i = e; } console.log(`      ${out.join(', ')},`); }
  }
}
