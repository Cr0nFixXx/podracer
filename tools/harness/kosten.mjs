// What does every single pass of a picture cost on the card? (2026-12-26, plan step 1P; the tool for 4B and 4C)
//   LIVE_GPU=1 PLAYWRIGHT_DIR=/root/pw node tools/harness/kosten.mjs "<query>" <track> <view> [frames]      e.g. "engine=next&preset=high" boonta start 40
// Draws one standing view again and again and gives each pass its own pair of time stamps. The passes run one after the other on the card,
// so their sum is close to the time of the picture. Needs a card with `timestamp-query`, nothing else may use it meanwhile.
// TEILE=1 hides every material once and says how much faster the picture gets without it (and what is left at a sixteenth of the pixels).
// ABLAUF=1 prints when each pass begins and ends within the picture. Gaps: the card waits for the processor or for an earlier pass.
// Several views in one session, the loading is paid once: start,@36,@62. CPU=1 drives on for two seconds and says what the main thread needs per picture
// and in which function. DREIECKE=1 lists the triangles the camera sees, by material.
// OFFEN=1 uses the session that is already running on LIVE_PORT and leaves it open: a second look at the same world costs seconds, not minutes.
// SET="a=1;b=false" changes single settings on top, WITH="<code>" runs code first (`g` is the game). JSON=<file> keeps the numbers.
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const [query = 'engine=next&preset=high', track = 'boonta', view = 'start', frames = '40'] = process.argv.slice(2), here = path.dirname(new URL(import.meta.url).pathname);
const port = process.env.LIVE_PORT ?? '5290', env = { ...process.env, LIVE_PORT: port }, live = (...a) => execFileSync('node', [path.join(here, 'live.mjs'), ...a], { env, encoding: 'utf8', timeout: 600000, maxBuffer: 1 << 26 });
const session = process.env.OFFEN ? null : spawn('node', [path.join(here, 'live.mjs'), 'start', query, process.env.SIZE ?? '1920x1080'], { env, stdio: ['ignore', 'pipe', 'inherit'], detached: true });
if (session) await new Promise((ok, no) => { session.stdout.on('data', d => { if (String(d).includes('bereit')) ok(); }); session.on('exit', c => no(new Error('Sitzung beendet ' + c))); });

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

// the main thread: 90 pictures of a running race, the card is waited for between them so that it cannot hold the thread up
const drive = async g => {
  const was = [g.paused, g.state], u = [], d = []; g.paused = false; if (g.state !== 'race') g.state = 'race'; g.countdown = 0;
  for (let i = 0; i < 100; i++) { const a = performance.now(); g.update(1 / 60); const b = performance.now(); g.render(1 / 60); const c = performance.now(); if (i > 9) { u.push(b - a); d.push(c - b); } await g.renderer.backend.device?.queue.onSubmittedWorkDone(); }
  [g.paused, g.state] = was; const mid = a => [...a].sort((x, y) => x - y)[a.length >> 1], top = a => Math.max(...a); return { update: mid(u), updateMax: top(u), render: mid(d), renderMax: top(d) };
};
// what the camera sees, by material: objects, instances, triangles (whole objects, as they go to the card)
const seen = g => {
  const cam = g.camera, V = cam.position.constructor, M = cam.matrixWorld.constructor; cam.updateMatrixWorld(); const pv = new M().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), e = pv.elements, planes = [[1, 0], [-1, 0], [1, 1], [-1, 1], [1, 2], [-1, 2]].map(([s, k]) => { const q = [0, 1, 2, 3].map(j => e[j * 4 + 3] + s * e[j * 4 + k]), l = Math.hypot(q[0], q[1], q[2]); return q.map(v => v / l); });
  const inside = (c, r) => planes.every(q => q[0] * c.x + q[1] * c.y + q[2] * c.z + q[3] > -r), out = new Map(), tmp = new M(), c = new V(); let objects = 0;
  g.scene.traverseVisible(o => { if (!o.isMesh || !(o.layers.mask & cam.layers.mask)) return; const geo = o.geometry, all = (geo.index ? geo.index.count : geo.attributes.position?.count ?? 0), d = geo.drawRange.count, tris = Math.min(all, Number.isFinite(d) ? d : all) / 3, m = Array.isArray(o.material) ? o.material[0] : o.material, k = m?.name || m?.type || '?';
    if (!geo.boundingSphere) geo.computeBoundingSphere(); const bs = geo.boundingSphere, row = out.get(k) ?? out.set(k, { name: k, n: 0, inst: 0, tris: 0, sicht: 0, schatten: 0 }).get(k); let mine = 0, hit = 0; const count = o.isInstancedMesh ? o.count : 1;
    const whole = o.frustumCulled ? inside(c.copy((o.boundingSphere ?? bs).center).applyMatrix4(o.matrixWorld), (o.boundingSphere ?? bs).radius * o.matrixWorld.getMaxScaleOnAxis()) : true; if (whole) { mine = tris * count; objects++; }
    if (whole && o.isInstancedMesh) { for (let i = 0; i < count; i++) { o.getMatrixAt(i, tmp); tmp.premultiply(o.matrixWorld); if (inside(c.copy(bs.center).applyMatrix4(tmp), bs.radius * tmp.getMaxScaleOnAxis())) hit++; } } else if (whole) hit = count;
    row.n += whole ? 1 : 0; row.inst += whole ? count : 0; row.tris += mine; row.sicht += tris * hit; if (o.castShadow) row.schatten += tris * count; });
  return { objects, list: [...out.values()].filter(q => q.tris > 0).sort((a, b) => b.tris - a.tris) };
};

let failed = 0;
try { for (const one of view.split(',')) {
  const set = Object.fromEntries((process.env.SET ?? '').split(';').filter(Boolean).map(t => { const i = t.indexOf('='); return [t.slice(0, i), JSON.parse(t.slice(i + 1))]; }));
  live('shot', track, one, path.join(process.env.OUT ?? '/tmp', `kosten_${port}.jpg`));
  if (Object.keys(set).length) live('eval', `g.applyLiveGfx({ ...g.profile.gfx, ...${JSON.stringify(set)} }); for (let i = 0; i < 6; i++) { g.render(1 / 60); await new Promise(q => setTimeout(q, 30)); }`);
  if (process.env.WITH) live('eval', process.env.WITH);
  const raw = live('eval', `return JSON.stringify(await (${probe.toString()})(g, ${+frames}))`), text = JSON.parse(raw.slice(0, raw.lastIndexOf('\n['))), r = JSON.parse(text);
  const f = (v, k = 2) => v.toFixed(k).replace('.', ',').padStart(7), rest = r.gesamt - r.paesse.reduce((a, p) => a + p.ms * Math.min(1, p.bilder / +frames), 0);
  console.log(`== ${track}/${one} · ${query}${process.env.SET ? ' · ' + process.env.SET : ''} · ${frames} Bilder\nGesamt ${f(r.gesamt)} ms · ${(r.tris / 1e6).toFixed(2)} Mio. Dreiecke · ${r.calls} Aufrufe`);
  for (const p of [...r.paesse].sort((a, b) => b.ms - a.ms)) if (p.ms >= 0.02) console.log(`${f(p.ms)} ms  ${(p.name + (p.n > 1 ? ` ×${p.n}` : '')).padEnd(38)} ${p.px}${p.bilder < +frames ? `  (nur in ${p.bilder} von ${frames} Bildern)` : ''}`);
  console.log(`${f(rest)} ms  zwischen den Durchgängen`);
  if (process.env.ABLAUF) { console.log('-- Ablauf des letzten Bilds (ms)'); for (const p of r.ablauf) if (p.von !== null) console.log(`${f(p.von)} … ${f(p.bis)}  ${p.name} ${p.px}`); }
  if (process.env.TEILE) {
    const raw2 = live('eval', `return JSON.stringify(await (${parts.toString()})(g, 12))`), q = JSON.parse(JSON.parse(raw2.slice(0, raw2.lastIndexOf('\n['))));
    console.log(`-- ohne ein Material (ganzes Bild ${f(q.full)} ms, am Ende ${f(q.again)} ms, mit 1/16 der Bildpunkte ${f(q.small)} ms)`);
    for (const o of q.out) if (o.ms > 0.12) console.log(`${f(o.ms)} ms  ${o.name.padEnd(42)} ${String(o.n).padStart(4)} Objekte ${(o.tris / 1000).toFixed(0).padStart(6)} Tsd. Dreiecke`);
  }
  if (process.env.DREIECKE) {
    const raw3 = live('eval', `return JSON.stringify((${seen.toString()})(g))`), q = JSON.parse(JSON.parse(raw3.slice(0, raw3.lastIndexOf('\n[')))), t = q.list.reduce((a, o) => a + o.tris, 0), v = q.list.reduce((a, o) => a + o.sicht, 0), sh = q.list.reduce((a, o) => a + o.schatten, 0);
    console.log(`-- Dreiecke: ${(t / 1e6).toFixed(2)} Mio. gehen je Durchgang an die Karte, davon ${(v / 1e6).toFixed(2)} Mio. in Sicht · ${q.objects} Objekte · ${(sh / 1e6).toFixed(2)} Mio. koennen Schatten werfen`);
    for (const o of q.list.slice(0, 26)) console.log(`${(o.tris / 1000).toFixed(0).padStart(7)} Tsd. (Sicht ${(o.sicht / 1000).toFixed(0).padStart(6)})  ${o.name.padEnd(34)} ${String(o.n).padStart(4)} Objekte ${String(o.inst).padStart(6)} Stueck`);
  }
  if (process.env.CPU) { const raw4 = live('eval', `return JSON.stringify(await (${drive.toString()})(g))`), q = JSON.parse(JSON.parse(raw4.slice(0, raw4.lastIndexOf('\n[')))); console.log(`-- Prozessor je Bild: Simulation ${f(q.update)} ms (laengstes ${f(q.updateMax)}), Zeichnen ${f(q.render)} ms (laengstes ${f(q.renderMax)})`); if (process.env.CPU === '2') console.log(live('profil', `await (${drive.toString()})(g)`)); }
  if (process.env.JSON_OUT) fs.writeFileSync(process.env.JSON_OUT, JSON.stringify(r, null, 1));
} } catch (e) { failed = 1; console.log('FEHLER', String(e.stdout ?? '') + String(e.message ?? e).slice(0, 900)); }
if (session) try { live('stop'); } catch { /* already gone */ }
process.exit(failed);
