// `npm run build`: der Bau der Einzeldatei auf einer Maschine mit 2 GB. Die Bilder und der Bausatz stehen als Text in einem einzigen Skript von
// ueber 30 MB. esbuild (Go) hielt dafuer das Doppelte vor, zusammen mit Node waren es 1.974 von 1.982 MB und der Kernel beendete den Lauf
// (28.12.2026). Mit frueherer Speicherbereinigung sind es 1.753 MB, nicht langsamer. Eigene Vorgaben in der Umgebung gelten weiter.
// Dazu nur ASCII im Skript (`ü` wird `\xFC`): Ein einziges Zeichen ausserhalb von Latin-1, etwa ein deutsches Anfuehrungszeichen, und Node legt
// jede Kopie der 34 MB doppelt so breit ab. Wer mehr Speicher hat, bekommt auch mehr: An der festen Grenze von 1.100 MB brach ein Bau ab.
import { spawnSync } from 'node:child_process';
import { closeSync, existsSync, openSync, readFileSync, statSync, writeSync } from 'node:fs';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

// Die Bausaetze aus Blender (29.12.2026, zusammen 27 MB) laufen nicht mehr durch den Buendler: Jeder seiner Schritte haelt eine Kopie, damit brach
// der Bau wieder ab. Sie kommen nach dem Bau als eigene Datenbloecke ans Ende der Datei. Das Spiel startet erst, wenn die ganze Seite gelesen
// ist (`type=module`), die Bloecke sind dann da. Web-Bau, Pruefseite und Tests laden die JSON-Dateien wie bisher.
// (`triebwerk` gehoert Teil 3 und kommt erst mit dessen Merge: Was noch nicht da ist, wird uebersprungen. Issue #41)
const KIT_DIR = new URL('../src/assets/kits/', import.meta.url), KITS = ['fels', 'tatooine', 'triebwerk'].filter(k => existsSync(new URL(`${k}.json`, KIT_DIR)));
const beside = {
  name: 'bausaetze-daneben', enforce: 'pre',
  resolveId: id => { const m = /kits\/(\w+)\.json$/.exec(id); return m && KITS.includes(m[1]) ? `\0bausatz-${m[1]}` : null; },
  load: id => id.startsWith('\0bausatz-') ? `const e = document.getElementById(${JSON.stringify(id.slice(1))}); export default JSON.parse(e.textContent); e.remove();` : null,
};
function append() {
  const file = new URL('../dist/index.html', import.meta.url), page = readFileSync(file), at = page.lastIndexOf('</body>'); if (at < 0) throw new Error('dist/index.html hat kein </body>');
  const fd = openSync(file, 'w'); writeSync(fd, page, 0, at);
  for (const k of KITS) { const data = readFileSync(new URL(`${k}.json`, KIT_DIR)); if (data.includes('<')) throw new Error(`${k}.json darf kein < enthalten`); writeSync(fd, `<script type="application/json" id="bausatz-${k}">`); for (let i = 0; i < data.length;) i += writeSync(fd, data, i, data.length - i); writeSync(fd, '</script>\n'); }
  writeSync(fd, page, at, page.length - at); closeSync(fd);
}

if (process.env.PODRACER_BUILD === '1') {
  const { build } = await import('vite');
  // (ohne Quellkarte: Vite legt beim Verkleinern sonst immer eine des ganzen Skripts an, auch wenn sie niemand benutzt. Bei 30 MB brach der Bau
  //  daran ab, gemessen von Agent 7E, Issue #36.)
  await build({ esbuild: { charset: 'ascii', sourcemap: false }, plugins: [beside] });
  append(); console.log(`Bausaetze angehaengt, dist/index.html ${(statSync(new URL('../dist/index.html', import.meta.url)).size / 1e6).toFixed(1)} MB`);
} else {
  const env = { ...process.env, PODRACER_BUILD: '1', GOGC: process.env.GOGC ?? '20', GOMEMLIMIT: process.env.GOMEMLIMIT ?? '300MiB', GOMAXPROCS: process.env.GOMAXPROCS ?? '2' };
  const heap = os.totalmem() > 5e9 ? 3000 : 1080;
  const run = spawnSync(process.execPath, [`--max-old-space-size=${heap}`, fileURLToPath(import.meta.url)], { stdio: 'inherit', env });
  process.exit(run.status ?? 1);
}
