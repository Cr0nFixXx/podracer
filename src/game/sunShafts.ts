// ===== Sun shafts: flicker-free volumetric light & shadow in the air (2026-12-05; reworked 2026-12-21) =====
// Walks every half-resolution view ray through the sun's shadow map(s) and accumulates the lit share of the air.
//  - Near air weighs more: air at distance t counts e^(-t / SHAFT_L), importance-sampled with interleaved gradient
//    noise and reconstructed with a depth-aware 3×3 bilateral filter (reusing the centre tap for `b`).
//  - 2026-12-21 flicker fix & Ultra perf win: the old composite averaged 6 taps of a mipmapped HalfFloat RTT (`scene`)
//    and switched `mouth` / `beam` / `shade` across narrow thresholds ([0.1, 0.35], [0.35, 0.7], [0.5, 0.8]).
//    Exiting a tunnel (measured +21.5 -> +0.3 luma in 8 m / 66 ms) or passing under a rock arch/gantry (which briefly
//    covered the top mip taps with `r = 0`) caused a sudden bright daytime flash across the entire frame!
//    Now:
//      1. `generateMipmaps: false` (eliminates ~9 GPU mipmap blit passes + 6 full-res mip taps/pixel).
//      2. `mouth` (golden sunlit veil in a tunnel/cave opening) is driven by the camera's smooth, real distance inside
//         an opaque tunnel (`mouthU`, 0 under arches, smoothly tapering to 0 from 48 m -> 6 m before the exit portal)
//         and attenuated on already-bright pixels so the exit never overshoots the actual daylight outside.
//      3. `beam` (canyon/forest/arch sunbeams) is strictly per-ray and continuous in front of genuinely dark/shadowed
//         surfaces — completely invariant to an arch crossing the top of the screen, and 0 on bright ground/sky.
//      4. `shade` (subtle dark crepuscular shadow wedges behind arches/spires) applies softly only over mid/bright
//         backgrounds outside tunnels (`1 - coverU`), gently capped so nothing pops or crushes dark interiors.
//      5. `c.z` is bounded to [0, 1], with early-outs for `air <= 0.002` (march) and `strength <= 0.003` (composite).
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { CSM_FAR, CSM_SPLIT, type ShadowMapRef } from './sunShadow';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { Fn, If, Loop, abs, clamp, dot, exp, float, getViewPosition, interleavedGradientNoise, length, log, luminance, max, min, oneMinus, pow, rtt, screenCoordinate, screenUV, smoothstep, step, texture, textureSize, uniform, vec2, vec3, vec4 } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

/** The air at distance t counts e^(−t / SHAFT_L): after this many metres it counts a good third. */
export const SHAFT_L = 110;
/** Cascaded shadows: how far the rays are walked, metres (the far cascade shades up to CSM_FAR and fades over its last quarter). */
export const SHAFT_REACH_CSM = 420;
/** One shadow map: how far the rays are walked, in half widths of the map's box. */
export const SHAFT_REACH_BOX = 1.35;
/** Forward scattering: 0 = isotropic, towards 1 = strongly peaked towards the sun. */
const SHAFT_G = 0.55;
/** Peak volumetric in-scattering gain before soft exponential compression to `SHAFT_MAX`. */
export const SHAFT_GLOW = 2.0;
/** Soft ceiling on added sun-coloured light (no overexposure, no exit overshoot). */
export const SHAFT_MAX = 0.24;
/** Subtle crepuscular shadow-wedge attenuation gain over bright sunlit backgrounds (capped at 0.26). */
export const SHAFT_SHADE = 0.48;
/** Light is added in front of surfaces up to SHAFT_FAR[0] metres away, fading to 0 at SHAFT_FAR[1] (never on the sky). */
export const SHAFT_FAR = [400, 1500] as const;

export interface SunShafts {
  /** the colour with the shafts in it (`prev` = the picture so far, a vec4 node) */
  apply(prev: N): N;
  /** every frame, before the picture is drawn: direction to the sun, its colour, strength (0 = pass skipped),
   *  optional smooth tunnel-mouth factor (0..1, 0 under arches & at exit) and tunnel cover (0..1). */
  set(sunDir: THREE.Vector3, sunColor: THREE.Color, strength: number, mouth?: number, cover?: number): void;
  /** the pass was built before the shadow maps existed (it draws nothing): build the post-processing chain anew once they do */
  readonly pending: boolean;
  /** the half-resolution pass itself, an RTT node (r = lit share, g = air, b = phase × known share) */
  readonly pass: N;
  dispose(): void;
}

/** `depthNode` = the depth of the scene pass, `shadows.maps()` is asked when the pass is built, `steps` = shadow lookups per ray. */
export function makeSunShafts(depthNode: N, camera: THREE.PerspectiveCamera, shadows: { maps(): ShadowMapRef[] }, steps: number): SunShafts {
  const sunDir = uniform(new THREE.Vector3(0, 1, 0)), sunCol = uniform(new THREE.Color(1, 1, 1));
  const strength = uniform(0), reach = uniform(SHAFT_REACH_CSM), mouthU = uniform(0), coverU = uniform(0);
  const camWorld = uniform(camera.matrixWorld), projInv = uniform(camera.projectionMatrixInverse);
  const bias = [uniform(0), uniform(0)];
  const state = { built: false, maps: [] as ShadowMapRef[] };
  const hit = () => { const vp = getViewPosition(screenUV, depthNode.sample(screenUV).r, projInv); return { vp, dist: max(length(vp), 1e-3) }; };
  const airTo = (dist: N) => oneMinus(exp(clamp(dist.sub(0.6), 0.0, reach).div(-SHAFT_L)));

  const march = Fn(() => {
    const maps = shadows.maps(); state.built = true; state.maps = maps;
    if (!maps.length) return vec4(0.0, 0.0, 0.0, 1.0);
    const mats = maps.map(m => uniform(m.matrix));
    const { vp, dist } = hit();
    const ro = camWorld.mul(vec4(0.0, 0.0, 0.0, 1.0)).xyz, dir = camWorld.mul(vec4(vp.div(dist), 0.0)).xyz;
    const air = airTo(dist), cosV = vp.z.negate().div(dist);
    const tap = (k: number, p: N, soft: boolean) => {
      const c = mats[k].mul(vec4(p, 1.0)), uv = vec2(c.x, oneMinus(c.y));
      const edge = max(abs(uv.x.sub(0.5)), abs(uv.y.sub(0.5))).mul(2.0);
      const inZ = step(0.0, c.z).mul(step(c.z, 1.0));
      const w = (soft ? oneMinus(smoothstep(0.76, 0.97, edge)) : step(edge, 0.995)).mul(inZ);
      return vec2(texture(maps[k].depth, clamp(uv, vec2(0.0), vec2(1.0))).compare(c.z.add(bias[k])).mul(w), w);
    };
    const jit = interleavedGradientNoise(screenCoordinate), lit = vec2(0.0).toVar();
    If(air.greaterThan(0.002), () => {
      Loop(steps, ({ i }: { i: N }) => {
        const t = log(oneMinus(float(i).add(jit).div(steps).mul(air))).mul(-SHAFT_L);
        const p = ro.add(dir.mul(t));
        if (maps.length > 1) If(t.mul(cosV).lessThan(CSM_FAR * CSM_SPLIT * 0.97), () => { lit.addAssign(tap(0, p, false)); }).Else(() => { lit.addAssign(tap(1, p, false)); });
        else lit.addAssign(tap(0, p, true));
      });
    });
    const mu = dot(dir, sunDir), g = SHAFT_G;
    const phase = pow(float((1 - g) * (1 - g)).div(float(1 + g * g).sub(mu.mul(2 * g))), 1.5).mul(0.8).add(0.2);
    return vec4(lit.x.div(max(lit.y, 1e-3)), air, phase.mul(lit.y.div(steps)), 1.0);
  });
  // No mipmap chain needed: saves ~9 fullscreen blit passes per frame and eliminates the screen-mean flicker!
  const rt = rtt(march(), null, null, { resolutionScale: 0.5, depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter });

  return {
    apply(prev: N) {
      return Fn(() => {
        const b = prev.rgb;
        // Keep depthNode.sample in uniform control flow for strict WGSL validity
        const dist = hit().dist, air = airTo(dist);
        const out = vec3(b).toVar();
        const dbg = !!(globalThis as { __SHAFT_DEBUG?: boolean }).__SHAFT_DEBUG;
        If(strength.greaterThan(0.003), () => {
          const size = vec2(textureSize(rt)), texel = vec2(1.0).div(size);
          let sum: N = float(0.0), ws: N = float(0.0), centerB: N = float(0.0);
          for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) {
            const s = rt.sample(screenUV.add(vec2(x, y).mul(texel))).level(0);
            if (x === 0 && y === 0) centerB = s.b;
            const w = max(oneMinus(abs(s.g.sub(air)).div(0.06)), 0.02).mul((2 - Math.abs(x)) * (2 - Math.abs(y)) / 16);
            sum = sum.add(s.r.mul(w)); ws = ws.add(w);
          }
          const share = clamp(sum.div(ws), 0.0, 1.0), lum = luminance(b);
          const k = centerB.mul(air).mul(strength);
          if (dbg) {
            out.assign(vec3(share, mouthU, air));
          } else {
            // Smooth, strictly continuous per-ray scattering (zero global screen-mean threshold flip!)
            const mouth = mouthU.mul(oneMinus(smoothstep(0.18, 0.85, lum))).mul(0.55);
            const beam = oneMinus(smoothstep(0.02, 0.22, lum)).mul(0.42);
            const glow = k.mul(share).mul(max(mouth, beam)).mul(oneMinus(smoothstep(SHAFT_FAR[0], SHAFT_FAR[1], dist))).mul(SHAFT_GLOW);
            const shade = min(k.mul(oneMinus(share)).mul(oneMinus(coverU)).mul(smoothstep(0.14, 0.65, lum)).mul(SHAFT_SHADE), 0.26);
            out.assign(b.mul(oneMinus(shade)).add(sunCol.mul(oneMinus(exp(glow.div(-SHAFT_MAX))).mul(SHAFT_MAX))));
          }
        });
        return vec4(out, 1.0);
      })();
    },
    set(dir, col, k, mouth = 0, cover = 0) {
      sunDir.value.copy(dir); sunCol.value.copy(col); strength.value = k;
      mouthU.value = THREE.MathUtils.clamp(mouth, 0, 1);
      coverU.value = THREE.MathUtils.clamp(cover, 0, 1);
      const m = state.maps;
      for (let i = 0; i < m.length; i++) bias[i].value = m[i].shadow.bias;
      if (m.length) reach.value = m.length > 1 ? SHAFT_REACH_CSM : SHAFT_REACH_BOX * (m[0].shadow.camera as THREE.OrthographicCamera).right;
      rt.autoUpdate = !state.built || k > 0.003;
    },
    get pending() { return state.built && !state.maps.length; },
    pass: rt,
    dispose() { rt.dispose?.(); },
  };
}
