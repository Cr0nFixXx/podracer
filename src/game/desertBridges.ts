// ===== Bridges of the desert, one way of building per course (step 2KU, 2026-12-28) =====
// Until now every bridge of every world was the same steel box with two strips of light: a motorway in the sand. Here each of the three
// courses builds with what it has. Boonta-Kessel: ribs, keel and patched plates out of the hull of the freighter that came down there.
// Mos-Espa-Arena: arches of clay with a round parapet, as the town builds its houses. Dünenpass: red rock the wind has left standing, with
// fins of bronze that hum in the gusts. All shapes are our own. Look only: deck, borders and collision stay as the track builder made them,
// nothing here comes over the edge of the road by more than a parapet, and no pier stands on a road below.
import * as THREE from 'three/webgpu';
import { kitGeometry } from './kits';
import { valueNoise } from './landRim';
import type { Sample, TrackData } from './trackBuilder';

export interface BridgeInput { td: TrackData; /** height of the land */ heightAt: (x: number, z: number) => number; /** no road, and nothing of one, within `r` metres of a place below `y` */ clearLower: (x: number, z: number, y: number, r: number) => boolean; geometry: number }
export interface BridgeParts { /** in the skin of the buildings */ solid: THREE.BufferGeometry[]; /** in the rock of the land */ stone: THREE.BufferGeometry[] }
const STYLES: Record<string, 'hull' | 'clay' | 'rock'> = { boonta: 'hull', mosespa: 'clay', dunepass: 'rock' };
export const deckStyle = (td: TrackData) => STYLES[td.def?.id] as 'hull' | 'clay' | 'rock' | undefined;
export const hasDesertBridges = (td: TrackData) => !!deckStyle(td);

type V = THREE.Vector3;
export interface Mat { c: number; r: number; k: number; ch?: number }
export const m = (c: number, r: number, k: number, ch?: number): Mat => ({ c, r, k, ch });
export const HULL = [m(0x8d8474, 0.58, 0), m(0x69645b, 0.64, 0), m(0x74402e, 0.62, 0), m(0x4d6b64, 0.62, 0), m(0xa9844e, 0.64, 0)], IRON = m(0x4b4540, 0.56, 1), STEEL = m(0x807d77, 0.42, 1), BRONZE = m(0x94703f, 0.4, 1), CLAY = m(0xc4ab87, 0.93, 6), CLAY2 = m(0xa38462, 0.94, 6), LAMP = m(0xffb067, 1, 4, 0), CLOTH = m(0x9d4a30, 0.92, 3);
const h1 = (a: number, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), UP = v3(0, 1, 0), PI = Math.PI;

/** Collects sheets and rods. Every point knows its material, how sharp its edge is and how much sky it sees, as the parts of the kit do. */
export class Body {
  pos: number[] = []; nor: number[] = []; uv: number[] = []; tint: number[] = []; mask: number[] = []; idx: number[] = [];
  /** A sheet through rows of points, its outside away from the middle of each row. `edge` and `sky` by the index within a row. */
  sheet(rows: V[][], mat: Mat, o: { closed?: boolean; edge?: (j: number, i: number) => number; sky?: (j: number) => number; inside?: boolean; shade?: (i: number, j: number) => number } = {}) {
    const R = rows.length, C = rows[0].length, W = o.closed ? C + 1 : C, b = this.pos.length / 3; if (R < 2) return; let along = 0; const n = new Float32Array(R * W * 3);
    const at = (i: number, j: number) => rows[i][j % C];
    const hex = [mat.c >> 16, (mat.c >> 8) & 255, mat.c & 255];
    for (let i = 0; i < R; i++) { if (i) along += rows[i][0].distanceTo(rows[i - 1][0]); let round = 0; for (let j = 0; j < W; j++) { if (j) round += at(i, j).distanceTo(at(i, j - 1)); const p = at(i, j), s = o.shade ? o.shade(i, j) : 1; this.pos.push(p.x, p.y, p.z); this.uv.push(round, along); this.tint.push(...hex.map(q => Math.max(0, Math.min(255, Math.round(Math.pow(q / 255, 1.1) * 255 * s)))), Math.round(mat.r * 255)); this.mask.push(Math.round(255 * (mat.k === 4 ? (mat.ch ?? 0) / 4 : Math.max(0, Math.min(1, o.edge ? o.edge(j % C, i) : 0)))), Math.round(255 * (o.sky ? o.sky(j % C) : 0.8)), 0, Math.round(mat.k / 8 * 255)); } }
    // which way is out: the first good face decides for the whole sheet
    let turn = 0; const mid = v3(0, 0, 0), a = v3(0, 0, 0), c = v3(0, 0, 0), q = v3(0, 0, 0);
    for (let i = 0; i + 1 < R; i++) { mid.set(0, 0, 0); for (const p of rows[i]) mid.addScaledVector(p, 1 / C); for (let j = 0; j + 1 < W; j++) { const A = at(i, j), B = at(i, j + 1), D = at(i + 1, j), E = at(i + 1, j + 1); a.subVectors(E, A); c.subVectors(D, B); q.crossVectors(a, c); turn += q.dot(v3((A.x + B.x) / 2 - mid.x, (A.y + B.y) / 2 - mid.y, (A.z + B.z) / 2 - mid.z)); for (const e of [i * W + j, i * W + j + 1, (i + 1) * W + j, (i + 1) * W + j + 1]) { n[e * 3] += q.x; n[e * 3 + 1] += q.y; n[e * 3 + 2] += q.z; } } }
    const out = (turn >= 0) !== !!o.inside, sg = out ? 1 : -1;
    if (o.closed) for (let i = 0; i < R; i++) for (let k = 0; k < 3; k++) { const s = n[i * W * 3 + k] + n[(i * W + C) * 3 + k]; n[i * W * 3 + k] = n[(i * W + C) * 3 + k] = s; }
    for (let e = 0; e < R * W; e++) { const l = (Math.hypot(n[e * 3], n[e * 3 + 1], n[e * 3 + 2]) || 1) * sg; this.nor.push(n[e * 3] / l, n[e * 3 + 1] / l, n[e * 3 + 2] / l); }
    for (let i = 0; i + 1 < R; i++) for (let j = 0; j + 1 < W; j++) { const e = b + i * W + j, f = e + 1, g = e + W, h = g + 1; if (out) this.idx.push(e, h, g, e, f, h); else this.idx.push(e, g, h, e, h, f); }
  }
  /** A bar with broken edges along a line of points, `w` wide and `h` high. */
  bar(line: V[], w: number, h: number, mat: Mat, side?: V, sky = 0.7) {
    const rows: V[][] = [], c = Math.min(w, h) * 0.16, t = v3(0, 0, 0); for (let i = 0; i < line.length; i++) { t.subVectors(line[Math.min(line.length - 1, i + 1)], line[Math.max(0, i - 1)]).normalize(); const x = side ? side.clone() : v3(0, 0, 0).crossVectors(Math.abs(t.y) > 0.92 ? v3(1, 0, 0) : UP, t); x.addScaledVector(t, -x.dot(t)).normalize(); const y = v3(0, 0, 0).crossVectors(t, x).normalize(); rows.push([[w / 2 - c, h / 2], [w / 2, h / 2 - c], [w / 2, -h / 2 + c], [w / 2 - c, -h / 2], [-w / 2 + c, -h / 2], [-w / 2, -h / 2 + c], [-w / 2, h / 2 - c], [-w / 2 + c, h / 2]].map(([p, q]) => line[i].clone().addScaledVector(x, p).addScaledVector(y, q))); }
    const cap = (r: V[], back: boolean) => { const z = v3(0, 0, 0); for (const p of r) z.addScaledVector(p, 1 / r.length); return r.map(p => p.clone().lerp(z, back ? 0.96 : 0.96)); };
    this.sheet([cap(rows[0], true), ...rows, cap(rows[rows.length - 1], false)], mat, { closed: true, edge: (_, i) => i === 0 || i === rows.length + 1 ? 0.2 : 0.85, sky: () => sky });
  }
  rod(a: V, b: V, ra: number, rb: number, mat: Mat, n = 8, sky = 0.7) { const t = b.clone().sub(a).normalize(), x = v3(0, 0, 0).crossVectors(Math.abs(t.y) > 0.9 ? v3(1, 0, 0) : UP, t).normalize(), y = v3(0, 0, 0).crossVectors(t, x), ring = (p: V, r: number) => Array.from({ length: n }, (_, k) => p.clone().addScaledVector(x, Math.cos(k / n * 2 * PI) * r).addScaledVector(y, Math.sin(k / n * 2 * PI) * r)); this.sheet([ring(a, ra * 0.05), ring(a, ra), ring(b, rb), ring(b, rb * 0.05)], mat, { closed: true, edge: (_, i) => i === 1 || i === 2 ? 0.6 : 0.1, sky: () => sky }); }
  get size() { return this.pos.length / 3; }
  kit() { return kitGeometry({ pos: Float32Array.from(this.pos), nor: Float32Array.from(this.nor), uv: Float32Array.from(this.uv), tint: Uint8Array.from(this.tint), mask: Uint8Array.from(this.mask), idx: Uint32Array.from(this.idx) }); }
  /** the same in the rock of the land: picture in units of 4.6 m, light and shade in the colour */
  rock() { const g = new THREE.BufferGeometry(), n = this.size, col = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const s = 0.62 + 0.38 * this.mask[i * 4 + 1] / 255; for (let c = 0; c < 3; c++) col[i * 3 + c] = s * this.tint[i * 4 + c] / 255; } g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(this.pos), 3)); g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(this.nor), 3)); g.setAttribute('uv', new THREE.BufferAttribute(Float32Array.from(this.uv, u => u / 4.6), 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(this.idx.slice()); g.computeBoundingSphere(); g.computeBoundingBox(); return g; }
}

/** Stretches of road that are a bridge, of every path: [samples, first, last]. */
export function bridgeRuns(td: TrackData): [Sample[], number, number][] {
  const out: [Sample[], number, number][] = []; for (const p of td.paths) { const S = p.samples; let a = -1; for (let i = 0; i <= S.length; i++) { const on = i < S.length && !!S[i].bridge && !S[i].gap; if (on && a < 0) a = i; if (!on && a >= 0) { if (i - 1 - a >= 6) out.push([S, a, i - 1]); a = -1; } } } return out;
}

export function desertBridges({ td, heightAt, clearLower, geometry }: BridgeInput): BridgeParts {
  const style = STYLES[td.def.id], out: BridgeParts = { solid: [], stone: [] }, fine = geometry >= 2; if (!style) return out;
  const WHITE = m(0xffffff, 0.9, 0);
  /** a point beside a sample: metres to its right, metres over the banked road */
  const at = (s: Sample, lat: number, y: number) => v3(s.x + s.rx * lat, s.y + s.ramp - Math.max(-s.hw, Math.min(s.hw, lat)) * s.bank + y, s.z + s.rz * lat);
  /** a foot of rock or clay from `top` down into the ground, thicker below */
  const shaft = (b: Body, x: number, z: number, top: number, r: number, wide: number, seed: number, mat: Mat, rough: number) => {
    const low = Math.min(heightAt(x, z), heightAt(x + r * wide, z), heightAt(x - r * wide, z), heightAt(x, z + r * wide), heightAt(x, z - r * wide)) - 3, H = top - low; if (H < 1.5) return; const R = Math.max(4, Math.min(26, Math.round(H / (fine ? 2.4 : 5)))), C = fine ? 18 : 11, rows: V[][] = [];
    for (let i = 0; i <= R; i++) { const t = i / R, y = top - H * t, w = r * (1 + (wide - 1) * t ** 1.7) * (1 + (t < 0.12 ? 0.18 * (1 - t / 0.12) : 0)), bed = rough * 0.9 * (valueNoise(seed * 3.1, y / 2.1) - 0.5); rows.push(Array.from({ length: C }, (_, k) => { const a = k / C * 2 * PI, q = w * (1 + rough * 0.34 * (valueNoise(Math.cos(a) * 1.7 + seed, Math.sin(a) * 1.7 + y / 9) - 0.5)) + bed; return v3(x + Math.cos(a) * q, y, z + Math.sin(a) * q); })); }
    b.sheet(rows, mat, { closed: true, edge: () => 0.15, sky: () => 0.75, shade: (i, k) => 0.88 + 0.2 * valueNoise(k * 0.9 + seed, i * 0.8) });
  };
  /** A leg of clay (2KW: two round posts used to stand under the arches like columns of concrete). At the top it is as wide as half the road and
   *  grows into the foot of the arch, below that it is drawn in like a waist, and it spreads again on the ground. Beams of the scaffold are left in it. */
  const leg = (b: Body, s: Sample, sd: number, drop: number, seed: number, slim = 1) => {
    const mid = s.hw * 0.5, X = s.x + s.rx * sd * mid, Z = s.z + s.rz * sd * mid, top = at(s, sd * mid, -drop).y, low = Math.min(...[[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, c]) => heightAt(X + s.rx * a * 6 + s.tx * c * 4, Z + s.rz * a * 6 + s.tz * c * 4))) - 3, H = top - low; if (H < 1.5) return;
    const R = Math.max(6, Math.min(30, Math.round(H / (fine ? 2 : 4.5)))), C = fine ? 22 : 12, soft = (v: number) => Math.sign(v) * Math.abs(v) ** 0.72;
    const wide = (d: number) => { const t = d / H; return [s.hw * slim * (0.23 + 0.29 * Math.exp(-d / 6.5) + 0.08 * t * t), 2 + 3.6 * Math.exp(-d / 3.4) + 1.5 * t * t]; };
    b.sheet(Array.from({ length: R + 1 }, (_, i) => { const d = H * (i / R) ** 1.25, [a, c] = wide(d), band = 0.14 * Math.sin(d * 1.7 + seed) + 0.1 * (valueNoise(d / 2.3, seed) - 0.5); return Array.from({ length: C }, (_, k) => { const q = k / C * 2 * PI, u = soft(Math.cos(q)) * (a + band), w = soft(Math.sin(q)) * (c + band), y = at(s, sd * mid + u, -drop).y; return v3(X + s.rx * u + s.tx * w, Math.min(y, top + 1.5) - d, Z + s.rz * u + s.tz * w); }); }), CLAY, { closed: true, edge: () => 0.18, sky: () => 0.72, shade: (i, k) => 0.9 + 0.14 * valueNoise(k * 0.8 + seed, i * 0.7) });
    for (let d = 8, n = 0; d < H - 6; d += 6.5, n++) { const [a, c] = wide(d); for (const e of [-1, 1]) { const u = a * 0.5 * (n % 2 ? 1 : -1) * e, p = v3(X + s.rx * u + s.tx * e * (c - 0.5), top - d, Z + s.rz * u + s.tz * e * (c - 0.5)); b.rod(p, p.clone().add(v3(s.tx * e * (1.3 + 0.7 * h1(n, seed)), 0.05, s.tz * e * (1.3 + 0.7 * h1(n, seed)))), 0.17, 0.14, m(0x683f2a, 0.8, 2), 6, 0.8); } }
  };
  let no = 0;
  for (const [S, ra, rb] of bridgeRuns(td)) {
    // no foot on ANY other road, also not on the one the bridge has only just left (`clearLower` asks for roads well below the deck)
    const free = (x: number, z: number, y: number, r: number) => clearLower(x, z, y, r) && !td.paths.some(p => p.samples !== S && p.samples.some((q, k) => k % 2 === 0 && Math.abs(q.x - x) < 90 && Math.abs(q.z - z) < 90 && q.y < y + 3 && Math.hypot(q.x - x, q.z - z) < q.hw + r + 1.5));
    /** another road runs so close beside this edge that nothing may stand up there (a bridge that has only just left the main road) */
    const side = new Map<number, boolean>(), tight = (i: number, sd: number) => { const k = i * 2 + (sd > 0 ? 1 : 0); let v = side.get(k); if (v === undefined) { const s = S[i], x = s.x + s.rx * sd * (s.hw + 1.4), z = s.z + s.rz * sd * (s.hw + 1.4), y = s.y + s.ramp; v = td.paths.some(p => p.samples !== S && p.samples.some(q => Math.abs(q.x - x) < 70 && Math.abs(q.z - z) < 70 && Math.abs(q.y - y) < 12 && Math.hypot(q.x - x, q.z - z) < q.hw + 2.6)); side.set(k, v); } return v; };
    const seed = 17 + no++ * 7.3, PART = 150;
    for (let from = ra; from < rb; from += PART) {
      const to = Math.min(rb, from + PART), solid = new Body(), stone = new Body(), list: number[] = []; for (let i = from; i < to; i += 2) list.push(i); list.push(to);
      if (style === 'hull') {
        // the keel of the wreck carries the road, its ribs reach round it, plates of three ships are patched over them
        for (const l of [-0.52, 0.52]) solid.bar(list.map(i => at(S[i], S[i].hw * l, -3.3 - 0.25 * Math.sin(i * 0.21))), 1.15, 1.5, IRON, undefined, 0.35);
        for (const sd of [-1, 1]) solid.bar(list.map(i => at(S[i], sd * (S[i].hw + 0.75), tight(i, sd) ? -0.6 : 0.22)), 0.62, 0.62, STEEL, undefined, 1);
        solid.sheet(list.map(i => [-1, -0.6, -0.2, 0.2, 0.6, 1].map(u => at(S[i], S[i].hw * u * 0.99, -0.75 - 0.35 * (1 - u * u)))), HULL[1], { inside: false, sky: () => 0.2 });
        /** the round of the hull: 0 left edge of the road … 1 right edge */
        const hull = (i: number, u: number, extra = 0) => { const s = S[i], a = PI * u, w = s.hw + (tight(i, u < 0.5 ? -1 : 1) ? -0.35 : 1.5 + extra); return at(s, -Math.cos(a) * w, -0.4 - Math.pow(Math.sin(a), 0.72) * (5.4 + extra)); };
        const first = Math.ceil((from - ra) / 5) * 5 + ra; for (let i = first; i <= to; i += 5) {
          const s = S[i], n = (i - ra) / 5, K = geometry >= 3 ? 12 : 8, line = Array.from({ length: K }, (_, k) => hull(i, k / (K - 1))), up = (l: number, q: number) => { const h = 0.7 + 3.4 * h1(n, q + seed) ** 3; return at(s, l * (s.hw + 1.5 - 0.1 * h), h); };
          solid.bar([...(tight(i, -1) ? [] : [up(-1, 1)]), ...line, ...(tight(i, 1) ? [] : [up(1, 2)])], 0.62, 1.05, n % 7 === 3 ? HULL[2] : IRON, v3(s.tx, 0, s.tz), 0.5);
          if (i + 5 <= rb) for (const sd of [0, 1]) for (let c = 0; c < 2; c++) {
            const id = n * 4 + sd * 2 + c, luck = h1(id, seed); if (luck < (c ? 0.42 : 0.12) || tight(i, sd ? 1 : -1)) continue; // (some have fallen off)
            const u0 = c ? 0.2 + 0.03 * h1(id, 3) : 0.015, u1 = c ? 0.42 : 0.2 + 0.03 * h1(id + 1, 5), lift = 0.24 + 0.3 * h1(id, 7), R = 3, Q = geometry >= 3 ? 4 : 3, f = (t: number, u: number, x: number) => hull(i, sd ? 1 - u : u, x).lerp(hull(i + 5, sd ? 1 - u : u, x), t);
            const sheet = (x: number) => Array.from({ length: R }, (_, a) => Array.from({ length: Q }, (_, b) => f(0.03 + 0.94 * a / (R - 1), u0 + (u1 - u0) * b / (Q - 1), x))), o = sheet(lift), inn = sheet(lift - 0.17), rows = o.map((r, a) => [...r, ...inn[a].slice().reverse()]);
            const shade = 0.82 + 0.34 * h1(id, 9); solid.sheet(rows, HULL[Math.floor(h1(id, 11) * HULL.length)], { closed: true, edge: j => j === 0 || j === Q - 1 || j >= Q ? 0.9 : 0.25, sky: () => c ? 0.35 : 0.75, shade: () => shade });
          }
          // cloth and cables that somebody has tied to the ribs
          if (n % 9 === 5 && i + 10 <= rb) for (const sd of [-1, 1]) { if (tight(i, sd) || tight(Math.min(rb, i + 10), sd)) continue; const a = at(s, sd * (s.hw + 1.6), 0.9), e = S[Math.min(rb, i + 10)], b = at(e, sd * (e.hw + 1.6), 0.9), sag = Array.from({ length: 9 }, (_, k) => { const t = k / 8, p = a.clone().lerp(b, t); p.y -= 1.9 * Math.sin(PI * t); return p; }); solid.bar(sag, 0.12, 0.12, IRON, undefined, 1); if (h1(n, sd + 4) > 0.45) solid.sheet([sag.slice(2, 7), sag.slice(2, 7).map((p, k) => p.clone().add(v3(sd * S[i].rx * 0.35, -1.5 - 0.5 * h1(k, n), sd * S[i].rz * 0.35)))], CLOTH, { sky: () => 1 }); }
        }
        // legs: four struts that spread, tied by crosses, on blocks of rock
        for (let i = Math.ceil((from - ra) / 27) * 27 + ra; i <= to; i += 27) { if (i < ra + 8 || i > rb - 8) continue; const s = S[i], feet: V[] = [], tops: V[] = []; let ok = true; for (const sd of [-1, 1]) for (const al of [-3.2, 3.2]) { const l = sd * (s.hw * 0.52 + 4.5), x = s.x + s.rx * l + s.tx * al * 1.5, z = s.z + s.rz * l + s.tz * al * 1.5; if (!free(x, z, s.y, 3)) ok = false; tops.push(at(s, sd * s.hw * 0.52, -3.6).add(v3(s.tx * al, 0, s.tz * al))); feet.push(v3(x, heightAt(x, z) - 1.4, z)); } if (!ok || tops[0].y - Math.max(...feet.map(f => f.y)) < 4) continue;
          feet.forEach((f, k) => { solid.rod(tops[k], f, 0.62, 0.95, k % 3 ? IRON : HULL[2], fine ? 7 : 6); shaft(stone, f.x, f.z, f.y + 2.4, 1.9, 1.5, seed + k + i, WHITE, 1); });
          const floors = Math.max(1, Math.min(6, Math.floor((tops[0].y - feet[0].y) / 13))); for (const [p, q] of [[0, 1], [2, 3], [0, 2], [1, 3]]) for (let c = 0; c < floors; c++) { const L = (k: number, t: number) => tops[k].clone().lerp(feet[k], t), a = c / floors, b = (c + 0.94) / floors; solid.rod(L(p, a), L(q, b), 0.2, 0.2, STEEL, 5); solid.rod(L(q, a), L(p, b), 0.2, 0.2, STEEL, 5); solid.rod(L(p, b), L(q, b), 0.28, 0.28, IRON, 6); } }
      } else {
        // arches: thick over the piers, thin in the middle of a span
        const SPAN = style === 'clay' ? 19 : 31, clay = style === 'clay', body = clay ? solid : stone, mat = clay ? CLAY : WHITE;
        const depth = (i: number) => { const t = ((i - ra) % SPAN) / SPAN, round = 1 - Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)); return clay ? 2.1 + 9.5 * round : 3 + 11 * round ** 1.3 + 2.6 * (valueNoise(i / 9, seed) - 0.5); };
        const lip = (i: number, sd: number) => clay ? 0.92 : 0.35 + 1.15 * valueNoise(i / 5.5 + sd * 31, seed + 3) ** 2;
        const row = (i: number) => {
          const s = S[i], w = s.hw, d = depth(i), n = (k: number, a: number) => clay ? 0.05 * Math.sin(i * 0.37 + k * 2.1) : (valueNoise(i / 4.3 + k * 9.1, k * 3.3 + seed) - 0.5) * a, L = lip(i, 0), R = lip(i, 1), half = (sd: number, h: number): V[] => tight(i, sd) ? [0, 0.05, 0.1, 0.16, 0.2, 0.2, 0.15, 0.1, -w * 0.14, -w * 0.58].map((o, k) => at(s, sd * (w + o), k < 6 ? -0.36 - k * 0.05 : [-d * 0.45, -d * 0.86, -d, -d - 0.35][k - 6])) : [at(s, sd * (w + 0.12), -0.35), at(s, sd * (w + 0.16), h * 0.55), at(s, sd * (w + 0.42), h), at(s, sd * (w + 1.05 + n(1, 0.5)), h + (clay ? 0.13 : 0)), at(s, sd * (w + 1.6 + n(2, 0.9)), h * 0.72), at(s, sd * (w + 1.85 + n(3, 1.6)), -0.3), at(s, sd * (w + 1.5 + n(4, 2.2)), -d * 0.45), at(s, sd * (w + 0.9 + n(5, 2.2)), -d * 0.86), at(s, sd * (w * 0.86), -d - n(6, 1.4)), at(s, sd * w * 0.42, -d - 0.35 - n(7, 1.6))];
          return [...half(-1, L), ...half(1, R).reverse()];
        }, rows = list.map(row), C = rows[0].length;
        body.sheet(rows, mat, { edge: j => { const k = j < C / 2 ? j : C - 1 - j; return k === 2 || k === 3 ? 0.75 : k === 4 || k === 7 ? 0.4 : 0.1; }, sky: j => { const k = j < C / 2 ? j : C - 1 - j; return [0.9, 0.95, 1, 1, 0.95, 0.85, 0.7, 0.5, 0.3, 0.22][k]; }, shade: (i, j) => clay ? 0.94 + 0.1 * valueNoise(list[i] / 7, j) : 0.84 + 0.26 * valueNoise(list[i] / 6, j * 0.8 + seed) });
        for (let i = Math.ceil((from - ra) / SPAN) * SPAN + ra; i <= to; i += SPAN) { if (i < ra + 5 || i > rb - 5) continue; const s = S[i], r = clay ? 2.7 : 4.4; if (clay) { // (where a road runs below the leg is slender, or the arch goes on without one)
            for (const sd of [-1, 1]) { const clear = (w: number) => [-w, 0, w].every(l => { const p = at(s, s.hw * (sd * 0.5 + l), 0); return free(p.x, p.z, s.y, 3.2); }); if (clear(0.36)) leg(body, s, sd, depth(i) - 1.4, seed + i + sd); else if (clear(0.12)) leg(body, s, sd, depth(i) - 1.4, seed + i + sd, 0.46); } continue; } for (const l of [-0.58, 0.58]) { const p = at(s, s.hw * l, -depth(i) + 2.2); if (free(p.x, p.z, s.y, r * 1.5)) shaft(body, p.x, p.z, p.y, r, clay ? 1.35 : 1.7, seed + i + l, mat, clay ? 0.25 : 1.25); } }
        if (clay) {
          // round heads on the parapet, a lamp in a niche under every second one, beams of the scaffold left in the wall
          for (let i = Math.ceil((from - ra) / 9) * 9 + ra; i <= to; i += 9) for (const sd of [-1, 1]) { if (tight(i, sd)) continue; const s = S[i], n = (i - ra) / 9, p = at(s, sd * (s.hw + 0.82), 0.95), k = 0.62 + 0.14 * h1(n, sd + seed); solid.sheet([0.02, 0.5, 0.86, 1, 0.9, 0.55, 0.04].map((q, a) => Array.from({ length: fine ? 12 : 8 }, (_, c) => { const t = c / (fine ? 12 : 8) * 2 * PI; return p.clone().add(v3(Math.cos(t) * q * k, (a / 6 * 1.5 - 0.1) * k, Math.sin(t) * q * k)); })), CLAY2, { closed: true, edge: () => 0.2, sky: () => 1 });
            if (n % 2 === 0) { const o = v3(s.rx * sd, 0, s.rz * sd), a = at(s, sd * (s.hw + 1.8), -0.62); solid.rod(a, a.clone().addScaledVector(o, 0.34), 0.3, 0.24, LAMP, 8, 1); solid.bar([at(s, sd * (s.hw + 1.4), -0.12), at(s, sd * (s.hw + 2.5), -0.02)], 0.7, 0.16, CLAY2, undefined, 1); }
            if (n % 3 === 1) { const o = at(s, sd * (s.hw + 1.2), -1.7), q = at(s, sd * (s.hw + 3 + h1(n, 4)), -1.6); solid.rod(o, q, 0.16, 0.13, m(0x683f2a, 0.8, 2), 6, 0.8); } }
        } else {
          // fins of bronze, set into the rock by the storm watch: they lean out and turn a little, no two alike
          for (let i = Math.ceil((from - ra) / 13) * 13 + ra; i <= to; i += 13) for (const sd of [-1, 1]) { const n = (i - ra) / 13; if (h1(n, sd + seed) < 0.22 || tight(i, sd)) continue; const s = S[i], h = 3.1 + 2.1 * h1(n, sd + 6), p = at(s, sd * (s.hw + 1.25), 0.1), o = v3(s.rx * sd, 0, s.rz * sd), t = v3(s.tx, 0, s.tz).multiplyScalar(1).addScaledVector(o, 0.35 * (h1(n, 8) - 0.5)).normalize(), rows = Array.from({ length: 6 }, (_, k) => { const q = k / 5, wide = 1.15 * (1 - 0.72 * q) + 0.05, c = p.clone().addScaledVector(o, 0.5 * q * q * h * 0.42).add(v3(0, h * q - 0.6, 0)); return [[-wide, 0], [0, 0.09], [wide, 0], [0, -0.09]].map(([a, b]) => c.clone().addScaledVector(t, a).addScaledVector(o, b)); }); solid.sheet(rows, BRONZE, { closed: true, edge: j => j % 2 ? 0.2 : 0.95, sky: () => 1 }); solid.bar([p.clone().add(v3(0, -0.4, 0)).addScaledVector(t, -0.7), p.clone().add(v3(0, -0.4, 0)).addScaledVector(t, 0.7)], 0.5, 0.7, IRON, undefined, 0.9); }
        }
      }
      // where a bridge begins the land comes up to meet it: rock or clay instead of a square block of concrete
      for (const e of [ra, rb]) if (e >= from && (e < to || e === rb && to === rb)) { const s = S[e], b = style === 'clay' ? solid : stone; for (const l of [-0.62, 0, 0.62]) { const o = S[Math.max(0, Math.min(S.length - 1, e === ra ? e + 5 : e - 5))], grade = Math.abs(o.y + o.ramp - s.y - s.ramp) / 10, p = at(s, s.hw * l, -1.2 - (Math.abs(s.bank) + grade) * s.hw * 0.56); // (a flat head under a road that leans: deep enough for its lowest edge)
        if (free(p.x, p.z, s.y, s.hw * 0.5)) shaft(b, p.x, p.z, p.y, s.hw * 0.42, 1.35, seed + e + l * 5, style === 'clay' ? CLAY2 : WHITE, style === 'clay' ? 0.3 : 1); } }
      if (solid.size) out.solid.push(solid.kit()); if (stone.size) out.stone.push(stone.rock());
    }
  }
  return out;
}
