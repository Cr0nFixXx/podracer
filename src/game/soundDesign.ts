import type { EngineStyle, PodDef } from './data';
import { podLayout } from './podLayouts';

export const unit = (x: number) => Math.max(0, Math.min(1, x));

export const TEST_SECONDS = 4.2;
export type TestStandClock = { current: (() => number) | null };

/** Audio automation samples this in advance; the showroom samples it at draw time. */
export function testStand(seconds: number) {
  const rev = unit((seconds - 0.42) / 1.54) * unit((3.91 - seconds) / 0.98);
  const pressure = unit((seconds - 1.96) * 3.3) * unit((3.08 - seconds) * 4);
  return { speed: 111 * rev, throttle: Math.sqrt(rev), pressure };
}

// Idle, shaft range, pulsation, compressor and electrical field. A shared
// motor family still has its own gearbox, intakes and number of working banks.
const DRIVES: Record<EngineStyle, [number, number, number, number, number]> = {
  turbine:    [46, 96, 0.23, 0.70, 0.12],
  long:       [52, 93, 0.16, 0.72, 0.47],
  split:      [38, 95, 0.69, 0.45, 0.18],
  heavy:      [34, 76, 0.86, 0.15, 0.09],
  needle:     [60,109, 0.12, 0.85, 0.33],
  quad:       [48,121, 0.61, 0.59, 0.27],
  ring:       [47,102, 0.62, 0.35, 0.45],
  blade:      [56,103, 0.37, 0.62, 0.26],
  rotor:      [39, 68, 0.94, 0.29, 0.05],
  hoop:       [55,102, 0.10, 0.44, 0.82],
  slab:       [36, 84, 0.56, 0.44, 0.35],
  cage:       [50,108, 0.18, 0.31, 0.93],
  sunburst:   [47,106, 0.36, 0.80, 0.26],
  talon:      [51, 97, 0.26, 0.45, 0.78],
  compressor: [43,104, 0.32, 0.94, 0.13],
  scythe:     [59,112, 0.09, 0.59, 0.76],
  stack:      [32, 81, 0.82, 0.38, 0.13],
  cryofan:    [53,105, 0.21, 0.91, 0.53],
  triad:      [49,117, 0.27, 0.58, 0.86],
  gyre:       [40, 90, 0.97, 0.25, 0.16],
  vortex:     [46,115, 0.42, 1.00, 0.32], // twin 28-blade compressors
  carapace:   [31, 71, 1.00, 0.19, 0.08], // short radial pump under armour
  induction:  [64,126, 0.07, 0.38, 1.00], // two open field windings
};

export interface DriveVoice {
  idle: number; range: number; pulse: number; whistle: number; field: number;
  blades: number; spread: number; spool: number;
}

const voices = new WeakMap<PodDef, DriveVoice>();
export function driveVoice(pod: PodDef): DriveVoice {
  const cached = voices.get(pod);
  if (cached) return cached;
  const { engines } = podLayout(pod);
  const { R, L, blades, style } = engines[0].spec;
  const [idle, range, pulse, whistle, field] = DRIVES[style];
  const voice = {
    idle: idle + 4 * (1 - R), range: range * (0.85 + 0.2 * pod.stats.accel),
    pulse, whistle, field, blades, spread: 0.006 + 0.002 * engines.length + 0.011 * field,
    spool: 0.027 + 0.041 * R + 0.004 * L,
  };
  voices.set(pod, voice);
  return voice;
}

export function exhaustNote(v: DriveVoice, speed: number, throttle: number, thrust: number) {
  return v.idle + v.range * (0.71 * Math.sqrt(unit(speed / 145)) + 0.29 * unit(throttle) + 0.27 * unit(thrust));
}

export const bankPower = (hp: number) => Math.sqrt(unit(hp / 100));
export const doppler = (closing: number) => 343 / (343 - Math.max(-80, Math.min(78, closing)));

// Project against the current camera's +X axis, not the racer's local X.
export function panAt(x: number, z: number, rightX: number, rightZ: number) {
  return 0.92 * (x * rightX + z * rightZ) / Math.max(4, Math.hypot(x, z));
}

/** Positive on approach. Differencing nearest distances spikes when that rival changes. */
export function closingSpeed(x: number, z: number, vx: number, vz: number) {
  const distance = Math.hypot(x, z);
  return distance < 0.01 ? 0 : -(x * vx + z * vz) / distance;
}

export function shotLevel(energy: number, distance = 0) {
  return Math.sqrt(unit(energy / 60)) * unit(1 - distance / 150) ** 1.45;
}

const WASH = {
  metal: { hz: 730, gain: 0.065, q: 2.6 }, rock: { hz: 392, gain: 0.079, q: 0.8 },
  sand: { hz: 1250, gain: 0.091, q: 0.48 }, powder: { hz: 685, gain: 0.084, q: 0.32 },
  ice: { hz: 2840, gain: 0.059, q: 3.3 }, water: { hz: 1870, gain: 0.157, q: 0.52 },
  mud: { hz: 540, gain: 0.14, q: 0.83 }, lava: { hz: 180, gain: 0.24, q: 0.43 },
  methane: { hz: 2230, gain: 0.126, q: 1.28 }, crystal: { hz: 1880, gain: 0.082, q: 5 },
};
export function groundVoice(id: string) {
  switch (id) {
    case 'deck': case 'road': return WASH.metal;
    case 'ice': case 'icelake': return WASH.ice;
    case 'snow': case 'powder': case 'regolith': return WASH.powder;
    case 'sand': case 'beach': case 'dunes': case 'ash': return WASH.sand;
    case 'mud': case 'swamp': return WASH.mud;
    case 'reef': case 'water': case 'mirror': return WASH.water;
    case 'methane': return WASH.methane;
    case 'lavalake': case 'crust': return WASH.lava;
    case 'crystal': return WASH.crystal;
    default: return WASH.rock;
  }
}