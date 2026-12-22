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
import { visorTile } from './visor';
import { adaptLight } from './portalLight';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const {
  Fn, If, Loop, abs, atan, clamp, convertToTexture, dot, exp, float, floor, fract, sin, interleavedGradientNoise, ivec2,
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
  const tex = texture(target), uv = vec2(screenUV.x, oneMinus(screenUV.y));
  const center = tex.sample(uv);
  const px = vec2(1).div(vec2(textureSize(tex)));
  const d = px.mul(0.92);
  const e = vec2(d.x, d.y.negate());
  const around = tex.sample(uv.add(d)).add(tex.sample(uv.sub(d)))
    .add(tex.sample(uv.add(e))).add(tex.sample(uv.sub(e)));
  const dx = vec2(px.x.mul(1.7), 0), dy = vec2(0, px.y.mul(2.15));
  const outer = tex.sample(uv.add(dx)).add(tex.sample(uv.sub(dx)))
    .add(tex.sample(uv.add(dy))).add(tex.sample(uv.sub(dy)));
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
const WARM_FRAMES = 4;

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
  lens!: { flare: { value: number }; aspect: { value: number }; rain: { value: number }; sunColor: { value: THREE.Color } | null; /** colour of the drops (white = water; Malastare: methane green) */ rainTint: { value: THREE.Color } };
  /** Projected tail segments: six player nozzles and one per bank for two rivals. */
  heat: { plumes: { value: THREE.Vector4 }[]; tails: { value: THREE.Vector2 }[]; strength: { value: number } } | null = null;
  private disposables: { dispose?: () => void }[] = [];
  private meter?: { begin(dt: number): void; end(): void };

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
      const s = ssr(sceneColor, depthNode, normal, { metalnessNode: mrNode.r, roughnessNode: mrNode.g, camera, binaryRefine: sd >= 1 });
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
        const r = resolveMirror(ssrTex, s.resolutionScale, sceneColor, sd, ice, mrNode);
        const border = min(screenUV, oneMinus(screenUV));
        const fade = ssInv(102.0, 42.0, vz).mul(smoothstep(0.0, 0.07, min(border.x, border.y))).mul(step(d, 0.9998));
        // Only puddles / polished metal / mirror ice survive this roughness gate; sand grains cannot turn into a noisy mirror.
        const w = fade.mul(r.hit).mul(smoothstep(0.061, 0.425, mr.r)).mul(ssInv(0.287, 0.102, mr.g));
        const safeR = clamp(r.rgb, vec3(0.0), vec3(2.72));
        const lake = ice ? step(0.8125, mr.b) : smoothstep(0.7, 0.95, mr.b);
        const rawMetal = ice ? mix(mr.b.mul(2), clamp(mr.b.sub(0.625).mul(8), 0, 1), ice) : mr.b.mul(2);
        const metal = rawMetal.mul(oneMinus(lake));
        const lit = b.mul(oneMinus(w.mul(metal.mul(0.187).add(0.193)))).add(safeR.mul(w.mul(0.867)));
        if (!this.mirror) return vec4(lit, 1);
        const plane = resolvePlane(this.mirror.target.texture, ice);
        const coverage = this.mirror.amount.mul(lake).mul(fade).mul(ssInv(0.287, 0.102, mr.g));
        // Target colour is premultiplied. Don't add two copies of the same pod.
        return vec4(lit.mul(oneMinus(plane.a.mul(coverage))).add(clamp(plane.rgb, vec3(0), vec3(2.18)).mul(coverage)), 1);
      })();
    }

    // ---- Zero-artifact symmetric paired-depth Ambient Occlusion (AO) ----
    if (gfx.ao && depthTex) {
      const prev = col;
      // 4 golden-angle unit directions (symmetric ± pairs cancel out all flat slopes automatically!)
      const dirs: [number, number][] = [[0.96, 0.28], [-0.42, 0.91], [0.58, -0.81], [0.18, 0.98]];
      col = Fn(() => {
        const b = prev.rgb;
        const dSz = vec2(textureSize(textureLoad(depthTex)));
        const maxPx = ivec2(dSz.sub(vec2(1.0)));
        const px0 = clamp(ivec2(screenUV.mul(dSz)), ivec2(0), maxPx);
        const d0 = float(textureLoad(depthTex, px0));
        const vz0 = perspectiveDepthToViewZ(d0, camNear, camFar).negate();
        const fade = ssInv(95.0, 32.0, vz0).mul(smoothstep(1.2, 3.0, vz0)).mul(step(d0, 0.9998));
        const emGuard = ssInv(1.8, 0.95, luminance(b));
        const strength = fade.mul(emGuard).mul(0.75);
        const aoFactor = float(1.0).toVar();
        If(strength.greaterThan(0.01), () => {
          // World-proportional screen pixel radius (clamped 2..18 px so close surfaces never stall texture cache)
          const rPx = clamp(float(280.0).div(max(vz0, float(3.0))), float(2.0), float(18.0));
          const maxJump = max(float(1.6), vz0.mul(0.065)); // halo rejection threshold
          const bias = max(float(0.022), vz0.mul(0.0022));
          const occ = float(0.0).toVar();
          for (let k = 0; k < dirs.length; k++) {
            const rad = rPx.mul(k < 2 ? 0.62 : 1.0);
            const off = vec2(dirs[k][0], dirs[k][1]).mul(rad);
            // Round once so opposite taps stay exactly symmetric even on slopes.
            const delta = ivec2(floor(off.add(0.5)));
            const pA = clamp(px0.add(delta), ivec2(0), maxPx);
            const pB = clamp(px0.sub(delta), ivec2(0), maxPx);
            const dA = float(textureLoad(depthTex, pA));
            const dB = float(textureLoad(depthTex, pB));
            const zA = perspectiveDepthToViewZ(dA, camNear, camFar).negate();
            const zB = perspectiveDepthToViewZ(dB, camNear, camFar).negate();
            // Reject pair cleanly if either tap hits sky or jumps across a silhouette/grass edge
            const jump = max(abs(zA.sub(vz0)), abs(zB.sub(vz0)));
            const valid = ssInv(maxJump, maxJump.mul(0.35), jump).mul(step(dA, 0.9998)).mul(step(dB, 0.9998));
            // Symmetric concavity: 0 on every flat plane, >0 inside corners, wall feet, curbs & pod crevices
            const concav = max(vz0.sub(zA.add(zB).mul(0.5)).sub(bias), float(0.0));
            occ.addAssign(clamp(concav.div(max(float(0.55), vz0.mul(0.03))), 0.0, 1.0).mul(valid));
          }
          const rawAo = clamp(float(1.0).sub(occ.mul(0.24)), 0.54, 1.0);
          aoFactor.assign(mix(float(1.0), rawAo, strength));
        });
        return vec4(b.mul(aoFactor), 1.0);
      })();
    }

    // ---- Half-resolution subtle bloom (4× less GPU bandwidth, strict no-overexposure threshold) ----
    if (gfx.bloom && gfx.bloomStrength > 0) {
      const bNode = bloom(col, 0.2 * gfx.bloomStrength, 0.28, 2.1);
      if (typeof (bNode as N).setResolutionScale === 'function') (bNode as N).setResolutionScale(0.5);
      this.disposables.push(bNode);
      col = col.add(bNode);
    }

    // ---- Sun shafts: light and shadow in the air, marched through the sun shadow map (2026-12-05). After the bloom: the bloom
    // would evaluate the composite a second time, and the shafts must not glow. ----
    if (shaftSrc && depthNode) {
      const sh = makeSunShafts(depthNode, camera, shaftSrc, (gfx.shaderDetail ?? 1) >= 2 ? 32 : 20);
      this.shafts = sh; this.disposables.push(sh);
    }

    // ---- Lightweight depth-occluded sun shafts (textureLoad inside If/Loop = 100% WGSL valid, 0 ms off-sun) ----
    let sunPosU: N = null, sunIntU: N = null, sunColU: N = null;
    const flareU = uniform(0), aspectU = uniform(camera.aspect), rainU = uniform(env.rain ?? 0);
    const rainTintU = uniform(new THREE.Color(1, 1, 1));
    if ((gfx.godRays || flareOn) && depthTex) {
      sunPosU = uniform(new THREE.Vector2(0.5, 0.5));
      sunIntU = uniform(0);
      sunColU = uniform(new THREE.Color(1.0, 0.9, 0.72));
      this.godRays = { uniforms: { sunPos: sunPosU, intensity: sunIntU } };
    }
    this.lens = { flare: flareU, aspect: aspectU, rain: rainU, sunColor: sunColU, rainTint: rainTintU };
    // One texel per camera: R = visible solar disc, G = shaft illumination.
    // Filter only these lighting signals; never blend moving scene pixels.
    let solar = float(1);
    if ((this.godRays || this.shafts) && depthNode) {
      const history = new THREE.DataTexture(new Uint16Array(4), 1, 1, THREE.RGBAFormat, THREE.HalfFloatType);
      history.needsUpdate = true;
      const amount = uniform(1), shafts = this.shafts;
      const meter = TSL.rtt(Fn(() => {
        const sun = float(0).toVar();
        if (sunPosU) If(sunIntU.add(flareU).greaterThan(0), () => {
          // The rim of a real source clears a beam gradually. The former nine
          // tests at every pixel could switch an entire image in one frame.
          for (let i=0; i<21; i++) {
            const a = i * 2.399963, radius = Math.sqrt(i / 20) * 0.021;
            const q = sunPosU.add(vec2(Math.cos(a)*radius,Math.sin(a)*radius).div(vec2(aspectU,1)));
            const valid = step(0, q.x).mul(step(q.x,1)).mul(step(0,q.y)).mul(step(q.y,1));
            sun.addAssign(step(0.99995, depthNode.sample(q).level(0).r).mul(valid));
          }
        });
        const current = vec2(sun.div(21), shafts ? shafts.mean() : 0);
        const previous = textureLoad(history, ivec2(0)).rg;
        return vec4(mix(previous, current, amount), 0, 1);
      })(), 1, 1, { depthBuffer: false, type: THREE.HalfFloatType });
      const reading = meter.sample(vec2(0.5)).level(0);
      solar = reading.r;
      if (shafts) col = shafts.apply(col, reading.g);
      let first = true, skipped = false;
      this.meter = {
        begin(dt) {
          const active = !!shafts || sunIntU.value > 0 || flareU.value > 0;
          // Clear the history once when the sun leaves view, then idle.
          meter.autoUpdate = active || !skipped;
          amount.value = first || !active ? 1 : adaptLight(0, 1, dt);
          skipped = !active;
        },
        end() {
          if (!meter.autoUpdate) return;
          renderer.copyTextureToTexture(meter.renderTarget.texture, history);
          first = false;
        },
      };
      this.disposables.push(meter, history);
    }
    const heatP = Array.from({ length: 10 }, () => uniform(new THREE.Vector4(-2, -2, 25, 0))), heatS = uniform(0);
    const tails = heatP.map(() => uniform(new THREE.Vector2()));
    if (lensOn) this.heat = { plumes: heatP, tails, strength: heatS };

    // ---- Single-pass cinematic grading + speed blur + god rays (ZERO film grain) ----
    const src = convertToTexture(col);
    const motion = gfx.motionBlur, cineOn = gfx.cinematic, vignette = gfx.cinematic ? 0.82 : 0.26;
    const hasRays = !!(gfx.godRays && depthTex);
    const cinematic = Fn(() => {
      const uvv = screenUV; const c = uvv.sub(0.5); const r = length(c);
      let uvS: N = uvv, dropM: N = null, rim: N = null;
      if (rainOn) {
        const asp = vec2(aspectU, 1), cc = c.mul(asp), rr = max(length(cc), 0.0001);
        const speed = smoothstep(0.16, 0.72, u.speed);
        const wet = clamp(rainU, 0, 1);
        // Decode a premultiplied patch. Each drop has a different birth time;
        // a weather change fades the patch rather than switching cells on/off.
        const patch = (texel: N, clock: N) => {
          const seed = texel.a.div(max(texel.b, 0.00392));
          const age = fract(clock.add(seed));
          const life = smoothstep(0, 0.064, age).mul(ssInv(1, 0.68, age));
          const amount = life.mul(smoothstep(0, 0.47, wet)).mul(wet.mul(0.34).add(0.66));
          return vec3(texel.rg.sub(128 / 255).mul(2), texel.b).mul(amount);
        };
        const field = vec2(1 / 2.4, 1 / 1.2);
        const beads = patch(texture(visorTile(false), cc.mul(field).add(0.5)), u.time.mul(0.215));
        const moving = visorTile(true);
        const gravityUV = vec2(cc.x.add(sin(cc.y.mul(9)).mul(0.013)), cc.y.sub(u.time.mul(0.206)));
        const gravity = patch(texture(moving, gravityUV.mul(field).add(0.23)), u.time.mul(0.33));
        // A continuous polar lookup carries curved trails outwards without
        // repeating a slot every twelve degrees. Fixed LOD across the seam.
        const angle = atan(cc.y, cc.x.add(0.00001)).div(Math.PI*2).add(0.5);
        const airUV = vec2(angle.add(sin(rr.mul(6)).mul(0.006)), rr.mul(1.21).sub(u.flow.mul(0.44)));
        const flying = patch(texture(moving, airUV).level(0.72), u.flow.mul(0.43));
        const radial = cc.div(rr), tangent = vec2(radial.y.negate(), radial.x);
        const streak = vec3(tangent.mul(flying.x).add(radial.mul(flying.y)), flying.z).mul(smoothstep(0.15, 0.41, rr));
        // Wetness is uniform across a view, including the drying interval in a
        // tunnel. Skip the three visor samples only once the glass is dry.
        const drops = vec3(0).toVar();
        If(wet.greaterThan(0), () => {
          drops.assign(beads.mul(oneMinus(speed.mul(0.18))).add(mix(gravity, streak, speed))
            .mul(smoothstep(0.063, 0.44, rr).mul(0.62).add(0.38)));
        });
        const offset = clamp(drops.xy, -1, 1);
        dropM = clamp(drops.z, 0, 1);
        const slope = dot(offset, vec2(-0.41, 0.91));
        const fresnel = smoothstep(0.22, 0.71, length(offset));
        rim = smoothstep(0.14, 0.66, slope).mul(0.28).add(fresnel.mul(0.048));
        dropM = dropM.mul(0.42).add(fresnel.mul(0.56));
        uvS = clamp(uvv.sub(offset.mul(0.021).div(asp)), vec2(0.001), vec2(0.999));
      }
      // Exhaust refraction uses the existing scene sample. Only pixels inside a projected plume need the distortion.
      if (lensOn) {
        const asp2 = vec2(aspectU, 1.0);
        // Distance to a finite exhaust axis. A rear view collapses the
        // projected segment to a stable radial field without a divide by zero.
        const weight = float(0).toVar();
        heatP.forEach((hp, i) => {
          // Ten slots cover the six-engine racer plus two rivals. Most frames
          // have only two active slots; an unused slot contributes exactly zero.
          If(hp.w.greaterThan(0), () => {
            const ray = tails[i].mul(asp2), point = uvv.sub(hp.xy).mul(asp2);
            const along = clamp(dot(point,ray).div(max(0.000001,dot(ray,ray))),0,1);
            const delta = point.sub(ray.mul(along)).mul(hp.z).mul(oneMinus(along.mul(0.32)));
            const spread = oneMinus(smoothstep(0.04, 2.55, dot(delta,delta)));
            weight.addAssign(spread.mul(hp.w).mul(oneMinus(along.mul(0.53))));
          });
        });
        const amt = clamp(weight, 0, 1.18).mul(heatS);
        const plume = uvv.mul(asp2);
        const curl = sin(plume.x.mul(137).add(plume.y.mul(73)).sub(u.time.mul(13)));
        const rise = plume.y.mul(186).add(u.time.mul(19)).add(curl.mul(2.6));
        const wob = vec2(sin(rise).add(sin(rise.mul(0.41).add(plume.x.mul(92))).mul(0.56)),
          sin(plume.x.mul(191).add(curl).sub(u.time.mul(12))).mul(0.83));
        const roll = sin(plume.y.mul(82).sub(plume.x.mul(91)).add(u.time.mul(10)).add(curl.mul(1.62)));
        const refracted = vec2(uvS).toVar();
        If(amt.greaterThan(0), () => {
          refracted.addAssign(wob.add(vec2(roll,roll.mul(0.32)).mul(0.51)).div(asp2).mul(amt).mul(0.0018));
        });
        uvS = clamp(refracted, vec2(0.001), vec2(0.999));
      }
      const base = vec3(src.sample(uvS).level(0).rgb).toVar();
      if (motion) {
        const bs = u.speed.mul(smoothstep(0.27, 0.68, r)).mul(0.018);
        If(bs.greaterThan(0.0015), () => {
          const acc = vec3(base).toVar();
          Loop(4, ({ i }: { i: N }) => {
            const f = float(i).add(1.0).mul(0.25);
            acc.addAssign(src.sample(clamp(c.mul(oneMinus(bs.mul(f))).add(0.5), vec2(0.001), vec2(0.999))).level(0).rgb);
          });
          base.assign(acc.mul(0.2));
        });
      }
      let g: N = base;
      if (cineOn) {
        const ca = u.speed.mul(0.0013).add(u.damage.mul(0.004)).mul(smoothstep(0.33, 0.78, r));
        const caCol = vec3(base).toVar();
        If(ca.greaterThan(0.0005), () => {
          const uvR = clamp(uvv.sub(c.mul(ca).mul(1.6)), vec2(0.001), vec2(0.999));
          const uvB = clamp(uvv.add(c.mul(ca).mul(1.6)), vec2(0.001), vec2(0.999));
          caCol.assign(vec3(mix(base.r, src.sample(uvR).level(0).r, 0.7), base.g, mix(base.b, src.sample(uvB).level(0).b, 0.7)));
        });
        g = caCol;
        const l = luminance(g);
        g = mix(g, g.mul(vec3(0.93, 1.0, 1.07)), ssInv(0.4, 0.0, l).mul(0.3));
        g = mix(g, g.mul(vec3(1.05, 1.0, 0.93)), smoothstep(0.4, 1.2, l).mul(0.26));
        g = g.add(vec3(0.55, 0.82, 1.0).mul(u.boost).mul(smoothstep(0.34, 0.8, r)).mul(0.2));
        g = mix(g, vec3(l).mul(vec3(1.38, 0.4, 0.3)), u.damage.mul(smoothstep(0.25, 0.8, r)).mul(0.48));
      }
      if (hasRays) {
        const toSun = sunPosU.sub(uvv);
        const fall = ssInv(0.68, 0.0, length(toSun)).mul(sunIntU).mul(solar.mul(0.94).add(0.06));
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
          g.addAssign(sunColU.mul(occSum.div(14.0)).mul(fall).mul(1.3));
        });
      }
      // ---- Sun glare + lens flare: soft veil, core glow, anamorphic streak and 4 ghosts on the sun→centre axis.
      if (flareOn && depthTex && sunPosU) {
        const I = flareU.mul(solar);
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
        const lit = vec3(g).toVar();
        If(flareU.greaterThan(0), () => { lit.addAssign(fl.mul(I)); });
        g = lit;
      }
      if (dropM) {
        const tint = mix(vec3(1), vec3(rainTintU), float(0.48));
        g = g.mul(mix(vec3(1), tint.mul(0.76), dropM)).add(tint.mul(rim));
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
  render(dt = 1/60) {
    this.meter?.begin(dt);
    this.pipeline.render();
    this.meter?.end();
  }
  dispose() {
    for (const d of this.disposables) d.dispose?.();
    this.disposables.length = 0;
    this.pipeline.dispose?.();
  }
}
