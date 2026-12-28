// ===== Was schwebt? (2KR, Nachtrag 26122807) =====
// Baut Wände und Ränder der Wüstenstrecken und misst jede offene Netzkante gegen den gezeichneten Boden. Eine Kante, die höher als `LIMIT`
// über dem Boden endet, sieht man als Loch oder als schwebenden Hang. Ohne Browser, ohne Grafikkarte.
//   npx esbuild tools/ci/schweben.ts --bundle --platform=node --format=esm --outfile=tools/ci/out/schweben.mjs --log-level=error
//   node tools/ci/out/schweben.mjs [boonta mosespa dunepass] [geo=3]
import type * as THREE from 'three/webgpu';
import { canyonWalls } from '../../src/game/canyon';
import { THEMES, TRACKS } from '../../src/game/data';
import { landRim } from '../../src/game/landRim';
import { sealLand } from '../../src/game/landSeal';
import { makeTerrainField, terrainCell, terrainMeshHeight } from '../../src/game/terrain';
import { buildTrack } from '../../src/game/trackBuilder';

export const LIMIT = 0.6;
export interface Hang { x: number; y: number; z: number; over: number }

/** Offene Kanten mehrerer Netze zusammen: Kanten, die nur zu einem Dreieck gehören. Punkte am selben Ort gelten als einer, damit die Nähte
 *  zwischen zwei Stücken derselben Wand nicht als Loch zählen. Liefert die beiden Endpunkte. */
export function openEdges(list: THREE.BufferGeometry[]): Float32Array {
  const ids = new Map<string, number>(), at: number[] = [], seen = new Map<number, number>(), N = 4194304;
  for (const g of list) {
    const p = g.getAttribute('position').array as ArrayLike<number>, ix = g.index?.array, n = ix ? ix.length : p.length / 3, of = new Int32Array(p.length / 3);
    for (let i = 0; i < of.length; i++) { const k = `${Math.round(p[i * 3] * 50)},${Math.round(p[i * 3 + 1] * 50)},${Math.round(p[i * 3 + 2] * 50)}`; let id = ids.get(k); if (id === undefined) { id = at.length / 3; ids.set(k, id); at.push(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]); } of[i] = id; }
    for (let t = 0; t < n; t += 3) { const q = [0, 1, 2].map(k => of[ix ? ix[t + k] : t + k]); if (q[0] === q[1] || q[1] === q[2] || q[2] === q[0]) continue; for (let e = 0; e < 3; e++) { const a = q[e], b = q[(e + 1) % 3], k = Math.min(a, b) * N + Math.max(a, b); seen.set(k, (seen.get(k) ?? 0) + 1); } }
  }
  const out: number[] = []; for (const [k, c] of seen) if (c === 1) for (const v of [Math.floor(k / N), k % N]) out.push(at[v * 3], at[v * 3 + 1], at[v * 3 + 2]); return Float32Array.from(out);
}
/** Mitten offener Kanten, die über dem Boden hängen. */
export function hanging(list: THREE.BufferGeometry[], land: (x: number, z: number) => number, limit = LIMIT): Hang[] {
  const e = openEdges(list), out: Hang[] = [];
  for (let i = 0; i < e.length; i += 6) { const x = (e[i] + e[i + 3]) / 2, y = (e[i + 1] + e[i + 4]) / 2, z = (e[i + 2] + e[i + 5]) / 2, over = Math.min(e[i + 1] - land(e[i], e[i + 2]), e[i + 4] - land(e[i + 3], e[i + 5]), y - land(x, z)); if (over > limit) out.push({ x, y, z, over }); }
  return out;
}

if (process.argv[1]?.endsWith('schweben.mjs')) {
  const args = process.argv.slice(2), geo = +(args.find(a => a.startsWith('geo='))?.slice(4) ?? 3), ids = args.filter(a => !a.includes('=')); let bad = 0;
  for (const id of ids.length ? ids : ['boonta', 'mosespa', 'dunepass']) {
    const t0 = Date.now(), td = buildTrack(TRACKS.find(t => t.id === id)!), theme = THEMES[td.def.theme], cell = terrainCell(geo), f = makeTerrainField(td, theme, cell, false), b = td.bounds, W = b.maxX - b.minX + 1200, D = b.maxZ - b.minZ + 1200;
    const land = terrainMeshHeight(f, { cx: (b.minX + b.maxX) / 2, cz: (b.minZ + b.maxZ) / 2, W, D }, geo), faces = new Map();
    const walls = canyonWalls({ td, plan: f.canyon!, land, ceil: f.ceil, edgeDist: f.edgeDist, cell, geometry: geo, detail: 1, faces }), rim = landRim({ td, land, edgeDist: f.edgeDist, road: (x, z) => { const { s } = f.nearest(x, z); return s.y + s.ramp - ((x - s.x) * s.rx + (z - s.z) * s.rz) * s.bank; }, geometry: geo, detail: 1, skip: (s, side) => !!faces.get(s)?.[side > 0 ? 1 : 0] });
    const all0 = [...rim.parts, ...walls.parts], seal = sealLand({ parts: all0, land, edgeDist: f.edgeDist, ceil: f.ceil }), tris = (l: THREE.BufferGeometry[]) => l.reduce((a, g) => a + g.index!.count / 3, 0);
    console.log(`${id}: ${(tris(all0) / 1000).toFixed(0)} Tsd. Dreiecke Land, dazu ${(tris(seal) / 1000).toFixed(1)} Tsd. Felsfuß`);
    let road = 0; for (const g of [...seal, ...all0]) { const p = g.getAttribute('position').array; for (let i = 0; i < p.length; i += 3) if (f.edgeDist(p[i], p[i + 2]) < -0.6) { const { s } = f.nearest(p[i], p[i + 2]), lat = (p[i] - s.x) * s.rx + (p[i + 2] - s.z) * s.rz, o = p[i + 1] - (s.y + s.ramp - lat * s.bank); if (o > 0.3 && o < 14) road++; } } if (road) { console.log(`   ${road} Punkte von Rand, Wand und Felsfuß stehen über 0,3 m hoch auf einer Fahrbahn`); bad += road; }
    for (const [name, parts] of [['Wände', args.includes('roh=1') ? walls.parts : [...all0, ...seal]], ['Rand', args.includes('roh=1') ? rim.parts : []]] as const) {
      const edges = openEdges(parts).length / 6, all = hanging(parts, land);
      all.sort((q, r) => r.over - q.over); bad += all.length; const near = new Map<number, Hang>(); for (const h of all) { const { s } = f.nearest(h.x, h.z), k = Math.round(s.s / 60); if (!near.has(k)) near.set(k, h); }
      console.log(`${id} ${name}: ${parts.length} Netze, ${edges} offene Kanten, ${all.length} hängen über ${LIMIT} m, höchste ${all[0]?.over.toFixed(1) ?? 0} m`);
      console.log(`   ${near.size} Stellen`); for (const h of [...near.values()].slice(0, 7)) { const n = f.nearest(h.x, h.z); console.log(`   s=${n.s.s.toFixed(0)} m, ${f.edgeDist(h.x, h.z).toFixed(0)} m neben der Piste: ${h.over.toFixed(1)} m über dem Boden`); }
    }
    console.log(`   ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  }
  process.exitCode = bad ? 1 : 0;
}
