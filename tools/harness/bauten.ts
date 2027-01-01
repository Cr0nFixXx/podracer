// The start areas without a track: loads in seconds (plan step 2G).
//   bauten.html?world=desert&view=start|tempo|seite|box|rang|oben     window.ready is set when the picture stands
import * as THREE from 'three/webgpu';
import { openRenderer } from '../../src/game/render/gpu';
import { StartArea, STARTLIGHT } from '../../src/game/buildings';
import { setWind } from '../../src/game/flora/wind';

const q = new URLSearchParams(location.search), world = q.get('world') ?? 'desert', view = q.get('view') ?? 'start', W = innerWidth, H = innerHeight, HW = +(q.get('hw') ?? 17);
const r = await openRenderer({ antialias: true }); r.setSize(W, H); document.body.style.margin = '0'; document.body.appendChild(r.domElement); await r.init(); r.shadowMap.enabled = true; r.toneMapping = THREE.AgXToneMapping; r.toneMappingExposure = 1.2;
const LAND: Record<string, [string, string, string]> = { desert: ['#8fa9c4', '#b08a62', '#7a5c44'], ice: ['#a9b8c8', '#c9d4de', '#8fa6b8'], malastare: ['#8f8f6c', '#4a4832', '#34342a'], lava: ['#5a4038', '#2c2826', '#1d1a19'], jungle: ['#a9b9a4', '#3c4a2a', '#4a4030'], aquilaris: ['#9cc0d0', '#b9ab8c', '#7f8a86'], oovo: ['#0c0d12', '#5c5c5a', '#44464a'], crystal: ['#93a6c0', '#b4c2d0', '#7d8ea0'] };
const [sky, land, road] = LAND[world] ?? LAND.desert, scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(58, W / H, 0.2, 4000); scene.background = new THREE.Color(sky);
const env = new THREE.Scene(); { const g = new THREE.SphereGeometry(50, 32, 16), c = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < g.attributes.position.count; i++) { const y = g.attributes.position.getY(i) / 50; new THREE.Color(y > 0 ? sky : land).multiplyScalar(y > 0 ? 1.5 : 0.55).toArray(c, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); env.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide }))); }
scene.environment = new THREE.PMREMGenerator(r).fromScene(env, 0.05).texture;
const sun = new THREE.DirectionalLight('#fff1dc', 4.6); sun.position.set(-70, 80, -60); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); { const s = sun.shadow.camera; s.left = s.bottom = -95; s.right = s.top = 95; s.far = 320; } sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05; scene.add(sun);
const plane = (w: number, d: number, y: number, c: string) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: c, roughness: 0.95 })); m.position.y = y; m.receiveShadow = true; scene.add(m); }; plane(3000, 3000, -0.35, land); plane(HW * 2, 900, 0, road);
const t0 = performance.now(), a = new StartArea({ theme: world, hw: HW, x: 0, y: 0, z: 0, yaw: 0, heightAt: () => -0.35, finish: false, seed: 4711, geometry: 3, detail: 1.4 }); scene.add(a.group); const ms = Math.round(performance.now() - t0); STARTLIGHT.value = q.has('go') ? 1 : 0;
const V: Record<string, [number, number, number, number, number, number]> = { start: [4, 4.4, -46, 0, 11, 6], tempo: [-6, 3.4, -96, 0, 10, 0], seite: [-13, 7, -22, 26, 8, -6], box: [HW + 3.5, 2.6, -8, HW + 16, 2.2, -24], rang: [-HW + 4, 3, -28, HW + 34, 8, -42], oben: [-70, 62, -110, 6, 2, -12], ruecken: [6, 5, 52, 0, 11, 0], nah: [2, 9, -13, -3, 17.5, 0], fuss: [HW - 7, 2, -11, HW + 8, 9, 0] };
const v = V[view] ?? V.start; cam.position.set(v[0], v[1], v[2]); cam.lookAt(v[3], v[4], v[5]); cam.updateMatrixWorld(); if (q.has('fern')) a.update(new THREE.Vector3(0, 0, 900)); else a.update(cam.position);
for (let i = 0; i < 3; i++) { setWind(0.05, 1, 0.3, 8, 0.3); r.render(scene, cam); }
Object.assign(window, { info: { bauMs: ms, dreiecke: Math.round(a.triangles), gezeichnet: r.info.render.triangles, baeume: a.trees.length }, ready: true });
