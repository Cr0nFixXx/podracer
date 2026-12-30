// ===== Rock kit (plan step 2B, 2026-12-26) =====
// The shapes of rockField.ts as geometry, and the field that draws them.
//
// Until now every sector of the land had its own object per rock shape. More shapes would have meant more draw calls, and those are what
// the frame time hangs on. Here ALL rocks of a family are one `RockField`: per shape and level of detail one instanced object, and every
// single rock moves from level to level by its own distance and size. Eight shapes in four levels are at most 32 draw calls for a whole
// world, however many stones lie in it.
import { MeshoptSimplifier } from 'three/examples/jsm/libs/meshopt_simplifier.module.js';
import * as THREE from 'three';
import { carve, FAMILY_SIZE, rockOf, type Carved, type Family } from './rockField';
import { rib, RIBS, spire } from './rockParts';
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
/** A surface carved in cells leaves the shape by about this much of a cell. A level ends where that is `OFF` of a pixel – measured in pixels of the
 *  real picture since 2026-12-30: 96 table mountains stood there with 37000 triangles each, far beyond what a screen can show (issue #33). */
const OFF_CELL = 0.12, OFF = 0.85;
/** What stands further out than the last carved level needs: the same corners in fewer triangles, twice, each this much coarser (in cells of the level before). */
const TAIL = [2.6, 2.6] as const;

/** The last carved level again with fewer triangles over the same corners, for the far distance: 1500 ribs of the hillsides were drawn with 2000 triangles
 *  each, most of them a few pixels high. `cell` = edge of its cells (0: a fortieth of its size). Needs `simplifierReady`. */
export const simplifierReady = MeshoptSimplifier.ready;
function withTail(levels: THREE.BufferGeometry[], cell: number): THREE.BufferGeometry[] {
  const g = levels[levels.length - 1], I = g.index!, P = g.attributes.position, pos = Float32Array.from({ length: P.count * 3 }, (_, i) => P.getComponent(Math.floor(i / 3), i % 3)); let from = Uint32Array.from(I.array.subarray(0, I.count)), e = cell || g.boundingSphere!.radius / 20;
  return [...levels, ...TAIL.map((k, t) => {
    e *= k; const [list] = MeshoptSimplifier.simplify(from, pos, 3, 60, e * OFF_CELL, ['ErrorAbsolute', 'Prune']); if (list.length >= 60) from = Uint32Array.from(list);
    const q = new THREE.BufferGeometry(); for (const [n, a] of Object.entries(g.attributes)) q.setAttribute(n, a as THREE.BufferAttribute); q.setIndex(new THREE.BufferAttribute(from, 1)); q.boundingSphere = g.boundingSphere; q.boundingBox = g.boundingBox; q.name = `${g.name}+${t + 1}`; return q;
  })];
}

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

/** worlds whose towers are modelled in Blender instead of carved here (tools/blender/fels.py) */
export const modelled = (theme: string) => theme === 'desert' || theme === 'mesa';
/** the spires are drawn taller and wider at the foot than the carved towers: the same footprint for the same size */
const SPIRE = 0.62, shrunk = (c: Carved): Carved => ({ ...c, pos: c.pos.map(v => v * SPIRE) });

const made = new Map<string, RockForm>(); let worlds: string[] = [];
const level = (quality: number) => Math.max(1, Math.min(3, Math.round(quality))) - 1, keyOf = (theme: string, family: Family, i: number, q: number) => `${theme}|${family}|${i}|${q}`;
const cellsOf = (family: Family, q: number) => [1, ...CELLS[family].next].map(k => CELLS[family].near[q] * k);
/** Shape `i` of a family in all its levels. Kept for the current and the last world: a restart carves nothing anew. */
export function rockForm(theme: string, family: Family, i: number, quality: number, ready?: Carved[]): RockForm {
  const q = level(quality), key = keyOf(theme, family, i, q), old = made.get(key); if (old) return old;
  if (!worlds.includes(theme)) { worlds = [...worlds.slice(-1), theme]; for (const k of made.keys()) if (!worlds.includes(k.split('|')[0])) made.delete(k); }
  let carved = ready ?? (family === 'tower' && modelled(theme) ? spire(i)?.map(shrunk) : undefined); if (!carved) { const rock = rockOf(theme, family, i); carved = cellsOf(family, q).map(c => carve(rock, c)); }
  const p = carved[0].pos, reach = new Float32Array(REACH_DIRS); let top = -1e9, low = 1e9, foot = 0;
  for (let k = 0; k < p.length; k += 3) {
    top = Math.max(top, p[k + 1]); low = Math.min(low, p[k + 1]); if (p[k + 1] > -0.05 && p[k + 1] < 0.25) foot = Math.max(foot, Math.hypot(p[k], p[k + 2]));
    for (let a = 0; a < REACH_DIRS; a++) { const w = a / REACH_DIRS * Math.PI * 2, r = p[k] * Math.cos(w) + p[k + 2] * Math.sin(w); if (r > reach[a]) reach[a] = r; }
  }
  const f: RockForm = { levels: withTail(carved.map((c, k) => rockGeometryOf(c, `${family}${i}.${k}`)), cellsOf(family, level(quality)).at(-1)!), top, low, foot, reach }; made.set(key, f); return f;
}
/** Carves the shapes a world needs in the workers while the main thread builds the land. What does not arrive is carved when it is asked for. */
export async function prepareRocks(theme: string, families: Family[], quality: number): Promise<void> {
  await simplifierReady;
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
function formOf(carved: Carved[], name: string): RockForm {
  const p = carved[0].pos, reach = new Float32Array(REACH_DIRS); let top = -1e9, low = 1e9; for (let k = 0; k < p.length; k += 3) { top = Math.max(top, p[k + 1]); low = Math.min(low, p[k + 1]); for (let a = 0; a < REACH_DIRS; a++) { const w = a / REACH_DIRS * Math.PI * 2, r = p[k] * Math.cos(w) + p[k + 2] * Math.sin(w); if (r > reach[a]) reach[a] = r; } }
  return { levels: withTail(carved.map((c, k) => rockGeometryOf(c, `${name}.${k}`)), 0), top, low, foot: 1, reach };
}
/** the ribs of the hillsides (outcrops.ts); they last as long as the page, like the shapes above */
let ribs: RockForm[] | null = null;
export function ribForms(): RockForm[] { if (ribs) return ribs; const all = Array.from({ length: RIBS }, (_, i) => rib(i)); return all.every(Boolean) ? (ribs = all.map((l, i) => formOf(l!, `Felsrippe${i}`))) : []; }
export const rockForms = (theme: string, family: Family, quality: number): RockForm[] => Array.from({ length: FAMILY_SIZE[family] }, (_, i) => rockForm(theme, family, i, quality));

// ---- drawing
export interface RockSpot {
  form: number; matrix: THREE.Matrix4;
  /** what a unit of the shape measures here, metres: decides at which distance a level is fine enough */ size: number;
  /** the ground it stands on as a plane (height at the origin, rise along x and z) and how high it lies against the stone, metres */ seat?: [number, number, number, number]; /** stands on the corner of a hill, where part of any foot hangs over: it may sink deeper (outcrops.ts) */ corner?: boolean;
}
interface Bin { mesh: THREE.InstancedMesh; seat: THREE.InstancedBufferAttribute; list: number[] }
/** Where a view looks, seen from above: the direction (unit length) and half of its opening (radians), margin included. Left out = all round. */
export interface Look { x: number; z: number; half: number }
export interface FieldOptions { name: string; /** beyond this distance per metre of size a rock is not drawn at all */ gone?: number; /** never drawn beyond this, metres */ view?: number; family: Family; quality: number }

export class RockField {
  readonly meshes: THREE.InstancedMesh[] = [];
  private readonly bins: Bin[][] = []; private readonly at0: Int8Array; private readonly slot: Int32Array; private readonly at: Float32Array; private readonly ends: number[]; private readonly eye = new THREE.Vector3(1e9, 0, 0); private lod = 0; private reach = 0; private look: Look | undefined; private fine = 0;
  private readonly tmp = new THREE.Matrix4();

  constructor(private readonly forms: RockForm[], private readonly spots: RockSpot[], mat: THREE.Material, group: THREE.Object3D, private readonly o: FieldOptions) {
    const n = spots.length, { near, next } = CELLS[o.family], cell = near[level(o.quality)];
    this.at0 = new Int8Array(n).fill(-1); this.slot = new Int32Array(n); this.at = new Float32Array(n * 4); const count = new Int32Array(forms.length);
    // (level k is drawn until the cells of level k + 1 are fine enough)
    const all = [...next]; for (const k of TAIL) all.push(all[all.length - 1] * k); this.ends = all.map(k => cell * k * OFF_CELL);
    spots.forEach((s, i) => { const e = s.matrix.elements; this.at.set([e[12], e[13] + s.size * forms[s.form].top * 0.4, e[14], s.size], i * 4); count[s.form]++; });
    forms.forEach((f, k) => this.bins.push(!count[k] ? [] : f.levels.map((g, l) => {
      // (its own shell round the shared arrays: the seats belong to this field)
      const shell = new THREE.BufferGeometry(); for (const [key, a] of Object.entries(g.attributes)) shell.setAttribute(key, a as THREE.BufferAttribute); shell.setIndex(g.index); shell.boundingSphere = g.boundingSphere; shell.name = g.name;
      const seat = new THREE.InstancedBufferAttribute(new Float32Array(count[k] * 4), 4); shell.setAttribute('aSeat', seat);
      const mesh = new THREE.InstancedMesh(shell, mat, count[k]); mesh.name = o.name; mesh.count = 0; mesh.visible = false; mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.userData.level = l; group.add(mesh); this.meshes.push(mesh); return { mesh, seat, list: [] };
    })));
  }

  private put(i: number, l: number) {
    const s = this.spots[i], b = this.bins[s.form][l], k = b.list.length; b.list.push(i); this.slot[i] = k; this.at0[i] = l; b.mesh.setMatrixAt(k, s.matrix); if (s.seat) b.seat.setXYZW(k, ...s.seat); this.touch(b, k);
  }
  private take(i: number) {
    const s = this.spots[i], b = this.bins[s.form][this.at0[i]], k = this.slot[i], last = b.list.pop()!; this.at0[i] = -1; b.mesh.count = b.list.length;
    if (last !== i) { b.list[k] = last; this.slot[last] = k; const q = this.spots[last]; b.mesh.setMatrixAt(k, q.matrix); if (q.seat) b.seat.setXYZW(k, ...q.seat); this.touch(b, k); }
    if (!b.list.length) b.mesh.visible = false;
  }
  private touch(b: Bin, k: number) { b.mesh.instanceMatrix.addUpdateRange(k * 16, 16); b.mesh.instanceMatrix.needsUpdate = true; b.seat.addUpdateRange(k * 4, 4); b.seat.needsUpdate = true; b.mesh.count = b.list.length; b.mesh.visible = true; }

  /** `lod2` = square of the setting "LOD-Distanz", `shadows` = how far away scenery throws shadows, metres. With a `look` the rocks beside and behind
   *  the view are left out, except those near enough to throw a shadow into it: 12 of 20 million triangles were rocks nobody saw (2026-12-30, issue #33). */
  update(eye: THREE.Vector3, lod2: number, shadows: number, look?: Look, pixel = 0.00107) {
    const turned = !!look !== !!this.look || (!!look && !!this.look && (look.x * this.look.x + look.z * this.look.z < 0.9994 || Math.abs(look.half - this.look.half) > 0.02));
    if (lod2 === this.lod && shadows === this.reach && pixel === this.fine && !turned && eye.distanceToSquared(this.eye) < 9) return;
    const jump = lod2 !== this.lod || pixel !== this.fine || eye.distanceToSquared(this.eye) > 1e4; this.eye.copy(eye); this.lod = lod2; this.fine = pixel; const wide = Math.sqrt(lod2); this.look = look ? { ...look } : undefined;
    const cs = look ? Math.cos(look.half) : -1, sn = look ? Math.sin(look.half) : 0, all = !look || look.half > 1.5;
    // (above 1 the setting only halves the error that nobody sees any more: its square root)
    const f = (lod2 > 1 ? Math.sqrt(Math.sqrt(lod2)) : Math.sqrt(lod2)) / (pixel * OFF), { ends, at, at0, o } = this, view = o.view ?? 1e9, gone = o.gone ?? 1e9;
    for (let i = 0, n = this.spots.length; i < n; i++) {
      const dx = at[i * 4] - eye.x, dy = at[i * 4 + 1] - eye.y, dz = at[i * 4 + 2] - eye.z, size = at[i * 4 + 3], d = Math.max(0, Math.sqrt(dx * dx + dy * dy + dz * dz) - size), was = at0[i], k = d / (size * f), far = d / (size * wide); let l = -1;
      if (d < view * (was < 0 ? 0.97 : 1) && far < gone * (was < 0 ? 0.97 : 1)) { l = 0; while (l < ends.length && k > ends[l]) l++; if (!jump && was >= 0 && l === was - 1 && k > ends[l] * 0.92) l = was; } // (it comes back a little nearer than it left: no flicker at the border)
      // (beside the cone: the way to its edge is longer than the rock reaches)
      if (l >= 0 && !all && d > shadows + 4 * size) { const front = dx * look!.x + dz * look!.z, side = Math.abs(dx * look!.z - dz * look!.x); if (side * cs - front * sn > size * 2 + (was < 0 ? 0 : 12)) l = -1; }
      if (l === was) continue; if (was >= 0) this.take(i); if (l >= 0) this.put(i, l);
    }
    if (shadows !== this.reach || jump) { this.reach = shadows; for (const b of this.bins) b.forEach((q, l) => { q.mesh.castShadow = l === 0 || (l < 3 && o.family !== 'table'); }); }
  }
  /** how many rocks are in which level */ counts() { return this.bins.reduce((s, b) => { b.forEach((q, l) => { s[l] = (s[l] ?? 0) + q.list.length; }); return s; }, [] as number[]); }
  get total() { return this.spots.length; }
  matrixOf(i: number) { return this.tmp.copy(this.spots[i].matrix); }
  dispose() { for (const m of this.meshes) { m.removeFromParent(); m.dispose(); m.geometry.dispose(); } for (const f of this.forms) for (const g of f.levels) g.dispose(); }
}
