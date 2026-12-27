// From a cold pod on the ground to one that hovers, and what it does past the finish line (plan step 3K). Looks only: position, speed and the
// clocks of the race are untouched. A restarted race and an online race skip the start-up, their pods are awake from the first picture.
import * as THREE from 'three';
import type { Particles } from './particles';
import type { PodState } from './physics';

/** How far a pod is awake. 1 everywhere = as in the race. */
export interface Wake {
  /** steering cables: 0 slack on the ground … 1 tight */ cable: number;
  /** energy binder: 0 dark … 1 steady */ binder: number;
  /** turbine and jets */ spool: number;
  /** engines and cockpit above the ground: 0 parked … 1 hovering (a little more while it settles) */ lift: number; seat: number;
  /** flaps driven open besides what the pilot does */ flap: number;
  /** the pilot's arm: 0 on the lever … 1 up in the air */ cheer: number;
}
export const AWAKE: Readonly<Wake> = Object.freeze({ cable: 1, binder: 1, spool: 1, lift: 1, seat: 1, flap: 0, cheer: 0 });
export const PARKED: Readonly<Wake> = Object.freeze({ cable: 0, binder: 0, spool: 0, lift: 0, seat: 0, flap: 0, cheer: 0 });
/** seconds of the start-up; the countdown takes four */
export const WAKE_TIME = 3.2;
/** the last pod of the grid begins this much later than the first */
export const WAKE_SPREAD = 0.45;
/** seconds the flaps stay open and the arm stays up past the finish line */
export const FINISH_FLAPS = 2.8, CHEER_TIME = 5.2;

const { max, min, sin } = Math;
const ease = (a: number, b: number, t: number) => { const k = max(0, min(1, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
/** rises at `a`, is gone at `b` */
const swell = (a: number, b: number, edge: number, t: number) => ease(a, a + edge, t) * (1 - ease(b - edge, b, t));
/** up to 1 with one soft swing past it */
const rise = (a: number, b: number, t: number) => { const k = max(0, min(1, (t - a) / (b - a))); return k <= 0 ? 0 : k >= 1 ? 1 : ease(0, 1, k) + 0.075 * sin(k * Math.PI) * sin(k * Math.PI * 2 - 1.2) * k; };

/** The start-up after `t` seconds: cables, binder, turbine, flap check, lift-off. The cockpit follows the engines, its cables pull it up. */
export function wakeAt(t: number, out: Wake = { ...AWAKE }): Wake {
  if (t >= WAKE_TIME) return Object.assign(out, AWAKE); if (t <= 0) return Object.assign(out, PARKED);
  out.cable = ease(0.05, 0.6, t);
  // three misfires, then it holds
  const spark = t < 0.45 ? 0 : t < 1.05 ? (sin(t * 71) * sin(t * 23) > 0.12 ? 0.35 + 0.65 * ease(0.45, 1.05, t) : 0.05) : 1; out.binder = spark;
  out.spool = ease(0.75, 2.7, t) ** 1.35; out.flap = swell(1.15, 2.05, 0.3, t); out.lift = rise(1.55, 2.95, t); out.seat = rise(1.8, WAKE_TIME, t); out.cheer = 0; return out;
}
/** Past the finish line: `t` seconds after it, `place` = 1 for the winner. */
export function finishAt(t: number, place: number, out: Wake): Wake {
  out.flap = max(out.flap, swell(0, FINISH_FLAPS, 0.45, t)); out.cheer = place <= 3 ? swell(0.35, CHEER_TIME, 0.5, t) : place <= 6 ? 0.55 * swell(0.5, 2.6, 0.5, t) : 0; return out;
}

interface Row { wake: Wake; lag: number; home: number; lit: boolean; up: boolean }
const p0 = new THREE.Vector3(), v0 = new THREE.Vector3(), STEAM0 = new THREE.Color(0.62, 0.64, 0.66), STEAM1 = new THREE.Color(0.4, 0.42, 0.44), UP = new THREE.Vector3(0, 1, 0);

/** Start-up and finish of all pods of a race. */
export class PodStart {
  private t = Infinity; private readonly rows = new Map<PodState, Row>();
  /** The pods stand cold on the grid while the camera flies along the track. */ park() { this.t = -Infinity; }
  /** The countdown begins. Only after `park`: a restarted race goes on at once. */ begin() { if (this.t === -Infinity) this.t = 0; }
  /** true until the last pod hovers */ get busy() { return this.t < WAKE_TIME + WAKE_SPREAD; }

  /** Once per picture. `ground` = colour of the dust on the grid. */
  step(dt: number, pods: PodState[], fx: Particles, ground: THREE.Color, eye: (q: THREE.Vector3) => number) {
    if (this.t > -Infinity) this.t += max(0, dt);
    for (let i = 0; i < pods.length; i++) {
      const p = pods[i]; let r = this.rows.get(p); if (!r) this.rows.set(p, r = { wake: { ...AWAKE }, lag: ((i * 7) % 11) / 10 * WAKE_SPREAD, home: -1, lit: false, up: false });
      wakeAt(this.t - (p.isPlayer ? 0 : r.lag), r.wake);
      if (p.finished) { r.home = r.home < 0 ? 0 : r.home + max(0, dt); finishAt(r.home, p.place, r.wake); } else r.home = -1;
      const w = r.wake, v = p.visual; if (dt <= 0 || !v || p.dead > 0) continue;
      const near = eye(p.pos); if (near > 90) continue; const c = Math.cos(p.yaw), s = sin(p.yaw), at = (x: number, y: number, z: number) => p0.set(p.pos.x + c * x + s * z, y, p.pos.z - s * x + c * z);
      if (w.binder > 0.3 && !r.lit && this.busy) { r.lit = true; for (const x of [-1.2, 1.2]) fx.sparks(at(x, p.pos.y - 0.8, 3), UP, v0.set(0, 0, 0), 5); }
      if (this.busy && w.lift > 0.02 && w.lift < 0.9) { // the air cushion blows the grid clean
        r.up = true; if (fx.chance(0.8)) { const a = Math.random() * 2 * Math.PI, x = Math.cos(a), z = sin(a); fx.dust(at(x * 2.4, p.groundY + 0.15, 2.5 + z * 3), v0.set(c * x + s * z, 0.12, -s * x + c * z).multiplyScalar(7 + 5 * w.spool), ground, 2, 0.8); }
      }
      // steam from the drains of an engine that idles
      if (w.spool > 0.25 && w.spool <= 1 && p.vel.lengthSq() < 9 && !p.finished && fx.chance(near < 40 ? 0.09 : 0.03)) { const x = Math.random() < 0.5 ? -1 : 1; fx.alpha.spawn(at(x * (2 + Math.random() * 0.8), p.pos.y - 0.7, 1 + Math.random() * 2.6), v0.set(c * x * 0.7, 0.5 + Math.random() * 0.5, -s * x * 0.7), 0.9 + Math.random() * 0.8, 0.16, 0.95 + Math.random() * 0.5, STEAM0, STEAM1, 0.13, 0.8, -0.35, 1); }
    }
  }
  /** how far this pod is awake now */ of(p: PodState): Readonly<Wake> { return this.rows.get(p)?.wake ?? (this.t === -Infinity ? PARKED : AWAKE); }
  dispose() { this.rows.clear(); }
}
