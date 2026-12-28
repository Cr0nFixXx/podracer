// how heavy the faces of the canyons are: node … cliffstat.mjs [geometry]
import { TRACKS } from '../../src/game/data';
import { THEMES } from '../../src/game/data';
import { buildTrack } from '../../src/game/trackBuilder';
import { makeTerrainField, terrainCell } from '../../src/game/terrain';
import { canyonWalls } from '../../src/game/cliffFace';
const q = Number(process.argv[2] ?? 3);
for (const id of ['boonta', 'mosespa', 'dunepass']) { const td = buildTrack(TRACKS.find(t => t.id === id)!), f = makeTerrainField(td, THEMES[td.def.theme], terrainCell(q), false), t = performance.now(), { parts, stones } = canyonWalls({ td, plan: f.canyon!, land: f.heightAt, ceil: f.ceil, edgeDist: f.edgeDist, cell: terrainCell(q), geometry: q, detail: q > 2 ? 1.6 : 1 }); let v = 0, i = 0; for (const g of parts) { v += g.attributes.position.count; i += g.index!.count / 3; } console.log(id, 'Stufe', q, `${parts.length} Netze, ${(v / 1e6).toFixed(2)} Mio. Punkte, ${(i / 1e6).toFixed(2)} Mio. Dreiecke, ${stones.length} Bloecke, ${Math.round(performance.now() - t)} ms`); }
