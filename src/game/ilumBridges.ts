// ===== Bridges and edges of the ice desert, one way of building per course (steps 2RA, 2RB, 2026-12-30) =====
// Both had the steel box and the rail of every other world. In the Kristallschlucht the people who listened to the ice laid slabs of slate over rows of standing blades: narrow
// fins with a gap for the wind between them, a string of crystal along the keel, and forked piers that hold the way like the prongs of a tuning fork. On the Prismen-Ring the way
// is a beam of light made solid: three chords of pale stone, bars of glass between them, tripods below. Along the road stand slit slabs with snow on them, or three-sided bars of
// glass in stone saddles. All shapes are our own. Looks only, the track builder says where one drives and falls.
import * as THREE from 'three/webgpu';
import { Body, bridgeRuns, m, type BridgeInput, type BridgeParts } from './desertBridges';
import { railed } from './desertDeck';
import { valueNoise } from './landRim';
import type { Sample } from './trackBuilder';

type V = THREE.Vector3;
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), h1 = (a: number, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const SLATE = m(0x5a606a, 0.74, 2), SLATE2 = m(0x4b4f57, 0.84, 2), HALL = m(0x686e78, 0.7, 2), SNOW = m(0xdfe6ec, 0.84, 6), SHARD = m(0xa8c2d4, 0.08, 0), GLOW = m(0x9ccbe8, 1, 4, 0);
const SPAR = m(0xc0bcb0, 0.82, 2), SPAR2 = m(0xa9a598, 0.84, 2), FRAME = m(0x555a60, 0.46, 1), GLASS = m(0xd3e4ed, 0.07, 0), WARM = m(0xffc27d, 1, 4, 0);

export function ilumBridges({ td, heightAt, clearLower, geometry }: BridgeInput): BridgeParts {
  const out: BridgeParts = { solid: [], stone: [] }, light = td.def.id === 'prism', fine = geometry >= 2; let no = 0;
  const at = (s: Sample, lat: number, y: number) => v3(s.x + s.rx * lat, s.y + s.ramp - Math.max(-s.hw, Math.min(s.hw, lat)) * s.bank + y, s.z + s.rz * lat);
  for (const [S, ra, rb] of bridgeRuns(td)) {
    const free = (x: number, z: number, y: number, r: number) => clearLower(x, z, y, r) && !td.paths.some(p => p.samples !== S && p.samples.some((q, k) => k % 2 === 0 && Math.abs(q.x - x) < 90 && Math.abs(q.z - z) < 90 && q.y < y + 3 && Math.hypot(q.x - x, q.z - z) < q.hw + r + 1.5));
    const seed = 37 + no++ * 5.3, bay = light ? 10 : 6, W = (s: Sample) => s.hw + 1.1; let b = new Body(); const flush = () => { if (b.size) out.solid.push(b.kit()); b = new Body(); };
    // ---- the deck: slabs with broken edges, or a flat keel of pale stone
    for (let i = ra; i < rb; i += 24) {
      const e = Math.min(rb, i + 24), rows: V[][] = [], row = (s: Sample) => { const w = W(s); return light ? [at(s, -w, 0.16), at(s, -w - 0.1, -0.7), at(s, -w * 0.82, -1.35), at(s, 0, -1.6), at(s, w * 0.82, -1.35), at(s, w + 0.1, -0.7), at(s, w, 0.16)] : [at(s, -w, 0.16), at(s, -w - 0.25, -0.35), at(s, -w, -1.25), at(s, -w * 0.5, -1.7), at(s, w * 0.5, -1.7), at(s, w, -1.25), at(s, w + 0.25, -0.35), at(s, w, 0.16)]; };
      for (let k = i; k < e; k += fine ? 2 : 4) rows.push(row(S[k])); rows.push(row(S[e]));
      b.sheet(rows, light ? SPAR2 : SLATE2, { edge: j => (j === 1 || j === (light ? 5 : 6) ? 0.7 : 0.2), sky: j => (j < 2 || j > 4 ? 0.9 : 0.35), shade: (r, j) => 0.84 + 0.28 * valueNoise(r * 0.8 + seed, j * 0.7) });
    }
    for (let i = ra + 2, k = 0; i < rb - 2; i += bay, k++) {
      const s = S[i], n = S[Math.min(rb - 1, i + bay)], w = W(s), wn = W(n);
      if (!light) {
        // a pair of blades hangs below every joint, long in the middle of a span, no two alike; between them the wind goes through
        const span = Math.sin(Math.PI * (i - ra) / Math.max(1, rb - ra)), D = 4.2 + 4.6 * (0.5 + 0.5 * Math.cos((i - ra) * 0.21)) * (0.45 + 0.55 * span) + 0.8 * h1(k, seed);
        for (const q of [-1, 1]) {
          const f = (lat: number, y: number, t: number) => { const p = at(s, q * lat, y); p.x += s.tx * t; p.z += s.tz * t; return p; }, blade = (t: number): V[] => [f(w * 0.98, -1.1, t), f(w * 0.78, -1.5 - D * 0.55, t), f(w * 0.34, -1.6 - D, t), f(w * 0.12, -1.6 - D * 1.08, t), f(w * 0.16, -1.7 - D * 0.62, t), f(w * 0.3, -1.7, t)];
          b.sheet([blade(-0.42), blade(0.42)], k % 3 ? SLATE : HALL, { closed: true, edge: j => (j === 2 || j === 3 ? 0.9 : 0.4), sky: j => (j < 2 ? 0.8 : 0.4) }); const a = blade(0.42), c = blade(-0.42), mid = (r: V[]) => [r[0].clone().lerp(r[5], 0.5), r[1].clone().lerp(r[4], 0.5), r[2].clone().lerp(r[3], 0.5)]; b.sheet([[a[0], a[1], a[2], a[3]], [a[5], mid(a)[1], a[4], a[3]]], SLATE, { sky: () => 0.6 }); b.sheet([[c[0], c[1], c[2], c[3]], [c[5], mid(c)[1], c[4], c[3]]], SLATE, { sky: () => 0.6 });
          b.rod(f(w * 0.32, -1.55 - D * 0.98, 0), (() => { const D2 = 4.2 + 4.6 * (0.5 + 0.5 * Math.cos((i + bay - ra) * 0.21)) * (0.45 + 0.55 * Math.sin(Math.PI * Math.min(1, (i + bay - ra) / Math.max(1, rb - ra)))) + 0.8 * h1(k + 1, seed); return at(n, q * wn * 0.32, -1.55 - D2 * 0.98); })(), 0.13, 0.13, k % 4 === 1 ? GLOW : SHARD, fine ? 6 : 4);
          if (fine && k % 2) { const p = f(w * 1.0, -0.9, 0); b.rod(p, p.clone().add(v3(0, -1.2 - 1.4 * h1(k, seed + q), 0)), 0.16, 0.02, SHARD, 5); }
        }
        b.rod(at(s, -w * 0.3, -2.2 - D * 0.5), at(s, w * 0.3, -2.2 - D * 0.5), 0.3, 0.3, SLATE2, 5);
      } else {
        // three chords and glass between them, one bar warm where light still runs
        const y = -6.6, a = [at(s, -w * 0.94, -0.9), at(s, w * 0.94, -0.9), at(s, 0, y)], c = [at(n, -wn * 0.94, -0.9), at(n, wn * 0.94, -0.9), at(n, 0, y)];
        for (let j = 0; j < 3; j++) { b.rod(a[j], c[j], j === 2 ? 0.95 : 0.6, j === 2 ? 0.95 : 0.6, j === 2 ? SPAR : SPAR2, 3); b.rod(a[j], a[(j + 1) % 3], 0.36, 0.36, FRAME, fine ? 6 : 4); }
        for (const j of [0, 1]) { const p = k % 2 ? a[2] : a[j], q = k % 2 ? c[j] : c[2]; b.rod(p.clone().lerp(q, 0.05), p.clone().lerp(q, 0.95), 0.44, 0.44, GLASS, 3); for (const t of [0.05, 0.95]) b.rod(p.clone().lerp(q, t - 0.025), p.clone().lerp(q, t + 0.025), 0.62, 0.62, FRAME, 6); if (k % 5 === 2 && j === 0) b.rod(p.clone().lerp(q, 0.12), p.clone().lerp(q, 0.88), 0.12, 0.12, WARM, 5); }
        if (fine) for (const q of [-1, 1]) for (let e = 0; e < 3; e++) { const p = at(s, q * w * (0.98 - e * 0.12), -1.2); p.x += s.tx * e * 2.6; p.z += s.tz * e * 2.6; b.rod(p, p.clone().add(v3(0, -0.7 - 1.5 * h1(k * 3 + e, seed + q), 0)), 0.13, 0.02, GLASS, 5); }
      }
      if (k % 7 === 6) flush();
    }
    // ---- what holds it: two prongs that open towards the way, or a tripod with a stone in its foot
    const spans = Math.max(1, Math.round((rb - ra) / 24)); for (let k = 0; k <= spans; k++) {
      const i = Math.round(ra + (rb - ra) * k / spans); if (i <= ra + 3 || i >= rb - 3) continue; const s = S[i], c = at(s, 0, 0), low = heightAt(c.x, c.z); if (s.y - low < 7 || !free(c.x, c.z, s.y, s.hw * 0.42)) continue; const foot = low - s.y - s.ramp - 4, mid = foot * 0.55 - 3;
      if (!light) for (const q of [-1, 1]) { const line = [at(s, q * 1.6, foot), at(s, q * 1.9, mid), at(s, q * s.hw * 0.38, mid * 0.55 - 3), at(s, q * s.hw * 0.62, -1.5)]; for (let j = 0; j < 3; j++) b.rod(line[j], line[j + 1], [2.5, 2.1, 1.6][j], [2.1, 1.6, 1.0][j], j % 2 ? HALL : SLATE, fine ? 8 : 6); b.rod(line[1].clone().add(v3(0, 0.6, 0)), line[2].clone().add(v3(0, 0.6, 0)), 0.16, 0.16, GLOW, 5); }
      else { for (const [lat, t] of [[-0.5, -4], [0.5, -4], [0, 6]] as const) { const p = at(s, lat * s.hw * 1.1, foot); p.x += s.tx * t * 1.4; p.z += s.tz * t * 1.4; const e = at(s, lat * s.hw * 0.2, -6.9); e.x += s.tx * t * 0.16; e.z += s.tz * t * 0.16; b.rod(p, e, 1.25, 0.72, SPAR, fine ? 8 : 6); b.rod(p, p.clone().lerp(e, 0.1), 2.1, 1.6, SPAR2, 6); } b.rod(at(s, 0, -7.4), at(s, 0, -6.2), 2.0, 2.0, FRAME, fine ? 14 : 8); }
      if (light) b.rod(at(s, 0, foot), at(s, 0, foot + 3.6), s.hw * 0.4, s.hw * 0.26, SPAR2, 7, 0.4);
    }
    flush(); border(ra, rb, (i, sd, e, y) => at(S[i], sd * (S[i].hw + 0.42 + e), y + 0.1), (i, sd) => !joined(td, S, S[i], sd), out, light, fine, seed);
  }
  return out;
}

/** another road joins on this side: nothing may stand there */
const joined = (td: BridgeInput['td'], S: Sample[], s: Sample, sd: number) => { const x = s.x + s.rx * sd * (s.hw + 1.2), z = s.z + s.rz * sd * (s.hw + 1.2), y = s.y + s.ramp; return td.paths.some(p => p.samples !== S && p.samples.some(q => Math.abs(q.x - x) < 70 && Math.abs(q.z - z) < 70 && Math.abs(q.y - y) < 12 && Math.hypot(q.x - x, q.z - z) < q.hw + 4)); };

type At = (i: number, sd: number, e: number, y: number) => V;
/** What lines the road: slabs of slate on edge with a slit between two of them, or bars of glass lying in stone saddles. Both carry snow. */
function border(a: number, b: number, at: At, open: (i: number, sd: number) => boolean, out: BridgeParts, light: boolean, fine: boolean, seed: number) {
  for (const sd of [-1, 1]) { let from = -1; for (let i = a; i <= b + 1; i++) { const on = i <= b && open(i, sd); if (on && from < 0) from = i; if ((on && i - from < 110) || from < 0) continue; const to = on ? i : i - 1; if (to - from > 3) line(from, to, sd); from = on ? i : -1; } }
  function line(f: number, t: number, sd: number) {
    const w = new Body(), P = (g: number, e: number, y: number) => { const lo = Math.max(f, Math.min(t - 1, Math.floor(g))); return at(lo, sd, e, y).lerp(at(lo + 1, sd, e, y), g - lo); };
    if (!light) for (let g = f + 0.1, k = 0; g < t - 0.6; k++) {
      const L = Math.min(t - g - 0.1, 0.62 + 0.5 * h1(k, seed + sd)), H = 0.72 + 0.36 * h1(k, seed + 3), lean = 0.16 * (h1(k, seed + 7) - 0.5), prof: [number, number][] = [[0, -1.2], [0.04 + lean, H * 0.7], [0.12 + lean, H], [0.5 + lean, H + 0.06], [0.62 + lean, H * 0.8], [0.66, -1.3]], ring = (q: number) => prof.map(([e, y]) => P(q, e, y));
      w.sheet([ring(g), ring(g + 0.04).map((p, j) => p.lerp(ring(g + 0.3)[j], 0.05)), ring(g + L)], k % 4 ? SLATE : HALL, { edge: j => (j === 2 || j === 3 ? 0.85 : 0.25), sky: j => (j ? 0.95 : 0.5), shade: () => 0.86 + 0.26 * h1(k, seed + 2) }); for (const q of [g, g + L]) { const r = ring(q); w.sheet([[r[0], r[1], r[2]], [r[5], r[4], r[3]]], SLATE2, { sky: () => 0.7 }); }
      if (h1(k, seed + 5) > 0.24) w.sheet([0.02, L * 0.5, L - 0.02].map(q => [P(g + q, 0.06 + lean, H - 0.02), P(g + q, 0.16 + lean, H + 0.12), P(g + q, 0.36 + lean, H + 0.18), P(g + q, 0.56 + lean, H + 0.1), P(g + q, 0.6 + lean, H - 0.02)]), SNOW, { sky: () => 1 });
      if (k % 9 === 4) w.rod(P(g + L + 0.02, 0.32, 0.1), P(g + L + 0.12, 0.32, H * 0.9), 0.1, 0.04, GLOW, 5); g += L + 0.14 + 0.1 * h1(k, seed + 9);
    } else for (let g = f + 0.2, k = 0; g < t - 1; k++) {
      const L = Math.min(t - g - 0.2, 2.3 + 1.6 * h1(k, seed + sd)), gone = h1(k, seed + 4) > 0.9, saddle = (q: number) => { const c = [P(q - 0.16, 0.02, -1.2), P(q - 0.16, 0.1, 0.44), P(q - 0.16, 0.9, 0.44), P(q - 0.16, 1.0, -1.2)], d = [P(q + 0.16, 0.02, -1.2), P(q + 0.16, 0.1, 0.44), P(q + 0.16, 0.9, 0.44), P(q + 0.16, 1.0, -1.2)]; w.sheet([c, d], SPAR2, { edge: () => 0.6, sky: j => (j === 0 || j === 3 ? 0.6 : 1) }); w.sheet([[c[0], c[1]], [c[3], c[2]]], SPAR, { sky: () => 0.7 }); w.sheet([[d[0], d[1]], [d[3], d[2]]], SPAR, { sky: () => 0.7 }); };
      saddle(g); if (!gone) { const a = P(g, 0.5, 0.74), c = P(g + L, 0.5, 0.74), n = 4, pts = Array.from({ length: n + 1 }, (_, j) => a.clone().lerp(c, j / n)); for (let j = 0; j < n; j++) w.rod(pts[j], pts[j + 1], 0.42, 0.42, GLASS, 3); w.rod(a.clone().lerp(c, 0.06), a.clone().lerp(c, 0.94), 0.07, 0.07, k % 4 === 1 ? WARM : GLOW, 4); if (h1(k, seed + 6) > 0.3) w.sheet([0.08, 0.5, 0.92].map(q => { const p = P(g + L * q, 0.5, 1.08), o = P(g + L * q, 0.24, 0.98), i = P(g + L * q, 0.78, 0.98); return [o, p.clone().lerp(o, 0.4).add(v3(0, 0.1, 0)), p.clone().add(v3(0, 0.16, 0)), p.clone().lerp(i, 0.4).add(v3(0, 0.1, 0)), i]; }), SNOW, { sky: () => 1 }); }
      if (fine && gone) w.rod(P(g + 0.6, 0.9, 0.05), P(g + 1.9, 0.5, 0.2), 0.36, 0.3, GLASS, 3); g += L;
    }
    if (w.size) out.solid.push(w.kit());
  }
}

/** the same border wherever other worlds have a rail of steel along the road */
export function ilumEdges({ td, geometry }: Pick<BridgeInput, 'td' | 'geometry'>): BridgeParts {
  const out: BridgeParts = { solid: [], stone: [] }, onBridge = new Set<Sample>(), light = td.def.id === 'prism'; for (const [S, a, b] of bridgeRuns(td)) for (let i = a; i <= b; i++) onBridge.add(S[i]);
  for (const p of td.paths) { const S = p.samples; border(0, S.length - 1, (i, sd, e, y) => { const s = S[i], q = (sd > 0 ? s.wallR : s.wallL) + 0.12 + e; return v3(s.x + s.rx * sd * q, s.y + s.ramp - sd * s.hw * s.bank + y, s.z + s.rz * sd * q); }, (i, sd) => railed(S[i], sd) && !onBridge.has(S[i]) && !(S[i].roof > 0), out, light, geometry >= 2, 61 + p.id * 3.7); }
  return out;
}
