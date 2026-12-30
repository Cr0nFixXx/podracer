// ===== Oovo IV as a prison (2026-12-05): guard towers with searchlights, floodlights and chevron boards at the forks =====
// What the two tracks of the prison moon get on top of the decor every world has:
//   guard towers   – beside the open road, about one every TOWER_STEP metres. Each carries a searchlight that sweeps its stretch of
//                    road and catches the pod that comes through: the spot runs along under it and lets go when the pod has left.
//   floodlights    – two masts light the mouth of every Nebenstrecke,
//   chevron boards – one stands 140–300 m before it on the side the route leaves.
// None of these lights is a real light (docs/regeln/umwelt.md: the head lamp is the only one) – a beam is an additive cone, its
// spot an additive disc on the road.
// `prisonSpots`, `sweepPoint` and `stepSearch` say where everything is and how the lights move (no three.js: the node checks run
// them on both tracks); `addPrison` builds and moves it.
// 2026-12-05, later that day: every world has Nebenstrecken now. Their forks get the same chevron board and the same two floodlights
// (`towers` = false: no guard towers) – and outside the prison moon the floodlights follow the time of day (`Prison.setLight`).
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { DS, mulberry32, type Sample, type TrackData } from './trackBuilder';
import { HOVER } from './physics';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { abs, dot, fract, hash, instanceIndex, instancedBufferAttribute, length, max, mix, normalView, oneMinus, positionGeometry, positionView, positionViewDirection, pow, smoothstep, step, time, uv, varying, vec3 } = TSL;

/** One tower per this many metres of road, where there is room (graphics setting "Details" from 0.85; below that three of four
 *  or every second one of the same towers, from 1.25 one more in every second gap). */
export const TOWER_STEP = 560;
/** A tower stands this far beyond the road edge · carries its lamp this high above the road (or the ground, if that is higher), m. */
export const TOWER_EDGE: [number, number] = [22, 34], TOWER_TOP: [number, number] = [26, 34];
/** The spot wanders this far up and down the road from its tower (m) · radius of the spot on the road (m) · a pod is caught
 *  within this distance of the tower (m). */
export const SEARCH_REACH = 70, SPOT_R = 5.5, CATCH = 150;
/** The spot never moves faster than this while it sweeps (m/s) – a light that races over the road reads as a glitch. */
const SPOT_SPEED = 40;
/** A pod is followed this many samples beyond the swept stretch, as far as the road stays open. */
const CATCH_LEAD = 25;
/** How fast a light locks on to a pod and lets it go again (1/s) · how fast it swings from one pod to the next (1/s). */
const LOCK_UP = 2.4, LOCK_DOWN = 1, SWING = 2.4;
const GAP_CAP = 16;
/** A chevron board on the rim of a canyon hangs at most this high above the road (m) – higher up nobody looks. */
export const RIM_MAX = 40;
/** How many samples before the fork a chevron board stands: the usual places, and those that are tried when none of them works. */
const NEAR = [100, 90, 110, 80, 120, 130, 75, 140, 148], FAR = [60, 50, 160, 170, 180, 190, 200, 220, 240, 260];

/** A guard tower: road sample it stands at, side (−1 / 1), foot (y = ground), height of the lamp above the foot, heading of the
 *  cabin (it looks at the road); `a` … `b` = the main samples its spot sweeps, `ca` … `cb` = those in which it follows a pod,
 *  `lat` = how far the spot wanders to both sides of the centre line (m), `w` / `ph` = speed (rad/s) and phase of the sweep. */
export interface TowerSpot { i: number; side: number; x: number; y: number; z: number; top: number; yaw: number; a: number; b: number; ca: number; cb: number; lat: number; w: number; ph: number }
/** A floodlight at the mouth of a Nebenstrecke: which path, foot of the mast, height of the lamp above it, the point on the route
 *  it lights, radius of its spot there (m). */
export interface FloodSpot { path: number; x: number; y: number; z: number; top: number; ax: number; ay: number; az: number; r: number }
/** A chevron board before a fork: which path, main sample, side, centre of the board, its heading (the front faces the pods that
 *  come), the side its chevrons point to, ground under its post, how far its post stands beyond the road edge (m). */
export interface ChevronSpot { path: number; i: number; side: number; x: number; y: number; z: number; yaw: number; dir: number; foot: number; off: number }
export interface PrisonSpots { towers: TowerSpot[]; floods: FloodSpot[]; boards: ChevronSpot[] }
/** A point on the main road: world position on the surface and the (fractional) sample it lies at. */
export interface SpotPoint { x: number; y: number; z: number; si: number }
/** What a searchlight needs to know of a pod (PodState has all of it). */
export interface SearchPod { pos: { x: number; y: number; z: number }; dead: number; path?: number; idx?: number; groundY?: number; isPlayer?: boolean }
/** The state of one searchlight: `lock` 0 = it sweeps … 1 = it holds a pod; `x, y, z, si` = where its spot lies now. (The rest
 *  is its own: which pod it holds, the point it holds, where it swings from.) */
export interface SearchState extends SpotPoint { lock: number; who: number; hx: number; hy: number; hz: number; hs: number; fx: number; fy: number; fz: number; fs: number; v: number }
export const newSearch = (): SearchState => ({ lock: 0, x: 0, y: 0, z: 0, si: 0, who: -1, hx: 0, hy: 0, hz: 0, hs: 0, fx: 0, fy: 0, fz: 0, fs: 0, v: 1 });

const openRoad = (s: Sample) => !(s.roof > 0) && !s.zeroG && !s.gap && s.ramp === 0 && !s.bridge && !s.underpass && !s.lake;
const hashK = (seed: number, k: number) => (Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(k + 1, 0xc2b2ae35)) >>> 0;

/** Where the towers, floodlights and chevron boards of a track on the prison moon stand. `heightAt` = terrain height; `detail` =
 *  the graphics setting (0.2 … 1.6: fewer or more towers – a lower setting only leaves towers out, it moves none; the forks are
 *  always lit); `seed` = any number that is the same for the same track; `taken` = where something stands already (centre and
 *  radius of its footprint, m). */
export function prisonSpots(td: TrackData, heightAt: (x: number, z: number) => number, detail: number, seed: number, taken: { x: number; z: number; r: number }[] = [], withTowers = true): PrisonSpots {
  const S = td.main.samples, N = td.N, closed = td.main.closed;
  const W = (i: number): Sample => S[closed ? ((i % N) + N) % N : Math.max(0, Math.min(N - 1, i))];
  const out: PrisonSpots = { towers: [], floods: [], boards: [] };
  const used = taken.slice(); // what stands there already, and what this function has placed
  const roomAt = (x: number, z: number, r: number) => !used.some(b => (b.x - x) ** 2 + (b.z - z) ** 2 < (b.r + r) ** 2);
  const idxDist = (a: number, b: number) => { const d = Math.abs(a - b); return closed ? Math.min(d, N - d) : d; };
  const ground = (x: number, z: number, r: number) => Math.min(heightAt(x, z), heightAt(x + r, z), heightAt(x - r, z), heightAt(x, z + r), heightAt(x, z - r));
  // metres from a point to the nearest edge of any road, GAP_CAP at most (negative: on a road)
  const cell = 48, grid = new Map<number, Sample[]>(), key = (cx: number, cz: number) => cx * 100003 + cz; let hwMax = 0;
  for (const p of td.paths) for (const q of p.samples) { const k = key(Math.floor(q.x / cell), Math.floor(q.z / cell)); let l = grid.get(k); if (!l) { l = []; grid.set(k, l); } l.push(q); if (q.hw > hwMax) hwMax = q.hw; }
  const ring = Math.ceil((GAP_CAP + hwMax) / cell);
  const roadGap = (x: number, z: number) => {
    let m = GAP_CAP; const cx = Math.floor(x / cell), cz = Math.floor(z / cell);
    for (let gx = cx - ring; gx <= cx + ring; gx++) for (let gz = cz - ring; gz <= cz + ring; gz++) for (const q of grid.get(key(gx, gz)) ?? []) { const d = Math.hypot(q.x - x, q.z - z) - q.hw; if (d < m) m = d; }
    return m;
  };

  // ---- guard towers ----
  const REACH = Math.floor(SEARCH_REACH / DS), all: TowerSpot[] = [];
  /** how many samples of open road lie before (dir −1) or behind (dir 1) sample i – it stops 8 m short of a roof, a tube, a bridge */
  const openRun = (i: number, dir: number, max: number) => { let n = 0; while (n < max + 4) { const j = i + dir * (n + 1); if ((!closed && (j < 2 || j > N - 3)) || !openRoad(W(j))) break; n++; } return Math.min(max, n - 4); };
  const towerAt = (i: number, side: number, edge: number, lampUp: number, wRand: number, ph: number): TowerSpot | null => {
    if (!closed && (i < 40 || i > N - 41)) return null;
    if (idxDist(i, td.startIdx) < 80 || idxDist(i, td.finishIdx) < 60) return null;
    if (td.setPieces.some(sp => idxDist(sp.idx, i) < 45)) return null;
    const s = W(i);
    if (!openRoad(s)) return null;
    // no fork mouth on its side (the route that leaves there needs the room), no cliff (it would stand in the rock)
    for (let d = -30; d <= 30; d += 2) { const q = W(i + d); if (side < 0 ? q.openL : q.openR) return null; if (Math.abs(d) <= 10 && (side < 0 ? q.hL : q.hR) >= 6) return null; }
    const la = openRun(i, -1, REACH), lb = openRun(i, 1, REACH);
    if (la < 12 || lb < 12 || la + lb < 40) return null;
    const off = s.hw + edge, x = s.x + s.rx * side * off, z = s.z + s.rz * side * off;
    if (roadGap(x, z) < 13 || !roomAt(x, z, 5.5)) return null;
    if (all.some(t => Math.hypot(t.x - x, t.z - z) < 160)) return null;
    const y = ground(x, z, 4);
    if (y > s.y + 14) return null; // on a hill high above the road: the beam would come in flat
    const top = Math.max(s.y, y) + lampUp - y, lampY = y + top;
    if (top > 105) return null;
    // what the spot may do on this stretch: stay inside the narrowest part of the road, below the lamp, within reach of the beam
    let hwMin = 1e9, cMax = 0;
    for (let q = i - la; q <= i + lb; q++) { const ws = W(q); hwMin = Math.min(hwMin, ws.hw); cMax = Math.max(cMax, Math.abs(ws.curv)); }
    const lat = Math.min(16, hwMin - SPOT_R - 1);
    if (lat < 1) return null;
    for (let q = i - la; q <= i + lb; q++) { const ws = W(q); if (ws.y + Math.abs(ws.bank) * lat + 0.5 > lampY - 14) return null; }
    for (const q of [i - la, i + lb]) for (const l of [-lat, lat]) { const ws = W(q); if (Math.hypot(ws.x + ws.rx * l - x, ws.y - lampY, ws.z + ws.rz * l - z) > 165) return null; }
    const w = Math.min(wRand, SPOT_SPEED / Math.hypot((la + lb) / 2 * DS * (1 + cMax * lat), 1.37 * lat));
    let ca = i - la, cb = i + lb;
    for (let q = 0; q < CATCH_LEAD && (closed || ca > 0) && openRoad(W(ca - 1)); q++) ca--;
    for (let q = 0; q < CATCH_LEAD && (closed || cb < N - 1) && openRoad(W(cb + 1)); q++) cb++;
    return { i, side, x, y, z, top, yaw: Math.atan2(-s.rx * side, -s.rz * side), a: i - la, b: i + lb, ca, cb, lat, w, ph };
  };
  const step = TOWER_STEP / DS, count = Math.floor(N / step), SHIFTS = [0, 14, -14, 28, -28, 42, -42, 56, -56, 70, -70, 84, -84, 98, -98];
  /** the tower nearest to main sample `c` for which there is room, on side `pref` if that works there */
  const tryAt = (c: number, k: number, pref: number) => {
    const rnd = mulberry32(hashK(seed, k));
    const edge = TOWER_EDGE[0] + 1 + rnd() * (TOWER_EDGE[1] - TOWER_EDGE[0] - 2), lampUp = TOWER_TOP[0] + 1 + rnd() * (TOWER_TOP[1] - TOWER_TOP[0] - 2);
    const wRand = 0.42 + rnd() * 0.2, ph = rnd() * Math.PI * 2;
    for (const sh of SHIFTS) for (const side of [pref, -pref]) {
      const t = towerAt(Math.round(c) + sh, side, edge, lampUp, wRand, ph);
      if (t) { all.push(t); used.push({ x: t.x, z: t.z, r: 5.5 }); return t; }
    }
    return null;
  };
  // the towers of "Details" 1 are worked out at every setting, so that a lower one only leaves some out (every second one, or one
  // of four) and what stands at the forks never moves. Sides: left, right, right, left … counted over the towers that found
  // room – thinned out they still alternate.
  const share = detail < 0.55 ? 0.5 : detail < 0.85 ? 0.75 : 1;
  if (withTowers) for (let k = 0; k < count; k++) {
    const t = tryAt((k + 0.5) * step, k, [-1, 1, 1, -1][all.length % 4]);
    if (t && Math.floor((k + 1) * share) > Math.floor(k * share)) out.towers.push(t);
  }
  if (withTowers && detail >= 1.25) for (let k = 1; k < count; k += 2) { // (one more in every second gap, on the side that has fewer)
    const t = tryAt(k * step, 1000 + k, out.towers.filter(q => q.side < 0).length > out.towers.length / 2 ? 1 : -1);
    if (t) out.towers.push(t);
  }
  out.towers.sort((a, b) => a.i - b.i);

  // ---- the forks of the Nebenstrecken ----
  for (const p of td.paths) {
    if (p.alt === 'river') continue; // (2OC: no fork, the road lies open to the river there)
    if (!p.alt) continue;
    const ia = p.mainFrom + 12, P = p.samples, sd = p.side;
    // the chevron board: 200 m before the fork if there is room, else a little nearer or further. Not on the outside of a corner
    // if that can be helped: the corner's own arrow boards stand there (props.ts: 5 m beyond the edge where the road turns
    // tighter than 160 m), and one board would hide the other
    const cornerOut = (i: number) => { for (let d = -26; d <= 26; d += 2) { const q = W(i + d); if (Math.abs(q.curv) >= 1 / 160 && (q.curv > 0 ? -1 : 1) === sd) return true; } return false; };
    // Where it may stand, the first that works: (0) beside the open road · (1) in a canyon (a wall of 4 m and more on that side)
    // on the rim behind the wall, where the wall is lowest, up to RIM_MAX metres above the road · (2) on a bridge, on an arm from
    // under the deck. If none of the usual distances works – a tunnel ends just before the fork – nearer or further away (FAR).
    board: for (const backs of [NEAR, FAR]) for (const mode of [0, 1, 2]) for (const strict of [true, false]) {
      let best: ChevronSpot | null = null;
      for (const back of backs) for (const off of mode === 1 ? [12, 15, 18] : [8, 10, 6]) {
        const i = ia - back; if (i < 2 || (strict && cornerOut(i))) continue;
        const s = S[i], wall = (sd < 0 ? s.hL : s.hR) >= 4 && !(sd < 0 ? s.rockL : s.rockR);
        if (s.roof > 0 || s.zeroG || s.gap || (sd < 0 ? s.openL : s.openR) || wall !== (mode === 1) || !!s.bridge !== (mode === 2)) continue;
        const l = s.hw + off, x = s.x + s.rx * sd * l, z = s.z + s.rz * sd * l;
        if (roadGap(x, z) < 2 || !roomAt(x, z, 4.5)) continue;
        const foot = ground(x, z, 1.5), low = Math.max(s.y + 6.5, Math.max(s.y - sd * s.hw * s.bank, foot) + 8.5), y = mode === 1 ? low : Math.min(s.y + 13.5, low);
        if (mode === 1 && y > s.y + RIM_MAX) continue;
        const c: ChevronSpot = { path: p.id, i, side: sd, x, y, z, yaw: Math.atan2(-s.tx, -s.tz), dir: sd, foot, off };
        if (mode !== 1) { best = c; break; }
        if (!best || c.y - S[c.i].y < best.y - S[best.i].y) best = c;
      }
      if (best) { out.boards.push(best); used.push({ x: best.x, z: best.z, r: 4.5 }); break board; }
    }
    // two floodlights on the mouth: their masts stand on the outer side of the route, one before the mouth and one behind it,
    // and their spots lie on the route between them (under the open sky: a gallery has its own lamps)
    const roofAt = P.findIndex(q => q.roof > 0), jMax = Math.min(P.length - 1, roofAt < 0 ? 1e9 : roofAt - 2), aimMax = Math.min(59, jMax - 2);
    const mast = (js: number[], aimJ: number): boolean => {
      const aim = P[Math.max(0, Math.min(aimJ, aimMax))], r = Math.max(3, Math.min(7, aim.hw - 5));
      for (const j of js) for (const off of [5.5, 7.5, 9.5, 12]) {
        const q = P[Math.max(0, Math.min(j, jMax))], l = q.hw + off, x = q.x + q.rx * sd * l, z = q.z + q.rz * sd * l;
        if (roadGap(x, z) < 3.5 || !roomAt(x, z, 2.5) || Math.hypot(x - aim.x, z - aim.z) > 64) continue;
        const y = ground(x, z, 1.5), top = Math.max(aim.y, y) + 21 - y;
        if (top > 90) continue;
        out.floods.push({ path: p.id, x, y, z, top, ax: aim.x, ay: aim.y + 0.28, az: aim.z, r });
        used.push({ x, z, r: 2.5 });
        return true;
      }
      return false;
    };
    if (!mast([6, 4, 8, 10, 2, 12, 14], 22)) mast([18, 22, 26, 30, 34, 38], 24); // (2NR: another side road may leave right beside the mouth, then a little way in)
    mast([54, 52, 56, 50, 58, 48, 46, 44, 42, 40], 38);
  }
  return out;
}

/** The point on the surface of the main road at the (fractional) sample `si`, `lat` metres right of the centre line. */
function roadPoint(td: TrackData, si: number, lat: number, o: SpotPoint) {
  const S = td.main.samples, N = td.N, cl = td.main.closed, i0 = Math.floor(si), f = si - i0;
  const a = S[cl ? ((i0 % N) + N) % N : Math.max(0, Math.min(N - 1, i0))], b = S[cl ? (((i0 + 1) % N) + N) % N : Math.max(0, Math.min(N - 1, i0 + 1))];
  const hw = a.hw + (b.hw - a.hw) * f, e = hw > 0.1 ? Math.min(1, Math.abs(lat) / hw) : 0;
  o.x = a.x + (b.x - a.x) * f + (a.rx + (b.rx - a.rx) * f) * lat;
  o.z = a.z + (b.z - a.z) * f + (a.rz + (b.rz - a.rz) * f) * lat;
  o.y = a.y + (b.y - a.y) * f - lat * (a.bank + (b.bank - a.bank) * f) + (1 - e * e) * 0.2 + 0.08; // (the crown of the road: `frameAt`)
  o.si = si;
}

/** Where the spot of a tower lies at time `t` (s) while it sweeps: up and down its stretch, and across the road at another pace –
 *  the two never repeat together, so the light does not look like a pendulum. */
export function sweepPoint(td: TrackData, tw: TowerSpot, t: number, o: SpotPoint) {
  roadPoint(td, (tw.a + tw.b) / 2 + Math.sin(tw.w * t + tw.ph) * (tw.b - tw.a) / 2, Math.sin(1.37 * tw.w * t + 2.1 * tw.ph) * tw.lat, o);
}

const SW: SpotPoint = { x: 0, y: 0, z: 0, si: 0 };
/** One step of a searchlight: it sweeps (`sweepPoint` at time `t`) until a pod flies through its stretch of the main road – then
 *  it swings over (`lock` rises) and its spot lies on the road under the pod. It holds that pod until it has left the stretch, is
 *  wrecked or has turned off on to another road; if another pod is there then, it swings on to the one nearest to the tower, else
 *  it goes back to its sweep. The player's pod comes first: a light leaves a Gegner for it (being watched is what the prison
 *  moon is about). `pods` must keep their places in the list from step to step. */
export function stepSearch(td: TrackData, tw: TowerSpot, st: SearchState, t: number, dt: number, pods: readonly SearchPod[]) {
  sweepPoint(td, tw, t, SW);
  const N = td.N, closed = td.main.closed;
  const rel = (idx: number) => { let d = idx - tw.i; if (closed) { d = ((d % N) + N) % N; if (d > N / 2) d -= N; } return d; };
  const can = (p: SearchPod | undefined) => {
    if (!p || p.dead > 0 || p.path !== 0 || p.idx === undefined) return false;
    const d = rel(p.idx);
    return d >= tw.ca - tw.i && d <= tw.cb - tw.i && (p.pos.x - tw.x) ** 2 + (p.pos.z - tw.z) ** 2 <= CATCH * CATCH;
  };
  let who = st.who;
  const me = pods.findIndex(p => p.isPlayer && can(p));
  if (me >= 0) who = me;
  else if (!can(pods[who])) {
    who = -1; let bd = Infinity;
    for (let k = 0; k < pods.length; k++) { const p = pods[k]; if (!can(p)) continue; const d = (p.pos.x - tw.x) ** 2 + (p.pos.z - tw.z) ** 2; if (d < bd) { bd = d; who = k; } }
  }
  if (who >= 0) {
    const p = pods[who];
    // a new pod: from the sweep the light swings over as `lock` rises; from another pod it swings over from where it pointed
    if (who !== st.who) { if (st.lock > 1e-3) { st.fx = st.hx; st.fy = st.hy; st.fz = st.hz; st.fs = st.hs; st.v = 0; } else st.v = 1; }
    st.v = Math.min(1, st.v + dt * SWING);
    const e = st.v * st.v * (3 - 2 * st.v), py = p.groundY ?? p.pos.y - HOVER, ps = tw.i + rel(p.idx!);
    st.hx = st.fx + (p.pos.x - st.fx) * e; st.hy = st.fy + (py - st.fy) * e; st.hz = st.fz + (p.pos.z - st.fz) * e; st.hs = st.fs + (ps - st.fs) * e;
    st.lock = Math.min(1, st.lock + dt * LOCK_UP);
  } else st.lock = Math.max(0, st.lock - dt * LOCK_DOWN);
  st.who = who;
  const m = st.lock * st.lock * (3 - 2 * st.lock);
  st.x = SW.x + (st.hx - SW.x) * m; st.y = SW.y + (st.hy - SW.y) * m; st.z = SW.z + (st.hz - SW.z) * m; st.si = SW.si + (st.hs - SW.si) * m;
}

// ---------------------------------------------------------------- what is built from it ----------------------------------------
type Disp = { dispose: () => void }[];
type RGB = [number, number, number];
/** The light of the searchlights and of the floodlights at a gantry · of the floodlights at a mine (its work lamps are sodium
 *  yellow: world.ts `MINE_LAMP`) · of the chevron boards (the colour of a Nebenstrecke on the map: screens.tsx). */
const COLD: RGB = [0.74, 0.86, 1.0], WARM: RGB = [1.0, 0.62, 0.3], CHEVRON: RGB = [0.42, 0.3, 1.0];
/** The tones of what stands (linear; the dark blue-grey of the station: `THEMES.oovo.palette` – a lighter steel shone like a
 *  white tower in the sun of the moon). */
const STEEL: RGB = [0.05, 0.062, 0.09], DARK: RGB = [0.018, 0.022, 0.032], CONCRETE: RGB = [0.075, 0.078, 0.086], CABIN: RGB = [0.07, 0.085, 0.125];
/** The lamp of a tower hangs this far in front of its axis, towards the road (m). */
export const LAMP_OUT = 6.2;
/** Size of a chevron board (m). */
export const BOARD_W = 14, BOARD_H = 4.2;
/** How bright a beam is (additive light reads far stronger than its number: docs/regeln/grafik.md) · how much brighter the road
 *  is in the middle of a spot (a factor on what is there – the ground keeps its texture, and a sunlit deck does not burn out) ·
 *  what is added on top (the regolith is nearly black: a factor alone left no spot to see under the pod a light holds) · a
 *  floodlight as a share of a searchlight. */
const BEAM = 0.12, POOL = 3.2, POOL_ADD = 0.085, FLOOD = 0.7;
const NO_PODS: readonly SearchPod[] = [];

export interface Prison {
  /** `t` = time in seconds (it may stand still: the lights then hold their place), `cam` = where the camera is, `pods` = who races */
  update: (t: number, cam?: { x: number; y: number; z: number }, pods?: readonly SearchPod[]) => void;
  spots: PrisonSpots;
  /** the searchlights, in the order of `spots.towers` */
  lights: SearchState[];
  /** what was built: meshes (= draw calls) and triangles */
  stats: { meshes: number; tris: number };
  /** how brightly the floodlights at the forks burn, 0 (day: no beam, no spot, a small glare) … 1 (night). The prison moon never
   *  calls it: its night does not end. */
  setLight: (k: number) => void;
}

/** Builds the towers, floodlights and chevron boards of a track on the prison moon into `group` and returns what moves them.
 *  Ten draw calls whatever the track: three merged meshes for everything that stands, seven instanced ones for lamps and light.
 *  `withTowers` = false (every world but the prison moon): only what stands at the forks – eight draw calls. */
export function addPrison(td: TrackData, group: THREE.Group, disp: Disp, heightAt: (x: number, z: number) => number, detail: number, seed: number, taken: { x: number; z: number; r: number }[] = [], withTowers = true, /** something else stands where the boards would (`forkMarks.ts`) */ ownBoards = false, /** the tower of the course: its geometry looks along +x, `lamp` = where its light hangs (out, up) */ own?: { geometry: THREE.BufferGeometry; skin: THREE.Material; lamp: [number, number] }): Prison {
  const spots = prisonSpots(td, heightAt, detail, seed, taken, withTowers); if (ownBoards && (td.def.theme === 'aquilaris' || td.def.theme === 'oovo')) spots.floods = []; const { towers, floods, boards } = spots; // (2P: no floodlights of the prison moon at the forks of the ocean world, it has lamps of its own)
  const S = td.main.samples, N = td.N, closed = td.main.closed;
  const W = (i: number): Sample => S[closed ? ((i % N) + N) % N : Math.max(0, Math.min(N - 1, i))];
  const stats = { meshes: 0, tris: 0 };
  const count = (o: THREE.Object3D, geo: THREE.BufferGeometry, n = 1) => { stats.meshes++; stats.tris += (geo.index ? geo.index.count : geo.attributes.position.count) / 3 * n; group.add(o); };
  const ONE = new THREE.Vector3(1, 1, 1), UP = new THREE.Vector3(0, 1, 0);

  // ---- everything that stands: flat-shaded parts with one colour each, merged into a body and into what glows ----
  const solids: THREE.BufferGeometry[] = [], glows: THREE.BufferGeometry[] = [];
  const part = (list: THREE.BufferGeometry[], g: THREE.BufferGeometry, col: RGB, m: THREE.Matrix4) => {
    const n = g.index ? g.toNonIndexed() : g; if (n !== g) g.dispose();
    n.deleteAttribute('uv'); n.applyMatrix4(m); n.computeVertexNormals();
    const c = new Float32Array(n.attributes.position.count * 3); for (let i = 0; i < c.length; i += 3) { c[i] = col[0]; c[i + 1] = col[1]; c[i + 2] = col[2]; }
    n.setAttribute('color', new THREE.BufferAttribute(c, 3)); list.push(n);
  };
  /** a place in the frame `base`: moved by x, y, z, turned about the vertical by `ry`, then tilted about its own x axis by `rx` */
  const at = (base: THREE.Matrix4, x: number, y: number, z: number, ry = 0, rx = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0, 'YXZ')), ONE).premultiply(base);
  /** a box that stands on y = 0 and reaches from z = 0 to z = d; its top is only `k` times as deep (a buttress) */
  const wedge = (w: number, h: number, d: number, k: number) => { const g = new THREE.BoxGeometry(w, h, d).translate(0, h / 2, d / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > h * 0.5) p.setZ(i, p.getZ(i) * k); return g; };
  const lampAt: THREE.Vector3[] = [], lampCol: RGB[] = [];

  for (const t of towers) {
    if (own) { // (2Q: a tower of the course from the kit. Its lamp hangs where the light of the sweep starts)
      const k = t.top / own.lamp[1], m = new THREE.Mesh(own.geometry, own.skin), c = LAMP_OUT - own.lamp[0] * k; m.name = 'Wachturm'; m.position.set(t.x + Math.sin(t.yaw) * c, t.y, t.z + Math.cos(t.yaw) * c); m.rotation.y = t.yaw - Math.PI / 2; m.scale.setScalar(k); m.castShadow = m.receiveShadow = true; group.add(m); stats.meshes++; stats.tris += own.geometry.index!.count / 3;
      lampAt.push(new THREE.Vector3(t.x + Math.sin(t.yaw) * LAMP_OUT, t.y + t.top, t.z + Math.cos(t.yaw) * LAMP_OUT)); lampCol.push(COLD); continue;
    }
    const B = new THREE.Matrix4().makeRotationY(t.yaw).setPosition(t.x, t.y, t.z), H = t.top;
    /** an octagonal drum from height y up, a flat side towards the road */
    const drum = (rt: number, rb: number, h: number, y: number, col: RGB, seg = 8, list = solids, open = false) => part(list, new THREE.CylinderGeometry(rt, rb, h, seg, 1, open), col, at(B, 0, y + h / 2, 0, Math.PI / seg));
    drum(5.0, 5.4, 3.0, -1.7, CONCRETE);                       // footing, sunk into the ground
    drum(3.1, 4.3, 4.2, 1.3, CONCRETE);                        // plinth
    const y0 = 5.5, y1 = H - 4.4;
    drum(1.75, 2.55, y1 - y0, y0, STEEL);                      // shaft, with a collar every 11 m or so
    for (let k = 1, n = Math.max(1, Math.round((y1 - y0) / 11)); k < n; k++) { const f = k / n, r = 2.55 - 0.8 * f + 0.2; drum(r, r, 0.6, y0 + (y1 - y0) * f - 0.3, DARK); }
    for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + k * Math.PI / 2; part(solids, wedge(0.7, 8.5, 2.6, 0.2), DARK, at(B, Math.sin(a) * 2.0, 1.3, Math.cos(a) * 2.0, a)); } // buttresses
    drum(4.7, 1.75, 3.8, y1, STEEL);                           // the cabin widens out of the shaft
    drum(4.7, 4.7, 3.6, H - 0.6, CABIN);                       // cabin
    drum(4.76, 4.76, 0.8, H + 1.35, [0.95, 1.2, 1.55], 8, glows, true); // its band of windows, a post at every corner
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; part(solids, new THREE.BoxGeometry(0.42, 1.0, 0.42), DARK, at(B, Math.sin(a) * 4.74, H + 1.75, Math.cos(a) * 4.74, a)); }
    drum(2.4, 5.1, 1.5, H + 3.0, DARK);                        // roof
    drum(1.1, 1.3, 0.9, H + 4.5, STEEL);
    drum(0.09, 0.15, 6.5, H + 5.4, DARK, 5);                   // mast (its beacon blinks: an instanced mesh)
    part(solids, new THREE.BoxGeometry(1.7, 0.7, 1.1), STEEL, at(B, -1.9, H + 4.05, -1.2, 0.5));
    // the yoke the lamp hangs in (the lamp itself turns: an instanced mesh)
    part(solids, new THREE.BoxGeometry(0.9, 0.5, 2.8), DARK, at(B, 0, H + 1.3, LAMP_OUT - 1.0));
    part(solids, new THREE.BoxGeometry(2.9, 0.4, 0.9), DARK, at(B, 0, H + 1.3, LAMP_OUT));
    for (const sx of [-1, 1]) part(solids, new THREE.BoxGeometry(0.25, 1.5, 0.8), DARK, at(B, sx * 1.33, H + 0.5, LAMP_OUT));
    lampAt.push(new THREE.Vector3(t.x + Math.sin(t.yaw) * LAMP_OUT, t.y + H, t.z + Math.cos(t.yaw) * LAMP_OUT)); lampCol.push(COLD);
  }

  const beaconAt: THREE.Vector3[] = towers.map(t => new THREE.Vector3(t.x, t.y + (own ? t.top * 1.6 : t.top + 12.1), t.z));
  for (const f of floods) {
    const yaw = Math.atan2(f.ax - f.x, f.az - f.z), B = new THREE.Matrix4().makeRotationY(yaw).setPosition(f.x, f.y, f.z), H = f.top;
    const down = Math.atan2(f.y + H - f.ay, Math.hypot(f.ax - f.x, f.az - f.z)); // how steeply its lamps look down
    const col = td.paths[f.path]?.alt === 'mine' ? WARM : COLD, lens: RGB = [col[0] * 1.9, col[1] * 1.9, col[2] * 1.9];
    const drum = (rt: number, rb: number, h: number, y: number, c: RGB) => part(solids, new THREE.CylinderGeometry(rt, rb, h, 8), c, at(B, 0, y + h / 2, 0));
    drum(1.3, 1.6, 2.4, -1.2, CONCRETE);
    drum(0.3, 0.62, H - 1.2, 1.2, STEEL);
    drum(1.0, 1.0, 0.18, H - 2.3, DARK);                       // service platform
    part(solids, new THREE.BoxGeometry(4.5, 0.4, 0.5), DARK, at(B, 0, H, 0.15));
    for (const sx of [-1.5, 0, 1.5]) {
      const head = at(B, sx, H - 0.15, 0.7, 0, down);
      part(solids, new THREE.BoxGeometry(1.2, 0.9, 0.6), DARK, head);
      part(glows, new THREE.PlaneGeometry(1.0, 0.7), lens, new THREE.Matrix4().makeTranslation(0, 0, 0.31).premultiply(head));
    }
    lampAt.push(new THREE.Vector3(f.x + Math.sin(yaw) * 0.9, f.y + H - 0.3, f.z + Math.cos(yaw) * 0.9)); lampCol.push(col);
    beaconAt.push(new THREE.Vector3(f.x, f.y + H + 0.75, f.z));
  }

  // chevron boards: a frame on a post – or, where the ground lies far below the deck, on an arm from under the road edge
  const panelPos: number[] = [], panelUv: number[] = [];
  for (const b of ownBoards ? [] : boards) {
    const s = S[b.i], R = new THREE.Vector3(s.rx, 0, s.rz), Tn = new THREE.Vector3(s.tx, 0, s.tz);
    const B = new THREE.Matrix4().makeBasis(R, UP, new THREE.Vector3().crossVectors(R, UP)).setPosition(b.x, b.y, b.z); // x = across the road
    part(solids, new THREE.BoxGeometry(BOARD_W + 0.7, BOARD_H + 0.7, 0.4), DARK, at(B, 0, 0, 0));
    const edgeY = s.y - b.side * s.hw * s.bank, bottom = -BOARD_H / 2 - 0.35;
    if (b.foot > edgeY - 4) for (const sx of [-1, 1]) { const len = b.y + bottom - (b.foot - 1); part(solids, new THREE.BoxGeometry(0.55, len, 0.55), STEEL, at(B, sx * (BOARD_W / 2 - 1.8), bottom - len / 2, 0)); }
    else {
      const armY = edgeY - 1.0 - b.y, len = bottom - armY + 0.3, arm = b.off + 1.6;
      part(solids, new THREE.BoxGeometry(0.6, len, 0.6), STEEL, at(B, 0, bottom - len / 2 + 0.3, 0));
      part(solids, new THREE.BoxGeometry(arm, 0.6, 0.6), STEEL, at(B, -b.side * (arm / 2 - 0.3), armY, 0));
    }
    // the picture: a quad just in front of the frame, towards the pods that come; u runs towards the side the route leaves
    const c = new THREE.Vector3(b.x, b.y, b.z).addScaledVector(Tn, -0.23), dx = R.clone().multiplyScalar(b.dir * BOARD_W / 2), dy = new THREE.Vector3(0, BOARD_H / 2, 0);
    const P = (su: number, sv: number) => { const p = c.clone().addScaledVector(dx, su).addScaledVector(dy, sv); panelPos.push(p.x, p.y, p.z); panelUv.push(su * 0.5 + 0.5, sv * 0.5 + 0.5); };
    P(-1, -1); P(1, -1); P(1, 1); P(-1, -1); P(1, 1); P(-1, 1);
  }

  const bodyMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.6 }), glowMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  disp.push(bodyMat, glowMat);
  for (const [name, list, mat] of [['prison:body', solids, bodyMat], ['prison:glow', glows, glowMat]] as const) {
    if (!list.length) continue;
    const g = mergeGeometries(list, false); list.forEach(x => x.dispose()); if (!g) continue;
    g.computeBoundingSphere();
    const mesh = new THREE.Mesh(g, mat); mesh.name = name; mesh.castShadow = mat === bodyMat; mesh.receiveShadow = mat === bodyMat;
    disp.push(g); count(mesh, g);
  }
  if (panelPos.length) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(panelPos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(panelUv, 2)); g.computeVertexNormals(); g.computeBoundingSphere();
    const mat = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, fog: false });
    // five chevrons that run towards the side the route leaves (+u), brighter towards their goal
    const u = uv(), f = fract(u.x.mul(5.0).add(abs(u.y.sub(0.5)).mul(2.4)).sub(time.mul(1.5)));
    const band = smoothstep(0.0, 0.07, f).mul(oneMinus(smoothstep(0.4, 0.5, f)));
    const frame = step(0.07, u.y).mul(step(u.y, 0.93)).mul(step(0.02, u.x)).mul(step(u.x, 0.98));
    mat.colorNode = vec3(...CHEVRON).mul(band.mul(frame).mul(mix(0.7, 1.6, u.x)).add(0.03));
    const mesh = new THREE.Mesh(g, mat); mesh.name = 'prison:chevrons';
    disp.push(g, mat); count(mesh, g);
  }

  // ---- lamps and light: instanced, one draw call each ----
  const nT = towers.length, nL = nT + floods.length, states = towers.map(() => newSearch());
  const inst = (name: string, geo: THREE.BufferGeometry, mat: THREE.Material, n: number, order = 0) => {
    const im = new THREE.InstancedMesh(geo, mat, n); im.name = name; im.frustumCulled = false; im.castShadow = false; im.receiveShadow = false; im.renderOrder = order;
    im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); disp.push(geo, mat); count(im, geo, n); return im;
  };
  // colour (r, g, b) and strength of every light: the beam, its spot and the glare of its lamp read the same record
  const aLight = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, nL) * 4), 4); aLight.setUsage(THREE.DynamicDrawUsage);
  const aGlare = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, nL) * 4), 4); aGlare.setUsage(THREE.DynamicDrawUsage); // x, y, z, size
  for (let i = 0; i < nL; i++) { const c = lampCol[i]; aLight.setXYZW(i, c[0], c[1], c[2], i < nT ? 1 : FLOOD); aGlare.setXYZW(i, lampAt[i].x, lampAt[i].y, lampAt[i].z, 2.4); }

  let housing: THREE.InstancedMesh | null = null, lensM: THREE.InstancedMesh | null = null, beams: THREE.InstancedMesh | null = null, pools: THREE.InstancedMesh | null = null;
  if (nT) {
    // the lamp: a drum that looks along +z, trunnions through its pivot, a box of gear on its back
    const hp: THREE.BufferGeometry[] = [], I = new THREE.Matrix4();
    part(hp, new THREE.CylinderGeometry(0.95, 0.74, 1.9, 12).rotateX(Math.PI / 2), STEEL, I);
    part(hp, new THREE.BoxGeometry(2.5, 0.3, 0.3), DARK, I);
    part(hp, new THREE.BoxGeometry(0.9, 0.9, 0.7), DARK, new THREE.Matrix4().makeTranslation(0, 0, -1.2));
    const hg = mergeGeometries(hp, false)!; hp.forEach(x => x.dispose());
    housing = inst('prison:lamp', hg, bodyMat, nT); disp.pop(); // (bodyMat is on the list already)
    const lensMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(COLD[0] * 2.4, COLD[1] * 2.4, COLD[2] * 2.4) });
    lensM = inst('prison:lens', new THREE.CircleGeometry(0.88, 14).translate(0, 0, 0.96), lensMat, nT);
  }
  if (nL) {
    const light = varying(instancedBufferAttribute(aLight));
    // the beam: a cone along +z, 1 long and 1 wide at its far end (scaled to its spot per instance) – brightest at the lamp, thinning
    // out as it widens, soft towards its silhouette (no hard edge: lights.ts). Close to the camera it thins out to a third: the pod
    // a light holds flies inside the cone, and its wall a few metres before the lens was a grey wedge over a third of the picture
    const cone = new THREE.CylinderGeometry(0.14, 1, 1, 24, 1, true); cone.rotateX(-Math.PI / 2); cone.translate(0, 0, 0.5);
    const beamMat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
    beamMat.colorNode = light.xyz;
    beamMat.opacityNode = mix(0.3, 1.0, pow(uv().y, 2.6)).mul(pow(abs(dot(normalView, positionViewDirection)), 1.6)).mul(mix(0.3, 1.0, smoothstep(8.0, 45.0, positionView.z.negate()))).mul(light.w).mul(BEAM);
    beams = inst('prison:beams', cone, beamMat, nL, 4);
    // its spot: a disc on the road with a soft rim. Drawn twice with the same matrices: what is there gets brighter by a factor
    // (dst · (1 + light)), and a little light is added on top
    const disc = new THREE.CircleGeometry(1, 32); disc.rotateX(-Math.PI / 2);
    const r = length(varying(positionGeometry.xz)), shape = oneMinus(smoothstep(0.5, 1.0, r)).mul(mix(1.0, 0.72, r)).mul(light.w);
    const poolMat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.DstColorFactor, blendDst: THREE.OneFactor, fog: false });
    poolMat.colorNode = light.xyz.mul(shape).mul(POOL);
    pools = inst('prison:pools', disc, poolMat, nL, 3);
    const addMat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    addMat.colorNode = light.xyz; addMat.opacityNode = shape.mul(POOL_ADD);
    const add = inst('prison:pools:add', disc, addMat, nL, 3); disp.pop(); disp.pop(); disp.push(addMat); // (the disc is on the list already)
    add.instanceMatrix = pools.instanceMatrix;
    // the glare of a lamp: a soft disc that faces the camera (it swells when the lamp looks at you: `update`)
    const glareMat = new THREE.PointsNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true, fog: false });
    const gl = instancedBufferAttribute(aGlare), gq = length(uv().sub(0.5)).mul(2.0);
    glareMat.positionNode = gl.xyz; glareMat.sizeNode = gl.w;
    glareMat.colorNode = light.xyz;
    glareMat.opacityNode = pow(max(oneMinus(gq), 0.0), 2.4).mul(0.85);
    const glare = new THREE.Sprite(glareMat as never); glare.name = 'prison:glare'; glare.count = nL; glare.frustumCulled = false; glare.renderOrder = 5;
    disp.push(glareMat); stats.meshes++; stats.tris += 2 * nL; group.add(glare);
  }
  if (beaconAt.length) {
    // red beacons on every mast: a short flash, each at its own moment
    const mat = new THREE.MeshBasicNodeMaterial({ fog: false });
    const ph = hash(instanceIndex).mul(1.4), fl = fract(time.mul(0.7).add(ph));
    mat.colorNode = vec3(2.8, 0.14, 0.08).mul(oneMinus(smoothstep(0.0, 0.16, fl)).mul(0.9).add(0.1));
    const im = inst('prison:beacons', new THREE.IcosahedronGeometry(0.42, 1), mat, beaconAt.length);
    const m = new THREE.Matrix4(); beaconAt.forEach((p, i) => im.setMatrixAt(i, m.makeTranslation(p.x, p.y, p.z)));
    im.instanceMatrix.setUsage(THREE.StaticDrawUsage);
  }

  // ---- how it moves ----
  const m4 = new THREE.Matrix4(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), dir = new THREE.Vector3(), pos = new THREE.Vector3(), tmp = new THREE.Vector3();
  /** aims lamp `i` at a point on a road: turns its housing, lays its beam from the lens to the point and its spot on the road
   *  there. `Xr` = across the road, `Nr` = up from it at that point (unit vectors); `r` = radius of the spot. Returns the direction. */
  const aim = (i: number, px: number, py: number, pz: number, Xr: THREE.Vector3, Nr: THREE.Vector3, r: number) => {
    const L = lampAt[i];
    dir.set(px - L.x, py - L.y, pz - L.z); const len = dir.length(); dir.multiplyScalar(1 / len);
    X.crossVectors(UP, dir).normalize(); Y.crossVectors(dir, X);
    if (i < nT) { m4.makeBasis(X, Y, dir).setPosition(L); housing!.setMatrixAt(i, m4); lensM!.setMatrixAt(i, m4); }
    // (the beam ends a little below the road: its round end would otherwise hang over the spot)
    const from = i < nT ? 0.95 : 0.2, far = len - from + r * 0.7;
    m4.makeBasis(tmp.copy(X).multiplyScalar(r), Y.multiplyScalar(r), Z.copy(dir).multiplyScalar(far)).setPosition(pos.copy(L).addScaledVector(dir, from)); beams!.setMatrixAt(i, m4);
    Z.crossVectors(Xr, Nr);
    m4.makeBasis(tmp.copy(Xr).multiplyScalar(r), Y.copy(Nr), Z.multiplyScalar(r)).setPosition(px + Nr.x * 0.16, py + Nr.y * 0.16, pz + Nr.z * 0.16); pools!.setMatrixAt(i, m4);
  };
  /** across and up at the (fractional) sample `si` of a path: the plane its road lies in there */
  const Xr = new THREE.Vector3(), Nr = new THREE.Vector3(), Tr = new THREE.Vector3();
  const roadPlane = (a: Sample, b: Sample, f: number) => {
    Tr.set(b.x - a.x, b.y - a.y, b.z - a.z).normalize();
    Xr.set(a.rx + (b.rx - a.rx) * f, -(a.bank + (b.bank - a.bank) * f), a.rz + (b.rz - a.rz) * f).normalize();
    Nr.crossVectors(Tr, Xr); if (Nr.y < 0) Nr.negate(); Nr.normalize();
    Xr.crossVectors(Nr, Tr).normalize(); if (Xr.x * a.rx + Xr.z * a.rz < 0) Xr.negate();
  };
  // the floodlights stand still: aimed once
  floods.forEach((f, k) => {
    const P = td.paths[f.path].samples; let bi = 0, bd = Infinity;
    for (let j = 0; j < Math.min(60, P.length - 1); j++) { const d = (P[j].x - f.ax) ** 2 + (P[j].z - f.az) ** 2; if (d < bd) { bd = d; bi = j; } }
    roadPlane(P[bi], P[bi + 1], 0); aim(nT + k, f.ax, f.ay, f.az, Xr, Nr, f.r);
  });
  let last = -1;
  const update = (t: number, cam?: { x: number; y: number; z: number }, pods?: readonly SearchPod[]) => {
    const dt = last < 0 ? 0 : Math.min(0.1, Math.max(0, t - last)); last = t;
    for (let i = 0; i < nT; i++) {
      const st = states[i]; stepSearch(td, towers[i], st, t, dt, pods ?? NO_PODS);
      const i0 = Math.floor(st.si); roadPlane(W(i0), W(i0 + 1), st.si - i0);
      aim(i, st.x, st.y, st.z, Xr, Nr, SPOT_R);
      aLight.setW(i, 1 + 0.3 * st.lock); // a light that holds a pod burns a little brighter
    }
    // the glare: small from the side, large when the lamp looks into the camera
    if (cam) for (let i = 0; i < nL; i++) {
      const L = lampAt[i]; let face = 0;
      if (i < nT) { const st = states[i]; dir.set(st.x - L.x, st.y - L.y, st.z - L.z).normalize(); tmp.set(cam.x - L.x, cam.y - L.y, cam.z - L.z).normalize(); face = Math.max(0, dir.dot(tmp)); }
      aGlare.setW(i, i < nT ? 2.6 + 9 * face ** 6 : 2.2);
    }
    if (nT) { housing!.instanceMatrix.needsUpdate = true; lensM!.instanceMatrix.needsUpdate = true; beams!.instanceMatrix.needsUpdate = true; pools!.instanceMatrix.needsUpdate = true; aLight.needsUpdate = true; aGlare.needsUpdate = true; }
  };
  update(0);
  let lightK = 1;
  const setLight = (k: number) => {
    k = Math.max(0, Math.min(1, k)); if (Math.abs(k - lightK) < 0.004) return; lightK = k;
    for (let i = nT; i < nL; i++) { aLight.setW(i, FLOOD * k); aGlare.setW(i, 2.2 * (0.45 + 0.55 * k)); }
    aLight.needsUpdate = true; aGlare.needsUpdate = true;
  };
  return { update, spots, lights: states, stats, setLight };
}
