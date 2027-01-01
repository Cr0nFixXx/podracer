// Where the big places of a course stand, and whether one sees them from the road (2MX, 2027-01-01).
//   npx esbuild tools/ci/malorte.ts --bundle --platform=node --format=esm --outfile=/tmp/malorte.mjs --loader:.json=json
//   node /tmp/malorte.mjs <course> <part:height[:radius:metres from the edge],…> [frei]
// One line per place: foot and top of the part, metres above the edge of the road. With `frei` also every free stretch where a part of that size would rise at least five metres over the road.
import { THEMES, TRACKS } from '../../src/game/data';
import { footOf, tideStands } from '../../src/game/courses/aquilaris';
import '../../src/game/courses/malastare';
import { makeTerrainField, terrainCell } from '../../src/game/terrain';
import { buildTrack, type Sample } from '../../src/game/trackBuilder';

const [id = 'methane', parts = '', frei] = process.argv.slice(2), td = buildTrack(TRACKS.find(t => t.id === id)!), S = td.main.samples, N = S.length, list = tideStands(td), land = makeTerrainField(td, THEMES[td.def.theme], terrainCell(3), false).heightAt;
const want = parts.split(',').map(p => p.split(':')).map(([part, h, r, out]) => ({ part, h: +h, r: +(r ?? 24), out: +(out ?? 18) })), edge = (q: Sample, side: number) => q.y + q.ramp - side * q.hw * q.bank;
for (const w of want) for (const s of list.filter(s => s.part === w.part)) { const q = S[s.i], foot = footOf(s, q, land) - edge(q, s.side); console.log(w.part.padEnd(13), (s.i / N).toFixed(3), s.side > 0 ? '+' : '-', 'foot', foot.toFixed(1), 'top', (foot + w.h * s.k).toFixed(1), foot + w.h * s.k < 5 ? '  HIDDEN' : ''); }
const roads = td.paths.flatMap(p => p.samples.filter((_, j) => j % 3 === 0)), near = (x: number, z: number) => Math.min(...roads.map(r => Math.hypot(r.x - x, r.z - z) - r.hw)), calm = (q: Sample) => !q.gap && !q.roof && !q.bridge && !q.underpass && q.ramp === 0 && !q.openL && !q.openR;
if (frei) for (const w of want) for (const side of [1, -1] as const) { const hit: string[] = []; for (let i = 60; i < N - 60; i += 16) { const q = S[i]; if (!calm(q) || !calm(S[i - 12]) || !calm(S[i + 12])) continue; const o = side * (Math.max(q.hw, (side > 0 ? q.wallR : q.wallL) || 0) + w.out), x = q.x + q.rx * o, z = q.z + q.rz * o; if (near(x, z) < Math.min(w.out * 0.86, w.r + 2.5)) continue; const foot = footOf({ part: w.part, i, side, out: w.out, x, z, yaw: 0, k: 1.2, r: w.r * 1.2 }, q, land) - edge(q, side); if (foot > -5) hit.push(`${(i / N).toFixed(3)}:${foot.toFixed(0)}`); } console.log(`free for ${w.part} [${side > 0 ? '+' : '-'}]`, hit.join(' ')); }
console.log('samples', N);
