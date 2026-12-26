// Ten random places at the rim of the road per track: is there a straight edge between two materials longer than 6 m? (plan step 2C)
//
//   node tools/harness/build.mjs game
//   LIVE_GPU=1 node tools/harness/rand.mjs [--out <folder>] [--count 10] [boonta oovo …]      every track without names, six side by side
//
// An edge is one between two grounds: a second picture shows every ground in a flat colour of its own, rows with the same ground on both sides do not count.
// Writes <folder>/rand.json and one sheet of pictures per track (needs ImageMagick). Exit 1 if a place is above the limit.
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), LIMIT = 6, args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(`--${n}`); return i < 0 ? d : args.splice(i, 2)[1]; };
const OUT = path.resolve(opt('out', path.join(HERE, 'out', 'rand'))), COUNT = +opt('count', 10), QUERY = opt('query', 'engine=next&aa=none&ao=0&contact=0&vol=0&ssr=0&sh=1&sd=2&tex=1024&rs=1'), SIDE = +opt('side', 6), PORT0 = +opt('port', 5700);
const ALL = ['boonta', 'frost', 'magma', 'dunepass', 'jungle', 'aquilaris', 'oovo', 'crystal', 'malastare', 'mosespa', 'howler', 'methane', 'executioner', 'ashfall', 'canopy', 'reef', 'prism'];
const ask = (port, cmd, rest) => new Promise((ok, no) => { const q = http.request({ host: '127.0.0.1', port, method: 'POST', timeout: 900000 }, r => { let t = ''; r.on('data', d => { t += d; }); r.on('end', () => (r.statusCode === 200 ? ok(t) : no(new Error(t.slice(0, 400))))); }); q.on('error', no); q.end(JSON.stringify({ cmd, rest })); });
const wait = ms => new Promise(r => setTimeout(r, ms));

const tracks = args.length ? args : ALL, result = {};
fs.mkdirSync(OUT, { recursive: true });
async function one(track, port) {
  const p = spawn('node', [path.join(HERE, 'live.mjs'), 'start', QUERY, '1280x720'], { env: { ...process.env, LIVE_PORT: String(port) }, stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise(r => p.stdout.on('data', d => { if (String(d).includes('bereit')) r(); }));
  try {
    const t = await ask(port, 'eval', [`const i = window.trackIndex(${JSON.stringify(track)}); if (i < 0) throw new Error('unbekannte Strecke'); return await window.probeRim(i, ${COUNT});`]);
    const spots = JSON.parse(t.slice(0, t.lastIndexOf('\n['))), files = [];
    spots.forEach((s, k) => { const f = path.join(OUT, `${track}_${k}.jpg`); fs.writeFileSync(f, Buffer.from(s.bild.split(',')[1], 'base64')); files.push(f); delete s.bild; });
    try { execFileSync('montage', [...files, '-tile', '5x', '-geometry', '480x270+2+2', '-background', '#111', path.join(OUT, `${track}.jpg`)]); } catch { /* the numbers are enough */ }
    // (every ground has a short edge somewhere: nothing at all in ten pictures means the search or the picture is broken, not that all is well)
    if (spots.every(s => !s.length)) throw new Error('keine einzige Kante gefunden, die Messung ist leer');
    result[track] = spots; const bad = spots.filter(s => s.length > LIMIT);
    console.log(`${track.padEnd(12)} ${bad.length ? `${bad.length} über ${LIMIT} m` : 'ok'}`.padEnd(30), spots.map(s => `${s.length}`).join(' '), ` | längste ${Math.max(...spots.map(s => s.length))} m`);
  } catch (e) { console.log(`${track}: FEHLER ${e.message}`); result[track] = null; } finally { await ask(port, 'stop', []).catch(() => {}); await wait(300); p.kill(); }
}
const queue = [...tracks]; await Promise.all(Array.from({ length: Math.min(SIDE, queue.length) }, async (_, k) => { while (queue.length) await one(queue.shift(), PORT0 + k); }));
fs.writeFileSync(path.join(OUT, 'rand.json'), JSON.stringify(result, null, 1));
const all = Object.values(result).filter(Boolean).flat(), over = all.filter(s => s.length > LIMIT).length, failed = Object.values(result).filter(r => !r).length;
console.log(`${all.length} Stellen, ${over} mit gerader Kante über ${LIMIT} m, ${failed} Strecken ohne Ergebnis.`); process.exit(over || failed ? 1 : 0);
