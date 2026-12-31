// Shards of rock in the walls of a canyon (2026-12-30, issues #33 and #48). A wall is a row of cross-sections. Where one of them stands far behind the next, the
// mesh between the two is a splinter as long as a house, and one looks past it into the open. This finds such places: neighbours less than NEXT metres apart
// whose beds of rock lie more than JUMP metres apart and more than STEEP times as far as the two stand from each other (the flank of a spur is steep, but it goes on
// from row to row). Needs no browser.
//
//   npx esbuild tools/ci/shards.ts --bundle --platform=node --format=esm --outfile=tools/ci/out/shards.mjs --log-level=error
//   TRACK=frost node --max-old-space-size=6000 tools/ci/out/shards.mjs          every wall of a course and the worst places (about 80 s)
import { canyonWalls, WALL_GRID } from '../../src/game/cliffFace';
import { courseLand } from '../../src/game/courses';
import { THEMES, TRACKS } from '../../src/game/data';
import { makeTerrainField, terrainCell, terrainExtent, terrainMeshHeight } from '../../src/game/terrain';
import { buildTrack } from '../../src/game/trackBuilder';
import type { BufferGeometry } from 'three/webgpu';

const JUMP = 5, STEEP = 6, NEXT = 2.6, CLEAR = 1.5;
export interface Shard { x: number; y: number; z: number; /** m² of rock drawn out between the two */ area: number; jump: number }
/** `grid`: points of rubble at the foot and on the lid of a cross-section, which may run out as they like */
export function shardsOf(g: BufferGeometry, land: (x: number, z: number) => number, [foot, lid]: readonly [number, number]): Shard[] {
  const p = g.attributes.position.array as Float32Array, ix = g.index!.array, out: Shard[] = []; if (ix.length < 3) return out;
  const P = Math.max(ix[0], ix[1], ix[2]) - Math.min(ix[0], ix[1], ix[2]), M = p.length / 3 / P; if (!Number.isInteger(M)) throw new Error(`no grid: ${p.length / 3} corners, ${P} in a row`);
  const kept = new Set<number>(); for (let i = 0; i < ix.length; i += 3) kept.add(Math.min(ix[i], ix[i + 1], ix[i + 2])); // (triangles the builder has left out are no splinters)
  for (let r = 0; r + 1 < M; r++) {
    let next = 1e9; for (let j = foot; j < P - lid; j += 4) { const a = (r * P + j) * 3, b = a + P * 3; next = Math.min(next, Math.hypot(p[a] - p[b], p[a + 2] - p[b + 2])); } if (next > NEXT) continue; const least = Math.max(JUMP, STEEP * next);
    for (let j = foot; j < P - lid - 1; j++) {
      const v = r * P + j, a = v * 3, b = a + P * 3, d = Math.hypot(p[a] - p[b], p[a + 2] - p[b + 2]); if (d < least || !kept.has(v)) continue;
      const x = (p[a] + p[b]) / 2, y = (p[a + 1] + p[b + 1]) / 2, z = (p[a + 2] + p[b + 2]) / 2; if (y - land(x, z) < CLEAR) continue;
      const h = Math.max(Math.abs(p[a + 4] - p[a + 1]), Math.abs(p[b + 4] - p[b + 1])); if (h < 0.05) continue; out.push({ x, y, z, area: d * h / 2, jump: d });
    }
  }
  return out;
}

if (/shards/.test(process.argv[1] ?? '')) {
  const id = process.env.TRACK ?? 'frost', def = TRACKS.find(t => t.id === id)!, theme = THEMES[def.theme], td = buildTrack(def), field = courseLand(td, makeTerrainField(td, theme, terrainCell(3)));
  if (!field.canyon) { console.log(`${id}: keine Felswaende`); process.exit(0); }
  const land = terrainMeshHeight(field, terrainExtent(td, 1.5), 3), t0 = Date.now(), W = canyonWalls({ td, plan: field.canyon, land, ceil: field.ceil, edgeDist: field.edgeDist, cell: terrainCell(3), geometry: 3, detail: 1.6 });
  const all = W.parts.flatMap(g => shardsOf(g, land, WALL_GRID[3])), M = td.main.samples, cells = new Map<string, Shard & { n: number }>(); let area = 0, seen = 0;
  for (const s of all) { area += s.area; if (field.edgeDist(s.x, s.z) < 150) seen += s.area; const k = `${Math.floor(s.x / 40)},${Math.floor(s.z / 40)}`, c = cells.get(k); if (c) { c.area += s.area; c.n++; c.jump = Math.max(c.jump, s.jump); } else cells.set(k, { ...s, n: 1 }); }
  console.log(`${id}: ${all.length} Splitter, ${area.toFixed(0)} m2, davon ${seen.toFixed(0)} m2 naeher als 150 m an einer Strasse, ${W.parts.length} Teile, ${Date.now() - t0} ms`);
  for (const c of [...cells.values()].filter(c => field.edgeDist(c.x, c.z) < 150).sort((a, b) => b.area - a.area).slice(0, +(process.env.TOP ?? 10))) { let bi = 0, bd = 1e9; M.forEach((s, i) => { const d = (s.x - c.x) ** 2 + (s.z - c.z) ** 2; if (d < bd) { bd = d; bi = i; } }); const s = M[bi]; console.log(`  ${(bi / M.length * 100).toFixed(1).padStart(5)} % ${(c.x - s.x) * s.rx + (c.z - s.z) * s.rz > 0 ? 'rechts' : 'links '} ${Math.sqrt(bd).toFixed(0).padStart(4)} m | ${c.area.toFixed(0).padStart(5)} m2, ${String(c.n).padStart(4)} Stueck, groesster Sprung ${c.jump.toFixed(0)} m | at ${c.x.toFixed(0)}_${c.y.toFixed(0)}_${c.z.toFixed(0)}`); }
}
