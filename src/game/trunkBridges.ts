// ===== Bridges and edges of the Kronendach-Ring (step 2OB, 2026-12-29) =====
// Nobody cuts stone here. The road lies on whole trunks: two of them carry its edges, five lie side by side under the deck, bound with copper, on trestles of
// slanting stems. Where other worlds have a rail of steel, felled stems lie along the road, held by pegs, with a drop of burning resin on every fifth.
// Look only: where the road runs, how wide it is and where one falls off is the business of the track builder.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { Body, bridgeRuns, LAMP, m, type BridgeInput, type BridgeParts } from './desertBridges';
import { railed } from './desertDeck';
import { valueNoise } from './landRim';
import { macroTexture } from './textures';
import type { Sample } from './trackBuilder';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const { attribute, mix, normalWorldGeometry, smoothstep, texture, uv, vec2, vec3, vec4 } = TSLmod as any;

const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), h1 = (a: number, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
type V = THREE.Vector3;
const BARK = m(0x4a3c30, 0.95, 0), BARK2 = m(0x65543f, 0.94, 0), FRESH = m(0xb58a58, 0.86, 0), CORE = m(0x7a4527, 0.84, 0), COPPER = m(0x9b5d3a, 0.42, 1), PATINA = m(0x5e8372, 0.55, 1), PALE = m(0xa89a84, 0.9, 0), MOSS = m(0x55622d, 0.97, 6);

/** A stem along a line: furrowed bark, never quite round, pale wood where it was cut. */
function stem(b: Body, line: V[], r: (t: number) => number, mat: typeof BARK, seed: number, n = 14, cut = true) {
  const rows: V[][] = [], t = v3(0, 0, 0), x = v3(0, 0, 0), y = v3(0, 0, 0), last = line.length - 1; let side: V | null = null;
  for (let i = 0; i <= last; i++) {
    t.subVectors(line[Math.min(last, i + 1)], line[Math.max(0, i - 1)]).normalize(); x.copy(side ?? (Math.abs(t.y) > 0.9 ? v3(1, 0, 0) : v3(0, 1, 0).cross(t))); x.addScaledVector(t, -x.dot(t)).normalize(); side = x.clone(); y.crossVectors(t, x); const R = r(i / last);
    rows.push(Array.from({ length: n }, (_, k) => { const a = k / n * Math.PI * 2, q = R * (1 + (k % 2 ? 0.065 : -0.065) + 0.12 * (valueNoise(k * 1.7 + seed, i * 0.43 + seed) - 0.5)); return line[i].clone().addScaledVector(x, Math.cos(a) * q).addScaledVector(y, Math.sin(a) * q); }));
  }
  b.sheet(rows, mat, { closed: true, edge: j => (j % 2 ? 0.5 : 0.05), sky: () => 0.5, shade: (i, j) => (j % 2 ? 1.22 : 0.7) + 0.3 * (h1(j * 3.1 + Math.floor(i / 3), seed) - 0.5) });
  if (cut) for (const [e, o] of [[0, 1], [last, last - 1]]) { const c = line[e], d = c.clone().sub(line[o]).normalize(); b.rod(c.clone().addScaledVector(d, -0.05), c.clone().addScaledVector(d, 0.05), r(e / last) * 0.93, r(e / last) * 0.9, FRESH, n, 0.85); b.rod(c.clone().addScaledVector(d, 0.02), c.clone().addScaledVector(d, 0.075), r(e / last) * 0.46, r(e / last) * 0.4, CORE, n, 0.85); }
}
/** a drop of resin that burns, in a copper cap on a bent stick */
function drop(b: Body, p: V, h: number, k = 1) { const top = p.clone().add(v3(0, h, 0)); b.rod(p, top, 0.1 * k, 0.07 * k, PALE, 7, 0.8); b.rod(top.clone().add(v3(0, 0.62 * k, 0)), top.clone().add(v3(0, 0.88 * k, 0)), 0.2 * k, 0.05 * k, COPPER, 10, 0.8); b.rod(top.clone().add(v3(0, 0.28 * k, 0)), top.clone().add(v3(0, 0.64 * k, 0)), 0.29 * k, 0.17 * k, LAMP, 10, 1); b.rod(top, top.clone().add(v3(0, 0.28 * k, 0)), 0.12 * k, 0.29 * k, LAMP, 10, 1); }

export function trunkBridges({ td, heightAt, clearLower, geometry }: BridgeInput): BridgeParts {
  const out: BridgeParts = { solid: [], stone: [] }, fine = geometry >= 2; let no = 0;
  const at = (s: Sample, lat: number, y: number) => v3(s.x + s.rx * lat, s.y + s.ramp - Math.max(-s.hw, Math.min(s.hw, lat)) * s.bank + y, s.z + s.rz * lat);
  for (const [S, ra, rb] of bridgeRuns(td)) {
    const free = (x: number, z: number, y: number, r: number) => clearLower(x, z, y, r) && !td.paths.some(p => p.samples !== S && p.samples.some((q, k) => k % 2 === 0 && Math.abs(q.x - x) < 90 && Math.abs(q.z - z) < 90 && q.y < y + 3 && Math.hypot(q.x - x, q.z - z) < q.hw + r + 1.5));
    /** another road joins on this side: no trunk there */
    const near = new Map<number, boolean>(), tight = (i: number, sd: number) => { const k = i * 2 + (sd > 0 ? 1 : 0); let v = near.get(k); if (v === undefined) { const s = S[i], x = s.x + s.rx * sd * (s.hw + 1.8), z = s.z + s.rz * sd * (s.hw + 1.8), y = s.y + s.ramp; v = td.paths.some(p => p.samples !== S && p.samples.some(q => Math.abs(q.x - x) < 70 && Math.abs(q.z - z) < 70 && Math.abs(q.y - y) < 12 && Math.hypot(q.x - x, q.z - z) < q.hw + 5)); near.set(k, v); } return v; };
    const seed = 31 + no++ * 7.3, PART = 120;
    for (let from = ra; from < rb; from += PART) {
      const to = Math.min(rb, from + PART), b = new Body(), w = new Body() /* the stems: bark, not the weathered skin of buildings, which lays moss on all that looks up */, list: number[] = []; for (let i = from; i < to; i += 2) list.push(i); list.push(to);
      for (const sd of [-1, 1]) {
        // the edge: one trunk after the other, each some thirty metres long, thick end to thin end
        let run: number[] = []; const lay = () => { if (run.length > 2) { const n = h1(run[0], seed + sd); stem(w, run.map(i => at(S[i], sd * (S[i].hw + 1.75), -0.1)), t => 1.92 - 0.26 * t + 0.14 * n, n > 0.5 ? BARK : BARK2, run[0] * 0.37 + sd, fine ? 16 : 10); } run = []; };
        for (const i of list) { if (tight(i, sd)) { lay(); continue; } run.push(i); if (run.length > 15) { lay(); run.push(i); } } lay();
        for (let i = Math.ceil((from - ra) / 6) * 6 + ra; i < to; i += 6) { if (tight(i, sd)) continue; const s = S[i], c = at(s, sd * (s.hw + 1.75), -0.1), d = v3(s.tx, 0, s.tz).multiplyScalar(0.3); b.rod(c.clone().sub(d), c.clone().add(d), 2.1, 2.1, (i / 6) % 2 ? COPPER : PATINA, 18, 0.3); }
        // the rail: bent posts, two ropes of bast, a lamp on every fourth
        let hi: V[] = [], lo: V[] = []; const rope = () => { if (hi.length > 1) { b.bar(hi, 0.2, 0.2, PALE, undefined, 0.85); b.bar(lo, 0.11, 0.11, BARK2, undefined, 0.85); } hi = []; lo = []; };
        for (let i = Math.ceil((from - ra) / 3) * 3 + ra; i <= to; i += 3) { if (tight(i, sd)) { rope(); continue; } const s = S[i], j = 0.18 * (h1(i, seed + 9) - 0.5), p = at(s, sd * (s.hw + 1.85), 1.6), q = at(s, sd * (s.hw + 2.0 + j), 3.35 + j); b.rod(p, q, 0.17, 0.11, PALE, 7, 0.8); hi.push(q); lo.push(p.clone().lerp(q, 0.52)); if ((i / 3) % 4 === 0) drop(b, q, 0.5, 1.15); } rope();
        for (let i = from; i < to; i += 5) { if (tight(i, sd) || h1(i * 1.3, sd + 5) < 0.74) continue; const p = at(S[i], sd * (S[i].hw + 1.75), 1.72), q = at(S[Math.min(rb, i + 3)], sd * (S[Math.min(rb, i + 3)].hw + 1.95), 1.7); b.bar([p, p.clone().lerp(q, 0.5).add(v3(0, 0.16, 0)), q], 0.95, 0.3, MOSS, undefined, 0); }
      }
      // under the deck: five trunks along, cross pieces every six metres
      for (let k = -2; k <= 2; k++) for (let a = 0; a < list.length - 1; a += 14) { const l = list.slice(a, a + 15); if (l.length > 1) stem(w, l.map(i => at(S[i], S[i].hw * 0.39 * k, -1.72 - 0.12 * Math.abs(k))), t => 1.28 - 0.22 * t, k % 2 ? BARK2 : BARK, a + k * 3.3 + seed, fine ? 12 : 8); }
      for (let i = Math.ceil((from - ra) / 3) * 3 + ra; i < to; i += 3) { const s = S[i], e = s.hw + 0.7; w.rod(at(s, -e, -3.25), at(s, e, -3.25), 0.52, 0.44, i % 2 ? BARK : BARK2, 9, 0.5); }
      // trestles: slanting stems that meet under the deck, braced twice, their feet in the ground
      for (let i = Math.ceil((from - ra + 7) / 14) * 14 + ra - 7; i < to; i += 14) {
        if (i < ra + 4 || i > rb - 4) continue; const s = S[i], c = at(s, 0, 0); if (heightAt(c.x, c.z) > s.y - 6 || !free(c.x, c.z, s.y, s.hw * 0.62)) continue; const W = s.hw * 0.78, foot = (lat: number, along: number) => { const x = c.x + s.rx * lat + s.tx * along, z = c.z + s.rz * lat + s.tz * along; return v3(x, heightAt(x, z) - 2.5, z); };
        const legs = [-1.24, -0.42, 0.42, 1.24].map(q => [at(s, W * q * 0.8, -3.5), foot(W * q * 1.06, 0)] as const); for (const [a, e] of legs) stem(w, [a, a.clone().lerp(e, 0.33), a.clone().lerp(e, 0.67), e], t => 0.95 + 0.5 * t, BARK, i + a.x * 0.01, fine ? 14 : 8, false);
        for (const al of [-5.5, 5.5]) for (const q of [-0.9, 0.9]) { const a = at(s, W * q, -3.6), e = foot(W * q * 1.12, al); stem(w, [a, a.clone().lerp(e, 0.5), e], t => 0.6 + 0.35 * t, BARK2, i + q + al, fine ? 11 : 7, false); }
        for (const f of [0.3, 0.66]) { const a = legs[0][0].clone().lerp(legs[0][1], f), e = legs[3][0].clone().lerp(legs[3][1], f); b.rod(a, e, 0.5, 0.44, BARK2, 9, 0.7); for (let k = 0; k < 3; k++) { const p = legs[k][0].clone().lerp(legs[k][1], f), q = legs[k + 1][0].clone().lerp(legs[k + 1][1], Math.min(0.97, f + 0.32)); b.rod(p, q, 0.26, 0.22, PALE, 7, 0.7); } }
        for (const [a, e] of legs) for (const f of [0.3, 0.66]) { const p = a.clone().lerp(e, f), d = e.clone().sub(a).normalize().multiplyScalar(0.3); b.rod(p.clone().sub(d), p.clone().add(d), 1.24 + 0.3 * f, 1.24 + 0.3 * f, COPPER, 14, 0.7); }
      }
      if (b.size) out.solid.push(b.kit()); if (w.size) out.stone.push(w.kit());
    }
  }
  return out;
}

export function trunkEdges({ td, geometry }: Pick<BridgeInput, 'td' | 'geometry'>): BridgeParts {
  const out: BridgeParts = { solid: [], stone: [] }, fine = geometry >= 2, onBridge = new Set<Sample>(); for (const [S, a, b] of bridgeRuns(td)) for (let i = a; i <= b; i++) onBridge.add(S[i]);
  for (const path of td.paths) for (const sd of [-1, 1]) {
    const S = path.samples, n = S.length, on = (i: number) => i >= 0 && i < n && railed(S[i], sd) && !onBridge.has(S[i]) && !(S[i].roof > 0); const at = (i: number, e: number, y: number) => { const s = S[i], q = (sd > 0 ? s.wallR : s.wallL) + 0.12 + e; return v3(s.x + s.rx * sd * q, s.y + s.ramp - sd * s.hw * s.bank + y, s.z + s.rz * sd * q); };
    for (let a = 0; a < n; a++) {
      if (!on(a)) continue; let e = a; while (on(e + 1) && e - a < 140) e++; if (e - a < 4) { a = e; continue; } const b = new Body(), w = new Body(), seed = a * 0.37 + path.id * 5 + sd;
      for (let i = a, k = 0; i < e - 2; k++) { // stems of twelve to twenty metres, now and then a second one on top, thick end first or last
        const L = 6 + Math.floor(5 * h1(k, seed)), j = Math.min(e, i + L), l: number[] = []; for (let q = i; q <= j; q++) l.push(q); if (l.length < 3) break; const r = 0.58 + 0.2 * h1(k, seed + 1), flip = h1(k, seed + 2) > 0.5, thick = (t: number) => r * (1.12 - 0.26 * (flip ? 1 - t : t)); stem(w, l.map(q => at(q, 0.62, r * 0.72)), thick, h1(k, seed + 3) > 0.4 ? BARK : BARK2, k * 2.7 + seed, fine ? 12 : 8);
        if (h1(k, seed + 4) > 0.42 && l.length > 5) stem(w, l.slice(1, -1).map(q => at(q, 0.66 + 0.1 * h1(q, 3), r * 1.62 + 0.24)), t => r * 0.6 * (1.1 - 0.2 * t), BARK2, k * 3.9 + seed, fine ? 10 : 7);
        for (const q of [l[1], l[l.length - 2]]) for (const o of [0.02, 1.24]) b.rod(at(q, o, -0.8), at(q, o + (o > 1 ? 0.08 : -0.04), 1.35 + 0.3 * h1(q, o)), 0.11, 0.07, PALE, 6, 0.8);
        if (fine && h1(k, seed + 5) > 0.35) { const q = l[Math.floor(l.length / 2)], p = at(q, 0.6, r * 1.62), z = at(Math.min(e, q + 1), 0.66, r * 1.66); b.bar([p, p.clone().lerp(z, 0.5).add(v3(0, 0.1, 0)), z], 0.75, 0.24, MOSS, undefined, 0); }
        i = j;
      }
      for (let i = a + 6; i < e - 4; i += 11) drop(b, at(i, 1.05, 0.2), 1.9, 1.0);
      if (b.size) out.solid.push(b.kit()); if (w.size) out.stone.push(w.kit()); a = e;
    }
  }
  return out;
}

/** One ninth of the arch that comes down in the race (setPieces.ts): a bent trunk that has torn, its ends frayed. Inside of the round the physics knows. */
export function tornTrunk(k: number, segs: number, R: number, tube: number, seed: number, fine: boolean): THREE.BufferGeometry {
  const step = Math.PI / segs, A = fine ? 9 : 4, C = fine ? 34 : 14, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = -1; i <= A + 1; i++) for (let j = 0; j <= C; j++) {
    const cap = i < 0 || i > A, t = Math.max(0, Math.min(1, i / A)), w = j / C * Math.PI * 2, fray = (i <= 0 || i >= A ? 1 : 0) * 0.05 * (h1((j % C) * 1.7, seed + k + (i > 0 ? 0 : 1)) - 0.35), a = (k + t) * step + (i > 0 ? fray : -fray) * step * 4, furrow = 1 + 0.06 * Math.sin(w * 13 + 2 * valueNoise(a * 9, seed)) + 0.05 * Math.sin(w * 5 + a * 3), r = cap ? 0.02 : tube * (0.86 + 0.04 * Math.sin(a * 11 + seed)) * furrow, out = R + tube * 0.06 + Math.cos(w) * r;
    pos.push(Math.cos(a) * out, Math.sin(a) * out * 1.18, Math.sin(w) * r * 1.1); uv.push(j / C * 3, a * 5);
  }
  for (let i = 0; i < A + 2; i++) for (let j = 0; j < C; j++) { const e = i * (C + 1) + j, f = e + C + 1; idx.push(e, e + 1, f, f, e + 1, f + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g.toNonIndexed();
}

/** Bark for stems: furrows along them, pale lichen on some of the ridges, moss only here and there. `metres`: the picture coordinates count metres and the corners carry
 *  a tint (bridges and edges), otherwise turns and radians (the arch that tears). */
export function barkSkin(metres = false): THREE.Material {
  const m = new THREE.MeshStandardNodeMaterial({ metalness: 0, roughness: 0.94, side: metres ? THREE.FrontSide : THREE.DoubleSide }), mac = macroTexture(), u = uv().mul(metres ? vec2(0.31, 0.047) : vec2(2.3, 0.31)), a = texture(mac, u), b = texture(mac, u.mul(vec2(3.3, 4.1)).add(0.37)), deep = smoothstep(0.3, 0.66, a.g.mul(0.5).add(b.r.mul(0.5))); m.name = 'Rinde';
  let col = mix(mix(vec3(0.03, 0.021, 0.014), vec3(0.15, 0.108, 0.071), deep), vec3(0.2, 0.2, 0.14), smoothstep(0.62, 0.78, b.g.mul(0.6).add(a.b.mul(0.4))).mul(0.5));
  if (metres) { const t = attribute('tint', 'vec4'), up = normalWorldGeometry.y; col = col.mul(t.g.mul(3.2).add(0.28)); col = mix(col, vec3(0.05, 0.066, 0.018), smoothstep(0.5, 0.8, up).mul(smoothstep(0.52, 0.66, a.r.mul(0.6).add(b.b.mul(0.4)))).mul(0.8)); }
  m.colorNode = vec4(col, 1); return m;
}
