// Sheets and flaps the player takes off or swaps (plan step 3ZH, issue 32). A choice travels as a short key behind the racer's id („brute~01200“: look, nose,
// middle, stern, flaps) and in `EngineSpec.trim`, so every cache of the pod modules keeps the variants apart by itself and the factory build stays as it is.
//   sheets: 0 Werk · 1 taken off · 2 bare titanium · 3 bare carbon · 4 full cover (`Bau.cover`, only racers in `COVERED`), for the nose, the middle and the stern of every engine
//   flaps:  0 Werk · 1 honeycomb grille · 2 swept gills · 3 scythe blades, modelled flat in Blender (klappen.py) and drawn over the flap they replace: its outline, length and curve
//           (drape.ts). Every design is cut in four sizes, the one whose proportions come closest to the flap is taken: nothing gets pulled out of shape (issue 53, 01.01.2027)
// Look only: collision shapes, driving values and the way of the rams do not change. Material-free, runs in the node audit.
import * as THREE from 'three';
import { ALLOY, flapCast, flapHinge, flapShell, forge, type Cell, type Klappe } from './forge';
import { drapePoint, outlineOf } from './forge/drape';
import type { MatKey } from './podKit';
import type { CellPlan } from './podCellShop';

export interface Trim { skin?: number; nose?: number; mid?: number; stern?: number; flaps?: number }
/** '' = everything as it left the factory. */
export function trimKey(k?: Trim) { const v = [k?.skin ?? 0, k?.nose ?? 0, k?.mid ?? 0, k?.stern ?? 0, k?.flaps ?? 0]; return v.some(Boolean) ? v.join('') : ''; }
export const withTrim = (id: string, key?: string) => (key ? `${id}~${key}` : id);
export const splitTrim = (id: string): [id: string, key: string] => { const i = id.indexOf('~'); return i < 0 ? [id, ''] : [id.slice(0, i), id.slice(i + 1)]; };

/** Place of a sheet that was taken off: angle, half width, rear and front end, inner radius at both of them. */
export type Gone = [at: number, half: number, z0: number, z1: number, r0: number, r1: number];
export interface Sheets { /** variant of the sheet at a place along the engine */ at: (z: number) => number; gone: Gone[] }

const FLAPS = ['', 'klappe_sieb', 'klappe_lamelle', 'klappe_kralle'];
/** Width and length of the four cuts (`ZUSCHNITT` in klappen.py). Their beam for the rams lies across 45 % of the length. */
export const SIZES = { breit: [2.2, 1.2], kurz: [1.3, 1.8], mitte: [1, 2.1], lang: [0.66, 2.7] } as const;
/** The cut that fits a flap: the least stretch of its pattern. */
export function cutFor(long: number, wide: number): keyof typeof SIZES { let best: keyof typeof SIZES = 'mitte', least = Infinity; for (const k of Object.keys(SIZES) as (keyof typeof SIZES)[]) { const off = Math.abs(Math.log(long / wide * SIZES[k][0] / SIZES[k][1])); if (off < least) { least = off; best = k; } } return best; }
const edge = (v: Klappe['z0'], a: number) => (typeof v === 'number' ? v : v(a));

/** The same place, the same way, another flap. Steering flaps and rudders stay. */
function swap(C: Cell, core: number, k: Klappe, v: number): Klappe {
  if (!v || k.drive || k.own) return k;
  const h = flapHinge(C, k), s = Math.sin(k.at), c = Math.cos(k.at), hinge: [number, number, number] = k.hinge ?? [s * h.r, c * h.r, h.z];
  const off = k.x ? k.x[0] : 0; // (a flat body carries its flaps side by side, their hinge line stays in the middle)
  // the flap as it left the factory, measured in the frame of its hinge: only its painted skin counts, knuckles and bolts stand out of it
  const own = k.cast ? flapCast(k, false, 40).filter(p => p.key.startsWith('hull')).map(p => p.geo) : [forge(40, () => flapShell(C, k, k.at, 40, 8))], over = outlineOf(own, k.dir); own.forEach(g => g.dispose());
  const span = over.r.map((r, i) => r - over.l[i]), cut = cutFor(over.long, span.reduce((a, b) => a + b, 0) / span.length), [KW, KL] = SIZES[cut];
  // the rams end in the beam across the middle of the pattern, wherever the curve takes it
  const eye = (x: number): [number, number, number] => { const m = Math.round(0.45 * 24), l = over.l[m], r = over.r[m], u = Math.max(-0.8, Math.min(0.8, (2 * x - l - r) / (r - l))), p = drapePoint(over, u * KW / 2, -0.128, -0.45 * KL, KW, KL); return [p[0] + off, p[1], p[2]]; };
  const struts = k.struts?.map(([foot, e]) => [foot, eye(e[0])] as [[number, number, number], [number, number, number]])
    ?? k.rams.map((x): [[number, number, number], [number, number, number]] => { const y = k.x ? core : Math.sqrt(Math.max(0.01, core * core - x * x)); return [[(x + off) * c + y * s, y * c - (x + off) * s, h.z + k.dir * k.foot], eye(x)]; });
  return { ...k, cast: [`${FLAPS[v]}_${cut}`, [1, 1, 1], 0, off], fit: { over, w: KW, l: KL }, hinge, struts, bar: k.bar ?? 0.03 };
}
/** The cell of a racer with other sheets and flaps. */
export function fitTrim(plan: CellPlan, key: string): CellPlan {
  const [, nose, mid, stern, flaps] = [...key].map(Number), brakes = plan.flaps.filter(k => !k.drive);
  const zF = Math.max(...brakes.map(k => edge(k.z1, k.at))), zR = Math.min(...brakes.map(k => edge(k.z0, k.at))), at = (z: number) => (z > zF ? nose : z < zR ? stern : mid);
  return {
    ...plan, flaps: plan.flaps.map(k => swap(plan.skin, plan.core, k, flaps)), plates: plan.plates?.filter(p => at(p.p[2]) !== 1), // (no sheet, no sign on it)
    paint: plan.paint || nose === 1 || stern === 1 ? { ...plan.paint, ...(nose === 1 ? { front: null } : {}), ...(stern === 1 ? { rear: null } : {}) } : undefined,
    ...(nose || mid || stern ? { sheets: { at, gone: [] } } : {}),
  };
}

/** Pieces of a geometry that hang together, by the places of their corners (1 mm). */
function islands(g: THREE.BufferGeometry, m?: THREE.Matrix4) {
  const P = g.attributes.position, I = g.index?.array, n = I ? I.length : P.count, own = new Int32Array(P.count), up: number[] = [], seen = new Map<number, number>(), v = new THREE.Vector3(), at = new Float32Array(P.count * 3);
  const root = (i: number) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i); if (m) v.applyMatrix4(m); v.toArray(at, i * 3);
    const key = (Math.round(v.x * 1000) + 16384) * 1073741824 + (Math.round(v.y * 1000) + 16384) * 32768 + Math.round(v.z * 1000) + 16384; let k = seen.get(key); if (k === undefined) { seen.set(key, k = up.length); up.push(k); } own[i] = k;
  }
  const id = (i: number) => own[I ? I[i] : i];
  for (let i = 0; i < n; i += 3) { const a = root(id(i)); up[root(id(i + 1))] = a; up[root(id(i + 2))] = a; }
  const out = new Map<number, { tris: number[]; box: THREE.Box3; r0: number; r1: number }>();
  for (let i = 0; i < n; i += 3) {
    const a = root(id(i)); let q = out.get(a); if (!q) out.set(a, q = { tris: [], box: new THREE.Box3(), r0: Infinity, r1: 0 }); q.tris.push(i);
    for (let j = 0; j < 3; j++) { const o = (I ? I[i + j] : i + j) * 3; v.fromArray(at, o); q.box.expandByPoint(v); const r = Math.hypot(v.x, v.y); q.r0 = Math.min(q.r0, r); q.r1 = Math.max(q.r1, r); }
  }
  return { list: [...out.values()], at, I };
}
/** A geometry of some triangles of another one, with only the corners they need. */
function pick(g: THREE.BufferGeometry, tris: number[]) {
  const I = g.index?.array, to = new Map<number, number>(), from: number[] = [], idx: number[] = [];
  for (const t of tris) for (let j = 0; j < 3; j++) { const o = I ? I[t + j] : t + j; let k = to.get(o); if (k === undefined) { to.set(o, k = from.length); from.push(o); } idx.push(k); }
  const out = new THREE.BufferGeometry();
  for (const [name, a] of Object.entries(g.attributes)) { const w = a.itemSize, src = a.array, arr = new (src.constructor as Float32ArrayConstructor)(from.length * w); from.forEach((o, i) => { for (let c = 0; c < w; c++) arr[i * w + c] = src[o * w + c]; }); out.setAttribute(name, new THREE.BufferAttribute(arr, w, a.normalized)); }
  out.setIndex(idx); return out;
}
export interface Cut { geo: THREE.BufferGeometry; /** other material than paint */ key?: MatKey; alloy?: number }
/** Sorts the painted sheets of one body by their place. A ring that closes round the engine carries the mouth or the frames: it is stripped of its paint, never taken off. */
export function cutSheets(g: THREE.BufferGeometry, m: THREE.Matrix4 | undefined, S: Sheets): Cut[] {
  const { list, at, I } = islands(g, m), keep: number[] = [], titan: number[] = [], carbon: number[] = [], raw: number[] = [];
  for (const q of list) {
    const v = S.at((q.box.min.z + q.box.max.z) / 2), R = q.r1 * 0.4, ring = q.box.min.x < -R && q.box.max.x > R && q.box.min.y < -R && q.box.max.y > R, into = v === 0 || v === 4 ? keep : v === 2 ? titan : v === 3 ? carbon : ring ? raw : null;
    if (into) { for (const t of q.tris) into.push(t); continue; }
    const mid = Math.atan2(q.box.min.x + q.box.max.x, q.box.min.y + q.box.max.y); let half = 0, back = Infinity, front = Infinity; const long = q.box.max.z - q.box.min.z;
    for (const t of q.tris) for (let j = 0; j < 3; j++) { const o = (I ? I[t + j] : t + j) * 3; let d = Math.atan2(at[o], at[o + 1]) - mid; d = Math.abs(Math.atan2(Math.sin(d), Math.cos(d))); if (d > half) half = d;
      const u = (at[o + 2] - q.box.min.z) / long, r = Math.hypot(at[o], at[o + 1]); if (u < 0.25) back = Math.min(back, r); if (u > 0.75) front = Math.min(front, r); }
    S.gone.push([mid, half, q.box.min.z, q.box.max.z, Math.min(back, q.r1), Math.min(front, q.r1)]);
  }
  if (keep.length * 3 === (I ? I.length : g.attributes.position.count)) return [{ geo: g }];
  const out: Cut[] = []; if (keep.length) out.push({ geo: pick(g, keep) });
  if (titan.length) out.push({ geo: pick(g, titan), key: 'steel', alloy: ALLOY.titan }); if (raw.length) out.push({ geo: pick(g, raw), key: 'steel', alloy: ALLOY.graphite }); if (carbon.length) out.push({ geo: pick(g, carbon), key: 'carbon' });
  g.dispose(); return out;
}
/** Screws and lids leave with the sheet they sat in. */
export function looseScrews(g: THREE.BufferGeometry, m: THREE.Matrix4 | undefined, S: Sheets): THREE.BufferGeometry | null {
  if (!S.gone.length) return g; const { list, I } = islands(g, m), keep: number[] = [], c = new THREE.Vector3(), s = new THREE.Vector3();
  for (const q of list) {
    q.box.getSize(s); q.box.getCenter(c); const r = Math.hypot(c.x, c.y), a = Math.atan2(c.x, c.y);
    if (Math.max(s.x, s.y, s.z) < 0.09 && S.gone.some(([at, half, z0, z1, r0, r1]) => { const d = a - at; return c.z > z0 - 0.02 && c.z < z1 + 0.02 && r > Math.min(r0, r1) - 0.012 && Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) < half + 0.02; })) continue;
    for (const t of q.tris) keep.push(t);
  }
  if (keep.length * 3 === (I ? I.length : g.attributes.position.count)) return g; return keep.length ? pick(g, keep) : null;
}
/** What a sheet hid: ribs across, stringers along, a line and a loom between them. `line` lays a round bar through points (engine space). */
export function bones(gone: Gone[], fine: boolean, line: (key: MatKey, alloy: number, pts: THREE.Vector3[], r: number) => void) {
  gone.forEach(([at, half, z0, z1, r0, r1], n) => {
    const long = z1 - z0, wide = half * (r0 + r1); if (long < 0.16 || wide < 0.12) return; // (a strip or a pad had nothing under it)
    const P = (a: number, z: number, d: number) => { const r = r0 + (r1 - r0) * (z - z0) / long - d; return new THREE.Vector3(Math.sin(a) * r, Math.cos(a) * r, z); }, w = half * 0.96, across = Math.max(2, Math.round(long / (fine ? 0.21 : 0.34))), along = Math.max(2, Math.round(wide / (fine ? 0.19 : 0.32))), steps = Math.max(2, Math.ceil(wide / 0.13));
    for (let i = 0; i <= across; i++) { const z = z0 + 0.025 + (long - 0.05) * i / across, edge = i === 0 || i === across; line('steel', edge ? ALLOY.titan : ALLOY.graphite, Array.from({ length: steps + 1 }, (_, k) => P(at - w + 2 * w * k / steps, z, -0.008)), edge ? 0.017 : 0.013); }
    for (let i = 0; i <= along; i++) { const a = at - w + 2 * w * i / along, edge = i === 0 || i === along; line('steel', edge ? ALLOY.titan : ALLOY.own, [P(a, z0 + 0.02, -0.004), P(a, (z0 + z1) / 2, -0.004), P(a, z1 - 0.02, -0.004)], edge ? 0.015 : 0.010); }
    if (!fine || long < 0.4 || wide < 0.4) return; const s = n % 2 ? 1 : -1, q = (u: number, v: number, d = -0.018) => P(at + s * w * u, z0 + long * v, d);
    line('copper', ALLOY.brass, [q(-0.72, 0.04), q(-0.70, 0.42), q(-0.18, 0.58), q(-0.16, 0.96)], 0.013); line('copper', ALLOY.own, [q(-0.62, 0.04), q(-0.60, 0.36), q(-0.08, 0.52), q(-0.06, 0.96)], 0.009); line('rubber', ALLOY.own, [q(0.76, 0.03), q(0.70, 0.30), q(0.34, 0.62), q(0.30, 0.97)], 0.017);
  });
}
