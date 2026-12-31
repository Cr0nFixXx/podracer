// Wo passt ein neuer Erzählort hin? (2OE, 31.12.2026) `eben.ts` misst nur das Land. Hier gelten dazu die Regeln, mit denen die Strecke ihre Bauten setzt:
// ruhiges Stück (kein Tunnel, keine Brücke, keine Gabelung), Abstand zu jeder Fahrbahn und zu allem, was schon steht. Nennt je Seite Abschnitte freier Mitten
// (Samples), dahinter Höhe gegen den Fahrbahnrand und größten Höhenunterschied unter dem Ort in Metern.
//   npx esbuild tools/ci/plaetze.ts --bundle --platform=node --format=esm --outfile=tools/ci/out/plaetze.mjs --log-level=error --loader:.jpg=empty --loader:.avif=empty --loader:.webp=empty
//   node --max-old-space-size=4000 tools/ci/out/plaetze.mjs frost [howler jungle canopy] [weit=20] [r=16] [tief=3.4] [uneben=4]
import { courseLand } from '../../src/game/courses';
import { standsOf as ando } from '../../src/game/courses/ando';
import { standsOf as river } from '../../src/game/courses/baroonda';
import { ringStands } from '../../src/game/courses/canopy';
import { THEMES, TRACKS } from '../../src/game/data';
import { landExtent } from '../../src/game/landWork';
import { landView } from '../../src/game/riverRun';
import { makeTerrainField, terrainCell, terrainMeshHeight } from '../../src/game/terrain';
import { buildTrack } from '../../src/game/trackBuilder';

const args = process.argv.slice(2), num = (k: string, d: number) => +(args.find(a => a.startsWith(k + '='))?.slice(k.length + 1) ?? d), far = num('weit', 20), r = num('r', 16), deep = num('tief', 3.4), rough = num('uneben', 4);
for (const id of args.filter(a => !a.includes('='))) {
  const def = TRACKS.find(t => t.id === id)!, raw = buildTrack(def), list = (id === 'jungle' ? river(raw) : id === 'canopy' ? ringStands(raw) : ando(raw)).slice(), td = landView(buildTrack(def)), f = courseLand(td, makeTerrainField(td, THEMES[def.theme], terrainCell(3))), land = terrainMeshHeight(f, landExtent(td, 1.5), 3);
  const S = raw.main.samples, N = S.length, roads = raw.paths.flatMap(p => p.samples.filter((_, j) => j % 3 === 0)), calm = (i: number) => { const s = S[Math.max(0, Math.min(N - 1, i))]; return !s.gap && !s.roof && !s.bridge && !s.underpass && s.ramp === 0 && !s.openL && !s.openR && !s.lake && !s.canyon; };
  for (const side of [-1, 1]) {
    const runs: { a: number; b: number; h: number; d: number; n: number }[] = [];
    for (let i = 130; i < N - 110; i += 6) {
      const s = S[i]; if (!calm(i) || !calm(i - 16) || !calm(i + 16)) continue; if (s.stream && s.stream.side === side) continue; const o = side * (s.hw + far), x = s.x + s.rx * o, z = s.z + s.rz * o, edge = s.y - side * s.hw * s.bank;
      let near = 1e9; for (const q of roads) near = Math.min(near, Math.hypot(q.x - x, q.z - z) - q.hw); if (near < Math.min(far * 0.86, r + 3) || list.some(q => q.r > 0 && Math.hypot(q.x - x, q.z - z) < Math.max(9.3, 0.9 * (q.r + r)))) continue;
      let lo = 1e9, hi = -1e9, sum = 0; for (let k = 0; k < 17; k++) { const e = k ? (k < 9 ? 0.55 : 0.95) * r : 0, a = k * 0.785, h = land(x + Math.cos(a) * e, z + Math.sin(a) * e); lo = Math.min(lo, h); hi = Math.max(hi, h); sum += h; } const d = sum / 17 - edge; if (d < -deep || d > 2.5 || hi - lo > rough) continue;
      const l = runs[runs.length - 1]; if (l && i - l.b <= 12) { l.b = i; l.h += d; l.d = Math.max(l.d, hi - lo); l.n++; } else runs.push({ a: i, b: i, h: d, d: hi - lo, n: 1 });
    }
    console.log(`${id} ${side > 0 ? 'rechts' : 'links '} ${runs.map(q => `${q.a}-${q.b} (${(q.h / q.n).toFixed(1)}/${q.d.toFixed(1)})`).join('  ') || 'nichts'}`);
  }
}
