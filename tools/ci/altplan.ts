// Nebenstrecken planner (dev helper, 2026-12-05): proposes routes for `TrackDef.alts` – the designer picks one and types it into data.ts.
// Build and run:
//   npx esbuild tools/ci/altplan.ts --bundle --platform=node --format=esm --outfile=tools/ci/out/altplan.mjs --log-level=error
//   node tools/ci/out/altplan.mjs <track> <deck|mine|gorge|tube> [key=value …]
// What it does: it builds the track (with the Nebenstrecken data.ts already has, `keep=0`: without), lists every sample of the main
// road a fork or a merge may lie on (plain, straight, unbanked road – rule "Nebenstrecken" → 5 in docs/regeln/strecken.md), and tries
// a family of smooth curves between every fork and every merge that bypass `len` metres of main road: a Hermite curve that leaves
// along the fork mouth and arrives along the merge mouth, bulged sideways (`β`) or S-shaped (`γ`). A curve is kept when no bend is
// tighter than `rmin`, its length is `ratio` of the main road it bypasses and
//   - 'mine' / 'gorge' / 'tube': it keeps `clear` metres (edge to edge) from every other road,
//   - 'deck': it crosses other roads at a clear angle, far enough from both ends to climb over them (never a tube, ramp, gap, basin).
// The best ones are then built by the real builder (a route it leaves out is dropped here too) and printed with what
// tools/ci/map.ts would print – ready to paste. `gain=1` also flies a rival over each (tools/ci/routeRun.ts, pods 0, 3 and 7).
// Options: from=<a>-<b> to=<a>-<b> (sample ranges for fork and merge) · len=<min>-<max> (m of main road, default 1500-3400) ·
//   ratio=<lo>-<hi> (default 0.7-0.9) · rmin=<m> (default 100) · rmax=<m> (2026-12-12: only routes whose tightest bend is tighter
//   than this – a technical route for a twisty main road, where a smooth one gains 8 s and more) · clear=<m> (default 26) · hw=<m> (default 13) · top=<n> (default 5) ·
//   dip=<m> (mine / gorge / tube: how far the route sinks below the line from fork to merge, default 6 / 0 / –) · hump=<m> (deck: how
//   far it rises above that line where it crosses nothing, default 8) · side=<-1|1> (the side it leaves on) · ascii=1 (a map of the
//   track in the terminal: main road 0-9a-z = progress, capital letters = branches; ascii=2: the control points by their index;
//   cols=<n> its width) · forks=1 (only list the fork candidates) ·
//   cv=<m> bank=<v> (a fork or merge lies on road straighter than this radius, default 180, and banked less than this, default 0.14; a fork on the inside of a bend counts against a route).
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { TRACKS, type AltDef, type TrackDef } from '../../src/game/data';
import { buildTrack, ALT_SEP, TRACK_SCALE, type Path, type Sample } from '../../src/game/trackBuilder';
import { routeRun } from './routeRun';

const argv = process.argv.slice(2), id = argv[0], kind = (argv[1] ?? 'mine') as AltDef['kind'];
const opt: Record<string, string> = Object.fromEntries(argv.slice(2).map(a => a.split('=') as [string, string]));
const def = TRACKS.find(t => t.id === id);
if (!def) { console.error('usage: altplan <track> <deck|mine|gorge|tube> [key=value …] – unknown track', id); process.exit(1); }
const range = (k: string, a: number, b: number): [number, number] => opt[k] ? opt[k].split('-').map(Number) as [number, number] : [a, b];
// extra=<file.json> (2026-12-29): further routes that are to be there already – a second one can then be looked for right beside the first,
// so that three or four ways part at one place
const extra: AltDef[] = opt.extra ? JSON.parse(readFileSync(opt.extra, 'utf8')) : [];
const base: TrackDef = { ...def, alts: [...(opt.keep === '0' ? [] : def.alts ?? []), ...extra] };
const td = buildTrack(base), S = td.main.samples, N = td.N, closed = td.main.closed, U = 100 * TRACK_SCALE;
const aHw = Number(opt.hw ?? 13), RMIN = Number(opt.rmin ?? 100), RMAX = Number(opt.rmax ?? 1e9), CLEAR = Number(opt.clear ?? 26), TOP = Number(opt.top ?? 5);
const [lenLo, lenHi] = range('len', 1500, 3400), [ratLo, ratHi] = range('ratio', 0.7, 0.9), deck = kind === 'deck';
const Wm = (i: number) => S[((i % N) + N) % N];
const idxDist = (a: number, b: number) => { const d = Math.abs(a - b); return closed ? Math.min(d, N - d) : d; };

// ---- a map in the terminal ----
if (opt.ascii) {
  const b = td.bounds, COLS = Number(opt.cols ?? 150), sc = (b.maxX - b.minX + 200) / COLS, ROWS = Math.ceil((b.maxZ - b.minZ + 200) / (sc * 2));
  const g = Array.from({ length: ROWS }, () => new Array<string>(COLS).fill(' '));
  const put = (q: Sample, ch: string) => { const c = Math.floor((q.x - b.minX + 100) / sc), r = Math.floor((q.z - b.minZ + 100) / (sc * 2)); if (r >= 0 && r < ROWS && c >= 0 && c < COLS) g[r][c] = ch; };
  const CP = opt.ascii === '2', C36 = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
  S.forEach((q, i) => put(q, q.bridge ? '=' : q.zeroG ? '~' : q.roof > 0 ? ':' : CP ? (q.canyon ? '#' : q.lake ? 'o' : q.ramp > 0 || q.gap ? '^' : '.') : C36[Math.floor(36 * i / N)]));
  for (const p of td.paths.slice(1)) p.samples.forEach(q => put(q, CP ? (p.alt ? '+' : p.isCave ? '%' : '*') : String.fromCharCode(64 + p.id)));
  // ascii=2: the control points of `def.pts` by their index (0-9, a-z, A-Z) on a road drawn as '.', '#' canyon, 'o' basin, '^' ramp
  if (CP) def.pts.forEach((c, k) => put({ x: c[0] * U, z: c[1] * U } as Sample, C36[k % 62]));
  console.log(g.map(r => r.join('').replace(/\s+$/, '')).join('\n'));
  if (CP) {
    const runs = (f: (q: Sample) => unknown) => { const o: string[] = []; let a = -1; for (let i = 0; i <= N; i++) { const on = i < N && f(S[i]); if (on && a < 0) a = i; if (!on && a >= 0) { o.push(`${a}–${i - 1} (y ${S[a].y.toFixed(0)})`); a = -1; } } return o.join(' ') || '–'; };
    console.log(`${id}: N=${N} ${(td.main.length / 1000).toFixed(2)} km · crossings ${td.crossings.length} · bridges ${runs(q => q.bridge)} · underpasses ${runs(q => q.underpass)} · y ${Math.min(...S.map(q => q.y)).toFixed(0)}..${Math.max(...S.map(q => q.y)).toFixed(0)}`);
  }
  console.log(`(${sc.toFixed(0)} m per column, ${(sc * 2).toFixed(0)} m per row · main road 0-9a-z = progress in 36ths (one = ${Math.round(N / 36)} samples), '=' bridge, ':' roofed, '~' tube · A, B … = branch 1, 2 …)`);
}

// ---- where a fork or a merge may lie ----
const plain = (c: number) => {
  if (c < 110 || c > N - 110) return false;
  for (let k = -40; k <= 50; k += 2) { const q = Wm(c + k); if (q.gap || q.ramp > 0 || q.zeroG || q.bridge || q.underpass || q.lake || q.openL || q.openR || q.link >= 0) return false; }
  return true;
};
const bend = (c: number) => { let b = 0, cv = 0; for (let k = -14; k <= 40; k += 2) { const q = Wm(c + k); b = Math.max(b, Math.abs(q.bank)); cv = Math.max(cv, Math.abs(q.curv)); } return { b, cv }; };
const taken = td.paths.filter(p => p.alt).map(p => [p.mainFrom - 60, p.mainTo + 60] as [number, number]);
const [fromLo, fromHi] = range('from', 110, N - 110), [toLo, toHi] = range('to', 110, N - 110);
const spots: { i: number; b: number; cv: number }[] = [];
const HW_MAX = [...S].map(q => q.hw).sort((a, b) => a - b)[N >> 1] * 1.3; const BANK = Number(opt.bank ?? 0.14), CVR = Number(opt.cv ?? 180), plainAt: number[] = [];
for (let i = 110; i <= N - 110; i += 10) {
  if (!plain(i)) continue;
  plainAt.push(i);
  const q = bend(i); if (q.b > BANK || q.cv > 1 / CVR ) continue;
  spots.push({ i, ...q });
}
if (opt.forks) {
  const runsOf = (l: number[]) => { const runs: string[] = []; let a = -1, prev = -1; for (const i of l) { if (a < 0) a = i; else if (i - prev > 10) { runs.push(`${a}–${prev}`); a = i; } prev = i; } if (a >= 0) runs.push(`${a}–${prev}`); return runs.join(' '); };
  console.log(`${id}: N=${N} · plain road (what the builder asks for): ${runsOf(plainAt)}`);
  console.log(`  of it straight (R > ${CVR} m) and unbanked (< ${BANK}): ${runsOf(spots.map(q => q.i))}`);
  // what lies where on the main road, in samples and as the lap fraction the fields of a TrackDef are written in
  const what = (f: (q: Sample) => unknown) => { const o: string[] = []; let a = -1; for (let i = 0; i <= N; i++) { const on = i < N && !!f(S[i]); if (on && a < 0) a = i; if (!on && a >= 0) { o.push(`${a}–${i - 1} (${(a / N).toFixed(3)}–${((i - 1) / N).toFixed(3)})`); a = -1; } } return o.join(' ') || '–'; };
  console.log(`  ramps: ${what(q => q.ramp > 0)}\n  gaps: ${what(q => q.gap)}\n  roofed: ${what(q => q.roof > 0)}\n  tubes: ${what(q => q.zeroG)}\n  canyon: ${what(q => q.canyon)}\n  open flats: ${what(q => q.openL || q.openR)}\n  forks and merges: ${what(q => q.link >= 0)}\n  lake: ${what(q => q.lake)}`);
  console.log(`  wide (half width over ${HW_MAX.toFixed(0)} m – an open flat: no fork there): ${what(q => q.hw > HW_MAX)}`);
  console.log(`  set pieces: ${td.setPieces.map(o => `${o.type} ${o.idx} (${(o.idx / N).toFixed(3)})`).join(' · ') || '–'}\n  obstacles: ${td.obstacles.length} · hazards: ${td.hazards.length}`);
  process.exit(0);
}

// ---- how far every point of the map is from the nearest road edge (and which road that is) ----
const CELL = 8, bb = td.bounds, PAD = 500, gx0 = bb.minX - PAD, gz0 = bb.minZ - PAD, gnx = Math.ceil((bb.maxX - bb.minX + 2 * PAD) / CELL), gnz = Math.ceil((bb.maxZ - bb.minZ + 2 * PAD) / CELL);
const clr = new Float32Array(gnx * gnz).fill(1e9), own = new Int32Array(gnx * gnz).fill(-1);
for (const p of td.paths) for (let j = 0; j < p.samples.length; j++) {
  const q = p.samples[j], R = q.hw + 70, c0 = Math.floor((q.x - gx0) / CELL), r0 = Math.floor((q.z - gz0) / CELL), rr = Math.ceil(R / CELL);
  for (let dr = -rr; dr <= rr; dr++) for (let dc = -rr; dc <= rr; dc++) {
    const c = c0 + dc, r = r0 + dr; if (c < 0 || r < 0 || c >= gnx || r >= gnz) continue;
    const d = Math.hypot(gx0 + (c + 0.5) * CELL - q.x, gz0 + (r + 0.5) * CELL - q.z) - q.hw, k = r * gnx + c;
    if (d < clr[k]) { clr[k] = d; own[k] = p.id * 100000 + j; }
  }
}
const at = (x: number, z: number) => { const c = Math.floor((x - gx0) / CELL), r = Math.floor((z - gz0) / CELL); return c < 0 || r < 0 || c >= gnx || r >= gnz ? -1 : r * gnx + c; };

// ---- the mouths as the builder lays them (trackBuilder.ts, block "Nebenstrecken") ----
const edge = (i: number, side: number, extra: number) => { const s = Wm(i), off = side * (s.hw - aHw * 0.9 + extra), cl = Math.max(-s.hw, Math.min(s.hw, off)); return new THREE.Vector3(s.x + s.rx * off, s.y - cl * s.bank + 0.05, s.z + s.rz * off); };
interface Shape { ia: number; ib: number; sA: number; sB: number; a: number; b: number; be: number; ga: number; nw: number }
const K = 64, px = new Float64Array(K + 1), pz = new Float64Array(K + 1);
/** the free part of a route: from the end of the fork mouth to the start of the merge mouth; fills px / pz, returns its length */
function trace(sh: Shape) {
  const M0 = edge(sh.ia + 30, sh.sA, 26), E0 = edge(sh.ia + 14, sh.sA, 9), M1 = edge(sh.ib - 30, sh.sB, 26), E1 = edge(sh.ib - 14, sh.sB, 9);
  let d0x = M0.x - E0.x, d0z = M0.z - E0.z, d1x = E1.x - M1.x, d1z = E1.z - M1.z; const l0 = Math.hypot(d0x, d0z), l1 = Math.hypot(d1x, d1z); d0x /= l0; d0z /= l0; d1x /= l1; d1z /= l1;
  const cx = M1.x - M0.x, cz = M1.z - M0.z, D = Math.hypot(cx, cz), nx = -cz / D, nz = cx / D;
  let L = 0;
  for (let k = 0; k <= K; k++) {
    const t = k / K, t2 = t * t, t3 = t2 * t, h00 = 2 * t3 - 3 * t2 + 1, h10 = t3 - 2 * t2 + t, h01 = -2 * t3 + 3 * t2, h11 = t3 - t2;
    const sn = Math.sin(Math.PI * t), off = D * (sh.be * sn * sn + sh.ga * Math.sin(sh.nw * Math.PI * t) * sn);
    px[k] = h00 * M0.x + h10 * d0x * sh.a * D + h01 * M1.x + h11 * d1x * sh.b * D + nx * off;
    pz[k] = h00 * M0.z + h10 * d0z * sh.a * D + h01 * M1.z + h11 * d1z * sh.b * D + nz * off;
    if (k) L += Math.hypot(px[k] - px[k - 1], pz[k] - pz[k - 1]);
  }
  return { L, D, y0: M0.y, y1: M1.y };
}
interface Cand extends Shape { score: number; ratio: number; rMin: number; clear: number; L: number; cross: number[] }
const cands: Cand[] = [];
const sides = opt.side ? [Number(opt.side)] : [1, -1];
let tried = 0;
for (const fa of spots) {
  // (no fork on the grid straight or just before the line: eleven pods side by side do not sort themselves into a mouth)
  if (fa.i < fromLo || fa.i > fromHi || Wm(fa.i).hw > HW_MAX || idxDist(fa.i, td.startIdx) < 300 || idxDist(fa.i, td.finishIdx) < 200) continue; // (no fork in an open flat: a rival does not reach a mouth 40 m off the centre line)
  for (const fb of spots) {
    if (fb.i < toLo || fb.i > toHi || idxDist(fb.i, td.startIdx) < 150 || idxDist(fb.i, td.finishIdx) < 200) continue;
    const mLen = (fb.i - fa.i + 24) * 2; if (mLen < lenLo || mLen > lenHi) continue;
    if (taken.some(([a, b]) => fa.i <= b && fb.i >= a)) continue; // (the stretch another Nebenstrecke bypasses)
    const A = Wm(fa.i), B = Wm(fb.i), chord = Math.hypot(B.x - A.x, B.z - A.z); if (chord > ratHi * mLen || chord < 0.18 * mLen) continue;
    for (const sA of sides) for (const sB of [1, -1]) for (const a of [0.35, 0.6, 0.9]) for (const b of [0.35, 0.6, 0.9]) for (const be of [-0.6, -0.45, -0.3, -0.15, 0, 0.15, 0.3, 0.45, 0.6]) for (const nw of [2, 3, 4, 5]) for (const ga of nw === 2 ? [-0.2, -0.1, 0, 0.1, 0.2] : [-0.09, -0.05, 0.05, 0.09]) {
      const sh: Shape = { ia: fa.i, ib: fb.i, sA, sB, a, b, be, ga, nw }, { L } = trace(sh), Lt = L + 170, ratio = Lt / mLen; tried++;
      if (ratio < ratLo || ratio > ratHi) continue;
      // bends: the radius of the circle through every three points 2 steps apart
      let rMin = 1e9, bad = false;
      for (let k = 2; k <= K - 2 && !bad; k++) {
        const ax = px[k - 2], az = pz[k - 2], bx = px[k], bz = pz[k], cx = px[k + 2], cz = pz[k + 2];
        const ab = Math.hypot(bx - ax, bz - az), bc = Math.hypot(cx - bx, cz - bz), ca = Math.hypot(ax - cx, az - cz), area = Math.abs((bx - ax) * (cz - az) - (bz - az) * (cx - ax)) / 2;
        const r = area < 1e-6 ? 1e9 : ab * bc * ca / (4 * area); if (r < rMin) rMin = r; if (r < RMIN) bad = true;
      }
      if (bad || rMin > RMAX) continue;
      // what it comes near
      let clear = 1e9; const cross: number[] = []; let run = 0, runs = 0;
      for (let k = 1; k < K && !bad; k++) {
        const c = at(px[k], pz[k]); if (c < 0) { bad = true; break; }
        const o = own[c], pid = Math.floor(o / 100000), j = o % 100000, d = clr[c] - aHw;
        const mouth = o >= 0 && pid === 0 && (idxDist(j, fa.i) < 75 || idxDist(j, fb.i) < 75);
        if (mouth) { if (k > K * 0.22 && k < K * 0.78 && d < 14) bad = true; run = 0; continue; } // (it may not come back to its own fork or merge)
        if (o < 0 || d >= (deck ? 14 : CLEAR)) { if (d < clear) clear = d; run = 0; continue; }
        if (!deck) { bad = true; break; }
        const q = td.paths[pid].samples[j];
        if (q.zeroG || q.gap || q.ramp > 0 || q.lake) { bad = true; break; }
        const sAlong = k / K * Lt; if (sAlong < 420 || sAlong > Lt - 420) { bad = true; break; } // (room to climb over it)
        if (run === 0) { runs++; cross.push(k); } run++; if (run > 7) bad = true; // (it crosses, it does not run along)
      }
      if (bad || runs > 3) continue;
      // a branch leaves on the outside of a bend and comes back on the outside: on the inside the mouth turns twice as sharply
      const A0 = Wm(fa.i), A1 = Wm(fa.i + 40), B0 = Wm(fb.i), B1 = Wm(fb.i - 40);
      const inA = Math.max(0, ((A1.x - A0.x) * A0.rx + (A1.z - A0.z) * A0.rz) * sA), inB = Math.max(0, ((B1.x - B0.x) * B0.rx + (B1.z - B0.z) * B0.rz) * sB);
      const score = (inA + inB) * 0.25 + Math.abs(ratio - (ratLo + ratHi) / 2) * 12 + Math.max(0, 140 - rMin) / 30 + (deck ? (runs === 0 ? 2.5 : 0) : Math.max(0, 45 - clear) / 15) + (fa.b + fb.b) * 14 + (fa.cv + fb.cv) * 400 + Math.abs(mLen - 2500) / 1500 + (Math.abs(be) + Math.abs(ga)) * 1.5;
      cands.push({ ...sh, score, ratio, rMin, clear, L: Lt, cross });
    }
  }
}
cands.sort((p, q) => p.score - q.score);
// the best of every (fork, merge) neighbourhood
// (which neighbourhood of fork and merge a candidate belongs to: the best of each is shown, up to three more are tried when the
//  builder turns one down)
const hood = (c: Cand) => `${Math.round(c.ia / 80)}:${Math.round(c.ib / 80)}`, fails = new Map<string, number>(), shownAt: Cand[] = [];
const picks = cands; let builds = 0;
console.log(`${id}: N=${N}, ${spots.length} fork spots, ${tried} curves tried, ${cands.length} fit · kind ${kind}, half width ${aHw} m`);

// ---- a candidate as `AltDef`: control points every ~150 m, heights ----
function toAlt(c: Cand): AltDef {
  const { L, y0, y1 } = trace(c), cum = [0]; for (let k = 1; k <= K; k++) cum.push(cum[k - 1] + Math.hypot(px[k] - px[k - 1], pz[k] - pz[k - 1]));
  const posAt = (s: number) => { let k = 1; while (k < K && cum[k] < s) k++; const f = (s - cum[k - 1]) / Math.max(1e-6, cum[k] - cum[k - 1]); return [px[k - 1] + (px[k] - px[k - 1]) * f, pz[k - 1] + (pz[k] - pz[k - 1]) * f]; };
  const n = Math.max(4, Math.min(14, Math.round(L / 150))), at0 = 45, stops: number[] = []; for (let k = 0; k < n; k++) stops.push(at0 + (L - 2 * at0) * k / (n - 1));
  // heights: the line from mouth to mouth, a dip (gallery) or a hump (gantry), and for a gantry the height it needs over every road
  const dip = Number(opt.dip ?? (kind === 'mine' ? 6 : 0)), hump = Number(opt.hump ?? 8), slope = Math.max(0.05, 0.1 - Math.abs(y1 - y0) / L);
  const need: { s: number; y: number }[] = [];
  if (deck) for (let k = 1; k < K; k++) {
    const cc = at(px[k], pz[k]), o = own[cc]; if (o < 0 || clr[cc] - aHw >= 22) continue;
    const pid = Math.floor(o / 100000), j = o % 100000; if (pid === 0 && (idxDist(j, c.ia) < 75 || idxDist(j, c.ib) < 75)) continue;
    const q = td.paths[pid].samples[j]; need.push({ s: cum[k], y: q.y + q.ramp + (q.roof > 0 ? q.roof + 11 : ALT_SEP) + 2.5 });
  }
  for (const nd of need) if (stops.every(s => Math.abs(s - nd.s) > 50)) stops.push(nd.s);
  stops.sort((p, q) => p - q);
  const yAt = (s: number) => {
    const t = s / L, sn = Math.sin(Math.PI * t); let y = y0 + (y1 - y0) * t + (deck ? hump : -dip) * sn * sn;
    for (const nd of need) y = Math.max(y, nd.y - slope * Math.max(0, Math.abs(s - nd.s) - 50));
    return y;
  };
  const A = Wm(c.ia), B = Wm(c.ib), r3 = (v: number) => Math.round(v / U * 1000) / 1000, r2 = (v: number) => Math.round(v / U * 100) / 100;
  const pts: [number, number, number][] = [[r3(A.x), r3(A.z), 0]];
  for (const s of stops) { const [x, z] = posAt(s); pts.push([r2(x), r2(z), Math.round(yAt(s) * 2) / 2]); }
  pts.push([r3(B.x), r3(B.z), 0]);
  return { kind, hw: aHw, pts };
}

// ---- built by the real builder ----
const lit = (a: AltDef) => `{ kind: '${a.kind}', hw: ${a.hw}, pts: [${a.pts.map(p => `[${p.join(',')}]`).join(',')}] },`;
const warn = console.warn; let shown = 0;
for (const c of picks) {
  if (shown >= TOP || builds >= TOP * 8) break;
  const hk = hood(c); if ((fails.get(hk) ?? 0) >= 4 || shownAt.some(q => Math.abs(q.ia - c.ia) < 300 && Math.abs(q.ib - c.ib) < 300)) continue;
  builds++; fails.set(hk, (fails.get(hk) ?? 0) + 1);
  const alt = toAlt(c), msgs: string[] = []; console.warn = (m: string) => { msgs.push(String(m)); };
  const t2 = buildTrack({ ...base, alts: [...(base.alts ?? []), alt] }); console.warn = warn;
  const br: Path | undefined = t2.paths.filter(p => p.alt)[(base.alts ?? []).length];
  if (!br || msgs.some(m => m.includes(`Nebenstrecke ${(base.alts ?? []).length} left out`))) { if (opt.verbose) console.log(`  (fork ${c.ia} → merge ${c.ib}: ${msgs.join(' | ')})`); continue; }
  const P = br.samples, n = P.length; let grade = 0, rMin = 1e9, rAt = 0, top = -1e9, low = 1e9, roofed = 0, bridge = 0;
  for (let i = 4; i < n - 4; i++) { grade = Math.max(grade, Math.abs(P[i + 4].y - P[i - 4].y) / 16); if (i > 30 && i < n - 30 && 1 / Math.max(1e-6, Math.abs(P[i].curv)) < rMin) { rMin = 1 / Math.max(1e-6, Math.abs(P[i].curv)); rAt = i; } top = Math.max(top, P[i].y); low = Math.min(low, P[i].y); if (P[i].roof > 0) roofed++; if (P[i].bridge) bridge++; }
  const mLen = (br.mainTo - br.mainFrom) * 2;
  if (rMin < Math.min(90, RMIN)) { if (opt.verbose) console.log(`  (fork ${c.ia} → merge ${c.ib}: built with a bend of ${rMin.toFixed(0)} m at its sample ${rAt} of ${n}, shape a${c.a} b${c.b} β${c.be} γ${c.ga})`); continue; }
  shownAt.push(c);
  shown++;
  let gains = '';
  if (opt.gain) gains = ' · gain ' + [0, 3, 7].map(pod => { const a = routeRun(t2, br, 0, pod), b = routeRun(t2, br, br.id, pod); return b.crashed ? 'CRASHED' : !(b.time === b.time) ? 'NEVER OUT' : b.onBranch < 1 ? 'NOT TAKEN' : `${(a.time - b.time >= 0 ? '+' : '') + (a.time - b.time).toFixed(1)} s (min ${b.vMin.toFixed(0)} m/s, ${b.wall} ×)`; }).join(' / ');
  console.log(`\n#${shown} fork ${c.ia} (${c.sA > 0 ? 'right' : 'left'}) → merge ${c.ib} (${c.sB > 0 ? 'right' : 'left'}): ${Math.round(br.length)} m for ${mLen} m (${(br.length / mLen).toFixed(2)}) · y ${P[0].y.toFixed(0)} → ${low.toFixed(0)}..${top.toFixed(0)} → ${P[n - 1].y.toFixed(0)} · steepest ${(grade * 100).toFixed(0)} % · tightest R ${rMin.toFixed(0)} m · ${deck ? `crosses ${c.cross.length} ×, bridge ${bridge * 2} m` : `clear ${c.clear.toFixed(0)} m, roofed ${roofed * 2} m`} · shape a${c.a} b${c.b} β${c.be} γ${c.ga}/${c.nw} score ${c.score.toFixed(2)}${gains}`);
  console.log('  ' + lit(alt));
}
if (!shown) console.log('nothing fits – widen len= / ratio= / rmin= / clear=, or look at forks=1 and ascii=1');
