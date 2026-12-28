import * as THREE from 'three';

/**
 * Procedural, tileable PBR texture sets for the podracers (generated once, shared by all pods).
 *  normal : tangent-space normal map (panel seams, rivets, hatches, vents, hex grates, scratches); A = depth of a bare-metal chip
 *  mask   : R = ambient occlusion, G = roughness, B = wear potential (chipped paint), A = grime
 *  decal  : R = dark stencil (labels / numbers / stripes), G = hazard yellow, B = emissive lights
 */
export interface HullTex { normal: THREE.DataTexture; mask: THREE.DataTexture; decal: THREE.DataTexture; height: THREE.DataTexture; }

function mulberry(a: number) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

class TNoise {
  v = new Float32Array(256 * 256);
  constructor(seed: number) { const r = mulberry(seed); for (let i = 0; i < this.v.length; i++) this.v[i] = r(); }
  /** Atlas coordinates live in [0,2), periods in [1,256]. Wrap once per
   * axis, not four times per neighbour for every octave of every texel. */
  n2(u: number, v: number, px: number, py: number) {
    const x = u * px, y = v * py; const ix = Math.floor(x), iy = Math.floor(y); const fx = x - ix, fy = y - iy;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const x0 = ix >= px ? ix-px : ix, x1 = x0+1 === px ? 0 : x0+1;
    const y0 = iy >= py ? iy-py : iy, y1 = y0+1 === py ? 0 : y0+1;
    const a = this.v[y0*256+x0], b = this.v[y0*256+x1], c = this.v[y1*256+x0], d = this.v[y1*256+x1];
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  }

  /** Rasterize a regular noise field one scanline at a time. The horizontal
   * cell and blend don't change across rows. Float64 keeps the exact old
   * interpolation order up to the final byte conversion. */
  rows(size: number, px: number, py: number, octaves = 1, du = 0, dv = 0) {
    const samples = new Float64Array(size);
    const layers = Array.from({ length: octaves }, (_, i) => {
      const width = px << i, height = py << i;
      const left = new Uint8Array(size), right = new Uint8Array(size), weight = new Float64Array(size);
      for (let x=0; x<size; x++) {
        const u = (x / size + du) * width, ix = Math.floor(u), f = u - ix;
        left[x] = ix % width; right[x] = (ix+1) % width;
        weight[x] = f*f*(3-2*f);
      }
      return { left, right, weight, height, gain: 1 / (1 << i) };
    });
    const norm = layers.reduce((a,b) => a + b.gain, 0);
    const source = this.v;
    return (row: number) => {
      samples.fill(0);
      for (const { left, right, weight, height, gain } of layers) {
        const y = (row / size + dv) * height, iy = Math.floor(y), f = y - iy;
        const y0 = (iy % height) * 256, y1 = ((iy + 1) % height) * 256, t = f*f*(3-2*f);
        for (let x=0; x<size; x++) {
          const s = weight[x], l = left[x], r = right[x];
          const a = source[y0+l], b = source[y0+r], c = source[y1+l], d = source[y1+r];
          samples[x] += (a + (b-a)*s + (c-a)*t + (a-b-c+d)*s*t) * gain;
        }
      }
      if (norm !== 1) for (let x=0; x<size; x++) samples[x] /= norm;
      return samples;
    };
  }
}

function blur(src: Float32Array, size: number, r: number) {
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

function dataTex(d: Uint8Array, size: number, srgb = false, aniso = 8) {
  const t = new THREE.DataTexture(d, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = aniso;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.needsUpdate = true;
  return t;
}

function normalFromHeight(h: Float32Array, size: number, strength: number, out: Uint8Array) {
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const xm = (x - 1 + size) % size, xp = (x + 1) % size, ym = ((y - 1 + size) % size) * size, yp = ((y + 1) % size) * size, yr = y * size;
    const gx = (h[ym + xp] + 2 * h[yr + xp] + h[yp + xp]) - (h[ym + xm] + 2 * h[yr + xm] + h[yp + xm]);
    const gy = (h[yp + xm] + 2 * h[yp + x] + h[yp + xp]) - (h[ym + xm] + 2 * h[ym + x] + h[ym + xp]);
    let nx = -gx * strength, ny = -gy * strength, nz = 1; const l = Math.sqrt(nx*nx + ny*ny + 1); nx /= l; ny /= l; nz /= l;
    const i = (yr + x) * 4; out[i] = (nx * 0.5 + 0.5) * 255; out[i + 1] = (ny * 0.5 + 0.5) * 255; out[i + 2] = (nz * 0.5 + 0.5) * 255; out[i + 3] = 255;
  }
}

function rrect(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
const gray = (v: number) => { const c = Math.max(0, Math.min(255, Math.round(v))); return `rgb(${c},${c},${c})`; };
const sstep = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

const LABELS = ['RADON-ULZER 620C', 'NO STEP', 'COLLOR PONDRAT', 'HIGH VOLTAGE', 'PLUG-F MAMMOTH', '⚠ HOT', 'BOONTA EVE', 'MK-IV', 'SERVICE', 'IGNITION', 'FUEL 3', 'BINDER COIL', 'QUADRALUX', 'DO NOT OPEN', 'TURBINE 2', '▲ LIFT', 'XR-7', 'MOTO-P', 'VOLT', 'REPULSOR'];

// ---------------- CI seam (3B-6a) ----------------
/** With `podTextureStub(true)` the four generators that draw on a canvas (hull, interior, hazard, carbon) return 4 x 4 `DataTexture`s with the same keys
 *  and a name instead: node has no canvas, and `tools/ci/shaderlimits.ts` counts what a material binds, not what it shows. Off by default, nothing is
 *  cached while it is on, the real caches stay as they were. Only `podMaterialList.ts` turns it on, and always off again. */
let stubbed = false;
export function podTextureStub(on: boolean) { stubbed = on; }
function stubTex(name: string, srgb = false, red = false): THREE.DataTexture {
  const t = red ? new THREE.DataTexture(new Uint8Array(16).fill(128), 4, 4, THREE.RedFormat) : new THREE.DataTexture(new Uint8Array(64).fill(128), 4, 4, THREE.RGBAFormat);
  t.name = name; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
  return t;
}

const hullCache = new Map<number, HullTex>();

export function hullTextures(size = 1024): HullTex {
  if (stubbed) return { normal: stubTex('Rumpf Relief'), mask: stubTex('Rumpf Maske'), decal: stubTex('Rumpf Decal', true), height: stubTex('Rumpf Höhe', false, true) };
  const hit = hullCache.get(size); if (hit) return hit;
  const S = size, k = S / 1024; const rnd = mulberry(9137); const N = new TNoise(4711);
  const canv = () => { const c = document.createElement('canvas'); c.width = c.height = S; return c.getContext('2d', { willReadFrequently: true })!; };
  const H = canv(), Dk = canv(), Hz = canv(), Em = canv(), Wr = canv();
  H.fillStyle = gray(46); H.fillRect(0, 0, S, S);
  for (const c of [Dk, Hz, Em, Wr]) { c.fillStyle = '#000'; c.fillRect(0, 0, S, S); }

  // ---- panel layout: recursive subdivision snapped to a 1/32 grid ----
  const grid = S / 32; const panels: { x: number; y: number; w: number; h: number }[] = [];
  const split = (x: number, y: number, w: number, h: number, d: number) => {
    const stop = d >= 6 || (w <= grid * 3 && h <= grid * 3) || (d > 1 && rnd() < 0.18);
    if (stop) { panels.push({ x, y, w, h }); return; }
    const vert = w > h ? rnd() < 0.8 : rnd() < 0.2;
    const len = vert ? w : h; const cells = Math.round(len / grid); if (cells < 2) { panels.push({ x, y, w, h }); return; }
    const c = Math.max(1, Math.min(cells - 1, Math.round(cells * (0.3 + rnd() * 0.4)))); const t = c * grid;
    if (vert) { split(x, y, t, h, d + 1); split(x + t, y, w - t, h, d + 1); } else { split(x, y, w, t, d + 1); split(x, y + t, w, h - t, d + 1); }
  };
  split(0, 0, S, S, 0);

  const seam = Math.max(2, 2.6 * k);
  const rivet = (x: number, y: number, r: number) => {
    const g = H.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
    g.addColorStop(0, gray(250)); g.addColorStop(0.7, gray(205)); g.addColorStop(1, gray(150)); H.fillStyle = g; H.beginPath(); H.arc(x, y, r, 0, Math.PI * 2); H.fill();
  };
  const screw = (x: number, y: number, r: number) => {
    H.fillStyle = gray(70); H.beginPath(); H.arc(x, y, r * 1.35, 0, 7); H.fill(); rivet(x, y, r);
    H.strokeStyle = gray(60); H.lineWidth = Math.max(1, r * 0.35); const a = rnd() * Math.PI; H.beginPath(); H.moveTo(x - Math.cos(a) * r * 0.8, y - Math.sin(a) * r * 0.8); H.lineTo(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8); H.stroke();
  };

  for (const p of panels) {
    const base = 150 + (rnd() - 0.5) * 36;
    const x = p.x + seam / 2, y = p.y + seam / 2, w = p.w - seam, h = p.h - seam;
    // pillowed panel: brighter centre, slightly lower rim
    H.fillStyle = gray(base - 14); rrect(H, x, y, w, h, 3 * k); H.fill();
    H.fillStyle = gray(base); rrect(H, x + 3 * k, y + 3 * k, w - 6 * k, h - 6 * k, 3 * k); H.fill();
    const big = w > 90 * k && h > 70 * k; const r = rnd();
    // rivet rows along the panel border
    if (rnd() < 0.5) {
      const ins = 7 * k, step = 13 * k, rr = 2.3 * k;
      for (let t = x + ins; t < x + w - ins; t += step) { rivet(t, y + ins, rr); rivet(t, y + h - ins, rr); }
      for (let t = y + ins + step; t < y + h - ins - step * 0.5; t += step) { rivet(x + ins, t, rr); rivet(x + w - ins, t, rr); }
    }
    if (big && r < 0.22) {
      // access hatch with screws + label
      const hx = x + w * 0.16, hy = y + h * 0.18, hw = w * 0.68, hh = h * 0.64;
      H.strokeStyle = gray(52); H.lineWidth = 2.4 * k; rrect(H, hx, hy, hw, hh, 6 * k); H.stroke();
      H.fillStyle = gray(base + 10); rrect(H, hx + 2 * k, hy + 2 * k, hw - 4 * k, hh - 4 * k, 5 * k); H.fill();
      for (const [sx, sy] of [[hx + 8 * k, hy + 8 * k], [hx + hw - 8 * k, hy + 8 * k], [hx + 8 * k, hy + hh - 8 * k], [hx + hw - 8 * k, hy + hh - 8 * k]]) screw(sx, sy, 2.6 * k);
      if (hw > 80 * k) { Dk.fillStyle = '#fff'; Dk.font = `bold ${Math.round(10 * k)}px monospace`; Dk.textBaseline = 'middle'; Dk.fillText(LABELS[Math.floor(rnd() * LABELS.length)], hx + 14 * k, hy + hh / 2, hw - 28 * k); }
    } else if (big && r < 0.42) {
      // louvre vents
      const vx = x + w * 0.12, vy = y + h * 0.15, vw = w * 0.76, vh = h * 0.7; const horiz = rnd() < 0.6; const n = Math.max(3, Math.floor((horiz ? vh : vw) / (9 * k)));
      H.fillStyle = gray(60); rrect(H, vx - 3 * k, vy - 3 * k, vw + 6 * k, vh + 6 * k, 4 * k); H.fill();
      for (let i = 0; i < n; i++) {
        const t = i / n;
        if (horiz) { const yy = vy + t * vh; const g = H.createLinearGradient(0, yy, 0, yy + vh / n); g.addColorStop(0, gray(30)); g.addColorStop(0.55, gray(120)); g.addColorStop(1, gray(200)); H.fillStyle = g; H.fillRect(vx, yy + 1, vw, vh / n - 2 * k); }
        else { const xx = vx + t * vw; const g = H.createLinearGradient(xx, 0, xx + vw / n, 0); g.addColorStop(0, gray(30)); g.addColorStop(0.55, gray(120)); g.addColorStop(1, gray(200)); H.fillStyle = g; H.fillRect(xx + 1, vy, vw / n - 2 * k, vh); }
      }
    } else if (big && r < 0.56) {
      // hex grate
      const gx0 = x + 8 * k, gy0 = y + 8 * k, gw = w - 16 * k, gh = h - 16 * k; const hr = 6 * k;
      H.save(); rrect(H, gx0, gy0, gw, gh, 4 * k); H.clip(); H.fillStyle = gray(40); H.fillRect(gx0, gy0, gw, gh);
      H.fillStyle = gray(170);
      for (let yy = gy0; yy < gy0 + gh + hr; yy += hr * 1.5) for (let xx = gx0, c = 0; xx < gx0 + gw + hr; xx += hr * 1.732, c++) {
        const oy = (c % 2) * hr * 0.75; H.beginPath(); for (let q = 0; q < 6; q++) { const a = q / 6 * Math.PI * 2 + Math.PI / 6; H.lineTo(xx + Math.cos(a) * hr * 0.78, yy + oy + Math.sin(a) * hr * 0.78); } H.closePath(); H.fill();
      }
      H.restore();
    } else if (r < 0.66 && w > 40 * k && h > 40 * k) {
      // circular port / filler cap
      const cx = x + w / 2, cy = y + h / 2, R = Math.min(w, h) * 0.3;
      H.strokeStyle = gray(50); H.lineWidth = 3 * k; H.beginPath(); H.arc(cx, cy, R, 0, 7); H.stroke();
      const g = H.createRadialGradient(cx, cy, R * 0.1, cx, cy, R * 0.85); g.addColorStop(0, gray(215)); g.addColorStop(1, gray(165)); H.fillStyle = g; H.beginPath(); H.arc(cx, cy, R * 0.82, 0, 7); H.fill();
      for (let q = 0; q < 6; q++) { const a = q / 6 * Math.PI * 2; screw(cx + Math.cos(a) * R * 0.62, cy + Math.sin(a) * R * 0.62, 1.8 * k); }
      if (rnd() < 0.35) { Em.fillStyle = '#fff'; Em.beginPath(); Em.arc(cx, cy, R * 0.18, 0, 7); Em.fill(); }
    } else if (r < 0.76 && w > 50 * k) {
      // raised doubler plate
      const dx = x + w * 0.1, dy = y + h * 0.1, dw = w * 0.8, dh = h * 0.8;
      H.fillStyle = gray(base + 26); rrect(H, dx, dy, dw, dh, 5 * k); H.fill();
      for (let t = dx + 6 * k; t < dx + dw - 4 * k; t += 11 * k) { rivet(t, dy + 5 * k, 1.9 * k); rivet(t, dy + dh - 5 * k, 1.9 * k); }
    }
    // stencilled labels / numbers
    if (rnd() < 0.2 && w > 60 * k && h > 24 * k) {
      Dk.fillStyle = '#fff'; Dk.font = `bold ${Math.round((8 + rnd() * 6) * k)}px monospace`; Dk.textBaseline = 'top';
      Dk.fillText(rnd() < 0.5 ? LABELS[Math.floor(rnd() * LABELS.length)] : `${Math.floor(rnd() * 90 + 10)}-${String.fromCharCode(65 + Math.floor(rnd() * 26))}`, x + 6 * k, y + h - 18 * k, w - 12 * k);
    }
    // hazard stripe strip
    if (rnd() < 0.08 && w > 70 * k) {
      const sh = 11 * k, sy = y + 4 * k;
      Hz.save(); Dk.save(); Hz.beginPath(); Hz.rect(x + 4 * k, sy, w - 8 * k, sh); Hz.clip(); Dk.beginPath(); Dk.rect(x + 4 * k, sy, w - 8 * k, sh); Dk.clip();
      for (let t = x - sh; t < x + w + sh; t += sh * 1.4) { Hz.fillStyle = '#fff'; Hz.beginPath(); Hz.moveTo(t, sy + sh); Hz.lineTo(t + sh * 0.7, sy + sh); Hz.lineTo(t + sh * 1.4, sy); Hz.lineTo(t + sh * 0.7, sy); Hz.fill(); Dk.fillStyle = '#fff'; Dk.beginPath(); Dk.moveTo(t + sh * 0.7, sy + sh); Dk.lineTo(t + sh * 1.4, sy + sh); Dk.lineTo(t + sh * 2.1, sy); Dk.lineTo(t + sh * 1.4, sy); Dk.fill(); }
      Hz.restore(); Dk.restore();
    }
    // status LEDs
    if (rnd() < 0.12 && w > 40 * k) { const n = 2 + Math.floor(rnd() * 4); for (let i = 0; i < n; i++) { const lx = x + w - 10 * k - i * 8 * k, ly = y + 9 * k; H.fillStyle = gray(70); H.beginPath(); H.arc(lx, ly, 3 * k, 0, 7); H.fill(); Em.fillStyle = '#fff'; Em.beginPath(); Em.arc(lx, ly, 2.1 * k, 0, 7); Em.fill(); } }
    // glowing conduit groove
    if (rnd() < 0.06 && w > 80 * k && h > 40 * k) {
      const yy = y + h * (0.3 + rnd() * 0.4); H.strokeStyle = gray(40); H.lineWidth = 5 * k; H.lineJoin = 'round';
      const pts: [number, number][] = [[x + 8 * k, yy], [x + w * 0.4, yy], [x + w * 0.5, yy - 10 * k], [x + w - 8 * k, yy - 10 * k]];
      for (const c of [H, Em]) { c.beginPath(); pts.forEach(([a, b], i) => (i ? c.lineTo(a, b) : c.moveTo(a, b))); }
      H.stroke(); Em.strokeStyle = '#fff'; Em.lineWidth = 2 * k; Em.lineJoin = 'round'; Em.stroke();
    }
  }
  // ---- service hardware drawn on top of the livery: inset covers, gaskets, latches, grommets, cable runs ----
  for (let i = 0; i < 42; i++) {
    const w = (20 + rnd() * 64) * k, h = (12 + rnd() * 38) * k, x = rnd() * (S - w), y = rnd() * (S - h);
    H.save();
    H.fillStyle = gray(35 + rnd() * 18); rrect(H, x - 3 * k, y - 3 * k, w + 6 * k, h + 6 * k, 4 * k); H.fill();
    H.fillStyle = gray(128 + rnd() * 46); rrect(H, x + 1.5 * k, y + 1.5 * k, w - 3 * k, h - 3 * k, 3 * k); H.fill();
    H.strokeStyle = gray(188 + rnd() * 38); H.lineWidth = 1.4 * k; rrect(H, x + 4 * k, y + 4 * k, w - 8 * k, h - 8 * k, 2.5 * k); H.stroke();
    H.strokeStyle = gray(62); H.lineWidth = 1.2 * k; rrect(H, x - k, y - k, w + 2 * k, h + 2 * k, 3 * k); H.stroke();
    if (w > 34 * k && h > 20 * k) {
      Dk.fillStyle = '#fff'; Dk.font = `600 ${Math.max(8, Math.round(7.4 * k))}px monospace`; Dk.textBaseline = 'middle';
      Dk.fillText(LABELS[Math.floor(rnd() * LABELS.length)], x + 9 * k, y + h * 0.52, w - 18 * k);
    }
    for (const [sx, sy] of [[x + 6 * k, y + 6 * k], [x + w - 6 * k, y + 6 * k], [x + 6 * k, y + h - 6 * k], [x + w - 6 * k, y + h - 6 * k]]) screw(sx, sy, 2.1 * k);
    H.fillStyle = gray(54); rrect(H, x + w * 0.42, y - 3 * k, w * 0.22, 5 * k, 1.6 * k); H.fill();
    H.fillStyle = gray(203); H.fillRect(x + w * 0.47, y - 1.5 * k, w * 0.055, 6.2 * k);
    H.fillRect(x + w * 0.47 + w * 0.07, y - 1.5 * k, w * 0.055, 6.2 * k);
    Wr.strokeStyle = `rgba(255,255,255,${0.34 + rnd() * 0.28})`; Wr.lineWidth = 1.1 * k;
    Wr.strokeRect(x + k, y + k, w - 2 * k, h - 2 * k);
    H.restore();
  }
  for (let i = 0; i < 76; i++) {
    const x = rnd() * S, y = rnd() * S, r = (1.2 + rnd() * 2.5) * k;
    screw(x, y, r);
    Wr.fillStyle = `rgba(255,255,255,${0.1 + rnd() * 0.2})`; Wr.beginPath(); Wr.arc(x, y, r * 2, 0, 7); Wr.fill();
  }
  for (let i = 0; i < 27; i++) {
    const w = (26 + rnd() * 54) * k, h = (12 + rnd() * 18) * k, x = rnd() * (S - w), y = rnd() * (S - h), n = 4 + Math.floor(h / (4 * k));
    H.fillStyle = gray(46); rrect(H, x - 2 * k, y - 2 * k, w + 4 * k, h + 4 * k, 3 * k); H.fill();
    for (let j = 0; j < n; j++) {
      const yy = y + j * h / n;
      const g = H.createLinearGradient(0, yy, 0, yy + h / n); g.addColorStop(0, gray(37)); g.addColorStop(0.64, gray(122)); g.addColorStop(1, gray(205));
      H.fillStyle = g; H.fillRect(x + 2 * k, yy + k, w - 4 * k, Math.max(1, h / n - 2 * k));
    }
    H.strokeStyle = gray(190); H.lineWidth = 1.1 * k; H.strokeRect(x - k, y - k, w + 2 * k, h + 2 * k);
  }
  for (let i = 0; i < 16; i++) {
    const x0 = rnd() * S, y0 = rnd() * S, bend = (rnd() - 0.5) * 34 * k, len = (55 + rnd() * 170) * k;
    const draw = (c: CanvasRenderingContext2D, style: string, width: number) => {
      c.strokeStyle = style; c.lineWidth = width; c.lineCap = 'round';
      c.beginPath(); c.moveTo(x0 - len / 2, y0); c.bezierCurveTo(x0 + len * 0.03, y0 + bend, x0 + len * 0.2, y0 + bend, x0 + len / 2, y0 + bend * 0.45); c.stroke();
    };
    draw(H, gray(38), 7 * k); draw(H, gray(161 + rnd() * 45), 2.2 * k);
    for (let j = 0; j < 4; j++) {
      const fx = x0 - len / 2 + (j + 1) * len / 5, fy = y0 + Math.sin((j + 1) * 0.55) * bend * 0.7;
      H.fillStyle = gray(60); H.fillRect(fx - 3 * k, fy - 2 * k, 6 * k, 12 * k);
      screw(fx, fy + 7 * k, 1.5 * k);
    }
  }
  // Oil runs and rain-cut streaks start below fasteners and gaskets.
  for (let i = 0; i < 34; i++) {
    const x = rnd() * S, y = rnd() * S, len = (12 + rnd() * 76) * k;
    const g = H.createLinearGradient(x, y, x + 2 * k, y + len); g.addColorStop(0, 'rgba(30,30,29,.62)'); g.addColorStop(1, 'rgba(30,30,29,0)');
    H.strokeStyle = g; H.lineWidth = (1.1 + rnd() * 3.2) * k; H.beginPath(); H.moveTo(x, y); H.quadraticCurveTo(x + 4 * k, y + len * 0.46, x + 1.5 * k, y + len); H.stroke();
  }
  // scratches (wear + slightly lower height), drawn wrap-around
  for (let i = 0; i < 640; i++) {
    const x0 = rnd() * S, y0 = rnd() * S, a = rnd() * Math.PI * 2, l = (10 + rnd() * 50) * k;
    for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
      if (x0 + ox < -l || x0 + ox > S + l || y0 + oy < -l || y0 + oy > S + l) continue;
      Wr.strokeStyle = `rgba(255,255,255,${0.35 + rnd() * 0.5})`; Wr.lineWidth = (0.6 + rnd() * 1.1) * k;
      Wr.beginPath(); Wr.moveTo(x0 + ox, y0 + oy); Wr.quadraticCurveTo(x0 + ox + Math.cos(a) * l * 0.5 + (rnd() - 0.5) * 6 * k, y0 + oy + Math.sin(a) * l * 0.5, x0 + ox + Math.cos(a) * l, y0 + oy + Math.sin(a) * l); Wr.stroke();
    }
  }
  // Deeper gouges cut into the skin; they catch the next highlight along their lower lip.
  for (let i = 0; i < 54; i++) {
    const x0 = rnd() * S, y0 = rnd() * S, a = rnd() * Math.PI * 2, l = (12 + rnd() * 44) * k;
    H.strokeStyle = gray(65 + rnd() * 34); H.lineWidth = (1.4 + rnd() * 1.7) * k; H.lineCap = 'round';
    H.beginPath(); H.moveTo(x0, y0); H.quadraticCurveTo(x0 + Math.cos(a) * l * 0.5 + 3 * k, y0 + Math.sin(a) * l * 0.5, x0 + Math.cos(a) * l, y0 + Math.sin(a) * l); H.stroke();
    Wr.strokeStyle = 'rgba(255,255,255,.7)'; Wr.lineWidth = 1.6 * k; Wr.beginPath(); Wr.moveTo(x0, y0); Wr.lineTo(x0 + Math.cos(a) * l, y0 + Math.sin(a) * l); Wr.stroke();
  }

  // ---- pixel passes ----
  const n = S * S;
  const read = (c: CanvasRenderingContext2D) => { const d = c.getImageData(0, 0, S, S).data; const o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = d[i * 4] / 255; return o; };
  const hRaw = read(H), dk = read(Dk), hz = read(Hz), em = read(Em), wr = read(Wr);
  for (let i = 0; i < n; i++) hRaw[i] -= wr[i] * 0.083;
  const hS = blur(hRaw, S, 1);
  const hB = blur(blur(hRaw, S, Math.max(2, Math.round(6 * k))), S, Math.max(2, Math.round(6 * k)));
  const nrm = new Uint8Array(n * 4), mask = new Uint8Array(n * 4), dec = new Uint8Array(n * 4), heights = new Uint8Array(n);
  normalFromHeight(hS, S, 1.87 * Math.max(1, k * 0.8), nrm);
  // Rolled alloy: parallel machining lines broken by the seams. Bake into existing channels, including spare decal alpha.
  const brush = new Float32Array(S); for (let y = 0; y < S; y++) brush[y] = rnd() - 0.5;
  const coarse = N.rows(S,8,8,5), fine = N.rows(S,24,24,3,0.37,0.11);
  const across = N.rows(S,96,6), along = N.rows(S,24,3,1,0.5), pits = N.rows(S,241,173,1,0.17,0.08);
  for (let y=0; y<S; y++) {
    const coarseRow = coarse(y), fineRow = fine(y), crossRow = across(y), streakRow = along(y), pitRow = pits(y);
    for (let x=0; x<S; x++) {
      const i = y * S + x; const u = x / S, v = y / S;
      const cav = Math.max(0, Math.min(1, 0.5 + (hRaw[i] - hB[i]) * 2.6));
      const ao = 0.24 + 0.76 * Math.min(1, cav * 1.93);
      const xm = (x - 1 + S) % S, xp = (x + 1) % S, ym = ((y - 1 + S) % S) * S, yp = ((y + 1) % S) * S;
      const grad = Math.sqrt((hS[y * S + xp] - hS[y * S + xm])**2 + (hS[yp + x] - hS[ym + x])**2);
      const n1 = coarseRow[x], n2 = fineRow[x];
      const edge = Math.min(1, grad * 9) * (cav > 0.5 ? 1 : 0.25);
      let wear = edge * (0.35 + 1.1 * n1) + wr[i] * 0.85 + Math.max(0, n2 - 0.7) * 2.2;
      wear = Math.max(0, Math.min(1, wear));
      const streak = crossRow[x] * streakRow[x];
      const flow = Math.max(0, N.n2(u + n1 * 0.014, v, 3, 92) - 0.43);
      const grime = Math.max(0, Math.min(1, (1 - cav) * 1.12 + Math.max(0, streak - 0.31) * 1.05 + (n1 - 0.5) * 0.33 + flow * 0.72));
      const tool = brush[y] * (0.28 + 0.72 * n2) + (rnd() - 0.5) * 0.35;
      const pit = pitRow[x];
      const deep = sstep(0.735, 0.973, wear * 0.61 + wr[i] * 0.45 + Math.max(0, pit - 0.53) * 0.7);
      // Exposed lips polish with use. Oxide and deposited dirt scatter light in recesses.
      const polish = edge * (0.18 + n1 * 0.2);
      const oxide = sstep(0.48, 0.85, grime * 0.54 + pit * 0.23 + flow * 0.67 + streak * 0.48);
      const rough = Math.max(0.08, Math.min(1, 0.38 + (n2 - 0.5) * 0.77 + (1 - cav) * 0.29 - wr[i] * 0.17 + tool * 0.24 + oxide * 0.31 - polish));
      heights[i] = Math.max(0, Math.min(255, (hS[i] * 0.8 + hRaw[i] * 0.2 - deep * 0.16) * 255));
      mask[i * 4] = Math.pow(ao, 1.09) * 255; mask[i * 4 + 1] = rough * 255; mask[i * 4 + 2] = wear * 255; mask[i * 4 + 3] = grime * 255;
      dec[i * 4] = dk[i] * 255; dec[i * 4 + 1] = hz[i] * 255; dec[i * 4 + 2] = em[i] * 255;
      dec[i * 4 + 3] = Math.max(0, Math.min(255, 128 + tool * 151 + (n1 - 0.5) * 97 - oxide * 62 + polish * 57));
      nrm[i * 4 + 3] = Math.max(0, Math.min(255, deep * 255));
    }
  }
  const height = dataTex(heights, S); height.format = THREE.RedFormat;
  const out: HullTex = { normal: dataTex(nrm, S), mask: dataTex(mask, S), decal: dataTex(dec, S), height };
  hullCache.set(size, out);
  return out;
}

/** Rolled stock for pipes and bare mechanisms. Unlike the cowling, narrow
 * pipes must not inherit whole access hatches or decals from the hull UVs. */
let stock: { normal: THREE.DataTexture; finish: THREE.DataTexture } | undefined;
export function millFinish() {
  if (stock) return stock;
  const size = 512, random = mulberry(10568), noise = new TNoise(883);
  const height = new Float32Array(size*size), finish = new Uint8Array(size*size*4);
  for (let y=0; y<size; y++) {
    const lathe = (random()-0.5) * 0.13;
    for (let x=0; x<size; x++) {
      const u = x/size, v = y/size, i = y*size + x;
      const oil = noise.n2(u,v,6,11), scratch = noise.n2(u,v,13,221);
      const dust = noise.n2(u,v,83,65);
      const grain = (scratch - 0.5) * 0.21 + lathe + (random()-0.5) * 0.04;
      const pit = sstep(0.8, 1, dust) * oil;
      height[i] = grain - pit * 0.42;
      finish[4*i] = 254 - Math.floor(45 * oil + 87 * pit);
      finish[4*i+1] = Math.max(60, Math.min(255, 97 + 107 * oil + 176 * grain + 46 * pit));
      finish[4*i+2] = 254 - Math.floor(128 * pit + 40 * oil);
      finish[4*i+3] = Math.round(255 * sstep(0.07, 1.04,
        1.03 - 0.49 * oil - 0.37 * pit + 0.18 * grain - 0.19 * dust));
    }
  }
  const normal = new Uint8Array(finish.length); normalFromHeight(height, size, 0.84, normal);
  return stock = { normal: dataTex(normal,size), finish: dataTex(finish,size) };
}

// ---------------- cockpit interior (bolsters + instrument panels) ----------------
let interiorCache: { map: THREE.Texture; emissive: THREE.Texture; normal: THREE.DataTexture } | null = null;
export function interiorTextures() {
  if (stubbed) return { map: stubTex('Cockpit Farbe', true) as THREE.Texture, emissive: stubTex('Cockpit Glut', true) as THREE.Texture, normal: stubTex('Cockpit Relief') };
  if (interiorCache) return interiorCache;
  const S = 1024; const rnd = mulberry(331);
  const cv = document.createElement('canvas'); cv.width = cv.height = S; const c = cv.getContext('2d')!;
  const ev = document.createElement('canvas'); ev.width = ev.height = S; const e = ev.getContext('2d')!;
  const hv = document.createElement('canvas'); hv.width = hv.height = S; const h = hv.getContext('2d', { willReadFrequently: true })!;
  e.fillStyle = '#000'; e.fillRect(0, 0, S, S); h.fillStyle = gray(120); h.fillRect(0, 0, S, S);
  c.fillStyle = '#2a211c'; c.fillRect(0, 0, S, S);
  // Long padded ribs follow the hull UVs. Unequal seam spacing and dark
  // piping replace the high-contrast stud lattice seen under dashboard lights.
  const y0 = Math.floor(S * 0.6);
  const edges = [0, 148, 356, 502, 691, 856, S];
  for (let i = 1; i < edges.length; i++) {
    const x = edges[i-1], end = edges[i], w = end - x;
    const dye = c.createLinearGradient(x, 0, end, 0), pad = h.createLinearGradient(x, 0, end, 0);
    for (const [t, tint, level] of [[0, '#211c18', 92], [0.06, '#332922', 130], [0.18, '#46372d', 158],
      [0.61, '#3e3129', 167], [0.89, '#332923', 148], [1, '#211c18', 92]] as const) {
      dye.addColorStop(t, tint); pad.addColorStop(t, gray(level));
    }
    c.fillStyle = dye; c.fillRect(x, 0, w, y0);
    h.fillStyle = pad; h.fillRect(x, 0, w, y0);
    c.fillStyle = '#514036'; c.fillRect(x + 6, 0, 2, y0);
  }
  const wear = mulberry(801);
  for (let i = 0; i < 85; i++) {
    const x = wear() * S, y = wear() * y0, width = 4 + wear() * 33;
    c.strokeStyle = i % 3 ? '#100d0b25' : '#a0754b22'; c.lineWidth = 1.8;
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 3, y + width, x + width * 0.45, y + width * 1.7); c.stroke();
  }
  // instrument / switch panels (bottom 40 %)
  c.fillStyle = '#15171c'; c.fillRect(0, y0, S, S - y0); h.fillStyle = gray(130); h.fillRect(0, y0, S, S - y0);
  for (let px = 0; px < 4; px++) for (let py = 0; py < 2; py++) {
    const x = px * 256 + 12, y = y0 + 12 + py * 200, w = 232, hh = 176;
    c.fillStyle = '#1f232b'; c.fillRect(x, y, w, hh); h.fillStyle = gray(150); h.fillRect(x, y, w, hh);
    c.strokeStyle = '#3a404c'; c.lineWidth = 3; c.strokeRect(x, y, w, hh);
    const kind = (px + py * 2) % 3;
    if (kind === 0) for (let i = 0; i < 3; i++) { // gauges
      const gx = x + 40 + i * 76, gy = y + 70; c.fillStyle = '#0a0c10'; c.beginPath(); c.arc(gx, gy, 30, 0, 7); c.fill(); c.strokeStyle = '#8a929e'; c.lineWidth = 4; c.beginPath(); c.arc(gx, gy, 31, 0, 7); c.stroke();
      e.strokeStyle = i === 1 ? '#ff6040' : '#40d0ff'; e.lineWidth = 3; e.beginPath(); e.arc(gx, gy, 22, Math.PI * 0.8, Math.PI * (0.8 + 1.4 * rnd())); e.stroke();
      e.fillStyle = '#ffffff'; e.fillRect(gx - 1, gy - 20, 2, 20);
    } else if (kind === 1) for (let i = 0; i < 8; i++) { // toggles
      const tx = x + 22 + i * 27, ty = y + 40; c.fillStyle = '#0b0d12'; c.fillRect(tx - 7, ty - 7, 14, 40); c.fillStyle = '#c0c6d0'; c.fillRect(tx - 2, ty, 4, 18);
      e.fillStyle = i % 3 === 0 ? '#ff4040' : '#40ff90'; e.beginPath(); e.arc(tx, ty + 46, 4, 0, 7); e.fill();
    } else { // screen
      c.fillStyle = '#05080a'; c.fillRect(x + 16, y + 16, w - 32, hh - 60);
      e.strokeStyle = '#40ffb0'; e.lineWidth = 2; e.beginPath(); for (let i = 0; i <= 40; i++) { const xx = x + 20 + i * (w - 40) / 40; const yy = y + 60 + Math.sin(i * 0.6) * 18 * rnd(); i ? e.lineTo(xx, yy) : e.moveTo(xx, yy); } e.stroke();
      e.fillStyle = '#40ffb0'; e.font = 'bold 14px monospace'; e.fillText('PWR ' + Math.floor(rnd() * 900 + 100), x + 22, y + hh - 22);
    }
  }
  const hd = h.getImageData(0, 0, S, S).data; const hh2 = new Float32Array(S * S); for (let i = 0; i < S * S; i++) hh2[i] = hd[i * 4] / 255;
  const nrm = new Uint8Array(S * S * 4); normalFromHeight(blur(hh2, S, 1), S, 2.2, nrm);
  const mk = (cnv: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(cnv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
  interiorCache = { map: mk(cv), emissive: mk(ev), normal: dataTex(nrm, S) };
  return interiorCache;
}

// ---------------- braided hose normal map ----------------
let braidCache: THREE.DataTexture | null = null;
export function braidNormal() {
  if (braidCache) return braidCache;
  const S = 128; const h = new Float32Array(S * S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = x / S, v = y / S; const a = Math.abs(Math.sin((u * 8 + v * 4) * Math.PI * 2)), b = Math.abs(Math.sin((u * 8 - v * 4) * Math.PI * 2));
    h[y * S + x] = Math.max(a * (((Math.floor(u * 16 + v * 8) % 2) ? 1 : 0.6)), b * (((Math.floor(u * 16 - v * 8 + 64) % 2) ? 0.6 : 1)));
  }
  const d = new Uint8Array(S * S * 4); normalFromHeight(h, S, 1.2, d); braidCache = dataTex(d, S); return braidCache;
}

// ---------------- hazard stripes & carbon weave ----------------
let hazardCache: THREE.CanvasTexture | null = null;
export function hazardTexture() {
  if (stubbed) return stubTex('Warnstreifen', true) as unknown as THREE.CanvasTexture;
  if (hazardCache) return hazardCache;
  const S = 256; const cv = document.createElement('canvas'); cv.width = cv.height = S; const c = cv.getContext('2d')!;
  c.fillStyle = '#d9a514'; c.fillRect(0, 0, S, S); c.fillStyle = '#111';
  for (let i = -S; i < S * 2; i += 64) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + 32, 0); c.lineTo(i + 32 - S, S); c.lineTo(i - S, S); c.fill(); }
  const rnd = mulberry(5); c.fillStyle = 'rgba(70,60,50,0.35)'; for (let i = 0; i < 400; i++) c.fillRect(rnd() * S, rnd() * S, 1 + rnd() * 5, 1 + rnd() * 2);
  hazardCache = new THREE.CanvasTexture(cv); hazardCache.colorSpace = THREE.SRGBColorSpace; hazardCache.wrapS = hazardCache.wrapT = THREE.RepeatWrapping; hazardCache.anisotropy = 8;
  return hazardCache;
}
let carbonCache: THREE.CanvasTexture | null = null;
export function carbonTexture() {
  if (stubbed) return stubTex('Carbon', true) as unknown as THREE.CanvasTexture;
  if (carbonCache) return carbonCache;
  const S = 256; const cv = document.createElement('canvas'); cv.width = cv.height = S; const c = cv.getContext('2d')!;
  const cloth = c.createImageData(S, S), noise = new TNoise(917);
  // Continuous diagonal twill: integer frequencies wrap, and the individual
  // bundles fade into a common graphite tone in the smaller mip levels.
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = x / S, v = y / S, i = (y*S + x)*4;
    const bend = noise.n2(u, v, 6, 4) - 0.5;
    const warp = (u*13 + v*7) * Math.PI*2 + bend*0.8;
    const weft = (v*13 - u*7) * Math.PI*2 - bend;
    const over = 0.5 + 0.5*Math.cos((warp + weft)*0.5);
    const shade = 27 + 5*bend + 4.2*(over*Math.sin(warp) + (1-over)*Math.sin(weft));
    cloth.data[i] = shade; cloth.data[i+1] = shade+1; cloth.data[i+2] = shade+5; cloth.data[i+3] = 255;
  }
  c.putImageData(cloth, 0, 0);
  carbonCache = new THREE.CanvasTexture(cv); carbonCache.colorSpace = THREE.SRGBColorSpace; carbonCache.wrapS = carbonCache.wrapT = THREE.RepeatWrapping; carbonCache.anisotropy = 8;
  return carbonCache;
}
