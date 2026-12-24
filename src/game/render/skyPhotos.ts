// ===== The photographic sky on the dome and in the reflections (plan step 1F) =====
// Two pictures at most are on the dome; a change of hour or weather cross-fades them. Each is turned so that ITS sun stands where the
// light comes from. Stored as b = x / (x + 4) with the sRGB curve: the GPU undoes the curve, `decode` the rest (0 … 262).
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { SKIES, SKY_CROP, type SkyName, type SkyPart } from '../skies';
import amber from '../../assets/sky/amber.webp';
import ash_day from '../../assets/sky/ash_day.webp';
import ash_dusk from '../../assets/sky/ash_dusk.webp';
import cumulus from '../../assets/sky/cumulus.webp';
import dry_dawn from '../../assets/sky/dry_dawn.webp';
import dry_day from '../../assets/sky/dry_day.webp';
import dry_dusk from '../../assets/sky/dry_dusk.webp';
import frost_dawn from '../../assets/sky/frost_dawn.webp';
import frost_dusk from '../../assets/sky/frost_dusk.webp';
import gold from '../../assets/sky/gold.webp';
import haze from '../../assets/sky/haze.webp';
import mist from '../../assets/sky/mist.webp';
import murk from '../../assets/sky/murk.webp';
import night_ash from '../../assets/sky/night_ash.webp';
import night_blue from '../../assets/sky/night_blue.webp';
import night_clear from '../../assets/sky/night_clear.webp';
import night_moon from '../../assets/sky/night_moon.webp';
import night_rise from '../../assets/sky/night_rise.webp';
import overcast from '../../assets/sky/overcast.webp';
import sea_day from '../../assets/sky/sea_day.webp';
import sea_dusk from '../../assets/sky/sea_dusk.webp';
import snow_dawn from '../../assets/sky/snow_dawn.webp';
import snow_day from '../../assets/sky/snow_day.webp';
import snow_dusk from '../../assets/sky/snow_dusk.webp';
import soil from '../../assets/sky/soil.webp';
import sulphur from '../../assets/sky/sulphur.webp';
import violet from '../../assets/sky/violet.webp';

const URLS: Record<SkyName, string> = {
  amber, ash_day, ash_dusk, cumulus, dry_dawn, dry_day, dry_dusk, frost_dawn, frost_dusk, gold, haze, mist, murk, night_ash, night_blue, night_clear, night_moon, night_rise,
  overcast, sea_day, sea_dusk, snow_dawn, snow_day, snow_dusk, soil, sulphur, violet,
};
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { asin, atan, clamp, dot, float, max, mix, smoothstep, texture, uniform, vec2, vec3 } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

/** Brightest value a reflection may pick up from the picture (times its mean): the sun itself is the directional light, not the sky. */
const ENV_CAP = 5;
/** Seconds a picture takes to appear when a third one replaces it in the middle of a fade. */
const SWAP = 2.5;

async function photo(name: SkyName, width: number): Promise<THREE.Texture> {
  const image = new Image(); image.src = URLS[name]; await image.decode();
  let src: HTMLImageElement | HTMLCanvasElement = image;
  if (width < image.naturalWidth) { const c = document.createElement('canvas'); c.width = width; c.height = Math.round(image.naturalHeight * width / image.naturalWidth); const x = c.getContext('2d')!; x.imageSmoothingQuality = 'high'; x.drawImage(image, 0, 0, c.width, c.height); src = c; }
  const t = new THREE.Texture(src); t.name = `sky:${name}`; t.colorSpace = THREE.SRGBColorSpace; t.flipY = false;
  t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}
interface Slot { node: N; gain: { value: THREE.Vector3 }; turn: { value: number }; hor: { value: THREE.Vector3 }; name: SkyName | null }

export class SkyPhotos {
  private readonly maps = new Map<SkyName, THREE.Texture>(); private readonly slots: Slot[]; private readonly fade = uniform(0);
  /** radiance of the ground seen from above: what metal and water mirror below the horizon */ readonly ground = uniform(new THREE.Color(0.2, 0.17, 0.13));
  /** colour of the air at the horizon, for the haze */ readonly horizon = new THREE.Color();
  /** rises with every visible change: the reflections are baked again */ version = 0;
  private constructor(maps: Map<SkyName, THREE.Texture>) {
    this.maps = maps; const first = maps.values().next().value!;
    this.slots = [0, 1].map(() => ({ node: texture(first), gain: uniform(new THREE.Vector3(1, 1, 1)), turn: uniform(0), hor: uniform(new THREE.Vector3()), name: null }));
  }
  /** Loads every picture a race can reach. A broken file leaves the procedural sky in place. */
  static async load(names: SkyName[], width: number): Promise<SkyPhotos | undefined> {
    try { return new SkyPhotos(new Map(await Promise.all([...new Set(names)].map(async n => [n, await photo(n, width)] as const)))); }
    catch (error) { console.warn('Racer: using the procedural sky', error); return undefined; }
  }

  private set(slot: Slot, p: SkyPart) {
    const s = SKIES[p.name];
    if (slot.name !== p.name) { slot.name = p.name; slot.node.value = this.maps.get(p.name)!; this.version++; }
    slot.gain.value.set(p.gain[0], p.gain[1], p.gain[2]); slot.hor.value.set(s.hor[0] * p.gain[0], s.hor[1] * p.gain[1], s.hor[2] * p.gain[2]);
    // (azimuth of the light in the plane x/z: 90° - az; a picture without a sun keeps its own north)
    slot.turn.value = ((s.sun?.[0] ?? 0) - 90 + p.az) / 360;
  }
  /** The parts of the timeline -> the two slots. A picture stays in its slot as long as it is wanted; a newcomer in the middle of a fade starts from nothing. */
  update(parts: SkyPart[], dt: number) {
    const [a, b] = this.slots, want = parts.filter(p => this.maps.has(p.name)).sort((x, y) => y.w - x.w).slice(0, 2); if (!want.length) return;
    if (!a.name) { this.set(a, want[0]); if (want[1]) this.set(b, want[1]); this.fade.value = want[1] ? want[1].w / (want[0].w + want[1].w) : 0; }
    else {
      for (const p of want) if (p.name !== a.name && p.name !== b.name) { const gone = !want.some(q => q.name === a.name), slot = gone ? a : b; this.set(slot, p); this.fade.value = gone ? 1 : 0; }
      const pa = want.find(p => p.name === a.name), pb = want.find(p => p.name === b.name); if (pa) this.set(a, pa); if (pb) this.set(b, pb);
      const goal = (pb?.w ?? 0) / Math.max(1e-4, (pa?.w ?? 0) + (pb?.w ?? 0)), step = dt > 0 ? dt / SWAP : 1, f = this.fade.value as number;
      this.fade.value = f + Math.max(-step, Math.min(step, goal - f));
    }
    const h0 = a.hor.value, h1 = b.name ? b.hor.value : h0, f = this.fade.value as number; this.horizon.setRGB(h0.x + (h1.x - h0.x) * f, h0.y + (h1.y - h0.y) * f, h0.z + (h1.z - h0.z) * f, THREE.LinearSRGBColorSpace);
  }
  /** Sum of everything a bake depends on: compare two of them to see whether the reflections are out of date. */
  state(): number[] { const [a, b] = this.slots, f = this.fade.value as number; return [this.version, f * 4, ...[a, b].flatMap((s, i) => { const k = i ? f : 1 - f; return [s.gain.value.x * k, s.gain.value.y * k, s.gain.value.z * k]; }), this.ground.value.r, this.ground.value.g]; }

  /** Radiance of the sky in direction `d`. `env` = for the reflections: no sun disc, and the ground of the world below the horizon. */
  colour(d: N, env = false, level: N = float(env ? 2 : 0)): N {
    const az = atan(d.z, d.x).div(2 * Math.PI).add(0.5), v = float(0.5).sub(asin(clamp(d.y, -1, 1)).div(Math.PI)).div(SKY_CROP);
    const one = (s: Slot) => {
      const b = s.node.sample(vec2(az.add(s.turn), clamp(v, 0.001, 0.94))).level(level).rgb, x = b.mul(4).div(max(b.oneMinus(), 0.0152));
      return (env ? x.mul(clamp(float(ENV_CAP * 0.55).div(max(dot(x, vec3(0.2126, 0.7152, 0.0722)), 1e-3)), 0, 1)) : x).mul(s.gain);
    };
    const sky = mix(one(this.slots[0]), one(this.slots[1]), this.fade);
    return env ? mix(vec3(this.ground), sky, smoothstep(-0.05, 0.015, d.y)) : sky;
  }
  dispose() { for (const t of this.maps.values()) t.dispose(); this.maps.clear(); }
}
