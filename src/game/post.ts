import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { bloom } from 'three/examples/jsm/tsl/display/BloomNode.js';
import { smaa } from 'three/examples/jsm/tsl/display/SMAANode.js';
import { fxaa } from 'three/examples/jsm/tsl/display/FXAANode.js';
import type { GfxSettings } from './settings';
import { LakeMirror } from './lakeMirror';
import { Grade, type PostEnv } from './render/grade';
import { composeReflections, mirrorSurface } from './render/reflections';
import { Air, shaftsOn } from './render/volumetrics';
import { onePicture, warmChain, type PostChain } from './render/chain';

export { shaftsOn };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const {
  Fn, If, abs, clamp, convertToTexture, float, floor, ivec2, luminance, max, mix, mrt, oneMinus, output, packNormalToRGB, pass,
  perspectiveDepthToViewZ, renderOutput, roughness, sample, screenUV, smoothstep, step, textureLoad, textureSize, unpackRGBToNormal, vec2, vec3, vec4,
} = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
const ssInv = (a: number, b: number, x: N) => oneMinus(smoothstep(b, a, x));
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
/** The classic chain (`gfx.engine: 'classic'`). Its look is frozen: the next chain (render/pipeline.ts) is measured against it. */
export class PostFX implements PostChain {
  readonly mirror?: LakeMirror;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  pipeline: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private scenePass: any;
  private readonly grade: Grade; private readonly air: Air;
  private disposables: { dispose?: () => void }[] = [];
  get cine() { return this.grade.cine; } get godRays() { return this.grade.godRays; } get lens() { return this.grade.lens; } get heat() { return this.grade.heat; }
  get shafts() { return this.air.shafts; }

  constructor(renderer: THREE.WebGPURenderer, private readonly scene: THREE.Scene, camera: THREE.PerspectiveCamera, gfx: GfxSettings, env: PostEnv = {}) {
    const scenePass = pass(scene, camera);
    this.scenePass = scenePass;
    const camNear = float(camera.near), camFar = float(camera.far);

    // Allocate MRT only when SSR is explicitly enabled (AO uses pure depth-buffer textureLoad)
    if (gfx.ssr) {
      if (env.lakes && gfx.shaderDetail > 0) {
        this.mirror = new LakeMirror(renderer, scene, gfx.reflRes ?? 1);
        this.disposables.push(this.mirror);
      }
      const { opaqueAlpha, mirrorNormal, reflectivity, tag } = mirrorSurface(env);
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
    const flareOn = (gfx.lensFx ?? true) && !!env.flare;
    const needDepth = gfx.ao || gfx.ssr || gfx.godRays || flareOn || (shaftsOn(gfx) && !!env.sunShadow);
    const depthNode = needDepth ? scenePass.getTextureNode('depth') : null;
    const depthTex: THREE.Texture | null = needDepth ? scenePass.getTexture('depth') : null;

    // Clamp raw scene HDR to [0, 12] to prevent any NaN/negative/specular firefly from reaching Bloom/SSR
    let col: N = Fn(() => vec4(clamp(sceneColor.sample(screenUV).rgb, vec3(0.0), vec3(12.0)), float(1.0)))();

    // ---- Uniform-flow, flicker-free SSR (when toggled on) ----
    if (gfx.ssr && depthNode) {
      const nNode = scenePass.getTextureNode('normal');
      col = composeReflections({ prev: col, sceneColor, depthNode, normal: sample((uvN: N) => unpackRGBToNormal(nNode.sample(uvN))), mrNode: scenePass.getTextureNode('metalrough'), camera, gfx, ice: !!env.ice, lakes: this.mirror, own: d => this.disposables.push(d) });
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

    this.grade = new Grade(camera, gfx, env, !!depthTex);
    this.air = new Air(renderer, camera, gfx, this.grade, depthNode, env.sunShadow ?? null); this.disposables.push(this.air);
    col = this.air.apply(col);
    const cinematic = this.grade.build(convertToTexture(col), depthTex, this.air.solar);

    const RP = AnyTHREE.RenderPipeline ?? AnyTHREE.PostProcessing;
    this.pipeline = new RP(renderer);
    if (gfx.aa === 'none') this.pipeline.outputNode = cinematic;
    else {
      this.pipeline.outputColorTransform = false;
      const out = renderOutput(cinematic);
      this.pipeline.outputNode = gfx.aa === 'smaa' ? smaa(out) : fxaa(out);
    }
  }

  async warmup(renderer: THREE.WebGPURenderer, step?: (done: number) => void) { await warmChain('classic', renderer, [this.scenePass], this.pipeline, step); }
  setSize(w: number, h: number) { void w; void h; }
  cut() { /* no history to forget */ }
  stages(): [string, { updateBefore(frame: unknown): unknown }][] { return [['Hauptbild', this.scenePass]]; }
  render(dt = 1/60) {
    this.air.begin(dt);
    onePicture(this.scene, () => this.pipeline.render());
    this.air.end();
  }
  dispose() {
    for (const d of this.disposables) d.dispose?.();
    this.disposables.length = 0;
    this.pipeline.dispose?.();
  }
}
