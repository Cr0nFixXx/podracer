// ===== What the game asks of a post chain =====
// Two chains draw the picture: the classic one (post.ts) and the next one (pipeline.ts), chosen by `gfx.engine`. Every view of a race
// owns a chain of its own – with its own render targets and, in the next chain, its own history.
import * as THREE from 'three/webgpu';
import type { Ease } from './dynRes';
import type { LakeMirror } from '../lakeMirror';
import type { SunShafts } from '../sunShafts';
import type { CineUniforms, GodRays, Heat, Lens } from './grade';
import { shareStats } from './shareText';

export interface PostChain {
  readonly mirror?: LakeMirror; readonly cine: CineUniforms; readonly godRays: GodRays | null; readonly shafts: SunShafts | null; readonly lens: Lens; readonly heat: Heat | null;
  /** `step` hears how far it is, 0 to 1 */ warmup(renderer: THREE.WebGPURenderer, step?: (done: number) => void): Promise<void>;
  setSize(w: number, h: number): void;
  /** the camera jumped (new camera, respawn, replay cut): forget what earlier frames looked like */ cut(): void;
  render(dt?: number): void;
  /** the governor asks for less, or for everything back (dynRes.ts) */ ease?(e: Readonly<Ease>): void;
  /** the scene passes by name, for the test run (bench.ts) to time one by one */ stages(): [string, { updateBefore(frame: unknown): unknown }][];
  dispose(): void;
}

/** frames the warm-up draws before the countdown: the longest chain of nested passes measured is 3 (SSR inside the SMAA input), one in reserve */
const WARM_FRAMES = 4;
/** frames after the warm-up at which the number of pipelines is read again */
const LATE = [30, 300];

/** A picture is several passes over one scene (pre-pass, shadow maps, lit scene), and before each of them three walks the whole tree for
 *  matrices that cannot have changed since the last pass. Here it does so once. */
export function onePicture(scene: THREE.Scene, draw: () => void) {
  const auto = scene.matrixWorldAutoUpdate;
  if (auto) { scene.updateMatrixWorld(); scene.matrixWorldAutoUpdate = false; }
  try { draw(); } finally { scene.matrixWorldAutoUpdate = auto; }
}

/** Render pipelines three has built so far (-1 when the renderer does not say). */
export function pipelineCount(renderer: THREE.WebGPURenderer): number {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (renderer as any)._pipelines?.caches?.size ?? -1;
}

export interface ScenePass { compileAsync(r: THREE.WebGPURenderer): Promise<void>; transparent?: boolean; opaque?: boolean }
/** share of the warm-up that is over when the shaders of the passes are there; the rest are the first pictures */
const COMPILE = 0.8;

/** Compiles the shaders of one pass in slices and says how far it is (4C, 31.12.2026). The pre-pass used to build its 250 shaders inside the
 *  first picture: 3.5 s in which the page did not answer.
 *  - After every 8 ms of work three.js waits for the next picture. While a track loads there is none, and with a shader taking 10 to 20 ms that
 *    was a pause after each of them. On a page that counts as hidden it goes on in the next task (`CompileScheduler` of r188).
 *  - A pass draws only what it asks for, but its compile step does not say so: the pre-pass would write texts for glass and smoke as well. */
export async function compilePass(renderer: THREE.WebGPURenderer, pass: ScenePass, step: (done: number) => void): Promise<void> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const r = renderer as any, was = r.compileAsync, { transparent, opaque } = r, page = typeof document === 'undefined' ? null : document as any;
  if (page) Object.defineProperty(page, 'hidden', { configurable: true, get: () => true });
  try {
    let job: Promise<void>;
    r.compileAsync = (scene: unknown, camera: unknown, target: unknown = null) => was.call(r, scene, camera, target, (e: { loaded: number; total: number }) => step(e.total ? e.loaded / e.total : 1));
    r.transparent = pass.transparent ?? true; r.opaque = pass.opaque ?? true;
    try { job = pass.compileAsync(renderer); } finally { delete r.compileAsync; r.transparent = transparent; r.opaque = opaque; } // (what is drawn is chosen before the first pause)
    await job;
  } finally { if (page) delete page.hidden; }
}

/** Pre-compile HalfFloat scenePass + shadow + all PostFX passes & flush GPU queue before race countdown.
 *  `WARM_FRAMES` frames, not one: a pass that is a node of its own (SSR, bloom, the textures between two passes) builds its inner
 *  materials again in the frame AFTER the material round it was built. With SSR + SMAA that chain is three frames long – with two
 *  warm-up frames the three SSR pipelines were created once more in the first frame of the countdown (measured on WebGPU). */
export async function warmChain(name: string, renderer: THREE.WebGPURenderer, passes: ScenePass[], pipeline: { render(): void }, step: (done: number) => void = () => { /* nobody asks */ }) {
  const t0 = performance.now(), before = pipelineCount(renderer), shared = shareStats.shared;
  for (let i = 0; i < passes.length; i++) try { await compilePass(renderer, passes[i], d => step(COMPILE * (i + d) / passes.length)); } catch { /* the first picture builds what is missing */ }
  await new Promise(res => setTimeout(res, 0));
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const bk = renderer.backend as any;
    for (let i = 0; i < WARM_FRAMES; i++) {
      pipeline.render();
      if (bk?.device?.queue?.onSubmittedWorkDone) await bk.device.queue.onSubmittedWorkDone();
      else if (i === 0 && bk?.gl?.finish) bk.gl.finish();
      step(COMPILE + (1 - COMPILE) * (i + 1) / WARM_FRAMES);
    }
  } catch { /* ignore */ }
  const warm = pipelineCount(renderer);
  console.info(`[post] ${name}: ${warm} Pipelines nach dem Aufwärmen (${warm - before} neu, ${Math.round(performance.now() - t0)} ms, ${shareStats.shared - shared} Shadertexte geteilt)`);
  watch(name, renderer, warm);
}

/** Every pipeline built after the warm-up is a hitch during the race: count them and say so. */
function watch(name: string, renderer: THREE.WebGPURenderer, warm: number) {
  if (warm < 0 || typeof requestAnimationFrame === 'undefined') return;
  let frame = 0, last = warm;
  const step = () => {
    frame++;
    if (LATE.includes(frame)) { const now = pipelineCount(renderer); if (now < last) return; /* (the race is over and its renderer gone) */ if (now !== last) console.info(`[post] ${name}: ${now - last} Pipelines nachkompiliert (Bild ${frame}, ${now} gesamt)`); last = now; }
    if (frame < LATE[LATE.length - 1]) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
