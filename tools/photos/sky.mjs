// Bereitet die Himmel aus Poly Haven (CC0) für das Spiel auf: src/assets/sky/<kurzname>.webp und index.json.
// Aufruf außerhalb des Projekts mit sharp:   npm i --prefix /tmp/sky sharp && node tools/photos/sky.mjs [kurzname …]
// Kurve: b = x / (x + 4), danach sRGB. Umkehrung im Shader: x = 4b / (1 - b). Mittlere Helligkeit der oberen Halbkugel = 0,55.
// Gespeichert wird nur v = 0 … 0,53125 (Zenit bis 5,6° unter den Horizont), der Rest wäre Boden und kommt aus der Welt.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..');
const sharp = createRequire(process.env.SHARP_DIR ? path.join(process.env.SHARP_DIR, 'x.js') : '/tmp/sky/x.js')('sharp');
const RAW = process.env.RAW ?? '/tmp/sky/raw', OUT = path.join(root, 'src/assets/sky');
for (const d of [RAW, OUT]) fs.mkdirSync(d, { recursive: true });
sharp.cache(false); sharp.concurrency(1);

/** kurzname: [Poly-Haven-ID, Sonne sichtbar] – ohne sichtbare Sonne behält die Welt ihren eigenen Sonnenstand */
export const SKIES = {
  dry_dawn: ['syferfontein_6d_clear_puresky', 1], dry_day: ['syferfontein_18d_clear_puresky', 1], dry_dusk: ['qwantani_sunset_puresky', 1], night_clear: ['qwantani_night_puresky', 0], haze: ['kloofendal_28d_misty_puresky', 1],
  gold: ['kloppenheim_06_puresky', 1], violet: ['belfast_sunset_puresky', 1],
  snow_dawn: ['snow_field_2_puresky', 1], snow_day: ['snow_field_puresky', 1], snow_dusk: ['qwantani_dusk_1_puresky', 0], night_moon: ['qwantani_moon_noon_puresky', 0], overcast: ['kloofendal_overcast_puresky', 0],
  soil: ['overcast_soil_puresky', 0], sulphur: ['industrial_sunset_02_puresky', 1], night_blue: ['kloppenheim_02_puresky', 0], murk: ['mud_road_puresky', 0],
  ash_day: ['wasteland_clouds_puresky', 1], ash_dusk: ['industrial_sunset_puresky', 1], night_ash: ['kloppenheim_07_puresky', 0],
  mist: ['kloofendal_misty_morning_puresky', 0], cumulus: ['kloofendal_48d_partly_cloudy_puresky', 1], amber: ['evening_road_01_puresky', 1], night_rise: ['qwantani_moonrise_puresky', 0],
  sea_day: ['table_mountain_2_puresky', 1], sea_dusk: ['rosendal_park_sunset_puresky', 1],
  frost_dawn: ['qwantani_dawn_puresky', 1], frost_dusk: ['qwantani_dusk_2_puresky', 0],
};
const CROP = 0.53125;

async function hdr(id) {
  const f = path.join(RAW, `${id}_4k.hdr`);
  if (!fs.existsSync(f)) {
    const r = await fetch(`https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/4k/${id}_4k.hdr`, { headers: { 'user-agent': 'race-sky-tool' } });
    if (!r.ok) throw new Error(`${id}: HTTP ${r.status}`);
    fs.writeFileSync(`${f}.part`, Buffer.from(await r.arrayBuffer())); fs.renameSync(`${f}.part`, f);
  }
  const b = fs.readFileSync(f); let p = 0, l;
  const line = () => { let s = ''; while (b[p] !== 10) s += String.fromCharCode(b[p++]); p++; return s; };
  do l = line(); while (!/^-Y/.test(l));
  const [, H, W] = l.match(/-Y (\d+) \+X (\d+)/).map(Number), px = new Float32Array(W * H * 3), sc = new Uint8Array(W * 4);
  for (let y = 0; y < H; y++) {
    if (b[p] !== 2 || b[p + 1] !== 2) throw new Error(`${id}: altes RLE-Format`);
    p += 4;
    for (let q = 0; q < W * 4;) { let n = b[p++]; if (n > 128) { n -= 128; sc.fill(b[p++], q, q + n); q += n; } else for (; n > 0; n--) sc[q++] = b[p++]; }
    for (let x = 0, o = y * W * 3; x < W; x++, o += 3) { const e = sc[x + W * 3], k = e ? 2 ** (e - 136) : 0; px[o] = sc[x] * k; px[o + 1] = sc[x + W] * k; px[o + 2] = sc[x + W * 2] * k; }
  }
  return { W, H, px };
}
const lum = (r, g, b) => r * 0.2126 + g * 0.7152 + b * 0.0722, r4 = (v) => +v.toPrecision(4);

async function bake(name, [id, sunny]) {
  const { W, H, px } = await hdr(id), mean = [0, 0, 0], hor = [0, 0, 0], zen = [0, 0, 0]; let mw = 0, hw = 0, zw = 0, sum = 0;
  // Grundhelligkeit ohne Sonnenscheibe: Ausreißer über dem 40-fachen Mittel zählen nur gedeckelt
  for (let y = 0; y < H / 2; y += 2) { const ce = Math.cos((0.5 - (y + 0.5) / H) * Math.PI); for (let x = 0; x < W; x += 2) { const o = (y * W + x) * 3; sum += Math.min(lum(px[o], px[o + 1], px[o + 2]), 50) * ce; mw += ce; } }
  const cap = (sum / mw) * 8; mw = 0; let best = 0, by = 0, bx = 0;
  for (let y = 0; y < H / 2; y++) {
    const el = (0.5 - (y + 0.5) / H) * 180, ce = Math.cos((el * Math.PI) / 180);
    for (let x = 0; x < W; x++) {
      const o = (y * W + x) * 3, L = lum(px[o], px[o + 1], px[o + 2]), k = L > cap ? cap / L : 1;
      if (L > best) { best = L; by = y; bx = x; }
      if (x & 1 || y & 1) continue;
      for (let c = 0; c < 3; c++) { const v = px[o + c] * k; mean[c] += v * ce; if (el < 7) hor[c] += v; if (el > 45) zen[c] += v * ce; }
      mw += ce; if (el < 7) hw++; if (el > 45) zw += ce;
    }
  }
  // Schwerpunkt der Sonne in 3D, damit der Übergang bei Azimut 0 nicht stört
  const dir = (x, y) => { const a = ((x + 0.5) / W - 0.5) * 2 * Math.PI, e = (0.5 - (y + 0.5) / H) * Math.PI; return [Math.cos(e) * Math.cos(a), Math.sin(e), Math.cos(e) * Math.sin(a)]; };
  const R = Math.round(W / 90), v = [0, 0, 0];
  for (let y = Math.max(0, by - R); y < Math.min(H / 2, by + R); y++) for (let dx = -R; dx <= R; dx++) { const x = (bx + dx + W) % W, o = (y * W + x) * 3, L = lum(px[o], px[o + 1], px[o + 2]); if (L > best * 0.3) { const q = dir(x, y); for (let c = 0; c < 3; c++) v[c] += q[c] * L; } }
  const vl = Math.hypot(...v), az = Math.atan2(v[2], v[0]), el = Math.asin(v[1] / vl);
  const m = mean.map((q) => q / mw), s = 0.55 / lum(...m), h = Math.round(H * CROP), out = Buffer.allocUnsafe(W * h * 3);
  const enc = (x) => (x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055), lut = Uint8Array.from({ length: 65537 }, (_, i) => Math.round(enc((i / 65536) ** 2) * 255));
  for (let i = 0; i < out.length; i++) { const q = px[i] * s; out[i] = lut[(Math.sqrt(Math.min(0.985, q / (q + 4))) * 65536) | 0]; }
  const f = path.join(OUT, `${name}.webp`);
  await sharp(out, { raw: { width: W, height: h, channels: 3 } }).webp({ quality: 93, effort: 5, smartSubsample: true }).toFile(f);
  const info = { id, sun: sunny ? [r4((az * 180) / Math.PI), r4((el * 180) / Math.PI)] : null, mean: m.map((q) => r4(q * s)), hor: hor.map((q) => r4((q / hw) * s)), zen: zen.map((q) => r4((q / zw) * s)) };
  console.log(name.padEnd(12), `${W}x${h}`, `${(fs.statSync(f).size / 1024) | 0} KB`.padStart(7), 'Sonne', sunny ? `${info.sun[0]}° / ${info.sun[1]}°` : 'keine', `(hellste Stelle ${((el * 180) / Math.PI).toFixed(1)}°, ${(best * s).toFixed(0)}x)`);
  return info;
}

/** Wolkigkeit 0 … 1: örtlicher Helligkeitskontrast (Blenden) oberhalb von 12° Höhe. Klare Himmel liegen bei 0,05 bis 0,08, Quellwolken bei 0,40. Ohne sichtbare Sonne gibt es keine Wolkenschatten. */
async function clouds(name, sunny) {
  if (!sunny) return 0;
  const W = 512, H = 136, R = 14, lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), { data } = await sharp(path.join(OUT, `${name}.webp`)).resize(W, H, { kernel: 'cubic' }).removeAlpha().raw().toBuffer({ resolveWithObject: true }), L = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) { const f = (k) => { const b = lin(data[i * 3 + k] / 255); return (4 * b) / Math.max(0.0152, 1 - b); }; L[i] = Math.log2(Math.max(1e-3, lum(f(0), f(1), f(2)))); }
  const rows = Math.round(((0.5 - 12 / 180) / CROP) * H); let s = 0, w = 0;
  for (let y = 4; y < rows; y++) { const ce = Math.cos((0.5 - ((y + 0.5) / H) * CROP) * Math.PI); for (let x = 0; x < W; x += 2) { let m = 0, c = 0; for (let dy = -R; dy <= R; dy += 7) for (let dx = -R; dx <= R; dx += 7) { const yy = y + dy; if (yy >= 0 && yy < rows) { m += L[yy * W + ((x + dx + W) % W)]; c++; } } s += Math.min(1.5, Math.abs(L[y * W + x] - m / c)) * ce; w += ce; } }
  return r4(Math.min(1, Math.max(0, (s / w - 0.09) / 0.25)));
}

const idx = path.join(OUT, 'index.json'), done = fs.existsSync(idx) ? JSON.parse(fs.readFileSync(idx, 'utf8')) : {}, only = process.argv.slice(2);
for (const [name, def] of Object.entries(SKIES)) {
  if (only.length ? !only.includes(name) : done[name] && fs.existsSync(path.join(OUT, `${name}.webp`))) continue;
  done[name] = await bake(name, def);
  fs.writeFileSync(idx, JSON.stringify(Object.fromEntries(Object.keys(SKIES).filter((k) => done[k]).map((k) => [k, done[k]])), null, 1) + '\n');
}
for (const [name, def] of Object.entries(SKIES)) if (done[name] && done[name].clouds === undefined) done[name].clouds = await clouds(name, def[1]);
fs.writeFileSync(idx, JSON.stringify(Object.fromEntries(Object.keys(SKIES).filter((k) => done[k]).map((k) => [k, done[k]])), null, 1) + '\n');
const total = fs.readdirSync(OUT).filter((n) => n.endsWith('.webp')).reduce((a, n) => a + fs.statSync(path.join(OUT, n)).size, 0);
console.log(Object.keys(done).length, 'Himmel,', (total / 1e6).toFixed(2), 'MB');
