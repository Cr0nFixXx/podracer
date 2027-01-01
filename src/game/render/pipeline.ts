// ===== The next post chain and the switch between the two (plan part 1) =====
// Order of a frame: pre-pass (prepass.ts) -> occlusion and contact shadows (shadows.ts) -> lit scene -> reflections -> light in the air -> edges over time (TRAA) -> exposure -> bloom -> lens and
// grade -> tone curve -> sharpening. The steps 1E to 1N fill in the rest; what they replace is named at its place. Every view owns one chain.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { bloom } from 'three/examples/jsm/tsl/display/BloomNode.js';
import { sharpen } from 'three/examples/jsm/tsl/display/SharpenNode.js';
import { taau } from 'three/examples/jsm/tsl/display/TAAUNode.js';
import { traa } from 'three/examples/jsm/tsl/display/TRAANode.js';
import { fxaa } from 'three/examples/jsm/tsl/display/FXAANode.js';
import type { GfxSettings } from '../settings';
import { LakeMirror } from '../lakeMirror';
import { PostFX } from '../post';
import { Behind } from './behind';
import { onePicture, warmChain, type PostChain } from './chain';
import type { Ease } from './dynRes';
import { Exposure } from './exposure';
import { Grade, type PostEnv } from './grade';
import { LensBlur } from './lensBlur';
import { lookOf, Output } from './look';
import { Prepass } from './prepass';
import { Mirror } from './mirror';
import { composeReflections } from './reflections';
import { Grounding } from './shadows';
import { WEATHER } from './surface';
import { Air } from './volumetrics';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { Fn, abs, clamp, convertToTexture, float, mrt, output: shaded, pass, screenUV, uniform, vec3, vec4 } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

/** Strength of the sharpening after the tone curve (RCAS: 0 = strongest, 2 = off). TRAA softens by about as much as this gives back. */
const sharpOf = (g: GfxSettings) => 2 * (1 - Math.min(1, Math.max(0, g.sharpness ?? 0.72))); // (0.72: the 0.55 of plan step 1C)
/** A camera that moves this far (m) or turns this much (cosine) within one frame has been cut. A pod at 540 km/h covers 15 m at 10 fps. */
const CUT_FAR = 25, CUT_TURN = 0.82;
/** Test pictures of the harness (`?post=velocity`): what the pre-pass stored instead of the finished picture. */
const testView = () => (globalThis as { __POST_VIEW?: string }).__POST_VIEW;

/** What only the pre-pass can give. A level that asks for none of it draws its scene once (plan step 1P, 2026-12-26): „Niedrig“ and „Mittel“
 *  are for cards with nothing to spare, and the second look at the whole geometry cost them more than the effects they show. */
export const needsPrepass = (g: GfxSettings): boolean => g.aa === 'smaa' || g.ao || g.ssr || (g.shadows > 0 && (g.contactShadows ?? true));

export class NextPost implements PostChain {
  private readonly sharp: { value: number } = uniform(0.55); readonly mirror?: LakeMirror; readonly pipeline: THREE.RenderPipeline; /** null on a lean level, see `needsPrepass` */ readonly pre: Prepass | null;
  /** whether the edges are smoothed over time (the best step of the setting: SMAA in the classic chain, TRAA here) */ readonly temporal: boolean;
  /** 4E: share of the window the picture is computed at, TAAU brings it back to full size. Only with `dynRes`, else TRAA */ private inner = 1; private readonly pick = uniform(0); readonly scales: boolean = false; private rays: Mirror | null = null;
  private readonly taa: N = null; private readonly up: N = null; private readonly eye = new THREE.Vector3(1e9, 0, 0); private readonly look = new THREE.Vector3(); private readonly camera: THREE.PerspectiveCamera;
  private readonly scenePass: N; private readonly ground: Grounding | null = null; private readonly renderer: THREE.WebGPURenderer; private readonly size = new THREE.Vector2(); private readonly grade: Grade; private readonly air: Air; private own: { dispose?: () => void }[] = [];
  /** leaves out what stands behind something (WebGPU, needs the depth of the pre-pass) */ readonly behind: Behind | null = null;
  /** exposure that follows the picture; `night` (0..1) keeps it from turning night into day */ readonly exposure: Exposure; night = 0; private readonly output: Output;
  /** motion blur and depth of field */ readonly blur = new LensBlur(); private blurOn = false; private blurAmount = 1; private fresh = true;
  get cine() { return this.grade.cine; } get godRays() { return this.grade.godRays; } get lens() { return this.grade.lens; } get heat() { return this.grade.heat; }
  get shafts() { return this.air.shafts; }
  /** the haze and its lamps */ get volume() { return this.air.volume; }

  constructor(renderer: THREE.WebGPURenderer, private readonly scene: THREE.Scene, camera: THREE.PerspectiveCamera, gfx: GfxSettings, env: PostEnv = {}) {
    const own = <T extends { dispose?: () => void }>(d: T): T => { this.own.push(d); return d; };
    this.camera = camera; this.renderer = renderer; this.temporal = gfx.aa === 'smaa';
    const pre = this.pre = needsPrepass(gfx) ? own(new Prepass(scene, camera, env)) : null;
    if (pre) { const behind = this.behind = own(new Behind(renderer, scene)), first = pre.pass.updateBefore.bind(pre.pass); pre.pass.updateBefore = (frame: N) => { const r = first(frame); behind.test(camera, pre.pass.renderTarget.depthTexture); return r; }; }
    const lit = this.scenePass = own(pass(scene, camera)); lit.name = 'Hauptbild';
    // Two players, two pictures of one scene. three files what it has built for an object under the kind of target it is drawn into, not under the view: both lit passes
    // shared that place, carry different contexts (occlusion, reflections), and each threw away the shaders of the other – 130 built anew in every picture, 2.4 s of it
    // (issue #62). A list of outputs of its own gives every view a place of its own, as the pre-pass has anyway.
    if (env.shared) lit.setMRT(mrt({ output: shaded }));
    const depth: N = pre ? pre.depth : lit.getTextureNode('depth');
    if (pre) this.ground = new Grounding({ camera, pre, lit, sun: env.sun ?? null, gfx, temporal: this.temporal, own });
    const sceneColor = lit.getTextureNode('output');
    // (HDR stays in 0 … 12: no NaN, no negative light and no firefly may reach the filters)
    let col: N = Fn(() => vec4(clamp(sceneColor.sample(screenUV).rgb, vec3(0), vec3(12)), float(1)))();
    if (pre && gfx.ssr) this.rays = new Mirror({ camera, pre, lit, gfx, own, ice: !!env.ice, wet: () => WEATHER.wet.value }); // (after the grounding, whose context it extends)
    if (pre && gfx.ssr && env.lakes) {
      if (gfx.shaderDetail > 0) this.mirror = own(new LakeMirror(renderer, scene, gfx.reflRes ?? 1));
      col = composeReflections({ prev: col, sceneColor, depthNode: pre.depth, normal: pre.mirrorNormal, mrNode: pre.surface, camera, gfx, ice: !!env.ice, lakes: this.mirror, own, rays: false });
    }
    this.grade = new Grade(camera, pre ? { ...gfx, motionBlur: false } : gfx, env, true); // (with a pre-pass the blur follows its vectors, not the middle of the picture)
    // (before TRAA: the shafts are cut out with this frame's shifted depth and would shimmer along every edge after it)
    this.air = own(new Air(renderer, camera, gfx, this.grade, depth, env.sunShadow ?? null, true)); col = this.air.apply(col);
    if (pre && this.temporal && gfx.dynRes) {
      // Both smoothings are built, one of them works. At full size it is TRAA as ever, fine lines stay finer with it; below that TAAU, which puts the picture back together
      // from a smaller one. TAAU comes first: it shifts the camera for both, and it has to know by how much.
      // Which one is shown the shader picks; the texture of the one that rests is bound but not looked at (`select`, not `mix`: what lies there may be no number).
      const input = own(convertToTexture(col)), up = own(taau(input, pre.depth, pre.velocity, camera) as N), plain = own(traa(input, pre.depth, pre.velocity, camera) as N), pick = this.pick;
      plain.useSubpixelCorrection = false; this.scales = true; this.taa = plain; this.up = up;
      col = Fn(() => { const a = up.getTextureNode().sample(screenUV).toVar(), b = plain.getTextureNode().sample(screenUV).toVar(); return TSL.select(pick.greaterThan(0.5), a, b); })();
      const first = up.updateBefore.bind(up), second = plain.updateBefore.bind(plain);
      up.updateBefore = (frame: N) => { delete frame.renderer.getDrawingBufferSize; if (this.inner < 1) first(frame); }; // (see `small`: from here on the picture has its full size again)
      plain.updateBefore = (frame: N) => { if (this.inner >= 1) second(frame); };
    } else if (pre && this.temporal) { const t = this.taa = own(traa(convertToTexture(col), pre.depth, pre.velocity, camera) as N); t.useSubpixelCorrection = false; col = t.getTextureNode(); }
    this.blurOn = gfx.motionBlur; this.blurAmount = gfx.blurAmount ?? 1; if (pre) col = this.blur.apply(convertToTexture(col), pre.velocity, (at: N) => TSL.perspectiveDepthToViewZ(pre.depth.sample(at).r, uniform(camera.near), uniform(camera.far)));
    this.exposure = own(new Exposure(renderer, sceneColor)); col = vec4(col.rgb.mul(this.exposure.gain), 1);
    const glows = gfx.bloom && gfx.bloomStrength > 0;
    if (glows) { const b = own(bloom(col, 0.2 * gfx.bloomStrength, 0.28, 2.1) as N); b.setResolutionScale?.(0.5); col = col.add(b); }
    // (nothing between the scene and the grade: it reads the scene itself instead of a copy of it)
    const direct = !pre && !glows && !this.air.shafts, gain = this.exposure.gain, scene_ = { sample: (at: N) => ({ level: () => vec4(clamp(sceneColor.sample(at).level(0).rgb, vec3(0), vec3(12)).mul(gain), 1) }) };
    col = this.grade.build(direct ? scene_ : convertToTexture(col), depth, this.air.solar); // (the node, not the bare texture: SSGI keeps the depth of the last picture and swaps the two each frame)
    this.pipeline = new THREE.RenderPipeline(renderer); this.pipeline.outputColorTransform = false;
    this.sharp.value = sharpOf(gfx); this.output = new Output(gfx.tone ?? 'agx', lookOf(env.world)); this.output.tune(gfx);
    const out = this.output.apply(col), show = testView();
    this.pipeline.outputNode = show ? this.test(show) : this.output.spread(this.temporal ? own(sharpen(convertToTexture(out), this.sharp as N) as N).getTextureNode() : gfx.aa === 'fxaa' ? fxaa(out) : out);
  }

  /** brightness, contrast, saturation and blur of the settings, at once */ tune(g: GfxSettings) { this.sharp.value = sharpOf(g); this.output.tune(g); this.blurAmount = g.blurAmount ?? 1; }
  async warmup(renderer: THREE.WebGPURenderer, step?: (done: number) => void) { await warmChain('next', renderer, [...(this.pre ? [this.pre.pass] : []), this.scenePass], this.pipeline, step); }
  setSize(w: number, h: number) { void w; void h; }
  /** Forgets the history: TRAA starts anew from this frame when the size of its history does not match. */
  cut() { for (const t of [this.taa, this.up]) t?._historyRenderTarget.setSize(1, 1); this.fresh = true; }
  /** respawn, replay cut, another camera, a look behind: nothing the last frame showed is worth keeping */
  private jumped() {
    const e = this.camera.matrixWorld.elements, moved = Math.hypot(e[12] - this.eye.x, e[13] - this.eye.y, e[14] - this.eye.z), turn = this.look.x * e[8] + this.look.y * e[9] + this.look.z * e[10];
    this.eye.set(e[12], e[13], e[14]); this.look.set(e[8], e[9], e[10]);
    return moved > CUT_FAR || turn < CUT_TURN;
  }
  private test(name: string): N {
    const p = this.pre; if (!p) return vec4(0, 0, 0, 1);
    if (name === 'velocity') return vec4(abs(p.velocity.sample(screenUV).xyz).mul(vec3(40, 40, 4)), 1);
    if (name === 'surface') return vec4(p.surface.sample(screenUV).rgb, 1);
    if (name === 'ground') return this.ground?.shown ?? vec4(1);
    return vec4(p.normal.sample(screenUV).mul(0.5).add(0.5), 1);
  }
  /** what the governor leaves of the picture (dynRes.ts), at once and without building anything */
  ease(e: Readonly<Ease>) {
    const k = this.scales ? e.scale : 1; if (k < 1 !== this.inner < 1) (k < 1 ? this.up : this.taa)?._historyRenderTarget.setSize(1, 1); // (the other one takes over: what it last saw is long gone)
    this.inner = k; this.pick.value = k < 1 ? 1 : 0; if (this.rays) this.rays.share = e.rays; this.air.volume?.ease(e.air);
  }
  /** Every pass before TAAU – pre-pass, occlusion, rays, air, the lit picture – asks the renderer how large it has to be. While they run the answer is the smaller size. */
  private small(draw: () => void) {
    const r = this.renderer as N, k = this.inner; if (k >= 1) return draw();
    const full = r.getDrawingBufferSize; r.getDrawingBufferSize = (to: THREE.Vector2) => { full.call(r, to); return to.set(Math.max(1, Math.floor(to.x * k)), Math.max(1, Math.floor(to.y * k))); };
    try { draw(); } finally { delete r.getDrawingBufferSize; }
  }
  render(dt = 1 / 60) { this.small(() => this.picture(dt)); }
  private picture(dt: number) {
    this.camera.updateMatrixWorld(); const cut = this.jumped() || this.fresh; if (cut) { this.cut(); this.behind?.reset(); } this.fresh = false; // (after `cut`, which sets it: otherwise every picture would start anew)
    this.blur.begin(dt, this.blurOn ? this.blurAmount : 0, this.camera.aspect, cut);
    this.ground?.begin(this.renderer.getDrawingBufferSize(this.size).y);
    this.air.begin(dt); this.exposure.begin(dt, this.night); onePicture(this.scene, () => this.pipeline.render()); this.exposure.end(); this.air.end();
  }
  stages(): [string, { updateBefore(frame: unknown): unknown }][] { return [...(this.pre ? [['Vorpass', this.pre.pass] as [string, N]] : []), ['Hauptbild', this.scenePass]]; }
  dispose() { for (const d of this.own) d.dispose?.(); this.own.length = 0; this.pipeline.dispose(); }
}

/** The post chain the settings ask for. The switch takes effect with the next race: the scene is compiled for the targets of one chain. */
export function createPost(renderer: THREE.WebGPURenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, gfx: GfxSettings, env: PostEnv = {}): PostChain {
  return gfx.engine === 'next' ? new NextPost(renderer, scene, camera, gfx, env) : new PostFX(renderer, scene, camera, gfx, env);
}
