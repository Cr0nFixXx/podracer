// Drives a track with the autopilot of the test run (bench.ts) in the finished game and prints its numbers and every message (plan step 1P).
//   PLAYWRIGHT_DIR=/root/pw LIVE_GPU=1 node tools/harness/runde.mjs <track> <seconds> [webgpu|webgl] [preset] [engine]     needs build/ (npm run build:web); DIST=<folder or single file> takes another one
//   SET="ssr=false;aa=\"fxaa\"" in front changes single settings of the level
import { createRequire } from 'node:module';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { build } from 'esbuild';
const { chromium } = createRequire(path.join(process.env.PLAYWRIGHT_DIR ?? '/tmp/pw', 'x.js'))('playwright');
const [track = 'boonta', secs = '20', back = 'webgpu', preset = 'high', engine = 'next'] = process.argv.slice(2), base = path.resolve(process.env.DIST ?? 'build'), TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.avif': 'image/avif', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };
if (!fs.existsSync(base)) { console.error(`${base} fehlt: erst npm run build:web`); process.exit(2); }
// A save that only names a level keeps the values of „Hoch“: until 2026-12-26 every level measured the same.
const lib = await build({ stdin: { contents: "export { PRESETS } from './src/game/settings'", resolveDir: process.cwd() }, bundle: true, write: false, platform: 'node', format: 'esm', logLevel: 'error' });
const { PRESETS } = await import('data:text/javascript;base64,' + Buffer.from(lib.outputFiles[0].contents).toString('base64'));
if (!PRESETS[preset]) { console.error(`unbekannte Stufe ${preset} (${Object.keys(PRESETS).join(', ')})`); process.exit(2); }
// SET="ssr=false;shadows=1": single values on top of the level, to find out what one of them costs
const extra = Object.fromEntries((process.env.SET ?? '').split(';').filter(Boolean).map(t => { const i = t.indexOf('='); return [t.slice(0, i), JSON.parse(t.slice(i + 1))]; }));
const one = fs.statSync(base).isFile();
const srv = http.createServer((q, r) => { const at = decodeURIComponent(new URL(q.url, 'http://x').pathname), f = one ? base : path.join(base, at === '/' ? 'index.html' : path.normalize(at)); if (!f.startsWith(base) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); r.end(); return; } r.setHeader('content-type', TYPES[path.extname(f)] ?? 'application/octet-stream'); fs.createReadStream(f).pipe(r); }).listen(0, '127.0.0.1'); await new Promise(r => srv.once('listening', r));
const b = await chromium.launch({ channel: 'chromium', headless: true, args: ['--no-sandbox', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu', ...(process.env.LIVE_GPU ? ['--enable-features=Vulkan', '--use-angle=vulkan'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])] });
const p = await b.newPage({ viewport: Object.fromEntries((process.env.SIZE ?? '1920x1080').split('x').map((n, i) => [['width', 'height'][i], +n])) }), log = new Map(), t0 = Date.now(), say = s => log.set(s, (log.get(s) ?? 0) + 1);
p.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/favicon|404|powerPreference/.test(m.text())) say(`${m.type()}: ${m.text().slice(0, 300)}`); }); p.on('pageerror', e => say(`Seitenfehler: ${String(e.stack ?? e).slice(0, 400)}`)); p.on('crash', () => say('Seite abgestürzt'));
await p.addInitScript(([back, preset, engine, presets]) => { if (!localStorage.getItem('podracer-profile-v2')) localStorage.setItem('podracer-profile-v2', JSON.stringify({ gfx: { ...(presets ?? {}), preset, engine, backend: back === 'webgl' ? 'webgl' : 'auto', rev: 6 } })); }, [back, preset, engine, { ...PRESETS[preset], ...extra }]);
await p.goto(`http://127.0.0.1:${srv.address().port}/?bench=${track}&secs=${secs}`); const pre = p.locator('pre').first();
try { await pre.waitFor({ timeout: +(process.env.LIMIT ?? 420) * 1000 }); console.log(`== ${track} ${back} ${preset} ${engine} (${((Date.now() - t0) / 1000).toFixed(0)} s)\n${await pre.innerText()}`); } catch { console.log(`== ${track} ${back} ${preset}: KEIN ERGEBNIS im Zeitlimit`); }
if (process.env.PIC) await p.screenshot({ path: process.env.PIC }).catch(() => {});
console.log(log.size ? [...log].map(([k, n]) => `${n}x ${k}`).join('\n') : 'keine Meldungen'); await b.close(); srv.close();
