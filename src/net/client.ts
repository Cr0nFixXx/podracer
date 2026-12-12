// Online (2026-12-12, ADR 0004): the connection to the relay (`server/relay.mjs`). One per online session; it outlives the screens
// (`OnlineLobby` in lobby.ts holds it). The relay's clock is learnt from pings (`ClockSync`) – the race start and every pod state
// are stamped on it.
import { ClockSync } from './protocol';

/** What the relay sends: its own messages and, as `msg`, what another player sent (`from` = that player's place). */
export type RelayMsg =
  | { t: 'room'; code: string; slot: number; host: boolean; peers: number[] }
  | { t: 'peer'; slot: number } | { t: 'gone'; slot: number } | { t: 'closed'; msg: string } | { t: 'error'; msg: string }
  | { t: 'pong'; c: number; s: number }
  | { t: 'msg'; from: number; d: unknown };

const nowMs = () => performance.timeOrigin + performance.now();

export class NetClient {
  ws: WebSocket | null = null; url = '';
  code = ''; slot = -1; host = false; peers = new Set<number>();
  clock = new ClockSync();
  private subs = new Set<(m: RelayMsg) => void>(); private pingT = 0; private closedByUs = false;
  /** called once when the connection is lost (not when `close()` ends it) */
  onLost: ((why: string) => void) | null = null;

  get open() { return !!this.ws && this.ws.readyState === WebSocket.OPEN; }
  get inRoom() { return this.slot >= 0; }
  /** the relay's clock in ms */
  now() { return nowMs() + this.clock.offset; }

  connect(url: string): Promise<void> {
    this.close(); this.url = url; this.closedByUs = false;
    return new Promise((resolve, reject) => {
      let ws: WebSocket;
      try { ws = new WebSocket(url); } catch (e) { reject(new Error(`Ungültige Server-Adresse: ${url}`)); return; }
      this.ws = ws; let done = false;
      const fail = () => { if (!done) { done = true; reject(new Error(`Keine Verbindung zu ${url} – läuft der Server („npm run server")?`)); } };
      const t = setTimeout(() => { fail(); ws.close(); }, 6000);
      ws.onopen = () => {
        clearTimeout(t); done = true;
        // five quick pings for the clock, then one every two seconds (the relay's clock drifts against ours only by milliseconds)
        for (let i = 0; i < 5; i++) setTimeout(() => this.ping(), i * 120);
        this.pingT = window.setInterval(() => this.ping(), 2000);
        resolve();
      };
      ws.onerror = () => { clearTimeout(t); fail(); };
      ws.onclose = () => {
        clearTimeout(t); window.clearInterval(this.pingT); fail();
        const was = this.inRoom; this.ws = null; this.slot = -1; this.code = ''; this.host = false; this.peers.clear();
        if (!this.closedByUs && was) this.onLost?.('Die Verbindung zum Server ist abgerissen.');
      };
      ws.onmessage = ev => {
        let m: RelayMsg; try { m = JSON.parse(String(ev.data)); } catch { return; }
        if (m.t === 'pong') { this.clock.add(m.c, nowMs(), m.s); return; }
        if (m.t === 'room') { this.code = m.code; this.slot = m.slot; this.host = m.host; this.peers = new Set(m.peers); }
        else if (m.t === 'peer') this.peers.add(m.slot);
        else if (m.t === 'gone') this.peers.delete(m.slot);
        else if (m.t === 'closed') { this.slot = -1; this.code = ''; this.host = false; this.peers.clear(); }
        for (const f of [...this.subs]) f(m);
      };
    });
  }
  private ping() { this.raw({ t: 'ping', c: nowMs() }); }
  private raw(m: object) { if (this.open) this.ws!.send(JSON.stringify(m)); }
  on(f: (m: RelayMsg) => void) { this.subs.add(f); return () => { this.subs.delete(f); }; }

  /** Opens a room (this machine is its host) – resolves with the room message. */
  create() { return this.await(() => this.raw({ t: 'create' })); }
  /** Joins the room with this code – rejects with the relay's reason (unknown code, full, a race running). */
  join(code: string) { return this.await(() => this.raw({ t: 'join', code })); }
  private await(send: () => void): Promise<RelayMsg> {
    return new Promise((resolve, reject) => {
      const off = this.on(m => { if (m.t === 'room') { off(); resolve(m); } else if (m.t === 'error') { off(); reject(new Error(m.msg)); } });
      if (!this.open) { off(); reject(new Error('Nicht mit dem Server verbunden.')); return; }
      send();
    });
  }
  /** Sends `d` to everybody else in the room, or to one place. */
  send(d: unknown, to?: number) { this.raw(to === undefined ? { t: 'msg', d } : { t: 'msg', to, d }); }
  /** The host closes the room to new players while a race runs (V1: no late joining). */
  lock(on: boolean) { this.raw({ t: on ? 'lock' : 'unlock' }); }
  leave() { this.raw({ t: 'leave' }); this.slot = -1; this.code = ''; this.host = false; this.peers.clear(); }
  close() {
    this.closedByUs = true; window.clearInterval(this.pingT);
    if (this.ws) { try { this.ws.close(); } catch { /* ignore */ } }
    this.ws = null; this.slot = -1; this.code = ''; this.host = false; this.peers.clear();
  }
}
