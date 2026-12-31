// `node tools/ci/parallel.mjs`: the same checks as `npm run check`, spread over the cores (2026-12-27).
// The terrain of a course costs seconds since it is eroded, and the tests build it for every course: on one core the check had grown to
// 16 minutes. The unit tests are dealt out like cards (`SHARD=k/n` in unit.ts), pods, simulation and relay run beside them.
// The simulation stays in one piece: its courses share one stream of random numbers, the reference values depend on it.
//
//   node tools/ci/parallel.mjs            parts = cores - 2, at most 8, and no more than the free memory carries (issue #51)
//   PARTS=4 node tools/ci/parallel.mjs    each part needs up to 2.2 GB since the kits of the worlds have grown; below 8 GB use `npm run check`
// A part the system ends for want of memory is named and run once more on its own when the others are done. The last line says what the largest one took.
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';

const EACH = 2.6e9, free = Math.min(os.freemem(), process.availableMemory?.() ?? Infinity); // (a part, and one share for pods, simulation, relay and tsc together)
const parts = +(process.env.PARTS ?? Math.max(1, Math.min(8, os.cpus().length - 2, Math.floor(free / EACH) - 1))), t0 = Date.now(), OUT = 'tools/ci/out';
const secs = t => `${((Date.now() - t) / 1000).toFixed(0)} s`;
const live = new Map(); // pid -> the most memory it has had, MB
const look = setInterval(() => { for (const [pid] of live) try { const m = /VmHWM:\s+(\d+)/.exec(fs.readFileSync(`/proc/${pid}/status`, 'utf8')); if (m) live.set(pid, Math.max(live.get(pid), Math.round(+m[1] / 1024))); } catch { /* gone, or no /proc on this machine */ } }, 1000); look.unref();
const run = (name, cmd, args, env = {}) => new Promise(done => {
  const t = Date.now(), p = spawn(cmd, args, { env: { ...process.env, ...env } }); let text = ''; if (p.pid) live.set(p.pid, 0);
  p.stdout.on('data', d => { text += d; }); p.stderr.on('data', d => { text += d; });
  p.on('close', (code, signal) => { const mb = live.get(p.pid) ?? 0; live.delete(p.pid); done({ name, code: code ?? 1, signal, text, mb, took: secs(t), again: () => run(name, cmd, args, env) }); });
});
const bundle = name => execFileSync('npx', ['--no-install', 'esbuild', `tools/ci/${name}.ts`, '--bundle', '--platform=node', '--format=esm', `--outfile=${OUT}/${name}.mjs`, '--log-level=error'], { stdio: 'inherit' });
for (const n of ['unit', 'pods', 'sim']) bundle(n);

const node = f => [process.execPath, ['--max-semi-space-size=32', f]];
const jobs = [
  run('tsc', 'npx', ['--no-install', 'tsc', '--noEmit', '-p', '.']), run('pods', ...node(`${OUT}/pods.mjs`)), run('sim', ...node(`${OUT}/sim.mjs`)), run('net', process.execPath, ['tools/ci/net.mjs']),
  ...Array.from({ length: parts }, (_, k) => run(`unit ${k + 1}/${parts}`, ...node(`${OUT}/unit.mjs`), { SHARD: `${k}/${parts}` })),
];
const all = await Promise.all(jobs);
for (const [i, j] of all.entries()) if (j.signal) {
  console.log(`${j.name} abgebrochen (${j.signal}) nach ${j.took} bei ${j.mb} MB, wird einzeln wiederholt`); all[i] = await j.again();
  if (all[i].signal) console.log(`FAIL ${j.name} abgebrochen (${all[i].signal}), auch allein: zu wenig Speicher?`);
}
const unit = all.filter(j => j.name.startsWith('unit')); let bad = all.filter(j => j.code !== 0).length;

for (const j of all.filter(j => !j.name.startsWith('unit'))) if (j.text.trim()) console.log(j.text.trimEnd());
for (const j of unit) { const fails = j.text.split('\n').filter(l => !/^All \d+ unit checks|^SHARD |^\s*$/.test(l)); if (fails.length) console.log(fails.join('\n')); }
// every part counts all tests and runs its own: together they must have run each of them exactly once
const seen = unit.map(j => { const m = /^SHARD ran (\d+) of (\d+)$/m.exec(j.text); return m ? [+m[1], +m[2]] : [0, -1]; }), ran = seen.reduce((a, [n]) => a + n, 0), total = seen[0][1];
if (seen.some(([, n]) => n !== total) || ran !== total) { bad++; console.log(`unit: ${ran} of ${total} tests ran, the parts do not fit together`); }
else if (unit.every(j => j.code === 0)) console.log(`All ${ran} unit checks passed.`);
console.log(`parallel check ${bad ? 'FAILED' : 'passed'} in ${secs(t0)} · ${all.map(j => `${j.name} ${j.took}${j.code ? ` exit ${j.code}` : ''}`).join(' · ')} · ${parts} parts, largest process ${Math.max(...all.map(j => j.mb))} MB`);
process.exit(bad ? 1 : 0);
