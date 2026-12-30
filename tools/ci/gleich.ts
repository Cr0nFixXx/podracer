// Builds the land of whole courses in the quality of Ultra and prints a checksum of every number, with the time each part took (plan step 4C).
// Two versions of the code that print the same checksums build the same land, bit by bit. For changes that are only meant to be faster:
//   npx esbuild tools/ci/gleich.ts --bundle --platform=node --format=esm --outfile=/tmp/gleich.mjs --log-level=error && node /tmp/gleich.mjs boonta jungle
import type * as THREE from 'three/webgpu';
import { canyonWalls } from '../../src/game/canyon';
import { THEMES, TRACKS } from '../../src/game/data';
import { landRim } from '../../src/game/landRim';
import { sealLand } from '../../src/game/landSeal';
import { makeTerrainField, terrainCell } from '../../src/game/terrain';
import { landView } from '../../src/game/riverRun';
import { buildTrack } from '../../src/game/trackBuilder';

const mix = (h: number, v: number) => { h = Math.imul(h ^ v, 16777619); return h ^ (h >>> 13); };
const sum = (h: number, a: ArrayLike<number> & { buffer: ArrayBufferLike; byteOffset: number; byteLength: number }) => { const w = new Uint32Array(a.buffer, a.byteOffset, a.byteLength >> 2); for (let i = 0; i < w.length; i++) h = mix(h, w[i]); return h; };
const show = (h: number) => (h >>> 0).toString(16).padStart(8, '0');
const ofParts = (parts: THREE.BufferGeometry[]) => { let h = 2166136261, n = 0; for (const g of parts) { for (const k of Object.keys(g.attributes).sort()) h = sum(h, g.attributes[k].array as Float32Array); if (g.index) h = sum(h, Uint32Array.from(g.index.array)); n += g.attributes.position.count; } return `${show(h)} (${parts.length} Teile, ${n} Punkte)`; };

for (const id of process.argv.slice(2)) {
  const def = TRACKS.find(t => t.id === id); if (!def) { console.log(`${id}: unbekannt`); process.exitCode = 1; continue; }
  const td = landView(buildTrack(def)), theme = THEMES[def.theme], cell = terrainCell(3), said: string[] = []; let at = performance.now();
  const step = (name: string, what: string) => { const now = performance.now(); said.push(`  ${name.padEnd(10)} ${what} ${((now - at) / 1000).toFixed(2)} s`); at = performance.now(); };
  const f = makeTerrainField(td, theme, cell); step('Feld', f.erosion ? show(sum(sum(2166136261, f.erosion.flow as unknown as Float32Array), f.erosion.silt as unknown as Float32Array)) : 'ohne Erosion');
  { // the ground over the whole country and, much finer, along the road
    const out: number[] = [], b = td.bounds, N = 260, ask = (x: number, z: number) => { out.push(f.heightAt(x, z), f.splat.g, f.splat.b, f.splat.c, f.edgeDist(x, z), f.nearest(x, z).d, f.ceil(x, z) === Infinity ? 1e9 : f.ceil(x, z), f.roadClear(x, z, 3) ? 1 : 0); };
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) ask(b.minX - 900 + (b.maxX - b.minX + 1800) * (i + 0.37) / N, b.minZ - 900 + (b.maxZ - b.minZ + 1800) * (j + 0.61) / N);
    for (const p of td.paths) for (let i = 0; i < p.samples.length; i += 3) { const q = p.samples[i]; for (const d of [-190, -96, -41, -17, -3, 0, 6, 23, 58, 131, 240]) ask(q.x + q.rx * d, q.z + q.rz * d); }
    step('Boden', `${show(sum(2166136261, Float64Array.from(out)))} (${out.length / 8} Orte)`);
  }
  const road = (x: number, z: number) => { const { s } = f.nearest(x, z); return s.y + s.ramp - ((x - s.x) * s.rx + (z - s.z) * s.rz) * s.bank; }, parts: THREE.BufferGeometry[] = [];
  { const r = landRim({ td, land: f.heightAt, edgeDist: f.edgeDist, road, geometry: 3, detail: 1.3 }); parts.push(...r.parts); step('Rand', `${ofParts(r.parts)}, Steine ${show(sum(2166136261, Float64Array.from(r.stones.flatMap(s => [s.x, s.y, s.z, s.r]))))}`); }
  if (f.canyon) { const w = canyonWalls({ td, plan: f.canyon, land: f.heightAt, ceil: f.ceil, edgeDist: f.edgeDist, road, cell, geometry: 3, detail: 1.3 }); parts.push(...w.parts); step('Waende', `${ofParts(w.parts)}, Steine ${show(sum(2166136261, Float64Array.from(w.stones.flatMap(s => [s.x, s.y, s.z, s.r]))))}`); }
  step('Fuss', ofParts(sealLand({ parts, land: f.heightAt, edgeDist: f.edgeDist, ceil: f.ceil })));
  console.log(`${id}\n${said.join('\n')}`);
}
