// ===== Pure procedural texture synthesis (no three.js, no DOM) – runs on the main thread or inside a Web Worker (texWorker.ts) =====
import type { TexKind } from './data';

// ---------- tileable noise ----------
export class TileNoise {
  perm = new Uint8Array(512);
  vals = new Float32Array(256);
  constructor(seed: number) {
    let s = seed >>> 0;
    const r = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    const p = Array.from({ length: 256 }, (_, i) => i);
    for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
    for (let i = 0; i < 512; i++) this.perm[i] = p[i & 255];
    for (let i = 0; i < 256; i++) this.vals[i] = r();
  }
  h(ix: number, iy: number) { return this.vals[this.perm[(this.perm[ix & 255] + (iy & 255)) & 511]]; }
  noise(x: number, y: number, period: number) {
    const ix = Math.floor(x), iy = Math.floor(y); const fx = x - ix, fy = y - iy;
    const pow2 = (period & (period - 1)) === 0, m = period - 1;
    const x0 = pow2 ? ix & m : ((ix % period) + period) % period;
    const y0 = pow2 ? iy & m : ((iy % period) + period) % period;
    const x1 = pow2 ? (x0 + 1) & m : (x0 + 1) % period;
    const y1 = pow2 ? (y0 + 1) & m : (y0 + 1) % period;
    const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
    const perm = this.perm, vals = this.vals;
    const px0 = perm[x0 & 255], px1 = perm[x1 & 255], my0 = y0 & 255, my1 = y1 & 255;
    const a = vals[perm[px0 + my0]], b = vals[perm[px1 + my0]], c = vals[perm[px0 + my1]], d = vals[perm[px1 + my1]];
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  }
  // anisotropic tileable noise: px, py periods (integers)
  noise2(u: number, v: number, px: number, py: number) {
    const x = u * px, y = v * py;
    const ix = Math.floor(x), iy = Math.floor(y); const fx = x - ix, fy = y - iy;
    const x0 = (px & (px - 1)) === 0 ? ix & (px - 1) : ((ix % px) + px) % px;
    const y0 = (py & (py - 1)) === 0 ? iy & (py - 1) : ((iy % py) + py) % py;
    const x1 = x0 + 1 === px ? 0 : x0 + 1, y1 = y0 + 1 === py ? 0 : y0 + 1;
    const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
    const perm = this.perm, vals = this.vals;
    const px0 = perm[x0 & 255], px1 = perm[x1 & 255], my0 = y0 & 255, my1 = y1 & 255;
    const a = vals[perm[px0 + my0]], b = vals[perm[px1 + my0]], c = vals[perm[px0 + my1]], d = vals[perm[px1 + my1]];
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  }
  fbm(u: number, v: number, base: number, oct: number, gain = 0.5) {
    let sum = 0, amp = 1, norm = 0, p = base;
    for (let o = 0; o < oct; o++) { sum += this.noise(u * p, v * p, p) * amp; norm += amp; amp *= gain; p <<= 1; }
    return sum / norm;
  }
  ridged(u: number, v: number, base: number, oct: number) {
    let sum = 0, amp = 1, norm = 0, p = base;
    for (let o = 0; o < oct; o++) { const n = 1 - Math.abs(this.noise(u * p, v * p, p) * 2 - 1); sum += n * n * amp; norm += amp; amp *= 0.5; p <<= 1; }
    return sum / norm;
  }
  // fast tileable worley using squared distances (1 sqrt instead of 9 Math.hypot!): out = [F1, F2, cellRand, cellRand2]
  worley(u: number, v: number, cells: number, out: number[]) {
    const x = u * cells, y = v * cells; const ix = Math.floor(x), iy = Math.floor(y);
    const perm = this.perm, vals = this.vals;
    let d1 = 9, d2 = 9, bx = 0, by = 0;
    for (let j = -1; j <= 1; j++) {
      const cy = iy + j; const wy = cy < 0 ? cy + cells : cy >= cells ? cy - cells : cy;
      const my = wy & 255, my2 = (wy + 31) & 255;
      for (let i = -1; i <= 1; i++) {
        const cx = ix + i; const wx = cx < 0 ? cx + cells : cx >= cells ? cx - cells : cx;
        const dx = cx + vals[perm[perm[wx & 255] + my]] - x;
        const dy = cy + vals[perm[perm[(wx + 97) & 255] + my2]] - y;
        const d = dx * dx + dy * dy;
        if (d < d1) { d2 = d1; d1 = d; bx = wx; by = wy; } else if (d < d2) d2 = d;
      }
    }
    out[0] = Math.sqrt(d1); out[1] = Math.sqrt(d2);
    out[2] = vals[perm[perm[(bx + 13) & 255] + ((by + 71) & 255)]];
    out[3] = vals[perm[perm[(bx + 191) & 255] + ((by + 7) & 255)]];
  }
}

/** '#rrggbb' → linear RGB, same result as the colour-managed three.js Color constructor, but dependency-free so it runs in a worker */
const s2l = (v: number) => v < 0.04045 ? v * 0.0773993808 : Math.pow(v * 0.9478672986 + 0.0521327014, 2.4);
export const hexToRgb = (h: string) => { const n = parseInt(h.slice(1), 16); return [s2l((n >> 16 & 255) / 255), s2l((n >> 8 & 255) / 255), s2l((n & 255) / 255)]; };
export function ramp(cols: number[][], t: number, out: number[]) {
  t = Math.max(0, Math.min(0.9999, t)) * (cols.length - 1);
  const i = Math.floor(t), f = t - i; const a = cols[i], b = cols[i + 1];
  out[0] = a[0] + (b[0] - a[0]) * f; out[1] = a[1] + (b[1] - a[1]) * f; out[2] = a[2] + (b[2] - a[2]) * f;
}
export const sstep = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
/** Asymmetric wind-ripple waveform in [0,1]: long windward slope (0..0.76), steep leeward slipface (0.76..1) */
export function aeolianWave(phase: number) {
  const f = phase - Math.floor(phase);
  return f < 0.76 ? sstep(0, 0.76, f) : 1 - sstep(0.76, 1, f);
}

// separable wrap-around box blur
export function blur(src: Float32Array, size: number, r: number) {
  const tmp = new Float32Array(src.length), out = new Float32Array(src.length);
  const inv = 1 / (2 * r + 1);
  for (let y = 0; y < size; y++) {
    let acc = 0; const row = y * size;
    for (let k = -r; k <= r; k++) acc += src[row + ((k + size) % size)];
    for (let x = 0; x < size; x++) { tmp[row + x] = acc * inv; acc += src[row + ((x + r + 1) % size)] - src[row + ((x - r + size) % size)]; }
  }
  for (let x = 0; x < size; x++) {
    let acc = 0;
    for (let k = -r; k <= r; k++) acc += tmp[((k + size) % size) * size + x];
    for (let y = 0; y < size; y++) { out[y * size + x] = acc * inv; acc += tmp[((y + r + 1) % size) * size + x] - tmp[((y - r + size) % size) * size + x]; }
  }
  return out;
}


/** The strip along the rim of a built road is worn away to a different depth every few metres (plan step 2C): it used to end in a ruler line.
 *  On top of that every stone of it (64 per tile, see `ridge`) is worn or broken to a length of its own. */
export const frayed = (N: TileNoise, u: number, v: number) => Math.max(0.2, 2.5 * N.fbm(u < 0.5 ? 0.15 : 0.85, v, 14, 3) - 0.35 + 0.95 * (N.noise2(u < 0.5 ? 0.3 : 0.7, Math.floor(v * 64) / 64, 8, 64) - 0.5)); // (no upper bound: a plateau would be a ruler line again)

export interface TexBytes { map: Uint8Array; nrm: Uint8Array; rh: Uint8Array; em?: Uint8Array }

/** RGBA byte maps of one texture set: map (sRGB albedo + height), nrm (normal + roughness), rh (height/roughness/cavity), em (emissive). */
export function computeTexture(kind: TexKind, palette: string[], size: number, seed: number, emissiveColor?: string, natural = false): TexBytes {
  const N = new TileNoise(seed);
  const cols = palette.map(hexToRgb);
  const H = new Float32Array(size * size);
  const R = new Float32Array(size * size);
  const C = new Float32Array(size * size * 3);
  const hasE = !!emissiveColor || kind === 'basalt' || kind === 'lavaRoad' || kind === 'cityRoad' || kind === 'crystal' || kind === 'oovoRoad' || kind === 'oovoWall';
  const E = hasE ? new Float32Array(size * size) : null;
  const w: number[] = [0, 0, 0, 0], w2: number[] = [0, 0, 0, 0], w3: number[] = [0, 0, 0, 0]; const col = [0, 0, 0];
  const isRoad = kind === 'road' || kind === 'mud' || kind === 'lavaRoad' || kind === 'ice' || kind === 'cityRoad' || kind === 'ponton' || kind === 'oovoRoad';
  const gPer = Math.max(32, size >> 1), fPer = Math.max(16, size >> 2);
  // Longitudinal bays of unequal width. Each has its own integer number of
  // plates and offset so the material wraps without shared transverse seams.
  const industrial = kind === 'cityRoad' || kind === 'metal';
  const bays = industrial ? Array.from({ length: size }, (_, x) => {
    const u = x / size, at = u*7 + 0.16*Math.sin(u*Math.PI*6) + 0.071*Math.sin(u*Math.PI*10);
    const col = Math.floor(at);
    return { col, across: at - col, count: 2 + Math.floor(4*N.h(col, 21)), start: N.h(col, 38) };
  }) : [];
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size; const i = y * size + x;
      let h = 0, r = 0.8, t = 0, e = 0; let direct: number[] | null = null;
      const grain = N.noise(u * gPer, v * gPer, gPer);
      const fine = N.noise(u * fPer, v * fPer, fPer);
      switch (kind) {
        case 'sand': {
          // Asymmetric aeolian ripples + secondary megaripple trains + wind-sorted dark grit troughs + quartz glints
          const f = N.fbm(u, v, 4, 6);
          const warp = N.fbm(u, v, 3, 4) * 3.8;
          const ripBig = aeolianWave(u * 24 + v * 5 + warp);
          const ripFine = aeolianWave(u * 76 + v * 14 + warp * 2.1 + N.fbm(u, v, 12, 2) * 1.8);
          const cross = aeolianWave(v * 38 - u * 8 + warp * 1.2) * (1 - ripBig) * 0.45; // trough cross-ripples
          N.worley(u, v, 56, w);
          const peb = (1 - sstep(0.06, 0.24, w[0])) * (w[2] > 0.8 ? 1 : 0);
          const damp = sstep(0.56, 0.72, N.fbm(u + 0.2, v, 2, 4));
          h = f * 0.42 + ripBig * 0.3 + ripFine * 0.1 + cross * 0.08 + peb * 0.34 + grain * 0.05;
          // Crest is sun-bleached coarse quartz; trough holds darker heavier mineral sand (no 1-texel roughness spikes)
          t = f * 0.62 + ripBig * 0.26 + ripFine * 0.08 + grain * 0.1 - damp * 0.24 - peb * 0.24;
          r = 0.93 - ripBig * 0.05 - grain * 0.08 - damp * 0.14;
          break;
        }
        case 'rock': case 'basalt': {
          if (kind === 'basalt') {
            // Hexagonal-like columnar basalt + ropy pahoehoe skin + vesicular gas pores + glowing magma joints
            // Session 11: domain-warped cooling cells (no regular honeycomb) – joints glow only where the crust is thin
            const bwx = (N.fbm(u + 0.31, v + 0.17, 4, 3) - 0.5) * 0.15, bwy = (N.fbm(u + 0.63, v + 0.49, 5, 3) - 0.5) * 0.12;
            N.worley(u + bwx, v + bwy, 8, w);
            const edge = w[1] - w[0];
            const colTop = sstep(0.025, 0.11, edge);
            const bevel = sstep(0.015, 0.055, edge) * (1 - sstep(0.055, 0.12, edge));
            const ropy = Math.sin((u * 18 + v * 12 + N.fbm(u, v, 6, 3) * 4.5) * Math.PI * 2) * 0.5 + 0.5;
            N.worley(u, v, 68, w2); const pore = (1 - sstep(0.04, 0.16, w2[0])) * (w2[2] > 0.74 ? 1 : 0);
            const magmaMask = sstep(0.46, 0.7, N.fbm(u, v, 4, 3)) * (0.55 + 0.45 * sstep(0.3, 0.7, N.fbm(u + 0.5, v + 0.2, 9, 2)));
            const glow = (1 - sstep(0.0, 0.04, edge)) * magmaMask;
            const emberRim = (1 - sstep(0.02, 0.075, edge)) * magmaMask * 0.35;
            h = colTop * (0.52 + w[2] * 0.34) + ropy * 0.07 * (1 - w[3] * 0.5) + N.fbm(u, v, 16, 4) * 0.1 - pore * 0.14 - glow * 0.3 + grain * 0.04;
            t = 0.22 + w[2] * 0.34 + N.fbm(u, v, 8, 4) * 0.28 + bevel * 0.14 + ropy * 0.08 - (1 - colTop) * 0.32 - pore * 0.15;
            r = 0.76 + grain * 0.14 + pore * 0.12 - bevel * 0.14 - ropy * 0.08;
            e = (glow * (0.65 + 0.35 * N.fbm(u, v, 12, 3)) + emberRim);
            break;
          }
          // Stratified canyon sandstone/granite: stepped sedimentary ledges, angular fracture blocks, vertical desert-varnish streaks
          const warpS = N.fbm(u, v, 3, 4) * 2.8 + N.ridged(u, v, 6, 3) * 0.55;
          const bandPos = v * 20 + warpS;
          const band = Math.floor(bandPos); const bf = bandPos - band;
          const bandId = N.h(band & 255, 17);
          const subLedge = Math.sin(bf * Math.PI * 6) * 0.04;
          const ledge = sstep(0.0, 0.11, bf) * (1 - sstep(0.84, 1.0, bf)) + subLedge;
          const rd = N.ridged(u, v, 4, 6);
          const varnish = sstep(0.42, 0.78, N.noise2(u, v, 56, 2) * 0.7 + N.noise2(u, v, 128, 4) * 0.3) * N.fbm(u, v, 4, 3);
          // Natural jointing (Session 9): domain-warped fracture cells that only open where the rock is weak (no masonry/brick look),
          // fine bedding laminations and tafoni weathering pits
          const jw = (N.fbm(u + 0.37, v + 0.11, 5, 3) - 0.5) * 0.16, jw2 = (N.fbm(u + 0.71, v + 0.53, 7, 3) - 0.5) * 0.12;
          const weak = sstep(0.4, 0.7, N.fbm(u + 0.9, v + 0.4, 3, 3));
          N.worley(u + jw, v + jw2, 6, w); const crack = (1 - sstep(0.0, 0.03, w[1] - w[0])) * (0.3 + 0.7 * weak);
          N.worley(u + jw2 * 0.6, v + jw * 0.6, 17, w2); const joint = (1 - sstep(0.0, 0.022, w2[1] - w2[0])) * 0.4 * weak;
          const lam = Math.sin((bandPos * 7 + N.fbm(u, v, 9, 2) * 2.2) * Math.PI * 2) * 0.5 + 0.5;
          N.worley(u, v, 44, w3); const pit = (1 - sstep(0.05, 0.2, w3[0])) * (w3[2] > 0.66 ? 1 : 0) * (1 - weak * 0.5);
          const blockTilt = (w[2] - 0.5) * 0.1 + (w2[2] - 0.5) * 0.04;
          h = rd * 0.34 + ledge * 0.3 + bandId * 0.13 + blockTilt + lam * 0.05 - crack * 0.26 - joint * 0.1 - pit * 0.16 - varnish * 0.07 + fine * 0.08 + grain * 0.035;
          t = bandId * 0.5 + rd * 0.28 + (w[3] - 0.5) * 0.07 + fine * 0.1 + lam * 0.07 - varnish * 0.3 - crack * 0.2 - joint * 0.08 - pit * 0.12;
          r = 0.84 + grain * 0.1 + crack * 0.08 + pit * 0.06 - varnish * 0.14;
          break;
        }
        case 'oovoRoad': {
          // The deck of the prison station (plan step 2Q): steel plates in a straight grid, as a ship lays them. (Until 2026-12-31 plates of uneven size
          // in staggered rows, then a scan of them: both read as paving stones.) `natural` = a tile of 20 m on the ground, otherwise one of the whole road.
          const nx = natural ? 4 : 10, ny = natural ? 4 : 5, wide = natural ? 5 : 5.2, long = natural ? 5 : 10.4; // plates per tile, metres of one plate
          const cx = Math.floor(u * nx), cy = Math.floor(v * ny), gx = u * nx - cx, gy = v * ny - cy, mx = gx * wide, my = gy * long;
          const dx = Math.min(mx, wide - mx), dy = Math.min(my, long - my), d = Math.min(dx, dy); // metres to the seams
          const pid = N.h(cx * 5 + 1, cy * 3 + 2), sort = N.h(cx * 7 + 3, cy * 5 + 9), f = N.fbm(u, v, 6, 5), run = N.noise2(u, v, natural ? 220 : 420, 4), edge = natural ? 1 : Math.min(u, 1 - u);
          const line = natural ? 0.35 : Math.exp(-Math.pow((u - 0.5) / 0.2, 2)); // (the downdraught of the engines keeps the middle of the road clean and scours it)
          // Along the road the plates meet in an open joint, across it they are welded flush: a groove every ten metres across the road would flicker by at 120 m/s.
          const side = sstep(0.055, 0.016, dx), weld = sstep(0.055, 0.016, dy), seam = Math.max(side, weld * 0.3), bead = sstep(0.05, 0.085, d) * sstep(0.17, 0.12, d);
          // a lashing point sunk into every corner, its bar lying across
          const qx = dx - 0.48, qy = dy - 0.48, q = Math.hypot(qx, qy), pot = sstep(0.19, 0.155, q), bar = pot * sstep(0.045, 0.028, Math.abs(qx)), rim = sstep(0.245, 0.215, q) * (1 - pot);
          // one plate in six is a hatch with four recessed latches, one in eight a grating over a duct
          const hatch = sort > 0.83 ? 1 : 0, vent = sort < 0.125 ? 1 : 0, inner = d - 0.82, lid = hatch * sstep(0.05, 0.015, Math.abs(inner)), latch = hatch * sstep(0.03, 0.0, Math.max(Math.abs(Math.abs(mx - wide / 2) - wide * 0.22) - 0.19, Math.abs(dy - 1.12) - 0.07));
          const slot = vent * sstep(0.0, 0.03, inner) * sstep(0.055, 0.03, Math.abs((mx * 5) % 1 - 0.5) * 0.2) * (((my * 1.1) % 1) > 0.12 ? 1 : 0);
          // raised lozenges against slipping, worn flat where everybody walks. Only where a pixel can show them.
          let tread = 0; if (natural && !vent && d > 0.26) { const c = 0.17, tx = mx / c, ty = my / c, ix = Math.floor(tx), iy = Math.floor(ty), ax = (tx - ix - 0.5) * c, ay = (ty - iy - 0.5) * c, turn = (ix + iy) & 1 ? 1 : -1, l = (ax + ay * turn) * 0.7071, k = (ay - ax * turn) * 0.7071; tread = sstep(1.05, 0.7, Math.abs(l) / 0.062 + Math.abs(k) / 0.02) * (1 - 0.75 * sstep(0.56, 0.7, f)) * (1 - pot) * (1 - lid); }
          const scrape = sstep(0.8, 0.93, run) * (0.35 + 0.65 * line), soot = sstep(0.6, 0.78, N.fbm(u + 0.37, v + 0.11, 4, 4)) * (0.35 + 0.65 * line);
          // moon dust: it lies in the seams, in every recess and along the edges, and nobody sweeps it
          const dust = clamp01(sstep(0.47, 0.8, f * 0.62 + sstep(0.6, 0.0, d) * 0.2 + sstep(0.16, 0.03, edge) * 0.42 + grain * 0.1) * (1 - 0.72 * line) + Math.max(seam, pot * (1 - bar), slot * 0.5) * 0.55);
          h = 0.56 - seam * 0.2 + bead * 0.05 - pot * 0.2 + bar * 0.16 + rim * 0.045 - lid * 0.13 - latch * 0.11 - slot * 0.24 + tread * 0.075 + (pid - 0.5) * 0.03 + f * 0.03 - scrape * 0.014 + dust * 0.02;
          t = 0.44 + (pid - 0.5) * 0.34 + (f - 0.5) * 0.3 + scrape * 0.2 + tread * 0.13 + bead * 0.06 + rim * 0.1 - soot * 0.3 - seam * 0.3 - lid * 0.24 - slot * 0.36 - latch * 0.16;
          r = 0.5 + f * 0.16 + soot * 0.16 - scrape * 0.14 - tread * 0.1 + seam * 0.14 - line * 0.05;
          ramp(cols, clamp01(t), col); direct = [col[0] + (0.43 - col[0]) * dust * 0.86, col[1] + (0.422 - col[1]) * dust * 0.86, col[2] + (0.408 - col[2]) * dust * 0.86]; r += (0.95 - r) * dust;
          if (!natural) {
            const m = edge; // (no paint on any road since plan step 2C: a beam of bare steel along the rail, straight on a deck)
            if (m > 0.032 && m < 0.046) { const bare = 0.27 + f * 0.1 + scrape * 0.12; direct = [bare, bare * 1.02, bare * 1.05]; h = 0.42; r = 0.46 + f * 0.2; }
            if (m <= 0.032) { const bare = 0.2 + f * 0.06; direct = [bare, bare * 1.02, bare * 1.05]; h = 0.82; r = 0.44; }
          }
          break;
        }
        case 'oovoWall': {
          // Hull plates inside the station's tubes and tunnels: the tube runs along U. Cushions of steel in a straight grid, a run of pipes and one line of
          // lamps. Their light is part of the picture (`e`): it lies on the plates beside them. (Until 2026-12-31 almost black, all one saw were blue dashes.)
          const rows = 6, colsN = 4, ry = Math.floor(v * rows), gy = v * rows - ry, along = u * colsN + (ry === 2 ? 0.5 : 0), rx = Math.floor(along), gx = along - rx, pid = N.h(rx % colsN + 3, ry * 5 + 1), f = N.fbm(u, v, 8, 4), run = N.noise2(u, v, 6, 240);
          const ex = Math.min(gx, 1 - gx), ey = Math.min(gy, 1 - gy), seam = Math.max(sstep(0.016, 0.004, ex), sstep(0.028, 0.008, ey));
          const duct = ry === 2, lampRow = ry === 5, dome = (1 - Math.pow(Math.abs(2 * gx - 1), 7)) * (1 - Math.pow(Math.abs(2 * gy - 1), 5));
          const rivet = Math.hypot(Math.min(Math.abs(ex - 0.045), Math.abs(ex - 0.16)) * 3.5, ey - 0.09) < 0.026 ? 1 : 0, leak = sstep(0.66, 0.86, N.noise2(u, v, 90, 5)) * sstep(0.9, 0.2, gy), patchy = sstep(0.55, 0.72, f);
          h = 0.4 + dome * 0.2 - seam * 0.2 + rivet * 0.07 + (pid - 0.5) * 0.04 + f * 0.03;
          t = 0.5 + (pid - 0.5) * 0.3 + (f - 0.5) * 0.24 - seam * 0.36 - leak * 0.2 + sstep(0.82, 0.95, run) * 0.1 + rivet * 0.1;
          r = 0.5 + f * 0.2 + seam * 0.2 - patchy * 0.1;
          if (duct) { const k = gy * 5, n = Math.floor(k), a = (k - n) * 2 - 1, pipe = Math.sqrt(Math.max(0, 1 - a * a)), cuff = sstep(0.03, 0.014, Math.abs(((u * 8 + N.h(n, 5)) % 1) - 0.5)); h = 0.3 + pipe * 0.34 + cuff * 0.05 - seam * 0.05; t = 0.24 + pipe * 0.2 + (N.h(n, 9) - 0.5) * 0.36 + cuff * 0.22 + (f - 0.5) * 0.16; r = 0.42 + f * 0.2; }
          // the lamps: strips of 2.3 m in a trough, one in seven is dead
          const from = Math.abs(v * rows - 5.5), strip = Math.abs(gx - 0.5), dead = N.h(rx % colsN + 17, 4) < 0.15, lamp = lampRow && !dead ? sstep(0.085, 0.06, from) * sstep(0.35, 0.335, strip) : 0, trough = lampRow ? sstep(0.2, 0.15, from) * sstep(0.41, 0.38, strip) : 0;
          h -= trough * 0.16; t -= trough * 0.22 * (1 - lamp); const reachV = Math.min(from, rows - from), glow = dead && reachV < 0.6 ? 0.25 : 1;
          e = lamp * 0.85 + 0.3 * glow * Math.exp(-Math.pow(reachV / 1.55, 2)) * (0.45 + 0.55 * (duct ? 0.6 : dome)) * (1 - seam * 0.75) * (0.55 + 0.45 * t * 2);
          break;
        }
        case 'road': case 'mud': case 'lavaRoad': case 'cityRoad': case 'ponton': case 'ice': {
          const edge = Math.min(u, 1 - u);
          const f = N.fbm(u, v, 3, 6);
          const streak = N.noise2(u, v, 160, 4) * 0.55 + N.noise2(u, v, 320, 8) * 0.45;
          const lineShift = (N.noise2(u, v, 1, 2) - 0.5) * 0.2;
          const centerLine = u - 0.5 - lineShift;
          // Twin darkened pod turbine groove tracks + broad central racing line
          const racing = Math.exp(-Math.pow(centerLine / 0.18, 2)) * 0.65
            + (Math.exp(-Math.pow((centerLine - 0.085) / 0.045, 2)) + Math.exp(-Math.pow((centerLine + 0.085) / 0.045, 2))) * 0.5;
          const scorch = sstep(0.6, 0.75, N.fbm(u, v, 5, 4));
          N.worley(u, v, 72, w); const peb = (1 - sstep(0.06, 0.28, w[0])) * (w[2] > 0.66 ? 1 : 0);
          N.worley(u, v, 11, w2); const crack = (1 - sstep(0.0, 0.02, w2[1] - w2[0])) * sstep(0.42, 0.58, N.fbm(u, v, 4, 3));
          N.worley(u, v, 28, w3); const microCrack = (1 - sstep(0.0, 0.018, w3[1] - w3[0])) * sstep(0.52, 0.68, f) * 0.45;
          h = 0.5 + f * 0.22 + streak * 0.11 + peb * 0.24 - crack * 0.36 - microCrack * 0.18 + grain * 0.045;
          t = 0.36 + f * 0.44 + streak * 0.18 - racing * 0.22 - scorch * 0.26 - crack * 0.24 - microCrack * 0.12 + (w[3] - 0.5) * peb * 0.18;
          r = 0.84 - racing * 0.16 - streak * 0.07 + crack * 0.1;

          if (kind === 'mud') {
            // Carved hover-ruts, half-buried cobbles, mossy edge & dark water-filled ruts
            const rut = (Math.exp(-Math.pow((u - 0.32 - lineShift * 0.6) / 0.065, 2)) + Math.exp(-Math.pow((u - 0.68 - lineShift * 0.6) / 0.065, 2)));
            N.worley(u, v, 26, w3); const cobble = (1 - sstep(0.08, 0.32, w3[0])) * (w3[2] > 0.78 ? 1 : 0) * (1 - rut * 0.5);
            const pud = sstep(0.56, 0.63, N.fbm(u, v, 4, 4) + rut * 0.12 - edge * 0.1);
            const wetRim = sstep(0.48, 0.56, N.fbm(u, v, 4, 4) + rut * 0.12) * (1 - pud);
            const edgeMoss = sstep(0.18, 0.04, edge) * sstep(0.4, 0.62, N.fbm(u, v, 8, 3));
            h = h - rut * 0.14 + cobble * 0.32;
            h = h * (1 - pud) + 0.2 * pud;
            t = t - rut * 0.12 - wetRim * 0.18 - pud * 0.32 + cobble * 0.15;
            r = clamp01((r - wetRim * 0.22) * (1 - pud) + 0.07 * pud);
            if (edgeMoss > 0.35 && edge > 0.04) {
              ramp(cols, t, col);
              direct = [col[0] * (1 - edgeMoss * 0.4) + 0.11 * edgeMoss, col[1] * (1 - edgeMoss * 0.25) + 0.22 * edgeMoss, col[2] * (1 - edgeMoss * 0.45) + 0.06 * edgeMoss];
            }
          }
          if (kind === 'ice') {
            // Deep glacier ice: large fracture plates + fine spiderweb frost cracks + carved skate grooves + snow-packed shoulders
            N.worley(u, v, 7, w); const ic = 1 - sstep(0.0, 0.022, w[1] - w[0]);
            N.worley(u, v, 20, w3); const ic2 = (1 - sstep(0.0, 0.018, w3[1] - w3[0])) * 0.55;
            const skate = sstep(0.76, 0.9, N.noise2(u, v, 240, 3)) * 0.5;
            const bub = (1 - sstep(0.0, 0.075, w2[0])) * (w2[2] > 0.82 ? 1 : 0);
            const frost = sstep(0.18, 0.035, edge) * (0.65 + 0.35 * f) + sstep(0.62, 0.76, N.fbm(u, v, 6, 3)) * 0.55;
            h = 0.6 + f * 0.14 - ic * 0.32 - ic2 * 0.12 - skate * 0.08 + bub * 0.08 + frost * 0.18;
            t = 0.32 + (w[2] - 0.5) * 0.14 + f * 0.32 + ic * 0.4 + ic2 * 0.22 + skate * 0.18 + bub * 0.25 + frost * 0.42 - racing * 0.16;
            r = 0.055 + f * 0.1 + ic * 0.32 + skate * 0.14 + frost * 0.52;
          }
          if (kind === 'cityRoad') {
            const { across: gx, col, count, start } = bays[x];
            const along = v*count + start, gy = along % 1;
            const seam = Math.min(gx, 1-gx, gy, 1-gy);
            const pid = N.h(col, Math.floor(along) % count);
            // (the drain is silted up here and there: at most six slots in a row, never a ruled line along the whole road)
            const bay = Math.floor(v * 32), silted = bay % 4 === 3 || N.h(bay, 77) < 0.15;
            const drain = !silted && edge > 0.052 && edge < 0.072 && ((v * 64) % 1) < 0.45 ? 1 : 0;
            h = 0.54 + f*0.08 + sstep(0,0.018,seam)*0.082 - drain*0.22 + grain*0.026;
            t = 0.28 + f * 0.28 + pid * 0.16 - racing * 0.16 + streak * 0.1 - drain * 0.3;
            r = 0.4 + f * 0.22 - racing * 0.15 + drain * 0.35;
          }
          if (kind === 'ponton') {
            // Floats of shell lime, some 19 x 20 m, three side by side and staggered: rubber bellows in the joints, a steel frame with bolts, a hatch in each
            // deck. Weed grows out of the wet joints, salt dries in the middle, the pods have worn the ribs away on their line. (One tile = 56 x 40 m.)
            const WIDE = 56 / 3, LONG = 20, c3 = u * 3, row = Math.min(2, Math.floor(c3)), along = v * 2 + [0, 0.5, 0.22][row], no = Math.floor(along) % 2, x0 = (c3 - row) * WIDE, y0 = (along % 1) * LONG;
            const dx = Math.min(x0, WIDE - x0), dy = Math.min(y0, LONG - y0), d = Math.min(dx, dy), id = N.h(row * 7 + no, 61), wavy = d + (N.fbm(u, v, 24, 2) - 0.5) * 0.16;
            const shell = 1 - sstep(0.1, 0.34, w[0]), worn = Math.min(1, racing * 1.15), salt = sstep(0.5, 0.72, N.fbm(u + 0.37, v + 0.11, 7, 4)), rib = 0.5 + 0.5 * Math.cos(v * 2 * Math.PI * 88);
            const inner = sstep(1.5, 1.9, d), ribs = inner * rib * (1 - worn) * (0.75 + 0.25 * f), pores = Math.max(0, fine - 0.72) * 2.4;
            h = 0.56 + f * 0.045 + ribs * 0.085 + shell * 0.035 - pores * 0.09 + grain * 0.02 - microCrack * 0.1;
            t = 0.55 + (id - 0.5) * 0.17 + f * 0.17 + salt * 0.2 + shell * (w[2] - 0.35) * 0.3 - worn * 0.2 - pores * 0.16 - (1 - rib) * inner * 0.05 - microCrack * 0.2;
            r = 0.78 - worn * 0.16 + salt * 0.1;
            // the hatch: a lid with a ring, off the middle of the float
            const hx = x0 - WIDE * (0.3 + 0.4 * N.h(row + no * 3, 71)), hy = y0 - LONG * (0.3 + 0.4 * N.h(row + no * 3, 83)), hd = Math.hypot(hx, hy);
            if (hd < 1.05) { const ring = hd > 0.82 && hd < 0.95 ? 1 : 0, star = hd < 0.72 ? 0.5 + 0.5 * Math.cos(Math.atan2(hy, hx) * 8) * sstep(0.12, 0.4, hd) : 0, m = 0.33 + f * 0.13 + star * 0.07; h = 0.6 - ring * 0.3 + star * 0.04; r = 0.5; direct = ring ? [0.07, 0.076, 0.074] : [m * 1.05, m, m * 0.92]; }
            // weed, thick at the joint and thinning out over two metres
            const weed = sstep(2.6, 0.5, wavy + (N.fbm(u + 0.2, v + 0.6, 14, 3) - 0.42) * 4.4) * (1 - worn * 0.6);
            if (!direct && weed > 0.05) { ramp(cols, clamp01(t), col); const q = weed * (0.55 + 0.35 * fine); direct = [col[0] * (1 - q) + 0.2 * q, col[1] * (1 - q) + 0.25 * q, col[2] * (1 - q) + 0.14 * q]; h += weed * 0.03 * fine; r += weed * 0.08; }
            if (d < 0.92) {
              // frame: galvanised angle iron, bolts every 1.25 m, rust runs from some of them
              const s = dx < dy ? y0 : x0, k = Math.round(s / 1.25), bx = s - k * 1.25, by = d - 0.62, bolt = Math.hypot(bx, by), rust = N.h(k + row * 17 + no * 5, dx < dy ? 91 : 97) > 0.78 ? sstep(0.7, 0.08, Math.hypot(bx * 0.55, by * 1.3)) * (0.25 + 0.6 * f) : sstep(0.6, 0.85, N.fbm(u + 0.5, v + 0.3, 20, 3)) * 0.5, m = 0.47 + f * 0.17 + fine * 0.05;
              h = 0.66 + (bolt < 0.115 ? 0.12 : 0); r = 0.46 + f * 0.2 + rust * 0.3; direct = [m * (1 - rust) + 0.4 * rust, m * 1.01 * (1 - rust) + 0.24 * rust, m * 0.99 * (1 - rust) + 0.13 * rust];
            }
            if (d < 0.27) { const fold = 0.5 + 0.5 * Math.cos((dx < dy ? y0 : x0) * 2 * Math.PI / 0.42); h = 0.2 + fold * 0.12; r = 0.3 + fold * 0.14; const b = 0.07 + fold * 0.05; direct = [b, b * 1.06, b * 1.05]; }
            // fenders of old timber along both sides
            if (edge < 0.021) { const plank = (v * 40 / 2.5) % 1, cut = Math.min(plank, 1 - plank) < 0.018, wood = 0.5 + 0.5 * Math.sin(edge * 1900 + N.fbm(u, v, 9, 3) * 9), g2 = 0.3 + wood * 0.1 + f * 0.09; h = cut ? 0.3 : 0.74 + wood * 0.05; r = 0.85; direct = cut ? [0.07, 0.065, 0.055] : [g2 * 1.15, g2 * 0.95, g2 * 0.72]; }
          }
          if (kind === 'road') {
            // Compacted circuit surface: windblown sand shoulder, repaired slab patches, tar seams, expansion joints
            N.worley(u, v, 5, w2);
            const patch = w2[2] > 0.74 && edge > 0.09;
            if (patch) { t -= 0.12; r -= 0.08; h -= 0.025; if (w2[1] - w2[0] < 0.016) { t -= 0.24; h -= 0.13; r -= 0.18; } } // glossy tar seam
            const jv = (v * 6) % 1; const joint = 1 - sstep(0.0, 0.004, Math.min(jv, 1 - jv));
            t -= joint * 0.32; h -= joint * 0.3; r += joint * 0.12;
            const oil = sstep(0.67, 0.8, N.fbm(u + 0.31, v, 6, 3)) * Math.min(1, racing);
            t -= oil * 0.22; r -= oil * 0.28;
            // Subtle wind-drifted sand tongues along road shoulders
            const driftSand = sstep(0.22, 0.055, edge) * sstep(0.38, 0.64, N.fbm(u, v, 5, 4));
            const sRip = aeolianWave(v * 44 + u * 8 + f * 2) * driftSand;
            t += driftSand * 0.22 + sRip * 0.06; h += driftSand * 0.08 + sRip * 0.05; r += driftSand * 0.1;
          }
          if (kind === 'lavaRoad') {
            // Slagged basalt paving blocks + incandescent magma veins + golden cooling rims
            N.worley(u, v, 7, w);
            const ed = w[1] - w[0];
            const mask = sstep(0.36, 0.54, N.fbm(u, v, 3, 3)) * (edge > 0.065 ? 1 : 0);
            const lavaVein = (1 - sstep(0.0, 0.028, ed)) * mask;
            const crustRim = sstep(0.015, 0.045, ed) * (1 - sstep(0.045, 0.09, ed)) * mask;
            e = lavaVein * (0.72 + 0.28 * f);
            h = h + crustRim * 0.14 - lavaVein * 0.32 + (w[2] - 0.5) * 0.08;
            t = t - lavaVein * 0.3 + crustRim * 0.12;
            r = r - crustRim * 0.22;
          }

          // A missing photo on a natural section must never fall back to a painted road.
          if (natural || kind === 'ponton') break; // (floats end in their fenders, not in a shoulder)
          // Shoulder grime + sculpted serrated kerb stones out of the road's own material (no painted line or stripe since 2026-12-26)
          const dirt = sstep(0.13, 0.04, edge);
          t -= dirt * 0.14; r += dirt * 0.07;
          const rim = edge / frayed(N, u, v);
          if (rim < 0.036) {
            const stripe = Math.floor(v * 16) % 2;
            ramp(cols, 0.5 + stripe * 0.16 + (N.fbm(u, v, 9, 3) - 0.5) * 0.4, col); const base = [col[0], col[1], col[2]];
            const blockSeam = 1 - sstep(0.0, 0.04, Math.min((v * 16) % 1, 1 - ((v * 16) % 1)));
            const wear = (0.72 + N.fbm(u, v, 32, 3) * 0.34) * (1 - blockSeam * 0.45);
            const ridge = Math.sin(((v * 64) % 1) * Math.PI) * 0.16;
            const bevelK = 1 - sstep(0.026, 0.036, rim);
            direct = [base[0] * wear, base[1] * wear, base[2] * wear];
            h = 0.52 + (0.24 + ridge - blockSeam * 0.18) * bevelK;
            r = 0.44 + grain * 0.18 + blockSeam * 0.25;
            
          }
          break;
        }
        case 'snow': {
          // Wind-carved alpine sastrugi ridges + soft drift hollows + subtle blue shadow cavities + diamond-dust sparkle
          const f = N.fbm(u, v, 3, 6);
          const warp = N.fbm(u, v, 4, 3) * 2.2;
          const sast1 = aeolianWave(v * 14 + u * 3 + warp);
          const sast2 = N.noise2(u, v, 18, 56) * 0.55 + N.noise2(u, v, 36, 112) * 0.45;
          const crust = sstep(0.55, 0.78, sast1 * 0.6 + f * 0.4);
          h = f * 0.46 + sast1 * 0.3 + sast2 * 0.18 + grain * 0.06;
          t = 0.48 + f * 0.28 + sast1 * 0.22 + crust * 0.12;
          r = 0.76 - crust * 0.14 - sast2 * 0.06;
          break;
        }
        case 'jungle': {
          // Tangled surface roots, lush moss cushions, overlapping fallen leaves, damp humus & embedded river stones
          const f = N.fbm(u, v, 4, 6);
          const roots = Math.pow(N.ridged(u, v, 7, 4), 2.4);
          N.worley(u, v, 38, w);
          const leaf = (1 - sstep(0.0, 0.44, w[0])) * (w[2] > 0.42 ? 1 : 0);
          const blades = N.noise2(u, v, 256, 32) * 0.5 + N.noise2(u, v, 512, 64) * 0.5;
          const moss = sstep(0.42, 0.66, N.fbm(u + 0.4, v, 6, 4));
          N.worley(u, v, 18, w2); const stone = (1 - sstep(0.08, 0.32, w2[0])) * (w2[2] > 0.88 ? 1 : 0);
          h = f * 0.32 + blades * 0.2 + moss * 0.14 + leaf * 0.2 + roots * 0.26 + stone * 0.42 + grain * 0.04;
          t = f * 0.42 + blades * 0.22 + moss * 0.32 + leaf * (w[3] - 0.5) * 0.36 - (1 - moss) * 0.08;
          r = 0.78 - moss * 0.12 - leaf * 0.14 + roots * 0.06;
          if (roots > 0.62 && stone < 0.2) { direct = [0.24 + fine * 0.08, 0.17 + fine * 0.06, 0.09]; r = 0.72; }
          if (leaf > 0.52 && w[3] > 0.72) direct = [0.3 + w[3] * 0.16, 0.21 + w[2] * 0.06, 0.07];
          if (stone > 0.32) { const sv = 0.32 + w2[3] * 0.14; direct = [sv, sv * 1.02, sv * 0.92]; r = 0.62; }
          break;
        }
        case 'gravel': {
          // 3-scale graded scree: angular cobbles, medium gravel, coarse sand matrix with per-clast hue variation
          N.worley(u, v, 24, w); const p0 = (1 - sstep(0.04, 0.38, w[0])) * (w[2] > 0.45 ? 1 : 0);
          N.worley(u, v, 52, w2); const p1 = 1 - sstep(0.02, 0.44, w2[0]);
          N.worley(u, v, 112, w3); const p2 = 1 - sstep(0.0, 0.46, w3[0]);
          const f = N.fbm(u, v, 8, 4);
          const cob = p0 * (0.68 + w[2] * 0.32), med = p1 * (0.55 + w2[2] * 0.45) * 0.78, sml = p2 * (0.5 + w3[2] * 0.5) * 0.48;
          const top = Math.max(cob, med, sml);
          h = top + f * 0.1 + grain * 0.04;
          const clastT = top === cob ? w[3] : top === med ? w2[3] * 0.85 + 0.08 : w3[3] * 0.7 + 0.15;
          t = clastT * 0.78 + f * 0.22 - (1 - Math.max(p0, p1)) * 0.18;
          r = 0.88 - cob * 0.2 - med * 0.1 + grain * 0.06;
          break;
        }
        case 'cracked': {
          // Polygonal salt-pan / frozen-lake / cooled-lava plates with curled raised pressure rims & secondary sub-cracks
          N.worley(u, v, 9, w); const edge = w[1] - w[0];
          const crack = 1 - sstep(0.0, 0.032, edge);
          const curlRim = sstep(0.022, 0.065, edge) * (1 - sstep(0.065, 0.16, edge));
          N.worley(u, v, 25, w2); const e2 = w2[1] - w2[0]; const fineC = 1 - sstep(0.0, 0.024, e2);
          const f = N.fbm(u, v, 6, 5);
          const crystalCrust = sstep(0.55, 0.8, N.fbm(u, v, 20, 3));
          h = 0.54 + sstep(0.0, 0.22, edge) * 0.16 + curlRim * 0.15 - crack * 0.48 - fineC * 0.16 + f * 0.08 + crystalCrust * 0.04 + grain * 0.03;
          t = 0.5 + w[2] * 0.24 + curlRim * 0.18 + crystalCrust * 0.12 + f * 0.22 - crack * 0.48 - fineC * 0.18;
          r = 0.68 + f * 0.14 + crack * 0.22 - crystalCrust * 0.08;
          e = (crack * (0.68 + 0.32 * f) + fineC * 0.28 * sstep(0.45, 0.7, f));
          break;
        }
        case 'metal': {
          const { across: gx, col: ix, count, start } = bays[x];
          const along = v*count + start, gy = along % 1, iy = Math.floor(along) % count;
          const seam = Math.min(gx, 1 - gx, gy, 1 - gy);
          const pid = N.h(ix, iy), pid2 = N.h(ix + 37, iy + 19);
          const f = N.fbm(u, v, 8, 4);
          const brush = N.noise2(u, v, 512, 4);
          const scratch = brush > 0.84 ? 1 : 0;
          const grime = sstep(0.055, 0.0, seam) * 0.62 + sstep(0.54, 0.76, f) * 0.38;
          // Recessed cooling louvers on selected panels
          const louver = pid2 > 0.76 && gx > 0.18 && gx < 0.82 && gy > 0.22 && gy < 0.78 ? (Math.sin(gy * Math.PI * 22) * 0.5 + 0.5) : 0;
          const rivet = (Math.hypot(gx - 0.065, gy - 0.065) < 0.018 || Math.hypot(gx - 0.935, gy - 0.935) < 0.018
            || Math.hypot(gx - 0.935, gy - 0.065) < 0.018 || Math.hypot(gx - 0.065, gy - 0.935) < 0.018
            || Math.hypot(gx - 0.5, gy - 0.065) < 0.015 || Math.hypot(gx - 0.5, gy - 0.935) < 0.015) ? 1 : 0;
          h = 0.43 + sstep(0,0.019,seam)*0.148 + rivet*0.12 - louver*0.11 + f*0.082 + pid*0.076 - scratch*0.04;
          t = 0.39 + pid*0.202 + f*0.18 + (brush-0.5)*0.08 - grime*0.19 - louver*0.2 + scratch*0.18;
          r = 0.28 + f * 0.28 + grime * 0.32 + louver * 0.15 - scratch * 0.14;
          if (pid > 0.91 && ((gx + gy) * 6) % 1 < 0.5) {
            const chip = sstep(0.35, 0.65, f);
            direct = [0.78 * (0.6 + 0.4 * chip), 0.6 * (0.6 + 0.4 * chip), 0.08]; r = 0.48;
          }
          break;
        }
        case 'crystal': {
          // Prismatic mineral facets with internal growth striations & luminous crystal cores
          N.worley(u, v, 8, w); N.worley(u, v, 19, w2);
          const facet = w[2]; const f = N.fbm(u, v, 4, 4);
          const edgeC = 1 - sstep(0.0, 0.038, w[1] - w[0]);
          const subEdge = (1 - sstep(0.0, 0.025, w2[1] - w2[0])) * 0.45;
          const ang = w[3] * Math.PI;
          const stria = Math.sin((u * Math.cos(ang) + v * Math.sin(ang)) * 90) * 0.035;
          const inner = sstep(0.34, 0.0, w[0]) * facet;
          h = 0.42 + facet * 0.38 + w2[2] * 0.1 + stria - edgeC * 0.42 - subEdge * 0.15 + f * 0.08;
          t = facet * 0.62 + w2[2] * 0.15 + f * 0.2 + inner * 0.24 + edgeC * 0.12;
          r = 0.08 + f * 0.2 + edgeC * 0.32 + subEdge * 0.15;
          e = facet > 0.68 ? (facet - 0.68) * 2.5 * (0.5 + inner) : edgeC * 0.12;
          break;
        }
      }
      if (direct) { col[0] = direct[0]; col[1] = direct[1]; col[2] = direct[2]; }
      else ramp(cols, t, col);
      C[i * 3] = col[0]; C[i * 3 + 1] = col[1]; C[i * 3 + 2] = col[2];
      H[i] = clamp01(h); R[i] = Math.max(0.12, Math.min(1, r));
      if (E) E[i] = clamp01(e);
    }
  }
  // Dual-scale cavity AO + crisp dual-scale Sobel normal map (macro form + crisp micro grain)
  const rad = Math.max(2, Math.round(size / 112));
  const Hb = blur(blur(H, size, rad), size, rad);
  const Hb2 = blur(H, size, Math.max(1, rad >> 2));
  const map = new Uint8Array(size * size * 4), nrm = new Uint8Array(size * size * 4), rh = new Uint8Array(size * size * 4);
  const strength = kind === 'ponton' ? 5.4 : kind === 'metal' || kind === 'cityRoad' || kind === 'oovoRoad' ? 6.4 : kind === 'rock' || kind === 'basalt' || kind === 'cracked' ? 6.0 : isRoad ? 4.6 : 5.5;
  const sc = strength * size / 512;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = y * size + x;
    const xm = (x - 1 + size) % size, xp = (x + 1) % size, ym = ((y - 1 + size) % size) * size, yp = ((y + 1) % size) * size, yr = y * size;
    // Blend 72% smoothed Sobel + 28% unblurred crisp Sobel for sharp geological & mechanical edges
    const tl = Hb2[ym + xm], tc = Hb2[ym + x], tr = Hb2[ym + xp], ml = Hb2[yr + xm], mr = Hb2[yr + xp], bl = Hb2[yp + xm], bc = Hb2[yp + x], br = Hb2[yp + xp];
    const gxS = (tr + 2 * mr + br) - (tl + 2 * ml + bl), gyS = (bl + 2 * bc + br) - (tl + 2 * tc + tr);
    const gxF = (H[yr + xp] - H[yr + xm]) * 2.2, gyF = (H[yp + x] - H[ym + x]) * 2.2;
    const gx = gxS * 0.72 + gxF * 0.28, gy = gyS * 0.72 + gyF * 0.28;
    let nx = -gx * sc * 0.25, ny = -gy * sc * 0.25, nz = 1; const len = Math.hypot(nx, ny, nz); nx /= len; ny /= len; nz /= len;
    const cav = clamp01(0.5 + (H[i] - Hb[i]) * 3.8 + (H[i] - Hb2[i]) * 1.4);
    const ao = 0.56 + 0.44 * Math.min(1, cav * 1.28);
    // Subtle cool shift in snow/ice cavities, warm mineral shift on rock/sand
    const coolCav = (kind === 'snow' || kind === 'ice') ? (1 - ao) * 0.22 : 0;
    const tint = 0.91 + 0.18 * N.noise(x / size * 6, y / size * 6, 6);
    map[i * 4] = Math.min(255, C[i * 3] * (ao - coolCav * 0.5) * tint * 255);
    map[i * 4 + 1] = Math.min(255, C[i * 3 + 1] * ao * (0.45 + tint * 0.55) * 255);
    map[i * 4 + 2] = Math.min(255, C[i * 3 + 2] * Math.min(1.06, ao + coolCav) * 255);
    map[i * 4 + 3] = H[i] * 255; // packed height
    const roughOut = clamp01(R[i] + (0.5 - cav) * 0.22);
    nrm[i * 4] = (nx * 0.5 + 0.5) * 255; nrm[i * 4 + 1] = (ny * 0.5 + 0.5) * 255; nrm[i * 4 + 2] = (nz * 0.5 + 0.5) * 255; nrm[i * 4 + 3] = roughOut * 255; // packed roughness
    rh[i * 4] = H[i] * 255; rh[i * 4 + 1] = roughOut * 255; rh[i * 4 + 2] = cav * 255; rh[i * 4 + 3] = 255;
  }
  const out: TexBytes = { map, nrm, rh };
  if (E) {
    const ec = hexToRgb(emissiveColor || (kind === 'cityRoad' ? '#ff3ad0' : kind === 'crystal' ? '#c87aff' : kind === 'oovoRoad' ? '#3ad8ff' : kind === 'oovoWall' ? '#fff8ee' : '#ff5a10'));
    const em = new Uint8Array(size * size * 4);
    for (let i = 0; i < size * size; i++) {
      const ev = E[i], hot = Math.max(0, ev - 0.65) * 0.9; // warm incandescent core boost without blowout
      em[i * 4] = Math.min(255, (ev * ec[0] + hot * 0.35) * 255);
      em[i * 4 + 1] = Math.min(255, (ev * ec[1] + hot * 0.25) * 255);
      em[i * 4 + 2] = Math.min(255, (ev * ec[2] + hot * 0.08) * 255);
      em[i * 4 + 3] = 255;
    }
    out.em = em;
  }
  return out;
}


