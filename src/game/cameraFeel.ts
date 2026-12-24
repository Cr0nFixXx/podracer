// ===== What the camera feels (plan step 1M) =====
// Speed, bumps, hits, gusts and the kick of the boost move the view – as smooth noise, not as a new random place in every frame. Each cause
// has its own strength and its own frequency, so a hit differs from a rough road. The head in the cockpit and the camera behind the pod
// hang on springs. Pure numbers (no three.js): one object per view, tested in tools/ci/unit.ts. Every amount can be set to 0.

const hash = (n: number) => { let t = Math.imul((n | 0) ^ 0x9e3779b9, 0x85ebca6b); t ^= t >>> 13; t = Math.imul(t, 0xc2b2ae35); return ((t ^ (t >>> 16)) >>> 0) / 2147483648 - 1; };
/** Smooth noise -1 … 1, `t` in periods. */
export function wander(t: number, seed: number) { const i = Math.floor(t), f = t - i, s = f * f * f * (f * (f * 6 - 15) + 10); return hash(i * 73 + seed * 7919) * (1 - s) + hash((i + 1) * 73 + seed * 7919) * s; }

/** causes: metres of travel at full strength, frequency (Hz) */
const HIT = [0.4, 13], ROAD = [0.022, 21], BOOST = [0.026, 29], GUST = [0.13, 0.9], BUMP = [0.1, 7] as const;
/** the most the view may turn (rad): roll by shaking, the head to the side, the head forward and back */
const SHAKE_ROLL = 0.011, HEAD_ROLL = 0.05, HEAD_NOD = 0.032;
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);

export interface FeelInput { /** m/s along the ground */ speed: number; /** 0 … 1 */ boost: number; /** decaying shock of the pod, 0 … 1 */ shock: number; /** 0 … 1 */ gust: number; /** m/s up */ vy: number; grounded: boolean; /** rad/s */ yawRate: number }

export class CameraFeel {
  /** offsets of the outer cameras (m) and their roll (rad) */ x = 0; y = 0; roll = 0;
  /** the camera falls back when the pod pulls away and closes up when it brakes (m) */ lag = 0;
  /** head of the pilot: roll and nod (rad) */ headRoll = 0; headNod = 0;
  private t = 0; private bump = 0; private lastV = 0; private lastVy = 0; private vRoll = 0; private vNod = 0; private vLag = 0; private first = true;
  reset() { this.first = true; this.bump = this.lag = this.headRoll = this.headNod = this.vRoll = this.vNod = this.vLag = 0; }

  /** `shake` and `tilt`: the player's settings, 0 = still */
  update(dt: number, q: FeelInput, shake: number, tilt: number) {
    dt = clamp(dt, 0, 0.1); if (this.first || dt <= 0) { this.lastV = q.speed; this.lastVy = q.vy; this.first = false; }
    this.t += dt; const k = dt > 0 ? 1 / dt : 0, along = clamp((q.speed - this.lastV) * k, -70, 70), side = clamp(q.yawRate * q.speed, -90, 90), up = Math.abs(q.vy - this.lastVy) * k; this.lastV = q.speed; this.lastVy = q.vy;
    this.bump = Math.max(this.bump * Math.exp(-6 * dt), q.grounded ? clamp((up - 25) / 160, 0, 1) : 0);
    const shock = q.shock * q.shock, road = Math.min(1, q.speed / 180), of = (seed: number) =>
      HIT[0] * shock * wander(this.t * HIT[1], seed) + ROAD[0] * road * wander(this.t * ROAD[1], seed + 1) + BOOST[0] * q.boost * wander(this.t * BOOST[1], seed + 2) + GUST[0] * q.gust * wander(this.t * GUST[1], seed + 3) + BUMP[0] * this.bump * wander(this.t * BUMP[1], seed + 4);
    this.x = of(1) * shake; this.y = of(11) * shake;
    this.roll = clamp((shock * wander(this.t * 9, 21) + 0.35 * this.bump * wander(this.t * 6, 22) + 0.3 * q.gust * wander(this.t * 0.7, 23)) * SHAKE_ROLL, -SHAKE_ROLL, SHAKE_ROLL) * shake;
    // springs, in steps short enough for slow pictures
    for (let left = dt; left > 1e-6;) {
      const h = Math.min(left, 1 / 120); left -= h; const spring = (x: number, v: number, goal: number, w: number, damp: number): [number, number] => { v += ((goal - x) * w * w - 2 * damp * w * v) * h; return [x + v * h, v]; };
      [this.headRoll, this.vRoll] = spring(this.headRoll, this.vRoll, clamp(side / 60, -1, 1) * HEAD_ROLL * tilt, 9, 0.75);
      [this.headNod, this.vNod] = spring(this.headNod, this.vNod, clamp(-along / 45, -1, 1) * HEAD_NOD * tilt, 10, 0.7);
      [this.lag, this.vLag] = spring(this.lag, this.vLag, clamp(along / 45, -0.8, 1) * 1.1 * tilt, 5, 0.9);
    }
  }
}
