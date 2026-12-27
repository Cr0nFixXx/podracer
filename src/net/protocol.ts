// Online (2026-12-12, ADR 0004) – the pure part, no three, no browser: what goes over the wire and how it is read. Unit checks
// `online: …` (tools/ci/unit.ts). The socket is `client.ts`, the lobby `lobby.ts`, the race in `Game` (`Game.net`).
//
// Who computes what: every machine computes its own pod and sends its state `SEND_HZ` times a second; the host also computes the
// Gegner, the start and the result. A pod computed elsewhere (`PodState.remote`) is drawn `INTERP_DELAY` seconds in the past, between
// the two states around that moment (`SnapBuffer`) – always on the clock of the relay (`ClockSync`), which every machine shares.
import { pickRivals } from '../game/roster';
import { PODS } from '../game/data';
import type { PodCustom } from '../game/settings';
import type { TimeOfDay, WeatherKind } from '../game/environment';

export const SEND_HZ = 30;
/** seconds a foreign pod is drawn in the past – two to three of its states lie around that moment */
export const INTERP_DELAY = 0.1;
/** how far a foreign pod is carried on along its speed when its states stop coming (lag) */
export const EXTRAP_MAX = 0.25;
/** a foreign pod that moved farther than this between two states was put back (respawn): no gliding across the gap */
export const SNAP_JUMP = 40;
export const DEFAULT_PORT = 8787;
/** seconds the host waits for slow loaders before the countdown starts anyway */
export const LOAD_WAIT = 90;
/** seconds from „go" to the green light: everybody sees the whole countdown */
export const GO_LEAD = 4.5;

// ---------------------------------------------------------------------------------------------------------------------------------
// The state of one pod as a row of numbers

/** Fields of a packed pod (index into the row). */
export const F = {
  id: 0, x: 1, y: 2, z: 3, vx: 4, vy: 5, vz: 6, yaw: 7, pitch: 8, roll: 9, rollCtl: 10, engYL: 11, engYR: 12, throttle: 13,
  hpL: 14, hpR: 15, heat: 16, overT: 17, lat: 18, groundY: 19, prog: 20, steer: 21, pitchCtl: 22,
  flags: 23, parts: 24, path: 25, idx: 26, lap: 27, rel: 28, finishTime: 29, dead: 30, invuln: 31,
} as const;
export const POD_FIELDS = 32;
/** fields 1 … LERP_END − 1 are smoothed between two states; the rest is taken from the nearer one */
const LERP_END = F.flags;
export const FLAG = { boosting: 1, airbraking: 2, grounded: 4, finished: 8, sliding: 16, upper: 32, zeroG: 64, repairing: 128, overheat: 256 } as const;

/** What a packed state reads and writes on a pod (structural: `PodState` fits). */
export interface PodLike {
  id: number; pos: { x: number; y: number; z: number }; vel: { x: number; y: number; z: number };
  yaw: number; pitch: number; roll: number; rollCtl?: number; pitchCtl?: number; engYL?: number; engYR?: number; steer: number;
  input: { throttle: number };
  hpL: number; hpR: number; heat: number; overT?: number; lat: number; groundY: number; prog: number;
  boosting: boolean; airbraking: boolean; grounded: boolean; finished: boolean; sliding?: boolean; upper?: boolean; zeroG: boolean; repairing: boolean; overheat: boolean;
  parts?: number; path: number; idx: number; lap: number; rel: number; finishTime: number; dead: number; invuln: number;
}

const r2 = (v: number) => Math.round(v * 100) / 100, r3 = (v: number) => Math.round(v * 1000) / 1000, r4 = (v: number) => Math.round(v * 1e4) / 1e4;
export function packPod(p: PodLike): number[] {
  const fl = (p.boosting ? FLAG.boosting : 0) | (p.airbraking ? FLAG.airbraking : 0) | (p.grounded ? FLAG.grounded : 0) | (p.finished ? FLAG.finished : 0)
    | (p.sliding ? FLAG.sliding : 0) | (p.upper ? FLAG.upper : 0) | (p.zeroG ? FLAG.zeroG : 0) | (p.repairing ? FLAG.repairing : 0) | (p.overheat ? FLAG.overheat : 0);
  return [p.id, r2(p.pos.x), r2(p.pos.y), r2(p.pos.z), r2(p.vel.x), r2(p.vel.y), r2(p.vel.z), r4(p.yaw), r4(p.pitch), r4(p.roll), r3(p.rollCtl ?? 0),
    r3(p.engYL ?? 0), r3(p.engYR ?? 0), r3(p.input.throttle), r2(p.hpL), r2(p.hpR), r3(p.heat), r3(p.overT ?? 0), r2(p.lat), r2(p.groundY), r2(p.prog),
    r3(p.steer), r3(p.pitchCtl ?? 0), fl, p.parts ?? 0, p.path, p.idx, p.lap, p.rel, r3(p.finishTime), r3(p.dead), r3(p.invuln)];
}
/** Writes a packed state onto a pod (not its id). */
export function unpackPod(s: readonly number[], p: PodLike) {
  p.pos.x = s[F.x]; p.pos.y = s[F.y]; p.pos.z = s[F.z]; p.vel.x = s[F.vx]; p.vel.y = s[F.vy]; p.vel.z = s[F.vz];
  p.yaw = s[F.yaw]; p.pitch = s[F.pitch]; p.roll = s[F.roll]; p.rollCtl = s[F.rollCtl]; p.engYL = s[F.engYL]; p.engYR = s[F.engYR]; p.input.throttle = s[F.throttle];
  p.hpL = s[F.hpL]; p.hpR = s[F.hpR]; p.heat = s[F.heat]; p.overT = s[F.overT]; p.lat = s[F.lat]; p.groundY = s[F.groundY]; p.prog = s[F.prog];
  p.steer = s[F.steer]; p.pitchCtl = s[F.pitchCtl];
  const fl = s[F.flags];
  p.boosting = !!(fl & FLAG.boosting); p.airbraking = !!(fl & FLAG.airbraking); p.grounded = !!(fl & FLAG.grounded); p.finished = !!(fl & FLAG.finished);
  p.sliding = !!(fl & FLAG.sliding); p.upper = !!(fl & FLAG.upper); p.zeroG = !!(fl & FLAG.zeroG); p.repairing = !!(fl & FLAG.repairing); p.overheat = !!(fl & FLAG.overheat);
  p.parts = s[F.parts]; p.path = s[F.path]; p.idx = s[F.idx]; p.lap = s[F.lap]; p.rel = s[F.rel]; p.finishTime = s[F.finishTime]; p.dead = s[F.dead]; p.invuln = s[F.invuln];
}

// ---------------------------------------------------------------------------------------------------------------------------------
// What happens to the track (plan step 2H, 2026-12-26)

/** Something on the road has changed for good. The machine that computed the pod says so, every machine works out the rest for itself
 *  (breakage/motion.ts). `t` = race clock in ms.
 *  brk: thing `o` was hit by something with speed `v`, `n` = direction from the thing to that (x, z)
 *  wav: air or a blast from `a` along `d` (x, z), strength `p` m/s, reach `r` m
 *  set: set piece `i` came down */
export type TrackEvent =
  | { k: 'brk'; o: number; t: number; v: [number, number, number]; n: [number, number] }
  | { k: 'wav'; t: number; a: [number, number, number]; d: [number, number]; p: number; r: number }
  | { k: 'set'; i: number; t: number };
const nums = (a: unknown, n: number, most: number): a is number[] => Array.isArray(a) && a.length === n && a.every(v => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= most);
const num = (v: unknown, most: number): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= most;
/** What came over the wire, or null: a broken or made-up message must not send pieces to nowhere. */
export function trackEvent(d: unknown): TrackEvent | null {
  const e = d as Record<string, unknown> | null; if (!e || typeof e !== 'object' || !num(e.t, 1e8)) return null;
  if (e.k === 'brk') return num(e.o, 1e6) && Number.isInteger(e.o) && nums(e.v, 3, 500) && nums(e.n, 2, 1.01) ? { k: 'brk', o: e.o, t: e.t, v: e.v as [number, number, number], n: e.n as [number, number] } : null;
  if (e.k === 'wav') return nums(e.a, 3, 1e5) && nums(e.d, 2, 1.01) && num(e.p, 60) && num(e.r, 60) ? { k: 'wav', t: e.t, a: e.a as [number, number, number], d: e.d as [number, number], p: e.p, r: e.r } : null;
  if (e.k === 'set') return num(e.i, 100) && Number.isInteger(e.i) ? { k: 'set', i: e.i, t: e.t } : null;
  return null;
}

const wrapPi = (a: number) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };

/** The states of one foreign pod as they came in, read at any moment between them. Times in seconds on the relay's clock. */
export class SnapBuffer {
  private ts: number[] = []; private ss: number[][] = [];
  get size() { return this.ts.length; }
  get last(): readonly number[] | null { return this.ss.length ? this.ss[this.ss.length - 1] : null; }
  get lastT() { return this.ts.length ? this.ts[this.ts.length - 1] : -Infinity; }
  /** a state stamped `t`; one older than the newest is dropped (a packet that overtook another) */
  push(t: number, s: number[]) {
    if (this.ts.length && t <= this.ts[this.ts.length - 1]) return;
    this.ts.push(t); this.ss.push(s);
    while (this.ts.length > 2 && this.ts[1] < t - 1) { this.ts.shift(); this.ss.shift(); } // (one second is plenty)
  }
  /** The state at moment `t` into `out`: between the two states around it, smoothed; past the newest carried on along its speed for at
   *  most `EXTRAP_MAX` s; before the oldest the oldest. False while there is no state at all. */
  sample(t: number, out: number[]): boolean {
    const n = this.ts.length; if (!n) return false;
    if (t <= this.ts[0] || n === 1) { copy(this.ss[0], out); if (n === 1 && t > this.ts[0]) carry(out, Math.min(EXTRAP_MAX, t - this.ts[0])); return true; }
    if (t >= this.ts[n - 1]) { copy(this.ss[n - 1], out); carry(out, Math.min(EXTRAP_MAX, t - this.ts[n - 1])); return true; }
    let i = n - 2; while (i > 0 && this.ts[i] > t) i--;
    const a = this.ss[i], b = this.ss[i + 1], k = (t - this.ts[i]) / (this.ts[i + 1] - this.ts[i]);
    const jump = Math.hypot(b[F.x] - a[F.x], b[F.y] - a[F.y], b[F.z] - a[F.z]) > SNAP_JUMP;
    copy(k < 0.5 ? a : b, out); // (flags, parts, path … from the nearer state)
    if (jump) return true;
    for (let f = 1; f < LERP_END; f++) out[f] = f === F.yaw ? wrapPi(a[f] + wrapPi(b[f] - a[f]) * k) : a[f] + (b[f] - a[f]) * k;
    return true;
  }
}
function copy(s: readonly number[], out: number[]) { for (let i = 0; i < s.length; i++) out[i] = s[i]; out.length = s.length; }
function carry(out: number[], dt: number) { if (out[F.dead] > 0) return; out[F.x] += out[F.vx] * dt; out[F.y] += out[F.vy] * dt; out[F.z] += out[F.vz] * dt; }

// ---------------------------------------------------------------------------------------------------------------------------------
// The relay's clock

/** Estimates how far the relay's clock is ahead of this machine's: from the ping answers with the shortest round trip (the half of
 *  the round trip is the best guess for the way there). */
export class ClockSync {
  private samples: { rtt: number; off: number }[] = [];
  /** `sent`/`recv`: this machine's clock when the ping left and the answer came (ms); `server`: the relay's clock in the answer */
  add(sent: number, recv: number, server: number) {
    const rtt = Math.max(0, recv - sent); this.samples.push({ rtt, off: server - (sent + rtt / 2) });
    if (this.samples.length > 12) this.samples.shift();
  }
  get ready() { return this.samples.length > 0; }
  /** ms the relay's clock is ahead (0 before the first answer) */
  get offset() { let best = this.samples[0]; for (const s of this.samples) if (s.rtt < best.rtt) best = s; return best ? best.off : 0; }
  get rtt() { let m = Infinity; for (const s of this.samples) m = Math.min(m, s.rtt); return Number.isFinite(m) ? m : 0; }
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Lobby and start

/** What the host picks for the race (a part of `RaceConfig` – the camera is everybody's own). */
export interface RaceCfg { trackId: string; laps: number; opponents: number; difficulty: number; timeOfDay: TimeOfDay; weather: WeatherKind }
/** One human in the room: its place (0 = host), name, racer, paint and Teile, whether it is ready. */
export interface Seat { slot: number; name: string; podId: string; custom: PodCustom; ready: boolean }
/** One place on the starting grid, front to back: a human (its slot) or a Gegner (its racer). */
export type GridEntry = { h: number } | { ai: string };

export function raceCfgOf(r: Omit<RaceCfg, 'timeOfDay' | 'weather'> & { timeOfDay?: TimeOfDay; weather?: WeatherKind }): RaceCfg { return { trackId: r.trackId, laps: r.laps, opponents: r.opponents, difficulty: r.difficulty, timeOfDay: r.timeOfDay ?? 'auto', weather: r.weather ?? 'auto' }; }
/** The host may start when every guest is ready (the host is ready by pressing Start). */
export function allReady(seats: readonly Seat[]) { return seats.every(s => s.slot === 0 || s.ready); }
/** Gegner per race online: as in single player, but humans and Gegner together at most 14 (four humans + ten). */
export const MAX_FIELD = 14;

/** The starting grid the host deals out: `opponents` Gegner drawn from the racers no human flies (as `Game.createPods` offline), the
 *  humans side by side from the row the single player would start in (several rows for more than three), slot order. */
export function buildGrid(seats: readonly Seat[], opponents: number, rnd: () => number = Math.random): GridEntry[] {
  const humans = [...seats].sort((a, b) => a.slot - b.slot);
  const n = Math.max(0, Math.min(opponents, MAX_FIELD - humans.length));
  const ai: GridEntry[] = pickRivals(humans.map(h => h.podId), n, rnd).map(d => ({ ai: d.id }));
  const playerGrid = Math.min(n, Math.floor(n * 0.6)), at = humans.length > 1 ? Math.min(Math.floor(playerGrid / 3) * 3, Math.max(0, n - 1)) : playerGrid;
  ai.splice(Math.max(0, at), 0, ...humans.map(h => ({ h: h.slot })));
  return ai;
}
/** A seat as a guest sends it, forced into what this build knows (unknown racer → the first). */
export function cleanSeat(slot: number, v: Partial<Seat> | undefined, fallback: PodCustom): Seat {
  const podId = PODS.some(p => p.id === v?.podId) ? v!.podId! : PODS[0].id;
  const name = cleanName(v?.name) || `Spieler ${slot + 1}`;
  return { slot, name, podId, custom: v?.custom && typeof v.custom === 'object' && Array.isArray(v.custom.colors) ? v.custom : fallback, ready: !!v?.ready };
}
export function cleanName(s: unknown) { return String(s ?? '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 16); }

// ---------------------------------------------------------------------------------------------------------------------------------
// Where the relay is

/** The address the game connects to. `input` = the field „Server-Adresse" ('' = find it): a host name, host:port, or an http(s) /
 *  ws(s) address. Without an input: the page's own server when the page came from one (the relay serves the web build), else this PC. */
export function serverUrl(input: string, loc?: { protocol: string; host: string; port: string } | null): string {
  let s = input.trim();
  if (!s) {
    if (loc && (loc.protocol === 'http:' || loc.protocol === 'https:') && loc.port !== '5173' && loc.port !== '4173') return `${loc.protocol === 'https:' ? 'wss' : 'ws'}://${loc.host}`;
    return `ws://localhost:${DEFAULT_PORT}`;
  }
  s = s.replace(/^http:\/\//i, 'ws://').replace(/^https:\/\//i, 'wss://');
  if (!/^wss?:\/\//i.test(s)) s = `ws://${s}`;
  if (!/^wss?:\/\/(\[[^\]]+\]|[^/:]+):\d+/i.test(s) && /^ws:\/\//i.test(s)) s = s.replace(/^(ws:\/\/(\[[^\]]+\]|[^/:]+))/i, `$1:${DEFAULT_PORT}`);
  return s.replace(/\/+$/, '');
}
