// Acceptance of plan step 1I: the game starts from the single file without the HQ folder, and fetches the HQ class from a web server.
//   npm run build && node tools/harness/klassen.mjs          (Playwright outside the project, see ref.mjs; PLAYWRIGHT_DIR)
// Three starts of dist/index.html with textures at 2048: opened as a file, served without hq/, served with hq/. Only the texture stage is
// waited for, nothing has to be drawn. Exit 1 when one of them does not behave.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..'), DIST = path.join(ROOT, 'dist');
const pw = [process.env.PLAYWRIGHT_DIR, '/root/pw', '/tmp/pw'].filter(Boolean).map(d => { try { return createRequire(path.join(d, 'x.js'))('playwright'); } catch { return null; } }).find(Boolean);
if (!pw) { console.error('Playwright fehlt, siehe ref.mjs'); process.exit(2); }
if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.error('dist/index.html fehlt: npm run build'); process.exit(2); }
const lone = fs.mkdtempSync(path.join(os.tmpdir(), 'einzeldatei-')); fs.copyFileSync(path.join(DIST, 'index.html'), path.join(lone, 'index.html'));
const TYPES = { '.html': 'text/html; charset=utf-8', '.json': 'application/json', '.avif': 'image/avif' };
const serve = dir => new Promise(r => { const s = http.createServer((q, a) => { const at = decodeURIComponent(new URL(q.url, 'http://x').pathname), f = path.join(dir, at === '/' ? 'index.html' : at); if (!f.startsWith(dir) || !fs.existsSync(f)) { a.writeHead(404); a.end(); return; } a.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] ?? 'application/octet-stream' }); fs.createReadStream(f).pipe(a); }).listen(0, '127.0.0.1', () => r(s)); });
const browser = await pw.chromium.launch({ channel: 'chromium', headless: true, args: ['--no-sandbox', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-vulkan=swiftshader', '--use-webgpu-adapter=swiftshader', '--use-gl=angle', '--use-angle=swiftshader', '--disable-vulkan-surface'] });
const [bare, full] = await Promise.all([serve(lone), serve(DIST)]); let bad = 0;
for (const [name, base, wantHq] of [['Einzeldatei per Doppelklick', pathToFileURL(path.join(lone, 'index.html')).href, false], ['Webserver ohne hq/', `http://127.0.0.1:${bare.address().port}/`, false], ['Webserver mit hq/', `http://127.0.0.1:${full.address().port}/`, true]]) {
  const page = await (await browser.newContext({ viewport: { width: 480, height: 270 } })).newPage(), said = [], got = [], wrong = [];
  page.on('console', m => said.push(m.text())); page.on('pageerror', e => wrong.push(String(e).slice(0, 200)));
  page.on('response', r => { if (/\/hq\//.test(r.url())) got.push([path.basename(new URL(r.url()).pathname), r.status()]); });
  await page.addInitScript(() => { try { localStorage.setItem('podracer-profile-v2', JSON.stringify({ gfx: { preset: 'custom', texRes: 2048, renderScale: 0.5, engine: 'next' } })); } catch { /* no storage: the basis is all this start can show */ } });
  const t0 = Date.now(); await page.goto(`${base}?bench=boonta&secs=1&nocache`, { waitUntil: 'load', timeout: 120000 });
  let line; while (Date.now() - t0 < 240000 && !(line = said.find(t => /textures \d+ ms/.test(t))) && !wrong.length) await new Promise(r => setTimeout(r, 250));
  const pictures = got.filter(([f, s]) => f.endsWith('.avif') && s === 200).length, photos = +(/(\d+) photos/.exec(line ?? '')?.[1] ?? 0);
  const ok = !!line && !wrong.length && photos > 0 && (wantHq ? pictures >= 9 : pictures === 0); if (!ok) bad++;
  console.log(`${ok ? 'BESTANDEN' : 'FEHLER   '} ${name}: ${photos} Fotosätze, ${pictures} HQ-Bilder geladen, ${/textures \d+ ms[^)]*/.exec(line ?? '')?.[0] ?? 'Texturen nicht fertig'}${wrong.length ? ' · ' + wrong[0] : ''}`);
  await page.close();
}
await browser.close(); bare.close(); full.close(); fs.rmSync(lone, { recursive: true, force: true }); process.exit(bad ? 1 : 0);
