import { DIFFICULTIES, PODS, STAT_KEYS, TRACKS, type StatKey } from './data';
import { SPINNER_LOOKS } from './rotor';
import { styleChoices, trimChoices, type TrimSlot } from './styleChoices';

import type { TimeOfDay, WeatherKind } from './environment';
import { defaultKeys, defaultPad, normalizeKeys, normalizePad, type KeyMap, type PadMap } from './keymap';

/** „Extrem“ (`extreme`, plan step 1O) belongs to the next engine: light between surfaces, more steps in the air, shadows further out. */
export type Preset = 'low' | 'medium' | 'high' | 'ultra' | 'extreme';
export interface GfxSettings {
  preset: Preset | 'custom';
  renderScale: number;
  shadows: number; // 0 off, 1 2048, 2 3072, 3 4096 (map size; box and reach: SH_BOX in sunShadow.ts)
  texRes: number;
  parallax: boolean;
  ao: boolean;
  contactShadows?: boolean; // next engine: the sun's shadow in the last 40 cm between a thing and what it stands on (live)
  ssgi?: boolean; // next engine with TRAA: light that surfaces throw on each other, replaces the occlusion of `ao` (live, expensive)
  bloom: boolean;
  bloomStrength: number; // 0..1.5
  godRays: boolean;
  ssr: boolean;
  reflRes?: number;     // 0.35..1 resolution scale of the screen-space reflections
  reflQuality?: number; // next engine: 0 fast · 1 fine · 2 full – steps, blur and refinement of the rays, apart from their resolution (live)
  lodBias?: number;     // 0.5..2 distance scale for landscape LOD switches (live)
  podDetail?: number;   // 0.5..3 distance scale for detailed rival pods (live)
  weatherFx?: number;   // 0 off · 1 reduced · 2 full: rain/snow particles, gusts, spray, splashes, lens drops (live)
  volumetrics?: number; // 0 off · 1 height fog + light cones · 2 + drifting fog banks · 3 + sun shafts marched through the shadow map (sunShafts.ts)
  /** 2026-12-05 – dynamic ground and water: 0 off · 1 on · 2 fine. Loose ground keeps the furrows of the engines as relief (sandField.ts:
   *  cells of 0.5 m | 0.25 m around the camera) and the wind drives veils of sand over it; lakes and the sea carry a swell and the wakes
   *  of the pods (waterField.ts; 2 = the surface itself is lifted by the waves). Takes effect with the next race. */
  surfaceSim?: number;
  /** fine ground round the camera, next engine only (nearGround.ts): cells of half a metre up to 32 m, one metre up to 64 m. Takes effect with the next race. */
  nearGround?: boolean;
  lensFx?: boolean; // sun glare / lens flare + rain droplets on the lens (default on)
  csm?: boolean; // opt-in 2-cascade sun shadows (near 0–112 m + far 112–700 m, sunShadow.ts) – costs one extra shadow pass every second frame
  motionBlur: boolean;
  cinematic: boolean;
  particles: number;
  detail: number;
  geometry: number; // 1..3
  aa: 'none' | 'fxaa' | 'smaa'; // (the next engine smooths over time – TRAA – where the classic one runs SMAA)
  anisotropy: number; // 1, 4, 8, 16
  shaderDetail: number; // 0..2
  bumpMapping: boolean;
  tessellation: number; // 0..2
  fov: number;
  drawDistance: number;
  showFps: boolean;
  backend?: 'auto' | 'webgl'; // auto = WebGPU with WebGL2 fallback
  /** revision of the saved settings (`GFX_REV`): an older save gets the raises made since, once */ rev?: number;
  /** which post chain draws the picture: the classic one, or the next one (render/pipeline.ts, in the making). Takes effect with the next race. */
  engine?: 'classic' | 'next';
  /** next engine: tone curve, and the player's brightness (stops), contrast and saturation on top of the look of the world (live) */ tone?: 'agx' | 'aces' | 'neutral'; brightness?: number; contrast?: number; saturation?: number;
  /** strength of the camera's shaking and of its leaning (0 = still, 1 = as designed), length of the motion blur and depth of field of the outside cameras (next engine) – all live */ camShake?: number; camTilt?: number; blurAmount?: number; depthOfField?: boolean;
  /** Plan step 1O, next engine. 1 = as designed. Live: sharpening after TRAA (0..1), softness of sun shadows, depth of ground relief, weathering of
   *  rock, puddles, density of the haze, strength of the light shafts, mist that lies at places, shimmer of hot air, drops and frost on the lens. */
  sharpness?: number; shadowSoft?: number; reliefDepth?: number; weathering?: number; puddles?: number; haze?: number; shafts?: number; mist?: number; heatHaze?: number; lensDrops?: boolean;
  /** steps of a view ray through the lit air (live) · reach of the far shadows · clouds of dust in the shadow of the land · 2K scans where they
   *  are at hand (the last three with the next race) */
  airSteps?: number; shadowReach?: number; cloudShadows?: boolean; hqTextures?: boolean;
  batching?: boolean; // static track geometry as BatchedMesh (per-object culling, fewer draws)
  hoverLife?: number; // part 3: „Schwebeunruhe“ 0..2, how lively the pods ride on their air cushion. Looks only, the race is calculated without it. Live.
  crashCam?: boolean; // part 3: „Schadenskamera“, 1.6 s from outside when the own pod blows up. The race goes on meanwhile. Live.
  podGeometry?: number; // part 3: detail of the pods 1..4 (Niedrig · Hoch · Ultra · Extrem), apart from the geometry of the world. With the next race.
}

export const PRESETS: Record<Preset, Omit<GfxSettings, 'preset' | 'fov' | 'showFps' | 'bloomStrength'>> = {
  low: { renderScale: 0.75, nearGround: false, reflQuality: 0, shadows: 0, texRes: 512, parallax: false, ao: false, contactShadows: false, ssgi: false, bloom: false, godRays: false, ssr: false, motionBlur: false, cinematic: false, particles: 0.35, detail: 0.4, geometry: 1, aa: 'none', drawDistance: 0.6, anisotropy: 4, shaderDetail: 0, bumpMapping: true, tessellation: 0, csm: false, lensFx: false, lodBias: 0.6, podDetail: 0.6, weatherFx: 1, volumetrics: 0, reflRes: 0.35, surfaceSim: 0, airSteps: 14, shadowReach: 1, cloudShadows: false, hqTextures: false },
  medium: { renderScale: 1, nearGround: false, reflQuality: 1, shadows: 1, texRes: 1024, parallax: false, ao: false, contactShadows: false, ssgi: false, bloom: true, godRays: true, ssr: false, motionBlur: true, cinematic: true, particles: 0.6, detail: 0.7, geometry: 2, aa: 'fxaa', drawDistance: 0.8, anisotropy: 8, shaderDetail: 1, bumpMapping: true, tessellation: 0, csm: false, lensFx: true, lodBias: 0.8, podDetail: 0.8, weatherFx: 1, volumetrics: 1, reflRes: 0.75, surfaceSim: 0, airSteps: 14, shadowReach: 1, cloudShadows: true, hqTextures: false },
  high: { renderScale: 1, nearGround: true, reflQuality: 1, shadows: 2, texRes: 1024, parallax: true, ao: false, contactShadows: true, ssgi: false, bloom: true, godRays: true, ssr: true, motionBlur: true, cinematic: true, particles: 1, detail: 1, geometry: 2, aa: 'smaa', drawDistance: 1, anisotropy: 8, shaderDetail: 1, bumpMapping: true, tessellation: 1, csm: false, lensFx: true, lodBias: 1, podDetail: 1, weatherFx: 2, volumetrics: 2, reflRes: 1, surfaceSim: 1, airSteps: 22, shadowReach: 1, cloudShadows: true, hqTextures: true },
  // Session 14: "Ultra" = every option at its maximum (only field of view and bloom strength stay as chosen)
  // (2026-12-30, issue #33: both ran at 150 %, on a 1440p screen 3840 x 2160 points inside. The smoothing over time gives the same edges at 100 %,
  //  and a picture took 35 to 48 instead of 55 to 69 ms on the card of the test machine. The slider still goes up to 150 %.)
  ultra: { renderScale: 1, nearGround: true, reflQuality: 2, shadows: 3, texRes: 2048, parallax: true, ao: true, contactShadows: true, ssgi: false, bloom: true, godRays: true, ssr: true, motionBlur: true, cinematic: true, particles: 1.5, detail: 1.6, geometry: 3, aa: 'smaa', drawDistance: 1.5, anisotropy: 16, shaderDetail: 2, bumpMapping: true, tessellation: 2, csm: true, lensFx: true, lodBias: 2, podDetail: 3, weatherFx: 2, volumetrics: 3, reflRes: 1, surfaceSim: 2, airSteps: 34, shadowReach: 1, cloudShadows: true, hqTextures: true },
  // Plan step 1O: for cards that have room left at „Ultra“. Only what the next engine brings is raised.
  extreme: { renderScale: 1, nearGround: true, reflQuality: 2, shadows: 3, texRes: 4096, parallax: true, ao: true, contactShadows: true, ssgi: true, bloom: true, godRays: true, ssr: true, motionBlur: true, cinematic: true, particles: 1.5, detail: 1.6, geometry: 3, aa: 'smaa', drawDistance: 1.5, anisotropy: 16, shaderDetail: 2, bumpMapping: true, tessellation: 2, csm: true, lensFx: true, lodBias: 2, podDetail: 3, weatherFx: 2, volumetrics: 3, reflRes: 1, surfaceSim: 2, airSteps: 48, shadowReach: 1.35, cloudShadows: true, hqTextures: true },
};

// Part 3: detail of the pods 1..4. A preset names its own step (kept apart from `PRESETS`: the geometry of the world has three), otherwise the slider decides.
const POD_STEPS: Partial<Record<GfxSettings['preset'], number>> = { low: 1, medium: 2, high: 2, ultra: 3, extreme: 4 };
export const podGeometryOf = (g: Pick<GfxSettings, 'preset' | 'geometry' | 'podGeometry'>) => POD_STEPS[g.preset] ?? g.podGeometry ?? g.geometry;

/** Revision of the saved graphics settings. 2 (2026-11-25, user: "Schatten- und Reflektions-Auflösung erhöhen"): the reflections of
 *  „Hoch" run at 100 % instead of 75 % – a profile saved before gets the same raise once (`sanitizeGfx`), a value chosen after it stays.
 *  3 (2026-12-05): the volumetrics slider has a fourth step, the sun shafts – a profile saved as „Ultra" with the old maximum (2) gets it once.
 *  4 (2026-12-24): `engine`, the choice of the post chain – a profile saved before stays with the classic one.
 *  5 (2026-12-26): the settings of plan step 1O. A profile saved before gets the values that look as it did.
 *  6 (2026-12-26): the next chain is the standard of a new profile. One saved before keeps the chain it had, also when it never named one.
 *  7 (2026-12-30): „Ultra“ and „Extrem“ at 100 % resolution, a profile saved with one of them gets that once. */
export const GFX_REV = 7;
/** Pixels per cube face of the sky that pods, ice and water reflect (it was 256). */
export const ENV_MAP_SIZE = 512;
export const defaultGfx = (): GfxSettings => ({ preset: 'high', backend: 'auto', engine: 'next', batching: true, fov: 75, showFps: true, bloomStrength: 0.5, tone: 'agx', brightness: 0, contrast: 1, saturation: 1, camShake: 1, camTilt: 1, crashCam: true, hoverLife: 1, blurAmount: 1, depthOfField: true, sharpness: 0.72, shadowSoft: 1, reliefDepth: 1, weathering: 1, puddles: 1, haze: 1, shafts: 1, mist: 1, heatHaze: 1, lensDrops: true, podGeometry: 2, rev: GFX_REV, ...PRESETS.high });

/** What a running race takes over when the settings change in the pause menu: everything except the post chain. Sky, sun shadows and haze
 *  of a race are built for ONE chain; the menu may already hold the choice for the next race. (2026-12-25: the next change of a setting
 *  then put the new chain on a world of the old one.) */
export const liveGfx = (built: GfxSettings, wanted: GfxSettings): GfxSettings => ({ ...wanted, engine: built.engine });

export type PaintFinish = 0 | 1 | 2; // 0 = Klarlack, 1 = Chrom-Metallic, 2 = Carbon-Matt
export const LIVERY_PATTERNS = ['Klassik', 'Streifen', 'Flammen', 'Rennringe', 'Chevron', 'Rallye'] as const;
export const PAINT_FINISHES = ['Klarlack', 'Metallic', 'Matt'] as const;

/** Style-Teile of a pod: one choice per slot, 0 = Werk (factory look). Look only – they never change how the pod drives. */
export interface PodKit { fins: number; intake: number; nozzle: number; canopy: number; spinner?: number; /** paint of the add-on parts, see KitSpec.paint */ paint?: number;
  /** sheets and flaps of the engines (podTrim.ts), absent = Werk */ skin?: number; nose?: number; mid?: number; stern?: number; flaps?: number }
export const KIT_SLOTS: { key: Exclude<keyof PodKit, 'spinner' | TrimSlot>; label: string; choices: readonly string[] }[] = [
  { key: 'fins', label: 'Finnen', choices: styleChoices.fins },
  { key: 'intake', label: 'Einlass', choices: styleChoices.intake },
  { key: 'nozzle', label: 'Düse', choices: styleChoices.nozzle },
  { key: 'canopy', label: 'Kanzel', choices: styleChoices.canopy },
  // 2026-11-25 (user: "Tuning-Teile auch lackierbar machen"): the shells of all add-on parts – Tuning-Teile and Style-Teile
  { key: 'paint', label: 'Lack der Teile', choices: ['Werk (Metall)', 'Farbe 1', 'Farbe 2', 'Eigene Farbe'] },
];
/** the own colour of the add-on parts until the player picks one */
export const PART_COLOR = '#d8dde6';

export interface PodCustom {
  colors: [string, string, string];
  tuning: Record<StatKey, number>; // 0..5
  /** Optional hull livery pattern override (0..5); undefined uses the pod's factory pattern */
  pattern?: number;
  /** Hull clearcoat / metallic / satin-matte finish (0..2) */
  finish?: PaintFinish;
  /** Style-Teile; undefined = everything Werk */
  kit?: PodKit;
  /** the own colour of the add-on parts (`kit.paint` 3), '#rrggbb' */
  partColor?: string;
}

export interface RaceConfig {
  trackId: string;
  laps: number;
  opponents: number;
  difficulty: number;
  camera: number;
  timeOfDay?: TimeOfDay; // 'auto' = the world's own lighting
  weather?: WeatherKind;  // 'auto' = the world's own weather
}

export interface Profile {
  podId: string;
  custom: Record<string, PodCustom>;
  race: RaceConfig;
  gfx: GfxSettings;
  volume: number;
  best: Record<string, number>;
  keys?: KeyMap; // rebindable keyboard controls (keymap.ts)
  pad?: PadMap;  // rebindable gamepad controls
  /** 2026-12-12 (splitscreen): player 2 has a profile of its own – racer, hangar (paint, parts, tuning of every pod) and gamepad layout */
  player2: PilotSave;
  /** how the window is shared and who gets which device (session.ts) */
  split: SplitConfig;
  /** 2026-12-12 (online): the field „Server-Adresse" ('' = find it, net/protocol.ts → serverUrl) and the name the others see */
  online: OnlineSave;
}
/** Online: where the relay is and what the player is called in a room. */
export interface OnlineSave { server: string; name: string }
export const defaultOnline = (): OnlineSave => ({ server: '', name: 'Pilot' });
/** A saved online part forced into what the online screen can produce: an address of at most 200 characters, a name of 1 … 16. */
export function sanitizeOnline(v: unknown, d: OnlineSave): OnlineSave {
  const o = (v && typeof v === 'object' ? v : {}) as Partial<OnlineSave>;
  const name = typeof o.name === 'string' ? o.name.replace(/[\u0000-\u001f]/g, '').trim().slice(0, 16) : '';
  return { server: typeof o.server === 'string' ? o.server.trim().slice(0, 200) : d.server, name: name || d.name };
}

/** A second pilot's own saved part of the profile (splitscreen). */
export interface PilotSave { podId: string; custom: Record<string, PodCustom>; pad: PadMap }
/** Splitscreen: `layout` stack = over and under (default), side = side by side; `swap` = „Tauschen" (assignDevices in session.ts). */
export interface SplitConfig { layout: 'stack' | 'side'; swap: boolean }
const defaultCustoms = () => { const custom: Record<string, PodCustom> = {}; for (const p of PODS) custom[p.id] = { colors: [...p.colors] as [string, string, string], tuning: Object.fromEntries(STAT_KEYS.map(k => [k, 0])) as Record<StatKey, number> }; return custom; };
export const defaultSplit = (): SplitConfig => ({ layout: 'stack', swap: false });
/** Player 2 starts on the second racer, in its factory paint, with the default pad layout. */
export const defaultPilot2 = (): PilotSave => ({ podId: PODS[1].id, custom: defaultCustoms(), pad: defaultPad() });
/** A saved player 2 forced into what the hangar can produce (as for player 1: every pod of this build, unknown pod → default). */
export function sanitizePilot(v: unknown, d: PilotSave): PilotSave {
  const o = (v && typeof v === 'object' ? v : {}) as Partial<PilotSave>;
  const custom: Record<string, PodCustom> = {};
  const src = o.custom && typeof o.custom === 'object' ? o.custom as Record<string, Partial<PodCustom>> : {};
  for (const pod of PODS) custom[pod.id] = sanitizeCustom(src[pod.id], d.custom[pod.id]);
  return { podId: PODS.some(x => x.id === o.podId) ? o.podId! : d.podId, custom, pad: normalizePad(o.pad && typeof o.pad === 'object' ? o.pad : null) };
}
export function sanitizeSplit(v: unknown, d: SplitConfig): SplitConfig {
  const o = (v && typeof v === 'object' ? v : {}) as Partial<SplitConfig>;
  return { layout: oneOf(o.layout, ['stack', 'side'] as const, d.layout), swap: bool(o.swap, d.swap) };
}

const KEY = 'podracer-profile-v2';
/** Saves of builds before the pod overhaul (10 pods). Imported when no v2 save exists and never written again – an older build that
 *  still reads this key keeps working (it would crash on pod ids it does not know). */
const KEY_V1 = 'podracer-profile-v1';
/** Largest rival field a race can have (slider in the race setup, clamp in Game.createPods). */
export const MAX_OPPONENTS = 10;

/** Camera modes (the `C` key cycles through them; `RaceConfig.camera` is an index into this list). */
export const CAMERA_NAMES = ['Verfolger', 'Verfolger (fern)', 'Cockpit', 'Motorhaube', 'TV-Kamera', 'Kino-Orbit'];
/** Most laps the race setup offers. */
export const MAX_LAPS = 7;
const TIMES_OF_DAY: readonly TimeOfDay[] = ['auto', 'dawn', 'day', 'dusk', 'night', 'sunset', 'sunrise', 'cycle'];
const WEATHERS: readonly WeatherKind[] = ['auto', 'clear', 'rain', 'storm', 'snow', 'dust', 'fog', 'front', 'clearing', 'changing'];

const clampInt = (v: unknown, lo: number, hi: number, d: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v))) : d);
const clampNum = (v: unknown, lo: number, hi: number, d: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d);
const oneOf = <T,>(v: unknown, list: readonly T[], d: T): T => (list.includes(v as T) ? (v as T) : d);
const bool = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d);
const hexColor = (v: unknown, d: string) => (typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v) ? v : d);

/** One pod's saved look + tuning, forced into the valid range (old, damaged or foreign saves). `base` = that pod's defaults. */
export function sanitizeCustom(c: Partial<PodCustom> | undefined | null, base: PodCustom): PodCustom {
  const colors = [0, 1, 2].map(i => hexColor(c?.colors?.[i], base.colors[i])) as [string, string, string];
  const tuning = Object.fromEntries(STAT_KEYS.map(k => [k, clampInt(c?.tuning?.[k], 0, 5, 0)])) as Record<StatKey, number>;
  const out: PodCustom = { colors, tuning };
  if (c?.pattern !== undefined && c.pattern !== null) out.pattern = clampInt(c.pattern, 0, LIVERY_PATTERNS.length - 1, 0); // absent = the pod's factory pattern
  if (c?.finish !== undefined && c.finish !== null) out.finish = clampInt(c.finish, 0, PAINT_FINISHES.length - 1, 0) as PaintFinish;
  if (c?.kit && typeof c.kit === 'object') out.kit = Object.fromEntries(KIT_SLOTS.map(s => [s.key, clampInt((c.kit as Partial<PodKit>)[s.key], 0, s.choices.length - 1, 0)])) as unknown as PodKit;
  if (out.kit) for (const k of Object.keys(trimChoices) as TrimSlot[]) { const v = clampInt(c?.kit?.[k], 0, trimChoices[k].length - 1, 0); if (v) out.kit[k] = v; } // (only what differs from Werk)
  if (out.kit && c?.kit?.spinner !== undefined) out.kit.spinner = clampInt(c.kit.spinner, 0, SPINNER_LOOKS.length - 1, 0);
  { const pc = c?.partColor; if (typeof pc === 'string' && /^#[0-9a-fA-F]{6}$/.test(pc)) out.partColor = pc.toLowerCase(); }
  return out;
}

/** A saved race setup forced into what the race setup screen can produce (a save edited by hand must not crash the game:
 *  `difficulty` and `camera` are list indices). `d` = the defaults. An unknown track falls back to the first one. */
export function sanitizeRace(r: Partial<RaceConfig> | undefined | null, d: RaceConfig): RaceConfig {
  return {
    trackId: TRACKS.some(t => t.id === r?.trackId) ? r!.trackId! : TRACKS[0].id, // (e.g. a deleted track)
    laps: clampInt(r?.laps, 1, MAX_LAPS, d.laps),
    opponents: clampInt(r?.opponents, 0, MAX_OPPONENTS, d.opponents),
    difficulty: clampInt(r?.difficulty, 0, DIFFICULTIES.length - 1, d.difficulty),
    camera: clampInt(r?.camera, 0, CAMERA_NAMES.length - 1, d.camera),
    timeOfDay: oneOf(r?.timeOfDay, TIMES_OF_DAY, d.timeOfDay ?? 'auto'),
    weather: oneOf(r?.weather, WEATHERS, d.weather ?? 'auto'),
  };
}
/** Saved graphics settings forced into the ranges of the settings screen; a value of the wrong kind becomes the default `d`.
 *  Fields this build does not know are dropped. */
export function sanitizeGfx(g: Partial<GfxSettings> | undefined | null, d: GfxSettings): GfxSettings {
  const o = (g && typeof g === 'object' ? g : {}) as Partial<GfxSettings>;
  return {
    preset: oneOf(o.preset, ['low', 'medium', 'high', 'ultra', 'extreme', 'custom'] as const, d.preset),
    sharpness: clampNum(o.sharpness, 0, 1, d.sharpness ?? 0.72), shadowSoft: clampNum(o.shadowSoft, 0.4, 2.5, d.shadowSoft ?? 1), reliefDepth: clampNum(o.reliefDepth, 0, 1.5, d.reliefDepth ?? 1), weathering: clampNum(o.weathering, 0, 1.5, d.weathering ?? 1), puddles: clampNum(o.puddles, 0, 1.5, d.puddles ?? 1),
    haze: clampNum(o.haze, 0.6, 1.4, d.haze ?? 1), shafts: clampNum(o.shafts, 0, 1.5, d.shafts ?? 1), mist: clampNum(o.mist, 0, 1.5, d.mist ?? 1), heatHaze: clampNum(o.heatHaze, 0, 1.5, d.heatHaze ?? 1), lensDrops: bool(o.lensDrops, d.lensDrops ?? true),
    // (a save from before GFX_REV 5 knew only the volumetrics slider: the steps it stood for stay)
    airSteps: oneOf(o.airSteps, [14, 22, 34, 48], [14, 14, 22, 34][clampInt(o.volumetrics, 0, 3, d.volumetrics ?? 2)]), shadowReach: clampNum(o.shadowReach, 0.6, 1.4, d.shadowReach ?? 1), cloudShadows: bool(o.cloudShadows, d.cloudShadows ?? true), hqTextures: bool(o.hqTextures, d.hqTextures ?? true),
    hoverLife: clampNum(o.hoverLife, 0, 2, d.hoverLife ?? 1),
    crashCam: bool(o.crashCam, d.crashCam ?? true),
    podGeometry: o.podGeometry === undefined ? clampInt(o.geometry, 1, 3, d.geometry) : clampInt(o.podGeometry, 1, 4, d.podGeometry ?? 2),
    // (a save from before GFX_REV 7: „Ultra“ and „Extrem“ stood at 150 %)
    renderScale: ((v: number) => (v > 1 && (o.preset === 'ultra' || o.preset === 'extreme') && !(typeof o.rev === 'number' && o.rev >= 7) ? 1 : v))(clampNum(o.renderScale, 0.5, 1.5, d.renderScale)),
    shadows: clampInt(o.shadows, 0, 3, d.shadows),
    texRes: oneOf(o.texRes, [512, 1024, 2048, 4096], d.texRes),
    parallax: bool(o.parallax, d.parallax), ao: bool(o.ao, d.ao), contactShadows: bool(o.contactShadows, d.contactShadows ?? true), ssgi: bool(o.ssgi, d.ssgi ?? false), tone: oneOf(o.tone, ['agx', 'aces', 'neutral'] as const, d.tone ?? 'agx'), brightness: clampNum(o.brightness, -1.5, 1.5, d.brightness ?? 0), contrast: clampNum(o.contrast, 0, 2, d.contrast ?? 1), saturation: clampNum(o.saturation, 0, 1.6, d.saturation ?? 1),
    camShake: clampNum(o.camShake, 0, 1.5, d.camShake ?? 1), camTilt: clampNum(o.camTilt, 0, 1.5, d.camTilt ?? 1), blurAmount: clampNum(o.blurAmount, 0, 1.5, d.blurAmount ?? 1), depthOfField: bool(o.depthOfField, d.depthOfField ?? true), bloom: bool(o.bloom, d.bloom),
    bloomStrength: clampNum(o.bloomStrength, 0, 1.5, d.bloomStrength),
    godRays: bool(o.godRays, d.godRays), ssr: bool(o.ssr, d.ssr),
    // (a save from before GFX_REV 2: the old default of 75 % becomes 100 %, any other value rises by the same factor)
    reflQuality: clampInt(o.reflQuality, 0, 2, d.reflQuality ?? 1),
    reflRes: Math.min(1, clampNum(o.reflRes, 0.35, 1, d.reflRes ?? 1) / (typeof o.rev === 'number' && o.rev >= 2 ? 1 : 0.75)),
    lodBias: clampNum(o.lodBias, 0.5, 2, d.lodBias ?? 1),
    podDetail: clampNum(o.podDetail, 0.5, 3, d.podDetail ?? 1),
    weatherFx: clampInt(o.weatherFx, 0, 2, d.weatherFx ?? 2),
    // (a save from before GFX_REV 3: „Ultra" stood at the old maximum of 2 – it gets the new step, the sun shafts, once)
    volumetrics: ((v: number) => v === 2 && o.preset === 'ultra' && !(typeof o.rev === 'number' && o.rev >= 3) ? 3 : v)(clampInt(o.volumetrics, 0, 3, d.volumetrics ?? 2)),
    // Explicit choices survive an upgrade, including a player's decision to switch the fields off.
    surfaceSim: clampInt(o.surfaceSim, 0, 2, (PRESETS as Record<string, { surfaceSim?: number } | undefined>)[String(o.preset)]?.surfaceSim ?? (o.preset === 'custom' ? 0 : d.surfaceSim ?? 0)),
    nearGround: bool(o.nearGround, (PRESETS as Record<string, { nearGround?: boolean } | undefined>)[String(o.preset)]?.nearGround ?? (o.preset === 'custom' ? false : d.nearGround ?? false)),
    lensFx: bool(o.lensFx, d.lensFx ?? true), csm: bool(o.csm, d.csm ?? false),
    motionBlur: bool(o.motionBlur, d.motionBlur), cinematic: bool(o.cinematic, d.cinematic),
    particles: clampNum(o.particles, 0.2, 1.5, d.particles),
    detail: clampNum(o.detail, 0.2, 1.6, d.detail),
    geometry: clampInt(o.geometry, 1, 3, d.geometry),
    aa: oneOf(o.aa, ['none', 'fxaa', 'smaa'] as const, d.aa),
    anisotropy: oneOf(o.anisotropy, [1, 4, 8, 16], d.anisotropy),
    shaderDetail: clampInt(o.shaderDetail, 0, 2, d.shaderDetail),
    bumpMapping: bool(o.bumpMapping, d.bumpMapping),
    tessellation: clampInt(o.tessellation, 0, 2, d.tessellation),
    fov: clampNum(o.fov, 60, 100, d.fov),
    drawDistance: clampNum(o.drawDistance, 0.5, 1.5, d.drawDistance),
    showFps: bool(o.showFps, d.showFps),
    backend: oneOf(o.backend, ['auto', 'webgl'] as const, d.backend ?? 'auto'),
    engine: oneOf(o.engine, ['classic', 'next'] as const, Object.keys(o).length && !(typeof o.rev === 'number' && o.rev >= 6) ? 'classic' : d.engine ?? 'next'),
    batching: bool(o.batching, d.batching ?? true),
    rev: GFX_REV,
  };
}

export function defaultProfile(): Profile {
  return { podId: PODS[0].id, custom: defaultCustoms(), race: { trackId: 'boonta', laps: 3, opponents: 7, difficulty: 1, camera: 0, timeOfDay: 'auto', weather: 'auto' }, gfx: defaultGfx(), volume: 0.6, best: {}, keys: defaultKeys(), pad: defaultPad(), player2: defaultPilot2(), split: defaultSplit(), online: defaultOnline() };
}

export function loadProfile(): Profile {
  const d = defaultProfile();
  try {
    const raw = localStorage.getItem(KEY) ?? localStorage.getItem(KEY_V1);
    if (!raw) return { ...d, podId: 'gpt01' };
    const p = JSON.parse(raw) as Partial<Profile>;
    const race = sanitizeRace({ ...d.race, ...(p.race || {}) }, d.race);
    // every pod of THIS build gets a valid entry; entries of pods this build does not know are dropped
    const custom: Record<string, PodCustom> = {};
    for (const pod of PODS) custom[pod.id] = sanitizeCustom(p.custom?.[pod.id], d.custom[pod.id]);
    const podId = PODS.some(x => x.id === p.podId) ? p.podId! : d.podId; // the menus look the pod up without a fallback
    const best: Record<string, number> = {}; // best times: seconds per track id
    if (p.best && typeof p.best === 'object') for (const [k, v] of Object.entries(p.best)) if (typeof v === 'number' && Number.isFinite(v) && v > 0) best[k] = v;
    return { podId, custom, race, gfx: sanitizeGfx(p.gfx, d.gfx), volume: clampNum(p.volume, 0, 1, d.volume), best, keys: normalizeKeys(p.keys), pad: normalizePad(p.pad), player2: sanitizePilot(p.player2, d.player2), split: sanitizeSplit(p.split, d.split), online: sanitizeOnline(p.online, d.online) };
  } catch { return d; }
}
export function saveProfile(p: Profile) { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* ignore */ } }

export function effectiveStats(podId: string, custom?: PodCustom) {
  const pod = PODS.find(p => p.id === podId)!;
  const out = {} as Record<StatKey, number>;
  for (const k of STAT_KEYS) out[k] = Math.min(1.25, pod.stats[k] + (custom?.tuning[k] ?? 0) * 0.05);
  return out;
}
