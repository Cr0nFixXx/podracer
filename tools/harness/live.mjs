// A harness page that stays open (2026-12-25): on a machine without a graphics card loading a track takes minutes, a further picture
// only seconds. The page is loaded once, after that every command goes to a local control port.
//
//   node tools/harness/live.mjs start "engine=next&fast&tex=256" 960x540    (runs until `stop`, start it in the background)
//   node tools/harness/live.mjs shot  boonta start /tmp/a.jpg               track, view (start | tempo | kurve | landschaft or any view of game.ts), file
//   node tools/harness/live.mjs eval  "return __podracer.gfx.engine"        any code in the page, `g` is the running game
//   node tools/harness/live.mjs again /tmp/b.jpg "g.scene.fog = null"       change something in the running scene, draw it again and take a picture
//   node tools/harness/live.mjs snap  /tmp/c.jpg                            the picture as it stands, without drawing again (after an `eval` that drives)
//   node tools/harness/live.mjs profil "for (let i = 0; i < 60; i++) { g.update(1/60); g.render(1/60); await 0; }"     which function takes the time
//   node tools/harness/live.mjs log                                         messages of the page since the last call
//   node tools/harness/live.mjs limits "ultra&engine=next&tod=night" [tracks]  textures per shader stage in every world, needs `start … dry`
//   node tools/harness/live.mjs cpu 60                                      where the processor spends a picture, by function (own time, and with what it calls)
//   node tools/harness/live.mjs stop
//
// `start "<query>" 1280x720 dry`: every shader is written but none is compiled or drawn. A world takes ten seconds then, not minutes.
// WebGPU allows 16 textures per stage; a material above that is not drawn at all (2026-12-25: the country beside the road was gone).
//
// Build the page first: node tools/harness/build.mjs game. Needs Playwright outside the project (see ref.mjs). LIVE_GPU=1 uses the real card.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), OUT = path.join(HERE, 'out'), PORT = +(process.env.LIVE_PORT ?? 5199);
const [cmd, ...rest] = process.argv.slice(2);

if (cmd !== 'start') {
  const body = JSON.stringify({ cmd, rest: cmd === 'shot' ? [rest[0], rest[1], path.resolve(rest[2] ?? 'live.jpg')] : cmd === 'again' ? [path.resolve(rest[0]), rest[1] ?? ''] : rest });
  const req = http.request({ host: '127.0.0.1', port: PORT, method: 'POST', timeout: 1200000 }, r => { r.on('data', d => process.stdout.write(d)); r.on('end', () => { console.log(); process.exit(r.statusCode === 200 ? 0 : 1); }); });
  req.on('error', e => { console.error(`Keine Sitzung auf Port ${PORT}: ${e.message}`); process.exit(2); }); req.end(body);
} else {
  const load = () => { for (const d of [process.env.PLAYWRIGHT_DIR, '/tmp/pw', process.cwd()].filter(Boolean)) try { return createRequire(path.join(d, 'x.js'))('playwright'); } catch { /* next place */ } console.error('Playwright fehlt, siehe ref.mjs'); process.exit(2); };
  const { chromium } = load(), [w, h] = (rest[1] ?? '960x540').split('x').map(Number);
  const pages = http.createServer((q, r) => { const at = new URL(q.url, 'http://x').pathname, f = path.join(at.startsWith('/hq/') ? path.join(HERE, '../../public/hq') : OUT, path.basename(at)); if (!fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html; charset=utf-8' : f.endsWith('.avif') ? 'image/avif' : f.endsWith('.json') ? 'application/json' : 'text/javascript; charset=utf-8', 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(r); });
  await new Promise(r => pages.listen(0, '127.0.0.1', r));
  const browser = await chromium.launchServer({ channel: 'chromium', headless: true, args: ['--no-sandbox', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu', ...(process.env.LIVE_GPU ? (process.platform === 'linux' ? ['--enable-features=Vulkan', '--use-angle=vulkan'] : []) : ['--enable-features=Vulkan', '--use-vulkan=swiftshader', '--use-webgpu-adapter=swiftshader', '--use-angle=swiftshader', '--disable-gpu-watchdog'])] });
  const p = await (await chromium.connect(browser.wsEndpoint())).newPage({ viewport: { width: w, height: h } }), log = [];
  p.setDefaultTimeout(1200000);
  p.on('console', m => { if (m.type() !== 'debug') log.push(`${m.type()}: ${m.text().slice(0, 500)}`); }); p.on('pageerror', e => log.push('pageerror: ' + String(e.stack ?? e).slice(0, 600))); p.on('crash', () => log.push('Seite abgestürzt'));
  // the same throw of the dice in every session, so that two pictures can be compared
  await p.addInitScript(() => { let s = 20261224; Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; });
  if (rest.includes('dry')) await p.addInitScript(check => {
    if (typeof GPUDevice === 'undefined') return;
    const P = GPUDevice.prototype, make = P.createRenderPipeline, shader = P.createShaderModule, known = new WeakMap();
    const tiny = d => { let t = known.get(d); if (!t) { const m = shader.call(d, { code: '@vertex fn v() -> @builtin(position) vec4f { return vec4f(); } @fragment fn f() -> @location(0) vec4f { return vec4f(); }' }); t = { m, p: make.call(d, { layout: 'auto', vertex: { module: m }, fragment: { module: m, targets: [{ format: 'rgba16float' }] } }) }; known.set(d, t); } return t; };
    // (`dry wgsl`: the text of every shader is still read and checked, so that one the real card would refuse does not pass. Needs some 400 MB more.)
    P.createShaderModule = function (d) {
      if (check) shader.call(this, d).getCompilationInfo().then(i => { for (const e of i.messages) if (e.type === 'error') console.error(`WGSL ${d.label ?? ''} Zeile ${e.lineNum}: ${e.message} | ${d.code.split('\n')[e.lineNum - 1]?.trim().slice(0, 200)}`); });
      return tiny(this).m;
    }; P.createRenderPipeline = function () { return tiny(this).p; }; P.createRenderPipelineAsync = async function () { return tiny(this).p; };
  }, rest.includes('wgsl'));
  await p.goto(`http://127.0.0.1:${pages.address().port}/game.html?${rest[0] ?? 'engine=next&fast'}`); await p.waitForFunction(() => typeof window.refShot === 'function');
  let last = null; // [track, view] of the picture `again` repeats
  const save = f => p.screenshot({ path: f, type: f.endsWith('.png') ? 'png' : 'jpeg', ...(f.endsWith('.png') ? {} : { quality: 92 }), timeout: 600000 });
  const run = code => p.evaluate(c => new Function('g', `return (async () => { ${c} })()`)(window.__podracer), code);
  const does = {
    shot: async ([track, view, file]) => { const i = await p.evaluate(t => window.trackIndex(t), track); if (i < 0) throw new Error('unbekannte Strecke ' + track); last = [i, view]; const known = ['start', 'tempo', 'kurve', 'landschaft'].includes(view), info = await p.evaluate(([n, v, r]) => (r ? window.refShot(n, v) : window.track(n, v)), [i, view, known]); await save(file); return `${info ?? ''}`.slice(0, 300); },
    again: async ([file, code]) => { const r = code ? await run(code) : undefined; if (!last) throw new Error('erst ein Bild mit shot'); await p.evaluate(([n, v, k]) => (k ? window.refShot(n, v) : window.track(n, v)), [...last, ['start', 'tempo', 'kurve', 'landschaft'].includes(last[1])]); await save(file); return r === undefined ? 'ok' : JSON.stringify(r); },
    snap: async ([file]) => { await save(path.resolve(file)); return 'ok'; },
    eval: async ([code]) => JSON.stringify(await run(code), null, 1) ?? 'undefined',
    // where does the main thread spend its time while `code` runs? Own time and time with everything called from there, in per cent.
    profil: async ([code, file]) => {
      const c = await p.context().newCDPSession(p); await c.send('Profiler.enable'); await c.send('Profiler.setSamplingInterval', { interval: 250 }); await c.send('Profiler.start');
      const r = await run(code), { profile } = await c.send('Profiler.stop'); await c.detach(); if (file) fs.writeFileSync(path.resolve(file), JSON.stringify(profile));
      const by = new Map(profile.nodes.map(n => [n.id, n])), own = new Map(), sum = new Map(), up = new Map(), step = profile.timeDeltas; for (const n of profile.nodes) for (const k of n.children ?? []) up.set(k, n.id);
      const name = n => `${n.callFrame.functionName || '(ohne Namen)'} :${n.callFrame.lineNumber + 1}`; let all = 0;
      profile.samples.forEach((id, i) => { const d = Math.max(0, step[i] ?? 0), seen = new Set(); if (by.get(id).callFrame.functionName === '(idle)') return; all += d; own.set(name(by.get(id)), (own.get(name(by.get(id))) ?? 0) + d); for (let k = id; k !== undefined; k = up.get(k)) { const q = name(by.get(k)); if (!seen.has(q)) { seen.add(q); sum.set(q, (sum.get(q) ?? 0) + d); } } });
      const top = (m, n) => [...m].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `${(v / all * 100).toFixed(1).padStart(6)} %  ${k}`).join('\n');
      return `${r === undefined ? '' : JSON.stringify(r) + '\n'}-- eigene Zeit (${(all / 1000).toFixed(0)} ms gesamt)\n${top(own, 26)}\n-- mit allem, was von dort aufgerufen wird\n${top(sum, 46)}`;
    },
    limits: async ([query, list], say) => {
      const all = await p.evaluate(() => window.trackIds()), ids = list ? list.split(',').filter(t => all.includes(t)) : all; let bad = 0;
      for (const id of ids) {
        const r = await p.evaluate(async ([t, q]) => {
          history.replaceState(null, '', '?' + q); await window.track(window.trackIndex(t), 'a');
          const best = {}; for (const [code, stage] of window.__podracer.renderer._pipelines.programs.fragment) { const n = (stage.name || 'ohne Namen').replace(/_\d+$/, ''), c = [...code.matchAll(/var\s+\w+\s*:\s*texture_(?!storage)/g)].length; best[n] = Math.max(best[n] ?? 0, c); }
          const top = Object.entries(best).sort((a, b) => b[1] - a[1]).slice(0, 4), casts = []; window.__podracer.scene.traverse(l => { if (l.isLight && l.castShadow && !l.isDirectionalLight) casts.push(l.name || l.type); });
          const own = [...window.__podracer.renderer._pipelines.programs.fragment].filter(([, s]) => (s.name ?? '').replace(/_\d+$/, '') === top[0][0]).map(([c]) => c.match(/var\s+\w+\s*:\s*texture_(?!storage)\w+/g) ?? []).sort((a, b) => b.length - a.length)[0], depth = own.filter(t => t.includes('depth')).length;
          top.push([`(${top[0][0]}: davon Schattenkarten`, `${depth}, Schattenlampen ${casts.length})`]); return top;
        }, [id, query]);
        if (r[0][1] > 16) bad++; const wgsl = [...new Set(log.filter(l => /WGSL|exceed|limit/i.test(l)))].slice(0, 4); log.length = 0; say(`${id.padEnd(12)} ${r[0][1] > 16 ? 'ZU VIELE' : 'ok      '} ${r.map(([n, c]) => `${n} ${c}`).join(' · ')}${wgsl.length ? '\n   ' + wgsl.join('\n   ') : ''}`);
      }
      return `${ids.length} Strecken, ${bad} über 16 Texturen`;
    },
    log: async () => log.splice(0).join('\n') || 'keine Meldungen',
    // where the processor spends a picture: `cpu 60 ["code run before every picture"]`, own time and time with everything called, in ms per picture
    cpu: async ([n = '60', code = '']) => {
      const c = await p.context().newCDPSession(p); await c.send('Profiler.enable'); await c.send('Profiler.setSamplingInterval', { interval: 250 }); await c.send('Profiler.start');
      const ms = await p.evaluate(async ([k, t]) => { const g = window.__podracer, f = new Function('g', 'i', t); let sum = 0; for (let i = 0; i < k; i++) { f(g, i); const a = performance.now(); g.render(1 / 60); sum += performance.now() - a; await new Promise(q => setTimeout(q, 0)); } return sum / k; }, [+n, code]);
      const { profile } = await c.send('Profiler.stop'); await c.detach(); const nodes = new Map(profile.nodes.map(x => [x.id, { ...x, ms: 0 }])), up = new Map();
      for (const x of profile.nodes) for (const k of x.children ?? []) up.set(k, x.id);
      profile.samples.forEach((id, i) => { nodes.get(id).ms += (profile.timeDeltas[i] ?? 0) / 1000 / +n; });
      const name = x => `${x.callFrame.functionName || '(ohne Namen)'} ${x.callFrame.url ? ':' + (x.callFrame.lineNumber + 1) : ''}`, own = new Map(), all = new Map();
      for (const x of nodes.values()) { if (!x.ms) continue; own.set(name(x), (own.get(name(x)) ?? 0) + x.ms); const seen = new Set(); for (let k = x.id; k !== undefined; k = up.get(k)) { const m = name(nodes.get(k)); if (!seen.has(m)) { seen.add(m); all.set(m, (all.get(m) ?? 0) + x.ms); } } }
      const top = (m, k) => [...m].filter(([a]) => !/^\((program|idle|root)\)/.test(a)).sort((a, b) => b[1] - a[1]).slice(0, k).map(([a, v]) => `${v.toFixed(2).padStart(7)}  ${a}`).join('\n');
      return `Zeichnen ${ms.toFixed(2)} ms je Bild (${n} Bilder)\n-- eigene Zeit\n${top(own, 32)}\n-- mit allem Aufgerufenen\n${top(all, 44)}`;
    },
  };
  http.createServer((q, r) => { let t = ''; q.on('data', d => { t += d; }); q.on('end', async () => {
    const { cmd: c, rest: a } = JSON.parse(t), t0 = Date.now();
    if (c === 'stop') { r.end('beendet'); await browser.kill(); process.exit(0); }
    try { const o = await does[c](a, line => r.write(line + '\n')); r.end(`${o}\n[${((Date.now() - t0) / 1000).toFixed(1)} s, ${log.length} Meldungen]`); } catch (e) { if (!r.headersSent) r.writeHead(500); r.end(`FEHLER ${String(e.message ?? e).split('\n').slice(0, 6).join('\n')}`); }
  }); }).listen(PORT, '127.0.0.1', () => console.log('bereit'));
}
