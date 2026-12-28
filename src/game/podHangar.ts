// The floor of the hangar (plan step 3N): ground concrete in slabs, a worn parking bay, and a blurred mirror image of the racer that gets stronger
// towards the horizon. It turns with the racer, so dragging feels like walking round it. One extra pass, only where a real graphics card draws.
import * as T from 'three/webgpu';
import * as TSL from 'three/tsl';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
const { abs, cameraPosition, float, fract, fwidth, length, max, min, mix, mx_noise_float, normalize, positionLocal, positionWorld, pow, reflector, smoothstep, step, textureBicubicLevel, vec2, vec3 } = TSL as unknown as Record<string, N>;

// (The mirror takes as many samples as the canvas: the jets are drawn in both pictures, and WebGPU ties a material that reads the depth to that number.)
/** radius of the lit part, edge of a slab, half width and half length of the bay (m) */
const REACH = 17, SLAB = 2.6, BAY_X = 6.3, BAY_Z = 9.6;

export function showroomFloor() {
  const mirror = reflector({ resolutionScale: 0.5, generateMipmaps: true, bounces: false, samples: 4 }), geometry = new T.CircleGeometry(REACH, 64).rotateX(-Math.PI / 2);
  const m = new T.MeshStandardNodeMaterial({ transparent: true, metalness: 0, depthWrite: false }), p: N = positionLocal.xz, noise = (scale: number, at = 0): N => mx_noise_float(vec3(p.mul(scale), at)).mul(0.5).add(0.5);
  const broad = noise(0.34), fine = noise(2.7, 3), grit = noise(19, 7);
  // joints between the slabs, no thinner than a pixel, chipped here and there
  const cell = abs(fract(p.div(SLAB)).sub(0.5)).mul(SLAB), w = max(fwidth(p.x), fwidth(p.y)).mul(0.8), joint = smoothstep(float(0.012).add(w), 0.004, float(SLAB / 2).sub(max(cell.x, cell.y)).sub(fine.mul(0.006)));
  // the painted bay: an outline with cut corners, most of it walked off
  const q = abs(p), corner = q.x.div(1).add(q.y).sub(BAY_X + BAY_Z - 1.5), edge = max(max(q.x.sub(BAY_X), q.y.sub(BAY_Z)), corner.mul(0.7071)), line = smoothstep(float(0.075).add(w), 0.06, abs(edge)), gap = step(1.15, abs(q.y.sub(3.1))), worn = smoothstep(0.34, 0.62, fine.mul(0.62).add(grit.mul(0.26)).add(broad.mul(0.2)));
  const paint = line.mul(gap).mul(worn).mul(0.8);
  // oil has soaked in below the engines, tyres and boots have polished the rest
  const oil = smoothstep(0.62, 0.8, noise(0.9, 11)).mul(smoothstep(6, 2.4, length(p.sub(vec2(0, 2.2))))).mul(0.55), gloss = smoothstep(0.25, 0.75, broad.mul(0.7).add(fine.mul(0.3))).add(oil).min(1);
  const stone = mix(vec3(0.026, 0.0235, 0.0215), vec3(0.052, 0.048, 0.044), broad.mul(0.6).add(grit.mul(0.4)));
  m.colorNode = mix(mix(stone.mul(oil.mul(0.6).oneMinus()), vec3(0.42, 0.235, 0.05), paint), vec3(0.012), joint.mul(0.85));
  m.roughnessNode = mix(float(0.74), float(0.36), gloss).add(paint.mul(0.12));
  // mirror image: blurred by the roughness of the spot, stronger at a flat angle, none in the joints
  const view = normalize(cameraPosition.sub(positionWorld)), fresnel = pow(max(0, view.y).oneMinus(), 4).mul(1.25).add(0.14), blur = mix(float(2.9), float(0.7), gloss).add(grit.sub(0.5).mul(0.7));
  m.emissiveNode = textureBicubicLevel(mirror, blur).rgb.min(6).mul(fresnel).mul(mix(float(0.55), float(1), gloss)).mul(joint.oneMinus()).mul(paint.mul(0.55).oneMinus());
  m.opacityNode = smoothstep(REACH * 0.97, REACH * 0.3, length(p)).mul(min(float(1), max(0, view.y).mul(9)));
  const mesh = new T.Mesh(geometry, m); mesh.receiveShadow = true; mesh.renderOrder = -2; mesh.name = 'Hallenboden';
  mirror.target.rotateX(-Math.PI / 2); mesh.add(mirror.target);
  return { mesh, dispose() { geometry.dispose(); m.dispose(); mirror.dispose?.(); } };
}
