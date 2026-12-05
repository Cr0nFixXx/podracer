// Route times (dev helper, 2026-12-05): how long ONE rival needs from the fork to the merge of every branch of a track – once on the
// branch, once on the main road. The tool for balancing a Nebenstrecke (`TrackDef.alts`): it should save a few seconds when flown
// well, not replace the main road. Build and run:
//   npx esbuild tools/ci/routes.ts --bundle --platform=node --format=esm --outfile=tools/ci/out/routes.mjs --log-level=error && node tools/ci/out/routes.mjs oovo
// The rival starts 900 m before the fork (flying start), alone on the track, with the skill of the middle difficulty; `ai.route`
// (physics.ts → takesBranch) tells it which branch to take (tools/ci/routeRun.ts). Prints per branch: length of both routes, time on
// both, the gain, the slowest moment on the branch – and whether the rival crashed or never came out (then the branch is not flyable
// as built). Second argument: the number of the pod in the track's CI grid (default 0).
import { TRACKS } from '../../src/game/data';
import { ciRoster } from './roster';
import { buildTrack } from '../../src/game/trackBuilder';
import { routeRun } from './routeRun';

const id = process.argv[2] ?? 'oovo', def = TRACKS.find(t => t.id === id);
if (!def) { console.error('unknown track', id); process.exit(1); }
const podNo = Number(process.argv[3] ?? 0);

const td = buildTrack(def);
console.log(`${id}: ${(td.N * 2 / 1000).toFixed(2)} km, ${td.paths.length - 1} branch(es) – one rival (${ciRoster(TRACKS.indexOf(def), false)[podNo].id}), flying start\n`);
console.log('branch              main road        branch           gain     slowest  touched  note');
for (const br of td.paths.slice(1)) {
  const kind = br.isCave ? 'cave branch' : br.alt === 'deck' ? 'Nebenstrecke (deck)' : br.alt === 'mine' ? 'Nebenstrecke (mine)' : 'shortcut';
  const mLen = (br.mainTo - br.mainFrom) * 2, a = routeRun(td, br, 0, podNo), b = routeRun(td, br, br.id, podNo);
  const note = b.crashed ? `CRASHED on the branch after ${b.crashed.toFixed(1)} s` : !(b.time === b.time) ? 'NEVER CAME OUT' : b.onBranch < 1 ? 'DID NOT TAKE IT' : a.crashed ? 'crashed on the main road' : '';
  console.log(`${(br.id + ' ' + kind).padEnd(19)} ${(mLen + ' m').padStart(7)} ${a.time.toFixed(1).padStart(6)} s  ${(Math.round(br.length) + ' m').padStart(7)} ${b.time.toFixed(1).padStart(6)} s  ${((a.time - b.time) >= 0 ? '+' : '') + (a.time - b.time).toFixed(1)} s  ${(b.vMin < 1e8 ? b.vMin.toFixed(0) : '–').padStart(4)} m/s  ${String(b.wall).padStart(5)} ×  ${note}`);
}
