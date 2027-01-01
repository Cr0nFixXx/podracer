import { openRenderer } from '../../src/game/render/gpu';
import * as T from 'three/webgpu';
import { EngineSmoke } from '../../src/game/failure';
import { Particles } from '../../src/game/particles';

// A fixed side camera with no other particles, dust or moving background.
// Measure the actual image: evenly spaced births alone do not ensure that
// adjacent billows still overlap after perspective and the near-camera cap.
const width = 940, height = 288;
const renderer = await openRenderer({ alpha: false });
await renderer.init();
renderer.setSize(width, height);
renderer.toneMapping = T.ACESFilmicToneMapping;
const camera = new T.PerspectiveCamera(42, width / height, 0.3, 260);
camera.position.set(21, 4, -18);
camera.lookAt(0, 0, -18);
const scene = new T.Scene();
const motor = new T.Mesh(new T.CylinderGeometry(0.85, 1.08, 4.2, 20).rotateX(Math.PI / 2),
  new T.MeshBasicMaterial({ color: 0x7e2a12 }));
motor.position.z = 2.1;
scene.add(motor);

function sample(detail: number, amount: number, dark: boolean, speed: number, fps: number) {
  const smoke = new EngineSmoke(), fx = new Particles(amount, 0, detail);
  const dt = 1 / fps, velocity = new T.Vector3(0, 0, speed), point = new T.Vector3(), aft = new T.Vector3(0, 0, -1);
  scene.background = new T.Color(dark ? 0x202940 : 0xeab987);
  fx.setLight(new T.Vector3(0.21, 1, -0.6).normalize(), 1);
  scene.add(fx.group);
  const random = Math.random;
  let seed = 213;
  try {
    Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
    for (let i = 1; i <= 2 * fps; i++) {
      point.z = (i - 2 * fps) * dt * speed;
      smoke.step(16, false, dt);
      fx.engineTrail(point, aft, velocity, smoke, smoke.count(dt, speed, amount), dt, 1, true, dark ? 1 : 0);
      fx.update(dt, camera.position, i * dt);
    }
  } finally { Math.random = random; }
  fx.alpha.fullUpload();
  renderer.render(scene, camera);
  const image = document.createElement('canvas');
  image.width = width; image.height = height;
  const ctx = image.getContext('2d')!;
  ctx.drawImage(renderer.domElement, 0, 0);
  const pixels = ctx.getImageData(0, 0, width, height).data;
  const count = fx.alpha.live;
  scene.remove(fx.group); fx.dispose();

  let gap = 0, longest = 0, visible = 0;
  for (let x = 200; x < 780; x++) {
    let contrast = 0;
    for (let y = 28; y < 186; y++) contrast = Math.max(contrast, Math.abs(pixels[4 * (y * width + x) + 1] - pixels[1]));
    if (contrast >= 12) { visible++; gap = 0; }
    else longest = Math.max(longest, ++gap);
  }
  const label = document.createElement('p');
  label.textContent = `Detail ${detail}, ${speed} m/s, ${fps} Hz: ${visible}/580, L\u00fccke max. ${longest} px`;
  document.body.append(label, image);
  return { detail, amount, dark, speed, fps, count, visible, longest };
}

const rows = [sample(1, 1, false, 118, 60), sample(0, 0.35, false, 118, 60),
  sample(2, 1.5, true, 135, 30), sample(1, 0.6, true, 105, 120), sample(1, 1, true, 118, 60)];
const backend = 'isWebGPUBackend' in renderer.backend ? 'WebGPU' : 'WebGL2';
Object.assign(window, { smokeProbe: { backend, rows } });
motor.geometry.dispose(); motor.material.dispose();
await renderer.dispose();
if (rows.some(r => r.visible < 515 || r.longest > 30)) throw new Error('Visible gaps in the engine trail');