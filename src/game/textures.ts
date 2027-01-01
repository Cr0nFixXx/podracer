import * as THREE from 'three';
import type { TexKind } from './data';
import { capillaryTile, crustTile } from './liquidDetail';
import { gritTile } from './roadBed';
import { impactSection, stampImpacts } from './impacts';
import { TileNoise, aeolianWave, frayed, blur, clamp01, computeTexture, finishTexture, joinRows, sstep, textureRows, type TexBytes, type TexRows } from './texCore';
import { readTiles, SURFACE_SIZE, texGet, texPut, textureFingerprint } from './texStore';
import { applyPhotoDetail, photoDetailSuffix, photosReady } from './photoTex';
import { BASE_SIZE, hasPbr, hqReady, packedPhotoKey, pbrBytes, photoJob, photoSize } from './pbrTex';

export interface TexSet {
  map: THREE.Texture;       // RGB = sRGB albedo (with baked multi-scale cavity AO), A = packed height
  normalMap: THREE.Texture; // RGB = dual-scale tangent normal, A = packed roughness
  rhMap: THREE.Texture;     // R = height, G = roughness, B = cavity (legacy / POM)
  emissiveMap?: THREE.Texture;
  /** set by `stackSets`: `map` and `normalMap` are arrays shared with other sets, this is the layer to read */ layer?: number;
}

function toTex(data: Uint8Array, size: number, srgb: boolean, aniso: number) {
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.anisotropy = aniso; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.needsUpdate = true;
  return t;
}

const cache = new Map<string, TexSet>();

const spans = new WeakMap<THREE.Texture, Map<number, [number, number]>>();
/** What the height channel of a set really uses: from its 2nd to its 98th hundredth. The photo sets of loose ground stay within a sixth of
 *  the range (2026-12-25: 0.39 … 0.56), so a relief meant to be 5 cm deep came out as 8 mm. Measured once per set. */
export function heightSpan(set: TexSet): [number, number] {
  const layer = set.layer ?? 0, known = spans.get(set.map) ?? new Map<number, [number, number]>(), old = known.get(layer); if (old) return old;
  const { data, width, height } = set.map.image as { data?: Uint8Array; width: number; height: number }, count = width * height, bins = new Uint32Array(256);
  let span: [number, number] = [0, 1];
  if (data && data.length >= (layer + 1) * count * 4) {
    const step = Math.max(1, Math.floor(count / 90000) | 1); let n = 0;
    for (let i = 0; i < count; i += step) { bins[data[(layer * count + i) * 4 + 3]]++; n++; }
    const at = (share: number) => { let s = 0; for (let b = 0; b < 256; b++) { s += bins[b]; if (s >= share * n) return b / 255; } return 1; };
    const lo = at(0.02), hi = at(0.98), half = Math.max(0.04, (hi - lo) / 2), mid = (lo + hi) / 2; span = [mid - half, mid + half]; // (an almost even set has no relief to dig up)
  }
  known.set(layer, span); spans.set(set.map, known); return span;
}

/** The arrays in use, for a change of the anisotropy in a running race, each with the way to put its bytes together once more. */
const stacks = new Map<THREE.DataArrayTexture, () => Uint8Array>();
/** Several sets as the layers of one colour and one relief array (plan step 1H). A material that reads four grounds binds two textures then
 *  instead of eight – WebGPU allows 16 per stage, and the lamps, the sun, the sky and the light between surfaces want theirs too.
 *  Sets of one size share an array, a glow keeps its own texture. The sets given stay as they are for whoever else reads them. */
export function stackSets(sets: TexSet[]): { sets: TexSet[]; dispose: () => void } {
  const size = (s: TexSet) => (s.map.image as { width: number }).width, made: THREE.DataArrayTexture[] = [], out: TexSet[] = [...sets];
  for (const n of new Set(sets.map(size))) {
    const at = sets.map((_, i) => i).filter(i => size(sets[i]) === n), own = [...new Set(at.map(i => sets[i].map))]; if (own.length < 2) continue;
    const stack = (key: 'map' | 'normalMap') => {
      const bytes = n * n * 4, first = sets[at[0]][key], from = own.map(m => sets.find(s => s.map === m)![key]), fill = () => { const data = new Uint8Array(bytes * own.length); from.forEach((q, k) => data.set((q.image as { data: Uint8Array }).data.subarray(0, bytes), k * bytes)); return data; };
      const t = new THREE.DataArrayTexture(fill(), n, n, own.length); t.name = `Lagen ${key === 'map' ? 'Farbe' : 'Relief'} ${n}`; t.format = THREE.RGBAFormat;
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
      t.anisotropy = first.anisotropy; t.colorSpace = first.colorSpace; t.needsUpdate = true; made.push(t); stacks.set(t, fill);
      // (4D) On the card the bytes of the array are of no more use here, the sets still have them: 32 MB at 1024², 128 MB at 2048². What the materials ask of them later is measured first
      t.onUpdate = () => { const im = t.image as { data: Uint8Array | null }; if (!im.data) return; if (key === 'map') own.forEach((_, layer) => heightSpan({ map: t, normalMap: t, rhMap: t, layer })); im.data = null; }; return t;
    };
    const map = stack('map'), normalMap = stack('normalMap');
    for (const i of at) out[i] = { ...sets[i], map, normalMap, layer: own.indexOf(sets[i].map) };
  }
  return { sets: out, dispose: () => { for (const t of made) { stacks.delete(t); t.dispose(); } } };
}
// Session 20: the cache keeps the sets of the current and the previous world only. Photo sets are 1024² × 2 textures each – without
// eviction every further world added ~100 MB (the software-rendering test sandbox ran out of memory on the third track).
let epoch = 0; const usedIn = new Map<string, number>();
const touch = (k: string) => { usedIn.set(k, epoch); };
/** Call once before the textures of a new world are requested. */
export function beginTextureEpoch() {
  epoch++; textureStats.photos = 0; // (counted over all textures of a world)
  for (const [k, e] of usedIn) {
    if (e >= epoch - 1) continue;
    const s = cache.get(k); if (s) { for (const t of [s.map, s.normalMap, s.rhMap, s.emissiveMap]) t?.dispose(); cache.delete(k); }
    usedIn.delete(k);
  }
}
const texKey = (kind: TexKind, palette: string[], size: number, seed: number, emissive?: string) => `${kind}|${palette.join(',')}|${size}|${seed}|${emissive ?? ''}${photoDetailSuffix(kind)}`;
function wrap(b: TexBytes, size: number, aniso: number): TexSet {
  const set: TexSet = { map: toTex(b.map, size, true, aniso), normalMap: toTex(b.nrm, size, false, aniso), rhMap: toTex(b.rh, b.rh.length === 4 ? 1 : size, false, aniso) }; // (photo sets carry a 1×1 rh – no material reads it)
  if (b.em) set.emissiveMap = toTex(b.em, size, true, aniso);
  return set;
}

/** Synchronous synthesis on the calling thread (cached per kind/palette/size/seed). */
export function generateTexture(kind: TexKind, palette: string[], size: number, seed: number, aniso = 8, emissiveColor?: string): TexSet {
  const key = texKey(kind, palette, size, seed, emissiveColor); touch(key);
  const c = cache.get(key); if (c) return c;
  const bytes = computeTexture(kind, palette, size, seed, emissiveColor);
  applyPhotoDetail(kind, size, bytes.map, bytes.nrm);
  const set = wrap(bytes, size, aniso);
  cache.set(key, set);
  return set;
}

// ---------- Session 13: parallel synthesis in Web Workers (cuts the dominant part of the loading time) ----------
export interface TexSpec { kind: TexKind; natural?: boolean; palette: string[]; size: number; seed: number; emissive?: string; /** Session 20: real PBR photo set (pbrTex.ts), graded to `palette`; the procedural `kind` is the fallback (node CI, `?nophoto`) */ photo?: string; grade?: number }
const specKey = (s: TexSpec) => hasPbr(s.photo) ? packedPhotoKey(s.photo!, s.size, s.palette, s.grade)!
  : texKey(s.kind, s.palette, s.size, s.seed, s.emissive) + (s.natural ? '|natural' : '');
let workerFactory: (() => Worker) | null = null;
/** The app registers an inlined worker (main.tsx); without a factory (test harness, node) everything runs synchronously. */
export function setTextureWorkerFactory(f: (() => Worker) | null) { workerFactory = f; }
/** one more of these workers for other work off the main thread (rockKit.ts), null where there are none */
export const newTextureWorker = (): Worker | null => hasTextureWorkers() ? workerFactory!() : null;
export const textureStats = { workers: 0, ms: 0, jobMs: [] as number[], cached: 0, photos: 0 };
let storeOn = false;
/** Persistent cache (IndexedDB). Off by default (harness, node); the app switches it on in main.tsx (`?nocache` disables). */
export function setTextureCacheEnabled(on: boolean) { storeOn = on; }
/** The cache key carries a hash of the synthesis code itself – any change to texCore.ts invalidates old entries automatically. */
let codeHash = '';
function storeKey(k: string) {
  codeHash ||= textureFingerprint(textureRows.toString(), finishTexture.toString(), TileNoise.toString(), blur.toString(), aeolianWave.toString(), frayed.toString());
  return codeHash + '|' + k;
}

/** Resolves when everything ordered so far lies with the workers. Orders are handed over in a later task, so whoever is about to keep the page busy for seconds waits for this first (4C). */
let handed: Promise<unknown> = Promise.resolve();
export const texturesOrdered = (): Promise<unknown> => handed;

/** Generates several texture sets at once: one job per worker, largest first; the main thread stays free meanwhile. */
const inflight = new Map<string, Promise<TexSet[]>>();
export const hasTextureWorkers = () => !!workerFactory && typeof Worker !== 'undefined';
/** Same request while it is still running (pre-warm during renderer init → buildWorld) shares one promise instead of starting twice. */
export function generateTextures(specs: TexSpec[], aniso: number): Promise<TexSet[]> {
  const id = specs.map(specKey).join(';') + '@' + aniso;
  let p = inflight.get(id);
  if (!p) { let give = () => { /* set below */ }; const given = new Promise<void>(ok => { give = ok; }); handed = Promise.all([handed, given]); p = runTextures(specs, aniso, give).finally(() => { give(); inflight.delete(id); }); inflight.set(id, p); }
  return p;
}
/** A large texture that is worked out, not photographed: its rows are shared out between `n` workers, one of them finishes it. null: that did not work. */
async function inBands(sp: TexSpec, n: number): Promise<TexBytes | null> {
  const ws: Worker[] = [], base = { id: 0, kind: sp.kind, palette: sp.palette, size: sp.size, seed: sp.seed, emissive: sp.emissive, natural: sp.natural }, t0 = performance.now();
  const ask = <T>(w: Worker, job: object, hand: Transferable[] = []) => new Promise<T>((ok, no) => { w.onmessage = e => ok(e.data as T); w.onerror = no; w.postMessage(job, hand); });
  try {
    for (let k = 0; k < n; k++) ws.push(workerFactory!());
    const rows = await Promise.all(ws.map((w, k) => ask<{ rows: TexRows }>(w, { ...base, band: [Math.round(sp.size * k / n), Math.round(sp.size * (k + 1) / n)] }))), whole = joinRows(rows.map(r => r.rows));
    const { map, nrm, rh, em } = await ask<TexBytes>(ws[0], { ...base, whole }, [whole.H.buffer, whole.R.buffer, whole.C.buffer, ...(whole.E ? [whole.E.buffer] : [])] as ArrayBuffer[]);
    textureStats.jobMs.push(Math.round(performance.now() - t0)); return em ? { map, nrm, rh, em } : { map, nrm, rh };
  } catch { return null; } finally { ws.forEach(w => w.terminate()); }
}
const BAND_FROM = 2048;

async function runTextures(specs: TexSpec[], aniso: number, given: () => void): Promise<TexSet[]> {
  await photosReady(); // the successfully loaded detail layers determine the final keys
  if (specs.some(s => s.size > BASE_SIZE && hasPbr(s.photo))) await hqReady(); // (nobody asks for the HQ class at lower settings)
  const t0 = performance.now();
  const keys = specs.map(specKey); keys.forEach(touch);
  const todo: number[] = []; const seen = new Set<string>();
  specs.forEach((_s, i) => { if (!cache.has(keys[i]) && !seen.has(keys[i])) { seen.add(keys[i]); todo.push(i); } });
  todo.sort((a, b) => specs[b].size - specs[a].size);
  textureStats.workers = 0; textureStats.jobMs = []; textureStats.cached = 0;
  const diskKey = (i: number) => hasPbr(specs[i].photo) ? keys[i] : storeKey(keys[i]);
  const fresh: [string, TexBytes][] = [];
  // Read packed photos before starting any JPEG decoding or colour grading.
  if (storeOn && todo.length) {
    const hit = await texGet(todo.map(diskKey));
    for (let q = todo.length - 1; q >= 0; q--) {
      const i = todo[q], b = hit.get(diskKey(i)), sp = specs[i];
      const photo = hasPbr(sp.photo), size = photo ? photoSize(sp.photo!, sp.size) : sp.size;
      if (!b || b.map.length !== size*size*4 || b.nrm.length !== b.map.length ||
          (b.em && b.em.length !== b.map.length) || (b.rh.length !== 4 && b.rh.length !== b.map.length)) continue;
      cache.set(keys[i], wrap(b, size, aniso));
      todo.splice(q, 1); textureStats.cached++;
    }
  }
  /** A photo set has arrived. Only the basis goes to the disk: a HQ set is 34 MB there and 1 MB as a picture, which the browser keeps anyway. */
  const photographed = (i: number, b: TexBytes) => {
    const size = Math.sqrt(b.map.length / 4), full = size === photoSize(specs[i].photo!, specs[i].size);
    cache.set(keys[i], wrap(b, size, aniso)); textureStats.photos++; if (full && size <= BASE_SIZE) fresh.push([diskKey(i), b]);
  };
  const onThisThread = async (i: number) => { const sp = specs[i], b = await pbrBytes(sp.photo!, sp.size, sp.palette, sp.grade ?? 1); if (b) photographed(i, b); return !!b; };
  // 2) unpack photos and synthesise the rest: worker pool, or the calling thread as fallback
  const generated = (i: number, bytes: TexBytes) => {
    // Only fresh worker/synthesis buffers are mutable. Store the finished maps,
    // not the base that would require two copies and a per-pixel pass on reload.
    applyPhotoDetail(specs[i].kind, specs[i].size, bytes.map, bytes.nrm);
    cache.set(keys[i], wrap(bytes, specs[i].size, aniso));
    // A network failure must never replace a photo in the persistent store.
    if (!hasPbr(specs[i].photo)) fresh.push([diskKey(i), bytes]);
  };
  const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 4 : 1;
  const large = workerFactory && typeof Worker !== 'undefined' && cores > 3 ? todo.filter(i => specs[i].size >= BAND_FROM && !hasPbr(specs[i].photo)) : [], bands = large.map(i => inBands(specs[i], Math.min(6, cores - 2)).then(b => { if (b) generated(i, b); }));
  for (const i of large) todo.splice(todo.indexOf(i), 1);
  const n = workerFactory && typeof Worker !== 'undefined' ? Math.min(todo.length, Math.min(6, Math.max(2, cores - 1))) : 0; // the main thread mostly waits → 2 workers even on dual-core
  if (n) { // (one alone is worth a worker too, the page has other things to do)
    try {
      await new Promise<void>((resolve, reject) => {
        let next = 0, done = 0; const ws: Worker[] = [];
        const fail = (e: unknown) => { ws.forEach(w => w.terminate()); reject(e); };
        const feed = (w: Worker) => { if (next >= todo.length) { w.terminate(); return; } const i = todo[next++], sp = specs[i]; w.postMessage({ id: i, kind: sp.kind, palette: sp.palette, size: sp.size, seed: sp.seed, emissive: sp.emissive, natural: sp.natural, photo: hasPbr(sp.photo) ? photoJob(sp.photo!, sp.size, sp.palette, sp.grade ?? 1) : undefined }); };
        for (let k = 0; k < n; k++) {
          const w = workerFactory!(); ws.push(w);
          w.onerror = e => fail(e);
          w.onmessage = (e: MessageEvent<TexBytes & { id: number; ms: number; missing?: string }>) => {
            const d = e.data, i = d.id;
            if (!d.missing) {
              const b: TexBytes = d.em ? { map: d.map, nrm: d.nrm, rh: d.rh, em: d.em } : { map: d.map, nrm: d.nrm, rh: d.rh };
              textureStats.jobMs.push(d.ms); if (hasPbr(specs[i].photo)) photographed(i, b); else generated(i, b);
            } // (a photo that did not arrive is left to the loop below: basis instead of HQ, then the procedural kind)
            if (++done === todo.length) { ws.forEach(x => x.terminate()); resolve(); } else feed(w);
          };
          feed(w);
        }
        given();
      });
      textureStats.workers = n;
    } catch { /* worker blocked (CSP, old browser) → synchronous fallback below */ }
  }
  given(); await Promise.all(bands); todo.push(...large);
  for (const i of todo) {
    if (cache.has(keys[i])) continue;
    if (hasPbr(specs[i].photo) && await onThisThread(i)) continue;
    const sp = specs[i], b = computeTexture(sp.kind, sp.palette, sp.size, sp.seed, sp.emissive, sp.natural);
    generated(i, b);
    await new Promise(r => setTimeout(r, 0)); // keep the loading bar alive
  }
  // 3) write new sets to the persistent cache a little later (never delays the race start)
  if (storeOn && fresh.length) setTimeout(() => { void texPut(fresh); }, 2500);
  const out = specs.map((_sp, i) => cache.get(keys[i])!);
  textureStats.ms = Math.round(performance.now() - t0);
  return out;
}

type SurfaceTile = DetailKind | 'aggregate' | 'basalt' | 'capillary' | 'cloud' | 'macro';
const surfaceTiles = new Map<SurfaceTile, THREE.DataTexture>();
const tileSize = (kind: SurfaceTile) => kind === 'macro' ? 256 : SURFACE_SIZE;
const wrapTile = (kind: SurfaceTile, bytes: Uint8Array) =>
  toTex(bytes, tileSize(kind), false, kind === 'cloud' ? 1 : kind === 'macro' ? 4 : 8);
let tileRevision = '', skyRevision = '';
export function surfaceTileKey(kind: SurfaceTile) {
  if (kind === 'cloud' || kind === 'macro') {
    skyRevision ||= textureFingerprint(cloudBytes.toString(), macroBytes.toString(), TileNoise.toString());
    return `tile:${kind}:${tileSize(kind)}:${skyRevision}`;
  }
  tileRevision ||= textureFingerprint(...[gritTile, capillaryTile, crustTile, regionalTile,
    stampImpacts, impactSection, TileNoise, aeolianWave, blur, clamp01, sstep].map(fn => fn.toString()));
  return `tile:${kind}:${SURFACE_SIZE}:${tileRevision}`;
}

/** Read only immutable material inputs, never live foam, flow or damage. The
 * lookup runs alongside world generation and may lose a race to a sync caller. */
async function restoreTiles(wanted: Iterable<SurfaceTile>) {
  if (!storeOn) return 0;
  const missing = [...wanted].filter(kind => !surfaceTiles.has(kind));
  const records = await readTiles(new Map(missing.map(k => [surfaceTileKey(k), tileSize(k)])));
  let count = 0;
  for (const kind of missing) {
    const bytes = records.get(surfaceTileKey(kind));
    if (!bytes || surfaceTiles.has(kind)) continue;
    surfaceTiles.set(kind, wrapTile(kind, bytes));
    count++;
  }
  return count;
}

// The sky and its reflection probe are created before the rest of the world.
export const restoreSkyTiles = () => restoreTiles(['cloud', 'macro']);

export function restoreSurfaceTiles(theme: string, water: boolean, lava: boolean) {
  const wanted = new Set<SurfaceTile>([detailKindForTheme(theme), 'aggregate', 'grit']);
  if (water) wanted.add('capillary');
  if (wanted.has('sastrugi')) wanted.add('powder');
  if (lava) { wanted.add('basalt'); wanted.add('lava'); }
  return restoreTiles(wanted);
}

const pendingTiles = new Map<string, Uint8Array>();
function surfaceTile(kind: SurfaceTile) {
  const hit = surfaceTiles.get(kind); if (hit) return hit;
  const data = kind === 'cloud' ? cloudBytes(tileSize(kind)) : kind === 'macro' ? macroBytes(tileSize(kind))
    : kind === 'aggregate' ? gritTile(SURFACE_SIZE) : kind === 'capillary' ? capillaryTile(SURFACE_SIZE)
    : kind === 'basalt' ? crustTile(SURFACE_SIZE) : regionalTile(kind);
  const tile = wrapTile(kind, data);
  surfaceTiles.set(kind, tile);
  if (storeOn) {
    if (!pendingTiles.size) setTimeout(() => {
      if (storeOn) void texPut([...pendingTiles]);
      pendingTiles.clear();
    }, 2500);
    pendingTiles.set(surfaceTileKey(kind), data);
  }
  return tile;
}

export const aggregateTexture = () => surfaceTile('aggregate');
export const lavaDetailTexture = () => surfaceTile('basalt');
export const waterDetailTexture = () => surfaceTile('capillary');
export const cloudAtlas = () => surfaceTile('cloud');
export const macroTexture = () => surfaceTile('macro');

// Only the static noise channels are cached. Wind, time and lighting stay live.
function cloudBytes(n: number) {
  const data = new Uint8Array(n*n*4), noise = new TileNoise(8523);
  for (let i = 0; i < n*n; i++) {
    const x = (i % n)/n, z = Math.floor(i/n)/n;
    const u = x + (noise.fbm(x,z,4,3)-0.5)*0.113;
    const v = z + (noise.fbm(x+0.16,z-0.44,5,3)-0.5)*0.093;
    data[i*4] = 255*noise.fbm(u,v,6,6);
    data[i*4+1] = 255*noise.fbm(u+0.34,v-0.37,17,4);
    data[i*4+2] = 255*noise.ridged(u,v,9,5);
    data[i*4+3] = 255;
  }
  return data;
}

// low-frequency tileable noise used for anti-tiling macro variation & clouds
function macroBytes(s: number) {
  const N = new TileNoise(4242); const d = new Uint8Array(s * s * 4);
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
    const u = x / s, v = y / s; const i = (y * s + x) * 4;
    d[i] = N.fbm(u, v, 4, 5) * 255; d[i + 1] = N.fbm(u + 0.37, v + 0.71, 2, 4) * 255; d[i + 2] = N.ridged(u, v, 3, 4) * 255; d[i + 3] = 255;
  }
  return d;
}

export function cloneSet(s: TexSet, rx: number, ry: number): TexSet {
  const c = (t?: THREE.Texture) => { if (!t) return undefined; const n = t.clone(); n.repeat.set(rx, ry); n.needsUpdate = true; return n; };
  return { map: c(s.map)!, normalMap: c(s.normalMap)!, rhMap: c(s.rhMap)!, emissiveMap: c(s.emissiveMap) };
}

// Soft particle sprite
export function spriteTexture() {
  const s = 64; const d = new Uint8Array(s * s * 4);
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
    const dx = (x + 0.5) / s * 2 - 1, dy = (y + 0.5) / s * 2 - 1; const r = Math.sqrt(dx * dx + dy * dy);
    const a = Math.max(0, 1 - r); const i = (y * s + x) * 4;
    d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.pow(a, 1.6) * 255;
  }
  const t = new THREE.DataTexture(d, s, s); t.needsUpdate = true; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; return t;
}

/**
 * Per-world tileable detail map (RGB = tangent normal, A = micro albedo factor):
 *  - 'grit'    (roads/cliffs): angular aggregate, micro-cracks & pebbles
 *  - 'dunes'   (Tatooine/Mesa): crisp wind-blown aeolian sand ripples + quartz grains
 *  - 'sastrugi'(Ando Prime): directional wind-carved snow rills + frost facets
 *  - 'humus'   (Jungle/Malastare): fine rootlets, fallen twigs, moss pores & soil crumbs
 *  - 'lava'    (Mustafar): ropy pahoehoe lava folds + sharp vesicular scoria
 *  - 'crystal' (Ilum): geometric mineral cleavage steps & facets
 *  - 'beach'   (Aquilaris): wave-rippled coastal sand + shell fragments
 */
export type DetailKind = 'grit' | 'dunes' | 'sastrugi' | 'powder' | 'humus' | 'lava' | 'crystal' | 'beach' | 'regolith';
export const detailNormalTexture = (kind: DetailKind) => surfaceTile(kind);

export function detailKindForTheme(themeId: string): DetailKind {
  switch (themeId) {
    case 'oovo': return 'regolith';
    case 'desert': case 'mesa': return 'dunes';
    case 'ice': return 'sastrugi';
    case 'jungle': return 'humus';
    case 'malastare': return 'grit'; // (step 2M: a dry crust, no forest floor)
    case 'lava': return 'lava';
    case 'crystal': return 'crystal';
    case 'aquilaris': return 'beach';
    default: return 'grit';
  }
}

function regionalTile(kind: DetailKind) {
  const S = SURFACE_SIZE; const seedMap: Record<DetailKind, number> = { grit: 777, dunes: 1301, sastrugi: 2113, powder: 2719, humus: 3049, lava: 4211, crystal: 5381, beach: 6421, regolith: 9311 };
  const N = new TileNoise(seedMap[kind]); const w: number[] = [0, 0, 0, 0];
  const H = new Float32Array(S * S), A = new Float32Array(S * S);
  for (let y = 0; y < S; y++) {
    const v = y / S;
    for (let x = 0; x < S; x++) {
      const u = x / S; const i = y * S + x;
      let h = 0.5, a = 0.5;
      switch (kind) {
        case 'regolith': {
          const dust = N.fbm(u,v,15,4)-0.5;
          const gravel = Math.max(0, N.noise(u*97,v*97,97)-0.64);
          h = 0.5 + dust*0.32 + gravel*0.42;
          a = 0.5 + dust*0.34 + gravel*0.52;
          break;
        }
        case 'dunes': {
          const wp = N.fbm(u, v, 4, 3) * 1.9;
          const r1 = aeolianWave(u * 14 + v * 4 + wp);
          const r2 = aeolianWave(u * 38 - v * 6 + wp * 1.7);
          const g = N.fbm(u, v, 32, 3);
          N.worley(u, v, 48, w); const peb = (1 - sstep(0.05, 0.22, w[0])) * (w[2] > 0.86 ? 1 : 0);
          h = r1 * 0.52 + r2 * 0.2 + g * 0.16 + peb * 0.25;
          a = clamp01(0.46 + r1 * 0.24 + (g - 0.5) * 0.25 - peb * 0.22);
          break;
        }
        case 'sastrugi': {
          // Sharp wind-eroded snow flutes & undercut ripples
          const wp = N.fbm(u, v, 3, 4) * 2.3;
          const flute = aeolianWave(v * 11 + u * 2 + wp);
          const streak = N.noise2(u, v, 14, 64) * 0.6 + N.noise2(u, v, 32, 128) * 0.4;
          const ridge = Math.pow(N.ridged(u, v, 8, 3), 1.6);
          const spark = N.noise(u * 128, v * 128, 128) > 0.92 ? 0.18 : 0;
          h = flute * 0.48 + streak * 0.28 + ridge * 0.24;
          a = clamp01(0.45 + flute * 0.22 + (streak - 0.5) * 0.2 + spark);
          break;
        }
        case 'powder': {
          // Fresh snow (2LZA): no shape at all, only grain – flakes of a few millimetres, felted into clumps of some centimetres, and a few loose crumbs on top
          const felt = N.fbm(u, v, 26, 3), clump = N.noise(u * 83, v * 83, 83) * 0.55 + N.noise(u * 149, v * 149, 149) * 0.45, flake = N.noise(u * 251, v * 251, 251);
          N.worley(u, v, 47, w); const crumb = (1 - sstep(0.06, 0.24, w[0])) * (w[2] > 0.9 ? 1 : 0);
          h = 0.24 + (felt - 0.5) * 0.36 + clump * 0.24 + flake * 0.2 + crumb * 0.3;
          a = clamp01(0.5 + (felt - 0.5) * 0.3 + (clump - 0.5) * 0.34 + (flake - 0.5) * 0.3 + crumb * 0.12);
          break;
        }
        case 'humus': {
          const roots = Math.pow(N.ridged(u, v, 9, 4), 2.2);
          N.worley(u, v, 34, w); const clod = 1 - sstep(0.05, 0.42, w[0]);
          const f = N.fbm(u, v, 18, 4);
          h = roots * 0.42 + clod * (0.3 + w[2] * 0.3) * 0.38 + f * 0.28;
          a = clamp01(0.48 + (f - 0.5) * 0.4 + (w[3] - 0.5) * 0.35 * clod - roots * 0.12);
          break;
        }
        case 'lava': {
          // Ropy pahoehoe lava chords + sharp fractured scoria vesicles
          const wp = N.fbm(u, v, 4, 4) * 3.4;
          const rope = Math.pow(Math.sin((u * 12 + v * 5 + wp) * Math.PI * 2) * 0.5 + 0.5, 1.4);
          N.worley(u, v, 44, w); const ves = (1 - sstep(0.04, 0.24, w[0])) * (w[2] > 0.65 ? 1 : 0);
          const cr = 1 - sstep(0.0, 0.03, w[1] - w[0]);
          h = rope * 0.58 + N.fbm(u, v, 16, 3) * 0.26 - ves * 0.28 - cr * 0.2;
          a = clamp01(0.46 + rope * 0.24 - ves * 0.22 - cr * 0.18);
          break;
        }
        case 'crystal': {
          N.worley(u, v, 18, w);
          const ed = 1 - sstep(0.0, 0.045, w[1] - w[0]);
          const stepH = Math.floor(w[2] * 6) / 6;
          const f = N.fbm(u, v, 24, 3);
          h = stepH * 0.65 - ed * 0.38 + f * 0.15;
          a = clamp01(0.44 + stepH * 0.34 + ed * 0.14);
          break;
        }
        case 'beach': {
          const wp = N.fbm(u, v, 3, 3) * 1.6;
          const swash = Math.sin((u * 10 + v * 10 + wp) * Math.PI * 2) * 0.5 + 0.5;
          N.worley(u, v, 52, w); const shell = (1 - sstep(0.04, 0.2, w[0])) * (w[2] > 0.85 ? 1 : 0);
          const f = N.fbm(u, v, 24, 3);
          h = swash * 0.46 + f * 0.3 + shell * 0.28;
          a = clamp01(0.48 + swash * 0.16 + shell * 0.32 + (f - 0.5) * 0.22);
          break;
        }
        default: {
          const warp = N.noise(u*6, v*6, 6) - 0.5;
          N.worley(u + warp * 0.045, v + N.noise(v*7,u*7,7)*0.04 - 0.02, 39, w);
          const peb = (1 - sstep(0.0, 0.45, w[0])) * sstep(0.14, 0.64, w[3]);
          const cr = (1 - sstep(0.0, 0.061, w[1] - w[0])) * 0.143 * sstep(0.09, 0.32, warp);
          const f = N.fbm(u, v, 16, 4);
          h = peb * (0.45 + w[2] * 0.55) * 0.68 + f * 0.32 - cr;
          a = clamp01(0.5 + (w[2] - 0.5) * 0.55 * peb + (f - 0.5) * 0.45 - (1 - peb) * 0.08 - cr * 0.25);
        }
      }
      H[i] = h; A[i] = a;
    }
  }
  const d = new Uint8Array(S * S * 4);
  if (kind === 'regolith') stampImpacts(H,A,S);
  const smooth = blur(H, S, 1);
  const nStr = kind === 'sastrugi' || kind === 'lava' || kind === 'crystal' ? 3.12 : 2.72;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = y * S + x; const xm = (x - 1 + S) % S, xp = (x + 1) % S, ym = ((y - 1 + S) % S) * S, yp = ((y + 1) % S) * S;
    const gx = smooth[y * S + xp] - smooth[y * S + xm], gy = smooth[yp + x] - smooth[ym + x];
    let nx = -gx * nStr, ny = -gy * nStr, nz = 1; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    d[i * 4] = (nx * 0.5 + 0.5) * 255; d[i * 4 + 1] = (ny * 0.5 + 0.5) * 255; d[i * 4 + 2] = (nz * 0.5 + 0.5) * 255; d[i * 4 + 3] = A[i] * 255;
  }
  return d;
}

export function microTexture() { return detailNormalTexture('grit'); }

/** Live graphics option: anisotropic filtering of all generated texture sets. */
export function setTextureAnisotropy(a: number) {
  for (const [t, fill] of stacks) if (t.anisotropy !== a) { t.anisotropy = a; (t.image as { data: Uint8Array | null }).data ??= fill(); t.needsUpdate = true; }
  for (const [kind, t] of surfaceTiles) if (kind !== 'cloud' && kind !== 'macro' && t.anisotropy !== a) { t.anisotropy = a; t.needsUpdate = true; }
  for (const set of cache.values()) for (const t of [set.map, set.normalMap, set.rhMap, set.emissiveMap]) if (t && t.anisotropy !== a) { t.anisotropy = a; t.needsUpdate = true; }
}
