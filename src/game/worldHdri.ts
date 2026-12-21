/**
 * Bespoke, physically-inspired linear HDR equirectangular environment maps (HDRIs)
 * for every world in `THEMES`, plus the Hangar/Showroom stages (2026-12-21).
 *
 * Why procedural HalfFloat HDRIs instead of bundled .hdr files:
 *  - Zero bundle bloat in the single-file `dist/index.html` and zero git bloat.
 *  - True 16-bit linear HDR radiance (0.004 .. 16.0) with anti-aliased specular lobes (no 1-px fireflies).
 *  - Automatically aligns with the resolved `envTheme` (sun azimuth/elevation, dawn/day/dusk/night,
 *    overcast/storm clouds) while giving each of the 9 Star Wars worlds its own unmistakable
 *    360° horizon silhouette, directional ground bounce, cloud lighting and emissive HDR lightformers.
 *
 * Pure `three` only (no `three/webgpu`, no DOM) so `tools/ci/unit.ts` can verify every world in Node.
 * Equirectangular convention matches Three.js `equirectUv` with `flipY = false`:
 *   u = atan2(dz, dx) / (2π) + 0.5,  v = asin(dy) / π + 0.5  (row 0 = nadir, row h-1 = zenith).
 */
import * as THREE from 'three';
import type { ThemeDef } from './data';

type RGB = [number, number, number];

export interface HdriLobe {
  /** Azimuth in radians, elevation in radians, angular half-width (rad), linear HDR RGB, optional horizontal stretch. */
  az: number; el: number; r: number; col: RGB; sx?: number; sy?: number;
}

export interface WorldHdriSpec {
  id: string;
  /** Lower-hemisphere ground bounce: near horizon, mid-ground, nadir (linear multipliers/RGB). */
  groundNear: RGB; groundMid: RGB; groundDeep: RGB;
  /** Glowing ground veins/pools (lava fissures, crystal seams, methane sheen, ocean sparkle, station strips). */
  groundGlow?: { col: RGB; freq: number; thresh: number; power: number; band?: boolean };
  /** 360° horizon silhouette profile: max elevation (rad), style, shaded & sunlit tint (linear RGB). */
  ridgeH: number; ridgeKind: 'mesa' | 'jagged' | 'canopy' | 'coast' | 'prison' | 'spire' | 'refinery';
  ridgeDark: RGB; ridgeLit: RGB;
  /** Sky/atmosphere character: zenith multiplier, horizon haze tint & strength, cloud contrast, cloud under-glow. */
  zenithTint: RGB; hazeCol: RGB; hazeAmt: number;
  cloudContrast: number; cloudUnder?: RGB;
  /** Key-sun soft HDR lobe strength (broad corona + tight highlight, never a 1-px spike). */
  sunGain: number; twinSun?: boolean;
  /** Optional world-specific sky features. */
  aurora?: number; nebula?: number; gasGiant?: { az: number; el: number; r: number; colA: RGB; colB: RGB };
  /** Minimum `scene.environmentIntensity` floor (keeps metallic reflections alive on dark/self-lit worlds). */
  minEnvI: number;
  /** Base `scene.environmentIntensity` multiplier in `Game.applyEnv`. */
  envScale: number;
  /** Smooth emissive HDR accent lobes (floodlights, flares, crystal clusters, magma bounce, hangar softboxes). */
  lobes: HdriLobe[];
}

export const WORLD_HDRI: Record<string, WorldHdriSpec> = {
  desert: {
    id: 'desert',
    groundNear: [0.58, 0.39, 0.22], groundMid: [0.42, 0.26, 0.13], groundDeep: [0.22, 0.13, 0.06],
    ridgeH: 0.21, ridgeKind: 'mesa', ridgeDark: [0.16, 0.09, 0.055], ridgeLit: [0.68, 0.43, 0.23],
    zenithTint: [0.62, 0.86, 1.24], hazeCol: [1.18, 0.86, 0.56], hazeAmt: 0.52,
    cloudContrast: 0.62, sunGain: 1.35, twinSun: true, minEnvI: 0.22, envScale: 1.05,
    lobes: [
      { az: 1.9, el: 0.09, r: 0.42, col: [0.55, 0.34, 0.16], sx: 1.8 }, // sunlit canyon wall bounce
      { az: -1.4, el: 0.55, r: 0.65, col: [0.22, 0.38, 0.68], sx: 1.5 }, // crisp cool sky fill
    ],
  },
  mesa: {
    id: 'mesa',
    groundNear: [0.56, 0.27, 0.15], groundMid: [0.38, 0.17, 0.09], groundDeep: [0.19, 0.08, 0.04],
    ridgeH: 0.29, ridgeKind: 'mesa', ridgeDark: [0.14, 0.055, 0.04], ridgeLit: [0.76, 0.33, 0.16],
    zenithTint: [0.58, 0.82, 1.26], hazeCol: [1.28, 0.72, 0.42], hazeAmt: 0.58,
    cloudContrast: 0.68, sunGain: 1.35, twinSun: true, minEnvI: 0.22, envScale: 1.05,
    lobes: [
      { az: 0.8, el: 0.12, r: 0.38, col: [0.72, 0.29, 0.13], sx: 2.0 },
      { az: -2.1, el: 0.10, r: 0.35, col: [0.48, 0.20, 0.10], sx: 1.6 },
      { az: -0.9, el: 0.62, r: 0.6, col: [0.20, 0.34, 0.66] },
    ],
  },
  ice: {
    id: 'ice',
    groundNear: [0.68, 0.80, 0.94], groundMid: [0.48, 0.62, 0.78], groundDeep: [0.26, 0.39, 0.56],
    groundGlow: { col: [0.65, 0.92, 1.25], freq: 5.5, thresh: 0.66, power: 2.2 },
    ridgeH: 0.28, ridgeKind: 'jagged', ridgeDark: [0.12, 0.19, 0.30], ridgeLit: [0.85, 0.95, 1.12],
    zenithTint: [0.68, 0.92, 1.32], hazeCol: [0.88, 1.05, 1.28], hazeAmt: 0.48,
    cloudContrast: 0.72, sunGain: 1.25, aurora: 0.85, minEnvI: 0.28, envScale: 1.0,
    lobes: [
      { az: 2.3, el: 0.24, r: 0.32, col: [0.32, 0.68, 0.95], sx: 1.8 }, // glacial ice bounce
      { az: -1.8, el: -0.18, r: 0.45, col: [0.55, 0.76, 0.98], sx: 2.1 }, // snowfield kicker
    ],
  },
  lava: {
    id: 'lava',
    groundNear: [0.22, 0.08, 0.04], groundMid: [0.12, 0.045, 0.025], groundDeep: [0.06, 0.025, 0.018],
    groundGlow: { col: [3.8, 0.95, 0.16], freq: 4.2, thresh: 0.48, power: 2.0 },
    ridgeH: 0.32, ridgeKind: 'jagged', ridgeDark: [0.035, 0.022, 0.02], ridgeLit: [0.42, 0.14, 0.055],
    zenithTint: [0.72, 0.56, 0.58], hazeCol: [1.35, 0.36, 0.10], hazeAmt: 0.66,
    cloudContrast: 0.92, cloudUnder: [1.45, 0.34, 0.06], sunGain: 1.05, minEnvI: 0.52, envScale: 1.08,
    lobes: [
      { az: 0.4, el: -0.26, r: 0.44, col: [2.8, 0.68, 0.12], sx: 2.2 },  // molten caldera uplight
      { az: -2.2, el: -0.20, r: 0.38, col: [2.2, 0.48, 0.08], sx: 1.9 },
      { az: 2.5, el: 0.06, r: 0.18, col: [3.1, 0.95, 0.22], sx: 0.8, sy: 1.6 }, // lavafall / vent
      { az: -0.8, el: 0.58, r: 0.55, col: [0.24, 0.22, 0.34] }, // faint cool ash-sky contrast
    ],
  },
  jungle: {
    id: 'jungle',
    groundNear: [0.16, 0.26, 0.11], groundMid: [0.10, 0.17, 0.07], groundDeep: [0.05, 0.08, 0.035],
    groundGlow: { col: [0.24, 0.46, 0.34], freq: 6.0, thresh: 0.72, power: 2.4 }, // wet river/leaf sheen
    ridgeH: 0.31, ridgeKind: 'canopy', ridgeDark: [0.04, 0.085, 0.035], ridgeLit: [0.26, 0.44, 0.16],
    zenithTint: [0.74, 0.98, 1.15], hazeCol: [0.76, 1.04, 0.84], hazeAmt: 0.58,
    cloudContrast: 0.74, sunGain: 1.3, minEnvI: 0.24, envScale: 1.02,
    lobes: [
      { az: 0.9, el: 0.42, r: 0.26, col: [1.15, 1.08, 0.78] },  // dappled golden canopy break
      { az: -1.6, el: 0.36, r: 0.22, col: [0.65, 0.92, 0.68] }, // misty sky gap
      { az: 2.6, el: 0.08, r: 0.40, col: [0.22, 0.42, 0.26], sx: 2.0 },
    ],
  },
  aquilaris: {
    id: 'aquilaris',
    groundNear: [0.14, 0.42, 0.54], groundMid: [0.07, 0.28, 0.42], groundDeep: [0.03, 0.14, 0.24],
    groundGlow: { col: [1.45, 1.65, 1.85], freq: 9.0, thresh: 0.64, power: 2.6, band: true }, // sunlit ocean glitter
    ridgeH: 0.14, ridgeKind: 'coast', ridgeDark: [0.12, 0.18, 0.22], ridgeLit: [0.58, 0.62, 0.58],
    zenithTint: [0.56, 0.88, 1.34], hazeCol: [0.84, 1.14, 1.32], hazeAmt: 0.46,
    cloudContrast: 0.78, sunGain: 1.45, minEnvI: 0.25, envScale: 1.06,
    lobes: [
      { az: -0.4, el: -0.14, r: 0.34, col: [0.52, 0.98, 1.18], sx: 2.4 }, // turquoise lagoon bounce
      { az: 2.0, el: 0.28, r: 0.36, col: [1.15, 1.22, 1.32], sx: 1.8 },   // bright sunlit cumulus bank
    ],
  },
  oovo: {
    id: 'oovo',
    groundNear: [0.14, 0.16, 0.21], groundMid: [0.08, 0.095, 0.125], groundDeep: [0.035, 0.04, 0.055],
    groundGlow: { col: [0.55, 1.25, 1.85], freq: 7.0, thresh: 0.76, power: 2.8, band: true }, // wet/metallic deck & beacon lines
    ridgeH: 0.27, ridgeKind: 'prison', ridgeDark: [0.025, 0.032, 0.048], ridgeLit: [0.28, 0.34, 0.44],
    zenithTint: [0.55, 0.72, 1.15], hazeCol: [0.28, 0.38, 0.58], hazeAmt: 0.42,
    cloudContrast: 0.5, sunGain: 1.55, nebula: 1.0,
    gasGiant: { az: 1.15, el: 0.46, r: 0.34, colA: [1.25, 0.88, 0.54], colB: [0.58, 0.42, 0.32] },
    minEnvI: 0.85, envScale: 1.18,
    lobes: [
      // Crisp industrial prison-moon floodlights & sodium/cyan perimeter strips for dramatic chrome/paint speculars
      { az: -0.65, el: 0.18, r: 0.11, col: [1.6, 2.9, 4.2], sx: 2.8, sy: 0.45 },
      { az: 2.25, el: 0.16, r: 0.11, col: [1.4, 2.6, 3.8], sx: 2.6, sy: 0.45 },
      { az: 0.35, el: 0.11, r: 0.10, col: [3.6, 1.75, 0.48], sx: 2.2, sy: 0.5 }, // sodium watchtower lamp
      { az: -2.45, el: 0.13, r: 0.11, col: [3.2, 1.45, 0.38], sx: 2.0, sy: 0.5 },
      { az: -1.55, el: 0.62, r: 0.48, col: [0.36, 0.56, 0.96], sx: 1.6 },        // cold orbital sky rim
      { az: 1.15, el: -0.22, r: 0.42, col: [0.26, 0.52, 0.78], sx: 2.0 },        // deck barrier bounce
    ],
  },
  crystal: {
    id: 'crystal',
    groundNear: [0.22, 0.14, 0.38], groundMid: [0.13, 0.08, 0.24], groundDeep: [0.06, 0.04, 0.13],
    groundGlow: { col: [1.65, 0.72, 2.6], freq: 6.2, thresh: 0.62, power: 2.4 },
    ridgeH: 0.34, ridgeKind: 'spire', ridgeDark: [0.07, 0.045, 0.14], ridgeLit: [0.58, 0.36, 0.88],
    zenithTint: [0.76, 0.64, 1.28], hazeCol: [0.82, 0.58, 1.26], hazeAmt: 0.56,
    cloudContrast: 0.76, cloudUnder: [0.52, 0.28, 0.88], sunGain: 1.25, nebula: 0.45, minEnvI: 0.42, envScale: 1.08,
    lobes: [
      { az: 0.6, el: 0.22, r: 0.16, col: [2.1, 0.85, 3.2], sx: 0.65, sy: 2.2 },  // magenta crystal spire
      { az: -1.3, el: 0.20, r: 0.16, col: [0.75, 2.1, 2.9], sx: 0.65, sy: 2.0 }, // cyan prism bounce
      { az: 2.4, el: 0.15, r: 0.18, col: [1.6, 0.9, 2.6], sx: 0.8, sy: 1.8 },
      { az: -2.6, el: -0.18, r: 0.35, col: [0.9, 0.48, 1.6], sx: 1.8 },
    ],
  },
  malastare: {
    id: 'malastare',
    groundNear: [0.22, 0.24, 0.11], groundMid: [0.13, 0.15, 0.07], groundDeep: [0.06, 0.075, 0.035],
    groundGlow: { col: [0.95, 1.35, 0.28], freq: 5.0, thresh: 0.60, power: 2.2 }, // toxic methane lake sheen
    ridgeH: 0.24, ridgeKind: 'refinery', ridgeDark: [0.065, 0.072, 0.048], ridgeLit: [0.36, 0.38, 0.22],
    zenithTint: [0.78, 0.92, 0.72], hazeCol: [0.92, 0.98, 0.48], hazeAmt: 0.64,
    cloudContrast: 0.86, cloudUnder: [0.42, 0.56, 0.16], sunGain: 1.1, minEnvI: 0.36, envScale: 1.04,
    lobes: [
      { az: 0.55, el: 0.16, r: 0.12, col: [2.6, 1.35, 0.32], sx: 1.1, sy: 1.4 }, // refinery gas flare
      { az: -1.9, el: 0.14, r: 0.13, col: [0.85, 2.3, 1.45], sx: 1.3, sy: 1.2 }, // blue-green methane flare
      { az: 2.3, el: -0.20, r: 0.42, col: [0.68, 0.92, 0.22], sx: 2.1 },
    ],
  },
};

export function worldHdriSpec(themeId: string): WorldHdriSpec {
  return WORLD_HDRI[themeId] ?? WORLD_HDRI.desert;
}

const clamp01 = (x: number) => x < 0 ? 0 : x > 1 ? 1 : x;
const sstep = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Fast seamless 3D value noise on the unit sphere (zero equirectangular seam or pole pinch!). */
function hash3(ix: number, iy: number, iz: number, seed: number) {
  let h = (Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(iz, 2147483647) + Math.imul(seed, 1274126177)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise3(x: number, y: number, z: number, seed: number) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  const fx = x - ix, fy = y - iy, fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy), uz = fz * fz * (3 - 2 * fz);
  const n000 = hash3(ix, iy, iz, seed), n100 = hash3(ix + 1, iy, iz, seed);
  const n010 = hash3(ix, iy + 1, iz, seed), n110 = hash3(ix + 1, iy + 1, iz, seed);
  const n001 = hash3(ix, iy, iz + 1, seed), n101 = hash3(ix + 1, iy, iz + 1, seed);
  const n011 = hash3(ix, iy + 1, iz + 1, seed), n111 = hash3(ix + 1, iy + 1, iz + 1, seed);
  const nx00 = n000 + (n100 - n000) * ux, nx10 = n010 + (n110 - n010) * ux;
  const nx01 = n001 + (n101 - n001) * ux, nx11 = n011 + (n111 - n011) * ux;
  return mix(mix(nx00, nx10, uy), mix(nx01, nx11, uy), uz);
}
function fbm3(x: number, y: number, z: number, seed: number, oct = 4) {
  let s = 0, a = 0.5, norm = 0, f = 1;
  for (let i = 0; i < oct; i++) {
    s += noise3(x * f, y * f, z * f, seed + i * 17) * a;
    norm += a; a *= 0.5; f *= 2.03;
  }
  return s / norm;
}

/** Periodic 1D horizon height (0..1) keyed by world geology/architecture (integer harmonics → zero seam). */
function ridgeProfile(phi: number, kind: WorldHdriSpec['ridgeKind'], seed: number): number {
  const cx = Math.cos(phi), sz = Math.sin(phi);
  const n1 = noise3(cx * 3.2, 0.3, sz * 3.2, seed);
  const n2 = noise3(cx * 7.8, 1.7, sz * 7.8, seed + 5);
  const n3 = noise3(cx * 17.0, 2.9, sz * 17.0, seed + 11);
  if (kind === 'mesa') {
    const raw = n1 * 0.62 + n2 * 0.28 + n3 * 0.1;
    // Flat-topped terraced canyon buttes
    const stepped = Math.floor(raw * 3.6) / 3.6 + sstep(0.55, 0.9, (raw * 3.6) % 1) / 3.6;
    return clamp01(stepped * 0.95);
  }
  if (kind === 'jagged') {
    const r1 = 1 - Math.abs(n1 * 2 - 1), r2 = 1 - Math.abs(n2 * 2 - 1);
    return clamp01(r1 * 0.58 + r2 * 0.3 + n3 * 0.18);
  }
  if (kind === 'canopy') {
    return clamp01(0.32 + n1 * 0.38 + Math.abs(Math.sin(phi * 19 + n2 * 3)) * 0.16 + n3 * 0.18);
  }
  if (kind === 'coast') {
    // Mostly crisp open sea horizon broken by a few dramatic coastal headlands
    return clamp01(sstep(0.52, 0.86, n1 * 0.72 + n2 * 0.28) * (0.65 + 0.35 * n3));
  }
  if (kind === 'prison') {
    const crater = n1 * 0.42 + n2 * 0.16;
    const cell = Math.floor(((phi + Math.PI) / (Math.PI * 2)) * 44);
    const th = hash3(cell, 3, 7, seed);
    const tower = th > 0.66 ? 0.35 + (th - 0.66) * 1.9 : th > 0.42 ? 0.18 : 0;
    return clamp01(Math.max(crater, tower));
  }
  if (kind === 'spire') {
    const s1 = Math.pow(1 - Math.abs(n2 * 2 - 1), 2.1);
    const s2 = Math.pow(1 - Math.abs(n3 * 2 - 1), 2.4);
    return clamp01(n1 * 0.35 + s1 * 0.55 + s2 * 0.38);
  }
  // refinery: low ridges + blocky industrial silos & slender flare stacks
  const cell = Math.floor(((phi + Math.PI) / (Math.PI * 2)) * 56);
  const th = hash3(cell, 9, 2, seed);
  const stack = th > 0.78 ? 0.55 + (th - 0.78) * 2.0 : th > 0.52 ? 0.26 : 0;
  return clamp01(Math.max(n1 * 0.48 + n2 * 0.18, stack));
}

function wrapAngle(a: number) {
  let d = (a + Math.PI) % (Math.PI * 2);
  if (d < 0) d += Math.PI * 2;
  return d - Math.PI;
}

/** Generate linear-RGB Float32 RGBA pixels (w × h × 4) for a world's HDRI. */
export function worldHdriPixels(theme: ThemeDef, w = 512, h = 256): Float32Array {
  const spec = worldHdriSpec(theme.id);
  const seed = [...theme.id].reduce((a, c) => (Math.imul(a, 31) + c.charCodeAt(0)) | 0, 101);
  const topC = new THREE.Color(theme.skyTop);
  const horC = new THREE.Color(theme.skyHorizon);
  const sunC = new THREE.Color(theme.sunColor);
  const elS = theme.sunElev * Math.PI / 180, azS = theme.sunAz * Math.PI / 180;
  const sx = Math.cos(elS) * Math.sin(azS), sy = Math.sin(elS), sz = Math.cos(elS) * Math.cos(azS);
  const el2 = (theme.sunElev - 2.5) * Math.PI / 180, az2 = (theme.sunAz + 7) * Math.PI / 180;
  const s2x = Math.cos(el2) * Math.sin(az2), s2y = Math.sin(el2), s2z = Math.cos(el2) * Math.cos(az2);
  const isPrison = theme.terrain === 'prison';
  const night = isPrison ? 0.85 : clamp01(theme.stars ?? 0);
  const day = 1 - night;
  const dusk = isPrison ? 0 : (1 - sstep(0.08, 0.46, sy)) * day;
  const skyLum = Math.min(1.4, (0.2126 * horC.r + 0.7152 * horC.g + 0.0722 * horC.b) * 2.1 + (0.2126 * topC.r + 0.7152 * topC.g + 0.0722 * topC.b) * 0.8);
  const litScale = isPrison ? 0.72 : Math.max(0.14, Math.min(1.25, skyLum * 0.85 + (theme.sunIntensity / 3.8) * 0.35));
  const cloudCov = clamp01(theme.clouds);
  const sunVis = (isPrison ? 0.92 : 1 - night * 0.78) * (1 - cloudCov * 0.52);

  // Precompute 1D horizon silhouette & azimuth slope for crisp sunlit/shaded cliff faces
  const ridge = new Float32Array(w), ridgeSlope = new Float32Array(w);
  for (let x = 0; x < w; x++) {
    const phi = ((x + 0.5) / w - 0.5) * Math.PI * 2;
    ridge[x] = ridgeProfile(phi, spec.ridgeKind, seed) * spec.ridgeH;
  }
  for (let x = 0; x < w; x++) {
    ridgeSlope[x] = (ridge[(x + 1) % w] - ridge[(x - 1 + w) % w]) * (w / (Math.PI * 4));
  }

  // Precompute gas giant direction if present
  let gx = 0, gy = 0, gz = 0;
  if (spec.gasGiant) {
    const g = spec.gasGiant;
    gx = Math.cos(g.el) * Math.cos(g.az); gy = Math.sin(g.el); gz = Math.cos(g.el) * Math.sin(g.az);
  }

  const out = new Float32Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    const v = (y + 0.5) / h;
    const theta = (v - 0.5) * Math.PI; // -π/2 nadir .. +π/2 zenith
    const ct = Math.cos(theta), dy = Math.sin(theta);
    const up = Math.max(0, dy);
    const skyT = Math.pow(up, 0.52);
    const hazeBand = Math.exp(-Math.abs(dy) * 7.5) * spec.hazeAmt;

    for (let x = 0; x < w; x++) {
      const phi = ((x + 0.5) / w - 0.5) * Math.PI * 2;
      const dx = ct * Math.cos(phi), dz = ct * Math.sin(phi);
      const sd = Math.max(0, dx * sx + dy * sy + dz * sz);
      const anti = Math.max(0, -(dx * sx + dy * sy + dz * sz));

      let r: number, g: number, b: number;
      if (dy >= -0.02) {
        // Rayleigh-tinted sky gradient + horizon aerosol + dusk Belt-of-Venus counterglow
        const zr = topC.r * spec.zenithTint[0], zg = topC.g * spec.zenithTint[1], zb = topC.b * spec.zenithTint[2];
        r = mix(horC.r, zr, skyT);
        g = mix(horC.g, zg, skyT);
        b = mix(horC.b, zb, skyT);

        const hz = hazeBand * (0.45 + 0.85 * Math.pow(sd, 3));
        const hr = mix(horC.r, spec.hazeCol[0] * litScale, 0.55);
        const hg = mix(horC.g, spec.hazeCol[1] * litScale, 0.55);
        const hb = mix(horC.b, spec.hazeCol[2] * litScale, 0.55);
        r += hr * hz * 0.55; g += hg * hz * 0.55; b += hb * hz * 0.55;

        if (dusk > 0.01) {
          const warm = Math.exp(-up * 5.2) * dusk * (0.25 + 0.75 * Math.pow(sd, 3));
          r += 1.05 * warm * 0.65; g += 0.38 * warm * 0.65; b += 0.10 * warm * 0.65;
          const belt = Math.exp(-Math.pow(up - 0.17, 2) * 52) * dusk * anti * 0.28;
          r += 0.52 * belt; g += 0.19 * belt; b += 0.28 * belt;
        }

        // Nebula band (Oovo IV, Crystal) & subtle aurora (Ando Prime)
        if (spec.nebula && dy > 0.02) {
          const lat = dx * 0.28 + dy * 0.88 - dz * 0.38;
          const nn = fbm3(dx * 3.1, dy * 3.1, dz * 3.1, seed + 41, 3);
          const band = Math.exp(-Math.pow(lat + (nn - 0.5) * 0.22, 2) * 14) * spec.nebula * sstep(0.02, 0.22, dy);
          r += mix(0.06, 0.28, nn) * band;
          g += mix(0.11, 0.16, nn) * band;
          b += mix(0.32, 0.42, nn) * band;
        }
        if (spec.aurora && dy > 0.08) {
          const aStr = spec.aurora * (0.18 + 0.82 * night);
          const wave = 0.26 + 0.07 * Math.sin(phi * 3 + 0.7) + 0.04 * Math.sin(phi * 5 - 1.2);
          const dA = dy - wave;
          if (dA > 0) {
            const cur = sstep(0, 0.04, dA) * Math.exp(-dA * 5.5) * (0.55 + 0.45 * Math.sin(phi * 11 + 0.4)) * aStr;
            const vt = sstep(0.04, 0.32, dA);
            r += mix(0.16, 0.55, vt) * cur;
            g += mix(1.05, 0.32, vt) * cur;
            b += mix(0.58, 1.05, vt) * cur;
          }
        }

        // Ringed gas giant reflection (Oovo IV)
        if (spec.gasGiant) {
          const gg = spec.gasGiant;
          const gd = dx * gx + dy * gy + dz * gz;
          const ang = Math.acos(Math.max(-1, Math.min(1, gd)));
          if (ang < gg.r * 1.9) {
            const ringPlane = Math.abs((dy - gy) * 0.86 + (dx - gx) * 0.38 - (dz - gz) * 0.34);
            const ring = sstep(gg.r * 1.12, gg.r * 1.24, ang) * (1 - sstep(gg.r * 1.72, gg.r * 1.88, ang)) * Math.exp(-ringPlane * ringPlane * 900);
            r += gg.colA[0] * ring * 0.9; g += gg.colA[1] * ring * 0.9; b += gg.colA[2] * ring * 0.9;
            if (ang < gg.r) {
              const disc = 1 - sstep(gg.r * 0.92, gg.r, ang);
              const stripe = 0.5 + 0.5 * Math.sin((dy - gy) * 46 + (dx - gx) * 14);
              const term = sstep(-0.35, 0.65, (dx - gx) * sx + (dy - gy) * sy + (dz - gz) * sz + 0.18);
              const pr = mix(gg.colB[0], gg.colA[0], stripe) * (0.18 + 1.05 * term);
              const pg = mix(gg.colB[1], gg.colA[1], stripe) * (0.18 + 1.05 * term);
              const pb = mix(gg.colB[2], gg.colA[2], stripe) * (0.18 + 1.05 * term);
              r = mix(r, pr, disc); g = mix(g, pg, disc); b = mix(b, pb, disc);
            }
          }
        }

        // Volumetric sunlit/self-shadowed cloud banks (gives chrome & clearcoat realistic HDR sky breakup!)
        let trans = 1;
        if (cloudCov > 0.02 && dy > 0.005) {
          const invY = 1 / (dy + 0.22);
          const cx = dx * invY * 1.45, cz = dz * invY * 1.45;
          const cn = fbm3(cx, 0.4, cz, seed + 23, 4);
          const edge = 0.64 - cloudCov * 0.42;
          const cov = sstep(edge, edge + 0.18, cn) * sstep(0.005, 0.14, dy);
          if (cov > 0.001) {
            const cnSun = fbm3(cx + sx * 0.16, 0.4, cz + sz * 0.16, seed + 23, 3);
            const shade = clamp01(0.55 + (cn - cnSun) * 2.4 * spec.cloudContrast);
            const belly = mix(0.28, 1.22, shade);
            const silver = cov * (1 - cov) * 4.0 * Math.pow(sd, 6) * (0.6 + 1.8 * sunVis);
            const baseLit = Math.max(0.12, litScale);
            let cr = mix(horC.r * 0.85, baseLit * 1.05, 0.55) * belly + sunC.r * silver;
            let cg = mix(horC.g * 0.88, baseLit * 1.04, 0.55) * belly + sunC.g * silver;
            let cb = mix(horC.b * 0.96, baseLit * 1.02, 0.55) * belly + sunC.b * silver;
            if (spec.cloudUnder) {
              const uGlow = (1 - shade) * (0.45 + 0.55 * (1 - sstep(0.05, 0.75, dy)));
              cr += spec.cloudUnder[0] * uGlow; cg += spec.cloudUnder[1] * uGlow; cb += spec.cloudUnder[2] * uGlow;
            }
            r = mix(r, cr, cov * 0.88); g = mix(g, cg, cov * 0.88); b = mix(b, cb, cov * 0.88);
            trans = 1 - cov * 0.78;
          }
        }

        // Smooth multi-lobe HDR sun (broad Mie + crisp specular core; wide enough to avoid PMREM fireflies)
        const sunLobe = (Math.pow(sd, 5) * 0.34 + Math.pow(sd, 36) * 1.35 + Math.pow(sd, 220) * 5.2) * spec.sunGain * sunVis * trans;
        r += sunC.r * sunLobe; g += sunC.g * sunLobe; b += sunC.b * sunLobe;
        if (spec.twinSun) {
          const sd2 = Math.max(0, dx * s2x + dy * s2y + dz * s2z);
          const l2 = (Math.pow(sd2, 42) * 0.75 + Math.pow(sd2, 240) * 3.1) * sunVis * trans;
          r += sunC.r * l2; g += sunC.g * 0.76 * l2; b += sunC.b * 0.52 * l2;
        }
      } else {
        r = g = b = 0;
      }

      // Lower-hemisphere directional ground bounce (textured so curved metal undersides reflect real terrain!)
      if (dy < 0.02) {
        const dn = clamp01(-dy);
        const t1 = sstep(0, 0.34, dn), t2 = sstep(0.32, 0.92, dn);
        const invD = 1 / (dn + 0.18);
        const gn = fbm3(dx * invD * 1.1, -0.7, dz * invD * 1.1, seed + 67, 3);
        const gVar = 0.68 + gn * 0.64;
        const gSun = 0.62 + 0.55 * Math.max(0, dx * sx + dz * sz) * sunVis;
        const gScale = litScale * gVar * gSun;
        let gr = mix(mix(spec.groundNear[0], spec.groundMid[0], t1), spec.groundDeep[0], t2) * gScale;
        let gg = mix(mix(spec.groundNear[1], spec.groundMid[1], t1), spec.groundDeep[1], t2) * gScale;
        let gb = mix(mix(spec.groundNear[2], spec.groundMid[2], t1), spec.groundDeep[2], t2) * gScale;
        // Subtle dark horizon contact seam so chrome/clearcoat shows a sharp, realistic horizon line
        const seam = 0.58 + 0.42 * sstep(0.0, 0.075, dn);
        gr *= seam; gg *= seam; gb *= seam;
        if (spec.groundGlow) {
          const gl = spec.groundGlow;
          const q = gl.band
            ? noise3(dx * invD * gl.freq * 0.45, 0.2, dz * invD * gl.freq * 1.4, seed + 83) * (0.65 + 0.35 * Math.pow(sd, 2))
            : fbm3(dx * invD * gl.freq * 0.5, 0.9, dz * invD * gl.freq * 0.5, seed + 83, 3);
          const m = Math.pow(sstep(gl.thresh, 0.96, q), gl.power) * (1 - sstep(0.75, 1.0, dn) * 0.4);
          gr += gl.col[0] * m; gg += gl.col[1] * m; gb += gl.col[2] * m;
        }
        const blend = 1 - sstep(-0.02, 0.02, dy);
        r = mix(r, gr, blend); g = mix(g, gg, blend); b = mix(b, gb, blend);
      }

      // 360° horizon silhouette (canyon walls, glaciers, towers, spires, refinery stacks)
      const rh = ridge[x];
      if (theta >= -0.025 && theta < rh + 0.015) {
        const mask = (1 - sstep(rh - 0.008, rh + 0.012, theta)) * sstep(-0.025, 0.0, theta);
        if (mask > 0.001) {
          const face = clamp01(0.42 + ridgeSlope[x] * (Math.cos(phi) * sz - Math.sin(phi) * sx) * 0.8 + (dx * sx + dz * sz) * 0.38) * sunVis;
          const strata = 0.82 + 0.28 * Math.sin(theta * 95 + x * 0.03);
          let rr = mix(spec.ridgeDark[0], spec.ridgeLit[0], face) * litScale * strata;
          let rg = mix(spec.ridgeDark[1], spec.ridgeLit[1], face) * litScale * strata;
          let rb = mix(spec.ridgeDark[2], spec.ridgeLit[2], face) * litScale * strata;
          // Aerial perspective lifts distant silhouette slightly toward horizon haze
          const ap = 0.26 * (1 - sstep(0, rh + 1e-4, theta) * 0.5);
          rr = mix(rr, horC.r * 0.85, ap); rg = mix(rg, horC.g * 0.85, ap); rb = mix(rb, horC.b * 0.85, ap);
          // Tiny lit window/beacon bands on Oovo IV & Malastare silhouettes
          if ((spec.ridgeKind === 'prison' || spec.ridgeKind === 'refinery') && theta > 0.02 && theta < rh * 0.9) {
            const win = Math.sin(theta * 210) > 0.72 && hash3(x >> 1, y, 5, seed) > 0.62;
            if (win) {
              const warm = ((x + y) & 1) === 0;
              rr += warm ? 1.8 : 0.45; rg += warm ? 0.95 : 1.35; rb += warm ? 0.25 : 1.9;
            }
          }
          r = mix(r, rr, mask); g = mix(g, rg, mask); b = mix(b, rb, mask);
        }
      }

      // Smooth HDR accent lobes (world-specific specular kickers & practical lights)
      for (let i = 0; i < spec.lobes.length; i++) {
        const lb = spec.lobes[i];
        const da = wrapAngle(phi - lb.az) * Math.max(0.35, ct) / (lb.r * (lb.sx ?? 1));
        const de = (theta - lb.el) / (lb.r * (lb.sy ?? 1));
        const d2 = da * da + de * de;
        if (d2 < 9) {
          const wL = Math.exp(-d2 * 1.45);
          r += lb.col[0] * wL; g += lb.col[1] * wL; b += lb.col[2] * wL;
        }
      }

      const o = (y * w + x) * 4;
      out[o] = Math.min(18, Math.max(0.002, r));
      out[o + 1] = Math.min(18, Math.max(0.002, g));
      out[o + 2] = Math.min(18, Math.max(0.002, b));
      out[o + 3] = 1;
    }
  }
  return out;
}

/** Pack linear Float32 RGBA pixels into a `HalfFloatType` equirectangular `DataTexture`. */
function toHalfTexture(px: Float32Array, w: number, h: number): THREE.DataTexture {
  const half = new Uint16Array(px.length);
  const toH = THREE.DataUtils.toHalfFloat;
  for (let i = 0; i < px.length; i++) half[i] = toH(px[i]);
  const tex = new THREE.DataTexture(half, w, h, THREE.RGBAFormat, THREE.HalfFloatType);
  tex.colorSpace = THREE.LinearSRGBColorSpace;
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.flipY = false;
  tex.needsUpdate = true;
  return tex;
}

/** Create a world-matched `HalfFloatType` equirectangular HDRI `DataTexture`. Caller disposes it after PMREM baking. */
export function createWorldHdri(theme: ThemeDef, w = 512, h = 256): THREE.DataTexture {
  return toHalfTexture(worldHdriPixels(theme, w, h), w, h);
}

/** Bespoke HDRI for the Main Menu (golden-hour Outer-Rim canyon) and Hangar (industrial softbox bay). */
export function showroomHdriPixels(outside: boolean, w = 512, h = 256): Float32Array {
  const out = new Float32Array(w * h * 4);
  const lobes: HdriLobe[] = outside ? [
    { az: -1.1, el: 0.34, r: 0.16, col: [6.5, 4.4, 2.3], sx: 1.1, sy: 1.0 },   // warm primary sun
    { az: -0.92, el: 0.28, r: 0.10, col: [3.2, 1.8, 0.85] },                   // twin sun
    { az: 1.7, el: 0.58, r: 0.58, col: [0.55, 0.88, 1.45], sx: 1.6 },          // cool sky fill
    { az: 0.4, el: 0.12, r: 0.36, col: [1.35, 0.82, 0.42], sx: 2.4, sy: 0.5 }, // sunlit horizon band
    { az: -2.5, el: 0.18, r: 0.28, col: [1.1, 0.72, 0.38], sx: 1.8, sy: 0.6 },
  ] : [
    // Crisp automotive/aerospace hangar overhead light-strips & warm/cool rim doors
    { az: -0.9, el: 0.72, r: 0.12, col: [5.2, 4.9, 4.5], sx: 4.2, sy: 0.55 },
    { az: 1.8, el: 0.68, r: 0.12, col: [4.2, 4.6, 5.4], sx: 4.0, sy: 0.55 },
    { az: 0.45, el: 0.22, r: 0.16, col: [2.8, 3.6, 4.8], sx: 2.4, sy: 0.8 },   // cool open hangar bay
    { az: -2.35, el: 0.18, r: 0.14, col: [3.6, 2.2, 1.05], sx: 2.2, sy: 0.65 }, // warm sodium work-bay
    { az: 2.9, el: 0.14, r: 0.08, col: [2.6, 2.8, 3.2], sx: 3.5, sy: 0.35 },
    { az: -0.2, el: -0.26, r: 0.42, col: [0.55, 0.46, 0.36], sx: 2.2 },        // floor bounce
  ];
  for (let y = 0; y < h; y++) {
    const theta = ((y + 0.5) / h - 0.5) * Math.PI, ct = Math.cos(theta), dy = Math.sin(theta);
    for (let x = 0; x < w; x++) {
      const phi = ((x + 0.5) / w - 0.5) * Math.PI * 2;
      const dx = ct * Math.cos(phi), dz = ct * Math.sin(phi);
      let r: number, g: number, b: number;
      if (outside) {
        if (dy >= 0) {
          const t = Math.pow(dy, 0.48);
          r = mix(1.25, 0.22, t); g = mix(0.86, 0.42, t); b = mix(0.52, 0.88, t);
          const cn = fbm3(dx / (dy + 0.24) * 1.4, 0.5, dz / (dy + 0.24) * 1.4, 71, 3);
          const cov = sstep(0.52, 0.72, cn) * sstep(0.02, 0.18, dy);
          r = mix(r, 1.45, cov * 0.55); g = mix(g, 1.15, cov * 0.55); b = mix(b, 0.86, cov * 0.55);
          const rh = ridgeProfile(phi, 'mesa', 71) * 0.18;
          if (theta < rh) { r = 0.16; g = 0.095; b = 0.06; }
        } else {
          const dn = -dy, gn = 0.75 + 0.5 * fbm3(dx * 3, -0.5, dz * 3, 73, 3);
          r = mix(0.48, 0.18, sstep(0, 0.6, dn)) * gn;
          g = mix(0.29, 0.10, sstep(0, 0.6, dn)) * gn;
          b = mix(0.14, 0.05, sstep(0, 0.6, dn)) * gn;
        }
      } else {
        const up = Math.max(0, dy), dn = Math.max(0, -dy);
        const ribs = 0.72 + 0.28 * sstep(-0.2, 0.6, Math.cos(phi * 12));
        if (dy >= 0) {
          r = mix(0.24, 0.09, Math.pow(up, 0.6)) * ribs;
          g = mix(0.28, 0.11, Math.pow(up, 0.6)) * ribs;
          b = mix(0.35, 0.16, Math.pow(up, 0.6)) * ribs;
        } else {
          const tile = 0.82 + 0.18 * Math.sin(dx * 14) * Math.sin(dz * 14);
          r = mix(0.18, 0.055, sstep(0, 0.55, dn)) * tile;
          g = mix(0.17, 0.055, sstep(0, 0.55, dn)) * tile;
          b = mix(0.16, 0.065, sstep(0, 0.55, dn)) * tile;
        }
        // Dark crisp horizon dado rail for high-contrast metallic reflections
        const seam = 1 - 0.55 * Math.exp(-dy * dy * 420);
        r *= seam; g *= seam; b *= seam;
      }
      for (let i = 0; i < lobes.length; i++) {
        const lb = lobes[i];
        const da = wrapAngle(phi - lb.az) * Math.max(0.35, ct) / (lb.r * (lb.sx ?? 1));
        const de = (theta - lb.el) / (lb.r * (lb.sy ?? 1));
        const d2 = da * da + de * de;
        if (d2 < 9) { const wL = Math.exp(-d2 * 1.5); r += lb.col[0] * wL; g += lb.col[1] * wL; b += lb.col[2] * wL; }
      }
      const o = (y * w + x) * 4;
      out[o] = Math.min(18, Math.max(0.002, r));
      out[o + 1] = Math.min(18, Math.max(0.002, g));
      out[o + 2] = Math.min(18, Math.max(0.002, b));
      out[o + 3] = 1;
    }
  }
  return out;
}

export function createShowroomHdri(outside: boolean, w = 512, h = 256): THREE.DataTexture {
  return toHalfTexture(showroomHdriPixels(outside, w, h), w, h);
}
