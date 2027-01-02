import * as THREE from 'three/webgpu';
import { FrameMeter } from './frameMeter';
import { quickDraw } from './render/quickDraw';
import type { ShadowBox } from './sight';
import { METHANE, resolveEnvironment, type EnvBuild, type EnvFx, type EnvSnap, type EnvTimeline } from './environment';
import type { ThemeDef } from './data';
import { WEATHER } from './materials';
import { warmLakeSurfaces } from './lakeMirror';
import { beginTextureEpoch, generateTextures, hasTextureWorkers, restoreSkyTiles, setTextureAnisotropy, textureStats } from './textures';
import { Headlights, makeBeams } from './lights';
import { RaceLights } from './raceLights';
import { openRenderer } from './render/gpu';
import { HotLand, isHot } from './render/hotLand';
import { FogPicker, fogBodies, frontAt, MIST_LEVEL, mistTint, upwindEdge } from './render/localFog';
import { ashHaze, ashWave, fallsAsh } from './ashRain';
import { Coat, COAT } from './render/coat';
import { setHqTextures } from './pbrTex';
import { applyTuning } from './render/tuning';
import { RELIEF, TO_SUN } from './render/surface';
import { DAYLIGHT } from './render/glacier';
import { TunnelRoom } from './render/room';
import { FIELDS } from './render/dustField';
import { makeHeatShields } from './heatShield';
import { buildGroundTracks, trackLife, TrackLayer, TRACK_SAND_LIFE, type GroundTracks, furrowLife } from './groundTracks';
import { DRIFT, surfaceWeather, WIND_DIR } from './terrainMaterial';
import { bankPressure, SeaState } from './seaState';
import { DebrisPool } from './debris';
import { Wreckage } from './wreckage';
import { landEdge } from './landEdge';
import { groundUnder, landDrag, openView } from './openLand';
import { roadClimb, roadSurfaceAt, underRoof } from './trackBuilder';
import { adaptLight, cameraShelter, clampChase } from './portalLight';
import { CoursePipeline } from './courseView';
import { SURF, WORLD_GRIP, lensSpray, splashes, surfaceOf, surfacePalette, trackHasSurface, trackSplashes, type SurfaceDef } from './surfaces';
import { SnowField } from './snowField';
import { keysLabel, normalizeKeys, padLabel, padValue, type Action, type KeyMap } from './keymap';
import { podCollision, podEnvelope } from './podDesigns';
import { WeatherFx } from './weather';
import { SH_BACK, setupSunShadow, type SunShadow } from './sunShadow';
import { showEveryKind } from './render/everyKind';
import { shareText } from './render/shareText';
import { surfaceCore } from './render/surface';
import { groundBeside, hasRim, orderGround, orderLand, wallsApart } from './landWork';
import { loadBar } from './loadShare';
import { clearWreckage, keepCourse } from './again';
import { DIFFICULTIES, PILOTS, PODS, THEMES, TRACKS } from './data';
import { CAMERA_NAMES, ENV_MAP_SIZE, effectiveStats, liveGfx, MAX_OPPONENTS, type Profile, type GfxSettings } from './settings';
import { pickRivals, rivalKit } from './roster';
import { buildTrack, type TrackData } from './trackBuilder';
import { buildWorld, type World, worldTextureSpecs } from './world';
import { STARTLIGHT } from './buildings';
import { makeSky, sunDirection } from './sky';
import { radianceMap } from './hdrAssets';
import { SkyPhotos } from './render/skyPhotos';
import { cloudsOf } from './skies';
import { CLOUDS } from './terrainMaterial';
import { DynRes, easeOf, LAST_SHARP, LOWEST } from './render/dynRes';
import { letGo, takeApart } from './render/letGo';
import { NextPost } from './render/pipeline';
import { retainedWater } from './visor';
import { BOOST_TRIP, SMOKE_START } from './failure';
import { buildPodModel, setPodLodScale } from './podModel';
import { Particles, dustShade, mineMotes, moonDustRoom, moonWakeFar, rivalTrailReach, wakeShade } from './particles';
import { createPost } from './render/pipeline';
import { setupPodCascades } from './render/cascades';
import { shaftsOn } from './render/volumetrics';
import type { AirVolume } from './render/airVolume';
import type { PostChain } from './render/chain';
import type { Bench } from './bench';
import { AudioFX, boostAlarmLevel, type WorldAudioState } from './audio';
import { closingSpeed, driveVoice, panAt, passPan } from './soundDesign';
import { buildIntroFlight, type FlightPose, type IntroFlight } from './introFlight';
import { HOVER, boostThrust, updateBoostPressure, aiInputs, applyDamage, bodyToWorld, manualReset, podParams, stepPod, tickRespawn, worldToBody, type PodState, collidePods } from './physics';
import { damageModel, lostMessage, partLamps } from './podDamage';
import { applyAtmosphere, valleyHaze } from './atmosphere';
import type { LifeAudio } from './wildlife';
import { PlayerView, rearCamera, seatCamera } from './playerView';
import { raceOver, soloSession, viewFov, viewRects, type Human, type NetRace, type RaceSession } from './session';
import { GO_LEAD, INTERP_DELAY, LOAD_WAIT, SEND_HZ, SnapBuffer, packPod, unpackPod, trackEvent, type TrackEvent } from '../net/protocol';
import type { NetMsg } from '../net/lobby';
import type { RelayMsg } from '../net/client';

const ZERO = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const NO_KEYS: ReadonlySet<string> = new Set<string>();
/** the world sound of a view that plays only its own pod (splitscreen: view 2) */
const QUIET_WORLD: WorldAudioState = { themeId: '', geyser: 0, rotor: 0, rotorHz: 2, crawler: 0, bird: 0, herd: 0 };
const AUTO_PILOT = () => ({ skill: 0.9, speedF: 0.9, lineOff: 0, takeShortcut: false, boostUntil: 0, repairMode: false, noiseT: 0, rubber: 1 });
const C_ICE = new THREE.Color('#d8f2ff'), WHITE_C = new THREE.Color(1, 1, 1);
export { CAMERA_NAMES };

export interface Standing { name: string; color: string; isPlayer: boolean; gap: string; finished: boolean; }
/** Chase camera: metres behind the pod's origin at rest (the cockpit hangs 2.4–6.8 m behind the origin) and above it. */
export const CHASE_DIST = 12, CHASE_HEIGHT = 4.1;
export interface HudState {
  speed: number; place: number; total: number; lap: number; laps: number; sprint: boolean; progress: number;
  time: number; lastLap: number | null; bestLap: number | null;
  hpL: number; hpR: number; heat: number; boosting: boolean; boostFault: boolean; overheat: boolean; repairing: boolean; airbrake: boolean;
  /** 2026-11-23: the intro flight is showing (RaceView then shows the track's card and „Rennen starten" instead of the HUD); length of the main path */
  intro: boolean; trackKm: number;
  wrongWay: boolean; zeroG: boolean; countdown: number; message: string; camName: string; rearView: boolean; fps: number; backend: string; standings: Standing[]; dead: boolean;
  /** 2026-11-25: the Gegner the player hit a moment ago and its weaker engine in percent (0 = destroyed) – null when there is none */
  ram: { name: string; hp: number } | null;
  finished: boolean;
  /** Session 12: flight attitude (roll -1..1 = ∓90°, pitch -1 dive..+1 lift), slide state/charge, weather label */
  roll: number; pitch: number; sliding: boolean; slideCharge: number; airborne: boolean; env: string;
  /** Session 20: ground under the player (label + effect hint, e.g. "Eis · wenig Haftung") */
  surface: string; surfaceFx: string;
  /** engine-heat factor of climate and weather, 1 = neutral (the HUD shows it beside the heat bar when it is off by 3 % or more) */
  heatEnv: number;
  /** 0..1 share of the 3 s boost overdrive that is used up */
  overdrive: number;
  /** Bruchteil lamps of the two damage boxes (screen-left / screen-right), rows 50 / 35 / 20 %: 0 no part · 1 attached · 2 lost */
  partsL: number[]; partsR: number[];
  /** splitscreen: whose view this is („Spieler 1") and that human's colour – '' in single player */
  who: string; whoColor: string;
}
export interface RaceResult { place: number; name: string; pod: string; color: string; isPlayer: boolean; time: number | null; bestLap: number | null; /** online: the human's place in the room */ slot?: number; /** online: left the race */ out?: boolean; }

interface Callbacks {
  /** `view`: which human's HUD (0 = player 1; splitscreen: one HUD per view) */
  onHud: (h: HudState, view: number) => void;
  onLoading: (p: number, msg: string) => void;
  onFinish: (r: RaceResult[]) => void;
  onPause: (p: boolean) => void;
  onReady: () => void;
  /** 2026-11-23: show the intro flight over the track before the countdown (state 'intro', ended by `beginRace`). Off by default:
   *  the test harness and a restarted race go straight to the countdown. */
  intro?: boolean;
}

/** Candela of the player's head lamp (a real spot light; decay 1.7). */
const HEAD_LAMP = 9000;

export class Game {
  container: HTMLDivElement; profile: Profile; cb: Callbacks;
  renderer!: THREE.WebGPURenderer; readonly backend = 'WebGPU'; scene = new THREE.Scene();
  world!: World; td!: TrackData; particles!: Particles;
  /** 2OD: the track as pods flown by people meet it, with the open land beside the road (openLand.ts). The same as `td` where a course has none */
  private open!: TrackData; /** 4CD: puts the course back as it was before the first race (again.ts) */ private whole: (() => void) | null = null;
  /** 2026-12-12 (splitscreen): who flies and how the window is shared (session.ts); one view per human (playerView.ts). `cur` is the
   *  view being worked on – the fields below (`player`, `camera`, `post`, `camMode` …) read and write it. Outside the per-view loops
   *  it is view 1: the test harness (`__podracer.player`, `.camera`, `.post`) sees the game as before. */
  session: RaceSession; views: PlayerView[]; cur: PlayerView; private frameNo = 0;
  /** 2026-12-12 (online, ADR 0004): the room, null offline. Pods computed elsewhere (`PodState.remote`) follow their states (`bufs`,
   *  drawn `INTERP_DELAY` s in the past on the relay's clock); `goAt` = the green light on that clock (0 = not yet dealt out). */
  net: NetRace | null = null; private bufs = new Map<number, SnapBuffer>(); private netRow: number[] = []; private snapAcc = 0;
  goAt = 0; private netOff: (() => void) | null = null; private waitT = 0; private humanOf = new Map<PodState, Human>(); private outSlots = new Set<number>();
  get split() { return this.views.length > 1; }
  get player() { return this.cur.pod; } set player(v: PodState) { this.cur.pod = v; }
  get camera() { return this.cur.camera; } set camera(v: THREE.PerspectiveCamera) { this.cur.camera = v; }
  get post() { return this.cur.post; } set post(v: PostChain) { this.cur.post = v; }
  get audio() { return this.cur.audio; } set audio(v: AudioFX) { this.cur.audio = v; }
  get padmap() { return this.cur.padmap; }
  get camMode() { return this.cur.camMode; } set camMode(v: number) { this.cur.camMode = v; }
  get camYaw() { return this.cur.camYaw; } set camYaw(v: number) { this.cur.camYaw = v; }
  get camY() { return this.cur.camY; } set camY(v: number) { this.cur.camY = v; }
  get camInit() { return this.cur.camInit; } set camInit(v: boolean) { this.cur.camInit = v; }
  get tvIdx() { return this.cur.tvIdx; } set tvIdx(v: number) { this.cur.tvIdx = v; }
  get flash() { return this.cur.flash; } set flash(v: number) { this.cur.flash = v; }
  get csmFov() { return this.cur.csmFov; } set csmFov(v: number) { this.cur.csmFov = v; }
  get message() { return this.cur.message; } set message(v: string) { this.cur.message = v; }
  get messageT() { return this.cur.messageT; } set messageT(v: number) { this.cur.messageT = v; }
  get ramPod() { return this.cur.ramPod; } set ramPod(v: PodState | null) { this.cur.ramPod = v; }
  get ramT() { return this.cur.ramT; } set ramT(v: number) { this.cur.ramT = v; }
  get lensWet() { return this.cur.lensWet; } set lensWet(v: number) { this.cur.lensWet = v; }
  get cover() { return this.cur.cover; } set cover(v: number) { this.cur.cover = v; }
  get headLamp() { return this.cur.headLamp; }
  get minimap() { return this.cur.minimap; } set minimap(v: HTMLCanvasElement | null) { this.cur.minimap = v; }
  get prevCamBtn() { return this.cur.prevCamBtn; } set prevCamBtn(v: boolean) { this.cur.prevCamBtn = v; }
  get prevResetBtn() { return this.cur.prevResetBtn; } set prevResetBtn(v: boolean) { this.cur.prevResetBtn = v; }
  get prevStartBtn() { return this.cur.prevStartBtn; } set prevStartBtn(v: boolean) { this.cur.prevStartBtn = v; }
  get prevRoll() { return this.cur.prevRoll; } set prevRoll(v: number) { this.cur.prevRoll = v; }
  sky!: ReturnType<typeof makeSky>; sun!: THREE.DirectionalLight; sunDir = new THREE.Vector3();
  private radiance?: THREE.DataTexture;
  private readonly shadowWay = new THREE.Vector3(); sunShadow!: SunShadow; /** whether the scene pass of `post` carries the reflection targets */ private postSsr = false;
  /** does the track have water at all (spray on the lens) */
  private sprayTrack: boolean | null = null;
  env!: EnvFx; weather!: WeatherFx; hemi!: THREE.HemisphereLight;
  private readonly sea = new SeaState();
  private raceLights?: RaceLights; private hot: HotLand | null = null; private room?: TunnelRoom;
  keymap: KeyMap = normalizeKeys(null); envLabel = '';
  private blurred = false;
  fog!: ReturnType<typeof applyAtmosphere>;
  headlights?: Headlights; private tmpM = new THREE.Matrix4();
  /** Session 13: environment timeline (time of day × weather) + derived runtime state */
  tl!: EnvTimeline; envBuild!: EnvBuild; envInit = false; baseGrip = 1; wet = 0; wetTarget = 0; private sunBaseI = 1; private envI = 0.85; private envLum = 1;
  private photos?: SkyPhotos; private themeNow?: ThemeDef; private rebake?: (lum: number) => boolean; private endBake?: () => void; private bakeWait = 0; private fogFloor = 0; private windAz = 0;
  private mistNow: { picker: FogPicker; wx: number; wz: number; edge: number } | null = null;
  private sevPrev = 0; private darkPrev = 0; private dustBase = new THREE.Color(); lightLevel = 0;
  beams: ReturnType<typeof makeBeams> | null = null; private tmpE = new THREE.Euler();
  /** 2026-11-23: plasma heat shields under the pods over lava (look only); `shieldAmt` = how far each pod's shield is up, 0 … 1 */
  shields: ReturnType<typeof makeHeatShields> | null = null; private shieldAmt: Float32Array = new Float32Array(0);
  /** tracks the pods leave in loose ground (groundTracks.ts); null on a track without such ground */
  tracks: GroundTracks | null = null; private tracksDisp: { dispose: () => void }[] = [];
  /** seconds the wind needs to level a furrow in the loose ground of this track (Infinity = moon dust) – for the relief of sandDeck.ts */
  private sandLife = TRACK_SAND_LIFE;
  loadMs: Record<string, number> = {};
  debris = new DebrisPool(); scrap = new DebrisPool('plate'); dustAmt = 1;
  readonly wreckage = new Wreckage();
  /** Session 14: weather-effects quality 0 / 0.5 / 1 (how far the viewer is under a roof: `PlayerView.cover`) */
  wxQ = 1; envDirty = false;
  private sunRight = new THREE.Vector3(); private sunUp = new THREE.Vector3();
  pods: PodState[] = [];
  keys = new Set<string>();
  running = false; paused = false; disposed = false; /** why the race paused by itself (a gamepad went away) – the pause menu shows it */ pauseNote = '';
  state: 'loading' | 'intro' | 'countdown' | 'race' | 'post' = 'loading';
  /** intro flight (introFlight.ts): the path, metres flown, the camera's pose and its smoothed bank */
  flight: IntroFlight | null = null; flightDist = 0; private flightPose: FlightPose = { x: 0, y: 0, z: 0, lx: 0, ly: 0, lz: 0, roll: 0 }; private flightRoll = 0; private flightSpeed = 0;
  countdown = 4; raceTime = 0; clock = 0; acc = 0; lastT = 0;
  /** the test run (bench.ts): it drives the clock, an autopilot flies the player's pod */ bench: Bench | null = null;
  hudTimer = 0; mapTimer = 0; fps = 60; private readonly meter = new FrameMeter();
  finishShown = false; postTimer = 0;
  gripMul = 1; /** engine-heat factor of climate and weather (EnvFx.heat) */ heatMul = 1; private snowAcc = 0; lastBeep = 99;
  raf = 0; ro: ResizeObserver | null = null;
  // Pre-allocated scratch math objects (zero per-frame GC allocations!)
  tmpV = new THREE.Vector3(); tmpV2 = new THREE.Vector3(); tmpV3 = new THREE.Vector3();
  private readonly spraySample = { height: 0, foam: 0 };
  tmpQ = new THREE.Quaternion(); tmpC = new THREE.Color(); dustCol = new THREE.Color(); barrierGlow = new THREE.Color();
  private snowLight = 1; private moonShade = new THREE.Color(1, 1, 1); private moonDusty = false; // (a track with regolith)
  /** methane rain (Malastare): colour of the spray off the wet road and of the flames a boost lights in the rain; null = water */
  private methaneSpray: THREE.Color | null = null; private methaneFlame: THREE.Color | null = null;
  lifeAudio: LifeAudio = { bird: 0, herd: 0, crawler: 0 };
  worldAudio: WorldAudioState = { themeId: 'desert', geyser: 0, rotor: 0, rotorHz: 2, crawler: 0, bird: 0, herd: 0 };

  constructor(container: HTMLDivElement, profile: Profile, cb: Callbacks, session?: RaceSession) {
    this.container = container; this.cb = cb;
    this.session = session ?? soloSession(profile); this.net = this.session.net ?? null;
    // (online: a view for this machine's human only – the others fly on their own machines)
    this.views = this.session.humans.filter(h => !h.remote).map((h, i) => new PlayerView(i, h, profile.race.camera)); this.cur = this.views[0];
    // splitscreen V1 (plan 2026-12-12): no cascaded shadows (CSMShadowNode hangs on ONE camera – each view gets one shadow map of the
    // chosen size) and no dynamic ground and water (sandDeck / waterDeck are a window round one camera with a memory)
    this.profile = this.split ? { ...profile, gfx: Game.splitGfx(profile.gfx) } : profile;
  }
  /** what splitscreen changes in the graphics settings (see the constructor) */
  static splitGfx(g: GfxSettings): GfxSettings { return { ...g, dynRes: false, csm: false, surfaceSim: 0, nearGround: false }; }
  /** the view of a human's pod (null for a Gegner) */
  viewOf(p: PodState): PlayerView | null { for (const v of this.views) if (v.pod === p) return v; return null; }
  /** runs `fn` with `v` as the current view and puts view 1 back */
  private withView<T>(v: PlayerView, fn: () => T): T { const was = this.cur; this.cur = v; try { return fn(); } finally { this.cur = was; } }
  /** the human pods with a view here */
  get humans(): PodState[] { return this.views.map(v => v.pod); }
  /** every human pod of the race – online also those flown on other machines (not those that left) */
  get allHumans(): PodState[] { const out: PodState[] = []; for (const [p, h] of this.humanOf) if (!this.outSlots.has(h.slot ?? -1)) out.push(p); return out; }
  /** whether the window is shared right now: not before the first start (the intro flight is full screen in view 1) */
  private splitNow() { return this.split && this.state !== 'intro' && !(this.state === 'loading' && this.cb.intro); }
  /** squared distance from (x, z) to the nearest camera of any view */
  private camDist2(x: number, z: number) { let d = Infinity; for (const v of this.views) { const c = v.camera.position, dx = c.x - x, dz = c.z - z; d = Math.min(d, dx * dx + dz * dz); } return d; }

  async start() {
    const gfx = this.profile.gfx;
    const trackDef = TRACKS.find(t => t.id === this.profile.race.trackId) ?? TRACKS[0];
    // Session 11: time of day + weather produce a derived theme; everything below keeps reading `theme`
    const tL0 = performance.now();
    const res = resolveEnvironment(THEMES[trackDef.theme], this.profile.race.timeOfDay, this.profile.race.weather, gfx.engine === 'next');
    const { theme, fx, build } = res;
    this.env = fx; this.envBuild = build; this.tl = res.timeline; this.envLabel = res.label; this.keymap = normalizeKeys(this.profile.keys);
    this.baseGrip = WORLD_GRIP; // 2026-11-23: the surfaces carry it all (surfaces.ts) – the weather still multiplies it
    this.gripMul = this.baseGrip * fx.grip; this.heatMul = fx.heat;
    this.dustBase.set(theme.palette.ground[1]); this.dustCol.copy(this.dustBase);
    this.dustAmt = theme.terrain === 'prison' || theme.road === 'cityRoad' ? 0.35 : theme.id === 'ice' ? 0.8 : 1; // little loose dust on metal decks
    this.barrierGlow.set(theme.barrierColor).multiplyScalar(1.25);

    // Load-time optimisation: texture workers start NOW and run in parallel with renderer init, track build and sky/PMREM setup
    beginTextureEpoch(); // textures of the world before the previous one are released
    if (hasTextureWorkers()) void generateTextures(worldTextureSpecs(theme, gfx, trackDef.id), gfx.anisotropy ?? 8).catch(() => { /* buildWorld retries */ });
    orderLand({ track: trackDef.id, geometry: gfx.geometry, detail: gfx.detail, drawDistance: gfx.drawDistance, apart: wallsApart(trackDef.id, gfx.engine === 'next' && surfaceCore()) }); // (the rock beside the road, in a worker of its own)
    // (4CE: and the land itself in another. Beside the rock only where there are enough cores, 4CF: with both at work a single worker for the rock took longer, and it is the one the page waits for)
    const rim = hasRim(trackDef.id), bar = loadBar(rim, groundBeside()); if (!rim || groundBeside()) orderGround({ track: trackDef.id, geometry: gfx.geometry, detail: gfx.detail, drawDistance: gfx.drawDistance, apart: false });
    this.cb.onLoading(0.01, 'Initialisiere Renderer …');
    const r = await openRenderer({ antialias: false });
    const [radiance, , , photos] = await Promise.all([radianceMap(theme.id), r.init(), restoreSkyTiles(), res.skies.length ? SkyPhotos.load(res.skies, gfx.texRes >= 1024 ? 4096 : 2048, theme.id) : undefined]);
    if (this.disposed) { radiance?.dispose(); photos?.dispose(); r.dispose(); return; }
    this.radiance = radiance; this.photos = photos;
    const w0 = Math.max(1, this.container.clientWidth), h0 = Math.max(1, this.container.clientHeight);
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = theme.exposure;
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.shadowMap.enabled = gfx.shadows > 0; r.shadowMap.type = THREE.PCFShadowMap;
    this.renderer = r; shareText(r);
    // one canvas per view: view 1 draws into the renderer's own, every further view into one of its own (CanvasTarget)
    this.views.forEach((v, i) => {
      v.canvas = i === 0 ? r.domElement : document.createElement('canvas');
      v.target = i === 0 ? r.getCanvasTarget() : new THREE.CanvasTarget(v.canvas);
      v.canvas.style.position = 'absolute'; v.canvas.style.display = 'block';
      this.container.appendChild(v.canvas);
      // near = 0.8 gives crisp 24-bit depth precision across the entire world (zero Z-fighting & zero AO stripes)
      v.camera = new THREE.PerspectiveCamera(gfx.fov, w0 / h0, 0.8, 9500);
    });
    this.layoutViews(w0, h0);

    // sky & softened-sun PMREM (prevents pinpoint sun-disc specular flickering on water/ice/metal!)
    CLOUDS.photo.value = photos ? 1 : 0; // (a global of all ground materials: set for every race)
    if (photos) this.feedSky(this.tl.eval(0), 0, theme);
    this.sky = makeSky(theme, false, radiance, photos);
    this.scene.add(this.sky.mesh);
    applyTuning(gfx); RELIEF.value = gfx.reliefDepth ?? 1; setHqTextures(gfx.hqTextures ?? true);
    this.sunDir.copy(sunDirection(theme)); TO_SUN.value.copy(this.sunDir);
    this.sunRight.crossVectors(UP, this.sunDir).normalize();
    if (this.sunRight.lengthSq() < 1e-4) this.sunRight.set(1, 0, 0);
    this.sunUp.crossVectors(this.sunDir, this.sunRight).normalize();

    const pm = new THREE.PMREMGenerator(r);
    // reflections are baked from the brightest sky the timeline reaches and dimmed at runtime (applyEnv)
    const envScene = new THREE.Scene(); const envSky = makeSky(build.envTheme, true, radiance, photos); envScene.add(envSky.mesh);
    { const c1 = new THREE.Color(build.envTheme.skyHorizon), c2 = new THREE.Color(build.envTheme.skyTop), L = (c: THREE.Color) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b; this.envLum = Math.max(1e-3, L(c1) * 0.6 + L(c2) * 0.4); }
    const envSize = this.profile.gfx.texRes >= 1024 ? ENV_MAP_SIZE : 256, envMap = pm.fromScene(envScene, 0.035, 1, 2000, { size: envSize }); this.scene.environment = envMap.texture; // (512 per face since 2026-11-25; 256 only with the smallest textures)
    this.scene.environmentIntensity = 0.85;
    this.scene.environment.name = radiance?.name ?? 'procedural';
    // Next chain: inside a tunnel the surroundings are the tunnel (render/room.ts), not the sky.
    if (gfx.engine === 'next') {
      const c = (h: string, k = 1) => new THREE.Color(h).multiplyScalar(k), lamp = c('#b8ddff', 1.15), cave = c(theme.id === 'oovo' ? '#ffb060' : theme.barrierColor).lerp(new THREE.Color(1, 1, 1), 0.4);
      this.room = new TunnelRoom(envMap.texture, { wall: c(theme.palette.wall[1], 0.8), floor: c(theme.palette.road[1], 0.8), lamp: { 1: lamp, 2: c('#8fe6e0', 0.9), 3: cave, 4: lamp }, sea: c('#1c6f8c', 0.22) });
      this.scene.environmentNode = this.room.node as THREE.Scene['environmentNode'];
    }
    const endBake = () => { envSky.mesh.geometry.dispose(); (envSky.mesh.material as THREE.Material).dispose(); pm.dispose(); };
    // Photographic skies change with the hour and the weather: the reflections are baked again into the same map (no material notices).
    if (photos && build.dynamic) {
      let then = photos.state(); this.envLum = Math.max(1e-3, this.tl.cur.lum); this.endBake = endBake;
      this.rebake = lum => { const now = photos.state(); if (Math.max(...now.map((v, i) => Math.abs(v - then[i]) / Math.max(0.35, Math.abs(then[i])))) < 0.12) return false; then = now; this.envLum = Math.max(1e-3, lum); pm.fromScene(envScene, 0.035, 1, 2000, { size: envSize, renderTarget: envMap } as never); return true; };
    } else { if (photos) this.envLum = Math.max(1e-3, this.tl.cur.lum); endBake(); }

    this.scene.fog = new THREE.FogExp2(theme.fogColor, theme.fogDensity / gfx.drawDistance);
    const hemi = new THREE.HemisphereLight(theme.hemiSky, theme.hemiGround, 0.58); this.scene.add(hemi); this.hemi = hemi;
    const sun = new THREE.DirectionalLight(theme.sunColor, theme.sunIntensity);
    sun.castShadow = gfx.shadows > 0;
    this.scene.add(sun); this.scene.add(sun.target); this.sun = sun;
    // range, depth and soft ends of the sun shadows – one map or two cascades (`gfx.csm`): sunShadow.ts
    // The next chain has three boxes round the pod instead (render/cascades.ts); splitscreen keeps the single map, one box cannot follow two pods.
    this.hot = gfx.engine === 'next' && isHot(theme.id) ? new HotLand(this.scene, gfx.shadows > 0 && !this.split) : null; // (the second sun of the desert worlds)
    this.sunShadow = gfx.engine === 'next' && !this.split ? setupPodCascades(sun, this.scene, gfx.shadows, gfx.aa === 'smaa', gfx.shadowReach ?? 1, this.hot, true) : setupSunShadow(sun, gfx.shadows, !!gfx.csm);

    // track & world
    this.loadMs.init = Math.round(performance.now() - tL0);
    this.cb.onLoading(0.03, 'Berechne Streckenverlauf …');
    await new Promise(res => setTimeout(res, 0));
    this.td = buildTrack(trackDef);
    { const sf = new SnowField(this.td); if (sf.runs.length) this.td.snow = sf; } // 2026-11-22: powder snow keeps the trails of the pods
    { const avgY = this.td.main.samples.reduce((a, s) => a + s.y, 0) / this.td.N; const fogFloor = Math.min(avgY - 14, this.td.bounds.minY - 6); this.fog = applyAtmosphere(this.scene, theme, theme.fogDensity / gfx.drawDistance, fogFloor, this.sunDir, fx.volFog, gfx.volumetrics ?? 2, photos); this.fogFloor = fogFloor; }
    this.world = await buildWorld(this.td, theme, gfx, (p, m) => this.cb.onLoading(bar.world(p), m)); this.open = openView(this.td, this.world.open?.aprons ?? null, this.world.open?.solids); this.world.plants?.bake(this.renderer);
    photos?.paintSkyline(this.world.group, theme.fogColor); if (this.world.eruptions) photos?.deck?.place(this.world.eruptions.near, this.world.roadY);
    this.world.setShadowReach(this.sunShadow.reach);
    if (this.disposed) return;
    this.scene.add(this.world.group);

    // particles
    // (room in the soft pool: a powder field for the snow the pods plough up, a track with regolith for the fine moon dust)
    this.moonDusty = trackHasSurface(this.td.paths, 'regolith');
    this.sprayTrack = trackSplashes(this.td.paths);
    const sprayRoom = this.sprayTrack && gfx.shaderDetail > 0 ? 1900 : 0;
    this.particles = new Particles(gfx.particles, sprayRoom + (this.td.snow ? 1400 : 0) + moonDustRoom(this.moonDusty, gfx.shaderDetail ?? 1), gfx.shaderDetail ?? 1, gfx.engine === 'next' ? { shadows: gfx.cloudShadows ?? true ? this.sunShadow : null, compute: true } : undefined);
    this.ashen = fallsAsh(this.td.def.id); this.particles.initAmbient(this.ashen ? 'ash' : theme.ambient, build.wind, Math.max(1, build.ambMax / 0.45), build.methane ? METHANE.rain : undefined);
    // 2026-11-23 (user): on Malastare it rains methane – green drops, wetness, spray, lightning and lens drops; the boost sets it alight
    if (build.methane) { this.methaneSpray = new THREE.Color(0.5, 0.72, 0.3); this.methaneFlame = new THREE.Color(METHANE.flame).multiplyScalar(1.25); this.sky.uniforms.flashCol.value.setRGB(...METHANE.flash); }
    WEATHER.tint.value.setRGB(...(build.methane ? METHANE.wet : [1, 1, 1] as [number, number, number])); // (a global of all ground materials: set for every race)
    this.wxQ = [0, 0.5, 1][gfx.weatherFx ?? 2] ?? 1; setPodLodScale(gfx.podDetail ?? 1);
    this.windAz = theme.sunAz * Math.PI / 180 + 1.1;
    this.weather = new WeatherFx(fx, this.particles, this.scene, this.windAz, build.bolt, build.methane); this.weather.quality = this.wxQ; if (this.world.eruptions) this.weather.lures = this.world.eruptions.near;
    this.scene.add(this.particles.group); this.scene.add(this.debris.mesh); this.scene.add(this.scrap.mesh);
    this.scene.add(this.wreckage.group);

    // pods (player = full hero detail; opponents = merged whole-pod + automatic 2-tier distance LOD!)
    this.loadMs.world = Math.round(performance.now() - tL0) - this.loadMs.init;
    this.cb.onLoading(bar.pods, 'Montiere Podracer …');
    await new Promise(res => setTimeout(res, 0));
    this.bench?.deal(); this.createPods();
    this.raceLights = new RaceLights(this.scene);
    this.raceLights.quality(gfx.shadows);
    this.headlights = new Headlights(this.pods.length);
    this.scene.add(this.headlights.mesh);
    if (build.lights) {
      if ((gfx.volumetrics ?? 2) > 0) { this.beams = makeBeams(this.pods.length * 2); this.scene.add(this.beams.mesh); }
      // (2026-11-23: wider and with a flatter falloff – decay 1.7 instead of 2 – so that walls and rock borders 150 m ahead still catch light)
      for (const v of this.views) { const sl = new THREE.SpotLight('#dfeaff', HEAD_LAMP, 0, 0.62, 0.7, 1.7); this.scene.add(sl); this.scene.add(sl.target); v.headLamp = sl; } // (one per human)
    }

    if (this.td.paths.some(pa => pa.samples.some(q => surfaceOf(q.surf).liquid === 'lava'))) { this.shields = makeHeatShields(this.pods.length); this.shieldAmt = new Float32Array(this.pods.length); this.scene.add(this.shields.mesh); }
    // 2026-11-23 (user): subtle tracks in sand, dunes, beach, ash and moon dust – look only (groundTracks.ts). In moon dust they stay
    // for the whole race: Oovo gets a larger ring.
    if (this.td.paths.some(pa => pa.samples.some(q => trackLife(q.surf) > 0))) {
      const forever = this.td.paths.some(pa => pa.samples.some(q => trackLife(q.surf) === Infinity));
      this.tracks = buildGroundTracks(new TrackLayer(forever ? 72000 : 36000), this.scene, this.tracksDisp, !!this.world.sand);
      this.sandLife = forever ? Infinity : TRACK_SAND_LIFE;
    }

    for (const v of this.views) this.withView(v, () => {
      this.post = createPost(r, this.scene, this.camera, gfx, this.postEnvironment(gfx, build.flare)); this.tintLens(); this.updateLens(0);
      this.post.lens.sunColor?.value.set(theme.sunColor);
      this.audio = new AudioFX(this.profile.volume, v.pod.def, this.split ? (v.index ? 1 : -1) : 0);
    });
    this.postSsr = gfx.ssr;
    this.applyEnv(0);
    this.sea.update(0, this.env.wind, this.env.rain, 0);
    surfaceWeather(this.sea,this.clock);

    // Full GPU warmup: compile HalfFloat scenePass + shadow + particle + both pod LODs + all PostFX passes & flush VRAM uploads!
    this.loadMs.pods = Math.round(performance.now() - tL0) - this.loadMs.init - this.loadMs.world;
    console.info(`[load] init ${this.loadMs.init} ms · world ${this.loadMs.world} ms (textures ${this.world.timings.texMs} ms, ${textureStats.photos} photos, ${textureStats.cached} from cache, ${textureStats.workers} workers${textureStats.jobMs.length ? ', jobs ' + textureStats.jobMs.join('/') + ' ms' : ''}) · pods ${this.loadMs.pods} ms`);
    this.cb.onLoading(bar.warm(0), 'Wärme Grafik-Pipeline auf …');
    await new Promise(res => setTimeout(res, 0));
    for (const v of this.views) this.withView(v, () => this.updateCamera(0.016));
    this.world.setLight(this.lightLevel); this.world.update(0, this.camera.position, this.pods);
    this.updateVisuals(0.016);
    this.updateLights();
    this.particles.seedWarmup(this.camera.position);
    for (const p of this.pods) if (!p.isPlayer) p.visual?.setDistance(10, true); // expose both near & far LOD once for compilation
    this.world.breakage.warm(true); this.debris.warm(true); this.scrap.warm(true); this.wreckage.warm(true);
    const restoreLakes = warmLakeSurfaces(this.world), restoreKinds = [showEveryKind(this.world.group), ...this.pods.flatMap(p => !p.isPlayer && p.visual ? [showEveryKind(p.visual.group, true)] : [])]; // (4CA: also the Gegner on the grid behind the player: they came into the picture during the first lap, and their shaders with them)
    try {
      for (const v of this.views) {
        r.setCanvasTarget(v.target); this.particles.setScale(v.rect.h * r.getPixelRatio());
        const k = this.views.indexOf(v); await v.post.warmup(r, d => this.cb.onLoading(bar.warm((k + d) / this.views.length), 'Wärme Grafik-Pipeline auf …'));
        v.post.mirror?.warmup(v.camera, this.pods); // (4CK: after the chain. Before its first picture the pods still had other shaders, and the lake built 22 new ones during the race: 0.7 s)
      }
    } finally { restoreLakes(); restoreKinds.forEach(f => f()); }
    r.setCanvasTarget(this.views[0].target);
    this.world.breakage.warm(false); this.debris.warm(false); this.scrap.warm(false); this.wreckage.warm(false);
    this.particles.clear();
    for (const p of this.pods) if (!p.isPlayer) p.visual?.setDistance(p.pos.distanceTo(this.camera.position), false);
    if (this.disposed) return;
    r.drawingPipeline = new CoursePipeline(this.views.map(v => v.camera), this.world.group); quickDraw(r); // (what stands still is only drawn, render/quickDraw.ts)
    this.whole = keepCourse(this.td, this.open);

    window.addEventListener('keydown', this.onKey); window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur); window.addEventListener('focus', this.onFocus);
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(this.container);
    if (this.cb.intro) this.startIntro(); else { this.state = 'countdown'; this.countdown = 4; }
    this.running = true;
    if (this.net) this.netOff = this.net.client.on(m => this.onNet(m));
    this.cb.onReady();
    // online: the host gives the green light once every human has loaded the track (`netClock`)
    if (this.net) { if (this.net.host) this.net.loaded.add(this.net.slot); else this.net.client.send({ k: 'loaded' } satisfies NetMsg, 0); }
    // Wait one browser paint after hiding the loading overlay so frame 1 dt is smooth & unstalled
    requestAnimationFrame(t0 => {
      if (this.disposed) return;
      this.lastT = t0;
      this.raf = requestAnimationFrame(this.loop);
    });
  }

  /** 4CD (31.12.2026): the next race on the same course, nothing of it is loaded again (again.ts). False: it has to be loaded as before (online, the test run, or something went wrong). */
  async again(): Promise<boolean> {
    if (this.net || this.bench || this.disposed || !this.whole || this.state === 'loading') return false;
    const t0 = performance.now(), r = this.renderer, n = this.views.length, rest = () => new Promise<void>(res => setTimeout(res, 0)); cancelAnimationFrame(this.raf); this.running = false; this.state = 'loading';
    try {
      this.cb.onLoading(0.04, 'Richte die Strecke her …'); await rest();
      for (const p of this.pods) if (p.visual) { this.scene.remove(p.visual.group); p.visual.dispose(); }
      this.pods = []; this.humanOf.clear(); this.keys.clear(); clearWreckage(this.wreckage); this.debris.clear(); this.scrap.clear(); this.particles.clear(); this.tracks?.layer.clear(); this.shieldAmt.fill(0);
      this.whole(); this.world.restart();
      this.raceTime = this.acc = this.snowAcc = this.postTimer = this.wet = this.wetTarget = this.sevPrev = this.darkPrev = 0; this.countdown = 4; this.lastBeep = 99; this.finishShown = this.paused = this.envInit = false; this.pauseNote = '';
      this.cb.onLoading(0.12, 'Montiere Podracer …'); await rest(); this.createPods();
      for (const v of this.views) this.withView(v, () => { v.again(); v.audio.dispose(); this.audio = new AudioFX(this.profile.volume, v.pod.def, this.split ? (v.index ? 1 : -1) : 0); this.post.cut(); this.updateLens(0); });
      this.applyEnv(0, true); for (const v of this.views) this.withView(v, () => this.updateCamera(0.016));
      this.world.setLight(this.lightLevel); this.world.update(this.clock, this.camera.position, this.pods); this.updateVisuals(0.016); this.updateLights();
      for (const p of this.pods) if (!p.isPlayer) p.visual?.setDistance(10, true);
      const undo = this.pods.flatMap(p => !p.isPlayer && p.visual ? [showEveryKind(p.visual.group, true)] : []);
      try { for (const v of this.views) { r.setCanvasTarget(v.target); await v.post.warmup(r, d => this.cb.onLoading(0.3 + 0.7 * (this.views.indexOf(v) + d) / n, 'Wärme Grafik-Pipeline auf …')); v.post.mirror?.warmup(v.camera, this.pods); } } finally { undo.forEach(f => f()); }
      r.setCanvasTarget(this.views[0].target); for (const p of this.pods) if (!p.isPlayer) p.visual?.setDistance(p.pos.distanceTo(this.camera.position), false);
      if (this.disposed) return true; this.particles.clear(); this.state = 'countdown'; this.running = true; this.cb.onReady(); console.info(`[again] ${Math.round(performance.now() - t0)} ms`);
      requestAnimationFrame(t => { if (this.disposed) return; this.lastT = t; this.raf = requestAnimationFrame(this.loop); }); return true;
    } catch (e) { console.warn('[again]', e); return this.disposed; }
  }

  /** Places the canvases of the views in the window (session.ts → viewRects) and sizes them. The pixel budget of `computePixelRatio`
   *  is that of the whole window – the views share it. A view without a place (view 2 during the intro flight) is hidden. */
  private layoutViews(w: number, h: number) {
    const r = this.renderer, rects = viewRects(this.splitNow() ? this.session.layout : 'solo', w, h), pr = this.computePixelRatio(w, h);
    this.views.forEach((v, i) => {
      const rc = rects[i]; v.shown = !!rc; v.canvas.style.visibility = rc ? 'visible' : 'hidden';
      if (!rc) return;
      v.rect = rc; const st = v.canvas.style; st.left = rc.x + 'px'; st.top = rc.y + 'px'; st.width = rc.w + 'px'; st.height = rc.h + 'px';
      r.setCanvasTarget(v.target); r.setPixelRatio(pr); r.setSize(rc.w, rc.h, false); // (while it is the current target: the backend drops its old buffers)
      v.camera.aspect = rc.w / rc.h; v.camera.updateProjectionMatrix();
    });
    r.setCanvasTarget(this.views[0].target);
  }

  private computePixelRatio(w: number, h: number) {
    const gfx = this.profile.gfx;
    const raw = Math.min(window.devicePixelRatio || 1, 2) * gfx.renderScale;
    // Cap max pixel throughput to ~4.2M px (≈2720×1530) unless user explicitly pushed renderScale > 1.05
    const maxPx = gfx.renderScale > 1.05 ? 8_300_000 : 4_200_000;
    const px = w * h * raw * raw;
    return px > maxPx ? raw * Math.sqrt(maxPx / px) : raw;
  }

  createPods() {
    const prof = this.profile; const diff = DIFFICULTIES[prof.race.difficulty];
    type Entry = { def: typeof PODS[number]; isPlayer: boolean; view: PlayerView | null; human: Human | null; remote: boolean };
    const podDef = (id: string) => PODS.find(p => p.id === id) ?? PODS[0];
    let order: Entry[];
    if (this.net) { // online: the grid the host dealt – the same order (and so the same pod ids) on every machine
      const net = this.net;
      order = net.grid.map(e => {
        if ('ai' in e) return { def: podDef(e.ai), isPlayer: false, view: null, human: null, remote: !net.host }; // (the host computes the Gegner)
        const h = this.session.humans.find(x => x.slot === e.h)!, v = this.views.find(x => x.human === h) ?? null;
        return { def: podDef(h.podId), isPlayer: !!v, view: v, human: h, remote: !v };
      });
    } else {
      const humans: Entry[] = this.views.map(v => ({ def: podDef(v.human.podId), isPlayer: true, view: v, human: v.human, remote: false }));
      const n = Math.min(MAX_OPPONENTS, prof.race.opponents);
      const list: Entry[] = [];
      for (const def of pickRivals(humans.map(h => h.def.id), n)) list.push({ def, isPlayer: false, view: null, human: null, remote: false }); // Session 20: drawn afresh for every race from all other pods
      // the humans stand side by side in one row of the grid (splitscreen: player 1 left of player 2)
      const playerGrid = Math.min(n, Math.floor(n * 0.6)), at = humans.length > 1 ? Math.min(Math.floor(playerGrid / 3) * 3, Math.max(0, n - 1)) : playerGrid;
      order = list.slice(); order.splice(at, 0, ...humans);
    }
    const S = this.td.main.samples; const N = this.td.N;
    order.forEach((e, g) => {
      const row = Math.floor(g / 3), col = g % 3;
      let idx = this.td.startIdx - 6 - row * 13; // Session 16: 26 m between grid rows (pods are up to 22 m long)
      idx = this.td.main.closed ? ((idx % N) + N) % N : Math.max(0, idx);
      const s = S[idx]; const lat = (col - 1) * s.hw * 0.55;
      const pilot = PILOTS.find(p => p.id === e.def.pilotId) ?? PILOTS[0];
      const custom = e.human ? e.human.custom : undefined; // (online: a human of another machine in its own paint, on the Gegner's model)
      const colors = custom ? custom.colors : e.def.colors;
      const geo = this.profile.gfx.geometry;
      // player: saved paint, Style-Teile and the Tuning-Teile of the tuning steps · Gegner: paint pattern and Style-Teile by grid slot (look only)
      const podOpts = e.human ? { pattern: custom?.pattern, finish: custom?.finish, kit: custom?.kit, tune: custom?.tuning, partColor: custom?.partColor } : { pattern: (g + 1) % 6, kit: rivalKit(g * 31 + e.def.id.length * 7 + e.def.id.charCodeAt(0)) };
      const model = () => buildPodModel(e.def, colors, geo, this.profile.gfx.texRes, !e.isPlayer, podOpts, this.profile.gfx.parallax), vis = this.bench ? this.bench.aside(model) : model();
      this.scene.add(vis.group);
      const eLat = Math.min(1, Math.abs(lat) / s.hw);
      const gY = s.y - lat * s.bank + (1 - eLat * eLat) * 0.2 + 0.08;
      const pos = new THREE.Vector3(s.x + s.rx * lat, gY + HOVER, s.z + s.rz * lat);
      const skill = diff.skill * (0.7 + 0.3 * pilot.skill);
      const pod: PodState = {
        id: g, isPlayer: e.isPlayer, def: e.def, pilot, stats: effectiveStats(e.def.id, custom),
        name: e.human ? e.human.name : pilot.name, color: e.human ? e.human.color : pilot.color,
        pos, vel: new THREE.Vector3(), yaw: Math.atan2(s.tx, s.tz), yawRate: 0, steer: 0,
        path: 0, idx, lat, grounded: true, zeroG: false, air: 0, groundY: gY, prevGroundY: gY,
        engYL: 0, engYR: 0, engVL: 0, engVR: 0, engPL: 0, engPR: 0,
        input: { throttle: 0, brake: 0, steer: 0, boost: false, airbrake: false, repair: false },
        hpL: 100, hpR: 100, heat: 0, boosting: false, overheat: false, repairing: false, airbraking: false,
        lap: 0, passedMid: true, rel: 0, prog: 0, finished: false, finishTime: 0, lapStart: 0, lapTimes: [],
        dead: 0, invuln: 0, lastSafePath: 0, lastSafeIdx: idx, wrongWay: 0, roll: 0, pitch: 0, shake: 0, events: [], visual: vis,
        ai: e.human || e.remote ? null : { skill, speedF: diff.speed * (0.93 + 0.09 * pilot.skill), lineOff: Math.random() * 2 - 1, takeShortcut: Math.random() < skill * 0.75, boostUntil: 0, repairMode: false, noiseT: Math.random() * 100, rubber: 1, gridLat: lat },
        place: g + 1,
      };
      const rel = ((idx - this.td.startIdx) % N + N) % N;
      if (this.td.main.closed) { pod.rel = rel; pod.lap = rel > N / 2 ? -1 : 0; pod.prog = pod.lap * N + rel; }
      else { pod.rel = idx - this.td.startIdx; pod.prog = pod.rel; }
      if (e.remote) pod.remote = true;
      this.pods.push(pod);
      if (e.view) e.view.pod = pod;
      if (e.human) this.humanOf.set(pod, e.human);
    });
  }

  onKey = (e: KeyboardEvent) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    const rear = this.keymap.rear.includes(e.code);
    if (rear && !this.paused && this.state !== 'intro') e.preventDefault();
    if (e.repeat) return;
    if (!rear || (!this.paused && this.state !== 'intro')) this.keys.add(e.code);
    const kb = this.views.find(v => v.human.device.keyboard) ?? null; // (splitscreen: the keyboard belongs to one human)
    if (kb && this.keymap.view.includes(e.code) && !this.keymap.rear.some(key => this.keys.has(key))) {
      this.withView(kb, () => this.cycleCamera());
    }
    if (kb && this.keymap.reset.includes(e.code)) { e.preventDefault(); this.withView(kb, () => this.resetPlayer()); } // (Backspace must not page back in the browser)
    if (this.state === 'intro' && (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space')) { e.preventDefault(); this.beginRace(); return; }
    if (e.code === 'Escape' || e.code === 'KeyP') { this.setPaused(!this.paused); return; }
    if (!this.paused) for (const v of this.views) v.audio?.resume();
  };
  onKeyUp = (e: KeyboardEvent) => { this.keys.delete(e.code); };
  private onBlur = () => {
    this.blurred = true;
    this.keys.clear(); // the browser may deliver keyup to a different window
    for (const v of this.views) v.setRearView(false);
  };
  private onFocus = () => { this.blurred = false; };

  /** Intro flight (2026-11-23): the camera flies along the track in a loop, the pods wait on the grid, until `beginRace`. */
  startIntro() {
    this.flight = buildIntroFlight(this.td); this.flightDist = 0; this.flightRoll = 0; this.state = 'intro';
    for (const v of this.views) v.audio?.setFlyover(true);
  }
  /** „Rennen starten": cut from the flight to the starting grid, countdown. Does nothing outside the intro (button, Enter, gamepad can all call it). */
  beginRace() {
    if (this.state !== 'intro' || this.paused) return;
    this.state = 'countdown'; this.countdown = 4; this.lastBeep = -1;
    if (this.split) this.resize(); // (splitscreen: the intro flight was full screen in view 1 – now the window is shared)
    for (const v of this.views) this.withView(v, () => {
      this.camInit = false; this.cover = 0;
      this.prevStartBtn = true; this.prevResetBtn = true; this.prevCamBtn = true; // (the button that started the race is still held)
      this.audio.setFlyover(false); this.audio.resume();
      this.updateCamera(0.016); this.camera.fov = this.fovFor(this.profile.gfx.fov); this.camera.updateProjectionMatrix();
    });
  }
  /** the vertical field of view for the current view: in splitscreen a view wider than 16:9 keeps the horizontal view of 16:9 (session.ts) */
  private fovFor(fov: number) { return this.split ? viewFov(fov, this.camera.aspect) : fov; }
  cycleCamera() {
    if (this.cur.rearView) return;
    this.camMode = (this.camMode + 1) % CAMERA_NAMES.length;
    this.camInit = false;
    this.showMsg(CAMERA_NAMES[this.camMode], 1.2);
  }
  /** Reset key (2026-11-23): puts the player's pod back on the track – only while the race runs (`manualReset` in physics.ts). */
  resetPlayer() {
    if (this.paused || this.state !== 'race') return;
    if (manualReset(this.player)) { this.cur.stuckT = 0; this.cur.stuckShown = true; this.showMsg('ZURÜCK AUF DIE STRECKE', 1.6); this.audio.cues?.signal('reset'); }
  }
  /** What the player has to press for a reset: the key, and the gamepad button when a gamepad is connected ('' = nothing is bound). */
  private resetHint() {
    let pad = false; for (const g of navigator.getGamepads ? navigator.getGamepads() : []) if (g && (!this.split || g.index === this.cur.human.device.pad)) { pad = true; break; }
    const k = this.cur.human.device.keyboard ? keysLabel(this.keymap.reset) : '—', b = padLabel(this.padmap.reset), ks = k === '—' ? '' : k, bs = pad && b !== '—' ? b : '';
    return ks && bs ? `${ks} / ${bs}` : ks || bs;
  }
  /** Stuck or lost: after three seconds at walking pace or the wrong way round, the HUD names the reset key – once per episode. */
  private watchStuck(dt: number) {
    const pl = this.player, v = this.cur, lost = this.state === 'race' && pl.dead <= 0 && !pl.finished && (Math.hypot(pl.vel.x, pl.vel.z) < 6 || pl.wrongWay > 1.2);
    if (!lost) { v.stuckT = 0; v.stuckShown = false; return; }
    v.stuckT += dt;
    if (v.stuckT > 3 && !v.stuckShown) { v.stuckShown = true; const h = this.resetHint(); if (h) this.showMsg(`${h} = ZURÜCK AUF DIE STRECKE`, 3.5); }
  }
  showMsg(m: string, t = 2) { this.cur.showMsg(m, t); }
  /** a message for every human (start, weather, night) */
  showAll(m: string, t = 2) { for (const v of this.views) v.showMsg(m, t); }

  setPaused(p: boolean) {
    if (this.state === 'loading' || this.state === 'post' && this.finishShown) return;
    if (!p) this.pauseNote = '';
    if (p) for (const code of this.keymap.rear) this.keys.delete(code);
    this.paused = p; this.cb.onPause(p);
    for (const v of this.views) {
      if (p) v.setRearView(false);
      if (p) { if (!this.net) v.audio?.suspend(); } else { v.audio?.resume(); v.prevStartBtn = true; v.prevResetBtn = true; v.prevCamBtn = true; } // (a button held while resuming is not a new press)
    }
    if (!p) this.lastT = performance.now();
  }

  resize() {
    if (!this.renderer) return;
    const w = Math.max(1, this.container.clientWidth), h = Math.max(1, this.container.clientHeight);
    this.layoutViews(w, h); // (the particles' size cap follows the view's height: set per view in `render`)
  }

  /** Input of the current view's human: its keyboard (if it has it) and its gamepad. Single player: keyboard and the first gamepad found. */
  readInput() {
    const v = this.cur, dev = v.human.device, k = v.human.device.keyboard ? this.keys : NO_KEYS; const inp = this.player.input;
    // Session 10 layout: WASD drive · Space air brake / slide · Shift boost · arrows = attitude (←/→ 90° roll, ↑ dive, ↓ lift)
    const km = this.keymap; const on = (a: Action) => { const c = km[a]; for (let i = 0; i < c.length; i++) if (k.has(c[i])) return 1; return 0; };
    let steer = on('right') - on('left');
    let throttle = on('thrust');
    let brake = on('brake');
    let boost = on('boost') === 1;
    let airbrake = on('airbrake') === 1;
    let repair = on('repair') === 1;
    let rear = on('rear') === 1;
    let roll = on('rollRight') - on('rollLeft');
    let pitch = on('pitchUp') - on('pitchDown');
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    // splitscreen: a human whose gamepad is gone pauses the race (it comes back with the same index when it is plugged in again)
    if (this.split && dev.pad !== null && !pads[dev.pad]?.connected) { if (!this.paused && this.state !== 'post') { this.pauseNote = `Gamepad von ${v.human.name} getrennt – wieder anschließen, dann „Weiter".`; this.setPaused(true); } return; }
    for (const gp of pads) {
      if (!gp?.connected || (this.split && gp.index !== dev.pad)) continue;
      // Session 16: rebindable gamepad mapping (keymap.ts → PadMap); analog triggers / sticks stay analog
      const pm = this.padmap, pv = (a: Action) => padValue(gp, pm[a]);
      const st = pv('right') - pv('left'); if (Math.abs(st) > 0.02) steer = st;
      throttle = Math.max(throttle, pv('thrust')); brake = Math.max(brake, pv('brake'));
      if (pv('boost') > 0.5) boost = true; if (pv('airbrake') > 0.5) airbrake = true; if (pv('repair') > 0.5) repair = true;
      const rl = pv('rollRight') - pv('rollLeft'); if (Math.abs(rl) > 0.02) roll = rl;
      const pt = pv('pitchUp') - pv('pitchDown'); if (Math.abs(pt) > 0.02) pitch = pt;
      rear ||= pv('rear') > 0.5;
      const cam = pv('view') > 0.5; if (cam && !this.prevCamBtn && !rear) this.cycleCamera(); this.prevCamBtn = cam;
      const rs = pv('reset') > 0.5; if (rs && !this.prevResetBtn) this.resetPlayer(); this.prevResetBtn = rs;
      // Start pauses on the press, not while held: the menu's own Start = „Weiter" would otherwise pause again at once (usePadNav.tsx)
      { const st = !!gp.buttons[9]?.pressed; if (st && !this.prevStartBtn && !this.paused) this.setPaused(true); this.prevStartBtn = st; }
      break;
    }
    v.setRearView(rear && !this.blurred && !this.paused && this.player.dead <= 0);
    inp.steer = steer; inp.throttle = throttle; inp.brake = brake; inp.boost = boost; inp.airbrake = airbrake; inp.repair = repair; inp.pitch = pitch; inp.roll = roll;
  }

  loop = (now: number) => {
    if (this.disposed) return;
    this.raf = requestAnimationFrame(this.loop);
    if (this.bench) { if (!this.paused) this.bench.frame(this, now); return; } // (the test run keeps the clock itself)
    if (this.paused && !this.net) return; // (online the race goes on under the pause menu – the others are still flying)
    const gap = (now - this.lastT) / 1000; this.lastT = now;
    this.fps = this.meter.tick(gap); // (the real time, not the one the simulation is allowed to see)
    const dt = Math.min(gap, 0.05);
    this.update(dt); const t0 = performance.now();
    this.render(dt); this.govern(gap, performance.now() - t0);
  };

  /** 4E: takes something off the picture while the card misses the wanted frame rate, and gives it back (render/dynRes.ts). Not in splitscreen and not in the test run. */
  private readonly governor = new DynRes(); private asked = false;
  private govern(gap: number, cpu: number) {
    const g = this.profile.gfx, d = this.governor; if (!g.dynRes || this.split || this.bench || !(this.post instanceof NextPost)) { if (d.level) { d.reset(); this.easeAll(); } return; }
    const queue = (this.renderer.backend as unknown as { device?: { queue: { onSubmittedWorkDone(): Promise<unknown> } } }).device?.queue, t = performance.now();
    if (queue && !this.asked) { this.asked = true; void queue.onSubmittedWorkDone().then(() => { d.tail(performance.now() - t); this.asked = false; }); }
    d.tell = t => console.info(t); d.goal = g.fpsGoal ?? 60; d.floor = this.post.scales ? LOWEST : LAST_SHARP; if (d.tick(gap, cpu)) this.easeAll();
  }
  private easeAll() { const e = easeOf(this.governor.level); for (const v of this.views) v.post?.ease?.(e); this.particles.amount = this.profile.gfx.particles * e.particles; }

  update(dt: number) {
    this.clock += dt;
    // 2026-11-22: snow squalls loosen the trails in the powder again – a firm trail is fresh powder after about 2.5 minutes of full squalls
    if (this.td.snow && this.td.def.theme === 'ice' && this.env.gustAmt > 0.05 && this.state === 'race') {
      this.snowAcc += dt * this.env.gustAmt / 150;
      if (this.snowAcc >= 1 / 255) { const n = Math.floor(this.snowAcc * 255); this.td.snow.snowIn(n / 255); this.snowAcc -= n / 255; }
    }
    const frozen = this.state === 'countdown' || this.state === 'intro';
    if (this.state === 'intro') {
      this.flightSpeed = this.flight!.speedAt(this.flightDist); this.flightDist += this.flightSpeed * dt;
    } else if (this.state === 'countdown') {
      if (this.net) this.netClock(dt); else this.countdown -= dt;
      const c = Math.ceil(this.countdown);
      if (c !== this.lastBeep && c <= 3 && c >= 1) { this.audio.cues?.signal('tick'); this.lastBeep = c; }
      if (this.countdown <= 0) { this.state = 'race'; this.audio.cues?.signal('go'); this.showAll('LOS!', 1.2); for (const p of this.pods) p.lapStart = 0; }
    } else if (this.net && this.goAt) this.raceTime = Math.max(this.raceTime, (this.net.client.now() - this.goAt) / 1000); // (online: the relay's clock – the same race time on every machine)
    else this.raceTime += dt;

    if (this.state === 'intro') { /* the pods wait; the overlay's button, Enter and the gamepad's Start / A end the intro (RaceView, onKey, usePadNav) */ }
    else for (const v of this.views) { // (a human who is home – or still flying when the race is over – is flown by the autopilot)
      if (v.pod.finished || this.state === 'post' || this.bench) { if (!v.pod.ai) v.pod.ai = AUTO_PILOT(); }
      else if (this.paused) { const i = v.pod.input; i.throttle = 0; i.brake = 0; i.steer = 0; i.boost = false; i.airbrake = false; i.repair = false; i.pitch = 0; i.roll = 0; } // (online, pause menu open)
      else this.withView(v, () => this.readInput());
    }
    const humans = this.humans, targets = this.net ? this.allHumans : humans; // (online: the humans of every machine are the Gegner's targets)
    for (const p of this.pods) {
      if (p.ai && !p.remote && (!p.isPlayer || p.finished || this.state === 'post' || this.bench)) aiInputs(p, this.td, this.pods, this.raceTime, p.isPlayer ? null : targets);
      if (frozen) p.input.boost = false;
    }
    if (this.net) this.netFollow(dt, frozen); // pods computed elsewhere: their state at the moment INTERP_DELAY s ago
    // physics substeps
    this.acc += dt; const h = 1 / 120; let steps = 0;
    while (this.acc >= h && steps < 6) {
      for (const p of this.pods) if (!p.remote) { const own = p.isPlayer; stepPod(p, own ? this.open : this.td, h, this.raceTime, this.gripMul, frozen, this.heatMul); if (own) { landDrag(p, this.open, h, podParams(p).vmax0); landEdge(p, this.open); } } // (2OD: only people fly beside the road · 2OH: and crash where it ends)
      this.podCollisions();
      this.acc -= h; steps++;
    }
    if (this.acc > h * 2) this.acc = 0; // prevent spiral-of-death after tab switch

    // hazards
    for (const hz of this.td.hazards) {
      const ph = (((this.raceTime + hz.phase) % hz.period) + hz.period) % hz.period;
      hz.state = frozen ? 0 : ph < hz.period * hz.duty ? 1 : ph > hz.period - 1 ? 0.5 : 0;
      if (hz.state < 1) continue;
      for (const p of this.pods) {
        if (p.dead > 0 || p.remote) continue;
        const dx = p.pos.x - hz.x, dz = p.pos.z - hz.z;
        if (dx * dx + dz * dz > hz.r ** 2 || p.pos.y > hz.y + 18) continue;
        const P = podParams(p);
        if (p.invuln <= 0) applyDamage(p, 'both', 12 * dt * P.sturdy, 'heat');
        p.heat = Math.min(1, p.heat + 0.55 * dt); p.vel.y += 28 * dt; p.shake = Math.min(1, p.shake + dt * 1.5);
        const pv = this.viewOf(p); if (pv && pv.messageT <= 0) pv.showMsg(this.td.def.theme === 'lava' ? 'LAVA-SCHLOT!' : 'GEYSIR!', 0.8);
      }
    }
    // set pieces
    for (const f of this.world.setPieces.update(this.clock, this.raceTime, this.pods, dt, frozen, !!this.net && !this.net.host)) {
      let dMin = Infinity; // One world sound, one dust cloud, individual shake and messages.
      for (const v of this.views) this.withView(v, () => {
        const d = Math.hypot(f.x - this.player.pos.x, f.z - this.player.pos.z); dMin = Math.min(dMin, d);
        if (f.type === 'dust') { if (d < 140) this.player.shake = Math.min(1, this.player.shake + 0.55 * (1 - d / 140)); }
        else if (f.type === 'slam') { if (d < 165) this.player.shake = Math.min(1, this.player.shake + 0.25 * (1 - d / 165)); }
        else if (f.type === 'ice') { if (d < 600) this.showMsg('EISBRUCH!', 2); }
        else if (f.type === 'collapse' && d < 600) this.showMsg('STEINSCHLAG!', 2);
      });
      const reach = f.type === 'dust' ? 140 : f.type === 'slam' ? 165 : 460;
      if (dMin < reach) this.audio.cues?.impact(f.type, 54 * f.strength * (1 - dMin / reach) ** 2, this.soundPan(f.x, f.z));
      if (f.type === 'dust' && dMin < 340) this.particles.dust(this.tmpV.set(f.x, f.y, f.z), ZERO, this.dustCol, 18);
      else if (f.type === 'ice' && dMin < 380) this.particles.dust(this.tmpV.set(f.x, f.y, f.z), ZERO, C_ICE, 22);
    }
    // what breaks on the road, on every machine alike (breakage/, plan step 2H)
    this.tell(this.world.breakage.step(this.raceTime * 1000, dt, frozen ? [] : this.pods, this.net?.slot ?? 0)); if (this.net?.host) this.tell(this.world.breakage.cues(this.td));
    // deaths / finish
    for (const p of this.pods) {
      if (p.remote) continue; // (its own machine puts it back and sees it home)
      if (tickRespawn(p, this.td, dt) === 'patched' && p.visual) {
        p.visual.clearMarks?.();
        for (const source of p.visual.smoke) source.reset(); // a manual reset keeps the original damage
      }
      if (!p.finished && !frozen) {
        const done = this.td.main.closed ? p.lap >= this.profile.race.laps : p.rel >= this.td.finishIdx - this.td.startIdx;
        if (done) {
          p.finished = true; p.finishTime = this.raceTime;
          if (!this.td.main.closed) p.lapTimes.push(this.raceTime);
          const pv = this.viewOf(p);
          if (pv) { const place = this.pods.filter(q => q.finished).length; pv.showMsg(place === 1 ? 'SIEG!' : `ZIEL – Platz ${place}`, 5); pv.audio.cues?.signal(place === 1 ? 'victory' : 'finish'); }
        }
      }
      const pv = p.isPlayer && this.td.main.closed ? this.viewOf(p) : null;
      if (pv && p.lapTimes.length && p.lapTimes.length !== pv.lapsShown) {
        pv.lapsShown = p.lapTimes.length;
        if (!p.finished) {
          const last = p.lap === this.profile.race.laps - 1;
          pv.showMsg(last ? 'LETZTE RUNDE!' : `Runde ${p.lap + 1}`, 2); pv.audio.cues?.signal(last ? 'last' : 'lap');
        }
      }
    }
    // the race is over when every human is home – splitscreen: at the latest SPLIT_GRACE s after the first (session.ts)
    // online: the host decides it for everybody (`end`)
    if (this.state === 'race' && (!this.net || this.net.host) && raceOver(this.net ? this.allHumans : humans, this.raceTime)) { this.state = 'post'; this.postTimer = 0; }
    // standings (in-place place calculation without cloning array unless finishing/HUD)
    for (const me of humans) {
      let rank = 1;
      for (let i = 0; i < this.pods.length; i++) {
        const q = this.pods[i]; if (q === me || q.dead > 1e8) continue; // (online: a human who left the race)
        const ahead = (q.finished && me.finished) ? q.finishTime < me.finishTime : q.finished ? true : me.finished ? false : q.prog > me.prog;
        if (ahead) rank++;
      }
      me.place = rank;
    }

    if (this.state === 'post') {
      this.postTimer += dt;
      const allDone = this.pods.every(p => p.finished);
      if (!this.finishShown && (this.postTimer > 6 || (allDone && this.postTimer > 3))) {
        this.finishShown = true;
        const sorted = [...this.pods].sort((a, b) => (a.finished && b.finished) ? a.finishTime - b.finishTime : a.finished ? -1 : b.finished ? 1 : b.prog - a.prog);
        sorted.forEach((p, i) => (p.place = i + 1));
        const res = this.results(sorted);
        if (this.net?.host) this.net.client.send({ k: 'end', results: res } satisfies NetMsg);
        this.cb.onFinish(res);
      }
    }

    for (const v of this.views) if (v.shown) this.withView(v, () => this.updateCamera(dt));
    if (!frozen) this.td.snow?.settle(dt, this.env.wind);
    this.updateVisuals(dt);
    this.updateLights(); this.updateShields(dt);
    this.world.plants?.falls(dt, this.particles); this.world.breakage.look(this.particles, this.camera.position); this.particles.update(dt, this.camera.position, this.clock); this.stirDust(dt); this.debris.update(dt); this.scrap.update(dt);
    this.wreckage.update(dt, this.world.heightAt);
    for (const v of this.views) v.trackCam(dt);
    { // tracks in loose ground: the flat stripes (groundTracks.ts) and, with the dynamic ground, their relief around the camera (sandDeck.ts)
      const sand = this.world.sand; // (splitscreen: no dynamic ground – Game.splitGfx)
      if (sand) sand.follow(this.camera, this.tracks?.layer ?? null, this.clock);
      if (this.tracks) { if (this.state === 'race' || this.state === 'post') this.tracks.layer.step(this.pods, this.td, this.clock, sand?.sink); this.tracks.update(this.clock); }
      if (sand) sand.settle(dt, furrowLife(this.td.def.theme, this.env.wind, this.sandLife === Infinity)); // (plan step 2I: every world and every wind at its own pace)
    }
    this.world.lava?.update(this.camera, dt, this.td, this.state === 'race' || this.state === 'post' ? this.pods : null, this.sea.wind);
    STARTLIGHT.value = this.state === 'race' || this.state === 'post' ? 1 : 0; // (red until the race is on)
    this.world.setLight(this.lightLevel); this.world.update(this.clock, this.camera.position, this.pods);
    this.sky.uniforms.time.value = this.clock;
    { // lightning and gust sheets are placed round one camera: in splitscreen the views take turns, frame by frame
      const wv = this.views[this.split ? this.frameNo++ % this.views.length : 0];
      this.weather.update(dt, this.clock, wv.camera, frozen, vol => this.views[0].audio.thunder(vol), near => { if (near > 0.5) for (const v of this.views) v.pod.shake = Math.min(1, v.pod.shake + (near - 0.5) * 0.9); });
    }
    for (const v of this.views) { // roof over the viewer (the player – in the intro the flying camera): fades rain, lens drops, rain audio
      const pl = v.pod, fly = this.state === 'intro', ps = fly ? this.td.main.samples[this.flight!.sampleAt(this.flightDist)] : this.td.paths[pl.path].samples[pl.idx];
      v.cover += ((underRoof(ps) && (fly || !pl.upper) ? 1 : 0) - v.cover) * Math.min(1, dt * 5);
    }
    this.particles.setAmbientFade(1 - this.cover);
    this.applyEnv(dt);
    { // drifting sand (terrainMaterial.ts `driftVeil`): the veils travel with the wind – faster and thicker in a storm, in pulses with
      // the gusts, hardly any under a roof
      const w = this.env.wind, v = (5 + 15 * w) * dt;
      const airborne = this.td.def.theme === 'ice' ? 1 : this.wxQ * (1 - this.env.rain) * Math.min(1, w * 3);
      DRIFT.amount.value = Math.min(1, 0.28 + 0.8 * w + 0.35 * this.env.gustAmt) * (0.75 + 0.25 * this.weather.gust) * (1 - 0.8 * this.cover) * airborne;
      DRIFT.shift.value.x += WIND_DIR[0] * v; DRIFT.shift.value.y += WIND_DIR[1] * v;
      this.sea.update(dt, w, this.env.rain, this.weather.gust * this.env.gustAmt);
      surfaceWeather(this.sea,this.clock);
    }
    const water = this.world.water;
    if (water) {
      water.follow(this.camera);
      if (this.state === 'race' || this.state === 'post') water.press(this.pods, this.open);
      // Outside a wet basin there is no need to solve rain on an invisible window.
      const p = this.player, sample = groundUnder(this.open, p);
      const wet = sample?.lake && !sample.roof && splashes(surfaceOf(sample.surf));
      water.settle(dt, wet ? this.sea : undefined);
    }
    for (const v of this.views) this.withView(v, () => {
      if (this.env.wind > 0.6 && this.cover < 0.5 && this.state === 'race') this.player.shake = Math.max(this.player.shake, this.weather.gust * (this.env.wind - 0.5) * 0.22); // storm gusts buffet the pod
      this.updateLens(dt); this.watchStuck(dt);
      if (this.messageT > 0) this.messageT -= dt; if (this.ramT > 0) this.ramT -= dt;
      this.flash = Math.max(0, this.flash - dt * 2);
      this.updateAudio(dt);
    });

    this.hudTimer += dt;
    if (this.hudTimer > 0.085) { this.hudTimer = 0; for (const v of this.views) this.withView(v, () => this.cb.onHud(this.hud(), v.index)); }
    this.mapTimer += dt;
    if (this.mapTimer > 0.065) { this.mapTimer = 0; for (const v of this.views) this.withView(v, () => this.drawMinimap()); }
    if (this.net) this.netSend(dt);
  }

  // ------------------------------------------------------------------------------------------------ online (2026-12-12, ADR 0004)
  /** Countdown online: the host gives the green light (`go`, on the relay's clock) once every human has loaded – or after LOAD_WAIT s;
   *  every machine counts down to that moment, so the race time is the same everywhere. */
  private netClock(dt: number) {
    const net = this.net!;
    if (!this.goAt && net.host) {
      this.waitT += dt;
      const all = this.session.humans.every(h => this.outSlots.has(h.slot ?? -1) || net.loaded.has(h.slot ?? -1));
      if (all || this.waitT > LOAD_WAIT) { this.goAt = net.client.now() + GO_LEAD * 1000; net.client.send({ k: 'go', at: this.goAt } satisfies NetMsg); }
    }
    if (!this.goAt) { this.countdown = 9; for (const v of this.views) if (v.messageT < 0.2) v.showMsg('WARTE AUF DIE ANDEREN SPIELER …', 0.5); return; }
    this.countdown = (this.goAt - net.client.now()) / 1000;
  }
  /** What the relay passes on during the race: states of foreign pods, the green light, the result, humans who left. */
  private onNet(m: RelayMsg) {
    if (m.t === 'gone') { this.dropHuman(m.slot); return; }
    if (m.t !== 'msg' || !m.d || typeof m.d !== 'object') return;
    const d = m.d as NetMsg;
    if (d.k === 'snap') {
      for (const row of d.p) {
        const p = this.pods[row[0]]; if (!p || !p.remote || (this.humanOf.get(p)?.slot ?? 0) !== m.from) continue; // (only the machine that computes a pod speaks for it)
        let b = this.bufs.get(p.id); if (!b) { if (p.dead > 1e8) continue; b = new SnapBuffer(); this.bufs.set(p.id, b); }
        b.push(d.ts, row); const lt = d.l?.[row[0]]; if (lt) p.lapTimes = lt;
      }
    } else if (d.k === 'go' && m.from === 0) this.goAt = d.at;
    else if (d.k === 'end' && m.from === 0 && !this.finishShown) { this.state = 'post'; this.finishShown = true; this.cb.onFinish(d.results); }
    else if (d.k === 'quit') this.dropHuman(m.from);
    else { const e = trackEvent(d); if (e) this.world.breakage.take(e, m.from); }
  }
  /** what happened to the track on this machine goes to the others */
  private tell(news: (TrackEvent | null)[]) { if (this.net) for (const e of news) if (e) this.net.client.send(e satisfies NetMsg); }
  /** Pods computed elsewhere take their state of INTERP_DELAY s ago; one that just blew up blows up here too. */
  private netFollow(dt: number, frozen: boolean) {
    const t = this.net!.client.now() / 1000 - INTERP_DELAY, row = this.netRow;
    for (const p of this.pods) {
      if (!p.remote) continue;
      const b = this.bufs.get(p.id); if (!b || !b.sample(t, row)) continue;
      const was = p.dead; unpackPod(row, p);
      // The relay carries valve state, not nozzle pressure. Remote racers skip stepPod.
      updateBoostPressure(p, dt, frozen);
      if (was <= 0 && p.dead > 0) p.events.push({ type: 'explode', strength: 1, x: p.pos.x, y: p.pos.y, z: p.pos.z, nx: 0, nz: 0 });
    }
  }
  /** The own pods (the host: also the Gegner) go out SEND_HZ times a second, stamped on the relay's clock. */
  private netSend(dt: number) {
    this.snapAcc += dt; if (this.snapAcc < 1 / SEND_HZ) return;
    this.snapAcc = this.snapAcc > 0.1 ? 0 : this.snapAcc - 1 / SEND_HZ;
    const rows: number[][] = [], laps: Record<string, number[]> = {};
    for (const p of this.pods) if (!p.remote) { rows.push(packPod(p)); if (p.lapTimes.length) laps[p.id] = p.lapTimes; }
    this.net!.client.send({ k: 'snap', ts: this.net!.client.now() / 1000, p: rows, l: laps } satisfies NetMsg);
  }
  /** A human left the race (or the room): its pod is gone from the track, the standings and the end of the race. */
  private dropHuman(slot: number) {
    if (this.outSlots.has(slot)) return; this.outSlots.add(slot);
    for (const [p, h] of this.humanOf) if (h.slot === slot && p.remote) {
      this.bufs.delete(p.id); p.dead = 1e9; p.finished = false;
      for (const v of this.views) v.showMsg(`${h.name} hat das Rennen verlassen`, 2.5);
    }
  }

  private soundPan(x: number, z: number) {
    const origin = this.state === 'intro' ? this.camera.position : this.player.pos;
    const right = this.cur.soundRight;
    return panAt(x - origin.x, z - origin.z, right.x, right.z);
  }

  /** The current view's sound: its own engine, hits, boost alarm. World, weather, the Gegner and the countdown play in view 1 only
   *  (splitscreen: one `AudioFX` per view, plan 2026-12-12). */
  private updateAudio(dt: number) {
    const v = this.cur, world = v.index === 0;
    const fly = this.state === 'intro', pp = fly ? this.camera.position : this.player.pos; // the listener: the player's pod – in the intro the flying camera
    const right = v.soundRight.set(1, 0, 0).applyQuaternion(this.camera.quaternion);
    const velocity = fly ? v.ambVel : this.player.vel;
    let nd = 1e9, os = 0, pack = 0, closing = 0, pan = 0, rival = PODS[0], pressure = 0, health = 1;
    for (const p of this.pods) {
      if (p === this.player || p.dead > 0) continue;
      const d = p.pos.distanceTo(pp);
      if (d > 170) continue;
      const dx = p.pos.x - pp.x, dz = p.pos.z - pp.z;
      const vx = p.vel.x - velocity.x, vz = p.vel.z - velocity.z;
      const approach = closingSpeed(dx, dz, vx, vz);
      if ((!fly || world) && d < 17 && this.clock > v.flybyT && approach > 4 && Math.hypot(vx, vz) > 9) {
        const speed = Math.hypot(vx, vz);
        this.audio.cues?.pass(Math.min(1, speed / 38) * (1 - d / 24),
          passPan(dx, dz, vx, vz, right.x, right.z), false, driveVoice(p.def), speed);
        v.flybyT = this.clock + 1.4;
      }
      if (!world || p.isPlayer) continue; // the second local engine already has its own voice
      if (d < 70) pack++;
      if (d < nd) {
        nd = d; os = Math.hypot(p.vel.x, p.vel.z); closing = approach;
        pan = this.soundPan(p.pos.x, p.pos.z); rival = p.def;
        pressure = boostThrust(p); health = (p.hpL + p.hpR) / 200;
      }
    }
    this.audio.setRivals(closing, pack, pan, rival, pressure, health);
    let geyserW = 0, rotorW = 0, rotorHz = 2, ventPan = 0, rotorPan = 0;
    if (world) {
      for (const hz of this.td.hazards) {
        if (hz.state <= 0) continue;
        const d = Math.hypot(hz.x - pp.x, hz.z - pp.z);
        const weight = (1 - d / 130) * (hz.state >= 1 ? 1 : 0.35);
        if (weight > geyserW) { geyserW = weight; ventPan = this.soundPan(hz.x, hz.z); }
      }
      for (const cs of this.world.cascades) {
        const d = Math.hypot(cs.x - pp.x, cs.z - pp.z);
        const weight = (1 - d / 135) * 0.72;
        if (weight > geyserW) { geyserW = weight; ventPan = this.soundPan(cs.x, cs.z); }
      }
      for (const sp of this.td.setPieces) {
        if (sp.type !== 'rotor' && sp.type !== 'bridge') continue;
        const d = Math.hypot(sp.x - pp.x, sp.z - pp.z);
        if (d < 145) {
          const w = 1 - d / 145;
          if (w > rotorW) { rotorW = w; rotorPan = this.soundPan(sp.x, sp.z); rotorHz = sp.type === 'rotor' ? (Math.abs(sp.speed) * sp.arms) / (Math.PI * 2) * 2.2 : 1.4; }
        }
      }
      this.world.nearAudio(pp, this.lifeAudio, right); this.worldAudio.pipes = this.world.howl(pp);
    }
    const wa = world ? this.worldAudio : QUIET_WORLD;
    if (world) {
      wa.themeId = this.td.def.theme; wa.geyser = geyserW; wa.rotor = rotorW; wa.rotorHz = rotorHz;
      wa.ventPan = ventPan; wa.rotorPan = rotorPan; Object.assign(wa, this.lifeAudio);
    }
    {
      const pl = this.player, ps = fly ? this.td.main.samples[this.flight!.sampleAt(this.flightDist)] : this.td.paths[pl.path].samples[pl.idx];
      const enc = ps && (fly || !pl.upper) ? (underRoof(ps) ? 1 : (ps.hL > 0 ? 0.35 : 0) + (ps.hR > 0 ? 0.35 : 0)) : 0;
      const axis = right.x * Math.cos(pl.yaw) - right.z * Math.sin(pl.yaw);
      const cross = Math.abs(pl.vel.x * Math.cos(pl.yaw) - pl.vel.z * Math.sin(pl.yaw));
      this.audio.setEnv(Math.max(pl.slideK ?? 0, Math.min(1, cross / 24)), enc,
        world ? this.env.rain * (1 - 0.85 * this.cover) : 0,
        world ? Math.min(1, this.env.wind * (0.55 + 0.45 * this.weather.gust) + (this.env.gust !== 'none' ? 0.15 : 0)) : 0,
        surfaceOf(pl.upper ? SURF.deck : ps?.surf).id, v.inCockpit, axis);
      const rc = Math.abs(pl.rollCtl ?? 0);
      if (rc > 0.5 && this.prevRoll <= 0.5) this.audio.cues?.pass(0.72, Math.sign(pl.rollCtl!) * 0.79, true);
      this.prevRoll = rc;
    }
    { const pl = this.player; this.audio.setBoostAlarm(this.state === 'race' ? boostAlarmLevel(pl.heat, pl.boosting, pl.overT ?? 0, pl.overheat) : 0); } // warning tone: the boost is close to its maximum
    this.audio.update(fly ? this.flightSpeed * 0.87 : Math.hypot(this.player.vel.x, this.player.vel.z), fly ? 0 : this.player.input.throttle, fly ? 0 : boostThrust(this.player), nd, os, wa, dt, this.player);
  }


  podCollisions() { collidePods(this.pods, this.raceTime, this.td); }

  updateVisuals(dt = 0.016) {
    this.particles.setFrameDt(dt);
    // 2026-12-05: the billows of dust and smoke are shaded by the sun – as far as there is direct light (not at night, in a storm, under a roof)
    this.particles.setLight(this.sunDir, (this.sunBaseI - 0.9) / 1.8 * (1 - this.cover));
    // (splitscreen: what is spawned ahead of the player is spawned ahead of every human; distances count to the nearest camera)
    for (const view of this.views) this.withView(view, () => this.aheadOfPlayer(dt));
    for (let i = 0; i < this.world.emitters.length; i++) {
      const e = this.world.emitters[i];
      if (this.camDist2(e.x, e.z) < 420 * 420) this.particles.vent(this.tmpV.set(e.x, e.y, e.z), e.type);
    }
    for (let i = 0; i < this.td.hazards.length; i++) {
      const hz = this.td.hazards[i]; if (hz.state <= 0) continue;
      if (this.camDist2(hz.x, hz.z) > 320 * 320) continue;
      if (hz.state >= 1) {
        for (let k = 0; k < 2; k++) this.particles.fire(this.tmpV.set(hz.x + (Math.random() - 0.5) * hz.r, hz.y + 0.5, hz.z + (Math.random() - 0.5) * hz.r), this.tmpV2.set(0, 60, 0));
        if (Math.random() < 0.25) this.particles.smoke(this.tmpV.set(hz.x, hz.y + 4, hz.z), this.tmpV2.set(0, 20, 0), 0.6);
      } else if (Math.random() < 0.2) this.particles.sparks(this.tmpV.set(hz.x, hz.y + 0.4, hz.z), UP, ZERO, 2);
    }

    for (let pi = 0; pi < this.pods.length; pi++) {
      const p = this.pods[pi];
      const dist = this.camDist(p.pos);
      const near = dist < 340;
      const pv = this.viewOf(p); // (a human's events go to its own view: sound, message, hit marks, ram display)
      if (p.events.length) { if (pv) this.withView(pv, () => this.podEvents(p, dist, near)); else this.podEvents(p, dist, near); }
      p.events.length = 0;
      this.podLook(p, dist, dt);
    }
  }

  /** distance from a point to the nearest camera of any view */
  private camDist(q: THREE.Vector3) { let d = Infinity; for (const v of this.views) d = Math.min(d, v.camera.position.distanceTo(q)); return d; }
  /** paint of a pod: a human's own, a Gegner's factory colours */
  private colorsOf(p: PodState): [string, string, string] | string[] { return this.humanOf.get(p)?.custom.colors ?? p.def.colors; }

  /** Particles spawned ahead of the current view's player: star dust in a zero-G tube, motes in a mine, rain bursting on the road. */
  private aheadOfPlayer(dt: number) {
    if (this.wxQ && this.cover < 0.5 && this.state === 'race' && (this.world.sand || this.env.gust === 'dust')) {
      const p = this.player, wind = this.env.wind * this.wxQ * (1 - this.env.rain);
      this.cur.dust.step(dt, this.td.paths[p.path], p.idx, this.weather.wind, wind, this.weather.gust, this.particles, this.dustCol);
    }
    // Session 16 – zero-G: drifting star dust in the tube streaks past the camera (sense of speed and of floating)
    { const pl = this.player;
      if (pl.zeroG && dt > 0) {
        const path = this.td.paths[pl.path], S = path.samples;
        for (let i = 0; i < 4; i++) {
          let k = pl.idx + 12 + Math.floor(Math.random() * 60); k = path.closed ? k % S.length : Math.min(S.length - 1, k);
          const s = S[k], a = Math.random() * Math.PI * 2, r = (0.25 + Math.random() * 0.75) * (s.hw + 0.5);
          this.particles.add.spawn(this.tmpV.set(s.x + s.rx * Math.cos(a) * r, s.y + 7 + Math.sin(a) * r * 0.8, s.z + s.rz * Math.cos(a) * r), ZERO, 1.1, 0.2, 0.2, this.barrierGlow, this.barrierGlow, 0.6, 0, 0);
        }
      }
    }
    // 2026-12-05 – Oovo IV (user: "mehr atmosphere", "feiner aufwirbelnder mondstaub"): dust hangs in the air of the mines. Motes in
    // the light of the sodium lamps are spawned across the cave ahead of the player and streak past the camera.
    { const pl = this.player, path = this.td.paths[pl.path], S = path.samples, s0 = S[pl.idx];
      let n = dt > 0 && s0 ? mineMotes(s0.roof > 0 && !pl.upper, s0.tun ?? 0, this.moonDusty, this.particles.fine) * this.particles.amount * this.particles.rateScale : 0;
      if (n > 0) {
        const col = this.wakeColor(surfaceOf(SURF.regolith)) ?? this.dustCol; dustShade(true, 3, 1, this.moonShade);
        for (n = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); n > 0; n--) {
          let k = pl.idx + 6 + Math.floor(Math.random() * 64); k = path.closed ? k % S.length : Math.min(S.length - 1, k);
          const s = S[k]; if (!(s.roof > 0 && s.tun === 3)) continue; // the cave ends ahead
          const lat = (Math.random() * 2 - 1) * (s.hw - 1);
          this.particles.mote(this.tmpV.set(s.x + s.rx * lat, s.y + s.ramp + 0.5 + Math.random() * Math.min(16, s.roof - 2), s.z + s.rz * lat), col, this.moonShade);
        }
      }
    }
    // rain drops bursting on the road ahead of the player (count follows the rain intensity)
    if (this.env.rain > 0.08 && dt > 0 && this.wxQ > 0 && this.cover < 0.5) {
      const pl = this.player, path = this.td.paths[pl.path], S = path.samples, n = Math.round(this.env.rain * 20 * this.wxQ * Math.min(1.2, this.particles.amount) * this.particles.rateScale + Math.random());
      for (let i = 0; i < n; i++) {
        let k = pl.idx - 3 + Math.floor(Math.random() * 46); k = path.closed ? ((k % S.length) + S.length) % S.length : Math.max(0, Math.min(S.length - 1, k));
        const s = S[k]; if (s.gap || underRoof(s)) continue; const lat = (Math.random() * 2 - 1) * s.hw, x = s.x + s.rx * lat, z = s.z + s.rz * lat;
        this.particles.splash(this.tmpV.set(x, roadSurfaceAt(path, k, x, z).y + 0.07, z), this.methaneSpray ?? undefined);
      }
      // … and on the engines of the own pod: along the top of each nacelle, from the nozzle forward
      const v = pl.visual, jets = v?.exhaustLocal.length ?? 0;
      if (v && jets && pl.dead <= 0) for (let i = Math.round(n * 0.22); i > 0; i--) {
        v.exhaustWorld(Math.floor(Math.random() * jets), this.clock, this.tmpV, this.tmpV3, 0); const back = Math.random() * 3.4;
        this.tmpV.addScaledVector(this.tmpV3, -back); this.tmpV.y += 0.62; this.tmpV.x += (Math.random() - 0.5) * 0.8; this.tmpV.z += (Math.random() - 0.5) * 0.8;
        this.particles.splash(this.tmpV, this.methaneSpray ?? undefined, pl.vel);
      }
    }
  }

  /** What a pod's events of this frame show and sound like (a human's: in its own view – `cur`). */
  private podEvents(p: PodState, dist: number, near: boolean) {
    const v = p.visual!;
      for (let ei = 0; ei < p.events.length; ei++) {
        const e = p.events[ei];
        this.tmpV.set(e.x, e.y, e.z);
        if (e.type === 'wall' || e.type === 'obstacle' || e.type === 'pod') {
          if (e.type === 'wall') this.tell([this.world.breakage.rail(p, e.strength, this.raceTime * 1000, this.net?.slot ?? 0)]);
          if (near) {
            this.particles.sparks(this.tmpV, this.tmpV2.set(e.nx, 0.3, e.nz), p.vel, 8 + e.strength * 0.8);
            if (e.type === 'wall') this.world.flashField(e.x, e.y + 0.6, e.z, e.strength);
          }
          if (p.isPlayer || dist < 140) this.audio.cues?.impact(e.type, e.strength, this.soundPan(e.x, e.z), p.isPlayer ? 0 : dist);
          if (p.isPlayer && e.strength > 5 && v.hitMark) { // Treffermarke where the hit landed (this step's pose: the model still stands where it was last frame)
            worldToBody(p, v.body.position.z, this.tmpV2.set(e.x, e.y, e.z)); v.hitMark(this.tmpV2.x, this.tmpV2.y, this.tmpV2.z, e.strength);
          }
          // 2026-11-25 (user: "Gegner nehmen keinen Schaden wenn ich sie ramme"): the player hit a Gegner and it lost hull – the hit
          // shows ON the Gegner (sparks and a dark puff at its flank, a Treffermarke on its hull) and the HUD names it and its engines
          if (p.isPlayer && e.type === 'pod' && e.pod && (e.dealt ?? 0) > 0) {
            const o = e.pod, ov = o.visual, rO = podCollision(o.def).halfW * 0.8, wx = o.pos.x + e.nx * rO, wz = o.pos.z + e.nz * rO;
            this.ramPod = o; this.ramT = 3.5;
            this.particles.sparks(this.tmpV.set(wx, o.pos.y, wz), this.tmpV2.set(-e.nx, 0.5, -e.nz), o.vel, 6 + e.dealt! * 0.8);
            if (e.dealt! > 3) this.particles.ramPuff(this.tmpV.set(wx, o.pos.y, wz), o.vel, Math.min(1, e.dealt! / 22));
            if (ov?.hitMark) { worldToBody(o, ov.body.position.z, this.tmpV2.set(wx, o.pos.y, wz)); ov.hitMark(this.tmpV2.x, this.tmpV2.y, this.tmpV2.z, e.strength); }
          }
        } else if (e.type === 'break') {
          if (e.ref) this.tell([this.world.breakage.broke(e.ref, p.vel, e.nx, e.nz, this.raceTime * 1000, this.net?.slot ?? 0)]);
          if (p.isPlayer || dist < 130) this.audio.cues?.impact('break', 18 + 9 * e.strength, this.soundPan(e.x, e.z), p.isPlayer ? 0 : dist);
        } else if (e.type === 'land') {
          if (near) this.particles.dust(this.tmpV, p.vel, this.dustCol, 8);
          if (p.isPlayer) this.audio.cues?.impact('land', e.strength, 0, 0, surfaceOf(groundUnder(this.open, p)?.surf).id);
        } else if (e.type === 'explode') {
          if (!p.remote) this.tell(this.world.breakage.blast(e.x, e.y, e.z, 15, 24, this.raceTime * 1000, this.net?.slot ?? 0));
          if (dist < 480) { // the pod flies apart in its own colours
            this.particles.explosion(this.tmpV); const cols = this.colorsOf(p);
            damageModel(p.def.id).parts.forEach((_, index) => {
              if (!((p.parts ?? 0) & (1 << index))) this.wreckage.emit(p, v.body.position.z, this.td.paths[p.path], v.fragments(index, p, this.clock));
            });
            this.scrap.spawn(e.x, e.y, e.z, p.groundY, p.vel, this.tmpC.set(cols[0]), 2.6, 9); this.scrap.spawn(e.x, e.y, e.z, p.groundY, p.vel, this.tmpC.set(cols[1]), 2.6, 7);
          }
          if (p.isPlayer) { this.audio.cues?.boom(); this.flash = 0.8; this.showMsg('TRIEBWERK ZERSTÖRT!', 2.5); }
          else if (near) this.audio.cues?.boom(this.soundPan(e.x, e.z), dist);
        }
        else if (e.type === 'field') {
          if (near) {
            this.particles.shimmer(this.tmpV, this.tmpV2.set(e.nx, 0, e.nz), this.barrierGlow);
            this.world.flashField(e.x, e.y, e.z, e.strength * 1.4);
          }
          if (p.isPlayer) this.audio.cues?.fieldZap(e.strength, this.soundPan(e.x, e.z));
        } else if (e.type === 'fall' && p.isPlayer) {
          this.audio.cues?.signal('fall'); this.showMsg('ABSTURZ!', 2);
        } else if (e.type === 'part') { // a Bruchteil broke off: sparks where it sat, a hard knock, and the player is told which part
          v.setParts(p.parts ?? 0); bodyToWorld(p, v.body.position.z, v.partBody(e.part ?? 0, this.tmpV));
          if (p.isPlayer || dist < 240) {
            this.wreckage.emit(p, v.body.position.z, this.td.paths[p.path], v.fragments(e.part ?? 0, p, this.clock));
            this.particles.sparks(this.tmpV, UP, p.vel, 14);
            this.scrap.spawn(this.tmpV.x, this.tmpV.y, this.tmpV.z, p.groundY, p.vel, this.tmpC.set(this.colorsOf(p)[1]), 0.9, 4);
          }
          if (p.isPlayer || dist < 120) this.audio.cues?.impact('part', 48, this.soundPan(this.tmpV.x, this.tmpV.z), p.isPlayer ? 0 : dist);
          if (p.isPlayer) { p.shake = Math.min(1, p.shake + 0.35); this.showMsg(lostMessage(damageModel(p.def.id).parts[e.part ?? 0]), 2.2); }
        }
      }
  }

  /** The model of a pod placed for this frame, and what it throws (exhaust, wakes, smoke, slide plume). */
  private podLook(p: PodState, dist: number, dt: number) {
      const v = p.visual!;
      const alive = p.dead <= 0 && !(p.invuln > 0 && Math.floor(this.clock * 12) % 2 === 0);
      v.group.visible = alive && (p.isPlayer || dist < 520);
      if (!v.group.visible) return;
      if (!p.isPlayer) v.setDistance(dist);
      v.group.position.copy(p.pos);
      v.group.rotation.set(0, p.yaw, 0);
      v.body.rotation.set(p.pitch, 0, p.roll);
      const eyL = p.engYL ?? 0, eyR = p.engYR ?? 0;
      v.setEngineMotion(eyL, eyR, 0, 0, 0); // engines lift as a whole – no extra tilt
      v.setCockpitSway?.(p.ckX ?? 0, p.ckY ?? 0, p.ckZ ?? 0);
      v.setParts(p.parts ?? 0); // lost Bruchteile are gone from the model (all of them return on respawn)
      const thrust = boostThrust(p);
      v.update(this.clock, p.input.throttle, thrust, p.airbraking ? 1 : 0, p.hpL / 100, p.hpR / 100, p.heat + (p.overT ?? 0) / 3 * 0.25, p); // overdrive pushes the glow past the limit (yellow-white)

      // Skip exhaust/dust particle spawning while stationary on countdown grid; keep rival trails super clean for visibility!
      if (this.state === 'countdown' || this.state === 'intro') return;
      const reach = rivalTrailReach(this.profile.gfx.shaderDetail);
      const falloff = 1 - THREE.MathUtils.smoothstep(dist, 0.58*reach, reach);
      const emitScale = p.isPlayer ? 0.85 : falloff * (dist < 16 ? 0.078 : 0.27);
      // a damaged Gegner smokes wherever the player can see it – also right beside the player's pod (2026-11-25: the smoke began
      // below 40 % and only 22–62 m from the camera, so a Gegner the player had just rammed never showed anything)
      const hurt = !p.isPlayer && dist < 170 && (Math.min(p.hpL, p.hpR) < SMOKE_START || v.smoke.some(s => s.level > 0));
      const sp = Math.hypot(p.vel.x, p.vel.z);
      if (!emitScale && !hurt) return;
      const back = this.tmpV2;
      const glowHex = this.colorsOf(p)[2];
      this.tmpC.set(glowHex).multiplyScalar(0.88);
      const rivalVis = p.isPlayer ? 1 : 0.32, roofed = underRoof(this.td.paths[p.path]?.samples[p.idx]);
      const methane = this.env.rain > 0.15 && !(roofed && !p.upper) && thrust > 0.02 ? this.methaneFlame : null;
      if (methane) this.tmpC.lerp(methane, 0.75 * thrust);
      for (let i = 0; i < v.exhaustLocal.length; i++) {
        const loc = v.exhaustLocal[i];
        v.exhaustWorld(i, this.clock, this.tmpV3, back);
        const hp = loc.x < 0 ? p.hpL : p.hpR;
        const smoke = v.smoke[i], level = smoke.step(hp, v.engineOut[i], dt);
        if (level && (p.isPlayer || dist < 170)) {
          const weight = p.isPlayer ? 1 : 0.76 * (1 - THREE.MathUtils.smoothstep(dist,110,170));
          const density = weight * this.particles.amount * Math.sqrt(2 / v.smoke.length);
          const backlight = roofed && !p.upper ? 1 : this.lightLevel;
          this.particles.engineTrail(this.tmpV3, back, p.vel, smoke, smoke.count(dt, sp, density),
            dt, p.input.throttle, p.isPlayer, backlight);
        }
        if (v.engineOut[i]) continue;
        const load = v.drive.bank(loc.x).load;
        // methane rain is flammable: a boost sets it alight – green flames in the exhaust and a flame trail behind every engine
        if (methane) this.particles.flameTrail(this.tmpV3, back, p.vel, methane, thrust * load * (p.isPlayer ? 1 : 0.5));
        if (emitScale > 0.02) this.particles.exhaust(this.tmpV3, back, p.vel, this.tmpC, p.input.throttle, thrust, emitScale * load);
        // close to the heat limit the engines spit sparks (more while overdriving)
        if (p.heat > 0.86 && (p.isPlayer || dist < 160) && this.particles.chance(((p.heat - 0.86) * 4 + (p.overT ?? 0) * 0.5) * load)) this.particles.sparks(this.tmpV3, back, p.vel, 3);
        if ((hp < BOOST_TRIP || p.overheat) && (p.isPlayer || i < 2)) {
          const flare = p.overheat ? rivalVis : 0.35 + 0.65 * (1 - THREE.MathUtils.clamp(hp / BOOST_TRIP, 0, 1));
          this.particles.fire(this.tmpV3, p.vel, flare);
        }
      }
      // Keep the fluid field continuous. Thin only the distant airborne layer.
      if (p.isPlayer || dist < 74 || Math.random() < 0.47*falloff) this.podWake(p, dist, sp);
      // Slide plume: the rear steps out and throws ground material (or spray) sideways + a few skid sparks
      if (p.sliding && !surfaceOf(groundUnder(this.open, p)?.surf).liquid && (p.isPlayer || (dist > 24 && dist < 120))) {
        this.particles.dust(this.tmpV.set(p.pos.x - Math.sin(p.yaw) * 3, p.groundY + 0.2, p.pos.z - Math.cos(p.yaw) * 3), p.vel, this.dustCol, 2, p.isPlayer ? 1.6 : 0.6);
        if (p.isPlayer && this.particles.chance(0.45)) this.particles.sparks(this.tmpV.set(p.pos.x, p.groundY + 0.3, p.pos.z), UP, p.vel, 2);
      }
      // Knife-edge roll: thin vapour ribbons off the upper/lower engine at speed
      const rk = Math.abs(p.rollCtl ?? 0);
      if (rk > 0.55 && sp > 60 && (p.isPlayer || dist < 140) && this.particles.chance(0.9)) {
        this.tmpC.set('#dfe8f0'); this.tmpV2.copy(p.vel).multiplyScalar(0.25);
        for (const sgn of [-1, 1]) this.particles.alpha.spawn(this.tmpV.set(p.pos.x, p.pos.y + sgn * 2.6 * rk, p.pos.z), this.tmpV2, 0.45, 0.35, 1.5, this.tmpC, this.tmpC, p.isPlayer ? 0.1 : 0.05, 1.2, 0);
      }
      if (p.repairing && p.isPlayer && this.particles.chance(0.26)) {
        this.particles.sparks(this.tmpV.set(p.pos.x, p.pos.y + 0.9, p.pos.z), UP, p.vel, 3);
      }
  }

  /** The two wakes a pod drags from under its engines (spray on a wet road and over water, moon dust over regolith, embers over lava);
   *  denser and longer with speed. `dist` = the pod's distance from the camera, `sp` = its speed over the ground.
   *  Session 17: the PLAYER's wakes start under the engines (≥ 15 m ahead of the chase camera) and drift outwards, so they pass left and
   *  right of the cockpit and are actually visible; rivals closer than 24 m ahead of the camera keep only a hint. */
  private podWake(p: PodState, dist: number, sp: number) {
    if (!(p.grounded && sp > 16 && p.pos.y - p.groundY < HOVER + 2.2)) return;
    const smp = groundUnder(this.open, p)!;
    const wet = this.envBuild.rainRoad && this.wet > 0.3 && this.wxQ > 0 && !(underRoof(smp) && !p.upper); // dry inside tunnels and halls
    const envP = podEnvelope(p.def), cyD = Math.cos(p.yaw), syD = Math.sin(p.yaw);
    const near = !p.isPlayer && dist < 24 ? 0.3 : 1, aD = (p.isPlayer ? 0.42 : 0.36) * near * this.dustAmt;
    this.tmpC.copy(this.dustCol).lerp(WHITE_C, 0.3); // a little lighter than the ground, otherwise the wake is invisible on its own surface
    // 2026-11-23 – 3D snow: `plough` = how much snow stands in the way of the engines (0 in a trench … 1.3 in a fresh 3 m drift).
    // Fresh powder flies up in a bow wave (particles.plough), in a trench only the light dust of the floor is left.
    const snowOn = (smp?.surf ?? 0) === SURF.powder && !!this.td.snow, plough = snowOn ? (1 - (p.snowPack ?? 0)) * Math.min(1.3, (p.snowDepth ?? 0) / 2) : 0;
    const powder = snowOn ? 0.5 + 1.5 * plough : 1;
    const sfw = surfaceOf(smp?.surf), lake = splashes(sfw), wk = sfw.wake, wkCol = this.wakeColor(sfw);
    const regolith = sfw.id === 'regolith';
    const dustOpacity = p.isPlayer || !this.particles.fine ? 1 : moonWakeFar(dist, regolith, this.profile.gfx.shaderDetail);
    { // 2026-11-23 (user): spray reaches the lens without rain – from the player's own wake and from a pod close ahead (surfaces.ts)
      if (lake || wet) for (const view of this.views) { // (every human's lens: its own wake, and a pod close ahead of it)
        const pl = view.pod, ax = p.pos.x - pl.pos.x, az = p.pos.z - pl.pos.z, fX = Math.sin(pl.yaw), fZ = Math.cos(pl.yaw);
        view.lensSplashIn = Math.max(view.lensSplashIn, lensSpray(lake, wet ? this.wet : 0, sp, p === pl ? null : ax * fX + az * fZ, ax * fZ - az * fX));
      }
    }
    // (2026-12-05) the wake leaves along the road, not level: on a climb of 11 % the dust flew into the rising ground
    const climb = roadClimb(this.td.paths[p.path], p.idx, p.vel.x, p.vel.z);
    // the light the unlit moon dust stands in: the sun or the sky, whichever is stronger (the sky of a moon is black at noon)
    const dustLight = Math.max(this.snowLight, Math.min(1, (this.sunBaseI - 0.9) / 1.8));
    for (const e of [envP.engL, envP.engR]) {
      const lz = p.isPlayer ? (e.frontZ + e.backZ) * 0.5 : e.backZ - 1.2, lx = e.outerX * 1.1, sg = e.x < 0 ? -1 : 1;
      this.tmpV.set(p.pos.x + lx * cyD + lz * syD, p.groundY + 0.25, p.pos.z - lx * syD + lz * cyD);
      this.tmpV2.set(p.vel.x + cyD * sg * 11, climb, p.vel.z - syD * sg * 11); // slight outward drift: the wakes pass left and right of the cockpit
      // Session 20: the wake shows what the pod is flying over – white spray on lakes, coloured dust on sand / snow / ash / mud,
      // glowing embers over lava, next to nothing on bare ice and metal decks
      if (lake && !smp.gap && !p.zeroG) {
        const wake = this.world.water?.sampleWake(this.tmpV.x, this.tmpV.z, this.camera.position.distanceTo(this.tmpV), this.spraySample);
        const rise = wake?.height ?? 0;
        const heave = (sg < 0 ? p.engYL : p.engYR) ?? 0;
        const load = bankPressure(sp, p.pos.y - p.groundY - HOVER + heave - rise, boostThrust(p));
        const aeration = wake?.foam ?? 0;
        this.tmpV.y = (smp.lakeY ?? p.groundY) - 0.087 + rise;
        const amount = load*(0.93+0.31*aeration)*near*(p.isPlayer ? 1 : 0.53);
        this.particles.bowSpray(this.tmpV,p.vel,cyD*sg,-syD*sg,amount,this.sea.wind,this.snowLight,wkCol ?? undefined);
        if (sp > 45) this.particles.wakePlume(this.tmpV, p.vel, cyD * sg, -syD * sg, (sp - 45) / 80, near * (p.isPlayer ? 1 : 0.6) * Math.min(1, load), this.snowLight, wkCol ?? undefined); // (2OC, Issue #39)
      } else if (wet) this.particles.spray(this.tmpV, this.tmpV2, sp, this.wet * (p.isPlayer ? 1 : 0.85) * near, this.methaneSpray ?? undefined);
      else if (wk !== 'none') {
        const aW = (wkCol ? aD / Math.max(0.35, this.dustAmt) : aD) * powder;
        // 2026-12-05 – moon dust: over regolith the wake is fine grains and small billows that whirl round it (the two engine
        // banks against each other) and a haze that stays; it takes the light of the place (sky, mine lamps, station tunnel).
        // A Gegner throws less; with the distance from the camera (30 … 140 m) the grains go and the billows widen.
        if (regolith) {
          if (dustOpacity > 0) this.particles.moonDust(this.tmpV, this.tmpV2, wkCol ?? this.tmpC, sp, aW * dustOpacity, sg,
            p.isPlayer ? 1 : 0.6, p.isPlayer ? 0 : THREE.MathUtils.clamp((dist - 30) / 110, 0, 1), near,
            dustShade(!!smp && smp.roof > 0 && !p.upper, smp?.tun ?? 0, dustLight, this.moonShade));
        } else if (sfw.liquid === 'lava' && this.particles.fine) {
          const melt = this.world.lava?.field;
          const x = this.tmpV.x - 0.026*p.vel.x, z = this.tmpV.z - 0.026*p.vel.z;
          const fracture = melt?.openAt(x,z) ?? 0;
          const hot = Math.min(1, 0.17 + 0.36*boostThrust(p) + fracture*0.58 + (melt?.heatAt(x,z) ?? 0)*0.49);
          this.tmpV.y += melt?.at(x,z) ?? 0;
          this.particles.ejecta(this.tmpV,this.tmpV2,sp,sg,near*(0.84+hot),hot);
          if (this.particles.chance(0.23+hot*0.23)) this.particles.smoke(this.tmpV,this.tmpV2,0.71,near);
        } else this.particles.trail(this.tmpV, this.tmpV2, wkCol ?? this.tmpC, sp, aW, near, sg, wakeShade(this.snowLight, !!smp && smp.roof > 0 && !p.upper));
        if (sfw.id === 'snow' || sfw.id === 'powder') this.particles.snowDust(this.tmpV, this.tmpV2, sp, (p.isPlayer ? 1 : 0.4) * near, this.snowLight); // ice crystals and powder haze
        if (wk === 'embers' && this.particles.chance(0.22)) this.particles.sparks(this.tmpV, UP, p.vel, 2);
      }
      if (plough > 0.06 && (p.isPlayer || dist < 160)) { // at the nose of the engine, in the upper half of the snow it hits
        this.tmpV3.set(p.pos.x + e.x * cyD + (e.frontZ - 0.6) * syD, p.groundY + 0.4 + Math.min(2.4, p.snowDepth ?? 0) * 0.6, p.pos.z - e.x * syD + (e.frontZ - 0.6) * cyD);
        this.particles.plough(this.tmpV3, p.vel, cyD * sg, -syD * sg, plough * (p.isPlayer ? 1 : 0.35) * near, this.snowLight);
      }
    }
  }

  /** Graphics settings that take effect while the race is running (pause menu). The rest needs a restart of the race:
   *  texture resolution, geometry/detail density, tessellation, parallax, shader detail, bump mapping, batching, backend,
   *  cascaded shadows, screen-space reflections – they are baked into geometry, compiled materials or the
   *  render-target layout. */
  static readonly LIVE_GFX: (keyof GfxSettings)[] = ['fov', 'showFps', 'renderScale', 'lodBias', 'podDetail', 'weatherFx', 'preset',
    'bloom', 'bloomStrength', 'ao', 'contactShadows', 'ssgi', 'reflQuality', 'godRays', 'motionBlur', 'cinematic', 'aa', 'lensFx', 'shadows', 'particles', 'drawDistance', 'volumetrics', 'anisotropy', 'tone', 'brightness', 'contrast', 'saturation', 'camShake', 'camTilt', 'blurAmount', 'depthOfField',
    'sharpness', 'dynRes', 'fpsGoal', 'shadowSoft', 'reliefDepth', 'weathering', 'puddles', 'haze', 'shafts', 'mist', 'heatHaze', 'lensDrops', 'airSteps'];
  // (SSR is NOT live: it adds two render targets to the scene pass; pipelines compiled for the old attachment layout become invalid on WebGPU)
  private static readonly POST_KEYS: (keyof GfxSettings)[] = ['bloom', 'bloomStrength', 'ao', 'contactShadows', 'ssgi', 'reflQuality', 'godRays', 'motionBlur', 'cinematic', 'aa', 'lensFx', 'weatherFx', 'tone', 'lensDrops', 'airSteps', 'dynRes'];
  applyLiveGfx(g: GfxSettings, volume?: number) {
    if (this.split) g = Game.splitGfx(g);
    const prev = this.profile.gfx; g = liveGfx(prev, g); this.profile = { ...this.profile, gfx: g, volume: volume ?? this.profile.volume };
    if (volume !== undefined) for (const v of this.views) v.audio?.setVolume(volume);
    if (!this.renderer || !this.world || !this.weather || !this.post) return;
    if (g.renderScale !== prev.renderScale) this.resize();
    for (const v of this.views) if (v.post instanceof NextPost) v.post.tune(g);
    applyTuning(g); RELIEF.value = g.reliefDepth ?? 1;
    this.world.setLodBias(g.lodBias ?? 1); setPodLodScale(g.podDetail ?? 1);
    this.wxQ = [0, 0.5, 1][g.weatherFx ?? 2] ?? 1; this.weather.quality = this.wxQ; this.envDirty = true; // also re-applies fog density (draw distance)
    if (g.particles !== prev.particles) this.easeAll();
    { const vq = g.volumetrics ?? 2; this.fog.hOn.value = vq > 0 ? 1 : 0; this.fog.bankOn.value = vq >= 2 ? 1 : 0; // fog layers + light cones
      if (vq > 0 && !this.beams && this.envBuild.lights) { this.beams = makeBeams(this.pods.length * 2); this.scene.add(this.beams.mesh); }
      if (this.beams) this.beams.mesh.userData.off = vq === 0; }
    if ((g.anisotropy ?? 8) !== (prev.anisotropy ?? 8)) setTextureAnisotropy(g.anisotropy ?? 8);
    if (g.shadows !== prev.shadows && !this.sunShadow.csm) { // sun shadows on/off + resolution and range (cascaded shadows stay as built)
      const on = g.shadows > 0;
      this.renderer.shadowMap.enabled = on; this.sun.castShadow = on; if (this.hot && !this.split) this.hot.light.castShadow = on;
      this.raceLights?.quality(g.shadows);
      if (on) { this.sunShadow.setQuality(g.shadows); this.sun.shadow.map?.dispose(); (this.sun.shadow as unknown as { map: unknown }).map = null; this.world.setShadowReach(this.sunShadow.reach); }
    }
    // rebuild the post-processing chain with the new options (the sun shafts: volumetrics step 3, and only with sun shadows)
    if (Game.POST_KEYS.some(k => g[k] !== prev[k]) || shaftsOn(g) !== shaftsOn(prev) || (g.engine === 'next' && g.volumetrics !== prev.volumetrics)) for (const v of this.views) this.withView(v, () => this.rebuildPost(g, prev.ssr && g.ssr));
  }
  private postEnvironment(g: GfxSettings, flare: boolean) {
    return { world: this.td.def.theme, rain: this.lensRainMax(g), flare, sunShadow: this.sunShadow, sun: this.sun,
      shared: this.split, lakes: !this.split && this.world.glossy.length > 0, ice: this.td.def.theme === 'ice' };
  }
  /** The post-processing chain built anew while the race runs. `ssr` = whether the scene pass keeps its reflection targets (not live). */
  private rebuildPost(g: GfxSettings, ssr: boolean) {
    const old = this.post; this.postSsr = ssr;
    this.post = createPost(this.renderer, this.scene, this.camera, { ...g, ssr }, this.postEnvironment(g, this.envBuild.flare)); this.post.ease?.(easeOf(this.governor.level)); this.tintLens(); this.updateLens(0);
    old.dispose(); // no async warm-up here: it would interleave with running frames and compile pipelines for the wrong target layout
    this.envDirty = true; // (the sun colour of the lens effects is set by the environment)
  }

  /** Sun / moon direction: sky, fog scattering, shadow basis, second sun of the desert worlds. */
  setSunDir(x: number, y: number, z: number) {
    const d = this.sunDir; if (Math.abs(d.x - x) + Math.abs(d.y - y) + Math.abs(d.z - z) < 1e-5) return;
    d.set(x, y, z).normalize();
    this.sunRight.crossVectors(UP, d).normalize(); if (this.sunRight.lengthSq() < 1e-4) this.sunRight.set(1, 0, 0);
    this.sunUp.crossVectors(d, this.sunRight).normalize();
    const U = this.sky.uniforms; U.sunDir.value.copy(d); this.fog.sunDir.value.copy(d); TO_SUN.value.copy(d);
    const el = Math.asin(d.y) - 2.5 * Math.PI / 180, az = Math.atan2(d.x, d.z) + 7 * Math.PI / 180;
    U.sunDir2.value.set(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az));
    if (!this.sun.castShadow) this.sun.position.copy(this.sun.target.position).addScaledVector(d, 360);
  }

  /** Applies the environment timeline (time of day × weather) for the current race time: sky, fog, lights, exposure, rain,
   *  lightning, wind, grip, particle density, road wetness (with soak/dry lag) and the lightning flash. `snapWet` skips the lag. */
  private readonly near: { p: PodState; d: number }[] = [];
  /** The pods near the camera push the dust under and beside them (next chain on WebGPU, render/dustField.ts). Looks only: no pod feels it. */
  private stirDust(dt: number) {
    const field = this.particles.alpha.field; if (!field) return;
    const list = this.near, eye = this.camera.position; list.length = 0;
    for (const p of this.pods) { if (p.dead > 0) continue; const d = p.pos.distanceToSquared(eye); if (d < 220 * 220) list.push({ p, d }); }
    list.sort((a, b) => a.d - b.d);
    for (let i = 0; i < FIELDS; i++) {
      const p = list[i]?.p; if (!p) { field.pod(i, null); continue; }
      const ground = p.groundY ?? p.pos.y - 2.8, high = Math.max(0, p.pos.y - ground - 3), speed = Math.hypot(p.vel.x, p.vel.z);
      field.pod(i, p.pos, p.vel, ground, (0.35 + 0.3 * p.input.throttle + 0.5 * boostThrust(p) + Math.min(0.35, speed / 320)) * Math.exp(-high / 5));
    }
    field.step(this.renderer, dt);
  }
  /** The lit air of the next chain: strength of the sun, haze of the world, and the nozzles that glow in it (own pod left and right, two nearest rivals). */
  private feedAir(air: AirVolume | null) {
    const clouds = this.particles.cloud, glow = (i: number, at: THREE.Vector3 | null, colour?: THREE.Color, gain = 1) => { air?.lamp(i, at, colour, gain); clouds?.lamp(i, at, colour, gain * 0.9); };
    clouds?.tint(this.sun.color, this.hemi.color);
    { const hl = this.views[0]?.headLamp; if (hl && hl.intensity > 0) clouds?.beam(hl.position, hl.target.position, hl.intensity / HEAD_LAMP); else clouds?.beam(null); }
    const q = this.profile.gfx.volumetrics ?? 2, vf = this.fog.volFog.value, eye = this.camera.position;
    if (air) air.set(this.sunDir, this.sun.color, this.sunBaseI * (this.photos?.deck ? 0.15 : 0.55)); // (2NZB: what comes through a ceiling of smoke paints no beams)
    if (air) this.feedMist(air);
    if (air) air.medium(this.fog.density.value * 0.6, valleyHaze(this.themeNow?.id ?? '', vf), this.fogFloor, q >= 2 ? Math.min(0.85, 0.35 + 0.5 * vf) : 0);
    const mine = this.player, lamp = (i: number, pod: PodState | null, side: number) => {
      const v = pod?.visual; if (!pod || !v || pod.dead > 0) { glow(i, null); return; }
      const n = v.exhaustLocal.findIndex((e, k) => !v.engineOut[k] && (side === 0 || Math.sign(e.x) === side)); if (n < 0) { glow(i, null); return; }
      v.exhaustWorld(n, this.clock, this.tmpV3, undefined, 1.6); const push = pod.input.throttle * 0.55 + boostThrust(pod) * 0.9 + 0.12;
      glow(i, this.tmpV3, this.tmpC.set(pod.def.colors[2]), push * Math.max(0, 1 - this.tmpV3.distanceTo(eye) / 170));
    };
    let a: PodState | null = null, b: PodState | null = null, da = 170 * 170, db = da;
    for (const r of this.pods) { if (r === mine) continue; const d = r.pos.distanceToSquared(eye); if (d < da) { b = a; db = da; a = r; da = d; } else if (d < db) { b = r; db = d; } }
    lamp(0, mine, -1); lamp(1, mine, 1); lamp(2, a, 0); lamp(3, b, 0);
  }
  /** what the weather leaves on the pods (render/coat.ts) */ private readonly coat = new Coat(); /** ash falls on this course all the time (ashRain.ts) */ private ashen = false;
  /** Mist and storm wall of this track, made on first use. */
  get mist() {
    if (this.mistNow) return this.mistNow;
    const wx = Math.sin(this.windAz), wz = Math.cos(this.windAz);
    return (this.mistNow = { picker: new FogPicker(fogBodies(this.td, this.td.def.theme, this.world.cascades)), wx, wz, edge: upwindEdge(this.td, wx, wz) });
  }
  /** Mist where the land holds it, and the wall of a storm behind the upwind edge of the track (render/localFog.ts). Looks only. */
  private feedMist(air: AirVolume) {
    const fx = this.env, world = this.td.def.theme, m = this.mist, amount = Math.min(1.5, 0.55 + 0.95 * fx.volFog + 0.25 * fx.night) * (this.profile.gfx.mist ?? 1);
    m.picker.pick(this.camera.position, (i, b, k) => air.bodies.set(i, b, k * amount)); air.bodies.tint.setRGB(...mistTint(world));
    air.bodies.air.copy(this.fog.color.value).multiplyScalar(MIST_LEVEL);
    const wall = (fx.gust === 'dust' || fx.gust === 'snow') ? fx.gustAmt * this.wxQ : 0;
    if (wall > 0) { air.front.colour.set(fx.gustColor); air.front.air.copy(this.fog.color.value); }
    air.front.set(wall, m.wx, m.wz, frontAt(m.edge, wall), this.fogFloor, this.clock);
  }
  /** Hands the pictures of this moment and the colour of the ground below them to the photographic sky (next chain). */
  private feedSky(s: EnvSnap, dt: number, theme = this.themeNow) {
    const p = this.photos; if (!p) return; this.themeNow = theme; p.update(s.skies, dt);
    CLOUDS.amount.value = 0.62 * cloudsOf(s.skies);
    // what level ground sends back up: sky and sun on the colour of the soil
    p.ground.value.set(theme!.palette.ground[1]).multiplyScalar(0.85 * (s.lum + s.sunI * Math.max(0, s.dir[1]) / Math.PI));
  }

  applyEnv(dt: number, snapWet = false) {
    const tl = this.tl, e = this.env, b = this.envBuild;
    if (tl.dynamic || !this.envInit || this.envDirty) {
      this.envDirty = false;
      const s = tl.eval(this.raceTime), U = this.sky.uniforms, S = THREE.SRGBColorSpace;
      U.top.value.setRGB(s.top[0], s.top[1], s.top[2], S); U.horizon.value.setRGB(s.hor[0], s.hor[1], s.hor[2], S); U.sunColor.value.setRGB(s.sun[0], s.sun[1], s.sun[2], S);
      U.clouds.value = s.clouds; U.stars.value = s.stars; U.cloudLit.value = s.lit;
      this.fog.color.value.setRGB(s.fog[0], s.fog[1], s.fog[2], S);
      if (this.photos) { this.feedSky(s, dt); this.fog.color.value.lerp(this.photos.horizon, 0.6); if ((this.bakeWait -= dt) <= 0 && this.rebake?.(s.lum)) this.bakeWait = 0.5; } this.fog.sunColor.value.setRGB(s.sun[0], s.sun[1], s.sun[2], S);
      this.fog.density.value = s.dens / this.profile.gfx.drawDistance * (this.profile.gfx.engine === 'next' ? this.profile.gfx.haze ?? 1 : 1); this.fog.volFog.value = s.volFog;
      this.sun.color.setRGB(s.sun[0], s.sun[1], s.sun[2], S); this.sunBaseI = s.sunI;
      this.hemi.color.setRGB(s.hemiS[0], s.hemiS[1], s.hemiS[2], S); this.hemi.groundColor.setRGB(s.hemiG[0], s.hemiG[1], s.hemiG[2], S);
      this.renderer.toneMappingExposure = s.exp; this.envI = 0.85 * Math.max(0.05, Math.min(1.3, s.lum / this.envLum));
      this.setSunDir(s.dir[0], s.dir[1], s.dir[2]);
      e.rain = s.rain; e.lightning = s.lightning; e.wind = s.wind; e.flare = s.flare; e.dark = s.dark; e.gustAmt = s.gustAmt; e.volFog = s.volFog; e.grip = s.grip;
      this.gripMul = this.baseGrip * s.grip; e.heat = s.heat; this.heatMul = s.heat;
      for (const v of this.views) if (v.post) { if (v.post instanceof NextPost) v.post.night = s.dark; v.post.lens.rain.value = s.rain; v.post.lens.sunColor?.value.setRGB(s.sun[0], s.sun[1], s.sun[2], S); }
      this.particles?.setAmbientAmount(s.amb / b.ambMax * this.wxQ);
      this.wetTarget = b.rainRoad ? s.wet : 1;
      const k = Math.max(0, Math.min(1, (s.rain - 0.1) / 0.3));
      this.dustCol.copy(this.dustBase).lerp(this.tmpC.set('#c9d6e0'), k * 0.75).multiplyScalar(1 - 0.55 * s.dark);
      this.snowLight = 1 - 0.6 * s.dark; DAYLIGHT.value = 1 - 0.95 * s.dark; // brightness of the (unlit) snow the pods plough up, and of the day behind ice
      this.particles?.setAmbientLight(this.snowLight); // … and of the flakes that fall
      this.lightLevel = Math.max(0, Math.min(1, (s.dark - 0.35) / 0.2));
      if (this.envInit && this.state === 'race' && this.messageT <= 0) {
        if (s.sev > 0.45 && this.sevPrev <= 0.45) this.showAll(e.gust === 'dust' ? 'STURM ZIEHT AUF' : e.gust === 'snow' ? 'SCHNEESTURM ZIEHT AUF' : b.methane ? 'METHANGEWITTER ZIEHT AUF' : 'UNWETTER ZIEHT AUF', 2.4);
        else if (s.sev < 0.3 && this.sevPrev >= 0.3) this.showAll('ES KLART AUF', 2.2);
        else if (s.dark > 0.5 && this.darkPrev <= 0.5) this.showAll('NACHT – LICHTER AN', 2.2);
        else if (s.dark < 0.4 && this.darkPrev >= 0.4) this.showAll('TAGESANBRUCH', 2.2);
      }
      this.sevPrev = s.sev; this.darkPrev = s.dark;
      if (!this.envInit) { this.wet = this.wetTarget; this.envInit = true; }
    }
    if (this.ashen) { const g = this.profile.gfx, k = (g.engine === 'next' ? g.haze ?? 1 : 1) / g.drawDistance, w = ashWave(this.clock) * Math.min(1, this.wxQ * 2); this.fog.density.value = ashHaze(tl.cur.dens * k, w, k); this.particles?.setAmbientAmount((0.7 + 0.3 * w) * this.wxQ); if (this.photos) this.photos.thick.value = 1 - Math.exp(-this.fog.density.value * 1700); }
    if (b.rainRoad) { if (snapWet) this.wet = this.wetTarget; else this.wet += Math.max(-0.02 * dt, Math.min(0.085 * dt, this.wetTarget - this.wet)); } // soaks in ~12 s, dries in ~50 s
    WEATHER.wet.value = b.rainRoad ? this.wet : 1;
    if (this.profile.gfx.engine === 'next' && this.wxQ > 0) this.coat.step(dt, { gust: e.gust, gustAmt: e.gustAmt, gustColor: e.gustColor, rain: e.rain, cover: this.cover, ash: this.ashen ? 1 : 0 }); else Coat.clear();
    // (2NZB: over the lava world a flash stays inside the smoke and reaches the land as a faint shimmer, unless an ash storm is blowing)
    const deck = this.photos?.deck, raw = this.weather ? this.weather.flash : 0, f = raw * (deck && e.gust !== 'dust' ? 0.3 : 1); if (f > 0) this.world.strike(f);
    if (deck) { deck.strike(this.weather?.strikeAt.x ?? 0, this.weather?.strikeAt.y ?? 0, raw); deck.heat.value = 1 - 0.45 * (e.gust === 'dust' ? e.gustAmt : 0); const er = this.world.eruptions; if (er) er.sky.value = deck.level.value as number; }
    this.sun.intensity = this.sunBaseI * (this.hot?.set({ dir: this.sunDir, colour: this.sun.color, power: this.sunBaseI, dark: e.dark, storm: e.gust === 'dust' ? e.gustAmt : 0, sky: this.hemi.color }) ?? 1); this.hemi.intensity = 0.58 + f * 3.0; this.scene.environmentIntensity = this.envI + f * 1.1; this.sky.uniforms.flash.value = f;
    // the haze and the clouds of dust light up with it (next chain, plan step 1L)
    { const c = this.sky.uniforms.flashCol.value as THREE.Color; this.particles.cloud?.flash.copy(c).multiplyScalar(f * 1.6); for (const v of this.views) if (v.post instanceof NextPost) v.post.volume?.flash.copy(c).multiplyScalar(f); }
  }

  /** Plasma heat shields (2026-11-23, look only): a pod over a lava lake raises its shield within a quarter of a second and drops
   *  it half a second after the lava ends. The bowl hangs below the lowest part of the pod and reaches round engines and cockpit. */
  updateShields(dt: number) {
    const sh = this.shields; if (!sh) return;
    const m = this.tmpM, q = this.tmpQ, pos = this.tmpV, sc = this.tmpV2, A = sh.strength.array as Float32Array; let any = false;
    sh.time.value = this.clock;
    this.pods.forEach((p, i) => {
      const over = p.dead <= 0 && surfaceOf(this.td.paths[p.path]?.samples[p.idx]?.surf).liquid === 'lava' && p.pos.y - p.groundY < HOVER + 7;
      const a = this.shieldAmt[i] = Math.max(0, Math.min(1, this.shieldAmt[i] + (over ? dt * 4.5 : -dt * 2.2)));
      A[i] = a * a * (3 - 2 * a) * (1 + 0.35 * boostThrust(p));
      if (a <= 0) { m.makeScale(0, 0, 0); sh.mesh.setMatrixAt(i, m); return; }
      any = true;
      const env = podEnvelope(p.def), front = Math.max(env.engL.frontZ, env.engR.frontZ) + 1.0, back = front - env.length - 1.4;
      const halfW = Math.max(-env.engL.outerX, env.engR.outerX) + 1.0, low = Math.min(env.engL.minY, env.engR.minY, env.cockpit.minY) - 0.45, zc = (front + back) * 0.5;
      const cy = Math.cos(p.yaw), sy = Math.sin(p.yaw);
      pos.set(p.pos.x + zc * sy, p.pos.y + low - zc * p.pitch, p.pos.z + zc * cy);
      q.setFromEuler(this.tmpE.set(p.pitch, p.yaw, 0, 'YXZ')); // (level across: the bowl does not bank with the pod)
      m.compose(pos, q, sc.set(halfW, 2.6 + 0.5 * a, (front - back) * 0.5)); sh.mesh.setMatrixAt(i, m);
    });
    sh.mesh.visible = any; sh.mesh.instanceMatrix.needsUpdate = true; sh.strength.needsUpdate = true;
  }

  /** One mechanical projector batch, one optional beam batch. Each human's
   * two lenses share one ground spot; opponents do not multiply scene lights. */
  updateLights() {
    const a = this.views[0].pod, b = this.views[1]?.pod ?? a;
    this.raceLights?.update(a, b, this.clock, this.lightLevel, this.colorsOf(a)[2], this.colorsOf(b)[2]);
    const lamps = this.headlights, beams = this.beams;
    if (!lamps) return;
    lamps.begin();
    if (beams) { beams.mesh.count = 0; beams.strength.value = 1; }
    for (const p of this.pods) {
      const v = p.visual, view = this.viewOf(p), spot = view?.headLamp;
      if (spot) spot.intensity = 0;
      if (!v?.group.visible || p.dead > 0) continue;
      const level = Math.max(this.lightLevel, view?.cover ?? (p.inRoof && !p.upper ? 1 : 0));
      const live = lamps.write(v, level, p.hpL, p.hpR, spot);
      if (spot && live) {
        const lead = p.steer * 5;
        spot.target.position.x -= Math.cos(p.yaw) * lead;
        spot.target.position.z += Math.sin(p.yaw) * lead;
        spot.intensity = HEAD_LAMP * level * live * (1 + boostThrust(p) * 0.2);
      }
      if (beams && level > 0 && !beams.mesh.userData.off) for (const lamp of v.lamps) {
        if (!lamp.output) continue;
        const i = beams.mesh.count++, k = 0.34 * lamp.output * level, c = lamp.tint;
        beams.mesh.setMatrixAt(i, lamp.world);
        beams.flux.setXYZ(i, c.r*k, c.g*k, c.b*k);
      }
    }
    lamps.end();
    if (beams) {
      beams.mesh.visible = beams.mesh.count > 0;
      beams.mesh.instanceMatrix.needsUpdate = beams.flux.needsUpdate = true;
    }
  }

  /** Can drops land on the lens in this race? (PostFX compiles the drops only then.) Rain – or a track with a lake to fly over. */
  /** Drops on the lens take the colour of what is in the air and on the ground: on Malastare methane (rain, the methane lakes), else water. */
  private tintLens() { if (this.td.def.theme === 'malastare') this.post.lens.rainTint.value.setRGB(...METHANE.lens); }
  private lensRainMax(g: GfxSettings) {
    if (this.sprayTrack === null) this.sprayTrack = trackSplashes(this.td.paths);
    return Math.max((g.weatherFx ?? 2) > 0 ? this.envBuild.maxRain : 0, this.sprayTrack ? 0.6 : 0);
  }

  /** Roofs stop deposition, not the drops that already landed on this visor. */
  updateLens(dt: number) {
    const rain = this.wxQ > 0 ? this.env.rain * (1 - this.cover) : 0;
    this.lensWet = retainedWater(this.lensWet, rain, this.cur.lensSplashIn, dt);
    this.cur.lensSplashIn = 0;
    if (this.post) this.post.lens.rain.value = Math.max(rain, this.lensWet);
  }

  /** wake / dust colour of a ground surface (null = the world's default dust colour) */
  private wakeCols = new Map<string, THREE.Color | null>();
  private wakeColor(sf: SurfaceDef): THREE.Color | null {
    let c = this.wakeCols.get(sf.id);
    if (c === undefined) { const hex = sf.wakeColor ?? (sf.tex ? surfacePalette(this.td.def.theme, sf)[2] : null); c = hex ? new THREE.Color(hex) : null; this.wakeCols.set(sf.id, c); }
    return c;
  }

  /** HUD hint for the ground under the player */
  private surfaceHud(): { surface: string; surfaceFx: string } {
    const p = this.player, sf = surfaceOf(groundUnder(this.open, p)?.surf);
    // (2026-11-23: the surfaces differ clearly now – ice "sehr glatt", mud brakes AND slips. The line is 224 px wide: with a long
    //  surface name – „Dünen · tiefer Sand" – only one word fits behind it.)
    const fx = sf.heat >= 3 ? 'Boost nur ganz kurz' : sf.slip ? 'sehr glatt' : sf.heat >= 1.25 ? 'Triebwerke heizen auf' : sf.vmax <= 0.92 && sf.grip <= 0.82 ? 'bremst · rutschig' : sf.vmax <= 0.95 ? 'bremst' : sf.grip <= 0.8 ? 'wenig Haftung' : sf.grip < 0.95 ? 'rutschig' : '';
    if (sf.id === 'powder' && this.td.snow && !p.zeroG) return (p.snowPack ?? 0) > 0.6 ? { surface: 'Pulverschnee · Graben', surfaceFx: 'freie Bahn' } : { surface: 'Pulverschnee', surfaceFx: 'pflügt · bremst stark' }; // 3D snow (2026-11-23)
    return { surface: p.zeroG ? 'Schwerelos' : sf.name, surfaceFx: p.zeroG ? '' : fx };
  }

  /** Intro flight: the camera follows the path of introFlight.ts; bank and field of view are eased. */
  private updateFlightCamera(dt: number) {
    const cam = this.camera, P = this.flight!.pose(this.flightDist, this.flightPose);
    this.flightRoll += (P.roll - this.flightRoll) * Math.min(1, dt * 3);
    cam.position.set(P.x, P.y, P.z); cam.up.set(0, 1, 0); cam.lookAt(P.lx, P.ly, P.lz); cam.rotateZ(this.flightRoll);
    cam.fov += (this.profile.gfx.fov + 4 - cam.fov) * Math.min(1, dt * 4); cam.updateProjectionMatrix();
    if (this.post instanceof NextPost) this.post.blur.lens(Math.max(14, Math.hypot(P.lx - P.x, P.ly - P.y, P.lz - P.z)), (this.profile.gfx.depthOfField ?? true) ? 0.7 : 0);
    this.sky.mesh.position.copy(cam.position);
    const fx = P.lx - P.x, fz = P.lz - P.z, k = Math.hypot(fx, fz) || 1;
    this.placeShadow(P.x, P.ly, P.z, fx / k, fz / k); // the shadow box lies on the road below and ahead of the camera
  }

  updateCamera(dt: number) {
    const view = this.cur;
    if ((this.state !== 'race' && this.state !== 'countdown') || this.player.dead > 0 || this.player.finished) view.setRearView(false);
    if (this.state === 'intro' && this.flight) { this.player.visual?.setCockpitView?.(false); this.updateFlightCamera(dt); return; }
    const p = this.player; const cam = this.camera; const gfx = this.profile.gfx;
    p.visual?.setCockpitView?.(view.inCockpit);
    const sp = Math.hypot(p.vel.x, p.vel.z); const vmax = podParams(p).vmax0; // (undamaged top speed: lost parts must not widen the view)
    let fov = gfx.fov + Math.min(1.3, sp / vmax) * 16 + boostThrust(p) * 8 + (p.zeroG ? 8 : 0); // zero-G: wider view = more sense of speed
    const velYaw = sp > 8 ? Math.atan2(p.vel.x, p.vel.z) : p.yaw;
    let dy = velYaw - p.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
    const tgtYaw = p.yaw + dy * 0.45;
    if (!this.camInit) { this.camYaw = tgtYaw; this.camY = p.pos.y; this.camInit = true; }
    let d = tgtYaw - this.camYaw; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
    this.camYaw += d * Math.min(1, dt * 5.5);
    this.camY += (p.pos.y - this.camY) * Math.min(1, dt * (p.grounded ? 7 : 3.5));
    // smooth noise per cause (cameraFeel.ts). 3D snow: the pod shudders while it ploughs fresh powder (0 in a trench, off the field)
    const feel = view.feel, plough = (1 - (p.snowPack ?? 0)) * Math.min(1.3, (p.snowDepth ?? 0) / 2), tilt = gfx.camTilt ?? 1;
    if (view.cameraCut) feel.reset();
    feel.update(this.paused ? 0 : dt, { speed: sp, boost: boostThrust(p), shock: Math.min(1, p.shake + plough * 0.34 + this.world.quake() * 0.42), gust: this.env.wind > 0.6 && this.cover < 0.5 ? this.weather.gust * (this.env.wind - 0.5) * 2 : 0, vy: p.vel.y, grounded: p.grounded, yawRate: p.yawRate ?? 0 }, gfx.camShake ?? 1, tilt);
    const sx = feel.x, sy = feel.y; let focus = 0;
    // Keep the chase spring warm while looking back, including through a drift.
    const fx = view.rearView ? -Math.sin(p.yaw) : Math.sin(this.camYaw);
    const fz = view.rearView ? -Math.cos(p.yaw) : Math.cos(this.camYaw);
    const mode = this.camMode;
    if (view.rearView) {
      cam.fov = this.fovFor(THREE.MathUtils.clamp(gfx.fov - 8, 60, 82));
      rearCamera(cam, p, podEnvelope(p.def), this.td.paths[p.path], this.world.heightAt);
    } else if (mode === 0 || mode === 1) {
      // (2026-11-25, user: "etwas nähere Verfolger-Cam" – it was 13.5 m + up to 5 m with speed, 4.5 m high: 16.2 m at full speed, now 14.5 m.
      //  The far camera is unchanged.)
      const dist = mode === 0 ? CHASE_DIST + Math.min(4, sp * 0.018) - boostThrust(p) * 1.5 : 24 + Math.min(5, sp * 0.02) - boostThrust(p) * 1.5; const hgt = mode === 0 ? CHASE_HEIGHT : 7.6, back = dist + feel.lag;
      cam.position.set(p.pos.x - fx * back + fz * sx, this.camY + hgt + sy, p.pos.z - fz * back - fx * sx);
      const gy = p.zeroG ? -1e9 : this.world.heightAt(cam.position.x, cam.position.z);
      const S = this.td.paths[p.path].samples[p.idx];
      cam.position.y = Math.max(cam.position.y, Math.max(gy, S.gap ? -1e9 : S.y) + 2.2);
      clampChase(this.td.paths[p.path], p.idx, cam.position, !!p.upper);
      cam.up.set(0, 1, 0);
      cam.lookAt(p.pos.x + fx * 16, p.pos.y + (mode === 0 ? 1.6 : 2.3), p.pos.z + fz * 16);
      cam.rotateZ(-p.roll * 0.2 * tilt + feel.roll + (p.zeroG ? Math.sin(this.clock * 0.6) * 0.25 : 0));
    } else if (mode === 2 || mode === 3) {
      // Camera update precedes podLook. Read this physics step's pendulum, not the last render's.
      if (mode === 2) p.visual?.setCockpitSway?.(p.ckX ?? 0, p.ckY ?? 0, p.ckZ ?? 0);
      const v = p.visual!; v.group.position.copy(p.pos); v.group.rotation.set(0, p.yaw, 0); v.body.rotation.set(p.pitch, 0, p.roll); v.group.updateMatrixWorld(true);
      if (mode === 2) {
        // Random translation here made even a correctly anchored cable jump in the driver's view.
        seatCamera(cam, v.cockpitFrame ?? v.body, v.eye);
        // (the head turns, it does not travel: the frame of the cockpit stays where it is)
        cam.rotateX(feel.headNod + feel.y * 0.03); cam.rotateZ(feel.headRoll + feel.roll);
      } else {
        v.body.localToWorld(this.tmpV.copy(v.hood));
        cam.position.set(this.tmpV.x + sx * 0.5, this.tmpV.y + sy * 0.5, this.tmpV.z);
        v.body.getWorldQuaternion(this.tmpQ);
        cam.up.copy(UP).applyQuaternion(this.tmpQ);
        v.body.localToWorld(this.tmpV2.set(0, v.hood.y - 0.45, 60));
        cam.lookAt(this.tmpV2);
      }
      fov += 4;
    } else if (mode === 4) {
      const cams = this.world.tvCams; let best = this.tvIdx, bd = 1e9;
      for (let i = 0; i < cams.length; i++) { const c = cams[i]; const dd = c.distanceTo(p.pos); const ahead = (c.x - p.pos.x) * fx + (c.z - p.pos.z) * fz; if (ahead > -60 && dd < bd) { bd = dd; best = i; } }
      if (best !== this.tvIdx) this.tvIdx = best;
      const c = cams[Math.max(0, this.tvIdx)]; cam.position.copy(c); cam.up.set(0, 1, 0); cam.lookAt(p.pos);
      const dist = c.distanceTo(p.pos); fov = THREE.MathUtils.clamp(2 * Math.atan(14 / dist) * 180 / Math.PI, 8, 70); focus = dist;
    } else {
      const a = this.clock * 0.35; const r = 18;
      cam.position.set(p.pos.x + Math.sin(a) * r, p.pos.y + 4 + Math.sin(this.clock * 0.5) * 2, p.pos.z + Math.cos(a) * r);
      cam.up.set(0, 1, 0); cam.lookAt(p.pos); focus = cam.position.distanceTo(p.pos);
    }
    if (this.post instanceof NextPost) this.post.blur.lens(focus || 20, focus && !view.rearView && (gfx.depthOfField ?? true) ? 1 : 0);
    // A TV lens can be as narrow as 8 degrees. Never interpolate that zoom
    // through the player's engine intakes on the way into or out of rear view.
    if (!view.rearView) cam.fov += (this.fovFor(fov) - cam.fov) * (view.cameraCut ? 1 : Math.min(1, dt * 4));
    if (view.cameraCut) { this.hudTimer = 0.09; view.cameraCut = false; this.post.cut(); }
    cam.updateProjectionMatrix();
    this.sky.mesh.position.copy(cam.position);
    this.sunShadow.own = p.visual?.group ?? null; this.placeShadow(p.pos.x, p.pos.y, p.pos.z, fx, fz);
  }

  /** The shadow box follows the point (the player), its centre `ahead` metres along (fx, fz); snapped to whole texels of the map in
   *  the light's plane (no shimmering shadow edges). The cascades follow the camera by themselves – and its speed-FOV here. */
  placeShadow(x: number, y: number, z: number, fx: number, fz: number) {
    const rig = this.sunShadow, cam = this.camera, sa = this.cur.shadowAt; sa[0] = x; sa[1] = y; sa[2] = z; sa[3] = fx; sa[4] = fz;
    if (rig.csm && rig.csm.camera && Math.abs(cam.fov - this.csmFov) > 1) { this.csmFov = cam.fov; rig.onFov(); }
    if (!this.sun.castShadow) return;
    const ahead = rig.ahead, tx = rig.texel;
    this.tmpV.set(x + fx * ahead, y, z + fz * ahead);
    if (tx > 0) {
      const u = this.tmpV.dot(this.sunRight), v = this.tmpV.dot(this.sunUp), w = this.tmpV.dot(this.sunDir);
      const su = Math.round(u / tx) * tx, sv = Math.round(v / tx) * tx;
      this.tmpV.set(0, 0, 0).addScaledVector(this.sunRight, su).addScaledVector(this.sunUp, sv).addScaledVector(this.sunDir, w);
    }
    this.sun.target.position.copy(this.tmpV);
    this.sun.position.copy(this.tmpV).addScaledVector(this.sunDir, SH_BACK); this.hot?.place(this.tmpV);
    rig.update(this.tmpV, this.sunRight, this.sunUp, this.shadowWay.set(fx, 0, fz));
  }

  /** Draws every view into its canvas (single player: the one). */
  render(dt: number): void {
    for (const v of this.views) if (v.shown) this.withView(v, () => this.renderView(dt));
    if (this.split) this.renderer.setCanvasTarget(this.views[0].target);
  }

  /** Draws the current view. In splitscreen everything that hangs on one camera is first set for this view: canvas, sky, the shadow
   *  box round this human, decor LOD and ground cover, rain round this camera, the cockpit seen from inside only in its own picture. */
  private renderView(dt: number): void {
    const view = this.cur, r = this.renderer;
    if (this.split) {
      r.setCanvasTarget(view.target);
      this.sky.mesh.position.copy(this.camera.position);
      const sa = view.shadowAt; this.placeShadow(sa[0], sa[1], sa[2], sa[3], sa[4]);
      this.world.view(this.camera.position);
      this.particles.setView(this.camera.position, view.ambVel); this.particles.setAmbientFade(1 - view.cover);
      for (const u of this.views) u.pod.visual?.setCockpitView?.(u === view && u.inCockpit && this.state !== 'intro');
    }
    this.particles.setScale(view.rect.h * r.getPixelRatio()); // (size cap of the particles: a share of the view's height)
    const post = this.post; const p = this.player;
    const fly = this.state === 'intro' && this.flight;
    const cover = fly ? cameraShelter(this.td.main, fly.sampleAt(this.flightDist), view.camera.position)
      : cameraShelter(this.td.paths[p.path], p.idx, view.camera.position, p.upper);
    view.shelter = adaptLight(view.shelter, cover, dt);
    this.fog.shelter.value = view.shelter;
    if (this.room) { // (on the deck over a tunnel the sky is the right one)
      const q = fly ? this.td.main : this.td.paths[p.path], i = fly ? Math.round(fly.sampleAt(this.flightDist)) : p.idx, S = q.samples, a = S[Math.min(i, S.length - 2)], b = S[Math.min(i, S.length - 2) + 1];
      this.room.update(!fly && p.upper ? null : { samples: S, closed: q === this.td.main }, i, a && b ? Math.max(0.5, Math.hypot(b.x - a.x, b.z - a.z)) : 2, this.scene.environmentIntensity);
    }
    const sp = Math.hypot(p.vel.x, p.vel.z);
    const u = post.cine.uniforms;
    u.time.value = this.clock; u.speed.value = Math.min(1.5, sp / 150) * (!view.rearView && this.camMode === 4 ? 0.2 : 1);
    u.boost.value += ((boostThrust(p)) - u.boost.value) * Math.min(1, dt * 5);
    u.damage.value = Math.max(0, 1 - Math.min(p.hpL, p.hpR) / 40) * 0.8;
    u.flash.value = this.flash; u.flow.value += dt * (0.35 + 1.9 * Math.min(1, sp / 150));
    if (post.godRays) {
      // getWorldDirection updates the camera matrices; project into this frame, not the last one.
      const camDir = this.camera.getWorldDirection(this.tmpV2);
      const sp3 = this.tmpV.copy(this.camera.position).addScaledVector(this.sunDir, 5000).project(this.camera);
      const facing = camDir.dot(this.sunDir);
      // screenUV has its origin TOP-left on both backends → flip y (the old `+ sp3.y * 0.5` mirrored the sun, so shafts never showed)
      post.godRays.uniforms.sunPos.value.set(sp3.x * 0.5 + 0.5, 0.5 - sp3.y * 0.5);
      post.godRays.uniforms.intensity.value = sp3.z < 1 ? THREE.MathUtils.smoothstep(facing, 0.05, 0.72) * 0.5 : 0;
      const edge = 1 - THREE.MathUtils.smoothstep(Math.max(Math.abs(sp3.x), Math.abs(sp3.y)), 0.8, 0.98);
      post.lens.flare.value = sp3.z < 1 ? THREE.MathUtils.smoothstep(facing, 0.0, 0.55) * this.env.flare * edge : 0;
    }
    // Sun shafts (volumetrics 3): as strong as the direct light (moon and storm sun: faint) and as the air is hazy.
    if (post.shafts) {
      if (post.shafts.pending && this.sunShadow.maps().length) { this.rebuildPost(this.profile.gfx, this.postSsr); return this.renderView(dt); } // (built before the shadow maps existed)
      post.shafts.set(this.sunDir, this.sun.color, Math.max(0, Math.min(1, (this.sunBaseI - 0.8) / 1.9)) * (0.6 + 0.8 * this.env.volFog) * (this.profile.gfx.engine === 'next' ? this.profile.gfx.shafts ?? 1 : 1)); // (clear day 0.8 · fog, dust storm 1.4 · moon 0.15)
      if (post instanceof NextPost && (post.volume || this.particles.cloud)) this.feedAir(post.volume ?? null);
    }
    post.lens.aspect.value = this.camera.aspect; if (post.lens.frost) post.lens.frost.value = this.wxQ > 0 ? COAT.frost.value : 0;
    if (post.heat) {
      const hz = post.heat, P = hz.plumes, camP = this.camera.position;
      for (let k = 0; k < P.length; k++) { P[k].value.set(-2,-2,30,0); hz.tails[k].value.set(0,0); }
      const emitPod = (pod: PodState, slot: number, maxDist: number, scale: number) => {
        const v = pod.visual; if (!v || pod.dead > 0) return false;
        const podSpd = Math.hypot(pod.vel.x, pod.vel.z), boost = boostThrust(pod);
        const w0 = Math.min(1.21, 0.22 + pod.input.throttle*0.56 + boost*0.51 + pod.heat*0.23) * (1 - 0.14*Math.min(1, podSpd/125)) * scale;
        let gotL = false, gotR = false, any = false;
        for (let i = 0; i < v.exhaustLocal.length; i++) {
          const left = v.exhaustLocal[i].x < 0;
          if (v.engineOut[i] || (slot !== 0 && (left ? gotL : gotR))) continue;
          v.exhaustWorld(i, this.clock, this.tmpV3, undefined, 0.56);
          const dist = this.tmpV3.distanceTo(camP);
          if (dist <= 3 || dist >= maxDist) continue;
          this.tmpV3.project(this.camera);
          if (this.tmpV3.z <= 0 || this.tmpV3.z >= 1 || Math.abs(this.tmpV3.x) > 1.12 || Math.abs(this.tmpV3.y) > 1.12) continue;
          const rad = THREE.MathUtils.clamp((0.72+boost*0.22) / dist, 0.007, 0.058);
          const dFade = 1 - THREE.MathUtils.smoothstep(dist,maxDist*0.57,maxDist);
          const j = slot === 0 ? i : slot + (left ? 0 : 1);
          const load = v.drive.bank(v.exhaustLocal[i].x).load;
          P[j].value.set(this.tmpV3.x*0.5+0.5, 0.5-this.tmpV3.y*0.5, 1/rad, Math.min(1.21,w0*load)*dFade);
          v.exhaustWorld(i, this.clock, this.tmpV2, undefined, 2.8+(1.86*boost+pod.input.throttle)*load);
          this.tmpV2.project(this.camera);
          if (this.tmpV2.z > 0 && this.tmpV2.z < 1) hz.tails[j].value.set(
            (this.tmpV2.x-this.tmpV3.x)*0.5, (this.tmpV3.y-this.tmpV2.y)*0.5).clampLength(0,0.24);
          any = true;
          if (left) gotL = true; else gotR = true;
        }
        return any;
      };
      let anyHaze = emitPod(p, 0, 55, 1.0);
      // Pick the two closest living rival pods within 82 m for the remaining four slots (allocation-free)
      let r1: PodState | null = null, r2: PodState | null = null, d1 = 82 * 82, d2 = 82 * 82;
      for (let i = 0; i < this.pods.length; i++) {
        const q = this.pods[i]; if (q === p || q.dead > 0) continue; // (splitscreen: the other human counts as a rival here)
        const dd = q.pos.distanceToSquared(camP);
        if (dd < d1) { d2 = d1; r2 = r1; d1 = dd; r1 = q; } else if (dd < d2) { d2 = dd; r2 = q; }
      }
      if (r1 && emitPod(r1, 6, 82, 0.92)) anyHaze = true;
      if (r2 && emitPod(r2, 8, 82, 0.85)) anyHaze = true;
      hz.strength.value += ((anyHaze ? this.profile.gfx.heatHaze ?? 1 : 0) - hz.strength.value) * Math.min(1, dt * 6);
    }
    post.mirror?.draw(this.camera, p, this.pods, this.td);
    this.world.look(this.camera, this.scene, (this.sunShadow as { boxes?: readonly ShadowBox[] }).boxes ?? null); // (what nobody can see stays out, sight.ts)
    post.render(dt);
  }

  hud(): HudState {
    const p = this.player; const closed = this.td.main.closed;
    const best = p.lapTimes.length ? Math.min(...p.lapTimes) : null;
    const total = closed ? this.profile.race.laps : 1;
    const dm = damageModel(p.def.id), lostParts = p.parts ?? 0;
    const rearView = this.cur.rearView;
    return {
      speed: Math.round(Math.hypot(p.vel.x, p.vel.z) * 3.6), place: p.place, total: this.pods.length,
      lap: Math.max(1, Math.min(total, p.lap + 1)), laps: total, sprint: !closed,
      progress: closed ? 0 : Math.max(0, Math.min(1, p.rel / (this.td.finishIdx - this.td.startIdx))),
      time: this.raceTime, lastLap: p.lapTimes.length ? p.lapTimes[p.lapTimes.length - 1] : null, bestLap: closed ? best : null,
      // Internal L is screen-right in chase but screen-left in the rear-facing camera.
      hpL: Math.max(0, rearView ? p.hpL : p.hpR), hpR: Math.max(0, rearView ? p.hpR : p.hpL),
      partsL: partLamps(dm, lostParts, rearView ? -1 : 1), partsR: partLamps(dm, lostParts, rearView ? 1 : -1),
      heat: p.heat, boosting: p.boosting, boostFault: !!p.boostFault, overheat: p.overheat, repairing: p.repairing, airbrake: p.airbraking,
      wrongWay: p.wrongWay > 1.2, zeroG: p.zeroG, countdown: this.state === 'countdown' ? this.countdown : -1, intro: this.state === 'intro', trackKm: this.td.main.length / 1000,
      message: this.messageT > 0 && !(rearView && this.message === CAMERA_NAMES[this.camMode]) ? this.message : '',
      rearView, camName: rearView ? 'Rückblick' : CAMERA_NAMES[this.camMode], fps: this.fps, backend: this.backend + (this.governor.scale < 1 ? ` · Auflösung ${Math.round(this.governor.scale * 100)} %` : ''),
      ram: this.ramT > 0 && this.ramPod ? { name: this.ramPod.name, hp: this.ramPod.dead > 0 ? 0 : Math.max(1, Math.round(Math.min(this.ramPod.hpL, this.ramPod.hpR))) } : null,
      standings: [], dead: p.dead > 0, finished: p.finished,
      who: this.split ? this.cur.human.name : '', whoColor: this.cur.human.color,
      roll: p.rollCtl ?? 0, pitch: p.pitchCtl ?? 0, sliding: !!p.sliding, slideCharge: Math.min(1, (p.slideT ?? 0) / 1.6), airborne: !p.grounded && !p.zeroG, env: this.envLabel, ...this.surfaceHud(), heatEnv: this.heatMul, overdrive: Math.min(1, (p.overT ?? 0) / 3),
    };
  }

  results(sorted: PodState[]): RaceResult[] {
    const L = this.td.main.closed ? this.td.N * this.profile.race.laps : this.td.finishIdx - this.td.startIdx;
    return sorted.map((q, i) => {
      let time: number | null = q.finished ? q.finishTime : null;
      if (!q.finished) { const avg = Math.max(30, (q.prog * 2) / Math.max(1, this.raceTime)); time = this.raceTime + ((L - q.prog) * 2) / avg; }
      const h = this.humanOf.get(q), out = !!h && this.outSlots.has(h.slot ?? -1);
      if (out) time = null;
      return { place: i + 1, name: q.name, pod: q.def.name, color: q.color, isPlayer: q.isPlayer || (!!this.net && !!h), time, bestLap: q.lapTimes.length && this.td.main.closed ? Math.min(...q.lapTimes) : null, ...(this.net && h ? { slot: h.slot, out } : {}) };
    }).sort((a, b) => (a.time ?? 1e9) - (b.time ?? 1e9)).map((r, i) => ({ ...r, place: i + 1 }));
  }

  drawMinimap() {
    const c = this.minimap; if (!c) return;
    const ctx = c.getContext('2d'); if (!ctx) return;
    const W = c.width, H = c.height;
    const b = this.td.bounds; const pad = 10;
    const s = Math.min((W - pad * 2) / (b.maxX - b.minX), (H - pad * 2) / (b.maxZ - b.minZ));
    const ox = (W - (b.maxX - b.minX) * s) / 2, oz = (H - (b.maxZ - b.minZ) * s) / 2;
    const X = (x: number) => W - (ox + (x - b.minX) * s), Z = (z: number) => oz + (z - b.minZ) * s;

    // Bake static track outline once per race onto an offscreen canvas (50× faster minimap!)
    const vw = this.cur;
    if (!vw.mapBg || vw.mapW !== W || vw.mapH !== H) {
      const bg = document.createElement('canvas'); bg.width = W; bg.height = H;
      const bc = bg.getContext('2d')!;
      for (const path of this.td.paths) {
        bc.beginPath();
        const ps = path.samples;
        for (let i = 0; i < ps.length; i += 6) { if (i === 0) bc.moveTo(X(ps[i].x), Z(ps[i].z)); else bc.lineTo(X(ps[i].x), Z(ps[i].z)); }
        if (path.closed) bc.closePath();
        bc.strokeStyle = path.id === 0 ? 'rgba(255,255,255,0.82)' : path.isCave ? 'rgba(110,225,255,0.85)' : path.alt ? 'rgba(196,181,253,0.9)' : 'rgba(255,200,80,0.82)'; // (violet: a Nebenstrecke)
        bc.lineWidth = path.id === 0 ? 3 : 2; bc.setLineDash(path.id === 0 ? [] : [4, 3]); bc.stroke();
      }
      bc.setLineDash([]);
      // Overdraw elevated overpass bridges with a dark separation casing so crossings read cleanly on the minimap!
      const ms = this.td.main.samples;
      for (const [col, lw] of [['rgba(0,0,0,0.9)', 6], ['#7fe8ff', 3.2]] as const) {
        bc.strokeStyle = col; bc.lineWidth = lw; bc.beginPath(); let on = false;
        for (let i = 0; i < ms.length; i += 3) {
          if (ms[i].bridge) { if (!on) { bc.moveTo(X(ms[i].x), Z(ms[i].z)); on = true; } else bc.lineTo(X(ms[i].x), Z(ms[i].z)); } else on = false;
        }
        bc.stroke();
      }
      const st = this.td.main.samples[this.td.startIdx];
      bc.fillStyle = '#ff4040'; bc.fillRect(X(st.x) - 3, Z(st.z) - 3, 6, 6);
      if (!this.td.main.closed) { const fn = this.td.main.samples[this.td.finishIdx]; bc.fillStyle = '#40ff60'; bc.fillRect(X(fn.x) - 3, Z(fn.z) - 3, 6, 6); }
      vw.mapBg = bg; vw.mapW = W; vw.mapH = H;
    }

    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(vw.mapBg, 0, 0);
    const me = this.player;
    for (let i = 0; i < this.pods.length; i++) {
      const p = this.pods[i]; if (p === me || p.dead > 1e8) continue;
      const hum = this.humanOf.has(p); // (splitscreen and online: another human as a ringed dot of its colour)
      ctx.beginPath(); ctx.arc(X(p.pos.x), Z(p.pos.z), hum ? 4.5 : 3.5, 0, Math.PI * 2);
      ctx.fillStyle = p.color; ctx.fill(); if (hum) { ctx.strokeStyle = '#000000'; ctx.lineWidth = 1.5; ctx.stroke(); }
    }
    ctx.beginPath(); ctx.arc(X(me.pos.x), Z(me.pos.z), 5, 0, Math.PI * 2);
    ctx.fillStyle = me.color; ctx.fill(); ctx.strokeStyle = '#00d0ff'; ctx.lineWidth = 2; ctx.stroke();
  }

  dispose() {
    this.disposed = true; cancelAnimationFrame(this.raf); this.netOff?.();
    window.removeEventListener('keydown', this.onKey); window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur); window.removeEventListener('focus', this.onFocus);
    this.ro?.disconnect();
    for (const v of this.views) v.audio?.dispose();
    this.raceLights?.dispose(); this.headlights?.dispose(); this.hot?.dispose();
    if (this.beams) { const m = this.beams.mesh; m.geometry.dispose(); m.material.dispose(); m.dispose(); }
    this.pods.forEach(p => p.visual?.dispose());
    this.wreckage.dispose();
    this.weather?.dispose(); this.world?.dispose(); this.particles?.dispose(); this.debris?.dispose(); this.scrap?.dispose(); for (const v of this.views) v.post?.dispose(); this.sunShadow?.dispose(); this.shields?.dispose(); this.tracksDisp.forEach(d => d.dispose());
    this.sky?.mesh.geometry.dispose(); (this.sky?.mesh.material as THREE.Material | undefined)?.dispose();
    (this.scene.environment as THREE.Texture | null)?.dispose(); this.endBake?.(); this.photos?.dispose();
    this.radiance?.dispose();
    for (const v of this.views) if (v.index > 0 && v.target) { v.target.dispose(); v.canvas?.remove(); } // (a view's own canvas)
    const over = Promise.resolve(this.renderer?.dispose() as unknown), loaded = !!this.whole; this.renderer?.domElement.remove();
    void over.then(() => setTimeout(() => { if (loaded) takeApart(this.scene); letGo(); }, 500)); // (Three.js remembers the last thing it drew, and with it this whole course: render/letGo.ts)
  }
}

export function fmt(t: number | null) {
  if (t == null || !isFinite(t)) return '--:--.---';
  const m = Math.floor(t / 60), s = t - m * 60;
  return `${m}:${s < 10 ? '0' : ''}${s.toFixed(3)}`;
}
