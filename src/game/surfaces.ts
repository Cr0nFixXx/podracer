// ===== Session 20: ground surfaces ("Untergründe") – what the track runs over, per passage =====
// Pure data (no three / DOM imports): used by the track builder, the physics, the node CI and the world builder.
//
// A track is no longer one uniform race deck. Every sample carries `Sample.surf` (index into SURFACES):
//   0            built race deck (start/finish, bridges, tunnels, ramps, zero-G tubes) – the look of earlier sessions
//   general      alternating natural passages per world (sand ↔ rock, snow ↔ ice, soil ↔ mud …)
//   open         the two wide open flats of every track: dunes, plateaus, lakes (the pod hovers directly over the liquid)
// `grip`, `vmax`, `heat` change the handling for player AND rivals (noticeable, but fair – see physics.ts).
import type { TexKind } from './data';

export type Liquid = 'water' | 'swamp' | 'methane' | 'mirror' | 'lava';
export interface SurfaceDef {
  id: string;
  /** HUD label */
  name: string;
  /** lateral grip factor (ice 0.75), top-speed factor (deep sand / mud / powder 0.92–0.95), engine-heat factor (lava) */
  grip: number; vmax: number; heat: number;
  /** level basin wider than the track (lake, frozen lake, rock plateau): road flattened, no camber, no rails – beacons instead */
  flat?: boolean;
  /** ice: once the pod really slides (more than 3 … 12 m/s sideways) the grip breaks away by this share – a slide carries on
   *  ("langes Nachrutschen"); small corrections keep the full grip of the surface */
  slip?: number;
  /** the surface is a liquid: no road mesh, the pod hovers over the lake */
  liquid?: Liquid;
  /** dune waves added to the road profile (metres) */
  dune?: number;
  /** photo texture set (src/assets/pbr) + procedural fallback kind, tile size in metres, default palette */
  tex?: { set: string; kind: TexKind; tile: number; pal: [string, string, string]; rough?: number; metal?: number; normal?: number; emissive?: string; /** strength of the glow (default 1.5) */ glow?: number; wet?: number; env?: number; /** 2026-12-05: glint grains, 0 … 1 (terrainMaterial.ts → `glintGrains`) */ glint?: number; /** 2026-12-05: how much sand the wind drives over it in veils, 0 … 1 (terrainMaterial.ts → `driftVeil`) */ drift?: number; /** colour of those veils where it is not the ground's own (snow blown over ice) */ driftColor?: string };
  /** wake behind the pods: 'dust' (ground colour), 'spray' (white water), 'steam', 'embers', 'none' */
  wake: 'dust' | 'spray' | 'steam' | 'embers' | 'none';
  /** colour of dust / spray */
  wakeColor?: string;
}

/** Grip factor of a world on top of its surfaces. 1 since 2026-11-23: the ice world had 0.8 and the jungle moon 0.9 from the time
 *  before there were surfaces – with them "Piste 100 %" was 80 % on Ando Prime. What a surface says is what the pod gets. */
export const WORLD_GRIP = 1;

// 2026-11-23 (user: "Fahreigenschaften auf verschiedenen Untergründen kaum spürbar – etwas stärker, besonders mehr Rutschen über Eis";
// decision "deutlich"): ice and ice lake 45 % grip · powder 78 % · snow 86 % · mud 80 % and 88 % top speed · dunes 85 % and 91 % ·
// sand, gravel, ash 90 % (own addition: beach and moon dust too – loose ground like sand) · rock and built deck 100 %.
// (Before: ice 75 %, snow 92 %, powder 90 %, mud 90 % / 93 %, dunes 93 % / 94 %, sand 96 %, gravel 96 %, ash 94 %.)
const S = (d: SurfaceDef) => d;
export const SURFACES: SurfaceDef[] = [
  S({ id: 'road', name: 'Rennpiste', grip: 1, vmax: 1, heat: 1, wake: 'dust' }),
  // --- desert worlds ---
  S({ id: 'sand', name: 'Sand', grip: 0.9, vmax: 0.98, heat: 1, wake: 'dust', tex: { set: 'wash', glint: 0.6, drift: 1, kind: 'sand', tile: 9, pal: ['#995d39', '#c78d57', '#efc588'] } }),
  S({ id: 'dunes', name: 'Dünen · tiefer Sand', grip: 0.85, vmax: 0.91, heat: 1, dune: 1.5, wake: 'dust', tex: { set: 'sand', glint: 0.75, drift: 1, kind: 'sand', tile: 15, pal: ['#c49660', '#e2ba82', '#f6daa8'], normal: 0.85 } }),
  S({ id: 'rock', name: 'Fels', grip: 1, vmax: 1, heat: 1, wake: 'dust', tex: { set: 'rock', kind: 'rock', tile: 12, pal: ['#8a5a3a', '#b47e54', '#d8a878'], normal: 1.2 } }),
  S({ id: 'plateau', name: 'Felsplateau', grip: 1, vmax: 1, heat: 1, flat: true, wake: 'dust', tex: { set: 'cracked', kind: 'cracked', tile: 11, pal: ['#a07a5a', '#c8a480', '#e8cca8'], normal: 1.2 } }),
  // --- ice world ---
  S({ id: 'snow', name: 'Schnee', grip: 0.86, vmax: 0.97, heat: 0.9, wake: 'dust', wakeColor: '#eef4fa', tex: { set: 'snow', glint: 0.85, drift: 0.9, kind: 'snow', tile: 8, pal: ['#d6e0ea', '#ebf1f7', '#fbfdff'], rough: 0.9 } }),
  // (2026-11-23, 3D snow: the powder field is 1–3 m of drifts. Fresh it holds a pod at 86 %; in a trench: snowField.ts → TRENCH_VMAX)
  S({ id: 'powder', name: 'Pulverschnee', grip: 0.78, vmax: 0.86, heat: 0.9, dune: 0.9, wake: 'dust', wakeColor: '#f4f8fc', tex: { set: 'powder', glint: 1, drift: 1, kind: 'snow', tile: 11, pal: ['#dbe4ed', '#eef3f8', '#fcfdff'], rough: 0.95, normal: 1.3 } }),
  S({ id: 'ice', name: 'Eis', grip: 0.45, vmax: 1, slip: 0.6, heat: 0.9, wake: 'none', tex: { set: 'ice', glint: 0.4, drift: 0.85, driftColor: '#f2f7fc', kind: 'ice', tile: 12, pal: ['#4f7da0', '#86b4d2', '#cfe8f8'], rough: 0.42, env: 1.5 } }),
  S({ id: 'icelake', name: 'Eissee', grip: 0.45, vmax: 1, slip: 0.6, heat: 0.9, flat: true, wake: 'none', tex: { set: 'ice', glint: 0.45, drift: 0.9, driftColor: '#f2f7fc', kind: 'ice', tile: 22, pal: ['#2c5878', '#5c8eb0', '#a8d0e8'], rough: 0.26, env: 1.6, normal: 0.7 } }),
  // --- volcano world ---
  S({ id: 'basalt', name: 'Basalt', grip: 1, vmax: 1, heat: 1.1, wake: 'dust', tex: { set: 'rock', kind: 'basalt', tile: 12, pal: ['#141313', '#292726', '#443f3c'], normal: 1.3 } }),
  // (2026-11-23: the crust is the generated columnar basalt – dark plates, glowing joints – and no longer the flowing-lava photo:
  //  that one is the liquid, `LAVA_TEX` below. `set: ''` = no photo.)
  S({ id: 'crust', name: 'Lavakruste', grip: 0.97, vmax: 1, heat: 1.3, wake: 'embers', tex: { set: '', kind: 'basalt', tile: 16, pal: ['#0b0a0a', '#1a1817', '#2e2a28'], emissive: '#ffb45a', glow: 2.8, normal: 1.2 } }),
  // (2026-11-23, user request: over lava only an extremely short boost – heat 4.5: a cold engine reaches its limit in 0.6 … 1.0 s
  //  instead of 2.6 … 4.5 s, and it hardly cools while the pod is over the lake)
  S({ id: 'lavalake', name: 'Lavasee', grip: 0.95, vmax: 1, heat: 4.5, flat: true, liquid: 'lava', wake: 'embers' }),
  S({ id: 'ash', name: 'Aschefeld', grip: 0.9, vmax: 0.95, heat: 1.1, wake: 'dust', wakeColor: '#4a4440', tex: { set: 'ash', glint: 0.3, drift: 0.8, kind: 'basalt', tile: 10, pal: ['#1e1d1c', '#383634', '#53504c'] } }),
  // --- jungle moon / Malastare ---
  S({ id: 'soil', name: 'Waldboden', grip: 0.98, vmax: 1, heat: 1, wake: 'dust', tex: { set: 'soil', kind: 'jungle', tile: 7, pal: ['#3a3220', '#5a4c30', '#7c6a44'] } }),
  S({ id: 'mud', name: 'Schlamm', grip: 0.8, vmax: 0.88, heat: 1, wake: 'spray', wakeColor: '#6a5a44', tex: { set: 'mud', kind: 'mud', tile: 8, pal: ['#33261a', '#4e3c28', '#6c563a'], wet: 0.6, rough: 0.8 } }),
  S({ id: 'swamp', name: 'Sumpf', grip: 0.94, vmax: 0.92, heat: 1, flat: true, liquid: 'swamp', wake: 'spray', wakeColor: '#9aa884' }),
  S({ id: 'gravel', name: 'Geröll', grip: 0.9, vmax: 0.97, heat: 1, wake: 'dust', tex: { set: 'gravel', kind: 'gravel', tile: 6, pal: ['#4a463a', '#6e6858', '#948c78'] } }),
  S({ id: 'methane', name: 'Methansee', grip: 0.95, vmax: 0.96, heat: 1.15, flat: true, liquid: 'methane', wake: 'spray', wakeColor: '#d8e08a' }),
  // --- Aquilaris ---
  S({ id: 'water', name: 'See', grip: 0.96, vmax: 1, heat: 0.9, flat: true, liquid: 'water', wake: 'spray', wakeColor: '#eef6fa' }),
  S({ id: 'beach', name: 'Strand', grip: 0.9, vmax: 0.96, heat: 1, wake: 'dust', tex: { set: 'sand', glint: 0.65, drift: 0.7, kind: 'sand', tile: 8, pal: ['#c9ae80', '#e4cc9d', '#f4e5c0'] } }),
  S({ id: 'reef', name: 'Riff-Fels', grip: 1, vmax: 1, heat: 1, wake: 'spray', wakeColor: '#dfe8ea', tex: { set: 'reef', kind: 'rock', tile: 9, pal: ['#4e4a40', '#7a7464', '#a49c88'], wet: 0.4 } }),
  // --- Oovo IV ---
  S({ id: 'regolith', name: 'Mondstaub', grip: 0.9, vmax: 0.97, heat: 1, wake: 'dust', wakeColor: '#8a8c92', tex: { set: 'regolith', glint: 0.6, kind: 'gravel', tile: 12, pal: ['#4a4c52', '#6e7078', '#96989e'] } }),
  S({ id: 'deck', name: 'Stationsdeck', grip: 1, vmax: 1, heat: 1, wake: 'none', tex: { set: '', kind: 'oovoRoad', tile: 20, pal: ['#83888f', '#adb2b9', '#dadde0'], metal: 0.35, rough: 0.62, env: 1.2 } }),
  // --- crystal canyons ---
  S({ id: 'crystal', name: 'Gletschereis', grip: 0.98, vmax: 1, heat: 1, wake: 'none', tex: { set: 'ice', glint: 0.5, drift: 0.9, driftColor: '#f2f7fc', kind: 'ice', tile: 13, pal: ['#47748a', '#8bb5c7', '#d9edf4'], rough: 0.38, env: 1.4 } }),
  S({ id: 'mirror', name: 'Spiegelsee', grip: 0.95, vmax: 1, heat: 0.95, flat: true, liquid: 'mirror', wake: 'spray', wakeColor: '#e6f1f6' }),
];
export const SURF: Record<string, number> = Object.fromEntries(SURFACES.map((s, i) => [s.id, i]));
export const surfaceOf = (i: number | undefined): SurfaceDef => SURFACES[i ?? 0] ?? SURFACES[0];

// ---- Spray on the camera lens (2026-11-23, user: drops on the lens also over water and puddles when it does not rain) ----
/** Does a pod flying over this surface throw liquid into the air? Every lake but lava (the ice lake is frozen: no `liquid`). */
/** Molten lava – the lake the track crosses and the lava sea around the terrain (world.ts → `lavaSeaMaterial`): the flowing-lava
 *  photo set, with the generated basalt as fallback. 2026-11-23: until then this photo sat on the solid crust and the liquid showed
 *  dark plates with glowing cracks – "Lavakruste und Lavasee sehen vertauscht aus". The crust now carries the plates. */
export const LAVA_TEX = { set: 'lava', kind: 'basalt' as TexKind, pal: ['#0b0605', '#1c0e08', '#2e160b'] as [string, string, string], emissive: '#ff7a20' };

export const splashes = (s: SurfaceDef) => !!s.liquid && s.liquid !== 'lava';
/** Does the track have such a lake? (The drops are compiled into the picture only where they can appear.) */
export const trackSplashes = (paths: { samples: { surf?: number }[] }[]) => paths.some(p => p.samples.some(q => splashes(surfaceOf(q.surf))));
/** Does any road of the track run over this Untergrund (e.g. `'regolith'`: the track needs room for moon dust)? */
export const trackHasSurface = (paths: { samples: { surf?: number }[] }[], id: string) => paths.some(p => p.samples.some(q => surfaceOf(q.surf).id === id));
/** How much one pod's wake throws at the player's lens, 0 … 1 (1 = a downpour). `lake`: the pod is over a lake; `puddles`: wetness of
 *  a rained-on road (0 … 1, counts half); `ahead` / `side`: where that pod is relative to the player in metres along / across the
 *  player's heading – `null` = the player's own wake. */
export function lensSpray(lake: boolean, puddles: number, speed: number, ahead: number | null, side = 0): number {
  const amt = (lake ? 1 : 0.5 * Math.max(0, Math.min(1, puddles))) * Math.min(1, speed / 70);
  if (amt <= 0) return 0;
  if (ahead === null) return 0.7 * amt;
  return ahead > 2 && ahead < 42 && Math.abs(side) < 8 ? amt * (1 - ahead / 42) : 0;
}

/** Which surfaces a world uses: `general` passages alternate in this order, `open` = the two wide open flats, `cave` = cave floor. */
export interface ThemeSurfaces { general: string[]; open: [string, string]; cave?: string; pal?: Record<string, [string, string, string]> }
export const THEME_SURFACES: Record<string, ThemeSurfaces> = {
  // (step 2K: packed sand a shade darker than the dunes beside it, so that the road reads at speed; the plateau is a crust of salt)
  desert: {
    general: ['sand', 'rock'], open: ['dunes', 'plateau'],
    pal: { sand: ['#86694f', '#ab8c6c', '#cdb292'], dunes: ['#a58f70', '#c4ae8c', '#ddcbac'], rock: ['#6f5a49', '#9a7f69', '#bfa68d'], plateau: ['#a89c8a', '#c8bdac', '#e2dacb'] },
  },
  mesa: {
    general: ['rock', 'sand'], open: ['plateau', 'dunes'],
    pal: { sand: ['#77594a', '#9c7a66', '#c09e88'], dunes: ['#937560', '#b49581', '#d0b5a0'], rock: ['#573f35', '#7f6152', '#a58674'], plateau: ['#836a5a', '#a98d7b', '#c9b09e'] },
  },
  ice: { general: ['snow', 'ice'], open: ['icelake', 'powder'], cave: 'ice' },
  lava: { general: ['basalt', 'crust'], open: ['lavalake', 'ash'], cave: 'basalt' },
  jungle: { general: ['soil', 'mud'], open: ['swamp', 'gravel'], cave: 'gravel', pal: { gravel: ['#3e4434', '#5e6650', '#868e74'] } },
  malastare: { general: ['road', 'gravel'], open: ['methane', 'swamp'], pal: { gravel: ['#463f32', '#675e4b', '#8d8269'] } },
  aquilaris: { general: ['road', 'beach', 'reef'], open: ['water', 'water'] },
  oovo: { general: ['regolith', 'deck', 'regolith'], open: ['regolith', 'deck'] }, // ~55 % moon surface, the rest station decks, tunnels and zero-G tubes
  crystal: { general: ['rock', 'crystal'], open: ['mirror', 'crystal'], cave: 'crystal', pal: { /* rock the wind has swept bare, hoar frost on it: darker than the snow beside it, so that the road reads at speed */ rock: ['#59646f', '#8b98a4', '#c3d0da'] } },
};
type Tones = [string, string, string];
/** Two courses of the desert share a theme, not their rock: golden sandstone round the Boonta-Kessel, bone-pale chalk round the arena
 *  (step 2KR). `land` replaces the palette of the theme, `surf` the ground of the passages. */
const COURSE_TONES: Record<string, { land: { road: Tones; wall: Tones; ground: Tones; /** rubble and scree: what has come down from the walls */ gravel: Tones }; surf: Record<string, Tones>; /** blown sand, none where nothing dry blows about */ sand?: { low: string; high: string } }> = {
  boonta: { land: { road: ['#7d6a54', '#a38c70', '#c4af90'], wall: ['#6b4a32', '#b48355', '#deb984'], ground: ['#8b6a47', '#ba9364', '#dab98a'], gravel: ['#7d5a3c', '#ad8156', '#d3a878'] },
    surf: { sand: ['#876444', '#b58a5d', '#d9b588'], rock: ['#70533d', '#a57e5b', '#cda981'], dunes: ['#a8885c', '#ccac7c', '#e4ca9e'], plateau: ['#a5865f', '#cfb58d', '#ecdcbd'] }, sand: { low: '#a37c50', high: '#e0bd8a' } },
  mosespa: { land: { road: ['#7f6a50', '#a88f6c', '#ccb48f'], wall: ['#76634b', '#bfa681', '#e6d4b2'], ground: ['#957f60', '#c0a884', '#e0cba6'], gravel: ['#8a7355', '#b99f78', '#dcc59b'] },
    surf: { sand: ['#8d795d', '#b69e7b', '#dac5a0'], rock: ['#80694b', '#b0966d', '#d6be93'], dunes: ['#aa9468', '#ceb88c', '#e8d6b0'], plateau: ['#a8906a', '#d2bd95', '#eedfc0'] }, sand: { low: '#a88a5c', high: '#e6cd9c' } },
  // (the hard ground of the pass was grey with a touch of violet in the shade: rust now, like the rock it comes from)
  dunepass: { land: { road: ['#6b4836', '#976a4e', '#c29474'], wall: ['#513a30', '#876a5a', '#b3937c'], ground: ['#7d543c', '#ac7a57', '#d3a27c'], gravel: ['#724a35', '#a06b4b', '#c7926d'] },
    surf: { sand: ['#7b5038', '#ab7753', '#d2a079'], rock: ['#664433', '#93644a', '#bb8a69'], dunes: ['#a26d47', '#c99769', '#e6c093'] }, sand: { low: '#9c6843', high: '#dfaf80' } },
  // (Malastare, 2027-01-01: sulphur in ochre steps on the sprint, rusty and older round the derby. Rock that had the grey of the sky was lost in the haze)
  malastare: { land: { road: ['#4a4436', '#665e4a', '#8a8064'], wall: ['#4d4128', '#8b7546', '#c8ad68'], ground: ['#5c4f34', '#86764e', '#b5a06c'], gravel: ['#5b4b2d', '#8d7546', '#bd9f64'] }, surf: {} },
  methane: { land: { road: ['#4a4436', '#665e4a', '#8a8064'], wall: ['#433427', '#7c6143', '#b38f60'], ground: ['#54462f', '#7c6a49', '#a89066'], gravel: ['#513e2b', '#806345', '#ae8a5f'] }, surf: {} },
  // (Mustafar: basalt is grey where it has weathered. At 2 % reflectance every gorge was a black hole beside the road)
  magma: { land: { road: ['#1f1e1c', '#3a3835', '#5a5651'], wall: ['#2c2a28', '#5d5852', '#90887e'], ground: ['#1d1b1a', '#3b3734', '#605a54'], gravel: ['#24211f', '#4b4641', '#746c64'] }, surf: {} },
  ashfall: { land: { road: ['#1f1e1c', '#3a3835', '#5a5651'], wall: ['#302d2b', '#615d58', '#97918a'], ground: ['#232120', '#47433f', '#6f6963'], gravel: ['#2a2725', '#534e49', '#7d766e'] }, surf: {} },
};
let own: (typeof COURSE_TONES)[string] | undefined;
/** colour of the sand the wind lays over road and land of the course that is being built (render/desertFloor.ts), undefined outside the desert */
export const courseSandTones = () => own?.sand;
/** called once before a world is built: the colours of this course, or undefined for those of its theme */
/** the colours of a course without making them the current ones */
export const courseTones = (id: string) => COURSE_TONES[id]?.land;
export function useCourseTones(id: string) { own = COURSE_TONES[id]; return own?.land; }
export function surfacePalette(themeId: string, surf: SurfaceDef): Tones {
  return own?.surf[surf.id] ?? THEME_SURFACES[themeId]?.pal?.[surf.id] ?? surf.tex?.pal ?? ['#444444', '#777777', '#aaaaaa'];
}
