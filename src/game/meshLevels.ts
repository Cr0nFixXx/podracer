// ===== Fewer triangles where nobody can see them (2026-12-30, issue #33) =====
// 48 million triangles went to the card in every pass of a picture – 17 for each pixel – and the picture took as long with a sixteenth of its pixels.
// So every heavy, standing mesh of the land gets coarser versions of itself (levelBake.ts), and in each picture the coarsest one is drawn whose distance
// from the original stays below a pixel. All passes of the picture draw the same version, shadows too: nothing can fall out of step.
// Rocks have versions of their own (rockKit.ts), and what moves with the camera or is put together every picture stays as it is.
import * as THREE from 'three/webgpu';
import { bakeLevels, type LevelJob, type LevelList } from './levelBake';
import { newTextureWorker } from './textures';

/** Lighter meshes are not worth a version. */
const HEAVY = 1500;
/** A version may leave the original by this much of a pixel at "LOD-Distanz" 1. */
const OFF = 0.85;
/** the versions of a shape stay for the next race, like the shape itself */
const known = new WeakMap<THREE.BufferGeometry, LevelList>();

interface Item { mesh: THREE.Mesh; steps: number[]; range: { start: number; count: number }; /** middles and radii of what it draws, four numbers each, in the space of the mesh */ balls: Float32Array; scale: number; version: number; now: number }

const heavy = (o: THREE.Object3D): o is THREE.Mesh => {
  const m = o as THREE.Mesh, g = m.geometry; if (!m.isMesh || (m as unknown as { isBatchedMesh?: boolean }).isBatchedMesh || (m as unknown as { isSkinnedMesh?: boolean }).isSkinnedMesh || !g?.index || !m.frustumCulled || m.userData.level !== undefined || m.userData.oneLevel) return false;
  if (Array.isArray(m.material) || Object.keys(g.morphAttributes).length || g.groups.length || g.drawRange.start !== 0 || g.drawRange.count !== Infinity) return false;
  return g.index.count / 3 >= HEAVY;
};
const largest = (o: THREE.Mesh) => { const im = o as THREE.InstancedMesh; let s = 1; if (im.isInstancedMesh) { s = 0; const m = new THREE.Matrix4(); for (let i = 0; i < im.count; i++) { im.getMatrixAt(i, m); s = Math.max(s, m.getMaxScaleOnAxis()); } } return Math.max(1e-3, s * o.matrixWorld.getMaxScaleOnAxis()); };

/** everything a corner carries besides place and picture, as plain numbers */
function carried(g: THREE.BufferGeometry): { carry: Float32Array | null; stride: number } {
  const list = Object.entries(g.attributes).filter(([k, a]) => k !== 'position' && k !== 'uv' && !(a as THREE.InstancedBufferAttribute).isInstancedBufferAttribute && a.itemSize <= 4).map(([k, a]) => ({ a, n: k === 'normal' ? 3 : a.itemSize }));
  while (list.reduce((s, q) => s + q.n, 0) > 12) list.pop();
  const stride = list.reduce((s, q) => s + q.n, 0), n = g.attributes.position.count; if (!stride) return { carry: null, stride: 0 };
  const carry = new Float32Array(n * stride); let at = 0;
  for (const { a, n: w } of list) { for (let i = 0; i < n; i++) for (let k = 0; k < w; k++) carry[i * stride + at + k] = a.getComponent(i, k); at += w; }
  return { carry, stride };
}
/** Walls, land and caves are put together from pieces that share an edge. */
const PIECES = /^(terrain|Felsgang|cliff|caveRock|ground|road|kerb)/;
const isPiece = (m: THREE.Mesh) => !(m as THREE.InstancedMesh).isInstancedMesh && PIECES.test((m.material as THREE.Material).name);
function jobOf(g: THREE.BufferGeometry, scale: number, piece: boolean): LevelJob {
  const p = g.attributes.position, n = p.count, pos = new Float32Array(n * 3); if (p.itemSize === 3 && !(p as unknown as { isInterleavedBufferAttribute?: boolean }).isInterleavedBufferAttribute && p.array instanceof Float32Array) pos.set(p.array.subarray(0, n * 3)); else for (let i = 0; i < n; i++) { pos[i * 3] = p.getX(i); pos[i * 3 + 1] = p.getY(i); pos[i * 3 + 2] = p.getZ(i); }
  return { pos, ...carried(g), idx: Uint32Array.from(g.index!.array.subarray(0, g.index!.count)), scale, piece };
}
function ballsOf(o: THREE.Mesh): Float32Array {
  const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); const s = g.boundingSphere!, im = o as THREE.InstancedMesh; if (!im.isInstancedMesh) return Float32Array.of(s.center.x, s.center.y, s.center.z, s.radius);
  const out = new Float32Array(im.count * 4), m = new THREE.Matrix4(), c = new THREE.Vector3(); for (let i = 0; i < im.count; i++) { im.getMatrixAt(i, m); c.copy(s.center).applyMatrix4(m); out.set([c.x, c.y, c.z, s.radius * m.getMaxScaleOnAxis()], i * 4); } return out;
}

/** The versions of a wall of rock, for the worker that has just built it (wallWorker.ts). It stands where it was built, at its own size. */
export const wallLevels = (g: THREE.BufferGeometry): Promise<LevelList> => bakeLevels(jobOf(g, 1, true));
export const rememberLevels = (g: THREE.BufferGeometry, l: LevelList) => { known.set(g, l); };

export class MeshLevels {
  /** what a pixel covers, radians: set by the game from its picture */ pixel = 0.00107;
  private readonly items: Item[] = []; private readonly eye = new THREE.Vector3(1e9, 0, 0); private readonly c = new THREE.Vector3(); private last = 0;
  readonly stats = { meshes: 0, shapes: 0, ms: 0, full: 0, added: 0 };

  /** Bakes what is missing, a few shapes at a time: the copies for the workers must not all lie in memory at once. */
  static async build(root: THREE.Object3D, progress: (p: number) => void = () => {}): Promise<MeshLevels> {
    const L = new MeshLevels(), t0 = performance.now(), users = new Map<THREE.BufferGeometry, THREE.Mesh[]>(); root.updateMatrixWorld(true);
    root.traverse(o => { if (heavy(o)) (users.get(o.geometry) ?? users.set(o.geometry, []).get(o.geometry)!).push(o); });
    const todo = [...users].filter(([g]) => !known.has(g)).sort((a, b) => b[0].index!.count - a[0].index!.count), total = todo.length; let done = 0;
    const job = (e: (typeof todo)[number]) => jobOf(e[0], Math.max(...e[1].map(largest)), e[1].some(isPiece));
    const n = Math.min(total, 8, Math.max(1, (globalThis.navigator?.hardwareConcurrency ?? 4) - 1)), crew = Array.from({ length: n }, () => newTextureWorker()).filter(Boolean) as Worker[];
    await Promise.all(crew.map(w => new Promise<void>(end => {
      let now: (typeof todo)[number] | undefined; const stop = () => { w.terminate(); end(); };
      const next = () => { now = todo.shift(); if (!now) { stop(); return; } const j = job(now); w.postMessage({ id: 0, levels: j }, [j.pos.buffer, j.idx.buffer, ...(j.carry ? [j.carry.buffer] : [])]); };
      w.onmessage = (e: MessageEvent<{ levels?: LevelList }>) => { if (now && e.data.levels) known.set(now[0], e.data.levels); progress(++done / total); next(); }; w.onerror = () => { if (now) todo.push(now); stop(); }; next();
    })));
    while (todo.length) { const e = todo.shift()!; known.set(e[0], await bakeLevels(job(e))); progress(++done / total); await new Promise(r => setTimeout(r, 0)); } // (no workers, or one that gave up)
    for (const [g, list] of users) L.attach(g, list);
    L.stats.ms = Math.round(performance.now() - t0); return L;
  }
  private attach(g: THREE.BufferGeometry, list: THREE.Mesh[]) {
    const l = known.get(g); this.stats.shapes++; if (!l || l.steps.length <= 3) return; const index = new THREE.BufferAttribute(l.idx, 1); g.userData.whole = l.steps[1]; // (entries of the index that are the mesh itself, for tools that walk over it)
    for (const mesh of list) { // (a shell of its own for each mesh round the shared corners: two of them may stand at different distances)
      const shell = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(g.attributes)) shell.setAttribute(k, a as THREE.BufferAttribute); shell.setIndex(index); shell.name = g.name; shell.userData = g.userData;
      if (!g.boundingSphere) g.computeBoundingSphere(); if (!g.boundingBox) g.computeBoundingBox(); shell.boundingSphere = g.boundingSphere; shell.boundingBox = g.boundingBox; shell.setDrawRange(0, l.steps[1]); mesh.geometry = shell;
      this.items.push({ mesh, steps: l.steps, range: shell.drawRange, balls: ballsOf(mesh), scale: 1, version: (mesh as THREE.InstancedMesh).instanceMatrix?.version ?? 0, now: 0 }); this.stats.meshes++; this.stats.full += l.steps[1] / 3; this.stats.added += (l.idx.length - l.steps[1]) / 3;
    }
  }
  /** Which version is good enough from here? `bias` = the setting "LOD-Distanz" (above 1 finer than the eye needs, below 1 coarser). */
  update(eye: THREE.Vector3, bias = 1) {
    const per = this.pixel * OFF / Math.max(0.35, bias > 1 ? Math.sqrt(bias) : bias); if (per === this.last && eye.distanceToSquared(this.eye) < 2.25) return; this.last = per; this.eye.copy(eye); const { c } = this;
    for (const t of this.items) {
      if (!t.mesh.visible) continue; // (put away because of its distance: when it comes back it is still far off, and the next step of the eye sets it right)
      const im = t.mesh as THREE.InstancedMesh; if (im.isInstancedMesh && im.instanceMatrix.version !== t.version) { t.version = im.instanceMatrix.version; t.balls = ballsOf(t.mesh); }
      const w = t.mesh.matrixWorld, k = w.getMaxScaleOnAxis(), B = t.balls; let d = 1e9;
      for (let i = 0; i < B.length; i += 4) { c.set(B[i], B[i + 1], B[i + 2]).applyMatrix4(w); const q = Math.sqrt((c.x - eye.x) ** 2 + (c.y - eye.y) ** 2 + (c.z - eye.z) ** 2) - B[i + 3] * k; if (q < d) { d = q; if (d <= 0) break; } }
      const may = Math.max(0, d) * per, S = t.steps; let l = S.length / 3 - 1; while (l > 0 && S[l * 3 + 2] > may) l--;
      if (l !== t.now) { t.now = l; t.range.start = S[l * 3]; t.range.count = S[l * 3 + 1]; }
    }
  }
  /** triangles drawn now, all of them whether in sight or not */ get drawn() { return this.items.reduce((s, t) => s + t.range.count / 3 * ((t.mesh as THREE.InstancedMesh).isInstancedMesh ? (t.mesh as THREE.InstancedMesh).count : 1), 0); }
  /** how many meshes are in which version */ counts() { const c: number[] = []; for (const t of this.items) c[t.now] = (c[t.now] ?? 0) + 1; return Array.from(c, v => v ?? 0); }
}
