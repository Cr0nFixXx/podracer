// Vite-Erweiterungen fuer die Bauten mit vielen Dateien (`npm run build`, `npm run build:web`). Alle drei halten den Bau klein genug fuer eine Maschine mit
// 2 GB (Issue #49, 31.12.2026): Der Speicher von Node lief beim Einlesen voll, bei 986 von 1.080 MB.
//
// `kitAssets`: ein Bausatz aus Blender (`src/assets/kits/*.json`) wird eine eigene Datei statt ein Teil des Skripts. Der Import liefert dann ihre
// Adresse, `kitData` in src/game/kitFile.ts laedt sie. Gilt fuer jeden Bausatz, auch fuer kuenftige (`triebwerk` aus Teil 3). Die Daten laufen NICHT
// durch den Buendler: Er bekommt einen Platzhalter mit dem fertigen Namen, am Ende wird die Datei kopiert. Vorher lagen 110 MB Text bis zum Schluss im
// Speicher, dazu bei jeder Datei das Mehrfache fuer `JSON.parse`.
// Grosse Bausaetze werden dabei in Stuecke geteilt (Issue #57, 01.01.2027): Viele Webhosts lassen zu grosse Dateien beim Hochladen still weg, bei Cloudflare
// Pages ist bei 25 MiB Schluss. `fels` (49 MB) und `tatooine` (46 MB) fehlten dann auf dem Server, und kein Rennen startete mehr.
// Gemessen am Host des Auftraggebers (Issue #64, 01.01.2027): Er nimmt zusammen rund 119 MiB und laesst den Rest in der Reihenfolge der Namen weg.
// Deshalb werden die Bausaetze vorher gepackt (tools/kitPack.mjs): 133 -> 63 MiB, ohne Verlust.
// `workerFiles`: ein Worker mit eigener Datei (`import W from './x?worker'`) wird von esbuild gebuendelt. Vite macht daraus einen zweiten vollstaendigen Bau
// neben dem ersten: Der Fels-Worker traegt ganz Three.js, das waren 850 MB auf einen Schlag. Eingebettete (`?worker&inline`) sind klein und bleiben bei Vite.
// `iconFiles`: aus `import { X } from 'lucide-react'` wird der Import der einen Datei. Das Paket fuehrt rund 2.000 Symbole, wir benutzen 15.
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, readSync, readdirSync, rmSync, statSync, writeSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { PACK_VERSION } from './kitPack.mjs';

/** Liest die Datei in Stuecken: Kennung fuer den Namen und eine Probe, ob sie vollstaendig ist (bricht hier ab, nicht erst im Spiel). */
function weigh(file) {
  const fd = openSync(file, 'r'), piece = Buffer.allocUnsafe(1 << 20), hash = createHash('sha256'); let depth = 0, text = false, skip = false, ends = 0, size = 0;
  try {
    for (let n; (n = readSync(fd, piece, 0, piece.length, null)) > 0;) {
      hash.update(piece.subarray(0, n)); size += n;
      for (let i = 0; i < n; i++) {
        const c = piece[i];
        if (text) { if (skip) skip = false; else if (c === 92) skip = true; else if (c === 34) text = false; continue; }
        if (c === 34) text = true; else if (c === 123 || c === 91) depth++; else if (c === 125 || c === 93) { if (--depth === 0) ends++; if (depth < 0) throw new Error(`${file}: Klammer zu viel`); }
      }
    }
  } finally { closeSync(fd); }
  if (!size || text || depth || ends !== 1) throw new Error(`${file}: kein vollstaendiges JSON (${size} Bytes, Tiefe ${depth})`);
  return hash.digest('hex').slice(0, 10);
}

/** So gross wird eine Datei hoechstens, in Bytes. Alle uebrigen Dateien im Bau sind ohnehin kleiner. */
export const KIT_PART = 4 << 20;
function copyPart(file, to, start, end) {
  const src = openSync(file, 'r'), dst = openSync(to, 'w'), piece = Buffer.allocUnsafe(1 << 20);
  try { for (let at = start; at < end;) { const n = readSync(src, piece, 0, Math.min(piece.length, end - at), at); if (!n) throw new Error(`${file}: endet vor Byte ${end}`); for (let i = 0; i < n;) i += writeSync(dst, piece, i, n - i); at += n; } } finally { closeSync(src); closeSync(dst); }
}

/** Der gepackte Bausatz. Gepackt wird nur, was neu ist (rund 75 s fuer alle), in einem eigenen Prozess: Sein Speicher ist danach wieder frei. */
const CACHE = fileURLToPath(new URL('../node_modules/.cache/podracer-bausaetze/', import.meta.url));
function packed(file, hash) {
  const name = path.basename(file, '.json'), stem = `${name}-${hash}-v${PACK_VERSION}.bin`, to = path.join(CACHE, stem); if (existsSync(to)) return to;
  mkdirSync(CACHE, { recursive: true }); for (const old of readdirSync(CACHE)) if (old.startsWith(`${name}-`)) rmSync(path.join(CACHE, old), { force: true });
  const r = spawnSync(process.execPath, ['--max-old-space-size=900', fileURLToPath(new URL('./kitPack.mjs', import.meta.url)), file, to], { stdio: ['ignore', 'inherit', 'inherit'] });
  if (r.status !== 0 || !existsSync(to)) throw new Error(`${file}: Bausatz liess sich nicht packen (${r.signal ?? r.status})`); return to;
}

/** Endung der gepackten Dateien. Kein Font, sondern eine Endung, die der Host des Auftraggebers nachweislich unveraendert ausliefert (01.01.2027, sieben
 *  Schriften byteweise verglichen). Eine unbekannte wie `.bin` hat er nie ausgeliefert: Liest er sie als Text ein, kaeme der Bausatz beschaedigt an. */
export const KIT_TYPE = 'woff2';
const MARK = '\0bausatz:';
export function kitAssets() {
  let serve = false; const kits = new Map(); // Name im Bau -> [Quelldatei, Anfang, Ende]
  return {
    name: 'bausaetze-als-dateien', enforce: 'pre',
    configResolved(c) { serve = c.command === 'serve'; },
    buildStart() { kits.clear(); },
    async resolveId(source, importer) {
      if (serve || !/[\\/]kits[\\/][\w-]+\.json$/.test(source)) return null;
      const r = await this.resolve(source, importer, { skipSelf: true }); return r && MARK + r.id.replace(/\.json$/, ''); // (ohne Endung: Vites JSON-Schritt laesst sie dann in Ruhe)
    },
    load(id) {
      if (!id.startsWith(MARK)) return null;
      const from = `${id.slice(MARK.length)}.json`, hash = weigh(from), file = packed(from, hash), stem = `assets/${path.basename(from, '.json')}-${hash}v${PACK_VERSION}`, size = statSync(file).size, refs = [];
      for (let at = 0; at < size; at += KIT_PART) { const fileName = `${stem}${size > KIT_PART ? `.${refs.length}` : ''}.${KIT_TYPE}`; kits.set(fileName, [file, at, Math.min(size, at + KIT_PART)]); refs.push(this.emitFile({ type: 'asset', fileName, source: '{}' })); }
      return { code: `export default [${refs.map(r => `import.meta.ROLLUP_FILE_URL_${r}`).join(', ')}].join(' ');`, map: null }; // (in einer Adresse steht nie ein Leerzeichen)
    },
    writeBundle(o) { for (const [name, [file, start, end]] of kits) copyPart(file, path.join(o.dir, name), start, end); },
  };
}

const HELPER = '\0worker:', NO_KIT = 'BAUSATZ_IM_WORKER';
// (Der Fels-Worker importiert Dateien, die die Bausaetze importieren, benutzt sie aber nicht. esbuild laese dafuer 110 MB ein und wuerfe sie wieder weg)
const withoutKits = { name: 'ohne-bausaetze', setup(b) { b.onLoad({ filter: /[\\/]kits[\\/][\w-]+\.json$/ }, () => ({ contents: `export default '${NO_KIT}';`, loader: 'js' })); } };
export function workerFiles() {
  let conf = null;
  return {
    name: 'worker-als-dateien', enforce: 'pre', apply: 'build',
    configResolved(c) { conf = c; },
    async resolveId(source, importer) { if (!/\?worker$/.test(source)) return null; const r = await this.resolve(source.replace(/\?worker$/, ''), importer, { skipSelf: true }); return r && HELPER + r.id; },
    async load(id) {
      if (!id.startsWith(HELPER)) return null; const file = id.slice(HELPER.length), env = conf.env ?? {};
      // (dieselben Ziele wie Vite. Ein Bild oder Bausatz in einem Worker hat hier keinen Weg und bricht den Bau ab, statt still zu fehlen)
      const r = await build({ entryPoints: [file], bundle: true, write: false, format: 'iife', platform: 'browser', minify: true, legalComments: 'none', charset: 'utf8', logLevel: 'warning', plugins: [withoutKits], target: conf.build.target || undefined, alias: { '@': path.join(conf.root, 'src') }, define: { 'import.meta.env.DEV': 'false', 'import.meta.env.PROD': 'true', 'import.meta.env.MODE': JSON.stringify(conf.mode), 'import.meta.env.BASE_URL': JSON.stringify(env.BASE_URL ?? conf.base) } });
      if (r.outputFiles[0].text.includes(NO_KIT)) this.error(`${file}: Der Worker benutzt jetzt einen Bausatz. Dafuer fehlt ihm der Weg zur Datei, siehe workerFiles in tools/kitAssets.mjs`);
      const ref = this.emitFile({ type: 'asset', name: `${path.basename(file).replace(/\.\w+$/, '')}.js`, source: r.outputFiles[0].contents });
      return { code: `export default function WorkerWrapper(options) { return new Worker(import.meta.ROLLUP_FILE_URL_${ref}, { name: options?.name }); }`, map: null };
    },
  };
}

export function iconFiles() {
  let from = null; // Name -> Datei, aus dem Verzeichnis des Pakets selbst: Schreibweise und Zweitnamen lassen sich nicht erraten
  const table = () => {
    if (from) return from; from = new Map();
    const pkg = createRequire(import.meta.url).resolve('lucide-react/package.json'), dir = path.dirname(pkg), main = JSON.parse(readFileSync(pkg, 'utf8')).module, base = path.posix.dirname(main);
    for (const [, names, file] of readFileSync(path.join(dir, main), 'utf8').matchAll(/export\s*\{([^}]*)\}\s*from\s*['"]\.\/(icons\/[^'"]+)['"]/g)) for (const n of names.split(',')) { const m = /default\s+as\s+(\w+)/.exec(n); if (m) from.set(m[1], path.posix.join('lucide-react', base, file)); }
    return from;
  };
  return {
    name: 'einzelne-symbole', enforce: 'pre', apply: 'build',
    transform(code, id) {
      if (id.includes('node_modules') || !code.includes('lucide-react')) return null;
      const out = code.replace(/import\s*\{([^}]*)\}\s*from\s*(['"])lucide-react\2;?/g, (whole, list) => {
        const files = [], rest = [];
        for (const one of list.split(',').map(t => t.trim()).filter(Boolean)) { const [, type, name, as] = /^(type\s+)?(\w+)(?:\s+as\s+(\w+))?$/.exec(one) ?? [], file = !type && table().get(name); if (file) files.push(`import ${as ?? name} from '${file}';`); else rest.push(one); }
        return files.length ? files.join(' ') + (rest.length ? ` import { ${rest.join(', ')} } from 'lucide-react';` : '') : whole; // (was keine eigene Datei hat, bleibt wie es war)
      });
      return out === code ? null : { code: out, map: null };
    },
  };
}
