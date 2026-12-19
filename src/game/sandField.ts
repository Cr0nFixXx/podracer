// ===== Dynamic sand (2026-12-05, user: "dynamischer sand … welcher … auf die pods reagiert") =====
// Look only – nothing here changes how a pod flies.
//
// The loose ground around the camera is a height field: `SandField`, a square window of cells that follows the camera through the
// world. A cell holds how far the ground stands above (rim) or below (trough) where it was. Every engine bank that flies close over
// loose ground presses a trough with a rim on each side (`stamp`; the stretches come from `TrackLayer.step`, which also lays the flat
// stripes). The wind wears the rims and fills the troughs within the life of a track; moon dust keeps both (`relax`).
//
// The window never copies anything when it moves: world cell (ix, iz) lives at index (ix mod n, iz mod n). The rows and columns that
// enter are made level, and the caller stamps back in what the tracks layer still holds there (`sandFromTracks`) – a rival 200 m
// ahead digs its furrow outside the window, and the furrow has to be there when the camera arrives.
// The same addressing makes the shader's lookup trivial: uv = world xz / window size, texture wrap = repeat (sandDeck.ts).
//
// Pure data, no three.js: the node checks use it (tools/ci/unit.ts, "sand: …").
import type { TrackLayer } from './groundTracks';

/** depth of a fresh trough · height of a fresh rim, metres · the height that 127 steps of a byte stand for */
export const SAND_DEPTH = 0.16, SAND_RIM = 0.07, SAND_RANGE = 0.25;
/** the window moves in steps of this many metres (a multiple of every cell size) */
export const SAND_SNAP = 8;
/** the wind works on one of this many bands of rows per call */
const SLICES = 8;
/** how fast the wind spreads loose sand sideways, m² / s: the sharp edges of a fresh furrow turn round within seconds */
const SAND_SPREAD = 0.0012;
/** the middle of a trough is flat over this share of its half width */
const FLAT = 0.35;
/** width of the rim beside a trough of half width `hw`, metres */
export const sandRim = (hw: number) => Math.max(0.5, hw * 0.7);
/** Cells and cell size of the two steps of the graphics setting „Dynamischer Boden" (`GfxSettings.surfaceSim`): both windows are
 *  128 m wide. null = the setting is off. */
export const sandGrid = (level: number): { n: number; cell: number } | null => (level >= 2 ? { n: 512, cell: 0.25 } : level >= 1 ? { n: 256, cell: 0.5 } : null);
/** a rectangle on the ground, world metres */
export interface SandRect { x0: number; z0: number; x1: number; z1: number }

const mod = (a: number, n: number) => ((a % n) + n) % n;
const toByte = (v: number) => { const b = 128 + Math.round(v * (127 / SAND_RANGE)); return b < 1 ? 1 : b > 255 ? 255 : b; };

export class SandField {
  readonly n: number; readonly cell: number; /** width of the window, metres */ readonly size: number;
  /** metres above (+) or below (−) the untouched ground, n × n */
  readonly h: Float32Array;
  /** the same for the shader: 128 = level ground, one step = SAND_RANGE / 127 m */
  readonly bytes: Uint8Array;
  /** world cell of the window's low corner, a multiple of the step – NaN until the first `moveTo` */
  private ox = NaN; private oz = NaN;
  /** `bytes` changed since the picture was last uploaded (sandDeck.ts resets it) */
  dirty = true;
  /** per band of rows: seconds since the wind last worked on it · cells with relief it found then */
  private acc = new Float32Array(SLICES); private live = new Uint32Array(SLICES); private turn = 0;
  constructor(n: number, cell: number) { this.n = n; this.cell = cell; this.size = n * cell; this.h = new Float32Array(n * n); this.bytes = new Uint8Array(n * n).fill(128); }
  /** low corner of the window, world metres */
  get x0() { return this.ox * this.cell; }
  get z0() { return this.oz * this.cell; }
  /** Is there relief? On level ground the wind has nothing to do. */
  get active() { for (let s = 0; s < SLICES; s++) if (this.live[s]) return true; return false; }

  /** Centres the window on (x, z), in steps of SAND_SNAP metres. Ground that enters is level. Returns the rectangles that entered
   *  (none when the window stayed, the whole window after the first call or a jump) – `sandFromTracks` fills them. */
  moveTo(x: number, z: number): SandRect[] {
    const { n, cell, size } = this, step = SAND_SNAP / cell;
    const tx = Math.round((x - size / 2) / SAND_SNAP) * step, tz = Math.round((z - size / 2) / SAND_SNAP) * step;
    if (tx === this.ox && tz === this.oz) return [];
    const dx = tx - this.ox, dz = tz - this.oz, X0 = tx * cell, Z0 = tz * cell;
    this.ox = tx; this.oz = tz; this.dirty = true;
    if (!(Math.abs(dx) < n && Math.abs(dz) < n)) { this.h.fill(0); this.bytes.fill(128); this.live.fill(0); return [{ x0: X0, z0: Z0, x1: X0 + size, z1: Z0 + size }]; }
    const out: SandRect[] = [];
    if (dx !== 0) { // the columns that entered, in world cells
      const c0 = dx > 0 ? tx + n - dx : tx, c1 = c0 + Math.abs(dx);
      for (let c = c0; c < c1; c++) { const k = mod(c, n); for (let r = 0; r < n; r++) { this.h[r * n + k] = 0; this.bytes[r * n + k] = 128; } }
      out.push({ x0: c0 * cell, z0: Z0, x1: c1 * cell, z1: Z0 + size });
    }
    if (dz !== 0) { // the rows that entered
      const r0 = dz > 0 ? tz + n - dz : tz, r1 = r0 + Math.abs(dz);
      for (let r = r0; r < r1; r++) { const o = mod(r, n) * n; this.h.fill(0, o, o + n); this.bytes.fill(128, o, o + n); }
      out.push({ x0: X0, z0: r0 * cell, x1: X0 + size, z1: r1 * cell });
    }
    return out;
  }

  /** One stretch of an engine bank from (x0, z0) to (x1, z1): a trough of half width `hw` with a rim on each side. `k` (0 … 1) scales
   *  depth and height – a stripe the wind has worked on. Only cells whose centre lies in the window (and in `clip`, when given) are
   *  touched. A trough is never made shallower, a rim never fills a trough, a trough cuts through a rim: stamping a stretch twice
   *  changes nothing. Returns the cells changed. */
  stamp(x0: number, z0: number, x1: number, z1: number, hw: number, k = 1, clip?: SandRect): number {
    if (!(k > 0) || !(hw > 0) || Number.isNaN(this.ox)) return 0;
    const { n, cell, h, bytes } = this, rw = sandRim(hw), reach = hw + rw;
    let cx0 = Math.max(this.ox, Math.floor((Math.min(x0, x1) - reach) / cell)), cx1 = Math.min(this.ox + n - 1, Math.floor((Math.max(x0, x1) + reach) / cell));
    let cz0 = Math.max(this.oz, Math.floor((Math.min(z0, z1) - reach) / cell)), cz1 = Math.min(this.oz + n - 1, Math.floor((Math.max(z0, z1) + reach) / cell));
    if (clip) {
      cx0 = Math.max(cx0, Math.ceil(clip.x0 / cell - 0.5)); cx1 = Math.min(cx1, Math.floor(clip.x1 / cell - 0.5));
      cz0 = Math.max(cz0, Math.ceil(clip.z0 / cell - 0.5)); cz1 = Math.min(cz1, Math.floor(clip.z1 / cell - 0.5));
    }
    if (cx0 > cx1 || cz0 > cz1) return 0;
    const dx = x1 - x0, dz = z1 - z0, L2 = dx * dx + dz * dz, D = SAND_DEPTH * k, R = SAND_RIM * k;
    let changed = 0;
    for (let cz = cz0; cz <= cz1; cz++) {
      const pz = (cz + 0.5) * cell - z0, row = mod(cz, n) * n;
      for (let cx = cx0; cx <= cx1; cx++) {
        const px = (cx + 0.5) * cell - x0, t = L2 > 1e-12 ? Math.min(1, Math.max(0, (px * dx + pz * dz) / L2)) : 0;
        const ex = px - dx * t, ez = pz - dz * t, d = Math.sqrt(ex * ex + ez * ez);
        if (d >= reach) continue;
        const i = row + mod(cx, n), was = h[i]; let v = was;
        if (d < hw) { const u = d / hw, tgt = -D * (u <= FLAT ? 1 : 0.5 + 0.5 * Math.cos(Math.PI * (u - FLAT) / (1 - FLAT))); if (tgt < v) v = tgt; }
        else if (was >= 0) { const tgt = R * (0.5 - 0.5 * Math.cos(2 * Math.PI * (d - hw) / rw)); if (tgt > v) v = tgt; }
        if (v !== was) { h[i] = v; bytes[i] = toByte(v); changed++; }
      }
    }
    if (changed) { this.dirty = true; this.live.fill(1); }
    return changed;
  }

  /** The wind: `dt` seconds on ground where a track lives `life` seconds (Infinity = moon dust: nothing moves). Rims and troughs
   *  approach level ground at SAND_DEPTH / life per second – a rim is gone first – and their edges turn round (SAND_SPREAD).
   *  One band of rows per call; a band makes up for the time since its last turn, so the frame rate does not matter. */
  relax(dt: number, life: number) {
    if (!(life < Infinity) || !(dt > 0)) return;
    const { n, cell, h, bytes, acc, live } = this;
    if (!this.active) { acc.fill(0); return; }
    for (let s = 0; s < SLICES; s++) acc[s] += dt;
    const s = this.turn, T = acc[s]; this.turn = (s + 1) % SLICES; acc[s] = 0;
    const fall = (SAND_DEPTH / life) * T, mix = Math.min(0.5, (4 * SAND_SPREAD * T) / (cell * cell)), tiny = SAND_RANGE / 254;
    // (the first and the last row and column of the window have a neighbour on the far side of it: they do not spread)
    const eR0 = mod(this.oz, n), eR1 = mod(this.oz - 1, n), eC0 = mod(this.ox, n), eC1 = mod(this.ox - 1, n);
    let left = 0;
    for (let r = Math.floor((s * n) / SLICES), r1 = Math.floor(((s + 1) * n) / SLICES); r < r1; r++) {
      const o = r * n, up = (r + 1 === n ? 0 : r + 1) * n, dn = (r === 0 ? n - 1 : r - 1) * n, rowEdge = r === eR0 || r === eR1;
      for (let c = 0; c < n; c++) {
        const i = o + c; let v = h[i];
        if (!rowEdge && c !== eC0 && c !== eC1) {
          const a = (h[o + (c === 0 ? n - 1 : c - 1)] + h[o + (c + 1 === n ? 0 : c + 1)] + h[up + c] + h[dn + c]) * 0.25;
          if (v === 0 && a === 0) continue; // level ground among level ground
          v += (a - v) * mix;
        } else if (v === 0) continue;
        v = v > 0 ? Math.max(0, v - fall) : Math.min(0, v + fall);
        if (v < tiny && v > -tiny) v = 0;
        if (v !== 0) left++;
        h[i] = v; const b = toByte(v); if (bytes[i] !== b) { bytes[i] = b; this.dirty = true; }
      }
    }
    live[s] = left;
  }

  private cellAt(cx: number, cz: number): number {
    const { n } = this; return cx < this.ox || cx >= this.ox + n || cz < this.oz || cz >= this.oz + n ? 0 : this.h[mod(cz, n) * n + mod(cx, n)];
  }
  /** Height at a point, metres – interpolated between the cell centres, as the shader's filter reads it. 0 outside the window. */
  at(x: number, z: number): number {
    const fx = x / this.cell - 0.5, fz = z / this.cell - 0.5, ix = Math.floor(fx), iz = Math.floor(fz), ax = fx - ix, az = fz - iz;
    return (this.cellAt(ix, iz) * (1 - ax) + this.cellAt(ix + 1, iz) * ax) * (1 - az) + (this.cellAt(ix, iz + 1) * (1 - ax) + this.cellAt(ix + 1, iz + 1) * ax) * az;
  }
  /** the byte of the cell at a point (128 outside the window) */
  byteAt(x: number, z: number): number {
    const { n } = this, cx = Math.floor(x / this.cell), cz = Math.floor(z / this.cell);
    return cx < this.ox || cx >= this.ox + n || cz < this.oz || cz >= this.oz + n ? 128 : this.bytes[mod(cz, n) * n + mod(cx, n)];
  }
}

/** Stamps the stripes that the tracks layer still holds into ground that entered the window (`rects`, from `moveTo`): every quad that
 *  is alive at `time` and reaches into one of the rectangles, cut to it, as deep as the wind has left it by now (a stripe fades in a
 *  straight line over its life, like the relief under the wind). Returns the cells changed. */
export function sandFromTracks(field: SandField, layer: TrackLayer, rects: SandRect[], time: number): number {
  if (!rects.length) return 0;
  const P = layer.pos, I = layer.info; let n = 0;
  for (let q = 0; q < layer.count; q++) {
    const i = q * 16, age = time - I[i + 1], life = I[i + 2];
    if (!(age < life) || !(I[i + 3] > 0)) continue; // run out · the invisible quad that primes the mesh (strength 0)
    const o = q * 12, ax = (P[o] + P[o + 3]) / 2, az = (P[o + 2] + P[o + 5]) / 2, bx = (P[o + 6] + P[o + 9]) / 2, bz = (P[o + 8] + P[o + 11]) / 2;
    const hw = Math.hypot(P[o] - P[o + 3], P[o + 2] - P[o + 5]) / 2, reach = hw + sandRim(hw), k = 1 - Math.max(0, age) / life;
    for (const r of rects) {
      if (Math.max(ax, bx) + reach < r.x0 || Math.min(ax, bx) - reach > r.x1 || Math.max(az, bz) + reach < r.z0 || Math.min(az, bz) - reach > r.z1) continue;
      n += field.stamp(ax, az, bx, bz, hw, k * layer.pressure[q], r);
    }
  }
  return n;
}
