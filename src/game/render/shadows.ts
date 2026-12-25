// ===== What stands on the ground: occlusion and contact shadows of the next chain (plan step 1D) =====
// The classic chain darkened the finished picture, sunlight included, and painted outlines round pods, gates and trees. Here both
// effects are worked out from the pre-pass and handed to the lit pass WHILE it shades (`pass.contextNode`):
//  - occlusion (GTAO) reaches only the light of sky and surroundings, on top of the occlusion a material brings along (`aoNode`),
//  - contact shadows take the sun away where something stands within `REACH` metres: the gap a shadow map of 8 cm per texel leaves.
// Both travel in ONE texture, and so does the scattered light (SSGI) when it is on. The lit pass may bind 16 per shader stage and the ground
// of a world uses all of them once the two moving shadow lights of a race are on: a 17th, and WebGPU does not draw the ground at all.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { ao } from 'three/examples/jsm/tsl/display/GTAONode.js';
import { ssgi } from 'three/examples/jsm/tsl/display/SSGINode.js';
import { reprojectedBeauty } from 'three/examples/jsm/tsl/display/ReprojectedBeautyNode.js';
import type { GfxSettings } from '../settings';
import { OCC_STEPS, SUN_ROOM, SUN_STEPS } from './groundPack';
import type { Prepass } from './prepass';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const {
  Break, Fn, If, Loop, abs, builtinAOContext, builtinIndirectDiffuseContext, builtinShadowContext, clamp, dot, exp, float, floor, fract, getScreenPosition, getViewPosition,
  interleavedGradientNoise, ivec2, max, min, mix, normalize, rtt, screenCoordinate, screenUV, smoothstep, texture, textureLoad, textureSize, uniform, uv, vec2, vec3, vec4,
} = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

/** Length of a contact shadow, how deep an obstacle may be to count as one (both m), and the steps of a ray. three's SSSNode walks one
 *  step per pixel of the ray instead: more than 200 on the panel right in front of the cockpit camera. */
const REACH = 0.4, DEPTH = 0.35, STEPS = 16;
/** Occlusion: how far a surface looks for others (m), directions x steps, and the strength of the darkening. */
const AO_RADIUS = 1.8, AO_SAMPLES = 12, AO_POWER = 1.15;
/** Occlusion ends where its radius covers this many pixels (from … to): beyond it only the coarse depth of the distance would speak. */
const AO_PIXELS = [3, 9] as const;
/** Pixels that cover more ground than this (m, along the view) carry no contact shadow: their depth is too coarse to tell. */
const COARSE = [0.18, 0.42] as const;
/** Brightest scattered light a pixel may receive: what it throws back is scattered again in the next picture and must not build up. */
const BOUNCE_MAX = 24;

/** what `gather` packed into one number, see groundPack.ts */
const unpack = (a: N): N => { const whole = floor(a.add(0.5)), o = floor(whole.div(SUN_ROOM)); return vec2(o.div(OCC_STEPS), whole.sub(o.mul(SUN_ROOM)).div(SUN_STEPS)); };

export interface GroundingOptions { camera: THREE.PerspectiveCamera; pre: Prepass; /** the lit pass: its last picture is what SSGI scatters */ lit: N; sun: THREE.DirectionalLight | null; gfx: GfxSettings; /** TRAA follows and settles the noise */ temporal: boolean; own<T extends { dispose?: () => void }>(d: T): T }

/** A picture worked out from the pre-pass right before the lit pass draws. The materials bind it as a plain texture: a node with a pass of
 *  its own (`rtt`) would be set up – and compiled – again with every material that is built, in the middle of a race too. */
class Layer {
  readonly target: THREE.RenderTarget; private readonly quad = new THREE.QuadMesh(new THREE.NodeMaterial()); private state: N; private readonly size = new THREE.Vector2();
  constructor(name: string, node: N, type: THREE.TextureDataType) {
    this.target = new THREE.RenderTarget(1, 1, { depthBuffer: false, type }); this.target.texture.name = name;
    const m = this.quad.material as THREE.NodeMaterial; m.name = name; m.fragmentNode = node; this.quad.name = name;
  }
  at(where: N): N { return texture(this.target.texture).sample(where); }
  /** the very pixel, unfiltered and without a sampler (a packed number must not be mixed with its neighbour) */
  texel(): N { const t = this.target.texture; return textureLoad(t, ivec2(screenUV.mul(vec2(textureSize(textureLoad(t)))))); }
  draw(renderer: THREE.WebGPURenderer) {
    this.state = THREE.RendererUtils.resetRendererState(renderer, this.state);
    const s = renderer.getDrawingBufferSize(this.size); this.target.setSize(s.x, s.y);
    renderer.setRenderTarget(this.target); this.quad.render(renderer);
    THREE.RendererUtils.restoreRendererState(renderer, this.state);
  }
  dispose() { this.target.dispose(); (this.quad.material as THREE.Material).dispose(); }
}

export class Grounding {
  /** for `pass.contextNode` of the lit pass; null = every effect is off */ readonly context: N = null;
  /** r occlusion, g contact shadow; with SSGI: rgb scattered light, a both of them packed */ readonly buffer: Layer | null = null; /** occlusion red, contact shadow green: the test picture */ readonly shown: N = null; private readonly layers: Layer[] = [];
  private readonly toSun = uniform(new THREE.Vector3(0, 1, 0)); private readonly pixel = uniform(0.001); private readonly tick = uniform(0);
  private readonly camera: THREE.PerspectiveCamera; private readonly sun: THREE.DirectionalLight | null;

  constructor({ camera, pre, lit, sun, gfx, temporal, own }: GroundingOptions) {
    this.camera = camera; this.sun = sun;
    const contact = !!sun && gfx.shadows > 0 && (gfx.contactShadows ?? true), scatter = !!gfx.ssgi && temporal, occlusion = gfx.ao || scatter;
    if (!contact && !occlusion) return;
    let shade: N = null, bounce: N = null;
    if (scatter) {
      const history = own(rtt(reprojectedBeauty(lit, pre.pass)) as N), g = own(ssgi(history, pre.depth, pre.normal, camera) as N);
      g.sliceCount.value = 1; g.stepCount.value = 10; g.radius.value = 8; g.thickness.value = 0.8; g.giIntensity.value = 2.2; g.aoIntensity.value = 1.1; g.useTemporalFiltering = true;
      shade = g.getAONode(); bounce = g.getGINode();
    } else if (occlusion) {
      const a = own(ao(pre.depth, pre.normal, camera) as N);
      a.resolutionScale = 0.5; a.radius.value = AO_RADIUS; a.samples.value = AO_SAMPLES; a.scale.value = AO_POWER; a.thickness.value = 1.2; a.distanceExponent.value = 1.3; a.useTemporalFiltering = temporal;
      shade = a.getTextureNode();
    }
    const light = bounce ? min(max(bounce.sample(uv()).rgb.mul(Math.PI), vec3(0)), vec3(BOUNCE_MAX)) : null;
    this.buffer = own(new Layer(light ? 'Erdung und Farbstreuung' : 'Erdung', this.gather(pre, shade, contact, temporal, light), light ? THREE.HalfFloatType : THREE.UnsignedByteType)); this.layers.push(this.buffer);
    const all = light ? this.buffer.texel().toVar() : null, q = all ? unpack(all.a).toVar() : this.buffer.at(screenUV).toVar();
    this.shown = vec4(q.r, q.g, 0, 1);
    let ctx: N = null;
    // (three multiplies the occlusion onto the whole colour of an unlit material: the painted mountains lost their haze to it)
    if (occlusion) ctx = builtinAOContext(Fn((_p: N, builder: N) => builder.material.isMeshBasicNodeMaterial ? float(1) : q.r)(), ctx);
    if (contact) ctx = builtinShadowContext(q.g, sun, ctx);
    if (all) ctx = builtinIndirectDiffuseContext(vec4(all.rgb, 0), ctx);
    this.context = lit.contextNode = ctx;
    // (inside the frame of the lit pass: the pre-pass has the same shift of the camera then, see TRAA)
    const draw = lit.updateBefore.bind(lit); lit.updateBefore = (frame: N) => { for (const l of this.layers) l.draw(frame.renderer); return draw(frame); };
  }

  /** One pass over the picture: the half-size occlusion brought up without crossing an edge, and the walk towards the sun. */
  private gather(pre: Prepass, shade: N, contact: boolean, temporal: boolean, light: N): N {
    const { toSun, pixel, tick } = this, projection = uniform(this.camera.projectionMatrix), inverse = uniform(this.camera.projectionMatrixInverse);
    return Fn(() => {
      const at = uv(), raw = pre.depth.sample(at).r.toVar(), z = pre.viewZ(at).toVar(), p = getViewPosition(at, raw, inverse).toVar(), n = normalize(pre.normal.sample(at)).toVar();
      // metres along the view that one pixel covers: small on a wall ahead, large on ground seen at a flat angle
      const foot = z.negate().mul(pixel).div(max(dot(n, normalize(p.negate())), 0.04)).toVar();
      const occ = float(1).toVar(), sun = float(1).toVar();
      If(raw.lessThan(0.9999999), () => {
        if (shade) {
          const px = vec2(1).div(vec2(pre.depth.size(0))), soft = z.negate().mul(0.012).add(foot.mul(2.5)).add(0.03), sum = float(0).toVar(), w = float(0).toVar();
          for (const [x, y] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
            const q = at.add(px.mul(vec2(x, y)).mul(1.5)), k = exp(abs(z.sub(pre.viewZ(q))).div(soft).negate()).mul(x && y ? 0.6 : 1).add(1e-4);
            sum.addAssign(shade.sample(q).r.mul(k)); w.addAssign(k);
          }
          occ.assign(mix(float(1), sum.div(w), smoothstep(AO_PIXELS[0], AO_PIXELS[1], float(AO_RADIUS).div(z.negate().mul(pixel)))));
        }
        if (contact) {
          const facing = dot(n, toSun).toVar();
          If(facing.greaterThan(0.03).and(foot.lessThan(COARSE[1])), () => {
            const jitter = temporal ? interleavedGradientNoise(screenCoordinate.xy.add(tick.mul(5.588238))) : float(0.5), gap = foot.mul(0.75).add(0.008).toVar(), from = p.add(n.mul(gap)).toVar();
            Loop(STEPS, ({ i }: N) => {
              const s = float(i).add(jitter).div(STEPS).toVar(), a = from.add(toSun.mul(s.mul(REACH))).toVar(), q = getScreenPosition(a, projection).toVar(), ahead = pre.viewZ(q).sub(a.z).toVar();
              If(ahead.greaterThan(gap).and(ahead.lessThan(DEPTH)).and(q.x.greaterThan(0)).and(q.x.lessThan(1)).and(q.y.greaterThan(0)).and(q.y.lessThan(1)), () => { sun.assign(smoothstep(0.45, 1, s)); Break(); });
            });
            sun.assign(mix(sun, float(1), max(smoothstep(COARSE[0], COARSE[1], foot), smoothstep(0.2, 0.03, facing))));
          });
        }
      });
      if (!light) return vec4(occ, sun, 0, 1);
      // (dithered over time: 64 steps of occlusion would show as bands on a smooth wall)
      const d = interleavedGradientNoise(screenCoordinate.xy.add(tick.mul(5.588238))).toVar(), whole = (v: N, n: number, k: N) => min(floor(clamp(v, 0, 1).mul(n).add(k)), n);
      return vec4(light, whole(occ, OCC_STEPS, d).mul(SUN_ROOM).add(whole(sun, SUN_STEPS, fract(d.add(0.5)))));
    })();
  }

  /** once per picture, after the camera has been placed */
  begin(height: number) {
    this.pixel.value = 2 * Math.tan(this.camera.fov * Math.PI / 360) / Math.max(1, height); this.tick.value = (this.tick.value + 1) % 64;
    if (this.sun) this.toSun.value.copy(this.sun.position).sub(this.sun.target.position).normalize().transformDirection(this.camera.matrixWorldInverse);
  }
}
