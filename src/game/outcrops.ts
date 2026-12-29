// ===== Ribs of rock on the hillsides of the desert (2KR, 2026-12-29) =====
// Where no canyon wall stands beside the road, the land runs up as a smooth ramp, and nothing says how large it is. Here beds of rock come out
// of it, as they do on every real slope of sediment: stepped, broken, with blocks lying on the steps. Modelled in Blender (fels.py, `rippe`).
// Only slopes that look at the road get them. Look only, and never closer to a road than `CLEAR`.
import * as THREE from 'three';
import { RIB_RISE } from './rockParts';
import type { RockSpot } from './rockKit';
import { h2 } from './courses/shared';
import { decksOf } from './decks';
import type { TrackData } from './trackBuilder';

export interface HillLand { height: (x: number, z: number) => number; edgeDist: (x: number, z: number) => number; /** something is built or stands here */ busy: (x: number, z: number, r: number) => boolean }
const CLEAR = 13, FAR = 165, LEAST = 0.46, MOST = 1.75;

/** `seams` = where a hillside cuts the end of a canyon wall (cliffFace.ts): these places come first, whatever the slope beside them does */
export function outcropSpots(td: TrackData, { height, edgeDist, busy }: HillLand, seams: { x: number; z: number }[] = []): RockSpot[] {
  const out: RockSpot[] = [], grid = new Map<string, [number, number, number][]>(), key = (x: number, z: number) => `${Math.floor(x / 40)},${Math.floor(z / 40)}`, E = 5;
  const slope = (x: number, z: number) => { const gx = (height(x + E, z) - height(x - E, z)) / (2 * E), gz = (height(x, z + E) - height(x, z - E)) / (2 * E), g = Math.hypot(gx, gz) || 1e-6; return { g, ox: gx / g, oz: gz / g }; };
  const crowded = (x: number, z: number, r: number) => { const cx = Math.floor(x / 40), cz = Math.floor(z / 40); for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (const [u, v, q] of grid.get(`${cx + a},${cz + b}`) ?? []) if (Math.hypot(u - x, v - z) < (r + q) * 0.62) return true; return false; };
  // (the land knows only the roads that lie on it: a rib must not reach up into an elevated way either)
  const deck = decksOf(td), onDeck = (x: number, z: number, top: number, low: number) => deck(x, z, low, top + 4, 0, CLEAR);
  const place = (x: number, z: number, k: number, half: number, t: number, n: number, { g, ox, oz }: ReturnType<typeof slope>, y: number, corner = false): boolean => {
    const px = x - ox * k * 0.06, pz = z - oz * k * 0.06; if (Math.abs(height(px, pz) - y) > k * (corner ? 0.6 : 0.25)) return false; // (the edge of a step in the land)
    const rise = Math.max(0.72, Math.min(1.55, g / RIB_RISE)), dip = (h2(t, n + 120) - 0.5) * 0.09, m = new THREE.Matrix4().makeBasis(new THREE.Vector3(ox, dip, oz).normalize(), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-oz, dip * 0.6, ox).normalize()).scale(new THREE.Vector3(k, k * rise, k * (0.85 + 0.4 * h2(t, n + 160)))).setPosition(px, Math.min(y, height(px, pz)) - k * 0.04, pz);
    const at = key(x, z); if (!grid.has(at)) grid.set(at, []); grid.get(at)!.push([x, z, half]); out.push({ form: Math.floor(h2(t, n + 240) * 2.999), matrix: m, size: k, corner }); return true;
  };
  // along the cut they stand close and at different sizes, so that no line is left between them
  seams.forEach((q, i) => {
    const x = q.x + 5 * (h2(i, 301) - 0.5), z = q.z + 5 * (h2(i, 302) - 0.5), f = slope(x, z), room = edgeDist(x, z); if (f.g < 0.3 || f.g > 2.6 || room < 11) return; const k = Math.min(4.2 + 5.6 * h2(i, 303) ** 1.4, (room - 6) / 1.9), half = 1.15 * k, y = height(x, z); if (crowded(x, z, half)) return;
    if ([-1, 0, 1].some(u => [-1.7, 0, 1.4].some(w => edgeDist(x - f.oz * 2 * k * u + f.ox * k * w, z + f.ox * 2 * k * u + f.oz * k * w) < 5.5)) || busy(x, z, half)) return;
    if ([-1, 0, 1].some(u => [-1.7, 0, 1.6].some(w => { const u2 = x - f.oz * 2 * k * u + f.ox * k * w, w2 = z + f.ox * 2 * k * u + f.oz * k * w, base = height(u2, w2); return onDeck(u2, w2, Math.max(base, y) + k * 1.5, Math.min(base, y) - k); }))) return;
    place(x, z, k, half, i, 300, f, y, true);
  });
  for (const path of td.paths) path.samples.forEach((s, i) => {
    if (i % 6 || s.roof) return;
    for (const side of [-1, 1]) for (let d = 16, n = 0; d < FAR; d += 11, n++) {
      const t = i * 3 + (side > 0 ? 1 : 0), lat = side * (s.hw + d + 9 * (h2(t, n) - 0.5)), go = 10 * (h2(t, n + 40) - 0.5), x = s.x + s.rx * lat + s.tx * go, z = s.z + s.rz * lat + s.tz * go, { g, ox, oz } = slope(x, z); if (g < LEAST || g > MOST) continue;
      if ((s.x - x) * -ox + (s.z - z) * -oz < 0.3 * Math.hypot(s.x - x, s.z - z)) continue; // (it looks away from the road)
      const k = 7.5 + 6.5 * h2(t, n + 80) ** 1.5, half = 2 * k; if (crowded(x, z, half)) continue;
      // the slope goes on to both sides and up and down, otherwise the rib would hang in the air
      const y = height(x, z), stands = [-0.75, 0.75].every(u => { const q = slope(x - oz * half * u, z + ox * half * u); return q.g > LEAST * 0.75 && q.ox * ox + q.oz * oz > 0.55 && Math.abs(height(x - oz * half * u, z + ox * half * u) - y) < k * 0.9; }) && [-1, 1].every(u => { const e = k * 0.75 * u; return Math.abs(height(x + ox * e, z + oz * e) - y - g * e) < k * 0.42; }); if (!stands) continue;
      if ([-1, -0.5, 0, 0.5, 1].some(u => [-1.7, 0, 1.4].some(w => edgeDist(x - oz * half * u + ox * k * w, z + ox * half * u + oz * k * w) < CLEAR)) || busy(x, z, half)) continue;
      if ([-1, -0.5, 0, 0.5, 1].some(u => [-1.7, -0.8, 0, 0.8, 1.6].some(w => { const u2 = x - oz * half * u + ox * k * w, w2 = z + ox * half * u + oz * k * w, base = height(u2, w2); return onDeck(u2, w2, Math.max(base, y) + k * 1.5, Math.min(base, y) - k); }))) continue;
      place(x, z, k, half, t, n, { g, ox, oz }, y);
    }
  });
  return out;
}
