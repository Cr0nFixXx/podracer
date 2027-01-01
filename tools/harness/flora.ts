// Every plant of a world side by side, without a track: loads in seconds (plan step 2F).
//   flora.html?world=jungle&view=arten|wiese|fern|gegen     window.ready is set when the picture stands
import * as THREE from 'three/webgpu';
import { openRenderer } from '../../src/game/render/gpu';
import { leafAtlas } from '../../src/game/flora/leafAtlas';
import { plantMaterial, TICK } from '../../src/game/flora/material';
import { CoverWindow, Meadow } from '../../src/game/flora/meadow';
import { FLORA, growKind, kind } from '../../src/game/flora/species';
import { Stand } from '../../src/game/flora/stand';
import { setWash, setWind } from '../../src/game/flora/wind';

const q = new URLSearchParams(location.search), world = q.get('world') ?? 'jungle', view = q.get('view') ?? 'arten', F = FLORA[world], W = innerWidth, H = innerHeight;
const r = await openRenderer({ antialias: true }); r.setSize(W, H); document.body.style.margin = '0'; document.body.appendChild(r.domElement); await r.init(); r.shadowMap.enabled = true; r.toneMapping = THREE.AgXToneMapping; r.toneMappingExposure = 1.25;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(46, W / H, 0.1, 3000), sun = new THREE.DirectionalLight('#fff0d8', 5.2), back = view === 'gegen'; scene.background = new THREE.Color('#9fb4c8');
const env = new THREE.Scene(); { const g = new THREE.SphereGeometry(50, 32, 16), c = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < g.attributes.position.count; i++) { const y = g.attributes.position.getY(i) / 50; new THREE.Color(y > 0 ? '#a9c2dc' : '#5d5748').multiplyScalar(y > 0 ? 1 - y * 0.35 : 0.4).toArray(c, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); env.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide }))); } scene.environment = new THREE.PMREMGenerator(r).fromScene(env).texture;
sun.position.set(back ? 25 : 30, 34, back ? -60 : 42); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); { const s = sun.shadow.camera; s.left = s.bottom = -45; s.right = s.top = 45; s.far = 220; } sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; scene.add(sun);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: new THREE.Color(...F.cover.foot).lerp(new THREE.Color('#6a5a44'), 0.6), roughness: 1 })); ground.receiveShadow = true; scene.add(ground);
const t0 = performance.now(), atlas = leafAtlas(F.tiles, +(q.get('tile') ?? 512), 20261226, F.hue), mat = plantMaterial(atlas, F.leaf, !!F.winter), ids = [...F.trees, ...F.bushes, ...F.low], stands: Stand[] = []; const t1 = performance.now();
let x = 0; const wide = ids.map(id => Math.max(2.2, kind(id).height * 0.95)), total = wide.reduce((a, b) => a + b, 0);
ids.forEach((id, i) => { const k = kind(id), dist = view === 'fern' ? [0.02, 0.04, 9000] as [number, number, number] : [400, 800, 9000] as [number, number, number]; for (let v = 0; v < k.variants; v++) { const [near, mid] = growKind(id, v, atlas), s = new Stand({ name: k.name, near, mid, height: k.height, sway: k.sway, pace: k.pace, soft: k.soft, reach: dist, leaf: F.leaf, winter: !!F.winter, texels: 200, shadow: true }, atlas, mat); s.plants.push({ x: x + wide[i] / 2 - total / 2 + (v - 0.5) * wide[i] * 0.42, y: 0, z: v ? -wide[i] * 0.45 : 0, yaw: 0.6 + v * 2, scale: 1, tall: 1, tone: [1, 1, 1], snow: F.winter ? 1 : 0 }); s.finish(); s.bake(r); scene.add(s.group); stands.push(s); } x += wide[i]; });
const t2 = performance.now(), win = new CoverWindow(256, 1.5, (px, pz, out) => { out[0] = 0; const e = Math.sin(px * 0.21) * Math.cos(pz * 0.17); out[1] = Math.min(1, 0.72 + 0.4 * e); out[2] = 0.5 + 0.3 * e; out[3] = 0.45 + 0.4 * Math.sin(px * 0.05 + 1) * Math.cos(pz * 0.07); }), meadow = new Meadow(win, F.cover, atlas, F.leaf, !!F.winter, 1.6); if (view !== 'arten' || q.has('gras')) scene.add(meadow.group);
const tall = Math.max(...ids.map(id => kind(id).height)); if (view === 'wiese') { cam.position.set(2, 1.7, 7); cam.lookAt(0, 0.4, -3); } else { cam.position.set(0, tall * 0.42 + 0.6, Math.max(total * 0.86, tall * 1.7)); cam.lookAt(0, tall * 0.42, 0); }
cam.updateMatrixWorld(); TICK.value = 0; const wash = q.has('wash') ? [{ x: 1, y: 2.2, z: 1, vx: 0, vz: -40, load: 1 }] : [];
for (let i = 0; i < 3; i++) { setWind(0.05, 1, 0.3, +(q.get('wind') ?? 7), 0.3); setWash(cam.position, wash); meadow.update(cam.position); for (const s of stands) s.update(cam.position); r.render(scene, cam); }
Object.assign(window, { info: { atlasMs: Math.round(t1 - t0), wachsenUndBackenMs: Math.round(t2 - t1), dreiecke: r.info.render.triangles, zaehlung: view === 'arten' ? null : meadow.census(cam) }, ready: true });
