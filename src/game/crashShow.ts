// What one sees when a pod blows up (plan step 3H): the binder tears, the bad engine pulls away, the cockpit goes over its nose, two fires,
// sparks and scrapes while the pieces slide off the road, then a burning wreck that stays until the race is over. Looks only: the race takes
// nothing from here, so it re-enters at the same time as ever and an online race needs no message for it.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { binderTint } from './data';
import { flatBed, HOLD, lanePull, launch, Tumbler, WRECK_SPEED, type Bed } from './crash';
import { Blasts } from './crashBlast';
import { bedHeight } from './roadBed';
import { surfaceOf } from './surfaces';
import { frameAt, nearestOnPath, type Path } from './trackBuilder';
import type { Particles } from './particles';
import type { PodState } from './physics';
import type { WreckPiece } from './podModel';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
/** wrecks that lie around at once; the oldest one that is not the newest of a player makes room */
export const MAX_WRECKS = 6;
/** seconds the wreck burns */
const BURN = 15;
/** seconds the damage camera has the picture, and the time it takes to hand it back */
export const FILM = 1.6, HAND_BACK = 0.4;
const SOFT = /sand|dun|beach|ash|powder|snow|regolith|mud|soil|grass|moss|jungle|dirt/i;
const { exp, hypot, max, min } = Math;
/** asked for anew each time: a function taken out of `Math` once would ignore the fixed dice of the checks */ const random = () => Math.random();
const FLAME0 = new THREE.Color(2.1, 0.92, 0.26), FLAME1 = new THREE.Color(0.85, 0.13, 0.015), SMOKE0 = new THREE.Color(0.02, 0.018, 0.017), SMOKE1 = new THREE.Color(0.085, 0.08, 0.077);
const UP = new THREE.Vector3(0, 1, 0), a = new THREE.Vector3(), b = new THREE.Vector3(), n = new THREE.Vector3();

interface Piece { body: Tumbler; look: WreckPiece; bed: Bed; idx: number; mark: THREE.Vector3 | null }
interface Wreck { pod: PodState; path: Path; pieces: Piece[]; t: number; /** seconds on the clock of the race, which knows no slow motion */ real: number; torn: boolean; second: boolean; failed: -1 | 1; vel: THREE.Vector3; yaw: number; tint: THREE.Color; still: boolean; /** pieces that are still to be built, one per picture */ todo: (-1 | 0 | 1)[]; make: (side: -1 | 0 | 1) => WreckPiece[] }

const QUADS = 420;
/** Scratches and furrows the pieces leave: one ring of flat strips, dark and ragged. */
class Scrapes {
  readonly mesh: THREE.Mesh; private at = 0; private used = 0; private readonly pos: THREE.BufferAttribute;
  constructor() {
    const g = new THREE.BufferGeometry(), uv = new Float32Array(QUADS * 8), ix = new Uint32Array(QUADS * 6); this.pos = new THREE.BufferAttribute(new Float32Array(QUADS * 12), 3);
    for (let i = 0; i < QUADS; i++) { uv.set([0, 0, 1, 0, 1, 1, 0, 1], i * 8); ix.set([0, 1, 2, 0, 2, 3].map(k => k + i * 4), i * 6); }
    g.setAttribute('position', this.pos); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.setDrawRange(0, 0);
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), x = TSL.uv().x, w = TSL.positionWorld;
    // several scratches side by side, broken along the way
    const lines = TSL.sin(x.mul(23).add(TSL.sin(w.x.mul(1.7).add(w.z.mul(1.3))).mul(1.6))).mul(0.5).add(0.5), broken = TSL.sin(w.x.mul(4.1).sub(w.z.mul(3.3))).mul(TSL.sin(w.z.mul(5.3).add(w.x.mul(2.2)))).mul(0.5).add(0.62);
    m.colorNode = TSL.vec3(0.012, 0.011, 0.01); m.opacityNode = TSL.smoothstep(0, 0.16, x).mul(TSL.smoothstep(1, 0.84, x)).mul(lines.mul(0.55).add(0.35)).mul(TSL.clamp(broken, 0.15, 1)).mul(0.8);
    this.mesh = new THREE.Mesh(g, m); this.mesh.name = 'Schleifspuren'; this.mesh.frustumCulled = false; this.mesh.renderOrder = -1; this.mesh.visible = false;
  }
  add(from: THREE.Vector3, to: THREE.Vector3, up: THREE.Vector3, wide: number) {
    const s = new THREE.Vector3().subVectors(to, from).cross(up).setLength(wide / 2), k = this.at * 4, p = this.pos; this.at = (this.at + 1) % QUADS; this.used = min(QUADS, this.used + 1);
    p.setXYZ(k, from.x - s.x, from.y - s.y + 0.03, from.z - s.z); p.setXYZ(k + 1, from.x + s.x, from.y + s.y + 0.03, from.z + s.z); p.setXYZ(k + 2, to.x + s.x, to.y + s.y + 0.03, to.z + s.z); p.setXYZ(k + 3, to.x - s.x, to.y - s.y + 0.03, to.z - s.z);
    p.needsUpdate = true; this.mesh.geometry.setDrawRange(0, this.used * 6); this.mesh.visible = true;
  }
  warm(on: boolean) { if (!this.used) { this.mesh.visible = on; this.mesh.geometry.setDrawRange(0, on ? 6 : 0); } }
  dispose() { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}

export class CrashShow {
  readonly group = new THREE.Group(); private readonly wrecks: Wreck[] = []; private readonly blasts: Blasts; private readonly scrapes = new Scrapes(); private readonly speed = new Map<PodState, THREE.Vector3>();
  private readonly jobs: (() => void)[] = [];
  private readonly film = new Map<PodState, { from: THREE.Vector3; look: THREE.Vector3; pos: THREE.Vector3 }>();
  /** a player's own crash plays slower at first. Only alone at the machine: in splitscreen and online nobody waits for a picture */ slow = false;
  constructor(detail: number) { this.group.name = 'Wracks'; this.blasts = new Blasts([0, 14, 22, 30][max(0, min(3, detail))]); this.group.add(this.blasts.group, this.scrapes.mesh); }

  /** Remembers how fast a pod flies: the physics stops it in the very step in which it blows up. */
  track(p: PodState) { let v = this.speed.get(p); if (!v) this.speed.set(p, v = new THREE.Vector3()); if (p.vel.lengthSq() > 1 || v.lengthSq() < 4) v.copy(p.vel); }

  /** how fast it flew before the blow */ speedOf(p: PodState) { return this.speed.get(p) ?? p.vel; }
  /** Work that may wait for one of the next pictures (one piece each): all at once it stops the game for a tenth of a second. */
  later(job: () => void) { this.jobs.push(job); }
  /** The pod still stands in the picture while its wreck is built, three pictures long. It looks like the shock of the blow. */
  holds(p: PodState) { return p.dead > 0 && !!this.latest(p)?.todo.length; }

  /** The pod blows up. `make` builds what is left of one bank or of the cockpit. */
  explode(p: PodState, make: (side: -1 | 0 | 1) => WreckPiece[], path: Path) {
    while (this.wrecks.length >= MAX_WRECKS) { const i = this.wrecks.findIndex(w => !(w.pod.isPlayer && w === this.latest(w.pod))); this.remove(max(0, i)); }
    const vel = (this.speed.get(p) ?? p.vel).clone(), failed: -1 | 1 = p.hpL === p.hpR ? (random() < 0.5 ? -1 : 1) : p.hpL < p.hpR ? -1 : 1, w: Wreck = { pod: p, path, pieces: [], t: 0, real: 0, torn: false, second: false, failed, vel, yaw: p.yaw, tint: new THREE.Color(binderTint(p.def, p.def.colors[2])), still: false, todo: [failed, 0, failed < 0 ? 1 : -1], make };
    this.wrecks.push(w); this.film.delete(p); const s = Math.sin(p.yaw), c = Math.cos(p.yaw); this.blasts.fire(a.set(p.pos.x + c * failed * 2 + s * 2.6, p.pos.y + 0.3, p.pos.z - s * failed * 2 + c * 2.6), 5.2, b.copy(vel).multiplyScalar(0.8 * min(1, WRECK_SPEED / max(1, vel.length()))));
  }
  private build(w: Wreck) {
    const side = w.todo.shift(); if (side === undefined) return;
    for (const look of w.make(side)) { const body = new Tumbler(look.half, look.side !== 0); body.p.copy(look.group.position); body.q.copy(look.group.quaternion); body.v.copy(w.vel).multiplyScalar(0.8 * min(1, WRECK_SPEED / max(1, w.vel.length()))); this.group.add(look.group); w.pieces.push({ body, look, bed: flatBed(w.pod.groundY), idx: w.pod.idx, mark: null }); }
  }
  private latest(p: PodState) { for (let i = this.wrecks.length - 1; i >= 0; i--) if (this.wrecks[i].pod === p) return this.wrecks[i]; return null; }

  private under(w: Wreck, q: Piece, terrain: (x: number, z: number) => number) {
    const { body, bed } = q, p = body.p; q.idx = nearestOnPath(w.path, p.x, p.z, q.idx, 9, 9); const fr = frameAt(w.path, q.idx, p.x, p.z), s = fr.s, on = Math.abs(fr.lat) < fr.hw && !fr.gap, sf = surfaceOf(s.surf);
    const y = on ? fr.groundY - 0.08 + bedHeight(s, p.x, p.z, fr.lat) : terrain(p.x, p.z); bed.none = !!fr.gap || !!fr.zeroG || !Number.isFinite(y) || (on && !!sf.liquid); bed.at.set(p.x, Number.isFinite(y) ? y : p.y - 99, p.z); bed.hard = on ? !SOFT.test(sf.id) : false;
    if (on) { const o = w.path.samples[q.idx + 1] ?? s, slope = (o.y + o.ramp - s.y - s.ramp) / max(0.1, hypot(o.x - s.x, o.z - s.z)); bed.n.set(s.rx * s.bank - s.tx * slope, 1, s.rz * s.bank - s.tz * slope).normalize(); }
    else bed.n.set(terrain(p.x - 1, p.z) - terrain(p.x + 1, p.z), 2, terrain(p.x, p.z - 1) - terrain(p.x, p.z + 1)).normalize();
    // off the racing line: next to the road, or along the wall of a tunnel
    const pull = lanePull(fr.lat, fr.hw, !(s.roof > 0), q.look.side || w.failed, body.v.x * s.rx + body.v.z * s.rz, hypot(body.v.x, body.v.z)); bed.aside.set(s.rx * pull, 0, s.rz * pull);
  }

  update(dt: number, terrain: (x: number, z: number) => number, fx: Particles, dust: THREE.Color, eyes: THREE.Vector3[]) {
    const mine = this.slow ? this.wrecks.find(w => w.pod.isPlayer && w.t < 1.1) : undefined, d = dt * (mine ? 0.42 + 0.58 * THREE.MathUtils.smoothstep(mine.t, 0.35, 0.95) : 1);
    this.blasts.update(d); this.blasts.douse(); this.jobs.shift()?.();
    for (let i = this.wrecks.length - 1; i >= 0; i--) { const w = this.wrecks[i]; // the newest first: it gets the fires
      if (w.todo.length) { w.real += dt; this.build(w); continue; }
      const near = eyes.reduce((m, e) => min(m, w.pieces.reduce((k, q) => min(k, q.body.p.distanceTo(e)), 1e9)), 1e9), seen = near < 420; for (const q of w.pieces) q.look.group.visible = seen; if (seen && near < 260 && w.t > 0.12 && w.t < BURN) { const f = 1 - w.t / BURN; for (const q of w.pieces) this.blasts.burn(a.copy(q.body.p).addScaledVector(UP, q.body.half.y * 0.55), (q.look.side === w.failed ? 2.5 : q.look.side ? 1.9 : 1.6) * min(1, w.t * 2.4), f * (q.look.side === w.failed ? 1 : 0.82), w.t); }
      if (d <= 0) continue; w.t += d; w.real += dt;
      const live = min(1, w.pieces.length / 3), left = w.pieces.find(q => q.look.side < 0), right = w.pieces.find(q => q.look.side > 0);
      if (!w.torn && w.t >= HOLD) { w.torn = true; for (const q of w.pieces) launch(q.body, q.look.side, w.vel, w.yaw, w.failed, random); if (seen) for (const q of [left, right]) if (q) fx.sparks(q.body.p, UP, w.vel, 18); }
      if (!w.second && w.t >= 0.5) { w.second = true; const o = w.pieces.find(q => q.look.side === -w.failed); if (o) this.blasts.fire(o.body.p, 3.4, o.body.v); }
      // the binder whips between the engines until it finds no way across any more
      if (seen && left && right && w.t < 0.42) for (let i = 0; i < 7; i++) { const k = random(), bow = Math.sin(k * Math.PI) * (0.5 + w.t * 5); a.lerpVectors(left.body.p, right.body.p, k).add(b.set((random() - 0.5) * bow, (random() - 0.35) * bow, (random() - 0.5) * bow)); fx.add.spawn(a, b.multiplyScalar(6).addScaledVector(w.vel, 0.6), 0.07 + random() * 0.09, 0.16, 0.05, w.tint, w.tint, 0.9, 1, 0, -1); }
      if (w.still) { if (near < 260 && w.t < BURN) this.burn(w, fx, live); continue; }
      let moving = false;
      for (const q of w.pieces) {
        const { body, look, bed } = q;
        if (w.torn) { if (!body.resting) { this.under(w, q, terrain); body.step(d, bed); moving = true; } } else { body.p.addScaledVector(body.v, d); moving = true; }
        look.group.position.copy(body.p); look.group.quaternion.copy(body.q); const glow = max(0, 1 - w.t / 8), t = body.touch;
        for (const m of look.hot) { m.userData.glow = glow * glow; if (m.userData.heat !== undefined) m.userData.heat = glow; }
        if (bed.none || !(t.slide > 2.5 || t.hit > 4)) { q.mark = null; continue; }
        a.copy(t.at); a.y = bed.at.y - ((a.x - bed.at.x) * bed.n.x + (a.z - bed.at.z) * bed.n.z) / max(0.2, bed.n.y); // on the ground
        if (!q.mark) q.mark = a.clone(); else { const way = q.mark.distanceTo(a); if (way > 4.5) q.mark.copy(a); else if (way > 0.7) { this.scrapes.add(q.mark, a, bed.n, min(1.5, 0.3 + 0.8 * min(body.half.x, body.half.y))); q.mark.copy(a); } }
        if (near > 260) continue; n.copy(bed.n).multiplyScalar(0.4);
        if (bed.hard) { if (t.slide > 6 && fx.chance(0.9)) fx.sparks(a, n, b.copy(body.v).multiplyScalar(0.7), 2 + min(9, t.slide * 0.2)); } else if (fx.chance(0.6)) fx.dust(a, b.copy(body.v).multiplyScalar(0.35), dust, 2, 1.2);
        if (t.hit > 5) { fx.sparks(a, bed.n, b.copy(body.v).multiplyScalar(0.4), min(26, t.hit * 2)); fx.dust(a, b.copy(body.v).multiplyScalar(0.2), dust, 5, 1.4); }
      }
      if (near < 260) this.burn(w, fx, live); w.still = !moving;
    }
    for (const p of this.film.keys()) if (p.dead <= 0) this.film.delete(p);
  }

  /** tongues of flame out of the pieces, a column of black smoke that thins with the fire */
  private burn(w: Wreck, fx: Particles, k: number) {
    const f = max(0, 1 - w.t / BURN), rush = w.t < 2.4 ? 1 : 0.55; if (f <= 0) return;
    for (const { body: o, look } of w.pieces) {
      const own = (look.side === w.failed ? 1 : look.side ? 0.7 : 0.5) * k, at = (up: number) => { a.set((random() - 0.5) * o.half.x * 1.2, 0, (random() - 0.5) * o.half.z * 1.6).applyQuaternion(o.q).add(o.p).y += up; return a; };
      if (fx.chance(0.6 * f * own * rush)) fx.add.spawn(at(o.half.y * 0.45), b.copy(o.v).multiplyScalar(0.72).add(n.set(random() - 0.5, 1.6 + random() * 1.8, random() - 0.5)), 0.34 + random() * 0.4, (0.75 + random() * 0.8) * (0.6 + 0.4 * f), 0.22, FLAME0, FLAME1, 0.55, 1.3, -4.2, 0.9);
      if (fx.chance(0.42 * (0.3 + 0.7 * f) * own * rush)) fx.alpha.spawn(at(o.half.y * 0.9), b.copy(o.v).multiplyScalar(0.4).add(n.set((random() - 0.5) * 1.4, 2.6 + random() * 1.6, (random() - 0.5) * 1.4)), 2.1 + random() * 1.9, 0.9 + random() * 0.6, 4.6 + random() * 2.8, SMOKE0, SMOKE1, 0.5 * (0.45 + 0.55 * f), 0.7, -1.1, 1);
      if (fx.chance(0.1 * f * own)) fx.sparks(at(o.half.y * 0.5), UP, b.copy(o.v).multiplyScalar(0.3), 2);
    }
  }

  /** Damage camera: for `FILM` seconds it watches the pieces from outside, then it gives the picture back to `cam` as the game has just placed it.
   *  Called after the camera of the race has been set. true while it changes the picture. */
  shoot(cam: THREE.PerspectiveCamera, p: PodState, dt: number, terrain: (x: number, z: number) => number) {
    const w = this.latest(p); if (!w || p.dead <= 0 || !w.pieces.length || w.real > FILM + HAND_BACK) return false; const real = w.real;
    const seat = w.pieces.find(q => q.look.side === 0) ?? w.pieces[0], bad = w.pieces.find(q => q.look.side === w.failed) ?? seat, aim = a.copy(seat.body.p).lerp(bad.body.p, 0.4); let f = this.film.get(p);
    if (!f) { const from = b.copy(cam.position).sub(aim).setY(0); if (from.length() < 5) from.set(-Math.sin(w.yaw), 0, -Math.cos(w.yaw)); from.normalize().applyAxisAngle(UP, -w.failed * 0.5); f = { from: from.clone(), look: aim.clone(), pos: cam.position.distanceTo(aim) < 6 ? aim.clone().addScaledVector(from, 9).add(UP) : cam.position.clone() }; this.film.set(p, f); }
    f.look.lerp(aim, 1 - exp(-9 * dt)); f.from.applyAxisAngle(UP, -w.failed * 0.32 * dt);
    b.copy(f.look).addScaledVector(f.from, 12.5 + 2.6 * real).addScaledVector(UP, 3.3 + 0.9 * real); b.y = max(b.y, terrain(b.x, b.z) + 1.6); f.pos.lerp(b, 1 - exp(-7 * dt)); f.pos.y = max(f.pos.y, terrain(f.pos.x, f.pos.z) + 1.4);
    const k = real <= FILM ? 1 : 1 - THREE.MathUtils.smootherstep(real, FILM, FILM + HAND_BACK), q = cam.quaternion.clone(), pos = cam.position.clone(); cam.position.copy(f.pos); cam.up.copy(UP); cam.lookAt(f.look);
    if (k < 1) { cam.position.lerpVectors(pos, f.pos, k); cam.quaternion.slerpQuaternions(q, cam.quaternion.clone(), k); } return true;
  }

  warm(on: boolean) { this.blasts.warm(on); this.scrapes.warm(on); }
  get count() { return this.wrecks.length; }
  /** pieces that no longer move */ get resting() { return this.wrecks.reduce((s, w) => s + w.pieces.filter(q => q.body.resting).length, 0); }
  /** strength of the brightest fire, 0 … 3 */ get light() { return this.blasts.power; }
  private remove(i: number) { const [w] = this.wrecks.splice(i, 1); if (w) for (const q of w.pieces) { q.look.group.removeFromParent(); q.look.dispose(); } }
  dispose() { this.jobs.length = 0; while (this.wrecks.length) this.remove(0); this.blasts.dispose(); this.scrapes.dispose(); this.group.removeFromParent(); this.group.clear(); this.speed.clear(); this.film.clear(); }
}
