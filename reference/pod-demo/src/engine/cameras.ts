import * as THREE from "three/webgpu";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import type { Drive } from "./drive";
import type { Racer } from "./racer";
import type { CamId } from "./settings";
import type { Track } from "./track";
import { clamp, damp, noise2 } from "./util";

export const CAMS: { id: CamId; label: string; key: string }[] = [
  { id: "orbit", label: "Frei", key: "1" }, { id: "chase", label: "Verfolger", key: "2" }, { id: "cockpit", label: "Cockpit", key: "3" }, { id: "engine", label: "Triebwerk", key: "4" }, { id: "binder", label: "Binder", key: "5" },
  { id: "nozzle", label: "Düse", key: "6" }, { id: "flaps", label: "Klappen", key: "7" }, { id: "track", label: "Strecke", key: "8" }, { id: "drone", label: "Drohne", key: "9" }, { id: "cinema", label: "Regie", key: "0" },
];

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
interface Shot { p: THREE.Vector3; t: THREE.Vector3; fov: number; focus?: THREE.Vector3; stiff?: number; roll?: number }

export class Cameras {
  cam: THREE.PerspectiveCamera; orbit: OrbitControls;
  id: CamId = "orbit"; active: CamId = "orbit"; fovScale = 1; focusDist = 12; tight = false;
  private p = V(); private t = V(); private fov = 38; private blend = 1; private fromP = V(); private fromT = V(); private last = V(); private stand = { p: V(), s: -1e9, side: 1 };
  private cine = { i: 0, t: 0 }; private chase = V(); private init = false; idle = 0;

  constructor(dom: HTMLElement, private racer: Racer, private drive: Drive, private track: Track) {
    this.cam = new THREE.PerspectiveCamera(38, 1, 0.08, 6500);
    this.orbit = new OrbitControls(this.cam, dom);
    Object.assign(this.orbit, { enableDamping: true, dampingFactor: 0.06, minDistance: 1.1, maxDistance: 60, maxPolarAngle: 1.62, enablePan: true, rotateSpeed: 0.55, zoomSpeed: 0.8 });
    this.orbit.addEventListener("start", () => { this.idle = -12; });
    this.home();
  }
  home() { const c = this.drive.center(V()); this.orbit.target.copy(c).add(V(0.55, 0.05, 1.7)); this.cam.position.copy(c).add(V(6.7, 0.85, 12.4)); this.last.copy(c); this.p.copy(this.cam.position); this.t.copy(this.orbit.target); }
  /** Freie Kamera ohne Überblendung auf ein Detail richten. */
  look(p: THREE.Vector3, t: THREE.Vector3) { this.orbit.target.copy(t); this.cam.position.copy(p); this.p.copy(p); this.t.copy(t); this.blend = 1; }
  set(id: CamId) {
    if (id === this.id && id !== "cinema") return;
    this.fromP.copy(this.p); this.fromT.copy(this.t); this.blend = 0; this.id = id; this.cine = { i: 0, t: 0 };
    if (id === "orbit") { const c = this.drive.center(V()); this.last.copy(c); if (this.p.distanceTo(c) > 22 || this.p.distanceTo(c) < 2) { this.cam.position.copy(c).add(V(6.7, 1.6, 12.4)); this.p.copy(this.cam.position); this.fromP.copy(this.p); } this.orbit.target.copy(c); }
  }

  private shot(id: CamId, time: number, dt: number): Shot {
    const { racer: R, drive: D } = this, L = R.engines[0].g.matrixWorld, Rr = R.engines[1].g.matrixWorld, P = R.pod.matrixWorld, on = (m: THREE.Matrix4, x: number, y: number, z: number) => V(x, y, z).applyMatrix4(m);
    const n = (f: number, s: number, a: number) => noise2(time * f, s) * a, v = D.speed;
    switch (id) {
      case "chase": {
        const want = R.pod.position.clone().addScaledVector(D.fwd, -4.3 - v * 0.009).add(V(0, 1.55 + v * 0.002, 0)).addScaledVector(D.left, -D.yawRate * 1.5);
        if (!this.init || this.chase.distanceTo(want) > 40) { this.chase.copy(want); this.init = true; }
        // Eigenbewegung mitführen, damit die Kamera bei hohem Tempo nicht zurückfällt
        this.chase.addScaledVector(D.vel, dt).lerp(want, 1 - Math.exp(-7 * dt)); this.chase.y = Math.max(this.chase.y, this.track.height(this.chase.x, this.chase.z) + 0.9);
        const sh = clamp(v / 110) ** 2 * 0.045; return { p: this.chase.clone().add(V(n(11, 1, sh), n(13, 2, sh), n(12, 3, sh))), t: D.pos.clone().addScaledVector(D.fwd, 5).add(V(0, 0.5, 0)), fov: 47 + v * 0.13, stiff: 0, focus: D.pos, roll: -D.yawRate * 0.07 };
      }
      case "cockpit": { const e = 0.0022 + clamp(v / 110) * 0.006; return { p: on(P, n(9, 1, e), 0.695 + n(11, 2, e), -0.42), t: on(P, D.steer * 1.1, 0.34 + n(8, 5, e * 3), 6), fov: 68 + v * 0.06, stiff: 0, focus: on(L, -1.85, 0, 0) }; }
      case "engine": return { p: on(L, 2.5 + n(0.2, 1, 0.25), 0.72 + n(0.23, 2, 0.15), 4.6), t: on(L, 0.15, 0, 0.9), fov: 36, stiff: 0, focus: on(L, 0.6, 0.1, 1.7) };
      case "binder": return { p: on(L, -1.85 + n(0.2, 3, 0.3), 0.92 + n(0.19, 4, 0.12), 4.5), t: R.emitL[0].clone().lerp(R.emitR[0], 0.5).add(V(0, -0.1, 0)), fov: 34, stiff: 0, focus: R.emitL[0].clone().lerp(R.emitR[0], 0.5) };
      case "nozzle": return { p: on(L, 1.75 + n(0.2, 5, 0.2), 0.62, -5.6), t: on(L, -0.1, 0, -1.6), fov: 38, stiff: 0, focus: on(L, 0.35, 0.1, -3) };
      case "flaps": return { p: on(Rr, -2.35 + n(0.2, 6, 0.15), 1.35, -1.9), t: on(Rr, -0.25, 0.32, -0.1), fov: 38, stiff: 0, focus: on(Rr, -0.5, 0.6, 0) };
      case "track": {
        const T = this.track, S = this.stand, i = D.s, d = ((S.s - i + T.L * 1.5) % T.L) - T.L / 2;
        if (d < -46 - v * 0.2 || d > 260) { const s = i + 48 + v * 1.15, side = (S.side = -S.side), q = T.at(s), w = T.half(s, side) - 7.5, x = q.x + q.tz * side * w, z = q.z - q.tx * side * w; S.s = q.i; S.p.set(x, T.height(x, z) + 1.35 + Math.random() * 1.6, z); }
        const c = D.center(V()), dist = S.p.distanceTo(c); return { p: S.p, t: c.addScaledVector(D.vel, 0.04), fov: clamp(1050 / (dist + 12), 13, 46), stiff: 0, focus: c };
      }
      case "drone": { const c = D.center(V()), a = D.yaw + 0.62 + n(0.05, 9, 0.5); return { p: c.clone().add(V(-Math.sin(a) * 15, 11 + n(0.1, 3, 1), -Math.cos(a) * 15)), t: c.addScaledVector(D.fwd, 5), fov: 44, stiff: 3.2, focus: c }; }
      case "cinema": {
        const seq: CamId[] = v > 12 ? ["track", "chase", "flaps", "drone", "track", "binder", "cockpit", "nozzle"] : ["engine", "binder", "flaps", "nozzle", "drone"], len = [6.5, 6, 4.6, 6, 6.5, 4.6, 5.5, 4.6];
        this.cine.t += dt; if (this.cine.t > len[this.cine.i % len.length]) { this.cine.t = 0; this.cine.i++; this.blend = 1; this.stand.s = -1e9; }
        this.active = seq[this.cine.i % seq.length]; return this.shot(this.active, time, dt);
      }
      default: return { p: this.cam.position, t: this.orbit.target, fov: 38 };
    }
  }

  update(time: number, dt: number) {
    const c = this.drive.center(V());
    let roll = 0;
    this.active = this.id;
    this.orbit.enabled = this.id === "orbit" && this.blend > 0.6;
    if (this.id === "orbit") {
      const d = c.clone().sub(this.last); this.cam.position.copy(this.p).add(d); this.orbit.target.add(d); this.fromP.add(d); this.fromT.add(d);
      this.idle += dt; this.orbit.autoRotate = this.idle > 0 && this.drive.speed < 3; this.orbit.autoRotateSpeed = 0.3 * clamp(this.idle * 0.3) * Math.cos(this.idle * 0.13);
      this.orbit.update(dt);
      this.p.copy(this.cam.position); this.t.copy(this.orbit.target); this.fov = damp(this.fov, 38, 5, dt); this.focusDist = this.p.distanceTo(this.t);
    } else {
      const s = this.shot(this.id, time, dt), k = s.stiff ? 1 - Math.exp(-s.stiff * dt) : 1; this.p.lerp(s.p, k); this.t.lerp(s.t, s.stiff ? 1 - Math.exp(-s.stiff * 2 * dt) : 1);
      this.fov = this.blend >= 1 ? s.fov : damp(this.fov, s.fov, 5, dt); roll = s.roll ?? 0; this.focusDist = damp(this.focusDist, this.p.distanceTo(s.focus ?? s.t), 12, dt);
    }
    this.last.copy(c);
    const pos = this.p.clone(), tgt = this.t.clone();
    if (this.blend < 1) { this.blend = Math.min(1, this.blend + dt / 0.9); const e = this.blend * this.blend * (3 - 2 * this.blend); pos.lerpVectors(this.fromP, this.p, e); tgt.lerpVectors(this.fromT, this.t, e); }
    if (this.active !== "cockpit") pos.y = Math.max(pos.y, this.track.height(pos.x, pos.z) + 0.32);
    this.cam.position.copy(pos); this.cam.up.set(0, 1, 0); this.cam.lookAt(tgt); if (roll) this.cam.rotateZ(roll);
    const f = clamp(this.fov * this.fovScale, 8, 110); if (Math.abs(f - this.cam.fov) > 1e-3) { this.cam.fov = f; this.cam.updateProjectionMatrix(); }
    this.tight = this.active === "engine" || this.active === "binder" || this.active === "nozzle" || this.active === "flaps";
    this.cam.updateMatrixWorld();
  }
  resize(w: number, h: number) { this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
}
