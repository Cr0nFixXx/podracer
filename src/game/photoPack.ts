// ===== Unpacking a photo set (plan step 1I, 2026-12-25) =====
// The pure half of pbrTex.ts: from the pictures of a set to the bytes of a TexSet. Runs in the texture worker, where a 2K set takes its
// quarter of a second without holding up the picture, and on the main thread where there is no worker. No three.js and no DOM in here.
import type { TexBytes } from './texCore';

export interface PhotoUrls { c: string; n: string; p: string; e?: string }
export interface PhotoJob { urls: PhotoUrls; size: number; palette: string[]; grade: number }
type Pixels = Uint8ClampedArray;

const hex = (h: string) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };

/** `c` colour, `n` tangent normal (OpenGL), `p` = R occlusion, G roughness, B height, `e` glow – all `size`² RGBA. `gradeAmt` 0 = original
 *  colours, 1 = the average colour of the photo becomes the mid tone of the palette while all its structure stays. */
export function packPhoto(c: Pixels, n: Pixels, p: Pixels, e: Pixels | null, size: number, palette: string[], gradeAmt = 1): TexBytes {
  const N = size * size, map = new Uint8Array(N * 4), nrm = new Uint8Array(N * 4), rh = new Uint8Array([128, 200, 255, 255]); // rh: 1×1 (unused by the materials)
  // --- colour grade: per-channel gain so the photo's mean hits the palette mid tone, shadows lean to the dark, lights to the bright tone
  let mr = 0, mg = 0, mb = 0; for (let i = 0; i < N * 4; i += 16) { mr += c[i]; mg += c[i + 1]; mb += c[i + 2]; }
  const k = 4 / N; mr *= k; mg *= k; mb *= k;
  const [d0, m0, l0] = [palette[0], palette[1], palette[2]].map(hex), lum = (r: number, g: number, b: number) => r * 0.3 + g * 0.59 + b * 0.11;
  const gain = (t: number, m: number) => 1 + (Math.max(0.2, Math.min(6, t / Math.max(4, m))) - 1) * gradeAmt;
  const gr = gain(m0[0], mr), gg = gain(m0[1], mg), gb = gain(m0[2], mb), mL = Math.max(8, lum(mr * gr, mg * gg, mb * gb));
  // The gain only moves the mean. A photograph more colourful than the palette kept stains of its own hue on a grey world: rust on moon rock,
  // yellow on ice (2026-12-26). Its hue is calmed by as much as the palette is paler; light and dark, and with them all structure, stay.
  const vivid = (r: number, g: number, b: number) => { const hi = Math.max(r, g, b); return hi > 1 ? (hi - Math.min(r, g, b)) / hi : 0; };
  const calm = Math.max(0, 1 - (vivid(m0[0], m0[1], m0[2]) + 0.03) / Math.max(0.03, vivid(mr, mg, mb))) * gradeAmt, tr = mr * gr / mL, tg = mg * gg / mL, tb = mb * gb / mL;
  for (let i = 0, j = 0; j < N; i += 4, j++) {
    let r = c[i] * gr, g = c[i + 1] * gg, b = c[i + 2] * gb;
    if (calm > 0) { const l = lum(r, g, b); r += (l * tr - r) * calm; g += (l * tg - g) * calm; b += (l * tb - b) * calm; }
    const t = Math.max(-1, Math.min(1, (lum(r, g, b) / mL - 1) * 1.3)) * 0.42 * gradeAmt;
    if (t > 0) { r += (l0[0] - r) * t; g += (l0[1] - g) * t; b += (l0[2] - b) * t; } else { r += (d0[0] - r) * -t; g += (d0[1] - g) * -t; b += (d0[2] - b) * -t; }
    const ao = 0.6 + 0.4 * p[i] / 255;
    map[i] = Math.min(255, r * ao); map[i + 1] = Math.min(255, g * ao); map[i + 2] = Math.min(255, b * ao); map[i + 3] = p[i + 2];
    // the image's top row lands on v = 0 → the green (v) component flips to stay consistent with the procedural normal maps
    nrm[i] = n[i]; nrm[i + 1] = 255 - n[i + 1]; nrm[i + 2] = n[i + 2]; nrm[i + 3] = p[i + 1];
  }
  const out: TexBytes = { map, nrm, rh };
  if (e) { const em = new Uint8Array(N * 4); em.set(e); out.em = em; }
  return out;
}

/** One picture in the size asked for. Throws when it cannot be fetched or decoded. */
async function pixelsOf(url: string, size: number): Promise<Pixels> {
  const r = await fetch(url); if (!r.ok) throw new Error(`${r.status} ${url.slice(0, 80)}`);
  const bmp = await createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  try {
    const x = new OffscreenCanvas(size, size).getContext('2d', { willReadFrequently: true }); if (!x) throw new Error('no 2d context');
    x.imageSmoothingQuality = 'high'; x.drawImage(bmp, 0, 0, size, size); return x.getImageData(0, 0, size, size).data;
  } finally { bmp.close(); }
}
/** A whole set inside a worker: fetched, decoded, packed. */
export async function unpackPhoto({ urls: u, size, palette, grade }: PhotoJob): Promise<TexBytes> {
  const [c, n, p, e] = await Promise.all([pixelsOf(u.c, size), pixelsOf(u.n, size), pixelsOf(u.p, size), u.e ? pixelsOf(u.e, size) : null]);
  return packPhoto(c, n, p, e, size, palette, grade);
}
