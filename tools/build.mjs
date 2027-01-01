// `npm run build`: der normale Bau nach `dist/`, viele Dateien mit eigenen Assets, fuer jeden Webserver (Vorgabe des Auftraggebers, Issue #42,
// 30.12.2026). Skript und Style werden geteilt, jede Textur und jeder Bausatz aus Blender ist eine eigene Datei und wird erst geladen, wenn eine
// Strecke sie braucht. Mit Doppelklick (file://) laeuft das nicht, dafuer: `npm run preview` oder `npm run server`.
//
// `npm run build -- --einzeldatei`: alles in einer `dist/index.html`, ruht seit Issue #42. Die Bilder stehen dann als Text in einem Skript von ueber
// 30 MB. esbuild (Go) hielt dafuer das Doppelte vor, zusammen mit Node waren es 1.974 von 1.982 MB und der Kernel beendete den Lauf (28.12.2026).
// Mit frueherer Speicherbereinigung sind es 1.753 MB, nicht langsamer. Eigene Vorgaben in der Umgebung gelten weiter.
// Dazu nur ASCII im Skript (`ü` wird `\xFC`): Ein einziges Zeichen ausserhalb von Latin-1, etwa ein deutsches Anfuehrungszeichen, und Node legt
// jede Kopie der 34 MB doppelt so breit ab. Wer mehr Speicher hat, bekommt auch mehr: An der festen Grenze von 1.100 MB brach ein Bau ab.
import { spawnSync } from 'node:child_process';
import { closeSync, existsSync, openSync, readFileSync, readdirSync, statSync, writeSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ONE = process.argv.includes('--einzeldatei'), HOST = 118 * 2 ** 20;
// Nur Einzeldatei: Die Bausaetze aus Blender laufen nicht durch den Buendler, jeder seiner Schritte haelt eine Kopie. Sie kommen nach dem Bau als eigene
// Datenbloecke ans Ende der Datei. Das Spiel startet erst, wenn die ganze Seite gelesen ist (`type=module`), die Bloecke sind dann da.
// (`triebwerk` gehoert Teil 3 und kommt erst mit dessen Merge: Was noch nicht da ist, wird uebersprungen. Issue #41)
const KIT_DIR = new URL('../src/assets/kits/', import.meta.url), KITS = ['fels', 'kalk', 'tatooine', 'baumleute', 'gezeiten', 'triebwerk'].filter(k => existsSync(new URL(`${k}.json`, KIT_DIR)));
const beside = {
  name: 'bausaetze-daneben', enforce: 'pre',
  resolveId: id => { const m = /kits\/(\w+)\.json(\?url)?$/.exec(id); return m && KITS.includes(m[1]) ? `\0bausatz-${m[1]}` : null; },
  load: id => id.startsWith('\0bausatz-') ? `export default '#${id.slice(1)}';` : null,
};
function append() {
  const file = new URL('../dist/index.html', import.meta.url), page = readFileSync(file), at = page.lastIndexOf('</body>'); if (at < 0) throw new Error('dist/index.html hat kein </body>');
  const fd = openSync(file, 'w'); writeSync(fd, page, 0, at);
  for (const k of KITS) { const data = readFileSync(new URL(`${k}.json`, KIT_DIR)); if (data.includes('<')) throw new Error(`${k}.json darf kein < enthalten`); writeSync(fd, `<script type="application/json" id="bausatz-${k}">`); for (let i = 0; i < data.length;) i += writeSync(fd, data, i, Math.min(1 << 22, data.length - i)); writeSync(fd, '</script>'); }
  writeSync(fd, page, at, page.length - at); closeSync(fd);
}
const weigh = d => readdirSync(d, { withFileTypes: true }).reduce((a, e) => { const f = path.join(d, e.name), q = e.isDirectory() ? weigh(f) : [1, statSync(f).size]; return [a[0] + q[0], a[1] + q[1]]; }, [0, 0]);

if (process.env.PODRACER_BUILD === '1') {
  const { build } = await import('vite'), dist = fileURLToPath(new URL('../dist', import.meta.url));
  // (ohne Quellkarte: Vite legt beim Verkleinern sonst immer eine des ganzen Skripts an, auch wenn sie niemand benutzt. Bei 30 MB brach der Bau
  //  daran ab, gemessen von Agent 7E, Issue #36.)
  if (ONE) { await build({ esbuild: { charset: 'ascii', sourcemap: false }, plugins: [beside] }); append(); console.log(`Bausaetze angehaengt, dist/index.html ${(statSync(path.join(dist, 'index.html')).size / 1e6).toFixed(1)} MB`); }
  else { await build({ configFile: fileURLToPath(new URL('../vite.web.config.ts', import.meta.url)), esbuild: { sourcemap: false }, build: { outDir: 'dist', reportCompressedSize: false } }); const [n, b] = weigh(dist); console.log(`dist/: ${n} Dateien, ${(b / 1e6).toFixed(1)} MB. Starten: npm run preview`);
    // (gemessen am Host des Auftraggebers: 119 MiB kamen an, alles danach fehlte ohne Meldung und kein Rennen startete. Issue #64)
    if (b > HOST) console.error(`FAIL Hostgrenze: dist/ hat ${(b / 2 ** 20).toFixed(0)} MiB, der Host nimmt nur rund 119. Was alphabetisch zuletzt kommt, fehlt dort, und Rennen starten nicht.`); else if (b > HOST * 0.92) console.warn(`Achtung: dist/ hat ${(b / 2 ** 20).toFixed(0)} von rund 119 MiB, die der Host annimmt. Der naechste Bausatz kann zu viel sein.`); }
} else {
  const env = { ...process.env, PODRACER_BUILD: '1', GOGC: process.env.GOGC ?? '20', GOMEMLIMIT: process.env.GOMEMLIMIT ?? '300MiB', GOMAXPROCS: process.env.GOMAXPROCS ?? '2' };
  const heap = os.totalmem() > 5e9 ? 3000 : 1080;
  const run = spawnSync(process.execPath, [`--max-old-space-size=${heap}`, fileURLToPath(import.meta.url), ...process.argv.slice(2)], { stdio: 'inherit', env });
  process.exit(run.status ?? 1);
}
