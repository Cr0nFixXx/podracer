import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
/** Session 13: global runtime weather level for all surface materials. `wet` 0..1 scales puddles, darkening and gloss of every material
 *  compiled with `wet > 0` (dynamic rain → the road gets wet and dries again). Keep it at 1 on worlds without dynamic rain. */
/** `tint` (2026-11-23, methane rain on Malastare): colour of the wetness – a multiplier on wet ground and puddles. White = water. */
export { WEATHER };
const {
  Break, Fn, If, Loop, abs, attribute, cameraPosition, cameraViewMatrix, clamp, color, cos, cross, dFdx, dFdy, dot, float, fwidth, inverseSqrt, length, materialColor, materialRoughness, max, mix, vec4,
  normalLocal, normalView, normalViewGeometry, normalWorldGeometry, normalize, positionLocal, positionView, positionWorld, pow,
  interleavedGradientNoise, oneMinus, screenCoordinate, select, sin, smoothstep, texture, uniform, uv, vec2, vec3, vertexColor, min,
} = TSL;
import { glacierIce, iceSheet, type GlacierLook } from './render/glacier';
import { OILED, oilFilm, refineryPan } from './render/refineryGround';
import { forestCover, forestPan, mossRock } from './render/forestFloor';
import { ashRoad, ashTop, basaltColumns, crustPan } from './render/lavaGround';
import { blownSand, type SandTones } from './render/desertFloor';
import { heightSpan, aggregateTexture, detailNormalTexture, macroTexture, type DetailKind, type TexSet } from './textures';
import { rainSlopes, DRIFT_SNOW, DRIFT_TINT, GLINT_ROUGH, cloudShade, driftVeil, glintGrains, strataTint, type StrataDef } from './terrainMaterial';
import type { SandLook } from './sandDeck';
import { deposits, FINER, patches, settleEdge, TEXEL } from './groundSampling';
import { TUNE } from './render/tuning';
import { calmGloss, poolWaves, RELIEF_REACH, runoff, RUNOFF_TINT, selfShadow, soaked, TO_SUN, WEATHER } from './render/surface';

/* ------------------------------------------------------------------------------------------------
 * High-performance, flicker-free track & cliff surface material (WebGPU):
 *  - Safe epsilon-guarded TBN (`safePerturbNormal`): eliminates NaN/Inf specular flashes on degenerate
 *    caps, box-UV seams, flat cliff ledges, and high-s road UVs; smoothly fades bump at far range.
 *  - Fast 6–12 step adaptive POM with 12–48 m distance fade (~4× cheaper on 4K displays).
 *  - Distance specular anti-aliasing on puddles, ice, and metallic city/Oovo roads (zero strobing).
 *  - Filtered mip-2 bounded vertex displacement (never swims or Z-fights decals/pads/markings).
 * ---------------------------------------------------------------------------------------------- */

export interface SurfaceOpts {
  /** 0 … 1: how wet the sea keeps this ground in clear weather, in stretches some 60 m wide */ tide?: number;
  /** Only unbuilt surfaces can rotate. Deck rails, lights and painted lanes stay continuous. */
  formation?: 'sediment' | 'rock' | 'ice' | 'deck';
  repeat?: [number, number];
  /** `rock` only: one tile of the picture covers this many metres, whatever the size of the object (see `stoneFace`) */ metres?: number;
  parallax?: number;
  layers?: number;
  roughness?: number;
  metalness?: number;
  color?: string;
  emissive?: string;
  emissiveIntensity?: number;
  envMapIntensity?: number;
  normalScale?: number;
  macro?: number;
  detail?: number;
  detailScale?: number;
  /** Fraction of exposed stone in this road's loose sediment. */
  aggregate?: number;
  /** metres of one tile of that grit (default 9.43: chips of 30 to 50 cm, for wild ground). A made road has grit of a few centimetres */ grit?: number;
  detailKind?: DetailKind;
  triplanar?: { set: TexSet; scale: number; tint?: string };
  ledge?: { color: string; amount: number; rough?: number };
  bump?: boolean;
  displace?: number;
  micro?: number;
  microScale?: [number, number];
  vertexColors?: boolean;
  /** plan step 2B: ground that has gathered at the foot of a stone. The mesh carries the ground it stands on as a plane per instance
   *  (`aSeat`: height at the origin, rise along x and z, height of the deposit in metres, see rockKit.ts) */ seat?: { color: string };
  wet?: number;
  puddles?: number;
  rain?: boolean;
  snow?: number;
  strata?: StrataDef | null;
  cloud?: number;
  /** The vertex attribute `aFade` (0 = gone … 1 = solid) thins the surface out – transitions between ground surfaces, the shoulder
   *  of a natural road. `true` (Session 20) = hard noise dissolve (alpha test, opaque pass). `'soft'` (2026-11-23) = the surface is
   *  alpha-blended over what lies below: drifts with soft rims that fill the hollows of the picture first. A soft material is
   *  transparent, writes depth and must be drawn right after the opaque pass (`GROUND_ORDER`, see `StaticBatcher.addStrip`). */
  fade?: boolean | 'soft';
  /** UVs are world-space (x / tile, z / tile): no edge-based effects (edge snow, edge-locked displacement) */
  worldUV?: boolean;
  /** ice one can look into instead of the picture of ice (render/glacier.ts, plan step 2L) */ glacier?: GlacierLook;
  /** frozen falls hang over stretches of this rock (render/glacier.ts) */ icefall?: boolean | number; /* a number: how much rarer they are than on Ando Prime, 0.1 = half of them, below 0 = more, -0.2 = most of the wall */
  /** 0 … 1: how far the colours of the picture are drawn to their mean, for ground that is one colour (snow) */ even?: number;
  /** the desert: sand the wind has laid over this ground (render/desertFloor.ts) */ drifted?: SandTones;
  /** the crusted floor of a refinery (render/refineryGround.ts, plan step 2M) or slabs of cooled lava (`'crust'`, render/lavaGround.ts, 2N) or a forest path (`'forest'`, render/forestFloor.ts, 2O) instead of the lane picture */ pan?: boolean | 'crust' | 'forest';
  /** leaves and moss on the loose grounds of the rain forest (render/forestFloor.ts, 2O) */ wooded?: boolean;
  /** columns of basalt in this rock (render/lavaGround.ts, 2N) */ columns?: boolean;
  /** ash falls on this ground all the time (render/lavaGround.ts, 2NB) */ ashen?: boolean;
  /** films of oil run down this rock */ oily?: boolean;
  /** limestone under moss and lichen (render/forestFloor.ts, 2O) */ mossy?: boolean;
  /** 2026-12-05: glint grains (0 = none … 1) – sand, snow, ice, moon dust sparkle in the sun (terrainMaterial.ts → `glintGrains`).
   *  `glintOn: 'snow'`: only where the material's own snow lies (the road of the ice world). */
  glint?: number; glintOn?: 'snow';
  /** 2026-12-05 – dynamic ground: the relief of the furrows the engines press into this ground (sandDeck.ts). Lit like the ground
   *  itself: the slope of the relief tilts the normal, a trough is a little darker, a rim a little lighter. */
  sand?: SandLook;
  /** plan step 2I: how much deeper than the field this ground gives way, what comes to light in a fresh furrow (factor on its colour), the clods
   *  on its rim, and the metres of one repeat of its picture (the picture sinks with the ground) */
  furrow?: { deep: number; edge: number; rim?: number; floor: number; fresh: [number, number, number]; clods: number; tile: number };
  /** next chain (plan step 1H): the relief throws its own shadow, the gloss does not flicker, hollows hide from the light of the sky, wet
   *  ground darkens by how porous it is, and water runs down steep rock. Without it the material is the one of the classic chain. */
  core?: boolean;
  /** 2026-12-05 – drifting sand: colour of the veils the wind drives over this ground and how much of them it carries (0 … 1),
   *  see `driftVeil` in terrainMaterial.ts */
  drift?: { color: string; amount: number; /** how much of the ground's colour a full veil replaces (default `DRIFT_TINT`) */ tint?: number };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
const ssInv = (a: number, b: number, x: N) => oneMinus(smoothstep(b, a, x));
/** dynamic ground: a fresh trough is this much darker than the ground beside it (the loose bright grains are blown out of it) ·
 *  how much of the ground's own picture – ripples, stones – a fresh trough wipes out */
export const SAND_SHADE = 0.2, SAND_PRESS = 0.85;

/** Safe derivative TBN that never overflows/NaNs on degenerate UVs and fades smoothly into the horizon. */
function safePerturbNormal(tsN: N, uvIn: N, dist: N) {
  const p = positionView, Nn = normalize(normalView);
  const dp1 = dFdx(p).mul(128.0), dp2 = dFdy(p).mul(128.0);
  const duv1 = dFdx(uvIn).mul(128.0), duv2 = dFdy(uvIn).mul(128.0);
  const dp2p = cross(dp2, Nn), dp1p = cross(Nn, dp1);
  const T = dp2p.mul(duv1.x).add(dp1p.mul(duv2.x));
  const B = dp2p.mul(duv1.y).add(dp1p.mul(duv2.y));
  const det = max(dot(T, T), dot(B, B));
  const quadJump = dot(dp1, dp1).add(dot(dp2, dp2));
  const valid = smoothstep(1e-7, 2e-6, det).mul(ssInv(220000.0, 55000.0, quadJump)).mul(ssInv(440.0, 110.0, dist));
  const sc = inverseSqrt(max(det, float(1e-7))).mul(valid);
  return normalize(T.mul(tsN.x.mul(sc)).add(B.mul(tsN.y.mul(sc))).add(Nn.mul(max(tsN.z, float(0.25)))));
}

/** Fast 6–12 step adaptive POM with secant refinement & strict epsilon guard. With `shade` (next chain, from Ultra on; the gain of
 *  its heights, see `selfShadow`) the way back to the sun is looked at as well: z = how much of its light arrives in the hollow. */
function pomUV(mapWithH: THREE.Texture, uvIn: N, scale: number, maxLayers: number, field?: ReturnType<typeof patches>, shade = 0): N {
  const baseL = Math.max(4, Math.min(6, Math.round(maxLayers * 0.45))) + (shade ? 2 : 0);
  const peakL = baseL * 2;
  return Fn(() => {
    const p = positionView; const d = length(p);
    const duv1 = dFdx(uvIn), duv2 = dFdy(uvIn);
    const dp1 = dFdx(p).mul(128.0), dp2 = dFdy(p).mul(128.0);
    const su1 = duv1.mul(128.0), su2 = duv2.mul(128.0);
    const Nn = normalize(normalViewGeometry);
    const dp2p = cross(dp2, Nn), dp1p = cross(Nn, dp1);
    const T = dp2p.mul(su1.x).add(dp1p.mul(su2.x));
    const B = dp2p.mul(su1.y).add(dp1p.mul(su2.y));
    const det = max(dot(T, T), dot(B, B));
    const quadJump = dot(dp1, dp1).add(dot(dp2, dp2));
    const fade = ssInv(field ? 87.0 : 65.0, field ? 21.0 : 16.0, d).mul(smoothstep(1e-7, 2e-6, det)).mul(ssInv(180000.0, 45000.0, quadJump));
    const out = (shade ? vec3(uvIn, 1) : vec2(uvIn)).toVar();
    If(fade.greaterThan(0.01), () => {
      const invmax = inverseSqrt(max(det, float(1e-7)));
      const V = normalize(p.negate());
      const Vt = vec3(dot(V, T.mul(invmax)), dot(V, B.mul(invmax)), dot(V, Nn));
      const layers = mix(float(peakL), float(baseL), clamp(abs(Vt.z), 0.0, 1.0));
      const layerDepth = float(1).div(layers);
      const P = clamp(Vt.xy.div(max(Vt.z, 0.35)), vec2(-1.4), vec2(1.4)).mul(scale).mul(fade);
      const dUv = P.div(layers);
      const cur = vec2(uvIn).toVar();
      const depth = (p: N) => oneMinus(field ? field.height(mapWithH, p.sub(uvIn), duv1, duv2) : texture(mapWithH, p).grad(duv1, duv2).a);
      // Three taps per height on organic surfaces. A predictor/corrector is
      // sufficient below Ultra; reserve the full occlusion march for Ultra.
      if (field && maxLayers < 12) {
        const near = depth(uvIn).toVar();
        const refined = depth(uvIn.sub(P.mul(near)));
        out.assign(uvIn.sub(P.mul(mix(near, refined, 0.68))));
        return;
      }
      const curDepth = float(0).toVar();
      const h = depth(cur).toVar();
      // Preserve the previous march sample. Re-reading it for refinement
      // used to fetch all three rotated rock patches a second time.
      const previous = float(h).toVar();
      Loop({ start: 0, end: peakL }, ({ i }: { i: N }) => {
        If(curDepth.greaterThanEqual(h).or(float(i).greaterThanEqual(layers)), () => { Break(); });
        previous.assign(h);
        cur.subAssign(dUv);
        h.assign(depth(cur));
        curDepth.addAssign(layerDepth);
      });
      const prev = cur.add(dUv);
      const after = h.sub(curDepth);
      const before = previous.sub(curDepth).add(layerDepth);
      const w = clamp(after.negate().div(max(before.sub(after), 1e-5)), 0.0, 1.0);
      if (!shade) { out.assign(mix(cur, prev, w)); return; }
      const hit = mix(cur, prev, w).toVar(), base = clamp(curDepth.sub(w.mul(layerDepth)), 0, 1).toVar();
      const sun = cameraViewMatrix.mul(vec4(TO_SUN, 0)).xyz, rise = dot(sun, Nn).toVar();
      out.assign(vec3(hit, 1));
      If(rise.greaterThan(0.02).and(d.lessThan(RELIEF_REACH[1])), () => {
        const slope = vec2(dot(sun, T.mul(invmax)), dot(sun, B.mul(invmax))).div(max(rise, 0.16)).mul(scale);
        const block = selfShadow(base, (climbed: N) => depth(hit.add(slope.mul(climbed))), shade);
        out.assign(vec3(hit, oneMinus(block.mul(oneMinus(smoothstep(RELIEF_REACH[0], RELIEF_REACH[1], d))))));
      });
    });
    return out;
  })();
}

/** Rock that grew (plan step 2B): its picture is laid on in METRES, from the side or from above, whichever way the stone faces – not by the
 *  UVs of a shape that is then blown up to a hundred metres. The grain stays the same size on a pebble and on a table mountain, layers run
 *  level through the whole formation. Far away a coarser scale takes over, patch by patch, so that a big wall does not turn into grey.
 *  (2027-01-02, issue #60: each patch changed from one picture to the next, and rock seemed to load its texture in front of the pod. The change is a pattern of pixels
 *  now that fills up over some twenty metres, and TRAA makes a soft blend of it. On the upper levels it lies 2.6 times as far away.)
 *  T, B = the directions of u and v in the world, for the normal. */
export const STONE_FAR = 4.7;
function stoneFace(macro: THREE.Texture, metres: number, dist: N) {
  const p = positionWorld, n = abs(normalWorldGeometry), flat = vec2(p.x.add(p.z.mul(0.62)), p.y.mul(1.13).add(p.z.mul(0.37)).sub(p.x.mul(0.21))).toVar(); // (runs on across every edge)
  const rough = texture(macro, flat.mul(1 / 23)).rgb.sub(0.5).toVar(), w = vec3(n.x.add(rough.x.mul(0.34)), n.y.mul(1.06).add(rough.y.mul(0.34)), n.z.add(rough.z.mul(0.34))).toVar();
  const top = w.y.greaterThan(max(w.x, w.z)).toVar(), east = w.x.greaterThan(w.z).toVar();
  const pick = (v: N): N => select(top, v.xz, select(east, v.zy, v.xy));
  const turn = smoothstep(55, 150, dist.div(TUNE.reach)).sub(rough.x.add(rough.z).mul(0.9).add(0.5)).mul(4.5).add(0.5), far = turn.greaterThan(interleavedGradientNoise(screenCoordinate.xy.add((TUNE.tick as unknown as N).mul(5.588238))).mul(0.98).add(0.01)), k = select(far, float(1 / (metres * STONE_FAR)), float(1 / metres)).toVar();
  return { uv: pick(p).mul(k).toVar(), dx: pick(dFdx(p)).mul(k).toVar(), dy: pick(dFdy(p)).mul(k).toVar(), flat: flat.mul(1 / metres), T: select(top, vec3(1, 0, 0), select(east, vec3(0, 0, 1), vec3(1, 0, 0))), B: select(top, vec3(0, 0, 1), vec3(0, 1, 0)) };
}

export function surfaceMaterial(set: TexSet, o: SurfaceOpts = {}) {
  const [rx, ry] = o.repeat ?? [1, 1];
  const mat = new THREE.MeshStandardNodeMaterial();
  mat.roughness = o.roughness ?? 1; mat.metalness = o.metalness ?? 0;
  mat.color = new THREE.Color(o.color ?? '#ffffff');
  mat.envMapIntensity = Math.min(1.15, o.envMapIntensity ?? 0.85);
  const bump = o.bump ?? true;
  const scroll = uniform(new THREE.Vector2(0, 0));
  mat.userData.scroll = scroll;

  const macro = macroTexture(), stone = o.formation === 'rock' && o.metres ? stoneFace(macro, o.metres, length(positionView)) : null;
  const baseUV = stone ? stone.uv : uv().mul(vec2(rx, ry)).add(scroll), wideUV = stone ? stone.flat : baseUV; // (`wideUV`: for slow variation, never jumps)
  const ice = o.formation === 'ice', rock = o.formation === 'rock';
  if (ice) mat.userData.ice = true;
  const natural = ice || rock || o.formation === 'sediment';
  // Deck UVs include coloured kerbs at u=0 and u=1. Never rotate these atlas
  // borders through the middle of an ice or mud racing lane.
  const scatter = rock || (natural && o.worldUV);
  const mWarp = texture(macro, wideUV.mul(vec2(0.0763, 0.0955)).add(vec2(0.117, 0.361)));
  const warpedBase = scatter ? baseUV.add(mWarp.rg.sub(0.5).mul(rock ? 0.176 : 0.125)) : baseUV;
  const field = scatter ? patches(warpedBase, rock ? 0.142 : ice ? 0.81 : 0.46, stone ?? undefined) : undefined;
  const plx = stone ? 0 : o.parallax ?? 0;
  const span = o.core ? heightSpan(set) : [0, 1] as [number, number]; // (what the height channel really uses)
  const core = !!o.core, shaded = core && plx > 0 && (o.layers ?? 10) >= 12;
  const looked = plx > 0 ? pomUV(set.map, warpedBase, plx, o.layers ?? 10, field, shaded ? Math.min(5, 1 / (span[1] - span[0])) : 0) : warpedBase, pUV = shaded ? looked.xy : looked;
  const dist = length(positionView), cut = o.furrow ?? { deep: 1, edge: 0 };
  // the look into a furrow: the picture, the relief and the shadow are those of the point the eye really meets
  const sunk: N = core && o.sand?.look && o.furrow ? o.sand.look(positionWorld.xz, dist, cut).toVar() : null;
  const inward: N = plx ? pUV.sub(warpedBase) : null, shift: N = sunk ? (inward ? inward.add(sunk.div(o.furrow!.tile)) : sunk.div(o.furrow!.tile)) : inward;
  const sampleSet = field?.sample(set, shift ?? undefined);
  const baseSample = sampleSet?.albedo ?? texture(set.map, pUV).bias(FINER);
  const sampleN = sampleSet?.normal ?? texture(set.normalMap, pUV);
  const sampleH = baseSample.a;

  // ---- weather masks (world space, ripple-faded with distance so rain puddles never strobe!) ----
  const wpos = sunk ? positionWorld.xz.add(sunk).toVar() : positionWorld.xz; const wetAmt = o.wet ?? 0, snowAmt = o.snow ?? 0;
  // (a beach between two tides is wet in broad stretches whatever the weather, and pools are left in its hollows)
  const wetU: N = o.tide ? max(WEATHER.wet as unknown as N, smoothstep(0.5, 0.68, texture(macro, wpos.mul(1 / 115).add(0.61)).r).mul(o.tide)) : WEATHER.wet;
  // the sun reaches a ground through its own relief and out of the shadow of a furrow's rim (sandDeck.ts)
  const trench: N = o.sand?.shade && core ? o.sand.shade(wpos, dist, cut) : null;
  if (shaded || trench) mat.receivedShadowNode = ((light: N) => { let l = light; if (shaded) l = l.mul(looked.z); if (trench) l = l.mul(trench); return l; }) as N;
  let puddle: N = float(0), snowM: N = float(0), ripple: N = vec2(0, 0), glintM: N = null;
  if (wetAmt > 0) {
    const pv = texture(macro, wpos.mul(1 / 70)).b.mul(0.6).add(texture(macro, wpos.mul(1 / 19).add(0.37)).r.mul(0.4));
    const cover = o.puddles ?? 0.3;
    puddle = smoothstep(1 - cover, 1 - cover + 0.08, pv.add(float(0.5).sub(sampleH).mul(0.3)).add((TUNE.puddles as unknown as N).sub(1).mul(0.13))).mul(smoothstep(0, 0.25, TUNE.puddles as unknown as N)).mul(wetU.mul(wetAmt));
    if (o.rain) {
      const ripFade = ssInv(48, 11, dist).mul(ssInv(0.28, 0.06, length(fwidth(wpos))));
      const hit = wpos.mul(0.89).add(mWarp.rg.mul(0.66));
      const cross = vec2(hit.x.add(hit.y.mul(0.79)), hit.y.sub(hit.x.mul(0.79)));
      ripple = rainSlopes(macro, hit, ripFade).add(rainSlopes(macro,cross.mul(1.21),ripFade).mul(0.64));
    }
  }
  if (snowAmt > 0) {
    const e = o.worldUV ? float(1) : min(uv().x, oneMinus(uv().x));
    snowM = oneMinus(smoothstep(0.012, 0.075, e.add(texture(macro, wpos.mul(1 / 9)).g.sub(0.5).mul(0.065)))).mul(snowAmt);
    snowM = max(snowM, smoothstep(0.63, 0.74, texture(macro, wpos.mul(1 / 23).add(0.1)).r).mul(0.45 * snowAmt));
  }

  // ---- albedo ----
  const macroV = mWarp.r.mul(0.6).add(texture(macro, wideUV.mul(0.0217).add(0.37)).g.mul(0.4));
  const macroAmt = o.macro ?? 0.22;
  const broad = smoothstep(0.16, 0.84, macroV.add(mWarp.b.sub(0.5).mul(0.12)));
  const tintShift = mWarp.b.sub(0.5).mul(0.17);
  const scuffed = smoothstep(0.58, 0.88, mWarp.g.add(mWarp.r.mul(0.22)));
  // (`even`: the picture steps back towards its own mean. The scan of a snow field is full of blue-grey footprints, a metre and more on a road)
  const mixedAlbedo = o.even ? mix(baseSample.rgb, texture(set.map, baseUV).level(6.0).rgb, float(o.even)) : baseSample.rgb;
  // ---- dynamic ground (2026-12-05): the relief of the engines' furrows. Where a trough is pressed the picture of the ground is
  //      gone – its ripples and stones are blown out: the albedo comes from a coarse mip level there, the normal map is flattened ----
  const relief = o.sand ? o.sand.relief(wpos, dist, cut) : null;
  const press: N = relief ? clamp(relief.h.negate(), 0.0, 1.0).mul(SAND_PRESS) : null;
  const albedo: N = press ? mix(mixedAlbedo, texture(set.map, baseUV).level(6.0).rgb, press) : mixedAlbedo;
  let col = albedo.mul(materialColor).mul(mix(float(1 - macroAmt), float(1 + macroAmt * 0.8), macroV))
    .mul(mix(float(0.9), float(1.11), broad))
    .mul(vec3(float(1).add(tintShift), float(1).add(tintShift.mul(0.32)), float(1).sub(tintShift.mul(0.72))));
  col = mix(col, col.mul(vec3(0.88, 0.86, 0.82)), scuffed.mul(0.23));
  const strata = o.formation ? deposits(macro, rock ? positionWorld.xz.add(positionWorld.y.mul(vec2(0.21, 0.713))) : wpos,
    o.detailKind ?? 'grit', sampleH, float(ice ? 0.245 : rock ? 0.559 : natural ? 1 : 0.493)) : null;
  if (strata) {
    const cavity = o.even ? mix(smoothstep(0.09, 0.66, sampleH).mul(0.29).add(0.745), float(1), float(o.even)) : smoothstep(0.09, 0.66, sampleH).mul(0.29).add(0.745);
    col = col.mul(strata.tone).mul(cavity);
  }
  // Veins of dark alluvium run through lighter granular ridges. Warp in world
  // metres, not along tile boundaries; filter away subpixel fragments.
  let gravel: N = null, exposure: N = null;
  if (o.aggregate) {
    const drift = texture(macro, wpos.mul(0.0087)).rg.sub(0.5);
    const soil = texture(macro, wpos.mul(vec2(0.032,0.071)).add(drift.mul(0.47)));
    const gritUV = wpos.mul(1/(o.grit ?? 9.43)).add(drift.mul(0.49)).add(soil.rg.mul(0.059));
    const grain = aggregateTexture(), dx = dFdx(gritUV), dy = dFdy(gritUV);
    const resolvable = ssInv(0.062,0.009,length(fwidth(gritUV)));
    // Trace raised aggregate on its own height channel, not the kerb atlas.
    // Keep the unshifted gradients so steep views do not shimmer.
    const bed = texture(grain, gritUV).grad(dx,dy);
    if (plx > 0) {
      const ray = normalize(cameraPosition.sub(positionWorld));
      const step = ray.xz.div(max(0.38,abs(ray.y))).mul(resolvable).mul(0.0135);
      const first = texture(grain,gritUV.add(step.mul(bed.a))).grad(dx,dy);
      // Refine the first intersection where a flake stands above the sand.
      gravel = (o.layers ?? 0) >= 12 ? texture(grain,gritUV.add(step.mul(mix(bed.a,first.a,0.54)))).grad(dx,dy) : first;
    } else gravel = bed;
    const deposits = smoothstep(0.369,0.637,soil.g.mul(0.72).add(soil.b.mul(0.28)));
    const ridges = soil.r.sub(0.48).mul(0.9).add(deposits.mul(0.26)).sub(0.112);
    const lane = o.worldUV ? float(1) : smoothstep(0.03,0.125,min(uv().x,oneMinus(uv().x)));
    const dry = lane.mul(oneMinus(puddle)).mul(o.aggregate).mul(press ? oneMinus(press) : 1);
    exposure = dry.mul(resolvable).mul(deposits.mul(0.59).add(0.41));
    const mineral = gravel.b.mul(1.91).sub(0.96).mul(gravel.a).mul(exposure);
    const contact = texture(grain,gritUV.sub(vec2(0.007,0.004))).grad(dx,dy).a;
    const cavity = texture(grain,gritUV.add(vec2(0.003,-0.006))).grad(dx,dy).a;
    const shade = max(0, max(contact,cavity.mul(0.81)).sub(gravel.a)).mul(exposure).mul(0.77);
    col = col.mul(clamp(float(1).add(ridges.mul(dry)).add(mineral).sub(shade),0.18,1.99));
  }
  const microAmt = bump && !stone ? (o.micro ?? 0) : 0;
  const ms = o.microScale ?? [8, 8];
  const localUV = strata ? warpedBase.add(strata.drift.mul(0.073)) : warpedBase;
  // Never multiply the lane atlas (kerbs, panel gaps, drain slots) into the fine relief.
  const microUV = localUV.mul(vec2(ms[0], ms[1])).add(mWarp.gb.mul(0.57));
  const microF = float(microAmt).mul(ssInv(50.0, 5.0, dist.div(TUNE.reach))).mul(ssInv(0.097, 0.016, length(fwidth(microUV))));
  const microT = microAmt > 0 ? texture(detailNormalTexture(o.detailKind ?? 'grit'), microUV).bias(FINER.add(0.54)) : null;
  if (microT) col = col.mul(mix(float(1), microT.a.mul(0.66).add(0.67), microF));
  if (o.vertexColors) col = col.mul(vertexColor());

  // (kerbs and their paint lie at the edges of a built road, they stay)
  const lengths = o.microScale ?? [12, 24], pan: { col: N; tilt: N; rough: N; metal: N; glow?: N } | null = o.pan && core ? (o.pan === 'crust' ? crustPan : o.pan === 'forest' ? forestPan : refineryPan)(wpos, o.worldUV ? float(0) : uv().x.sub(0.5).mul(2), lengths[0] * 0.85, uv().y.mul(lengths[1] * 1.7)) : null; // (microScale = metres / 1.7 across and along)
  // (the grain of the ground close to the eye: noise of the land alone is soft at arm's length)
  if (pan && microT) { const grit = microF.mul(oneMinus(pan.metal.mul(0.75))); pan.col = pan.col.mul(mix(float(1), microT.a.mul(1.05).add(0.47), grit)); pan.tilt = pan.tilt.add(microT.xy.mul(2).sub(1).mul(grit).mul(0.75)); }
  const frozen: { col: N; tilt: N; rough: N } | null = o.glacier && core ? glacierIce(o.glacier, wpos) : pan, lane2: N = o.worldUV ? float(1) : smoothstep(0.028, 0.046, min(uv().x, oneMinus(uv().x)));
  if (frozen) col = mix(col, frozen.col, lane2);
  let triBlend = float(0), ledgeM: N = float(0);
  const nw = normalWorldGeometry; const pw = positionWorld;
  if (o.triplanar) {
    const ts = float(o.triplanar.scale); const tm = o.triplanar.set.map;
    const bw = pow(abs(nw), vec3(4.0)); const bwn = bw.div(bw.x.add(bw.y).add(bw.z).add(1e-5));
    const tp = texture(tm, pw.zy.mul(ts)).rgb.mul(bwn.x).add(texture(tm, pw.xz.mul(ts)).rgb.mul(bwn.y)).add(texture(tm, pw.xy.mul(ts)).rgb.mul(bwn.z));
    const slope = float(1).sub(clamp(nw.y, 0.0, 1.0));
    triBlend = smoothstep(0.2, 0.4, slope.add(macroV.sub(0.5).mul(0.12)));
    col = mix(col, tp.mul(color(o.triplanar.tint ?? '#ffffff')), triBlend);
  }
  if (o.strata) col = col.mul(strataTint(o.strata));
  if (o.ledge && o.ledge.amount > 0) {
    // (what grows or lies on a stone holds in its hollows first, leaves the edges bare and lets the grain of the rock show through)
    const grain = stone ? clamp(sampleH.sub(span[0]).div(span[1] - span[0]), 0, 1) : null, clump = stone ? texture(macro, stone.flat.mul(0.61)).rg : null;
    ledgeM = stone ? smoothstep(0.44, 0.7, nw.y.add(grain.sub(0.5).mul(-0.42)).add(clump.x.sub(0.5).mul(0.62)).add(macroV.sub(0.5).mul(0.3))).mul(o.ledge.amount)
      : smoothstep(0.46, 0.78, nw.y.add(sampleH.sub(0.5).mul(0.28)).add(macroV.sub(0.5).mul(0.2))).mul(o.ledge.amount);
    const cover = color(o.ledge.color).mul(mix(float(0.82), float(1.12), macroV));
    col = mix(col, stone ? cover.mul(grain.mul(0.75).add(0.55)).mul(clump.y.mul(0.5).add(0.75)) : cover, ledgeM);
  }
  let buried: N = null;
  if (o.seat && stone) {
    // sand and rubble lie against the foot, high in the hollows and on every step, and run out in a ragged line
    const seat = attribute('aSeat', 'vec4'), p = positionWorld, above = p.y.sub(seat.x.add(seat.y.mul(p.x)).add(seat.z.mul(p.z))).div(max(seat.w, 0.05));
    const drift = texture(macro, p.xz.add(p.y.mul(vec2(0.31, -0.23))).mul(1 / 7.3)).rg, grainS = clamp(sampleH.sub(span[0]).div(span[1] - span[0]), 0, 1);
    buried = oneMinus(smoothstep(0.12, 0.95, above.add(drift.x.sub(0.5).mul(1.5)).add(grainS.sub(0.5).mul(0.55)).sub(max(normalize(normalWorldGeometry).y, 0).mul(0.5)))).mul(smoothstep(0.0, 0.05, seat.w));
    // (beside steep land the plane climbs far up the stone, and half of it looked plastered: no sand stays on an upright face)
    buried = buried.mul(oneMinus(smoothstep(0.1, 0.9, above.negate()).mul(oneMinus(smoothstep(0.15, 0.45, max(normalize(normalWorldGeometry).y, 0)))).mul(0.96))).toVar();
    col = mix(col, color(o.seat.color).mul(drift.y.mul(0.34).add(0.83)).mul(grainS.mul(0.3).add(0.85)), buried.mul(0.93));
  }
  const sheet = o.icefall && core && rock ? iceSheet(typeof o.icefall === 'number' ? o.icefall : 0) : null; if (sheet) col = mix(col, sheet.col, sheet.m);
  const oil: N = o.oily && core && rock ? oilFilm().mul(oneMinus(ledgeM)).toVar() : null; if (oil) col = mix(col, col.mul(vec3(...OILED)), oil);
  const moss = o.mossy && core && rock ? mossRock(nw.y, sampleH) : null; if (moss) col = mix(col.mul(moss.tone), moss.col, moss.m);
  const pillars = o.columns && core && rock ? basaltColumns() : null; if (pillars) col = mix(col, col.mul(pillars.tone), pillars.m.mul(oneMinus(ledgeM)));
  const fallen = o.columns && core && rock ? ashTop(nw.y, sampleH) : o.ashen && core && !o.pan ? ashRoad(wpos) : o.wooded && core && !o.pan ? forestCover(wpos) : null; if (fallen) col = mix(col, fallen.col, fallen.m); // (0 on every course but the Aschefall-Sprint)
  // (on a road with edges of its own the pods keep the middle bare, the sand lies against the sides; pale tongues across a dark deck looked like snow)
  const blown = o.drifted && core && !rock ? blownSand(wpos, clamp(sampleH.sub(span[0]).div(span[1] - span[0]), 0, 1), o.drifted, o.worldUV ? float(0) : smoothstep(0.5, 1, abs(uv().x.sub(0.5).mul(2))).mul(0.3).sub(0.23)) : null; if (blown) col = mix(col, blown.col, blown.m.mul(lane2));
  let streak: N = null;
  if (core && rock && !sheet) { streak = runoff(macro, positionWorld, nw.y, nw.xz, mWarp.r, oneMinus(sampleH)); col = mix(col, col.mul(vec3(...RUNOFF_TINT)), fallen ? streak.mul(0.72).mul(oneMinus(fallen.m)) : streak.mul(0.72)); }
  if (wetAmt > 0) col = core ? col.mul(soaked(wetU.mul(wetAmt), sampleN.a)).mul(mix(float(1), float(0.8), puddle))
    : col.mul(oneMinus(wetU.mul(0.36 * wetAmt))).mul(mix(float(1), float(0.74), puddle));
  if (o.tide) col = mix(col, col.mul(vec3(1.06, 0.93, 0.74)), wetU.mul(oneMinus(puddle))); // (water between the grains takes the blue out of the light: damp sand is browner, not greyer)
  if (wetAmt > 0) col = col.mul(mix(vec3(1.0, 1.0, 1.0), WEATHER.tint as unknown as N, clamp(wetU.mul(0.85 * wetAmt).add(puddle.mul(0.5)), 0.0, 1.0))); // (white while the rain is water)
  if (snowAmt > 0) col = mix(col, vec3(0.9, 0.94, 1.0), snowM);
  // ---- dynamic ground (2026-12-05): veils of sand in the wind; a trough is darker than the ground beside it, a rim lighter ----
  const veil: N = o.drift ? driftVeil(wpos, dist, o.drift.tint === DRIFT_SNOW).mul(o.drift.amount) : null;
  if (veil) col = mix(col, color(o.drift!.color), veil.mul(o.drift!.tint ?? DRIFT_TINT));
  if (relief) {
    // Freshly excavated grains stay visible on the lips, unlike the smoothed bed of the trench.
    const deposits = (microT ? microT.a : macroV).sub(0.38).mul(relief.crest).mul(o.furrow ? 1 + o.furrow.clods : 1);
    if (o.furrow) col = mix(col, col.mul(vec3(...o.furrow.fresh)), clamp(relief.h.negate(), 0.0, 1.0)); // (moist sand, blue snow, dark ash: what lay under the surface)
    col = col.mul((o.furrow ? max(relief.h, 0.0) : relief.h).mul(SAND_SHADE).add(1.0)).mul(deposits.mul(0.53).add(1));
  }
  if (o.cloud) col = col.mul(cloudShade(o.cloud));
  mat.colorNode = col;

  // ---- NaN-safe, flicker-free normal mapping ----
  let tilt: N = null;
  if (bump) {
    const ns = (o.normalScale ?? 1) * (ice ? 1 : rock ? 1.14 : 1.19);
    const nT = sampleN.xyz.mul(2).sub(1);
    const detStr = o.detail ?? 0.42;
    let nxy = nT.xy.mul(ns);
    if (detStr > 0.01) {
      // A repeated normal from the lane atlas would also repeat the raised kerbs.
      const detailMap = scatter ? set.normalMap : detailNormalTexture(o.detailKind ?? 'grit');
      const plane = localUV.mul(o.detailScale ?? 5.3);
      const spun = vec2(plane.x.mul(0.8).sub(plane.y.mul(0.6)),plane.x.mul(0.6).add(plane.y.mul(0.8)));
      const turn = (v: N): N => vec2(v.x.mul(0.8).sub(v.y.mul(0.6)), v.x.mul(0.6).add(v.y.mul(0.8))).mul(o.detailScale ?? 5.3), fineT = texture(detailMap, spun.add(mWarp.rg.mul(0.617)));
      const d = (stone ? fineT.grad(turn(stone.dx).mul(TEXEL), turn(stone.dy).mul(TEXEL)) : fineT.bias(FINER.add(0.38))).xy.mul(2).sub(1);
      const dT = vec2(d.x.mul(0.8).add(d.y.mul(0.6)), d.y.mul(0.8).sub(d.x.mul(0.6)));
      nxy = nxy.add(dT.mul(detStr).mul(ssInv(64.0, 6.0, dist.div(TUNE.reach))));
    }
    if (microT) nxy = nxy.add(microT.xy.mul(2).sub(1).mul(microF).mul(0.85));
    let n = vec3(nxy, max(nT.z, float(0.35)));
    if (o.triplanar) {
      const wx = nw.x.mul(nw.x), wz = nw.z.mul(nw.z), inv = float(1).div(wx.add(wz).add(1e-4));
      const tn = texture(o.triplanar.set.normalMap, pw.zy.mul(o.triplanar.scale)).mul(wx.mul(inv))
        .add(texture(o.triplanar.set.normalMap, pw.xy.mul(o.triplanar.scale)).mul(wz.mul(inv))).xyz.mul(2).sub(1);
      n = mix(n, tn, triBlend.mul(0.8));
    }
    if (o.ledge && o.ledge.amount > 0) n = mix(n, vec3(n.x.mul(stone ? 0.8 : 0.35), n.y.mul(stone ? 0.8 : 0.35), 1.0), ledgeM.mul(0.65));
    if (ice) n = mix(vec3(0, 0, 1), n, float(0.038).add(oneMinus(smoothstep(0.4, 0.85, sampleH)).mul(0.278)));
    if (frozen) n = mix(n, normalize(vec3(frozen.tilt, 1)), lane2);
    if (blown) n = mix(n, normalize(vec3(blown.tilt.add(n.xy.mul(0.09)), 1)), blown.m.mul(lane2));
    if (wetAmt > 0) n = normalize(mix(n, vec3(0,0,1), smoothstep(0.08,0.73,puddle)).add(vec3(core ? ripple.add(poolWaves(wpos, length(fwidth(wpos))).mul(puddle)) : ripple,0)));
    if (snowAmt > 0) n = mix(n, vec3(0, 0, 1), snowM.mul(0.78));
    if (veil) n = mix(n, vec3(0, 0, 1), veil.mul(0.55)); // (a veil is smooth: it hides the grain of the ground under it)
    if (relief && o.furrow) n = vec3(n.xy.mul(relief.crest.mul(o.furrow.clods * 1.6).add(1)), n.z); // (what was thrown out lies on the rim in clods)
    if (press) n = mix(n, vec3(0, 0, 1), press);
    if ((o.glint ?? 0) > 0) {
      const g = glintGrains(wpos, dist);
      glintM = g.m.mul(o.glint!).mul(oneMinus(puddle)).mul(ice ? 0.035 : 0.52); if (o.glintOn === 'snow') glintM = glintM.mul(snowM);
      n = mix(n, vec3(g.tilt, 1.0), glintM);
    }
    // Modulate UV kept in compact range via baseUV derivatives so high sAcc never loses precision
    if (core) { const flat = normalize(n); tilt = gravel ? flat.xy.add(gravel.rg.sub(128/255).mul(exposure).mul(2.42)) : flat.xy; }
    // (a stone knows its directions in the world, no need to work them out from the UVs of neighbouring pixels)
    const lean = stone ? n.xy.div(max(n.z, float(0.35))).mul(ssInv(520.0, 130.0, dist)).mul(buried ? oneMinus(buried.mul(0.62)) : 1) : null;
    const roadNormal = stone ? normalize(normalize(normalView).add(cameraViewMatrix.mul(vec4(stone.T.mul(lean.x).add(stone.B.mul(lean.y)), 0.0)).xyz)) : safePerturbNormal(normalize(n), baseUV, dist);
    mat.normalNode = sheet ? normalize(mix(roadNormal, normalize(normalView), sheet.m.mul(0.72)).add(cameraViewMatrix.mul(vec4(sheet.lean, 0.0)).xyz)) : roadNormal;
    if (gravel) {
      const slope = gravel.rg.sub(128/255).mul(exposure).mul(2.42);
      mat.normalNode = normalize(roadNormal.add(cameraViewMatrix.mul(vec4(slope.x,0,slope.y,0)).xyz));
    }
  }
  // the furrows: a height field over the ground – its slope in world space (x, z) tilts the normal away from the rise
  if (relief) mat.normalNode = normalize((bump ? mat.normalNode : normalView).sub(cameraViewMatrix.mul(vec4(relief.grad.x, 0.0, relief.grad.y, 0.0)).xyz));

  // ---- roughness with distance specular anti-aliasing (kills wet/ice/metal horizon strobing) ----
  let rough: N = sampleN.a.mul(materialRoughness).mul(mix(float(0.84), float(1.16), broad));
  if (natural && !ice) rough = max(rough, float(rock ? 0.674 : 0.614).add(strata!.bed.mul(0.17)));
  if (gravel) rough = mix(rough,float(0.84),exposure.mul(gravel.a));
  if (ice) rough = mix(float(0.075), float(0.365), oneMinus(smoothstep(0.568, 0.918, sampleH)));
  if (frozen) rough = mix(rough, frozen.rough, lane2);
  if (oil) rough = mix(rough, float(0.27), oil.mul(0.85));
  if (fallen) rough = mix(rough, float(0.96), fallen.m);
  if (blown) rough = mix(rough, float(0.94), blown.m.mul(lane2));
  if (pan) mat.metalnessNode = pan.metal.mul(lane2);
  if (relief) rough = mix(rough, float(o.furrow?.floor ?? 0.54), press).add(relief.crest.mul(0.13));
  if (o.ledge && o.ledge.amount > 0) rough = mix(rough, float(o.ledge.rough ?? 0.8), ledgeM);
  // (damp sand stays dull, only the pools on it shine: with the gloss of a wet road a whole beach mirrored the sky and looked like tar)
  if (wetAmt > 0) rough = mix(rough.mul(oneMinus(wetU.mul((o.tide ? 0.16 : 0.5) * wetAmt))), float(0.055), puddle); // glossier wet road + crisp mirror puddles
  if (snowAmt > 0) rough = mix(rough, float(0.65), snowM);
  rough = mix(rough, max(rough, float(0.36)), smoothstep(48.0, 220.0, dist));
  if (glintM) rough = mix(rough, float(GLINT_ROUGH), glintM);
  if (microT && !ice) rough = rough.add(microT.a.sub(0.5).mul(microF).mul(0.09).mul(oneMinus(puddle)));
  if (streak) rough = mix(rough, rough.mul(0.8), streak);
  if (sheet) rough = mix(rough, sheet.rough, sheet.m);
  if (buried) rough = mix(rough, float(0.94), buried);
  mat.roughnessNode = tilt ? calmGloss(clamp(rough, 0.067, 1.0), tilt) : clamp(rough, 0.067, 1.0);
  // Hollows see less of the sky. three takes the same number to keep reflections out of them, so a crack does not shine like a mirror.
  // (a trench sees less of the sky, its walls least: this is what makes a furrow readable under a grey sky, where there is no shadow)
  const trenchSky: N = relief && o.furrow ? oneMinus(clamp(clamp(relief.h.negate(), 0.0, 1.0).mul(0.3).add(clamp(length(relief.grad), 0.0, 1.2).mul(0.3)), 0.0, 0.58)) : float(1);
  if (core) mat.aoNode = mix(float(1), smoothstep(span[0], span[0] + (span[1] - span[0]) * 0.55, sampleH).mul(0.42).add(0.58), oneMinus(puddle).mul(ssInv(140.0, 40.0, dist.div(TUNE.reach)))).mul(trenchSky);

  // ---- emissive ----
  if (pan?.glow) mat.emissiveNode = pan.glow.mul(lane2);
  else if (set.emissiveMap && !(core && o.columns)) mat.emissiveNode = (sampleSet?.emission ?? texture(set.emissiveMap, pUV).rgb).mul(color(o.emissive ?? '#ffffff')).mul(o.emissiveIntensity ?? 1.6);

  // ---- edge-tapered road micro-relief (0 at uv.x=0/1 so road-to-skirt & kerb seams never crack open) ----
  if (o.fade === 'soft') {
    // Anchor deposits in metres even where road UVs switch between tile sets.
    const wash = texture(macro, wpos.mul(1 / 24.7));
    const edge = texture(macro, wpos.mul(1 / 5.3).add(wash.rg.mul(0.54)));
    const resolved = ssInv(0.93, 0.08, length(fwidth(wpos)));
    const hollows = float(0.5).sub(sampleH).mul(0.78).add(edge.g.sub(0.5).mul(1.24));
    const profile = wash.r.sub(0.5).mul(2.16).add(hollows.mul(resolved));
    mat.opacityNode = settleEdge(attribute('aFade', 'float'), profile, ssInv(278, 62, dist));
    mat.transparent = true; mat.alphaTest = 0.012; mat.depthWrite = true;
    mat.userData.ground = true; // (post.ts: counts as opaque in the SSR buffers – it IS the ground where it is visible)
  } else if (o.fade) {
    // visible where the noise lies below the fade value: grains / hollows of the surface appear first, a ragged front follows
    const fz = texture(macro, wpos.mul(1 / 7.3)).r.mul(0.5).add(texture(macro, wpos.mul(1 / 2.1).add(0.21)).g.mul(0.32)).add(baseSample.a.mul(0.18));
    mat.opacityNode = smoothstep(-0.04, 0.04, attribute('aFade', 'float').mul(1.24).sub(0.12).sub(fz));
    mat.alphaTest = 0.5;
  }
  if ((o.displace ?? 0) > 0 && !o.worldUV) {
    const amp = Math.min(0.08, o.displace! * 0.22);
    const edgeLock = smoothstep(0.0, 0.14, min(uv().x, oneMinus(uv().x)));
    mat.positionNode = positionLocal.add(normalLocal.mul(texture(set.map, baseUV).level(2).a.mul(amp).mul(edgeLock)));
  }
  if (o.sand?.lift && o.worldUV) {
    // The shoulder and road grids share positions. Limit the cut to less than their clearance over the terrain.
    const lift = o.sand.lift(positionLocal.xz, cut);
    mat.positionNode = positionLocal.add(vec3(0, max(lift.mul(0.65), float(-0.044)), 0));
  }
  return mat;
}

export interface CaveOpts {
  /** no water seeps through this rock (a lava tube): no smooth patches in which the lamps shine */ dry?: boolean;
  /** next chain (plan step 1H): gloss that does not flicker, hollows that see less light */ core?: boolean;
  /** the mesh brings how much sky each corner sees (attribute `aOpen`, rockParts.ts) */ open?: boolean;
  /** 0 … 1: how far the picture steps back behind the shape of the mesh (stone ground smooth by water) */ calm?: number;
  /** thin beds that sweep across smooth stone, `size` metres each, `amount` 0 … 1. Without the picture the caves of Tatooine had nothing finer than a metre (2026-12-29) */ laminae?: { size: number; amount: number };
  /** metres per repeat of the photo set */
  tile: number;
  strata?: StrataDef | null; normalScale?: number; detail?: number; detailScale?: number; macro?: number; envMapIntensity?: number;
  emissive?: string; emissiveIntensity?: number;
  /** Light of the tunnel's own lamps and glow veins. Without `level` it is read per vertex from the attribute `aLit` (baked by
   *  `buildTunnel`); with `level` it is that fixed amount (instanced stalactites have no such attribute). */
  light?: { color: THREE.Color; level?: number };
}

/** Rock INSIDE tunnels and caves (2026-11-23, `TODO.md` section 5 „Höhlen-Optik").
 *
 *  Why not `surfaceMaterial`: that one maps the photo set by the mesh's UVs, and the vault's UVs run along the tunnel and around the
 *  arch. The layering of the rock therefore followed the arch like the courses of a brick vault, and wherever a cave widens the rings
 *  have different lengths – the texture sheared into swirls. Here the set is projected in WORLD space from the three axes and blended
 *  by the surface normal: layers stay level on the walls, the roof shows the rock from below, nothing stretches, branch tubes and
 *  shelves continue the same rock without a seam. Three colour and three normal reads, no parallax loop – cheaper than the UV version.
 *
 *  Light: nothing but the hemisphere light reaches into a tunnel, and that is the theme's GROUND colour on a roof (lava world: almost
 *  black). The lamps and glow veins were drawn but lit nothing. Their light is baked per vertex (`aLit`) and added here as
 *  rock colour × lamp colour × aLit, shaded by the relief as if it came from above. It costs no light source. */
export function caveMaterial(set: TexSet, o: CaveOpts) {
  const mat = new THREE.MeshStandardNodeMaterial();
  mat.roughness = 1; mat.metalness = 0; mat.side = THREE.DoubleSide; mat.envMapIntensity = Math.min(1.15, o.envMapIntensity ?? 0.85);
  const pw = positionWorld, k = 1 / o.tile, dist = length(positionView), macro = macroTexture();
  const bw = pow(abs(normalWorldGeometry), vec3(4.0)), w = bw.div(bw.x.add(bw.y).add(bw.z).add(1e-5));
  const bend = texture(macro, pw.xz.add(pw.y.mul(vec2(0.681, -0.37))).mul(1 / 77)).rg.sub(0.5);
  const ux = pw.zy.mul(k).add(bend.mul(0.37)), uy = pw.xz.mul(k).sub(bend.mul(0.47)), uz = pw.xy.mul(k).add(bend.yx.mul(0.57));
  const tri = (t: THREE.Texture): N => texture(t, ux).mul(w.x).add(texture(t, uy).mul(w.y)).add(texture(t, uz).mul(w.z));

  const macroAmt = o.macro ?? 0.3;
  const macroV = texture(macro, uy.mul(0.0931).add(pw.y.mul(0.004))).r.mul(0.6).add(texture(macro, uz.mul(0.0217).add(0.37)).g.mul(0.4));
  const stone = tri(set.map);
  const face: N = o.calm ? mix(stone.rgb, texture(set.map, uy).level(8).rgb, o.calm) : stone.rgb; let col: N = face.mul(mix(float(1 - macroAmt), float(1 + macroAmt * 0.8), macroV));
  if (o.strata) col = col.mul(strataTint(o.strata));
  // Sandstone is laid down in sheets as thick as a finger, dozens of them to a set, and every set dips another way. Seen close it is all lines.
  let sheets: { edge: N; set: N; grain: N } | null = null;
  if (o.laminae) {
    const far = texture(macro, pw.xz.mul(1 / 31).add(0.17)).b.sub(0.5), bed = pw.y.add(bend.x.mul(7.5)).add(far.mul(3.1)).add(pw.x.mul(0.13)).sub(pw.z.mul(0.09)), group = texture(macro, vec2(bed.mul(0.37), pw.x.sub(pw.z).mul(0.0041)));
    // (the lines of a set lean against those of the next one)
    const q = bed.add(group.r.sub(0.5).mul(pw.x.add(pw.z)).mul(0.055)).div(o.laminae.size), shown = oneMinus(smoothstep(0.22, 0.62, fwidth(q))), wave = sin(q.mul(Math.PI * 2)), line = wave.mul(0.5).add(0.5), a = o.laminae.amount;
    const grit = detailNormalTexture('grit'), at = 1 / 0.83, near = ssInv(34.0, 5.0, dist.div(TUNE.reach)), g3 = texture(grit, ux.mul(o.tile * at)).mul(w.x).add(texture(grit, uy.mul(o.tile * at)).mul(w.y)).add(texture(grit, uz.mul(o.tile * at)).mul(w.z));
    col = col.mul(mix(float(1 - 0.42 * a), float(1 + 0.3 * a), group.g)).mul(mix(float(1), line.mul(line).mul(0.34 * a).add(1 - 0.2 * a), shown)).mul(mix(float(1), g3.a.mul(0.5).add(0.75), near.mul(0.7)));
    sheets = { edge: cos(q.mul(Math.PI * 2)).mul(shown).mul(0.2 * a), set: group.r.sub(0.5).mul(0.5 * a), grain: g3.xy.mul(2).sub(1).mul(near).mul(0.42) };
  }
  // Cool seepage in recesses and a warmer crust across projecting ledges.
  const seep = o.dry ? float(0) : smoothstep(0.48, 0.746, texture(macro, pw.xz.mul(0.042).add(pw.y.mul(0.008))).r.add(bend.x.mul(0.21)));
  const sky: N = o.open ? attribute('aOpen', 'float') : null; if (sky) col = col.mul(sky.mul(0.62).add(0.38)); // (what lies deep in a crack holds dust and sees little)
  mat.colorNode = col.mul(mix(vec3(1.024, 0.992, 0.969), vec3(0.639, 0.721, 0.784), seep));

  // Relief: per projection the slope along (u, v) of the normal map, plus a finer copy of it close to the camera; z carries the roughness.
  const ns = o.normalScale ?? 1, detStr = o.detail ?? 0.5, dFade = ssInv(64.0, 6.0, dist.div(TUNE.reach)).mul(detStr);
  const slope = (uvp: N): N => {
    const a = texture(set.normalMap, uvp); let xy: N = a.xy.mul(2).sub(1).mul(ns);
    if (detStr > 0.01) xy = xy.add(texture(set.normalMap, uvp.mul(o.detailScale ?? 5.3).add(0.13)).xy.mul(2).sub(1).mul(dFade));
    return vec3(xy, a.a);
  };
  const sX = slope(ux), sY = slope(uy), sZ = slope(uz);
  // u, v of each projection are world axes (x-projection: u = z, v = y …) – the slopes add up to one world-space tilt of the normal
  let tilt: N = vec3(0, sX.y, sX.x).mul(w.x).add(vec3(sY.x, 0, sY.y).mul(w.y)).add(vec3(sZ.x, sZ.y, 0).mul(w.z)).mul(ssInv(440.0, 110.0, dist));
  if (sheets) tilt = tilt.add(vec3(sheets.grain.x, sheets.edge.add(sheets.set).add(sheets.grain.y.mul(0.5)), sheets.grain.y));
  mat.normalNode = normalize(normalize(normalView).add(cameraViewMatrix.mul(vec4(tilt, 0.0)).xyz));
  const rough = sX.z.mul(w.x).add(sY.z.mul(w.y)).add(sZ.z.mul(w.z)).mul(materialRoughness);
  // (in the core wet seepage is really smooth, the lamps draw their light on it)
  mat.roughnessNode = o.core ? calmGloss(clamp(rough.sub(seep.mul(0.34)), 0.3, 1.0), tilt) : clamp(rough.sub(seep.mul(0.148)), 0.52, 1.0);
  if (o.core) { const [lo, hi] = heightSpan(set); mat.aoNode = mix(float(1), smoothstep(lo, lo + (hi - lo) * 0.55, stone.a).mul(0.42).add(0.58), ssInv(90.0, 25.0, dist.div(TUNE.reach))); }
  if (sky) mat.aoNode = mat.aoNode ? (mat.aoNode as N).mul(sky.mul(sky)) : sky.mul(sky);

  let em: N | null = set.emissiveMap ? tri(set.emissiveMap).rgb.mul(color(o.emissive ?? '#ffffff')).mul(o.emissiveIntensity ?? 1.6) : null;
  if (o.light) {
    const amount = o.light.level === undefined ? attribute('aLit', 'float') : float(o.light.level);
    // (tilt.y > 0: the relief faces upwards, towards the lamps)
    const lit = col.mul(vec3(o.light.color.r, o.light.color.g, o.light.color.b)).mul(amount).mul(clamp(tilt.y.mul(0.7).add(1), 0.35, 1.6));
    em = em ? em.add(lit) : lit;
  }
  if (em) mat.emissiveNode = em;
  return mat;
}
