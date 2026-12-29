// Arms of a road (dev helper, 2026-12-29, issue #33): a valley parts round islands of rock into three or four ways of the same width that come
// together again. The planner of altplan.ts looks for new loops and finds none beside a fork that is there already; an arm runs beside its
// own main road instead, `wide` metres away, and needs only free land there.
//   npx esbuild tools/ci/arms.ts --bundle --platform=node --format=esm --outfile=tools/ci/out/arms.mjs --log-level=error
//   node tools/ci/out/arms.mjs <track>                                      where is there room, on which side, for how long
//   node tools/ci/out/arms.mjs <track> '[["gorge",a,b,side,wide,sway,dy], …]'   builds these arms, flies a rival over each, prints them for data.ts
//   a, b = samples of fork and merge · side -1 left, 1 right · wide = metres from middle to middle · sway = metres it swings · dy = metres higher (lower) than the main road
import { TRACKS, type AltDef } from '../../src/game/data';
import { buildTrack, TRACK_SCALE } from '../../src/game/trackBuilder';
import { routeRun } from './routeRun';

const [id, list] = process.argv.slice(2), def = TRACKS.find(t => t.id === id)!, HW = Number(process.env.HW ?? 17), keep = (process.env.KEEP ?? '').split(',').filter(Boolean).map(Number);
const base = { ...def, alts: process.env.KEEP === undefined ? def.alts : (def.alts ?? []).filter((_, k) => keep.includes(k)) };
const td = buildTrack(base), M = td.main.samples, N = td.N, U = 100 * TRACK_SCALE, closed = td.main.closed, W = (i: number) => M[closed ? ((i % N) + N) % N : Math.max(0, Math.min(N - 1, i))];
if (!list) {
  const all = td.paths.flatMap(p => p.samples.map((s, j) => ({ s, j, p: p.id })).filter((_, j) => j % 3 === 0));
  for (const side of [-1, 1]) {
    const free = M.map((s, i) => { if (i % 6) return -1; let d = 10; for (; d < 260; d += 6) { const x = s.x + s.rx * side * d, z = s.z + s.rz * side * d; if (all.some(q => !(q.p === 0 && Math.min(Math.abs(q.j - i), closed ? N - Math.abs(q.j - i) : 1e9) < d * 0.9 + 70) && Math.hypot(q.s.x - x, q.s.z - z) < q.s.hw + HW + 20)) break; } return d; });
    for (const need of [74, 140]) { let a = -1; const out: string[] = []; for (let i = 0; i <= N; i += 6) { const s = W(i), ok = i < N && free[i] >= need && !s.gap && !s.zeroG && !s.lake && Math.abs(s.curv) * need < 0.75; if (ok && a < 0) a = i; if (!ok && a >= 0) { if (i - a > 300) out.push(`${a}-${i} (${(i - a) * 2} m, ${(a / N * 100).toFixed(0)}-${(i / N * 100).toFixed(0)} %)`); a = -1; } } console.log(`${id} ${side < 0 ? 'links ' : 'rechts'} ${need} m frei: ${out.join(' · ') || '–'}`); }
  }
  const bad: string[] = []; for (let i = 0; i < N; i += 4) { const s = M[i]; const t = s.gap ? 'G' : s.ramp > 0 ? 'R' : s.zeroG ? 'Z' : s.bridge ? 'B' : s.underpass ? 'U' : s.roof ? 'T' : s.link >= 0 ? 'L' : ''; if (t && bad[bad.length - 1]?.[0] !== t + (i - 4)) bad.push(t + i); else if (t) bad[bad.length - 1] = t + i; }
  console.log('Einfahrten:', td.paths.slice(1).map(p => `${p.alt ?? 'cut'} ${p.mainFrom}-${p.mainTo} ${p.side < 0 ? 'l' : 'r'}`).join(' · '));
  const runs: string[] = []; for (const [n, f] of [['Sprung', (s: typeof M[0]) => s.gap || s.ramp > 0], ['Dach', (s: typeof M[0]) => !!s.roof], ['Bruecke', (s: typeof M[0]) => !!s.bridge], ['Unterfahrt', (s: typeof M[0]) => !!s.underpass]] as const) { let a = -1; for (let i = 0; i <= N; i++) { const on = i < N && f(M[i]); if (on && a < 0) a = i; if (!on && a >= 0) { runs.push(`${n} ${a}-${i}`); a = -1; } } } console.log(runs.join(' · ')); process.exit(0);
}
type Plan = [AltDef['kind'], number, number, number, number, number, number, number?];
const armOf = ([kind, a, b, side, wide, sway, dy, hw]: Plan): AltDef => {
  const pts: AltDef['pts'] = [], n = b - a, step = Math.max(34, Math.round(n / Math.max(8, Math.round(n / 46)))), put = (i: number, off: number, y: number) => { const s = W(i); pts.push([+((s.x + s.rx * off) / U).toFixed(3), +((s.z + s.rz * off) / U).toFixed(3), +y.toFixed(1)]); };
  put(a, 0, 0); for (let i = a + Math.round(step * 1.35); i < b - step * 1.2; i += step) { const t = (i - a) / n, e = Math.min(1, Math.min(t, 1 - t) * n / 105), f = e * e * (3 - 2 * e); put(i, side * (wide * f + sway * Math.sin(t * Math.PI * 3.2 + a) * f * f), W(i).y + dy * f * f); } put(b, 0, 0); return { kind, hw: hw ?? HW, arm: true, pts };
};
if (list === 'suche') { // every place where an arm can be built, a share of the work per process (SHARD=0/8). Prints what came out, best first by the share of it that has walls
  const [k0, kn] = (process.env.SHARD ?? '0/1').split('/').map(Number), plain = (c: number) => { for (let k = -40; k <= 50; k += 2) { const q = W(c + k); if (q.gap || q.ramp > 0 || q.zeroG || q.bridge || q.underpass || q.lake || q.openL || q.openR || q.link >= 0 || q.land) return false; } return true; };
  const at: number[] = []; for (let i = 120; i < N - 120; i += 8) if (plain(i)) at.push(i); const warn = console.warn; let n = 0, best: string[] = [];
  for (const a of at) for (const b of at) { if (b - a < 290 || b - a > 520 || (b - a) % 24 >= 8) continue; for (const side of [-1, 1]) for (const [kind, dy] of [['gorge', -7], ['deck', 15], ['mine', -6]] as const) {
    if (n++ % kn !== k0) continue; let lost = ''; console.warn = (...x: unknown[]) => { lost += x.join(' '); }; const d = buildTrack({ ...base, alts: [...(base.alts ?? []), armOf([kind, a, b, side, HW * 3.4, 4, dy])] }); console.warn = warn; if (lost) continue; const p = d.paths[d.paths.length - 1]; if (!p.arm) continue;
    const S = p.samples, walls = S.filter(s => s.wallL > 0 && s.wallR > 0 && (s.hL > 6 || s.hR > 6)).length / S.length, tight = 1 / S.slice(30, -30).reduce((m, q) => Math.max(m, Math.abs(q.curv)), 1e-9); if (tight < 60) continue; best.push(`${kind} ${a}-${b} ${side < 0 ? 'l' : 'r'} ${Math.round(p.length)} m, Kurve ${tight.toFixed(0)} m, Waende ${(walls * 100).toFixed(0)} %, Weg ${M[a].hw.toFixed(0)} m`);
  } }
  console.log(`${at.length} Stellen, ${n} Versuche`); console.log(best.join('\n')); process.exit(0);
}
const made: AltDef[] = (JSON.parse(list) as Plan[]).map(armOf);
const warn = console.warn, lost: string[] = []; console.warn = (...x: unknown[]) => { lost.push(x.join(' ')); };
const nd = buildTrack({ ...base, alts: [...(base.alts ?? []), ...made] }); console.warn = warn; for (const l of lost) console.log('!', l);
for (const p of nd.paths.slice(1)) { if (!p.alt) continue; const g = [0, 3, 7].map(k => { const x = routeRun(nd, p, 0, k), y = routeRun(nd, p, p.id, k); return y.crashed ? 'CRASH' : `${(x.time - y.time).toFixed(1)} s`; }); console.log(`Weg ${p.id} ${p.alt} ${p.mainFrom}-${p.mainTo} ${p.side < 0 ? 'l' : 'r'} ${Math.round(p.length)} m statt ${(p.mainTo - p.mainFrom) * 2} m · Gewinn ${g.join(' / ')} · engste Kurve ${(1 / p.samples.slice(30, -30).reduce((m, q) => Math.max(m, Math.abs(q.curv)), 1e-9)).toFixed(0)} m`); }
console.log(made.map(a => `      { kind: '${a.kind}', hw: ${a.hw}, arm: true, pts: ${JSON.stringify(a.pts)} },`).join('\n'));
