// `npm run build`: der Bau der Einzeldatei auf einer Maschine mit 2 GB. Die Bilder und der Bausatz stehen als Text in einem einzigen Skript von
// ueber 30 MB. esbuild (Go) hielt dafuer das Doppelte vor, zusammen mit Node waren es 1.974 von 1.982 MB und der Kernel beendete den Lauf
// (28.12.2026). Mit frueherer Speicherbereinigung sind es 1.753 MB, nicht langsamer. Eigene Vorgaben in der Umgebung gelten weiter.
// Der Lauf bleibt trotzdem nahe an der Grenze, einer von dreien brach ab (2KZ, 28.12.2026). Endet er durch Speichermangel, folgt ein neuer mit
// sparsamerem esbuild. Ein echter Fehler im Code bricht wie immer sofort ab. BUILD_HEAP setzt die Grenze des ersten Laufs (MB), zum Pruefen.
import { spawnSync } from 'node:child_process';
const tries = [[process.env.BUILD_HEAP ?? '1100', '20', '300MiB'], ['1100', '10', '240MiB'], ['1180', '10', '200MiB']]; let run;
for (const [heap, gogc, limit] of tries) {
  const env = { ...process.env, GOGC: process.env.GOGC ?? gogc, GOMEMLIMIT: process.env.GOMEMLIMIT ?? limit, GOMAXPROCS: process.env.GOMAXPROCS ?? '2' };
  run = spawnSync(process.execPath, [`--max-old-space-size=${heap}`, 'node_modules/vite/bin/vite.js', 'build', ...process.argv.slice(2)], { stdio: 'inherit', env });
  const memory = !!run.signal || run.status === null || run.status >= 128; if (run.status === 0 || !memory) break;
  console.error(`Bau durch Speichermangel beendet (${run.signal ?? run.status}, ${heap} MB), neuer Lauf ...`);
}
process.exit(run.status ?? 1);
