// What does every single pass of a picture cost on the card? (2026-12-26, plan step 1P; the tool for 4B and 4C)
//   LIVE_GPU=1 PLAYWRIGHT_DIR=/root/pw node tools/harness/kosten.mjs "<query>" <track> <view> [frames]      e.g. "engine=next&preset=high" boonta start 40
// Draws one standing view again and again and gives each pass its own pair of time stamps. The passes run one after the other on the card,
// so their sum is close to the time of the picture. Needs a card with `timestamp-query`, nothing else may use it meanwhile.
// TEILE=1 hides every material once and says how much faster the picture gets without it (and what is left at a sixteenth of the pixels).
// ABLAUF=1 prints when each pass begins and ends within the picture. Gaps: the card waits for the processor or for an earlier pass.
// SET="a=1;b=false" changes single settings on top, WITH="<code>" runs code first (`g` is the game). JSON=<file> keeps the numbers.
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const [query = 'engine=next&preset=high', track = 'boonta', view = 'start', frames = '40'] = process.argv.slice(2), here = path.dirname(new URL(import.meta.url).pathname);
const port = process.env.LIVE_PORT ?? '5290', env = { ...process.env, LIVE_PORT: port }, live = (...a) => execFileSync('node', [path.join(here, 'live.mjs'), ...a], { env, encoding: 'utf8', timeout: 600000, maxBuffer: 1 << 26 });
const session = spawn('node', [path.join(here, 'live.mjs'), 'start', query, process.env.SIZE ?? '1920x1080'], { env, stdio: ['ignore', 'pipe', 'inherit'], detached: true });
await new Promise((ok, no) => { session.stdout.on('data', d => { if (String(d).includes('bereit')) ok(); }); session.on('exit', c => no(new Error('Sitzung beendet ' + c))); });

const probe = async (g, n) => {
  const r = g.renderer, b = r.backend, open = b.beginTimer(), pool = b.timestampQueryPool; let now = '?', px = '', list = [];
  const old = r.inspector, take = pool.allocateQueries.bind(pool);
  // the pass that begins says its name right before it asks for its two time stamps
  const names = Object.create(old); names.beginRender = function (uid, scene, camera, target) { const s = scene.name || scene.material?.name || scene.type || '?'; now = s; px = target ? `${target.width}x${target.height}` : 'Bildschirm'; };
  r._inspector = names;
  pool.allocateQueries = () => { const at = take(); if (at === null) return at; const t = { pending: 1, ended: true, lost: false, begin: null, finish: null, elapsed: 0, resolve() {}, promise: null }; pool.queryTimers.get(at).push(t); list.push({ name: now, px, t }); return at; };
  // a pass that is interrupted for a copy begins a second time with the same time stamps: keep the first beginning
  const E = GPUCommandEncoder.prototype, begin = E.beginRenderPass, used = new Set();
  E.beginRenderPass = function (d) { const w = d.timestampWrites; if (w && w.beginningOfPassWriteIndex !== undefined) { if (used.has(w.beginningOfPassWriteIndex)) d = Object.assign({}, d, { timestampWrites: { querySet: w.querySet, endOfPassWriteIndex: w.endOfPassWriteIndex } }); else used.add(w.beginningOfPassWriteIndex); } return begin.call(this, d); };
  const sums = new Map(), totals = []; let at = 0, line = null;
  try {
    for (let i = 0; i < n + 8; i++) {
      list = []; used.clear(); const whole = b.beginTimer(); g.render(1 / 60); const ended = b.endTimer(whole); await ended; await new Promise(q => setTimeout(q, 0));
      if (i < 8) continue;
      const ms = t => (t.begin === null ? 0 : Number(t.finish - t.begin) / 1e6), order = new Map();
      for (const p of list) { const k = `${p.name}|${p.px}`, o = order.get(k) ?? { ms: 0, n: 0 }; o.ms += ms(p.t); o.n++; order.set(k, o); }
      for (const [k, o] of order) { const s = sums.get(k) ?? { ms: [], n: 0, at: at++ }; s.ms.push(o.ms); s.n = o.n; sums.set(k, s); }
      totals.push(ms(whole)); line = list.map(p => ({ name: p.name, px: p.px, von: p.t.begin === null ? null : Number(p.t.begin - whole.begin) / 1e6, bis: p.t.begin === null ? null : Number(p.t.finish - whole.begin) / 1e6 }));
    }
  } finally { E.beginRenderPass = begin; pool.allocateQueries = take; r._inspector = old; void b.endTimer(open); }
  const mid = a => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };
  return { gesamt: mid(totals), ablauf: line, paesse: [...sums].sort((x, y) => x[1].at - y[1].at).map(([k, s]) => ({ name: k.split('|')[0], px: k.split('|')[1], n: s.n, ms: mid(s.ms), bilder: s.ms.length })), tris: r.info.render.triangles, calls: r.info.render.drawCalls ?? r.info.render.calls, einstellungen: g.profile.gfx };
};

// what the picture saves without one material: hidden, drawn 14 times, shown again
const parts = async (g, n) => {
  const b = g.renderer.backend, mid = a => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };
  const time = async () => { const t = []; for (let i = 0; i < n + 3; i++) { const w = b.beginTimer(); g.render(1 / 60); await b.endTimer(w); if (i > 2) t.push(w.begin === null ? 0 : Number(w.finish - w.begin) / 1e6); await new Promise(q => setTimeout(q, 0)); } return mid(t); };
  const groups = new Map(); g.scene.traverseVisible(o => { if (!o.isMesh && !o.isPoints && !o.isSprite && !o.isLine) return; const m = Array.isArray(o.material) ? o.material[0] : o.material, k = `${m?.name || m?.type || '?'}${m?.transparent ? ' (durchscheinend)' : ''}`; (groups.get(k) ?? groups.set(k, []).get(k)).push(o); });
  const tri = o => { const q = o.geometry, c = (q?.index ? q.index.count : q?.attributes?.position?.count ?? 0), d = q?.drawRange?.count; return Math.min(c, Number.isFinite(d) ? d : c) / 3 * (o.isInstancedMesh ? o.count : 1); };
  const full = await time(), out = [];
  for (const [k, list] of groups) { const was = list.map(o => o.layers.mask); list.forEach(o => { o.layers.mask = 0; }); const t = await time(); list.forEach((o, i) => { o.layers.mask = was[i]; }); out.push({ name: k, ms: full - t, n: list.length, tris: list.reduce((a, o) => a + tri(o), 0) }); }
  const again = await time(), rs = g.profile.gfx.renderScale; g.applyLiveGfx({ ...g.profile.gfx, renderScale: rs / 4 }); await time(); const small = await time(); g.applyLiveGfx({ ...g.profile.gfx, renderScale: rs }); await time();
  return { full, again, small, out: out.sort((x, y) => y.ms - x.ms) };
};

let failed = 0;
try {
  const set = Object.fromEntries((process.env.SET ?? '').split(';').filter(Boolean).map(t => { const i = t.indexOf('='); return [t.slice(0, i), JSON.parse(t.slice(i + 1))]; }));
  live('shot', track, view, path.join(process.env.OUT ?? '/tmp', `kosten_${port}.jpg`));
  if (Object.keys(set).length) live('eval', `g.applyLiveGfx({ ...g.profile.gfx, ...${JSON.stringify(set)} }); for (let i = 0; i < 6; i++) { g.render(1 / 60); await new Promise(q => setTimeout(q, 30)); }`);
  if (process.env.WITH) live('eval', process.env.WITH);
  const raw = live('eval', `return JSON.stringify(await (${probe.toString()})(g, ${+frames}))`), text = JSON.parse(raw.slice(0, raw.lastIndexOf('\n['))), r = JSON.parse(text);
  const f = (v, k = 2) => v.toFixed(k).replace('.', ',').padStart(7), rest = r.gesamt - r.paesse.reduce((a, p) => a + p.ms * Math.min(1, p.bilder / +frames), 0);
  console.log(`== ${track}/${view} · ${query}${process.env.SET ? ' · ' + process.env.SET : ''} · ${frames} Bilder\nGesamt ${f(r.gesamt)} ms · ${(r.tris / 1e6).toFixed(2)} Mio. Dreiecke · ${r.calls} Aufrufe`);
  for (const p of [...r.paesse].sort((a, b) => b.ms - a.ms)) if (p.ms >= 0.02) console.log(`${f(p.ms)} ms  ${(p.name + (p.n > 1 ? ` ×${p.n}` : '')).padEnd(38)} ${p.px}${p.bilder < +frames ? `  (nur in ${p.bilder} von ${frames} Bildern)` : ''}`);
  console.log(`${f(rest)} ms  zwischen den Durchgängen`);
  if (process.env.ABLAUF) { console.log('-- Ablauf des letzten Bilds (ms)'); for (const p of r.ablauf) if (p.von !== null) console.log(`${f(p.von)} … ${f(p.bis)}  ${p.name} ${p.px}`); }
  if (process.env.TEILE) {
    const raw2 = live('eval', `return JSON.stringify(await (${parts.toString()})(g, 12))`), q = JSON.parse(JSON.parse(raw2.slice(0, raw2.lastIndexOf('\n['))));
    console.log(`-- ohne ein Material (ganzes Bild ${f(q.full)} ms, am Ende ${f(q.again)} ms, mit 1/16 der Bildpunkte ${f(q.small)} ms)`);
    for (const o of q.out) if (o.ms > 0.12) console.log(`${f(o.ms)} ms  ${o.name.padEnd(42)} ${String(o.n).padStart(4)} Objekte ${(o.tris / 1000).toFixed(0).padStart(6)} Tsd. Dreiecke`);
  }
  if (process.env.JSON_OUT) fs.writeFileSync(process.env.JSON_OUT, JSON.stringify(r, null, 1));
} catch (e) { failed = 1; console.log('FEHLER', String(e.stdout ?? '') + String(e.message ?? e).slice(0, 900)); }
try { live('stop'); } catch { /* already gone */ }
process.exit(failed);
