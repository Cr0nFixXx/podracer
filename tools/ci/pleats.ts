// Pleats in the rock (2027-01-02, issue #50). Round a corner of a hill the cross-sections of a wall run apart like the ribs of a fan, and whatever changes from row
// to row was drawn out from the foot to the rim: "sheets" of moss and stone thirty metres long. This finds rows that stand in front of (or behind) BOTH their
// neighbours by more than OUT metres over more than TALL metres of height. A crack or a pillar does that too, but not hundreds of times side by side.
// Needs no browser.
//
//   npx esbuild tools/ci/pleats.ts --bundle --platform=node --format=esm --outfile=tools/ci/out/pleats.mjs --log-level=error
//   TRACK=canopy node --max-old-space-size=6000 tools/ci/out/pleats.mjs          every wall of a course and the worst places (about 60 s)
import { canyonWalls, WALL_GRID } from '../../src/game/cliffFace';
import { courseLand } from '../../src/game/courses';
import { THEMES, TRACKS } from '../../src/game/data';
import { makeTerrainField, terrainCell, terrainExtent, terrainMeshHeight } from '../../src/game/terrain';
import { buildTrack } from '../../src/game/trackBuilder';
import type { BufferGeometry } from 'three/webgpu';

const OUT = 0.7, TALL = 9;
export interface Pleat { x: number; y: number; z: number; /** metres from top to bottom */ tall: number; /** width of the gap to the next row at its widest, metres */ wide: number }
/** `grid`: points of rubble at the foot and on the lid of a cross-section */
export function pleatsOf(g: BufferGeometry, [foot, lid]: readonly [number, number]): { pleats: Pleat[]; /** metres of row looked at */ seen: number; /** m² of rock whose rows stand more than 3.5 m apart */ coarse: number; rock: number } {
  const p = g.attributes.position.array as Float32Array, ix = g.index!.array, pleats: Pleat[] = []; let seen = 0, coarse = 0, rock = 0; if (ix.length < 3) return { pleats, seen, coarse, rock };
  const P = Math.max(ix[0], ix[1], ix[2]) - Math.min(ix[0], ix[1], ix[2]), G = p.length / 3 / P; if (!Number.isInteger(G)) throw new Error(`no grid: ${p.length / 3} corners, ${P} in a row`);
  for (let r = 1; r < G - 1; r++) {
    const at = (q: number, j: number) => (q * P + j) * 3, a = at(r, foot), b = at(r, P - 1); let ox = p[b] - p[a], oz = p[b + 2] - p[a + 2]; const l = Math.hypot(ox, oz); if (l < 0.5) continue; ox /= l; oz /= l;
    let sign = 0, j0 = 0, wide = 0; const end = (j: number) => { if (sign) { const y0 = p[at(r, j0) + 1], y1 = p[at(r, j) + 1]; if (y1 - y0 > TALL) pleats.push({ x: p[at(r, (j0 + j) >> 1)], y: (y0 + y1) / 2, z: p[at(r, (j0 + j) >> 1) + 2], tall: y1 - y0, wide }); } sign = 0; wide = 0; };
    for (let j = foot; j < P - lid; j++) {
      const c = at(r, j), m = at(r - 1, j), n = at(r + 1, j), out = ((p[m] + p[n]) / 2 - p[c]) * ox + ((p[m + 2] + p[n + 2]) / 2 - p[c + 2]) * oz, now = Math.abs(out) > OUT ? Math.sign(out) : 0, gap = Math.hypot(p[n] - p[c], p[n + 2] - p[c + 2]);
      if (j > foot) { const h = p[c + 1] - p[c - 2]; if (h > 0) { seen += h; rock += h * gap; if (gap > 3.5) coarse += h * gap; } }
      if (now !== sign) { end(j - 1); sign = now; j0 = j; } if (now) wide = Math.max(wide, gap);
    }
    end(P - lid - 1);
  }
  return { pleats, seen, coarse, rock };
}

if (/pleats/.test(process.argv[1] ?? '')) for (const id of (process.env.TRACK ?? 'canopy').split(',')) {
  const def = TRACKS.find(t => t.id === id)!, td = buildTrack(def), field = courseLand(td, makeTerrainField(td, THEMES[def.theme], terrainCell(3)));
  if (!field.canyon) { console.log(`${id}: keine Felswaende`); continue; }
  const land = terrainMeshHeight(field, terrainExtent(td, 1.5), 3), t0 = Date.now(), W = canyonWalls({ td, plan: field.canyon, land, ceil: field.ceil, edgeDist: field.edgeDist, cell: terrainCell(3), geometry: 3, detail: 1.6 }), ms = Date.now() - t0;
  const M = td.main.samples, cells = new Map<string, Pleat & { n: number }>(); let n = 0, tall = 0, seen = 0, coarse = 0, rock = 0, corners = 0;
  for (const g of W.parts) { const r = pleatsOf(g, WALL_GRID[3]); seen += r.seen; coarse += r.coarse; rock += r.rock; corners += g.attributes.position.count; for (const q of r.pleats) if (field.edgeDist(q.x, q.z) < 150) { n++; tall += q.tall; const k = `${Math.floor(q.x / 40)},${Math.floor(q.z / 40)}`, c = cells.get(k); if (c) { c.n++; c.tall += q.tall; c.wide = Math.max(c.wide, q.wide); } else cells.set(k, { ...q, n: 1 }); } }
  console.log(`${id}: ${n} Falten, ${(tall / 1000).toFixed(1)} km von ${(seen / 1000).toFixed(0)} km Reihe (${(1000 * tall / seen).toFixed(1)} je 1000), Reihen über 3,5 m auseinander auf ${(100 * coarse / rock).toFixed(1)} % des Felses, ${(corners / 1e6).toFixed(2)} Mio. Ecken, ${ms} ms`);
  for (const c of [...cells.values()].sort((a, b) => b.tall - a.tall).slice(0, +(process.env.TOP ?? 6))) { let bi = 0, bd = 1e9; M.forEach((s, i) => { const d = (s.x - c.x) ** 2 + (s.z - c.z) ** 2; if (d < bd) { bd = d; bi = i; } }); const s = M[bi]; console.log(`  ${(bi / M.length * 100).toFixed(1).padStart(5)} % ${(c.x - s.x) * s.rx + (c.z - s.z) * s.rz > 0 ? 'rechts' : 'links '} ${Math.sqrt(bd).toFixed(0).padStart(4)} m | ${String(c.n).padStart(4)} Falten, ${c.tall.toFixed(0).padStart(5)} m, bis ${c.wide.toFixed(0)} m breit | at ${c.x.toFixed(0)}_${c.y.toFixed(0)}_${c.z.toFixed(0)}`); }
}
