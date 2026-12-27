// How a pod floats (plan step 3F): four lifting points under each engine, two under the cockpit. Each one rides on its own patch of ground
// through a spring and a damper, so a bump lifts the nose first and the tail after it. Looks only: positions, times, collisions, the
// Gegner and online rooms are calculated in physics.ts and never see any of this. No browser code in here, the node checks load it.

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
/** Goes straight through zero and never past `lim`, without a corner. */
const soft = (v: number, lim: number) => lim * Math.tanh(v / lim);

let life = 1;
/** Setting „Schwebeunruhe“: 0 = still, 1 = as designed, 2 = double. */
export const setHoverLife = (v: number) => { life = clamp(v, 0, 2); };

/** What the air and the ground do to one pod right now: storm gusts 0..1, dirty air of a pod ahead 0..1, loose ground 0..1. */
export interface Air { gust: number; wake: number; rough: number }
export const stillAir = (): Air => ({ gust: 0, wake: 0, rough: 0.2 });

interface Vec { x: number; y: number; z: number }
/** The part of `PodState` this needs. */
export interface Flyer { pos: Vec; vel: Vec; yaw: number; grounded?: boolean; zeroG?: boolean; dead?: number }

/** The dirty air behind a pod reaches this far back and this far to each side (m). */
const WAKE = 30, WAKE_SIDE = 6;
/** Once per step: gust and ground for every pod, and whose wake it flies in. */
export function feedAir<P extends Flyer & { visual: { air: Air } | null }>(pods: P[], grip: (p: P) => number, gust: number) {
  for (const p of pods) {
    const a = p.visual?.air; if (!a) continue;
    const s = Math.sin(p.yaw), c = Math.cos(p.yaw); let wake = 0;
    for (const q of pods) {
      if (q === p || (q.dead ?? 0) > 0) continue;
      const dx = q.pos.x - p.pos.x, dz = q.pos.z - p.pos.z, ahead = dx * s + dz * c; if (ahead < 3 || ahead > WAKE) continue;
      const side = Math.abs(dx * c - dz * s); if (side > WAKE_SIDE || Math.abs(q.pos.y - p.pos.y) > 5) continue;
      wake = Math.max(wake, (1 - ahead / WAKE) * (1 - side / WAKE_SIDE) * Math.min(1, Math.hypot(q.vel.x, q.vel.z) / 70));
    }
    a.wake = wake; a.gust = clamp(gust, 0, 1); a.rough = clamp(1 - grip(p), 0, 1);
  }
}

/** Unevenness of the ground, about -1..1. Fixed to the place: the same spot shakes the same way on every lap and on every machine. */
export const unevenness = (x: number, z: number) =>
  0.42 * Math.sin(0.121 * x + 0.057 * z) + 0.3 * Math.sin(0.17 * z - 0.128 * x + 1.1) + 0.2 * Math.sin(0.31 * x + 0.21 * z + 2.3) + 0.17 * Math.sin(0.62 * z - 0.55 * x + 0.4);

export interface HoverPose { yL: number; yR: number; pitchL: number; pitchR: number; rollL: number; rollR: number; ckY: number; ckPitch: number; ckRoll: number }
/** Travel the picture may add: far less than the 0.68 m of air the physics keeps under every pod. */
export const HOVER_LIMIT = { y: 0.24, pitch: 0.055, roll: 0.085, ckY: 0.17, ckPitch: 0.045, ckRoll: 0.05 };

/** Springs as (rad/s)² and damping as 1/s: engine up and down, nose, bank. */
const LIFT = 209, LIFT_D = 7, NOSE = 332, NOSE_D = 9, BANK = 267, BANK_D = 8;
const HALF_W = 0.55, HALF_L = 1.6;

/** One pod. State of three bodies: left engine, right engine, cockpit. */
export class HoverPads {
  readonly pose: HoverPose = { yL: 0, yR: 0, pitchL: 0, pitchR: 0, rollL: 0, rollR: 0, ckY: 0, ckPitch: 0, ckRoll: 0 };
  /** height, its speed, nose, its speed, bank, its speed – per body */ private readonly s = [new Float64Array(6), new Float64Array(6), new Float64Array(6)];
  private last = -1; private vy = 0; private readonly nerve: number;
  /** `at`: where the bodies sit (x to the side, z ahead). `traction` = the racer's stat 0..1: heavy pods lie still, light ones are nervous. */
  constructor(private readonly at: [number, number][], traction: number, private readonly phase: number) { this.nerve = 1.45 - 0.85 * clamp((traction - 0.35) / 0.55, 0, 1); }

  step(t: number, me: Flyer, air: Air, thrust: number, boost: number, hpL: number, hpR: number): HoverPose {
    const fresh = this.last < 0 || t < this.last || t - this.last > 0.5, dt = fresh ? 0 : t - this.last; this.last = t;
    if (fresh) { for (const b of this.s) b.fill(0); this.vy = me.vel.y; }
    if (dt > 1e-6) this.run(t, dt, me, air, [hpL, hpR]);
    const [l, r, c] = this.s, o = this.pose, L = HOVER_LIMIT, k = life;
    // running shafts: a fine tremble on top, too fast for the springs
    const hum = (0.0018 + 0.0036 * thrust + 0.0052 * boost) * this.nerve, shake = (i: number) => hum * Math.sin(t * 61 + i * 1.3 + this.phase) * Math.sin(t * 47.3 + i * 2.7);
    o.yL = soft(l[0], L.y) * k + shake(0) * k; o.yR = soft(r[0], L.y) * k + shake(1) * k; o.pitchL = soft(l[2], L.pitch) * k; o.pitchR = soft(r[2], L.pitch) * k; o.rollL = soft(l[4], L.roll) * k; o.rollR = soft(r[4], L.roll) * k;
    o.ckY = soft(c[0], L.ckY) * k; o.ckPitch = soft(c[2], L.ckPitch) * k; o.ckRoll = soft(c[4], L.ckRoll) * k;
    return o;
  }

  private run(t: number, dt: number, me: Flyer, air: Air, hp: number[]) {
    const n = Math.min(24, Math.ceil(dt * 120)), h = dt / n, sy = Math.sin(me.yaw), cy = Math.cos(me.yaw), v = me.vel, go = Math.min(1, Math.hypot(v.x, v.z) / 75), N = this.nerve;
    const held = me.zeroG ? 0.3 : me.grounded === false ? 0.45 : 1, amp = me.zeroG ? 0 : N * (0.066 + 0.12 * air.rough) * go * (me.grounded === false ? 0.15 : 1);
    // the pod itself rises or drops: heavy engines are late, sag into their cushion and swing back
    // (a landing at 14 m/s presses them down 15 cm; the travel is limited where the pose is read, so a hard one looks hard and not broken)
    const late = -clamp((v.y - this.vy) * 0.16, -4, 4) / dt * N; this.vy = v.y;
    for (let k = 0; k < n; k++) {
      const back = dt - (k + 1) * h, now = t - back, X = me.pos.x - v.x * back, Z = me.pos.z - v.z * back;
      for (let b = 0; b < 3; b++) {
        const q = this.s[b], [ox, oz] = this.at[b], cx = X + cy * ox + sy * oz, cz = Z - sy * ox + cy * oz, seat = b === 2, P = now + this.phase + b * 1.9;
        let F = 0, nose = 0, bank = 0;
        for (let i = 0; i < 4; i++) {
          if (seat && i > 1) break; // the cockpit has two pads, one behind the other
          const dx = seat ? 0 : i & 1 ? HALF_W : -HALF_W, dz = (seat ? i : i >> 1) ? HALF_L : -HALF_L;
          const over = q[0] - q[2] * dz + q[4] * dx - unevenness(cx + cy * dx + sy * dz, cz - sy * dx + cy * dz) * amp;
          const f = -over * (over < 0 ? 1.5 : 0.85); // the air cushion pushes harder the more it is pressed together
          F += f; nose -= f * dz; bank += f * dx;
        }
        const pads = seat ? 2 : 4;
        let up = late, twist = 0, tip = 0;
        const storm = air.gust * N * Math.sin(P * 1.9) * Math.sin(P * 0.73 + b); up += 15 * storm; twist += 19 * air.gust * N * Math.sin(P * 1.31 + b * 0.8) * Math.sin(P * 0.57);
        const dirty = air.wake * N; up += 24 * dirty * (Math.sin(P * 31) + Math.sin(P * 19.3)) * 0.5; twist += 15 * dirty * Math.sin(P * 23); tip += 11 * dirty * Math.sin(P * 27.1);
        if (!seat) { // a dying engine drops out for a moment and catches itself again
          const ill = clamp((0.42 - hp[b]) / 0.42, 0, 1), miss = Math.max(0, Math.sin(P * 2.3) * Math.sin(P * 0.9)); up -= 46 * ill * miss ** 6; tip += 12 * ill * miss ** 6;
        } else { // the cockpit hangs between both engines and follows them late
          const l = this.s[0], r = this.s[1]; up += 60 * ((l[0] + r[0]) * 0.5 - q[0]); twist += 130 * ((r[0] - l[0]) * 0.12 + (l[4] + r[4]) * 0.2 - q[4]); tip += 40 * ((l[2] + r[2]) * 0.4 - q[2]);
        }
        const soft_ = seat ? 0.45 : 1, damp = seat ? 0.62 : 1;
        q[1] += (LIFT * soft_ * held * F / pads - LIFT_D * damp * q[1] + up) * h; q[0] = clamp(q[0] + q[1] * h, -0.6, 0.6);
        q[3] += (NOSE * soft_ * held * nose / (pads * HALF_L * HALF_L) - NOSE_D * damp * q[3] + tip) * h; q[2] = clamp(q[2] + q[3] * h, -0.2, 0.2);
        q[5] += ((seat ? 0 : BANK * held * bank / (pads * HALF_W * HALF_W)) - BANK_D * damp * q[5] + twist) * h; q[4] = clamp(q[4] + q[5] * h, -0.3, 0.3);
      }
    }
  }
}
