// Options of the material of each ground surface. The world builds its grounds with them, and the shader check
// (tools/ci/shaderlimits.ts) draws the very same materials: a ground WebGPU would refuse has to fail there, not in a race.
import * as THREE from 'three/webgpu';
import type { ThemeDef } from './data';
import type { SandLook } from './sandDeck';
import type { SurfaceOpts } from './materials';
import { SURF, SURFACES, surfacePalette } from './surfaces';
import { DRIFT_SNOW } from './terrainMaterial';
import { detailKindForTheme } from './textures';

/** What the graphics settings leave of a ground. `plx` 0 = no parallax, `sim` = dynamic ground, `core` = the surface core of the next chain. */
export interface GroundLevel { plx: number; layers: number; bump: boolean; sim: number; core: boolean; /** furrows of the engines, only on loose ground */ sand?: SandLook }

/** a veil is loose, dry grains: paler than the ground */
export const veilColor = (hex: string) => '#' + new THREE.Color(hex).lerp(new THREE.Color('#ffffff'), 0.3).getHexString();

export function groundOptions(i: number, theme: ThemeDef, l: GroundLevel): SurfaceOpts {
  const t = SURFACES[i].tex!, rain = theme.ambient === 'rain';
  return {
    core: l.core,
    formation: t.kind === 'ice' ? 'ice' : t.kind === 'oovoRoad' ? 'deck' : 'sediment',
    aggregate: SURFACES[i].flat || t.kind === 'ice' || t.kind === 'snow' || i === SURF.deck ? 0 :
      i === SURF.gravel || i === SURF.rock || i === SURF.basalt ? 1 : i === SURF.dunes ? 0.39 : 0.86,
    worldUV: true, cloud: theme.clouds * 0.4, parallax: l.plx * (t.kind === 'ice' || SURFACES[i].flat ? 0.02 : i === SURF.deck ? 0.041 : 0.062),
    layers: l.layers, macro: 0.2, detail: 0.36, detailScale: 3.7, bump: l.bump,
    normalScale: t.normal ?? 1, roughness: t.rough ?? 1, metalness: t.metal ?? 0, micro: 0.5, microScale: [5, 5], detailKind: i === SURF.deck ? 'grit' : detailKindForTheme(theme.id),
    envMapIntensity: t.env ?? 0.7, wet: t.wet ?? (rain ? 0.4 : 0), rain, puddles: 0.34, emissive: t.emissive, emissiveIntensity: t.glow ?? 1.5,
    glint: t.glint ?? 0,
    sand: l.sand,
    // (spindrift: the veils over snow, powder and ice are snow)
    drift: l.sim > 0 && t.drift ? { color: t.driftColor ?? veilColor(surfacePalette(theme.id, SURFACES[i])[2]), amount: t.drift, tint: t.kind === 'snow' || t.driftColor ? DRIFT_SNOW : undefined } : undefined,
  };
}
