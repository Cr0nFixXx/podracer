import * as THREE from "three/webgpu";
import type { Racer } from "./racer";
import type { Track } from "./track";
import { clamp, damp, lerp, noise2, smooth } from "./util";

export type Mode = "hover" | "manual" | "auto";
export interface Controls { throttle: number; brake: number; steer: number; lift: number; boost: boolean }

interface Body { y: number; vy: number; roll: number; pitch: number }

/** Schwebe- und Flugphysik: Feder-Dämpfer je Körper, Schub, Luftwiderstand, Klappenbremse, geschleppte Gondel. */
export class Drive {
  mode: Mode = "hover";
  input: Controls = { throttle: 0, brake: 0, steer: 0, lift: 0, boost: false };
  pos = new THREE.Vector3(); vel = new THREE.Vector3(); fwd = new THREE.Vector3(0, 0, 1); left = new THREE.Vector3(1, 0, 0);
  yaw = 0; yawRate = 0; speed = 0; thr = 0; brk = 0; steer = 0; boost = 0; lift = 0; pitchCmd = 0; scrape = 0; alt = 1; accel = new THREE.Vector3();
  s = 0; lapTime = 0; best = 0; laps = 0; private sPrev = 0;
  private along = 0; private lat = 0; private latV = 0; private stretch = 0;
  private b: Body[] = [0, 1, 2].map(() => ({ y: 0, vy: 0, roll: 0, pitch: 0 }));
  private acc = 0;

  constructor(private track: Track, private racer: Racer) { this.reset(); }
  reset() {
    const p = this.track.at(this.track.s0);
    this.pos.set(p.x, 0, p.z); this.yaw = Math.atan2(p.tx, p.tz); this.vel.set(0, 0, 0); this.speed = this.yawRate = this.thr = this.brk = this.steer = this.lift = this.lat = this.latV = 0;
    this.s = this.sPrev = this.track.s0; this.lapTime = 0; this.laps = 0;
    for (const [i, b] of this.b.entries()) { const [x, z] = this.place(i); b.y = this.track.height(x, z) + (i < 2 ? 1.6 : 1.35); b.vy = 0; }
    this.apply(0, 0);
  }
  private place(i: number): [number, number] {
    const f = this.fwd.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)), l = this.left.set(f.z, 0, -f.x);
    if (i < 2) { const s = i ? -1 : 1; return [this.pos.x + l.x * 1.85 * s, this.pos.z + l.z * 1.85 * s]; }
    const d = 8.4 + this.stretch; return [this.pos.x - f.x * d + l.x * this.lat, this.pos.z - f.z * d + l.z * this.lat];
  }

  private pilot() {
    const T = this.track, i = T.nearest(this.pos.x, this.pos.z), v = this.speed, look = 13 + v * 0.52, q = T.at(i + look);
    const want = Math.atan2(q.x - this.pos.x, q.z - this.pos.z); let e = want - this.yaw; e = Math.atan2(Math.sin(e), Math.cos(e));
    let k = 0; for (let d = 4; d < 24 + v * 1.75; d += 5) k = Math.max(k, Math.abs(T.at(i + d).k) * (1 - d / (90 + v * 4)));
    const vT = Math.min(103, Math.sqrt(47 / (k + 1e-4))), dv = vT - v;
    this.input.steer = clamp(e * 2.9 - this.yawRate * 0.16, -1, 1);
    this.input.throttle = clamp(0.4 + dv * 0.075); this.input.brake = clamp((-dv - 2.5) * 0.085); this.input.boost = dv > 24 && k < 0.004; this.input.lift = 0;
  }

  update(dt: number, time: number) {
    this.acc = Math.min(this.acc + dt, 0.1);
    const h = 1 / 120; while (this.acc >= h) { this.sub(h, time); this.acc -= h; }
    this.apply(dt, time);
  }

  private sub(dt: number, time: number) {
    const T = this.track;
    if (this.mode === "auto") this.pilot();
    if (this.mode === "hover") Object.assign(this.input, { throttle: 0, steer: 0, lift: 0, boost: false, brake: this.speed > 1 ? 0.8 : 0 });
    const c = this.input;
    this.thr = damp(this.thr, c.throttle, 3.2, dt); this.brk = damp(this.brk, c.brake, 7, dt); this.steer = damp(this.steer, c.steer, 5.5, dt); this.boost = damp(this.boost, c.boost ? 1 : 0, 3, dt);
    const f = this.fwd.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)), l = this.left.set(f.z, 0, -f.x);
    let vf = this.vel.dot(f), vl = this.vel.dot(l);
    const drag = 0.0029 * vf * Math.abs(vf) + 0.06 * vf, brake = this.brk * (Math.min(17, Math.abs(vf) * 6) + 0.0046 * vf * vf) * Math.sign(vf);
    const a = this.thr * 34 + this.boost * 31 - drag - brake;
    vf += a * dt;
    if (this.mode === "manual" && c.brake > 0.5 && vf < 6) vf = Math.max(vf - 7 * dt, -9);
    if (this.mode === "hover" && Math.abs(vf) < 0.4) vf *= 1 - 3 * dt;
    const rate = this.steer * Math.min(1.25, 50 / Math.max(Math.abs(vf), 18)) * (0.45 + 0.55 * smooth(0, 14, Math.abs(vf)));
    this.yawRate = damp(this.yawRate, rate, 4.4, dt); this.yaw += this.yawRate * dt;
    vl *= Math.exp(-(2.1 + 0.9 * smooth(60, 10, vf)) * dt);

    // Schluchtwand: weicher Abstoß, bei Kontakt Funken und Tempoverlust
    const i = T.nearest(this.pos.x, this.pos.z), lat = T.lateral(this.pos.x, this.pos.z, i), side = lat >= 0 ? 1 : -1, over = Math.abs(lat) - (T.half(i, side) - 6.2), q = T.at(i);
    this.scrape = damp(this.scrape, 0, 6, dt);
    if (over > 0) {
      const nx = -q.tz * side, nz = q.tx * side, push = over * 26 * dt; vl += (nx * l.x + nz * l.z) * push; vf += (nx * f.x + nz * f.z) * push;
      let e = Math.atan2(q.tx, q.tz) - this.yaw; e = Math.atan2(Math.sin(e), Math.cos(e)); if (Math.abs(e) > 2) e = 0; this.yaw += clamp(e, -1, 1) * dt * 1.7 * clamp(over / 2);
      if (over > 2.4) { this.pos.x += nx * (over - 2.4); this.pos.z += nz * (over - 2.4); if (vf > 14) { this.scrape = 1; vf *= 1 - 1.1 * dt; } }
    }
    this.vel.set(f.x * vf + l.x * vl, this.vel.y, f.z * vf + l.z * vl); this.pos.x += this.vel.x * dt; this.pos.z += this.vel.z * dt; this.speed = Math.abs(vf);
    this.along = damp(this.along, a, 5, dt);
    // Gondel: elastisch geschleppt, schwingt in Kurven nach außen
    const out = -this.yawRate * vf; this.latV += (-this.lat * 10 - this.latV * 3.6 + clamp(out, -60, 60) * 0.3) * dt; this.lat = clamp(this.lat + this.latV * dt, -2.6, 2.6);
    this.stretch = damp(this.stretch, clamp(this.along * 0.007, -0.22, 0.3), 6, dt);
    this.lift = clamp(this.lift + (c.lift > 0 ? c.lift * 7.5 : c.lift * 9 - (this.lift > 0 ? 1.4 : 0)) * dt, 0, 13);
    this.pitchCmd = damp(this.pitchCmd, clamp(c.lift * 0.7 + clamp(this.along / 60, -0.4, 0.4)), 5, dt);

    for (const [n, b] of this.b.entries()) {
      const [x, z] = this.place(n), pod = n === 2, pv = clamp(vf * 0.1, 0, 9), g = Math.max(T.height(x, z), T.height(x + f.x * pv, z + f.z * pv) - 0.25, (T.height(x + f.x * 2.6, z + f.z * 2.6) + T.height(x - f.x * 2.6, z - f.z * 2.6)) / 2);
      const bank = clamp(-this.yawRate * vf * 0.0098, -0.55, 0.55), arm = n === 0 ? 1.85 : n === 1 ? -1.85 : 0;
      const wob = noise2(time * 0.9, n * 11) * 0.05 + noise2(time * 5.3, n * 5) * 0.012 * (1 + vf * 0.02);
      const goal = g + (pod ? 1.36 : 1.62) + this.lift + Math.sin(bank) * arm * 0.95 + Math.abs(bank) * 0.9 + clamp(vf / 100) * 0.5 + wob;
      const k = pod ? 40 : 52; b.vy += ((goal - b.y) * k - b.vy * (pod ? 8.4 : 10)) * dt; b.y += b.vy * dt; if (b.y < g + 0.86) { b.y = g + 0.86; b.vy = Math.max(b.vy, 0.6); }
      const sl = Math.atan2(T.height(x + f.x * 3, z + f.z * 3) - T.height(x - f.x * 3, z - f.z * 3), 6);
      b.pitch = damp(b.pitch, sl * (this.lift > 2 ? 0.25 : 0.8) + clamp(this.along * 0.0026, -0.11, 0.09) + clamp(b.vy * 0.03, -0.14, 0.14), 6, dt);
      b.roll = damp(b.roll, bank + (pod ? this.lat * 0.1 : 0) + noise2(time * 1.3, n * 3 + 40) * 0.012, pod ? 4 : 6.5, dt);
    }
    // Rundenzählung
    this.s = i; if (this.mode !== "hover") this.lapTime += dt; const rel = (x: number) => (x - T.s0 - 54 + T.L * 2) % T.L; if (rel(this.sPrev) > T.L * 0.9 && rel(i) < T.L * 0.1 && this.speed > 5) { if (this.laps > 0 && this.lapTime > 8) this.best = this.best ? Math.min(this.best, this.lapTime) : this.lapTime; this.laps++; this.lapTime = 0; } this.sPrev = i;
  }

  private apply(_dt: number, time: number) {
    const R = this.racer, e = new THREE.Euler(0, 0, 0, "YXZ"), v = this.speed;
    for (let i = 0; i < 2; i++) {
      const [x, z] = this.place(i), b = this.b[i], buzz = 0.0022 * R.rpm, g = R.engines[i].g, toe = (i ? 1 : -1) * 0.006 * clamp(this.brk * 3);
      g.position.set(x + noise2(time * 23, i * 4) * buzz, b.y + noise2(time * 27, i * 4 + 9) * buzz, z);
      e.set(-b.pitch + noise2(time * 0.7, i * 8) * 0.008, this.yaw + toe + this.yawRate * 0.05 + noise2(time * 1.1, i * 6 + 2) * 0.006 * (1 + v * 0.012), b.roll); g.quaternion.setFromEuler(e);
    }
    const [x, z] = this.place(2), b = this.b[2]; R.pod.position.set(x, b.y, z); e.set(-b.pitch, this.yaw + Math.atan2(this.lat, 8.4) * 1.1, b.roll); R.pod.quaternion.setFromEuler(e);
    this.pos.y = lerp(this.b[0].y, this.b[1].y, 0.5); this.vel.y = (this.b[0].vy + this.b[1].vy) / 2;
    this.alt = this.pos.y - this.track.height(this.pos.x, this.pos.z) - 0.8;
  }
  /** Mittelpunkt des Gesamtfahrzeugs. */
  center(o: THREE.Vector3) { return o.copy(this.pos).addScaledVector(this.fwd, -3.6).setY((this.pos.y + this.b[2].y) / 2); }
}
