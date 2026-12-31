// ===== A thing that stands still is only drawn (plan step 4B, 30.12.2026, Issue #33) =====
// For every object and every pass three.js walks through all nodes, attributes, uniforms and textures of its material to see what has
// changed, some 15 of the 26 microseconds a draw costs the processor. A picture has about 1,900 draws, and most of them are country that
// has not changed since the race began.
// Here an object takes the short way (pipeline and draw) if since its last full check: its matrix, its vertex data and its material version
// are the same, the light of the surroundings is the same, and the shared values of this pass are up to date (render/shared.ts puts them
// into buffers of the pass). Every eighth picture it is checked in full all the same, so a texture that
// arrives later or a colour that fades is at most seven pictures late. Everything that moves takes the long way as before.
// The first object of a shader in a pass has to refresh what its shader shares with others. Until 31.12.2026 it took the long way for that,
// 316 of 1,306 draws at the river. If it stands still itself, only the nodes nobody has run in this pass yet are run now, then the buffers of
// the pass (`refresh`). A pass inside this one (a shadow map) leaves its own camera in those nodes, therefore the mark on a node holds the
// number of the pass AND how many passes there have been: after a pass inside, everything shared is asked for again.
// Two things a resting object may still do: show another texture (the smoothing over time swaps its two pictures every frame, the card then
// refused every picture) and change a value of its own (a lamp that pulses). Its textures are compared every time. If a full check finds a
// new value in the buffer of a resting object, that object counts as restless and keeps the long way whenever it is the first of its shader.
// A texture or a buffer that is taken away (new size of the window, sharper textures) sends everything the long way at once: a bind group
// that still points to it would cost the whole picture.
// The body is `Renderer._renderObjectDirect` of three.js r188. With any other revision this file does nothing.
import * as THREE from 'three/webgpu';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
interface Seen { full: number; epoch: number; version: number; light: number; dynamic: boolean; /** values of its own have changed while it stood still */ restless: boolean; attributes: N[]; textures: N[]; e: Float64Array }
const EVERY = 8, WARM = 3, idle = THREE.Object3D.prototype.onBeforeRender;
export const quickStats = { quick: 0, shared: 0, full: 0 };

const versionOf = (list: N[]) => { let v = 0; for (let i = 0; i < list.length; i++) { const a = list[i]; v += a.isInterleavedBufferAttribute ? a.data.version : a.version; } return v; };
const isDynamic = (list: N[]) => list.some(a => (a.isInterleavedBufferAttribute ? a.data : a).usage === THREE.DynamicDrawUsage || a.isStorageBufferAttribute || a.isStorageInstancedBufferAttribute);
const texturesOf = (thing: N) => (thing.getBindings() as N[]).flatMap(g => (g.bindings as N[]).filter(b => b.isSampledTexture && b.textureNode));
const sameTextures = (list: N[]) => { for (let i = 0; i < list.length; i++) { const b = list[i], t = b.texture; if (b.textureNode.value !== t || !t || b.version !== t.version) return false; } return true; };

export function quickDraw(renderer: THREE.WebGPURenderer): void {
  const r = renderer as N; if (THREE.REVISION !== '188' || r.quickDraw) return; r.quickDraw = true;
  const known = new WeakMap<object, Seen>(), shared = new WeakMap<object, number>(), long = Object.getPrototypeOf(r)._renderObjectDirect ?? r._renderObjectDirect;
  let epoch = 0, written = 0; const back = r.backend;
  /** the pass that is drawn, distinct from the same pass before another one ran inside it */
  const passOf = (frame: N) => frame.renderId * 67108864 + r.info.calls;
  /** what all objects of a shader share: nodes that have not run in this pass yet, then the buffers of the pass */
  const refresh = (thing: N, state: N) => {
    const nodes = r._nodes, frame = nodes.nodeFrame;
    for (const n of state.updateBeforeNodes) { const pass = passOf(frame); if (n.ranBefore !== pass) { n.ranBefore = pass; nodes.getNodeFrameForRender(thing).updateBeforeNode(n); } }
    const pass = passOf(frame); nodes.getNodeFrameForRender(thing);
    for (const n of state.updateNodes) if (n.ranIn !== pass) { n.ranIn = pass; frame.updateNode(n); }
    r._bindings.updateSharedForRender(thing);
  };
  { const was = back.updateBinding; back.updateBinding = function (this: N, b: N, ...a: unknown[]) { if (b.groupNode?.shared !== true) written++; return was.call(this, b, ...a); }; }
  for (const k of ['destroyTexture', 'destroyAttribute', 'createTexture'] as const) { const was = back[k]; if (typeof was === 'function') back[k] = function (this: N, ...a: unknown[]) { epoch++; return was.apply(this, a); }; }
  r._renderObjectDirect = function (this: N, object: N, material: N, scene: N, camera: N, lightsNode: N, group: N, clippingContext: N, passId: N) {
    if (this._currentRenderBundle !== null || object.isQuadMesh || object.isSkinnedMesh || object.isBatchedMesh || object.isSprite || object.morphTargetInfluences || object.onBeforeRender !== idle || (globalThis as N).__LONG_DRAW) {
      quickStats.full++; return long.call(this, object, material, scene, camera, lightsNode, group, clippingContext, passId);
    }
    const nodes = this._nodes, frame = nodes.nodeFrame, thing = this._objects.get(object, material, scene, camera, lightsNode, this._currentRenderContext, clippingContext, passId);
    thing.drawRange = object.geometry.drawRange; thing.group = group;
    let s = known.get(thing); if (!s) { s = { full: 0, epoch: -1, version: -1, light: NaN, dynamic: true, restless: false, attributes: [], textures: [], e: new Float64Array(16) }; known.set(thing, s); }
    const state = thing.getNodeBuilderState(), id = frame.renderId as number, light = scene.environmentIntensity as number, m = object.matrixWorld.elements as number[], e = s.e;
    let same = s.full >= WARM && s.epoch === epoch && !s.dynamic && ((frame.frameId + object.id) % EVERY) !== 0 && s.light === light && s.version === versionOf(s.attributes);
    let rests = true; for (let i = 0; i < 16; i++) if (e[i] !== m[i]) { rests = false; break; }
    const first = shared.get(state) !== id; same = same && rests && !(first && s.restless) && sameTextures(s.textures);
    if (same) {
      if (first) { quickStats.shared++; refresh(thing, state); shared.set(state, frame.renderId); } else quickStats.quick++;
      this._pipelines.updateForRender(thing); if (this._pipelines.isReady(thing)) { this.backend.draw(thing, this.info); if (first && state.updateAfterNodes.length) nodes.updateAfter(thing); } return;
    }
    const own = written; quickStats.full++; nodes.needsRefresh(thing); nodes.updateBefore(thing); this._geometries.updateForRender(thing); nodes.updateForRender(thing); this._bindings.updateForRender(thing);
    // (a pass inside this one, e.g. a shadow map, may have run in `updateBefore`: the count of this pass is taken now)
    shared.set(state, nodes.nodeFrame.renderId); if (s.full < WARM) { s.attributes = [...thing.getAttributes(), ...(object.geometry.index ? [object.geometry.index] : [])]; s.dynamic = isDynamic(s.attributes); s.textures = texturesOf(thing); } else if (rests && written !== own) s.restless = true;
    s.full++; s.epoch = epoch; s.version = versionOf(s.attributes); s.light = light; e.set(m);
    this._pipelines.updateForRender(thing); if (this._pipelines.isReady(thing)) { this.backend.draw(thing, this.info); nodes.updateAfter(thing); }
  };
}
