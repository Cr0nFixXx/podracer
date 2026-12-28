// `npm run build`: der Bau der Einzeldatei auf einer Maschine mit 2 GB. Die Bilder und der Bausatz stehen als Text in einem einzigen Skript von
// ueber 30 MB. esbuild (Go) hielt dafuer das Doppelte vor, zusammen mit Node waren es 1.974 von 1.982 MB und der Kernel beendete den Lauf
// (28.12.2026). Mit frueherer Speicherbereinigung sind es 1.753 MB, nicht langsamer. Eigene Vorgaben in der Umgebung gelten weiter.
// Dazu nur ASCII im Skript (`ü` wird `\xFC`): Ein einziges Zeichen ausserhalb von Latin-1, etwa ein deutsches Anfuehrungszeichen, und Node legt
// jede Kopie der 34 MB doppelt so breit ab. Wer mehr Speicher hat, bekommt auch mehr: An der festen Grenze von 1.100 MB brach ein Bau ab.
import { spawnSync } from 'node:child_process';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

if (process.env.PODRACER_BUILD === '1') {
  const { build } = await import('vite');
  await build({ esbuild: { charset: 'ascii' } });
} else {
  const env = { ...process.env, PODRACER_BUILD: '1', GOGC: process.env.GOGC ?? '20', GOMEMLIMIT: process.env.GOMEMLIMIT ?? '300MiB', GOMAXPROCS: process.env.GOMAXPROCS ?? '2' };
  const heap = os.totalmem() > 5e9 ? 3000 : 1200;
  const run = spawnSync(process.execPath, [`--max-old-space-size=${heap}`, fileURLToPath(import.meta.url)], { stdio: 'inherit', env });
  process.exit(run.status ?? 1);
}
