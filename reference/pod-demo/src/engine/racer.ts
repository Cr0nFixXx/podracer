import * as THREE from "three/webgpu";
import * as TSL from "three/tsl";
import type { TexSet } from "./assets";
import { Dash, decalAtlas } from "./decals";
import { MAT, MB, KIND, v3, type Mat } from "./geo";
import { U, decalMaterial, glassMaterial, screenMaterial, surfaceMaterial, type N } from "./materials";
import { buildNacelle, nacelleDecals, type NacelleGeo } from "./nacelle";
import { buildPod, podDecals } from "./pod";
import { TAU, clamp, damp, lerp, noise2 } from "./util";

const { float, vec3, mx_noise_float, smoothstep, vec2, atan, positionLocal, length, uniform } = TSL as N;

export interface RacerInput {
  time: number; dt: number; throttle: number; boost: number; brake: number; steer: number; pitch: number; speed: number; alt: number;
  /** Manuelle Klappenstellung (Wartungsmodus) oder -1 */
  flapTest: number; power: number;
  accel: THREE.Vector3;
}

interface EngineRig {
  g: THREE.Group; inner: THREE.Group; side: 1 | -1; fan: THREE.Mesh; s2: THREE.Mesh; flaps: { o: THREE.Group; open: number; vel: number }[];
  act: THREE.InstancedMesh[]; petals: THREE.InstancedMesh; canard: THREE.Object3D; rudder: THREE.Object3D; can: number; rud: number;
}

const Z = v3(0, 0, 1);
const q0 = new THREE.Quaternion(), m0 = new THREE.Matrix4(), m1 = new THREE.Matrix4(), a0 = v3(), b0 = v3(), d0 = v3(), one = v3(1, 1, 1);

/** Dynamische Leitung: zwei Schwingungsmoden plus Durchhang, CPU-verformtes Rohr. */
class Cable {
  mesh: THREE.Mesh;
  private pos: THREE.BufferAttribute; private nor: THREE.BufferAttribute;
  private a1 = v3(); private v1 = v3(); private a2 = v3(); private w2 = v3();
  private lastMid = v3(); private lastVel = v3(); private first = true;
  private pts: THREE.Vector3[]; private nr: number; private n: number;
  constructor(public from: () => THREE.Vector3, public to: () => THREE.Vector3, private r: number, mat: Mat, material: THREE.Material, private slack: number, private seed: number, q: number) {
    this.n = Math.round(56 * Math.sqrt(q)); this.nr = Math.max(7, Math.round(10 * q));
    this.pts = Array.from({ length: this.n + 1 }, () => v3());
    const b = new MB(1);
    const line = Array.from({ length: this.n + 1 }, (_, i) => v3(0, 0, i * 0.1));
    b.use(mat).tube(line, r, this.nr / b.q, { cap: false });
    const g = b.build(), tint = g.getAttribute("tint") as THREE.BufferAttribute, mask = g.getAttribute("mask") as THREE.BufferAttribute;
    const W = this.nr + 1;
    // Endhülsen in Stahl
    for (let j = 0; j <= this.n; j++) if (this.sleeve(j) > 1.05) for (let i = 0; i < W; i++) { const k = j * W + i; tint.setXYZW(k, 0.74, 0.75, 0.76, 0.3); mask.setXYZW(k, 0.3, 0, 0.02, KIND.metal / 8); }
    this.pos = g.getAttribute("position") as THREE.BufferAttribute; this.nor = g.getAttribute("normal") as THREE.BufferAttribute;
    this.pos.setUsage(THREE.DynamicDrawUsage); this.nor.setUsage(THREE.DynamicDrawUsage);
    this.mesh = new THREE.Mesh(g, material);
    this.mesh.frustumCulled = false; this.mesh.castShadow = this.mesh.receiveShadow = true;
  }
  private sleeve(j: number) { const e = Math.min(j, this.n - j); return e <= 2 ? 1.5 : e === 3 ? 1.32 : 1; }
  update(time: number, dt: number, speed: number, buzz: number) {
    const A = this.from(), B = this.to(), mid = a0.copy(A).add(B).multiplyScalar(0.5);
    if (this.first) { this.lastMid.copy(mid); this.first = false; }
    const vel = b0.copy(mid).sub(this.lastMid).divideScalar(Math.max(dt, 1e-3)), acc = d0.copy(vel).sub(this.lastVel).divideScalar(Math.max(dt, 1e-3)).clampLength(0, 160);
    this.lastMid.copy(mid); this.lastVel.copy(vel);
    const w = 11 + this.seed * 2.4, s = this.seed * 13.7, k = Math.min(dt, 0.033);
    const g1 = noise2(time * 2.1, s) * speed * 0.055, g2 = noise2(s, time * 2.4) * speed * 0.05;
    for (const [x, v, f, z] of [[this.a1, this.v1, w, 1], [this.a2, this.w2, w * 1.9, 0.5]] as const) {
      v.addScaledVector(x, -f * f * k).addScaledVector(v, -Math.min(1, 3.4 * k)).addScaledVector(acc, -0.35 * z * k);
      v.x += g1 * z; v.y += g2 * z; x.addScaledVector(v, k).clampLength(0, 0.24 * z);
    }
    const L = A.distanceTo(B), sag = this.slack * L * (1 - clamp(speed / 170) * 0.45), n = this.n, p = this.pts;
    for (let i = 0; i <= n; i++) {
      const t = i / n, e = Math.sin(Math.PI * t), e2 = Math.sin(TAU * t), hum = Math.sin(time * (61 + this.seed * 9) + t * 14) * 0.0022 * buzz * e;
      p[i].lerpVectors(A, B, t).addScaledVector(this.a1, e).addScaledVector(this.a2, e2);
      p[i].y += -sag * 4 * t * (1 - t) + hum; p[i].x += hum;
    }
    const P = this.pos.array as Float32Array, No = this.nor.array as Float32Array, W = this.nr + 1, T = a0, X = b0, Y = d0;
    for (let j = 0, o = 0; j <= n; j++) {
      T.subVectors(p[Math.min(n, j + 1)], p[Math.max(0, j - 1)]).normalize();
      X.set(T.z, 0, -T.x).normalize(); Y.crossVectors(T, X);
      const r = this.r * this.sleeve(j);
      for (let i = 0; i < W; i++, o += 3) {
        const c = Math.cos((i / this.nr) * TAU), q = Math.sin((i / this.nr) * TAU), nx = X.x * c + Y.x * q, ny = X.y * c + Y.y * q, nz = X.z * c + Y.z * q;
        P[o] = p[j].x + nx * r; P[o + 1] = p[j].y + ny * r; P[o + 2] = p[j].z + nz * r; No[o] = nx; No[o + 1] = ny; No[o + 2] = nz;
      }
    }
    this.pos.needsUpdate = this.nor.needsUpdate = true;
  }
}

export class Racer {
  group = new THREE.Group();
  engines: EngineRig[] = [];
  pod = new THREE.Group();
  tris = 0;
  rpm = 0.25; nozzle = 0; heat = 0.2;
  emitL = [v3(), v3()]; emitR = [v3(), v3()];
  dash = new Dash();
  private cables: Cable[] = [];
  private nac!: NacelleGeo;
  private head!: THREE.Mesh; private sticks: THREE.Mesh[] = []; private podFlaps: { o: THREE.Mesh; open: number }[] = []; private podRud: THREE.Mesh[] = [];
  private discU = uniform(0) as N; private dashT = 0;
  private look = 0;
  surface!: THREE.MeshStandardNodeMaterial;

  /** Aufbau in Schritten, damit der Ladebildschirm flüssig bleibt. */
  async build(tex: TexSet, quality: number, step: (l: string) => Promise<void>) {
    const { tex: atlas, rect } = decalAtlas();
    const surf = (this.surface = surfaceMaterial(tex)), decal = decalMaterial(atlas, tex);
    const mesh = (g: THREE.BufferGeometry, m: THREE.Material = surf, sh = true) => { const o = new THREE.Mesh(g, m); o.castShadow = sh; o.receiveShadow = true; return o; };
    await step("Turbinen fräsen");
    const n = (this.nac = buildNacelle(quality));
    await step("Triebwerke montieren");
    const disc = this.fanDisc();
    for (const side of [1, -1] as const) {
      const g = new THREE.Group(), inner = new THREE.Group();
      inner.scale.x = side; g.add(inner); g.position.set(side * 1.85, 0, 3.4);
      inner.add(mesh(n.body));
      const fan = mesh(n.fan), s2 = mesh(n.stage2); inner.add(fan, s2);
      const dm = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.585, 72, 6), disc); dm.position.z = 3.2 - 0.7; inner.add(dm);
      const flaps = n.flaps.map((f) => { const p = new THREE.Group(); f.m.decompose(p.position, p.quaternion, p.scale); const o = new THREE.Group(); o.add(mesh(f.geo)); p.add(o); inner.add(p); return { o, open: 0, vel: 0 }; });
      const act = n.act.map((a) => { const i = new THREE.InstancedMesh(a, surf, 4); i.castShadow = i.receiveShadow = true; i.frustumCulled = false; i.instanceMatrix.setUsage(THREE.DynamicDrawUsage); inner.add(i); return i; });
      const petals = new THREE.InstancedMesh(n.petal, surf, 16); petals.castShadow = petals.receiveShadow = true; petals.frustumCulled = false; petals.instanceMatrix.setUsage(THREE.DynamicDrawUsage); inner.add(petals);
      const canard = mesh(n.canard); canard.position.copy(n.canardAt); inner.add(canard);
      const rp = new THREE.Group(); n.rudderM.decompose(rp.position, rp.quaternion, rp.scale); const rudder = mesh(n.rudder); rp.add(rudder); inner.add(rp);
      g.add(mesh(nacelleDecals(side, rect), decal, false));
      this.group.add(g);
      this.engines.push({ g, inner, side, fan, s2, flaps, act, petals, canard, rudder, can: 0, rud: 0 });
    }
    await step("Cockpit einrichten");
    const p = buildPod(quality);
    this.pod.position.set(0, 0, -5);
    this.pod.add(mesh(p.body), mesh(podDecals(rect), decal, false), mesh(p.glass, glassMaterial(tex), false), mesh(p.screen, screenMaterial(this.dash.tex), false));
    this.head = mesh(p.head); this.head.position.copy(p.headAt); this.pod.add(this.head);
    this.sticks = p.sticks.map((s) => { const o = mesh(p.stick); o.position.copy(s); this.pod.add(o); return o; });
    this.podFlaps = p.flaps.map((f) => { const g = new THREE.Group(); f.m.decompose(g.position, g.quaternion, g.scale); const o = mesh(f.geo); g.add(o); this.pod.add(g); return { o, open: 0 }; });
    this.podRud = p.rudderM.map((M) => { const g = new THREE.Group(); M.decompose(g.position, g.quaternion, g.scale); const o = mesh(p.rudder); g.add(o); this.pod.add(g); return o; });
    this.group.add(this.pod);
    await step("Steuerkabel spannen");
    const at = (o: THREE.Object3D, l: THREE.Vector3) => { const t = v3(); return () => t.copy(l).applyMatrix4(o.matrixWorld); };
    this.engines.forEach((e, k) => {
      const big = [n.anchors[0], n.anchors[1]], sm = [n.anchors[2], n.anchors[3], n.anchors[4]], o = k ? 0 : 2;
      this.cables.push(new Cable(at(e.inner, big[0]), at(this.pod, p.anchors.big[o + 1]), 0.0235, MAT.gun, surf, 0.012, 1 + k * 0.7, quality), new Cable(at(e.inner, big[1]), at(this.pod, p.anchors.big[o]), 0.0235, MAT.gun, surf, 0.014, 2.1 + k * 0.6, quality));
      const mt = [MAT.hoseRed, MAT.rubber, MAT.hoseBlue];
      sm.forEach((s, i) => this.cables.push(new Cable(at(e.inner, s), at(this.pod, p.anchors.small[(k ? 0 : 3) + i]), [0.0115, 0.014, 0.0095][i], mt[i], surf, 0.034 + i * 0.012, 3 + i * 0.8 + k * 0.37, quality)));
    });
    this.cables.forEach((c) => this.group.add(c.mesh));
    this.tris = Math.round(n.tris * 2 + p.tris + this.cables.reduce((s, c) => s + c.mesh.geometry.index!.count / 3, 0));
  }

  private fanDisc() {
    const m = new THREE.MeshStandardNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide });
    m.name = "FanBlur";
    const r = length(positionLocal.xy), a = atan(positionLocal.y, positionLocal.x);
    const s = mx_noise_float(vec2(r.mul(26), a.mul(1.3).add(U.time.mul(5)))).mul(0.4).add(0.62);
    m.colorNode = vec3(0.32, 0.31, 0.29).mul(s); m.metalnessNode = float(0.85); m.roughnessNode = float(0.42);
    m.opacityNode = this.discU.mul(smoothstep(0.19, 0.23, r)).mul(s).mul(0.62);
    return m;
  }

  update(i: RacerInput) {
    const { dt, time } = i, n = this.nac;
    const thr = clamp(i.throttle * 0.82 + i.boost * 0.35, 0, 1.15) * i.power;
    this.rpm = damp(this.rpm, i.power * (0.22 + thr * 0.78), thr > this.rpm ? 1.6 : 0.9, dt);
    this.heat = damp(this.heat, i.power * (0.16 + thr * 0.95), thr > this.heat ? 2.2 : 0.7, dt);
    this.nozzle = damp(this.nozzle, thr, 4, dt);
    U.heat.value = 0.25 + this.heat ** 2 * 9;
    U.repulsor.value = i.power * (2.3 + Math.sin(time * 9) * 0.12 + i.throttle * 0.6);
    U.brake.value = i.brake > 0.05 ? 7 : 0.35;
    U.lamp.value = 1.9;
    this.discU.value = clamp((this.rpm - 0.3) * 1.5);

    this.engines.forEach((e) => {
      const w = 2 + this.rpm * 7.2;
      e.fan.rotation.z += w * dt; e.s2.rotation.z -= w * 1.21 * dt;
      // Klappen: Bremse öffnet alle, Lenkung öffnet kurveninnen, Nicken oben/unten versetzt
      const inside = clamp(i.steer * e.side), pitch = i.pitch;
      e.flaps.forEach((f, k) => {
        const bias = [0.5, 1, 1, 0.42][k];
        let t = i.brake * (0.94 + 0.06 * bias) + inside * 0.62 * bias + (k === 0 ? clamp(pitch) : k === 3 ? clamp(-pitch) : 0) * 0.4;
        if (i.flapTest >= 0) t = i.flapTest;
        t = clamp(t) + (t > 0.05 ? noise2(time * 9, k * 7 + e.side) * 0.008 * clamp(i.speed / 60) : 0);
        const acc = (t - f.open) * 190 - f.vel * 21;
        f.vel = clamp(f.vel + acc * dt, -4.6, 4.6); f.open = clamp(f.open + f.vel * dt, 0, 1.04);
        f.o.rotation.x = -f.open * 1.01;
        // Hydraulik nachführen
        const d = n.flaps[k];
        a0.copy(d.base);
        b0.copy(d.lug).applyAxisAngle(v3(1, 0, 0), f.o.rotation.x).applyMatrix4(d.m);
        d0.subVectors(b0, a0); const L = d0.length(); d0.divideScalar(L);
        q0.setFromUnitVectors(Z, d0);
        e.act[0].setMatrixAt(k, m0.compose(a0, q0, one));
        e.act[1].setMatrixAt(k, m0.compose(b0.copy(a0).addScaledVector(d0, clamp((L - 0.33) * 0.5, 0.02, 0.26)), q0, one));
        e.act[2].setMatrixAt(k, m0.compose(b0.copy(a0).addScaledVector(d0, L - 0.33), q0, one));
      });
      for (const a of e.act) a.instanceMatrix.needsUpdate = true;
      // Schubdüse: im Teillastbetrieb eng, unter Volllast weit
      const op = lerp(-0.085, 0.11, clamp(this.nozzle)) + noise2(time * 13, e.side * 5) * 0.004 * this.rpm;
      for (let k = 0; k < 16; k++) {
        m0.makeRotationZ((k / 16) * TAU); m1.makeTranslation(0, 0.588, 3.2 - 5.47); m0.multiply(m1); m0.multiply(m1.makeRotationX(op)); e.petals.setMatrixAt(k, m0);
      }
      e.petals.instanceMatrix.needsUpdate = true;
      e.can = damp(e.can, -pitch * 0.3 + i.steer * e.side * -0.24 + i.brake * 0.32 + noise2(time * 3.1, e.side * 3) * 0.02, 9, dt); e.canard.rotation.x = e.can;
      e.rud = damp(e.rud, -i.steer * e.side * 0.42 + i.brake * 0.22, 10, dt); e.rudder.rotation.x = e.rud;
    });

    this.look = damp(this.look, i.steer, 4, dt);
    this.head.rotation.set(noise2(time * 0.5, 3) * 0.08 - i.pitch * 0.1, this.look * 0.62 + noise2(time * 0.35, 9) * 0.22 * (1 - clamp(i.speed / 30)), -this.look * 0.12);
    this.sticks.forEach((s) => s.rotation.set(i.throttle * 0.2 - i.brake * 0.26 + 0.02, 0, -this.look * -0.24));
    this.podFlaps.forEach((f, k) => { const t = i.flapTest >= 0 ? i.flapTest : clamp(i.brake * 0.9 + clamp((k ? -1 : 1) * i.steer) * 0.5); f.open = damp(f.open, t, 8, dt); f.o.rotation.x = -f.open * 0.92; });
    this.podRud.forEach((r) => { r.rotation.x = damp(r.rotation.x, i.steer * 0.36, 9, dt); });

    this.group.updateMatrixWorld(true);
    this.engines.forEach((e, k) => n.emit.forEach((p, j) => (k ? this.emitR : this.emitL)[j].copy(p).applyMatrix4(e.inner.matrixWorld)));
    this.cables.forEach((c) => c.update(time, dt, i.speed, this.rpm));

    this.dashT -= dt;
    if (this.dashT <= 0) { this.dashT = 0.08; this.dash.draw(i.speed * 3.6, thr, i.flapTest >= 0 ? i.flapTest : i.brake, i.steer, i.alt, clamp(i.power * (0.9 + noise2(time * 2, 1) * 0.08))); }
  }
}
