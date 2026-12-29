// Photo sets in two classes (plan step 1I). Needs `sharp` OUTSIDE the project and the internet:
//
//   npm i --prefix /tmp/pw sharp
//   SHARP_DIR=/tmp/pw node tools/photos/pbr.mjs            every set of the HQ class -> public/hq/<name>_{c,n,p,e}.avif + index.json
//   SHARP_DIR=/tmp/pw node tools/photos/pbr.mjs sand snow  only these
//   SHARP_DIR=/tmp/pw node tools/photos/pbr.mjs --uhd      the 4K class (sets in UHD_SETS) -> public/hq/4k/
//   SHARP_DIR=/tmp/pw node tools/photos/pbr.mjs --basis    src/assets/pbr/*.jpg -> *.avif beside it, with the error of every file
//
// 4K class (2026-12-29, issue #33): the same at 4096², for the texture step „Extrem“. Set by set as the worlds are rebuilt, the desert first.
// HQ class: colour and relief 2048², occlusion/roughness/height 1024², AVIF. Not part of the game file: fetched from the web server beside it
// (src/game/pbrTex.ts). All sources are CC0: Poly Haven (polyhaven.com/license) and ambientCG (docs.ambientcg.com/license).
// The basis (1024²) was made from the same scans by pbr.py and turned into AVIF on 2026-12-25.
import os from 'node:os';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

process.env.UV_THREADPOOL_SIZE = String(os.cpus().length); // (sharp works in the threads of Node, four unless told otherwise – and before it is loaded)
const sharp = [process.env.SHARP_DIR, '/root/pw', '/tmp/pw'].filter(Boolean).map(d => { try { return createRequire(path.join(d, 'x.js'))('sharp'); } catch { return null; } }).find(Boolean);
if (!sharp) { console.error('sharp fehlt: npm i --prefix /tmp/pw sharp'); process.exit(1); }
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..'), BASIS = path.join(ROOT, 'src/assets/pbr'), HQ = path.join(ROOT, 'public/hq'), RAW = (process.env.SCANS ?? '/tmp/scans') + (process.argv.includes('--uhd') ? '4k' : ''), UA = { 'user-agent': 'podracer-texture-fetch/1.0' };
const args = process.argv.slice(2), UHD = args.includes('--uhd'), SIZE = UHD ? 4096 : 2048, OUT = UHD ? path.join(HQ, '4k') : HQ, UHD_SETS = ['cliff', 'rock', 'gravel', 'cracked', 'sand', 'wash'], only = args.filter(a => !a.startsWith('--')); sharp.concurrency(1); sharp.cache(false);

/** name -> [source, id, quality of colour, of relief, of the rest]. Lower where the ground is busy: nobody sees the difference in gravel. */
const SETS = {
  sand: ['ph', 'aerial_beach_01'], rock: ['ph', 'sandstone_cracks'], cliff: ['ph', 'cliff_side'], cracked: ['ph', 'mud_cracked_dry_03'], ash: ['ph', 'burned_ground_01'], regolith: ['ph', 'moon_02'],
  mud: ['ph', 'brown_mud_02'], soil: ['ph', 'forest_floor'], gravel: ['ph', 'river_small_rocks'], plate: ['ph', 'metal_plate_02'], reef: ['ph', 'coast_land_rocks_01'],
  snow: ['acg', 'Snow010A'], powder: ['acg', 'Snow008A'], ice: ['acg', 'Ice003'], lava: ['acg', 'Lava001'],
};
const QUALITY = { c: 42, n: 40, p: 46, e: 50 };
/** The basis is raised file by file until it is this close to what it was made from (dB): fine-grained relief needs far more than snow. */
const BASIS_FROM = 56, BASIS_TO = 82, BASIS_PSNR = 34;

const get = async (url, file) => { if (fs.existsSync(file) && fs.statSync(file).size > 1000) return file; const r = await fetch(url, { headers: UA }); if (!r.ok) throw new Error(`${r.status} ${url}`); fs.writeFileSync(file, Buffer.from(await r.arrayBuffer())); return file; };
/** the five or six pictures of a scan as files: c n r h ao e */
async function scan(name) {
  const [from, id] = SETS[name], dir = path.join(RAW, name), at = k => path.join(dir, `${k}.src`); fs.mkdirSync(dir, { recursive: true });
  if (from === 'ph') {
    if (!fs.existsSync(at('c'))) {
      const list = await (await fetch(`https://api.polyhaven.com/files/${id}`, { headers: UA })).json();
      for (const [map, k] of [['Diffuse', 'c'], ['nor_gl', 'n'], ['Rough', 'r'], ['Displacement', 'h'], ['AO', 'ao']]) { const f = list[map]?.[UHD ? '4k' : '2k'], u = f?.jpg?.url ?? f?.png?.url; if (u) await get(u, at(k)); }
    }
  } else if (!fs.existsSync(at('c'))) {
    const zip = await get(`https://ambientcg.com/get?file=${id}_${UHD ? 4 : 2}K-JPG.zip`, path.join(dir, 'z.zip'));
    for (const [map, k] of [['Color', 'c'], ['NormalGL', 'n'], ['Roughness', 'r'], ['Displacement', 'h'], ['AmbientOcclusion', 'ao'], ['Emission', 'e']]) try { fs.writeFileSync(at(k), execFileSync('unzip', ['-p', zip, `*_${map}.jpg`], { maxBuffer: 1 << 28 })); } catch { /* the set has no such picture */ }
    fs.rmSync(zip);
  }
  return Object.fromEntries(['c', 'n', 'r', 'h', 'ao', 'e'].filter(k => fs.existsSync(at(k)) && fs.statSync(at(k)).size > 0).map(k => [k, at(k)]));
}
const plain = f => sharp(f).removeAlpha().toColourspace('srgb');
const avif = (k, quality) => ({ quality, effort: 4, chromaSubsampling: k === 'c' || k === 'e' ? '4:2:0' : '4:4:4' });
const grey = async (f, fill, n) => (f ? sharp(f).removeAlpha().greyscale().resize(n, n, { kernel: 'lanczos3' }).raw().toBuffer() : Buffer.alloc(n * n, fill));
/** occlusion, roughness and height as the three channels of one picture */
async function rest(s, n) { const ch = await Promise.all([grey(s.ao, 255, n), grey(s.r, 200, n), grey(s.h, 128, n)]), b = Buffer.alloc(n * n * 3); for (let i = 0; i < n * n; i++) for (let k = 0; k < 3; k++) b[i * 3 + k] = ch[k][i]; return sharp(b, { raw: { width: n, height: n, channels: 3 } }); }

async function hqSet(name) {
  const s = await scan(name), out = {}, put = async (k, p) => { out[k] = (await p.avif(avif(k, QUALITY[k])).toFile(path.join(OUT, `${name}_${k}.avif`))).size; };
  await put('c', plain(s.c).resize(SIZE, SIZE, { kernel: 'lanczos3' })); await put('n', plain(s.n).resize(SIZE, SIZE, { kernel: 'lanczos3' })); await put('p', await rest(s, SIZE / 2));
  if (s.e) await put('e', plain(s.e).resize(SIZE / 2, SIZE / 2));
  console.log(name.padEnd(9), Object.entries(out).map(([k, v]) => `${k} ${Math.round(v / 1024)}`).join(' · '), 'KB'); return Object.values(out).reduce((a, b) => a + b, 0);
}
/** The ground of the two sand worlds is our own mix and has no scan in 2K. Its large forms stay, and what lies between two of its pixels comes
 *  from the sand scan it was mixed with. */
async function wash() {
  const s = await scan('sand'), out = {}, src = k => (UHD ? path.join(HQ, `wash_${k}.avif`) : path.join(BASIS, fs.existsSync(path.join(BASIS, `wash_${k}.avif`)) ? `wash_${k}.avif` : `wash_${k}.jpg`)); // (each class adds the octave the one below it does not have)
  for (const [k, file, share, n] of [['c', s.c, 0.75, SIZE], ['n', s.n, 0.85, SIZE]]) {
    const big = await plain(src(k)).resize(n, n, { kernel: 'cubic' }).raw().toBuffer(), fine = await plain(file).resize(n, n, { kernel: 'lanczos3' }).raw().toBuffer(), soft = await plain(file).resize(n / 2, n / 2, { kernel: 'lanczos3' }).toBuffer().then(b => sharp(b).resize(n, n, { kernel: 'cubic' }).raw().toBuffer());
    for (let i = 0; i < big.length; i++) big[i] = Math.max(0, Math.min(255, Math.round(big[i] + (fine[i] - soft[i]) * share)));
    out[k] = (await sharp(big, { raw: { width: n, height: n, channels: 3 } }).avif(avif(k, QUALITY[k])).toFile(path.join(OUT, `wash_${k}.avif`))).size;
  }
  out.p = (await plain(src('p')).resize(SIZE / 2, SIZE / 2, { kernel: 'cubic' }).avif(avif('p', QUALITY.p)).toFile(path.join(OUT, 'wash_p.avif'))).size;
  console.log('wash     ', Object.entries(out).map(([k, v]) => `${k} ${Math.round(v / 1024)}`).join(' · '), 'KB'); return Object.values(out).reduce((a, b) => a + b, 0);
}
const pool = async (list, n, work) => { const q = [...list], out = []; await Promise.all(Array.from({ length: n }, async () => { while (q.length) out.push(await work(q.shift())); })); return out; };

if (args.includes('--basis')) {
  const raw = f => sharp(f).removeAlpha().raw().toBuffer(), files = fs.readdirSync(BASIS).filter(f => f.endsWith('.jpg')); let before = 0, after = 0, worst = 99;
  await pool(files, 8, async f => {
    const k = f.split('_')[1][0], from = path.join(BASIS, f), to = from.replace('.jpg', '.avif'), a = await raw(from); let q = BASIS_FROM, psnr = 0;
    for (; ; q += 5) {
      await sharp(from).avif(avif(k, q)).toFile(to); const b = await raw(to); let s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - b[i]) ** 2;
      psnr = 10 * Math.log10(65025 / Math.max(1e-9, s / a.length)); if (psnr >= BASIS_PSNR || q + 5 > BASIS_TO) break;
    }
    worst = Math.min(worst, psnr);
    before += fs.statSync(from).size; after += fs.statSync(to).size; console.log(f.padEnd(16), `${Math.round(fs.statSync(from).size / 1024)} -> ${Math.round(fs.statSync(to).size / 1024)} KB, Güte ${q}, PSNR ${psnr.toFixed(1)} dB`);
  });
  console.log(`${files.length} Dateien, ${(before / 1e6).toFixed(2)} -> ${(after / 1e6).toFixed(2)} MB, kleinster PSNR ${worst.toFixed(1)} dB`);
} else {
  fs.mkdirSync(OUT, { recursive: true });
  const names = (UHD ? UHD_SETS : [...Object.keys(SETS), 'wash']).filter(n => !only.length || only.includes(n)), sum = (await pool(names, UHD ? 3 : 9, n => (n === 'wash' ? wash() : hqSet(n)))).reduce((a, b) => a + b, 0);
  // one index for both classes, so that the game asks once
  const list = dir => { const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith('.avif')).sort() : [], sets = {}, hash = crypto.createHash('sha1'); for (const f of files) { const [n, k] = f.replace('.avif', '').split('_'); sets[n] = [...(sets[n] ?? ''), k].sort((a, b) => 'cnpe'.indexOf(a) - 'cnpe'.indexOf(b)).join(''); hash.update(f).update(fs.readFileSync(path.join(dir, f))); } return { files, sets, rev: hash.digest('hex').slice(0, 10) }; };
  const hq = list(HQ), uhd = list(path.join(HQ, '4k')), files = (UHD ? uhd : hq).files;
  fs.writeFileSync(path.join(HQ, 'index.json'), JSON.stringify({ rev: hq.rev, size: 2048, sets: hq.sets, ...(uhd.files.length ? { uhd: { rev: uhd.rev, size: 4096, sets: uhd.sets } } : {}) }, null, 1) + '\n');
  console.log(`${names.length} Sätze, ${(sum / 1e6).toFixed(1)} MB; im Ordner ${files.length} Dateien, ${(files.reduce((a, f) => a + fs.statSync(path.join(OUT, f)).size, 0) / 1e6).toFixed(1)} MB`);
}
