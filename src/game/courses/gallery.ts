// ===== The caves of Tatooine (2KR, 2026-12-29) =====
// Until now these tunnels were smooth tubes with the picture of a stone wall on them. Now they are rock, and no two courses share one:
//  - Mos-Espa-Arena: beds and joints, slabs that broke out of the roof, rubble along the foot. The Arena draws its cooling air from the
//    mountain, so a patched fabric duct hangs in the crown and lamps on arms light the wall across.
//  - Boonta-Kessel: washed out by water that is long gone, long hollows with sharp ridges. Whoever strips the freighter keeps the loot here.
// Rock and fittings are made in Blender as a straight piece of 72 m (tools/blender/fels.py) and bent along the road here.
import * as THREE from 'three/webgpu';
import { kitGeometry, kitPart } from '../kits';
import { trimCut } from '../caveCut';
import { pushOut, through, zoneIn, type Divide } from '../caveWall';
import { rockMesh, type Cave } from '../rockParts';
import { TUNNEL_SHOULDER, type Sample } from '../trackBuilder';

export interface Hole { i: number; lat: number; along: number; across: number }
/** The rock there is round a passage. A side way does not run under a mountain but under a hood that ends 1.2 m above its roof and is narrow where
 *  another road passes: what a cave is hollowed out beyond it could be seen from outside, and through it into the cave (2026-12-29). */
export interface Hood { /** is a point `lat` metres beside and `up` metres above the road inside the rock? */ inside(i: number, lat: number, up: number): boolean; /** metres of rock beside a stretch */ room(side: number, from: number, to: number): number }

/** Lays the corners of a straight piece along the road from sample `from`. `at` = origin of the new mesh, `where` receives sample and side of each corner. */
function bend(C: Cave, S: Sample[], rb: number, from: number, pos: Float32Array, nor: Float32Array, at: THREE.Vector3, turn = 0, hood?: Hood) {
  const n = pos.length / 3, P = new Float32Array(n * 3), N = new Float32Array(n * 3), along = new Float32Array(n), side = new Float32Array(n);
  const mx = turn & 2 ? -1 : 1, back = !!(turn & 1), mz = back ? -1 : 1;
  for (let v = 0; v < n; v++) {
    const dz = back ? C.long - pos[v * 3 + 2] : pos[v * 3 + 2], i = Math.max(0, Math.min(rb - 0.01, from + dz / 2)), j = Math.floor(i), f = i - j, A = S[j], B = S[Math.min(S.length - 1, j + 1)], m = (p: number, q: number) => p + (q - p) * f;
    const kx = (m(A.hw, B.hw) + TUNNEL_SHOULDER) / C.wide, ky = m(A.roof || B.roof, B.roof || A.roof) / C.high, h = pos[v * 3 + 1], rx = m(A.rx, B.rx), rz = m(A.rz, B.rz);
    let x = pos[v * 3] * mx * kx, y = h > 0 ? h * ky : h; if (hood && !hood.inside(i, x, y)) { let ok = 0.7, no = 1; for (let n = 0; n < 9; n++) { const k = (ok + no) / 2; if (hood.inside(i, x * k, y * k)) ok = k; else no = k; } x *= ok; y *= ok; } // (searched exactly: in steps two neighbours moved differently and folded the rock between them)
    P[v * 3] = m(A.x, B.x) + rx * x - at.x; P[v * 3 + 1] = m(A.y + A.ramp, B.y + B.ramp) - x * m(A.bank, B.bank) + y - at.y; P[v * 3 + 2] = m(A.z, B.z) + rz * x - at.z;
    const a = nor[v * 3] * mx / kx, b = nor[v * 3 + 1] / ky, c = nor[v * 3 + 2] * mz, l = 1 / (Math.hypot(a, b, c) || 1); N[v * 3] = (rx * a + A.tx * c) * l; N[v * 3 + 1] = b * l; N[v * 3 + 2] = (rz * a + A.tz * c) * l; along[v] = from + dz / 2; side[v] = x;
  }
  return { P, N, along, side };
}
function keep(C: Cave, idx: Uint32Array, along: Float32Array, side: Float32Array, high: Float32Array, end: number, holes: Hole[], turn = 0, /** a corner that lies in another passage */ gone?: (v: number) => boolean, /** from this share of the height on a hole takes everything away */ low = 0.55): Uint32Array {
  const out = new Uint32Array(idx.length), same = turn === 1 || turn === 2; let n = 0; // (turned once a piece is already left-handed)
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t], b = idx[t + 1], c = idx[t + 2]; if (Math.max(along[a], along[b], along[c]) > end) continue;
    if (gone && gone(a) && gone(b) && gone(c)) continue;
    if (holes.length && high[a * 3 + 1] > C.high * low) { const i = (along[a] + along[b] + along[c]) / 3, q = (side[a] + side[b] + side[c]) / 3; if (holes.some(h => ((i - h.i) / (h.along * 1.12)) ** 2 + ((q - h.lat) / (h.across * 1.12)) ** 2 < 1)) continue; }
    out[n++] = a; out[n++] = same ? b : c; out[n++] = same ? c : b; // (right, up, forward is a left-handed frame: every triangle turns over on its way there)
  }
  return out.slice(0, n);
}

/** In a passage of two kilometres the same 72 m come thirty times: turned end for end and mirrored they are four different ones. */
const turnOf = (C: Cave, k: number) => [0, 3, 1, 2, 3, 0, 2, 1, 0, 1, 3, 2][k % 12] & (C.turns ?? 0);

/** The room a hall really has: how far its rock stands from the middle of the passage, for every sample in 72 directions. The plain tube the physics
 *  knows is up to 8 m off, and a side passage that ended at that tube left a slit one could look out through (2026-12-31, issue #48). `m` > 0 shrinks it. */
export function roomOf(C: Cave, S: Sample[], ra: number, rb: number): (x: number, y: number, z: number, m: number) => boolean {
  const R = rockMesh(C.rock); if (!R) return () => false; const A = 72, n = rb - ra + 1, got: number[][] = Array.from({ length: n * A }, () => []), zero = new THREE.Vector3(), core = (s: Sample) => 0.3 * s.roof;
  const dir = (lat: number, up: number) => ((Math.atan2(up, lat) / (2 * Math.PI) + 1) % 1) * A;
  for (let from = ra, k = 0; from < rb - 2; from += C.long / 2, k++) {
    const b = bend(C, S, rb, from, R.pos, R.nor, zero, turnOf(C, k));
    for (let v = 0; v < b.along.length; v += 2) { const i = Math.round(b.along[v]); if (i < ra || i > rb) continue; const s = S[i], lat = b.side[v], up = b.P[v * 3 + 1] - s.y - s.ramp + lat * s.bank - core(s); got[(i - ra) * A + (Math.floor(dir(lat, up)) % A)].push(Math.hypot(lat, up)); }
  }
  // (a column in front of the wall is not the wall: the nearer third of the points is left out. Nothing below the road, that side stays open)
  let far = Float32Array.from(got, l => { if (!l.length) return 1e3; l.sort((p, q) => p - q); return l[Math.floor(l.length * 0.4)]; });
  for (let round = 0; round < 2; round++) far = far.map((d, c) => { if (d > 900) return d; const i = Math.floor(c / A), a = c % A; let sum = 0, w = 0; for (const [di, da] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const j = i + di; if (j < 0 || j >= n) continue; const e = far[j * A + ((a + da + A) % A)]; if (e < 900) { sum += e; w++; } } return sum / w; });
  return (x, y, z, m) => {
    let best = 1e12, i = ra; for (let j = ra; j <= rb; j++) { const d = (S[j].x - x) ** 2 + (S[j].z - z) ** 2; if (d < best) { best = d; i = j; } }
    const s = S[i], lat = (x - s.x) * s.rx + (z - s.z) * s.rz, along = (x - s.x) * s.tx + (z - s.z) * s.tz; if ((i === ra && along < -0.2) || (i === rb && along > 0.2)) return false;
    const up = y - s.y - s.ramp + lat * s.bank - core(s), t = dir(lat, up) - 0.5, a = Math.floor(t), f = t - a, row = (i - ra) * A, p = far[row + ((a + A) % A)], q = far[row + ((a + 1 + A) % A)], wall = p > 900 || q > 900 ? Math.min(p, q) : p + (q - p) * f;
    return Math.hypot(lat, up) + m < Math.min(wall, 900);
  };
}

/** Rock and fittings of the roofed stretch `ra` … `rb`. */
const parts = new WeakMap<Uint32Array, Int32Array>();
/** which piece of a kit part a corner belongs to (corners in one place are one, whatever their normals say) */
function partsOf(idx: Uint32Array, pos: ArrayLike<number>): Int32Array {
  const had = parts.get(idx); if (had) return had; const n = pos.length / 3, up = new Int32Array(n), at = new Map<string, number>(), root = (v: number) => { while (up[v] !== v) { up[v] = up[up[v]]; v = up[v]; } return v; };
  for (let v = 0; v < n; v++) { const k = `${Math.round(pos[v * 3] * 50)},${Math.round(pos[v * 3 + 1] * 50)},${Math.round(pos[v * 3 + 2] * 50)}`, w = at.get(k); if (w === undefined) { at.set(k, v); up[v] = v; } else up[v] = w; }
  for (let t = 0; t + 2 < idx.length; t += 3) { const a = root(idx[t]); up[root(idx[t + 1])] = a; up[root(idx[t + 2])] = a; } for (let v = 0; v < n; v++) up[v] = root(v); parts.set(idx, up); return up;
}
/** A column the breakthrough cuts through goes as a whole: half of one with a torn top is worse than none. Long pieces (rails, sills) keep what is left of them. */
function whole(before: Uint32Array, after: Uint32Array, of: Int32Array, pos: ArrayLike<number>): Uint32Array {
  if (after.length === before.length) return after; const was = new Map<number, number>(), is = new Map<number, number>(), lo = new Map<number, number>(), hi = new Map<number, number>();
  for (const [idx, m] of [[before, was], [after, is]] as const) for (let t = 0; t + 2 < idx.length; t += 3) { const p = of[idx[t]]; m.set(p, (m.get(p) ?? 0) + 1); if (m === was) for (let e = 0; e < 3; e++) { const z = pos[idx[t + e] * 3 + 2]; lo.set(p, Math.min(lo.get(p) ?? 1e9, z)); hi.set(p, Math.max(hi.get(p) ?? -1e9, z)); } }
  const out: number[] = []; for (let t = 0; t + 2 < after.length; t += 3) { const p = of[after[t]]; if ((is.get(p) ?? 0) < 0.92 * (was.get(p) ?? 0) && hi.get(p)! - lo.get(p)! < 12) continue; out.push(after[t], after[t + 1], after[t + 2]); } return new Uint32Array(out);
}
export function gallery(C: Cave, S: Sample[], ra: number, rb: number, holes: Hole[], at: THREE.Vector3, hood?: Hood, /** is a point (world) inside a passage that joins this one? The rock gives way there, `m` metres of it stay as a lip */ joins?: (x: number, y: number, z: number, m: number) => boolean, /** walls between this hall and the passages beside it, caveWall.ts */ walls: Divide[] = []): { rock: THREE.BufferGeometry[]; fittings: THREE.BufferGeometry[]; more: THREE.BufferGeometry[] } {
  const R = rockMesh(C.rock), K = kitPart(C.fittings), rock: THREE.BufferGeometry[] = [], fittings: THREE.BufferGeometry[] = [], more: THREE.BufferGeometry[] = [], X = C.extra ? rockMesh(C.extra) : undefined; if (!R) return { rock, fittings, more };
  const away = (from: number) => (C.side && hood && hood.room(-1, from, from + C.long / 2) > hood.room(1, from, from + C.long / 2) ? 2 : 0);
  const gap = (P: Float32Array, m: number, loose = false) => { if (!joins) return undefined; const seen = new Uint8Array(P.length / 3); return (v: number) => { if (!seen[v]) { const x = P[v * 3] + at.x, y = P[v * 3 + 1] + at.y, z = P[v * 3 + 2] + at.z, zone = walls.length ? zoneIn(walls, x, z)?.zone : undefined; seen[v] = (zone === 'wall' ? loose && through(walls, x, z) : zone === 'hall' ? loose && joins(x, y, z, m) : joins(x, y, z, zone ? Math.min(m, 0.4) : m)) ? 2 : 1; } return seen[v] === 2; }; };
  for (let from = ra, k = 0; from < rb - 2; from += C.long / 2, k++) {
    const turn = turnOf(C, k) | away(from);
    for (const [M, list] of [[R, rock], [X, more]] as const) { if (!M) continue; const b = bend(C, S, rb, from, M.pos, M.nor, at, turn, hood), g = new THREE.BufferGeometry(); if (walls.length) pushOut(walls, b.P, at);
      g.setAttribute('position', new THREE.BufferAttribute(b.P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(b.N, 3)); g.setAttribute('aLit', new THREE.BufferAttribute(M.lit, 1)); g.setAttribute('aOpen', new THREE.BufferAttribute(M.open, 1));
      { const lost = gap(b.P, 1.6), left = keep(C, M.idx, b.along, b.side, M.pos, rb - 0.2, holes, turn, lost); const clean = lost && trimCut(left, b.P, lost, 1.3); g.setIndex(new THREE.BufferAttribute(clean ? new Uint32Array(clean) : left, 1)); } g.computeBoundingSphere(); list.push(g); }
    if (K) { const f = bend(C, S, rb, from, K.pos, K.nor, at, turn, hood), cut = (lost?: (v: number) => boolean) => keep(C, K.idx, f.along, f.side, K.pos, rb - 0.4, holes, turn, lost, joins ? 0.3 : 0.55), idx = joins ? whole(cut(), cut(gap(f.P, -1.2, true)), partsOf(K.idx, K.pos), K.pos) : cut(); fittings.push(kitGeometry({ pos: f.P, nor: f.N, uv: K.uv, tint: K.tint, mask: K.mask, idx })); }
  }
  return { rock, fittings, more };
}
