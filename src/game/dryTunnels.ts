import { TUNNEL_SHOULDER, type TrackData } from './trackBuilder';

/** A lake lies flat out to its shore, and a side road may run through the rock beside it, lower than its level: the liquid stood knee-deep in the
 *  pump room of the Methan-Derby (2026-12-27). Triangles that reach into such a tunnel are cut into 64 and those inside are left out. */
export function dryTunnels(td: TrackData, level: number, pos: number[], uv: number[], fade: number[], lift: number[] | null, ind: number[]): number {
  const tubes = td.paths.filter(p => p !== td.main).map(p => p.samples.filter(s => s.roof > 0 && s.y + s.ramp < level + 0.5 && s.y + s.ramp + s.roof > level)).filter(t => t.length > 2); if (!tubes.length) return 0;
  const inside = (x: number, z: number, more: number) => tubes.some(t => t.some(s => { const dx = x - s.x, dz = z - s.z, r = s.hw + TUNNEL_SHOULDER + (s.caveW ?? 0) + 1.2 + more; return dx * dx + dz * dz < (r + 3) ** 2 && Math.abs(dx * s.tx + dz * s.tz) < 2.4 + more && Math.abs(dx * s.rx + dz * s.rz) < r; })), keep: number[] = []; let cut = 0;
  const mid = (a: number, b: number) => { const n = pos.length / 3; for (let c = 0; c < 3; c++) pos.push((pos[a * 3 + c] + pos[b * 3 + c]) / 2); for (let c = 0; c < 2; c++) uv.push((uv[a * 2 + c] + uv[b * 2 + c]) / 2); fade.push((fade[a] + fade[b]) / 2); lift?.push((lift[a] + lift[b]) / 2); return n; };
  const part = (a: number, b: number, c: number, deep: number) => {
    const x = (pos[a * 3] + pos[b * 3] + pos[c * 3]) / 3, z = (pos[a * 3 + 2] + pos[b * 3 + 2] + pos[c * 3 + 2]) / 3, wide = Math.max(...[a, b, c].map(i => Math.hypot(pos[i * 3] - x, pos[i * 3 + 2] - z))); if (!inside(x, z, wide)) { keep.push(a, b, c); return; } if (deep === 0 || wide < 0.9) { if (inside(x, z, 0)) cut++; else keep.push(a, b, c); return; }
    const p = mid(a, b), q = mid(b, c), r = mid(c, a); part(a, p, r, deep - 1); part(p, b, q, deep - 1); part(r, q, c, deep - 1); part(p, q, r, deep - 1);
  };
  const all = ind.slice(); for (let i = 0; i < all.length; i += 3) part(all[i], all[i + 1], all[i + 2], 3); ind.length = 0; for (const i of keep) ind.push(i); return cut;
}
