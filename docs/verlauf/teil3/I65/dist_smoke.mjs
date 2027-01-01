// Rauchprobe: bootet ein gebautes dist/ ueber HTTP (WebGPU, echte Karte), zaehlt Konsolen- und Seitenfehler, Anfragen mit 404, Groesse.
import { createRequire } from 'node:module';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const { chromium } = createRequire('/root/pw/x.js')('playwright');
const DIST = path.resolve(process.argv[2] ?? 'dist'), OUT = process.argv[3] ?? '/tmp/smoke.png', Q = process.argv[4] ?? '';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.avif': 'image/avif', '.png': 'image/png', '.json': 'application/json', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };
const srv = http.createServer((q, r) => { let f = path.join(DIST, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': types[path.extname(f)] ?? 'application/octet-stream' }); r.end(d); } }); }).listen(0);
const port = srv.address().port;
const b = await chromium.launch({ channel: 'chromium', headless: true, args: ['--no-sandbox', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-angle=vulkan'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
let errs = [], bad = [], n = 0, bytes = 0;
p.on('console', m => { const t = m.text(); if (m.type() === 'error' && !t.includes('fonts.g')) errs.push(t.slice(0, 200)); });
p.on('pageerror', e => errs.push('PAGE ' + e.message.slice(0, 200)));
p.on('response', r => { n++; if (r.status() >= 400 && !r.url().includes('fonts.g')) bad.push(r.status() + ' ' + r.url().slice(-80)); });
await p.goto(`http://127.0.0.1:${port}/index.html${Q}`); await p.waitForTimeout(15000);
const info = await p.evaluate(async () => { let gpu = 'keine'; try { const a = await navigator.gpu?.requestAdapter(); gpu = a ? (a.info?.description || a.info?.vendor || 'ok') : 'kein Adapter'; } catch (e) { gpu = 'Fehler ' + e.message; } return { gpu, canvas: document.querySelectorAll('canvas').length, title: document.title, text: document.body.innerText.slice(0, 120).replace(/\n/g, ' | ') }; });
await p.screenshot({ path: OUT, timeout: 120000 });
console.log(JSON.stringify({ requests: n, status400plus: bad.length, bad: bad.slice(0, 5), consoleErrors: errs.length, firstErrors: errs.slice(0, 3), ...info }));
await b.close(); srv.close();
