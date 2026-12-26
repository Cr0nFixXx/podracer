// Live check of the online relay (2026-12-12, ADR 0004) – part of `npm run check` (`npm run check:net`): starts `server/relay.mjs` on
// a free port, connects three WebSocket clients and walks a room through: open, join, a wrong code, messages to all and to one place,
// the relay's clock, a guest leaving, the host leaving. The pure room logic has its unit checks (`online: rooms …`); this proves the
// sockets, the JSON and the process.
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import WebSocket from 'ws';

const relay = spawn(process.execPath, [fileURLToPath(new URL('../../server/relay.mjs', import.meta.url))], { env: { ...process.env, PORT: '0' }, stdio: ['ignore', 'pipe', 'inherit'] });
const fail = msg => { console.log(`  FAIL net: ${msg}`); relay.kill(); process.exit(1); };
const timer = setTimeout(() => fail('timed out after 40 s'), 40000);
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
// Two machines, one heap (plan step 2H): the host and a guest break things, partly the same one at the same moment. Their pictures run at
// different speeds, on different graphics settings, and the news take their time – at the end every piece has to lie in the same place on both, to the last bit.
{
  const out = fileURLToPath(new URL('./out/heaps.mjs', import.meta.url)); await build({ entryPoints: [fileURLToPath(new URL('./heaps.ts', import.meta.url))], bundle: true, platform: 'node', format: 'esm', outfile: out, logLevel: 'error' });
  const warn = console.warn; console.warn = () => {}; const { machine } = await import(pathToFileURL(out).href), one = machine('boonta', 0, 1), two = machine('boonta', 1, 3);
  const tell = (from, news) => { for (const d of [news].flat()) from.send({ t: 'msg', d }); }, hear = async (sock, m, n) => { for (let i = 0; i < n; i++) { const g = await sock.next(q => q.t === 'msg' && ['brk', 'wav', 'set'].includes(q.d.k)); m.take(g.d, g.from); } };
  const a = one.hit('faesser', 0, 5012, 131), b = two.hit('faesser', 0, 5004, 97), c = two.hit('fracht', 0, 6200, 140); tell(A, a); one.step(5400, 0.016); two.step(6500, 0.03); tell(B, [b, c]);
  await hear(B, two, 1); await hear(A, one, 2); for (let t = 5400; t < 9000; t += 16.7) one.step(t, 0.0167); for (let t = 6500; t < 9000; t += 43) two.step(t, 0.043);
  const w = [...one.blast('faesser', 0, 8800), ...one.blast('fracht', 0, 8900)]; if (w.length < 2) fail('the blast moved nothing'); tell(A, w); two.step(11000, 0.043); await hear(B, two, w.length);
  for (const m of [one, two]) for (let t = 11000; t < 32000; t += 500) m.step(t, 0.5); console.warn = warn; const s1 = one.sum(), s2 = two.sum(); if (s1.length < 40) fail(`nothing broke: ${s1}`); eq(s2, s1, 'the same pieces in the same places on both machines');
}
C.close(); eq(await A.next(m => m.t === 'gone'), { t: 'gone', slot: 2 }, 'a guest closes its connection');
A.close(); eq((await B.next(m => m.t === 'closed')).t, 'closed', 'the host leaves – the room closes');
const res = await fetch(`http://127.0.0.1:${port}/`); if (res.status !== 200 && res.status !== 404) fail(`HTTP ${res.status}`);
B.close(); clearTimeout(timer); relay.kill();
console.log(`Net check passed (relay on port ${port}: room, join, messages, clock, one heap on two machines, lock, leave; HTTP ${res.status}).`);
