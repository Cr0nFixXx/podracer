// Compares the game with its starting point and with the demo racer (2026-12-24, plan step 1A).
//
//   node tools/harness/ref.mjs boonta                      four views, contact sheet and JSON in tools/harness/out/ref/
//   node tools/harness/ref.mjs boonta,magma --only start   only that view (start | tempo | kurve | landschaft)
//   node tools/harness/ref.mjs all --query ssr             extra parameters for game.html (tod=night, wx=rain, webgl, probe …)
//   node tools/harness/ref.mjs boonta --base               take the left column again (`engine=classic`)
//   node tools/harness/ref.mjs boonta --note start=3,2,3,2,2,2,2,2,2,3 --block start=flaches-licht
//
// Left: the look before the plan. Middle: now. Right: the demo picture from reference/pod-demo/shots.
// The ten marks are given by eye (0 … 3) and belong to ONE picture: a new picture clears them. What a machine can judge is measured.
// Exit code 1: console error, page error, more than 16 textures in one shader stage, or a missing picture.
// Needs Playwright with Chromium outside the project:  npm i --prefix /tmp/pw playwright && npx --prefix /tmp/pw playwright install chromium
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, '../..'), OUT = path.join(HERE, 'out'), REF = path.join(OUT, 'ref'), BASE = path.join(REF, 'base');
const VIEWS = { start: 'Startplatz', tempo: 'Verfolger bei Tempo', kurve: 'Kurve aus Fahrersicht', landschaft: 'Landschaft' };
const DEMO = { start: '01-totale.jpg', tempo: '05-verfolger.jpg', kurve: '06-cockpit.jpg', landschaft: '07-regen.jpg' };
export const MARKS = ['Schatten: Richtung und Tiefe', 'Kontakt zum Boden', 'Belichtung', 'Rauheitswechsel', 'Verwitterung und Schmutz', 'Glanz passend zum Stoff', 'Übergang Strecke zu Landschaft', 'Formenvielfalt', 'Atmosphäre', 'Schärfe und Kanten in Bewegung'];
export const BLOCKS = ['kantige-geometrie', 'gestreckte-texturen', 'wiederholung', 'flaches-licht', 'unscharf', 'plastik', 'saubere-requisiten', 'zufaellige-streu', 'massstab', 'schwache-reflexion'];
const PASS = 24, TEXTURE_LIMIT = 16;

const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : args[i + 1]; }, flag = n => args.includes('--' + n);
const values = new Set(['only', 'query', 'tex', 'rs', 'note', 'block'].flatMap(n => { const i = args.indexOf('--' + n); return i < 0 ? [] : [i + 1]; }));
const wanted = args.filter((a, i) => !a.startsWith('--') && !values.has(i)).join(',');
if (!wanted) { console.error('usage: node tools/harness/ref.mjs <track,track|all> [--only view] [--base] [--query k=v&k] [--tex 1024] [--rs 0.6] [--note view=10 marks] [--block view=reason]'); process.exit(2); }

function jsonOf(id) { const f = path.join(REF, id + '.json'); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : { strecke: id, ansichten: {} }; }
function judge(v) {
  const m = v.noten, sum = m ? m.reduce((a, b) => a + b, 0) : null;
  v.summe = sum; v.bestanden = m ? sum >= PASS && !m.includes(0) && !(v.sperre ?? []).length : null; return v;
}
const picture = f => { const p = path.join(REF, f); return fs.existsSync(p) ? p : null; };
const basePicture = (id, view) => picture(`base/${id}_${view}.jpg`) ?? (view === 'start' && fs.existsSync(path.join(ROOT, `docs/verlauf/2026-12-24-ausgangslage/${id}.jpg`)) ? path.join(ROOT, `docs/verlauf/2026-12-24-ausgangslage/${id}.jpg`) : null);

async function playwright() {
  for (const dir of [process.env.PLAYWRIGHT_DIR, ROOT, process.cwd(), '/tmp/pw'].filter(Boolean)) try { return createRequire(path.join(dir, 'x.js'))('playwright'); } catch { /* next place */ }
  console.error('Playwright fehlt: npm i --prefix /tmp/pw playwright && npx --prefix /tmp/pw playwright install chromium'); process.exit(2);
}
/** Counts the textures of every shader stage at the WebGPU interface itself: the limit is 16, one more and the GPU draws nothing. */
const countTextures = () => {
  const R = (window.__gpuStats = { pipelines: 0, textures: {} }); if (typeof GPUDevice === 'undefined') return;
  const P = GPUDevice.prototype, sets = new WeakMap(), layouts = new WeakMap(), group = P.createBindGroupLayout, layout = P.createPipelineLayout;
  P.createBindGroupLayout = function (d) { const l = group.call(this, d); sets.set(l, [GPUShaderStage.VERTEX, GPUShaderStage.FRAGMENT].map(s => [...d.entries].filter(e => e.texture && (e.visibility & s)).length)); return l; };
  P.createPipelineLayout = function (d) { const l = layout.call(this, d); layouts.set(l, [0, 1].map(s => [...d.bindGroupLayouts].reduce((n, b) => n + (sets.get(b)?.[s] ?? 0), 0))); return l; };
  for (const k of ['createRenderPipeline', 'createRenderPipelineAsync']) { const make = P[k]; P[k] = function (d) { R.pipelines++; const c = layouts.get(d.layout); if (c) { const n = (d.label || 'ohne Namen').replace(/^renderPipeline_/, '').replace(/_\d+$/, ''); R.textures[n] = Math.max(R.textures[n] ?? 0, ...c); } return make.call(this, d); }; }
};
/** The same throw of the dice in every run: grid, clouds and scattered things match between the columns. */
const fixedDice = () => { let s = 20261224; Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
/** What can be measured in a picture. `kante` is the mean of the strongest 2 % of all gradients, `spanne` the light range in stops (P10 … P90). */
const measure = async srcs => {
  const lin = v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), out = [];
  for (const src of srcs) {
    if (!src) { out.push(null); continue; }
    const img = new Image(); img.src = src; await img.decode(); const W = 960, H = 540, c = new OffscreenCanvas(W, H), x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, W, H);
    const d = x.getImageData(0, 0, W, H).data, n = W * H, L = new Float32Array(n), Y = new Float32Array(n); let burnt = 0, black = 0, sat = 0;
    for (let i = 0; i < n; i++) { const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2], hi = Math.max(r, g, b), lo = Math.min(r, g, b); if (lo >= 250) burnt++; if (hi <= 5) black++; sat += hi ? (hi - lo) / hi : 0; L[i] = 0.2126 * lin(r / 255) + 0.7152 * lin(g / 255) + 0.0722 * lin(b / 255); Y[i] = 0.299 * r + 0.587 * g + 0.114 * b; }
    const grad = []; for (let y = 1; y < H - 1; y++) for (let q = 1; q < W - 1; q++) { const i = y * W + q; grad.push(Math.hypot(Y[i + 1] - Y[i - 1], Y[i + W] - Y[i - W])); }
    grad.sort((a, b) => b - a); const top = grad.slice(0, Math.floor(grad.length * 0.02)), s = Float32Array.from(L).sort(), q = p => Math.max(1e-4, s[Math.floor(p * (n - 1))]), r = (v, k) => Math.round(v * k) / k;
    out.push({ ausgebrannt: r(burnt / n * 100, 100), schwarz: r(black / n * 100, 100), spanne: r(Math.log2(q(0.9) / q(0.1)), 10), saettigung: r(sat / n, 100), kante: r(top.reduce((a, b) => a + b, 0) / top.length, 10) });
  }
  return out;
};

const { chromium } = flag('note-only') ? {} : await playwright();
fs.mkdirSync(BASE, { recursive: true });
if (!flag('no-build')) execFileSync(process.execPath, [path.join(HERE, 'build.mjs'), 'game'], { stdio: 'inherit' });
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.avif': 'image/avif' };
const server = http.createServer((q, r) => { const at = new URL(q.url, 'http://x').pathname, f = path.join(at.startsWith('/hq/') ? path.join(HERE, '../../public/hq') : OUT, path.basename(at)); if (!TYPES[path.extname(f)] || !fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)], 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(r); });
await new Promise(r => server.listen(0, '127.0.0.1', r));
const origin = `http://127.0.0.1:${server.address().port}`;
/** A closed browser goes on working off its queue on the software GPU for minutes, and two of them do not fit into 2 GB: `end` kills the
 *  whole process group and waits until it is gone. */
async function launch() {
  const server = await chromium.launchServer({ channel: 'chromium', headless: true, args: ['--no-sandbox', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu', ...(process.env.REF_GPU ? [] : ['--enable-features=Vulkan', '--use-vulkan=swiftshader', '--use-webgpu-adapter=swiftshader', '--use-angle=swiftshader', '--disable-gpu-watchdog'])] }), browser = await chromium.connect(server.wsEndpoint());
  return { newPage: o => browser.newPage(o), end: async () => { await browser.close().catch(() => {}); await server.kill(); } };
}

/** With 2 GB of memory the system sometimes ends the browser in the middle of a run: the missing pictures get one more try. */
async function shoot(id, views, query, dir) {
  const first = await shootOnce(id, views, query, dir), left = views.filter(v => !first.info[v]);
  if (!left.length || !first.log.some(l => /has been closed|abgestürzt|crashed/.test(l))) return first;
  console.log(`  Browser vom System beendet, zweiter Versuch: ${left.join(', ')}`);
  const again = await shootOnce(id, left, query, dir), textures = { ...first.gpu?.textures };
  for (const [n, c] of Object.entries(again.gpu?.textures ?? {})) textures[n] = Math.max(textures[n] ?? 0, c);
  return { info: { ...first.info, ...again.info }, gpu: { pipelines: Math.max(first.gpu?.pipelines ?? 0, again.gpu?.pipelines ?? 0), textures }, log: [...first.log.filter(l => !/has been closed|abgestürzt|crashed/.test(l)), ...again.log], seconds: first.seconds + again.seconds };
}
/** One browser per run: the memory of a world is only given back with the process. */
async function shootOnce(id, views, query, dir) {
  const b = await launch(), p = await b.newPage({ viewport: { width: 1280, height: 720 } }), log = new Map(), t0 = Date.now(), add = (k, t) => { const s = `${k}: ${t}`.slice(0, 400); log.set(s, (log.get(s) ?? 0) + 1); };
  p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') add(m.type(), m.text()); }); p.on('pageerror', e => add('error', e.message)); p.on('crash', () => add('error', 'Seite abgestürzt'));
  await p.addInitScript(countTextures); await p.addInitScript(fixedDice); const info = {};
  try {
    await p.goto(`${origin}/game.html?ultra&tex=${opt('tex', '1024')}&rs=${opt('rs', '0.6')}${query}`); await p.waitForFunction(() => typeof window.refShot === 'function', null, { timeout: 120000 });
    const i = await p.evaluate(t => window.trackIndex(t), id); if (i < 0) throw new Error(`unbekannte Strecke „${id}": ${(await p.evaluate(() => window.trackIds())).join(', ')}`);
    p.setDefaultTimeout(900000);
    for (const v of views) { const t1 = Date.now(); info[v] = await p.evaluate(([n, q]) => window.refShot(n, q), [i, v]); await p.screenshot({ path: path.join(dir, `${id}_${v}.jpg`), type: 'jpeg', quality: 90, timeout: 240000 }); console.log(`  ${id} ${v.padEnd(10)} ${((Date.now() - t1) / 1000).toFixed(0)} s  ${info[v].split(' ')[0]}`); }
  } catch (e) { add('error', String(e.message ?? e).split('\n')[0]); }
  const gpu = await p.evaluate(() => window.__gpuStats).catch(() => null); await b.end();
  return { info, gpu, log: [...log].map(([k, n]) => (n > 1 ? `${k} (${n}x)` : k)), seconds: Math.round((Date.now() - t0) / 1000) };
}
const dataUrl = f => (f ? 'data:image/jpeg;base64,' + fs.readFileSync(f).toString('base64') : null);
async function sheet(id, data) {
  const b = await launch(), p = await b.newPage({ viewport: { width: 1860, height: 900 } }); await p.goto('about:blank');
  const esc = t => String(t).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]), rows = [];
  for (const v of Object.keys(VIEWS)) {
    const now = picture(`${id}_${v}.jpg`); if (!now) continue; const src = [dataUrl(basePicture(id, v)), dataUrl(now), dataUrl(path.join(ROOT, 'reference/pod-demo/shots', DEMO[v]))], m = await p.evaluate(measure, src), e = data.ansichten[v];
    e.messwerte = { ausgangslage: m[0], jetzt: m[1], demo: m[2] }; e.kante_zu_demo = m[1] && m[2] ? Math.round((m[1].kante / m[2].kante) * 100) : null;
    const cap = q => (q ? `ausgebrannt ${q.ausgebrannt} % · schwarz ${q.schwarz} % · Spanne ${q.spanne} EV · Sättigung ${q.saettigung} · Kante ${q.kante}` : 'kein Bild');
    const marks = e.noten ? `<b class="${e.bestanden ? 'ok' : 'no'}">${e.summe} von 30, ${e.bestanden ? 'bestanden' : 'nicht bestanden'}</b> ${e.noten.map((n, k) => `${esc(MARKS[k])}: ${n}`).join(' · ')}${(e.sperre ?? []).length ? ' · <b class="no">Sperre: ' + e.sperre.map(esc).join(', ') + '</b>' : ''}` : 'Noten fehlen noch: --note ' + v + '=' + MARKS.map(() => '0-3').join(',');
    rows.push(`<h2>${esc(VIEWS[v])}</h2><div class="r">${src.map((s, k) => `<figure>${s ? `<img src="${s}">` : '<div class="x"></div>'}<figcaption>${['Ausgangslage', 'Jetzt', 'Demo'][k]}: ${cap(m[k])}</figcaption></figure>`).join('')}</div><p>${marks}</p>`);
  }
  await p.setContent(`<style>body{margin:0;padding:20px;background:#17181b;color:#e8e4da;font:15px/1.4 system-ui,sans-serif}h1{font-size:24px;margin:0 0 4px}h2{font-size:18px;margin:18px 0 6px}.r{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}figure{margin:0}img,.x{width:100%;aspect-ratio:16/9;object-fit:cover;display:block;background:#2a2c31}figcaption,p{margin:5px 0 0;color:#bdb7a9}.ok{color:#8fd08a}.no{color:#f08a6a}</style><h1>${esc(id)}</h1><p>${esc(data.stand)} · ${data.pipelines} Pipelines · höchstens ${data.texturen_hoechstens} Texturen je Stufe (${esc(data.texturen_material)}) · ${data.meldungen.length} Meldungen</p>${rows.join('')}`);
  await p.screenshot({ path: path.join(REF, id + '.jpg'), type: 'jpeg', quality: 84, fullPage: true }); await b.end();
}

const pairs = n => Object.fromEntries(args.flatMap((a, i) => (a === '--' + n ? [args[i + 1].split('=')] : [])));
const notes = pairs('note'), blocks = pairs('block'), only = opt('only', '') ? opt('only').split(',') : Object.keys(VIEWS), asked = opt('query', '') ? '&' + opt('query') : '', extra = /(^|&)engine=/.test(asked) ? asked : asked + '&engine=next'; // (2026-12-25: without it the middle column showed the classic chain)
for (const v of [...only, ...Object.keys(notes), ...Object.keys(blocks)]) if (!VIEWS[v]) { console.error(`unbekannte Ansicht „${v}" (${Object.keys(VIEWS).join(', ')})`); process.exit(2); }
let ids = wanted.split(','), failed = false;
if (wanted === 'all') { const b = await launch(), p = await b.newPage(); await p.goto(`${origin}/game.html`); await p.waitForFunction(() => typeof window.trackIds === 'function'); ids = await p.evaluate(() => window.trackIds()); await b.end(); }
const commit = execFileSync('git', ['-C', ROOT, 'log', '-1', '--format=%h'], { encoding: 'utf8' }).trim() + (execFileSync('git', ['-C', ROOT, 'status', '--porcelain', 'src'], { encoding: 'utf8' }).trim() ? ' mit Änderungen' : '');
const judging = Object.keys(notes).length + Object.keys(blocks).length > 0;
for (const id of ids) {
  const data = jsonOf(id), errors = [];
  if (!judging) {
    const missing = flag('base') ? only : only.filter(v => !basePicture(id, v));
    if (missing.length) { console.log(`${id}: Ausgangslage aufnehmen (${missing.join(', ')})`); const r = await shoot(id, missing, asked.replace(/&engine=\w+/, '') + '&engine=classic', BASE); errors.push(...r.log.filter(l => l.startsWith('error')).map(l => 'Ausgangslage ' + l)); }
    console.log(`${id}: aktuellen Stand aufnehmen`); const r = await shoot(id, only, extra, REF), worst = Object.entries(r.gpu?.textures ?? {}).sort((a, b) => b[1] - a[1]);
    Object.assign(data, { stand: commit, parameter: `tex=${opt('tex', '1024')} rs=${opt('rs', '0.6')}${extra}`, zeit: new Date().toISOString(), sekunden: r.seconds, pipelines: r.gpu?.pipelines ?? 0, texturen_hoechstens: worst[0]?.[1] ?? 0, texturen_material: worst[0]?.[0] ?? 'keine WebGPU-Pipeline', texturen: Object.fromEntries(worst), meldungen: r.log });
    if (extra.includes('engine=next') && r.info[only[0]]?.includes('WebGPU') && r.gpu?.pipelines && !Object.keys(r.gpu.textures).some(n => n.startsWith('TRAA'))) errors.push('Die Aufnahme stammt nicht aus der neuen Kette: keine TRAA-Pipeline');
    errors.push(...r.log.filter(l => l.startsWith('error')), ...worst.filter(([, n]) => n > TEXTURE_LIMIT).map(([n, c]) => `${n}: ${c} Texturen, erlaubt sind ${TEXTURE_LIMIT}`));
    for (const v of only) { const f = picture(`${id}_${v}.jpg`); if (!f || !r.info[v]) { errors.push(`Bild fehlt: ${v}`); continue; } const hash = createHash('sha1').update(fs.readFileSync(f)).digest('hex').slice(0, 12), old = data.ansichten[v]; data.ansichten[v] = old?.bild === hash ? old : { bild: hash, info: r.info[v], noten: null, sperre: [] }; }
  }
  for (const [v, t] of Object.entries(notes)) { const m = t.split(',').map(Number); if (m.length !== MARKS.length || m.some(n => !Number.isInteger(n) || n < 0 || n > 3)) { console.error(`--note ${v}: zehn Noten von 0 bis 3 (${MARKS.join(' | ')})`); process.exit(2); } if (!data.ansichten[v]) { console.error(`${id}/${v}: erst aufnehmen, dann bewerten`); process.exit(2); } data.ansichten[v].noten = m; }
  for (const [v, t] of Object.entries(blocks)) { const q = t.split(',').filter(Boolean), bad = q.filter(k => !BLOCKS.includes(k)); if (bad.length) { console.error(`--block ${v}: unbekannt ${bad.join(', ')} (${BLOCKS.join(', ')})`); process.exit(2); } data.ansichten[v].sperre = q; }
  for (const v of Object.values(data.ansichten)) judge(v);
  if (Object.keys(data.ansichten).length) await sheet(id, data);
  data.bestanden = Object.keys(VIEWS).every(v => data.ansichten[v]?.bestanden === true); fs.writeFileSync(path.join(REF, id + '.json'), JSON.stringify(data, null, 1) + '\n');
  console.log(`${id}: ${data.sekunden} s, ${data.pipelines} Pipelines, höchstens ${data.texturen_hoechstens} Texturen (${data.texturen_material}), ${data.meldungen?.length ?? 0} Meldungen`);
  for (const [v, e] of Object.entries(data.ansichten)) console.log(`  ${v.padEnd(10)} Kante ${e.kante_zu_demo} % der Demo · ${e.noten ? `${e.summe}/30 ${e.bestanden ? 'bestanden' : 'nicht bestanden'}` : 'noch ohne Noten'}`);
  for (const e of errors) { failed = true; console.error('  FEHLER ' + e); }
  console.log(`  Bogen ${path.relative(ROOT, path.join(REF, id + '.jpg'))}`);
}
server.close(); process.exit(failed ? 1 : 0);
