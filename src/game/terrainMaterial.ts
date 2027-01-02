import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { iceSheet } from './render/glacier';
import { FOLDS } from './canyon';
import { detailKindForTheme, detailNormalTexture, heightSpan, lavaDetailTexture, macroTexture, type TexSet } from './textures';
import { FINER, TEXEL, deposits, patches, settleEdge } from './groundSampling';
import { forestCover, mossRock } from './render/forestFloor';
import { OILED, oilFilm } from './render/refineryGround';
import { lavaLand } from './render/lavaGround';
import { calmGloss, groundRelief, poolWaves, RELIEF, runoff, RUNOFF_TINT, soaked, WEATHER, TO_SUN } from './render/surface';
import { TUNE } from './render/tuning';
import { SLOPE_MAX, type ErosionMap } from './terrainErosion';
import { sheetPoint, sheetShown, type OceanLook, type SeaDepth } from './ocean';
import type { NearInputs } from './nearGround';
import type { WaveLook } from './waterDeck';
import type { LavaLook } from './lavaDeck';
import { bubbleAt, crust, meltLight, raftAt } from './lavaCrust';
import { brook, STREAMS } from './streams';
import { blownSand, hillBeds, type SandTones } from './render/desertFloor';
import { duneLayer, type DuneMap } from './duneSand';
import { WIND_DIR, type SeaState } from './seaState';

// TSL typings are stricter than the runtime → loosely typed on purpose (see CLAUDE.md)
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const {
  abs, attribute, cameraPosition, clamp, color, cos, cross, dFdx, dFdy, dot, faceDirection, float, floor, fract, fwidth, int, length, max, min, mix, normalWorld, normalWorldGeometry, normalize, oneMinus, positionGeometry,
  positionLocal, positionView, positionWorld, select, sin, smoothstep, step, texture, time, transformNormalToView, uniform, uv, vec2, vec3, vec4, vertexColor,
Fn, exp,
} = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
const ssInv = (a: number, b: number, x: N) => oneMinus(smoothstep(b, a, x));

/**
 * Singularity-free, derivative-free world-space normal perturbation: minimum cross length is 0.436
 * on every point of the sphere (flat ground, vertical cliffs, and overhangs — zero NaN/flips).
 */
function xzNormalToView(nW: N, nxy: N, nz: N) {
  const Nn = normalize(nW);
  const ref = select(abs(Nn.x).greaterThan(0.9), vec3(0.0, 1.0, 0.0), vec3(1.0, 0.0, 0.0));
  const B = normalize(cross(ref, Nn)); // on flat ground N=(0,1,0): (1,0,0)×(0,1,0) = (0,0,1)
  const T = cross(Nn, B);              // on flat ground: (0,1,0)×(0,0,1) = (1,0,0)
  return transformNormalToView(normalize(T.mul(nxy.x).add(B.mul(nxy.y)).add(Nn.mul(nz))));
}

export interface StrataDef { c: [number, number, number][]; band: number; amount: number; /** beds bent into chevrons (`foldAt`, canyon.ts) instead of level ones */ folded?: boolean; /** ore in the joints: colour (multiplier) and how much of it */ vein?: [number, number, number, number] }
export const STRATA: Record<string, StrataDef> = {
  oovo: { band: 11.2, amount: 0.65, c: [[1.14, 1.18, 1.19], [0.69, 0.74, 0.84], [0.91, 0.92, 0.98], [0.73, 0.68, 0.64]] },
  desert: { band: 8.5, amount: 0.95, c: [[1.3, 1.22, 1.1], [1.02, 0.91, 0.79], [0.82, 0.65, 0.54], [0.68, 0.6, 0.57]] },
  mesa: { band: 6.5, amount: 1.0, vein: [0.66, 0.34, 0.24, 0.8], c: [[1.24, 1.14, 1.04], [1.0, 0.84, 0.74], [0.8, 0.61, 0.52], [0.6, 0.5, 0.47]] },
  ice: { band: 6.5, amount: 0.62, folded: true, c: [[1.16, 1.14, 1.1], [1.0, 0.98, 0.95], [0.84, 0.83, 0.82], [1.08, 0.98, 0.86]] },
  lava: { band: 5, amount: 0.78, c: [[1.06, 1.02, 0.98], [0.82, 0.8, 0.78], [0.64, 0.635, 0.63], [1.12, 0.99, 0.9]] },
  malastare: { band: 7.5, amount: 0.84, c: [[1.16, 1.1, 0.96], [0.96, 0.92, 0.82], [0.8, 0.76, 0.67], [0.66, 0.63, 0.57]] },
  jungle: { band: 9.5, amount: 0.5, c: [[1.08, 1.06, 1], [0.94, 0.92, 0.86], [0.84, 0.82, 0.76], [0.74, 0.73, 0.67]] }, // (limestone in banks; it was green like everything else)
  crystal: { band: 5.5, amount: 0.5, c: [[1.08, 1.1, 1.14], [0.93, 0.96, 1.0], [0.79, 0.83, 0.88], [0.69, 0.73, 0.79]] },
  aquilaris: { band: 7.5, amount: 0.68, c: [[1.08, 1.07, 1.02], [0.94, 0.92, 0.86], [0.82, 0.8, 0.75], [0.7, 0.72, 0.7]] },
};

export interface TerrainLayers {
  gravel: string[]; basin: string[]; basinRough: number; basinMetal: number; basinEmissive?: string;
  cliff?: string[]; crestTint?: [number, number, number]; crestRough?: number; ledgeColor?: string; ledgeAmt?: number;
}
const LAYERS: Record<string, TerrainLayers> = {
  oovo: { gravel: ['#3c3e44', '#5a5c64', '#7e8088'], basin: ['#2e3036', '#44464e', '#5c5e66'], basinRough: 0.92, basinMetal: 0, cliff: ['#34363c', '#55575f', '#7c7e86'], crestTint: [1.1, 1.1, 1.12], crestRough: 0.9 },
  desert: { gravel: ['#7c6853', '#9f8970', '#c1ab90'], basin: ['#b3ab9d', '#cec8bf', '#e6e1d8'], basinRough: 0.86, basinMetal: 0, crestTint: [1.12, 1.08, 1.0], crestRough: 0.88, ledgeColor: '#c9b696', ledgeAmt: 0.55 },
  mesa: { gravel: ['#6c5143', '#8d705f', '#b09280'], basin: ['#b09c8a', '#c9b8a6', '#e0d3c3'], basinRough: 0.86, basinMetal: 0, crestTint: [1.14, 1.06, 0.98], crestRough: 0.86, ledgeColor: '#b5957c', ledgeAmt: 0.52 },
  ice: { gravel: ['#525e6a', '#748290', '#9aa8b6'], basin: ['#427496', '#76a6c8', '#bedef4'], basinRough: 0.16, basinMetal: 0.08, cliff: ['#45423f', '#7f7a73', '#b4ada3'], crestTint: [1.06, 1.09, 1.14], crestRough: 0.58, ledgeColor: '#eef5fc', ledgeAmt: 0.85 },
  jungle: { gravel: ['#463c2c', '#645642', '#86745e'], basin: ['#1c1a11', '#332d1e', '#4b442f'], basinRough: 0.34, basinMetal: 0, crestTint: [1.06, 1.05, 0.96], crestRough: 0.76, ledgeColor: '#3d451c', ledgeAmt: 0.72 },
  // (step 2M: no green on rock and ground. A dried crust, oily rock, sulphur on the ledges; the pools at the methane are black with oil)
  malastare: { gravel: ['#453f33', '#655d4b', '#898069'], basin: ['#15130d', '#262116', '#3d3520'], basinRough: 0.18, basinMetal: 0.04, crestTint: [1.12, 1.07, 0.9], crestRough: 0.82, ledgeColor: '#a08a3c', ledgeAmt: 0.58 },
  lava: { gravel: ['#141414', '#262524', '#3d3b39'], basin: ['#0a0909', '#151413', '#24211f'], basinRough: 0.38, basinMetal: 0.04, basinEmissive: '#ff5210', crestTint: [1.05, 1.02, 0.99], crestRough: 0.9, ledgeColor: '#6b6763', ledgeAmt: 0.62 },
  crystal: { gravel: ['#39414a', '#5c6670', '#8a959f'], basin: ['#3c6b81', '#77a6ba', '#c6e1ec'], basinRough: 0.18, basinMetal: 0.06, cliff: ['#24292e', '#464d56', '#747d87'], crestTint: [1.05, 1.07, 1.1], crestRough: 0.52, ledgeColor: '#eff5fa', ledgeAmt: 0.85 },
  aquilaris: { gravel: ['#6a6256', '#8e8474', '#b4aa98'], basin: ['#7c6d56', '#988870', '#b4a690'], basinRough: 0.3, basinMetal: 0, cliff: ['#4e4a40', '#7a7464', '#a49c88'], crestTint: [1.1, 1.08, 1.02], crestRough: 0.8, ledgeColor: '#527848', ledgeAmt: 0.55 },
};
export const layersFor = (id: string): TerrainLayers => LAYERS[id] ?? { gravel: ['#3a3a3a', '#555555', '#777777'], basin: ['#444444', '#555555', '#666666'], basinRough: 0.5, basinMetal: 0 };

/** `foldAt` of canyon.ts for the shader */
const foldOf = (xz: N): N => { let y: N = float(0); for (const { amp, long, turn: [a, b] } of FOLDS) { const q = xz.x.mul(a).add(xz.y.mul(b)).div(long).add(sin(xz.x.mul(b).sub(xz.y.mul(a)).div(long * 1.7)).mul(0.3)), d = abs(fract(q).sub(0.5)).mul(4).sub(1); y = y.add(d.mul(d.mul(d).mul(-0.24).add(1.24)).mul(amp)); } return y; };
export function strataTint(def: StrataDef | null | undefined): N {
  if (!def) return vec3(1);
  const wp = positionWorld; const m = macroTexture();
  const ridge = texture(m, wp.xz.mul(1 / 180));
  const fault = texture(m, wp.xz.add(wp.y.mul(vec2(0.33, -0.46))).mul(1 / 47));
  const warp = ridge.r.mul(1.65).add(fault.g.mul(0.38));
  // Vary bed thickness along a cliff. Subpixel layers fade into the matrix
  // rather than crawling along the distant skyline.
  const altitude = (def.folded ? wp.y.add(foldOf(wp.xz)) : wp.y).div(def.band);
  const yBand = altitude.add(warp).add(sin(altitude.mul(1.627).add(ridge.g.mul(3.4))).mul(0.191)).add(fault.r.sub(0.5).mul(0.197));
  // Displace sediment layers along intermittent, tilted joints. Avoid periodic
  // straight lines, including the former discontinuity at fract(yBand) = 0.
  const fracture = fault.g.sub(0.52).add(ridge.b.sub(0.5).mul(0.42));
  const strata = yBand.add(smoothstep(-0.036,0.036,fracture).mul(fault.b).mul(0.32));
  const b = fract(strata);
  const cols = def.c.map(c => vec3(c[0], c[1], c[2]));
  let t = mix(cols[0], cols[1], smoothstep(0.2, 0.27, b));
  t = mix(t, cols[2], smoothstep(0.5, 0.57, b));
  if (cols[3]) t = mix(t, cols[3], smoothstep(0.76, 0.83, b));
  t = mix(t, cols[0], smoothstep(0.91,1.0,b));
  const seam1 = oneMinus(smoothstep(0.0, 0.024, abs(b.sub(0.49)))).mul(0.3);
  const seam2 = oneMinus(smoothstep(0.0, 0.018, abs(b.sub(0.79)))).mul(0.2);
  const narrow = abs(fract(strata.mul(4.31).add(fault.r.mul(0.45))).sub(0.5));
  const footprint = fwidth(strata);
  const visible = ssInv(0.14, 0.022, footprint);
  const breakUp = smoothstep(0.29, 0.697, fault.b);
  const crumb = ssInv(0.093, 0.009, narrow).mul(0.327).mul(visible).mul(breakUp);
  const split = ssInv(0.028, 0.001, abs(fracture)).mul(breakUp).mul(visible);
  const lip = ssInv(0.024, 0.003, abs(fracture.sub(0.034))).mul(breakUp).mul(visible);
  t = t.mul(oneMinus(max(seam1, seam2).mul(visible))).mul(oneMinus(crumb))
    .mul(oneMinus(split.mul(0.37))).add(cols[0].mul(lip.mul(0.156)));
  if (def.vein) t = mix(t, vec3(def.vein[0], def.vein[1], def.vein[2]), ssInv(0.075, 0.012, abs(fracture.add(0.12).add(fault.b.sub(0.5).mul(0.05)))).mul(breakUp).mul(visible).mul(def.vein[3]));
  const average = cols.reduce((acc, c) => acc.add(c)).div(cols.length);
  t = mix(t, average, smoothstep(0.092, 0.4, footprint));
  return mix(vec3(1), t, float(def.amount).mul(ridge.g.mul(0.552).add(0.619)));
}

/** Shadows of the clouds with a photographic sky (next chain): `photo` 1 = `amount` counts, measured in the picture that hangs above, instead
 *  of the value of the world. A clear sky throws none. */
export const CLOUDS = { photo: uniform(0), amount: uniform(0) };
export function cloudShade(amount: number): N {
  if (amount <= 0) return float(1);
  const wp = positionWorld.xz; const m = macroTexture();
  const n = texture(m, wp.mul(1 / 1500).add(vec2(time.mul(0.0055), time.mul(0.003)))).r.mul(0.65)
    .add(texture(m, wp.mul(1 / 520).add(vec2(time.mul(0.008), 0.3))).g.mul(0.35));
  return oneMinus(smoothstep(0.5, 0.66, n).mul(mix(float(amount), CLOUDS.amount, CLOUDS.photo)));
}

/** 2026-12-05 – glint grains: loose, crystalline ground (sand, snow, ice, moon dust) carries a sparse set of mirror grains, each
 *  tilted its own way. A grain flashes when it throws the sun (or a lamp) at the camera – real specular light: it is shadowed, it
 *  wanders as the camera moves, and it needs no emissive term. Returns the mask of the grains (0 … 1) and their tilt in tangent
 *  space (x, y). Grains are `1 / GLINT_CELLS` m apart and fade out where one is smaller than a pixel (30 m).
 *  A grain is deliberately rough enough to sit outside the SSR mirror gate: reflections stay on puddles, ice and metal. */
export const GLINT_CELLS = 22, GLINT_ROUGH = 0.59;
/** Glint grains on the land beside the track, by world (the ground layer of `terrainMaterial`): sand, snow, moon dust, crystal dust,
 *  volcanic glass. The surfaces of the track carry their own amount (`SurfaceDef.tex.glint`). */
export const TERRAIN_GLINT: Record<string, number> = { desert: 0.6, mesa: 0.55, ice: 0.9, oovo: 0.55, crystal: 0.6, lava: 0.25, aquilaris: 0.4 };
export function glintGrains(wxz: N, dist: N): { m: N; tilt: N } {
  const gp = wxz.mul(GLINT_CELLS), cell = floor(gp), f = fract(gp).sub(0.5);
  const cm = cell.sub(floor(cell.div(1024.0)).mul(1024.0)); // (the hash repeats every 39 m: small numbers, the same on every GPU)
  const h1 = fract(sin(dot(cm, vec2(12.9898, 78.233))).mul(43758.5453)), h2 = fract(sin(dot(cm, vec2(39.346, 11.135))).mul(24634.6345));
  const h3 = fract(h1.mul(91.7).add(h2.mul(17.3)));
  const grain = step(0.92, h1).mul(oneMinus(smoothstep(0.13, 0.28, length(f)))); // sparse, small grains – no glitter carpet
  const pixel = fwidth(gp);
  const resolved = ssInv(0.57, 0.19, max(pixel.x, pixel.y));
  return { m: grain.mul(resolved).mul(ssInv(16.0, 4.0, dist)).mul(0.46), tilt: vec2(h2, h3).mul(2).sub(1).mul(0.21) };
}

/** 2026-12-05 – drifting sand: the wind drives thin veils of grains over loose ground – soft wisps that snake along the wind, in two
 *  layers that travel at different speeds, thicker where a gust passes. Returns how much of the ground a veil hides (0 … 1).
 *  The game sets `DRIFT` every frame: `shift` = the way the veils have travelled (metres, along `WIND_DIR`), `amount` = 0 (still air)
 *  … 1 (storm). No texture of its own: four reads of the macro noise – its two cloud channels. (Tried and dropped: the ridged
 *  channel, stretched twelve to one. Its crests are thin straight lines; the veils looked like white paint strokes on the sand.) */
export { WIND_DIR };
export const DRIFT: { shift: { value: THREE.Vector2 }; amount: { value: number } } = { shift: uniform(new THREE.Vector2(0, 0)), amount: uniform(0) };
/** Loose ground beside the track with drifting sand, by the world's kind of ground (`ThemeDef.ground`). */
export const DRIFT_GROUND = ['sand', 'snow'];
/** The noise of the veils (0.6 × the slow layer + 0.5 × the fast one) counts as a veil from here … to here – measured on the macro
 *  texture, the sum lies above 0.62 on 30 % of the ground, above 0.67 on 15 % and above 0.73 on 5 %: wisps with a small dense core ·
 *  how much of the ground's colour a full veil replaces. */
export const DRIFT_EDGE: [number, number] = [0.6, 0.78], DRIFT_TINT = 0.18;
/** … and a veil of snow (spindrift over snow, powder and ice): white on white needs more to be seen */
export const DRIFT_SNOW = 0.78;
export function driftVeil(wxz: N, dist: N, snow = false): N {
  const m = macroTexture(), sh = DRIFT.shift as unknown as N, amt = DRIFT.amount as unknown as N;
  const p1 = wxz.sub(sh), p2 = wxz.sub(sh.mul(1.7));
  // along and across the wind
  const a1 = p1.x.mul(WIND_DIR[0]).add(p1.y.mul(WIND_DIR[1])), c1 = p1.y.mul(WIND_DIR[0]).sub(p1.x.mul(WIND_DIR[1]));
  const a2 = p2.x.mul(WIND_DIR[0]).add(p2.y.mul(WIND_DIR[1])), c2 = p2.y.mul(WIND_DIR[0]).sub(p2.x.mul(WIND_DIR[1]));
  const bend = texture(m, vec2(a1.mul(1 / 190), c1.mul(1 / 80))).r.sub(0.5).mul(10.0); // the streaks snake: a slow sideways wander, metres
  const slow = texture(m, vec2(a1.mul(1 / 90), c1.add(bend).mul(1 / 16))).r; // wisps of some 18 m × 3 m, with finer strands in them
  const fast = texture(m, vec2(a2.mul(1 / 44), c2.add(bend.mul(0.6)).mul(1 / 10)).add(0.37)).g; // a second layer, 11 m × 2.5 m
  const gust = texture(m, vec2(a1.mul(1 / 330), c1.mul(1 / 210)).add(0.11)).g; // patches in which the sand is on the move
  const on = smoothstep(amt.mul(-0.45).add(0.62), amt.mul(-0.45).add(0.82), gust);
  const density = slow.mul(0.6).add(fast.mul(0.5));
  // Snow still sweeps the ice. For dust this is only a distant contact trace,
  // tapering out before the actual moving billows near the cockpit.
  const cover = snow ? smoothstep(DRIFT_EDGE[0], DRIFT_EDGE[1], density)
    : smoothstep(0.71, 0.87, density).mul(smoothstep(58, 128, dist)).mul(smoothstep(0.42, 0.72, gust));
  return cover.mul(on).mul(amt).mul(ssInv(320.0, 120.0, dist));
}

export interface TerrainMatOpts {
  themeId: string; ground: TexSet; gravel: TexSet; rock: TexSet; basin: TexSet; layers: TerrainLayers;
  strata: StrataDef | null | undefined; cloud: number; bump: boolean; waterY?: number;
  rockScale?: number; emissive?: string; emissiveIntensity?: number; meanElevation?: number;
  /** Session 20: UV multiplier of the ground layer (mesh UVs tile every 30 m; photo sets need ~11 m) */
  groundScale?: number;
  /** 2026-12-05: glint grains on the loose ground layer (0 = none … 1), see `glintGrains` */
  glint?: number;
  /** 2026-12-05: colour of the veils of sand the wind drives over the loose ground layer ('#rrggbb'), see `driftVeil` – none without it */
  drift?: string;
  /** next chain (plan step 1H): real depth of the loose ground up to 25 m from the eye. 1 = two looks, 2 = a march with the shadow it throws on itself */
  relief?: 0 | 1 | 2;
  /** the fine rings round the camera (nearGround.ts): they bring position, normal, colour and splat themselves */ near?: NearInputs;
  /** true inside the square those rings cover: the terrain mesh leaves it out */ hole?: N;
  /** what water made of the land, see `landMap` */ land?: ReturnType<typeof landMap>;
  /** next chain (plan step 2E): what runs in the valleys of that map, see streams.ts */ streams?: (typeof STREAMS)[string];
  /** films of oil run down the rock (render/refineryGround.ts) */ oily?: boolean;
  /** the desert: sand the wind has laid over the land (render/desertFloor.ts). A negative first weight of the splat asks for more of it */ drifted?: SandTones;
  /** the floor of the rain forest: litter and moss on the ground, moss on the rock (render/forestFloor.ts) */ wooded?: boolean;
  /** next chain: gloss that does not flicker where the relief is finer than a pixel, hollows that see less sky, water streaks on rock */ calm?: boolean;
  /** next chain, worlds with rain: the country gets as wet as the road (`WEATHER.wet`), with puddles where it is level */ rain?: boolean;
  /** the dunes of a course, soft sand over whatever lies there */ sand?: DuneMap;
  /** Rock that stands as a shell in front of the land (the walls of a canyon). A bend of the road shows some of them from behind: only the ledges faced the driver then and hung in the
   *  air as slivers, the mountain behind them in between (issue #48, 2026-12-31). Such rock is drawn from both sides, its back lit like a face of its own. */
  shell?: boolean;
  /** steep land is glacier ice (Ilum, plan step 2R), dark rock only where it has broken away: the number of `iceSheet`, -0.2 = most of the wall */ icy?: number;
  /** how much of the ground's colour a full veil replaces (default `DRIFT_TINT`) */
  driftTint?: number;
}

/** The maps of the erosion for the material: slope x, slope z, water, open sky – one texture, a texel per cell. */
export function landMap(e: ErosionMap): { tex: THREE.DataTexture; x0: number; z0: number; cell: number; nx: number; nz: number } {
  const n = e.nx * e.nz, d = new Uint8Array(n * 4); for (let k = 0; k < n; k++) { d[k * 4] = e.slope[k * 2]; d[k * 4 + 1] = e.slope[k * 2 + 1]; d[k * 4 + 2] = e.flow[k]; d[k * 4 + 3] = e.sky[k]; }
  const tex = new THREE.DataTexture(d, e.nx, e.nz, THREE.RGBAFormat); tex.name = 'Landkarte'; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = true; tex.needsUpdate = true;
  return { tex, x0: e.x0, z0: e.z0, cell: e.cell, nx: e.nx, nz: e.nz };
}

export function terrainMaterial(o: TerrainMatOpts) {
  const snowy = o.themeId === 'ice' || o.themeId === 'crystal'; // (snow holds on its slopes and ledges)
  // The four grounds arrive as layers of arrays (`stackSets`): two or four textures instead of eight, which leaves room for the two lamps
  // that cast shadows in a race. Gravel and crust on a volcano share the basalt relief. Counted for every world in tools/ci/shaderlimits.ts.
  const layered = (set: TexSet, key: 'map' | 'normalMap', at: N): N => { const t = texture(set[key], at); return (set.layer === undefined ? t : t.depth(int(set.layer))).bias(FINER); };
  const volcanic = o.themeId === 'lava';
  const mat = new THREE.MeshStandardNodeMaterial(); mat.roughness = 1; mat.metalness = 0; mat.envMapIntensity = 0.78;
  if (o.shell) { mat.side = THREE.DoubleSide; mat.shadowSide = THREE.BackSide; /* (as before: with both sides in the shadow map lit rock would shade itself) */ }
  // (the core asks the mesh how steep the ground is, never the finished normal: colour, gloss, occlusion and the normal itself share these
  //  weights, and three writes a name twice when one of them is worked out while the normal is still being made – WebGPU refuses that shader)
  const wp = positionWorld, dist = length(positionView);
  // Far away the mesh is too coarse for the valleys: there the slope comes from the erosion map, pixel by pixel (2026-12-26, plan step 2A).
  const G = o.near ?? { splat: attribute('aSplat', 'vec4'), uv: uv(), tint: vertexColor(), normal: normalWorldGeometry };
  if (o.near) { mat.positionNode = o.near.position; mat.userData.world = true; } else if (o.hole) mat.maskNode = o.hole.not();
  let nW: N = normalize(o.calm || o.land ? G.normal : normalWorld), sp: N = G.splat, openSky: N = null, ridge: N = null;
  if (o.land) {
    const q = o.land, at = wp.xz.sub(vec2(q.x0, q.z0)).div(q.cell).add(0.5).div(vec2(q.nx, q.nz)), map = texture(q.tex, at), rim = min(min(at.x, at.y), min(oneMinus(at.x), oneMinus(at.y)));
    const far = smoothstep(110, 430, dist).mul(smoothstep(0.0, 0.03, rim)), sl = map.xy.sub(128 / 255).mul(255 / 127 * SLOPE_MAX), water = map.z.mul(far);
    nW = normalize(mix(nW, normalize(vec3(sl.x.negate(), 1, sl.y.negate())), far)); openSky = mix(float(1), clamp(map.w.mul(1.5).add(0.25), 0.55, 1.22), far.mul(0.8));
    // (snow lies deep and bright in the gullies; what stands high in the wind is swept to the slate)
    if (snowy) { openSky = mix(float(1), clamp(map.w.mul(0.5).add(0.74), 0.86, 1.06), far.mul(0.8)); ridge = smoothstep(0.47, 0.62, map.w).mul(far); }
    sp = vec4(max(sp.x, smoothstep(0.25, 0.75, water).mul(0.8)), o.themeId === 'lava' || o.themeId === 'jungle' ? max(sp.y, smoothstep(0.55, 0.9, water).mul(0.85)) : sp.y, sp.z, sp.w.mul(oneMinus(far.mul(0.6))));
  }
  // Bare hillsides of the desert: the beds of the walls go on through them. (Walls, rims and drifts are meshes with a shape of their own.)
  const shaped = /^(canyonWall|landRim|wallDrift)$/, beds = o.drifted && o.calm && !o.near ? hillBeds(wp, nW, (o.strata?.band ?? 8) * 0.52, uniform(1).onObjectUpdate(({ object }: N) => shaped.test(object?.name ?? '') ? 0 : 1)) : null;
  if (beds) mat.userData.byName = shaped; // (what is drawn together must agree in this, see render/herd.ts)
  if (beds) { nW = beds.face; sp = vec4(sp.x, sp.y, sp.z, sp.w.mul(mix(float(1), beds.riser, beds.seen))); }
  const uvG = G.uv.mul(o.groundScale ?? 1); const m = macroTexture();
  const mv = texture(m, G.uv.mul(0.0931)).r.mul(0.6).add(texture(m, G.uv.mul(0.0217).add(0.37)).g.mul(0.4));
  const kind = detailKindForTheme(o.themeId);
  const warp = texture(m, wp.xz.mul(1 / 76)).rg.sub(0.5);
  const groundAt = uvG.add(warp.mul(0.146)), groundField = patches(groundAt, 0.426), perMetre = (o.groundScale ?? 1) / 30; // (mesh UVs: one tile every 30 m)
  // Loose ground and gravel have depth near the eye. The rock keeps its place: its projections run along the wall, not along the ground.
  const full = (h: N, set: TexSet): N => { const [lo, hi] = heightSpan(set); return clamp(h.sub(lo).div(hi - lo), 0, 1); };
  const dune = o.sand ? duneLayer(o.sand, wp.xz, normalize(G.normal)) : null;
  let sunk: N = null, sandy: N = null;
  if (o.relief) {
    const gx = dFdx(groundAt), gy = dFdy(groundAt), sx = dFdx(wp.xz).div(7.2), sy = dFdy(wp.xz).div(7.2), stony = clamp(sp.x, 0, 1);
    const tall = (move: N): N => {
      const loose = full(groundField.height(o.ground.map, move.mul(perMetre), gx, gy, o.ground.layer), o.ground);
      const t = texture(o.gravel.map, wp.xz.add(warp.mul(3.78)).add(move).div(7.2)), stones = full((o.gravel.layer === undefined ? t : t.depth(int(o.gravel.layer))).grad(sx, sy).a, o.gravel);
      return mix(loose, stones, stony);
    };
    // (none on a slope that is rock anyway. The normal of the mesh, not `normalWorld`: that one is made from this very relief, and asking
    //  for it here made three write half of the material twice – WebGPU refused the shader)
    const level = smoothstep(0.62, 0.88, normalize(G.normal).y).mul(dune ? oneMinus(dune.share) : 1); // (no stones to look into under a dune)
    sunk = groundRelief({ height: tall, depth: mix(float(0.05), float(0.085), stony).mul(level), full: o.relief > 1 });
    // (under blown sand the stones throw no shadow: it lay over them in colour only, and their shadows made it look like fur)
    mat.receivedShadowNode = ((light: N) => light.mul(sandy ? mix(sunk.sun, float(1), sandy.mul(0.92)) : sunk.sun)) as N; mat.userData.relief = RELIEF;
  }
  const moved = (scale: number): N => (sunk ? sunk.move.mul(scale) : undefined);
  const ground = groundField.sample(o.ground, moved(perMetre));
  const gT = ground.albedo, gNrm = ground.normal;
  const dust = deposits(m, wp.xz, kind, gT.a, float(0.951));
  const still = wp.xz.add(warp.mul(3.78)).add(dust.drift.mul(1.144)), bed = sunk ? still.add(sunk.move) : still;
  const uvR = bed.mul(1 / 7.2); const rT = layered(o.gravel, 'map', uvR);
  const rNT = layered(volcanic ? o.ground : o.gravel, 'normalMap', uvR);
  const basin = patches(bed.mul(1 / 17.5), 0.68).sample(o.basin);
  const bT = basin.albedo, bNT = volcanic ? gNrm : basin.normal;
  const ts = o.rockScale ?? 1 / 19;
  // A steep face can share a flat rim vertex. Include a top projection so
  // horizontal ledges do not go black where both wall weights approach zero.
  const bx = nW.x.mul(nW.x), bz = nW.z.mul(nW.z), by = nW.y.mul(nW.y);
  const rockWarp = texture(m, wp.xz.add(wp.y.mul(0.571)).mul(1/139)).rg.sub(0.5);
  const uvKx = wp.zy.mul(ts).add(rockWarp.mul(0.57)), uvKz = wp.xy.mul(ts).sub(rockWarp.mul(0.631));
  const uvKy = bed.mul(ts).add(rockWarp.mul(0.27));
  const rockSample = (key: 'map' | 'normalMap') => layered(o.rock, key, uvKx).mul(bx).add(layered(o.rock, key, uvKz).mul(bz)).add(layered(o.rock, key, uvKy).mul(by));
  const kT = rockSample('map'), kNT = rockSample('normalMap');

  const dTex = detailNormalTexture(kind);
  const lunar = kind === 'regolith';
  let detMid: N = texture(dTex, wp.xz.mul(lunar ? 1 / 91 : 1 / 9.5).add(warp.mul(lunar ? 0.048 : 0.35)));
  const fx = sunk ? wp.x.add(sunk.move.x) : wp.x, fz = sunk ? wp.z.add(sunk.move.y) : wp.z;
  const fineUV = vec2(fx.mul(0.83).sub(fz.mul(0.558)), fx.mul(0.558).add(fz.mul(0.83)))
    .mul(1 / 1.93).add(dust.drift.mul(0.31));
  let detFine: N = texture(dTex, fineUV).bias(FINER.add(0.61));
  const midF = float(o.bump ? (lunar ? 0.88 : 0.38) : 0).mul(ssInv(lunar ? 370 : 182, 22, dist));
  const microF = float(o.bump ? 0.46 : 0).mul(ssInv(48.0, 6.0, dist.div(TUNE.reach))).mul(ssInv(0.088,0.016,length(fwidth(fineUV))));

  const gC = gT.rgb.mul(mix(float(0.71), float(1.19), mv)).mul(dust.tone);
  const rC = rT.rgb.mul(mix(float(0.84), float(1.14), mv));
  const bC = bT.rgb.mul(mix(float(0.88), float(1.1), mv));
  let kC: N = kT.rgb.mul(strataTint(o.strata));
  const ice = o.icy !== undefined && o.calm ? iceSheet(o.icy) : null;

  const slope = oneMinus(clamp(nW.y, 0.0, 1.0));
  const resolved = ssInv(2.4, 0.16, length(fwidth(wp.xz)));
  const swept: N = ridge ? ridge.mul(smoothstep(0.075, 0.19, slope)).mul(smoothstep(0.34, 0.56, kT.a.mul(0.55).add(mv.mul(0.45)))) : null;
  let ledgeW: N = float(0);
  if (o.layers.ledgeColor && (o.layers.ledgeAmt ?? 0) > 0) {
    const snowline = snowy ? smoothstep(-25, 65, wp.y.sub(o.meanElevation ?? 0).add(mv.sub(0.5).mul(34))) : float(0);
    const crest = kT.a.add(mv.mul(0.2)).add(snowline.mul(0.29));
    // (high mountains: snow slides off what is steep and the wind takes it from the ridges, dark slate comes out)
    const steepest = snowy ? 0.3 : 0.49;
    ledgeW = ssInv(steepest, snowy ? 0.1 : 0.13, slope).mul(smoothstep(0.22, 0.81, crest)).mul(o.layers.ledgeAmt!).mul(swept ? oneMinus(swept.mul(0.9)) : 1);
    // Storms plaster snow on rough rock too: it sticks in the hollows of the slate, thick low down and where the wall leans back, never on an overhang
    if (snowy && o.calm) { const sticks = smoothstep(0.44, 0.7, kT.a.oneMinus().mul(0.62).add(mv.mul(0.52))).mul(ssInv(1.02, 0.42, slope)).mul(0.88); ledgeW = max(ledgeW, sticks);
      // Far above the road the peaks are white: snow lies on every step up there and runs down the wall in flutes, the ribs between them stay rock. Without it a face of 190 m
      // against the light was one grey sheet (Frostspalt-Ring at 26 %, 2026-12-30).
      const high = smoothstep(55, 170, wp.y.sub(o.meanElevation ?? 0).add(mv.sub(0.5).mul(80))), flute = texture(m, vec2(wp.x.add(wp.z).mul(1 / 104), wp.y.mul(1 / 410))).r.mul(0.62).add(kT.a.oneMinus().mul(0.3)).add(high.mul(0.2));
      ledgeW = max(ledgeW, smoothstep(0.5, 0.68, flute).mul(high).mul(ssInv(1.3, 0.62, slope)).mul(0.94)); }
    if (ice) kC = mix(kC, ice.col, ice.m);
    kC = mix(kC, color(o.layers.ledgeColor).mul(mix(float(0.85), float(1.1), mv)), ice ? ledgeW.mul(oneMinus(ice.m.mul(0.55))) : ledgeW);
  }
  const gravelBias = rT.a.sub(gT.a).mul(1.56).add(dust.bed.sub(0.17).mul(0.65)).add(dust.drift.x.mul(1.9)); // (`drift`: the belt of grit along a road wanders instead of following it like a ruler, 2C)
  const wG = settleEdge(sp.x.sub(0.055).mul(1.17), gravelBias, resolved);
  const substrate = mix(gT.a, rT.a, wG);
  const basinBias = bT.a.sub(substrate).mul(1.25).add(mv.sub(0.5).mul(0.89));
  const wB = settleEdge(sp.y, basinBias, resolved).mul(ssInv(0.26, 0.035, slope));
  // Rock by steepness. `sp.w` = the slope of the steepest face that meets in the vertex (terrain.ts): a steep face is rock in all its
  // corners, also where the vertex normal is flat (foot and rim of a low cliff) – read from the normal alone, such faces ran out
  // into sand: rock teeth along every low cliff (2026-11-23). The change to the other layers lies on the flat ground beside it.
  const stoneBias = kT.a.sub(mix(substrate, bT.a, wB)).mul(1.17).add(rockWarp.x.mul(0.72));
  const steep = max(slope, sp.w).sub(snowy && o.calm ? 0.185 : 0.095).div(0.255), // (snow holds on slopes of 35 degrees and more, sand does not)
    wK = settleEdge(swept ? max(steep, swept) : steep, stoneBias, resolved);
  const exposedBasin = wB.mul(oneMinus(wK));
  // The grain of upright rock is read along the wall. From above alone (x, z) every grain was drawn out into a streak down the face (2026-12-28).
  // Two scales, and where the desert has walls of a hundred metres also the breaks: joints that run up, partings between the beds.
  let broken: N = null;
  if (o.calm && !lunar) {
    // (one plane per point, the steeper one: grain is too fine for the change at 45 degrees to show. Its own gradients keep that line from flickering)
    const turned = step(bz, bx).toVar(), h = mix(wp.x, wp.z, turned), one = vec2(wp.z, wp.y).add(rockWarp.mul(4.7)), two = vec2(wp.x, wp.y).sub(rockWarp.mul(4.7)), at = mix(two, one, turned).toVar(), gx = mix(dFdx(two), dFdx(one), turned).toVar(), gy = mix(dFdy(two), dFdy(one), turned).toVar();
    const face = (k: number, shift: number): N => texture(dTex, at.mul(k).add(shift)).grad(gx.mul(k).mul(TEXEL), gy.mul(k).mul(TEXEL));
    detMid = mix(detMid, face(1 / 6.7, 0.21), wK); detFine = mix(detFine, face(1 / 1.61, 0.57), wK);
    if (o.drifted) {
      const seen = (at: N): N => texture(m, at).b, bent = rockWarp.mul(vec2(0.31, 0.19)), up = seen(vec2(h.mul(1 / 23), wp.y.mul(1 / 88)).add(bent)), flat = seen(vec2(h.mul(1 / 131), wp.y.mul(1 / 16.5)).add(bent).add(0.37));
      broken = smoothstep(0.74, 0.9, up).mul(0.8).max(smoothstep(0.76, 0.91, flat).mul(0.7)).mul(ssInv(420, 90, dist)).mul(wK).toVar();
    }
  }
  if (o.themeId === 'ice') mat.userData.iceMask = step(0.5, exposedBasin);

  let col: N = mix(mix(mix(gC, rC, wG), bC, wB), kC, wK);
  const oil: N = o.oily ? oilFilm().mul(wK).mul(oneMinus(ledgeW)).toVar() : null; if (oil) col = mix(col, col.mul(vec3(...OILED)), oil); // (Malastare, plan step 2M)
  if (o.wooded) { const moss = mossRock(oneMinus(slope), kT.a), floor = forestCover(wp.xz); col = mix(col, mix(col.mul(moss.tone), moss.col, moss.m), wK); col = mix(col, floor.col, floor.m.mul(oneMinus(wK)).mul(oneMinus(wB))); } // (Baroonda, plan step 2O)
  const blown = o.drifted ? blownSand(wp.xz, substrate, o.drifted, clamp(sp.x.negate(), 0, 1)) : null; if (blown) { sandy = blown.m.mul(oneMinus(wK)).toVar(); col = mix(col, blown.col, sandy); }
  const crust = volcanic && o.calm ? lavaLand({ xz: wp.xz, y: wp.y, up: oneMinus(slope), rock: wK, low: exposedBasin, level: o.waterY ?? -1e9 }) : null; if (crust) col = mix(col, crust.col, crust.share); // (the lava world, plan step 2N)
  if (lunar) {
    const rim = smoothstep(0.18,0.91,sp.z);
    const ejecta = mix(vec3(0.84,0.89,1.04),vec3(1.34,1.29,1.21),rim);
    col = col.mul(ejecta).mul(mix(float(1), detMid.a.mul(0.84).add(0.58), midF));
  }
  // Large patches drift from warm dry ground to dark, mineral-rich soil. No extra texture read.
  const tintShift = mv.sub(0.5).mul(0.13);
  const patchy = smoothstep(0.22, 0.74, dust.bed.add(mv.sub(0.5).mul(0.22)));
  col = col.mul(vec3(float(1).add(tintShift), float(1).add(tintShift.mul(0.27)), float(1).sub(tintShift.mul(0.62))));
  col = mix(col, col.mul(vec3(0.88, 0.87, 0.83)), patchy.mul(0.18).mul(oneMinus(wK)));
  // glint grains (2026-12-05): on the loose ground only – not on rock, gravel or a basin
  let glint: { m: N; tilt: N } | null = null;
  if (o.bump && (o.glint ?? 0) > 0) { const g = glintGrains(wp.xz, dist); glint = { m: g.m.mul(o.glint!).mul(oneMinus(wK)).mul(oneMinus(wG)).mul(oneMinus(wB)), tilt: g.tilt }; }
  if (o.layers.crestTint) {
    const ct = o.layers.crestTint;
    const cw = clamp(sp.z, 0.0, 1.0).mul(oneMinus(wB)).mul(oneMinus(wK.mul(0.7)));
    col = mix(col, col.mul(vec3(ct[0], ct[1], ct[2])), cw);
  }
  let wetShore: N = float(0);
  const wy = o.waterY ?? -1e9;
  if (wy > -1e8 && o.themeId !== 'lava') {
    const dh = wp.y.sub(wy);
    const tide = dh.add(warp.y.mul(1.45)).add(gT.a.sub(0.5).mul(resolved).mul(0.52));
    wetShore = ssInv(3.42, 0.05, tide).mul(smoothstep(-1.61, -0.16, tide)).mul(ssInv(0.63, 0.22, slope));
    const waveOff = sin(wp.x.mul(0.22).add(time.mul(1.7))).mul(0.22).add(mv.sub(0.5).mul(0.55));
    const foam = ssInv(0.75, 0.06, abs(dh.sub(0.15).add(waveOff))).mul(ssInv(0.55, 0.15, slope));
    col = col.mul(mix(float(1.0), float(0.66), wetShore));
    const foamCol = snowy ? vec3(0.86, 0.93, 1.0) : o.themeId === 'jungle' ? vec3(0.72, 0.82, 0.72) : vec3(0.9, 0.94, 0.97);
    col = mix(col, foamCol, foam.mul(o.themeId === 'aquilaris' ? 0.72 : 0.42));
  }
  if (dune) col = mix(col, dune.col, dune.share);
  // drifting sand (2026-12-05): over the loose ground only – not over rock, gravel, a basin or a wet shore
  const veil: N = o.drift ? driftVeil(wp.xz, dist, o.driftTint === DRIFT_SNOW).mul(oneMinus(wK)).mul(oneMinus(wG)).mul(oneMinus(wB)).mul(oneMinus(wetShore)) : null;
  if (veil) col = mix(col, color(o.drift!), veil.mul(o.driftTint ?? DRIFT_TINT));

  col = col
    .mul(mix(float(1), detMid.a.mul(0.34).add(0.83), midF.mul(oneMinus(wK.mul(o.calm ? -0.5 : 0.6)))))
    .mul(mix(float(1), detFine.a.mul(0.54).add(0.73), microF))
    .mul(G.tint)
    .mul(cloudShade(o.cloud));
  if (broken) col = col.mul(oneMinus(broken.mul(0.58)));
  // next chain: streaks of water on steep rock, and rain that wets the country as it wets the road
  const upright = nW, dry = mix(mix(gNrm.a, rNT.a, wG), kNT.a, wK), rain: N = o.calm && o.rain ? WEATHER.wet : null;
  let pool: N = null, streak: N = null;
  if (o.calm) { streak = runoff(m, wp, upright.y, upright.xz, rockWarp.x.add(0.5), oneMinus(kT.a)).mul(wK); col = mix(col, col.mul(vec3(...RUNOFF_TINT)), streak.mul(0.6)); }
  if (rain) {
    const low = texture(m, wp.xz.mul(1 / 61)).b.mul(0.6).add(texture(m, wp.xz.mul(1 / 17).add(0.37)).r.mul(0.4)).add(float(0.5).sub(full(gT.a, o.ground)).mul(0.12));
    // (the noise passes 0.56 on a fifth of all ground: about that much of the level country stands under water in heavy rain)
    pool = smoothstep(0.55, 0.60, low.add((TUNE.puddles as unknown as N).sub(1).mul(0.11))).mul(smoothstep(0, 0.25, TUNE.puddles as unknown as N)).mul(smoothstep(0.965, 0.991, upright.y)).mul(rain).mul(ssInv(260.0, 120.0, dist));
    col = col.mul(soaked(rain, dry)).mul(mix(float(1), float(0.72), pool)).mul(mix(vec3(1, 1, 1), WEATHER.tint as unknown as N, clamp(rain.mul(0.35).add(pool.mul(0.5)), 0, 1)));
  }
  // Brooks: the map is bent by a few metres of noise, so that nobody sees its cells of a dozen metres.
  let run: ReturnType<typeof brook> | null = null;
  if (o.streams && o.land && o.bump) {
    const q = o.land, bent = wp.xz.add(warp.mul(q.cell * 1.5)).add(rockWarp.mul(q.cell * 0.7)), map = texture(q.tex, bent.sub(vec2(q.x0, q.z0)).div(q.cell).add(0.5).div(vec2(q.nx, q.nz)));
    run = brook({ look: o.streams, map, slopeMax: SLOPE_MAX, at: wp.xz, noise: m, relief: dTex, stone: mix(full(gT.a, o.ground), full(rT.a, o.gravel), wG), dist });
    col = mix(col, run.colour.mul(cloudShade(o.cloud)), run.share);
  }
  if (openSky) col = col.mul(openSky);
  if (beds) col = col.mul(beds.shade);
  mat.colorNode = col; if (rain) mat.userData.wet = WEATHER.wet; // (for the harness: the same place dry)
  // Hollows see less of the sky, and three keeps reflections out of them with the same number.
  if (o.calm) {
    const loose = mix(full(gT.a, o.ground), full(rT.a, o.gravel), wG), tall = mix(loose, full(kT.a, o.rock), wK), near = ssInv(140.0, 40.0, dist.div(TUNE.reach));
    mat.aoNode = mix(float(1), smoothstep(0, 0.55, tall).mul(0.42).add(0.58), pool ? near.mul(oneMinus(pool)) : near);
    if (run) mat.aoNode = mix(mat.aoNode as N, float(1), run.share);
  }

  let tilt: N = null;
  if (o.bump) {
    const dec = (t: N) => t.xyz.mul(2).sub(1);
    const nFade = ssInv(750.0, 140.0, dist); // distance normal attenuation eliminates horizon specular shimmer
    let n: N = mix(mix(mix(dec(gNrm), dec(rNT), wG), dec(bNT), wB.mul(0.8)), dec(kNT), wK.mul(0.85));
    const midN = detMid.xy.mul(2).sub(1).mul(midF).mul(oneMinus(wB.mul(0.65))).mul(0.8);
    const fineN = detFine.xy.mul(2).sub(1).mul(microF).mul(0.85);
    let nxy: N = n.xy.mul(nFade).add(midN).add(fineN);
    if (blown) nxy = mix(nxy, blown.tilt.add(nxy.mul(0.1)), sandy); // (as on the road, materials.ts)
    if (crust) nxy = mix(nxy, nxy.mul(0.4).add(crust.tilt), crust.share);
    if (dune) nxy = mix(nxy, dune.tilt, dune.share);
    if (veil) nxy = nxy.mul(oneMinus(veil.mul(0.55))); // (a veil is smooth: it hides the grain of the ground under it)
    if (glint) nxy = mix(nxy, glint.tilt, glint.m);
    if (pool) { // rings of the drops and waves of the wind on the puddles, a film of water over the rest
      const foot = length(fwidth(wp.xz)), ring = rainSlopes(m, wp.xz.mul(0.93).add(warp.mul(0.7)), ssInv(48, 11, dist).mul(ssInv(0.28, 0.06, foot)));
      nxy = mix(nxy.mul(oneMinus(rain.mul(0.22))), ring.add(poolWaves(wp.xz, foot)), pool);
    }
    if (run) nxy = mix(nxy, run.tilt, run.share);
    if (ice) nxy = nxy.mul(oneMinus(ice.m.mul(wK).mul(0.62))); // (ice breaks in smooth faces, the grain of the stone is not in it)
    tilt = nxy; // (before the next line: what the ice of a basin smooths away is taken off the gloss below)
    if (o.layers.basinRough < 0.3) {
      // The steepness of the mesh, not `exposedBasin`: that one reads `normalWorld`, which is being made right here. three then declared a
      // name twice and WebGPU refused the ground of ice, malastare and crystal in the next chain (found 2026-12-25 by shaderlimits.ts).
      const flat = ssInv(0.26, 0.035, oneMinus(clamp(normalize(G.normal).y, 0.0, 1.0)));
      nxy = nxy.mul(oneMinus(settleEdge(sp.y, basinBias, resolved).mul(flat).mul(0.942)));
    }
    const facing = xzNormalToView(nW, nxy, max(n.z, float(0.35))); mat.normalNode = o.shell ? facing.mul(faceDirection) : facing;
  }

  const bR = float(o.layers.basinRough).mul(bNT.a.mul(1.25).add(0.15));
  let rough: N = mix(mix(mix(gNrm.a, rNT.a, wG), bR, wB), mix(ice ? mix(kNT.a, ice.rough, ice.m) : kNT.a, float(0.76), ledgeW), wK)
    .mul(mix(float(0.92), float(1.08), mv));
  if (o.layers.crestRough !== undefined) rough = mix(rough, float(o.layers.crestRough), clamp(sp.z, 0.0, 1.0).mul(0.45));
  { const dull = oneMinus(exposedBasin).mul(float(0.621).add(dust.bed.mul(0.163))); rough = max(rough, ice ? dull.mul(oneMinus(ice.m.mul(wK).mul(0.8))) : dull); }
  if (wy > -1e8 && o.themeId !== 'lava') rough = mix(rough, float(0.21), wetShore.mul(0.7));
  if (oil) rough = mix(rough, float(0.27), oil.mul(0.85));
  if (crust) rough = mix(rough, crust.rough, crust.share);
  // Distance specular anti-aliasing: glossy frozen lakes & swamps smoothly widen roughness with distance
  rough = mix(rough, max(rough, float(0.42)), smoothstep(45.0, 240.0, dist));
  if (glint) rough = mix(rough, float(GLINT_ROUGH), glint.m);
  if (streak) rough = mix(rough, rough.mul(0.8), streak);
  if (rain) rough = mix(mix(rough, rough.mul(mix(float(0.5), float(0.78), dry)), rain), float(0.055), pool);
  if (run) rough = mix(rough, run.rough, run.share);
  if (dune) rough = mix(rough, dune.rough, dune.share);
  if (blown) rough = mix(rough, float(0.94), sandy);
  const gloss = clamp(rough, rain || run ? 0.05 : 0.14, 1.0);
  mat.roughnessNode = o.calm && tilt ? calmGloss(gloss, tilt, o.layers.basinRough < 0.3 ? oneMinus(exposedBasin.mul(0.942)) : float(1)) : gloss;
  if (o.layers.basinMetal > 0) mat.metalnessNode = exposedBasin.mul(o.layers.basinMetal);

  let em: N = null;
  if (crust) em = crust.glow.add(col.mul(crust.light));
  else if (ground.emission) em = ground.emission.mul(color(o.emissive ?? '#ffffff')).mul(o.emissiveIntensity ?? 1.05).mul(oneMinus(wK));
  if (o.layers.basinEmissive && !crust) {
    const pulse = sin(time.mul(1.4).add(wp.x.mul(0.04))).mul(0.1).add(0.92);
    const be = color(o.layers.basinEmissive).mul(ssInv(0.32, 0.1, bT.a)).mul(1.85).mul(pulse).mul(exposedBasin);
    em = em ? em.add(be) : be;
  }
  if (wy > -1e8 && o.themeId === 'lava' && !crust) {
    const lavaRim = ssInv(3.2, 0.0, max(wp.y.sub(wy), 0.0)).mul(1.25);
    const le = color('#ff5a14').mul(lavaRim);
    em = em ? em.add(le) : le;
  }
  if (run?.glow) em = em ? em.mul(oneMinus(run.share)).add(run.glow) : run.glow;
  if (em) mat.emissiveNode = em;
  return mat;
}

/** Flicker-free, derivative-free TSL water surface (ocean, jungle rivers, glacial meltwater). */
/** Session 20: looks of the lakes the track crosses (the pod hovers directly over them): swamp with algae mats, bubbling methane, mirror lake. */
export interface LiquidLook { deep: string; shallow: string; rough: number; calm: number; cap: number; metal?: number; scum?: string; glow?: string;
  /** next chain (2E): a frozen bed seen through the liquid, `depth` metres down */ bed?: { color: string; depth: number };
  /** next chain: ice and hoar the liquid grows along its shore */ rime?: string; /** next chain: gas comes up in it */ gas?: boolean }
export const LIQUIDS: Record<string, LiquidLook> = {
  swamp: { deep: '#141f10', shallow: '#3a4a22', rough: 0.2, calm: 0.35, cap: 0, scum: '#58652a' },
  methane: { deep: '#3f4a10', shallow: '#a8b62c', rough: 0.16, calm: 0.6, cap: 0.25, scum: '#e6ec8c', glow: '#5a6a10', bed: { color: '#a9b08a', depth: 2.1 }, rime: '#e4efe0', gas: true },
  mirror: { deep: '#0e2b39', shallow: '#4c8396', rough: 0.05, calm: 0.12, cap: 0, metal: 0.55 },
};
const SWELL = { amp: uniform(0.7), travel: uniform(0), wind: uniform(0.15), rain: uniform(0), clock: uniform(0) };
export function surfaceWeather(sea: SeaState, clock: number) {
  SWELL.amp.value = sea.swell; SWELL.travel.value = sea.travel;
  SWELL.wind.value = sea.wind; SWELL.rain.value = sea.rain; SWELL.clock.value = clock;
}
/** the swells of the open sea: direction off the wind (degrees) · length (m) · height of the crest above the mean level (m) */
const SWELL_WAVES: [number, number, number][] = [[14,42,0.175],[-35,25,0.137],[51,16,0.103],[-8,10.8,0.083],
  [-58,7.65,0.056],[29,5.44,0.042],[-24,3.44,0.027],[62,2.63,0.019]];
const HARMONIC = 0.154;
/** the highest the swell can stand above its mean level at `scale` 1 and SWELL.amp 1, metres */
export const SWELL_TOP = SWELL_WAVES.reduce((a, w) => a + w[2], 0) * (1+HARMONIC);
/** What one pixel covers along the view on a level surface is `dist² × SWELL_PIXEL / height of the camera above it` metres (the
 *  angle of a pixel at 1080 lines and 60° field of view). A swell that is shorter than a few pixels is left out of the slope there:
 *  sampled once per pixel it would glitter at random – a picture filters itself through its mip levels, a formula does not. */
const SWELL_PIXEL = 0.001;
/** Height (metres) and slope (∂h/∂x, ∂h/∂z) of the swell at a point of the water. `scale` = how rough this water is (1 = open sea).
 *  `foot` (metres a pixel covers, see SWELL_PIXEL) fades the slope of each swell out where it is no longer resolved – without it
 *  (the vertex stage) all bands are returned in full. */
export function swellWaves(wxz: N, scale: number, foot?: N): { h: N; grad: N } {
  const wa = Math.atan2(WIND_DIR[1], WIND_DIR[0]); let h: N = float(0), gx: N = float(0), gz: N = float(0);
  SWELL_WAVES.forEach(([deg, L, a], i) => {
    const ang = wa + (deg * Math.PI) / 180, dx = Math.cos(ang), dz = Math.sin(ang), k = (2 * Math.PI) / L, w = Math.sqrt(9.81 * k); // (deep water: long swells run faster)
    const ph = wxz.x.mul(dx*k).add(wxz.y.mul(dz*k)).sub(SWELL.clock.mul(w)).add(i*1.7);
    // A second harmonic sharpens crests and rounds troughs. Its exact derivative
    // must also tilt the normals, otherwise glints lead the actual wave.
    const y = sin(ph), filtered = foot ? ssInv(L/3, L/8, foot) : float(1);
    h = h.add(y.add(y.mul(y).mul(2).sub(1).mul(HARMONIC)).mul(a*scale).mul(filtered));
    const c = cos(ph).mul(a*k*scale).mul(y.mul(4*HARMONIC).add(1)).mul(filtered);
    gx = gx.add(c.mul(dx)); gz = gz.add(c.mul(dz));
  });
  const amp = SWELL.amp as unknown as N;
  return { h: h.mul(amp), grad: vec2(gx, gz).mul(amp) };
}
/** how much steeper than they are the waves of the field are lit (a wake of a few centimetres has to read at 110 m/s) ·
 *  how much lighter a crest of one metre is (thin water lets the light through) */
export const WAKE_SLOPE = 1.42, CREST_TINT = 1.23;

/** A staggered layer of raindrop rings. The envelope is zero before reaching
 * the cell border or wrapping time, and fades below a pixel. */
export function rainSlopes(tile: THREE.Texture, coord: N, detail: N) {
  const key = floor(coord);
  const data = texture(tile, key.mul(0.0179)).level(0);
  const offset = fract(data.xy.mul(vec2(13.3, 21.7))).sub(0.5).mul(0.39);
  const q = fract(coord).sub(0.5).add(offset);
  const age = fract(data.z.mul(23.17).add(SWELL.clock.mul(data.y.mul(0.91).add(1.09))));
  const r = length(q), phase = r.sub(age.mul(0.318));
  const env = ssInv(0.093,0.015,abs(phase)).mul(oneMinus(age)).mul(smoothstep(0,0.084,age))
    .mul(ssInv(0.304,0.218,r));
  const ripple = sin(phase.mul(62)).mul(env).mul(detail).mul(SWELL.rain);
  return q.mul(ripple.mul(0.163).div(max(0.031,r)));
}
/** Fluid water for a water material: `swell` = how rough the water is (1 = open sea, 0.1 = a mirror lake) · `sim` = the waves and
 *  the foam the pods leave (waterDeck.ts; absent: the track has no lake) · `displace` = the mesh is fine enough to be lifted by the
 *  waves: it carries the vertex attribute `aSwell` (0 … 1: how much of the wave height a vertex takes – 0 at the rim of the sheet)
 *  and lies in world coordinates · `lift` (metres): the sheet lies over another water surface – it is raised by this much where
 *  `aSwell` is 1 and no trough reaches deeper, so the surface below never shows through. */
export interface WaterFx { swell: number; sim?: WaveLook | null; displace?: boolean; lift?: number;
  /** plan step 2E, next chain: the open sea (ocean.ts) instead of the eight swells · how deep the water is · the mesh is `oceanMesh` and finds its own place */ ocean?: OceanLook; depth?: SeaDepth; sheet?: boolean }
/** what the open sea follows: time, height and wind of the water surface */
export const seaMotion = () => ({ clock: SWELL.clock as unknown as N, amp: SWELL.amp as unknown as N, wind: SWELL.wind as unknown as N });
export function waterMaterial(themeId: string, normTex: THREE.Texture, cloud: number, hole?: { tex: THREE.Texture; x0: number; z0: number; sx: number; sz: number }, look?: LiquidLook, fx?: WaterFx, core = false) { // (`core`: next chain, plan step 1H)
  const mat = new THREE.MeshStandardNodeMaterial({ polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  const wp = positionWorld.xz; const dist = length(positionView); const m = macroTexture();
  const ocean = themeId === 'aquilaris', calm = look?.calm ?? (ocean ? 1 : 0.73);
  const deep = color(look?.deep ?? (themeId === 'ice' ? '#204b68' : themeId === 'jungle' ? '#103328' : '#063952'));
  const shallow = color(look?.shallow ?? (themeId === 'ice' ? '#87bad0' : themeId === 'jungle' ? '#396b58' : '#148e9a'));
  const { wind, travel, rain } = SWELL;
  const drift = vec2(WIND_DIR[0],WIND_DIR[1]).mul(travel);
  const windFrame = (p: N) => vec2(dot(p,vec2(WIND_DIR[0],WIND_DIR[1])),dot(p,vec2(-WIND_DIR[1],WIND_DIR[0])));
  const pixels = length(fwidth(wp)), detail = ssInv(0.092,0.012,pixels).mul(ssInv(85,19,dist));
  const foot = dist.mul(dist).mul(SWELL_PIXEL).div(max(abs(cameraPosition.y.sub(positionWorld.y)),1.5));
  const open = fx?.ocean?.waves(wp, pixels), body = open ? { h: open.h, grad: open.grad } : swellWaves(wp, fx?.swell ?? calm, foot);
  const wake = fx?.sim?.ripple(wp,dist);
  const grad = wake ? body.grad.add(wake.grad.mul(WAKE_SLOPE)) : body.grad;
  const crest = (wake ? body.h.add(wake.h.mul(1.3)) : body.h).mul(ssInv(300,54,dist));

  // The fine waves run in the wind frame. Different phase speeds and a slow
  // refraction field keep small ripples from looking painted on the long swells.
  const patch = texture(m,wp.sub(drift.mul(0.29)).mul(1/91));
  const current = patch.rg.sub(0.5).mul(1.36).add(grad.mul(0.51));
  const uvA = windFrame(wp.sub(drift).add(current));
  const long = texture(normTex,uvA.mul(1/28.7));
  const crossFlow = windFrame(wp.sub(drift.mul(0.52)).sub(current.mul(0.56)));
  const short = texture(normTex,vec2(crossFlow.x.add(crossFlow.y.mul(0.56)),crossFlow.y.sub(crossFlow.x.mul(0.56))).mul(1/12.9)).bias(0.58);
  const fine = texture(normTex,windFrame(wp.sub(drift.mul(0.27))).mul(1/4.89).add(short.rg.mul(0.037))).bias(0.87);
  const crossSlope = short.rg.sub(0.5);
  const crossWind = vec2(crossSlope.x.sub(crossSlope.y.mul(0.56)),crossSlope.y.add(crossSlope.x.mul(0.56)));
  const resolved = ssInv(0.37,0.055,pixels);
  const ripple = long.rg.sub(0.5).mul(0.34).add(crossWind.mul(0.172).mul(resolved)).add(fine.rg.sub(0.5).mul(0.079).mul(detail));
  const slope = vec2(ripple.x.mul(WIND_DIR[0]).sub(ripple.y.mul(WIND_DIR[1])),ripple.x.mul(WIND_DIR[1]).add(ripple.y.mul(WIND_DIR[0])));
  const choppy = wind.mul(0.98).add(0.23).mul(calm).mul(ssInv(232,28,dist));
  const drops = ssInv(0.24,0.055,pixels).mul(ssInv(55,14,dist));
  const rainNormal = rainSlopes(m,windFrame(wp).mul(0.91).add(patch.rg.mul(1.93)),drops)
    .add(rainSlopes(m,wp.yx.mul(1.53).add(patch.gb.mul(1.16)),drops).yx.mul(0.7));

  // Breaking crests, torn foam sheets and air bubbles all move at different
  // speeds. Leave smooth, highly reflective patches between breakers.
  const lace = mix(float(0.33),short.a.mul(0.42).add(fine.a.mul(0.58)),detail);
  const steep = length(body.grad).mul(0.88).add(crest.mul(0.48));
  const caps = smoothstep(0.574,0.875,steep.add(long.b.mul(0.25)).add(short.b.mul(0.086)).add(wind.mul(0.22)))
    .mul(look?.cap ?? (ocean ? 1 : 0.41)).mul(ssInv(244,57,dist)).mul(smoothstep(0.17,0.74,wind));
  const eddies = texture(m,windFrame(wp.sub(drift.mul(0.334))).mul(1/7.9).add(current.mul(0.28)).add(patch.gb.mul(0.54)));
  // Avoid projecting the high frequency, square eddy texture into methane light.
  const tear = mix(eddies.g, long.b, look?.glow ? 0.64 : 0.1);
  let foam = caps.mul(0.76).mul(tear.mul(0.76).add(0.43));
  if (wake) {
    // Keep a translucent path through the aerated dimple. Only torn crest
    // patches turn white; a saturated field must not paint two solid rails.
    const churn = smoothstep(0.11,0.42,length(wake.grad)).mul(smoothstep(-0.05,0.1,wake.h));
    const holes = smoothstep(0.28,0.72,tear.mul(0.52).add(eddies.r.mul(0.33)).add(short.b.mul(0.15)));
    const edge = holes.mul(0.32).add(0.13).sub(lace.mul(0.08));
    const bubbly = smoothstep(edge,edge.add(0.49),wake.foam.add(churn.mul(0.39)));
    const film = mix(float(0.44),float(0.91),oneMinus(holes)).mul(smoothstep(-0.29,0.1,wake.h).mul(0.38).add(0.62));
    foam = max(foam,bubbly.mul(film));
  }
  foam = clamp(foam.mul(lace.mul(0.52).add(0.76)),0,1);
  const gas = core && look?.gas ? bubbleAt(wp.mul(1.9).add(patch.rg.mul(3)), SWELL.clock).toVar() : null; // (domes of half a metre)
  if (gas) foam = max(foam, gas.get('heat').mul(0.55).mul(detail));
  const shore = fx?.depth ? fx.depth.at(wp).toVar() : null; // metres of water under this point
  if (open) {
    // torn off the folding crests by the wind, and the surf: a rim that runs up and down the beach, a second line where the waves break
    // (a crest leaves a net of bubbles, not a cloud: the amount moves the threshold at which the holes in it close)
    const amount = min(open.foam, 1).mul(wind.mul(0.5).add(0.27)), net = short.b.mul(0.4).add(fine.b.mul(0.34)).add(eddies.r.mul(0.26)), torn = smoothstep(0, 0.4, amount.mul(1.42).sub(net)).mul(smoothstep(0.05, 0.2, amount));
    foam = max(foam.mul(0.22), torn.mul(0.82));
    if (shore) { const run = shore.sub(open.h.mul(0.8)).add(tear.sub(0.5).mul(0.5)), beat = sin(shore.mul(4.6).sub(SWELL.clock.mul(1.15)).add(patch.r.mul(9))); foam = max(foam, max(ssInv(0.62, 0.1, run).mul(0.9), smoothstep(0.55, 1, beat).mul(ssInv(2.1, 0.5, shore)).mul(0.62)).mul(tear.mul(0.8).add(0.36)).mul(smoothstep(-0.5, -0.05, shore))); }
    foam = clamp(foam, 0, 1);
  }
  const calmTilt = grad.add(slope.mul(open ? choppy.mul(0.3) : choppy)).add(rainNormal), tilt = (gas ? calmTilt.sub(gas.get('slope').mul(detail).mul(0.8)) : calmTilt).mul(oneMinus(foam.mul(0.59)));
  const waterNormal = normalize(vec3(tilt.x.negate(),1,tilt.y.negate()));
  mat.normalNode = transformNormalToView(waterNormal);

  // Optical depth: the near surface reveals the submerged colour, grazing
  // views favour the sky. Thin ridges scatter more blue-green light than troughs.
  const view = normalize(cameraPosition.sub(positionWorld));
  const fresnel = oneMinus(clamp(dot(view,waterNormal),0,1)).pow(4);
  const shoal = smoothstep(0.23,0.78,patch.g.mul(0.76).add(patch.b.mul(0.24)).add(crest.mul(0.346)));
  let col = mix(deep,shallow,shoal).mul(oneMinus(fresnel.mul(0.33)));
  col = col.mul(clamp(crest.mul(CREST_TINT).add(1),0.64,1.48));
  if (ocean) col = col.add(vec3(0.016,0.19,0.123).mul(smoothstep(0.038,0.47,crest)).mul(long.b.add(0.35)));
  if (open && shore) {
    // The look into the sea: bent at the surface, down to the sand and back up, red lost first. `web` = light the waves have gathered on the
    // ground: where two moving pictures of the surface agree. What does not reach the ground comes back blue-green from the water itself.
    const down = max(view.y, 0.2), bend = waterNormal.xz.mul(clamp(shore, 0, 3.5)).mul(0.55), under = max(fx!.depth!.at(wp.add(bend)), 0).toVar(), way = under.mul(float(1).add(float(1).div(down.mul(0.75).add(0.25))));
    const left = exp(way.mul(vec3(-0.34, -0.062, -0.05))), at = wp.add(bend.mul(1.6)).sub(view.xz.div(down).mul(under).mul(0.3));
    const a = texture(normTex, windFrame(at).mul(1 / 5.3).add(vec2(SWELL.clock.mul(0.031), 0))).b, b = texture(normTex, windFrame(at).yx.mul(1 / 6.1).sub(vec2(0, SWELL.clock.mul(0.027)))).b;
    const web = oneMinus(clamp(abs(a.sub(b)).mul(3.6), 0, 1)).pow(4).mul(smoothstep(0.1, 0.8, under)).mul(ssInv(6.5, 1.2, under)).mul(ssInv(95, 14, dist)).mul(patch.r.mul(0.9).add(0.35));
    const sand = mix(vec3(0.3, 0.262, 0.19), vec3(0.43, 0.385, 0.29), patch.g).mul(web.mul(0.95).add(0.84)), thick = oneMinus(exp(way.mul(-0.085)));
    const body2 = mix(vec3(0.012, 0.125, 0.13), vec3(0.003, 0.03, 0.055), smoothstep(3, 13, under)).mul(shoal.mul(0.4).add(0.8));
    // light that comes through a crest from behind
    const through = clamp(dot(view, TO_SUN.negate()).mul(0.5).add(0.5), 0, 1).pow(3).mul(smoothstep(0.02, 0.55, crest)).mul(TO_SUN.y.mul(0.6).add(0.4));
    col = sand.mul(left).add(body2.mul(thick)).mul(oneMinus(fresnel.mul(0.6))).add(vec3(0.012, 0.17, 0.14).mul(through));
  }
  if (core && look?.bed) {
    // Liquid gas is as clear as glass: the frozen bed shows through it, pushed aside by the look into it and by the ripples.
    const down = max(view.y, 0.17), at = wp.sub(view.xz.div(down).mul(look.bed.depth * 0.72)).add(waterNormal.xz.mul(1.1)).toVar();
    const slabs = texture(m, at.mul(1 / 11.3)), grit = texture(m, at.mul(1 / 2.7).add(0.43)), split = smoothstep(0.6, 0.84, slabs.b.mul(0.52).add(grit.b.mul(0.5)));
    const left = exp(float(-0.42 * look.bed.depth).div(down.mul(0.72).add(0.28))).mul(oneMinus(fresnel)).mul(ssInv(210, 40, dist));
    col = mix(col, color(look.bed.color).mul(slabs.r.mul(0.62).add(grit.g.mul(0.3)).add(0.22)).mul(oneMinus(split.mul(0.6))).mul(mix(vec3(1), shallow.mul(1.7), 0.55)), left);
  }
  let scum: N = float(0);
  if (look?.scum) {
    const film = texture(m,windFrame(wp).mul(1/43).add(patch.rg.mul(0.48)).sub(drift.mul(0.011))).r;
    scum = smoothstep(0.49,0.72,patch.r.mul(0.35).add(film.mul(0.48)).add(tear.mul(0.17))).mul(look.glow ? (core && look.bed ? 0.2 : 0.42) : 0.8);
    col = mix(col,color(look.scum).mul(long.b.mul(0.34).add(0.65)),scum);
  }
  const air = look?.scum ? mix(color(look.scum),vec3(0.86,0.937,0.92),0.59) : vec3(0.794,0.897,0.94);
  // a shelf of ice along the shore, broken into plates, with hoar on it
  let rime: N = null;
  if (core && look?.rime && fx?.displace) {
    const plate = raftAt(wp.mul(2.6).add(patch.rg.mul(9)).add(short.rg.sub(0.5).mul(7)).add(fine.rg.sub(0.5).mul(2.4)), float(0)).toVar(), grown = ssInv(0.56, 0.2, attribute('aSwell', 'float').add(patch.g.sub(0.5).mul(0.42)).add(long.b.sub(0.5).mul(0.2)).add(plate.get('id').x.mul(0.16)));
    rime = grown.mul(smoothstep(0.35, 0.75, plate.get('edge').add(grown.mul(0.5)))).toVar();
    col = mix(col, color(look.rime).mul(plate.get('id').y.mul(0.2).add(0.52)).mul(fine.a.mul(0.3).add(0.8)), rime.mul(0.93));
  }
  mat.colorNode = mix(col,air.mul(lace.mul(0.364).add(0.71)),rime ? foam.mul(oneMinus(rime)) : foam).mul(cloudShade(cloud));
  if (look?.glow) mat.emissiveNode = color(look.glow).mul(scum.mul(0.57).add(foam.mul(0.22)).add(0.12)).mul(core && look.bed ? 0.22 : 1); // (a clear liquid does not shine by itself)
  const rough = float(look?.rough ?? (themeId === 'ice' ? 0.114 : 0.083)).add(wind.mul(calm*0.05)).add(rain.mul(0.013))
    .add(oneMinus(resolved).mul(0.039));
  const base = mix(rough,float(look ? Math.max(look.rough,0.22) : 0.344),smoothstep(42,231,dist));
  // (waves too small to be seen make the far water rough instead: a mirror at the horizon would glitter)
  const gloss = mix(open ? open.lost.mul(2).add(float(0.075).pow(4)).pow(0.25) : base,float(0.629),max(scum,foam));
  mat.roughnessNode = core ? calmGloss(rime ? mix(gloss, float(0.58), rime) : gloss, tilt) : gloss;
  mat.metalnessNode = oneMinus(rime ? max(foam, rime) : foam).mul(look?.metal ?? 0.081);
  mat.envMapIntensity = 1.08;
  if (hole) { // Session 17: no water where an underwater tunnel breaks through the surface (otherwise the plane would cut through its interior)
    const hv = texture(hole.tex, positionWorld.xz.sub(vec2(hole.x0, hole.z0)).div(vec2(hole.sx, hole.sz))).r;
    mat.opacityNode = oneMinus(smoothstep(0.45, 0.55, hv)); mat.alphaTest = 0.5;
  }
  if (fx?.sheet && fx.ocean) {
    const { ocean: sea, sim, depth } = fx;
    mat.positionNode = Fn(() => { const p = sheetPoint().toVar(); let y: N = sea.lift(p, positionGeometry.y); if (depth) y = y.mul(smoothstep(-0.2, 2.2, depth.at(p)).mul(0.8).add(0.2)); if (sim) y = y.add(sim.lift(p, length(vec3(p.x, 0, p.y).sub(vec3(cameraPosition.x, 0, cameraPosition.z))))); return vec3(p.x, y, p.y); })();
    mat.maskNode = sheetShown(); mat.userData.world = true; // (corners stay in the world while the sheet follows the camera, see prepass.ts)
  } else if (fx?.displace) { // the sheet is lifted by the waves (it lies in world coordinates: the raw position is the world position)
    const pw: N = positionGeometry.xz, d: N = length(positionGeometry.sub(cameraPosition)), lift = fx.lift ?? 0;
    let y: N = swellWaves(pw, fx.swell).h; if (fx.sim) y = y.add(fx.sim.lift(pw, d));
    y = clamp(y,-0.68,0.94).mul(ssInv(460.0, 180.0, d));
    if (lift > 0) y = max(y, float(-lift * 0.9)).add(lift);
    mat.positionNode = positionLocal.add(vec3(0.0, y.mul(attribute('aSwell', 'float')), 0.0));
  }
  return mat;
}

/** Flicker-free, derivative-free molten lava: the lake the track crosses and the lava sea around the terrain.
 *  2026-11-23 ("Lavakruste und Lavasee sehen vertauscht aus"): the liquid is drawn from the flowing-lava photo set (`LAVA_TEX`,
 *  surfaces.ts) – a dark skin with glowing veins. Two layers of it drift against each other (the veins shear and never line up twice),
 *  slow large patches decide where the skin is thin, and the melt shines dimly through everywhere. Before, the liquid showed generated
 *  basalt plates with glowing joints, which is the look of the solid crust (the crust has it now). */
function convection(p: N) {
  const t = SWELL.clock;
  const a = p.x.mul(0.31).add(p.y.mul(0.18)).sub(t.mul(0.47));
  const b = p.y.mul(0.65).sub(p.x.mul(0.23)).add(t.mul(0.69));
  const c = p.x.mul(0.84).add(p.y.mul(0.51)).sub(t.mul(0.83)).add(sin(b).mul(0.38));
  const w = cos(c).mul(0.061), u = cos(a).mul(0.136), v = cos(b).mul(w.mul(0.38).add(0.068));
  const height = sin(a).mul(0.136).add(sin(b).mul(0.068)).add(sin(c).mul(0.061));
  const grad = vec2(u.mul(0.31).sub(v.mul(0.23)).add(w.mul(0.84)), u.mul(0.18).add(v.mul(0.65)).add(w.mul(0.51)));
  return { height, grad };
}

export function lavaSeaMaterial(lava: TexSet, sim?: LavaLook, core = false) {
  const mat = new THREE.MeshStandardNodeMaterial({ polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  const wp = positionWorld.xz; const dist = length(positionView); const m = macroTexture();
  const flow = vec2(SWELL.clock.mul(0.03), SWELL.clock.mul(0.018));
  const warp = texture(m, wp.mul(1 / 140).add(flow.mul(0.15))).rg.sub(0.5).mul(0.3);
  const wake = sim?.read(wp), current = convection(wp);
  // The two skins slide at different velocities; transverse flow splits them at the edge of a pressure wave.
  const shear = wake ? current.grad.mul(0.29).sub(wake.flow.mul(0.078)) : current.grad.mul(0.29);
  const uv1 = wp.mul(1/36).sub(flow).add(warp).add(shear);
  const uv2 = wp.mul(1/14).add(flow.mul(0.83)).add(warp.mul(1.4)).sub(shear.mul(1.3));
  const glowTex = lava.emissiveMap ?? lava.map;
  const c1 = texture(lava.map, uv1), e1 = texture(glowTex, uv1).r, e2 = texture(glowTex, uv2).r;
  const n1 = texture(lava.normalMap, uv1).xy.mul(2).sub(1), n2 = texture(lava.normalMap, uv2).xy.mul(2).sub(1);
  let nxy = n1.mul(0.6).add(n2.mul(0.4)).mul(ssInv(480.0, 40.0, dist)).mul(0.68).sub(current.grad);
  // thin skin in slow patches of 60–200 m (they drift too); the far sea keeps light and dark regions instead of an even carpet
  const patch = smoothstep(0.3, 0.72, texture(m, wp.mul(1 / 95).sub(flow.mul(0.2))).g);
  const region = texture(m, wp.mul(1 / 620)).b.mul(0.7).add(0.55);
  // Cooled rafts travel with the background current, slower than exposed
  // melt. Distortion from rising plumes and the pod's pressure tears them up.
  const skin = lavaDetailTexture();
  const coords = (p: N) => p.sub(vec2(0.46,0.24).mul(SWELL.clock)).mul(vec2(0.027,0.039));
  const fold = texture(m,wp.mul(1/21).sub(flow.mul(0.84)).add(warp));
  const sheet = texture(skin,coords(wp).add(shear.mul(0.48)).add(fold.rg.sub(0.5).mul(0.051)));
  const fragment = texture(skin,uv2.mul(1.62).add(sheet.rg.mul(0.028)));
  const rope = texture(detailNormalTexture('lava'),wp.mul(0.153).add(warp).sub(flow.mul(2.13)));
  const close = ssInv(106,17,dist);
  const vein = max(e1,e2.mul(0.82));
  // Only seams fed by a hot channel remain bright. Old seams weld shut in
  // groups instead of outlining every polygon with the same intensity.
  const supply = smoothstep(0.274,0.833,fold.g.mul(0.45).add(vein.mul(0.76)).add(patch.mul(0.436)));
  const splits = max(sheet.b,fragment.b.mul(0.39).mul(close)).mul(supply.mul(0.82).add(0.18));
  const cooled = sheet.a.mul(0.63).add(fragment.a.mul(0.2)).add(rope.a.mul(0.17));
  const thin = smoothstep(0.163,0.702,vein.mul(1.27).add(patch.mul(0.37)).add(current.height.mul(0.44)).sub(cooled.mul(0.69)));
  const exposed = max(splits.mul(0.89),thin);
  let heat = clamp(exposed.mul(region.mul(0.59).add(0.46)).add(vein.mul(0.19)),0,1);
  nxy = nxy.add(sheet.rg.sub(0.5).mul(0.61).add(rope.rg.sub(0.5).mul(0.44)).mul(close).mul(oneMinus(thin.mul(0.62))));
  if (wake) {
    // The darker folded shell piles up at the sides. Tears reveal fresh yellow melt before cooling to basalt.
    const fracture = texture(m, wp.mul(0.44).add(wake.flow).sub(flow));
    const tears = fracture.g.mul(0.62).add(fragment.b.mul(0.38));
    const torn = smoothstep(0.097,0.94,wake.heat.mul(e2.mul(0.32).add(tears.mul(0.79)).add(0.34)).add(length(wake.flow).mul(0.66)));
    const lip = smoothstep(0.025,0.16,wake.rise);
    heat = mix(heat.mul(oneMinus(lip.mul(0.69))),tears.mul(0.51).add(0.49),torn);
    // Dark floating crust islands close from the edges inward. Their cracks
    // remain luminous until the simulated surface heat falls under the solidus.
    const freezing = ssInv(0.623, 0.124, wake.heat).mul(smoothstep(0.017, 0.12, wake.heat));
    const cracks = max(fragment.b,smoothstep(0.721,0.873,fracture.b.add(length(wake.slope).mul(0.191))));
    heat = mix(heat,cracks.mul(0.794).add(0.026),freezing.mul(0.847));
    nxy = nxy.mul(oneMinus(torn.mul(0.59))).sub(wake.slope.mul(1.78));
    const p = positionGeometry.xz;
    const lift = texture(skin,coords(p)).level(2);
    const ridges = lift.a.sub(lift.b).mul(0.094);
    const displacement = clamp(convection(p).height.add(ridges).add(sim!.lift(p)),-0.58,0.589).mul(attribute('aSwell', 'float'));
    mat.positionNode = positionLocal.add(vec3(0, displacement, 0));
  }
  // next chain (plan step 2E): rafts that drift and part, bubbles in the melt between them. They travel with the slabs of the skin.
  let rafts: ReturnType<typeof crust> | null = null;
  if (core) {
    const rim = sim ? attribute('aSwell', 'float') : float(1), lake = texture(m, wp.mul(1 / 230).sub(flow.mul(0.11))).g;
    // (bent on three scales, tens of metres down to a hand: broken rock has no straight edge)
    rafts = crust({ at: wp.sub(vec2(0.46, 0.24).mul(SWELL.clock)).add(warp.mul(16)).add(fold.rg.sub(0.5).mul(5.2)).add(sheet.rg.sub(0.5).mul(1.1)).add(fragment.rg.sub(0.5).mul(0.45)), clock: SWELL.clock, pixel: length(fwidth(wp)),
      open: smoothstep(0.36, 0.7, lake.add(patch.sub(0.5).mul(0.12))).mul(smoothstep(0.12, 0.75, rim)), // (the shore cools first: a shelf of crust)
      stir: clamp(vein.mul(0.62).add(fold.g.mul(0.36)).add(current.height.mul(0.5)), 0, 1), cracks: splits.mul(close),
      scraps: mix(float(0.62), smoothstep(0.3, 0.5, fragment.a), close), lines: mix(float(0.16), smoothstep(0.35, 0.95, fragment.b), close),
      torn: wake ? smoothstep(0.12, 0.62, wake.heat) : float(0) });
    heat = wake ? mix(rafts.heat, max(heat, rafts.heat), smoothstep(0.05, 0.4, wake.heat)) : rafts.heat;
    nxy = mix(nxy.mul(0.62), nxy, rafts.raft).add(rafts.slope);
  }
  const hotCore = smoothstep(0.54,0.99,heat);
  // (next chain, plan step 2N: crust is black and grey rock, and melt has hardly a colour of its own – it is seen by its light. A red albedo made
  //  the whole lake a red field in the sun.)
  const basalt = rafts ? mix(vec3(0.0115, 0.0112, 0.011), vec3(0.079, 0.0765, 0.073), cooled.mul(0.55).add(rafts.tone.mul(0.5))) : mix(vec3(0.009,0.006,0.006),vec3(0.067,0.045,0.034),cooled);
  mat.colorNode = mix(basalt.add(rafts ? vec3(dot(c1.rgb, vec3(0.2126, 0.7152, 0.0722))).mul(rafts.raft.mul(-0.17).add(0.26)) : c1.rgb.mul(0.26)), rafts ? vec3(0.026, 0.013, 0.008) : vec3(0.28,0.055,0.012), heat);
  mat.normalNode = transformNormalToView(normalize(vec3(nxy.x, float(1.0), nxy.y)));
  const gloss = mix(float(0.76), float(0.17), heat);
  mat.roughnessNode = core ? calmGloss(gloss, nxy) : gloss;
  mat.metalness = 0.04; mat.envMapIntensity = 0.84;
  const pulse = sin(SWELL.clock.mul(1.6).add(wp.x.mul(0.073)).add(wp.y.mul(0.092))).mul(0.071).add(0.92);
  const radiance = rafts ? (wake ? mix(rafts.light, meltLight(heat), smoothstep(0.05, 0.4, wake.heat)) : rafts.light) : mix(color('#cb2806'), color('#ffab33'), hotCore).mul(heat).mul(1.63);
  mat.emissiveNode = radiance.add(color('#a72b06').mul(patch.mul(0.069).add(0.034)).mul(rafts ? 0.12 : 1)).mul(pulse);
  return mat;
}
