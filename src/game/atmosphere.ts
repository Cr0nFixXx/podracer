import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import type { ThemeDef } from './data';
import { macroTexture } from './textures';
import type { SkyPhotos } from './render/skyPhotos';
import { isHot, mirage } from './render/hotLand';
import { uniform } from './render/shared';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { abs, cameraPosition, clamp, dot, exp, fog, max, min, mix, normalize, oneMinus, positionView, positionWorld, pow, smoothstep, step, texture, time, vec2, vec3 } = TSL;

/** Valley-haze strength per theme (0 = none, e.g. space) */
const HEIGHT_FOG: Record<string, number> = { desert: 0.32, mesa: 0.32, ice: 0.55, jungle: 0.2, malastare: 0.75, lava: 0.4, crystal: 0.5, aquilaris: 0.45, oovo: 0 };

/** Brightness of the haze against the sky at the horizon (next chain). */
export const HAZE_LEVEL = 0.74;
/** (smoke over the lava world takes light away instead of adding it, plan step 2N) */
export const hazeLevel = (themeId?: string): number => (themeId === 'lava' ? 0.47 : HAZE_LEVEL);
/** Haze per metre on the valley floor (what the height fog below integrates), for the lit air of the next chain. */
export const valleyHaze = (world: string, volFog: number) => (volFog * 2 + 1) * 0.00145 * (HEIGHT_FOG[world] ?? 0.4);

// Multipliers, not emissive colours: mist inherits the current light level.
const AEROSOL: Record<string, [number, number, number]> = {
  desert: [1.19,0.94,0.75], mesa: [1.28,0.89,0.68], ice: [0.84,1.04,1.2],
  jungle: [1.0,1.05,0.9], aquilaris: [0.74,1.07,1.24], malastare: [1.13,1.18,0.64],
  lava: [0.97,0.93,0.89], crystal: [0.88,1.02,1.15],
};

/**
 * Volumetric aerial perspective as a TSL fog node (scene.fogNode, WebGPU + WebGL2, no extra pass):
 *  - exp² distance haze,
 *  - C¹-smooth analytic HEIGHT fog integrated along the view ray: full valley density below `baseY` and exponential falloff above
 *    (`ρ(u) = 1` for `u ≤ 0`, `exp(-b·u)` for `u > 0`, antiderivative `F(u) = min(u,0) + (1 - exp(-b·max(u,0)))/b`).
 *    Unlike clamping `max(y - baseY, 0)` (which created a visible floating fog ceiling whenever diving downhill below `baseY`),
 *    descending into deep valleys, canyons or underwater approaches stays completely continuous without any mid-air layer!
 *  - drifting FOG BANKS: smoothly 3D-scrolled noise taps along the ray (explicit LOD → uniform-flow safe in WGSL),
 *  - forward (Mie) in-scattering towards the sun.
 */
export function applyAtmosphere(scene: THREE.Scene, theme: ThemeDef, density: number, baseY: number, sunDir: THREE.Vector3, volFog = 0.25, quality = 2, air?: SkyPhotos) {
  const fogCol = uniform(new THREE.Color(theme.fogColor)), sunCol = uniform(new THREE.Color(theme.sunColor)), vf = uniform(volFog);
  const dens = uniform(density), sd = uniform(sunDir.clone().normalize());
  const shelter = uniform(0);
  const hStr = HEIGHT_FOG[theme.id] ?? 0.4;
  const dist = positionView.length();
  const toFrag = positionWorld.sub(cameraPosition), rd = normalize(toFrag);
  const fd = oneMinus(exp(dens.mul(dist).pow(2).negate()));
  // The next chain knows the sky: the distance fades into the colour it has in that direction, warm towards the sun and blue away from it.
  // (A little darker than the sky behind it: a ridge must stand out from the air above it, also under the sun.)
  const far = air ? mix(fogCol, air.haze(rd), 0.82).mul(hazeLevel(theme.id)) : vec3(fogCol);
  let haze = far;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let factor: any = fd, fh: any = null, patches: any = null;
  const hOn = uniform(quality > 0 ? 1 : 0), bankOn = uniform(quality >= 2 ? 1 : 0);
  if (hStr > 0) {
    const a = vf.mul(2.0).add(1.0).mul(0.00145 * hStr), b = 0.022;
    const u0 = cameraPosition.y.sub(baseY), u1 = positionWorld.y.sub(baseY);
    // Exact C¹ antiderivative of piecewise ρ(u) = (u <= 0 ? 1 : exp(-b*u)): continuous value & slope across u = 0 (zero shelf!)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const F = (u: any) => min(u, 0.0).add(oneMinus(exp(max(u, 0.0).mul(-b))).div(b));
    const du = u1.sub(u0), duSafe = mix(min(du, -0.05), max(du, 0.05), step(0.0, du));
    const integralAvg = F(u1).sub(F(u0)).div(duSafe);
    // Exact L'Hôpital limit for near-horizontal rays (avoids 0/0 precision bands at any height, including u < 0)
    const uMid = u0.add(u1).mul(0.5);
    const localRho = exp(max(uMid, 0.0).mul(-b));
    const rhoAvg = clamp(mix(localRho, integralAvg, smoothstep(0.04, 0.35, abs(du))), 0.0, 1.0).mul(a);
    const m = macroTexture(); const drift = vec2(time.mul(0.0052), time.mul(0.0031));
    const pA = cameraPosition.xz.add(toFrag.xz.mul(0.5)), pB = cameraPosition.xz.add(toFrag.xz.mul(0.86));
    const low = texture(m, pA.mul(0.0011).add(drift)).level(0);
    const high = texture(m, pB.mul(0.0027).sub(drift.mul(1.7))).level(0);
    const n = low.r.mul(0.62).add(high.g.mul(0.38)); patches = low.g.mul(0.6).add(high.r.mul(0.4));
    // Soften fog-bank contrast slightly at close range so banks never read as a sharp overhead curtain on steep descents
    const bankFade = smoothstep(25.0, 180.0, dist);
    const bank = mix(1.0, clamp(n.sub(0.5).mul(vf.mul(0.48).add(0.3).mul(2.0)).mul(bankFade).add(1.0), 0.32, 1.95), bankOn);
    // The two ray samples also locate wind-sheared wisps in low ground. Their
    // altitude follows world space, not the cockpit or the current view.
    const height = u0.add(du.mul(0.68)).sub(low.g.mul(34)).sub(8);
    const layer = exp(height.mul(height).mul(-0.00165));
    const veil = smoothstep(0.376,0.743,low.b.mul(0.56).add(high.r.mul(0.44)))
      .mul(layer).mul(bankFade).mul(bankOn).mul(oneMinus(smoothstep(390,1050,dist)));
    fh = oneMinus(exp(rhoAvg.mul(dist).mul(bank.add(veil.mul(0.84))).negate())).mul(hOn);
    const tint = AEROSOL[theme.id] ?? [1,1,1];
    haze = far.mul(mix(vec3(1),vec3(...tint),veil.mul(0.81).add(bankFade.mul(0.17).mul(hOn))));
    factor = clamp(fd.add(fh.mul(oneMinus(fd))), 0.0, 1.0);
  }
  const mu = max(dot(rd, sd), 0.0);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let sunAmt: any = pow(mu, 8.0).mul(0.3);
  if (fh) sunAmt = sunAmt.add(pow(mu, 40.0).mul(fh).mul(vf.mul(0.25).add(0.2)));
  // The outdoor height fog can be far below a mountain tunnel. Suspend a
  // short, softly lit dust layer in the vault; never fog the cockpit or sky.
  const indoor = shelter.mul(hOn);
  const dust = smoothstep(4, 135, dist).mul(indoor).mul(vf.mul(0.13).add(0.19));
  const shaft = clamp(sunAmt, 0.0, 0.62).mul(oneMinus(indoor.mul(0.88)));
  const outdoor = air ? haze : mix(haze, sunCol.mul(1.1), shaft); // (there the sun in the air is marched through the shadow boxes: airVolume.ts)
  const reflected = mix(fogCol.mul(0.22), vec3(0.118,0.141,0.17), 0.55);
  const weight = factor.add(dust.mul(oneMinus(factor)));
  const tint = mix(outdoor, reflected, dust.div(max(weight, 0.0001)));
  // Tatooine: hot level ground far ahead mirrors the air above the horizon (plan step 2K). It rides on the haze, so every ground has it.
  const mirror = air && patches && isHot(theme.id) ? mirage(air.haze(rd), patches) : null, all = mirror ? weight.add(mirror.lake.mul(oneMinus(weight))) : weight;
  (scene as unknown as { fogNode: unknown }).fogNode = fog(mirror ? mix(tint, mirror.colour, mirror.lake) : tint, all);
  return { color: fogCol, sunColor: sunCol, density: dens, volFog: vf, sunDir: sd, hOn, bankOn, shelter } as { shelter: { value: number }; hOn: { value: number }; bankOn: { value: number }; color: { value: THREE.Color }; sunColor: { value: THREE.Color }; density: { value: number }; volFog: { value: number }; sunDir: { value: THREE.Vector3 } };
}
