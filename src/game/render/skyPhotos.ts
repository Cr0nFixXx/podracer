// ===== The photographic sky on the dome and in the reflections (plan step 1F) =====
// Two pictures at most are on the dome; a change of hour or weather cross-fades them. Each is turned so that ITS sun stands where the
// light comes from. Stored as b = x / (x + 4) with the sRGB curve: the GPU undoes the curve, `decode` the rest (0 … 262).
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { hazeLevel } from '../atmosphere';
import { SKIES, SKY_CROP, type SkyName, type SkyPart } from '../skies';
import { SmokeDeck } from './smokeDeck';
import { TO_SUN } from './surface';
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
import snow_dusk from '../../assets/sky/snow_dusk.webp';
import soil from '../../assets/sky/soil.webp';
import sulphur from '../../assets/sky/sulphur.webp';
import violet from '../../assets/sky/violet.webp';
import { uniform } from './shared';

const URLS: Record<SkyName, string> = {
  amber, ash_day, ash_dusk, cumulus, dry_dawn, dry_day, dry_dusk, frost_dawn, frost_dusk, gold, haze, mist, murk, night_ash, night_blue, night_clear, night_moon, night_rise,
  overcast, sea_day, sea_dusk, snow_dawn, snow_dusk, soil, sulphur, violet,
};
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { asin, atan, attribute, cameraPosition, clamp, dot, exp, float, length, max, mix, normalWorldGeometry, normalize, positionWorld, smoothstep, texture, vec2, vec3 } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

/** Brightest value a reflection may pick up from the picture (times its mean): the sun itself is the directional light, not the sky. */
const ENV_CAP = 5;
/** Seconds a picture takes to appear when a third one replaces it in the middle of a fade. */
const SWAP = 2.5;

/** Smoke in front of a photograph (plan step 2N): what is blue in it turns to this grey, what is warm stays. `least` = how much of it lies over everything. */
export interface Smoke { grey: [number, number, number]; least: number }
export const SMOKE: Record<string, Smoke | undefined> = { lava: { grey: [0.6, 0.545, 0.49], least: 0.34 } };
const COOL = 1.7, MOST = 0.94;
/** What the melt throws on the underside of the smoke: lost by day, by night the brightest part of the sky, low over the land. */
export const EMBER: [number, number, number] = [0.0235, 0.0098, 0.0036];
/** (2NZB: under the ceiling of smoke it stays low, the craters do the rest) */ const EMBER_LOW = 0.42;
/** linear light in, linear light out; the same sum as in `colour` */
export function smoked([r, g, b]: [number, number, number], s?: Smoke): [number, number, number] { if (!s) return [r, g, b]; const l = 0.2126 * r + 0.7152 * g + 0.0722 * b, k = Math.min(MOST, Math.max(0, ((b - r) / Math.max(l, 1e-4)) * COOL + s.least)); return [r + (l * s.grey[0] - r) * k, g + (l * s.grey[1] - g) * k, b + (l * s.grey[2] - b) * k]; }

async function photo(name: SkyName, width: number, smoke?: Smoke): Promise<{ map: THREE.Texture; series: Float32Array }> {
  const image = new Image(); image.src = URLS[name]; await image.decode();
  let src: HTMLImageElement | HTMLCanvasElement = image;
  if (width < image.naturalWidth) { const c = document.createElement('canvas'); c.width = width; c.height = Math.round(image.naturalHeight * width / image.naturalWidth); const x = c.getContext('2d')!; x.imageSmoothingQuality = 'high'; x.drawImage(image, 0, 0, c.width, c.height); src = c; }
  const t = new THREE.Texture(src); t.name = `sky:${name}`; t.colorSpace = THREE.SRGBColorSpace; t.flipY = false;
  t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return { map: t, series: horizonSeries(image, smoke) };
}
/** The air above the horizon (0 … 7°) as a Fourier series over the azimuth: mean, then cosine and sine of one, two and three waves. The haze
 *  of the distance takes its colour from it – warm under the sun, blue behind the back – without one more texture in every material. */
const WAVES = 3;
function horizonSeries(image: HTMLImageElement, smoke?: Smoke): Float32Array {
  const n = 96, c = document.createElement('canvas'); c.width = n; c.height = 4; const x = c.getContext('2d', { willReadFrequently: true })!, h = image.naturalHeight, full = h / SKY_CROP; x.imageSmoothingQuality = 'high';
  x.drawImage(image, 0, full * (0.5 - 7 / 180), image.naturalWidth, full * 7 / 180, 0, 0, n, 4);
  const d = x.getImageData(0, 0, n, 4).data, out = new Float32Array((1 + WAVES * 2) * 3), lin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const air = Array.from({ length: n }, (_, i) => smoked([0, 1, 2].map(k => { let v = 0; for (let y = 0; y < 4; y++) { const b = lin(d[(y * n + i) * 4 + k] / 255); v += Math.min(4 * b / Math.max(0.0152, 1 - b), 3) / 4; } return v; }) as [number, number, number], smoke));
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) {
    const v = air[i][k];
    const a = (i + 0.5) / n * 2 * Math.PI; out[k] += v / n; for (let w = 1; w <= WAVES; w++) { out[(w * 2 - 1) * 3 + k] += v * Math.cos(w * a) * 2 / n; out[w * 6 + k] += v * Math.sin(w * a) * 2 / n; }
  }
  return out;
}
interface Slot { node: N; gain: { value: THREE.Vector3 }; turn: { value: number }; hor: { value: THREE.Vector3 }; name: SkyName | null }

export class SkyPhotos {
  private readonly maps = new Map<SkyName, THREE.Texture>(); private readonly series = new Map<SkyName, Float32Array>(); private readonly waves: { value: THREE.Vector3 }[] = Array.from({ length: 1 + WAVES * 2 }, () => uniform(new THREE.Vector3())); private readonly slots: Slot[]; private readonly fade = uniform(0);
  /** radiance of the ground seen from above: what metal and water mirror below the horizon */ readonly ground = uniform(new THREE.Color(0.2, 0.17, 0.13));
  /** brightest value a reflection takes from the picture; the acceptance probe lifts it to see where a reflection puts the sun itself */ readonly cap = uniform(ENV_CAP * 0.55);
  /** colour of the air at the horizon, for the haze */ readonly horizon = new THREE.Color();
  /** 0 … 1: air in front of the far mountains on top of their own. The land fades in the haze of the game, they do not: under falling ash their dark
   *  ridges stood over a horizon that had already gone (plan step 2NB). */ readonly thick = uniform(0);
  /** the ceiling of smoke over the lava world (2NZB), none anywhere else */ readonly deck?: SmokeDeck;
  /** brightness of the haze against the sky, see `hazeLevel` */ private readonly level: number;
  /** rises with every visible change: the reflections are baked again */ version = 0;
  private constructor(photos: Map<SkyName, { map: THREE.Texture; series: Float32Array }>, private readonly smoke?: Smoke, theme = '') {
    this.level = hazeLevel(theme); if (smoke) this.deck = new SmokeDeck();
    for (const [n, p] of photos) { this.maps.set(n, p.map); this.series.set(n, p.series); } const first = this.maps.values().next().value!;
    this.slots = [0, 1].map(() => ({ node: texture(first), gain: uniform(new THREE.Vector3(1, 1, 1)), turn: uniform(0), hor: uniform(new THREE.Vector3()), name: null }));
  }
  /** Loads every picture a race can reach. A broken file leaves the procedural sky in place. */
  static async load(names: SkyName[], width: number, theme = ''): Promise<SkyPhotos | undefined> {
    try { const smoke = SMOKE[theme]; return new SkyPhotos(new Map(await Promise.all([...new Set(names)].map(async n => [n, await photo(n, width, smoke)] as const))), smoke, theme); }
    catch (error) { console.warn('Racer: using the procedural sky', error); return undefined; }
  }

  private set(slot: Slot, p: SkyPart) {
    const s = SKIES[p.name], hor = smoked(s.hor as [number, number, number], this.smoke);
    if (slot.name !== p.name) { slot.name = p.name; slot.node.value = this.maps.get(p.name)!; this.version++; }
    slot.gain.value.set(p.gain[0], p.gain[1], p.gain[2]); slot.hor.value.set(hor[0] * p.gain[0], hor[1] * p.gain[1], hor[2] * p.gain[2]);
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
    if (this.deck) { const lum = (v: THREE.Vector3, n: SkyName | null) => { const m = n ? SKIES[n].mean : [0, 0, 0]; return 0.2126 * v.x * m[0] + 0.7152 * v.y * m[1] + 0.0722 * v.z * m[2]; }, k = this.fade.value as number; this.deck.level.value = lum(a.gain.value, a.name) * (1 - k) + lum(b.gain.value, b.name) * k; }
    const h0 = a.hor.value, h1 = b.name ? b.hor.value : h0, f = this.fade.value as number; this.horizon.setRGB(h0.x + (h1.x - h0.x) * f, h0.y + (h1.y - h0.y) * f, h0.z + (h1.z - h0.z) * f, THREE.LinearSRGBColorSpace); this.mixWaves();
  }
  /** Turns each horizon with its picture, applies its gain and blends the two. */
  private mixWaves() {
    const f = this.fade.value as number; for (const w of this.waves) w.value.set(0, 0, 0);
    this.slots.forEach((s, i) => {
      const k = i ? f : 1 - f, q = s.name && this.series.get(s.name); if (!q || k <= 0) return; const g = [s.gain.value.x * k, s.gain.value.y * k, s.gain.value.z * k], put = (w: { value: THREE.Vector3 }, a: number, ca: number, b = 0, cb = 0) => { w.value.x += (q[a] * ca + q[b] * cb) * g[0]; w.value.y += (q[a + 1] * ca + q[b + 1] * cb) * g[1]; w.value.z += (q[a + 2] * ca + q[b + 2] * cb) * g[2]; };
      put(this.waves[0], 0, 1);
      for (let w = 1; w <= WAVES; w++) { const c = Math.cos(w * s.turn.value * 2 * Math.PI), n = Math.sin(w * s.turn.value * 2 * Math.PI), A = (w * 2 - 1) * 3, B = w * 6; put(this.waves[w * 2 - 1], A, c, B, n); put(this.waves[w * 2], B, c, A, -n); }
    });
  }
  /** Colour of the haze in direction `d`. */
  haze(d: N): N {
    const r = max(length(d.xz), 1e-3), c1 = d.x.div(r).negate(), s1 = d.z.div(r).negate(), W = this.waves as N[]; let c = c1, s = s1, sum: N = vec3(W[0]);
    for (let w = 1; w <= WAVES; w++) { sum = sum.add(vec3(W[w * 2 - 1]).mul(c)).add(vec3(W[w * 2]).mul(s)); const n = c.mul(c1).sub(s.mul(s1)); s = s.mul(c1).add(c.mul(s1)); c = n; }
    const air = max(this.smoke ? mix(vec3(W[0]), sum, 0.3).mul(vec3(0.86, 0.9, 0.98)) /* (2NZB: smoke has no golden side) */ : sum, vec3(W[0]).mul(0.25)); return this.smoke ? air.add(vec3(...EMBER).mul(0.85 * EMBER_LOW)) : air;
  }
  /** Sum of everything a bake depends on: compare two of them to see whether the reflections are out of date. */
  state(): number[] { const [a, b] = this.slots, f = this.fade.value as number; return [this.version, f * 4, this.cap.value as number, ...[a, b].flatMap((s, i) => { const k = i ? f : 1 - f; return [s.gain.value.x * k, s.gain.value.y * k, s.gain.value.z * k]; }), this.ground.value.r, this.ground.value.g]; }

  /** Radiance of the sky in direction `d`. `env` = for the reflections: no sun disc, and the ground of the world below the horizon. */
  colour(d: N, env = false, level: N = float(env ? 2 : 0)): N {
    const az = atan(d.z, d.x).div(2 * Math.PI).add(0.5), v = float(0.5).sub(asin(clamp(d.y, -1, 1)).div(Math.PI)).div(SKY_CROP);
    const one = (s: Slot) => {
      const b = s.node.sample(vec2(az.add(s.turn), clamp(v, 0.001, 0.94))).level(level).rgb, clean = b.mul(4).div(max(b.oneMinus(), 0.0152)), l = dot(clean, vec3(0.2126, 0.7152, 0.0722)), q = this.smoke, x: N = q ? mix(clean, vec3(...q.grey).mul(l), clamp(clean.z.sub(clean.x).div(max(l, 1e-4)).mul(COOL).add(q.least), 0, MOST)) : clean;
      return (env ? x.mul(clamp(float(this.cap).div(max(dot(x, vec3(0.2126, 0.7152, 0.0722)), 1e-3)), 0, 1)) : x).mul(s.gain);
    };
    const photos = mix(one(this.slots[0]), one(this.slots[1]), this.fade), sky = this.deck ? this.deck.over(d, photos.add(vec3(...EMBER).mul(exp(max(d.y, 0).mul(-4.4)).mul(EMBER_LOW))), env) : photos;
    return env ? mix(vec3(this.ground), sky, smoothstep(-0.05, 0.015, d.y)) : sky;
  }
  /** The rings of far mountains (terrain.ts, `addSkyline`) carry the colours of the painted sky. Here they stand in the haze of the photograph:
   *  the further back, the more air; what stays of the vertex colours are the folds. */
  paintSkyline(world: THREE.Object3D, fog: string) {
    const c = new THREE.Color(fog), level = Math.max(0.01, 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b);
    world.traverse(o => {
      const far = o as THREE.Mesh; if (far.name !== 'farland') return;
      // Real mountains (terrain.ts, `addFarLand`): ground in the light of the sun, valleys darker than ridges, and with every kilometre more air.
      const m = new THREE.MeshBasicNodeMaterial({ fog: false, side: THREE.DoubleSide }), snow = !!far.userData.snow, to = positionWorld.sub(cameraPosition), away = length(to), n = normalize(normalWorldGeometry), sky = attribute('aLand', 'vec2'), sun = max(dot(n, TO_SUN), 0); m.name = 'Fernland';
      const steep = smoothstep(snow ? 0.62 : 0.5, snow ? 0.8 : 0.88, n.y).oneMinus(), body = vec3(this.ground).mul(mix(float(snow ? 1.7 : 1), float(snow ? 0.55 : 0.66), steep)).mul(sun.mul(1.3).add(0.32)).mul(clamp(sky.x.mul(1.9).add(0.05), 0.35, 1.35)); // (snow does not hold on a wall)
      m.colorNode = mix(body, this.haze(to.div(away)).mul(this.level), max(clamp(exp(away.mul(-1 / 7600)).oneMinus(), 0.25, 0.85), this.thick)); far.material = m; this.painted.push(m);
    });
    world.traverse(o => {
      const mesh = o as THREE.Mesh; if (mesh.name !== 'skyline') return; const li = mesh.userData.layer as number, m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, fog: false }); m.name = 'Fernkulisse';
      const fold = clamp(dot(attribute('color', 'vec3'), vec3(0.2126, 0.7152, 0.0722)).div(level), 0.4, 1.3), air = this.haze(normalize(positionWorld.sub(cameraPosition))).mul(this.level);
      m.colorNode = mix(mix(vec3(this.ground).mul(0.5), air, [0.62, 0.78, 0.9][li] ?? 0.9).mul(fold), air, this.thick); mesh.material = m; this.painted.push(m);
    });
  }
  private readonly painted: THREE.Material[] = [];
  dispose() { for (const t of this.maps.values()) t.dispose(); this.maps.clear(); for (const m of this.painted) m.dispose(); }
}
