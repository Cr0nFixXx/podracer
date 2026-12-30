// ===== Surface core of the next chain (plan step 1H) =====
// Building blocks that every ground and rock material shares: relief with real depth, and a gloss that does not flicker.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { TUNE } from './tuning';
import { uniform } from './shared';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { Break, Fn, If, Loop, abs, cameraPosition, clamp, cos, dFdx, dFdy, dot, float, length, max, min, mix, normalWorldGeometry, normalize, oneMinus, positionWorld, smoothstep, sqrt, texture, time, vec2, vec3 } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

/** On in every race of the next chain since 2026-12-25. The harness turns it off with `core=0`, the shader check with `CORE=0`: the ground as it
 *  was before plan step 1H, for comparisons. */
export const surfaceCore = (): boolean => (globalThis as { __SURFACE_CORE?: boolean }).__SURFACE_CORE !== false;

/** Direction to the light of the sky (sun or moon) in the world. The game sets it once per picture, every material reads the same one. */
export const TO_SUN: { value: THREE.Vector3 } & N = uniform(new THREE.Vector3(0, 1, 0));

/** Wetness of the ground (0 dry … 1 soaked) and the colour of what falls, for every material of a race. Set by the game. */
export const WEATHER: { wet: { value: number }; tint: { value: THREE.Color } } = { wet: uniform(1), tint: uniform(new THREE.Color(1, 1, 1)) };

/** Porous ground drinks water and turns dark, dense stone hardly changes. `dry` = the roughness of the dry surface, it tells which it is.
 *  Returns the factor on the colour. */
export const soaked = (wet: N, dry: N): N => oneMinus(wet.mul(mix(float(0.16), float(0.58), smoothstep(0.35, 0.92, dry))));

/** Slope (x, z) of the small waves wind drives over a puddle: three trains, 31 to 11 cm long. `foot` = metres one pixel covers, they end where
 *  a pixel no longer resolves them. */
export function poolWaves(at: N, foot: N): N {
  let slope: N = vec2(0, 0);
  for (const [length_, turn, height] of [[0.31, 0.35, 0.0011], [0.19, -0.42, 0.0006], [0.11, 0.95, 0.00028]]) {
    const k = 2 * Math.PI / length_, d = vec2(Math.cos(turn), Math.sin(turn));
    slope = slope.add(d.mul(cos(dot(at, d).mul(k).sub(time.mul(Math.sqrt(9.81 * k)))).mul(height * k)));
  }
  return slope.mul(oneMinus(smoothstep(0.015, 0.06, foot)));
}

/** Water that ran down steep rock leaves darker, smoother streaks: they start under ledges and hold on to hollows. `up` = y of the normal of the
 *  mesh, `flat` = its (x, z), `wobble` 0 … 1 bends them, `hollow` 0 (raised) … 1 (deep). One read of the coarse noise. */
export function runoff(noise: THREE.Texture, at: N, up: N, flat: N, wobble: N, hollow: N): N {
  const along = at.x.add(at.z).mul(0.7071), across = at.x.sub(at.z).mul(0.7071);
  const face = mix(along, across, smoothstep(0.35, 0.65, abs(flat.x.add(flat.y)).mul(0.7071).div(max(length(flat), 0.05))));
  const run = texture(noise, vec2(face.mul(0.115).add(wobble.mul(0.09)), at.y.mul(0.0061)));
  return smoothstep(0.54, 0.83, run.g.mul(0.62).add(run.b.mul(0.38))).mul(oneMinus(smoothstep(0.12, 0.45, clamp(up, 0, 1)))).mul(hollow.mul(0.45).add(0.55)).mul(TUNE.grime as unknown as N).min(1);
}
export const RUNOFF_TINT = [0.60, 0.55, 0.52] as const;

/** The brightest gloss a pixel can still show: where the relief turns faster than one pixel resolves, the surface is rougher as a whole.
 *  Without it wet stone and packed sand sparkle at random while driving (Tokuyoshi & Kaplanyan 2019, the two constants are theirs).
 *  three does the same for the shape of a mesh, but not for its normal map. `tilt` = that relief (xy of the normal), NOT `normalView`:
 *  read from a roughness it makes three write the normal twice into one shader, and WebGPU refuses it. */
export function calmGloss(rough: N, tilt: N, share: N = float(1)): N { // (`share`: how much of the relief is left, 0 = polished)
  const dx = dFdx(tilt), dy = dFdy(tilt), spread = min(dot(dx, dx).add(dot(dy, dy)).mul(share).mul(share).mul(0.5), 0.18), a = rough.mul(rough);
  return sqrt(sqrt(clamp(a.mul(a).add(spread), 0, 1)));
}

/** Depth of all relief, 0 = flat (live, for comparisons). */
export const RELIEF: { value: number } & N = uniform(1);
/** How far relief reaches from the eye (m, from … to), steps of the look into it and of the look back to the sun. */
export const RELIEF_REACH = [13, 25] as const;
const LOOK = 10, BACK = 4;

/** How much of the sun a hollow loses to its own surroundings, 0 … 0.85. `base` = how deep the point lies (0 top … 1 bottom), `low` = how deep
 *  the relief is where the ray has climbed that far. `gain` = how many times the heights would fit into 0 … 1, see `heightSpan`. */
export function selfShadow(base: N, low: (climbed: N) => N, gain = 1): N {
  const block = float(0).toVar();
  Loop({ start: 1, end: BACK + 1 }, ({ i }: { i: N }) => {
    const climbed = base.mul(float(i).div(BACK + 1)).toVar();
    block.assign(max(block, base.sub(climbed).sub(low(climbed))));
  });
  return smoothstep(0.03, 0.26, gain === 1 ? block : block.mul(gain)).mul(0.85);
}

export interface ReliefOptions {
  /** height 0 … 1 at a point moved by `move` metres (x, z); has to bring its own gradients, it is read inside a loop */ height: (move: N) => N;
  /** from the lowest to the highest point, metres */ depth: N;
  /** false: two looks, for a middling card. true: a march with the shadow the relief throws on itself */ full: boolean;
}
/** Where the eye really meets a ground with relief: `move` = metres in the plane (x, z), `sun` = how much light of the sun gets there. */
export function groundRelief({ height, depth, full }: ReliefOptions): { move: N; sun: N } {
  const found = Fn(() => {
    const eye = cameraPosition.sub(positionWorld).toVar(), dist = length(eye).toVar(), n = normalize(normalWorldGeometry).toVar(), v = eye.div(dist).toVar();
    const out = vec3(0, 0, 1).toVar(), low = (m: N): N => oneMinus(height(m));
    If(dist.lessThan(RELIEF_REACH[1]), () => {
      const near = oneMinus(smoothstep(RELIEF_REACH[0], RELIEF_REACH[1], dist)).mul(RELIEF).toVar(), up = dot(v, n).toVar();
      // sideways way of the look per depth of the relief; flat looks are held back, they would slide over half a metre
      const way = v.sub(n.mul(up)).div(max(up, 0.22)).xz.mul(depth).mul(near).toVar();
      if (!full) {
        const first = low(vec2(0)).toVar(), second = low(way.mul(first).negate());
        out.assign(vec3(way.mul(mix(first, second, 0.68)).negate(), 1));
      } else {
        const step = 1 / LOOK, at = vec2(0).toVar(), deep = float(0).toVar(), ground = low(at).toVar(), before = float(ground).toVar();
        Loop(LOOK, () => {
          If(deep.greaterThanEqual(ground), () => { Break(); });
          before.assign(ground); at.subAssign(way.mul(step)); deep.addAssign(step); ground.assign(low(at));
        });
        const over = deep.sub(ground), under = before.sub(deep).add(step), back = clamp(over.div(max(over.add(under), 1e-4)), 0, 1).toVar();
        at.addAssign(way.mul(step).mul(back)); const base = clamp(deep.sub(back.mul(step)), 0, 1).toVar();
        // back towards the sun: does something nearby stand higher than the ray?
        const rise = dot(TO_SUN, n).toVar(), lost = float(0).toVar();
        If(rise.greaterThan(0.02), () => {
          const slope = TO_SUN.sub(n.mul(rise)).div(max(rise, 0.16)).xz.mul(depth).toVar();
          lost.assign(selfShadow(base, climbed => low(at.add(slope.mul(climbed)))));
        });
        out.assign(vec3(at, oneMinus(lost.mul(near))));
      }
    });
    return out;
  })().toVar();
  return { move: found.xy, sun: found.z };
}
