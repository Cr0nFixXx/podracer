// ===== What the game asks of a post chain =====
// Two chains draw the picture: the classic one (post.ts) and the next one (pipeline.ts), chosen by `gfx.engine`. Every view of a race
// owns a chain of its own – with its own render targets and, in the next chain, its own history.
import * as THREE from 'three/webgpu';
import type { LakeMirror } from '../lakeMirror';
import type { SunShafts } from '../sunShafts';
import type { CineUniforms, GodRays, Heat, Lens } from './grade';

export interface PostChain {
  readonly mirror?: LakeMirror; readonly cine: CineUniforms; readonly godRays: GodRays | null; readonly shafts: SunShafts | null; readonly lens: Lens; readonly heat: Heat | null;
  warmup(renderer: THREE.WebGPURenderer): Promise<void>;
  setSize(w: number, h: number): void;
  /** the camera jumped (new camera, respawn, replay cut): forget what earlier frames looked like */ cut(): void;
  render(dt?: number): void;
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

/** Every pipeline by its key, with the name of the material it belongs to: what the test run prints of those built too late. */
export function pipelineNames(renderer: THREE.WebGPURenderer): Map<string, string> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const all = (renderer as any)._pipelines?.caches as Map<string, { fragmentProgram?: { name?: string }; vertexProgram?: { name?: string } }> | undefined, out = new Map<string, string>();
  all?.forEach((p, k) => out.set(String(k), (p.fragmentProgram?.name || p.vertexProgram?.name || 'ohne Namen').replace(/^(fragment|vertex)_/, '').replace(/_\d+$/, ''))); return out;
}

/** One of every kind of thing the scene holds, in front of the camera or not. The warm-up builds the shaders of what it draws, and it draws the start: whatever
 *  stood behind the camera, was hidden by its distance or waited for its hour got its shader the moment it appeared, and the picture stood still (issue #56: 13
 *  on the crystal course, 150 to 230 ms each time). Call before the warm-up, call the answer after it. Nobody sees the scene in between.
 *  A kind = what decides about a pipeline: material, layout of the corners, how it is drawn, whether shadows fall on it, and the names of the values it carries
 *  for its shader (`userData`). `whole`: branches of which every part is shown. Rivals share one material, yet the stacked engines of a single racer made nine
 *  shaders of their own out of it, in the fourth second of the race. */
export function showEveryKind(scene: THREE.Object3D, camera: THREE.Camera, whole: (THREE.Object3D | undefined)[] = []): (() => void) & { kinds: number } {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  type N = any; const chosen = new Map<string, THREE.Object3D>(), path = new Set<THREE.Object3D>(), undo: (() => void)[] = [];
  /** pools that are empty at the start (splinters of an arch that has not come down yet) hold room for some, and are shown with one of them */
  const empty = (m: N) => m.count === 0 || (m.geometry.isInstancedBufferGeometry && m.geometry.instanceCount === 0), room = (m: N) => (m.isInstancedMesh ? m.instanceMatrix.count > 0 : m.count !== 0);
  const there = (o: THREE.Object3D) => { if (empty(o)) return false; for (let q: THREE.Object3D | null = o; q; q = q.parent) if (!q.visible) return false; return true; };
  const every = new Set<THREE.Object3D>(); for (const b of whole) b?.traverse(o => every.add(o));
  scene.traverse(o => {
    const m = o as N, g = m.geometry as THREE.BufferGeometry | undefined; if (!g?.attributes?.position || !(m.isMesh || m.isPoints || m.isLine || m.isSprite) || !(o.layers.mask & camera.layers.mask)) return;
    const mats = (Array.isArray(m.material) ? m.material : [m.material]) as THREE.Material[]; if ((empty(m) && !room(m)) || !mats.length || mats.some(q => !q || !q.visible) || g.attributes.position.count < 1) return;
    const names = Object.keys(g.attributes).sort(), many = m.isInstancedMesh || m.isBatchedMesh;
    const key = [mats.map(q => q.uuid).join(), names.map(k => { const a = g.attributes[k] as N; return `${k}${a.itemSize}${a.normalized ? 'n' : ''}${a.isInstancedBufferAttribute ? 'i' : ''}${a.array?.constructor?.name ?? a.data?.stride}`; }).join(), g.index ? 1 : 0, o.type, m.isInstancedMesh ? (m.instanceColor ? 'ic' : 'i') : m.isBatchedMesh ? 'b' : '', many && names.length + 3 > 8 ? m.count : 0, m.receiveShadow ? 1 : 0, m.castShadow ? 1 : 0, Object.keys(o.userData).sort().join(), every.has(o) ? o.uuid : ''].join('|');
    const old = chosen.get(key); if (!old || (!there(old) && there(o))) chosen.set(key, o);
  });
  for (const o of chosen.values()) { const m = o as N; if (m.count === 0) { m.count = 1; undo.push(() => { m.count = 0; }); } if (m.geometry.isInstancedBufferGeometry && m.geometry.instanceCount === 0) { const g = m.geometry; g.instanceCount = 1; undo.push(() => { g.instanceCount = 0; }); } if (o.frustumCulled) { o.frustumCulled = false; undo.push(() => { o.frustumCulled = true; }); } for (let q: THREE.Object3D | null = o; q && !path.has(q); q = q.parent) path.add(q); }
  // open only the way to the chosen: what else hangs on a branch that was hidden stays out
  const set = (o: THREE.Object3D, v: boolean) => { const was = o.visible; if (was === v) return; o.visible = v; undo.push(() => { o.visible = was; }); };
  const walk = (o: THREE.Object3D, opened: boolean) => { if (!path.has(o)) { if (opened) set(o, false); return; } const now = opened || !o.visible; set(o, true); for (const c of o.children) walk(c, now); };
  walk(scene, false); scene.updateMatrixWorld(true);
  return Object.assign(() => { for (const f of undo.reverse()) f(); undo.length = 0; }, { kinds: chosen.size });
}

/** Pre-compile HalfFloat scenePass + shadow + all PostFX passes & flush GPU queue before race countdown.
 *  `WARM_FRAMES` frames, not one: a pass that is a node of its own (SSR, bloom, the textures between two passes) builds its inner
 *  materials again in the frame AFTER the material round it was built. With SSR + SMAA that chain is three frames long – with two
 *  warm-up frames the three SSR pipelines were created once more in the first frame of the countdown (measured on WebGPU). */
export async function warmChain(name: string, renderer: THREE.WebGPURenderer, scenePass: { compileAsync?(r: THREE.WebGPURenderer): Promise<void> } | null, pipeline: { render(): void }) {
  const t0 = performance.now(), before = pipelineCount(renderer);
  try { await scenePass?.compileAsync?.(renderer); } catch { /* ignore */ }
  await new Promise(res => setTimeout(res, 0));
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const bk = renderer.backend as any;
    for (let i = 0; i < WARM_FRAMES; i++) {
      pipeline.render();
      if (bk?.device?.queue?.onSubmittedWorkDone) await bk.device.queue.onSubmittedWorkDone();
      else if (i === 0 && bk?.gl?.finish) bk.gl.finish();
    }
  } catch { /* ignore */ }
  const warm = pipelineCount(renderer);
  console.info(`[post] ${name}: ${warm} Pipelines nach dem Aufwärmen (${warm - before} neu, ${Math.round(performance.now() - t0)} ms)`);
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
