// ===== Light in the air, for both post chains =====
// Moved out of post.ts unchanged (plan step 1B): the sun shafts (sunShafts.ts) and the light meter that fades them. Step 1G replaces
// the shafts by a volume with real extinction; the meter stays.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import type { GfxSettings } from '../settings';
import type { SunShadow } from '../sunShadow';
import { adaptLight } from '../portalLight';
import { makeSunShafts, type SunShafts } from '../sunShafts';
import type { Grade } from './grade';
import { makeAirVolume, type AirVolume } from './airVolume';
import { uniform } from './shared';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { Fn, If, float, ivec2, mix, step, textureLoad, vec2, vec4 } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

/** Sun shafts marched through the shadow map (sunShafts.ts): the fourth step of the volumetrics slider, and only with sun shadows. */
export const shaftsOn = (g: GfxSettings) => (g.volumetrics ?? 2) >= (g.engine === 'next' ? 1 : 3) && g.shadows > 0;
/** Steps of a ray through the lit air (next chain) by the volumetrics slider. */
const AIR_STEPS = [0, 14, 22, 34];

/** One texel per camera: R = visible solar disc, G = shaft illumination. Filter only these lighting signals; never blend moving scene pixels. */
export class Air {
  /** light and shadow in the air (volumetrics 3 with sun shadows), else null; the game feeds it every frame */
  readonly shafts: SunShafts | null = null;
  /** the same object in the next chain: haze and lamps can be set */ readonly volume: AirVolume | null = null;
  /** how much of the sun's disc is visible */ readonly solar: N = float(1);
  private lit: N = null; private meter?: { begin(dt: number): void; end(): void }; private own: { dispose?: () => void }[] = [];

  constructor(renderer: THREE.WebGPURenderer, camera: THREE.PerspectiveCamera, gfx: GfxSettings, grade: Grade, depthNode: N, sunShadow: SunShadow | null, volume = false) {
    // After the bloom: the bloom would evaluate the composite a second time, and the shafts must not glow.
    if (shaftsOn(gfx) && sunShadow && depthNode) { if (volume) this.shafts = this.volume = makeAirVolume(depthNode, camera, sunShadow, gfx.airSteps ?? AIR_STEPS[Math.min(3, gfx.volumetrics ?? 2)], gfx.aa === 'smaa'); else this.shafts = makeSunShafts(depthNode, camera, sunShadow, (gfx.shaderDetail ?? 1) >= 2 ? 32 : 20); this.own.push(this.shafts); }
    const sunPosU: N = grade.godRays?.uniforms.sunPos ?? null, sunIntU: N = grade.godRays?.uniforms.intensity ?? null, flareU: N = grade.lens.flare, aspectU: N = grade.lens.aspect;
    if ((grade.godRays || this.shafts) && depthNode) {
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
        const current = vec2(sun.div(21), shafts && !volume ? shafts.mean() : 0);
        const previous = textureLoad(history, ivec2(0)).rg;
        return vec4(mix(previous, current, amount), 0, 1);
      })(), 1, 1, { depthBuffer: false, type: THREE.HalfFloatType });
      const reading = meter.sample(vec2(0.5)).level(0);
      this.solar = reading.r; this.lit = reading.g;
      let first = true, skipped = false;
      this.meter = {
        begin(dt) {
          const active = !!shafts || (sunIntU?.value ?? 0) > 0 || flareU.value > 0;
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
      this.own.push(meter, history);
    }
  }
  /** the picture with the shafts in it */
  apply(col: N): N { return this.shafts ? this.shafts.apply(col, this.lit) : col; }
  begin(dt: number) { this.meter?.begin(dt); }
  end() { this.meter?.end(); }
  dispose() { for (const d of this.own) d.dispose?.(); this.own.length = 0; }
}
