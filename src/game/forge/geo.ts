import * as THREE from "three";
import { TAU, clamp, smooth } from "./math";

/**
 * Pod-Schmiede (Teil 3, Schritt 3A): High-Poly-Baukasten. Übernommen aus `reference/pod-demo/src/engine/geo.ts`,
 * gegen `three` statt `three/webgpu` gebaut, damit die Node-Prüfung die Bauteile ohne Browser lädt.
 *
 * Jede Fläche erhält metrische UVs (1 UV = 1 m), abgerundete Kanten und Verwitterungsmasken,
 * damit Texeldichte und Abnutzung überall zusammenpassen.
 *
 * Attribute je Vertex:
 * - `tint`  (RGBA8): Farbe (Gamma 2) + Grundrauheit.
 * - `mask`  (RGBA8): x = Kante (bei Leuchtstoffen der Kanal), y = Vertiefung/Schmutz, z = Hitze, w = Werkstoffart (`KIND` / 8).
 */
export const KIND = { paint: 0, metal: 1, cast: 2, soft: 3, glow: 4 } as const;
export interface Mat {
  c: [number, number, number];
  r: number;
  k: number;
  /** Leuchtkanal bei KIND.glow: 0 Lampe, 1 Schub, 2 Repulsor, 3 Bremse */
  ch?: number;
}
const hex = (h: number): [number, number, number] => [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255];
export const MAT = {
  ivory: { c: hex(0xe6dccb), r: 0.42, k: 0 } as Mat,
  clay: { c: hex(0xb55a3b), r: 0.4, k: 0 } as Mat,
  graphite: { c: hex(0x2b2f34), r: 0.46, k: 0 } as Mat,
  slate: { c: hex(0x59636b), r: 0.45, k: 0 } as Mat,
  titan: { c: hex(0xbdb6ab), r: 0.34, k: 1 } as Mat,
  steel: { c: hex(0xc4c7c9), r: 0.28, k: 1 } as Mat,
  chrome: { c: hex(0xe4e6e8), r: 0.08, k: 1 } as Mat,
  copper: { c: hex(0xd98f63), r: 0.3, k: 1 } as Mat,
  brass: { c: hex(0xd8b46a), r: 0.32, k: 1 } as Mat,
  gun: { c: hex(0x6d7074), r: 0.42, k: 2 } as Mat,
  iron: { c: hex(0x4d4a48), r: 0.55, k: 2 } as Mat,
  burnt: { c: hex(0x9a8b80), r: 0.46, k: 2 } as Mat,
  rubber: { c: hex(0x1d1d1f), r: 0.72, k: 3 } as Mat,
  carbon: { c: hex(0x24272b), r: 0.38, k: 3 } as Mat,
  leather: { c: hex(0x5a3222), r: 0.58, k: 3 } as Mat,
  strap: { c: hex(0x8c8576), r: 0.85, k: 3 } as Mat,
  ceramic: { c: hex(0xd9d4c8), r: 0.22, k: 3 } as Mat,
  hoseRed: { c: hex(0x7a2f22), r: 0.6, k: 3 } as Mat,
  hoseBlue: { c: hex(0x2f4a55), r: 0.6, k: 3 } as Mat,
  lampWarm: { c: hex(0xffd2a0), r: 0.4, k: 4, ch: 0 } as Mat,
  lampTeal: { c: hex(0x9ff0ea), r: 0.4, k: 4, ch: 0 } as Mat,
  heat: { c: hex(0xff8a4a), r: 0.5, k: 4, ch: 1 } as Mat,
  repulsor: { c: hex(0x9fe6ff), r: 0.4, k: 4, ch: 2 } as Mat,
  brakeLamp: { c: hex(0xff3a1c), r: 0.4, k: 4, ch: 3 } as Mat,
};

export type P2 = [number, number];
export interface ProfPt { a: number; r: number; e?: number; c?: number }
interface GP { x: number; y: number; z: number; s: number; t: number; e: number; c: number; h: number }
export interface Feat {
  k: "groove" | "sink" | "raise" | "louver";
  x0: number; x1: number; y0: number; y1: number;
  /** Tiefe bzw. Höhe in Metern */
  d: number;
  /** Rillenbreite in Metern */
  w?: number;
  n?: number;
}
export interface PanelOpts {
  th?: number; bev?: number; rad?: number; cell?: number; out?: 1 | -1;
  feat?: Feat[]; back?: boolean; lift?: number; heat?: (x: number, y: number) => number; seed?: number;
}
export type Surf = (u: number, v: number, o: THREE.Vector3) => void;

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/** The rim of a fin as the exact parallel curve (3A-5k-3a): the wall stands `b` outside the outline `poly` (counter-clockwise, **convex**), every corner is a circular arc of radius `b` around the
 *  corner point (`m` steps), so a ring at distance `d` from the faces is `P + d * u` with the unit directions `u` returned as `nrm`. The face contour (`d` = 0) is the outline itself, with
 *  `m` + 1 copies of every corner point. This replaces `round2` plus an inset along averaged normals, which on a small fin is no offset curve (it folded: points of a rounded tip came
 *  out in zigzag within 1.5 mm, earcut covered 0.1 % too much area and the cap no longer closed against the wall). */
function finRim(poly: P2[], b: number, m: number) {
  const n = poly.length, s: P2[] = [], nrm: number[][] = [];
  const edgeN = (p: P2, q: P2) => { const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1; return [dy / l, -dx / l]; };
  for (let i = 0; i < n; i++) {
    const q = poly[i], a = edgeN(poly[(i + n - 1) % n], q), c = edgeN(q, poly[(i + 1) % n]);
    const a0 = Math.atan2(a[1], a[0]);
    let da = Math.atan2(c[1], c[0]) - a0;
    while (da < 0) da += TAU;
    if (da > Math.PI) da -= TAU;
    for (let k = 0; k <= m; k++) { const t = a0 + (da * k) / m, u = [Math.cos(t), Math.sin(t)]; s.push([q[0] + b * u[0], q[1] + b * u[1]]); nrm.push(u); }
  }
  return { s, nrm };
}

export class MB {
  P: Float32Array;
  N: Float32Array;
  U: Float32Array;
  C: Uint8Array;
  M: Uint8Array;
  I: Uint32Array;
  nv = 0;
  ni = 0;
  m = new THREE.Matrix4();
  private nm = new THREE.Matrix3();
  private stack: THREE.Matrix4[] = [];
  private mat: Mat = MAT.gun;
  edge = 0; cav = 0; heat = 0;
  private flipDet = false;
  private g: GP = { x: 0, y: 0, z: 0, s: 0, t: 0, e: 0, c: 0, h: 0 };
  /** `cap`: Startgröße der Puffer in Eckpunkten (3A-5a). Sie wachsen bei Bedarf (`grow`), das Ergebnis hängt nicht davon ab. Der Standard 20000
   *  gilt für große Bauteile; kleine (Platten, Schrauben, Leuchtlinsen) übergeben wenig, damit das Laden von 26 Gegnern keine Megabytes Zwischenpuffer anlegt. */
  constructor(public q = 1, cap = 20000) {
    this.P = new Float32Array(3 * cap);
    this.N = new Float32Array(3 * cap);
    this.U = new Float32Array(2 * cap);
    this.C = new Uint8Array(4 * cap);
    this.M = new Uint8Array(4 * cap);
    this.I = new Uint32Array(5 * cap);
  }

  /** Segmentzahl nach Geometriestufe. */
  seg(n: number, min = 6) { return Math.max(min, Math.round(n * this.q)); }
  use(mat: Mat, heat = 0, cav = 0) { this.mat = mat; this.heat = heat; this.cav = cav; this.edge = 0; return this; }
  push(m: THREE.Matrix4) { this.stack.push(this.m.clone()); this.m.multiply(m); this.upd(); return this; }
  at(x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
    return this.push(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(sx, sy, sz)));
  }
  /** Lokales +Z zeigt entlang n. */
  aim(p: THREE.Vector3, n: THREE.Vector3, up?: THREE.Vector3) {
    const z = n.clone().normalize();
    const y0 = up ?? (Math.abs(z.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0));
    const x = V().crossVectors(y0, z).normalize();
    const y = V().crossVectors(z, x);
    return this.push(new THREE.Matrix4().makeBasis(x, y, z).setPosition(p));
  }
  pop() { this.m.copy(this.stack.pop()!); this.upd(); return this; }
  private upd() { this.nm.getNormalMatrix(this.m); this.flipDet = this.m.determinant() < 0; }

  private grow(v: number, i: number) {
    const need = this.nv + v;
    if (need * 3 > this.P.length) {
      const c = Math.max(need, (this.P.length / 3) * 1.7) | 0;
      const g = <T extends Float32Array | Uint8Array>(a: T, n: number): T => { const b = new (a.constructor as new (n: number) => T)(c * n); b.set(a); return b; };
      this.P = g(this.P, 3); this.N = g(this.N, 3); this.U = g(this.U, 2); this.C = g(this.C, 4); this.M = g(this.M, 4);
    }
    if (this.ni + i > this.I.length) { const b = new Uint32Array(Math.max(this.ni + i, this.I.length * 1.7) | 0); b.set(this.I); this.I = b; }
  }
  private put(x: number, y: number, z: number, nx: number, ny: number, nz: number, s: number, t: number, e: number, c: number, h: number) {
    const i = this.nv++, m = this.m.elements, n = this.nm.elements, mt = this.mat;
    this.P[i * 3] = m[0] * x + m[4] * y + m[8] * z + m[12];
    this.P[i * 3 + 1] = m[1] * x + m[5] * y + m[9] * z + m[13];
    this.P[i * 3 + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
    const a = n[0] * nx + n[3] * ny + n[6] * nz, b = n[1] * nx + n[4] * ny + n[7] * nz, d = n[2] * nx + n[5] * ny + n[8] * nz;
    const l = 1 / (Math.hypot(a, b, d) || 1);
    this.N[i * 3] = a * l; this.N[i * 3 + 1] = b * l; this.N[i * 3 + 2] = d * l;
    this.U[i * 2] = s; this.U[i * 2 + 1] = t;
    // sRGB -> linear -> Gamma-2-Kodierung
    this.C[i * 4] = Math.round(Math.pow(mt.c[0], 1.1) * 255);
    this.C[i * 4 + 1] = Math.round(Math.pow(mt.c[1], 1.1) * 255);
    this.C[i * 4 + 2] = Math.round(Math.pow(mt.c[2], 1.1) * 255);
    this.C[i * 4 + 3] = Math.round(clamp(mt.r) * 255);
    const glow = mt.k === KIND.glow;
    this.M[i * 4] = Math.round((glow ? (mt.ch ?? 0) / 4 : clamp(e)) * 255);
    this.M[i * 4 + 1] = Math.round(clamp(c) * 255);
    this.M[i * 4 + 2] = Math.round(clamp(h) * 255);
    this.M[i * 4 + 3] = Math.round((mt.k / 8) * 255);
    return i;
  }
  private tri(a: number, b: number, c: number) {
    this.I[this.ni++] = a;
    if (this.flipDet) { this.I[this.ni++] = c; this.I[this.ni++] = b; } else { this.I[this.ni++] = b; this.I[this.ni++] = c; }
  }

  /** Parametrisches Gitter; Normale = dU x dV (flip kehrt um). */
  grid(nu: number, nv: number, f: (u: number, v: number, o: GP, i: number, j: number) => void, o: { wrap?: boolean; flip?: boolean } = {}) {
    const W = nu + 1, H = nv + 1, n = W * H, p = new Float32Array(n * 3), x = new Float32Array(n * 5), g = this.g;
    for (let j = 0, k = 0; j < H; j++) for (let i = 0; i < W; i++, k++) {
      g.e = this.edge; g.c = this.cav; g.h = this.heat;
      f(i / nu, j / nv, g, i, j);
      p[k * 3] = g.x; p[k * 3 + 1] = g.y; p[k * 3 + 2] = g.z;
      x[k * 5] = g.s; x[k * 5 + 1] = g.t; x[k * 5 + 2] = g.e; x[k * 5 + 3] = g.c; x[k * 5 + 4] = g.h;
    }
    this.grow(n, nu * nv * 6);
    const base = this.nv, sg = o.flip ? -1 : 1;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const il = i > 0 ? i - 1 : o.wrap ? nu - 1 : 0, ir = i < nu ? i + 1 : o.wrap ? 1 : nu;
      const ju = j > 0 ? j - 1 : 0, jd = j < nv ? j + 1 : nv;
      let a = (j * W + ir) * 3, b = (j * W + il) * 3;
      let ux = p[a] - p[b], uy = p[a + 1] - p[b + 1], uz = p[a + 2] - p[b + 2];
      if (ux * ux + uy * uy + uz * uz < 1e-12) {
        const jj = j === 0 ? 1 : j - 1;
        a = (jj * W + ir) * 3; b = (jj * W + il) * 3;
        ux = p[a] - p[b]; uy = p[a + 1] - p[b + 1]; uz = p[a + 2] - p[b + 2];
      }
      a = (jd * W + i) * 3; b = (ju * W + i) * 3;
      const vx = p[a] - p[b], vy = p[a + 1] - p[b + 1], vz = p[a + 2] - p[b + 2];
      const k = j * W + i;
      this.put(p[k * 3], p[k * 3 + 1], p[k * 3 + 2], (uy * vz - uz * vy) * sg, (uz * vx - ux * vz) * sg, (ux * vy - uy * vx) * sg,
        x[k * 5], x[k * 5 + 1], x[k * 5 + 2], x[k * 5 + 3], x[k * 5 + 4]);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = base + j * W + i, b = a + 1, d = a + W, c = d + 1;
      if (o.flip) { this.tri(a, c, b); this.tri(a, d, c); } else { this.tri(a, b, c); this.tri(a, c, d); }
    }
    return this;
  }

  /** Drehkörper um lokale -Z-Achse: Profilpunkte (a = axial, r = Radius); Außenseite liegt links der Laufrichtung. */
  /** `minSeg` (3A-5g): kleinste Spaltenzahl, Standard 8 (alle bisherigen Aufrufer unverändert). Teilkreise mit wenigen Spalten (Platten der Verkleidung, 3 bis 8) setzen 2. */
  lathe(prof: ProfPt[], nu = 64, o: { mod?: (th: number, a: number, r: number) => number; t0?: number; t1?: number; maxLen?: number; heat?: (a: number) => number; minSeg?: number } = {}) {
    const pr: ProfPt[] = [];
    const ml = o.maxLen ?? 1e9;
    prof.forEach((q, i) => {
      if (i) {
        const b = prof[i - 1], L = Math.hypot(q.a - b.a, q.r - b.r), n = Math.ceil(L / ml);
        for (let k = 1; k < n; k++) pr.push({ a: b.a + ((q.a - b.a) * k) / n, r: b.r + ((q.r - b.r) * k) / n });
      }
      pr.push(q);
    });
    const len = [0];
    let rm = 0;
    pr.forEach((q, i) => { rm = Math.max(rm, q.r); if (i) len.push(len[i - 1] + Math.hypot(q.a - pr[i - 1].a, q.r - pr[i - 1].r)); });
    const n = this.seg(nu, o.minSeg ?? 8), t0 = o.t0 ?? 0, t1 = o.t1 ?? TAU, full = Math.abs(t1 - t0 - TAU) < 1e-4;
    const s0 = (rm * 37.7 + pr[0].a * 3.1) % 1;
    return this.grid(n, pr.length - 1, (u, _v, g, _i, j) => {
      const th = t0 + (t1 - t0) * u, q = pr[j], r = o.mod ? o.mod(th, q.a, q.r) : q.r;
      g.x = Math.cos(th) * r; g.y = Math.sin(th) * r; g.z = -q.a;
      g.s = s0 + th * rm; g.t = len[j];
      g.e = Math.max(this.edge, q.e ?? 0); g.c = Math.max(this.cav, q.c ?? 0);
      if (o.heat) g.h = o.heat(q.a);
    }, { wrap: full, flip: true });
  }
  /** Drehkörper mit automatisch verrundeten Profilkanten. */
  turn(pts: P2[], nu = 64, r = 0.004, o: Parameters<MB["lathe"]>[2] & { n?: number } = {}) {
    return this.lathe(fillet(pts, r, o.n ?? 3), nu, o);
  }
  cyl(r: number, a0: number, a1: number, nu = 24, b = 0.004) {
    const bb = Math.min(b, r * 0.45, Math.abs(a1 - a0) * 0.45);
    return this.turn([[a0, 0], [a0, r], [a1, r], [a1, 0]], nu, bb);
  }
  /** Ring/Torus in der XY-Ebene. */
  torus(R: number, r: number, a = 0, nu = 72, nr = 12, t0 = 0, t1 = TAU) {
    const n = this.seg(nr, 6), pr: ProfPt[] = [];
    for (let i = 0; i <= n; i++) { const p = Math.PI - (i / n) * TAU; pr.push({ a: a + Math.cos(p) * r, r: R + Math.sin(p) * r }); }
    return this.lathe(pr, nu, { t0, t1 });
  }

  /** Quader mit verrundeten Kanten. */
  box(w: number, h: number, d: number, b = 0.008, n = 2) {
    b = Math.min(b, w * 0.49, h * 0.49, d * 0.49);
    const H = [w / 2, h / 2, d / 2], off = (w * 13.1 + h * 7.7 + d * 3.3) % 1;
    const list = (hh: number) => {
      const l: number[] = [];
      for (let i = n; i >= 0; i--) l.push(-(hh - b) - b * Math.tan((Math.PI / 4) * (i / n)));
      for (let i = 0; i <= n; i++) l.push(hh - b + b * Math.tan((Math.PI / 4) * (i / n)));
      return l;
    };
    const faces: [number, number, number, number][] = [[0, 1, 2, 1], [1, 0, 2, -1], [1, 2, 0, 1], [2, 1, 0, -1], [2, 0, 1, 1], [0, 2, 1, -1]];
    // `n` <= 0 (3A-5k-2a): the plain box, one quad a face, 24 vertices, 12 triangles, exact size w x h x d, no chamfer (`b` is ignored). It costs what the old plain
    // `rbox` of a small part costs. Before, `n` = 0 divided 0 by 0 (NaN positions) and `b` = 0 divided by 0 again. The chamfered path below is untouched for `n` >= 1.
    if (n <= 0) {
      for (const [a, c, k, s] of faces) {
        const base = this.nv;
        this.grow(4, 6);
        for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
          const p = [0, 0, 0], nn = [0, 0, 0];
          p[a] = (i ? 1 : -1) * H[a]; p[c] = (j ? 1 : -1) * H[c]; p[k] = s * H[k]; nn[k] = s;
          this.put(p[0], p[1], p[2], nn[0], nn[1], nn[2], p[a] + off, p[c] + off * 2, this.edge, this.cav, this.heat);
        }
        this.tri(base, base + 1, base + 3); this.tri(base, base + 3, base + 2);
      }
      return this;
    }
    for (const [a, c, k, s] of faces) {
      const la = list(H[a]), lc = list(H[c]), N = la.length - 1, base = this.nv;
      this.grow((N + 1) ** 2, N * N * 6);
      for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
        const p = [0, 0, 0], q = [0, 0, 0];
        p[a] = la[i]; p[c] = lc[j]; p[k] = s * H[k];
        q[a] = clamp(p[a], -(H[a] - b), H[a] - b); q[c] = clamp(p[c], -(H[c] - b), H[c] - b); q[k] = s * (H[k] - b);
        const dx = p[0] - q[0], dy = p[1] - q[1], dz = p[2] - q[2], l = 1 / Math.hypot(dx, dy, dz);
        const e = i < n || i > N - n || j < n || j > N - n ? 0.9 : 0;
        this.put(q[0] + dx * l * b, q[1] + dy * l * b, q[2] + dz * l * b, dx * l, dy * l, dz * l, p[a] + off, p[c] + off * 2, Math.max(e, this.edge), this.cav, this.heat);
      }
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const v = base + j * (N + 1) + i;
        this.tri(v, v + 1, v + N + 2); this.tri(v, v + N + 2, v + N + 1);
      }
    }
    return this;
  }

  /** Innensechskant-Schraube, Kopf zeigt entlang n. */
  bolt(p: THREE.Vector3, n: THREE.Vector3, r = 0.009) {
    const h = r * 0.9;
    this.aim(p, n);
    const e = 0.55;
    this.lathe([{ a: -h * 0.3, r: 0, c: 1 }, { a: -h * 0.3, r: r * 0.42, c: 1 }, { a: -h, r: r * 0.52, e }, { a: -h, r: r * 0.84, e: 1 }, { a: -h * 0.7, r, e }, { a: -h * 0.22, r }, { a: -h * 0.2, r: r * 1.42, e }, { a: h * 0.3, r: r * 1.46 }], Math.round(9 / Math.sqrt(this.q)));
    return this.pop();
  }
  /** Schraubenkranz auf einem Flansch (Köpfe entlang -a oder +a). */
  boltRing(R: number, a: number, n: number, r = 0.009, dir: 1 | -1 = 1, t0 = 0) {
    for (let i = 0; i < n; i++) { const t = t0 + (i / n) * TAU; this.bolt(V(Math.cos(t) * R, Math.sin(t) * R, -a), V(0, 0, dir), r); }
    return this;
  }

  /** Rohr/Schlauch entlang einer Punktliste. */
  tube(pts: THREE.Vector3[], r: number | ((t: number) => number), nr = 10, o: { ribs?: number; ribAmp?: number; cap?: boolean } = {}) {
    const n = pts.length - 1;
    if (n < 1) return this;
    const T: THREE.Vector3[] = pts.map((_, i) => V().subVectors(pts[Math.min(i + 1, n)], pts[Math.max(i - 1, 0)]).normalize());
    const B: THREE.Vector3[] = [];
    let b = V().crossVectors(T[0], Math.abs(T[0].y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0)).normalize();
    const L = [0];
    for (let i = 0; i <= n; i++) {
      b = b.clone().addScaledVector(T[i], -b.dot(T[i])).normalize();
      B.push(b);
      if (i) L.push(L[i - 1] + pts[i].distanceTo(pts[i - 1]));
    }
    const R = typeof r === "number" ? () => r : r, c = V(), rib = o.ribs ?? 0, off = (pts[0].x * 7.1 + pts[0].y * 3.3) % 1;
    const ns = this.seg(nr, 5);
    this.grid(ns, n, (u, _v, g, _i, j) => {
      const th = u * TAU, t = L[j] / L[n];
      c.crossVectors(T[j], B[j]);
      let rr = R(t);
      if (rib) rr *= 1 + (o.ribAmp ?? 0.1) * (0.5 + 0.5 * Math.sin(L[j] * rib * TAU));
      const x = Math.cos(th) * rr, y = Math.sin(th) * rr;
      g.x = pts[j].x + B[j].x * x + c.x * y; g.y = pts[j].y + B[j].y * x + c.y * y; g.z = pts[j].z + B[j].z * x + c.z * y;
      g.s = off + th * rr; g.t = L[j];
      if (rib) g.c = Math.max(this.cav, 0.5 - 0.5 * Math.sin(L[j] * rib * TAU));
    }, { wrap: true });
    if (o.cap !== false) for (const e of [0, n]) {
      const rr = R(e ? 1 : 0), d = T[e].clone().multiplyScalar(e ? 1 : -1);
      this.aim(pts[e], d);
      this.lathe([{ a: -rr * 0.12, r: 0 }, { a: -rr * 0.12, r: rr * 0.75, e: 0.6 }, { a: 0, r: rr }], nr);
      this.pop();
    }
    return this;
  }
  /** Starre Leitung mit geraden Strecken und Biegeradien, inklusive Überwurfmuttern. */
  pipe(pts: THREE.Vector3[], r: number, bend = 0.05, nut?: Mat, nr = 9) {
    const path = bend3(pts, bend, Math.max(3, Math.round(6 * this.q)));
    this.tube(path, r, nr);
    if (nut) {
      const keep = this.mat, h = this.heat;
      this.use(nut);
      const N = path.length - 1;
      for (const [p, q] of [[path[0], path[1]], [path[N], path[N - 1]]] as const) {
        this.aim(p, V().subVectors(q, p));
        this.turn([[0.004, 0], [0.004, r * 1.9], [-r * 2.4, r * 1.9], [-r * 2.4, 0]], 6 / this.q, r * 0.25);
        this.pop();
      }
      this.use(keep, h);
    }
    return this;
  }

  /** Schlichter Zylinder (3A-5k-3b) um die lokale Z-Achse von z = -h/2 (Radius `rBot`) bis z = +h/2 (`rTop`), `n` Seiten, erste Ecke bei dem Winkel `ph`: Mantel mit glatter Radialnormale (geneigt wie der Kegel),
   *  beide Deckel als Faecher auf **eigenen** Ringen (harte Kante ohne doppelte Profilzeilen, wie sie `lathe` braeuchte), `4 n` Dreiecke (der alte `cyl` hat `4 n - 4`). Die Ringe der Kante tragen die
   *  Abnutzungsmarke `e`. Gleiche Form wie `cyl(rTop, rBot, h, n)` aus `podKit.ts` nach `rotateX(pi / 2)`, wenn `ph` = -pi / 2 ist. */
  rod(rTop: number, rBot: number, h: number, n: number, ph = 0, e = 0.8) {
    const W = n + 1, sl = Math.hypot(h, rBot - rTop), nr = h / sl, nz = (rBot - rTop) / sl, rm = (rTop + rBot) / 2, em = Math.max(this.edge, e);
    const base = this.nv;
    this.grow(4 * W + 2, 12 * n);
    for (let j = 0; j < 2; j++) {
      const z = j ? -h / 2 : h / 2, r = j ? rBot : rTop;
      for (let i = 0; i < W; i++) { const a = ph + (TAU * i) / n, c = Math.cos(a), s = Math.sin(a); this.put(r * c, r * s, z, nr * c, nr * s, nz, a * rm, j ? h : 0, em, this.cav, this.heat); }
    }
    for (let j = 0; j < 2; j++) {
      const z = j ? -h / 2 : h / 2, r = j ? rBot : rTop, sg = j ? -1 : 1;
      for (let i = 0; i < W; i++) { const a = ph + (TAU * i) / n; this.put(r * Math.cos(a), r * Math.sin(a), z, 0, 0, sg, r * Math.cos(a), r * Math.sin(a), em, this.cav, this.heat); }
    }
    const ct = base + 4 * W, cb = ct + 1;
    this.put(0, 0, h / 2, 0, 0, 1, 0, 0, this.edge, this.cav, this.heat);
    this.put(0, 0, -h / 2, 0, 0, -1, 0, 0, this.edge, this.cav, this.heat);
    for (let i = 0; i < n; i++) {
      const A = base + i, B = A + 1, D = base + W + i, C = D + 1; // Mantel: A, B oben, D, C unten
      this.tri(A, D, C); this.tri(A, C, B);
      this.tri(ct, base + 2 * W + i, base + 2 * W + i + 1);
      this.tri(cb, base + 3 * W + i + 1, base + 3 * W + i);
    }
    return this;
  }

  /** Extrudiertes Profil (Polygon in XY, Tiefe entlang +Z) mit Fase. */
  /** `taper` (3A-5k-3a): the thickness shrinks along +Y like the old `foil`: every point moves to `z * (1 - k * clamp((y - y0) / len, 0, 1))` (`y0` the root, `len` the span,
   *  `k` the share lost at the free edge). The wall normals follow from the grid itself, the two caps get the exact normal of their tilted plane (`(0, sg * z * k / len, sg)`).
   *  **With a taper `poly` means something else:** the outline of the two faces (counter-clockwise, convex), the walls stand `b` outside it with circular corners (`finRim`), `rad` is
   *  not used, and each cap is a fan from the centre of its contour: every point and every edge once, so the cap closes against the wall by construction. Choose the span so that
   *  every point lies inside it (beyond it the taper clamps and the cap kinks). The first version took `round2` and an inset, earcut dropped contour points, and a small fin
   *  came out with a signed volume 19 to 27 % high: a flat cap hides that (top and bottom cancel), a tilted one does not.
   *  Without `taper` nothing changes, bit for bit. */
  extrude(poly: P2[], z0: number, z1: number, b = 0.004, rad = 0.006, taper?: { y0: number; len: number; k: number }) {
    let ar = 0;
    for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length]; ar += p[0] * q[1] - q[0] * p[1]; }
    const src = ar < 0 ? [...poly].reverse() : poly;
    const rim = taper ? finRim(src, b, 3) : null;
    const s = rim ? rim.s : round2(src, rad, 3), n = s.length;
    const nrm = rim ? rim.nrm : s.map((_, i) => { const p = s[(i + n - 1) % n], q = s[(i + 1) % n], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1; return [dy / l, -dx / l]; });
    const rings: [number, number, number][] = [[z0, b, 0.8], [z0 + b * 0.3, b * 0.3, 1], [z0 + b, 0, 0.7], [z1 - b, 0, 0.7], [z1 - b * 0.3, b * 0.3, 1], [z1, b, 0.8]];
    const L = [0];
    for (let i = 1; i <= n; i++) L.push(L[i - 1] + Math.hypot(s[i % n][0] - s[i - 1][0], s[i % n][1] - s[i - 1][1]));
    const lose = (y: number) => (taper ? 1 - taper.k * clamp((y - taper.y0) / taper.len) : 1);
    this.grid(n, 5, (_u, _v, g, i, j) => {
      const k = i % n, [z, ins, e] = rings[j];
      g.x = s[k][0] - nrm[k][0] * ins; g.y = s[k][1] - nrm[k][1] * ins; g.z = taper ? z * lose(g.y) : z; g.s = L[i]; g.t = z; g.e = Math.max(this.edge, e);
    }, { wrap: true });
    const ct = s.map((p, i) => new THREE.Vector2(p[0] - nrm[i][0] * b, p[1] - nrm[i][1] * b));
    // The cap of the taper path is a fan from the centre of the contour when the contour is star-shaped (the outline of every fin is): every contour point and every contour edge is used
    // exactly once, so the cap closes against the wall ring by construction. earcut covers 0.1 % more area than the contour on a small fin (13 triangles for 16 points), which a flat cap
    // hides (top and bottom cancel) and a tilted one does not (the signed volume of the 0.12 fin came out 19 to 27 % high). A contour that is not star-shaped goes to earcut as before.
    let fan = false, cx = 0, cy = 0;
    if (taper) {
      for (const p of ct) { cx += p.x / n; cy += p.y / n; }
      fan = ct.every((p, i) => { const q = ct[(i + 1) % n]; return (p.x - cx) * (q.y - cy) - (p.y - cy) * (q.x - cx) >= -1e-12; });
    }
    const tris = fan ? ct.map((_, i) => [n, i, (i + 1) % n]) : THREE.ShapeUtils.triangulateShape(ct, []);
    for (const [z, sg] of [[z0, -1], [z1, 1]] as const) {
      const base = this.nv;
      this.grow(n + 1, tris.length * 3);
      const cap = (x: number, y: number) => {
        if (!taper) { this.put(x, y, z, 0, 0, sg, x, y, this.edge, this.cav, this.heat); return; }
        // the span of the taper covers the whole contour (see `lineFoil`), so the cap is one tilted plane and its normal is that plane's: (0, sg * z * k / len, sg)
        const t = (y - taper.y0) / taper.len, inside = t > -1e-6 && t < 1 + 1e-6;
        this.put(x, y, z * lose(y), 0, inside ? sg * z * taper.k / taper.len : 0, sg, x, y, this.edge, this.cav, this.heat);
      };
      ct.forEach((p) => cap(p.x, p.y));
      if (fan) cap(cx, cy);
      for (const t of tris) if (sg > 0) this.tri(base + t[0], base + t[1], base + t[2]); else this.tri(base + t[0], base + t[2], base + t[1]);
    }
    return this;
  }

  /** Tragflächenprofil: Stationen entlang der Spannweite (lokal +X = Spannweite, +Z = Vorderkante, Y = Dicke). */
  foil(st: { x: number; z: number; chord: number; th: number; y?: number }[], cap = true) {
    const nc = this.seg(26, 12) & ~1;
    const sec = (u: number): [number, number] => {
      const a = u * TAU, x = 0.5 + 0.5 * Math.cos(a);
      const t = 0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1036 * x ** 4;
      return [x, (a < Math.PI ? 1 : -1) * t * 5];
    };
    const at = (s: { z: number; chord: number; th: number }, u: number): [number, number] => { const [x, t] = sec(u); return [s.z - x * s.chord, t * s.th * s.chord]; };
    let l = 0;
    const L = st.map((s, i) => (l += i ? s.x - st[i - 1].x : 0));
    this.grid(nc, st.length - 1, (u, _v, g, _i, j) => {
      const s = st[j], [z, y] = at(s, u);
      g.x = s.x; g.y = y + (s.y ?? 0); g.z = z; g.s = L[j]; g.t = z + (u > 0.5 ? 0.37 : 0);
      const [xx] = sec(u);
      g.e = Math.max(this.edge, 1 - smooth(0, 0.06, xx), smooth(0.96, 1, xx));
    }, { wrap: true, flip: true });
    if (cap) for (const j of [0, st.length - 1]) {
      const s = st[j];
      this.grid(nc / 2, 1, (u, v, g) => { const [z, y] = at(s, u * 0.5); g.x = s.x; g.z = z; g.y = (v ? y : -y) + (s.y ?? 0); g.s = z; g.t = y; g.e = 0.6; }, { flip: j === 0 });
    }
    return this;
  }

  /** Panzerplatte auf beliebiger Fläche mit Radius-Ecken, Fase, Vertiefungen, Lamellen und Rückseite. */
  panel(S: Surf, u0: number, u1: number, v0: number, v1: number, o: PanelOpts = {}) {
    const th = o.th ?? 0.03, bev = o.bev ?? 0.007, rad = o.rad ?? 0.03, lift = o.lift ?? 0, sg = o.out ?? 1;
    const cell = (o.cell ?? 0.045) / Math.sqrt(this.q), a = V(), b = V(), um = (u0 + u1) / 2, vm = (v0 + v1) / 2;
    let Lx = 0, Ly = 0;
    for (let i = 0; i < 16; i++) {
      S(u0 + ((u1 - u0) * i) / 16, vm, a); S(u0 + ((u1 - u0) * (i + 1)) / 16, vm, b); Lx += a.distanceTo(b);
      S(um, v0 + ((v1 - v0) * i) / 16, a); S(um, v0 + ((v1 - v0) * (i + 1)) / 16, b); Ly += a.distanceTo(b);
    }
    const F = (o.feat ?? []).map((f) => ({ ...f, x0: f.x0 * Lx, x1: f.x1 * Lx, y0: f.y0 * Ly, y1: f.y1 * Ly }));
    const sl = 0.0022;
    const lines = (L: number, ax: 0 | 1) => {
      const l = [0, bev * 0.12, bev * 0.35, bev * 0.68, bev, bev * 2.2, rad * 0.35, rad * 0.65, rad];
      const all = [...l, ...l.map((x) => L - x)];
      for (const f of F) {
        const p = ax ? f.y0 : f.x0, q = ax ? f.y1 : f.x1, w = f.w ?? 0.006;
        all.push(p - sl, p, q, q + sl);
        if (f.k === "groove") all.push(p + w, p + w + sl, q - w, q - w - sl);
        if (f.k === "louver" && ax) for (let i = 0; i < (f.n ?? 6); i++) { const h = (q - p) / (f.n ?? 6), y = p + i * h; all.push(y, y + h * 0.12, y + h * 0.2, y + h * 0.6, y + h * 0.96); }
      }
      all.sort((x, y) => x - y);
      const r: number[] = [];
      for (const x of all) {
        if (x < -1e-9 || x > L + 1e-9) continue;
        if (!r.length) { r.push(0); continue; }
        const d = x - r[r.length - 1];
        if (d < 0.0006) continue;
        const k = Math.ceil(d / cell), s = r[r.length - 1];
        for (let i = 1; i <= k; i++) r.push(s + (d * i) / k);
      }
      r[r.length - 1] = L;
      return r;
    };
    const X = lines(Lx, 0), Y = lines(Ly, 1), nx = X.length - 1, ny = Y.length - 1;
    const box = (x: number, y: number, f: Feat, g = 0) => clamp((Math.min(x - f.x0 - g, f.x1 - g - x, y - f.y0 - g, f.y1 - g - y) + sl) / sl);
    const relief = (x: number, y: number, r: { h: number; c: number; e: number }) => {
      r.h = 0; r.c = 0; r.e = 0;
      for (const f of F) {
        const k = box(x, y, f);
        const od = Math.max(f.x0 - x, x - f.x1, f.y0 - y, y - f.y1);
        if (f.k !== "raise" && od > 0 && od < 0.008) r.e = Math.max(r.e, 0.75 * (1 - od / 0.008));
        if (k <= 0) continue;
        if (f.k === "sink") { r.h -= f.d * k; r.c = Math.max(r.c, k * 0.35); }
        else if (f.k === "raise") { r.h += f.d * k; if (od > -0.007) r.e = 0.85; }
        else if (f.k === "groove") { const i = k - box(x, y, f, f.w ?? 0.006); r.h -= f.d * i; r.c = Math.max(r.c, i); }
        else {
          const n = f.n ?? 6, q = (((y - f.y0) / (f.y1 - f.y0)) * n) % 1, s = q < 0.12 ? q / 0.12 : q < 0.2 ? 1 : 1 - (q - 0.2) / 0.8;
          r.h -= f.d * k * s; r.c = Math.max(r.c, k * s * 0.95); if (q > 0.9) r.e = 0.7;
        }
      }
    };
    const rr = { h: 0, c: 0, e: 0 }, hx = Lx / 2, hy = Ly / 2, R = Math.min(rad, hx * 0.95, hy * 0.95);
    const p = V(), pu = V(), pv = V(), nrm = V(), eu = (u1 - u0) * 2e-3, ev = (v1 - v0) * 2e-3, sd = ((o.seed ?? u0 * 3.7 + v0 * 9.1) % 1) * 1.7;
    const at = (x: number, y: number) => {
      let px = x - hx, py = y - hy;
      const qx = Math.abs(px) - (hx - R), qy = Math.abs(py) - (hy - R);
      let d: number;
      if (qx > 0 && qy > 0) {
        const s = qx / R, t = qy / R, s2 = s * Math.sqrt(1 - (t * t) / 2), t2 = t * Math.sqrt(1 - (s * s) / 2);
        px = Math.sign(px) * (hx - R + s2 * R); py = Math.sign(py) * (hy - R + t2 * R);
        d = R * (1 - Math.hypot(s2, t2));
      } else d = Math.min(hx - Math.abs(px), hy - Math.abs(py));
      const u = u0 + ((px + hx) / Lx) * (u1 - u0), v = v0 + ((py + hy) / Ly) * (v1 - v0);
      S(u, v, p); S(u + eu, v, pu); S(u, v + ev, pv);
      nrm.crossVectors(pu.sub(p), pv.sub(p)).normalize().multiplyScalar(sg);
      return { d: Math.max(d, 0), px: px + hx, py: py + hy };
    };
    const rim = th - bev + lift;
    this.grid(nx, ny, (_u, _v, g, i, j) => {
      const q = at(X[i], Y[j]), t = clamp(q.d / bev), h0 = rim + bev * Math.sqrt(Math.max(0, 1 - (1 - t) ** 2));
      relief(q.px, q.py, rr);
      const h = h0 + rr.h * smooth(0, bev * 1.5, q.d);
      g.x = p.x + nrm.x * h; g.y = p.y + nrm.y * h; g.z = p.z + nrm.z * h;
      g.s = q.px + sd; g.t = q.py + sd * 1.3;
      g.e = Math.max(1 - smooth(bev * 0.5, bev * 2.6, q.d), rr.e); g.c = rr.c;
      if (o.heat) g.h = o.heat(q.px / Lx, q.py / Ly);
    }, { flip: sg < 0 });
    // Seitenwand
    const ring: P2[] = [];
    for (let i = 0; i < nx; i++) ring.push([X[i], 0]);
    for (let j = 0; j < ny; j++) ring.push([Lx, Y[j]]);
    for (let i = nx; i > 0; i--) ring.push([X[i], Ly]);
    for (let j = ny; j > 0; j--) ring.push([0, Y[j]]);
    const nr = ring.length;
    this.grid(nr, 2, (_u, _v, g, i, j) => {
      const q = ring[i % nr]; at(q[0], q[1]);
      const h = j === 0 ? lift - 0.002 : j === 1 ? lift + (th - bev) * 0.6 : rim;
      g.x = p.x + nrm.x * h; g.y = p.y + nrm.y * h; g.z = p.z + nrm.z * h; g.s = i * 0.01; g.t = h; g.e = j === 2 ? 0.8 : 0.1; g.c = j === 0 ? 0.8 : j === 1 ? 0.35 : 0;
    }, { wrap: true, flip: sg < 0 });
    // Rückseite mit Versteifungsrippen
    if (o.back) {
      const n2 = this.seg(40, 20), m2 = this.seg(44, 20);
      this.grid(n2, m2, (u, v, g) => {
        const q = at(u * Lx, v * Ly);
        const rx = Math.abs(((u * 4) % 1) - 0.5) * 2, ry = Math.abs(((v * 5) % 1) - 0.5) * 2;
        const rib = smooth(0.72, 0.86, Math.max(rx, ry)) * smooth(0.01, 0.03, q.d);
        const h = lift - 0.002 - rib * 0.014;
        g.x = p.x + nrm.x * h; g.y = p.y + nrm.y * h; g.z = p.z + nrm.z * h; g.s = q.px; g.t = q.py; g.c = (1 - rib) * 0.55; g.e = rib * 0.4;
      }, { flip: sg > 0 });
    }
    return this;
  }

  /** Aufkleber-Patch knapp über der Fläche; UV 0..1. */
  decal(S: Surf, u0: number, u1: number, v0: number, v1: number, lift: number, sg: 1 | -1, map: (u: number, v: number) => P2, n = 20) {
    const p = V(), a = V(), b = V(), nr = V();
    return this.grid(n, n, (u, v, g) => {
      const uu = u0 + (u1 - u0) * u, vv = v0 + (v1 - v0) * v;
      S(uu, vv, p); S(uu + 1e-3, vv, a); S(uu, vv + 1e-3, b);
      nr.crossVectors(a.sub(p), b.sub(p)).normalize().multiplyScalar(sg * lift);
      g.x = p.x + nr.x; g.y = p.y + nr.y; g.z = p.z + nr.z;
      [g.s, g.t] = map(u, v);
    }, { flip: sg < 0 });
  }

  get tris() { return this.ni / 3; }
  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(this.P.slice(0, this.nv * 3), 3));
    g.setAttribute("normal", new THREE.BufferAttribute(this.N.slice(0, this.nv * 3), 3));
    g.setAttribute("uv", new THREE.BufferAttribute(this.U.slice(0, this.nv * 2), 2));
    g.setAttribute("tint", new THREE.BufferAttribute(this.C.slice(0, this.nv * 4), 4, true));
    g.setAttribute("mask", new THREE.BufferAttribute(this.M.slice(0, this.nv * 4), 4, true));
    g.setIndex(new THREE.BufferAttribute(this.I.slice(0, this.ni), 1));
    g.computeBoundingBox();
    g.computeBoundingSphere();
    return g;
  }
}

/** Verrundet Profilkanten und markiert konvexe Kanten (Abnutzung) bzw. konkave (Schmutz). */
export function fillet(pts: P2[], r: number, n = 3, guards = true): ProfPt[] {
  // `guards` (3A-5j): the unmarked guard rows beside each arc keep wear and dirt on the edge itself; `false` leaves them out (the lean hull mode of `podEngineKit`,
  // two rows less per corner). The default keeps every earlier caller bit for bit.
  const o: ProfPt[] = [];
  pts.forEach((p, i) => {
    if (i === 0 || i === pts.length - 1) { o.push({ a: p[0], r: p[1] }); return; }
    const a = pts[i - 1], b = pts[i + 1];
    const d1 = [p[0] - a[0], p[1] - a[1]], d2 = [b[0] - p[0], b[1] - p[1]], l1 = Math.hypot(d1[0], d1[1]) || 1e-9, l2 = Math.hypot(d2[0], d2[1]) || 1e-9;
    const cr = (d1[0] * d2[1] - d1[1] * d2[0]) / (l1 * l2);
    if (Math.abs(cr) < 0.12) { o.push({ a: p[0], r: p[1] }); return; }
    const d = Math.min(r, l1 * 0.46, l2 * 0.46), e = cr < 0, g = Math.max(d * 2.4, 0.006);
    // Schutzpunkte begrenzen Abnutzung und Schmutz auf die unmittelbare Kante
    if (guards && l1 > g * 2.2) o.push({ a: p[0] - (d1[0] / l1) * g, r: p[1] - (d1[1] / l1) * g });
    for (let k = 0; k <= n; k++) {
      const t = k / n, A = (1 - t) * (1 - t), B = 2 * t * (1 - t), C = t * t;
      o.push({
        a: A * (p[0] - (d1[0] / l1) * d) + B * p[0] + C * (p[0] + (d2[0] / l2) * d),
        r: Math.max(0, A * (p[1] - (d1[1] / l1) * d) + B * p[1] + C * (p[1] + (d2[1] / l2) * d)),
        e: e ? 0.9 : 0, c: e ? 0 : 0.8,
      });
    }
    if (guards && l2 > g * 2.2) o.push({ a: p[0] + (d2[0] / l2) * g, r: p[1] + (d2[1] / l2) * g });
  });
  return o;
}
function round2(p: P2[], r: number, n: number): P2[] {
  const o: P2[] = [], N = p.length;
  p.forEach((q, i) => {
    const a = p[(i + N - 1) % N], b = p[(i + 1) % N], l1 = Math.hypot(q[0] - a[0], q[1] - a[1]), l2 = Math.hypot(b[0] - q[0], b[1] - q[1]), d = Math.min(r, l1 * 0.45, l2 * 0.45);
    for (let k = 0; k <= n; k++) {
      const t = k / n, A = (1 - t) ** 2, B = 2 * t * (1 - t), C = t * t;
      const s: P2 = [q[0] + ((a[0] - q[0]) / l1) * d, q[1] + ((a[1] - q[1]) / l1) * d], e: P2 = [q[0] + ((b[0] - q[0]) / l2) * d, q[1] + ((b[1] - q[1]) / l2) * d];
      o.push([A * s[0] + B * q[0] + C * e[0], A * s[1] + B * q[1] + C * e[1]]);
    }
  });
  return o;
}
/** 3D-Polylinie mit Biegeradien. */
export function bend3(p: THREE.Vector3[], r: number, n = 6): THREE.Vector3[] {
  const o = [p[0].clone()];
  for (let i = 1; i < p.length - 1; i++) {
    const a = V().subVectors(p[i - 1], p[i]), b = V().subVectors(p[i + 1], p[i]), d = Math.min(r, a.length() * 0.48, b.length() * 0.48);
    a.setLength(d).add(p[i]); b.setLength(d).add(p[i]);
    for (let k = 0; k <= n; k++) { const t = k / n; o.push(a.clone().multiplyScalar((1 - t) ** 2).addScaledVector(p[i], 2 * t * (1 - t)).addScaledVector(b, t * t)); }
  }
  o.push(p[p.length - 1].clone());
  return o;
}
/** Weiche Kurve durch Punkte. */
export const curve = (p: THREE.Vector3[], n = 32, tension = 0.5) => new THREE.CatmullRomCurve3(p, false, "catmullrom", tension).getPoints(n);
export const v3 = V;
