// Outlines of all tracks side by side (dev helper, 2026-12-08): the tool for the rule "every track has its own outline"
// (docs/regeln/strecken.md). Writes tools/harness/out/outlines.html – open it with the shot server
// (http://127.0.0.1:5174/outlines.html). Build and run:
//   npx esbuild tools/ci/outlines.ts --bundle --platform=node --format=esm --outfile=tools/ci/out/outlines.mjs --log-level=error
//   [DRAFTS=<file.json> FRESH=<id,…>] node tools/ci/out/outlines.mjs [only=<id,id,…>] [cols=4 cw=312 ch=232]  (defaults; cols = cells per row, cw × ch = size of a cell in px)
// DRAFTS = a JSON file with an array of TrackDef: drafts that are not in data.ts yet, drawn with a yellow frame (FRESH: these
// ids read their widths the new way, as if they had left LEGACY_WIDTHS).
import fs from 'node:fs';
import path from 'node:path';
import { TRACKS, type TrackDef } from '../../src/game/data';
import { buildTrack, LEGACY_WIDTHS, type Path } from '../../src/game/trackBuilder';
const arg = (k: string) => process.argv.slice(2).find(a => a.startsWith(k + '='))?.slice(k.length + 1);
const only = arg('only')?.split(','), cols = +(arg('cols') ?? 4);
const list: { def: TrackDef; tag: string }[] = TRACKS.filter(t => !only || only.includes(t.id)).map(def => ({ def, tag: '' }));
if (process.env.DRAFTS) {
  for (const id of (process.env.FRESH ?? '').split(',').filter(Boolean)) (LEGACY_WIDTHS as Set<string>).delete(id);
  for (const d of JSON.parse(fs.readFileSync(process.env.DRAFTS, 'utf8')) as TrackDef[]) list.push({ def: d, tag: ' – ENTWURF' });
}
const CW = +(arg("cw") ?? 312), CH = +(arg("ch") ?? 232), PAD = 12, cells: string[] = [];
const quiet = console.warn; console.warn = () => {};
for (const { def, tag } of list) {
  const td = buildTrack(def), b = td.bounds, W = b.maxX - b.minX, H = b.maxZ - b.minZ, sc = Math.min((CW - 2 * PAD) / W, (CH - 34 - 2 * PAD) / H);
  const ox = PAD + ((CW - 2 * PAD) - W * sc) / 2 - b.minX * sc, oz = 30 + PAD + ((CH - 34 - 2 * PAD) - H * sc) / 2 - b.minZ * sc;
  const line = (p: Path, step: number) => { const S = p.samples, o: string[] = []; for (let i = 0; i < S.length; i += step) o.push(`${(S[i].x * sc + ox).toFixed(1)},${(S[i].z * sc + oz).toFixed(1)}`); const e = p.closed ? S[0] : S[S.length - 1]; o.push(`${(e.x * sc + ox).toFixed(1)},${(e.z * sc + oz).toFixed(1)}`); return o.join(' '); };
  const out: string[] = [];
  for (const p of td.paths) if (p.id > 0) out.push(`<polyline points="${line(p, 4)}" fill="none" stroke="${p.isCave ? '#30c8e8' : p.alt ? '#46d070' : '#f0a020'}" stroke-width="2.2" stroke-linejoin="round"/>`);
  out.push(`<polyline points="${line(td.main, 4)}" fill="none" stroke="#e8eef6" stroke-width="2.6" stroke-linejoin="round"/>`);
  const S = td.main.samples, s0 = S[0], s1 = S[Math.min(S.length - 1, 90)], ax = s1.x - s0.x, az = s1.z - s0.z, al = Math.hypot(ax, az) || 1;
  const px = s0.x * sc + ox, pz = s0.z * sc + oz, ux = ax / al, uz = az / al;
  out.push(`<polygon points="${(px + ux * 11).toFixed(1)},${(pz + uz * 11).toFixed(1)} ${(px - uz * 5).toFixed(1)},${(pz + ux * 5).toFixed(1)} ${(px + uz * 5).toFixed(1)},${(pz - ux * 5).toFixed(1)}" fill="#ff5040"/>`);
  if (def.type === 'sprint') { const e = S[S.length - 1]; out.push(`<rect x="${(e.x * sc + ox - 4).toFixed(1)}" y="${(e.z * sc + oz - 4).toFixed(1)}" width="8" height="8" fill="#ffd040"/>`); }
  const km = (td.main.length / 1000).toFixed(1);
  cells.push(`<svg width="${CW}" height="${CH}" style="background:#10161e;border:1px solid ${tag ? '#ffd040' : '#26323e'}"><text x="8" y="16" fill="${tag ? '#ffd040' : '#e8eef6'}" font-size="13" font-weight="bold">${def.name}${tag}</text><text x="8" y="30" fill="#8a9aa8" font-size="11">${def.planet} · ${def.type === 'circuit' ? 'Rundkurs' : 'Sprint'} · ${km} km · ${def.id}</text>${out.join('')}</svg>`);
  process.stdout.write(`${def.id}${tag} ${km} km\n`);
}
console.warn = quiet;
const html = `<!doctype html><meta charset="utf-8"><title>Streckenumrisse</title><body style="margin:0;background:#0a0e14;font-family:system-ui,sans-serif"><div style="display:grid;grid-template-columns:repeat(${cols},${CW + 2}px);gap:4px;padding:4px">${cells.join('')}</div><div style="color:#8a9aa8;font-size:11px;padding:0 6px 6px">weiß = Hauptstrecke · grün = Nebenstrecke · orange = Abkürzung · türkis = Höhlenabzweig · rotes Dreieck = Start und Fahrtrichtung · gelbes Quadrat = Ziel (Sprint)</div>`;
const outFile = path.resolve('tools/harness/out/outlines.html'); fs.writeFileSync(outFile, html); console.log('written', outFile);
