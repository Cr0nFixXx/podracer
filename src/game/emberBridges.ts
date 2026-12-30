// ===== Bridges and edges of the gas world and the lava world, one way of building per course (steps 2MR, 2NR, 2026-12-30) =====
// All four had the steel box and the rail of every other world. Now: the boiling works carry the road on a bundle of pipes in ring frames; the gas cutters bend hoops below it, like
// a boat, and stretch skins between them; the casting works lay segments of ceramic with a joint of cast iron between two of them; the keepers of the gauge wall arches of tuff.
// Along the road the same: pipe rails on flanged posts, banks of clay under salt, overlapping shields, blocks with ash on them. All shapes are our own. Looks only, the track
// builder says where one drives and falls.
import * as THREE from 'three/webgpu';
import { Body, bridgeRuns, m, type BridgeInput, type BridgeParts } from './desertBridges';
import { railed } from './desertDeck';
import { valueNoise } from './landRim';
import type { Sample, TrackData } from './trackBuilder';

type V = THREE.Vector3; type Way = 'pipe' | 'skin' | 'tile' | 'tuff';
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), h1 = (a: number, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const WAYS: Record<string, Way> = { malastare: 'pipe', methane: 'skin', magma: 'tile', ashfall: 'tuff' };
export const hasEmberBridges = (td: TrackData) => !!WAYS[td.def?.id];
const RED = m(0x8a3f2a, 0.62, 0), RED2 = m(0x6d3324, 0.68, 0), TAR = m(0x26231f, 0.46, 0), LEAD = m(0x6d6f69, 0.5, 1), IRON = m(0x3d3b37, 0.6, 1), CONC = m(0x77725f, 0.92, 2), SODIUM = m(0xffb648, 1, 4, 0);
const HOOP = m(0x6b4a34, 0.56, 1), SKIN = m(0xcbbd9d, 0.68, 3), SKIN2 = m(0xb09b77, 0.72, 3), MUD = m(0x8a8473, 0.95, 2), MUD2 = m(0x6c6759, 0.95, 2), SALT = m(0xd4cfbd, 0.72, 2), GAS = m(0xe6efa6, 1, 4, 0);
const TILE = m(0xc6bfae, 0.42, 0), TILE2 = m(0xa29a89, 0.5, 0), SOOT = m(0x57514a, 0.72, 0), BLUE = m(0x2f4d68, 0.3, 0), CAST = m(0x3b3937, 0.58, 1), GLOW = m(0xc9431a, 1, 4, 0);
const TUFF = m(0x8a7e6e, 0.95, 2), TUFF2 = m(0x6e6357, 0.95, 2), PALE = m(0xa89c87, 0.95, 2), RUST = m(0x7f523f, 0.95, 2), WOOD = m(0x54473b, 0.8, 0), ASH = m(0x77736c, 0.98, 6), LIT = m(0xffb668, 1, 4, 0);

export function emberBridges({ td, heightAt, clearLower, geometry }: BridgeInput): BridgeParts {
  const out: BridgeParts = { solid: [], stone: [] }, way = WAYS[td.def.id], fine = geometry >= 2, round = fine ? 10 : 6; let no = 0;
  const at = (s: Sample, lat: number, y: number) => v3(s.x + s.rx * lat, s.y + s.ramp - Math.max(-s.hw, Math.min(s.hw, lat)) * s.bank + y, s.z + s.rz * lat), shift = (p: V, s: Sample, t: number) => { p.x += s.tx * t; p.z += s.tz * t; return p; };
  for (const [S, ra, rb] of bridgeRuns(td)) {
    const free = (x: number, z: number, y: number, r: number) => clearLower(x, z, y, r) && !td.paths.some(p => p.samples !== S && p.samples.some((q, k) => k % 2 === 0 && Math.abs(q.x - x) < 90 && Math.abs(q.z - z) < 90 && q.y < y + 3 && Math.hypot(q.x - x, q.z - z) < q.hw + r + 1.5));
    const seed = 41 + no++ * 5.7, W = (s: Sample) => s.hw + 1.1, len = rb - ra, spans = Math.max(1, Math.round(len * 2 / (way === 'tuff' ? 40 : 50))), pier = (k: number) => Math.round(ra + len * k / spans); let b = new Body(); const flush = () => { if (b.size) out.solid.push(b.kit()); b = new Body(); };
    // ---- the deck. Under an arch of tuff it is as deep as the arch, but only where no other road runs below.
    const deep: number[] = []; if (way === 'tuff') for (let i = ra; i <= rb; i++) { const s = S[i], u = ((i - ra) / len * spans) % 1, c = at(s, 0, 0), low = heightAt(c.x, c.z), room = Math.max(0, Math.min(10, s.y - low - 3)); deep[i] = 1.5 + (free(c.x, c.z, s.y, s.hw * 0.6) ? room * Math.pow(Math.abs(2 * u - 1), 2.6) : 0); }
    if (way === 'tuff') for (let i = ra + 1; i <= rb; i++) deep[i] = Math.min(deep[i], deep[i - 1] + 1.6); if (way === 'tuff') for (let i = rb - 1; i >= ra; i--) deep[i] = Math.min(deep[i], deep[i + 1] + 1.6);
    const bay = way === 'tile' ? 8 : 24;
    for (let i = ra, k = 0; i < rb; i += bay, k++) {
      const e = Math.min(rb, i + bay), rows: V[][] = [], gap = way === 'tile' && k > 0 ? 0.3 : 0, row = (s: Sample, j: number) => { const w = W(s), D = deep[j] ?? 0; return (way === 'pipe' ? [[-w, 0.16], [-w - 0.12, -0.5], [-w * 0.94, -1.0], [w * 0.94, -1.0], [w + 0.12, -0.5], [w, 0.16]] : way === 'skin' ? [[-w, 0.16], [-w - 0.2, -0.3], [-w * 0.96, -0.85], [w * 0.96, -0.85], [w + 0.2, -0.3], [w, 0.16]] : way === 'tile' ? [[-w, 0.16], [-w - 0.5, -0.45], [-w * 0.84, -2.3], [-w * 0.34, -3.3], [w * 0.34, -3.3], [w * 0.84, -2.3], [w + 0.5, -0.45], [w, 0.16]] : [[-w, 0.16], [-w - 0.3, -0.3], [-w - 0.3, -0.95], [-w + 0.1, -1.1], [-w + 0.1, -D], [w - 0.1, -D], [w - 0.1, -1.1], [w + 0.3, -0.95], [w + 0.3, -0.3], [w, 0.16]]).map(([l, y]) => at(s, l, y)); };
      for (let j = i; j < e; j += way === 'tile' ? 4 : fine ? 2 : 4) { const r = row(S[j], j); if (gap && j === i) r.forEach(p => shift(p, S[j], gap)); rows.push(r); } rows.push(row(S[e], e));
      const tone = way === 'pipe' ? RED2 : way === 'skin' ? MUD2 : way === 'tile' ? (k % 6 === 3 ? BLUE : k % 2 ? TILE : TILE2) : TUFF; b.sheet(rows, tone, { edge: j => (j === 1 || j === rows[0].length - 2 ? 0.7 : 0.2), sky: j => (j < 2 || j > rows[0].length - 3 ? 0.9 : 0.4), shade: (r, j) => 0.84 + 0.28 * valueNoise(r * 0.8 + seed + k, j * 0.7) });
      if (gap) { const s = S[i], ring = row(s, i).map(p => p.lerp(at(s, 0, -1.2), 0.035)); b.sheet([ring, ring.map(p => shift(p.clone(), s, gap))], k % 5 === 2 ? GLOW : CAST, { sky: () => 0.5 }); }
    }
    const step = way === 'pipe' ? 10 : 6;
    if (way !== 'tuff' && way !== 'tile') for (let i = ra + 1, k = 0; i < rb - 1; i += step, k++) {
      const s = S[i], n = S[Math.min(rb - 1, i + step)], w = W(s), wn = W(n);
      if (way === 'pipe') {
        for (const [l, r, mat] of [[-0.66, 1.05, RED], [-0.26, 0.66, LEAD], [0.16, 0.95, TAR], [0.62, 0.8, RED2]] as const) { const a = at(s, l * w, -1.35 - r), c = at(n, l * wn, -1.35 - r); b.rod(a, c, r, r, mat, round, 0.6); if (k % 2) { const d = c.clone().sub(a).normalize(); b.rod(a.clone().addScaledVector(d, -0.18), a.clone().addScaledVector(d, 0.18), r * 1.3, r * 1.3, IRON, round); } }
        const F = [at(s, -w, -0.8), at(s, -w * 0.86, -3.7), at(s, w * 0.86, -3.7), at(s, w, -0.8)]; for (let j = 0; j < 3; j++) b.rod(F[j], F[j + 1], 0.34, 0.34, IRON, 6); if (fine) for (const l of [-0.45, 0, 0.42]) b.rod(at(s, l * w, -1.0), at(s, l * w, -3.7), 0.14, 0.14, IRON, 5); if (k % 4 === 1) for (const q of [-1, 1]) b.rod(at(s, q * w * 0.97, -1.5), at(s, q * w * 0.97, -1.0), 0.3, 0.3, SODIUM, 6);
      } else {
        const span = (i2: number) => (2.9 + 3.6 * Math.sin(Math.PI * Math.min(1, Math.max(0, (i2 - ra) / len * spans % 1)))) * (0.8 + 0.2 * h1(no, 3)), J = 10, hoop = (t: Sample, D: number, k2 = 1) => Array.from({ length: J + 1 }, (_, j) => at(t, W(t) * 0.97 * Math.cos(Math.PI * j / J), -0.85 - D * k2 * Math.sin(Math.PI * j / J))), D = span(i), Dn = span(Math.min(rb - 1, i + step)), A = hoop(s, D), B = hoop(n, Dn); for (let j = 0; j < J; j++) b.rod(A[j], A[j + 1], 0.3, 0.3, HOOP, fine ? 7 : 5);
        for (const j of [2, 5, 8]) b.rod(A[j], B[j], 0.18, 0.18, HOOP, 5); const from = k % 3 === 0 ? 1 : k % 3 === 1 ? 5 : 3, M = hoop(s, (D + Dn) / 2, 0.9).map((p, j) => p.lerp(hoop(n, (D + Dn) / 2, 0.9)[j], 0.5)), cut = (r: V[]) => r.slice(from, from + 5); if (h1(k, seed) > 0.16) b.sheet([cut(A), cut(M).map(p => { p.y -= 0.5; return p; }), cut(B)], h1(k, seed + 1) > 0.8 ? SKIN : SKIN2, { sky: () => 0.6, edge: () => 0.3, shade: () => 0.82 + 0.26 * h1(k, seed + 4) }); if (k % 5 === 2) for (const q of [-1, 1]) b.rod(at(s, q * w * 0.98, -1.7), at(s, q * w * 0.98, -1.05), 0.3, 0.2, GAS, 6);
      }
    }
    for (let k = 1; k < spans; k++) {
      const i = pier(k); if (i <= ra + 3 || i >= rb - 3) continue; const s = S[i], c = at(s, 0, 0), low = heightAt(c.x, c.z); if (s.y - low < 7 || !free(c.x, c.z, s.y, s.hw * 0.46)) continue; const foot = low - s.y - s.ramp - 4, mid = foot * 0.5 - 2;
      if (way === 'pipe') for (const q of [-1, 1]) { b.rod(at(s, q * s.hw * 0.78, foot), at(s, q * s.hw * 0.5, -3.7), 1.15, 0.85, RED, round); b.rod(at(s, q * s.hw * 0.78, foot - 1), at(s, q * s.hw * 0.765, foot + 5), 2.4, 2.0, CONC, 8); for (const t of [0.35, 0.7]) { const p = at(s, q * s.hw * (0.78 - 0.28 * t), foot + (-3.7 - foot) * t), o = p.clone(); o.y += 0.4; b.rod(p, o, 1.5, 1.5, IRON, round); } b.rod(at(s, q * s.hw * 0.72, foot + 5), at(s, -q * s.hw * 0.56, -6), 0.26, 0.26, IRON, 5); }
      else if (way === 'skin') { for (const [l, t] of [[-0.42, -3], [0.42, -3], [-0.42, 3], [0.42, 3], [0, 0]] as const) b.rod(shift(at(s, l * s.hw * 1.3, foot), s, t * 1.5), shift(at(s, l * s.hw * 0.5, -5.6), s, t * 0.4), 0.72, 0.5, HOOP, fine ? 8 : 6); b.rod(at(s, 0, foot), at(s, 0, foot + 5.6), s.hw * 0.62, s.hw * 0.3, MUD, 14, 0.7); b.rod(at(s, 0, mid - 0.6), at(s, 0, mid + 0.6), s.hw * 0.34, s.hw * 0.32, SKIN2, 12); }
      else if (way === 'tile') { const R = s.hw * 0.3, n = Math.max(2, Math.round(-foot / 4.2)); for (let j = 0; j < n; j++) { const a = foot + (-3.1 - foot) * j / n, e = foot + (-3.1 - foot) * (j + 0.95) / n, t = j / n; b.rod(at(s, 0, a), at(s, 0, e), R * (1.25 - 0.5 * t), R * (1.2 - 0.5 * t), j % 5 === 3 ? BLUE : j % 2 ? TILE2 : SOOT, fine ? 14 : 8); } b.rod(at(s, 0, -4.6), at(s, 0, -3.0), R * 0.8, s.hw * 0.56, CAST, fine ? 14 : 8); }
      else for (const q of [-0.62, 0, 0.62]) { const n = Math.max(1, Math.round((-deep[i] - foot) / 5.5)); for (let j = 0; j < n; j++) { const a = foot + (-deep[i] + 0.3 - foot) * j / n, e = foot + (-deep[i] + 0.3 - foot) * (j + 1) / n; b.rod(at(s, q * s.hw, a), at(s, q * s.hw, e), s.hw * 0.27 * (1.2 - 0.2 * j / n), s.hw * 0.26 * (1.2 - 0.2 * j / n), [TUFF, TUFF2, PALE, RUST][Math.floor(h1(j, seed + k) * 4)], 6, 0.6); } }
    }
    flush(); border(ra, rb, (i, sd, e, y) => at(S[i], sd * (S[i].hw + 0.42 + e), y + 0.1), (i, sd) => !joined(td, S, S[i], sd), out, way, fine, seed);
  }
  return out;
}

/** another road joins on this side: nothing may stand there */
const joined = (td: TrackData, S: Sample[], s: Sample, sd: number) => { const x = s.x + s.rx * sd * (s.hw + 1.2), z = s.z + s.rz * sd * (s.hw + 1.2), y = s.y + s.ramp; return td.paths.some(p => p.samples !== S && p.samples.some(q => Math.abs(q.x - x) < 70 && Math.abs(q.z - z) < 70 && Math.abs(q.y - y) < 12 && Math.hypot(q.x - x, q.z - z) < q.hw + 4)); };

type At = (i: number, sd: number, e: number, y: number) => V;
/** what lines the road, about a metre high */
function border(a: number, b: number, at: At, open: (i: number, sd: number) => boolean, out: BridgeParts, way: Way, fine: boolean, seed: number) {
  for (const sd of [-1, 1]) { let from = -1; for (let i = a; i <= b + 1; i++) { const on = i <= b && open(i, sd); if (on && from < 0) from = i; if ((on && i - from < 110) || from < 0) continue; const to = on ? i : i - 1; if (to - from > 3) line(from, to, sd); from = on ? i : -1; } }
  function line(f: number, t: number, sd: number) {
    const w = new Body(), P = (g: number, e: number, y: number) => { const lo = Math.max(f, Math.min(t - 1, Math.floor(g))); return at(lo, sd, e, y).lerp(at(lo + 1, sd, e, y), g - lo); };
    /** a solid of one profile between two places, both ends closed */
    const bar = (g: number, L: number, prof: [number, number][], mat: Parameters<Body['sheet']>[1], k: number, crown: (j: number) => boolean) => { const ring = (q: number) => prof.map(([e, y]) => P(q, e, y)), n = prof.length, A = ring(g), B = ring(g + L); w.sheet([A, A.map((p, j) => p.clone().lerp(B[j], 0.5)), B], mat, { edge: j => (crown(j) ? 0.8 : 0.25), sky: j => (j ? 0.95 : 0.5), shade: () => 0.84 + 0.3 * h1(k, seed + 2) }); for (const r of [A, B]) { const h = Math.floor(n / 2); w.sheet([r.slice(0, h), r.slice(n - h).reverse()], mat, { sky: () => 0.7 }); } };
    if (way === 'pipe') for (let g = f + 0.2, k = 0; g < t - 0.6; k++) {
      const L = Math.min(t - g - 0.1, 2.3), a = P(g, 0.45, 0.86), c = P(g + L, 0.45, 0.86), d = c.clone().sub(a).normalize(); w.rod(a, c, 0.32, 0.32, k % 7 === 4 ? TAR : RED, fine ? 9 : 6); w.rod(P(g, 0.45, 0.32), P(g + L, 0.45, 0.32), 0.15, 0.15, LEAD, 6); w.rod(P(g, 0.45, -1.2), P(g, 0.45, 0.7), 0.17, 0.15, IRON, 6); w.rod(P(g, 0.45, -1.2), P(g, 0.45, 0.02), 0.44, 0.32, CONC, 7);
      if (k % 2) w.rod(a.clone().addScaledVector(d, -0.1), a.clone().addScaledVector(d, 0.1), 0.47, 0.47, IRON, fine ? 12 : 7); if (k % 8 === 3) w.rod(P(g + 0.5, 0.45, 1.16), P(g + 1.0, 0.45, 1.16), 0.13, 0.13, SODIUM, 6); g += L;
    } else if (way === 'skin') for (let g = f + 0.1, k = 0; g < t - 0.6; k++) {
      const L = Math.min(t - g - 0.06, 1.5 + 1.3 * h1(k, seed + sd)), H = 0.66 + 0.34 * h1(k, seed + 3), prof: [number, number][] = [[0, -1.2], [0.03, H * 0.5], [0.16, H * 0.9], [0.42, H], [0.72, H * 0.92], [0.92, H * 0.5], [0.98, -1.2]]; bar(g, L, prof, k % 3 ? MUD : MUD2, k, j => j > 1 && j < 5);
      if (h1(k, seed + 5) > 0.35) w.sheet([0.05, L * 0.5, L - 0.05].map(q => [P(g + q, 0.12, H * 0.86), P(g + q, 0.3, H + 0.05), P(g + q, 0.52, H + 0.06), P(g + q, 0.78, H * 0.86)]), SALT, { sky: () => 1 }); if (k % 6 === 2) { w.rod(P(g + 0.3, 0.5, 0.3), P(g + 0.36, 0.56, 2.1), 0.1, 0.07, HOOP, 6); w.rod(P(g + 0.36, 0.56, 1.72), P(g + 0.36, 0.56, 2.12), 0.17, 0.09, GAS, 7); } g += L + 0.06;
    } else if (way === 'tile') for (let g = f + 0.1, k = 0; g < t - 0.8; k++) {
      const L = Math.min(t - g - 0.1, 1.5), o = k % 2 ? 0.17 : 0, H = 1.06 + 0.1 * h1(k, seed + 3), prof: [number, number][] = [[o, -1.2], [o + 0.04, 0.2], [o + 0.24, H * 0.78], [o + 0.52, H], [o + 0.7, H * 0.98], [o + 0.44, H * 0.7], [o + 0.26, 0.2], [o + 0.24, -1.2]]; bar(Math.max(f, g - 0.12), Math.min(L + 0.24, t - g + 0.1), prof, k % 9 === 5 ? BLUE : h1(k, seed) > 0.8 ? SOOT : k % 2 ? TILE : TILE2, k, j => j > 2 && j < 5);
      if (k % 2) w.rod(P(g + 0.1, 0.36, -0.2), P(g + 0.1, 0.36, 0.5), 0.16, 0.14, CAST, 6); if (k % 11 === 4) w.rod(P(g - 0.02, 0.12, 0.1), P(g + 0.02, 0.34, H * 0.8), 0.07, 0.05, GLOW, 5); g += L;
    } else for (let g = f + 0.1, k = 0; g < t - 0.6; k++) {
      const L = Math.min(t - g - 0.08, 0.7 + 0.75 * h1(k, seed + sd)), H = 0.68 + 0.42 * h1(k, seed + 3), prof: [number, number][] = [[0, -1.2], [0.02, H - 0.1], [0.12, H], [0.78, H], [0.88, H - 0.1], [0.9, -1.2]]; bar(g, L, prof, [TUFF, TUFF2, PALE, TUFF, RUST][Math.floor(h1(k, seed + 7) * 5)], k, j => j > 0 && j < 5);
      if (h1(k, seed + 5) > 0.2) w.sheet([0.02, L * 0.5, L - 0.02].map((q, j) => [P(g + q, 0.06, H - 0.03), P(g + q, 0.2, H + 0.1), P(g + q, 0.45, H + (j === 1 ? 0.2 : 0.13)), P(g + q, 0.7, H + 0.1), P(g + q, 0.84, H - 0.03)]), ASH, { sky: () => 1 }); if (k % 13 === 6) { w.rod(P(g + 0.3, 0.45, H), P(g + 0.3, 0.45, H + 0.62), 0.2, 0.2, LIT, 4); w.rod(P(g + 0.3, 0.45, H + 0.6), P(g + 0.3, 0.45, H + 1.1), 0.42, 0.04, WOOD, 4); } g += L + 0.05;
    }
    if (w.size) out.solid.push(w.kit());
  }
}

/** the same border wherever other worlds have a rail of steel along the road */
export function emberEdges({ td, geometry }: Pick<BridgeInput, 'td' | 'geometry'>): BridgeParts {
  const out: BridgeParts = { solid: [], stone: [] }, onBridge = new Set<Sample>(), way = WAYS[td.def.id]; for (const [S, a, b] of bridgeRuns(td)) for (let i = a; i <= b; i++) onBridge.add(S[i]);
  for (const p of td.paths) { const S = p.samples; border(0, S.length - 1, (i, sd, e, y) => { const s = S[i], q = (sd > 0 ? s.wallR : s.wallL) + 0.12 + e; return v3(s.x + s.rx * sd * q, s.y + s.ramp - sd * s.hw * s.bank + y, s.z + s.rz * sd * q); }, (i, sd) => railed(S[i], sd) && !onBridge.has(S[i]) && !(S[i].roof > 0), out, way, geometry >= 2, 67 + p.id * 3.7); }
  return out;
}
