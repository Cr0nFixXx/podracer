// ===== Rim, canyon walls and their foot, off the main thread (plan step 4C, 30.12.2026) =====
// 36 of the 97 s it took to load the Boonta-Kessel went into the rock beside the road, while the page did nothing else. All of it follows from the
// course alone, so a worker (landWorker.ts) builds the course a second time from its name, cuts the land and makes the rock while the main thread
// makes everything else. What comes back are finished meshes, one per stretch of some 300 m. Without a worker (old browser, a page opened as a
// file, an error) `rimWork` runs where it always did, with the very same result: `?landcheck` compares the two.
import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canyonWalls, isCut } from './canyon';
import { courseLand } from './courses';
import { onBaroonda } from './courses/baroonda';
import { builtUp } from './courses/tatooine';
import { THEMES, TRACKS } from './data';
import { landRim, type RimPerch, type RimStone } from './landRim';
import { lanesOf, pressLand } from './offRoad';
import { sealLand } from './landSeal';
import { landView } from './riverRun';
import { makeTerrainField, terrainCell, terrainLeafMaker, terrainLeaves, terrainMeshHeight, type TerrainField } from './terrain';
import { townGround } from './townGround';
import { buildTrack, type Sample, type TrackData } from './trackBuilder';
import { underRock } from './underRock';

export type Faces = Map<Sample, (Float32Array | undefined)[]>;
export interface RimWork { /** in the material of the land */ parts: THREE.BufferGeometry[]; /** in a material of their own, where the walls have one */ walls: THREE.BufferGeometry[]; stones: RimStone[]; perches: RimPerch[] }
export interface LandOrder { /** 4CE: the land itself instead of the rock beside the road */ what?: 'ground'; track: string; geometry: number; detail: number; drawDistance: number; /** the walls have a material of their own */ apart: boolean }

/** height of the road surface at a place */
export const roadTop = (field: Pick<TerrainField, 'nearest'>) => (x: number, z: number) => { const { s } = field.nearest(x, z); return s.y + s.ramp - ((x - s.x) * s.rx + (z - s.z) * s.rz) * s.bank; };
/** the land a course is built on, metres round its middle */
export const landExtent = (td: TrackData, drawDistance: number) => { const b = td.bounds, m = 2600 * drawDistance; return { cx: (b.minX + b.maxX) / 2, cz: (b.minZ + b.maxZ) / 2, W: b.maxX - b.minX + m * 2, D: b.maxZ - b.minZ + m * 2 }; };

/** One mesh per stretch of some 300 m: every single part would be drawn again in the pre-pass and in each step of the shadows. */
function bundled(list: THREE.BufferGeometry[]): THREE.BufferGeometry[] {
  const cells = new Map<string, THREE.BufferGeometry[]>(); for (const g of list) { const c = g.boundingSphere!.center, k = `${Math.round(c.x / 300)},${Math.round(c.z / 300)}`; const l = cells.get(k); if (l) l.push(g); else cells.set(k, [g]); }
  return [...cells.values()].map(l => { const g = l.length > 1 ? mergeGeometries(l)! : l[0]; if (l.length > 1) l.forEach(q => q.dispose()); g.computeBoundingSphere(); g.computeBoundingBox(); return g; });
}

/** `faces` gets the profile of every wall that stands at the road (canyon.ts). */
export function rimWork(td: TrackData, field: TerrainField, land: (x: number, z: number) => number, o: Pick<LandOrder, 'geometry' | 'detail' | 'apart'>, faces: Faces): RimWork {
  const walls: THREE.BufferGeometry[] = [], { geometry, detail } = o, { edgeDist, ceil } = field, road = roadTop(field);
  // (where the wall of a canyon stands close to the road it is the edge: no second row of rock in front of it)
  /** (2OA: no rim of rock between the road and the river, one is to see the water) */
  const banks = (s: Sample, side: number) => { if (!onBaroonda(td)) return false; const w = field.canyon?.place(s); return !!w && field.canyon!.fall[w[0]][side > 0 ? 1 : 0][w[1]] > 1.8; };
  const plan = field.canyon, built = builtUp(td), close = new Map<Sample, [boolean, boolean]>(); if (plan) td.paths.forEach((p, k) => p.samples.forEach((s, i) => close.set(s, [plan.foot[k][0][i] < 6, plan.foot[k][1][i] < 6])));
  const { parts, stones, perches } = landRim({ td, land, edgeDist, road, geometry, detail, skip: (s, side) => !!close.get(s)?.[side > 0 ? 1 : 0] || !!built?.(s, side) || banks(s, side), room: plan ? (s, side) => plan.footAt(s, side) + 2.5 : undefined });
  if (plan) {
    const w = canyonWalls({ td, plan, land, ceil, edgeDist, road, cell: terrainCell(geometry), geometry, detail, faces }), lanes = lanesOf(td);
    (o.apart ? walls : parts).push(...w.parts); stones.push(...w.stones); pressLand(parts, lanes); pressLand(walls, lanes);
    const seal = sealLand({ parts: o.apart ? [...parts, ...walls] : parts, land, edgeDist, ceil }); pressLand(seal, lanes); parts.push(...seal); // (after the seal: it closes every open edge down to the ground, and the brow over a portal is an open edge – a curtain of rock hung across the road)
    const town = townGround({ td, land, edgeDist, geometry }); pressLand(town, lanes); parts.push(...town, ...underRock({ td, land, edgeDist, geometry }));
  }
  return { parts: bundled(parts), walls: bundled(walls), stones, perches };
}

// ---- the way there and back: plain arrays, handed over instead of copied ----
interface PackedMesh { a: [name: string, list: Float32Array, size: number][]; i: Uint32Array | Uint16Array; s: [number, number, number, number]; b: number[] }
export interface PackedRim { parts: PackedMesh[]; walls: PackedMesh[]; stones: RimStone[]; perches: RimPerch[]; faces: [path: number, sample: number, side: number, face: Float32Array][] }
const pack = (g: THREE.BufferGeometry): PackedMesh => { const s = g.boundingSphere!, b = g.boundingBox!; return { a: Object.entries(g.attributes).map(([n, q]) => [n, q.array as Float32Array, q.itemSize]), i: g.index!.array as Uint32Array, s: [...s.center.toArray(), s.radius], b: [...b.min.toArray(), ...b.max.toArray()] }; };
const unpack = (m: PackedMesh): THREE.BufferGeometry => {
  const g = new THREE.BufferGeometry(); for (const [n, list, size] of m.a) g.setAttribute(n, new THREE.BufferAttribute(list, size)); g.setIndex(new THREE.BufferAttribute(m.i, 1));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(m.s[0], m.s[1], m.s[2]), m.s[3]); g.boundingBox = new THREE.Box3(new THREE.Vector3(m.b[0], m.b[1], m.b[2]), new THREE.Vector3(m.b[3], m.b[4], m.b[5])); return g;
};

/** In the worker: the course from its name, its land, the rock beside its roads. */
export function landOrder(o: LandOrder): PackedRim {
  const def = TRACKS.find(t => t.id === o.track); if (!def) throw new Error(`no course ${o.track}`);
  const td = landView(buildTrack(def)), field = courseLand(td, makeTerrainField(td, THEMES[def.theme], terrainCell(o.geometry))), land = terrainMeshHeight(field, landExtent(td, o.drawDistance), o.geometry), faces: Faces = new Map();
  const w = rimWork(td, field, land, o, faces), out: PackedRim['faces'] = [];
  for (const p of td.paths) p.samples.forEach((s, i) => faces.get(s)?.forEach((f, side) => { if (f) out.push([p.id, i, side, f]); }));
  return { parts: w.parts.map(pack), walls: w.walls.map(pack), stones: w.stones, perches: w.perches, faces: out };
}
/** In the worker: the land itself, square by square (4CE, 31.12.2026). It follows from the course and its land alone, the page only hangs it into the scene. */
export function groundOrder(o: LandOrder): PackedMesh[] {
  const def = TRACKS.find(t => t.id === o.track); if (!def) throw new Error(`no course ${o.track}`);
  const theme = THEMES[def.theme], td = landView(buildTrack(def)); return groundWork(courseLand(td, makeTerrainField(td, theme, terrainCell(o.geometry))), td, o, def.theme).map(pack);
}
/** the same work wherever it is done */
export function groundWork(field: TerrainField, td: TrackData, o: Pick<LandOrder, 'geometry' | 'drawDistance'>, theme: string): THREE.BufferGeometry[] {
  const make = terrainLeafMaker(field, THEMES[theme]); return terrainLeaves(field, o.geometry, landExtent(td, o.drawDistance)).map(([x, z, size]) => { const g = make(x, z, size); g.computeBoundingSphere(); g.computeBoundingBox(); return g; });
}
export const groundBuffers = (l: PackedMesh[]): Transferable[] => { const all = new Set<ArrayBufferLike>(); for (const m of l) { for (const [, q] of m.a) all.add(q.buffer); all.add(m.i.buffer); } return [...all] as ArrayBuffer[]; };
/** checksum of finished squares, for the comparison of worker and page */
export const groundSum = (l: THREE.BufferGeometry[]): string => { let h = 2166136261, n = 0; for (const g of l) { for (const q of Object.keys(g.attributes).sort()) { const a = g.attributes[q].array as Float32Array, v = new Uint32Array(a.buffer as ArrayBuffer, a.byteOffset, a.byteLength >> 2); for (let i = 0; i < v.length; i++) { h = Math.imul(h ^ v[i], 16777619); h ^= h >>> 13; } } for (let i = 0; i < g.index!.count; i++) h = Math.imul(h ^ g.index!.getX(i), 16777619); n += g.attributes.position.count; } return `${(h >>> 0).toString(16)} (${l.length} Felder, ${n} Punkte)`; };
export const buffersOf = (r: PackedRim): Transferable[] => { const all = new Set<ArrayBufferLike>(); for (const m of [...r.parts, ...r.walls]) { for (const [, l] of m.a) all.add(l.buffer); all.add(m.i.buffer); } for (const f of r.faces) all.add(f[3].buffer); return [...all] as ArrayBuffer[]; };

// ---- on the page ----
let factory: (() => Worker) | null = null, running: { key: string; job: Promise<PackedRim | null>; worker: Worker } | null = null;
export function setLandWorkerFactory(f: (() => Worker) | null) { factory = f; }
const keyOf = (o: LandOrder) => [o.track, o.geometry, o.detail, o.drawDistance, o.apart].join('|');
/** for the loading report: milliseconds the worker took, and how long the page still had to wait for it (−1: no worker) */
export const landStats = { worker: -1, waited: -1 };

/** courses whose roads run between rims and walls of rock (everything else keeps its rows of single stones) */
export const hasRim = (track: string) => { const t = TRACKS.find(q => q.id === track)?.theme; return isCut(track) || t === 'desert' || t === 'mesa'; };
/** walls in a material of their own: the courses under snow (`cold` in world.ts). `core`: the materials of the next chain */
export const wallsApart = (track: string, core: boolean) => { const t = TRACKS.find(q => q.id === track)?.theme; return core && ((t === 'ice' && isCut(track)) || t === 'crystal'); };
/** Checksums of a piece of work, for the comparison of worker and page: meshes, stones, wall profiles. The profiles are added up one by one, the order they come in means nothing. */
export function rimSum(w: RimWork, faces: Faces): string {
  const from = (h: number, a: ArrayBufferView) => { const v = new Uint32Array(a.buffer as ArrayBuffer, a.byteOffset, a.byteLength >> 2); for (let i = 0; i < v.length; i++) { h = Math.imul(h ^ v[i], 16777619); h ^= h >>> 13; } return h; }, show = (h: number) => (h >>> 0).toString(16);
  let m = 2166136261, n = 0, f = 0, k = 0; const all = [...w.parts, ...w.walls];
  for (const g of all) { for (const q of Object.keys(g.attributes).sort()) m = from(m, g.attributes[q].array as Float32Array); m = from(m, Uint32Array.from(g.index!.array)); m = from(m, Float64Array.of(g.boundingSphere!.radius, ...g.boundingBox!.min.toArray(), ...g.boundingBox!.max.toArray())); n += g.attributes.position.count; }
  for (const [s, both] of faces) both.forEach((l, side) => { if (l) { f = (f + from(from(2166136261, Float64Array.of(s.x, s.y, s.z, side)), l)) | 0; k++; } });
  return `Netze ${show(m)} (${w.parts.length}+${w.walls.length}, ${n} Punkte) · Steine ${show(from(2166136261, Float64Array.from([...w.stones, ...w.perches].flatMap(s => [s.x, s.y, s.z, s.r]))))} (${w.stones.length}) · Profile ${show(f)} (${k})`;
}

/** Starts the work as soon as the course is known. A second order for the same land changes nothing, one for another land ends the first. */
export function orderLand(o: LandOrder): void {
  const key = keyOf(o); if (running?.key === key) return; running?.worker.terminate(); running = null; landStats.worker = landStats.waited = -1; if (!factory || typeof Worker === 'undefined' || !hasRim(o.track)) return;
  try {
    const worker = factory(), job = new Promise<PackedRim | null>(done => {
      worker.onmessage = (e: MessageEvent<{ rim?: PackedRim; ms?: number; error?: string }>) => { if (e.data.error) console.warn(`[land] Worker: ${e.data.error}`); landStats.worker = e.data.ms ?? -1; done(e.data.rim ?? null); worker.terminate(); };
      worker.onerror = e => { e.preventDefault?.(); done(null); worker.terminate(); };
    });
    worker.postMessage(o); running = { key, job, worker };
  } catch { running = null; }
}
// (the land has a worker of its own beside the one for the rock: both build course and field, side by side they are ready when the page needs them)
let ground: { key: string; job: Promise<PackedMesh[] | null>; worker: Worker } | null = null;
export const groundStats = { worker: -1, waited: -1 };
/** Starts the land of a course as soon as it is known, as `orderLand` does for the rock. */
export function orderGround(o: LandOrder): void {
  const key = keyOf(o); if (ground?.key === key) return; ground?.worker.terminate(); ground = null; groundStats.worker = groundStats.waited = -1; if (!factory || typeof Worker === 'undefined') return;
  try {
    const worker = factory(), job = new Promise<PackedMesh[] | null>(done => {
      worker.onmessage = (e: MessageEvent<{ ground?: PackedMesh[]; ms?: number; error?: string }>) => { if (e.data.error) console.warn(`[land] Worker: ${e.data.error}`); groundStats.worker = e.data.ms ?? -1; done(e.data.ground ?? null); worker.terminate(); };
      worker.onerror = e => { e.preventDefault?.(); done(null); worker.terminate(); };
    });
    worker.postMessage({ ...o, what: 'ground' }); ground = { key, job, worker };
  } catch { ground = null; }
}
/** The finished squares; null: the page has to make them. */
export async function takeGround(o: LandOrder): Promise<THREE.BufferGeometry[] | null> {
  if (ground?.key !== keyOf(o)) return null; const t0 = performance.now(), r = await ground.job; ground = null; groundStats.waited = Math.round(performance.now() - t0); return r && r.map(unpack);
}
/** Meshes and profiles out of what the worker sent; `td` is the course of the page. */
export function unpackRim(r: PackedRim, td: TrackData, faces: Faces): RimWork {
  for (const [path, i, side, f] of r.faces) { const s = td.paths[path].samples[i], both = faces.get(s) ?? [undefined, undefined]; both[side] = f; faces.set(s, both); }
  return { parts: r.parts.map(unpack), walls: r.walls.map(unpack), stones: r.stones, perches: r.perches };
}
/** What the worker made for this land; null: there is none, the page has to do it. */
export async function takeLand(o: LandOrder, td: TrackData, faces: Faces): Promise<RimWork | null> {
  if (running?.key !== keyOf(o)) return null; const t0 = performance.now(), r = await running.job; running = null; landStats.waited = Math.round(performance.now() - t0); return r && unpackRim(r, td, faces);
}
