import * as THREE from "three/webgpu";
import { MAT, MB, curve, v3, type Feat, type Mat, type P2, type Surf } from "./geo";
import type { DecalId, Rect } from "./decals";
import { DEG, TAU, clamp, lerp, smooth } from "./util";

/**
 * Triebwerksgondel. Lokale Achsen: +Z Flugrichtung, +X außen, -X zur Mitte.
 * a = Abstand von der Einlasslippe (0..6.4 m), z = 3.2 - a.
 */
export const LEN = 6.4;
export const Z0 = 3.2;
const TAB: P2[] = [[0, 0.7], [0.12, 0.752], [0.35, 0.783], [0.7, 0.8], [1.5, 0.815], [2.6, 0.795], [3.2, 0.77], [3.9, 0.735], [4.5, 0.685], [5, 0.632], [5.3, 0.6], [6.4, 0.5]];
export function R0(a: number) {
  let i = 0;
  while (i < TAB.length - 2 && a > TAB[i + 1][0]) i++;
  const p0 = TAB[Math.max(0, i - 1)], p1 = TAB[i], p2 = TAB[i + 1], p3 = TAB[Math.min(TAB.length - 1, i + 2)];
  const t = clamp((a - p1[0]) / (p2[0] - p1[0])), h = p2[0] - p1[0];
  const m1 = ((p2[1] - p0[1]) / (p2[0] - p0[0] || 1)) * h, m2 = ((p3[1] - p1[1]) / (p3[0] - p1[0] || 1)) * h, t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * p1[1] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2[1] + (t3 - t2) * m2;
}
const hexK = (a: number) => 0.62 * smooth(0.05, 0.75, a) * (1 - smooth(4.1, 5.35, a));
const hexF = (th: number, k: number) => {
  let p = (th - Math.PI / 3) % (Math.PI / 3);
  if (p < 0) p += Math.PI / 3;
  return 1 + k * (1 / Math.cos(p - Math.PI / 6) - 1);
};
export const RR = (th: number, a: number) => R0(a) * hexF(th, hexK(a));
export const shell = (off = 0): Surf => (th, a, o) => { const r = RR(th, a) + off; o.set(Math.cos(th) * r, Math.sin(th) * r, -a); };
const P = (th: number, r: number, a: number) => v3(Math.cos(th) * r, Math.sin(th) * r, -a);
/** Lokaler Rahmen auf der Hülle: x tangential, y nach vorn, z nach außen. */
const rad = (m: MB, th: number, r: number, a: number) => m.aim(P(th, r, a), v3(Math.cos(th), Math.sin(th), 0), v3(0, 0, 1));
export const radM = (th: number, r: number, a: number) => new THREE.Matrix4().makeBasis(v3(-Math.sin(th), Math.cos(th), 0), v3(0, 0, 1), v3(Math.cos(th), Math.sin(th), 0)).setPosition(P(th, r, a));

const FACE = { top: 90 * DEG, outU: 30 * DEG, outL: -30 * DEG, bot: -90 * DEG, inL: -150 * DEG, inU: 150 * DEG };
const HALF = 26.1 * DEG;

function beam(m: MB, pts: THREE.Vector3[], x: THREE.Vector3, w: number, h: number, b = 0.006) {
  const s: P2[] = [];
  const n = 2;
  for (const [cx, cy, a0] of [[1, -1, -90], [1, 1, 0], [-1, 1, 90], [-1, -1, 180]]) for (let i = 0; i <= n; i++) {
    const a = (a0 + (i / n) * 90) * DEG;
    s.push([cx * (w / 2 - b) + Math.cos(a) * b, cy * (h / 2 - b) + Math.sin(a) * b]);
  }
  const N = pts.length - 1, L = [0];
  for (let i = 1; i <= N; i++) L.push(L[i - 1] + pts[i].distanceTo(pts[i - 1]));
  const y = pts.map((_, i) => { const t = v3().subVectors(pts[Math.min(N, i + 1)], pts[Math.max(0, i - 1)]).normalize(); return v3().crossVectors(t, x).normalize(); });
  m.grid(s.length, N, (_u, _v, g, i, j) => {
    const q = s[i % s.length], p = pts[j];
    g.x = p.x + x.x * q[0] + y[j].x * q[1]; g.y = p.y + x.y * q[0] + y[j].y * q[1]; g.z = p.z + x.z * q[0] + y[j].z * q[1];
    g.s = i * 0.012; g.t = L[j]; g.e = 0.55;
  }, { wrap: true });
}

/** Verdrehte Schaufel auf Zylinderfläche. */
function blade(m: MB, th0: number, a0: number, r0: number, r1: number, c0: number, c1: number, b0: number, b1: number, thick: number, sweep = 0, nu = 16, nv = 12) {
  m.grid(m.seg(nu, 10), m.seg(nv, 6), (u, s, g) => {
    const r = lerp(r0, r1, s), b = lerp(b0, b1, s) * DEG, c = lerp(c0, c1, s), x = 0.5 * Math.cos(u * TAU);
    const d = Math.sin(u * TAU) * thick * lerp(1, 0.38, s) * (0.6 + 0.8 * (0.5 - x)) * 0.5 + (0.25 - x * x) * c * 0.16;
    const th = th0 + (x * c * Math.sin(b) + d * Math.cos(b)) / r, a = a0 - x * c * Math.cos(b) + d * Math.sin(b) + sweep * s * s;
    g.x = Math.cos(th) * r; g.y = Math.sin(th) * r; g.z = -a; g.s = s * (r1 - r0); g.t = x * c;
    g.e = smooth(0.44, 0.5, x);
  }, { wrap: true, flip: true });
}

function clevis(m: MB, p: THREE.Vector3, n: THREE.Vector3, up: THREE.Vector3, s = 1) {
  m.aim(p, n, up);
  m.use(MAT.gun).at(0, 0, 0.012 * s).box(0.13 * s, 0.16 * s, 0.026 * s, 0.006); m.pop();
  for (const x of [-1, 1]) for (const y of [-1, 1]) m.use(MAT.steel).bolt(v3(x * 0.048 * s, y * 0.062 * s, 0.025 * s), v3(0, 0, 1), 0.009 * s);
  for (const x of [-0.03, 0.03]) {
    m.use(MAT.titan).at(x * s, 0, 0, 0, Math.PI / 2, 0);
    m.extrude([[-0.02 * s, -0.05 * s], [-0.02 * s, 0.05 * s], [-0.09 * s, 0.034 * s], [-0.125 * s, 0.018 * s], [-0.125 * s, -0.018 * s], [-0.09 * s, -0.034 * s]], -0.007 * s, 0.007 * s, 0.002, 0.012 * s);
    m.pop();
  }
  m.use(MAT.chrome).at(0, 0, 0.1 * s, 0, Math.PI / 2, 0).cyl(0.014 * s, -0.05 * s, 0.05 * s, 16, 0.003); m.pop();
  m.pop();
}

/** Schlauch mit Schellen. */
function hose(m: MB, pts: THREE.Vector3[], r: number, mat: Mat, ribs = 0, clamps = 0) {
  const path = curve(pts, Math.max(10, Math.round((ribs ? 90 : 26) * m.q)));
  m.use(mat).tube(path, r, 9, { ribs, ribAmp: 0.14 });
  m.use(MAT.steel);
  for (let i = 1; i <= clamps; i++) {
    const k = Math.round((i / (clamps + 1)) * (path.length - 1)), d = v3().subVectors(path[k + 1], path[k - 1]);
    m.aim(path[k], d).turn([[-0.008, r * 0.9], [-0.008, r * 1.28], [0.008, r * 1.28], [0.008, r * 0.9]], 14, 0.002).pop();
  }
}

export interface FlapDef { geo: THREE.BufferGeometry; m: THREE.Matrix4; th: number; lug: THREE.Vector3; base: THREE.Vector3 }
export interface NacelleGeo {
  body: THREE.BufferGeometry; fan: THREE.BufferGeometry; stage2: THREE.BufferGeometry;
  flaps: FlapDef[];
  act: [THREE.BufferGeometry, THREE.BufferGeometry, THREE.BufferGeometry];
  petal: THREE.BufferGeometry; canard: THREE.BufferGeometry; rudder: THREE.BufferGeometry;
  canardAt: THREE.Vector3; rudderM: THREE.Matrix4;
  emit: THREE.Vector3[]; anchors: THREE.Vector3[];
  tris: number;
}

export function buildNacelle(q: number): NacelleGeo {
  const m = new MB(q), S = shell(), O = { out: -1 as const };
  m.at(0, 0, Z0);

  /* ---------- Einlass ---------- */
  const lip = [];
  for (let i = 0; i <= 22; i++) { const p = (i / 22) * Math.PI; lip.push({ a: 0.11 - 0.11 * Math.sin(p), r: 0.665 - 0.067 * Math.cos(p), e: Math.sin(p) ** 4 * 0.5 }); }
  m.use(MAT.steel, 0.06).lathe(lip, 160);
  m.use(MAT.clay).turn([[0.112, 0.7], [0.112, 0.735], [0.2, 0.762], [0.3, 0.776], [0.4, 0.786], [0.408, 0.776], [0.418, 0.776], [0.426, 0.788], [0.55, 0.795], [0.645, 0.798], [0.645, 0.74]], 168, 0.004, { mod: (th, a, rr) => rr * hexF(th, hexK(a)) });
  for (let i = 0; i < 36; i++) { const th = (i / 36) * TAU + 0.04, a = 0.6; m.use(MAT.steel).bolt(P(th, RR(th, a) - 0.001, a), v3(Math.cos(th), Math.sin(th), 0), 0.0085); }
  m.use(MAT.gun).turn([[1.5, 0.597], [1.18, 0.597], [1.18, 0.588], [1.14, 0.588], [1.14, 0.597], [0.96, 0.597], [0.96, 0.59], [0.58, 0.59], [0.58, 0.598], [0.11, 0.598]], 128, 0.003, { maxLen: 0.09 });
  // Pitot-Sonden
  for (const th of [62 * DEG, -58 * DEG]) {
    m.use(MAT.chrome).pipe([P(th, 0.79, 0.5), P(th, 0.87, 0.44), P(th, 0.875, 0.2)], 0.007, 0.05);
    rad(m, th, RR(th, 0.5) - 0.004, 0.5).use(MAT.gun).at(0, 0, 0).cyl(0.026, -0.014, 0, 20, 0.004).pop().pop();
  }

  /* ---------- Statoren ---------- */
  m.use(MAT.titan);
  for (let i = 0; i < 26; i++) blade(m, (i / 26) * TAU, 1.04, 0.2, 0.595, 0.11, 0.13, -16, -10, 0.014, 0, 12, 5);
  m.use(MAT.iron).turn([[1.44, 0.21], [0.95, 0.205], [0.95, 0.0]].reverse() as P2[], 64, 0.004);
  m.use(MAT.iron, 0, 0.55).turn([[1.46, 0], [1.46, 0.6]], 48, 0.001);

  /* ---------- Rahmenstruktur unter der Panzerung ---------- */
  const fr: P2[] = [[0.62, 0.66]];
  for (let a = 0.72; a < 2.55; a += 0.226) fr.push([a, -0.1], [a, -0.062], [a + 0.034, -0.062], [a + 0.034, -0.1]);
  fr.push([2.58, -0.1]);
  m.use(MAT.iron, 0, 0.3).turn(fr.map(([a, d]) => (d < 0 ? [a, R0(a) + d] : [a, d]) as P2), 96, 0.004, { mod: (th, a, rr) => rr * hexF(th, hexK(a)) });

  /* ---------- Panzerplatten vorn ---------- */
  const louv = (x0: number, x1: number, y0: number, y1: number, n: number): Feat => ({ k: "louver", x0, x1, y0, y1, d: 0.016, n });
  const hatch = (x0: number, x1: number, y0: number, y1: number): Feat => ({ k: "groove", x0, x1, y0, y1, d: 0.0045, w: 0.005 });
  const plate = (th: number, a0: number, a1: number, mat: Mat, feat: Feat[], bolts = 5) => {
    m.use(mat).panel(S, th - HALF, th + HALF, a0, a1, { ...O, th: 0.034, lift: -0.034, bev: 0.0075, rad: 0.035, feat, seed: th * 1.7 + a0 });
    m.use(MAT.steel);
    for (const s of [-1, 1]) for (let i = 0; i < bolts; i++) {
      const a = lerp(a0 + 0.05, a1 - 0.05, i / (bolts - 1)), t = th + s * (HALF - 0.032 / R0(a));
      m.bolt(P(t, RR(t, a) - 0.0008, a), v3(Math.cos(t), Math.sin(t), 0), 0.0078);
    }
    for (const f of feat) if (f.k === "groove") for (const [x, y] of [[f.x0, f.y0], [f.x1, f.y0], [f.x0, f.y1], [f.x1, f.y1]]) {
      const cx = (f.x0 + f.x1) / 2, cy = (f.y0 + f.y1) / 2, t = th - HALF + lerp(x, cx, 0.14) * 2 * HALF, a = a0 + lerp(y, cy, 0.1) * (a1 - a0);
      m.bolt(P(t, RR(t, a) - 0.0008, a), v3(Math.cos(t), Math.sin(t), 0), 0.0062);
    }
  };
  const A0 = 0.7, A1 = 1.535, B0 = 1.58, B1 = 2.535;
  plate(FACE.top, A0, A1, MAT.ivory, [{ k: "sink", x0: 0.2, x1: 0.8, y0: 0.1, y1: 0.9, d: 0.005 }, hatch(0.3, 0.7, 0.18, 0.5), louv(0.3, 0.7, 0.6, 0.84, 7)]);
  plate(FACE.outU, A0, A1, MAT.ivory, [{ k: "raise", x0: 0.08, x1: 0.92, y0: 0.07, y1: 0.2, d: 0.005 }, hatch(0.6, 0.88, 0.64, 0.92)]);
  plate(FACE.outL, A0, A1, MAT.ivory, [hatch(0.14, 0.5, 0.1, 0.42), louv(0.16, 0.84, 0.55, 0.88, 9)]);
  plate(FACE.bot, A0, A1, MAT.graphite, [{ k: "sink", x0: 0.12, x1: 0.88, y0: 0.08, y1: 0.92, d: 0.007 }]);
  plate(FACE.inL, A0, A1, MAT.graphite, [louv(0.2, 0.8, 0.14, 0.52, 9), hatch(0.2, 0.8, 0.62, 0.88)]);
  plate(FACE.inU, A0, A1, MAT.ivory, [hatch(0.18, 0.82, 0.16, 0.6)]);
  plate(FACE.top, B0, B1, MAT.ivory, [{ k: "raise", x0: 0.36, x1: 0.64, y0: 0.05, y1: 0.95, d: 0.007 }, hatch(0.07, 0.29, 0.3, 0.7), hatch(0.71, 0.93, 0.3, 0.7)], 6);
  plate(FACE.outU, B0, B1, MAT.ivory, [{ k: "sink", x0: 0.1, x1: 0.9, y0: 0.06, y1: 0.94, d: 0.0035 }], 6);
  plate(FACE.outL, B0, B1, MAT.clay, [louv(0.14, 0.46, 0.12, 0.88, 14), hatch(0.56, 0.88, 0.14, 0.5), hatch(0.56, 0.88, 0.58, 0.88)], 6);
  plate(FACE.bot, B0, B1, MAT.graphite, [hatch(0.2, 0.8, 0.1, 0.44), louv(0.2, 0.8, 0.56, 0.9, 9)], 6);
  plate(FACE.inL, B0, B1, MAT.graphite, [hatch(0.12, 0.6, 0.5, 0.9)], 6);
  plate(FACE.inU, B0, B1, MAT.ivory, [louv(0.3, 0.7, 0.56, 0.9, 8)], 6);

  /* ---------- Längsholme an den Sechskant-Ecken ---------- */
  const corners = [60, 0, -60, -120, 180, 120].map((d) => d * DEG);
  for (const th of corners) {
    const pts: THREE.Vector3[] = [];
    for (let a = 0.655; a <= 5.12; a += 0.09) pts.push(P(th, RR(th, a) - 0.02, a));
    m.use(MAT.titan, 0.02); beam(m, pts, v3(-Math.sin(th), Math.cos(th), 0), 0.052, 0.052, 0.008);
    for (let a = 0.74; a < 5.05; a += 0.165) m.use(MAT.steel).bolt(P(th, RR(th, a) + 0.0055, a), v3(Math.cos(th), Math.sin(th), 0), 0.0085);
    // Laschen über den Plattenstößen
    for (const a of [1.558, 2.59, 3.93]) { rad(m, th, RR(th, a) + 0.008, a).use(MAT.gun).box(0.1, 0.085, 0.012, 0.004).pop(); for (const s of [-1, 1]) m.use(MAT.steel).bolt(v3().copy(P(th, RR(th, a) + 0.014, a)).add(v3(-Math.sin(th) * 0.034 * s, Math.cos(th) * 0.034 * s, 0)), v3(Math.cos(th), Math.sin(th), 0), 0.01); }
  }

  /* ---------- Kernsektion: Brennkammern, Verteiler, Leitungen ---------- */
  m.use(MAT.titan).turn([[2.5, 0.5], [2.7, 0.5], [2.7, 0.565], [2.735, 0.565], [2.735, 0.48], [3.36, 0.462], [3.36, 0.535], [3.395, 0.535], [3.395, 0.462], [3.93, 0.48], [3.93, 0.57], [3.98, 0.57]], 128, 0.005, { maxLen: 0.12, heat: (a) => smooth(2.6, 4, a) * 0.32 });
  m.use(MAT.steel).boltRing(0.545, 2.7, 40, 0.0085, 1).boltRing(0.515, 3.395, 40, 0.008, -1);
  for (const [a0, a1] of [[2.55, 2.63], [3.9, 3.985]]) {
    m.use(a0 > 3 ? MAT.titan : MAT.gun, 0.12).turn([[a0, 0.56], [a0, R0(a0) - 0.012], [a1, R0(a1) - 0.012], [a1, 0.56]], 120, 0.005, { mod: (th, a, rr) => (rr > 0.6 ? rr * hexF(th, hexK(a)) : rr) });
  }
  m.use(MAT.copper).torus(0.626, 0.0145, 2.665, 128, 12);
  m.use(MAT.brass).torus(0.598, 0.0085, 3.47, 112, 10);
  for (let i = 0; i < 12; i++) {
    const th = (i / 12) * TAU + 0.13;
    m.at(Math.cos(th) * 0.552, Math.sin(th) * 0.552, 0);
    m.use(MAT.titan, 0.12).turn([[2.79, 0], [2.79, 0.03], [2.815, 0.034], [2.85, 0.06], [2.95, 0.063], [2.955, 0.069], [2.975, 0.069], [2.98, 0.063], [3.13, 0.063], [3.135, 0.069], [3.155, 0.069], [3.16, 0.063], [3.27, 0.06], [3.32, 0.036], [3.36, 0.034]], 28, 0.004, { heat: (a) => 0.08 + smooth(2.8, 3.36, a) * 0.42 });
    m.pop();
    m.use(MAT.copper).pipe([P(th, 0.622, 2.665), P(th, 0.612, 2.735), P(th, 0.553, 2.76), P(th, 0.552, 2.795)], 0.0075, 0.03, MAT.brass, 8);
    const t2 = th + 0.1;
    m.use(MAT.steel); rad(m, t2, 0.588, 3.04).cyl(0.0125, -0.05, 0, 12, 0.002).pop();
    hose(m, [P(t2, 0.636, 3.04), P(t2 + 0.03, 0.662, 3.12), P(t2 + 0.05, 0.64, 3.3), P(t2 + 0.02, 0.604, 3.46)], 0.0062, i % 3 ? MAT.hoseRed : MAT.rubber);
  }
  // Kabelbaum rundum mit Schellen
  for (let k = 0; k < 4; k++) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 90; i++) { const th = (i / 90) * TAU; pts.push(P(th, 0.582 + Math.cos(k * 1.7 + i * 0.35) * 0.007 + k * 0.002, 3.62 + Math.sin(k * 1.57 + i * 0.35) * 0.012)); }
    m.use([MAT.rubber, MAT.hoseBlue, MAT.rubber, MAT.hoseRed][k]).tube(pts, 0.0078, 7, { cap: false });
  }
  for (let i = 0; i < 14; i++) { const th = (i / 14) * TAU; rad(m, th, 0.585, 3.62).use(MAT.steel).box(0.018, 0.06, 0.044, 0.004).pop(); }
  // Axiale Leitungen neben den Holmen
  const lines: [number, number, Mat][] = [[52, 0.011, MAT.steel], [66, 0.008, MAT.copper], [-8, 0.013, MAT.steel], [9, 0.008, MAT.copper], [-52, 0.009, MAT.steel], [-68, 0.012, MAT.copper], [-112, 0.01, MAT.steel], [-127, 0.008, MAT.brass], [112, 0.012, MAT.steel], [128, 0.009, MAT.copper], [172, 0.012, MAT.steel], [188, 0.009, MAT.copper]];
  lines.forEach(([d, rr, mat], i) => {
    const th = d * DEG, r1 = 0.69 - (i % 3) * 0.012;
    m.use(mat, 0.05).pipe([P(th, 0.53, 2.68 + (i % 2) * 0.03), P(th, r1, 2.72), P(th, r1, 3.1 + (i % 4) * 0.09), P(th + 0.05, r1 - 0.02, 3.24 + (i % 4) * 0.09), P(th + 0.05, r1 - 0.03, 3.84), P(th + 0.05, 0.55, 3.9)], rr, 0.05, MAT.brass);
  });
  // Nebenaggregate an den Ecken
  for (const [d, a, w, h, t] of [[60, 3.12, 0.15, 0.3, 0.075], [-60, 3.05, 0.17, 0.24, 0.09], [0, 3.36, 0.13, 0.22, 0.07], [120, 3.2, 0.14, 0.32, 0.08], [-120, 3.4, 0.16, 0.2, 0.09], [180, 3.0, 0.15, 0.26, 0.07]]) {
    const th = d * DEG;
    rad(m, th, 0.612, a);
    m.use(MAT.gun).box(w, h, t, 0.012, 3);
    for (let i = 0; i < 6; i++) m.use(MAT.gun).at(0, (i / 5 - 0.5) * h * 0.72, t / 2 + 0.006).box(w * 0.78, 0.008, 0.016, 0.0025).pop();
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) m.use(MAT.steel).bolt(v3(sx * w * 0.43, sy * h * 0.44, t / 2), v3(0, 0, 1), 0.0065);
    m.use(MAT.brass).at(w * 0.2, h / 2, 0, -Math.PI / 2).cyl(0.017, -0.035, 0.005, 16, 0.003).pop();
    m.use(MAT.hoseBlue).at(-w * 0.2, h / 2, 0.01, -Math.PI / 2).cyl(0.013, -0.045, 0.005, 14, 0.003).pop();
    m.pop();
  }

  /* ---------- Feste Panzerung innen ---------- */
  for (const th of [FACE.inU, FACE.inL]) plate(th, 2.645, 3.875, th > 0 ? MAT.ivory : MAT.graphite, [louv(0.14, 0.44, 0.1, 0.48, 9), louv(0.56, 0.86, 0.1, 0.48, 9), { k: "sink", x0: 0.14, x1: 0.86, y0: 0.58, y1: 0.9, d: 0.006 }], 7);

  /* ---------- Heißsektion ---------- */
  m.use(MAT.titan).turn([[3.98, 0.6], [4.06, 0.6], [4.06, 0.565], [4.62, 0.545], [4.62, 0.6], [4.66, 0.6], [4.66, 0.538], [5.14, 0.515], [5.14, 0.58], [5.2, 0.58]], 144, 0.005, { maxLen: 0.08, heat: (a) => 0.18 + smooth(3.9, 5.2, a) * 0.42 });
  m.use(MAT.steel, 0.3).boltRing(0.585, 4.62, 48, 0.0075, 1);
  for (let i = 0; i < 84; i++) { const th = (i / 84) * TAU, c = Math.cos(th * 3); if (Math.abs(((th * 57.3 - 30 + 360) % 60) - 30) > 26.5) continue; rad(m, th, 0.592 + 0.004 * c, 4.34).use(MAT.titan, 0.3).box(0.0055, 0.5, 0.07, 0.002, 1).pop(); }
  m.use(MAT.copper, 0.1).torus(0.612, 0.0125, 4.8, 120, 10);
  for (let i = 0; i < 18; i++) {
    const th = (i / 18) * TAU + 0.07;
    m.use(MAT.steel, 0.2); rad(m, th, 0.535, 4.92).cyl(0.017, -0.034, 0, 14, 0.003).pop();
    m.use(MAT.copper, 0.15).pipe([P(th, 0.606, 4.805), P(th, 0.605, 4.86), P(th, 0.6, 4.92), P(th, 0.56, 4.92)], 0.006, 0.025, MAT.brass, 7);
  }
  for (const th of [FACE.top, FACE.bot]) {
    m.use(th > 0 ? MAT.graphite : MAT.iron, 0.04).panel(S, th - 23 * DEG, th + 23 * DEG, 4.02, 5.12, { ...O, th: 0.03, lift: -0.012, rad: 0.05, feat: [louv(0.16, 0.84, 0.1, 0.46, 9), hatch(0.2, 0.8, 0.56, 0.9)], heat: (_x, y) => y * 0.18 });
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const a = 4.08 + i * 0.196, t = th + s * 20.4 * DEG; m.use(MAT.steel, 0.1).bolt(P(t, RR(t, a) + 0.0175, a), v3(Math.cos(t), Math.sin(t), 0), 0.0085); }
  }

  /* ---------- Schubdüse (fester Teil) ---------- */
  m.use(MAT.burnt).turn([[5.18, 0.52], [5.18, 0.612], [5.3, 0.606], [5.31, 0.618], [5.36, 0.614], [5.37, 0.602], [5.45, 0.592], [5.45, 0.53]], 144, 0.005, { heat: (a) => 0.35 + smooth(5.1, 5.5, a) * 0.3 });
  m.use(MAT.steel, 0.35).boltRing(0.598, 5.18, 48, 0.0075, 1);
  for (let i = 0; i < 16; i++) {
    const th = ((i + 0.5) / 16) * TAU;
    m.use(MAT.gun, 0.2).tube([P(th, 0.622, 5.0), P(th, 0.617, 5.25)], 0.0165, 12);
    m.use(MAT.steel, 0.3).tube([P(th, 0.617, 5.25), P(th, 0.604, 5.47)], 0.0085, 10);
    rad(m, th, 0.612, 4.99).use(MAT.gun, 0.2).box(0.05, 0.034, 0.05, 0.006).pop();
    rad(m, th, 0.598, 5.485).use(MAT.gun, 0.4).box(0.05, 0.04, 0.032, 0.006).pop();
  }
  m.use(MAT.burnt, 0.9).turn([[5.52, 0.545], [5.4, 0.505], [5.1, 0.478], [4.5, 0.47]], 112, 0.004, { maxLen: 0.06, heat: () => 0.95 });
  m.use(MAT.burnt, 0.85).turn([[4.52, 0.47], [4.52, 0.2]], 96, 0.002);
  m.use(MAT.heat); for (const R of [0.17, 0.3, 0.41]) m.torus(R, 0.0115, 4.74, 96, 10);
  for (let i = 0; i < 10; i++) { const th = (i / 10) * TAU; m.use(MAT.burnt, 0.9).tube([P(th, 0.17, 4.7), P(th, 0.465, 4.72)], 0.011, 8); }
  for (let i = 0; i < 40; i++) blade(m, (i / 40) * TAU, 4.56, 0.2, 0.468, 0.05, 0.06, 30, 48, 0.008, 0, 8, 3);
  m.use(MAT.burnt, 0.8).lathe([[4.5, 0.21], [4.62, 0.205], [4.8, 0.17], [4.98, 0.115], [5.12, 0.06], [5.2, 0.022], [5.215, 0]].map(([a, x]) => ({ a, r: x })), 64);

  /* ---------- Energiebinder-Ausleger (innen) ---------- */
  const emit: THREE.Vector3[] = [];
  const pylon = (a: number, s: number) => {
    const x0 = -RR(Math.PI, a) + 0.02;
    m.aim(v3(x0, 0, -a), v3(-1, 0, 0), v3(0, 0, 1));
    const lat = (pts: P2[], nu: number, f = 0.004) => m.turn(pts.map(([h, rr]) => [-h * s, rr * s] as P2), nu, f * s);
    m.use(MAT.graphite).at(0, 0, 0.03 * s).box(0.36 * s, 0.52 * s, 0.05 * s, 0.014, 3).pop();
    for (const x of [-1, 1]) for (const y of [-1, 0, 1]) m.use(MAT.steel).bolt(v3(x * 0.155 * s, y * 0.225 * s, 0.056 * s), v3(0, 0, 1), 0.012 * s);
    m.use(MAT.graphite); lat([[0.15, 0], [0.15, 0.092], [0.13, 0.11], [0.05, 0.165], [0.02, 0.165]], 56, 0.012);
    m.use(MAT.ceramic); for (let i = 0; i < 5; i++) { const h = 0.17 + i * 0.036; lat([[h + 0.016, 0.05], [h + 0.016, 0.092 - i * 0.004], [h - 0.004, 0.104 - i * 0.004], [h - 0.012, 0.05]], 56, 0.007); }
    m.use(MAT.copper); for (let i = 0; i < 6; i++) m.torus(0.066 * s, 0.0085 * s, -(0.365 + i * 0.0155) * s, 56, 9);
    m.use(MAT.steel); lat([[0.5, 0], [0.5, 0.045], [0.482, 0.062], [0.46, 0.066], [0.352, 0.052], [0.34, 0.052]], 48, 0.006);
    for (let i = 0; i < 3; i++) {
      const t = (i / 3) * TAU + Math.PI / 6, c = Math.cos(t), d = Math.sin(t), w = (h: number, rr: number) => v3(c * rr * s, d * rr * s, h * s);
      m.use(MAT.gun).tube(curve([w(0.45, 0.06), w(0.52, 0.098), w(0.6, 0.1), w(0.67, 0.07), w(0.715, 0.03)], 22), (u) => (0.0165 - 0.0125 * u) * s, 10);
      m.use(MAT.brass).aim(w(0.505, 0.09), w(1, 0.4).normalize()).torus(0.0185 * s, 0.0045 * s, 0, 18, 7).pop();
    }
    m.use(MAT.lampTeal); lat([[0.535, 0], [0.53, 0.016], [0.515, 0.024], [0.5, 0.02]], 24, 0.004);
    m.pop();
    emit.push(v3(x0 - 0.66 * s, 0, Z0 - a));
    // Hochspannungsleitungen und Abstützung
    for (const k of [-1, 1]) {
      hose(m, [v3(x0 - 0.1 * s, k * 0.09 * s, -a - 0.12 * s), v3(x0 - 0.11, k * 0.13, -a - 0.32), v3(x0 - 0.045, k * 0.17, -a - 0.55), v3(x0 + 0.05, k * 0.2, -a - 0.75)], 0.019 * s, k > 0 ? MAT.hoseRed : MAT.rubber, 60, 2);
      const y = k * 0.34 * s, th = Math.PI - Math.asin(y / RR(Math.PI, a)), R = RR(th, a - 0.3 * s), foot = v3(Math.cos(th) * R, Math.sin(th) * R, -a + 0.3 * s);
      m.use(MAT.titan).tube([v3(x0 - 0.13 * s, k * 0.06 * s, -a + 0.05), foot], 0.015 * s, 10);
      m.aim(foot, v3(Math.cos(th), Math.sin(th), 0), v3(0, 0, 1)).use(MAT.gun).box(0.07 * s, 0.09 * s, 0.024 * s, 0.006).pop();
    }
  };
  pylon(1.95, 1); pylon(4.42, 0.62);

  /* ---------- Repulsoren ---------- */
  for (const a of [1.14, 4.5]) {
    const y = -(R0(a) + 0.002);
    m.aim(v3(0, y, -a), v3(0, -1, 0), v3(0, 0, 1));
    const t = (pts: P2[], nu = 88, f = 0.004) => m.turn(pts.map(([h, x]) => [-h, x] as P2), nu, f);
    m.use(MAT.gun); t([[0.03, 0.195], [0.052, 0.205], [0.052, 0.262], [0.036, 0.275], [-0.03, 0.29]]);
    m.use(MAT.iron, 0, 0.4); t([[0.012, 0], [0.012, 0.155], [0.03, 0.195]]);
    m.use(MAT.repulsor).torus(0.175, 0.0095, -0.026, 88, 9);
    m.use(MAT.copper); for (const R of [0.06, 0.09, 0.12]) m.torus(R, 0.0085, -0.018, 64, 8);
    m.use(MAT.steel); for (let i = 0; i < 14; i++) { const w = (i / 14) * TAU; m.bolt(v3(Math.cos(w) * 0.234, Math.sin(w) * 0.234, 0.052), v3(0, 0, 1), 0.0095); }
    m.pop();
  }

  /* ---------- Kabelanschlüsse ---------- */
  const anchors: THREE.Vector3[] = [];
  for (const [d, a] of [[180, 4.98], [128, 4.86], [-140, 4.86], [152, 4.98], [-160, 4.8]] as const) {
    const th = d * DEG, R = RR(th, a), big = d === 180 || d === 128;
    if (big) { clevis(m, P(th, R + 0.006, a), v3(Math.cos(th), Math.sin(th), 0), v3(0, 0, 1), 1.15); anchors.push(P(th, R + 0.12, a).add(v3(0, 0, Z0))); }
    else {
      m.aim(P(th, R - 0.03, a), v3(Math.cos(th) * 0.6, Math.sin(th) * 0.6, -0.8));
      m.use(MAT.brass).cyl(0.026, -0.075, 0.01, 18, 0.004); m.use(MAT.gun).cyl(0.036, -0.03, 0.01, 6, 0.004); m.pop();
      anchors.push(P(th, R + 0.012, a).add(v3(0, 0, Z0 - 0.055)));
    }
  }

  /* ---------- Finne, Kiel, äußere Leitungen ---------- */
  const fin = (d: number, span: number, a: number, c: number) => {
    const th = d * DEG;
    // Spannweite radial, Vorderkante +Z
    const b = new THREE.Matrix4().makeBasis(v3(Math.cos(th), Math.sin(th), 0), v3(0, 0, 1).cross(v3(Math.cos(th), Math.sin(th), 0)), v3(0, 0, 1)).setPosition(P(th, RR(th, a + 0.3) - 0.035, a));
    m.push(b);
    m.use(MAT.ivory).foil([{ x: 0, z: 0, chord: c, th: 0.1 }, { x: span * 0.3, z: -0.09, chord: c * 0.87, th: 0.095 }, { x: span * 0.7, z: -0.25, chord: c * 0.68, th: 0.09 }, { x: span * 0.94, z: -0.35, chord: c * 0.56, th: 0.085 }]);
    m.use(MAT.clay).foil([{ x: span * 0.947, z: -0.352, chord: c * 0.558, th: 0.085 }, { x: span * 1.02, z: -0.395, chord: c * 0.5, th: 0.07 }, { x: span * 1.05, z: -0.44, chord: c * 0.36, th: 0.035 }]);
    m.use(MAT.gun).at(0.02, 0, -c * 0.45, 0, Math.PI / 2, 0).box(c * 1.05, 0.085, 0.04, 0.012, 3).pop();
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) m.use(MAT.steel).bolt(v3(0.035, s * 0.036, -0.05 - i * c * 0.26), v3(1, 0, 0), 0.0075);
    m.pop();
    return b;
  };
  const finM = fin(60, 0.56, 4.06, 0.56);
  fin(-60, 0.32, 4.12, 0.5);
  m.use(MAT.brakeLamp).push(finM).at(0.5, 0, -0.765).box(0.12, 0.014, 0.012, 0.004).pop().pop();
  hose(m, [P(-6 * DEG, 0.88, 1.66), P(-6.5 * DEG, 0.905, 1.9), P(-6.5 * DEG, 0.9, 2.6), P(-6 * DEG, 0.86, 3.4), P(-6 * DEG, 0.805, 4.05), P(-8 * DEG, 0.72, 4.5)], 0.021, MAT.rubber, 55, 6);
  hose(m, [P(6 * DEG, 0.88, 1.7), P(6.5 * DEG, 0.9, 2.1), P(6.5 * DEG, 0.89, 2.9), P(6 * DEG, 0.84, 3.7), P(7 * DEG, 0.75, 4.3), P(8 * DEG, 0.68, 4.62)], 0.0135, MAT.hoseRed, 0, 6);
  m.use(MAT.copper).pipe([P(-54 * DEG, 0.86, 1.62), P(-54.5 * DEG, 0.885, 1.72), P(-54.5 * DEG, 0.87, 3.4), P(-54 * DEG, 0.79, 4.2), P(-54 * DEG, 0.62, 4.45)], 0.0115, 0.08, MAT.brass);
  // Kanardlager
  m.aim(P(0, RR(0, 1.18) - 0.025, 1.18), v3(1, 0, 0), v3(0, 0, 1));
  m.use(MAT.gun).turn([[-0.07, 0.03], [-0.07, 0.1], [-0.055, 0.115], [-0.02, 0.125], [0.03, 0.14]], 56, 0.006);
  for (let i = 0; i < 10; i++) { const t = (i / 10) * TAU; m.use(MAT.steel).bolt(v3(Math.cos(t) * 0.082, Math.sin(t) * 0.082, 0.07), v3(0, 0, 1), 0.0075); }
  m.pop();
  // Positionslichter und Griffe
  for (const [d, a] of [[30, 0.5], [-30, 0.5]] as const) { rad(m, d * DEG, RR(d * DEG, a) + 0.002, a).use(MAT.gun).box(0.05, 0.1, 0.016, 0.006).pop(); rad(m, d * DEG, RR(d * DEG, a) + 0.01, a).use(MAT.lampWarm).box(0.022, 0.07, 0.012, 0.005).pop(); }
  for (const [d, a] of [[104, 1.78], [76, 1.78], [-24, 2.18], [40, 1.36]] as const) {
    const th = d * DEG, R = RR(th, a);
    m.use(MAT.steel).pipe([P(th, R - 0.004, a), P(th, R + 0.03, a), P(th, R + 0.03, a + 0.13), P(th, R - 0.004, a + 0.13)], 0.0055, 0.02);
  }

  /* ---------- Bewegliche Teile ---------- */
  const fan = new MB(q); fan.at(0, 0, Z0);
  fan.use(MAT.graphite).lathe(Array.from({ length: 23 }, (_, i) => { const t = i / 22; return { a: 0.32 + t * 0.34, r: 0.205 * Math.sqrt(1 - (1 - t) ** 2.1) }; }).concat([{ a: 0.9, r: 0.21 }, { a: 0.93, r: 0.2 }, { a: 0.93, r: 0 }]), 72);
  fan.use(MAT.ivory).grid(5, 60, (u, v, g) => { const a = 0.325 + v * 0.3, t = (a - 0.32) / 0.34, R = 0.205 * Math.sqrt(1 - (1 - t) ** 2.1) + 0.0009, th = v * 5.2 + (u - 0.5) * (0.5 - v * 0.2) * 0.9; g.x = Math.cos(th) * R; g.y = Math.sin(th) * R; g.z = -a; g.s = u * 0.05; g.t = v * 0.4; }, { flip: true });
  fan.use(MAT.titan); for (let i = 0; i < 20; i++) blade(fan, (i / 20) * TAU, 0.78, 0.2, 0.586, 0.17, 0.255, 24, 61, 0.02, -0.03, 20, 18);
  fan.use(MAT.steel); for (let i = 0; i < 20; i++) { const th = ((i + 0.5) / 20) * TAU; fan.bolt(P(th, 0.2, 0.7), v3(Math.cos(th), Math.sin(th), 0.4), 0.006); }
  const s2 = new MB(q); s2.at(0, 0, Z0).use(MAT.titan);
  for (let i = 0; i < 34; i++) blade(s2, (i / 34) * TAU, 1.27, 0.2, 0.592, 0.1, 0.12, 30, 55, 0.012, 0, 12, 6);

  const flaps: FlapDef[] = [FACE.top, FACE.outU, FACE.outL, FACE.bot].map((th) => {
    const f = new MB(q), hr = R0(2.655) - 0.03, M = radM(th, hr, 2.655);
    f.push(M.clone().invert());
    const dark = th === FACE.bot;
    f.use(dark ? MAT.graphite : MAT.ivory).panel(S, th - HALF, th + HALF, 2.645, 3.6, { ...O, th: 0.03, lift: -0.03, back: true, rad: 0.022, feat: [{ k: "sink", x0: 0.1, x1: 0.9, y0: 0.1, y1: 0.92, d: 0.0045 }, hatch(0.16, 0.42, 0.2, 0.82), hatch(0.58, 0.84, 0.2, 0.82)], seed: th + 0.4 });
    f.use(MAT.clay).panel(S, th - HALF, th + HALF, 3.606, 3.872, { ...O, th: 0.03, lift: -0.03, back: true, rad: 0.022, feat: [{ k: "raise", x0: 0.06, x1: 0.94, y0: 0.36, y1: 0.62, d: 0.004 }], seed: th + 1.1 });
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const a = 2.7 + i * 0.17, t = th + s * (HALF - 0.04); f.use(MAT.steel).bolt(P(t, RR(t, a) - 0.0008, a), v3(Math.cos(t), Math.sin(t), 0), 0.007); }
    f.pop();
    // Scharniere, Rahmen und Lasche
    for (const x of [-0.25, 0, 0.25]) { f.use(MAT.gun).at(x, 0, -0.012, 0, Math.PI / 2).cyl(0.017, -0.045, 0.045, 18, 0.003).pop(); f.use(MAT.chrome).at(x, 0, -0.012, 0, Math.PI / 2).cyl(0.007, -0.056, 0.056, 12, 0.002).pop(); }
    f.use(MAT.titan); for (const x of [-0.06, 0.06]) f.at(x, -0.6, -0.042).box(0.02, 0.62, 0.046, 0.006).pop();
    for (const x of [-0.026, 0.026]) f.use(MAT.gun).at(x, -0.62, -0.065).box(0.012, 0.075, 0.07, 0.005).pop();
    f.use(MAT.chrome).at(0, -0.62, -0.078, 0, Math.PI / 2).cyl(0.0105, -0.045, 0.045, 14, 0.002).pop();
    f.use(MAT.brakeLamp).at(0, -1.2, 0.006).box(0.34, 0.016, 0.012, 0.004).pop();
    return { geo: f.build(), m: new THREE.Matrix4().makeTranslation(0, 0, Z0).multiply(M), th, lug: v3(0, -0.62, -0.078), base: P(th, 0.5, 3.66).add(v3(0, 0, Z0)) };
  });
  // Hydraulik: drei Teleskopstufen entlang +Z
  const act = [0, 1, 2].map((i) => {
    const b = new MB(q), L = [0.27, 0.3, 0.33][i], R = [0.025, 0.0165, 0.0095][i];
    b.use([MAT.gun, MAT.steel, MAT.chrome][i]).turn([[-L, 0], [-L, R * 0.7], [-L + 0.012, R * (i ? 1 : 1.25)], [-L + 0.05, R * (i ? 1 : 1.25)], [-L + 0.055, R], [-0.04, R], [-0.03, R * 1.2], [0, R * 1.2], [0, 0]], 24, 0.003);
    if (i === 0) { b.use(MAT.copper).pipe([v3(R, 0, 0.05), v3(R + 0.02, 0, 0.055), v3(R + 0.02, 0, 0.2), v3(R, 0, 0.215)], 0.0045, 0.012); b.use(MAT.gun).at(0, 0, 0.004, 0, Math.PI / 2).cyl(0.022, -0.032, 0.032, 18, 0.004).pop(); }
    if (i === 2) b.use(MAT.gun).at(0, 0, L - 0.004, 0, Math.PI / 2).cyl(0.02, -0.013, 0.013, 18, 0.003).pop();
    return b.build();
  }) as NacelleGeo["act"];

  // Düsensegment: Scharnier im Ursprung, zeigt nach +Y oben, -Z hinten
  const pt = new MB(q);
  const cone: Surf = (th, b, o) => { const R = 0.588 - b * 0.128 - b * b * 0.012; o.set(Math.cos(th) * R, Math.sin(th) * R - 0.588, -b); };
  const w = (TAU / 16) * 0.485;
  pt.use(MAT.burnt).panel(cone, Math.PI / 2 - w, Math.PI / 2 + w, 0, 0.84, { ...O, th: 0.011, bev: 0.0035, rad: 0.012, back: true, feat: [{ k: "raise", x0: 0.4, x1: 0.6, y0: 0.06, y1: 0.86, d: 0.008 }, { k: "raise", x0: 0.05, x1: 0.95, y0: 0.9, y1: 0.96, d: 0.003 }, { k: "sink", x0: 0.1, x1: 0.32, y0: 0.1, y1: 0.8, d: 0.002 }, { k: "sink", x0: 0.68, x1: 0.9, y0: 0.1, y1: 0.8, d: 0.002 }], heat: (x, y) => 0.42 + y * 0.52 + Math.abs(x - 0.5) * 0.12 });
  pt.use(MAT.burnt).panel(cone, Math.PI / 2 + w * 0.55, Math.PI / 2 + w * 1.5, 0.01, 0.8, { ...O, th: 0.008, lift: -0.013, bev: 0.003, rad: 0.01, back: true, heat: (_x, y) => 0.55 + y * 0.4 });
  for (let i = 0; i < 5; i++) pt.use(MAT.steel, 0.5).bolt(v3(0, 0.02 - (0.07 + i * 0.14) * 0.134, -(0.07 + i * 0.14)), v3(0, 1, -0.13), 0.0055);
  pt.use(MAT.gun, 0.5).at(0, -0.002, 0, 0, Math.PI / 2).cyl(0.014, -0.05, 0.05, 14, 0.003).pop();

  // Vollbewegliches Kanard, Drehachse +X
  const ca = new MB(q);
  ca.use(MAT.graphite).at(0.02, 0, 0, 0, Math.PI / 2).cyl(0.082, -0.03, 0.025, 40, 0.006).pop();
  ca.use(MAT.ivory).foil([{ x: 0.03, z: 0.2, chord: 0.44, th: 0.11 }, { x: 0.2, z: 0.13, chord: 0.39, th: 0.1 }, { x: 0.42, z: 0.03, chord: 0.32, th: 0.09 }, { x: 0.53, z: -0.02, chord: 0.285, th: 0.085 }]);
  ca.use(MAT.clay).foil([{ x: 0.536, z: -0.022, chord: 0.283, th: 0.085 }, { x: 0.6, z: -0.058, chord: 0.25, th: 0.07 }, { x: 0.63, z: -0.1, chord: 0.17, th: 0.03 }]);
  for (let i = 0; i < 5; i++) ca.use(MAT.steel).bolt(v3(0.12 + i * 0.09, 0.021 - i * 0.002, 0.02 - i * 0.045), v3(0, 1, 0.02), 0.0055);

  // Seitenruder an der Finne, Drehachse +X (Spannweite)
  const ru = new MB(q);
  ru.use(MAT.slate).foil([{ x: 0, z: 0.012, chord: 0.24, th: 0.13 }, { x: 0.2, z: 0.012, chord: 0.21, th: 0.12 }, { x: 0.43, z: 0.012, chord: 0.17, th: 0.11 }]);
  ru.use(MAT.clay).foil([{ x: 0.434, z: 0.012, chord: 0.168, th: 0.11 }, { x: 0.485, z: 0.012, chord: 0.155, th: 0.08 }]);
  for (const x of [0.06, 0.24, 0.42]) ru.use(MAT.gun).at(x, 0, 0.014, 0, Math.PI / 2).cyl(0.013, -0.02, 0.02, 14, 0.003).pop();
  const rudderM = new THREE.Matrix4().makeTranslation(0, 0, Z0).multiply(finM).multiply(new THREE.Matrix4().makeTranslation(0.06, 0, -0.588)).multiply(new THREE.Matrix4().makeRotationY(0.194));

  const body = m.build(), fg = fan.build(), sg = s2.build(), pg = pt.build(), cg = ca.build(), rg = ru.build();
  const cnt = (g: THREE.BufferGeometry) => g.index!.count / 3;
  const tris = cnt(body) + cnt(fg) + cnt(sg) + cnt(pg) * 16 + cnt(cg) + cnt(rg) + flaps.reduce((s, f) => s + cnt(f.geo), 0) + act.reduce((s, g) => s + cnt(g) * 4, 0);
  return { body, fan: fg, stage2: sg, flaps, act, petal: pg, canard: cg, rudder: rg, canardAt: v3(RR(0, 1.18) + 0.05, 0, Z0 - 1.18), rudderM, emit, anchors, tris };
}

/** Beschriftung getrennt je Seite (nicht gespiegelt). */
export function nacelleDecals(side: 1 | -1, rect: Record<DecalId, Rect>) {
  const m = new MB(1);
  m.use(MAT.ivory).at(0, 0, Z0);
  const put = (id: DecalId, d: number, dh: number, a0: number, a1: number, lift = 0.0016) => {
    const R = rect[id], th = d * DEG, h = dh * DEG;
    const S: Surf = (t, a, o) => { const x = RR(t, a) + lift; o.set(Math.cos(t) * x * side, Math.sin(t) * x, -a); };
    m.decal(S, th - h, th + h, a0, a1, 0, side > 0 ? -1 : 1, (u, v) => [lerp(R[0], R[2], side > 0 ? v : 1 - v), lerp(R[1], R[3], u)], 24);
  };
  put("name", 30, 7.6, 1.64, 2.47, -0.0015);
  put("mk", 41.5, 3.4, 0.98, 1.24, 0.0018);
  put("num", 90, 9.4, 2.02, 2.29, 0.0092);
  put("step", 48, 1.9, 2.2, 2.42, 0.0018);
  put("hyd", -43, 2, 1.18, 1.4, 0.0018);
  put("plate", 14, 5, 0.98, 1.24, 0.0018);
  put("vent", 101, 5.6, 4.68, 4.96, 0.0195);
  put("hex", 90, 4.6, 0.46, 0.575, 0.0036);
  put("volt", 138, 5, 1.62, 1.84, 0.0018);
  return m.build();
}
