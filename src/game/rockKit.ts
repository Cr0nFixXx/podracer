// ===== Rock kit (plan step 2B, 2026-12-26) =====
// The shapes of rockField.ts as geometry, and the field that draws them.
//
// Until now every sector of the land had its own object per rock shape. More shapes would have meant more draw calls, and those are what
// the frame time hangs on. Here ALL rocks of a family are one `RockField`: per shape and level of detail one instanced object, and every
// single rock moves from level to level by its own distance and size. Eight shapes in four levels are at most 32 draw calls for a whole
// world, however many stones lie in it.
import * as THREE from 'three';
import { carve, FAMILY_SIZE, rockOf, type Carved, type Family } from './rockField';
import { CAST_FAR, CAST_NEAR, CAST_POD, type Sight } from './sight';
import { newTextureWorker } from './textures';

export interface RockForm {
  /** near … far; the last one is the picture on the horizon */ levels: THREE.BufferGeometry[];
  /** highest and lowest point, reach of the foot at the ground */ top: number; low: number; foot: number;
  /** how far it reaches from its axis in 48 horizontal directions */ reach: Float32Array;
}
export const REACH_DIRS = 48;
/** edge of a cell of the nearest level at geometry setting 1, 2, 3 and how much coarser each further level is */
const CELLS: Record<Family, { near: [number, number, number]; next: number[] }> = {
  tower: { near: [0.12, 0.075, 0.052], next: [2, 4.2, 8] }, stone: { near: [0.22, 0.125, 0.085], next: [2, 3.8] }, table: { near: [0.055, 0.036, 0.025], next: [2, 4.2, 8] }, shelf: { near: [0.17, 0.11, 0.075], next: [2, 4] },
};
/** A level ends where one of its cells is this many metres per metre of distance: about three pixels at 1080 lines. */
const FINE = 0.0034;

export function rockGeometryOf(c: Carved, name: string): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry(), n = c.pos.length / 3, uv = new Float32Array(n * 2), col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const x = Math.abs(c.nor[i * 3]), y = Math.abs(c.nor[i * 3 + 1]), z = Math.abs(c.nor[i * 3 + 2]);
    uv[i * 2] = (x > y && x > z ? c.pos[i * 3 + 2] : c.pos[i * 3]) * 0.63; uv[i * 2 + 1] = (y > x && y > z ? c.pos[i * 3 + 2] : c.pos[i * 3 + 1]) * 0.63;
    col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = 0.34 + 0.66 * c.open[i]; // (cracks and the underside of beds are dark in every light)
  }
  g.setAttribute('position', new THREE.BufferAttribute(c.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(c.nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(new THREE.BufferAttribute(n < 65536 ? new Uint16Array(c.idx) : c.idx, 1)); g.name = name; g.computeBoundingSphere(); g.computeBoundingBox(); return g;
}

const made = new Map<string, RockForm>(); let worlds: string[] = [];
const level = (quality: number) => Math.max(1, Math.min(3, Math.round(quality))) - 1, keyOf = (theme: string, family: Family, i: number, q: number) => `${theme}|${family}|${i}|${q}`;
const cellsOf = (family: Family, q: number) => [1, ...CELLS[family].next].map(k => CELLS[family].near[q] * k);
/** Shape `i` of a family in all its levels. Kept for the current and the last world: a restart carves nothing anew. */
export function rockForm(theme: string, family: Family, i: number, quality: number, ready?: Carved[]): RockForm {
  const q = level(quality), key = keyOf(theme, family, i, q), old = made.get(key); if (old) return old;
  if (!worlds.includes(theme)) { worlds = [...worlds.slice(-1), theme]; for (const k of made.keys()) if (!worlds.includes(k.split('|')[0])) made.delete(k); }
  let carved = ready; if (!carved) { const rock = rockOf(theme, family, i); carved = cellsOf(family, q).map(c => carve(rock, c)); }
  const p = carved[0].pos, reach = new Float32Array(REACH_DIRS); let top = -1e9, low = 1e9, foot = 0;
  for (let k = 0; k < p.length; k += 3) {
    top = Math.max(top, p[k + 1]); low = Math.min(low, p[k + 1]); if (p[k + 1] > -0.05 && p[k + 1] < 0.25) foot = Math.max(foot, Math.hypot(p[k], p[k + 2]));
    for (let a = 0; a < REACH_DIRS; a++) { const w = a / REACH_DIRS * Math.PI * 2, r = p[k] * Math.cos(w) + p[k + 2] * Math.sin(w); if (r > reach[a]) reach[a] = r; }
  }
  const f: RockForm = { levels: carved.map((c, k) => rockGeometryOf(c, `${family}${i}.${k}`)), top, low, foot, reach }; made.set(key, f); return f;
}
/** Carves the shapes a world needs in the workers while the main thread builds the land. What does not arrive is carved when it is asked for. */
export async function prepareRocks(theme: string, families: Family[], quality: number): Promise<void> {
  const q = level(quality), jobs = families.flatMap(f => Array.from({ length: FAMILY_SIZE[f] }, (_, i) => ({ theme, family: f, i, cells: cellsOf(f, q) }))).filter(j => !made.has(keyOf(theme, j.family, j.i, q))); if (!jobs.length) return;
  jobs.sort((a, b) => (a.family === 'stone' ? 1 : 0) - (b.family === 'stone' ? 1 : 0)); // (the dear ones first)
  const n = Math.min(jobs.length, 6, Math.max(1, (globalThis.navigator?.hardwareConcurrency ?? 4) - 2));
  await Promise.all(Array.from({ length: n }, () => new Promise<void>(done => {
    const w = newTextureWorker(); if (!w) { done(); return; }
    const stop = () => { w.terminate(); done(); }; let now: (typeof jobs)[number] | undefined;
    const next = () => { now = jobs.shift(); if (now) w.postMessage({ id: 0, rock: now }); else stop(); };
    w.onmessage = (e: MessageEvent<{ carved?: Carved[] }>) => { if (now && e.data.carved) rockForm(theme, now.family, now.i, quality, e.data.carved); next(); }; w.onerror = stop; next();
  })));
}
export const rockForms = (theme: string, family: Family, quality: number): RockForm[] => Array.from({ length: FAMILY_SIZE[family] }, (_, i) => rockForm(theme, family, i, quality));

// ---- drawing
export interface RockSpot {
  form: number; matrix: THREE.Matrix4;
  /** what a unit of the shape measures here, metres: decides at which distance a level is fine enough */ size: number;
  /** the ground it stands on as a plane (height at the origin, rise along x and z) and how high it lies against the stone, metres */ seat?: [number, number, number, number];
}
interface Bin { mesh: THREE.InstancedMesh; seat: THREE.InstancedBufferAttribute; list: number[] }
export interface FieldOptions { name: string; /** beyond this distance per metre of size a rock is not drawn at all */ gone?: number; /** never drawn beyond this, metres */ view?: number; family: Family; quality: number }

/** One set of instanced objects, one per shape and level, and which rock sits in which of them. */
class RockSet {
  readonly bins: Bin[][] = []; readonly meshes: THREE.InstancedMesh[] = []; private readonly at: Int8Array; private readonly slot: Int32Array;
  constructor(forms: RockForm[], private readonly spots: RockSpot[], count: Int32Array, mat: THREE.Material, group: THREE.Object3D, name: string, layer: number, private readonly levels: (l: number) => boolean) {
    this.at = new Int8Array(spots.length).fill(-1); this.slot = new Int32Array(spots.length);
    forms.forEach((f, k) => this.bins.push(!count[k] ? [] : f.levels.map((g, l) => {
      // (its own shell round the shared arrays: the seats belong to this set)
      const shell = new THREE.BufferGeometry(); for (const [key, a] of Object.entries(g.attributes)) shell.setAttribute(key, a as THREE.BufferAttribute); shell.setIndex(g.index); shell.boundingSphere = g.boundingSphere; shell.name = g.name;
      const n = levels(l) ? count[k] : 1, seat = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); shell.setAttribute('aSeat', seat);
      const mesh = new THREE.InstancedMesh(shell, mat, n); mesh.name = name; mesh.count = 0; mesh.visible = false; mesh.frustumCulled = false; mesh.receiveShadow = !layer; mesh.castShadow = !!layer; mesh.userData.level = l;
      if (layer) mesh.layers.set(layer); if (levels(l)) { group.add(mesh); this.meshes.push(mesh); } return { mesh, seat, list: [] };
    })));
  }
  /** the rock is drawn in this level from now on, -1 = not at all */
  move(i: number, l: number) {
    if (l >= 0 && !this.levels(l)) l = -1; const was = this.at[i]; if (l === was) return; if (was >= 0) this.take(i); if (l >= 0) this.put(i, l);
  }
  private put(i: number, l: number) {
    const s = this.spots[i], b = this.bins[s.form][l], k = b.list.length; b.list.push(i); this.slot[i] = k; this.at[i] = l; b.mesh.setMatrixAt(k, s.matrix); if (s.seat) b.seat.setXYZW(k, ...s.seat); this.touch(b, k);
  }
  private take(i: number) {
    const s = this.spots[i], b = this.bins[s.form][this.at[i]], k = this.slot[i], last = b.list.pop()!; this.at[i] = -1; b.mesh.count = b.list.length;
    if (last !== i) { b.list[k] = last; this.slot[last] = k; const q = this.spots[last]; b.mesh.setMatrixAt(k, q.matrix); if (q.seat) b.seat.setXYZW(k, ...q.seat); this.touch(b, k); }
    if (!b.list.length) b.mesh.visible = false;
  }
  private touch(b: Bin, k: number) {
    // (an object nobody draws never uploads: its ranges are put together before they pile up)
    const full = b.mesh.instanceMatrix.updateRanges.length > 40, n = b.list.length; b.mesh.count = n; b.mesh.visible = true;
    for (const [a, w] of [[b.mesh.instanceMatrix, 16], [b.seat, 4]] as const) { if (full) { a.clearUpdateRanges(); a.addUpdateRange(0, n * w); } else a.addUpdateRange(k * w, w); a.needsUpdate = true; }
  }
  clear() { for (let i = 0; i < this.spots.length; i++) this.move(i, -1); }
  dispose() { for (const m of this.meshes) m.removeFromParent(); for (const b of this.bins) for (const q of b) { q.mesh.dispose(); q.mesh.geometry.dispose(); } }
}

export class RockField {
  private readonly at0: Int8Array; private readonly at: Float32Array; private readonly ball: Float32Array; private readonly ends: number[]; private readonly eye = new THREE.Vector3(1e9, 0, 0); private lod = 0; private reach = 0;
  /** what the camera sees, what throws near the pod, into its own small box, into the far box (sight.ts) */ private readonly view: RockSet; private near: RockSet | null = null; private pod: RockSet | null = null; private far: RockSet | null = null;
  private readonly tmp = new THREE.Matrix4(); private sight: Sight | null = null; private readonly make: (layer: number) => RockSet;

  constructor(private readonly forms: RockForm[], private readonly spots: RockSpot[], mat: THREE.Material, group: THREE.Object3D, private readonly o: FieldOptions) {
    const n = spots.length, { near, next } = CELLS[o.family], cell = near[level(o.quality)];
    this.at0 = new Int8Array(n).fill(-1); this.at = new Float32Array(n * 4); this.ball = new Float32Array(n * 4); const count = new Int32Array(forms.length), c = new THREE.Vector3();
    // (level k is drawn until the cells of level k + 1 are fine enough)
    this.ends = next.map(k => cell * k / FINE);
    spots.forEach((s, i) => {
      const e = s.matrix.elements, g = forms[s.form].levels[0]; this.at.set([e[12], e[13] + s.size * forms[s.form].top * 0.4, e[14], s.size], i * 4); count[s.form]++;
      if (!g.boundingSphere) g.computeBoundingSphere(); c.copy(g.boundingSphere!.center).applyMatrix4(s.matrix); this.ball.set([c.x, c.y, c.z, g.boundingSphere!.radius * s.matrix.getMaxScaleOnAxis() * 1.03], i * 4);
    });
    this.make = layer => new RockSet(forms, spots, count, mat, group, o.name, layer, layer ? l => this.throws(l) : () => true); this.view = this.make(0);
  }
  /** a level that throws shadows */ private throws(l: number) { return l === 0 || (l < 3 && this.o.family !== 'table'); }
  /** near enough to be drawn at all (for the test) */ shownAt(i: number) { return this.at0[i] >= 0; }
  /** this rock throws a shadow at the distance it stands at (for the test) */ throwsAt(i: number) { return this.at0[i] >= 0 && this.throws(this.at0[i]); }
  /** the objects of the picture */ get meshes() { return this.view.meshes; }
  /** the objects that only throw shadows */ get casters() { return [...this.near?.meshes ?? [], ...this.pod?.meshes ?? [], ...this.far?.meshes ?? []]; }

  /** `lod2` = square of the setting "LOD-Distanz", `shadows` = how far away scenery throws shadows, metres */
  update(eye: THREE.Vector3, lod2: number, shadows: number) {
    if (lod2 === this.lod && shadows === this.reach && eye.distanceToSquared(this.eye) < 9) return;
    const jump = lod2 !== this.lod || eye.distanceToSquared(this.eye) > 1e4; this.eye.copy(eye); this.lod = lod2; this.reach = shadows;
    const f = Math.sqrt(lod2), { ends, at, at0, o } = this, view = o.view ?? 1e9, gone = o.gone ?? 1e9;
    for (let i = 0, n = this.spots.length; i < n; i++) {
      const dx = at[i * 4] - eye.x, dy = at[i * 4 + 1] - eye.y, dz = at[i * 4 + 2] - eye.z, size = at[i * 4 + 3], d = Math.max(0, Math.sqrt(dx * dx + dy * dy + dz * dz) - size), was = at0[i], k = d / (size * f); let l = -1;
      if (d < view * (was < 0 ? 0.97 : 1) && k < gone * (was < 0 ? 0.97 : 1)) { l = 0; while (l < ends.length && k > ends[l]) l++; if (!jump && was >= 0 && l === was - 1 && k > ends[l] * 0.92) l = was; } // (it comes back a little nearer than it left: no flicker at the border)
      if (l === was) continue; at0[i] = l; this.place(i);
    }
  }
  /** Right before a view is drawn: leaves out what neither the picture nor a shadow of it needs. */
  sift(sight: Sight) {
    const split = sight.boxed, first = !this.sight; this.sight = sight;
    if (split && !this.near) { this.near = this.make(CAST_NEAR); this.pod = this.make(CAST_POD); this.far = this.make(CAST_FAR); }
    if (first || split === this.view.meshes[0]?.castShadow) for (const m of this.view.meshes) m.castShadow = !split && this.throws(m.userData.level as number);
    if (!split) { this.near?.clear(); this.pod?.clear(); this.far?.clear(); }
    for (let i = 0, n = this.spots.length; i < n; i++) this.place(i);
  }
  private place(i: number) {
    const l = this.at0[i], s = this.sight, b = this.ball, x = b[i * 4], y = b[i * 4 + 1], z = b[i * 4 + 2], r = b[i * 4 + 3];
    // (without boxes of their own the shadows come from the objects of the picture, and then all of them have to stay)
    this.view.move(i, l >= 0 && (!s?.boxed || s.sees(x, z, r)) ? l : -1); if (!s?.boxed || !this.near || !this.pod || !this.far) return;
    this.near.move(i, l >= 0 && s.throwsNear(x, y, z, r) ? l : -1); this.pod.move(i, l >= 0 && s.throwsPod(x, y, z, r) ? l : -1); this.far.move(i, l >= 0 && s.throwsFar(x, y, z, r) ? l : -1);
  }
  /** how many rocks are in which level */ counts() { return this.view.bins.reduce((s, b) => { b.forEach((q, l) => { s[l] = (s[l] ?? 0) + q.list.length; }); return s; }, [] as number[]); }
  get total() { return this.spots.length; }
  matrixOf(i: number) { return this.tmp.copy(this.spots[i].matrix); }
  dispose() { for (const q of [this.view, this.near, this.pod, this.far]) q?.dispose(); for (const f of this.forms) for (const g of f.levels) g.dispose(); }
}
