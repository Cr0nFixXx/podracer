// ===== Session 20: real PBR photo texture sets (CC0, Poly Haven / ambientCG – see tools/photos/pbr.mjs and README "Bildnachweis") =====
// Each set is three AVIF pictures: <name>_c (albedo), <name>_n (tangent normal, OpenGL), <name>_p (R = AO, G = roughness, B = height),
// optionally <name>_e (emission). At load time a set is packed into the game's TexSet layout (map = albedo + height in A,
// normalMap = normal + roughness in A) and its albedo is graded to the palette of the world: the photo keeps all its structure and
// colour variation, but its average colour becomes the palette's mid tone (so the rock of a desert stays warm and ice stays blue).
// Browser only. Without registered sets (node CI, `?nophoto`) the procedural kind of the request is used instead.
//
// Two classes since 2026-12-25 (plan step 1I): the basis (1024²) is part of the game and always there. The HQ class (2048²) lies beside it
// in `hq/` and is only fetched when textures above 1024 are asked for AND the game comes from a web server. A file opened by double click,
// a server without the folder, a broken download: each falls back to the basis without a word.
// Three since 2026-12-29 (issue #33): the 4K class (4096²) in `hq/4k/` for the texture step above, a set that is not there comes in the HQ class.
import { packPhoto, type PhotoJob, type PhotoUrls } from './photoPack';
import type { TexBytes } from './texCore';
import { textureFingerprint } from './texStore';

export type PbrUrls = PhotoUrls;
export const BASE_SIZE = 1024;
const sets = new Map<string, PbrUrls>();
const signatures = new Map<string, string>();
export function registerPbr(all: Record<string, PbrUrls>) {
  for (const [k, v] of Object.entries(all)) { sets.set(k, v); signatures.delete(k); }
}
export const hasPbr = (name: string | undefined) => !!name && sets.has(name) && typeof document !== 'undefined';

// ---- HQ class
export interface HqIndex { /** changes with the pictures, part of their address and of the cache key */ rev: string; size: number; /** set → which pictures it has, e.g. "cnp" */ sets: Record<string, string>; /** the 4K class in the folder `4k/` */ uhd?: { rev: string; size: number; sets: Record<string, string> } }
let hq: (HqIndex & { base: string }) | null = null, asked: Promise<void> | null = null, wanted = true;
/** Registers the HQ class found at `base` (null = none). */
export function registerHq(base: string, index: HqIndex | null) {
  const ok = !!index && typeof index.rev === 'string' && index.size > BASE_SIZE && !!index.sets && typeof index.sets === 'object';
  hq = ok ? { ...index!, base } : null;
}
/** off for comparisons (`?hq=0`) */
export function setHqEnabled(on: boolean) { wanted = on; if (!on) hq = null; }
/** The player's choice (`GfxSettings.hqTextures`), for the next world. What was found stays known, so that it can be switched back on. */
let chosen = true;
export function setHqTextures(on: boolean) { chosen = on; }
/** Looks once whether the folder is there. Never rejects, and gives up after four seconds in which this thread was free: a world is being built
 *  meanwhile and may block it for longer. A plain time-out then won against an answer that had long arrived (2026-12-25, klassen.mjs). */
export function hqReady(): Promise<void> {
  if (!wanted || !chosen || typeof document === 'undefined' || !/^https?:$/.test(location.protocol)) return Promise.resolve();
  return (asked ??= (async () => {
    const stop = new AbortController(); let ticks = 0; const clock = setInterval(() => { if (++ticks >= 8) stop.abort(); }, 500);
    try {
      const base = new URL('hq/', document.baseURI).href, r = await fetch(`${base}index.json`, { signal: stop.signal });
      if (r.ok) registerHq(base, await r.json() as HqIndex); // (a server that answers every address with its start page: no JSON, no HQ)
    } catch { /* no HQ class here */ } finally { clearInterval(clock); }
  })());
}
/** The size a set really comes in when `size` is asked for. */
export const photoSize = (name: string, size: number) => (size > BASE_SIZE && chosen && hq?.sets[name]?.includes('cnp') ? (size > hq.size && hq.uhd?.sets?.[name]?.includes('cnp') ? Math.min(size, hq.uhd.size) : Math.min(size, hq.size)) : Math.min(BASE_SIZE, size));
/** folder and version of the class a size comes from */
const classOf = (real: number) => (hq!.uhd && real > hq!.size ? { at: `${hq!.base}4k/`, rev: hq!.uhd.rev, sets: hq!.uhd.sets } : { at: hq!.base, rev: hq!.rev, sets: hq!.sets });

/** Where to read a set, absolute because a worker made from a blob has no address of its own. null = not registered. */
export function photoJob(name: string, size: number, palette: string[], grade = 1): PhotoJob | null {
  const base = sets.get(name); if (!base) return null;
  const real = photoSize(name, size), full = (u: string) => (typeof document === 'undefined' || /^(data|blob|https?):/.test(u) ? u : new URL(u, document.baseURI).href);
  if (real > BASE_SIZE) { const from = classOf(real), at = (k: string) => `${from.at}${name}_${k}.avif?${from.rev}`; return { urls: { c: at('c'), n: at('n'), p: at('p'), ...(base.e ? { e: from.sets[name].includes('e') ? at('e') : full(base.e) } : {}) }, size: real, palette, grade }; }
  return { urls: { c: full(base.c), n: full(base.n), p: full(base.p), ...(base.e ? { e: full(base.e) } : {}) }, size: real, palette, grade };
}

// The web build uses hashed URLs, but the offline build inlines entire pictures.
// Fingerprint each set once; never use a multi-megabyte URL as an IndexedDB key.
export function packedPhotoKey(name: string, size: number, palette: string[], grade = 1) {
  const source = sets.get(name);
  if (!source) return null;
  let hash = signatures.get(name);
  if (!hash) {
    hash = textureFingerprint(packPhoto.toString(), source.c, source.n, source.p, source.e ?? '');
    signatures.set(name, hash);
  }
  const real = photoSize(name, size);
  return `pbr-v2|${name}|${hash}|${real > BASE_SIZE ? `${real}.${classOf(real).rev}` : real}|${palette.join(',')}|${grade}`;
}

const pix = new Map<string, Promise<Uint8ClampedArray | null>>();
function pixels(url: string, size: number): Promise<Uint8ClampedArray | null> {
  const key = size + '|' + url;
  let p = pix.get(key);
  if (!p) {
    p = new Promise<Uint8ClampedArray | null>(res => {
      const im = new Image();
      im.onload = () => {
        try {
          const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d', { willReadFrequently: true })!;
          x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, size, size); res(x.getImageData(0, 0, size, size).data);
        } catch { res(null); }
      };
      im.onerror = () => res(null); im.src = url;
    });
    pix.set(key, p);
    void p.then(() => setTimeout(() => pix.delete(key), 4000)); // decoded pixels are only needed while a world is being built
  }
  return p;
}

/** Packs a photo set into TexBytes on this thread (null when the set is missing or cannot be decoded). A HQ set that fails comes in the size of
 *  the basis: the caller reads the size from the bytes. */
export async function pbrBytes(name: string, size: number, palette: string[], gradeAmt = 1): Promise<TexBytes | null> {
  if (typeof document === 'undefined') return null;
  for (const want of new Set([size, Math.min(size, 2048), Math.min(size, BASE_SIZE)])) {
    const job = photoJob(name, want, palette, gradeAmt); if (!job) return null;
    const { urls: u, size: s } = job, [c, n, p, e] = await Promise.all([pixels(u.c, s), pixels(u.n, s), pixels(u.p, s), u.e ? pixels(u.e, s) : Promise.resolve(null)]);
    if (c && n && p && (!u.e || e)) return packPhoto(c, n, p, e, s, palette, gradeAmt);
  }
  return null;
}
