// Pod harness. Dev: `npm run dev` → http://localhost:5173/tools/harness/pods.dev.html   (bundle for a headless browser: npm run harness:build)
//   await show(idx, health = 1, quality = 3, { rival?, save? })   4 views of one pod (¾, front, engine close-up, behind the pilot);
//                                                                 `health` (0..1) = left engine side, `{ both: true }` = both sides.
//                                                                 Bruchteile below their step are gone (or `{ parts: mask }`)
//                                                                 `{ under: true }`: the four views come from below, at the belly of the first engine
//   await grid({ rival?, boost?, quality?, save? })               all pods on one sheet (auto layout for any roster size)
//   await sheet(view, { rival?, quality?, health?, save? })       one cell per pod: 'pod' | 'front' | 'rear' | 'side' | 'inside' | 'chase' | 'profile'
//   stats(idx, quality = 2, rival = false) / statsAll()           mesh + triangle counts of the real model (golden numbers for tools/ci/pods.ts)
// `save: 'name'` posts the frame as JPEG to tools/harness/shot-server.mjs → tools/harness/out/name.jpg. Query: ?webgl forces WebGL2.
import * as THREE from 'three/webgpu';
import { PODS, STAT_KEYS, THEMES } from '../../src/game/data';
import { buildPodModel, type PodLook, type PodVisual } from '../../src/game/podModel';
import { podFleetWear } from '../../src/game/podMaterials';
import { COAT, raceDust, setWorldDust } from '../../src/game/render/coat';
import { podLayout } from '../../src/game/podLayouts';
import { damageModel, partsDue } from '../../src/game/podDamage';
import { makeSky } from '../../src/game/sky';
import { seatCamera } from '../../src/game/playerView';
import { makeJetVolume, type JetVolume } from '../../src/game/render/exhaust';
import { jetSpec, type JetSpec } from '../../src/game/podJet';
const W = 1280, H = 720;
const FORCE_WEBGL = location.search.includes('webgl');
const r = new THREE.WebGPURenderer({ antialias: true, forceWebGL: FORCE_WEBGL });
await r.init();
const BACKEND = (r.backend as unknown as { isWebGPUBackend?: boolean }).isWebGPUBackend ? 'WebGPU' : 'WebGL2'; r.setSize(W, H); r.setPixelRatio(1); document.body.style.margin = '0'; document.body.style.background = '#111'; document.body.appendChild(r.domElement);
r.domElement.style.width = '100%'; r.domElement.style.height = 'auto'; // fit narrow preview panes; the frame itself stays 1280 × 720
r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.0; r.outputColorSpace = THREE.SRGBColorSpace; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
import { Headlights } from '../../src/game/lights';
const scene = new THREE.Scene();
const lights = new Headlights(1); scene.add(lights.mesh);
const sky = makeSky(THEMES.desert); scene.add(sky.mesh);
const pm = new THREE.PMREMGenerator(r); const es = new THREE.Scene(); es.add(makeSky(THEMES.desert).mesh); scene.environment = pm.fromScene(es, 0.02, 1, 20000).texture;
const sun = new THREE.DirectionalLight('#fff1dd', 3.4); sun.position.set(14, 18, 10); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
const sc = sun.shadow.camera as THREE.OrthographicCamera; sc.left = -16; sc.right = 16; sc.top = 16; sc.bottom = -16; sc.far = 80; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05; scene.add(sun);
const hemi = new THREE.HemisphereLight('#bcd5ff', '#8a6a48', 0.55); scene.add(hemi);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.MeshStandardMaterial({ color: '#b89470', roughness: 0.95 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -1.9; floor.receiveShadow = true; scene.add(floor);
const cam = new THREE.PerspectiveCamera(40, (W / 2) / (H / 2), 0.1, 3000);
const win = window as unknown as Record<string, unknown>;
let pod: PodVisual | null = null;

interface ShowOpts { /** `lodView` only (3B-6b): the silhouette of the pod alone: everything but the pod and the lights hidden, the clear colour flat magenta (#ff00ff). The mask of the colour measurement: the pixels that are not magenta are the pod, whatever its stage */ silhouette?: boolean; rival?: boolean; save?: string; boost?: boolean; /** `show` only (3A-5a): the four views come from below, at the belly of the first engine (parts on the underside) */ under?: boolean; /** `show` only (3A-5b): the four views look straight at the inner flank of the first engine (the binder couplers), at 20 / 40 / 60 / 80 % of its length */ flank?: boolean; /** `show` only (3A-5c): the four views look down at the top of the first engine (cable pylon) from behind, at 25 / 45 / 65 / 85 % of its length */ pylon?: boolean; /** `show` only (3A-5d): the four views look at the exhaust nozzle of the first engine from behind (straight on, from both sides, from above) */ nozzle?: boolean; /** `show` only (3A-5e): the four views look at the flange rings on the outer flank of the first engine (`cryofan`, `triad`, `gyre`), slightly from above, at 20 / 40 / 60 / 80 % of its length */ rings?: boolean; /** `show` only (3A-5f): the four views look at the whole first engine's revolved hull: from the outer side, from the front and from behind (both ¾ from outside), from above */ hull?: boolean; /** `show` only (3A-5g): the four views look at the eight fairing plates of the first engine (`cryofan`, GPT-01; stations 0.9 to 2.4 of 5.93, about 72 % of the length from the aft end): from the outside at axis height, from outside and above, from above, from behind and below */ fairing?: boolean; quality?: number; /** rival only: show the far LOD (> 48 m) */ far?: boolean; /** Style-Teile { fins, intake, nozzle, canopy } and tuning steps (number = all values) */ kit?: PodLook['kit']; tune?: number | PodLook['tune'];
  steer?: number;
  /** damage on both engine sides (default: `show` damages the left side only) · explicit mask of lost Bruchteile */ both?: boolean; parts?: number;
  /** engine heat 0..1 (hull glow, fully settled); default 0.03 = a cold engine · air brake 0..1 (`show` only; default 0.6) */ heat?: number; airbrake?: number;
  /** `show` only (3D-1): the throttle 0..1 the pose is settled at (default 1 = the old pose; 0 = a resting engine: petal rate, flutter and spread are exactly 0) · `jump`: after the settle one more frame of 16 ms at throttle 1 (a throttle jump from `throttle`: the nozzle petals still trail the command) */ throttle?: number; jump?: boolean;
  /** player pod: Treffermarken at these points of the pod (body space: x right, y up, z forward) with an impact speed */ marks?: [number, number, number, number][];
  /** player pod (3B-3): the condition after a race, 0..1 (0 = as delivered, nothing is set): Rennstaub 0.8, Ruß 0.7, Schrammen 0.6, Brandspuren 0.5 times this value (`show` only) */ worn?: number;
  /** rival pods (3B-3c): the Rennstaub of the field 0..1, one value for the near, mid and far stage of every rival (default 0 = as delivered; `show` with `rival`, and `lodView`) */ fleetDust?: number;
  /** 3B-4: the ground colour of the world as a hex string, the colour the race dust takes (`worn` on the hero, `fleetDust` on the rivals); default `#8a7d68` = the colour before 3B-4. `show` and `lodView` */ worldDust?: string;
  /** player pod (3B-4c): after `worn`, this many seconds of steady rain at 80 m/s (`COAT.wet` 1 while it runs, 0 again before the picture): the race dust washes off, soot, scratches and burns stay (`show` only) */ rain?: number;
  /** 3D-2b-2 (prototype): the FIRST engine gets the raymarched exhaust jet (render/exhaust.ts) instead of its two flame cones, the other engine keeps the old flame: one picture shows both. `show` then draws four jet views (side, aft three-quarter, end-on, the game's chase camera); `chase1` draws the full frame from the game camera. `throttle` and `boost` set the state of the engine (`show` and `chase1`) */ jet?: boolean;
  /** 3D-2b-2: a dim evening scene (no sky, dark ground, weak sun and sky light) so that the glow of the jet can be judged; `show` and `chase1` set it on or off on every call */ dusk?: boolean;
  /** 3D-2b-3-2 (`show` and `chase1`, with `jet`): a ground plane tilted 14 degrees stands in the plume (it meets the axis at 55 % of the nominal length), the four views of `show` look at the contact (side, aft from above, end-on, game camera) · `jetDepth`: the march ends at the scene depth
   *  (`makeJetVolume(…, { depth: true })`); default on with `ground`, off without (= the picture of the old tree, the control); `jetDepth: false` with `ground` shows the old hard cut at the hull wall for the comparison */ ground?: boolean; jetDepth?: boolean }
const fleetTint = new THREE.Color();
const WORLD_DUST_DEFAULT = '#8a7d68';
/** Must run in the same task as the last render call: the canvas keeps its picture only until the frame is presented. */
async function saveFrame(name?: string) {
  if (!name) return '';
  const blob = await new Promise<Blob | null>(res => r.domElement.toBlob(res, 'image/jpeg', 0.9));
  if (!blob) return ' | save FAILED (no blob)';
  try { const rs = await fetch('http://127.0.0.1:5174/save?name=' + encodeURIComponent(name), { method: 'POST', body: blob }); return ' | saved ' + (await rs.text()); }
  catch (e) { return ' | save FAILED (' + (e as Error).message + ' – start tools/harness/shot-server.mjs)'; }
}
function build(idx: number, quality: number, rival: boolean, far = false, o: ShowOpts = {}) {
  const def = PODS[idx];
  const tune = typeof o.tune === 'number' ? Object.fromEntries(STAT_KEYS.map(k => [k, o.tune as number])) : o.tune;
  const p = buildPodModel(def, def.colors, quality, 1024, rival, { ...(rival ? { pattern: (idx + 1) % 6 } : {}), kit: o.kit, tune });
  if (rival) p.setDistance(far ? 100 : 10);
  return p;
}

/** The model's heat glow and nozzle petals lag their inputs (metal warms up slowly): run the pose long enough to arrive at the asked state. */
function settle(p: PodVisual, t: number, boost: number, airbrake: number, hpL: number, hpR: number, heat: number, steer = 0, throttle = 1) {
  const driver = { steer, roll: 0, shake: 0 };
  for (let i = 39; i >= 0; i--) p.update(t - i * 0.1, throttle, boost, airbrake, hpL, hpR, heat, driver);
  lights.begin(); lights.write(p, 1, hpL * 100, hpR * 100); lights.end();
}

function setDusk(on: boolean) { sky.mesh.visible = !on; r.setClearColor(on ? '#080b12' : '#111111'); (floor.material as THREE.MeshStandardMaterial).color.set(on ? '#231f1b' : '#b89470'); sun.intensity = on ? 0.7 : 3.4; hemi.intensity = on ? 0.06 : 0.55; scene.environmentIntensity = on ? 0.05 : 1; }
// ---- 3D-2b-2: the raymarched exhaust jet on the FIRST engine (prototype); the other engine keeps the old flame, so one picture shows both ----
let jetVol: JetVolume | null = null; let jetFlames: THREE.Mesh[] = []; let jetLast: JetInfo | null = null; let jetGround: THREE.Mesh | null = null;
function detachJet() { if (jetVol) { scene.remove(jetVol.mesh); jetVol.dispose(); jetVol = null; } if (jetGround) { scene.remove(jetGround); jetGround.geometry.dispose(); jetGround = null; } jetFlames = []; jetLast = null; } // (the ground shares the floor's material: not disposed here)
/** 3D-2b-3-2: the tilt of the ground plane that stands in the plume and the share of the nominal length at which it meets the axis. */
const GROUND_TILT = THREE.MathUtils.degToRad(14), GROUND_AT = 0.55;
function attachGround(exit: THREE.Vector3, axis: THREE.Vector3, length: number) {
  const up = new THREE.Vector3(0, 1, 0), n = up.clone().multiplyScalar(Math.cos(GROUND_TILT)).addScaledVector(axis, -Math.sin(GROUND_TILT)).normalize(); // faces up and against the plume: the plume runs INTO it
  jetGround = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), floor.material as THREE.Material);
  jetGround.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n); jetGround.position.copy(exit).addScaledVector(axis, GROUND_AT * length); jetGround.receiveShadow = true; scene.add(jetGround);
}
interface JetInfo { exit: THREE.Vector3; axis: THREE.Vector3; spec: JetSpec; start: number; radius: number; style: string }
function attachJet(p: PodVisual, idx: number, o: ShowOpts, clock: number): JetInfo | null {
  detachJet(); if (!o.jet) return null;
  const def = PODS[idx], style = podLayout(def).engines[0].spec.style;
  const exit = new THREE.Vector3(), axis = new THREE.Vector3(); p.exhaustWorld(0, clock, exit, axis, 0); // the same point and axis the particles and the nozzle light use (3D-2a)
  const flames: THREE.Mesh[] = []; // the flame cones of every engine (their material carries `userData.u.uPhase`); the two nearest to the first exit are its own
  p.group.traverse(m => { const mm = m as THREE.Mesh; const u = (mm.material as { userData?: { u?: { uPhase?: unknown } } } | undefined)?.userData?.u; if (mm.isMesh && u?.uPhase) flames.push(mm); });
  const wp = (m: THREE.Mesh) => m.getWorldPosition(new THREE.Vector3());
  flames.sort((a, b) => wp(a).distanceTo(exit) - wp(b).distanceTo(exit));
  const mine = flames.filter(m => wp(m).distanceTo(wp(flames[0])) < 0.02), start = wp(flames[0]).distanceTo(exit); // flame body to exit plane (0.93 ... 1.69 m, measured in 3D-2a)
  const g = mine[0].geometry; g.computeBoundingBox(); const radius = Math.max(g.boundingBox!.max.x, g.boundingBox!.max.y); // the nominal nozzle radius: the flame cone is widest at its source
  const thr = o.throttle ?? 1, boost = o.boost ? 1 : 0, pinch = p.drive.bank(exit.x < 0 ? -1 : 1).pinch;
  const spec = jetSpec(style, radius, thr, boost, pinch);
  jetVol = makeJetVolume(undefined, { depth: o.jetDepth ?? !!o.ground }); jetVol.set(exit, axis, spec, start, new THREE.Color(def.colors[2]), Math.min(1, 0.35 * thr + 0.65 * boost), clock); scene.add(jetVol.mesh);
  if (o.ground) attachGround(exit, axis, spec.length);
  jetFlames = mine; for (const m of mine) m.visible = false;
  return (jetLast = { exit, axis, spec, start, radius, style });
}

win.show = async (idx: number, dmg = 1, quality = 3, o: ShowOpts = {}) => {
  if (pod) { scene.remove(pod.group); pod.dispose(); } detachJet();
  setWorldDust(o.worldDust ?? WORLD_DUST_DEFAULT); // 3B-4: set before the build, the first update of the pod reads it
  const def = PODS[idx]; pod = build(idx, quality, !!o.rival, false, o); scene.add(pod.group);
  if (o.rival) { podFleetWear.uDust.value = o.fleetDust ?? 0; podFleetWear.uDustCol.value.copy(raceDust(fleetTint)); } // 3B-3c (a hero build resets it to 0 by itself); 3B-4: the colour of the field
  const hpR = o.both ? dmg : 1;
  pod.setParts(o.parts ?? partsDue(damageModel(def.id), dmg * 100, hpR * 100)); // Bruchteile below their step are gone
  settle(pod, 1.3, o.boost ? 1 : 0, o.airbrake ?? 0.6, dmg, hpR, o.heat ?? 0.03, o.steer, o.throttle ?? 1);
  if (o.jump) pod.update(1.3 + 0.016, 1, o.boost ? 1 : 0, o.airbrake ?? 0.6, dmg, hpR, o.heat ?? 0.03, { steer: o.steer ?? 0, roll: 0, shake: 0 }); // 3D-1: one frame after a throttle jump
  pod.group.updateMatrixWorld(true);
  for (const [x, y, z, k] of o.marks ?? []) pod.hitMark?.(x, y, z, k);
  if (o.worn && pod.wear) { // 3B-3: a worn pod; the state goes into the uniforms with the next update (run the pose again so the glow and servos stay settled)
    Object.assign(pod.wear, { dust: 0.8 * o.worn, soot: 0.7 * o.worn, scratch: 0.6 * o.worn, burn: 0.5 * o.worn });
    settle(pod, 5.5, o.boost ? 1 : 0, o.airbrake ?? 0.6, dmg, hpR, o.heat ?? 0.03, o.steer);
  }
  if (o.rain && pod.wear) { // 3B-4c: steady rain; a driven pod (`vel`) steps its condition, the wet hull washes the dust off
    const rainDriver = { steer: o.steer ?? 0, roll: 0, shake: 0, vel: { x: 0, y: 0, z: 80 } };
    COAT.wet.value = 1;
    for (let k = 1; k <= Math.round(o.rain * 10); k++) pod.update(6 + k * 0.1, 1, o.boost ? 1 : 0, o.airbrake ?? 0.6, dmg, hpR, o.heat ?? 0.03, rainDriver);
    COAT.wet.value = 0;
  }
  pod.group.updateMatrixWorld(true);
  setDusk(!!o.dusk); const jetInfo = attachJet(pod, idx, o, 1.3);
  const box = new THREE.Box3().setFromObject(pod.group); const size = box.getSize(new THREE.Vector3()); const c = box.getCenter(new THREE.Vector3());
  const D = Math.max(size.x, size.z) * 0.95 + 4;
  const ex = pod.engines[0].getWorldPosition(new THREE.Vector3());
  const eBox = new THREE.Box3().setFromObject(pod.engines[0]), eLen = eBox.max.z - eBox.min.z; // engine bank bounds (no legacy PodDef sizes)
  const views: [THREE.Vector3, THREE.Vector3][] = [
    [new THREE.Vector3(c.x + D * 0.62, c.y + D * 0.28, c.z + D * 0.62), c],
    [new THREE.Vector3(c.x, c.y + 4.2, box.min.z - 11), new THREE.Vector3(c.x, c.y + 1, c.z + 6)],
    [new THREE.Vector3(ex.x - 3.2, ex.y + 1.2, eBox.max.z + 3.4), new THREE.Vector3(ex.x, ex.y, eBox.max.z - eLen * 0.15)],
    [pod.body.localToWorld(pod.eye.clone().add(new THREE.Vector3(2.0, 1.1, -2.6))), pod.body.localToWorld(pod.eye.clone().add(new THREE.Vector3(0, -0.5, 0.3)))],
  ];
  if (o.under) { // 3A-5a: below the floor (a single-sided plane, it does not hide anything from underneath): belly of the first engine from the inside, straight below, from outside, from behind
    const m = new THREE.Vector3(ex.x, eBox.min.y, (eBox.min.z + eBox.max.z) / 2), sx = Math.sign(ex.x) || 1;
    views.length = 0;
    views.push(
      [new THREE.Vector3(m.x - sx * 1.2, m.y - 1.0, eBox.max.z + 1.3), m],
      [new THREE.Vector3(m.x, m.y - 2.0, m.z + 0.35), m],
      [new THREE.Vector3(m.x + sx * 2.2, m.y - 0.9, m.z + 0.4), m],
      [new THREE.Vector3(m.x, m.y - 1.0, eBox.max.z + 2.6), m],
    );
  }
  if (o.flank) { // 3A-5b: from the pod's centre line at the inner flank of the first engine (where the couplers sit), 1.2 m away, four points along the engine
    const cx = (eBox.min.x + eBox.max.x) / 2, sx = Math.sign(cx - c.x) || 1, xIn = sx > 0 ? eBox.min.x : eBox.max.x, len = eBox.max.z - eBox.min.z;
    views.length = 0;
    for (const f of [0.2, 0.4, 0.6, 0.8]) { const z = eBox.min.z + len * f; views.push([new THREE.Vector3(xIn - sx * 1.2, ex.y + 0.3, z + 0.35), new THREE.Vector3(xIn, ex.y, z)]); }
  }
  if (o.pylon) { // 3A-5c: the cable pylon sits on top of the engine: from behind and above, 1.5 m back, four points along the engine
    const cx = (eBox.min.x + eBox.max.x) / 2, len = eBox.max.z - eBox.min.z;
    views.length = 0;
    for (const f of [0.25, 0.45, 0.65, 0.85]) { const z = eBox.min.z + len * f; views.push([new THREE.Vector3(cx + 0.6, eBox.max.y + 0.9, z + 1.5), new THREE.Vector3(cx, eBox.max.y - 0.25, z)]); }
  }
  if (o.nozzle) { // 3A-5d: the round nozzle sits at the aft end (min z) of the first engine: from behind, 2.2 to 2.6 m away, straight on, left, right, above
    const cx = (eBox.min.x + eBox.max.x) / 2, cy = (eBox.min.y + eBox.max.y) / 2;
    views.length = 0;
    for (const [dx, dy, d] of [[0, 0, 2.4], [0.9, 0.5, 2.2], [-0.9, 0.5, 2.2], [0, 1.2, 2.6]]) views.push([new THREE.Vector3(cx + dx, cy + dy, eBox.min.z - d), new THREE.Vector3(cx, cy, eBox.min.z + 0.15)]);
  }
  if (o.rings) { // 3A-5e: the flange rings stand around the engine body: from the outer side (away from the pod's centre line), 1.7 m off the hull, 0.6 m above its axis
    const cx = (eBox.min.x + eBox.max.x) / 2, cy = (eBox.min.y + eBox.max.y) / 2, len = eBox.max.z - eBox.min.z, sx = cx >= 0 ? 1 : -1;
    views.length = 0;
    for (const f of [0.2, 0.4, 0.6, 0.8]) { const z = eBox.min.z + len * f; views.push([new THREE.Vector3((sx > 0 ? eBox.max.x : eBox.min.x) + sx * 1.7, cy + 0.6, z + 0.3), new THREE.Vector3(cx + sx * 0.2, cy, z)]); }
  }
  if (o.hull) { // 3A-5f: the whole first engine: side view from the outside at axis height, ¾ from the intake end and from the nozzle end (both from outside, slightly above), from above
    const cx = (eBox.min.x + eBox.max.x) / 2, cy = (eBox.min.y + eBox.max.y) / 2, len = eBox.max.z - eBox.min.z, mid = (eBox.min.z + eBox.max.z) / 2, sx = cx >= 0 ? 1 : -1;
    views.length = 0;
    views.push([new THREE.Vector3(cx + sx * Math.max(5, len * 1.05), cy + 0.35, mid), new THREE.Vector3(cx, cy, mid)]);
    views.push([new THREE.Vector3(cx + sx * 2.6, cy + 1.0, eBox.max.z + 3.0), new THREE.Vector3(cx, cy, eBox.max.z - len * 0.25)]);
    views.push([new THREE.Vector3(cx + sx * 2.6, cy + 1.0, eBox.min.z - 3.0), new THREE.Vector3(cx, cy, eBox.min.z + len * 0.25)]);
    views.push([new THREE.Vector3(cx + sx * 0.4, eBox.max.y + Math.max(4.5, len * 0.9), mid + 0.01), new THREE.Vector3(cx, cy, mid)]);
  }
  if (o.fairing) { // 3A-5g: the plates ring the engine body at about 72 % of its length counted from the aft end (min z); the intake is at max z
    const cx = (eBox.min.x + eBox.max.x) / 2, cy = (eBox.min.y + eBox.max.y) / 2, len = eBox.max.z - eBox.min.z, zc = eBox.min.z + len * 0.72, sx = cx >= 0 ? 1 : -1;
    views.length = 0;
    views.push([new THREE.Vector3(cx + sx * 2.6, cy, zc), new THREE.Vector3(cx, cy, zc)]);
    views.push([new THREE.Vector3(cx + sx * 1.9, cy + 1.9, zc + 0.6), new THREE.Vector3(cx, cy + 0.2, zc)]);
    views.push([new THREE.Vector3(cx + sx * 0.3, eBox.max.y + 2.2, zc + 0.01), new THREE.Vector3(cx, cy + 0.3, zc)]);
    views.push([new THREE.Vector3(cx + sx * 1.8, cy - 1.4, zc - 1.1), new THREE.Vector3(cx, cy, zc)]);
  }
  if (jetInfo) { // 3D-2b-2: side, aft three-quarter from above, end-on along the plume, and the game's chase camera (both engines: the new jet next to the old flame)
    const E = jetInfo.exit, A = jetInfo.axis, L = Math.max(3, jetInfo.spec.length), up = new THREE.Vector3(0, 1, 0), sd = new THREE.Vector3().crossVectors(A, up).normalize();
    const at = (a: number, sw: number, h: number) => E.clone().addScaledVector(A, a).addScaledVector(sd, sw).addScaledVector(up, h);
    views.length = 0;
    views.push([at(L * 0.45, L * 0.8 + 2.5, 0.2), at(L * 0.4, 0, 0)], [at(L + 3.5, 3.2, 2.0), at(L * 0.25, 0, 0)], [at(L * 0.9 + 2.5, 0.3, 0.3), at(0, 0, 0)], [new THREE.Vector3(0, 4.5, -13.5), new THREE.Vector3(0, 1.6, 16)]);
    if (o.ground) { // 3D-2b-3-2: the same four kinds of view, all on the visible side of the tilted ground (its height above the plume axis at the distance `a` along it is tan(tilt) (a - 0.55 L))
      const hAt = (a: number) => Math.max(0, Math.tan(GROUND_TILT) * (a - GROUND_AT * jetInfo.spec.length));
      views.length = 0;
      views.push([at(GROUND_AT * L, L * 0.55 + 2.2, 0.9), at(GROUND_AT * L, 0, 0)], [at(1.25 * L, 3.0, hAt(1.25 * L) + 2.4), at(0.5 * L, 0, 0)], [at(0.95 * L + 2.5, 0.2, hAt(0.95 * L + 2.5) + 1.4), at(0.2 * L, 0, 0)], [new THREE.Vector3(0, 4.5, -13.5), new THREE.Vector3(0, 1.6, 16)]);
    }
  }
  cam.aspect = (W / 2) / (H / 2); cam.updateProjectionMatrix(); r.setScissorTest(true);
  for (let i = 0; i < views.length; i++) { const [p, t] = views[i]; const x = (i % 2) * W / 2, y = Math.floor(i / 2) * H / 2; r.setViewport(x, y, W / 2, H / 2); r.setScissor(x, y, W / 2, H / 2); cam.position.copy(p); cam.lookAt(t); sky.mesh.position.copy(p); await r.renderAsync(scene, cam); }
  const saved = await saveFrame(o.save);
  return `${BACKEND} ${def.id}${o.rival ? ' (rival)' : ''} tris=${r.info.render.triangles} calls=${r.info.render.drawCalls ?? r.info.render.calls}${saved}`;
};

/** One cell per pod. `view`: 'pod' whole pod ¾ · 'front' / 'rear' / 'side' cockpit close-ups · 'inside' from the pilot's eye ·
 *  'chase' the game's default camera behind the pod · 'profile' whole pod exactly from the side (cockpit height against the engines). */
type SheetView = 'pod' | 'front' | 'rear' | 'side' | 'inside' | 'chase' | 'profile';
async function sheet(view: SheetView, o: ShowOpts & { health?: number } = {}) {
  const n = PODS.length, cols = view === 'profile' ? 2 : n <= 10 ? 5 : Math.ceil(n / 3), rows = Math.ceil(n / cols); const w = W / cols, h = H / rows; cam.aspect = w / h; // profile: long flat cells
  cam.fov = view === 'inside' ? 79 : view === 'chase' ? 75 : 40; cam.near = view === 'inside' ? 0.8 : 0.1; cam.updateProjectionMatrix(); r.setScissorTest(true);
  const boost = o.boost ?? location.search.includes('boost'), hp = o.health ?? 1;
  const half = Math.min(THREE.MathUtils.degToRad(cam.fov / 2), Math.atan(Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * cam.aspect)); // tighter of the vertical / horizontal half angle
  let tris = 0;
  for (let i = 0; i < n; i++) {
    if (pod) { scene.remove(pod.group); pod.dispose(); } detachJet();
    pod = build(i, o.quality ?? 2, !!o.rival, !!o.far, o); scene.add(pod.group);
    pod.setParts(o.parts ?? partsDue(damageModel(PODS[i].id), hp * 100, hp * 100)); // Bruchteile below their step are gone
    settle(pod, 2, boost ? 1 : 0, 0, hp, hp, o.heat ?? 0.03, o.steer); pod.group.updateMatrixWorld(true);
    const Lc = podLayout(PODS[i]).cockpit; const ck = pod.body.localToWorld(new THREE.Vector3(0, Lc.y + 0.12, Lc.z)); // cockpit centre
    if (view === 'pod') {
      const sph = new THREE.Box3().setFromObject(pod.group).getBoundingSphere(new THREE.Sphere()); const d = sph.radius / Math.sin(half) * 0.92;
      cam.position.copy(sph.center).add(new THREE.Vector3(0.66, 0.42, 0.5).normalize().multiplyScalar(d)); cam.lookAt(sph.center);
    } else if (view === 'inside') { // exactly the game's cockpit camera: pilot's eye, 79° field of view, 0.8 m near plane
      pod.setCockpitView?.(true); pod.group.updateMatrixWorld(true);
      seatCamera(cam, pod.cockpitFrame ?? pod.body, pod.eye);
    } else if (view === 'chase') { // Game.updateCamera, mode 0 at rest: 13.5 m behind and 4.5 m above the pod origin
      cam.position.set(0, 4.5, -13.5); cam.lookAt(0, 1.6, 16);
    } else if (view === 'profile') {
      const box = new THREE.Box3().setFromObject(pod.group), c = box.getCenter(new THREE.Vector3()), sz = box.getSize(new THREE.Vector3());
      const vHalf = THREE.MathUtils.degToRad(cam.fov / 2), hHalf = Math.atan(Math.tan(vHalf) * cam.aspect);
      const d = Math.max(sz.z * 0.5 / Math.tan(hHalf), (sz.y * 0.5 + 0.5) / Math.tan(vHalf)) * 1.06 + sz.x * 0.5; // fit length and height
      cam.position.set(c.x + d, c.y, c.z); cam.lookAt(c);
    } else {
      const dir = view === 'front' ? new THREE.Vector3(0.55, 0.42, 0.72) : view === 'rear' ? new THREE.Vector3(-0.6, 0.45, -0.66) : new THREE.Vector3(1, 0.16, 0.05);
      cam.position.copy(ck).add(dir.normalize().multiplyScalar(2.6 / Math.sin(half) * 0.8)); cam.lookAt(ck);
    }
    sky.mesh.position.copy(cam.position);
    const x = (i % cols) * w, y = Math.floor(i / cols) * h; r.setViewport(x, y, w, h); r.setScissor(x, y, w, h); await r.renderAsync(scene, cam); tris += r.info.render.triangles;
  }
  const saved = await saveFrame(o.save);
  cam.fov = 40; cam.near = 0.1; cam.updateProjectionMatrix();
  return `${view} sheet, ${n} pods${o.rival ? ' (rival)' : ''} tris(sum incl shadow)=${tris}${saved}`;
}
win.grid = (o: ShowOpts = {}) => sheet('pod', o);
win.sheet = sheet;

/** 3C-4c (Messung): EIN Racer, das ganze Bild (1280 x 720) von der Spielkamera (Game.updateCamera, Modus 0 in Ruhe: 13,5 m hinter und 4,5 m ueber dem
 *  Ursprung, Blick auf (0, 1,6, 16)), ohne Zellen. Gedacht fuer Vorher / Nachher bei `airbrake` und `steer`; `fov` Standard 75 wie das Spiel, ein kleinerer Wert
 *  holt den Racer naeher heran (Messung ueber Pixel, die der Ring beim Oeffnen veraendert). */
win.chase1 = async (idx: number, quality = 3, o: ShowOpts = {}, fov = 75) => {
  if (pod) { scene.remove(pod.group); pod.dispose(); } detachJet();
  setWorldDust(o.worldDust ?? WORLD_DUST_DEFAULT);
  const def = PODS[idx]; pod = build(idx, quality, !!o.rival, false, o); scene.add(pod.group);
  pod.setParts(o.parts ?? partsDue(damageModel(def.id), 100, 100));
  settle(pod, 2, o.boost ? 1 : 0, o.airbrake ?? 0, 1, 1, o.heat ?? 0.03, o.steer, o.throttle ?? 1);
  pod.group.updateMatrixWorld(true);
  setDusk(!!o.dusk); attachJet(pod, idx, o, 2);
  cam.aspect = W / H; cam.fov = fov; cam.near = 0.1; cam.updateProjectionMatrix();
  r.setScissorTest(false); r.setViewport(0, 0, W, H);
  cam.position.set(0, 4.5, -13.5); cam.lookAt(0, 1.6, 16); sky.mesh.position.copy(cam.position);
  await r.renderAsync(scene, cam);
  cam.fov = 40; cam.updateProjectionMatrix(); r.setScissorTest(true); // back to the state `show` and `sheet` expect
  return `chase ${def.id} fov ${fov} tris=${r.info.render.triangles}`;
};

/** 3D-2b-2: what the last `attachJet` built, as JSON (exit point, axis, the spec in metres, the source distance, the nominal radius, the style, whether the volume is drawn and its scale) or 'none'. */
win.jetState = () => !jetLast || !jetVol ? 'none' : JSON.stringify({ style: jetLast.style, exit: jetLast.exit.toArray().map(v => +v.toFixed(3)), axis: jetLast.axis.toArray().map(v => +v.toFixed(3)), start: +jetLast.start.toFixed(3), radius: +jetLast.radius.toFixed(3), spec: Object.fromEntries(Object.entries(jetLast.spec).map(([k, v]) => [k, +(v as number).toFixed(3)])), visible: jetVol.mesh.visible, scale: jetVol.mesh.scale.toArray().map(v => +v.toFixed(3)), inScene: jetVol.mesh.parent === scene, flamesHidden: jetFlames.map(m => !m.visible) });

/** 3D-2b-3-0 (measurement, no game code): where the pilot's eye (the cockpit camera, same frame as `seatCamera` in the game: `cockpitFrame ?? body`) lies against the plume of every engine of racer `idx`.
 *  Per engine: the plume at thrust 1 (`run`) and at boost: `length` and the widest radius `rMax` from `jetSpec` (nominal nozzle radius and pinch as in `attachJet`), the eye's distance `along` the plume axis from the exit plane
 *  (positive = the plume runs towards the eye) and `lateral` from the axis; `margin` = the largest of (lateral - rMax), (along - length), (-along): below 0 the eye is inside the hull cylinder of the plume. Returns JSON. */
win.jetEye = async (idx: number) => {
  if (pod) { scene.remove(pod.group); pod.dispose(); } detachJet();
  const def = PODS[idx]; pod = build(idx, 3, false, false, {}); scene.add(pod.group); pod.group.updateMatrixWorld(true);
  const eye = (pod.cockpitFrame ?? pod.body).localToWorld(pod.eye.clone());
  const flames: THREE.Mesh[] = [];
  pod.group.traverse(m => { const mm = m as THREE.Mesh; const u = (mm.material as { userData?: { u?: { uPhase?: unknown } } } | undefined)?.userData?.u; if (mm.isMesh && u?.uPhase) flames.push(mm); });
  const wp = (m: THREE.Mesh) => m.getWorldPosition(new THREE.Vector3());
  const lay = podLayout(def), engines: unknown[] = [];
  for (let i = 0; i < pod.exhaustLocal.length; i++) {
    const exit = new THREE.Vector3(), axis = new THREE.Vector3(); pod.exhaustWorld(i, 1.3, exit, axis, 0);
    const near = flames.slice().sort((a, b) => wp(a).distanceTo(exit) - wp(b).distanceTo(exit)), first = near[0];
    const g = first.geometry; g.computeBoundingBox(); const radius = Math.max(g.boundingBox!.max.x, g.boundingBox!.max.y);
    const pinch = pod.drive.bank(exit.x < 0 ? -1 : 1).pinch, style = lay.engines[i].spec.style;
    const v = eye.clone().sub(exit), along = v.dot(axis), lateral = v.clone().addScaledVector(axis, -along).length();
    const at = (boost: number) => { const sp = jetSpec(style, radius, 1, boost, pinch); return { length: +sp.length.toFixed(2), rMax: +sp.rMax.toFixed(2), margin: +Math.max(lateral - sp.rMax, along - sp.length, -along).toFixed(2) }; };
    engines.push({ i, style, radius: +radius.toFixed(3), along: +along.toFixed(2), lateral: +lateral.toFixed(2), run: at(0), boost: at(1) });
  }
  return JSON.stringify({ id: def.id, idx, engines });
};

/** 3D-2b-2 (measurement): frame time of the game's chase camera at 1280 x 720 with the old flame, with the raymarched jet and with neither, `n` frames each (the GPU is waited for after the last one, so
 *  the figure is the cost of a frame, not of the submission). Returns a JSON string: `{ backend, n, oldMs, jetMs, noneMs, steps, length }`. */
win.jetTime = async (idx: number, n = 90, o: ShowOpts = {}, close = false) => {
  await (win.chase1 as (i: number, q: number, o: ShowOpts) => Promise<string>)(idx, 3, { ...o, jet: true });
  if (!jetVol) return 'no jet';
  r.setScissorTest(false); r.setViewport(0, 0, W, H); cam.aspect = W / H; cam.fov = 75; cam.near = 0.1; cam.updateProjectionMatrix(); cam.position.set(0, 4.5, -13.5); cam.lookAt(0, 1.6, 16);
  if (close && jetLast) { const E = jetLast.exit, A = jetLast.axis; cam.position.copy(E).addScaledVector(A, Math.min(3.2, jetLast.spec.length * 0.4)); cam.position.y += 0.15; cam.lookAt(E); } // worst case: the camera inside the plume looking back at the nozzle, the volume fills the frame
  sky.mesh.position.copy(cam.position);
  const be = r.backend as unknown as { isWebGPUBackend?: boolean; device?: { queue: { onSubmittedWorkDone(): Promise<void> } }; gl?: { readPixels(x: number, y: number, w: number, h: number, f: number, t: number, o: Uint8Array): void; RGBA: number; UNSIGNED_BYTE: number } };
  const wait = async () => { if (be.isWebGPUBackend) await be.device!.queue.onSubmittedWorkDone(); else if (be.gl) be.gl.readPixels(0, 0, 1, 1, be.gl.RGBA, be.gl.UNSIGNED_BYTE, new Uint8Array(4)); }; // WebGL2: `finish()` does not block in the browser, reading one pixel does
  const run = async (jet: boolean, flames: boolean) => {
    jetVol!.mesh.visible = jet; for (const m of jetFlames) m.visible = flames;
    for (let i = 0; i < 8; i++) await r.renderAsync(scene, cam); await wait();
    const t0 = performance.now(); for (let i = 0; i < n; i++) await r.renderAsync(scene, cam); await wait(); return (performance.now() - t0) / n;
  };
  const a1 = await run(false, true), b1 = await run(true, false), c1 = await run(false, false), a2 = await run(false, true), b2 = await run(true, false), c2 = await run(false, false); // twice, interleaved: the order must not matter
  const oldMs = (a1 + a2) / 2, jetMs = (b1 + b2) / 2, noneMs = (c1 + c2) / 2;
  cam.fov = 40; cam.updateProjectionMatrix(); r.setScissorTest(true);
  return JSON.stringify({ backend: BACKEND, n, view: close ? 'close' : 'chase', oldMs: +oldMs.toFixed(2), jetMs: +jetMs.toFixed(2), noneMs: +noneMs.toFixed(2), steps: jetVol.steps });
};

/** 3A-4: one Gegner at a real distance (metres) from a game-like camera (75°), drawn as the near, the mid or the far stage. The same pose, camera
 *  and light for all three, so that two calls can be compared pixel by pixel. The near model is posed first (`steer`, `airbrake`, `boost`, `heat`
 *  as in `show`), the stage is switched afterwards: the mid and far stages are neutral, which is what the picture has to show.
 *  `angle` = degrees from straight behind (towards the pod's right), `save` as in `show`. */
win.lodView = async (idx: number, lod: 'near' | 'mid' | 'far', dist: number, o: ShowOpts & { angle?: number } = {}) => {
  if (pod) { scene.remove(pod.group); pod.dispose(); } detachJet();
  const def = PODS[idx];
  pod = buildPodModel(def, def.colors, o.quality ?? 2, 1024, true, { pattern: (idx + 1) % 6, kit: o.kit });
  setWorldDust(o.worldDust ?? WORLD_DUST_DEFAULT); podFleetWear.uDustCol.value.copy(raceDust(fleetTint)); // 3B-4: the colour of the field
  podFleetWear.uDust.value = o.fleetDust ?? 0; // 3B-3c: the dust of the field, the same in all three stages
  scene.add(pod.group); pod.setDistance(10);
  settle(pod, 2, o.boost ? 1 : 0, o.airbrake ?? 0, 1, 1, o.heat ?? 0.03, o.steer);
  pod.setDistance(lod === 'near' ? 10 : lod === 'mid' ? 70 : 300); // (the stage by the distances podModel switches at, whatever the camera distance)
  pod.group.updateMatrixWorld(true);
  const hidden: THREE.Object3D[] = [], clear0 = r.getClearColor(new THREE.Color()), alpha0 = r.getClearAlpha();
  if (o.silhouette) { for (const c of scene.children) if (c !== pod.group && !(c as THREE.Light).isLight && c.visible) { c.visible = false; hidden.push(c); } r.setClearColor(0xff00ff, 1); } // 3B-6b
  const a = THREE.MathUtils.degToRad(o.angle ?? 30);
  cam.fov = 75; cam.near = 0.5; cam.aspect = W / H; cam.updateProjectionMatrix();
  cam.position.set(Math.sin(a) * dist, 2.4 + dist * 0.03, -Math.cos(a) * dist); cam.lookAt(0, 1.3, 0);
  sky.mesh.position.copy(cam.position);
  r.setScissorTest(false); r.setViewport(0, 0, W, H);
  await r.renderAsync(scene, cam);
  const saved = await saveFrame(o.save);
  for (const c of hidden) c.visible = true; if (o.silhouette) r.setClearColor(clear0, alpha0); // (no render follows: the canvas keeps the silhouette for the screenshot)
  cam.fov = 40; cam.near = 0.1; cam.updateProjectionMatrix();
  return `${BACKEND} ${def.id} ${lod} @ ${dist} m tris=${r.info.render.triangles} calls=${r.info.render.drawCalls ?? r.info.render.calls}${saved}`;
};

// ---- golden numbers: meshes + triangles of the real model (no rendering) ----
function count(root: THREE.Object3D) {
  let meshes = 0, tris = 0; const mats = new Set<string>();
  root.traverse(o => { const m = o as THREE.Mesh; if (!m.isMesh) return; meshes++; const g = m.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; mats.add((m.material as THREE.Material).uuid); });
  return { meshes, tris: Math.round(tris), mats: mats.size };
}
win.stats = (idx: number, quality = 2, rival = false) => {
  const def = PODS[idx]; const p = buildPodModel(def, def.colors, quality, 1024, rival, rival ? { pattern: 1 } : undefined);
  const out = rival ? { id: def.id, near: count(p.body.children[0]), far: count(p.body.children[1]), mid: count(p.body.children[2]) } : { id: def.id, hero: count(p.group) }; // (the mid stage was added behind the far one)
  p.dispose(); return out;
};
/** One row per pod: [id, heroQ1 meshes, tris, heroQ2 meshes, tris, heroQ3 meshes, tris, rivalQ2 near meshes, tris, rivalQ3 near meshes, tris, far meshes, tris] */
win.statsAll = () => PODS.map((d, i) => {
  const s = win.stats as (i: number, q: number, rv: boolean) => { hero?: { meshes: number; tris: number }; near?: { meshes: number; tris: number }; far?: { meshes: number; tris: number } };
  const h = [1, 2, 3].map(q => s(i, q, false).hero!), n2 = s(i, 2, true), n3 = s(i, 3, true);
  return [d.id, ...h.flatMap(x => [x.meshes, x.tris]), n2.near!.meshes, n2.near!.tris, n3.near!.meshes, n3.near!.tris, n2.far!.meshes, n2.far!.tris];
});
