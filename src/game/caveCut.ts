// ===== Clean edges where two caves meet (2026-12-31, issue #48) =====
// A triangle of a cave wall goes when all its corners lie in the other cave. Between two openings that left blades and scraps of the wall behind, thin as
// paper from the side: in both ice caves of Ando Prime they hung between the columns, right beside the branch road.

/** the corners on an open edge of a mesh (an edge only one triangle has) */
export function openEdge(idx: ArrayLike<number>, P: ArrayLike<number>): (v: number) => boolean {
  const at = new Map<string, number>(), one = new Map<number, number>(), sides = new Map<number, number>(), n = P.length / 3, on = new Set<number>();
  const place = (v: number) => { let w = one.get(v); if (w === undefined) { const k = `${Math.round(P[v * 3] * 50)},${Math.round(P[v * 3 + 1] * 50)},${Math.round(P[v * 3 + 2] * 50)}`; w = at.get(k) ?? v; at.set(k, w); one.set(v, w); } return w; };
  for (let t = 0; t + 2 < idx.length; t += 3) for (let e = 0; e < 3; e++) { const a = place(idx[t + e]), b = place(idx[t + ((e + 1) % 3)]); if (a === b) continue; const k = Math.min(a, b) * n + Math.max(a, b); sides.set(k, (sides.get(k) ?? 0) + 1); }
  for (const [k, c] of sides) if (c === 1) { on.add(Math.floor(k / n)); on.add(k % n); } return v => on.has(place(v));
}

/** Widens the cut by `r` metres along the surface and pulls it back again by a little more: whatever is too narrow to survive the first step stays away.
 *  `gone` = the corner lies in the other cave. Corners in one place count as one, so it works on flat shaded meshes as well. */
export function trimCut(idx: ArrayLike<number>, P: ArrayLike<number>, gone: (v: number) => boolean, r: number): number[] | null {
  const n = P.length / 3, near = new Float32Array(n).fill(1e9), back = new Float32Array(n).fill(1e9), stop = r * 1.25, at = new Map<string, number>(), one = new Int32Array(n).fill(-1); let cut = 0;
  const place = (v: number) => { if (one[v] >= 0) return one[v]; const k = `${Math.round(P[v * 3] * 50)},${Math.round(P[v * 3 + 1] * 50)},${Math.round(P[v * 3 + 2] * 50)}`, w = at.get(k); if (w === undefined) { at.set(k, v); one[v] = v; } else one[v] = w; return one[v]; };
  for (let t = 0; t < idx.length; t++) if (gone(idx[t])) { cut++; break; } if (!cut) return null;
  const I = new Uint32Array(idx.length); for (let t = 0; t < I.length; t++) { I[t] = place(idx[t]); if (gone(idx[t])) near[I[t]] = 0; }
  const spread = (d: Float32Array, to: number) => { for (let k = 0, moved = true; k < 40 && moved; k++) { moved = false; for (let t = 0; t + 2 < I.length; t += 3) for (let e = 0; e < 3; e++) { const a = I[t + e], b = I[t + ((e + 1) % 3)]; if (d[a] > to && d[b] > to) continue; const l = Math.hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]); if (d[a] + l < d[b]) { d[b] = d[a] + l; moved = true; } else if (d[b] + l < d[a]) { d[a] = d[b] + l; moved = true; } } } };
  spread(near, r); for (let t = 0; t < I.length; t++) if (near[I[t]] > r) back[I[t]] = 0; spread(back, stop);
  const out: number[] = []; for (let t = 0; t + 2 < I.length; t += 3) if (back[I[t]] <= stop && back[I[t + 1]] <= stop && back[I[t + 2]] <= stop) out.push(idx[t], idx[t + 1], idx[t + 2]); return out;
}
