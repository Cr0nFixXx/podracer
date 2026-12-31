// Pod harness. Dev: `npm run dev` → http://localhost:5173/tools/harness/pods.dev.html   (bundle for a headless browser: npm run harness:build)
//   await show(idx, health = 1, quality = 3, { rival?, save? })   4 views of one pod (¾, front, engine close-up, behind the pilot);
//                                                                 `health` (0..1) = left engine side, `{ both: true }` = both sides.
//                                                                 Bruchteile below their step are gone (or `{ parts: mask }`)
//   await grid({ rival?, boost?, quality?, save? })               all pods on one sheet (auto layout for any roster size)
//   await sheet(view, { rival?, quality?, health?, save? })       one cell per pod: 'pod' | 'front' | 'rear' | 'side' | 'inside' | 'chase' | 'profile'
//   await crash(idx, 'front' | 'left' | 'right', { rival?, save? }) the racer blows up, six pictures and what is wrong with the wreck
//   stats(idx, quality = 2, rival = false) / statsAll()           mesh + triangle counts of the real model (golden numbers for tools/ci/pods.ts)
// `save: 'name'` posts the frame as JPEG to tools/harness/shot-server.mjs → tools/harness/out/name.jpg. Query: ?webgl forces WebGL2.
import * as THREE from 'three/webgpu';
import { PODS, STAT_KEYS, THEMES, TRACKS } from '../../src/game/data';
import { buildPodModel, type PodLook, type PodVisual } from '../../src/game/podModel';
import { podLayout } from '../../src/game/podLayouts';
import { damageModel, partsDue } from '../../src/game/podDamage';
import { makeSky } from '../../src/game/sky';
import { seatCamera } from '../../src/game/playerView';
import { Chassis } from '../../src/game/softBody';
import { Wreckage } from '../../src/game/wreckage';
import { CrashShow } from '../../src/game/crashShow';
import { Particles } from '../../src/game/particles';
import { buildTrack, type Path } from '../../src/game/trackBuilder';
import type { PodState } from '../../src/game/physics';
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
scene.add(new THREE.HemisphereLight('#bcd5ff', '#8a6a48', 0.55));
const floor = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.MeshStandardMaterial({ color: '#b89470', roughness: 0.95 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -1.9; floor.receiveShadow = true; scene.add(floor);
const cam = new THREE.PerspectiveCamera(40, (W / 2) / (H / 2), 0.1, 3000);
const win = window as unknown as Record<string, unknown>;
let pod: PodVisual | null = null;

interface ShowOpts { /** a blow that bends the frame (softBody.ts): zone, force on the left and on the right side, 0 to 46. Sheets of the bodywork come off */ hit?: ['side' | 'front' | 'top' | 'belly', number, number]; rival?: boolean; save?: string; boost?: boolean; quality?: number; /** rival only: show the far LOD (> 48 m) */ far?: boolean; /** Style-Teile { fins, intake, nozzle, canopy } and tuning steps (number = all values) */ kit?: PodLook['kit']; tune?: number | PodLook['tune'];
  steer?: number;
  /** damage on both engine sides (default: `show` damages the left side only) · explicit mask of lost Bruchteile */ both?: boolean; parts?: number;
  /** engine heat 0..1 (hull glow, fully settled); default 0.03 = a cold engine · air brake 0..1 (`show` only; default 0.6) */ heat?: number; airbrake?: number; /** the nose has just dropped by so many rad (negative: risen): upper and lower flaps part */ nod?: number;
  /** player pod: Treffermarken at these points of the pod (body space: x right, y up, z forward) with an impact speed */ marks?: [number, number, number, number][];
  /** something slid along the pod (podScuffs.ts): place along the flight, direction away from it (right, forward), speed towards it */ rub?: [number, number, number, number][];
  /** every sheet of the bodywork is off: the bare engine, as after a crash */ bare?: boolean }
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

/** what slid along the pod (`rub`) */
function touch(p: PodVisual, o: ShowOpts) { if (o.bare) p.sheets?.shell.burst(); for (const [z, nx, nz, strength] of o.rub ?? []) p.scrape?.({ pos: new THREE.Vector3(), yaw: 0, pitch: 0, roll: 0 } as never, { x: 0, y: 0, z: z + p.body.position.z, nx, nz, strength }); }
/** The model's heat glow and nozzle petals lag their inputs (metal warms up slowly): run the pose long enough to arrive at the asked state. */
function settle(p: PodVisual, t: number, boost: number, airbrake: number, hpL: number, hpR: number, heat: number, steer = 0, nod = 0) {
  const driver = { steer, roll: 0, shake: 0, pitch: 0 };
  for (let i = 39; i >= 0; i--) { driver.pitch = -nod * Math.max(0, 1 - i / 4); p.update(t - i * 0.1, 1, boost, airbrake, hpL, hpR, heat, driver); }
  lights.begin(); lights.write(p, 1, hpL * 100, hpR * 100); lights.end();
}

win.show = async (idx: number, dmg = 1, quality = 3, o: ShowOpts = {}) => {
  if (pod) { scene.remove(pod.group); pod.dispose(); }
  const def = PODS[idx]; pod = build(idx, quality, !!o.rival, false, o); scene.add(pod.group);
  const hpR = o.both ? dmg : 1;
  pod.setParts(o.parts ?? partsDue(damageModel(def.id), dmg * 100, hpR * 100)); // Bruchteile below their step are gone
  settle(pod, 1.3, o.boost ? 1 : 0, o.airbrake ?? 0.6, dmg, hpR, o.heat ?? 0.03, o.steer, o.nod);
  pod.group.updateMatrixWorld(true);
  for (const [x, y, z, k] of o.marks ?? []) pod.hitMark?.(x, y, z, k);
  touch(pod, o);
  pod.group.updateMatrixWorld(true);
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
  cam.aspect = (W / 2) / (H / 2); cam.updateProjectionMatrix(); r.setScissorTest(true);
  for (let i = 0; i < views.length; i++) { const [p, t] = views[i]; const x = (i % 2) * W / 2, y = Math.floor(i / 2) * H / 2; r.setViewport(x, y, W / 2, H / 2); r.setScissor(x, y, W / 2, H / 2); cam.position.copy(p); cam.lookAt(t); sky.mesh.position.copy(p); await r.renderAsync(scene, cam); }
  const saved = await saveFrame(o.save);
  return `${BACKEND} ${def.id}${o.rival ? ' (rival)' : ''} tris=${r.info.render.triangles} calls=${r.info.render.drawCalls ?? r.info.render.calls}${saved}`;
};

/** One full frame of a pod. Camera and target in body space (x right, y up, z forward). `await look(25, 4, [4, 1.5, 9], [3, 0, 5], { save: 'name' })` */
win.look = async (idx: number, quality: number, from: [number, number, number], to: [number, number, number], o: ShowOpts & { fov?: number; health?: number } = {}) => {
  if (pod) { scene.remove(pod.group); pod.dispose(); }
  const hp = o.health ?? 1; pod = build(idx, quality, !!o.rival, !!o.far, o); scene.add(pod.group); pod.setParts(o.parts ?? partsDue(damageModel(PODS[idx].id), hp * 100, hp * 100));
  settle(pod, 1.3, o.boost ? 1 : 0, o.airbrake ?? 0, hp, hp, o.heat ?? 0.03, o.steer, o.nod);
  if (o.hit) { const [zone, a, b] = o.hit, structure = new Chassis(PODS[idx]); structure.strike(a && b ? 0 : a ? -1 : 1, zone, a, b); for (let i = 0; i < 90; i++) { structure.advance(1 / 60, false); if (i % 3 === 0 || i > 86) pod.update(1.3, 1, 0, o.airbrake ?? 0, hp, hp, o.heat ?? 0.03, { steer: 0, roll: 0, shake: 0, structure }); } }
  touch(pod, o); pod.group.updateMatrixWorld(true);
  cam.fov = o.fov ?? 34; cam.near = 0.1; cam.aspect = W / H; cam.updateProjectionMatrix(); r.setScissorTest(false); r.setViewport(0, 0, W, H);
  cam.position.copy(pod.body.localToWorld(new THREE.Vector3(...from))); cam.lookAt(pod.body.localToWorld(new THREE.Vector3(...to))); sky.mesh.position.copy(cam.position);
  for (let i = 0; i < 2; i++) r.render(scene, cam);
  const saved = await saveFrame(o.save); cam.fov = 40; return `${BACKEND} ${PODS[idx].id} q${quality}${pod.sheets ? ` Bleche ab ${pod.sheets.shell.lost.size}/${pod.sheets.shell.sheets.length}` : ''} calls=${r.info.render.drawCalls} tris=${r.info.render.triangles}${saved}`;
};

/** Every place where a Bruchteil of this racer sat, close up (up to six cells). `held: true` = the parts came loose and were patched up: clamps.
 *  `await wounds(25, { rival?, held?, save: 'name' })` */
win.wounds = async (idx: number, o: ShowOpts & { held?: boolean } = {}) => {
  if (pod) { scene.remove(pod.group); pod.dispose(); } const def = PODS[idx], parts = damageModel(def.id).parts; pod = build(idx, o.quality ?? 3, !!o.rival, false, o); scene.add(pod.group); const p = pod;
  if (o.held) for (const step of [50, 35, 20]) for (let h = step + 1; h < step + 14; h += 2) settle(p, 1.3 + h, 0, 0, h / 100, h / 100, 0.03); else { p.setParts((1 << parts.length) - 1); settle(p, 1.3, 0, 0, 0.6, 0.6, 0.03); for (let i = 0; i < 8; i++) p.update(9 + i * 0.1, 0.4, 0, 0, 0.6, 0.6, 0.03, { steer: 0, roll: 0, shake: 0 }); }
  p.group.updateMatrixWorld(true); r.setScissorTest(true); cam.near = 0.1; cam.fov = 38; cam.aspect = (W / 3) / (H / 2); cam.updateProjectionMatrix(); const at = new THREE.Vector3(), L = podLayout(def), axes = [...L.engines.map(e => new THREE.Vector3(e.x, e.y, e.z)), new THREE.Vector3(0, L.cockpit.y, L.cockpit.z)];
  const wound = (i: number) => { // middle of what this part alone leaves behind
    const box = new THREE.Box3(), v = new THREE.Vector3(); if (!o.held) { p.setParts(1 << i); p.update(11 + i, 0.4, 0, 0, 0.6, 0.6, 0.03, { steer: 0, roll: 0, shake: 0 }); }
    p.group.traverse(q => { const m = q as THREE.Mesh; if (!m.isMesh || !m.name.startsWith('Risse') || !m.visible || o.held) return; const ix = m.geometry.index!, n = m.geometry.drawRange.count; for (let k = 0; k < n; k += 5) box.expandByPoint(p.body.worldToLocal(m.localToWorld(v.fromBufferAttribute(m.geometry.attributes.position, ix.getX(k))))); });
    if (!o.held) { p.setParts((1 << parts.length) - 1); p.update(12 + i, 0.4, 0, 0, 0.6, 0.6, 0.03, { steer: 0, roll: 0, shake: 0 }); } if (box.isEmpty()) { p.partBody(i, at); return 1; } box.getCenter(at); return Math.max(0.6, box.getSize(v).length() * 0.62);
  };
  for (let i = 0; i < Math.min(6, parts.length); i++) {
    const far = wound(i), near = axes.reduce((b, q) => (Math.hypot(q.x - at.x, q.y - at.y, (q.z - at.z) * 0.4) < Math.hypot(b.x - at.x, b.y - at.y, (b.z - at.z) * 0.4) ? q : b)), out = new THREE.Vector3(at.x - near.x, at.y - near.y, 0); if (out.length() < 0.1) out.set(0, 1, 0); out.normalize();
    const eye = at.clone().addScaledVector(out, 1.5 * far + 0.5).add(new THREE.Vector3(0, 0.5 * far, -1.1 * far)); cam.position.copy(p.body.localToWorld(eye)); cam.lookAt(p.body.localToWorld(at.clone().addScaledVector(out, -0.25))); sky.mesh.position.copy(cam.position);
    const x = (i % 3) * W / 3, y = Math.floor(i / 3) * H / 2; r.setViewport(x, y, W / 3, H / 2); r.setScissor(x, y, W / 3, H / 2); await r.renderAsync(scene, cam);
  }
  r.setScissorTest(false); r.setViewport(0, 0, W, H); const saved = await saveFrame(o.save); cam.fov = 40; return `${BACKEND} ${def.id} ${parts.map(q => q.id).join(' · ')}${saved}`;
};

/** All racers blown up: the three pieces of each wreck lie side by side, 26 cells. Returns what is wrong with them.
 *  `await wrecks({ rival?, far?, save: 'name' })` (`far` = the middle stage of a Gegner) */
win.wrecks = async (o: ShowOpts = {}) => {
  if (pod) { scene.remove(pod.group); pod.dispose(); pod = null; } const bad: string[] = [], N = 7, cw = W / N, ch = H / 4; let most = '', top = 0; r.setScissorTest(true); cam.near = 0.1; cam.fov = 36; cam.aspect = cw / ch; cam.updateProjectionMatrix();
  for (let i = 0; i < PODS.length; i++) {
    const id = PODS[i].id, p = build(i, o.quality ?? 3, !!o.rival, false, o); if (o.rival && o.far) p.setDistance(40); scene.add(p.group); settle(p, 1.3, 0, 0, 0.6, 0.6, 0.03); p.setParts((1 << damageModel(id).parts.length) - 1); settle(p, 6, 0, 0, 0.6, 0.6, 0.03); p.group.updateMatrixWorld(true);
    const list = ([-1, 0, 1] as const).flatMap(s => p.wreck(s)); scene.remove(p.group); if (list.map(q => q.side).join() !== '-1,0,1') bad.push(`${id}: Teile ${list.map(q => q.side).join()}`); let tris = 0;
    for (const q of list) {
      const n = q.group.children.reduce((s, m) => s + (m as THREE.Mesh).geometry.index!.count / 3, 0), h = q.half, name = `${id} ${q.side < 0 ? 'links' : q.side ? 'rechts' : 'Cockpit'}`; tris += n;
      if (n < 60 || !q.group.children.length) bad.push(`${name}: nur ${n} Dreiecke`); if (Math.min(h.x, h.y, h.z) < 0.3 || Math.max(h.x, h.y, h.z) > 6) bad.push(`${name}: Maße ${h.toArray().map(v => v.toFixed(1)).join(' x ')}`); if (![...q.group.position, ...h].every(Number.isFinite)) bad.push(`${name}: kaputte Zahlen`);
      { const far = new THREE.Vector3(), v = new THREE.Vector3(); let d = 0; for (const o of q.group.children) { const m = o as THREE.Mesh, ix = m.geometry.index!, p = m.geometry.attributes.position; for (let k = 0; k < ix.count; k += 9) { v.fromBufferAttribute(p, ix.getX(k)).applyMatrix4(m.matrix); const e = Math.max(Math.abs(v.x) - h.x / 0.86, Math.abs(v.y) - h.y / 0.86, Math.abs(v.z) - h.z / 0.86); if (e > d) { d = e; far.copy(v); } } } if (d > (q.side ? 2.6 : 0.95)) bad.push(`${name}: etwas hängt ${d.toFixed(1)} m neben dem Wrack (${far.toArray().map(x => x.toFixed(1)).join('/')})`); }
      if (q.group.position.length() > 14) bad.push(`${name}: ${q.group.position.length().toFixed(1)} m vom Pod entfernt`);
      q.group.position.set(q.side * 2.7 - 0.4, -1.9 + (q.side ? Math.min(h.x, h.y) : h.y * 0.9), q.side ? 1.2 : -4.4); q.group.rotation.set(q.side ? 0.05 : 0.2, q.side * 0.5 + 0.3, q.side ? q.side * 1.9 : 2.7); for (const m of q.hot) m.userData.glow = 0.25; scene.add(q.group);
    }
    if (tris > top) { top = tris; most = id; } cam.position.set(7.5, 4.4, -13.5); cam.lookAt(-0.2, -1.1, -0.6); sky.mesh.position.copy(cam.position); const x = (i % N) * cw, y = Math.floor(i / N) * ch; r.setViewport(x, y, cw, ch); r.setScissor(x, y, cw, ch); r.render(scene, cam); r.render(scene, cam);
    for (const q of list) { q.group.removeFromParent(); q.dispose(); } p.dispose();
  }
  r.setScissorTest(false); r.setViewport(0, 0, W, H); const saved = await saveFrame(o.save); cam.fov = 40; return `${BACKEND} ${PODS.length} Wracks, größtes ${most} ${Math.round(top)} Dreiecke, ${bad.length ? 'FEHLER: ' + bad.join(' · ') : 'alle in Ordnung'}${saved}`;
};

/** The pilot's view as one full frame: the game's cockpit camera (79°, 0.8 m near plane). The drive data are what the instruments show.
 *  `await seat(25, 3, { kmh: 640, throttle: 1, heat: 0.4, hpL: 0.9, hpR: 0.4, alt: 1.6, save: 'name' })`; `zoom` narrows the picture, `down` tilts it. */
win.seat = async (idx: number, quality = 3, o: ShowOpts & { kmh?: number; throttle?: number; hpL?: number; hpR?: number; alt?: number; zoom?: number; down?: number; t?: number } = {}) => {
  if (pod) { scene.remove(pod.group); pod.dispose(); }
  pod = build(idx, quality, false, false, o); scene.add(pod.group); const hpL = o.hpL ?? 1, hpR = o.hpR ?? 1, v = (o.kmh ?? 420) / 3.6, t = o.t ?? 6;
  pod.setParts(partsDue(damageModel(PODS[idx].id), hpL * 100, hpR * 100)); pod.setCockpitView?.(true);
  const driver = { steer: o.steer ?? 0, roll: 0, shake: 0, vel: new THREE.Vector3(0, 0, v), pos: new THREE.Vector3(0, o.alt ?? 1.5, 0), groundY: 0, lap: 2, place: 3, input: { brake: 0 } };
  for (let i = 90; i >= 0; i--) pod.update(t - i / 30, o.throttle ?? 0.8, o.boost ? 1 : 0, o.airbrake ?? 0, hpL, hpR, o.heat ?? 0.3, driver);
  lights.begin(); lights.write(pod, 1, hpL * 100, hpR * 100); lights.end();
  pod.group.updateMatrixWorld(true); cam.fov = 79 / (o.zoom ?? 1); cam.near = 0.8; cam.aspect = W / H; cam.updateProjectionMatrix(); r.setScissorTest(false); r.setViewport(0, 0, W, H);
  seatCamera(cam, pod.cockpitFrame ?? pod.body, pod.eye); if (o.down) cam.rotateX(-o.down); sky.mesh.position.copy(cam.position);
  for (let i = 0; i < 2; i++) r.render(scene, cam);
  const saved = await saveFrame(o.save); return `${BACKEND} ${PODS[idx].id} q${quality} calls=${r.info.render.drawCalls} tris=${r.info.render.triangles}${saved}`;
};

/** What lies under a pixel of the last `seat` or `look` picture (1280 x 720): the first parts the ray meets, with their material and place in body space. */
win.probe = (x: number, y: number) => {
  const ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2(x / W * 2 - 1, 1 - y / H * 2), cam); pod!.group.updateMatrixWorld(true);
  return ray.intersectObject(pod!.group, true).slice(0, 5).map(h => { const m = (h.object as THREE.Mesh).material as THREE.MeshStandardMaterial, q = pod!.cockpitFrame ? pod!.cockpitFrame.children[0].worldToLocal(h.point.clone()) : h.point; return `${h.distance.toFixed(2)} m #${m.color?.getHexString?.() ?? '-'} metal ${m.metalness ?? '-'} rough ${m.roughness ?? '-'} side ${m.side} ${h.object.name} [${q.toArray().map(v => v.toFixed(2)).join(' ')}]`; }).join(' | ');
};

/** A level copy of the first track (same course, no slopes) and its straightest stretch: the crash runs the code of the race, on a floor one can see. */
let level: { path: Path; at: number } | null = null;
function levelRoad() {
  if (level) return level; const main = buildTrack(TRACKS[0]).main, path = { ...main, samples: main.samples.map(q => ({ ...q, y: 0, bank: 0, ramp: 0, gap: false, zeroG: false, roof: 0 })) } as Path;
  let at = 60, best = 1e9; for (let i = 40; i < path.samples.length - 60; i++) { let k = 0; for (let j = 0; j < 40; j++) k += Math.abs(path.samples[i + j].curv); if (k < best) { best = k; at = i; } }
  return level = { path, at };
}
/** One racer blows up after a blow from `from`, as six pictures (0.07 to 6 s), camera on the side of the blow. The run is always the same.
 *  Returns what is wrong: pieces missing, under the ground, thrown away, never at rest. `await crash(25, 'left', { rival?, save: 'name' })` */
win.crash = async (idx: number, from: 'front' | 'left' | 'right', o: ShowOpts = {}) => {
  if (pod) { scene.remove(pod.group); pod.dispose(); pod = null; } const def = PODS[idx], { path, at } = levelRoad(), s = path.samples[at], dice = Math.random; let seed = 1 + idx * 7 + from.length; Math.random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const p = build(idx, o.quality ?? 3, !!o.rival, false, o), side = from === 'left' ? -1 : from === 'right' ? 1 : 0, yaw = Math.atan2(s.tx, s.tz), bad: string[] = [], parts = (1 << damageModel(def.id).parts.length) - 1;
  const frame = new Chassis(def); if (side) frame.strike(side, 'side', 46, 0); else { frame.strike(-1, 'front', 0, 40); frame.strike(1, 'front', 0, 30); } for (let i = 0; i < 12; i++) frame.advance(1 / 120, false);
  p.group.position.set(s.x, 2.1, s.z); p.group.rotation.set(0, yaw, 0); p.setParts(parts); scene.add(p.group); for (let i = 0; i < 20; i++) p.update(1.3 + i * 0.05, 1, 0, 0, side < 0 ? 0 : 0.3, side > 0 ? 0 : 0.3, 0.6, { steer: 0, roll: 0, shake: 0, structure: o.rival ? undefined : frame }); p.group.updateMatrixWorld(true);
  const me = { def, isPlayer: !o.rival, pos: p.group.position.clone(), vel: new THREE.Vector3(s.tx * 118 - s.rx * side * 24, 0, s.tz * 118 - s.rz * side * 24), yaw, hpL: side < 0 ? 0 : side ? 40 : 0, hpR: side > 0 ? 0 : 40, dead: 0, groundY: 0, idx: at, pitch: 0, roll: 0 } as unknown as PodState;
  const show = new CrashShow(2), fx = new Particles(1, 0, 1), eye = new THREE.Vector3(), dust = new THREE.Color('#b89470'); fx.setScale(H / 2); fx.setLight(sun.position.clone().normalize(), 1); scene.add(show.group, fx.group);
  const wrecks = (show as unknown as { wrecks: { pieces: { body: { p: THREE.Vector3; q: THREE.Quaternion; half: THREE.Vector3; v: THREE.Vector3; resting: boolean }; look: { side: number; group: THREE.Group } }[] }[] }).wrecks, aim = new THREE.Vector3(), sun0 = sun.position.clone(), floor0 = floor.position.clone();
  show.track(me); const scrap = new Wreckage(); scene.add(scrap.group); p.sheets?.shell.burst(); for (const id of p.sheets?.shell.shed() ?? []) scrap.emit(me, p.body.position.z, path, p.sheets!.piece(id, me, 0), show.speedOf(me)); me.vel.set(0, 0, 0); (me as { dead: number }).dead = 2.6; show.explode(me, p.wreck, path); const times = [0.07, 0.3, 0.75, 1.5, 3, 6]; let t = 0, cell = 0, deep = 0;
  cam.fov = 38; cam.near = 0.1; cam.aspect = (W / 3) / (H / 2); cam.updateProjectionMatrix(); r.setScissorTest(true);
  while (cell < 6) {
    show.update(1 / 60, () => 0, fx, dust, [eye]); scrap.update(1 / 60, () => 0); fx.setFrameDt(1 / 60); fx.update(1 / 60, eye, t); t += 1 / 60; if (!show.holds(me)) p.group.visible = false; const q = wrecks[0]?.pieces ?? [];
    aim.set(0, 0, 0); for (const x of q) aim.add(x.body.p); if (q.length) aim.divideScalar(q.length); else aim.copy(p.group.position); aim.y = 0.9;
    for (const x of q) { const m = new THREE.Matrix4().makeRotationFromQuaternion(x.body.q).elements, h = x.body.half, e = x.look.side ? 0.707 : 1, low = x.body.p.y - Math.abs(m[1]) * h.x * e - Math.abs(m[5]) * h.y * e - Math.abs(m[9]) * h.z; if (t > 0.5) deep = Math.min(deep, low); if (![x.body.p.x, x.body.p.y, x.body.p.z, x.body.q.w].every(Number.isFinite)) bad.push(`Teil ${x.look.side}: keine Zahl`); }
    const far = 13 + (side ? 11 : 24) * Math.min(1, t / 1.4), out = side || 0.55, fwd = side ? 0.35 : 1; eye.set(aim.x + (s.rx * out + s.tx * fwd) * far, 5.2, aim.z + (s.rz * out + s.tz * fwd) * far);
    if (t < times[cell]) continue; floor.position.set(aim.x, 0, aim.z); sun.position.copy(aim).add(sun0); sun.target.position.copy(aim); sun.target.updateMatrixWorld(); cam.position.copy(eye); cam.lookAt(aim); sky.mesh.position.copy(eye);
    const x = (cell % 3) * W / 3, y = Math.floor(cell / 3) * H / 2; r.setViewport(x, y, W / 3, H / 2); r.setScissor(x, y, W / 3, H / 2); r.render(scene, cam); cell++;
  }
  const q = wrecks[0].pieces, sides = q.map(x => x.look.side); for (const x of [-1, 0, 1]) if (!sides.includes(x)) bad.push(`Teil ${x} fehlt`); if (deep < -0.55) bad.push(`${(-deep).toFixed(2)} m im Boden`);
  const way = Math.max(...q.map(x => x.body.p.distanceTo(p.group.position))), quick = Math.max(...q.map(x => x.body.v.length())); if (way > 190) bad.push(`${way.toFixed(0)} m weit geflogen`); if (q.some(x => !x.body.resting) && quick > 0.6) bad.push(`nach 6 s noch ${quick.toFixed(1)} m/s`);
  const saved = await saveFrame(o.save); scene.remove(scrap.group); scrap.dispose(); show.dispose(); scene.remove(p.group, fx.group); p.dispose(); fx.dispose(); Math.random = dice; floor.position.copy(floor0); sun.position.copy(sun0); sun.target.position.set(0, 0, 0); sun.target.updateMatrixWorld(); r.setScissorTest(false); cam.fov = 40;
  return `${BACKEND} ${def.id} ${from}: ${q.length} Teile, ${way.toFixed(0)} m, tiefster Punkt ${deep.toFixed(2)} m, ${bad.length ? 'FEHLER ' + [...new Set(bad)].join(', ') : 'in Ordnung'}${saved}`;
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
    if (pod) { scene.remove(pod.group); pod.dispose(); }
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

// ---- golden numbers: meshes + triangles of the real model (no rendering) ----
function count(root: THREE.Object3D) {
  let meshes = 0, tris = 0; const mats = new Set<string>();
  root.traverse(o => { const m = o as THREE.Mesh; if (!m.isMesh) return; meshes++; const g = m.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; mats.add((m.material as THREE.Material).uuid); });
  return { meshes, tris: Math.round(tris), mats: mats.size };
}
win.stats = (idx: number, quality = 2, rival = false) => {
  const def = PODS[idx]; const p = buildPodModel(def, def.colors, quality, 1024, rival, rival ? { pattern: 1 } : undefined);
  const out = rival ? { id: def.id, near: count(p.body.children[0]), far: count(p.body.children[1]) } : { id: def.id, hero: count(p.group) };
  p.dispose(); return out;
};
/** One row per pod: [id, heroQ1 meshes, tris, heroQ2 meshes, tris, heroQ3 meshes, tris, rivalQ2 near meshes, tris, rivalQ3 near meshes, tris, far meshes, tris] */
win.statsAll = () => PODS.map((d, i) => {
  const s = win.stats as (i: number, q: number, rv: boolean) => { hero?: { meshes: number; tris: number }; near?: { meshes: number; tris: number }; far?: { meshes: number; tris: number } };
  const h = [1, 2, 3].map(q => s(i, q, false).hero!), n2 = s(i, 2, true), n3 = s(i, 3, true);
  return [d.id, ...h.flatMap(x => [x.meshes, x.tris]), n2.near!.meshes, n2.near!.tris, n3.near!.meshes, n3.near!.tris, n2.far!.meshes, n2.far!.tris];
});
