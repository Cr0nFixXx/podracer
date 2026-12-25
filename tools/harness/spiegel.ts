// Measuring page for the plan steps 1J and 1K (run by spiegel.mjs): three tiny scenes with the real room node and the real post chain. Seconds instead of
// the minutes a whole track takes, and numbers instead of an impression.
import * as THREE from 'three/webgpu';
import { TunnelRoom } from '../../src/game/render/room';
import { NextPost } from '../../src/game/render/pipeline';
import { PRESETS, type GfxSettings } from '../../src/game/settings';
import { Particles, PUFF } from '../../src/game/particles';
import { setupPodCascades } from '../../src/game/render/cascades';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Any = any;
const W = 480, H = 270, page = window as Any;
async function start() {
  const r = new THREE.WebGPURenderer({ antialias: false, forceWebGL: location.search.includes('webgl') } as Any); await r.init();
  r.setPixelRatio(1); r.setSize(W, H); r.domElement.style.display = 'block'; document.body.style.margin = '0'; document.body.replaceChildren(r.domElement); return r;
}
/** surroundings in one colour nothing else has */
function sky(r: THREE.WebGPURenderer, colour: string) {
  const s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 16, 12), new THREE.MeshBasicMaterial({ color: colour, side: THREE.BackSide }))); const pm = new THREE.PMREMGenerator(r as Any), t = pm.fromScene(s, 0, 0.1, 100); pm.dispose(); return t.texture;
}
/** (by way of a data URL: without a graphics card the browser does not copy a WebGPU canvas into a 2D one, it stays black) */
const picture = async (r: THREE.WebGPURenderer, draw: () => void) => { draw(); const url = r.domElement.toDataURL('image/png'), im = new Image(); im.src = url; await im.decode(); const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d')!; x.drawImage(im, 0, 0, W, H); return { d: x.getImageData(0, 0, W, H).data, url }; };

/** Magenta sky, a chrome ball and a ball of dry rock in the middle of a tube of 180 m, once with the room and once without. */
page.tube = async () => {
  const r = await start(), scene = new THREE.Scene(), env = sky(r, '#ff00ff'), look = { wall: new THREE.Color(0.34, 0.24, 0.16), floor: new THREE.Color(0.16, 0.13, 0.11), lamp: { 1: new THREE.Color(0.55, 0.75, 1), 3: new THREE.Color(1, 0.75, 0.45) }, sea: new THREE.Color(0, 0.1, 0.14) };
  const room = new TunnelRoom(env, look); scene.environment = env; scene.environmentNode = room.node; scene.environmentIntensity = 0.85; scene.background = new THREE.Color(0, 0, 0);
  const samples = Array.from({ length: 150 }, (_, i) => ({ x: 0, y: 0, z: i * 2, tx: 0, tz: 1, rx: -1, rz: 0, hw: 12, ramp: 0, roof: i >= 30 && i <= 120 ? 14 : 0, tun: 1 })) as Any;
  const ball = (x: number, metal: number, rough: number) => { const m = new THREE.Mesh(new THREE.SphereGeometry(2, 64, 48), new THREE.MeshStandardNodeMaterial({ color: '#ffffff', metalness: metal, roughness: rough })); m.position.set(x, 4, 150); scene.add(m); };
  ball(-2.6, 1, 0.04); ball(2.6, 0, 0.85);
  const camera = new THREE.PerspectiveCamera(40, W / H, 0.1, 500); camera.position.set(0, 4, 138); camera.lookAt(0, 4, 150);
  const measure = (d: Uint8ClampedArray, x0: number, x1: number) => { let sky2 = 0, light = 0, peak = 0, n = 0; for (let y = 40; y < 230; y++) for (let x = x0; x < x1; x++) { const i = (y * W + x) * 4, a = d[i], b = d[i + 1], c = d[i + 2], l = (a + b + c) / 3; if (l < 2) continue; sky2 += Math.max(0, Math.min(a, c) - b); light += l; peak = Math.max(peak, l); n++; } return { sky: sky2 / Math.max(1, n), mean: light / Math.max(1, n), peak }; };
  const run = async (idx: number | null) => { room.update(idx === null ? null : { samples }, idx ?? 0, 2, 0.85); const p = await picture(r, () => { r.render(scene, camera); }); return { chrome: measure(p.d, W / 2, W), rock: measure(p.d, 0, W / 2), url: p.url }; }; // (looking along +z, −x is on the right)
  await run(75); const inside = await run(75), outside = await run(null); r.dispose(); return { inside, outside };
};

/** A floor in front of a wall that glows red: how much red does the floor throw back? */
page.floor = async (rough: number, ssr: boolean) => {
  const r = await start(), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, W / H, 0.5, 900); camera.position.set(0, 3, 13); camera.lookAt(0, 0.6, 0); scene.background = new THREE.Color('#223044'); scene.environment = sky(r, '#223044'); scene.environmentIntensity = 0.6;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardNodeMaterial({ color: '#777777', metalness: 0, roughness: rough })); floor.rotation.x = -Math.PI / 2; scene.add(floor);
  const wall = new THREE.Mesh(new THREE.BoxGeometry(9, 5, 1), new THREE.MeshStandardNodeMaterial({ color: '#000000', emissive: '#ff0000', emissiveIntensity: 2.2, roughness: 1 })); wall.position.set(0, 2.5, -4); scene.add(wall);
  const sun = new THREE.DirectionalLight('#ffffff', 1.2); sun.position.set(10, 20, 14); scene.add(sun, sun.target);
  const gfx: GfxSettings = { ...PRESETS.high, engine: 'next', ssr, aa: 'none', ao: false, contactShadows: false, bloom: false, godRays: false, motionBlur: false, lensFx: false, volumetrics: 0, shadows: 0, cinematic: false } as Any;
  const post = new NextPost(r, scene, camera, gfx, { world: 'desert', sun, sunShadow: null } as Any); let p: Awaited<ReturnType<typeof picture>> | null = null;
  for (let i = 0; i < 5; i++) { p = await picture(r, () => { post.render(1 / 60); }); await new Promise(q => setTimeout(q, 0)); }
  let red = 0, n = 0; for (let y = 172; y < 205; y++) for (let x = 190; x < 290; x++) { const i = (y * W + x) * 4; red += p!.d[i] - (p!.d[i + 1] + p!.d[i + 2]) / 2; n++; } post.dispose(); r.dispose(); return { red: red / n, url: p!.url };
};
/** Two clouds of dust, the left one behind a wall that takes the sun from it. `back`: the sun stands behind them. `lamp`: a red nozzle beside the
 *  left one. `next` false: lit as in the classic chain. */
page.cloud = async (back: boolean, lamp: boolean, next = true, storm: null | number = null) => { // (`storm`: hazy air, and a flash of this strength in it)
  const r = await start(), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(45, W / H, 0.5, 900); camera.position.set(0, 4, 24); camera.lookAt(0, 4, 0); scene.background = new THREE.Color(0, 0, 0); scene.environment = sky(r, '#000000');
  r.shadowMap.enabled = true; const dir = new THREE.Vector3(0.05, 0.45, back ? -1 : 1).normalize(), sun = new THREE.DirectionalLight('#ffffff', 3); sun.castShadow = true; sun.position.copy(dir).multiplyScalar(100); scene.add(sun, sun.target);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardNodeMaterial({ color: '#050505', roughness: 1 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const wall = new THREE.Mesh(new THREE.BoxGeometry(11, 24, 1), new THREE.MeshBasicNodeMaterial({ color: '#000000' })); wall.position.set(-6.5, 8, 0).addScaledVector(dir, 40); wall.castShadow = true; wall.layers.set(1); wall.layers.enable(0); scene.add(wall);
  const shadows = setupPodCascades(sun, scene, 2, false), dust = new Particles(1.5, 0, 2, next ? { shadows, compute: false } : undefined), grey = new THREE.Color(0.32, 0.3, 0.27), still = new THREE.Vector3(); scene.add(dust.group);
  let seed = 7; const dice = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (const x of [-6.5, 6.5]) for (let i = 0; i < 60; i++) dust.alpha.spawn(new THREE.Vector3(x + (dice() - 0.5) * 5, 4 + (dice() - 0.5) * 4, (dice() - 0.5) * 4), still, 60, 3.2, 3.6, grey, grey, 0.4, 1, 0, PUFF);
  dust.setLight(dir, 1); dust.setScale(H); if (lamp) dust.cloud?.lamp(0, new THREE.Vector3(-6.5, 3, 3.5), new THREE.Color('#ff2010'), 1.2);
  const right = new THREE.Vector3(1, 0, 0), up = new THREE.Vector3().crossVectors(dir, right).normalize(); right.crossVectors(up, dir).normalize();
  const gfx: GfxSettings = { ...PRESETS.high, engine: 'next', ssr: false, aa: 'none', ao: false, contactShadows: false, bloom: false, godRays: false, motionBlur: false, lensFx: false, volumetrics: storm === null ? 0 : 1, shadows: 2, cinematic: false } as Any;
  const post = new NextPost(r, scene, camera, gfx, { world: 'desert', sun, sunShadow: shadows } as Any); let p: Awaited<ReturnType<typeof picture>> | null = null;
  if (storm !== null) { dust.cloud!.flash.setRGB(0.5, 0.6, 0.85).multiplyScalar(storm * 1.6); post.volume!.flash.setRGB(0.5, 0.6, 0.85).multiplyScalar(storm); post.volume!.medium(0.002, 0.002, 0, 0); post.volume!.set(dir, new THREE.Color(1, 1, 1), 0.02); }
  if (back) wall.visible = false; // (it would stand in the way of the light on both, and of the view)
  for (let i = 0; i < 4; i++) { dust.update(i ? 0.02 : 4, camera.position, i * 0.02); shadows.update(new THREE.Vector3(0, 3, 0), right, up, new THREE.Vector3(0, 0, 1)); p = await picture(r, () => { post.render(1 / 60); }); await new Promise(q => setTimeout(q, 0)); }
  const half = (x0: number, x1: number) => { let a = 0, b = 0, n = 0, top = 0; for (let y = 60; y < 140; y++) for (let x = x0; x < x1; x++) { /* (above the ground, which shines against the light) */ const i = (y * W + x) * 4, l = (p!.d[i] + p!.d[i + 1] + p!.d[i + 2]) / 3; if (l < 4) continue; a += l; b += p!.d[i] - p!.d[i + 2]; top = Math.max(top, l); n++; } return { light: a / Math.max(1, n), red: b / Math.max(1, n), area: n, top }; };
  let haze = 0; for (let y = 6; y < 40; y++) for (let x = 0; x < W; x++) haze += p!.d[(y * W + x) * 4 + 2] / (34 * W); const out = { left: half(40, W / 2 - 20), right: half(W / 2 + 20, W - 40), haze, url: p!.url }; post.dispose(); r.dispose(); return out;
};
/** A flat cloud under a pod that stands (or flies along +x): the picture before and after 0.7 s, and what the CPU spends on 30,000 particles. */
page.wash = async (speed: number, power: number) => {
  const r = await start(), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(45, W / H, 0.5, 900); camera.position.set(0, 34, 0.01); camera.lookAt(0, 0, 0); scene.background = new THREE.Color(0, 0, 0);
  const compute = !!(r as Any).backend.isWebGPUBackend, dust = new Particles(1.5, 0, 2, { shadows: null, compute }), grey = new THREE.Color(0.5, 0.48, 0.44), still = new THREE.Vector3(); scene.add(dust.group); dust.setLight(new THREE.Vector3(0, 1, 0), 0); dust.setScale(H);
  let seed = 7; const dice = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 900; i++) dust.alpha.spawn(new THREE.Vector3((dice() - 0.5) * 26, 0.6 + dice() * 0.8, (dice() - 0.5) * 16), still, 60, 2.6, 3, grey, grey, 0.34, 1.6, 0, PUFF);
  const middle = (d: Uint8ClampedArray) => { let a = 0, n = 0, b = 0, m = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const q = Math.hypot(x - W / 2, y - H / 2), l = d[(y * W + x) * 4]; if (q < 26) { a += l; n++; } else if (q > 60 && q < 95) { b += l; m++; } } return { middle: a / n, rim: b / m }; };
  dust.update(3, camera.position, 0); r.render(scene, camera); const before = await picture(r, () => { r.render(scene, camera); });
  for (let i = 0; i < 42; i++) { const x = (i - 21) / 60 * speed; dust.alpha.field?.pod(0, { x, y: 2.8, z: 0 }, { x: speed, y: 0, z: 0 }, 0, power); dust.update(1 / 60, camera.position, 3 + i / 60); dust.alpha.field?.step(r, 1 / 60); r.render(scene, camera); }
  const after = await picture(r, () => { r.render(scene, camera); });
  // births at the rate that keeps 30,000 alive for two seconds, on top of a full pool
  const at = new THREE.Vector3(), t: number[] = []; for (let f = 0; f < 240; f++) { const t0 = performance.now(); for (let i = 0; i < 183; i++) dust.alpha.spawn(at, still, 2, 1, 2, grey, grey, 0.4, 1, 0, PUFF); for (let i = 0; i < 67; i++) dust.add.spawn(at, still, 2, 1, 2, grey, grey, 0.4, 1, 0, PUFF); dust.update(1 / 60, camera.position, 4 + f / 60); t.push(performance.now() - t0); for (const p of [dust.alpha, dust.add]) for (const a of [p.aPos, p.aVel, p.aC0, p.aC1, p.aMisc]) a.clearUpdateRanges(); }
  const out = { compute, before: middle(before.d), after: middle(after.d), cpu: t.slice(40).reduce((a, b) => a + b, 0) / (t.length - 40), room: dust.alpha.max + dust.add.max, url: before.url, url2: after.url }; r.dispose(); return out;
};
page.ready = true;
