// Zellen-Schmiede (plan step 3Q, the remake): bodies with a free cross section, panels and flaps cut out of one and the same skin.
// After the engine cells of the FL-01 Firnläufer. Engine space: z forward, phi = 0 on top, increasing towards +X. Material-free, runs in the node audit.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ALLOY, PAINT, Stock, ensureMask, forgeLevel, setAlloy, weave } from './stage';
import { cast, type CastPiece, type CastStep } from './cast';
import { drape, type Outline } from './drape';
import { bend, plate, sweep, type Feat, type Surf } from './plate';

const { PI, sin, cos, abs, max, min, hypot, round } = Math;
const TAU = 2 * PI;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const mixN = (a: number, b: number, t: number) => a + (b - a) * t;
export const soft = (a: number, b: number, v: number) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };

/** Smooth curves through a table, first column = place, rows sorted by it. */
export function table(rows: number[][]) {
  const n = rows.length, w = rows[0].length - 1;
  const m = rows.map((_, i) => { const a = rows[max(0, i - 1)], b = rows[min(n - 1, i + 1)], d = b[0] - a[0] || 1; return Array.from({ length: w }, (_x, c) => (b[c + 1] - a[c + 1]) / d); });
  return (x: number, out: number[]) => {
    x = max(rows[0][0], min(rows[n - 1][0], x)); let i = 0; while (i < n - 2 && x > rows[i + 1][0]) i++;
    const h = rows[i + 1][0] - rows[i][0], t = (x - rows[i][0]) / h, t2 = t * t, t3 = t2 * t;
    for (let c = 0; c < w; c++) out[c] = (2 * t3 - 3 * t2 + 1) * rows[i][c + 1] + (t3 - 2 * t2 + t) * h * m[i][c] + (3 * t2 - 2 * t3) * rows[i + 1][c + 1] + (t3 - t2) * h * m[i + 1][c];
    return out;
  };
}

/** [station z, half width, half height, exponent (2 = ellipse, more = squarer)] from rear to front */
export type CellRow = [number, number, number, number];
/** The outer skin of an engine: superellipses that flow into one another. */
export class Cell {
  private f: (z: number, o: number[]) => number[]; private o = [0, 0, 0];
  constructor(readonly rows: CellRow[]) { this.f = table(rows); }
  r(phi: number, z: number) {
    const [a, b, n] = this.f(z, this.o); return Math.pow(Math.pow(abs(sin(phi)) / a, n) + Math.pow(abs(cos(phi)) / b, n), -1 / n);
  }
  /** half width of the body at a station */ wideAt(z: number) { return this.f(z, this.o)[0]; }
  /** angle of the point `x` metres off the middle, on top or on the belly (flat bodies are measured across, not round) */
  phiOf(x: number, z: number, belly = false) { const [a, b, n] = this.f(z, this.o), y = b * Math.pow(1 - Math.pow(min(0.9999, abs(x) / a), n), 1 / n); return Math.atan2(x, belly ? -y : y); }
  surf: Surf = (u, v, o) => { const r = this.r(u, v); o.set(sin(u) * r, cos(u) * r, v); };
  /** x along the skin round the engine, y off the skin, z forward along it */
  frame(phi: number, z: number, lift = 0) {
    const e = 1e-3, a = V(), b = V(); this.surf(phi + e, z, a); this.surf(phi - e, z, b); const T = a.clone().sub(b).normalize();
    this.surf(phi, z + e, a); this.surf(phi, z - e, b); const N = a.clone().sub(b).cross(T).normalize(), Z = T.clone().cross(N), p = V(); this.surf(phi, z, p);
    return new THREE.Matrix4().makeBasis(T, N, Z).setPosition(p.addScaledVector(N, lift));
  }
}

/** Rounded triangle (Silex): flat faces at 60, 180 and 300 degrees, corners on top and at 120 to both sides. Rows: station, distance of a face from the axis,
 *  radius of the round form, share of the triangle. The same form as `Dreikant` in block_d.py. */
export class DeltaCell extends Cell {
  private tri: (z: number, o: number[]) => number[]; private q = [0, 0, 0];
  constructor(rows: [number, number, number, number][]) { super(rows.map(([z, h, r, t]): CellRow => [z, mixN(r, h * 1.16, t), mixN(r, h * 1.16, t), 2])); this.tri = table(rows); }
  r(phi: number, z: number) {
    const [h, r, t] = this.tri(z, this.q); let s = 0; for (const f of [PI / 3, PI, -PI / 3]) s += Math.pow(max(0, cos(phi - f)), 1.61); return mixN(r, h * Math.pow(s, -1 / 1.61), t);
  }
}

type Fn = (a: number) => number;
const fn = (v: number | Fn): Fn => (typeof v === 'number' ? () => v : v);
/** A field of the skin: middle, half width (rad), rear and front end (they may run along any line), `wide` = share of the width at a station. */
export interface Field { at: number; half: number; z0: number | Fn; z1: number | Fn; wide?: Fn; /** the field winds round the engine: rad per metre, straight at station [1] */ twist?: [number, number];
  /** on a flat body: middle and half width across in metres instead of angles (`at` 0 = top, PI = belly) */ x?: [number, number];
  /** left and right edge as angles along the engine: any outline, sickles included (`at` and `half` then only describe the hinge) */ edges?: [Fn, Fn] }
/** Surface of a field over u -1..1 (round the engine) and v 0..1 (rear to front). */
export function fieldSurf(C: Cell, f: Field): { S: Surf; place: (u: number, v: number) => [number, number] } {
  const a = fn(f.z0), b = fn(f.z1), w = f.wide ?? (() => 1);
  const belly = cos(f.at) < 0;
  const place = (u: number, v: number): [number, number] => { const p = f.at + f.half * u, z = mixN(a(p), b(p), v); if (f.x) return [C.phiOf((f.x[0] + (belly ? -u : u) * f.x[1]) * w(z), z, belly), z]; if (f.edges) return [mixN(f.edges[0](z), f.edges[1](z), (u + 1) / 2), z]; return [f.at + f.half * u * w(z) + (f.twist ? f.twist[0] * (z - f.twist[1]) : 0), z]; };
  return { place, S: (u, v, o) => { const [p, z] = place(u, v); C.surf(p, z, o); } };
}

/** Closed slab for a Gegner: outside, inside, edges. */
function slab(S: Surf, nu: number, nv: number, lift: number, th: number, modes: [number, number], liv: (u: number, v: number) => [number, number], under: boolean) {
  const st = new Stock(), p = V(), a = V(), b = V(), n = V(), e = 1e-3;
  const at = (u: number, v: number, h: number) => { S(u + e, v, a); S(u - e, v, b); n.copy(a).sub(b); S(u, v + e, a); S(u, v - e, b); n.cross(a.sub(b)).normalize().multiplyScalar(-1); S(u, v, p); p.addScaledVector(n, h); };
  for (const [h, flip, mode] of [[lift, true, modes[0]], ...(under ? [[lift - th, false, modes[1]]] : [])] as [number, boolean, number][])
    weave(st, nu, nv, (i, j, k) => { const u = i / nu * 2 - 1, v = j / nv; at(u, v, h); k.x = p.x; k.y = p.y; k.z = p.z; k.s = u; k.t = v * 2; [k.lx, k.ly] = liv(u, v); }, { flip, mode });
  const rim: [number, number][] = []; for (let i = 0; i < nu; i++) rim.push([i / nu * 2 - 1, 0]); for (let j = 0; j < nv; j++) rim.push([1, j / nv]); for (let i = nu; i > 0; i--) rim.push([i / nu * 2 - 1, 1]); for (let j = nv; j > 0; j--) rim.push([-1, j / nv]);
  weave(st, rim.length, 1, (i, j, k) => { const q = rim[i % rim.length]; at(q[0], q[1], j ? lift : lift - th); k.x = p.x; k.y = p.y; k.z = p.z; k.s = i * 0.2; k.t = j * th; k.edge = j ? 0.7 : 0; [k.lx, k.ly] = liv(q[0], q[1]); }, { wrap: true, flip: true, mode: modes[0] });
  return st.build();
}

export interface PanelOpts { /** length of the engine: the livery runs along it */ L: number; mode?: number; th?: number; bev?: number; rad?: number; lift?: number; feat?: Feat[]; cell?: number }
const livOf = (place: (u: number, v: number) => [number, number], L: number) => (u: number, v: number): [number, number] => { const [p, z] = place(u, v); return [((p / TAU) % 1 + 1) % 1, clamp01(z / L + 0.5)]; };
/** Body panel with a thickness, rounded corners and a chamfer. Its outside lies `lift` over the skin (default flush). */
export function panelOf(C: Cell, f: Field, seg: number, o: PanelOpts) {
  const { S, place } = fieldSurf(C, f), th = o.th ?? 0.026, lv = forgeLevel(), liv = livOf(place, o.L), mode = o.mode ?? 1, mid = (fn(f.z0)(f.at) + fn(f.z1)(f.at)) / 2, len = abs(fn(f.z1)(f.at) - fn(f.z0)(f.at));
  if (!lv) { const fine = seg >= 24 ? 0.24 : seg >= 20 ? 0.3 : 0.42; return slab(S, max(1, round(f.half * 2 * C.r(f.at, mid) / fine)), max(1, round(len / (seg < 20 ? 1.1 : 0.55))), o.lift ?? 0, th, [mode, mode], liv, false); }
  return plate(S, -1, 1, 0, 1, { th, bev: o.bev ?? 0.006, rad: o.rad ?? 0.035, lift: (o.lift ?? 0) - th, out: -1, feat: o.feat, liv, mode, cell: o.cell ?? (lv === 2 ? 0.075 : 0.15) }).skin;
}
/** Ribbed underside of a plate that stands free, `lift` over the skin and `th` thick. */
export function underOf(C: Cell, f: Field, kind: Klappe['inside'], lift: number, th: number, L: number, mode = 3) {
  const { S, place } = fieldSurf(C, f), depth = min(0.05, th * 0.7); return lining(S, forgeLevel() ? kind : 'spant', lift - th + depth, depth, livOf(place, L), mode);
}

// ------------------------------------------------------------------------------------------------ flaps
/** A flap cut out of the skin. `dir` -1: hinged in front, it opens backwards · +1: hinged behind, it opens forwards like a scoop. */
export interface Klappe extends Field {
  dir: 1 | -1; /** opening at full brake, rad */ gain: number; th: number; /** which engine of a bank it belongs to (default: every one) */ slot?: number;
  /** inside: frames and longerons, waffle, honeycomb, copper coolers */ inside: 'spant' | 'waffel' | 'waben' | 'rohr';
  /** livery modes outside and inside */ paint: [number, number];
  /** rams: places across (m), foot and lug behind the hinge (m), radius of the barrel */ rams: number[]; foot: number; lug: number; bar?: number;
  feat?: Feat[]; /** band at the free end, m wide */ band?: number;
  /** modelled in Blender instead of cut from the skin (a number or three behind the name scale it, the next one bends it round the engine, the last one shifts it across: podTrim.ts); it brings its own hinge and ribs */ cast?: string | [string, number] | [string, [number, number, number], number, number];
  /** a flat flap from the shelf: the outline of the one it replaces, width and length of its pattern (drape.ts) */ fit?: { over: Outline; w: number; l: number };
  /** hinge of such a flap in engine space of the right bank */ hinge?: [number, number, number];
  /** rams of such a flap: foot in engine space, eye in the frame of the hinge */ struts?: [[number, number, number], [number, number, number]][];
  /** what moves it: the air brake (default) · `lenk` the steering towards its own side, half open while braking · `ruder` the steering, both ways */ drive?: 'lenk' | 'ruder';
  /** it sits at the same angle on both engines of the pair and is not mirrored: for bodies that are wound, their sheets are the same on both sides, too */ same?: true;
  /** a second row behind the brakes: keeps its own form when the player takes other flaps from the shelf */ own?: true; /** share of the stroke that passes before it starts, 0 .. 0.5 in steps of 0.05: flaps open one after another */ lag?: number;
}
/** What moves a hinged part travels with its angle: `mark` × 20π on top of it, invisible to sine and cosine. 0 air brake · 1 rudder · 2 steering flap ·
 *  3 .. 6 arm of a guide vane, ring by ring a smaller way (`FlapServos.vanes`) · 7 .. 17 air brake that starts late. Read by `flapDrive` (podMaterials.ts) and `FlapServos.drive` (rotor.ts). */
export const MARK = 20 * PI;
export const markOf = (k: Klappe) => (k.drive === 'ruder' ? 1 : k.drive === 'lenk' ? 2 : k.lag ? 7 + round(k.lag / 0.05) : 0);
export const flapHinge = (C: Cell, k: Klappe) => { if (k.hinge) return { r: hypot(k.hinge[0], k.hinge[1]), z: k.hinge[2] }; const z = (k.dir < 0 ? fn(k.z1) : fn(k.z0))(k.at) + (k.dir < 0 ? -0.02 : 0.02); return { z, r: C.r(k.at, z) - 0.014 }; };
/** Turns a surface of the engine into the frame of a hinge at angle `phi` (x across, y outwards, z forward). */
function hinged(S: Surf, phi: number, h: { r: number; z: number }): Surf {
  const c = cos(phi), s = sin(phi); return (u, v, o) => { S(u, v, o); const x = o.x, y = o.y; o.set(x * c - y * s, x * s + y * c - h.r, o.z - h.z); };
}

/** Inside of a flap, `depth` deep, with ribs of its own kind. Its mesh follows the ribs, so every edge is sharp and nothing is wasted. */
function lining(S: Surf, kind: Klappe['inside'], lift: number, depth: number, liv: (u: number, v: number) => [number, number], mode: number) {
  const st = new Stock(), a = V(), b = V(), n = V(), p = V(), e = 1e-3; let Lx = 0, Ly = 0;
  for (let i = 0; i < 12; i++) { S(i / 6 - 1, 0.5, a); S((i + 1) / 6 - 1, 0.5, b); Lx += a.distanceTo(b); S(0, i / 12, a); S(0, (i + 1) / 12, b); Ly += a.distanceTo(b); }
  const at = (x: number, y: number, h: number) => { const u = clamp01(x / Lx) * 2 - 1, v = clamp01(y / Ly); S(u + e, v, a); S(u - e, v, b); n.copy(a).sub(b); S(u, v + e, a); S(u, v - e, b); n.cross(a.sub(b)).normalize().multiplyScalar(-1); S(u, v, p); p.addScaledVector(n, h); return [u, v] as const; };
  if (kind === 'waben') { // honeycomb: a rim and a sunk floor per cell
    const R = max(0.075, min(0.13, Lx / 9)), w = R * Math.sqrt(3), m = 0.03; st.liv = [0, 0, mode];
    const put = (x: number, y: number, h: number, nx: number, ny: number, up: number, edge: number, hollow: number) => { const [u, v] = at(x, y, h), l = liv(u, v), q = n.clone().multiplyScalar(-up), o = p.clone() /* (`at` uses a and b itself) */; at(min(Lx, x + 0.01), y, h); q.addScaledVector(p.clone().sub(o).normalize(), nx); at(x, min(Ly, y + 0.01), h); q.addScaledVector(p.clone().sub(o).normalize(), ny).normalize(); st.liv = [l[0], l[1], mode]; return st.vert(o.x, o.y, o.z, q.x, q.y, q.z, x, y, edge, hollow); };
    for (let j = 0, y = m + R; y < Ly - m - R * 0.5; j++, y += R * 1.5) for (let x = m + w * (j % 2 ? 1 : 0.5); x < Lx - m - w * 0.3; x += w) {
      const rim: number[] = [], top: number[] = [], foot: number[] = [];
      for (let i = 0; i < 6; i++) { const t = (i + 0.5) / 6 * TAU, c = cos(t), s = sin(t), P = (q: number): [number, number] => [max(m * 0.3, min(Lx - m * 0.3, x + c * q)), max(m * 0.3, min(Ly - m * 0.3, y + s * q))]; rim.push(put(...P(R), lift - depth, 0, 0, 1, 0.5, 0)); top.push(put(...P(R * 0.84), lift - depth, -c * 0.5, -s * 0.5, 0.8, 0.9, 0)); foot.push(put(...P(R * 0.78), lift - 0.004, -c * 0.3, -s * 0.3, 1, 0, 0.7)); }
      for (let i = 0; i < 6; i++) { const k = (i + 1) % 6; st.quad(rim[i], rim[k], top[k], top[i]); st.quad(top[i], top[k], foot[k], foot[i]); }
      for (let i = 1; i < 5; i++) st.tri(foot[0], foot[i], foot[i + 1]);
    }
    // a frame round the comb and a closed floor behind it: without them one looks through between the last cells and the edge
    const net = (L: number) => { const c = max(2, Math.ceil(L / 0.22)), r: [number, number][] = [[0, 1], [m, 1]]; for (let i = 0; i <= c; i++) r.push([mixN(m + 0.006, L - m - 0.006, i / c), 0]); r.push([L - m, 1], [L, 1]); return r; }, X = net(Lx), Y = net(Ly);
    weave(st, X.length - 1, Y.length - 1, (i, j, k) => { const f = max(X[i][1], Y[j][1]), [u, v] = at(X[i][0], Y[j][0], lift + 0.004 - f * (depth + 0.004)); k.x = p.x; k.y = p.y; k.z = p.z; k.s = X[i][0]; k.t = Y[j][0]; k.edge = f * 0.6; k.hollow = (1 - f) * 0.7; [k.lx, k.ly] = liv(u, v); }, { mode });
    return st.build();
  }
  const gx = kind === 'spant' ? max(2, round(Lx / 0.42)) : max(3, round(Lx / 0.19)), gy = kind === 'spant' ? max(3, round(Ly / 0.27)) : max(3, round(Ly / 0.21)), rw = kind === 'spant' ? 0.034 : 0.026, e2 = 0.008;
  const lines = (L: number, c: number, bent = false) => { const r: [number, number][] = [], n = bent && forgeLevel() ? Math.ceil(L / c / 0.24) : 1; for (let i = 0; i <= c; i++) { const m = i / c * L; for (let j = 1; i && j < n; j++) r.push([m - L / c * (1 - j / n), 0]); if (i) r.push([m - rw / 2 - e2, 0], [m - rw / 2, 1]); if (i < c) r.push([m + rw / 2, 1], [m + rw / 2 + e2, 0]); } r[0] = [0, 1]; r[r.length - 1] = [L, 1]; return r; };
  const X = lines(Lx, gx, true), Y = lines(Ly, gy); // (across, the floor between two ribs follows the curve of the skin)
  weave(st, X.length - 1, Y.length - 1, (i, j, k) => { const rib = max(X[i][1], Y[j][1]), [u, v] = at(X[i][0], Y[j][0], lift - 0.004 - rib * (depth - 0.004)); k.x = p.x; k.y = p.y; k.z = p.z; k.s = X[i][0]; k.t = Y[j][0]; k.edge = rib * 0.6; k.hollow = (1 - rib) * 0.7; [k.lx, k.ly] = liv(u, v); }, { mode });
  return st.build();
}

/** The same field on the other engine of the pair. (`twist` is never mirrored: both engines are wound the same way.) */
export function mirrored(k: Field): Partial<Field> { const a = fn(k.z0), b = fn(k.z1), e = k.edges; return { z0: p => a(-p), z1: p => b(-p), ...(k.x ? { x: [-k.x[0], k.x[1]] as [number, number] } : {}), ...(e ? { edges: [(z: number) => -e[1](z), (z: number) => -e[0](z)] as [Fn, Fn] } : {}) }; }
/** Bends a flat flap round the engine: `r` = distance of its hinge from the axis. */
function curl(g: THREE.BufferGeometry, r: number) {
  const P = g.attributes.position, N = g.attributes.normal;
  for (let i = 0; i < P.count; i++) {
    const a = P.getX(i) / r, c = Math.cos(a), s = Math.sin(a), q = r + P.getY(i), nx = N.getX(i), ny = N.getY(i);
    P.setXY(i, q * s, q * c - r); N.setXY(i, nx * c + ny * s, ny * c - nx * s);
  }
  return g;
}
/** Pieces of a flap from Blender in the frame of its hinge; `mirror` = the one on the other engine. */
export function flapCast(k: Klappe, mirror: boolean, seg: number): CastPiece[] {
  const [name, s, bend, shift] = typeof k.cast === 'string' ? [k.cast, 1, 0, 0] as const : [k.cast![0], k.cast![1], k.cast![2] ?? 0, k.cast![3] ?? 0] as const, q = typeof s === 'number' ? [s, s, s] : s, m = new THREE.Matrix4().makeScale(mirror ? -q[0] : q[0], q[1], q[2]), turned = mirror !== q[2] < 0;
  if (k.fit) { const { over, w, l } = k.fit, all = cast(name, (seg < 20 ? 3 : seg < 40 ? 0 : seg < 56 ? 1 : 2) as CastStep), flat = all.reduce((n, p) => n + p.geo.index!.count / 3, 0); return all.map(p => { const geo = drape(p.geo, over, w, l, seg < 20 ? 0 : seg < 40 ? 0.36 : 0.24, mirror, p.geo.index!.count / 3 * Math.max(1.25, (seg < 40 ? 2000 : 8000) / flat)); if (shift) geo.translate(mirror ? -shift : shift, 0, 0); return { ...p, geo }; }); }
  return cast(name, (seg < 20 ? 3 : seg < 40 ? 0 : seg < 56 ? 1 : 2) as CastStep).map(p => {
    p.geo.applyMatrix4(m); if (bend) curl(p.geo, bend); if (shift) p.geo.translate(mirror ? -shift : shift, 0, 0); if (turned) { const i = p.geo.index!, a = i.array; for (let j = 0; j < i.count; j += 3) { const t = a[j]; a[j] = a[j + 1]; a[j + 1] = t; } } return p;
  });
}
/** The painted shell of a flap in the frame of its hinge. */
export function flapShell(C: Cell, k: Klappe, phi: number, seg: number, L: number) {
  if (k.cast) {
    const skin = flapCast(k, phi < 0 !== k.at < 0, seg).filter(p => p.key === 'hull' || p.key === 'hull2').map(p => { const n = p.geo.attributes.position.count, liv = new Float32Array(n * 3); for (let i = 0; i < n; i++) liv[3 * i + 2] = p.key === 'hull' ? 0 : 3; p.geo.setAttribute('aLiv', new THREE.BufferAttribute(liv, 3)); return p.geo; });
    const g = mergeGeometries(skin, false)!; skin.forEach(q => q.dispose()); return setAlloy(g, PAINT.worn);
  }
  const f: Field = { ...k, at: phi }, h = flapHinge(C, k), lv = forgeLevel(), mirror = phi < 0 !== k.at < 0;
  if (mirror) Object.assign(f, mirrored(k)); // (`twist` is never mirrored: both engines of a pair are wound the same way)
  const { S: E, place } = fieldSurf(C, f), S0 = hinged(E, phi, h), mid = f.x ? f.x[0] * cos(phi) : 0, S: Surf = mid ? (u, v, o) => { S0(u, v, o); o.x -= mid; } : S0, liv = livOf(place, L), len = abs(fn(k.z1)(k.at) - fn(k.z0)(k.at)), depth = min(k.th * 0.72, 0.05);
  if (!lv) return setAlloy(slab(S, max(2, round(k.half * 2 * h.r / (seg < 20 ? 0.4 : 0.22))), max(1, round(len / (seg < 20 ? 0.9 : 0.4))), 0, k.th, k.paint, liv, true), ALLOY.polished);
  const { skin } = plate(S, -1, 1, 0, 1, { th: k.th, bev: min(0.009, k.th * 0.3), rad: 0.05, lift: -k.th, out: -1, feat: k.feat, liv, mode: k.paint[0], cell: lv === 2 ? 0.08 : 0.15 });
  const parts = [skin, lining(S, k.inside, -k.th + depth, depth, liv, k.paint[1])];
  if (k.band) { const w = k.band / len, [a, b] = k.dir < 0 ? [0.02, 0.02 + w] : [0.98 - w, 0.98]; parts.push(plate(S, -0.93, 0.93, a, b, { th: 0.002, bev: 0.0006, rad: 0.012, out: -1, cell: 0.12, liv, mode: k.paint[1] }).skin); }
  parts.forEach(ensureMask); const g = mergeGeometries(parts, false)!; parts.forEach(q => q.dispose()); return setAlloy(g, ALLOY.polished);
}

// ------------------------------------------------------------------------------------------------ rings, lips, ducts
/** Breaks the corners of an outline: two rows per corner carry the edge mask. */
export function chamfer(p: [number, number][], r: number) {
  const o: [number, number, number][] = [[p[0][0], p[0][1], 0]];
  for (let i = 1; i < p.length - 1; i++) {
    const a = p[i - 1], b = p[i], c = p[i + 1], l1 = hypot(a[0] - b[0], a[1] - b[1]) || 1, l2 = hypot(c[0] - b[0], c[1] - b[1]) || 1, d = min(r, l1 * 0.3, l2 * 0.3), q = (t: [number, number], l: number, s: number, e: number) => o.push([b[0] + (t[0] - b[0]) / l * s, b[1] + (t[1] - b[1]) / l * s, e]);
    q(a, l1, min(d * 2.2, l1 * 0.45), 0); q(a, l1, d, 1); q(c, l2, d, 1); q(c, l2, min(d * 2.2, l2 * 0.45), 0);
  }
  const e = p[p.length - 1]; o.push([e[0], e[1], 0]); return o;
}
/** Ring along the skin (or round, C = radius). Outline [z, height over the skin], walked from the rear over the outside to the front. */
export function ringOn(C: Cell | number, p: [number, number][], n: number, o: { bev?: number; a0?: number; a1?: number; flip?: boolean } = {}) {
  const st = new Stock(), rows = forgeLevel() ? chamfer(p, o.bev ?? 0.005) : p.map(([z, h]): [number, number, number] => [z, h, 0]), a0 = o.a0 ?? 0, a1 = o.a1 ?? TAU, len = [0]; for (let i = 1; i < rows.length; i++) len.push(len[i - 1] + hypot(rows[i][0] - rows[i - 1][0], rows[i][1] - rows[i - 1][1]));
  if (!forgeLevel()) { // hard corners below „Ultra“: every flat of the outline on its own
    for (let j = 0; j < rows.length - 1; j++) weave(st, n, 1, (i, q, k) => { const a = a0 + (a1 - a0) * i / n, [z, h] = rows[j + q], r = (typeof C === 'number' ? C : C.r(a, z)) + h; k.x = sin(a) * r; k.y = cos(a) * r; k.z = z; k.s = a * r; k.t = len[j + q]; }, { wrap: a1 - a0 > 6.28, flip: o.flip ?? true });
    return st.build();
  }
  weave(st, n, rows.length - 1, (i, j, k) => { const a = a0 + (a1 - a0) * i / n, [z, h, e] = rows[j], r = (typeof C === 'number' ? C : C.r(a, z)) + h; k.x = sin(a) * r; k.y = cos(a) * r; k.z = z; k.s = a * r; k.t = len[j]; k.edge = e; }, { wrap: a1 - a0 > 6.28, flip: o.flip ?? true });
  return st.build();
}
/** Rounded intake lip on a raked plane `front`, from the skin round to the duct: J deep, W thick. */
export function lipOn(C: Cell, front: Fn, J: number, W: number, n: number, m: number) {
  const st = new Stock(); weave(st, n, m, (i, j, k) => { const a = i / n * TAU, f = j / m * PI, zj = front(a) - J, r = C.r(a, zj) - W * (1 - cos(f)) / 2; k.x = sin(a) * r; k.y = cos(a) * r; k.z = zj + J * sin(f); k.s = a * r; k.t = f * J; k.edge = f > 1.2 && f < 1.9 ? 0.25 : 0; }, { wrap: true, flip: true }); return st.build();
}
/** Radius of the duct behind the lip at t = 0 (lip) … 1 (fan). */
export const ductR = (C: Cell, front: Fn, J: number, W: number, rf: number) => (a: number, t: number) => mixN(C.r(a, front(a) - J) - W, rf, t * t * (3 - 2 * t)) + 0.018 * sin(PI * t);
export function ductOn(C: Cell, front: Fn, J: number, W: number, rf: number, zf: number, n: number, m: number, t0 = 0, t1 = 1, up = 0) {
  const st = new Stock(), R = ductR(C, front, J, W, rf); weave(st, n, m, (i, j, k) => { const a = i / n * TAU, t = mixN(t0, t1, j / m), r = R(a, t) - up; k.x = sin(a) * r; k.y = cos(a) * r; k.z = mixN(front(a) - J, zf, t); k.s = a * r; k.t = t * 1.5; k.hollow = up ? 0 : 0.25 * t; }, { wrap: true, flip: true }); return st.build();
}

// ------------------------------------------------------------------------------------------------ small parts
/** Dome heads, one per matrix (they stand on y = 0). 21 triangles each. */
export function studs(at: THREE.Matrix4[], r: number, n = 7) {
  const st = new Stock(), p = V(), q = V();
  for (const m of at) {
    const ring = (rad: number, y: number, up: number) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU; p.set(cos(a) * rad, y, sin(a) * rad).applyMatrix4(m); q.set(cos(a) * (1 - up), up, sin(a) * (1 - up)).transformDirection(m); return st.vert(p.x, p.y, p.z, q.x, q.y, q.z, a * r, y, 0.5); });
    const a = ring(r, -0.001, 0.25), b = ring(r * 0.62, r * 0.42, 0.75); p.set(0, r * 0.5, 0).applyMatrix4(m); q.set(0, 1, 0).transformDirection(m); const c = st.vert(p.x, p.y, p.z, q.x, q.y, q.z, 0, 0, 0.5);
    for (let i = 0; i < n; i++) { const k = (i + 1) % n; st.quad(a[k], a[i], b[i], b[k]); st.tri(b[k], b[i], c); }
  }
  return st.build();
}
/** Places for the fasteners along the border of a field. */
export function border(C: Cell, f: Field, gap: number, inset: number, lift = 0) {
  const { place } = fieldSurf(C, f), out: THREE.Matrix4[] = [], a = fn(f.z0)(f.at), b = fn(f.z1)(f.at), wide = f.x ? f.x[1] * 2 : f.half * 2 * C.r(f.at, (a + b) / 2), len = b - a, iu = inset / wide * 2, iv = inset / len, nu = max(1, round((wide - 2 * inset) / gap)), nv = max(1, round((len - 2 * inset) / gap));
  const put = (u: number, v: number) => { const [p, z] = place(u, v); out.push(C.frame(p, z, lift)); };
  for (let i = 0; i <= nu; i++) { const u = mixN(-1 + iu, 1 - iu, i / nu); put(u, iv); put(u, 1 - iv); }
  for (let j = 1; j < nv; j++) { const v = mixN(iv, 1 - iv, j / nv); put(-1 + iu, v); put(1 - iu, v); }
  return out;
}
/** Pipe through way points [phi, radius, z]: arcs run round the engine, corners get a bending radius. */
export function pipePath(pts: [number, number, number][], r: number) {
  const P: THREE.Vector3[] = [], lv = forgeLevel(), at = (a: number, q: number, z: number) => V(sin(a) * q, cos(a) * q, z);
  pts.forEach(([a, q, z], i) => { if (i) { const [a0, q0, z0] = pts[i - 1], n = max(1, Math.ceil(abs(a - a0) / (lv === 2 ? 0.14 : 0.24))); for (let k = 1; k < n; k++) P.push(at(mixN(a0, a, k / n), mixN(q0, q, k / n), mixN(z0, z, k / n))); } P.push(at(a, q, z)); });
  return bend(P, r, lv === 2 ? 5 : lv ? 3 : 2);
}
export const pipeOn = (path: THREE.Vector3[], rad: number, n: number, o: { ribs?: number; amp?: number } = {}) => sweep(path, rad, n, o);

/** Turns a closed mesh right side out. */
export function outward(g: THREE.BufferGeometry) {
  const p = g.attributes.position, ix = g.index!, a = V(), b = V(), c = V(); let vol = 0;
  for (let i = 0; i < ix.count; i += 3) { a.fromBufferAttribute(p, ix.getX(i)); b.fromBufferAttribute(p, ix.getX(i + 1)); c.fromBufferAttribute(p, ix.getX(i + 2)); vol += a.dot(b.cross(c)); }
  if (vol < 0) { for (let i = 0; i < ix.count; i += 3) { const t = ix.getX(i + 1); ix.setX(i + 1, ix.getX(i + 2)); ix.setX(i + 2, t); } const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); }
  return g;
}
/** Aerofoil body along +X. Rows [span, leading edge z, chord, thickness, height y], the chord runs back from the leading edge. */
export function wing(rows: number[][], ns: number, nc: number, o: { mode?: number; liv?: [number, number] } = {}) {
  const st = new Stock(), f = table(rows.map(r => [r[0], r[1], r[2], r[3], r[4] ?? 0])), q = [0, 0, 0, 0], x0 = rows[0][0], x1 = rows[rows.length - 1][0], N = nc * 2;
  weave(st, N, ns + 2, (i, j, k) => {
    const t = min(1, j / ns), x = mixN(x0, x1, t); f(x, q); const w = i <= nc ? i / nc : 2 - i / nc, s = i <= nc ? 1 : -1, u = (1 - cos(w * PI)) / 2;
    const y = 2.6 * (0.2969 * Math.sqrt(u) - 0.126 * u - 0.3516 * u * u + 0.2843 * u ** 3 - 0.1015 * u ** 4) * q[2] * (j > ns ? (j > ns + 1 ? 0 : 0.7) : 1);
    k.x = x + (j > ns ? q[2] * 0.22 * (j > ns + 1 ? 1 : 0.7) : 0); k.y = q[3] + s * y; k.z = q[0] - u * q[1]; k.s = u * q[1]; k.t = x; k.edge = u < 0.03 || u > 0.97 || j >= ns ? 0.9 : 0; k.lx = o.liv?.[0] ?? 0.25; k.ly = o.liv?.[1] ?? 0.6;
  }, { wrap: true, mode: o.mode });
  // the root stays open, it sits in the body: close it for the volume test only
  return outward(st.build());
}
/** Twisted, cambered blade from radius r0 to r1 standing on phi = 0. Twist in rad from the axis, `sweep` back at the tip. */
export function vane(r0: number, r1: number, chord: [number, number], twist: [number, number], sweep_: number, camber: number, thick: number, ns: number, nc: number) {
  const st = new Stock(), N = nc * 2;
  weave(st, N, ns + 1, (i, j, k) => {
    const t = min(1, j / ns), r = mixN(r0, r1, t), c = mixN(chord[0], chord[1], t) * (1 + 0.32 * sin(PI * t)), a = mixN(twist[0], twist[1], Math.pow(t, 0.8)), w = i <= nc ? i / nc : 2 - i / nc, s = i <= nc ? 1 : -1, u = (1 - cos(w * PI)) / 2;
    const h = j > ns ? 0 : s * 2.6 * (0.2969 * Math.sqrt(u) - 0.126 * u - 0.3516 * u * u + 0.2843 * u ** 3 - 0.1015 * u ** 4) * thick * (1.2 - 0.7 * t) + camber * c * (1 - (2 * u - 1) ** 2), x = (0.42 - u) * c;
    const ax = x * cos(a) - h * sin(a) - sweep_ * (Math.pow(t, 1.7) - 0.4 * t), tg = (x * sin(a) + h * cos(a)) / r; k.x = sin(tg) * r; k.y = cos(tg) * r; k.z = ax; k.s = u * c; k.t = r; k.edge = u < 0.03 || u > 0.97 ? 1 : 0;
  }, { wrap: true });
  return outward(st.build());
}
