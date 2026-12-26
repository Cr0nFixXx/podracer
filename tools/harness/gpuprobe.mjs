// Does WebGPU run on the real graphics card of this machine? Prints vendor, architecture and driver, exit 1 without a card.
//   PLAYWRIGHT_DIR=/root/pw node tools/harness/gpuprobe.mjs
// Under Linux Chromium needs exactly these switches. With --disable-vulkan-surface or --use-vulkan=native there is no adapter (2026-12-26).
import { createRequire } from 'node:module';
import http from 'node:http';
import path from 'node:path';

const { chromium } = createRequire(path.join(process.env.PLAYWRIGHT_DIR ?? '/root/pw', 'x.js'))('playwright');
const page = http.createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end('<canvas id=c width=64 height=64></canvas>'); }).listen(0);
const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--no-sandbox', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-angle=vulkan'] });
let ok = false;
try {
  const p = await browser.newPage(); await p.goto(`http://localhost:${page.address().port}/`); // (WebGPU needs a secure context: localhost is one)
  const r = await p.evaluate(async () => {
    const a = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' }); if (!a) return null;
    const gl = document.createElement('canvas').getContext('webgl2'), ext = gl?.getExtension('WEBGL_debug_renderer_info');
    return { vendor: a.info.vendor, architecture: a.info.architecture, zeitmessung: a.features.has('timestamp-query'), webgl2: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : null };
  });
  ok = !!r && !/swiftshader/i.test(`${r.vendor} ${r.architecture}`); console.log(r ? JSON.stringify(r) : 'kein Adapter', ok ? '· echte Karte' : '· KEINE echte Karte');
} catch (e) { console.log('FEHLER', String(e).slice(0, 300)); }
await browser.close(); page.close(); process.exit(ok ? 0 : 1);
