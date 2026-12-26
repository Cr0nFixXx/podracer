// Drives a track with the autopilot of the test run (bench.ts) in the finished game and prints its numbers and every message (plan step 1P).
//   PLAYWRIGHT_DIR=/root/pw LIVE_GPU=1 node tools/harness/runde.mjs <track> <seconds> [webgpu|webgl] [preset] [engine]     needs dist/index.html
import { createRequire } from 'node:module';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
const { chromium } = createRequire(path.join(process.env.PLAYWRIGHT_DIR ?? '/tmp/pw', 'x.js'))('playwright');
const [track = 'boonta', secs = '20', back = 'webgpu', preset = 'high', engine = 'next'] = process.argv.slice(2), file = path.resolve(process.env.DIST ?? 'dist/index.html');
const srv = http.createServer((q, r) => { r.setHeader('content-type', 'text/html'); fs.createReadStream(file).pipe(r); }).listen(0, '127.0.0.1'); await new Promise(r => srv.once('listening', r));
const b = await chromium.launch({ channel: 'chromium', headless: true, args: ['--no-sandbox', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu', ...(process.env.LIVE_GPU ? ['--enable-features=Vulkan', '--use-angle=vulkan'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])] });
const p = await b.newPage({ viewport: { width: 1920, height: 1080 } }), log = new Map(), t0 = Date.now(), say = s => log.set(s, (log.get(s) ?? 0) + 1);
p.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/favicon|404|powerPreference/.test(m.text())) say(`${m.type()}: ${m.text().slice(0, 300)}`); }); p.on('pageerror', e => say(`Seitenfehler: ${String(e.stack ?? e).slice(0, 400)}`)); p.on('crash', () => say('Seite abgestürzt'));
await p.addInitScript(([back, preset, engine, presets]) => { if (!localStorage.getItem('podracer-profile-v2')) localStorage.setItem('podracer-profile-v2', JSON.stringify({ gfx: { ...(presets ?? {}), preset, engine, backend: back === 'webgl' ? 'webgl' : 'auto', rev: 5 } })); }, [back, preset, engine, null]);
await p.goto(`http://127.0.0.1:${srv.address().port}/?bench=${track}&secs=${secs}`); const pre = p.locator('pre').first();
try { await pre.waitFor({ timeout: +(process.env.LIMIT ?? 420) * 1000 }); console.log(`== ${track} ${back} ${preset} ${engine} (${((Date.now() - t0) / 1000).toFixed(0)} s)\n${await pre.innerText()}`); } catch { console.log(`== ${track} ${back} ${preset}: KEIN ERGEBNIS im Zeitlimit`); }
if (process.env.PIC) await p.screenshot({ path: process.env.PIC }).catch(() => {});
console.log(log.size ? [...log].map(([k, n]) => `${n}x ${k}`).join('\n') : 'keine Meldungen'); await b.close(); srv.close();
