// ===== The open sea as a loop (plan step 2E, 2026-12-26) =====
// A sea is thousands of waves of every length, each running at its own speed. Their sum is worked out here once, with fast Fourier
// transforms, for three patches of different size, as 64 pictures that run into each other without a seam in space or time. While racing
// nothing is computed: the shader reads the pictures (ocean.ts). That costs no pass and no work of the processor per frame, which is what
// holds the game back (docs/verlauf), and WebGPU and WebGL2 show the same sea.
//
// The trick for sharp crests: water does not only go up and down, it also runs together under a crest. That sideways way is worked into the
// picture itself (`resample`), so that one height per point is enough – the wakes of the pods simply add to it.
//
// Pure numbers, no three.js: runs in the texture worker and in the node checks.
import { WIND_DIR } from './seaState';

export interface OceanBand { /** edge of the patch, m */ size: number; /** the loop, s */ period: number; /** wavelengths from … to, m */ from: number; to: number; /** mean height (root mean square), m */ rms: number; /** how far a crest pulls the water together */ choppy: number }
/** Sizes and loops without a common multiple: the sum never repeats while anybody looks. Each length of wave belongs to one patch only. */
export const BANDS: OceanBand[] = [
  { size: 211, period: 26, from: 9, to: 160, rms: 0.165, choppy: 1.25 },
  { size: 37.3, period: 11.3, from: 1.6, to: 9, rms: 0.058, choppy: 1 },
  { size: 6.9, period: 4.1, from: 0.2, to: 1.6, rms: 0.0095, choppy: 0.6 },
];
export const OCEAN_N = 128, OCEAN_FRAMES = 64;
/** the length of wave that carries most of the sea, m */
const PEAK = 44, G = 9.81;

/** `bytes`: RGBA per point – height, slope along x and z (128 = 0), foam – picture after picture, patch after patch. A byte step of 127 is
 *  `high[band]` metres or a slope of `steep[band]`. */
export interface OceanLoop { n: number; frames: number; bytes: Uint8Array; high: number[]; steep: number[]; /** mean square of the slope of each patch: what is lost where a pixel no longer shows its waves */ rough: number[] }

/** In place, length a power of two; `sign` +1 = the direction that turns waves into heights. */
function fft(re: Float64Array, im: Float64Array, o: number, step: number, n: number, sign: number, cos: Float64Array, sin: Float64Array) {
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { const p = o + i * step, q = o + j * step, a = re[p], c = im[p]; re[p] = re[q]; im[p] = im[q]; re[q] = a; im[q] = c; } }
  for (let len = 2; len <= n; len <<= 1) {
    const h = len >> 1, k = n / len;
    for (let i = 0; i < n; i += len) for (let j = 0; j < h; j++) {
      const wr = cos[j * k], wi = sign * sin[j * k], p = o + (i + j) * step, q = p + h * step, xr = re[q] * wr - im[q] * wi, xi = re[q] * wi + im[q] * wr;
      re[q] = re[p] - xr; im[q] = im[p] - xi; re[p] += xr; im[p] += xi;
    }
  }
}
export function fft2(re: Float64Array, im: Float64Array, n: number, sign = 1) {
  const cos = new Float64Array(n / 2), sin = new Float64Array(n / 2); for (let i = 0; i < n / 2; i++) { cos[i] = Math.cos(2 * Math.PI * i / n); sin[i] = Math.sin(2 * Math.PI * i / n); }
  for (let y = 0; y < n; y++) fft(re, im, y * n, 1, n, sign, cos, sin); for (let x = 0; x < n; x++) fft(re, im, x, n, n, sign, cos, sin);
}

const dice = (seed: number) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

/** Energy of the waves with wave vector (kx, kz): a sea the wind has raised (JONSWAP), most of it running with the wind, a little across. */
export function seaPower(kx: number, kz: number): number {
  const k = Math.hypot(kx, kz); if (k < 1e-9) return 0;
  const w = Math.sqrt(G * k), wp = Math.sqrt(G * 2 * Math.PI / PEAK), sg = w <= wp ? 0.07 : 0.09, peak = 3.3 ** Math.exp(-((w - wp) ** 2) / (2 * sg * sg * wp * wp));
  const along = Math.exp(-1.25 * (wp / w) ** 4) / w ** 5 * peak * 0.5 * Math.sqrt(G / k) / k, c = (kx * WIND_DIR[0] + kz * WIND_DIR[1]) / k;
  return along * ((c > 0 ? c * c : 0) + 0.1);
}

export function bakeOcean(n = OCEAN_N, frames = OCEAN_FRAMES, bands = BANDS, seed = 4711): OceanLoop {
  const nn = n * n, bytes = new Uint8Array(nn * 4 * frames * bands.length), high: number[] = [], steep: number[] = [], rough: number[] = [];
  bands.forEach((band, b) => {
    const rnd = dice(seed + b * 131), dk = 2 * Math.PI / band.size, h0r = new Float64Array(nn), h0i = new Float64Array(nn), om = new Float64Array(nn), kx = new Float64Array(nn), kz = new Float64Array(nn), step = 2 * Math.PI / band.period;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const p = j * n + i, x = (i < n / 2 ? i : i - n) * dk, z = (j < n / 2 ? j : j - n) * dk, k = Math.hypot(x, z), len = k > 0 ? 2 * Math.PI / k : 1e9; kx[p] = x; kz[p] = z;
      const u = Math.sqrt(-2 * Math.log(1 - rnd() * 0.999999)), v = rnd() * 2 * Math.PI; if (len > band.to || len <= band.from || i === n / 2 || j === n / 2) continue;
      const a = Math.sqrt(seaPower(x, z)) * dk; h0r[p] = a * u * Math.cos(v); h0i[p] = a * u * Math.sin(v);
      om[p] = Math.max(1, Math.round(Math.sqrt(G * k) / step)) * step; // (whole swings per loop: the last picture runs into the first)
    }
    const H = new Float64Array(nn), I = new Float64Array(nn), P = new Float64Array(nn), Q = new Float64Array(nn), cell = band.size / n, m = n - 1;
    const tall = new Float32Array(nn * frames), fold = new Float32Array(nn * frames); let scale = 0;
    /** heights and sideways way at time `t`: H = height, I = way along x, P = way along z */
    const waves = (t: number) => {
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const p = j * n + i, q = ((n - j) & m) * n + ((n - i) & m), c = Math.cos(om[p] * t), s = Math.sin(om[p] * t), k = Math.hypot(kx[p], kz[p]) || 1;
        // the wave and its mirror image run the same way together and give a real height
        const cq = Math.cos(om[q] * t), sq = Math.sin(om[q] * t), r = h0r[p] * c + h0i[p] * s + h0r[q] * cq + h0i[q] * sq, im = h0i[p] * c - h0r[p] * s - (h0i[q] * cq - h0r[q] * sq);
        const x = kx[p] / k, z = kz[p] / k; // way = −i · k/|k| · height; the one along x rides in the imaginary half: H + i·(−i x h) = h (1 + x)
        H[p] = r * (1 + x); I[p] = im * (1 + x); P[p] = im * z; Q[p] = -r * z;
      }
      fft2(H, I, n); fft2(P, Q, n);
    };
    const at = (f: Float64Array, x: number, z: number) => { const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = (j & m) * n, c = ((j + 1) & m) * n, e = i & m, g = (i + 1) & m; return (f[a + e] * (1 - u) + f[a + g] * u) * (1 - v) + (f[c + e] * (1 - u) + f[c + g] * u) * v; };
    for (let f = 0; f < frames; f++) {
      waves(f / frames * band.period);
      if (!scale) { let e = 0; for (let g = 0; g < 4; g++) { if (g) waves((f + g * frames / 4) / frames * band.period); for (let p = 0; p < nn; p++) e += H[p] * H[p]; } scale = band.rms / Math.sqrt(e / nn / 4); waves(0); }
      const s = scale, pull = band.choppy * s / cell;
      const J = Q; // (its content is not needed any more)
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const p = j * n + i, r = j * n + ((i + 1) & m), l = j * n + ((i - 1) & m), u = ((j + 1) & m) * n + i, d = ((j - 1) & m) * n + i;
        const xx = 1 + pull * (I[r] - I[l]) / 2, zz = 1 + pull * (P[u] - P[d]) / 2, xz = pull * (I[u] - I[d]) / 2; J[p] = xx * zz - xz * xz;
      }
      // which water stands over this point now? (it came from x, moved by `pull · way(x)`)
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let x = i, z = j; for (let k = 0; k < 4; k++) { const a = i - pull * at(I, x, z), c = j - pull * at(P, x, z); x = a; z = c; } const o = f * nn + j * n + i; tall[o] = at(H, x, z) * s; fold[o] = at(J, x, z); }
    }
    // foam: born where the surface folds most, gone after a twelfth of the loop; two rounds, so that the loop closes
    const foam = new Float32Array(nn * frames), keep = Math.exp(-12 / frames), sorted = Float32Array.from(fold.filter((_, i) => i % 7 === 0)).sort(), brk = sorted[Math.floor(sorted.length * 0.005)], calm = sorted[Math.floor(sorted.length * 0.045)];
    for (let round = 0; round < 2; round++) for (let f = 0; f < frames; f++) { const o = f * nn, w = ((f + frames - 1) % frames) * nn; for (let p = 0; p < nn; p++) foam[o + p] = Math.max(foam[w + p] * keep, Math.min(1, Math.max(0, (calm - fold[o + p]) / (calm - brk)))); }
    let top = 0, sum = 0; const sx = new Float32Array(nn * frames), sz = new Float32Array(nn * frames);
    for (let f = 0; f < frames; f++) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = f * nn, p = o + j * n + i; sx[p] = (tall[o + j * n + ((i + 1) & m)] - tall[o + j * n + ((i - 1) & m)]) / (2 * cell); sz[p] = (tall[o + ((j + 1) & m) * n + i] - tall[o + ((j - 1) & m) * n + i]) / (2 * cell); top = Math.max(top, Math.abs(tall[p])); sum += sx[p] * sx[p] + sz[p] * sz[p]; }
    const mean = sum / (nn * frames), most = Math.sqrt(mean / 2) * 4.2, byte = (v: number, r: number) => Math.max(1, Math.min(255, Math.round(128 + 127 * v / r))), base = b * frames * nn * 4;
    for (let p = 0; p < nn * frames; p++) { const o = base + p * 4; bytes[o] = byte(tall[p], top); bytes[o + 1] = byte(sx[p], most); bytes[o + 2] = byte(sz[p], most); bytes[o + 3] = Math.round(255 * foam[p]); }
    high.push(top); steep.push(most); rough.push(mean);
  });
  return { n, frames, bytes, high, steep, rough };
}
/** One block of bytes for the store of the browser and back. */
export function packOcean(o: OceanLoop): Uint8Array { const head = new Float32Array([o.n, o.frames, ...o.high, ...o.steep, ...o.rough]), out = new Uint8Array(64 + o.bytes.length); out.set(new Uint8Array(head.buffer), 0); out.set(o.bytes, 64); return out; }
export function unpackOcean(u: Uint8Array): OceanLoop | null { if (u.length < 64) return null; const h = new Float32Array(u.slice(0, 64).buffer), [n, frames] = h, k = BANDS.length; return n * n * 4 * frames * k === u.length - 64 ? { n, frames, bytes: u.slice(64), high: [...h.slice(2, 2 + k)], steep: [...h.slice(2 + k, 2 + 2 * k)], rough: [...h.slice(2 + 2 * k, 2 + 3 * k)] } : null; }
