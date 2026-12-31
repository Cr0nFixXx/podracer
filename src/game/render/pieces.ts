// ===== A long wall in pieces (plan step 4B, 30.12.2026) =====
// The lining of all caves of a course was ONE mesh: 1.3 million triangles at the river, drawn into the picture, into the pre-pass, into the
// shadow box of 60 m and into the light of both lamps, however little of it was near. A mesh that is large and far-stretched is cut here
// into cells. Every piece keeps the vertices of the whole (same buffers on the card, not a vertex more) and has an index and bounds of its
// own, so three.js, the shadow boxes and render/behind.ts can leave out what nobody needs. The picture stays the same to the last triangle.
import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { trackTiles } from '../trackMesh';

/** From this many triangles and this extent (m) on a mesh is cut, into cells of at least this size (m). A piece holds this many triangles on
 *  average: every piece is a draw of its own, and the wide mesh of the mountains fell into 1,450 of them. */
export const CUT_FROM = 260_000, CUT_LENGTH = 160, CELL = 90, FILL = 40_000;

/** The triangles of `g` sorted by cells (middle of the triangle, seen from above). */
export function cutByCell(g: THREE.BufferGeometry, at: THREE.Matrix4, fill = FILL): THREE.BufferGeometry[] {
  const p = g.attributes.position, idx = g.index!, n = idx.count / 3, e = at.elements, cells = new Map<number, number[]>(), x = new Float32Array(p.count), z = new Float32Array(p.count), mx = new Float32Array(n), mz = new Float32Array(n); let cell = CELL;
  for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), c = p.getZ(i); x[i] = e[0] * a + e[4] * b + e[8] * c + e[12]; z[i] = e[2] * a + e[6] * b + e[10] * c + e[14]; }
  for (let t = 0; t < n; t++) { const a = idx.getX(t * 3), b = idx.getX(t * 3 + 1), c = idx.getX(t * 3 + 2); mx[t] = (x[a] + x[b] + x[c]) / 3; mz[t] = (z[a] + z[b] + z[c]) / 3; }
  const keyOf = (t: number) => Math.floor(mx[t] / cell) * 65536 + Math.floor(mz[t] / cell);
  for (const used = new Set<number>(); ; cell *= 1.4) { used.clear(); for (let t = 0; t < n; t++) used.add(keyOf(t)); if (used.size <= Math.max(1, n / fill)) break; }
  for (let t = 0; t < n; t++) { const key = keyOf(t), l = cells.get(key), a = idx.getX(t * 3), b = idx.getX(t * 3 + 1), c = idx.getX(t * 3 + 2); if (l) l.push(a, b, c); else cells.set(key, [a, b, c]); }
  return [...cells].sort((a, b) => a[0] - b[0]).map(([, l]) => {
    const q = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(g.attributes)) q.setAttribute(k, a); q.name = g.name; q.setIndex(new THREE.BufferAttribute(p.count < 65536 ? new Uint16Array(l) : new Uint32Array(l), 1));
    // (the bounds of its own triangles: three.js would take all vertices)
    const box = q.boundingBox = new THREE.Box3(), v = new THREE.Vector3(); for (const i of l) box.expandByPoint(v.fromBufferAttribute(p as THREE.BufferAttribute, i));
    const s = q.boundingSphere = new THREE.Sphere(box.getCenter(new THREE.Vector3())); let r = 0; for (const i of l) r = Math.max(r, s.center.distanceToSquared(v.fromBufferAttribute(p as THREE.BufferAttribute, i))); s.radius = Math.sqrt(r); return q;
  });
}

/** Cuts every large resting mesh below `root`. Returns the new geometries, to be disposed of with the world. */
export function cutLarge(root: THREE.Object3D): THREE.BufferGeometry[] {
  // (three.js throws dice for the name of every new object. They come from a row of their own here: a race with fixed dice, the test run and
  // the test page, stays the same race whether a wall is cut or not)
  const dice = Math.random; let seed = 20261230; Math.random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  try { return cut(root); } finally { Math.random = dice; }
}
function cut(root: THREE.Object3D): THREE.BufferGeometry[] {
  const large: THREE.Mesh[] = [], made: THREE.BufferGeometry[] = [], size = new THREE.Vector3(); root.updateMatrixWorld(true);
  root.traverse(o => {
    const m = o as THREE.Mesh, g = m.geometry; if (!m.isMesh || (m as THREE.InstancedMesh).isInstancedMesh || !g?.index || !m.frustumCulled || Array.isArray(m.material) || g.groups.length > 1 || m.children.length || Number.isFinite(g.drawRange.count) || g.index.count / 3 < CUT_FROM || (m.material as THREE.Material).userData?.world) return;
    if (!g.boundingBox) g.computeBoundingBox(); g.boundingBox!.clone().applyMatrix4(m.matrixWorld).getSize(size); if (Math.max(size.x, size.z) >= CUT_LENGTH) large.push(m);
  });
  for (const m of large) {
    const parts = cutByCell(m.geometry, m.matrixWorld), tile = trackTiles.get(m); if (parts.length < 2 || !m.parent) continue; made.push(...parts); if (tile) tile.cut = true; // (4BC: courseView.ts left out the ends of the old order, whole mountainsides were missing)
    parts.forEach((g, i) => { if (!i) { m.geometry = g; return; } const q = m.clone(false); q.geometry = g; m.parent!.add(q); });
  }
  return made;
}

/** Parts that stand side by side become one mesh per stretch of this length (m), up to this many triangles. */
export const GATHER = 140, GATHER_MOST = 90_000;
const trianglesOf = (g: THREE.BufferGeometry) => (g.index ? g.index.count : g.attributes.position.count) / 3;
const kindOf = (g: THREE.BufferGeometry) => Object.keys(g.attributes).sort().map(k => { const a = g.attributes[k]; return `${k}${a.itemSize}${a.normalized ? 'n' : ''}${a.array.constructor.name}`; }).join() + (g.index ? '|i' : '');
/** The opposite of `cutByCell` (4BD, 31.12.2026): a bridge was some fifty meshes of one material, each of them two draws per picture, 279 on
 *  the bridges of the moon alone. Neighbours with the same vertex data are put together; they stay short enough for render/behind.ts to leave
 *  out what a wall hides. Takes the parts over: use only what comes back, and only for what never moves. The dice of the race stay as they were:
 *  every mesh that is no longer made would have thrown them for its name. */
export function gather(parts: THREE.BufferGeometry[], cell = GATHER, most = GATHER_MOST): THREE.BufferGeometry[] { return together(() => parts, parts.length, cell, most); }
/** The same for copies of one small part (lamps along a path): one mesh per stretch, `at` = where each copy stands. */
export function gatherCopies(part: THREE.BufferGeometry, at: THREE.Matrix4[], cell = GATHER, most = GATHER_MOST): THREE.BufferGeometry[] { return together(() => at.map(m => part.clone().applyMatrix4(m)), at.length, cell, most); }
function together(take: () => THREE.BufferGeometry[], count: number, cell: number, most: number): THREE.BufferGeometry[] {
  const dice = Math.random; let seed = 20261231; Math.random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const out: THREE.BufferGeometry[] = [];
  try {
    const parts = take();
    const open = new Map<string, { list: THREE.BufferGeometry[]; n: number }>(), all: THREE.BufferGeometry[][] = [], c = new THREE.Vector3();
    for (const g of parts) {
      const n = trianglesOf(g); if (!n) { g.dispose(); continue; } if (!g.boundingBox) g.computeBoundingBox(); g.boundingBox!.getCenter(c);
      const key = `${kindOf(g)}|${Math.floor(c.x / cell)}|${Math.floor(c.z / cell)}`; let q = open.get(key); if (!q || q.n + n > most) { q = { list: [], n: 0 }; open.set(key, q); all.push(q.list); } q.list.push(g); q.n += n;
    }
    for (const list of all) { const one = list.length > 1 ? mergeGeometries(list) : null; if (!one) { out.push(...list); continue; } one.name = list[0].name; one.computeBoundingBox(); one.computeBoundingSphere(); for (const g of list) g.dispose(); out.push(one); }
  } finally { Math.random = dice; }
  for (let i = out.length; i < count; i++) THREE.MathUtils.generateUUID(); return out;
}
