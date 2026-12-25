// Takes the acceptance probes of the open plan steps, compares them with their limits and says in one line each whether they pass.
//
//   npm run proben                    all of them on the real graphics card, report and pictures in User_Uploads/Bildproben/<YYMMDDhh>/
//   npm run proben 1G                 only one step (1D | 1F | 1G | 1H | 1M), several separated by a blank
//   node tools/harness/proben.mjs 1F --nur kugel      only the probe with this word in its name
//   node tools/harness/proben.mjs 1D --software [--rs 0.3]     without a graphics card (sandbox): small pictures in tools/harness/out/proben/
//
// Works on Windows, Linux and macOS without environment variables. Playwright is fetched into the temporary folder if it is missing.
import { execFileSync, execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, '../..'), OUT = path.join(HERE, 'out');
const args = process.argv.slice(2), software = args.includes('--software'), track = 'boonta', opt = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : args[i + 1]; };
const hours = opt('zeit', '0,360').split(',').map(Number); // --zeit 132,152: only these seconds of the day (one day = 360 s)
const rs = +opt('rs', software ? 0.3 : 1), tex = software ? 256 : 1024, de = (v, n = 1) => (Number.isFinite(v) ? v.toFixed(n).replace('.', ',') : 'keine Messung');

/** no graphics card behind the page */ const SLOW = /swiftshader|basic render|llvmpipe/i;
/** `ruft`: function of proben.ts and its arguments · `urteil`: values -> [passed (null = says nothing), text] */
const PROBEN = [
  { schritt: '1D', name: 'Verdeckung', query: 'aa=none&ao=1&contact=1&vol=0&sh=2', ruft: ['probeOcclusion'],
    urteil: w => [w.sonne_mittel_prozent < 2 && w.schatten_mittel_prozent > 0.5, `Flächen in der Sonne ändern sich mit Verdeckung um ${de(w.sonne_mittel_prozent, 2)} % (Grenze 2 %), im Schatten um ${de(w.schatten_mittel_prozent)} %`] },
  { schritt: '1F', name: 'Sonne in der Chromkugel', query: 'probe&tod=cycle&aa=none&ao=0&contact=0&vol=0&sh=1', ruft: ['probeSun'],
    urteil: w => [w.kugel_grad < 2 && w.himmel_grad < 2, `Sonne höchstens ${de(w.kugel_grad)}° neben der Schattenrichtung in der Kugel, ${de(w.himmel_grad)}° am Himmel, geprüft bei Tag, Abend und Morgen (Grenze 2°)`] },
  { schritt: '1F', name: 'Tageszeiten überblenden', query: 'tod=cycle&aa=none&ao=0&contact=0&vol=0&sh=1', ruft: ['probeFade', ...hours, software ? 4 : 0.5, 0.5], rs: software ? Math.min(rs, 0.2) : 0.5,
    urteil: w => [w.ende_abweichung_ev > 0.12 ? null : w.sprung_ev < 0.3, `größter Helligkeitssprung ${de(w.sprung_ev, 2)} EV in ${de(w.sprung_in_s)} s bei Sekunde ${de(w.sprung_bei_s, 0)}, geprüft Sekunde ${hours.join(' bis ')} (Grenze 0,3 EV)${w.ende_abweichung_ev > 0.12 ? `, aber grober und feiner Durchgang enden ${de(w.ende_abweichung_ev, 2)} EV auseinander` : ''}`] },
  { schritt: '1G', name: 'Kosten der Luft', query: 'aa=smaa&ao=1&contact=1&vol=3&sh=3', ruft: ['probeAir', software ? 4 : 160], rs: software ? Math.min(rs, 0.2) : 2,
    urteil: w => [software || w.stimmig !== 'ja' || /swiftshader|basic render|llvmpipe/i.test(w.karte) ? null : w.luft_ms < 1.2, `${de(w.luft_ms, 2)} ms bei ${w.breite} x ${w.hoehe} auf ${w.karte} (Grenze 1,2 ms)${/swiftshader|basic render|llvmpipe/i.test(w.karte) ? ', ohne Grafikkarte nicht wertbar' : w.stimmig !== 'ja' ? ', aber die GPU-Zeiten widersprechen sich oder fehlen, nicht wertbar' : `, ganzes Bild ${de(w.bild_mit_ms)} ms`}`] },
  { schritt: '1H', name: 'Kosten des Material-Kerns', query: 'aa=smaa&ao=1&contact=1&vol=3&sh=3&sd=2', ruft: ['probeCore', software ? 6 : 240], rs: software ? Math.min(rs, 0.2) : 2,
    urteil: w => [software || w.stimmig !== 'ja' || SLOW.test(w.karte) ? null : w.kern_ms < 1, `Material-Kern ${de(w.kern_ms, 2)} ms bei ${w.breite} x ${w.hoehe} auf ${w.karte} (Richtwert 1,0 ms). Ganzes Bild ${de(w.bild_ms)} ms: Vorpass ${de(w.vorpass_ms)}, Hauptbild mit Schatten ${de(w.hauptbild_ms)}, Rest ${de(w.rest_ms)}${SLOW.test(w.karte) ? ', ohne Grafikkarte nicht wertbar' : w.stimmig !== 'ja' ? ', aber die Zeiten passen nicht zusammen' : ''}`] },
  { schritt: '1M', name: 'Schärfe bei 500 km/h', query: 'aa=smaa&mb=1&ao=0&contact=0&vol=0&sh=1', ruft: ['probeFast', 139, software ? 8 : 24],
    urteil: w => [w.pod_kanten_prozent >= 85 && w.boden_kanten_prozent <= 80, `eigener Pod behält ${de(w.pod_kanten_prozent, 0)} % seiner Kanten bei ${de(w.km_h, 0)} km/h (mindestens 85 %), der Boden in Fahrtrichtung ${de(w.boden_kanten_prozent, 0)} % (höchstens 80 %, sonst fehlt die Unschärfe)`] },
];
const asked = args.filter((a, i) => /^1[DFGHM]$/i.test(a) && !args[i - 1]?.startsWith('--')).map(a => a.toUpperCase()), part = opt('nur', ''), list = PROBEN.filter(p => (!asked.length || asked.includes(p.schritt)) && p.name.toLowerCase().includes(part.toLowerCase()));
if (!list.length) { console.error(`Keine Probe passt. Es gibt: ${PROBEN.map(p => `${p.schritt} ${p.name}`).join(', ')}`); process.exit(2); }

function playwright() {
  const own = path.join(os.tmpdir(), 'pw'), look = () => { for (const d of [process.env.PLAYWRIGHT_DIR, ROOT, '/tmp/pw', own].filter(Boolean)) try { return createRequire(path.join(d, 'x.js'))('playwright'); } catch { /* next place */ } return null; };
  const have = look(); if (have) return have;
  console.log('Playwright fehlt und wird einmalig geladen …'); fs.mkdirSync(own, { recursive: true });
  execSync(`npm install --no-audit --no-fund --prefix "${own}" playwright`, { stdio: 'inherit' }); execSync(`npx --prefix "${own}" playwright install chromium`, { stdio: 'inherit' });
  const now = look(); if (!now) { console.error(`Playwright ließ sich nicht laden (${own}).`); process.exit(2); } return now;
}
const { chromium } = playwright();
execFileSync(process.execPath, [path.join(HERE, 'build.mjs'), 'game'], { stdio: 'inherit' });
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.avif': 'image/avif' };
const server = http.createServer((q, r) => { const at = new URL(q.url, 'http://x').pathname, f = path.join(at.startsWith('/hq/') ? path.join(HERE, '../../public/hq') : OUT, path.basename(at)); if (!TYPES[path.extname(f)] || !fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)], 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(r); });
await new Promise(r => server.listen(0, '127.0.0.1', r));
const SOFT = ['--enable-features=Vulkan', '--use-vulkan=swiftshader', '--use-webgpu-adapter=swiftshader', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-watchdog'];

/** (`fast` in the sandbox: fewer rivals and simple shapes, 2 GB hold no more; what is measured does not depend on it) */
const query = p => `engine=next&${software ? 'fast&' : ''}${p.query}&tex=${tex}&rs=${p.rs ?? rs}`;
/** One browser per probe: the memory of a world is only given back with the process. */
async function take(p) {
  const t0 = Date.now(), host = await chromium.launchServer({ channel: 'chromium', headless: true, args: ['--no-sandbox', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu', '--enable-webgpu-developer-features', ...(software ? SOFT : [])] }), log = [];
  try {
    const page = await (await chromium.connect(host.wsEndpoint())).newPage({ viewport: { width: 1280, height: 720 } }); page.setDefaultTimeout(software ? 1500000 : 300000);
    page.on('console', m => { if (m.type() === 'error') log.push(m.text().slice(0, 400)); }); page.on('pageerror', e => log.push(String(e.stack ?? e).slice(0, 400))); page.on('crash', () => log.push('Seite abgestürzt'));
    await page.addInitScript(() => { let s = 20261224; Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; });
    await page.goto(`http://127.0.0.1:${server.address().port}/game.html?${query(p)}`); await page.waitForFunction(() => typeof window.refShot === 'function');
    const r = await page.evaluate(([f, id, rest]) => window[f](window.trackIndex(id), ...rest), [p.ruft[0], track, p.ruft.slice(1)]);
    const [gut, text] = p.urteil(r.werte); return { ...p, gut: log.length ? false : gut, text: log.length ? `${text} · ${log.length} Fehlermeldungen: ${log[0]}` : text, werte: r.werte, bilder: r.bilder, meldungen: log, sekunden: Math.round((Date.now() - t0) / 1000) };
  } catch (e) { return { ...p, gut: false, text: `abgebrochen: ${String(e.message ?? e).split('\n')[0]}`, werte: {}, bilder: {}, meldungen: log, sekunden: Math.round((Date.now() - t0) / 1000) }; }
  finally { await host.kill(); }
}

const now = new Date(), two = v => String(v).padStart(2, '0'), stamp = `${two(now.getFullYear() % 100)}${two(now.getMonth() + 1)}${two(now.getDate())}${two(now.getHours())}`;
const dir = software ? path.join(OUT, 'proben') : path.join(ROOT, 'User_Uploads/Bildproben', stamp); fs.mkdirSync(dir, { recursive: true });
let commit = '?'; try { commit = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: ROOT }).toString().trim(); } catch { /* no git here */ }
const file = path.join(dir, 'proben.json'), report = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : { proben: {} }, lines = [];
for (const p of list) {
  console.log(`${p.schritt} ${p.name} …`); const r = await take(p), word = r.gut === null ? 'offen' : r.gut ? 'BESTANDEN' : 'NICHT BESTANDEN';
  for (const [n, url] of Object.entries(r.bilder)) fs.writeFileSync(path.join(dir, `${p.schritt}_${n}.jpg`), Buffer.from(url.split(',')[1], 'base64'));
  report.proben[`${p.schritt} ${p.name}`] = { bestanden: r.gut, text: r.text, werte: r.werte, meldungen: r.meldungen, parameter: query(p), stand: commit, zeit: new Date().toISOString(), sekunden: r.sekunden };
  fs.writeFileSync(file, JSON.stringify(report, null, 1) + '\n'); lines.push(`${p.schritt}  ${word.padEnd(15)}  ${r.text}`); console.log(`    ${word}: ${r.text} [${r.sekunden} s]`);
}
server.close();
console.log(`\n===== Bitte diesen Block kopieren =====\nAbnahmeproben ${now.toISOString().slice(0, 16)} · Stand ${commit} · ${software ? 'Software-Renderer' : 'Grafikkarte'}\n${lines.join('\n')}\n=======================================\nBilder: ${path.relative(ROOT, dir)}`);
process.exit(lines.some(l => l.includes('NICHT BESTANDEN')) ? 1 : 0);
