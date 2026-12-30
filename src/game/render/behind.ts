// ===== What stands behind something is not drawn (plan step 4B, 30.12.2026) =====
// In a canyon more than half of the country ahead of the camera lies behind the next wall, and every picture drew it twice (pre-pass and lit
// pass): 247 of 458 draws on the Boonta-Kessel, 318 of 592 at the river. After the pre-pass the card counts how many pixels of a box round
// each resting object would pass the depth of the picture. An object whose box stays at zero several times in a row moves to the layer
// `UNSEEN`: the camera of the picture leaves it out, shadow cameras keep it, so its shadow stays.
// The answer is one to three pictures old. Therefore the box is larger than the object, more so far away and at speed: what the next bend
// opens up is drawn again before it comes into view. A jump of the camera shows everything at once.
// Only WebGPU can ask this way. WebGL2 draws as before.
import * as THREE from 'three/webgpu';
import { UNSEEN } from '../sight';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
interface Thing { mesh: THREE.Mesh; box: THREE.Box3 | null; e: Float64Array; instances: number; hidden: boolean; /** answers „nothing of it“ in a row */ miss: number }
interface Slot { read: N; busy: boolean }

/** Most objects at once, buffers for answers on their way, pictures between two looks through the scene, boxes measured per picture. */
const MOST = 4096, SLOTS = 4, AGAIN = 90, MEASURE = 40;
/** An object in the picture is asked about every third picture, a hidden one in every picture. */
const EVERY = 3, CALM = 2;
/** How much larger the box is: metres, and share of the distance (at rest … at most). `LATE` pictures pass before an answer counts, and the nearest wall that opens a view stands about `EDGE` m away. */
const GROW = 6, WIDE = [0.06, 0.32] as const, LATE = 3, EDGE = 70;

const CODE = /* wgsl */`
struct View { clip: mat4x4f, eye: vec4f, grow: vec4f };
@group(0) @binding(0) var<uniform> view: View;
@group(0) @binding(1) var<storage, read> box: array<vec4f>;
@vertex fn main(@builtin(vertex_index) i: u32, @builtin(instance_index) k: u32) -> @builtin(position) vec4f {
  var corner = array<u32, 36>(0, 1, 2, 2, 1, 3, 4, 6, 5, 5, 6, 7, 0, 4, 1, 1, 4, 5, 2, 3, 6, 6, 3, 7, 0, 2, 4, 4, 2, 6, 1, 5, 3, 3, 5, 7);
  let c = corner[i]; let a = box[k * 2u].xyz; let b = box[k * 2u + 1u].xyz;
  let g = view.grow.x + view.grow.y * distance(view.eye.xyz, (a + b) * 0.5);
  let s = vec3f(f32(c & 1u), f32((c >> 1u) & 1u), f32((c >> 2u) & 1u));
  return view.clip * vec4f(mix(a - g, b + g, s), 1.0);
}`;

const live = new Set<Behind>();
/** A resting object with true bounds: three.js itself leaves it out when it stands beside the picture. */
const fits = (m: THREE.Mesh): boolean => {
  if (!m.frustumCulled || !m.geometry?.attributes?.position || (m as N).isSkinnedMesh || (m as N).isBatchedMesh || (m.geometry as N).isInstancedBufferGeometry || m.morphTargetInfluences?.length || !(m.layers.mask & 1)) return false;
  for (const q of Array.isArray(m.material) ? m.material : [m.material]) if (!q || q.depthTest === false || q.userData?.world) return false; return true;
};
const versionOf = (m: THREE.Mesh): number => ((m as THREE.InstancedMesh).isInstancedMesh ? (m as THREE.InstancedMesh).instanceMatrix.version * 4099 + (m as THREE.InstancedMesh).count : 0);
const shown = (o: THREE.Object3D | null): boolean => { for (; o; o = o.parent) if (!o.visible) return false; return true; };

export class Behind {
  /** for measurements: objects put away, and boxes asked about in the last picture */ readonly stats = { hidden: 0, asked: 0, known: 0 };
  /** off = everything is drawn (test page) */ enabled = true;
  private device: N; private things: Thing[] = []; private readonly known = new WeakMap<THREE.Object3D, Thing | null>(); private age = 0; private picture = 0; private turn = 0; private upload = true;
  private pipe: N = null; private group: N = null; private readonly data = new Float32Array(MOST * 8); private readonly view = new Float32Array(24); private viewBuffer: N; private boxBuffer: N; private query: N; private answer: N; private readonly slots: Slot[] = [];
  private readonly eye = new THREE.Vector3(); private readonly last = new THREE.Vector3(1e9, 0, 0); private pace = 0; private readonly clip = new THREE.Matrix4(); private readonly frustum = new THREE.Frustum(); private readonly grown = new THREE.Box3(); private readonly mid = new THREE.Vector3();

  constructor(private readonly renderer: THREE.WebGPURenderer, private readonly scene: THREE.Object3D) {
    const b = renderer.backend as N; this.device = b?.isWebGPUBackend ? b.device : null; live.add(this);
  }

  /** the camera has jumped: what stood behind a wall may stand in the open now */
  reset() { this.turn++; for (const t of this.things) { t.miss = 0; if (t.hidden) this.show(t); } }
  private show(t: Thing) { t.hidden = false; t.miss = 0; t.mesh.layers.enable(0); t.mesh.layers.disable(UNSEEN); this.stats.hidden--; }
  private hide(t: Thing) { t.hidden = true; t.mesh.layers.disable(0); t.mesh.layers.enable(UNSEEN); this.stats.hidden++; }

  /** which objects take part; those that move are left out for good */
  private collect() {
    const list: Thing[] = [], was = new Set(this.things);
    this.scene.traverse(o => {
      const m = o as THREE.Mesh; if (!m.isMesh || list.length >= MOST) return; let t = this.known.get(m); if (t === null) return;
      if (!t) { if (!fits(m)) { this.known.set(m, null); return; } t = { mesh: m, box: null, e: Float64Array.from(m.matrixWorld.elements), instances: versionOf(m), hidden: false, miss: 0 }; this.known.set(m, t); }
      list.push(t); was.delete(t);
    });
    for (const t of was) if (t.hidden) this.show(t); this.things = list; this.upload = true; this.stats.known = list.length;
  }
  private rests(t: Thing): boolean { const m = t.mesh.matrixWorld.elements, e = t.e; for (let i = 0; i < 16; i++) if (e[i] !== m[i]) return false; return t.instances === versionOf(t.mesh); }
  private measure(t: Thing, i: number) {
    const m = t.mesh, im = m as THREE.InstancedMesh; let b: THREE.Box3 | null;
    if (im.isInstancedMesh) { if (!im.boundingBox) im.computeBoundingBox(); b = im.boundingBox; } else { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); b = m.geometry.boundingBox; }
    t.box = b!.clone().applyMatrix4(m.matrixWorld); this.write(t, i);
  }
  private write(t: Thing, i: number) { const b = t.box!; this.data.set([b.min.x, b.min.y, b.min.z, 0, b.max.x, b.max.y, b.max.z, 0], i * 8); this.upload = true; }

  private build(format: string) {
    const d = this.device, U = (globalThis as N).GPUBufferUsage, module = d.createShaderModule({ label: 'Verdeckung', code: CODE });
    this.pipe = d.createRenderPipeline({ label: 'Verdeckung', layout: 'auto', vertex: { module, entryPoint: 'main' }, primitive: { topology: 'triangle-list' }, depthStencil: { format, depthWriteEnabled: false, depthCompare: 'less-equal' } });
    this.viewBuffer = d.createBuffer({ size: this.view.byteLength, usage: U.UNIFORM | U.COPY_DST }); this.boxBuffer = d.createBuffer({ size: this.data.byteLength, usage: U.STORAGE | U.COPY_DST });
    this.query = d.createQuerySet({ type: 'occlusion', count: MOST }); this.answer = d.createBuffer({ size: MOST * 8, usage: U.QUERY_RESOLVE | U.COPY_SRC });
    for (let k = 0; k < SLOTS; k++) this.slots.push({ read: d.createBuffer({ size: MOST * 8, usage: U.MAP_READ | U.COPY_DST }), busy: false });
    this.group = d.createBindGroup({ layout: this.pipe.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: this.viewBuffer } }, { binding: 1, resource: { buffer: this.boxBuffer } }] });
  }

  /** right after the pre-pass of a picture; `depth` is what it left behind */
  test(camera: THREE.PerspectiveCamera, depth: THREE.DepthTexture | null) {
    const d = this.device; if (!d || !depth) return;
    if (!this.enabled || live.size > 1) { if (this.stats.hidden) this.reset(); return; } // (two views share the objects, each of them hides something else)
    if (this.age-- <= 0) { this.collect(); this.age = AGAIN; }
    const eye = this.eye.setFromMatrixPosition(camera.matrixWorld), way = eye.distanceTo(this.last); this.last.copy(eye); if (way < 60) this.pace = Math.max(way, this.pace * 0.9);
    const texture = (this.renderer.backend as N).get(depth)?.texture, slot = this.slots.find(s => !s.busy); if (!texture || texture.sampleCount > 1 || (this.pipe && !slot)) return;
    if (!this.pipe) this.build(texture.format); const to = slot ?? this.slots[0], wide = Math.min(WIDE[1], WIDE[0] + this.pace * LATE / EDGE), asked: Thing[] = [], at: number[] = [];
    this.clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); this.frustum.setFromProjectionMatrix(this.clip, camera.coordinateSystem); this.picture++;
    let measured = 0, moved = false;
    this.things.forEach((t, i) => {
      if (!shown(t.mesh)) { if (t.hidden) this.show(t); t.miss = 0; return; }
      if (!this.rests(t)) { if (t.hidden) this.show(t); this.known.set(t.mesh, null); moved = true; return; }
      if (!t.box) { if (measured++ >= MEASURE) return; this.measure(t, i); }
      const b = t.box!, g = GROW + wide * b.getCenter(this.mid).distanceTo(eye), q = this.grown.copy(b).expandByScalar(g);
      if (!this.frustum.intersectsBox(q) || q.expandByScalar(2).containsPoint(eye)) { if (t.hidden) this.show(t); t.miss = 0; return; }
      if (t.hidden || (this.picture + i) % EVERY === 0) { asked.push(t); at.push(i); }
    });
    if (moved) this.age = 0; this.stats.asked = asked.length; if (!asked.length) return;
    if (this.upload) { this.things.forEach((t, i) => { if (t.box) { const b = t.box; this.data.set([b.min.x, b.min.y, b.min.z, 0, b.max.x, b.max.y, b.max.z, 0], i * 8); } }); d.queue.writeBuffer(this.boxBuffer, 0, this.data, 0, Math.max(8, this.things.length * 8)); this.upload = false; }
    this.view.set(this.clip.elements, 0); this.view.set([eye.x, eye.y, eye.z, 1, GROW, wide, 0, 0], 16); d.queue.writeBuffer(this.viewBuffer, 0, this.view);
    const coder = d.createCommandEncoder({ label: 'Verdeckung' }), pass = coder.beginRenderPass({ label: 'Verdeckung', colorAttachments: [], occlusionQuerySet: this.query, depthStencilAttachment: { view: texture.createView(), depthReadOnly: true } });
    pass.setPipeline(this.pipe); pass.setBindGroup(0, this.group); for (let k = 0; k < at.length; k++) { pass.beginOcclusionQuery(k); pass.draw(36, 1, 0, at[k]); pass.endOcclusionQuery(); } pass.end();
    coder.resolveQuerySet(this.query, 0, at.length, this.answer, 0); coder.copyBufferToBuffer(this.answer, 0, to.read, 0, at.length * 8); d.queue.submit([coder.finish()]);
    const turn = this.turn; to.busy = true;
    to.read.mapAsync(1 /* read */, 0, at.length * 8).then(() => {
      const v = new Uint32Array(to.read.getMappedRange(0, at.length * 8)); if (turn === this.turn) for (let k = 0; k < asked.length; k++) this.hear(asked[k], v[k * 2] + v[k * 2 + 1] > 0);
      to.read.unmap(); to.busy = false;
    }, () => { to.busy = false; });
  }
  private hear(t: Thing, seen: boolean) { if (seen) { t.miss = 0; if (t.hidden) this.show(t); } else if (!t.hidden && ++t.miss >= CALM && this.known.get(t.mesh)) this.hide(t); }

  dispose() { this.reset(); live.delete(this); for (const s of this.slots) s.read.destroy(); for (const b of [this.viewBuffer, this.boxBuffer, this.answer, this.query]) b?.destroy(); this.slots.length = 0; this.things = []; this.pipe = null; this.device = null; }
}
