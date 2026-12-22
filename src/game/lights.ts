// ===== Pod headlights, flush navigation markers & volumetric beams (2026-12-21) =====
// Replaces the old floating IcosahedronGeometry white/coloured spheres with:
//  - FrontSide multi-optic projector lenses (1 / 2 / 4 cells, round or rounded-rect) recessed inside each pod's 3D housing
//  - Subtle forward-only photographic projector glint/halo (invisible from the side/rear, fades near the camera)
//  - Compact instanced 3D fallback housing for low-LOD (seg < 20 / far) rivals that omit the merged housing
//  - Sleek flush pill-shaped port (red) / starboard (green) navigation-marker lenses
//  - Soft, aperture-matched, per-pod-tinted volumetric headlight beams (1 instanced draw for all pods)
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const {
  abs, clamp, dot, exp, float, fract, instancedBufferAttribute, length, max, min, mix,
  normalView, oneMinus, positionView, positionViewDirection, pow, smoothstep, step, uniform, uv, vec2, vec3,
} = TSL;

/** Two fixed forward lamps, then the starboard (green) and port (red) markers. No floating mast light. */
export const runningLights = [
  new THREE.Color(2.4, 2.6, 3.1), new THREE.Color(2.4, 2.6, 3.1),
  new THREE.Color(0.25, 2.6, 0.5), new THREE.Color(2.8, 0.22, 0.16),
];

/** Instanced real headlight optics + flush nav markers + low-LOD fallback housings (4 tiny draws total, 0 when off). */
export function makeHeadlightRig(podCount: number) {
  const nHead = Math.max(1, podCount * 2);
  const strength = uniform(0);

  // Per-headlight optic attribute: (opticsCount 1|2|4, shape 0=round|1=rect, level 0..1.2, unused)
  const aOptic = new THREE.InstancedBufferAttribute(new Float32Array(nHead * 4), 4);
  aOptic.setUsage(THREE.DynamicDrawUsage);
  // Per-headlight linear HDR colour (also shared conceptually with beams & halos)
  const aColor = new THREE.InstancedBufferAttribute(new Float32Array(nHead * 3), 3);
  aColor.setUsage(THREE.DynamicDrawUsage);
  for (let i = 0; i < nHead; i++) {
    aOptic.setXYZW(i, 1, 0, 1, 0);
    aColor.setXYZ(i, runningLights[0].r, runningLights[0].g, runningLights[0].b);
  }

  // 1. Recessed FrontSide projector lens (strictly forward-facing: invisible from behind the housing!)
  const lensGeo = new THREE.PlaneGeometry(1, 1);
  const lensMat = new THREE.MeshBasicNodeMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    side: THREE.FrontSide, fog: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
  });
  {
    const opt = instancedBufferAttribute(aOptic);
    const col = instancedBufferAttribute(aColor);
    const p = uv().mul(2).sub(1); // -1..1 across aperture
    const cells = max(float(1), opt.x);
    // Split horizontally into 1, 2 or 4 crisp projector cells with narrow dark bezel gaps between them
    const cx = fract(uv().x.mul(cells)).mul(2).sub(1);
    const cy = p.y;
    const roundD = length(vec2(cx, cy));
    // Rounded-rectangle SDF for caged floodlights, LED bars and interceptor slits
    const q = abs(vec2(cx, cy)).sub(vec2(0.66, 0.58));
    const rectD = length(max(q, vec2(0))).add(min(max(q.x, q.y), 0)).div(0.28).add(0.62);
    const d = mix(roundD, rectD, opt.y);
    const mask = oneMinus(smoothstep(0.76, 0.96, d));
    const core = oneMinus(smoothstep(0.0, 0.58, d));
    const ring = smoothstep(0.50, 0.68, d).mul(oneMinus(smoothstep(0.72, 0.88, d))).mul(0.55); // Fresnel reflector rim
    const outerClip = oneMinus(smoothstep(0.92, 1.0, max(abs(p.x), abs(p.y))));
    const ndv = clamp(dot(normalView, positionViewDirection), 0, 1);
    const ang = smoothstep(0.02, 0.35, ndv);
    const lvl = opt.z.mul(strength);
    const hot = mix(col.mul(0.72), vec3(1.15, 1.16, 1.2).mul(col.mul(0.45).add(0.65)), core.mul(0.85).add(ring.mul(0.3)));
    lensMat.colorNode = clamp(hot.mul(core.mul(0.95).add(ring).add(0.38)), vec3(0), vec3(3.2));
    lensMat.opacityNode = clamp(mask.mul(outerClip).mul(ang).mul(lvl), 0, 1);
  }
  const lenses = new THREE.InstancedMesh(lensGeo, lensMat, nHead);
  lenses.name = 'headlightLenses'; lenses.frustumCulled = false; lenses.renderOrder = 4;
  lenses.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

  // 2. Subtle forward-only optical glint/corona (only when looking straight into the lamp, never a side/rear ball!)
  const haloGeo = new THREE.PlaneGeometry(1, 1);
  const haloMat = new THREE.MeshBasicNodeMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.FrontSide, fog: false,
  });
  {
    const opt = instancedBufferAttribute(aOptic);
    const col = instancedBufferAttribute(aColor);
    const p = uv().mul(2).sub(1);
    const r2 = dot(p, p);
    const glow = exp(r2.mul(-7.2)).mul(oneMinus(smoothstep(0.65, 1.0, r2)));
    const streak = exp(abs(p.y).mul(-14.0)).mul(exp(abs(p.x).mul(-3.2))).mul(0.28).mul(oneMinus(smoothstep(0.75, 1.0, abs(p.x))));
    const ndv = clamp(dot(normalView, positionViewDirection), 0, 1);
    const vz = positionView.z.negate();
    const nearFade = smoothstep(2.0, 6.0, vz);
    haloMat.colorNode = clamp(col.mul(0.55), vec3(0), vec3(1.6));
    haloMat.opacityNode = clamp(glow.add(streak).mul(pow(ndv, 3.2)).mul(nearFade).mul(opt.z).mul(strength).mul(0.42), 0, 0.55);
  }
  const halos = new THREE.InstancedMesh(haloGeo, haloMat, nHead);
  halos.name = 'headlightHalos'; halos.frustumCulled = false; halos.renderOrder = 5;
  halos.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

  // 3. Compact dark-metal fallback housing for seg < 20 / far-LOD rivals (0-scaled on pods with merged 3D housings)
  const houseGeo = new THREE.BoxGeometry(1.18, 1.24, 1.0);
  houseGeo.translate(0, 0, -0.52);
  const houseMat = new THREE.MeshStandardMaterial({ color: '#242830', metalness: 0.82, roughness: 0.48 });
  const housings = new THREE.InstancedMesh(houseGeo, houseMat, nHead);
  housings.name = 'headlightHousingsLite'; housings.frustumCulled = false;
  housings.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

  // 4. Sleek flush pill-shaped port/starboard navigation-marker lenses (replaces 36 cm floating spheres!)
  const markGeo = new THREE.CapsuleGeometry(0.02, 0.11, 2, 6);
  markGeo.rotateX(Math.PI / 2);
  markGeo.scale(1.0, 0.55, 1.0); // low-profile flush strip lying along the engine skin (+Y = outward, +Z = fore-aft)
  const markMat = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
  const markers = new THREE.InstancedMesh(markGeo, markMat, nHead);
  markers.name = 'navMarkers'; markers.frustumCulled = false;
  markers.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  for (let i = 0; i < nHead; i++) markers.setColorAt(i, runningLights[2 + (i % 2)]);

  const group = new THREE.Group();
  group.name = 'podLightRig';
  group.add(housings, lenses, halos, markers);

  // Start hidden until updateLights places matrices
  const zero = new THREE.Matrix4().makeScale(0, 0, 0);
  for (let i = 0; i < nHead; i++) {
    lenses.setMatrixAt(i, zero); halos.setMatrixAt(i, zero);
    housings.setMatrixAt(i, zero); markers.setMatrixAt(i, zero);
  }
  lenses.visible = halos.visible = markers.visible = housings.visible = false;

  return {
    group, lenses, halos, housings, markers, aOptic, aColor,
    strength: strength as { value: number },
    dispose() {
      lensGeo.dispose(); lensMat.dispose();
      haloGeo.dispose(); haloMat.dispose();
      houseGeo.dispose(); houseMat.dispose();
      markGeo.dispose(); markMat.dispose();
    },
  };
}

/** Soft volumetric headlight cone: narrow at the lens (z = 0), 32 m long along +Z. Additive, smoothly faded in
 *  just past the bezel (no hard ring), faded along the beam, towards its silhouette, AND close to the camera
 *  (so looking back into your own headlights in rear view stays crisp without white-out). */
export function makeBeams(count: number) {
  const n = Math.max(1, count);
  const geo = new THREE.CylinderGeometry(0.11, 3.1, 32, 16, 1, true);
  geo.rotateX(-Math.PI / 2); geo.translate(0, 0, 16);
  const strength = uniform(0);
  const aTint = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); // rgb + per-beam level
  aTint.setUsage(THREE.DynamicDrawUsage);
  for (let i = 0; i < n; i++) aTint.setXYZW(i, 0.78, 0.87, 1.0, 1.0);
  const mat = new THREE.MeshBasicNodeMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
  });
  mat.forceSinglePass = true;
  const tint = instancedBufferAttribute(aTint);
  const facing = abs(dot(normalView, positionViewDirection)); // 1 = broadside, 0 = silhouette edge
  const y = uv().y; // 1 = lens (z = 0), 0 = far end (z = 32)
  const bezelIn = oneMinus(smoothstep(0.955, 1.0, y));
  const vz = positionView.z.negate();
  const camFade = smoothstep(1.8, 7.0, vz);
  const along = pow(y, 1.95).mul(bezelIn);
  mat.colorNode = tint.rgb;
  mat.opacityNode = along.mul(pow(facing, 1.85)).mul(camFade).mul(tint.w).mul(strength).mul(0.068).mul(step(0.001, strength));
  const mesh = new THREE.InstancedMesh(geo, mat, n);
  mesh.name = 'headlightBeams'; mesh.frustumCulled = false; mesh.renderOrder = 4;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  return {
    mesh, aTint, strength: strength as { value: number },
    dispose() { geo.dispose(); mat.dispose(); },
  };
}
