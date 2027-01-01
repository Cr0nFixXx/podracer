// Where a long jump or a drop fits on a course without pushing anything else away (step 2LZF, 2027-01-01).
//
//   npx esbuild tools/ci/spruenge.ts --bundle --platform=node --format=esm --outfile=tools/ci/out/spruenge.mjs --log-level=error
//   node tools/ci/out/spruenge.mjs howler weit                 every place of the lap, 0.4 % apart
//   node tools/ci/out/spruenge.mjs howler abwurf h=13 rise=200 from=0.3 to=0.6 step=0.002
//   node tools/ci/out/spruenge.mjs howler abwurf mit=0.372     with a long jump already set at 37.2 %
//
// Every place is really built. The builder takes the straightest stretch near the place asked for and then finds new homes for tunnels, caves,
// flats and side roads, so a jump can cost something at the other end of the lap. What is printed: where the jump ended up, and what changed
// against the course as it is. `=` in front of a line: nothing was lost.
import { TRACKS } from '../../src/game/data';
import { SURFACES } from '../../src/game/surfaces';
import { buildTrack, DS, type TrackData } from '../../src/game/trackBuilder';

const [id, kind, ...rest] = process.argv.slice(2), arg = (k: string, d: number) => Number(rest.find(a => a.startsWith(`${k}=`))?.split('=')[1] ?? d);
const def = TRACKS.find(t => t.id === id); if (!def || !['weit', 'abwurf'].includes(kind)) { console.error('spruenge.mjs <strecke> weit|abwurf [from= to= step= gap= h= rise= mit=]'); process.exit(1); }
const quiet = <T,>(f: () => T): T => { const w = console.warn, l = console.log, i = console.info; console.warn = console.log = console.info = () => {}; try { return f(); } finally { console.warn = w; console.log = l; console.info = i; } };

interface Look { tunnels: [number, number, number][]; surf: Map<string, number>; alts: string[]; gaps: [number, number][]; drops: number[]; length: number }
function look(td: TrackData): Look {
  const S = td.main.samples, n = S.length, tunnels: [number, number, number][] = [], gaps: [number, number][] = [], surf = new Map<string, number>();
  for (let i = 0; i < n; i++) {
    if (S[i].roof > 0 && !(S[i - 1]?.roof > 0)) { let j = i; while (j < n - 1 && S[j + 1].roof > 0) j++; tunnels.push([i, j, S[(i + j) >> 1].tun ?? 0]); }
    if (S[i].gap && !S[i - 1]?.gap) { let j = i; while (j < n - 1 && S[j + 1].gap) j++; gaps.push([i, j]); }
    const k = SURFACES[S[i].surf]?.id ?? '-'; surf.set(k, (surf.get(k) ?? 0) + DS);
  }
  return { tunnels, surf, gaps, drops: td.drops.map(d => d.idx), alts: td.paths.slice(1).map(p => `${p.alt ?? (p.isCave ? 'hoehle' : 'abk')}`), length: n * DS };
}
const mit = arg('mit', -1), base0 = { ...def, ramps: mit >= 0 ? [...def.ramps, { at: mit, len: 56, h: 6, gap: 114 }] : def.ramps };
const base = look(quiet(() => buildTrack(def))), N = base.length / DS, run = (t: [number, number, number]) => `${t[0]}-${t[1]}`;
console.log(`${id}: ${(base.length / 1000).toFixed(2)} km, Tunnel ${base.tunnels.map(run).join(' ')}, Nebenwege ${base.alts.join(' ')}, Luecken ${base.gaps.map(g => `${g[0]}-${g[1]}`).join(' ')}`);

const from = arg('from', 0.03), to = arg('to', 0.97), step = arg('step', 0.004), seen = new Set<string>(); let good = 0;
for (let at = from; at <= to + 1e-9; at += step) {
  const d = kind === 'weit' ? { ...base0, ramps: [...base0.ramps, { at, len: 56, h: 6, gap: arg('gap', 114) }] } : { ...base0, drops: [...(def.drops ?? []), { at, h: arg('h', 13), rise: arg('rise', 200) }] };
  let L: Look; try { L = look(quiet(() => buildTrack(d))); } catch (e) { console.log(`  ${at.toFixed(3)} baut nicht: ${String(e).slice(0, 90)}`); continue; }
  const wide = L.gaps.filter(g => (g[1] - g[0] + 1) * DS > 90 && !base.gaps.some(b => Math.abs(b[0] - g[0]) < 30)), place = kind === 'weit' ? wide.map(g => g[0])[mit >= 0 ? wide.length - 1 : 0] : L.drops.find(i => !base.drops.some(b => Math.abs(b - i) < 30));
  if (place === undefined) continue; const key = `${Math.round(place / 6)}|${L.tunnels.map(run).join()}|${L.alts.join()}`; if (seen.has(key)) continue; seen.add(key);
  const lost: string[] = [];
  if (L.alts.join() !== base.alts.join()) lost.push(`Nebenwege ${L.alts.join(' ') || 'keine'}`);
  if (L.tunnels.length !== base.tunnels.length) lost.push(`${L.tunnels.length} statt ${base.tunnels.length} Tunnel`);
  const moved = L.tunnels.filter(t => !base.tunnels.some(b => Math.abs(b[0] - t[0]) < 25 && Math.abs(b[1] - t[1]) < 25)); if (moved.length) lost.push(`neu gelegt: ${moved.map(run).join(' ')}`);
  for (const [k, m] of base.surf) { const now = L.surf.get(k) ?? 0; if (m > 300 && now < m * 0.94 && k !== 'deck') lost.push(`${k} ${Math.round(m)} -> ${Math.round(now)} m`); }
  const gone = base.gaps.filter(b => !L.gaps.some(g => Math.abs(g[0] - b[0]) < 60)); if (gone.length) lost.push(`Sprung bei ${gone.map(g => g[0]).join(' ')} versetzt`);
  if (!lost.length) good++;
  console.log(`${lost.length ? ' ' : '='} ${at.toFixed(3)} -> ${place} (${(place / N * 100).toFixed(1)} %)${lost.length ? '  ' + lost.join(' · ') : ''}`);
}
console.log(`${good} Stellen ohne Verlust`);
