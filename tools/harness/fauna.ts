// Every animal and machine side by side, without a track: loads in seconds (plan step 2J).
//   fauna.html?view=gross|klein|luft|maschinen     window.ready is set when the picture stands
import * as THREE from 'three/webgpu';
import * as F from '../../src/game/fauna';

const q = new URLSearchParams(location.search), view = q.get('view') ?? 'gross', W = innerWidth, H = innerHeight;
const r = new THREE.WebGPURenderer({ antialias: true }); r.setSize(W, H); document.body.style.margin = '0'; document.body.appendChild(r.domElement); await r.init(); r.shadowMap.enabled = true; r.toneMapping = THREE.AgXToneMapping; r.toneMappingExposure = 1.3;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(34, W / H, 0.05, 900), sun = new THREE.DirectionalLight('#fff0d8', 4.6); scene.background = new THREE.Color('#9fb0be'); scene.add(new THREE.HemisphereLight('#c8d8ea', '#6a5c48', 1.5)); sun.position.set(30, 46, 34); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); { const s = sun.shadow.camera; s.left = s.bottom = -40; s.right = s.top = 40; s.far = 160; } sun.shadow.normalBias = 0.02; scene.add(sun);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(600, 600).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#8a7a66', roughness: 1 })); ground.receiveShadow = true; scene.add(ground);
const sets: Record<string, [() => THREE.BufferGeometry, number, number][]> = { // model, width it needs, height over the ground
  gross: [[() => F.dromak(), 5, 0], [() => F.dromak('#8a5a44', '#c79a3c'), 5, 0], [F.firnhorn, 4.4, 0], [F.moosruecken, 13, 0]],
  klein: [[F.glaslaeufer, 1.1, 0], [F.roehrenkrabbe, 1.2, 0], [F.glutfloh, 0.8, 0]],
  luft: [[F.schneelerche, 2, 1.6], [() => F.thermiksegler('#4a3a30', '#c08a52'), 4, 1.6], [F.blattgleiter, 2.4, 1.6], [F.kuestensegler, 2.8, 1.6], [F.dunstfalter, 2.4, 1.6], [F.reifmotte, 1.6, 1.6], [F.segelrochen, 4.4, 1.6], [F.gasblase, 3, 3.6], [F.laternenqualle, 2, 2.2]],
  maschinen: [[F.walzenmuehle, 34, 0], [F.lastgleiter, 5, 0]],
};
const list = sets[view], total = list.reduce((a, l) => a + l[1], 0); let x = -total / 2; const info: Record<string, number> = {};
list.forEach(([f, w, y], i) => { const g = f(), m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.FrontSide })); m.position.set(x + w / 2, y, 0); m.rotation.y = view === 'luft' ? 0.5 : 0.95; if (view === 'luft') m.rotation.x = 0.5; m.castShadow = m.receiveShadow = true; scene.add(m); x += w; info[`${i}`] = g.attributes.position.count / 3; });
const high = view === 'gross' ? 3.6 : view === 'klein' ? 0.16 : view === 'luft' ? 2.1 : 9; cam.position.set(0, high * 1.25 + total * 0.05, total * (view === 'luft' ? 0.92 : 0.98) + (view === 'klein' ? 0.4 : 0)); cam.lookAt(0, high * 0.85, 0); cam.updateMatrixWorld();
for (let i = 0; i < 3; i++) r.render(scene, cam);
Object.assign(window, { info, ready: true });
