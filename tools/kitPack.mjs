// Packt die Bausaetze aus Blender fuer den Bau (Issue #64, 01.01.2027). Ein Webhost nahm vom Bau nur rund 119 MiB an und liess den Rest still weg,
// 133 MiB davon waren Bausaetze. Verlustfrei: `src/game/kitPack.ts` gibt Byte fuer Byte zurueck, was in der JSON-Datei gepackt ist (Test `Bausatz:`).
//
// Warum das kleiner ist als gzip: Ein Netz ist fast ganz vorhersagbar. Jedes Dreieck haengt an einer Kante, die kurz davor schon da war, und seine neue
// Ecke liegt ungefaehr dort, wo das Nachbardreieck gespiegelt hinzeigt. Gespeichert wird nur die Nummer der Kante und der Fehler der Vorhersage.
//
// Aufbau der Datei: 'KP1\0' · Laenge des Verzeichnisses (u32) · Verzeichnis (JSON, deflate) · Bloecke. Das Verzeichnis traegt die JSON-Datei selbst,
// jeder gepackte Text darin ist durch `{"$":nummer}` ersetzt, und je Block [Laenge, Art, ...]. Arten: 0 roh · 1 Fels (rockParts.ts) · 2 Bauten (kits.ts) ·
// 3 Triebwerke (forge/cast.ts). Passt die Laenge eines Textes zu keiner Art, wird er roh gepackt: Ein neues Format geht nie kaputt, es wird nur nicht kleiner.
//   node tools/kitPack.mjs <quelle.json> <ziel.bin>        ein Bausatz, mit Zahlen
import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import zlib from 'node:zlib';

/** Aendert sich der Aufbau, aendert sich auch der Name im Zwischenspeicher (kitAssets.mjs). */
export const PACK_VERSION = 1;
export const RING = 85; // so viele Kanten zurueck reicht ein Byte: 85 * 3 Drehungen, 255 = keine gefunden

const squeeze = b => zlib.deflateRawSync(b, { level: 9, memLevel: 9 });
const guess = b => zlib.deflateRawSync(b, { level: 2, memLevel: 9 }).length; // (nur zum Vergleichen: dieselbe Wahl wie Stufe 9 in einem Bruchteil der Zeit)
const zig = (d, bits) => { const top = 1 << (bits - 1), full = (1 << bits) - 1; d &= full; return d & top ? (((full - d) << 1) | 1) & full : (d << 1) & full; };

/** Ein Netz: Anzahl der Ecken, Dreiecke und Spalten mit je einem Wert pro Ecke (`bits` 8, 16 oder 24). */
function packMesh(n, idx, cols) {
  const m = idx.length, tri = m / 3 | 0, seen = new Uint8Array(n), codes = new Uint8Array(tri), third = [], far = [], order = new Int32Array(n), from = new Int32Array(n * 3).fill(-1);
  const eu = new Int32Array(RING), ev = new Int32Array(RING), eo = new Int32Array(RING); let head = 0, held = 0, next = 0, met = 0;
  const push = (u, v, o) => { eu[head] = u; ev[head] = v; eo[head] = o; head = (head + 1) % RING; if (held < RING) held++; };
  const corner = (w, u, v, o) => {
    if (w === next) third.push(0); else { const d = next - w, z = d > 0 ? d * 2 - 1 : -d * 2; if (z < 255) third.push(z); else { third.push(255); far.push(z); } }
    if (!seen[w]) { seen[w] = 1; order[met] = w; from[met * 3] = u; from[met * 3 + 1] = v; from[met * 3 + 2] = o; met++; next = w + 1; }
  };
  for (let t = 0; t < tri; t++) {
    const c = [idx[t * 3], idx[t * 3 + 1], idx[t * 3 + 2]]; let hit = 255, e = 0;
    for (let k = 0; k < held && hit === 255; k++) { e = (head - 1 - k + RING) % RING; for (let r = 0; r < 3; r++) if (ev[e] === c[r] && eu[e] === c[(r + 1) % 3]) { hit = k * 3 + r; break; } }
    codes[t] = hit;
    if (hit === 255) { corner(c[0], -1, -1, -1); corner(c[1], c[0], -1, -1); corner(c[2], c[0], c[1], -1); push(c[0], c[1], c[2]); push(c[1], c[2], c[0]); push(c[2], c[0], c[1]); continue; }
    const r = hit % 3, a = c[r], b = c[(r + 1) % 3], w = c[(r + 2) % 3]; corner(w, a, b, eo[e]); push(b, w, a); push(w, a, b);
  }
  for (let t = tri * 3; t < m; t++) throw new Error('Netz mit unvollstaendigem Dreieck');
  for (let i = 0; i < n; i++) if (!seen[i]) { order[met] = i; met++; }
  // je Spalte die Vorhersage, die am wenigsten uebrig laesst: 0 gespiegelt ueber die Kante · 1 Mittel der Kante · 2 wie die erste Ecke der Kante
  const ways = [], planes = [];
  for (const { v, bits } of cols) {
    const full = bits === 24 ? 0xffffff : (1 << bits) - 1, half = (full + 1) / 2, sign = q => (q >= half ? q - full - 1 : q); let best = null;
    for (let way = 0; way < 3; way++) {
      const out = Array.from({ length: bits / 8 }, () => new Uint8Array(n)); let last = 0;
      for (let i = 0; i < n; i++) {
        const a = from[i * 3], b = from[i * 3 + 1], o = from[i * 3 + 2], w = order[i]; let p = last;
        if (o >= 0 && way === 0) p = v[a] + v[b] - v[o]; else if (b >= 0 && way < 2) p = (bits === 8 ? sign(v[a]) + sign(v[b]) : v[a] + v[b]) >> 1; else if (a >= 0) p = v[a];
        const z = zig(v[w] - p, bits); for (let q = 0; q < out.length; q++) out[q][i] = z >> (q * 8) & 255; last = v[w];
      }
      const all = Buffer.concat(out), size = guess(all); if (!best || size < best.size) best = { size, way, all };
    }
    ways.push(best.way); planes.push(best.all);
  }
  const wide = new Uint8Array(far.length * 3); far.forEach((z, i) => { wide[i] = z & 255; wide[far.length + i] = z >> 8 & 255; wide[far.length * 2 + i] = z >> 16; });
  return { head: [n, m, third.length, far.length, ...ways], data: Buffer.concat([codes, Uint8Array.from(third), wide, ...planes]) };
}

const row = (raw, at, n) => raw.subarray(at, at + n);
/** Spalten und Dreiecke aus der rohen Form lesen, je Art eine Fassung. Das Gegenstueck (`join…`) steht in src/game/kitPack.ts. */
function readRock(raw) {
  const n = raw.readUInt32LE(0), m = raw.readUInt32LE(4); if (raw.length !== 32 + n * 11 + m * 4) return null;
  let at = 32; const cols = [], next = k => { const r = row(raw, at, k); at += k; return r; };
  for (let a = 0; a < 3; a++) { const lo = next(n), hi = next(n), v = new Uint16Array(n); let q = 0; for (let i = 0; i < n; i++) v[i] = q = (q + lo[i] + hi[i] * 256) & 65535; cols.push({ v, bits: 16 }); }
  for (let a = 0; a < 5; a++) { const d = next(n), v = new Uint8Array(n); let q = 0; for (let i = 0; i < n; i++) v[i] = q = (q + d[i]) & 255; cols.push({ v, bits: 8 }); }
  const [a, b, c, d] = [next(m), next(m), next(m), next(m)], idx = new Int32Array(m); let q = 0;
  for (let i = 0; i < m; i++) { const z = a[i] + b[i] * 256 + c[i] * 65536 + d[i] * 16777216; q += z % 2 ? -(z + 1) / 2 : z / 2; if (q < 0 || q >= n) return null; idx[i] = q; }
  return { lead: raw.subarray(8, 32), meshes: [{ n, idx, cols }] };
}
function readKit(raw) {
  const n = raw.readUInt32LE(0), m = raw.readUInt32LE(4), at = 32 + n * 12, start = at + (4 - at % 4) % 4, wide = n > 65535 ? 4 : 2; if (raw.length !== start + m * wide) return null;
  for (let i = at; i < start; i++) if (raw[i]) return null;
  const cols = []; for (let a = 0; a < 3; a++) { const v = new Uint16Array(n); for (let i = 0; i < n; i++) v[i] = raw.readUInt16LE(32 + (i * 3 + a) * 2); cols.push({ v, bits: 16 }); }
  for (const base of [32 + n * 6, 32 + n * 9]) for (let a = 0; a < 3; a++) { const v = new Uint8Array(n); for (let i = 0; i < n; i++) v[i] = raw[base + i * 3 + a]; cols.push({ v, bits: 8 }); }
  const idx = new Int32Array(m); for (let i = 0; i < m; i++) if ((idx[i] = wide === 4 ? raw.readUInt32LE(start + i * 4) : raw.readUInt16LE(start + i * 2)) >= n) return null;
  return { lead: raw.subarray(8, 32), meshes: [{ n, idx, cols }] };
}
function readCast(raw, head) {
  if (!Array.isArray(head) || raw.length !== head.reduce((a, [, , n, m]) => a + n * 13 + m * 3, 0)) return null; let at = 0, ok = true;
  const steps = n => { const v = new Int32Array(n); let q = 0; for (let i = 0; i < n; i++) { const z = raw[at + i] | raw[at + n + i] << 8 | raw[at + 2 * n + i] << 16; q += z & 1 ? -((z + 1) >> 1) : z >> 1; v[i] = q; if (q < 0 || q > 65535) ok = false; } at += 3 * n; return v; };
  const meshes = head.map(([, , n, m]) => { const cols = [0, 1, 2].map(() => ({ v: steps(n), bits: 16 })); for (let a = 0; a < 4; a++) { cols.push({ v: row(raw, at, n), bits: 8 }); at += n; } const q = ok; ok = true; const idx = new Int32Array(m); let s = 0; for (let i = 0; i < m; i++) { const z = raw[at + i] | raw[at + m + i] << 8 | raw[at + 2 * m + i] << 16; s += z & 1 ? -((z + 1) >> 1) : z >> 1; idx[i] = s; if (s < 0 || s >= n) ok = false; } at += 3 * m; ok &&= q; return { n, idx, cols }; });
  return ok ? { lead: Buffer.alloc(0), meshes } : null;
}

/** Ein gepackter Text der JSON-Datei -> [Verzeichniseintrag, Block] */
function packText(text, head) {
  const zip = Buffer.from(text, 'base64'), gz = zip[0] === 0x1f && zip[1] === 0x8b, raw = gz ? zlib.gunzipSync(zip) : zlib.inflateSync(zip);
  for (const [kind, read] of gz ? [[1, readRock], [2, readKit]] : [[3, readCast]]) {
    const q = read(raw, head); if (!q) continue; const done = q.meshes.map(k => packMesh(k.n, k.idx, k.cols)), data = squeeze(Buffer.concat([q.lead, ...done.map(d => d.data)]));
    if (data.length < zip.length) return [[data.length, kind, ...done.map(d => d.head)], data];
  }
  const plain = squeeze(raw); return [[plain.length, 0], plain];
}
const PACKED = t => typeof t === 'string' && t.length > 40 && (t.startsWith('H4sI') || t.startsWith('eN') || t.startsWith('eJ') || t.startsWith('eA'));

export function packKit(json) {
  const list = [], blocks = [];
  const walk = (v, head) => {
    if (PACKED(v)) { const [entry, data] = packText(v, head); list.push(entry); blocks.push(data); return { $: list.length - 1 }; }
    if (Array.isArray(v)) return v.map((q, i) => walk(q, i === 1 ? v[0] : undefined)); // (Triebwerke: [Kopf, Text])
    return v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, q]) => [k, walk(q)])) : v;
  };
  const tree = walk(json), dir = squeeze(Buffer.from(JSON.stringify({ tree, list }))), lead = Buffer.alloc(8); lead.write('KP1\0', 0, 'latin1'); lead.writeUInt32LE(dir.length, 4);
  return Buffer.concat([lead, dir, ...blocks]);
}

const unpacked = t => { const zip = Buffer.from(t, 'base64'); return zip[0] === 0x1f ? zlib.gunzipSync(zip) : zlib.inflateSync(zip); };
/** Der Entpacker des Spiels liest das Ergebnis: Ein Bausatz, der nicht Byte fuer Byte zurueckkommt, verlaesst den Bau nicht. */
export async function checkKit(json, out) {
  const { build } = await import('esbuild'), r = await build({ entryPoints: [fileURLToPath(new URL('../src/game/kitPack.ts', import.meta.url))], bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'error' });
  const { openKit } = await import(`data:text/javascript;base64,${Buffer.from(r.outputFiles[0].contents).toString('base64')}`); let parts = 0;
  const same = (a, b, way) => {
    if (PACKED(a)) { parts++; if (!unpacked(a).equals(Buffer.from(b.now()))) throw new Error(`${way}: kommt nicht unveraendert zurueck`); return; }
    if (a && typeof a === 'object') { const k = Object.keys(a); if (k.join() !== Object.keys(b).join()) throw new Error(`${way}: andere Eintraege`); for (const q of k) same(a[q], b[q], `${way}/${q}`); } else if (a !== b) throw new Error(`${way}: ${b} statt ${a}`);
  };
  same(json, openKit(out.buffer.slice(out.byteOffset, out.byteOffset + out.length)), ''); return parts;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , from, to] = process.argv, t = Date.now(), text = readFileSync(from, 'utf8'), size = text.length, json = JSON.parse(text), out = packKit(json), parts = await checkKit(json, out);
  writeFileSync(`${to}.neu`, out); renameSync(`${to}.neu`, to); // (ein abgebrochener Lauf laesst nie eine halbe Datei liegen)
  console.log(`${from.split(/[\\/]/).pop()}: ${(size / 1e6).toFixed(1)} -> ${(out.length / 1e6).toFixed(1)} MB (${Math.round(out.length / size * 100)} %), ${parts} Teile unveraendert, ${((Date.now() - t) / 1000).toFixed(1)} s`);
}
