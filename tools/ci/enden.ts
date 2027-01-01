// Ends of rock walls that stand free in the driver's view (2026-01-01 2027, issue #48: "half mountains"). A wall is a row of cross-sections. At its end it dives
// into the hill behind it – if there is a hill. Where only the next wall stands there, one sees its cut edge or the bare land between the two.
// For every wall: the edge of its first and its last row, point by point. Free = more than GAP metres in front of or above the land. Seen = nothing stands between
// it and the eye of a driver who looks ahead on one of the roads.
//
//   npx esbuild tools/ci/enden.ts --bundle --platform=node --format=esm --outfile=tools/ci/out/enden.mjs --log-level=error
//   node --max-old-space-size=6000 tools/ci/out/enden.mjs frost howler        metres of free edge in view, the worst places with a camera for game.html
import { canyonWalls } from '../../src/game/cliffFace';
import { courseLand } from '../../src/game/courses';
import { THEMES, TRACKS } from '../../src/game/data';
import { makeTerrainField, terrainCell } from '../../src/game/terrain';
import { buildTrack } from '../../src/game/trackBuilder';

const GAP = 1.1, FAR = 230, STEP = 1.6, OPEN = 5;
export interface FreeEnd { wall: number; last: boolean; /** metres of edge that are free and in view */ seen: number; free: number; high: number; x: number; y: number; z: number; /** the eye that sees most of it */ eye: [number, number, number]; path: number; at: number }

export function freeEnds(id: string, geometry = 2): { ends: FreeEnd[]; walls: number } {
  const def = TRACKS.find(t => t.id === id)!, theme = THEMES[def.theme], td = buildTrack(def), cell = terrainCell(geometry), field = courseLand(td, makeTerrainField(td, theme, cell)); if (!field.canyon) return { ends: [], walls: 0 };
  const land = field.heightAt, W = canyonWalls({ td, plan: field.canyon, land, ceil: field.ceil, edgeDist: field.edgeDist, cell, geometry, detail: 1 });
  // rock as a height field that knows several storeys is not needed: triangles in a grid of cells, asked along a line of sight
  const C = 6, tri = new Map<number, number[]>(), key = (x: number, z: number) => Math.floor(x / C) * 65536 + Math.floor(z / C), P = W.parts.map(g => g.attributes.position.array as Float32Array), I = W.parts.map(g => g.index!.array);
  P.forEach((p, k) => { const ix = I[k]; for (let t = 0; t < ix.length; t += 3) { const a = ix[t] * 3, b = ix[t + 1] * 3, c = ix[t + 2] * 3, x0 = Math.min(p[a], p[b], p[c]), x1 = Math.max(p[a], p[b], p[c]), z0 = Math.min(p[a + 2], p[b + 2], p[c + 2]), z1 = Math.max(p[a + 2], p[b + 2], p[c + 2]); if (x1 - x0 > 60 || z1 - z0 > 60) continue;
    for (let i = Math.floor(x0 / C); i <= Math.floor(x1 / C); i++) for (let j = Math.floor(z0 / C); j <= Math.floor(z1 / C); j++) { const q = i * 65536 + j, l = tri.get(q); if (l) l.push(k, t); else tri.set(q, [k, t]); } } });
  const blocked = (ex: number, ey: number, ez: number, x: number, y: number, z: number) => {
    const dx = x - ex, dy = y - ey, dz = z - ez, L = Math.hypot(dx, dy, dz), most = 1 - 1.2 / L; for (let s = 6; s < L - 2; s += 4) { const t = s / L; if (land(ex + dx * t, ez + dz * t) > ey + dy * t + 0.3) return true; }
    const seen = new Set<number>(); for (let s = 0; s < L; s += C / 2) { const q = key(ex + dx * s / L, ez + dz * s / L); if (seen.has(q)) continue; seen.add(q); const l = tri.get(q); if (!l) continue;
      for (let n = 0; n < l.length; n += 2) { const p = P[l[n]], ix = I[l[n]], t = l[n + 1], a = ix[t] * 3, b = ix[t + 1] * 3, c = ix[t + 2] * 3, e1x = p[b] - p[a], e1y = p[b + 1] - p[a + 1], e1z = p[b + 2] - p[a + 2], e2x = p[c] - p[a], e2y = p[c + 1] - p[a + 1], e2z = p[c + 2] - p[a + 2];
        const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz; if (Math.abs(det) < 1e-9) continue; const inv = 1 / det, tx = ex - p[a], ty = ey - p[a + 1], tz = ez - p[a + 2], u = (tx * px + ty * py + tz * pz) * inv; if (u < 0 || u > 1) continue;
        const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, v = (dx * qx + dy * qy + dz * qz) * inv; if (v < 0 || u + v > 1) continue; const h = (e2x * qx + e2y * qy + e2z * qz) * inv; if (h > 0.002 && h < most) return true; } }
    return false;
  };
  /** metres along the sight behind a point to the next rock or land (40 = nothing) */
  const behind = (ex: number, ey: number, ez: number, x: number, y: number, z: number) => {
    const L = Math.hypot(x - ex, y - ey, z - ez), dx = (x - ex) / L, dy = (y - ey) / L, dz = (z - ez) / L; let near = 40; for (let s = 0.5; s < 40; s += 1) if (land(x + dx * s, z + dz * s) > y + dy * s) { near = s; break; }
    const seen = new Set<number>(); for (let s = 0; s < near; s += C / 2) { const q = key(x + dx * s, z + dz * s); if (seen.has(q)) continue; seen.add(q); const l = tri.get(q); if (!l) continue;
      for (let n = 0; n < l.length; n += 2) { const p = P[l[n]], ix = I[l[n]], t = l[n + 1], a = ix[t] * 3, b = ix[t + 1] * 3, c = ix[t + 2] * 3, e1x = p[b] - p[a], e1y = p[b + 1] - p[a + 1], e1z = p[b + 2] - p[a + 2], e2x = p[c] - p[a], e2y = p[c + 1] - p[a + 1], e2z = p[c + 2] - p[a + 2];
        const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz; if (Math.abs(det) < 1e-9) continue; const inv = 1 / det, tx = x - p[a], ty = y - p[a + 1], tz = z - p[a + 2], u = (tx * px + ty * py + tz * pz) * inv; if (u < 0 || u > 1) continue;
        const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, v = (dx * qx + dy * qy + dz * qz) * inv; if (v < 0 || u + v > 1) continue; const h = (e2x * qx + e2y * qy + e2z * qz) * inv; if (h > 0.05 && h < near) near = h; } }
    return near;
  };
  const eyes = td.paths.flatMap((p, k) => p.samples.map((s, i) => ({ s, i, k })).filter(({ s, i }) => i % 7 === 0 && !(s.roof > 0) && !s.zeroG));
  const ends: FreeEnd[] = [], marks = W.marks;
  for (let m = 0; m < marks.length; m++) for (const last of [false, true]) {
    const k0 = marks[m].parts, k1 = (marks[m + 1]?.parts ?? W.parts.length) - 1; if (k1 < k0) continue; const k = last ? k1 : k0, ix = I[k], p = P[k]; if (ix.length < 6) continue;
    const Pn = Math.max(ix[0], ix[1], ix[2]) - Math.min(ix[0], ix[1], ix[2]); let lo = 1e9, hi = -1; for (const v of ix) { if (v < lo) lo = v; if (v > hi) hi = v; } const row = Math.floor((last ? hi : lo) / Pn) * Pn;
    const pts: [number, number, number][] = []; let yl = 1e9, yh = -1e9, lx = 1e9, ly = 0, lz = 0;
    for (let j = 0; j < Pn; j++) { const x = p[(row + j) * 3], y = p[(row + j) * 3 + 1], z = p[(row + j) * 3 + 2]; yl = Math.min(yl, y); yh = Math.max(yh, y); if (Math.hypot(x - lx, y - ly, z - lz) < STEP) continue; lx = x; ly = y; lz = z;
      let free = true; for (const [a, b] of [[0, 0], [GAP, 0], [-GAP, 0], [0, GAP], [0, -GAP]]) if (land(x + a, z + b) > y - 0.5) { free = false; break; } if (free) pts.push([x, y, z]); }
    if (pts.length < 3) continue; const [cx, , cz] = pts[pts.length >> 1]; let best = 0, eye = eyes[0], by: [number, number, number] = [0, 0, 0];
    for (const e of eyes) { const dx = cx - e.s.x, dz = cz - e.s.z, d = Math.hypot(dx, dz); if (d > FAR || d < 6 || Math.abs(dx * e.s.tx + dz * e.s.tz) < d * 0.5 || (dx * e.s.tx + dz * e.s.tz < 0)) continue; const ey = e.s.y + e.s.ramp + 5; let n = 0; for (const q of pts) if (!blocked(e.s.x, ey, e.s.z, q[0], q[1], q[2]) && behind(e.s.x, ey, e.s.z, q[0], q[1], q[2]) > OPEN) n++; /* (a step no deeper than that is a ledge like any other) */ if (n > best) { best = n; eye = e; by = [e.s.x, ey, e.s.z]; } }
    if (best < 2) continue; const mid = pts[pts.length >> 1]; ends.push({ wall: marks[m].wall, last, seen: best * STEP, free: pts.length * STEP, high: yh - yl, x: mid[0], y: mid[1], z: mid[2], eye: by, path: eye.k, at: eye.i / td.paths[eye.k].samples.length * 100 });
  }
  for (const g of W.parts) g.dispose(); return { ends: ends.sort((a, b) => b.seen - a.seen), walls: marks.length };
}

if (/enden/.test(process.argv[1] ?? '')) for (const id of process.argv.slice(2)) {
  const t0 = Date.now(), { ends, walls } = freeEnds(id, +(process.env.GEO ?? 2)), f = (v: number) => v.toFixed(1);
  console.log(`${id}: ${walls} Wände, ${ends.length} freie Enden im Blick, zusammen ${ends.reduce((s, e) => s + e.seen, 0).toFixed(0)} m Kante (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
  for (const e of ends.slice(0, +(process.env.TOP ?? 8))) console.log(`  Weg ${e.path} bei ${f(e.at)} %: ${e.seen.toFixed(0)} m von ${e.free.toFixed(0)} m Kante, Wand ${e.wall} ${e.last ? 'Ende' : 'Anfang'}, ${e.high.toFixed(0)} m hoch   at_${e.eye.map(f).join('_')}_${f(e.x)}_${f(e.y)}_${f(e.z)}`);
}
