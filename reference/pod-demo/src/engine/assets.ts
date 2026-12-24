import * as THREE from "three/webgpu";
import type { Settings, SkyId } from "./settings";
import { fbm2, noise2 } from "./util";

/** Lädt die gepackten Foto-Scans; fehlt eine Datei, wird ein kachelbarer Ersatz erzeugt. */
export const TEX = [
  "rock_c", "rock_n", "sand_c", "sand_n", "peb_c", "peb_n", "cliff_c", "cliff_n",
  "paint_a", "paint_n", "brush_n", "cast_n",
] as const;
export type TexId = (typeof TEX)[number];
export type TexSet = Record<TexId, THREE.Texture>;

const url = (f: string) => new URL(`tex/${f}`, document.baseURI).href;

async function bitmap(file: string, max: number): Promise<ImageBitmap> {
  const res = await fetch(url(file));
  if (!res.ok) throw new Error(`${file}: ${res.status}`);
  const blob = await res.blob();
  if (!blob.type.startsWith("image/") && blob.type !== "application/octet-stream" && blob.type !== "") throw new Error(`${file}: kein Bild`);
  const o: ImageBitmapOptions = { imageOrientation: "flipY", premultiplyAlpha: "none", colorSpaceConversion: "none" };
  const bmp = await createImageBitmap(blob, o);
  if (bmp.width <= max) return bmp;
  const k = max / bmp.width;
  // Bereits gespiegelt: beim Verkleinern nicht erneut spiegeln
  const small = await createImageBitmap(bmp, { resizeWidth: max, resizeHeight: Math.round(bmp.height * k), resizeQuality: "high", premultiplyAlpha: "none", colorSpaceConversion: "none" });
  bmp.close();
  return small;
}

function fallback(id: string): THREE.Texture {
  const n = 256, d = new Uint8Array(n * n * 4), color = id.endsWith("_c");
  const tile = (x: number, y: number, f: number) => {
    const u = (x / n) * f, v = (y / n) * f, a = x / n, b = y / n;
    return (1 - a) * (1 - b) * fbm2(u + f, v + f) + a * (1 - b) * fbm2(u, v + f) + (1 - a) * b * fbm2(u + f, v) + a * b * fbm2(u, v);
  };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = (y * n + x) * 4, h = tile(x, y, 9);
    if (color) { const c = 120 + h * 90; d[i] = c; d[i + 1] = c * 0.94; d[i + 2] = c * 0.88; }
    else if (id === "paint_a") { d[i] = noise2(x * 0.09, y * 0.02) > 0.62 ? 255 : 0; d[i + 1] = 60 + h * 90; d[i + 2] = 90 + h * 60; }
    else { d[i] = 128 + (tile(x + 1, y, 9) - h) * 700; d[i + 1] = 128 + (tile(x, y + 1, 9) - h) * 700; d[i + 2] = 128 + h * 110; }
    d[i + 3] = 255;
  }
  const t = new THREE.DataTexture(d, n, n);
  t.needsUpdate = true;
  return t;
}

function finish(t: THREE.Texture, srgb: boolean, aniso: number) {
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = aniso;
  t.flipY = false;
  t.needsUpdate = true;
  return t;
}

export async function loadTextures(s: Settings, step: (label: string) => void): Promise<TexSet> {
  const out = {} as TexSet;
  const queue = [...TEX];
  const work = async () => {
    for (let id = queue.shift(); id; id = queue.shift()) {
      let t: THREE.Texture;
      try {
        t = new THREE.Texture(await bitmap(`${id}.avif`, s.textureSize) as unknown as HTMLImageElement);
      } catch (e) {
        console.warn(`Textur ${id} nicht verfügbar, prozeduraler Ersatz aktiv.`, e);
        t = fallback(id);
      }
      out[id] = finish(t, id.endsWith("_c"), s.anisotropy);
      step("Foto-Scans dekodieren");
    }
  };
  await Promise.all([work(), work(), work()]);
  return out;
}

export interface SkyData {
  tex: THREE.Texture;
  /** Weichgezeichnete HDR-Fassung (64x32) für Nebel und Umgebungsfarbe */
  low: THREE.DataTexture;
  zenith: THREE.Color;
  horizon: THREE.Color;
}
const K = 4;
/** Umkehrfunktion der HDR-Kompression b = x / (x + K). */
const dec = (v: number) => { const l = v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; return (l * K) / Math.max(1 - l, 0.012); };

export async function loadSky(id: SkyId, s: Settings): Promise<SkyData> {
  const W = 128, H = 64;
  let tex: THREE.Texture;
  const cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const cx = cv.getContext("2d", { willReadFrequently: true })!;
  try {
    const bmp = await bitmap(`sky_${id}.webp`, s.textureSize >= 4096 ? 8192 : s.textureSize >= 2048 ? 4096 : 2048);
    tex = new THREE.Texture(bmp as unknown as HTMLImageElement);
    cx.drawImage(bmp, 0, 0, W, H);
  } catch (e) {
    console.warn(`Himmel ${id} nicht verfügbar, Verlauf als Ersatz.`, e);
    const g = cx.createLinearGradient(0, H, 0, 0);
    const c = { gold: ["#4a6a92", "#c99a6a"], noon: ["#2f5f9c", "#9db7cf"], dusk: ["#4b4a72", "#b77f74"], storm: ["#7b8087", "#8f9296"] }[id];
    g.addColorStop(0, c[0]); g.addColorStop(0.5, c[1]); g.addColorStop(1, "#444a50");
    cx.fillStyle = g; cx.fillRect(0, 0, W, H);
    tex = new THREE.CanvasTexture(cv);
  }
  const px = cx.getImageData(0, 0, W, H).data;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.generateMipmaps = false;
  tex.minFilter = tex.magFilter = THREE.LinearFilter;
  tex.flipY = false;
  tex.needsUpdate = true;

  // Pixelzeile 0 = Nadir (Bild ist gespiegelt), v = (y + .5) / H
  const hdr = new Float32Array(W * H * 3);
  for (let i = 0; i < W * H; i++) for (let c = 0; c < 3; c++) hdr[i * 3 + c] = Math.min(dec(px[i * 4 + c] / 255), 14);
  const lw = 64, lh = 32, half = new Uint16Array(lw * lh * 4), zen = [0, 0, 0], hor = [0, 0, 0];
  let nz = 0, nh = 0;
  for (let y = 0; y < lh; y++) for (let x = 0; x < lw; x++) {
    const a = [0, 0, 0];
    let w = 0;
    for (let j = -3; j <= 3; j++) for (let i = -5; i <= 5; i++) {
      const yy = Math.min(H - 1, Math.max(0, y * 2 + j)), xx = (x * 2 + i + W) % W, k = Math.exp(-(i * i) / 12 - (j * j) / 5);
      for (let c = 0; c < 3; c++) a[c] += hdr[(yy * W + xx) * 3 + c] * k;
      w += k;
    }
    for (let c = 0; c < 3; c++) {
      a[c] /= w;
      half[(y * lw + x) * 4 + c] = THREE.DataUtils.toHalfFloat(a[c]);
      if (y > lh * 0.8) zen[c] += a[c];
      if (y > lh * 0.5 && y < lh * 0.6) hor[c] += a[c];
    }
    if (y > lh * 0.8) nz++;
    if (y > lh * 0.5 && y < lh * 0.6) nh++;
    half[(y * lw + x) * 4 + 3] = THREE.DataUtils.toHalfFloat(1);
  }
  const low = new THREE.DataTexture(half, lw, lh, THREE.RGBAFormat, THREE.HalfFloatType);
  low.wrapS = THREE.RepeatWrapping;
  low.wrapT = THREE.ClampToEdgeWrapping;
  low.minFilter = low.magFilter = THREE.LinearFilter;
  low.needsUpdate = true;
  return {
    tex, low,
    zenith: new THREE.Color(zen[0] / nz, zen[1] / nz, zen[2] / nz),
    horizon: new THREE.Color(hor[0] / nh, hor[1] / nh, hor[2] / nh),
  };
}
