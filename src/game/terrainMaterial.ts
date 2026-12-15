import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { detailKindForTheme, detailNormalTexture, macroTexture, type TexSet } from './textures';
import type { WaveLook } from './waterDeck';
import type { LavaLook } from './lavaDeck';

// TSL typings are stricter than the runtime → loosely typed on purpose (see CLAUDE.md)
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const {
  abs, attribute, cameraPosition, clamp, color, cos, cross, dot, float, floor, fract, length, max, mix, normalWorld, normalize, oneMinus, positionGeometry,
  positionLocal, positionView, positionWorld, select, sin, smoothstep, step, texture, time, transformNormalToView, uniform, uv, vec2, vec3, vertexColor,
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

export interface StrataDef { c: [number, number, number][]; band: number; amount: number }
export const STRATA: Record<string, StrataDef> = {
  desert: { band: 8.5, amount: 0.92, c: [[1.15, 1.05, 0.92], [1.02, 0.84, 0.7], [0.86, 0.65, 0.54], [0.72, 0.54, 0.46]] },
  mesa: { band: 6.5, amount: 1.0, c: [[1.18, 1.06, 0.95], [1.04, 0.78, 0.63], [0.84, 0.56, 0.45], [0.68, 0.44, 0.38]] },
  ice: { band: 10, amount: 0.42, c: [[1.08, 1.12, 1.16], [0.9, 0.95, 1.02], [0.74, 0.8, 0.88], [0.64, 0.7, 0.78]] }, // Branch 01a27251: wider + softer bands – tight strata read as transverse stripes across the track
  lava: { band: 5, amount: 0.78, c: [[1.04, 0.92, 0.86], [0.82, 0.72, 0.68], [0.66, 0.58, 0.56], [1.16, 0.78, 0.66]] },
  malastare: { band: 7.5, amount: 0.84, c: [[1.1, 1.08, 0.93], [0.94, 0.93, 0.8], [0.8, 0.82, 0.68], [0.68, 0.7, 0.58]] },
  jungle: { band: 14, amount: 0.4, c: [[1.04, 1.08, 0.96], [0.88, 0.93, 0.82], [0.76, 0.84, 0.7], [0.64, 0.72, 0.6]] }, // Branch 01a27251: see ice above
  crystal: { band: 5.5, amount: 0.85, c: [[1.14, 1.02, 1.24], [0.92, 0.84, 1.08], [0.76, 0.68, 0.92], [0.64, 0.56, 0.82]] },
  aquilaris: { band: 7.5, amount: 0.68, c: [[1.08, 1.07, 1.02], [0.94, 0.92, 0.86], [0.82, 0.8, 0.75], [0.7, 0.72, 0.7]] },
};

export interface TerrainLayers {
  gravel: string[]; basin: string[]; basinRough: number; basinMetal: number; basinEmissive?: string;
  cliff?: string[]; crestTint?: [number, number, number]; crestRough?: number; ledgeColor?: string; ledgeAmt?: number;
}
const LAYERS: Record<string, TerrainLayers> = {
  oovo: { gravel: ['#3c3e44', '#5a5c64', '#7e8088'], basin: ['#2e3036', '#44464e', '#5c5e66'], basinRough: 0.92, basinMetal: 0, cliff: ['#34363c', '#55575f', '#7c7e86'], crestTint: [1.1, 1.1, 1.12], crestRough: 0.9 },
  desert: { gravel: ['#8a694e', '#ab8768', '#cca884'], basin: ['#cfc0a6', '#e6dcc8', '#f8f2e6'], basinRough: 0.86, basinMetal: 0, crestTint: [1.12, 1.08, 1.0], crestRough: 0.88, ledgeColor: '#dfc096', ledgeAmt: 0.55 },
  mesa: { gravel: ['#84523a', '#a86e56', '#ca9476'], basin: ['#d2ba9e', '#e6d4be', '#f6eadc'], basinRough: 0.86, basinMetal: 0, crestTint: [1.14, 1.06, 0.98], crestRough: 0.86, ledgeColor: '#dba078', ledgeAmt: 0.52 },
  ice: { gravel: ['#525e6a', '#748290', '#9aa8b6'], basin: ['#427496', '#76a6c8', '#bedef4'], basinRough: 0.3, basinMetal: 0.08, cliff: ['#384452', '#586878', '#8292a4'], crestTint: [1.06, 1.09, 1.14], crestRough: 0.58, ledgeColor: '#eef5fc', ledgeAmt: 0.55 }, // Branch 01a27251: ledge 0.85 striped the walls
  jungle: { gravel: ['#463c2c', '#645642', '#86745e'], basin: ['#1f3316', '#314e26', '#4a6c36'], basinRough: 0.34, basinMetal: 0, crestTint: [1.08, 1.12, 0.94], crestRough: 0.76, ledgeColor: '#3b6824', ledgeAmt: 0.5 },
  malastare: { gravel: ['#48483b', '#666654', '#888872'], basin: ['#141e18', '#213022', '#344630'], basinRough: 0.18, basinMetal: 0.04, crestTint: [1.1, 1.08, 0.92], crestRough: 0.78, ledgeColor: '#566430', ledgeAmt: 0.58 },
  lava: { gravel: ['#14100f', '#261c18', '#3c2c24'], basin: ['#0b0806', '#160f0b', '#261812'], basinRough: 0.38, basinMetal: 0.04, basinEmissive: '#ff5210', crestTint: [1.16, 1.02, 0.94], crestRough: 0.9, ledgeColor: '#2a1e1a', ledgeAmt: 0.4 },
  crystal: { gravel: ['#241c32', '#3b3052', '#5a4a74'], basin: ['#3a2c5a', '#5e4c90', '#927ecc'], basinRough: 0.18, basinMetal: 0.1, crestTint: [1.12, 1.04, 1.2], crestRough: 0.44, ledgeColor: '#9878cc', ledgeAmt: 0.5 },
  aquilaris: { gravel: ['#6a6256', '#8e8474', '#b4aa98'], basin: ['#7c6d56', '#988870', '#b4a690'], basinRough: 0.3, basinMetal: 0, cliff: ['#4e4a40', '#7a7464', '#a49c88'], crestTint: [1.1, 1.08, 1.02], crestRough: 0.8, ledgeColor: '#527848', ledgeAmt: 0.55 },
};
export const layersFor = (id: string): TerrainLayers => LAYERS[id] ?? { gravel: ['#3a3a3a', '#555555', '#777777'], basin: ['#444444', '#555555', '#666666'], basinRough: 0.5, basinMetal: 0 };

export function strataTint(def: StrataDef | null | undefined): N {
  if (!def) return vec3(1);
  const wp = positionWorld; const m = macroTexture();
  const warp = texture(m, wp.xz.mul(1 / 180)).r.mul(1.65).add(texture(m, wp.xz.mul(1 / 46)).g.mul(0.38));
  const yBand = wp.y.div(def.band).add(warp);
  const b = fract(yBand);
  const cols = def.c.map(c => vec3(c[0], c[1], c[2]));
  let t = mix(cols[0], cols[1], smoothstep(0.2, 0.27, b));
  t = mix(t, cols[2], smoothstep(0.5, 0.57, b));
  if (cols[3]) t = mix(t, cols[3], smoothstep(0.76, 0.83, b));
  const seam1 = oneMinus(smoothstep(0.0, 0.024, abs(b.sub(0.49)))).mul(0.3);
  const seam2 = oneMinus(smoothstep(0.0, 0.018, abs(b.sub(0.79)))).mul(0.2);
  t = t.mul(oneMinus(max(seam1, seam2)));
  return mix(vec3(1), t, def.amount);
}

export function cloudShade(amount: number): N {
  if (amount <= 0) return float(1);
  const wp = positionWorld.xz; const m = macroTexture();
  const n = texture(m, wp.mul(1 / 1500).add(vec2(time.mul(0.0055), time.mul(0.003)))).r.mul(0.65)
    .add(texture(m, wp.mul(1 / 520).add(vec2(time.mul(0.008), 0.3))).g.mul(0.35));
  return oneMinus(smoothstep(0.5, 0.66, n).mul(amount));
}

/** 2026-12-05 – glint grains: loose, crystalline ground (sand, snow, ice, moon dust) carries a sparse set of mirror grains, each
 *  tilted its own way. A grain flashes when it throws the sun (or a lamp) at the camera – real specular light: it is shadowed, it
 *  wanders as the camera moves, and it needs no emissive term. Returns the mask of the grains (0 … 1) and their tilt in tangent
 *  space (x, y). Grains are `1 / GLINT_CELLS` m apart and fade out where one is smaller than a pixel (30 m).
 *  A grain is deliberately rough enough to sit outside the SSR mirror gate: reflections stay on puddles, ice and metal. */
export const GLINT_CELLS = 22, GLINT_ROUGH = 0.62; // Branch 01a27251: rougher grains – mirror glitter read as noise, not as light
/** Glint grains on the land beside the track, by world (the ground layer of `terrainMaterial`): sand, snow, moon dust, crystal dust,
 *  volcanic glass. The surfaces of the track carry their own amount (`SurfaceDef.tex.glint`). */
export const TERRAIN_GLINT: Record<string, number> = { desert: 0.36, mesa: 0.33, ice: 0.55, oovo: 0.33, crystal: 0.36, lava: 0.15, aquilaris: 0.24 };
export function glintGrains(wxz: N, dist: N): { m: N; tilt: N } {
  const gp = wxz.mul(GLINT_CELLS), cell = floor(gp), f = fract(gp).sub(0.5);
  const cm = cell.sub(floor(cell.div(1024.0)).mul(1024.0)); // (the hash repeats every 39 m: small numbers, the same on every GPU)
  const h1 = fract(sin(dot(cm, vec2(12.9898, 78.233))).mul(43758.5453)), h2 = fract(sin(dot(cm, vec2(39.346, 11.135))).mul(24634.6345));
  const h3 = fract(h1.mul(91.7).add(h2.mul(17.3)));
  const grain = step(0.965, h1).mul(oneMinus(smoothstep(0.13, 0.28, length(f)))); // Branch 01a27251: sparser grains – no glitter carpet
  return { m: grain.mul(ssInv(18.0, 5.0, dist)).mul(0.5), tilt: vec2(h2, h3).mul(2).sub(1).mul(0.4) };
}

/** 2026-12-05 – drifting sand: the wind drives thin veils of grains over loose ground – soft wisps that snake along the wind, in two
 *  layers that travel at different speeds, thicker where a gust passes. Returns how much of the ground a veil hides (0 … 1).
 *  The game sets `DRIFT` every frame: `shift` = the way the veils have travelled (metres, along `WIND_DIR`), `amount` = 0 (still air)
 *  … 1 (storm). No texture of its own: four reads of the macro noise – its two cloud channels. (Tried and dropped: the ridged
 *  channel, stretched twelve to one. Its crests are thin straight lines; the veils looked like white paint strokes on the sand.) */
export const WIND_DIR: [number, number] = [0.936, 0.352]; // (where the ambient dust and snow fly to – particles.ts `initAmbient`)
export const DRIFT: { shift: { value: THREE.Vector2 }; amount: { value: number } } = { shift: uniform(new THREE.Vector2(0, 0)), amount: uniform(0) };
/** Loose ground beside the track with drifting sand, by the world's kind of ground (`ThemeDef.ground`). */
export const DRIFT_GROUND = ['sand', 'snow'];
/** The noise of the veils (0.6 × the slow layer + 0.5 × the fast one) counts as a veil from here … to here – measured on the macro
 *  texture, the sum lies above 0.62 on 30 % of the ground, above 0.67 on 15 % and above 0.73 on 5 %: wisps with a small dense core ·
 *  how much of the ground's colour a full veil replaces. */
export const DRIFT_EDGE: [number, number] = [0.6, 0.78], DRIFT_TINT = 0.42;
/** … and a veil of snow (spindrift over snow, powder and ice): white on white needs more to be seen */
export const DRIFT_SNOW = 0.78;
export function driftVeil(wxz: N, dist: N): N {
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
  return smoothstep(DRIFT_EDGE[0], DRIFT_EDGE[1], slow.mul(0.6).add(fast.mul(0.5))).mul(on).mul(amt).mul(ssInv(320.0, 120.0, dist));
}

export interface TerrainMatOpts {
  themeId: string; ground: TexSet; gravel: TexSet; rock: TexSet; basin: TexSet; layers: TerrainLayers;
  strata: StrataDef | null | undefined; cloud: number; bump: boolean; waterY?: number;
  rockScale?: number; emissive?: string; emissiveIntensity?: number;
  /** Session 20: UV multiplier of the ground layer (mesh UVs tile every 30 m; photo sets need ~11 m) */
  groundScale?: number;
  /** 2026-12-05: glint grains on the loose ground layer (0 = none … 1), see `glintGrains` */
  glint?: number;
  /** 2026-12-05: colour of the veils of sand the wind drives over the loose ground layer ('#rrggbb'), see `driftVeil` – none without it */
  drift?: string;
  /** how much of the ground's colour a full veil replaces (default `DRIFT_TINT`) */
  driftTint?: number;
}

export function terrainMaterial(o: TerrainMatOpts) {
  // Texture budget (WebGPU <= 16/stage incl. env + shadow): 10–11 bindings, zero derivative TBN artifacts.
  const mat = new THREE.MeshStandardNodeMaterial(); mat.roughness = 1; mat.metalness = 0; mat.envMapIntensity = 0.5; // Branch 01a27251: less env sheen – the plastic look came from the mirror-like ground
  const wp = positionWorld, nW = normalize(normalWorld); const dist = length(positionView);
  const sp = attribute('aSplat', 'vec4');
  const m = macroTexture();
  // Branch 01a27251 – de-tiling: warp the ground UV by macro noise so the square repeat never reads as a grid,
  // and blend the rotated second sample over most of the ground instead of only in the breaks.
  const warp = texture(m, uv().mul(0.031)).rg.mul(2).sub(1);
  const uvG = uv().mul(o.groundScale ?? 1).add(warp.mul(0.09));
  const mv = texture(m, uv().mul(0.0931)).r.mul(0.6).add(texture(m, uv().mul(0.0217).add(0.37)).g.mul(0.4));
  const gT = texture(o.ground.map, uvG), gNT = texture(o.ground.normalMap, uvG);
  // A second, rotated ground sample with its own normal. It covers the identical square repeat without a third texture set.
  const altG = vec2(uvG.x.mul(0.417).add(uvG.y.mul(0.139)), uvG.y.mul(0.403).sub(uvG.x.mul(0.072))).add(vec2(0.271, 0.593));
  const gT2 = texture(o.ground.map, altG), gNT2 = texture(o.ground.normalMap, altG);
  const gBreak = smoothstep(0.18, 0.76, mv.mul(0.72).add(0.14));
  const gAlt = gBreak.mul(0.85);
  const gAlb = mix(gT.rgb, gT2.rgb, gAlt), gNrm = mix(gNT, gNT2, gAlt.mul(0.64));
  const uvR = wp.xz.mul(1 / 7.2); const rT = texture(o.gravel.map, uvR), rNT = texture(o.gravel.normalMap, uvR);
  const uvB = wp.xz.mul(1 / 17.5); const bT = texture(o.basin.map, uvB), bNT = texture(o.basin.normalMap, uvB);
  const ts = o.rockScale ?? 1 / 25;
  // Smooth continuous bi-planar rock blend (no hard 45° select() mipmap discontinuity!)
  const wx = nW.x.mul(nW.x), wz = nW.z.mul(nW.z); const invSw = float(1.0).div(wx.add(wz).add(1e-4));
  const bx = wx.mul(invSw), bz = wz.mul(invSw);
  const uvKx = wp.zy.mul(ts), uvKz = wp.xy.mul(ts);
  const kT = texture(o.rock.map, uvKx).mul(bx).add(texture(o.rock.map, uvKz).mul(bz));
  const kNT = texture(o.rock.normalMap, uvKx).mul(bx).add(texture(o.rock.normalMap, uvKz).mul(bz));

  const dTex = detailNormalTexture(detailKindForTheme(o.themeId));
  const detMid = texture(dTex, wp.xz.mul(1 / 9.5));
  const detFine = texture(dTex, wp.xz.mul(1 / 1.75));
  const midF = float(o.bump ? 0.48 : 0).mul(ssInv(210.0, 26.0, dist));
  const microF = float(o.bump ? 0.58 : 0).mul(ssInv(50.0, 6.0, dist));

  const gC = gAlb.mul(mix(float(0.72), float(1.24), mv));
  const rC = rT.rgb.mul(mix(float(0.84), float(1.14), mv));
  const bC = bT.rgb.mul(mix(float(0.88), float(1.1), mv));
  let kC: N = kT.rgb.mul(strataTint(o.strata));

  const slope = oneMinus(clamp(nW.y, 0.0, 1.0));
  let ledgeW: N = float(0);
  if (o.layers.ledgeColor && (o.layers.ledgeAmt ?? 0) > 0) {
    ledgeW = ssInv(0.46, 0.2, slope).mul(smoothstep(0.32, 0.68, kT.a.add(mv.mul(0.25)))).mul(o.layers.ledgeAmt!);
    kC = mix(kC, color(o.layers.ledgeColor).mul(mix(float(0.85), float(1.1), mv)), ledgeW);
  }
  const wG = smoothstep(0.34, 0.64, sp.x.add(rT.a.sub(gT.a).mul(0.72)));
  const wB = smoothstep(0.38, 0.6, sp.y.add(bT.a.sub(0.5).mul(0.28)).add(mv.sub(0.5).mul(0.24))).mul(ssInv(0.2, 0.06, slope));
  // Rock by steepness. `sp.w` = the slope of the steepest face that meets in the vertex (terrain.ts): a steep face is rock in all its
  // corners, also where the vertex normal is flat (foot and rim of a low cliff) – read from the normal alone, such faces ran out
  // into sand: rock teeth along every low cliff (2026-11-23). The change to the other layers lies on the flat ground beside it.
  const wK = smoothstep(0.19, 0.35, max(slope, sp.w).add(kT.a.sub(0.5).mul(0.22)).add(mv.sub(0.5).mul(0.1)));

  let col: N = mix(mix(mix(gC, rC, wG), bC, wB), kC, wK);
  // Large patches drift from warm dry ground to dark, mineral-rich soil. No extra texture read.
  // Branch 01a27251: stronger large-scale variation – the ground read as one flat colour before.
  const tintShift = mv.sub(0.5).mul(0.22);
  const patchy = smoothstep(0.2, 0.8, gBreak.add(mv.sub(0.5).mul(0.22)));
  col = col.mul(vec3(float(1).add(tintShift), float(1).add(tintShift.mul(0.27)), float(1).sub(tintShift.mul(0.62))));
  col = mix(col, col.mul(vec3(0.82, 0.81, 0.76)), patchy.mul(0.32).mul(oneMinus(wK)));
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
    wetShore = ssInv(2.8, 0.0, dh).mul(smoothstep(-1.5, 0.0, dh));
    const waveOff = sin(wp.x.mul(0.22).add(time.mul(1.7))).mul(0.22).add(mv.sub(0.5).mul(0.55));
    const foam = ssInv(0.75, 0.06, abs(dh.sub(0.15).add(waveOff))).mul(ssInv(0.55, 0.15, slope));
    col = col.mul(mix(float(1.0), float(0.66), wetShore));
    const foamCol = o.themeId === 'ice' ? vec3(0.86, 0.93, 1.0) : o.themeId === 'jungle' ? vec3(0.72, 0.82, 0.72) : vec3(0.9, 0.94, 0.97);
    col = mix(col, foamCol, foam.mul(o.themeId === 'aquilaris' ? 0.72 : 0.42));
  }
  // drifting sand (2026-12-05): over the loose ground only – not over rock, gravel, a basin or a wet shore
  const veil: N = o.drift ? driftVeil(wp.xz, dist).mul(oneMinus(wK)).mul(oneMinus(wG)).mul(oneMinus(wB)).mul(oneMinus(wetShore)) : null;
  if (veil) col = mix(col, color(o.drift!), veil.mul(o.driftTint ?? DRIFT_TINT));

  col = col
    .mul(mix(float(1), detMid.a.mul(0.34).add(0.83), midF.mul(oneMinus(wK.mul(0.6)))))
    .mul(mix(float(1), detFine.a.mul(0.54).add(0.73), microF))
    .mul(vertexColor())
    .mul(cloudShade(o.cloud));
  mat.colorNode = col;

  if (o.bump) {
    const dec = (t: N) => t.xyz.mul(2).sub(1);
    const nFade = ssInv(750.0, 140.0, dist); // distance normal attenuation eliminates horizon specular shimmer
    let n: N = mix(mix(mix(dec(gNrm), dec(rNT), wG), dec(bNT), wB.mul(0.8)), dec(kNT), wK.mul(0.85));
    const midN = detMid.xy.mul(2).sub(1).mul(midF).mul(oneMinus(wB.mul(0.65))).mul(0.8);
    const fineN = detFine.xy.mul(2).sub(1).mul(microF).mul(0.85);
    let nxy: N = n.xy.mul(nFade).add(midN).add(fineN);
    if (veil) nxy = nxy.mul(oneMinus(veil.mul(0.55))); // (a veil is smooth: it hides the grain of the ground under it)
    if (glint) nxy = mix(nxy, glint.tilt, glint.m);
    mat.normalNode = xzNormalToView(nW, nxy, max(n.z, float(0.35)));
  }

  const bR = float(o.layers.basinRough).mul(bNT.a.mul(1.25).add(0.15));
  let rough: N = mix(mix(mix(gNrm.a, rNT.a, wG), bR, wB), mix(kNT.a, float(0.76), ledgeW), wK)
    .mul(mix(float(0.92), float(1.08), mv));
  if (o.layers.crestRough !== undefined) rough = mix(rough, float(o.layers.crestRough), clamp(sp.z, 0.0, 1.0).mul(0.45));
  if (wy > -1e8 && o.themeId !== 'lava') rough = mix(rough, float(0.34), wetShore.mul(0.7));
  // Distance specular anti-aliasing: glossy frozen lakes & swamps smoothly widen roughness with distance
  // Branch 01a27251: earlier + stronger – distant ground glittered because roughness stayed mirror-low.
  rough = mix(rough, max(rough, float(0.6)), smoothstep(30.0, 160.0, dist));
  if (glint) rough = mix(rough, float(GLINT_ROUGH), glint.m);
  mat.roughnessNode = clamp(rough, 0.3, 1.0);
  if (o.layers.basinMetal > 0) mat.metalnessNode = wB.mul(o.layers.basinMetal);

  let em: N = null;
  if (o.ground.emissiveMap) em = texture(o.ground.emissiveMap, uvG).rgb.mul(color(o.emissive ?? '#ffffff')).mul(o.emissiveIntensity ?? 1.05).mul(oneMinus(wK));
  if (o.layers.basinEmissive) {
    // Branch 01a27251: flowing lava – the glow travels with the macro flow field and breaks into fine cracks instead of pulsing flat
    const flow = texture(m, wp.xz.mul(1 / 60).add(vec2(time.mul(0.012), time.mul(0.008)))).r.mul(0.6).add(texture(m, wp.xz.mul(1 / 14).sub(vec2(time.mul(0.02), 0.0))).g.mul(0.4));
    const pulse = sin(time.mul(2.2).add(wp.x.mul(0.06)).add(flow.mul(6.0))).mul(0.16).add(0.9);
    const cracks = texture(m, wp.xz.mul(1 / 3.1).add(vec2(time.mul(0.015), time.mul(-0.01)))).b.mul(0.35).add(0.8);
    const be = color(o.layers.basinEmissive).mul(ssInv(0.32, 0.1, bT.a)).mul(1.85).mul(pulse).mul(cracks).mul(wB);
    em = em ? em.add(be) : be;
  }
  if (wy > -1e8 && o.themeId === 'lava') {
    const lavaRim = ssInv(3.2, 0.0, max(wp.y.sub(wy), 0.0)).mul(1.25);
    const le = color('#ff5a14').mul(lavaRim);
    em = em ? em.add(le) : le;
  }
  if (em) mat.emissiveNode = em;
  return mat;
}

/** Flicker-free, derivative-free TSL water surface (ocean, jungle rivers, glacial meltwater). */
/** Session 20: looks of the lakes the track crosses (the pod hovers directly over them): swamp with algae mats, bubbling methane, mirror lake. */
export interface LiquidLook { deep: string; shallow: string; rough: number; calm: number; cap: number; metal?: number; scum?: string; glow?: string }
export const LIQUIDS: Record<string, LiquidLook> = {
  swamp: { deep: '#141f10', shallow: '#3a4a22', rough: 0.26, calm: 0.35, cap: 0, scum: '#6f8a34' },
  methane: { deep: '#3f4a10', shallow: '#a8b62c', rough: 0.22, calm: 0.6, cap: 0.25, scum: '#e6ec8c', glow: '#5a6a10' },
  mirror: { deep: '#1c1238', shallow: '#5a3f8e', rough: 0.12, calm: 0.12, cap: 0, metal: 0.55 }, // Branch 01a27251: 0.05 was a full SSR mirror
};
/** 2026-12-05 – fluid water (graphics setting `surfaceSim`; waterField.ts, waterDeck.ts). Open water moves: six swells that travel
 *  with the wind – real waves with a height, not a scrolling picture. The surface is lit by their slope and, where the mesh is fine
 *  enough, lifted by them. The game sets `SWELL.amp` every frame (calm … windy). */
export const SWELL: { amp: { value: number } } = { amp: uniform(0.7) };
/** the swells of the open sea: direction off the wind (degrees) · length (m) · height of the crest above the mean level (m)
 *  Branch 01a27251: 10 waves instead of 6 – the short chop (2.2 / 1.4 / 0.9 m) is what makes the surface read as rough water, not as a swell picture */
const SWELL_WAVES: [number, number, number][] = [[14, 41, 0.13], [-33, 27, 0.105], [52, 17, 0.09], [-9, 11, 0.065], [-58, 7.3, 0.048], [31, 4.6, 0.03], [78, 2.2, 0.016], [-72, 1.4, 0.011], [5, 0.9, 0.007], [110, 3.1, 0.013]];
/** the highest the swell can stand above its mean level at `scale` 1 and SWELL.amp 1, metres */
export const SWELL_TOP = SWELL_WAVES.reduce((a, w) => a + w[2], 0);
/** What one pixel covers along the view on a level surface is `dist² × SWELL_PIXEL / height of the camera above it` metres (the
 *  angle of a pixel at 1080 lines and 60° field of view). A swell that is shorter than a few pixels is left out of the slope there:
 *  sampled once per pixel it would glitter at random – a picture filters itself through its mip levels, a formula does not. */
const SWELL_PIXEL = 0.001;
/** Height (metres) and slope (∂h/∂x, ∂h/∂z) of the swell at a point of the water. `scale` = how rough this water is (1 = open sea).
 *  `foot` (metres a pixel covers, see SWELL_PIXEL) fades the slope of each swell out where it is no longer resolved – without it
 *  (the vertex stage) all six are returned in full. */
export function swellWaves(wxz: N, scale: number, foot?: N): { h: N; grad: N } {
  const wa = Math.atan2(WIND_DIR[1], WIND_DIR[0]); let h: N = float(0), gx: N = float(0), gz: N = float(0);
  SWELL_WAVES.forEach(([deg, L, a], i) => {
    const ang = wa + (deg * Math.PI) / 180, dx = Math.cos(ang), dz = Math.sin(ang), k = (2 * Math.PI) / L, w = Math.sqrt(9.81 * k); // (deep water: long swells run faster)
    const ph: N = wxz.x.mul(dx * k).add(wxz.y.mul(dz * k)).sub(time.mul(w)).add(i * 1.7);
    h = h.add(sin(ph).mul(a * scale));
    let c: N = cos(ph).mul(a * k * scale); if (foot) c = c.mul(oneMinus(smoothstep(L / 8, L / 3, foot)));
    gx = gx.add(c.mul(dx)); gz = gz.add(c.mul(dz));
  });
  const amp = SWELL.amp as unknown as N;
  return { h: h.mul(amp), grad: vec2(gx, gz).mul(amp) };
}
/** how much steeper than they are the waves of the field are lit (a wake of a few centimetres has to read at 110 m/s) ·
 *  how much lighter a crest of one metre is (thin water lets the light through) */
export const WAKE_SLOPE = 1.5, CREST_TINT = 1.6;
/** Fluid water for a water material: `swell` = how rough the water is (1 = open sea, 0.1 = a mirror lake) · `sim` = the waves and
 *  the foam the pods leave (waterDeck.ts; absent: the track has no lake) · `displace` = the mesh is fine enough to be lifted by the
 *  waves: it carries the vertex attribute `aSwell` (0 … 1: how much of the wave height a vertex takes – 0 at the rim of the sheet)
 *  and lies in world coordinates · `lift` (metres): the sheet lies over another water surface – it is raised by this much where
 *  `aSwell` is 1 and no trough reaches deeper, so the surface below never shows through. */
export interface WaterFx { swell: number; sim?: WaveLook | null; displace?: boolean; lift?: number }
export function waterMaterial(themeId: string, normTex: THREE.Texture, cloud: number, hole?: { tex: THREE.Texture; x0: number; z0: number; sx: number; sz: number }, look?: LiquidLook, fx?: WaterFx) {
  const mat = new THREE.MeshStandardNodeMaterial({ polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  const wp = positionWorld.xz; const dist = length(positionView); const m = macroTexture();
  const deep = color(look?.deep ?? (themeId === 'ice' ? '#3f6e8e' : themeId === 'jungle' ? '#12362d' : '#0f5072'));
  const shallow = color(look?.shallow ?? (themeId === 'ice' ? '#82b4d4' : themeId === 'jungle' ? '#285e4c' : '#268cb0'));
  const swell = texture(m, wp.mul(1 / 220).add(vec2(time.mul(0.007), time.mul(0.004)))).r;
  const chop = texture(m, wp.mul(1 / 46).sub(vec2(time.mul(0.014), time.mul(-0.011)))).g;
  // Branch 01a27251: fine surface detail (1/7 m + 1/2.2 m grain) – the water used to read as one flat colour with a swell on top
  const fine = texture(m, wp.mul(1 / 7).add(vec2(time.mul(0.03), time.mul(-0.022)))).b;
  const grain = texture(m, wp.mul(1 / 2.2).sub(vec2(time.mul(0.05), time.mul(0.04)))).r;
  const whitecap = smoothstep(0.73, 0.88, swell.mul(0.55).add(chop.mul(0.55))).mul(look ? look.cap : themeId === 'aquilaris' ? 0.5 : 0.2).mul(ssInv(700.0, 80.0, dist)).mul(grain.mul(0.5).add(0.65));
  let col = mix(deep, shallow, smoothstep(0.28, 0.74, swell.mul(0.7).add(chop.mul(0.3))));
  col = col.mul(fine.mul(0.14).add(0.93));
  col = mix(col, look?.scum ? color(look.scum) : vec3(0.86, 0.92, 0.96), whitecap);
  let scumM: N = float(0);
  if (look?.scum) { // drifting mats of algae / foam: static world-space patches, slowly breathing
    scumM = smoothstep(0.52, 0.66, texture(m, wp.mul(1 / 64).add(vec2(time.mul(0.0012), 0.0))).g.mul(0.6).add(texture(m, wp.mul(1 / 17)).r.mul(0.4))).mul(0.85);
    col = mix(col, color(look.scum).mul(texture(m, wp.mul(1 / 5)).b.mul(0.5).add(0.7)), scumM);
  }
  // fluid water: the slope of the real waves (swell, and what the pods have stirred up), their height, the foam of the wakes
  let grad: N = null, foam: N = null, foamTone: N = null;
  if (fx) {
    const foot: N = dist.mul(dist).mul(SWELL_PIXEL).div(max(abs(cameraPosition.y.sub(positionWorld.y)), 1.5));
    const sw = swellWaves(wp, fx.swell, foot); grad = sw.grad; let crest: N = sw.h.mul(ssInv(260.0, 60.0, dist));
    if (fx.sim) {
      const r = fx.sim.ripple(wp, dist); grad = grad.add(r.grad.mul(WAKE_SLOPE)); crest = crest.add(r.h.mul(1.5));
      // foam breaks up as it thins out: a noise decides where it goes first. And thick foam is not one white – it is bubbles,
      // lighter and darker ones (a fine noise shades it)
      const grain: N = texture(m, wp.mul(1 / 3.3).add(vec2(time.mul(0.02), 0.0))).b.mul(0.5).add(texture(m, wp.mul(1 / 0.9)).g.mul(0.5));
      foam = smoothstep(grain.mul(0.85), grain.mul(0.85).add(0.3), r.foam);
      foamTone = texture(m, wp.mul(1 / 0.41).sub(vec2(0.0, time.mul(0.012)))).r.mul(0.34).add(0.7);
      // Branch 01a27251: gischt edge – a second, finer breakup so the foam fringe reads as spray, not as a painted strip
      foam = foam.mul(texture(m, wp.mul(1 / 0.55).add(vec2(time.mul(0.06), time.mul(-0.05)))).g.mul(0.45).add(0.62));
    }
    col = mix(col, shallow.mul(1.12), clamp(crest.mul(CREST_TINT), 0.0, 0.55)).mul(clamp(crest.mul(CREST_TINT * 0.6), -0.3, 0.0).add(1.0));
    if (foam) col = mix(col, (look?.scum ? mix(color(look.scum), vec3(0.9, 0.94, 0.92), 0.55) : vec3(0.88, 0.93, 0.96)).mul(foamTone), foam.mul(0.9));
  }
  col = col.mul(cloudShade(cloud));
  mat.colorNode = col;
  if (look?.glow) mat.emissiveNode = color(look.glow).mul(smoothstep(0.45, 0.8, chop).mul(0.6).add(0.15));
  // Exact analytical world-space wave normal + smooth distance attenuation (zero dFdx underflow, zero sun-glint strobe!)
  const nFade = ssInv(520.0, 30.0, dist);
  const n1 = texture(normTex, wp.mul(1 / 38).add(vec2(time.mul(0.018), time.mul(0.012)))).xy.mul(2).sub(1);
  const n2 = texture(normTex, wp.mul(1 / 15).sub(vec2(time.mul(0.024), time.mul(-0.018)))).xy.mul(2).sub(1);
  const n3 = texture(normTex, wp.mul(1 / 4.5).add(vec2(time.mul(0.045), time.mul(-0.038)))).xy.mul(2).sub(1); // Branch 01a27251: fine chop normal – structure at arm's length
  let wxy: N = n1.mul(0.48).add(n2.mul(0.36).mul(ssInv(180.0, 20.0, dist))).add(n3.mul(0.24).mul(ssInv(90.0, 14.0, dist))).mul(nFade).mul(look ? look.calm : 1);
  if (foam) wxy = wxy.mul(oneMinus(foam.mul(0.6)));
  if (grad) wxy = wxy.sub(grad); // (a normal leans against the slope)
  mat.normalNode = transformNormalToView(normalize(vec3(wxy.x, float(1.0), wxy.y)));
  let baseR: N = mix(mix(float(look ? look.rough : themeId === 'ice' ? 0.3 : 0.24), float(0.52), whitecap), float(0.62), scumM); // Branch 01a27251: 0.14/0.2 fed the SSR mirror gate – lake stutter + shimmer
  if (foam) baseR = mix(baseR, float(0.6), foam);
  mat.roughnessNode = mix(baseR, float(look ? Math.max(look.rough, 0.28) : 0.42), smoothstep(45.0, 320.0, dist));
  mat.metalness = look?.metal ?? 0.16; mat.envMapIntensity = 0.85;
  if (hole) { // Session 17: no water where an underwater tunnel breaks through the surface (otherwise the plane would cut through its interior)
    const hv = texture(hole.tex, positionWorld.xz.sub(vec2(hole.x0, hole.z0)).div(vec2(hole.sx, hole.sz))).r;
    mat.opacityNode = oneMinus(smoothstep(0.45, 0.55, hv)); mat.alphaTest = 0.5;
  }
  if (fx?.displace) { // the sheet is lifted by the waves (it lies in world coordinates: the raw position is the world position)
    const pw: N = positionGeometry.xz, d: N = length(positionGeometry.sub(cameraPosition)), lift = fx.lift ?? 0;
    let y: N = swellWaves(pw, fx.swell).h; if (fx.sim) y = y.add(fx.sim.lift(pw, d));
    y = y.mul(ssInv(420.0, 150.0, d));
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
  const a = p.x.mul(0.31).add(p.y.mul(0.18)).sub(time.mul(0.47));
  const b = p.y.mul(0.65).sub(p.x.mul(0.23)).add(time.mul(0.69));
  const u = cos(a).mul(0.118), v = cos(b).mul(0.047);
  return { height: sin(a).mul(0.118).add(sin(b).mul(0.047)), grad: vec2(u.mul(0.31).sub(v.mul(0.23)), u.mul(0.18).add(v.mul(0.65))) };
}

export function lavaSeaMaterial(lava: TexSet, sim?: LavaLook) {
  const mat = new THREE.MeshStandardNodeMaterial({ polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  const wp = positionWorld.xz; const dist = length(positionView); const m = macroTexture();
  const flow = vec2(time.mul(0.03), time.mul(0.018)); // layer 1 creeps at ≈ 1.4 m/s, layer 2 against it at ≈ 0.5 m/s
  const warp = texture(m, wp.mul(1 / 140).add(flow.mul(0.15))).rg.sub(0.5).mul(0.3);
  const wake = sim?.read(wp), current = convection(wp);
  // The two skins slide at different velocities; transverse flow splits them at the edge of a pressure wave.
  const shear = wake ? current.grad.mul(0.53).sub(wake.flow.mul(0.14)) : current.grad.mul(0.53);
  const uv1 = wp.mul(1 / 40).add(flow).add(warp).add(shear);
  const uv2 = wp.mul(1 / 17).sub(flow.mul(0.85)).add(warp.mul(1.4)).sub(shear.mul(1.3));
  const glowTex = lava.emissiveMap ?? lava.map;
  const c1 = texture(lava.map, uv1), e1 = texture(glowTex, uv1).r, e2 = texture(glowTex, uv2).r;
  const n1 = texture(lava.normalMap, uv1).xy.mul(2).sub(1), n2 = texture(lava.normalMap, uv2).xy.mul(2).sub(1);
  let nxy = n1.mul(0.6).add(n2.mul(0.4)).mul(ssInv(480.0, 40.0, dist)).mul(0.68).sub(current.grad);
  // thin skin in slow patches of 60–200 m (they drift too); the far sea keeps light and dark regions instead of an even carpet
  const patch = smoothstep(0.3, 0.72, texture(m, wp.mul(1 / 95).sub(flow.mul(0.2))).g);
  const region = texture(m, wp.mul(1 / 620)).b.mul(0.7).add(0.55);
  const vein = clamp(max(e1, e2.mul(0.85)).mul(1.5), 0.0, 1.0);
  let heat = clamp(vein.mul(patch.mul(0.8).add(0.5)).mul(region), 0.0, 1.0);
  if (wake) {
    // The darker folded shell piles up at the sides. Tears reveal fresh yellow melt before cooling to basalt.
    const tears = texture(m, wp.mul(0.44).add(wake.flow).sub(flow)).g;
    const torn = smoothstep(0.065, 0.92, wake.heat.mul(e2.mul(0.45).add(tears.mul(0.92)).add(0.228)).add(length(wake.flow).mul(0.51)));
    const lip = smoothstep(0.025, 0.16, wake.rise);
    heat = mix(heat.mul(oneMinus(lip.mul(0.72))), tears.mul(0.328).add(0.672), torn);
    nxy = nxy.mul(oneMinus(torn.mul(0.59))).sub(wake.slope.mul(1.78));
    const p = positionGeometry.xz;
    const displacement = convection(p).height.add(sim!.lift(p)).mul(attribute('aSwell', 'float'));
    mat.positionNode = positionLocal.add(vec3(0, displacement, 0));
  }
  const hotCore = smoothstep(0.5, 0.95, heat);
  const melt = patch.mul(0.42).add(0.12).mul(region); // the glow under the skin
  mat.colorNode = mix(c1.rgb.mul(0.7), vec3(0.3, 0.07, 0.02), clamp(heat.add(melt.mul(0.5)), 0.0, 1.0));
  mat.normalNode = transformNormalToView(normalize(vec3(nxy.x, float(1.0), nxy.y)));
  mat.roughnessNode = mix(float(0.76), float(0.17), heat);
  mat.metalness = 0.04; mat.envMapIntensity = 0.84;
  const pulse = sin(time.mul(1.6).add(wp.x.mul(0.03)).add(wp.y.mul(0.02))).mul(0.1).add(0.92);
  mat.emissiveNode = mix(color('#d33104'), color('#ff9d27'), hotCore).mul(heat).mul(1.78).add(color('#a82404').mul(melt)).mul(pulse);
  if (wake) mat.emissiveNode = (mat.emissiveNode as N).add(color('#ffad43').mul(wake.heat).mul(0.37));
  return mat;
}
