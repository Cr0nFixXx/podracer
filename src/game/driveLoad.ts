// Presentation only. A positive steering input turns toward -X; the +X
// engine does more work. The mixer and renderer use the same convention.
export function thrustShift(steer: number, throttle: number, boost: number, brake = 0, roll = 0) {
  const demand = Math.min(1, 0.84 * Math.max(0, throttle) + 0.36 * Math.max(0, boost));
  const level = demand * (1 - 0.76 * Math.min(1, Math.max(0, brake))) * Math.max(0, 1 - 1.15 * Math.abs(roll));
  return Math.max(-1, Math.min(1, steer)) * level;
}

export function bankLoad(side: number, shift: number) {
  return 1 + (side < 0 ? -0.27 : 0.27) * shift;
}