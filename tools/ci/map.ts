// Track map (dev helper, 2026-12-05): draws a built track from above into tools/harness/out/map.html – the tool for laying out a track
// and its Nebenstrecken (`TrackDef.alts`). Build and run:
//   npx esbuild tools/ci/map.ts --bundle --platform=node --format=esm --outfile=tools/ci/out/map.mjs --log-level=error && node tools/ci/out/map.mjs oovo
// then open http://127.0.0.1:5174/map.html (the shot server, `preview_start podracer-shots`). A second argument "x0,z0,x1,z1" (in the
// units of the grid) shows that window only – labels keep their size on screen, so a window is how to read the numbers.
// The grid is in the units of `TrackDef.pts` (1 unit = 100 m × TRACK_SCALE), so a point read off the map can be typed into data.ts.
// Colours: grey = natural ground · blue = built deck · violet = zero-G tube · brown = cave / gallery · dark = tunnel · white edge = bridge ·
// yellow edge = underpass · orange = shortcut · cyan = cave branch · green = Nebenstrecke · red dots = open edge (fork mouth) ·
// red discs = obstacles. White labels: sample index / height (m) of the main road; "p2:120/14" = the same on branch 2.
// Yellow numbers = the designer's control points, green circles = the points of the Nebenstrecken.
// The console lists where every control point lies on the lap (sample, fraction – `canyons`, `ramps` and set pieces are given in
// fractions) and, for every branch, its length against the main road it bypasses, its steepest grade and its tightest bend.
import fs from 'node:fs';
import path from 'node:path';
import { TRACKS } from '../../src/game/data';
import { buildTrack, TRACK_SCALE, type Path, type Sample } from '../../src/game/trackBuilder';
import { SURFACES } from '../../src/game/surfaces';

const id = process.argv[2] ?? 'oovo', def = TRACKS.find(t => t.id === id);
if (!def) { console.error('unknown track', id); process.exit(1); }
const td = buildTrack(def), U = 100 * TRACK_SCALE, b = td.bounds, pad = 160;
const x0 = b.minX - pad, z0 = b.minZ - pad, W = b.maxX - b.minX + 2 * pad, H = b.maxZ - b.minZ + 2 * pad;
const win = process.argv[3]?.split(',').map(Number); // optional window: x0,z0,x1,z1 in layout units
const vb = win && win.length === 4 ? [win[0] * U, win[1] * U, (win[2] - win[0]) * U, (win[3] - win[1]) * U] : [x0, z0, W, H];
const PXW = 1264, PXH = 704, scale = Math.min(PXW / vb[2], PXH / vb[3]), F = 15 / scale; // F = a 15 px letter in metres
const out: string[] = [];
const kindOf = (p: Path) => p.isCave ? 'cave' : p.alt ? 'alt' : 'sc';
const colour = (p: Path, q: Sample) => {
  if (q.zeroG) return '#b060ff';
  if (q.roof > 0) return q.tun === 3 ? '#8a5a2a' : '#1c2c2c';
  if (p.id > 0) return p.isCave ? '#30c8e8' : p.alt ? '#38c060' : '#f0a020';
  return q.surf > 0 && SURFACES[q.surf].id !== 'deck' ? '#8c8c8c' : '#4a78c8';
};
for (const p of td.paths) {
  const S = p.samples, n = S.length;
  // the road as quads of its real width, one colour run after the other
  let a = 0;
  for (let i = 1; i <= n; i++) {
    if (i < n && colour(p, S[i]) === colour(p, S[a]) && !!S[i].gap === !!S[a].gap && i - a < 40) continue;
    const e = Math.min(n - 1, i), L: string[] = [], R: string[] = [];
    for (let k = a; k <= e; k += 2) { const q = S[k]; L.push(`${(q.x - q.rx * q.hw).toFixed(1)},${(q.z - q.rz * q.hw).toFixed(1)}`); R.push(`${(q.x + q.rx * q.hw).toFixed(1)},${(q.z + q.rz * q.hw).toFixed(1)}`); }
    if (!S[a].gap) out.push(`<polygon points="${L.join(' ')} ${R.reverse().join(' ')}" fill="${colour(p, S[a])}" fill-opacity="${p.id > 0 ? 0.9 : 0.8}"/>`);
    a = e; if (i >= n) break;
  }
  // edges: bridge / underpass
  for (const [flag, col] of [['bridge', '#ffffff'], ['underpass', '#ffe040']] as const) {
    let s0 = -1;
    for (let i = 0; i <= n; i++) {
      const on = i < n && !!(S[i] as unknown as Record<string, unknown>)[flag];
      if (on && s0 < 0) s0 = i;
      if (!on && s0 >= 0) {
        for (const sd of [-1, 1]) { const pts: string[] = []; for (let k = s0; k < i; k += 2) { const q = S[k]; pts.push(`${(q.x + q.rx * sd * q.hw).toFixed(1)},${(q.z + q.rz * sd * q.hw).toFixed(1)}`); } out.push(`<polyline points="${pts.join(' ')}" fill="none" stroke="${col}" stroke-width="${(2 / scale).toFixed(2)}"/>`); }
        s0 = -1;
      }
    }
  }
  // open sides (fork mouths)
  for (let i = 0; i < n; i += 2) { const q = S[i]; for (const sd of [-1, 1]) if (sd > 0 ? q.openR : q.openL) out.push(`<circle cx="${(q.x + q.rx * sd * q.hw).toFixed(1)}" cy="${(q.z + q.rz * sd * q.hw).toFixed(1)}" r="${(1.6 / Math.max(scale, 0.3)).toFixed(2)}" fill="#ff3030"/>`); }
  // labels
  const step = p.id === 0 ? (win ? 100 : 250) : (win ? 50 : 100);
  for (let i = 0; i < n; i += step) { const q = S[i]; out.push(`<text x="${(q.x + q.rx * (q.hw + F * 0.4)).toFixed(0)}" y="${(q.z + q.rz * (q.hw + F * 0.4)).toFixed(0)}" font-size="${(p.id === 0 ? F : F * 0.85).toFixed(1)}" fill="${p.id === 0 ? '#fff' : '#bfe'}">${p.id ? 'p' + p.id + ':' : ''}${i}/${Math.round(q.y + q.ramp)}</text>`); out.push(`<circle cx="${q.x.toFixed(1)}" cy="${q.z.toFixed(1)}" r="${(2.5 / scale).toFixed(2)}" fill="#fff"/>`); }
}
for (const o of td.obstacles) out.push(`<circle cx="${o.x.toFixed(1)}" cy="${o.z.toFixed(1)}" r="${o.r.toFixed(1)}" fill="#e04040"/>`);
for (const sp of td.setPieces) out.push(`<text x="${sp.x.toFixed(0)}" y="${sp.z.toFixed(0)}" font-size="${F.toFixed(1)}" fill="#ff80c0">${sp.type}</text>`);
{ const s = td.main.samples[td.startIdx]; out.push(`<circle cx="${s.x.toFixed(1)}" cy="${s.z.toFixed(1)}" r="${(9 / scale).toFixed(1)}" fill="none" stroke="#40ff60" stroke-width="${(3 / scale).toFixed(2)}"/>`); }
// the designer's control points and the grid in their units
const grid: string[] = [], lw = (1 / scale).toFixed(2);
for (let gx = Math.floor(vb[0] / U); gx <= Math.ceil((vb[0] + vb[2]) / U); gx++) grid.push(`<line x1="${gx * U}" y1="${vb[1]}" x2="${gx * U}" y2="${vb[1] + vb[3]}" stroke="#ffffff" stroke-opacity="${gx % 5 === 0 ? 0.3 : 0.12}" stroke-width="${lw}"/><text x="${gx * U + F * 0.2}" y="${vb[1] + F}" font-size="${(F * 0.85).toFixed(1)}" fill="#9ab">${gx}</text>`);
for (let gz = Math.floor(vb[1] / U); gz <= Math.ceil((vb[1] + vb[3]) / U); gz++) grid.push(`<line x1="${vb[0]}" y1="${gz * U}" x2="${vb[0] + vb[2]}" y2="${gz * U}" stroke="#ffffff" stroke-opacity="${gz % 5 === 0 ? 0.3 : 0.12}" stroke-width="${lw}"/><text x="${vb[0] + F * 0.2}" y="${gz * U - F * 0.2}" font-size="${(F * 0.85).toFixed(1)}" fill="#9ab">${gz}</text>`);
def.pts.forEach(([x, z], i) => out.push(`<text x="${(x * U - F * 0.4).toFixed(0)}" y="${(z * U + F * 0.4).toFixed(0)}" font-size="${F.toFixed(1)}" fill="#ffd060" font-weight="bold">${i}</text>`));
for (const a of def.alts ?? []) a.pts.forEach(([x, z], i) => out.push(`<circle cx="${(x * U).toFixed(0)}" cy="${(z * U).toFixed(0)}" r="${(4 / scale).toFixed(1)}" fill="none" stroke="#60ff90" stroke-width="${(1.5 / scale).toFixed(2)}"/><text x="${(x * U + F * 0.4).toFixed(0)}" y="${(z * U - F * 0.3).toFixed(0)}" font-size="${(F * 0.8).toFixed(1)}" fill="#60ff90">${i}</text>`));
const html = `<!doctype html><meta charset="utf-8"><title>map ${id}</title><body style="margin:0;background:#0c1016"><svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb.join(' ')}" style="width:${PXW}px;height:${PXH}px;display:block" preserveAspectRatio="xMidYMid meet">${grid.join('')}${out.join('')}</svg>`;
const file = path.join('tools', 'harness', 'out', 'map.html'); fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, html);
const S = td.main.samples;
{ // where each control point of the designer lies on the lap (sample / fraction)
  const at = def.pts.map(([x, z]) => { let bi = 0, bd = 1e18; S.forEach((s, i) => { const d = (s.x - x * U) ** 2 + (s.z - z * U) ** 2; if (d < bd) { bd = d; bi = i; } }); return bi; });
  console.log('control points: ' + at.map((i, k) => `${k}@${i}(${(i / td.N).toFixed(3)})`).join(' '));
}
const runsOf = (f: (s: Sample) => boolean) => { const r: string[] = []; let a = -1; for (let i = 0; i <= td.N; i++) { const on = i < td.N && f(S[i]); if (on && a < 0) a = i; if (!on && a >= 0) { r.push(`${a}–${i - 1}`); a = -1; } } return r.join(' ') || '–'; };
console.log(`${id}: N=${td.N} ${(td.main.length / 1000).toFixed(2)} km · crossings ${td.crossings.length} · y ${b.minY.toFixed(0)}..${b.maxY.toFixed(0)}`);
console.log(`  zero-G ${runsOf(s => s.zeroG)} · tunnels ${runsOf(s => s.roof > 0 && s.tun !== 3)} · caves ${runsOf(s => s.roof > 0 && s.tun === 3)} · bridges ${runsOf(s => !!s.bridge)} · underpasses ${runsOf(s => !!s.underpass)} · ramps ${runsOf(s => s.ramp > 0)} · gaps ${runsOf(s => s.gap)}`);
console.log(`  set pieces ${td.setPieces.map(sp => `${sp.type}@${sp.idx}`).join(' ') || '–'} · wide flats ${runsOf(s => s.hw > 40)}`);
for (const p of td.paths.slice(1)) {
  const P = p.samples, n = P.length; let grade = 0, rMin = 1e9, top = -1e9, low = 1e9, roofed = 0, bridge = 0;
  for (let i = 4; i < n - 4; i++) { grade = Math.max(grade, Math.abs(P[i + 4].y - P[i - 4].y) / 16); if (i > 30 && i < n - 30) rMin = Math.min(rMin, 1 / Math.max(1e-6, Math.abs(P[i].curv))); top = Math.max(top, P[i].y); low = Math.min(low, P[i].y); if (P[i].roof > 0) roofed++; if (P[i].bridge) bridge++; }
  const mLen = (p.mainTo - p.mainFrom) * 2;
  console.log(`  path ${p.id} ${kindOf(p)}${p.alt ? ' ' + p.alt : ''}: ${Math.round(p.length)} m for ${mLen} m of main road (${(p.length / mLen).toFixed(2)}) · main ${p.mainFrom}..${p.mainTo} · y ${P[0].y.toFixed(0)} → ${low.toFixed(0)}..${top.toFixed(0)} → ${P[n - 1].y.toFixed(0)} · steepest ${(grade * 100).toFixed(0)} % · tightest bend R ${rMin.toFixed(0)} m · roofed ${roofed * 2} m · bridge ${bridge * 2} m · hw ${P[n >> 1].hw.toFixed(0)}`);
}
console.log(`-> ${file}`);
