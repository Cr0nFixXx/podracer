// Live check of the online relay (2026-12-12, ADR 0004) – part of `npm run check` (`npm run check:net`): starts `server/relay.mjs` on
// a free port, connects three WebSocket clients and walks a room through: open, join, a wrong code, messages to all and to one place,
// the relay's clock, a guest leaving, the host leaving. The pure room logic has its unit checks (`online: rooms …`); this proves the
// sockets, the JSON and the process.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import WebSocket from 'ws';

const relay = spawn(process.execPath, [fileURLToPath(new URL('../../server/relay.mjs', import.meta.url))], { env: { ...process.env, PORT: '0' }, stdio: ['ignore', 'pipe', 'inherit'] });
const fail = msg => { console.log(`  FAIL net: ${msg}`); relay.kill(); process.exit(1); };
const timer = setTimeout(() => fail('timed out after 15 s'), 15000);
const port = await new Promise(res => { let out = ''; relay.stdout.on('data', b => { out += b; const m = /Port (\d+)/.exec(out); if (m) res(Number(m[1])); }); });
const url = `ws://127.0.0.1:${port}`;

/** a client with a queue of what it received */
function client() {
  const ws = new WebSocket(url), inbox = [], waiters = [];
  ws.on('message', raw => { const m = JSON.parse(String(raw)); const w = waiters.findIndex(x => x.pred(m)); if (w >= 0) waiters.splice(w, 1)[0].res(m); else inbox.push(m); });
  const c = {
    ready: new Promise(res => ws.on('open', res)),
    send: m => ws.send(JSON.stringify(m)),
    next: (pred = () => true) => { const i = inbox.findIndex(pred); if (i >= 0) return Promise.resolve(inbox.splice(i, 1)[0]); return new Promise(res => waiters.push({ pred, res })); },
    close: () => ws.close(),
  };
  return c;
}
const eq = (a, b, what) => { if (JSON.stringify(a) !== JSON.stringify(b)) fail(`${what}: expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`); };

const A = client(), B = client(), C = client(); await Promise.all([A.ready, B.ready, C.ready]);
A.send({ t: 'create' }); const room = await A.next(m => m.t === 'room'); eq([room.slot, room.host], [0, true], 'host');
C.send({ t: 'join', code: 'QQQQ' }); eq((await C.next()).t, 'error', 'unknown code');
B.send({ t: 'join', code: room.code.toLowerCase() }); const rb = await B.next(m => m.t === 'room'); eq([rb.slot, rb.host, rb.peers], [1, false, [0]], 'guest');
eq(await A.next(m => m.t === 'peer'), { t: 'peer', slot: 1 }, 'the host hears of the guest');
B.send({ t: 'msg', to: 0, d: { k: 'seat', name: 'B' } }); eq(await A.next(m => m.t === 'msg'), { t: 'msg', from: 1, d: { k: 'seat', name: 'B' } }, 'guest → host');
A.send({ t: 'msg', d: { k: 'go', at: 5 } }); eq(await B.next(m => m.t === 'msg'), { t: 'msg', from: 0, d: { k: 'go', at: 5 } }, 'host → all');
const t0 = Date.now(); B.send({ t: 'ping', c: 42 }); const pong = await B.next(m => m.t === 'pong');
if (pong.c !== 42 || Math.abs(pong.s - t0) > 2000) fail(`pong ${JSON.stringify(pong)}`);
A.send({ t: 'lock' }); C.send({ t: 'join', code: room.code }); eq((await C.next()).t, 'error', 'join while a race runs');
A.send({ t: 'unlock' }); C.send({ t: 'join', code: room.code }); eq((await C.next(m => m.t === 'room')).slot, 2, 'third player');
C.close(); eq(await A.next(m => m.t === 'gone'), { t: 'gone', slot: 2 }, 'a guest closes its connection');
A.close(); eq((await B.next(m => m.t === 'closed')).t, 'closed', 'the host leaves – the room closes');
const res = await fetch(`http://127.0.0.1:${port}/`); if (res.status !== 200 && res.status !== 404) fail(`HTTP ${res.status}`);
B.close(); clearTimeout(timer); relay.kill();
console.log(`Net check passed (relay on port ${port}: room, join, messages, clock, lock, leave; HTTP ${res.status}).`);
