// How alike are the outlines of the tracks? (dev helper, 2026-12-08, the number beside tools/ci/outlines.ts.) Every main road is
// drawn into a 44 x 44 grid (fitted, aspect kept), blurred, and compared with every other one under the 8 turns and mirrorings
// of the square. 1 = the same picture; pairs above about 0.8 (sig=2) or 0.9 (sig=3.5) are twins – look at them in the overview.
// The number is coarse: two tracks with the same gestalt score high, but so can two that only fill the square alike. Build and run:
//   npx esbuild tools/ci/outlineSim.ts --bundle --platform=node --format=esm --outfile=tools/ci/out/outlineSim.mjs --log-level=error
//   [DRAFTS=<file.json> FRESH=<id,…>] node tools/ci/out/outlineSim.mjs [top=14] [only=<id>] [sig=2|3.5]
import fs from 'node:fs';
import { TRACKS, type TrackDef } from '../../src/game/data';
import { buildTrack, LEGACY_WIDTHS } from '../../src/game/trackBuilder';
const arg = (k: string) => process.argv.slice(2).find(a => a.startsWith(k + '='))?.slice(k.length + 1);
const list: { id: string; def: TrackDef }[] = TRACKS.map(def => ({ id: def.id, def }));
if (process.env.DRAFTS) {
  for (const id of (process.env.FRESH ?? '').split(',').filter(Boolean)) (LEGACY_WIDTHS as Set<string>).delete(id);
  for (const d of JSON.parse(fs.readFileSync(process.env.DRAFTS, 'utf8')) as TrackDef[]) list.push({ id: d.id + '*', def: d });
}
const G = 44, SIG = +(arg("sig") ?? 2.0);
const quiet = console.warn; console.warn = () => {};
const img = (def: TrackDef) => {
  const td = buildTrack(def), S = td.main.samples, b = td.bounds, W = b.maxX - b.minX, H = b.maxZ - b.minZ, sc = (G - 8) / Math.max(W, H);
  const ox = (G - W * sc) / 2 - b.minX * sc, oz = (G - H * sc) / 2 - b.minZ * sc, occ = new Float32Array(G * G);
  for (const s of S) { const x = Math.floor(s.x * sc + ox), z = Math.floor(s.z * sc + oz); if (x >= 0 && x < G && z >= 0 && z < G) occ[z * G + x] = 1; }
  // separable Gaussian blur
  const R = Math.ceil(SIG * 3), ker: number[] = []; for (let k = -R; k <= R; k++) ker.push(Math.exp(-k * k / (2 * SIG * SIG)));
  const tmp = new Float32Array(G * G), out = new Float32Array(G * G);
  for (let z = 0; z < G; z++) for (let x = 0; x < G; x++) { let v = 0; for (let k = -R; k <= R; k++) { const j = x + k; if (j >= 0 && j < G) v += occ[z * G + j] * ker[k + R]; } tmp[z * G + x] = v; }
  for (let z = 0; z < G; z++) for (let x = 0; x < G; x++) { let v = 0; for (let k = -R; k <= R; k++) { const j = z + k; if (j >= 0 && j < G) v += tmp[j * G + x] * ker[k + R]; } out[z * G + x] = v; }
  let m = 0; for (const v of out) m += v; m /= G * G; let n = 0; for (let i = 0; i < out.length; i++) { out[i] -= m; n += out[i] * out[i]; } n = Math.sqrt(n) || 1; for (let i = 0; i < out.length; i++) out[i] /= n;
  return out;
};
const T: ((x: number, z: number) => [number, number])[] = [
  (x, z) => [x, z], (x, z) => [G - 1 - x, z], (x, z) => [x, G - 1 - z], (x, z) => [G - 1 - x, G - 1 - z],
  (x, z) => [z, x], (x, z) => [G - 1 - z, x], (x, z) => [z, G - 1 - x], (x, z) => [G - 1 - z, G - 1 - x],
];
const sim = (a: Float32Array, b: Float32Array) => { let best = -1; for (const t of T) { let d = 0; for (let z = 0; z < G; z++) for (let x = 0; x < G; x++) { const [u, v] = t(x, z); d += a[z * G + x] * b[v * G + u]; } best = Math.max(best, d); } return best; };
const im = list.map(l => ({ id: l.id, type: l.def.type, a: img(l.def) }));
console.warn = quiet;
const pairs: { a: string; b: string; s: number }[] = [];
for (let i = 0; i < im.length; i++) for (let j = i + 1; j < im.length; j++) pairs.push({ a: im[i].id, b: im[j].id, s: sim(im[i].a, im[j].a) });
pairs.sort((p, q) => q.s - p.s);
const only = arg('only'), top = +(arg('top') ?? 14);
for (const p of pairs.filter(p => !only || p.a.startsWith(only) || p.b.startsWith(only)).slice(0, top)) console.log(p.s.toFixed(3), p.a.padEnd(14), p.b);
console.log('median', pairs[pairs.length >> 1].s.toFixed(3), 'min', pairs[pairs.length - 1].s.toFixed(3));
