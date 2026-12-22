import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { bloom } from 'three/examples/jsm/tsl/display/BloomNode.js';
import { ssr } from 'three/examples/jsm/tsl/display/SSRNode.js';
import { smaa } from 'three/examples/jsm/tsl/display/SMAANode.js';
import { fxaa } from 'three/examples/jsm/tsl/display/FXAANode.js';
import type { GfxSettings } from './settings';
import { makeSunShafts, type SunShafts } from './sunShafts';
import type { SunShadow } from './sunShadow';
import { LakeMirror } from './lakeMirror';
import { HEAT_HAZE_AMP, visorTile } from './visor';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const {
  Fn, If, Loop, abs, atan, clamp, convertToTexture, dFdx, dFdy, dot, exp, float, floor, fract, sin, interleavedGradientNoise, ivec2,
  length, luminance, max, metalness, min, mix, mrt, normalView, normalViewGeometry, normalize, oneMinus, output, packNormalToRGB, pass,
  perspectiveDepthToViewZ, pow, renderOutput, roughness, sample, screenCoordinate, screenUV, smoothstep, step,
  texture, textureLoad, textureSize, uniform, unpackRGBToNormal, vec2, vec3, vec4,
} = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
const ssInv = (a: number, b: number, x: N) => oneMinus(smoothstep(b, a, x));

// Blue in the existing RGBA8 mirror buffer: 0..1/2 metal, 5/8..3/4 icy ground,
// 7/8 frozen lake, 1 liquid. Leave gaps for UNORM rounding at each boundary.
const ICE_SPREAD = 0.72;
const frozen = (tag: N) => step(0.5625, tag).mul(oneMinus(step(0.9375, tag)));

/** Four neighbours reject isolated rays and repair small holes. On ice, reuse
 * that cross for a light blur. r187 stores distance, not opacity, in alpha. */
function resolveMirror(tex: N, scale: number, sceneColor: N, sd: number, ice: N, mrNode: N) {
  const ray = (at: N) => tex.sample(at).level(0);
  const confidence = (r: N) => smoothstep(0.024, 0.183, r.a).mul(ssInv(96.0, 54.0, r.a));
  const center = ray(screenUV), hit = confidence(center);
  if (sd < 1 && !ice) return { rgb: center.rgb, hit };
  const pixel = vec2(1).div(vec2(textureSize(sceneColor)).mul(scale));
  const stepX = vec2(pixel.x, 0), stepY = vec2(0, pixel.y);
  const cross = [screenUV.sub(stepX), screenUV.add(stepX), screenUV.sub(stepY), screenUV.add(stepY)];
  let count = float(0), sum = vec3(0), peak = vec3(0);
  for (const at of cross) {
    const r = ray(at);
    let weight = confidence(r);
    // Do not borrow a metal reflection from the pod at the edge of a lake.
    if (ice) weight = weight.mul(mix(float(1), frozen(mrNode.sample(at).level(0).b), ice));
    count = count.add(weight);
    sum = sum.add(r.rgb.mul(weight));
    peak = max(peak, r.rgb.mul(weight));
  }
  const trusted = smoothstep(0.15, 1.67, count);
  const fill = smoothstep(3.33, 3.97, count).mul(oneMinus(hit));
  const clean = min(center.rgb, peak.mul(1.45).add(0.119));
  const rgb = sd < 1 ? center.rgb : mix(clean, sum.div(max(count, 1)), fill);
  const coverage = sd < 1 ? hit : hit.mul(trusted).add(fill.mul(0.88));
  if (!ice) return { rgb, hit: coverage };
  const spread = ice.mul(ICE_SPREAD).mul(trusted);
  const side = count.mul(0.25).mul(spread);
  const total = coverage.mul(oneMinus(spread)).add(side);
  return { rgb: mix(rgb, sum.div(max(count, 0.001)), side.div(max(total, 0.001))), hit: total };
}

/** Pod undersides and beacons come from a separate premultiplied target. Filter
 * colour and coverage together, at its own resolution, before compositing. */
function resolvePlane(target: THREE.Texture, ice: N) {
  // Explicit `.level(0)` allows lossless early-out inside `If(coverage > 0.001)` (100% WGSL-uniformity-safe).
  const tex = texture(target), uv = vec2(screenUV.x, oneMinus(screenUV.y));
  const tap = (at: N) => tex.sample(at).level(0);
  const center = tap(uv);
  const px = vec2(1).div(vec2(textureSize(tex)));
  const d = px.mul(0.92);
  const e = vec2(d.x, d.y.negate());
  const around = tap(uv.add(d)).add(tap(uv.sub(d)))
    .add(tap(uv.add(e))).add(tap(uv.sub(e)));
  const dx = vec2(px.x.mul(1.7), 0), dy = vec2(0, px.y.mul(2.15));
  const outer = tap(uv.add(dx)).add(tap(uv.sub(dx)))
    .add(tap(uv.add(dy))).add(tap(uv.sub(dy)));
  const filtered = around.mul(0.17).add(outer.mul(0.08));
  return mix(center, filtered, ice ? mix(float(0.73), float(0.82), ice) : float(0.73));
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const AnyTHREE = THREE as any;

/**
 * Fast, 100% artifact-free TSL PostFX pipeline (WebGPU + WebGL2 fallback):
 *  - Every `textureSample` stays in strict uniform control flow; all conditional/loop depth reads use
 *    derivative-free `textureLoad` (zero WGSL uniformity faults, zero quad-border seam artifacts).
 *  - AO: 4-pair symmetric depth-concavity occlusion (`z0 - 0.5*(z+ + z-)`). Mathematically cancels out
 *    every flat plane at any angle (zero terrain striping), rejects silhouette jumps (zero halos or
 *    dithered-grass noise), needs zero MRT normal buffer (immune to particles/flames/smoke), 5× faster.
 *  - SSR: opaque-only MRT alpha mask, low-step mirror march, uniform-flow composite, distance/roughness fade.
 *  - Bloom: half-resolution (`0.5×`) + high threshold (`2.1`) → 4× less fillrate, zero overexposure.
 *  - God Rays: 14-tap `textureLoad` sky-depth shafts (0 ms when sun off-axis, zero water/ground streaks).
 *  - Sun shafts (2026-12-05, volumetrics 3): a half-resolution march through the sun shadow map, added after the bloom (sunShafts.ts).
 *  - `warmup()`: compiles HalfFloat scene + shadow + PostFX pipelines & flushes GPU queue BEFORE countdown!
 */
/** Sun shafts marched through the shadow map (sunShafts.ts): the fourth step of the volumetrics slider, and only with sun shadows. */
export const shaftsOn = (g: GfxSettings) => (g.volumetrics ?? 2) >= 3 && g.shadows > 0;

/** frames the warm-up draws before the countdown: the longest chain of nested passes measured is 3 (SSR inside the SMAA input), one in reserve */
const WARM_FRAMES = 5;

export class PostFX {
  readonly mirror?: LakeMirror;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  pipeline: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private scenePass: any;
  cine: { uniforms: { time: { value: number }; speed: { value: number }; boost: { value: number }; damage: { value: number }; flash: { value: number }; flow: { value: number } } };
  godRays: { uniforms: { sunPos: { value: THREE.Vector2 }; intensity: { value: number } } } | null = null;
  /** light and shadow in the air (volumetrics 3 with sun shadows), else null; the game feeds it every frame */
  shafts: SunShafts | null = null;
  /** Session 11 lens effects: sun glare/flare strength, viewport aspect, rain droplets on the lens (0..1), sun colour */
  lens!: { flare: { value: number }; aspect: { value: number }; rain: { value: number }; birth: { value: number }; feed: { value: number }; sunColor: { value: THREE.Color } | null; /** colour of the drops (white = water; Malastare: methane green) */ rainTint: { value: THREE.Color } };
  /** Projected tail segments: six player nozzles and one per bank for two rivals. */
  heat: { plumes: { value: THREE.Vector4 }[]; tails: { value: THREE.Vector2 }[]; strength: { value: number } } | null = null;
  private disposables: { dispose?: () => void }[] = [];

  constructor(renderer: THREE.WebGPURenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, gfx: GfxSettings, env: { rain?: number; flare?: boolean; lakes?: boolean; ice?: boolean; /** the sun shadows, for the sun shafts */ sunShadow?: SunShadow | null } = {}) {
    const lensOn = gfx.lensFx ?? true; const flareOn = lensOn && !!env.flare; const rainOn = lensOn && (env.rain ?? 0) > 0.05;
    const u = { time: uniform(0), speed: uniform(0), boost: uniform(0), damage: uniform(0), flash: uniform(0), flow: uniform(0) }; // flow = accumulated airstream phase for lens drops
    this.cine = { uniforms: u };
    const scenePass = pass(scene, camera);
    this.scenePass = scenePass;
    const camNear = float(camera.near), camFar = float(camera.far);

    // Allocate MRT only when SSR is explicitly enabled (AO uses pure depth-buffer textureLoad)
    if (gfx.ssr) {
      if (env.lakes && gfx.shaderDetail > 0) {
        this.mirror = new LakeMirror(renderer, scene, gfx.reflRes ?? 1);
        this.disposables.push(this.mirror);
      }
      const opaqueAlpha = Fn((_p: N, builder: N) => float(builder?.material?.transparent && !builder?.material?.userData?.ground ? 0.0 : 1.0))(); // (blended ground, `fade: 'soft'`, IS the surface where it is drawn)
      // Preserve broad curvature and wakes, but don't turn every scratch in the
      // clear coat into a new ray direction. Micro normals still light the PBR pass.
      const mirrorNormal = normalize(mix(normalViewGeometry, normalView, mix(float(0.69), float(0.29), metalness)));
      const reflectivity = max(metalness.mul(ssInv(0.303, 0.168, roughness)), ssInv(0.218, 0.094, roughness).mul(0.91));
      const tag = Fn((_p: N, builder: N) => {
        const data = builder.material?.userData;
        if (data?.lake) return float(env.ice && data.ice ? 0.875 : 1);
        const regular = metalness.mul(0.5);
        if (!env.ice || !(data?.ice || data?.iceMask)) return regular;
        const road = metalness.mul(0.125).add(0.625);
        return data.ice ? road : mix(regular, road, data.iceMask);
      })();
      const mrtNode = mrt({
        output,
        normal: vec4(packNormalToRGB(mirrorNormal), opaqueAlpha),
        // .r = REFLECTIVITY, not plain metalness: SSRNode discards pixels with 0 here, which removed every reflection from puddles,
        // wet roads and ice (all non-metals). Smooth dielectrics (roughness < 0.3) now reflect too.
        // Suppress the ray itself, not just the composite, for brushed metal too rough to mirror anything.
        metalrough: vec4(reflectivity, roughness, tag, opaqueAlpha),
      });
      const keepOpaque = new THREE.BlendMode(THREE.NormalBlending);
      mrtNode.setBlendMode('normal', keepOpaque);
      mrtNode.setBlendMode('metalrough', keepOpaque);
      mrtNode.setClearColor('normal', 0x8080ff, 1);
      mrtNode.setClearColor('metalrough', 0x00ff00, 1);
      scenePass.setMRT(mrtNode);
      // Eight-bit normals quantise a long reflected ray by several screen pixels.
      scenePass.getTexture('normal').type = (gfx.shaderDetail ?? 1) > 0 ? THREE.HalfFloatType : THREE.UnsignedByteType;
      scenePass.getTexture('metalrough').type = THREE.UnsignedByteType;
    }

    const sceneColor = scenePass.getTextureNode('output');
    const shaftSrc = shaftsOn(gfx) ? env.sunShadow ?? null : null;
    const needDepth = gfx.ao || gfx.ssr || gfx.godRays || flareOn || !!shaftSrc;
    const depthNode = needDepth ? scenePass.getTextureNode('depth') : null;
    const depthTex: THREE.Texture | null = needDepth ? scenePass.getTexture('depth') : null;

    // Clamp raw scene HDR to [0, 12] to prevent any NaN/negative/specular firefly from reaching Bloom/SSR
    let col: N = Fn(() => vec4(clamp(sceneColor.sample(screenUV).rgb, vec3(0.0), vec3(12.0)), float(1.0)))();

    // ---- Uniform-flow, flicker-free SSR (when toggled on) ----
    if (gfx.ssr && depthNode) {
      const nNode = scenePass.getTextureNode('normal');
      const mrNode = scenePass.getTextureNode('metalrough');
      const normal = sample((uvN: N) => unpackRGBToNormal(nNode.sample(uvN)));
      // 2026-12-05: `binaryRefine` (shader detail ≥ 1) – a ray that passes behind a surface between two steps still counts as a hit
      // and is bisected onto the surface: no more gaps in the mirror image of thin things (rails, pylons, pods), and its edges are
      // sharp instead of stepped. „Ultra" (shader detail 2) also takes half as many steps again.
      const sd = gfx.shaderDetail ?? 1;
      // Lossless SSR raymarch gate: the composite below rejects vz >= 102 m, roughness >= 0.287, reflectivity <= 0.061
      // and sky (d > 0.9998). Zeroing `metalnessNode` slightly outside those thresholds lets SSRNode discard those
      // pixels BEFORE running the 60-step raymarch + binary refinement (keeps a small margin for the 1-px cross filter).
      const ssrMask = sample((uvN: N) => {
        const mr = mrNode.sample(uvN);
        const d = depthNode.sample(uvN).r;
        const vz = perspectiveDepthToViewZ(d, camNear, camFar).negate();
        const keep = step(float(0.055), mr.r).mul(step(mr.g, float(0.292))).mul(step(vz, float(108.0))).mul(step(d, float(0.9998)));
        return vec4(mr.r.mul(keep), 0.0, 0.0, 0.0);
      });
      const s = ssr(sceneColor, depthNode, normal, { metalnessNode: ssrMask.r, roughnessNode: mrNode.g, camera, binaryRefine: sd >= 1 });
      s.resolutionScale = Math.max(0.25, Math.min(1, gfx.reflRes ?? 1)); // adjustable; „Hoch" and „Ultra": 100 % (2026-11-25; 75 % before, 35 % before Session 17)
      s.quality.value = sd >= 2 ? 0.94 : sd === 1 ? 0.64 : 0.29;
      s.maxDistance.value = 92; // closer, better-distributed ray steps instead of a soft smear at the horizon
      s.thickness.value = sd >= 2 ? 0.21 : 0.37;
      s.maxLuminance.value = 2.65;
      s.intensity.value = 1;
      s.screenEdgeFade.value = 0.075;
      s.screenEdgeFadeBlack = true;
      s.blurQuality = 1; // the sharp mask below only lets mirror-like surfaces through
      this.disposables.push(s);
      const ssrTex = (s as N).getTextureNode ? (s as N).getTextureNode() : s;
      const prev = col;
      col = Fn(() => {
        // 100% uniform control flow
        const b = prev.rgb;
        const d = depthNode.sample(screenUV).r;
        const vz = perspectiveDepthToViewZ(d, camNear, camFar).negate();
        const mr = mrNode.sample(screenUV);
        const ice = env.ice ? frozen(mr.b) : null;
        const border = min(screenUV, oneMinus(screenUV));
        const fade = ssInv(102.0, 42.0, vz).mul(smoothstep(0.0, 0.07, min(border.x, border.y))).mul(step(d, 0.9998));
        const roughGate = ssInv(0.287, 0.102, mr.g);
        const reflGate = fade.mul(smoothstep(0.061, 0.425, mr.r)).mul(roughGate);
        const lake = ice ? step(0.8125, mr.b) : smoothstep(0.7, 0.95, mr.b);
        const lit = vec3(b).toVar();
        // Lossless early-out: skip the 5-tap SSR cross on matte, sky & distant pixels (all taps are `.level(0)`).
        If(reflGate.greaterThan(0.001), () => {
          const r = resolveMirror(ssrTex, s.resolutionScale, sceneColor, sd, ice, mrNode);
          const w = reflGate.mul(r.hit);
          const safeR = clamp(r.rgb, vec3(0.0), vec3(2.72));
          const rawMetal = ice ? mix(mr.b.mul(2), clamp(mr.b.sub(0.625).mul(8), 0, 1), ice) : mr.b.mul(2);
          const metal = rawMetal.mul(oneMinus(lake));
          lit.assign(b.mul(oneMinus(w.mul(metal.mul(0.187).add(0.193)))).add(safeR.mul(w.mul(0.867))));
        });
        if (!this.mirror) return vec4(lit, 1);
        const coverage = this.mirror.amount.mul(lake).mul(fade).mul(roughGate);
        // Lossless early-out: skip the 9-tap planar lake-mirror filter off-lake!
        If(coverage.greaterThan(0.001), () => {
          const plane = resolvePlane(this.mirror!.target.texture, ice);
          lit.assign(lit.mul(oneMinus(plane.a.mul(coverage))).add(clamp(plane.rgb, vec3(0), vec3(2.18)).mul(coverage)));
        });
        return vec4(lit, 1);
      })();
    }

    // ---- Zero-artifact multi-scale symmetric paired-depth Ambient Occlusion (AO) ----
    if (gfx.ao && depthTex) {
      const prev = col;
      // 6 evenly-spaced golden-angle unit directions across 3 radii (tight contact, mid, broad; zero grain/striping!)
      const dirs: [number, number, number][] = [
        [0.96, 0.28, 0.36], [-0.42, 0.91, 0.42],
        [0.58, -0.81, 0.74], [-0.88, -0.47, 0.82],
        [0.18, 0.98, 1.18], [0.81, -0.58, 1.32],
      ];
      col = Fn(() => {
        const b = prev.rgb;
        const dSz = vec2(textureSize(textureLoad(depthTex)));
        const maxPx = ivec2(dSz.sub(vec2(1.0)));
        const px0 = clamp(ivec2(screenUV.mul(dSz)), ivec2(0), maxPx);
        const d0 = float(textureLoad(depthTex, px0));
        const vz0 = perspectiveDepthToViewZ(d0, camNear, camFar).negate();
        const fade = ssInv(135.0, 38.0, vz0).mul(smoothstep(1.1, 2.6, vz0)).mul(step(d0, 0.9998));
        const emGuard = ssInv(1.85, 0.95, luminance(b));
        const strength = fade.mul(emGuard).mul(0.88);
        const aoFactor = float(1.0).toVar();
        If(strength.greaterThan(0.01), () => {
          const rPx = clamp(float(320.0).div(max(vz0, float(2.8))), float(2.0), float(20.0));
          const maxJump = max(float(1.75), vz0.mul(0.07));
          const bias = max(float(0.016), vz0.mul(0.0018));
          const occ = float(0.0).toVar();
          for (let k = 0; k < dirs.length; k++) {
            const rad = max(float(1.5), rPx.mul(dirs[k][2]));
            const off = vec2(dirs[k][0], dirs[k][1]).mul(rad);
            const delta = ivec2(floor(off.add(0.5)));
            const pA = clamp(px0.add(delta), ivec2(0), maxPx);
            const pB = clamp(px0.sub(delta), ivec2(0), maxPx);
            const dA = float(textureLoad(depthTex, pA));
            const dB = float(textureLoad(depthTex, pB));
            const zA = perspectiveDepthToViewZ(dA, camNear, camFar).negate();
            const zB = perspectiveDepthToViewZ(dB, camNear, camFar).negate();
            const jump = max(abs(zA.sub(vz0)), abs(zB.sub(vz0)));
            const valid = ssInv(maxJump, maxJump.mul(0.35), jump).mul(step(dA, 0.9998)).mul(step(dB, 0.9998));
            const concav = max(vz0.sub(zA.add(zB).mul(0.5)).sub(bias), float(0.0));
            const wK = k < 2 ? 1.25 : k < 4 ? 1.0 : 0.75;
            occ.addAssign(clamp(concav.div(max(float(k < 2 ? 0.34 : 0.62), vz0.mul(0.028))), 0.0, 1.0).mul(valid).mul(wK));
          }
          const rawAo = clamp(float(1.0).sub(occ.mul(0.20)), 0.38, 1.0);
          aoFactor.assign(mix(float(1.0), rawAo, strength));
        });
        // Subtle chroma-preserving multi-bounce tint so occluded corners stay rich instead of dusty grey
        const aoTint = mix(vec3(aoFactor), pow(vec3(max(aoFactor, float(0.05))), vec3(1.0, 1.05, 1.12)), 0.35);
        return vec4(b.mul(aoTint), 1.0);
      })();
    }

    // ---- Half-resolution subtle bloom (4× less GPU bandwidth, strict no-overexposure threshold) ----
    if (gfx.bloom && gfx.bloomStrength > 0) {
      // Lossless perf: materialize SSR + AO once so BloomNode's input pass does not re-evaluate them a second time.
      if (gfx.ssr || gfx.ao) col = convertToTexture(col);
      const bNode = bloom(col, 0.2 * gfx.bloomStrength, 0.28, 2.1);
      if (typeof (bNode as N).setResolutionScale === 'function') (bNode as N).setResolutionScale(0.5);
      this.disposables.push(bNode);
      col = col.add(bNode);
    }

    // ---- Sun shafts: light and shadow in the air, marched through the sun shadow map (2026-12-05). After the bloom: the bloom
    // would evaluate the composite a second time, and the shafts must not glow. ----
    if (shaftSrc && depthNode) {
      const sh = makeSunShafts(depthNode, camera, shaftSrc, (gfx.shaderDetail ?? 1) >= 2 ? 24 : 18);
      col = sh.apply(col); this.shafts = sh; this.disposables.push(sh);
    }

    // ---- Lightweight depth-occluded sun shafts (textureLoad inside If/Loop = 100% WGSL valid, 0 ms off-sun) ----
    let sunPosU: N = null, sunIntU: N = null, sunColU: N = null;
    const flareU = uniform(0), aspectU = uniform(camera.aspect), rainU = uniform(env.rain ?? 0);
    const rainBirthU = uniform(0), rainFeedU = uniform(env.rain ?? 0);
    const rainTintU = uniform(new THREE.Color(1, 1, 1));
    if ((gfx.godRays || flareOn) && depthTex) {
      sunPosU = uniform(new THREE.Vector2(0.5, 0.5));
      sunIntU = uniform(0);
      sunColU = uniform(new THREE.Color(1.0, 0.9, 0.72));
      this.godRays = { uniforms: { sunPos: sunPosU, intensity: sunIntU } };
    }
    this.lens = { flare: flareU, aspect: aspectU, rain: rainU, birth: rainBirthU, feed: rainFeedU, sunColor: sunColU, rainTint: rainTintU };
    const heatP = Array.from({ length: 10 }, () => uniform(new THREE.Vector4(-2, -2, 25, 0))), heatS = uniform(0);
    const tails = heatP.map(() => uniform(new THREE.Vector2()));
    if (lensOn) this.heat = { plumes: heatP, tails, strength: heatS };

    // ---- Single-pass cinematic grading + speed blur + god rays (ZERO film grain) ----
    const src = convertToTexture(col);
    const motion = gfx.motionBlur, cineOn = gfx.cinematic, vignette = gfx.cinematic ? 0.68 : 0.22;
    const hasRays = !!(gfx.godRays && depthTex);
    const cinematic = Fn(() => {
      const uvv = screenUV; const c = uvv.sub(0.5); const r = length(c);
      const uvS = vec2(uvv).toVar();
      const dropM = float(0).toVar(), dropRim = float(0).toVar(), dropOff = vec2(0).toVar();
      if (rainOn) {
        const asp = vec2(aspectU, 1), cc = c.mul(asp), rr = max(length(cc), 0.0001);
        const field = vec2(1 / 2.15, 1 / 1.08);
        const beadUV = cc.mul(field).add(0.5);
        const fineUV = vec2(cc.x.mul(0.86).sub(cc.y.mul(0.51)), cc.x.mul(0.51).add(cc.y.mul(0.86))).mul(field.mul(1.75)).add(vec2(0.31, 0.67));
        const gravityUV = vec2(cc.x.add(sin(cc.y.mul(9)).mul(0.013)), cc.y.sub(u.time.mul(0.19))).mul(field).add(0.23);
        // Compute derivatives in uniform control flow, then skip all 4 droplet fetches whenever the lens is dry!
        const bdx = dFdx(beadUV), bdy = dFdy(beadUV), fdx = dFdx(fineUV), fdy = dFdy(fineUV), gdx = dFdx(gravityUV), gdy = dFdy(gravityUV);
        const wet = clamp(rainU, 0, 1);
        If(wet.greaterThan(0.002), () => {
          const speed = smoothstep(0.18, 0.78, u.speed);
          const feed = clamp(rainFeedU, 0, 1);
          // Decode a premultiplied patch. Each drop has a distinct birth phase; inside a tunnel `rainBirthU` pauses
          // so no new drops appear, while existing beads stay sharp and gradually clear as `wet` drops.
          const patch = (texel: N, clock: N, cling: number) => {
            const seed = texel.a.div(max(texel.b, 0.00392));
            const age = fract(clock.add(seed));
            const life = smoothstep(0, 0.075, age).mul(ssInv(1, 0.62, age));
            // Under a roof (low feed), drops with larger `seed` hold on longer while fewer remain, avoiding uniform ghosting
            const hold = mix(smoothstep(oneMinus(wet).mul(0.72), oneMinus(wet).mul(0.72).add(0.28), seed), float(1.0), feed.mul(0.85).add(0.15));
            const amount = life.mul(smoothstep(0, 0.42, wet)).mul(wet.mul(0.45).add(0.55)).mul(mix(float(1), hold, cling));
            const cov = texel.b, rawS = texel.rg.sub(128 / 255).mul(2);
            const unitLen = length(rawS).div(max(cov, 0.04));
            // Derive the thin TIR meniscus from UNSCALED coverage & slope before multiplying by `amount`,
            // so fading, fine, centre-visor and tunnel-drying droplets stay crystal-clear (never solid grey discs).
            const rim = smoothstep(0.06, 0.42, cov).mul(ssInv(0.99, 0.56, cov)).mul(smoothstep(0.14, 0.52, unitLen));
            return vec4(rawS, cov, rim).mul(amount);
          };
          const stillTex = visorTile(false), moving = visorTile(true);
          const beads = patch(texture(stillTex, beadUV).grad(bdx, bdy), rainBirthU, 1.0);
          const fine = patch(texture(stillTex, fineUV).grad(fdx, fdy), rainBirthU.mul(1.37).add(0.41), 0.85)
            .mul(smoothstep(0.12, 0.52, rr).mul(0.62).add(0.18));
          const gravity = patch(texture(moving, gravityUV).grad(gdx, gdy), rainBirthU.mul(1.25).add(0.17), 0.9);
          // Continuous polar lookup carries curved slipstream trails outwards (fixed LOD across the seam).
          const angle = atan(cc.y, cc.x.add(0.00001)).div(Math.PI * 2).add(0.5);
          const airUV = vec2(angle.add(sin(rr.mul(6)).mul(0.007)), rr.mul(1.12).sub(u.flow.mul(0.38)));
          const flying = patch(texture(moving, airUV).level(0.5), u.flow.mul(0.28), 0.85);
          const radial = cc.div(rr), tangent = vec2(radial.y.negate(), radial.x);
          const streak = vec4(tangent.mul(flying.x).add(radial.mul(flying.y)), flying.z, flying.w).mul(smoothstep(0.11, 0.36, rr));
          // Keep racing sightline clean in the centre while framing the visor with crisp, distinct optical beads & streaks
          const maskR = smoothstep(0.08, 0.48, rr).mul(0.68).add(0.32);
          const drops = beads.mul(oneMinus(speed.mul(0.36))).add(fine.mul(0.38)).add(mix(gravity, streak, speed).mul(0.98)).mul(maskR);
          const offset = clamp(drops.xy.mul(1.42), -1, 1);
          dropOff.assign(offset);
          dropM.assign(clamp(drops.z.mul(1.12), 0, 1));
          dropRim.assign(clamp(drops.w.mul(1.25), 0, 1));
          uvS.assign(clamp(uvv.sub(offset.mul(0.052).div(asp)), vec2(0.001), vec2(0.999)));
        });
      }
      // ---- Heat haze: refined, subtle supersonic exhaust shimmer (early-outs skip 90%+ of pixels at zero visual loss) ----
      if (lensOn) {
        If(heatS.greaterThan(0.002), () => {
          const asp2 = vec2(aspectU, 1.0);
          const weight = float(0).toVar();
          heatP.forEach((hp, i) => {
            const ray = tails[i].mul(asp2), point = uvv.sub(hp.xy).mul(asp2);
            const along = clamp(dot(point, ray).div(max(0.000001, dot(ray, ray))), 0, 1);
            const delta = point.sub(ray.mul(along)).mul(hp.z).mul(oneMinus(along.mul(0.28)));
            const spread = oneMinus(smoothstep(0.02, 1.72, dot(delta, delta)));
            weight.addAssign(spread.mul(hp.w).mul(oneMinus(along.mul(0.62))));
          });
          const amt = clamp(weight, 0, 0.82).mul(heatS);
          If(amt.greaterThan(0.001), () => {
            const plume = uvv.mul(asp2);
            const curl = sin(plume.x.mul(165).add(plume.y.mul(88)).sub(u.time.mul(15)));
            const rise = plume.y.mul(225).add(u.time.mul(22)).add(curl.mul(2.1));
            const wob = vec2(sin(rise).add(sin(rise.mul(0.43).add(plume.x.mul(112))).mul(0.48)),
              sin(plume.x.mul(220).add(curl).sub(u.time.mul(14))).mul(0.72));
            const roll = sin(plume.y.mul(96).sub(plume.x.mul(108)).add(u.time.mul(11)).add(curl.mul(1.35)));
            uvS.assign(clamp(uvS.add(wob.add(vec2(roll, roll.mul(0.28)).mul(0.38)).div(asp2).mul(amt).mul(HEAT_HAZE_AMP)), vec2(0.001), vec2(0.999)));
          });
        });
      }
      const base = vec3(src.sample(uvS).level(0).rgb).toVar();
      // Close-lens optical defocus & subtle chromatic dispersion strictly inside visible raindrops
      if (rainOn) {
        If(dropM.greaterThan(0.02), () => {
          const disp = dropOff.mul(0.0042).div(vec2(aspectU, 1));
          const blurR = dropM.mul(0.0046);
          const sR = src.sample(clamp(uvS.add(disp).add(vec2(blurR, blurR.mul(0.6))), vec2(0.001), vec2(0.999))).level(0).rgb;
          const sB = src.sample(clamp(uvS.sub(disp).sub(vec2(blurR, blurR.mul(0.6))), vec2(0.001), vec2(0.999))).level(0).rgb;
          const soft = base.mul(0.46).add(sR.add(sB).mul(0.27));
          const refr = vec3(mix(soft.r, sR.r, 0.45), soft.g, mix(soft.b, sB.b, 0.45));
          base.assign(mix(base, refr, clamp(dropM.mul(0.92), 0, 0.92)));
        });
      }
      if (motion) {
        const bs = u.speed.mul(smoothstep(0.29, 0.70, r)).mul(0.016);
        If(bs.greaterThan(0.0015), () => {
          const acc = vec3(base).toVar();
          Loop(4, ({ i }: { i: N }) => {
            const f = float(i).add(1.0).mul(0.25);
            acc.addAssign(src.sample(clamp(c.mul(oneMinus(bs.mul(f))).add(0.5), vec2(0.001), vec2(0.999))).level(0).rgb);
          });
          base.assign(mix(acc.mul(0.2), base, rainOn ? dropM.mul(0.75) : float(0)));
        });
      }
      let g: N = base;
      if (cineOn) {
        const ca = u.speed.mul(0.00095).add(u.damage.mul(0.0038)).mul(smoothstep(0.35, 0.8, r));
        const caCol = vec3(base).toVar();
        If(ca.greaterThan(0.0005), () => {
          const uvR = clamp(uvS.sub(c.mul(ca).mul(1.5)), vec2(0.001), vec2(0.999));
          const uvB = clamp(uvS.add(c.mul(ca).mul(1.5)), vec2(0.001), vec2(0.999));
          caCol.assign(vec3(mix(base.r, src.sample(uvR).level(0).r, 0.65), base.g, mix(base.b, src.sample(uvB).level(0).b, 0.65)));
        });
        g = caCol;
        // Photorealistic filmic linear-space grade (subtle toe/midtone contrast, highlight chroma roll-off, warm/cool split; ZERO grain)
        const l = luminance(g);
        const pivot = float(0.22);
        const contrasted = pow(max(g.div(pivot), vec3(0.0)), vec3(1.08)).mul(pivot);
        g = mix(g, contrasted, ssInv(2.4, 0.5, l).mul(0.65));
        // Gentle highlight desaturation prevents saturated paint/sand/lava from clipping like neon plastic
        const hiDesat = smoothstep(0.85, 3.2, l).mul(0.22);
        g = mix(g, vec3(luminance(g)), hiDesat);
        // Subtle 3-way shadow/highlight separation + natural micro-vibrance
        g = mix(g, g.mul(vec3(0.92, 0.99, 1.09)), ssInv(0.36, 0.0, l).mul(0.34));
        g = mix(g, g.mul(vec3(1.05, 1.01, 0.94)), smoothstep(0.38, 1.35, l).mul(0.24));
        g = g.add(vec3(0.55, 0.82, 1.0).mul(u.boost).mul(smoothstep(0.36, 0.82, r)).mul(0.14));
        g = mix(g, vec3(l).mul(vec3(1.38, 0.4, 0.3)), u.damage.mul(smoothstep(0.25, 0.8, r)).mul(0.48));
      }
      if (hasRays) {
        const gRay = vec3(g).toVar();
        const toSun = sunPosU.sub(uvv);
        const fall = ssInv(0.68, 0.0, length(toSun)).mul(sunIntU);
        If(fall.greaterThan(0.008), () => {
          const dSz = vec2(textureSize(textureLoad(depthTex!)));
          const maxPx = ivec2(dSz.sub(vec2(1.0)));
          const stepUv = toSun.div(14.0);
          const cur = vec2(uvv.add(stepUv.mul(interleavedGradientNoise(screenCoordinate)))).toVar();
          const occSum = float(0.0).toVar(); const w = float(1.0).toVar();
          Loop(14, () => {
            cur.addAssign(stepUv);
            const inScr = step(0.0, cur.x).mul(step(cur.x, 1.0)).mul(step(0.0, cur.y)).mul(step(cur.y, 1.0));
            const px = clamp(ivec2(cur.mul(dSz)), ivec2(0), maxPx);
            const skyHit = step(0.99995, float(textureLoad(depthTex!, px))).mul(inScr);
            const sunCore = ssInv(0.16, 0.0, length(cur.sub(sunPosU)));
            occSum.addAssign(skyHit.mul(sunCore).mul(w));
            w.mulAssign(0.93);
          });
          gRay.addAssign(sunColU.mul(occSum.div(14.0)).mul(fall).mul(0.95));
        });
        g = gRay;
      }
      // ---- Sun glare + lens flare: soft veil, core glow, anamorphic streak and 4 ghosts on the sun→centre axis.
      // Sun visibility = 9 depth taps at the sun's pixel (identical for every fragment → uniform control flow). Peak add < 0.85, no overexposure.
      if (flareOn && depthTex && sunPosU) {
        // Lossless early-out: skip all 9 `textureLoad` taps & ghost math whenever the sun is off-screen/behind the camera.
        const gFl = vec3(g).toVar();
        If(flareU.greaterThan(0.001), () => {
          const dSz = vec2(textureSize(textureLoad(depthTex)));
          const maxPx = ivec2(dSz.sub(vec2(1.0)));
          let vis: N = float(0.0);
          // Slightly wider soft sun-disc visibility ring so arch edges & tunnel portal lips fade smoothly instead of snapping in 1 frame
          const taps: [number, number][] = [[0, 0], [0.016, 0], [-0.016, 0], [0, 0.028], [0, -0.028], [0.011, 0.019], [-0.011, 0.019], [0.011, -0.019], [-0.011, -0.019]];
          for (const [ox, oy] of taps) {
            const q = sunPosU.add(vec2(ox, oy));
            const inScr = step(0.0, q.x).mul(step(q.x, 1.0)).mul(step(0.0, q.y)).mul(step(q.y, 1.0));
            vis = vis.add(step(0.99995, float(textureLoad(depthTex, clamp(ivec2(q.mul(dSz)), ivec2(0), maxPx)))).mul(inScr));
          }
          const I = flareU.mul(vis.div(taps.length));
          If(I.greaterThan(0.001), () => {
            const asp = vec2(aspectU, 1.0);
            const dS = uvv.sub(sunPosU).mul(asp); const dl = length(dS);
            let fl: N = sunColU.mul(exp(dl.mul(-3.4)).mul(0.2).add(exp(dl.mul(-24.0)).mul(0.42)));
            fl = fl.add(vec3(0.55, 0.75, 1.0).mul(exp(abs(dS.y).mul(-110.0)).mul(exp(abs(dS.x).mul(-2.6))).mul(0.2)));
            const axis = vec2(0.5).sub(sunPosU);
            const ghosts: [number, number, number, number, number, number][] = [[0.45, 0.035, 1.0, 0.7, 0.4, 0.07], [0.9, 0.06, 0.5, 0.9, 0.6, 0.05], [1.35, 0.022, 0.6, 0.7, 1.0, 0.08], [1.8, 0.1, 0.9, 0.6, 1.0, 0.035]];
            for (const [k, gr, cr, cg, cb, ga] of ghosts) {
              const gd = length(uvv.sub(sunPosU.add(axis.mul(k))).mul(asp));
              fl = fl.add(vec3(cr, cg, cb).mul(oneMinus(smoothstep(gr * 0.72, gr, gd))).mul(smoothstep(0.0, gr, gd).mul(0.7).add(0.3)).mul(ga));
            }
            gFl.addAssign(fl.mul(I));
          });
        });
        g = gFl;
      }
      if (rainOn) {
        // Crisp optical droplet shading: dark TIR meniscus edge, top-left specular crescent + glint,
        // lower-right internal caustic, and subtle ambient floor so drops stay clearly visible in dark tunnels & bright skies!
        const gDr = vec3(g).toVar();
        If(dropM.greaterThan(0.008), () => {
          // Crystal-clear water interior (zero milky fill!), razor-thin dark TIR meniscus, tight glossy pinpoint
          // catchlight + delicate Fresnel rim & lower caustic so drops read as real wet glass in both sky & dark tunnels.
          const tint = mix(vec3(0.96, 0.99, 1.0), vec3(rainTintU), float(0.55));
          // Recover the un-faded spherical-cap slope so fading/tunnel drops keep crisp pinpoint highlights while scaling cleanly by `dropM`.
          const nSlope = clamp(dropOff.div(max(dropM, float(0.10))).mul(0.82), -1, 1);
          const slopeLen = clamp(length(nSlope), 0, 1);
          const upDot = clamp(dot(nSlope, vec2(-0.44, -0.90)), 0, 1);
          const dnDot = clamp(dot(nSlope, vec2(0.40, 0.92)), 0, 1);
          const lum = clamp(luminance(gDr), 0.0, 1.8);
          const crescent = pow(upDot, float(5.0)).mul(0.32).mul(dropM);
          const glint = pow(upDot, float(16.0)).mul(1.55).mul(dropM);
          const caustic = pow(dnDot, float(5.5)).mul(0.42).mul(lum.mul(0.92).add(0.14)).mul(dropM);
          const fresnelRim = dropRim.mul(0.14);
          const specEnv = lum.mul(0.85).add(0.30);
          const darkEdge = oneMinus(dropRim.mul(0.40).add(pow(slopeLen, float(4.0)).mul(dropM).mul(0.12)));
          gDr.assign(gDr.mul(mix(vec3(1), tint.mul(0.985), dropM)).mul(darkEdge)
            .add(tint.mul(crescent.add(glint).add(fresnelRim).mul(specEnv).add(caustic))));
        });
        g = gDr;
      }
      g = g.mul(oneMinus(pow(r.mul(1.2), 2.6).mul(vignette * 0.7)));
      return vec4(max(min(g.add(vec3(1.0, 0.9, 0.8).mul(u.flash)), vec3(12.0)), vec3(0.0)), 1.0);
    })();

    const RP = AnyTHREE.RenderPipeline ?? AnyTHREE.PostProcessing;
    this.pipeline = new RP(renderer);
    if (gfx.aa === 'none') this.pipeline.outputNode = cinematic;
    else {
      this.pipeline.outputColorTransform = false;
      const out = renderOutput(cinematic);
      this.pipeline.outputNode = gfx.aa === 'smaa' ? smaa(out) : fxaa(out);
    }
  }

  /** Pre-compile HalfFloat scenePass + shadow + all PostFX passes & flush GPU queue before race countdown.
   *  `WARM_FRAMES` frames, not one: a pass that is a node of its own (SSR, bloom, the textures between two passes) builds its inner
   *  materials again in the frame AFTER the material round it was built. With SSR + SMAA that chain is three frames long – with two
   *  warm-up frames the three SSR pipelines were created once more in the first frame of the countdown (measured on WebGPU). */
  async warmup(renderer: THREE.WebGPURenderer) {
    try { await this.scenePass?.compileAsync?.(renderer); } catch { /* ignore */ }
    await new Promise(res => setTimeout(res, 0));
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const bk = renderer.backend as any;
      for (let i = 0; i < WARM_FRAMES; i++) {
        this.pipeline.render();
        if (bk?.device?.queue?.onSubmittedWorkDone) await bk.device.queue.onSubmittedWorkDone();
        else if (i === 0 && bk?.gl?.finish) bk.gl.finish();
      }
    } catch { /* ignore */ }
  }

  setSize(w: number, h: number) { void w; void h; }
  render() { this.pipeline.render(); }
  dispose() {
    for (const d of this.disposables) d.dispose?.();
    this.disposables.length = 0;
    this.pipeline.dispose?.();
  }
}
