// ===== Many standing meshes, one object for the renderer (2026-12-30, issues #33 and #44) =====
// What held the picture back was the processor, not the card: Boonta sent 2700 objects per picture, and three prepares each of them anew in every
// pass (30 microseconds: its nodes, its bindings, its pipeline) – 82 ms, on any graphics card. But the land is 650 pieces of ONE material that never
// move. Here such pieces become a herd: one leader goes through three, and where it would be drawn, all pieces in sight are drawn from their own
// buffers, one after the other. Parts of buildings, each with a place of its own, are drawn as instances: the place is one more buffer. The corners of
// a herd lie side by side in a few large buffers, so that nothing has to be bound between two pieces. Each piece keeps its mesh in the scene, its visibility, its version for the
// distance (meshLevels.ts, rockKit.ts) and its shadow switch; only three no longer sees it.
//
// A piece that moves after all, or changes its corners, leaves the herd at once and is drawn by three again.
// Except for those that say `userData.sways`: the houses of the floating city rise and lean with the sea (2026-12-31 they all left, and the Hufeisenriff
// ran at 9 pictures per second: 103 ms of drawing calls). Such a piece stays, only the one matrix of its instance is written anew.
import * as THREE from 'three/webgpu';
import { blinds, hallOfMesh } from './blinds';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

/** The layer of a mesh that its herd draws. No camera has it; a ray that wants to hit such a mesh needs `raycaster.layers.enable(ASIDE)`. */
export const ASIDE = 30;
// (A material that looks at the NAME of its object says so with `userData.byName`, a pattern: the ground lays its beds of rock through bare hillsides,
//  but not through walls. Such meshes are drawn together only when the pattern finds the same in their names, and their leader bears that name.)
/** `userData` a material reads for each object by itself (`onObjectUpdate`): such meshes stay on their own */
const OWN = ['seed', 'strain', 'state'];
/** three's name for a buffer of corners (AttributeType) */
const VERTEX = 1;
/** a buffer that is not made of the geometry: where the instances stand, and what colour they have */
const PLACE = '@place', TINT = '@tint';
/** So few meshes at one place are better off in the herd of everybody who has a place of his own. */
const FEW = 8;
/** Pieces nobody has seen yet are sent to the card a few at a time before they come into sight: up to this far away (m), this many bytes per picture. */
const AHEAD = 1100, AHEAD_BYTES = 3e6;

/** Corners of one herd that lie in the same buffers: a page has one buffer for each attribute, filled side by side, and one for the triangles. Pieces on
 *  one page are drawn one after the other without binding anything in between. */
const PAGE = 1 << 19, PAGE_INDEX = 1 << 22;
interface Page { own: Map<string, N>; index: N; corners: number; used: number; indices: number; usedIndices: number; /** what of it the camera sees, and how near the nearest of that is */ list: Piece[]; near: number }
/** where a piece lies: its page, its first corner and its first entry of the index */
interface Lies { page: Page; corner: number; entry: number }
interface Piece {
  mesh: THREE.Mesh; /** its layers before it stepped aside */ mask: number;
  /** middle and radius in the world */ x: number; y: number; z: number; r: number; /** lowest and highest point, and the hall it stands in (blinds.ts) */ low: number; top: number; hall: number;
  /** where it stood when it joined. In full precision: as single floats a place 1 to 2 km from the origin differs from itself by more than the
   *  tenth of a millimetre `gather` allows, and the whole far half of a course left its herds (issue #56) */ at: Float64Array; /** a mesh with a place of its own: that place, as the one instance of it */ place: THREE.InstancedBufferAttribute | null;
  /** a rock of rockKit.ts: it stands still, only WHICH rocks a mesh shows changes */ rock: boolean; /** it rises and leans a little (`userData.sways`) */ sways: boolean;
  /** sum of the versions of its data when it joined */ was: number; lies: Lies | null; /** buffers that go with its instances */ own: N[]; ownStamp: number; far: number;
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
  if (Object.values(g.attributes).some((a: N) => a.isInterleavedBufferAttribute || a.usage === THREE.DynamicDrawUsage || (a.normalized !== true && !(a.array instanceof Float32Array)) || a.count !== (a.isInstancedBufferAttribute ? a.count : g.attributes.position.count))) return null; // (they lie side by side on a page)
  if (mat.stencilWrite || mat.wireframe || mat.blending === THREE.CustomBlending || (mat.transparent && !(m.renderOrder < 0))) return null;
  const names = Object.keys(g.attributes).sort(); if ((m.isInstancedMesh || anywhere) && names.length + 3 > 8) return null; // (three binds the places of the instances as corners only up to eight buffers)
  // (a material that moves its corners may do so by the place of the object, and a mirrored mesh shows its other side)
  if (anywhere && (m.isInstancedMesh || mat.positionNode || mat.vertexNode || m.matrixWorld.determinant() <= 0)) return null;
  return [mat.uuid, (mat.userData.byName as RegExp | undefined)?.exec(m.name)?.[0] ?? '', anywhere ? 'p' : m.isInstancedMesh ? (m.instanceColor ? 'ic' : 'i') : 'm', m.receiveShadow ? 1 : 0, m.renderOrder, anywhere ? '' : (m.matrixWorld.elements as number[]).map(v => +v.toFixed(5)).join(), ...names.map(k => k + layoutOf(g.attributes[k]))].join('|');
}

const _pv = new THREE.Matrix4(), _f = new THREE.Frustum(), _p = new Float64Array(24);
/** the six sides of what a camera sees, four numbers each */
function planesOf(camera: THREE.Camera): Float64Array { _f.setFromProjectionMatrix(_pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem, (camera as N).reversedDepth === true); _f.planes.forEach((q, i) => { _p[i * 4] = q.normal.x; _p[i * 4 + 1] = q.normal.y; _p[i * 4 + 2] = q.normal.z; _p[i * 4 + 3] = q.constant; }); return _p; }
/** bytes of one corner as the card reads it (WebGPU wants a multiple of four) and the data in that form */
const strideOf = (a: N) => Math.ceil(a.itemSize * a.array.BYTES_PER_ELEMENT / 4) * 4;
function bytesOf(a: N): Uint8Array {
  const w = a.itemSize * a.array.BYTES_PER_ELEMENT, s = strideOf(a), all = new Uint8Array(a.array.buffer, a.array.byteOffset, a.count * w); if (w === s) return all;
  const out = new Uint8Array(a.count * s); for (let i = 0; i < a.count; i++) out.set(all.subarray(i * w, i * w + w), i * s); return out;
}

/** corners of the same mesh are shared by many: they lie on a page once */
type Shelf = Map<THREE.BufferAttribute, Lies>;

class Herd {
  readonly leader: THREE.Mesh; private readonly live: Piece[] = []; /** in the order they are drawn: pages from near to far */ private readonly seen: Page[] = []; private readonly roles = new WeakMap<object, { names: (string | null)[]; shared: number[]; single: [number, number][] }>(); private turn = 0; private readonly blended: boolean; private shade = false; private next = 0; private readonly eye = new THREE.Vector3(); private broken = false; private ready = false;
  private readonly corner: string[]; private readonly each: string[]; private readonly pages: Page[] = []; private readonly shelf: Shelf = new Map(); private readonly placed: boolean;
  constructor(readonly pieces: Piece[], private readonly root: THREE.Object3D, private readonly renderer: N) {
    const first = pieces[0].mesh as N, g = first.geometry as THREE.BufferGeometry, shell = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(g.attributes)) shell.setAttribute(k, a as THREE.BufferAttribute); shell.setIndex(g.index); shell.setDrawRange(0, 3); shell.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e7); shell.boundingBox = new THREE.Box3().makeEmpty();
    this.each = Object.keys(g.attributes).filter(k => (g.attributes[k] as N).isInstancedBufferAttribute); this.corner = Object.keys(g.attributes).filter(k => !this.each.includes(k));
    const placed = this.placed = !!pieces[0].place, l = this.leader = first.isInstancedMesh || placed ? new THREE.InstancedMesh(shell, first.material, 1) : new THREE.Mesh(shell, first.material); if (placed) (l as THREE.InstancedMesh).setMatrixAt(0, new THREE.Matrix4());
    if (first.instanceColor) (l as THREE.InstancedMesh).instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(3).fill(1), 3);
    l.name = first.material.userData.byName ? first.name : `Herde ${(first.material as THREE.Material).name || first.name}`; l.frustumCulled = false; l.castShadow = !first.material.transparent; l.receiveShadow = first.receiveShadow; l.renderOrder = first.renderOrder; l.matrixAutoUpdate = l.matrixWorldAutoUpdate = false; if (!placed) l.matrixWorld.copy(first.matrixWorld);
    l.layers.mask = 0; for (const p of pieces) { l.layers.mask |= p.mask; p.mesh.layers.set(ASIDE); } l.userData.herd = this;
    // (a shadow map announces itself first; then, for every pass alike, three asks right before it draws)
    l.onBeforeShadow = () => { this.shade = true; }; l.onBeforeRender = (_r, _s2, camera) => { this.look(camera, this.shade); this.shade = false; };
    this.blended = first.material.transparent === true; root.add(l); this.gather();
  }

  /** Once per picture: who is there at all, and who has begun to move and leaves? */
  gather() {
    const { live, root } = this; live.length = 0; let gone: Piece[] | null = null, i = this.turn++, house: THREE.Object3D | null = null, open = false;
    const shown = (o: THREE.Object3D | null) => { while (o && o !== root && o.visible) o = o.parent; return o === root && root.visible; };
    for (const p of this.pieces) {
      const m = p.mesh as N, w = m.matrixWorld.elements, M = p.at;
      if (p.sways) { let d = 0; for (let k = 0; k < 15; k++) d += Math.abs(w[k] - M[k]); if (d > 1e-4) { M.set(w); (p.place!.array as Float32Array).set(w); p.place!.needsUpdate = true; p.x = w[12]; p.y = w[13]; p.z = w[14]; } }
      const look = (i++ & 7) === 0; if (!look && !m.matrixAutoUpdate) { if (!m.visible || (m.isInstancedMesh && !m.count)) continue; if (m.parent !== house) { house = m.parent; open = shown(house); } if (open) live.push(p); continue; }
      // (what was put down for good, `matrixAutoUpdate` off, is looked at in every eighth picture only: a station has 3000 such parts)
      if ((look || m.matrixAutoUpdate) && (Math.abs(w[12] - M[12]) + Math.abs(w[13] - M[13]) + Math.abs(w[14] - M[14]) + Math.abs(w[0] - M[0]) + Math.abs(w[5] - M[5]) + Math.abs(w[10] - M[10]) + Math.abs(w[2] - M[2]) > 1e-4 || (!p.rock && look && stampOf(m) !== p.was))) { (gone ??= []).push(p); m.userData.left = stampOf(m) !== p.was ? 'verändert' : 'bewegt'; /* (said by `WHY=1 runde.mjs`) */ continue; } // (whether corners have changed: an eighth of them per picture)
      if (m.isInstancedMesh && !m.count) continue; if (shown(m)) live.push(p);
    }
    if (gone) for (const p of gone) this.leave(p);
  }

  /** what this camera sees */
  private look(camera: THREE.Camera, shade: boolean) {
    const { seen } = this, bits = camera.layers.mask, e = this.eye.setFromMatrixPosition(camera.matrixWorld), P = planesOf(camera); for (const q of seen) q.list.length = 0; seen.length = 0;
    const B = blinds.now, eyed = !!B && (camera as N).isPerspectiveCamera === true && B.look(camera), sunny = !!B && shade && !(camera as N).isPerspectiveCamera;
    for (const p of this.live) {
      const m = p.mesh; if ((shade && !m.castShadow) || !(p.mask & bits)) continue; const { x, y, z, r } = p;
      if (m.frustumCulled && (P[0] * x + P[1] * y + P[2] * z + P[3] < -r || P[4] * x + P[5] * y + P[6] * z + P[7] < -r || P[8] * x + P[9] * y + P[10] * z + P[11] < -r || P[12] * x + P[13] * y + P[14] * z + P[15] < -r || P[16] * x + P[17] * y + P[18] * z + P[19] < -r || P[20] * x + P[21] * y + P[22] * z + P[23] < -r)) continue;
      if ((sunny && !B!.shades(p.hall)) || (eyed && B!.hides(x, y, z, r, p.low, p.top, p.hall))) continue;
      const far = p.far = Math.max(0, Math.sqrt((x - e.x) ** 2 + (y - e.y) ** 2 + (z - e.z) ** 2) - r), page = (p.lies ?? this.settle(p)).page; if (!page.list.length) { page.near = far; seen.push(page); } else if (far < page.near) page.near = far; page.list.push(p);
    }
    // Near ones first, so that they hide the others: page by page, and in a page piece by piece. (Neighbours come to lie on the same page.) Ground that
    // fades into the ground has to be drawn from far to near, whatever page it lies on: `draw` does that.
    if (!shade && !this.blended) { if (seen.length > 1) seen.sort((a, b) => a.near - b.near); for (const q of seen) if (q.list.length > 1) q.list.sort((a, b) => a.far - b.far); }
  }

  /** Puts the corners of a piece on a page. */
  private settle(p: Piece): Lies {
    const g = p.mesh.geometry as N, key = g.index as THREE.BufferAttribute, known = this.shelf.get(key); if (known) return (p.lies = known);
    const device = this.renderer.backend.device, corners = g.attributes[this.corner[0]].count as number, entries = g.index.count as number;
    let page = this.pages.find(q => q.used + corners <= q.corners && q.usedIndices + entries <= q.indices);
    if (!page) {
      const own = new Map<string, N>(), n = Math.max(PAGE, corners), k = Math.max(PAGE_INDEX, entries); // (WebGPU sets a page to zero, and memory nobody has written to costs nothing on most cards)
      const few = this.pieces.reduce((s, q) => s + (q.lies ? 0 : ((q.mesh.geometry as N).attributes[this.corner[0]].count as number)), 0), many = this.pieces.reduce((s, q) => s + (q.lies ? 0 : (q.mesh.geometry.index!.count)), 0), N0 = Math.max(corners, Math.min(n, few)), K0 = Math.max(entries, Math.min(k, many));
      for (const a of this.corner) own.set(a, device.createBuffer({ label: `Herde ${a}`, size: Math.ceil(N0 * strideOf(g.attributes[a]) / 4) * 4, usage: 40 })); // (VERTEX | COPY_DST)
      this.pages.push(page = { own, index: device.createBuffer({ label: 'Herde Dreiecke', size: K0 * 4, usage: 24 }), corners: N0, used: 0, indices: K0, usedIndices: 0, list: [], near: 0 }); // (INDEX | COPY_DST)
    }
    for (const a of this.corner) { const q = g.attributes[a], b = bytesOf(q); device.queue.writeBuffer(page.own.get(a), page.used * strideOf(q), b.buffer, b.byteOffset, b.byteLength); }
    const list = g.index.array instanceof Uint32Array ? g.index.array as Uint32Array : Uint32Array.from(g.index.array as Uint16Array); device.queue.writeBuffer(page.index, page.usedIndices * 4, list.buffer, list.byteOffset, entries * 4);
    const lies = { page, corner: page.used, entry: page.usedIndices }; page.used += corners; page.usedIndices += entries; this.shelf.set(key, lies); return (p.lies = lies);
  }
  /** what belongs to the instances of a piece: three keeps these buffers, of a changed one only the changed places travel (`addUpdateRange` in rockKit.ts) */
  private mine(p: Piece): N[] {
    const m = p.mesh as N, g = m.geometry as N, list = this.each.map(k => g.attributes[k]); if (p.place) list.push(p.place); else if (m.isInstancedMesh) { list.push(m.instanceMatrix); if (m.instanceColor) list.push(m.instanceColor); }
    let s = 0; for (const a of list) s += a.version + 1; if (s !== p.ownStamp) { const A = this.renderer._attributes, b = this.renderer.backend; for (const a of list) A.update(a, VERTEX); p.own = list.map(a => b.get(a).buffer); p.ownStamp = s; } return p.own;
  }

  /** in place of three's own drawing of the leader; pipeline and bindings are the leader's */
  draw(backend: N, ro: N, info: N, pipeline: N, bindings: N[], buffers: N[], pass: N, sets: N, slot: number) {
    const { seen, leader, each } = this; if (!seen.length || this.broken) return;
    let role = this.roles.get(ro);
    if (!role) {
      const G = Object.entries(leader.geometry.attributes) as [string, N][], im = leader as N, placeAt = each.length, shared: number[] = [], single: [number, number][] = [];
      const names = buffers.map(b => { if (im.isInstancedMesh && b === im.instanceMatrix) return PLACE; if (im.isInstancedMesh && b === im.instanceColor) return TINT; const hit = G.find(([, a]) => a === b); if (hit) return hit[0]; return im.isInstancedMesh && b.itemSize === 16 ? PLACE : null; }); // (the last case: where an instance stood one picture ago – here nothing moves)
      if (names.includes(null)) { this.broken = true; console.warn(`[herd] ${leader.name}: unbekannter Puffer, Teile werden einzeln gezeichnet`); setTimeout(() => this.dissolve(), 0); return; }
      // which slots change with the page, and which with every piece that has instances
      names.forEach((n, i) => { const k = n === PLACE ? placeAt : n === TINT ? placeAt + 1 : each.indexOf(n!); if (k >= 0) single.push([i, k]); else shared.push(i); }); this.roles.set(ro, role = { names, shared, single });
    }
    this.ready = true; const { names, shared, single } = role;
    if (sets.pipeline !== pipeline) { pass.setPipeline(pipeline); sets.pipeline = pipeline; }
    for (let i = 0; i < bindings.length; i++) { if (i === slot) continue; const b = backend.get(bindings[i]).group; if (sets.bindingGroups[i] !== b) { pass.setBindGroup(i, b); sets.bindingGroups[i] = b; } }
    const many = this.placed || (leader as N).isInstancedMesh; let page: Page | null = null;
    const one = (p: Piece) => {
      const m = p.mesh as N, q = p.lies!, D = m.geometry.drawRange, n = Math.min(D.count, m.geometry.index.count - D.start), k = m.isInstancedMesh ? m.count : 1; if (n <= 0) return;
      if (q.page !== page) { page = q.page; for (const i of shared) pass.setVertexBuffer(i, page.own.get(names[i]!)); pass.setIndexBuffer(page.index, 'uint32'); }
      if (many) { const own = this.mine(p); for (const [i, at] of single) pass.setVertexBuffer(i, own[at]); }
      pass.drawIndexed(n, k, q.entry + D.start, q.corner, 0); info.update(leader, n, k);
    };
    if (this.blended) { const all: Piece[] = []; for (const q of seen) all.push(...q.list); all.sort((a, b) => b.far - a.far); for (const p of all) one(p); } else for (const q of seen) for (const p of q.list) one(p);
    sets.index = null; for (let i = 0; i < buffers.length; i++) sets.attributes[i] = null; // (whoever comes next binds its own)
  }

  /** Sends pieces to the card that will come into sight soon. Returns the bytes it used. */
  ahead(room: number): number {
    if (!this.ready || this.broken) return 0; const { pieces, eye } = this; let used = 0;
    for (let tries = 0; tries < 24 && used < room && pieces.length; tries++) {
      const p = pieces[this.next++ % pieces.length]; if (p.lies || Math.hypot(p.x - eye.x, p.z - eye.z) - p.r > AHEAD) continue;
      const g = p.mesh.geometry as N; used += g.index.array.byteLength; for (const k in g.attributes) used += sizeOf(g.attributes[k]); this.settle(p);
    }
    return used;
  }

  private leave(p: Piece) { const i = this.pieces.indexOf(p); if (i >= 0) this.pieces.splice(i, 1); if (p.mesh.layers.mask === 1 << ASIDE) p.mesh.layers.mask = p.mask; }
  dissolve() { while (this.pieces.length) this.leave(this.pieces[0]); for (const q of this.seen) q.list.length = 0; this.live.length = this.seen.length = 0; this.leader.removeFromParent(); }
  dispose() {
    const A = this.renderer._attributes, all = [...this.pieces]; this.dissolve(); if (A) for (const p of all) { if (p.place) A.delete(p.place); if (!(p.mesh as N).isInstancedMesh) continue; for (const k of this.each) A.delete((p.mesh.geometry as N).attributes[k]); A.delete((p.mesh as N).instanceMatrix); }
    for (const q of this.pages) { for (const b of q.own.values()) b.destroy(); q.index.destroy(); } this.pages.length = 0; this.shelf.clear();
    this.leader.geometry.dispose(); (this.leader as N).dispose?.();
  }
}

export interface Herds { /** once per picture */ step(): void; readonly pieces: number; readonly count: number; dispose(): void }

/** Gathers everything under `root` that stands still. `live` lets the world move on, one step after the other: what moves in any of them stays out. (A door that is back
 *  in its place at the end has moved all the same. Left in, it goes its own way in the middle of a race and needs new shaders there, issue #56.) */
export function gatherHerds(root: THREE.Object3D, renderer: THREE.WebGPURenderer, live: (() => void) | (() => void)[]): Herds | null {
  const backend = (renderer as N).backend; if (!backend?.isWebGPUBackend || typeof backend._draw !== 'function' || !(renderer as N)._attributes) return null;
  if (!backend.herds) {
    const plain = backend._draw; backend.herds = true;
    backend._draw = function (this: N, ro: N, info: N, data: N, pipeline: N, bindings: N, buffers: N, params: N, pass: N, sets: N, slot = -1) {
      const h = ro.object.userData.herd as Herd | undefined; if (h) h.draw(this, ro, info, pipeline, bindings, buffers, pass, sets, slot); else plain.call(this, ro, info, data, pipeline, bindings, buffers, params, pass, sets, slot);
    };
  }
  root.updateMatrixWorld(true); const was = new Map<THREE.Mesh, { at: THREE.Matrix4; stamp: number }>();
  root.traverse(o => { if (herdKey(o)) was.set(o as THREE.Mesh, { at: o.matrixWorld.clone(), stamp: stampOf(o as THREE.Mesh) }); });
  const restless = new Set<THREE.Mesh>(); for (const step of Array.isArray(live) ? live : [live]) { step(); root.updateMatrixWorld(true); for (const [m, q] of was) if (m.userData.sways !== true && !m.matrixWorld.equals(q.at)) restless.add(m); }
  const groups = new Map<string, Piece[]>(), alone = new Map<string, Piece[]>(), c = new THREE.Vector3(), box = new THREE.Box3(), join = (m: Map<string, Piece[]>, key: string, p: Piece) => { (m.get(key) ?? m.set(key, []).get(key)!).push(p); };
  for (const [mesh, q] of was) {
    const rock = mesh.userData.level !== undefined, sways = mesh.userData.sways === true; if (restless.has(mesh) || (!rock && stampOf(mesh) !== q.stamp)) continue; const key = herdKey(mesh); if (!key) continue;
    const im = mesh as unknown as THREE.InstancedMesh; let s = mesh.geometry.boundingSphere; if (im.isInstancedMesh && mesh.frustumCulled) { im.computeBoundingSphere(); s = im.boundingSphere; } else if (!s) { mesh.geometry.computeBoundingSphere(); s = mesh.geometry.boundingSphere; }
    // (one that sways has a place of its own in any case, and room to lean)
    if (sways) { const k = herdKey(mesh, true), e = mesh.matrixWorld.elements; if (k) join(alone, k, { mesh, mask: mesh.layers.mask, x: e[12], y: e[13], z: e[14], r: (s!.radius + s!.center.length()) * mesh.matrixWorld.getMaxScaleOnAxis() + 1, low: -1e9, top: 1e9, hall: 0, at: Float64Array.from(e), place: null, rock: false, sways: true, was: q.stamp, lies: null, own: [], ownStamp: -1, far: 0 }); continue; }
    c.copy(s!.center).applyMatrix4(mesh.matrixWorld); const R = s!.radius * mesh.matrixWorld.getMaxScaleOnAxis(); if (im.isInstancedMesh) { box.min.y = c.y - R; box.max.y = c.y + R; } else { if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox(); box.copy(mesh.geometry.boundingBox!).applyMatrix4(mesh.matrixWorld); }
    join(groups, key, { mesh, mask: mesh.layers.mask, x: c.x, y: c.y, z: c.z, r: R, low: box.min.y, top: box.max.y, hall: hallOfMesh(mesh), at: Float64Array.from(mesh.matrixWorld.elements), place: null, rock, sways: false, was: q.stamp, lies: null, own: [], ownStamp: -1, far: 0 });
  }
  // Whoever found nobody at its own place, or only a few, may still be drawn as an instance. (A deck and its shaft were a herd of two: 388 of them on the
  // Hufeisenriff, each as dear as a single mesh.)
  for (const [place, list] of groups) { if (list.length >= FEW) continue; const keys = list.map(p => herdKey(p.mesh, true)); if (keys.some(k => !k)) continue; groups.delete(place); list.forEach((p, i) => join(alone, keys[i]!, p)); }
  for (const list of alone.values()) if (list.length > 1) for (const p of list) p.place = new THREE.InstancedBufferAttribute(Float32Array.from(p.mesh.matrixWorld.elements), 16);
  const herds = [...groups.values(), ...alone.values()].filter(p => p.length > 1).map(p => new Herd(p, root, renderer));
  return {
    step() { let room = AHEAD_BYTES; for (const h of herds) { h.gather(); if (room > 0) room -= h.ahead(room); } },
    get pieces() { return herds.reduce((s, h) => s + h.pieces.length, 0); }, get count() { return herds.length; },
    dispose() { for (const h of herds) h.dispose(); herds.length = 0; },
  };
}
