// ===== Wo steht steiles Land ohne Wand? (2KZD, 29.12.2026) =====
// Das Gelaende der Wueste ist ein grobes Netz. Wo es steil ansteigt, muss die feine Wand aus `canyon.ts` davorstehen, sonst sieht man eine Kante wie eine
// Saege und Falten wie an einem Vorhang. Bis zum 29.12.2026 fehlte sie an 2.774 von 11.530 gemessenen Stellen.
//   npx esbuild tools/ci/nackt.ts --bundle --platform=node --format=esm --outfile=tools/ci/out/nackt.mjs --log-level=error
//   node tools/ci/out/nackt.mjs [boonta mosespa dunepass]
import type * as THREE from 'three/webgpu';
import { canyonWalls } from '../../src/game/canyon';
import { THEMES, TRACKS } from '../../src/game/data';
import { makeTerrainField, terrainCell } from '../../src/game/terrain';
import { buildTrack, type TrackData } from '../../src/game/trackBuilder';

export interface Bare { path: number; sample: number; side: -1 | 1; /** Meter vom Pistenrand */ d: number }
/** Je Stuetzstelle und Seite das Land bis 300 m nach aussen: Steigt es auf 14 m um mehr als 22 m, muss im Umkreis von 8 bis 16 m ein Punkt einer Wand liegen. */
export function bareSlopes(td: TrackData, land: (x: number, z: number) => number, edgeDist: (x: number, z: number) => number, parts: THREE.BufferGeometry[], every = 4): { steep: number; bare: Bare[] } {
  const G = 8, near = new Set<string>(); for (const g of parts) { const p = g.getAttribute('position').array as Float32Array; for (let i = 0; i < p.length; i += 3) near.add(`${Math.floor(p[i] / G)},${Math.floor(p[i + 2] / G)}`); }
  const wall = (x: number, z: number) => { const a = Math.floor(x / G), b = Math.floor(z / G); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if (near.has(`${a + i},${b + j}`)) return true; return false; };
  const bare: Bare[] = []; let steep = 0;
  for (const path of td.paths) for (let i = 0; i < path.samples.length; i += every) for (const sd of [-1, 1] as const) {
    const s = path.samples[i]; if (s.roof || s.tun === 3) continue; let last = land(s.x + s.rx * sd * (s.hw + 1), s.z + s.rz * sd * (s.hw + 1)), prev = last;
    for (let d = 8; d < 300; d += 7) {
      const x = s.x + s.rx * sd * (s.hw + d), z = s.z + s.rz * sd * (s.hw + d), y = land(x, z);
      if (y - prev > 22) { if (edgeDist(x, z) < d - 9) break; /* (gehoert zu einer anderen Strasse) */ steep++; if (!wall(x - s.rx * sd * 7, z - s.rz * sd * 7) && !wall(x - s.rx * sd * 14, z - s.rz * sd * 14)) bare.push({ path: path.id, sample: i, side: sd, d }); break; }
      prev = last; last = y;
    }
  }
  return { steep, bare };
}

if (process.argv[1]?.endsWith('nackt.mjs')) {
  const ids = process.argv.slice(2);
  for (const id of ids.length ? ids : ['boonta', 'mosespa', 'dunepass']) {
    const td = buildTrack(TRACKS.find(t => t.id === id)!), cell = terrainCell(3), f = makeTerrainField(td, THEMES[td.def.theme], cell, false), t0 = performance.now(), why = new Map<string, string>();
    const { parts } = canyonWalls({ td, plan: f.canyon!, land: f.heightAt, ceil: f.ceil, edgeDist: f.edgeDist, cell, geometry: 3, detail: 1, skipped: (a, b, c, w) => { if (!w.startsWith('Ende')) why.set(`${a},${b},${c}`, w); } }), t1 = performance.now();
    let verts = 0, tris = 0; for (const g of parts) { verts += g.getAttribute('position').count; tris += g.index!.count / 3; }
    const { steep, bare } = bareSlopes(td, f.heightAt, f.edgeDist, parts), n = new Map<string, number>(); for (const b of bare) { const k = `${b.d < 60 ? 'nah' : b.d < 115 ? 'mittel' : 'fern'} ${why.get(`${b.path},${b.sample},${b.side}`) ?? 'Wand steht, aber nicht hier'}`; n.set(k, (n.get(k) ?? 0) + 1); }
    console.log(`${id}: ${bare.length} von ${steep} Steilhaengen ohne Wand (${(bare.length / steep * 100).toFixed(1)} %) | ${(verts / 1e6).toFixed(2)} Mio. Punkte, ${(tris / 1e6).toFixed(2)} Mio. Dreiecke, ${((t1 - t0) / 1000).toFixed(1)} s`);
    console.log('   ' + [...n].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => `${k}: ${v}`).join(' | ')); console.log('   ' + bare.filter(b => b.path === 0).filter((_, i, l) => i % Math.ceil(l.length / 24) === 0).map(b => `${b.sample}${b.side < 0 ? 'L' : 'R'}${b.d}`).join(' '));
  }
}
