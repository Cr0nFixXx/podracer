import * as THREE from "three/webgpu";
import * as TSL from "three/tsl";
import { U, type N } from "./materials";
import type { Racer } from "./racer";
import type { Sky } from "./sky";
import { TAU, clamp, rng } from "./util";

const {
  attribute, uniform, vec2, vec3, vec4, float, mix, smoothstep, clamp: cl, normalize, positionLocal, positionGeometry, cameraPosition, cameraViewMatrix, cameraProjectionMatrix,
  modelWorldMatrixInverse, Fn, Loop, max, min, abs, dot, length, fract, sin, cos, exp, pow, mx_noise_float, varying, cross, select, screenCoordinate, screenUV,
  interleavedGradientNoise, perspectiveDepthToViewZ, cameraNear, cameraFar, saturate, instanceIndex, hash, uv, int, step,
} = TSL as N;

/** Vormultipliziertes Mischen: Alpha 0 = additiv, Alpha 1 = deckend. */
function blendPremul(m: THREE.Material) {
  m.transparent = true; m.depthWrite = false;
  m.blending = THREE.CustomBlending; m.blendEquation = THREE.AddEquation; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor;
  return m;
}

/** Abgasstrahl: Raymarching durch turbulentes Plasma mit Schockdiamanten. */
class Plume {
  mesh: THREE.Mesh;
  thr = uniform(0) as N;
  constructor(len: number, rad: number, steps: number, seed: number) {
    const m = blendPremul(new THREE.MeshBasicNodeMaterial()) as THREE.MeshBasicNodeMaterial;
    m.name = "Plume"; m.side = THREE.FrontSide;
    const T = this.thr, B = vec3(rad * 1.75, rad * 1.75, len / 2);
    m.fragmentNode = Fn(() => {
      const ro = modelWorldMatrixInverse.mul(vec4(cameraPosition, 1)).xyz, rd = normalize(positionLocal.sub(ro)).toVar();
      const inv = vec3(1).div(rd), a = B.negate().sub(ro).mul(inv), b = B.sub(ro).mul(inv), hi = max(a, b), lo = min(a, b);
      const t0 = max(max(lo.x, max(lo.y, lo.z)), 0), t1 = min(hi.x, min(hi.y, hi.z));
      const dt = t1.sub(t0).div(steps), jit = interleavedGradientNoise(screenCoordinate.xy.add(U.time.mul(60).floor().mod(32).mul(5.588)));
      const sum = vec3(0).toVar(), t = t0.add(dt.mul(jit)).toVar();
      const cell = T.mul(0.34).add(0.52);
      Loop({ start: int(0), end: int(steps), type: "int", condition: "<" }, () => {
        const p = ro.add(rd.mul(t)), z = B.z.sub(p.z), r = length(p.xy);
        const n = mx_noise_float(vec3(p.xy.mul(3.4), z.mul(1.5).sub(U.time.mul(26)).add(seed * 9)));
        const n2 = mx_noise_float(vec3(p.xy.mul(9), z.mul(3.4).sub(U.time.mul(41)).add(seed * 3)));
        const grow = z.mul(0.085).add(1), R = float(rad * 0.62).mul(grow).mul(cos(z.div(cell).mul(TAU)).mul(0.1).mul(exp(z.mul(-0.5))).add(1));
        const rr = r.add(n.mul(z.mul(0.055).add(0.018))).add(n2.mul(z.mul(0.02))).div(R);
        const body = exp(rr.mul(rr).mul(-2.6)), reach = T.mul(1.9).add(0.55), fall = exp(z.div(reach).negate());
        const shell = exp(abs(rr.sub(0.82)).mul(-9)).mul(exp(z.mul(-1.7)));
        const k = z.div(cell).sub(0.42), d = pow(cos(k.mul(TAU)).mul(0.5).add(0.5), 7).mul(exp(r.mul(r).mul(-1).div(rad * rad * 0.055))).mul(exp(z.mul(-0.62))).mul(smoothstep(0.35, 0.75, T));
        const hot = mix(vec3(0.42, 0.5, 1), vec3(1, 0.5, 0.2), smoothstep(0.1, 1.5, z.div(reach)));
        const c = hot.mul(body).mul(fall).mul(n.mul(0.35).add(0.85)).mul(1.15)
          .add(vec3(0.3, 0.42, 1).mul(shell).mul(0.5)).add(vec3(1, 0.8, 0.58).mul(d).mul(5.2));
        sum.addAssign(c.mul(dt).mul(smoothstep(0, 0.12, z)).mul(smoothstep(len, len * 0.7, z)));
        t.addAssign(dt);
      });
      return vec4(sum.mul(T.mul(T).mul(3.1).add(T.mul(0.55))), 0);
    })();
    this.mesh = new THREE.Mesh(new THREE.BoxGeometry(rad * 3.5, rad * 3.5, len), m);
    this.mesh.renderOrder = 5;
  }
}

/** Energiebinder: verästelte Plasmabögen als kameraorientierte Bänder. */
class Arcs {
  mesh: THREE.Mesh;
  A = uniform(new THREE.Vector3()) as N; B = uniform(new THREE.Vector3()) as N; power = uniform(1) as N;
  constructor(n: number, amp: number) {
    const S = 72, pos: number[] = [], idx: number[] = [];
    for (let k = 0; k < n; k++) for (let i = 0; i <= S; i++) { for (const s of [-1, 1]) pos.push(i / S, s, k); if (i < S) { const a = (k * (S + 1) + i) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    const m = blendPremul(new THREE.MeshBasicNodeMaterial()) as THREE.MeshBasicNodeMaterial;
    m.name = "Binder"; m.side = THREE.DoubleSide;
    const t = positionGeometry.x, side = positionGeometry.y, id = positionGeometry.z, core = step(id, 0.5);
    const d = normalize(this.B.sub(this.A)), u = normalize(cross(d, vec3(0.13, 0.98, 0.21))), v = cross(d, u);
    const ctr = (q: N) => {
      const e = sin(cl(q, 0, 1).mul(Math.PI)), tm = U.time, w = id.mul(7.31), f = mix(float(amp), float(amp * 0.16), core);
      const a = mx_noise_float(vec3(q.mul(2.6).add(w), tm.mul(4.2).add(w), w)), b = mx_noise_float(vec3(q.mul(2.6).sub(w), tm.mul(3.7), w.add(5)));
      const c = mx_noise_float(vec3(q.mul(11).add(w), tm.mul(17), w)), h = mx_noise_float(vec3(q.mul(11).sub(w), tm.mul(19), w.add(3)));
      return mix(this.A, this.B, q).add(u.mul(a.add(c.mul(0.3)).mul(e).mul(f).mul(2))).add(v.mul(b.add(h.mul(0.3)).mul(e).mul(f).mul(2)));
    };
    const c0 = ctr(t), c1 = ctr(t.add(0.012)), wdt = mix(float(0.03), float(0.15), core).mul(sin(cl(t, 0, 1).mul(Math.PI)).mul(0.4).add(0.6));
    const vp = cameraViewMatrix.mul(vec4(c0, 1)), vq = cameraViewMatrix.mul(vec4(c1, 1)), dir = normalize(vq.xy.sub(vp.xy).add(1e-5));
    m.vertexNode = cameraProjectionMatrix.mul(vec4(vp.xy.add(vec2(dir.y.negate(), dir.x).mul(side).mul(wdt)), vp.z, 1));
    const s = varying(side), k = varying(id), tt = varying(t), c = step(k, 0.5);
    const fl = smoothstep(-0.25, 0.35, mx_noise_float(vec2(U.time.mul(8.5), k.mul(3.7)))), run = mx_noise_float(vec2(tt.mul(9).sub(U.time.mul(12)), k)).mul(0.3).add(0.8);
    const thin = exp(s.mul(s).mul(-46)).mul(5.2).add(exp(s.mul(s).mul(-7)).mul(0.62)), glow = exp(s.mul(s).mul(-5)).mul(0.42).add(exp(s.mul(s).mul(-300)).mul(3));
    const edge = smoothstep(1, 0.7, abs(s));
    m.fragmentNode = vec4(mix(vec3(0.36, 0.95, 0.9).mul(thin).mul(fl), vec3(0.3, 0.8, 0.82).mul(glow), c).mul(run).mul(edge).mul(this.power), 0);
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6;
  }
}

const enum P { Dust = 0, Smoke = 1, Spark = 2, Spray = 3 }

/** Ringpuffer-Partikel: CPU schreibt nur Geburten, Bewegung und Beleuchtung laufen im Vertex-Shader. */
class Particles {
  mesh: THREE.Mesh; mat: THREE.MeshBasicNodeMaterial;
  private a: THREE.InstancedBufferAttribute; private b: THREE.InstancedBufferAttribute; private c: THREE.InstancedBufferAttribute;
  private i = 0; private lo = 1e9; private hi = -1;
  private frag: (depth: N | null) => N;
  constructor(public cap: number, sky: Sky, wind: N) {
    const q = new THREE.PlaneGeometry(2, 2), g = new THREE.InstancedBufferGeometry();
    g.index = q.index; g.setAttribute("position", q.getAttribute("position")); g.setAttribute("uv", q.getAttribute("uv")); g.instanceCount = cap;
    const mk = () => { const x = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); x.setUsage(THREE.DynamicDrawUsage); return x; };
    this.a = mk(); this.b = mk(); this.c = mk();
    for (let k = 0; k < cap; k++) { this.a.setW(k, -1e4); this.b.setW(k, 1); }
    g.setAttribute("pA", this.a); g.setAttribute("pB", this.b); g.setAttribute("pC", this.c);
    const m = (this.mat = blendPremul(new THREE.MeshBasicNodeMaterial()) as THREE.MeshBasicNodeMaterial);
    m.name = "Particles";
    const A = attribute("pA", "vec4"), Bv = attribute("pB", "vec4"), C = attribute("pC", "vec4");
    const age = U.time.sub(A.w), n = age.div(Bv.w), alive = step(0, age).mul(step(n, 1)), type = C.z, seed = C.w;
    const spark = step(abs(type.sub(2)), 0.5), drag = mix(float(1.5), float(0.6), spark), ex = exp(age.mul(drag).negate()).oneMinus().div(drag);
    const tb = vec3(mx_noise_float(vec3(A.xz.mul(0.2), age.mul(0.6).add(seed))), mx_noise_float(vec3(A.zx.mul(0.2).add(9), age.mul(0.5))), mx_noise_float(vec3(A.xy.mul(0.2).add(4), age.mul(0.6))));
    const pos = A.xyz.add(Bv.xyz.mul(ex)).add(wind.mul(age).mul(spark.oneMinus())).add(tb.mul(age.mul(0.75)).mul(spark.oneMinus())).sub(vec3(0, 4.9, 0).mul(age.mul(age)).mul(spark.add(step(abs(type.sub(3)), 0.5).mul(0.16))));
    const size = mix(C.x, C.y, pow(cl(n, 0, 1), 0.6)).mul(alive);
    const vp = cameraViewMatrix.mul(vec4(pos, 1)), vv = cameraViewMatrix.mul(vec4(Bv.xyz.mul(exp(age.mul(drag).negate())).sub(vec3(0, 9.8, 0).mul(age)), 0)).xy;
    const ang = seed.mul(TAU).add(age.mul(seed.sub(0.5)).mul(0.9)), cs = cos(ang), sn = sin(ang), pc = positionGeometry.xy;
    const r2 = vec2(pc.x.mul(cs).sub(pc.y.mul(sn)), pc.x.mul(sn).add(pc.y.mul(cs)));
    const sd = normalize(vv.add(1e-4)), st = sd.mul(pc.y.mul(min(length(vv).mul(0.012), 0.35).add(size))).add(vec2(sd.y.negate(), sd.x).mul(pc.x).mul(size.mul(0.32)));
    m.vertexNode = cameraProjectionMatrix.mul(vec4(vp.xy.add(mix(r2.mul(size), st, spark)), vp.z, 1));
    const vN = varying(n), vT = varying(type), vS = varying(seed), vZ = varying(vp.z), vR = varying(r2), vW = varying(pos), hz = varying(sky.haze(vec3(0.2, 0.25, 0.5)));
    this.frag = (depth) => Fn(() => {
      const p = uv().sub(0.5).mul(2), r = length(p);
      const f1 = mx_noise_float(vec3(p.mul(1.7).add(vS.mul(31)), vN.mul(1.4))), f2 = mx_noise_float(vec3(p.mul(4.1).add(vS.mul(17)), vN.mul(2.2)));
      const puff = smoothstep(1, 0.1, r.add(f1.mul(0.42)).add(f2.mul(0.2)));
      const sunV = cameraViewMatrix.mul(vec4(sky.uSun, 0)).xyz, nv = normalize(vec3(vR, max(r.mul(r).oneMinus(), 0.05).sqrt())), lam = dot(nv, sunV).mul(0.4).add(0.55).clamp(0.12, 1);
      const view = normalize(vW.sub(cameraPosition)), ph = sky.phase(view, float(0.55)).mul(5.5).add(0.45);
      const isSm = step(abs(vT.sub(1)), 0.5), isSp = step(abs(vT.sub(3)), 0.5), isSk = step(abs(vT.sub(2)), 0.5);
      const alb = mix(mix(U.dust.mul(1.9), vec3(0.085, 0.085, 0.092), isSm), vec3(0.62, 0.66, 0.7), isSp);
      const lit = alb.mul(sky.uSunCol.mul(lam).mul(ph).mul(0.24).add(hz.mul(0.72)));
      const env = smoothstep(0, 0.07, vN).mul(pow(vN.oneMinus().max(0), 1.35)), al0 = mix(mix(float(0.2), float(0.075), isSm), float(0.16), isSp);
      let al: N = puff.mul(env).mul(al0).mul(smoothstep(-0.5, -2.6, vZ));
      if (depth) { const sz = perspectiveDepthToViewZ(depth.sample(screenUV).r, cameraNear, cameraFar); al = al.mul(saturate(vZ.sub(sz).mul(1.1))); }
      const sk = vec3(1, 0.62, 0.3).mul(smoothstep(1, 0, abs(p.x))).mul(smoothstep(1, 0.2, abs(p.y))).mul(vN.oneMinus().max(0)).mul(9);
      return select(isSk.greaterThan(0.5), vec4(sk, 0), vec4(lit.mul(al), al));
    })();
    m.fragmentNode = this.frag(null);
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 4;
  }
  setDepth(d: N | null) { this.mat.fragmentNode = this.frag(d); this.mat.needsUpdate = true; }
  spawn(t: number, x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, s0: number, s1: number, type: P) {
    const i = this.i; this.i = (i + 1) % this.cap;
    this.a.setXYZW(i, x, y, z, t); this.b.setXYZW(i, vx, vy, vz, life); this.c.setXYZW(i, s0, s1, type, Math.random());
    this.lo = Math.min(this.lo, i); this.hi = Math.max(this.hi, i);
  }
  flush() {
    if (this.hi < 0) return;
    for (const a of [this.a, this.b, this.c]) { a.clearUpdateRanges(); a.addUpdateRange(this.lo * 4, (this.hi - this.lo + 1) * 4); a.needsUpdate = true; }
    this.lo = 1e9; this.hi = -1;
  }
}

/** Regenfäden bzw. schwebender Staub, in einer Box um die Kamera umlaufend. */
function weather(n: number, rain: boolean, sky: Sky, wind: N, amount: N) {
  const q = new THREE.PlaneGeometry(2, 2), g = new THREE.InstancedBufferGeometry();
  g.index = q.index; g.setAttribute("position", q.getAttribute("position")); g.setAttribute("uv", q.getAttribute("uv")); g.instanceCount = n;
  const m = blendPremul(new THREE.MeshBasicNodeMaterial()) as THREE.MeshBasicNodeMaterial;
  m.name = rain ? "Rain" : "Motes";
  const h = (k: number) => hash(instanceIndex.add(k * 7919)), box = rain ? vec3(24, 15, 24) : vec3(20, 8, 20);
  const vel = rain ? vec3(wind.x.mul(0.5), h(4).mul(3).add(11.5).negate(), wind.z.mul(0.5)) : wind.mul(0.55).add(vec3(0, h(4).sub(0.5).mul(0.4), 0));
  const w = fract(vec3(h(1), h(2), h(3)).add(vel.mul(U.time).sub(cameraPosition).div(box))).sub(0.5).mul(box).add(cameraPosition);
  const vp = cameraViewMatrix.mul(vec4(w, 1)), dv = cameraViewMatrix.mul(vec4(vel, 0)).xy, d = normalize(dv.add(1e-4)), pc = positionGeometry.xy;
  const on = step(h(5), amount), dist = vp.z.negate();
  const off = rain ? d.mul(pc.y.mul(0.2)).add(vec2(d.y.negate(), d.x).mul(pc.x).mul(max(dist.mul(0.00055), 0.0022))) : pc.mul(h(6).mul(0.006).add(0.003).mul(dist.mul(0.05).add(0.75)));
  m.vertexNode = cameraProjectionMatrix.mul(vec4(vp.xy.add(off.mul(on)), vp.z, 1));
  const fade = varying(smoothstep(0.5, 1.6, dist).mul(smoothstep(rain ? 12 : 10, 5, dist))), dir = varying(w.sub(cameraPosition)), hz = varying(sky.haze(vec3(0.3, 0.3, 0.4)));
  const p = uv().sub(0.5).mul(2);
  const ph = sky.phase(normalize(dir), float(0.7));
  m.fragmentNode = rain
    ? (() => { const a = smoothstep(1, 0, abs(p.x)).mul(smoothstep(1, 0.1, abs(p.y))).mul(fade).mul(0.2); return vec4(hz.mul(0.95).add(sky.uSunCol.mul(ph).mul(0.5)).mul(a), a.mul(0.35)); })()
    : (() => { const a = smoothstep(1, 0.2, length(p)).mul(fade); return vec4(sky.uSunCol.mul(ph.mul(1.1).add(0.03)).mul(a).mul(0.75), 0); })();
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 7;
  return o;
}

export interface FxInput { time: number; dt: number; throttle: number; boost: number; speed: number; brake: number; fwd: THREE.Vector3; vel: THREE.Vector3; ground: (x: number, z: number) => number; scrape: number }

export class Effects {
  group = new THREE.Group();
  plumes: Plume[] = []; small: Plume;
  arcs: Arcs[] = [];
  parts: Particles;
  binderLight = new THREE.PointLight(0x9ff5ee, 0, 9, 2);
  glow = [new THREE.PointLight(0xffa066, 0, 11, 2), new THREE.PointLight(0xffa066, 0, 11, 2)];
  wind = uniform(new THREE.Vector3(1.4, 0.15, -0.7)) as N;
  private rain: THREE.Mesh; private motes: THREE.Mesh; private uRain = uniform(0) as N; private uMote = uniform(0.7) as N;
  private acc = [0, 0, 0, 0]; private r = rng(5); private hum = 0; private lastThr = 0; private puff = 0;

  constructor(private racer: Racer, sky: Sky, amount: number, steps: number) {
    for (let i = 0; i < 2; i++) { const p = new Plume(8.4, 0.62, steps, i + 1); p.mesh.position.set(0, 0, 3.2 - 6.22 - 4.2); racer.engines[i].g.add(p.mesh); this.plumes.push(p); }
    this.small = new Plume(2.6, 0.17, Math.round(steps * 0.6), 7); this.small.mesh.position.set(0, 0.1, -1.98 - 1.3); racer.pod.add(this.small.mesh);
    this.arcs = [new Arcs(9, 0.15), new Arcs(5, 0.07)];
    this.parts = new Particles(Math.round(2600 * amount) + 200, sky, this.wind);
    this.rain = weather(Math.round(7000 * amount), true, sky, this.wind, this.uRain); this.motes = weather(Math.round(1100 * amount), false, sky, this.wind, this.uMote);
    this.group.add(...this.arcs.map((a) => a.mesh), this.parts.mesh, this.rain, this.motes, this.binderLight, ...this.glow);
  }
  setWeather(rain: number, wind: number) {
    this.uRain.value = rain; this.rain.visible = rain > 0.02; this.uMote.value = 0.75 * (1 - rain); this.motes.visible = rain < 0.9;
    this.wind.value.set(1.2 + wind * 3.4, 0.12, -0.5 - wind * 1.6);
  }

  update(i: FxInput) {
    const { racer } = this, r = this.r, t = i.time, dt = i.dt;
    const thr = clamp(racer.heat), P0 = this.parts, a = new THREE.Vector3(), wet = U.wet.value as number;
    this.plumes.forEach((p, k) => { p.thr.value = thr * (0.97 + 0.05 * Math.sin(t * 47 + k * 2)); });
    this.small.thr.value = clamp(0.22 + i.throttle * 0.5 + i.boost * 0.3);
    this.hum = 0.82 + 0.18 * Math.sin(t * 31) * Math.sin(t * 17.3) + (Math.random() < 0.05 ? 0.3 : 0);
    for (let k = 0; k < 2; k++) { this.arcs[k].A.value.copy(racer.emitL[k]); this.arcs[k].B.value.copy(racer.emitR[k]); this.arcs[k].power.value = this.hum * (k ? 0.7 : 1); }
    this.binderLight.position.addVectors(racer.emitL[0], racer.emitR[0]).multiplyScalar(0.5); this.binderLight.intensity = 4 * this.hum;
    this.glow.forEach((l, k) => { l.position.set(0, 0, -4).applyMatrix4(racer.engines[k].g.matrixWorld); l.intensity = 2 + thr * thr * 32 * (0.92 + Math.random() * 0.12); });

    const rate = P0.cap / 2600, wash = wet > 0.5 ? P.Spray : P.Dust, fast = clamp(i.speed / 70);
    const emit = (slot: number, perSec: number, f: () => void) => { this.acc[slot] += perSec * rate * dt; let n = Math.min(40, Math.floor(this.acc[slot])); this.acc[slot] -= n; while (n-- > 0) f(); };
    // Abwind der Repulsoren wirbelt Staub bzw. Gischt auf
    emit(0, 58 + fast * 330 + i.throttle * 40, () => {
      const e = racer.engines[r() < 0.5 ? 0 : 1], back = r();
      a.set((r() - 0.5) * 1.1, 0, 2 - back * 5.4).applyMatrix4(e.g.matrixWorld);
      const y = i.ground(a.x, a.z), h = a.y - y; if (h > 5.5) return;
      const w = r() * TAU, s = (1.6 + r() * 2.6) * clamp(1.6 - h * 0.24, 0.2, 1.4), k = fast;
      P0.spawn(t - r() * dt, a.x + Math.cos(w) * (0.5 + r()), y + 0.12, a.z + Math.sin(w) * (0.5 + r()), Math.cos(w) * s * (1 - k * 0.5) - i.fwd.x * k * (4 + r() * 9) + i.vel.x * 0.1, 0.25 + r() * (0.7 + k * 3.4), Math.sin(w) * s * (1 - k * 0.5) - i.fwd.z * k * (4 + r() * 9) + i.vel.z * 0.1, 1.5 + r() * (1.6 + k * 1.6), 0.28 + r() * 0.3, 1.3 + r() * (1.3 + k * 3), wash);
    });
    // Abgasfahne, stärker bei Lastwechseln
    this.puff = Math.max(this.puff * Math.exp(-2.6 * dt), Math.abs(i.throttle - this.lastThr) > 0.02 ? 1 : 0); this.lastThr = i.throttle;
    emit(1, 26 + thr * 60 + this.puff * 90, () => {
      const e = racer.engines[r() < 0.5 ? 0 : 1], w = r() * TAU, q = r() * 0.35;
      a.set(Math.cos(w) * q, Math.sin(w) * q, -3.6 - r() * 3 * thr).applyMatrix4(e.g.matrixWorld);
      const s = 7 + thr * 22; P0.spawn(t, a.x, a.y, a.z, i.vel.x * 0.55 - i.fwd.x * s + (r() - 0.5) * 2, i.vel.y * 0.5 + (r() - 0.3) * 1.6, i.vel.z * 0.55 - i.fwd.z * s + (r() - 0.5) * 2, 0.7 + r() * 1.1, 0.26 + r() * 0.16, 1.1 + r() * 1.5, P.Smoke);
    });
    emit(2, 5 + i.scrape * 260, () => {
      const L = r() < 0.5; a.copy(L ? racer.emitL[0] : racer.emitR[0]);
      if (i.scrape > 0.05 && r() < 0.95) a.set((r() - 0.5) * 1.6, -0.4, (r() - 0.5) * 4).applyMatrix4(racer.engines[L ? 0 : 1].g.matrixWorld);
      P0.spawn(t, a.x, a.y, a.z, i.vel.x * 0.9 + (r() - 0.5) * 7, i.vel.y + (r() - 0.2) * 5, i.vel.z * 0.9 + (r() - 0.5) * 7, 0.25 + r() * 0.55, 0.007 + r() * 0.006, 0.003, P.Spark);
    });
    P0.flush();
  }
}
