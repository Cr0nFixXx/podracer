// ===== Fluid water (2026-12-05, user: "echtes fluides wasser (aktuell nur textur), welches wellen wirft und auf die pods reagiert") =====
// Look only – nothing here changes how a pod flies.
//
// The water around the camera is a height field that obeys the wave equation: `WaveField`, a square window of cells that follows
// the camera (the same window as the dynamic sand – sandField.ts: world cell (ix, iz) lives at index (ix mod n, iz mod n), nothing
// is copied when the window moves, the shader reads the texture at world xz / window size). A cell holds how far the surface stands
// above or below the level of the lake and how fast it is moving. Every engine bank that flies close over a liquid presses a dimple
// with a bow wave on each side (`press`, called by `WakeLayer.step`) and churns foam; when the pod has gone, the dimple runs off as
// waves (`step`), which die down within seconds. The field works only on the part of the window that is not level and stops when
// the lake is calm again.
//
// What the field does not know: where the water ends. Waves run on under the shore – they are only drawn on water.
//
// Pure data, no three.js: the node checks use it (tools/ci/unit.ts, "water: …").
import { groundUnder } from './openLand';
import type { TrackData } from './trackBuilder';
import { boostThrust, HOVER, type PodState } from './physics';
import { podEnvelope } from './podDesigns';
import { splashes, surfaceOf } from './surfaces';
import { bankPressure, WIND_DIR, type WindForcing } from './seaState';

/** how fast a wave travels, m/s (real ripples of this size are slower; at racing speed they would seem to stand still) */
export const WAVE_SPEED = 6;
/** depth of the dimple under an engine bank · height of the bow wave beside it, metres · the height that 127 steps of a byte stand for */
export const WAVE_DEPTH = 0.3, WAVE_RIM = 0.13, WAVE_RANGE = 0.6;
/** seconds in which a wave loses 63 % of its height */
export const WAVE_CALM = 3;
/** Foam thins out fast at first and slowly at the end: it loses FOAM_FAST of itself and FOAM_SLOW of the full amount per second –
 *  a dense white strip for a third of a second behind the engines, patches for a second more, gone after FOAM_LIFE seconds. */
const FOAM_FAST = 1.15, FOAM_SLOW = 0.06; // (2OC: 1.4 before, the track stays longer)
export const FOAM_LIFE = Math.log(1 + FOAM_FAST / FOAM_SLOW) / FOAM_FAST;
/** 0 … 1: how hard a pod at this speed (m/s) works the water beyond what its weight does */
export const surgeOf = (speed: number) => Math.max(0, Math.min(1, (speed - 40) / 85));
/** foam after `t` seconds of what was `f0` */
export const foamAfter = (f0: number, t: number) => Math.max(0, (f0 + FOAM_SLOW / FOAM_FAST) * Math.exp(-FOAM_FAST * t) - FOAM_SLOW / FOAM_FAST);
/** the water is churned white over this share of a dimple's half width · foam on the bow wave, relative to that · the least a cell
 *  gets of it (every cell of the water takes its own share between this and all of it – foam lies in clumps, not as a painted band) */
const FOAM_CORE = 0.8, FOAM_RIM = 0.22, FOAM_LEAST = 0.5;
/** the window moves in steps of this many metres (a multiple of every cell size) */
export const WAVE_SNAP = 8;
/** the longest step of the solver, seconds: longer frames are cut into steps of at most this (at most MAX_STEPS of them – a frame
 *  rate below 20 runs the water in slow motion rather than making it unstable) */
const MAX_DT = 1 / 60, MAX_STEPS = 3;
/** The water swings back: every point is also pulled towards the level of the lake, as if by a spring – this many swings per 2π
 *  seconds where nothing else moves it. Without it a wake is ONE groove that runs off sideways and leaves level water behind; with
 *  it the stretch a pod has pressed bobs up and down a few times and sends out a train of waves, long ones behind short ones
 *  (waves of different length travel at different speeds – what makes water look like water). */
export const WAVE_RING = 6.5;
/** ripples of the size of a cell are smoothed away, m² / s (they come from the grid, not from the water) */
const VISCOSITY = 0.04;
/** every surface sinks back towards level at this rate, m/s: a wave too small to be seen ends instead of ringing on for a minute */
const FLOOR = 0.004;
/** waves are swallowed over this many metres at the edge of the window (beyond the edge lies water of the far side of the window) */
const EDGE = 6;
/** a wave higher than this breaks: it loses half of what stands above it in every step and leaves foam, metres (where wakes meet
 *  inside a bend they pile up – without it a crest could reach the engines) */
const BREAK = 0.36;
/** the middle of a dimple is flat over this share of its half width */
const FLAT = 0.35;
/** width of the bow wave beside a dimple of half width `hw`, metres */
export const waveRim = (hw: number) => Math.max(0.75, hw * 0.8);
/** a pod that is further than this from where it was a frame ago was set back: no stretch is pressed across the jump, metres */
const WAKE_JUMP = 12;

/** Cells and cell size of the water field for a step of the graphics setting „Dynamischer Boden und Wasser" (`GfxSettings.surfaceSim`):
 *  a window of 128 m in cells of half a metre on both steps – waves are metres long, and the solver's cost goes with the number of
 *  cells (step 2 adds the lifted surface, not a finer field). null = the setting is off. */
export const waveGrid = (level: number): { n: number; cell: number } | null => (level >= 1 ? { n: 256, cell: 0.5 } : null);

const mod = (a: number, n: number) => ((a % n) + n) % n;
/** the share of foam a cell of the water takes (FOAM_LEAST … 1), the same for a cell every time */
const clump = (cx: number, cz: number) => FOAM_LEAST + (1 - FOAM_LEAST) * ((((cx * 73856093) ^ (cz * 19349663)) >>> 0) % 1021) / 1020;
const toByte = (v: number) => { const b = 128 + Math.round(v * (127 / WAVE_RANGE)); return b < 1 ? 1 : b > 255 ? 255 : b; };

export class WaveField {
  private dropBudget = 0;
  private seed = 1849333;
  // Local surface currents transport foam independently of wave phase.
  readonly flowX: Float32Array; readonly flowZ: Float32Array;
  private readonly transported: Float32Array;
  readonly n: number; readonly cell: number; /** width of the window, metres */ readonly size: number;
  /** metres above (+) or below (−) the level of the lake · metres per second upwards · foam (0 … 1), n × n each */
  readonly h: Float32Array; readonly v: Float32Array; readonly foam: Float32Array;
  /** the same for the shader, two bytes per cell: height (128 = level, one step = WAVE_RANGE / 127 m), foam (255 = fresh) */
  readonly bytes: Uint8Array;
  /** `bytes` changed since the picture was last uploaded (waterDeck.ts resets it) */
  dirty = true;
  /** world cell of the window's low corner, a multiple of the step – NaN until the first `moveTo` */
  private ox = NaN; private oz = NaN;
  /** the part of the window that is not level, in columns and rows counted from its low corner (x1 < x0: all of it is level) */
  private bx0 = 0; private bx1 = -1; private bz0 = 0; private bz1 = -1;
  private readonly v2: Float32Array; private readonly sponge: Float32Array;
  constructor(n: number, cell: number) {
    this.flowX = new Float32Array(n*n); this.flowZ = new Float32Array(n*n); this.transported = new Float32Array(n*n);
    this.n = n; this.cell = cell; this.size = n * cell;
    this.h = new Float32Array(n * n); this.v = new Float32Array(n * n); this.v2 = new Float32Array(n * n); this.foam = new Float32Array(n * n);
    this.bytes = new Uint8Array(n * n * 2); for (let i = 0; i < n * n; i++) this.bytes[i * 2] = 128;
    this.sponge = new Float32Array(n); const e = EDGE / cell;
    for (let w = 0; w < n; w++) { const d = Math.min(w, n - 1 - w); this.sponge[w] = d >= e ? 1 : 1 - 0.2 * (1 - d / e) ** 2; }
  }
  /** low corner of the window, world metres */
  get x0() { return this.ox * this.cell; }
  get z0() { return this.oz * this.cell; }
  /** Is anything moving, or is there foam? A level lake costs nothing. */
  get active() { return this.bx1 >= this.bx0; }

  private level(i: number) { this.flowX[i] = this.flowZ[i] = 0; this.h[i] = 0; this.v[i] = 0; this.foam[i] = 0; this.bytes[i * 2] = 128; this.bytes[i * 2 + 1] = 0; }
  /** Centres the window on (x, z), in steps of WAVE_SNAP metres. Water that enters is level. Returns whether the window moved. */
  moveTo(x: number, z: number): boolean {
    const { n, cell, size } = this, step = WAVE_SNAP / cell;
    const tx = Math.round((x - size / 2) / WAVE_SNAP) * step, tz = Math.round((z - size / 2) / WAVE_SNAP) * step;
    if (tx === this.ox && tz === this.oz) return false;
    const dx = tx - this.ox, dz = tz - this.oz;
    this.ox = tx; this.oz = tz; this.dirty = true;
    if (!(Math.abs(dx) < n && Math.abs(dz) < n)) {
      this.flowX.fill(0); this.flowZ.fill(0);
      this.h.fill(0); this.v.fill(0); this.foam.fill(0); for (let i = 0; i < n * n; i++) { this.bytes[i * 2] = 128; this.bytes[i * 2 + 1] = 0; }
      this.bx1 = this.bz1 = -1; this.bx0 = this.bz0 = 0; return true;
    }
    if (dx !== 0) { const c0 = dx > 0 ? tx + n - dx : tx; for (let c = c0; c < c0 + Math.abs(dx); c++) { const k = mod(c, n); for (let r = 0; r < n; r++) this.level(r * n + k); } }
    if (dz !== 0) { const r0 = dz > 0 ? tz + n - dz : tz; for (let r = r0; r < r0 + Math.abs(dz); r++) { const o = mod(r, n) * n; for (let c = 0; c < n; c++) this.level(o + c); } }
    // the outermost columns and rows never move (their neighbours lie on the far side of the window): level what has just become one
    const cA = mod(tx, n), cB = mod(tx + n - 1, n), rA = mod(tz, n) * n, rB = mod(tz + n - 1, n) * n;
    for (let k = 0; k < n; k++) { this.level(k * n + cA); this.level(k * n + cB); this.level(rA + k); this.level(rB + k); }
    if (this.active) { // what was not level is now this much nearer the low corner
      this.bx0 = Math.max(1, this.bx0 - dx); this.bx1 = Math.min(n - 2, this.bx1 - dx); this.bz0 = Math.max(1, this.bz0 - dz); this.bz1 = Math.min(n - 2, this.bz1 - dz);
      if (this.bx1 < this.bx0 || this.bz1 < this.bz0) { this.bx1 = this.bz1 = -1; this.bx0 = this.bz0 = 0; }
    }
    return true;
  }

  /** One stretch of an engine bank from (x0, z0) to (x1, z1) close over the water: a dimple of half width `hw` with a bow wave on
   *  each side, and foam where the water is churned. `k` (0 … 1) scales all three – a pod that flies higher presses less. The water
   *  is held down, not pushed: a dimple is never made shallower and a bow wave never fills one, so a pod that hovers on the spot
   *  does not pump the lake up. Only cells inside the window are touched. Returns the cells changed. */
  press(x0: number, z0: number, x1: number, z1: number, hw: number, k = 1, speed = 0): number {
    if (!(k > 0) || !(hw > 0) || Number.isNaN(this.ox)) return 0;
    const { n, cell, h, v, foam, bytes } = this, rw = waveRim(hw) * (1 + 0.55 * surgeOf(speed)), reach = hw + rw;
    const cx0 = Math.max(this.ox + 1, Math.floor((Math.min(x0, x1) - reach) / cell)), cx1 = Math.min(this.ox + n - 2, Math.floor((Math.max(x0, x1) + reach) / cell));
    const cz0 = Math.max(this.oz + 1, Math.floor((Math.min(z0, z1) - reach) / cell)), cz1 = Math.min(this.oz + n - 2, Math.floor((Math.max(z0, z1) + reach) / cell));
    if (cx0 > cx1 || cz0 > cz1) return 0;
    // (the store holds 32-bit numbers: what is compared with it is rounded the same way, or pressing twice would change it twice)
    const dx = x1 - x0, dz = z1 - z0, L2 = dx * dx + dz * dz;
    const planing = Math.min(1.4, speed / 125);
    // (2OC, 2026-12-30, Issue #39: the faster, the higher. Up to 40 m/s as before, at 125 m/s the bow wave stands three times as high as at a crawl)
    const surge = surgeOf(speed), D = WAVE_DEPTH * k * (1 + 0.45*surge), R = WAVE_RIM * k * (1 + 0.94*planing + 1.15*surge), kf = Math.fround(k);
    const advance = L2 > 1e-7 ? 1 / Math.sqrt(L2) : 0;
    let changed = 0;
    for (let cz = cz0; cz <= cz1; cz++) {
      const pz = (cz + 0.5) * cell - z0, row = mod(cz, n) * n;
      for (let cx = cx0; cx <= cx1; cx++) {
        const px = (cx + 0.5) * cell - x0, t = L2 > 1e-12 ? Math.min(1, Math.max(0, (px * dx + pz * dz) / L2)) : 0;
        const ex = px - dx * t, ez = pz - dz * t, d = Math.sqrt(ex * ex + ez * ez);
        if (d >= reach) continue;
        const i = row + mod(cx, n), was = h[i], wasF = foam[i]; let nh = was, nf = wasF;
        if (d < hw) {
          const u = d / hw, tgt = Math.fround(-D * (u <= FLAT ? 1 : 0.5 + 0.5 * Math.cos(Math.PI * (u - FLAT) / (1 - FLAT))));
          if (tgt < nh) { nh = tgt; v[i] = 0; }
          const c = u / FOAM_CORE, tf = c < 1 ? Math.fround(Math.min(1, kf * (1 - c * c) * clump(cx, cz))) : 0;
          if (tf > nf) nf = tf;
        } else {
          const bell = 0.5 - 0.5 * Math.cos(2 * Math.PI * (d - hw) / rw), tgt = Math.fround(R * bell);
          const tf = Math.fround(Math.min(1, (FOAM_RIM + 0.39*planing + 0.34*surge) * k * bell * clump(cx, cz)));
          if (was >= 0 && tgt > nh) nh = tgt;
          if (tf > nf) nf = tf;
        }
        if (nh === was && nf === wasF) continue;
        if (advance && speed > 0) {
          // The new bow displaces a sheet outwards. Repeated stamps on an
          // already depressed cell cannot continually accelerate the water.
          const j = Math.min(1, Math.abs(nh-was)*4) * Math.min(1.33, speed/106);
          const out = 2.54 / Math.max(0.34, d);
          this.flowX[i] += (ex*out + dx*advance*0.91 - this.flowX[i])*j*0.72;
          this.flowZ[i] += (ez*out + dz*advance*0.91 - this.flowZ[i])*j*0.72;
          if (d >= hw) v[i] = Math.max(v[i], 0.89*j);
        }
        h[i] = nh; foam[i] = nf; bytes[i * 2] = toByte(nh); bytes[i * 2 + 1] = Math.round(nf * 255); changed++;
      }
    }
    if (changed) {
      this.dirty = true;
      const a0 = cx0 - this.ox, a1 = cx1 - this.ox, b0 = cz0 - this.oz, b1 = cz1 - this.oz;
      if (this.active) { this.bx0 = Math.min(this.bx0, a0); this.bx1 = Math.max(this.bx1, a1); this.bz0 = Math.min(this.bz0, b0); this.bz1 = Math.max(this.bz1, b1); }
      else { this.bx0 = a0; this.bx1 = a1; this.bz0 = b0; this.bz1 = b1; }
    }
    return changed;
  }

  private random() {
    this.seed = (Math.imul(1664525, this.seed) + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }

  /** Resolve clusters of large drops as zero-net impulses. Individual capillary
   * rings are smaller than a solver cell and are resolved in the material. */
  private shower(tau: number, intensity: number) {
    const { n, cell, v, ox, oz } = this;
    if (!Number.isFinite(ox) || n < 10) return;
    this.dropBudget += 192 * intensity * tau;
    const radius = Math.min(n/2-4, 36/cell);
    while (this.dropBudget >= 1) {
      this.dropBudget--;
      const x = Math.floor(n/2 + (2*this.random()-1)*radius);
      const z = Math.floor(n/2 + (2*this.random()-1)*radius);
      const col = mod(x+ox,n), row = mod(z+oz,n), p = row*n+col;
      const kick = (0.19 + 0.47*this.random()) * Math.min(1, cell*2);
      v[p] -= kick;
      v[row*n + (col+1)%n] += kick/4; v[row*n + (col+n-1)%n] += kick/4;
      v[((row+1)%n)*n+col] += kick/4; v[((row+n-1)%n)*n+col] += kick/4;
      if (!this.active) { this.bx0 = this.bx1 = x; this.bz0 = this.bz1 = z; }
      this.bx0 = Math.min(this.bx0,x-1); this.bx1 = Math.max(this.bx1,x+1);
      this.bz0 = Math.min(this.bz0,z-1); this.bz1 = Math.max(this.bz1,z+1);
    }
  }

  /** `dt` seconds of water: what is not level runs off as waves at WAVE_SPEED, loses height (WAVE_CALM) and is swallowed at the edge
   *  of the window; foam thins out (FOAM_LIFE). Frames longer than MAX_DT are cut into equal steps, so the picture does not depend
   *  on the frame rate. */
  step(dt: number, weather?: WindForcing) {
    if (!(dt > 0)) return;
    const rain = weather?.rain ?? 0;
    if (!this.active && rain <= 0) return;
    const m = Math.min(MAX_STEPS, Math.ceil(dt / MAX_DT - 1e-9)), tau = Math.min(dt / m, MAX_DT);
    for (let s = 0; s < m; s++) {
      if (rain > 0) this.shower(tau, rain);
      if (this.active) this.solve(tau, weather?.wind ?? 0);
    }
  }
  private solve(tau: number, wind: number) {
    const { n, cell, h, v, v2, foam, bytes, sponge } = this;
    const { flowX, flowZ, transported } = this;
    const drag = Math.exp(-1.58*tau), slope = 1.66*tau/cell;
    const drift = 0.97*wind*wind, windX = WIND_DIR[0]*drift, windZ = WIND_DIR[1]*drift;
    const K = (WAVE_SPEED * WAVE_SPEED * tau) / (cell * cell), S = (VISCOSITY * tau) / (cell * cell), M = WAVE_RING * WAVE_RING * tau, damp = Math.exp((-2 * tau) / WAVE_CALM);
    const sink = FLOOR * tau, fadeA = FOAM_FAST * tau, fadeB = FOAM_SLOW * tau, tinyH = WAVE_RANGE / 1016, top = WAVE_RANGE * 0.98;
    // a wave reaches one cell further in a step at most
    const x0 = Math.max(1, this.bx0 - 1), x1 = Math.min(n - 2, this.bx1 + 1), z0 = Math.max(1, this.bz0 - 1), z1 = Math.min(n - 2, this.bz1 + 1);
    const cBase = mod(this.ox, n), rBase = mod(this.oz, n);
    for (let wz = z0; wz <= z1; wz++) {
      let r = rBase + wz; if (r >= n) r -= n;
      const o = r * n, up = (r + 1 === n ? 0 : r + 1) * n, dn = (r === 0 ? n - 1 : r - 1) * n, sz = sponge[wz] * damp;
      for (let wx = x0; wx <= x1; wx++) {
        let c = cBase + wx; if (c >= n) c -= n;
        const i = o + c, l = o + (c === 0 ? n - 1 : c - 1), q = o + (c + 1 === n ? 0 : c + 1), hh = h[i], vv = v[i];
        // Nine-point Laplacian reduces axis-aligned ringing on diagonal wakes.
        const axial = h[l] + h[q] + h[up+c] + h[dn+c] - 4*hh;
        const diagonals = h[up+l-o] + h[up+q-o] + h[dn+l-o] + h[dn+q-o] - 4*hh;
        const lap = (4*axial + diagonals)/6;
        v2[i] = (vv + K*lap - M*hh + S*(v[l] + v[q] + v[up+c] + v[dn+c] - 4*vv))*sz*sponge[wx];
        const u = flowX[i] = Math.max(-3.8, Math.min(3.8, (flowX[i] + (h[l]-h[q])*slope)*drag));
        const w = flowZ[i] = Math.max(-3.8, Math.min(3.8, (flowZ[i] + (h[dn+c]-h[up+c])*slope)*drag));
        const tx = u+windX, tz = w+windZ;
        const f = foam[i], cfl = Math.min(tau / cell, 0.93/(Math.abs(tx)+Math.abs(tz)+1e-5));
        const transport = Math.abs(tx)*(foam[tx > 0 ? l : q]-f) + Math.abs(tz)*(foam[(tz > 0 ? dn : up)+c]-f);
        // Positive vertical motion on a convex lip can entrain air. Wind tears the lip sooner.
        const breaker = Math.max(0, -lap-0.224+0.086*wind) * Math.max(0, v2[i]-0.64+0.18*wind);
        transported[i] = Math.min(1, f + transport*cfl + breaker*tau*(2.2+wind));
      }
    }
    let nx0 = n, nx1 = -1, nz0 = n, nz1 = -1, changed = false;
    for (let wz = z0; wz <= z1; wz++) {
      let r = rBase + wz; if (r >= n) r -= n;
      const o = r * n;
      for (let wx = x0; wx <= x1; wx++) {
        let c = cBase + wx; if (c >= n) c -= n;
        const i = o + c; let nv = v2[i], nh = h[i] + nv * tau, nf = transported[i];
        nh = nh > sink ? nh - sink : nh < -sink ? nh + sink : 0;
        if (nh > BREAK) { nh = BREAK + (nh - BREAK) * 0.5; nv *= 0.5; if (nf < 0.7) nf = 0.7; } else if (nh < -BREAK) { nh = -BREAK + (nh + BREAK) * 0.5; nv *= 0.5; }
        if (nh > top) { nh = top; nv = 0; } else if (nh < -top) { nh = -top; nv = 0; }
        if (nh < tinyH && nh > -tinyH && nv < FLOOR && nv > -FLOOR) nh = nv = 0;
        if (nf > 0) { nf -= nf * fadeA + fadeB; if (nf < 0) nf = 0; }
        h[i] = nh; v[i] = nv; foam[i] = nf;
        if (nh === 0 && nv === 0 && nf === 0) flowX[i] = flowZ[i] = 0;
        const b = toByte(nh), bf = Math.round(nf * 255);
        if (bytes[i * 2] !== b) { bytes[i * 2] = b; changed = true; }
        if (bytes[i * 2 + 1] !== bf) { bytes[i * 2 + 1] = bf; changed = true; }
        if (nh !== 0 || nv !== 0 || nf > 0) { if (wx < nx0) nx0 = wx; if (wx > nx1) nx1 = wx; if (wz < nz0) nz0 = wz; if (wz > nz1) nz1 = wz; }
      }
    }
    if (changed) this.dirty = true;
    if (nx1 < nx0) { this.bx0 = this.bz0 = 0; this.bx1 = this.bz1 = -1; } else { this.bx0 = nx0; this.bx1 = nx1; this.bz0 = nz0; this.bz1 = nz1; }
  }

  private cellOf(a: Float32Array, cx: number, cz: number): number {
    const { n } = this; return cx < this.ox || cx >= this.ox + n || cz < this.oz || cz >= this.oz + n ? 0 : a[mod(cz, n) * n + mod(cx, n)];
  }
  private read(a: Float32Array, x: number, z: number): number {
    const fx = x / this.cell - 0.5, fz = z / this.cell - 0.5, ix = Math.floor(fx), iz = Math.floor(fz), ax = fx - ix, az = fz - iz;
    return (this.cellOf(a, ix, iz) * (1 - ax) + this.cellOf(a, ix + 1, iz) * ax) * (1 - az) + (this.cellOf(a, ix, iz + 1) * (1 - ax) + this.cellOf(a, ix + 1, iz + 1) * ax) * az;
  }
  /** Height of the surface at a point, metres – interpolated between the cell centres, as the shader's filter reads it. 0 outside the window. */
  at(x: number, z: number): number { return this.read(this.h, x, z); }
  /** Foam at a point (0 … 1). */
  foamAt(x: number, z: number): number { return this.read(this.foam, x, z); }
}

interface Bank { on: boolean; x: number; z: number }
/** Who presses the water: once per frame, after the physics, every pod that flies close over a liquid (every lake but lava) hands the
 *  stretch each of its two engine banks has flown since the last frame to the field. A pod that hovers on the spot holds its dimple. */
export class WakeLayer {
  private last = new WeakMap<PodState, [Bank, Bank]>();
  constructor(private readonly liquid: 'water' | 'lava' = 'water', private readonly cell = 0) {}
  /** Returns the stretches that changed the water. */
  step(pods: PodState[], td: TrackData, field: Pick<WaveField, 'press'>): number {
    let n = 0;
    for (const p of pods) {
      let st = this.last.get(p); if (!st) { st = [{ on: false, x: 0, z: 0 }, { on: false, x: 0, z: 0 }]; this.last.set(p, st); }
      const q = groundUnder(td, p), lift = p.pos.y - p.groundY - HOVER;
      const molten = this.liquid === 'lava';
      const contact = q && !q.gap && !p.zeroG && !(p.dead > 0) && (molten ? surfaceOf(q.surf).liquid === 'lava' : splashes(surfaceOf(q.surf)));
      if (!contact) { st[0].on = st[1].on = false; continue; }
      // In a slide, the two pressure centres rotate with the chassis, not the velocity.
      const pressure = boostThrust(p);
      const sp = Math.hypot(p.vel.x, p.vel.z), dx = Math.sin(p.yaw), dz = Math.cos(p.yaw), env = podEnvelope(p.def);
      for (let side = 0; side < 2; side++) {
        const e = side ? env.engR : env.engL, L = st[side], zc = (e.frontZ + e.backZ) / 2, hw = Math.max(0.55, Math.abs(e.outerX) - Math.abs(e.x)) * 0.9;
        const cx = p.pos.x + e.x * dz + zc * dx, cz = p.pos.z - e.x * dx + zc * dz;
        const joined = L.on && (cx - L.x) ** 2 + (cz - L.z) ** 2 < WAKE_JUMP * WAKE_JUMP;
        const heave = (side ? p.engYR : p.engYL) ?? 0;
        const force = bankPressure(sp, lift + heave, pressure);
        if (!force) { L.on = false; continue; }
        if (field.press(joined ? L.x : cx, joined ? L.z : cz, cx, cz, Math.max(hw, this.cell * 1.07), force, sp * (1 + 0.25 * pressure))) n++;
        L.on = true; L.x = cx; L.z = cz;
      }
    }
    return n;
  }
}
