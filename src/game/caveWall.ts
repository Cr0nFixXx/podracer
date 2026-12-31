// ===== The wall between a side passage and the great hall (2026-12-31, issue #48) =====
// The two run side by side, 0.3 to 14 m apart. Each was cut away wherever it lay inside the other: that left a wall as thin as paper with torn holes in it, on 130 m
// where the physics has a closed border. Now the space between the two roads is shared out: down its middle stands one wall. The passage keeps to its side of it, the rock
// of the hall to the other, nothing is cut. It is open where a pod can really pass, at the fork and at the reunion, and a pillar stands at the tip of the wall there.
// On the outer side the two walls run into each other at the very ends. Cut along that line they tore each other to shreds as well, so they take turns: up to `join` only the
// rock of the hall stands there (pushed off the road of the passage), from there on only the wall of the passage, and a pillar covers the step.
import { TUNNEL_SHOULDER, type Path, type Sample, type TrackData } from './trackBuilder';

export interface Divide {
  path: Path; /** closed from this sample of the passage to that one */ from: number; to: number; /** first and last sample where the passage has walls of its own */ join: [number, number]; /** metres between the edges of the two roads, for every sample of the passage */ gap: Float32Array;
  /** where the middle of the wall stands, metres from the middle of the passage towards the hall */ at: Float32Array;
}
/** from here on there is room for a pillar between the roads */
const ROOM = 6.4;
/** here (m between the roads, they overlap) the outer wall of the passage comes out behind the rock of the hall */
const MERGED = -18.5;
const known = new WeakMap<TrackData, Divide[]>();
/** The walls of a course, one for each side passage. */
export function dividesOf(td: TrackData): Divide[] {
  const had = known.get(td); if (had) return had; const out: Divide[] = [], M = td.main.samples, nm = M.length;
  for (const path of td.paths) {
    if (!path.isCave) continue; const S = path.samples, n = S.length, sd = path.side, gap = new Float32Array(n), at = new Float32Array(n), end = (path.mainTo < path.mainFrom ? path.mainTo + nm : path.mainTo) + 70;
    for (let k = 0; k < n; k++) {
      const s = S[k], ex = s.x - s.rx * sd * s.hw, ez = s.z - s.rz * sd * s.hw; let q = M[0], best = 1e12; for (let j = path.mainFrom - 70; j <= end; j++) { const m = M[((j % nm) + nm) % nm], d = (m.x - ex) ** 2 + (m.z - ez) ** 2; if (d < best) { best = d; q = m; } }
      gap[k] = ((ex - q.x) * q.rx + (ez - q.z) * q.rz) * sd - q.hw; at[k] = s.hw + Math.max(0.12, gap[k] / 2);
    }
    const shut = (k: number) => S[k].roof > 0 && S[k].tun === 3 && !(sd > 0 ? S[k].openL : S[k].openR); let from = 0, to = n - 1;
    while (from < n && !(shut(from) && gap[from] > ROOM)) from++; while (to > from && !(shut(to) && gap[to] > ROOM)) to--; let a = 0, b = n - 1; while (a < from && gap[a] < MERGED) a++; while (b > to && gap[b] < MERGED) b--; if (to - from > 8) out.push({ path, from, to, join: [a, b], gap, at });
  }
  known.set(td, out); return out;
}

const cells = new WeakMap<Divide, Map<number, number>>();
/** the sample of the passage a point lies beside */
function beside(d: Divide, x: number, z: number): number {
  let map = cells.get(d); if (!map) cells.set(d, map = new Map()); const S = d.path.samples, key = Math.floor((x + 20000) / 3) * 20000 + Math.floor((z + 20000) / 3), far = (k: number) => (S[k].x - x) ** 2 + (S[k].z - z) ** 2;
  let k = map.get(key); if (k === undefined) { let best = 1e12; k = 0; for (let i = 0; i < S.length; i++) { const f = far(i); if (f < best) { best = f; k = i; } } map.set(key, k); return k; }
  for (;;) { const f = far(k); if (k > 0 && far(k - 1) < f) k--; else if (k < S.length - 1 && far(k + 1) < f) k++; else return k; }
}
/** The place of a point: sample, metres from the middle of the passage towards the hall, and where the wall stands there. `null`: beside the open ends, or nowhere near. */
function place(d: Divide, x: number, z: number): { s: Sample; k: number; u: number; at: number; gap: number } | null {
  const S = d.path.samples, k = beside(d, x, z), s = S[k], a = (x - s.x) * s.tx + (z - s.z) * s.tz; if (k < d.from || k > d.to || Math.abs(a) > 4 || (k === d.from && a < 0) || (k === d.to && a > 0)) return null;
  const j = Math.max(0, Math.min(S.length - 1, a > 0 ? k + 1 : k - 1)), l = Math.hypot(S[j].x - s.x, S[j].z - s.z), f = l > 0.01 ? Math.min(1, Math.abs(a) / l) : 0, u = -((x - s.x) * s.rx + (z - s.z) * s.rz) * d.path.side; if (u < -s.hw - 12 || u > s.hw + 40) return null;
  return { s, k, u, at: d.at[k] + (d.at[j] - d.at[k]) * f, gap: d.gap[k] + (d.gap[j] - d.gap[k]) * f };
}
/** Which rule holds beside this point: `wall` = closed between the two, `hall` = only the rock of the hall stands here, `open` = the two are one room. `null`: not beside the passage. */
export function zoneOf(d: Divide, x: number, z: number): { zone: 'wall' | 'hall' | 'open'; s: Sample; /** metres from the middle of the passage towards the hall */ u: number } | null {
  const S = d.path.samples, k = beside(d, x, z), s = S[k], u = -((x - s.x) * s.rx + (z - s.z) * s.rz) * d.path.side; if (Math.abs((x - s.x) * s.tx + (z - s.z) * s.tz) > 6 || u < -s.hw - 16 || u > s.hw + 40) return null;
  return { zone: place(d, x, z) ? 'wall' : k < d.join[0] || k > d.join[1] ? 'hall' : 'open', s, u };
}
/** the zone of a point beside any of these passages */
export const zoneIn = (all: Divide[], x: number, z: number) => { for (const d of all) { const q = zoneOf(d, x, z); if (q) return q; } return null; };

const h = (i: number, j: number) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); }, ease = (t: number) => t * t * (3 - 2 * t);
const bumps = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), u = ease(x - i), v = ease(y - j), a = h(i, j), b = h(i + 1, j), c = h(i, j + 1), d = h(i + 1, j + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
/** half of the thickness that always stays between the two faces, metres */
const HALF = 0.22;
/** A corner of the passage's own wall or ledge: it stays on its side. Returns how far (m) it goes back towards the middle of the passage, 0 = it stays where it is. */
export function backOff(d: Divide, x: number, y: number, z: number): { s: Sample; by: number } | null {
  const p = place(d, x, z); if (!p) return null; const face = p.at - HALF - Math.min(0.55, 0.1 * p.gap) * bumps(p.k * 0.31 + 5, (y - p.s.y) * 0.19); return p.u > face ? { s: p.s, by: p.u - face } : null;
}
/** The same for a corner of the hall's rock: it goes towards the hall. `P` holds world coordinates minus `o`. What stood in the passage lies against the wall afterwards, with some of its relief. */
export function pushOut(all: Divide[], P: Float32Array, o: { x: number; y: number; z: number }) {
  for (let v = 0; v < P.length; v += 3) for (const d of all) {
    const x = P[v] + o.x, y = P[v + 1] + o.y, z = P[v + 2] + o.z, p = place(d, x, z);
    if (!p) { // at the very ends the rock goes the other way, off the outer edge of the passage's road
      const q = zoneOf(d, x, z); if (!q || q.zone !== 'hall' || q.u > 0) continue; const up = y - q.s.y - q.s.ramp - d.path.side * q.u * q.s.bank /* (over the road, which leans) */, need = q.u + q.s.hw + 1; if (need <= 0 || up < -0.8) continue;
      const by = need * (1 - ease(Math.max(0, Math.min(1, (up - 13) / 9)))), sd = d.path.side; P[v] += q.s.rx * sd * by; P[v + 2] += q.s.rz * sd * by; break;
    }
    const deep = p.at + HALF - p.u; if (deep <= 0) continue; const top = p.s.y + p.s.ramp + p.s.roof, keep = 1 - ease(Math.max(0, Math.min(1, (y - top - 1) / 6))); if (keep <= 0) continue;
    const by = (deep + Math.min(1.1, 0.16 * p.gap) * (1 - Math.exp(-deep / 2.5)) * bumps(p.k * 0.27 + 40, (y - p.s.y) * 0.16)) * keep, sd = d.path.side; P[v] -= p.s.rx * sd * by; P[v + 2] -= p.s.rz * sd * by; break;
  }
}
/** Does a point of the hall's fittings reach through the wall? */
export const through = (all: Divide[], x: number, z: number): boolean => all.some(d => { const p = place(d, x, z); return !!p && p.u < p.at + HALF; });

export interface Pillar { s: Sample; /** metres from the middle of the passage towards the hall */ u: number; /** half width across and along the road */ a: number; b: number; high: number; seed: number }
/** The pillars at the two tips of each wall, they leave a metre to both roads, and the two on the outer side where the walls take turns. */
export function pillarsOf(d: Divide): Pillar[] {
  const S = d.path.samples; return [...[d.from, d.to].map((k, i) => ({ s: S[k], u: d.at[k], a: Math.min(2.7, d.gap[k] / 2 - 0.9), b: 3.4, high: S[k].roof + TUNNEL_SHOULDER, seed: d.path.id * 9 + i })),
    ...d.join.map((k, i) => ({ s: S[k], u: -(S[k].hw + 5.1), a: 3.7, b: 4.2, high: S[k].roof + TUNNEL_SHOULDER, seed: d.path.id * 9 + 4 + i }))];
}
/** One pillar as rings of corners [x, y, z, height over the road], bottom to top: wide at the floor and under the roof, with flutes like frozen water. */
export function pillarRings(p: Pillar, side: number, around = 40, rows = 26): number[][][] {
  const { s, u, seed } = p, out: number[][][] = [];
  for (let r = 0; r <= rows; r++) {
    const t = r / rows, y = -2 + (p.high + 2) * t, foot = Math.exp(-Math.max(0, y) / 1.7), head = Math.exp(-(p.high - y) / 4.5), ring: number[][] = [];
    for (let i = 0; i <= around; i++) {
      const w = (i % around) / around * 2 * Math.PI, c = Math.cos(w), q = Math.sin(w), rough = 0.86 + 0.2 * bumps(3 * c + seed * 7 + 9, 3 * q + y * 0.09 + 30) + 0.07 * Math.sin(w * 9 + y * 0.12 + seed) + 0.05 * Math.sin(w * 17 - y * 0.3);
      const la = c * p.a * rough * (0.82 + 0.16 * foot + 0.9 * head), al = q * p.b * rough * (0.72 + 0.5 * foot + 1.3 * head), lat = -side * (u + la);
      ring.push([s.x + s.rx * lat + s.tx * al, s.y + s.ramp - lat * s.bank + y, s.z + s.rz * lat + s.tz * al, y]);
    }
    out.push(ring);
  }
  return out;
}
