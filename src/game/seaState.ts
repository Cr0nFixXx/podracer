/** Weather at the free surface. A squall moves the film immediately, but the
 * gravity waves it raised take longer to die away. Shared by all views. */
export const WIND_DIR: [number, number] = [0.936, 0.352];
export interface WindForcing { wind: number; rain: number }
const sat = (v: number) => Math.min(1, Math.max(0, v));

export class SeaState implements WindForcing {
  wind = 0;
  rain = 0;
  swell = 0;
  travel = 0;
  private started = false;

  update(dt: number, wind: number, rain: number, gust: number) {
    const target = sat(wind * (0.86 + 0.42*gust) + 0.11*rain);
    const approach = (v: number, to: number, rate: number) =>
      this.started ? to + (v - to)*Math.exp(-rate*dt) : to;
    this.wind = approach(this.wind, target, 3.74);
    this.rain = approach(this.rain, sat(rain), 5.2);
    // Leave calm water alone, but let a sustained squall build a taller sea.
    const height = 0.578 + 0.933*target + 0.24*target*target + 0.88*sat((target - 0.55)/0.45)**2;
    this.swell = approach(this.swell, height, height > this.swell ? 0.55 : 0.28);
    this.travel += (0.36 + 1.84*this.wind)*dt;
    this.started = true;
  }
}

/** Relative repulsor pressure. The raised bank in a turn leaves a weaker
 * track. An engine idling over a lake still supports the craft's weight. */
export function bankPressure(speed: number, clearance: number, boost: number) {
  return (0.41 + 0.59*sat(speed/99)) * sat((2.4-clearance)/2) * (1 + 0.15*boost);
}