// Measuring page for plan step 1J (run by spiegel.mjs): two tiny scenes with the real room node and the real post chain. Seconds instead of
// the minutes a whole track takes, and numbers instead of an impression.
import * as THREE from 'three/webgpu';
import { TunnelRoom } from '../../src/game/render/room';
import { NextPost } from '../../src/game/render/pipeline';
import { PRESETS, type GfxSettings } from '../../src/game/settings';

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
page.ready = true;
