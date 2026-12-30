// ===== Reflections of the next chain (plan step 1J) =====
// The classic chain laid mirror images over the finished picture. A wet road was then as bright as its reflection, whatever the material
// said. Here the rays run BEFORE the lit pass, through the last picture carried to where things are now, and the result is handed to the
// materials as the light that reaches them from that direction (`builtinIndirectSpecularContext`). Each surface answers with its own
// strength, colour and roughness, and where no ray found anything its surroundings step in: the sky outside, the room in a tunnel
// (render/room.ts). Large calm lakes keep their own mirror plane (lakeMirror.ts), it sees what is not in the picture.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { reprojectedBeauty } from 'three/examples/jsm/tsl/display/ReprojectedBeautyNode.js';
import { ssr } from 'three/examples/jsm/tsl/display/SSRNode.js';
import type { GfxSettings } from '../settings';
import { Layer } from './layer';
import type { Prepass } from './prepass';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { Fn, builtinIndirectSpecularContext, float, min, oneMinus, roughness, screenUV, smoothstep, uv, vec4 } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

/** From this roughness on a reflection starts to fade, and here it is gone: dry rock (0.8) and sand (0.9) never mirror, wet stone (0.15 … 0.4) does. */
export const FADE = [0.32, 0.56] as const;
/** Steps per pixel of the ray, blur and refinement for the three levels of the setting. */
const LEVELS = [{ steps: 0.22, blur: 1, refine: false, thick: 0.4 }, { steps: 0.38, blur: 2, refine: true, thick: 0.32 }, { steps: 0.62, blur: 3, refine: true, thick: 0.22 }] as const;
/** see `Mirror.begin` */
const LINES = 720;
/** How far a surface can be from what it mirrors, and where in the distance the rays end (m). */
const REACH = 90, FAR = [70, 130] as const;

export const mirrorLevel = (g: Pick<GfxSettings, 'reflQuality' | 'shaderDetail'>) => Math.max(0, Math.min(2, Math.round(g.reflQuality ?? g.shaderDetail ?? 1)));

export interface MirrorOptions { camera: THREE.PerspectiveCamera; pre: Prepass; /** the lit pass: its last picture is what the rays find */ lit: N; gfx: GfxSettings; own<T extends { dispose?: () => void }>(d: T): T }

export class Mirror {
  /** the light of the reflections, coverage in alpha */ readonly layer: Layer; private readonly density: { value: number }; private readonly steps: number;
  /** Once per picture. A ray takes as many steps as it is long in pixels: twice the lines, and every pixel cost twice as much on top of there being four
   *  times as many – up to 3600 steps at 4K (2026-12-30). So the steps keep the distance they have in a picture of `LINES` lines; what lies between two of
   *  them is found by the refinement. */
  begin(height: number) { this.density.value = this.steps * Math.min(1, LINES / Math.max(1, height)); }

  constructor({ camera, pre, lit, gfx, own }: MirrorOptions) {
    const q = LEVELS[mirrorLevel(gfx)], smooth = (r: N) => oneMinus(smoothstep(FADE[0], FADE[1], r));
    // (the mask takes the place of the metalness: where it is 0 no ray is cast at all, most of a desert costs nothing)
    const rays = own(ssr(reprojectedBeauty(lit, pre.pass) as N, pre.depth, pre.mirrorNormal, { camera, metalnessNode: smooth(pre.surface.g), roughnessNode: pre.surface.g, binaryRefine: q.refine }) as N);
    rays.resolutionScale = Math.max(0.25, Math.min(1, gfx.reflRes ?? 1)); rays.quality.value = q.steps; rays.maxDistance.value = REACH; rays.thickness.value = q.thick; rays.maxLuminance.value = 9; rays.blurQuality = q.blur;
    this.density = rays.quality; this.steps = q.steps;
    this.layer = own(new Layer('Spiegelung', Fn(() => {
      const at = uv(), r = pre.surface.sample(at).g.toVar(), border = min(at, oneMinus(at));
      const seen = rays.getBlurredTextureNode(r).sample(at);
      // what leaves the picture fades before its edge, and the far ground is left to the surroundings
      return vec4(seen).mul(smooth(r)).mul(smoothstep(0, 0.055, min(border.x, border.y))).mul(oneMinus(smoothstep(FAR[0], FAR[1], pre.viewZ(at).negate())));
    })(), THREE.HalfFloatType));
    // (the material asks with its own roughness once more: glass and lacquer that are not in the pre-pass must not mirror what lies behind them)
    lit.contextNode = builtinIndirectSpecularContext(Fn(() => vec4(this.layer.at(screenUV)).mul(float(smooth(roughness))))(), lit.contextNode ?? null);
    const draw = lit.updateBefore.bind(lit); lit.updateBefore = (frame: N) => { this.layer.draw(frame.renderer); return draw(frame); };
  }
}
