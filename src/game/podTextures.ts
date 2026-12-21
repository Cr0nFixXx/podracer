import * as THREE from 'three';

/**
 * Procedural, tileable, photorealistic PBR texture sets for all 25 podracers (2026-12-21 overhaul).
 * Generated once and shared across every pod (zero extra draw calls, zero bundle bloat).
 *
 *  HullTex:
 *   normal : tangent-space multi-scale normal map (chamfered seams, centered dome/flush rivets,
 *            weld beads, hatches, recessed louvres, true hex grates, scratches); A = bare-metal chip depth
 *   mask   : R = multi-radius cavity AO, G = roughness, B = wear potential, A = seam-aligned grime/oil
 *   decal  : R = dark technical micro-stencil, G = hazard yellow, B = emissive LEDs/conduits, A = brushed grain
 *   detail : R = true crisp height (for hero hull POM), G = per-panel tone (0.5 neutral),
 *            B = per-panel roughness & micro-flake/orange-peel, A = weld-bead / fastener metallic edge
 *
 *  Secondary PbrSet (`map`, `normal`, `rough`) – dedicated per material (no more hull hatch seams on copper pipes!):
 *   metalTextures() -> brushed (chrome/steel/rotors), cast (dark gunmetal/titanium), copper (heat-tempered patina)
 *   braidTextures() -> braided steel/kevlar hydraulic hose & control cables
 *   carbonTextures() -> 2×2 continuous diagonal twill weave with anisotropic warp/weft roughness
 *   hazardTextures() -> weathered, chipped industrial hazard stripes
 *   leatherTextures() -> worn pebble-grain flight leather with creases
 *   fabricTextures() -> tactical ripstop flight-suit weave (neutral-tinted for `suitMaterial`)
 *   skinTextures() -> subtle organic micro-pore normal & roughness (for `skinMaterial`)
 *   interiorTextures() -> stitched worn bolsters + crisp backlit avionics (`map`, `emissive`, `normal`, `rough`)
 */
export interface HullTex {
  normal: THREE.DataTexture;
  mask: THREE.DataTexture;
  decal: THREE.DataTexture;
  detail: THREE.DataTexture;
}
export interface PbrSet {
  map: THREE.Texture;
  normal: THREE.DataTexture;
  rough: THREE.DataTexture;
}

const tracked: THREE.Texture[] = [];
let podAniso = 12;
export function setPodTextureAnisotropy(a: number) {
  podAniso = Math.max(1, Math.min(16, Math.round(a) || 8));
  for (const t of tracked) if (t.anisotropy !== podAniso) { t.anisotropy = podAniso; t.needsUpdate = true; }
}
function track<T extends THREE.Texture>(t: T): T { tracked.push(t); return t; }

function mulberry(a: number) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

class TNoise {
  v = new Float32Array(256 * 256);
  constructor(seed: number) { const r = mulberry(seed); for (let i = 0; i < this.v.length; i++) this.v[i] = r(); }
  at(ix: number, iy: number, p: number) { ix = ((ix % p) + p) % p; iy = ((iy % p) + p) % p; return this.v[(iy & 255) * 256 + (ix & 255)]; }
  n(u: number, v: number, p: number) {
    const x = u * p, y = v * p; const ix = Math.floor(x), iy = Math.floor(y); const fx = x - ix, fy = y - iy;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a = this.at(ix, iy, p), b = this.at(ix + 1, iy, p), c = this.at(ix, iy + 1, p), d = this.at(ix + 1, iy + 1, p);
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  }
  n2(u: number, v: number, px: number, py: number) {
    const x = u * px, y = v * py; const ix = Math.floor(x), iy = Math.floor(y); const fx = x - ix, fy = y - iy;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const w = (i: number, j: number) => this.v[((((j % py) + py) % py) & 255) * 256 + ((((i % px) + px) % px) & 255)];
    const a = w(ix, iy), b = w(ix + 1, iy), c = w(ix, iy + 1), d = w(ix + 1, iy + 1);
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  }
  fbm(u: number, v: number, base: number, oct: number) {
    let s = 0, a = 1, nn = 0, p = base;
    for (let o = 0; o < oct; o++) { s += this.n(u, v, p) * a; nn += a; a *= 0.5; p *= 2; }
    return s / nn;
  }
}

function blur(src: Float32Array, size: number, r: number) {
  if (r <= 0) return src.slice();
  const tmp = new Float32Array(src.length), out = new Float32Array(src.length); const inv = 1 / (2 * r + 1);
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

function dataTex(d: Uint8Array, size: number, srgb = false, aniso = podAniso) {
  const t = new THREE.DataTexture(d, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = aniso;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.needsUpdate = true;
  return track(t);
}

function normalFromHeight(h: Float32Array, size: number, strength: number, out: Uint8Array, hBroad?: Float32Array, broadStr = 0) {
  for (let y = 0; y < size; y++) {
    const ym = ((y - 1 + size) % size) * size, yp = ((y + 1) % size) * size, yr = y * size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size, xp = (x + 1) % size;
      let gx = ((h[ym + xp] + 2 * h[yr + xp] + h[yp + xp]) - (h[ym + xm] + 2 * h[yr + xm] + h[yp + xm])) * strength;
      let gy = ((h[yp + xm] + 2 * h[yp + x] + h[yp + xp]) - (h[ym + xm] + 2 * h[ym + x] + h[ym + xp])) * strength;
      if (hBroad && broadStr > 0) {
        gx += ((hBroad[ym + xp] + 2 * hBroad[yr + xp] + hBroad[yp + xp]) - (hBroad[ym + xm] + 2 * hBroad[yr + xm] + hBroad[yp + xm])) * broadStr;
        gy += ((hBroad[yp + xm] + 2 * hBroad[yp + x] + hBroad[yp + xp]) - (hBroad[ym + xm] + 2 * hBroad[ym + x] + hBroad[ym + xp])) * broadStr;
      }
      const nx = -gx, ny = -gy, inv = 1 / Math.hypot(nx, ny, 1);
      const i = (yr + x) * 4;
      out[i] = (nx * inv * 0.5 + 0.5) * 255;
      out[i + 1] = (ny * inv * 0.5 + 0.5) * 255;
      out[i + 2] = (inv * 0.5 + 0.5) * 255;
      out[i + 3] = 255;
    }
  }
}

function rrect(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
const clamp01 = (v: number) => v < 0 ? 0 : v > 1 ? 1 : v;
const u8 = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
const gray = (v: number) => { const c = u8(v); return `rgb(${c},${c},${c})`; };
const sstep = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/** Subtle Outer-Rim / Aurebesh-inspired segmented industrial stencil bar (reads sharp at any angle, never cheesy text). */
function drawGlyphBar(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, rnd: () => number) {
  let cx = x;
  const end = x + w;
  c.fillStyle = 'rgba(255,255,255,0.82)';
  while (cx + h * 0.6 < end) {
    const gw = h * (0.45 + rnd() * 0.75);
    const kind = Math.floor(rnd() * 5);
    if (kind === 0) { c.fillRect(cx, y, gw, h * 0.28); c.fillRect(cx, y, h * 0.26, h); c.fillRect(cx, y + h * 0.72, gw * 0.7, h * 0.28); }
    else if (kind === 1) { c.beginPath(); c.moveTo(cx, y + h); c.lineTo(cx + gw * 0.45, y); c.lineTo(cx + gw, y); c.lineTo(cx + gw * 0.65, y + h); c.closePath(); c.fill(); }
    else if (kind === 2) { c.fillRect(cx, y, gw, h * 0.26); c.fillRect(cx + gw * 0.35, y, h * 0.26, h); }
    else if (kind === 3) { c.fillRect(cx, y + h * 0.15, gw * 0.35, h * 0.7); c.fillRect(cx + gw * 0.55, y, gw * 0.35, h); }
    else { c.fillRect(cx, y, gw, h * 0.24); c.fillRect(cx, y + h * 0.42, gw * 0.8, h * 0.22); c.fillRect(cx, y + h * 0.76, gw, h * 0.24); }
    cx += gw + h * (0.32 + (rnd() < 0.22 ? 0.55 : 0));
  }
}

const hullCache = new Map<number, HullTex>();

export function hullTextures(size = 1024): HullTex {
  const hit = hullCache.get(size); if (hit) return hit;
  const S = size, k = S / 1024; const rnd = mulberry(9137); const N = new TNoise(4711);
  const canv = () => { const c = document.createElement('canvas'); c.width = c.height = S; return c.getContext('2d', { willReadFrequently: true })!; };
  const H = canv(), Dk = canv(), Hz = canv(), Em = canv(), Wr = canv(), Pt = canv(), Wd = canv(), Gr = canv();
  // Deep chamfered seam trough
  H.fillStyle = gray(34); H.fillRect(0, 0, S, S);
  Pt.fillStyle = 'rgb(128,128,128)'; Pt.fillRect(0, 0, S, S);
  for (const c of [Dk, Hz, Em, Wr, Wd, Gr]) { c.fillStyle = '#000'; c.fillRect(0, 0, S, S); }

  // ---- Staggered aerospace panel layout (recursive subdivision, 1/32 grid, clean proportions) ----
  const grid = S / 32;
  const panels: { x: number; y: number; w: number; h: number }[] = [];
  const split = (x: number, y: number, w: number, h: number, d: number) => {
    const stop = d >= 5 || (w <= grid * 3 && h <= grid * 3) || (d >= 2 && rnd() < 0.24);
    if (stop) { panels.push({ x, y, w, h }); return; }
    const vert = w > h * 1.15 ? rnd() < 0.84 : h > w * 1.15 ? rnd() < 0.16 : rnd() < 0.5;
    const len = vert ? w : h; const cells = Math.round(len / grid);
    if (cells < 3) { panels.push({ x, y, w, h }); return; }
    const c = Math.max(1, Math.min(cells - 1, Math.round(cells * (0.3 + rnd() * 0.4))));
    const t = c * grid;
    if (vert) { split(x, y, t, h, d + 1); split(x + t, y, w - t, h, d + 1); }
    else { split(x, y, w, t, d + 1); split(x, y + t, w, h - t, d + 1); }
  };
  split(0, 0, S, S, 0);

  const seam = Math.max(2, 2.8 * k);
  const drip = (x: number, y: number, len: number, alpha: number, w = 2.0) => {
    const g = Gr.createLinearGradient(x, y, x, y + len);
    g.addColorStop(0, `rgba(255,255,255,${alpha.toFixed(3)})`);
    g.addColorStop(0.35, `rgba(255,255,255,${(alpha * 0.55).toFixed(3)})`);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    Gr.strokeStyle = g; Gr.lineWidth = w * k; Gr.lineCap = 'round';
    Gr.beginPath(); Gr.moveTo(x, y); Gr.quadraticCurveTo(x + (rnd() - 0.5) * 2.5 * k, y + len * 0.5, x + (rnd() - 0.5) * 1.5 * k, y + len); Gr.stroke();
  };
  // True centered dome rivet (no baked fake directional offset -> physically accurate normals from every light angle!)
  const rivet = (x: number, y: number, r: number, flush = false, base = 158) => {
    if (flush) {
      H.fillStyle = gray(base - 48); H.beginPath(); H.arc(x, y, r * 1.25, 0, Math.PI * 2); H.fill();
      H.fillStyle = gray(base + 14); H.beginPath(); H.arc(x, y, r * 0.82, 0, Math.PI * 2); H.fill();
    } else {
      H.fillStyle = gray(base - 26); H.beginPath(); H.arc(x, y, r * 1.22, 0, Math.PI * 2); H.fill();
      const g = H.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, gray(248)); g.addColorStop(0.58, gray(216)); g.addColorStop(1, gray(base - 10));
      H.fillStyle = g; H.beginPath(); H.arc(x, y, r, 0, Math.PI * 2); H.fill();
    }
    Wd.fillStyle = 'rgba(255,255,255,0.65)'; Wd.beginPath(); Wd.arc(x, y, r * 0.95, 0, Math.PI * 2); Wd.fill();
    if (rnd() < 0.14) drip(x, y + r * 0.5, (10 + rnd() * 34) * k, 0.25 + rnd() * 0.4, 1.1 + rnd() * 1.4);
  };
  // Countersunk Dzus / slotted aerospace fastener
  const screw = (x: number, y: number, r: number, base = 158) => {
    H.fillStyle = gray(56); H.beginPath(); H.arc(x, y, r * 1.42, 0, Math.PI * 2); H.fill();
    const g = H.createRadialGradient(x, y, 0, x, y, r * 1.02);
    g.addColorStop(0, gray(base + 52)); g.addColorStop(0.8, gray(base + 28)); g.addColorStop(1, gray(95));
    H.fillStyle = g; H.beginPath(); H.arc(x, y, r * 1.02, 0, Math.PI * 2); H.fill();
    H.strokeStyle = gray(44); H.lineWidth = Math.max(1, r * 0.38);
    const a = rnd() * Math.PI;
    H.beginPath(); H.moveTo(x - Math.cos(a) * r * 0.78, y - Math.sin(a) * r * 0.78); H.lineTo(x + Math.cos(a) * r * 0.78, y + Math.sin(a) * r * 0.78); H.stroke();
    Wd.fillStyle = 'rgba(255,255,255,0.85)'; Wd.beginPath(); Wd.arc(x, y, r * 1.05, 0, Math.PI * 2); Wd.fill();
    Wr.fillStyle = 'rgba(255,255,255,0.32)'; Wr.beginPath(); Wr.arc(x, y, r * 1.75, 0, Math.PI * 2); Wr.fill();
  };
  // Rippled TIG weld bead along a panel edge
  const weldLine = (x0: number, y0: number, x1: number, y1: number) => {
    const len = Math.hypot(x1 - x0, y1 - y0), step = Math.max(2.2, 3.2 * k), n = Math.floor(len / step);
    for (let i = 0; i <= n; i++) {
      const t = i / Math.max(1, n), wx = x0 + (x1 - x0) * t, wy = y0 + (y1 - y0) * t, wr = (1.6 + rnd() * 0.55) * k;
      H.fillStyle = gray(196 + rnd() * 34); H.beginPath(); H.arc(wx, wy, wr, 0, Math.PI * 2); H.fill();
      Wd.fillStyle = 'rgba(255,255,255,0.72)'; Wd.beginPath(); Wd.arc(wx, wy, wr * 1.15, 0, Math.PI * 2); Wd.fill();
    }
  };

  for (const p of panels) {
    const base = 152 + (rnd() - 0.5) * 34;
    const x = p.x + seam / 2, y = p.y + seam / 2, w = p.w - seam, h = p.h - seam;
    // Per-panel "used-universe" tone (R) & roughness (G) variation (occasional replaced plate)
    const replaced = rnd() < 0.14;
    const pTone = u8(128 + (rnd() - 0.5) * (replaced ? 92 : 44));
    const pRough = u8(128 + (rnd() - 0.5) * (replaced ? 105 : 58));
    Pt.fillStyle = `rgb(${pTone},${pRough},128)`;
    Pt.fillRect(p.x, p.y, p.w, p.h);

    // Multi-step chamfered panel plate (crisp bevel for POM & specular edge highlights!)
    H.fillStyle = gray(base - 34); rrect(H, x, y, w, h, 2.8 * k); H.fill();
    H.fillStyle = gray(base - 12); rrect(H, x + 1.8 * k, y + 1.8 * k, w - 3.6 * k, h - 3.6 * k, 2.6 * k); H.fill();
    H.fillStyle = gray(base); rrect(H, x + 3.6 * k, y + 3.6 * k, w - 7.2 * k, h - 7.2 * k, 2.4 * k); H.fill();
    // Subtle edge-wear & seam grime drip
    Wr.strokeStyle = `rgba(255,255,255,${(0.24 + rnd() * 0.34).toFixed(2)})`;
    Wr.lineWidth = 1.6 * k; rrect(Wr, x + 1.2 * k, y + 1.2 * k, w - 2.4 * k, h - 2.4 * k, 2.5 * k); Wr.stroke();
    if (rnd() < 0.48 && w > 48 * k) {
      const nD = 1 + Math.floor(rnd() * 3);
      for (let d = 0; d < nD; d++) drip(x + (0.12 + rnd() * 0.76) * w, y + 1.5 * k, (16 + rnd() * Math.min(82, h * 0.7)) * k, 0.28 + rnd() * 0.42, 1.8 + rnd() * 2.6);
    }

    const big = w > 92 * k && h > 72 * k;
    const med = w > 54 * k && h > 44 * k;
    const r = rnd();
    const flush = rnd() < 0.45;
    // Rivet rows neatly inset along the panel perimeter
    if (rnd() < 0.68 && w > 38 * k && h > 32 * k) {
      const ins = 6.8 * k, step = (flush ? 14 : 12.5) * k, rr = (flush ? 2.0 : 2.15) * k;
      for (let t = x + ins; t < x + w - ins + 0.5; t += step) { rivet(t, y + ins, rr, flush, base); rivet(t, y + h - ins, rr, flush, base); }
      for (let t = y + ins + step; t < y + h - ins - step * 0.45; t += step) { rivet(x + ins, t, rr, flush, base); rivet(x + w - ins, t, rr, flush, base); }
    }
    if (replaced && rnd() < 0.65 && w > 55 * k) weldLine(x + 2 * k, y + 1.2 * k, x + w - 2 * k, y + 1.2 * k);

    if (big && r < 0.24) {
      // Recessed-gasket service access hatch with dual cam latches, Dzus screws & clean glyph stencil
      const hx = x + w * 0.16, hy = y + h * 0.18, hw = w * 0.68, hh = h * 0.64;
      H.fillStyle = gray(38); rrect(H, hx - 2.2 * k, hy - 2.2 * k, hw + 4.4 * k, hh + 4.4 * k, 5.5 * k); H.fill();
      H.fillStyle = gray(base + 14); rrect(H, hx + 1.8 * k, hy + 1.8 * k, hw - 3.6 * k, hh - 3.6 * k, 4.2 * k); H.fill();
      H.strokeStyle = gray(base + 30); H.lineWidth = 1.4 * k; rrect(H, hx + 3.2 * k, hy + 3.2 * k, hw - 6.4 * k, hh - 6.4 * k, 3.6 * k); H.stroke();
      Pt.fillStyle = `rgb(${u8(pTone + (rnd() - 0.5) * 32)},${u8(pRough - 16)},128)`;
      Pt.fillRect(hx + 2 * k, hy + 2 * k, hw - 4 * k, hh - 4 * k);
      for (const [sx, sy] of [[hx + 9 * k, hy + 9 * k], [hx + hw - 9 * k, hy + 9 * k], [hx + 9 * k, hy + hh - 9 * k], [hx + hw - 9 * k, hy + hh - 9 * k]]) screw(sx, sy, 2.5 * k, base);
      // Recessed flush latch handle
      const lw = Math.min(24 * k, hw * 0.28), lh = 8 * k;
      H.fillStyle = gray(46); rrect(H, hx + hw * 0.5 - lw / 2, hy + 4 * k, lw, lh, 2 * k); H.fill();
      H.fillStyle = gray(208); H.fillRect(hx + hw * 0.5 - lw * 0.34, hy + 6 * k, lw * 0.68, lh * 0.45);
      Wd.fillStyle = 'rgba(255,255,255,0.8)'; Wd.fillRect(hx + hw * 0.5 - lw * 0.34, hy + 6 * k, lw * 0.68, lh * 0.45);
      if (hw > 70 * k && hh > 48 * k) drawGlyphBar(Dk, hx + 16 * k, hy + hh * 0.52, hw - 32 * k, 6.2 * k, rnd);
      Wr.strokeStyle = 'rgba(255,255,255,0.48)'; Wr.lineWidth = 1.3 * k; rrect(Wr, hx + 1.5 * k, hy + 1.5 * k, hw - 3 * k, hh - 3 * k, 4 * k); Wr.stroke();
      drip(hx + hw * 0.5, hy + hh, (18 + rnd() * 28) * k, 0.38, 2.4);
    } else if (big && r < 0.44) {
      // Deep stamped cooling louvre bank (framed bezel + angled bevelled slats for strong POM depth!)
      const vx = x + w * 0.14, vy = y + h * 0.16, vw = w * 0.72, vh = h * 0.68;
      const horiz = w >= h * 0.85;
      const n = Math.max(4, Math.floor((horiz ? vh : vw) / (8.5 * k)));
      H.fillStyle = gray(base + 22); rrect(H, vx - 5 * k, vy - 5 * k, vw + 10 * k, vh + 10 * k, 4.5 * k); H.fill();
      H.fillStyle = gray(22); rrect(H, vx - 1.5 * k, vy - 1.5 * k, vw + 3 * k, vh + 3 * k, 3 * k); H.fill();
      for (let i = 0; i < n; i++) {
        const t = i / n;
        if (horiz) {
          const yy = vy + t * vh, sh = vh / n;
          const g = H.createLinearGradient(0, yy, 0, yy + sh);
          g.addColorStop(0, gray(18)); g.addColorStop(0.28, gray(42)); g.addColorStop(0.75, gray(172)); g.addColorStop(1, gray(218));
          H.fillStyle = g; H.fillRect(vx, yy + 0.8 * k, vw, Math.max(1.5, sh - 1.8 * k));
        } else {
          const xx = vx + t * vw, sw = vw / n;
          const g = H.createLinearGradient(xx, 0, xx + sw, 0);
          g.addColorStop(0, gray(18)); g.addColorStop(0.28, gray(42)); g.addColorStop(0.75, gray(172)); g.addColorStop(1, gray(218));
          H.fillStyle = g; H.fillRect(xx + 0.8 * k, vy, Math.max(1.5, sw - 1.8 * k), vh);
        }
      }
      Gr.fillStyle = 'rgba(255,255,255,0.42)'; rrect(Gr, vx, vy, vw, vh, 3 * k); Gr.fill();
      for (const [sx, sy] of [[vx - 2.5 * k, vy - 2.5 * k], [vx + vw + 2.5 * k, vy - 2.5 * k], [vx - 2.5 * k, vy + vh + 2.5 * k], [vx + vw + 2.5 * k, vy + vh + 2.5 * k]]) rivet(sx, sy, 1.5 * k, true, base + 18);
    } else if (big && r < 0.57) {
      // TRUE recessed honeycomb radiator grate (raised metal web, deep dark hex apertures!)
      const gx0 = x + 13 * k, gy0 = y + 13 * k, gw = w - 26 * k, gh = h - 26 * k, hr = 5.6 * k;
      H.fillStyle = gray(base + 20); rrect(H, gx0 - 3.5 * k, gy0 - 3.5 * k, gw + 7 * k, gh + 7 * k, 4 * k); H.fill();
      H.save(); rrect(H, gx0, gy0, gw, gh, 3 * k); H.clip();
      H.fillStyle = gray(142); H.fillRect(gx0, gy0, gw, gh);
      H.fillStyle = gray(20);
      for (let yy = gy0 - hr; yy < gy0 + gh + hr; yy += hr * 1.5) {
        for (let xx = gx0 - hr, c = 0; xx < gx0 + gw + hr; xx += hr * 1.732, c++) {
          const oy = (c & 1) * hr * 0.75;
          H.beginPath();
          for (let q = 0; q < 6; q++) { const a = q / 6 * Math.PI * 2 + Math.PI / 6; H.lineTo(xx + Math.cos(a) * hr * 0.72, yy + oy + Math.sin(a) * hr * 0.72); }
          H.closePath(); H.fill();
        }
      }
      H.restore();
      Wd.fillStyle = 'rgba(255,255,255,0.55)'; rrect(Wd, gx0, gy0, gw, gh, 3 * k); Wd.fill();
      Gr.fillStyle = 'rgba(255,255,255,0.38)'; rrect(Gr, gx0, gy0, gw, gh, 3 * k); Gr.fill();
    } else if (med && r < 0.69) {
      // Machined circular fuel/coolant filler port with 6 recessed bolts & subtle status indicator
      const cx = x + w / 2, cy = y + h / 2, R = Math.min(w, h) * 0.28;
      H.fillStyle = gray(36); H.beginPath(); H.arc(cx, cy, R * 1.08, 0, Math.PI * 2); H.fill();
      const g = H.createRadialGradient(cx, cy, R * 0.05, cx, cy, R * 0.92);
      g.addColorStop(0, gray(212)); g.addColorStop(0.55, gray(178)); g.addColorStop(0.75, gray(125)); g.addColorStop(1, gray(192));
      H.fillStyle = g; H.beginPath(); H.arc(cx, cy, R * 0.92, 0, Math.PI * 2); H.fill();
      for (let q = 0; q < 6; q++) { const a = q / 6 * Math.PI * 2; screw(cx + Math.cos(a) * R * 0.68, cy + Math.sin(a) * R * 0.68, 1.7 * k, base); }
      Wd.strokeStyle = 'rgba(255,255,255,0.75)'; Wd.lineWidth = 2.2 * k; Wd.beginPath(); Wd.arc(cx, cy, R * 0.86, 0, Math.PI * 2); Wd.stroke();
      drip(cx, cy + R * 0.9, (18 + rnd() * 34) * k, 0.45, 2.8);
      if (rnd() < 0.3) { Em.fillStyle = '#fff'; Em.beginPath(); Em.arc(cx, cy, R * 0.16, 0, Math.PI * 2); Em.fill(); }
    } else if (med && r < 0.82) {
      // Stamped stiffening beads / raised armor doubler plate
      const dx = x + w * 0.14, dy = y + h * 0.16, dw = w * 0.72, dh = h * 0.68;
      if (rnd() < 0.5) {
        H.fillStyle = gray(base + 28); rrect(H, dx, dy, dw, dh, 4.5 * k); H.fill();
        H.strokeStyle = gray(base - 24); H.lineWidth = 1.6 * k; rrect(H, dx - 1 * k, dy - 1 * k, dw + 2 * k, dh + 2 * k, 5 * k); H.stroke();
        for (let t = dx + 6 * k; t < dx + dw - 4 * k; t += 11 * k) { rivet(t, dy + 5 * k, 1.7 * k, false, base + 26); rivet(t, dy + dh - 5 * k, 1.7 * k, false, base + 26); }
      } else {
        const nRib = Math.max(2, Math.min(4, Math.floor(dh / (16 * k))));
        for (let i = 0; i < nRib; i++) {
          const ry = dy + (i + 0.5) * (dh / nRib) - 3.5 * k;
          H.fillStyle = gray(base - 22); rrect(H, dx - 1 * k, ry - 1 * k, dw + 2 * k, 9 * k, 4.5 * k); H.fill();
          H.fillStyle = gray(base + 34); rrect(H, dx + 1 * k, ry + 1 * k, dw - 2 * k, 5 * k, 2.5 * k); H.fill();
        }
      }
    } else if (med && r < 0.90) {
      // Recessed conduit trough with twin clamped hydraulic micro-lines (strictly inside panel!)
      const yy = y + h * 0.5, x0 = x + 12 * k, x1 = x + w - 12 * k;
      H.fillStyle = gray(34); rrect(H, x0, yy - 6.5 * k, x1 - x0, 13 * k, 3 * k); H.fill();
      for (const oy of [-2.4 * k, 2.4 * k]) {
        H.fillStyle = gray(188); H.fillRect(x0 + 2 * k, yy + oy - 1.3 * k, x1 - x0 - 4 * k, 2.6 * k);
        Wd.fillStyle = 'rgba(255,255,255,0.75)'; Wd.fillRect(x0 + 2 * k, yy + oy - 1.2 * k, x1 - x0 - 4 * k, 2.4 * k);
      }
      for (let cx = x0 + 14 * k; cx < x1 - 10 * k; cx += 24 * k) {
        H.fillStyle = gray(212); H.fillRect(cx - 2.5 * k, yy - 6 * k, 5 * k, 12 * k);
      }
      if (rnd() < 0.35) { Em.fillStyle = 'rgba(255,255,255,0.85)'; Em.fillRect(x0 + 6 * k, yy - 0.8 * k, x1 - x0 - 12 * k, 1.6 * k); }
    }

    // Restrained technical stencil markings & subtle registration ticks
    if (rnd() < 0.24 && w > 64 * k && h > 36 * k) {
      drawGlyphBar(Dk, x + 12 * k, y + h - 17 * k, Math.min(w - 24 * k, 58 * k), 5.2 * k, rnd);
    }
    if (rnd() < 0.065 && w > 76 * k && h > 36 * k) {
      const sh = 9.5 * k, sy = y + 11 * k, sx0 = x + 12 * k, sw = w - 24 * k;
      Hz.save(); Dk.save();
      Hz.beginPath(); Hz.rect(sx0, sy, sw, sh); Hz.clip();
      Dk.beginPath(); Dk.rect(sx0, sy, sw, sh); Dk.clip();
      for (let t = sx0 - sh; t < sx0 + sw + sh; t += sh * 1.4) {
        Hz.fillStyle = '#fff'; Hz.beginPath(); Hz.moveTo(t, sy + sh); Hz.lineTo(t + sh * 0.7, sy + sh); Hz.lineTo(t + sh * 1.4, sy); Hz.lineTo(t + sh * 0.7, sy); Hz.fill();
        Dk.fillStyle = '#fff'; Dk.beginPath(); Dk.moveTo(t + sh * 0.7, sy + sh); Dk.lineTo(t + sh * 1.4, sy + sh); Dk.lineTo(t + sh * 2.1, sy); Dk.lineTo(t + sh * 1.4, sy); Dk.fill();
      }
      Hz.restore(); Dk.restore();
    }
    // Crisp recessed status LEDs
    if (rnd() < 0.11 && w > 50 * k && h > 34 * k) {
      const nL = 2 + Math.floor(rnd() * 3);
      for (let i = 0; i < nL; i++) {
        const lx = x + w - 15 * k - i * 7.5 * k, ly = y + 14 * k;
        H.fillStyle = gray(48); H.beginPath(); H.arc(lx, ly, 2.8 * k, 0, Math.PI * 2); H.fill();
        Em.fillStyle = '#fff'; Em.beginPath(); Em.arc(lx, ly, 1.8 * k, 0, Math.PI * 2); Em.fill();
      }
    }
  }

  // ---- Wrap-around directional micro-scratches & deeper battle gouges ----
  for (let i = 0; i < 620; i++) {
    const x0 = rnd() * S, y0 = rnd() * S;
    // Bias half the scratches along airflow for believable high-speed sandblasting
    const a = i < 310 ? (rnd() - 0.5) * 0.45 + (rnd() < 0.5 ? 0 : Math.PI * 0.5) : rnd() * Math.PI * 2;
    const l = (8 + rnd() * 52) * k, alpha = 0.28 + rnd() * 0.55, lw = (0.5 + rnd() * 1.05) * k;
    const bend = (rnd() - 0.5) * 5 * k;
    for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
      if (x0 + ox < -l || x0 + ox > S + l || y0 + oy < -l || y0 + oy > S + l) continue;
      Wr.strokeStyle = `rgba(255,255,255,${alpha.toFixed(2)})`; Wr.lineWidth = lw;
      Wr.beginPath(); Wr.moveTo(x0 + ox, y0 + oy);
      Wr.quadraticCurveTo(x0 + ox + Math.cos(a) * l * 0.5 + bend, y0 + oy + Math.sin(a) * l * 0.5, x0 + ox + Math.cos(a) * l, y0 + oy + Math.sin(a) * l);
      Wr.stroke();
    }
  }
  for (let i = 0; i < 64; i++) {
    const x0 = rnd() * S, y0 = rnd() * S, a = rnd() * Math.PI * 2, l = (12 + rnd() * 44) * k;
    H.strokeStyle = gray(58 + rnd() * 34); H.lineWidth = (1.3 + rnd() * 1.6) * k; H.lineCap = 'round';
    H.beginPath(); H.moveTo(x0, y0); H.quadraticCurveTo(x0 + Math.cos(a) * l * 0.5 + 2.5 * k, y0 + Math.sin(a) * l * 0.5, x0 + Math.cos(a) * l, y0 + Math.sin(a) * l); H.stroke();
    Wr.strokeStyle = 'rgba(255,255,255,0.78)'; Wr.lineWidth = 1.6 * k;
    Wr.beginPath(); Wr.moveTo(x0, y0); Wr.lineTo(x0 + Math.cos(a) * l, y0 + Math.sin(a) * l); Wr.stroke();
  }

  // ---- Pixel passes: multi-scale normals, multi-radius AO, parallax height, per-panel variation ----
  const n = S * S;
  const read = (c: CanvasRenderingContext2D) => { const d = c.getImageData(0, 0, S, S).data; const o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = d[i * 4] / 255; return o; };
  const hRaw = read(H), dk = read(Dk), hz = read(Hz), em = read(Em), wr = read(Wr), wd = read(Wd), gr = read(Gr);
  const ptD = Pt.getImageData(0, 0, S, S).data;
  const brush = new Float32Array(S); for (let y = 0; y < S; y++) brush[y] = rnd() - 0.5;
  for (let y = 0; y < S; y++) {
    const v = y / S, row = y * S;
    for (let x = 0; x < S; x++) {
      const i = row + x, u = x / S;
      // Subtle micro-pitting & sheet-metal oil-canning in the height field
      const micro = (N.n(u, v, 64) - 0.5) * 0.022 + brush[y] * 0.008;
      hRaw[i] = clamp01(hRaw[i] - wr[i] * 0.065 + micro);
    }
  }
  const hFine = blur(hRaw, S, 1);
  const hMid = blur(hFine, S, Math.max(2, Math.round(4 * k)));
  const hWide = blur(hMid, S, Math.max(3, Math.round(11 * k)));
  const nrm = new Uint8Array(n * 4), mask = new Uint8Array(n * 4), dec = new Uint8Array(n * 4), det = new Uint8Array(n * 4);
  const sK = Math.max(1, k * 0.85);
  normalFromHeight(hRaw, S, 1.35 * sK, nrm, hFine, 1.15 * sK);

  for (let y = 0; y < S; y++) {
    const v = y / S, row = y * S, ym = ((y - 1 + S) % S) * S, yp = ((y + 1) % S) * S;
    for (let x = 0; x < S; x++) {
      const i = row + x, u = x / S, xm = (x - 1 + S) % S, xp = (x + 1) % S;
      const cavTight = clamp01(0.5 + (hRaw[i] - hMid[i]) * 3.1);
      const cavWide = clamp01(0.5 + (hFine[i] - hWide[i]) * 2.2);
      const ao = clamp01((0.24 + 0.76 * Math.min(1, cavTight * 1.82)) * (0.68 + 0.32 * Math.min(1, cavWide * 1.75)) * (0.58 + 0.42 * sstep(0.08, 0.52, hRaw[i])));
      const grad = Math.hypot(hFine[row + xp] - hFine[row + xm], hFine[yp + x] - hFine[ym + x]);
      const n1 = N.fbm(u, v, 8, 5), n2 = N.fbm(u + 0.37, v + 0.11, 24, 3);
      const edge = Math.min(1, grad * 9.5) * (cavTight > 0.49 ? 1 : 0.22);
      const wear = clamp01(edge * (0.36 + 1.15 * n1) + wr[i] * 0.88 + Math.max(0, n2 - 0.69) * 2.3);
      const streak = N.n2(u, v, 96, 6) * N.n2(u + 0.5, v, 24, 3);
      const flow = Math.max(0, N.n2(u + n1 * 0.014, v, 4, 88) - 0.44);
      const grime = clamp01((1 - cavTight) * 1.18 + gr[i] * 0.82 + Math.max(0, streak - 0.32) * 0.95 + (n1 - 0.5) * 0.28 + flow * 0.62);
      const tool = brush[y] * (0.32 + 0.68 * n2) + (N.n2(u, v, 192, 48) - 0.5) * 0.42;
      const pit = N.n2(u + 0.17, v + 0.08, 241, 173);
      const deep = sstep(0.71, 0.96, wear * 0.64 + wr[i] * 0.46 + Math.max(0, pit - 0.52) * 0.72);
      const pRough = (ptD[i * 4 + 1] / 255 - 0.5) * 0.28;
      const rough = clamp01(0.42 + pRough + (n2 - 0.5) * 0.56 + (1 - cavTight) * 0.32 - wr[i] * 0.2 + tool * 0.22 + deep * 0.12);
      const flake = clamp01(0.5 + pRough * 1.2 + (pit - 0.5) * 0.65);

      const o = i * 4;
      mask[o] = u8(Math.pow(ao, 1.12) * 255); mask[o + 1] = u8(rough * 255); mask[o + 2] = u8(wear * 255); mask[o + 3] = u8(grime * 255);
      dec[o] = u8(dk[i] * 255); dec[o + 1] = u8(hz[i] * 255); dec[o + 2] = u8(em[i] * 255);
      dec[o + 3] = u8(128 + tool * 165 + (n1 - 0.5) * 85);
      nrm[o + 3] = u8(deep * 255); // keep chip depth in normal.a!
      det[o] = u8(hFine[i] * 255);
      det[o + 1] = ptD[o]; // per-panel tone variation
      det[o + 2] = u8(flake * 255);
      det[o + 3] = u8(clamp01(wd[i] + edge * 0.35) * 255);
    }
  }
  const out: HullTex = { normal: dataTex(nrm, S), mask: dataTex(mask, S), decal: dataTex(dec, S), detail: dataTex(det, S) };
  hullCache.set(size, out);
  return out;
}

// ---------------- Dedicated pure-DataTexture metal PBR sets (no DOM, Node-testable!) ----------------
let metalCache: { brushed: PbrSet; cast: PbrSet; copper: PbrSet } | null = null;
export function metalTextures() {
  if (metalCache) return metalCache;
  const S = 512, n = S * S, N = new TNoise(6121), rnd = mulberry(6122);
  const rowA = new Float32Array(S), rowB = new Float32Array(S);
  for (let y = 0; y < S; y++) { rowA[y] = rnd() - 0.5; rowB[y] = rnd() - 0.5; }

  const mk = (kind: 'brushed' | 'cast' | 'copper'): PbrSet => {
    const h = new Float32Array(n), col = new Uint8Array(n * 4), rgh = new Uint8Array(n * 4), nrm = new Uint8Array(n * 4);
    for (let y = 0; y < S; y++) {
      const v = y / S, row = y * S;
      for (let x = 0; x < S; x++) {
        const u = x / S, i = row + x, o = i * 4;
        const m1 = N.fbm(u, v, 6, 4), m2 = N.fbm(u + 0.41, v + 0.19, 20, 3);
        const fine = N.n(u, v, 128);
        if (kind === 'brushed') {
          const streak = N.n2(u, v, 8, 192) * 0.62 + N.n2(u + 0.3, v, 24, 96) * 0.38 + rowA[y] * 0.22;
          const pit = Math.max(0, 0.22 - fine) * 2.2;
          const smudge = sstep(0.54, 0.84, m1);
          h[i] = clamp01(0.5 + (streak - 0.5) * 0.55 - pit * 0.45 + (m2 - 0.5) * 0.12);
          const lum = clamp01(0.84 + (streak - 0.5) * 0.22 - smudge * 0.16 - pit * 0.28 + (m2 - 0.5) * 0.08);
          col[o] = u8(lum * 246); col[o + 1] = u8(lum * 249); col[o + 2] = u8(lum * 255); col[o + 3] = 255;
          const rv = u8(clamp01(0.58 + (0.5 - streak) * 0.28 + smudge * 0.32 + pit * 0.35) * 255);
          rgh[o] = rgh[o + 1] = rgh[o + 2] = rv; rgh[o + 3] = 255;
        } else if (kind === 'cast') {
          const peb = N.n(u, v, 64) * 0.55 + fine * 0.45;
          const scale = sstep(0.38, 0.78, m1 * 0.65 + m2 * 0.35);
          const oil = sstep(0.66, 0.9, N.n2(u, v, 12, 6));
          h[i] = clamp01(0.45 + (peb - 0.5) * 0.62 + (m2 - 0.5) * 0.32 - oil * 0.08);
          const base = 0.72 + (peb - 0.5) * 0.24 + (scale - 0.5) * 0.28 - oil * 0.24;
          col[o] = u8(clamp01(base * 0.98) * 255); col[o + 1] = u8(clamp01(base * 1.0) * 255); col[o + 2] = u8(clamp01(base * 1.05) * 255); col[o + 3] = 255;
          const rv = u8(clamp01(0.76 + (0.5 - peb) * 0.24 + (1 - scale) * 0.16 - oil * 0.28) * 255);
          rgh[o] = rgh[o + 1] = rgh[o + 2] = rv; rgh[o + 3] = 255;
        } else {
          // Drawn/spun copper with subtle heat-temper bronze/violet oxidation & soot tarnish
          const spin = N.n2(u, v, 10, 160) * 0.65 + rowB[y] * 0.18 + m2 * 0.2;
          const temper = sstep(0.36, 0.82, m1 + (m2 - 0.5) * 0.35);
          const tarnish = sstep(0.62, 0.9, N.fbm(u + 0.13, v + 0.7, 12, 3));
          h[i] = clamp01(0.5 + (spin - 0.5) * 0.48 + (fine - 0.5) * 0.18 - tarnish * 0.12);
          // Warm bright copper -> roasted bronze -> faint violet-amber heat-tint -> dark oxidized crevice
          let r = 0.96 - temper * 0.18 - tarnish * 0.38;
          let g = 0.78 - temper * 0.22 - tarnish * 0.30;
          let b = 0.62 + (temper > 0.55 ? (temper - 0.55) * 0.28 : -temper * 0.1) - tarnish * 0.22;
          const s = 0.9 + (spin - 0.5) * 0.22;
          col[o] = u8(clamp01(r * s) * 255); col[o + 1] = u8(clamp01(g * s) * 255); col[o + 2] = u8(clamp01(b * s) * 255); col[o + 3] = 255;
          const rv = u8(clamp01(0.52 + (0.5 - spin) * 0.24 + temper * 0.16 + tarnish * 0.36) * 255);
          rgh[o] = rgh[o + 1] = rgh[o + 2] = rv; rgh[o + 3] = 255;
        }
      }
    }
    normalFromHeight(h, S, kind === 'cast' ? 1.85 : 1.05, nrm);
    return { map: dataTex(col, S, true), normal: dataTex(nrm, S), rough: dataTex(rgh, S) };
  };
  metalCache = { brushed: mk('brushed'), cast: mk('cast'), copper: mk('copper') };
  return metalCache;
}

// ---------------- Braided hydraulic hose PBR set (pure DataTexture) ----------------
let braidSetCache: PbrSet | null = null;
export function braidTextures(): PbrSet {
  if (braidSetCache) return braidSetCache;
  const S = 256, n = S * S, h = new Float32Array(n), col = new Uint8Array(n * 4), rgh = new Uint8Array(n * 4), nrm = new Uint8Array(n * 4);
  const N = new TNoise(303);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = x / S, v = y / S, i = y * S + x, o = i * 4;
    const pa = u * 8 + v * 4, pb = u * 8 - v * 4;
    const a = Math.abs(Math.sin(pa * Math.PI * 2)), b = Math.abs(Math.sin(pb * Math.PI * 2));
    // Fine individual filament strands inside each woven sleeve bundle
    const fa = 0.86 + 0.14 * Math.sin(pa * Math.PI * 16), fb = 0.86 + 0.14 * Math.sin(pb * Math.PI * 16);
    const overA = (Math.floor(u * 16 + v * 8) & 1) ? 1 : 0.56;
    const overB = (Math.floor(u * 16 - v * 8 + 64) & 1) ? 0.56 : 1;
    const hv = Math.max(a * overA * fa, b * overB * fb);
    const grime = N.fbm(u, v, 8, 3);
    h[i] = hv;
    const lum = clamp01(0.45 + hv * 0.62 - grime * 0.18);
    col[o] = u8(lum * 238); col[o + 1] = u8(lum * 240); col[o + 2] = u8(lum * 248); col[o + 3] = 255;
    const rv = u8(clamp01(0.88 - hv * 0.36 + (grime - 0.5) * 0.2) * 255);
    rgh[o] = rgh[o + 1] = rgh[o + 2] = rv; rgh[o + 3] = 255;
  }
  normalFromHeight(h, S, 1.9, nrm);
  braidSetCache = { map: dataTex(col, S, true), normal: dataTex(nrm, S), rough: dataTex(rgh, S) };
  return braidSetCache;
}
export function braidNormal() { return braidTextures().normal; }

// ---------------- 2×2 diagonal twill carbon-fiber PBR set (pure DataTexture) ----------------
let carbonSetCache: PbrSet | null = null;
export function carbonTextures(): PbrSet {
  if (carbonSetCache) return carbonSetCache;
  const S = 256, n = S * S, h = new Float32Array(n), col = new Uint8Array(n * 4), rgh = new Uint8Array(n * 4), nrm = new Uint8Array(n * 4);
  const noise = new TNoise(917);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = x / S, v = y / S, i = y * S + x, o = i * 4;
    const bend = noise.n2(u, v, 6, 4) - 0.5;
    const warp = (u * 14 + v * 7) * Math.PI * 2 + bend * 0.55;
    const weft = (v * 14 - u * 7) * Math.PI * 2 - bend * 0.65;
    const over = 0.5 + 0.5 * Math.cos((warp + weft) * 0.5);
    const tow = over * (0.5 + 0.5 * Math.sin(warp)) + (1 - over) * (0.5 + 0.5 * Math.sin(weft));
    const micro = 0.92 + 0.08 * Math.sin(over > 0.5 ? warp * 6 : weft * 6);
    h[i] = clamp01(tow * micro);
    // Low-contrast continuous graphite tone (never moirés into a bright grid at night!)
    const shade = 24 + 5 * bend + 11 * (tow - 0.5) + (over - 0.5) * 6;
    col[o] = u8(shade); col[o + 1] = u8(shade + 1); col[o + 2] = u8(shade + 5); col[o + 3] = 255;
    // Alternating warp/weft roughness creates authentic anisotropic carbon shimmer under HDRI light
    const rv = u8(clamp01(0.42 + (over - 0.5) * 0.34 + (1 - tow) * 0.22) * 255);
    rgh[o] = rgh[o + 1] = rgh[o + 2] = rv; rgh[o + 3] = 255;
  }
  normalFromHeight(h, S, 1.35, nrm);
  carbonSetCache = { map: dataTex(col, S, true), normal: dataTex(nrm, S), rough: dataTex(rgh, S) };
  return carbonSetCache;
}
export function carbonTexture() { return carbonTextures().map; }

// ---------------- Worn pebble-grain flight leather, ripstop suit fabric & organic skin (pure DataTexture) ----------------
let leatherCache: PbrSet | null = null;
export function leatherTextures(): PbrSet {
  if (leatherCache) return leatherCache;
  const S = 256, n = S * S, h = new Float32Array(n), col = new Uint8Array(n * 4), rgh = new Uint8Array(n * 4), nrm = new Uint8Array(n * 4);
  const N = new TNoise(1409);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = x / S, v = y / S, i = y * S + x, o = i * 4;
    const w = N.fbm(u, v, 6, 3);
    const peb = 1 - Math.abs(N.n(u + w * 0.04, v - w * 0.04, 32) * 2 - 1);
    const crease = Math.pow(Math.abs(N.fbm(u + 0.2, v + 0.5, 10, 3) * 2 - 1), 0.35);
    const scuff = sstep(0.56, 0.85, w);
    const hv = clamp01(peb * 0.52 + crease * 0.48);
    h[i] = hv;
    const r = (0.28 + scuff * 0.14) * (0.72 + hv * 0.38);
    const g = (0.18 + scuff * 0.10) * (0.70 + hv * 0.38);
    const b = (0.13 + scuff * 0.06) * (0.68 + hv * 0.36);
    col[o] = u8(r * 255); col[o + 1] = u8(g * 255); col[o + 2] = u8(b * 255); col[o + 3] = 255;
    const rv = u8(clamp01(0.78 - hv * 0.18 - scuff * 0.14 + (1 - crease) * 0.18) * 255);
    rgh[o] = rgh[o + 1] = rgh[o + 2] = rv; rgh[o + 3] = 255;
  }
  normalFromHeight(h, S, 1.55, nrm);
  leatherCache = { map: dataTex(col, S, true), normal: dataTex(nrm, S), rough: dataTex(rgh, S) };
  return leatherCache;
}

let fabricCache: PbrSet | null = null;
export function fabricTextures(): PbrSet {
  if (fabricCache) return fabricCache;
  const S = 256, n = S * S, h = new Float32Array(n), col = new Uint8Array(n * 4), rgh = new Uint8Array(n * 4), nrm = new Uint8Array(n * 4);
  const N = new TNoise(2207);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = x / S, v = y / S, i = y * S + x, o = i * 4;
    const twill = 0.5 + 0.5 * Math.sin((u * 48 + v * 48) * Math.PI * 2);
    const rip = ((x & 15) === 0 || (y & 15) === 0) ? 0.22 : 0;
    const fold = N.fbm(u, v, 6, 3);
    const hv = clamp01(0.35 + twill * 0.35 + rip + (fold - 0.5) * 0.28);
    h[i] = hv;
    const lum = clamp01(0.84 + (hv - 0.5) * 0.24 + (fold - 0.5) * 0.18);
    col[o] = col[o + 1] = col[o + 2] = u8(lum * 255); col[o + 3] = 255;
    const rv = u8(clamp01(0.84 - rip * 0.25 + (0.5 - fold) * 0.14) * 255);
    rgh[o] = rgh[o + 1] = rgh[o + 2] = rv; rgh[o + 3] = 255;
  }
  normalFromHeight(h, S, 1.15, nrm);
  fabricCache = { map: dataTex(col, S, true), normal: dataTex(nrm, S), rough: dataTex(rgh, S) };
  return fabricCache;
}

let skinTexCache: { normal: THREE.DataTexture; rough: THREE.DataTexture } | null = null;
export function skinTextures() {
  if (skinTexCache) return skinTexCache;
  const S = 256, n = S * S, h = new Float32Array(n), rgh = new Uint8Array(n * 4), nrm = new Uint8Array(n * 4);
  const N = new TNoise(5501);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = x / S, v = y / S, i = y * S + x, o = i * 4;
    const pore = N.n(u, v, 64) * 0.55 + N.n(u + 0.3, v + 0.1, 128) * 0.45;
    const soft = N.fbm(u, v, 10, 3);
    h[i] = clamp01(0.5 + (pore - 0.5) * 0.35 + (soft - 0.5) * 0.25);
    const rv = u8(clamp01(0.68 + (0.5 - pore) * 0.18 + (soft - 0.5) * 0.16) * 255);
    rgh[o] = rgh[o + 1] = rgh[o + 2] = rv; rgh[o + 3] = 255;
  }
  normalFromHeight(h, S, 0.65, nrm);
  skinTexCache = { normal: dataTex(nrm, S), rough: dataTex(rgh, S) };
  return skinTexCache;
}

// ---------------- Weathered hazard stripes PBR set ----------------
let hazardSetCache: PbrSet | null = null;
export function hazardTextures(): PbrSet {
  if (hazardSetCache) return hazardSetCache;
  const S = 512, n = S * S, N = new TNoise(515);
  const h = new Float32Array(n), col = new Uint8Array(n * 4), rgh = new Uint8Array(n * 4), nrm = new Uint8Array(n * 4);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = x / S, v = y / S, i = y * S + x, o = i * 4;
    const d = ((u + v) * 4) % 1;
    const stripe = sstep(0.48, 0.52, d) * (1 - sstep(0.98, 1.0, d)) + (1 - sstep(0.0, 0.02, d));
    const wear = N.fbm(u, v, 12, 4), grit = N.n(u, v, 96), streak = N.n2(u, v, 48, 6);
    const chip = sstep(0.68, 0.80, wear * 0.72 + grit * 0.36);
    const grime = clamp01(sstep(0.45, 0.88, streak) * 0.55 + (1 - Math.sin(v * Math.PI)) * 0.18);
    // Warm industrial amber-yellow vs. matte charcoal-black, chipped to bare steel
    let r = stripe > 0.5 ? 0.10 : 0.84, g = stripe > 0.5 ? 0.105 : 0.60, b = stripe > 0.5 ? 0.115 : 0.08;
    r *= 1 - grime * 0.52; g *= 1 - grime * 0.56; b *= 1 - grime * 0.58;
    r = r * (1 - chip) + 0.52 * chip; g = g * (1 - chip) + 0.54 * chip; b = b * (1 - chip) + 0.57 * chip;
    col[o] = u8(r * 255); col[o + 1] = u8(g * 255); col[o + 2] = u8(b * 255); col[o + 3] = 255;
    h[i] = clamp01(0.58 - chip * 0.28 + (grit - 0.5) * 0.14 + (stripe > 0.5 ? -0.02 : 0.02));
    const rv = u8(clamp01((stripe > 0.5 ? 0.64 : 0.50) + grime * 0.28 - chip * 0.22 + (grit - 0.5) * 0.12) * 255);
    rgh[o] = rgh[o + 1] = rgh[o + 2] = rv; rgh[o + 3] = 255;
  }
  normalFromHeight(h, S, 1.25, nrm);
  hazardSetCache = { map: dataTex(col, S, true), normal: dataTex(nrm, S), rough: dataTex(rgh, S) };
  return hazardSetCache;
}
export function hazardTexture() { return hazardTextures().map; }

// ---------------- Cockpit interior (stitched worn bolsters + crisp backlit avionics) ----------------
let interiorCache: { map: THREE.Texture; emissive: THREE.Texture; normal: THREE.DataTexture; rough: THREE.DataTexture } | null = null;
export function interiorTextures() {
  if (interiorCache) return interiorCache;
  const S = 1024; const rnd = mulberry(331); const N = new TNoise(337);
  const mkC = () => { const cv = document.createElement('canvas'); cv.width = cv.height = S; return cv; };
  const cv = mkC(), c = cv.getContext('2d')!;
  const ev = mkC(), e = ev.getContext('2d')!;
  const hv = mkC(), h = hv.getContext('2d', { willReadFrequently: true })!;
  const rv = mkC(), rg = rv.getContext('2d', { willReadFrequently: true })!;
  e.fillStyle = '#000'; e.fillRect(0, 0, S, S);
  h.fillStyle = gray(120); h.fillRect(0, 0, S, S);
  rg.fillStyle = gray(198); rg.fillRect(0, 0, S, S);
  c.fillStyle = '#261e19'; c.fillRect(0, 0, S, S);

  // Unequally spaced padded leather ribs with dark piping & subtle saddle stitching (zero bright stud lattice!)
  const y0 = Math.floor(S * 0.6);
  const edges = [0, 148, 356, 502, 691, 856, S];
  for (let i = 1; i < edges.length; i++) {
    const x = edges[i - 1], end = edges[i], w = end - x;
    const dye = c.createLinearGradient(x, 0, end, 0), pad = h.createLinearGradient(x, 0, end, 0), rGrad = rg.createLinearGradient(x, 0, end, 0);
    for (const [t, tint, level, rl] of [
      [0, '#1a1512', 78, 224], [0.06, '#2f251e', 128, 200], [0.18, '#46372c', 164, 176],
      [0.58, '#3f3128', 176, 168], [0.89, '#312620', 148, 194], [1, '#1a1512', 78, 224],
    ] as const) {
      dye.addColorStop(t, tint); pad.addColorStop(t, gray(level)); rGrad.addColorStop(t, gray(rl));
    }
    c.fillStyle = dye; c.fillRect(x, 0, w, y0);
    h.fillStyle = pad; h.fillRect(x, 0, w, y0);
    rg.fillStyle = rGrad; rg.fillRect(x, 0, w, y0);
    // Subtle dark-tan double stitch line beside each piping seam
    c.strokeStyle = '#5a463a'; c.lineWidth = 1.6; c.setLineDash([5, 5]);
    h.strokeStyle = gray(196); h.lineWidth = 1.6; h.setLineDash([5, 5]);
    for (const sx of [x + 8, end - 8]) {
      c.beginPath(); c.moveTo(sx, 0); c.lineTo(sx, y0); c.stroke();
      h.beginPath(); h.moveTo(sx, 0); h.lineTo(sx, y0); h.stroke();
    }
    c.setLineDash([]); h.setLineDash([]);
  }
  const wear = mulberry(801);
  for (let i = 0; i < 140; i++) {
    const x = wear() * S, y = wear() * y0, width = 5 + wear() * 36;
    c.strokeStyle = i % 3 ? '#100d0b2c' : '#8a654420'; c.lineWidth = 1.4;
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 4, y + width, x + width * 0.45, y + width * 1.6); c.stroke();
    h.strokeStyle = 'rgba(70,70,70,0.28)'; h.lineWidth = 1.2;
    h.beginPath(); h.moveTo(x, y); h.quadraticCurveTo(x + 4, y + width, x + width * 0.45, y + width * 1.6); h.stroke();
  }

  // Instrument & avionics panels (bottom 40 %): glossy recessed dial glass, satin painted bezels, crisp ticks & CRTs
  c.fillStyle = '#12151a'; c.fillRect(0, y0, S, S - y0);
  h.fillStyle = gray(95); h.fillRect(0, y0, S, S - y0);
  rg.fillStyle = gray(148); rg.fillRect(0, y0, S, S - y0);
  for (let px = 0; px < 4; px++) for (let py = 0; py < 2; py++) {
    const x = px * 256 + 10, y = y0 + 10 + py * 200, w = 236, hh = 180;
    c.fillStyle = '#1e232b'; rrect(c, x, y, w, hh, 8); c.fill();
    c.strokeStyle = '#434b59'; c.lineWidth = 3; rrect(c, x, y, w, hh, 8); c.stroke();
    h.fillStyle = gray(158); rrect(h, x, y, w, hh, 8); h.fill();
    rg.fillStyle = gray(118); rrect(rg, x, y, w, hh, 8); rg.fill();
    // Corner mounting screws
    for (const [sx, sy] of [[x + 10, y + 10], [x + w - 10, y + 10], [x + 10, y + hh - 10], [x + w - 10, y + hh - 10]]) {
      c.fillStyle = '#6f7885'; c.beginPath(); c.arc(sx, sy, 3.5, 0, 7); c.fill();
      h.fillStyle = gray(215); h.beginPath(); h.arc(sx, sy, 3.5, 0, 7); h.fill();
      rg.fillStyle = gray(75); rg.beginPath(); rg.arc(sx, sy, 3.5, 0, 7); rg.fill();
    }
    const kind = (px + py * 2) % 3;
    if (kind === 0) {
      // Three precision analog-digital turbine gauges with graduated tick marks & glossy glass
      for (let i = 0; i < 3; i++) {
        const gx = x + 44 + i * 74, gy = y + 76;
        c.fillStyle = '#080b10'; c.beginPath(); c.arc(gx, gy, 29, 0, 7); c.fill();
        c.strokeStyle = '#8b95a3'; c.lineWidth = 4; c.beginPath(); c.arc(gx, gy, 30, 0, 7); c.stroke();
        h.fillStyle = gray(205); h.beginPath(); h.arc(gx, gy, 32, 0, 7); h.fill();
        h.fillStyle = gray(72); h.beginPath(); h.arc(gx, gy, 27, 0, 7); h.fill();
        rg.fillStyle = gray(34); rg.beginPath(); rg.arc(gx, gy, 27, 0, 7); rg.fill();
        for (let tk = 0; tk <= 10; tk++) {
          const a = Math.PI * (0.78 + tk * 0.144), r0 = tk % 5 === 0 ? 18 : 21;
          e.strokeStyle = tk >= 8 ? '#ff4e36' : i === 1 ? '#ffb23d' : '#4ad8ff';
          e.lineWidth = tk % 5 === 0 ? 2 : 1.2;
          e.beginPath(); e.moveTo(gx + Math.cos(a) * r0, gy + Math.sin(a) * r0); e.lineTo(gx + Math.cos(a) * 25, gy + Math.sin(a) * 25); e.stroke();
        }
        const na = Math.PI * (0.95 + 1.05 * rnd());
        e.strokeStyle = '#fff5e6'; e.lineWidth = 2.2;
        e.beginPath(); e.moveTo(gx, gy); e.lineTo(gx + Math.cos(na) * 20, gy + Math.sin(na) * 20); e.stroke();
        e.fillStyle = '#ff7840'; e.beginPath(); e.arc(gx, gy, 3, 0, 7); e.fill();
      }
      // Lower segmented dual-turbine bargraph
      for (let b = 0; b < 12; b++) {
        const bx = x + 22 + b * 16;
        e.fillStyle = b > 9 ? '#ff4d38' : b > 7 ? '#ffba3b' : '#3ad6ff';
        if (b < 9) e.fillRect(bx, y + 132, 11, 8);
        if (b < 7) e.fillRect(bx, y + 146, 11, 8);
      }
    } else if (kind === 1) {
      // Recessed guarded toggle switches + indicator lamps + rotary trim dials
      for (let i = 0; i < 8; i++) {
        const tx = x + 26 + i * 26, ty = y + 36;
        c.fillStyle = '#0a0d12'; rrect(c, tx - 7, ty - 6, 14, 42, 3); c.fill();
        h.fillStyle = gray(82); rrect(h, tx - 7, ty - 6, 14, 42, 3); h.fill();
        const up = i % 2 === 0;
        c.fillStyle = '#cfd6e0'; c.fillRect(tx - 2, up ? ty : ty + 14, 4, 18);
        h.fillStyle = gray(235); h.fillRect(tx - 2, up ? ty : ty + 14, 4, 18);
        if (i === 0 || i === 7) { c.strokeStyle = '#c83e2b'; c.lineWidth = 2; c.strokeRect(tx - 8, ty - 8, 16, 46); }
        e.fillStyle = i % 3 === 0 ? '#ff5538' : i % 3 === 1 ? '#ffbe44' : '#3ef09a';
        e.beginPath(); e.arc(tx, ty + 49, 3.6, 0, 7); e.fill();
      }
      for (let d = 0; d < 4; d++) {
        const dx = x + 38 + d * 53, dy = y + 134;
        c.fillStyle = '#11151c'; c.beginPath(); c.arc(dx, dy, 16, 0, 7); c.fill();
        c.strokeStyle = '#737d8c'; c.lineWidth = 2.5; c.beginPath(); c.arc(dx, dy, 16, 0, 7); c.stroke();
        h.fillStyle = gray(220); h.beginPath(); h.arc(dx, dy, 15, 0, 7); h.fill();
        e.fillStyle = '#56e0ff'; e.fillRect(dx - 1, dy - 13, 2, 7);
      }
    } else {
      // Recessed CRT telemetry screen with reticle, dual waveform & crisp scanlines
      c.fillStyle = '#050a0d'; rrect(c, x + 16, y + 18, w - 32, hh - 52, 6); c.fill();
      h.fillStyle = gray(68); rrect(h, x + 16, y + 18, w - 32, hh - 52, 6); h.fill();
      rg.fillStyle = gray(28); rrect(rg, x + 16, y + 18, w - 32, hh - 52, 6); rg.fill();
      e.strokeStyle = 'rgba(56,225,180,0.22)'; e.lineWidth = 1;
      for (let gy = y + 28; gy < y + hh - 40; gy += 12) { e.beginPath(); e.moveTo(x + 22, gy); e.lineTo(x + w - 22, gy); e.stroke(); }
      e.strokeStyle = '#3effb8'; e.lineWidth = 2.2; e.beginPath();
      for (let i = 0; i <= 44; i++) {
        const xx = x + 22 + i * (w - 44) / 44;
        const yy = y + 72 + Math.sin(i * 0.55) * 18 * (0.4 + 0.6 * rnd());
        i ? e.lineTo(xx, yy) : e.moveTo(xx, yy);
      }
      e.stroke();
      e.strokeStyle = '#48c8ff'; e.lineWidth = 1.6; e.beginPath();
      for (let i = 0; i <= 44; i++) {
        const xx = x + 22 + i * (w - 44) / 44;
        const yy = y + 96 + Math.cos(i * 0.38) * 10;
        i ? e.lineTo(xx, yy) : e.moveTo(xx, yy);
      }
      e.stroke();
      drawGlyphBar(e, x + 24, y + hh - 24, w - 48, 7, rnd);
    }
  }
  const hd = h.getImageData(0, 0, S, S).data, rd = rg.getImageData(0, 0, S, S).data;
  const hh2 = new Float32Array(S * S), rOut = new Uint8Array(S * S * 4);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = y * S + x, o = i * 4;
    const grain = y < y0 ? (N.n(x / S, y / S, 96) - 0.5) * 0.08 : 0;
    hh2[i] = clamp01(hd[o] / 255 + grain);
    const rv0 = rd[o]; rOut[o] = rOut[o + 1] = rOut[o + 2] = rv0; rOut[o + 3] = 255;
  }
  const nrm = new Uint8Array(S * S * 4);
  normalFromHeight(blur(hh2, S, 1), S, 2.6, nrm);
  const mk = (cnv: HTMLCanvasElement) => {
    const t = new THREE.CanvasTexture(cnv);
    t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = podAniso;
    return track(t);
  };
  interiorCache = { map: mk(cv), emissive: mk(ev), normal: dataTex(nrm, S), rough: dataTex(rOut, S) };
  return interiorCache;
}
