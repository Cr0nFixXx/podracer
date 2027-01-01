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
import { uniform } from './shared';
import type { Prepass } from './prepass';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { Fn, builtinIndirectSpecularContext, clamp, dot, float, getViewPosition, max, min, mix, normalize, oneMinus, pow, roughness, screenUV, smoothstep, uv, vec4 } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

/** From this roughness on a reflection starts to fade, and here it is gone: dry rock (0.8) and sand (0.9) never mirror, wet stone (0.15 … 0.4) does. */
export const FADE = [0.32, 0.56] as const;
/** Steps per pixel of the ray, blur and refinement for the three levels of the setting. */
const LEVELS = [{ steps: 0.22, blur: 1, refine: false, thick: 0.4 }, { steps: 0.38, blur: 2, refine: true, thick: 0.32 }, { steps: 0.62, blur: 3, refine: true, thick: 0.22 }] as const;
/** How far a surface can be from what it mirrors, and where in the distance the rays end (m). */
/** Below this share of the light no ray is cast: under one step of an 8 bit picture. */
const WORTH = 0.012;
const REACH = 90, FAR = [70, 130] as const;

export const mirrorLevel = (g: Pick<GfxSettings, 'reflQuality' | 'shaderDetail'>) => Math.max(0, Math.min(2, Math.round(g.reflQuality ?? g.shaderDetail ?? 1)));

export interface MirrorOptions { camera: THREE.PerspectiveCamera; pre: Prepass; /** the lit pass: its last picture is what the rays find */ lit: N; gfx: GfxSettings; /** a world of ice and snow */ ice: boolean; /** how wet the land is, 0 … 1 */ wet: () => number; own<T extends { dispose?: () => void }>(d: T): T }

export class Mirror {
  /** the light of the reflections, coverage in alpha */ readonly layer: Layer;

  /** share of the rays the governor leaves (dynRes.ts) */ share = 1;

  constructor({ camera, pre, lit, gfx, own, ice, wet }: MirrorOptions) {
    const q = LEVELS[mirrorLevel(gfx)], smooth = (r: N) => oneMinus(smoothstep(FADE[0], FADE[1], r));
    // How much of the picture a reflection could change at all: strength of the surface towards the eye (Schlick, duller with roughness) times
    // the fade. Dry stone seen from above gives back less than a hundredth, and that hundredth cost 15 ms of rays on the Boonta-Kessel.
    const inverse = uniform(camera.projectionMatrixInverse), worth = Fn(() => {
      const at = uv(), s = pre.surface.sample(at).toVar(), out = normalize(getViewPosition(at, float(0.5), inverse)).negate(), base = mix(float(0.04), float(1), s.a);
      const graze = pow(oneMinus(clamp(dot(pre.mirrorNormal.sample(at), out), 0, 1)), 5), give = base.add(max(oneMinus(s.g).sub(base), 0).mul(graze)).mul(smooth(s.g));
      return give.sub(WORTH);
    })();
    // (the mask takes the place of the metalness: where it is not above 0 no ray is cast at all, most of a desert costs nothing)
    const rays = own(ssr(reprojectedBeauty(lit, pre.pass) as N, pre.depth, pre.mirrorNormal, { camera, metalnessNode: worth, roughnessNode: pre.surface.g, binaryRefine: q.refine }) as N);
    rays.resolutionScale = Math.max(0.25, Math.min(1, gfx.reflRes ?? 1)); rays.quality.value = q.steps; rays.maxDistance.value = REACH; rays.thickness.value = q.thick; rays.maxLuminance.value = 9; rays.blurQuality = q.blur;
    this.layer = own(new Layer('Spiegelung', Fn(() => {
      const at = uv(), r = pre.surface.sample(at).g.toVar(), border = min(at, oneMinus(at));
      const seen = rays.getBlurredTextureNode(r).sample(at);
      // what leaves the picture fades before its edge, and the far ground is left to the surroundings
      return vec4(seen).mul(smooth(r)).mul(smoothstep(0, 0.055, min(border.x, border.y))).mul(oneMinus(smoothstep(FAR[0], FAR[1], pre.viewZ(at).negate())));
    })(), THREE.HalfFloatType));
    // (the material asks with its own roughness once more: glass and lacquer that are not in the pre-pass must not mirror what lies behind them)
    lit.contextNode = builtinIndirectSpecularContext(Fn(() => vec4(this.layer.at(screenUV)).mul(float(smooth(roughness))))(), lit.contextNode ?? null);
    // Half the rays while the land is dry: what mirrors then is dull and its picture is blurred anyway (42.7 dB against 43.3 dB between two
    // pictures of the same moment). Rain and ice have real mirrors and keep every ray.
    const full = rays.resolutionScale as number;
    const draw = lit.updateBefore.bind(lit); lit.updateBefore = (frame: N) => { rays.resolutionScale = Math.max(0.25, (ice || wet() > 0.12 ? full : full * 0.5) * this.share); this.layer.draw(frame.renderer); return draw(frame); };
  }
}
