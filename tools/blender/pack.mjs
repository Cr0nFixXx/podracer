// `node tools/blender/pack.mjs src/assets/kits/tatooine.json`: packs the parts Blender has written more tightly, without any loss (2KY, 2026-12-28).
// The kit lies as text in the one script of the offline build. With 37 MB of it `npm run build` ran out of memory on a machine with 2 GB.
// gzip finds little in raw coordinates. Here every value is written as the difference to the one before it, bytes of the same kind lie side by
// side, and an index says how far back its corner was first used (the exporter numbers corners in the order of use, so most are 0).
// A packed part begins with "2:", others are the plain format of tatooine.py: both may stand in one file, `kits.ts` reads either. Run it again
// after every export; parts that are packed already stay as they are. Every part is unpacked again and compared before the file is written.
import fs from 'node:fs';
import zlib from 'node:zlib';

const file = process.argv[2]; if (!file) { console.error('Datei fehlt: node tools/blender/pack.mjs <kit.json>'); process.exit(2); }
const zig = d => ((d << 1) ^ (d >> 31)) >>> 0, zag = z => (z >>> 1) ^ -(z & 1);

/** header (n, m, box) · per axis low and high bytes of the zigzag differences · normals · material, edge, sky · index in three planes */
function pack(raw) {
  const v = new DataView(raw.buffer, raw.byteOffset, raw.byteLength), n = v.getUint32(0, true), m = v.getUint32(4, true), out = Buffer.alloc(32 + n * 12 + m * 3), at = 32 + n * 12, from = at + (4 - at % 4) % 4;
  raw.copy(out, 0, 0, 32); let o = 32;
  for (let a = 0; a < 3; a++) { let p = 0; for (let i = 0; i < n; i++) { const q = v.getUint16(32 + (i * 3 + a) * 2, true), z = zig(((q - p + 32768 & 65535) - 32768)); p = q; out[o + i] = z & 255; out[o + n + i] = z >> 8 & 255; } o += n * 2; }
  for (let a = 0; a < 6; a++) { const b = 32 + n * 6 + (a > 2 ? n * 3 : 0) + a % 3; let p = 0; for (let i = 0; i < n; i++) { const q = raw[b + i * 3]; out[o + i] = q - p & 255; p = q; } o += n; }
  let high = 0; for (let i = 0; i < m; i++) { const q = n > 65535 ? v.getUint32(from + i * 4, true) : v.getUint16(from + i * 2, true), d = high - q; if (d < 0) throw new Error('Ecken nicht in der Reihenfolge ihrer Nutzung'); if (!d) high++; out[o + i] = d & 255; out[o + m + i] = d >> 8 & 255; out[o + m * 2 + i] = d >> 16; }
  return out;
}
/** the same steps back, as in kits.ts */
function unpack(b) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), n = v.getUint32(0, true), m = v.getUint32(4, true), at = 32 + n * 12, from = at + (4 - at % 4) % 4, wide = n > 65535, out = Buffer.alloc(from + m * (wide ? 4 : 2)); b.copy(out, 0, 0, 32); let o = 32;
  for (let a = 0; a < 3; a++) { let p = 0; for (let i = 0; i < n; i++) { p = p + zag(b[o + i] | b[o + n + i] << 8) & 65535; out.writeUInt16LE(p, 32 + (i * 3 + a) * 2); } o += n * 2; }
  for (let a = 0; a < 6; a++) { const t = 32 + n * 6 + (a > 2 ? n * 3 : 0) + a % 3; let p = 0; for (let i = 0; i < n; i++) { p = p + b[o + i] & 255; out[t + i * 3] = p; } o += n; }
  let high = 0; for (let i = 0; i < m; i++) { const d = b[o + i] | b[o + m + i] << 8 | b[o + m * 2 + i] << 16, q = high - d; if (!d) high++; if (wide) out.writeUInt32LE(q, from + i * 4); else out.writeUInt16LE(q, from + i * 2); }
  return out;
}

const kit = JSON.parse(fs.readFileSync(file, 'utf8')), before = fs.statSync(file).size; let done = 0;
for (const [name, text] of Object.entries(kit.parts)) {
  if (text.startsWith('2:')) continue; const raw = zlib.gunzipSync(Buffer.from(text, 'base64')), n = raw.readUInt32LE(0), m = raw.readUInt32LE(4), at = 32 + n * 12, end = at + (4 - at % 4) % 4 + m * (n > 65535 ? 4 : 2), small = pack(raw);
  if (!unpack(small).equals(raw.subarray(0, end))) throw new Error(`${name}: nach dem Auspacken nicht gleich`);
  kit.parts[name] = '2:' + zlib.gzipSync(small, { level: 9 }).toString('base64'); done++;
}
fs.writeFileSync(file, JSON.stringify(kit)); console.log(`${done} Teile gepackt, ${(before / 1e6).toFixed(2)} -> ${(fs.statSync(file).size / 1e6).toFixed(2)} MB, verlustfrei`);
