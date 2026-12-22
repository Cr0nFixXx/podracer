import * as T from 'three/webgpu';
import { PostFX } from '../../src/game/post';
import { defaultProfile, PRESETS } from '../../src/game/settings';

// Same radiance on both sides of the depth discontinuity: only the solar
// effects can change the image when the sun peeks through the bridge.
const renderer = new T.WebGPURenderer({ forceWebGL: location.search.includes('webgl') });
await renderer.init();
const width = 400, height = 224;
renderer.setSize(width,height);
renderer.toneMapping = T.ACESFilmicToneMapping;
const scene = new T.Scene(), camera = new T.PerspectiveCamera(70, width/height, 0.8, 9500);
scene.background = new T.Color(0.13,0.12,0.11);
const slab = new T.Mesh(new T.BoxGeometry(7,4,1), new T.MeshBasicMaterial({ color: scene.background }));
slab.position.z = -18;
scene.add(slab);
const fx = new PostFX(renderer, scene, camera, {
  ...defaultProfile().gfx, ...PRESETS.medium, bloom: false, aa: 'none', motionBlur: false, cinematic: false, volumetrics: 0,
}, { flare: true });
fx.godRays!.uniforms.sunPos.value.set(0.5,0.5);
fx.godRays!.uniforms.intensity.value = 0.5;
fx.lens.flare.value = 1;
const canvas = document.createElement('canvas');
canvas.width = width; canvas.height = height;
const ctx = canvas.getContext('2d', {willReadFrequently:true})!;
const values: number[] = [];
for (let i=0; i<44; i++) {
  slab.position.x = i===7 || i===9 || i>=13 ? 10 : 0;
  fx.render(1/60);
  ctx.drawImage(renderer.domElement,0,0);
  const rgba = ctx.getImageData(0,0,width,height).data;
  let total = 0;
  for (let k=0; k<rgba.length; k+=4) total += 0.2126*rgba[k] + 0.7152*rgba[k+1] + 0.0722*rgba[k+2];
  values.push(total/(width*height));
  await new Promise(requestAnimationFrame);
}
const peak = Math.max(...values.slice(5).map((v,i) => Math.abs(v-values[i+4])));
const rise = values[43]-values[6];
const backend = 'isWebGPUBackend' in renderer.backend ? 'WebGPU' : 'WebGL2';
document.body.append(canvas, `${backend}: peak ${peak.toFixed(2)}, final rise ${rise.toFixed(2)}`);
Object.assign(window, { portalProbe: {backend, peak, rise, values} });
fx.dispose(); slab.geometry.dispose(); slab.material.dispose(); await renderer.dispose();
if (!(peak < 4 && rise > 16 && rise < 23)) throw new Error('Portal glare unstable or missing');