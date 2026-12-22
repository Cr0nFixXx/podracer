import * as THREE from 'three/webgpu';
import { METHANE, resolveEnvironment, type EnvBuild, type EnvFx, type EnvTimeline } from './environment';
import { SUN_LIGHT, WEATHER } from './materials';
import { warmLakeSurfaces } from './lakeMirror';
import { beginTextureEpoch, generateTextures, hasTextureWorkers, restoreSkyTiles, setTextureAnisotropy, textureStats } from './textures';
import { makeBeams, makeHeadlightRig } from './lights';
import { RaceLights } from './raceLights';
import { makeHeatShields } from './heatShield';
import { buildGroundTracks, trackLife, TrackLayer, TRACK_SAND_LIFE, type GroundTracks } from './groundTracks';
import { DRIFT, surfaceWeather, WIND_DIR } from './terrainMaterial';
import { bankPressure, SeaState } from './seaState';
import { DebrisPool } from './debris';
import { Wreckage } from './wreckage';
import { DS, TUNNEL_SHOULDER, roadClimb, roadSurfaceAt, tunnelCeiling } from './trackBuilder';
import { SURF, WORLD_GRIP, lensSpray, splashes, surfaceOf, surfacePalette, trackHasSurface, trackSplashes, type SurfaceDef } from './surfaces';
import { SnowField } from './snowField';
import { keysLabel, normalizeKeys, padLabel, padValue, type Action, type KeyMap } from './keymap';
import { podCollision, podEnvelope } from './podDesigns';
import { podLayout, type PodLayout } from './podLayouts';
import { insideDetention } from './detention';
import { WeatherFx } from './weather';
import { SH_BACK, setupSunShadow, type SunShadow } from './sunShadow';
import { DIFFICULTIES, PILOTS, PODS, THEMES, TRACKS } from './data';
import { CAMERA_NAMES, ENV_MAP_SIZE, REAR_CAM, effectiveStats, MAX_OPPONENTS, rearCamDistance, type Profile, type GfxSettings } from './settings';
import { pickRivals, rivalKit } from './roster';
import { buildTrack, type TrackData } from './trackBuilder';
import { buildWorld, type World, worldTextureSpecs } from './world';
import { makeHdriDome, makeSky, sunDirection } from './sky';
import { createWorldHdri, worldHdriSpec } from './worldHdri';
import { buildPodModel, setPodLodScale } from './podModel';
import { setPodTextureAnisotropy } from './podTextures';
import { Particles, dustShade, mineMotes, moonDustRoom, moonWakeFar, rivalTrailReach } from './particles';
import { PostFX, shaftsOn } from './post';
import { stepLensWet } from './visor';
import { AudioFX, boostAlarmLevel, stereoPan, type WorldAudioState } from './audio';
import { buildIntroFlight, type FlightPose, type IntroFlight } from './introFlight';
import { HOVER, boostThrust, updateBoostPressure, aiInputs, applyDamage, bodyToWorld, manualReset, podParams, stepPod, tickRespawn, worldToBody, type PodState, collidePods } from './physics';
import { SMOKE_START_HP, damageModel, engineSmokeLevel, lostMessage, partLamps } from './podDamage';
import { applyAtmosphere, nearestSampleAround, probeTunnel, tunnelFogSpec } from './atmosphere';
import type { LifeAudio } from './wildlife';
import { PlayerView, seatCamera } from './playerView';
import { raceOver, soloSession, viewFov, viewRects, type Human, type NetRace, type RaceSession } from './session';
import { GO_LEAD, INTERP_DELAY, LOAD_WAIT, SEND_HZ, SnapBuffer, packPod, unpackPod } from '../net/protocol';
import type { NetMsg } from '../net/lobby';
import type { RelayMsg } from '../net/client';

const ZERO = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const NO_KEYS: ReadonlySet<string> = new Set<string>();
/** the world sound of a view that plays only its own pod (splitscreen: view 2) */
const QUIET_WORLD: WorldAudioState = { themeId: '', geyser: 0, rotor: 0, rotorHz: 2, crawler: 0, bird: 0, herd: 0, detention: 0, methane: false };
const AUTO_PILOT = () => ({ skill: 0.9, speedF: 0.9, lineOff: 0, takeShortcut: false, boostUntil: 0, repairMode: false, noiseT: 0, rubber: 1 });
const C_ICE = new THREE.Color('#d8f2ff'), WHITE_C = new THREE.Color(1, 1, 1);
export { CAMERA_NAMES };

export interface Standing { name: string; color: string; isPlayer: boolean; gap: string; finished: boolean; }
/** Chase camera: metres behind the pod's origin at rest (the cockpit hangs 2.4–6.8 m behind the origin) and above it. */
export const CHASE_DIST = 12, CHASE_HEIGHT = 4.1;
export interface HudState {
  speed: number; place: number; total: number; lap: number; laps: number; sprint: boolean; progress: number;
  time: number; lastLap: number | null; bestLap: number | null;
  hpL: number; hpR: number; heat: number; boosting: boolean; overheat: boolean; boostOut?: boolean; repairing: boolean; airbrake: boolean;
  /** 2026-11-23: the intro flight is showing (RaceView then shows the track's card and „Rennen starten" instead of the HUD); length of the main path */
  intro: boolean; trackKm: number;
  wrongWay: boolean; zeroG: boolean; countdown: number; message: string; camName: string; fps: number; backend: string; standings: Standing[]; dead: boolean;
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
  /** 2026-12-22: true while looking back (hold action or `Rückansicht` camera mode) */
  rearView?: boolean;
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
  renderer!: THREE.WebGPURenderer; backend = 'WebGL2'; scene = new THREE.Scene();
  world!: World; td!: TrackData; particles!: Particles;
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
  get post() { return this.cur.post; } set post(v: PostFX) { this.cur.post = v; }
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
  sunShadow!: SunShadow; /** whether the scene pass of `post` carries the reflection targets */ private postSsr = false;
  /** does the track have water at all (spray on the lens) */
  private sprayTrack: boolean | null = null;
  env!: EnvFx; weather!: WeatherFx; hemi!: THREE.HemisphereLight;
  private readonly sea = new SeaState();
  private raceLights?: RaceLights;
  keymap: KeyMap = normalizeKeys(null); envLabel = '';
  fog!: ReturnType<typeof applyAtmosphere>;
  lightRig: ReturnType<typeof makeHeadlightRig> | null = null; private tmpM = new THREE.Matrix4();
  private beamDipQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.048);
  /** Session 13: environment timeline (time of day × weather) + derived runtime state */
  tl!: EnvTimeline; envBuild!: EnvBuild; envInit = false; baseGrip = 1; wet = 0; wetTarget = 0; private sunBaseI = 1; private envI = 0.85; private envLum = 1;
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
  hudTimer = 0; mapTimer = 0; fps = 60; fpsAcc = 0; fpsCount = 0;
  finishShown = false; postTimer = 0;
  gripMul = 1; /** engine-heat factor of climate and weather (EnvFx.heat) */ heatMul = 1; private snowAcc = 0; lastBeep = 99;
  raf = 0; ro: ResizeObserver | null = null;
  // Pre-allocated scratch math objects (zero per-frame GC allocations!)
  tmpV = new THREE.Vector3(); tmpV2 = new THREE.Vector3(); tmpV3 = new THREE.Vector3();
  private readonly spraySample = { height: 0, foam: 0 };
  private readonly tmpBox = new THREE.Box3();
  private readonly tmpSphere = new THREE.Sphere();
  private readonly tmpPV = new THREE.Matrix4();
  private readonly viewFrustums: THREE.Frustum[] = [];
  private readonly glowCols = new Map<string, THREE.Color>();
  private readonly occRivals = new Set<PodState>();
  private shieldsWasAny = false;
  private glowColorOf(hex: string): THREE.Color {
    let c = this.glowCols.get(hex);
    if (!c) { c = new THREE.Color(hex).multiplyScalar(0.88); this.glowCols.set(hex, c); }
    return c;
  }
  tmpQ = new THREE.Quaternion(); tmpQ2 = new THREE.Quaternion(); tmpC = new THREE.Color(); dustCol = new THREE.Color(); barrierGlow = new THREE.Color();
  private snowLight = 1; private moonShade = new THREE.Color(1, 1, 1); private moonDusty = false; // (a track with regolith)
  /** methane rain (Malastare): colour of the spray off the wet road and of the flames a boost lights in the rain; null = water */
  private methaneSpray: THREE.Color | null = null; private methaneFlame: THREE.Color | null = null;
  private tunBaseCol = new THREE.Color(); private tunMineCol = new THREE.Color();
  private envRT: { dispose: () => void } | null = null;
  private layoutCache = new Map<string, PodLayout>();
  private layoutOf(def: PodState['def']): PodLayout {
    let l = this.layoutCache.get(def.id);
    if (!l) { l = podLayout(def); this.layoutCache.set(def.id, l); }
    return l;
  }
  lifeAudio: LifeAudio = { bird: 0, herd: 0, crawler: 0 };
  worldAudio: WorldAudioState = { themeId: 'desert', geyser: 0, rotor: 0, rotorHz: 2, crawler: 0, bird: 0, herd: 0, detention: 0, methane: false };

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
  static splitGfx(g: GfxSettings): GfxSettings { return { ...g, csm: false, surfaceSim: 0 }; }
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
    const res = resolveEnvironment(THEMES[trackDef.theme], this.profile.race.timeOfDay, this.profile.race.weather);
    const { theme, fx, build } = res;
    this.env = fx; this.envBuild = build; this.tl = res.timeline; this.envLabel = res.label; this.keymap = normalizeKeys(this.profile.keys);
    this.baseGrip = WORLD_GRIP; // 2026-11-23: the surfaces carry it all (surfaces.ts) – the weather still multiplies it
    this.gripMul = this.baseGrip * fx.grip; this.heatMul = fx.heat;
    this.dustBase.set(theme.palette.ground[1]); this.dustCol.copy(this.dustBase);
    this.dustAmt = theme.terrain === 'prison' || theme.road === 'cityRoad' ? 0.35 : theme.id === 'ice' ? 0.8 : 1; // little loose dust on metal decks
    this.barrierGlow.set(theme.barrierColor).multiplyScalar(1.25);

    // Load-time optimisation: texture workers start NOW and run in parallel with renderer init, track build and sky/PMREM setup
    beginTextureEpoch(); // textures of the world before the previous one are released
    if (hasTextureWorkers()) void generateTextures(worldTextureSpecs(theme, gfx), gfx.anisotropy ?? 8).catch(() => { /* buildWorld retries */ });
    this.cb.onLoading(0.01, 'Initialisiere Renderer …');
    const r = new THREE.WebGPURenderer({ antialias: false, powerPreference: 'high-performance', forceWebGL: gfx.backend === 'webgl' });
    await Promise.all([r.init(), restoreSkyTiles()]);
    this.backend = (r.backend as unknown as { isWebGPUBackend?: boolean }).isWebGPUBackend ? 'WebGPU' : 'WebGL2';
    if (this.disposed) { r.dispose(); return; }
    // splitscreen draws every view into a canvas of its own (THREE.CanvasTarget) – the WebGL2 fallback has no such thing
    if (this.split && this.backend !== 'WebGPU') { r.dispose(); throw new Error('Splitscreen braucht WebGPU – dieser Browser bietet nur WebGL2.'); }
    const w0 = Math.max(1, this.container.clientWidth), h0 = Math.max(1, this.container.clientHeight);
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = theme.exposure;
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.shadowMap.enabled = gfx.shadows > 0; r.shadowMap.type = THREE.PCFShadowMap;
    this.renderer = r;
    setPodTextureAnisotropy(gfx.anisotropy ?? 8);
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
    this.sky = makeSky(theme, false);
    this.scene.add(this.sky.mesh);
    this.sunDir.copy(sunDirection(theme));
    SUN_LIGHT.dir.value.copy(this.sunDir);
    SUN_LIGHT.strength.value = Math.max(0, Math.min(1, (theme.sunIntensity - 0.35) / 2.2));
    this.sunRight.crossVectors(UP, this.sunDir).normalize();
    if (this.sunRight.lengthSq() < 1e-4) this.sunRight.set(1, 0, 0);
    this.sunUp.crossVectors(this.sunDir, this.sunRight).normalize();

    const pm = new THREE.PMREMGenerator(r);
    // Bespoke linear HalfFloat HDRI per world (aligned with resolved sun, horizon silhouette, ground bounce & HDR lightformers)
    const hdriW = this.profile.gfx.texRes >= 2048 ? 1024 : 512;
    const hdrTex = createWorldHdri(build.envTheme, hdriW, hdriW >> 1);
    const envScene = new THREE.Scene(); const envDome = makeHdriDome(hdrTex); envScene.add(envDome);
    { const c1 = new THREE.Color(build.envTheme.skyHorizon), c2 = new THREE.Color(build.envTheme.skyTop), L = (c: THREE.Color) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b; this.envLum = Math.max(1e-3, L(c1) * 0.6 + L(c2) * 0.4); }
    const envRT = pm.fromScene(envScene, 0.004, 1, 2000, { size: this.profile.gfx.texRes >= 1024 ? ENV_MAP_SIZE : 256 });
    this.envRT = envRT;
    this.scene.environment = envRT.texture;
    this.scene.environmentIntensity = worldHdriSpec(theme.id).envScale;
    envDome.geometry.dispose(); (envDome.material as THREE.Material).dispose(); hdrTex.dispose();
    pm.dispose();

    this.scene.fog = new THREE.FogExp2(theme.fogColor, theme.fogDensity / gfx.drawDistance);
    // Slightly leaner flat hemisphere fill so the directional HDRI + sun carve realistic shadow contrast
    const hemi = new THREE.HemisphereLight(theme.hemiSky, theme.hemiGround, 0.42); this.scene.add(hemi); this.hemi = hemi;
    const sun = new THREE.DirectionalLight(theme.sunColor, theme.sunIntensity);
    sun.castShadow = gfx.shadows > 0;
    this.scene.add(sun); this.scene.add(sun.target); this.sun = sun;
    // range, depth and soft ends of the sun shadows – one map or two cascades (`gfx.csm`): sunShadow.ts
    this.sunShadow = setupSunShadow(sun, gfx.shadows, !!gfx.csm);

    // track & world
    this.loadMs.init = Math.round(performance.now() - tL0);
    this.cb.onLoading(0.03, 'Berechne Streckenverlauf …');
    await new Promise(res => setTimeout(res, 0));
    this.td = buildTrack(trackDef);
    { const sf = new SnowField(this.td); if (sf.runs.length) this.td.snow = sf; } // 2026-11-22: powder snow keeps the trails of the pods
    {
      const avgY = this.td.main.samples.reduce((a, s) => a + s.y, 0) / this.td.N;
      const fogFloor = Math.min(avgY - 14, this.td.bounds.minY - 6);
      this.fog = applyAtmosphere(this.scene, theme, theme.fogDensity / gfx.drawDistance, fogFloor, this.sunDir, fx.volFog, gfx.volumetrics ?? 2);
      const tfs = tunnelFogSpec(theme.id);
      this.tunBaseCol.set(tfs.color); this.tunMineCol.set(tfs.mineColor ?? tfs.color);
    }
    this.world = await buildWorld(this.td, theme, gfx, (p, m) => this.cb.onLoading(0.05 + p * 0.85, m));
    this.world.setShadowReach(this.sunShadow.reach);
    if (this.disposed) return;
    this.scene.add(this.world.group);

    // particles
    // (room in the soft pool: a powder field for the snow the pods plough up, a track with regolith for the fine moon dust)
    this.moonDusty = trackHasSurface(this.td.paths, 'regolith');
    this.sprayTrack = trackSplashes(this.td.paths);
    const sprayRoom = this.sprayTrack && gfx.shaderDetail > 0 ? 1900 : 0;
    this.particles = new Particles(gfx.particles, sprayRoom + (this.td.snow ? 1400 : 0) + moonDustRoom(this.moonDusty, gfx.shaderDetail ?? 1), gfx.shaderDetail ?? 1);
    this.particles.initAmbient(theme.ambient, build.wind, Math.max(1, build.ambMax / 0.45), build.methane ? METHANE.rain : undefined);
    // 2026-11-23 (user): on Malastare it rains methane – green drops, wetness, spray, lightning and lens drops; the boost sets it alight
    if (build.methane) { this.methaneSpray = new THREE.Color(0.5, 0.72, 0.3); this.methaneFlame = new THREE.Color(METHANE.flame).multiplyScalar(1.25); this.sky.uniforms.flashCol.value.setRGB(...METHANE.flash); }
    WEATHER.tint.value.setRGB(...(build.methane ? METHANE.wet : [1, 1, 1] as [number, number, number])); // (a global of all ground materials: set for every race)
    this.wxQ = [0, 0.5, 1][gfx.weatherFx ?? 2] ?? 1; setPodLodScale(gfx.podDetail ?? 1);
    this.weather = new WeatherFx(fx, this.particles, this.scene, theme.sunAz * Math.PI / 180 + 1.1, build.bolt, build.methane); this.weather.quality = this.wxQ;
    this.scene.add(this.particles.group); this.scene.add(this.debris.mesh); this.scene.add(this.scrap.mesh);
    this.scene.add(this.wreckage.group);

    // pods (player = full hero detail; opponents = merged whole-pod + automatic 2-tier distance LOD!)
    this.loadMs.world = Math.round(performance.now() - tL0) - this.loadMs.init;
    this.cb.onLoading(0.92, 'Montiere Podracer …');
    await new Promise(res => setTimeout(res, 0));
    this.createPods();
    this.raceLights = new RaceLights(this.scene);
    this.raceLights.quality(gfx.shadows);
    // Bespoke mounted 3D headlights + flush port/starboard nav markers (2026-12-21: replaces floating spheres).
    // Cheap instanced optics/beams also switch on inside tunnels on daytime races (0 draws when off in open daylight);
    // the real SpotLight `headLamp` stays gated by `build.lights` so daytime shaders keep the lower light count.
    const hasTunnels = this.td.paths.some(pa => pa.samples.some(q => q.roof > 0));
    if (build.lights || hasTunnels) {
      this.lightRig = makeHeadlightRig(this.pods.length);
      this.scene.add(this.lightRig.group);
      if ((gfx.volumetrics ?? 2) > 0) { this.beams = makeBeams(this.pods.length * 2); this.scene.add(this.beams.mesh); }
    }
    if (build.lights) {
      // (2026-11-23: wider and with a flatter falloff – decay 1.7 instead of 2 – so that walls and rock borders 150 m ahead still catch light)
      for (const v of this.views) { const sl = new THREE.SpotLight('#dfeaff', HEAD_LAMP, 0, 0.62, 0.7, 1.7); this.scene.add(sl); this.scene.add(sl.target); v.headLamp = sl; } // (one per human)
    }

    if (this.td.paths.some(pa => pa.samples.some(q => surfaceOf(q.surf).liquid === 'lava'))) { this.shields = makeHeatShields(this.pods.length); this.shieldAmt = new Float32Array(this.pods.length); this.scene.add(this.shields.mesh); }
    // 2026-11-23 (user): subtle tracks in sand, dunes, beach, ash and moon dust – look only (groundTracks.ts). In moon dust they stay
    // for the whole race: Oovo gets a larger ring.
    if (this.td.paths.some(pa => pa.samples.some(q => trackLife(q.surf) > 0))) {
      const forever = this.td.paths.some(pa => pa.samples.some(q => trackLife(q.surf) === Infinity));
      this.tracks = buildGroundTracks(new TrackLayer(forever ? 72000 : 36000), this.scene, this.tracksDisp);
      this.sandLife = forever ? Infinity : TRACK_SAND_LIFE;
    }

    for (const v of this.views) this.withView(v, () => {
      this.post = new PostFX(r, this.scene, this.camera, gfx, this.postEnvironment(gfx, build.flare)); this.tintLens(); this.updateLens(0);
      this.post.lens.sunColor?.value.set(theme.sunColor);
      this.audio = new AudioFX(this.profile.volume);
      const lay = podLayout(this.player.def);
      this.audio.setPodProfile(lay.engines[0].spec.style, lay.engines.length, lay.binders.length, this.split ? 0.78 : 1);
    });
    this.postSsr = gfx.ssr;
    this.applyEnv(0);
    this.sea.update(0, this.env.wind, this.env.rain, 0);
    surfaceWeather(this.sea,this.clock);

    // Full GPU warmup: compile HalfFloat scenePass + shadow + particle + both pod LODs + all PostFX passes & flush VRAM uploads!
    this.loadMs.pods = Math.round(performance.now() - tL0) - this.loadMs.init - this.loadMs.world;
    console.info(`[load] init ${this.loadMs.init} ms · world ${this.loadMs.world} ms (textures ${this.world.timings.texMs} ms, ${textureStats.cached} from cache, ${textureStats.workers} workers${textureStats.jobMs.length ? ', jobs ' + textureStats.jobMs.join('/') + ' ms' : ''}) · pods ${this.loadMs.pods} ms`);
    this.cb.onLoading(0.96, 'Wärme Grafik-Pipeline auf …');
    await new Promise(res => setTimeout(res, 0));
    for (const v of this.views) this.withView(v, () => this.updateCamera(0.016));
    this.world.setLight(this.lightLevel); this.world.update(0, this.camera.position, this.pods);
    this.updateVisuals(0.016);
    this.updateLights();
    this.particles.seedWarmup(this.camera.position);
    for (const p of this.pods) if (!p.isPlayer) p.visual?.setDistance(10, true); // expose both near & far LOD once for compilation
    this.debris.warm(true); this.scrap.warm(true); this.wreckage.warm(true);
    if (this.lightRig) { this.lightRig.lenses.visible = this.lightRig.halos.visible = this.lightRig.markers.visible = this.lightRig.housings.visible = true; }
    if (this.beams) this.beams.mesh.visible = true;
    const restoreLakes = warmLakeSurfaces(this.world);
    try {
      for (const v of this.views) {
        r.setCanvasTarget(v.target); this.particles.setScale(v.rect.h * r.getPixelRatio());
        v.post.mirror?.warmup(v.camera, this.pods);
        await v.post.warmup(r);
      }
    } finally { restoreLakes(); }
    r.setCanvasTarget(this.views[0].target);
    this.debris.warm(false); this.scrap.warm(false); this.wreckage.warm(false);
    this.updateLights();
    this.particles.clear();
    for (const p of this.pods) if (!p.isPlayer) p.visual?.setDistance(p.pos.distanceTo(this.camera.position), false);
    if (this.disposed) return;

    window.addEventListener('keydown', this.onKey); window.addEventListener('keyup', this.onKeyUp);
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
      const vis = buildPodModel(e.def, colors, geo, this.profile.gfx.texRes, !e.isPlayer, podOpts);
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
    if (e.repeat) return;
    this.keys.add(e.code);
    const kb = this.views.find(v => v.human.device.keyboard) ?? null; // (splitscreen: the keyboard belongs to one human)
    if (kb && this.keymap.view.includes(e.code)) this.withView(kb, () => this.cycleCamera());
    if (kb && this.keymap.reset.includes(e.code)) { e.preventDefault(); this.withView(kb, () => this.resetPlayer()); } // (Backspace must not page back in the browser)
    if (this.state === 'intro' && (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space')) { e.preventDefault(); this.beginRace(); return; }
    if (e.code === 'Escape' || e.code === 'KeyP') this.setPaused(!this.paused);
    if (!this.paused) for (const v of this.views) v.audio?.resume(); // (was unconditional: pressing Esc suspended the audio and resumed it right away)
  };
  onKeyUp = (e: KeyboardEvent) => { this.keys.delete(e.code); };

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
      this.camInit = false; this.cover = 0; v.lookBack = false; v.prevRear = false;
      this.prevStartBtn = true; this.prevResetBtn = true; this.prevCamBtn = true; // (the button that started the race is still held)
      this.audio.setFlyover(false); this.audio.resume();
      this.updateCamera(0.016); this.camera.fov = this.fovFor(this.profile.gfx.fov); this.camera.updateProjectionMatrix();
    });
  }
  /** the vertical field of view for the current view: in splitscreen a view wider than 16:9 keeps the horizontal view of 16:9 (session.ts) */
  private fovFor(fov: number) { return this.split ? viewFov(fov, this.camera.aspect) : fov; }
  private isRearView(v: PlayerView = this.cur) { return this.state !== 'intro' && (v.lookBack || v.camMode === REAR_CAM); }
  cycleCamera() { this.camMode = (this.camMode + 1) % CAMERA_NAMES.length; this.camInit = false; this.showMsg(CAMERA_NAMES[this.camMode], 1.2); this.audio?.cameraClick(); }
  /** Reset key (2026-11-23): puts the player's pod back on the track – only while the race runs (`manualReset` in physics.ts). */
  resetPlayer() {
    if (this.paused || this.state !== 'race') return;
    if (manualReset(this.player)) { this.cur.stuckT = 0; this.cur.stuckShown = true; this.showMsg('ZURÜCK AUF DIE STRECKE', 1.6); this.audio.reset(); }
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
    this.paused = p; this.cb.onPause(p);
    for (const v of this.views) {
      if (p) { v.lookBack = false; if (!this.net) v.audio?.suspend(); } else { v.audio?.resume(); v.prevStartBtn = true; v.prevResetBtn = true; v.prevCamBtn = true; } // (a button held while resuming is not a new press)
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
    let roll = on('rollRight') - on('rollLeft');
    let pitch = on('pitchUp') - on('pitchDown');
    let lookBack = on('lookBack') === 1;
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    // splitscreen: a human whose gamepad is gone pauses the race (it comes back with the same index when it is plugged in again)
    if (this.split && dev.pad !== null && !pads[dev.pad]?.connected) { if (!this.paused && this.state !== 'post') { this.pauseNote = `Gamepad von ${v.human.name} getrennt – wieder anschließen, dann „Weiter".`; this.setPaused(true); } return; }
    for (const gp of pads) {
      if (!gp || (this.split && gp.index !== dev.pad)) continue;
      // Session 16: rebindable gamepad mapping (keymap.ts → PadMap); analog triggers / sticks stay analog
      const pm = this.padmap, pv = (a: Action) => padValue(gp, pm[a]);
      const st = pv('right') - pv('left'); if (Math.abs(st) > 0.02) steer = st;
      throttle = Math.max(throttle, pv('thrust')); brake = Math.max(brake, pv('brake'));
      if (pv('boost') > 0.5) boost = true; if (pv('airbrake') > 0.5) airbrake = true; if (pv('repair') > 0.5) repair = true;
      const rl = pv('rollRight') - pv('rollLeft'); if (Math.abs(rl) > 0.02) roll = rl;
      const pt = pv('pitchUp') - pv('pitchDown'); if (Math.abs(pt) > 0.02) pitch = pt;
      if (pv('lookBack') > 0.5) lookBack = true;
      const cam = pv('view') > 0.5; if (cam && !this.prevCamBtn) this.cycleCamera(); this.prevCamBtn = cam;
      const rs = pv('reset') > 0.5; if (rs && !this.prevResetBtn) this.resetPlayer(); this.prevResetBtn = rs;
      // Start pauses on the press, not while held: the menu's own Start = „Weiter" would otherwise pause again at once (usePadNav.tsx)
      { const st = !!gp.buttons[9]?.pressed; if (st && !this.prevStartBtn && !this.paused) this.setPaused(true); this.prevStartBtn = st; }
      break;
    }
    v.lookBack = lookBack;
    inp.steer = steer; inp.throttle = throttle; inp.brake = brake; inp.boost = boost; inp.airbrake = airbrake; inp.repair = repair; inp.pitch = pitch; inp.roll = roll;
  }

  loop = (now: number) => {
    if (this.disposed) return;
    this.raf = requestAnimationFrame(this.loop);
    if (this.paused && !this.net) return; // (online the race goes on under the pause menu – the others are still flying)
    let dt = (now - this.lastT) / 1000; this.lastT = now;
    dt = Math.max(0, Math.min(dt, 0.05));
    this.fpsAcc += dt; this.fpsCount++;
    if (this.fpsAcc > 0.5) { this.fps = Math.round(this.fpsCount / this.fpsAcc); this.fpsAcc = 0; this.fpsCount = 0; }
    this.update(dt);
    this.render(dt);
  };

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
      if (c !== this.lastBeep && c <= 3 && c >= 1) { this.views[0].audio.countdown(c); this.lastBeep = c; }
      if (this.countdown <= 0) { this.state = 'race'; this.views[0].audio.countdown(0); this.showAll('LOS!', 1.2); for (const p of this.pods) p.lapStart = 0; }
    } else if (this.net && this.goAt) this.raceTime = Math.max(this.raceTime, (this.net.client.now() - this.goAt) / 1000); // (online: the relay's clock – the same race time on every machine)
    else this.raceTime += dt;

    if (this.state === 'intro') { /* the pods wait; the overlay's button, Enter and the gamepad's Start / A end the intro (RaceView, onKey, usePadNav) */ }
    else for (const v of this.views) { // (a human who is home – or still flying when the race is over – is flown by the autopilot)
      if (v.pod.finished || this.state === 'post') { v.lookBack = false; if (!v.pod.ai) v.pod.ai = AUTO_PILOT(); }
      else if (this.paused) { v.lookBack = false; const i = v.pod.input; i.throttle = 0; i.brake = 0; i.steer = 0; i.boost = false; i.airbrake = false; i.repair = false; i.pitch = 0; i.roll = 0; } // (online, pause menu open)
      else this.withView(v, () => this.readInput());
    }
    const humans = this.humans, targets = this.net ? this.allHumans : humans; // (online: the humans of every machine are the Gegner's targets)
    for (const p of this.pods) {
      if (p.ai && !p.remote && (!p.isPlayer || p.finished || this.state === 'post')) aiInputs(p, this.td, this.pods, this.raceTime, p.isPlayer ? null : targets);
      if (frozen) p.input.boost = false;
    }
    if (this.net) this.netFollow(dt, frozen); // pods computed elsewhere: their state at the moment INTERP_DELAY s ago
    // physics substeps
    this.acc += dt; const h = 1 / 120; let steps = 0;
    while (this.acc >= h && steps < 6) {
      for (const p of this.pods) if (!p.remote) stepPod(p, this.td, h, this.raceTime, this.gripMul, frozen, this.heatMul);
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
    for (const f of this.world.setPieces.update(this.clock, this.raceTime, this.pods, dt, frozen)) {
      let dMin = Infinity; // (the dust is thrown once; shake, sound and message go to every human close enough)
      for (const v of this.views) this.withView(v, () => {
        const d = Math.hypot(f.x - this.player.pos.x, f.z - this.player.pos.z); dMin = Math.min(dMin, d);
        const pan = this.panTo(f.x, f.z);
        if (f.type === 'dust') { if (d < 140) { this.player.shake = Math.min(1, this.player.shake + 0.55 * (1 - d / 140)); this.audio.hit(34 * (1 - d / 140), 'rock', pan); } }
        else if (f.type === 'slam') { if (d < 165) { this.player.shake = Math.min(1, this.player.shake + 0.25 * (1 - d / 165)); this.audio.gateSlam(1 - d / 165, pan); } }
        else if (f.type === 'ice') { if (d < 600) this.showMsg('EISBRUCH!', 2); if (v.index === 0 && d < 420) this.audio.rockfall(1 - d / 420, true, pan); }
        else if (f.type === 'collapse') { if (d < 600) this.showMsg('STEINSCHLAG!', 2); if (v.index === 0 && d < 420) this.audio.rockfall(1 - d / 420, false, pan); }
      });
      if (f.type === 'dust' && dMin < 340) this.particles.dust(this.tmpV.set(f.x, f.y, f.z), ZERO, this.dustCol, 18);
      else if (f.type === 'ice' && dMin < 380) this.particles.dust(this.tmpV.set(f.x, f.y, f.z), ZERO, C_ICE, 22);
    }
    // deaths / finish
    for (const p of this.pods) {
      if (p.remote) continue; // (its own machine puts it back and sees it home)
      if (tickRespawn(p, this.td, dt) === 'patched') { p.visual?.clearMarks?.(); this.viewOf(p)?.audio.respawn(); } // a pod that comes back from a crash is patched up: parts back, hit marks gone (after a manual reset it is as it was)
      if (!p.finished && !frozen) {
        const done = this.td.main.closed ? p.lap >= this.profile.race.laps : p.rel >= this.td.finishIdx - this.td.startIdx;
        if (done) {
          p.finished = true; p.finishTime = this.raceTime;
          if (!this.td.main.closed) p.lapTimes.push(this.raceTime);
          const pv = this.viewOf(p);
          if (pv) { const place = this.pods.filter(q => q.finished).length; pv.showMsg(place === 1 ? 'SIEG!' : `ZIEL – Platz ${place}`, 5); pv.audio.finish(place); }
        }
      }
      const pv = p.isPlayer && this.td.main.closed ? this.viewOf(p) : null;
      if (pv && p.lapTimes.length && p.lapTimes.length !== pv.lapsShown) {
        pv.lapsShown = p.lapTimes.length;
        if (!p.finished) { const fin = p.lap === this.profile.race.laps - 1; pv.showMsg(fin ? 'LETZTE RUNDE!' : `Runde ${p.lap + 1}`, 2); pv.audio.lap(fin); }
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
    this.particles.update(dt, this.camera.position, this.clock); this.debris.update(dt); this.scrap.update(dt);
    this.wreckage.update(dt, this.world.heightAt);
    for (const v of this.views) v.trackCam(dt);
    { // tracks in loose ground: the flat stripes (groundTracks.ts) and, with the dynamic ground, their relief around the camera (sandDeck.ts)
      const sand = this.world.sand; // (splitscreen: no dynamic ground – Game.splitGfx)
      if (sand) sand.follow(this.camera, this.tracks?.layer ?? null, this.clock);
      if (this.tracks) { if (this.state === 'race' || this.state === 'post') this.tracks.layer.step(this.pods, this.td, this.clock, sand?.sink); this.tracks.update(this.clock); }
      if (sand) sand.settle(dt, this.sandLife);
    }
    this.world.lava?.update(this.camera, dt, this.td, this.state === 'race' || this.state === 'post' ? this.pods : null, this.sea.wind);
    // In splitscreen `renderView` calls `world.view(cam)` once per view; skip the redundant pre-pass here.
    this.world.setLight(this.lightLevel); this.world.update(this.clock, this.camera.position, this.pods, this.split);
    this.sky.uniforms.time.value = this.clock;
    { // lightning and gust sheets are placed round one camera: in splitscreen the views take turns, frame by frame
      const wv = this.views[this.split ? this.frameNo++ % this.views.length : 0];
      this.weather.update(dt, this.clock, wv.camera, frozen, vol => this.views[0].audio.thunder(vol), near => { if (near > 0.5) for (const v of this.views) v.pod.shake = Math.min(1, v.pod.shake + (near - 0.5) * 0.9); });
    }
    for (const v of this.views) { // roof over the viewer (the player – in the intro the flying camera): fades rain, lens drops, rain audio
      const pl = v.pod, fly = this.state === 'intro', ps = fly ? this.td.main.samples[this.flight!.sampleAt(this.flightDist)] : this.td.paths[pl.path].samples[pl.idx];
      v.cover += ((ps && ps.roof > 0 && (fly || !pl.upper) ? 1 : 0) - v.cover) * Math.min(1, dt * 5);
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
      if (this.state === 'race' || this.state === 'post') water.press(this.pods, this.td);
      // Outside a wet basin there is no need to solve rain on an invisible window.
      const p = this.player, sample = this.td.paths[p.path]?.samples[p.idx];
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
  }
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

  /** Stereo pan of a world-space point relative to the current view's camera right axis. */
  private panTo(x: number, z: number): number {
    const e = this.camera.matrixWorld.elements, c = this.camera.position;
    return stereoPan(x - c.x, z - c.z, e[0], e[2]);
  }

  /** The current view's sound: its own engine, hits, boost alarm. World, weather, the Gegner and the countdown play in view 1 only
   *  (splitscreen: one `AudioFX` per view, plan 2026-12-12). */
  private updateAudio(dt: number) {
    const v = this.cur, world = v.index === 0, pl = this.player;
    const fly = this.state === 'intro', pp = fly ? this.camera.position : pl.pos; // the listener: the player's pod – in the intro the flying camera
    let nd = 1e9, os = 0, pack = 0, rvx = 0, rvz = 0, nearPod: PodState | null = null;
    for (const p of this.pods) if (p !== pl && p.dead <= 0) { const d = p.pos.distanceTo(pp); if (d < 70) pack++; if (d < nd) { nd = d; os = Math.hypot(p.vel.x, p.vel.z); rvx = p.vel.x; rvz = p.vel.z; nearPod = p; } }
    { // rival audio: stereo Doppler from closing speed & camera-right pan, style tint, pack rumble, fly-by within 17 m
      const cl = dt > 1e-4 && v.prevNd < 1e8 && nd < 1e8 ? Math.max(-100, Math.min(100, (v.prevNd - nd) / dt)) : 0;
      const rPan = nearPod ? this.panTo(nearPod.pos.x, nearPod.pos.z) : 0;
      const rStyle = nearPod ? this.layoutOf(nearPod.def).engines[0].spec.style : 'turbine';
      v.closing += (cl - v.closing) * Math.min(1, dt * 6); v.prevNd = nd;
      this.audio.setRivals(world ? v.closing : 0, world ? pack : 0, world ? rPan : 0, rStyle);
      if (nd < 17 && !fly && this.clock > v.flybyT) { const rel = Math.hypot(rvx - pl.vel.x, rvz - pl.vel.z); if (rel > 9) { this.audio.flyby(Math.min(1, rel / 38) * (1 - nd / 24), rPan, rStyle); v.flybyT = this.clock + 1.4; } }
    }
    let geyserW = 0, rotorW = 0, rotorHz = 2;
    if (world) {
      for (const hz of this.td.hazards) {
        if (hz.state <= 0) continue;
        const d = Math.hypot(hz.x - pp.x, hz.z - pp.z);
        if (d < 130) geyserW = Math.max(geyserW, (1 - d / 130) * (hz.state >= 1 ? 1 : 0.35));
      }
      for (const cs of this.world.cascades) {
        const d = Math.hypot(cs.x - pp.x, cs.z - pp.z);
        if (d < 135) geyserW = Math.max(geyserW, (1 - d / 135) * 0.72);
      }
      for (const sp of this.td.setPieces) {
        if (sp.type !== 'rotor' && sp.type !== 'bridge') continue;
        const d = Math.hypot(sp.x - pp.x, sp.z - pp.z);
        if (d < 145) {
          const w = 1 - d / 145;
          if (w > rotorW) { rotorW = w; rotorHz = sp.type === 'rotor' ? (Math.abs(sp.speed) * sp.arms) / (Math.PI * 2) * 2.2 : 1.4; }
        }
      }
      this.world.nearAudio(pp, this.lifeAudio);
    }
    const sIdx = fly ? this.flight!.sampleAt(this.flightDist) : pl.idx;
    const ps = fly ? this.td.main.samples[sIdx] : this.td.paths[pl.path].samples[sIdx];
    const det = this.td.def.theme === 'oovo' && (fly || pl.path === 0) && insideDetention(this.td, sIdx) ? 1 : 0;
    const wa = world ? this.worldAudio : QUIET_WORLD;
    if (world) {
      wa.themeId = this.td.def.theme; wa.geyser = geyserW; wa.rotor = rotorW; wa.rotorHz = rotorHz;
      wa.bird = this.lifeAudio.bird; wa.herd = this.lifeAudio.herd; wa.crawler = this.lifeAudio.crawler;
      wa.detention = det; wa.methane = this.methaneSpray !== null;
    }
    const spd = fly ? this.flightSpeed * 0.87 : Math.hypot(pl.vel.x, pl.vel.z);
    const enc = ps ? (ps.roof > 0 || det > 0 ? 1 : (ps.hL > 0 ? 0.35 : 0) + (ps.hR > 0 ? 0.35 : 0)) : 0; // tunnel / canyon / detention → echo & reverb
    this.audio.setEnv(pl.sliding ? 1 : 0, enc, world ? this.env.rain * (1 - 0.85 * this.cover) : 0, world ? Math.min(1, this.env.wind * (0.55 + 0.45 * this.weather.gust) + (this.env.gust !== 'none' ? 0.15 : 0)) : 0);
    // Own-pod telemetry (internal hpL = local x < 0 = screen-RIGHT, so swap for stereo L/R like Game.hud())
    const pa = v.podAudio, lay = this.layoutOf(pl.def), mask = pl.parts ?? 0;
    let arcUnstable = false;
    if (mask && lay.arcLoss) {
      const dm = damageModel(pl.def.id).parts;
      for (let i = 0; i < dm.length; i++) if ((mask & (1 << i)) && lay.arcLoss[dm[i].id]) { arcUnstable = true; break; }
    }
    pa.hpL = pl.hpR / 100; pa.hpR = pl.hpL / 100; pa.steer = pl.steer; pa.heat = pl.heat;
    pa.overheat = pl.overheat; pa.airbrake = pl.airbraking ? 1 : 0; pa.repairing = pl.repairing;
    pa.grounded = pl.grounded; pa.zeroG = pl.zeroG; pa.dead = pl.dead > 0;
    const rear = this.isRearView(v);
    pa.cockpit = !fly && !rear && this.camMode === 2; pa.hood = !fly && !rear && this.camMode === 3;
    pa.surfId = surfaceOf(ps?.surf).id; pa.slideCharge = pl.slideK ?? 0;
    pa.binderUnstable = arcUnstable;
    pa.methaneBoost = this.methaneFlame !== null && this.env.rain > 0.05 && this.cover < 0.5 && pl.boosting;
    pa.wet = this.envBuild.rainRoad && !(ps && ps.roof > 0 && !pl.upper) ? this.wet : 0;
    this.audio.setPodState(pa);

    // Edge-triggered player cues (boost ignition/blow-off, overheat cut/ready, airbrake snap, ramp jump, knife-edge roll)
    const spool = pl.boostSpool ?? (pl.boosting ? 1 : 0), bOut = !!pl.boostOut;
    if (!fly && this.state === 'race' && pl.dead <= 0) {
      if (pl.boosting && !v.prevBoost) this.audio.boostIgnite();
      else if (!pl.boosting && v.prevBoost && !pl.overheat && !bOut && v.prevSpool > 0.35) this.audio.boostRelease(pl.heat);
      if (bOut && !v.prevBoostOut) {
        this.audio.boostFail(); this.showMsg('BOOST AUSGEFALLEN!', 2.6);
        pl.shake = Math.min(1, pl.shake + 0.3);
        const pv = pl.visual;
        if (pv?.exhaustLocal.length) {
          const ei = pl.hpL <= pl.hpR ? 0 : Math.min(1, pv.exhaustLocal.length - 1);
          pv.exhaustWorld(ei, this.clock, this.tmpV3, this.tmpV2);
          this.particles.sparks(this.tmpV3, this.tmpV2, pl.vel, 18);
          this.particles.ramPuff(this.tmpV3, pl.vel, 0.55);
        }
      } else if (!bOut && v.prevBoostOut) {
        this.audio.overheatReady(); this.showMsg('BOOST WIEDER BEREIT', 1.8);
      } else if (bOut && pl.input.boost && !v.prevBoostKey) {
        this.audio.boostDenied();
        const pv = pl.visual;
        if (pv?.exhaustLocal.length) {
          const ei = pl.hpL <= pl.hpR ? 0 : Math.min(1, pv.exhaustLocal.length - 1);
          pv.exhaustWorld(ei, this.clock, this.tmpV3, this.tmpV2);
          this.particles.sparks(this.tmpV3, this.tmpV2, pl.vel, 6);
        }
      }
      if (pl.overheat && !v.prevOverheat && !bOut) this.audio.overheatCut();
      else if (!pl.overheat && v.prevOverheat && !bOut) this.audio.overheatReady();
      if (pl.airbraking && !v.prevAirbrake && spd > 20) this.audio.airbrakeSnap();
      if (!pl.grounded && v.prevGrounded && !pl.zeroG && pl.vel.y > 5.5) this.audio.jump(Math.min(1.2, pl.vel.y / 14));
      const rc = Math.abs(pl.rollCtl ?? 0); if (rc > 0.5 && this.prevRoll <= 0.5) this.audio.whoosh(Math.sign(pl.rollCtl ?? 0)); this.prevRoll = rc;
    } else {
      this.prevRoll = Math.abs(pl.rollCtl ?? 0);
    }
    v.prevBoost = pl.boosting; v.prevSpool = spool; v.prevOverheat = pl.overheat;
    v.prevBoostOut = bOut; v.prevBoostKey = pl.input.boost;
    v.prevAirbrake = pl.airbraking; v.prevGrounded = pl.grounded;

    this.audio.setBoostAlarm(this.state === 'race' ? boostAlarmLevel(pl.heat, pl.boosting, pl.overT ?? 0, pl.overheat) : 0); // warning tone: the boost is close to its maximum
    this.audio.update(spd, fly ? 0 : pl.input.throttle, fly ? 0 : boostThrust(pl), world ? nd : 1e9, os, wa, dt);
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

    // Refresh each shown view's frustum once per frame (after updateCamera) to gate off-screen rival CPU skinning & particles
    const gateFrustum = this.running && this.state !== 'loading';
    let nFr = 0;
    if (gateFrustum) {
      for (let i = 0; i < this.views.length; i++) {
        const vw = this.views[i]; if (!vw.shown) continue;
        vw.camera.updateMatrixWorld();
        const fr = this.viewFrustums[nFr] ?? (this.viewFrustums[nFr] = new THREE.Frustum());
        this.tmpPV.multiplyMatrices(vw.camera.projectionMatrix, vw.camera.matrixWorldInverse);
        fr.setFromProjectionMatrix(this.tmpPV);
        nFr++;
      }
    }
    for (let pi = 0; pi < this.pods.length; pi++) {
      const p = this.pods[pi];
      const dist = this.camDist(p.pos);
      const near = dist < 340;
      const pv = this.viewOf(p); // (a human's events go to its own view: sound, message, hit marks, ram display)
      if (p.events.length) { if (pv) this.withView(pv, () => this.podEvents(p, dist, near)); else this.podEvents(p, dist, near); }
      p.events.length = 0;
      let inView = true;
      if (!p.isPlayer && gateFrustum && nFr > 0 && dist < 520) {
        // Generous sphere covers 6-DOF banks, flames and planar lake-mirror reflections (within 86 m)
        this.tmpSphere.set(p.pos, dist < 86 ? 24 : 18);
        inView = false;
        for (let fi = 0; fi < nFr; fi++) if (this.viewFrustums[fi].intersectsSphere(this.tmpSphere)) { inView = true; break; }
      }
      this.podLook(p, dist, inView);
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
        const s = S[k]; if (s.gap || s.roof > 0) continue; const lat = (Math.random() * 2 - 1) * s.hw, x = s.x + s.rx * lat, z = s.z + s.rz * lat;
        this.particles.splash(this.tmpV.set(x, roadSurfaceAt(path, k, x, z).y + 0.07, z), this.methaneSpray ?? undefined);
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
          if (near) {
            this.particles.sparks(this.tmpV, this.tmpV2.set(e.nx, 0.3, e.nz), p.vel, 8 + e.strength * 0.8);
            if (e.type === 'wall') this.world.flashField(e.x, e.y + 0.6, e.z, e.strength);
          }
          if (p.isPlayer || dist < 140) {
            const kind = e.type === 'pod' ? 'pod' : e.type === 'wall' ? (this.td.def.theme === 'oovo' ? 'metal' : 'wall') : 'rock';
            const k = p.isPlayer ? 1 : Math.max(0.12, (1 - dist / 140) * 0.45);
            this.audio.hit(e.strength * k, kind, this.panTo(e.x, e.z) * (p.isPlayer ? 0.75 : 1));
          }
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
          if (e.ref) this.world.breakObstacle(e.ref);
          if (dist < 420) { this.tmpC.copy(this.dustBase).multiplyScalar(0.6); this.particles.debris(this.tmpV, p.vel, this.tmpC); this.debris.spawn(e.x, e.y, e.z, e.y, p.vel, this.tmpC, e.strength, 16); }
          if (p.isPlayer || dist < 130) this.audio.hit(34 * (p.isPlayer ? 1 : Math.max(0.15, (1 - dist / 130) * 0.45)), 'break', this.panTo(e.x, e.z));
        } else if (e.type === 'land') { if (near) this.particles.dust(this.tmpV, p.vel, this.dustCol, 8); if (p.isPlayer) this.audio.land(e.strength, surfaceOf(this.td.paths[p.path].samples[p.idx]?.surf).id); }
        else if (e.type === 'explode') {
          if (dist < 480) { // the pod flies apart in its own colours
            this.particles.explosion(this.tmpV); const cols = this.colorsOf(p);
            damageModel(p.def.id).parts.forEach((_, index) => {
              if (!((p.parts ?? 0) & (1 << index))) this.wreckage.emit(p, v.body.position.z, this.td.paths[p.path], v.fragments(index, p, this.clock));
            });
            this.scrap.spawn(e.x, e.y, e.z, p.groundY, p.vel, this.tmpC.set(cols[0]), 2.6, 9); this.scrap.spawn(e.x, e.y, e.z, p.groundY, p.vel, this.tmpC.set(cols[1]), 2.6, 7);
          }
          if (p.isPlayer) { this.audio.boom(1, 0); this.flash = 0.8; this.showMsg('TRIEBWERK ZERSTÖRT!', 2.5); } else if (near) this.audio.boom(Math.max(0.16, (1 - dist / 340) * 0.65), this.panTo(e.x, e.z));
        }
        else if (e.type === 'field') {
          if (near) {
            this.particles.shimmer(this.tmpV, this.tmpV2.set(e.nx, 0, e.nz), this.barrierGlow);
            this.world.flashField(e.x, e.y, e.z, e.strength * 1.4);
          }
          if (p.isPlayer) this.audio.fieldZap(e.strength, this.panTo(e.x, e.z) * 0.75);
        } else if (e.type === 'fall' && p.isPlayer) { this.audio.fall(); this.showMsg('ABSTURZ!', 2); }
        else if (e.type === 'part') { // a Bruchteil broke off: sparks where it sat, a hard knock, and the player is told which part
          v.setParts(p.parts ?? 0); bodyToWorld(p, v.body.position.z, v.partBody(e.part ?? 0, this.tmpV));
          if (p.isPlayer || dist < 260) {
            this.wreckage.emit(p, v.body.position.z, this.td.paths[p.path], v.fragments(e.part ?? 0, p, this.clock));
            this.particles.sparks(this.tmpV, UP, p.vel, 22);
            this.particles.ramPuff(this.tmpV, p.vel, 0.48);
            this.scrap.spawn(this.tmpV.x, this.tmpV.y, this.tmpV.z, p.groundY, p.vel, this.tmpC.set(this.colorsOf(p)[1]), 1.15, 6);
          }
          const pan = this.panTo(this.tmpV.x, this.tmpV.z);
          if (p.isPlayer) { this.audio.partBreak(pan * 0.8, 1, true); p.shake = Math.min(1, p.shake + 0.35); this.showMsg(lostMessage(damageModel(p.def.id).parts[e.part ?? 0]), 2.2); }
          else if (dist < 140) this.audio.partBreak(pan, Math.max(0.18, (1 - dist / 140) * 0.5), false);
        }
      }
  }

  /** The model of a pod placed for this frame, and what it throws (exhaust, wakes, smoke, slide plume). */
  private podLook(p: PodState, dist: number, inView = true) {
      const v = p.visual!;
      const alive = p.dead <= 0 && !(p.invuln > 0 && Math.floor(this.clock * 12) % 2 === 0);
      v.group.visible = alive && (p.isPlayer || dist < 520);
      if (!v.group.visible) return;
      if (!p.isPlayer) v.setDistance(dist, false, inView);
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
      // Progressive damaged-engine smoke begins gently below SMOKE_START_HP (78 %) for player & visible rivals alike
      const hurt = !p.isPlayer && dist < 240 && Math.min(p.hpL, p.hpR) < SMOKE_START_HP;
      const sp = Math.hypot(p.vel.x, p.vel.z);
      if (!emitScale && !hurt) return;
      // Skip unseen rival particle spam (keeps close pursuers < 85 m trailing smoothly for instant rear-view flips,
      // and never skips pods within 38 m that can splash the player's lens).
      const occ = !p.isPlayer && !this.split && this.occRivals.has(p);
      if (!p.isPlayer && (occ && dist > 60 || (!inView && dist > 85))) return;
      const emitShort = p.isPlayer || (inView && !occ) || dist <= 30;
      const back = this.tmpV2;
      this.tmpC.copy(this.glowColorOf(this.colorsOf(p)[2]));
      const rivalVis = p.isPlayer ? 1 : 0.32, roofed = (this.td.paths[p.path]?.samples[p.idx]?.roof ?? 0) > 0;
      const methane = this.env.rain > 0.15 && !(roofed && !p.upper) && thrust > 0.02 ? this.methaneFlame : null;
      if (methane) this.tmpC.lerp(methane, 0.75 * thrust);
      const cyS = Math.cos(p.yaw), syS = Math.sin(p.yaw);
      const smokeLight = Math.max(this.snowLight, Math.min(1, (this.sunBaseI - 0.9) / 1.8)) * (roofed && !p.upper ? 0.55 : 1);
      const perSide = Math.max(1, v.exhaustLocal.length * 0.5), bankNorm = 1 / Math.sqrt(perSide);
      const rivalSmokeFade = p.isPlayer ? 1 : (1 - THREE.MathUtils.smoothstep(dist, 120, 240)) * 0.78;
      for (let i = 0; i < v.exhaustLocal.length; i++) {
        const loc = v.exhaustLocal[i], sg = loc.x < 0 ? -1 : 1;
        v.exhaustWorld(i, this.clock, this.tmpV3, back);
        if (v.engineOut[i]) {
          if (p.isPlayer || dist < 220) this.particles.engineSmoke(this.tmpV3, back, p.vel, engineSmokeLevel(0, true), cyS * sg, -syS * sg, sg, bankNorm * rivalSmokeFade, smokeLight);
          continue;
        }
        // methane rain is flammable: a boost sets it alight – green flames in the exhaust and a flame trail behind every engine
        if (emitShort) {
          if (methane) this.particles.flameTrail(this.tmpV3, back, p.vel, methane, thrust * (p.isPlayer ? 1 : 0.5));
          if (emitScale > 0.02) this.particles.exhaust(this.tmpV3, back, p.vel, this.tmpC, p.input.throttle, thrust, emitScale);
          // close to the heat limit the engines spit sparks (more while overdriving)
          if (p.heat > 0.86 && (p.isPlayer || dist < 160) && this.particles.chance((p.heat - 0.86) * 4 + (p.overT ?? 0) * 0.5)) this.particles.sparks(this.tmpV3, back, p.vel, 3);
        }
        const hp = loc.x < 0 ? p.hpL : p.hpR;
        const smk = engineSmokeLevel(hp) + (p.boostOut && hp < 45 ? 0.14 : 0) + (p.overheat ? 0.22 : 0);
        if (smk > 0.005 && (p.isPlayer || (dist < 240 && i < 2))) {
          this.particles.engineSmoke(this.tmpV3, back, p.vel, Math.min(1, smk), cyS * sg, -syS * sg, sg, (p.isPlayer ? bankNorm : 1) * rivalSmokeFade, smokeLight);
        }
        if (emitShort) {
          if ((hp < 24 || p.overheat) && (p.isPlayer || i < 2)) this.particles.fire(this.tmpV3, p.vel, p.isPlayer || hp < 22 ? 1 : rivalVis);
          if (hp < 32 && (p.isPlayer || dist < 150) && this.particles.chance((32 - hp) * 0.012)) this.particles.sparks(this.tmpV3, back, p.vel, 2);
        }
      }
      // Keep the fluid field continuous. Thin only the distant airborne layer.
      if (p.isPlayer || dist < 74 || Math.random() < 0.47*falloff) this.podWake(p, dist, sp);
      // Slide plume: the rear steps out and throws ground material (or spray) sideways + a few skid sparks
      if (p.sliding && !surfaceOf(this.td.paths[p.path].samples[p.idx]?.surf).liquid && (p.isPlayer || (dist > 24 && dist < 120))) {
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
    const smp = this.td.paths[p.path].samples[p.idx];
    const wet = this.envBuild.rainRoad && this.wet > 0.3 && this.wxQ > 0 && !(smp && smp.roof > 0 && !p.upper); // dry inside tunnels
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
        } else this.particles.trail(this.tmpV, this.tmpV2, wkCol ?? this.tmpC, sp, aW, near, sg);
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
    'bloom', 'bloomStrength', 'ao', 'godRays', 'motionBlur', 'cinematic', 'aa', 'lensFx', 'shadows', 'particles', 'drawDistance', 'volumetrics', 'anisotropy'];
  // (SSR is NOT live: it adds two render targets to the scene pass; pipelines compiled for the old attachment layout become invalid on WebGPU)
  private static readonly POST_KEYS: (keyof GfxSettings)[] = ['bloom', 'bloomStrength', 'ao', 'godRays', 'motionBlur', 'cinematic', 'aa', 'lensFx', 'weatherFx'];
  applyLiveGfx(g: GfxSettings, volume?: number) {
    if (this.split) g = Game.splitGfx(g);
    const prev = this.profile.gfx; this.profile = { ...this.profile, gfx: g, volume: volume ?? this.profile.volume };
    if (volume !== undefined) for (const v of this.views) v.audio?.setVolume(volume);
    if (!this.renderer || !this.world || !this.weather || !this.post) return;
    if (g.renderScale !== prev.renderScale) this.resize();
    this.world.setLodBias(g.lodBias ?? 1); setPodLodScale(g.podDetail ?? 1);
    this.wxQ = [0, 0.5, 1][g.weatherFx ?? 2] ?? 1; this.weather.quality = this.wxQ; this.envDirty = true; // also re-applies fog density (draw distance)
    if (g.particles !== prev.particles) this.particles.amount = g.particles;
    { const vq = g.volumetrics ?? 2; this.fog.hOn.value = vq > 0 ? 1 : 0; this.fog.bankOn.value = vq >= 2 ? 1 : 0; // fog layers + light cones
      if (vq > 0 && !this.beams && this.lightRig) { this.beams = makeBeams(this.pods.length * 2); this.scene.add(this.beams.mesh); }
      if (this.beams) this.beams.mesh.userData.off = vq === 0; }
    if ((g.anisotropy ?? 8) !== (prev.anisotropy ?? 8)) { setTextureAnisotropy(g.anisotropy ?? 8); setPodTextureAnisotropy(g.anisotropy ?? 8); }
    if (g.shadows !== prev.shadows && !this.sunShadow.csm) { // sun shadows on/off + resolution and range (cascaded shadows stay as built)
      const on = g.shadows > 0;
      this.renderer.shadowMap.enabled = on; this.sun.castShadow = on;
      this.raceLights?.quality(g.shadows);
      if (on) { this.sunShadow.setQuality(g.shadows); this.sun.shadow.map?.dispose(); (this.sun.shadow as unknown as { map: unknown }).map = null; this.world.setShadowReach(this.sunShadow.reach); }
    }
    // rebuild the post-processing chain with the new options (the sun shafts: volumetrics step 3, and only with sun shadows)
    if (Game.POST_KEYS.some(k => g[k] !== prev[k]) || shaftsOn(g) !== shaftsOn(prev)) for (const v of this.views) this.withView(v, () => this.rebuildPost(g, prev.ssr && g.ssr));
  }
  private postEnvironment(g: GfxSettings, flare: boolean) {
    return { rain: this.lensRainMax(g), flare, sunShadow: this.sunShadow,
      lakes: !this.split && this.world.glossy.length > 0, ice: this.td.def.theme === 'ice' };
  }
  /** The post-processing chain built anew while the race runs. `ssr` = whether the scene pass keeps its reflection targets (not live). */
  private rebuildPost(g: GfxSettings, ssr: boolean) {
    const old = this.post; this.postSsr = ssr;
    this.post = new PostFX(this.renderer, this.scene, this.camera, { ...g, ssr }, this.postEnvironment(g, this.envBuild.flare)); this.tintLens(); this.updateLens(0);
    old.dispose(); // no async warm-up here: it would interleave with running frames and compile pipelines for the wrong target layout
    this.envDirty = true; // (the sun colour of the lens effects is set by the environment)
  }

  /** Sun / moon direction: sky, fog scattering, shadow basis, second sun of the desert worlds. */
  setSunDir(x: number, y: number, z: number) {
    const d = this.sunDir; if (Math.abs(d.x - x) + Math.abs(d.y - y) + Math.abs(d.z - z) < 1e-5) return;
    d.set(x, y, z).normalize();
    this.sunRight.crossVectors(UP, d).normalize(); if (this.sunRight.lengthSq() < 1e-4) this.sunRight.set(1, 0, 0);
    this.sunUp.crossVectors(d, this.sunRight).normalize();
    const U = this.sky.uniforms; U.sunDir.value.copy(d); this.fog.sunDir.value.copy(d); SUN_LIGHT.dir.value.copy(d);
    const el = Math.asin(d.y) - 2.5 * Math.PI / 180, az = Math.atan2(d.x, d.z) + 7 * Math.PI / 180;
    U.sunDir2.value.set(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az));
    if (!this.sun.castShadow) this.sun.position.copy(this.sun.target.position).addScaledVector(d, 360);
  }

  /** Applies the environment timeline (time of day × weather) for the current race time: sky, fog, lights, exposure, rain,
   *  lightning, wind, grip, particle density, road wetness (with soak/dry lag) and the lightning flash. `snapWet` skips the lag. */
  applyEnv(dt: number, snapWet = false) {
    const tl = this.tl, e = this.env, b = this.envBuild;
    if (tl.dynamic || !this.envInit || this.envDirty) {
      this.envDirty = false;
      const s = tl.eval(this.raceTime), U = this.sky.uniforms, S = THREE.SRGBColorSpace;
      U.top.value.setRGB(s.top[0], s.top[1], s.top[2], S); U.horizon.value.setRGB(s.hor[0], s.hor[1], s.hor[2], S); U.sunColor.value.setRGB(s.sun[0], s.sun[1], s.sun[2], S);
      U.clouds.value = s.clouds; U.stars.value = s.stars; U.cloudLit.value = s.lit;
      this.fog.color.value.setRGB(s.fog[0], s.fog[1], s.fog[2], S); this.fog.sunColor.value.setRGB(s.sun[0], s.sun[1], s.sun[2], S);
      this.fog.density.value = s.dens / this.profile.gfx.drawDistance; this.fog.volFog.value = s.volFog;
      this.sun.color.setRGB(s.sun[0], s.sun[1], s.sun[2], S); this.sunBaseI = s.sunI;
      this.hemi.color.setRGB(s.hemiS[0], s.hemiS[1], s.hemiS[2], S); this.hemi.groundColor.setRGB(s.hemiG[0], s.hemiG[1], s.hemiG[2], S);
      const hs = worldHdriSpec(this.td.def.theme);
      this.renderer.toneMappingExposure = s.exp;
      this.envI = Math.max(hs.minEnvI, hs.envScale * Math.max(0.08, Math.min(1.25, s.lum / this.envLum)));
      SUN_LIGHT.strength.value = Math.max(0, Math.min(1, (s.sunI - 0.35) / 2.2));
      this.setSunDir(s.dir[0], s.dir[1], s.dir[2]);
      e.rain = s.rain; e.lightning = s.lightning; e.wind = s.wind; e.flare = s.flare; e.dark = s.dark; e.gustAmt = s.gustAmt; e.volFog = s.volFog; e.grip = s.grip;
      this.gripMul = this.baseGrip * s.grip; e.heat = s.heat; this.heatMul = s.heat;
      for (const v of this.views) if (v.post) {
        v.post.lens.sunColor?.value.setRGB(s.sun[0], s.sun[1], s.sun[2], S);
        if (!this.envInit || snapWet) this.withView(v, () => this.updateLens(0, true));
      }
      this.particles?.setAmbientAmount(s.amb / b.ambMax * this.wxQ);
      this.wetTarget = b.rainRoad ? s.wet : 1;
      const k = Math.max(0, Math.min(1, (s.rain - 0.1) / 0.3));
      this.dustCol.copy(this.dustBase).lerp(this.tmpC.set('#c9d6e0'), k * 0.75).multiplyScalar(1 - 0.55 * s.dark);
      this.snowLight = 1 - 0.6 * s.dark; // brightness of the (unlit) snow the pods plough up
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
    if (b.rainRoad) { if (snapWet) this.wet = this.wetTarget; else this.wet += Math.max(-0.02 * dt, Math.min(0.085 * dt, this.wetTarget - this.wet)); } // soaks in ~12 s, dries in ~50 s
    WEATHER.wet.value = b.rainRoad ? this.wet : 1;
    const f = this.weather ? this.weather.flash : 0;
    this.sun.intensity = this.sunBaseI; this.hemi.intensity = 0.42 + f * 3.0; this.scene.environmentIntensity = this.envI + f * 1.1; this.sky.uniforms.flash.value = f;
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
    sh.mesh.visible = any;
    if (any || this.shieldsWasAny) { sh.mesh.instanceMatrix.needsUpdate = true; sh.strength.needsUpdate = true; }
    this.shieldsWasAny = any;
  }

  /** Mounted headlights (recessed multi-optic lenses, directional glint, aperture-matched volumetric beams)
   *  and flush port/starboard nav markers, pinned directly to each pod's 6-DOF articulated engine banks.
   *  Fades in at dusk/night and inside tunnels (including daytime tunnels); 0 draws when off in open daylight. */
  updateLights() {
    const a = this.views[0].pod, b = this.views[1]?.pod ?? a;
    this.raceLights?.update(a, b, this.clock, this.lightLevel, this.colorsOf(a)[2], this.colorsOf(b)[2]);
    const rig = this.lightRig; if (!rig) return;
    const bm = this.beams, m = this.tmpM, q = this.tmpQ, qb = this.tmpQ2, pos = this.tmpV, sc = this.tmpV2, fwd = this.tmpV3;
    const t = this.clock, skyLv = this.lightLevel;
    let anyLit = false, anyMark = false, anyHouse = false, anyBeam = false;
    const optArr = rig.aOptic.array as Float32Array, colArr = rig.aColor.array as Float32Array;
    const bmArr = bm ? (bm.aTint.array as Float32Array) : null;
    for (let pi = 0; pi < this.pods.length; pi++) {
      const p = this.pods[pi], vis = p.visual;
      const pv = p.isPlayer ? this.viewOf(p) : null;
      const ps = this.td.paths[p.path]?.samples[p.idx];
      const podCov = pv ? pv.cover : (ps && ps.roof > 0 && !p.upper ? 1 : 0);
      const pLv = Math.max(skyLv, podCov);
      const shown = !!vis && vis.group.visible && p.dead <= 0;
      const needHouse = shown && !vis.hasLightHousing() && this.camDist2(p.pos.x, p.pos.z) < 220 * 220;
      const lit = shown && pLv > 0.01;
      for (let s = 0; s < 2; s++) {
        const idx = pi * 2 + s;
        if (!lit && !needHouse) {
          m.makeScale(0, 0, 0);
          rig.lenses.setMatrixAt(idx, m); rig.halos.setMatrixAt(idx, m);
          rig.markers.setMatrixAt(idx, m); rig.housings.setMatrixAt(idx, m);
          if (bm) bm.mesh.setMatrixAt(idx, m);
          continue;
        }
        const sk = vis!.lightWorld(s as 0 | 1, t, pos, q, true);
        if (needHouse) {
          m.compose(pos, q, sc.set(sk.w, sk.h, sk.depth));
          rig.housings.setMatrixAt(idx, m); anyHouse = true;
        } else {
          m.makeScale(0, 0, 0); rig.housings.setMatrixAt(idx, m);
        }
        const hpS = s === 0 ? p.hpL : p.hpR;
        const flick = hpS < 12 ? 0 : hpS < 32 ? (Math.sin(t * (43 + s * 9 + pi * 3)) > -0.15 ? 1 : 0.3) : 1;
        const lvl = lit ? pLv * flick * (1 + boostThrust(p) * 0.14) : 0;
        if (lvl > 0.005) {
          anyLit = true;
          const o4 = idx * 4, c3 = idx * 3;
          optArr[o4] = sk.optics; optArr[o4 + 1] = sk.shape; optArr[o4 + 2] = lvl; optArr[o4 + 3] = 0;
          colArr[c3] = sk.tint[0]; colArr[c3 + 1] = sk.tint[1]; colArr[c3 + 2] = sk.tint[2];
          m.compose(pos, q, sc.set(sk.w, sk.h, 1));
          rig.lenses.setMatrixAt(idx, m);
          // Offset subtle directional glint 2.4 cm forward of the lens (clears rock-guard cage bars on 'caged' lamps)
          fwd.set(0, 0, 0.024).applyQuaternion(q);
          m.compose(fwd.add(pos), q, sc.set(Math.max(0.42, sk.w * 2.55), Math.max(0.30, sk.h * 2.55), 1));
          rig.halos.setMatrixAt(idx, m);
          if (bm && bmArr && !bm.mesh.userData.off) {
            // Aim volumetric cone slightly downward along the bank's forward axis, independent of housing roll
            qb.setFromEuler(this.tmpE.set(p.pitch, p.yaw, 0, 'YXZ')).multiply(this.beamDipQ);
            const bw = THREE.MathUtils.clamp(sk.w / 0.24, 0.78, 1.38);
            const bh = THREE.MathUtils.clamp(sk.h / 0.15, 0.72, 1.12);
            m.compose(pos, qb, sc.set(bw, bh, p.isPlayer ? 1.05 : 0.88));
            bm.mesh.setMatrixAt(idx, m);
            const inv = 1 / Math.max(sk.tint[0], sk.tint[1], sk.tint[2], 1);
            bmArr[o4] = sk.tint[0] * inv; bmArr[o4 + 1] = sk.tint[1] * inv; bmArr[o4 + 2] = sk.tint[2] * inv;
            bmArr[o4 + 3] = lvl * (p.isPlayer ? 1 : 0.82);
            anyBeam = true;
          } else if (bm) { m.makeScale(0, 0, 0); bm.mesh.setMatrixAt(idx, m); }
        } else {
          m.makeScale(0, 0, 0);
          rig.lenses.setMatrixAt(idx, m); rig.halos.setMatrixAt(idx, m);
          if (bm) bm.mesh.setMatrixAt(idx, m);
        }
        // Flush port/starboard nav marker (stays steady whenever lights are on and pod is alive)
        if (lit) {
          vis!.lightWorld((2 + s) as 2 | 3, t, pos, q, false);
          m.compose(pos, q, sc.setScalar(0.85 + 0.15 * pLv));
          rig.markers.setMatrixAt(idx, m); anyMark = true;
        } else {
          m.makeScale(0, 0, 0); rig.markers.setMatrixAt(idx, m);
        }
      }
    }
    rig.strength.value = anyLit ? 1 : 0;
    rig.lenses.visible = rig.halos.visible = anyLit;
    rig.markers.visible = anyMark;
    rig.housings.visible = anyHouse;
    if (anyLit) {
      rig.lenses.instanceMatrix.needsUpdate = true;
      rig.halos.instanceMatrix.needsUpdate = true;
      rig.aOptic.needsUpdate = true; rig.aColor.needsUpdate = true;
    }
    if (anyMark) rig.markers.instanceMatrix.needsUpdate = true;
    if (anyHouse) rig.housings.instanceMatrix.needsUpdate = true;
    if (bm) {
      bm.mesh.visible = anyBeam && !bm.mesh.userData.off;
      bm.strength.value = anyBeam ? 1 : 0;
      if (anyBeam) { bm.mesh.instanceMatrix.needsUpdate = true; bm.aTint.needsUpdate = true; }
    }
    for (const view of this.views) { // every human's own real SpotLight (anchored between its two actual headlight sockets)
      const pl = view.pod, sl = view.headLamp; if (!sl) continue;
      const lv = Math.max(skyLv, view.cover);
      if (pl.dead > 0 || lv <= 0.01) { sl.intensity = 0; continue; }
      const fx = Math.sin(pl.yaw), fz = Math.cos(pl.yaw), rx = -fz, rz = fx, st = pl.steer * 9; // beam leads into the corner
      if (pl.visual) {
        pl.visual.lightWorld(0, t, pos, q, true);
        pl.visual.lightWorld(1, t, sc, q, true);
        sl.position.copy(pos).add(sc).multiplyScalar(0.5);
        sl.position.y += 0.35;
      } else {
        sl.position.set(pl.pos.x + fx * 6, pl.pos.y + 1.6, pl.pos.z + fz * 6);
      }
      sl.target.position.set(pl.pos.x + fx * 60 + rx * st * 1.6, Math.min(pl.groundY, pl.pos.y - 2.5) - pl.pitch * 22, pl.pos.z + fz * 60 + rz * st * 1.6);
      const hurt = Math.min(pl.hpL, pl.hpR) < 35 ? (Math.sin(t * 47) > 0.2 ? 1 : 0.35) : 1;
      sl.intensity = HEAD_LAMP * lv * (1 + boostThrust(pl) * 0.2) * hurt;
    }
  }

  /** Can drops land on the lens in this race? (PostFX compiles the drops only then.) Rain – or a track with a lake to fly over. */
  /** Drops on the lens take the colour of what is in the air and on the ground: on Malastare methane (rain, the methane lakes), else water. */
  private tintLens() { if (this.td.def.theme === 'malastare') this.post.lens.rainTint.value.setRGB(...METHANE.lens); }
  private lensRainMax(g: GfxSettings) {
    if (this.sprayTrack === null) this.sprayTrack = trackSplashes(this.td.paths);
    return Math.max((g.weatherFx ?? 2) > 0 ? this.envBuild.maxRain : 0, this.sprayTrack ? 0.6 : 0);
  }

  /** Drops on the lens: rain and wake spray both integrate through `stepLensWet` so raindrops stay on the glass
   *  when entering a tunnel and gradually blow off / evaporate instead of vanishing immediately. */
  updateLens(dt: number, snap = false) {
    const v = this.cur, splash = v.lensSplashIn; v.lensSplashIn = 0;
    const rain = this.wxQ > 0 ? this.env.rain : 0;
    const spd = this.state === 'intro' ? this.flightSpeed : Math.hypot(this.player.vel.x, this.player.vel.z);
    const next = stepLensWet({ wet: v.lensWet, birth: v.lensBirth, feed: v.lensFeed }, rain, splash, v.cover, spd, dt, snap);
    v.lensWet = next.wet; v.lensBirth = next.birth; v.lensFeed = next.feed;
    if (this.post) {
      this.post.lens.rain.value = next.wet;
      this.post.lens.birth.value = next.birth;
      this.post.lens.feed.value = next.feed;
    }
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
    const p = this.player, sf = surfaceOf(this.td.paths[p.path]?.samples[p.idx]?.surf);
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
    this.sky.mesh.position.copy(cam.position);
    const fx = P.lx - P.x, fz = P.lz - P.z, k = Math.hypot(fx, fz) || 1;
    this.placeShadow(P.x, P.ly, P.z, fx / k, fz / k); // the shadow box lies on the road below and ahead of the camera
  }

  updateCamera(dt: number) {
    if (this.state === 'intro' && this.flight) { this.player.visual?.setCockpitView?.(false); this.updateFlightCamera(dt); return; }
    const p = this.player; const cam = this.camera; const gfx = this.profile.gfx;
    const rear = this.isRearView(), mode = rear ? REAR_CAM : this.camMode;
    p.visual?.setCockpitView?.(mode === 2); // Session 20: the cockpit camera sits in the pilot's head and shows the cockpit from inside (see PodVisual.setCockpitView)
    const sp = Math.hypot(p.vel.x, p.vel.z); const vmax = podParams(p).vmax0; // (undamaged top speed: lost parts must not widen the view)
    let fov = gfx.fov + Math.min(1.3, sp / vmax) * 16 + boostThrust(p) * 8 + (p.zeroG ? 8 : 0); // zero-G: wider view = more sense of speed
    const velYaw = sp > 8 ? Math.atan2(p.vel.x, p.vel.z) : p.yaw;
    let dy = velYaw - p.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
    const tgtYaw = p.yaw + dy * 0.45;
    if (!this.camInit) { this.camYaw = tgtYaw; this.camY = p.pos.y; this.camInit = true; }
    let d = tgtYaw - this.camYaw; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
    this.camYaw += d * Math.min(1, dt * 5.5);
    this.camY += (p.pos.y - this.camY) * Math.min(1, dt * (p.grounded ? 7 : 3.5));
    const shake = p.shake * 0.5 + Math.min(1, sp / 180) * 0.032 + boostThrust(p) * 0.042
      + (1 - (p.snowPack ?? 0)) * Math.min(1.3, (p.snowDepth ?? 0) / 2) * 0.05; // 3D snow: the pod shudders while it ploughs fresh powder (0 in a trench, off the field)
    const sx = (Math.random() - 0.5) * shake, sy = (Math.random() - 0.5) * shake;
    const fx = Math.sin(this.camYaw), fz = Math.cos(this.camYaw);
    const clampVault = (cs: typeof this.td.main.samples[number], podRoof: number) => {
      if (cs.roof > 0 && (podRoof > 0 || cam.position.y < cs.y + cs.ramp + cs.roof + 2.0)) {
        let lat = (cam.position.x - cs.x) * cs.rx + (cam.position.z - cs.z) * cs.rz;
        const lim = (cs.hw + TUNNEL_SHOULDER + (cs.caveW ?? 0)) * 0.9;
        if (Math.abs(lat) > lim) { const k = Math.sign(lat) * lim - lat; cam.position.x += cs.rx * k; cam.position.z += cs.rz * k; lat += k; }
        cam.position.y = Math.min(cam.position.y, cs.y + cs.ramp - lat * cs.bank + tunnelCeiling(cs, lat) - 1.4);
      }
    };
    if (mode === 0 || mode === 1) {
      // (2026-11-25, user: "etwas nähere Verfolger-Cam" – it was 13.5 m + up to 5 m with speed, 4.5 m high: 16.2 m at full speed, now 14.5 m.
      //  The far camera is unchanged.)
      const dist = mode === 0 ? CHASE_DIST + Math.min(4, sp * 0.018) - boostThrust(p) * 1.5 : 24 + Math.min(5, sp * 0.02) - boostThrust(p) * 1.5; const hgt = mode === 0 ? CHASE_HEIGHT : 7.6;
      cam.position.set(p.pos.x - fx * dist + sx, this.camY + hgt + sy, p.pos.z - fz * dist);
      const gy = p.zeroG ? -1e9 : this.world.heightAt(cam.position.x, cam.position.z);
      const P = this.td.paths[p.path], S = P.samples[p.idx];
      cam.position.y = Math.max(cam.position.y, Math.max(gy, S.gap ? -1e9 : S.y) + 2.2);
      if (!p.upper) { // Keep the chase camera inside the tunnel vault even while trailing a pod that has just exited the portal
        const n = P.samples.length, back = Math.round(dist / DS);
        clampVault(P.samples[P.closed ? ((p.idx - back) % n + n) % n : Math.max(0, p.idx - back)], S.roof);
      }
      cam.up.set(0, 1, 0);
      cam.lookAt(p.pos.x + fx * 16, p.pos.y + (mode === 0 ? 1.6 : 2.3), p.pos.z + fz * 16);
      cam.rotateZ(-p.roll * 0.2 + (p.zeroG ? Math.sin(this.clock * 0.6) * 0.25 : 0));
    } else if (mode === REAR_CAM) {
      // Rear view (2026-12-22): sits ahead of the pod's engine noses looking back over the own pod & down the track at pursuers
      const env = podEnvelope(p.def), dist = rearCamDistance(Math.max(env.engL.frontZ, env.engR.frontZ), sp);
      cam.position.set(p.pos.x + fx * dist + sx, this.camY + 4.6 + sy, p.pos.z + fz * dist);
      const P = this.td.paths[p.path], n = P.samples.length, S = P.samples[p.idx];
      const ahead = Math.round(dist / DS);
      const cs = P.samples[P.closed ? ((p.idx + ahead) % n + n) % n : Math.min(n - 1, p.idx + ahead)];
      const gy = p.zeroG ? -1e9 : this.world.heightAt(cam.position.x, cam.position.z);
      const roadFloor = cs && !cs.gap ? cs.y + cs.ramp : (S.gap ? -1e9 : S.y);
      cam.position.y = Math.max(cam.position.y, Math.max(gy, roadFloor) + 2.2);
      if (!p.upper && cs) {
        if (cs.roof > 0) clampVault(cs, S.roof);
        else { // Keep the forward-placed camera out of solid canyon walls on tight bends
          const lat = (cam.position.x - cs.x) * cs.rx + (cam.position.z - cs.z) * cs.rz, lim = Math.max(2, cs.hw - 1.6);
          if (lat > lim && cs.hR > 3 && !cs.openR) { cam.position.x += cs.rx * (lim - lat); cam.position.z += cs.rz * (lim - lat); }
          else if (lat < -lim && cs.hL > 3 && !cs.openL) { cam.position.x += cs.rx * (-lim - lat); cam.position.z += cs.rz * (-lim - lat); }
        }
      }
      cam.up.set(0, 1, 0);
      cam.lookAt(p.pos.x - fx * 22, p.pos.y + 1.8, p.pos.z - fz * 22);
      cam.rotateZ(p.roll * 0.16 + (p.zeroG ? -Math.sin(this.clock * 0.6) * 0.2 : 0));
    } else if (mode === 2 || mode === 3) {
      // Camera update precedes podLook. Read this physics step's pendulum, not the last render's.
      if (mode === 2) p.visual?.setCockpitSway?.(p.ckX ?? 0, p.ckY ?? 0, p.ckZ ?? 0);
      const v = p.visual!; v.group.position.copy(p.pos); v.group.rotation.set(0, p.yaw, 0); v.body.rotation.set(p.pitch, 0, p.roll); v.group.updateMatrixWorld(true);
      if (mode === 2) {
        // Random translation here made even a correctly anchored cable jump in the driver's view.
        seatCamera(cam, v.cockpitFrame ?? v.body, v.eye);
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
      const dist = c.distanceTo(p.pos); fov = THREE.MathUtils.clamp(2 * Math.atan(14 / dist) * 180 / Math.PI, 8, 70);
    } else {
      const a = this.clock * 0.35; const r = 18;
      cam.position.set(p.pos.x + Math.sin(a) * r, p.pos.y + 4 + Math.sin(this.clock * 0.5) * 2, p.pos.z + Math.cos(a) * r);
      cam.up.set(0, 1, 0); cam.lookAt(p.pos);
    }
    fov = this.fovFor(fov); // (splitscreen: a view wider than 16:9 keeps the horizontal view of 16:9)
    cam.fov += (fov - cam.fov) * Math.min(1, dt * 4); cam.updateProjectionMatrix();
    this.sky.mesh.position.copy(cam.position);
    this.placeShadow(p.pos.x, p.pos.y, p.pos.z, rear ? -fx : fx, rear ? -fz : fz);
    if (rear !== this.cur.prevRear) {
      this.cur.prevRear = rear;
      this.cur.tunInit = false; // snap tunnel-fog span to the portal in the new look direction
      this.cur.camSet = false;  // avoid a bogus rain-streak velocity spike across the camera flip
      this.sunShadow.invalidateFar();
      if (this.running) this.cb.onHud(this.hud(), this.cur.index);
    }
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
    this.sun.position.copy(this.tmpV).addScaledVector(this.sunDir, SH_BACK);
    rig.update(this.tmpV, this.sunRight, this.sunUp);
  }

  /** Updates per-view portal-continuous tunnel/cave fog & volumetric portal-mouth weight from the camera's own position. */
  private syncTunnelAtmosphere(view: PlayerView, dt: number) {
    const cam = view.camera, cp = cam.position, fly = this.state === 'intro' && !!this.flight;
    const pl = view.pod, path = fly ? this.td.main : this.td.paths[pl.path];
    const hint = fly ? this.flight!.sampleAt(this.flightDist) : pl.idx;
    const ci = nearestSampleAround(path, hint, cp.x, cp.z, 24);
    const cs = path.samples[ci];
    const dir = cam.getWorldDirection(this.tmpV2);
    const lookSign: 1 | -1 = cs && dir.x * cs.tx + dir.z * cs.tz < 0 ? -1 : 1;
    // Also verify the camera is actually near the track (TV/orbit/harness probe cameras far outside get 0)
    const nearRoad = cs ? (cp.x - cs.x) ** 2 + (cp.z - cs.z) ** 2 < (cs.hw + (cs.caveW ?? 0) + 18) ** 2 : false;
    const pr = nearRoad ? probeTunnel(path, ci, cp.y, !fly && !!pl.upper, lookSign) : null;
    const tAmt = pr ? pr.fogAmt : 0, tSpan = pr ? pr.spanAhead : 0, tMouth = pr ? pr.mouth : 0, tMine = pr ? pr.mine : 0;
    const snap = !view.tunInit || dt <= 0 || cp.distanceToSquared(view.tunCamPrev) > 35 * 35;
    if (snap) {
      view.tunAmt = tAmt; view.tunSpan = tSpan; view.tunMouth = tMouth; view.tunMine = tMine;
    } else {
      const k = 1 - Math.exp(-dt * 8), ks = 1 - Math.exp(-dt * 14);
      view.tunAmt += (tAmt - view.tunAmt) * k;
      view.tunSpan = tAmt > 0 && view.tunAmt < 0.02 ? tSpan : view.tunSpan + (tSpan - view.tunSpan) * ks;
      view.tunMouth += (tMouth - view.tunMouth) * k;
      view.tunMine += (tMine - view.tunMine) * k;
    }
    view.tunCamPrev.copy(cp); view.tunInit = true;
    this.fog.tunnel.value = view.tunAmt;
    this.fog.tunnelSpan.value = view.tunSpan;
    this.fog.tunnelColor.value.copy(this.tunBaseCol).lerp(this.tunMineCol, view.tunMine).multiplyScalar(1 - 0.35 * this.env.dark);
  }

  /** Per-view conservative 2.5D horizon + opaque tunnel-portal occlusion culling (world tiles + other pods). */
  private applyCulling(view: PlayerView) {
    const culler = this.world.culler, cam = view.camera, cp = cam.position;
    const fly = this.state === 'intro' && !!this.flight, pl = view.pod;
    const path = fly ? this.td.main : this.td.paths[pl.path];
    const hintIdx = fly ? this.flight!.sampleAt(this.flightDist) : pl.idx;
    const ci = nearestSampleAround(path, hintIdx, cp.x, cp.z, 24);
    const cs = path.samples[ci];
    const nearRoad = cs ? (cp.x - cs.x) ** 2 + (cp.z - cs.z) ** 2 < (cs.hw + (cs.caveW ?? 0) + 18) ** 2 : false;
    const skipHorizon = !!(nearRoad && cs && (cs.tun === 2 || cs.zeroG));
    culler.apply(cam, {
      pathId: path.id, idx: ci, upper: !fly && !!pl.upper,
      groundY: culler.enabled && !skipHorizon ? this.world.heightAt(cp.x, cp.z) : undefined,
      skipHorizon,
      shadowReach: this.sunShadow.csm ? 720 : this.sunShadow.reach,
    });
    if (culler.justUnsealed) this.sunShadow.invalidateFar();
    const box = this.tmpBox, sealed = culler.isSealed;
    if (!this.split) this.occRivals.clear();
    for (let i = 0; i < this.pods.length; i++) {
      const q = this.pods[i], vis = q.visual;
      if (!vis?.setOccluded) continue;
      if (!culler.enabled || q === pl || !vis.group.visible || q.dead > 0) { vis.setOccluded(false, false); continue; }
      const env = podEnvelope(q.def);
      const hr = Math.max(env.length * 0.65, -env.engL.outerX, env.engR.outerX) + 4.5;
      box.min.set(q.pos.x - hr, q.pos.y - 4.5, q.pos.z - hr);
      box.max.set(q.pos.x + hr, q.pos.y + 6.5, q.pos.z + hr);
      if (!culler.inFrustum(box)) { vis.setOccluded(false, false); continue; }
      const occ = culler.isBoxOccluded(box, q.upper ? 'exterior' : 'track');
      if (occ) {
        const keepSh = !sealed && q.pos.distanceToSquared(cp) < 165 * 165;
        vis.setOccluded(true, keepSh);
        if (!this.split) this.occRivals.add(q);
        culler.stats.rivalsCulled++;
      } else {
        vis.setOccluded(false, false);
      }
    }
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
      for (const u of this.views) u.pod.visual?.setCockpitView?.(u === view && u.camMode === 2 && !this.isRearView(u) && this.state !== 'intro');
    }
    this.particles.setScale(view.rect.h * r.getPixelRatio()); // (size cap of the particles: a share of the view's height)
    this.syncTunnelAtmosphere(view, dt);
    this.applyCulling(view);
    const post = this.post; const p = this.player;
    const sp = Math.hypot(p.vel.x, p.vel.z);
    const u = post.cine.uniforms;
    const rear = this.isRearView(view);
    u.time.value = this.clock; u.speed.value = Math.min(1.5, sp / 150) * (rear ? 0.45 : this.camMode === 4 ? 0.2 : 1);
    u.boost.value += ((boostThrust(p)) - u.boost.value) * Math.min(1, dt * 5);
    u.damage.value = Math.max(0, 1 - Math.min(p.hpL, p.hpR) / 40) * 0.8;
    u.flash.value = this.flash; u.flow.value += dt * (0.35 + 1.9 * Math.min(1, sp / 150));
    if (post.godRays) {
      const sp3 = this.tmpV.copy(this.camera.position).addScaledVector(this.sunDir, 5000).project(this.camera);
      const camDir = this.camera.getWorldDirection(this.tmpV2);
      const facing = camDir.dot(this.sunDir);
      // screenUV has its origin TOP-left on both backends → flip y (the old `+ sp3.y * 0.5` mirrored the sun, so shafts never showed)
      post.godRays.uniforms.sunPos.value.set(sp3.x * 0.5 + 0.5, 0.5 - sp3.y * 0.5);
      post.godRays.uniforms.intensity.value = sp3.z < 1 ? THREE.MathUtils.smoothstep(facing, 0.05, 0.72) * 0.5 : 0;
      const edge = 1 - THREE.MathUtils.smoothstep(Math.max(Math.abs(sp3.x), Math.abs(sp3.y)), 0.8, 0.98);
      post.lens.flare.value = sp3.z < 1 ? THREE.MathUtils.smoothstep(facing, 0.0, 0.55) * this.env.flare * edge * (1 - view.tunAmt * 0.5) : 0;
    }
    // Sun shafts (volumetrics 3): smooth per-ray scattering + camera-depth tunnel-mouth factor (0 under arches, no exit flash).
    if (post.shafts) {
      if (post.shafts.pending && this.sunShadow.maps().length) { this.rebuildPost(this.profile.gfx, this.postSsr); return this.renderView(dt); } // (built before the shadow maps existed)
      post.shafts.set(this.sunDir, this.sun.color, Math.max(0, Math.min(1, (this.sunBaseI - 0.8) / 1.9)) * (0.6 + 0.8 * this.env.volFog), view.tunMouth, view.tunAmt);
    }
    post.lens.aspect.value = this.camera.aspect;
    if (post.heat) {
      const hz = post.heat, P = hz.plumes, camP = this.camera.position;
      for (let k = 0; k < P.length; k++) { P[k].value.set(-2,-2,30,0); hz.tails[k].value.set(0,0); }
      const emitPod = (pod: PodState, slot: number, maxDist: number, scale: number) => {
        const v = pod.visual; if (!v || pod.dead > 0) return false;
        const podSpd = Math.hypot(pod.vel.x, pod.vel.z), boost = boostThrust(pod);
        const w0 = Math.min(0.95, 0.08 + pod.input.throttle*0.38 + boost*0.48 + pod.heat*0.18) * (1 - 0.18*Math.min(1, podSpd/125)) * scale;
        let gotL = false, gotR = false, any = false;
        for (let i = 0; i < v.exhaustLocal.length; i++) {
          const left = v.exhaustLocal[i].x < 0;
          if (v.engineOut[i] || (slot !== 0 && (left ? gotL : gotR))) continue;
          v.exhaustWorld(i, this.clock, this.tmpV3, undefined, 0.56);
          const dist = this.tmpV3.distanceTo(camP);
          if (dist <= 3 || dist >= maxDist) continue;
          this.tmpV3.project(this.camera);
          if (this.tmpV3.z <= 0 || this.tmpV3.z >= 1 || Math.abs(this.tmpV3.x) > 1.12 || Math.abs(this.tmpV3.y) > 1.12) continue;
          const rad = THREE.MathUtils.clamp((0.52+boost*0.16) / dist, 0.006, 0.042);
          const dFade = 1 - THREE.MathUtils.smoothstep(dist,maxDist*0.55,maxDist);
          const j = slot === 0 ? i : slot + (left ? 0 : 1);
          P[j].value.set(this.tmpV3.x*0.5+0.5, 0.5-this.tmpV3.y*0.5, 1/rad, w0*dFade);
          v.exhaustWorld(i, this.clock, this.tmpV2, undefined, 2.15+1.45*boost+0.72*pod.input.throttle);
          this.tmpV2.project(this.camera);
          if (this.tmpV2.z > 0 && this.tmpV2.z < 1) hz.tails[j].value.set(
            (this.tmpV2.x-this.tmpV3.x)*0.5, (this.tmpV3.y-this.tmpV2.y)*0.5).clampLength(0,0.18);
          any = true;
          if (left) gotL = true; else gotR = true;
        }
        return any;
      };
      let anyHaze = emitPod(p, 0, 55, rear ? 0.35 : 1.0);
      // Pick the two closest living rival pods within 82 m for the remaining four slots (allocation-free)
      let r1: PodState | null = null, r2: PodState | null = null, d1 = 82 * 82, d2 = 82 * 82;
      for (let i = 0; i < this.pods.length; i++) {
        const q = this.pods[i]; if (q === p || q.dead > 0) continue; // (splitscreen: the other human counts as a rival here)
        const dd = q.pos.distanceToSquared(camP);
        if (dd < d1) { d2 = d1; r2 = r1; d1 = dd; r1 = q; } else if (dd < d2) { d2 = dd; r2 = q; }
      }
      if (r1 && emitPod(r1, 6, 82, 0.92)) anyHaze = true;
      if (r2 && emitPod(r2, 8, 82, 0.85)) anyHaze = true;
      hz.strength.value += ((anyHaze ? 1 : 0) - hz.strength.value) * Math.min(1, dt * 6);
    }
    post.mirror?.draw(this.camera, p, this.pods, this.td);
    post.render();
  }

  hud(): HudState {
    const p = this.player; const closed = this.td.main.closed;
    const best = p.lapTimes.length ? Math.min(...p.lapTimes) : null;
    const total = closed ? this.profile.race.laps : 1;
    const dm = damageModel(p.def.id), lostParts = p.parts ?? 0;
    return {
      speed: Math.round(Math.hypot(p.vel.x, p.vel.z) * 3.6), place: p.place, total: this.pods.length,
      lap: Math.max(1, Math.min(total, p.lap + 1)), laps: total, sprint: !closed,
      progress: closed ? 0 : Math.max(0, Math.min(1, p.rel / (this.td.finishIdx - this.td.startIdx))),
      time: this.raceTime, lastLap: p.lapTimes.length ? p.lapTimes[p.lapTimes.length - 1] : null, bestLap: closed ? best : null,
      // HUD boxes mean screen-left / screen-right. Internal "L" is local x < 0 = the RIGHT engine in the chase view → swapped here.
      hpL: Math.max(0, p.hpR), hpR: Math.max(0, p.hpL), partsL: partLamps(dm, lostParts, 1), partsR: partLamps(dm, lostParts, -1), heat: p.heat, boosting: p.boosting, overheat: p.overheat, boostOut: !!p.boostOut, repairing: p.repairing, airbrake: p.airbraking,
      wrongWay: p.wrongWay > 1.2, zeroG: p.zeroG, countdown: this.state === 'countdown' ? this.countdown : -1, intro: this.state === 'intro', trackKm: this.td.main.length / 1000,
      message: this.messageT > 0 ? this.message : '', camName: CAMERA_NAMES[this.isRearView() ? REAR_CAM : this.camMode], rearView: this.isRearView(), fps: this.fps, backend: this.backend,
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
    this.ro?.disconnect();
    for (const v of this.views) v.audio?.dispose();
    this.raceLights?.dispose(); this.lightRig?.dispose(); this.beams?.dispose();
    this.pods.forEach(p => p.visual?.dispose());
    this.wreckage.dispose();
    this.weather?.dispose(); this.world?.dispose(); this.particles?.dispose(); this.debris?.dispose(); this.scrap?.dispose(); for (const v of this.views) v.post?.dispose(); this.sunShadow?.dispose(); this.shields?.dispose(); this.tracksDisp.forEach(d => d.dispose());
    this.sky?.mesh.geometry.dispose(); (this.sky?.mesh.material as THREE.Material | undefined)?.dispose();
    this.envRT?.dispose(); this.envRT = null;
    (this.scene.environment as THREE.Texture | null)?.dispose();
    for (const v of this.views) if (v.index > 0 && v.target) { v.target.dispose(); v.canvas?.remove(); } // (a view's own canvas)
    this.renderer?.dispose();
    this.renderer?.domElement.remove();
  }
}

export function fmt(t: number | null) {
  if (t == null || !isFinite(t)) return '--:--.---';
  const m = Math.floor(t / 60), s = t - m * 60;
  return `${m}:${s < 10 ? '0' : ''}${s.toFixed(3)}`;
}
