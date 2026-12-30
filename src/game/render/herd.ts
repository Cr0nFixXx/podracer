// ===== Many standing meshes, one object for the renderer (2026-12-30, issues #33 and #44) =====
// What held the picture back was the processor, not the card: Boonta sent 2700 objects per picture, and three prepares each of them anew in every
// pass (30 microseconds: its nodes, its bindings, its pipeline) – 82 ms, on any graphics card. But the land is 650 pieces of ONE material that never
// move. Here such pieces become a herd: one leader goes through three, and where it would be drawn, all pieces in sight are drawn from their own
// buffers, one after the other. Parts of buildings, each with a place of its own, are drawn as instances: the place is one more buffer. Nothing is
// merged and no corner copied. Each piece keeps its mesh in the scene, its visibility, its version for the
// distance (meshLevels.ts, rockKit.ts) and its shadow switch; only three no longer sees it.
//
// A piece that moves after all, or changes its corners, leaves the herd at once and is drawn by three again. WebGPU only: WebGL2 keeps every mesh.
import * as THREE from 'three/webgpu';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

/** The layer of a mesh that its herd draws. No camera has it; a ray that wants to hit such a mesh needs `raycaster.layers.enable(ASIDE)`. */
export const ASIDE = 30;
// (A material that looks at the NAME of its object says so with `userData.byName`, a pattern: the ground lays its beds of rock through bare hillsides,
//  but not through walls. Such meshes are drawn together only when the pattern finds the same in their names, and their leader bears that name.)
/** `userData` a material reads for each object by itself (`onObjectUpdate`): such meshes stay on their own */
const OWN = ['seed', 'strain', 'state'];
/** three's kinds of buffers (AttributeType) */
const VERTEX = 1, INDEX = 2;
/** a buffer that is not made of the geometry: where the instances stand, and what colour they have */
const PLACE = '@place', TINT = '@tint';
/** Pieces nobody has seen yet are sent to the card a few at a time before they come into sight: up to this far away (m), this many bytes per picture. */
const AHEAD = 1100, AHEAD_BYTES = 3e6;

interface Ready { buffers: N[]; attrs: N[]; stamp: number; geo: THREE.BufferGeometry; index: N; format: 'uint16' | 'uint32' }
interface Piece {
  mesh: THREE.Mesh; /** its layers before it stepped aside */ mask: number;
  /** middle and radius in the world */ x: number; y: number; z: number; r: number;
  /** where it stood when it joined */ at: Float32Array; /** a mesh with a place of its own: that place, as the one instance of it */ place: THREE.InstancedBufferAttribute | null;
  /** a rock of rockKit.ts: it stands still, only WHICH rocks a mesh shows changes */ rock: boolean;
  /** sum of the versions of its data when it joined */ was: number; ready: Map<string, Ready>; far: number;
}

const sizeOf = (a: N) => (a.isInterleavedBufferAttribute ? a.data.array : a.array).byteLength as number;
const layoutOf = (a: N) => `${a.itemSize}${(a.isInterleavedBufferAttribute ? a.data.array : a.array).constructor.name}${a.normalized ? 'n' : ''}${a.isInterleavedBufferAttribute ? `/${a.data.stride}+${a.offset}` : ''}${a.isInstancedBufferAttribute || a.data?.isInstancedInterleavedBuffer ? 'i' : ''}`;
const versionOf = (a: N) => (a.isInterleavedBufferAttribute ? a.data.version : a.version) as number;
const stampOf = (m: THREE.Mesh): number => { const g = m.geometry as N, im = m as N; let s = g.index.version; for (const k in g.attributes) s += versionOf(g.attributes[k]); if (im.isInstancedMesh) s += im.instanceMatrix.version + (im.instanceColor?.version ?? 0); return s; };

/** Which meshes may be drawn together? The same material, the same place and the same layout of the corners. `null` = this one stays on its own.
 *  With `anywhere` the place does not count (for meshes that are drawn as an instance). */
export function herdKey(o: THREE.Object3D, anywhere = false): string | null {
  const m = o as N; if (!m.isMesh || m.isBatchedMesh || m.isSkinnedMesh || Array.isArray(m.material) || !m.geometry?.index || m.morphTargetInfluences?.length || m.customDepthMaterial) return null;
  const g = m.geometry as THREE.BufferGeometry, mat = m.material as THREE.Material & N;
  if (g.groups.length || (g as N).isInstancedBufferGeometry || Object.keys(g.morphAttributes).length || m.onBeforeRender !== THREE.Object3D.prototype.onBeforeRender || m.onBeforeShadow !== THREE.Object3D.prototype.onBeforeShadow || OWN.some(k => m.userData[k] !== undefined)) return null;
  // (blended things are sorted among each other by distance: only the ground that fades into the ground has a fixed place in that order)
  if (mat.stencilWrite || mat.wireframe || mat.blending === THREE.CustomBlending || (mat.transparent && !(m.renderOrder < 0))) return null;
  const names = Object.keys(g.attributes).sort(); if ((m.isInstancedMesh || anywhere) && names.length + 3 > 8) return null; // (three binds the places of the instances as corners only up to eight buffers)
  // (a material that moves its corners may do so by the place of the object, and a mirrored mesh shows its other side)
  if (anywhere && (m.isInstancedMesh || mat.positionNode || mat.vertexNode || m.matrixWorld.determinant() <= 0)) return null;
  return [mat.uuid, (mat.userData.byName as RegExp | undefined)?.exec(m.name)?.[0] ?? '', anywhere ? 'p' : m.isInstancedMesh ? (m.instanceColor ? 'ic' : 'i') : 'm', m.receiveShadow ? 1 : 0, m.renderOrder, anywhere ? '' : (m.matrixWorld.elements as number[]).map(v => +v.toFixed(5)).join(), ...names.map(k => k + layoutOf(g.attributes[k]))].join('|');
}

const _pv = new THREE.Matrix4(), _f = new THREE.Frustum(), _s = new THREE.Sphere();

class Herd {
  readonly leader: THREE.Mesh; private readonly seen: Piece[] = []; private readonly roles = new WeakMap<object, { names: (string | null)[]; key: string }>(); private shade = false; private next = 0; private lastKey = ''; private lastNames: (string | null)[] = []; private readonly eye = new THREE.Vector3(); private broken = false;
  constructor(readonly pieces: Piece[], private readonly root: THREE.Object3D, private readonly renderer: N) {
    const first = pieces[0].mesh as N, g = first.geometry as THREE.BufferGeometry, shell = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(g.attributes)) shell.setAttribute(k, a as THREE.BufferAttribute); shell.setIndex(g.index); shell.setDrawRange(0, 3); shell.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e7); shell.boundingBox = new THREE.Box3().makeEmpty();
    const placed = !!pieces[0].place, l = this.leader = first.isInstancedMesh || placed ? new THREE.InstancedMesh(shell, first.material, 1) : new THREE.Mesh(shell, first.material); if (placed) (l as THREE.InstancedMesh).setMatrixAt(0, new THREE.Matrix4());
    if (first.instanceColor) (l as THREE.InstancedMesh).instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(3).fill(1), 3);
    l.name = first.material.userData.byName ? first.name : `Herde ${(first.material as THREE.Material).name || first.name}`; l.frustumCulled = false; l.castShadow = !first.material.transparent; l.receiveShadow = first.receiveShadow; l.renderOrder = first.renderOrder; l.matrixAutoUpdate = l.matrixWorldAutoUpdate = false; if (!placed) l.matrixWorld.copy(first.matrixWorld);
    l.layers.mask = 0; for (const p of pieces) { l.layers.mask |= p.mask; p.mesh.layers.set(ASIDE); } l.userData.herd = this;
    // (a shadow map announces itself first; then, for every pass alike, three asks right before it draws)
    l.onBeforeShadow = () => { this.shade = true; }; l.onBeforeRender = (_r, _s2, camera) => { this.look(camera, this.shade); this.shade = false; };
    root.add(l);
  }

  /** what this camera sees */
  private look(camera: THREE.Camera, shade: boolean) {
    const { seen, pieces, root } = this, bits = camera.layers.mask; seen.length = 0; let gone: Piece[] | null = null;
    _f.setFromProjectionMatrix(_pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem, (camera as N).reversedDepth === true); const e = this.eye.setFromMatrixPosition(camera.matrixWorld);
    for (const p of pieces) {
      const m = p.mesh as N, w = m.matrixWorld.elements, M = p.at;
      if (Math.abs(w[12] - M[12]) + Math.abs(w[13] - M[13]) + Math.abs(w[14] - M[14]) + Math.abs(w[0] - M[0]) + Math.abs(w[5] - M[5]) + Math.abs(w[10] - M[10]) + Math.abs(w[2] - M[2]) > 1e-4 || (!p.rock && stampOf(m) !== p.was)) { (gone ??= []).push(p); continue; }
      if ((shade && !m.castShadow) || !(p.mask & bits) || (m.isInstancedMesh && !m.count)) continue;
      let o: THREE.Object3D | null = m; while (o && o !== root && o.visible) o = o.parent; if (o !== root || !root.visible) continue;
      if (m.frustumCulled) { _s.center.set(p.x, p.y, p.z); _s.radius = p.r; if (!_f.intersectsSphere(_s)) continue; }
      p.far = Math.max(0, Math.hypot(p.x - e.x, p.y - e.y, p.z - e.z) - p.r); seen.push(p);
    }
    if (gone) for (const p of gone) this.leave(p);
    // near ones first, so that they hide the others; ground that fades into the ground the other way round
    if (!shade && seen.length > 1) seen.sort((this.leader.material as THREE.Material).transparent ? (a, b) => b.far - a.far : (a, b) => a.far - b.far);
  }

  /** the buffers of a piece in the order the shader of this pass reads them */
  private prepare(p: Piece, names: (string | null)[], key: string, backend: N, own: N[]): Ready {
    const m = p.mesh as N, g = m.geometry as N, A = this.renderer._attributes; let q = p.ready.get(key);
    if (!q || q.geo !== g) {
      const attrs = names.map((n, i) => { const a = n === PLACE ? p.place ?? m.instanceMatrix : n === TINT ? m.instanceColor : n === null ? own[i] : g.attributes[n]; return a.isInterleavedBufferAttribute ? a.data : a; });
      for (const a of attrs) A.update(a, VERTEX); A.update(g.index, INDEX);
      q = { attrs, buffers: attrs.map(a => backend.get(a).buffer), geo: g, stamp: 0, index: backend.get(g.index).buffer, format: g.index.array instanceof Uint16Array ? 'uint16' : 'uint32' }; q.stamp = this.stamp(q); p.ready.set(key, q); return q;
    }
    const s = this.stamp(q); if (s !== q.stamp) { for (const a of q.attrs) A.update(a, VERTEX); A.update(g.index, INDEX); q.stamp = s; } // (rocks: only the changed places travel, see `addUpdateRange` in rockKit.ts)
    return q;
  }
  private stamp(q: Ready) { let s = q.geo.index!.version; for (const a of q.attrs) s += a.version; return s; }

  /** in place of three's own drawing of the leader; pipeline and bindings are the leader's */
  draw(backend: N, ro: N, info: N, pipeline: N, bindings: N[], buffers: N[], pass: N, sets: N, slot: number) {
    const { seen, leader } = this; if (!seen.length || this.broken) return;
    let r = this.roles.get(ro);
    if (!r) {
      const G = Object.entries(leader.geometry.attributes) as [string, N][], im = leader as N;
      const names = buffers.map(b => { if (im.isInstancedMesh && b === im.instanceMatrix) return PLACE; if (im.isInstancedMesh && b === im.instanceColor) return TINT; const hit = G.find(([, a]) => a === b || a.data === b); if (hit) return hit[0]; return im.isInstancedMesh && b.itemSize === 16 ? PLACE : null; }); // (the last case: where an instance stood one picture ago – here nothing moves)
      if (names.includes(null)) { this.broken = true; console.warn(`[herd] ${leader.name}: unbekannter Puffer, Teile werden einzeln gezeichnet`); setTimeout(() => this.dissolve(), 0); return; }
      r = { names, key: names.join() }; this.roles.set(ro, r);
    }
    this.lastKey = r.key; this.lastNames = r.names;
    if (sets.pipeline !== pipeline) { pass.setPipeline(pipeline); sets.pipeline = pipeline; }
    for (let i = 0; i < bindings.length; i++) { if (i === slot) continue; const b = backend.get(bindings[i]).group; if (sets.bindingGroups[i] !== b) { pass.setBindGroup(i, b); sets.bindingGroups[i] = b; } }
    let before: Ready | null = null;
    for (const p of seen) {
      const q = this.prepare(p, r.names, r.key, backend, buffers), g = q.geo, D = g.drawRange, n = Math.min(D.count, g.index!.count - D.start), k = (p.mesh as N).isInstancedMesh ? (p.mesh as N).count : 1; if (n <= 0) continue;
      for (let i = 0; i < q.buffers.length; i++) if (!before || before.buffers[i] !== q.buffers[i]) pass.setVertexBuffer(i, q.buffers[i]);
      if (!before || before.index !== q.index) pass.setIndexBuffer(q.index, q.format);
      pass.drawIndexed(n, k, D.start, 0, 0); info.update(leader, n, k); before = q;
    }
    sets.index = null; for (let i = 0; i < buffers.length; i++) sets.attributes[i] = null; // (whoever comes next binds its own)
  }

  /** Sends pieces to the card that will come into sight soon. Returns the bytes it used. */
  ahead(room: number): number {
    if (!this.lastKey || this.broken) return 0; const { pieces, eye } = this; let used = 0;
    for (let tries = 0; tries < 24 && used < room && pieces.length; tries++) {
      const p = pieces[this.next++ % pieces.length]; if (p.ready.has(this.lastKey) || Math.hypot(p.x - eye.x, p.z - eye.z) - p.r > AHEAD) continue;
      const g = p.mesh.geometry as N; used += g.index.array.byteLength; for (const k in g.attributes) used += sizeOf(g.attributes[k]);
      this.prepare(p, this.lastNames, this.lastKey, this.renderer.backend, []);
    }
    return used;
  }

  private leave(p: Piece) { const i = this.pieces.indexOf(p); if (i >= 0) this.pieces.splice(i, 1); if (p.mesh.layers.mask === 1 << ASIDE) p.mesh.layers.mask = p.mask; }
  dissolve() { while (this.pieces.length) this.leave(this.pieces[0]); this.leader.removeFromParent(); }
  dispose() {
    const A = this.renderer._attributes; if (A) for (const p of this.pieces) for (const q of p.ready.values()) { for (const a of q.attrs) A.delete(a); A.delete(q.geo.index); } // (they never went through three's own bookkeeping of geometries)
    this.dissolve(); this.leader.geometry.dispose(); (this.leader as N).dispose?.();
  }
}

export interface Herds { /** once per picture */ step(): void; readonly pieces: number; readonly count: number; dispose(): void }

/** Gathers everything under `root` that stands still. `live` lets the world move on a little: what moves then stays out. */
export function gatherHerds(root: THREE.Object3D, renderer: THREE.WebGPURenderer, live: () => void): Herds | null {
  const backend = (renderer as N).backend; if (!backend?.isWebGPUBackend || typeof backend._draw !== 'function' || !(renderer as N)._attributes) return null;
  if (!backend.herds) {
    const plain = backend._draw; backend.herds = true;
    backend._draw = function (this: N, ro: N, info: N, data: N, pipeline: N, bindings: N, buffers: N, params: N, pass: N, sets: N, slot = -1) {
      const h = ro.object.userData.herd as Herd | undefined; if (h) h.draw(this, ro, info, pipeline, bindings, buffers, pass, sets, slot); else plain.call(this, ro, info, data, pipeline, bindings, buffers, params, pass, sets, slot);
    };
  }
  root.updateMatrixWorld(true); const was = new Map<THREE.Mesh, { at: THREE.Matrix4; stamp: number }>();
  root.traverse(o => { if (herdKey(o)) was.set(o as THREE.Mesh, { at: o.matrixWorld.clone(), stamp: stampOf(o as THREE.Mesh) }); });
  live(); root.updateMatrixWorld(true);
  const groups = new Map<string, Piece[]>(), alone = new Map<string, Piece[]>(), c = new THREE.Vector3(), join = (m: Map<string, Piece[]>, key: string, p: Piece) => { (m.get(key) ?? m.set(key, []).get(key)!).push(p); };
  for (const [mesh, q] of was) {
    const rock = mesh.userData.level !== undefined; if (!mesh.matrixWorld.equals(q.at) || (!rock && stampOf(mesh) !== q.stamp)) continue; const key = herdKey(mesh); if (!key) continue;
    const im = mesh as unknown as THREE.InstancedMesh; let s = mesh.geometry.boundingSphere; if (im.isInstancedMesh && mesh.frustumCulled) { im.computeBoundingSphere(); s = im.boundingSphere; } else if (!s) { mesh.geometry.computeBoundingSphere(); s = mesh.geometry.boundingSphere; }
    c.copy(s!.center).applyMatrix4(mesh.matrixWorld); join(groups, key, { mesh, mask: mesh.layers.mask, x: c.x, y: c.y, z: c.z, r: s!.radius * mesh.matrixWorld.getMaxScaleOnAxis(), at: Float32Array.from(mesh.matrixWorld.elements), place: null, rock, was: q.stamp, ready: new Map(), far: 0 });
  }
  // whoever found nobody at its own place may still be drawn as an instance
  for (const list of groups.values()) if (list.length === 1) { const p = list[0], key = herdKey(p.mesh, true); if (key) join(alone, key, p); }
  for (const list of alone.values()) if (list.length > 1) for (const p of list) p.place = new THREE.InstancedBufferAttribute(Float32Array.from(p.mesh.matrixWorld.elements), 16);
  const herds = [...groups.values(), ...alone.values()].filter(p => p.length > 1).map(p => new Herd(p, root, renderer));
  return {
    step() { let room = AHEAD_BYTES; for (const h of herds) { room -= h.ahead(room); if (room <= 0) break; } },
    get pieces() { return herds.reduce((s, h) => s + h.pieces.length, 0); }, get count() { return herds.length; },
    dispose() { for (const h of herds) h.dispose(); herds.length = 0; },
  };
}
