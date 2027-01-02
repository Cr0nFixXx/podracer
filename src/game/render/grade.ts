// ===== Lens and grade of both post chains =====
// Moved out of post.ts unchanged (plan step 1B): drops on the lens, exhaust shimmer, speed blur, colour grade, screen-space rays and
// flare in one pass. No film grain. The uniforms live here because the game writes to them every frame.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import type { GfxSettings } from '../settings';
import type { SunShadow } from '../sunShadow';
import { VISOR_FIELD, visorTile } from '../visor';
import { macroTexture } from '../textures';
import { HEAT, heatRefract } from './heat'; // 3D-3-3b: the heat haze as a volume (behind HEAT.mode, default 0 = the old block below)

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const {
  Fn, If, Loop, abs, atan, clamp, dot, exp, float, fract, interleavedGradientNoise, ivec2, length, luminance, max, min, mix, oneMinus, pow,
  screenCoordinate, screenUV, sin, smoothstep, step, texture, textureLoad, textureSize, uniform, vec2, vec3, vec4,
} = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
const ssInv = (a: number, b: number, x: N) => oneMinus(smoothstep(b, a, x));

export interface PostEnv { /** id of the world, for its colour correction */ world?: string; rain?: number; flare?: boolean; lakes?: boolean; ice?: boolean; /** the sun shadows, for the sun shafts */ sunShadow?: SunShadow | null; /** the sun itself, for the contact shadows */ sun?: THREE.DirectionalLight | null }
export type CineUniforms = { uniforms: { time: { value: number }; speed: { value: number }; boost: { value: number }; damage: { value: number }; flash: { value: number }; flow: { value: number } } };
export type GodRays = { uniforms: { sunPos: { value: THREE.Vector2 }; intensity: { value: number } } };
/** Session 11 lens effects: sun glare/flare strength, viewport aspect, rain droplets on the lens (0..1), sun colour */
export type Lens = { flare: { value: number }; aspect: { value: number }; rain: { value: number }; sunColor: { value: THREE.Color } | null; /** colour of the drops (white = water; Malastare: methane green) */ rainTint: { value: THREE.Color }; /** ice that grows from the rim of the lens, 0 … 1 (null: this world has no frost) */ frost: { value: number } | null };
/** Projected tail segments: six player nozzles and one per bank for two rivals. */
export type Heat = { plumes: { value: THREE.Vector4 }[]; tails: { value: THREE.Vector2 }[]; strength: { value: number } };

export class Grade {
  readonly cine: CineUniforms; readonly godRays: GodRays | null = null; readonly lens: Lens; readonly heat: Heat | null = null;
  readonly flareOn: boolean;
  private readonly lensOn: boolean; private readonly rainOn: boolean;
  /** `depth` = whether a depth texture is there to test the sun against */
  constructor(camera: THREE.PerspectiveCamera, private gfx: GfxSettings, env: PostEnv, depth: boolean) {
    this.lensOn = gfx.lensFx ?? true; this.flareOn = this.lensOn && !!env.flare; this.rainOn = this.lensOn && (gfx.lensDrops ?? true) && (env.rain ?? 0) > 0.05;
    this.cine = { uniforms: { time: uniform(0), speed: uniform(0), boost: uniform(0), damage: uniform(0), flash: uniform(0), flow: uniform(0) } }; // flow = accumulated airstream phase for lens drops
    let sunColor: N = null;
    if ((gfx.godRays || this.flareOn) && depth) {
      sunColor = uniform(new THREE.Color(1.0, 0.9, 0.72));
      this.godRays = { uniforms: { sunPos: uniform(new THREE.Vector2(0.5, 0.5)), intensity: uniform(0) } };
    }
    this.lens = { flare: uniform(0), aspect: uniform(camera.aspect), rain: uniform(env.rain ?? 0), sunColor, rainTint: uniform(new THREE.Color(1, 1, 1)), frost: this.lensOn && (gfx.lensDrops ?? true) && env.ice && gfx.engine === 'next' ? uniform(0) : null };
    if (this.lensOn) HEAT.bind(camera, () => this.cine.uniforms.time.value, () => this.heat?.strength.value ?? 0); // 3D-3-3b: the volume writes its frame for this camera, the game clock and the strength the game smooths (read only with HEAT.mode 1)
    if (this.lensOn) this.heat = { plumes: Array.from({ length: 10 }, () => uniform(new THREE.Vector4(-2, -2, 25, 0))), tails: Array.from({ length: 10 }, () => uniform(new THREE.Vector2())), strength: uniform(0) };
  }

  /** Single-pass cinematic grading + speed blur + god rays (ZERO film grain). `src` = the finished HDR picture as a texture, `solar` =
   *  how much of the sun's disc is visible (volumetrics.ts). */
  build(src: N, depthTex: THREE.Texture | N | null, solar: N): N {
    const { gfx, lensOn, flareOn, rainOn } = this, u = this.cine.uniforms as N;
    const sunPosU: N = this.godRays?.uniforms.sunPos ?? null, sunIntU: N = this.godRays?.uniforms.intensity ?? null, sunColU: N = this.lens.sunColor;
    const flareU: N = this.lens.flare, aspectU: N = this.lens.aspect, rainU: N = this.lens.rain, rainTintU: N = this.lens.rainTint;
    const heatP: N[] = this.heat?.plumes ?? [], tails: N[] = this.heat?.tails ?? [], heatS: N = this.heat?.strength ?? null;
    const motion = gfx.motionBlur, cineOn = gfx.cinematic, vignette = gfx.cinematic ? 0.82 : 0.26;
    const hasRays = !!(gfx.godRays && depthTex);
    return Fn(() => {
      const uvv = screenUV; const c = uvv.sub(0.5); const r = length(c);
      let uvS: N = uvv, dropM: N = null, rim: N = null;
      if (rainOn) {
        const asp = vec2(aspectU, 1), cc = c.mul(asp), rr = max(length(cc), 0.0001);
        const speed = smoothstep(0.16, 0.72, u.speed);
        const wet = clamp(rainU, 0, 1);
        // Decode a premultiplied patch. Each drop has a different birth time;
        // a weather change fades the patch rather than switching cells on/off.
        const patch = (texel: N, clock: N) => {
          const seed = texel.a.div(max(texel.b, 0.00392));
          const age = fract(clock.add(seed));
          const life = smoothstep(0, 0.064, age).mul(ssInv(1, 0.68, age));
          const amount = life.mul(smoothstep(0, 0.47, wet)).mul(wet.mul(0.34).add(0.66));
          return vec3(texel.rg.sub(128 / 255).mul(2), texel.b).mul(amount);
        };
        const fine = gfx.engine === 'next', [across, down] = fine ? VISOR_FIELD.fine : VISOR_FIELD.classic; // (small drops in the next chain, plan step 1L)
        const field = vec2(1 / across, 1 / down);
        const beads = patch(texture(visorTile(false, fine), cc.mul(field).add(0.5)), u.time.mul(0.215));
        const moving = visorTile(true, fine);
        const gravityUV = vec2(cc.x.add(sin(cc.y.mul(9)).mul(0.013)), cc.y.sub(u.time.mul(0.206)));
        const gravity = patch(texture(moving, gravityUV.mul(field).add(0.23)), u.time.mul(0.33));
        // A continuous polar lookup carries curved trails outwards without
        // repeating a slot every twelve degrees. Fixed LOD across the seam.
        const angle = atan(cc.y, cc.x.add(0.00001)).div(Math.PI*2).add(0.5);
        const airUV = vec2(angle.add(sin(rr.mul(6)).mul(0.006)), rr.mul(1.21).sub(u.flow.mul(0.44)));
        const flying = patch(texture(moving, airUV).level(0.72), u.flow.mul(0.43));
        const radial = cc.div(rr), tangent = vec2(radial.y.negate(), radial.x);
        const streak = vec3(tangent.mul(flying.x).add(radial.mul(flying.y)), flying.z).mul(smoothstep(0.15, 0.41, rr));
        // Wetness is uniform across a view, including the drying interval in a
        // tunnel. Skip the three visor samples only once the glass is dry.
        const drops = vec3(0).toVar();
        If(wet.greaterThan(0), () => {
          drops.assign(beads.mul(oneMinus(speed.mul(0.18))).add(mix(gravity, streak, speed))
            .mul(smoothstep(0.063, 0.44, rr).mul(0.62).add(0.38)));
        });
        const offset = clamp(drops.xy, -1, 1);
        dropM = clamp(drops.z, 0, 1);
        const slope = dot(offset, vec2(-0.41, 0.91));
        const fresnel = smoothstep(0.22, 0.71, length(offset));
        rim = smoothstep(0.14, 0.66, slope).mul(0.28).add(fresnel.mul(0.048));
        dropM = dropM.mul(0.42).add(fresnel.mul(0.56));
        // (a small lens bends the picture just as much, but over a shorter way; and it is clear glass, not a grey ball)
        if (fine) { dropM = dropM.mul(0.5); rim = rim.mul(0.8); }
        uvS = clamp(uvv.sub(offset.mul(fine ? 0.011 : 0.021).div(asp)), vec2(0.001), vec2(0.999));
      }
      // Frost (plan step 1L): needles of ice from the rim inwards, thick at the corners, the middle stays clear at any strength.
      let ice: N = null, needles: N = null;
      if (this.lens.frost) {
        const F = this.lens.frost as unknown as N, q = c.mul(vec2(aspectU, 1)), rimward = smoothstep(0.48, 1.0, length(q)); ice = float(0).toVar();
        const wide = texture(macroTexture(), q.mul(0.83).add(0.21)).level(0), thin = texture(macroTexture(), q.mul(3.4).add(wide.rg.mul(0.16))).level(0);
        const fine_ = texture(macroTexture(), q.mul(9.7).add(thin.rg.mul(0.22))).level(0); needles = thin.b.mul(0.62).add(fine_.b.mul(0.38)).toVar();
        ice.assign(smoothstep(0.6, 0.86, rimward.mul(F.mul(0.5).add(0.16)).add(needles.mul(0.62)).add(wide.b.mul(0.14)).sub(0.06)).mul(smoothstep(0, 0.2, rimward)).mul(smoothstep(0, 0.12, F)));
        uvS = clamp(uvS.sub(thin.rg.sub(0.5).mul(ice).mul(0.026)), vec2(0.001), vec2(0.999));
      }
      // Exhaust refraction uses the existing scene sample. Only pixels inside a projected plume need the distortion.
      if (lensOn && HEAT.mode && depthTex) {
        // 3D-3-3b: the same haze as a volume around the jet (render/heat.ts): only pixels whose scene depth lies BEHIND the plume bend, a pod or a wall in front stays sharp. No slot / strength 0 = exactly `clamp(uvS)`.
        uvS = heatRefract(uvv, uvS, depthTex, u.time, aspectU);
      } else if (lensOn) {
        const asp2 = vec2(aspectU, 1.0);
        // Distance to a finite exhaust axis. A rear view collapses the
        // projected segment to a stable radial field without a divide by zero.
        const weight = float(0).toVar();
        heatP.forEach((hp, i) => {
          // Ten slots cover the six-engine racer plus two rivals. Most frames
          // have only two active slots; an unused slot contributes exactly zero.
          If(hp.w.greaterThan(0), () => {
            const ray = tails[i].mul(asp2), point = uvv.sub(hp.xy).mul(asp2);
            const along = clamp(dot(point,ray).div(max(0.000001,dot(ray,ray))),0,1);
            const delta = point.sub(ray.mul(along)).mul(hp.z).mul(oneMinus(along.mul(0.32)));
            const spread = oneMinus(smoothstep(0.04, 2.55, dot(delta,delta)));
            weight.addAssign(spread.mul(hp.w).mul(oneMinus(along.mul(0.53))));
          });
        });
        const amt = clamp(weight, 0, 1.18).mul(heatS);
        const plume = uvv.mul(asp2);
        const curl = sin(plume.x.mul(137).add(plume.y.mul(73)).sub(u.time.mul(13)));
        const rise = plume.y.mul(186).add(u.time.mul(19)).add(curl.mul(2.6));
        const wob = vec2(sin(rise).add(sin(rise.mul(0.41).add(plume.x.mul(92))).mul(0.56)),
          sin(plume.x.mul(191).add(curl).sub(u.time.mul(12))).mul(0.83));
        const roll = sin(plume.y.mul(82).sub(plume.x.mul(91)).add(u.time.mul(10)).add(curl.mul(1.62)));
        const refracted = vec2(uvS).toVar();
        If(amt.greaterThan(0), () => {
          refracted.addAssign(wob.add(vec2(roll,roll.mul(0.32)).mul(0.51)).div(asp2).mul(amt).mul(0.0018));
        });
        uvS = clamp(refracted, vec2(0.001), vec2(0.999));
      }
      const base = vec3(src.sample(uvS).level(0).rgb).toVar();
      if (ice) base.assign(mix(base, vec3(0.86, 0.95, 1.06).mul(luminance(base).mul(0.7).add(0.09)).mul(needles.mul(1.5).add(0.42)), ice.mul(0.66)));
      if (motion) {
        const bs = u.speed.mul(smoothstep(0.27, 0.68, r)).mul(0.018);
        If(bs.greaterThan(0.0015), () => {
          const acc = vec3(base).toVar();
          Loop(4, ({ i }: { i: N }) => {
            const f = float(i).add(1.0).mul(0.25);
            acc.addAssign(src.sample(clamp(c.mul(oneMinus(bs.mul(f))).add(0.5), vec2(0.001), vec2(0.999))).level(0).rgb);
          });
          base.assign(acc.mul(0.2));
        });
      }
      let g: N = base;
      if (cineOn) {
        const ca = u.speed.mul(0.0013).add(u.damage.mul(0.004)).mul(smoothstep(0.33, 0.78, r));
        const caCol = vec3(base).toVar();
        If(ca.greaterThan(0.0005), () => {
          const uvR = clamp(uvv.sub(c.mul(ca).mul(1.6)), vec2(0.001), vec2(0.999));
          const uvB = clamp(uvv.add(c.mul(ca).mul(1.6)), vec2(0.001), vec2(0.999));
          caCol.assign(vec3(mix(base.r, src.sample(uvR).level(0).r, 0.7), base.g, mix(base.b, src.sample(uvB).level(0).b, 0.7)));
        });
        g = caCol;
        const l = luminance(g);
        g = mix(g, g.mul(vec3(0.93, 1.0, 1.07)), ssInv(0.4, 0.0, l).mul(0.3));
        g = mix(g, g.mul(vec3(1.05, 1.0, 0.93)), smoothstep(0.4, 1.2, l).mul(0.26));
        g = g.add(vec3(0.55, 0.82, 1.0).mul(u.boost).mul(smoothstep(0.34, 0.8, r)).mul(0.2));
        g = mix(g, vec3(l).mul(vec3(1.38, 0.4, 0.3)), u.damage.mul(smoothstep(0.25, 0.8, r)).mul(0.48));
      }
      if (hasRays) {
        const toSun = sunPosU.sub(uvv);
        const fall = ssInv(0.68, 0.0, length(toSun)).mul(sunIntU).mul(solar.mul(0.94).add(0.06));
        If(fall.greaterThan(0.008), () => {
          const dSz = vec2(textureSize(textureLoad(depthTex!)));
          const maxPx = ivec2(dSz.sub(vec2(1.0)));
          const stepUv = toSun.div(14.0);
          const cur = vec2(uvv.add(stepUv.mul(interleavedGradientNoise(screenCoordinate)))).toVar();
          const occSum = float(0.0).toVar(); const w = float(1.0).toVar();
          Loop(14, () => {
            cur.addAssign(stepUv);
            const inScr = step(0.0, cur.x).mul(step(cur.x, 1.0)).mul(step(0.0, cur.y)).mul(step(cur.y, 1.0));
            const px = clamp(ivec2(cur.mul(dSz)), ivec2(0), maxPx);
            const skyHit = step(0.99995, float(textureLoad(depthTex!, px))).mul(inScr);
            const sunCore = ssInv(0.16, 0.0, length(cur.sub(sunPosU)));
            occSum.addAssign(skyHit.mul(sunCore).mul(w));
            w.mulAssign(0.93);
          });
          g.addAssign(sunColU.mul(occSum.div(14.0)).mul(fall).mul(1.3));
        });
      }
      // ---- Sun glare + lens flare: soft veil, core glow, anamorphic streak and 4 ghosts on the sun→centre axis.
      if (flareOn && depthTex && sunPosU) {
        const I = flareU.mul(solar);
        const asp = vec2(aspectU, 1.0);
        const dS = uvv.sub(sunPosU).mul(asp); const dl = length(dS);
        let fl: N = sunColU.mul(exp(dl.mul(-3.4)).mul(0.2).add(exp(dl.mul(-24.0)).mul(0.42)));
        fl = fl.add(vec3(0.55, 0.75, 1.0).mul(exp(abs(dS.y).mul(-110.0)).mul(exp(abs(dS.x).mul(-2.6))).mul(0.2)));
        const axis = vec2(0.5).sub(sunPosU);
        const ghosts: [number, number, number, number, number, number][] = [[0.45, 0.035, 1.0, 0.7, 0.4, 0.07], [0.9, 0.06, 0.5, 0.9, 0.6, 0.05], [1.35, 0.022, 0.6, 0.7, 1.0, 0.08], [1.8, 0.1, 0.9, 0.6, 1.0, 0.035]];
        for (const [k, gr, cr, cg, cb, ga] of ghosts) {
          const gd = length(uvv.sub(sunPosU.add(axis.mul(k))).mul(asp));
          fl = fl.add(vec3(cr, cg, cb).mul(oneMinus(smoothstep(gr * 0.72, gr, gd))).mul(smoothstep(0.0, gr, gd).mul(0.7).add(0.3)).mul(ga));
        }
        const lit = vec3(g).toVar();
        If(flareU.greaterThan(0), () => { lit.addAssign(fl.mul(I)); });
        g = lit;
      }
      if (dropM) {
        const tint = mix(vec3(1), vec3(rainTintU), float(0.48));
        g = g.mul(mix(vec3(1), tint.mul(0.76), dropM)).add(tint.mul(rim));
      }
      g = g.mul(oneMinus(pow(r.mul(1.2), 2.6).mul(vignette * 0.7)));
      return vec4(max(min(g.add(vec3(1.0, 0.9, 0.8).mul(u.flash)), vec3(12.0)), vec3(0.0)), 1.0);
    })();
  }
}
