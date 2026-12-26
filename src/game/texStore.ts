// ===== Session 14: persistent texture cache (IndexedDB) – later starts skip the procedural synthesis entirely =====
// Two stores: `sets` (key → byte maps) and `meta` (key → time + size) so pruning never has to load the big arrays.
import type { TexBytes } from './texCore';

/** Keep inlined image data and shader/synthesis sources out of IndexedDB keys. */
export function textureFingerprint(...parts: string[]) {
  let hash = 2166136261;
  for (const part of parts) {
    for (let i = 0; i < part.length; i++) hash = Math.imul(hash ^ part.charCodeAt(i), 16777619);
  }
  return (hash >>> 0).toString(36);
}

const DB = 'podracer-textures', SETS = 'sets', META = 'meta', MAX_BYTES = 420 * 1024 * 1024;
let dbP: Promise<IDBDatabase | null> | null = null;
function open(): Promise<IDBDatabase | null> {
  if (dbP) return dbP;
  dbP = new Promise(res => {
    try {
      if (typeof indexedDB === 'undefined') { res(null); return; }
      const rq = indexedDB.open(DB, 1);
      rq.onupgradeneeded = () => { rq.result.createObjectStore(SETS); rq.result.createObjectStore(META); };
      rq.onsuccess = () => res(rq.result); rq.onerror = () => res(null); rq.onblocked = () => res(null);
    } catch { res(null); }
  });
  return dbP;
}
const done = (tx: IDBTransaction) => new Promise<void>(res => { tx.oncomplete = () => res(); tx.onerror = () => res(); tx.onabort = () => res(); });

export const SURFACE_SIZE = 512;
export function isSurfaceTile(value: unknown, size = SURFACE_SIZE): value is Uint8Array {
  return value instanceof Uint8Array && value.byteLength === size * size * 4;
}

/** Raw linear tiles and packed photo sets share one space budget, but must
 * never be substituted for one another, even on a partially written cache. */
async function readEntries<T>(keys: string[], accepts: (value: unknown, key: string) => value is T) {
  const out = new Map<string, T>();
  if (!keys.length) return out;
  const db = await open(); if (!db) return out;
  try {
    const tx = db.transaction(SETS, 'readonly'), st = tx.objectStore(SETS);
    for (const k of keys) {
      const rq = st.get(k);
      rq.onsuccess = () => { if (accepts(rq.result, k)) out.set(k, rq.result); };
    }
    await done(tx);
  } catch { /* cache unavailable → synthesise */ }
  return out;
}

/** One entry of plain bytes (the land of a track, terrain.ts). */
export const readBytes = async (key: string) => (await readEntries([key], (v): v is Uint8Array => v instanceof Uint8Array)).get(key) ?? null;
export const readTiles = (sizes: Map<string, number>) => readEntries([...sizes.keys()],
  (value, key): value is Uint8Array => isSurfaceTile(value, sizes.get(key)));
export const texGet = (keys: string[]) => readEntries(keys, (value): value is TexBytes => {
  const v = value as Partial<TexBytes> | null;
  return v?.map instanceof Uint8Array && v.nrm instanceof Uint8Array && v.rh instanceof Uint8Array &&
    (v.em === undefined || v.em instanceof Uint8Array);
});

export async function texPut(entries: [string, TexBytes | Uint8Array][]) {
  const db = await open(); if (!db) return;
  try {
    for (const [key, b] of entries) {
      const tx = db.transaction([SETS, META], 'readwrite');
      const bytes = b instanceof Uint8Array ? b.byteLength : b.map.length + b.nrm.length + b.rh.length + (b.em?.length ?? 0);
      tx.objectStore(SETS).put(b, key);
      tx.objectStore(META).put({ t: Date.now(), bytes }, key);
      await done(tx);
    }
    // prune: drop the oldest sets until the cache is below MAX_BYTES
    const tx = db.transaction(META, 'readonly'); const metas: { key: string; t: number; bytes: number }[] = [];
    tx.objectStore(META).openCursor().onsuccess = e => { const c = (e.target as IDBRequest<IDBCursorWithValue | null>).result; if (c) { metas.push({ key: String(c.key), ...(c.value as { t: number; bytes: number }) }); c.continue(); } };
    await done(tx);
    let total = metas.reduce((a, m) => a + m.bytes, 0);
    if (total > MAX_BYTES) {
      metas.sort((a, b) => a.t - b.t);
      const del = db.transaction([SETS, META], 'readwrite');
      for (const m of metas) { if (total <= MAX_BYTES) break; del.objectStore(SETS).delete(m.key); del.objectStore(META).delete(m.key); total -= m.bytes; }
      await done(del);
    }
  } catch { /* quota exceeded / private mode → simply not cached */ }
}
