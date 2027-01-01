import * as THREE from "three/webgpu";

const TAU = Math.PI * 2, clamp = (x: number) => Math.min(1, Math.max(0, x));

/**
 * Baukasten für Gebäude (Planschritt 2G), aus dem Demo-Racer übernommen (`reference/pod-demo`). Jede Fläche erhält metrische UVs (1 UV = 1 m), abgerundete Kanten
 * und Verwitterungsmasken, damit Texeldichte und Abnutzung überall zusammenpassen.
 *
 * Attribute: tint = Farbe (Gamma 2) + Grundrauheit, mask = Kante, Vertiefung, Hitze, Materialart.
 */
export const KIND = { paint: 0, metal: 1, cast: 2, soft: 3, glow: 4, sign: 5 } as const;
export interface Mat {
  c: [number, number, number];
  r: number;
  k: number;
  /** Leuchtkanal bei KIND.glow: 0 Lampe, 1 Schub, 2 Repulsor, 3 Bremse */
  ch?: number;
}
const hex = (h: number): [number, number, number] => [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255];
/** `k`: paint 0, metal 1, stone, clay, wood and ice 2, cloth and rubber 3, light 4 (`ch`: steady 0, start light 1, warning 2, fire 3), sign 5,
 *  mud plaster over sun-dried brick 6 */
export const stuff = (colour: number, r: number, k: number, ch?: number): Mat => ({ c: hex(colour), r, k, ch });

export type P2 = [number, number];
export interface ProfPt { a: number; r: number; e?: number; c?: number }
interface GP { x: number; y: number; z: number; s: number; t: number; e: number; c: number; h: number }

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

export class Kit {
  P = new Float32Array(3 * 20000);
  N = new Float32Array(3 * 20000);
  U = new Float32Array(2 * 20000);
  C = new Uint8Array(4 * 20000);
  M = new Uint8Array(4 * 20000);
  I = new Uint32Array(100000);
  nv = 0;
  ni = 0;
  m = new THREE.Matrix4();
  private nm = new THREE.Matrix3();
  private stack: THREE.Matrix4[] = [];
  private mat: Mat = stuff(0x6d7074, 0.42, 1);
  edge = 0; cav = 0; heat = 0;
  private flipDet = false;
  private g: GP = { x: 0, y: 0, z: 0, s: 0, t: 0, e: 0, c: 0, h: 0 };
  constructor(public q = 1) {}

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
  grid(nu: number, nv: number, f: (u: number, v: number, o: GP, i: number, j: number) => void, o: { wrap?: boolean; flip?: boolean; /** rows that are there twice (this one and the next): the normal looks past them */ twin?: Set<number> } = {}) {
    const W = nu + 1, H = nv + 1, n = W * H, p = new Float32Array(n * 3), x = new Float32Array(n * 5), g = this.g;
    for (let j = 0, k = 0; j < H; j++) for (let i = 0; i < W; i++, k++) {
      g.e = this.edge; g.c = this.cav; g.h = this.heat;
      f(i / nu, j / nv, g, i, j);
      p[k * 3] = g.x; p[k * 3 + 1] = g.y; p[k * 3 + 2] = g.z;
      x[k * 5] = g.s; x[k * 5 + 1] = g.t; x[k * 5 + 2] = g.e; x[k * 5 + 3] = g.c; x[k * 5 + 4] = g.h;
    }
    this.grow(n, nu * nv * 6);
    const base = this.nv, sg = o.flip ? -1 : 1;
    for (let j = 0; j < H; j++) { let tip = 0; for (let i = 0; i < W; i++) {
      const il = i > 0 ? i - 1 : o.wrap ? nu - 1 : 0, ir = i < nu ? i + 1 : o.wrap ? 1 : nu;
      const ju = Math.max(0, o.twin?.has(j - 1) ? j - 2 : j - 1), jd = Math.min(nv, o.twin?.has(j) ? j + 2 : j + 1);
      let a = (j * W + ir) * 3, b = (j * W + il) * 3;
      let ux = p[a] - p[b], uy = p[a + 1] - p[b + 1], uz = p[a + 2] - p[b + 2];
      if (ux * ux + uy * uy + uz * uz < 1e-12) {
        const jj = j === 0 ? 1 : j - 1; tip++;
        a = (jj * W + ir) * 3; b = (jj * W + il) * 3;
        ux = p[a] - p[b]; uy = p[a + 1] - p[b + 1]; uz = p[a + 2] - p[b + 2];
      }
      a = (jd * W + i) * 3; b = (ju * W + i) * 3;
      const vx = p[a] - p[b], vy = p[a + 1] - p[b + 1], vz = p[a + 2] - p[b + 2];
      const k = j * W + i;
      this.put(p[k * 3], p[k * 3 + 1], p[k * 3 + 2], (uy * vz - uz * vy) * sg, (uz * vx - ux * vz) * sg, (ux * vy - uy * vx) * sg,
        x[k * 5], x[k * 5 + 1], x[k * 5 + 2], x[k * 5 + 3], x[k * 5 + 4]);
    }
      // (a row that is one point, the tip of a dome: one normal for all of it, otherwise the light drew a star there)
      if (tip === W && o.wrap) { let nx = 0, ny = 0, nz = 0; for (let i = this.nv - W; i < this.nv; i++) { nx += this.N[i * 3]; ny += this.N[i * 3 + 1]; nz += this.N[i * 3 + 2]; } const l = Math.hypot(nx, ny, nz); if (l > 1e-6) for (let i = this.nv - W; i < this.nv; i++) { this.N[i * 3] = nx / l; this.N[i * 3 + 1] = ny / l; this.N[i * 3 + 2] = nz / l; } }
    }
    for (let j = 0; j < nv; j++) if (!o.twin?.has(j)) for (let i = 0; i < nu; i++) {
      const a = base + j * W + i, b = a + 1, d = a + W, c = d + 1;
      if (o.flip) { this.tri(a, c, b); this.tri(a, d, c); } else { this.tri(a, b, c); this.tri(a, c, d); }
    }
    return this;
  }

  /** Drehkörper um lokale -Z-Achse: Profilpunkte (a = axial, r = Radius); Außenseite liegt links der Laufrichtung. */
  lathe(prof: ProfPt[], nu = 64, o: { mod?: (th: number, a: number, r: number) => number; t0?: number; t1?: number; maxLen?: number; heat?: (a: number) => number } = {}) {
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
    const n = this.seg(nu, 8), t0 = o.t0 ?? 0, t1 = o.t1 ?? TAU, full = Math.abs(t1 - t0 - TAU) < 1e-4;
    const s0 = (rm * 37.7 + pr[0].a * 3.1) % 1;
    // A cap that closes at the axis gets its picture laid flat over the pole. Wound round the axis it ran together there like a star (the domes of tanks
    // and capsules, 2026-12-27). Upright domes only near the top: further down the streaks of rain have to run downhill. Not on mud (courses of brick). A cap may be cut open (`t0`, `t1`) or have a small hole.
    const pole = !o.mod && (this.mat.k === KIND.paint || this.mat.k === KIND.metal || this.mat.k === KIND.cast), steep = Math.abs(this.m.elements[9]) > 0.7 * Math.hypot(this.m.elements[8], this.m.elements[9], this.m.elements[10]) ? 1.12 : 1.6;
    const capOf = (at: (k: number) => number, far: (k: number) => number): number => { const r0 = pr[at(0)].r; if (!pole || r0 > 0.2 * rm) return -1; let k = 0; while (k + 1 < pr.length && pr[at(k + 1)].r > pr[at(k)].r - 1e-6 && r0 + far(k + 1) <= steep * Math.max(pr[at(k + 1)].r, 1e-6)) k++; return k > 0 && pr[at(k)].r > 0.15 * rm ? at(k) : -1; };
    const L = len[len.length - 1], z = pr.length - 1, a = capOf(k => k, k => len[k]); let b = capOf(k => z - k, k => L - len[z - k]); if (a >= 0 && b >= 0 && b <= a) b = a < z ? a + 1 : -1;
    // (each cap ends on a ring that is there twice, once with each picture)
    const rows: { j: number; cap: number }[] = []; pr.forEach((_, j) => { if (b === j && b > 0) rows.push({ j, cap: 0 }); rows.push({ j, cap: a >= 0 && j <= a ? 1 : b >= 0 && j >= b ? 2 : 0 }); if (a === j && a < z) rows.push({ j, cap: 0 }); });
    const twin = new Set<number>(); rows.forEach((w, k) => { if (k && rows[k - 1].j === w.j) twin.add(k - 1); });
    return this.grid(n, rows.length - 1, (u, _v, g, _i, k) => {
      const { j, cap } = rows[k], th = t0 + (t1 - t0) * u, q = pr[j], r = o.mod ? o.mod(th, q.a, q.r) : q.r;
      g.x = Math.cos(th) * r; g.y = Math.sin(th) * r; g.z = -q.a;
      if (cap) { const d = cap === 1 ? pr[0].r + len[j] : pr[z].r + L - len[j]; g.s = s0 + Math.cos(th) * d; g.t = Math.sin(th) * d + cap * 3.7; } else { g.s = s0 + th * rm; g.t = len[j]; }
      g.e = Math.max(this.edge, q.e ?? 0); g.c = Math.max(this.cav, q.c ?? 0);
      if (o.heat) g.h = o.heat(q.a);
    }, { wrap: full, flip: true, twin });
  }
  /** Drehkörper mit automatisch verrundeten Profilkanten. */
  turn(pts: P2[], nu = 64, r = 0.004, o: Parameters<Kit["lathe"]>[2] & { n?: number } = {}) {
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

  /** Fläche aus drei oder vier Punkten mit eigenen Normalen, Umlauf nach außen. */
  private facet(p: number[][], n: number[][], a: number, c: number, off: number, e: number) {
    const [o, u, v] = p, x = [u[0] - o[0], u[1] - o[1], u[2] - o[2]], y = [v[0] - o[0], v[1] - o[1], v[2] - o[2]], m = [0, 1, 2].map(i => n.reduce((s, q) => s + q[i], 0));
    const out = (x[1] * y[2] - x[2] * y[1]) * m[0] + (x[2] * y[0] - x[0] * y[2]) * m[1] + (x[0] * y[1] - x[1] * y[0]) * m[2] > 0, k = p.map((_, i) => i); if (!out) k.reverse();
    this.grow(p.length, (p.length - 2) * 3); const base = this.nv; for (const i of k) this.put(p[i][0], p[i][1], p[i][2], n[i][0], n[i][1], n[i][2], p[i][a] + off, p[i][c] + off * 2, Math.max(e, this.edge), this.cav, this.heat);
    for (let i = 2; i < p.length; i++) this.tri(base, base + i - 1, base + i);
  }
  /** Quader mit einfacher Fase: 44 statt 108 Dreiecke. Nur die Fase trägt Abnutzung, die Flächen bleiben eben. */
  brick(w: number, h: number, d: number, b: number) {
    b = Math.min(b, w * 0.3, h * 0.3, d * 0.3); const H = [w / 2, h / 2, d / 2], off = (w * 13.1 + h * 7.7 + d * 3.3) % 1, S = [-1, 1];
    const at = (k: number, s: number, t: number[]) => { const p = [0, 0, 0]; for (let i = 0; i < 3; i++) p[i] = i === k ? s * H[i] : t[i] * (H[i] - b); return p; }, nor = (k: number, s: number) => { const n = [0, 0, 0]; n[k] = s; return n; };
    for (let k = 0; k < 3; k++) for (const s of S) { const a = (k + 1) % 3, c = (k + 2) % 3, q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => { const t = [0, 0, 0]; t[a] = u; t[c] = v; return at(k, s, t); }), N = nor(k, s); this.facet(q, [N, N, N, N], a, c, off, 0); }
    for (let a = 0; a < 3; a++) { const k = (a + 1) % 3, c = (a + 2) % 3; for (const s of S) for (const t of S) { const P = (e: number, f: number) => { const q = [0, 0, 0]; q[a] = e; q[k] = s; q[c] = t; return at(f ? c : k, f ? t : s, q); }, N = nor(k, s), M = nor(c, t); this.facet([P(-1, 0), P(1, 0), P(1, 1), P(-1, 1)], [N, N, M, M], a, k, off, 0.9); } }
    for (const x of S) for (const y of S) for (const z of S) { const t = [x, y, z]; this.facet([at(0, x, t), at(1, y, t), at(2, z, t)], [nor(0, x), nor(1, y), nor(2, z)], 0, 1, off, 1); }
    return this;
  }
  /** Platte vor einer Wand: Vorderseite (+Z), Fase und Ränder, keine Rückseite. 18 Dreiecke. */
  plate(w: number, h: number, t: number, b: number) {
    b = Math.min(b, w * 0.3, h * 0.3, t * 0.6); const X = w / 2, Y = h / 2, Z = t / 2, off = (w * 13.1 + h * 7.7) % 1, c = [[-1, -1], [1, -1], [1, 1], [-1, 1]], F = [0, 0, 1];
    this.facet(c.map(([u, v]) => [u * (X - b), v * (Y - b), Z]), [F, F, F, F], 0, 1, off, 0);
    for (let i = 0; i < 4; i++) { const [u, v] = c[i], [p, q] = c[(i + 1) % 4], N = [(u + p) / 2, (v + q) / 2, 0], lo = [u * X, v * Y, Z - b], hi = [p * X, q * Y, Z - b]; this.facet([lo, hi, [p * (X - b), q * (Y - b), Z], [u * (X - b), v * (Y - b), Z]], [N, N, F, F], N[0] ? 1 : 0, 2, off, 0.9); this.facet([lo, hi, [p * X, q * Y, -Z], [u * X, v * Y, -Z]], [N, N, N, N], N[0] ? 1 : 0, 2, off, 0.25); }
    return this;
  }

  /** Quader mit verrundeten Kanten, `n` = 1 mit einfacher Fase. */
  box(w: number, h: number, d: number, b = 0.008, n = 2) {
    if (n <= 1) return this.brick(w, h, d, b);
    b = Math.min(b, w * 0.49, h * 0.49, d * 0.49);
    const H = [w / 2, h / 2, d / 2], off = (w * 13.1 + h * 7.7 + d * 3.3) % 1;
    const list = (hh: number) => {
      const l: number[] = [];
      for (let i = n; i >= 0; i--) l.push(-(hh - b) - b * Math.tan((Math.PI / 4) * (i / n)));
      for (let i = 0; i <= n; i++) l.push(hh - b + b * Math.tan((Math.PI / 4) * (i / n)));
      return l;
    };
    const faces: [number, number, number, number][] = [[0, 1, 2, 1], [1, 0, 2, -1], [1, 2, 0, 1], [2, 1, 0, -1], [2, 0, 1, 1], [0, 2, 1, -1]];
    for (const [a, c, k, s] of faces) {
      const la = list(H[a]), lc = list(H[c]), N = la.length - 1, base = this.nv;
      this.grow((N + 1) ** 2, N * N * 6);
      for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
        const p = [0, 0, 0], q = [0, 0, 0];
        p[a] = la[i]; p[c] = lc[j]; p[k] = s * H[k];
        q[a] = Math.min(H[a] - b, Math.max(b - H[a], p[a])); q[c] = Math.min(H[c] - b, Math.max(b - H[c], p[c])); q[k] = s * (H[k] - b);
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

  /** Extrudiertes Profil (Polygon in XY, Tiefe entlang +Z) mit Fase. */
  extrude(poly: P2[], z0: number, z1: number, b = 0.004, rad = 0.006) {
    let ar = 0;
    for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length]; ar += p[0] * q[1] - q[0] * p[1]; }
    const src = ar < 0 ? [...poly].reverse() : poly;
    // (corners without a radius stay single points: rounded by nothing each became four at one place, the triangulation gave up, and the piece had no
    //  front. Every honeycomb window of the prison moon was a ring round a hole, 2027-01-01)
    const s = rad > 1e-4 ? round2(src, rad, 3) : src.map(p => [...p] as P2), n = s.length;
    const nrm = s.map((_, i) => { const p = s[(i + n - 1) % n], q = s[(i + 1) % n], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1; return [dy / l, -dx / l]; });
    const rings: [number, number, number][] = [[z0, b, 0.8], [z0 + b * 0.3, b * 0.3, 1], [z0 + b, 0, 0.7], [z1 - b, 0, 0.7], [z1 - b * 0.3, b * 0.3, 1], [z1, b, 0.8]];
    const L = [0];
    for (let i = 1; i <= n; i++) L.push(L[i - 1] + Math.hypot(s[i % n][0] - s[i - 1][0], s[i % n][1] - s[i - 1][1]));
    this.grid(n, 5, (_u, _v, g, i, j) => {
      const k = i % n, [z, ins, e] = rings[j];
      g.x = s[k][0] - nrm[k][0] * ins; g.y = s[k][1] - nrm[k][1] * ins; g.z = z; g.s = L[i]; g.t = z; g.e = Math.max(this.edge, e);
    }, { wrap: true });
    const ct = s.map((p, i) => new THREE.Vector2(p[0] - nrm[i][0] * b, p[1] - nrm[i][1] * b));
    const tris = THREE.ShapeUtils.triangulateShape(ct, []);
    for (const [z, sg] of [[z0, -1], [z1, 1]] as const) {
      const base = this.nv;
      this.grow(n, tris.length * 3);
      ct.forEach((p) => this.put(p.x, p.y, z, 0, 0, sg, p.x, p.y, this.edge, this.cav, this.heat));
      for (const t of tris) if (sg > 0) this.tri(base + t[0], base + t[1], base + t[2]); else this.tri(base + t[0], base + t[2], base + t[1]);
    }
    return this;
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
    g.computeBoundingSphere();
    return g;
  }
}

/** Verrundet Profilkanten und markiert konvexe Kanten (Abnutzung) bzw. konkave (Schmutz). */
export function fillet(pts: P2[], r: number, n = 3): ProfPt[] {
  const o: ProfPt[] = [];
  pts.forEach((p, i) => {
    if (i === 0 || i === pts.length - 1) { o.push({ a: p[0], r: p[1] }); return; }
    const a = pts[i - 1], b = pts[i + 1];
    const d1 = [p[0] - a[0], p[1] - a[1]], d2 = [b[0] - p[0], b[1] - p[1]], l1 = Math.hypot(d1[0], d1[1]) || 1e-9, l2 = Math.hypot(d2[0], d2[1]) || 1e-9;
    const cr = (d1[0] * d2[1] - d1[1] * d2[0]) / (l1 * l2);
    if (Math.abs(cr) < 0.12) { o.push({ a: p[0], r: p[1] }); return; }
    const d = Math.min(r, l1 * 0.46, l2 * 0.46), e = cr < 0, g = Math.max(d * 2.4, 0.006);
    // Schutzpunkte begrenzen Abnutzung und Schmutz auf die unmittelbare Kante
    if (l1 > g * 2.2) o.push({ a: p[0] - (d1[0] / l1) * g, r: p[1] - (d1[1] / l1) * g });
    for (let k = 0; k <= n; k++) {
      const t = k / n, A = (1 - t) * (1 - t), B = 2 * t * (1 - t), C = t * t;
      o.push({
        a: A * (p[0] - (d1[0] / l1) * d) + B * p[0] + C * (p[0] + (d2[0] / l2) * d),
        r: Math.max(0, A * (p[1] - (d1[1] / l1) * d) + B * p[1] + C * (p[1] + (d2[1] / l2) * d)),
        e: e ? 0.9 : 0, c: e ? 0 : 0.8,
      });
    }
    if (l2 > g * 2.2) o.push({ a: p[0] + (d2[0] / l2) * g, r: p[1] + (d2[1] / l2) * g });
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
