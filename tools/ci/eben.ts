// Wo liegt das Land neben der Strecke auf Höhe der Piste? (2MT, 31.12.2026) Bauten, die man im Vorbeiflug sehen soll, gehören dorthin: Schon zwei
// Meter tiefer verschwinden sie hinter der Böschung. Nennt je Seite Abschnitte (Samples, dahinter die mittlere Höhe gegen den Fahrbahnrand in Metern).
//   npx esbuild tools/ci/eben.ts --bundle --platform=node --format=esm --outfile=tools/ci/out/eben.mjs --log-level=error --loader:.jpg=empty --loader:.avif=empty --loader:.webp=empty
//   node --max-old-space-size=4000 tools/ci/out/eben.mjs malastare [methane …] [weit=16] [tief=3]
// tief: bis so viele Meter unter dem Fahrbahnrand, für Teile auf einem eigenen Sockel (2NS).
import { courseLand } from '../../src/game/courses';
import { THEMES, TRACKS } from '../../src/game/data';
import { landExtent } from '../../src/game/landWork';
import { landView } from '../../src/game/riverRun';
import { makeTerrainField, terrainCell, terrainMeshHeight } from '../../src/game/terrain';
import { buildTrack } from '../../src/game/trackBuilder';

const args = process.argv.slice(2), far = +(args.find(a => a.startsWith('weit='))?.slice(5) ?? 16), deep = +(args.find(a => a.startsWith('tief='))?.slice(5) ?? 3);
for (const id of args.filter(a => !a.includes('='))) {
  const def = TRACKS.find(t => t.id === id)!, td = landView(buildTrack(def)), f = courseLand(td, makeTerrainField(td, THEMES[def.theme], terrainCell(3))), land = terrainMeshHeight(f, landExtent(td, 1.5), 3), S = td.main.samples;
  for (const side of [-1, 1]) {
    const runs: { a: number; b: number; sum: number; n: number }[] = [];
    for (let i = 30; i < S.length - 30; i += 6) {
      const s = S[i]; if (s.gap || s.roof || s.bridge || s.underpass || s.ramp || s.openL || s.openR) continue; const off = Math.max(s.hw, (side > 0 ? s.wallR : s.wallL) || 0) + far, edge = s.y - side * s.hw * s.bank; let lo = 1e9, hi = -1e9, sum = 0, n = 0, road = false;
      for (const u of [-15, -7, 0, 7, 15]) for (const v of [-9, 0, 9]) { const x = s.x + s.rx * side * (off + v) + s.tx * u, z = s.z + s.rz * side * (off + v) + s.tz * u, h = land(x, z); lo = Math.min(lo, h); hi = Math.max(hi, h); sum += h; n++; road ||= f.edgeDist(x, z) < 4; }
      const d = sum / n - edge; if (road || d < -deep || d > 2.2 || hi - lo > (deep > 3 ? 5 : 3.2)) continue; const r = runs[runs.length - 1]; if (r && i - r.b <= 12) { r.b = i; r.sum += d; r.n++; } else runs.push({ a: i, b: i, sum: d, n: 1 });
    }
    console.log(`${id} ${side > 0 ? 'rechts' : 'links '} ${runs.filter(r => r.b - r.a >= 12).map(r => `${r.a}-${r.b} (${(r.sum / r.n).toFixed(1)})`).join('  ')}`);
  }
}
