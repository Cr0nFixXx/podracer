// `node tools/ci/parallel.mjs`: the same checks as `npm run check`, spread over the cores (2026-12-27).
// The terrain of a course costs seconds since it is eroded, and the tests build it for every course: on one core the check had grown to
// 16 minutes. The unit tests are dealt out like cards (`SHARD=k/n` in unit.ts), pods, simulation and relay run beside them.
// The simulation stays in one piece: its courses share one stream of random numbers, the reference values depend on it.
//
//   node tools/ci/parallel.mjs            parts = cores - 2, at most 8
//   PARTS=4 node tools/ci/parallel.mjs    each part needs up to 1.2 GB; below 6 GB of memory use `npm run check`
import { execFileSync, spawn } from 'node:child_process';
import os from 'node:os';

const parts = +(process.env.PARTS ?? Math.max(1, Math.min(8, os.cpus().length - 2))), t0 = Date.now(), OUT = 'tools/ci/out';
const secs = t => `${((Date.now() - t) / 1000).toFixed(0)} s`;
const run = (name, cmd, args, env = {}) => new Promise(done => {
  const t = Date.now(), p = spawn(cmd, args, { env: { ...process.env, ...env } }); let text = '';
  p.stdout.on('data', d => { text += d; }); p.stderr.on('data', d => { text += d; });
  p.on('close', code => done({ name, code: code ?? 1, text, took: secs(t) }));
});
const bundle = name => execFileSync('npx', ['--no-install', 'esbuild', `tools/ci/${name}.ts`, '--bundle', '--platform=node', '--format=esm', `--outfile=${OUT}/${name}.mjs`, '--log-level=error'], { stdio: 'inherit' });
for (const n of ['unit', 'pods', 'sim']) bundle(n);

const node = f => [process.execPath, ['--max-semi-space-size=32', f]];
const jobs = [
  run('tsc', 'npx', ['--no-install', 'tsc', '--noEmit', '-p', '.']), run('pods', ...node(`${OUT}/pods.mjs`)), run('sim', ...node(`${OUT}/sim.mjs`)), run('net', process.execPath, ['tools/ci/net.mjs']),
  ...Array.from({ length: parts }, (_, k) => run(`unit ${k + 1}/${parts}`, ...node(`${OUT}/unit.mjs`), { SHARD: `${k}/${parts}` })),
];
const all = await Promise.all(jobs), unit = all.filter(j => j.name.startsWith('unit')); let bad = all.filter(j => j.code !== 0).length;

for (const j of all.filter(j => !j.name.startsWith('unit'))) if (j.text.trim()) console.log(j.text.trimEnd());
for (const j of unit) { const fails = j.text.split('\n').filter(l => !/^All \d+ unit checks|^SHARD |^\s*$/.test(l)); if (fails.length) console.log(fails.join('\n')); }
// every part counts all tests and runs its own: together they must have run each of them exactly once
const seen = unit.map(j => { const m = /^SHARD ran (\d+) of (\d+)$/m.exec(j.text); return m ? [+m[1], +m[2]] : [0, -1]; }), ran = seen.reduce((a, [n]) => a + n, 0), total = seen[0][1];
if (seen.some(([, n]) => n !== total) || ran !== total) { bad++; console.log(`unit: ${ran} of ${total} tests ran, the parts do not fit together`); }
else if (unit.every(j => j.code === 0)) console.log(`All ${ran} unit checks passed.`);
console.log(`parallel check ${bad ? 'FAILED' : 'passed'} in ${secs(t0)} · ${all.map(j => `${j.name} ${j.took}${j.code ? ` exit ${j.code}` : ''}`).join(' · ')}`);
process.exit(bad ? 1 : 0);
