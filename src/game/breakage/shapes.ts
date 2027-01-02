// ===== What can break, and into what (plan step 2H) =====
// Every thing is built out of its own pieces from the start: a crate IS its panels, frame and load, a boulder IS its lumps. Nothing is swapped
// when it breaks, the pieces only begin to move. All designs are this game's own. Built once per world, at a radius of 2.3 m (`UNIT`).
import * as THREE from 'three/webgpu';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { dice, type Body } from './motion';

export const UNIT = 2.3, MOST = 32;
/** how a surface is drawn, see skin.ts */
export const PAINT = 0, METAL = 1, STONE = 2, WOOD = 3, ICE = 4, LAMP = 5, STRIPES = 6, CLOTH = 7, CRYSTAL = 8;
export type BreakKind = 'fracht' | 'faesser' | 'rohre' | 'stamm' | 'bojen' | 'eisblock' | 'kristall' | 'fels' | 'kranz' | 'gelaender' | 'kanister' | 'poller' | 'trockenhaus' | 'gestell' | 'wegfahne';
/** what comes out of it when it bursts */
export type Burst = 'fire' | 'steam' | 'light' | 'frost' | '';
export interface Shape { kind: BreakKind; geometry: THREE.InstancedBufferGeometry; bodies: Body[]; triangles: number; burst: Burst; /** the piece the fire or steam comes from */ source: number; /** colour of its dust */ dust: string }

interface Palette { paint: string[]; frame: string; wood: string; cloth: string; load: string; stone: string; ice: string }
const PALETTES: Record<string, Palette> = {
  desert: { paint: ['#a86f3a', '#5f7480', '#8d8064'], frame: '#4b4640', wood: '#8a6a48', cloth: '#b8a27c', load: '#7f3f2a', stone: '#a5714a', ice: '#9fc4dc' },
  mesa: { paint: ['#9c5a36', '#56707c', '#86795c'], frame: '#47413b', wood: '#7e5b3e', cloth: '#ad8f69', load: '#74382a', stone: '#9b5d3e', ice: '#9fc4dc' },
  ice: { paint: ['#b4552c', '#4f6b7d', '#a9a294'], frame: '#3f474e', wood: '#76624c', cloth: '#a89f8c', load: '#7c4430', stone: '#76828e', ice: '#a9d4ec' },
  crystal: { paint: ['#a9502f', '#5a6680', '#9d968c'], frame: '#40454f', wood: '#6f5d4b', cloth: '#9c96a4', load: '#6b4660', stone: '#848fa0', ice: '#8f7df0' },
  lava: { paint: ['#8b5230', '#4d5357', '#77695a'], frame: '#33302e', wood: '#54453a', cloth: '#71655a', load: '#6d3222', stone: '#3f3936', ice: '#8fa8b8' },
  malastare: { paint: ['#7d8a42', '#6b5a3a', '#5c6660'], frame: '#3f4238', wood: '#6f5b3f', cloth: '#8b8460', load: '#8a7a34', stone: '#6d6c59', ice: '#a5c8b0' },
  jungle: { paint: ['#6d7b4c', '#7b5d3b', '#566660'], frame: '#3d4037', wood: '#76573a', cloth: '#8d855f', load: '#7a4a2c', stone: '#63604f', ice: '#a5c8b0' },
  aquilaris: { paint: ['#c65f35', '#2f6c84', '#b9b29c'], frame: '#4b5558', wood: '#9a866a', cloth: '#a79a7c', load: '#c9a13d', stone: '#8b8577', ice: '#a9d4ec' },
  oovo: { paint: ['#a86c2c', '#7b8086', '#a5a49e'], frame: '#4a4d52', wood: '#77736b', cloth: '#918e88', load: '#5b6066', stone: '#6a6c71', ice: '#b7c6d8' },
};
export const paletteOf = (theme: string): Palette => PALETTES[theme] ?? PALETTES.desert;

/** what stands in the way on each world: the cargo of the place. `fels` is the small boulder of every world. */
export const CARGO: Record<string, BreakKind[]> = {
  desert: ['faesser', 'fracht'], mesa: ['fracht', 'faesser'], ice: ['eisblock', 'fracht'], crystal: ['kristall', 'eisblock'], lava: ['rohre', 'faesser'],
  malastare: ['faesser', 'rohre'], jungle: ['stamm', 'fracht'], aquilaris: ['bojen', 'fracht'], oovo: ['rohre', 'fracht'],
};

type V3 = [number, number, number];
interface Tri { p: number[]; n: number[]; t: V3; rough: number; kind: number; wear: number; glow: number }
const lin = (hex: string): V3 => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };

class Maker {
  readonly pieces: { tris: Tri[]; round: boolean; m: number }[] = []; private cur!: { tris: Tri[]; round: boolean; m: number }; readonly rnd: () => number;
  /** `bodies`: of the plain build. Where the pieces go must not depend on the graphics setting of a machine, so every setting moves the same bodies. */
  constructor(seed: number, readonly q: number, readonly pal: Palette, private bodies?: Body[]) { this.rnd = dice(seed); }
  /** begins a new piece */
  piece(m = 1, round = false) { this.cur = { tris: [], round, m }; this.pieces.push(this.cur); return this; }
  add(g: THREE.BufferGeometry, kind: number, colour: string, rough = 0.6, wear = 0.4, glow = 0, at?: THREE.Matrix4) {
    const f = g.index ? g.toNonIndexed() : g; if (at) f.applyMatrix4(at);
    this.cur.tris.push({ p: Array.from(f.attributes.position.array), n: Array.from(f.attributes.normal.array), t: lin(colour), rough, kind, wear, glow }); f.dispose(); if (f !== g) g.dispose(); return this;
  }
  box(w: number, h: number, d: number, x: number, y: number, z: number, kind: number, colour: string, o: { r?: V3; rough?: number; wear?: number; bevel?: number } = {}) {
    const b = Math.min(o.bevel ?? 0.035, w * 0.45, h * 0.45, d * 0.45);
    return this.add(this.block(w, h, d, b, this.q > 2 ? 2 : 1), kind, colour, o.rough, o.wear, 0, place(x, y, z, o.r));
  }
  /** a block with broken edges, on the lowest geometry setting a plain one */
  block(w: number, h: number, d: number, bevel: number, seg = 1): THREE.BufferGeometry { return this.q > 1 ? new RoundedBoxGeometry(w, h, d, seg, bevel) : new THREE.BoxGeometry(w, h, d); }
  /** turned round the y axis: profile of [radius, height] from bottom to top */
  lathe(prof: [number, number][], x: number, y: number, z: number, kind: number, colour: string, o: { r?: V3; rough?: number; wear?: number; glow?: number; seg?: number } = {}) {
    const g = new THREE.LatheGeometry(prof.map(([r, h]) => new THREE.Vector2(r, h)), o.seg ?? (this.q > 2 ? 28 : this.q > 1 ? 20 : 12)), f = g.toNonIndexed(); g.dispose(); // (hard rings: the edge of a hoop is an edge)
    return this.add(f, kind, colour, o.rough, o.wear, o.glow, place(x, y, z, o.r));
  }
  tube(a: V3, b: V3, r: number, kind: number, colour: string, rough = 0.5, seg = this.q > 2 ? 14 : 9) {
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length(), g = new THREE.CylinderGeometry(r, r, l, seg, 1);
    return this.add(g, kind, colour, rough, 0.4, 0, new THREE.Matrix4().compose(new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1)));
  }

  build(kind: BreakKind, burst: Burst, source: number, dust: string): Shape {
    if (this.pieces.length > MOST) throw new Error(`${kind}: ${this.pieces.length} pieces, at most ${MOST}`);
    const n = this.pieces.reduce((a, p) => a + p.tris.reduce((b, t) => b + t.p.length / 3, 0), 0), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), rest = new Float32Array(n * 3), tint = new Uint8Array(n * 4), mat = new Uint8Array(n * 4), part = new Float32Array(n), bodies: Body[] = []; let v = 0;
    if (this.bodies && this.bodies.length !== this.pieces.length) throw new Error(`${kind}: ${this.pieces.length} pieces, the plain build has ${this.bodies.length}`);
    this.pieces.forEach((p, k) => {
      const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const t of p.tris) for (let i = 0; i < t.p.length; i++) { const a = i % 3; lo[a] = Math.min(lo[a], t.p[i]); hi[a] = Math.max(hi[a], t.p[i]); }
      const know = this.bodies?.[k], c = know?.c ?? lo.map((a, i) => cent((a + hi[i]) / 2)) as V3, h = lo.map((a, i) => cent(Math.max(0.03, (hi[i] - a) / 2))) as V3;
      bodies.push(know ?? { c, h: p.round ? [Math.max(h[0], h[2]), h[1], Math.max(h[0], h[2])] : h, m: p.m, ...(p.round ? { round: true } : { feet: feet(p.tris, c) }) });
      for (const t of p.tris) for (let i = 0; i < t.p.length / 3; i++, v++) {
        for (let a = 0; a < 3; a++) { rest[v * 3 + a] = t.p[i * 3 + a]; pos[v * 3 + a] = t.p[i * 3 + a] - c[a]; nor[v * 3 + a] = t.n[i * 3 + a]; tint[v * 4 + a] = Math.round(Math.sqrt(Math.min(1, t.t[a])) * 255); }
        tint[v * 4 + 3] = Math.round(t.rough * 255); mat[v * 4] = t.kind * 16; mat[v * 4 + 1] = Math.round(t.wear * 255); mat[v * 4 + 2] = Math.round(t.glow * 255); part[v] = k;
      }
    });
    const g = new THREE.InstancedBufferGeometry(); g.name = `Bruch ${kind}`;
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('aRest', new THREE.BufferAttribute(rest, 3));
    g.setAttribute('aTint', new THREE.BufferAttribute(tint, 4, true)); g.setAttribute('aMat', new THREE.BufferAttribute(mat, 4, true)); g.setAttribute('aPiece', new THREE.BufferAttribute(part, 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    return { kind, geometry: g, bodies, triangles: n / 3, burst, source, dust };
  }
}
/** rounded, so that the last bit of an angle function cannot tell two machines apart */
const cent = (v: number) => Math.round(v * 1024) / 1024;
/** The outermost points of a piece in 26 directions: what it can stand on. A lump of rock lies on its own faces then, not on a box around it. */
function feet(tris: Tri[], c: V3): number[] {
  const out: number[] = [];
  for (let i = 0; i < 27; i++) { const d: V3 = [i % 3 - 1, Math.floor(i / 3) % 3 - 1, Math.floor(i / 9) - 1]; if (i === 13) continue; let best = -1e9, b: V3 = [0, 0, 0]; for (const t of tris) for (let v = 0; v < t.p.length; v += 3) { const s = t.p[v] * d[0] + t.p[v + 1] * d[1] + t.p[v + 2] * d[2]; if (s > best + 1e-6) { best = s; b = [t.p[v], t.p[v + 1], t.p[v + 2]]; } }
    const q = [cent(b[0] - c[0]), cent(b[1] - c[1]), cent(b[2] - c[2])]; let far = true; for (let v = 0; v < out.length && far; v += 3) far = (out[v] - q[0]) ** 2 + (out[v + 1] - q[1]) ** 2 + (out[v + 2] - q[2]) ** 2 > 0.006; if (far) out.push(...q); }
  return out;
}
function place(x: number, y: number, z: number, r?: V3) { const m = new THREE.Matrix4(); if (r) m.makeRotationFromEuler(new THREE.Euler(r[0], r[1], r[2])); return m.setPosition(x, y, z); }

// ---------------------------------------------------------------------------------------------------------------- lumps
interface Face { p: V3[]; n: V3 }
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const unit = (a: V3): V3 => { const l = Math.sqrt(dot(a, a)) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const boxFaces = (x: number, y0: number, y1: number, z: number): Face[] => {
  const c = (sx: number, sy: number, sz: number): V3 => [sx * x, sy > 0 ? y1 : y0, sz * z];
  return [{ n: [1, 0, 0], p: [c(1, -1, -1), c(1, 1, -1), c(1, 1, 1), c(1, -1, 1)] }, { n: [-1, 0, 0], p: [c(-1, -1, 1), c(-1, 1, 1), c(-1, 1, -1), c(-1, -1, -1)] }, { n: [0, 1, 0], p: [c(-1, 1, -1), c(-1, 1, 1), c(1, 1, 1), c(1, 1, -1)] },
    { n: [0, -1, 0], p: [c(-1, -1, 1), c(-1, -1, -1), c(1, -1, -1), c(1, -1, 1)] }, { n: [0, 0, 1], p: [c(1, -1, 1), c(1, 1, 1), c(-1, 1, 1), c(-1, -1, 1)] }, { n: [0, 0, -1], p: [c(-1, -1, -1), c(-1, 1, -1), c(1, 1, -1), c(1, -1, -1)] }];
};
/** keeps what lies behind the plane and closes the cut */
function cut(f: Face[], n: V3, d: number): Face[] {
  const out: Face[] = [], rim: V3[] = [];
  for (const face of f) {
    const p: V3[] = []; for (let i = 0; i < face.p.length; i++) {
      const a = face.p[i], b = face.p[(i + 1) % face.p.length], da = dot(a, n) - d, db = dot(b, n) - d; if (da <= 0) p.push(a);
      if ((da < 0 && db > 0) || (da > 0 && db < 0)) { const t = da / (da - db), q: V3 = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; p.push(q); rim.push(q); }
    }
    if (p.length > 2) out.push({ n: face.n, p });
  }
  if (rim.length > 2) {
    const c = rim.reduce<V3>((a, q) => [a[0] + q[0] / rim.length, a[1] + q[1] / rim.length, a[2] + q[2] / rim.length], [0, 0, 0]), u = unit(cross(n, Math.abs(n[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0])), w = cross(n, u);
    const by = rim.map(q => ({ q, a: Math.atan2(dot(sub(q, c), w), dot(sub(q, c), u)) })).sort((a, b) => a.a - b.a), p: V3[] = [];
    for (const { q } of by) { const l = p[p.length - 1]; if (!l || dot(sub(q, l), sub(q, l)) > 1e-8) p.push(q); } if (p.length > 2) out.push({ n, p });
  }
  return out;
}
/** Cells around random points: the lumps a body falls into. */
function crack(body: Face[], seeds: V3[]): Face[][] {
  return seeds.map((a, i) => { let f = body; for (let j = 0; j < seeds.length && f.length; j++) { if (j === i) continue; const n = unit(sub(seeds[j], a)), m: V3 = [(a[0] + seeds[j][0]) / 2, (a[1] + seeds[j][1]) / 2, (a[2] + seeds[j][2]) / 2]; f = cut(f, n, dot(m, n)); } return f; }).filter(f => f.length > 3);
}
/** Rough surface: every edge longer than `len` is halved, every point moves by the same rule wherever it lies – so lumps that touch still fit. */
function rough(f: Face[], len: number, move: (p: V3) => V3): THREE.BufferGeometry {
  const pos: number[] = [], nor: number[] = [];
  for (const face of f) {
    const tri: [V3, V3, V3][] = [], c = face.p.reduce<V3>((a, q) => [a[0] + q[0] / face.p.length, a[1] + q[1] / face.p.length, a[2] + q[2] / face.p.length], [0, 0, 0]);
    const split = (a: V3, b: V3, d: V3, k: number) => {
      const l = [sub(b, a), sub(d, b), sub(a, d)].map(e => dot(e, e)), m = Math.max(...l); if (k > 9 || m < len * len) { tri.push([a, b, d]); return; }
      const e = l.indexOf(m), [p, q, r] = e === 0 ? [a, b, d] : e === 1 ? [b, d, a] : [d, a, b], h: V3 = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2]; split(p, h, r, k + 1); split(h, q, r, k + 1);
    };
    for (let i = 0; i < face.p.length; i++) split(c, face.p[i], face.p[(i + 1) % face.p.length], 0);
    const key = (p: V3) => `${Math.round(p[0] * 2e3)},${Math.round(p[1] * 2e3)},${Math.round(p[2] * 2e3)}`, sum = new Map<string, V3>(), done: [V3, V3, V3][] = [];
    for (const t of tri) { const m = t.map(move) as [V3, V3, V3], n = cross(sub(m[1], m[0]), sub(m[2], m[0])); if (dot(n, face.n) < 0) { n[0] = -n[0]; n[1] = -n[1]; n[2] = -n[2]; [m[1], m[2]] = [m[2], m[1]]; [t[1], t[2]] = [t[2], t[1]]; } done.push(m); for (const q of t) { const s = sum.get(key(q)); if (s) { s[0] += n[0]; s[1] += n[1]; s[2] += n[2]; } else sum.set(key(q), [...n]); } }
    done.forEach((m, i) => m.forEach((q, k) => { pos.push(...q); nor.push(...unit(sum.get(key(tri[i][k]))!)); }));
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g;
}
const hash = (x: number, y: number, z: number) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function noise(x: number, y: number, z: number) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), s = (t: number) => t * t * (3 - 2 * t), u = s(x - i), v = s(y - j), w = s(z - k), l = (a: number, b: number, t: number) => a + (b - a) * t, h = (a: number, b: number, c: number) => hash(i + a, j + b, k + c);
  return l(l(l(h(0, 0, 0), h(1, 0, 0), u), l(h(0, 1, 0), h(1, 1, 0), u), v), l(l(h(0, 0, 1), h(1, 0, 1), u), l(h(0, 1, 1), h(1, 1, 1), u), v), w) - 0.5;
}
const shake = (amp: number, f: number) => ([x, y, z]: V3): V3 => { const a = (o: number) => (noise(x * f + o, y * f + 3.1, z * f + o * 1.7) + 0.5 * noise(x * f * 2.3 + o, y * f * 2.3, z * f * 2.3 + 7)) * amp; return [x + a(11.3), y + a(37.1), z + a(71.9)]; };

// ---------------------------------------------------------------------------------------------------------------- shared parts
/** Two boards with stripes across the way and a lamp on a post: seen from far, the same on every world, and they come off as pieces of their own. */
function warning(k: Maker, y: number, deep: number, wide = 2.6) {
  for (const s of [-1, 1]) {
    k.piece(0.7).box(wide, 0.62, 0.07, 0, y, s * deep, STRIPES, '#e0a21c', { rough: 0.5, wear: 0.55, bevel: 0.02 });
    for (const x of [-wide * 0.34, wide * 0.34]) k.box(0.1, 1.0, 0.08, x, y - 0.05, s * (deep - 0.07), METAL, k.pal.frame, { rough: 0.5 });
  }
}
function lamp(k: Maker, x: number, z: number, y0: number, y1: number) {
  k.piece(0.55).tube([x, y0, z], [x, y1, z], 0.06, METAL, k.pal.frame, 0.45);
  k.lathe([[0.001, 0], [0.17, 0], [0.2, 0.05], [0.2, 0.11], [0.12, 0.15]], x, y1 - 0.06, z, METAL, k.pal.frame, { rough: 0.45 });
  k.lathe([[0.27, 0], [0.3, 0.04], [0.3, 0.4], [0.24, 0.52], [0.001, 0.56]], x, y1 + 0.08, z, LAMP, '#ff7a12', { rough: 0.3, glow: 1 });
  for (const h of [0.12, 0.26, 0.4]) k.lathe([[0.31, 0], [0.345, 0.012], [0.345, 0.03], [0.31, 0.042]], x, y1 + 0.08 + h, z, METAL, '#2a2c2f', { rough: 0.5 });
}
/** a crate of planks or sheet: corner frame and four walls, a lid – each comes off alone */
function crate(k: Maker, w: number, h: number, d: number, x: number, y: number, z: number, ry: number, colour: string, wood: boolean) {
  const m = (px: number, pz: number): [number, number] => [x + px * Math.cos(ry) + pz * Math.sin(ry), z - px * Math.sin(ry) + pz * Math.cos(ry)], kind = wood ? WOOD : PAINT, t = 0.09, f = 0.13;
  const wall = (len: number, off: number, a: number) => {
    k.piece(1); const [cx, cz] = m(Math.sin(a) * off, Math.cos(a) * off), n = Math.max(2, Math.round(h / 0.42));
    for (let i = 0; i < n; i++) k.add(k.block(len - 0.05, h / n - 0.025, t, 0.014), kind, colour, wood ? 0.8 : 0.52, 0.5, 0, place(cx, y + (i + 0.5) * h / n, cz, [0, ry + a, 0]));
    for (const s of [-1, 1]) { const q = m(Math.sin(a) * (off + 0.03) + Math.cos(a) * s * (len / 2 - f / 2), Math.cos(a) * (off + 0.03) - Math.sin(a) * s * (len / 2 - f / 2)); k.add(k.block(f, h + 0.04, t + 0.08, 0.02), METAL, k.pal.frame, 0.5, 0.6, 0, place(q[0], y + h / 2, q[1], [0, ry + a, 0])); }
    const bar = m(Math.sin(a) * (off + 0.05), Math.cos(a) * (off + 0.05)); k.add(k.block(len * 0.98, 0.1, 0.05, 0.015), METAL, k.pal.frame, 0.5, 0.6, 0, place(bar[0], y + h * 0.5, bar[1], [0, ry + a, 0]));
  };
  wall(w, d / 2, 0); wall(w, d / 2, Math.PI); wall(d, w / 2, Math.PI / 2); wall(d, w / 2, -Math.PI / 2);
  k.piece(1.1).box(w + 0.05, 0.1, d + 0.05, x, y + h + 0.05, z, kind, colour, { r: [0, ry, 0], rough: wood ? 0.8 : 0.52, wear: 0.6 });
  for (const s of [-0.32, 0.32]) k.box(w + 0.09, 0.06, 0.16, ...((q: [number, number]) => [q[0], y + h + 0.12, q[1]] as V3)(m(0, s * d)), METAL, k.pal.frame, { r: [0, ry, 0], rough: 0.5 });
}
function pallet(k: Maker, w: number, d: number) {
  for (const s of [-1, 0, 1]) {
    k.piece(1); for (const x of [-0.37, 0, 0.37]) k.box(w * 0.2, 0.07, d * 0.32, x * w, 0.24, s * d * 0.33, WOOD, k.pal.wood, { rough: 0.85, bevel: 0.012 });
    k.box(w, 0.08, d * 0.09, 0, 0.17, s * d * 0.33, WOOD, k.pal.wood, { rough: 0.85, bevel: 0.012 }); for (const x of [-0.4, 0, 0.4]) k.box(0.22, 0.14, 0.22, x * w, 0.07, s * d * 0.33, WOOD, k.pal.wood, { rough: 0.9, bevel: 0.015 });
  }
}
const drum = (r: number, h: number): [number, number][] => { const p: [number, number][] = [[0.001, 0.03], [r * 0.9, 0.03], [r * 0.92, 0], [r, 0], [r, 0.03]]; for (const y of [0.33, 0.67]) p.push([r * 0.985, h * y - 0.045], [r * 1.035, h * y - 0.02], [r * 1.035, h * y + 0.02], [r * 0.985, h * y + 0.045]); p.push([r, h - 0.03], [r, h], [r * 0.92, h], [r * 0.9, h - 0.03], [0.001, h - 0.03]); return p; };

// ---------------------------------------------------------------------------------------------------------------- the things
const BUILD: Record<BreakKind, (k: Maker) => Shape> = {
  /** cargo on a pallet: one large crate with canisters inside, a small one on top, a bale under a sheet beside it */
  fracht: k => {
    const [a, b, c] = k.pal.paint; pallet(k, 3.2, 3.0); crate(k, 2.15, 1.75, 1.9, -0.32, 0.29, 0.1, 0.06, a, false); crate(k, 1.35, 1.0, 1.2, -0.15, 2.16, -0.05, -0.32, k.pal.wood, true);
    for (const [x, z] of [[-0.8, -0.3], [-0.1, 0.4], [0.2, -0.35]]) k.piece(0.9, true).lathe(drum(0.27, 0.86), x, 0.32, z, METAL, k.pal.load, { rough: 0.42, seg: 16 });
    k.piece(1.6).box(0.95, 1.35, 1.7, 1.28, 0.98, 0.12, CLOTH, k.pal.cloth, { r: [0, -0.09, 0], rough: 0.9, bevel: 0.2 }); for (const z of [-0.4, 0.45]) k.box(0.99, 1.39, 0.06, 1.28, 0.98, 0.12 + z, CLOTH, b, { r: [0, -0.09, 0], rough: 0.8, bevel: 0.02 });
    k.piece(1.2).box(0.8, 0.55, 0.9, 1.25, 1.95, -0.2, PAINT, c, { r: [0, 0.4, 0], rough: 0.5, bevel: 0.05 }).box(0.84, 0.06, 0.94, 1.25, 1.95, -0.2, METAL, k.pal.frame, { r: [0, 0.4, 0], rough: 0.5 });
    warning(k, 1.2, 1.3); lamp(k, -1.35, 0, 0.25, 4.1); return k.build('fracht', '', 0, k.pal.cloth);
  },
  /** drums on a pallet, two rows high; one of them is under pressure */
  faesser: k => {
    pallet(k, 3.3, 3.0); const [a, b, c] = k.pal.paint, r = 0.56, h = 1.45;
    const spots: [number, number, number, string][] = [[-1.02, 0.3, -0.72, a], [0.08, 0.3, -0.78, b], [1.14, 0.3, -0.66, a], [-1.06, 0.3, 0.56, b], [0.02, 0.3, 0.52, a], [1.1, 0.3, 0.6, c], [-0.5, 1.77, -0.1, a], [0.62, 1.77, -0.06, k.pal.load]];
    for (const [x, y, z, col] of spots) k.piece(1.5, true).lathe(drum(r, h), x, y, z, PAINT, col, { rough: 0.45, wear: 0.62 }).lathe([[0.001, 0], [0.09, 0], [0.09, 0.05], [0.05, 0.07], [0.001, 0.07]], x + 0.22, y + h - 0.03, z + 0.18, METAL, '#777c80', { rough: 0.35, seg: 10 });
    for (const y of [1.0, 2.5]) { k.piece(0.4); const w = y > 2 ? 1.18 : 1.72, d = y > 2 ? 0.62 : 1.36; for (const s of [-1, 1]) { k.box(w * 2, 0.09, 0.025, 0, y, s * d, CLOTH, '#c9812a', { rough: 0.75, bevel: 0.01 }); k.box(0.025, 0.09, d * 2, s * w, y, 0, CLOTH, '#c9812a', { rough: 0.75, bevel: 0.01 }); } }
    warning(k, 1.45, 1.46); lamp(k, 0, 1.2, 0.25, 4.2); return k.build('faesser', 'fire', 9 + 1, k.pal.cloth);
  },
  /** a bundle of pipes in cradles with a valve block, still under steam */
  rohre: k => {
    const [a, , c] = k.pal.paint; for (const x of [-1.25, 1.25]) { k.piece(1.6).box(0.26, 0.24, 3.1, x, 0.12, 0, METAL, k.pal.frame, { rough: 0.6 }); for (const s of [-1, 1]) k.box(0.2, 2.3, 0.2, x, 1.2, s * 1.42, METAL, k.pal.frame, { rough: 0.6, r: [s * 0.05, 0, 0] }); }
    const R = 0.42, rows: [number, number][] = [[-0.92, 0.68], [0, 0.68], [0.92, 0.68], [-0.46, 1.48], [0.46, 1.48], [0, 2.28]];
    rows.forEach(([z, y], i) => { const len = 4.1 - (i % 3) * 0.22; k.piece(1.7, true); k.lathe([[R * 0.8, -len / 2], [R * 1.22, -len / 2], [R * 1.22, -len / 2 + 0.12], [R, -len / 2 + 0.13], [R, len / 2 - 0.13], [R * 1.22, len / 2 - 0.12], [R * 1.22, len / 2], [R * 0.8, len / 2], [R * 0.78, len / 2 - 0.5], [R * 0.78, -len / 2 + 0.5], [R * 0.8, -len / 2]], 0, y, z, i % 2 ? PAINT : METAL, i % 2 ? a : '#8b8f92', { rough: 0.42, wear: 0.6, r: [0, 0, Math.PI / 2] }); });
    k.piece(1.4).box(0.7, 0.75, 0.7, 0.9, 2.95, 0.1, PAINT, c, { rough: 0.5 }).lathe([[0.001, 0], [0.09, 0], [0.09, 0.4], [0.001, 0.4]], 0.9, 3.32, 0.1, METAL, '#90949a', { seg: 10 }).add(new THREE.TorusGeometry(0.3, 0.045, 7, 18).rotateX(Math.PI / 2), PAINT, '#b8321c', 0.45, 0.5, 0, place(0.9, 3.7, 0.1)).tube([0.62, 3.7, 0.1], [1.18, 3.7, 0.1], 0.03, PAINT, '#b8321c');
    warning(k, 1.2, 1.62, 2.8); lamp(k, -1.25, 1.42, 2.3, 4.3); return k.build('rohre', 'steam', 7, k.pal.stone);
  },
  /** felled logs between stakes */
  stamm: k => {
    for (const x of [-1.2, 1.2]) { k.piece(1.5).box(0.28, 0.26, 3.2, x, 0.13, 0, WOOD, k.pal.wood, { rough: 0.9 }); for (const s of [-1, 1]) k.tube([x, 0.2, s * 1.42], [x, 2.5, s * 1.56], 0.1, WOOD, k.pal.wood, 0.9); }
    const rows: [number, number, number][] = [[-0.92, 0.76, 0.5], [0.08, 0.72, 0.46], [1.0, 0.75, 0.48], [-0.42, 1.62, 0.47], [0.55, 1.6, 0.45], [0.06, 2.44, 0.46]];
    for (const [z, y, r] of rows) { const len = 4 + k.rnd() * 0.5, q = 1 + k.rnd() * 0.08, w = [0, 0.3, 0.62, 1].map(t => [r * (1 + (k.rnd() - 0.5) * 0.12) * (1 - t * 0.1) * q, -len / 2 + len * t] as [number, number]);
      k.piece(1.8, true).lathe(w, 0, y, z, WOOD, '#5c4630', { rough: 0.95, wear: 0.2, r: [0, 0, Math.PI / 2 + (k.rnd() - 0.5) * 0.03], seg: k.q > 1 ? 18 : 11 }); for (const e of [0, 3]) k.lathe(e ? [[w[3][0], 0], [w[3][0] * 0.94, 0.02], [0.001, 0.02]] : [[0.001, -0.02], [w[0][0] * 0.94, -0.02], [w[0][0], 0]], e ? -len / 2 : len / 2, y, z, WOOD, '#b38a5a', { rough: 0.85, wear: 0.1, r: [0, 0, Math.PI / 2] }); }
    for (const x of [-0.55, 0.6]) { k.piece(0.4); const line: V3[] = [[x, 0.3, -1.52], [x, 1.35, -1.5], [x, 2.2, -0.86], [x, 2.96, -0.16], [x, 2.96, 0.28], [x, 2.1, 1.02], [x, 1.3, 1.54], [x, 0.3, 1.56]]; for (let i = 1; i < line.length; i++) k.tube(line[i - 1], line[i], 0.045, CLOTH, k.pal.cloth, 0.95, 7); }
    warning(k, 1.3, 1.66, 2.5); lamp(k, 1.2, -1.5, 2.3, 4.2); return k.build('stamm', '', 0, '#6b5638');
  },
  /** floats, a net crate and a coil of line */
  bojen: k => {
    pallet(k, 3.2, 3.0); const [a, b, c] = k.pal.paint; crate(k, 1.7, 1.15, 1.5, -0.62, 0.29, 0.2, 0.1, b, false);
    const ball: [number, number][] = [[0.001, 0], [0.24, 0.03], [0.46, 0.18], [0.58, 0.42], [0.6, 0.66], [0.52, 0.92], [0.34, 1.12], [0.14, 1.2], [0.13, 1.32], [0.001, 1.34]];
    for (const [x, y, z, col] of [[0.86, 0.3, -0.75, a], [0.98, 0.3, 0.6, c], [-0.95, 1.58, -0.25, a], [-0.1, 1.58, 0.45, k.pal.load], [0.72, 1.52, -0.1, a]] as [number, number, number, string][]) { k.piece(0.7, true).lathe(ball, x, y, z, PAINT, col, { rough: 0.38, wear: 0.4 }); k.lathe([[0.605, 0], [0.625, 0.02], [0.625, 0.16], [0.605, 0.18]], x, y + 0.5, z, PAINT, '#d8d2bf', { rough: 0.45 }); }
    k.piece(0.9); for (let i = 0; i < 4; i++) k.add(new THREE.TorusGeometry(0.42 - (i % 2) * 0.05, 0.075, 7, 22).rotateX(Math.PI / 2), CLOTH, k.pal.cloth, 0.9, 0.2, 0, place(-1.05, 0.36 + i * 0.14, -1.0));
    k.piece(0.5); for (let i = 0; i < 5; i++) k.box(0.03, 0.03, 2.5, -1.4 + i * 0.4, 1.5, 0.1, CLOTH, '#4f5c52', { rough: 0.95, bevel: 0.008, r: [0, 0.35, 0] }).box(2.2, 0.03, 0.03, -0.55, 1.52, -0.8 + i * 0.42, CLOTH, '#4f5c52', { rough: 0.95, bevel: 0.008, r: [0, 0.35, 0] });
    warning(k, 1.0, 1.45); lamp(k, 0.2, 1.25, 0.25, 4.0); return k.build('bojen', '', 0, k.pal.cloth);
  },
  /** House of the tree people on four posts: seed pods dry under a steep roof of bark in two layers, the walls are woven reed. Own design */
  trockenhaus: k => {
    const W = k.pal.wood, reed = '#9a8350', bark = '#5b4630', dark = '#3f3122', [a] = k.pal.paint;
    for (const [x, z] of [[-1.5, -1.25], [1.5, -1.3], [-1.45, 1.3], [1.5, 1.25]]) k.piece(1.3).tube([x * 1.1, -0.3, z * 1.1], [x, 2.95, z], 0.1, WOOD, dark, 0.9).tube([x * 0.99, 0.72, z * 0.99], [x * 0.3, 0.66, z * 1.02], 0.055, WOOD, W, 0.9);
    for (let i = 0; i < 4; i++) { k.piece(1.2); for (const e of [-1, 1]) k.box(0.4, 0.07, 3.0 + (i % 2) * 0.14, -1.24 + i * 0.83 + e * 0.205, 0.82, 0, WOOD, i % 2 ? W : bark, { rough: 0.95, wear: 0.3, bevel: 0.02 }); }
    for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { k.piece(0.6).box(0.07, 1.5, 1.24, s * 1.47, 1.66, -0.64 + i * 1.28, CLOTH, reed, { rough: 0.95, bevel: 0.02 }); for (const h of [-0.72, 0, 0.72]) k.box(0.11, 0.07, 1.28, s * 1.48, 1.66 + h, -0.64 + i * 1.28, WOOD, dark, { rough: 0.9, bevel: 0.02 }); }
    for (const s of [-1, 1]) k.piece(0.6).box(1.42, 1.5, 0.07, s * 0.73, 1.66, -1.3, CLOTH, reed, { rough: 0.95, bevel: 0.02 }).box(1.44, 0.07, 0.11, s * 0.73, 2.36, -1.31, WOOD, dark, { rough: 0.9, bevel: 0.02 });
    k.piece(0.3).box(0.86, 1.34, 0.03, -0.36, 1.66, 1.33, CLOTH, k.pal.load, { rough: 0.9, bevel: 0.01, r: [0.05, 0, 0.04] }).box(0.86, 0.14, 0.034, -0.36, 1.3, 1.345, CLOTH, a, { rough: 0.9, bevel: 0.01, r: [0.05, 0, 0.04] });
    for (const s of [-1, 1]) for (let i = 0; i < 2; i++) for (const up of [0, 1]) { k.piece(0.9); const z = -0.86 + i * 1.72, y = up ? 3.98 : 3.16, x = s * (up ? 0.58 : 1.36), n = k.q > 1 ? 6 : 3; for (let q = 0; q < n; q++) k.box(1.3, 0.055, 1.74 / n + 0.03, x + (k.rnd() - 0.5) * 0.06, y + (k.rnd() - 0.5) * 0.04, z + (q - (n - 1) / 2) * 1.74 / n, WOOD, q % 2 ? bark : dark, { rough: 0.97, wear: 0.2, bevel: 0.018, r: [(k.rnd() - 0.5) * 0.05, 0, -s * 0.79] }); }
    k.piece(1.1).tube([0, 4.5, -2.0], [0, 4.42, 2.1], 0.085, WOOD, dark, 0.9); for (const z of [-1.9, 2.0]) for (const s of [-1, 1]) k.tube([0, 4.36, z], [s * 0.42, 4.98, z * 1.04], 0.05, WOOD, W, 0.9);
    k.piece(0.7); for (const s of [-1, 1]) k.tube([0.62 + s * 0.24, -0.1, 2.15], [0.62 + s * 0.22, 0.95, 1.5], 0.045, WOOD, W, 0.9); for (let i = 0; i < 4; i++) k.tube([0.38, 0.1 + i * 0.25, 2.03 - i * 0.155], [0.86, 0.1 + i * 0.25, 2.03 - i * 0.155], 0.035, WOOD, bark, 0.9);
    const pod: [number, number][] = [[0.001, 0], [0.12, 0.05], [0.2, 0.2], [0.19, 0.36], [0.1, 0.5], [0.03, 0.56], [0.001, 0.57]];
    for (const [x, y, z, c] of [[-0.9, 2.02, 1.5, a], [1.0, 1.9, 1.52, k.pal.load], [0.5, 2.1, 1.5, a]] as [number, number, number, string][]) k.piece(0.4, true).lathe(pod, x, y, z, PAINT, c, { rough: 0.6, seg: 12 });
    k.piece(0.4, true).lathe([[0.001, 0], [0.13, 0.02], [0.16, 0.16], [0.12, 0.3], [0.001, 0.34]], 1.28, 2.2, 1.5, LAMP, '#ffb45e', { rough: 0.3, glow: 0.7, seg: 12 });
    return k.build('trockenhaus', '', 0, '#7d6a48');
  },
  /** Rack where cloth and leaves hang to dry, baskets under it. Own design */
  gestell: k => {
    const W = k.pal.wood, dark = '#43352a', [a, b, c] = k.pal.paint;
    for (const x of [-1.95, 1.95]) for (const s of [-1, 1]) k.piece(0.9).tube([x, -0.25, s * 0.95], [x * 0.98, 3.45, -s * 0.16], 0.075, WOOD, dark, 0.9);
    for (const [y, z] of [[3.1, 0], [2.25, 0.34], [2.25, -0.34]]) k.piece(0.9).tube([-2.25, y, z], [2.25, y + 0.05, z], 0.055, WOOD, W, 0.9);
    [[-1.35, a, 1.75], [-0.62, k.pal.cloth, 1.3], [0.1, k.pal.load, 1.9], [0.78, b, 1.45], [1.4, k.pal.cloth, 1.7]].forEach(([x, col, h], i) => k.piece(0.25).box(0.56, h as number, 0.03, x as number, 3.08 - (h as number) / 2, 0.05 * (i % 2 ? 1 : -1), CLOTH, col as string, { rough: 0.92, bevel: 0.01, r: [0.06 * (i % 2 ? 1 : -1), 0, 0] }));
    [[-1.2, 0.5, c], [-0.2, -0.45, k.pal.load], [0.95, 0.42, a]].forEach(([x, z, col]) => k.piece(0.6, true).lathe([[0.001, 0], [0.3, 0.02], [0.4, 0.3], [0.37, 0.52], [0.33, 0.52], [0.001, 0.46]], x as number, 0.02, z as number, CLOTH, '#8d7447', { rough: 0.95, seg: 14 }).lathe([[0.001, 0], [0.3, 0.02], [0.2, 0.14], [0.001, 0.18]], x as number, 0.47, z as number, PAINT, col as string, { rough: 0.7, seg: 12 }));
    return k.build('gestell', '', 0, '#7d6a48');
  },
  /** Flag on a bent pole that shows the way at night and in the mist: torn off by the wind of a pod, it costs nothing. Own design */
  wegfahne: k => {
    const [a] = k.pal.paint; k.piece(0.8).tube([0, -0.3, 0], [0.05, 1.7, 0], 0.045, WOOD, '#43352a', 0.9).tube([0.05, 1.68, 0], [0.34, 3.5, 0], 0.035, WOOD, k.pal.wood, 0.9);
    for (let i = 0; i < 3; i++) k.piece(0.2).box(0.05 + 0.5 - i * 0.07, 0.62, 0.022, 0.42 + i * -0.07, 3.06 - i * 0.6, 0.02 * (i - 1), CLOTH, i === 1 ? k.pal.cloth : i ? a : k.pal.load, { rough: 0.92, bevel: 0.008, r: [0.07 * (i - 1), 0.1 * i, 0.16] });
    return k.build('wegfahne', '', 0, '#7d6a48');
  },
  /** sawn blocks of ice, each with its own cracks */
  eisblock: k => {
    const blocks: [number, number, number, number, number, number, number, number][] = [[1.0, 0.02, 1.32, 0.86, -0.98, 0.05, 0.06, 6], [0.92, 0.02, 1.26, 0.9, 1.02, -0.05, -0.05, 5], [1.12, 1.33, 2.5, 0.84, -0.1, 0.06, 0.24, 6], [0.62, 2.51, 3.3, 0.6, 0.16, -0.02, -0.3, 4]], len = k.q > 2 ? 0.26 : k.q > 1 ? 0.36 : 0.6;
    for (const [w, y0, y1, d, x, z, ry, n] of blocks) {
      const seeds = Array.from({ length: n }, (): V3 => [(k.rnd() * 2 - 1) * w * 0.8, y0 + k.rnd() * (y1 - y0), (k.rnd() * 2 - 1) * d * 0.8]); let body = boxFaces(w, y0, y1, d); for (let i = 0; i < 5; i++) { const nn = unit([k.rnd() - 0.5, (k.rnd() - 0.3) * 0.9, k.rnd() - 0.5]); body = cut(body, nn, dot(nn, [0, (y0 + y1) / 2, 0]) + (w * Math.abs(nn[0]) + d * Math.abs(nn[2]) + (y1 - y0) / 2 * Math.abs(nn[1])) * 0.88); }
      for (const f of crack(body, seeds)) k.piece(1.3).add(rough(f, len, shake(0.07, 1.9)), ICE, k.pal.ice, 0.16, 0.5, 0, place(x, 0, z, [0, ry, 0]));
    }
    k.piece(0.5); for (const s of [-1, 1]) k.box(0.05, 0.1, 2.0, s * 1.95, 0.9, 0, CLOTH, '#c9812a', { rough: 0.8, bevel: 0.01 }); k.box(3.9, 0.1, 0.05, 0, 0.9, 0.98, CLOTH, '#c9812a', { rough: 0.8, bevel: 0.01 }).box(3.9, 0.1, 0.05, 0, 0.9, -0.96, CLOTH, '#c9812a', { rough: 0.8, bevel: 0.01 });
    warning(k, 1.75, 1.0, 1.9); lamp(k, -1.6, 0, 1.0, 4.2); return k.build('eisblock', 'frost', 0, '#dfeaf2');
  },
  /** crystals grown out of a broken floor; they snap across and glow while they do */
  kristall: k => {
    const len = k.q > 2 ? 0.3 : 0.5; let floor = boxFaces(1.75, -0.3, 0.5, 1.7); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + k.rnd() * 0.4, n = unit([Math.cos(a), 0.55 + k.rnd() * 0.4, Math.sin(a)]); floor = cut(floor, n, 1.32 + k.rnd() * 0.16); }
    for (const f of crack(floor, [[-0.8, 0.1, -0.5], [0.8, 0.1, -0.6], [0.1, 0.1, 0.9], [-0.9, 0, 0.8], [0.9, 0, 0.6]])) k.piece(1.8).add(rough(f, len, shake(0.16, 1.7)), STONE, k.pal.stone, 0.9, 0.3);
    const grown: [number, number, number, number, number, number][] = [[0, 0.05, 0.62, 3.7, 0.05, 0.02], [-0.72, -0.4, 0.42, 2.6, -0.3, -0.18], [0.75, -0.3, 0.45, 2.9, 0.28, -0.12], [0.35, 0.8, 0.4, 2.2, 0.12, 0.36], [-0.6, 0.65, 0.34, 1.9, -0.28, 0.3], [0.1, -0.95, 0.33, 1.8, 0.02, -0.42]];
    grown.forEach(([x, z, r, h, lx, lz], i) => {
      let c = boxFaces(r * 1.4, -0.25, h, r * 1.4); const t0 = k.rnd(); for (let a = 0; a < 6; a++) { const w = (a + t0) / 6 * 6.283; c = cut(c, [Math.cos(w), 0, Math.sin(w)], r * (0.86 + k.rnd() * 0.16)); const n = unit([Math.cos(w), 0.62, Math.sin(w)]); c = cut(c, n, n[1] * h * (0.93 + k.rnd() * 0.08)); }
      const cuts = i < 3 ? [0.32, 0.66] : [0.45]; let rest = c; const parts: Face[][] = []; for (const q of cuts) { const n = unit([(k.rnd() - 0.5) * 0.9, 1, (k.rnd() - 0.5) * 0.9]), d = n[1] * h * q; parts.push(cut(rest, n, d)); rest = cut(rest, [-n[0], -n[1], -n[2]], -d); } parts.push(rest);
      for (const f of parts) if (f.length > 3) k.piece(1).add(rough(f, 9, p => p), CRYSTAL, k.pal.ice, 0.1, 0.3, 0.6, place(x, 0.2, z, [lz, t0, -lx]));
    });
    warning(k, 0.55, 1.75, 2.0); lamp(k, -1.7, 0.6, 0.0, 3.4); return k.build('kristall', 'light', 0, '#cfd3f4');
  },
  /** a small boulder and the lumps it falls into */
  fels: k => {
    let b = boxFaces(1.95, -0.6, 3.2, 1.95); for (let i = 0; i < 26; i++) { const n = unit([k.rnd() * 2 - 1, k.rnd() * 1.3 - 0.06, k.rnd() * 2 - 1]), c: V3 = [0, 0.95, 0]; b = cut(b, n, dot(n, c) + Math.sqrt((n[0] * 1.9) ** 2 + (n[1] * 1.8) ** 2 + (n[2] * 1.85) ** 2) * (0.86 + k.rnd() * 0.14)); }
    const seeds: V3[] = Array.from({ length: 15 }, () => { const a = k.rnd() * 6.283, r = 1.75 * Math.sqrt(k.rnd()); return [Math.cos(a) * r, -0.2 + k.rnd() * 2.9, Math.sin(a) * r]; }), len = k.q > 2 ? 0.25 : k.q > 1 ? 0.35 : 0.6;
    for (const f of crack(b, seeds)) k.piece(1.5).add(rough(f, len, shake(0.34, 1.15)), STONE, k.pal.stone, 0.9, 0.3);
    k.piece(0.5).box(1.5, 0.5, 0.06, 0, 2.05, 1.72, STRIPES, '#e0a21c', { rough: 0.5, wear: 0.6, r: [-0.32, 0, 0] }); k.piece(0.5).box(1.5, 0.5, 0.06, 0, 2.05, -1.72, STRIPES, '#e0a21c', { rough: 0.5, wear: 0.6, r: [0.32, 0, 0] });
    lamp(k, 0.15, 0.1, 2.4, 3.9); return k.build('fels', '', 0, k.pal.stone);
  },
  /** collar and lamps of a rock pillar: that one does not break */
  kranz: k => {
    k.piece(9).lathe([[2.3, 2.05], [2.46, 2.09], [2.46, 2.81], [2.3, 2.85]], 0, 0, 0, STRIPES, '#e0a21c', { rough: 0.5, wear: 0.6 }); for (const y of [2.0, 2.84]) k.lathe([[2.32, 0], [2.52, 0.02], [2.52, 0.1], [2.32, 0.12]], 0, y, 0, METAL, k.pal.frame, { rough: 0.5 });
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, x = Math.cos(a) * 2.42, z = Math.sin(a) * 2.42; k.lathe([[0.27, 0], [0.3, 0.04], [0.3, 0.4], [0.24, 0.52], [0.001, 0.56]], x, 2.98, z, LAMP, '#ff9a24', { rough: 0.3, glow: 1 }); for (const h of [0.12, 0.26, 0.4]) k.lathe([[0.31, 0], [0.345, 0.012], [0.345, 0.03], [0.31, 0.042]], x, 2.98 + h, z, METAL, '#2a2c2f', { rough: 0.5 }); }
    return k.build('kranz', '', 0, k.pal.stone);
  },
  /** 4 m of guard rail and its post, along z, the middle of the rail at 0 (trackDetail.ts draws the whole ones) */
  gelaender: k => {
    for (const y of [0.58, 1.12]) for (const s of [-1, 1]) { k.piece(0.9).box(0.12, 0.31, 1.98, 0, y, s * 1.0, METAL, '#8f959b', { rough: 0.36, wear: 0.8, bevel: 0.04, r: [0, s * 0.05, s * 0.06] }).box(0.05, 0.12, 0.16, 0.05, y, s * 0.12, METAL, k.pal.frame, { rough: 0.5 }); if (y > 1) k.box(0.05, 0.03, 1.9, 0, y + 0.17, s * 1.0, PAINT, k.pal.paint[0], { rough: 0.5, bevel: 0.01 }); }
    k.piece(1.1).box(0.18, 1.44, 0.22, 0.12, 0.72, 0, METAL, k.pal.frame, { rough: 0.55, wear: 0.7 }).box(0.42, 0.08, 0.36, 0.18, 0.04, 0, METAL, k.pal.frame, { rough: 0.55 }).box(0.1, 0.95, 0.12, 0.34, 0.44, 0, METAL, k.pal.frame, { rough: 0.55, r: [0, 0, 0.42] });
    return k.build('gelaender', '', 0, k.pal.cloth);
  },
  /** light things that stand beside it: the wake of a boost is enough to tip them */
  kanister: k => { const c = k.pal.paint[1]; k.piece(0.45).box(0.62, 0.86, 0.36, 0, 0.45, 0, PAINT, c, { rough: 0.45, wear: 0.6, bevel: 0.07 }).box(0.4, 0.5, 0.4, 0, 0.42, 0, PAINT, c, { rough: 0.45, wear: 0.5, bevel: 0.05 }).tube([-0.2, 0.98, 0], [0.2, 0.98, 0], 0.035, METAL, k.pal.frame).tube([-0.2, 0.86, 0], [-0.2, 0.99, 0], 0.03, METAL, k.pal.frame).tube([0.2, 0.86, 0], [0.2, 0.99, 0], 0.03, METAL, k.pal.frame).lathe([[0.001, 0], [0.075, 0], [0.075, 0.1], [0.001, 0.1]], 0.2, 0.86, 0.1, METAL, '#8d9194', { seg: 10 }); return k.build('kanister', '', 0, k.pal.cloth); },
  poller: k => { k.piece(0.4).lathe([[0.001, 0], [0.42, 0], [0.42, 0.07], [0.3, 0.12], [0.2, 0.16], [0.13, 0.9], [0.12, 1.02], [0.001, 1.02]], 0, 0, 0, STRIPES, '#e0a21c', { rough: 0.55, wear: 0.5, seg: 14 }).lathe([[0.13, 0], [0.145, 0.03], [0.145, 0.2], [0.1, 0.27], [0.001, 0.28]], 0, 1.02, 0, LAMP, '#ff9a24', { rough: 0.3, glow: 0.8, seg: 12 }); return k.build('poller', '', 0, k.pal.cloth); },
};

/** `quality` 1 … 3 as the geometry setting */
export function breakShape(kind: BreakKind, theme: string, quality: number, seed = 5): Shape {
  const make = (q: number, bodies?: Body[]) => BUILD[kind](new Maker(seed + kind.length * 101, q, paletteOf(theme), bodies)), plain = make(1); if (quality <= 1) return plain;
  plain.geometry.dispose(); return make(quality, plain.bodies);
}
