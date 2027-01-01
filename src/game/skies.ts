// ===== Photographic skies: which picture belongs to which world, hour and weather (plan step 1F) =====
// Data only – no three.js, no DOM: the timeline (environment.ts) and the node tests read it too. The pictures come from tools/photos/sky.mjs.
import INDEX from '../assets/sky/index.json';

type RGB = [number, number, number];
export type SkyName = keyof typeof INDEX;
/** `sun`: azimuth and elevation of the photographed sun in degrees, null = hidden. Colours are linear, the mean of the upper half has luminance 0.55. */
export interface SkyInfo { id: string; sun: [number, number] | null; mean: RGB; hor: RGB; zen: RGB; /** 0 … 1: how strongly drifting clouds break the sun up; 0 = clear, or no sun to be seen */ clouds: number }
export const SKIES = INDEX as unknown as Record<SkyName, SkyInfo>;
/** luminance every picture was brought to */ export const SKY_MEAN = 0.55;
/** part of the full height that is stored: zenith down to 5.6° below the horizon */ export const SKY_CROP = 0.53125;

type Hour = 'auto' | 'dawn' | 'day' | 'dusk' | 'night'; type Wx = 'clear' | 'rain' | 'storm' | 'snow' | 'dust' | 'fog';
/** From PLAN.WORLDS.md. A weather entry wins over the hour once the weather is strong. Oovo IV has no air: its star field stays procedural. */
const PLAN: Record<string, Record<Hour, SkyName> & Partial<Record<Wx, SkyName>>> = {
  desert: { auto: 'dry_day', dawn: 'dry_dawn', day: 'dry_day', dusk: 'dry_dusk', night: 'night_clear', dust: 'haze' },
  mesa: { auto: 'gold', dawn: 'dry_dawn', day: 'dry_day', dusk: 'violet', night: 'night_clear', dust: 'haze' },
  ice: { auto: 'dry_day', dawn: 'snow_dawn', day: 'dry_day', /* (the plan asks for clear mountain air; the photograph of a snow field it names is veiled in cloud) */ dusk: 'snow_dusk', night: 'night_moon', snow: 'overcast', fog: 'overcast' },
  malastare: { auto: 'soil', dawn: 'sulphur', day: 'soil', dusk: 'sulphur', night: 'night_blue', rain: 'murk', storm: 'murk' },
  lava: { auto: 'ash_day', dawn: 'ash_dusk', day: 'ash_day', dusk: 'ash_dusk', night: 'night_ash', dust: 'soil' },
  jungle: { auto: 'cumulus', dawn: 'mist', day: 'cumulus', dusk: 'amber', night: 'night_rise', rain: 'murk', storm: 'murk', fog: 'mist' },
  aquilaris: { auto: 'sea_day', dawn: 'sea_dusk', day: 'sea_day', dusk: 'sea_dusk', night: 'night_rise', rain: 'overcast', storm: 'murk', fog: 'haze' },
  crystal: { auto: 'gold', dawn: 'frost_dawn', day: 'dry_day', dusk: 'frost_dusk', night: 'night_clear', snow: 'overcast', fog: 'overcast' }, // (2027-01-01: a low sun in cold blue. Under the closed cloud of `snow_dawn` ice had neither light nor shadow)
};
/** Strength (0..1) from which the weather brings its own sky. */
const STRONG = 0.5;
/** Clouds of the pictures on the dome, by weight. */
export const cloudsOf = (parts: SkyPart[]) => parts.reduce((a, p) => a + p.w * SKIES[p.name].clouds, 0);
export const hasSkies = (world: string) => world in PLAN;
export function skyFor(world: string, hour: Hour, wx: Wx, strength: number): SkyName | null {
  const p = PLAN[world]; if (!p) return null;
  return (strength >= STRONG && p[wx]) || p[hour];
}

/** One picture on the dome: weight, gain per channel (brightness of the hour and a touch of the world's colour), azimuth of the light (degrees). */
export interface SkyPart { name: SkyName; w: number; gain: RGB; az: number }
const lum = (c: RGB) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
/** Brings a picture to the brightness `level` of the hour. `cast` (0..1) = how far its hue follows the world: air full of sand or methane has a colour of its own. */
export function skyGain(name: SkyName, level: number, colour: RGB, cast: number): RGB {
  const m = SKIES[name].mean, a = Math.max(1e-4, lum(colour)), b = lum(m);
  const t = m.map((v, i) => Math.pow(Math.max(0.02, colour[i] / a) / Math.max(0.02, v / b), cast)) as RGB, k = lum([m[0] * t[0], m[1] * t[1], m[2] * t[2]]);
  return t.map(v => v * level / k) as RGB;
}
/** Adds a part; the same picture under two states becomes one part with averaged values. */
export function addSky(list: SkyPart[], p: SkyPart) {
  if (p.w < 1e-4) return;
  const q = list.find(v => v.name === p.name); if (!q) { list.push({ ...p, gain: [...p.gain] }); return; }
  const k = p.w / (q.w + p.w); q.w += p.w; q.az += (p.az - q.az) * k; for (let i = 0; i < 3; i++) q.gain[i] += (p.gain[i] - q.gain[i]) * k;
}
