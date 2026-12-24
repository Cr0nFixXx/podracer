// ===== The next post chain and the switch between the two (plan part 1) =====
// Order of a frame: pre-pass (prepass.ts) -> lit scene -> reflections -> bloom -> light in the air -> lens and grade -> tone curve ->
// edges. The steps 1C to 1N fill in the rest; what they replace is named at its place. Every view owns one chain.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { bloom } from 'three/examples/jsm/tsl/display/BloomNode.js';
import { smaa } from 'three/examples/jsm/tsl/display/SMAANode.js';
import { fxaa } from 'three/examples/jsm/tsl/display/FXAANode.js';
import type { GfxSettings } from '../settings';
import { LakeMirror } from '../lakeMirror';
import { PostFX } from '../post';
import { warmChain, type PostChain } from './chain';
import { Grade, type PostEnv } from './grade';
import { Prepass } from './prepass';
import { composeReflections } from './reflections';
import { Air } from './volumetrics';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { Fn, clamp, convertToTexture, float, pass, renderOutput, screenUV, vec3, vec4 } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

export class NextPost implements PostChain {
  readonly mirror?: LakeMirror; readonly pipeline: THREE.RenderPipeline; readonly pre: Prepass;
  private readonly scenePass: N; private readonly grade: Grade; private readonly air: Air; private own: { dispose?: () => void }[] = [];
  get cine() { return this.grade.cine; } get godRays() { return this.grade.godRays; } get lens() { return this.grade.lens; } get heat() { return this.grade.heat; }
  get shafts() { return this.air.shafts; }

  constructor(renderer: THREE.WebGPURenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, gfx: GfxSettings, env: PostEnv = {}) {
    const own = <T extends { dispose?: () => void }>(d: T): T => { this.own.push(d); return d; };
    const pre = this.pre = own(new Prepass(scene, camera, env));
    const lit = this.scenePass = own(pass(scene, camera)); lit.name = 'Hauptbild';
    const sceneColor = lit.getTextureNode('output');
    // (HDR stays in 0 … 12: no NaN, no negative light and no firefly may reach the filters)
    let col: N = Fn(() => vec4(clamp(sceneColor.sample(screenUV).rgb, vec3(0), vec3(12)), float(1)))();
    if (gfx.ssr) {
      if (env.lakes && gfx.shaderDetail > 0) this.mirror = own(new LakeMirror(renderer, scene, gfx.reflRes ?? 1));
      col = composeReflections({ prev: col, sceneColor, depthNode: pre.depth, normal: pre.mirrorNormal, mrNode: pre.surface, camera, gfx, ice: !!env.ice, lakes: this.mirror, own });
    }
    if (gfx.bloom && gfx.bloomStrength > 0) { const b = own(bloom(col, 0.2 * gfx.bloomStrength, 0.28, 2.1) as N); b.setResolutionScale?.(0.5); col = col.add(b); }
    this.grade = new Grade(camera, gfx, env, true);
    this.air = own(new Air(renderer, camera, gfx, this.grade, pre.depth, env.sunShadow ?? null));
    col = this.grade.build(convertToTexture(this.air.apply(col)), pre.depthTex, this.air.solar);
    this.pipeline = new THREE.RenderPipeline(renderer); this.pipeline.outputColorTransform = false;
    const out = renderOutput(col);
    this.pipeline.outputNode = gfx.aa === 'none' ? out : gfx.aa === 'smaa' ? smaa(out) : fxaa(out);
  }

  async warmup(renderer: THREE.WebGPURenderer) { await warmChain('next', renderer, this.scenePass, this.pipeline); }
  setSize(w: number, h: number) { void w; void h; }
  cut() { /* the history arrives with step 1C */ }
  render(dt = 1 / 60) { this.air.begin(dt); this.pipeline.render(); this.air.end(); }
  stages(): [string, { updateBefore(frame: unknown): unknown }][] { return [['Vorpass', this.pre.pass], ['Hauptbild', this.scenePass]]; }
  dispose() { for (const d of this.own) d.dispose?.(); this.own.length = 0; this.pipeline.dispose(); }
}

/** The post chain the settings ask for. The switch takes effect with the next race: the scene is compiled for the targets of one chain. */
export function createPost(renderer: THREE.WebGPURenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, gfx: GfxSettings, env: PostEnv = {}): PostChain {
  return gfx.engine === 'next' ? new NextPost(renderer, scene, camera, gfx, env) : new PostFX(renderer, scene, camera, gfx, env);
}
