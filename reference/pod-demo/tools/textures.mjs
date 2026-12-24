// Erzeugt public/tex/ aus CC0-Quellen (Poly Haven, ambientCG). Aufruf: npm run textures
// Rohdaten liegen danach in .raw/ (rund 500 MB) und können gelöscht werden. Beide Ordner sind nicht in Git.
// Vorlage für die Schritte 1F (Himmel) und 1I (Texturen) in PLAN.PART1.md.
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

sharp.cache(false);
sharp.concurrency(2);
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), RAW = path.join(root, ".raw"), OUT = path.join(root, "public/tex");
for (const d of [RAW, OUT]) fs.mkdirSync(d, { recursive: true });
const PH = "https://dl.polyhaven.org/file/ph-assets", mb = (f) => (fs.statSync(f).size / 1e6).toFixed(1) + " MB";

async function get(url, name) {
  const f = path.join(RAW, name);
  if (fs.existsSync(f)) return f;
  const r = await fetch(url, { headers: { "user-agent": "pod-demo-textures" } });
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  fs.writeFileSync(`${f}.part`, Buffer.from(await r.arrayBuffer()));
  fs.renameSync(`${f}.part`, f);
  console.log("geladen", name, mb(f));
  return f;
}
const scan = (id, map, res) => get(`${PH}/Textures/jpg/${res}/${id}/${id}_${map}_${res}.jpg`, `${id}_${map}_${res}.jpg`);

/** Liest einzelne Karten aus einem ambientCG-ZIP, ohne Zusatzpaket. */
async function acg(id, res, maps) {
  const b = fs.readFileSync(await get(`https://ambientcg.com/get?file=${id}_${res}-JPG.zip`, `${id}_${res}.zip`)), out = {};
  let e = b.length - 22;
  while (e >= 0 && b.readUInt32LE(e) !== 0x06054b50) e--;
  let p = b.readUInt32LE(e + 16);
  for (let i = b.readUInt16LE(e + 10); i > 0; i--) {
    const method = b.readUInt16LE(p + 10), size = b.readUInt32LE(p + 20), nl = b.readUInt16LE(p + 28), off = b.readUInt32LE(p + 42), name = b.toString("utf8", p + 46, p + 46 + nl);
    const key = maps.find((m) => name.endsWith(`_${m}.jpg`));
    if (key) { const s = off + 30 + b.readUInt16LE(off + 26) + b.readUInt16LE(off + 28), d = b.subarray(s, s + size); out[key] = method === 8 ? zlib.inflateRawSync(d) : Buffer.from(d); }
    p += 46 + nl + b.readUInt16LE(p + 30) + b.readUInt16LE(p + 32);
  }
  return out;
}

/** Ein Kanal einer Karte in Zielgröße. */
async function channel(src, c, S) {
  const { data, info } = await sharp(src).resize(S, S, { kernel: "lanczos3" }).removeAlpha().toColourspace("srgb").raw().toBuffer({ resolveWithObject: true });
  const n = info.channels, k = Math.min(c, n - 1), o = new Uint8Array(S * S);
  for (let i = 0; i < o.length; i++) o[i] = data[i * n + k];
  return o;
}
/** Packt drei Kanäle in ein Bild: Normale X, Normale Y, Höhe oder Rauheit. */
async function pack(name, S, src, quality) {
  const ch = [];
  for (const [f, c, fn] of src) { const d = await channel(f, c, S); if (fn) for (let i = 0; i < d.length; i++) d[i] = fn(d[i]); ch.push(d); }
  const b = Buffer.allocUnsafe(S * S * 3);
  for (let i = 0; i < S * S; i++) { b[i * 3] = ch[0][i]; b[i * 3 + 1] = ch[1][i]; b[i * 3 + 2] = ch[2][i]; }
  await sharp(b, { raw: { width: S, height: S, channels: 3 } }).avif({ quality, effort: 3, chromaSubsampling: "4:4:4" }).toFile(path.join(OUT, name));
  console.log(name, S, mb(path.join(OUT, name)));
}
async function color(name, S, src, quality) {
  await sharp(src).resize(S, S).avif({ quality, effort: 3, chromaSubsampling: "4:2:0" }).toFile(path.join(OUT, name));
  console.log(name, S, mb(path.join(OUT, name)));
}

/** 8K-HDRI in ein WebP mit umkehrbarer Kurve b = x / (x + 4); meldet Richtung und Höhe der Sonne. */
async function sky(id, name) {
  const buf = fs.readFileSync(await get(`${PH}/HDRIs/hdr/8k/${id}_8k.hdr`, `${id}.hdr`));
  let p = 0, l;
  const line = () => { let s = ""; while (buf[p] !== 10) s += String.fromCharCode(buf[p++]); p++; return s; };
  do l = line(); while (!/^-Y/.test(l));
  const [, H, W] = l.match(/-Y (\d+) \+X (\d+)/).map(Number), px = new Uint8Array(W * H * 4), sc = new Uint8Array(W * 4);
  for (let y = 0; y < H; y++) {
    if (!(buf[p] === 2 && buf[p + 1] === 2)) throw new Error(`${id}: altes RLE-Format`);
    p += 4;
    for (let q = 0; q < W * 4;) { let n = buf[p++]; if (n > 128) { n -= 128; sc.fill(buf[p++], q, q + n); q += n; } else for (; n > 0; n--) sc[q++] = buf[p++]; }
    for (let x = 0, o = y * W * 4; x < W; x++, o += 4) for (let c = 0; c < 4; c++) px[o + c] = sc[x + c * W];
  }
  const ex = Float32Array.from({ length: 256 }, (_, i) => (i ? 2 ** (i - 136) : 0)), lum = (o) => (px[o] * 0.2126 + px[o + 1] * 0.7152 + px[o + 2] * 0.0722) * ex[px[o + 3]];
  // Mittlere Helligkeit der oberen Halbkugel, danach Schwerpunkt der hellsten Stelle
  const gw = 512, bs = W / gw, grid = new Float32Array(gw * gw / 2);
  let sum = 0, w = 0, top = 0, gi = 0;
  for (let y = 0; y < H / 2; y++) { const ce = Math.cos((0.5 - (y + 0.5) / H) * Math.PI); for (let x = 0; x < W; x += 2) { const L = lum((y * W + x) * 4); grid[((y / bs) | 0) * gw + ((x / bs) | 0)] += L; sum += Math.min(L, 1e3) * ce; w += ce; } }
  grid.forEach((v, i) => { if (v > top) { top = v; gi = i; } });
  const mx = ((gi % gw) + 0.5) * bs, my = (((gi / gw) | 0) + 0.5) * bs, R = (W / 60) | 0, y0 = Math.max(0, (my - R) | 0), y1 = Math.min(H / 2, my + R), at = (dx, y) => lum((y * W + (((mx + dx) | 0) % W + W) % W) * 4);
  let peak = 0, sx = 0, sy = 0, sw = 0;
  for (let y = y0; y < y1; y++) for (let dx = -R; dx <= R; dx++) peak = Math.max(peak, at(dx, y));
  for (let y = y0; y < y1; y++) for (let dx = -R; dx <= R; dx++) { const L = at(dx, y); if (L > peak * 0.35) { sx += (mx + dx) * L; sy += y * L; sw += L; } }
  const az = (((((sx / sw) / W) % 1) + 1) % 1 - 0.5) * 2 * Math.PI, el = (0.5 - (sy / sw + 0.5) / H) * Math.PI;
  const s = 0.55 / (sum / w), b = Buffer.allocUnsafe(W * H * 3), enc = (x) => (x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055), lut = Uint8Array.from({ length: 65537 }, (_, i) => Math.round(enc((i / 65536) ** 2) * 255));
  for (let i = 0, o = 0, q = 0; i < W * H; i++, o += 4, q += 3) { const e = ex[px[o + 3]] * s; for (let c = 0; c < 3; c++) { const v = px[o + c] * e; b[q + c] = lut[(Math.sqrt(Math.min(0.985, v / (v + 4))) * 65536) | 0]; } }
  const f = path.join(OUT, `sky_${name}.webp`);
  await sharp(b, { raw: { width: W, height: H, channels: 3 }, limitInputPixels: false }).webp({ quality: 90, effort: 4, smartSubsample: true }).toFile(f);
  console.log(`sky_${name}.webp`, `${W}x${H}`, mb(f), `Sonne Azimut ${((az * 180) / Math.PI).toFixed(1)}°, Höhe ${((el * 180) / Math.PI).toFixed(1)}°`);
}

for (const [id, name] of [["kloppenheim_06_puresky", "gold"], ["kloofendal_48d_partly_cloudy_puresky", "noon"], ["belfast_sunset_puresky", "dusk"], ["overcast_soil_puresky", "storm"]]) await sky(id, name);
for (const [name, id, S, res, qc, qn] of [["rock", "dark_rock_02", 4096, "4k", 52, 62], ["sand", "gravelly_sand", 4096, "4k", 44, 52], ["peb", "ganges_river_pebbles", 2048, "2k", 55, 62], ["cliff", "rock_face_03", 2048, "2k", 52, 60]]) {
  await color(`${name}_c.avif`, S, await scan(id, "diff", res), qc);
  const n = await scan(id, "nor_gl", res);
  await pack(`${name}_n.avif`, S, [[n, 0], [n, 1], [await scan(id, "disp", res), 0]], qn);
}
const red = await acg("PaintedMetal004", "4K", ["Metalness", "NormalGL"]), white = await acg("PaintedMetal012", "4K", ["Color", "Metalness", "Roughness"]);
await pack("paint_a.avif", 4096, [[red.Metalness, 0], [white.Color, 2, (v) => 255 - v], [white.Roughness, 0]], 58);
await pack("paint_n.avif", 2048, [[red.NormalGL, 0], [red.NormalGL, 1], [white.Metalness, 0]], 64);
for (const [name, id, q] of [["brush_n", "Metal009", 62], ["cast_n", "Metal005", 60]]) { const m = await acg(id, "2K", ["NormalGL", "Roughness"]); await pack(`${name}.avif`, 2048, [[m.NormalGL, 0], [m.NormalGL, 1], [m.Roughness, 0]], q); }
console.log("fertig:", fs.readdirSync(OUT).length, "Dateien");
