// `npm run build`: der Bau der Einzeldatei auf einer Maschine mit 2 GB. Die Bilder und der Bausatz stehen als Text in einem einzigen Skript von
// ueber 30 MB. esbuild (Go) hielt dafuer das Doppelte vor, zusammen mit Node waren es 1.974 von 1.982 MB und der Kernel beendete den Lauf
// (28.12.2026). Mit frueherer Speicherbereinigung sind es 1.753 MB, nicht langsamer. Eigene Vorgaben in der Umgebung gelten weiter.
import { spawnSync } from 'node:child_process';
const env = { ...process.env, GOGC: process.env.GOGC ?? '20', GOMEMLIMIT: process.env.GOMEMLIMIT ?? '300MiB', GOMAXPROCS: process.env.GOMAXPROCS ?? '2' };
const run = spawnSync(process.execPath, ['--max-old-space-size=1100', 'node_modules/vite/bin/vite.js', 'build', ...process.argv.slice(2)], { stdio: 'inherit', env });
process.exit(run.status ?? 1);
