// `npm run build`: der normale Bau nach `dist/`, viele Dateien mit eigenen Assets, fuer jeden Webserver (Vorgabe des Auftraggebers, Issue #42). Gleicher Bau wie
// `npm run build:web`, nur der Ordner ist ein anderer. `dist/` ist das, was die Vorschau der Sitzung ausliefert (4CJ, 01.01.2027, Issue #65): Bis dahin stand
// dort eine einzige Seite von 93,6 MiB, und der Host des Auftraggebers laesst so grosse Dateien ohne Meldung weg (#57, #64). Gemessen hat ihn Agent 7E.
// Mit Doppelklick (file://) laeuft das nicht, dafuer `npm run preview` oder die Einzeldatei.
//
// `npm run build -- --einzeldatei`: alles in einer `dist/index.html`, ruht seit Issue #42.
// Der Bau der Einzeldatei auf einer Maschine mit 2 GB: Die Bilder und der Bausatz stehen als Text in einem einzigen Skript von
// ueber 30 MB. esbuild (Go) hielt dafuer das Doppelte vor, zusammen mit Node waren es 1.974 von 1.982 MB und der Kernel beendete den Lauf
// (28.12.2026). Mit frueherer Speicherbereinigung sind es 1.753 MB, nicht langsamer. Eigene Vorgaben in der Umgebung gelten weiter.
// Der Lauf bleibt trotzdem nahe an der Grenze, einer von dreien brach ab (2KZ, 28.12.2026). Endet er durch Speichermangel, folgt ein neuer mit
// sparsamerem esbuild. Ein echter Fehler im Code bricht wie immer sofort ab. BUILD_HEAP setzt die Grenze des ersten Laufs (MB), zum Pruefen.
// (30.12.2026, 2R: Mit sieben Bausaetzen, zusammen 31 MB, reichte auch das nicht mehr. Sie laufen jetzt am Buendler vorbei: `kits` ersetzt jede Einfuhr aus
//  src/assets/kits durch einen Griff in einen Datenblock der Seite, `append` schreibt diese Bloecke nach dem Bau vor </body>. Welche Dateien das sind, ergibt sich
//  aus dem Bau selbst, eine neue Welt braucht hier keinen Eintrag.)
import { spawnSync } from 'node:child_process';
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { weigh } from './hostLimit.mjs';
const HTML = 'dist/index.html', USED = 'dist/.kits';

/** Vite-Plugin fuer den Einzeldatei-Bau: Bausaetze bleiben draussen. */
export function kits() {
  const names = new Set();
  return {
    name: 'kits-am-buendler-vorbei', enforce: 'pre',
    resolveId(id) { const m = /assets\/kits\/(\w+)\.json$/.exec(id); if (!m) return null; names.add(m[1]); return `\0kit:${m[1]}`; },
    load(id) { if (!id.startsWith('\0kit:')) return null; const n = id.slice(5); return `const e = document.getElementById('kit-${n}'), kit = JSON.parse(e.textContent); e.remove(); export default kit;`; },
    closeBundle() { writeFileSync(USED, [...names].sort().join('\n')); },
  };
}
/** haengt die Datenbloecke an die fertige Seite */
function append() {
  const names = readFileSync(USED, 'utf8').split('\n').filter(Boolean), page = readFileSync(HTML, 'utf8'), at = page.lastIndexOf('</body>'); if (at < 0 || !names.length) throw new Error(`Bausaetze: ${at < 0 ? 'kein </body>' : 'keine Einfuhr gefunden'}`);
  writeFileSync(HTML, page.slice(0, at)); let sum = 0;
  for (const n of names) { const t = readFileSync(`src/assets/kits/${n}.json`, 'utf8').trim(); if (t.includes('<')) throw new Error(`Bausatz ${n} enthaelt "<"`); sum += t.length; appendFileSync(HTML, `<script type="application/json" id="kit-${n}">${t}</script>\n`); }
  appendFileSync(HTML, page.slice(at)); spawnSync('rm', ['-f', USED]); console.log(`Bausaetze: ${names.join(', ')} (${(sum / 1e6).toFixed(1)} MB) an ${HTML} angehaengt`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
const ONE = process.argv.includes('--einzeldatei');
const tries = [[process.env.BUILD_HEAP ?? '1100', '20', '300MiB'], ['1100', '10', '240MiB'], ['1180', '10', '200MiB']]; let run;
for (const [heap, gogc, limit] of tries) {
  const env = { ...process.env, GOGC: process.env.GOGC ?? gogc, GOMEMLIMIT: process.env.GOMEMLIMIT ?? limit, GOMAXPROCS: process.env.GOMAXPROCS ?? '2' };
  // (29.12.2026, Issue #36: vite laesst esbuild beim Verkleinern immer eine Quellkarte des ganzen Skripts schreiben, die danach niemand liest. Bei ueber
  //  30 MB Skript riss sie die Grenze, der erste Lauf brach ab. Die Einstellung kommt ueber die Schnittstelle dazu, vite.config.ts bleibt, wie sie ist.)
  const more = process.argv.slice(2).filter(a => a !== '--einzeldatei'), web = !ONE && !more.length, what = web ? ['--input-type=module', '-e', "import { build } from 'vite'; await build({ configFile: 'vite.web.config.ts', esbuild: { sourcemap: false }, build: { outDir: 'dist', reportCompressedSize: false } });"] : more.length ? ['node_modules/vite/bin/vite.js', 'build', ...more] : ['--input-type=module', '-e', "import { build } from 'vite'; import { kits } from './tools/build.mjs'; await build({ esbuild: { sourcemap: false }, plugins: [kits()] });"];
  run = spawnSync(process.execPath, [`--max-old-space-size=${heap}`, ...what], { stdio: 'inherit', env });
  const memory = !!run.signal || run.status === null || run.status >= 128; if (run.status === 0 && ONE && !more.length) append(); if (run.status === 0 && web) weigh(); if (run.status === 0 || !memory) break;
  console.error(`Bau durch Speichermangel beendet (${run.signal ?? run.status}, ${heap} MB), neuer Lauf ...`);
}
process.exit(run.status ?? 1);
}
