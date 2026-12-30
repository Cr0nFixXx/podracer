// ===== Blur of the lens in the next chain (plan step 1M) =====
// Motion: every pixel is smeared along ITS way through the picture (prepass.ts), so the ground rushes past while the own pod, which hardly
// moves in the picture, stays sharp. Depth: a disc of 24 looks, only while a camera asks for it (TV, orbit, intro). Both are skipped by
// the shader while their strength is 0.
import * as TSLmod from 'three/tsl';
import { uniform } from './shared';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { Fn, If, abs, clamp, cos, float, interleavedGradientNoise, length, max, min, mix, screenCoordinate, screenUV, sin, smoothstep, step, vec2, vec4 } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

/** Longest smear in parts of the picture's height (also stops the few pixels whose vector is out of all bounds), looks along it. */
const LONGEST = 0.038, LOOKS = 9;
/** Largest disc of the depth of field (parts of the height), looks in it. */
const DISC = 0.011, DISC_LOOKS = 24;

export class LensBlur {
  private readonly shutter = uniform(0); private readonly focus = uniform(20); private readonly open = uniform(0); private readonly aspect = uniform(1.78); private readonly tick = uniform(0);
  /** `src` = finished picture as a texture, `velocity` = way of a pixel in one frame (clip space), `viewZ` = distance along the view (negative) */
  apply(src: N, velocity: N, viewZ: (uv: N) => N): N {
    return Fn(() => {
      const uv = screenUV, c = src.sample(uv).level(0).toVar(), jit = interleavedGradientNoise(screenCoordinate.xy.add(this.tick.mul(5.588238))), z = viewZ(uv).negate().toVar(), round = vec2(this.aspect, 1);
      If(this.shutter.greaterThan(0.001), () => {
        const raw = velocity.sample(uv).xy.mul(vec2(0.5, -0.5)).mul(this.shutter), l = length(raw.mul(round)).toVar();
        If(l.greaterThan(0.0009), () => {
          const v = raw.mul(min(l, LONGEST).div(l)).toVar(), sum = c.rgb.toVar(), w = float(1).toVar();
          for (let i = 0; i < LOOKS; i++) {
            const q = clamp(uv.add(v.mul(float(i).add(jit).div(LOOKS).sub(0.5))), vec2(0.001), vec2(0.999)), other = length(velocity.sample(q).xy.mul(vec2(0.5, -0.5)).mul(this.shutter).mul(round));
            // something nearer that stands still in the picture (the own pod) is not smeared into what rushes past behind it
            const k = mix(float(1), smoothstep(0.25, 0.7, other.div(l)), step(viewZ(q).negate(), z.mul(0.94)));
            sum.addAssign(src.sample(q).level(0).rgb.mul(k)); w.addAssign(k);
          }
          c.assign(vec4(sum.div(w), 1));
        });
      });
      If(this.open.greaterThan(0.001), () => {
        const disc = (d: N): N => clamp(abs(d.sub(this.focus)).div(max(d, 0.5)).sub(0.09), 0, 1).mul(this.open).mul(DISC), r = disc(z).toVar(), sum = c.rgb.toVar(), w = float(1).toVar(), turn = jit.mul(Math.PI * 2);
        for (let i = 0; i < DISC_LOOKS; i++) {
          const f = Math.sqrt((i + 0.5) / DISC_LOOKS), a = turn.add(i * 2.39996323), q = clamp(uv.add(vec2(cos(a), sin(a)).div(round).mul(f * DISC).mul(this.open)), vec2(0.001), vec2(0.999)), d = viewZ(q).negate();
          // a look counts when its own disc, or the one of this pixel behind it, reaches this far
          const k = smoothstep(f * DISC * 0.8, f * DISC * 1.25, max(disc(d).mul(step(d, z.mul(1.1))), min(disc(d), r)).div(this.open.max(0.01)).add(1e-5));
          sum.addAssign(src.sample(q).level(0).rgb.mul(k)); w.addAssign(k);
        }
        c.assign(vec4(sum.div(w), 1));
      });
      return vec4(c.rgb, 1);
    })();
  }
  /** `amount` = setting (0 … 1.5), `cut` = the camera has jumped: nothing moved */
  begin(dt: number, amount: number, aspect: number, cut: boolean) { this.shutter.value = cut ? 0 : 0.55 * amount * Math.max(0.4, Math.min(2.4, 1 / 60 / Math.max(1e-3, dt))); this.aspect.value = aspect; this.tick.value = (this.tick.value + 1) % 64; }
  /** distance that is sharp (m) and how far the lens is open, 0 = everything sharp */
  lens(focus: number, open: number) { this.focus.value = focus; this.open.value = open; }
}
