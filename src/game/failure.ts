export const BOOST_TRIP = 20;
export const BOOST_RECOVERY = 35;
export const SMOKE_START = 74;

/** Pressure safety latch. Hysteresis prevents chatter as a hot motor is patched. */
export function boostFault(latched: boolean, left: number, right: number) {
  return Math.min(left, right) < (latched ? BOOST_RECOVERY : BOOST_TRIP);
}

/** One reservoir per outlet: damage takes a moment to burn oil and even a
 * repaired drive leaves its last few puffs behind as the manifold clears. */
export class EngineSmoke {
  level = 0;
  private carry = 0;

  step(health: number, failed: boolean, dt: number) {
    const wear = Math.min(1, Math.max(0, (SMOKE_START - health) / 64));
    const target = failed ? 1 : wear * (0.35 + 0.65 * wear);
    const rate = target > this.level ? 2.7 : 1.35;
    this.level += (target - this.level) * -Math.expm1(-rate * Math.max(0, dt));
    if (!target && this.level < 0.001) { this.level = 0; this.carry = 0; }
    return this.level;
  }

  count(dt: number, speed: number, density: number) {
    if (!this.level || !density) return 0;
    const rate = (9 + 39 * Math.min(1, speed / 135)) * Math.sqrt(this.level);
    this.carry += rate * Math.min(dt, 0.1) * density;
    const n = Math.floor(this.carry);
    this.carry -= n;
    return Math.min(6, n);
  }
}