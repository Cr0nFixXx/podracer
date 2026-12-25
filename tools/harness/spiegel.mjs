// Acceptance of plan step 1J: no sky in the reflections of a tunnel, dry rock does not mirror, wet ground does.
//   node tools/harness/spiegel.mjs [webgl]     (Playwright outside the project; pictures in tools/harness/out/spiegel/) – about a minute
import { createRequire } from 'node:module';
import { build } from 'esbuild';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), OUT = path.join(HERE, 'out/spiegel'), gl = process.argv.includes('webgl'); fs.mkdirSync(OUT, { recursive: true });
const pw = [process.env.PLAYWRIGHT_DIR, '/root/pw', '/tmp/pw'].filter(Boolean).map(d => { try { return createRequire(path.join(d, 'x.js'))('playwright'); } catch { return null; } }).find(Boolean); if (!pw) { console.error('Playwright fehlt, siehe ref.mjs'); process.exit(2); }
await build({ entryPoints: [path.join(HERE, 'spiegel.ts')], bundle: true, format: 'esm', loader: { '.jpg': 'dataurl', '.webp': 'dataurl', '.avif': 'dataurl' }, outfile: path.join(OUT, 'spiegel.js'), logLevel: 'error' });
const server = http.createServer((q, a) => { const js = q.url.endsWith('.js'); a.writeHead(200, { 'Content-Type': js ? 'text/javascript' : 'text/html' }); a.end(js ? fs.readFileSync(path.join(OUT, 'spiegel.js')) : '<!doctype html><link rel=icon href="data:,"><body><script type=module src=/spiegel.js></script>'); }).listen(0, '127.0.0.1'); await new Promise(r => server.on('listening', r));
const browser = await pw.chromium.launch({ channel: 'chromium', headless: true, args: ['--no-sandbox', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-vulkan=swiftshader', '--use-webgpu-adapter=swiftshader', '--use-gl=angle', '--use-angle=swiftshader', '--disable-vulkan-surface'] });
const page = await browser.newPage({ viewport: { width: 480, height: 270 } }), said = []; page.setDefaultTimeout(600000); page.on('console', m => { if (m.type() === 'error' || /error/i.test(m.text())) said.push(m.text().slice(0, 300)); }); page.on('pageerror', e => said.push(String(e).slice(0, 300)));
await page.goto(`http://127.0.0.1:${server.address().port}/${gl ? '?webgl' : ''}`); await page.waitForFunction(() => window.ready);
const save = (n, url) => fs.writeFileSync(path.join(OUT, `${n}.png`), Buffer.from(url.split(',')[1], 'base64')); let bad = 0; const say = (ok, text) => { if (!ok) bad++; console.log(`${ok ? 'BESTANDEN' : 'FEHLER   '} ${text}`); };
const t = await page.evaluate(() => window.tube()); save('tunnel_innen', t.inside.url); save('tunnel_ohne_raum', t.outside.url);
const share = (a, b) => 100 * a.sky / Math.max(0.01, b.sky);
say(t.outside.chrome.sky > 60, `Vergleich ohne Raum: Chromkugel zeigt den Himmel (${t.outside.chrome.sky.toFixed(0)} von 255)`);
say(share(t.inside.chrome, t.outside.chrome) < 4, `Himmel in der Chromkugel im Tunnel: ${share(t.inside.chrome, t.outside.chrome).toFixed(1)} % (Grenze 4 %)`);
say(share(t.inside.rock, t.outside.rock) < 6, `Himmelslicht auf trockenem Fels im Tunnel: ${share(t.inside.rock, t.outside.rock).toFixed(1)} % (Grenze 6 %)`);
say(t.inside.chrome.peak > 3 * t.inside.chrome.mean && t.inside.chrome.mean > 6, `Lampen in der Chromkugel: hellste Stelle ${t.inside.chrome.peak.toFixed(0)}, Mittel ${t.inside.chrome.mean.toFixed(0)}`);
const f = {}; for (const [n, rough] of [['trocken', 0.85], ['nass', 0.08]]) for (const on of [true, false]) { const v = await page.evaluate(([a, b]) => window.floor(a, b), [rough, on]); f[n + on] = v.red; save(`boden_${n}_${on ? 'mit' : 'ohne'}`, v.url); }
say(Math.abs(f.trockentrue - f.trockenfalse) < 1.5, `Trockener Fels: Rot ${f.trockentrue.toFixed(1)} mit und ${f.trockenfalse.toFixed(1)} ohne Spiegelung (Unterschied unter 1,5)`);
say(f.nasstrue - f.nassfalse > 12, `Nasser Boden: Rot ${f.nasstrue.toFixed(1)} mit und ${f.nassfalse.toFixed(1)} ohne Spiegelung (Unterschied über 12)`);
say(!said.length, said.length ? `Meldungen der Seite: ${said.slice(0, 3).join(' | ')}` : 'keine Fehlermeldungen'); await browser.close(); server.close(); process.exit(bad ? 1 : 0);
