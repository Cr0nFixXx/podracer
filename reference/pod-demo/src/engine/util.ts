/** Mathe-Helfer, Zufall und Rauschen für CPU-seitige Generierung. */
export const TAU = Math.PI * 2;
export const DEG = Math.PI / 180;
export const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/** Rahmenratenunabhängige Annäherung. */
export const damp = (a: number, b: number, k: number, dt: number) => lerp(a, b, 1 - Math.exp(-k * dt));

export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PERM = new Uint8Array(512);
{
  const r = rng(90817);
  const p = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) {
    const j = (r() * (i + 1)) | 0;
    [p[i], p[j]] = [p[j], p[i]];
  }
  for (let i = 0; i < 512; i++) PERM[i] = p[i & 255];
}
const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
const g2 = (h: number, x: number, y: number) => {
  switch (h & 7) {
    case 0: return x + y;
    case 1: return x - y;
    case 2: return -x + y;
    case 3: return -x - y;
    case 4: return 1.414 * x;
    case 5: return -1.414 * x;
    case 6: return 1.414 * y;
    default: return -1.414 * y;
  }
};
/** Perlin-Rauschen 2D, ca. [-1, 1]. */
export function noise2(x: number, y: number) {
  const X = Math.floor(x), Y = Math.floor(y);
  const fx = x - X, fy = y - Y, a = PERM[X & 255] + (Y & 255), b = PERM[(X + 1) & 255] + (Y & 255);
  const u = fade(fx), v = fade(fy);
  return lerp(
    lerp(g2(PERM[a & 511], fx, fy), g2(PERM[b & 511], fx - 1, fy), u),
    lerp(g2(PERM[(a + 1) & 511], fx, fy - 1), g2(PERM[(b + 1) & 511], fx - 1, fy - 1), u),
    v,
  );
}
export function fbm2(x: number, y: number, oct = 5, gain = 0.5, lac = 2.03) {
  let a = 1, s = 0, n = 0;
  for (let i = 0; i < oct; i++) {
    s += a * noise2(x, y);
    n += a;
    a *= gain;
    x = x * lac + 17.3;
    y = y * lac - 9.7;
  }
  return s / n;
}
export function ridged2(x: number, y: number, oct = 5) {
  let a = 1, s = 0, n = 0, w = 1;
  for (let i = 0; i < oct; i++) {
    const v = (1 - Math.abs(noise2(x, y))) ** 2 * w;
    s += v * a;
    n += a;
    w = clamp(v * 1.8);
    a *= 0.5;
    x = x * 2.07 + 31.1;
    y = y * 2.07 - 11.9;
  }
  return s / n;
}
