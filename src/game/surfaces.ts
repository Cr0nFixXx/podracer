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
  S({ id: 'dunes', name: 'Dünen · tiefer Sand', grip: 0.85, vmax: 0.91, heat: 1, dune: 1.5, wake: 'dust', tex: { set: 'sand', glint: 0.75, drift: 1, kind: 'sand', tile: 15, pal: ['#c49660', '#e2ba82', '#f6daa8'], normal: 1.5 } }),
  S({ id: 'rock', name: 'Fels', grip: 1, vmax: 1, heat: 1, wake: 'dust', tex: { set: 'rock', kind: 'rock', tile: 12, pal: ['#8a5a3a', '#b47e54', '#d8a878'], normal: 1.2 } }),
  S({ id: 'plateau', name: 'Felsplateau', grip: 1, vmax: 1, heat: 1, flat: true, wake: 'dust', tex: { set: 'cracked', kind: 'cracked', tile: 11, pal: ['#a07a5a', '#c8a480', '#e8cca8'], normal: 1.2 } }),
  // --- ice world ---
  S({ id: 'snow', name: 'Schnee', grip: 0.86, vmax: 0.97, heat: 0.9, wake: 'dust', wakeColor: '#eef4fa', tex: { set: 'snow', glint: 0.85, drift: 0.9, kind: 'snow', tile: 8, pal: ['#b4c6d8', '#e2ecf5', '#ffffff'], rough: 0.9 } }),
  // (2026-11-23, 3D snow: the powder field is 1–3 m of drifts. Fresh it holds a pod at 86 %; in a trench: snowField.ts → TRENCH_VMAX)
  S({ id: 'powder', name: 'Pulverschnee', grip: 0.78, vmax: 0.86, heat: 0.9, dune: 0.9, wake: 'dust', wakeColor: '#f4f8fc', tex: { set: 'powder', glint: 1, drift: 1, kind: 'snow', tile: 11, pal: ['#c0d0e0', '#eaf1f8', '#ffffff'], rough: 0.95, normal: 1.3 } }),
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
  S({ id: 'beach', name: 'Strand', grip: 0.9, vmax: 0.96, heat: 1, wake: 'dust', tex: { set: 'sand', glint: 0.65, drift: 0.7, kind: 'sand', tile: 8, pal: ['#c8b898', '#e0d0b0', '#f0e4c8'] } }),
  S({ id: 'reef', name: 'Riff-Fels', grip: 1, vmax: 1, heat: 1, wake: 'spray', wakeColor: '#dfe8ea', tex: { set: 'reef', kind: 'rock', tile: 9, pal: ['#4e4a40', '#7a7464', '#a49c88'], wet: 0.4 } }),
  // --- Oovo IV ---
  S({ id: 'regolith', name: 'Mondstaub', grip: 0.9, vmax: 0.97, heat: 1, wake: 'dust', wakeColor: '#8a8c92', tex: { set: 'regolith', glint: 0.6, kind: 'gravel', tile: 12, pal: ['#504e4b', '#77746f', '#a29e97'] } }),
  S({ id: 'deck', name: 'Stationsdeck', grip: 1, vmax: 1, heat: 1, wake: 'none', tex: { set: 'plate', kind: 'oovoRoad', tile: 10, pal: ['#4c5460', '#78828f', '#a8b2be'], metal: 0.35, rough: 0.62, env: 1.2 } }),
  // --- crystal canyons ---
  S({ id: 'crystal', name: 'Kristallfeld', grip: 0.98, vmax: 1, heat: 1, wake: 'none', tex: { set: 'ice', glint: 0.8, drift: 0.8, driftColor: '#f0f5fa', kind: 'ice', tile: 19, pal: ['#3c6278', '#7499ad', '#c3d8e3'], rough: 0.34, env: 1.3, normal: 0.8 } /* (2R: bare ice where violet facets glowed) */ }),
  // (2OC, 2026-12-30: the river beside the road of the Dschungelfluss-Sprint can be flown, see riverRun.ts. The spray cools the engines: that is what it is good for.)
  S({ id: 'mirror', name: 'Spiegelsee', grip: 0.95, vmax: 1, heat: 0.95, flat: true, liquid: 'mirror', wake: 'spray', wakeColor: '#e6eff5' }),
  S({ id: 'river', name: 'Fluss', grip: 0.95, vmax: 1, heat: 0.8, flat: true, liquid: 'water', wake: 'spray', wakeColor: '#e9f0e8' }),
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
  aquilaris: { general: ['road', 'beach', 'reef'], open: ['water', 'water'], pal: { reef: ['#393f42', '#586064', '#7f888b'], beach: ['#434547', '#64676a', '#8b8f91'] } },
  oovo: { general: ['regolith', 'deck', 'regolith'], /* (2QB: `COURSE_TONES.executioner`) */ open: ['regolith', 'deck'] }, // ~55 % moon surface, the rest station decks, tunnels and zero-G tubes
  crystal: { general: ['rock', 'crystal'], open: ['mirror', 'crystal'], cave: 'crystal', pal: { rock: ['#34383f', '#565b64', '#868c95'] } },
};
type Tones = [string, string, string];
/** Two courses of the desert share a theme, not their rock: golden sandstone round the Boonta-Kessel, bone-pale chalk round the arena
 *  (step 2KR). `land` replaces the palette of the theme, `surf` the ground of the passages. */
const COURSE_TONES: Record<string, { land: { road: Tones; wall: Tones; ground: Tones }; surf: Record<string, Tones> }> = {
  boonta: { land: { road: ['#7d6a54', '#a38c70', '#c4af90'], wall: ['#6b4a32', '#b48355', '#deb984'], ground: ['#8b6a47', '#ba9364', '#dab98a'] },
    surf: { sand: ['#876444', '#b58a5d', '#d9b588'], rock: ['#70533d', '#a57e5b', '#cda981'], dunes: ['#a8885c', '#ccac7c', '#e4ca9e'] } },
  // (2KZE: these were straw yellow. In the shade only the blue sky lights the ground, and yellow under blue is green: the floor of the arena looked like a
  //  lawn. Chalk with a breath of red stays sand in the sun and in the shade.)
  mosespa: { land: { road: ['#7a6859', '#a08c79', '#c4af99'], wall: ['#76634b', '#bfa681', '#e6d4b2'], ground: ['#997d61', '#c4a585', '#e5caa9'] },
    surf: { sand: ['#917760', '#ba9b7e', '#dfc3a5'], rock: ['#7c6653', '#a98e74', '#d1b698'], dunes: ['#af906f', '#d3b594', '#edd4b5'] } },
};
COURSE_TONES.prism = { land: { road: ['#8d9298', '#b3b6b8', '#dcdcd8'], wall: ['#5b6168', '#8c939a', '#bcc1c5'], ground: ['#a8b7c4', '#dae3ea', '#fcfdff'] }, surf: { rock: ['#7a7f85', '#a0a5aa', '#c9ccce'] } }; // (2RB: pale quartzite, the Kristallschlucht keeps the dark slate)
COURSE_TONES.methane = { land: { road: ['#6c6758', '#918a77', '#b6ae98'], wall: ['#4a463c', '#767060', '#a1987f'], ground: ['#6a6452', '#938b75', '#bfb69e'] }, surf: { gravel: ['#5d5849', '#857d69', '#aea58d'] } }; // (2MR: clay and salt, the boiling works keep the oily rock)
COURSE_TONES.ashfall = { land: { road: ['#272523', '#3f3c39', '#5d5954'], wall: ['#25221f', '#3d3833', '#5a534b'], ground: ['#2b2927', '#45423f', '#64605b'] }, surf: {} }; // (2NR: tuff under ash, Magma-Inferno keeps the black basalt. 2NZB: wet, dark tuff; at twice the light it was a friendly sandstone)
COURSE_TONES.executioner = { land: { road: ['#2e2b29', '#47423e', '#6a625a'], wall: ['#2b2725', '#48413c', '#6d6359'], ground: ['#443f3a', '#686058', '#91877b'] }, surf: { regolith: ['#46413b', '#6a625a', '#93897d'] } }; // (2QB: the pit)
COURSE_TONES.reef = { land: { road: ['#34393a', '#50575a', '#727a7c'], wall: ['#2c2e2c', '#4b4e4a', '#73766f'], ground: ['#4d4d48', '#6c6c65', '#8d8c83'] }, surf: {} }; // (2PK, Issue #71: weathered reef, a shade browner than the slate of the Küstenlauf. It was sand-coloured and friendly)
let own: (typeof COURSE_TONES)[string] | undefined;
/** called once before a world is built: the colours of this course, or undefined for those of its theme */
let course = '';
export function useCourseTones(id: string) { course = id; own = COURSE_TONES[id]; return own?.land; }
/** the course that is being built: some grounds look different on two courses of one world */
export const courseId = () => course;
export function surfacePalette(themeId: string, surf: SurfaceDef): Tones {
  return own?.surf[surf.id] ?? THEME_SURFACES[themeId]?.pal?.[surf.id] ?? surf.tex?.pal ?? ['#444444', '#777777', '#aaaaaa'];
}
