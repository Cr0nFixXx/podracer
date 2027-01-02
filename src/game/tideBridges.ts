// ===== Bridges and edges of the ocean world, one way of building per course (steps 2PA, 2PB, 2026-12-29) =====
// Both courses had the steel box and the steel rail of every other world. The tide people of the Küstenlauf cast shell lime over ribs: fluted vaults between piers
// that open upwards like a cup, along the road a low wall with a rope on it. On the Hufeisenriff nobody casts anything: the deck lies on trunks of coral that grew
// round their stakes, and coral lines the road, in lumps of many colours, never twice the same. Look only, the track builder says where one drives and falls.
import * as THREE from 'three/webgpu';
import { Body, bridgeRuns, LAMP, m, type BridgeInput, type BridgeParts, type Mat } from './desertBridges';
import { railed } from './desertDeck';
import { valueNoise } from './landRim';
import type { Sample } from './trackBuilder';

type V = THREE.Vector3;
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), h1 = (a: number, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
export const LIME = m(0xd3c8b2, 0.68, 6), LIME2 = m(0xb29d84, 0.74, 6), COPPER = m(0x9b5d3a, 0.42, 1), PATINA = m(0x5e8372, 0.55, 1), ROPE = m(0x9a8763, 0.95, 3), WEED = m(0x4b5528, 0.92, 3), GLOW = m(0x7df2de, 1, 4, 0);
export const CORAL: Mat[] = [m(0xb06a4e, 0.88, 2), m(0xb98f52, 0.88, 2), m(0x7d5a80, 0.88, 2), m(0xbf8d80, 0.88, 2), m(0x55857c, 0.86, 2), m(0xcfc4ae, 0.9, 2)], REEF = m(0x8a8470, 0.94, 2), REEF2 = m(0x6a6656, 0.95, 2);

/** Something that grew: a round body along a line, lumpy, in a colour that changes a little on the way. */
export function grown(b: Body, line: V[], r: (t: number) => number, mat: Mat, seed: number, n = 14, lump = 0.3) {
  const rows: V[][] = [], t = v3(0, 0, 0), x = v3(0, 0, 0), y = v3(0, 0, 0), last = line.length - 1; let side: V | null = null;
  for (let i = 0; i <= last; i++) {
    t.subVectors(line[Math.min(last, i + 1)], line[Math.max(0, i - 1)]).normalize(); x.copy(side ?? (Math.abs(t.y) > 0.9 ? v3(1, 0, 0) : v3(0, 1, 0).cross(t))); x.addScaledVector(t, -x.dot(t)).normalize(); side = x.clone(); y.crossVectors(t, x); const R = r(i / last);
    rows.push(Array.from({ length: n }, (_, k) => { const a = k / n * Math.PI * 2, q = R * (1 + lump * (valueNoise(k * 0.9 + seed, i * 0.83 + seed * 1.7) - 0.5) * 2 + lump * 0.5 * (valueNoise(k * 2.3 + seed * 3, i * 1.9) - 0.5)); return line[i].clone().addScaledVector(x, Math.cos(a) * q).addScaledVector(y, Math.sin(a) * q); }));
  }
  b.sheet(rows, mat, { closed: true, edge: () => 0.12, sky: () => 0.6, shade: (i, j) => 0.72 + 0.56 * valueNoise(j * 0.8 + seed, i * 0.7 + seed * 2) });
}

export function tideBridges({ td, heightAt, clearLower, geometry }: BridgeInput): BridgeParts {
  const out: BridgeParts = { solid: [], stone: [] }, reef = td.def.id === 'reef', fine = geometry >= 2, sea = td.seaY ?? -1e9; let no = 0;
  const at = (s: Sample, lat: number, y: number) => v3(s.x + s.rx * lat, s.y + s.ramp - Math.max(-s.hw, Math.min(s.hw, lat)) * s.bank + y, s.z + s.rz * lat);
  for (const [S, ra, rb] of bridgeRuns(td)) {
    const free = (x: number, z: number, y: number, r: number) => clearLower(x, z, y, r) && !td.paths.some(p => p.samples !== S && p.samples.some((q, k) => k % 2 === 0 && Math.abs(q.x - x) < 90 && Math.abs(q.z - z) < 90 && q.y < y + 3 && Math.hypot(q.x - x, q.z - z) < q.hw + r + 1.5));
    const seed = 17 + no++ * 5.3, n = rb - ra, spans = Math.max(1, Math.round(n / 17)), W = (s: Sample) => s.hw + 1.1, C = fine ? 26 : 12;
    // ---- the vault: deep over the piers, thin in the middle, fluted across like the inside of a shell
    for (let k = 0; k < spans; k++) {
      const b = new Body(), a = ra + n * k / spans, e = ra + n * (k + 1) / spans, L = fine ? 14 : 8, rows: V[][] = [];
      for (let i = 0; i <= L; i++) {
        const u = i / L, s = S[Math.min(rb, Math.round(a + (e - a) * u))], d = 1.25 + 4.6 * Math.abs(2 * u - 1) ** 2.3, row: V[] = [at(s, -W(s), 0.2), at(s, -W(s), -0.75)];
        for (let j = 0; j <= C; j++) { const q = j / C * 2 - 1, f = reef ? 0.5 * (valueNoise(j * 0.8 + seed, i * 0.9 + k * 7) - 0.5) : 0.24 * Math.cos(j * Math.PI); row.push(at(s, q * (W(s) - 0.25), -0.9 - d * (0.35 + 0.65 * Math.cos(q * Math.PI / 2) ** 0.7) + f)); }
        row.push(at(s, W(s), -0.75), at(s, W(s), 0.2)); rows.push(row);
      }
      b.sheet(rows, reef ? REEF : LIME, { edge: j => (reef ? 0.1 : j % 2 ? 0.42 : 0.06), sky: j => (j < 2 || j > C + 2 ? 0.9 : 0.35), shade: (i, j) => reef ? 0.7 + 0.5 * valueNoise(i * 0.7 + seed, j * 0.6) : j % 2 ? 1.04 : 0.86 });
      // ---- what holds it: a cup on a stalk, or a clump of coral trunks
      for (const [i, on] of [[Math.round(a), true], [Math.round(e), k === spans - 1]] as const) {
        if (!on || i <= ra + 3 || i >= rb - 3) continue; const s = S[i], c = at(s, 0, 0), low = Math.min(heightAt(c.x, c.z), sea > -1e8 ? sea - 7 : 1e9); if (s.y - low < 7 || !free(c.x, c.z, s.y, s.hw * 0.42)) continue;
        for (const q of [-0.5, 0.5]) {
          const top = at(s, q * s.hw, -4.9), x = top.x, z = top.z, foot = Math.min(heightAt(x, z), sea > -1e8 ? sea - 6 : 1e9) - 3, H = top.y - foot, seg = fine ? 34 : 16, wide = s.hw * 0.46;
          if (reef) { for (let j = 0; j < 4; j++) { const w = j * 1.7 + i, o = v3(Math.cos(w) * 2.2, 0, Math.sin(w) * 2.2), up = v3(Math.cos(w) * wide * 0.62, 0, Math.sin(w) * wide * 0.42); grown(b, Array.from({ length: 9 }, (_, g) => { const t = g / 8; return v3(x, top.y + 1.2 - (H + 1.2) * t, z).addScaledVector(up, (1 - t) ** 2.2).addScaledVector(o, t); }), t => 1.15 + 1.1 * (1 - t) ** 3 + 0.9 * t ** 2, j % 2 ? CORAL[(i + j) % 6] : REEF, i + j * 9.1, fine ? 14 : 9, 0.26); } continue; }
          const ring = (y: number, r: number, f: number) => Array.from({ length: seg }, (_, j) => { const w = j / seg * Math.PI * 2, R = r * (1 + (j % 2 ? f : -f)); return v3(x + (s.rx * Math.cos(w) + s.tx * Math.sin(w) * 0.8) * R, y, z + (s.rz * Math.cos(w) + s.tz * Math.sin(w) * 0.8) * R); });
          b.sheet(Array.from({ length: 13 }, (_, g) => { const t = g / 12; return ring(top.y + 1.4 - (H + 1.4) * t, 1.75 + (wide - 1.75) * Math.max(0, 1 - t * H / 15) ** 2.6 + 1.3 * t ** 5, 0.035); }), LIME, { closed: true, edge: j => (j % 2 ? 0.4 : 0.05), sky: () => 0.55, shade: (_, j) => (j % 2 ? 1.03 : 0.88) });
          if (sea > -1e8 && foot < sea) b.sheet([ring(sea - 1.4, 2.0, 0.09), ring(sea - 0.2, 2.35, 0.1), ring(sea + 0.9, 2.15, 0.08), ring(sea + 1.5, 1.8, 0.04)], WEED, { closed: true, sky: () => 0.5 });
          b.sheet([ring(top.y - 9.2, 2.2, 0), ring(top.y - 9.0, 2.5, 0), ring(top.y - 8.5, 2.5, 0), ring(top.y - 8.3, 2.2, 0)], COPPER, { closed: true, edge: () => 0.7, sky: () => 0.6 });
        }
      }
      if (b.size) out.solid.push(b.kit());
    }
    border(S, ra, rb, i => at(S[i], 0, 0) && true, (i, sd, e, y) => at(S[i], sd * (S[i].hw + 0.42 + e), y + 0.1), (i, sd) => !joined(td, S, S[i], sd), out, reef, fine, seed);
  }
  return out;
}

/** another road joins on this side: nothing may stand there */
const joined = (td: BridgeInput['td'], S: Sample[], s: Sample, sd: number) => { const x = s.x + s.rx * sd * (s.hw + 1.2), z = s.z + s.rz * sd * (s.hw + 1.2), y = s.y + s.ramp; return td.paths.some(p => p.samples !== S && p.samples.some(q => Math.abs(q.x - x) < 70 && Math.abs(q.z - z) < 70 && Math.abs(q.y - y) < 12 && Math.hypot(q.x - x, q.z - z) < q.hw + 4)); };

type At = (i: number, sd: number, e: number, y: number) => V;
/** What lines the road: a low wall of shell lime with a rope and cleats, or coral that has grown together. */
function border(S: Sample[], a: number, b: number, _on: (i: number) => boolean, at: At, open: (i: number, sd: number) => boolean, out: BridgeParts, reef: boolean, fine: boolean, seed: number) {
  void S; void _on;
  for (const sd of [-1, 1]) {
    let from = -1; for (let i = a; i <= b + 1; i++) {
      const on = i <= b && open(i, sd); if (on && from < 0) from = i; if ((on && i - from < 110) || from < 0) continue; const to = on ? i : i - 1; if (to - from > 3) line(from, to, sd); from = on ? i : -1;
    }
  }
  function line(f: number, t: number, sd: number) {
    const w = new Body();
    if (reef) {
      for (let i = f, k = 0; i < t - 1; k++) {
        const L = 2 + Math.floor(4 * h1(k, seed + sd)), e = Math.min(t, i + L), kind = Math.floor(h1(k, seed + sd * 3) * 6), pts: V[] = []; for (let q = i; q <= e; q += fine ? 0.5 : 1) { const g = Math.floor(q), p = at(g, sd, 0.6, 0.22); if (q > g) p.lerp(at(Math.min(t, g + 1), sd, 0.6, 0.22), 0.5); pts.push(p); } if (pts.length < 3) break;
        const big = 0.62 + 0.42 * h1(k, seed + 5), ends = (q: number) => Math.min(1, 0.45 + 3 * Math.min(q, 1 - q)); grown(w, pts, q => big * ends(q), k % 3 === 0 ? REEF : k % 3 === 1 ? REEF2 : CORAL[kind], k * 1.9 + seed + sd, fine ? 15 : 8, 0.38);
        if (h1(k, seed + 8) > 0.45) { const c = at(Math.min(t, i + 1), sd, 0.7, big * 0.8), n = 2 + Math.floor(3 * h1(k, seed + 9)); for (let j = 0; j < n; j++) { const d = v3((h1(j, k + 1) - 0.5) * 1.5, 0.8 + 0.9 * h1(j, k + 2), (h1(j, k + 3) - 0.5) * 1.5), p = c.clone().add(v3((h1(j, k + 4) - 0.5) * 1.4, 0, (h1(j, k + 5) - 0.5) * 1.4)); grown(w, [p, p.clone().addScaledVector(d, 0.5), p.clone().add(d), p.clone().addScaledVector(d, 1.12)], q => 0.17 * (1 - 0.55 * q), CORAL[(kind + 2 + j) % 6], k + j * 3.3, 7, 0.2); } }
        if (k % 9 === 4) { const p = at(Math.min(t, i + 1), sd, 0.55, big * 1.1); w.rod(p, p.clone().add(v3(0, 0.34, 0)), 0.32, 0.2, GLOW, 12, 1); }
        i = e;
      }
    } else {
      const rows: V[][] = [], prof: [number, number][] = [[-0.12, -1.4], [-0.1, 0.35], [-0.02, 0.72], [0.12, 0.92], [0.42, 1.0], [0.72, 0.92], [0.88, 0.7], [0.98, 0.3], [1.04, -1.6]]; const idx: number[] = []; for (let i = f; i <= t; i++) idx.push(i);
      for (const i of idx) { const flute = i % 2 ? 0.05 : -0.03; rows.push(prof.map(([e, y], j) => at(i, sd, e + (j > 0 && j < 8 ? flute * (j < 4 ? -1 : 1) : 0), y + (j > 1 && j < 7 ? flute : 0)))); }
      w.sheet(rows, LIME, { edge: (j, i) => (j > 1 && j < 7 ? (i % 2 ? 0.5 : 0.2) : 0.08), sky: j => (j > 1 && j < 7 ? 1 : 0.6), shade: (i, j) => (i % 2 ? 1.03 : 0.9) * (0.92 + 0.16 * valueNoise(i * 0.3 + seed, j)) });
      const posts: V[] = []; for (let i = f + 2; i < t - 1; i += 6) { const p = at(i, sd, 0.42, 0.95), q = at(i, sd, 0.42, 1.62); w.rod(p, q, 0.13, 0.1, i % 4 ? COPPER : PATINA, 10, 0.9); w.rod(q.clone().add(v3(0, -0.02, 0)), q.clone().add(v3(0, 0.16, 0)), 0.2, 0.08, PATINA, 10, 0.9); posts.push(q.clone().add(v3(0, -0.12, 0))); if ((i - f) % 36 === 2) { w.rod(q.clone().add(v3(0, 0.16, 0)), q.clone().add(v3(0, 0.36, 0)), 0.1, 0.25, LAMP, 12, 1); w.rod(q.clone().add(v3(0, 0.36, 0)), q.clone().add(v3(0, 0.62, 0)), 0.25, 0.06, LAMP, 12, 1); } }
      for (let k = 0; k + 1 < posts.length; k++) { const A = posts[k], B = posts[k + 1]; w.bar([0, 0.25, 0.5, 0.75, 1].map(q => A.clone().lerp(B, q).add(v3(0, -0.36 * 4 * q * (1 - q) * 0.8, 0))), 0.1, 0.1, ROPE, undefined, 0.9); }
      for (let i = f + 5; i < t - 4; i += 12) { const p = at(i, sd, -0.16, 0.34); w.rod(p.clone().add(v3(0, -0.3, 0)), p.clone().add(v3(0, 0.3, 0)), 0.2, 0.2, i % 24 ? LIME2 : WEED, 10, 0.7); }
    }
    if (w.size) out.solid.push(w.kit());
  }
}

/** the border along every stretch of open road that had a steel rail */
export function tideEdges({ td, geometry }: Pick<BridgeInput, 'td' | 'geometry'>): BridgeParts {
  const out: BridgeParts = { solid: [], stone: [] }, onBridge = new Set<Sample>(), reef = td.def.id === 'reef'; for (const [S, a, b] of bridgeRuns(td)) for (let i = a; i <= b; i++) onBridge.add(S[i]);
  for (const path of td.paths) { const S = path.samples; border(S, 0, S.length - 1, () => true, (i, sd, e, y) => { const s = S[i], q = (sd > 0 ? s.wallR : s.wallL) + 0.12 + e; return v3(s.x + s.rx * sd * q, s.y + s.ramp - sd * s.hw * s.bank + y, s.z + s.rz * sd * q); }, (i, sd) => railed(S[i], sd) && !onBridge.has(S[i]) && !(S[i].roof > 0), out, reef, geometry >= 2, path.id * 7 + 3); }
  return out;
}
