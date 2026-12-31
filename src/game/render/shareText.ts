// ===== One shader text for every shape that would get the same one (plan step 4C, 31.12.2026) =====
// three.js writes the text of a shader once per kind of mesh, and two meshes are of one kind only if their geometries carry the very same
// attributes. The parts of a Gegner share one material but not one list of attributes: some have a second set of coordinates, some a value no
// shader of theirs reads. At the Boonta-Kessel 64 of 636 texts were written a second time word for word, at the Dschungelfluss 90 of 917, some
// 15 to 25 ms each.
// Here the builder gets the geometry in a wrapper that writes down which attributes the shader asked for and what the answer was. A mesh of the
// same material whose geometry gives the same answers takes the finished text. It keeps its own buffers and its own pipeline, three.js takes
// both from the geometry itself.
// The body relies on `NodeManager.getForRender` of three.js r188. With any other revision this file does nothing.
import * as THREE from 'three/webgpu';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
/** name of an attribute → how it looked, null: the geometry has none of that name */
export type Asked = Map<string, string | null>;
interface Text { asked: Asked; state: N; bare: unknown; keys: unknown[] }
export const shareStats = { written: 0, shared: 0 };

/** more vertex buffers than this and three.js binds the instances to the one mesh (`canReferenceInstanceData`) */
const MAX_BUFFERS = 8;
const look = (g: THREE.BufferGeometry, name: string): string | null => { const a = g.getAttribute(name) as N; return a ? `${a.array.constructor.name}/${a.itemSize}/${a.normalized ? 1 : 0}` : null; };
export const sameAnswers = (asked: Asked, g: THREE.BufferGeometry): boolean => { for (const [name, was] of asked) if (look(g, name) !== was) return false; return true; };

/** The geometry as it is, but every question about an attribute is written down. Whoever reads the whole list makes the text one for this geometry alone. */
export function listening(g: THREE.BufferGeometry, asked: Asked): THREE.BufferGeometry {
  return new Proxy(g, {
    get(t, k) {
      if (k === 'getAttribute' || k === 'hasAttribute') return (name: string) => { asked.set(name, look(t, name)); return t[k](name); };
      if (k === 'attributes') asked.set('*', '*'); // (no geometry answers that, so nothing is shared)
      const v = Reflect.get(t, k, t); return typeof v === 'function' ? v.bind(t) : v;
    },
  });
}

/** what depends on more of the geometry than the questions show */
const alone = (o: N, g: THREE.BufferGeometry): boolean => !g || o.isSkinnedMesh || o.isBatchedMesh || Object.keys(g.morphAttributes).length > 0 || (o.isInstancedMesh && (!!o.morphTexture || Object.keys(g.attributes).length + 3 > MAX_BUFFERS));
/** the key of three.js without its part about the geometry */
const bareKey = (thing: N): unknown => { thing.getGeometryCacheKey = () => ''; try { return thing.getCacheKey(); } finally { delete thing.getGeometryCacheKey; } };

/** Call it once after `renderer.init()`. */
export function shareText(renderer: THREE.WebGPURenderer): void {
  const nodes = (renderer as N)._nodes; if (THREE.REVISION !== '188' || !nodes?.nodeBuilderCache || nodes.sharesText) return; nodes.sharesText = true;
  const texts = new Map<unknown, Text[]>(), of = new WeakMap<object, Text>(), find = nodes.getForRender, make = nodes._createNodeBuilder, drop = nodes.delete;
  let note: { asked: Asked; times: number } | null = null; // (what the shader being written asks for)
  nodes._createNodeBuilder = function (this: N, thing: N, material: N) { const b = make.call(this, thing, material); if (note) { note.times++; b.geometry = listening(b.geometry, note.asked); } return b; };
  nodes.getForRender = function (this: N, thing: N) {
    const has = this.get(thing).nodeBuilderState; if (has !== undefined) return has;
    const key = this.getForRenderCacheKey(thing), cache = this.nodeBuilderCache as Map<unknown, N>, g = thing.geometry as THREE.BufferGeometry, before = note;
    if (cache.has(key)) return find.call(this, thing);
    if (alone(thing.object, g)) { note = null; try { shareStats.written++; return find.call(this, thing); } finally { note = before; } }
    const bare = bareKey(thing), same = texts.get(bare)?.find(t => sameAnswers(t.asked, g));
    if (same) { cache.set(key, same.state); same.keys.push(key); shareStats.shared++; return find.call(this, thing); }
    const mine = note = { asked: new Map() as Asked, times: 0 }; let state: N;
    try { shareStats.written++; state = find.call(this, thing); } finally { note = before; }
    // (written twice: the first attempt failed and three.js put a plain material in its place. Not in the cache: a text for this one object)
    if (mine.times === 1 && cache.get(key) === state) { const t: Text = { asked: mine.asked, state, bare, keys: [key] }; of.set(state, t); const list = texts.get(bare); if (list) list.push(t); else texts.set(bare, [t]); }
    return state;
  };
  // three.js forgets a text with the last object that used it, but only under the key of that object
  nodes.delete = function (this: N, thing: N) {
    const state = thing?.isRenderObject ? this.get(thing).nodeBuilderState : undefined, done = drop.call(this, thing), t = state && state.usedTimes === 0 ? of.get(state) : undefined;
    if (t) { for (const k of t.keys) this.nodeBuilderCache.delete(k); of.delete(state); const list = texts.get(t.bare); if (list) { list.splice(list.indexOf(t), 1); if (!list.length) texts.delete(t.bare); } }
    return done;
  };
}
