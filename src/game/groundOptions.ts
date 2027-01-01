// Options of the material of each ground surface. The world builds its grounds with them, and the shader check
// (tools/ci/shaderlimits.ts) draws the very same materials: a ground WebGPU would refuse has to fail there, not in a race.
import { GLACIER } from './render/glacier';
import * as THREE from 'three/webgpu';
import type { ThemeDef } from './data';
import type { SandLook } from './sandDeck';
import type { SurfaceOpts } from './materials';
import { courseSandTones, SURF, SURFACES, surfacePalette } from './surfaces';
import { DRIFT_SNOW } from './terrainMaterial';
import { detailKindForTheme } from './textures';

/** What the graphics settings leave of a ground. `plx` 0 = no parallax, `sim` = dynamic ground, `core` = the surface core of the next chain. */
export interface GroundLevel { plx: number; layers: number; bump: boolean; sim: number; core: boolean; /** furrows of the engines, only on loose ground */ sand?: SandLook }

/** How each loose ground takes the pressure of the engines (plan step 2I): depth against the 16 cm of the field, colour of what is laid bare,
 *  how many clods lie on the rim. Dry sand slides back at some 34 degrees and stays shallow; moon dust and damp ash stand steeper, packed snow
 *  is cut to 60 cm. Only the look: the pod flies over all of them alike. */
export const FURROW: Record<string, { deep: number; edge: number; rim?: number; fresh: [number, number, number]; clods: number; /** roughness of the pressed floor: only a damp beach shines */ floor: number }> = {
  sand: { deep: 1.7, edge: 0.25, fresh: [0.72, 0.66, 0.6], clods: 0.7, floor: 0.88 }, dunes: { deep: 2.1, edge: 0, fresh: [0.78, 0.72, 0.65], clods: 0.35, floor: 0.88 }, beach: { deep: 1.5, edge: 0.75, fresh: [0.56, 0.55, 0.54], clods: 1, floor: 0.6 },
  ash: { deep: 2.2, edge: 0.5, fresh: [0.5, 0.45, 0.43], clods: 0.8, floor: 0.9 }, regolith: { deep: 2, edge: 0.7, fresh: [0.62, 0.63, 0.67], clods: 0.9, floor: 0.97 }, snow: { deep: 3.6, edge: 1, rim: 0.5, fresh: [0.66, 0.8, 0.98], clods: 1.2, floor: 0.76 },
};

/** a veil is loose, dry grains: paler than the ground */
export const veilColor = (hex: string) => '#' + new THREE.Color(hex).lerp(new THREE.Color('#ffffff'), 0.3).getHexString();

const sandOf = (more: number) => { const t = courseSandTones(); return t && { ...t, more }; };
export function groundOptions(i: number, theme: ThemeDef, l: GroundLevel): SurfaceOpts {
  const t = SURFACES[i].tex!, rain = theme.ambient === 'rain';
  // The baked soil of the desert. Its relief was a share of the tile, 56 cm on nine metres, and from the chase camera the ripples of the scan stood up like
  // fur (Mos-Espa-Arena at 68 %, issue #33). Crusted soil is 5 to 10 cm deep, and its grain does not shade as strongly as rock.
  const baked = l.core && i === SURF.sand && !!courseSandTones();
  // Snow had the same fault: the hollows of the scan became 40 cm deep and the field looked like a lumpy blanket. Powder is smooth, its grain is millimetres.
  const snowy = l.core && t.kind === 'snow';
  // … and so had the beach of Aquilaris: ripples the water left are 2 to 4 cm high, not 50.
  const shore = l.core && SURFACES[i].id === 'beach';
  return {
    core: l.core, pan: l.core && SURFACES[i].id === 'crust' ? 'crust' : undefined,
    wooded: l.core && theme.id === 'jungle' && !SURFACES[i].flat && !['water', 'swamp', 'sand', 'beach'].includes(SURFACES[i].id) ? true : undefined,
    drifted: l.core && ['sand', 'dunes', 'rock', 'plateau', 'gravel', 'dirt'].includes(SURFACES[i].id) ? sandOf(i === SURF.dunes ? 0.3 : 0) : undefined, // (deep sand is sand from edge to edge)
    formation: t.kind === 'ice' ? 'ice' : t.kind === 'oovoRoad' ? 'deck' : 'sediment',
    aggregate: SURFACES[i].flat || t.kind === 'ice' || t.kind === 'snow' || i === SURF.deck ? 0 :
      i === SURF.gravel || i === SURF.rock || i === SURF.basalt ? 1 : i === SURF.dunes ? 0.39 : 0.86,
    worldUV: true, cloud: theme.clouds * 0.4, parallax: l.plx * (t.kind === 'ice' || SURFACES[i].flat ? 0.02 : i === SURF.deck ? 0.041 : i === SURF.dunes ? 0.011 : snowy ? 0.006 : baked ? 0.008 : shore ? 0.007 : 0.062), // (a share of the tile: on the 15 m of deep sand 0.062 was a metre of relief, and seen flat it looked like fur)
    layers: l.layers, macro: snowy ? 0.1 : 0.2, detail: snowy ? 0.12 : baked ? 0.15 : shore ? 0.17 : l.core && i === SURF.dunes ? 0.14 : 0.36, detailScale: 3.7, bump: l.bump,
    normalScale: snowy ? 0.34 : baked ? 0.6 : shore ? 0.42 : l.core && i === SURF.dunes ? 0.3 : t.normal ?? 1, roughness: t.rough ?? 1, metalness: t.metal ?? 0, micro: baked ? 0.27 : snowy ? 0.7 : shore ? 0.3 : 0.5, microScale: [5, 5], detailKind: i === SURF.deck ? 'grit' : detailKindForTheme(theme.id),
    envMapIntensity: t.env ?? (shore ? 0.5 : 0.7), wet: shore ? 0.72 : t.wet ?? (rain ? 0.4 : 0), rain, puddles: shore ? 0.43 : 0.34, tide: shore ? 0.9 : undefined, emissive: t.emissive, emissiveIntensity: t.glow ?? 1.5,
    snow: l.core && theme.id === 'crystal' && ['rock', 'plateau', 'gravel'].includes(SURFACES[i].id) ? 1.25 : undefined, // (moraine under hoar frost: bare it looked like a worn tarmac road, plan step 2R)
    even: snowy ? 0.82 : undefined, glint: t.glint ?? 0, glacier: l.core && i === SURF.icelake ? GLACIER.lake : l.core && (i === SURF.ice || i === SURF.crystal) ? GLACIER.field : undefined,
    sand: l.sand, furrow: l.sand && FURROW[SURFACES[i].id] ? { ...FURROW[SURFACES[i].id], tile: t.tile } : undefined,
    // (spindrift: the veils over snow, powder and ice are snow)
    drift: l.sim > 0 && t.drift ? { color: t.driftColor ?? veilColor(surfacePalette(theme.id, SURFACES[i])[2]), amount: t.drift, tint: t.kind === 'snow' || t.driftColor ? DRIFT_SNOW : undefined } : undefined,
  };
}
