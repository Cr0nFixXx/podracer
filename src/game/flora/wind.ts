// ===== Wind for everything that grows (plan step 2F) =====
// One state for all plants: the wind of the weather, its gusts running over the land as fronts, and the air the pods throw down and
// back. The materials read the uniforms, the game only sets them once per picture.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { uniform, uniformArray } from '../render/shared';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { Fn, clamp, dot, exp, float, length, max, mix, sin, smoothstep, vec2, vec3 } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

/** pods whose air moves plants: the nearest ones to the camera */
export const WASH_MAX = 4;
const WASH_REACH = 6.5, WASH_FAR = 130;

export const WIND = {
  /** where the wind blows to (x, z) */ dir: uniform(new THREE.Vector2(0, 1)) as { value: THREE.Vector2 } & N,
  /** 0 calm … 1 storm */ speed: uniform(0.2) as { value: number } & N,
  /** 0 … 1, the gust of this moment */ gust: uniform(0) as { value: number } & N,
  /** way the fronts have come (m): grows with the speed, so that a change of wind never makes them jump */ travel: uniform(0) as { value: number } & N,
  time: uniform(0) as { value: number } & N,
  /** the camera of the picture; the shadow passes have another one */ eye: uniform(new THREE.Vector3()) as { value: THREE.Vector3 } & N,
};
const at = Array.from({ length: WASH_MAX }, () => new THREE.Vector4(0, -1e5, 0, 0)), go = Array.from({ length: WASH_MAX }, () => new THREE.Vector4(0, 0, 0, 1));
const uAt: N = uniformArray(at, 'vec4'), uGo: N = uniformArray(go, 'vec4');

/** `x`, `z` direction, `speed` m/s, `pulse` 0 … 1 */
export function setWind(dt: number, x: number, z: number, speed: number, pulse: number) {
  const l = Math.hypot(x, z) || 1; WIND.dir.value.set(x / l, z / l);
  WIND.speed.value = Math.min(1, speed / 22); WIND.gust.value = pulse; WIND.time.value += dt; WIND.travel.value += dt * (2.2 + speed * 0.62);
}

export interface Washer { x: number; y: number; z: number; /** m/s */ vx: number; vz: number; /** 0 … 1, how hard the engines work */ load: number }
/** Hands the nearest pods to the materials. `eye` = the camera of the view that is drawn next. */
export function setWash(eye: { x: number; y: number; z: number }, pods: Iterable<Washer>) {
  WIND.eye.value.set(eye.x, eye.y, eye.z);
  const near: [number, Washer][] = []; for (const p of pods) { const d = (p.x - eye.x) ** 2 + (p.z - eye.z) ** 2; if (d < WASH_FAR * WASH_FAR) near.push([d, p]); }
  near.sort((a, b) => a[0] - b[0]);
  for (let i = 0; i < WASH_MAX; i++) {
    const p = near[i]?.[1]; if (!p) { at[i].set(0, -1e5, 0, 0); continue; }
    const v = Math.hypot(p.vx, p.vz) || 1; at[i].set(p.x, p.y, p.z, 0.5 + 0.5 * p.load + Math.min(0.5, v / 220)); go[i].set(p.vx / v, p.vz / v, Math.min(1, v / 60), 1);
  }
}

/** How hard the wind pulls at a place, 0 … about 1.5: fronts that run with it, broken up across it. */
export const gustAt: N = Fn(([xz]: [N]) => {
  const along = dot(xz, WIND.dir).sub(WIND.travel), across = dot(xz, vec2(WIND.dir.y, WIND.dir.x.negate()));
  const front = sin(along.mul(0.052).add(sin(across.mul(0.031)).mul(1.4))).mul(0.5).add(0.5), small = sin(along.mul(0.19).add(across.mul(0.07)).add(1.7)).mul(0.5).add(0.5);
  return WIND.speed.mul(mix(float(0.38), float(1), front.mul(front).mul(0.75).add(small.mul(0.25)))).add(WIND.gust.mul(front).mul(0.55)).add(0.05);
});

/** Air of the pods at a point: xy = push along (x, z), z = pressed flat, each about 0 … 1.5. Outwards under the hull, backwards in the jets. */
export const washAt: N = Fn(([p]: [N]) => {
  const out = vec3(0).toVar();
  for (let i = 0; i < WASH_MAX; i++) {
    const w = uAt.element(i), g = uGo.element(i), d = p.xz.sub(w.xz).toVar(), r2 = dot(d, d).toVar();
    const low = exp(max(w.y.sub(p.y).sub(2.5), 0).mul(-0.24)).mul(w.w), under = exp(r2.mul(-1 / (WASH_REACH * WASH_REACH))).mul(low).toVar();
    const behind = dot(d, g.xy).negate().toVar(), side = max(r2.sub(behind.mul(behind)), 0), jet = smoothstep(0, 7, behind).mul(exp(behind.mul(-0.045))).mul(exp(side.mul(-0.05))).mul(g.z).mul(low);
    out.addAssign(vec3(d.div(length(d).add(0.7)).mul(under).add(g.xy.negate().mul(jet).mul(0.9)), under.add(jet.mul(0.7))));
  }
  return vec3(clamp(out.xy, -1.6, 1.6), clamp(out.z, 0, 1.4));
});
