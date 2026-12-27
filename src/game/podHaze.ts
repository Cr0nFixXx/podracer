// Hot air behind the nozzles (plan step 3D). Each jet drags a column of thin gas behind it that lies in the room, not on the picture: a view
// ray bends where it really crosses the column, the more the longer its way through it, and never in front of something that stands nearer.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { boostThrust, type PodState } from './physics';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { Fn, If, Loop, clamp, cross, dot, exp, float, ivec2, length, max, min, mix, normalize, oneMinus, perspectiveDepthToViewZ, pow, sin, smoothstep, sqrt, textureLoad, textureSize, uniform, vec2, vec3 } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

/** Six columns for the own racer (the Quadra Lumber has four engines), two for each of the two nearest Gegner. */
const OWN = 6, SLOTS = 10;
/** samples along the way through one column */
const STEPS = 5;
/** the column is this much wider at its end than at the nozzle */
const SPREAD = 1.3;
/** largest angle (rad) a ray is bent by, about three pixels on a 1080 picture */
const BEND = 0.0042;

/** Where the columns are, in the space of the camera. One per view, written by `feed`, read by the lens pass (`bend`). */
export class HeatColumns {
  /** nozzle (xyz) and radius there (w) */ readonly from = Array.from({ length: SLOTS }, () => uniform(new THREE.Vector4(0, 0, 1e3, 1)));
  /** end of the column (xyz) and strength (w, 0 = not in use) */ readonly to = Array.from({ length: SLOTS }, () => uniform(new THREE.Vector4(0, 0, 1e3, 0)));
  /** tangent of half the angle of view, across and up */ readonly lens = uniform(new THREE.Vector2(1, 1));
  readonly strength = uniform(0);
  private readonly time = uniform(0); private readonly near = uniform(0.8); private readonly far = uniform(5000);
  private readonly a = new THREE.Vector3(); private readonly b = new THREE.Vector3();

  /** Offset (in parts of the picture) of the ray through `at`. `depth` = depth of the finished scene, null: nothing stands in the way. */
  bend(at: N, depth: THREE.Texture | N | null): N {
    return Fn(() => {
      const dir = normalize(vec3(at.x.mul(2).sub(1).mul(this.lens.x), oneMinus(at.y.mul(2)).mul(this.lens.y), -1)).toVar(), sum = vec2(0).toVar();
      const seen = float(-1).toVar(); // distance to the scene along this ray, looked up only where a column is
      for (let i = 0; i < SLOTS; i++) {
        const A = this.from[i] as N, B = this.to[i] as N;
        If(B.w.greaterThan(0), () => {
          const axis = B.xyz.sub(A.xyz).toVar(), len = length(axis).max(0.01).toVar(), u = axis.div(len).toVar();
          const wide = (s: N) => A.w.mul(s.div(len).mul(SPREAD).add(1));
          // nearest approach of ray and axis; looking along the column there is none, then its middle counts
          const b = dot(u, dir).toVar(), square = max(oneMinus(b.mul(b)), 0.0015).toVar();
          const along = clamp(b.mul(dot(dir, A.xyz)).sub(dot(u, A.xyz)).div(square), 0, len), s0 = mix(along, len.mul(0.5), smoothstep(0.1, 0.012, square)).toVar();
          const P = A.xyz.add(u.mul(s0)), t0 = max(dot(dir, P), 0).toVar(), rim = wide(len);
          const miss = length(dir.mul(t0).sub(P)).div(mix(wide(s0), rim, smoothstep(0.1, 0.012, square)));
          If(miss.lessThan(1.85), () => {
            If(seen.lessThan(0), () => {
              if (depth) { const size = vec2(textureSize(textureLoad(depth))); seen.assign(perspectiveDepthToViewZ(float(textureLoad(depth, ivec2(at.mul(size)))), this.near, this.far).div(dir.z)); } else seen.assign(1e4);
            });
            const ta = dot(dir, A.xyz), tb = dot(dir, B.xyz), half = min(wide(s0).mul(1.85).div(sqrt(square)), len.mul(0.5).add(rim));
            const t1 = max(max(t0.sub(half), min(ta, tb).sub(rim)), 0.05).toVar(), t2 = min(min(t0.add(half), max(ta, tb).add(rim)), seen);
            const dt = max(t2.sub(t1), 0).div(STEPS).toVar();
            const e1 = normalize(cross(u, vec3(0.13, 0.97, 0.21))).toVar(), e2 = cross(u, e1).toVar();
            Loop(STEPS, ({ i: k }: N) => {
              const t = t1.add(dt.mul(float(k).add(0.5))).toVar(), q = dir.mul(t).sub(A.xyz).toVar(), s = dot(q, u).toVar(), off = q.sub(u.mul(s)).toVar();
              const r = wide(clamp(s, 0, len)).toVar(), m = length(off).div(r);
              const thick = exp(m.mul(m).mul(-2.4)).mul(smoothstep(-0.2, 0.25, s)).mul(pow(oneMinus(clamp(s.div(len), 0, 1)), 0.8));
              // eddies carried backwards by the jet, two sizes, each bent by the other direction
              const x = dot(off, e1).div(r).mul(2.6).toVar(), y = dot(off, e2).div(r).mul(2.6).toVar(), z = s.div(A.w).mul(1.15).sub(this.time.mul(11)).add(i * 1.7).toVar();
              const ea = sin(x.mul(1.1).add(z).add(sin(y.mul(1.3).sub(z.mul(0.7))).mul(1.4))).toVar(), eb = sin(y.mul(1.2).sub(z.mul(1.13)).add(sin(x.mul(1.6).add(z.mul(0.9))).mul(1.3))).toVar();
              const eddy = vec2(ea.add(sin(x.mul(2.9).sub(z.mul(2.3)).add(eb.mul(1.2))).mul(0.6)), eb.add(sin(y.mul(2.7).add(z.mul(2.6)).add(ea.mul(1.1))).mul(0.6)));
              // (what stands right behind the gas hardly moves, what is far behind it moves by the full angle)
              sum.addAssign(eddy.mul(thick).mul(dt.div(r)).mul(B.w).mul(oneMinus(t.div(seen)).max(0)).mul(min(float(16).div(t), 1)));
            });
          });
        });
      }
      const n = length(sum);
      return sum.div(n.mul(0.42).add(1)).mul(BEND).mul(this.strength).div((this.lens as N).mul(2));
    })();
  }

  /** Once per picture: `me` first, then the two living Gegner nearest to the camera. */
  feed(cam: THREE.PerspectiveCamera, me: PodState, pods: PodState[], clock: number, amount: number, dt: number) {
    const P = cam.projectionMatrix.elements, at = cam.position; this.lens.value.set(1 / P[0], 1 / P[5]); this.time.value = clock % 600; this.near.value = cam.near; this.far.value = cam.far;
    for (const t of this.to) t.value.w = 0;
    let any = this.pod(cam, me, 0, clock, 60);
    let r1: PodState | null = null, r2: PodState | null = null, d1 = 90 * 90, d2 = d1;
    for (const q of pods) {
      if (q === me || q.dead > 0) continue; // (splitscreen: the other player counts as a Gegner here)
      const d = q.pos.distanceToSquared(at); if (d < d1) { d2 = d1; r2 = r1; d1 = d; r1 = q; } else if (d < d2) { d2 = d; r2 = q; }
    }
    if (r1) any = this.pod(cam, r1, OWN, clock, 90) || any; if (r2) any = this.pod(cam, r2, OWN + 2, clock, 90) || any;
    this.strength.value += ((any ? amount : 0) - this.strength.value) * Math.min(1, dt * 6);
  }

  private pod(cam: THREE.PerspectiveCamera, pod: PodState, slot: number, clock: number, reach: number) {
    const v = pod.visual; if (!v || pod.dead > 0) return false;
    const boost = boostThrust(pod), thrust = Math.max(0, pod.input.throttle), most = slot === 0 ? OWN : 2; let n = 0, banks = 0;
    for (let i = 0; i < v.exhaustLocal.length && n < most; i++) {
      const bank = v.exhaustLocal[i].x < 0 ? 1 : 2; if (v.engineOut[i] || (slot && banks & bank)) continue;
      const load = v.drive.bank(v.exhaustLocal[i].x).load;
      v.exhaustWorld(i, clock, this.a, undefined, 0.15); const dist = this.a.distanceTo(cam.position); if (dist > reach) continue;
      v.exhaustWorld(i, clock, this.b, undefined, 3.4 + (thrust * 2.2 + boost * 3.6) * load);
      const fade = 1 - THREE.MathUtils.smoothstep(dist, reach * 0.55, reach), w = Math.min(1.3, 0.2 + thrust * 0.5 + boost * 0.5 + pod.heat * 0.28) * load * fade;
      if (w <= 0.01) continue;
      this.a.applyMatrix4(cam.matrixWorldInverse); this.b.applyMatrix4(cam.matrixWorldInverse); if (this.a.z > 2 && this.b.z > 2) continue; // behind the camera
      this.from[slot + n].value.set(this.a.x, this.a.y, this.a.z, 0.5 + boost * 0.16); this.to[slot + n].value.set(this.b.x, this.b.y, this.b.z, w); banks |= bank; n++;
    }
    return n > 0;
  }
}
