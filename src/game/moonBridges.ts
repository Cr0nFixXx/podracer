// ===== Bridges and edges of the prison moon, one way of building per course (steps 2QA, 2QB, 2026-12-29) =====
// Both had the steel box and the rail of every other world. At the prison the road rests on a girder of six-sided frames, a pressure pipe runs through them for the guards, and
// a low kerb of cast blocks with a lit slot lines the way. In the pit of the Henker-Sprint the way lies on what was left: two trusses of the old cranes, no two bays alike,
// scrap plates under it, and along the edge rubble, posts of pipe and a cable. Look only, the track builder says where one drives and falls.
import * as THREE from 'three/webgpu';
import { Body, bridgeRuns, m, type BridgeInput, type BridgeParts, type Mat } from './desertBridges';
import { railed } from './desertDeck';
import { valueNoise } from './landRim';
import type { Sample } from './trackBuilder';

type V = THREE.Vector3;
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), h1 = (a: number, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const SHEET = m(0x9a9da2, 0.5, 0), SHEET2 = m(0x74787f, 0.56, 0), DARK = m(0x54585e, 0.6, 0), STEEL = m(0x3b3f46, 0.55, 1), OCHRE = m(0xb9822a, 0.58, 0), SLAB = m(0x77756f, 0.92, 2), WARM = m(0xffcf8c, 1, 4, 0);
const HULL = m(0x8a8279, 0.64, 0), HULL2 = m(0x5d564f, 0.68, 0), RUST = m(0x6d4430, 0.82, 0), FOIL = m(0xc99a3a, 0.3, 1), ROCK = m(0x4a4643, 0.94, 2), ROCK2 = m(0x35322f, 0.93, 2), EMBER = m(0xff8a48, 1, 4, 0), CABLE = m(0x8d8270, 0.95, 3);

/** a frame with six corners, `R` metres high and `W` wide, standing across the way */
const ring = (at: (lat: number, y: number) => V, W: number, R: number, y: number) => [[1, 0], [0.62, 1], [-0.62, 1], [-1, 0], [-0.62, -1], [0.62, -1]].map(([a, b]) => at(a * W, y + b * R));

export function moonBridges({ td, heightAt, clearLower, geometry }: BridgeInput): BridgeParts {
  const out: BridgeParts = { solid: [], stone: [] }, pit = td.def.id === 'executioner', fine = geometry >= 2; let no = 0;
  const at = (s: Sample, lat: number, y: number) => v3(s.x + s.rx * lat, s.y + s.ramp - Math.max(-s.hw, Math.min(s.hw, lat)) * s.bank + y, s.z + s.rz * lat);
  for (const [S, ra, rb] of bridgeRuns(td)) {
    const free = (x: number, z: number, y: number, r: number) => clearLower(x, z, y, r) && !td.paths.some(p => p.samples !== S && p.samples.some((q, k) => k % 2 === 0 && Math.abs(q.x - x) < 90 && Math.abs(q.z - z) < 90 && q.y < y + 3 && Math.hypot(q.x - x, q.z - z) < q.hw + r + 1.5));
    const seed = 23 + no++ * 7.1, bay = pit ? 9 : 8, W = (s: Sample) => s.hw + 1.1; let b = new Body(); const flush = () => { if (b.size) out.solid.push(b.kit()); b = new Body(); };
    // ---- the deck: a shallow tray with a rib at every bay
    for (let i = ra; i < rb; i += 24) {
      const e = Math.min(rb, i + 24), rows: V[][] = []; for (let k = i; k <= e; k += fine ? 2 : 4) { const s = S[Math.min(k, e)], w = W(s); rows.push([at(s, -w, 0.16), at(s, -w, -0.9), at(s, -w * 0.72, -1.5), at(s, -w * 0.3, -1.7), at(s, w * 0.3, -1.7), at(s, w * 0.72, -1.5), at(s, w, -0.9), at(s, w, 0.16)]); if (k + (fine ? 2 : 4) > e && k < e) { const q = S[e], z = W(q); rows.push([at(q, -z, 0.16), at(q, -z, -0.9), at(q, -z * 0.72, -1.5), at(q, -z * 0.3, -1.7), at(q, z * 0.3, -1.7), at(q, z * 0.72, -1.5), at(q, z, -0.9), at(q, z, 0.16)]); } }
      b.sheet(rows, pit ? HULL2 : DARK, { edge: j => (j === 1 || j === 6 ? 0.6 : 0.2), sky: j => (j < 2 || j > 5 ? 0.9 : 0.35), shade: (r, j) => 0.82 + 0.3 * valueNoise(r * 0.8 + seed, j * 0.7) });
    }
    for (let i = ra + 2, k = 0; i < rb - 2; i += bay, k++) {
      const s = S[i], n = S[Math.min(rb - 1, i + bay)], w = W(s);
      if (!pit) {
        // six-sided frames, tied to each other along the corners, a pipe with lit slots through the middle
        const y = -5.4, R = 3.7, a = ring((l, q) => at(s, l, q), w * 0.66, R, y), c = ring((l, q) => at(n, l, q), W(n) * 0.66, R, y); a.forEach((p, j) => { const q = a[(j + 1) % 6]; b.rod(p, q, 0.42, 0.42, j % 3 ? SHEET2 : SHEET, fine ? 7 : 5); b.rod(p, c[j], 0.26, 0.26, STEEL, fine ? 6 : 4); if (fine) b.rod(p, c[(j + 1) % 6], 0.13, 0.13, STEEL, 5); });
        for (const q of [-1, 1]) { b.rod(at(s, q * w * 0.97, -0.9), at(s, q * w * 0.66, y), 0.34, 0.3, SHEET2, 6); b.rod(at(s, q * w * 0.41, y + R), at(s, q * w * 0.5, -1.5), 0.34, 0.34, SHEET2, 6); }
        b.rod(at(s, 0, y), at(n, 0, y), 1.55, 1.55, SHEET, fine ? 18 : 10); b.rod(at(s, 0, y).lerp(at(n, 0, y), 0.44), at(s, 0, y).lerp(at(n, 0, y), 0.56), 1.66, 1.66, k % 4 ? DARK : OCHRE, fine ? 18 : 10); if (k % 2) for (const q of [-1, 1]) b.rod(at(s, q * 1.5, y + 0.3).lerp(at(n, q * 1.5, y + 0.3), 0.62), at(s, q * 1.5, y + 0.3).lerp(at(n, q * 1.5, y + 0.3), 0.86), 0.16, 0.16, WARM, 6);
      } else {
        // two trusses of old cranes, bars missing, plates of another colour hung under them
        for (const q of [-1, 1]) {
          const D = 6.2 + 1.4 * h1(k, seed + q), t0 = at(s, q * w * 0.62, -1.4), t1 = at(n, q * W(n) * 0.62, -1.4), u0 = at(s, q * w * 0.5, -1.4 - D), u1 = at(n, q * W(n) * 0.5, -1.4 - 6.2 - 1.4 * h1(k + 1, seed + q)); b.rod(t0, t1, 0.36, 0.36, HULL2, 6); b.rod(u0, u1, 0.42, 0.42, RUST, 6); b.rod(t0, u0, 0.26, 0.26, HULL2, 5);
          if (h1(k, seed + 3 * q) > 0.16) b.rod(k % 2 ? t0 : u0, k % 2 ? u1 : t1, 0.22, 0.22, k % 3 ? RUST : HULL, 5); if (h1(k, seed + 5 * q) > 0.72) { const f = (a: V, c: V, t: number) => a.clone().lerp(c, t); b.sheet([[f(t0, u0, 0.1), f(t0, u0, 0.7)], [f(t1, u1, 0.06), f(t1, u1, 0.78)]], h1(k, 7) > 0.6 ? FOIL : HULL, { edge: () => 0.5, sky: () => 0.7 }); }
        }
        b.rod(at(s, -w * 0.5, -7.2), at(s, w * 0.5, -7.4), 0.24, 0.24, RUST, 5); if (k % 2) b.rod(at(s, -w * 0.5, -7.2), at(n, W(n) * 0.5, -7.4), 0.14, 0.14, HULL2, 5); if (k % 3 === 1) { const p = at(s, (h1(k, 9) - 0.5) * w, -7.2), e = at(n, (h1(k, 10) - 0.5) * w, -7.2), mid = p.clone().add(e).multiplyScalar(0.5); mid.y -= 2.4; b.rod(p, mid, 0.07, 0.07, CABLE, 4); b.rod(mid, e, 0.07, 0.07, CABLE, 4); }
      }
      if (k % 7 === 6) flush();
    }
    // ---- what holds it: a pair of legs that meet in a foot, or stacks of cell capsules and the leg of a crane
    const spans = Math.max(1, Math.round((rb - ra) / 22)); for (let k = 0; k <= spans; k++) {
      const i = Math.round(ra + (rb - ra) * k / spans); if (i <= ra + 3 || i >= rb - 3) continue; const s = S[i], c = at(s, 0, 0), low = heightAt(c.x, c.z); if (s.y - low < 7 || !free(c.x, c.z, s.y, s.hw * 0.42)) continue; const top = -9.1, foot = low - s.y - s.ramp - 4;
      if (!pit) { for (const q of [-1, 1]) { b.rod(at(s, q * s.hw * 0.58, top + 1.2), at(s, q * s.hw * 0.2, foot), 1.15, 1.7, SHEET2, fine ? 12 : 8); b.rod(at(s, q * s.hw * 0.5, top - 1.4), at(s, q * s.hw * 0.47, top - 2.6), 1.5, 1.5, OCHRE, fine ? 12 : 8); } b.rod(at(s, -s.hw * 0.36, top * 0.5 + foot * 0.5), at(s, s.hw * 0.36, top * 0.5 + foot * 0.5), 0.5, 0.5, STEEL, 8); b.rod(at(s, 0, foot), at(s, 0, foot + 6), s.hw * 0.42, s.hw * 0.3, DARK, 6); }
      else for (const q of [-1, 1]) { const lean = (h1(i, q) - 0.5) * 3, P = (y: number, d: number, f: number) => { const p = at(s, q * s.hw * 0.52 + lean * f + d, y); return p; }, n = Math.max(2, Math.round((top - foot) / 7)); for (let j = 0; j < n; j++) { const y0 = top + 1.6 + (foot - top) * j / n, y1 = top + 1.6 + (foot - top) * (j + 1) / n, g = 1 + 0.5 * j / n; for (const d of [-1.7, 1.7]) b.rod(P(y0, d * g, j / n), P(y1, d * (g + 0.5 / n), (j + 1) / n), 0.42, 0.44, j % 2 ? RUST : HULL2, 6); b.rod(P(y0, -1.7 * g, j / n), P(y1, 1.7 * g, (j + 1) / n), 0.2, 0.2, RUST, 5); b.rod(P(y0, -1.7 * g, j / n), P(y0, 1.7 * g, j / n), 0.24, 0.24, HULL2, 5); } b.rod(P(foot, 0, 1), P(foot + 5, 0, 0.9), 4.2, 2.8, ROCK, fine ? 10 : 7, 0.4); }
    }
    flush(); border(ra, rb, (i, sd, e, y) => at(S[i], sd * (S[i].hw + 0.42 + e), y + 0.1), (i, sd) => !joined(td, S, S[i], sd), out, pit, fine, seed);
  }
  return out;
}

/** another road joins on this side: nothing may stand there */
const joined = (td: BridgeInput['td'], S: Sample[], s: Sample, sd: number) => { const x = s.x + s.rx * sd * (s.hw + 1.2), z = s.z + s.rz * sd * (s.hw + 1.2), y = s.y + s.ramp; return td.paths.some(p => p.samples !== S && p.samples.some(q => Math.abs(q.x - x) < 70 && Math.abs(q.z - z) < 70 && Math.abs(q.y - y) < 12 && Math.hypot(q.x - x, q.z - z) < q.hw + 4)); };

type At = (i: number, sd: number, e: number, y: number) => V;
/** What lines the road: a kerb of cast blocks with a lit slot, or rubble with posts of pipe and a cable. */
function border(a: number, b: number, at: At, open: (i: number, sd: number) => boolean, out: BridgeParts, pit: boolean, fine: boolean, seed: number) {
  for (const sd of [-1, 1]) { let from = -1; for (let i = a; i <= b + 1; i++) { const on = i <= b && open(i, sd); if (on && from < 0) from = i; if ((on && i - from < 110) || from < 0) continue; const to = on ? i : i - 1; if (to - from > 3) line(from, to, sd); from = on ? i : -1; } }
  function line(f: number, t: number, sd: number) {
    const w = new Body();
    if (!pit) {
      // blocks of two lengths with a gap between them, the slot looks at the road
      const prof: [number, number][] = [[-0.06, -1.3], [-0.04, 0.2], [0.16, 0.34], [0.16, 0.44], [0.0, 0.56], [0.2, 0.86], [0.66, 0.92], [0.98, 0.62], [1.06, -1.4]];
      for (let i = f, k = 0; i < t - 1; k++) { const L = Math.min(t - i, 2 + Math.floor(2 * h1(k, seed + sd))), rows: V[][] = []; for (let q = 0; q <= L; q++) { const g = q === 0 ? 0.07 : q === L ? L - 0.07 : q, lo = Math.floor(g), p = prof.map(([e, y]) => at(i + lo, sd, e, y).lerp(at(Math.min(t, i + lo + 1), sd, e, y), g - lo)); rows.push(p); }
        w.sheet(rows, k % 9 === 4 ? OCHRE : k % 5 === 2 ? SHEET2 : SLAB, { edge: j => (j === 4 || j === 5 || j === 7 ? 0.7 : 0.2), sky: j => (j === 2 || j === 3 ? 0.4 : 0.95), shade: () => 0.86 + 0.24 * h1(k, seed + 2) }); if (k % 3 === 1) w.rod(at(i, sd, 0.13, 0.39).lerp(at(i + 1, sd, 0.13, 0.39), 0.4), at(i + L - 1, sd, 0.13, 0.39).lerp(at(Math.min(t, i + L), sd, 0.13, 0.39), 0.6), 0.055, 0.055, WARM, 5); i += L; }
    } else {
      const lump = (i: number, k: number, r: number, mat: Mat) => { const c = at(i, sd, 0.5 + 0.9 * h1(k, seed + 4), 0.1), n = fine ? 9 : 6, rows: V[][] = []; for (let g = 0; g <= 4; g++) { const u = g / 4, R = r * Math.sqrt(Math.max(0.02, 1 - u * u)) * 1.05; rows.push(Array.from({ length: n }, (_, j) => { const q = j / n * Math.PI * 2, e = R * (0.78 + 0.44 * h1(j + k * 9, g + seed)); return v3(c.x + Math.cos(q) * e, c.y - 0.5 + u * r * (1.1 + 0.5 * h1(k, 3)), c.z + Math.sin(q) * e); })); } w.sheet(rows, mat, { closed: true, edge: () => 0.3, sky: () => 0.7, shade: (g, j) => 0.76 + 0.44 * h1(g + k, j) }); };
      for (let i = f, k = 0; i < t; k++) { lump(i, k, 0.42 + 0.72 * h1(k, seed + 6) ** 2, k % 3 ? ROCK : ROCK2); i += 1 + Math.floor(1.7 * h1(k, seed + sd)); }
      let last: V | null = null; for (let i = f + 2, k = 0; i < t - 1; i += 7, k++) { const p = at(i, sd, 0.9, -0.6), top = at(i, sd, 0.9 + 0.7 * (h1(k, seed + 8) - 0.5), 1.5 + 0.5 * h1(k, seed + 9)); w.rod(p, top, 0.11, 0.09, k % 4 ? RUST : HULL2, 6); if (last && h1(k, seed + 10) > 0.12) { const mid = last.clone().add(top).multiplyScalar(0.5); mid.y -= 0.5; w.rod(last, mid, 0.035, 0.035, CABLE, 4); w.rod(mid, top, 0.035, 0.035, CABLE, 4); } last = top; if (k % 5 === 2) w.rod(top.clone().add(v3(0, 0.02, 0)), top.clone().add(v3(0, 0.3, 0)), 0.14, 0.09, EMBER, 8); }
    }
    if (w.size) out.solid.push(w.kit());
  }
}

/** the same border wherever other worlds have a rail of steel along the road */
export function moonEdges({ td, geometry }: Pick<BridgeInput, 'td' | 'geometry'>): BridgeParts {
  const out: BridgeParts = { solid: [], stone: [] }, onBridge = new Set<Sample>(), pit = td.def.id === 'executioner'; for (const [S, a, b] of bridgeRuns(td)) for (let i = a; i <= b; i++) onBridge.add(S[i]);
  for (const p of td.paths) { const S = p.samples; border(0, S.length - 1, (i, sd, e, y) => { const s = S[i], q = (sd > 0 ? s.wallR : s.wallL) + 0.12 + e; return v3(s.x + s.rx * sd * q, s.y + s.ramp - sd * s.hw * s.bank + y, s.z + s.rz * sd * q); }, (i, sd) => railed(S[i], sd) && !onBridge.has(S[i]) && !(S[i].roof > 0), out, pit, geometry >= 2, 51 + p.id * 3.7); }
  return out;
}
