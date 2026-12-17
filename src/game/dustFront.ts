import { Color, Vector3 } from 'three';
import type { Particles } from './particles';
import { mulberry32, roadClimb, type Path } from './trackBuilder';
import { SURF } from './surfaces';
import { bedHeight } from './roadBed';

/** A gust starts at a banked patch of road, not at the eye. Once released,
 * the existing soft-particle pool moves the grains independently of the camera. */
export class DustFront {
  private readonly random: () => number;
  private delay = 0.36;
  private pos = new Vector3();
  private velocity = new Vector3();
  private sunlit = new Color();

  constructor(seed: number) { this.random = mulberry32(seed); }

  step(dt: number, path: Path, idx: number, wind: Vector3, strength: number, pulse: number, pool: Particles, color: Color) {
    if (dt <= 0 || strength < 0.055 || pool.amount <= 0) return;
    const drive = strength * (0.42 + 0.58 * pulse);
    this.delay -= Math.min(dt, 0.1) * (0.36 + 0.94 * drive);
    if (this.delay > 0) return;
    const rand = this.random, samples = path.samples;
    // Pick one source, occasionally a second closely following eddy, then a lull.
    this.delay += rand() < 0.22 ? 0.34 + 0.25 * rand() : 1.14 + 1.87 * rand();
    const k = idx + 28 + Math.floor(rand() * 44);
    const station = path.closed ? k % samples.length : k, s = samples[station];
    if (!s || s.roof || s.tun || s.lake || s.bridge || s.gap || s.ramp || s.zeroG || s.underpass) return;
    if (s.surf !== SURF.sand && s.surf !== SURF.dunes && s.surf !== SURF.ash && s.surf !== SURF.beach) return;

    const cross = wind.x * s.rx + wind.z * s.rz;
    const origin = (-0.52 * cross + (rand() - 0.5) * 0.45) * s.hw;
    const scale = 0.62 + rand() * 0.7, flow = (5 + 14 * drive) * scale;
    const roll = rand() * Math.PI * 2;
    this.sunlit.copy(color).multiplyScalar(1.32);
    const count = Math.round((6 + 9 * drive) * Math.min(1.2, pool.amount));
    const climb = roadClimb(path, station, s.tx, s.tz);
    for (let i = 0; i < count; i++) {
      const t = rand(), lane = origin + (t - 0.5) * Math.min(0.44 * s.hw, 15);
      const along = (rand() - 0.5) * 6 + 2.7 * Math.sin(roll + 4 * t);
      const curl = Math.sin(roll + 5.9 * t);
      const height = s.y - lane * s.bank + along * climb + 0.2 * (1 - (lane / s.hw) ** 2);
      this.pos.set(s.x + s.rx * lane + s.tx * along, height + 0.16 + t * t * 1.08, s.z + s.rz * lane + s.tz * along);
      this.pos.y += bedHeight(s, this.pos.x, this.pos.z, lane);
      const speed = flow * (0.72 + 0.53 * t), spread = 1.74 * scale * curl;
      const vx = wind.x * speed - wind.z * spread, vz = wind.z * speed + wind.x * spread;
      const slope = climb * (s.tx * vx + s.tz * vz) - s.bank * (s.rx * vx + s.rz * vz);
      const lift = 0.23 + t * t * (1.35 + 2.4 * drive);
      this.velocity.set(vx, slope + lift, vz);
      const life = 0.89 + 1.04 * t + rand() * 0.46;
      const size = scale * (1.45 + 2.7 * rand());
      pool.alpha.spawn(this.pos, this.velocity, life, size * 0.48, size * (1.57 + t), color, this.sunlit,
        (0.048 + 0.117 * drive) * (1 - t * 0.43), 0.31 + 0.38 * rand(), lift * 0.68, 1);
    }
  }
}