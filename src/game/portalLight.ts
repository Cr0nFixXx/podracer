import { hallOf } from './courses/moonPlan';
import type { Vector3 } from 'three';
import { DS, nearestOnPath, TUNNEL_SHOULDER, tunnelCeiling, type Path } from './trackBuilder';

/** Time constant of the lens and the shaft meter. A gap between two roof
 * ribs must not turn the glare of the whole sun on for one frame. */
export function adaptLight(previous: number, next: number, dt: number) {
  return previous + (next - previous) * -Math.expm1(-8 * Math.min(0.1, Math.max(0, dt)));
}

/** The pilot can leave the tunnel 30 m before the camera. Don't release
 * the camera from its ceiling constraint when only the pilot has exited. */
export function clampChase(path: Path, guess: number, eye: Vector3, upper: boolean) {
  if (upper) return;
  const s = path.samples[nearestOnPath(path, eye.x, eye.z, guess, 18, 18)];
  if (!s?.roof) return;
  // A racer leaving the upper deck has already lost its `upper` flag, but
  // the following camera must never be pulled down through the roof.
  if (!path.samples[guess]?.roof && eye.y > s.y + s.ramp + s.roof + 4) return;
  let lat = (eye.x - s.x) * s.rx + (eye.z - s.z) * s.rz;
  const lim = (s.hw + TUNNEL_SHOULDER + (s.caveW ?? 0)) * 0.9;
  if (Math.abs(lat) > lim) {
    const correction = Math.sign(lat) * lim - lat;
    eye.x += s.rx * correction; eye.z += s.rz * correction; lat += correction;
  }
  eye.y = Math.min(eye.y, s.y + s.ramp - lat * s.bank + tunnelCeiling(s, lat) - 1.4);
}

/** Fraction of the nearby air column sheltered by a vault. A triangular
 * kernel straddles both portals and interpolates along the racing line.
 * Rain cover remains independent: this is the camera's air, not the pod's. */
export function cameraShelter(path: Path, guess: number, eye: Vector3, upper = false) {
  if (upper) return 0;
  const cells = path.samples, n = cells.length;
  const idx = nearestOnPath(path, eye.x, eye.z, guess, 22, 22);
  const center = cells[idx];
  const along = ((eye.x - center.x) * center.tx + (eye.z - center.z) * center.tz) / DS;
  if (Math.abs(along) > 3) return 0; // detached TV or intro camera
  const width = 15;
  let total = 0;
  for (let i = -width; i <= width; i++) {
    const k = idx + i, s = cells[path.closed ? (k+n)%n : k];
    // (a hall of the station on the moon is as good as a tunnel, its roof is only higher: courses/moonHall.ts)
    const hall = hallOf(s); if (hall) { if (Math.abs((eye.x - s.x) * s.rx + (eye.z - s.z) * s.rz - hall.mid) < hall.half && eye.y - s.y > -5 && eye.y - s.y < hall.high) total += 0.72 * Math.max(0, width - Math.abs(i - along)); continue; }
    if (!s?.roof || s.zeroG) continue;
    const lat = (eye.x - s.x) * s.rx + (eye.z - s.z) * s.rz;
    if (Math.abs(lat) > s.hw + TUNNEL_SHOULDER + (s.caveW ?? 0)) continue;
    const h = eye.y - s.y - s.ramp + lat * s.bank;
    if (h < -5 || h > tunnelCeiling(s, lat)) continue;
    total += Math.max(0, width - Math.abs(i - along));
  }
  return Math.min(1, total / (width * width));
}