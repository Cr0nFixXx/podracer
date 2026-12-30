// Options of the material of each ground surface. The world builds its grounds with them, and the shader check
// (tools/ci/shaderlimits.ts) draws the very same materials: a ground WebGPU would refuse has to fail there, not in a race.
import { GLACIER } from './render/glacier';
import * as THREE from 'three/webgpu';
import type { ThemeDef } from './data';
import type { SandLook } from './sandDeck';
import type { SurfaceOpts } from './materials';
import { courseId, SURF, SURFACES, surfacePalette } from './surfaces';
import { DRIFT_SNOW } from './terrainMaterial';
import { detailKindForTheme } from './textures';

/** What the graphics settings leave of a ground. `plx` 0 = no parallax, `sim` = dynamic ground, `core` = the surface core of the next chain. */
export interface GroundLevel { plx: number; layers: number; bump: boolean; sim: number; core: boolean; /** furrows of the engines, only on loose ground */ sand?: SandLook }

/** How each loose ground takes the pressure of the engines (plan step 2I): depth against the 16 cm of the field, colour of what is laid bare,
 *  how many clods lie on the rim. Dry sand slides back at some 34 degrees and stays shallow; moon dust and damp ash stand steeper, packed snow
 *  is cut to 60 cm. Only the look: the pod flies over all of them alike. */
export const FURROW: Record<string, { deep: number; edge: number; rim?: number; fresh: [number, number, number]; clods: number; /** roughness of the pressed floor: only a damp beach shines */ floor: number }> = {
  sand: { deep: 1.7, edge: 0.25, fresh: [0.72, 0.66, 0.6], clods: 0.7, floor: 0.88 }, dunes: { deep: 2.1, edge: 0, fresh: [0.78, 0.72, 0.65], clods: 0.35, floor: 0.88 }, beach: { deep: 1.5, edge: 0.75, fresh: [0.56, 0.55, 0.54], clods: 1, floor: 0.6 },
  ash: { deep: 2.2, edge: 0.5, fresh: [0.5, 0.45, 0.43], clods: 0.8, floor: 0.9 }, regolith: { deep: 2, edge: 0.7, fresh: [0.62, 0.63, 0.67], clods: 0.9, floor: 0.97 }, snow: { deep: 3.6, edge: 1, rim: 0.5, fresh: [0.8, 0.88, 0.97], clods: 1.2, floor: 0.76 },
};

/** a veil is loose, dry grains: paler than the ground */
export const veilColor = (hex: string) => '#' + new THREE.Color(hex).lerp(new THREE.Color('#ffffff'), 0.3).getHexString();

export function groundOptions(i: number, theme: ThemeDef, l: GroundLevel): SurfaceOpts {
  const t = SURFACES[i].tex!, rain = theme.ambient === 'rain';
  return {
    core: l.core, pan: l.core && SURFACES[i].id === 'crust' ? 'crust' : l.core && t.kind === 'snow' ? 'snow' : l.core && i === SURF.dunes ? 'dune' : l.core && theme.id === 'aquilaris' && SURFACES[i].id === 'beach' ? 'dune' : l.core && theme.id === 'aquilaris' && SURFACES[i].id === 'reef' ? (courseId() === 'reef' ? 'reef' : 'chalk') /* (2PA, 2PB) */ : l.core && theme.id === 'crystal' && (i === SURF.rock || i === SURF.crystal) ? (courseId() === 'prism' && i === SURF.rock ? 'quarz' : 'harsch') /* (2RA, 2RB) */ : l.core && theme.id === 'oovo' && i === SURF.deck ? (courseId() === 'executioner' ? 'pit' : 'sinter') /* (2QA, 2QB) */ : undefined, panTint: i === SURF.dunes || (theme.id === 'aquilaris' && SURFACES[i].id === 'beach') ? surfacePalette(theme.id, SURFACES[i]) as [string, string, string] : undefined,
    wooded: l.core && theme.id === 'jungle' && !SURFACES[i].flat && !['water', 'swamp', 'sand', 'beach'].includes(SURFACES[i].id) ? true : undefined,
    formation: t.kind === 'ice' ? 'ice' : t.kind === 'oovoRoad' ? 'deck' : 'sediment',
    aggregate: SURFACES[i].flat || t.kind === 'ice' || t.kind === 'snow' || i === SURF.deck || theme.id === 'crystal' ? 0 :
      i === SURF.gravel || i === SURF.rock || i === SURF.basalt ? 1 : i === SURF.dunes ? 0.39 : 0.86,
    worldUV: true, cloud: theme.clouds * 0.4, parallax: l.core && (t.kind === 'snow' || i === SURF.dunes || (theme.id === 'aquilaris' && SURFACES[i].id === 'beach')) ? 0 /* (the picture under fresh snow is not seen, its shadows were: dark dots) */ : l.plx * (t.kind === 'ice' || SURFACES[i].flat ? 0.02 : i === SURF.deck ? 0.041 : 0.062),
    layers: l.layers, macro: 0.2, detail: 0.36, detailScale: 3.7, bump: l.bump,
    normalScale: t.normal ?? 1, roughness: t.rough ?? 1, metalness: t.metal ?? 0, micro: 0.5, microScale: [5, 5], detailKind: i === SURF.deck ? 'grit' : detailKindForTheme(theme.id),
    envMapIntensity: t.env ?? 0.7, wet: t.wet ?? (rain ? 0.4 : 0), rain, puddles: theme.id === 'crystal' ? 0 : 0.34, emissive: t.emissive, emissiveIntensity: t.glow ?? 1.5,
    glint: t.glint ?? 0, glacier: l.core && i === SURF.icelake ? GLACIER.lake : l.core && i === SURF.ice ? GLACIER.field : undefined,
    sand: l.sand, furrow: l.sand && FURROW[SURFACES[i].id] ? { ...FURROW[SURFACES[i].id], tile: t.tile } : undefined,
    // (spindrift: the veils over snow, powder and ice are snow)
    drift: l.sim > 0 && t.drift ? { color: t.driftColor ?? veilColor(surfacePalette(theme.id, SURFACES[i])[2]), amount: t.drift, tint: t.kind === 'snow' || t.driftColor ? DRIFT_SNOW : undefined } : undefined,
  };
}
