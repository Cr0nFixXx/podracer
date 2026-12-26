// Pictures of the graphics menu, one per tab, and whether a gamepad reaches every control (plan step 1O).
//   PLAYWRIGHT_DIR=/root/pw node tools/harness/menue.mjs <folder for the pictures> [next]      needs dist/index.html (npm run build)
import { createRequire } from 'node:module';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
const { chromium } = createRequire(path.join(process.env.PLAYWRIGHT_DIR ?? '/tmp/pw', 'x.js'))('playwright');
const out = process.argv[2] ?? '.', next = process.argv.includes('next'), file = path.resolve('dist/index.html');
const srv = http.createServer((q, r) => { r.setHeader('content-type', 'text/html'); fs.createReadStream(file).pipe(r); }).listen(0, '127.0.0.1'); await new Promise(r => srv.once('listening', r));
const b = await chromium.launch({ channel: 'chromium', headless: true, args: ['--no-sandbox', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu', ...(process.env.LIVE_GPU ? ['--enable-features=Vulkan', '--use-angle=vulkan'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])] });
const p = await b.newPage({ viewport: { width: 1600, height: 900 } }), bad = []; p.on('pageerror', e => bad.push(String(e.message ?? e).slice(0, 300)));
await p.goto(`http://127.0.0.1:${srv.address().port}/`); await p.getByText('Einstellungen', { exact: false }).first().waitFor({ timeout: 60000 });
await p.getByText('Einstellungen', { exact: false }).first().click(); const gfx = p.getByRole('button', { name: /grafik/i }).first(); if (await gfx.count()) await gfx.click();
await p.getByRole('tab', { name: 'Bild' }).waitFor({ timeout: 20000 });
if (next) { await p.getByRole('tab', { name: /Welt/ }).click(); const t = p.getByRole('button', { name: /Neue Grafik-Engine/ }); await t.click(); await p.getByRole('button', { name: 'Extrem', exact: true }).click(); }
for (const [i, t] of ['Bild', 'Licht', 'Oberfläche', 'Luft & Effekte', 'Kamera', 'Welt & System'].entries()) {
  await p.getByRole('tab', { name: t }).click(); await p.waitForTimeout(250); await p.screenshot({ path: path.join(out, `menue_${i}.png`) });
  const r = await p.evaluate(() => { const n = window.__padNav; return { fern: n?.unreachable ? n.unreachable().map(e => (e.textContent || e.getAttribute?.('aria-label') || e.tagName || String(e)).slice(0, 60)) : 'kein __padNav', zahl: document.querySelectorAll('button, input, select').length, breit: document.documentElement.scrollWidth > innerWidth }; });
  console.log(`${t}: ${r.zahl} Bedienelemente, nicht erreichbar: ${JSON.stringify(r.fern)}${r.breit ? ', läuft seitlich über' : ''}`);
}
console.log(bad.length ? `FEHLER ${bad.join(' | ')}` : 'keine Seitenfehler'); await b.close(); srv.close();
