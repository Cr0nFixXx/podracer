// ===== Plants as meshes: stems grown from rules, leaves as bent cards (plan step 2F) =====
// All sizes in metres at scale 1. Every vertex knows what it is: bark, leaf or snow, how deep it sits in the crown, how freely it moves.
import * as THREE from 'three/webgpu';
import type { LeafAtlas, Tile } from './leafAtlas';

export type V3 = [number, number, number];
export type Rand = () => number;
export const rand = (a: number): Rand => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = (a: V3) => Math.hypot(a[0], a[1], a[2]), norm = (a: V3): V3 => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], mix3 = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const ortho = (d: V3): V3 => norm(cross(d, Math.abs(d[1]) > 0.93 ? [1, 0, 0] : [0, 1, 0]));

/** aux.x of a vertex */
const BARK = 0, SNOW = 128, LEAF = 255;
export interface CardLook { /** 0 … 1 deep in the crown … at its edge */ ao: number; /** where the light sees the leaf mass from */ heart: V3; round?: number; flutter?: number; droop?: number; tint?: V3; bend?: number; segs?: number; phase: number }

export class Growth {
  private readonly p: number[] = []; private readonly n: number[] = []; private readonly t: number[] = []; private readonly c: number[] = []; private readonly a: number[] = []; private readonly i: number[] = [];
  constructor(private readonly atlas: LeafAtlas, /** 1 near, 0 middle distance */ readonly fine: boolean) {}
  private put(p: V3, n: V3, u: number, v: number, tint: V3, through: number, kind: number, ao: number, phase: number, free: number) {
    this.p.push(...p); this.n.push(...n); this.t.push(u, v); this.c.push(tint[0] * 127.5, tint[1] * 127.5, tint[2] * 127.5, through * 255); this.a.push(kind, ao * 255, phase * 255, free * 255); return this.p.length / 3 - 1;
  }
  get triangles() { return this.i.length / 3; }

  /** a stem along points; `flare` widens the foot into roots */
  stem(pts: V3[], radius: number[], sides: number, tint: V3, o: { ao?: number; phase?: number; free?: number; flare?: { k: number; h: number; lobes: number; turn: number } } = {}) {
    let side = ortho(norm(sub(pts[1], pts[0]))), way = 0; const first = this.p.length / 3;
    pts.forEach((q, j) => {
      const d = norm(sub(pts[Math.min(pts.length - 1, j + 1)], pts[Math.max(0, j - 1)])); side = norm(sub(side, [d[0] * (side[0] * d[0] + side[1] * d[1] + side[2] * d[2]), d[1] * (side[0] * d[0] + side[1] * d[1] + side[2] * d[2]), d[2] * (side[0] * d[0] + side[1] * d[1] + side[2] * d[2])])); const up = cross(d, side); if (j) way += len(sub(q, pts[j - 1]));
      for (let k = 0; k <= sides; k++) {
        const w = (k / sides) * Math.PI * 2, f = o.flare ? Math.pow(Math.max(0, 1 - (q[1] - pts[0][1]) / o.flare.h), 2.2) * o.flare.k : 0, root = f ? 1 + f * (0.35 + Math.pow(Math.max(0, Math.cos(w * o.flare!.lobes + o.flare!.turn)), 1.6) * 1.5) : 1, r = radius[j] * root;
        const n = norm(add([side[0] * Math.cos(w), side[1] * Math.cos(w), side[2] * Math.cos(w)], up, Math.sin(w))); this.put(add(q, n, r), n, (k / sides) * Math.max(1, Math.round(radius[0] * 6.283)), way, tint, 0, BARK, o.ao ?? 1, o.phase ?? 0, o.free ?? 0);
      }
    });
    for (let j = 0; j + 1 < pts.length; j++) for (let k = 0; k < sides; k++) { const a = first + j * (sides + 1) + k, b = a + sides + 1; this.i.push(a, b, a + 1, a + 1, b, b + 1); }
  }

  /** a leaf card from `base` along `dir`; `face` = roughly where its upper side looks */
  card(tile: Tile, base: V3, dir: V3, face: V3, length: number, width: number, o: CardLook) {
    const [u0, v0, du, dv] = this.atlas.rect(tile), segs = this.fine ? o.segs ?? 3 : Math.min(2, o.segs ?? 2), side = norm(cross(face, dir)), up = norm(cross(dir, side)), droop = o.droop ?? 0.25, tint = o.tint ?? [1, 1, 1], round = o.round ?? 0.75, bend = o.bend ?? 0.18, first = this.p.length / 3;
    for (let j = 0; j <= segs; j++) {
      const t = j / segs, c = add(add(base, dir, length * t), [0, -droop * length * t * t, 0]), slope = norm(add(up, dir, droop * t * 1.2));
      for (const s of [-1, 0, 1]) { if (s === 0 && !this.fine) continue; const q = add(add(c, side, s * width * 0.5), up, -Math.abs(s) * bend * width * 0.5), out = norm(add(sub(q, o.heart), [0, 1, 0], length * 0.5)), n = norm(add(mix3(norm(add(slope, side, s * bend)), out, round), [0, 1, 0], 0.18)); this.put(q, n, u0 + du * (0.004 + 0.992 * t), v0 + dv * (0.5 + s * 0.496), tint, 1, LEAF, o.ao * (0.82 + 0.18 * t), o.phase, (o.flutter ?? 0.5) * (0.25 + 0.75 * t)); }
    }
    const w = this.fine ? 3 : 2; for (let j = 0; j < segs; j++) for (let k = 0; k + 1 < w; k++) { const a = first + j * w + k, b = a + w; this.i.push(a, b, a + 1, a + 1, b, b + 1); }
  }

  /** snow lying on a branch: a pillow along `a` to `b`. It sinks into the branch when the instance has lost its snow (aux.w = its height) */
  pillow(a: V3, b: V3, wide: number, high: number, r: Rand) {
    const segs = this.fine ? 4 : 2, ring = this.fine ? 5 : 3, d = norm(sub(b, a)), side = norm(cross(d, [0, 1, 0])), first = this.p.length / 3, wob = r() * 6.28;
    for (let j = 0; j <= segs; j++) for (let k = 0; k <= ring; k++) { const t = j / segs, e = Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, t * 0.94 + 0.03))), 0.5) * (0.82 + 0.18 * Math.sin(t * 9 + wob)), w = (k / ring) * Math.PI, x = -Math.cos(w) * wide * e, y = Math.pow(Math.sin(w), 0.75) * high * e; this.put(add(add(add(a, sub(b, a), t), side, x), [0, 1, 0], y - high * 0.12), norm([side[0] * x * 1.1, 0.35 * wide + y, side[2] * x * 1.1]), t, k / ring, [1, 1, 1], 0.3, SNOW, 1, (wob / 6.28) % 1, Math.min(1, (y + high * 0.2) / 0.6)); }
    for (let j = 0; j < segs; j++) for (let k = 0; k < ring; k++) { const q = first + j * (ring + 1) + k, e = q + ring + 1; this.i.push(q, q + 1, e, q + 1, e + 1, e); }
  }

  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.n), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.t), 2));
    g.setAttribute('tint', new THREE.BufferAttribute(Uint8Array.from(this.c, v => Math.max(0, Math.min(255, v))), 4, true)); g.setAttribute('aux', new THREE.BufferAttribute(Uint8Array.from(this.a, v => Math.max(0, Math.min(255, v))), 4, true)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(this.i), 1)); g.computeBoundingBox(); g.computeBoundingSphere(); return g;
  }
}

/** Rules of a woody plant. Lengths as shares of the height, angles in radians. */
export interface Wood {
  h: number; /** radius of the foot, m */ r: number; bark: V3; /** how far the stem wanders and leans */ gnarl: number; lean?: number; stems?: number; spread?: number;
  /** first branch, last branch: share of the height */ from: number; to: number; boughs: number; reach: number; /** length of a branch by its height in the crown, 0 … 1 -> 0 … 1 */ form: (t: number) => number; /** direction: 1 straight up, 0 level, below 0 hanging */ rise: number; sag: number; twigs: number;
  tile: Tile; /** m */ leaf: number; wide?: number; cards: number; droop?: number; tint: [V3, V3]; flutter?: number; round?: number;
  flare?: { k: number; h: number; lobes: number }; stilts?: number; snow?: number; veil?: number; top?: number; /** clusters of leaves on the hull of the crown */ hull?: number; /** pushes the crown to one side, as a steady wind does */ blown?: number;
}
/** A branch that reaches the ground lies on it (m above the foot): the lowest boughs of a fir spread over the snow, they do not dive into it. */
const REST = 0.12;
/** `d` turned up as far as a card of `length` that hangs by `droop` needs, so that its tip comes to lie on the ground */
const laid = (from: V3, d: V3, length: number, droop: number): V3 => { const s = Math.min(0.85, droop - (from[1] - REST * 0.3) / length); if (d[1] >= s) return d; const f = Math.sqrt(1 - s * s) / (Math.hypot(d[0], d[2]) || 1); return [d[0] * f, s, d[2] * f]; };
const tintOf = (w: Wood, r: Rand, dark: number): V3 => mix3(w.tint[0], w.tint[1], Math.min(1, Math.max(0, r() * 0.75 + (1 - dark) * 0.25)));

export function growWood(atlas: LeafAtlas, w: Wood, seed: number, fine: boolean): THREE.BufferGeometry {
  const g = new Growth(atlas, fine), r = rand(seed), stems = w.stems ?? 1;
  for (let m = 0; m < stems; m++) {
    const turn = (m / stems) * 6.283 + r() * 1.2, out = stems > 1 ? w.spread ?? 0.35 : 0, H = w.h * (m ? 0.72 + r() * 0.28 : 1), n = 9, trunk: V3[] = [[Math.cos(turn) * out * w.r * 1.5, 0, Math.sin(turn) * out * w.r * 1.5]], leanA = r() * 6.283, lean = w.lean ?? 0; let d: V3 = norm([Math.cos(turn) * out + Math.cos(leanA) * lean, 1, Math.sin(turn) * out + Math.sin(leanA) * lean]);
    if (w.blown) d = norm([d[0] + w.blown * 0.35, d[1], d[2]]);
    for (let j = 1; j <= n; j++) { d = norm([d[0] + (r() - 0.5) * w.gnarl + (w.blown ?? 0) * 0.07, d[1] + (r() - 0.4) * w.gnarl * 0.5, d[2] + (r() - 0.5) * w.gnarl]); if (d[1] < 0.35) d = norm([d[0], 0.5, d[2]]); trunk.push(add(trunk[j - 1], d, H / n)); }
    const R = w.r * (m ? 0.7 : 1), rad = trunk.map((_, j) => R * (1 - 0.84 * Math.pow(j / n, 0.85))), at = (t: number): { p: V3; r: number; d: V3 } => { const f = Math.min(n - 1e-4, Math.max(0, t * n)), j = Math.floor(f); return { p: mix3(trunk[j], trunk[j + 1], f - j), r: rad[j] + (rad[j + 1] - rad[j]) * (f - j), d: norm(sub(trunk[j + 1], trunk[j])) }; };
    const down: V3 = [trunk[0][0], -Math.min(1.55, w.r * 1.6), trunk[0][2]]; g.stem([down, ...trunk], [rad[0] * 1.05, ...rad], fine ? Math.max(7, Math.min(16, Math.round(w.r * 26))) : 6, w.bark, { ao: 0.85, flare: w.flare ? { ...w.flare, turn: r() * 6.28 } : undefined });
    for (let k = 0; k < (w.stilts ?? 0); k++) { const a = (k / w.stilts!) * 6.283 + r() * 0.6, t = 0.1 + r() * 0.16, s = at(t), q: V3 = [s.p[0] + Math.cos(a) * w.h * (0.07 + r() * 0.06), -0.4, s.p[2] + Math.sin(a) * w.h * (0.07 + r() * 0.06)]; g.stem([s.p, add(mix3(s.p, q, 0.5), [Math.cos(a) * 0.12 * w.h * 0.4, w.h * 0.02, Math.sin(a) * 0.12 * w.h * 0.4]), q], [w.r * 0.3, w.r * 0.26, w.r * 0.2], fine ? 6 : 4, w.bark, { ao: 0.75 }); }
    // the crown: its heart is where the light falls away from
    const lowT = w.from, crown = (t: number): V3 => { const s = at(Math.max(lowT, t * 0.75 + lowT * 0.25)); return add(s.p, [0, -w.h * w.reach * 0.25, 0]); };
    const foliage = (p: V3, dir: V3, size: number, edge: number, k0: number) => {
      const count = fine ? k0 : Math.max(1, Math.round(k0 * 0.45)), big = fine ? 1 : 1.55, heart = crown(p[1] / w.h);
      for (let k = 0; k < count; k++) {
        const a = r() * 6.283, s = ortho(dir), u = cross(dir, s), q = norm(add(add(dir, s, Math.cos(a) * 0.85), u, Math.sin(a) * 0.85)), L = size * (0.78 + r() * 0.44) * big, back = add(p, dir, -L * 0.3 * r()), hang = w.droop ?? 0.22, ao = Math.min(1, Math.max(0.22, 0.3 + 0.7 * edge + (q[1] - 0.2) * 0.16));
        if (back[1] < REST) back[1] = REST;
        g.card(w.tile, back, laid(back, q, L, hang), norm(add([0, 1, 0], [r() - 0.5, r() - 0.5, r() - 0.5], 0.9)), L, L * (w.wide ?? 0.92), { ao, heart, round: w.round ?? 0.78, flutter: w.flutter ?? 0.6, droop: hang, tint: tintOf(w, r, 1 - edge), phase: r(), segs: 3 });
      }
    };
    for (let k = 0; k < w.boughs; k++) {
      const t = (k + 0.5 + (r() - 0.5) * 0.5) / w.boughs, y = lowT + (w.to - lowT) * t, s = at(y), a = k * 2.399963 + r() * 0.7 + m * 1.3, L = w.h * w.reach * w.form(t) * (0.8 + r() * 0.4) * (w.blown ? 1 + 0.55 * w.blown * Math.cos(a) : 1); if (L < w.h * 0.02) continue;
      const rise = w.rise + (t - 0.5) * 0.5, dir = norm([Math.cos(a) + (w.blown ?? 0) * 0.5, rise, Math.sin(a)]), segs = fine ? 5 : 3, pts: V3[] = [s.p]; let e = dir; for (let j = 1; j <= segs; j++) { e = norm([e[0] + (r() - 0.5) * w.gnarl * 1.3, e[1] - w.sag / segs + (r() - 0.5) * w.gnarl * 0.7, e[2] + (r() - 0.5) * w.gnarl * 1.3]); const next = add(pts[j - 1], e, L / segs); if (next[1] < REST && pts[j - 1][1] > REST * 0.5) { next[1] = REST; e = norm([e[0], 0.04, e[2]]); } pts.push(next); }
      const r0 = Math.max(0.012, Math.min(s.r * 0.62, L * 0.034 + 0.01)); g.stem(pts, pts.map((_, j) => r0 * (1 - 0.8 * (j / segs))), fine ? 6 : 4, w.bark, { ao: 0.55 + 0.35 * t, phase: r(), free: 0.12 });
      const point = (q: number): V3 => { const f = Math.min(segs - 1e-4, q * segs), j = Math.floor(f); return mix3(pts[j], pts[j + 1], f - j); };
      for (let j = 0; j < w.twigs; j++) {
        const q = 0.34 + 0.66 * ((j + 0.6) / w.twigs), base = point(q), sd = j % 2 ? 1 : -1, b = a + sd * (0.55 + r() * 0.5), l2 = L * 0.4 * (1.1 - q * 0.5) * (0.75 + r() * 0.5), dr = norm([Math.cos(b), rise * 0.5 + 0.12 + (r() - 0.5) * 0.35 - w.sag * 0.4, Math.sin(b)]), tip = add(add(base, dr, l2), [0, -w.sag * l2 * 0.25, 0]); if (tip[1] < REST) tip[1] = REST;
        if (fine) g.stem([base, mix3(base, tip, 0.55), tip], [r0 * 0.42, r0 * 0.3, r0 * 0.12], 4, w.bark, { ao: 0.6, phase: r(), free: 0.25 });
        const edge = Math.min(1, 0.35 + 0.65 * q); foliage(tip, dr, w.leaf, edge, w.cards); if (fine) { foliage(mix3(base, tip, 0.5), dr, w.leaf * 0.9, edge * 0.75, w.cards - 1); if (l2 > w.leaf * 1.2) foliage(mix3(base, tip, 0.12), dr, w.leaf * 0.8, edge * 0.5, Math.max(1, w.cards - 2)); }
        if (w.snow && r() < 0.8) g.pillow(add(mix3(base, tip, 0.25), [0, w.leaf * 0.12, 0]), add(tip, dr, w.leaf * 0.4), w.leaf * 0.3 * w.snow, w.leaf * 0.24 * w.snow, r);
      }
      foliage(pts[segs], e, w.leaf, 1, w.cards + 1);
      if (w.snow) g.pillow(add(point(0.35), [0, r0, 0]), add(pts[segs], e, w.leaf * 0.35), w.leaf * 0.3 * w.snow, w.leaf * 0.28 * w.snow, r);
      if (w.veil) for (let j = 0; j < (fine ? 5 : 3); j++) { const p = point(0.25 + r() * 0.75), l2 = Math.min(w.h * w.veil * (0.5 + r() * 0.8), (p[1] - 0.1) / 1.15); if (l2 < 0.25) continue; g.card('strang', p, [0.02, -1, 0.02], [Math.cos(r() * 6.28), 0, Math.sin(r() * 6.28)], l2 * (fine ? 1 : 1.15), l2 * 0.42 * (fine ? 1 : 1.5), { ao: 0.75, heart: crown(p[1] / w.h), round: 0.5, flutter: 1, droop: 0, tint: tintOf(w, r, 0.4), phase: r(), bend: 0.05, segs: 4 }); }
    }
    // (a crown is a mass of leaves, not a set of arms: clusters on its hull fill the gaps between the branches)
    for (let k = 0; k < (w.hull ?? 0) * (fine ? 1 : 0.6); k++) { const t = (k + 0.5) / (w.hull! * (fine ? 1 : 0.6)), y = lowT + (w.to - lowT) * (0.12 + 0.88 * t), s = at(y), a = k * 2.399963 + 1.1, R2 = w.h * w.reach * w.form(t) * (0.55 + 0.4 * r()) * (w.blown ? 1 + 0.55 * w.blown * Math.cos(a) : 1), q: V3 = [s.p[0] + Math.cos(a) * R2 + (w.blown ?? 0) * R2 * 0.4, s.p[1] + w.h * w.reach * (w.rise * 0.55 - w.sag * 0.18) * w.form(t) + (r() - 0.4) * w.leaf, s.p[2] + Math.sin(a) * R2]; foliage(q, norm([Math.cos(a), 0.35 + r() * 0.5, Math.sin(a)]), w.leaf * 1.15, 0.92, w.cards + 1); }
    const top = at(1); for (let k = 0; k < (w.top ?? 2); k++) foliage(top.p, norm([(r() - 0.5) * 0.9, 1, (r() - 0.5) * 0.9]), w.leaf, 1, w.cards);
    if (w.snow) g.pillow(add(top.p, [0, -0.1, 0]), add(top.p, [0.05, w.leaf * 0.3, 0]), w.leaf * 0.25 * w.snow, w.leaf * 0.25 * w.snow, r);
  }
  return g.build();
}

/** Leaves that all rise from one spot: ferns, big-leaved herbs, swords. */
export interface Tuft { tile: Tile; leaves: number; len: number; wide: number; /** 0 lies on the ground … 1.5 stands */ stand: number; droop: number; tint: [V3, V3]; stalk?: number; bark?: V3; bend?: number; trunk?: { h: number; r: number; bark: V3; lean: number }; flutter?: number; round?: number }
export function growTuft(atlas: LeafAtlas, w: Tuft, seed: number, fine: boolean): THREE.BufferGeometry {
  const g = new Growth(atlas, fine), r = rand(seed); let top: V3 = [0, 0, 0];
  if (w.trunk) { const { h, r: R, bark, lean } = w.trunk, a = r() * 6.28, pts: V3[] = [[0, -0.3, 0]]; for (let j = 1; j <= 7; j++) { const t = j / 7; pts.push([Math.cos(a) * lean * h * t * t, h * t, Math.sin(a) * lean * h * t * t]); } g.stem(pts, pts.map((_, j) => R * (j < 2 ? 1.35 : 1) * (1 - 0.25 * (j / 7))), fine ? 9 : 5, bark, { ao: 0.75, flare: { k: 0.5, h: h * 0.2, lobes: 5, turn: 0 } }); top = pts[7]; }
  const n = fine ? w.leaves : Math.max(4, Math.round(w.leaves * 0.6)); for (let k = 0; k < n; k++) {
    const t = k / n, a = k * 2.399963 + r() * 0.3, up = w.stand * (0.45 + 0.75 * t) + (r() - 0.5) * 0.2, dir = norm([Math.cos(a), up, Math.sin(a)]), L = w.len * (0.72 + r() * 0.42) * (1.05 - 0.3 * t), st = (w.stalk ?? 0) * L, b = add(top, dir, st), tint = mix3(w.tint[0], w.tint[1], r());
    if (st > 0.02) g.stem([add(top, [0, -0.03, 0]), add(b, [0, 0.02, 0])], [L * 0.016, L * 0.01], fine ? 5 : 3, w.bark ?? [0.7, 0.9, 0.5], { ao: 0.6, phase: t, free: 0.2 });
    g.card(w.tile, b, dir, norm([-Math.cos(a) * up, 1, -Math.sin(a) * up]), L, L * w.wide * (fine ? 1 : 1.25), { ao: 0.62 + 0.38 * (1 - t * 0.4), heart: add(top, [0, -w.len * 0.5, 0]), round: w.round ?? 0.45, flutter: w.flutter ?? 0.5, droop: w.droop * (0.7 + r() * 0.6), tint, phase: r(), bend: w.bend ?? 0.24, segs: 5 });
  }
  return g.build();
}
