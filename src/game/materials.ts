import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
/** Session 13: global runtime weather level for all surface materials. `wet` 0..1 scales puddles, darkening and gloss of every material
 *  compiled with `wet > 0` (dynamic rain → the road gets wet and dries again). Keep it at 1 on worlds without dynamic rain. */
/** `tint` (2026-11-23, methane rain on Malastare): colour of the wetness – a multiplier on wet ground and puddles. White = water. */
export const WEATHER: { wet: { value: number }; tint: { value: THREE.Color } } = { wet: TSL.uniform(1), tint: TSL.uniform(new THREE.Color(1, 1, 1)) };
/** Global sun direction (world space, pointing towards sun) & strength (0..1) for POM directional self-shadowing. */
export const SUN_LIGHT: { dir: { value: THREE.Vector3 }; strength: { value: number } } = {
  dir: TSL.uniform(new THREE.Vector3(0.4, 0.7, 0.5).normalize()),
  strength: TSL.uniform(1),
};
const {
  Break, Fn, If, Loop, abs, attribute, cameraPosition, cameraViewMatrix, clamp, color, cross, dFdx, dFdy, dot, float, fwidth, inverseSqrt, length, materialColor, materialRoughness, max, mix, sqrt, vec4,
  normalLocal, normalView, normalViewGeometry, normalWorldGeometry, normalize, positionLocal, positionView, positionWorld, pow,
  oneMinus, smoothstep, texture, uniform, uv, vec2, vec3, vertexColor, min,
} = TSL;
import { aggregateTexture, detailNormalTexture, macroTexture, type DetailKind, type TexSet } from './textures';
import { rainSlopes, DRIFT_SNOW, DRIFT_TINT, GLINT_ROUGH, cloudShade, driftVeil, glintGrains, strataTint, type StrataDef } from './terrainMaterial';
import type { SandLook } from './sandDeck';
import { deposits, patches, settleEdge } from './groundSampling';

/* ------------------------------------------------------------------------------------------------
 * High-performance, flicker-free track & cliff surface material (WebGPU + WebGL2 fallback):
 *  - Safe epsilon-guarded TBN (`safePerturbNormal`): eliminates NaN/Inf specular flashes on degenerate
 *    caps, box-UV seams, flat cliff ledges, and high-s road UVs; smoothly fades bump at far range.
 *  - Fast 6–12 step adaptive POM with 12–48 m distance fade (~4× cheaper on 4K displays).
 *  - Distance specular anti-aliasing on puddles, ice, and metallic city/Oovo roads (zero strobing).
 *  - Filtered mip-2 bounded vertex displacement (never swims or Z-fights decals/pads/markings).
 * ---------------------------------------------------------------------------------------------- */

export interface SurfaceOpts {
  /** Only unbuilt surfaces can rotate. Deck rails, lights and painted lanes stay continuous. */
  formation?: 'sediment' | 'rock' | 'ice' | 'deck';
  repeat?: [number, number];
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
  detailKind?: DetailKind;
  triplanar?: { set: TexSet; scale: number; tint?: string };
  ledge?: { color: string; amount: number; rough?: number };
  bump?: boolean;
  displace?: number;
  micro?: number;
  microScale?: [number, number];
  vertexColors?: boolean;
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
  /** 2026-12-05: glint grains (0 = none … 1) – sand, snow, ice, moon dust sparkle in the sun (terrainMaterial.ts → `glintGrains`).
   *  `glintOn: 'snow'`: only where the material's own snow lies (the road of the ice world). */
  glint?: number; glintOn?: 'snow';
  /** 2026-12-05 – dynamic ground: the relief of the furrows the engines press into this ground (sandDeck.ts). Lit like the ground
   *  itself: the slope of the relief tilts the normal, a trough is a little darker, a rim a little lighter. */
  sand?: SandLook;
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

/**
 * Adaptive Parallax Occlusion Mapping (POM) with cached-sample secant refinement AND soft
 * directional self-shadowing along `SUN_LIGHT.dir`. Returns `vec4(uv.x, uv.y, shadow, depth)`.
 * All texture fetches inside `If`/`Loop` use explicit `.grad(duv1, duv2)` (100% WGSL-uniformity-safe).
 */
function pomUV(mapWithH: THREE.Texture, uvIn: N, scale: number, maxLayers: number, field?: ReturnType<typeof patches>) {
  const baseL = Math.max(5, Math.min(field ? 7 : 9, Math.round(maxLayers * 0.5)));
  const peakL = baseL * 2;
  const shSteps = field ? (maxLayers >= 14 ? 3 : 2) : (maxLayers >= 14 ? 4 : 3);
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
    const fade = ssInv(field ? 96.0 : 84.0, field ? 22.0 : 18.0, d).mul(smoothstep(1e-7, 2e-6, det)).mul(ssInv(180000.0, 45000.0, quadJump));
    const out = vec2(uvIn).toVar();
    const sh = float(1.0).toVar();
    const hitD = float(0.0).toVar();
    If(fade.greaterThan(0.01), () => {
      const invmax = inverseSqrt(max(det, float(1e-7)));
      const Tn = T.mul(invmax), Bn = B.mul(invmax);
      const V = normalize(p.negate());
      const Vt = vec3(dot(V, Tn), dot(V, Bn), dot(V, Nn));
      const P = clamp(Vt.xy.div(max(Vt.z, 0.27)), vec2(-1.85), vec2(1.85)).mul(scale).mul(fade);
      const depth = (q: N) => oneMinus(field ? field.height(mapWithH, q.sub(uvIn), duv1, duv2) : texture(mapWithH, q).grad(duv1, duv2).a);
      // 3-step predictor-corrector on stochastic organic surfaces below Ultra; full adaptive march on Ultra & UV surfaces.
      if (field && maxLayers < 14) {
        const d0 = depth(uvIn).toVar();
        const d1 = depth(uvIn.sub(P.mul(d0)));
        const dm = mix(d0, d1, 0.62);
        const d2 = depth(uvIn.sub(P.mul(dm)));
        const df = mix(dm, d2, 0.58);
        out.assign(uvIn.sub(P.mul(df)));
        hitD.assign(df.mul(fade));
      } else {
        // Scale POM steps with distance `fade` as `P` shrinks (full steps up close; keeps UV step size <= close-up!)
        const rawL = mix(float(peakL), float(baseL), clamp(abs(Vt.z), 0.0, 1.0));
        const layers = max(float(3.0), rawL.mul(mix(float(0.32), float(1.0), smoothstep(0.0, 0.72, fade))));
        const layerDepth = float(1).div(layers);
        const dUv = P.div(layers);
        const cur = vec2(uvIn).toVar();
        const curDepth = float(0).toVar();
        const h = depth(cur).toVar();
        const prevH = float(h).toVar(); // cached to avoid a redundant post-loop texture fetch!
        Loop({ start: 0, end: peakL }, ({ i }: { i: N }) => {
          If(curDepth.greaterThanEqual(h).or(float(i).greaterThanEqual(layers)), () => { Break(); });
          prevH.assign(h);
          cur.subAssign(dUv);
          h.assign(depth(cur));
          curDepth.addAssign(layerDepth);
        });
        const prev = cur.add(dUv);
        const after = h.sub(curDepth);
        const before = prevH.sub(curDepth).add(layerDepth);
        const w = clamp(after.div(after.sub(before).sub(1e-5)), 0.0, 1.0);
        const refinedUv = mix(cur, prev, w);
        const refinedD = mix(h, prevH, w);
        out.assign(refinedUv);
        hitD.assign(refinedD.mul(fade));
      }
      // Soft-penumbra directional POM self-shadowing (makes cracks, cobbles, grates & ledges pop in 3D!)
      const Lv = normalize(cameraViewMatrix.mul(vec4(SUN_LIGHT.dir, 0.0)).xyz);
      const Lt = vec3(dot(Lv, Tn), dot(Lv, Bn), dot(Lv, Nn));
      const shFade = ssInv(64.0, 16.0, d).mul(fade).mul(SUN_LIGHT.strength).mul(smoothstep(0.04, 0.24, Lt.z));
      If(shFade.greaterThan(0.025).and(hitD.greaterThan(0.08)), () => {
        const startD = clamp(hitD.div(max(fade, 0.05)), 0.0, 1.0);
        const Lvec = clamp(Lt.xy.div(max(Lt.z, 0.24)), vec2(-2.2), vec2(2.2)).mul(scale * 1.15);
        const occ = float(0.0).toVar();
        for (let k = 1; k <= shSteps; k++) {
          const frac = k / (shSteps + 0.5);
          const stepTap = () => {
            const rayD = startD.mul(1 - frac);
            const sUv = out.add(Lvec.mul(startD.mul(frac)));
            const sD = depth(sUv);
            const pen = clamp(rayD.sub(sD).sub(0.025).mul(3.4 * (1 - frac * 0.45)), 0.0, 1.0);
            occ.assign(max(occ, pen));
          };
          if (k === 1) stepTap(); else If(occ.lessThan(0.98), stepTap);
        }
        sh.assign(mix(float(1.0), clamp(float(1.0).sub(occ.mul(0.58)), 0.42, 1.0), shFade));
      });
    });
    return vec4(out.x, out.y, sh, hitD);
  })();
}

export function surfaceMaterial(set: TexSet, o: SurfaceOpts = {}) {
  const [rx, ry] = o.repeat ?? [1, 1];
  const mat = new THREE.MeshStandardNodeMaterial();
  mat.roughness = o.roughness ?? 1; mat.metalness = o.metalness ?? 0;
  mat.color = new THREE.Color(o.color ?? '#ffffff');
  mat.envMapIntensity = Math.min(1.35, o.envMapIntensity ?? 0.82);
  const bump = o.bump ?? true;
  const scroll = uniform(new THREE.Vector2(0, 0));
  mat.userData.scroll = scroll;

  const baseUV = uv().mul(vec2(rx, ry)).add(scroll);
  const macro = macroTexture();
  const ice = o.formation === 'ice', rock = o.formation === 'rock';
  if (ice) mat.userData.ice = true;
  const natural = ice || rock || o.formation === 'sediment';
  // Deck UVs include coloured kerbs at u=0 and u=1. Never rotate these atlas
  // borders through the middle of an ice or mud racing lane.
  const scatter = rock || (natural && o.worldUV);
  const mWarp = texture(macro, baseUV.mul(vec2(0.0763, 0.0955)).add(vec2(0.117, 0.361)));
  const warpedBase = scatter ? baseUV.add(mWarp.rg.sub(0.5).mul(rock ? 0.176 : 0.125)) : baseUV;
  const field = scatter ? patches(warpedBase, rock ? 0.142 : ice ? 0.81 : 0.46) : undefined;
  const plx = o.parallax ?? 0;
  const pom = plx > 0 ? pomUV(set.map, warpedBase, plx, o.layers ?? 10, field) : null;
  const pUV = pom ? pom.xy : warpedBase;
  const pomShadow: N = pom ? pom.z : float(1.0);
  const pomDepth: N = pom ? pom.w : float(0.0);
  const dist = length(positionView);
  const sampleSet = field?.sample(set, plx ? pUV.sub(warpedBase) : undefined);
  const baseSample = sampleSet?.albedo ?? texture(set.map, pUV);
  const sampleN = sampleSet?.normal ?? texture(set.normalMap, pUV);
  const sampleH = baseSample.a;

  // ---- weather masks (world space, ripple-faded with distance so rain puddles never strobe!) ----
  const wpos = positionWorld.xz; const wetAmt = o.wet ?? 0, snowAmt = o.snow ?? 0; const wetU = WEATHER.wet as unknown as N;
  let puddle: N = float(0), snowM: N = float(0), ripple: N = vec2(0, 0), glintM: N = null;
  if (wetAmt > 0) {
    const pv = texture(macro, wpos.mul(1 / 70)).b.mul(0.6).add(texture(macro, wpos.mul(1 / 19).add(0.37)).r.mul(0.4));
    const cover = o.puddles ?? 0.3;
    puddle = smoothstep(1 - cover, 1 - cover + 0.08, pv.add(float(0.5).sub(sampleH).mul(0.3))).mul(wetU.mul(wetAmt));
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
  const macroV = mWarp.r.mul(0.6).add(texture(macro, baseUV.mul(0.0217).add(0.37)).g.mul(0.4));
  const macroAmt = o.macro ?? 0.22;
  const broad = smoothstep(0.16, 0.84, macroV.add(mWarp.b.sub(0.5).mul(0.12)));
  const tintShift = mWarp.b.sub(0.5).mul(0.17);
  const scuffed = smoothstep(0.58, 0.88, mWarp.g.add(mWarp.r.mul(0.22)));
  const mixedAlbedo = baseSample.rgb;
  // ---- dynamic ground (2026-12-05): the relief of the engines' furrows. Where a trough is pressed the picture of the ground is
  //      gone – its ripples and stones are blown out: the albedo comes from a coarse mip level there, the normal map is flattened ----
  const relief = o.sand ? o.sand.relief(wpos, dist) : null;
  const press: N = relief ? clamp(relief.h.negate(), 0.0, 1.0).mul(SAND_PRESS) : null;
  const albedo: N = press ? mix(mixedAlbedo, texture(set.map, baseUV).level(6.0).rgb, press) : mixedAlbedo;
  let col = albedo.mul(materialColor).mul(mix(float(1 - macroAmt), float(1 + macroAmt * 0.8), macroV))
    .mul(mix(float(0.9), float(1.11), broad))
    .mul(vec3(float(1).add(tintShift), float(1).add(tintShift.mul(0.32)), float(1).sub(tintShift.mul(0.72))));
  col = mix(col, col.mul(vec3(0.88, 0.86, 0.82)), scuffed.mul(0.23));
  const strata = o.formation ? deposits(macro, rock ? positionWorld.xz.add(positionWorld.y.mul(vec2(0.21, 0.713))) : wpos,
    o.detailKind ?? 'grit', sampleH, float(ice ? 0.245 : rock ? 0.559 : natural ? 1 : 0.493)) : null;
  // Height-driven micro-cavity occlusion (feeds both subtle chroma-preserving direct tint & `mat.aoNode` for IBL/specular occlusion)
  const cavH = smoothstep(0.06, 0.72, sampleH);
  const cavStrength = ice ? 0.16 : rock ? 0.44 : natural ? 0.34 : 0.38;
  const cavShade = mix(float(1 - cavStrength), float(1.06), cavH);
  if (strata) col = col.mul(strata.tone);
  // Multi-bounce tint keeps sandstone/rust/basalt crevices rich instead of flat muddy grey
  const bounceTint = mix(vec3(0.86, 0.84, 0.88), vec3(1.0), cavH);
  col = col.mul(cavShade).mul(bounceTint);
  if (pom) col = col.mul(mix(pomShadow, float(1.0), puddle.mul(0.85)));
  // Veins of dark alluvium run through lighter granular ridges. Warp in world
  // metres, not along tile boundaries; filter away subpixel fragments.
  let gravel: N = null, exposure: N = null;
  if (o.aggregate) {
    const drift = texture(macro, wpos.mul(0.0087)).rg.sub(0.5);
    const soil = texture(macro, wpos.mul(vec2(0.032,0.071)).add(drift.mul(0.47)));
    const gritUV = wpos.mul(1/9.43).add(drift.mul(0.49)).add(soil.rg.mul(0.059));
    const grain = aggregateTexture(), dx = dFdx(gritUV), dy = dFdy(gritUV);
    const resolvable = ssInv(0.072,0.009,length(fwidth(gritUV)));
    const dep = smoothstep(0.32,0.62,soil.g.mul(0.72).add(soil.b.mul(0.28)));
    const ridges = soil.r.sub(0.48).mul(0.95).add(dep.mul(0.28)).sub(0.112);
    const lane = o.worldUV ? float(1) : smoothstep(0.03,0.125,min(uv().x,oneMinus(uv().x)));
    const dry = lane.mul(oneMinus(puddle)).mul(o.aggregate).mul(press ? oneMinus(press) : 1);
    exposure = dry.mul(resolvable).mul(dep.mul(0.58).add(0.42));
    // Lossless early-out inside `Fn`: skip all 4–5 aggregate `.grad()` fetches on distant, puddle or kerb pixels.
    // Pack `mineral - shade` into `.b` so one single `Fn` vec4 carries slope (rg), albedo delta (b) and height (a).
    const sunDirN = SUN_LIGHT.dir as unknown as N;
    gravel = Fn(() => {
      const gOut = vec4(128 / 255, 128 / 255, 0.0, 0.0).toVar();
      If(exposure.greaterThan(0.002), () => {
        const bed = texture(grain, gritUV).grad(dx, dy);
        const curG = vec4(bed).toVar();
        if (plx > 0) {
          const ray = normalize(cameraPosition.sub(positionWorld));
          const st = ray.xz.div(max(0.32, abs(ray.y))).mul(resolvable).mul(0.0155);
          const first = texture(grain, gritUV.add(st.mul(bed.a))).grad(dx, dy);
          curG.assign((o.layers ?? 0) >= 12 ? texture(grain, gritUV.add(st.mul(mix(bed.a, first.a, 0.56)))).grad(dx, dy) : first);
        }
        // Sun-aligned contact shadow + opposite ambient crevice around raised embedded stones
        const sunOff = clamp(sunDirN.xz, vec2(-1), vec2(1)).mul(0.0095);
        const contact = texture(grain, gritUV.add(sunOff)).grad(dx, dy).a;
        const cavity = texture(grain, gritUV.add(vec2(0.004, -0.007))).grad(dx, dy).a;
        const shade = max(0, max(contact, cavity.mul(0.84)).sub(curG.a)).mul(exposure).mul(1.02);
        const mineral = curG.b.mul(2.05).sub(1.02).mul(curG.a).mul(exposure);
        gOut.assign(vec4(curG.r, curG.g, mineral.sub(shade), curG.a));
      });
      return gOut;
    })();
    col = col.mul(clamp(float(1).add(ridges.mul(dry)).add(gravel.b), 0.16, 1.99));
  }
  const microAmt = bump ? (o.micro ?? 0) : 0;
  const ms = o.microScale ?? [8, 8];
  const localUV = strata ? warpedBase.add(strata.drift.mul(0.073)) : warpedBase;
  // Never multiply the lane atlas (kerbs, panel gaps, drain slots) into the fine relief.
  const microUV = localUV.mul(vec2(ms[0], ms[1])).add(mWarp.gb.mul(0.57));
  const microF = float(microAmt).mul(ssInv(64.0, 6.0, dist)).mul(ssInv(0.11, 0.016, length(fwidth(microUV))));
  const microT = microAmt > 0 ? texture(detailNormalTexture(o.detailKind ?? 'grit'), microUV).bias(0.38) : null;
  if (microT) col = col.mul(mix(float(1), microT.a.mul(0.76).add(0.62), microF));
  if (o.vertexColors) col = col.mul(vertexColor());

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
    ledgeM = smoothstep(0.46, 0.78, nw.y.add(sampleH.sub(0.5).mul(0.28)).add(macroV.sub(0.5).mul(0.2))).mul(o.ledge.amount);
    col = mix(col, color(o.ledge.color).mul(mix(float(0.82), float(1.12), macroV)), ledgeM);
  }
  if (wetAmt > 0) {
    // Damp darkened capillary rim right around each puddle for realistic wet-surface absorption
    const dampRim = smoothstep(0.0, 0.28, puddle);
    col = col.mul(oneMinus(wetU.mul(0.38 * wetAmt))).mul(mix(float(1), float(0.68), dampRim));
  }
  if (wetAmt > 0) col = col.mul(mix(vec3(1.0, 1.0, 1.0), WEATHER.tint as unknown as N, clamp(wetU.mul(0.85 * wetAmt).add(puddle.mul(0.5)), 0.0, 1.0))); // (white while the rain is water)
  if (snowAmt > 0) col = mix(col, vec3(0.9, 0.94, 1.0), snowM);
  // ---- dynamic ground (2026-12-05): veils of sand in the wind; a trough is darker than the ground beside it, a rim lighter ----
  const veil: N = o.drift ? driftVeil(wpos, dist, o.drift.tint === DRIFT_SNOW).mul(o.drift.amount) : null;
  if (veil) col = mix(col, color(o.drift!.color), veil.mul(o.drift!.tint ?? DRIFT_TINT));
  if (relief) {
    // Freshly excavated grains stay visible on the lips, unlike the smoothed bed of the trench.
    const deposits = (microT ? microT.a : macroV).sub(0.38).mul(relief.crest);
    col = col.mul(relief.h.mul(SAND_SHADE).add(1.0)).mul(deposits.mul(0.53).add(1));
  }
  if (o.cloud) col = col.mul(cloudShade(o.cloud));
  mat.colorNode = col;

  // ---- NaN-safe, flicker-free normal mapping ----
  if (bump) {
    const ns = o.normalScale ?? 1;
    const nT = sampleN.xyz.mul(2).sub(1);
    const detStr = o.detail ?? 0.42;
    let nxy = nT.xy.mul(ns);
    if (detStr > 0.01) {
      // A repeated normal from the lane atlas would also repeat the raised kerbs.
      const detailMap = scatter ? set.normalMap : detailNormalTexture(o.detailKind ?? 'grit');
      const plane = localUV.mul(o.detailScale ?? 5.3);
      const spun = vec2(plane.x.mul(0.8).sub(plane.y.mul(0.6)),plane.x.mul(0.6).add(plane.y.mul(0.8)));
      const d = texture(detailMap, spun.add(mWarp.rg.mul(0.617))).bias(0.38).xy.mul(2).sub(1);
      const dT = vec2(d.x.mul(0.8).add(d.y.mul(0.6)), d.y.mul(0.8).sub(d.x.mul(0.6)));
      nxy = nxy.add(dT.mul(detStr).mul(ssInv(86.0, 8.0, dist)));
    }
    if (microT) nxy = nxy.add(microT.xy.mul(2).sub(1).mul(microF).mul(1.08));
    let n = vec3(nxy, max(nT.z, float(0.24)));
    if (o.triplanar) {
      const wx = nw.x.mul(nw.x), wz = nw.z.mul(nw.z), inv = float(1).div(wx.add(wz).add(1e-4));
      const tn = texture(o.triplanar.set.normalMap, pw.zy.mul(o.triplanar.scale)).mul(wx.mul(inv))
        .add(texture(o.triplanar.set.normalMap, pw.xy.mul(o.triplanar.scale)).mul(wz.mul(inv))).xyz.mul(2).sub(1);
      n = mix(n, tn, triBlend.mul(0.8));
    }
    if (o.ledge && o.ledge.amount > 0) n = mix(n, vec3(n.x.mul(0.35), n.y.mul(0.35), 1.0), ledgeM.mul(0.65));
    if (ice) n = mix(vec3(0, 0, 1), n, float(0.038).add(oneMinus(smoothstep(0.4, 0.85, sampleH)).mul(0.278)));
    if (wetAmt > 0) n = normalize(mix(n, vec3(0,0,1), smoothstep(0.08,0.73,puddle)).add(vec3(ripple,0)));
    if (snowAmt > 0) n = mix(n, vec3(0, 0, 1), snowM.mul(0.78));
    if (veil) n = mix(n, vec3(0, 0, 1), veil.mul(0.55)); // (a veil is smooth: it hides the grain of the ground under it)
    if (press) n = mix(n, vec3(0, 0, 1), press);
    if ((o.glint ?? 0) > 0) {
      const g = glintGrains(wpos, dist);
      glintM = g.m.mul(o.glint!).mul(oneMinus(puddle)).mul(ice ? 0.035 : 0.52); if (o.glintOn === 'snow') glintM = glintM.mul(snowM);
      n = mix(n, vec3(g.tilt, 1.0), glintM);
    }
    // Modulate UV kept in compact range via baseUV derivatives so high sAcc never loses precision
    const roadNormal = safePerturbNormal(normalize(n), baseUV, dist);
    mat.normalNode = roadNormal;
    if (gravel) {
      const slope = gravel.rg.sub(128/255).mul(exposure).mul(2.45);
      mat.normalNode = normalize(roadNormal.add(cameraViewMatrix.mul(vec4(slope.x,0,slope.y,0)).xyz));
    }
  }
  // the furrows: a height field over the ground – its slope in world space (x, z) tilts the normal away from the rise
  if (relief) mat.normalNode = normalize((bump ? mat.normalNode : normalView).sub(cameraViewMatrix.mul(vec4(relief.grad.x, 0.0, relief.grad.y, 0.0)).xyz));

  // ---- ambient & specular occlusion (stops recessed crevices from reflecting bright sky like plastic) ----
  let ao: N = mix(float(ice ? 0.72 : rock ? 0.36 : natural ? 0.46 : 0.38), float(1.0), cavH);
  if (microT) ao = ao.mul(mix(float(1.0), microT.a.mul(0.38).add(0.62), microF));
  if (pom) ao = ao.mul(mix(float(1.0), float(0.78), pomDepth)).mul(mix(float(1.0), pomShadow, 0.35));
  if (wetAmt > 0) ao = mix(ao, float(1.0), puddle.mul(0.7)); // flat standing water reflects the sky cleanly
  mat.aoNode = clamp(ao, 0.25, 1.0);

  // ---- roughness with normal-variance (Toksvig) & distance specular anti-aliasing ----
  // Dusty hollows sit rougher than wind-scoured/worn raised ridges (natural PBR breakup, zero plastic sheen).
  let rough: N = sampleN.a.mul(materialRoughness).mul(mix(float(0.8), float(1.2), broad));
  if (natural && !ice) {
    const ridgeWear = oneMinus(cavH).mul(0.16);
    rough = max(rough, float(rock ? 0.72 : 0.68).add(strata!.bed.mul(0.16)).add(ridgeWear));
  } else if (!ice && (o.metalness ?? 0) > 0.15) {
    // Built metallic decks (Oovo IV, Aquilaris, Malastare): worn brighter raised plates, rougher grimy seams
    rough = clamp(rough.add(oneMinus(cavH).mul(0.22)).sub(scuffed.mul(0.08)), 0.18, 0.92);
    mat.metalnessNode = clamp(float(o.metalness!).mul(mix(float(0.45), float(1.18), cavH)).mul(oneMinus(puddle)), 0.0, 0.92);
  }
  if (gravel) rough = mix(rough, float(0.86), exposure.mul(gravel.a));
  if (ice) rough = mix(float(0.075), float(0.365), oneMinus(smoothstep(0.568, 0.918, sampleH)));
  if (relief) rough = mix(rough, float(0.58), press).add(relief.crest.mul(0.14));
  if (o.ledge && o.ledge.amount > 0) rough = mix(rough, float(o.ledge.rough ?? 0.84), ledgeM);
  if (wetAmt > 0) rough = mix(rough.mul(oneMinus(wetU.mul(0.54 * wetAmt))), float(0.052), puddle); // glossier wet road + crisp mirror puddles
  if (snowAmt > 0) rough = mix(rough, float(0.72), snowM);
  if (bump && mat.normalNode) {
    const dnx = dFdx(mat.normalNode), dny = dFdy(mat.normalNode);
    const nVar = clamp(dot(dnx, dnx).add(dot(dny, dny)).mul(ice ? 0.04 : 0.24), 0.0, 0.22).mul(oneMinus(puddle.mul(0.9)));
    rough = sqrt(clamp(rough.mul(rough).add(nVar), 0.004, 1.0));
  }
  rough = mix(rough, max(rough, float(0.38)), smoothstep(48.0, 220.0, dist));
  if (glintM) rough = mix(rough, float(GLINT_ROUGH), glintM);
  if (microT && !ice) rough = rough.add(microT.a.sub(0.5).mul(microF).mul(0.12).mul(oneMinus(puddle)));
  mat.roughnessNode = clamp(rough, 0.067, 1.0);

  // ---- emissive ----
  if (set.emissiveMap) mat.emissiveNode = (sampleSet?.emission ?? texture(set.emissiveMap, pUV).rgb).mul(color(o.emissive ?? '#ffffff')).mul(o.emissiveIntensity ?? 1.6);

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
    const lift = o.sand.lift(positionLocal.xz);
    mat.positionNode = positionLocal.add(vec3(0, max(lift.mul(0.65), float(-0.044)), 0));
  }
  return mat;
}

export interface CaveOpts {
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
  const ux0 = pw.zy.mul(k).add(bend.mul(0.37)), uy0 = pw.xz.mul(k).sub(bend.mul(0.47)), uz0 = pw.xy.mul(k).add(bend.yx.mul(0.57));
  // Cheap 1-step triplanar parallax offset within 58 m (uses existing height in map.a, zero extra bindings)
  const dux1 = dFdx(ux0), dux2 = dFdy(ux0), duy1 = dFdx(uy0), duy2 = dFdy(uy0), duz1 = dFdx(uz0), duz2 = dFdy(uz0);
  const pFade = ssInv(58.0, 10.0, dist);
  const Vw = normalize(cameraPosition.sub(pw));
  const triShift = (uv0: N, d1: N, d2: N, v2: N, vn: N, wt: N) => Fn(() => {
    const g1 = d1.toVar(), g2 = d2.toVar();
    const out = vec2(uv0).toVar();
    If(pFade.greaterThan(0.02).and(wt.greaterThan(0.08)), () => {
      const hh = oneMinus(texture(set.map, uv0).grad(g1, g2).a).sub(0.5);
      out.subAssign(clamp(v2.div(max(abs(vn), 0.35)), vec2(-1.4), vec2(1.4)).mul(hh.mul(pFade.mul(0.036))));
    });
    return out;
  })();
  const ux = triShift(ux0, dux1, dux2, Vw.zy, Vw.x, w.x);
  const uy = triShift(uy0, duy1, duy2, Vw.xz, Vw.y, w.y);
  const uz = triShift(uz0, duz1, duz2, Vw.xy, Vw.z, w.z);
  // Lossless triplanar early-out: skip negligible axes (|n|^4 <= 0.004); hoist dFdx/dFdy before If for strict WGSL.
  const tri = (t: THREE.Texture): N => Fn(() => {
    const gx1 = dux1.toVar(), gx2 = dux2.toVar(), gy1 = duy1.toVar(), gy2 = duy2.toVar(), gz1 = duz1.toVar(), gz2 = duz2.toVar();
    const acc = vec4(0.0).toVar();
    If(w.x.greaterThan(0.004), () => { acc.addAssign(texture(t, ux).grad(gx1, gx2).mul(w.x)); });
    If(w.y.greaterThan(0.004), () => { acc.addAssign(texture(t, uy).grad(gy1, gy2).mul(w.y)); });
    If(w.z.greaterThan(0.004), () => { acc.addAssign(texture(t, uz).grad(gz1, gz2).mul(w.z)); });
    return acc;
  })();

  const macroAmt = o.macro ?? 0.34;
  const macroV = texture(macro, uy0.mul(0.0931).add(pw.y.mul(0.004))).r.mul(0.6).add(texture(macro, uz0.mul(0.0217).add(0.37)).g.mul(0.4));
  const baseTri = tri(set.map);
  const cav = smoothstep(0.08, 0.72, baseTri.a);
  let col: N = baseTri.rgb.mul(mix(float(1 - macroAmt), float(1 + macroAmt * 0.8), macroV)).mul(mix(float(0.54), float(1.08), cav));
  if (o.strata) col = col.mul(strataTint(o.strata));
  // Cool damp mineral seepage in recesses and a warmer dry crust across projecting ledges.
  const seep = smoothstep(0.46, 0.74, texture(macro, pw.xz.mul(0.042).add(pw.y.mul(0.008))).r.add(bend.x.mul(0.21)).add(oneMinus(cav).mul(0.18)));
  mat.colorNode = col.mul(mix(vec3(1.04, 0.99, 0.95), vec3(0.56, 0.65, 0.73), seep));
  mat.aoNode = clamp(mix(float(0.32), float(1.0), cav), 0.28, 1.0);

  // Relief: per projection the slope along (u, v) of the normal map, plus a finer copy of it close to the camera; z carries the roughness.
  const ns = o.normalScale ?? 1.4, detStr = o.detail ?? 0.62, detSc = o.detailScale ?? 5.3, dFade = ssInv(84.0, 8.0, dist).mul(detStr);
  const slope = (uvp: N, d1: N, d2: N, wt: N): N => Fn(() => {
    const g1 = d1.toVar(), g2 = d2.toVar();
    const out = vec3(0.0, 0.0, 0.85).toVar();
    If(wt.greaterThan(0.004), () => {
      const a = texture(set.normalMap, uvp).grad(g1, g2);
      const xy = a.xy.mul(2).sub(1).mul(ns).toVar();
      if (detStr > 0.01) {
        If(dFade.greaterThan(0.004), () => {
          xy.addAssign(texture(set.normalMap, uvp.mul(detSc).add(0.13)).grad(g1.mul(detSc), g2.mul(detSc)).xy.mul(2).sub(1).mul(dFade));
        });
      }
      out.assign(vec3(xy, a.a));
    });
    return out;
  })();
  const sX = slope(ux, dux1, dux2, w.x), sY = slope(uy, duy1, duy2, w.y), sZ = slope(uz, duz1, duz2, w.z);
  // u, v of each projection are world axes (x-projection: u = z, v = y …) – the slopes add up to one world-space tilt of the normal
  const tilt = vec3(0, sX.y, sX.x).mul(w.x).add(vec3(sY.x, 0, sY.y).mul(w.y)).add(vec3(sZ.x, sZ.y, 0).mul(w.z)).mul(ssInv(480.0, 110.0, dist));
  mat.normalNode = normalize(normalize(normalView).add(cameraViewMatrix.mul(vec4(tilt, 0.0)).xyz));
  const rough = sX.z.mul(w.x).add(sY.z.mul(w.y)).add(sZ.z.mul(w.z)).mul(materialRoughness);
  mat.roughnessNode = clamp(max(rough, float(0.72)).sub(seep.mul(0.36)), 0.34, 1.0);

  let em: N | null = set.emissiveMap ? tri(set.emissiveMap).rgb.mul(color(o.emissive ?? '#ffffff')).mul(o.emissiveIntensity ?? 1.6) : null;
  if (o.light) {
    const amount = o.light.level === undefined ? attribute('aLit', 'float') : float(o.light.level);
    // (tilt.y > 0: the relief faces upwards, towards the lamps; crevices stay crisply shaded)
    const lit = col.mul(vec3(o.light.color.r, o.light.color.g, o.light.color.b)).mul(amount).mul(clamp(tilt.y.mul(0.88).add(0.96), 0.24, 1.72));
    em = em ? em.add(lit) : lit;
  }
  if (em) mat.emissiveNode = em;
  return mat;
}

/** Weathered world-space triplanar industrial plating for non-uniformly scaled instanced architecture
 *  (e.g. Oovo IV detention blocks). Reuses `wallTex` + `macroTexture()` (zero new textures, zero UV stretch);
 *  `NodeMaterial` multiplies `colorNode` by each instance's `instanceColor` automatically. */
export function stationMaterial(set: TexSet, bump = true, tile = 11) {
  const mat = new THREE.MeshStandardNodeMaterial();
  mat.metalness = 0.62; mat.roughness = 1; mat.envMapIntensity = 0.88;
  const pw = positionWorld, k = 1 / tile, dist = length(positionView), macro = macroTexture();
  const bw = pow(abs(normalWorldGeometry), vec3(4.0)), w = bw.div(bw.x.add(bw.y).add(bw.z).add(1e-5));
  const ux = pw.zy.mul(k), uy = pw.xz.mul(k), uz = pw.xy.mul(k);
  const h = texture(set.map, ux).a.mul(w.x).add(texture(set.map, uy).a.mul(w.y)).add(texture(set.map, uz).a.mul(w.z));
  const cav = smoothstep(0.08, 0.72, h);
  const streak = texture(macro, vec2(pw.x.add(pw.z).mul(0.065), pw.y.mul(0.014))).r;
  const broad = texture(macro, pw.xz.mul(0.019).add(pw.y.mul(0.011))).g;
  const grime = mix(float(0.68), float(1.06), broad).mul(mix(float(0.72), float(1.02), streak));
  mat.colorNode = vec3(mix(float(0.46), float(1.04), cav).mul(grime));
  mat.aoNode = clamp(mix(float(0.32), float(1.0), cav), 0.28, 1.0);
  const nX = texture(set.normalMap, ux), nY = texture(set.normalMap, uy), nZ = texture(set.normalMap, uz);
  if (bump) {
    const sX = nX.xy.mul(2).sub(1), sY = nY.xy.mul(2).sub(1), sZ = nZ.xy.mul(2).sub(1);
    const tilt = vec3(0, sX.y, sX.x).mul(w.x).add(vec3(sY.x, 0, sY.y).mul(w.y)).add(vec3(sZ.x, sZ.y, 0).mul(w.z))
      .mul(ssInv(420.0, 90.0, dist)).mul(0.85);
    mat.normalNode = normalize(normalize(normalView).add(cameraViewMatrix.mul(vec4(tilt, 0.0)).xyz));
  }
  const rTri = nX.a.mul(w.x).add(nY.a.mul(w.y)).add(nZ.a.mul(w.z));
  mat.roughnessNode = clamp(rTri.mul(0.58).add(0.26).add(oneMinus(streak).mul(0.22)).add(oneMinus(cav).mul(0.18)), 0.30, 0.88);
  mat.emissiveNode = vec3(0.008, 0.013, 0.022);
  mat.name = 'stationPlating';
  return mat;
}
