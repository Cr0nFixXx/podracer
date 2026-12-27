// Overload (plan step 3E): what a drive shows before it gives up. Shimmer and glow come from the materials; from here come single sparks,
// a rain of sparks and tongues of flame, thrown from places that are really there on each racer: shaft bearing, binder, rim of the nozzle
// and, on a damaged side, a torn line.
// A spark has mass: it cools from white to dark red, falls, hits the ground and bounces once. The bounce is worked out when the spark is
// thrown and stored as a second record that is born later (`Pool` hides a particle until its time has come), so it costs nothing per frame.
import * as THREE from 'three';
import { DISC, PUFF, STREAK, whirlStyle, type Particles } from '../particles';
import { engineGeo } from '../podParts';
import type { PodLayout } from '../podLayouts';

export type HotKind = 'bearing' | 'binder' | 'nozzle' | 'line' | /** relief valve of a distributor (`PodLayout.valves`) */ 'valve';
/** A place that throws sparks, in the space of its engine bank: a ring of radius `r` round `at` across the axis, or a point (r = 0) looking along `out`. */
export interface HotSpot { kind: HotKind; bank: number; side: -1 | 1; engine: number; at: THREE.Vector3; r: number; out: THREE.Vector3 }

/** heat (1 = limit) at which each sign begins; the flame needs the overdrive or a shut-down */
export const SIGNS = { shimmer: 0.35, glow: 0.55, spit: 0.68, rain: 0.88 } as const;
const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);

/** How strong each sign is, 0 … 1. `over` = seconds of overdrive used (three at most), `hp` = condition of the side in percent. */
export function signs(heat: number, over: number, shut: boolean, hp: number) {
  const past = clamp(over / 3), hurt = clamp((35 - hp) / 35);
  return {
    spit: Math.max(clamp((heat - SIGNS.spit) / (SIGNS.rain - SIGNS.spit)), hurt * 0.7),
    rain: Math.max(clamp((heat - SIGNS.rain) / (1 - SIGNS.rain)) * (0.55 + 0.45 * past), shut ? 0.8 : 0),
    flame: Math.max(heat >= 0.995 ? 0.35 + 0.65 * past : 0, shut ? 1 : 0),
    torn: hurt,
  };
}

export function hotSpots(L: PodLayout, banks: { side: number; pivot: THREE.Vector3 }[], seg: number): HotSpot[] {
  const out: HotSpot[] = [], V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  L.engines.forEach((em, engine) => {
    const side = em.x < 0 ? -1 : 1, bank = Math.max(0, banks.findIndex(b => b.side === side)), eg = engineGeo(em.spec, seg), h = eg.hard, o = V(em.x, em.y, em.z).sub(banks[bank].pivot), add = (kind: HotKind, at: THREE.Vector3, r: number, dir: THREE.Vector3) => out.push({ kind, bank, side, engine, at: at.add(o), r, out: dir.normalize() });
    add('bearing', V(0, 0, h.mouth.z - 0.12), h.mouth.slot ? h.mouth.slot[1] : h.mouth.r * 0.94, V(0, 0, -0.35));
    add('nozzle', V(0, 0, h.nozzle.z + 0.04), h.nozzle.slot ? h.nozzle.slot[1] : h.nozzle.r0, V(0, 0, -1));
    add('binder', V(-side * Math.abs(eg.binder.x), eg.binder.y, eg.binder.z), 0, V(-side, 0.55, -0.2));
    add('line', V(side * h.body.r * 0.62, h.body.r * 0.72, h.body.zA + (h.body.zB - h.body.zA) * 0.6), 0, V(side * 0.6, 1, -0.3));
  });
  for (const q of L.valves ?? []) for (const side of [-1, 1] as const) {
    const bank = Math.max(0, banks.findIndex(b => b.side === side)), engine = L.engines.findIndex(e => Math.sign(e.x) === side);
    out.push({ kind: 'valve', bank, side, engine, at: V(side * q.at[0], q.at[1], q.at[2]).sub(banks[bank].pivot), r: 0, out: V(side * q.out[0], q.out[1], q.out[2]).normalize() });
  }
  return out;
}

// (bright enough to stand against sunlit sand: a spark is a few pixels wide, so nothing burns out)
const WHITE_HOT = new THREE.Color(7.2, 5.4, 2.9), YELLOW = new THREE.Color(5.2, 2.5, 0.6), CHERRY = new THREE.Color(2.4, 0.42, 0.05), DULL = new THREE.Color(0.6, 0.06, 0.01), FLASH = new THREE.Color(2.4, 1.4, 0.6), TONGUE = new THREE.Color(3.1, 1.05, 0.2), ASHEN = new THREE.Color(0.8, 0.1, 0.015);
const SOOT = new THREE.Color(0.05, 0.043, 0.038), SOOT_THIN = new THREE.Color(0.16, 0.145, 0.13);
const STEAM = new THREE.Color(0.86, 0.88, 0.9), STEAM_THIN = new THREE.Color(0.74, 0.77, 0.8), FOAM = new THREE.Color(0.93, 0.94, 0.92);
/** drag and pull on a spark: small and dense, it keeps its speed and falls fast */
export const DRAG = 0.9, FALL = 21;
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _p = new THREE.Vector3(), _d = new THREE.Vector3(), _v = new THREE.Vector3();

/** height of the path after t seconds, the same formula as the shader of `Pool` */
export const heightAt = (y: number, vy: number, t: number) => { const f = (1 - Math.exp(-DRAG * t)) / DRAG; return y + vy * f - FALL * (t - f) / DRAG; };
/** Seconds until the path meets `ground`, or `life` when it does not within that time. */
export function landing(y: number, vy: number, ground: number, life: number) {
  if (heightAt(y, vy, life) > ground) return life;
  let a = Math.max(0, vy > 0 ? Math.log(1 + vy * DRAG / FALL) / DRAG : 0), b = life; if (a >= b) return life; // (it falls from its highest point on)
  for (let i = 0; i < 14; i++) { const m = (a + b) / 2; if (heightAt(y, vy, m) > ground) a = m; else b = m; }
  return a;
}

/** Throws one spark. `ground` = height of the ground below, `size` in metres. */
export function throwSpark(fx: Pick<Particles, 'add'>, p: THREE.Vector3, v: THREE.Vector3, life: number, size: number, ground: number) {
  const pool = fx.add, floor = ground + 0.02, t = landing(p.y, v.y, floor, life), part = t / life;
  _a.copy(p); _b.copy(v); const mid = part > 0.55 ? CHERRY : YELLOW;
  pool.spawn(_a, _b, t, size, size * (1 - 0.55 * part), WHITE_HOT, part < 1 ? mid : CHERRY, 0.95, DRAG, FALL, STREAK);
  if (t >= life - 1e-4) return;
  const rest = Math.min(0.55, (life - t) * 0.75 + 0.08), f = (1 - Math.exp(-DRAG * t)) / DRAG, e = 1 - DRAG * f, vy = v.y * e - FALL * (1 - e) / DRAG;
  _a.set(p.x + v.x * f, floor, p.z + v.z * f); _b.set(v.x * e * 0.62 + (Math.random() - 0.5) * 3.4, Math.min(7, -vy * 0.34) + Math.random() * 1.2, v.z * e * 0.62 + (Math.random() - 0.5) * 3.4);
  pool.spawn(_a, _b, rest, size * 0.62, size * 0.16, mid, DULL, 0.9, DRAG, FALL, STREAK, pool.time + t);
}

interface PodLike { vel: THREE.Vector3; heat: number; overT?: number; overheat: boolean; hpL: number; hpR: number; groundY: number; isPlayer: boolean; repairing?: boolean; input: { throttle: number } }
interface ModelLike { hotSpots: HotSpot[]; engines: THREE.Object3D[]; engineOut: boolean[] }

/** a torn little cloud instead of a round one, turning either way */
const frayed = () => whirlStyle(Math.random() < 0.5 ? -1 : 1, true, 0.35 + Math.random() * 0.4);

/** What a wounded bank shows, 0..1 each, from its health in per cent (plan step 3G). The smoke trail behind the nozzle has its own reservoir (failure.ts). */
export const woundSigns = (hp: number) => ({
  /** cooling steam: starts with the first damage, gone once there is nothing left to boil off */ steam: Math.max(0, Math.min(1, (76 - hp) / 14)) * Math.max(0, Math.min(1, (hp - 26) / 14)),
  /** flames along the hull */ fire: Math.max(0, Math.min(1, (24 - hp) / 14)),
  /** misfires per second */ bang: hp > 0 && hp < 18 ? 0.5 + (18 - hp) / 18 : 0,
});

/** One per race: spits sparks for every pod it is asked for. Remembers fractions, so the amount does not depend on the frame rate. */
export class Overload {
  private due = new WeakMap<HotSpot, number>(); private fume = new WeakMap<HotSpot, number>();
  /** `near` = 1 for the player's own pod, falling to 0 with the distance of a rival */
  step(p: PodLike, model: ModelLike, dt: number, near: number, fx: Pick<Particles, 'add' | 'alpha' | 'amount'>) {
    if (dt > 0 && near > 0.02) for (const e of model.engines) e.updateWorldMatrix(true, false); // (this picture's place: the last one is 1.4 m behind at 300 km/h)
    if (dt > 0 && near > 0.02) for (const s of model.hotSpots) if (s.kind === 'valve' && !model.engineOut[s.engine]) this.blowOff(s, model.engines[s.bank], p, dt, near, fx);
    if (dt > 0 && near > 0.02 && (p.repairing || Math.min(p.hpL, p.hpR) < 76)) this.wounds(p, model, dt, near, fx);
    if (dt <= 0 || near <= 0.02 || (p.heat < SIGNS.spit && Math.min(p.hpL, p.hpR) > 35 && !p.overheat)) return;
    const L = signs(p.heat, p.overT ?? 0, p.overheat, p.hpL), R = signs(p.heat, p.overT ?? 0, p.overheat, p.hpR), scale = near * Math.min(1.6, fx.amount) * Math.sqrt(8 / Math.max(8, model.hotSpots.length));
    for (const s of model.hotSpots) {
      if (s.kind === 'valve') continue; // (steam only, see `wounds`)
      if (model.engineOut[s.engine]) continue;
      const k = s.side < 0 ? L : R, bank = model.engines[s.bank];
      // events per second: spitting comes in bursts, the rain is steady
      const bursts = s.kind === 'line' ? k.torn * 1.5 : k.spit * (s.kind === 'bearing' ? 1.3 : s.kind === 'binder' ? 1.7 : 1.1), stream = s.kind === 'nozzle' ? k.rain * 170 : s.kind === 'binder' ? k.rain * 75 : s.kind === 'bearing' ? k.rain * 45 : 0;
      if (Math.random() < bursts * dt * Math.min(1, near * 1.5)) { const n = Math.ceil((11 + Math.random() * 13) * scale); this.place(s, bank); fx.add.spawn(_p, _v.copy(p.vel), 0.075, 0.5 + 0.25 * Math.random(), 0.8, FLASH, TONGUE, 0.6, 0, 0, DISC); for (let i = 0; i < n; i++) this.one(s, bank, p, fx, i === 0 ? _p : null); }
      let due = (this.due.get(s) ?? 0) + stream * scale * dt; for (; due >= 1; due--) this.one(s, bank, p, fx, null); this.due.set(s, due);
      if (s.kind === 'nozzle' && k.flame > 0 && Math.random() < k.flame * 34 * dt * scale) { // a tongue of flame licks out of the gaps round the nozzle: five pieces that grow smaller and redder towards the tip
        this.place(s, bank); const push = 3 + Math.random() * 6, life = 0.12 + Math.random() * 0.16, long = 0.75 + 0.6 * k.flame; _d.y += 0.3; _d.z *= 0.6; _d.normalize();
        for (let i = 0; i < 5; i++) { _v.copy(p.vel).multiplyScalar(0.985).addScaledVector(_d, push * (1 + i * 0.25)); fx.add.spawn(_p, _v, life * (1 + i * 0.18), (1.25 - i * 0.2) * (0.8 + 0.45 * k.flame), 0.3, i ? TONGUE : FLASH, i > 2 ? ASHEN : TONGUE, 0.62 - i * 0.08, 0.8, -9, 0.75); _p.addScaledVector(_d, long * (0.36 - i * 0.03)); }
      }
      if (s.kind === 'nozzle' || s.kind === 'line') { // burning oil: a thin dark trail with the rain, a thick one with the flame. It carries the signs against bright ground
        const heavy = s.kind === 'line' ? k.torn * 0.5 : Math.max(k.rain * 0.5, k.flame); let f = (this.fume.get(s) ?? 0) + heavy * 62 * scale * dt;
        for (; f >= 1; f--) { this.place(s, bank); _p.addScaledVector(p.vel, -Math.random() * dt); _v.copy(p.vel).multiplyScalar(0.93).addScaledVector(_d, 1.5 + Math.random() * 3); _v.y += 2.6 + Math.random() * 2.6; fx.alpha.spawn(_p, _v, 0.7 + Math.random() * 0.8, 0.9, 2.6 + 2.4 * heavy, SOOT, SOOT_THIN, 0.24 + 0.24 * heavy, 0.35, -1.2, PUFF); /* it keeps most of the speed: smoke that stopped in the air would be behind the camera at once */ }
        this.fume.set(s, f);
      }
    }
  }
  /** Steam, fire on the hull, misfires, and foam while the pilot repairs. */
  private wounds(p: PodLike, model: ModelLike, dt: number, near: number, fx: Pick<Particles, 'add' | 'alpha' | 'amount'>) {
    const scale = near * Math.min(1.6, fx.amount) * Math.sqrt(8 / Math.max(8, model.hotSpots.length)), L = woundSigns(p.hpL), R = woundSigns(p.hpR), weak = p.hpL < p.hpR ? -1 : 1, blow = Math.min(1, p.vel.length() / 90);
    for (const s of model.hotSpots) {
      if (model.engineOut[s.engine]) continue;
      if (s.kind === 'valve') continue;
      const k = s.side < 0 ? L : R, bank = model.engines[s.bank], often = (n: number) => Math.random() < n * dt * scale;
      if ((s.kind === 'line' || s.kind === 'bearing') && often(k.steam * 58)) { // a thin white jet that is torn away at once
        this.place(s, bank); _v.copy(p.vel).multiplyScalar(0.96).addScaledVector(_d, 4 + Math.random() * 3); _v.y += 0.8; fx.alpha.spawn(_p, _v, 0.3 + Math.random() * 0.34, 0.26, 1.25 + 0.9 * blow, STEAM, STEAM_THIN, 0.5, 0.9, -0.6, frayed());
      }
      if (s.kind === 'bearing' && often(k.fire * 78)) { // it burns under the panels: tongues along the barrel, soot above them
        this.place(s, bank); _d.multiplyScalar(0.5); _v.copy(p.vel).multiplyScalar(0.968).addScaledVector(_d, 3); _v.y += 1.6 + Math.random() * 2.2;
        fx.add.spawn(_p, _v, 0.24 + Math.random() * 0.22, 1.0, 0.26, FLASH, TONGUE, 0.8, 0.5, -8, 0.8); if (Math.random() < 0.45) { _v.y += 1.4; fx.alpha.spawn(_p, _v, 0.8 + Math.random() * 0.6, 0.6, 2.6, SOOT, SOOT_THIN, 0.34, 0.4, -1.4, frayed()); }
      }
      if (s.kind === 'nozzle' && often(k.bang / Math.max(0.2, scale))) { // unburnt fuel goes off behind the nozzle
        this.place(s, bank); _v.copy(p.vel).multiplyScalar(0.94); fx.add.spawn(_p, _v, 0.09, 1.1, 2.6, FLASH, TONGUE, 0.8, 0, 0, DISC); for (let i = 0, n = Math.ceil(9 * scale); i < n; i++) this.one(s, bank, p, fx, _p);
        for (let i = 0; i < 3; i++) { _v.copy(p.vel).multiplyScalar(0.8).addScaledVector(_d, 3 + Math.random() * 4); fx.alpha.spawn(_p, _v, 0.9 + Math.random() * 0.5, 0.8, 3.4, SOOT, SOOT_THIN, 0.42, 0.5, -1, frayed()); }
      }
      if (p.repairing && s.side === weak && often(s.kind === 'nozzle' ? 20 : 64)) { // extinguishing foam: heavy white flakes that drop out of the gaps
        this.place(s, bank); _v.copy(p.vel).multiplyScalar(0.985).addScaledVector(_d, 1.4 + Math.random() * 2.6); _v.y += 0.6; fx.alpha.spawn(_p, _v, 0.26 + Math.random() * 0.34, 0.11 + Math.random() * 0.12, 0.5 + 0.35 * blow, FOAM, STEAM, 0.55, 0.6, 2.5, frayed());
      }
    }
  }
  /** A relief valve: half a second of steam every three, the two sides in turn. Part of a healthy drive. */
  private blowOff(s: HotSpot, bank: THREE.Object3D, p: PodLike, dt: number, near: number, fx: Pick<Particles, 'alpha' | 'amount'>) {
    if ((fx.alpha.time / 3 + (s.side > 0 ? 0.5 : 0)) % 1 > 0.17) return;
    for (let n = 130 * dt * near * Math.min(1.6, fx.amount); Math.random() < n; n--) { // several in one picture, spread over its time: a jet, not a row of balls
      this.place(s, bank); const fast = 6 + Math.random() * 2.5; _p.addScaledVector(_d, fast * dt * Math.random()); _v.copy(p.vel).multiplyScalar(0.975).addScaledVector(_d, fast);
      fx.alpha.spawn(_p, _v, 0.26 + Math.random() * 0.24, 0.1, 0.7 + 0.5 * Math.min(1, p.vel.length() / 90), STEAM, STEAM_THIN, 0.55, 0.9, -0.5, frayed());
    }
  }
  /** a point of the source in the world (`_p`) and the way out of it (`_d`) */
  private place(s: HotSpot, bank: THREE.Object3D) {
    _p.copy(s.at); _d.copy(s.out);
    if (s.r > 0) { // mostly on the outer and upper half: the inner one is hidden behind the cockpit, where nobody could read the signs
      const a = Math.random() * Math.PI * 2; let x = Math.cos(a), y = Math.sin(a); if (x * s.side < -0.2 && Math.random() < 0.75) x = -x; if (y < -0.2 && Math.random() < 0.65) y = -y;
      _p.x += x * s.r; _p.y += y * s.r; _d.x += x * 1.25; _d.y += y * 1.25;
    }
    _d.normalize(); bank.localToWorld(_p); _d.transformDirection(bank.matrixWorld);
  }
  private one(s: HotSpot, bank: THREE.Object3D, p: PodLike, fx: Pick<Particles, 'add'>, from: THREE.Vector3 | null) {
    if (!from) this.place(s, bank);
    const speed = (s.kind === 'nozzle' ? 10 : 7) + Math.random() ** 2 * 17; _v.set((Math.random() - 0.5) * 1.6, Math.random() * 1.3 - 0.3, Math.random() - 0.5).multiplyScalar(7).addScaledVector(_d, speed).addScaledVector(p.vel, 0.9);
    throwSpark(fx, _p, _v, 0.36 + Math.random() ** 2 * 0.95, 0.05 + Math.random() * 0.05, p.groundY);
  }
}
