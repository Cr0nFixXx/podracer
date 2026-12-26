// Online (2026-12-12, ADR 0004): the room as the screens see it – who sits where, what the host picked, whether a race is starting.
// One `OnlineLobby` lives as long as the player is online (held by `App`); it listens to the relay all the time, so nothing the others
// send is lost while a screen changes or a track loads. The host is the source of the lobby: the guests send their seat, the host
// sends everybody the whole lobby back.
import { NetClient, type RelayMsg } from './client';
import { buildGrid, cleanSeat, raceCfgOf, serverUrl, type GridEntry, type RaceCfg, type Seat, type TrackEvent } from './protocol';
import type { NetRace } from '../game/session';
import type { RaceResult } from '../game/Game';
import type { Profile } from '../game/settings';

/** What the players send each other through the relay (`client.send`). */
export type NetMsg =
  | { k: 'seat'; seat: Partial<Seat> }                                  // guest → host: name, racer, paint, ready
  | { k: 'lobby'; seats: Seat[]; cfg: RaceCfg }                         // host → all: the whole lobby
  | { k: 'start'; cfg: RaceCfg; grid: GridEntry[]; seats: Seat[] }      // host → all: load the track
  | { k: 'loaded' }                                                     // guest → host: the track is loaded
  | { k: 'go'; at: number }                                             // host → all: the green light, on the relay's clock (ms)
  | { k: 'snap'; ts: number; p: number[][]; l?: Record<string, number[]> } // everybody: the own pods (and the host's Gegner), stamped in s
  | { k: 'end'; results: RaceResult[] }                                 // host → all: the result
  | { k: 'abort' }                                                      // host → all: the race was ended, back to the lobby
  | TrackEvent                                                          // everybody: what its own pods did to the track
  | { k: 'quit' };                                                      // a guest left the race (it stays in the room)

/** The race that is starting or running, as the race screen needs it. */
export interface OnlineRace { cfg: RaceCfg; net: NetRace }

export class OnlineLobby {
  client = new NetClient();
  seats: Seat[] = []; cfg: RaceCfg | null = null;
  race: OnlineRace | null = null;
  /** shown on the online screen: why the room closed, why the race ended */
  notice = '';
  /** the result the host sent last (guests show it) */
  results: RaceResult[] | null = null;
  private subs = new Set<() => void>(); private version = 0;
  private mine: Omit<Seat, 'slot'> = { name: 'Pilot', podId: '', custom: { colors: ['#fff', '#fff', '#fff'], tuning: {} as Seat['custom']['tuning'] }, ready: false };

  constructor() {
    this.client.on(m => this.onRelay(m));
    this.client.onLost = why => { this.reset(why); };
  }
  get inRoom() { return this.client.inRoom; }
  get host() { return this.client.host; }
  get slot() { return this.client.slot; }
  get code() { return this.client.code; }
  /** for React: a number that changes whenever anything here changed */
  get v() { return this.version; }
  subscribe(f: () => void) { this.subs.add(f); return () => { this.subs.delete(f); }; }
  private changed() { this.version++; for (const f of [...this.subs]) f(); }

  /** Opens a room on the relay (this machine is the host). */
  async open(server: string, profile: Profile) {
    this.notice = ''; this.setMineFrom(profile);
    await this.client.connect(serverUrl(server, location)); await this.client.create();
    this.seats = [{ slot: 0, ...this.mine, ready: false }]; this.cfg = raceCfgOf(profile.race);
    this.changed();
  }
  /** Joins the room with this code. */
  async join(server: string, code: string, profile: Profile) {
    this.notice = ''; this.setMineFrom(profile);
    await this.client.connect(serverUrl(server, location));
    try { await this.client.join(code); } catch (e) { this.client.close(); throw e; }
    this.seats = []; this.cfg = null; this.sendSeat(); this.changed();
  }
  leave() { this.client.leave(); this.client.close(); this.reset(''); }
  private reset(notice: string) { this.seats = []; this.cfg = null; this.race = null; this.results = null; this.notice = notice; this.changed(); }

  private setMineFrom(p: Profile) { this.mine = { name: p.online.name, podId: p.podId, custom: p.custom[p.podId], ready: false }; }
  /** The own seat changed (racer, paint, name, ready). */
  setMine(p: Profile, ready?: boolean) {
    const r = ready ?? this.mine.ready; const next = { name: p.online.name, podId: p.podId, custom: p.custom[p.podId], ready: r };
    if (JSON.stringify(next) === JSON.stringify(this.mine)) return;
    this.mine = next;
    if (this.host) { this.seats = this.seats.map(s => s.slot === 0 ? { slot: 0, ...this.mine } : s); this.broadcast(); }
    else this.sendSeat();
    this.changed();
  }
  get ready() { return this.mine.ready; }
  /** Guest: tells the host its seat and shows it at once (the host does not send the lobby while it races). */
  private sendSeat() {
    this.client.send({ k: 'seat', seat: this.mine } satisfies NetMsg, 0);
    this.seats = this.seats.map(s => s.slot === this.slot ? { slot: s.slot, ...this.mine } : s);
  }
  /** Host: the race settings changed. */
  setCfg(cfg: Parameters<typeof raceCfgOf>[0]) { const c = raceCfgOf(cfg); if (JSON.stringify(c) === JSON.stringify(this.cfg)) return; this.cfg = c; this.broadcast(); this.changed(); }
  private broadcast() { if (this.host && this.cfg && !this.race) this.client.send({ k: 'lobby', seats: this.seats, cfg: this.cfg } satisfies NetMsg); }

  /** Host: deals the grid and starts the race for everybody. */
  startRace() {
    if (!this.host || !this.cfg) return;
    const grid = buildGrid(this.seats, this.cfg.opponents), msg: NetMsg = { k: 'start', cfg: this.cfg, grid, seats: this.seats };
    this.client.lock(true); this.client.send(msg); this.begin(msg);
  }
  private begin(m: Extract<NetMsg, { k: 'start' }>) {
    this.results = null;
    this.race = { cfg: m.cfg, net: { client: this.client, slot: this.slot, host: this.host, grid: m.grid, seats: m.seats, loaded: new Set() } };
    this.changed();
  }
  /** Back from the race to the lobby. The host ending a race ends it for everybody; a guest leaving it leaves only the race. */
  endRace() {
    if (!this.race) return;
    if (this.host) { this.client.send({ k: 'abort' } satisfies NetMsg); this.client.lock(false); }
    else this.client.send({ k: 'quit' } satisfies NetMsg);
    this.race = null; this.mine.ready = false;
    if (this.host) { this.seats = this.seats.map(s => ({ ...s, ready: false })); this.broadcast(); } else this.sendSeat();
    this.changed();
  }

  private onRelay(m: RelayMsg) {
    if (m.t === 'closed') { this.reset(m.msg); this.client.close(); return; }
    if (m.t === 'gone') {
      if (this.host) { this.seats = this.seats.filter(s => s.slot !== m.slot); this.broadcast(); }
      else this.seats = this.seats.filter(s => s.slot !== m.slot);
      this.changed(); return;
    }
    if (m.t !== 'msg' || !m.d || typeof m.d !== 'object') return;
    const d = m.d as NetMsg;
    if (this.host) {
      if (d.k === 'seat') {
        const fallback = this.seats.find(s => s.slot === 0)!.custom;
        const seat = cleanSeat(m.from, d.seat, fallback), i = this.seats.findIndex(s => s.slot === m.from);
        if (i >= 0) this.seats[i] = seat; else this.seats.push(seat);
        this.seats.sort((a, b) => a.slot - b.slot); this.broadcast(); this.changed();
      } else if (d.k === 'loaded' && this.race) this.race.net.loaded.add(m.from);
      return;
    }
    if (m.from !== 0) return; // (a guest hears the lobby, the start and the end from the host only)
    if (d.k === 'lobby') { // (the host clears every „Bereit" after a race: the own button follows the own seat)
      this.seats = d.seats; this.cfg = d.cfg;
      const me = d.seats.find(s => s.slot === this.slot); if (me) this.mine.ready = me.ready;
      this.changed();
    }
    else if (d.k === 'start') this.begin(d);
    else if (d.k === 'end') { this.results = d.results; this.changed(); }
    else if (d.k === 'abort' && this.race) { // (after the result it is only the host going back to the lobby: no notice)
      if (!this.results) this.notice = 'Der Host hat das Rennen beendet.';
      this.race = null; this.mine.ready = false; this.sendSeat(); this.changed();
    }
  }
}
