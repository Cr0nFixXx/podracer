// ===== Lit air of the next chain (plan step 1G) =====
// Every view ray walks through the haze and asks the shadow boxes (cascades.ts) at each step whether the sun reaches it. What it adds up
// is light, not a painted beam: open country glows towards the sun, a canyon wall, an arch or a pod cuts its shadow out of the air, and a
// tunnel mouth throws a wedge of light into the dark. The haze itself (extinction and the colour of the distance) stays in the fog node of
// the materials (atmosphere.ts), so smoke and glass keep it too. Replaces the sun shafts of the classic chain and offers the same methods.
//  - Half resolution, steps close together near the camera and wide apart far out. The start of each ray changes from pixel to pixel and
//    from frame to frame; TRAA settles the rest. The composite takes only neighbours whose rays end at a similar distance.
//  - Lamps (nozzles, binder) glow in the haze by a closed formula: no march, no shadow, a few terms per pixel.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import type { ShadowMapRef } from '../sunShadow';
import type { SunShafts } from '../sunShafts';
import { macroTexture } from '../textures';
import { makeFogBodies, makeStormFront, type FogBodies, type StormFront } from './localFog';
import { uniform } from './shared';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { Fn, If, Loop, abs, atan, clamp, dot, exp, float, getViewPosition, interleavedGradientNoise, length, max, min, mix, oneMinus, pow, rtt, screenCoordinate, screenUV, smoothstep, sqrt, step, texture, textureSize, vec2, vec3, vec4 } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

/** How far a ray is walked (m): inside the far shadow box also when the camera looks back. */
export const AIR_REACH = 520;
/** Height (1/m) over which the haze of the valleys thins out – the same as in atmosphere.ts. */
const THIN = 0.022;
/** The most light the air may add, in parts of the sun colour: looking into the sun through thick haze must not burn out. */
const AIR_MAX = 0.3;
/** Share of it that also lies over the open sky: the photograph already holds the glow of its own air. */
const OVER_SKY = 0.2;
/** Lamps in the haze. */ export const AIR_LAMPS = 4;

export interface AirVolume extends SunShafts {
  /** light of a lightning flash in the haze, colour times strength (black = none) */ readonly flash: THREE.Color;
  /** haze per metre far up and on the valley floor, the height of that floor, strength of the drifting banks (0..1) */
  medium(clear: number, valley: number, floor: number, banks: number): void;
  /** mist that lies at a place, and the wall of a storm (localFog.ts) */ readonly bodies: FogBodies; readonly front: StormFront;
  /** share of the steps along each ray, the governor takes some away (dynRes.ts) */ ease(share: number): void;
  /** a lamp glowing in the haze; colour black = off */ lamp(i: number, at: THREE.Vector3 | null, colour?: THREE.Color, gain?: number): void;
}

export function makeAirVolume(depthNode: N, camera: THREE.PerspectiveCamera, shadows: { maps(): ShadowMapRef[] }, steps: number, temporal: boolean): AirVolume {
  /** (a number the card reads, not one in the shader: the governor of plan step 4E takes steps away while it runs) */ const count = uniform(steps, 'int');
  const sunDir = uniform(new THREE.Vector3(0, 1, 0)), sunCol = uniform(new THREE.Color(1, 1, 1)), strength = uniform(0), tick = uniform(0), flash = uniform(new THREE.Color(0, 0, 0));
  const clear = uniform(0.0004), valley = uniform(0.0008), floor = uniform(0), banks = uniform(0.3), drift = uniform(new THREE.Vector2());
  const camWorld = uniform(camera.matrixWorld), projInv = uniform(camera.projectionMatrixInverse), bias = [uniform(0), uniform(0)];
  const lamps = Array.from({ length: AIR_LAMPS }, () => ({ at: uniform(new THREE.Vector3()), colour: uniform(new THREE.Color(0, 0, 0)) }));
  const state = { built: false, maps: [] as ShadowMapRef[], lit: false };
  const ray = () => { const vp = getViewPosition(screenUV, depthNode.sample(screenUV).r, projInv), dist = max(length(vp), 1e-3).toVar(); return { dist, ro: camWorld.mul(vec4(0, 0, 0, 1)).xyz, dir: camWorld.mul(vec4(vp.div(dist), 0)).xyz.toVar() }; };

  const far = (at: N): N => max(length(getViewPosition(at, depthNode.sample(at).r, projInv)), 1e-3);
  const bodies = makeFogBodies(), front = makeStormFront(ray, far, sunDir, sunCol.mul(strength), { tick });

  const march = Fn(() => {
    const maps = shadows.maps(); state.built = true; state.maps = maps; if (!maps.length) return vec4(0, 0, 0, 1);
    const mats = maps.map(m => uniform(m.matrix)), { dist, ro, dir } = ray(), reach = min(dist, AIR_REACH).toVar();
    const look = (k: number, p: N): N => { const c = mats[k].mul(vec4(p, 1)), map = texture(maps[k].depth, vec2(c.x, oneMinus(c.y))), layer = maps[k].layer; return (layer === undefined ? map : map.depth(layer)).compare(c.z.add(bias[k])); };
    const inside = (k: number, p: N): N => { const c = mats[k].mul(vec4(p, 1)); return max(abs(c.x.sub(0.5)), abs(c.y.sub(0.5))); };
    const mu = dot(dir, sunDir), hg = (g: number): N => float((1 - g * g) / (4 * Math.PI)).div(pow(max(float(1 + g * g).sub(mu.mul(2 * g)), 1e-3), 1.5));
    const phase = hg(0.74).mul(0.62).add(hg(0.12).mul(0.38)), jit = interleavedGradientNoise(screenCoordinate.xy.add(tick.mul(5.588238)));
    const through = float(1).toVar(), lit = float(0).toVar(), all = float(0).toVar(), prev = float(0).toVar();
    Loop({ start: TSL.int(0), end: count, type: 'int', condition: '<' }, ({ i }: { i: N }) => {
      const a = float(i).add(1).div(float(count)), t1 = reach.mul(a.mul(a)), dt = t1.sub(prev).toVar(), p = ro.add(dir.mul(prev.add(dt.mul(jit)))).toVar(); prev.assign(t1);
      const m = texture(macroTexture(), p.xz.mul(0.0019).add(drift)).level(0), bank = mix(float(1), clamp(m.r.mul(1.5).add(m.g.mul(0.9)).sub(0.32), 0.15, 2.1), banks);
      const haze = clear.add(valley.mul(exp(max(p.y.sub(floor), 0).mul(-THIN)))).mul(bank), keep = exp(haze.mul(dt).negate()).toVar(), here = through.mul(oneMinus(keep));
      const sun = float(1).toVar();
      if (maps.length > 1) If(inside(0, p).lessThan(0.48), () => { sun.assign(look(0, p)); }).Else(() => { If(inside(1, p).lessThan(0.49), () => { sun.assign(look(1, p)); }); });
      else If(inside(0, p).lessThan(0.49), () => { sun.assign(look(0, p)); });
      lit.addAssign(here.mul(sun)); all.addAssign(here); through.mulAssign(keep);
    });
    return vec4(lit.mul(phase), all.mul(phase), through, dist.div(4000).min(1));
  });
  const rt = rtt(march(), null, null, { resolutionScale: 0.5, depthBuffer: false, type: THREE.HalfFloatType });

  return {
    ease(share: number) { count.value = Math.max(8, Math.round(steps * share)); },
    flash: flash.value as THREE.Color,
    mean: () => float(0),
    apply(prev: N) {
      return Fn(() => {
        const { dist, ro, dir } = ray(), texel = vec2(1).div(vec2(textureSize(rt, 0))), sum = float(0).toVar(), air = float(0).toVar(), ws = float(0).toVar(), end = dist.div(4000).min(1);
        for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) {
          const s = rt.sample(screenUV.add(vec2(x, y).mul(texel))).level(0), w = exp(abs(s.a.sub(end)).div(end.mul(0.07).add(0.0002)).negate()).add(1e-3).mul((2 - Math.abs(x)) * (2 - Math.abs(y)) / 16);
          sum.addAssign(s.r.mul(w)); air.addAssign(s.g.mul(w)); ws.addAssign(w);
        }
        const open = step(0.9999, end), asked = sum.div(ws).mul(strength), light = oneMinus(exp(asked.div(-AIR_MAX))).mul(AIR_MAX).mul(mix(float(1), float(OVER_SKY), open));
        // (a flash comes from the whole cloud deck, not from the sun: all the air on the way glows for a moment, shadow or not)
        const c = vec3(prev.rgb).toVar(); front.lay(c, dist, flash);
        c.addAssign(sunCol.mul(light).add(flash.mul(oneMinus(exp(air.div(ws).mul(-6))).mul(0.5))));
        // (lit over all air on the way: the share of it the sun reaches, so a rock cuts its shadow out of the mist as well)
        bodies.lay(c, { ro, dir, dist, lit: sum.add(1e-6).div(air.add(1e-6)), sun: sunCol.mul(strength), mu: dot(dir, sunDir), drift, flash });
        // ∫ 1/(h² + s²) ds along the ray: the glow of a point lamp in even haze
        for (const l of lamps) {
          const o = l.at.sub(ro), b = dot(o, dir), h = sqrt(max(dot(o, o).sub(b.mul(b)), 0.05));
          c.addAssign(l.colour.mul(atan(min(dist, 260).sub(b).div(h)).add(atan(b.div(h))).div(h)).mul(smoothstep(0, 1, valley.add(clear).mul(260)).mul(0.03).add(0.006)));
        }
        // (test picture, harness query `shaftdbg`: red = lit air, green = all air, blue = what comes through)
        if ((globalThis as { __SHAFT_DEBUG?: boolean }).__SHAFT_DEBUG) { const s = rt.sample(screenUV).level(0); return vec4(vec3(s.r.mul(4), s.g.mul(4), s.b), 1); }
        return vec4(c, 1);
      })();
    },
    set(dir, colour, k) {
      sunDir.value.copy(dir); sunCol.value.copy(colour); strength.value = k; state.maps.forEach((m, i) => { bias[i].value = m.shadow.bias; });
      const now = performance.now() * 1e-3; drift.value.set(now * 0.0021, now * 0.0012); tick.value = temporal ? (tick.value + 1) % 64 : 0;
      rt.autoUpdate = !state.built || k > 0.003;
    },
    medium(c, v, f, b) { clear.value = c; valley.value = v; floor.value = f; banks.value = b; },
    lamp(i, at, colour, gain = 1) { const l = lamps[i]; if (!l) return; if (!at || !colour) { l.colour.value.setRGB(0, 0, 0); return; } l.at.value.copy(at); l.colour.value.copy(colour).multiplyScalar(gain); },
    get pending() { return state.built && state.maps.length === 0; },
    pass: rt, bodies, front,
    dispose() { rt.dispose(); front.dispose(); },
  };
}
