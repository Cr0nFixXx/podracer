import * as THREE from "three/webgpu";
import { loadTextures, type TexSet } from "./assets";
import { Cameras } from "./cameras";
import { Drive, type Mode } from "./drive";
import { Effects } from "./fx";
import { U } from "./materials";
import { Pipeline } from "./post";
import { buildProps } from "./props";
import { Racer } from "./racer";
import { PIPELINE_KEYS, type CamId, type Settings } from "./settings";
import { FocusShadow } from "./shadow";
import { Sky } from "./sky";
import { clamp, damp } from "./util";
import { World } from "./world";

type Gpu = { device?: { queue: { onSubmittedWorkDone(): Promise<void> } }; isWebGPUBackend?: boolean };

/** Verbindet Renderer, Szene, Physik und Eingabe. */
export class Lab {
  renderer!: THREE.WebGPURenderer; scene = new THREE.Scene(); sky!: Sky; racer = new Racer(); world!: World; drive!: Drive; cams!: Cameras; fx!: Effects; post!: Pipeline; shadow: FocusShadow | null = null;
  flapTest = -1; time = 0; fps = 60;
  private tex!: TexSet; private spots: THREE.SpotLight[] = []; private keys = new Set<string>(); private wet = 0; private wetGoal = 0; private sunBase = 1;
  private last = 0; private c = new THREE.Vector3(); private stat = { tris: 0, calls: 0 };

  constructor(private canvas: HTMLCanvasElement, public settings: Settings) {}

  async init(progress: (label: string, f: number) => void) {
    const s = this.settings, STEPS = 12 + 9; let done = 0;
    const step = async (l: string) => { progress(l, Math.min(0.97, ++done / STEPS)); await new Promise((r) => setTimeout(r, 0)); };
    progress("Renderer starten", 0.02);
    const r = (this.renderer = new THREE.WebGPURenderer({ canvas: this.canvas, antialias: false, forceWebGL: s.backend === "webgl", powerPreference: "high-performance" }));
    await r.init();
    r.shadowMap.enabled = s.shadowRes > 0; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.NoToneMapping; r.info.autoReset = false;
    this.scene.background = new THREE.Color(0);
    this.sky = new Sky(this.scene);
    await step("HDRI-Himmel laden");
    [this.tex] = await Promise.all([loadTextures(s, (l) => { progress(l, Math.min(0.97, ++done / STEPS)); }), this.sky.set(s.sky, s, r)]);
    await this.racer.build(this.tex, s.geometry, step); this.scene.add(this.racer.group);
    this.world = new World(); await this.world.build(this.tex, s, step); this.scene.add(this.world.group);
    await step("Boxenplatz aufbauen");
    const props = buildProps(this.world.track, this.racer, this.racer.surface, s.geometry); this.scene.add(props.group); this.spots = props.spots;
    this.drive = new Drive(this.world.track, this.racer);
    this.fx = new Effects(this.racer, this.sky, s.particles, s.preset === "low" ? 16 : 26); this.scene.add(this.fx.group);
    this.cams = new Cameras(this.canvas, this.racer, this.drive, this.world.track);
    this.shadows(); this.weather(true);
    this.post = new Pipeline(r, this.scene, this.cams.cam, this.sky, this.shadow!); this.pipeline();
    this.resize(); this.bind();
    await step("Shader kompilieren");
    for (let i = 0; i < 3; i++) { this.step(1 / 60); this.draw(); await this.gpuIdle(); await new Promise((q) => setTimeout(q, 0)); }
    progress("Bereit", 1);
  }
  async gpuIdle() { await (this.renderer.backend as unknown as Gpu).device?.queue.onSubmittedWorkDone(); }

  /* ---------- Konfiguration ---------- */
  private shadows() {
    const s = this.settings, l = this.sky.sun;
    this.shadow?.dispose(); l.castShadow = s.shadowRes > 0;
    this.shadow = new FocusShadow(l, s.shadowRes || 1024, s.shadowSoftness);
    (l.shadow as unknown as { shadowNode: unknown }).shadowNode = this.shadow;
  }
  private pipeline() { this.post.build(this.settings); this.post.look(this.settings); this.fx.parts.setDepth(this.post.depth); }
  private weather(now = false) {
    const p = this.sky.preset, s = this.settings; this.wetGoal = p.wet; if (now) this.wet = p.wet; U.dirt.value = p.dust * 0.35 + 0.65; this.sunBase = p.sunI;
    const lamp = { gold: 34, noon: 0, dusk: 320, storm: 170 }[s.sky]; this.spots.forEach((l) => { l.intensity = lamp; l.visible = lamp > 0; }); this.fx.setWeather(this.wet, s.wind); this.shadow?.invalidate();
  }
  /** Wendet Einstellungen im Betrieb an; now überspringt das langsame Nass- und Trockenwerden. */
  async apply(patch: Partial<Settings>, now = false) {
    const was = [this.settings.motionBlur > 0.01, this.settings.sharpen > 0.02], s = Object.assign(this.settings, patch), flip = was[0] !== s.motionBlur > 0.01 || was[1] !== s.sharpen > 0.02, k = Object.keys(patch) as (keyof Settings)[], has = (...a: (keyof Settings)[]) => a.some((x) => k.includes(x));
    if (has("sky")) { await this.sky.set(s.sky, s, this.renderer); this.weather(now); }
    if (has("anisotropy")) for (const t of Object.values(this.tex)) { t.anisotropy = s.anisotropy; t.needsUpdate = true; }
    if (has("parallax")) this.world.setParallax(s.parallax);
    if (has("shadowRes", "shadowSoftness")) { this.shadows(); this.renderer.shadowMap.enabled = s.shadowRes > 0; this.post.dispose(); this.post = new Pipeline(this.renderer, this.scene, this.cams.cam, this.sky, this.shadow!); this.pipeline(); this.scene.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m && !Array.isArray(m)) m.needsUpdate = true; }); }
    else if (k.some((x) => PIPELINE_KEYS.includes(x)) || has("renderScale") || flip) this.pipeline();
    if (has("renderScale")) this.resize();
    if (has("wind")) this.fx.setWeather(this.wet, s.wind);
    this.post.look(s);
  }
  resize = () => {
    const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight; if (!w || !h) return;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2) * this.settings.renderScale); this.renderer.setSize(w, h, false); this.cams.resize(w, h);
  };

  /* ---------- Eingabe ---------- */
  private bind() {
    addEventListener("keydown", (e) => {
      if (e.ctrlKey || e.metaKey) return;
      if (/^(Key[WASD]|Arrow|Space|Shift|KeyC|KeyQ)/.test(e.code)) { if (e.code === "Space" || e.code.startsWith("Arrow")) e.preventDefault(); if (/Key[WAD]|ArrowUp|ArrowLeft|ArrowRight/.test(e.code) && this.drive.mode !== "manual") this.mode("manual"); this.keys.add(e.code); }
    });
    addEventListener("keyup", (e) => this.keys.delete(e.code)); addEventListener("blur", () => this.keys.clear()); addEventListener("resize", this.resize);
  }
  private read() {
    if (this.drive.mode !== "manual") return;
    const k = (...a: string[]) => (a.some((x) => this.keys.has(x)) ? 1 : 0), i = this.drive.input;
    i.throttle = k("KeyW", "ArrowUp"); i.brake = k("KeyS", "ArrowDown"); i.steer = clamp(k("KeyA", "ArrowLeft") - k("KeyD", "ArrowRight"), -1, 1); i.lift = k("Space") - k("KeyC", "KeyQ"); i.boost = !!k("ShiftLeft", "ShiftRight");
  }
  mode(m: Mode) { if (m !== "hover") this.flapTest = -1; this.drive.mode = m; if (m !== "hover" && this.cams.id === "orbit") this.cams.set("chase"); }
  camera(c: CamId) { this.cams.set(c); }
  reset() { this.drive.reset(); this.cams.set("orbit"); this.cams.home(); this.drive.mode = "hover"; this.shadow?.invalidate(); }

  /* ---------- Schleife ---------- */
  run() { this.last = performance.now(); this.renderer.setAnimationLoop(() => { const n = performance.now(), raw = Math.max((n - this.last) / 1000, 1e-3); this.last = n; this.fps = damp(this.fps, 1 / raw, 2.2, raw); this.step(Math.min(raw, 0.05)); this.draw(); }); }

  step(dt: number) {
    const { drive: d, racer: r, settings: s } = this, u = this.post.u; this.time += dt; const t = this.time;
    U.time.value = t; this.read(); d.update(dt, t);
    if (Math.abs(this.wet - this.wetGoal) > 1e-3) { this.wet = damp(this.wet, this.wetGoal, 0.8, dt); this.fx.setWeather(this.wet > 0.98 ? 1 : this.wet, s.wind); }
    U.wet.value = this.wet; U.rain.value = this.wetGoal * this.wet;
    r.update({ time: t, dt, throttle: d.thr, boost: d.boost, brake: d.brk, steer: d.steer, pitch: d.pitchCmd, speed: d.speed, alt: d.alt, flapTest: this.flapTest, power: 1, accel: d.accel });
    this.cams.update(t, dt); this.sky.dome.position.copy(this.cams.cam.position);
    const c = d.center(this.c); this.world.update(this.cams.cam.position, d.pos, clamp(1.5 - d.alt * 0.35));
    if (this.shadow) this.shadow.focus.copy(c);
    const sun = this.sky.sun; sun.position.copy(c).addScaledVector(this.sky.sunDir, 200); sun.target.position.copy(c); sun.updateMatrixWorld(); sun.target.updateMatrixWorld(); sun.intensity = this.sunBase;
    this.fx.update({ time: t, dt, throttle: d.thr, boost: d.boost, speed: d.speed, brake: d.brk, fwd: d.fwd, vel: d.vel, ground: (x, z) => this.world.track.height(x, z), scrape: d.scrape });
    // Nachbearbeitung mit Szene koppeln
    const fd = this.cams.focusDist, tight = this.cams.tight; u.focus.value = fd; u.range.value = damp(u.range.value, clamp(fd * fd * (tight ? 0.42 : 1.1), 1.6, 900), 6, dt); u.bokeh.value = damp(u.bokeh.value, tight ? 1.25 : 0.7, 5, dt);
    u.base.value = damp(u.base.value, this.world.track.height(this.cams.cam.position.x, this.cams.cam.position.z), 1.5, dt); u.heat.value = 0.35 + r.heat * 0.9; u.bl.value.copy(this.fx.binderLight.position); u.bi.value = 0.16 * this.fx.binderLight.intensity / 4; u.gi.value = 0.25 + r.heat ** 2 * 4.2;
    r.engines.forEach((e, k) => { u.ha[k].value.set(0, 0, -3).applyMatrix4(e.g.matrixWorld); u.hb[k].value.set(0, 0.25, -9.5).applyMatrix4(e.g.matrixWorld); });
  }
  draw() { this.renderer.info.reset(); this.post.render(); this.stat.tris = this.renderer.info.render.triangles; this.stat.calls = this.renderer.info.render.drawCalls; }
  telemetry() {
    const d = this.drive, v = this.renderer.getDrawingBufferSize(new THREE.Vector2());
    return { kmh: d.speed * 3.6, mode: d.mode, shot: this.cams.active, fps: this.fps, tris: this.stat.tris, calls: this.stat.calls, w: v.x, h: v.y, backend: (this.renderer.backend as unknown as Gpu).isWebGPUBackend ? "WebGPU" : "WebGL 2", model: this.racer.tris };
  }
}
