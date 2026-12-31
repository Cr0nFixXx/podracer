// ===== Ambience (2026-12-05): what makes the land beside the road look lived in =====
// Every world gets things of its own beside the road, on top of the decor all worlds share (props.ts, scifi.ts, trackDetail.ts):
//   Tatooine (desert, mesa) – race-day camps. On open ground beside the road: round tents, an awning, masts with pennants, strings of
//                             lamps between the masts, fire bowls on tripods. On the rims of the canyons: a row of masts with pennants
//                             and lamps, fire baskets on tall posts – what a pod down in the canyon sees against the sky.
//   Ando Prime (ice)        – the same two kinds of site in the gear of an expedition: snow domes with a lit doorway instead of
//                             tents, drums and crates, masts of metal. And marker poles all along the open road: striped poles
//                             9 m beyond the road edge with a lamp on top – amber on the left, sea green on the right – that
//                             flash one after the other, a light that runs ahead of the pods (what a road in the snow needs).
//   Mustafar (lava)         – the two kinds of site as a volcano watch: shelters of concrete – half barrels with a cold light in
//                             the doorway –, a row of heat shields behind them, tanks and crates, lamps in cold colours (the one
//                             cool thing in a red world). And spatter cones beside the open road: small cones of slag with a glowing
//                             crater, lava running down their flanks and a fountain of glowing lumps that rises and falls.
//                             Every road of this world runs between two trenches (terrain.ts, LAVA_TRENCH): camps and cones stand
//                             beyond them, and the masts of a lookout rise out of the trench behind its canyon wall.
//   Baroonda (jungle)       – the two kinds of site as a village of the river people: huts on stilts under a steep roof of palm
//                             leaves – most land beside a road lies metres below it, the stilts lift the floor to the height of
//                             the road –, a ladder, a warm light in the doorway, a dugout on two logs, baskets, masts of bamboo
//                             with lanterns in amber, pink and jade. And glow mushrooms beside the open road: clumps of two or
//                             three (young ones of the giant mushrooms of Baroonda), their gills shine jade or violet from
//                             under the cap, and glowing spores drift up from them.
//   Aquilaris (aquilaris)   – the two kinds of site as a post of the coast guard on the beach: a shade sail on three posts, sea
//                             marks hauled ashore on their cradles (a ball of a float under a small tower, its lamp still
//                             flashing), a white boat on two logs, drums and crates, masts painted white with pennants in
//                             sailcloth white, turquoise, coral and navy. And beacons beside the open road, the marks of a
//                             fairway: red with a can on top to the left, green with a cone to the right, each with a lamp
//                             that flashes twice and pauses. A beacon may stand in the shallows, its foot on the sea bed.
//   Ilum (crystal)          – the two kinds of site as a camp of crystal prospectors: a drill rig – a machine house under a slim
//                             tower with a red lamp that flashes –, living capsules (six-sided drums on legs, a ramp down to the
//                             ground, a lit door), open crates of raw crystal that glow, drums, masts of pale steel with pennants
//                             in lime, white, teal and copper – the one green thing in a violet world. And way crystals beside
//                             the open road: single cut crystals, upright in a socket of dark metal with three claws, violet or
//                             ice blue. Their glow swells and fades in a wave that runs against the race, glints rise round them.
//   Malastare (malastare)   – the two kinds of site as a pump station of the methane workers: a flare stack – a tall pipe with
//                             three struts, a knock-out drum beside it, and on its tip the flame that is the fire of the station –,
//                             ball tanks on six legs with a band in a colour of the kit and a ladder, valve crosses towards the
//                             road (a hand wheel, a pressure light), drums and crates, masts of weathered steel with pennants in
//                             rust orange, hazard lime, cream and petrol. And gas flares beside the open road: a pipe out of a
//                             cone of concrete, a small blue flame of methane on its burner. On the swamp and on the methane
//                             lake will-o'-the-wisps burn: small blue flames of marsh gas on the liquid, towards both shores.
// `ambienceSpots` says where everything stands (no three.js objects: the node checks run it on every track); `addAmbience` builds it –
// one merged body, one mesh of what glows, and one instanced mesh each for the pennants, the flames, the lamps, the light the
// fires throw on the ground and the lumps of the lava fountains or the spores of the glow mushrooms (the glints of the way crystals are drawn as spores). None of it is a real light (docs/regeln/umwelt.md: the head lamp is the only one). The lamps follow the
// time of day (`Ambience.setLight`); the fires always burn.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { isAlpine } from './canyon';
import { LAVA_TRENCH } from './terrain';
import { DS, mulberry32, type Sample, type TrackData } from './trackBuilder';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { abs, cameraPosition, clamp, fract, hash, instanceIndex, instancedBufferAttribute, length, max, mix, oneMinus, positionGeometry, positionLocal, pow, sin, smoothstep, step, time, uniform, uv, varying, vec3 } = TSL;

export type AmbKit = 'camp' | 'ice' | 'lava' | 'jungle' | 'sea' | 'crystal' | 'refinery';
/** Which world has what. A theme that is not listed gets nothing from this file. */
export const AMBIENCE: Record<string, AmbKit | undefined> = { desert: 'camp', mesa: 'camp', ice: 'ice', lava: 'lava', jungle: 'jungle', aquilaris: 'sea', crystal: 'crystal', malastare: 'refinery' };

/** A camp about every CAMP_STEP metres of road where there is level ground beside it, a lookout about every LOOK_STEP metres of
 *  canyon (graphics setting "Details" from 1.25; below that four of five, three of five or two of five of the same sites). */
export const CAMP_STEP = 440, LOOK_STEP = 360;
/** The middle of a camp lies this far beyond the road edge (m; tried in this order) · radius of its footprint (m). */
const CAMP_OFF = [24, 30, 36, 20], CAMP_R = 16;
/** Mustafar: nothing stands nearer to a road edge than LAVA_NEAR metres – beyond the trench that lies beside every road there
 *  (terrain.ts) and beyond the slope its far end is drawn as (one mesh cell wide: up to 13.75 m at the lowest geometry setting) ·
 *  the middle of a camp lies this far beyond the road edge. */
export const LAVA_NEAR = LAVA_TRENCH[1] + 14;
const CAMP_OFF_LAVA = [54, 62, 70, 58];
/** The ground under a camp: highest minus lowest point (m) · how far it may lie below and above the road edge (m) · how far a single
 *  thing of a site may stand above or below the middle of the site (m). Most land beside an open road lies a few metres below it,
 *  behind a row of rocks: there the masts are that much longer and the fires burn in baskets on posts – what stands up is what a
 *  pod sees; tents and awnings are for the camera that flies over the track. */
export const CAMP_SLOPE = 5, CAMP_DOWN = 9, CAMP_UP = 8, ITEM_DY = 4.5;
/** The ground under a tent or an awning: highest minus lowest point (m) · how far their walls and posts reach below their foot (m). */
export const ITEM_SLOPE = 2.6, SKIRT = 1.8;
/** What a mast of a camp shows above the road (m; above its foot where that lies higher) · height of a fire bowl on its tripod (m) ·
 *  how far above the road a fire basket on a post burns (m). */
export const CAMP_MAST: [number, number] = [10.5, 12.5], TRIPOD = 1.45, FIRE_UP = 1.6;
/** A camp does not stand behind rocks higher than this (m). */
const ROCK_MAX = 6.5;
/** A lookout stands on a canyon wall at least this high (m). Its masts stand RIM_BACK metres behind the top edge of the wall – and
 *  that edge lies RIM_LEAN × the wall's height behind its foot (world.ts, `cliffProf`: 15 m at a height of 25 m. Change both or
 *  neither: further back the rim hides the masts from the road, further forward they stand in the rock face). The land there lies
 *  up to RIM_DEEP metres below the rim – the massif behind a wall reaches the height of the rim only 30 to 40 m behind the road
 *  edge, the cap of the wall bridges the gap –, so a mast has its foot down in that land and is as much longer: what shows above
 *  the cap is RIM_MAST metres of it. On Mustafar the trench of the road lies behind the wall (terrain.ts): the masts rise
 *  out of it, their feet up to RIM_DEEP_LAVA metres below the rim. In the canyons of the desert (`canyon.ts`) the plateau stands far above
 *  the wall the physics knows: there they stand on its edge. */
export const LOOK_WALL = 12, RIM_LEAN = 0.6, RIM_BACK = 4, RIM_DEEP = 18, RIM_DEEP_LAVA = 64;
export const RIM_MAST: [number, number] = [12, 14.5];
/** how much larger a pennant is on a canyon rim than in a camp */
const RIM_FLAG = 1.5;
const LOOK_R = 24, MAST_GAP = 9;
/** In the mountains of Ando Prime (`Alps` in canyon.ts) there is no rim: beside the road a slope climbs. A lookout stands on that slope, at
 *  the first place between SHELF[0] and SHELF[1] metres from the road edge that lies `low` … SHELF_TOP metres above the road. */
const SHELF: [number, number] = [12, 56], SHELF_LOW = 9, SHELF_TOP = 38;
/** Nothing of a site stands nearer to a road edge than this (m). */
export const AMB_CLEAR = 9;
const GAP_CAP = 16;
/** Marker poles (kit 'ice'): one about every POLE_STEP metres of open road on each side that has no wall (every second one below
 *  "Details" 1.25) · what a pole shows above the road edge (m; its foot may lie POLE_DOWN m below that edge or POLE_UP m above it) ·
 *  behind a row of rocks at the road edge – most of the open road of Ando Prime has one – a pole shows POLE_OVER metres above
 *  the rocks instead, and does not stand behind rocks higher than POLE_ROCK (m) · the light that runs along the poles: one flash
 *  every POLE_WAVE metres of road, POLE_HZ times a second past every pole – it runs ahead at POLE_WAVE × POLE_HZ = 240 m/s, twice
 *  as fast as a pod. */
export const POLE_STEP = 48, POLE_H = 5.5, POLE_DOWN = 10, POLE_UP = 3, POLE_OVER = 2.4, POLE_ROCK = 6.5, POLE_WAVE = 480, POLE_HZ = 0.5;
/** Spatter cones (kit 'lava'): one about every CONE_STEP metres of open road, on alternating sides (every second one below "Details"
 *  1.25) · its foot begins LAVA_NEAR + CONE_OFF metres beyond the road edge (the land there lies 13 m below the road on average:
 *  the road is a dam) · a cone is CONE_H metres high where its foot lies level with the road and taller by CONE_GROW × what its foot
 *  lies below the road edge, at most CONE_MAX m: the crater is what glows, it has to show above the road. Its foot may lie
 *  CONE_DOWN m below that edge or CONE_UP m above it; the ground under it may rise by CONE_SLOPE × its height from the lowest point
 *  to the highest (it stands on the lowest) · radius of
 *  its foot = CONE_R[0] + CONE_R[1] × height · lumps of lava in the fountain of one cone · they leave the lava in the crater at
 *  CONE_JET m/s (12 m/s rises 7.3 m, 20 m/s 20.4 m) plus what carries them over the rim – times 0.45 … 1, the fountain rises
 *  and falls. */
export const CONE_STEP = 110, CONE_OFF: [number, number] = [0, 22], CONE_H: [number, number] = [7, 12], CONE_GROW = 0.9, CONE_MAX = 28, CONE_DOWN = 18, CONE_UP = 3, CONE_SLOPE = 0.45;
export const CONE_R: [number, number] = [2.2, 0.55], CONE_SPARKS = 16, CONE_JET: [number, number] = [12, 20];
/** A hut on stilts (kit 'jungle'): its floor lies HUT_FLOOR metres above the ground under it – and as much higher as that ground
 *  lies below the road edge, HUT_LIFT m at most (the floor is then about level with the road: what a pod sees is the hut, not
 *  its roof alone) · height of its walls · of the two tiers of its roof (m). */
export const HUT_FLOOR: [number, number] = [2.3, 2.9], HUT_LIFT = 6.5, HUT_WALL = 2.2, HUT_ROOF: [number, number] = [1.5, 2.0];
/** Glow mushrooms (kit 'jungle'): one clump about every SHROOM_STEP metres of open road, on alternating sides (every second one
 *  below "Details" 1.25) · the cap of its big mushroom ends SHROOM_OFF metres beyond the road edge · what that mushroom shows above
 *  the road edge (m; its foot may lie SHROOM_DOWN m below that edge or SHROOM_UP m above it; behind a row of rocks – most open
 *  road on Baroonda has one – its cap begins SHROOM_OVER m above the rocks, and it does not stand behind rocks higher
 *  than POLE_ROCK) · radius of its cap = SHROOM_CAP × that height, and at least SHROOM_WIDE × its whole height: most land beside
 *  a road lies 5 to 10 m below it, a mushroom there is a giant – with the cap and the stem of one, not a parasol on a stick ·
 *  the smaller ones of a clump are SHROOM_SMALL times as high above the road ·
 *  spores that drift up from one clump, SPORE_RISE metres in SPORE_LIFE seconds · the clumps glow in one colour for SHROOM_RUN
 *  clumps in a row, then in the other. */
export const SHROOM_STEP = 48, SHROOM_OFF = 9, SHROOM_H: [number, number] = [5.5, 8.5], SHROOM_DOWN = 12, SHROOM_UP = 3, SHROOM_OVER = 2.5, SHROOM_CAP = 0.42, SHROOM_WIDE = 0.3;
/** A mushroom stands on the lowest ground within 0.8 m of its stem – and nowhere that lies more than this below the ground AT its
 *  stem (m): not on the steep bank of a swamp basin, where it would hang in the air (Kronendach-Ring, 2026-12-11: 7 m). */
export const SHROOM_SLOPE = 2.5;
export const SHROOM_SMALL: [number, number] = [0.45, 0.7], SHROOM_SPORES = 7, SPORE_RISE: [number, number] = [5, 10], SPORE_LIFE: [number, number] = [6, 11], SHROOM_RUN = 5;
/** Beacons (kit 'sea'): one about every BEACON_STEP metres of open road, on alternating sides (every second one below "Details"
 *  1.25) · what a beacon shows above the road edge (m; its foot may lie BEACON_DOWN m below that edge – in the shallows, on the sea
 *  bed – or BEACON_UP m above it; behind a row of rocks it shows BEACON_OVER m above the rocks) · its lamp flashes twice every
 *  1 / BEACON_HZ seconds, the second flash BEACON_GAP of that period after the first · nothing of a site of this kit stands on
 *  ground lower than SEA_DRY metres above the sea · a sea mark on its cradle: radius of its float, its height (m). */
export const BEACON_STEP = 120, BEACON_H: [number, number] = [9, 11.5], BEACON_DOWN = 14, BEACON_UP = 3, BEACON_OVER = 4.5, BEACON_HZ = 0.34, BEACON_GAP = 0.17, SEA_DRY = 1.2;
/** A beacon stands on the lowest ground within a metre of its middle – and nowhere that lies more than this below the ground AT its
 *  middle (m): not on a steep shore, where half its footing would hang in the air. */
export const BEACON_SLOPE = 2;
export const BUOY_R: [number, number] = [1.05, 1.5], BUOY_H: [number, number] = [2.9, 3.9];
/** Way crystals (kit 'crystal'): one about every STELE_STEP metres of open road, on alternating sides (every second pair below
 *  "Details" 1.25) · what one shows above the road edge (m; its foot may lie STELE_DOWN m below that edge or STELE_UP m above it;
 *  behind a row of rocks it shows STELE_OVER m above the rocks, and it does not stand behind rocks higher than POLE_ROCK) · radius
 *  of the crystal at its foot = STELE_R[0] + STELE_R[1] × its height · it stands on the lowest ground within 1.2 m of its middle –
 *  and nowhere that lies more than STELE_SLOPE m below the ground AT its middle · the way crystals glow in one colour for
 *  STELE_RUN in a row, then in the other · their glow swells and fades in a wave of STELE_WAVE metres of road that passes every
 *  crystal STELE_HZ times a second – it runs AGAINST the race at 60 m/s: a pod at 125 m/s meets a crest every two seconds · glints
 *  round one crystal. */
export const STELE_STEP = 72, STELE_H: [number, number] = [5.5, 8], STELE_DOWN = 12, STELE_UP = 3, STELE_OVER = 3, STELE_SLOPE = 2.5, STELE_RUN = 4, STELE_WAVE = 360, STELE_HZ = 1 / 6, STELE_GLINTS = 4;
export const STELE_R: [number, number] = [0.3, 0.032];
/** A prospectors' camp (kit 'crystal'): what its drill rig shows above the road (m; above its foot where that lies higher) · a
 *  living capsule: its floor lies CABIN_FLOOR metres above the ground under it – and as much higher as that ground lies below the
 *  road edge, HUT_LIFT m at most · height of its walls (m). */
export const RIG_H: [number, number] = [9.5, 11.5], CABIN_FLOOR: [number, number] = [1.1, 1.6], CABIN_WALL = 2.4;
/** A pump station (kit 'refinery'): what its flare stack shows above the road (m; above its foot where that lies higher) – the
 *  flame burns on its tip, STACK_FLAME metres wide · a ball tank: its radius (m) · its legs: the belly of the ball lies TANK_LEGS
 *  metres above the ground under it – and as much higher as that ground lies below the road edge, HUT_LIFT m at most. */
export const STACK_H: [number, number] = [10, 12.5], STACK_FLAME: [number, number] = [1.9, 2.4], TANK_R: [number, number] = [1.9, 2.4], TANK_LEGS: [number, number] = [0.9, 1.3];
/** Gas flares beside the open main road (kit 'refinery'): one about every VENT_STEP metres, on alternating sides (every second pair
 *  only from "Details" 1.25) · what one shows above the road edge (m; its foot may lie VENT_DOWN m below that edge or VENT_UP m
 *  above it; behind a row of rocks it shows VENT_OVER m above the rocks, and it does not stand behind rocks higher than
 *  POLE_ROCK) · it stands on the lowest ground within 1 m of its middle – and nowhere that lies more than VENT_SLOPE m below the
 *  ground AT its middle · width of its flame (m). */
export const VENT_STEP = 72, VENT_H: [number, number] = [3.2, 4.6], VENT_DOWN = 10, VENT_UP = 3, VENT_OVER = 2.2, VENT_SLOPE = 2.5, VENT_FLAME: [number, number] = [1.2, 1.7];
/** Will-o'-the-wisps (kit 'refinery') over every lake basin the main road crosses – the swamp and the methane lake: one about
 *  every WISP_STEP metres of road on each side, WISP_OFF × the half width of the road from its middle; from "Details" 1.25 a
 *  second one out on the liquid beyond the road edge (where it reaches WISP_SHORE m and more beyond it) · width of its flame
 *  (m; it is 1.6 times as high). */
export const WISP_STEP = 20, WISP_OFF: [number, number] = [0.58, 0.97], WISP_SHORE = 6, WISP_FLAME: [number, number] = [0.7, 1.3];
/** 2026-12-12 – samples before and behind a lake sample in which the nearest road to a wisp far out on the liquid is looked for. */
export const WISP_NEAR = 120;

export type AmbSiteKind = 'camp' | 'lookout';
/** A site: its kind, the road it stands at (`path` = index in `TrackData.paths`: the main road or a Seitenschlucht, `i` = the sample
 *  there), the side of that road (−1 / 1), its middle (y = ground), the radius of its footprint, its heading (it looks at the road),
 *  how high its tallest thing reaches above `y` (m). */
export interface AmbSite { kind: AmbSiteKind; path: number; i: number; side: number; x: number; y: number; z: number; r: number; yaw: number; top: number }
export type AmbItemKind = 'tent' | 'awning' | 'mast' | 'fire' | 'string' | 'jar' | 'dome' | 'pole' | 'bunker' | 'shield' | 'cone' | 'hut' | 'canoe' | 'shroom' | 'sail' | 'buoy' | 'beacon' | 'rig' | 'cabin' | 'ore' | 'stele' | 'stack' | 'tank' | 'valve' | 'vent' | 'wisp';
/** One thing of a site (`site` = index in `sites`; −1 = a marker pole: it belongs to the road, not to a site): (x, y, z) = its foot
 *  on the ground, `yaw` = its heading, `tint` = which colour of the kit.
 *  dome: `w` radius, `h` height (a snow dome, its porch looks along `yaw`) · pole: `h` height, `w` = its place in the running
 *  light (0 … 1), `tint` = 0 on the left of the road, 1 on the right ·
 *  bunker: `w` radius of its barrel vault, `h` its length (the door looks along `yaw`) · shield: `w` width of the row of heat
 *  shields, `h` their height · cone (`site` −1 like a pole): `w` radius of its foot, `h` height, `tint` = its number, `x2` = the
 *  sample of the main road it stands beside ·
 *  hut: `w` half the width of its room, `h` height of its floor above its foot (the stilts; the door looks along `yaw`) · canoe: `w`
 *  its length (it lies along `yaw`) · shroom (`site` −1 like a pole): `w` radius of its cap, `h` height, `yaw` = where it leans to,
 *  `tint` = the colour it glows in (0 jade, 1 violet) + 2 for the big one of a clump, `x2` = the number of its clump ·
 *  rig: `h` height of its tower, `tint` = the colour of its machine house · cabin: `w` radius of its six-sided room, `h` height
 *  of its floor above its foot (the legs; the door looks along `yaw`) · ore: `w` size of the crate, `tint` = the colour its
 *  crystals glow in (bit 0) · stele (`site` −1 like a pole): `h` height, `w` = its place in the wave of light (0 … 1), `tint` = the
 *  colour it glows in (0 violet, 1 ice blue) ·
 *  stack: `h` height of its tip, `w` width of its flame, `tint` = the colour of its drum · tank: `w` radius of the ball, `h` height
 *  of its belly above its foot (the legs; the ladder stands on the side `yaw` looks at) · valve: `w` its size, `tint` = the colour of its pressure
 *  light (bit 0) and of the valve (bit 1) · vent (`site` −1 like a pole): `h` height, `w` width of its flame, `tint` = its band ·
 *  wisp (`site` −1 like a pole): (x, y, z) = a place on the liquid, `w` = width of its flame ·
 *  tent: `w` radius, `h` height · awning: `w` width (its depth is two thirds of it), `h` height · mast: `h` height, `w` pennants ·
 *  fire: `h` height of the bowl above the ground (a tripod below 3 m, a post above), `w` width of the flame · jar: `w` size ·
 *  string: a string of lamps from (x, y, z) to (x2, y2, z2) – here y is the height of its ends –, `w` = how far it sags. */
export interface AmbItem { kind: AmbItemKind; site: number; x: number; y: number; z: number; yaw: number; w: number; h: number; tint: number; x2: number; y2: number; z2: number }
export interface AmbSpots { sites: AmbSite[]; items: AmbItem[] }

const openRoad = (s: Sample) => !(s.roof > 0) && !s.zeroG && !s.gap && s.ramp === 0 && !s.bridge && !s.underpass && !s.lake;
/** a number 0 … 1 that depends on nothing but `seed` and `k` */
const rnd01 = (seed: number, k: number) => { let t = (seed + Math.imul(k + 1, 0x9e3779b9)) | 0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** the share of the sites a detail setting keeps */
const share = (detail: number) => detail >= 1.25 ? 1 : detail >= 0.85 ? 0.8 : detail >= 0.55 ? 0.6 : 0.4;

/** Where the things of this file stand on a track. `heightAt` = terrain height; `detail` = the graphics setting (0.2 … 1.6: a lower
 *  setting only leaves sites and things out, it moves none); `seed` = any number that is the same for the same track; `taken` =
 *  where something stands already (centre and radius of its footprint, m); `why` (tools) counts what kept a site from standing. */
export function ambienceSpots(td: TrackData, heightAt: (x: number, z: number) => number, detail: number, seed: number, taken: { x: number; z: number; r: number }[] = [], why?: Record<string, number>): AmbSpots {
  const out: AmbSpots = { sites: [], items: [] }, kit = AMBIENCE[td.def.theme];
  if (!kit) return out;
  // the road the sites are being set along: the main road first, then every Seitenschlucht (lookouts on its rims)
  let road = td.main, pathNo = 0;
  const W = (i: number): Sample => { const S = road.samples, n = S.length; return S[road.closed ? ((i % n) + n) % n : Math.max(0, Math.min(n - 1, i))]; };
  const N = td.N, closed = td.main.closed;
  const sea = kit === 'sea' ? (td.seaY ?? -1e9) + SEA_DRY : -1e9; // (kit 'sea': no site on ground the sea covers or washes over)
  const used = taken.slice(), no = (r: string) => { if (why) why[r] = (why[r] ?? 0) + 1; return false; };
  const roomAt = (x: number, z: number, r: number) => !used.some(b => (b.x - x) ** 2 + (b.z - z) ** 2 < (b.r + r) ** 2);
  const idxDist = (a: number, b: number) => { const d = Math.abs(a - b); return closed ? Math.min(d, N - d) : d; };
  const ground = (x: number, z: number, r: number) => Math.min(heightAt(x, z), heightAt(x + r, z), heightAt(x - r, z), heightAt(x, z + r), heightAt(x, z - r));
  // metres from a point to the nearest edge of any road, GAP_CAP at most (negative: on a road)
  const cell = 48, grid = new Map<number, Sample[]>(), key = (cx: number, cz: number) => cx * 100003 + cz; let hwMax = 0;
  for (const p of td.paths) for (const q of p.samples) { const k = key(Math.floor(q.x / cell), Math.floor(q.z / cell)); let l = grid.get(k); if (!l) { l = []; grid.set(k, l); } l.push(q); if (q.hw > hwMax) hwMax = q.hw; }
  const roadGap = (x: number, z: number, cap = GAP_CAP) => {
    let m = cap; const cx = Math.floor(x / cell), cz = Math.floor(z / cell), ring = Math.ceil((cap + hwMax) / cell);
    for (let gx = cx - ring; gx <= cx + ring; gx++) for (let gz = cz - ring; gz <= cz + ring; gz++) for (const q of grid.get(key(gx, gz)) ?? []) { const d = Math.hypot(q.x - x, q.z - z) - q.hw; if (d < m) m = d; }
    return m;
  };

  // every site is worked out for the highest detail setting; `rank` and `lod` then say what a lower one leaves out
  const all: { site: AmbSite; rank: number; items: (AmbItem & { lod: number })[] }[] = [];
  const item = (kind: AmbItemKind, x: number, y: number, z: number, yaw: number, w: number, h: number, tint: number, lod = 0, x2 = 0, y2 = 0, z2 = 0) => ({ kind, site: 0, x, y, z, yaw, w, h, tint, x2, y2, z2, lod });
  // (a string sags as given over 14 m and more, a shorter one less)
  /** a string of lamps hangs between masts that stand near each other, not from the top of a wall down to its foot (2026-12-29) */
  const spans = (a: AmbItem, b: AmbItem) => Math.hypot(b.x - a.x, b.y + b.h * 0.93 - a.y - a.h * 0.93, b.z - a.z) < 33;
  const string = (a: AmbItem, b: AmbItem, sag: number, tint: number, lod = 0) => item('string', a.x, a.y + a.h * 0.93, a.z, 0, sag * Math.min(1, Math.hypot(b.x - a.x, b.z - a.z) / 14), 0, tint, lod, b.x, b.y + b.h * 0.93, b.z);

  const camp = (i: number, side: number, k: number): boolean => {
    const s = W(i), wall = side < 0 ? s.hL : s.hR;
    if (wall >= ((side < 0 ? s.rockL : s.rockR) ? ROCK_MAX : 1.5)) return no('camp: wall or high rocks'); // (behind them nobody sees it)
    const edgeY = s.y - side * s.hw * s.bank, ox = s.rx * side, oz = s.rz * side, yaw = Math.atan2(-ox, -oz);
    for (const off of kit === 'lava' ? CAMP_OFF_LAVA : CAMP_OFF) {
      const l = s.hw + off, x = s.x + ox * l, z = s.z + oz * l;
      if (kit === 'lava' ? roadGap(x, z, LAVA_NEAR + 9) < LAVA_NEAR + 8 : roadGap(x, z) < GAP_CAP - 0.01) { no('camp: a road'); continue; }
      if (!roomAt(x, z, CAMP_R)) { no('camp: taken'); continue; }
      const y = heightAt(x, z), q = CAMP_R * 0.7, hs = [y, heightAt(x + q, z), heightAt(x - q, z), heightAt(x, z + q), heightAt(x, z - q)];
      if (Math.max(...hs) - Math.min(...hs) > CAMP_SLOPE) { no('camp: slope'); continue; }
      if (y > edgeY + CAMP_UP || y < edgeY - CAMP_DOWN) { no(y > edgeY ? 'camp: above the road' : 'camp: below the road'); continue; }
      if (Math.min(...hs) < sea) { no('camp: in the sea'); continue; }
      const rnd = mulberry32((seed ^ Math.imul(k + 11, 0x2c1b3c6d)) >>> 0), R = (a: number, b: number) => a + (b - a) * rnd();
      // a place in the camp: `a` metres along the road, `b` metres away from it (0 = the middle of the camp); null where it cannot stand.
      // What stands up is as much taller as its foot lies below the road: a mast shows its `h` metres above the road, a fire burns
      // in a basket on a post 1.6 m above it (a bowl on a tripod where the ground is no more than 2.2 m below the road).
      const put = (kind: AmbItemKind, a: number, b: number, rad: number, w: number, h: number, tint: number, lod = 0, turn = 0) => {
        const px = x + s.tx * a + ox * b, pz = z + s.tz * a + oz * b;
        if (kit === 'lava' ? roadGap(px, pz, LAVA_NEAR + 1) < LAVA_NEAR : roadGap(px, pz) < AMB_CLEAR + rad) return null;
        // a tent and an awning stand half way between the highest and the lowest ground under them (their walls and posts reach
        // SKIRT metres below that), everything else on the lowest ground under it
        const lo = ground(px, pz, rad), hi = Math.max(heightAt(px, pz), heightAt(px + rad, pz), heightAt(px - rad, pz), heightAt(px, pz + rad), heightAt(px, pz - rad));
        if (hi - lo > (rad > 3 ? ITEM_SLOPE : 2) || lo < sea) return null;
        const py = rad > 3 ? (hi + lo) / 2 : lo; if (Math.abs(py - y) > ITEM_DY) return null;
        const dip = Math.max(0, edgeY - py);
        return item(kind, px, py, pz, yaw + turn, w, kind === 'mast' || kind === 'rig' || kind === 'stack' ? h + dip : kind === 'fire' ? (dip > 2.2 ? dip + FIRE_UP : h) : kind === 'hut' || kind === 'cabin' || kind === 'tank' ? h + Math.min(dip, HUT_LIFT) : h, tint, lod);
      };
      const tint = Math.floor(R(0, 4)), flip = rnd() < 0.5 ? -1 : 1, items: (AmbItem & { lod: number })[] = [];
      const mA = put('mast', -R(11, 13), -7, 0.6, 3, R(CAMP_MAST[0], CAMP_MAST[1]), tint), mB = put('mast', R(11, 13), -7, 0.6, 3, R(CAMP_MAST[0], CAMP_MAST[1]), tint + 1);
      if (!mA || !mB) { no('camp: masts'); continue; } // (no camp without its two masts)
      items.push(mA, mB, string(mA, mB, R(1.5, 2.3), tint));
      const mC = put('mast', R(-2, 2), 13, 0.6, 2, R(CAMP_MAST[0] - 2, CAMP_MAST[0] - 1), tint + 2, 1);
      if (mC && kit !== 'refinery') items.push(mC, string(mA, mC, R(1.2, 1.8), tint + 1, 1), string(mB, mC, R(1.2, 1.8), tint + 2, 1)); // (a pump station has its flare stack there)
      if (kit === 'ice') {
        // an ice camp: snow domes with a lit doorway, a brazier between them and the road, drums and crates
        const w1 = R(3.7, 4.5), d1 = put('dome', flip * -R(6.5, 8), R(4.5, 6.5), 4.8, w1, w1 * 0.72, tint, 0, R(-0.5, 0.5)); if (d1) items.push(d1);
        if (rnd() < 0.8) { const w2 = R(3.1, 3.8), d2 = put('dome', flip * R(6, 8), R(5.5, 7.5), 4.2, w2, w2 * 0.72, tint + 2, 0, R(-0.5, 0.5)); if (d2) items.push(d2); }
        const w3 = R(2.5, 3), d3 = put('dome', flip * R(-1.5, 1.5), 11.5, 3.4, w3, w3 * 0.72, tint + 3, 1, R(-0.5, 0.5)); if (d3 && !mC) items.push(d3);
        const f0 = put('fire', R(-1.5, 1.5), -3.5, 1.2, R(1.5, 1.9), TRIPOD, 0); if (f0) items.push(f0);
        for (let j = 0, n = 3 + Math.floor(R(0, 3)); j < n; j++) { const jr = put('jar', R(-5, 5), R(-1, 2.5), 0.6, R(0.9, 1.3), 0, j, j < 2 ? 0 : 1); if (jr) items.push(jr); }
        const site: AmbSite = { kind: 'camp', path: pathNo, i, side, x, y, z, r: CAMP_R, yaw, top: Math.max(mA.y + mA.h, mB.y + mB.h) - y + 1 };
        all.push({ site, rank: rnd01(seed, k * 2 + 1), items }); used.push({ x, z, r: CAMP_R });
        return true;
      }
      if (kit === 'lava') {
        // a volcano watch: one or two shelters, a row of heat shields behind them, a bowl of embers, tanks and crates
        const r1 = R(3.1, 3.7), b1 = put('bunker', flip * -R(6.5, 8), R(4, 5.5), 4.8, r1, R(7, 9), tint, 0, R(-0.4, 0.4)); if (b1) items.push(b1);
        if (rnd() < 0.7) { const r2 = R(2.7, 3.2), b2 = put('bunker', flip * R(6.5, 8), R(4.5, 6), 4.4, r2, R(5.5, 7), tint + 2, 0, R(-0.4, 0.4)); if (b2) items.push(b2); }
        const sh = put('shield', R(-1.5, 1.5), 10.5, 2.5, R(8.4, 9.6), R(5.6, 7), tint + 1, 0, R(-0.25, 0.25)); if (sh) items.push(sh);
        const f0 = put('fire', R(-1.5, 1.5), -3.5, 1.2, R(1.5, 1.9), TRIPOD, 0); if (f0) items.push(f0);
        for (let j = 0, n = 3 + Math.floor(R(0, 3)); j < n; j++) { const jr = put('jar', R(-5, 5), R(-1, 2), 0.6, R(0.9, 1.3), 0, j, j < 2 ? 0 : 1); if (jr) items.push(jr); }
        const site: AmbSite = { kind: 'camp', path: pathNo, i, side, x, y, z, r: CAMP_R, yaw, top: Math.max(mA.y + mA.h, mB.y + mB.h) - y + 1 };
        all.push({ site, rank: rnd01(seed, k * 2 + 1), items }); used.push({ x, z, r: CAMP_R });
        return true;
      }
      if (kit === 'sea') {
        // a post of the coast guard on the beach: a shade sail towards the road, one or two sea marks hauled ashore, a boat on two
        // logs behind them, a bowl of embers, drums and crates
        const sl = put('sail', R(-2, 2), -1, 5, R(8.5, 10.5), R(3.6, 4.2), tint + 1, 0, R(-0.3, 0.3)); if (sl) items.push(sl);
        const b1 = put('buoy', flip * -R(6.5, 8), R(5, 6.5), 2.2, R(1.25, BUOY_R[1]), R(3.3, BUOY_H[1]), tint, 0, R(0, 6.28)); if (b1) items.push(b1);
        if (rnd() < 0.7) { const b2 = put('buoy', flip * R(6.5, 8), R(5.5, 7), 2.0, R(BUOY_R[0], 1.3), R(BUOY_H[0], 3.4), tint + 1, 0, R(0, 6.28)); if (b2) items.push(b2); }
        const bt = put('canoe', flip * R(-1.5, 1.5), R(10, 11.5), 2.8, R(5.6, 6.6), 0, tint + 1, 1, Math.PI / 2 + R(-0.3, 0.3)); if (bt) items.push(bt);
        const f0 = put('fire', -flip * R(4, 5.5), -8, 1.2, R(1.5, 1.9), TRIPOD, 0); if (f0) items.push(f0);
        for (let j = 0, n = 3 + Math.floor(R(0, 3)); j < n; j++) { const jr = put('jar', R(-5, 5), R(1.5, 4), 0.6, R(0.9, 1.3), 0, j, j < 2 ? 0 : 1); if (jr) items.push(jr); }
        const site: AmbSite = { kind: 'camp', path: pathNo, i, side, x, y, z, r: CAMP_R, yaw, top: Math.max(mA.y + mA.h, mB.y + mB.h) - y + 1 };
        all.push({ site, rank: rnd01(seed, k * 2 + 1), items }); used.push({ x, z, r: CAMP_R });
        return true;
      }
      if (kit === 'crystal') {
        // a camp of crystal prospectors: a drill rig behind, one or two living capsules on legs, open crates of raw crystal towards
        // the road, a bowl of embers, drums and crates
        const rg = put('rig', flip * R(-1.5, 1.5), R(8.5, 10), 2.6, 0, R(RIG_H[0], RIG_H[1]), tint, 0, R(-0.4, 0.4)); if (rg) items.push(rg);
        const w1 = R(2.7, 3.1), c1 = put('cabin', flip * -R(7, 8.5), R(4, 5.5), 4.4, w1, R(CABIN_FLOOR[0], CABIN_FLOOR[1]), tint + 1, 0, R(-0.4, 0.4)); if (c1) items.push(c1);
        if (rnd() < 0.7) { const w2 = R(2.3, 2.7), c2 = put('cabin', flip * R(7, 8.5), R(4.5, 6), 4.0, w2, R(CABIN_FLOOR[0], CABIN_FLOOR[1]), tint + 3, 0, R(-0.4, 0.4)); if (c2) items.push(c2); }
        const f0 = put('fire', R(-1.5, 1.5), -3.5, 1.2, R(1.5, 1.9), TRIPOD, 0); if (f0) items.push(f0);
        for (let j = 0, n = 2 + Math.floor(R(0, 2)); j < n; j++) { const o = put('ore', (j & 1 ? 1 : -1) * R(2.5, 5.5), R(-2.5, 0), 0.9, R(1.2, 1.6), 0, Math.floor(R(0, 4)), j < 1 ? 0 : 1, R(-0.6, 0.6)); if (o) items.push(o); }
        for (let j = 0, n = 2 + Math.floor(R(0, 3)); j < n; j++) { const jr = put('jar', R(-5, 5), R(0.5, 3), 0.6, R(0.9, 1.3), 0, j, j < 2 ? 0 : 1); if (jr) items.push(jr); }
        const site: AmbSite = { kind: 'camp', path: pathNo, i, side, x, y, z, r: CAMP_R, yaw, top: Math.max(mA.y + mA.h, mB.y + mB.h, rg ? rg.y + rg.h + 1 : 0) - y + 1 };
        all.push({ site, rank: rnd01(seed, k * 2 + 1), items }); used.push({ x, z, r: CAMP_R });
        return true;
      }
      if (kit === 'refinery') {
        // a pump station of the methane workers: a flare stack behind – its flame is the fire of the station –, one or two ball
        // tanks on legs, valve crosses towards the road, drums and crates
        const st = put('stack', flip * R(-1.5, 1.5), R(8.5, 10), 2.4, R(STACK_FLAME[0], STACK_FLAME[1]), R(STACK_H[0], STACK_H[1]), tint, 0, R(-0.4, 0.4)); if (st) items.push(st);
        const r1 = R(2.1, TANK_R[1]), t1 = put('tank', flip * -R(7, 8.5), R(4, 5.5), 4.4, r1, R(TANK_LEGS[0], TANK_LEGS[1]), tint + 1, 0, R(-0.9, 0.9)); if (t1) items.push(t1);
        if (rnd() < 0.5) { const r2 = R(TANK_R[0], 2.1), t2 = put('tank', flip * R(7, 8.5), R(4.5, 6), 4.0, r2, R(TANK_LEGS[0], TANK_LEGS[1]), tint + 3, 0, R(-0.9, 0.9)); if (t2) items.push(t2); }
        for (let j = 0, n = 1 + Math.floor(R(0, 2)); j < n; j++) { const vl = put('valve', (j & 1 ? 1 : -1) * R(2.5, 5.5), R(-2.5, 0), 0.9, R(1.0, 1.3), 0, Math.floor(R(0, 4)), j < 1 ? 0 : 1, R(-0.6, 0.6)); if (vl) items.push(vl); }
        for (let j = 0, n = 2 + Math.floor(R(0, 3)); j < n; j++) { const jr = put('jar', R(-5, 5), R(0.5, 3), 0.6, R(0.9, 1.3), 0, j, j < 2 ? 0 : 1); if (jr) items.push(jr); }
        const site: AmbSite = { kind: 'camp', path: pathNo, i, side, x, y, z, r: CAMP_R, yaw, top: Math.max(mA.y + mA.h, mB.y + mB.h, st ? st.y + st.h + st.w * 2.1 : 0) - y + 1 };
        all.push({ site, rank: rnd01(seed, k * 2 + 1), items }); used.push({ x, z, r: CAMP_R });
        return true;
      }
      if (kit === 'jungle') {
        // a village of the river people: one or two huts on stilts, a dugout on two logs behind them, a bowl of embers, baskets
        const w1 = R(2.6, 3.1), h1 = put('hut', flip * -R(6.5, 8), R(4.5, 6), 4.6, w1, R(HUT_FLOOR[0], HUT_FLOOR[1]), tint, 0, R(-0.4, 0.4)); if (h1) items.push(h1);
        if (rnd() < 0.75) { const w2 = R(2.2, 2.6), h2 = put('hut', flip * R(6.5, 8), R(5, 6.5), 4.0, w2, R(HUT_FLOOR[0], HUT_FLOOR[1]), tint + 2, 0, R(-0.4, 0.4)); if (h2) items.push(h2); }
        if (!items.some(q => q.kind === 'hut')) { no('camp: huts'); continue; } // (2026-12-12: no village without a hut – masts alone stood on a bank of the redrawn Kronendach-Ring)
        // (the dugout lies between the huts and the third mast, which stands 1.5 m and more behind it – it needs no place of its own)
        const cn = put('canoe', flip * R(-1.5, 1.5), R(10, 11.5), 2.8, R(5.6, 6.6), 0, tint + 1, 1, Math.PI / 2 + R(-0.3, 0.3)); if (cn) items.push(cn);
        const f0 = put('fire', R(-1.5, 1.5), -3.5, 1.2, R(1.5, 1.9), TRIPOD, 0); if (f0) items.push(f0);
        for (let j = 0, n = 3 + Math.floor(R(0, 3)); j < n; j++) { const jr = put('jar', R(-5, 5), R(-1, 2.5), 0.6, R(0.9, 1.3), 0, j, j < 2 ? 0 : 1); if (jr) items.push(jr); }
        const site: AmbSite = { kind: 'camp', path: pathNo, i, side, x, y, z, r: CAMP_R, yaw, top: Math.max(mA.y + mA.h, mB.y + mB.h) - y + 1 };
        all.push({ site, rank: rnd01(seed, k * 2 + 1), items }); used.push({ x, z, r: CAMP_R });
        return true;
      }
      const aw = put('awning', R(-2, 2), -1, 5, R(8, 10), R(3.4, 3.9), tint + 1); if (aw) items.push(aw);
      const t1 = put('tent', flip * -R(7, 8.5), R(6, 7.5), 4.5, R(3.7, 4.6), R(4.8, 5.8), tint, 0, R(-0.5, 0.5)); if (t1) items.push(t1);
      if (rnd() < 0.75) { const t2 = put('tent', flip * R(6.5, 8.5), R(6.5, 8), 4.2, R(3.3, 4.1), R(4.4, 5.3), tint + 2, 0, R(-0.5, 0.5)); if (t2) items.push(t2); }
      const t3 = put('tent', flip * R(-1.5, 1.5), 11.5, 3.6, R(2.9, 3.4), R(4.0, 4.6), tint + 3, 1, R(-0.5, 0.5)); if (t3 && !mC) items.push(t3);
      const f1 = put('fire', -flip * R(4, 5.5), -8, 1.2, R(1.5, 1.9), TRIPOD, 0); if (f1) items.push(f1);
      if (rnd() < 0.6) { const f2 = put('fire', flip * R(4, 5.5), -8.5, 1.2, R(1.4, 1.7), TRIPOD, 0, rnd() < 0.5 ? 0 : 1); if (f2) items.push(f2); }
      for (let j = 0, n = 2 + Math.floor(R(0, 3)); j < n; j++) { const jr = put('jar', R(-4, 4), R(1.5, 4), 0.5, R(0.8, 1.3), 0, j, j < 2 ? 0 : 1); if (jr) items.push(jr); }
      const site: AmbSite = { kind: 'camp', path: pathNo, i, side, x, y, z, r: CAMP_R, yaw, top: Math.max(mA.y + mA.h, mB.y + mB.h) - y + 1 };
      all.push({ site, rank: rnd01(seed, k * 2 + 1), items }); used.push({ x, z, r: CAMP_R });
      return true;
    }
    return false;
  };

  const alpine = isAlpine(td.def.id);
  /** metres from the middle of the road to the place of a lookout on a mountain side, 0 = none there */
  const shelf = (q: Sample, side: number, low: number): number => {
    for (let b = SHELF[0]; b <= SHELF[1]; b += 2) {
      const l = q.hw + 0.6 + b, x = q.x + q.rx * side * l, z = q.z + q.rz * side * l, y = heightAt(x, z), up = y - (q.y - side * q.hw * q.bank);
      if (up > SHELF_TOP) return 0; if (up >= low && y - ground(x, z, 0.8) <= 1.6) return l;
    }
    return 0;
  };
  const lookout = (i: number, side: number, k: number): boolean => {
    // the wall under it: high enough all along the row of masts, no gap in it, no roof over the road (nobody would look up)
    let H = 0;
    for (let d = -13; d <= 13; d++) { const q = W(i + d), h = side < 0 ? q.hL : q.hR; if (!openRoad(q) || h < LOOK_WALL * 0.7 || (side < 0 ? q.rockL : q.rockR) || (q.tun ?? 0) > 0) return h >= LOOK_WALL * 0.7 ? no('lookout: roof, gap or rocks') : false; if (h > H) H = h; }
    const s = W(i); if ((side < 0 ? s.hL : s.hR) < LOOK_WALL) return false;
    const ox = s.rx * side, oz = s.rz * side, yaw = Math.atan2(-ox, -oz), behind = td.def.planet === 'Tatooine' ? Math.max(28, RIM_LEAN * H + RIM_BACK) /* (`canyon.ts`: up there the rim stands a good 25 m behind the road edge) */ : RIM_LEAN * H + RIM_BACK, low = Math.max(SHELF_LOW, H * 0.7 - 7), l = alpine ? shelf(s, side, low) : s.hw + 0.6 + behind, x = s.x + ox * (l + 1), z = s.z + oz * (l + 1);
    if (!l) return no('lookout: no shelf on the mountain side');
    if (roadGap(x, z) < GAP_CAP - 0.01) return no('lookout: a road');
    if (!roomAt(x, z, LOOK_R)) return no('lookout: taken');
    const rnd = mulberry32((seed ^ Math.imul(k + 29, 0x2c1b3c6d)) >>> 0), R = (a: number, b: number) => a + (b - a) * rnd();
    const y = heightAt(x, z), tint = Math.floor(R(0, 4));
    // a place on the rim: `a` metres along the road on the line of the masts; null where the land is not the top of the wall there
    const put = (kind: AmbItemKind, a: number, w: number, h: number, t: number, lod = 0) => {
      const j = i + Math.round(a / DS), q = W(j), hq = side < 0 ? q.hL : q.hR, qx = q.rx * side, qz = q.rz * side, lq = alpine ? shelf(q, side, low) : q.hw + 0.6 + behind;
      if (!lq) { no('lookout mast: no shelf on the mountain side'); return null; }
      const px = q.x + qx * lq, pz = q.z + qz * lq, rim = q.y - side * q.hw * q.bank + hq - 1;
      if (roadGap(px, pz) < GAP_CAP - 0.01) { no('lookout mast: a road'); return null; }
      const py = ground(px, pz, 0.8); if (heightAt(px, pz) - py > 2.5) { no('lookout mast: a cliff'); return null; }
      if (py < sea) { no('lookout mast: in the sea'); return null; }
      // (its foot is in sight, it needs no length below a rim. Only where the shelf lies far below the wall beside it does it grow until it looks over it)
      if (alpine) return item(kind, px, py, pz, yaw, w, h + (kind === 'mast' ? Math.max(0, Math.min(RIM_DEEP, W(i).y + H * 0.7 + RIM_MAST[0] - 8 - py - h)) : 0), t, lod);
      if (py < rim - (kit === 'lava' ? RIM_DEEP_LAVA : RIM_DEEP) || py > rim + (td.def.planet === 'Tatooine' ? 130 : 10)) { no(py < rim ? 'lookout mast: land far below the rim' : 'lookout mast: land above the rim'); return null; }
      return item(kind, px, py, pz, yaw, w, h + Math.max(0, rim - py), t, lod);
    };
    const masts = [-21, -7, 7, 21].map((a, n) => put('mast', a + R(-1, 1), 3, R(RIM_MAST[0], RIM_MAST[1]), tint + n));
    // (on the inside of a tight bend the row closes up: no two masts nearer than MAST_GAP)
    for (let n = 1, last = masts[0]; n < masts.length; n++) { const m = masts[n]; if (!m) continue; if (last && Math.hypot(m.x - last.x, m.z - last.z) < MAST_GAP) { masts[n] = null; no('lookout mast: too near to the next'); } else last = m; }
    if (masts.filter(m => m).length < 3) return no('lookout: masts');
    const items: (AmbItem & { lod: number })[] = [];
    masts.forEach((m, n) => { if (!m) return; items.push(m); const o = masts[n + 1], sag = R(1.6, 2.4); if (o && spans(m, o)) items.push(string(m, o, sag, tint + n)); });
    const f1 = put('fire', (rnd() < 0.5 ? -14 : 14) + R(-1, 1), R(1.9, 2.3), 6.5, 0), f2 = put('fire', R(-1.5, 1.5), R(1.8, 2.1), 6.0, 0, 1);
    if (f1) items.push(f1); if (f2) items.push(f2);
    const site: AmbSite = { kind: 'lookout', path: pathNo, i, side, x, y, z, r: LOOK_R, yaw, top: Math.max(...items.filter(q => q.kind === 'mast').map(m => m.y + m.h)) - y + 1 };
    all.push({ site, rank: rnd01(seed, k * 2), items }); used.push({ x, z, r: LOOK_R });
    return true;
  };

  td.paths.forEach((p, pn) => {
    if (p !== td.main && p.alt !== 'gorge') return;
    road = p; pathNo = pn;
    const n = p.samples.length, isMain = p === td.main, k0 = pn * 5000;
    let nextCamp = 30 + Math.floor(rnd01(seed, 9001 + pn) * 60), nextLook = 30 + Math.floor(rnd01(seed, 9002 + pn) * 40);
    for (let i = isMain ? 30 : 60, k = k0; i < n - (isMain ? 30 : 60); i += 12, k++) {
      const s = W(i);
      if (!openRoad(s) || (isMain && (idxDist(i, td.startIdx) < 45 || (!closed && idxDist(i, td.finishIdx) < 40)))) continue;
      const first = rnd01(seed, k + 4000) < 0.5 ? -1 : 1;
      for (const side of [first, -first]) {
        let mouth = false; for (let d = -40; d <= 40 && !mouth; d += 4) { const q = W(i + d); if (side < 0 ? q.openL : q.openR) mouth = true; }
        if (mouth) continue; // (the route that leaves there needs the room)
        if (isMain && i >= nextCamp && camp(i, side, k)) { nextCamp = i + Math.round(CAMP_STEP / DS * (0.8 + 0.4 * rnd01(seed, k + 6000))); break; }
        if (i >= nextLook && lookout(i, side, k)) { nextLook = i + Math.round(LOOK_STEP / DS * (0.8 + 0.4 * rnd01(seed, k + 7000))); break; }
      }
    }
  });
  road = td.main; pathNo = 0;

  // what belongs to the road and not to a site (`site` −1) – marker poles (kit 'ice'): along the open main road, on every side
  // that has no wall – nowhere near a camp, a mouth or another road
  const poles: (AmbItem & { lod: number })[] = [];
  if (kit === 'ice') for (let i = 40, n = 0, st = Math.round(POLE_STEP / DS); i < N - 40; i += st, n++) {
    const s = W(i);
    if (!openRoad(s) || idxDist(i, td.startIdx) < 30 || (!closed && idxDist(i, td.finishIdx) < 30)) { no('pole: no open road'); continue; }
    for (const side of [-1, 1]) {
      const rocks = side < 0 ? s.rockL : s.rockR, wall = side < 0 ? s.hL : s.hR;
      if (wall >= (rocks ? POLE_ROCK : 1.5)) { no(rocks ? 'pole: high rocks' : 'pole: wall'); continue; }
      let mouth = false; for (let d = -30; d <= 30 && !mouth; d += 6) { const q = W(i + d); if (side < 0 ? q.openL : q.openR) mouth = true; }
      if (mouth) { no('pole: mouth'); continue; }
      const l = s.hw + AMB_CLEAR + 0.6, px = s.x + s.rx * side * l, pz = s.z + s.rz * side * l;
      if (roadGap(px, pz) < AMB_CLEAR) { no('pole: a road'); continue; }
      if (!roomAt(px, pz, 1)) { no('pole: taken'); continue; }
      const py = heightAt(px, pz), edgeY = s.y - side * s.hw * s.bank;
      if (py > edgeY + POLE_UP || py < edgeY - POLE_DOWN) { no(py > edgeY ? 'pole: above the road' : 'pole: below the road'); continue; }
      poles.push(item('pole', px, py, pz, 0, (i * DS / POLE_WAVE) % 1, Math.max(POLE_H, rocks ? wall + POLE_OVER : 0) + Math.max(0, edgeY - py), side < 0 ? 0 : 1, n & 1));
    }
  }

  // spatter cones (kit 'lava'): beside the open main road on alternating sides, beyond the trench – not behind a wall, at a mouth,
  // near another road or in a camp. A cone stands on the lowest ground under it and is taller where that lies below the road.
  if (kit === 'lava') for (let i = 60, n = 0, st = Math.round(CONE_STEP / DS); i < N - 60; i += st, n++) {
    const s = W(i);
    if (!openRoad(s) || idxDist(i, td.startIdx) < 60 || (!closed && idxDist(i, td.finishIdx) < 60)) { no('cone: no open road'); continue; }
    for (const side of n & 1 ? [1, -1] : [-1, 1]) {
      const rocks = side < 0 ? s.rockL : s.rockR, wall = side < 0 ? s.hL : s.hR;
      if (wall >= (rocks ? POLE_ROCK : 1.5)) { no(rocks ? 'cone: high rocks' : 'cone: wall'); continue; }
      let mouth = false; for (let d = -40; d <= 40 && !mouth; d += 8) { const q = W(i + d); if (side < 0 ? q.openL : q.openR) mouth = true; }
      if (mouth) { no('cone: mouth'); continue; }
      const edgeY = s.y - side * s.hw * s.bank, h0 = CONE_H[0] + (CONE_H[1] - CONE_H[0]) * rnd01(seed, 13000 + n), off = LAVA_NEAR + CONE_OFF[0] + (CONE_OFF[1] - CONE_OFF[0]) * rnd01(seed, 12000 + n);
      // (its size depends on the ground under it, and the ground on where it stands: three rounds settle that)
      let h = h0, r = CONE_R[0] + CONE_R[1] * h, px = 0, pz = 0, py = 0, top = 0;
      for (let pass = 0; pass < 3; pass++) {
        const l = s.hw + off + r; px = s.x + s.rx * side * l; pz = s.z + s.rz * side * l; py = top = heightAt(px, pz);
        for (let a = 0; a < 8; a++) { const g = heightAt(px + Math.sin(a * 0.7854) * r, pz + Math.cos(a * 0.7854) * r); if (g < py) py = g; if (g > top) top = g; }
        h = Math.min(CONE_MAX, h0 + Math.max(0, edgeY - py) * CONE_GROW); r = CONE_R[0] + CONE_R[1] * h;
      }
      if (py > edgeY + CONE_UP || py < edgeY - CONE_DOWN) { no(py > edgeY ? 'cone: above the road' : 'cone: below the road'); continue; }
      if (top - py > CONE_SLOPE * h) { no('cone: slope'); continue; }
      if (roadGap(px, pz, LAVA_NEAR + r + 1) < LAVA_NEAR + r - 0.5) { no('cone: a road'); continue; }
      if (!roomAt(px, pz, r)) { no('cone: taken'); continue; }
      poles.push(item('cone', px, py, pz, rnd01(seed, 14000 + n) * 6.283, r, h, n, poles.length & 1, i)); used.push({ x: px, z: pz, r });
      break;
    }
  }

  // glow mushrooms (kit 'jungle'): clumps beside the open main road on alternating sides – not behind a wall, at a mouth, near
  // another road, in a camp or on a steep bank (SHROOM_SLOPE). A mushroom stands on the lowest ground under its stem and is as much
  // taller as that lies below the road.
  if (kit === 'jungle') for (let i = 50, n = 0, st = Math.round(SHROOM_STEP / DS); i < N - 50; i += st, n++) {
    const s = W(i);
    if (!openRoad(s) || idxDist(i, td.startIdx) < 40 || (!closed && idxDist(i, td.finishIdx) < 40)) { no('shroom: no open road'); continue; }
    for (const side of n & 1 ? [1, -1] : [-1, 1]) {
      const rocks = side < 0 ? s.rockL : s.rockR, wall = side < 0 ? s.hL : s.hR;
      if (wall >= (rocks ? POLE_ROCK : 1.5)) { no(rocks ? 'shroom: high rocks' : 'shroom: wall'); continue; }
      let mouth = false; for (let d = -40; d <= 40 && !mouth; d += 8) { const q = W(i + d); if (side < 0 ? q.openL : q.openR) mouth = true; }
      if (mouth) { no('shroom: mouth'); continue; }
      const edgeY = s.y - side * s.hw * s.bank, glow = rnd01(seed, 31000 + Math.floor(n / SHROOM_RUN)) < 0.5 ? 0 : 1;
      // one mushroom of the clump: `a` metres along the road, its cap ends `b` metres beyond the road edge; null where it cannot stand
      const one = (a: number, b: number, show: number, k: number, lod: number) => {
        // (its size depends on the ground under it, and the ground on where it stands: three rounds settle that. Its cap is a
        //  third of its radius thick: over a row of rocks the whole cap shows.)
        let r = SHROOM_CAP * show, h = show, px = 0, pz = 0, py = 0;
        for (let pass = 0; pass < 3; pass++) {
          const l = s.hw + b + r; px = s.x + s.tx * a + s.rx * side * l; pz = s.z + s.tz * a + s.rz * side * l; py = ground(px, pz, 0.8);
          h = Math.max(show, rocks ? wall + SHROOM_OVER + r * 0.35 : 0) + Math.max(0, edgeY - py); r = Math.max(SHROOM_CAP * show, SHROOM_WIDE * h);
        }
        if (heightAt(px, pz) - py > SHROOM_SLOPE) { no('shroom: steep bank'); return null; }
        if (py > edgeY + SHROOM_UP || py < edgeY - SHROOM_DOWN) { no(py > edgeY ? 'shroom: above the road' : 'shroom: below the road'); return null; }
        if (roadGap(px, pz) < Math.min(GAP_CAP - 0.5, AMB_CLEAR + r - 0.5)) { no('shroom: a road'); return null; }
        if (!roomAt(px, pz, r)) { no('shroom: taken'); return null; }
        return item('shroom', px, py, pz, rnd01(seed, 32000 + n * 7 + k) * 6.283, r, h, glow + (k ? 0 : 2), lod, n);
      };
      const h0 = SHROOM_H[0] + (SHROOM_H[1] - SHROOM_H[0]) * rnd01(seed, 33000 + n), big = one(0, SHROOM_OFF, h0, 0, n & 1);
      if (!big) continue;
      poles.push(big); used.push({ x: big.x, z: big.z, r: big.w });
      for (let k = 1; k <= 2; k++) {
        // (a smaller one stands beside the big one along the road, its cap a little further from the road and lower)
        const f = SHROOM_SMALL[0] + (SHROOM_SMALL[1] - SHROOM_SMALL[0]) * rnd01(seed, 34000 + n * 3 + k), dir = k === 1 ? 1 : -1, rs = Math.max(SHROOM_CAP * h0 * f, SHROOM_WIDE * (h0 * f + big.h - h0));
        const sm = one(dir * (big.w + rs + 0.5 + 1.5 * rnd01(seed, 35000 + n * 3 + k)), SHROOM_OFF + 1 + 3.5 * rnd01(seed, 36000 + n * 3 + k), h0 * f, k, k === 1 ? n & 1 : 1);
        if (sm) { poles.push(sm); used.push({ x: sm.x, z: sm.z, r: sm.w }); }
      }
      break;
    }
  }

  // beacons (kit 'sea'): beside the open main road on alternating sides – red to the left, green to the right, the marks of a
  // fairway. Not behind a wall, at a mouth, near another road, in a camp or on a steep shore (BEACON_SLOPE). A beacon may stand in
  // the shallows: its foot on the sea bed, as much taller as that lies below the road.
  if (kit === 'sea') for (let i = 50, n = 0, st = Math.round(BEACON_STEP / DS); i < N - 50; i += st, n++) {
    const s = W(i);
    if (!openRoad(s) || idxDist(i, td.startIdx) < 40 || (!closed && idxDist(i, td.finishIdx) < 40)) { no('beacon: no open road'); continue; }
    for (const side of n & 1 ? [1, -1] : [-1, 1]) {
      const rocks = side < 0 ? s.rockL : s.rockR, wall = side < 0 ? s.hL : s.hR;
      if (wall >= (rocks ? POLE_ROCK : 1.5)) { no(rocks ? 'beacon: high rocks' : 'beacon: wall'); continue; }
      let mouth = false; for (let d = -40; d <= 40 && !mouth; d += 8) { const q = W(i + d); if (side < 0 ? q.openL : q.openR) mouth = true; }
      if (mouth) { no('beacon: mouth'); continue; }
      const l = s.hw + AMB_CLEAR + 1.2, px = s.x + s.rx * side * l, pz = s.z + s.rz * side * l;
      if (roadGap(px, pz) < AMB_CLEAR) { no('beacon: a road'); continue; }
      if (!roomAt(px, pz, 1.4)) { no('beacon: taken'); continue; }
      const py = ground(px, pz, 1), edgeY = s.y - side * s.hw * s.bank;
      if (heightAt(px, pz) - py > BEACON_SLOPE) { no('beacon: steep shore'); continue; }
      if (py > edgeY + BEACON_UP || py < edgeY - BEACON_DOWN) { no(py > edgeY ? 'beacon: above the road' : 'beacon: below the road'); continue; }
      const show = BEACON_H[0] + (BEACON_H[1] - BEACON_H[0]) * rnd01(seed, 51000 + n);
      poles.push(item('beacon', px, py, pz, rnd01(seed, 52000 + n) * 6.283, rnd01(seed, 53000 + n), Math.max(show, rocks ? wall + BEACON_OVER : 0) + Math.max(0, edgeY - py), side < 0 ? 0 : 1, (n >> 1) & 1)); used.push({ x: px, z: pz, r: 1.4 }); // (lod by PAIRS of candidates: a lower detail keeps red and green alike)
      break;
    }
  }

  // way crystals (kit 'crystal'): beside the open main road on alternating sides – not behind a wall, at a mouth, near another road,
  // in a camp or on a steep bank (STELE_SLOPE). A way crystal stands on the lowest ground under it and is as much taller as that
  // lies below the road.
  if (kit === 'crystal') for (let i = 50, n = 0, st = Math.round(STELE_STEP / DS); i < N - 50; i += st, n++) {
    const s = W(i);
    if (!openRoad(s) || idxDist(i, td.startIdx) < 40 || (!closed && idxDist(i, td.finishIdx) < 40)) { no('stele: no open road'); continue; }
    for (const side of n & 1 ? [1, -1] : [-1, 1]) {
      const rocks = side < 0 ? s.rockL : s.rockR, wall = side < 0 ? s.hL : s.hR;
      if (wall >= (rocks ? POLE_ROCK : 1.5)) { no(rocks ? 'stele: high rocks' : 'stele: wall'); continue; }
      let mouth = false; for (let d = -40; d <= 40 && !mouth; d += 8) { const q = W(i + d); if (side < 0 ? q.openL : q.openR) mouth = true; }
      if (mouth) { no('stele: mouth'); continue; }
      const l = s.hw + AMB_CLEAR + 1.6, px = s.x + s.rx * side * l, pz = s.z + s.rz * side * l;
      if (roadGap(px, pz) < AMB_CLEAR) { no('stele: a road'); continue; }
      if (!roomAt(px, pz, 1.8)) { no('stele: taken'); continue; }
      const py = ground(px, pz, 1.2), edgeY = s.y - side * s.hw * s.bank;
      if (heightAt(px, pz) - py > STELE_SLOPE) { no('stele: steep bank'); continue; }
      if (py > edgeY + STELE_UP || py < edgeY - STELE_DOWN) { no(py > edgeY ? 'stele: above the road' : 'stele: below the road'); continue; }
      const show = STELE_H[0] + (STELE_H[1] - STELE_H[0]) * rnd01(seed, 61000 + n);
      poles.push(item('stele', px, py, pz, rnd01(seed, 62000 + n) * 6.283, (i * DS / STELE_WAVE) % 1, Math.max(show, rocks ? wall + STELE_OVER : 0) + Math.max(0, edgeY - py), rnd01(seed, 63000 + Math.floor(n / STELE_RUN)) < 0.5 ? 0 : 1, (n >> 1) & 1)); used.push({ x: px, z: pz, r: 1.8 }); // (lod by PAIRS of candidates: a lower detail keeps both sides of the road)
      break;
    }
  }

  // gas flares (kit 'refinery'): along the open main road, on alternating sides – nowhere near a station, a mouth or another road
  if (kit === 'refinery') for (let i = 50, n = 0, st = Math.round(VENT_STEP / DS); i < N - 50; i += st, n++) {
    const s = W(i);
    if (!openRoad(s) || idxDist(i, td.startIdx) < 40 || (!closed && idxDist(i, td.finishIdx) < 40)) { no('vent: no open road'); continue; }
    for (const side of n & 1 ? [1, -1] : [-1, 1]) {
      const rocks = side < 0 ? s.rockL : s.rockR, wall = side < 0 ? s.hL : s.hR;
      if (wall >= (rocks ? POLE_ROCK : 1.5)) { no(rocks ? 'vent: high rocks' : 'vent: wall'); continue; }
      let mouth = false; for (let d = -40; d <= 40 && !mouth; d += 8) { const q = W(i + d); if (side < 0 ? q.openL : q.openR) mouth = true; }
      if (mouth) { no('vent: mouth'); continue; }
      const l = s.hw + AMB_CLEAR + 1.2, px = s.x + s.rx * side * l, pz = s.z + s.rz * side * l;
      if (roadGap(px, pz) < AMB_CLEAR) { no('vent: a road'); continue; }
      if (!roomAt(px, pz, 1.6)) { no('vent: taken'); continue; }
      const py = ground(px, pz, 1), edgeY = s.y - side * s.hw * s.bank;
      if (heightAt(px, pz) - py > VENT_SLOPE) { no('vent: steep bank'); continue; }
      if (py > edgeY + VENT_UP || py < edgeY - VENT_DOWN) { no(py > edgeY ? 'vent: above the road' : 'vent: below the road'); continue; }
      const show = VENT_H[0] + (VENT_H[1] - VENT_H[0]) * rnd01(seed, 71000 + n);
      poles.push(item('vent', px, py, pz, rnd01(seed, 72000 + n) * 6.283, VENT_FLAME[0] + (VENT_FLAME[1] - VENT_FLAME[0]) * rnd01(seed, 73000 + n), Math.max(show, rocks ? wall + VENT_OVER : 0) + Math.max(0, edgeY - py), n % 3, (n >> 1) & 1)); used.push({ x: px, z: pz, r: 1.6 }); // (lod by PAIRS of candidates: a lower detail keeps both sides of the road)
      break;
    }
  }
  // will-o'-the-wisps (kit 'refinery'): over every lake basin the main road crosses, towards both shores and – with more detail –
  // out on the liquid beyond the road edge
  if (kit === 'refinery') for (let i = 0, c = 0, st = Math.max(1, Math.round(WISP_STEP / DS)); i < N; i += st, c++) {
    const s = W(i); if (!s.lake || s.roof > 0 || s.bridge || s.underpass) continue;
    // (2026-12-12: on the inside of a tight bend a wisp lies nearer to the road behind the bend than to its own sample – on the
    // Methan-Derby 87 m inside the west ear, beside road without liquid 16 samples behind the swamp; on the Malastare-100-Sprint
    // over the road itself, in the right angle behind the methane lake. The road a wisp is nearest to has to be a lake sample.)
    const overLake = (wx: number, wz: number) => {
      let bj = i, bd = Infinity; for (let d = -WISP_NEAR; d <= WISP_NEAR; d++) { const q = W(i + d), dd = (q.x - wx) * (q.x - wx) + (q.z - wz) * (q.z - wz); if (dd < bd) { bd = dd; bj = i + d; } }
      const nq = W(bj); return !!nq.lake && !(nq.roof > 0) && !nq.bridge && !nq.underpass;
    };
    for (const side of [-1, 1]) {
      const k = c * 2 + (side > 0 ? 1 : 0), a = (rnd01(seed, 75000 + k) - 0.5) * WISP_STEP, far = (side < 0 ? s.lakeL : s.lakeR) ?? 0;
      const l = s.hw * (WISP_OFF[0] + (WISP_OFF[1] - WISP_OFF[0]) * rnd01(seed, 74000 + k)) * side;
      // (over the road: such a wisp loses its shift along the road)
      const sh0 = overLake(s.x + s.rx * l + s.tx * a, s.z + s.rz * l + s.tz * a) ? 1 : 0;
      poles.push(item('wisp', s.x + s.rx * l + s.tx * a * sh0, s.lakeY ?? s.y, s.z + s.rz * l + s.tz * a * sh0, 0, WISP_FLAME[0] + (WISP_FLAME[1] - WISP_FLAME[0]) * rnd01(seed, 76000 + k), 0, 0, c & 1));
      if (far >= WISP_SHORE) {
        // (out on the liquid: it first loses its shift along the road, then moves in towards its shore; one that finds no place is left out)
        const out = far * (0.15 + 0.65 * rnd01(seed, 74500 + k)); let wx = 0, wz = 0, okW = false;
        for (const [f, sh] of [[1, 1], [1, 0], [0.6, 0], [0.3, 0]]) {
          const l2 = (s.hw + Math.max(out * f, Math.min(out, 1.5))) * side; wx = s.x + s.rx * l2 - s.tx * a * sh; wz = s.z + s.rz * l2 - s.tz * a * sh;
          if (overLake(wx, wz)) { okW = true; break; }
        }
        if (!okW) continue;
        poles.push(item('wisp', wx, s.lakeY ?? s.y, wz, 0, WISP_FLAME[0] + (WISP_FLAME[1] - WISP_FLAME[0]) * rnd01(seed, 76200 + k), 0, 0, 1));
      }
    }
  }

  const keep = share(detail), rich = detail >= 1.25;
  for (const a of all) {
    if (a.rank >= keep) continue;
    const n = out.sites.length; out.sites.push(a.site);
    for (const it of a.items) if (!it.lod || rich) out.items.push({ kind: it.kind, site: n, x: it.x, y: it.y, z: it.z, yaw: it.yaw, w: it.w, h: it.h, tint: it.tint, x2: it.x2, y2: it.y2, z2: it.z2 });
  }
  for (const it of poles) if (!it.lod || rich) out.items.push({ kind: it.kind, site: -1, x: it.x, y: it.y, z: it.z, yaw: it.yaw, w: it.w, h: it.h, tint: it.tint, x2: it.x2, y2: 0, z2: 0 });
  return out;
}

// ---------------------------------------------------------------- building it ----------------------------------------------------------------
type Disp = { dispose: () => void }[];
type RGB = [number, number, number];
/** cloth: canvas, ochre, rust, indigo, bleached · wood, iron, fired clay, the dark of a tent door */
const CLOTH: RGB[] = [[0.74, 0.63, 0.45], [0.66, 0.42, 0.18], [0.5, 0.2, 0.11], [0.18, 0.24, 0.4], [0.62, 0.56, 0.5]];
const WOOD: RGB = [0.3, 0.21, 0.13], IRON: RGB = [0.13, 0.12, 0.11], CLAY: RGB = [0.56, 0.36, 0.23], DOOR: RGB = [0.09, 0.07, 0.06];
/** the lamps of a string (warm white, amber, red, sea green) · the glow of a fire · embers. Nothing above 2.1: the bloom starts there
 *  (spec: no overexposure). */
const BULBS: RGB[] = [[2.1, 1.55, 0.8], [2.1, 0.95, 0.3], [1.9, 0.4, 0.22], [0.45, 1.5, 1.35]];
const FIRE: RGB = [2.0, 0.95, 0.35], EMBER: RGB = [1.5, 0.42, 0.1];
/** What a kit is made of: the cloth of tents and pennants · masts · the foot of a mast · the lamps of a string. */
interface Look { cloth: RGB[]; mast: RGB; foot: RGB; bulbs: RGB[] }
const LOOKS: Record<AmbKit, Look> = {
  camp: { cloth: CLOTH, mast: WOOD, foot: CLAY, bulbs: BULBS },
  // Ando Prime: the orange, red, yellow and blue of an expedition, grey metal, lamps in cold white, ice blue, amber and sea green
  ice: { cloth: [[0.86, 0.34, 0.07], [0.62, 0.1, 0.08], [0.88, 0.68, 0.12], [0.1, 0.22, 0.46], [0.8, 0.82, 0.86]], mast: [0.36, 0.38, 0.42], foot: [0.2, 0.21, 0.23], bulbs: [[1.75, 1.85, 2.1], [0.5, 1.35, 2.1], [2.1, 0.95, 0.3], [0.45, 1.5, 1.35]] },
  // Mustafar: heat foil in silver, signal yellow, black, signal red and white, dark steel, lamps in cold white, ice blue, pale
  // yellow and green – against the red of the lava
  lava: { cloth: [[0.72, 0.73, 0.71], [0.86, 0.68, 0.08], [0.1, 0.1, 0.11], [0.72, 0.1, 0.06], [0.84, 0.84, 0.82]], mast: [0.2, 0.2, 0.22], foot: [0.12, 0.11, 0.11], bulbs: [[1.6, 1.9, 2.1], [0.5, 1.45, 2.1], [2.0, 1.75, 0.8], [0.55, 1.9, 1.1]] },
  // Baroonda: cloth in saffron, crimson, turquoise, ivory and violet, bamboo on a foot of dark wood, lanterns in amber, pink,
  // jade and warm white
  jungle: { cloth: [[0.9, 0.55, 0.1], [0.62, 0.08, 0.12], [0.08, 0.5, 0.52], [0.85, 0.8, 0.66], [0.42, 0.2, 0.09]], mast: [0.55, 0.5, 0.25], foot: [0.2, 0.14, 0.09], bulbs: [[2.1, 1.3, 0.5], [2.0, 0.6, 0.75], [0.6, 1.9, 0.9], [2.1, 1.75, 0.9]] },
  // Aquilaris: sailcloth white, turquoise, coral, navy and sand, masts painted white on a foot of grey concrete, lamps in cold
  // white, turquoise, coral and warm white
  sea: { cloth: [[0.86, 0.86, 0.82], [0.06, 0.5, 0.55], [0.86, 0.3, 0.2], [0.08, 0.16, 0.36], [0.8, 0.7, 0.5]], mast: [0.7, 0.72, 0.72], foot: [0.3, 0.32, 0.34], bulbs: [[1.7, 1.95, 2.1], [0.4, 1.7, 1.9], [2.1, 0.75, 0.5], [2.1, 1.5, 0.7]] },
  // Ilum: the gear of prospectors in lime, white, teal, copper and graphite – lime is the one colour this violet world
  // does not have –, masts of pale steel on a dark foot, lamps in lime white, ice blue, warm white and magenta
  crystal: { cloth: [[0.5, 0.74, 0.12], [0.84, 0.84, 0.88], [0.05, 0.42, 0.46], [0.72, 0.36, 0.12], [0.14, 0.14, 0.18]], mast: [0.52, 0.54, 0.6], foot: [0.18, 0.17, 0.22], bulbs: [[1.6, 2.1, 0.9], [0.5, 1.7, 2.1], [2.1, 1.6, 0.9], [2.0, 0.6, 1.6]] },
  // Malastare: the gear of the methane workers in rust orange, hazard lime, cream, petrol and soot, masts of weathered steel on a
  // foot of concrete, lamps in amber, lime white, orange and sea green
  refinery: { cloth: [[0.74, 0.36, 0.09], [0.56, 0.76, 0.13], [0.82, 0.78, 0.62], [0.08, 0.32, 0.36], [0.15, 0.14, 0.13]], mast: [0.4, 0.4, 0.36], foot: [0.3, 0.3, 0.28], bulbs: [[2.1, 1.45, 0.55], [1.5, 2.1, 0.8], [2.1, 0.85, 0.35], [0.5, 1.9, 1.45]] },
};
/** a snow dome: its snow, the blocks of its foot and porch · the light in its doorway (not above 2.1) and the lamp over it ·
 *  a marker pole: its two stripes, its lamps (left of the road, right of the road) */
const SNOW: RGB = [0.86, 0.9, 0.95], SNOW_SHADE: RGB = [0.66, 0.76, 0.88], DOOR_GLOW: RGB = [1.25, 0.66, 0.24], DOOR_LAMP: RGB = [2.0, 1.25, 0.6];
const POLE_A: RGB = [0.9, 0.36, 0.06], POLE_B: RGB = [0.09, 0.09, 0.11], POLE_LAMPS: RGB[] = [[2.1, 0.95, 0.3], [0.45, 1.5, 1.35]];
/** a shelter: its concrete, the ribs on its vault · the cold light in its doorway and the lamp over it · a heat shield: its foil
 *  · a spatter cone: slag from its foot up to the rim of the crater · the lava in the crater and in the veins on the flanks, the
 *  glow over the crater, the walls of the crater in the light of the lava, a
 *  lump of the fountain when it leaves the crater, half way and when it falls back. Nothing above 2.1. */
const CONCRETE: RGB = [0.27, 0.26, 0.26], RIB: RGB = [0.13, 0.125, 0.125], DOOR_COLD: RGB = [0.5, 1.0, 1.35], DOOR_COLD_LAMP: RGB = [1.5, 1.9, 2.1], FOIL: RGB = [0.78, 0.6, 0.22];
const SLAG: RGB = [0.03, 0.027, 0.026], SLAG_WARM: RGB = [0.045, 0.03, 0.027], SLAG_HOT: RGB = [0.085, 0.036, 0.025], SLAG_RIM: RGB = [0.17, 0.055, 0.028];
const LAVA: RGB = [2.0, 0.6, 0.1], LAVA_RUN: RGB = [1.6, 0.4, 0.06], LAVA_GLOW: RGB = [1.9, 0.62, 0.14], CRATER_WALL: RGB = [0.9, 0.2, 0.035];
const SPARK_HOT: RGB = [2.1, 1.45, 0.55], SPARK_MID: RGB = [2.0, 0.62, 0.12], SPARK_COOL: RGB = [0.85, 0.12, 0.03];
/** a hut on stilts: its stilts, braces and ladder, the planks of its floor, its walls of woven cane, the palm leaves of its roof
 *  (lower tier, upper tier) · the warm light in its doorway and the lantern beside the door · a dugout · a basket
 *  · a glow mushroom: its stem, its veil, the top of its cap (the brown of bark, like the tall fungi of glowCaps.ts; purple until step 2O) ·
 *  its gills (jade, violet) – they shine by day as well, so they are no brighter than a wall in the sun –, the glow under its cap,
 *  a spore. Nothing above 2.1. */
const STILT: RGB = [0.2, 0.14, 0.09], PLANK: RGB = [0.36, 0.27, 0.16], CANE: RGB = [0.52, 0.42, 0.23], THATCH: RGB = [0.4, 0.33, 0.15], THATCH_TOP: RGB = [0.27, 0.22, 0.1];
const HUT_GLOW: RGB = [1.3, 0.72, 0.26], HUT_LAMP: RGB = [2.0, 1.3, 0.6], HULL: RGB = [0.24, 0.16, 0.09], BASKET: RGB = [0.56, 0.44, 0.24];
const STEM: RGB = [0.62, 0.56, 0.42], VEIL: RGB = [0.72, 0.68, 0.55], CAP: RGB[] = [[0.2, 0.128, 0.07], [0.165, 0.1, 0.072]];
const GILL: RGB[] = [[0.25, 1.15, 0.8], [0.62, 0.36, 1.1]], SHROOM_GLOW: RGB[] = [[0.17, 0.82, 0.55], [0.62, 0.25, 0.86]], SPORE: RGB[] = [[0.6, 2.0, 1.3], [1.6, 0.75, 2.0]];
/** a beacon and a sea mark: their white paint, their concrete, the two colours of a fairway (left of the road red, right of it
 *  green) and the lamps in them · the hull of a boat of the coast guard. Nothing above 2.1. */
const MARK_WHITE: RGB = [0.84, 0.85, 0.84], MARK_FOOT: RGB = [0.34, 0.35, 0.36], MARK: RGB[] = [[0.72, 0.1, 0.08], [0.06, 0.46, 0.2]], MARK_LAMPS: RGB[] = [[2.1, 0.36, 0.26], [0.3, 2.0, 0.75]];
const BOAT: RGB = [0.82, 0.84, 0.84];
/** a way crystal and the raw crystal in a crate (violet, ice blue): they are drawn unlit, every face in its own shade (`facet`) –
 *  they shine by day as well, so the brightest face is no brighter than a wall in the sun – · the glow round a way crystal · a
 *  glint · the socket of a way crystal and its claws · a living capsule: its shell, the light in its doorway, the lamp over it ·
 *  the lamp on a drill rig · a crate of raw crystal. Nothing above 2.1. */
const GEM: RGB[] = [[0.4, 0.1, 0.82], [0.09, 0.44, 0.9]], GEM_GLOW: RGB[] = [[1.45, 0.55, 2.0], [0.4, 1.35, 2.0]], GLINT: RGB[] = [[1.8, 1.4, 2.1], [1.3, 1.95, 2.1]];
const SOCKET: RGB = [0.11, 0.1, 0.14], CLAW: RGB = [0.3, 0.3, 0.36], SHELL: RGB = [0.76, 0.76, 0.82], CABIN_GLOW: RGB = [1.3, 0.85, 0.4], CABIN_LAMP: RGB = [2.0, 1.45, 0.75], RIG_LAMP: RGB = [2.1, 0.42, 0.22], CRATE: RGB = [0.17, 0.2, 0.22];
/** a pipe of rusty steel · the shell of a ball tank and the lamp on it · the face of a pressure light (green, amber: drawn unlit, so
 *  no brighter than a wall in the sun) and its lamp · a flame of methane: at its rim, in its core – and the glow round it.
 *  Nothing above 2.1. */
const PIPE: RGB = [0.27, 0.2, 0.16], TANK: RGB = [0.78, 0.76, 0.66], TANK_LAMP: RGB = [2.1, 1.5, 0.6], GAUGE: RGB[] = [[0.3, 1.0, 0.45], [1.0, 0.62, 0.2]], GAUGE_LAMP: RGB[] = [[0.5, 2.0, 0.75], [2.1, 1.3, 0.4]];
const GAS_RIM: RGB = [0.12, 0.5, 1.7], GAS_CORE: RGB = [0.75, 1.7, 2.0], GAS_GLOW: RGB = [0.4, 1.25, 2.0];
/** How much of the glow round a way crystal shows by day (1 = as at night). */
const GEM_DAY = 0.1;
/** How much of the glow under a mushroom cap / of a spore shows by day (1 = as at night). */
const SHROOM_DAY = 0.22, SPORE_DAY = 0.3;
/** How much of a lamp / of the glow of a fire / of a flame shows by day (1 = as at night). */
const LAMP_DAY = 0.07, GLOW_DAY = 0.3, FLAME_DAY = 0.8;
/** A lamp of the running light is drawn as large as at POLE_NEAR metres from there on, out to POLE_FAR times that distance. */
const POLE_NEAR = 60, POLE_FAR = 3.5;
/** The light a fire throws on the ground at night: factor on what is drawn there, and what is added on top (prison.ts: a spot of
 *  light is a factor, not an added disc) · radius of that patch (m). */
const POOL = 2.2, POOL_ADD = 0.05, POOL_R = 8.5;

export interface Ambience {
  spots: AmbSpots;
  /** 0 = day … 1 = night: the lamps come on, the fires light the ground */
  setLight: (k: number) => void;
  update: (t: number) => void;
  stats: { meshes: number; tris: number };
}

export function addAmbience(td: TrackData, group: THREE.Group, disp: Disp, heightAt: (x: number, z: number) => number, detail: number, seed: number, taken: { x: number; z: number; r: number }[] = []): Ambience {
  const spots = ambienceSpots(td, heightAt, detail, seed, taken), stats = { meshes: 0, tris: 0 };
  const kit = AMBIENCE[td.def.theme] ?? 'camp', look = LOOKS[kit], cloth = look.cloth;
  const night = uniform(0);
  const amb: Ambience = { spots, stats, update: () => { /* everything moves in the shaders */ }, setLight: (k: number) => { night.value = Math.max(0, Math.min(1, k)); } };
  if (!spots.items.length) return amb;
  const count = (o: THREE.Object3D, geo: THREE.BufferGeometry, n = 1) => { stats.meshes++; stats.tris += (geo.index ? geo.index.count : geo.attributes.position.count) / 3 * n; group.add(o); };
  const ONE = new THREE.Vector3(1, 1, 1), UP = new THREE.Vector3(0, 1, 0);
  const wind = rnd01(seed, 77) * Math.PI * 2; // the pennants of a world all fly the same way

  // ---- what stands: flat-shaded parts with one colour each, merged into a body and into what glows ----
  const solids: THREE.BufferGeometry[] = [], glows: THREE.BufferGeometry[] = [];
  const part = (list: THREE.BufferGeometry[], g: THREE.BufferGeometry, col: RGB, m: THREE.Matrix4) => {
    const n = g.index ? g.toNonIndexed() : g; if (n !== g) g.dispose();
    n.deleteAttribute('uv'); n.applyMatrix4(m); n.computeVertexNormals();
    const c = new Float32Array(n.attributes.position.count * 3); for (let i = 0; i < c.length; i += 3) { c[i] = col[0]; c[i + 1] = col[1]; c[i + 2] = col[2]; }
    n.setAttribute('color', new THREE.BufferAttribute(c, 3)); list.push(n);
  };
  /** like `part` into what glows, but every face gets its own shade of `col` (lit from one fixed side: `lo` in the shade … 1). What
   *  glows is drawn unlit: this is what shows the facets of a cut crystal. */
  const facet = (g: THREE.BufferGeometry, col: RGB, m: THREE.Matrix4, lo = 0.3) => {
    const n = g.index ? g.toNonIndexed() : g; if (n !== g) g.dispose();
    n.deleteAttribute('uv'); n.applyMatrix4(m); n.computeVertexNormals();
    const p = n.attributes.position, c = new Float32Array(p.count * 3), a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3();
    for (let i = 0; i + 2 < p.count; i += 3) {
      a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); d.fromBufferAttribute(p, i + 2).sub(a); b.cross(d).normalize();
      const k = lo + (1 - lo) * (0.5 + 0.5 * (b.x * 0.42 + b.y * 0.56 + b.z * 0.71));
      for (let j = 0; j < 3; j++) { c[(i + j) * 3] = col[0] * k; c[(i + j) * 3 + 1] = col[1] * k; c[(i + j) * 3 + 2] = col[2] * k; }
    }
    n.setAttribute('color', new THREE.BufferAttribute(c, 3)); glows.push(n);
  };
  /** a place in the frame `base`: moved by x, y, z, turned about the vertical by `ry`, then tilted about its own x axis by `rx` */
  const at = (base: THREE.Matrix4, x: number, y: number, z: number, ry = 0, rx = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0, 'YXZ')), ONE).premultiply(base);
  const frame = (it: AmbItem) => new THREE.Matrix4().makeRotationY(it.yaw).setPosition(it.x, it.y, it.z);
  const dim = (c: RGB, k: number): RGB => [c[0] * k, c[1] * k, c[2] * k];
  const flags: { x: number; y: number; z: number; len: number; hoist: number; col: RGB }[] = [];
  const flames: { x: number; y: number; z: number; w: number; h: number; hue: number }[] = []; // (hue: 0 a fire, 1 a flame of methane)
  const lamps: { x: number; y: number; z: number; size: number; col: RGB; fire: number }[] = [];
  const pools: { x: number; y: number; z: number }[] = [];
  const sparks: { x: number; y: number; z: number; size: number; vx: number; vy: number; vz: number; ph: number; rate: number; cph: number }[] = [];
  const spores: { x: number; y: number; z: number; size: number; rise: number; life: number; ph: number; sway: number; col: RGB }[] = [];

  for (const it of spots.items) {
    const B = frame(it);
    if (it.kind === 'tent') {
      // a round tent: wall, cone roof, a band under the eaves, the smoke ring, a dark door towards the road
      const r = it.w, h = it.h, wall = h * 0.36, c = cloth[it.tint % cloth.length], c2 = cloth[(it.tint + 2) % cloth.length];
      part(solids, new THREE.CylinderGeometry(r, r * 1.03, wall + SKIRT, 10, 1, true), c, at(B, 0, (wall - SKIRT) / 2, 0));
      part(solids, new THREE.ConeGeometry(r * 1.1, h - wall, 10, 1, true), dim(c, 0.88), at(B, 0, wall + (h - wall) / 2, 0));
      part(solids, new THREE.CylinderGeometry(r * 1.04, r * 1.04, 0.5, 10, 1, true), c2, at(B, 0, wall - 0.4, 0));
      part(solids, new THREE.CylinderGeometry(0.26, 0.4, 0.7, 6), WOOD, at(B, 0, h + 0.05, 0));
      part(solids, new THREE.BoxGeometry(1.5, 2.1, 0.3), DOOR, at(B, 0, 1.0, r * 0.97));
    } else if (it.kind === 'awning') {
      // four posts and a cloth in five stripes that sags between them; the edge towards the road hangs lower
      const w = it.w, d = w * 0.66, h = it.h, n = 5, top = (qz: number) => h + 0.4 - 0.55 * (qz + 1);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const ph = top(sz) + SKIRT; part(solids, new THREE.CylinderGeometry(0.08, 0.11, ph, 5), WOOD, at(B, sx * w / 2, ph / 2 - SKIRT, sz * d / 2)); }
      for (let k = 0; k < n; k++) {
        const g = new THREE.PlaneGeometry(w / n, d, 1, 4).rotateX(-Math.PI / 2), p = g.attributes.position, x0 = -w / 2 + (k + 0.5) * w / n;
        for (let v = 0; v < p.count; v++) { const px = p.getX(v) + x0, pz = p.getZ(v), qx = px / (w / 2), qz = pz / (d / 2); p.setXYZ(v, px, top(qz) - 0.5 * (1 - qx * qx) * (1 - qz * qz), pz); }
        part(solids, g, cloth[(it.tint + (k & 1 ? 2 : 0)) % cloth.length], B);
      }
    } else if (it.kind === 'mast') {
      const h = it.h;
      part(solids, new THREE.CylinderGeometry(0.1, 0.19, h + 1, 6), look.mast, at(B, 0, h / 2 - 0.5, 0));
      part(solids, new THREE.IcosahedronGeometry(0.24, 0), IRON, at(B, 0, h + 0.15, 0));
      part(solids, new THREE.CylinderGeometry(0.5, 0.68, 0.6, 6), look.foot, at(B, 0, 0.05, 0));
      // (on a canyon rim the pennants are half as large again: they are seen from 40 m below)
      const big = spots.sites[it.site]?.kind === 'lookout' ? RIM_FLAG : 1;
      for (let k = 0; k < it.w; k++) flags.push({ x: it.x, y: it.y + h - 0.45 * big - k * 1.6 * big, z: it.z, len: (k ? 2.5 : 3.4) * big, hoist: (k ? 1.0 : 1.3) * big, col: cloth[(it.tint + k) % 4] });
    } else if (it.kind === 'fire') {
      // an iron bowl full of embers – on a tripod in a camp, on a post on a canyon rim
      const h = it.h;
      if (h < 3) for (let k = 0; k < 3; k++) { const a = k * Math.PI * 2 / 3 + 0.4, len = Math.hypot(h, 0.75) + 0.4; part(solids, new THREE.CylinderGeometry(0.05, 0.06, len, 4), IRON, at(B, Math.sin(a) * 0.4, h / 2 - 0.2, Math.cos(a) * 0.4, a, -Math.atan2(0.75, h))); }
      else { part(solids, new THREE.CylinderGeometry(0.12, 0.2, h + 1, 6), look.mast, at(B, 0, h / 2 - 0.5, 0)); part(solids, new THREE.BoxGeometry(1.5, 0.12, 0.12), IRON, at(B, 0, h - 0.1, 0)); part(solids, new THREE.BoxGeometry(0.12, 0.12, 1.5), IRON, at(B, 0, h - 0.1, 0)); }
      part(solids, new THREE.CylinderGeometry(0.95, 0.5, 0.62, 9, 1, true), IRON, at(B, 0, h + 0.3, 0));
      part(solids, new THREE.CircleGeometry(0.5, 9).rotateX(Math.PI / 2), IRON, at(B, 0, h, 0));
      part(glows, new THREE.CircleGeometry(0.86, 9).rotateX(-Math.PI / 2), EMBER, at(B, 0, h + 0.5, 0));
      flames.push({ x: it.x, y: it.y + h + 0.42, z: it.z, w: it.w, h: it.w * 1.55, hue: 0 });
      lamps.push({ x: it.x, y: it.y + h + 0.5 + it.w * 0.55, z: it.z, size: it.w * 2.8, col: FIRE, fire: 1 });
      if (h < 3) pools.push({ x: it.x, y: it.y, z: it.z });
    } else if (it.kind === 'dome') {
      // a snow dome: a flattened half sphere on a ring of blocks that reaches into the ground, a low barrel of a porch towards the
      // road – dark inside, the warm light of the room behind it in its mouth, a lamp over the door
      const r = it.w, h = it.h, pr = Math.min(1.25, r * 0.36), pl = 2.1, pz = r * 0.86 + pl;
      part(solids, new THREE.SphereGeometry(r, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, h / r, 1), SNOW, B);
      part(solids, new THREE.CylinderGeometry(r * 1.02, r * 1.05, SKIRT + 0.5, 10, 1, true), SNOW_SHADE, at(B, 0, 0.25 - SKIRT / 2, 0));
      part(solids, new THREE.CylinderGeometry(pr, pr, pl, 8, 1, true, Math.PI / 2, Math.PI).rotateX(Math.PI / 2), SNOW_SHADE, at(B, 0, 0.35, pz - pl / 2));
      part(solids, new THREE.BoxGeometry(pr * 2, 0.35 + SKIRT, pl), SNOW_SHADE, at(B, 0, (0.35 - SKIRT) / 2, pz - pl / 2));
      part(solids, new THREE.CircleGeometry(pr * 0.94, 8, 0, Math.PI), DOOR, at(B, 0, 0.35, pz - 0.3));
      part(glows, new THREE.CircleGeometry(pr * 0.6, 6, 0, Math.PI), DOOR_GLOW, at(B, 0, 0.35, pz - 0.26));
      const lp = new THREE.Vector3(0, 0.35 + pr + 0.3, pz + 0.1).applyMatrix4(B);
      lamps.push({ x: lp.x, y: lp.y, z: lp.z, size: 1.7, col: DOOR_LAMP, fire: 0 });
    } else if (it.kind === 'pole') {
      // a marker pole: stripes of about 2 m from the top down (four-sided: 300 of them stand along a track), a lamp housing on
      // top; its lamp is one of the running light
      const h = it.h, n = Math.max(3, Math.round(h / 2)), L = (h + 0.6) / n;
      for (let k = 0; k < n; k++) part(solids, new THREE.CylinderGeometry(0.13, 0.15, L, 4, 1, true), k & 1 ? POLE_B : POLE_A, at(B, 0, h - (k + 0.5) * L, 0));
      part(solids, new THREE.BoxGeometry(0.5, 0.36, 0.5), IRON, at(B, 0, h + 0.18, 0));
      lamps.push({ x: it.x, y: it.y + h + 0.62, z: it.z, size: 2.9, col: POLE_LAMPS[it.tint & 1], fire: 2 + it.w });
    } else if (it.kind === 'bunker') {
      // a shelter: a barrel vault of concrete on a footing that reaches into the ground, two ribs over it, end walls, a dark
      // doorway towards the road with the cold light of the room behind it, a lamp over the door
      const r = it.w, L = it.h, y0 = 0.4, dr = Math.min(1.3, r * 0.42);
      part(solids, new THREE.CylinderGeometry(r, r, L, 8, 1, true, Math.PI / 2, Math.PI).rotateX(Math.PI / 2), CONCRETE, at(B, 0, y0, 0));
      for (const z of [-L / 4, L / 4]) part(solids, new THREE.CylinderGeometry(r * 1.05, r * 1.05, 0.55, 8, 1, true, Math.PI / 2, Math.PI).rotateX(Math.PI / 2), RIB, at(B, 0, y0, z));
      for (const z of [-L / 2, L / 2]) part(solids, new THREE.CircleGeometry(r, 8, 0, Math.PI), dim(CONCRETE, 0.86), at(B, 0, y0, z));
      part(solids, new THREE.BoxGeometry(r * 2 + 0.5, y0 + SKIRT, L + 0.4), dim(CONCRETE, 0.7), at(B, 0, (y0 - SKIRT) / 2, 0));
      part(solids, new THREE.CircleGeometry(dr, 8, 0, Math.PI), DOOR, at(B, 0, y0, L / 2 + 0.04));
      part(glows, new THREE.CircleGeometry(dr * 0.62, 6, 0, Math.PI), DOOR_COLD, at(B, 0, y0, L / 2 + 0.08));
      const lp = new THREE.Vector3(0, y0 + dr + 0.35, L / 2 + 0.2).applyMatrix4(B);
      lamps.push({ x: lp.x, y: lp.y, z: lp.z, size: 1.7, col: DOOR_COLD_LAMP, fire: 0 });
    } else if (it.kind === 'shield') {
      // a row of three heat shields: panels of foil that lean back, each on two struts
      const w = it.w, h = it.h, pw = (w - 0.6) / 3, lean = 0.2;
      for (let k = -1; k <= 1; k++) {
        const x = k * (pw + 0.3);
        part(solids, new THREE.BoxGeometry(pw, h, 0.14), FOIL, at(B, x, 0.5 + h / 2 * Math.cos(lean), -h / 2 * Math.sin(lean), 0, -lean));
        for (const sx of [-0.32, 0.32]) { const len = Math.hypot(h * 0.72, h * 0.42) + SKIRT; part(solids, new THREE.CylinderGeometry(0.07, 0.09, len, 4), look.mast, at(B, x + sx * pw, (h * 0.72 - SKIRT) / 2 + 0.3, -h * 0.36 - 0.5, 0, Math.atan2(h * 0.42, h * 0.72))); }
      }
    } else if (it.kind === 'cone') {
      // a spatter cone: rings of slag with an uneven outline (flat-shaded) that get steeper towards the top – black at the foot, dark
      // red with heat at the ragged rim –, a crater with glowing walls and lava in it, three to five veins of lava down the
      // flanks; the glow over the crater and the lumps of its fountain
      const r = it.w, h = it.h, seg = 12, sk = 1.4, id = it.tint;
      const RING: [number, number, RGB][] = [[1.15, -sk / h, SLAG], [0.74, 0.3, SLAG], [0.48, 0.62, SLAG_WARM], [0.35, 0.86, SLAG_HOT], [0.29, 1, SLAG_RIM]];
      const jig = (ring: number, k: number) => 0.84 + 0.32 * rnd01(seed, 20000 + id * 97 + ring * 13 + (k % seg));
      /** corner `k` of ring `j` in the frame of the cone (the rim is ragged: its corners differ in height) */
      const V = (j: number, k: number): [number, number, number] => { const a = (k % seg) / seg * Math.PI * 2, q = r * RING[j][0] * jig(j, k), y = h * RING[j][1] * (j === 4 ? 0.94 + 0.1 * rnd01(seed, 20500 + id * 97 + (k % seg)) : 1); return [Math.sin(a) * q, y, Math.cos(a) * q]; };
      const pos: number[] = [], col: number[] = [];
      const tri = (A: number[], B2: number[], C: number[], cA: RGB, cB: RGB, cC: RGB, k: number) => { pos.push(...A, ...B2, ...C); const m = 0.72 + 0.56 * rnd01(seed, 20800 + id * 97 + k); for (const c of [cA, cB, cC]) col.push(c[0] * m, c[1] * m, c[2] * m); };
      for (let j = 0; j < 4; j++) for (let k = 0; k < seg; k++) {
        const A = V(j, k), Bq = V(j, k + 1), C = V(j + 1, k), D = V(j + 1, k + 1), c0 = RING[j][2], c1 = RING[j + 1][2];
        tri(A, Bq, D, c0, c0, c1, j * 40 + k * 2); tri(A, D, C, c0, c1, c1, j * 40 + k * 2 + 1);
      }
      { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.applyMatrix4(B); g.computeVertexNormals(); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); solids.push(g); }
      // the crater: its walls fall from the rim to the lava, 16 % of the height further down
      const yl = h * 0.84, rl = r * 0.2, wallPos: number[] = [];
      for (let k = 0; k < seg; k++) { const a0 = k / seg * Math.PI * 2, a1 = (k + 1) / seg * Math.PI * 2, A = V(4, k), Bq = V(4, k + 1), C = [Math.sin(a0) * rl, yl, Math.cos(a0) * rl], D = [Math.sin(a1) * rl, yl, Math.cos(a1) * rl]; wallPos.push(...A, ...D, ...Bq, ...A, ...C, ...D); }
      { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(wallPos, 3)); part(glows, g, CRATER_WALL, B); }
      part(glows, new THREE.CircleGeometry(rl * 1.02, seg).rotateX(-Math.PI / 2), LAVA, at(B, 0, yl + 0.02, 0));
      for (let k = 0, nr = 3 + (id % 3); k < nr; k++) {
        // a vein: a strip down one face of every ring, a hand above the slag – from the middle of the upper edge of the face to the
        // middle of its diagonal to the middle of its lower edge (each face is two triangles: so the strip lies on them). It
        // narrows on its way down and ends somewhere on the lowest ring.
        const f = Math.floor((k + rnd01(seed, 21000 + id * 7 + k)) / nr * seg) % seg, w0 = r * (0.045 + 0.035 * rnd01(seed, 21500 + id * 7 + k)), low = 0.3 + 0.5 * rnd01(seed, 21700 + id * 7 + k);
        const lift = (p: number[]) => { const out = Math.hypot(p[0], p[2]) || 1; return [p[0] + p[0] / out * 0.14, p[1] + 0.1, p[2] + p[2] / out * 0.14]; };
        const half = (p: number[], q: number[]) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2];
        const line: number[][] = [half(V(4, f), V(4, f + 1))];
        for (let j = 3; j >= 0; j--) {
          const A = V(j, f), Bq = V(j, f + 1), D = V(j + 1, f + 1), dg = half(A, D), lo = half(A, Bq);
          if (j > 0) line.push(dg, lo); else { const up = line[line.length - 1]; line.push([up[0] + (dg[0] - up[0]) * low * 2, up[1] + (dg[1] - up[1]) * low * 2, up[2] + (dg[2] - up[2]) * low * 2].map((v, q) => low <= 0.5 ? v : dg[q] + (lo[q] - dg[q]) * (low - 0.5) * 2)); if (low > 0.5) line.splice(line.length - 1, 0, dg); }
        }
        const t0 = V(4, f), t1 = V(4, f + 1), L = Math.hypot(t1[0] - t0[0], t1[2] - t0[2]) || 1, dx = (t1[0] - t0[0]) / L, dz = (t1[2] - t0[2]) / L, vp: number[] = [];
        for (let q = 0; q < line.length - 1; q++) {
          const P0 = lift(line[q]), P1 = lift(line[q + 1]), wa = w0 * (1 - 0.72 * q / (line.length - 1)), wb = w0 * (1 - 0.72 * (q + 1) / (line.length - 1));
          const A = [P0[0] - dx * wa, P0[1], P0[2] - dz * wa], Bq = [P0[0] + dx * wa, P0[1], P0[2] + dz * wa], C = [P1[0] - dx * wb, P1[1], P1[2] - dz * wb], D = [P1[0] + dx * wb, P1[1], P1[2] + dz * wb];
          vp.push(...A, ...Bq, ...D, ...A, ...D, ...C);
        }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(vp, 3)); part(glows, g, LAVA_RUN, B);
      }
      lamps.push({ x: it.x, y: it.y + h + 0.6, z: it.z, size: Math.min(14, 6 + r * 0.45), col: LAVA_GLOW, fire: -1 });
      const rate = 0.5 + 0.5 * rnd01(seed, 22000 + id), cph = rnd01(seed, 22500 + id) * 6.283;
      for (let k = 0, ns = detail >= 0.85 ? CONE_SPARKS : Math.round(CONE_SPARKS * 0.6); k < ns; k++) {
        const u1 = rnd01(seed, 23000 + id * 31 + k), u2 = rnd01(seed, 24000 + id * 31 + k), u3 = rnd01(seed, 25000 + id * 31 + k), az = u2 * 6.283, lat = 0.5 + 2.2 * u3 * u3;
        sparks.push({ x: it.x + Math.sin(az) * rl * 0.6, y: it.y + yl + 0.3, z: it.z + Math.cos(az) * rl * 0.6, size: 1.2 + 1.2 * u1, vx: Math.sin(az) * lat, vy: CONE_JET[0] + (CONE_JET[1] - CONE_JET[0]) * u1 + Math.sqrt(2 * 9.81 * (h - yl)) * 0.6, vz: Math.cos(az) * lat, ph: (k + u3) / ns, rate, cph });
      }
    } else if (it.kind === 'hut') {
      // a hut on stilts: four stilts that reach into the ground, a brace across each side, a floor of planks that juts out towards
      // the road as a porch, a room of woven cane with a dark doorway – the warm light of the room in it –, a steep roof of palm
      // leaves in two tiers with a band of cloth in a colour of the kit between them, a ladder from the porch down to the ground,
      // a lantern beside the door
      const w = it.w, f = it.h, q = w * 0.86, y1 = f + 0.11 + HUT_WALL, porch = 1.5, wz = w * 0.92;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) part(solids, new THREE.CylinderGeometry(0.13, 0.17, f + SKIRT, 4, 1, true), STILT, at(B, sx * q, (f - SKIRT) / 2, sz * q));
      for (const sx of [-1, 1]) part(solids, new THREE.CylinderGeometry(0.07, 0.07, Math.hypot(2 * q, f * 0.7), 3, 1, true).rotateX(Math.PI / 2), STILT, at(B, sx * q, f * 0.5, 0, 0, sx * Math.atan2(f * 0.7, 2 * q)));
      part(solids, new THREE.BoxGeometry(2 * w + 0.5, 0.22, 2 * w + 0.5 + porch), PLANK, at(B, 0, f, porch / 2));
      part(solids, new THREE.BoxGeometry(2 * wz, HUT_WALL, 2 * wz), CANE, at(B, 0, f + 0.11 + HUT_WALL / 2, 0));
      part(solids, new THREE.PlaneGeometry(1.1, 1.75), DOOR, at(B, 0, f + 0.11 + 0.875, wz + 0.06));
      part(glows, new THREE.PlaneGeometry(0.66, 1.05), HUT_GLOW, at(B, 0, f + 0.11 + 0.7, wz + 0.09));
      // (a roof with four sides: a cylinder with four corners, turned by an eighth so that its sides lie along the walls)
      const eave = (wz + 1.0) * Math.SQRT2, mid = w * 0.56 * Math.SQRT2, y2 = y1 - 0.25 + HUT_ROOF[0];
      part(solids, new THREE.CylinderGeometry(mid, eave, HUT_ROOF[0], 4, 1, true), THATCH, at(B, 0, y2 - HUT_ROOF[0] / 2, 0, Math.PI / 4));
      part(solids, new THREE.CylinderGeometry(mid * 1.1, mid * 1.1, 0.3, 4, 1, true), cloth[it.tint % cloth.length], at(B, 0, y2 + 0.05, 0, Math.PI / 4));
      part(solids, new THREE.ConeGeometry(mid * 1.04, HUT_ROOF[1], 4, 1, true), THATCH_TOP, at(B, 0, y2 + 0.1 + HUT_ROOF[1] / 2, 0, Math.PI / 4));
      // the ladder: two rails and a rung about every 0.9 m; it leans from the edge of the porch out to the ground
      // (stilts and rails have four sides, braces and rungs three, none has end faces: a village is seen from the road, 15 m and more away)
      const zt = w + 0.1 + porch, run = Math.max(1.2, f * 0.3), rise = f + 0.6, L = Math.hypot(rise, run), rungs = Math.max(3, Math.min(8, Math.round(L / 0.9)));
      for (const sx of [-0.36, 0.36]) part(solids, new THREE.CylinderGeometry(0.06, 0.06, L, 4, 1, true), STILT, at(B, sx, f + 0.15 - rise / 2, zt + run / 2, 0, -Math.atan2(run, rise)));
      for (let k = 1; k <= rungs; k++) { const t = k / (rungs + 1); part(solids, new THREE.CylinderGeometry(0.05, 0.05, 0.72, 3, 1, true).rotateZ(Math.PI / 2), PLANK, at(B, 0, f + 0.15 - t * rise, zt + t * run)); }
      const lp = new THREE.Vector3(0.95, f + 0.11 + 1.75, wz + 0.3).applyMatrix4(B);
      lamps.push({ x: lp.x, y: lp.y, z: lp.z, size: 1.7, col: HUT_LAMP, fire: 0 });
    } else if (it.kind === 'canoe') {
      // a dugout on two logs: the lower half of a long, slim hull, open on top
      const L = it.w;
      const hull = kit === 'sea' ? BOAT : HULL;
      part(solids, new THREE.SphereGeometry(1, 6, 3, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(0.55, 0.5, L / 2), hull, at(B, 0, 0.85, 0));
      // (its inside: a dark floor a hand below the rim – the hull has no inner faces)
      part(solids, new THREE.CircleGeometry(1, 6).rotateX(-Math.PI / 2).scale(0.5, 1, L / 2 * 0.94), kit === 'sea' ? cloth[it.tint % 4] : dim(HULL, 0.55), at(B, 0, 0.74, 0));
      for (const z of [-L * 0.27, L * 0.27]) part(solids, new THREE.CylinderGeometry(0.16, 0.16, 1.7, 5, 1, true).rotateZ(Math.PI / 2), STILT, at(B, 0, 0.2, z));
    } else if (it.kind === 'shroom') {
      // a glow mushroom: a pale stem that leans a little and thins towards the cap, a cap that is dark on top, gills that shine
      // from under it; the big one of a clump has a veil. The glow under the cap is a lamp that breathes, and spores rise from
      // around the big one.
      const r = it.w, h = it.h, g = it.tint & 1, big = it.tint >= 2, capH = r * 0.62, yc = h - capH, r0 = 0.1 * r + 0.1, r1 = 0.17 * r + 0.16;
      const M = at(B, 0, 0, 0, 0, (0.05 + 0.09 * rnd01(seed, 40000 + Math.floor(it.x * 3.1 + it.z * 7.3))) * Math.min(1, 9 / h));
      const fine = detail >= 0.85, ns = fine ? (big ? 24 : 16) : big ? 12 : 9, nst = fine ? (big ? 12 : 8) : 5; // (sides of cap and stem. Until 2026-12-31 the caps had seven sides and shone violet by day: flat pink signs at the edge of the forest)
      part(solids, new THREE.CylinderGeometry(r0, r1, yc + 1.4, nst, 1, true), STEM, at(M, 0, (yc - 1.4) / 2, 0));
      if (big) part(solids, new THREE.CylinderGeometry(r0 * 1.15, r0 * 2.4, 0.45, 5, 1, true), VEIL, at(M, 0, yc - r * 0.55, 0));
      // the rim is rolled in and uneven, it hangs a little on one side; the gills run from it to the stem in a shallow bowl
      const turn = 6.283 * rnd01(seed, 44000 + Math.floor(it.x * 1.7 - it.z * 2.9)), round = (line: [number, number][]) => { const geo = new THREE.LatheGeometry(line.map(([x, y]) => new THREE.Vector2(x * r, y * r)), ns), p = geo.attributes.position; for (let k = 0; k < p.count; k++) { const x = p.getX(k), z = p.getZ(k), d = Math.hypot(x, z) / r, a = Math.atan2(z, x), w = 1 + d * (0.045 * Math.sin(3 * a + turn) + 0.022 * Math.sin(8 * a - turn)); p.setXYZ(k, x * w, p.getY(k) - r * 0.075 * d ** 4 * (1 + Math.sin(2 * a + turn)), z * w); } geo.computeVertexNormals(); return geo; };
      part(solids, round(fine ? [[0.001, 0.62], [0.24, 0.608], [0.5, 0.54], [0.72, 0.405], [0.88, 0.23], [0.975, 0.07], [1, -0.02], [0.96, -0.06], [0.87, -0.03]] : [[0.001, 0.62], [0.45, 0.555], [0.8, 0.33], [0.985, 0.045], [0.96, -0.06], [0.87, -0.03]]), CAP[g], at(M, 0, yc, 0));
      part(glows, round(fine ? [[0.87, -0.03], [0.6, -0.09], [r0 * 1.12 / r, -0.2]] : [[0.87, -0.03], [r0 * 1.12 / r, -0.2]]), GILL[g], at(M, 0, yc, 0));
      const lp = new THREE.Vector3(0, yc - r * 0.3, 0).applyMatrix4(M);
      lamps.push({ x: lp.x, y: lp.y, z: lp.z, size: r * 3, col: SHROOM_GLOW[g], fire: -2 });
      if (big) for (let k = 0, ns = detail >= 0.85 ? SHROOM_SPORES : Math.round(SHROOM_SPORES * 0.6); k < ns; k++) {
        const u1 = rnd01(seed, 41000 + it.x2 * 31 + k), u2 = rnd01(seed, 42000 + it.x2 * 31 + k), u3 = rnd01(seed, 43000 + it.x2 * 31 + k), az = u2 * 6.283, d = r * (0.3 + 1.3 * u3);
        // (it starts on the cap, or beside it at the height of the gills)
        const p = new THREE.Vector3(Math.sin(az) * d, d < r ? yc + capH * Math.sqrt(1 - (d / r) ** 2) : yc - r * 0.2, Math.cos(az) * d).applyMatrix4(M);
        spores.push({ x: p.x, y: p.y, z: p.z, size: 0.55 + 0.5 * u1, rise: SPORE_RISE[0] + (SPORE_RISE[1] - SPORE_RISE[0]) * u2, life: SPORE_LIFE[0] + (SPORE_LIFE[1] - SPORE_LIFE[0]) * u3, ph: (k + u1) / ns, sway: 0.6 + 1.2 * u1, col: SPORE[g] });
      }
    } else if (it.kind === 'sail') {
      // a shade sail: a triangle of cloth between three posts of different height – two behind, the low one towards the road –
      // that sags in its middle, and a smaller one in another colour that overlaps it
      const w = it.w, d = w * 0.7, h = it.h;
      const sail = (P: [number, number, number][], sag: number, col: RGB) => {
        const n = 4, pos: number[] = [], V = (i: number, j: number) => { const b2 = i / n, b3 = j / n, b1 = 1 - b2 - b3; return [P[0][0] * b1 + P[1][0] * b2 + P[2][0] * b3, P[0][1] * b1 + P[1][1] * b2 + P[2][1] * b3 - sag * 27 * b1 * b2 * b3, P[0][2] * b1 + P[1][2] * b2 + P[2][2] * b3]; };
        for (let i = 0; i < n; i++) for (let j = 0; i + j < n; j++) { pos.push(...V(i, j), ...V(i + 1, j), ...V(i, j + 1)); if (i + j < n - 1) pos.push(...V(i + 1, j), ...V(i + 1, j + 1), ...V(i, j + 1)); }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); part(solids, g, col, B);
        for (const p of P) { const ph = p[1] + 0.25 + SKIRT; part(solids, new THREE.CylinderGeometry(0.07, 0.1, ph, 5, 1, true), look.mast, at(B, p[0], ph / 2 - SKIRT, p[2])); }
      };
      sail([[-w / 2, h + 0.9, -d / 2], [w / 2, h + 0.2, -d / 2 + 0.6], [-0.4, h - 0.8, d / 2 + 0.5]], 0.5, cloth[it.tint % 4]);
      sail([[w / 2 + 0.6, h - 0.1, -d / 2 - 0.9], [w / 2 + 1.4, h - 0.9, d / 2 - 0.4], [0.9, h + 0.5, -0.3]], 0.3, cloth[(it.tint + 2) % 4]);
    } else if (it.kind === 'buoy') {
      // a sea mark hauled ashore: a float – the lower half in a colour of the fairway, the upper half white, an iron band round it –
      // in a cradle of timber, a small tower of four legs on it with a top mark and a lamp that still flashes
      const r = it.w, h = it.h, g = it.tint & 1, yc = r * 0.85 + 0.35, yt = yc + r * 0.62;
      part(solids, new THREE.CylinderGeometry(r * 0.72, r * 0.92, 0.5 + SKIRT, 6, 1, true), WOOD, at(B, 0, 0.25 - SKIRT / 2, 0));
      part(solids, new THREE.SphereGeometry(r, 8, 3, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(1, 0.85, 1), MARK[g], at(B, 0, yc, 0));
      part(solids, new THREE.SphereGeometry(r, 8, 3, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.85, 1), MARK_WHITE, at(B, 0, yc, 0));
      part(solids, new THREE.CylinderGeometry(r * 1.03, r * 1.03, 0.16, 8, 1, true), IRON, at(B, 0, yc, 0));
      part(solids, new THREE.CylinderGeometry(0.14, r * 0.5, h - yt, 4, 1, true), MARK[g], at(B, 0, (h + yt) / 2, 0, Math.PI / 4));
      part(solids, g ? new THREE.ConeGeometry(0.34, 0.62, 6) : new THREE.CylinderGeometry(0.28, 0.28, 0.5, 6), MARK[g], at(B, 0, h + 0.3, 0));
      lamps.push({ x: it.x, y: it.y + h + 0.85, z: it.z, size: 2.0, col: MARK_LAMPS[g], fire: -3 - rnd01(seed, 54000 + Math.floor(it.x * 3.1 + it.z * 7.3)) });
    } else if (it.kind === 'beacon') {
      // a beacon of the fairway: a white column on a footing of concrete – it may stand in the water –, two bands and a top mark in
      // its colour (left of the road red with a can, right of it green with a cone), a gallery under the lamp
      const h = it.h, g = it.tint & 1, hb = Math.min(1.6, h * 0.14);
      part(solids, new THREE.CylinderGeometry(0.62, 0.7, 1.4 + SKIRT, 6, 1, true), MARK_FOOT, at(B, 0, 0.7 - SKIRT / 2, 0));
      part(solids, new THREE.CylinderGeometry(0.17, 0.34, h, 6, 1, true), MARK_WHITE, at(B, 0, h / 2, 0));
      for (const t of [0.62, 0.84]) { const rr = 0.34 - 0.17 * t + 0.035; part(solids, new THREE.CylinderGeometry(rr, rr + 0.02, hb, 6, 1, true), MARK[g], at(B, 0, h * t, 0)); }
      part(solids, new THREE.CylinderGeometry(0.62, 0.5, 0.14, 8), IRON, at(B, 0, h - 0.5, 0));
      part(solids, new THREE.CylinderGeometry(0.2, 0.2, 0.42, 6), IRON, at(B, 0, h + 0.2, 0));
      part(solids, g ? new THREE.ConeGeometry(0.44, 0.8, 6) : new THREE.CylinderGeometry(0.36, 0.36, 0.64, 6), MARK[g], at(B, 0, h + 1.35, 0));
      lamps.push({ x: it.x, y: it.y + h + 0.66, z: it.z, size: 3.0, col: MARK_LAMPS[g], fire: -3 - it.w });
    } else if (it.kind === 'stele') {
      // a way crystal: a cut six-sided crystal that tapers, ends in a point and leans a little, in a socket of dark metal that
      // reaches into the ground, held by three claws. Its glow is a lamp of the wave, glints rise round it.
      const h = it.h, g = it.tint & 1, r = STELE_R[0] + STELE_R[1] * h, sock = Math.min(1.5, 0.7 + h * 0.05), tip = Math.min(2.6, r * 2.8), id = Math.floor(it.x * 3.1 + it.z * 7.3);
      const M = at(B, 0, 0, 0, 0, (0.02 + 0.06 * rnd01(seed, 64000 + id)) * Math.min(1, 9 / h)), y0 = sock * 0.4, body = h - y0 - tip;
      part(solids, new THREE.CylinderGeometry(r * 1.5, r * 1.75, sock + SKIRT, 6), SOCKET, at(B, 0, (sock - SKIRT) / 2, 0));
      for (let k = 0; k < 3; k++) { const a = k * 2.0944 + 0.52; part(solids, new THREE.BoxGeometry(0.2 + r * 0.25, sock * 0.95, r * 0.55), CLAW, at(B, Math.sin(a) * r * 1.05, sock + sock * 0.3, Math.cos(a) * r * 1.05, a)); }
      facet(new THREE.CylinderGeometry(r * 0.76, r, body, 6, 1, true), GEM[g], at(M, 0, y0 + body / 2, 0));
      facet(new THREE.ConeGeometry(r * 0.76, tip, 6, 1, true), dim(GEM[g], 1.3), at(M, 0, h - tip / 2, 0));
      lamps.push({ x: it.x, y: it.y + h * 0.62, z: it.z, size: 3.5 + h * 0.55, col: GEM_GLOW[g], fire: -5 - it.w });
      for (let k = 0, ns = detail >= 0.85 ? STELE_GLINTS : Math.round(STELE_GLINTS * 0.5); k < ns; k++) {
        const u1 = rnd01(seed, 65000 + id * 31 + k), u2 = rnd01(seed, 66000 + id * 31 + k), u3 = rnd01(seed, 67000 + id * 31 + k), az = u2 * 6.283, d = r * (1.3 + 1.4 * u3);
        spores.push({ x: it.x + Math.sin(az) * d, y: it.y + sock + (h - sock) * (0.15 + 0.75 * u1), z: it.z + Math.cos(az) * d, size: 0.4 + 0.4 * u3, rise: 1 + 2.2 * u2, life: 2.2 + 3 * u1, ph: (k + u1) / ns, sway: 0.25 + 0.45 * u3, col: GLINT[g] });
      }
    } else if (it.kind === 'rig') {
      // a drill rig: a machine house in a colour of the kit that reaches into the ground, an iron band round it and a motor on its
      // roof; beside the motor a slim four-sided tower with two bands and a crown block, a jib on the crown – and a red lamp on
      // top that flashes
      const h = it.h, c = cloth[it.tint % cloth.length], hb = 2.3, tx = 0.55, r0 = 1.05, r1 = 0.34;
      part(solids, new THREE.BoxGeometry(3.6, hb + SKIRT, 2.7), c, at(B, 0, (hb - SKIRT) / 2, 0));
      part(solids, new THREE.BoxGeometry(3.72, 0.34, 2.82), IRON, at(B, 0, hb * 0.6, 0));
      part(solids, new THREE.BoxGeometry(1.0, 0.8, 1.1), IRON, at(B, -1.15, hb + 0.4, 0));
      part(solids, new THREE.CylinderGeometry(0.11, 0.11, 1.5, 5, 1, true), IRON, at(B, -1.35, hb + 1.5, -0.3));
      part(solids, new THREE.CylinderGeometry(r1, r0, h - hb, 4, 1, true), look.mast, at(B, tx, hb + (h - hb) / 2, 0, Math.PI / 4));
      for (const t of [0.34, 0.68]) { const rr = r0 - (r0 - r1) * t + 0.05; part(solids, new THREE.CylinderGeometry(rr, rr + 0.03, 0.32, 4, 1, true), IRON, at(B, tx, hb + (h - hb) * t, 0, Math.PI / 4)); }
      part(solids, new THREE.BoxGeometry(1.05, 0.5, 1.05), c, at(B, tx, h + 0.22, 0));
      part(solids, new THREE.BoxGeometry(2.3, 0.16, 0.2), IRON, at(B, tx + 0.75, h + 0.55, 0));
      part(solids, new THREE.CylinderGeometry(0.05, 0.05, 1.5, 3, 1, true), IRON, at(B, tx + 1.75, h - 0.25, 0));
      const lp = new THREE.Vector3(tx, h + 1.05, 0).applyMatrix4(B);
      lamps.push({ x: lp.x, y: lp.y, z: lp.z, size: 2.2, col: RIG_LAMP, fire: -3 - rnd01(seed, 68000 + Math.floor(it.x * 3.1 + it.z * 7.3)) });
    } else if (it.kind === 'cabin') {
      // a living capsule: a six-sided drum on four legs – they lift its floor to about the height of the road –, a belly and a roof
      // that taper, a band in a colour of the kit, a dark door towards the road with the warm light of the room in it, a ramp from
      // the door down to the ground, a dish on the roof, a lamp over the door
      const r = it.w, f = it.h, wall = CABIN_WALL, c = cloth[it.tint % cloth.length], ap = r * 0.866, T = Math.PI / 6, y0 = f + 0.6;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        part(solids, new THREE.CylinderGeometry(0.11, 0.15, f + 0.4 + SKIRT, 4, 1, true), look.mast, at(B, sx * r * 0.6, (f + 0.4 - SKIRT) / 2, sz * r * 0.6));
        part(solids, new THREE.ConeGeometry(0.44, 0.24, 5, 1, true), IRON, at(B, sx * r * 0.6, 0.1, sz * r * 0.6));
      }
      part(solids, new THREE.CylinderGeometry(r, r * 0.6, 0.6, 6, 1, false), dim(SHELL, 0.6), at(B, 0, f + 0.3, 0, T));
      part(solids, new THREE.CylinderGeometry(r, r, wall, 6, 1, true), SHELL, at(B, 0, y0 + wall / 2, 0, T));
      part(solids, new THREE.CylinderGeometry(r * 1.025, r * 1.025, 0.44, 6, 1, true), c, at(B, 0, y0 + wall * 0.26, 0, T));
      part(solids, new THREE.CylinderGeometry(r * 0.48, r, 0.85, 6, 1, false), dim(SHELL, 0.82), at(B, 0, y0 + wall + 0.425, 0, T));
      part(solids, new THREE.PlaneGeometry(1.1, 1.8), DOOR, at(B, 0, y0 + 0.95, ap + 0.05));
      part(glows, new THREE.PlaneGeometry(0.62, 0.95), CABIN_GLOW, at(B, 0, y0 + 1.15, ap + 0.08));
      for (const a of [-1, 1]) part(glows, new THREE.PlaneGeometry(0.9, 0.42), dim(CABIN_GLOW, 0.8), at(B, a * Math.sin(Math.PI / 3) * (ap + 0.05), y0 + wall * 0.68, Math.cos(Math.PI / 3) * (ap + 0.05), a * Math.PI / 3));
      const run = Math.max(1.8, (y0 + 0.4) * 1.15), L = Math.hypot(y0 + 0.4, run);
      part(solids, new THREE.BoxGeometry(1.25, 0.1, L), IRON, at(B, 0, (y0 - 0.4) / 2, ap + run / 2, 0, Math.atan2(y0 + 0.4, run)));
      part(solids, new THREE.CylinderGeometry(0.06, 0.06, 0.7, 4, 1, true), IRON, at(B, r * 0.18, y0 + wall + 1.2, -r * 0.12));
      part(solids, new THREE.ConeGeometry(0.62, 0.3, 8, 1, true).rotateX(Math.PI), c, at(B, r * 0.18, y0 + wall + 1.6, -r * 0.12, 0.7, 0.75));
      const lp = new THREE.Vector3(0, y0 + 2.1, ap + 0.28).applyMatrix4(B);
      lamps.push({ x: lp.x, y: lp.y, z: lp.z, size: 1.7, col: CABIN_LAMP, fire: 0 });
    } else if (it.kind === 'ore') {
      // a crate of raw crystal: an open box with an iron rim, three or four rough crystals stand out of it at odd angles – they
      // glow, and a soft light lies over the crate
      const s = it.w, g = it.tint & 1, n = 3 + ((it.tint >> 1) & 1), id = Math.floor(it.x * 3.1 + it.z * 7.3);
      part(solids, new THREE.BoxGeometry(s * 1.3, s * 0.7, s), CRATE, at(B, 0, s * 0.35 - 0.05, 0));
      part(solids, new THREE.BoxGeometry(s * 1.36, 0.09, s * 1.06), IRON, at(B, 0, s * 0.66, 0));
      for (let k = 0; k < n; k++) {
        const u = rnd01(seed, 69000 + id * 7 + k), v2 = rnd01(seed, 69500 + id * 7 + k), hh = s * (0.55 + 0.6 * u), rr = s * (0.13 + 0.07 * v2);
        const M = at(B, (k / (n - 1) - 0.5) * s * 0.8, s * 0.5, (v2 - 0.5) * s * 0.4, k * 2.4 + u * 2, 0.12 + 0.42 * v2);
        facet(new THREE.CylinderGeometry(rr * 0.8, rr, hh, 5, 1, true), GEM[g], at(M, 0, hh / 2, 0));
        facet(new THREE.ConeGeometry(rr * 0.8, rr * 2.2, 5, 1, true), dim(GEM[g], 1.18), at(M, 0, hh + rr * 1.1, 0));
      }
      lamps.push({ x: it.x, y: it.y + s * 1.3, z: it.z, size: 3.0, col: GEM_GLOW[g], fire: -2 });
    } else if (it.kind === 'stack') {
      // a flare stack: a pipe that tapers, on a foot of concrete that reaches into the ground, three struts, an iron band where they meet it, a
      // gallery under the tip and a flared burner – the flame on it is the fire of the station, it lights the ground round the
      // foot; beside the stack a knock-out drum in a colour of the kit on a block of concrete, a pipe from the drum to the stack
      const h = it.h, c = cloth[it.tint % cloth.length], hs = h * 0.45, spr = 1.7;
      part(solids, new THREE.CylinderGeometry(0.62, 0.8, 1.5 + SKIRT, 6, 1, true), look.foot, at(B, 0, (1.5 - SKIRT) / 2, 0));
      part(solids, new THREE.CylinderGeometry(0.2, 0.36, h, 6, 1, true), PIPE, at(B, 0, h / 2, 0));
      for (let k = 0; k < 3; k++) { const a = k * 2.0944 + 0.5; part(solids, new THREE.CylinderGeometry(0.06, 0.08, Math.hypot(hs + SKIRT, spr), 3, 1, true), look.mast, at(B, Math.sin(a) * (0.28 + spr / 2), (hs - SKIRT) / 2, Math.cos(a) * (0.28 + spr / 2), a, -Math.atan2(spr, hs + SKIRT))); }
      part(solids, new THREE.CylinderGeometry(0.338, 0.358, 0.3, 6, 1, true), IRON, at(B, 0, hs, 0));
      part(solids, new THREE.CylinderGeometry(0.8, 0.66, 0.12, 6), IRON, at(B, 0, h * 0.8 + 0.3, 0));
      part(solids, new THREE.CylinderGeometry(0.46, 0.22, 0.9, 6, 1, true), IRON, at(B, 0, h - 0.45, 0));
      part(solids, new THREE.CylinderGeometry(0.72, 0.72, 2.7, 8).rotateZ(Math.PI / 2), c, at(B, -2.3, 1.05, 0.2));
      part(solids, new THREE.CylinderGeometry(0.76, 0.76, 0.22, 8, 1, true).rotateZ(Math.PI / 2), IRON, at(B, -2.3, 1.05, 0.2));
      part(solids, new THREE.BoxGeometry(1.9, 0.7 + SKIRT, 1.3), look.foot, at(B, -2.3, (0.7 - SKIRT) / 2 - 0.05, 0.2));
      part(solids, new THREE.CylinderGeometry(0.14, 0.14, 0.85, 5, 1, true).rotateZ(Math.PI / 2), PIPE, at(B, -0.55, 1.05, 0.2));
      flames.push({ x: it.x, y: it.y + h - 0.15, z: it.z, w: it.w, h: it.w * 2.1, hue: 0 });
      lamps.push({ x: it.x, y: it.y + h + it.w * 0.7, z: it.z, size: it.w * 2.3, col: FIRE, fire: 1 });
      pools.push({ x: it.x, y: it.y, z: it.z });
    } else if (it.kind === 'tank') {
      // a ball tank: a faceted ball on six legs that reach into the ground, a six-sided ring that braces them, a band in a colour
      // of the kit round its equator, a riser from its belly into the ground, a ladder that leans against the band, a valve dome on top with a
      // relief pipe and a lamp
      const r = it.w, f = it.h, c = cloth[it.tint % cloth.length], cy = f + r * 0.94, top = cy - r * 0.6;
      for (let k = 0; k < 6; k++) {
        const a = k * Math.PI / 3 + 0.26, lx = Math.sin(a) * r * 0.74, lz = Math.cos(a) * r * 0.74;
        part(solids, new THREE.CylinderGeometry(0.12, 0.17, top + SKIRT, 3, 1, true), look.mast, at(B, lx, (top - SKIRT) / 2, lz, a));
      }
      part(solids, new THREE.CylinderGeometry(r * 0.76, r * 0.76, 0.14, 6, 1, true), IRON, at(B, 0, f * 0.6, 0, 0.26));
      part(solids, new THREE.SphereGeometry(r, 10, 6), TANK, at(B, 0, cy, 0));
      part(solids, new THREE.CylinderGeometry(r * 1.02, r * 1.02, r * 0.2, 10, 1, true), c, at(B, 0, cy, 0, Math.PI / 10));
      part(solids, new THREE.CylinderGeometry(0.2, 0.2, f + r * 0.1 + SKIRT, 5, 1, true), PIPE, at(B, 0, (f + r * 0.1 - SKIRT) / 2, 0));
      part(solids, new THREE.CylinderGeometry(0.3, 0.46, 0.44, 6, 1, true), IRON, at(B, 0, cy + r + 0.1, 0));
      part(solids, new THREE.CircleGeometry(0.3, 6).rotateX(-Math.PI / 2), IRON, at(B, 0, cy + r + 0.32, 0));
      part(solids, new THREE.CylinderGeometry(0.06, 0.06, 1.1, 3, 1, true), IRON, at(B, 0.16, cy + r + 0.8, 0));
      const run = Math.max(1.2, cy * 0.32), L = Math.hypot(cy + 0.4, run);
      part(solids, new THREE.BoxGeometry(0.5, 0.08, L), IRON, at(B, 0, (cy - 0.4) / 2, r * 0.98 + run / 2, 0, Math.atan2(cy + 0.4, run)));
      const lp = new THREE.Vector3(0, cy + r + 1.45, 0).applyMatrix4(B);
      lamps.push({ x: lp.x, y: lp.y, z: lp.z, size: 1.9, col: TANK_LAMP, fire: 0 });
    } else if (it.kind === 'valve') {
      // a valve cross: a pipe on a sleeper of concrete, the valve in a colour of the kit with a hand wheel on its
      // stem, a post with a pressure light that looks at the road
      const sz = it.w, g = it.tint & 1, c = cloth[it.tint & 2 ? 0 : 3], py = 0.3 + 0.24 * sz;
      part(solids, new THREE.BoxGeometry(sz * 2.1, 0.3 + SKIRT * 0.5, sz * 0.7), look.foot, at(B, 0, (0.3 - SKIRT * 0.5) / 2, 0));
      part(solids, new THREE.CylinderGeometry(0.2 * sz, 0.2 * sz, 2.4 * sz, 5).rotateZ(Math.PI / 2), PIPE, at(B, 0, py, 0));
      part(solids, new THREE.BoxGeometry(0.52 * sz, 0.56 * sz, 0.52 * sz), c, at(B, 0, py, 0));
      part(solids, new THREE.CylinderGeometry(0.05 * sz, 0.05 * sz, 0.6 * sz, 3, 1, true), IRON, at(B, 0, py + 0.55 * sz, 0));
      part(solids, new THREE.CylinderGeometry(0.36 * sz, 0.36 * sz, 0.07 * sz, 6), cloth[1], at(B, 0, py + 0.86 * sz, 0));
      part(solids, new THREE.BoxGeometry(0.2 * sz, py + 0.75 * sz + 0.3, 0.14 * sz), IRON, at(B, 0.86 * sz, (py + 0.75 * sz - 0.3) / 2, 0.25 * sz));
      part(glows, new THREE.PlaneGeometry(0.15 * sz, 0.15 * sz), GAUGE[g], at(B, 0.86 * sz, py + 0.6 * sz, 0.33 * sz));
      const lp = new THREE.Vector3(0.86 * sz, py + 0.6 * sz, 0.4 * sz).applyMatrix4(B);
      lamps.push({ x: lp.x, y: lp.y, z: lp.z, size: 1.3, col: GAUGE_LAMP[g], fire: 0 });
    } else if (it.kind === 'vent') {
      // a gas flare: a pipe out of a cone of concrete that reaches into the ground, a collar, a band in rust orange or hazard
      // lime and a flared burner – a small blue flame of methane burns on it
      const h = it.h;
      part(solids, new THREE.CylinderGeometry(0.2, 0.58, 0.75 + SKIRT, 5, 1, true), look.foot, at(B, 0, (0.75 - SKIRT) / 2, 0));
      part(solids, new THREE.CylinderGeometry(0.15, 0.19, h, 5, 1, true), PIPE, at(B, 0, h / 2, 0));
      part(solids, new THREE.CylinderGeometry(0.17, 0.28, 0.16, 5, 1, true), IRON, at(B, 0, h * 0.4, 0));
      part(solids, new THREE.CylinderGeometry(0.175, 0.185, 0.5, 5, 1, true), cloth[it.tint ? 1 : 0], at(B, 0, h * 0.68, 0));
      part(solids, new THREE.CylinderGeometry(0.34, 0.17, 0.5, 5, 1, true), IRON, at(B, 0, h - 0.2, 0));
      flames.push({ x: it.x, y: it.y + h - 0.05, z: it.z, w: it.w, h: it.w * 1.7, hue: 1 });
      lamps.push({ x: it.x, y: it.y + h + it.w * 0.6, z: it.z, size: it.w * 2.6, col: GAS_GLOW, fire: 1 });
    } else if (it.kind === 'wisp') {
      // a will-o'-the-wisp: a small blue flame of marsh gas that burns on the liquid, and its glow
      flames.push({ x: it.x, y: it.y + 0.05, z: it.z, w: it.w, h: it.w * 1.6, hue: 1 });
      lamps.push({ x: it.x, y: it.y + it.w * 0.7, z: it.z, size: it.w * 2.8, col: GAS_GLOW, fire: 1 });
    } else if (it.kind === 'jar') {
      const s = it.w;
      if (kit === 'jungle') {
        // baskets of woven cane – every second one under a cloth – and crates
        if (it.tint % 3 === 2) part(solids, new THREE.BoxGeometry(s, s * 0.8, s), WOOD, at(B, 0, s * 0.4 - 0.05, 0, it.tint));
        else { part(solids, new THREE.CylinderGeometry(0.42 * s, 0.3 * s, 0.75 * s, 7, 1, true), BASKET, at(B, 0, 0.375 * s - 0.05, 0)); part(solids, new THREE.CircleGeometry(0.4 * s, 7).rotateX(-Math.PI / 2), it.tint & 1 ? cloth[(it.tint + 1) % cloth.length] : dim(BASKET, 0.55), at(B, 0, 0.64 * s, 0)); }
      } else if (kit !== 'camp') {
        // drums of fuel (the first and the fourth colour of the kit) and crates
        if (it.tint % 3 === 2) part(solids, new THREE.BoxGeometry(s * 1.2, s * 0.8, s), [0.2, 0.25, 0.23], at(B, 0, s * 0.4 - 0.05, 0, it.tint));
        else { part(solids, new THREE.CylinderGeometry(0.32 * s, 0.32 * s, 0.95 * s, 8), it.tint & 1 ? cloth[3] : cloth[0], at(B, 0, 0.475 * s - 0.05, 0)); part(solids, new THREE.CylinderGeometry(0.335 * s, 0.335 * s, 0.07 * s, 8), IRON, at(B, 0, 0.62 * s, 0)); }
      } else if (it.tint % 3 === 2) part(solids, new THREE.BoxGeometry(s, s * 0.8, s), WOOD, at(B, 0, s * 0.4 - 0.05, 0, it.tint));
      else { part(solids, new THREE.CylinderGeometry(0.36 * s, 0.26 * s, 0.9 * s, 7), CLAY, at(B, 0, 0.45 * s - 0.05, 0)); part(solids, new THREE.CylinderGeometry(0.2 * s, 0.33 * s, 0.22 * s, 7), dim(CLAY, 0.8), at(B, 0, 1.0 * s - 0.05, 0)); }
    } else {
      // a string of lamps: a wire that sags from mast to mast, a lamp every two metres
      const A = new THREE.Vector3(it.x, it.y, it.z), E = new THREE.Vector3(it.x2, it.y2, it.z2), L = A.distanceTo(E), seg = 8, n = Math.max(4, Math.round(L / 2.1));
      const P = (t: number) => new THREE.Vector3().lerpVectors(A, E, t).setY(A.y + (E.y - A.y) * t - it.w * 4 * t * (1 - t));
      for (let k = 0; k < seg; k++) { const p0 = P(k / seg), p1 = P((k + 1) / seg); part(solids, new THREE.BoxGeometry(0.07, 0.07, p0.distanceTo(p1) + 0.05), IRON, new THREE.Matrix4().lookAt(p0, p1, UP).setPosition(p0.clone().lerp(p1, 0.5))); }
      for (let k = 1; k < n; k++) { const p = P(k / n); lamps.push({ x: p.x, y: p.y - 0.28, z: p.z, size: 1.25, col: look.bulbs[(k + it.tint) % look.bulbs.length], fire: 0 }); }
    }
  }

  const bodyMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0.04, side: THREE.DoubleSide }), glowMat: THREE.Material = kit === 'jungle' ? new THREE.MeshBasicNodeMaterial() : new THREE.MeshBasicMaterial({ vertexColors: true });
  if (kit === 'jungle') (glowMat as THREE.MeshBasicNodeMaterial).colorNode = TSL.vertexColor().rgb.mul(mix(0.24, 1, night)); // (gills and doorways: by day they are only a little brighter than what is round them)
  disp.push(bodyMat, glowMat);
  for (const [name, list, mat] of [['ambience:body', solids, bodyMat], ['ambience:glow', glows, glowMat]] as const) {
    if (!list.length) continue;
    const g = mergeGeometries(list, false); list.forEach(x => x.dispose()); if (!g) continue;
    g.computeBoundingSphere();
    const mesh = new THREE.Mesh(g, mat); mesh.name = name; mesh.castShadow = mat === bodyMat; mesh.receiveShadow = mat === bodyMat;
    disp.push(g); count(mesh, g);
  }

  const inst = (name: string, geo: THREE.BufferGeometry, mat: THREE.Material, n: number, order = 0) => {
    const im = new THREE.InstancedMesh(geo, mat, n); im.name = name; im.frustumCulled = false; im.castShadow = false; im.receiveShadow = false; im.renderOrder = order;
    disp.push(geo, mat); count(im, geo, n); return im;
  };
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3();

  if (flags.length) {
    // a pennant: a long triangle, hoist at x = 0, point at x = 1. It waves in the vertex shader – more towards its point
    const pos: number[] = [], C = 6;
    for (let k = 0; k < C; k++) { const x0 = k / C, x1 = (k + 1) / C, h0 = 0.5 * (1 - x0 * 0.9), h1 = 0.5 * (1 - x1 * 0.9); pos.push(x0, -h0, 0, x1, -h1, 0, x1, h1, 0, x0, -h0, 0, x1, h1, 0, x0, h0, 0); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    const aFlag = new THREE.InstancedBufferAttribute(new Float32Array(flags.length * 4), 4), aTint = new THREE.InstancedBufferAttribute(new Float32Array(flags.length * 3), 3);
    const mat = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide, roughness: 0.9, metalness: 0 });
    const fl = instancedBufferAttribute(aFlag), gx = positionGeometry.x;
    const wave = sin(gx.mul(6.2).sub(time.mul(7.0)).add(fl.z)).mul(0.6).add(sin(gx.mul(2.4).sub(time.mul(2.3)).add(fl.z.mul(1.7))).mul(0.4)).mul(gx).mul(fl.w);
    mat.positionNode = positionLocal.add(vec3(fl.x, 0, fl.y).mul(wave)).add(vec3(0, gx.mul(gx).mul(fl.w).mul(-0.9), 0));
    mat.colorNode = varying(instancedBufferAttribute(aTint));
    const im = inst('ambience:pennants', g, mat, flags.length);
    flags.forEach((f, i) => {
      const w = wind + (rnd01(seed, 300 + i) - 0.5) * 0.5, th = w - Math.PI / 2;
      im.setMatrixAt(i, m4.compose(v.set(f.x, f.y, f.z), q.setFromAxisAngle(UP, th), sc.set(f.len, f.hoist, 1)));
      aFlag.setXYZW(i, Math.sin(th), Math.cos(th), rnd01(seed, 500 + i) * 6.283, 0.26 + 0.14 * rnd01(seed, 700 + i));
      aTint.setXYZ(i, f.col[0], f.col[1], f.col[2]);
    });
  }

  if (flames.length) {
    // a flame: two crossed sheets, its shape drawn in the shader – a tongue that narrows upwards, sways and licks, hot in its middle
    const g = mergeGeometries([new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0).rotateY(Math.PI / 2)], false)!;
    const mat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
    const u = uv(), t = time.mul(3.4).add(varying(hash(instanceIndex).mul(17.0))), cx = u.x.sub(0.5).mul(2.0);
    const sway = sin(u.y.mul(5.0).sub(t.mul(1.7))).mul(0.2).add(sin(u.y.mul(11.0).sub(t.mul(2.9)).add(1.3)).mul(0.1)).mul(u.y);
    const half = pow(oneMinus(u.y), 0.75).mul(0.6).mul(mix(0.72, 1.0, sin(t.mul(2.3).add(u.y.mul(7.0))).mul(0.5).add(0.5)));
    const d = abs(cx.sub(sway)).div(max(half, 0.001));
    const body = oneMinus(smoothstep(0.5, 1.0, d)).mul(smoothstep(0.0, 0.05, u.y)), core = oneMinus(smoothstep(0.0, 0.6, d)).mul(oneMinus(u.y));
    // (a fire is orange with a yellow core, a flame of methane blue with a pale core: `aHue` 0 / 1)
    const aHue = new THREE.InstancedBufferAttribute(new Float32Array(flames.length), 1), hue = varying(instancedBufferAttribute(aHue));
    mat.colorNode = mix(mix(vec3(1.7, 0.36, 0.05), vec3(2.0, 1.4, 0.5), core), mix(vec3(...GAS_RIM), vec3(...GAS_CORE), core), hue);
    mat.opacityNode = body.mul(mix(0.5, 1.0, core)).mul(mix(FLAME_DAY, 1.0, night));
    const im = inst('ambience:flames', g, mat, flames.length, 4);
    flames.forEach((f, i) => { im.setMatrixAt(i, m4.compose(v.set(f.x, f.y, f.z), q.setFromAxisAngle(UP, rnd01(seed, 900 + i) * 3.14), sc.set(f.w, f.h, f.w))); aHue.setX(i, f.hue); });
  }

  if (pools.length) {
    // the light of a camp fire on the ground, at night: what is drawn there gets brighter by a factor, a little light is added on top
    const disc = new THREE.CircleGeometry(1, 24); disc.rotateX(-Math.PI / 2);
    const r = length(varying(positionGeometry.xz)), ph = varying(hash(instanceIndex).mul(40.0));
    const shape = oneMinus(smoothstep(0.2, 1.0, r)).mul(sin(time.mul(9.0).add(ph)).mul(0.1).add(0.9)).mul(night);
    const poolMat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.DstColorFactor, blendDst: THREE.OneFactor, fog: false });
    poolMat.colorNode = vec3(...FIRE).mul(shape).mul(POOL);
    const pm = inst('ambience:firelight', disc, poolMat, pools.length, 3);
    const addMat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    addMat.colorNode = vec3(...FIRE); addMat.opacityNode = shape.mul(POOL_ADD);
    const add = inst('ambience:firelight:add', disc, addMat, pools.length, 3); disp.pop(); disp.pop(); disp.push(addMat); // (the disc is on the list already)
    const X = new THREE.Vector3(), Nn = new THREE.Vector3(), Z = new THREE.Vector3();
    pools.forEach((p, i) => {
      // it lies in the plane of the ground under it
      const e = 3, gy = heightAt(p.x, p.z);
      Nn.set(heightAt(p.x - e, p.z) - heightAt(p.x + e, p.z), 2 * e, heightAt(p.x, p.z - e) - heightAt(p.x, p.z + e)).normalize();
      X.set(1, 0, 0).addScaledVector(Nn, -Nn.x).normalize(); Z.crossVectors(X, Nn);
      pm.setMatrixAt(i, m4.makeBasis(X.multiplyScalar(POOL_R), Nn, Z.multiplyScalar(POOL_R)).setPosition(p.x, gy + 0.35, p.z));
    });
    add.instanceMatrix = pm.instanceMatrix;
  }

  if (lamps.length) {
    // every lamp and the glow of every fire: a soft disc that faces the camera, with a small hard core (the lamp itself)
    const n = lamps.length, aPos = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), aCol = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4);
    lamps.forEach((l, i) => { aPos.setXYZW(i, l.x, l.y, l.z, l.size); aCol.setXYZW(i, l.col[0], l.col[1], l.col[2], l.fire); });
    const mat = new THREE.PointsNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true, fog: false });
    const lp = instancedBufferAttribute(aPos), lc = varying(instancedBufferAttribute(aCol)), gq = length(uv().sub(0.5)).mul(2.0), ph = varying(hash(instanceIndex));
    // (the fourth value of its colour says what a lamp is: 0 a steady lamp, 1 the glow of a fire, 2 + p one of the running light
    //  of the marker poles, p = its place 0 … 1 in a wave of POLE_WAVE metres, −1 the glow over the crater of a spatter cone,
    //  −2 the glow under the cap of a glow mushroom, −3 − p the lamp of a beacon, a sea mark or a drill rig, p = 0 … 1 where it is
    //  in its rhythm: two flashes, then dark; −5 − p the glow round a way crystal, p = its place 0 … 1 in a wave of STELE_WAVE
    //  metres)
    const below = step(lc.w, -2.5), isGem = step(lc.w, -4.5), isFlash = below.mul(oneMinus(isGem)), isRun = step(1.5, lc.w), isFire = step(0.5, lc.w).mul(oneMinus(isRun)), isShroom = step(lc.w, -1.5).mul(oneMinus(below)), isLava = step(lc.w, -0.5).mul(oneMinus(isShroom)).mul(oneMinus(below));
    // (the wave of the way crystals runs against the race: its crest is where p + t × STELE_HZ is a whole number)
    const swell = mix(1.0, pow(sin(time.mul(STELE_HZ).sub(lc.w).mul(6.2832)).mul(0.5).add(0.5), 2.0).mul(0.68).add(0.32), isGem);
    const beat = fract(time.mul(BEACON_HZ).sub(lc.w).sub(3.0)), pulse = (at0: number) => oneMinus(smoothstep(0.0, 0.055, abs(beat.sub(at0))));
    const flash = mix(1.0, max(pulse(0.08), pulse(0.08 + BEACON_GAP)).mul(0.94).add(0.06), isFlash);
    const shine = mix(1.0, sin(time.mul(0.7).add(ph.mul(40.0))).mul(0.2).add(0.8), isShroom);
    const breathe = mix(1.0, sin(time.mul(1.3).add(ph.mul(40.0))).mul(0.16).add(sin(time.mul(3.1).add(ph.mul(71.0))).mul(0.08)).add(0.76), isLava);
    const flick = mix(1.0, sin(time.mul(11.0).add(ph.mul(40.0))).mul(0.13).add(sin(time.mul(23.0).add(ph.mul(71.0))).mul(0.07)).add(0.86), isFire);
    const run = mix(1.0, pow(max(sin(lc.w.sub(2.0).sub(time.mul(POLE_HZ)).mul(6.2832)), 0.0), 3.0).mul(0.6).add(0.4), isRun);
    // (a lamp of the running light keeps its size in the picture from POLE_NEAR metres on, out to POLE_FAR × that: the row of
    //  lamps is what shows where the road goes, 300 m ahead it would be a row of single pixels)
    mat.positionNode = lp.xyz; mat.sizeNode = lp.w.mul(mix(1.0, clamp(length(lp.xyz.sub(cameraPosition)).div(POLE_NEAR), 1.0, POLE_FAR), max(step(1.5, instancedBufferAttribute(aCol).w), step(instancedBufferAttribute(aCol).w, -2.5).mul(oneMinus(step(instancedBufferAttribute(aCol).w, -4.5))))));
    // (a lamp shows little by day, the glow of a fire and the running light more; the glow over a crater is as bright by day; the
    //  glow under a mushroom cap is a soft disc like that of a fire, and faint by day; so is the glow round a way crystal)
    mat.colorNode = lc.xyz.mul(mix(mix(mix(mix(mix(LAMP_DAY, 1.0, night), mix(GLOW_DAY, 1.0, night), max(isFire, max(isRun, isFlash))), 1.0, isLava), mix(SHROOM_DAY, 1.0, night), isShroom), mix(GEM_DAY, 1.0, night), isGem)).mul(flick).mul(run).mul(breathe).mul(shine).mul(flash).mul(swell);
    mat.opacityNode = pow(max(oneMinus(gq), 0.0), 2.4).mul(0.8).add(oneMinus(smoothstep(0.12, 0.26, gq)).mul(oneMinus(max(max(isFire, isGem), max(isLava, isShroom)))));
    const sp = new THREE.Sprite(mat as never); sp.name = 'ambience:lamps'; sp.count = n; sp.frustumCulled = false; sp.renderOrder = 5;
    disp.push(mat); stats.meshes++; stats.tris += 2 * n; group.add(sp);
  }

  if (sparks.length) {
    // the fountains of the spatter cones: every lump flies its parabola in the shader, over and over. `tau` = seconds since it left
    // the crater; the fountain of a cone rises and falls (`env`, taken at the moment the lump left – its path does not change in
    // flight); a lump that has fallen back to the crater is not drawn until its next turn. White-hot, then orange, then dark red.
    const n = sparks.length, G = 9.81, aOrg = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), aVel = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), aEnv = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2);
    sparks.forEach((q, i) => { aOrg.setXYZW(i, q.x, q.y, q.z, q.size); aVel.setXYZW(i, q.vx, q.vy, q.vz, q.ph); aEnv.setXY(i, q.rate, q.cph); });
    const mat = new THREE.PointsNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true, fog: false });
    const so = instancedBufferAttribute(aOrg), sv = instancedBufferAttribute(aVel), se = instancedBufferAttribute(aEnv), gq = length(uv().sub(0.5)).mul(2.0);
    const T0 = sv.y.mul(2 / G), tau = fract(time.div(T0).add(sv.w)).mul(T0);
    const k = mix(0.45, 1.0, sin(time.sub(tau).mul(se.x).add(se.y)).mul(0.5).add(0.5)), T = T0.mul(k);
    const alive = step(tau, T), f = clamp(tau.div(max(T, 0.001)), 0.0, 1.0), vf = varying(f), va = varying(alive);
    mat.positionNode = so.xyz.add(vec3(sv.x.mul(k).mul(tau), sv.y.mul(k).mul(tau).sub(tau.mul(tau).mul(G / 2)), sv.z.mul(k).mul(tau)));
    mat.sizeNode = so.w.mul(mix(1.0, 0.5, f)).mul(alive);
    mat.colorNode = mix(mix(vec3(...SPARK_HOT), vec3(...SPARK_MID), smoothstep(0.0, 0.35, vf)), vec3(...SPARK_COOL), smoothstep(0.45, 1.0, vf));
    mat.opacityNode = pow(max(oneMinus(gq), 0.0), 1.6).mul(va).mul(smoothstep(0.0, 0.05, vf));
    const sp = new THREE.Sprite(mat as never); sp.name = 'ambience:sparks'; sp.count = n; sp.frustumCulled = false; sp.renderOrder = 5;
    disp.push(mat); stats.meshes++; stats.tris += 2 * n; group.add(sp);
  }

  if (spores.length) {
    // the spores of the glow mushrooms: every one rises from its clump – it sways more the higher it gets –, swells, fades and starts
    // again where it began. `life` = its way from 0 to 1.
    const n = spores.length, aOrg = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), aWay = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), aTint = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
    spores.forEach((q, i) => { aOrg.setXYZW(i, q.x, q.y, q.z, q.size); aWay.setXYZW(i, q.rise, q.life, q.ph, q.sway); aTint.setXYZ(i, q.col[0], q.col[1], q.col[2]); });
    const mat = new THREE.PointsNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true, fog: false });
    const so = instancedBufferAttribute(aOrg), sw = instancedBufferAttribute(aWay), gq = length(uv().sub(0.5)).mul(2.0);
    const life = fract(time.div(sw.y).add(sw.z)), swell = sin(life.mul(Math.PI)), drift = sw.w.mul(life);
    mat.positionNode = so.xyz.add(vec3(sin(time.mul(0.9).add(sw.z.mul(40.0))).mul(drift), life.mul(sw.x), sin(time.mul(0.7).add(sw.z.mul(71.0))).mul(drift)));
    mat.sizeNode = so.w.mul(mix(0.55, 1.0, swell));
    mat.colorNode = varying(instancedBufferAttribute(aTint)).mul(mix(SPORE_DAY, 1.0, night));
    mat.opacityNode = pow(max(oneMinus(gq), 0.0), 1.8).mul(varying(swell));
    const sp = new THREE.Sprite(mat as never); sp.name = 'ambience:spores'; sp.count = n; sp.frustumCulled = false; sp.renderOrder = 5;
    disp.push(mat); stats.meshes++; stats.tris += 2 * n; group.add(sp);
  }
  return amb;
}
