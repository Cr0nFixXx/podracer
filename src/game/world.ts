import * as THREE from 'three';
import { Breakage } from './breakage';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { hasBuiltWall, THEMES, type ThemeDef } from './data';
import type { GfxSettings } from './settings';
import { detailKindForTheme, generateTexture, generateTextures, restoreSurfaceTiles, stackSets, textureCacheEnabled, waterDetailTexture, type TexSet, type TexSpec } from './textures';
import { surfaceCore } from './render/surface';
import { groundOptions, veilColor } from './groundOptions';
import { caveMaterial, surfaceMaterial, type CaveOpts, type SurfaceOpts } from './materials';
import { LAVA_TEX, SURF, SURFACES, surfaceOf, surfacePalette, trackSplashes, useCourseTones, courseSandTones } from './surfaces';
import { TUNNEL_SHOULDER, mulberry32, tunnelArc, type Path, type Sample, type TrackData } from './trackBuilder';
import { borderRocks, ROCK_VARIANTS } from './borderRocks';
import { hasRiver } from './riverCourse';
import { butte, landRim } from './landRim';
import { isAlpine, landOfCourse, ownKit } from './canyon';
import { wallDrifts } from './wallDrifts';
import { canyonWalls, crag, type Walls } from './cliffFace';
import { riverGeometry, riverMaterial } from './river';
import { endWalls, startWalls } from './wallCrew';
import { decksOf } from './decks';
import { kitPart, loadKit } from './kits';
import { loadRocks } from './rockParts';
import { bury, root } from './anchor';
import { bridgeKit, bridgeworks, deckSink, type Works } from './bridgework';
import { chargePads, superworks } from './superworks';
import { dolineOf, overHole } from './courses/doline';
import { builtUp, deepRuns, hallRooms, hasHalls, landOf, landPlaces, onTatooine, settleLand, SKIN, Umland } from './courses/tatooine';
import { type BuildingSet, buildingSet, dice, pieceQuality, StartArea } from './buildings';
import { buildColumn, buildSoffit, buildMouth } from './buildings/pieces';
import { archRock, carve, Variety, type Family, seracRock } from './rockField';
import { MeshLevels } from './meshLevels';
import { type Look, prepareRocks, REACH_DIRS, RockField, rockForms, rockGeometryOf, type RockForm, type RockSpot, modelled, ribForms } from './rockKit';
import { outcropSpots } from './outcrops';
import { bankGeometry, wander } from './roadBank';
import { bedHeight, canScatter, forkSoil } from './roadBed';
import { roadChips } from './roadChips';
import { galleryGuides } from './turnGuides';
import { dryTunnels } from './dryTunnels';
import { MIRROR_LAYER } from './lakeMirror';
import { addProps, type Emitter } from './props';
import { addMechProps } from './mechProps';
import { addFlyers } from './flyers';
import { addPrison, type Prison } from './prison';
import { addWayside, waysideKit } from './wayside';
import { addDetention, detentionLayout } from './detention';
import { addLunarWorks, lunarSites } from './lunarWorks';
import { addAmbience, type Ambience } from './ambience';
import { addSciFi, oceanWindowMaterial } from './scifi';
import { hasPlants, Plants } from './flora';
import { climbOver, weathered } from './flora/climb';
import { TUNNEL_DECK } from './physics';
import { addTrackDetail } from './trackDetail';
import { GROUND_ORDER, registerScenery, StaticBatcher } from './trackMesh';
import { pylonGeometry, crystalClusterGeometry, rockGeometry } from './decorGeo';
import { addFarLand, addSkyline, buildTerrain, keepLand, makeTerrainField, recallLand, terrainCell, terrainCorners, terrainExtent, terrainMeshHeight, type TerrainField } from './terrain';
import { GLACIER, glacierSkin, glacierVault } from './render/glacier';
import { nearGround, type NearGround } from './nearGround';
import { groundWithRelief } from './nearRelief';
import { buildSnowDeck } from './snowDeck';
import { buildSandDeck, type SandDeck } from './sandDeck';
import { buildWaterDeck, liquidPlane, type WaterDeck, type WaveLook } from './waterDeck';
import { buildLavaDeck, type LavaDeck, type LavaLook } from './lavaDeck';
import { trackLife } from './groundTracks';
import { buildSetPieces, type SetPieceFx } from './setPieces';
import { addLandmarks } from './landmarks';
import { bareStretches, eyeCatchers, storyClearing, storySites, type StorySite } from './storySites';
import { litterSpots, type LitterStore } from './litter';
import { addLitter, addStoryPlaces } from './storyPlaces';
import { oceanLook, oceanLoop, oceanMesh, oceanTexture, seaDepth, type OceanLook, type SeaDepth } from './ocean';
import { DRIFT_GROUND, DRIFT_SNOW, landMap, lavaSeaMaterial, layersFor, LIQUIDS, seaMotion, STRATA, TERRAIN_GLINT, terrainMaterial, waterMaterial, type WaterFx } from './terrainMaterial';
import { hasPbr } from './pbrTex';
import { buildGroundCover } from './groundCover';
import { sectorView } from './sectorView';
import { buildSmoke, type SmokeSrc } from './smoke';
import { ForestRuins, RUIN_ROOM, ruinSites } from './forestRuins';
import { capsOf, GlowCaps, type Perch } from './glowCaps';
import { buildLife, type LifeAudio, type PodPos } from './wildlife';
import { devilHomes, DustDevils } from './dustDevils';
import { RefineryLand, refinerySites } from './refineryLand';
import { FoundryLand, foundrySites } from './foundryLand';
import { fallsAsh } from './ashRain';
import { ASHEN, footCracks, footLamps, rimedLining, tubeLining } from './render/lavaGround';
import { hullLining, packedSnow } from './render/polarLining';
import { seaView, seaWays } from './render/seaView';
import { HOOD_SIDE, underLid, wallLid } from './wallLid';
import { buildCourse, courseLand, coursePlaces, courseSand } from './courses';
import { onIlum } from './courses/ilum';
import { onMoon } from './courses/moon';
import { hallDist } from './courses/moonPlan';
import { moonTube } from './courses/moonTube';
import { TUN_ARC, TUN_SEG } from './tunnelShell';
import { aisleCut } from './courses/moonPlan';
import { coldPlates } from './courses/moonSkin';
import { onTide } from './courses/tide';
import { cutClean, insideCave } from './caveCut';
import { backOff, dividesOf, pillarRings, pillarsOf, zoneOf } from './caveWall';
import { lanternsOf, openAt, skylightsOf, timbered } from './courses/boonta';
import { HOT, isHot } from './render/hotLand';
import { Onlookers, onlookerSpots } from './onlookers';
import { eyeWays, RaceEyes } from './raceEyes';
import { addWaterfalls, type CascadeSpot } from './waterfalls';
import { liquidVents } from './liquidVents';
import { STREAMS } from './streams';
import type { PodState } from './physics';

// cheap 2D value noise
function h2(x: number, y: number) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
export function vnoise(x: number, y: number) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = h2(ix, iy), b = h2(ix + 1, iy), c = h2(ix, iy + 1), d = h2(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}
function fbm(x: number, y: number, o = 5) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += vnoise(x * f, y * f) * a; a *= 0.5; f *= 2.02; } return s; }
export function ridged(x: number, y: number, o = 5) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { const n = 1 - Math.abs(vnoise(x * f, y * f) * 2 - 1); s += n * n * a; a *= 0.5; f *= 2.03; } return s; }
export const sstep = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export interface WorldTimings { /** coarser versions of the heavy meshes (meshLevels.ts) */ levelsMs?: number; texMs: number; trackMs: number; terrainMs: number; /** depth map of the open sea */ seaMs: number; coverMs: number; /** how long the world waited for the shapes of its rocks */ rockWaitMs?: number; /** placing them, the arches and the rows */ rocksMs?: number; totalMs: number; coverCount: number; lifeCount: number }

export interface World {
  /** what grows (flora/); null on the moon */ plants: Plants | null;
  /** the rocks of the land, one field per family (rockKit.ts) */ rocks: RockField[];
  /** what breaks on the road, and its pieces (breakage/) */ breakage: Breakage; setLodBias: (v: number) => void;
  /** how far away scenery still throws shadows, metres (the reach of the sun shadows: sunShadow.ts) */ setShadowReach: (m: number) => void;
  group: THREE.Group;
  heightAt: (x: number, z: number) => number;
  /** how closely the walls of a canyon stand round a place of a course, 0 … 1 (only the desert has any) */ gorge?: (path: number, idx: number) => number;
  /** light that the walls of a gorge get from below (Mustafar: from the melt, as it comes back from smoke and stone) */ gorgeGlow?: THREE.Color;
  update: (t: number, cam?: THREE.Vector3, pods?: PodPos[], look?: Look) => void;
  /** the parts that follow the camera (planet, ground cover, decor LOD, shadow casters) – splitscreen: once per view before it is drawn */
  view: (cam: THREE.Vector3, look?: Look) => void;
  /** what a pixel of the picture covers (radians): decides how coarse a distant mesh may be drawn */ setPixel: (angle: number) => void;
  flashField: (x: number, y: number, z: number, strength?: number) => void;
  nearAudio: (pos: THREE.Vector3, out: LifeAudio, right?: THREE.Vector3) => void;
  /** how hard the ground trembles, 0 … 1 (Magma-Inferno, plan step 2NA) */ quake: () => number;
  /** a flash of lightning, 0 … 1 (Malastare: gas catches fire) */ strike: (flash: number) => void;
  /** how loud the wind howls in the rock beside a place, 0 … 1 */ howl: (pos: { x: number; z: number }) => number;
  cascades: CascadeSpot[];
  timings: WorldTimings;
  tvCams: THREE.Vector3[];
  glossy: THREE.Mesh[];
  emitters: Emitter[];
  setPieces: { update: (t: number, raceTime: number, pods: PodState[], dt: number, frozen: boolean, wait?: boolean) => SetPieceFx[] };
  /** 2026-12-05 – dynamic ground: the relief of the engines' furrows in loose ground (sandDeck.ts). null: the graphics setting is off
   *  or the track has no such ground. The game steps it. */
  sand: SandDeck | null;
  /** fine rings of ground round the camera (plan step 2A, point 3); null: setting off */ near: NearGround | null;
  /** 2026-12-05 – Oovo IV: guard towers, searchlights, floodlights and chevron boards (prison.ts). On every other world: the
   *  chevron boards and floodlights at the forks of its Nebenstrecken; null where a track has none. */
  prison: Prison | null;
  /** 2026-12-05 – what stands beside the road to make the land look lived in (ambience.ts; nothing on a world without a kit). */
  ambience: Ambience;
  /** 2026-12-05 – how dark it is, 0 (day) … 1 (night): what burns only at night follows it (the floodlights at the forks, the
   *  lamps of ambience.ts). The game calls it every frame. */
  setLight: (k: number) => void;
  /** 2026-12-05 – fluid water: the waves and the foam the pods leave on lakes and sea (waterDeck.ts). null: the graphics setting is
   *  off or the track has no lake. The game steps it. */
  water: WaterDeck | null;
  lava: LavaDeck | null;
  dispose: () => void;
}

const yield_ = () => new Promise(r => setTimeout(r, 0));

/** The large texture sets a world needs – exported so Game can start synthesising them before the renderer is even initialised. */
/** Session 20: which real photo set (pbrTex.ts) replaces a procedural texture – graded to the palette of the world. */
const PHOTO_WALL: Record<string, string> = { rock: 'cliff', basalt: 'cliff', snow: 'cliff' };
const PHOTO_GROUND: Record<string, string> = { desert: 'wash', mesa: 'wash', ice: 'snow', jungle: 'soil', malastare: 'cracked', aquilaris: 'sand', oovo: 'regolith', crystal: 'snow' };
const PHOTO_BASIN: Record<string, string> = { desert: 'cracked', mesa: 'cracked', ice: 'ice', jungle: 'mud', malastare: 'mud', aquilaris: 'sand', oovo: 'regolith' };
const OOVO_GROUND = ['#4a4c52', '#6e7078', '#96989e'];
/** Sheet metal of the prison station (reflects 0.2 to 0.35, PLAN.WORLDS.md). Lighter than it looks on purpose: what is drawn by a formula takes its palette as linear light. */
const STATION = { deck: ['#83888f', '#adb2b9', '#dadde0'], hull: ['#858a90', '#babdc1', '#e4e5e6'] };
export function worldTextureSpecs(theme: ThemeDef, gfx: GfxSettings, course = ''): TexSpec[] {
  const P = useCourseTones(course) ?? theme.palette, texRes = gfx.texRes, TL = layersFor(theme.id), lres = Math.min(texRes >= 4096 ? 2048 : 1024, texRes);
  // (4096 is the step of the 4K scans: what is drawn by a formula stays at 2048, it has nothing finer to show)
  const drawn = (photo?: string) => (hasPbr(photo) ? texRes : Math.min(2048, texRes));
  const specs: TexSpec[] = [
    { kind: theme.road, palette: theme.id === 'oovo' ? STATION.deck : P.road, size: drawn(), seed: 11 }, { kind: theme.wall, palette: theme.id === 'oovo' ? STATION.hull : P.wall, size: drawn(PHOTO_WALL[theme.wall]), seed: 22, photo: PHOTO_WALL[theme.wall] },
    { kind: theme.ground, palette: theme.id === 'oovo' ? OOVO_GROUND : P.ground, size: drawn(theme.emissiveGround ? undefined : PHOTO_GROUND[theme.id]), seed: 33, emissive: theme.emissiveGround, photo: theme.emissiveGround ? undefined : PHOTO_GROUND[theme.id] },
    { kind: 'gravel', palette: 'gravel' in P ? P.gravel : TL.gravel, size: lres, seed: 57, photo: 'gravel' },
    { kind: 'cracked', palette: TL.basin, size: lres, seed: 68, emissive: TL.basinEmissive, photo: TL.basinEmissive ? undefined : PHOTO_BASIN[theme.id] },
  ];
  // The land's own rock where it differs from the wall. A world with a BUILT wall always gets one (grey if it names no colours):
  // without it steep land, boulders and rock rows were plated with the wall's metal panels (Aquilaris until 2026-11-23).
  if (TL.cliff || hasBuiltWall(theme)) specs.push({ kind: 'rock', palette: TL.cliff ?? ['#3a3a3a', '#5c5c5c', '#848484'], size: drawn('cliff'), seed: 79, photo: 'cliff' });
  return specs;
}

export async function buildWorld(td: TrackData, theme: ThemeDef, gfx: GfxSettings, progress: (p: number, msg: string) => void): Promise<World> {
  const tStart = performance.now();
  const group = new THREE.Group();
  const rng = mulberry32(1234 + td.N);
  const dry0 = theme.id === 'desert' || theme.id === 'mesa';
  const geoQ = gfx.geometry;
  const aniso = gfx.anisotropy ?? 8;
  const disposables: { dispose: () => void }[] = [];
  const glossy: THREE.Mesh[] = [];

  progress(0.05, 'Generiere UHD-Texturen …'); await yield_();
  const tTex0 = performance.now();
  // Session 13: all large texture sets are synthesised in parallel workers while the main thread already builds the terrain field
  const TL = layersFor(theme.id);
  const specs = worldTextureSpecs(theme, gfx, td.def.id);
  const texJob = generateTextures(specs, aniso);
  const openSea = theme.terrain === 'ocean' && gfx.engine === 'next' && surfaceCore() ? oceanLoop() : null;
  // (the shapes of the rocks are carved in further workers meanwhile, see rockKit.ts)
  const rockJob = prepareRocks(theme.id, ['shelf', ...(theme.decor.includes('spires') && !modelled(theme.id) ? ['tower' as const] : []), ...(theme.decor.includes('mesas') ? ['table' as const] : []), 'stone'], geoQ);
  const builds = buildingSet(theme.id); disposables.push(builds); // (gates, start areas and tunnel mouths share it)
  const T = theme.terrain;
  const hasLake = trackSplashes(td.paths);
  const hasMelt = td.main.samples.some(q => surfaceOf(q.surf).liquid === 'lava');
  const tileJob = restoreSurfaceTiles(theme.id, hasLake || T === 'jungle' || T === 'ocean' || theme.id === 'ice', T === 'lava' || hasMelt);
  const known = await recallLand(td, theme), field = courseLand(td, makeTerrainField(td, theme, terrainCell(gfx.geometry))); const { heightAt, nearest, avgY } = field; if (!known) keepLand(td, theme);
  const campus = detentionLayout(td);
  if (campus.length) {
    const clear = field.roadClear;
    field.roadClear = (x,z,r,margin) => clear(x,z,r,margin) &&
      campus.every(b => (x-b.x)**2 + (z-b.z)**2 > (b.r+r)**2);
  }
  // (2026-11-25) Whoever asks „is this spot clear of the road?" and hears yes, puts something there – rocks, trees, towers, decks.
  // The spots are kept, so that what is placed last (the holo boards and spectator boxes of flyers.ts) does not stand inside them.
  // (`soft`: what grows there – a story place has it cleared away, see `storyClearing`)
  const taken: { x: number; z: number; r: number; soft?: boolean }[] = [...campus]; let keepSpots = true; // (only while the world is built)
  const roadClear = (x: number, z: number, r: number, margin?: number) => { const ok = field.roadClear(x, z, r, margin); if (ok && keepSpots && r >= 1.5) taken.push({ x, z, r }); return ok; };
  const growClear: typeof roadClear = (x, z, r, margin) => { const n = taken.length, ok = roadClear(x, z, r, margin); for (let k = n; k < taken.length; k++) taken[k].soft = true; return ok; };
  const [[roadTex, wallTex, groundTex, gravelTex, basinTex, cliffT]] = await Promise.all([texJob, tileJob]);
  const cliffTex = cliffT ?? wallTex;
  const texMs = Math.round(performance.now() - tTex0);
  await yield_();

  const waterY = T === 'lava' ? Math.min(avgY - 14, td.bounds.minY - 8) : (T === 'jungle' || theme.id === 'ice') ? Math.min(avgY - 12, td.bounds.minY - 12) : T === 'ocean' ? (td.seaY ?? avgY - 26) : -1e9;

  const plx = gfx.parallax && (gfx.shaderDetail ?? 1) > 0 ? 1 : 0; const layers = (gfx.shaderDetail ?? 1) >= 2 ? 14 : 8;
  const bump = gfx.bumpMapping ?? true; const disp = (gfx.tessellation ?? 0) > 0 ? ((gfx.tessellation ?? 0) >= 2 ? 0.4 : 0.22) : 0;
  const roadDispOff = Math.min(0.08, disp * 0.22); // exact max offset of edge-locked road micro-relief
  const hwAvg = td.main.samples.reduce((acc, q) => acc + q.hw, 0) / td.N;
  const wallLedge = TL.ledgeColor && TL.ledgeAmt ? { color: TL.ledgeColor, amount: TL.ledgeAmt, rough: theme.id === 'ice' ? 0.66 : 0.86 } : undefined;
  const core = gfx.engine === 'next' && surfaceCore();
  ASHEN.value = core && fallsAsh(td.def.id) ? 1 : 0; // (ash on road, land and rock of the Aschefall-Sprint, plan step 2NB)
  const roadOpts: SurfaceOpts = {
    core, pan: theme.id === 'malastare' ? true : theme.id === 'lava' ? 'crust' : theme.id === 'jungle' ? 'forest' : undefined,
    drifted: core ? courseSandTones() : undefined,
    formation: theme.road === 'ice' ? 'ice' : theme.road === 'mud' ? 'sediment' : 'deck', detailKind: T === 'prison' ? 'grit' : detailKindForTheme(theme.id),
    aggregate: theme.road === 'mud' ? 0.91 : theme.road === 'road' || theme.road === 'lavaRoad' ? (dry0 ? 0.5 : 0.68) : 0, grit: dry0 ? 2.3 : undefined, // (on the dark deck of the desert the large chips looked like studs pressed into plastic)
    cloud: theme.clouds * 0.4, parallax: plx * (theme.road === 'mud' || theme.road === 'road' ? 0.057 : 0.032), layers,
    wet: theme.ambient === 'rain' ? 0.85 : theme.road === 'mud' ? 0.14 : 0,
    puddles: theme.ambient === 'rain' ? 0.38 : 0.24, rain: theme.ambient === 'rain',
    snow: theme.id === 'ice' ? 1 : theme.ambient === 'snow' ? 0.7 : 0, macro: 0.14, detail: 0.42, bump, displace: disp,
    micro: 0.92, microScale: [(2 * hwAvg) / 1.7, Math.max(24, hwAvg * 1.4) / 1.7],
    glacier: theme.road === 'ice' && core ? GLACIER.road : undefined,
    envMapIntensity: theme.road === 'ice' ? 1.6 : 0.65, emissive: theme.barrierColor, emissiveIntensity: 1.2,
    // glint grains (2026-12-05) in the snow that lies on the built road of a snow world
    glint: theme.id === 'ice' || theme.ambient === 'snow' ? 0.8 : 0, glintOn: 'snow',
  };
  const roadMat = surfaceMaterial(roadTex, roadOpts);
  let roadFade: THREE.Material | null = null; // the built deck with a noise dissolve: 26 m aprons where it meets a lake / plateau
  const roadFadeMat = () => { if (!roadFade) { roadFade = surfaceMaterial(roadTex, { ...roadOpts, displace: 0, fade: 'soft' }); if (theme.road === 'ice') (roadFade as THREE.MeshStandardMaterial).roughness = 0.6; disposables.push(roadFade); } return roadFade; };
  // ---- Session 20: one material per ground surface used on this track (photo sets graded to the world palette, world-space UVs) ----
  const usedSurf = [...new Set(td.paths.flatMap(pa => pa.samples.map(q => q.surf)))].filter(i => i > 0 && !!SURFACES[i].tex);
  const surfSets = await generateTextures(usedSurf.map(i => { const t = SURFACES[i].tex!; return { kind: t.kind, natural: true, palette: surfacePalette(theme.id, SURFACES[i]), size: hasPbr(t.set || undefined) ? gfx.texRes : Math.min(gfx.texRes, 1024), /* (a photo comes in 2K where the HQ class is there, else in 1K) */ seed: 200 + i, emissive: t.emissive, photo: t.set || undefined }; }), aniso);
  // 2026-11-23: two materials per surface. `surfMat` = the solid ground (opaque). `surfBlend` = the same picture alpha-blended by the
  // vertex attribute `aFade` (materials.ts, `fade: 'soft'`): where one surface runs into the next, and on the shoulders of a natural
  // road. (Before: one material with a hard noise dissolve – the transitions were cut-out blotches.)
  // molten lava (lake on the track, sea around the terrain): the flowing-lava photo set – see LAVA_TEX in surfaces.ts
  const lavaSet = T === 'lava' || hasMelt
    ? (await generateTextures([{ kind: LAVA_TEX.kind, palette: LAVA_TEX.pal, size: Math.min(gfx.texRes, 1024), seed: 99, emissive: LAVA_TEX.emissive, photo: LAVA_TEX.set }], aniso))[0] : undefined;
  const surfMat = new Map<number, THREE.Material>(), surfBlend = new Map<number, THREE.Material>();
  // 2026-12-05 – dynamic ground (graphics setting `surfaceSim`): loose ground keeps the furrows of the engines as relief around the
  // camera (sandDeck.ts), and the wind drives veils of sand over it (`driftVeil`). Without the setting the materials are as before.
  const sim = gfx.surfaceSim ?? 0;
  const sandDeck = sim > 0 && td.paths.some(pa => pa.samples.some(q => trackLife(q.surf) > 0)) ? buildSandDeck(sim, disposables) : null;
  // … and water is fluid: lakes and sea carry real swell, and the wakes of the pods run off as waves with foam (waterDeck.ts)
  const waterDeck = sim > 0 && (hasLake || td.river) ? buildWaterDeck(sim, disposables) : null;
  const lavaDeck = sim > 0 && lavaSet && hasMelt ? buildLavaDeck(sim, disposables) : null;
  usedSurf.forEach((i, k) => {
    const so = { ...groundOptions(i, theme, { plx, layers, bump, sim, core, sand: sandDeck && trackLife(i) > 0 ? sandDeck.look : undefined }), ashen: ASHEN.value > 0 };
    const m = surfaceMaterial(surfSets[k], so), mb = surfaceMaterial(surfSets[k], { ...so, fade: 'soft' });
    m.name = 'ground'; mb.name = 'groundBlend';
    surfMat.set(i, m); surfBlend.set(i, mb); disposables.push(m, mb);
  });
  // Note: displace=0 on wallMat keeps road-to-skirt joints, cliffs, tunnels, arches & pillars 100% seam-free!
  const wallOpts: SurfaceOpts = {
    core, icefall: theme.id === 'crystal' ? -0.26 : theme.id === 'ice', /* (Ilum: walls of glacier ice, dark rock where it has broken away) */ oily: theme.id === 'malastare', mossy: theme.id === 'jungle', columns: theme.id === 'lava',
    formation: hasBuiltWall(theme) ? 'deck' : 'rock',
    strata: hasBuiltWall(theme) ? undefined : STRATA[theme.id], ledge: core && theme.id === 'jungle' ? undefined : wallLedge, detailKind: T === 'prison' ? 'grit' : detailKindForTheme(theme.id),
    cloud: theme.clouds * 0.4, parallax: plx * 0.058, layers, normalScale: 1.5,
    macro: 0.3, detail: 0.62, bump, displace: 0, micro: 0.65, microScale: [18 / 1.7, 18 / 1.7],
    emissive: theme.id === 'oovo' ? '#ffe2bd' : '#ff5a10',
    emissiveIntensity: theme.id === 'crystal' ? 0 : theme.id === 'oovo' ? 1.15 : 1.35, // (rock does not glow on the crystal world, its few crystals do)
  };
  const wallMat = surfaceMaterial(wallTex, wallOpts);
  let wallBlend: THREE.Material | null = null; // the rock of the walls, alpha-blended by `aFade`: the outer half of a wall cap that runs out onto the land behind it
  const wallBlendMat = () => { if (!wallBlend) { wallBlend = surfaceMaterial(wallTex, { ...wallOpts, parallax: 0, fade: 'soft' }); wallBlend.name = 'cliffBlend'; disposables.push(wallBlend); } return wallBlend; };
  // Rock that GREW – boulders, rock rows, arches, obstacle rocks, stones – has the world's rock, not its wall: on Aquilaris and
  // Oovo IV the wall is built (`hasBuiltWall`), there `rockMat` is a material of its own (name `rock`), elsewhere it IS `wallMat`.
  const builtWall = hasBuiltWall(theme), rockTex = builtWall ? cliffTex : wallTex;
  const rockMat = builtWall ? surfaceMaterial(rockTex, { ...wallOpts, formation: 'rock', strata: STRATA[theme.id] }) : wallMat;
  if (builtWall) { rockMat.name = 'rock'; disposables.push(rockMat); }
  // Stones, rock rows and arches: the same rock laid on in metres (2026-12-26, plan step 2B, `stoneFace`). A wall keeps its own UVs.
  const stoneMat = surfaceMaterial(rockTex, { ...wallOpts, formation: 'rock', strata: STRATA[theme.id], metres: 5.2, micro: 0 }); stoneMat.name = 'stone'; disposables.push(stoneMat);
  // The rock kit (plan step 2B): stones, towers, tables and shelves of this world in one material. Sand of the land gathers at their feet.
  const kitMat = surfaceMaterial(rockTex, { ...wallOpts, formation: 'rock', strata: STRATA[theme.id], metres: 5.2, micro: 0, vertexColors: true, seat: { color: footColor(theme) } });
  kitMat.name = 'stoneKit'; kitMat.userData.world = true; disposables.push(kitMat); // (`world`: a stone changes its place in the buffers with its level, never in the land – prepass.ts)
  // Rock inside tunnels and caves: the walls' photo set projected in world space, lit by the tunnel's own lamps (`caveMaterial`).
  // `lit` reads the baked light per vertex (vault, shelves, end walls), `flat` has a fixed amount (instanced stalactites).
  // A BUILT wall keeps the vault's own UVs instead (panels follow the tube; projected in world space their seams would cross it at
  // any angle) – that is the wall material, double-sided, as before 2026-11-23.
  const caveOpts: CaveOpts = { core, dry: theme.id === 'lava', tile: 15, strata: STRATA[theme.id], normalScale: 1.5, emissive: wallOpts.emissive, emissiveIntensity: wallOpts.emissiveIntensity };
  // How much of it depends on the world. In a dark one (lava, moon, crystal) the lamps are all the light a tunnel has: CAVE_LIGHT[0].
  // In a bright one the fill light of the sky already lights the rock, the lamps only add a little: CAVE_LIGHT[1] – with the dark
  // amount the jungle cave glowed lime green, three to five times brighter than the land outside. Measure = the luminance of the
  // hemisphere light's ground colour (linear), that is what a roof receives: lava 0.012, moon 0.007, crystal 0.03 | jungle 0.083 and above.
  // 2026-11-23: measured on the WORLD (`THEMES`), not on the theme of this race – at night every world has a dark ground colour, and
  // the jungle tunnel glowed lime green again (amount 1.5 instead of 0.12). The night only adds a little: without the fill light of
  // the sky the lamps show more, up to three times the day amount (jungle at night: 0.36).
  const lumOf = (h: string) => { const c = new THREE.Color(h); return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b; };
  const gLum = lumOf((THEMES[theme.id] ?? theme).hemiGround), gNow = lumOf(theme.hemiGround);
  const gT = Math.min(1, gLum / 0.08), dayGain = CAVE_LIGHT[0] + (CAVE_LIGHT[1] - CAVE_LIGHT[0]) * gT * gT * (3 - 2 * gT);
  const caveGain = Math.min(CAVE_LIGHT[0], dayGain * (1 + 2 * Math.max(0, 1 - gNow / Math.max(1e-4, gLum))));
  const tube = theme.id === 'lava' && core, lampLight = (tube ? new THREE.Color('#ffd9bd').multiplyScalar(0.42) : new THREE.Color(theme.barrierColor).lerp(new THREE.Color('#ffffff'), 0.5)).multiplyScalar(caveGain); // (2N: black rock in lamp light, not pink rock)
  const tubeWall: THREE.Material | null = builtWall ? (theme.id === 'oovo' && core ? coldPlates(wallMat, 'tunnelWall', 0.46, 0.015) /* (rows of golden lamps made a friendly street of every tunnel in the prison) */ : wallMat.clone()) : null;
  if (tubeWall) { tubeWall.side = THREE.DoubleSide; tubeWall.name = 'tunnelWall'; disposables.push(tubeWall); }
  const caveRock: CaveRock = tubeWall ? { lit: tubeWall, flatMat: tubeWall, flat: () => tubeWall }
    : { lit: caveMaterial(wallTex, { ...caveOpts, light: { color: lampLight } }), flatMat: null, flat() { if (!this.flatMat) { this.flatMat = caveMaterial(wallTex, { ...caveOpts, light: { color: lampLight, level: 0.6 } }); this.flatMat.name = 'caveRockFlat'; disposables.push(this.flatMat); } return this.flatMat; } };
  if ((theme.id === 'ice' || theme.id === 'crystal') && core) { // the caves of Ando Prime and of the crystal world run through the glacier itself (plan steps 2L, 2R); lamps with a warm light, the blue is the ice's own
    const lamp = theme.id === 'ice' ? new THREE.Color('#ffe9cc').multiplyScalar(caveGain * 1.25) : new THREE.Color('#e6f3ff').multiplyScalar(caveGain * 1.1); caveRock.lit.dispose(); caveRock.lit = glacierVault({ lamp }); caveRock.flat = function () { if (!this.flatMat) { this.flatMat = glacierVault({ lamp, level: 0.6 }); this.flatMat.name = 'caveRockFlat'; disposables.push(this.flatMat); } return this.flatMat; };
  }
  // the crystal mine of the Heulerschlucht-Sprint: nobody changes its lamps any more, what lights it is the crystal (plan step 2LB)
  if (theme.id === 'ice' && core && td.def.id === 'howler') { const dim = glacierVault({ lamp: new THREE.Color('#ffb26a').multiplyScalar(caveGain * 0.5) }); dim.colorNode = dim.colorNode!.mul(0.42); dim.envMapIntensity = 0.12; dim.name = 'Stolleneis'; caveRock.gallery = dim; caveRock.tired = true; disposables.push(dim); }
  // the sulphur mine of the Malastare-100-Sprint: dark rock, sodium lamps low on the wall do the lighting (plan step 2MA)
  if (core && td.def.id === 'malastare') { const dim = caveMaterial(wallTex, { ...caveOpts, envMapIntensity: 0.16, light: { color: new THREE.Color('#ffdcb4').multiplyScalar(caveGain * 0.3) } }); dim.name = 'Schwefelrock'; caveRock.gallery = dim; caveRock.tired = true; disposables.push(dim); }
  // the gas store of the Methan-Derby: rock black with oil, the blisters on it do the lighting; the pump room has lamps of its own (plan step 2MB)
  if (core && td.def.id === 'methane') { const soot = (name: string, k: number, dark: number) => { const m = caveMaterial(wallTex, { ...caveOpts, envMapIntensity: 0.2, light: { color: new THREE.Color('#ffdcb0').multiplyScalar(caveGain * k) } }); m.colorNode = m.colorNode!.mul(dark); m.name = name; return m; }; caveRock.lit.dispose(); caveRock.lit = soot('caveRock', 0.45, 0.5); caveRock.gallery = soot('Pumpenfels', 0.22, 0.42); caveRock.tired = true; disposables.push(caveRock.gallery); }
  // the tube of Magma-Inferno and the hearth of the Aschefall-Sprint: basalt that melt has lined, what glows in it and a few lamps light it (plan steps 2NA, 2NB)
  if (core && (td.def.id === 'magma' || td.def.id === 'ashfall')) {
    const made = (level?: number) => tubeLining(caveMaterial(wallTex, { ...caveOpts, strata: undefined, tile: 12.5, normalScale: 1.9, envMapIntensity: 0.2, light: { color: new THREE.Color('#ffe3cb').multiplyScalar(caveGain * 0.4), level } }), level === undefined);
    caveRock.lit.dispose(); caveRock.lit = made(); caveRock.flat = function () { if (!this.flatMat) { this.flatMat = made(0.8); this.flatMat.name = 'caveRockFlat'; disposables.push(this.flatMat); } return this.flatMat; };
  }
  // the built tunnels of the Aschefall-Sprint carry the cold main of the works: rimed rock in a cold light (plan step 2NB)
  if (core && td.def.id === 'ashfall') { const cold = rimedLining(caveMaterial(wallTex, { ...caveOpts, strata: undefined, normalScale: 1.7, envMapIntensity: 0.22, light: { color: new THREE.Color('#b9d6ff').multiplyScalar(caveGain * 0.62) } })); cold.name = 'Kühlstollen'; caveRock.built = cold; disposables.push(cold); }
  // the avalanche gallery of the ring is lined with insulated plates, see polarLining.ts
  if (core && td.def.id === 'frost') { const lamp = new THREE.Color('#ffe9cf').multiplyScalar(caveGain * 0.42), hull = hullLining(caveMaterial(wallTex, { ...caveOpts, strata: undefined, light: { color: lamp } }), lamp); hull.name = 'Schalenauskleidung'; caveRock.built = hull; disposables.push(hull); }
  if (!tubeWall) { caveRock.lit.name = 'caveRock'; disposables.push(caveRock.lit); }
  if (theme.id === 'mesa' && td.paths.some(p => p.alt === 'mine')) {
    // The open desert's strong diffuse fill made a shaded tunnel look like
    // sunlit rock. Cut the diffuse fill but retain the light of the fixtures.
    const inner = caveMaterial(wallTex, { ...caveOpts, envMapIntensity: 0.19, light: { color: lampLight } });
    inner.colorNode = inner.colorNode!.mul(0.16);
    inner.name = 'caveRock';
    caveRock.gallery = inner;
    disposables.push(inner);
  }
  // 2026-12-05 – Oovo IV: a cave is a mine (`CaveRock.mine`): the moon's own rock instead of the station's wall panels, lit by sodium
  // work lamps instead of the blue of the track.
  if (theme.terrain === 'prison') {
    const glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(MINE_LAMP).multiplyScalar(1.5), side: THREE.DoubleSide });
    const out = rockMat.clone(); out.side = THREE.DoubleSide; out.name = 'mineRidge';
    const lit = caveMaterial(rockTex, { core, tile: 15, strata: STRATA[theme.id], normalScale: 1.5, light: { color: new THREE.Color(theme.id === 'oovo' ? '#ffe8d0' : MINE_LAMP).multiplyScalar(caveGain) } }); lit.name = 'mineRock'; // (the moon: grey rock in white light, it looked like a desert cave)
    // (the vault's triangles face inwards – `buildTunnel` winds its rings that way)
    const vault = lit.clone(); vault.side = THREE.FrontSide; vault.name = 'mineVault';
    const hull = rockMat.clone(); hull.side = THREE.BackSide; hull.name = 'mineHull';
    caveRock.mine = { lit, vault, hull, top: rockMat, out, glow }; disposables.push(glow, out, lit, vault, hull);
  }
  const land = field.erosion ? landMap(field.erosion) : undefined; if (land) disposables.push(land.tex);
  const grounds = stackSets([groundTex, gravelTex, basinTex, cliffTex]), [groundSet, gravelSet, basinSet, rockSet] = grounds.sets; disposables.push(grounds);
  const terrExt = terrainExtent(td, gfx.drawDistance);
  const baseY = terrainMeshHeight(field, terrExt, geoQ);
  // Fine rings of ground round the camera (plan step 2A, point 3): next chain, from „Hoch“ on, one view only. Stones and litter ask `groundY`, which has
  // the relief of the rings; what brings a ground of its own (shoulders, places, banks) asks `baseY`, and there the relief stays out (`calm`).
  const fineGround = core && geoQ >= 2 && (gfx.nearGround ?? false), calm: { x: number; z: number; r: number }[] = [];
  const corners = fineGround ? terrainCorners(field, theme, terrExt, geoQ, { edge: field.edgeDist, water: waterY, calm }) : null, near = corners ? nearGround(theme.id, corners, disposables) : null;
  const groundY = corners && near ? groundWithRelief(corners, near.tile, { base: baseY, edge: field.edgeDist }) : baseY;
  const groundLook: Parameters<typeof terrainMaterial>[0] = {
    icy: theme.id === 'crystal' ? -0.17 : undefined, oily: core && theme.id === 'malastare', wooded: core && theme.id === 'jungle', drifted: core ? courseSandTones() : undefined, land, streams: core ? STREAMS[theme.id] : undefined, relief: core && plx ? ((gfx.shaderDetail ?? 1) >= 2 ? 2 : 1) : 0, calm: core, rain: theme.ambient === 'rain',
    themeId: theme.id, ground: groundSet, gravel: gravelSet, basin: basinSet, rock: rockSet, meanElevation: avgY,
    groundScale: !theme.emissiveGround && hasPbr(PHOTO_GROUND[theme.id]) ? 2.7 : 1, // photo ground: ~11 m tiles instead of 30 m
    layers: TL, strata: STRATA[theme.id], cloud: theme.clouds * 0.45, bump, waterY,
    emissive: theme.emissiveGround ?? '#ff4a10', emissiveIntensity: 1.1,
    glint: TERRAIN_GLINT[theme.id] ?? 0, sand: courseSand(td),
    drift: sim > 0 && DRIFT_GROUND.includes(theme.ground) ? veilColor(theme.palette.ground[2]) : undefined, driftTint: theme.ground === 'snow' ? DRIFT_SNOW : undefined,
  };
  if (groundLook.sand) disposables.push(groundLook.sand.tex);
  const groundMat = terrainMaterial({ ...groundLook, hole: near?.inside });
  if (near) { const m = terrainMaterial({ ...groundLook, near: near.inputs }); m.name = 'terrainNear'; disposables.push(m); near.build(m, group); }
  disposables.push(roadMat, wallMat, groundMat);
  roadMat.name = 'road'; wallMat.name = 'cliff'; groundMat.name = 'terrain'; // (the harness finds meshes by the name of their material)
  if (theme.road === 'ice') roadMat.roughness = 0.6;
  const batcher = new StaticBatcher(gfx.batching ?? true);

  progress(0.35, 'Baue Strecke & Schluchten …'); if (dry0 || hasHalls(td) || ownKit(td.def.id)) await Promise.all([loadKit(td.def.id), loadRocks(td.def.id)]); else if (onTide(td) || onMoon(td) || onIlum(td)) await loadKit(td.def.id); await yield_();
  const tTrack0 = performance.now();
  const maxStep = geoQ >= 3 ? 2 : geoQ === 2 ? 3 : 5;
  const chips = roadChips(theme.id, gfx.detail, bump ? gravelTex.normalMap : null);
  const lids = wallLid(td);
  const across = (geoQ >= 3 ? 32 : geoQ === 2 ? 22 : 14) + ((gfx.tessellation ?? 0) >= 2 ? 8 : (gfx.tessellation ?? 0) > 0 ? 4 : 0);

  // Sculpted stratified canyon wall profile: basal scree toe -> undercut face -> stepped bench -> overhang -> upper bench -> rounded rim
  // Tatooine (remake, 2026-12-28): beds of hard rock that broke off, wall and ledge in turn, instead of one lump leaning back
  const dry = theme.id === 'desert' || theme.id === 'mesa';
  const cliffProf: [number, number][] = dry ? [
    [0, 0], [0.3, 0.03], [0, 0.1], [-0.1, 0.22], [0.35, 0.25], [2.1, 0.275], [1.8, 0.39], [1.95, 0.5], [2.6, 0.53], [5.6, 0.56], [5.3, 0.68], [5.5, 0.78], [6.2, 0.81], [10.4, 0.85], [10.1, 0.94], [10.8, 0.975], [15, 1.0],
  ] : [
    [0, 0], [0.22, 0.08], [1.35, 0.22], [0.85, 0.36], [1.9, 0.5],
    [3.1, 0.57], [2.55, 0.68], [4.8, 0.77], [7.4, 0.84], [10.4, 0.92], [15, 1.0],
  ];
  const abutmentMetal = weathered({ color: '#4d525c', metalness: 0.82, roughness: 0.38 }, theme.id) as THREE.MeshStandardMaterial;
  disposables.push(abutmentMetal);

  // ---- 2026-11-23: what lies beside a natural road (user decision: no visible road edge on natural ground) ----
  // Per sample and side an edge strip in the picture of the road's own ground:
  //   kind 1, shoulder (beside a rock border): the ground of the road runs on beyond the road edge, comes down to the terrain over
  //           `SHOULDER` metres and thins out into it (alpha). Full width along a rock border, eased to 0 over 6 samples towards
  //           its ends, shortened where another stretch of road is near.
  //   kind 2, apron (beside a canyon wall): 1.7 m of ground banked up against the foot of the wall – it covers the rock ditch
  //           between road edge and wall that used to end the sand in a straight line.
  // `edgeY` = the surface of the strip `d` metres outside the road edge. A shoulder follows the plane of the road first and then the
  // DRAWN terrain (`groundY`: the terrain mesh, not the field – between its vertices the mesh cuts the field's corners).
  const SHOULDER = 9 + terrainCell(geoQ) * 0.35, APRON = 3.9; // (2C: the foot of a wall recedes by up to 2.9 m, the ground follows into its niches)
  interface EdgeStrip { w: [number, number]; k: [number, number] } // per side (0 = left, 1 = right): width in metres, kind
  const edgeStrips = new Map<Sample, EdgeStrip>();
  const stripOf = (q: Sample) => { let e = edgeStrips.get(q); if (!e) { e = { w: [0, 0], k: [0, 0] }; edgeStrips.set(q, e); } return e; };
  for (const pa of td.paths) {
    const P = pa.samples, n = P.length;
    for (const sd of [-1, 1]) {
      const si = sd > 0 ? 1 : 0, natural = (q: Sample) => q.surf > 0 && !q.lake && !q.gap && !(q.roof > 0);
      const on = P.map(q => natural(q) && !!(sd > 0 ? q.rockR : q.rockL) && !(sd > 0 ? q.openR : q.openL)); // (beside open land the row stands out at its end, not at the road)
      const dist = new Float32Array(n).fill(1e6); // samples to the nearest sample without rock border, along the path
      for (const dir of [1, -1]) { let d = 0; for (let k = 0, m = pa.closed ? 2 * n : n; k < m; k++) { const i = dir > 0 ? k % n : n - 1 - (k % n); d = on[i] ? d + 1 : 0; if ((k >= n || !pa.closed) && d < dist[i]) dist[i] = d; } }
      for (let i = 0; i < n; i++) {
        const q = P[i];
        if (on[i]) {
          const t = Math.max(0, Math.min(1, (dist[i] - 1) / 6)); let w = SHOULDER * t * t * (3 - 2 * t);
          if (w > 0.5) { let ok = 0; for (const c of [1, 0.6, 0.3]) { const lat = sd * (q.hw + w * c); if (field.edgeDist(q.x + q.rx * lat, q.z + q.rz * lat) > w * c * 0.55) { ok = c; break; } } w *= ok; }
          if (w > 0.5) { const e = stripOf(q); e.w[si] = w; e.k[si] = 1; }
        } else if (natural(q) && (sd > 0 ? q.hR : q.hL) > 0 && !(sd > 0 ? q.openR : q.openL) && q.tun !== 3 && (pa.id === 0 || (i >= 70 && i <= n - 71))) { // (not where a branch road is tucked under the main road)
          const e = stripOf(q); e.w[si] = APRON; e.k[si] = 2;
        }
      }
    }
  }
  const edgeY = (q: Sample, sd: number, d: number) => {
    const e = edgeStrips.get(q), si = sd > 0 ? 1 : 0, w = e ? e.w[si] : 0;
    const yP = q.y + q.ramp - sd * q.hw * q.bank - d * (sd * q.bank + 0.4 / q.hw); // the road's own cross slope continued (camber + crown)
    if (d <= 0 || w <= 0) return yP;
    if (e!.k[si] === 2) return yP + (0.3 + 0.75 * fbm(q.s * 0.17 + sd * 5.1, 2.7, 3)) * d / w; // (heaped up unevenly against the wall)
    const lat = sd * (q.hw + d), u = Math.min(1, d / w), t = Math.max(0, Math.min(1, (u - 0.1) / 0.56)), k = t * t * (3 - 2 * t);
    // (where the land stands higher than the road the shoulder climbs onto it: it used to dive under it there, and the cut was a line, 2C)
    const g = baseY(q.x + q.rx * lat, q.z + q.rz * lat) + 0.16; return Math.max(yP + (Math.min(g, yP) - yP) * k, d > 0.7 ? Math.min(g, yP + 1.1 * d) : -1e9);
  };

  /** the drawn face of the canyon walls: per sample of the main road and side (left, right) its metres beyond the road edge and its height, foot to rim */
  const wallFaces = new Map<Sample, (Float32Array | undefined)[]>();
  for (const path of td.paths) {
    const S = path.samples, n = S.length;
    const idxs: number[] = [0]; let last = 0;
    for (let i = 1; i < n; i++) {
      const a = S[last], b = S[i], pv = S[i - 1];
      const turn = Math.abs(Math.atan2(a.tx * b.tz - a.tz * b.tx, a.tx * b.tx + a.tz * b.tz));
      const flag = pv.gap !== b.gap || pv.canyon !== b.canyon || pv.openL !== b.openL || pv.openR !== b.openR || pv.bridge !== b.bridge || b.ramp > 0 || pv.ramp > 0 || pv.surf !== b.surf;
      const dy = Math.abs((b.y + b.ramp) - (a.y + a.ramp)) + Math.abs(b.bank - a.bank) * b.hw;
      if (flag && i - 1 > last) { idxs.push(i - 1); last = i - 1; }
      const spacing = canScatter(b) ? (geoQ > 1 ? 1 : b.surf === SURF.road ? 3 : 2) : b.surf > 0 && geoQ > 1 ? 1 : maxStep; // (2 m on every natural ground: its shoulders cannot thin out unevenly between rows 6 m apart, 2C)
      if (flag || i - last >= spacing || turn > 0.02 || dy > 0.36) { idxs.push(i); last = i; }
    }
    if (path.closed) idxs.push(0); else if (idxs[idxs.length - 1] !== n - 1) idxs.push(n - 1);

    // ---- road deck (smooth camber + beveled outer curb shoulder) – Session 20: one strip per ground surface ----
    {
      const K = idxs.length, cls = (sf: number) => sf === 0 ? 0 : SURFACES[sf].flat ? 2 : 1; // 0 built deck · 1 natural ground · 2 basin (sheet: buildBasins)
      const runs: { a: number; b: number; sf: number }[] = [];
      for (let k = 1, a = 0; k <= K; k++) if (k === K || S[idxs[k]].surf !== S[idxs[a]].surf) { runs.push({ a, b: k - 1, sf: S[idxs[a]].surf }); a = k; }
      // Session 15: the deck's v is integrated segment by segment (dividing the whole distance by a changing width smeared the texture)
      const dAcc = new Float32Array(K), vAccs = new Float32Array(K);
      for (let k = 1; k < K; k++) { const s = S[idxs[k]], pr = S[idxs[k - 1]], d = Math.hypot(s.x - pr.x, s.z - pr.z); dAcc[k] = dAcc[k - 1] + d; vAccs[k] = vAccs[k - 1] + d / Math.max(24, (s.hw + pr.hw) * 0.7); }
      // branch roads (shortcuts, cave tubes) start and end INSIDE the main road: there they are tucked 12 cm under its surface instead of
      // lying on top of it (their crown and edge used to show as ridges across the main road)
      const M = td.main.samples, nm = M.length, sink = deckSink(td, path);
      const tuck = (k: number, x: number, z: number, y: number) => {
        if (path.id === 0) return y;
        const i = idxs[k], c = i < 70 ? path.mainFrom : i > n - 71 ? path.mainTo : NaN; if (c !== c) return y;
        let bq = M[0], bd = 1e12; for (let j = c - 60; j <= c + 60; j += 2) { const q = M[((j % nm) + nm) % nm], d = (q.x - x) ** 2 + (q.z - z) ** 2; if (d < bd) { bd = d; bq = q; } }
        const lat = (x - bq.x) * bq.rx + (z - bq.z) * bq.rz; if (Math.abs(lat) > bq.hw - 0.3 || bq.gap) return y;
        return Math.min(y, bq.y + bq.ramp - lat * bq.bank - 0.12);
      };
      /** one cross row of vertices; `tile` > 0 = natural ground (world-space UVs, no kerb lip), 0 = built deck (u across, v along) */
      const row = (k: number, lift: number, tile: number, pos: number[], uv: number[], apron?: number[]) => {
        const s = S[idxs[k]], lipStart = 1 - 2 / across, low = sink ? sink[idxs[k]] : 0; if (low) lift -= low;
        for (let a = 0; a <= across; a++) {
          const f = a / across, lat = -s.hw + f * 2 * s.hw, e = Math.abs(f * 2 - 1);
          const lip = !tile && e > lipStart ? 0.18 * (e - lipStart) / (1 - lipStart) : 0;
          const x = s.x + s.rx * lat, z = s.z + s.rz * lat;
          // Shared by both sides of every material transition; never offset the kerb seam.
          const bed = s.y + s.ramp - lat * s.bank + (1 - e * e) * 0.2 + lip + bedHeight(s, x, z, lat);
          const seam = tile && path.alt ? forkSoil(td.main, path, idxs[k], x, z, bed) : null;
          pos.push(x, seam ? seam.y + lift : tuck(k, x, z, bed + lift), z);
          if (apron) apron.push(seam?.cover ?? 0);
          if (tile) uv.push(x / tile, z / tile); else uv.push(f, vAccs[k]);
        }
      };
      const emit = (k0: number, k1: number, pos: number[], uv: number[], mat: THREE.Material, fade?: number[], order?: number) => {
        const ind: number[] = [];
        for (let k = k0 + 1; k <= k1; k++) {
          if (S[idxs[k]].gap || S[idxs[k - 1]].gap) continue;
          const r0 = (k - 1 - k0) * (across + 1), r1 = r0 + across + 1;
          for (let a = 0; a < across; a++) ind.push(r0 + a, r0 + a + 1, r1 + a, r0 + a + 1, r1 + a + 1, r1 + a);
        }
        if (!ind.length) return;
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        if (fade) g.setAttribute('aFade', new THREE.Float32BufferAttribute(fade, 1));
        g.setIndex(ind); g.computeVertexNormals();
        batcher.addStrip(g, mat, 5400, false, order);
      };
      /** walks from row k0 in direction dir until `dist` metres are covered or `lim` is reached */
      const span = (k0: number, dir: number, lim: number, dist: number) => { let k = k0; while (k !== lim && Math.abs(dAcc[k] - dAcc[k0]) < dist) k += dir; return k; };
      runs.forEach((r, ri) => {
        const c = cls(r.sf), prev = runs[ri - 1], next = runs[ri + 1], last = Math.min(K - 1, r.b + 1);
        if (c === 2) return;
        if (c === 0) {
          const pos: number[] = [], uv: number[] = [];
          for (let k = r.a; k <= last; k++) {
            row(k, 0, 0, pos, uv);
            if (roadOpts.aggregate && k > r.a+1 && k < r.b && (path.id === 0 || (idxs[k] > 70 && idxs[k] < n-70))) {
              chips.scatter(S[idxs[k-1]], S[idxs[k]], pos, (k-r.a-1)*(across+1), across+1, across);
            }
          }
          emit(r.a, last, pos, uv, roadMat);
          // apron: next to a lake / plateau the deck dissolves over 26 m instead of ending in a straight edge
          for (const [nb, dir] of [[prev, -1], [next, 1]] as const) {
            if (!nb || cls(nb.sf) !== 2) continue;
            const k0 = dir > 0 ? last : r.a, k1 = span(k0, dir, dir > 0 ? Math.min(K - 1, nb.b) : nb.a, 26); if (k1 === k0) continue;
            const ap: number[] = [], au: number[] = [], af: number[] = [], lo = Math.min(k0, k1), hi = Math.max(k0, k1), len = Math.max(1, Math.abs(dAcc[k1] - dAcc[k0]));
            for (let k = lo; k <= hi; k++) { row(k, 0.05, 0, ap, au); const f = 1 - Math.abs(dAcc[k] - dAcc[k0]) / len; for (let a = 0; a <= across; a++) af.push(f); }
            emit(lo, hi, ap, au, roadFadeMat(), af, GROUND_ORDER.OVER);
          }
          return;
        }
        // natural ground: fades in over the end of the previous passage and – above built decks and basins – out over the start of the next
        // plan step 2C: one ground becomes the next over 40 … 120 m, every place in its own length, but never over more than half a passage
        const zone = (k: number, room: number) => Math.min(Math.max(26, room * 0.5), 40 + 80 * wander(S[idxs[k]].s * 0.137 + 0.5, 211)), roomIn = prev ? dAcc[r.a] - dAcc[prev.a] : 0, roomOut = next ? dAcc[Math.min(K - 1, next.b)] - dAcc[last] : 0;
        const kA = prev ? span(r.a, -1, prev.a, zone(r.a, roomIn)) : r.a, kB = next && cls(next.sf) !== 1 ? span(last, 1, Math.min(K - 1, next.b), zone(last, roomOut)) : last;
        // The new ground does not come as a front: it lies in islands first, then the old one shows through in islands (`f` 0 … 1 along the zone).
        const isle = (x: number, z: number, f: number) => { if (f <= 0 || f >= 1) return f; const at = 0.12 + 0.76 * sstep(0.26, 0.62, fbm(x / 21 + 3.3, z / 21 - 7.1, 4)); return Math.min(1, Math.max(0, sstep(at - 0.24, at + 0.24, f), (f - 0.9) * 10)) * Math.min(1, f * 9); };
        const tile = SURFACES[r.sf].tex!.tile, lift0 = 0.05 + roadDispOff, pos: number[] = [], uv: number[] = [], fade: number[] = [];
        const lenIn = Math.max(1, dAcc[r.a] - dAcc[kA]), lenOut = Math.max(1, dAcc[kB] - dAcc[last]);
        // 2026-11-23: ONE grid per passage – left shoulder · road · right shoulder – so the normals run smoothly over the road edge;
        // it is then cut into the solid road (opaque), the stretches that fade in / out along the track and the shoulders (blended).
        const NA = geoQ >= 2 ? 4 : 3, SU = NA === 4 ? [0.14, 0.38, 0.68, 1] : [0.2, 0.6, 1], SF = NA === 4 ? [1, 0.8, 0.38, 0] : [1, 0.5, 0];
        const cols = across + 1 + 2 * NA, kinds: number[] = []; // (kinds: per row the kind of the left and of the right edge strip)
        const shoulder = (q: Sample, sd: number, w: number, kind: number, j: number, f: number, lift: number) => {
          const d = w * SU[j], lat = sd * (q.hw + d), x = q.x + q.rx * lat, z = q.z + q.rz * lat;
          pos.push(x, edgeY(q, sd, d) + lift - (sink ? sink[S.indexOf(q)] : 0), z); uv.push(x / tile, z / tile); fade.push(w > 0 ? isle(x, z, f) * (kind === 2 ? 1 : j && j < NA - 1 ? Math.min(1, Math.max(0, SF[j] + 0.95 * (wander(q.s / 5.7 + j * 4.1, sd * 7 + 60) - 0.5) + 0.7 * (wander(q.s / 2.3 + j * 9.7, sd * 7 + 75) - 0.5))) : SF[j]) : 0); // (2C: thins out here sooner, there later)
        };
        for (let k = kA; k <= kB; k++) {
          const f = Math.min(k < r.a ? (dAcc[k] - dAcc[kA]) / lenIn : 1, k > last ? 1 - (dAcc[k] - dAcc[last]) / lenOut : 1);
          const lift = f < 1 || k === r.a || k === last ? lift0 + 0.05 : lift0, q = S[idxs[k]], es = edgeStrips.get(q);
          const wL = es ? es.w[0] : 0, wR = es ? es.w[1] : 0;
          kinds.push(wL > 0 ? es!.k[0] : 0, wR > 0 ? es!.k[1] : 0);
          for (let j = NA - 1; j >= 0; j--) shoulder(q, -1, wL, es ? es.k[0] : 0, j, f, lift);
          row(k, lift, tile, pos, uv);
          if (k > r.a+1 && k < r.b && (path.id === 0 || (idxs[k] > 70 && idxs[k] < n-70))) {
            chips.scatter(S[idxs[k-1]], q, pos, (k-kA-1)*cols+NA, cols, across);
          }
          for (let a = 0, v = pos.length - (across + 1) * 3; a <= across; a++, v += 3) fade.push(isle(pos[v], pos[v + 2], f));
          for (let j = 0; j < NA; j++) shoulder(q, 1, wR, es ? es.k[1] : 0, j, f, lift);
        }
        const nrm = (() => { // smooth normals of the whole grid
          const ind: number[] = [];
          for (let k = kA + 1; k <= kB; k++) {
            if (S[idxs[k]].gap || S[idxs[k - 1]].gap) continue;
            const r0 = (k - 1 - kA) * cols, r1 = r0 + cols;
            for (let c = 0; c < cols - 1; c++) ind.push(r0 + c, r0 + c + 1, r1 + c, r0 + c + 1, r1 + c + 1, r1 + c);
          }
          const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ind); g.computeVertexNormals();
          const a = (g.attributes.normal as THREE.BufferAttribute).array as Float32Array; g.dispose(); return a;
        })();
        /** rows k0 … k1, columns c0 … c1 of the grid as a mesh. `sd` ≠ 0: an edge strip – only the cells of kind `want` (1 = shoulder:
         *  one of its two rows is a shoulder · 2 = apron: no shoulder, one row is an apron · 0 = both kinds) */
        const cut = (k0: number, k1: number, c0: number, c1: number, mat: THREE.Material, order: number | undefined, sd: number, want = 0) => {
          const nc = c1 - c0 + 1, P: number[] = [], U: number[] = [], Nn: number[] = [], F: number[] = [], ind: number[] = [];
          for (let k = k0; k <= k1; k++) for (let c = c0; c <= c1; c++) {
            const v = (k - kA) * cols + c;
            P.push(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]); U.push(uv[v * 2], uv[v * 2 + 1]); Nn.push(nrm[v * 3], nrm[v * 3 + 1], nrm[v * 3 + 2]); F.push(fade[v]);
          }
          for (let k = k0 + 1; k <= k1; k++) {
            if (S[idxs[k]].gap || S[idxs[k - 1]].gap) continue;
            if (sd) { const ka = kinds[(k - kA) * 2 + (sd > 0 ? 1 : 0)], kb = kinds[(k - 1 - kA) * 2 + (sd > 0 ? 1 : 0)], kind = ka === 1 || kb === 1 ? 1 : ka === 2 || kb === 2 ? 2 : 0; if (!kind || (want && kind !== want)) continue; }
            const r0 = (k - 1 - k0) * nc, r1 = r0 + nc;
            for (let c = 0; c < nc - 1; c++) ind.push(r0 + c, r0 + c + 1, r1 + c, r0 + c + 1, r1 + c + 1, r1 + c);
          }
          if (!ind.length) return;
          const g = new THREE.BufferGeometry();
          g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
          g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); g.setAttribute('aFade', new THREE.Float32BufferAttribute(F, 1));
          g.setIndex(ind);
          batcher.addStrip(g, mat, 5400, false, order);
        };
        const solid = surfMat.get(r.sf) ?? roadMat, blend = surfBlend.get(r.sf) ?? roadFadeMat(), cL = NA, cR = NA + across;
        cut(r.a, last, cL, cR, solid, undefined, 0);
        for (const [k0, k1] of [[kA, r.a], [last, kB]]) if (k1 > k0) { cut(k0, k1, cL, cR, blend, GROUND_ORDER.OVER, 0); cut(k0, k1, 0, cL, blend, GROUND_ORDER.OVER, -1); cut(k0, k1, cR, cols - 1, blend, GROUND_ORDER.OVER, 1); }
        cut(r.a, last, 0, cL, blend, GROUND_ORDER.BODY, -1, 1); cut(r.a, last, cR, cols - 1, blend, GROUND_ORDER.BODY, 1, 1);
        cut(r.a, last, 0, cL, solid, undefined, -1, 2); cut(r.a, last, cR, cols - 1, solid, undefined, 1, 2);
      });

      // A sprint through the desert begins and ends in the open land: its deck lay on the ground there with a ruled edge. Sand blew over both ends.
      if (dry0 && !path.closed && path.id === 0) for (const start of [true, false]) {
        const sf = [SURF.sand, SURF.dunes, SURF.plateau].find(i => surfBlend.has(i)), mat = sf === undefined ? undefined : surfBlend.get(sf); if (sf === undefined || !mat) continue;
        const end = start ? 0 : K - 1, lo = start ? 0 : span(end, -1, 0, 34), hi = start ? span(0, 1, K - 1, 34) : end, pos: number[] = [], uv: number[] = [], fade: number[] = [];
        for (let k = lo; k <= hi; k++) {
          row(k, 0.05 + roadDispOff, SURFACES[sf].tex!.tile, pos, uv); const d = Math.abs(dAcc[k] - dAcc[end]);
          for (let a = 0; a <= across; a++) { const w = 0.5 + 0.5 * Math.sin(a * 0.83 + (start ? 2 : 5)) * Math.cos(a * 0.37 + d * 0.21 + 1); fade.push(Math.max(0, Math.min(1, 1.3 - d / (9 + 17 * w)))); }
        }
        emit(lo, hi, pos, uv, mat, fade, GROUND_ORDER.FORK);
      }

      // Continue the parent's world-space deposit across the inside of a fork.
      // Keep a solid layer underneath; transparent holes must never expose terrain.
      if ((path.alt === 'mine' || path.alt === 'gorge') && runs.length > 1) {
        for (const start of [true, false]) {
          const mouth = start ? runs[0] : runs[runs.length - 1];
          const blend = surfBlend.get(mouth.sf);
          if (!blend || cls(mouth.sf) !== 1) continue;
          const lo = start ? 0 : span(K - 1, -1, 0, 144);
          const hi = start ? span(0, 1, K - 1, 144) : K - 1;
          const pos: number[] = [], uv: number[] = [], fade: number[] = [];
          for (let k = lo; k <= hi; k++) {
            row(k, 0.12 + roadDispOff, SURFACES[mouth.sf].tex!.tile, pos, uv, fade);
          }
          if (fade.some(f => f > 0)) emit(lo, hi, pos, uv, blend, fade, GROUND_ORDER.FORK);
        }
      }
    }

    const onDeck = decksOf(td);
    // ---- sculpted 3-tier road embankment skirts & stratified canyon walls ----
    for (const side of [-1, 1]) {
      const sp: number[] = [], su: number[] = [], si: number[] = [];
      const wp: number[] = [], wu: number[] = [], wi: number[] = [];
      const cp: number[] = [], cu: number[] = [], cf: number[] = [], ci: number[] = []; let cv = 0, prevFlat = false; // (the blended outer half of the wall caps)
      const K = dry ? (geoQ >= 3 ? 49 : geoQ === 2 ? 33 : 17) : geoQ >= 3 ? 23 : geoQ === 2 ? 16 : 8, KK = K + 2, capW = terrainCell(geoQ) * 1.5 + 3; // (KK: wall profile + the two points of its cap)
      const SK = 3; // curb fascia -> upper talus shelf -> deep battered embankment slope
      let sv = 0, wv = 0; let prevS = false, prevW = false; let sAcc = 0;
      for (let k = 0; k < idxs.length; k++) {
        const s = S[idxs[k]]; if (k > 0) { const pr = S[idxs[k - 1]]; sAcc += Math.hypot(s.x - pr.x, s.z - pr.z); }
        const open = side > 0 ? s.openR : s.openL;
        const ex = s.x + s.rx * side * s.hw, ez = s.z + s.rz * side * s.hw, ey = s.y + s.ramp - side * s.hw * s.bank + 0.16;
        // 3-point sculpted embankment skirt (omitted on open shortcut/cave forks so zero skirt slices across a merge, and on bridges which carry a box girder)
        // (nor where its foot would stand in another road or on the deck of one: it hung into the Erzgang and lay across the Tankweg)
        const bx = ex + s.rx * side * 3.8, bz = ez + s.rz * side * 3.8;
        const okS = !s.gap && !open && !s.bridge && !s.lake && field.edgeDist(bx, bz) > 0.2 && !onDeck(bx, bz, ey - 7, ey + 1, 0, 0.4); // (basins: the sheet reaches beyond the road edge)
        const depth = okS ? Math.max(6.2, ey - heightAt(bx, bz) + 4.2) : 16;
        const mx = ex + s.rx * side * 0.75, mz = ez + s.rz * side * 0.75;
        sp.push(ex, s.surf > 0 && !s.lake ? ey - 0.16 : ey, ez, mx, ey - 0.85, mz, bx, ey - depth, bz); // (natural ground: the fascia starts below the road surface – its top used to show as a line of rock along the sand)
        su.push(sAcc / 18, 0, sAcc / 18, 0.06, sAcc / 18, depth / 18);
        if (okS && prevS) {
          for (let q = 0; q < SK - 1; q++) {
            const a = sv - SK + q, b = sv + q;
            if (side < 0) si.push(a, b, a + 1, a + 1, b, b + 1); else si.push(a, a + 1, b, a + 1, b + 1, b);
          }
        }
        sv += SK; prevS = okS;

        // Multi-ledge canyon cliff with vertical rock-buttress ribs & fracture fissures
        const H = side > 0 ? s.hR : s.hL;
        // caves: the cave shell is the wall (hL/hR only flag the rock barrier). A rock border (2026-11-23) is a row of single rocks
        // (`borderRocks`, placed with the landscape) – no sheet.
        // (2026-12-27: inside a built tunnel that runs through a canyon the cliff stood between the road and the tunnel's own wall. On Ando
        //  Prime those tunnels are galleries with openings, there it ends a few metres inside the mouth.)
        // (the same on Malastare since 2026-12-27: the collector has its pipes there)
        const roofed = (theme.id === 'ice' || theme.id === 'malastare') && s.roof > 0 && s.tun === 1 && (S[idxs[k] - 5]?.roof ?? 0) > 0 && (S[idxs[k] + 5]?.roof ?? 0) > 0;
        const okW = H > 0 && !open && !s.gap && s.tun !== 3 && !roofed && !field.canyon && !(side > 0 ? s.rockR : s.rockL); // (the canyons of the desert have faces of their own, `canyonWalls`)
        const buttress = Math.pow(ridged(sAcc * 0.022 + side * 3.7, 1.3, 3), 2.0) * 2.2, lowK = Math.min(1, H / 12);
        // 2026-11-23: v of the wall texture runs with the LENGTH of the profile, not with its height. The upper benches of the profile lean
        // back up to 4.6 m per 2 m of height (and the cap runs level): measured by height the picture was stretched up to 2.5 times
        // there – the smeared band along every rim. The length is taken on the profile without its crags and ribs (they change from
        // one cross-section to the next: the bedding of the picture would wobble along the wall).
        // plan step 2C: niches along the foot. The wall only ever steps BACK from the road, so it never stands closer than its collision shape.
        // (what is built stands in folded panels of 5 m instead)
        const niche = (hasBuiltWall(theme) ? 0.95 * Math.abs(((sAcc / 9.6 + side * 0.2) % 1 + 1) % 1 * 2 - 1) : 2.9 * wander(sAcc / 2.6, side * 5 + 130)) * lowK;
        let latTop = 0.6, vLen = 0, pOff = 0, pHh = 0, most = Infinity; const lid = okW && H > 8 ? lids(td.paths.indexOf(path), idxs[k], s) : null; // (`most`: rock keeps below a road that runs over it)
        const face = okW && (path.id === 0 || path.alt === 'gorge') && H > 14 ? new Float32Array(K * 2) : null; if (face) { const both = wallFaces.get(s) ?? [undefined, undefined]; both[side > 0 ? 1 : 0] = face; wallFaces.set(s, both); }
        for (let j = 0; j < K; j++) {
          const f = j / (K - 1); const pf = f * (cliffProf.length - 1);
          const pi = Math.min(cliffProf.length - 2, Math.floor(pf)); const pt = pf - pi;
          const off = cliffProf[pi][0] + (cliffProf[pi + 1][0] - cliffProf[pi][0]) * pt;
          const hh = cliffProf[pi][1] + (cliffProf[pi + 1][1] - cliffProf[pi][1]) * pt;
          // (a low wall – the kerb beside a fork mouth, a tapering end – keeps its crags and ribs in proportion: at full size they made
          //  a 3 m wall a row of teeth)
          const crag = (fbm(sAcc * 0.052, f * 4.5 + side * 7, 4) - 0.5) * 5.2 * Math.min(1, f * 3.2) * lowK + (dry ? butte(sAcc, ey + hh * H, f, side, H) : 0);
          const ribPush = dry ? 0 : -buttress * Math.sin(f * Math.PI) * Math.min(1, f * 4) * lowK; // protrudes slightly above driver height (keeps wall collision intact!)
          const fault = hasBuiltWall(theme) ? 0 : (fbm(sAcc * 0.17 + 26, hh * 13.4 - side * 2.3, 3) - 0.42) * 1.46 * Math.sin(f * Math.PI) * lowK;
          const lat = Math.max(0.55, 0.6 + off * (H / 25) + crag + ribPush + fault) + niche * Math.max(0, 1 - Math.max(0, hh * H - 1.15) / 2.3); // (gone at the height a pod flies at)
          if (lid) most = Math.min(most, lid(ex + s.rx * side * lat, ez + s.rz * side * lat));
          const wy = Math.min(ey - 1.15 + hh * H, most); wp.push(ex + s.rx * side * lat, wy, ez + s.rz * side * lat); if (face) { face[j * 2] = lat; face[j * 2 + 1] = wy; }
          vLen += Math.hypot((off - pOff) * (H / 25), (hh - pHh) * H); pOff = off; pHh = hh;
          wu.push(sAcc / 18, vLen / 18);
          latTop = lat;
        }
        // 2026-11-22 – back of the wall: the terrain's massif starts 1.5 mesh cells behind the sheet (terrain.ts), so the sheet gets a
        // cap from its rim back to the ground behind it (two more points). Without it a wall seen from the side or from the other road of
        // a fork is a paper-thin sail. The cap is shortened where it would reach over another road.
        // 2026-11-23 – where the land behind the wall is about as high as its rim (within 3.5 m), the cap does not dive into the ground
        // any more (a straight seam between the picture of the wall and the picture of the terrain): its outer half lies ON the drawn
        // terrain and thins out into it (`wallBlend`, alpha 1 → 0). A wall that stands free keeps its solid back.
        {
          let back = 0, yB = Math.min(ey - 1.15 + H, most), flat = false; const yTop = yB;
          if (okW) {
            for (const c of [capW, capW * 0.6, capW * 0.3, 2.5]) if (field.edgeDist(ex + s.rx * side * (latTop + c), ez + s.rz * side * (latTop + c)) > 1.2) { back = c; break; }
            if (back > 0) {
              const g = baseY(ex + s.rx * side * (latTop + back), ez + s.rz * side * (latTop + back));
              flat = Math.abs(g - yTop) <= 3.5;
              yB = flat ? g + 0.25 : Math.min(yTop - 0.3, g - 1.2);
            }
          }
          const mx = ex + s.rx * side * (latTop + back * 0.45), my = yTop + (yB - yTop) * 0.22, mz = ez + s.rz * side * (latTop + back * 0.45);
          const fx = ex + s.rx * side * (latTop + back), fz = ez + s.rz * side * (latTop + back);
          const v1 = vLen + Math.hypot(back * 0.45, (yB - yTop) * 0.22), v2 = v1 + Math.hypot(back * 0.55, (yB - yTop) * 0.78);
          // solid sheet: rim → middle of the cap → its far end (a blended cap ends in the middle: the last cell is empty)
          wp.push(mx, my, mz); wu.push(sAcc / 18, v1 / 18);
          if (flat) { wp.push(mx, my, mz); wu.push(sAcc / 18, v1 / 18); } else { wp.push(fx, yB, fz); wu.push(sAcc / 18, v2 / 18); }
          // blended outer half
          cp.push(mx, my, mz); cu.push(sAcc / 18, v1 / 18); cf.push(1);
          if (flat) { cp.push(fx, yB, fz); cu.push(sAcc / 18, v2 / 18); cf.push(0); } else { cp.push(mx, my, mz); cu.push(sAcc / 18, v1 / 18); cf.push(1); }
          if (okW && prevW && (flat || prevFlat)) { const a = cv - 2, b = cv; if (side > 0) ci.push(a, a + 1, b, b, a + 1, b + 1); else ci.push(a, b, a + 1, a + 1, b, b + 1); }
          cv += 2; prevFlat = flat;
        }
        if (okW && prevW) for (let j = 0; j < KK - 1; j++) {
          const a = wv - KK + j, b = wv + j;
          if (side > 0) wi.push(a, a + 1, b, b, a + 1, b + 1); else wi.push(a, b, a + 1, a + 1, b, b + 1);
        }
        wv += KK; prevW = okW;
      }
      if (ci.length) {
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(cp, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(cu, 2));
        g.setAttribute('aFade', new THREE.Float32BufferAttribute(cf, 1)); g.setIndex(ci); g.computeVertexNormals();
        batcher.addStrip(g, wallBlendMat(), 5400, false, GROUND_ORDER.BODY);
      }
      const mk = (p: number[], u: number[], i: number[], mat: THREE.Material, shadow: boolean) => {
        if (!i.length) return;
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
        g.setIndex(i); g.computeVertexNormals();
        batcher.addStrip(g, mat, 5400, shadow);
      };
      mk(sp, su, si, wallMat, false);
      mk(wp, wu, wi, dry ? stoneMat : wallMat, true); // (laid on in metres: on a wall of ledges the picture of the wall was drawn out into slanting stripes)
    }

    // ---- sculpted chasm cliff faces + structural steel deck abutments at every jump gap ----
    for (let i = 0; i < n - 1; i++) {
      const a = S[i], b = S[i + 1];
      if (a.gap === b.gap) continue;
      const s = a.gap ? b : a; const depth = 44; const yaw = Math.atan2(s.tx, s.tz) + (a.gap ? Math.PI : 0);
      const g = new THREE.PlaneGeometry(s.hw * 2 + 8, depth + s.ramp, 12, 12);
      const posA = g.attributes.position as THREE.BufferAttribute;
      for (let v = 0; v < posA.count; v++) {
        const px = posA.getX(v), py = posA.getY(v);
        posA.setZ(v, (fbm(px * 0.16, py * 0.16, 3) - 0.5) * 3.4 + Math.sin(py * 0.45) * 0.5);
      }
      g.computeVertexNormals();
      const uvA = g.attributes.uv as THREE.BufferAttribute; for (let v = 0; v < uvA.count; v++) uvA.setXY(v, uvA.getX(v) * 2.5, uvA.getY(v) * 2.5);
      const built = bridgeKit(td.def.id), m = new THREE.Mesh(g, built ? stoneMat : wallMat); // (the lips of the desert are built like its bridges, see `buildBridges`)
      m.position.set(s.x, s.y + s.ramp - (depth + s.ramp) / 2 - (built ? 1.6 : 0), s.z);
      m.rotation.y = yaw; m.receiveShadow = true; group.add(m); disposables.push(g);
      if (built) continue;
      // Heavy cantilevered steel bridge abutment fascia right under launch/landing lip
      const abParts: THREE.BufferGeometry[] = [
        new THREE.BoxGeometry(s.hw * 2 + 1.2, 1.35, 2.2).translate(0, -0.65, 0.4),
        ...[-0.85, -0.42, 0, 0.42, 0.85].map(f => new THREE.BoxGeometry(0.9, 3.2, 1.6).rotateX(-0.35).translate(f * s.hw, -2.0, 0.2)),
      ];
      const abG = mergeGeometries(abParts.map(x => x.toNonIndexed()))!; abParts.forEach(x => x.dispose());
      const abM = new THREE.Mesh(abG, abutmentMetal); abM.position.set(s.x, s.y + s.ramp, s.z); abM.rotation.y = yaw; abM.castShadow = true; group.add(abM); disposables.push(abG);
    }

    // ---- high-clearance tunnels, underwater tubes, underpasses & widened/branching caverns ----
    buildTunnel(td, path, group, wallMat, caveRock, roadMat, abutmentMetal, disposables, theme, waterY, heightAt, builds, geoQ, core);
    if (td.def.theme === 'oovo') buildZeroGTubes(path, group, wallMat, builds.solid, disposables, geoQ);
  }
  // ---- sculpted rock bifurcation wedges with glowing direction chevrons at every branching cave split & reunion ----
  buildCaveForkPylons(td, group, rockMat, abutmentMetal, theme, disposables); // (the world's rock: on Oovo IV the wall is built panels)
  // ---- elevated overpass viaduct bridges where the track crosses over itself ----
  const piers: DecorCell[] = buildBridges(td, group, abutmentMetal, wallMat, theme, disposables, heightAt, waterY, builds, geoQ); // (shown course by course near the eye, see `pierCells`)
  // ---- Session 20: lakes, frozen lakes and plateaus of the open passages ----
  buildBasins(td, group, theme, surfMat, wallMat, abutmentMetal, disposables, glossy, lavaSet, sim > 0 ? { level: sim, look: waterDeck?.look ?? null, seaY: T === 'ocean' ? waterY : undefined, lava: lavaDeck?.look } : undefined, core);

  // ---- flush ramp-conforming warning chevrons (sit directly on curved ramp slope + bank, never float!) ----
  {
    const chevMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(theme.barrierColor).multiplyScalar(1.25), side: THREE.DoubleSide });
    const S = td.main.samples; const pos: number[] = [], ind: number[] = [];
    const rSurf = (q: Sample, l: number) => { const e = Math.min(1, Math.abs(l) / q.hw); return q.y + q.ramp - l * q.bank + (1 - e * e) * 0.2 + 0.055 + roadDispOff; };
    for (let i = 1; i < S.length; i++) {
      if (!(S[i].ramp > 0 && S[i - 1].ramp === 0)) continue;
      for (let c = 0; c < 4; c++) {
        const idx0 = (i + c * 4) % S.length, s0 = S[idx0], s1 = S[(idx0 + 1) % S.length], s2 = S[(idx0 + 2) % S.length];
        for (const side of [-1, 1]) {
          // Pointed V-chevron arm conforming vertex-by-vertex to the rising ramp deck
          const lIn = side * s0.hw * 0.14, lOut = side * s0.hw * 0.56;
          // (single lamps let into the ramp, 2C: no painted bars on any road any more, but a jump still has to be seen at full speed)
          const at = (q: Sample, l: number) => [q.x + q.rx * l, rSurf(q, l) + 0.02, q.z + q.rz * l], A = [at(s0, lOut), at(s1, lOut)], B = [at(s1, lIn), at(s2, lIn)], cells = Math.max(3, Math.round(Math.abs(lOut - lIn) / 2.1));
          const spot = (t: number, u: number) => [0, 1, 2].map(k => (A[0][k] + (A[1][k] - A[0][k]) * u) * (1 - t) + (B[0][k] + (B[1][k] - B[0][k]) * u) * t);
          for (let m = 0; m < cells; m++) {
            const v = pos.length / 3, t0 = (m + 0.36) / cells, t1 = (m + 0.64) / cells;
            pos.push(...spot(t0, 0.4), ...spot(t0, 0.6), ...spot(t1, 0.4), ...spot(t1, 0.6)); ind.push(v, v + 1, v + 2, v + 1, v + 3, v + 2);
          }
        }
      }
    }
    if (ind.length) {
      const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); cg.setIndex(ind);
      const cm = new THREE.Mesh(cg, chevMat); group.add(cm); disposables.push(cg, chevMat);
    } else disposables.push(chevMat);
  }

  // ---- upgraded start / finish arena (grounded foundations + road-conforming finish line) ----
  const starts = addStartArea(td, group, theme, gfx, builds, disposables, rng, roadDispOff, heightAt);
  if (onMoon(td)) { const clear = field.roadClear, hall = hallDist(td); field.roadClear = (x, z, r, margin) => clear(x, z, r, margin) && hall(x, z) > r + 2.5; } // (nothing of the open moon stands in the halls of the station)
  { const clear = field.roadClear, own = coursePlaces(td); field.roadClear = (x, z, r, margin) => clear(x, z, r, margin) && !starts.some(a => a.covers(x, z, r)) && !own.some(p => (p.x - x) ** 2 + (p.z - z) ** 2 < (p.r + r) ** 2); } // (nothing else is built between pits and stands)
  const trackMs = Math.round(performance.now() - tTrack0);

  progress(0.55, 'Generiere Terrain (LOD) …'); await yield_();
  const tTer0 = performance.now();
  const { cx: cxm, cz: czm, W, D } = terrExt; // (the same extent `groundY` was built for)
  await buildTerrain(field, theme, gfx, groundMat, batcher, { cx: cxm, cz: czm, W, D }, (p, m) => progress(0.55 + 0.25 * p, m));
  const farExt = { cx: cxm, cz: czm, W, D }, sea = T === 'ocean' || T === 'jungle' || theme.id === 'ice';
  if (gfx.engine !== 'next' || !addFarLand(theme, group, disposables, sea ? waterY - 3 : avgY - 14, farExt)) addSkyline(theme, group, disposables, avgY, farExt);
  const terrainMs = Math.round(performance.now() - tTer0); let seaMs = 0;

  // ---- TSL animated water / molten lava planes + architectural viaduct piers ----
  if (T === 'lava') {
    const lm = lavaSeaMaterial(lavaSet!, undefined, core);
    const lp = liquidPlane(W, D, lm); lp.position.set(cxm, waterY, czm); group.add(lp);
    disposables.push(lm, lp.geometry);
  } else if (T === 'jungle' || theme.id === 'ice' || T === 'ocean') {
    // (fluid water: the swell everywhere; the wakes of the pods only where the track comes down to the water – the ocean world)
    // plan step 2E: the open sea of the next chain, waves from their spectrum on a sheet of its own (ocean.ts)
    let sea2: { ocean: OceanLook; depth: SeaDepth; sheet: true } | undefined;
    if (openSea) { const loop = await openSea, tex = oceanTexture(loop), tDepth = performance.now(), ero = field.erosion, depth = seaDepth(heightAt, waterY, { cx: cxm, cz: czm, W, D }, ero ? (x, z) => ero.high(x, z) : heightAt); seaMs = Math.round(performance.now() - tDepth); disposables.push(tex, depth.tex); sea2 = { ocean: oceanLook(loop, tex, seaMotion()), depth, sheet: true }; }
    const wm = waterMaterial(theme.id, waterDetailTexture(), theme.clouds * 0.35, T === 'ocean' ? tunnelWaterMask(td, waterY, disposables) : undefined, undefined, sim > 0 || sea2 ? { swell: 1, sim: T === 'ocean' ? waterDeck?.look : undefined, ...sea2 } : undefined, core);
    wm.userData.lake = T === 'ocean';
    const wp = sea2 ? oceanMesh(wm, waterY) : liquidPlane(W, D, wm); if (!sea2) wp.position.set(cxm, waterY, czm); wp.receiveShadow = true; group.add(wp); glossy.push(wp);
    disposables.push(wm, wp.geometry);
    if (T === 'ocean') piers.push(...addViaductPiers(td, group, abutmentMetal, disposables, 44, s => s.bridge || s.tun === 2 ? null : ({ bot: waterY - 8, top: s.y - 1.2, w: s.hw * 1.65, r: 1.9 }), builds, theme, geoQ));
  } else if (T === 'prison') {
    addAsteroidBelt(td, group, stoneMat, disposables, rng);
    // Session 20: the decks of the prison station stand on piers on the moon surface (no more stilts into the void)
    piers.push(...addViaductPiers(td, group, abutmentMetal, disposables, 56, s => s.zeroG || s.bridge || s.surf > 0 ? null : ({ bot: heightAt(s.x, s.z) - 3, top: s.y - 1.5, w: s.hw * 1.7, r: 2.5 }), builds, theme, geoQ));
  }

  progress(0.82, 'Platziere Landschaftsdetails …'); await yield_();
  const distToTrack = (x: number, z: number) => nearest(x, z);
  const tall: TallSpot[] = [...campus];
  const detention = addDetention(td,campus,group,disposables);
  const tRock0 = performance.now(); await rockJob; const rockWait = Math.round(performance.now() - tRock0);
  const kit: RockKit = { theme: theme.id, seams: [], quality: geoQ, variety: new Variety(ROCK_VARIANTS), ground: baseY /* (a rock stands on the lie of the land, its foot is deeper in it than the relief is high) */, spots: { stone: [], tower: [], table: [], shelf: [] } };
  // (what grows: flora/. The trees keep the places the old ones had, everything else is scattered there)
  const plants = hasPlants(theme.id) ? new Plants({ theme: theme.id, td, gfx, field, waterY, group, disposables }) : null; if (plants) disposables.push(plants);
  const decorCells = scatterDecor(theme, group, td, heightAt, distToTrack, gfx, disposables, rng, rockTex, roadClear, waterY, tall, kit, growClear, plants);
  decorCells.push(...piers);
  decorCells.push(...shoulderScree(edgeStrips, edgeY, field.edgeDist, stoneMat, group, gfx, disposables));
  decorCells.push(...chips.build(group, disposables));
  if (!field.canyon?.alps) addArches(td, group, kitMat, disposables, rng, roadClear, heightAt, waterY, T === 'prison', kit); // (no round arches in the high mountains)
  addObstacles(td, group, stoneMat, disposables, core && theme.id === 'lava' ? () => caveRock.flat() : undefined);
  const breakage = new Breakage(td, theme, rockTex, geoQ); group.add(breakage.group); disposables.push(breakage); // (plan step 2H: what breaks when a pod goes through it)
  // (the desert, and since 2026-12-29 the mountains of Ando Prime: rock of its own at the road, `canyon.ts`)
  let ready: Walls | null = null; const cutLand = dry || !!field.canyon, landSkin = cutLand ? terrainMaterial({ ...groundLook, shell: true }) : undefined;
  // (the walls of a canyon have been building in workers since the race was chosen, see wallCrew.ts)
  const crew = field.canyon ? startWalls({ track: td.def.id, geometry: gfx.geometry, detail: gfx.detail, reach: gfx.drawDistance, cache: textureCacheEnabled() }) : null;
  if (crew) { const tick = setInterval(() => progress(0.8 + 0.08 * crew.progress, 'Baue Felswände …'), 200); await crew.walls(td, wallFaces).then(w => { ready = w; }).finally(() => { clearInterval(tick); endWalls(); }); }
  // plan step 2OA: the river beside the road, and the stones it has left lying (river.ts)
  const river = field.canyon?.river; if (river) {
    const g = riverGeometry(river, geoQ), m = riverMaterial(waterDeck?.look ?? null), water = new THREE.Mesh(g, m); water.name = 'Fluss'; water.receiveShadow = true; group.add(water); glossy.push(water); disposables.push(g, m);
    (ready as Walls | null)?.stones.push(...river.stones(heightAt, Math.min(1, gfx.detail)));
  }
  const perches = cutLand ? addLandRim(td, gfx, field, kit, landSkin!, group, disposables, wallFaces, ready) : addBorderRocks(td, gfx, field.edgeDist, kit);
  // plan step 2D: scree at the foot of the slopes (litter.ts), stones of the same kit
  const litterGround = { land: baseY /* (for the search only, some hundred thousand questions; what is laid down asks `groundY`) */, clear: (x: number, z: number, r: number, m?: number) => field.roadClear(x, z, r, m), sea: waterY }, litterSeed = 9241 + td.N;
  {
    const random = mulberry32(litterSeed + 5), q = new THREE.Quaternion(), p = new THREE.Vector3(), sc = new THREE.Vector3();
    for (const l of litterSpots(td, litterGround, litterSeed, [], gfx.detail, taken, ['slope'])) { const v = kit.variety.pick(l.x, l.z, random), head = (v.look & 1) === 1, r = l.size; kit.spots.stone.push({ form: v.look >> 1, size: r, seat: seatOn(kit, l.x, l.z, Math.max(1, r), 0.2 + r * 0.2), matrix: new THREE.Matrix4().compose(p.set(l.x, groundY(l.x, l.z) + (head ? 0.2 : -0.06) * r, l.z), standing(q, v.yaw, head, (random() - 0.5) * 0.6, (random() - 0.5) * 0.6), sc.set(r, r * (0.7 + random() * 0.45), r)) }); }
  }
  // 2026-12-29 (issue #33): on a slope the valley side of a rock hung in the air. It grows down now until its whole foot is buried, a place where
  // the land breaks away stays empty, and the houses look for level ground before anything asks where they are (anchor.ts).
  // (34,000 stones asked for the exact height under up to 196 points each, 31 s of loading. Under a stone of less than four metres the land is as good as
  //  even: five exact questions say how far it may lie below the mesh, and the mesh answers for the rest. Never higher than the land at those five.)
  const deepest = (x: number, z: number) => Math.min(heightAt(x, z), baseY(x, z));
  const closeBy = (s: RockSpot) => { const e = s.matrix.elements, q = s.size * 0.75; let d = 0; for (const [u, v] of [[0, 0], [q, q], [q, -q], [-q, q], [-q, -q]]) d = Math.max(d, baseY(e[12] + u, e[14] + v) - heightAt(e[12] + u, e[14] + v)); return (x: number, z: number) => baseY(x, z) - d; };
  const rooted = (forms: RockForm[], spots: RockSpot[], most: number) => spots.flatMap(s => { const m = root(s.matrix, forms[s.form].levels[0], s.size < 4 ? closeBy(s) : deepest, 0.6 + s.size * 0.03, most); return m ? [m === s.matrix ? s : { ...s, matrix: m }] : []; });
  if (dry || field.canyon?.alps) settleLand(td, (x, z) => heightAt(x, z), field.edgeDist);
  if (dry) { for (const [f, most] of [['tower', 1.6], ['table', 2.6], ['shelf', 1.9], ['stone', 1.35]] as const) if (kit.spots[f].length) kit.spots[f] = rooted(rockForms(theme.id, f, geoQ), kit.spots[f], most); }
  const rockFields = (Object.keys(kit.spots) as Family[]).filter(f => kit.spots[f].length).map(f => {
    const field = new RockField(rockForms(theme.id, f, geoQ), kit.spots[f], kitMat, group, { name: f === 'stone' ? 'stones' : f === 'tower' ? 'rockTowers' : f === 'table' ? 'tableRocks' : 'rockShelves', family: f, quality: geoQ, gone: f === 'stone' || f === 'shelf' ? 420 : undefined, view: f === 'table' ? 5200 : f === 'tower' ? 3600 : 1500 });
    disposables.push(field); return field;
  });
  if (dry) { const forms = ribForms(), spots = forms.length ? outcropSpots(td, { height: heightAt, edgeDist: field.edgeDist, busy: (x, z, r) => taken.some(t => t.r > 6 && (t.x - x) ** 2 + (t.z - z) ** 2 < (t.r + r * 0.7) ** 2) || landPlaces(td).some(t => (t.x - x) ** 2 + (t.z - z) ** 2 < (t.r + r * 0.8) ** 2) }, kit.seams) : [], deep = [...rooted(forms, spots.filter(s => !s.corner), 1.8), ...spots.filter(s => s.corner)].flatMap(s => { const m = bury(s.matrix, forms[s.form].levels[2], deepest, s.size, s.corner ? 0.72 : undefined); return m ? [m === s.matrix ? s : { ...s, matrix: m }] : []; }); if (deep.length) { const f = new RockField(forms, deep, kitMat, group, { name: 'Felsrippen', family: 'shelf', quality: geoQ, view: 2400 }); disposables.push(f); rockFields.push(f); } }
  const rocksMs = Math.round(performance.now() - tRock0) - rockWait;
  progress(0.9, 'Platziere Streckendetails …'); await yield_();
  // Session 15: objects are seated on the LOWEST ground point under their footprint (sampling only the centre left them floating on slopes)
  const groundMin = (x: number, z: number, r: number) => Math.min(heightAt(x, z), heightAt(x + r, z), heightAt(x - r, z), heightAt(x, z + r), heightAt(x, z - r));
  const props = addProps(td, theme, group, gfx, (x, z) => groundMin(x, z, 1.4), disposables, rng, roadClear, roadDispOff, builds);
  addSciFi(td, theme, group as never, disposables, (x, z) => groundMin(x, z, 1.6), roadDispOff);
  const mech = addMechProps(td, theme, group, disposables, (x, z) => groundMin(x, z, 2.8), roadClear, waterY, gfx.detail);
  const archMat = dry0 && td.setPieces.some(p => p.type === 'arch') ? surfaceMaterial(rockTex, { ...wallOpts, formation: 'rock', strata: STRATA[theme.id], metres: 5.2, micro: 0, vertexColors: true }) : undefined; if (archMat) { archMat.name = 'stone'; disposables.push(archMat); }
  const setPieces = buildSetPieces(td, theme, group, disposables, stoneMat, (x, z) => groundMin(x, z, 2.5), builds, geoQ,
    td.zgRocks.length ? { cliff: rockTex.map, regolith: groundTex.map, quality: geoQ } : undefined, archMat);
  const tubes = td.paths.map(path => ({ path, L: path.samples.filter(q => q.roof > 0 && q.tun === 3) })).filter(t => t.L.length);
  const inCave = (path: Path, x: number, y: number, z: number, m: number) => tubes.some(q => q.path !== path && insideCave(q.L, x, y, z, m));
  const course = buildCourse({ hull: wallMat, td, inCave, swell: caveSwell, arc: TUN_ARC, heightAt: (x, z) => groundMin(x, z, 1.2), edgeDist: field.edgeDist, faceOf: (s, side) => wallFaces.get(s)?.[side > 0 ? 1 : 0], skins: builds, stone: stoneMat, carved: kitMat, sand: new THREE.Color(theme.palette.ground[1]), crust: surfBlend.get(SURF.plateau), geometry: geoQ, dust: gfx.engine === 'next', floor: td.def.id === 'magma' || td.def.id === 'ashfall' ? surfSets[usedSurf.indexOf(9)]?.map : undefined }); // (plan steps 2KA to 2RB)
  if (course) { group.add(course.group); disposables.push(course); }
  // rock under ground on Tatooine: its light comes from its own lamps, baked in Blender with their shadows (rockParts.ts)
  // `gang` = broken by the pick, `klamm` = ground smooth by water: thin bands follow its shape, the picture of broken rock steps back. `zisterne` = hewn,
  // chalk ran down its walls. `salz` = the sandstone has nothing to do with it, so its colour is taken out and pale bands are laid over it.
  const CAVE_LOOK: Record<string, { lamp: string; k: number; /** factor on the roughness, below 1 it shines */ gloss?: number } & Partial<CaveOpts> & { tile: number }> = {
    gang: { lamp: '#ffca94', k: 1.35, tile: 7.2, normalScale: 1.35, detail: 0.7, macro: 0.4, strata: STRATA[theme.id] },
    klamm: { lamp: '#ffe2c2', k: 1.05, tile: 9, calm: 0.5, laminae: { size: 0.17, amount: 0.85 }, normalScale: 0.85, detail: 0.7, macro: 0.3, strata: { band: 1.9, amount: 0.62, c: [[1.2, 1.12, 1.0], [1.06, 0.93, 0.8], [0.9, 0.74, 0.62], [1.12, 1.0, 0.87]] } },
    zisterne: { lamp: '#ffdcb4', k: 1.75, tile: 6.4, calm: 0.42, laminae: { size: 0.31, amount: 0.45 }, normalScale: 1, detail: 0.8, macro: 0.34, strata: { band: 2.7, amount: 0.9, c: [[1.16, 1.38, 1.62], [1.02, 1.12, 1.22], [0.88, 0.98, 1.08], [1.1, 1.26, 1.42]] } },
    salz: { lamp: '#fff0dc', k: 0.8, tile: 8, calm: 0.7, laminae: { size: 0.22, amount: 0.6 }, normalScale: 0.8, detail: 0.7, macro: 0.24, strata: { band: 1.35, amount: 1, c: [[1.46, 2.12, 3.5], [1.4, 1.86, 2.9], [1.52, 2.24, 3.8], [1.34, 1.6, 2.2]] } },
    // the reef of a sea that is gone: pale limestone with a breath of green, nothing of the orange sandstone round it
    riff: { lamp: '#ffe6c6', k: 1.25, tile: 6.6, calm: 0.62, laminae: { size: 0.24, amount: 0.3 }, normalScale: 0.9, detail: 0.9, macro: 0.3, strata: { band: 2.1, amount: 1, c: [[1.06, 1.62, 2.3], [0.92, 1.36, 1.86], [1.16, 1.72, 2.5], [0.8, 1.2, 1.62]] } },
    // Ando Prime: the picture is dark slate there, the ice has to take its colour out · `stufen` and `klemm` are that slate, lit by fire and by lamps
    firn: { lamp: '#e6f3ff', k: 1.15, gloss: 0.42, tile: 9, calm: 0.9, laminae: { size: 0.4, amount: 0.25 }, normalScale: 0.3, detail: 0.5, macro: 0.2, strata: { band: 1.6, amount: 1, c: [[3.9, 5.0, 5.9], [3.1, 4.3, 5.3], [4.4, 5.4, 6.2], [2.5, 3.8, 5.0]] } },
    stufen: { lamp: '#dfe8f2', k: 1.5, tile: 5.2, calm: 0.35, normalScale: 0.9, detail: 0.9, macro: 0.3, strata: { band: 7, amount: 0.4, c: [[1.5, 1.42, 1.32], [1.3, 1.24, 1.18], [1.62, 1.54, 1.42], [1.2, 1.12, 1.06]] } },
    klemm: { lamp: '#fff0da', k: 1.45, tile: 6.4, normalScale: 1.25, detail: 0.9, macro: 0.4, strata: { band: 3.1, amount: 0.8, c: [[1.4, 1.42, 1.48], [1.05, 1.08, 1.14], [1.25, 1.24, 1.24], [0.86, 0.88, 0.94]] } },
    // Baroonda: sinter pale as bone and wet · grey limestone, brown where the roots drip · rock the flood has polished, with a breath of green
    dom: { lamp: '#ffd9a0', k: 1.35, gloss: 0.46, tile: 6.2, calm: 0.74, laminae: { size: 0.34, amount: 0.22 }, normalScale: 0.7, detail: 0.8, macro: 0.3, strata: { band: 4.3, amount: 0.85, c: [[2.3, 2.16, 1.86], [1.9, 1.74, 1.42], [2.55, 2.42, 2.14], [1.6, 1.46, 1.2]] } },
    wurzel: { lamp: '#ffcf96', k: 1.45, gloss: 0.7, tile: 5.8, calm: 0.4, normalScale: 1.05, detail: 0.9, macro: 0.36, strata: { band: 2.6, amount: 0.8, c: [[1.62, 1.54, 1.36], [1.24, 1.14, 0.94], [1.76, 1.68, 1.5], [1.0, 0.9, 0.72]] } },
    spuel: { lamp: '#f2e6c4', k: 1.35, gloss: 0.38, tile: 6.8, calm: 0.7, laminae: { size: 0.26, amount: 0.34 }, normalScale: 0.75, detail: 0.8, macro: 0.3, strata: { band: 1.7, amount: 0.9, c: [[1.5, 1.6, 1.5], [1.14, 1.26, 1.18], [1.72, 1.78, 1.64], [0.94, 1.06, 1.0]] } },
    zapfen: { lamp: '#fff2dc', k: 1.2, gloss: 0.36, tile: 8, calm: 0.92, normalScale: 0.24, detail: 0.4, macro: 0.16, strata: { band: 6.2, amount: 1, c: [[3.0, 4.4, 5.5], [2.6, 4.0, 5.2], [3.4, 4.7, 5.7], [2.2, 3.5, 4.8]] } },
    // the side ways: bored rock is one piece, its picture steps back behind the grooves · the ore stains its walls dark · the wind left thin bands ·
    // sawn stone is pale and even · the hewn vault was limewashed once
    bohr: { lamp: '#ffd9ad', k: 1.25, tile: 7.6, calm: 0.35, normalScale: 0.9, detail: 0.75, macro: 0.34, strata: { band: 3.4, amount: 0.7, c: [[1.08, 1.0, 0.94], [0.9, 0.8, 0.72], [1.0, 0.86, 0.76], [0.8, 0.68, 0.6]] } },
    ader: { lamp: '#ffc28a', k: 1.5, tile: 7.2, normalScale: 1.4, detail: 0.8, macro: 0.4, strata: { band: 4.1, amount: 0.95, c: [[0.92, 0.78, 0.7], [0.66, 0.56, 0.52], [1.04, 0.84, 0.7], [0.54, 0.5, 0.5]] } },
    wind: { lamp: '#ffd7a8', k: 1.4, tile: 8.6, calm: 0.55, laminae: { size: 0.15, amount: 0.9 }, normalScale: 0.8, detail: 0.75, macro: 0.3, strata: { band: 1.7, amount: 0.7, c: [[1.16, 1.06, 0.96], [1.0, 0.86, 0.76], [0.86, 0.72, 0.64], [1.1, 0.95, 0.84]] } },
    quader: { lamp: '#ffe9c8', k: 1.35, tile: 6.8, calm: 0.72, normalScale: 0.7, detail: 0.85, macro: 0.22, strata: { band: 2.05, amount: 0.5, c: [[1.22, 1.2, 1.14], [1.14, 1.1, 1.02], [1.28, 1.24, 1.16], [1.06, 1.0, 0.92]] } },
    // the main road of the pass and the Arena: rust red where the fault ran, pale with gypsum, basalt nearly black · dressed limestone, plaster over brick
    spalt: { lamp: '#ffe2c4', k: 1.2, tile: 7.4, normalScale: 1.3, detail: 0.9, macro: 0.4, strata: { band: 3.3, amount: 0.95, c: [[0.92, 0.98, 1.04], [0.66, 0.66, 0.68], [0.82, 0.84, 0.86], [0.56, 0.56, 0.6]] } },
    kristall: { lamp: '#fff0dc', k: 1.2, tile: 7.4, calm: 0.3, normalScale: 1.1, detail: 0.8, macro: 0.3, strata: { band: 2.4, amount: 0.7, c: [[1.3, 1.36, 1.46], [1.04, 0.98, 0.94], [1.24, 1.28, 1.36], [0.92, 0.82, 0.76]] } },
    gips: { lamp: '#fff0dc', k: 0.72, gloss: 0.5, tile: 2.7, calm: 0.94, normalScale: 0.24, detail: 0.4, macro: 0.14, strata: { band: 5.3, amount: 1, c: [[3.0, 4.7, 5.8], [2.7, 4.1, 4.9], [3.1, 4.9, 6.1], [2.5, 3.7, 4.3]] } }, // (the picture is the sandstone of the wall: these factors take its colour out)
    orgel: { lamp: '#dbe8ff', k: 1.5, tile: 4.4, calm: 0.84, normalScale: 0.4, detail: 1, macro: 0.3, strata: { band: 6.5, amount: 1, c: [[0.4, 0.44, 0.52], [0.34, 0.37, 0.43], [0.46, 0.48, 0.54], [0.36, 0.38, 0.42]] } },
    saeulen: { lamp: '#ffd7a4', k: 1.25, tile: 4.2, calm: 0.5, normalScale: 1, detail: 1, macro: 0.26, strata: { band: 2.6, amount: 0.5, c: [[1.26, 1.2, 1.08], [1.14, 1.06, 0.94], [1.3, 1.24, 1.14], [1.08, 0.98, 0.86]] } },
    kachel: { lamp: '#ffdcae', k: 1.3, tile: 3.4, calm: 0.72, normalScale: 0.9, detail: 1, macro: 0.3, strata: { band: 7.5, amount: 0.2, c: [[1.34, 1.3, 1.2], [1.26, 1.2, 1.08], [1.36, 1.32, 1.24], [1.22, 1.14, 1.02]] } },
    krug: { lamp: '#ffcb92', k: 1.3, tile: 6.4, calm: 0.66, normalScale: 0.85, detail: 0.85, macro: 0.3, strata: { band: 5.2, amount: 0.45, c: [[1.2, 1.14, 1.04], [1.1, 1.02, 0.92], [1.24, 1.18, 1.08], [1.02, 0.92, 0.82]] } },
  }, caveLooks = new Map<string, THREE.Material>();
  const caves = (rock: string): THREE.Material | undefined => {
    const L = CAVE_LOOK[rock]; let m = caveLooks.get(rock); if (m || !L || !cutLand || builtWall) return m; const { lamp, k, gloss = 1, ...look } = L;
    m = caveMaterial(wallTex, { ...caveOpts, core, open: true, dry: true, envMapIntensity: 0.13, light: { color: new THREE.Color(lamp).multiplyScalar(k) }, ...look }); m.name = 'Felsgang'; m.side = THREE.FrontSide; (m as THREE.MeshStandardMaterial).roughness = gloss; caveLooks.set(rock, m); disposables.push(m); return m;
  };
  const umland = cutLand ? new Umland({ td, swell: caveSwell, arc: TUN_ARC, heightAt: (x, z) => groundMin(x, z, 1.2), edgeDist: field.edgeDist, faceOf: (s, side) => wallFaces.get(s)?.[side > 0 ? 1 : 0], skins: builds, stone: stoneMat, carved: kitMat, caves, inCave, sand: new THREE.Color(theme.palette.ground[1]), geometry: geoQ, dust: false, land: landSkin }, (ra, rb) => skylightsOf(td, td.main, ra, rb)) : null; if (umland) { group.add(umland.group); disposables.push(umland); }
  // (the plain lamps of the vault keep their place, the lights of the race look for them there, but nobody sees them beside the new ones)
  if (umland?.galleries.length) group.traverse(o => { const im = o as THREE.InstancedMesh; if (im.name !== 'vaultLamp') return; const m = new THREE.Matrix4(), p = new THREE.Vector3(); for (let k = 0; k < im.count; k++) { im.getMatrixAt(k, m); p.setFromMatrixPosition(m); if (umland.galleries.some(({ S, a, b }) => { for (let i = a; i <= b; i += 2) { const q = S[i]; if ((q.x - p.x) ** 2 + (q.z - p.z) ** 2 < 36) return true; } return false; })) { m.makeScale(0, 0, 0).setPosition(p); im.setMatrixAt(k, m); } } im.instanceMatrix.needsUpdate = true; });
  const landRock = surfaceMaterial(rockTex, {
    formation: 'rock', metres: 7.5, core, oily: theme.id === 'malastare', columns: theme.id === 'lava', detailKind: detailKindForTheme(theme.id),
    strata: STRATA[theme.id], ledge: wallLedge, cloud: theme.clouds * 0.4,
    macro: 0.35, detail: 0.3, normalScale: 1.35, bump,
    emissive: theme.id === 'lava' ? '#ff5a10' : '#c87aff',
    emissiveIntensity: theme.id === 'lava' ? 0.8 : 0,
  });
  disposables.push(landRock);
  const smokes: SmokeSrc[] = [];
  if (gfx.engine === 'next') props.emitters.push(...liquidVents(td)); // fountains of melt, burning gas
  group.userData.land = field.erosion; // (for the harness: where the valleys carry water)
  const cascades = addWaterfalls(td, theme, group, disposables, rng, smokes, landRock, core, (s, side) => wallFaces.get(s)?.[side > 0 ? 1 : 0]);
  if (core) for (const c of cascades) if (!c.lava) props.emitters.push({ x: c.x, y: c.y - 1.6, z: c.z, type: 'spray' });
  const landmarks = addLandmarks(td, theme, group, disposables, field, rng, landRock, props.emitters, smokes, onMoon(td) ? builds.solid : undefined);
  // flight decor (2026-11-25): craft in the sky of Tatooine, the mesas and Aquilaris, spectator boxes at the start, holo boards on every
  // world. Last of everything that stands: it keeps clear of what is there. (How high a landmark is, nobody says – 260 m is above all of them.)
  for (const lm of landmarks) { taken.push(lm); tall.push({ x: lm.x, z: lm.z, r: lm.r, top: heightAt(lm.x, lm.z) + 260 }); }
  // 2026-12-05 – Oovo IV: guard towers with searchlights, floodlights and chevron boards at the forks of the Nebenstrecken
  // (prison.ts). Before the flight decor, which keeps clear of them.
  let prison: Prison | null = null;
  const isPrison = theme.terrain === 'prison';
  if (isPrison || td.paths.some(p => p.alt)) {
    prison = addPrison(td, group, disposables, heightAt, gfx.detail, 4711 + td.N, taken, isPrison, waysideKit(td));
    if (waysideKit(td)) addWayside(td, prison.spots, builds.solid, group); // (the desert: signs and masts of its own, round 8 of issue #33)
    for (const t of prison.spots.towers) { taken.push({ x: t.x, z: t.z, r: 7 }); tall.push({ x: t.x, z: t.z, r: 7, top: t.y + t.top + 13 }); }
    for (const f of prison.spots.floods) taken.push({ x: f.x, z: f.z, r: 3 });
    for (const b of prison.spots.boards) taken.push({ x: b.x, z: b.z, r: 8 });
  }
  // 2026-12-05 – what makes the land beside the road look lived in (ambience.ts; Tatooine: camps with tents, pennants, strings of lamps
  // and fires – on open ground and on the canyon rims). After the fork signage, before the flight decor: both keep clear of each other.
  const ambience = addAmbience(td, group, disposables, heightAt, gfx.detail, 5381 + td.N, taken);
  for (const a of ambience.spots.sites) { taken.push({ x: a.x, z: a.z, r: a.r }); tall.push({ x: a.x, z: a.z, r: a.r, top: a.y + a.top }); }
  for (const c of ambience.spots.items) if (c.kind === 'cone' || c.kind === 'shroom') taken.push({ x: c.x, z: c.z, r: c.w }); // (a spatter cone and a glow mushroom have a footprint of their own)
  if (isPrison) {
    const sites = lunarSites(td,baseY,field.roadClear,taken); for (const q of sites) calm.push({ x: q.x, z: q.z, r: (q as { r?: number }).r ?? 14 }); corners?.forget();
    addLunarWorks(sites,group,disposables,baseY);
    taken.push(...sites); tall.push(...sites);
  }
  // plan step 2D: no 400 m of road without something to look at (storySites.ts says where, the places themselves are built below, once the
  // ground they lie on has its material)
  const marks = eyeCatchers(td, ambience.spots.sites, prison?.spots.towers ?? []);
  const stories: StorySite[] = storySites(td, { land: heightAt, clear: (x, z, r, m) => field.roadClear(x, z, r, m), sea: td.seaY ?? -1e9 }, 7331 + td.N, marks, taken.filter(t => !t.soft));
  for (const s of stories) calm.push({ x: s.x, z: s.z, r: s.r }); corners?.forget(); // (they bring a ground of their own)
  for (const s of stories) if (s.kind !== 'span' && s.kind !== 'duct') { taken.push({ x: s.x, z: s.z, r: s.r }); tall.push({ x: s.x, z: s.z, r: s.r, top: s.y + s.top }); }
  // (what grows or lies loose on such a place and in front of it gives way: a glade, not a wreck behind forty trees)
  { const free = storyClearing(td, stories), m = new THREE.Matrix4(), none = new THREE.Matrix4().makeScale(0, 0, 0);
    if (stories.length) for (const c of decorCells) for (const im of [c.mesh, c.lod]) if (im) { let some = false; for (let k = 0; k < im.count; k++) { im.getMatrixAt(k, m); if (free(m.elements[12], m.elements[14])) { im.setMatrixAt(k, none.setPosition(m.elements[12], m.elements[13], m.elements[14])); some = true; } } if (some) im.instanceMatrix.needsUpdate = true; } }
  // the river (plan step 2OA): nothing grows in it and nothing but low plants on the bar between it and the road, a pod flies there. What hangs goes with its tree. And nothing
  // grows on the floor of a passage: the land runs on under the rock at the height of the road, bushes stood along the walls inside
  if (plants && field.canyon?.river) {
    const roofed = td.paths.flatMap(p => p.samples.filter((q, i) => i % 3 === 0 && q.roof > 0)), low = new Set(['farnhorst']);
    const inside = (x: number, z: number) => roofed.some(q => { const dx = x - q.x, dz = z - q.z; return dx * dx + dz * dz < (q.hw + 9) ** 2 && Math.abs(dx * q.tx + dz * q.tz) < 5 && heightAt(x, z) < q.y + q.ramp + q.roof; });
    // (a tree that grows under a bridge came up through its planks, right in front of the camera)
    const TALL: Record<string, number> = { himmelsstamm: 80, dachbaum: 42, haengeliane: 40, saeulenbaum: 24, schirmling: 15, wedelstamm: 8 };
    const pierced = (x: number, z: number, id: string) => { const h = TALL[id] ?? 4, c = h > 20 ? 14 : h > 10 ? 8 : 4; let y = NaN; for (const [a, b] of [[0, 0], [c, 0], [-c, 0], [0, c], [0, -c], [c * 0.7, c * 0.7], [-c * 0.7, -c * 0.7]]) { const top = field.ceil(x + a, z + b); if (top > 1e5) continue; if (Number.isNaN(y)) y = heightAt(x, z); if (y + h > top - 2) return true; } return false; };
    plants.clear((x, z, id) => { if (inside(x, z) || pierced(x, z, id)) return true; const w = field.riverAt(x, z); if (!w) return false; if (id === 'haengeliane') return w.d < 9 && (w.d < 3 || w.between); return w.d < 1.2 || (w.between && (!low.has(id) || plants.patch(x * 0.021 + 5.3, z * 0.021 - 8.1) < 0.5)); }, []);
    // Nor in front of a house, a head, a walkway: `clearings` in courses/tatooine.ts says where. The forest had asked for the river, for roofs and for the
    // stories only, so the villages of Baroonda stood behind trees and some trees inside the houses. A crown reaches further than its stem
    const CROWN: Record<string, number> = { himmelsstamm: 8, dachbaum: 7, haengeliane: 7, saeulenbaum: 4.5, schirmling: 4, wedelstamm: 2.5 }, CELL = 24, cells = new Map<string, { x: number; z: number; r: number; view: boolean }[]>();
    for (const q of landOf(td)) if (q.r > 0) { const m = q.r + 8, c = { x: q.x, z: q.z, r: q.r, view: q.part === 'lichtung' }; for (let a = Math.floor((q.x - m) / CELL); a <= Math.floor((q.x + m) / CELL); a++) for (let b = Math.floor((q.z - m) / CELL); b <= Math.floor((q.z + m) / CELL); b++) { const k = `${a},${b}`, l = cells.get(k); if (l) l.push(c); else cells.set(k, [c]); } }
    plants.clear((x, z, id) => (cells.get(`${Math.floor(x / CELL)},${Math.floor(z / CELL)}`) ?? []).some(c => (!c.view || id in CROWN) && (c.x - x) ** 2 + (c.z - z) ** 2 < (c.r * (c.view ? 1 : 0.85) + (CROWN[id] ?? 0)) ** 2), []);
  }
  plants?.clear(storyClearing(td, stories), stories.map(s => ({ x: s.x, z: s.z, r: s.r * 0.85 })));
  if (plants) for (const a of starts) { plants.clear((x, z) => a.covers(x, z, 0), a.glades()); for (const t of a.planted()) plants.plant(t.id, t.x, t.y, t.z, t.yaw, t.size, 1); }
  // (a crash site is found by its smoke, a burst pipe by what still comes out of it – not on the moon, where nothing rises)
  if (!isPrison) for (const s of stories) if (s.kind === 'crash' || s.kind === 'pipe') smokes.push({ x: s.x, y: s.y + 1.5, z: s.z, kind: s.kind === 'crash' ? 'dark' : theme.id === 'malastare' ? 'methane' : 'steam', scale: s.kind === 'crash' ? 0.55 : 0.3 });
  const flyers = addFlyers(td, theme, group, disposables, (x, z) => groundMin(x, z, 3), gfx.detail, 9173 + td.N, taken, tall);
  // (the camps themselves are no obstacle for the people in front of them, the tents in them are)
  const camps = new Set<object>(ambience.spots.sites), stands = [...taken.filter(t => !t.soft && !camps.has(t) && !ambience.spots.sites.some(a => a.x === t.x && a.z === t.z) && !stories.some(s => s.x === t.x && s.z === t.z && (s.kind === 'tents' || s.kind === 'capsule'))).map(t => ({ x: t.x, z: t.z, r: t.r })), ...ambience.spots.items.map(q => ({ x: q.x, z: q.z, r: Math.min(4.5, Math.max(0.6, q.w ?? 1)) }))], solid = taken.filter(t => !t.soft).map(t => ({ x: t.x, z: t.z, r: t.r }));
  keepSpots = false; taken.length = 0; tall.length = 0;
  progress(0.92, 'Belebe Landschaft …'); await yield_();
  const smoke = buildSmoke(smokes, theme, td, field, group, disposables, rng, waterY);
  const cover = buildGroundCover(td, theme, gfx, field, waterY, rng, group, disposables, rockTex);
  // (they stand on the ground that is drawn: far from the road its mesh is coarse, in the mountains metres beside what `field.heightAt` says)
  // (and where a basin lies beside the road, the sheet of salt or ice over the land – a liquid one is `wet`, nobody goes there)
  const sheet = (x: number, z: number) => { const s = field.nearest(x, z).s; if (!s.lake) return null; const lat = (x - s.x) * s.rx + (z - s.z) * s.rz; return Math.abs(lat) < s.hw + ((lat >= 0 ? s.lakeR : s.lakeL) ?? 0) ? s : null; };
  const drawn = { ...field, heightAt: (x: number, z: number) => { const y = baseY(x, z), s = sheet(x, z); return s ? Math.max(y, s.lakeY ?? s.y) : y; }, wet: (x: number, z: number) => { const s = sheet(x, z); return !!s && !!surfaceOf(s.surf).liquid && (s.lakeY ?? s.y) > baseY(x, z) - 0.1; } };
  const life = buildLife(td, theme, drawn, waterY, rng, group, disposables, gfx.detail, landmarks);
  // plan step 2J: people in front of the camps and on the edges with a view, and the probes that film the race
  const people = new Onlookers(onlookerSpots(td, theme, drawn, ambience.spots.sites, stories, T === 'ocean' ? waterY : -1e9, gfx.detail, 6151 + td.N, stands), disposables), eyes = new RaceEyes(eyeWays(td, (x, z) => groundMin(x, z, 2), field.edgeDist, solid, gfx.detail, 2903 + td.N), disposables);
  // plan step 2K: columns of dust over the open land of the two hot worlds
  const devils = gfx.engine === 'next' && isHot(theme.id) ? new DustDevils(devilHomes(td.main.samples, field, 4409 + td.N, stands), new THREE.Color(theme.palette.ground[1]), baseY) : null;
  if (devils) { group.add(devils.group); disposables.push(devils); group.userData.devils = devils; group.userData.hot = HOT; }
  // plan step 2M: the refinery that has outgrown its land
  const plantGround = { heightAt: drawn.heightAt, edgeDist: field.edgeDist, wet: drawn.wet }, works = gfx.engine === 'next' && theme.id === 'malastare' ? new RefineryLand(refinerySites(td, plantGround, (x, z, r) => roadClear(x, z, r) && stands.every(p => Math.hypot(p.x - x, p.z - z) > p.r + r), 7703 + td.N), plantGround, builds, geoQ >= 3 ? 0.6 : geoQ === 2 ? 0.45 : 0.32, 7703) : null;
  let ambienceLight = 1; if (works) { group.add(works.group); disposables.push(works); group.userData.works = works; }
  // plan step 2N: works that run by themselves, few and large
  const foundry = gfx.engine === 'next' && theme.id === 'lava' ? new FoundryLand(foundrySites(td, plantGround, (x, z, r) => roadClear(x, z, r) && stands.every(p => Math.hypot(p.x - x, p.z - z) > p.r + r), 9203 + td.N), plantGround, builds, geoQ >= 3 ? 0.6 : geoQ === 2 ? 0.45 : 0.32, 9203) : null;
  if (foundry) { group.add(foundry.group); disposables.push(foundry); group.userData.foundry = foundry; foundry.shine(cascades.filter(c => c.lava).map((c, i) => ({ x: c.x, y: c.y + 7, z: c.z, r: 26, seed: (i * 0.41) % 1 }))); }
  // plan step 2O: what a forgotten people left in the forest, and the fungi that light its nights
  const forest = gfx.engine === 'next' && theme.id === 'jungle' ? { ruins: new ForestRuins(ruinSites(td, plantGround, (x, z, r) => roadClear(x, z, r) && stands.every(p => Math.hypot(p.x - x, p.z - z) > p.r + r), 9307 + td.N), builds, geoQ >= 3 ? 0.6 : geoQ === 2 ? 0.45 : 0.32, 9307), caps: new GlowCaps(capsOf(td, plantGround, 9411 + td.N, gfx.detail > 0.9 ? 1 : 0.6, perches), geoQ >= 2) } : null;
  if (forest) { group.add(forest.ruins.group, forest.caps.group); disposables.push(forest.ruins, forest.caps); group.userData.forest = forest; const own = forest.ruins.sites.map(p => ({ x: p.x, z: p.z, r: RUIN_ROOM * p.size * 0.82 })); plants?.clear((x, z) => own.some(p => Math.hypot(p.x - x, p.z - z) < p.r), own); }
  group.add(people.group, eyes.group); group.userData.onlookers = people.spots; group.userData.eyes = eyes.ways;

  // ---- Session 20: Oovo IV orbits a banded gas giant – lit by the real sun (phase), always at the same place in the sky ----
  let planet: THREE.Group | null = null;
  if (theme.id === 'oovo') {
    const W2 = 256, H2 = 128, px = new Uint8Array(W2 * H2 * 4);
    for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
      const lat = y / H2, band = Math.sin(lat * 34 + Math.sin(x / W2 * Math.PI * 4 + lat * 9) * 0.6 + vnoise(x * 0.05, y * 0.3) * 1.6) * 0.5 + 0.5, k = (y * W2 + x) * 4, v = 0.82 + 0.18 * vnoise(x * 0.11, y * 0.5);
      px[k] = (150 + 78 * band) * v; px[k + 1] = (104 + 92 * band) * v; px[k + 2] = (78 + 88 * band) * v; px[k + 3] = 255; // rust ↔ cream cloud belts
    }
    const pt = new THREE.DataTexture(px, W2, H2, THREE.RGBAFormat); pt.colorSpace = THREE.SRGBColorSpace; pt.wrapS = THREE.RepeatWrapping; pt.magFilter = THREE.LinearFilter; pt.minFilter = THREE.LinearFilter; pt.needsUpdate = true;
    const pg = new THREE.SphereGeometry(1150, 48, 32), pm = new THREE.MeshStandardMaterial({ map: pt, roughness: 1, metalness: 0, fog: false, emissive: new THREE.Color('#2a1c14'), emissiveIntensity: 0.25 });
    const rg = mergeGeometries([[1480, 1640], [1700, 1960], [2010, 2090]].map(([a, b]) => new THREE.RingGeometry(a, b, 96, 1)))!, rm = new THREE.MeshBasicMaterial({ color: '#8a7864', transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false, fog: false });
    planet = new THREE.Group(); const ball = new THREE.Mesh(pg, pm), ring = new THREE.Mesh(rg, rm);
    ball.rotation.z = 0.35; ring.rotation.x = Math.PI / 2 - 0.3; ring.rotation.y = 0.35;
    planet.add(ball, ring); planet.userData.dir = new THREE.Vector3(Math.cos(0.42) * Math.sin(5.5), Math.sin(0.42), Math.cos(0.42) * Math.cos(5.5)).multiplyScalar(5600);
    planet.traverse(o => { o.frustumCulled = false; (o as THREE.Mesh).castShadow = false; (o as THREE.Mesh).receiveShadow = false; });
    group.add(planet); disposables.push(pt, pg, pm, rg, rm);
  }

  // tv cams
  const tvCams: THREE.Vector3[] = [];
  const S = td.main.samples;
  for (let i = 0; i < S.length; i += 110) { const s = S[i]; const side = (i / 110) % 2 ? 1 : -1; tvCams.push(new THREE.Vector3(s.x + s.rx * side * (s.hw + 6), s.y + 7 + (s.canyon ? 6 : 0), s.z + s.rz * side * (s.hw + 6))); }

  // (drifts: the loose ground of the world – sand, snow – blown against the borders; none on passages that are that ground themselves)
  let ruins: ReturnType<typeof addStoryPlaces> | null = null;
  // plan step 2C: the land comes up over the rim of what is built (roadBank.ts), in the picture of the stony ground beside every road
  {
    const g = bankGeometry({ paths: td.paths, land: baseY, edgeDist: field.edgeDist, across, lift: 0.05 + roadDispOff, tile: 7.2 });
    if (g || stories.length) {
      // (the moon and the snow lie beside the road as they are, everywhere else grit does: see `splat` in terrain.ts)
      let mat = surfBlend.get(T === 'prison' ? SURF.regolith : theme.id === 'ice' ? SURF.snow : -1); if (!mat) { mat = surfaceMaterial(gravelTex, { ...groundOptions(SURF.gravel, theme, { plx, layers, bump, sim: 0, core }), fade: 'soft' }); mat.name = 'groundBlend'; disposables.push(mat); }
      if (g) batcher.addStrip(g, mat, 5400, false, GROUND_ORDER.OVER);
      const places = ruins = addStoryPlaces(stories, theme, group, disposables, { land: baseY, soil: mat, soilOrder: GROUND_ORDER.OVER, tile: 7.2, detail: gfx.detail });
      // (drawn within sight only, like the other decor)
      for (const { mesh, site } of places.meshes) decorCells.push({ mesh, x: site.x, z: site.z, view2: (mesh.castShadow ? 1100 : 420) ** 2, pad: mesh.castShadow ? site.r + 6 : 0 });
      // what lies about for a reason (litter.ts): driftwood, spare parts around whoever needs them, splinters behind the hard bends
      const start = td.main.samples[td.startIdx], WORKS = ['dump', 'drill', 'crawler', 'pipe', 'hull'], LIVED = ['tents', 'capsule', 'boat', 'raft'], stores: LitterStore[] = [...ambience.spots.sites.map(a => ({ x: a.x, z: a.z, r: a.r, kind: 'camp' as const })), ...stories.filter(s => WORKS.includes(s.kind) || LIVED.includes(s.kind)).map(s => ({ x: s.x, z: s.z, r: s.r, kind: WORKS.includes(s.kind) ? 'works' as const : 'camp' as const })), ...[-1, 1].map(k => ({ x: start.x + start.rx * k * (start.hw + 14), z: start.z + start.rz * k * (start.hw + 14), r: 5, kind: 'pit' as const }))];
      const spots = litterSpots(td, litterGround, litterSeed, stores, gfx.detail, [...ambience.spots.sites, ...stories], ['water', 'store', 'bend']);
      const litter = addLitter(spots, theme, group, disposables, { land: groundY, material: places.material, seed: litterSeed });
      for (const c of litter.meshes) decorCells.push({ mesh: c.mesh, x: c.x, z: c.z, view2: (c.view + c.pad) ** 2, pad: c.mesh.castShadow ? c.pad : 0 });
      group.userData.litter = { spots, pieces: litter.pieces, meshes: litter.meshes.length, triangles: litter.triangles };
      group.userData.stories = { ...places, bare: bareStretches(td, [...marks, ...stories.map(s => s.i)]) }; // (for the harness)
    }
  }
  // plan step 2F: piers, abutments and what stands abandoned beside the road are taken back by climbers, roots and ferns
  if (plants) {
    const built = group.children.filter(o => (o as THREE.Mesh).material === abutmentMetal); climbOver(plants, theme.id, { meshes: built, land: groundY, detail: gfx.detail, seed: 40127 + td.N });
    if (ruins) climbOver(plants, theme.id, { meshes: ruins.meshes.map(m => m.mesh), land: groundY, detail: gfx.detail * 0.6, seed: 51907 + td.N, age: 0.7 }); if (forest) climbOver(plants, theme.id, { meshes: [forest.ruins.group], land: groundY, detail: gfx.detail * 0.8, seed: 52223 + td.N, age: 0.85 }); plants.finish();
  }
  const driftSurf = theme.id === 'ice' ? SURF.snow : theme.id === 'desert' || theme.id === 'mesa' ? SURF.sand : -1;
  const drift = surfBlend.has(driftSurf) ? { mat: surfBlend.get(driftSurf)!, tile: SURFACES[driftSurf].tex!.tile, same: [driftSurf, theme.id === 'ice' ? SURF.powder : SURF.dunes] } : undefined;
  const detail = addTrackDetail(td, theme, group, disposables, rng, rockMat, { core, across, disp: roadDispOff, detail: gfx.detail, builds, geometry: geoQ, tvCams, batcher, groundTex, heightAt: (x, z) => groundMin(x, z, 1.8), drift });
  breakage.dropRail = detail.dropRail;
  batcher.build(group, disposables);

  const timings: WorldTimings = {
    texMs, trackMs, terrainMs, seaMs, coverMs: cover.ms, rockWaitMs: rockWait, rocksMs,
    totalMs: Math.round(performance.now() - tStart),
    coverCount: cover.count, lifeCount: life.count,
  };

  progress(0.93, 'Berechne Detailstufen …'); await yield_();
  const levels = await MeshLevels.build(group, p => progress(0.93 + 0.02 * p, 'Berechne Detailstufen …')); timings.levelsMs = levels.stats.ms; group.userData.levels = levels;
  progress(0.95, 'Kompiliere Shader …'); await yield_();
  let lodB2 = (gfx.lodBias ?? 1) ** 2; // graphics setting "LOD-Distanz" (live)
  const setLodBias = (v: number) => { lodB2 = v * v; plants?.setReach(v); };
  let shReach = 150; // scenery throws shadows up to here (+ the sector's own radius); set by the game from the reach of the sun shadows
  const setShadowReach = (m: number) => { shReach = Math.max(60, m); };
  // 2026-11-22: the powder snow fields as a layer of snow that keeps the trails of the pods (snowDeck.ts) – only when a race runs on the track
  const snowDeck = td.snow ? buildSnowDeck(td.snow, geoQ, group, disposables, sim > 0) : null;
  for (const cell of decorCells) {
    registerScenery(cell.mesh);
    if (cell.lod) registerScenery(cell.lod);
  }
  const updateScenery = sectorView(decorCells);
  /** what depends on the camera: the planet in the sky, ground cover, decor LOD and who throws shadows (splitscreen: called for
   *  every view right before it is drawn) */
  const view = (cam: THREE.Vector3, look?: Look) => {
    if (planet) planet.position.copy(cam).add(planet.userData.dir as THREE.Vector3);
    near?.follow(cam, field.distToTrack(cam.x, cam.z) < 45 && cam.y - baseY(cam.x, cam.z) < 70);
    cover.update(cam); plants?.update(cam); for (const a of starts) a.update(cam);
    updateScenery(cam, lodB2, shReach);
    for (const f of rockFields) f.update(cam, lodB2, shReach, look, levels.pixel);
    levels.update(cam, Math.sqrt(lodB2));
    breakage.show(cam);
  };
  const update = (t: number, cam?: THREE.Vector3, pods?: PodPos[], look?: Look) => {
    smoke.update(t); life.update(t, pods); people.update(t, cam, pods); eyes.update(t, pods); devils?.update(t); works?.update(t, 1 - ambienceLight); foundry?.update(t, 1 - ambienceLight); course?.update(t, cam, pods); if (cam) umland?.update(cam); for (const a of starts) a.react(t, pods); detention?.(t);
    if (cam && plants) plants.step(cam, (pods as (PodPos & { vel?: THREE.Vector3; input?: { throttle: number } })[] | undefined ?? []).filter(p => !(p.dead > 0)).map(p => ({ x: p.pos.x, y: p.pos.y, z: p.pos.z, vx: p.vel?.x ?? 0, vz: p.vel?.z ?? 0, load: p.input?.throttle ?? 0.4 })));
    if (cam) view(cam, look);
    props.update(t); detail.update(t); mech.update(t); flyers.update(t); prison?.update(t, cam, pods); snowDeck?.update();
  };
  const cut = field.canyon, gorge = cut ? (path: number, idx: number) => { const f = cut.foot[path], S = td.paths[path]?.samples; if (!f || !S) return 0; const i = Math.max(0, Math.min(S.length - 1, idx)), near = (d: number) => 1 - Math.max(0, Math.min(1, (d - 6) / 74)); return 0.34 + (S[i].bridge ? 0 : 0.33 * (near(f[0][i]) + near(f[1][i]))); } : undefined; // (sunlit sand and dust in the air: out in the open a third is left)
  return {
    gorge, gorgeGlow: landOfCourse(td.def.id) === 'basalt' ? new THREE.Color(0.34, 0.215, 0.135) : undefined,
    breakage, setLodBias, setShadowReach, plants,
    group, heightAt, update, view, setPixel: (a: number) => { levels.pixel = a; }, flashField: detail.flashField, nearAudio: life.nearAudio, howl: p => (course && 'howl' in course ? course.howl(p) : 0), quake: () => (course && 'quake' in course ? (course as { quake: number }).quake : 0), cascades, timings,
    rocks: rockFields, tvCams, glossy, emitters: props.emitters, setPieces: { update: (...a) => { if (course && 'ride' in course) (course as { ride(race: number, frozen: boolean): void }).ride(a[1], a[4]); return setPieces.update(...a); } }, sand: sandDeck, near, water: waterDeck, lava: lavaDeck, prison,
    ambience,
    setLight: (k: number) => { if (!isPrison) prison?.setLight(k); ambience.setLight(k); ambienceLight = k; }, strike: (k: number) => works?.strike(k),
    dispose: () => disposables.forEach(d => d.dispose()),
  };
}

/** The shafts of piers in the language of the planet (plan step 2G): courses of 4 m where the eye is near, the plain shaft further off.
 *  `cols` = centre, turn and size (radius, height, radius) of each shaft in the order of the road. A shaft that goes deeper than 48 m (over
 *  the abyss of the moon) keeps the plain one below. */
function pierCells(cols: THREE.Matrix4[], plain: THREE.BufferGeometry, group: THREE.Group, mat: THREE.Material, builds: BuildingSet, theme: ThemeDef, geoQ: number, disp: { dispose: () => void }[]): DecorCell[] {
  disp.push(plain); if (!cols.length) return [];
  const cells: DecorCell[] = [], H = 4, MOST = 12, c = new THREE.Vector3(), q = new THREE.Quaternion(), d = new THREE.Vector3(), m = new THREE.Matrix4(), v = new THREE.Vector3();
  const rich = geoQ >= 2, course = rich ? buildColumn({ theme: theme.id, dice: dice(955), q: 0.5 }).solid : null; if (course) disp.push(course);
  const inst = (g: THREE.BufferGeometry, k: THREE.Material, l: THREE.Matrix4[]) => { const im = new THREE.InstancedMesh(g, k, l.length); l.forEach((x, i) => im.setMatrixAt(i, x)); im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); im.name = 'Pfeiler'; group.add(im); return im; };
  for (let a = 0; a < cols.length; a += 12) {
    const part = cols.slice(a, a + 12), far = inst(plain, mat, part); if (!course) continue;
    const list: THREE.Matrix4[] = [], deep: THREE.Matrix4[] = [], mid = new THREE.Vector3(); let reach = 0;
    for (const p of part) {
      p.decompose(c, q, d); mid.add(c); const top = c.y + d.y / 2, n = Math.min(MOST, Math.ceil(d.y / H)), w = d.x / 2.15;
      for (let k = 0; k < n; k++) list.push(new THREE.Matrix4().compose(v.set(c.x, top - (k + 1) * H, c.z), q, new THREE.Vector3(w, 1, w)));
      if (d.y > n * H + 0.5) deep.push(new THREE.Matrix4().compose(v.set(c.x, (top - n * H + c.y - d.y / 2) / 2, c.z), q, new THREE.Vector3(d.x, d.y - n * H, d.z)));
    }
    mid.divideScalar(part.length); for (const p of part) { m.copy(p); reach = Math.max(reach, Math.hypot(p.elements[12] - mid.x, p.elements[14] - mid.z)); }
    const near = inst(course, builds.solid, list); if (deep.length) inst(plain, mat, deep); // (the deep part stands at every distance, its twin above only far off)
    cells.push({ mesh: near, x: mid.x, z: mid.z, view2: 1e12, pad: reach + 20, lod: far, lod2: (reach + 190) ** 2 });
  }
  return cells;
}

/** Tapered twin-leg architectural viaduct piers + hammerhead box-girder deck capitals */
function addViaductPiers(
  td: TrackData, group: THREE.Group, mat: THREE.Material, disp: { dispose: () => void }[],
  step: number, spec: (s: Sample) => { bot: number; top: number; w: number; r: number } | null,
  builds: BuildingSet, theme: ThemeDef, geoQ: number,
): DecorCell[] {
  const S = td.main.samples, N = S.length; const cols: THREE.Matrix4[] = [], caps: THREE.Matrix4[] = [];
  const up = new THREE.Vector3(0, 1, 0);
  // Check that a pier does not drop through a lower crossing road deck
  const clearBelow = (i: number, x: number, z: number, yTop: number, rad: number) => {
    for (const c of td.crossings) {
      const d = Math.abs(i - c.upperIdx), di = td.main.closed ? Math.min(d, N - d) : d;
      if (di > 90) continue;
      for (let k = c.lowerFrom - 12; k <= c.lowerTo + 12; k += 2) {
        if (!td.main.closed && (k < 0 || k >= N)) continue;
        const q = S[((k % N) + N) % N];
        if (q.y < yTop && Math.hypot(q.x - x, q.z - z) < q.hw + rad + 5.5) return false;
      }
    }
    return true;
  };
  for (let i = 0; i < S.length; i += step) {
    const s = S[i]; if (s.gap) continue;
    const sp = spec(s); if (!sp || sp.top - sp.bot < 6) continue;
    const legs = [-0.36, 0.36].map(sd => [s.x + s.rx * sd * sp.w, s.z + s.rz * sd * sp.w] as const);
    if (!legs.every(([lx, lz]) => clearBelow(i, lx, lz, s.y, sp.r))) continue;
    const yaw = Math.atan2(s.tx, s.tz); const q = new THREE.Quaternion().setFromAxisAngle(up, yaw);
    const h = sp.top - sp.bot;
    // Session 20 fix: the hammerhead capital used to be level. In banked corners (up to 21°) its low-side end stuck up to 4 m out of
    // the road surface ("beams lying on the road" on Aquilaris / Oovo IV). It now tilts with the camber and each leg ends under its own side.
    const qCap = q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.atan(s.bank)));
    caps.push(new THREE.Matrix4().compose(new THREE.Vector3(s.x, sp.top - 0.9, s.z), qCap, new THREE.Vector3(sp.w, 2.2, sp.r * 2.2)));
    [-0.36, 0.36].forEach((sd, li) => {
      const [lx, lz] = legs[li], hl = h - sd * sp.w * s.bank; // the road surface at lateral `lat` lies at y - lat * bank
      cols.push(new THREE.Matrix4().compose(new THREE.Vector3(lx, sp.bot + hl / 2, lz), q, new THREE.Vector3(sp.r, hl, sp.r)));
    });
  }
  const cells = pierCells(cols, new THREE.CylinderGeometry(0.78, 1.15, 1, 10), group, mat, builds, theme, geoQ, disp);
  if (caps.length) {
    const kg = mergeGeometries([new THREE.BoxGeometry(1, 0.65, 1).translate(0, 0.18, 0), new THREE.BoxGeometry(0.82, 0.45, 0.85).translate(0, -0.28, 0)].map(x => x.toNonIndexed()))!;
    const im = new THREE.InstancedMesh(kg, mat, caps.length);
    caps.forEach((m, i) => im.setMatrixAt(i, m)); im.receiveShadow = true; group.add(im); disp.push(kg);
  }
  return cells;
}

/** Top-down mask (1 = no water) over the footprints of underwater tunnels where the tube rises above sea level. */
function tunnelWaterMask(td: TrackData, seaY: number, disp: { dispose: () => void }[]) {
  // (2026-12-08: the tubes of EVERY path – a Nebenstrecke of the kind 'tube' rises out of the sea at both ends as well)
  const S = td.paths.flatMap(p => p.samples); if (!S.some(s => s.tun === 2)) return undefined;
  const R = 1024, b = td.bounds, x0 = b.minX - 80, z0 = b.minZ - 80, sx = b.maxX - b.minX + 160, sz = b.maxZ - b.minZ + 160;
  const data = new Uint8Array(R * R * 4);
  for (const s of S) {
    if (s.tun !== 2 || s.y + s.roof + TUNNEL_DECK < seaY - 0.6) continue;
    const rad = s.hw + 1.5 + 5, cx = (s.x - x0) / sx * R, cz = (s.z - z0) / sz * R, rx = rad / sx * R, rz = rad / sz * R;
    for (let j = Math.max(0, Math.floor(cz - rz)); j <= Math.min(R - 1, Math.ceil(cz + rz)); j++) for (let i = Math.max(0, Math.floor(cx - rx)); i <= Math.min(R - 1, Math.ceil(cx + rx)); i++) {
      const dx = (i + 0.5 - cx) / rx, dz = (j + 0.5 - cz) / rz; if (dx * dx + dz * dz <= 1) data[(j * R + i) * 4] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, R, R, THREE.RGBAFormat); tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true; disp.push(tex);
  return { tex, x0, z0, sx, sz };
}

/** Builds futuristic beveled box-girder overpass viaducts, abutments & terrain-grounded twin piers for every `s.bridge` crossing! */
function buildBridges(
  td: TrackData, group: THREE.Group, steelMat: THREE.Material, wallMat: THREE.Material, theme: ThemeDef,
  disp: { dispose: () => void }[], heightAt: (x: number, z: number) => number,
  waterY: number, builds: BuildingSet, geoQ: number,
): DecorCell[] {
  // (2026-12-05: the bridge runs of EVERY path – a Nebenstrecke of the kind 'deck' is a gantry, a bridge from end to end)
  const runs: [Sample[], number, number][] = [];
  for (const path of td.paths) {
    const S = path.samples, n = S.length; let a0 = -1;
    for (let i = 0; i < n; i++) {
      const on = !!S[i].bridge && !S[i].gap;
      if (on && a0 < 0) a0 = i;
      if ((!on || i === n - 1) && a0 >= 0) { const b0 = on ? i : i - 1; if (b0 - a0 >= 6) runs.push([S, a0, b0]); a0 = -1; }
    }
  }
  // (2026-12-29: the desert builds its bridges from its own kits, and the lips of its jumps with them)
  if (bridgeKit(td.def.id)) {
    const c = new THREE.Color(theme.palette.wall[1]), w = bridgeworks(td, heightAt, [c.r, c.g, c.b].map(v => Math.round(Math.pow(v, 0.5) * 205)) as [number, number, number]), cells = new Map<string, Works['parts']>();
    for (const [kind, list] of [['Brücke', w.parts], ['Aufbau', superworks(td)], ['Ladefeld', chargePads(td)]] as const) for (const p of list) { const k = `${kind},${Math.floor(p.x / 110)},${Math.floor(p.z / 110)}`; if (!cells.has(k)) cells.set(k, []); cells.get(k)!.push(p); }
    for (const [k, l] of cells) { const o = l[0], g = mergeGeometries(l.map(p => p.geometry.translate(p.x - o.x, p.y - o.y, p.z - o.z)))!; l.forEach(p => p.geometry.dispose()); g.computeBoundingSphere(); const m = new THREE.Mesh(g, builds.solid); m.position.set(o.x, o.y, o.z); m.name = k.split(',')[0]; m.castShadow = m.receiveShadow = true; group.add(m); disp.push(g); }
    if (w.stones) { const m = new THREE.Mesh(w.stones, builds.solid); m.name = 'Widerlager'; m.castShadow = m.receiveShadow = true; group.add(m); disp.push(w.stones); }
    return [];
  }
  if (!runs.length) return [];
  const gPos: number[] = [], gUv: number[] = [], gInd: number[] = [];
  const lPos: number[] = [], lUv: number[] = [], lInd: number[] = [];
  const ribs: THREE.BufferGeometry[] = [], abuts: THREE.BufferGeometry[] = [];
  const pierCols: THREE.Matrix4[] = [], pierCaps: THREE.Matrix4[] = [];
  const soffit = theme.terrain === 'canyon' && geoQ >= 2 ? buildSoffit({ theme: theme.id, dice: dice(977), q: 0.6 }) : null, soffits = new Map<string, { strut: THREE.Matrix4[]; rib: THREE.Matrix4[] }>();
  const upV = new THREE.Vector3(0, 1, 0), isPrison = theme.terrain === 'prison';
  // Cross-section profile of the armored viaduct box-girder: left road curb → beveled fascia → deep box soffit → beveled fascia → right curb
  const PROF = 6;
  const clearLower = (x: number, z: number, yTop: number, rad: number) => {
    for (const path of td.paths) for (let k = 0; k < path.samples.length; k += 2) {
      const q = path.samples[k];
      if (q.y > yTop - 6) continue; // (a lower BRIDGE counts too: a gantry may cross above a viaduct)
      if (Math.hypot(q.x - x, q.z - z) < q.hw + rad + 6.5) return false;
    }
    return true;
  };
  for (const [S, ra, rb] of runs) {
    let pRow = -1, pGlow = -1, sAcc = 0;
    for (let i = ra; i <= rb; i = i === rb ? rb + 1 : Math.min(rb, i + 2)) {
      const s = S[i]; if (i > ra) sAcc += 4;
      const hw = s.hw, eL = s.y + s.ramp + hw * s.bank + 0.16, eR = s.y + s.ramp - hw * s.bank + 0.16;
      const sofL = eL - 2.65, sofR = eR - 2.65;
      const row = gPos.length / 3;
      const pts: [number, number][] = [
        [-hw, eL], [-(hw + 0.9), eL - 0.85], [-(hw * 0.76), sofL],
        [hw * 0.76, sofR], [hw + 0.9, eR - 0.85], [hw, eR],
      ];
      pts.forEach(([lat, py], k) => { gPos.push(s.x + s.rx * lat, py, s.z + s.rz * lat); gUv.push(k / (PROF - 1), sAcc / 14); });
      if (pRow >= 0) for (let k = 0; k < PROF - 1; k++) {
        const a = pRow + k, b = row + k;
        gInd.push(a, b, a + 1, a + 1, b, b + 1);
      }
      pRow = row;
      // Glowing futuristic navigation strips along both outer bridge fascias (highly readable from the underpass below!)
      const gr = lPos.length / 3;
      for (const [lat, py] of [[-(hw + 0.94), eL - 0.72], [-(hw + 0.94), eL - 1.02], [hw + 0.94, eR - 0.72], [hw + 0.94, eR - 1.02]]) {
        lPos.push(s.x + s.rx * lat, py, s.z + s.rz * lat); lUv.push(0, s.s);
      }
      if (pGlow >= 0) for (const k of [0, 2]) lInd.push(pGlow + k, gr + k, pGlow + k + 1, pGlow + k + 1, gr + k, gr + k + 1);
      pGlow = gr;
      // Transverse structural cross-girders every 14 m + twin ground-seated viaduct piers every 28 m (safely flanking the lower road!)
      const yaw = Math.atan2(s.tx, s.tz), q = new THREE.Quaternion().setFromAxisAngle(upV, yaw);
      if (soffit && (i - ra) % 4 === 0 && i + 4 <= rb) {
        // (Tatooine, 2026-12-28: an elevated road was a smooth slab from below, and one looks at it from below for half a kilometre)
        const e = S[i + 4], under = (o: Sample, u: number) => { const lat = u * o.hw; return new THREE.Vector3(o.x + o.rx * lat, o.y + o.ramp - lat * o.bank - 2.78, o.z + o.rz * lat); }, U = [-0.62, -0.21, 0.21, 0.62], key = `${ra}/${S.length}/${Math.floor((i - ra) / 80)}`, l = soffits.get(key) ?? { strut: [], rib: [] }; soffits.set(key, l);
        const strut = (a: THREE.Vector3, b: THREE.Vector3, k: number) => { const d = b.clone().sub(a), len = d.length(); l.strut.push(new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.divideScalar(len)), new THREE.Vector3(k, k, len))); };
        for (const u of U) strut(under(s, u), under(e, u), 1.25); for (let k = 0; k < 3; k++) { const flip = ((i - ra) / 4 + k) % 2 === 0; strut(under(s, U[flip ? k : k + 1]), under(e, U[flip ? k + 1 : k]), 0.62); }
        l.rib.push(new THREE.Matrix4().makeBasis(new THREE.Vector3(s.rx, -s.bank, s.rz).multiplyScalar(hw * 0.8), new THREE.Vector3(0, 1, 0), new THREE.Vector3(s.tx, 0, s.tz)).setPosition(s.x, s.y + s.ramp - 2.44, s.z));
      }
      if (!soffit && (i - ra) % 7 === 0) {
        const bg = new THREE.BoxGeometry(hw * 1.62, 0.75, 1.1);
        const bp = bg.attributes.position as THREE.BufferAttribute;
        for (let vi = 0; vi < bp.count; vi++) bp.setY(vi, bp.getY(vi) + bp.getX(vi) * s.bank);
        bg.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(s.x, s.y + s.ramp - 2.75, s.z), q, new THREE.Vector3(1, 1, 1)));
        ribs.push(bg.toNonIndexed()); bg.dispose();
      }
      if (i > ra + 6 && i < rb - 6 && (i - ra) % 14 === 0) {
        const wSpan = hw * 1.52, rP = 2.15;
        const lPt: [number, number] = [s.x - s.rx * wSpan * 0.42, s.z - s.rz * wSpan * 0.42];
        const rPt: [number, number] = [s.x + s.rx * wSpan * 0.42, s.z + s.rz * wSpan * 0.42];
        if (clearLower(lPt[0], lPt[1], s.y, rP) && clearLower(rPt[0], rPt[1], s.y, rP)) {
          const top = Math.min(sofL, sofR) + 0.35;
          const gL = isPrison ? s.y - 340 : Math.min(heightAt(lPt[0], lPt[1]), waterY > -1e8 ? waterY - 6 : 1e9) - 5;
          const gR = isPrison ? s.y - 340 : Math.min(heightAt(rPt[0], rPt[1]), waterY > -1e8 ? waterY - 6 : 1e9) - 5;
          if (top - Math.max(gL, gR) > 4.5) {
            pierCaps.push(new THREE.Matrix4().compose(new THREE.Vector3(s.x, top - 0.8, s.z), q, new THREE.Vector3(wSpan, 2.1, rP * 2.1)));
            for (const [[lx, lz], bot] of [[lPt, gL], [rPt, gR]] as const) {
              const hP = top - bot;
              pierCols.push(new THREE.Matrix4().compose(new THREE.Vector3(lx, bot + hP * 0.5, lz), q, new THREE.Vector3(rP, hP, rP)));
            }
          }
        }
      }
    }
    // Solid masonry/rock bridge end-abutments anchoring both bridge approaches firmly into terrain (never floating!)
    if (!isPrison) for (const e of [ra, rb]) {
      const s = S[e], yaw = Math.atan2(s.tx, s.tz), q = new THREE.Quaternion().setFromAxisAngle(upV, yaw);
      const gy = Math.min(heightAt(s.x - s.rx * s.hw, s.z - s.rz * s.hw), heightAt(s.x + s.rx * s.hw, s.z + s.rz * s.hw), heightAt(s.x, s.z)) - 6;
      const top = s.y + s.ramp - Math.abs(s.bank) * s.hw - 0.1, hA = Math.max(6, top - gy);
      if (clearLower(s.x, s.z, s.y, s.hw * 0.5)) {
        const ag = new THREE.BoxGeometry(s.hw * 2.04, hA, 6.4);
        ag.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(s.x, gy + hA * 0.5, s.z), q, new THREE.Vector3(1, 1, 1)));
        abuts.push(ag.toNonIndexed()); ag.dispose();
      }
    }
  }
  if (gInd.length) {
    const sm = (steelMat as THREE.MeshStandardMaterial).clone(); sm.side = THREE.DoubleSide; disp.push(sm);
    // (old paint, not bare steel: as a mirror the underside showed the night sky brighter than the sky itself, 2026-12-28)
    sm.metalness = 0.18; sm.roughness = 0.88; sm.envMapIntensity = 0.42; if (theme.terrain === 'canyon') sm.color.set('#7a7063');
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(gPos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(gUv, 2)); g.setIndex(gInd); g.computeVertexNormals();
    const m = new THREE.Mesh(g, sm); m.castShadow = true; m.receiveShadow = true; group.add(m); disp.push(g);
  }
  if (lInd.length) {
    const lm = theme.id === 'lava' ? footLamps(new THREE.Color(theme.barrierColor)) : new THREE.MeshBasicMaterial({ color: new THREE.Color(theme.barrierColor).multiplyScalar(1.45), side: THREE.DoubleSide });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(lPos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(lUv, 2)); g.setIndex(lInd);
    group.add(new THREE.Mesh(g, lm)); disp.push(g, lm);
  }
  if (soffit) { disp.push(soffit.strut.solid, soffit.rib.solid); for (const l of soffits.values()) for (const [g, list] of [[soffit.strut.solid, l.strut], [soffit.rib.solid, l.rib]] as const) if (list.length) { const im = new THREE.InstancedMesh(g, builds.solid, list.length); list.forEach((x, k) => im.setMatrixAt(k, x)); im.name = 'Tragwerk'; im.receiveShadow = true; im.computeBoundingSphere(); group.add(im); disp.push(im); } }
  if (ribs.length) { const rg = mergeGeometries(ribs)!; ribs.forEach(x => x.dispose()); const rm = new THREE.Mesh(rg, steelMat); rm.castShadow = true; rm.receiveShadow = true; group.add(rm); disp.push(rg); }
  if (abuts.length) { const ag = mergeGeometries(abuts)!; abuts.forEach(x => x.dispose()); const am = new THREE.Mesh(ag, wallMat); am.castShadow = true; am.receiveShadow = true; group.add(am); disp.push(ag); }
  const cells = pierCells(pierCols, new THREE.CylinderGeometry(0.82, 1.18, 1, 12), group, steelMat, builds, theme, geoQ, disp);
  if (pierCaps.length) {
    const kg = mergeGeometries([new THREE.BoxGeometry(1, 0.65, 1).translate(0, 0.18, 0), new THREE.BoxGeometry(0.82, 0.45, 0.85).translate(0, -0.28, 0)].map(x => x.toNonIndexed()))!;
    const im = new THREE.InstancedMesh(kg, steelMat, pierCaps.length);
    pierCaps.forEach((m, i) => im.setMatrixAt(i, m)); im.receiveShadow = true; group.add(im); disp.push(kg);
  }
  return cells;
}

function joinRows(row: number, cols: number, indices: number[]) {
  for (let col=0; col<cols-1; col++) {
    const a = (row-1)*cols + col, b = a+cols;
    indices.push(a,a+1,b, a+1,b+1,b, a,b,a+1, a+1,b,b+1);
  }
}

/** Fluid water: cells across each half of the sheet out to 12 m beyond the road · wider cells from there
 *  to the shore · rows at each end over which the waves run out */
const FINE_OUT = 6, FINE_END = 12;
/** the ocean world: the fine sheet reaches this far beyond the road (metres) and is raised by this much (terrainMaterial.ts `WaterFx.lift`) */
const SEA_SHEET = 46, SEA_LIFT = 0.3;
/** Session 20: level basins of the open passages – lakes (the pod hovers directly over the liquid), frozen lakes, rock plateaus.
 *  One sheet per basin: road width plus `lakeL` / `lakeR` beyond the edges (the terrain banks rise through it → natural shoreline).
 *  Instead of rails and kerbs, floating beacons mark the course (the energy field between them is built in trackDetail). */
function buildBasins(
  td: TrackData, group: THREE.Group, theme: ThemeDef, surfMat: Map<number, THREE.Material>, rockMat: THREE.Material, metalMat: THREE.Material,
  disp: { dispose: () => void }[], glossy: THREE.Mesh[], lavaSet?: TexSet,
  /** fluid water (graphics setting `surfaceSim`): its step, the waves of the pods (null: none on this track), the level of the sea on an ocean world */
  water?: { level: number; look: WaveLook | null; seaY?: number; lava?: LavaLook },
  /** the surface core of the next chain */ core = false,
) {
  const S = td.main.samples, N = S.length;
  const runs: [number, number][] = []; let a0 = -1;
  for (let i = 0; i <= N; i++) { const on = i < N && !!S[i].lake; if (on && a0 < 0) a0 = i; if (!on && a0 >= 0) { runs.push([a0, i - 1]); a0 = -1; } }
  if (!runs.length) return;
  const beacons: THREE.Matrix4[] = [], upQ = new THREE.Quaternion();
  for (const [ra, rb] of runs) {
    const sf = SURFACES[S[ra].surf], yL = S[ra].lakeY ?? S[ra].y, liquid = sf.liquid, plateau = sf.id === 'plateau';
    // Both dynamic levels deform the basin, not the kilometre-wide sea plane. On the ocean world the sea itself
    // is the lake – there the fine sheet lies on the sea plane and is raised by SEA_LIFT, so that no trough shows the plane below.
    const sea = theme.terrain === 'ocean' && liquid === 'water'; if (sea && core) continue; // (the open sea of the next chain is a sheet of its own, fine enough under the pods: ocean.ts)
    const fine = liquid === 'lava' ? !!water?.lava : !!water && !!liquid;
    const refine = fine && water?.level === 2;
    const inner = refine ? 42 : 22;
    const yB = yL + (liquid ? -0.22 : 0.04), y = sea && fine ? (water!.seaY ?? yL - 0.4) + 0.03 : yB;
    for (let i = ra + 6; i <= rb - 6; i += 10) for (const sd of [-1, 1]) {
      const s = S[i], n = S[Math.min(rb, i + 3)], lat = sd * (s.hw - 0.35);
      // inner side of a kink that is tighter than the half width: the edge runs backwards there and the beacons would bunch up
      // in the middle of the basin (Mos Espa plateau) → none where the edge advances at less than a quarter of the centre line
      const ex = n.x + n.rx * sd * (n.hw - 0.35) - (s.x + s.rx * lat), ez = n.z + n.rz * sd * (n.hw - 0.35) - (s.z + s.rz * lat);
      if (ex * s.tx + ez * s.tz < 0.25 * Math.hypot(n.x - s.x, n.z - s.z)) continue;
      beacons.push(new THREE.Matrix4().compose(new THREE.Vector3(s.x + s.rx * lat, yB + (liquid ? 0.1 : 0), s.z + s.rz * lat), upQ, new THREE.Vector3(1, 1, 1)));
    }
    if (sea && !fine) continue; // Aquilaris: the track comes down to sea level – the ocean itself is the lake
    const pos: number[] = [], uv: number[] = [], ind: number[] = [], fade: number[] = [], rim: number[] = [], rimUv: number[] = [], rimInd: number[] = [], lift: number[] = [];
    const tile = sf.tex?.tile ?? 20, COLS = fine ? 2 * (inner + FINE_OUT) + 1 : 9; let rows = 0, acc = 0;
    for (let i = ra; i <= rb; i = i === rb ? rb + 1 : Math.min(rb, i + (fine ? 1 : 2))) {
      const s = S[i], L = sea ? Math.max(s.lakeL ?? 0, SEA_SHEET) : s.lakeL ?? 0, R = sea ? Math.max(s.lakeR ?? 0, SEA_SHEET) : s.lakeR ?? 0, mrg = plateau || sea ? 0 : 9;
      let lats = [-(s.hw + L + mrg), -(s.hw + L * 0.5), -s.hw, -s.hw * 0.5, 0, s.hw * 0.5, s.hw, s.hw + R * 0.5, s.hw + R + mrg];
      if (fine) { // cells of at most 1.6 m to 12 m beyond the road, wider and wider out to the shore; the waves run out at the rim and at both ends
        const half = (ext: number) => { const A = s.hw + Math.min(12, ext), o: number[] = []; for (let k = 1; k <= inner; k++) o.push((A * k) / inner); for (let k = 1; k <= FINE_OUT; k++) o.push(A + (s.hw + ext - A) * ((1.6 ** k - 1) / (1.6 ** FINE_OUT - 1))); return o; };
        lats = [...half(L + mrg).reverse().map(v => -v), 0, ...half(R + mrg)];
        const end = Math.min(1, Math.min(i - ra, rb - i) / FINE_END), along = end * end * (3 - 2 * end);
        for (let c = 0; c < COLS; c++) { const o = Math.max(0, Math.abs(c - (inner + FINE_OUT)) - inner) / FINE_OUT; lift.push(along * (1 - o * o)); }
      }
      // Subdivide between 2 m track samples on Fine, retaining exact shared
      // vertices and rim weights. The field can then lift a one-metre wake.
      if (refine && rows > 0) {
        const base = (rows-1)*COLS;
        for (let c=0; c<COLS; c++) {
          const q = 3*(base+c);
          const x = (pos[q] + s.x + s.rx*lats[c])*0.5, z = (pos[q+2] + s.z + s.rz*lats[c])*0.5;
          pos.push(x,y,z); uv.push(x/tile,z/tile); fade.push(1);
          const weight = lift[base+COLS+c];
          lift[base+COLS+c] = (weight + lift[base+c])*0.5;
          lift.push(weight);
        }
        joinRows(rows++,COLS,ind);
      }
      for (const lat of lats) { const x = s.x + s.rx * lat, z = s.z + s.rz * lat; pos.push(x, y, z); uv.push(x / tile, z / tile); fade.push(1); }
      // Every cell is emitted with BOTH windings: where the shore lies beyond the curve radius (hw + shore > R – common on lakes) the
      // strip folds over itself and its triangles face down; single-sided they were culled and left a hole in the lake / plateau.
      // The basin is level and textured in world space, so the overlapping copies are identical – normals are set to +Y below.
      if (rows > 0) joinRows(rows,COLS,ind);
      if (plateau) { // the mesa edge: a rock face dropping 17 m below the plateau rim on both sides
        acc += 4;
        for (const lat of [lats[0], lats[COLS - 1]]) { const x = s.x + s.rx * lat, z = s.z + s.rz * lat; rim.push(x, y - 0.04, z, x + s.rx * Math.sign(lat) * 2.5, y - 17, z + s.rz * Math.sign(lat) * 2.5); rimUv.push(acc / 18, 0, acc / 18, 17 / 18); }
        if (rows > 0) { const r0 = (rows - 1) * 4, r1 = rows * 4; rimInd.push(r0, r1, r0 + 1, r0 + 1, r1, r1 + 1, r0 + 2, r0 + 3, r1 + 2, r0 + 3, r1 + 3, r1 + 2); }
      }
      rows++;
    }
    if (liquid) dryTunnels(td, y, pos, uv, fade, fine ? lift : null, ind);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    { const nr = new Float32Array(pos.length); for (let k = 1; k < nr.length; k += 3) nr[k] = 1; g.setAttribute('normal', new THREE.Float32BufferAttribute(nr, 3)); }
    g.setAttribute('aFade', new THREE.Float32BufferAttribute(fade, 1)); g.setIndex(ind); disp.push(g);
    if (fine) g.setAttribute('aSwell', new THREE.Float32BufferAttribute(lift, 1));
    let mat: THREE.Material;
    if (liquid === 'lava' && lavaSet) { const lm = lavaSeaMaterial(lavaSet, water?.lava, core); lm.name = 'melt'; disp.push(lm); mat = lm; }
    else if (liquid) {
      const fx: WaterFx | undefined = water ? { swell: sea ? 1 : LIQUIDS[liquid]?.calm ?? 0.7, sim: water.look, displace: fine, lift: sea ? SEA_LIFT : 0 } : undefined;
      const wm = waterMaterial(theme.id, waterDetailTexture(), theme.clouds * 0.35, undefined, LIQUIDS[liquid], fx, core);
      if (sea) wm.polygonOffset = false; // (it lies on the sea plane, which is pushed back)
      disp.push(wm); mat = wm;
    }
    else mat = surfMat.get(S[ra].surf) ?? rockMat;
    const mesh = new THREE.Mesh(g, mat); mesh.receiveShadow = true; group.add(mesh);
    if ((liquid && liquid !== 'lava') || sf.id === 'icelake') { mat.userData.lake = true; glossy.push(mesh); }
    if (rimInd.length) {
      const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(rim, 3)); rg.setAttribute('uv', new THREE.Float32BufferAttribute(rimUv, 2));
      rg.setIndex(rimInd); rg.computeVertexNormals(); disp.push(rg);
      const rm = new THREE.Mesh(rg, rockMat); rm.receiveShadow = true; rm.castShadow = true; group.add(rm);
    }
  }
  if (beacons.length) {
    const body = mergeGeometries([
      new THREE.CylinderGeometry(0.75, 0.95, 0.6, 10).translate(0, 0.25, 0), new THREE.CylinderGeometry(0.09, 0.11, 3.1, 6).translate(0, 2.05, 0),
      new THREE.TorusGeometry(0.52, 0.07, 6, 14).rotateX(Math.PI / 2).translate(0, 0.62, 0), new THREE.CylinderGeometry(0.22, 0.22, 0.16, 8).translate(0, 3.3, 0),
    ].map(x => x.toNonIndexed()))!;
    const lamp = new THREE.SphereGeometry(0.3, 10, 8).translate(0, 3.66, 0);
    const lampMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(theme.barrierColor).multiplyScalar(1.7) });
    disp.push(body, lamp, lampMat);
    for (const [geo, m] of [[body, metalMat], [lamp, lampMat]] as const) { const im = new THREE.InstancedMesh(geo, m, beacons.length); beacons.forEach((mm, i) => im.setMatrixAt(i, mm)); im.castShadow = false; im.layers.enable(MIRROR_LAYER); group.add(im); }
  }
}

function buildCaveForkPylons(td: TrackData, group: THREE.Group, rockMat: THREE.Material, metalMat: THREE.Material, theme: ThemeDef, disp: { dispose: () => void }[]) {
  const caveBranches = td.paths.filter(p => p.isCave);
  if (!caveBranches.length) return;
  const S = td.main.samples, N = S.length, upV = new THREE.Vector3(0, 1, 0);
  const rocks: THREE.BufferGeometry[] = [], frames: THREE.BufferGeometry[] = [], glows: THREE.BufferGeometry[] = [];
  for (const br of caveBranches) {
    const bs = br.samples, nB = bs.length;
    // Place the split septum right where the branch edge first clears the main road edge (safely outside both collision envelopes!)
    for (const isStart of [true, false]) {
      const bi = isStart ? Math.min(nB - 1, 20) : Math.max(0, nB - 21);
      const bq = bs[bi];
      const mi = td.main.closed ? (((isStart ? br.mainFrom + 28 : br.mainTo - 28) % N) + N) % N : Math.max(0, Math.min(N - 1, isStart ? br.mainFrom + 28 : br.mainTo - 28));
      const mq = S[mi];
      const eMainX = mq.x + mq.rx * br.side * (mq.hw + 2.2), eMainZ = mq.z + mq.rz * br.side * (mq.hw + 2.2);
      const eBrX = bq.x - bq.rx * br.side * (bq.hw + 2.2), eBrZ = bq.z - bq.rz * br.side * (bq.hw + 2.2);
      const px = (eMainX + eBrX) * 0.5, pz = (eMainZ + eBrZ) * 0.5;
      // Ensure safe clearance from both roadways
      if (Math.hypot(px - mq.x, pz - mq.z) < mq.hw + 1.8 || Math.hypot(px - bq.x, pz - bq.z) < bq.hw + 1.8) continue;
      const py = Math.min(mq.y - br.side * mq.hw * mq.bank, bq.y), h = Math.max(20, (mq.roof || 22) + 2);
      const yaw = Math.atan2(mq.tx, mq.tz) + (isStart ? 0 : Math.PI);
      const q = new THREE.Quaternion().setFromAxisAngle(upV, yaw);
      const col = new THREE.CylinderGeometry(2.4, 3.3, h + 4, 9, 5);
      const cp = col.attributes.position as THREE.BufferAttribute;
      for (let k = 0; k < cp.count; k++) { const x = cp.getX(k), y = cp.getY(k), z = cp.getZ(k); const f = 0.85 + 0.35 * vnoise(x * 0.4 + y * 0.2, z * 0.4); cp.setXYZ(k, x * f, y, z * f * 1.45); }
      col.computeVertexNormals();
      col.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(px, py + h * 0.5 - 1.5, pz), q, new THREE.Vector3(1, 1, 1)));
      rocks.push(col.toNonIndexed()); col.dispose();
      if (isStart) {
        // Futuristic illuminated split-chevron guide sign pointing into BOTH left & right cave tubes!
        const m = new THREE.Matrix4().compose(new THREE.Vector3(px, py + 4.4, pz), q, new THREE.Vector3(1, 1, 1));
        frames.push(new THREE.BoxGeometry(3.8, 2.2, 0.5).translate(0, 0, -3.4).applyMatrix4(m));
        for (const sd of [-1, 1]) {
          glows.push(new THREE.BoxGeometry(1.15, 0.28, 0.16).rotateZ(sd * 0.55).translate(sd * 0.95, 0.32, -3.7).applyMatrix4(m));
          glows.push(new THREE.BoxGeometry(1.15, 0.28, 0.16).rotateZ(-sd * 0.55).translate(sd * 0.95, -0.32, -3.7).applyMatrix4(m));
        }
      }
    }
  }
  const addM = (list: THREE.BufferGeometry[], m: THREE.Material, cast: boolean) => {
    if (!list.length) return;
    const g = mergeGeometries(list.map(x => x.index ? x.toNonIndexed() : x))!; list.forEach(x => x.dispose());
    const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; group.add(o); disp.push(g);
  };
  addM(rocks, rockMat, true); addM(frames, metalMat, false);
  if (glows.length) { const gm = new THREE.MeshBasicMaterial({ color: new THREE.Color(theme.barrierColor).multiplyScalar(1.65) }); disp.push(gm); addM(glows, gm, false); }
}

/** A dripstone, one unit high on a foot of one unit, tip up: rings of growth, a waist here and there, a slight lean (until 2026-12-27 a cone with six sides). */
function dripstone(sides: number, rows: number): THREE.BufferGeometry {
  const g = new THREE.LatheGeometry(Array.from({ length: rows + 1 }, (_, j) => { const t = j / rows; return new THREE.Vector2(t > 0.999 ? 0.001 : (1 - t) ** 0.78 * (0.94 + 0.1 * Math.sin(t * 21) + 0.05 * Math.sin(t * 47 + 1)) + 0.035, t - 0.5); }), sides), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), t = y + 0.5, a = Math.atan2(z, x), k = 1 + (0.13 * Math.sin(a * 2 + 0.7 + t * 2.3) + 0.08 * Math.sin(a * 3 - 1.1 - t * 4)) * (1 - t * 0.5); p.setXYZ(i, x * k + 0.3 * t * t, y, z * k - 0.16 * t * t); } return g;
}
/** Session 20: vault profile points at equal arc length (wall and crown quads get a similar size – needed for the cave union below) */
/** How far the wall of a cave bulges at the point (x, h) of the unit arc: the same noise `buildTunnel` lays its rings with, for what is fixed to that wall. */
function caveSwell(i: number, x: number, h: number): number {
  const amp = 2.6, at = (a: number) => { const raw = (vnoise(i * 0.2, a * 0.5) - 0.5) * amp, top = TUN_ARC[a][1]; return top > 0.5 ? Math.max(-0.35, raw + 0.35 * amp * top) : raw; };
  // (the wall runs straight from one point of the arc to the next, and so does its bulge)
  let best = 9, out = 0; for (let a = 0; a < TUN_SEG; a++) { const [u0, v0] = TUN_ARC[a], du = TUN_ARC[a + 1][0] - u0, dv = TUN_ARC[a + 1][1] - v0, t = Math.max(0, Math.min(1, ((x - u0) * du + (h - v0) * dv) / (du * du + dv * dv))), e = Math.hypot(u0 + du * t - x, v0 + dv * t - h); if (e < best) { best = e; out = at(a) + (at(a + 1) - at(a)) * t; } } return out;
}

/** Brightness of the baked lamp light inside tunnels: rock colour × lamp colour × CAVE_LIGHT × aLit (aLit ≈ 1 beside a lamp or a
 *  glow vein, up to 3 at the roof right above a lamp). [dark world, bright world] – see `caveGain` in `buildWorld`. */
const CAVE_LIGHT = [1.5, 0.12];
/** 2026-12-05 – the work lamps of a mine on Oovo IV (sodium yellow: the one warm light on the prison moon) */
const MINE_LAMP = '#ffb060';
interface CaveRock {
  lit: THREE.Material; flatMat: THREE.Material | null; flat(): THREE.Material;
  gallery?: THREE.Material; /** its lamps are old and burn low */ tired?: boolean; /** the rock of built tunnels where it differs from that of the caves */ built?: THREE.Material;
  /** 2026-12-05 – Oovo IV: a cave (the ore cavern of the main road, the gallery of a Nebenstrecke) is a MINE in the moon's rock, not a
   *  station tube. `lit` = its rock inside (lit by its work lamps like the caves of the other worlds; double-sided: floors, end walls),
   *  `vault` = the same for the vault, seen from INSIDE only, `hull` = the back of the vault: the moon's unlit rock, seen from outside
   *  only (where the spoil ridge leaves a gap – two tubes meet under it – no lamp-lit rock shows in the dark landscape), `top` = the
   *  rock of the spoil ridge over it (seen from above only: from inside it must not show), `out` = the same rock, double-sided, for
   *  its head walls, `glow` = its lamps and guide strips. With it a cave has steel arches every 24 m, no dripstones and no deck. */
  mine?: { lit: THREE.Material; vault: THREE.Material; hull: THREE.Material; top: THREE.Material; out: THREE.Material; glow: THREE.Material };
}

function buildTunnel(
  td: TrackData, path: Path, group: THREE.Group, mat: THREE.Material, rock: CaveRock, roadMat: THREE.Material, ribMat: THREE.Material,
  disp: { dispose: () => void }[], theme: ThemeDef, seaY: number, heightAt: (x: number, z: number) => number, builds: BuildingSet, geoQ: number,
  /** next chain: a sea tube is glass from the sill to the spine, and one looks far into the sea (render/seaView.ts) */ sight: boolean,
) {
  // Four tunnel kinds (Sample.tun). Cross-section = superellipse (`tunnelArc`, nearly vertical walls), half width Wd = hw + 3.4 m:
  //  1 standard  – vaulted shell + terrain-seated earth berm + DRIVABLE DECK on top (PodState.upper) with glowing edge lines,
  //  2 sea tube  – Aquilaris caisson with panoramic underwater ocean windows (caustics, light shafts, fish schools),
  //  3 cave      – ONE continuous cavern: chambers (road widens, vault rises) joined by low necks; branch tubes are merged with the
  //                main cavern by a boolean union of the shells (Session 20) – rock shelf floors, stalagmites, stalactites, glow veins,
  //  4 underpass – cut-and-cover underpass tunnel beneath an elevated crossing viaduct bridge (portal frames, ribs, lamps, grounded side berms).
  const S = path.samples; const n = S.length, floatWorld = theme.terrain === 'ocean', earthy = theme.terrain === 'canyon';
  const runs: [number, number][] = []; let a0 = -1;
  for (let i = 0; i < n; i++) { const on = S[i].roof > 0; if (on && a0 < 0) a0 = i; if ((!on || i === n - 1) && a0 >= 0) { const b0 = on ? i : i - 1; if (b0 - a0 >= 5) runs.push([a0, b0]); a0 = -1; } }
  if (!runs.length) return;
  type Buf = { pos: number[]; uv: number[]; ind: number[]; lit?: number[] };
  const mk = (lit = false): Buf => (lit ? { pos: [], uv: [], ind: [], lit: [] } : { pos: [], uv: [], ind: [] });
  // (the buffers of the rock INSIDE the tube carry the baked lamp light `lit` – one value per vertex, see `litAt`)
  const shell = mk(true), caveShell = mk(true), caveEnd = mk(true), deck = mk(), berm = mk(), caveBerm = mk(), crust = mk(), steel = mk(), glowB = mk(), caveFloor = mk(true), veinB = mk(), ridge = mk(), ridgeHead = mk(); const winInd: number[] = [], /** the steel spine that the panes of a sea tube hang on */ spineInd: number[] = [];
  const mine = rock.mine, mineLamps: THREE.Matrix4[] = []; let lids: ReturnType<typeof wallLid> | null = null;
  // (a mine only) is another piece of road within `margin` metres of a point? "Other" = another path – the branch tubes of a cavern
  // aside, they lie in the same rock – or this path more than 180 m further along. The spoil ridge must not lie on it.
  let roadNear: ((x: number, z: number, i: number, margin: number) => boolean) | null = null;
  if ((mine && S.some(q => q.roof > 0 && q.tun === 3)) || earthy) {
    const cell = 64, grid = new Map<number, [Sample, Path, number][]>(), key = (cx: number, cz: number) => cx * 100003 + cz;
    for (const p2 of td.paths) if (!p2.isCave) for (let j = 0; j < p2.samples.length; j += 2) { const q = p2.samples[j], k = key(Math.floor(q.x / cell), Math.floor(q.z / cell)); let a = grid.get(k); if (!a) { a = []; grid.set(k, a); } a.push([q, p2, j]); }
    roadNear = (x, z, i, margin) => {
      const cx = Math.floor(x / cell), cz = Math.floor(z / cell);
      for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) for (const [q, p2, j] of grid.get(key(cx + dx, cz + dz)) ?? []) {
        if (p2 === path && Math.abs(j - i) < 90) continue;
        if (Math.hypot(q.x - x, q.z - z) < q.hw + margin) return true;
      }
      return false;
    };
  }
  const station = theme.id === 'oovo' && sight, cut = station && path === td.main ? aisleCut(td) : null; // (the prison moon: blocks of the station with side aisles stand where the hills of spoil were, courses/moonHall.ts)
  const segA = TUN_SEG, DECK = TUNNEL_DECK; const lamps: THREE.Matrix4[] = [], ribs: THREE.BufferGeometry[] = [], tites: THREE.Matrix4[] = [], mouths: { s: Sample; R: number; H: number }[] = [];
  const winSeg: boolean[] = []; for (let a = 0; a < segA; a++) { const my = (TUN_ARC[a][1] + TUN_ARC[a + 1][1]) / 2, mx = Math.abs(TUN_ARC[a][0] + TUN_ARC[a + 1][0]) / 2; winSeg.push(my > 0.2 && my < 0.95 && mx > 0.36); }
  // (2026-12-19 – the glass dome of a long sea tube, `TrackDef.seaTube.dome`: where the roof stands higher than at the portal of its tube,
  // the whole vault is glass down to the window sill – all but a steel spine along the crown, where the lamps hang)
  const domeSeg: boolean[] = []; for (let a = 0; a < segA; a++) { const my = (TUN_ARC[a][1] + TUN_ARC[a + 1][1]) / 2, mx = Math.abs(TUN_ARC[a][0] + TUN_ARC[a + 1][0]) / 2; domeSeg.push(my > 0.2 && mx > 0.12); }
  const upV = new THREE.Vector3(0, 1, 0), flipQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI);
  const put = (b: Buf, s: Sample, lat: number, up: number, u: number, v: number, lit = 0) => { b.pos.push(s.x + s.rx * lat, s.y + s.ramp - lat * s.bank + up, s.z + s.rz * lat); b.uv.push(u, v); if (b.lit) b.lit.push(lit); };
  const strip = (b: Buf, r0: number, r1: number, cols: number) => { for (let a = 0; a < cols; a++) b.ind.push(r0 + a, r0 + a + 1, r1 + a, r0 + a + 1, r1 + a + 1, r1 + a); };
  // ribs / portal frames are tubes swept along the superellipse vault profile, with legs reaching below the road edge
  const arch = (s: Sample, R: number, tube: number, H: number) => {
    const SEG = 40, RAD = 7, pos: number[] = [], uv: number[] = [], ind: number[] = [];
    const ring = (cx: number, cy: number, nx: number, ny: number) => { for (let j = 0; j <= RAD; j++) { const th = Math.PI * 2 * j / RAD, c = Math.cos(th) * tube; pos.push(cx + nx * c, cy + ny * c, Math.sin(th) * tube); uv.push(j / RAD, pos.length / 90); } };
    ring(R, -3.8, 1, 0);
    for (let k = 0; k <= SEG; k++) {
      const ang = Math.PI * k / SEG, [ax, ay] = tunnelArc(ang), [bx, by] = tunnelArc(Math.min(Math.PI, ang + 0.012)), [zx, zy] = tunnelArc(Math.max(0, ang - 0.012));
      let tx2 = (bx - zx) * R, ty2 = (by - zy) * H; const tl = Math.hypot(tx2, ty2) || 1; tx2 /= tl; ty2 /= tl;
      ring(ax * R, ay * H, ty2, -tx2);
    }
    ring(-R, -3.8, -1, 0);
    const W1 = RAD + 1; for (let k = 0; k < SEG + 2; k++) for (let j = 0; j < RAD; j++) { const a = k * W1 + j, b = a + W1; ind.push(a, b, a + 1, b, b + 1, a + 1); }
    for (let k = 1; k < pos.length; k += 3) pos[k] += pos[k - 1] * s.bank;
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); rg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); rg.setIndex(ind); rg.computeVertexNormals();
    rg.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(s.x, s.y + s.ramp + 1.5, s.z), new THREE.Quaternion().setFromAxisAngle(upV, Math.atan2(s.tx, s.tz)), new THREE.Vector3(1, 1, 1)));
    const out = rg.toNonIndexed(); rg.dispose(); return out;
  };
  const ownRib = kitPart(`rippe_${td.def.id}`), sheared = new THREE.Matrix4(); // (roots on blocks of limestone instead of a steel hoop, urwald.py)
  for (const { idx, offset } of galleryGuides(theme.id, path)) {
    const s = S[idx];
    if (ownRib) { const m = new THREE.Mesh(ownRib.geometry, builds.solid); m.name = 'Tunnelrippe'; m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; m.matrix.compose(new THREE.Vector3(s.x, s.y + s.ramp + 1.5, s.z), new THREE.Quaternion().setFromAxisAngle(upV, Math.atan2(s.tx, s.tz)), new THREE.Vector3(1, 1, 1)).multiply(sheared.set(1, 0, 0, 0, s.bank, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1)).scale(new THREE.Vector3((offset + 0.9) / 34, (s.roof - 0.4) / 26, 1)); group.add(m); continue; }
    ribs.push(arch(s, offset + 0.33, 0.61, s.roof - 0.95));
  }
  const bermFootUp = (s: Sample, lat: number) => {
    if (floatWorld) return -6;
    const wx = s.x + s.rx * lat, wz = s.z + s.rz * lat, roadAtLat = s.y + s.ramp - lat * s.bank;
    return Math.max(-34, Math.min(-5, heightAt(wx, wz) - roadAtLat - 4.5));
  };
  /** how far the flank of a tunnel may reach on side `sd`: it stops short of a road that runs beside it. That of the first gorge of Boonta, and the
   *  head wall at its mouth, lay 20 m across the Erzgang (found 2026-12-29 with aufweg.js) */
  const flank = (s: Sample, i: number, sd: number, dw: number, fw: number) => { let to = fw; if (earthy && roadNear) while (to > dw + 0.6 && roadNear(s.x + s.rx * sd * to, s.z + s.rz * sd * to, i, 1.6)) to -= 0.5; return to; };
  const BERM_N = 8; // cave berms are tessellated across so the union below can cut them cleanly around a branch tube
  const RIDGE_T = [1, 0.8, 0.6, 0.42, 0.26, 0.12, 0]; // the spoil ridge over a mine: the columns of one flank, from its foot (1) to the edge of the crown (0)

  for (const [ra, rb] of runs) {
    const kind = S[ra].tun ?? 1, sea = kind === 2, cave = kind === 3, underP = kind === 4;
    const hasDeck = !sea && !underP && !path.isCave, mineRun = cave && !!mine;
    const amp = cave ? 2.6 : (sea || underP || td.def.id === 'frost' || station) ? 0 : 1.3; // (plates lie flat, see polarLining.ts)
    const sh = cave ? caveShell : shell, bm = cave ? caveBerm : berm, step = cave ? 1 : 2;
    // Light that the tube's own lamps and glow veins throw on a point of its cross-section (`lat` m beside the centre line, `up` m
    // above the road of sample i) – baked per vertex, `caveMaterial` turns it into rock colour × lamp colour.
    //  halo: the bright patch of rock around each roof lamp (6 m),
    //  wash: the broad light of the lamps on walls and floor (38 m; the lamps hang every 12 samples, so it pools only gently),
    //  vein: the glow veins along both feet of a cave's walls (line sources: they fall off with the distance, not its square).
    // A cave reads by its bright roof patches and wall feet with darker rock between; a built tunnel has no veins and more wash.
    // 2026-12-05 – a mine: the rough vault stays 0.6 m under the crown of the spoil ridge that lies on it (`caveMaterial` is double-sided:
    // where the vault rose through the ridge, lamp-lit rock showed on top of it). The most a point of the vault may be pushed out:
    const crownMax = (H: number, top: number) => (mineRun ? (H + DECK - 0.6) / top - H : Infinity);
    const LAMP_DROP = cave ? 0.9 : 0.45;
    const lanterns = timbered(td, path, ra) ? lanternsOf(S, ra, rb) : null;
    const litAt = (i: number, lat: number, up: number) => {
      if (lanterns) { let near = 0, far = 0; for (const l of lanterns) { const dz = S[l.i].s - S[i].s, d2 = (lat - l.lat) ** 2 + (up - l.up) ** 2 + dz * dz; near += 1 / (1 + d2 / 22); far += 1 / (1 + d2 / 420); } return Math.min(3, 1.9 * near + 0.5 * far); }
      const s = S[i], k0 = ra + Math.floor((i - ra) / 12) * 12; let halo = 0, wash = 0, vein = 0;
      for (let li = k0 - 12; li <= k0 + 24; li += 12) {
        if (li < ra || li > rb) continue;
        const q = S[li], dz = q.s - s.s, dy = q.roof - LAMP_DROP - up, d2 = lat * lat + dy * dy + dz * dz;
        halo += 1 / (1 + d2 / 36); wash += 1 / (1 + d2 / 1444);
      }
      if (cave) for (const sd of [-1, 1]) { if (sd < 0 ? s.openL : s.openR) continue; vein += 1 / (1 + Math.hypot(lat - sd * (s.hw + 0.75), up - 0.5) / 6); }
      return Math.min(3, 1.5 * halo + (cave ? 0.34 : 0.5) * wash + 0.9 * vein);
    };
    // 2026-12-05 – the spoil ridge of a mine, half width per side and sample: a tunnel's berm plus 10 … 26 m by a slow noise – shortened
    // in steps of 4 m until none of four points on the flank comes within 8 m of another road, and never more than 2 m per sample
    // wider than its neighbour (no step in the flank where a road comes close).
    const ridgeW: Float32Array[] = [];
    if (mineRun) for (const sd of [-1, 1]) {
      const w = new Float32Array(rb - ra + 1);
      for (let i = ra; i <= rb; i++) {
        const s = S[i], dw = Math.max(s.hw + 1.5, s.hw + TUNNEL_SHOULDER - 1.5), endF = sstep(0, 14, Math.min(i - ra, rb - i));
        let fw = dw + 12 + (s.roof + DECK) * 0.5 + endF * (10 + 16 * vnoise(i * 0.045 + sd * 3.3, 1.7));
        const hit = (v: number) => !!roadNear && [1, 0.75, 0.5, 0.3].some(t => { const lat = sd * (dw + (v - dw) * t); return roadNear!(s.x + s.rx * lat, s.z + s.rz * lat, i, 8); });
        while (fw > dw + 5 && hit(fw)) fw -= 4;
        w[i - ra] = fw;
      }
      for (let k = 1; k < w.length; k++) w[k] = Math.min(w[k], w[k - 1] + 2);
      for (let k = w.length - 2; k >= 0; k--) w[k] = Math.min(w[k], w[k + 1] + 2);
      ridgeW.push(w);
    }
    const holes = underP ? skylightsOf(td, path, ra, rb) : [], timber = timbered(td, path, ra), under = underP ? (lids ??= wallLid(td)) : null, crossed = !!under && Array.from({ length: Math.ceil((rb - ra) / 6) + 1 }, (_, c) => Math.min(rb, ra + c * 6)).some(i => under(td.paths.indexOf(path), i, S[i], HOOD_SIDE)), bays = deepRuns(td, path).filter(([a, b]) => a < rb && b > ra), hood = holes.length || crossed ? 24 : 1 /* (a road above it: the hood gives way there, two points across would not) */; let from = ra; // (Boonta-Kessel: where a passage has fallen in)
    // In the desert both flanks of a tunnel are rock that weathers in beds, `cragFlanks` below. They were ONE slope of forty metres each with a picture
    // of stone drawn over it: from the side ways that pass beside a tunnel it filled half the view (found 2026-12-29).
    // A side way with a cave of its own gets a closed skin of rock where the plain tube was: beside another road the hood is so narrow that one sees it.
    const skinned = path.id !== 0 && !path.isCave && bays.length > 0; let pSkin = -1;
    const pit = cave && path.id === 0 && bays.length ? dolineOf(td) : null, PIT = 24, PITS = 34; let pWide = -1; // (the roof of the great cave has come down there, courses/doline.ts)
    const cragged = (!cave || skinned) && !sea && !mineRun && earthy && (theme.id === 'desert' || theme.id === 'mesa') && (hasDeck || underP);
    let pRing = -1, pDeck = -1, pBerm = -1, pSteel = -1, pGlow = -1, pUnder = false, pDome = false;
    let pFloorL = -1, pFloorR = -1, pVeinL = -1, pVeinR = -1, vAcc = 0, last = ra;
    for (let i = ra; i <= rb; i = i === rb ? rb + 1 : Math.min(rb, i + step)) {
      const s = S[i];
      const H = s.roof - 1.5, Wd = s.hw + TUNNEL_SHOULDER, D = s.roof + DECK;
      // Underwater windows open wherever the window crown lies safely beneath the ocean surface!
      const under = sea && s.y + s.roof * 0.88 < seaY - 0.4;
      const dome = sea && s.roof > S[ra].roof + 1;
      vAcc += (i - last) * 2 / Math.max(24, s.hw * 1.4); last = i;
      // Positive-biased noise near the crown so rock roughness adds grandeur upward and never lowers headroom!
      const noise = (a: number) => {
        if (!amp) return 0;
        const raw = (vnoise(i * 0.2, a * 0.5) - 0.5) * amp, top = TUN_ARC[a][1];
        return top > 0.5 ? Math.min(Math.max(-0.35, raw + 0.35 * amp * top), crownMax(H, top)) : raw;
      };
      const ring = sh.pos.length / 3, vPer = (2 * H + 1.6 * Wd) / 15;
      for (let a = 0; a <= segA; a++) {
        const [ax, ay] = TUN_ARC[a], nz = noise(a);
        const yBase = a === 0 || a === segA ? -2.2 : 1.5; // tuck shell base 2.2 m below road edge so walls never gap on hills!
        put(sh, s, ax * (Wd + nz), ay * (H + nz) + yBase, s.s / 15, a / segA * vPer, litAt(i, ax * (Wd + nz), ay * (H + nz) + yBase));
      }
      if (skinned) { const r = crust.pos.length / 3; for (let a = 0; a <= segA; a++) put(crust, s, TUN_ARC[a][0] * (Wd + SKIN), a === 0 || a === segA ? -2.2 : 1.5 + TUN_ARC[a][1] * (H + SKIN), s.s / 18, a / segA * vPer * 0.83); if (pSkin >= 0) strip(crust, pSkin, r, segA); pSkin = r; }
      const before = from; from = i;
      if (pRing >= 0) for (let a = 0; a < segA; a++) {
        if (cut && !cave && cut.open(before, i, a)) continue; // (bars stand there)
        if (holes.length && openAt(holes, before, i, (TUN_ARC[a][0] + TUN_ARC[a + 1][0]) / 2 * Wd)) continue;
        // (a cave with bays is wider than the tube: only the crown stays, and only where a hole in its roof has to be closed off)
        if (bays.some(([u, v]) => before >= u && i <= v) && (Math.min(TUN_ARC[a][1], TUN_ARC[a + 1][1]) < 0.9 || !holes.some(h => Math.abs((before + i) / 2 - h.i) < h.along * 1.12 + 3))) continue;
        const p0 = pRing + a, p1 = ring + a;
        (pUnder && under && (winSeg[a] || ((sight || (pDome && dome)) && domeSeg[a])) ? winInd : sight && pUnder && under && TUN_ARC[a][1] > 0.6 ? spineInd : sh.ind).push(p0, p0 + 1, p1, p1, p0 + 1, p1 + 1);
      }
      if (path.isCave && cave && (i === ra || i === rb)) {
        // End wall of a branch tube: a disc divided into RINGS rings (planar texture coordinates: lateral, height). The union below cuts
        // it exactly along the vault of the main cavern, what stays is the part in the rock. Until 2026-11-22 it was ONE fan of large
        // triangles, kept whole as soon as one corner lay in the rock – it stood in the fork as a flat slab.
        const RINGS = 6, c = caveEnd.pos.length / 3, hc = H * 0.45, nA = segA + 1; put(caveEnd, s, 0, hc, 0, hc / 15, litAt(i, 0, hc));
        for (let r = 1; r <= RINGS; r++) for (let a = 0; a <= segA; a++) {
          const [ax, ay] = TUN_ARC[a], nz = noise(a), f = r / RINGS, lat = ax * (Wd + nz) * f, hh = hc + (ay * (H + nz) + (a === 0 || a === segA ? -2.2 : 1.5) - hc) * f;
          put(caveEnd, s, lat, hh, lat / 15, hh / 15, litAt(i, lat, hh));
        }
        const v = (r: number, a: number) => c + 1 + (r - 1) * nA + a % nA;
        for (let a = 0; a <= segA; a++) { // (a = segA closes the disc along the floor: last point of a ring → its first)
          caveEnd.ind.push(c, v(1, a), v(1, a + 1));
          for (let r = 1; r < RINGS; r++) caveEnd.ind.push(v(r, a), v(r + 1, a), v(r + 1, a + 1), v(r, a), v(r + 1, a + 1), v(r, a + 1));
        }
      }
      pRing = ring; pUnder = under; pDome = dome;

      if (cave) {
        // rock shelf between the road edge and the cave wall (rises 1.4 m, hides the embankment), stalagmites and a glowing vein per side
        const addSideFloor = (sd: number, open: boolean, prev: number) => {
          if (open) return -1;
          const r0 = caveFloor.pos.length / 3, COLS = 4;
          const lIn = sd * (s.hw - 0.15), lOut = sd * (Wd + 1.8);
          for (let c = 0; c < COLS; c++) {
            const f = c / (COLS - 1), lat = lIn + (lOut - lIn) * f;
            const shelf = f === 0 ? 0.1 : f === COLS - 1 ? 1.4 : 0.35 * f + (vnoise(i * 0.22 + sd * 5, c * 1.3) - 0.42) * 1.1 * Math.sin(f * Math.PI);
            put(caveFloor, s, lat, shelf, f * 0.5, s.s / 14, litAt(i, lat, shelf));
          }
          if (prev >= 0) for (let c = 0; c < COLS - 1; c++) {
            const a = prev + c, b = r0 + c;
            if (sd > 0) caveFloor.ind.push(a, a + 1, b, a + 1, b + 1, b); else caveFloor.ind.push(a, b, a + 1, a + 1, b, b + 1);
          }
          if (!mineRun && !bays.length && i > ra + 4 && i < rb - 4 && h2(i, sd > 0 ? 31 : 37) > 0.62) {
            const lat = sd * (s.hw + 1.5 + h2(i, sd > 0 ? 41 : 43) * 1.2);
            const len = 1.4 + h2(i, 27) * 2.6, rr = 0.4 + h2(i, 29) * 0.5;
            tites.push(new THREE.Matrix4().compose(new THREE.Vector3(s.x + s.rx * lat, s.y + s.ramp - lat * s.bank + len * 0.45 - 0.1, s.z + s.rz * lat), new THREE.Quaternion(), new THREE.Vector3(rr, len, rr)));
          }
          return r0;
        };
        if (!bays.length) { pFloorL = addSideFloor(-1, s.openL, pFloorL); pFloorR = addSideFloor(1, s.openR, pFloorR); } // (a cave from Blender brings its own foot, and nobody lays strings of light in it)
        const addVein = (sd: number, open: boolean, prev: number) => {
          if (open) return -1;
          const rv = veinB.pos.length / 3, vl = sd * (s.hw + 0.75 + Math.sin(i * 0.17 + sd) * 0.3);
          const vw = theme.id === 'lava' ? 0.42 : 0.2; put(veinB, s, vl - vw, 0.5, 0, s.s); put(veinB, s, vl + vw, 0.5, 1, s.s);
          if (prev >= 0) veinB.ind.push(prev, prev + 1, rv, prev + 1, rv + 1, rv);
          return rv;
        };
        if (!bays.length) { pVeinL = addVein(-1, s.openL, pVeinL); pVeinR = addVein(1, s.openR, pVeinR); }
      }

      if (sea) { // heavy marine steel caisson around underwater tunnel
        const dw = Wd + 11, r = steel.pos.length / 3;
        put(steel, s, -dw, -9, 0, s.s / 12); put(steel, s, -dw, D, 0.3, s.s / 12); put(steel, s, dw, D, 0.7, s.s / 12); put(steel, s, dw, -9, 1, s.s / 12);
        if (pSteel >= 0) strip(steel, pSteel, r, 3); pSteel = r;
      } else if (mineRun) {
        // 2026-12-05 – a mine has no deck: over it lies a ridge of spoil, ONE sheet of rock from foot to foot. Its crown is level and as
        // high as the deck of a standard tunnel (a pod that gets up there flies on it: PodState.upper); the flanks are rough and reach
        // the ground `ridgeW` metres beside the centre line. At both ends the ridge has the outline of a tunnel's berm – the head wall
        // of the portal is built for it. A branch tube of the cavern has a ridge of its own (it leaves the flank of the cavern's ridge:
        // without one it lay beside it as a naked tube of lamp-lit rock); the union below cuts both ridges where they run into a tube.
        const dw = Math.max(s.hw + 1.5, Wd - 1.5), endF = sstep(0, 14, Math.min(i - ra, rb - i)), r = ridge.pos.length / 3;
        for (const sd of [-1, 1]) {
          const fw = ridgeW[sd < 0 ? 0 : 1][i - ra], yF = bermFootUp(s, sd * fw);
          for (let c = 0; c < RIDGE_T.length; c++) {
            const t = RIDGE_T[sd < 0 ? c : RIDGE_T.length - 1 - c], lat = sd * (dw + (fw - dw) * t);
            put(ridge, s, lat, D + (yF - D) * t + endF * Math.sin(Math.PI * t) * (vnoise(i * 0.19 + sd * 9.1, t * 6.3) - 0.42) * 7, s.s / 18, lat / 18);
          }
          if (sd < 0) put(ridge, s, 0, D, s.s / 18, 0);
        }
        if (pBerm >= 0) strip(ridge, pBerm, r, 2 * RIDGE_T.length);
        pBerm = r;
      } else if (hasDeck) { // drivable top deck + deep terrain-grounded earth berm + glowing deck guidelines
        const dw = Math.max(s.hw + 1.5, Wd - 1.5), fw = dw + 12 + D * 0.5, r = deck.pos.length / 3;
        // (in the desert the top of a tunnel is the hill itself, not a strip of the old road: a grid of dark plates lay on the rock there)
        put(deck, s, -dw, D, earthy ? s.s / 18 : 0, earthy ? -dw / 18 : vAcc); put(deck, s, dw, D, earthy ? s.s / 18 : 1, earthy ? dw / 18 : vAcc);
        if (pDeck >= 0 && !(pit && before >= pit.i - PIT && i <= pit.i + PIT)) strip(deck, pDeck, r, 1); pDeck = r;
        if (pit && Math.abs(i - pit.i) <= PIT) {
          const w = deck.pos.length / 3; for (let c = 0; c <= PITS; c++) { const lat = dw * (2 * c / PITS - 1); put(deck, s, lat, D, earthy ? s.s / 18 : c / PITS, earthy ? lat / 18 : vAcc); }
          if (pWide >= 0) for (let c = 0; c < PITS; c++) if (!overHole(pit, (before + i) / 2, dw * ((2 * c + 1) / PITS - 1))) deck.ind.push(pWide + c, pWide + c + 1, w + c, pWide + c + 1, w + c + 1, w + c); pWide = w;
        }
        const rb2 = bm.pos.length / 3, NB = cave ? BERM_N : 1;
        for (const sd of [-1, 1]) {
          const to = flank(s, i, sd, dw, fw), yF = bermFootUp(s, sd * to);
          for (let c = 0; c <= NB; c++) { const f = c / NB; put(bm, s, sd * (dw + (to - dw) * f), D + (yF - D) * f, s.s / 18, 1.4 * (1 - f)); }
        }
        if (pBerm >= 0 && !cragged) for (let side = 0; side < 2; side++) for (let c = 0; c < NB; c++) {
          if (cut && !cave && cut.block(before, i, side ? 1 : -1)) continue;
          const a = pBerm + side * (NB + 1) + c, b = rb2 + side * (NB + 1) + c;
          if (side === 0) bm.ind.push(a, b, a + 1, a + 1, b, b + 1); else bm.ind.push(a, a + 1, b, a + 1, b + 1, b);
        }
        pBerm = rb2;
        const rg2 = glowB.pos.length / 3;
        for (const sd of [-1, 1]) { put(glowB, s, sd * (s.hw - 0.9), D + 0.08, 0, s.s); put(glowB, s, sd * (s.hw - 0.5), D + 0.08, 1, s.s); }
        if (pGlow >= 0) for (const a of [0, 2]) glowB.ind.push(pGlow + a, pGlow + a + 1, rg2 + a, pGlow + a + 1, rg2 + a + 1, rg2 + a); pGlow = rg2;
      } else if (underP) { // sleek protective rock/concrete hood over bridge-underpass tunnel (stays well below bridge soffit!)
        const dw = Wd + 1.2, fw = dw + 10 + D * 0.4, r = berm.pos.length / 3;
        const cap = (lids ??= wallLid(td))(td.paths.indexOf(path), i, s, HOOD_SIDE), low = (lat: number, y: number) => underLid(cap, s, lat, y), yFL = low(-fw, bermFootUp(s, -fw)), yFR = low(fw, bermFootUp(s, fw));
        put(berm, s, -fw, yFL, s.s / 18, 0); for (let c = 0; c <= hood; c++) { const lat = dw * (2 * c / hood - 1); put(berm, s, lat, low(lat, D), s.s / 18, 1.2 + 1.2 * c / hood); } put(berm, s, fw, yFR, s.s / 18, 3.6);
        if (pBerm >= 0) for (let c = 0; c < hood + 2; c++) { if (cragged && (c === 0 || c === hood + 1)) continue; if (holes.length && c > 0 && c <= hood && openAt(holes, before, i, dw * ((2 * c - 1) / hood - 1))) continue; const a = pBerm + c, b = r + c; berm.ind.push(a, a + 1, b, a + 1, b + 1, b); }
        pBerm = r;
      }

      const every = sea ? 6 : 12;
      if ((i - ra) % every === 0) {
        if ((i - ra) % 12 === 0 && !timber) (mineRun ? mineLamps : lamps).push(new THREE.Matrix4().compose(new THREE.Vector3(s.x, s.y + s.ramp + s.roof - (cave ? 0.9 : 0.45), s.z), new THREE.Quaternion().setFromAxisAngle(upV, Math.atan2(s.tx, s.tz)), new THREE.Vector3(1, 1, 1)));
        if (!cave && !timber && theme.id !== 'desert' && theme.id !== 'mesa') ribs.push(arch(s, Wd - 0.15, sea ? 0.32 : 0.38, H - 0.15));
        else if (mineRun && i > ra + 3 && i < rb - 3) ribs.push(arch(s, Wd - 0.9, 0.5, H - 0.9)); // steel arches hold the roof of a mine
      }
      if (cave && !mineRun && !bays.length && i > ra + 2 && i < rb - 2 && i % 2 === 0) { // ceiling stalactites (not in a cave from Blender, its roof is higher) (tips always >= 22 m above the road)
        const a = Math.round((0.24 + h2(i, 5) * 0.52) * segA), len = 1.3 + h2(i, 9) * 3.0, rr = 0.38 + h2(i, 3) * 0.58, nz = noise(a);
        const lat = TUN_ARC[a][0] * (Wd + nz), up = TUN_ARC[a][1] * (H + nz) + 1.6;
        if (up - len > 22) tites.push(new THREE.Matrix4().compose(new THREE.Vector3(s.x + s.rx * lat, s.y + s.ramp - lat * s.bank + up - len / 2, s.z + s.rz * lat), flipQ, new THREE.Vector3(rr, len, rr)));
      }
    }
    if (cragged) for (const sd of [-1, 1]) {
      const fine = (geoQ >= 3 ? 0.75 : geoQ === 2 ? 1.2 : 2.4) * (rb - ra > 400 ? 1.7 : 1), sub = Math.max(1, Math.round(2 / fine)), seed = ra * 0.31 + path.id * 7 + sd * 3.3, near = (i: number) => {
        const s = S[i], Wd = s.hw + TUNNEL_SHOULDER, D = s.roof + DECK; if (hasDeck) { const dw = Math.max(s.hw + 1.5, Wd - 1.5), to = flank(s, i, sd, dw, dw + 12 + D * 0.5); return [dw, D, to, bermFootUp(s, sd * to)]; }
        const dw = Wd + 1.2, fw = dw + 10 + D * 0.4, cap = (lids ??= wallLid(td))(td.paths.indexOf(path), i, s, HOOD_SIDE); return [dw, underLid(cap, s, sd * dw, D), fw, underLid(cap, s, sd * fw, bermFootUp(s, sd * fw))];
      };
      const T = Math.max(6, Math.ceil(Math.hypot(near(ra)[2] - near(ra)[0], near(ra)[1] - near(ra)[3]) / fine)), first = berm.pos.length / 3; let a = near(ra), n = 0;
      for (let i = ra; i < rb; i++) {
        const b = near(i + 1), A = S[i], B = S[i + 1];
        for (let k = 0; k < (i === rb - 1 ? sub + 1 : sub); k++, n++) {
          const f = k / sub, m = (p: number, q: number) => p + (q - p) * f, [dw, D, to, foot] = a.map((v, c) => m(v, b[c])), run = m(A.s, B.s), rx = m(A.rx, B.rx), rz = m(A.rz, B.rz), base = m(A.y + A.ramp, B.y + B.ramp), bank = m(A.bank, B.bank), L = Math.max(1, Math.hypot(to - dw, D - foot)), out = (D - foot) / L, up = (to - dw) / L, ends = Math.min(1, (run - S[ra].s) / 3, (S[rb].s - run) / 3);
          for (let c = 0; c <= T; c++) {
            // (the relief goes into the slope, never out of it: roads pass close by. Beds are level, whatever the slope does)
            const v = c / T, lat = dw + (to - dw) * v, y = D + (foot - D) * v, d = Math.max(Math.min(0.25, crag(run, base + y, seed, 2.3) - 3.7), -Math.max(0, lat - m(A.hw, B.hw) - TUNNEL_SHOULDER - 1.4) / Math.max(0.2, out)) /* (never into the passage: beside another road the hood is thin) */ * Math.max(0, ends) * Math.min(1, v / 0.06, (1 - v) / 0.05), q = sd * (lat + out * d), h = y + up * d;
            berm.pos.push(m(A.x, B.x) + rx * q, base - q * bank + h, m(A.z, B.z) + rz * q); berm.uv.push(run / 18, (v * L + d * 0.6) / 18);
          }
          if (n) for (let c = 0; c < T; c++) { const p = first + (n - 1) * (T + 1) + c, q = p + T + 1; if (sd > 0) berm.ind.push(p, p + 1, q, p + 1, q + 1, q); else berm.ind.push(p, q, p + 1, p + 1, q, q + 1); }
        }
        a = b;
      }
    }
    // Portal arch frames + grounded headwalls (skipped on underground cave-branch junctions which open directly into the main cave!)
    if (!path.isCave) for (const e of [ra, rb]) {
      const s = S[e], H = s.roof - 1.5, Wd = s.hw + TUNNEL_SHOULDER, D = s.roof + DECK;
      const dw = sea ? Wd + 11 : Math.max(s.hw + 1.5, Wd - 1.2), fw = sea ? dw : dw + (underP ? 10 + D * 0.4 : 12 + D * 0.5);
      mouths.push({ s, R: Wd + 0.9, H: H + 1.1 }); const wide = sea ? [fw, fw] : [flank(s, e, -1, dw, fw), flank(s, e, 1, dw, fw)];
      const b = sea ? steel : mineRun ? ridgeHead : berm, r0 = b.pos.length / 3;
      for (let a = 0; a <= segA; a++) {
        const [ax, ay] = TUN_ARC[a];
        const raw = amp ? (vnoise(e * 0.2, a * 0.5) - 0.5) * amp : 0, nz = ay > 0.5 ? Math.min(Math.max(-0.35, raw + 0.35 * amp * ay), crownMax(H, ay)) : raw;
        const ix = ax * (Wd + nz);
        put(b, s, ix, ay * (H + nz) + (a === 0 || a === segA ? -2.2 : 1.5), ax * 0.4 + 0.5, ay * 0.5);
        const t = Math.min(1, ay / 0.62), fs = wide[ax < 0 ? 0 : 1], ox = ay < 0.62 ? Math.sign(ax) * (fs + (dw - fs) * t) : Math.max(-dw, Math.min(dw, ix));
        const fy = sea ? -9 : bermFootUp(s, ox), oy = fy + (D - fy) * t;
        put(b, s, ox, oy, ox / 40 + 0.5, oy / 30 + 0.3);
      }
      for (let a = 0; a < segA; a++) { const k = r0 + a * 2; b.ind.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
      // In the desert this head wall is rock that broke off where the road was cut into it, not a flat trapeze: beds, joints and blocks, up to
      // four metres deep, thin at the frame and at the outline. On a tunnel with a road on top nothing stands higher than that road.
      if (!sea && (theme.id === 'desert' || theme.id === 'mesa' || theme.id === 'ice')) {
        const fine = geoQ >= 3 ? 7 : geoQ === 2 ? 4 : 2, A = segA * fine, T = geoQ >= 3 ? 26 : geoQ === 2 ? 14 : 7, out = e === ra ? -1 : 1, seed = e * 0.37 + path.id * 11, q0 = b.pos.length / 3, high = s.y + s.ramp;
        for (let i = 0; i <= A; i++) {
          const g = i / fine, i0 = Math.min(segA - 1, Math.floor(g)), w = g - i0, ax = TUN_ARC[i0][0] * (1 - w) + TUN_ARC[i0 + 1][0] * w, ay = TUN_ARC[i0][1] * (1 - w) + TUN_ARC[i0 + 1][1] * w, ix = ax * (Wd + 0.7), iy = ay * (H + 0.7) + (i === 0 || i === A ? -2.2 : 1.5 * Math.min(1, ay * 6));
          const t = Math.min(1, ay / 0.62), fs = wide[ax < 0 ? 0 : 1], ox = ay < 0.62 ? Math.sign(ax || 1) * (fs + (dw - fs) * t) : Math.max(-dw, Math.min(dw, ix)), fy = bermFootUp(s, ox), oy = fy + (D - fy) * t;
          for (let c = 0; c <= T; c++) {
            const v = c / T, lat = ix + (ox - ix) * v, up = iy + (oy - iy) * v, edge = Math.min(1, v / 0.22) * Math.min(1, (1 - v) / 0.1 + 0.12), d = out * Math.max(0.06, crag(lat, high + up, seed, 2.1) * edge) ;
            put(b, s, lat, up + (hasDeck ? Math.min(0, D - 0.1 - up) : 0), lat / 14, up / 14); const n = b.pos.length; b.pos[n - 3] += s.tx * d; b.pos[n - 1] += s.tz * d;
          }
        }
        for (let i = 0; i < A; i++) for (let c = 0; c < T; c++) { const k = q0 + i * (T + 1) + c, m = k + T + 1; if (out < 0) b.ind.push(k, k + 1, m, k + 1, m + 1, m); else b.ind.push(k, m, k + 1, k + 1, m, m + 1); }
      }
    }
  }

  // the frames round the mouths, in the language of the planet (buildings/pieces.ts); tunnels of one size share their stones
  { const made = new Map<string, THREE.Mesh[]>(), turn = new THREE.Matrix4(), bank = new THREE.Matrix4(), own = kitPart(`portal_${td.def.id}`); // (Ando Prime: a collar of its own per course, hochland.py)
    for (const { s, R, H } of mouths) {
      if (own) { bank.set(1, 0, 0, 0, s.bank, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1); const m = new THREE.Mesh(own.geometry, builds.solid); m.name = 'Tunnelportal'; m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; m.matrix.compose(new THREE.Vector3(s.x, s.y + s.ramp + 1.5, s.z), new THREE.Quaternion().setFromAxisAngle(upV, Math.atan2(s.tx, s.tz)), new THREE.Vector3(1, 1, 1)).multiply(bank).scale(new THREE.Vector3(R / 34, H / 26, 1)); group.add(m); continue; }
      const key = `${R.toFixed(1)}|${H.toFixed(1)}`; let set = made.get(key);
      if (!set) { const p = buildMouth({ theme: theme.id, at: t => { const [ax, ay] = tunnelArc(Math.PI * t); return [ax * R, ay * H]; }, foot: -3.8, dice: dice(960 + mouths.length), q: pieceQuality(geoQ) }); set = [new THREE.Mesh(p.solid, builds.solid)]; disp.push(p.solid); if (p.cloth) { set.push(new THREE.Mesh(p.cloth, builds.cloth)); disp.push(p.cloth); } made.set(key, set); }
      bank.set(1, 0, 0, 0, s.bank, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1); turn.compose(new THREE.Vector3(s.x, s.y + s.ramp + 1.5, s.z), new THREE.Quaternion().setFromAxisAngle(upV, Math.atan2(s.tx, s.tz)), new THREE.Vector3(1, 1, 1)).multiply(bank);
      for (const m of set) { const c = new THREE.Mesh(m.geometry, m.material); c.name = 'Tunnelportal'; c.castShadow = c.receiveShadow = true; c.matrixAutoUpdate = false; c.matrix.copy(turn); group.add(c); }
    } }

  // ---- Session 20: boolean union of the cave tubes of all paths (main cavern + branch tubes) ----
  // A triangle of this path's cave shell is dropped when ALL its corners lie inside another path's cave tube → the walls open exactly
  // where two tubes meet, with no hole to the outside (everything on the union's surface is kept). The earth berm above the main
  // cavern is cut more generously (ANY corner inside the slightly enlarged branch tube), otherwise it would slice through the branch.
  const others = td.paths.filter(p2 => p2 !== path).map(p2 => p2.samples.filter(q => q.roof > 0 && q.tun === 3)).filter(l => l.length);
  const cull = (b: Buf, m: number, all: boolean) => {
    if (!others.length || !b.ind.length) return;
    const st = new Uint8Array(b.pos.length / 3), keep: number[] = [];
    const ins = (v: number) => { if (!st[v]) { const x = b.pos[v * 3], y = b.pos[v * 3 + 1], z = b.pos[v * 3 + 2]; st[v] = others.some(L => insideCave(L, x, y, z, m)) ? 2 : 1; } return st[v] === 2; };
    for (let t = 0; t < b.ind.length; t += 3) {
      const a = ins(b.ind[t]), c = ins(b.ind[t + 1]), d = ins(b.ind[t + 2]);
      if (all ? (a && c && d) : (a || c || d)) continue;
      keep.push(b.ind[t], b.ind[t + 1], b.ind[t + 2]);
    }
    b.ind = keep;
  };
  // The walls are cut along the line where the two caves meet, see caveCut.ts. A side passage ends at the wall the great hall really has: its rock
  // stands up to 8 m off the plain tube, and cut to the tube the passage left a slit to the outside (2026-12-31, issue #48).
  const rooms = path.isCave ? hallRooms(td) : [], twigs = td.paths.filter(p2 => p2 !== path && p2.isCave).map(p2 => p2.samples.filter(q => q.roof > 0 && q.tun === 3)).filter(l => l.length);
  // Between the open ends one closed wall stands between the two, see caveWall.ts: nothing is cut there, wall and ledge keep to their side of it.
  const divide = rooms.length ? dividesOf(td).find(d => d.path === path) : undefined;
  /** true: this goes, false: this stays, null: cut to the line where the two rooms meet */
  const rule = (x: number, y: number, z: number): boolean | null => { const q = divide && zoneOf(divide, x, z); return !q ? null : q.zone === 'wall' ? false : q.zone === 'hall' || (q.u > 2 && y < q.s.y + q.s.ramp + 15) ? true : null; };
  if (divide) for (const b of [caveShell, caveFloor]) for (let v = 0; v < b.pos.length; v += 3) { const w = backOff(divide, b.pos[v], b.pos[v + 1], b.pos[v + 2]); if (!w) continue; b.pos[v] += w.s.rx * path.side * w.by; b.pos[v + 2] += w.s.rz * path.side * w.by; }
  const tidy = (b: Buf, m: number, r: number, plain: boolean) => { if (others.length && b.ind.length) cutClean(b, (x, y, z) => rule(x, y, z) ?? ((rooms.length ? rooms.some(q => q(x, y, z, m)) || twigs.some(L => insideCave(L, x, y, z, m)) : false) || ((plain || !rooms.length) && others.some(L => insideCave(L, x, y, z, m)))), r); };
  const pillars = mk(true); if (divide) for (const p of pillarsOf(divide)) { const rows = pillarRings(p, path.side), at0 = pillars.pos.length / 3, n0 = rows[0].length; for (const ring of rows) for (const [i, [x, y, z, up]] of ring.entries()) { pillars.pos.push(x, y, z); pillars.uv.push(i / 14, up / 14); pillars.lit!.push(1.05); } for (let k = 0; k + 1 < rows.length; k++) for (let i = 0; i + 1 < n0; i++) { const a = at0 + k * n0 + i, b = a + n0; pillars.ind.push(a, b, a + 1, a + 1, b, b + 1); } }
  tidy(caveShell, 1.2, 1.3, false); cull(caveBerm, -2.5, false); cull(ridge, -2.5, false); cull(caveFloor, 0.4, true);
  if (divide) { const P = caveFloor.pos, gone = (v: number) => { const q = zoneOf(divide, P[v * 3], P[v * 3 + 2]); return !!q && (q.zone === 'hall' || (q.zone === 'open' && q.u > 0)); }, keep: number[] = []; for (let t = 0; t + 2 < caveFloor.ind.length; t += 3) if (![0, 1, 2].some(e => gone(caveFloor.ind[t + e]))) keep.push(caveFloor.ind[t], caveFloor.ind[t + 1], caveFloor.ind[t + 2]); caveFloor.ind = keep; } // (the ledge goes with its wall)
  tidy(caveEnd, 0.5, 1.2, true); // (0.5 m: the wall keeps a small lip inside the cavern – the shell there is noisy. An end wall goes wherever either of the two says "inside")

  // ---- wedge floor between the main road edge and the inner edge of a branch road (the area both paths leave open at a fork / reunion) ----
  const wedge = divide && theme.id === 'ice' ? mk(true) : caveFloor; // (packed snow between two roads of ice: dark rock looked like a ditch there)
  if (path.isCave) {
    const M = td.main.samples, nm = M.length, sd = path.side;
    for (const dir of [1, -1]) {
      let prev = -1;
      for (let k = 0; k < Math.min(70, n >> 1); k++) {
        const s = S[dir > 0 ? k : n - 1 - k];
        const ex = s.x - s.rx * sd * s.hw, ez = s.z - s.rz * sd * s.hw, ey = s.y + s.ramp + sd * s.hw * s.bank; // inner edge of the branch road
        let bq = M[0], bd = 1e12;
        for (let j = (dir > 0 ? path.mainFrom : path.mainTo) - 70; j <= (dir > 0 ? path.mainFrom : path.mainTo) + 70; j++) { const q = M[((j % nm) + nm) % nm]; const d = (q.x - ex) ** 2 + (q.z - ez) ** 2; if (d < bd) { bd = d; bq = q; } }
        const gapW = ((ex - bq.x) * bq.rx + (ez - bq.z) * bq.rz) * sd - bq.hw;
        if (gapW < 0.2) { prev = -1; continue; }
        if (gapW > 12) break;
        const mx = bq.x + bq.rx * sd * (bq.hw - 0.4), mz = bq.z + bq.rz * sd * (bq.hw - 0.4), my = bq.y + bq.ramp - sd * (bq.hw - 0.4) * bq.bank;
        const bx = ex + s.rx * sd * 0.4, bz = ez + s.rz * sd * 0.4, r0 = wedge.pos.length / 3;
        for (let c = 0; c < 4; c++) { const f = c / 3; wedge.pos.push(mx + (bx - mx) * f, my + (ey - my) * f - 0.1 - Math.sin(f * Math.PI) * (divide ? 0.04 : 0.35), mz + (bz - mz) * f); wedge.uv.push(f * gapW / 14, s.s / 14); wedge.lit!.push(0.85); }
        if (prev >= 0) for (let c = 0; c < 3; c++) { const a = prev + c, b = r0 + c; wedge.ind.push(a, a + 1, b, a + 1, b + 1, b, a, b, a + 1, a + 1, b, b + 1); }
        prev = r0;
      }
    }
  }

  const geo = (b: Buf, ind = b.ind) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2)); if (b.lit) g.setAttribute('aLit', new THREE.Float32BufferAttribute(b.lit, 1)); g.setIndex(ind); g.computeVertexNormals(); disp.push(g); return g; };
  const add = (g: THREE.BufferGeometry, m: THREE.Material, cast = false) => { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; group.add(o); return o; };
  const m2 = (mat as THREE.MeshStandardMaterial).clone(); m2.side = THREE.DoubleSide; disp.push(m2); // rock seen from OUTSIDE (berms, headwalls)
  const sg = geo(shell); if (shell.ind.length || winInd.length) add(sg, rock.built ?? rock.lit, true);
  const inRock = mine?.lit ?? (path.alt === 'mine' ? rock.gallery : undefined) ?? rock.lit;
  if (caveShell.ind.length) { const g = geo(caveShell); add(g, mine?.vault ?? inRock, true); if (mine) add(g, mine.hull); }
  if (pillars.ind.length) add(geo(pillars), inRock, true).name = 'Trennpfeiler';
  if (caveEnd.ind.length) add(geo(caveEnd), inRock, true);
  if (caveFloor.ind.length) add(geo(caveFloor), inRock, false);
  if (wedge !== caveFloor && wedge.ind.length) { const snow = packedSnow(); disp.push(snow); add(geo(wedge), snow, false).name = 'Schneekeil'; }
  if (ridge.ind.length && mine) add(geo(ridge), mine.top, true);
  if (ridgeHead.ind.length && mine) add(geo(ridgeHead), mine.out, true);
  if (winInd.length) { const wg = new THREE.BufferGeometry(); wg.setAttribute('position', sg.attributes.position); wg.setAttribute('uv', sg.attributes.uv); wg.setIndex(winInd); if (sight) seaWays(wg, S, TUNNEL_SHOULDER); const wm = sight ? seaView(seaY) : oceanWindowMaterial(seaY); add(wg, wm as unknown as THREE.Material); disp.push(wg, wm as unknown as { dispose: () => void }); }
  if (spineInd.length) { const g = new THREE.BufferGeometry(); for (const k of ['position', 'uv', 'normal']) if (sg.attributes[k]) g.setAttribute(k, sg.attributes[k]); g.setIndex(spineInd); if (!g.attributes.normal) g.computeVertexNormals(); add(g, ribMat).name = 'Glasröhrensteg'; disp.push(g); }
  if (deck.ind.length) add(geo(deck), earthy ? m2 : roadMat);
  if (berm.ind.length) add(geo(berm), m2, true);
  if (caveBerm.ind.length) add(geo(caveBerm), m2, true);
  if (crust.ind.length) { const outside = (mat as THREE.MeshStandardMaterial).clone(); outside.side = THREE.BackSide; outside.name = 'cliffOutside'; disp.push(outside); add(geo(crust), outside, true); } // (seen from outside only: from inside it would stand in front of the deeper bays)
  if (steel.ind.length) { const sm = (ribMat as THREE.MeshStandardMaterial).clone(); sm.side = THREE.DoubleSide; disp.push(sm); add(geo(steel), sm, true); }
  const lm = new THREE.MeshBasicMaterial({ color: station ? new THREE.Color('#a9bcba').multiplyScalar(0.9) : new THREE.Color(theme.barrierColor).multiplyScalar(1.5), side: THREE.DoubleSide }); disp.push(lm);
  const foot = (theme.id === 'lava' || earthy) && builds ? footLamps(new THREE.Color(earthy ? '#ffb46a' : theme.barrierColor)) : station ? new THREE.MeshBasicMaterial({ color: new THREE.Color('#d8321c').multiplyScalar(0.62), side: THREE.DoubleSide }) /* (a dull red line: this far and no further) */ : lm; if (foot !== lm) disp.push(foot); // (2026-12-29: two yellow lines made a street of every gallery in the rock)
  if (glowB.ind.length) add(geo(glowB), foot);
  if (veinB.ind.length) { const seam = theme.id === 'lava' ? footCracks() : null; if (seam) disp.push(seam); add(geo(veinB), seam ?? mine?.glow ?? lm); }
  if (ribs.length) { const rg = mergeGeometries(ribs)!; ribs.forEach(x => x.dispose()); const rm = new THREE.Mesh(rg, ribMat); rm.receiveShadow = true; group.add(rm); disp.push(rg); }
  const lg = new THREE.BoxGeometry(1.3, 0.28, 3.4); disp.push(lg);
  if (lamps.length && path.alt === 'mine' && rock.tired) {
    // an abandoned mine: small lamps in cages hang from the crown, every third is dead, the others burn low and yellow (they keep the name the lights of the race look for)
    const bar = (w: number, h: number, d: number, x: number, y: number, z: number) => new THREE.BoxGeometry(w, h, d).translate(x, y, z), hood = mergeGeometries([bar(1.05, 0.12, 0.62, 0, 0.1, 0), bar(0.07, 0.9, 0.07, 0, 0.6, 0), bar(0.8, 0.05, 0.05, 0, -0.42, 0), ...[-0.4, 0, 0.4].flatMap(x => [-0.24, 0.24].map(z => bar(0.04, 0.5, 0.04, x, -0.18, z)))])!, bulb = new THREE.CapsuleGeometry(0.13, 0.5, 4, 10).rotateZ(Math.PI / 2).translate(0, -0.16, 0), warm = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.1, 0.98, 0.32) }); disp.push(hood, bulb, warm);
    const lit = lamps.filter((_, i) => i % 3 !== 1), a = new THREE.InstancedMesh(hood, ribMat, lamps.length), b = new THREE.InstancedMesh(bulb, warm, lit.length); lamps.forEach((mm, i) => a.setMatrixAt(i, mm)); lit.forEach((mm, i) => b.setMatrixAt(i, mm)); a.name = 'Grubenlampe'; b.name = theme.id === 'oovo' ? 'vaultLamp' : 'mineLamp'; if (theme.id === 'oovo') b.userData.light = '#ffe2c2'; /* (the lamps of a race take their colour from this name: orange in a mine, white in a station) */ group.add(a, b);
  } else if (lamps.length) { const im = new THREE.InstancedMesh(lg, lm, lamps.length); im.name = 'vaultLamp'; if (station) im.userData.light = '#bccdcc'; lamps.forEach((mm, i) => im.setMatrixAt(i, mm)); group.add(im); }
  if (mineLamps.length && mine) { const im = new THREE.InstancedMesh(lg, mine.glow, mineLamps.length); im.name = theme.id === 'oovo' ? 'vaultLamp' : 'mineLamp'; if (theme.id === 'oovo') im.userData.light = '#ffe2c2'; /* (asked for in raceLights.ts, which knows two names only) */ /* (the lamps of a race take their colour from this name: orange in a mine, white in a station) */ mineLamps.forEach((mm, i) => im.setMatrixAt(i, mm)); group.add(im); }
  if (tites.length) { const tg = dripstone(geoQ >= 2 ? 13 : 7, geoQ >= 2 ? 11 : 5); disp.push(tg); const im = new THREE.InstancedMesh(tg, rock.flat(), tites.length); tites.forEach((mm, i) => im.setMatrixAt(i, mm)); im.receiveShadow = true; group.add(im); }
}

/** Start and finish. What the race knows of them stands here: the beam over the road and the line. The buildings come from buildings/
 *  (plan step 2G), one language per planet. */
function addStartArea(td: TrackData, group: THREE.Group, theme: ThemeDef, gfx: GfxSettings, skins: BuildingSet, disp: { dispose: () => void }[], rng: () => number, dOff = 0, heightAt: (x: number, z: number) => number = () => -20): StartArea[] {
  const S = td.main.samples, areas: StartArea[] = [];
  const mkGate = (idx: number, finish: boolean) => {
    const s = S[idx], yaw = Math.atan2(s.tx, s.tz);
    (td.overheads ??= []).push({ idx, y0: s.y + 15.8, y1: s.y + 21.3, half: 1.7 }); // the beam with its lights is solid
    const area = new StartArea({ theme: theme.id, front: onTatooine(td) ? { boonta: -2.5, mosespa: -4.3, dunepass: -2.3 }[td.def.id] : undefined, skins, hw: s.hw, x: s.x, y: s.y, z: s.z, yaw, heightAt, finish, seed: 4711 + idx, geometry: gfx.geometry, detail: gfx.detail });
    group.add(area.group); disp.push(area); areas.push(area);
    for (let i = 0; i < 4200; i++) rng(); // (the crowd of the old stands drew this often: everything placed after it keeps its place)
    const g = new THREE.Group(); g.position.set(s.x, s.y, s.z); g.rotation.y = yaw; group.add(g);

    // Checkered start/finish line raised cleanly above road crown + displacement (zero Z-fighting!)
    const c = document.createElement('canvas'); c.width = 512; c.height = 64; const ctx = c.getContext('2d')!;
    for (let x = 0; x < 32; x++) for (let y = 0; y < 4; y++) { ctx.fillStyle = (x + y) % 2 ? '#121214' : '#f2efe8'; ctx.fillRect(x * 16, y * 16, 16, 16); }
    ctx.fillStyle = theme.barrierColor; ctx.fillRect(0, 0, 512, 4); ctx.fillRect(0, 60, 512, 4);
    const ct = new THREE.CanvasTexture(c); ct.colorSpace = THREE.SRGBColorSpace; ct.anisotropy = 8;
    const lineMat = new THREE.MeshStandardMaterial({ map: ct, roughness: 0.58, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    // Road-crown & bank conforming checkered start/finish banner (flush from edge to edge, zero floating corners!)
    const lineGeo = new THREE.PlaneGeometry(s.hw * 1.92, 3.6, 14, 2); lineGeo.rotateX(-Math.PI / 2);
    const sPrev = S[Math.max(0, idx - 1)], sNext = S[Math.min(S.length - 1, idx + 1)];
    const slopeZ = (sNext.y - sPrev.y) / Math.max(2, Math.hypot(sNext.x - sPrev.x, sNext.z - sPrev.z));
    const lp = lineGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < lp.count; i++) {
      const lx = lp.getX(i), lz = lp.getZ(i), lat = -lx, e = Math.min(1, Math.abs(lat) / s.hw);
      lp.setY(i, -lat * s.bank + (1 - e * e) * 0.2 + lz * slopeZ + 0.045 + dOff);
    }
    lineGeo.computeVertexNormals();
    disp.push(ct, lineMat, lineGeo);
    const line = new THREE.Mesh(lineGeo, lineMat);
    line.receiveShadow = true; g.add(line);
  };
  mkGate(td.startIdx, false);
  if (!td.main.closed) mkGate(td.finishIdx, true);
  return areas;
}

function rockGeo(detail: number, seed: number, stretch = 1) { return rockGeometry(detail, seed, stretch); }
/** Session 20: blurred height lookup (0..1, wraps) from the height channel (`map.a`) of a texture set – drives the CPU displacement of
 *  the HQ boulders, so the relief of a rock matches the picture on it. `res`² cells ≈ two vertices per cell on a boulder. */

/** A sector of instanced scenery: hidden beyond `view2`, far twin beyond `lod2` (squared distances from the sector centre); shadows
 *  only within the reach of the sun shadows + `pad` (`setShadowReach`). */
interface TallSpot { x: number; z: number; r: number; top: number }
interface DecorCell { mesh: THREE.InstancedMesh; x: number; z: number; view2: number; /** radius of the sector if it throws shadows, else 0 */ pad: number; lod?: THREE.InstancedMesh; lod2?: number }

/** 2026-11-23: the rock rows along natural roads. `borderRocks.ts` says where a rock stands and how big it is; here it gets its shape
 *  and its seat: the base below the lowest drawn ground under it, the top as high above the road edge as the border the physics
 *  knows. A rock that would reach into another stretch of road (forks, hairpins) is made smaller or left out. One InstancedMesh per
 *  shape and 340 m sector with a far twin; the cells are switched with the decor cells (view distance, LOD, shadows near the camera). */
function addLandRim(td: TrackData, gfx: GfxSettings, field: TerrainField, kit: RockKit, mat: THREE.Material, group: THREE.Group, disp: { dispose: () => void }[], faces: Map<Sample, (Float32Array | undefined)[]>, ready: Walls | null = null): Perch[] {
  // (where the wall of a canyon stands close to the road it is the edge: no second row of rock in front of it)
  const plan = field.canyon, built = builtUp(td), close = new Map<Sample, [boolean, boolean]>(); if (plan) td.paths.forEach((p, k) => p.samples.forEach((s, i) => close.set(s, [plan.foot[k][0][i] < 6, plan.foot[k][1][i] < 6])));
  // (nor where another way leaves on a bridge: the rim of the main road lay across it)
  const deck = decksOf(td), overDeck = (s: Sample, side: number) => { const w = side > 0 ? s.wallR : s.wallL, y = s.y + s.ramp; return [1, 6, 12].some(d => { const x = s.x + s.rx * side * (w + d), z = s.z + s.rz * side * (w + d); return deck(x, z, y - 3, y + 9, 1.5); }); };
  const { parts, stones, perches } = landRim({ snowy: !!plan?.alps || !!plan?.glacial, td, land: kit.ground, edgeDist: field.edgeDist, geometry: gfx.geometry, detail: gfx.detail, skip: (s, side) => !!close.get(s)?.[side > 0 ? 1 : 0] || !!built?.(s, side) || overDeck(s, side) }); const walls = plan ? ready ?? canyonWalls({ td, plan, land: kit.ground, ceil: field.ceil, edgeDist: field.edgeDist, cell: terrainCell(gfx.geometry), geometry: gfx.geometry, detail: gfx.detail, faces }) : null; if (walls) { stones.push(...walls.stones); kit.seams.push(...walls.seams); }
  const sand = plan ? wallDrifts({ td, plan, land: kit.ground, edgeDist: field.edgeDist, geometry: gfx.geometry }) : null, drifts = sand?.parts ?? []; if (sand) stones.push(...sand.stones);
  const forms = rockForms(kit.theme, 'stone', kit.quality), rnd = mulberry32(5519 + td.N), q = new THREE.Quaternion(), p = new THREE.Vector3(), sc = new THREE.Vector3();
  mat.name = 'terrain'; disp.push(mat);
  // (a wall comes in pieces of 300 m that are heavy enough to stay on their own)
  for (const g of walls?.parts ?? []) { const m = new THREE.Mesh(g, mat); m.name = 'canyonWall'; m.castShadow = m.receiveShadow = true; group.add(m); disp.push(g); }
  // One mesh per stretch of some 300 m: every single part would be drawn again in the pre-pass and in each step of the shadows.
  const cells = new Map<string, THREE.BufferGeometry[]>(); for (const g of parts) { const c = g.boundingSphere!.center, k = `${Math.round(c.x / 300)},${Math.round(c.z / 300)}`; const l = cells.get(k); if (l) l.push(g); else cells.set(k, [g]); }
  for (const l of cells.values()) { const g = l.length > 1 ? mergeGeometries(l)! : l[0]; if (l.length > 1) l.forEach(q => q.dispose()); g.computeBoundingSphere(); g.computeBoundingBox(); const m = new THREE.Mesh(g, mat); m.name = 'landRim'; m.castShadow = m.receiveShadow = true; group.add(m); disp.push(g); }
  { const cells = new Map<string, THREE.BufferGeometry[]>(); for (const g of drifts) { const c = g.boundingSphere!.center, k = `${Math.round(c.x / 300)},${Math.round(c.z / 300)}`; const l = cells.get(k); if (l) l.push(g); else cells.set(k, [g]); }
    for (const l of cells.values()) { const g = l.length > 1 ? mergeGeometries(l)! : l[0]; if (l.length > 1) l.forEach(q => q.dispose()); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.name = 'wallDrift'; m.receiveShadow = true; group.add(m); disp.push(g); } }
  for (const s of stones) {
    if (deck(s.x, s.z, s.y - s.r, s.y + s.r * 1.2, s.r)) continue;
    const v = kit.variety.pick(s.x, s.z, rnd), head = (v.look & 1) === 1, f = forms[v.look >> 1], sy = s.r * (0.7 + rnd() * 0.5), top = head ? -f.low : f.top;
    kit.spots.stone.push({ form: v.look >> 1, size: s.r, seat: [s.y, 0, 0, 0.25 + s.r * 0.3], matrix: new THREE.Matrix4().compose(p.set(s.x, s.y + sy * (0.62 - top * 0.35) - sy * 0.45, s.z), standing(q, v.yaw, head, (rnd() - 0.5) * 0.7, (rnd() - 0.5) * 0.7), sc.set(s.r, sy, s.r)) });
  }
  return perches;
}
function addBorderRocks(td: TrackData, gfx: GfxSettings, edgeDist: (x: number, z: number) => number, kit: RockKit) {
  const forms = rockForms(kit.theme, 'stone', kit.quality), groundY = kit.ground;
  // (on its head a stone reaches as far, mirrored about its own x axis)
  const rocks = borderRocks(td, (v, ang) => { const k = Math.round((v & 1 ? -ang : ang) / (Math.PI * 2) * REACH_DIRS); return forms[v >> 1].reach[((k % REACH_DIRS) + REACH_DIRS) % REACH_DIRS]; }, kit.variety, hasRiver(td.def.id) ? standsAt(landPlaces(td)) : undefined);
  const keepBack = Math.min(1, gfx.detail), q = new THREE.Quaternion(), pv = new THREE.Vector3(), sv = new THREE.Vector3();
  let n = 0; const perches: Perch[] = [];
  for (const R of rocks) {
    n++;
    if (R.back && ((n * 0.61803398875) % 1) > keepBack) continue; // (the detail setting thins out the rocks behind the row – never the row)
    const f = forms[R.variant >> 1], head = (R.variant & 1) === 1, y1 = head ? -f.low : f.top, S = td.paths[R.path].samples, s = S[Math.min(S.length - 1, Math.round(R.at))];
    const tx = -R.oz, tz = R.ox; // along the border
    // another road behind the rock? (tested on its far half – its near half stands at its own road)
    let k = 0;
    for (const c of [1, 0.6]) {
      const r = R.r * c, x = R.x - R.ox * R.off * (1 - c), z = R.z - R.oz * R.off * (1 - c);
      if (edgeDist(x + R.ox * r * 0.9, z + R.oz * r * 0.9) > 0.6 && edgeDist(x + (R.ox * 0.5 + tx * 0.8) * r, z + (R.oz * 0.5 + tz * 0.8) * r) > 0.6 && edgeDist(x + (R.ox * 0.5 - tx * 0.8) * r, z + (R.oz * 0.5 - tz * 0.8) * r) > 0.6) { k = c; break; }
    }
    if (!k) continue;
    const r = R.r * k, x = R.x - R.ox * R.off * (1 - k), z = R.z - R.oz * R.off * (1 - k);
    const edgeY = s.y + s.ramp - R.side * s.hw * s.bank, topY = edgeY + R.top * (k < 1 ? 0.8 : 1);
    let g = groundY(x, z); for (const [a, b] of [[0.6, 0], [0.3, 0.6], [0.3, -0.6]]) g = Math.min(g, groundY(x + (R.ox * a + tx * b) * r, z + (R.oz * a + tz * b) * r));
    const base = Math.min(g, edgeY - 0.3), cut = head ? -0.26 : -0.2, sy = Math.max(0.62 * r, Math.min(3 * r, (topY - base) / (y1 - cut))); // (the ground cuts it where it is wide, not at its rounded underside)
    // the ground it stands on: the shoulder of the road on one side, the land on the other
    const u = r * 0.85, h0 = Math.max(groundY(x - R.ox * u, z - R.oz * u), edgeY - 0.1), h1 = groundY(x + R.ox * u, z + R.oz * u), ha = groundY(x + tx * u, z + tz * u), hb = groundY(x - tx * u, z - tz * u), so = clampRise((h1 - h0) / (2 * u)), st = clampRise((ha - hb) / (2 * u));
    const rx = so * R.ox + st * tx, rz = so * R.oz + st * tz;
    if (!R.back) perches.push({ path: R.path, at: R.at, side: R.side, x, y: topY, z, r });
    kit.spots.stone.push({ form: R.variant >> 1, size: r, matrix: new THREE.Matrix4().compose(pv.set(x, topY - y1 * sy, z), standing(q, R.yaw, head), sv.set(r, sy, r)), seat: [(h0 + h1) / 2 - rx * x - rz * z, rx, rz, 0.3 + r * 0.16] });
  }
  return perches;
}
const clampRise = (v: number) => Math.max(-1.2, Math.min(1.2, v));
/** does a boulder of radius `r` stand inside one of these buildings? */
const standsAt = (list: readonly { x: number; z: number; r: number }[]) => (x: number, z: number, r: number) => list.some(p => (p.x - x) ** 2 + (p.z - z) ** 2 < (p.r * 0.85 + r * 0.7) ** 2);
const TURN = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), OVER = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI);
/** turned by `yaw`, on its head or not, leaning by `a` and `b` */
const standing = (q: THREE.Quaternion, yaw: number, head: boolean, a = 0, b = 0) => { q.setFromEuler(new THREE.Euler(a, 0, b)).multiply(TURN.setFromAxisAngle(UP, yaw)); return head ? q.multiply(OVER) : q; };
/** What the kit needs to know about the world it stands in, and the stones collected for it. */
interface RockKit { theme: string; /** where a hillside cuts the end of a canyon wall (cliffFace.ts) */ seams: { x: number; z: number }[]; quality: number; variety: Variety; /** height of the DRAWN ground */ ground: (x: number, z: number) => number; spots: Record<Family, RockSpot[]> }
/** The land under a foot of radius `r` as a plane, and a deposit `strip` metres high against it. */
function seatOn(kit: RockKit, x: number, z: number, r: number, strip: number): [number, number, number, number] {
  const g = kit.ground, a = g(x + r, z), b = g(x - r, z), c = g(x, z + r), d = g(x, z - r), rx = clampRise((a - b) / (2 * r)), rz = clampRise((c - d) / (2 * r)); return [(a + b + c + d) / 4 - rx * x - rz * z, rx, rz, strip];
}
/** The colour of what gathers at the foot of a rock: the loose ground of the world. */
const footColor = (theme: ThemeDef) => `#${new THREE.Color(theme.palette.ground[1]).lerp(new THREE.Color(theme.palette.ground[2]), 0.45).getHexString()}`;

/** Debris fans lie on the graded shoulder, not on the (lower) terrain grid.
 * Their own seed keeps all existing props, obstacles and AI paths unchanged. */
function shoulderScree(
  strips: Map<Sample, { w: [number, number] }>, edgeY: (s: Sample, side: number, d: number) => number,
  edgeDist: (x: number, z: number) => number, mat: THREE.Material, group: THREE.Group,
  gfx: GfxSettings, disp: { dispose: () => void }[],
): DecorCell[] {
  const rng = mulberry32(906127);
  const buckets = new Map<string, { x: number; z: number; matrices: THREE.Matrix4[] }>();
  const cell = 214, pad = cell * 0.71;
  for (const [s, strip] of strips) for (const side of [-1, 1]) {
    const width = strip.w[side > 0 ? 1 : 0];
    if (width < 0.91 || s.bridge || s.underpass || s.ramp || s.lake || s.gap || s.roof > 0 || s.openL || s.openR) continue;
    const seam = fbm(s.x * 0.024, s.z * 0.024, 3);
    if (rng() > Math.max(0, seam - 0.28) * Math.min(1.55, gfx.detail)) continue;
    const count = 3 + Math.floor(rng() * 5);
    for (let j = 0; j < count; j++) {
      const d = (0.22 + rng()*0.64)*Math.min(2.78, width);
      const r = Math.min(0.41, d*0.55, (width-d)*0.48) * (0.27 + 0.73*rng());
      const along = (rng() - 0.5)*2.87, lat = side * (s.hw + d);
      const x = s.x + lat*s.rx + along*s.tx, z = s.z + lat*s.rz + along*s.tz;
      if (edgeDist(x,z) < 1.38*r + 0.12) continue;
      const y = Math.min(edgeY(s,side,d), edgeY(s,side,d-r), edgeY(s,side,d+r));
      const cx = Math.floor(x / cell), cz = Math.floor(z / cell), key = `${cx},${cz}`;
      let sector = buckets.get(key);
      if (!sector) { sector = { x: (cx + 0.5)*cell, z: (cz + 0.5)*cell, matrices: [] }; buckets.set(key, sector); }
      const m = new THREE.Matrix4().makeRotationY(rng()*Math.PI*2);
      m.scale(new THREE.Vector3(r, r * (0.49 + rng()*0.72), r * (0.64 + rng()*0.58)));
      sector.matrices.push(m.setPosition(x, y + 0.071*r, z));
    }
  }
  const geo = rockGeometry(0, 97, 0.82); disp.push(geo);
  const cells: DecorCell[] = [];
  for (const { x, z, matrices } of buckets.values()) {
    const mesh = new THREE.InstancedMesh(geo, mat, matrices.length);
    matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.name = 'shoulderScree'; mesh.receiveShadow = true; mesh.computeBoundingSphere(); group.add(mesh);
    cells.push({ mesh, x, z, view2: (pad + 135)**2, pad });
  }
  return cells;
}

/** `place` with `grow` needs no mesh of its own */
const NONE = new THREE.BufferGeometry(), PLAIN = new THREE.MeshStandardMaterial();
function scatterDecor(
  theme: ThemeDef, group: THREE.Group, td: TrackData, heightAt: (x: number, z: number) => number,
  near: (x: number, z: number) => { d: number; s: Sample }, gfx: GfxSettings, disp: { dispose: () => void }[], rng: () => number,
  wallTex: ReturnType<typeof generateTexture>, roadClear: (x: number, z: number, r: number, margin?: number) => boolean, waterY: number,
  /** filled with what stands more than 30 m above the road next to it (table mountains, needles, pylons): the craft of flyers.ts fly round or above it */
  tall: TallSpot[] = [],
  kit?: RockKit,
  /** `roadClear` for what grows (`place`): such a spot is given up again for a story place */ growClear = roadClear, plants: Plants | null = null,
) {
  const det = gfx.detail; const gq = gfx.geometry; const dens = Math.min(2.6, Math.max(1, td.N / 3000) * 1.2);
  const rockMat = surfaceMaterial(wallTex, {
    formation: 'rock', detailKind: detailKindForTheme(theme.id),
    strata: STRATA[theme.id], metres: 5.2, core: gfx.engine === 'next' && surfaceCore(), normalScale: 1.55,
    emissive: theme.id === 'lava' ? '#ff5a10' : '#c87aff',
    emissiveIntensity: theme.id === 'lava' ? 1.35 : 0,
  });
  disp.push(rockMat);
  const decorCells: DecorCell[] = [];
  // Sector-chunked + distance/shadow-culled InstancedMesh placement: skips distant sectors & shadows beyond the shadow box!
  /** Rocks of a family: `count` places in the land, shape and turn by the variety rule, sand at the foot, and rubble around what is big. */
  const rocksOf = (family: Family, count: number, dMin: number, dMax: number, sMin: number, sMax: number, o: { foot?: number; sink?: number; tilt?: number; scaleY?: [number, number]; seed?: number; bank?: boolean; rubble?: number } = {}) => {
    if (!kit) return; const forms: RockForm[] = rockForms(kit.theme, family, kit.quality), random = o.seed === undefined ? rng : mulberry32(o.seed), n = Math.floor(count * det * dens), stone = family === 'stone', foot = o.foot ?? Math.max(...forms.map(f => f.foot)) * 1.04, q = new THREE.Quaternion(), p = new THREE.Vector3(), sc = new THREE.Vector3();
    const kinds = stone ? kit.variety : new Variety(forms.length);
    for (let done = 0, tries = 0; done < n && tries < n * 20; tries++) {
      const s = td.main.samples[Math.floor(random() * td.N)]; if (o.bank && (s.openL || s.openR || s.gap || s.lake || s.roof || s.bridge || s.underpass)) continue;
      const ang = o.bank ? Math.atan2(s.rz, s.rx) + (random() < 0.5 ? 0 : Math.PI) : random() * Math.PI * 2, dist = dMin + Math.pow(random(), 1.5) * (dMax - dMin), x = s.x + Math.cos(ang) * (dist + s.hw), z = s.z + Math.sin(ang) * (dist + s.hw), nn = near(x, z), size = sMin + random() * (sMax - sMin);
      if (nn.d < nn.s.hw + dMin * 0.5 || !roadClear(x, z, size * foot, 2)) continue;
      const fr = Math.min(16, size * foot * 0.55), gy = Math.min(heightAt(x, z), heightAt(x + fr, z), heightAt(x - fr, z), heightAt(x, z + fr), heightAt(x, z - fr)), sy = size * (o.scaleY ? o.scaleY[0] + random() * (o.scaleY[1] - o.scaleY[0]) : 0.85 + random() * 0.3), wx = size * (0.86 + random() * 0.28), tilt = o.tilt ?? 0;
      const { look, yaw } = kinds.pick(x, z, random), form = stone ? look >> 1 : look, head = stone && (look & 1) === 1, f = forms[form], y = gy + (head ? 0.22 : -(o.sink ?? 0.03)) * sy, seat = seatOn(kit, x, z, Math.max(1.5, size * 0.8), Math.min(stone ? 2.4 : family === 'table' ? 9 : 5, 0.3 + size * (stone ? 0.14 : family === 'table' ? 0.06 : 0.16)));
      kit.spots[family].push({ form, size, seat, matrix: new THREE.Matrix4().compose(p.set(x, y, z), standing(q, yaw, head, (random() - 0.5) * tilt, (random() - 0.5) * tilt), sc.set(wx, sy, size * 2 - wx)) });
      const top = y + f.top * sy; if (top > nn.s.y + 30) tall.push({ x, z, r: size * foot, top }); done++;
      // what has broken off lies around the foot, small pieces far more often than big ones
      const pieces = Math.round((o.rubble ?? 0) * Math.min(1.4, det) * (0.6 + random() * 0.8)), unit = family === 'table' ? size * 0.045 : size * 0.13;
      for (let k = 0; k < pieces; k++) {
        const a = random() * Math.PI * 2, d = size * f.foot * (0.82 + Math.pow(random(), 1.7) * 0.5), px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d, r = unit * (0.28 + Math.pow(random(), 2.6) * 1.1), g = heightAt(px, pz); if (!roadClear(px, pz, r * 1.3, 1)) continue;
        const v = kit.variety.pick(px, pz, random); kit.spots.stone.push({ form: v.look >> 1, size: r, seat: seatOn(kit, px, pz, Math.max(1, r), 0.2 + r * 0.2), matrix: new THREE.Matrix4().compose(p.set(px, g + (v.look & 1 ? 0.2 : -0.05) * r, pz), standing(q, v.yaw, (v.look & 1) === 1, (random() - 0.5) * 0.7, (random() - 0.5) * 0.7), sc.set(r, r * (0.7 + random() * 0.5), r)) });
      }
    }
  };
  const place = (geo: THREE.BufferGeometry, mat: THREE.Material, count: number, dMin: number, dMax: number, sMin: number, sMax: number, opts: { seed?: number; bank?: boolean; foot?: number; yOff?: number; tilt?: number; air?: number; shadow?: boolean; scaleY?: [number, number]; colors?: string[]; keepDry?: boolean; view?: number; lod?: { geo: THREE.BufferGeometry; dist: number }; /** plants instead of `geo`: the kinds that may stand here and their scale at size 1 */ grow?: [string, number][]; /** throws the dice and builds nothing */ nothing?: boolean } = {}) => {
    const random = opts.seed === undefined ? rng : mulberry32(opts.seed);
    count = Math.floor(count * det * dens); // Session 18: density follows the (longer) track + 20 % more decoration
    if (count <= 0) { geo.dispose(); opts.lod?.geo.dispose(); return; }
    const built = !opts.grow && !opts.nothing; if (built) geo.computeBoundingBox(); const geoTop = built ? geo.boundingBox!.max.y : 13;
    const SEC = dMax > 900 ? 900 : 340;
    const sectors = new Map<string, { m: THREE.Matrix4[]; c: THREE.Color[]; cx: number; cz: number }>();
    const q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3();
    let placed = 0, tries = 0;
    while (placed < count && tries < count * 20) {
      tries++;
      const s = td.main.samples[Math.floor(random() * td.N)];
      // In a grove, bias planting towards the verge and leave intermittent
      // clearings. Radial scattering alone tends to hide trees behind hills.
      if (opts.bank && (s.openL || s.openR || s.gap || s.lake || s.roof || s.bridge || s.underpass)) continue;
      const ang = opts.bank ? Math.atan2(s.rz,s.rx) + (random()<0.5 ? 0 : Math.PI) : random()*Math.PI*2;
      const dist = dMin + Math.pow(random(), 1.5) * (dMax - dMin);
      const x = s.x + Math.cos(ang) * (dist + s.hw), z = s.z + Math.sin(ang) * (dist + s.hw);
      const nn = near(x, z); const size = sMin + random() * (sMax - sMin);
      if (nn.d < nn.s.hw + dMin * 0.5) continue;
      if (!opts.air && !growClear(x, z, size * (opts.foot ?? 1.4), 2)) continue;
      let gy = opts.air ? nn.s.y + opts.air * (0.5 + random()) : heightAt(x, z);
      if (!opts.air) { const fr = Math.min(16, size * (opts.foot ?? 1.4) * 0.55); gy = Math.min(gy, heightAt(x + fr, z), heightAt(x - fr, z), heightAt(x, z + fr), heightAt(x, z - fr)); } // seat on the lowest point of the footprint
      if (opts.keepDry && !opts.air && gy < waterY + 0.3) continue;
      const y = gy + (opts.yOff ?? 0) * size;
      const sy = opts.scaleY ? opts.scaleY[0] + random() * (opts.scaleY[1] - opts.scaleY[0]) : 1;
      e.set((random() - 0.5) * (opts.tilt ?? 0), random() * Math.PI * 2, (random() - 0.5) * (opts.tilt ?? 0)); q.setFromEuler(e);
      const chunk = (count > 80 || !!opts.lod) && !opts.air;
      const sxI = Math.floor(x / SEC), szI = Math.floor(z / SEC);
      const key = chunk ? `${sxI},${szI}` : 'all';
      let sec = sectors.get(key); if (!sec) { sec = { m: [], c: [], cx: (sxI + 0.5) * SEC, cz: (szI + 0.5) * SEC }; sectors.set(key, sec); }
      if (opts.nothing) { random(); placed++; continue; }
      if (opts.grow) { const t = 0.86 + random() * 0.26, id = plants!.pick(opts.grow.map(g => g[0]), x, z); plants!.plant(id, x, y - 0.1, z, e.y, size * opts.grow.find(g => g[0] === id)![1], sy, [t * 1.03, t, t * 0.96]); }
      else sec.m.push(new THREE.Matrix4().compose(v.set(x, y, z), q, sc.set(size, size * sy, size)));
      if (opts.colors) sec.c.push(new THREE.Color(opts.colors[Math.floor(random() * opts.colors.length)]));
      if (!opts.air) { const top = y + geoTop * size * sy; if (top > nn.s.y + 30) tall.push({ x, z, r: size * (opts.foot ?? 1.4), top }); }
      placed++;
    }
    if (!built) return;
    const cast = opts.shadow ?? (dMin < 40 && sMax >= 2.2);
    const viewD = opts.view ?? (dMax > 900 ? 3400 : Math.min(1350, dMax * 2.1 + 380));
    const pad = SEC * 0.72;
    for (const [k, sec] of sectors) {
      const im = new THREE.InstancedMesh(geo, mat, sec.m.length);
      for (let i = 0; i < sec.m.length; i++) { im.setMatrixAt(i, sec.m[i]); if (sec.c.length) im.setColorAt(i, sec.c[i]); }
      if (geo.name) im.name = geo.name;
      im.castShadow = cast && k === 'all'; im.receiveShadow = true; im.computeBoundingSphere(); group.add(im);
      if (k !== 'all') {
        const cell: DecorCell = { mesh: im, x: sec.cx, z: sec.cz, view2: (viewD + pad) ** 2, pad: cast ? pad : 0 };
        if (opts.lod) { // far-sector LOD twin: identical transforms/colours, ~1/4 of the triangles (it throws the sector's shadow while it stands in)
          const lm = new THREE.InstancedMesh(opts.lod.geo, mat, sec.m.length);
          for (let i = 0; i < sec.m.length; i++) { lm.setMatrixAt(i, sec.m[i]); if (sec.c.length) lm.setColorAt(i, sec.c[i]); }
          lm.receiveShadow = true; lm.visible = false; lm.computeBoundingSphere(); group.add(lm);
          cell.lod = lm; cell.lod2 = (opts.lod.dist + pad) ** 2;
        }
        decorCells.push(cell);
      }
    }
    disp.push(geo); if (opts.lod) disp.push(opts.lod.geo);
  };
  for (const kind of theme.decor) {
    switch (kind) {
      // Rock of the world's own making (rockField.ts, plan step 2B): eight stones, eight towers, four tables, each once per view.
      case 'rocks': rocksOf('stone', 480, 8, 320, 1.5, 7.2, { foot: 1.3, sink: 0.12, tilt: 0.34 }); break;
      case 'lavaRocks': rocksOf('stone', 480, 8, 420, 2, 12.5, { foot: 1.3, sink: 0.14, tilt: 0.34 }); break;
      case 'spires': if (theme.id === 'desert' || theme.id === 'mesa') { rocksOf('tower', 26, 150, 1100, 13, 30, { sink: 0.02, scaleY: [0.9, 1.5], rubble: 16 }); break; } rocksOf('tower', landOfCourse(td.def.id) === 'basalt' ? 12 : landOfCourse(td.def.id) ? 42 : 160, landOfCourse(td.def.id) ? 70 : 40, 920, 8, 22, { sink: 0.02, scaleY: [0.8, 1.35], rubble: 11 }); break; // (a hundred and sixty of them were the skyline of two worlds: between walls a few are enough)
      case 'mesas': rocksOf('table', 64, 170, 2200, 58, 175, { sink: 0.02, scaleY: [0.75, 1.4], rubble: 14 }); break;
      // Nothing grows on Tatooine (client, 26 Dec 2026). The dice that set 280 cacti here are still thrown: whatever is placed after them keeps its spot.
      case 'bare': for (let v = 0; v < 2; v++) place(NONE, PLAIN, 140, 10, 300, 0.8, 1.65, { foot: 1.5, keepDry: true, nothing: true }); break;
      case 'iceSpikes': {
        // Towers of glacier ice, broken off upright and leaning, with old snow on their heads (plan step 2L). The dice are thrown as for the
        // spikes of blue plastic that stood here, so everything placed after them keeps its spot.
        const im = glacierSkin(); disp.push(im); const cell = gq >= 3 ? 0.13 : gq === 2 ? 0.16 : 0.22;
        // (none in the high mountains of 2026-12-29: single blue blocks on every ledge looked like toys)
        const bare = isAlpine(td.def.id); for (let v = 0; v < 2; v++) place(bare ? NONE : rockGeometryOf(carve(seracRock(3 + v * 4), cell), `serac${v}`), im, 190, 8, 500, 2, 8, { foot: 1.3, scaleY: [0.95, 1.5], tilt: 0.1, colors: ['#ffffff', '#f1f7fa', '#e4eef4'], ...(bare ? { nothing: true } : {}) });
        break;
      }
      case 'pines': {
        for (let v = 0; v < 2; v++) place(NONE, PLAIN, 430, 15, 720, 1.4, 3.1, { foot: 2.6, keepDry: true, scaleY: [0.85, 1.25], grow: [['krueppelkiefer', 0.52], ['frosttanne', 0.5]] });
        break;
      }
      case 'trees': {
        for (let v = 0; v < 2; v++) place(NONE, PLAIN, 470, 10, 620, 1, 2.45, { foot: 6.5, keepDry: true, scaleY: [0.85, 1.2], grow: [['schirmling', 1.55], ['saeulenbaum', 1.15]] });
        break;
      }

      case 'crystals': {
        // Rare and worth a look (PLAN.WORLDS.md, crystal rule): a few clear groups, milky at the foot, hardly any light of their own. (It was 600 violet ones, a fence along the road.)
        const cm = new THREE.MeshPhysicalMaterial({ color: '#dcecf3', roughness: 0.07, metalness: 0, clearcoat: 0.7, clearcoatRoughness: 0.05, specularIntensity: 1, emissive: '#7fb0cf', emissiveIntensity: 0.07, flatShading: true }); disp.push(cm);
        for (let v = 0; v < 2; v++) place(crystalClusterGeometry(9 + v * 6, gq >= 2 ? 8 : 5, 5.4, 0.44, 2.6, 0.6), cm, 26, 14, 420, 1.2, 7.5, { foot: 1.4, tilt: 0.25, colors: ['#eef6f9', '#cde3ee', '#dfdcee'] });
        break;
      }
      case 'wrecks': {
        // Crashed podracer turbine nacelle with cowling ring, intake cone & crumpled stabilizer fin
        // Session 9: torn open-ended cowling with exposed frame ribs, bent intake spike, crumpled fin, snapped strut & loose hull plates
        const g = mergeGeometries([
          new THREE.CylinderGeometry(0.95, 1.25, 6.2, 16, 1, true).rotateZ(Math.PI / 2),
          new THREE.CylinderGeometry(0.8, 1.05, 5.6, 12, 1, true).rotateZ(Math.PI / 2),
          new THREE.TorusGeometry(1.22, 0.18, 8, 16).rotateY(Math.PI / 2).translate(-2.9, 0, 0),
          new THREE.ConeGeometry(0.65, 1.9, 12).rotateZ(Math.PI / 2 + 0.22).translate(-2.5, 0.1, 0),
          new THREE.BoxGeometry(2.6, 0.2, 3.8).rotateX(0.28).rotateZ(0.12).translate(0.5, 0.95, 0.6),
          new THREE.TorusGeometry(1.02, 0.15, 6, 16).rotateY(Math.PI / 2).translate(2.8, 0, 0),
          ...[3.5, 4.3, 5.1].map((x, k) => new THREE.TorusGeometry(0.98 - k * 0.07, 0.07, 5, 12, Math.PI * (1.25 - k * 0.2)).rotateY(Math.PI / 2).rotateX(0.6 + k * 0.5).translate(x, 0, 0)),
          new THREE.CylinderGeometry(0.09, 0.09, 3.4, 6).rotateZ(1.1).rotateY(0.5).translate(3.6, 0.3, -1.2),
          new THREE.BoxGeometry(1.5, 0.08, 1.1).rotateZ(0.5).rotateY(0.7).translate(1.8, -0.55, -2.2),
          new THREE.BoxGeometry(1.1, 0.08, 0.8).rotateZ(-0.35).rotateY(-0.4).translate(-1.2, -0.6, 2.1),
          new THREE.CylinderGeometry(0.42, 0.5, 1.1, 10).rotateX(1.2).translate(4.4, -0.45, 1.5),
        ].map(x => x.toNonIndexed()))!;
        const wm = new THREE.MeshStandardMaterial({ color: '#615044', metalness: 0.72, roughness: 0.56, side: THREE.DoubleSide }); disp.push(wm);
        place(g, wm, 64, 10, 210, 0.85, 1.55, { foot: 3.5, tilt: 0.55, yOff: -0.05, keepDry: true }); break;
      }
      case 'flyers': break; // the craft that fly here: flyers.ts (2026-11-25; until then 40 airships stood in the sky)
      case 'pylons': {
        const pm = new THREE.MeshStandardMaterial({ color: '#606878', metalness: 0.9, roughness: 0.28, emissive: theme.barrierColor, emissiveIntensity: 0.035 }); if (theme.id === 'ice') { pm.color.set('#8d969d'); pm.roughness = 0.6; pm.metalness = 0.55; } disp.push(pm); // (they glowed all over in the colour of the barriers)
        place(pylonGeometry(), pm, 90, 30, 900, 1, 2, { foot: 3.2 }); break;
      }
    }
  }
  // Exposed beds outside the clear zone. Separate seeds keep all existing
  // landmarks, trees and approach signs in the same places on every preset.
  rocksOf('shelf', 148, 13, 103, 2.9, 6.4, { seed: 51347, bank: true, sink: 0.05, scaleY: [0.6, 1.05], rubble: 3 });
  rocksOf('shelf', 92, 33, 247, 6.3, 11.7, { seed: 51412, bank: true, sink: 0.05, scaleY: [0.55, 1], rubble: 5 });
  // Fill the near banks without moving the old trees, pylons or wrecks. The
  // dry-foot test also keeps these groves off water-world causeways.
  if (plants && (theme.id === 'jungle' || theme.id === 'aquilaris')) {
    const lush = theme.id === 'jungle';
    for (const seed of lush ? [83, 139] : [83]) place(NONE, PLAIN, lush ? 525 : 258, 11, lush ? 172 : 138, 0.79, lush ? 2.22 : 1.47, { seed: seed * 12 + td.N, bank: true, foot: 6.9, keepDry: true, scaleY: [0.78, 1.31], grow: lush ? [['wedelstamm', 0.8], ['paddelblatt', 1.5]] : [['windflucht', 1]] });
    if (lush) place(NONE, PLAIN, 1330, 17, 83, 0.97, 2.45, { seed: 63177, bank: true, foot: 10.9, keepDry: true, scaleY: [0.82, 1.26], grow: [['schirmling', 1.5], ['saeulenbaum', 0.95]] });
  }
  return decorCells;
}

function addArches(
  td: TrackData, group: THREE.Group, mat: THREE.Material, disp: { dispose: () => void }[], rng: () => number,
  roadClear: (x: number, z: number, r: number, margin?: number) => boolean,
  heightAt: (x: number, z: number) => number, waterY: number, isPrison: boolean, kit: RockKit,
) {
  const S = td.main.samples; const list: THREE.BufferGeometry[] = [];
  const upV = new THREE.Vector3(0, 1, 0);
  for (const idx of td.arches) {
    const s = S[idx]; const span = s.hw + 12;
    if (s.roof > 0 || s.zeroG || s.bridge || s.underpass || s.openL || s.openR) continue;
    const feetOk = [-1, 1].every(sd => roadClear(s.x + s.rx * sd * span, s.z + s.rz * sd * span, 5.5, 0.5));
    if (!feetOk) continue;
    const tube = 4.2 + rng() * 3.2;
    const syR = 1.3 + rng() * 0.72, sy = 0.76 * syR, qY = new THREE.Quaternion().setFromAxisAngle(upV, Math.atan2(s.tx, s.tz)), y0 = s.y - 2.5;
    (td.overheads ??= []).push({ idx, y0: 0, y1: 0, half: tube * 1.35, arch: { R: span, sy, inner: tube * 1.3, yOff: -2.5, thick: tube * 2 * sy } });
    // both feet go down through the land or the sea bed below: no arch hangs in the air
    const feet = [-1, 1].map(sd => ({ x: s.x + s.rx * sd * span, z: s.z + s.rz * sd * span }));
    const ground = Math.min(...feet.map(({ x, z }) => isPrison ? s.y - 14 : Math.min(heightAt(x, z), heightAt(x + 5, z), heightAt(x - 5, z), heightAt(x, z + 5), heightAt(x, z - 5), waterY > -1e8 ? Math.max(waterY - 10, heightAt(x, z) - 6) : 1e9) - 5));
    const rock = archRock(kit.theme, idx, span, sy, tube, Math.min(52, Math.max(9, y0 - ground))), g = rockGeometryOf(carve(rock, kit.quality >= 3 ? 0.17 : kit.quality === 2 ? 0.21 : 0.3), 'arch');
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(s.x, y0, s.z), qY, new THREE.Vector3(rock.unit, rock.unit, rock.unit)));
    const p = g.attributes.position, seat = new Float32Array(p.count * 4), planes = feet.map(f => seatOn(kit, f.x, f.z, tube, 1.2 + tube * 0.34)); for (let i = 0; i < p.count; i++) seat.set(planes[(p.getX(i) - s.x) * s.rx + (p.getZ(i) - s.z) * s.rz < 0 ? 0 : 1], i * 4);
    g.setAttribute('aSeat', new THREE.BufferAttribute(seat, 4)); list.push(g.toNonIndexed()); g.dispose();
  }
  if (!list.length) return;
  const merged = mergeGeometries(list); list.forEach(g => g.dispose()); if (!merged) return;
  const mesh = new THREE.Mesh(merged, mat); mesh.castShadow = true; mesh.receiveShadow = true; group.add(mesh); disp.push(merged);
}

/** The rock pillars in the way. They do not break; their striped collar, and everything that does break, is drawn by breakage/. */
/** Seven columns of basalt as they stand in a flow that cooled slowly: six-sided, jointed, broken off at different heights. Fits the old cylinder. */
function basaltBundle(): THREE.BufferGeometry {
  const pos: number[] = [], uv: number[] = [], h = (a: number, b: number) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
  const tri = (...c: [number, number, number, number, number][]) => { for (const [x, y, z, u, v] of c) { pos.push(x, y, z); uv.push(u, v); } };
  for (let c = 0; c < 7; c++) {
    const a = (c / 6) * Math.PI * 2 + 0.3, X = c === 6 ? 0 : Math.cos(a) * 0.63, Z = c === 6 ? 0 : Math.sin(a) * 0.63, top = c === 6 ? 9.5 : 7.4 + 1.9 * h(c, 1), R = 0.355, turn = 0.3 + 0.1 * h(c, 2), tx = (h(c, 3) - 0.5) * 0.9, tz = (h(c, 4) - 0.5) * 0.9, at = (k: number, y: number, r: number) => { const w = turn + (k / 6) * Math.PI * 2; return [X + Math.cos(w) * r, y, Z + Math.sin(w) * r] as const; };
    let y = -2.1, j = 0; while (y < top - 0.05) { const to = Math.min(top, y + 0.85 + 0.8 * h(c * 9 + j, 5)), r = R * (0.955 + 0.075 * h(c * 7 + j, 6)), last = to >= top; for (let k = 0; k < 6; k++) { const p = at(k, y, r), q = at(k + 1, y, r), cut = (o: readonly [number, number, number]) => (last ? to + (o[0] - X) * tx + (o[2] - Z) * tz : to), P = at(k, 0, r), Q = at(k + 1, 0, r), pu = (k * r) / 1.6, qu = ((k + 1) * r) / 1.6, py = cut(P), qy = cut(Q); tri([...p, pu, y / 1.6], [P[0], py, P[2], pu, py / 1.6], [...q, qu, y / 1.6]); tri([...q, qu, y / 1.6], [P[0], py, P[2], pu, py / 1.6], [Q[0], qy, Q[2], qu, qy / 1.6]); tri([X, to, Z, 0.5, 0.5], [Q[0], qy, Q[2], Q[0], Q[2]], [P[0], py, P[2], P[0], P[2]]); } y = to; j++; }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g;
}
function addObstacles(td: TrackData, group: THREE.Group, rockMat: THREE.Material, disp: { dispose: () => void }[], columns?: () => THREE.Material) {
  const cols = td.obstacles.filter(o => o.kind === 1); if (!cols.length) return;
  const geo = columns ? basaltBundle() : mergeGeometries([
    new THREE.CylinderGeometry(1.18, 1.32, 2.2, 12).translate(0, -1.05, 0), // buried plinth prevents slope under-gap
    new THREE.CylinderGeometry(1.02, 1.18, 1.4, 12).translate(0, 0.7, 0),
    new THREE.CylinderGeometry(0.84, 0.98, 7.6, 12).translate(0, 4.8, 0),
    new THREE.CylinderGeometry(1.05, 0.86, 1.0, 12).translate(0, 9.0, 0),
  ].map(x => x.toNonIndexed()))!;
  // (columns under a roof stand in the light of its lamps, the sky does not reach them)
  const under = (o: (typeof cols)[number]) => !!columns && (td.paths[o.path]?.samples[o.idx]?.roof ?? 0) > 0; disp.push(geo);
  for (const inside of [false, true]) { const list = cols.filter(o => under(o) === inside); if (!list.length) continue; const im = new THREE.InstancedMesh(geo, inside ? columns!() : rockMat, list.length); list.forEach((o, i) => im.setMatrixAt(i, new THREE.Matrix4().makeRotationY(columns ? o.idx * 1.7 : 0).scale(new THREE.Vector3(o.r, 1, o.r)).setPosition(o.x, o.y, o.z))); im.name = columns ? 'Basaltsäulen' : ''; im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); group.add(im); disp.push(im); }
}

/** The tubes without gravity (courses/moonTube.ts): hull in the wall material of the station, frames in the skin of its buildings, panes of dark safety glass. */
function buildZeroGTubes(path: Path, group: THREE.Group, mat: THREE.Material, solid: THREE.Material, disp: { dispose: () => void }[], geoQ: number) {
  const S = path.samples, n = S.length, hull = coldPlates(mat as THREE.MeshStandardMaterial, 'Röhrenhülle', 0.62, 0.42); hull.side = THREE.DoubleSide;
  const glass = new THREE.MeshPhysicalMaterial({ color: '#0b1216', roughness: 0.05, metalness: 0, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false }); glass.name = 'Sicherheitsglas'; glass.envMapIntensity = 1.3; disp.push(hull, glass);
  for (let i = 0; i < n; i++) {
    if (!S[i].zeroG) continue; let j = i; while (j < n && S[j].zeroG) j++; const from = i + 2, to = j - 3; i = j; if (to - from < 8) continue;
    const t = moonTube(S, from, to, geoQ >= 3 ? 1 : geoQ === 2 ? 0.6 : 0.3); disp.push(t.hull, t.glass, t.frame);
    for (const [g, m, name] of [[t.hull, hull, 'Röhre Hülle'], [t.frame, solid, 'Röhre Spanten'], [t.glass, glass, 'Röhre Fenster']] as const) { const o = new THREE.Mesh(g, m); o.name = name; o.receiveShadow = true; o.castShadow = m !== glass; group.add(o); }
  }
}

function addAsteroidBelt(td: TrackData, group: THREE.Group, mat: THREE.Material, disp: { dispose: () => void }[], rng: () => number) {
  const b = td.bounds; const cx = (b.minX + b.maxX) / 2, cz = (b.minZ + b.maxZ) / 2;
  const R = Math.max(b.maxX - b.minX, b.maxZ - b.minZ) * 0.9 + 1800;
  const geo = rockGeo(2, 17, 0.76); disp.push(geo);
  const count = 280; const im = new THREE.InstancedMesh(geo, mat, count);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    const a = rng() * Math.PI * 2; const r = R * (0.85 + Math.pow(rng(), 1.5) * 2.2); const h = (rng() - 0.5) * 1400;
    const size = 8 + Math.pow(rng(), 2) * 92;
    q.setFromEuler(new THREE.Euler(rng() * 3, rng() * 3, rng() * 3));
    m.compose(v.set(cx + Math.cos(a) * r, h, cz + Math.sin(a) * r), q, sc.set(size, size * (0.6 + rng() * 0.8), size));
    im.setMatrixAt(i, m);
  }
  im.castShadow = true; group.add(im);
}
