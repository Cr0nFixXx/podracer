// Builds what the browser harness loads – on every system (it replaces the build half of the Linux-only run.sh):
//   out/game.js + out/game.html   track harness (game.ts)
//   out/pods.js + out/pods.html   pod harness (pods.ts)
//   out/lineup.js + out/lineup.html   deterministic transparent factory renders
//   out/smoke.js + out/smoke.html     projected trail coverage at fixed speeds
//   out/texWorker.js              texture worker for the "tex" benchmark of the track harness
//   out/landWorker.js             builds the rock beside the road while the page builds the rest
// The files are build artefacts and not in git: build them after a clone, after a sandbox reset and after every source change.
// Usage: npm run harness:build                (everything, ≈ 5 s)
//        node tools/harness/build.mjs game    (only that one, `game` brings its worker along: game | pods | lineup | smoke | texWorker)
// Pictures afterwards: pshot.mjs (docs/regeln/tests.md → "Test-Setup").
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url)), out = path.join(here, 'out');
const JOBS = {
  game: { entry: path.join(here, 'game.ts'), format: 'esm', page: true },
  pods: { entry: path.join(here, 'pods.ts'), format: 'esm', page: true },
  lineup: { entry: path.join(here, 'lineup.ts'), format: 'esm', page: true },
  smoke: { entry: path.join(here, 'smoke.ts'), format: 'esm', page: true },
  portal: { entry: path.join(here, 'portal.ts'), format: 'esm', page: true },
  flora: { entry: path.join(here, 'flora.ts'), format: 'esm', page: true },
  fauna: { entry: path.join(here, 'fauna.ts'), format: 'esm', page: true },
  bauten: { entry: path.join(here, 'bauten.ts'), format: 'esm', page: true },
  texWorker: { entry: path.join(here, '../../src/game/texWorker.ts'), format: 'iife', page: false },
  landWorker: { entry: path.join(here, '../../src/game/landWorker.ts'), format: 'iife', page: false, pictures: 'empty' },
};
const want = process.argv.slice(2);
for (const w of ['texWorker', 'landWorker']) if (want.includes('game') && !want.includes(w)) want.push(w); // (the page uses the workers as the game does. Without them every load time is wrong)
const unknown = want.filter(n => !(n in JOBS));
if (unknown.length) { console.error(`unknown bundle: ${unknown.join(', ')} (known: ${Object.keys(JOBS).join(', ')})`); process.exit(2); }

fs.mkdirSync(out, { recursive: true });
for (const name of want.length ? want : Object.keys(JOBS)) {
  const job = JOBS[name], t0 = Date.now(), file = path.join(out, name + '.js');
  await build({ entryPoints: [job.entry], bundle: true, format: job.format, loader: Object.fromEntries(['.jpg', '.webp', '.avif'].map(k => [k, job.pictures ?? 'dataurl'])), outfile: file, logLevel: 'error' });
  if (job.page) fs.writeFileSync(path.join(out, name + '.html'), `<!doctype html><html><head><link rel="icon" href="data:,"></head><body><script type=module src=./${name}.js></script></body></html>\n`);
  console.log(`${path.relative(process.cwd(), file)}  ${(fs.statSync(file).size / 1e6).toFixed(1)} MB  ${Date.now() - t0} ms`);
}
