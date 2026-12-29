// ===== Bridges of the Dschungelfluss-Sprint (step 2OA, 2026-12-29) =====
// The river people led water over valleys long before anybody raced here, and the road runs on what is left of it: round arches of cut limestone on heavy piers,
// a gutter of stone along either edge, bands of darker blocks around every arch. Roots have climbed the piers and hold them together, lanterns stand on the walls.
// Look only: where the road runs, how wide it is and where one falls off is the business of the track builder.
import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Body, bridgeRuns, LAMP, m, type BridgeInput, type BridgeParts } from './desertBridges';
import { railed } from './desertDeck';
import { valueNoise } from './landRim';
import type { Sample } from './trackBuilder';

const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), h1 = (a: number, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
type V = THREE.Vector3;
const BLOCK = m(0xa39a83, 0.92, 2), BLOCK2 = m(0x7d7562, 0.93, 2), ROOT = m(0x5f4b38, 0.88, 0), ROOT2 = m(0x7c6850, 0.9, 0), BRONZE = m(0x7d6238, 0.45, 1), MOSS = m(0x55622d, 0.97, 6);

/** One ninth of the arch that comes down in the race (setPieces.ts): two wedge stones with an open joint between them, their edges worn round, no two alike.
 *  Inside of the round the physics knows: it never reaches further in than the arch of the other worlds. */
export function wedgeStones(k: number, segs: number, R: number, tube: number, seed: number, fine: boolean): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [], step = Math.PI / segs, Q = fine ? 7 : 4;
  for (let j = 0; j < 2; j++) {
    const id = k * 2 + j, a0 = (k + j / 2) * step + 0.0018, a1 = (k + (j + 1) / 2) * step - 0.0018, inner = R - tube * (0.93 + 0.05 * h1(id, seed)), outer = R + tube * (0.74 + 0.34 * h1(id, seed + 1)), deep = tube * (1.16 + 0.2 * h1(id, seed + 2)), off = 0.34 * (h1(id, seed + 3) - 0.5), g = new THREE.BoxGeometry(2, 2, 2, Q, Q, Q), p = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), worn = (a: number, b: number) => 1 - 0.035 * Math.max(0, (Math.abs(a) + Math.abs(b) - 1.45) / 0.55) ** 2, u = x * worn(y, z), v = y * worn(x, z), w = z * worn(x, y), n = 0.3 * (valueNoise(x * 1.7 + id * 3.1, y * 1.9 + z * 2.3 + seed) - 0.5) * (y > -0.95 ? 1 : 0.4), a = (a0 + a1) / 2 + u * (a1 - a0) / 2, r = (inner + outer) / 2 + v * (outer - inner) / 2 + (y > 0 ? n : 0);
      p.setXYZ(i, Math.cos(a) * r, Math.sin(a) * r * 1.18, w * deep + off + (Math.abs(z) > 0.95 ? n : 0)); uv.setXY(i, uv.getX(i) * 1.7 + id * 0.37, uv.getY(i) * 1.7 + id * 0.61);
    }
    parts.push(g);
  }
  const g = mergeGeometries(parts)!; parts.forEach(q => q.dispose()); g.computeVertexNormals(); return g;
}

export function riverBridges({ td, heightAt, clearLower, geometry }: BridgeInput): BridgeParts {
  const out: BridgeParts = { solid: [], stone: [] }, fine = geometry >= 2;
  const at = (s: Sample, lat: number, y: number) => v3(s.x + s.rx * lat, s.y + s.ramp - Math.max(-s.hw, Math.min(s.hw, lat)) * s.bank + y, s.z + s.rz * lat);
  let no = 0;
  for (const [S, ra, rb] of bridgeRuns(td)) {
    const free = (x: number, z: number, y: number, r: number) => clearLower(x, z, y, r) && !td.paths.some(p => p.samples !== S && p.samples.some((q, k) => k % 2 === 0 && Math.abs(q.x - x) < 90 && Math.abs(q.z - z) < 90 && q.y < y + 3 && Math.hypot(q.x - x, q.z - z) < q.hw + r + 1.5));
    /** another road joins on this side: no wall there */
    const near = new Map<number, boolean>(), tight = (i: number, sd: number) => { const k = i * 2 + (sd > 0 ? 1 : 0); let v = near.get(k); if (v === undefined) { const s = S[i], x = s.x + s.rx * sd * (s.hw + 1.4), z = s.z + s.rz * sd * (s.hw + 1.4), y = s.y + s.ramp; v = td.paths.some(p => p.samples !== S && p.samples.some(q => Math.abs(q.x - x) < 70 && Math.abs(q.z - z) < 70 && Math.abs(q.y - y) < 12 && Math.hypot(q.x - x, q.z - z) < q.hw + 2.8)); near.set(k, v); } return v; };
    // piers stand where the ground below is free; an arch springs from each to the next
    const seed = 47 + no++ * 5.9, SPAN = 15, piers: number[] = [ra]; for (let i = ra + SPAN; i < rb - SPAN * 0.6; i++) { if (i - piers[piers.length - 1] < SPAN) continue; const s = S[i], p = at(s, 0, 0); if (heightAt(p.x, p.z) < s.y - 7 && free(p.x, p.z, s.y, s.hw * 0.5)) piers.push(i); } piers.push(rb);
    const place = (i: number) => { let k = 0; while (k < piers.length - 2 && i > piers[k + 1]) k++; const a = piers[k], b = piers[k + 1]; return { t: Math.max(0, Math.min(1, (i - a) / Math.max(1, b - a))), wide: (b - a) * 2 }; };
    /** thickness of the bridge: a half round between two piers, never deeper than eleven metres */
    const deep = (i: number) => { const { t, wide } = place(i), rise = Math.min(9.4, wide * 0.3); return 1.9 + rise * (1 - Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2))); };
    const PART = 140; for (let from = ra; from < rb; from += PART) {
      const to = Math.min(rb, from + PART), b = new Body(), list: number[] = []; for (let i = from; i < to; i += 1) list.push(i); list.push(to); const w = (i: number, sd: number) => S[i].hw + (tight(i, sd) ? -0.4 : 0.55);
      const cut = (i: number): V[] => { const s = S[i], d = deep(i), side = (sd: number): [number, number][] => { const e = w(i, sd), open = tight(i, sd), g = 0.1 * (h1(Math.floor(i / 2), sd + seed) - 0.5); return open ? [[sd * e, -0.35], [sd * (e + 0.05), -0.45], [sd * (e + 0.05), -0.9], [sd * (e - 0.5), -d]] : [[sd * e, 1.0 + g], [sd * (e + 1.25 + g), 1.06 + g], [sd * (e + 1.35 + g), -0.7], [sd * (e + 0.95), -d]]; }; return [...side(-1), [-s.hw * 0.4, -d - 0.12], [s.hw * 0.4, -d - 0.12], ...side(1).reverse()].map(([l, y]) => at(s, l as number, y as number)); };
      b.sheet(list.map(cut), BLOCK, { edge: j => j === 1 || j === 2 || j === 7 || j === 8 ? 0.6 : 0.12, sky: j => (j > 3 && j < 6 ? 0.42 : 0.86), shade: (i, j) => 0.82 + 0.26 * h1(Math.floor((i + (j % 2) * 1.5) / 2) + j * 13.7, seed) });
      // the ring of darker blocks under the edge of each arch, and the coping of the gutter
      for (const sd of [-1, 1]) {
        let ring: V[] = [], cope: V[] = []; const flush = () => { if (ring.length > 2) b.bar(ring, 0.95, 0.9, BLOCK2, undefined, 0.5); if (cope.length > 2) b.bar(cope, 1.6, 0.26, BLOCK2, undefined, 0.6); ring = []; cope = []; };
        for (const i of list) { if (tight(i, sd)) { flush(); continue; } const e = w(i, sd); ring.push(at(S[i], sd * (e + 1.05), -deep(i) + 0.32)); cope.push(at(S[i], sd * (e + 0.68), 1.12)); } flush();
        for (let i = Math.ceil((from - ra) / 11) * 11 + ra; i < to; i += 11) { if (tight(i, sd)) continue; const e = w(i, sd) + 0.68, p = at(S[i], sd * e, 1.2); b.rod(p, p.clone().add(v3(0, 1.7, 0)), 0.09, 0.07, BRONZE, 8, 0.8); b.rod(p.clone().add(v3(0, 1.62, 0)), p.clone().add(v3(0, 2.2, 0)), 0.24, 0.15, LAMP, 10, 1); b.rod(p.clone().add(v3(0, 2.2, 0)), p.clone().add(v3(0, 2.42, 0)), 0.32, 0.05, BRONZE, 10, 0.8); }
        for (let i = from; i < to; i += 3) { if (tight(i, sd) || h1(i * 1.3, sd + 5) < 0.62) continue; const e = w(i, sd) + 0.7, p = at(S[i], sd * e, 1.2), q = at(S[Math.min(rb, i + 2)], sd * (e + 0.2), 1.22); b.bar([p, p.clone().lerp(q, 0.5).add(v3(0, 0.16, 0)), q], 1.1, 0.3, MOSS, undefined, 0); }
      }
      if (fine) for (let i = Math.ceil((from - ra) / 5) * 5 + ra; i < to; i += 5) { const s = S[i], d = deep(i) + 0.18, e = Math.min(w(i, -1), w(i, 1)); b.bar(Array.from({ length: 7 }, (_, k) => at(s, (-1 + k / 3) * (e - 0.3), -d)), 0.7, 0.34, BLOCK2, v3(s.tx, 0, s.tz), 0.4); }
      for (const i of piers) {
        if (i < from || i >= to || i === ra || i === rb) continue; const s = S[i], top = -deep(i) + 1.0, W = Math.min(w(i, -1), w(i, 1)) + 0.6, c = at(s, 0, top), low = Math.min(...[-W, 0, W].map(l => { const p = at(s, l, 0); return heightAt(p.x, p.z); })) - 3, H = c.y - low; if (H < 2) continue;
        // the pier: a wall across the road that steps out twice on its way down, with a wedge against the stream
        const R = Math.max(4, Math.min(26, Math.round(H / (fine ? 1.6 : 4)))), rows: V[][] = []; for (let r = 0; r <= R; r++) { const t = r / R, y = -H * t, step = 1 + 0.16 * Math.floor(t * 2.99) + 0.5 * t ** 3, a = W * (0.96 + 0.05 * Math.floor(t * 2.99)), g = 3.1 * step; rows.push(([[-a - g * 0.9, 0], [-a, -g], [-a * 0.33, -g], [a * 0.33, -g], [a, -g], [a + g * 0.9, 0], [a, g], [a * 0.33, g], [-a * 0.33, g], [-a, g]] as const).map(([l, z], k) => { const j = 0.16 * (h1(r * 3.1 + k, seed) - 0.5); return v3(c.x + s.rx * l + s.tx * (z + j), c.y + y, c.z + s.rz * l + s.tz * (z + j)); })); }
        b.sheet(rows, BLOCK, { closed: true, edge: () => 0.3, sky: () => 0.8, shade: (r, k) => 0.8 + 0.28 * h1(r * 1.7 + k * 5.3, seed + i) });
        for (let n = 0; n < (fine ? 9 : 4); n++) { // roots
          const sd = n % 2 ? 1 : -1, l0 = sd * W * (0.45 + 0.6 * h1(n, i)), z0 = (h1(n, i + 3) > 0.5 ? 1 : -1) * 3.3, line: V[] = []; for (let k = 0; k <= 12; k++) { const t = k / 12, l = l0 + sd * 2.6 * t ** 2 + 1.6 * (valueNoise(n * 5.1 + t * 4, seed) - 0.5), z = z0 * (1 + 0.2 * Math.floor(t * 2.99) + 0.7 * t ** 3) + 1.3 * (valueNoise(t * 4 + 9, n * 3.3 + seed) - 0.5); line.push(v3(c.x + s.rx * l + s.tx * z, c.y + 0.4 - (H - 1) * t, c.z + s.rz * l + s.tz * z)); }
          const r = 0.34 + 0.4 * h1(n, i + 7); b.bar(line, r * 1.7, r * 1.7, n % 3 ? ROOT : ROOT2, undefined, 0.2);
        }
      }
      if (b.size) out.solid.push(b.kit());
    }
  }
  return out;
}

/** The edge of the road where other worlds have a rail of steel: a low wall of dry stone, laid by hand and grown over, with a root along it here and there and a
 *  lantern every twenty metres. It stands where the rail stood, never nearer to the road, and not on a bridge: there the gutter is the edge. */
export function riverEdges({ td, geometry }: Pick<BridgeInput, 'td' | 'geometry'>): BridgeParts {
  const out: BridgeParts = { solid: [], stone: [] }, fine = geometry >= 2, onBridge = new Set<Sample>(); for (const [S, a, b] of bridgeRuns(td)) for (let i = a; i <= b; i++) onBridge.add(S[i]);
  for (const path of td.paths) for (const sd of [-1, 1]) {
    const S = path.samples, n = S.length, on = (i: number) => i >= 0 && i < n && railed(S[i], sd) && !onBridge.has(S[i]) && !(S[i].roof > 0); const at = (i: number, e: number, y: number) => { const s = S[i], w = (sd > 0 ? s.wallR : s.wallL) + 0.12 + e; return v3(s.x + s.rx * sd * w, s.y + s.ramp - sd * s.hw * s.bank + y, s.z + s.rz * sd * w); };
    for (let a = 0; a < n; a++) {
      if (!on(a)) continue; let e = a; while (on(e + 1) && e - a < 140) e++; if (e - a < 4) { a = e; continue; } const b = new Body(), list = Array.from({ length: e - a + 1 }, (_, k) => a + k), seed = a * 0.37 + path.id * 5 + sd;
      // two rough courses and a coping; the ends run down into the ground
      const high = (i: number) => (0.86 + 0.3 * (h1(Math.floor(i / 2), seed) - 0.5)) * Math.min(1, (Math.min(i - a, e - i) + 1) / 5);
      b.sheet(list.map(i => { const h = high(i), g = 0.12 * (h1(i, seed + 2) - 0.5); return [at(i, 0.05 + g, -0.9), at(i, 0.12 + g, h * 0.55), at(i, 0.2, h), at(i, 0.62, h + 0.07), at(i, 1.04, h), at(i, 1.16 - g, h * 0.5), at(i, 1.3 - g, -1.8)]; }), BLOCK, { edge: j => (j === 2 || j === 4 ? 0.7 : 0.25), sky: () => 0.88, shade: (i, j) => 0.76 + 0.34 * h1(Math.floor((i + (j % 2)) / 1.6) + j * 9.1, seed) });
      if (fine) for (let i = a + 3; i < e - 3; i += 2) { const k = h1(i * 1.9, seed + 4); if (k < 0.34) { const q = at(i, 0.62, high(i) + 0.1), r = at(i + 1, 0.55 + 0.3 * k, high(i + 1) + 0.12); b.bar([q, q.clone().lerp(r, 0.5).add(v3(0, 0.12, 0)), r], 0.95, 0.24, MOSS, undefined, 0); } if (k > 0.86) { const line = Array.from({ length: 9 }, (_, t) => { const j = Math.min(e, i + Math.round(t * 1.5)); return at(j, 0.1 + 1.0 * valueNoise(t * 0.7 + i, seed), Math.max(-0.2, high(j) * (t % 4 < 2 ? 1.12 : 0.6))); }); b.bar(line, 0.26, 0.26, k > 0.93 ? ROOT : ROOT2, undefined, 0.2); } }
      for (let i = a + 6; i < e - 4; i += 11) { const p = at(i, 0.62, high(i)); b.rod(p, p.clone().add(v3(0, 1.5, 0)), 0.09, 0.07, ROOT2, 8, 0.8); b.rod(p.clone().add(v3(0, 1.44, 0)), p.clone().add(v3(0, 1.98, 0)), 0.22, 0.14, LAMP, 10, 1); b.rod(p.clone().add(v3(0, 1.98, 0)), p.clone().add(v3(0, 2.18, 0)), 0.3, 0.05, BRONZE, 10, 0.8); }
      if (b.size) out.solid.push(b.kit()); a = e;
    }
  }
  return out;
}
