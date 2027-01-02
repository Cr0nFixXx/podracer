// Drives a track with the autopilot of the test run (bench.ts) in the finished game and prints its numbers and every message (plan step 1P).
//   PLAYWRIGHT_DIR=/root/pw LIVE_GPU=1 node tools/harness/runde.mjs <track> <seconds> webgpu [preset] [engine]     needs `npm run build`
//   DIST=build in front takes another build: a folder, or one page with everything in it
//   SET="ssr=false;aa=\"fxaa\"" in front changes single settings of the level
//   WHY=1 in front says of every shader built while driving in which line it differs from one of the same name that was there before (issue #56)
import { createRequire } from 'node:module';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { build } from 'esbuild';
const { chromium } = createRequire(path.join(process.env.PLAYWRIGHT_DIR ?? '/tmp/pw', 'x.js'))('playwright');
const [track = 'boonta', secs = '20', back = 'webgpu', preset = 'high', engine = 'next'] = process.argv.slice(2), given = path.resolve(process.env.DIST ?? 'dist');
// Since issue #42 a build is a folder of many files (2026-12-31, issue #55: every request got the page, and no script loaded).
const page = fs.statSync(given, { throwIfNoEntry: false })?.isDirectory() ? path.join(given, 'index.html') : given, root = path.dirname(page);
if (!fs.existsSync(page)) { console.error(`kein Bau unter ${page}: erst npm run build`); process.exit(2); }
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', json: 'application/json', wasm: 'application/wasm', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', avif: 'image/avif', woff2: 'font/woff2', mp3: 'audio/mpeg', ogg: 'audio/ogg' };
/** the file a request asks for, never one outside the build */
const fileOf = url => { const f = path.join(root, path.normalize(decodeURIComponent(new URL(url, 'http://x').pathname))); return f.startsWith(root + path.sep) && fs.statSync(f, { throwIfNoEntry: false })?.isFile() ? f : null; };
// A save that only names a level keeps the values of „Hoch“: until 2026-12-26 every level measured the same.
const lib = await build({ stdin: { contents: "export { PRESETS } from './src/game/settings'", resolveDir: process.cwd() }, bundle: true, write: false, platform: 'node', format: 'esm', logLevel: 'error' });
const { PRESETS } = await import('data:text/javascript;base64,' + Buffer.from(lib.outputFiles[0].contents).toString('base64'));
if (!PRESETS[preset]) { console.error(`unbekannte Stufe ${preset} (${Object.keys(PRESETS).join(', ')})`); process.exit(2); }
// SET="ssr=false;shadows=1": single values on top of the level, to find out what one of them costs
const extra = Object.fromEntries((process.env.SET ?? '').split(';').filter(Boolean).map(t => { const i = t.indexOf('='); return [t.slice(0, i), JSON.parse(t.slice(i + 1))]; }));
const srv = http.createServer((q, r) => {
  const f = /^\/(\?|$)/.test(q.url) ? page : fileOf(q.url); if (!f) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f).slice(1)] ?? 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0, '127.0.0.1'); await new Promise(r => srv.once('listening', r));
const b = await chromium.launch({ channel: 'chromium', headless: true, args: ['--no-sandbox', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu', ...(process.env.LIVE_GPU ? ['--enable-features=Vulkan', '--use-angle=vulkan'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])] });
const p = await b.newPage({ viewport: { width: 1920, height: 1080 } }), log = new Map(), t0 = Date.now(), say = s => log.set(s, (log.get(s) ?? 0) + 1);
p.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/favicon|404|powerPreference/.test(m.text())) say(`${m.type()}: ${m.text().slice(0, 300)}`); }); p.on('pageerror', e => say(`Seitenfehler: ${String(e.stack ?? e).slice(0, 400)}`)); p.on('crash', () => say('Seite abgestürzt'));
await p.addInitScript(([back, preset, engine, presets]) => { if (!localStorage.getItem('podracer-profile-v2')) localStorage.setItem('podracer-profile-v2', JSON.stringify({ gfx: { ...(presets ?? {}), preset, engine, rev: 6 } })); }, [back, preset, engine, { ...PRESETS[preset], ...extra }]);
// (WHY: who asks for a shader while the race is on? Written down at the moment the renderer builds it.)
if (process.env.WHY) await p.addInitScript(() => {
  const late = (window.__late = []), t = setInterval(() => {
    const P = window.__podracer?.renderer?._pipelines; if (!P?.getForRender) return; clearInterval(t); const get = P.getForRender.bind(P);
    P.getForRender = (ro, ...rest) => {
      const n = P.caches.size, out = get(ro, ...rest); const G = window.__podracer; if (P.caches.size === n || !(G.bench?.frames > 0)) return out;
      const way = []; for (let o = ro.object; o && way.length < 12; o = o.parent) { const pod = G.pods?.find(q => q.visual?.group === o || q.visual?.root === o); way.push(pod ? `Racer ${pod.def?.id ?? '?'}` : o.name || o.type); } late.push(`${way.join(' < ')} | ${ro.material.name || ro.material.type} | ${ro.camera?.type === 'OrthographicCamera' ? 'Schatten' : ro.context?.textures?.length > 1 ? 'Vorpass' : ro.context?.textures?.[0]?.name || 'Bild'} | ${Object.keys(ro.object.geometry?.attributes ?? {}).join(',')} | Sekunde ${(G.raceTime ?? 0).toFixed(1)}`); return out;
    };
  }, 20);
});
await p.goto(`http://127.0.0.1:${srv.address().port}/?bench=${track}&secs=${secs}`); const pre = p.locator('pre').first();
try { await pre.waitFor({ timeout: +(process.env.LIMIT ?? 420) * 1000 }); console.log(`== ${track} ${back} ${preset} ${engine} (${((Date.now() - t0) / 1000).toFixed(0)} s)\n${await pre.innerText()}`); } catch { console.log(`== ${track} ${back} ${preset}: KEIN ERGEBNIS im Zeitlimit`); }
if (process.env.WHY) console.log((await p.evaluate(() => {
  const g = window.__podracer, known = g?.bench?.known, all = [...(g?.renderer?._pipelines?.caches ?? [])]; if (!known) return ['keine Auskunft: das Rennen ist schon weg'];
  const name = q => (q.fragmentProgram?.name || q.vertexProgram?.name || 'ohne Namen').replace(/_\d+$/, ''), text = q => [q.vertexProgram?.code ?? '', q.fragmentProgram?.code ?? ''], old = all.filter(([k]) => known.has(String(k))).map(([, q]) => q);
  const left = new Map(); g.scene?.traverse(o => { const w = o.userData?.left; if (w) { const k = `${o.name || o.material?.name || o.type} ${w}`; left.set(k, (left.get(k) ?? 0) + 1); } });
  return [`  aus ihrer Herde gegangen: ${[...left].map(([k, n]) => `${n}x ${k}`).join(' · ') || 'niemand'}`, ...(window.__late ?? []).map(l => `  gebaut für: ${l}`)].concat(all.filter(([k]) => !known.has(String(k))).map(([k, q]) => {
    const [v, f] = text(q), twins = old.filter(o => name(o) === name(q)); let best = null, why = twins.length ? '' : 'kein Zwilling';
    for (const o of twins) { const [a, b] = text(o); if (a === v && b === f) { why = `gleicher Shader, anderer Zustand: ${String(k).slice(-90)}`; best = null; break; } const A = (a === v ? b : a).split('\n'), B = (a === v ? f : v).split('\n'), at = B.findIndex((l, i) => l !== A[i]), n = B.filter((l, i) => l !== A[i]).length; if (!best || n < best.n) best = { n, t: `${a === v ? 'Bild' : 'Ecken'} Zeile ${at}: ${(A[at] ?? '').trim().slice(0, 120)}  ->  ${(B[at] ?? '').trim().slice(0, 120)}` }; }
    return `  ${name(q)} (${twins.length} Zwillinge) ${best ? `${best.n} Zeilen, ${best.t}` : why}`;
  }));
})).join('\n'));
if (process.env.PIC) await p.screenshot({ path: process.env.PIC }).catch(() => {});
console.log(log.size ? [...log].map(([k, n]) => `${n}x ${k}`).join('\n') : 'keine Meldungen'); await b.close(); srv.close();
