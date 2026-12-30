// ===== A thing that stands still is only drawn (plan step 4B, 30.12.2026, Issue #33) =====
// For every object and every pass three.js walks through all nodes, attributes, uniforms and textures of its material to see what has
// changed, some 15 of the 26 microseconds a draw costs the processor. A picture has about 1,900 draws, and most of them are country that
// has not changed since the race began.
// Here an object takes the short way (pipeline and draw) if since its last full check: its matrix, its vertex data and its material version
// are the same, the light of the surroundings is the same, and another object with the same shader has already brought the shared values of
// this pass up to date (render/shared.ts puts them there). Every eighth picture it is checked in full all the same, so a texture that
// arrives later or a colour that fades is at most seven pictures late. Everything that moves takes the long way as before.
// A texture or a buffer that is taken away (new size of the window, sharper textures) sends everything the long way at once: a bind group
// that still points to it would cost the whole picture.
// The body is `Renderer._renderObjectDirect` of three.js r188. With any other revision this file does nothing.
import * as THREE from 'three/webgpu';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
interface Seen { full: number; epoch: number; version: number; light: number; dynamic: boolean; attributes: N[]; e: Float64Array }
const EVERY = 8, WARM = 3, idle = THREE.Object3D.prototype.onBeforeRender;
export const quickStats = { quick: 0, full: 0 };

const versionOf = (list: N[]) => { let v = 0; for (let i = 0; i < list.length; i++) { const a = list[i]; v += a.isInterleavedBufferAttribute ? a.data.version : a.version; } return v; };
const isDynamic = (list: N[]) => list.some(a => (a.isInterleavedBufferAttribute ? a.data : a).usage === THREE.DynamicDrawUsage || a.isStorageBufferAttribute || a.isStorageInstancedBufferAttribute);

export function quickDraw(renderer: THREE.WebGPURenderer): void {
  const r = renderer as N; if (THREE.REVISION !== '188' || r.quickDraw) return; r.quickDraw = true;
  const known = new WeakMap<object, Seen>(), shared = new WeakMap<object, number>(), long = Object.getPrototypeOf(r)._renderObjectDirect ?? r._renderObjectDirect;
  let epoch = 0; const back = r.backend;
  for (const k of ['destroyTexture', 'destroyAttribute', 'createTexture'] as const) { const was = back[k]; if (typeof was === 'function') back[k] = function (this: N, ...a: unknown[]) { epoch++; return was.apply(this, a); }; }
  r._renderObjectDirect = function (this: N, object: N, material: N, scene: N, camera: N, lightsNode: N, group: N, clippingContext: N, passId: N) {
    if (this._currentRenderBundle !== null || object.isSkinnedMesh || object.isBatchedMesh || object.isSprite || object.morphTargetInfluences || object.onBeforeRender !== idle || (globalThis as N).__LONG_DRAW) {
      quickStats.full++; return long.call(this, object, material, scene, camera, lightsNode, group, clippingContext, passId);
    }
    const nodes = this._nodes, frame = nodes.nodeFrame, thing = this._objects.get(object, material, scene, camera, lightsNode, this._currentRenderContext, clippingContext, passId);
    thing.drawRange = object.geometry.drawRange; thing.group = group;
    let s = known.get(thing); if (!s) { s = { full: 0, epoch: -1, version: -1, light: NaN, dynamic: true, attributes: [], e: new Float64Array(16) }; known.set(thing, s); }
    const state = thing.getNodeBuilderState(), id = frame.renderId as number, light = scene.environmentIntensity as number, m = object.matrixWorld.elements as number[], e = s.e;
    let same = s.full >= WARM && s.epoch === epoch && !s.dynamic && ((frame.frameId + object.id) % EVERY) !== 0 && shared.get(state) === id && s.light === light && s.version === versionOf(s.attributes);
    if (same) for (let i = 0; i < 16; i++) if (e[i] !== m[i]) { same = false; break; }
    if (same) {
      quickStats.quick++; this._pipelines.updateForRender(thing); if (this._pipelines.isReady(thing)) this.backend.draw(thing, this.info); return;
    }
    quickStats.full++; nodes.needsRefresh(thing); nodes.updateBefore(thing); this._geometries.updateForRender(thing); nodes.updateForRender(thing); this._bindings.updateForRender(thing);
    // (a pass inside this one, e.g. a shadow map, may have run in `updateBefore`: the count of this pass is taken now)
    shared.set(state, nodes.nodeFrame.renderId); if (s.full < WARM) { s.attributes = [...thing.getAttributes(), ...(object.geometry.index ? [object.geometry.index] : [])]; s.dynamic = isDynamic(s.attributes); }
    s.full++; s.epoch = epoch; s.version = versionOf(s.attributes); s.light = light; e.set(m);
    this._pipelines.updateForRender(thing); if (this._pipelines.isReady(thing)) { this.backend.draw(thing, this.info); nodes.updateAfter(thing); }
  };
}
