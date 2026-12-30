// ===== Colour and output of the next chain (plan step 1N) =====
// The last three steps of a picture: tone curve, a small correction per world, and a spread of less than one code value so that skies do
// not show steps. That spread is fixed to the screen and stands still: no film grain.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import type { GfxSettings } from '../settings';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { Fn, clamp, dot, exp2, interleavedGradientNoise, max, mix, renderOutput, screenCoordinate, uniform, vec3, vec4 } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

export type Tone = 'agx' | 'aces' | 'neutral';
/** `level` puts a mid grey (0.18) at the same brightness with every curve; `con` and `sat` give back what the curve takes: AgX is flat and pale by itself. */
export const CURVES: Record<Tone, { curve: THREE.ToneMapping; level: number; con: number; sat: number }> = {
  agx: { curve: THREE.AgXToneMapping, level: 1, con: 0.5, sat: 1.16 },
  aces: { curve: THREE.ACESFilmicToneMapping, level: 1, con: 0.05, sat: 0.95 },
  neutral: { curve: THREE.NeutralToneMapping, level: 1.41, con: 0.1, sat: 1 },
};
/** Per world: black point (how much of the darkest tones becomes black), warmth (+ yellow, - blue), saturation, contrast. Small on purpose: the light comes from the sky. */
export interface Look { black: number; warm: number; sat: number; con: number; /** stops the photographer gives on top: the meter wants snow to be grey */ ev?: number }
const PLAIN: Look = { black: 0.004, warm: 0, sat: 1, con: 1 };
export const LOOKS: Record<string, Look> = {
  desert: { black: 0.004, warm: 0.014, sat: 0.97, con: 1 }, mesa: { black: 0.005, warm: 0.018, sat: 1, con: 1.06 }, ice: { black: 0.002, warm: -0.004, sat: 0.96, con: 0.98, ev: 0.36 },
  lava: { black: 0.009, warm: 0.01, sat: 0.92, con: 1.12 }, jungle: { black: 0.005, warm: 0.004, sat: 0.95, con: 1.02 }, malastare: { black: 0.006, warm: 0.01, sat: 0.9, con: 1 },
  aquilaris: { black: 0.003, warm: -0.004, sat: 1, con: 1 }, oovo: { black: 0.003, warm: -0.01, sat: 0.9, con: 1.14 }, crystal: { black: 0.003, warm: -0.016, sat: 0.86, con: 1 },
};
const LUMA = [0.2126, 0.7152, 0.0722] as const;

export class Output {
  private readonly ev = uniform(0); private readonly con = uniform(1); private readonly sat = uniform(1);
  constructor(private readonly tone: Tone, private readonly look: Look = PLAIN) {}
  /** the player's own values, without a new shader */
  tune(g: GfxSettings) { const c = CURVES[this.tone]; this.ev.value = (g.brightness ?? 0) + (this.look.ev ?? 0); this.con.value = c.con * this.look.con * (g.contrast ?? 1); this.sat.value = c.sat * this.look.sat * (g.saturation ?? 1); }
  /** HDR picture -> what the screen shows */
  apply(col: N): N {
    const { curve, level } = CURVES[this.tone], { black, warm } = this.look;
    const out = renderOutput(vec4(col.rgb.mul(vec3(1 + warm, 1, 1 - warm * 1.2)).mul(exp2(this.ev)).mul(level), 1), curve, THREE.SRGBColorSpace);
    return Fn(() => {
      const c = max(out.rgb.sub(black), 0).div(1 - black).toVar(); c.assign(clamp(mix(vec3(dot(c, vec3(...LUMA))), c, this.sat), 0, 1));
      return vec4(mix(c, c.mul(c).mul(c.mul(-2).add(3)), clamp(this.con, 0, 1)), 1); // an S-curve through the middle grey
    })();
  }
  /** Less than one step of 8 bit, against bands in the sky. */
  spread(col: N): N { return vec4(col.rgb.add(interleavedGradientNoise(screenCoordinate.xy).sub(0.5).div(255)), 1); }
}
export const lookOf = (world: string | undefined) => LOOKS[world ?? ''] ?? PLAIN;
