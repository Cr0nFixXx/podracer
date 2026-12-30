// ===== One of every kind before the start (plan step 4C, 30.12.2026) =====
// three.js writes the text of a shader when an object is drawn for the first time, and does so in the middle of the picture. What stands
// behind the first bend came into view during the race: 47 objects in one picture held it up for 369 ms at the river, two of them for 74 ms
// on the Boonta-Kessel, although the card had most of the programs already. For the pictures of the warm-up one object of every kind
// (material, vertex data, instances, shadow) is therefore shown, wherever it stands. The loading screen covers it.
import * as THREE from 'three/webgpu';

const kindOf = (m: THREE.Mesh, q: THREE.Material): string => {
  const g = m.geometry, im = m as THREE.InstancedMesh;
  return [q.id, m.receiveShadow, im.isInstancedMesh ? (im.instanceColor ? 2 : 1) : 0, !!(g as THREE.InstancedBufferGeometry).isInstancedBufferGeometry, !!g.index, ...Object.keys(g.attributes).sort().map(k => { const a = g.attributes[k] as THREE.BufferAttribute; return `${k}:${a.itemSize}${a.normalized ? 'n' : ''}${a.array?.constructor.name ?? ''}`; })].join('|');
};

/** Shows them; the function it returns puts everything back as it was. `all`: every single object. The Gegner need that: three.js writes the text of
 *  their hulls for each part anew, whatever the kind says, and those that start behind the player only came into the picture during the first lap. */
export function showEveryKind(root: THREE.Object3D, all = false): () => void {
  const seen = new Set<string>(), woken = new Set<THREE.Object3D>(), undo: (() => void)[] = [];
  root.traverse(o => {
    const m = o as THREE.Mesh; if (!m.isMesh || !m.geometry?.attributes?.position) return; let first = false;
    for (const q of Array.isArray(m.material) ? m.material : [m.material]) { if (!q) continue; const k = kindOf(m, q); if (all || !seen.has(k)) { seen.add(k); first = true; } } if (!first) return;
    const { frustumCulled, castShadow } = m; let hidden = false; m.frustumCulled = false;
    for (let p: THREE.Object3D | null = m; p; p = p.parent) { if (woken.has(p)) hidden = true; else if (!p.visible) { const q = p; woken.add(q); hidden = q.visible = true; undo.push(() => { q.visible = false; }); } }
    if (hidden && m.receiveShadow) m.castShadow = true; // (sectors out of reach have it switched off, sectorView.ts)
    undo.push(() => { m.frustumCulled = frustumCulled; m.castShadow = castShadow; });
  });
  return () => { for (const f of undo.reverse()) f(); };
}
