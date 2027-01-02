// ===== A ceiling of smoke over the lava world (step 2NZB, 2027-01-02, issue #43: "much darker and more threatening") =====
// Until now Mustafar had a photographed evening behind a grey filter: white fair-weather clouds and a golden sun over black rock. Here the land burns, and
// what rises from it closes the sky. The ceiling hangs at a real height in the world, not on the dome: it passes overhead as one drives, and it glows where a
// crater lies under it. Light comes from below, the sun is a dull patch, lightning stays inside the smoke. What is left of the picture is a narrow band
// over the horizon, and curtains of falling ash hang in front of it. Own design, one shared noise texture, no picture of its own.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { macroTexture } from '../textures';
import { uniform } from './shared';
import { TO_SUN } from './surface';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { abs, atan, cameraPosition, clamp, dot, exp, float, max, mix, oneMinus, pow, sin, smoothstep, texture, time, vec2, vec3 } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

/** A crater that throws light and ash up: place, height of its rim, size (1 = a mountain of some 300 m). */
export interface Vent { x: number; y: number; z: number; scale: number }
/** Craters the ceiling can glow over at once. */
export const DECK_VENTS = 4;
/** Height of the ceiling over the mean road (m), and how far away it meets the horizon. */
export const DECK = { high: 690, bend: 0.058 } as const;
/** What a crater throws on the smoke above it. Orange that has lost its yellow, never pure red. */
export const GLOW: [number, number, number] = [1, 0.262, 0.056];
/** Lightning inside the smoke. */
export const SPARK: [number, number, number] = [0.66, 0.74, 1];

export class SmokeDeck {
  /** brightness of the sky of this hour (the mean of the picture after its gain) */ readonly level = uniform(0.05);
  /** height of the ceiling in the world */ private readonly high = uniform(DECK.high as number);
  private readonly vents = Array.from({ length: DECK_VENTS }, () => uniform(new THREE.Vector4(0, 0, 1, 0)));
  /** place of the last flash and how bright it is right now */ private readonly bolt = uniform(new THREE.Vector3(0, 0, 0));
  /** 0 … 1: how strongly the craters work; a storm of ash hides their light */ readonly heat = uniform(1);

  place(vents: Vent[], roadY: number) {
    this.high.value = roadY + DECK.high;
    this.vents.forEach((v, i) => { const q = vents[i]; if (q) v.value.set(q.x, q.z, 290 + 220 * q.scale, 0.75 + 0.35 * q.scale); else v.value.set(0, 0, 1, 0); });
  }
  strike(x: number, z: number, power: number) { this.bolt.value.set(x, z, power); }

  /** Light of the craters on the underside of the smoke at a place of the land: a hot spot over the mouth (x) and a faint shine far round it (y). Breathes slowly,
   *  each at its own pace. Most of the ceiling gets none of it: black smoke is what makes the fire look like fire. */
  private fire(at: N): N {
    let sum: N = vec2(0);
    this.vents.forEach((v, i) => { const V = v as N, q = at.sub(V.xy), pulse = sin(time.mul(0.31 + i * 0.07).add(i * 2.1)).mul(0.2).add(sin(time.mul(0.83 - i * 0.05).add(i * 4.7)).mul(0.13)).add(0.74), r2 = dot(q, q).div(V.z.mul(V.z)); sum = sum.add(vec2(exp(r2.negate()), exp(r2.mul(-0.17))).mul(V.w).mul(pulse)); });
    return sum.mul(this.heat);
  }

  /** `clean` = the picture behind the smoke. `env` = for the reflections: seen from one fixed place, soft, without the flash. */
  over(d: N, clean: N, env: boolean): N {
    const mac = macroTexture(), up = max(d.y, 0), eye: N = env ? vec3(0, (this.high as N).sub(DECK.high), 0) : cameraPosition, far = max((this.high as N).sub(eye.y), 120).div(up.add(DECK.bend)), at = eye.xz.add(d.xz.mul(far)), wind = vec2(0.86, 0.51);
    const tap = (size: number, pace: number, off: N): N => { const q = texture(mac, at.mul(1 / size).add(wind.mul(time.mul(pace / size))).add(off)); return env ? q.level(3) : q; };
    /** billow: round bodies with narrow dark seams between them (the noise stays close to its middle, hence the gain) */ const puffy = (x: N): N => clamp(abs(x.mul(2).sub(1)).mul(2.3), 0, 1);
    // ---- the shape: broad sagging banks, rolls on them, and bodies of smoke on the rolls. Every size is bent by the one above it, so nothing repeats in rows; far away the small ones are gone
    const close = exp(far.mul(-1 / 5200)), wide = tap(8300, 11, vec2(0.13, 0.57)), w = wide.rg.sub(0.5), roll = tap(3100, 17, w.mul(0.62).add(0.31)), r = roll.rg.sub(0.5), bend = w.mul(0.9).add(r.mul(0.5)).add(0.71), puff = tap(1150, 23, bend), p = puff.rg.sub(0.5), lee = tap(1150, 23, bend.add(vec2(0.07, 0.042))), fine = tap(390, 31, r.mul(0.7).add(p.mul(0.4)).add(0.17));
    const b2 = mix(float(0.5), puffy(puff.r), close.mul(0.75).add(0.25)), b3 = mix(float(0.5), puffy(fine.r), close), low = clamp(wide.g.mul(0.5).add(roll.r.mul(0.62)).add(b2.mul(0.2)).add(b3.mul(0.09)).sub(0.3).mul(1.5), 0, 1); // 1 = hangs lowest and thickest
    const thin = oneMinus(smoothstep(0.24, 0.66, low)), seam = oneMinus(smoothstep(0.03, 0.3, b2)).mul(0.75).add(oneMinus(smoothstep(0.04, 0.34, b3)).mul(0.35)).mul(close.mul(0.8).add(0.2)).min(1), side = clamp(puff.r.sub(lee.r).mul(5.5), -1, 1).mul(close.mul(0.7).add(0.3));
    // ---- grey: what little of the day comes through, more where the smoke is thin and on one side of a body, next to none in the seams
    const sun = max(dot(d, TO_SUN), 0), day = float(this.level), grey = vec3(0.96, 0.97, 1).mul(day).mul(thin.mul(0.55).add(0.3).add(side.mul(0.2)).add(b2.mul(0.1)).mul(oneMinus(seam.mul(0.6))).max(0.05));
    const bruise = vec3(1, 0.6, 0.4).mul(day).mul(pow(sun, 30).mul(0.85).add(pow(sun, 520).mul(3.4))).mul(thin.mul(0.7).add(0.2)).mul(oneMinus(seam.mul(0.5))); // the sun: a dull patch, never a disc one has to look away from
    // ---- fire: the bodies over a crater catch it, the seams between them stay black
    const lit = this.fire(at), catch_ = b2.mul(0.6).add(b3.mul(0.25)).add(side.mul(0.25)).add(0.15).max(0), fire = vec3(...GLOW).mul(lit.x).mul(catch_.mul(0.135).add(0.008)).add(vec3(1, 0.215, 0.042).mul(lit.y).mul(catch_.mul(0.0085))).mul(oneMinus(seam.mul(0.8)));
    let deck: N = grey.add(bruise).add(fire);
    if (!env) { const B = this.bolt as N, q = at.sub(B.xy); deck = deck.add(vec3(...SPARK).mul(B.z).mul(exp(dot(q, q).mul(-1 / (1050 * 1050))).mul(1.5).add(exp(dot(q, q).mul(-1 / (3600 * 3600))).mul(0.14))).mul(thin.mul(0.5).add(b2.mul(0.3)).add(0.1)).mul(oneMinus(seam.mul(0.6))).mul(0.5)); }
    // ---- the band over the horizon: the picture, far darker, behind curtains of falling ash
    const turn = atan(d.z, d.x).div(2 * Math.PI), veil = texture(mac, vec2(turn.mul(3), up.mul(0.24).add(0.13))).level(env ? 3 : 1).r.mul(0.62).add(texture(mac, vec2(turn.mul(11).add(0.4), up.mul(0.5).add(0.6))).level(env ? 3 : 0.5).g.mul(0.38)), curtain = smoothstep(0.44, 0.62, veil);
    const band = clean.mul(mix(float(0.36), float(0.25), curtain)).add(vec3(...GLOW).mul(lit.x).mul(0.016)), closed = smoothstep(0.008, 0.115, up.add(veil.sub(0.5).mul(0.06)));
    return mix(band, deck, clamp(closed.mul(0.985), 0, 1));
  }
}
