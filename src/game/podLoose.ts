// A Bruchteil does not vanish from one picture to the next (plan step 3G). A few points of health before it breaks off its bolts give way:
// the panel lifts at its rear edge, beats in the airstream and shows the machinery below it, until podDamage.ts lets it go. Looks only.
import * as THREE from 'three/webgpu';
import type { BreakShow } from './podAssembly';
import type { Bruchteil } from './podDamage';

/** So many points of health above its step a part starts to come loose. */
export const LOOSE_FROM = 9;
/** 0 = tight … 1 = about to go, from the health (0..100) of the side it belongs to. A lost part is not loose. */
export const looseness = (hp: number, step: number, lost: boolean) => (lost ? 0 : THREE.MathUtils.clamp((step + LOOSE_FROM - hp) / LOOSE_FROM, 0, 1));

interface Flap { groups: { g: THREE.Group; home: THREE.Vector3 }[]; axis: THREE.Vector3; out: THREE.Vector3; undo: (() => void)[] }

/** Index runs [start, count] of a merged mesh as one mesh of its own. It shares the vertices, so dents of the hull show on it too. */
function cutOut(m: THREE.Mesh, full: ArrayLike<number>, runs: readonly [number, number][]) {
  const g = new THREE.BufferGeometry(), src = m.geometry;
  for (const [k, a] of Object.entries(src.attributes)) g.setAttribute(k, a);
  if (src.morphAttributes.position) { g.morphAttributes = src.morphAttributes; g.morphTargetsRelative = src.morphTargetsRelative; }
  const idx = new Uint32Array(runs.reduce((n, r) => n + r[1], 0)), used = new Set<number>(); let w = 0; for (const [start, count] of runs) for (let i = 0; i < count; i++) used.add(idx[w++] = full[start + i]);
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  // (a dent recalculates the normals from the triangles that are drawn. Those of the panel are missing then, so it keeps its own)
  const n = src.attributes.normal as THREE.BufferAttribute, own = n.clone(); g.setAttribute('normal', own);
  const undo = () => { for (const i of used) n.setXYZ(i, own.getX(i), own.getY(i), own.getZ(i)); n.needsUpdate = true; g.setIndex(null); for (const k of Object.keys(g.attributes)) if (k !== 'normal') g.deleteAttribute(k); g.dispose(); };
  const copy = new THREE.Mesh(g, m.material); copy.userData = m.userData; copy.castShadow = m.castShadow; copy.receiveShadow = m.receiveShadow; copy.layers.mask = m.layers.mask; if (m.morphTargetInfluences) copy.morphTargetInfluences = m.morphTargetInfluences;
  const box = new THREE.Box3(), p = src.attributes.position, v = new THREE.Vector3(); for (const i of used) box.expandByPoint(v.fromBufferAttribute(p, i));
  return { copy, box, undo };
}

export class LooseParts {
  private readonly on = new Map<string, Flap>(); private readonly q = new THREE.Quaternion(); private wasL = 100; private wasR = 100;
  /** bit i = part i came loose and was patched up in flight: clamps hold it (podWounds.ts) until it goes, comes loose again or the pod is replaced */ held = 0;
  /** `mesh(where, key)` = the merged mesh of a bucket and its untouched index, `hide` cuts a part out of it, `middle` = axis of the engine or cockpit next to a point */
  constructor(private readonly parts: readonly Bruchteil[], private readonly breaks: Map<string, BreakShow>, private readonly mesh: (where: 'cockpit' | number, key: string) => { m: THREE.Mesh; full: ArrayLike<number> } | undefined,
    private readonly hide: (id: string, off: boolean) => void, private readonly middle: (at: THREE.Vector3) => THREE.Vector3, /** so many at a time (each one costs draws) */ private readonly most = 99) {}
  get active() { return this.on.size; }

  /** `hpL`, `hpR` in 0..100, `mask` = parts already gone, `speed` in m/s */
  step(t: number, hpL: number, hpR: number, mask: number, speed: number) {
    if (hpL - this.wasL > 25 || hpR - this.wasR > 25) this.held = 0; this.wasL = hpL; this.wasR = hpR; // (a repair is slow, only a new pod is whole at once)
    this.held &= ~mask;
    for (let i = 0; i < this.parts.length; i++) {
      const part = this.parts[i], lost = !!((mask >> i) & 1), hp = part.side < 0 ? hpL : part.side > 0 ? hpR : Math.min(hpL, hpR), k = looseness(hp, part.step, lost); let f = this.on.get(part.id);
      if (k < 0.03) { if (f) { this.tighten(part.id, lost); if (!lost && hp < 99) this.held |= 1 << i; } continue; }
      if (!f) { if (this.on.size >= this.most) continue; const made = this.loosen(part.id); if (!made) continue; f = made; this.held &= ~(1 << i); }
      const wind = Math.min(1, speed / 90), ph = i * 2.1, beat = Math.sin(t * 13.7 + ph) * Math.sin(t * 7.9 + ph * 1.7), jolt = Math.sin(t * 41 + ph) * 0.18;
      const angle = k * (0.03 + wind * (0.075 + 0.07 * beat + 0.03 * jolt)); this.q.setFromAxisAngle(f.axis, angle);
      for (const { g, home } of f.groups) { g.quaternion.copy(this.q); g.position.copy(home).addScaledVector(f.out, k * (0.012 + 0.02 * wind + 0.006 * jolt)); }
    }
  }

  private loosen(id: string) {
    const show = this.breaks.get(id); if (!show?.ranges.length) return null;
    // one mesh per material for the sheet and one for the add-on parts on it: every mesh costs a draw and a copy of the normals
    const sheets = new Map<string, { where: 'cockpit' | number; key: string; kit: boolean; runs: [number, number][] }>();
    for (const r of show.ranges) if (r.key !== 'glow' && r.key !== 'glass') { const k = `${r.where}|${r.key}|${r.kit ? 1 : 0}`, s = sheets.get(k); if (s) s.runs.push([r.start, r.count]); else sheets.set(k, { where: r.where, key: r.key, kit: !!r.kit, runs: [[r.start, r.count]] }); }
    const cuts = [...sheets.values()].flatMap(s => { const at = this.mesh(s.where, s.key); return at && at.m.parent ? [{ ...cutOut(at.m, at.full, s.runs), parent: at.m.parent, kit: s.kit }] : []; }); if (!cuts.length) return null;
    const box = new THREE.Box3(), own = cuts.filter(c => !c.kit); for (const c of own.length ? own : cuts) box.union(c.box); // (the sheet turns about its own front edge, whatever is bolted to it)
    // hinge: middle of its front edge; the airstream gets under the rear one
    const mid = this.middle(show.center), out = new THREE.Vector3(show.center.x - mid.x, show.center.y - mid.y, 0); if (out.length() < 0.05) out.set(0, 1, 0); out.normalize();
    const hinge = box.getCenter(new THREE.Vector3()).setZ(box.max.z), groups = new Map<THREE.Object3D, THREE.Group>();
    for (const c of cuts) {
      let g = groups.get(c.parent); if (!g) { g = new THREE.Group(); g.name = `lose-${id}`; c.parent.add(g); groups.set(c.parent, g); }
      c.copy.position.copy(hinge).negate(); g.add(c.copy);
    }
    this.hide(id, true);
    const f: Flap = { groups: [...groups.values()].map(g => ({ g, home: hinge.clone() })), axis: new THREE.Vector3(out.y, -out.x, 0), out, undo: cuts.map(c => c.undo) }; this.on.set(id, f); return f;
  }

  /** back into the hull (repaired), or gone for good */
  private tighten(id: string, lost: boolean) {
    const f = this.on.get(id); if (!f) return; this.on.delete(id);
    for (const { g } of f.groups) g.removeFromParent(); for (const u of f.undo) u(); this.hide(id, lost);
  }
  dispose() { for (const id of [...this.on.keys()]) this.tighten(id, false); }
}
