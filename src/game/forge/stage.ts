// Pod-Schmiede (plan step 3A): detail level, metric UVs and wear masks of every pod part.
// Runs in the node audit: no three/webgpu, no TSL, no DOM in this folder.
import * as THREE from 'three';

/** One texture repeat = TILE metres, on every part of every racer. */
export const TILE = 2.4;

/** 0 = the models up to „Hoch“, built as before · 1 = Ultra (and near Gegner on Extrem) · 2 = Extrem. */
export type ForgeLevel = 0 | 1 | 2;
let level: ForgeLevel = 0;
export const forgeLevel = (): ForgeLevel => level;
export const levelFor = (seg: number): ForgeLevel => (seg >= 56 ? 2 : seg >= 36 ? 1 : 0);
/** Everything `make` builds with podKit.ts comes out in the quality of a model of `seg` segments. The level is a function of `seg`
 *  alone, so geometry caches keyed by the segment count stay right. */
export function forge<T>(seg: number, make: () => T): T {
  const was = level; level = levelFor(seg);
  try { return make(); } finally { level = was; }
}

/** Wear mask, four bytes per vertex: x worn edge · y hollow (dirt gathers) · z heat (0 cold … 1 at the nozzle) · w alloy / 8. */
export const MASK = 'aMask';
/** Alloys a part may have inside a shared bucket: more metals without more draws. 0 = what the bucket stands for. */
export const ALLOY = { own: 0, titan: 1, brass: 2, burnt: 3, iron: 4, anodised: 5, /** mirror finish: hardly any oxide, no grain */ polished: 6, /** dark satin casting, next to no oxide clouds (parts from Blender) */ graphite: 7 } as const;
/** The same byte on a painted part: which paint. 0 the drawn panels of the old hulls · `smooth` the remade cells · `worn` matt work paint, flaked off in
 *  sheets down to rusty metal (engines with an architecture of their own, issue 32). Read by `enamel` (podMaterials.ts). */
export const PAINT = { smooth: ALLOY.polished, worn: ALLOY.iron } as const;

export function ensureMask(g: THREE.BufferGeometry) {
  if (!g.attributes[MASK]) g.setAttribute(MASK, new THREE.BufferAttribute(new Uint8Array(g.attributes.position.count * 4), 4, true));
  return g;
}
export function setAlloy(g: THREE.BufferGeometry, alloy: number) {
  const m = ensureMask(g).attributes[MASK]; for (let i = 0; i < m.count; i++) m.setW(i, alloy / 8);
  return g;
}
/** Heat of an engine part: 1 at the nozzle plane `z0`, gone `reach` metres ahead of it. */
export function heatMask(g: THREE.BufferGeometry, z0: number, reach: number) {
  const m = ensureMask(g).attributes[MASK], p = g.attributes.position;
  for (let i = 0; i < m.count; i++) { const t = Math.max(0, Math.min(1, 1 - (p.getZ(i) - z0) / reach)); m.setZ(i, Math.max(m.getZ(i), t * t)); }
  return g;
}

/** Vertex and triangle store for parts that need split normals and masks of their own. */
export class Stock {
  private p: number[] = []; private n: number[] = []; private t: number[] = []; private m: number[] = []; private l: number[] = []; private i: number[] = [];
  private tag: [number, number, number] = [0, 0, 0]; private tagged = false;
  /** Livery tag of the next vertices (`aLiv`). Never set: the part comes without one and `PartBuilder.add` gives it the caller's. */
  set liv(v: [number, number, number]) { this.tag = v; this.tagged = true; }
  get count() { return this.p.length / 3; }
  /** `u`, `v` in metres */
  vert(x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, v: number, edge = 0, hollow = 0) {
    this.p.push(x, y, z); this.n.push(nx, ny, nz); this.t.push(u / TILE, v / TILE); this.m.push(edge * 255, hollow * 255, 0, 0); this.l.push(...this.tag);
    return this.p.length / 3 - 1;
  }
  tri(a: number, b: number, c: number) { this.i.push(a, b, c); }
  /** corners in counter-clockwise order seen from outside */
  quad(a: number, b: number, c: number, d: number) { this.i.push(a, b, c, a, c, d); }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.n), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.t), 2)); if (this.tagged) g.setAttribute('aLiv', new THREE.BufferAttribute(new Float32Array(this.l), 3));
    g.setAttribute(MASK, new THREE.BufferAttribute(Uint8Array.from(this.m, v => Math.max(0, Math.min(255, Math.round(v)))), 4, true));
    g.setIndex(new THREE.BufferAttribute(new Uint32Array(this.i), 1));
    return g;
  }
}

export interface Knot { x: number; y: number; z: number; /** metres along and across */ s: number; t: number; edge: number; hollow: number; lx: number; ly: number }
/** Parametric sheet of (nu + 1) × (nv + 1) knots with smooth normals (dU × dV; `flip` turns it round). `wrap`: the sheet closes in U. */
export function weave(st: Stock, nu: number, nv: number, f: (i: number, j: number, k: Knot) => void, o: { wrap?: boolean; flip?: boolean; mode?: number } = {}) {
  const W = nu + 1, H = nv + 1, K: Knot[] = [], sg = o.flip ? -1 : 1;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k: Knot = { x: 0, y: 0, z: 0, s: 0, t: 0, edge: 0, hollow: 0, lx: 0, ly: 0 }; f(i, j, k); K.push(k); }
  const base = st.count;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const l = i > 0 ? i - 1 : o.wrap ? nu - 1 : 0, r = i < nu ? i + 1 : o.wrap ? 1 : nu, k = K[j * W + i];
    let a = K[j * W + r], b = K[j * W + l], ux = a.x - b.x, uy = a.y - b.y, uz = a.z - b.z;
    if (ux * ux + uy * uy + uz * uz < 1e-12) { const q = j ? j - 1 : 1; a = K[q * W + r]; b = K[q * W + l]; ux = a.x - b.x; uy = a.y - b.y; uz = a.z - b.z; } // (a pole)
    a = K[Math.min(nv, j + 1) * W + i]; b = K[Math.max(0, j - 1) * W + i];
    const vx = a.x - b.x, vy = a.y - b.y, vz = a.z - b.z;
    const nx = (uy * vz - uz * vy) * sg, ny = (uz * vx - ux * vz) * sg, nz = (ux * vy - uy * vx) * sg, d = Math.hypot(nx, ny, nz) || 1;
    if (o.mode !== undefined) st.liv = [k.lx, k.ly, o.mode]; st.vert(k.x, k.y, k.z, nx / d, ny / d, nz / d, k.s, k.t, k.edge, k.hollow);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = base + j * W + i, b = a + 1, d = a + W, c = d + 1;
    if (o.flip) st.quad(a, d, c, b); else st.quad(a, b, c, d);
  }
}
