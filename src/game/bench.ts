// ===== Test run (plan step 4A) =====
// One press, one file: the same flight over the same course against the same field. The race advances by exactly 1/60 s per picture,
// however long the machine takes to draw it, the dice are loaded and an autopilot flies – so two runs draw the same pictures and
// differ only in the time they took. Start: `?bench=boonta` (`&secs=20` for a shorter run) or the button in the settings.
import * as THREE from 'three/webgpu';
import { PODS } from './data';
import type { Game } from './Game';
import type { GfxSettings, Profile } from './settings';
import { pipelineCount } from './render/chain';

const STEP = 1 / 60;
/** Seconds of the race that are measured. The countdown and the first seconds after it are flown without a picture, then a few pictures
 *  are drawn without counting them: caches and shaders settle. */
export const BENCH_SECONDS = 60, BENCH_LEAD = 3;
const LEAD_STEPS = 90, WARM_PICTURES = 30;

export interface Stat { mean: number; /** mean of the slowest hundredth */ worst1: number; max: number }
export interface BenchResult {
  track: string; date: string; engine: string; backend: string; width: number; height: number; preset: string; seconds: number; frames: number;
  /** pictures per second: on average, and in the slowest hundredth */ fps: { mean: number; low1: number };
  /** ms from picture to picture (never below the refresh time of the screen) */ frame: Stat;
  /** ms per picture on the main thread */ cpu: Record<string, Stat>;
  /** ms per picture on the GPU; null when the browser hands out no time stamps */ gpu: Record<string, Stat> | null;
  memory: { heapMB: number | null; textures: number; geometries: number }; pipelines: { total: number; late: number };
  /** where the player's pod was at the end: equal in two runs of the same build */ end: [number, number, number];
  gfx: GfxSettings; browser: string;
}

export function summarise(ms: readonly number[]): Stat {
  if (!ms.length) return { mean: 0, worst1: 0, max: 0 };
  const s = [...ms].sort((a, b) => b - a), n = Math.max(1, Math.round(s.length / 100)), mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
  return { mean: mean(s), worst1: mean(s.slice(0, n)), max: s[0] };
}

/** The player's own graphics, everything else fixed: racer, field, camera, daylight and weather of the course. */
export function benchProfile(p: Profile, trackId: string): Profile {
  return { ...p, podId: PODS[0].id, race: { trackId, laps: 9, opponents: 7, difficulty: 1, camera: 0, timeOfDay: 'auto', weather: 'auto' } };
}

/** Replaces `Math.random` by a fixed sequence; returns the way back. */
export function loadDice(seed = 20261224): () => void {
  const real = Math.random; let s = seed;
  Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return () => { Math.random = real; };
}

const de = (v: number, d = 2) => v.toFixed(d).replace('.', ',');
/** The result as a block of text to paste into a message. */
export function benchText(r: BenchResult): string {
  const list = (o: Record<string, Stat>) => Object.entries(o).map(([k, v]) => `${k} ${de(v.mean)}`).join(' · ');
  return [`Messlauf ${r.track} · ${r.date}`, `Engine ${r.engine} · ${r.backend} · ${r.width} x ${r.height} · Voreinstellung ${r.preset}`,
    `Bilder/s   Mittel ${de(r.fps.mean, 1)} · 1-%-Wert ${de(r.fps.low1, 1)}`, `Bildzeit   Mittel ${de(r.frame.mean)} ms · längstes Bild ${de(r.frame.max, 1)} ms`,
    `CPU in ms  ${list(r.cpu)}`, `GPU in ms  ${r.gpu ? list(r.gpu) : 'keine Zeitstempel in diesem Browser'}`,
    `Speicher   ${r.memory.heapMB === null ? '' : `JS ${r.memory.heapMB} MB · `}${r.memory.textures} Texturen · ${r.memory.geometries} Geometrien`,
    `Pipelines  ${r.pipelines.total}, davon ${r.pipelines.late} während der Fahrt gebaut`, `Zielpunkt  ${r.end.map(v => de(v, 1)).join(' / ')} (gleich in jedem Lauf desselben Stands)`].join('\n');
}

export class Bench {
  /** 0 … 1 */ progress = 0; result: BenchResult | null = null;
  private frames: number; private last = 0; private pipes = 0;
  private readonly times: number[] = []; private readonly cpu: Record<string, number[]> = {}; private readonly gpu: Record<string, number[]> = {};
  private readonly now: Record<string, number> = {}; private undo: (() => void)[] = []; private timer: THREE.GPUTimer | null = null;
  constructor(private readonly game: Game, private readonly seconds = BENCH_SECONDS, private readonly done: (r: BenchResult) => void = () => {}) {
    this.frames = -Math.max(1, Math.min(WARM_PICTURES, Math.ceil(seconds * 15)));
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const g = game as any;
    for (const [name, o, k] of [['Welt', g.world, 'update'], ['Partikel', g.particles, 'update'], ['Pods', g, 'updateVisuals'], ['Lichter', g, 'updateLights'], ['Kamera', g, 'updateCamera']] as const) this.clockIn(name, o, k);
    try { this.timer = new THREE.GPUTimer(game.renderer); } catch { /* no time stamps */ }
  }
  /** adds the time spent in `o[k]` to this picture's `name` */
  private clockIn(name: string, o: Record<string, unknown> | null | undefined, k: string) {
    const f = o?.[k]; if (!o || typeof f !== 'function') return;
    const now = this.now;
    o[k] = function (this: unknown, ...a: unknown[]) { const t = performance.now(); try { return f.apply(this, a); } finally { now[name] = (now[name] ?? 0) + performance.now() - t; } };
    this.undo.push(() => { delete o[k]; });
  }
  /** one GPU clock per picture: the whole picture and its single passes take turns (three can time one stretch at a time) */
  private time(n: number, draw: () => void) {
    const stages = this.game.post.stages(), t = this.timer, k = n % (stages.length + 1);
    if (!t || n < 0) { draw(); return; }
    const keep = (name: string) => { void t.end().then(r => { if (r) (this.gpu[name] ??= []).push(r.delta); }).catch(() => {}); };
    if (k === 0) { t.begin(); draw(); keep('Gesamt'); return; }
    const [name, node] = stages[k - 1], f = node.updateBefore;
    node.updateBefore = (frame: unknown) => { t.begin(); try { return f.call(node, frame); } finally { keep(name); } };
    try { draw(); } finally { node.updateBefore = f; }
  }
  /** Called by the game instead of its own step, once per picture of the screen. */
  frame(at: number) {
    const g = this.game; if (this.result) return;
    if (g.state !== 'race' || g.raceTime < BENCH_LEAD) { for (let i = 0; i < LEAD_STEPS && (g.state !== 'race' || g.raceTime < BENCH_LEAD); i++) g.update(STEP); return; }
    if (this.frames === 0) this.pipes = pipelineCount(g.renderer);
    const on = this.frames >= 0;
    if (on && this.last) this.times.push(at - this.last);
    this.last = at; for (const k of Object.keys(this.now)) this.now[k] = 0;
    const a = performance.now(); g.update(STEP);
    const b = performance.now(); this.time(on ? this.frames : -1, () => g.render(STEP));
    const c = performance.now();
    if (!on) { this.frames++; return; }
    const parts = Object.values(this.now).reduce((x, y) => x + y, 0);
    for (const [k, v] of [['Simulation', Math.max(0, b - a - parts)], ...Object.entries(this.now), ['Zeichnen', c - b]] as [string, number][]) (this.cpu[k] ??= []).push(v);
    this.frames++; this.progress = Math.min(1, this.frames * STEP / this.seconds);
    if (this.progress >= 1) void this.finish();
  }
  private async finish() {
    const g = this.game, size = g.renderer.getDrawingBufferSize(new THREE.Vector2()), frame = summarise(this.times), total = pipelineCount(g.renderer);
    const heap = (performance as { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize, info = g.renderer.info.memory, all = (o: Record<string, number[]>) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, summarise(v)]));
    const r = this.result = {
      track: g.td.def.id, date: new Date().toISOString().slice(0, 16).replace('T', ' '), engine: g.profile.gfx.engine ?? 'classic', backend: g.backend, width: size.x, height: size.y, preset: g.profile.gfx.preset, seconds: this.seconds, frames: this.frames,
      fps: { mean: 1000 / Math.max(frame.mean, 1e-3), low1: 1000 / Math.max(frame.worst1, 1e-3) }, frame, cpu: all(this.cpu), gpu: null as Record<string, Stat> | null,
      memory: { heapMB: heap ? Math.round(heap / 1048576) : null, textures: info.textures, geometries: info.geometries }, pipelines: { total, late: total - this.pipes },
      end: g.player.pos.toArray().map(v => Math.round(v * 10) / 10) as [number, number, number], gfx: g.profile.gfx, browser: navigator.userAgent,
    };
    g.paused = true;
    await new Promise(res => setTimeout(res, 300)); // (the last time stamps are still on their way)
    if (Object.keys(this.gpu).length) r.gpu = all(this.gpu);
    this.done(r);
  }
  dispose() { for (const f of this.undo) f(); this.undo = []; }
}
