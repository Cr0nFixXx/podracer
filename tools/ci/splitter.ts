// ===== Zerrissene Felswände (Issue #33 und #48, 31.12.2026) =====
// Eine Schluchtwand ist eine Reihe von Querschnitten. Steht einer weit hinter dem nächsten, ist das Netz dazwischen ein Splitter, so lang wie ein
// Haus, und man sieht daran vorbei ins Freie. Gesucht werden Nachbarn mit höchstens NEXT Metern Abstand, deren Gesteinslage um mehr als JUMP Meter
// springt und mehr als STEEP mal so weit, wie die beiden auseinanderstehen. Messprinzip nach tools/ci/shards.ts von Agent 9E. Ohne Browser.
//   npx esbuild tools/ci/splitter.ts --bundle --platform=node --format=esm --outfile=tools/ci/out/splitter.mjs --log-level=error
//   TOP=12 node --max-old-space-size=6000 tools/ci/out/splitter.mjs boonta [mosespa …]
import type { BufferGeometry } from 'three/webgpu';
import { canyonWalls, WALL_GRID } from '../../src/game/canyon';
import { courseLand } from '../../src/game/courses';
import { THEMES, TRACKS } from '../../src/game/data';
import { landExtent, roadTop } from '../../src/game/landWork';
import { landView } from '../../src/game/riverRun';
import { makeTerrainField, terrainCell, terrainMeshHeight } from '../../src/game/terrain';
import { buildTrack } from '../../src/game/trackBuilder';

const JUMP = 5, STEEP = 6, NEXT = 2.6, CLEAR = 1.5;
export interface Splitter { x: number; y: number; z: number; /** m² Fels, die zwischen den beiden ausgezogen sind */ area: number; jump: number; from: string }
/** Splitter eines Wandstücks. `geometry`: Stufe, mit der die Wand gebaut wurde */
export function splitterOf(g: BufferGeometry, land: (x: number, z: number) => number, geometry: number): Splitter[] {
  const p = g.attributes.position.array as Float32Array, { foot, lid, all: P } = WALL_GRID(geometry), M = p.length / 3 / P, out: Splitter[] = []; if (!Number.isInteger(M)) throw new Error(`kein Gitter: ${p.length / 3} Punkte, ${P} je Reihe`);
  for (let r = 0; r + 1 < M; r++) {
    let next = 1e9; for (let j = foot; j < P - lid; j += 4) { const a = (r * P + j) * 3, b = a + P * 3; next = Math.min(next, Math.hypot(p[a] - p[b], p[a + 2] - p[b + 2])); } if (next > NEXT) continue; const least = Math.max(JUMP, STEEP * next);
    for (let j = foot; j < P - lid - 1; j++) {
      const a = (r * P + j) * 3, b = a + P * 3, d = Math.hypot(p[a] - p[b], p[a + 2] - p[b + 2]); if (d < least) continue;
      const x = (p[a] + p[b]) / 2, y = (p[a + 1] + p[b + 1]) / 2, z = (p[a + 2] + p[b + 2]) / 2; if (y - land(x, z) < CLEAR) continue;
      const h = Math.max(Math.abs(p[a + 4] - p[a + 1]), Math.abs(p[b + 4] - p[b + 1])); if (h < 0.05) continue; out.push({ x, y, z, area: d * h / 2, jump: d, from: String(g.userData.from ?? '') });
    }
  }
  return out;
}

if (/splitter\.mjs$/.test(process.argv[1] ?? '')) for (const id of process.argv.slice(2)) {
  const def = TRACKS.find(t => t.id === id)!, td = landView(buildTrack(def)), field = courseLand(td, makeTerrainField(td, THEMES[def.theme], terrainCell(3))); if (!field.canyon) { console.log(`${id}: keine Schluchtwände`); continue; }
  const land = terrainMeshHeight(field, landExtent(td, 1.5), 3), t0 = Date.now(), W = canyonWalls({ td, plan: field.canyon, land, ceil: field.ceil, edgeDist: field.edgeDist, road: roadTop(field), cell: terrainCell(3), geometry: 3, detail: 1.6 }), ms = Date.now() - t0;
  const all = W.parts.flatMap(g => splitterOf(g, land, 3)), cells = new Map<string, Splitter & { n: number }>(); let near = 0, wall = 0;
  for (const g of W.parts) { const p = g.attributes.position.array as Float32Array, ix = g.index!.array; for (let t = 0; t < ix.length; t += 3) { const a = ix[t] * 3, b = ix[t + 1] * 3, c = ix[t + 2] * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2]; wall += Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2; } }
  for (const s of all) { if (field.edgeDist(s.x, s.z) < 150) near += s.area; const k = `${Math.floor(s.x / 40)},${Math.floor(s.z / 40)}`, c = cells.get(k); if (c) { c.area += s.area; c.n++; if (s.jump > c.jump) c.jump = s.jump; } else cells.set(k, { ...s, n: 1 }); }
  console.log(`${id}: ${all.length} Splitter, ${near.toFixed(0)} m2 näher als 150 m, ${(1000 * near / wall).toFixed(1)} von 1000 m2 Wand, ${W.parts.length} Teile, ${ms} ms`);
  for (const c of [...cells.values()].filter(q => field.edgeDist(q.x, q.z) < 150).sort((a, b) => b.area - a.area).slice(0, +(process.env.TOP ?? 10))) {
    let bi = 0, bd = 1e9, path = td.main; for (const q of td.paths) q.samples.forEach((s, i) => { const d = (s.x - c.x) ** 2 + (s.z - c.z) ** 2; if (d < bd) { bd = d; bi = i; path = q; } }); const s = path.samples[bi];
    console.log(`  Pfad ${path.id} Sample ${bi} (${(100 * bi / path.samples.length).toFixed(0)} %) ${(c.x - s.x) * s.rx + (c.z - s.z) * s.rz > 0 ? 'rechts' : 'links '} ${Math.sqrt(bd).toFixed(0).padStart(4)} m | ${c.area.toFixed(0).padStart(5)} m2, ${String(c.n).padStart(4)} Stück, Sprung ${c.jump.toFixed(0)} m | Wand ${c.from} | ${c.x.toFixed(0)} ${c.y.toFixed(0)} ${c.z.toFixed(0)}`);
  }
}
