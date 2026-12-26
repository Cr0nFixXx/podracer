// ===== Leaves, needles, fronds: one atlas per world, painted from formulas (plan step 2F) =====
// Every tile is a branch, a frond or one large leaf with its veins. Two textures: colour with outline, and relief (xy), how much light
// comes through (z) and gloss (w). No canvas: the same code runs in the page, in a worker and in the tests.
import * as THREE from 'three/webgpu';

/** `u` runs from the stalk to the tip, `v` across */
export type Tile = 'laub' | 'fein' | 'gross' | 'wedel' | 'nadel' | 'pinsel' | 'band' | 'efeu' | 'strang' | 'trocken';
export interface LeafAtlas { color: THREE.DataTexture; relief: THREE.DataTexture; bark: THREE.DataTexture; /** [u0, v0, width, height] of a tile */ rect: (t: Tile) => [number, number, number, number]; dispose(): void }

const rng = (a: number) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
function hsl(h: number, s: number, l: number, out: Float32Array) { // degrees, 0 … 1, 0 … 1 -> sRGB 0 … 1
  const k = (n: number) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l), f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  out[0] = f(0); out[1] = f(8); out[2] = f(4);
}

interface LeafLook { h: number; s: number; l: number; /** half width along the leaf, 0 … 1 -> 0 … 1 */ form: (t: number) => number; veins?: number; fold?: number; bow?: number; worn?: number; gloss?: number }
const LANCE = (t: number) => Math.pow(Math.sin(Math.PI * Math.pow(t, 0.78)), 0.85) * (1 - t * 0.12), OVAL = (t: number) => Math.pow(Math.sin(Math.PI * Math.pow(t, 0.66)), 0.7), STRAP = (t: number) => Math.min(1, t * 9) * Math.pow(1 - t, 0.42), IVY = (t: number) => (t < 0.32 ? 0.55 + 0.45 * Math.sin((t / 0.32) * Math.PI * 0.5) : 1 - Math.pow((t - 0.32) / 0.68, 0.8)) * (0.8 + 0.2 * Math.abs(Math.sin(t * 8.4)));

/** One tile while it is painted: colour, cover, relief, light through it. */
class Sheet {
  readonly c: Float32Array; readonly r: Float32Array; private readonly rgb = new Float32Array(3);
  /** degrees every leaf is turned round the colour circle */ shift = 0;
  constructor(readonly n: number) { this.c = new Float32Array(n * n * 4); this.r = new Float32Array(n * n * 4); for (let i = 0; i < n * n; i++) { this.r[i * 4] = this.r[i * 4 + 1] = 0.5; this.r[i * 4 + 3] = 0.6; } }
  private put(i: number, a: number, r: number, g: number, b: number, nx: number, ny: number, through: number, gloss: number) {
    const { c, r: e } = this, k = i * 4, keep = 1 - a; c[k] = c[k] * keep + r * a; c[k + 1] = c[k + 1] * keep + g * a; c[k + 2] = c[k + 2] * keep + b * a; c[k + 3] = c[k + 3] * keep + a;
    e[k] = e[k] * keep + (nx * 0.5 + 0.5) * a; e[k + 1] = e[k + 1] * keep + (ny * 0.5 + 0.5) * a; e[k + 2] = e[k + 2] * keep + through * a; e[k + 3] = e[k + 3] * keep + gloss * a;
  }
  /** a leaf from (x, y) at an angle, all in tile widths */
  leaf(x: number, y: number, ang: number, len: number, wid: number, o: LeafLook) {
    const n = this.n, cs = Math.cos(ang), sn = Math.sin(ang), bow = o.bow ?? 0, R = Math.abs(wid) + Math.abs(bow) * len, xs = [x, x + cs * len], ys = [y, y + sn * len], m = R + 2 / n;
    const i0 = Math.max(2, Math.floor((Math.min(...xs) - m) * n)), i1 = Math.min(n - 3, Math.ceil((Math.max(...xs) + m) * n)), j0 = Math.max(2, Math.floor((Math.min(...ys) - m) * n)), j1 = Math.min(n - 3, Math.ceil((Math.max(...ys) + m) * n));
    const veins = o.veins ?? 7, fold = o.fold ?? 0.55, worn = o.worn ?? 0, seed = x * 91.7 + y * 37.3 + ang;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const px = (i + 0.5) / n - x, py = (j + 0.5) / n - y, t = (px * cs + py * sn) / len; if (t <= 0 || t >= 1) continue;
      const d = -px * sn + py * cs - bow * len * t * t; if (d > wid + 0.004 || d < -wid - 0.004) continue; const half = wid * o.form(t); let cover = (half - Math.abs(d)) * n + 0.5; if (cover <= 0) continue;
      const q = d / (half + 1e-6), side = Math.abs(q), rib = Math.exp(-((d * n) ** 2) / (0.6 + 1.6 * (1 - t))), f = t * veins - side * 0.85, v0 = Math.abs(f - Math.floor(f) - 0.5) * 2, vein = Math.pow(1 - v0, 6) * (1 - side * 0.5) * 0.8;
      if (worn > 0) { const w = Math.sin(t * 23 + seed) * Math.sin(q * 5 + seed * 1.7) * 0.5 + Math.sin(t * 51 + seed * 3) * 0.25; if (side > 0.72 && w > 0.72 - worn) cover *= 0; }
      if (cover <= 0) continue; const a = clamp01(cover);
      const lit = o.l * (1.02 + 0.13 * q - 0.16 * (1 - t) + 0.1 * side) + rib * 0.1 - vein * 0.028, dry = worn * clamp01((side - 0.55) * 1.6 + (t - 0.75)) * 0.9;
      hsl(((o.h + this.shift - dry * 46 - rib * 8) % 360 + 360) % 360, o.s * (1 - rib * 0.3 - dry * 0.25), clamp01(lit + dry * 0.08), this.rgb);
      const slope = (q > 0 ? 1 : -1) * fold * (1 - side * 0.35) + (v0 - 0.5) * 0.22, run = (t - 0.4) * 0.45, nx = run * cs - slope * sn, ny = run * sn + slope * cs;
      this.put(j * n + i, a, this.rgb[0], this.rgb[1], this.rgb[2], nx, ny, clamp01(1 - rib * 0.65 - vein * 0.3 - dry * 0.3), (o.gloss ?? 0.55) + side * 0.08);
    }
  }
  /** a stalk or a needle: a line that runs thin */
  line(x0: number, y0: number, x1: number, y1: number, w0: number, w1: number, h: number, s: number, l: number, through = 0.08) {
    const n = this.n, dx = x1 - x0, dy = y1 - y0, L2 = dx * dx + dy * dy || 1e-9, L = Math.sqrt(L2), m = Math.max(w0, w1) + 1.5 / n; hsl(h, s, l, this.rgb); const [r, g, b] = this.rgb;
    const i0 = Math.max(2, Math.floor((Math.min(x0, x1) - m) * n)), i1 = Math.min(n - 3, Math.ceil((Math.max(x0, x1) + m) * n)), j0 = Math.max(2, Math.floor((Math.min(y0, y1) - m) * n)), j1 = Math.min(n - 3, Math.ceil((Math.max(y0, y1) + m) * n));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const px = (i + 0.5) / n - x0, py = (j + 0.5) / n - y0, d = (py * dx - px * dy) / L; if (d > m || d < -m) continue; const t = clamp01((px * dx + py * dy) / L2), e = Math.hypot(px - dx * t, py - dy * t), w = Math.max(0.55 / n, w0 + (w1 - w0) * t), a = clamp01((w - e) * n + 0.5); if (a <= 0) continue;
      const q = Math.max(-1, Math.min(1, d / w)), k = 0.86 + 0.24 * q; this.put(j * n + i, a, r * k, g * k, b * k, (-dy / L) * q * 0.7, (dx / L) * q * 0.7, through, 0.7);
    }
  }
}

type Rand = () => number;
/** a twig with leaves to the left and right, straight along `u` */
function sprig(s: Sheet, r: Rand, o: { twigs: number; per: number; len: number; wid: number; h: [number, number]; s: number; l: [number, number]; form: (t: number) => number; spread: number; veins?: number; wood?: number }) {
  const look = (): LeafLook => ({ h: o.h[0] + r() * (o.h[1] - o.h[0]), s: o.s * (0.85 + r() * 0.3), l: o.l[0] + r() * (o.l[1] - o.l[0]), form: o.form, veins: o.veins ?? 7, bow: (r() - 0.5) * 0.24, fold: 0.4 + r() * 0.35, worn: r() < 0.2 ? 0.12 + r() * 0.25 : 0 });
  const twig = (x: number, y: number, a: number, L: number, n: number, k: number) => {
    const bow = (r() - 0.5) * 0.3, px = (t: number) => x + Math.cos(a + bow * t) * L * t, py = (t: number) => y + Math.sin(a + bow * t) * L * t; for (let i = 0; i < 6; i++) s.line(px(i / 6), py(i / 6), px((i + 1) / 6), py((i + 1) / 6), 0.0075 * k * (1 - i / 8), 0.0075 * k * (1 - (i + 1) / 8), 28, 0.3, o.wood ?? 0.2);
    for (let i = n; i >= 1; i--) { const t = 0.12 + 0.88 * (i / n), sd = i % 2 ? 1 : -1, g = (0.72 + 0.4 * r()) * (1 - 0.3 * t); s.leaf(px(t), py(t), a + sd * (o.spread + (r() - 0.5) * 0.5) * (1.15 - t * 0.5), o.len * g * k, o.wid * g * k, look()); }
    s.leaf(px(1), py(1), a + bow, o.len * 0.9 * k, o.wid * 0.85 * k, look());
  };
  for (let i = o.twigs; i >= 1; i--) { const t = i / (o.twigs + 1), sd = i % 2 ? 1 : -1; twig(0.04 + t * 0.6, 0.5 + (r() - 0.5) * 0.03, sd * (0.5 + r() * 0.45), 0.36 * (1.05 - t * 0.45), Math.ceil(o.per * 0.7), 0.92); }
  twig(0.02, 0.5, (r() - 0.5) * 0.1, 0.74, o.per, 1);
}

const PAINT: Record<Tile, (s: Sheet, r: Rand) => void> = {
  laub: (s, r) => sprig(s, r, { twigs: 4, per: 8, len: 0.25, wid: 0.062, h: [88, 122], s: 0.5, l: [0.2, 0.36], form: LANCE, spread: 0.95 }),
  fein: (s, r) => sprig(s, r, { twigs: 8, per: 15, len: 0.115, wid: 0.032, h: [82, 116], s: 0.42, l: [0.22, 0.4], form: OVAL, spread: 1.05, veins: 4 }),
  gross: (s, r) => { // one paddle leaf, torn along its side veins as big leaves are
    s.leaf(0.02, 0.5, 0, 0.96, 0.43, { h: 104, s: 0.52, l: 0.3, form: t => OVAL(t) * (1 - 0.1 * Math.abs(Math.sin(t * 31)) * (t > 0.25 ? 1 : 0)), veins: 17, fold: 0.38, worn: 0.24, gloss: 0.38 });
    for (let i = 0; i < 7; i++) { const t = 0.3 + r() * 0.62, sd = r() < 0.5 ? 1 : -1, w = 0.4 * OVAL(t); for (let k = 0; k < 40; k++) { const q = 0.45 + (k / 40) * 0.6, x = 0.02 + 0.96 * (t + q * 0.05), y = 0.5 + sd * w * q, n = s.n, i0 = Math.floor(x * n), j0 = Math.floor(y * n), g = Math.ceil(n * 0.007 * (q - 0.35)); for (let b = -g; b <= g; b++) { const k4 = ((j0) * n + i0 + b) * 4; if (k4 >= 0 && k4 < s.c.length) s.c[k4 + 3] = 0; } } }
    s.line(0, 0.5, 0.94, 0.5, 0.011, 0.002, 78, 0.38, 0.42, 0.3);
  },
  wedel: (s, r) => { // a frond: a rib with side leaves that are divided themselves
    s.line(0, 0.5, 0.97, 0.5, 0.009, 0.002, 48, 0.42, 0.22);
    const m = 27; for (let i = m - 1; i >= 0; i--) for (const sd of [-1, 1]) {
      const t = 0.05 + 0.93 * (i / m), L = 0.46 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.16 + t * 0.86)), 0.8) * (0.93 + r() * 0.14), a = sd * (1.28 - t * 0.5), x = 0.97 * t, bow = -sd * 0.12, h = 92 + r() * 16, l = 0.24 + r() * 0.08, k = 9;
      void k; s.leaf(x, 0.5, a, L, 0.0215, { h, s: 0.5, l, form: u => Math.pow(1 - u, 0.75) * Math.min(1, u * 14 + 0.45) * (0.62 + 0.38 * Math.abs(Math.sin(u * L * 62))), veins: Math.max(3, Math.round(L * 26)), fold: 0.34, bow });
    }
  },
  nadel: (s, r) => { // branch of a fir: pinnate, needles in two dense rows
    const twig = (x: number, y: number, a: number, L: number, w: number) => { const n = Math.floor(L * 150); for (let i = 0; i < n; i++) { const t = i / n, px = x + Math.cos(a) * L * t, py = y + Math.sin(a) * L * t, k = w * (1 - t * 0.5) * (0.75 + r() * 0.45); for (const sd of [-1, 1]) { const b = a + sd * (0.8 + r() * 0.45); s.line(px, py, px + Math.cos(b) * k, py + Math.sin(b) * k, 0.0034, 0.0012, 118 + r() * 34, 0.3 + r() * 0.14, 0.13 + r() * 0.14, 0.42); } } s.line(x, y, x + Math.cos(a) * L, y + Math.sin(a) * L, 0.0048, 0.002, 26, 0.28, 0.17); };
    const m = 13; for (let k = 0; k < m; k++) for (const sd of [-1, 1]) { const t = (k + 0.4 + r() * 0.3) / m; twig(0.03 + t * 0.88, 0.5, sd * (0.72 + r() * 0.26), (0.42 - 0.31 * t) * (0.82 + r() * 0.3), 0.046 - 0.012 * t); }
    twig(0.01, 0.5, 0, 0.94, 0.048);
  },
  pinsel: (s, r) => { // a tuft of long needles seen from the side, as a dwarf pine carries them
    for (let k = 0; k < 7; k++) { const x = 0.08 + k * 0.105, y = 0.5 + (r() - 0.5) * 0.24 * Math.min(1, k / 2), c = 58; s.line(0.02, 0.5, x, y, 0.011, 0.006, 24, 0.3, 0.17); for (let i = 0; i < c; i++) { const a = (i / c) * Math.PI * 2 + r() * 0.2, L = (0.15 + r() * 0.09) * (0.75 + 0.35 * Math.cos(a)); s.line(x, y, x + Math.cos(a) * L * 1.15, y + Math.sin(a) * L, 0.0031, 0.001, 96 + r() * 34, 0.3 + r() * 0.16, 0.15 + r() * 0.17, 0.5); } }
  },
  band: (s, r) => { for (let k = 0; k < 3; k++) s.leaf(0.01, 0.5 + (k - 1) * 0.3, (r() - 0.5) * 0.05, 0.96 - r() * 0.12, 0.115, { h: 86 + r() * 22, s: 0.34 + r() * 0.12, l: 0.32 + r() * 0.08, form: STRAP, veins: 2, fold: 0.62, gloss: 0.42, worn: 0.1 }); },
  efeu: (s, r) => { // climbing leaves that overlap like tiles, all facing out
    for (let k = 0; k < 5; k++) { let x = 0.02 + r() * 0.1, y = 0.12 + k * 0.19; for (let i = 0; i < 7; i++) { const nx = x + 0.13, ny = Math.min(0.95, Math.max(0.05, y + (r() - 0.5) * 0.12)); s.line(x, y, nx, ny, 0.007, 0.005, 24, 0.3, 0.19); x = nx; y = ny; } }
    const spots: [number, number][] = []; for (let i = 0; i < 260 && spots.length < 46; i++) { const x = 0.06 + r() * 0.86, y = 0.08 + r() * 0.84; if (spots.every(p => Math.hypot(p[0] - x, p[1] - y) > 0.085)) spots.push([x, y]); }
    spots.sort((a, b) => b[0] - a[0]); for (const [x, y] of spots) { const L = 0.13 + r() * 0.075; s.leaf(x, y, (r() - 0.5) * 1.5, L, L * 0.52, { h: 96 + r() * 30, s: 0.4 + r() * 0.16, l: 0.17 + r() * 0.2, form: IVY, veins: 4, fold: 0.35, gloss: 0.36, worn: r() < 0.15 ? 0.2 : 0 }); }
  },
  strang: (s, r) => { // hanging strands with small leaves
    for (let k = 0; k < 5; k++) { let x = 0.0, y = 0.1 + k * 0.2 + (r() - 0.5) * 0.06; const end = 0.7 + r() * 0.29; while (x < end) { const nx = x + 0.045, ny = y + (r() - 0.5) * 0.02; s.line(x, y, nx, ny, 0.0052, 0.0045, 40, 0.28, 0.2); const g = 0.075 * (1.1 - x * 0.45); for (const sd of [-1, 1]) if (r() < 0.86) s.leaf(nx, ny, sd * (0.5 + r() * 0.5), g * (0.8 + r() * 0.5), g * 0.24, { h: 72 + r() * 30, s: 0.36 + r() * 0.14, l: 0.26 + r() * 0.14, form: LANCE, veins: 2 }); x = nx; y = ny; } }
  },
  trocken: (s, r) => { // bare thorny twigs with a few small grey leaves
    const go = (x: number, y: number, a: number, L: number, w: number, d: number) => { const n = 5; let px = x, py = y, b = a; for (let i = 0; i < n; i++) { b += (r() - 0.5) * 0.5; const qx = px + (Math.cos(b) * L) / n, qy = py + (Math.sin(b) * L) / n; s.line(px, py, qx, qy, w * (1 - i / (n + 2)), w * (1 - (i + 1) / (n + 2)), 30, 0.22, 0.27 + r() * 0.06); if (d > 0 && r() < 0.85) go(qx, qy, b + (r() < 0.5 ? 1 : -1) * (0.5 + r() * 0.6), L * (0.42 + r() * 0.2), w * 0.55, d - 1); if (d < 2) for (let k = 0; k < 2; k++) { const e = b + (r() < 0.5 ? 1 : -1) * (0.9 + r() * 0.5); if (r() < 0.5) s.line(qx, qy, qx + Math.cos(e) * 0.035, qy + Math.sin(e) * 0.035, 0.0032, 0.0008, 36, 0.24, 0.42); else s.leaf(qx, qy, e, 0.05 + r() * 0.035, 0.015, { h: 62 + r() * 26, s: 0.2 + r() * 0.12, l: 0.36 + r() * 0.12, form: OVAL, veins: 2 }); } px = qx; py = qy; } };
    for (let k = 0; k < 3; k++) go(0.02, 0.5, (k - 1) * 0.42 + (r() - 0.5) * 0.2, 0.86, 0.011, 2);
  },
};

/** colour or relief as a chain of mips: what lies outside a leaf takes the colour beside it, and a leaf keeps its area when it gets small */
function chain(c: Float32Array, cover: Float32Array | null, W: number, H: number, tile: number, levels: number) {
  const out: { data: Uint8Array; width: number; height: number }[] = [], store: Float32Array[] = []; let w = W, h = H, cur = new Float32Array(W * H * 5);
  for (let i = 0; i < W * H; i++) { const a = cover ? cover[i] : c[i * 4 + 3]; cur[i * 5] = c[i * 4] * a; cur[i * 5 + 1] = c[i * 4 + 1] * a; cur[i * 5 + 2] = c[i * 4 + 2] * a; cur[i * 5 + 3] = c[i * 4 + 3] * (cover ? a : 1); cur[i * 5 + 4] = a; }
  store.push(cur);
  while (w > 1 && h > 1) { const w2 = w >> 1, h2 = h >> 1, next = new Float32Array(w2 * h2 * 5); for (let y = 0; y < h2; y++) for (let x = 0; x < w2; x++) for (let k = 0; k < 5; k++) next[(y * w2 + x) * 5 + k] = 0.25 * (cur[(y * 2 * w + x * 2) * 5 + k] + cur[(y * 2 * w + x * 2 + 1) * 5 + k] + cur[((y * 2 + 1) * w + x * 2) * 5 + k] + cur[((y * 2 + 1) * w + x * 2 + 1) * 5 + k]); store.push(next); cur = next; w = w2; h = h2; }
  // from small to large: a texel that is not covered in full borrows the rest from the level above it
  const full: Float32Array[] = []; let coarse: Float32Array | null = null, cw = 0, ch = 0;
  for (let l = store.length - 1; l >= 0; l--) {
    const s = store[l], lw = W >> l, lh = H >> l, f = new Float32Array(lw * lh * 4);
    for (let y = 0; y < lh; y++) for (let x = 0; x < lw; x++) { const i = y * lw + x, a = Math.min(1, s[i * 5 + 4]), b: number = coarse ? (Math.min(ch - 1, y >> 1) * cw + Math.min(cw - 1, x >> 1)) * 4 : -1; /* (three rows of tiles: a side of 3 halves to 1) */ for (let k = 0; k < 4; k++) f[i * 4 + k] = s[i * 5 + k] + (1 - a) * (b < 0 ? 0.5 : coarse![b + k]); }
    full[l] = f; coarse = f; cw = lw; ch = lh;
  }
  const tx = W / tile, ty = H / tile, want = new Float32Array(tx * ty);
  for (let l = 0; l < levels; l++) {
    const lw = W >> l, lh = H >> l, d = new Uint8Array(lw * lh * 4), t = tile >> l, s = store[l], f = full[l];
    for (let i = 0; i < lw * lh; i++) for (let k = 0; k < 4; k++) d[i * 4 + k] = 255 * clamp01(f[i * 4 + k]);
    if (!cover) for (let q = 0; q < tx * ty; q++) {
      const x0 = (q % tx) * t, y0 = Math.floor(q / tx) * t, bins = new Uint32Array(257), all = t * t; for (let y = 0; y < t; y++) for (let x = 0; x < t; x++) bins[Math.round(256 * clamp01(s[((y0 + y) * lw + x0 + x) * 5 + 4]))]++;
      let k = 1, n = 0; if (l === 0) { for (let b = 129; b < 257; b++) n += bins[b]; want[q] = n / all; } else { let b = 256; for (; b > 15 && (n += bins[b]) < want[q] * all; b--); k = 128 / Math.max(15, b); }
      for (let y = 0; y < t; y++) for (let x = 0; x < t; x++) { const i = (y0 + y) * lw + x0 + x; d[i * 4 + 3] = 255 * clamp01(s[i * 5 + 4] * k); }
    }
    out.push({ data: d, width: lw, height: lh });
  }
  return out;
}

const finish = (levels: { data: Uint8Array; width: number; height: number }[], srgb: boolean, name: string) => {
  const t = new THREE.DataTexture(levels[0].data as Uint8Array<ArrayBuffer>, levels[0].width, levels[0].height, THREE.RGBAFormat); t.mipmaps = levels as unknown as typeof t.mipmaps; t.name = name; t.generateMipmaps = false; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.anisotropy = 4; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.needsUpdate = true; return t;
};

/** `size` = texels of a tile */
export function leafAtlas(tiles: Tile[], size: number, seed: number, shift = 0): LeafAtlas {
  const cols = tiles.length > 4 ? 4 : Math.max(1, tiles.length > 2 ? 4 : tiles.length), rows = Math.max(1, Math.ceil(tiles.length / cols)), W = cols * size, H = rows * size, c = new Float32Array(W * H * 4), e = new Float32Array(W * H * 4), a = new Float32Array(W * H);
  tiles.forEach((t, k) => {
    const s = new Sheet(size); s.shift = shift; PAINT[t](s, rng(seed + k * 977 + t.length * 31)); const x0 = (k % cols) * size, y0 = Math.floor(k / cols) * size;
    for (let y = 0; y < size; y++) { const i = ((y0 + y) * W + x0) * 4, j = y * size * 4; for (let x = 0; x < size; x++) { const p = i + x * 4, q = j + x * 4, w = s.c[q + 3]; for (let n = 0; n < 3; n++) c[p + n] = w > 0 ? s.c[q + n] / w : 0; c[p + 3] = w; for (let n = 0; n < 4; n++) e[p + n] = w > 0.01 ? (s.r[q + n] - (1 - w) * [0.5, 0.5, 0, 0.6][n]) / w : [0.5, 0.5, 0.5, 0.6][n]; a[p >> 2] = w; } }
  });
  const levels = Math.max(1, Math.log2(size) - 2), color = finish(chain(c, null, W, H, size, levels), true, 'Blattatlas'), relief = finish(chain(e, a, W, H, size, levels), false, 'Blattatlas Relief'), bark = barkTexture(seed);
  return { color, relief, bark, rect: t => { const k = tiles.indexOf(t); if (k < 0) throw new Error(`Blattkachel fehlt: ${t}`); return [(k % cols) / cols, Math.floor(k / cols) / rows, 1 / cols, 1 / rows]; }, dispose: () => { color.dispose(); relief.dispose(); bark.dispose(); } };
}

/** Bark, tileable, 1 x 1 m: r brightness, g b relief, a depth of the furrow. Long plates that split and join. */
export function barkTexture(seed: number, n = 256): THREE.DataTexture {
  const h = new Float32Array(n * n), r = rng(seed ^ 0x51f), P = 8, grid = (gx: number, gy: number) => { const g = new Float32Array(gx * gy); for (let i = 0; i < g.length; i++) g[i] = r(); return (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), q = (p: number, o: number) => g[(((o % gy) + gy) % gy) * gx + (((p % gx) + gx) % gx)]; return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; }; };
  const wander = grid(5, 7), big = grid(P, 3), mid = grid(19, 6), fine = grid(43, 16), dust = grid(64, 64), ridge = (k: number) => 1 - Math.abs(k * 2 - 1);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = x / n, v = y / n, w = wander(u * 5, v * 7) - 0.5, a = Math.pow(ridge(big(u * P + w * 0.55, v * 3)), 5), b = Math.pow(ridge(mid(u * 19 + w * 0.9, v * 6)), 4), c = Math.pow(ridge(wander(v * 5 + w * 0.4, u * 7 + 2.3)), 14);
    h[y * n + x] = clamp01(1 - a * 0.85 - b * 0.5 - c * 0.3 - (1 - fine(u * 43, v * 16)) * 0.2 + (dust(u * 64, v * 64) - 0.5) * 0.14);
  }
  const d = new Uint8Array(n * n * 4), at = (x: number, y: number) => h[((y + n) % n) * n + ((x + n) % n)];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4, v = at(x, y); d[i] = 255 * clamp01(0.24 + v * 0.62 + (dust(x / 4, y / 4) - 0.5) * 0.1); d[i + 1] = 127.5 + 127.5 * Math.max(-1, Math.min(1, (at(x - 1, y) - at(x + 1, y)) * 2.1)); d[i + 2] = 127.5 + 127.5 * Math.max(-1, Math.min(1, (at(x, y - 1) - at(x, y + 1)) * 2.1)); d[i + 3] = 255 * v; }
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); t.name = 'Borke'; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
}
