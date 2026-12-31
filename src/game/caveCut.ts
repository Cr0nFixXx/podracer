// ===== Clean edges where two caves meet (2026-12-31, issue #48) =====
// Where one passage runs into another, the wall between them is cut away. Three things went wrong with that before:
//  - whole triangles left a staircase of blocks 2 m high round every opening,
//  - between two openings blades and scraps of the wall stayed behind, thin as paper from the side, right beside the road,
//  - the first cure for those ate the foot of the walls as well: it could not tell a cut from the edge where a wall ends at the ground.
// So the mesh is made finer along the cut only, and only what the CUT left too narrow is taken away.
import { clipOutside, type TriBuf } from './meshClip';
import { TUNNEL_SHOULDER, tunnelProfile, type Sample } from './trackBuilder';

/** One number per place: corners in the same spot count as one, so it works on flat shaded meshes as well. */
function welder(P: ArrayLike<number>): (v: number) => number {
  const at = new Map<number, number>(), one: number[] = [], x0 = P[0], y0 = P[1], z0 = P[2];
  return v => { let w = one[v]; if (w === undefined) { const k = (Math.round((P[v * 3] - x0) * 50) + 131072) * 2 ** 33 + (Math.round((P[v * 3 + 2] - z0) * 50) + 131072) * 2 ** 15 + Math.round((P[v * 3 + 1] - y0) * 50) + 16384; w = at.get(k) ?? v; at.set(k, w); one[v] = w; } return w; };
}
/** Lets the distances `d` (metres along the edges of the mesh) grow from where they are 0 until they pass `to`. */
function spread(I: ArrayLike<number>, P: ArrayLike<number>, d: Float32Array, to: number) {
  for (let k = 0, moved = true; k < 60 && moved; k++) {
    moved = false;
    for (let t = 0; t + 2 < I.length; t += 3) for (let e = 0; e < 3; e++) {
      const a = I[t + e], b = I[t + ((e + 1) % 3)]; if (d[a] > to && d[b] > to) continue;
      const l = Math.hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]);
      if (d[a] + l < d[b]) { d[b] = d[a] + l; moved = true; } else if (d[b] + l < d[a]) { d[a] = d[b] + l; moved = true; }
    }
  }
}

/** Takes away what a cut left narrower than `2 r` metres: the cut is widened by `r` along the surface and pulled back again by `r` and one cell (`slack`),
 *  what does not survive the first step has nothing to come back from. `gone` = this corner lies in the other cave. `null` = nothing is cut here. */
export function trimCut(idx: ArrayLike<number>, P: ArrayLike<number>, gone: (v: number) => boolean, r: number, slack = 0.85): number[] | null {
  let cut = false; for (let t = 0; t < idx.length && !cut; t++) cut = gone(idx[t]); if (!cut) return null;
  const n = P.length / 3, near = new Float32Array(n).fill(1e9), back = new Float32Array(n).fill(1e9), place = welder(P), I = new Uint32Array(idx.length), stop = r + slack;
  for (let t = 0; t < I.length; t++) { I[t] = place(idx[t]); if (gone(idx[t])) near[I[t]] = 0; }
  spread(I, P, near, r); for (let t = 0; t < I.length; t++) if (near[I[t]] > r) back[I[t]] = 0; spread(I, P, back, stop);
  const out: number[] = []; for (let t = 0; t + 2 < I.length; t += 3) if (back[I[t]] <= stop && back[I[t + 1]] <= stop && back[I[t + 2]] <= stop) out.push(idx[t], idx[t + 1], idx[t + 2]); return out;
}

/** Cuts `inside` out of a coarse mesh and cleans the edge. Cells along the cut are halved until no edge is longer than `most` metres – by a rule that
 *  depends on the edge alone, so both triangles beside it do the same and no slit opens. */
export function cutClean(b: TriBuf, inside: (x: number, y: number, z: number) => boolean, r: number, most = 0.7) {
  const n0 = b.pos.length / 3; clipOutside(b, inside); const n1 = b.pos.length / 3; if (n1 === n0 || !b.ind.length) return;
  const P = b.pos, place = welder(P), zero = new Set<number>(), band = 2 * (r + most); for (let v = n0; v < n1; v++) zero.add(place(v));
  const measure = (): [Uint32Array, Float32Array] => { const I = Uint32Array.from(b.ind, place), near = new Float32Array(P.length / 3).fill(1e9); for (const v of zero) near[v] = 0; spread(I, P, near, band); return [I, near]; };
  for (let round = 0; round < 5; round++) {
    const [, near] = measure(), mid = new Map<number, number>(), out: number[] = [];
    const half = (a: number, c: number): number => {
      const pa = place(a), pc = place(c); if (Math.min(near[pa], near[pc]) >= band) return -1;
      if (Math.hypot(P[a * 3] - P[c * 3], P[a * 3 + 1] - P[c * 3 + 1], P[a * 3 + 2] - P[c * 3 + 2]) <= most) return -1;
      const k = Math.min(a, c) * 2 ** 26 + Math.max(a, c); let m = mid.get(k); if (m !== undefined) return m;
      m = P.length / 3; for (let e = 0; e < 3; e++) P.push((P[a * 3 + e] + P[c * 3 + e]) / 2); for (let e = 0; e < 2; e++) b.uv.push((b.uv[a * 2 + e] + b.uv[c * 2 + e]) / 2); if (b.lit?.length) b.lit.push((b.lit[a] + b.lit[c]) / 2);
      if (zero.has(pa) && zero.has(pc)) zero.add(place(m)); mid.set(k, m); return m;
    };
    for (let t = 0; t + 2 < b.ind.length; t += 3) {
      const v = [b.ind[t], b.ind[t + 1], b.ind[t + 2]], h = [half(v[0], v[1]), half(v[1], v[2]), half(v[2], v[0])], cnt = +(h[0] >= 0) + +(h[1] >= 0) + +(h[2] >= 0);
      if (!cnt) out.push(...v);
      else if (cnt === 3) out.push(v[0], h[0], h[2], h[0], v[1], h[1], h[2], h[1], v[2], h[0], h[1], h[2]);
      else if (cnt === 1) { const k = h.findIndex(m => m >= 0), p = v[k], q = v[(k + 1) % 3], s = v[(k + 2) % 3]; out.push(p, h[k], s, h[k], q, s); }
      else { const k = h.findIndex(m => m < 0), p = v[k], q = v[(k + 1) % 3], s = v[(k + 2) % 3], m1 = h[(k + 1) % 3], m2 = h[(k + 2) % 3]; out.push(p, q, m1, p, m1, m2, m2, m1, s); }
    }
    b.ind = out; if (!mid.size) break;
  }
  const [I, near] = measure(), stop = r + most * 1.3, back = new Float32Array(P.length / 3).fill(1e9); for (const v of I) if (near[v] > r) back[v] = 0; spread(I, P, back, stop);
  const keep: number[] = []; for (let t = 0; t + 2 < I.length; t += 3) if (back[I[t]] <= stop && back[I[t + 1]] <= stop && back[I[t + 2]] <= stop) keep.push(b.ind[t], b.ind[t + 1], b.ind[t + 2]); b.ind = keep;
}

/** Is the world point inside the cave tube described by the roofed samples `L`? `m` shrinks (> 0) or grows (< 0) the tested volume. */
export function insideCave(L: Sample[], x: number, y: number, z: number, m: number) {
  let bd = 1e12, bq: Sample | null = null, bi = -1;
  for (let i = 0; i < L.length; i++) { const q = L[i], d = (q.x - x) ** 2 + (q.z - z) ** 2; if (d < bd) { bd = d; bq = q; bi = i; } }
  if (!bq) return false;
  const Wd = bq.hw + TUNNEL_SHOULDER; if (bd > (Wd + 4) ** 2) return false;
  const dx = x - bq.x, dz = z - bq.z, lat = dx * bq.rx + dz * bq.rz, along = dx * bq.tx + dz * bq.tz;
  // Beyond the end of the tube. 2026-11-22: the tube used to reach 3.2 m past its end wall – the main cavern's shell was cut open
  // behind the wall of a branch tube, so the wall stood in the opening as a slab.
  if (Math.abs(along) > 3.2 || (bi === 0 && along < -0.2) || (bi === L.length - 1 && along > 0.2)) return false;
  const al = Math.abs(lat) + m; if (al >= Wd) return false;
  const base = bq.y + bq.ramp - lat * bq.bank;
  return y > base - 7 && y < base + 1.5 + (bq.roof - 1.5) * tunnelProfile(Math.max(0, al) / Wd) - m;
}
