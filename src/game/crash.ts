// How the pieces of a wrecked pod fly, tumble and come to rest (plan step 3H). Rigid bodies on a plane that follows the ground below them.
// Looks only: the race never reads any of this, and no pod collides with a wreck. No browser in here, the unit checks run it.
import * as THREE from 'three';

export const GRAVITY = 24;
/** a piece that still slides after this many seconds is laid down */
const LONGEST = 9;
const STEP = 1 / 120;

/** The ground below a piece, taken as a plane for one picture. */
export interface Bed {
  /** a point of it and the way up */ at: THREE.Vector3; n: THREE.Vector3;
  /** nothing below (a gap, open space) */ none: boolean;
  /** rock, metal or ice: sparks. Otherwise it ploughs through sand or snow */ hard: boolean;
  /** pull towards the side of the road, m/s² */ aside: THREE.Vector3;
}
export const flatBed = (y = 0): Bed => ({ at: new THREE.Vector3(0, y, 0), n: new THREE.Vector3(0, 1, 0), none: false, hard: true, aside: new THREE.Vector3() });

const { exp, max, min } = Math;
const r = new THREE.Vector3(), c = new THREE.Vector3(), rel = new THREE.Vector3(), k = new THREE.Vector3(), turn = new THREE.Quaternion(), back = new THREE.Quaternion();

/** One rigid piece. `half` = half its size; an engine is `round` and rolls, a cockpit is a box. */
export class Tumbler {
  readonly p = new THREE.Vector3(); readonly q = new THREE.Quaternion(); readonly v = new THREE.Vector3(); readonly w = new THREE.Vector3();
  resting = false; age = 0; private calm = 0;
  /** what it did to the ground in the last step: hardest blow (m/s), how fast it slides and where */
  readonly touch = { hit: 0, slide: 0, at: new THREE.Vector3() };
  private readonly inertia: THREE.Vector3; private readonly points: THREE.Vector3[] = [];
  constructor(readonly half: THREE.Vector3, round: boolean) {
    const { x, y, z } = half; this.inertia = new THREE.Vector3(3 / (y * y + z * z), 3 / (x * x + z * z), 3 / (x * x + y * y));
    for (const e of [-1, 1]) if (round) for (let i = 0; i < 10; i++) { const a = i / 10 * 2 * Math.PI; this.points.push(new THREE.Vector3(Math.cos(a) * x, Math.sin(a) * y, e * z)); } else for (const a of [-1, 1]) for (const b of [-1, 1]) this.points.push(new THREE.Vector3(a * x, b * y, e * z));
  }
  /** the change of spin a push `f` at `at` (from the middle) makes */
  private torque(at: THREE.Vector3, f: THREE.Vector3, out: THREE.Vector3) { return out.crossVectors(at, f).applyQuaternion(back).multiply(this.inertia).applyQuaternion(this.q); }
  private push(at: THREE.Vector3, dir: THREE.Vector3, want: number, most: number) {
    this.torque(at, dir, c); const give = 1 + k.crossVectors(c, at).dot(dir), j = min(most, want / give); this.v.addScaledVector(dir, j); this.w.addScaledVector(c, j); return j;
  }

  step(dt: number, bed: Bed) {
    const { p, q, v, w, touch } = this; touch.hit = touch.slide = 0; if (this.resting || dt <= 0) return; this.age += dt;
    const n = max(1, Math.ceil(dt / STEP - 1e-6)), h = dt / n, mu = bed.hard ? 0.5 : 0.72, dir = new THREE.Vector3(), blow = new THREE.Vector3(); let load = 0;
    for (let s = 0; s < n; s++) {
      v.y -= GRAVITY * h; v.addScaledVector(bed.aside, h); v.multiplyScalar(exp(-0.16 * h)); w.multiplyScalar(exp(-0.2 * h)); p.addScaledVector(v, h);
      const spin = w.length(); if (spin > 14) w.multiplyScalar(14 / spin); if (spin > 1e-5) q.premultiply(turn.setFromAxisAngle(k.copy(w).divideScalar(spin), min(14, spin) * h)).normalize(); back.copy(q).invert();
      if (bed.none) continue; let deep = 0, on = 0;
      for (const point of this.points) {
        r.copy(point).applyQuaternion(q); const d = k.copy(p).add(r).sub(bed.at).dot(bed.n); if (d >= 0) continue; on++; if (d < deep) deep = d;
        rel.crossVectors(w, r).add(v); const into = rel.dot(bed.n); if (into >= 0) continue; if (-into > touch.hit) touch.hit = -into;
        const j = this.push(r, bed.n, -into * (into < -3 ? 1.24 : 1), 1e9); blow.addScaledVector(k.copy(p).add(r), j); load += j;
        rel.crossVectors(w, r).add(v); rel.addScaledVector(bed.n, -rel.dot(bed.n)); const slip = rel.length(); if (slip > 1e-4) this.push(r, dir.copy(rel).divideScalar(-slip), slip, mu * j);
      }
      if (!on) { this.calm = 0; continue; }
      if (deep < -0.01) p.addScaledVector(bed.n, (-deep - 0.01) * 0.5);
      const slow = exp(-h * (bed.hard ? 0.95 : 1.8)); v.x *= slow; v.z *= slow; w.multiplyScalar(exp(-h * 2.6)); // (a crumpled engine is no wheel) touch.slide = Math.hypot(v.x, v.z);
      this.calm = v.lengthSq() < 0.5 && w.lengthSq() < 0.5 ? this.calm + h : 0; if (this.calm > 0.3 || this.age > LONGEST) { this.resting = true; v.set(0, 0, 0); w.set(0, 0, 0); break; }
    }
    if (load > 0) touch.at.copy(blow).divideScalar(load); if (touch.slide && !load) touch.at.copy(p);
  }
}

/** what is left of the speed when the drive blows up, m/s: a wreck must end near the place of the crash */
export const WRECK_SPEED = 46;
/** seconds in which the three pieces still fly as one pod: the binder strains before it tears */
export const HOLD = 0.14;

/** Speed and spin of the pieces once the binder is torn. `vel` = speed of the pod, `yaw` = its heading, `failed` = side of the engine that blew up. */
export function launch(b: Tumbler, side: -1 | 0 | 1, vel: THREE.Vector3, yaw: number, failed: -1 | 1, rnd: () => number) {
  const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw)), keep = 0.8 * min(1, WRECK_SPEED / max(1, vel.length())), up = max(0, vel.y) * 0.3; b.v.copy(vel).setY(0).multiplyScalar(keep);
  if (side === 0) { b.v.multiplyScalar(0.94).addScaledVector(right, -failed * (0.8 + rnd())); b.v.y = 5 + rnd() * 2 + up; b.w.copy(right).multiplyScalar(4.4 + rnd() * 1.8); b.w.y = failed * (rnd() - 0.4) * 2; return; } // over the nose
  const bad = side === failed; b.v.multiplyScalar(bad ? 0.84 : 1.05).addScaledVector(right, side * (bad ? 7 + rnd() * 4 : 2.6 + rnd() * 2)); b.v.y = (bad ? 6.5 + rnd() * 3.5 : 3 + rnd() * 1.6) + up;
  b.w.copy(right).multiplyScalar(bad ? 2.4 + rnd() * 2 : 0.9 + rnd()); b.w.y = -side * (bad ? 2.4 + rnd() * 1.6 : 0.8 + rnd() * 0.5); b.w.addScaledVector(new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)), -side * (bad ? 3 : 1.2) * rnd());
}

/** Half the strip in the middle of the road the race needs: a piece that lies further out is out of the way. */
export const LINE = 8;
/** Where a piece should come to rest across the road: next to it, or along the wall where there is no room. On a wide road it only leaves the
 *  racing line: the start of the Arena is 84 m wide, all the way to its edge a piece crept for nine seconds. `lat` = its place, `hw` = half the road. */
export function restingLane(lat: number, hw: number, room: boolean, prefer: number) { const side = Math.sign(Math.abs(lat) > 1.5 ? lat : prefer) || 1; return side * min(room ? hw + 2.2 : max(1, hw - 1.9), max(15, Math.abs(lat) + 9)); }
/** Pull across the road towards that lane, m/s² (+ = right). `over` = speed across the road, `speed` = over the ground. A slow piece that is out of
 *  the way is let go, so that friction stops it at once. */
export function lanePull(lat: number, hw: number, room: boolean, prefer: number, over: number, speed: number) {
  const lane = restingLane(lat, hw, room, prefer), out = Math.abs(lat) > min(LINE, hw - 3), t = max(0, min(1, (speed - 2.5) / 5));
  return max(-22, min(22, (lane - lat) * 2.4 - over * 1.4)) * (out ? t * t * (3 - 2 * t) : 1);
}
