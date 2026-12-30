// ===== Pods move the dust (plan step 1K, next chain on WebGPU) =====
// A particle flies the way it was thrown: a formula of its age, worked out where it is drawn (particles.ts). Nothing that happens later could
// touch it, a pod flew through a cloud as through a picture. Here a compute shader adds what the air does afterwards: the jet under a pod
// hits the ground and runs outwards, rolls up at its rim, drags dust along, and the intakes draw in what lies ahead of them. Only the
// DIFFERENCE to the formula is kept (`drift`), so a particle nobody touches flies exactly as before, and without compute (WebGL2) all do.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { uniform, uniformArray } from './shared';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { Fn, If, Loop, clamp, dot, exp, float, instanceIndex, instancedArray, length, max, smoothstep, storage, vec3, vec4 } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

/** Pods that can stir at a time (the nearest ones). */
export const FIELDS = 8;
/** The jet: reach outwards and upwards (m), push outwards, lift at its rim, how much of the pod's own speed it hands on (all m/s²). */
export const JET = { reach: 6.5, high: 3.8, push: 24, lift: 9, drag: 0.5 } as const;
/** The intakes: how far ahead of the pod, how far they reach (m), and their pull. */
export const INTAKE = { ahead: 5.5, reach: 3.2, pull: 26 } as const;
/** How fast the air gives up what a pod gave it (1/s). */
const CALM = 1.9;

/** The push on a particle by one pod, the same sum as in the shader (tested in tools/ci/unit.ts). `d` = from the pod to the particle, `h` = its
 *  height over the ground, `way` = velocity of the pod. */
export function podPush(d: [number, number, number], h: number, way: [number, number, number], power: number): [number, number, number] {
  const r = Math.hypot(d[0], d[2]), near = Math.exp(-((r / JET.reach) ** 2)) * Math.exp(-Math.max(h, 0) / JET.high) * power, s = Math.max(0, Math.min(1, (r - 1.5) / 3.5)), rim = s * s * (3 - 2 * s), k = JET.push * near / Math.max(r, 0.4), speed = Math.hypot(...way);
  const out: [number, number, number] = [d[0] * k + way[0] * near * JET.drag, near * rim * JET.lift + way[1] * near * JET.drag, d[2] * k + way[2] * near * JET.drag];
  if (speed > 2) { const q = [0, 1, 2].map(i => way[i] / speed * INTAKE.ahead - d[i]), l = Math.max(0.3, Math.hypot(...q)), pull = INTAKE.pull * power * Math.exp(-((l / INTAKE.reach) ** 2)) / l; for (let i = 0; i < 3; i++) out[i] += q[i] * pull; }
  return out;
}

export interface DustRecords { /** position, birth */ pos: THREE.InstancedBufferAttribute; /** velocity, life */ vel: THREE.InstancedBufferAttribute; /** colour, drag */ c1: THREE.InstancedBufferAttribute; /** sizes, gravity, style */ misc: THREE.InstancedBufferAttribute }

export class DustField {
  /** xyz = how far a particle has been carried off its way (m), w = the birth it belongs to */ private readonly drift: N; private readonly speed: N;
  private readonly at = Array.from({ length: FIELDS }, () => new THREE.Vector4(0, 0, 0, 0)); private readonly way = Array.from({ length: FIELDS }, () => new THREE.Vector4());
  private readonly dt = uniform(0.016); private readonly node: N; private busy = 0;

  constructor(max_: number, rec: DustRecords, time: N) {
    this.drift = instancedArray(max_, 'vec4'); this.speed = instancedArray(max_, 'vec4');
    const at = uniformArray(this.at, 'vec4'), way = uniformArray(this.way, 'vec4'), { dt } = this, read = (a: THREE.InstancedBufferAttribute): N => storage(a, 'vec4', max_).toReadOnly().element(instanceIndex);
    this.node = Fn(() => {
      const A = read(rec.pos).toVar(), B = read(rec.vel).toVar(), s = this.drift.element(instanceIndex), v = this.speed.element(instanceIndex), age = time.sub(A.w).toVar();
      // a new particle in an old place starts on its own way
      If(s.w.notEqual(A.w), () => { s.assign(vec4(0, 0, 0, A.w)); v.assign(vec4(0)); });
      If(age.greaterThanEqual(0).and(age.lessThan(B.w)), () => {
        const drag = max(read(rec.c1).w, 0.02).toVar(), f1 = float(1).sub(exp(drag.negate().mul(age))).div(drag), fall = read(rec.misc).z.mul(age.sub(f1)).div(drag);
        const p = A.xyz.add(B.xyz.mul(f1)).sub(vec3(0, 1, 0).mul(fall)).add(s.xyz).toVar(), push = vec3(0).toVar(), low = float(-1e6).toVar();
        Loop(FIELDS, ({ i }: { i: N }) => {
          const f = at.element(i), w = way.element(i);
          If(f.w.greaterThan(0.01), () => {
            const d = p.sub(f.xyz).toVar(), r = length(d.xz).toVar();
            If(r.lessThan(24), () => {
              const h = p.y.sub(w.w), near = exp(r.div(JET.reach).pow(2).negate()).mul(exp(max(h, 0).div(-JET.high))).mul(f.w).toVar(), k = near.mul(JET.push).div(max(r, 0.4)), speed = length(w.xyz).toVar();
              push.addAssign(vec3(d.x.mul(k), near.mul(smoothstep(1.5, 5, r)).mul(JET.lift), d.z.mul(k)).add(w.xyz.mul(near.mul(JET.drag))));
              If(speed.greaterThan(2), () => { const q = w.xyz.div(speed).mul(INTAKE.ahead).sub(d), l = max(length(q), 0.3); push.addAssign(q.mul(exp(l.div(INTAKE.reach).pow(2).negate()).mul(f.w).mul(INTAKE.pull).div(l))); });
              low.assign(max(low, w.w));
            });
          });
        });
        // (what the air slows at once it also carries at once: fine dust follows, clods and drops hardly do)
        const light = clamp(drag.mul(0.6), 0.12, 1), next = v.xyz.add(push.mul(light).mul(dt)).mul(exp(dt.mul(-CALM))).toVar();
        v.assign(vec4(next, 0)); const to = s.xyz.add(next.mul(dt)).toVar();
        // never pushed into the ground
        to.y.addAssign(max(low.add(0.15).sub(p.y.add(next.y.mul(dt))), 0).mul(clamp(dot(push, push), 0, 1)));
        s.assign(vec4(to, A.w));
      });
    })().compute(max_); this.node.name = 'Abwind';
  }

  /** where the particle is drawn, off its way (metres) */ offset(): N { return this.drift.element(instanceIndex).xyz; }
  /** `power` 0 … 1.5 of the pod in slot `i`, null = the slot is free */
  pod(i: number, at: { x: number; y: number; z: number } | null, way?: { x: number; y: number; z: number }, ground = 0, power = 1) {
    const a = this.at[i], w = this.way[i]; if (!a) return; if (!at || !way) { a.w = 0; return; } a.set(at.x, at.y, at.z, power); w.set(way.x, way.y, way.z, ground);
  }
  /** Once per picture, after the births of this moment have been written. Rests as soon as no pod is near and the air is calm. */
  step(renderer: THREE.WebGPURenderer, dt: number) {
    this.busy = this.at.some(a => a.w > 0.01) ? 3 : this.busy - dt; if (this.busy <= 0 || dt <= 0) return;
    this.dt.value = Math.min(0.05, dt); renderer.compute(this.node);
  }
  dispose() { this.node.dispose?.(); }
}
