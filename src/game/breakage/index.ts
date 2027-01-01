// ===== Things that break on the road (plan step 2H) =====
// Keeps every crate, drum, block of ice and small boulder of a track, breaks them when the physics says so, and leaves their pieces lying for
// the rest of the race. What a hit costs is decided in physics.ts and has not changed: this is what one sees of it.
//   shapes.ts  what the things are and into which pieces they fall      motion.ts  where the pieces go (the same on every machine)
//   skin.ts    how they are drawn: one draw call per kind of thing
// Online every machine reports what ITS pods did (`TrackEvent`, net/protocol.ts); all of them then work out the same heap.
import { onBaroonda } from '../courses/baroonda';
import * as THREE from 'three/webgpu';
import type { ThemeDef } from '../data';
import type { Particles } from '../particles';
import type { PodState } from '../physics';
import { podCollision } from '../podDesigns';
import type { TexSet } from '../textures';
import type { Obstacle, TrackData } from '../trackBuilder';
import type { TrackEvent } from '../../net/protocol';
import { breakShape, CARGO, UNIT, type BreakKind, type Shape } from './shapes';
import { dice, GONE, Pile, Road, ROW, type Stand } from './motion';
import { KIT_ID, type KitBreak } from './kitBreak';
import { breakSkin, WIDE } from './skin';

export type { TrackEvent } from '../../net/protocol';

/** pieces that may move at once; above it the oldest heap is worked out to its end at one go */
export const ACTIVE = 400;
/** how far away a thing is drawn, m */
const VIEW = 520;
/** ids of the light things that stand beside an obstacle start here, below it an id is the index in `td.obstacles` */
export const LOOSE = 1000;
/** ids of rail sections: path, section (4 m) and side in one number. Only broken ones have a place in the texture, the oldest gives way. */
export const RAIL = 10000, RAIL_HIT = 9; const RAIL_ROWS = 36;
export const railId = (path: number, i: number, side: number) => RAIL + (path * 8192 + (i >> 1)) * 2 + (side > 0 ? 1 : 0);
/** The section of guard rail a number stands for, or null where the road has none (the rule of trackDetail.ts). */
export function railOf(td: TrackData, id: number): { path: number; i: number; side: number; stand: Stand } | null {
  if (onBaroonda(td)) return null; // (2OA: walls of stone there, no rails)
  const n = id - RAIL, side = n & 1 ? 1 : -1, path = (n >> 1) >> 13, i = ((n >> 1) & 8191) * 2, P = td.paths[path]?.samples, a = P?.[i], b = P?.[i + 2]; if (!a || !b) return null;
  for (const s of [a, b]) if ((side > 0 ? s.hR : s.hL) > 0 || (side > 0 ? s.openR : s.openL) || s.gap || s.zeroG || s.lake) return null;
  const at = (s: typeof a) => { const l = side * ((side > 0 ? s.wallR : s.wallL) + 0.06); return [s.x + s.rx * l, s.y + s.ramp - side * s.hw * s.bank + 0.02, s.z + s.rz * l]; }, p = at(a), q = at(b), z = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]).normalize(), x = new THREE.Vector3(a.rx * side, 0, a.rz * side), y = z.clone().cross(x).normalize(); if (y.y < 0) { z.negate(); y.negate(); } x.crossVectors(y, z).normalize();
  const t = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
  return { path, i, side, stand: { x: fine((p[0] + q[0]) / 2, 4096), y: fine((p[1] + q[1]) / 2, 4096), z: fine((p[2] + q[2]) / 2, 4096), q: [fine(t.x, 65536), fine(t.y, 65536), fine(t.z, 65536), fine(t.w, 65536)], scale: 1 } };
}

/** the wind of a passing pod: at least this fast (m/s), this often (s), this far from its middle (m) without and with boost */
const WIND_FROM = 32, WIND_EVERY = 0.2, WIND_REACH = [3.6, 7.5] as const;
const BURNS = 12, STEAMS = 8;

export interface Thing { id: number; kind: BreakKind; stand: Stand; path: number; idx: number; /** size on the ground, m */ r: number; obstacle: Obstacle | null; pile: Pile; row: number; seen: boolean }
/** (2OH) a marker at the edge of open land, and the number of the first one */
export interface Marker { x: number; y: number; z: number; yaw: number; i: number; k: number }
const MARKER = 6000;
const fine = (v: number, k: number) => Math.round(v * k) / k;
const _p = new THREE.Vector3(), _v = new THREE.Vector3(), _c = new THREE.Color(), STILL = new THREE.Vector3();

/** Plans what stands where: the obstacles of the track in the dress of its world, and light things beside them. Pure (no pictures). */
export function plan(td: TrackData, theme: string): { id: number; kind: BreakKind; stand: Stand; path: number; idx: number; r: number; obstacle: Obstacle | null; seed: number }[] {
  const out: ReturnType<typeof plan> = [], cargo = CARGO[theme] ?? CARGO.desert, roads = td.paths.map(p => new Road(p.samples, p === td.main && td.main.closed)); let light = LOOSE, crates = 0;
  td.obstacles.forEach((o, id) => {
    if (o.kind > 2) return;
    const S = td.paths[o.path].samples, s = S[o.idx], a = S[Math.max(0, o.idx - 2)], b = S[Math.min(S.length - 1, o.idx + 2)], rnd = dice(id * 7919 + o.idx), run = Math.max(1, Math.sqrt((b.x - a.x) ** 2 + (b.z - a.z) ** 2));
    const fwd = new THREE.Vector3(s.tx, ((b.y - o.lat * b.bank) - (a.y - o.lat * a.bank)) / run, s.tz).normalize(), side = new THREE.Vector3(-s.rx, s.bank, -s.rz).normalize(), up = fwd.clone().cross(side).normalize(); side.crossVectors(up, fwd).normalize();
    const frame = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, up, fwd)), yaw = (deg: number) => { const q = frame.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), deg * Math.PI / 180)); return [q.x, q.y, q.z, q.w].map(v => fine(v, 65536)) as Stand['q']; };
    out.push({ id, kind: o.kind === 0 ? 'fels' : o.kind === 1 ? 'kranz' : cargo[crates++ % cargo.length], stand: { x: fine(o.x, 4096), y: fine(o.y - 0.12, 4096), z: fine(o.z, 4096), q: yaw((rnd() - 0.5) * 16), scale: fine(o.r / UNIT, 4096) }, path: o.path, idx: o.idx, r: o.r, obstacle: o, seed: id * 31 + 7 });
    if (!o.breakable) return;
    for (let k = 0, n = 1 + Math.floor(rnd() * 3); k < n; k++) {
      const ang = rnd() * 6.283, d = o.r + 0.9 + rnd() * 1.3, x = o.x + Math.cos(ang) * d, z = o.z + Math.sin(ang) * d, g = roads[o.path]; g.at(x, z, o.idx); if (g.none || Math.abs(g.lat) > g.hw - 1.4) continue;
      out.push({ id: light++, kind: rnd() < 0.55 ? 'kanister' : 'poller', stand: { x: fine(x, 4096), y: g.y, z: fine(z, 4096), q: yaw(rnd() * 360), scale: 1 }, path: o.path, idx: g.i, r: 0.5, obstacle: null, seed: light * 53 });
    }
  });
  return out;
}

export class Breakage {
  readonly group = new THREE.Group(); readonly things: Thing[] = []; /** draw calls and triangles of one picture with everything in sight */ triangles = 0;
  private readonly byId = new Map<number, Thing>(); private readonly shapes = new Map<BreakKind, { shape: Shape; mesh: THREE.Mesh; rows: THREE.InstancedBufferAttribute; things: Thing[] }>();
  private readonly state: THREE.DataTexture; private readonly cells: Float32Array; private readonly wind = new Map<PodState, number>(); private readonly fresh: Thing[] = [];
  private seenAt = new THREE.Vector3(1e9, 0, 0); private always = false; private now = 0;

  /** takes the drawn rail away between two samples (trackDetail.ts) */ dropRail: ((x: number, y: number, z: number, tx: number, tz: number) => void) | null = null;
  private readonly rails: Thing[] = []; private readonly roads: Road[]; private readonly first: number;

  /** (2OH) buildings and lanterns that fall into their own boards, where land beside the road can be flown */ more: KitBreak | null = null;

  constructor(private readonly td: TrackData, theme: ThemeDef, rock: TexSet, quality: number, markers: readonly Marker[] = [], land?: Road) {
    this.group.name = 'Zerbrechliches'; this.pieces = td.setPieces;
    const list = [...plan(td, theme.id), ...markers.map((m, n) => ({ id: MARKER + n, kind: 'fahne' as BreakKind, stand: { x: fine(m.x, 4096), y: fine(m.y, 4096), z: fine(m.z, 4096), q: [0, fine(Math.sin(m.yaw / 2), 65536), 0, fine(Math.cos(m.yaw / 2), 65536)] as Stand['q'], scale: m.k }, path: 0, idx: m.i, r: 0.4, obstacle: null, seed: n * 97 + 11 }))], roads = td.paths.map(p => new Road(p.samples, p === td.main && td.main.closed)), shapes = new Map<BreakKind, Shape>([['gelaender', breakShape('gelaender', theme.id, quality)]]); this.roads = roads; this.first = list.length;
    this.cells = new Float32Array(WIDE * (list.length + RAIL_ROWS) * 4);
    this.state = new THREE.DataTexture(this.cells, WIDE, list.length + RAIL_ROWS, THREE.RGBAFormat, THREE.FloatType); this.state.name = 'Lage der Bruchstücke'; this.state.minFilter = this.state.magFilter = THREE.NearestFilter; this.state.generateMipmaps = false;
    const skin = breakSkin(theme.id, rock, this.state);
    list.forEach((e, row) => {
      let shape = shapes.get(e.kind); if (!shape) shapes.set(e.kind, (shape = breakShape(e.kind, theme.id, quality)));
      const t: Thing = { id: e.id, kind: e.kind, stand: e.stand, path: e.path, idx: e.idx, r: e.r, obstacle: e.obstacle, row, seen: false, pile: new Pile(shape.bodies, e.stand, e.seed, e.kind === 'fahne' && land ? land : roads[e.path], e.idx) };
      this.things.push(t); this.byId.set(t.id, t); this.write(t); const c = (row * WIDE + WIDE - 1) * 4; this.cells[c] = -1; this.cells[c + 1] = (e.id * 0.61803) % 1;
    });
    for (const [kind, shape] of shapes) {
      const things = kind === 'gelaender' ? this.rails : this.things.filter(t => t.kind === kind), rows = new THREE.InstancedBufferAttribute(new Float32Array(kind === 'gelaender' ? RAIL_ROWS : things.length), 1); rows.setUsage(THREE.DynamicDrawUsage); shape.geometry.setAttribute('aObj', rows); shape.geometry.instanceCount = 0;
      const mesh = new THREE.Mesh(shape.geometry, skin); mesh.name = `Bruch ${kind}`; mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; mesh.visible = false; this.group.add(mesh); this.shapes.set(kind, { shape, mesh, rows, things }); this.triangles += shape.triangles;
    }
    this.state.needsUpdate = true; this.skin = skin;
  }
  private readonly skin: THREE.Material; private readonly pieces: TrackData['setPieces'];

  private write(t: Thing) {
    const s = t.pile.s, c = this.cells, n = t.pile.bodies.length, base = t.row * WIDE * 4;
    for (let k = 0; k < n; k++) { const o = k * ROW, i = base + k * 8; c[i] = s[o]; c[i + 1] = s[o + 1]; c[i + 2] = s[o + 2]; c[i + 3] = s[o + 15] === GONE ? 0 : t.stand.scale; c[i + 4] = s[o + 6]; c[i + 5] = s[o + 7]; c[i + 6] = s[o + 8]; c[i + 7] = s[o + 9]; }
  }

  // ------------------------------------------------------------------------------------------------ what happens
  /** A pod of this machine went through `o` (event `break` of the physics). The answer goes to the other machines. */
  broke(o: Obstacle, vel: { x: number; y: number; z: number }, nx: number, nz: number, ms: number, self: number): TrackEvent | null {
    const t = this.things.find(e => e.obstacle === o); if (!t) return this.more?.broke(o, vel, nx, nz, ms, self) ?? null;
    const e: TrackEvent = { k: 'brk', o: t.id, t: Math.round(ms), v: [fine(vel.x, 100), fine(vel.y, 100), fine(vel.z, 100)], n: [fine(nx, 1000), fine(nz, 1000)] };
    this.take(e, self); return e;
  }
  /** A pod of this machine was pressed against the edge of the road: a hard hit tears the rail out. */
  rail(p: PodState, strength: number, ms: number, self: number): TrackEvent | null {
    if (p.remote || strength < RAIL_HIT || !p.grounded) return null; const id = railId(p.path, p.idx & ~1, p.lat); if (this.byId.has(id) || !railOf(this.td, id)) return null;
    const s = this.td.paths[p.path].samples[p.idx], k = p.lat > 0 ? 1 : -1, e: TrackEvent = { k: 'brk', o: id, t: Math.round(ms), v: [fine(p.vel.x - s.rx * k * strength * 0.5, 100), 2, fine(p.vel.z - s.rz * k * strength * 0.5, 100)], n: [fine(-s.rx * k, 1000), fine(-s.rz * k, 1000)] };
    this.take(e, self); return e;
  }
  /** the pieces of a rail section, made when it breaks */
  private section(id: number): Thing | null {
    const r = id >= RAIL ? railOf(this.td, id) : null; if (!r) return null; const { shape } = this.shapes.get('gelaender')!;
    let row = this.first + this.rails.length; if (this.rails.length >= RAIL_ROWS) { const old = this.rails.shift()!; row = old.row; this.things.splice(this.things.indexOf(old), 1); }
    const t: Thing = { id, kind: 'gelaender', stand: r.stand, path: r.path, idx: r.i, r: 2, obstacle: null, row, seen: false, pile: new Pile(shape.bodies, r.stand, id * 13 + 1, this.roads[r.path], r.i) }; this.rails.push(t); this.things.push(t); this.byId.set(id, t);
    const s = this.td.paths[r.path].samples[r.i]; this.dropRail?.(r.stand.x, r.stand.y, r.stand.z, s.tx, s.tz); this.cells[(row * WIDE + WIDE - 1) * 4 + 1] = (id * 0.61803) % 1; this.seenAt.set(1e9, 0, 0); return t;
  }
  /** A blast: loose pieces fly, light things fall over. */
  blast(x: number, y: number, z: number, p: number, r: number, ms: number, self: number): TrackEvent[] { return this.gust([x, y, z], [0, 0], p, r, ms, self); }

  /** An event of this machine or of another one. Late, early or twice makes no difference to where everything ends up. */
  take(e: TrackEvent, by: number): Thing | null {
    if (e.k === 'brk' && e.o >= KIT_ID) { this.more?.take(e, by); return null; }
    if (e.k === 'brk') {
      const t = this.byId.get(e.o) ?? this.section(e.o); if (!t) return null;
      if (t.obstacle && !t.obstacle.broken) { const o = t.obstacle; o.broken = true; o.x = 1e9; o.z = 1e9; o.lat = 1e6; } // (as physics.ts does it: gone for the lanes of the Gegner and for every hit)
      if (t.pile.hit({ t: e.t, by, v: e.v, n: e.n })) { for (const w of this.waves) t.pile.push(w); this.fresh.push(t); } return t;
    }
    if (e.k === 'wav') { const w = { t: e.t, by, at: e.a, d: e.d, p: e.p, r: e.r }; this.waves.push(w); if (this.waves.length > 600) this.waves.shift(); for (const t of this.things) if (t.pile.blow && this.close(t, e.a[0], e.a[2], 140)) t.pile.push(w); }
    if (e.k === 'set') { const sp = this.pieces[e.i]; if (sp && sp.cue === undefined) sp.cue = e.t / 1000; }
    return null;
  }
  private readonly waves: { t: number; by: number; at: [number, number, number]; d: [number, number]; p: number; r: number }[] = [];
  /** Set pieces that came down since the last call: the host of an online race starts them, the others follow. */
  cues(td: TrackData): TrackEvent[] { const out: TrackEvent[] = []; td.setPieces.forEach((sp, i) => { if (sp.state >= 1 && !this.told.has(i)) { this.told.add(i); out.push({ k: 'set', i, t: Math.round(this.now) }); } }); return out; }
  private readonly told = new Set<number>();
  private close(t: Thing, x: number, z: number, r: number) { const dx = t.stand.x - x, dz = t.stand.z - z; return dx * dx + dz * dz < r * r; }

  private gust(at: [number, number, number], d: [number, number], p: number, r: number, ms: number, self: number): TrackEvent[] {
    const out: TrackEvent[] = []; let felt = false;
    for (const t of this.things) {
      if (!this.close(t, at[0], at[2], 130)) continue;
      if (!t.pile.blow) { // still standing: only the light things mind the wind
        if (t.obstacle || t.kind === 'gelaender' || !this.close(t, at[0], at[2], r * 0.8) || Math.abs(t.stand.y - at[1]) > 5) continue;
        const x = t.stand.x - at[0], z = t.stand.z - at[2], l = Math.sqrt(x * x + z * z) + 0.3, k = p * 2.1 * (1 - (l - 0.3) / r); if (k < 3) continue;
        out.push({ k: 'brk', o: t.id, t: Math.round(ms), v: [fine(d[0] * k * 1.6 + x / l * k, 100), 0, fine(d[1] * k * 1.6 + z / l * k, 100)], n: [fine(-x / l, 1000), fine(-z / l, 1000)] }); continue;
      }
      if (felt || t.pile.waves.length > 40) continue; const s = t.pile.s;
      for (let k = 0; k < t.pile.bodies.length; k++) { const o = k * ROW, x = s[o] - at[0], y = s[o + 1] - at[1], z = s[o + 2] - at[2]; if (s[o + 15] !== GONE && x * x + y * y + z * z < r * r * 0.8) { felt = true; break; } }
    }
    if (felt) out.push({ k: 'wav', t: Math.round(ms), a: [fine(at[0], 100), fine(at[1], 100), fine(at[2], 100)], d: [fine(d[0], 1000), fine(d[1], 1000)], p: fine(p, 100), r: fine(r, 100) });
    for (const e of out) this.take(e, self); return out;
  }

  /** Once per picture: the wind of the pods this machine flies, what they touch, and the way of all pieces up to race time `ms`. */
  step(ms: number, dt: number, pods: readonly PodState[], self: number): TrackEvent[] {
    const out: TrackEvent[] = []; this.now = ms; this.more?.step(ms);
    for (const p of pods) {
      if (p.remote || p.dead > 0) continue; const speed = Math.sqrt(p.vel.x * p.vel.x + p.vel.z * p.vel.z); if (speed < 4) continue;
      for (const t of this.things) if (!t.obstacle && !t.pile.blow && this.close(t, p.pos.x, p.pos.z, 6) && Math.abs(p.pos.y - t.stand.y) < 3.4 && this.touches(p, t)) { const x = t.stand.x - p.pos.x, z = t.stand.z - p.pos.z, l = Math.sqrt(x * x + z * z) || 1, e: TrackEvent = { k: 'brk', o: t.id, t: Math.round(ms), v: [fine(p.vel.x, 100), 0, fine(p.vel.z, 100)], n: [fine(-x / l, 1000), fine(-z / l, 1000)] }; this.take(e, self); out.push(e); }
      const w = (this.wind.get(p) ?? 0) - dt; if (w > 0 || speed < WIND_FROM) { this.wind.set(p, Math.max(0, w)); continue; }
      const got = this.gust([p.pos.x, p.pos.y - 0.6, p.pos.z], [p.vel.x / speed, p.vel.z / speed], Math.min(13, 1.5 + speed * 0.045) * (p.boosting ? 1.5 : 1), WIND_REACH[p.boosting ? 1 : 0], ms, self); if (got.length) { this.wind.set(p, WIND_EVERY); out.push(...got); }
    }
    let moving = 0, dirty = false; for (const t of this.things) moving += t.pile.awake;
    if (moving > ACTIVE) for (const t of this.things.filter(e => e.pile.awake).sort((a, b) => a.pile.blow!.t - b.pile.blow!.t || a.id - b.id)) { if (moving <= ACTIVE) break; moving -= t.pile.awake; t.pile.settle(); this.write(t); dirty = true; }
    for (const t of this.things) {
      const b = t.pile.blow; if (!b) continue; const age = (ms - b.t) / 1000; if (t.pile.advance(ms)) { this.write(t); dirty = true; }
      if (age < 14 || !t.seen) { t.seen = age >= 14; this.cells[(t.row * WIDE + WIDE - 1) * 4] = Math.max(0, age); dirty = true; }
    }
    if (dirty) this.state.needsUpdate = true; return out;
  }
  private touches(p: PodState, t: Thing) {
    const c = Math.cos(p.yaw), s = Math.sin(p.yaw); for (const q of podCollision(p.def).circles) { const x = p.pos.x + q.x * c + q.z * s - t.stand.x, z = p.pos.z - q.x * s + q.z * c - t.stand.z, r = q.r + t.r; if (x * x + z * z < r * r) return true; } return false;
  }

  // ------------------------------------------------------------------------------------------------ what one sees
  /** Dust, sparks, fire and steam. `near` = m up to which a burst is worth its particles. */
  look(particles: Particles, eye: THREE.Vector3) {
    this.more?.look(particles, eye);
    for (const t of this.fresh.splice(0)) {
      const { shape } = this.shapes.get(t.kind)!; _p.set(t.stand.x, t.stand.y + (t.obstacle ? t.r * 0.7 : 0.4), t.stand.z); if (_p.distanceToSquared(eye) > 420 * 420) continue; const v = t.pile.blow!.v; _v.set(v[0], v[1], v[2]).multiplyScalar(0.35); _c.set(shape.dust);
      particles.dust(_p, _v, _c, t.obstacle ? 16 : 3); if ((t.obstacle || t.kind === 'gelaender') && shape.burst !== 'frost' && t.kind !== 'stamm' && t.kind !== 'fels') particles.sparks(_p, UP, _v, 12);
      if (shape.burst === 'light') for (let k = 0; k < 3; k++) particles.shimmer(_p, UP, _c.set('#c9c4ff')); if (shape.burst === 'fire') particles.ramPuff(_p, _v, 1);
    }
    for (const t of this.things) {
      const b = t.pile.blow; if (!b) continue; const { shape } = this.shapes.get(t.kind)!, age = (this.now - b.t) / 1000; if (shape.burst !== 'fire' && shape.burst !== 'steam') continue; const last = shape.burst === 'fire' ? BURNS : STEAMS; if (age < 0.15 || age > last) continue;
      const o = shape.source * ROW, s = t.pile.s; _p.set(s[o], s[o + 1] + 0.3 * t.stand.scale, s[o + 2]); if (_p.distanceToSquared(eye) > 300 * 300) continue; const k = Math.min(1, (last - age) / 4); _v.set(s[o + 3], s[o + 4], s[o + 5]);
      if (shape.burst === 'steam') particles.vent(_p, 'steam'); else { particles.fire(_p, _v, 1.6 * k); particles.fire(_p, STILL, 1.2 * k); particles.smoke(_p, STILL, 0.85, 1.3 * k); }
    }
  }

  /** The next race on the same course (again.ts): everything stands again. The obstacles themselves are put back by `keepCourse`. */
  restart() {
    this.more?.restart();
    for (const t of this.rails.splice(0)) { this.things.splice(this.things.indexOf(t), 1); this.byId.delete(t.id); this.cells.fill(0, t.row * WIDE * 4, (t.row + 1) * WIDE * 4); }
    for (const t of this.things) { if (!t.pile.blow) continue; t.pile.again(); t.seen = false; this.write(t); this.cells[(t.row * WIDE + WIDE - 1) * 4] = -1; }
    this.waves.length = 0; this.fresh.length = 0; this.told.clear(); this.wind.clear(); this.now = 0; this.seenAt.set(1e9, 0, 0); this.state.needsUpdate = true;
  }
  /** Which things are near enough to be drawn; called for every camera of a picture (splitscreen) with `first` for the first. */
  show(eye: THREE.Vector3) {
    if (this.seenAt.distanceToSquared(eye) < 100 && !this.always) return; this.seenAt.copy(eye);
    for (const { shape, mesh, rows, things } of this.shapes.values()) {
      const a = rows.array as Float32Array, reach = things[0]?.obstacle || things[0]?.kind === 'fahne' ? VIEW : 220; let n = 0; for (const t of things) if (this.always || this.close(t, eye.x, eye.z, reach)) a[n++] = t.row;
      if (this.always) n = 1; /* (row 0 for a rail nobody has broken yet: any place will do for the warm-up) */ rows.needsUpdate = true; shape.geometry.instanceCount = n; mesh.visible = n > 0;
    }
  }
  /** one of every kind for the warm-up, so that its shader is ready before the first one comes into sight */
  warm(on: boolean) { this.always = on; this.show(this.seenAt.clone().addScalar(on ? 50 : 0)); if (!on) this.seenAt.set(1e9, 0, 0); }
  dispose() { for (const { shape } of this.shapes.values()) shape.geometry.dispose(); this.state.dispose(); this.skin.dispose(); }
}
const UP = new THREE.Vector3(0, 1, 0);
