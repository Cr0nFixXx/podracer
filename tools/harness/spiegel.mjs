// Acceptance of the plan steps 1J and 1K: no sky in the reflections of a tunnel, dry rock does not mirror, wet ground does; dust is lit by
// the sun through its shadows, glows against the light and takes the colour of a nozzle beside it.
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
const save = (n, url) => fs.writeFileSync(path.join(OUT, `${gl ? 'gl_' : ''}${n}.png`), Buffer.from(url.split(',')[1], 'base64')); let bad = 0; const say = (ok, text) => { if (!ok) bad++; console.log(`${ok ? 'BESTANDEN' : 'FEHLER   '} ${text}`); };
const t = await page.evaluate(() => window.tube()); save('tunnel_innen', t.inside.url); save('tunnel_ohne_raum', t.outside.url);
const share = (a, b) => 100 * a.sky / Math.max(0.01, b.sky);
say(t.outside.chrome.sky > 60, `Vergleich ohne Raum: Chromkugel zeigt den Himmel (${t.outside.chrome.sky.toFixed(0)} von 255)`);
say(share(t.inside.chrome, t.outside.chrome) < 4, `Himmel in der Chromkugel im Tunnel: ${share(t.inside.chrome, t.outside.chrome).toFixed(1)} % (Grenze 4 %)`);
say(share(t.inside.rock, t.outside.rock) < 6, `Himmelslicht auf trockenem Fels im Tunnel: ${share(t.inside.rock, t.outside.rock).toFixed(1)} % (Grenze 6 %)`);
say(t.inside.chrome.peak > 3 * t.inside.chrome.mean && t.inside.chrome.mean > 6, `Lampen in der Chromkugel: hellste Stelle ${t.inside.chrome.peak.toFixed(0)}, Mittel ${t.inside.chrome.mean.toFixed(0)}`);
const f = {}; for (const [n, rough] of [['trocken', 0.85], ['nass', 0.08]]) for (const on of [true, false]) { const v = await page.evaluate(([a, b]) => window.floor(a, b), [rough, on]); f[n + on] = v.red; save(`boden_${n}_${on ? 'mit' : 'ohne'}`, v.url); }
say(Math.abs(f.trockentrue - f.trockenfalse) < 1.5, `Trockener Fels: Rot ${f.trockentrue.toFixed(1)} mit und ${f.trockenfalse.toFixed(1)} ohne Spiegelung (Unterschied unter 1,5)`);
say(f.nasstrue - f.nassfalse > 12, `Nasser Boden: Rot ${f.nasstrue.toFixed(1)} mit und ${f.nassfalse.toFixed(1)} ohne Spiegelung (Unterschied über 12)`);
const c = {}; for (const [n, a] of [['wolke_schatten', [false, false]], ['wolke_klassisch', [false, false, false]], ['wolke_gegenlicht', [true, false]], ['wolke_duese', [false, true]], ['sturm_dunkel', [false, false, true, 0]], ['sturm_blitz', [false, false, true, 1]]]) { c[n] = await page.evaluate(q => window.cloud(...q), a); save(n, c[n].url); }
const s0 = c.wolke_schatten, sk = c.wolke_klassisch, sb = c.wolke_gegenlicht, sd = c.wolke_duese, part = s0.left.light / Math.max(1, s0.right.light);
say(s0.left.area > 1500 && s0.right.area > 1500, `Wolken im Bild: ${s0.left.area} und ${s0.right.area} Bildpunkte`);
say(part > 0.25 && part < 0.8, `Staub im Schatten einer Wand: ${(part * 100).toFixed(0)} % der Helligkeit in der Sonne (alte Kette ${(100 * sk.left.light / Math.max(1, sk.right.light)).toFixed(0)} %)`);
say(Math.abs(s0.right.light / Math.max(1, sk.right.light) - 1) < 0.25, `Staub in offener Sonne: ${s0.right.light.toFixed(0)} gegen ${sk.right.light.toFixed(0)} in der alten Kette (Abweichung unter 25 %)`);
say(sb.right.light > s0.right.light * 1.08 && sb.right.light < s0.right.light * 1.6, `Staub im Gegenlicht: ${sb.right.light.toFixed(0)} gegen ${s0.right.light.toFixed(0)} mit der Sonne im Rücken (8 bis 60 % heller)`);
say(sd.left.red > s0.left.red + 12, `Düse neben dem Staub: Rotanteil ${sd.left.red.toFixed(0)} gegen ${s0.left.red.toFixed(0)}`);
const da = c.sturm_dunkel, bl = c.sturm_blitz;
say(bl.left.light > da.left.light * 1.25, `Blitz auf Staub im Schatten: ${da.left.light.toFixed(0)} -> ${bl.left.light.toFixed(0)}`);
say(bl.haze > da.haze + 15, `Blitz im Dunst: ${da.haze.toFixed(0)} -> ${bl.haze.toFixed(0)}`);
const w = await page.evaluate(() => window.wash(0, 1)), idle = await page.evaluate(() => window.wash(0, 0.35)), flat = v => v.middle / Math.max(1, v.rim), k0 = flat(w.before), k = flat(w.after), ki = flat(idle.after); save('staub_vorher', w.url); save('staub_leerlauf', idle.url2); save('staub_vollschub', w.url2);
if (w.compute) {
  say(k < k0 * 0.5, `Abwind bei Vollschub nach 0,7 s: Mitte zu Rand ${k0.toFixed(2)} -> ${k.toFixed(2)} (unter der Hälfte)`);
  say(ki > k0 * 0.3 && ki < k0 * 0.9, `Abwind im Leerlauf: ${k0.toFixed(2)} -> ${ki.toFixed(2)} (dünner, aber nicht leer: 30 bis 90 %)`);
} else say(Math.abs(k - k0) < 0.12, `WebGL2 ohne Kraftfeld: Staub bleibt auf seiner Bahn (${k0.toFixed(2)} -> ${k.toFixed(2)})`);
say(w.room >= 30000 && w.cpu < 0.5, `${w.room} Partikel: ${w.cpu.toFixed(3)} ms CPU je Bild für Geburten und Übergabe (Grenze 0,5 ms)`);
say(!said.length, said.length ? `Meldungen der Seite: ${said.slice(0, 3).join(' | ')}` : 'keine Fehlermeldungen'); await browser.close(); server.close(); process.exit(bad ? 1 : 0);
