// Welche Shadertexte entstehen beim Laden, und welche unterscheiden sich nur in Kleinigkeiten? (4CI, 01.01.2027)
//   PLAYWRIGHT_DIR=/root/pw node tools/harness/shadertexte.mjs <strecke> [query] [ordner fuer die texte]     vorher: node tools/harness/build.mjs game
// Drei Stufen: wortgleich, gleich bis auf Zahlen, gleich bis auf Zahlen und Nummern der Knoten. Jede Gruppe der letzten Stufe koennte ein einziger Text sein,
// wenn ihre Zahlen als Werte (uniform) hineinkaemen.
import { createRequire } from 'node:module'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const { chromium } = createRequire(path.join(process.env.PLAYWRIGHT_DIR ?? '/tmp/pw', 'x.js'))('playwright'), [track = 'boonta', query = 'engine=next&preset=ultra&tod=day&wx=clear', dir = ''] = process.argv.slice(2), OUT = path.resolve('tools/harness/out');
const srv = http.createServer((q, r) => {
  const at = new URL(q.url, 'http://x').pathname, f = path.join(at.startsWith('/hq/') ? path.resolve('public/hq') : OUT, path.basename(at)); if (!fs.existsSync(f)) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html; charset=utf-8' : f.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0, '127.0.0.1'); await new Promise(a => srv.once('listening', a));
const b = await chromium.launch({ channel: 'chromium', headless: true, args: ['--no-sandbox', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-angle=vulkan'] }), p = await b.newPage({ viewport: { width: 1280, height: 720 } });
p.setDefaultTimeout(600000); p.on('pageerror', e => console.log('Fehler der Seite:', e.message.slice(0, 200)));
await p.addInitScript(() => {
  let s = 20261224; Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const P = globalThis.GPUDevice?.prototype; if (!P) return; const was = P.createShaderModule, all = (window.__texte = []); P.createShaderModule = function (d) { all.push([d.label ?? '', d.code]); return was.call(this, d); };
});
await p.goto(`http://127.0.0.1:${srv.address().port}/game.html?${query}`); await p.waitForFunction(() => typeof window.refShot === 'function');
await p.evaluate(async t => { await window.refShot(window.trackIndex(t), 'start'); }, track); console.log(await p.evaluate(() => window.loadInfo)); const texts = await p.evaluate(() => window.__texte); await b.close(); srv.close();

const numbers = t => t.replace(/\b\d+\.\d*(e[+-]?\d+)?f?\b|\b\d+(e[+-]?\d+)f?\b/gi, '#'), bare = t => numbers(t).replace(/\b(nodeUniform|nodeVar|nodeConst|nodeVarying|NodeBuffer_|object_?|render_?|v_|bindGroup_?)\d+\b/g, '$1').replace(/@binding\( \d+ \)|@group\( \d+ \)|@location\( \d+ \)/g, '@').replace(/nodeUniform\d+/g, 'nodeUniform').replace(/_\d+\b/g, '_');
const group = f => { const m = new Map(); texts.forEach(([name, code], i) => { const k = name.split('_')[0] + f(code); (m.get(k) ?? m.set(k, []).get(k)).push(i); }); return [...m.values()].sort((a, b) => b.length - a.length); };
const g0 = group(t => t), g1 = group(numbers), g2 = group(bare), size = texts.reduce((a, [, c]) => a + c.length, 0);
console.log(`${track}: ${texts.length} Texte, ${(size / 1e6).toFixed(1)} Mio. Zeichen | wortgleich zusammen ${g0.length} | ohne Zahlen ${g1.length} | ohne Zahlen und Nummern ${g2.length}`);
const stage = s => texts.filter(([n]) => n.startsWith(s)).length; console.log(`Vertex ${stage('vertex')}, Fragment ${stage('fragment')}, Compute ${stage('compute')}`);
/** was zwei Texte unterscheidet: die ersten Zeilen, die nicht gleich sind */
const differ = (a, c) => { const A = a.split('\n'), C = c.split('\n'), r = []; for (let i = 0; i < Math.max(A.length, C.length) && r.length < 3; i++) if (A[i] !== C[i]) { let k = 0; while (k < (A[i] ?? '').length && A[i][k] === (C[i] ?? '')[k]) k++; r.push(`${(A[i] ?? '').slice(Math.max(0, k - 50), k + 60)}  <>  ${(C[i] ?? '').slice(Math.max(0, k - 50), k + 60)}`); } return r; };
for (const g of g2.filter(g => g.length > 1).slice(0, 40)) { const names = new Map(); for (const i of g) names.set(texts[i][0], (names.get(texts[i][0]) ?? 0) + 1); console.log(`\n${g.length} x ${(texts[g[0]][1].length / 1000).toFixed(0)}k  ${[...names].slice(0, 8).map(([n, k]) => `${n}${k > 1 ? ` (${k})` : ''}`).join(', ')}`); for (const d of differ(texts[g[0]][1], texts[g[1]][1])) console.log('     ', d.replace(/\s+/g, ' ')); }
// je Material: wie viele Texte
const per = new Map(); for (const [n, c] of texts) { const e = per.get(n) ?? [0, 0]; e[0]++; e[1] += c.length; per.set(n, e); } console.log(`\n-- Texte je Name\n${[...per].sort((a, b) => b[1][0] - a[1][0]).slice(0, 45).map(([n, [k, z]]) => `${String(k).padStart(4)}  ${(z / k / 1000).toFixed(0).padStart(4)}k  ${n || '(ohne Namen)'}`).join('\n')}`);
if (dir) { fs.mkdirSync(dir, { recursive: true }); texts.forEach(([n, c], i) => fs.writeFileSync(path.join(dir, `${String(i).padStart(4, '0')}_${n.replace(/[^\w.-]+/g, '-').slice(0, 60)}.wgsl`), c)); }
