import * as T from 'three/webgpu';
import { openRenderer } from '../../src/game/render/gpu';
import { PILOTS, PODS } from '../../src/game/data';
import { radianceMap } from '../../src/game/hdrAssets';
import { bakeHullVertexColors } from '../../src/game/podAssembly';
import { cockpitGeo } from '../../src/game/podCockpits';
import { podLayout } from '../../src/game/podLayouts';
import { sharedPodMaterials, skinMaterial, suitMaterial } from '../../src/game/podMaterials';
import { showroom } from '../../src/game/showroom';

// Generate each menu image from the real stock assembly with a fresh motion
// clock. Only the harness needs a capture surface; never load it in the game.
const stage = document.createElement('div');
stage.style.cssText = 'width:1496px;height:1056px';
document.body.style.margin = '0';
document.body.appendChild(stage);
const room = showroom(stage, true, 'capture', await openRenderer({ alpha: true, antialias: true }));
await room.start(() => { throw new Error('Factory renderer lost'); });

function factoryFrame(id: string) {
  const pod = PODS.find(p => p.id === id);
  if (!pod) throw new Error(`Unknown racer: ${id}`);
  room.show({ podId: id, colors: pod.colors });
  return room.capture();
}

Object.assign(window, { factoryFrame, factoryIds: PODS.map(p => p.id) });
window.addEventListener('pagehide', () => room.dispose(), { once: true });
factoryFrame('gpt01');
// ---- Portraits of the drivers for hangar and result list, made from the same model that sits in the cockpit (plan step 3J, point 5).
const SIZE = 448, faces = await openRenderer({ alpha: true, antialias: true });
faces.toneMapping = T.ACESFilmicToneMapping; faces.toneMappingExposure = 1.02; faces.setPixelRatio(1); faces.setSize(SIZE, SIZE, false); await faces.init();
const booth = new T.Scene(), lens = new T.PerspectiveCamera(21, 1, 0.1, 20), sitter = new T.Group(); booth.add(sitter);
const lamp = (color: string, power: number, x: number, y: number, z: number) => { const l = new T.DirectionalLight(color, power); l.position.set(x, y, z); booth.add(l); };
lamp('#ffe6cb', 3.3, -2.4, 2.6, 3); lamp('#a9c9ff', 1.1, 3, 0.6, 2); lamp('#9cc4ff', 3.6, 2.2, 2.4, -3); lamp('#ffb27a', 1.5, -3, 0.4, -2);
booth.environment = await radianceMap('hangar') ?? null; booth.environmentIntensity = 0.62;

/** Head and shoulders, framed by what the driver wears: horns, crests and veils stay inside the picture. */
function driverFrame(id: string) {
  const pod = PODS.find(p => p.id === id); if (!pod) throw new Error(`Unknown racer: ${id}`);
  const pilot = PILOTS.find(p => p.id === pod.pilotId)!, made = cockpitGeo(podLayout(pod), 56, pilot.head, 2), mats = sharedPodMaterials(1024) as Record<string, T.Material>; sitter.clear();
  const paint = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.05, clearcoat: 0.55, clearcoatRoughness: 0.2 }), neck = made.rig.neck.y - 0.13, box = new T.Box3(), v = new T.Vector3();
  for (const [key, source] of made.pilot) {
    const g = source.clone(); if (key === 'hull') bakeHullVertexColors(g, pod.colors[0], pod.colors[1], podLayout(pod).livery);
    const mesh = new T.Mesh(g, key === 'hull' ? paint : key === 'glow' ? new T.MeshBasicMaterial({ color: pod.colors[2] }) : key === 'suit' ? suitMaterial(pilot.color) : key === 'skin' ? skinMaterial(pilot.skin) : mats[key]); sitter.add(mesh);
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); if (v.y > neck && Math.abs(v.x) < 0.42 && v.z < made.rig.neck.z + 0.55) box.expandByPoint(v); }
  }
  const mid = box.getCenter(new T.Vector3()), size = box.getSize(new T.Vector3()), reach = Math.max(size.y * 1.06, Math.max(size.x, size.z * 0.8) * 0.98) / 2 / Math.tan(T.MathUtils.degToRad(lens.fov / 2)), yaw = -0.46, tip = 0.09;
  lens.position.set(mid.x + Math.sin(yaw) * Math.cos(tip) * reach, mid.y + Math.sin(tip) * reach, mid.z + Math.cos(yaw) * Math.cos(tip) * reach); lens.lookAt(mid); lens.updateMatrixWorld();
  faces.render(booth, lens); const picture = faces.domElement.toDataURL('image/png'); sitter.children.forEach(m => (m as T.Mesh).geometry.dispose()); return picture;
}
Object.assign(window, { driverFrame });
