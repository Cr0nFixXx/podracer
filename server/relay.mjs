// The online relay (2026-12-12, ADR 0004): one small Node server – `npm run server` (port 8787, `PORT=…` to change it).
// - WebSocket on any path: rooms with a code (rooms.mjs), messages passed on as they are, the server's clock for the race start (`ping`).
// - HTTP: serves the web build `build/` (`npm run build:web`) when it is there – then the friends open `http://<this PC>:8787` and the
//   game finds the server by itself. The single file (`dist/index.html`) and the dev server ask for the address („Server-Adresse").
// Behind https (a hosted game) the relay needs TLS – put it behind a proxy that speaks `wss`; V1 does not do TLS itself.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { networkInterfaces } from 'node:os';
import { WebSocketServer } from 'ws';
import { Rooms } from './rooms.mjs';

const PORT = Number(process.env.PORT || process.argv[2] || 8787);
const ROOT = resolve(fileURLToPath(new URL('../build', import.meta.url)));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.ktx2': 'image/ktx2' };

const http = createServer(async (req, res) => {
  try {
    const url = new URL(req.url ?? '/', 'http://x'); let p = decodeURIComponent(url.pathname);
    if (p.endsWith('/')) p += 'index.html';
    const file = normalize(join(ROOT, p));
    if (!file.startsWith(ROOT + sep)) { res.writeHead(403).end(); return; }
    const st = await stat(file).catch(() => null);
    if (!st || !st.isFile()) { res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end(st === null && p === '/index.html' ? 'Podracer-Server läuft. Kein Web-Build gefunden – „npm run build:web" baut ihn nach build/.' : 'nicht gefunden'); return; }
    res.writeHead(200, { 'content-type': TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream', 'cache-control': p === '/index.html' ? 'no-cache' : 'max-age=3600' });
    res.end(await readFile(file));
  } catch { res.writeHead(500).end(); }
});

const rooms = new Rooms(), socks = new Map(); let nextId = 1;
const send = (id, msg) => { const ws = socks.get(id); if (ws && ws.readyState === 1) ws.send(JSON.stringify(msg)); };
const wss = new WebSocketServer({ server: http, maxPayload: 256 * 1024 });
wss.on('connection', ws => {
  const id = nextId++; socks.set(id, ws); ws.isAlive = true;
  ws.on('pong', () => { ws.isAlive = true; });
  ws.on('message', raw => {
    let msg; try { msg = JSON.parse(String(raw)); } catch { return; }
    if (!msg || typeof msg !== 'object') return;
    if (msg.t === 'ping') { send(id, { t: 'pong', c: msg.c, s: Date.now() }); return; } // (the clocks of all players meet here: ClockSync)
    for (const [to, m] of rooms.handle(id, msg)) send(to, m);
  });
  ws.on('close', () => { socks.delete(id); for (const [to, m] of rooms.leave(id)) send(to, m); });
});
// a connection that stopped answering (a PC gone to sleep, a pulled cable) is closed after 20–40 s – its room hears „gone"
setInterval(() => { for (const ws of wss.clients) { if (!ws.isAlive) { ws.terminate(); continue; } ws.isAlive = false; ws.ping(); } }, 20000).unref();

http.listen(PORT, () => {
  const port = http.address().port, ips = Object.values(networkInterfaces()).flat().filter(a => a && a.family === 'IPv4' && !a.internal).map(a => a.address);
  console.log(`Podracer-Server auf Port ${port}`);
  console.log(`  Server-Adresse im Spiel: ws://localhost:${port}${ips.length ? ' · im Netz: ' + ips.map(ip => `ws://${ip}:${port}`).join(' · ') : ''}`);
  stat(ROOT).then(() => console.log(`  Web-Build: http://localhost:${port}${ips.length ? ' · ' + ips.map(ip => `http://${ip}:${port}`).join(' · ') : ''}`), () => console.log('  (kein Web-Build in build/ – nur der Raum-Dienst läuft)'));
});
