import * as THREE from "three/webgpu";
import { MAT, MB, bend3, curve, v3, type Feat, type Mat, type P2, type Surf } from "./geo";
import type { DecalId, Rect } from "./decals";
import { DEG, TAU, clamp, lerp } from "./util";

/** Pilotengondel. +Z Flugrichtung, Ursprung in Rumpfmitte; v = 0 Bug, v = 1 Heck. */
const tab = (t: P2[]) => (x: number) => {
  let i = 0;
  while (i < t.length - 2 && x > t[i + 1][0]) i++;
  const p0 = t[Math.max(0, i - 1)], p1 = t[i], p2 = t[i + 1], p3 = t[Math.min(t.length - 1, i + 2)], h = p2[0] - p1[0], s = clamp((x - p1[0]) / h);
  const m1 = ((p2[1] - p0[1]) / (p2[0] - p0[0] || 1)) * h, m2 = ((p3[1] - p1[1]) / (p3[0] - p1[0] || 1)) * h, a = s * s, b = a * s;
  return (2 * b - 3 * a + 1) * p1[1] + (b - 2 * a + s) * m1 + (-2 * b + 3 * a) * p2[1] + (b - a) * m2;
};
const W = tab([[0, 0.1], [0.06, 0.22], [0.15, 0.36], [0.3, 0.5], [0.5, 0.585], [0.68, 0.56], [0.85, 0.42], [1, 0.28]]);
const HU = tab([[0, 0.07], [0.06, 0.14], [0.15, 0.22], [0.3, 0.3], [0.45, 0.34], [0.66, 0.42], [0.75, 0.44], [0.9, 0.3], [1, 0.18]]);
const HD = tab([[0, 0.07], [0.06, 0.15], [0.15, 0.24], [0.3, 0.34], [0.5, 0.4], [0.7, 0.38], [0.85, 0.28], [1, 0.17]]);
const CY = tab([[0, -0.02], [0.3, 0], [0.6, 0.02], [1, 0.1]]);
const EX = 0.8;
export const podZ = (v: number) => 1.75 - 3.65 * v;
const vOf = (z: number) => (1.75 - z) / 3.65;
export const podS = (off = 0): Surf => (th, v, o) => {
  const c = Math.cos(th), s = Math.sin(th), w = W(v), h = s > 0 ? HU(v) : HD(v);
  const x = Math.sign(c) * Math.abs(c) ** EX, y = Math.sign(s) * Math.abs(s) ** EX;
  o.set(x * (w + off), CY(v) + y * (h + off), podZ(v));
};
const hullY = (x: number, z: number) => { const v = vOf(z), n = 2 / EX; return CY(v) + HU(v) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x) / W(v), n)), 1 / n); };

export interface PodGeo {
  body: THREE.BufferGeometry; glass: THREE.BufferGeometry; screen: THREE.BufferGeometry; head: THREE.BufferGeometry; stick: THREE.BufferGeometry;
  flaps: { geo: THREE.BufferGeometry; m: THREE.Matrix4 }[]; rudder: THREE.BufferGeometry; rudderM: THREE.Matrix4[];
  sticks: THREE.Vector3[]; headAt: THREE.Vector3; anchors: { big: THREE.Vector3[]; small: THREE.Vector3[] }; tris: number;
}

function strap(m: MB, pts: THREE.Vector3[], x: THREE.Vector3, w: number) {
  const p = curve(pts, 24), h = 0.0035;
  m.grid(4, p.length - 1, (_u, _v, g, i, j) => {
    const q = [[1, 1], [-1, 1], [-1, -1], [1, -1], [1, 1]][i], t = v3().subVectors(p[Math.min(p.length - 1, j + 1)], p[Math.max(0, j - 1)]).normalize(), n = v3().crossVectors(t, x).normalize();
    g.x = p[j].x + x.x * q[0] * w * 0.5 + n.x * q[1] * h; g.y = p[j].y + x.y * q[0] * w * 0.5 + n.y * q[1] * h; g.z = p[j].z + x.z * q[0] * w * 0.5 + n.z * q[1] * h; g.s = q[0] * w; g.t = j * 0.02;
  }, { wrap: true });
}
function spring(m: MB, a: THREE.Vector3, b: THREE.Vector3, R: number, r: number, turns: number) {
  const d = v3().subVectors(b, a), L = d.length();
  m.aim(a, d);
  const p: THREE.Vector3[] = [], n = Math.round(turns * 14);
  for (let i = 0; i <= n; i++) { const t = (i / n) * turns * TAU; p.push(v3(Math.cos(t) * R, Math.sin(t) * R, (i / n) * L)); }
  m.tube(p, r, 8);
  m.pop();
}
export function repulsorPad(m: MB, p: THREE.Vector3, R: number) {
  m.aim(p, v3(0, -1, 0), v3(0, 0, 1));
  const t = (q: P2[], nu = 72) => m.turn(q.map(([h, x]) => [-h, x * R] as P2), nu, 0.004);
  m.use(MAT.gun); t([[0.028, 0.7], [0.048, 0.74], [0.048, 0.95], [0.034, 1], [-0.05, 1.04]]);
  m.use(MAT.iron, 0, 0.4); t([[0.01, 0], [0.01, 0.56], [0.028, 0.7]]);
  m.use(MAT.repulsor).torus(R * 0.63, 0.0085, -0.024, 72, 8);
  m.use(MAT.copper); for (const k of [0.22, 0.34, 0.45]) m.torus(R * k, 0.0075, -0.016, 48, 8);
  m.use(MAT.steel); for (let i = 0; i < 12; i++) { const w = (i / 12) * TAU; m.bolt(v3(Math.cos(w) * R * 0.85, Math.sin(w) * R * 0.85, 0.048), v3(0, 0, 1), 0.0085); }
  m.pop();
}

export function buildPod(q: number): PodGeo {
  const m = new MB(q), S = podS(), O = { out: -1 as const };
  const D0 = 54 * DEG, D1 = 126 * DEG, C0 = 0.362, C1 = 0.655;

  /* ---------- Innenhülle mit Cockpitausschnitt ---------- */
  const inner = podS(-0.045), p = v3();
  const hull = (t0: number, t1: number, v0: number, v1: number, nu: number, nv: number) => m.use(MAT.iron, 0, 0.35).grid(m.seg(nu), m.seg(nv), (u, v, g) => { inner(lerp(t0, t1, u), lerp(v0, v1, v), p); g.x = p.x; g.y = p.y; g.z = p.z; g.s = u * 3; g.t = v * 3.6 * (v1 - v0); }, { flip: true });
  hull(0, TAU, 0.03, C0, 72, 26); hull(D1, D0 + TAU, C0, C1, 60, 20); hull(0, TAU, C1, 0.985, 72, 24);

  /* ---------- Außenpanzerung ---------- */
  const louv = (x0: number, x1: number, y0: number, y1: number, n: number): Feat => ({ k: "louver", x0, x1, y0, y1, d: 0.014, n });
  const hatch = (x0: number, x1: number, y0: number, y1: number): Feat => ({ k: "groove", x0, x1, y0, y1, d: 0.0042, w: 0.005 });
  const plate = (t0: number, t1: number, v0: number, v1: number, mat: Mat, feat: Feat[] = [], bolts = 5) => {
    m.use(mat).panel(S, t0 * DEG, t1 * DEG, v0, v1, { ...O, th: 0.028, lift: -0.028, bev: 0.007, rad: 0.03, feat, seed: t0 * 0.013 + v0 });
    const a = v3(), b = v3(), c = v3(), n = v3();
    m.use(MAT.steel);
    for (const e of [0.05, 0.95]) for (let i = 0; i < bolts; i++) {
      const th = lerp(t0, t1, e) * DEG, v = lerp(v0 + 0.012, v1 - 0.012, i / (bolts - 1));
      S(th, v, a); S(th + 0.01, v, b); S(th, v + 0.004, c); n.crossVectors(b.sub(a), c.sub(a)).normalize().negate();
      m.bolt(a.clone().addScaledVector(n, -0.0008), n, 0.007);
    }
  };
  plate(-28, 88, 0.022, 0.125, MAT.clay, [], 3); plate(92, 208, 0.022, 0.125, MAT.clay, [], 3); plate(212, 328, 0.022, 0.125, MAT.graphite, [], 3);
  plate(60, 120, 0.137, 0.345, MAT.ivory, [{ k: "raise", x0: 0.34, x1: 0.66, y0: 0.05, y1: 0.95, d: 0.006 }, hatch(0.06, 0.27, 0.3, 0.8), hatch(0.73, 0.94, 0.3, 0.8)]);
  plate(5, 57, 0.137, 0.345, MAT.ivory, [hatch(0.2, 0.8, 0.45, 0.85)]); plate(123, 175, 0.137, 0.345, MAT.ivory, [hatch(0.2, 0.8, 0.45, 0.85)]);
  plate(-52, 2, 0.137, 0.345, MAT.ivory, [louv(0.2, 0.8, 0.3, 0.84, 10)]); plate(178, 232, 0.137, 0.345, MAT.ivory, [louv(0.2, 0.8, 0.3, 0.84, 10)]);
  plate(-125, -55, 0.137, 0.345, MAT.graphite, [hatch(0.2, 0.8, 0.2, 0.8)]);
  plate(5, 51.5, 0.352, 0.662, MAT.ivory, [{ k: "sink", x0: 0.1, x1: 0.62, y0: 0.05, y1: 0.95, d: 0.003 }], 7); plate(128.5, 175, 0.352, 0.662, MAT.ivory, [{ k: "sink", x0: 0.38, x1: 0.9, y0: 0.05, y1: 0.95, d: 0.003 }], 7);
  plate(-52, 2, 0.352, 0.662, MAT.clay, [hatch(0.16, 0.84, 0.08, 0.46), hatch(0.16, 0.84, 0.54, 0.92)], 7); plate(178, 232, 0.352, 0.662, MAT.clay, [hatch(0.16, 0.84, 0.08, 0.46), hatch(0.16, 0.84, 0.54, 0.92)], 7);
  plate(-125, -55, 0.352, 0.662, MAT.graphite, [], 7);
  plate(56, 124, 0.672, 0.93, MAT.ivory, [{ k: "raise", x0: 0.36, x1: 0.64, y0: 0.04, y1: 0.96, d: 0.008 }, louv(0.08, 0.3, 0.14, 0.8, 12), louv(0.7, 0.92, 0.14, 0.8, 12)], 6);
  plate(-52, 2, 0.672, 0.93, MAT.graphite, [louv(0.18, 0.82, 0.14, 0.6, 9)], 6); plate(178, 232, 0.672, 0.93, MAT.graphite, [louv(0.18, 0.82, 0.14, 0.6, 9)], 6);
  plate(-125, -55, 0.672, 0.93, MAT.graphite, [hatch(0.2, 0.8, 0.15, 0.85)], 6);
  plate(5, 53, 0.9, 0.93, MAT.ivory, [], 2); plate(127, 175, 0.9, 0.93, MAT.ivory, [], 2);

  /* ---------- Cockpitwanne ---------- */
  const rim = (v: number) => { S(D0, v, p); return [p.x - 0.004, p.y - 0.006] as P2; };
  const sect = (v: number): P2[] => { const [x, y] = rim(v); return [[x, y], [x - 0.012, y - 0.05], [x - 0.02, -0.13], [x - 0.05, -0.22], [x - 0.12, -0.262], [0, -0.266], [-x + 0.12, -0.262], [-x + 0.05, -0.22], [-x + 0.02, -0.13], [-x + 0.012, y - 0.05], [-x, y]]; };
  m.use(MAT.carbon, 0, 0.12).grid(10, m.seg(16), (_u, v, g, i) => { const vv = lerp(C0, C1, v), s = sect(vv)[i]; g.x = s[0]; g.y = s[1]; g.z = podZ(vv); g.s = i * 0.12; g.t = vv * 3.65; }, { flip: true });
  for (const [v, z] of [[C0, 0], [C1, -0.02]]) { const s = sect(v); const top: P2[] = []; for (let i = 1; i < 8; i++) { inner(lerp(D1, D0, i / 8), v, p); top.push([p.x, p.y]); } m.use(MAT.carbon, 0, 0.2).at(0, 0, podZ(v)).extrude([...s, ...top], z, z + 0.02, 0.002, 0.001).pop(); }
  // Cockpitrand
  const edge: THREE.Vector3[] = [];
  const add = (th: number, v: number) => { S(th, v, p); edge.push(p.clone().add(v3(0, 0.004, 0))); };
  for (let i = 0; i <= 14; i++) add(D0, lerp(C0 + 0.012, C1 - 0.012, i / 14));
  for (let i = 1; i < 12; i++) add(lerp(D0, D1, i / 12), C1 - 0.001);
  for (let i = 0; i <= 14; i++) add(D1, lerp(C1 - 0.012, C0 + 0.012, i / 14));
  m.use(MAT.leather).tube(bend3(edge, 0.03, 3), 0.0185, 12);

  /* ---------- Sitz und Gurte ---------- */
  m.use(MAT.carbon).at(0, 0.13, -0.545, -0.27).box(0.47, 0.7, 0.03, 0.013, 3).pop();
  m.use(MAT.leather).at(0, -0.15, -0.2, -0.1).box(0.4, 0.1, 0.44, 0.045, 5).pop();
  for (let i = 0; i < 5; i++) m.use(MAT.leather).at(0, -0.05 + i * 0.112, -0.455 - i * 0.031, -0.27).box(0.33, 0.106, 0.075, 0.034, 5).pop();
  for (const s of [-1, 1]) { m.use(MAT.leather).at(s * 0.2, 0.12, -0.45, -0.27, s * -0.3).box(0.075, 0.52, 0.13, 0.034, 5).pop(); m.use(MAT.leather).at(s * 0.2, -0.13, -0.2, -0.1, 0, s * 0.2).box(0.07, 0.13, 0.42, 0.03, 4).pop(); }
  m.use(MAT.leather).at(0, 0.56, -0.655, -0.2).box(0.23, 0.14, 0.085, 0.036, 5).pop();
  for (const s of [-0.05, 0.05]) m.use(MAT.steel).tube([v3(s, 0.4, -0.625), v3(s, 0.56, -0.67)], 0.0075, 8);
  const X = v3(1, 0, 0);
  for (const s of [-1, 1]) {
    m.use(MAT.strap); strap(m, [v3(s * 0.075, 0.49, -0.6), v3(s * 0.09, 0.4, -0.44), v3(s * 0.092, 0.315, -0.215), v3(s * 0.08, 0.14, -0.178), v3(s * 0.03, -0.015, -0.172)], X, 0.046);
    strap(m, [v3(s * 0.23, -0.07, -0.38), v3(s * 0.18, -0.055, -0.21), v3(s * 0.03, -0.03, -0.172)], v3(0, 0.9, 0.42).normalize(), 0.046);
    m.use(MAT.steel).at(s * 0.087, 0.2, -0.184).box(0.056, 0.03, 0.012, 0.004).pop();
  }
  m.use(MAT.steel).at(0, -0.02, -0.166).cyl(0.034, -0.012, 0.01, 32, 0.004); m.use(MAT.clay).cyl(0.017, -0.017, 0, 20, 0.003).pop();

  /* ---------- KI-Pilot: Rechenkern im Sitz ---------- */
  m.at(0, 0.13, -0.31, -0.08);
  m.use(MAT.carbon).box(0.3, 0.36, 0.2, 0.045, 5);
  const hx = (r: number): P2[] => Array.from({ length: 6 }, (_, i) => [Math.cos((i / 6) * TAU) * r, Math.sin((i / 6) * TAU) * r] as P2);
  m.use(MAT.ivory).at(0, 0.03, 0.098).extrude(hx(0.076), -0.004, 0.014, 0.005, 0.008); m.use(MAT.graphite).extrude(hx(0.05), 0.012, 0.019, 0.003, 0.006); m.use(MAT.lampTeal).torus(0.03, 0.0042, -0.019, 36, 7); m.pop();
  for (let i = 0; i < 7; i++) for (const s of [-1, 1]) m.use(MAT.gun).at(s * 0.152, -0.09 + i * 0.03, 0).box(0.02, 0.008, 0.15, 0.003).pop();
  for (const s of [-1, 1]) for (const t of [-1, 1]) m.use(MAT.steel).bolt(v3(s * 0.112, t * 0.142, 0.098), v3(0, 0, 1), 0.0085);
  m.pop();
  m.at(0, 0.32, -0.325, Math.PI / 2);
  m.use(MAT.gun).turn([[-0.07, 0], [-0.07, 0.034], [-0.045, 0.04], [-0.045, 0.052], [-0.025, 0.052], [-0.025, 0.044], [0, 0.066], [0.02, 0.066]], 40, 0.003); m.pop();
  for (const s of [-1, 1]) {
    const a = v3(s * 0.165, 0.23, -0.31), b = v3(s * 0.262, 0.1, -0.24), c = v3(s * 0.302, 0.152, 0.03);
    m.use(MAT.ivory).tube([a, b], 0.0205, 14); m.use(MAT.steel).tube([b, c], 0.013, 12);
    for (const j of [a, b, c]) m.use(MAT.gun).at(j.x, j.y, j.z, 0, Math.PI / 2).cyl(j === c ? 0.021 : 0.03, -0.02, 0.02, 24, 0.005).pop();
    m.use(MAT.hoseRed).tube(curve([v3(s * 0.14, 0.26, -0.27), v3(s * 0.24, 0.18, -0.2), v3(s * 0.285, 0.15, -0.09), v3(s * 0.3, 0.13, 0.02)], 18), 0.0055, 7);
  }

  /* ---------- Konsolen, Instrumente ---------- */
  for (const s of [-1, 1]) {
    m.use(MAT.graphite).at(s * 0.312, -0.04, -0.06).box(0.105, 0.085, 0.7, 0.012, 3);
    for (let i = 0; i < 9; i++) for (let k = 0; k < 3; k++) { const l = (i * 5 + k * 3) % 7; m.use(l === 0 ? MAT.lampWarm : l === 3 ? MAT.lampTeal : l === 5 ? MAT.clay : MAT.ivory).at((k - 1) * 0.027, 0.045, -0.3 + i * 0.029).box(0.017, 0.009, 0.015, 0.0025).pop(); }
    for (let i = 0; i < 5; i++) { m.use(MAT.chrome).at((i % 2 ? 1 : -1) * 0.022, 0.056, 0.2 + i * 0.025, -Math.PI / 2 + 0.3).cyl(0.0032, -0.022, 0, 8, 0.001).pop(); }
    m.use(MAT.rubber, 0, 0.1).at(s * -0.01, 0.045, 0.12, -Math.PI / 2).turn([[-0.05, 0.012], [-0.044, 0.022], [-0.036, 0.018], [-0.03, 0.028], [-0.022, 0.023], [-0.014, 0.034], [0, 0.036]], 28, 0.003).pop();
    if (s > 0) { m.use(MAT.steel).at(0.01, 0.05, -0.02, 0.5).box(0.012, 0.15, 0.008, 0.003).pop(); m.use(MAT.clay).at(0.01, 0.118, 0.018, 0, Math.PI / 2).cyl(0.014, -0.026, 0.026, 18, 0.004).pop(); }
    m.pop();
  }
  m.aim(v3(0, 0.16, 0.335), v3(0, 0.36, -1), v3(0, 1, 0));
  m.use(MAT.graphite).box(0.69, 0.215, 0.06, 0.018, 4);
  m.use(MAT.gun).at(0, 0.02, 0.03).box(0.49, 0.142, 0.012, 0.007, 3).pop();
  for (const s of [-1, 1]) for (const y of [0.056, -0.034]) {
    m.at(s * 0.292, y, 0.03).use(MAT.steel).torus(0.034, 0.005, -0.004, 40, 9); m.use(MAT.carbon).cyl(0.032, -0.003, 0.002, 32, 0.001);
    m.use(MAT.lampWarm).at(0, 0, 0.0045, 0, 0, s * 0.8 + y * 9).box(0.0028, 0.04, 0.001, 0.0004, 1).pop(); m.pop();
  }
  for (let i = 0; i < 13; i++) { m.use(MAT.chrome).at((i - 6) * 0.034, -0.082, 0.032, 0.35).cyl(0.003, -0.02, 0, 8, 0.001).pop(); m.use(MAT.gun).at((i - 6) * 0.034, -0.082, 0.032).cyl(0.0065, -0.004, 0, 12, 0.001).pop(); }
  m.pop();
  m.use(MAT.rubber).at(0, 0.282, 0.36, 0.16).box(0.7, 0.018, 0.17, 0.008, 3).pop();
  for (const s of [-1, 1]) { m.use(MAT.gun).at(s * 0.1, -0.2, 0.3, -0.5).box(0.085, 0.13, 0.012, 0.005).pop(); m.use(MAT.steel).tube([v3(s * 0.1, -0.24, 0.34), v3(s * 0.1, -0.2, 0.42)], 0.008, 8); }

  /* ---------- Windschutz ---------- */
  const gl = (ph: number, h: number, o: THREE.Vector3) => {
    const bx = 0.415 * Math.sin(ph), bz = 0.03 + 0.5 * Math.cos(ph), y = hullY(bx, bz) - 0.004;
    const b = Math.sin(Math.PI * h) * 0.012;
    o.set(bx * (1 - 0.13 * h) + Math.sin(ph) * b, y + h * (0.13 + 0.15 * Math.cos(ph)), 0.03 + 0.5 * Math.cos(ph) * (1 - 0.1 * h) - 0.2 * h + Math.cos(ph) * b);
  };
  const G = 68 * DEG, glass = new MB(q);
  glass.use(MAT.ceramic).grid(glass.seg(56), glass.seg(14), (u, h, g) => { gl(lerp(-G, G, u), h, p); g.x = p.x; g.y = p.y; g.z = p.z; g.s = u; g.t = h * 0.3; });
  const line = (f: (t: number) => [number, number], n: number) => Array.from({ length: n + 1 }, (_, i) => { const [a, h] = f(i / n); gl(a, h, p); return p.clone(); });
  m.use(MAT.gun).tube(line((t) => [lerp(-G, G, t), 0.0], 40), 0.0115, 9);
  m.use(MAT.titan).tube(line((t) => [lerp(-G, G, t), 1], 40), 0.0095, 10);
  for (const a of [-G, -26 * DEG, 26 * DEG, G]) m.use(MAT.titan).tube(line((t) => [a, t], 10), Math.abs(a) === G ? 0.0105 : 0.007, 8);

  /* ---------- Überrollbügel, Streben ---------- */
  const hoop = bend3([v3(0.31, 0.36, -0.735), v3(0.285, 0.63, -0.735), v3(0.15, 0.775, -0.75), v3(-0.15, 0.775, -0.75), v3(-0.285, 0.63, -0.735), v3(-0.31, 0.36, -0.735)], 0.14, 9);
  m.use(MAT.titan).tube(hoop, 0.0205, 16);
  for (const s of [-1, 1]) { m.use(MAT.titan).tube([v3(s * 0.2, 0.73, -0.745), v3(s * 0.17, 0.42, -1.22)], 0.014, 12); m.use(MAT.gun).at(s * 0.31, 0.385, -0.735).box(0.075, 0.03, 0.085, 0.008).pop(); }
  m.use(MAT.brakeLamp).at(0, 0.8, -0.765).box(0.16, 0.018, 0.018, 0.005).pop();
  m.use(MAT.steel).tube([v3(-0.1, 0.45, -1.02), v3(-0.115, 0.95, -1.14)], (t) => 0.0055 - t * 0.0032, 7);

  /* ---------- Schleppjoch mit Federbeinen ---------- */
  const big: THREE.Vector3[] = [], small: THREE.Vector3[] = [];
  m.use(MAT.titan).tube([v3(-0.88, -0.01, 1.42), v3(0.88, -0.01, 1.42)], 0.04, 24); m.use(MAT.gun).tube([v3(-0.8, 0.045, 1.27), v3(0.8, 0.045, 1.27)], 0.022, 16);
  for (let i = -4; i <= 4; i++) if (i) m.use(MAT.gun).tube([v3(i * 0.18, 0, 1.42), v3((i + (i > 0 ? -0.5 : 0.5)) * 0.18, 0.045, 1.27)], 0.0125, 8);
  for (const s of [-1, 1]) {
    m.use(MAT.gun).at(s * 0.89, -0.01, 1.4).box(0.085, 0.24, 0.2, 0.018, 4).pop();
    m.use(MAT.graphite).at(s * 0.938, -0.01, 1.4).box(0.02, 0.17, 0.14, 0.008, 3).pop();
    for (const y of [0.075, -0.095]) {
      const a = v3(s * 0.89, y, 1.5);
      m.use(MAT.titan); for (const x of [-0.028, 0.028]) m.at(a.x + x, a.y, a.z + 0.03).box(0.013, 0.07, 0.11, 0.006, 3).pop();
      m.use(MAT.chrome).at(a.x, a.y, a.z + 0.055, 0, Math.PI / 2).cyl(0.013, -0.045, 0.045, 16, 0.003).pop();
      big.push(v3(s * 0.89, y, 1.56));
    }
    for (const [x, y] of [[0.62, 0.015], [0.5, -0.03], [0.38, 0.015]]) {
      m.at(s * x, y, 1.44).use(MAT.brass).cyl(0.021, -0.06, 0, 18, 0.004); m.use(MAT.gun).cyl(0.03, -0.022, 0, 6, 0.004).pop();
      small.push(v3(s * x, y, 1.49));
    }
    const a = v3(s * 0.76, -0.02, 1.34), b = v3(s * 0.44, 0.02, 0.6), mid = a.clone().lerp(b, 0.48);
    m.use(MAT.gun).tube([b, mid], 0.026, 16); m.use(MAT.chrome).tube([a, mid], 0.013, 12);
    m.use(MAT.clay); spring(m, a.clone().lerp(b, 0.1), a.clone().lerp(b, 0.62), 0.038, 0.0068, 10);
    for (const t of [0.08, 0.63]) m.use(MAT.steel).aim(a.clone().lerp(b, t), v3().subVectors(b, a)).cyl(0.047, -0.008, 0.004, 28, 0.003).pop();
    // Diagonalstrebe endet mit Halteplatte auf der Rumpfhaut
    const ft = v3(), fa = v3(), fb = v3(), tw = (s > 0 ? 24 : 156) * DEG;
    S(tw, 0.19, ft); S(tw + 0.01, 0.19, fa); S(tw, 0.194, fb);
    const fn = v3().crossVectors(fa.sub(ft), fb.sub(ft)).normalize().negate();
    m.use(MAT.titan).tube([v3(s * 0.6, 0, 1.42), ft.clone().addScaledVector(fn, 0.02)], 0.015, 12);
    m.aim(ft, fn, v3(0, 0, 1)).use(MAT.gun).box(0.075, 0.095, 0.036, 0.009, 3).pop();
    // Kabel in den Rumpf
    m.use(MAT.rubber).tube(curve([v3(s * 0.38, 0.015, 1.42), v3(s * 0.36, 0.08, 1.2), v3(s * 0.33, 0.14, 0.98), v3(s * 0.31, 0.15, 0.84)], 20), 0.011, 8);
  }

  /* ---------- Heck ---------- */
  m.at(0, 0.1, -1.86);
  m.use(MAT.burnt, 0.4).turn([[-0.12, 0.13], [-0.12, 0.2], [0.02, 0.192], [0.1, 0.176], [0.13, 0.15], [0.13, 0.132], [-0.02, 0.118], [-0.02, 0]], 80, 0.006, { heat: (a) => 0.35 + clamp(a * 3) * 0.4 });
  m.use(MAT.heat).torus(0.062, 0.008, 0.0, 48, 8); m.use(MAT.burnt, 0.8).torus(0.092, 0.006, 0.03, 48, 8);
  m.use(MAT.steel, 0.2).boltRing(0.186, -0.12, 16, 0.0075, 1); m.pop();
  const fins: THREE.Matrix4[] = [];
  for (const s of [1, -1]) {
    const d = v3(s * Math.cos(56 * DEG), Math.sin(56 * DEG), 0), Y = v3(0, 0, 1).cross(d);
    S((s > 0 ? 52 : 128) * DEG, 0.79, p);
    const M = new THREE.Matrix4().makeBasis(d, Y, v3(0, 0, 1)).setPosition(p.clone().addScaledVector(d, -0.03));
    m.push(M);
    m.use(MAT.ivory).foil([{ x: 0, z: 0, chord: 0.42, th: 0.11 }, { x: 0.2, z: -0.12, chord: 0.33, th: 0.1 }, { x: 0.46, z: -0.3, chord: 0.22, th: 0.09 }]);
    m.use(MAT.clay).foil([{ x: 0.466, z: -0.304, chord: 0.218, th: 0.09 }, { x: 0.52, z: -0.35, chord: 0.18, th: 0.06 }, { x: 0.54, z: -0.38, chord: 0.12, th: 0.03 }]);
    m.pop();
    fins.push(M.clone().multiply(new THREE.Matrix4().makeTranslation(0.05, 0, -0.448)).multiply(new THREE.Matrix4().makeRotationY(0.214)));
  }
  const ru = new MB(q);
  ru.use(MAT.slate).foil([{ x: 0, z: 0.012, chord: 0.19, th: 0.13 }, { x: 0.2, z: 0.012, chord: 0.165, th: 0.12 }, { x: 0.4, z: 0.012, chord: 0.135, th: 0.11 }]);
  for (const x of [0.06, 0.34]) ru.use(MAT.gun).at(x, 0, 0.012, 0, Math.PI / 2).cyl(0.012, -0.018, 0.018, 12, 0.002).pop();
  const flaps = ([[8, 50], [130, 172]] as const).map(([a, b]) => {
    const f = new MB(q), A = v3(), B = v3(), C = v3();
    podS(-0.028)(a * DEG, 0.676, A); podS(-0.028)(b * DEG, 0.676, B); podS(-0.028)(((a + b) / 2) * DEG, 0.676, C);
    const x = v3().subVectors(B, A).normalize(), z = v3().crossVectors(x, v3(0, 0, 1)).normalize(), y = v3().crossVectors(z, x), M = new THREE.Matrix4().makeBasis(x, y, z).setPosition(C);
    f.push(M.clone().invert()).use(MAT.ivory).panel(S, a * DEG, b * DEG, 0.672, 0.892, { ...O, th: 0.026, lift: -0.026, back: true, rad: 0.025, feat: [{ k: "sink", x0: 0.12, x1: 0.88, y0: 0.12, y1: 0.7, d: 0.004 }, { k: "raise", x0: 0.08, x1: 0.92, y0: 0.8, y1: 0.92, d: 0.004 }], seed: a * 0.1 }).pop();
    for (const k of [-0.1, 0.1]) f.use(MAT.gun).at(k, 0, 0, 0, Math.PI / 2).cyl(0.014, -0.035, 0.035, 16, 0.003).pop();
    return { geo: f.build(), m: M };
  });

  /* ---------- Unterseite ---------- */
  repulsorPad(m, v3(0, -0.385, -0.1), 0.25); repulsorPad(m, v3(0, -0.3, 0.92), 0.16);
  for (const s of [-1, 1]) {
    m.use(MAT.steel).tube(bend3([v3(s * 0.3, -0.3, 0.86), v3(s * 0.33, -0.475, 0.62), v3(s * 0.33, -0.475, -0.86), v3(s * 0.28, -0.32, -1.1)], 0.12, 7), 0.0175, 12);
    for (const z of [0.42, -0.62]) { m.use(MAT.gun).tube([v3(s * 0.33, -0.475, z), v3(s * 0.36, -0.28, z)], 0.0145, 10); m.use(MAT.gun).at(s * 0.33, -0.475, z).box(0.05, 0.05, 0.09, 0.01, 3).pop(); }
    m.use(MAT.rubber).at(s * 0.33, -0.497, -0.12).box(0.03, 0.014, 1.2, 0.005).pop();
    m.use(MAT.hoseRed).tube(curve([v3(s * 0.52, -0.2, 0.3), v3(s * 0.57, -0.16, 0), v3(s * 0.56, -0.15, -0.5), v3(s * 0.45, -0.12, -0.95)], 24), 0.0115, 8);
  }

  /* ---------- Bewegliche Cockpitteile ---------- */
  const hd = new MB(q);
  hd.use(MAT.ivory).at(0, 0.055, 0).box(0.185, 0.15, 0.2, 0.062, 7).pop();
  hd.use(MAT.graphite).at(0, 0.055, 0.075).box(0.158, 0.082, 0.075, 0.03, 5).pop();
  for (const [x, y, r] of [[-0.042, 0.06, 0.021], [0.028, 0.066, 0.027], [0.062, 0.036, 0.011]]) { hd.at(x, y, 0.114).use(MAT.steel).torus(r, 0.0036, 0, 32, 8); hd.use(MAT.ceramic).cyl(r * 0.92, -0.002, 0.004, 24, 0.001); hd.use(MAT.carbon).cyl(r * 0.8, -0.0035, 0, 24, 0.001); hd.use(MAT.lampTeal).cyl(r * 0.24, -0.0045, 0, 14, 0.0008).pop(); }
  for (const s of [-1, 1]) hd.at(s * 0.094, 0.055, -0.01, 0, (s * Math.PI) / 2).use(MAT.clay).cyl(0.045, -0.01, 0.005, 36, 0.005).use(MAT.steel).cyl(0.02, -0.014, 0, 22, 0.003).pop();
  hd.use(MAT.gun).at(0, -0.024, 0, Math.PI / 2).cyl(0.04, -0.012, 0.015, 28, 0.004).pop();
  hd.use(MAT.steel).tube([v3(0.05, 0.12, -0.06), v3(0.058, 0.2, -0.085)], 0.0025, 6);
  const st = new MB(q);
  st.at(0, 0, 0, -Math.PI / 2).use(MAT.steel).cyl(0.0095, -0.075, 0, 14, 0.002);
  st.use(MAT.rubber).turn([[-0.175, 0], [-0.175, 0.017], [-0.16, 0.023], [-0.135, 0.0215], [-0.115, 0.0245], [-0.095, 0.022], [-0.075, 0.026], [-0.066, 0.026], [-0.066, 0]], 28, 0.004).pop();
  st.use(MAT.clay).at(0.006, 0.176, 0, -Math.PI / 2).cyl(0.0065, -0.006, 0.002, 14, 0.002).pop(); st.use(MAT.steel).at(0, 0.135, 0.024).box(0.009, 0.026, 0.012, 0.003).pop();
  const sc = new MB(1);
  sc.aim(v3(0, 0.16, 0.335), v3(0, 0.36, -1), v3(0, 1, 0)).at(0, 0.02, 0.0372).use(MAT.ivory).grid(1, 1, (u, v, g) => { g.x = (u - 0.5) * 0.464; g.y = (v - 0.5) * 0.116; g.z = 0; g.s = u; g.t = v; }).pop().pop();

  const body = m.build(), head = hd.build(), stick = st.build(), rudder = ru.build();
  const cnt = (g: THREE.BufferGeometry) => g.index!.count / 3;
  return {
    body, glass: glass.build(), screen: sc.build(), head, stick, flaps, rudder, rudderM: fins,
    sticks: [v3(0.302, 0.01, 0.06), v3(-0.302, 0.01, 0.06)], headAt: v3(0, 0.4, -0.325), anchors: { big, small },
    tris: cnt(body) + cnt(head) + cnt(stick) * 2 + cnt(rudder) * 2 + flaps.reduce((s, f) => s + cnt(f.geo), 0),
  };
}

export function podDecals(rect: Record<DecalId, Rect>) {
  const m = new MB(1);
  const put = (id: DecalId, t0: number, t1: number, v0: number, v1: number, side: 1 | -1, lift = 0.0016) => {
    const R = rect[id];
    m.decal(podS(lift), t0 * DEG, t1 * DEG, v0, v1, 0, -1, (u, v) => [lerp(R[0], R[2], side > 0 ? v : 1 - v), lerp(R[1], R[3], side > 0 ? u : 1 - u)], 22);
  };
  m.use(MAT.ivory);
  put("name", 15.5, 29, 0.415, 0.62, 1, -0.0008); put("name", 151, 164.5, 0.415, 0.62, -1, -0.0008);
  put("hyd", 34, 39.5, 0.38, 0.44, 1); put("hyd", 140.5, 146, 0.38, 0.44, -1);
  put("mk", 24, 40, 0.17, 0.225, 1); put("mk", 140, 156, 0.17, 0.225, -1);
  put("tow", 12, 22, 0.255, 0.29, 1); put("tow", 158, 168, 0.255, 0.29, -1);
  const R = rect.hex;
  m.decal(podS(0.0078), 80 * DEG, 100 * DEG, 0.17, 0.212, 0, -1, (u, v) => [lerp(R[2], R[0], u), lerp(R[1], R[3], 1 - v)], 14);
  return m.build();
}
