// Tow and control lines between engines and cockpit (3Z, 2026-12-28). Until then all 26 racers hung on the same black hose with five brass clamps, and the clamps
// were painted by the shader. Now every racer has its own kind of line. Path, fittings and movement stay with `buildFlexCables` (podAssembly.ts): a line is only
// what is strung along that path. All of it is one mesh with one material, colour and metal travel with the vertex (`aCab`).
// Numbers of links, ribs and rows never depend on the length: engines that float on their own share out the vertices evenly.
import * as THREE from 'three';
import { cyl, lathe, prof, rbox, torus } from './podKit';

export type LineKind =
  | 'hose'     // woven hose, two thin lines beside it, brass clamps
  | 'chain'    // forged links, each a quarter turn on
  | 'joints'   // stiff bars between ball joints
  | 'duct'     // wide ribbed duct
  | 'rope'     // n strands laid into a rope
  | 'ribbon'   // n thin lines side by side, held by spacers (two of them: a ladder)
  | 'conduit'  // line of light in a wound cage
  | 'tendon';  // grown, with nodes like a stalk

export interface LineLook { kind: LineKind; /** the line · tracer, clamps, spacers */ c: [string, string]; /** half width in metres */ r: number; n?: number; /** the first colour is bare metal */ bare?: boolean; /** share of the usual sag, 1 without it: under load a line runs almost straight */ sag?: number }

/** Racer → line. Two racers may share a kind, never kind, colour and number. */
export const LINES: Record<string, LineLook> = {
  aurora:  { kind: 'ribbon', c: ['#2f62c8', '#dfe6ee'], r: 0.062, n: 5 },
  brute:   { kind: 'chain', c: ['#6f6a62', '#c9a227'], r: 0.06, bare: true },
  gasvaro: { kind: 'tendon', c: ['#1d5a45', '#c08a4a'], r: 0.05 },
  bomquad: { kind: 'rope', c: ['#b8893a', '#2a241c'], r: 0.055, n: 2, bare: true },
  mavik:   { kind: 'ribbon', c: ['#c9ccd2', '#b3202c'], r: 0.075, n: 2, bare: true },
  rattis:  { kind: 'tendon', c: ['#2a1838', '#8a3fd0'], r: 0.05 },
  aldo:    { kind: 'duct', c: ['#3d7f9e', '#b9693a'], r: 0.068 },
  teemo:   { kind: 'chain', c: ['#8a4b2c', '#d8d2c6'], r: 0.056, bare: true },
  elana:   { kind: 'ribbon', c: ['#d83fa8', '#e9e4ea'], r: 0.07, n: 3 },
  odo:     { kind: 'joints', c: ['#3a3d36', '#7a6a3a'], r: 0.050, sag: 0.32 },
  cyclone: { kind: 'hose', c: ['#3a2f22', '#8d8f94'], r: 0.058 },
  halo:    { kind: 'conduit', c: ['#7fe0ff', '#c7d3df'], r: 0.055 },
  manta:   { kind: 'duct', c: ['#4a4a40', '#c79a2e'], r: 0.056 },
  volt:    { kind: 'ribbon', c: ['#3a3f78', '#e6e2d6'], r: 0.068, n: 4 },
  kestrel: { kind: 'rope', c: ['#232325', '#5c4a30'], r: 0.045, n: 3, sag: 0.32 },
  vanta:   { kind: 'conduit', c: ['#c04cff', '#3a3a44'], r: 0.055 },
  codex:   { kind: 'joints', c: ['#d8d4cc', '#e2552b'], r: 0.052 },
  vesper:  { kind: 'conduit', c: ['#6dffc0', '#d9c79a'], r: 0.05 },
  bastion: { kind: 'joints', c: ['#8e2222', '#2b2c30'], r: 0.062 },
  gpt01:   { kind: 'hose', c: ['#d9d6cf', '#d1432c'], r: 0.056 },
  silex:   { kind: 'tendon', c: ['#d9c58a', '#5b2fae'], r: 0.052 },
  nautil:  { kind: 'duct', c: ['#3b3a36', '#3f5f5c'], r: 0.050, sag: 0.32 },
  vortex:  { kind: 'rope', c: ['#e9e4dc', '#d23b22'], r: 0.056, n: 4 },
  khepra:  { kind: 'rope', c: ['#c79a34', '#24439c'], r: 0.056, n: 3, bare: true },
  helix:   { kind: 'rope', c: ['#5a4638', '#2c2b2a'], r: 0.044, n: 3, bare: true, sag: 0.32 },
  cinder:  { kind: 'hose', c: ['#17171a', '#b88a4a'], r: 0.058 },
};

/** What `aCab.w` tells the shader: 0 woven sheath .. 1 bare metal, `LIGHT` a line that shines by itself. */
export const LIGHT = 2;
const { PI, sin, cos, abs, max, round } = Math, TAU = 2 * PI;
type Paint = readonly [number, number, number, number];
const paint = (hex: string, metal: number): Paint => { const c = new THREE.Color(hex); return [c.r, c.g, c.b, metal]; };

function coated(g: THREE.BufferGeometry, p: Paint | ((i: number) => Paint)) {
  const n = g.attributes.position.count, a = new Float32Array(n * 4); for (let i = 0; i < n; i++) a.set(typeof p === 'function' ? p(i) : p, i * 4);
  g.setAttribute('aCab', new THREE.BufferAttribute(a, 4)); return g;
}

/** Points and turning-free frames at even steps along a path. */
class Rail {
  readonly P: THREE.Vector3[] = []; readonly T: THREE.Vector3[] = []; readonly N: THREE.Vector3[] = []; readonly B: THREE.Vector3[] = []; readonly length: number;
  constructor(pts: THREE.Vector3[], readonly rows: number) {
    const c = new THREE.CatmullRomCurve3(pts); c.arcLengthDivisions = max(200, rows * 2); this.length = c.getLength(); let n = new THREE.Vector3(1, 0, 0);
    for (let i = 0; i <= rows; i++) { const p = c.getPointAt(i / rows), t = c.getTangentAt(i / rows); n = n.clone().addScaledVector(t, -n.dot(t)).normalize(); this.P.push(p); this.T.push(t); this.N.push(n); this.B.push(t.clone().cross(n)); }
  }
  /** Tube round the path, shifted by `off` (sideways, up) in its own frame. */
  tube(sides: number, R: (t: number) => number, off?: (t: number) => [number, number], from = 0, to = this.rows, step = 1) {
    const pos: number[] = [], uv: number[] = [], idx: number[] = [], p = new THREE.Vector3(); let k = 0;
    for (let i = from; i <= to; i += step, k++) { const t = i / this.rows, r = R(t), [x, y] = off ? off(t) : [0, 0]; for (let j = 0; j <= sides; j++) { const a = j / sides * TAU; p.copy(this.P[i]).addScaledVector(this.N[i], x + cos(a) * r).addScaledVector(this.B[i], y + sin(a) * r); pos.push(p.x, p.y, p.z); uv.push(t, j / sides); } }
    for (let i = 0; i < k - 1; i++) for (let j = 0; j < sides; j++) { const a = i * (sides + 1) + j, b = a + sides + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    // the seam of a tube: its two edges share one normal
    const n = g.attributes.normal; for (let i = 0; i < k; i++) { const a = i * (sides + 1), b = a + sides, v = new THREE.Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); }
    return g;
  }
  /** Frame at a place 0..1 with its Y axis along the path (the axis of `cyl`), rolled by `roll`. */
  at(t: number, roll = 0) { const i = Math.min(this.rows, max(0, round(t * this.rows))), x = this.N[i].clone().multiplyScalar(cos(roll)).addScaledVector(this.B[i], sin(roll)), y = this.T[i].clone(), z = x.clone().cross(y); return new THREE.Matrix4().makeBasis(x, y, z).setPosition(this.P[i]); }
}

/** Free part of the line: behind the gland at the cockpit, ahead of the saddle on the engine. */
const FROM = 0.045, TO = 0.985;

/** Strings a line along `pts` (cockpit → engine). `q`: 1 „Niedrig“ .. 4 „Extrem“, `many`: more than two engines, the line is then built more simply below „Extrem“. */
export function buildLine(look: LineLook, pts: THREE.Vector3[], q: number, many: boolean): THREE.BufferGeometry[] {
  const { kind, r, n = 3, bare } = look, main = paint(look.c[0], bare ? 0.92 : kind === 'joints' ? 0.35 : 0), extra = paint(look.c[1], 0.85), lod = (a: number, b: number, c: number, d: number) => [a, many ? max(3, round(b * 0.6)) : b, many ? max(3, round(c * 0.62)) : c, d][q - 1], rich = q >= (many ? 3 : 2);
  const out: THREE.BufferGeometry[] = [], add = (g: THREE.BufferGeometry, p: Paint | ((i: number) => Paint)) => { out.push(coated(g, p)); }, along = (k: number, i: number) => FROM + (TO - FROM) * (i + 0.5) / k;
  const clamp = (rail: Rail, t: number, R: number, h: number) => add(lathe(prof([[R * 0.9, -h / 2, 1], [R, -h * 0.42], [R, h * 0.42], [R * 0.9, h / 2, 1]]), lod(6, 8, 12, 16), 0).rotateX(-PI / 2).applyMatrix4(rail.at(t)), extra);
  if (kind === 'hose') {
    const rail = new Rail(pts, lod(14, 20, 40, 56)); add(rail.tube(lod(5, 6, 10, 14), () => r), main); for (const [x, y, w] of [[r * 1.75, r * 0.5, 0.024], [-r * 1.5, -r * 0.6, 0.017]]) if (q > 1 || x > 0) add(rail.tube(lod(3, 4, 6, 8), () => w, t => [x * sin(PI * Math.min(1, t * 6)) ** 0.5, y]), paint(look.c[0], 0.2));
    if (rich) for (const t of [0.06, 0.2, 0.36, 0.52, 0.68, 0.82]) clamp(rail, t, r * 1.32, t < 0.1 ? 0.17 : 0.07);
  } else if (kind === 'chain') {
    const k = lod(16, 24, 38, 58), rail = new Rail(pts, k * 2), L = rail.length * (TO - FROM) / k; // (a link is 1.42 of its pitch long, so that it grips the next one)
    for (let i = 0; i < k; i++) add(torus(r * 0.86, r * 0.3, lod(3, 3, 5, 7), many && q === 3 ? 11 : lod(6, 8, 13, 16)).scale(1, L * 0.71 / (r * 1.16), 1).applyMatrix4(rail.at(along(k, i), i % 2 ? PI / 2 : 0)), i % 9 === 4 ? extra : main);
    if (rich) add(rail.tube(4, () => 0.014, () => [r * 1.5, 0], 1, k * 2 - 1, 2), paint(look.c[1], 0.1));
  } else if (kind === 'joints') {
    const k = lod(8, 11, 17, 21), rail = new Rail(pts, k * 4), L = rail.length * (TO - FROM) / k, s = lod(5, 7, 12, 16);
    for (let i = 0; i < k; i++) {
      const m = rail.at(along(k, i)); add(lathe(prof([[r * 0.5, -L * 0.46], [r * 0.92, -L * 0.42, 1], [r * 0.92, -L * 0.32], [r * 0.6, -L * 0.24], [r * 0.6, L * 0.24], [r * 0.92, L * 0.32], [r * 0.92, L * 0.42, 1], [r * 0.5, L * 0.46]]), s, 0).rotateX(-PI / 2).applyMatrix4(m), main);
      if (i) add(lathe(prof([[r * 0.2, -r * 0.7], [r * 0.62, -r * 0.42], [r * 0.76, 0], [r * 0.62, r * 0.42], [r * 0.2, r * 0.7]]), s, 0).applyMatrix4(rail.at(FROM + (TO - FROM) * i / k)), extra);
      if (q >= 3 && !many) add(cyl(r * 0.66, r * 0.66, L * 0.1, 10).applyMatrix4(m), extra);
    }
    if (rich) add(rail.tube(4, () => 0.013, () => [0, r * 1.35], 1, k * 4 - 1, 2), paint(look.c[1], 0.1));
  } else if (kind === 'duct') {
    const ribs = lod(20, 34, 74, 96), per = q >= 3 ? 3 : 2, rail = new Rail(pts, ribs * per); add(rail.tube(lod(5, 6, 9, 13), t => { const w = (t * ribs) % 1; return r * (per === 3 ? (abs(w - 0.34) < 0.17 ? 1.12 : 0.84) : w > 0.25 && w < 0.75 ? 1.12 : 0.86); }), main);
    if (rich) { for (const t of [0.055, 0.3, 0.55, 0.8]) clamp(rail, t, r * 1.24, 0.1); add(rail.tube(4, () => 0.016, () => [0, -r * 1.5], ribs * per % 2, ribs * per, 6), paint(look.c[1], 0.3)); }
  } else if (kind === 'rope') {
    const turns = 13, rows = turns * lod(4, 5, 9, 12), rail = new Rail(pts, rows), w = r * (n === 2 ? 0.5 : n === 3 ? 0.46 : 0.4), h = r - w;
    for (let s = 0; s < n; s++) add(rail.tube(lod(3, 4, 5, 8), () => w, t => { const a = s / n * TAU + t * turns * TAU; return [cos(a) * h, sin(a) * h]; }), s === n - 1 ? paint(look.c[1], bare ? 0.7 : 0) : main);
    if (rich) for (const t of [0.055, 0.28, 0.5, 0.72, 0.9]) clamp(rail, t, r * 1.2, t < 0.1 ? 0.16 : 0.06);
  } else if (kind === 'ribbon') {
    const rail = new Rail(pts, lod(14, 20, 36, 52)), w = n === 2 ? 0.02 : Math.min(0.021, r * 0.9 / n), wide = n === 2 ? r * 1.35 : r * 1.25, k = n === 2 ? lod(6, 9, 15, 19) : lod(4, 6, 9, 12);
    for (let i = 0; i < n; i++) { const x = (i / (n - 1) * 2 - 1) * wide; add(rail.tube(lod(3, 4, 6, 8), () => w, () => [x, 0]), n > 2 && i % 2 ? paint(look.c[1], 0) : main); }
    for (let i = 0; i < k; i++) add(rbox(wide * 2 + 0.05, n === 2 ? 0.028 : 0.05, 0.042, 0.008).applyMatrix4(rail.at(along(k, i))), extra);
  } else if (kind === 'conduit') {
    const turns = 15, per = lod(3, 6, 12, 16), rows = turns * per, rail = new Rail(pts, rows), k = lod(5, 8, 13, 17); add(rail.tube(lod(4, 5, 8, 10), () => r * 0.42, undefined, 0, rows, max(1, round(per / 3))), paint(look.c[0], LIGHT)); // (the core is straight enough for a third of the rows)
    for (let s = 0; s < (q >= 3 ? 2 : 1); s++) add(rail.tube(lod(3, 3, 4, 6), () => r * 0.15, t => { const a = s * PI + t * turns * TAU; return [cos(a) * r * 0.86, sin(a) * r * 0.86]; }), extra);
    for (let i = 0; i < k; i++) clamp(rail, along(k, i), r * 1.1, 0.055);
  } else { // tendon
    const nodes = lod(9, 12, 16, 20), per = lod(3, 4, 6, 8), rail = new Rail(pts, nodes * per), bump = (t: number) => { const w = abs(((t * nodes) % 1) - 0.5) * 2; return w ** 3; };
    add(rail.tube(lod(5, 6, 9, 12), t => r * (0.62 + 0.42 * bump(t))), i => { const s = lod(5, 6, 9, 12) + 1, b = bump(Math.floor(i / s) / (nodes * per)); const m = b > 0.55 ? (b - 0.55) / 0.45 : 0, e = paint(look.c[1], 0.25); return [main[0] + (e[0] - main[0]) * m, main[1] + (e[1] - main[1]) * m, main[2] + (e[2] - main[2]) * m, 0.12 + 0.2 * m]; });
    for (const d of [-1, 1]) if (rich) add(rail.tube(lod(3, 4, 5, 6), () => 0.013, t => [d * r * (0.9 + 0.5 * bump(t)), r * 0.35]), paint(look.c[1], 0.2));
  }
  return out;
}

/** The same line on a rival: one body without colours, it shares the dark metal of his cockpit. */
export function rivalLine(look: LineLook, pts: THREE.Vector3[]) {
  const r = look.r * 0.95, rail = new Rail(pts, look.kind === 'chain' || look.kind === 'joints' || look.kind === 'tendon' ? 16 : 10), knot = look.kind === 'hose' || look.kind === 'rope' || look.kind === 'conduit' ? 0 : look.kind === 'duct' ? 0.1 : 0.34;
  return look.kind === 'ribbon' ? rail.tube(4, () => r * 0.8, undefined) : rail.tube(5, t => r * (1 - knot + (round(t * rail.rows) % 2 ? 2 * knot : 0)));
}

/** End fittings and saddles keep the brass of before, the shader needs their colour too. */
export const fitting = (g: THREE.BufferGeometry, look: LineLook) => coated(g, look.kind === 'hose' ? paint(look.c[1], 0.88) : paint('#b88a4a', 0.88));
