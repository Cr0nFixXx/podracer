import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import type { ThemeDef } from './data';
import { DS, type Path } from './trackBuilder';
import { macroTexture } from './textures';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { abs, cameraPosition, clamp, dot, exp, float, fog, max, min, mix, normalize, oneMinus, positionView, positionWorld, pow, smoothstep, step, texture, time, uniform, vec2, vec3 } = TSL;

/** Valley-haze strength per theme (subtle low industrial/regolith smog on Oovo IV for moody depth) */
const HEIGHT_FOG: Record<string, number> = { desert: 0.34, mesa: 0.36, ice: 0.56, jungle: 0.68, malastare: 0.78, lava: 0.6, crystal: 0.54, aquilaris: 0.46, oovo: 0.14 };

// Multipliers, not emissive colours: mist inherits the current light level.
const AEROSOL: Record<string, [number, number, number]> = {
  desert: [1.2,0.94,0.74], mesa: [1.3,0.88,0.66], ice: [0.83,1.05,1.22],
  jungle: [0.78,1.14,1.02], aquilaris: [0.74,1.07,1.24], malastare: [1.13,1.18,0.64],
  lava: [1.44,0.69,0.44], crystal: [1.14,0.84,1.36], oovo: [0.76,0.96,1.28],
};

export interface TunnelFogSpec {
  /** Shaded, slightly lamp-tinted interior haze colour (sRGB hex). */
  color: string;
  /** Linear-exponential extinction per metre inside the tunnel (before `volFog` modulation). */
  density: number;
  /** Optional warm sodium-lamp tint for excavated mines (`tun === 3`). */
  mineColor?: string;
}

/** Per-world enclosed tunnel & cave atmospheric haze (2026-12-21).
 *  Exterior `exp²` fog is < 1 % at 100–200 m on high draw distances, making tunnels look airless.
 *  This layer integrates only over the in-tunnel ray segment `min(dist, tunnelSpan)` so exiting a
 *  portal tapers continuously to 0 with zero pop, zero flash, and zero extra texture bindings. */
export const TUNNEL_FOG: Record<string, TunnelFogSpec> = {
  desert:    { color: '#6b533d', density: 0.0038 },
  mesa:      { color: '#6e4b38', density: 0.0038 },
  ice:       { color: '#4f6d88', density: 0.0042 },
  lava:      { color: '#5c2a1a', density: 0.0046 },
  jungle:    { color: '#395749', density: 0.0044 },
  aquilaris: { color: '#355f70', density: 0.0032 },
  oovo:      { color: '#2b394e', density: 0.0040, mineColor: '#574129' },
  crystal:   { color: '#4e3a6b', density: 0.0040 },
  malastare: { color: '#4a5232', density: 0.0048 },
};

export function tunnelFogSpec(themeId: string): TunnelFogSpec {
  return TUNNEL_FOG[themeId] ?? TUNNEL_FOG.desert;
}

export interface TunnelProbe {
  inside: boolean;
  /** Distance (m) to the nearest portal (entry or exit). */
  depth: number;
  /** Distance (m) from the camera to the portal along `lookSign` (capped at `maxScan * DS`). */
  spanAhead: number;
  /** Distance (m) from the camera to the portal behind `lookSign`. */
  spanBehind: number;
  /** Smooth 0..1 interior fog strength (0 outside, 0 under arches, reduced in glass sea tubes). */
  fogAmt: number;
  /** Smooth 0..1 volumetric sun-shaft portal-mouth weight (0 under arches & tapers to 0 before the exit!). */
  mouth: number;
  /** 1 inside a cave/mine (`tun === 3`), 0 otherwise. */
  mine: number;
  /** Sample `tun` kind (0 outside, 1 std, 2 glass sea tube, 3 cave/mine, 4 underpass). */
  tun: number;
}

const sstep = (e0: number, e1: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

const OUT_PROBE: TunnelProbe = { inside: false, depth: 0, spanAhead: 0, spanBehind: 0, fogAmt: 0, mouth: 0, mine: 0, tun: 0 };

/** Pure, allocation-light probe of how deep a camera sits inside a real roofed tunnel/cave (never triggered by arches). */
export function probeTunnel(path: Path, camIdx: number, camY: number, upper: boolean, lookSign: 1 | -1 = 1, maxScan = 220): TunnelProbe {
  const S = path.samples, n = S.length;
  if (upper || !n) return OUT_PROBE;
  const i0 = path.closed ? ((camIdx % n) + n) % n : Math.max(0, Math.min(n - 1, camIdx));
  const s = S[i0];
  if (!s || !(s.roof > 0) || camY > s.y + s.ramp + s.roof + 2.5) return OUT_PROBE;
  const scan = (dir: number) => {
    let k = 1;
    while (k <= maxScan) {
      const j = i0 + dir * k;
      if (!path.closed && (j < 0 || j >= n)) break;
      const q = S[path.closed ? ((j % n) + n) % n : j];
      if (!q || !(q.roof > 0)) break;
      k++;
    }
    return (k - 0.5) * DS;
  };
  const spanAhead = scan(lookSign);
  const spanBehind = scan(-lookSign);
  const depth = Math.min(spanAhead, spanBehind);
  const tun = s.tun ?? 1;
  const glass = tun === 2;
  const fogAmt = sstep(0, 26, depth) * (glass ? 0.35 : 1);
  // Tapers cleanly to 0 between 48 m and 6 m before the exit so exiting into bright daylight never flashes!
  const mouth = glass ? 0 : sstep(6, 48, spanAhead) * sstep(2, 20, spanBehind);
  return { inside: true, depth, spanAhead, spanBehind, fogAmt, mouth, mine: tun === 3 ? 1 : 0, tun };
}

/** Nearest sample index to `(x, z)` within `±radius` of `hintIdx` (zero allocations). */
export function nearestSampleAround(path: Path, hintIdx: number, x: number, z: number, radius = 22): number {
  const S = path.samples, n = S.length;
  if (!n) return 0;
  let best = path.closed ? ((hintIdx % n) + n) % n : Math.max(0, Math.min(n - 1, hintIdx));
  let bd = Infinity;
  for (let k = -radius; k <= radius; k++) {
    const j = hintIdx + k;
    if (!path.closed && (j < 0 || j >= n)) continue;
    const idx = path.closed ? ((j % n) + n) % n : j;
    const s = S[idx], dx = s.x - x, dz = s.z - z, d2 = dx * dx + dz * dz;
    if (d2 < bd) { bd = d2; best = idx; }
  }
  return best;
}

/**
 * Volumetric aerial perspective + portal-continuous tunnel haze as a TSL fog node (scene.fogNode, WebGPU + WebGL2,
 * no extra pass and no extra texture bindings beyond the single shared `macroTexture()`):
 *  - exp² distance haze,
 *  - C¹-smooth analytic HEIGHT fog integrated along the view ray,
 *  - drifting FOG BANKS (explicit LOD → uniform-flow safe in WGSL),
 *  - forward (Mie) in-scattering towards the sun (damped on rays ending inside a tunnel),
 *  - enclosed TUNNEL/CAVE haze integrated over `min(dist, tunnelSpan)` and composed analytically in front of exterior fog.
 */
export function applyAtmosphere(scene: THREE.Scene, theme: ThemeDef, density: number, baseY: number, sunDir: THREE.Vector3, volFog = 0.25, quality = 2) {
  const fogCol = uniform(new THREE.Color(theme.fogColor)), sunCol = uniform(new THREE.Color(theme.sunColor)), vf = uniform(volFog);
  const dens = uniform(density), sd = uniform(sunDir.clone().normalize());
  const tfSpec = tunnelFogSpec(theme.id);
  const tunnel = uniform(0), tunnelSpan = uniform(0), tunnelColor = uniform(new THREE.Color(tfSpec.color));
  const hStr = HEIGHT_FOG[theme.id] ?? 0.4;
  const dist = positionView.length();
  const toFrag = positionWorld.sub(cameraPosition), rd = normalize(toFrag);
  const fd = oneMinus(exp(dens.mul(dist).pow(2).negate()));
  let haze = vec3(fogCol);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let factor: any = fd, fh: any = null, wispN: any = float(0.5);
  const hOn = uniform(quality > 0 ? 1 : 0), bankOn = uniform(quality >= 2 ? 1 : 0);
  if (hStr > 0) {
    const a = vf.mul(2.0).add(1.0).mul(0.00145 * hStr), b = 0.022;
    const u0 = cameraPosition.y.sub(baseY), u1 = positionWorld.y.sub(baseY);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const F = (u: any) => min(u, 0.0).add(oneMinus(exp(max(u, 0.0).mul(-b))).div(b));
    const du = u1.sub(u0), duSafe = mix(min(du, -0.05), max(du, 0.05), step(0.0, du));
    const integralAvg = F(u1).sub(F(u0)).div(duSafe);
    const uMid = u0.add(u1).mul(0.5);
    const localRho = exp(max(uMid, 0.0).mul(-b));
    const rhoAvg = clamp(mix(localRho, integralAvg, smoothstep(0.04, 0.35, abs(du))), 0.0, 1.0).mul(a);
    const m = macroTexture(); const drift = vec2(time.mul(0.0052), time.mul(0.0031));
    const pA = cameraPosition.xz.add(toFrag.xz.mul(0.5)), pB = cameraPosition.xz.add(toFrag.xz.mul(0.86));
    const low = texture(m, pA.mul(0.0011).add(drift)).level(0);
    const high = texture(m, pB.mul(0.0027).sub(drift.mul(1.7))).level(0);
    const n = low.r.mul(0.62).add(high.g.mul(0.38));
    wispN = n;
    const bankFade = smoothstep(25.0, 180.0, dist);
    const bank = mix(1.0, clamp(n.sub(0.5).mul(vf.mul(0.48).add(0.3).mul(2.0)).mul(bankFade).add(1.0), 0.32, 1.95), bankOn);
    const height = u0.add(du.mul(0.68)).sub(low.g.mul(34)).sub(8);
    const layer = exp(height.mul(height).mul(-0.00165));
    const veil = smoothstep(0.376,0.743,low.b.mul(0.56).add(high.r.mul(0.44)))
      .mul(layer).mul(bankFade).mul(bankOn).mul(oneMinus(smoothstep(390,1050,dist)));
    fh = oneMinus(exp(rhoAvg.mul(dist).mul(bank.add(veil.mul(0.84))).negate())).mul(hOn);
    const tint = AEROSOL[theme.id] ?? [1,1,1];
    haze = fogCol.mul(mix(vec3(1),vec3(...tint),veil.mul(0.81).add(bankFade.mul(0.17).mul(hOn))));
    factor = clamp(fd.add(fh.mul(oneMinus(fd))), 0.0, 1.0);
  }
  const mu = max(dot(rd, sd), 0.0);
  // Damp exterior sun Mie scattering for surfaces strictly inside the tunnel (keeps sunlit exterior beyond the portal bright)
  const insideRay = oneMinus(smoothstep(tunnelSpan.sub(12.0), tunnelSpan.add(24.0), dist)).mul(tunnel);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let sunAmt: any = pow(mu, 8.0).mul(0.3);
  if (fh) sunAmt = sunAmt.add(pow(mu, 40.0).mul(fh).mul(vf.mul(0.25).add(0.2)));
  const extCol = mix(haze, sunCol.mul(1.1), clamp(sunAmt.mul(oneMinus(insideRay.mul(0.88))), 0.0, 0.62));

  // Enclosed tunnel/cave haze: starts 10 m out (own pod stays crisp), ends at `tunnelSpan` (portal exit),
  // softly modulated by the already-sampled drifting `macroTexture` noise when `bankOn` is active.
  const inDist = max(min(dist, tunnelSpan).sub(10.0), 0.0);
  const tWisp = mix(float(1.0), wispN.mul(0.48).add(0.76), bankOn);
  const tDens = float(tfSpec.density).mul(vf.mul(0.45).add(0.85)).mul(mix(float(0.65), float(1.0), hOn)).mul(tWisp);
  const ft = min(oneMinus(exp(inDist.mul(tDens).negate())).mul(tunnel), float(0.62));
  // Exact 2-layer composition: exterior fog (extCol, factor) first, then in-tunnel air (tunnelColor, ft) in front of it.
  const outFactor = clamp(factor.add(ft.mul(oneMinus(factor))), 0.0, 1.0);
  const outCol = mix(extCol, vec3(tunnelColor), clamp(ft.div(max(outFactor, float(1e-4))), 0.0, 1.0));

  (scene as unknown as { fogNode: unknown }).fogNode = fog(outCol, outFactor);
  return { color: fogCol, sunColor: sunCol, density: dens, volFog: vf, sunDir: sd, hOn, bankOn, tunnel, tunnelSpan, tunnelColor } as {
    hOn: { value: number }; bankOn: { value: number };
    color: { value: THREE.Color }; sunColor: { value: THREE.Color };
    density: { value: number }; volFog: { value: number }; sunDir: { value: THREE.Vector3 };
    tunnel: { value: number }; tunnelSpan: { value: number }; tunnelColor: { value: THREE.Color };
  };
}
