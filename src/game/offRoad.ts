// ===== Nothing of the scenery in the lane (step 2KZA, 2026-12-28) =====
// Walls, rims, rock over underpasses and the ribs of the bridges are each laid along ONE road. Where roads part and meet again they reached into the
// lane of the other one: on the Boonta-Kessel, just after the open basin, plates of the hull lay across the course. Every builder tried to look out for that by
// itself, with a few points per cross-section. Here the finished meshes are asked instead, point by point, against the lanes of ALL roads.
// What belongs to the course itself (obstacles, gates, breakable things) does not come through here.
import * as THREE from 'three/webgpu';
import type { Sample, TrackData } from './trackBuilder';

const CELL = 10;
/** metres inside the edge of a road that must be free */
const EDGE = 0.55;

export interface Lanes { /** height over the surface of the road whose lane this is, and that road; null outside of every lane or over the roof of a tunnel */ over(x: number, y: number, z: number, low: number, high: number): { s: Sample; h: number } | null }
export function lanesOf(td: TrackData): Lanes {
  const grid = new Map<number, Sample[]>(), key = (i: number, j: number) => i * 65537 + j;
  for (const p of td.paths) for (const s of p.samples) { if (s.gap) continue; const seen = new Set<number>(); for (let u = -s.hw; ; u += CELL * 0.45) { const w = Math.min(u, s.hw), i = Math.floor((s.x + s.rx * w) / CELL), j = Math.floor((s.z + s.rz * w) / CELL); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const k = key(i + a, j + b); if (seen.has(k)) continue; seen.add(k); const l = grid.get(k); if (l) l.push(s); else grid.set(k, [s]); } if (w >= s.hw) break; } }
  return { over: (x, y, z, low, high) => {
    for (const s of grid.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) ?? []) {
      const dx = x - s.x, dz = z - s.z; if (Math.abs(dx * s.tx + dz * s.tz) > 1.25) continue; const lat = dx * s.rx + dz * s.rz; if (Math.abs(lat) > s.hw - EDGE) continue;
      const h = y - (s.y + s.ramp - lat * s.bank); if (h > low && h < (s.roof > 0 ? Math.min(high, s.roof - 1) : high)) return { s, h };
    } return null;
  } };
}

/** Land: every point in a lane goes under the road. A face that crossed the road becomes a face at its edge. Returns how many points moved. */
export function pressLand(parts: THREE.BufferGeometry[], lanes: Lanes): number {
  let n = 0; for (const g of parts) { const p = g.getAttribute('position').array as Float32Array; let hit = false; for (let i = 0; i < p.length; i += 3) for (let turn = 0; turn < 3; turn++) { const q = lanes.over(p[i], p[i + 1], p[i + 2], 0.12, 90); if (!q) break; p[i + 1] -= q.h + 0.7; n++; hit = true; } if (hit) { g.getAttribute('position').needsUpdate = true; g.computeBoundingSphere(); g.computeBoundingBox(); } } return n;
}

/** What is built: a triangle that stands in a lane, up to the height of a pod in a jump, is left out. */
export function cutBuilt(g: THREE.BufferGeometry, lanes: Lanes): THREE.BufferGeometry {
  const p = g.getAttribute('position').array as ArrayLike<number>, ix = g.index?.array; if (!ix) return g; const keep: number[] = [], bad = new Uint8Array(p.length / 3); for (let i = 0; i < bad.length; i++) if (lanes.over(p[i * 3], p[i * 3 + 1], p[i * 3 + 2], 0.25, 9)) bad[i] = 1;
  for (let k = 0; k < ix.length; k += 3) { const [a, b, c] = [ix[k], ix[k + 1], ix[k + 2]]; if (bad[a] || bad[b] || bad[c] || lanes.over((p[a * 3] + p[b * 3] + p[c * 3]) / 3, (p[a * 3 + 1] + p[b * 3 + 1] + p[c * 3 + 1]) / 3, (p[a * 3 + 2] + p[b * 3 + 2] + p[c * 3 + 2]) / 3, 0.25, 9)) continue; keep.push(a, b, c); }
  if (keep.length < ix.length) g.setIndex(keep); return g;
}
