// ===== The eye: exposure follows the picture (plan step 1F) =====
// The hour sets the exposure (environment.ts); this meter adds what the place does to it: out of a tunnel into the light, from open sand
// into a canyon. One texel holds the mean brightness in stops, it settles within about a second and never moves more than a few tenths per
// second. Its own texture, because the light meter of the air (volumetrics.ts) reacts eight times faster.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { uniform } from './shared';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { Fn, clamp, dot, exp2, float, ivec2, log2, max, mix, textureLoad, vec2, vec3, vec4 } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

/** Mean brightness (stops, after the exposure of the hour) at which the eye leaves the picture alone. */
const KEY = -2.35;
/** Share of a difference the eye makes up for, and its limits in stops: darker, brighter by day, brighter at night (a night stays a night). */
const SHARE = 0.42, DOWN = 0.7, UP = 0.75, UP_NIGHT = 0.3;
/** Time constant (1/s) and points of the measurement. */
const RATE = 1.7, POINTS = 48;

export class Exposure {
  /** factor for the finished HDR picture */ readonly gain: N; readonly target: THREE.RenderTarget;
  private readonly meter: N; private readonly history: THREE.DataTexture; private readonly amount = uniform(1); private readonly base = uniform(1); private readonly up = uniform(UP); private first = true;
  constructor(private readonly renderer: THREE.WebGPURenderer, src: N) {
    this.history = new THREE.DataTexture(new Uint16Array(4), 1, 1, THREE.RGBAFormat, THREE.HalfFloatType); this.history.needsUpdate = true;
    this.meter = TSL.rtt(Fn(() => {
      const sum = float(0).toVar(); let all = 0;
      for (let i = 0; i < POINTS; i++) {
        // golden-ratio points over the picture; the middle and the ground count more than the sky
        const x = ((i + 0.5) * 0.618034) % 1, y = (i + 0.5) / POINTS, w = (1 - 0.55 * Math.hypot(x - 0.5, y - 0.58)) * (y < 0.34 ? 0.55 : 1); all += w;
        sum.addAssign(log2(clamp(dot(max(src.sample(vec2(x, y)).level(0).rgb, vec3(0)), vec3(0.2126, 0.7152, 0.0722)), 0.003, 6)).mul(w));
      }
      return vec4(mix(textureLoad(this.history, ivec2(0)).r, sum.div(all), this.amount), 0, 0, 1);
    })(), 1, 1, { depthBuffer: false, type: THREE.HalfFloatType });
    this.target = this.meter.renderTarget;
    this.gain = exp2(clamp(float(KEY).sub(this.meter.sample(vec2(0.5)).level(0).r.add(log2(this.base))).mul(SHARE), -DOWN, this.up));
  }
  /** `night` 0..1 = how dark the sky is */
  begin(dt: number, night: number) {
    this.amount.value = this.first ? 1 : -Math.expm1(-RATE * Math.min(0.1, Math.max(0, dt)));
    this.base.value = Math.max(0.05, this.renderer.toneMappingExposure); this.up.value = UP + (UP_NIGHT - UP) * Math.min(1, Math.max(0, night));
  }
  end() { this.renderer.copyTextureToTexture(this.target.texture, this.history); this.first = false; }
  /** what the meter reads, for tests: mean brightness in stops before the exposure of the hour */
  async read() { const v = await this.renderer.readRenderTargetPixelsAsync(this.target, 0, 0, 1, 1) as Uint16Array; return THREE.DataUtils.fromHalfFloat(v[0]); }
  dispose() { this.meter.dispose(); this.history.dispose(); }
}
