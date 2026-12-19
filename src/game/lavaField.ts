// A local, viscous shallow layer. Height is measured relative to the basin, velocity on the right and
// upper faces of a cell. Heat marks freshly exposed melt. Nothing here affects the race simulation.
export const LAVA_HEIGHT = 0.48;
const SIZE = 128, SNAP = 8, MAX_V = 2.9, DT = 1 / 60;
const bound = (x: number, max: number) => Math.max(-max, Math.min(max, x));

export class LavaField {
  readonly n: number; readonly cell: number;
  readonly h: Float32Array; readonly bytes: Uint8Array;
  private vx: Float32Array; private vz: Float32Array; private hot: Float32Array;
  private nextX: Float32Array; private nextZ: Float32Array; private nextHeat: Float32Array;
  // Open fraction travels with the melt but freezes more slowly than it loses heat.
  private open: Float32Array; private nextOpen: Float32Array;
  private carry = 0; private rest = 0;
  private left = Infinity; private top = Infinity; private right = -1; private bottom = -1;
  x0 = NaN; z0 = NaN; dirty = true;

  constructor(level: number) {
    const n = this.n = level >= 2 ? 256 : 128;
    this.cell = SIZE / n;
    const grid = () => new Float32Array(n * n);
    this.h = grid(); this.vx = grid(); this.vz = grid(); this.hot = grid();
    this.nextX = grid(); this.nextZ = grid(); this.nextHeat = grid();
    this.open = grid(); this.nextOpen = grid();
    this.bytes = new Uint8Array(n * n * 4);
    this.pack();
  }

  get active() { return this.rest > 0; }

  private clear() {
    this.h.fill(0); this.vx.fill(0); this.vz.fill(0); this.hot.fill(0);
    this.nextX.fill(0); this.nextZ.fill(0); this.nextHeat.fill(0);
    this.open.fill(0); this.nextOpen.fill(0);
    this.left = this.top = Infinity; this.right = this.bottom = -1;
    this.carry = this.rest = 0;
  }

  /** Keep the existing melt in world space. Only the newly exposed strips have to be cooled. */
  moveTo(x: number, z: number) {
    const x0 = Math.round(x / SNAP) * SNAP - SIZE / 2, z0 = Math.round(z / SNAP) * SNAP - SIZE / 2;
    if (x0 === this.x0 && z0 === this.z0) return;
    const { n, cell } = this, dx = (x0 - this.x0) / cell, dz = (z0 - this.z0) / cell;
    this.x0 = x0; this.z0 = z0;
    if (!this.active) return;
    this.left = Math.max(1, this.left - dx); this.right = Math.min(n - 2, this.right - dx);
    this.top = Math.max(1, this.top - dz); this.bottom = Math.min(n - 2, this.bottom - dz);
    if (this.right < this.left || this.bottom < this.top) this.clear();
    else for (const a of [this.h, this.vx, this.vz, this.hot, this.open, this.nextX, this.nextZ, this.nextHeat, this.nextOpen]) {
      if (dz > 0) { a.copyWithin(0, dz * n); a.fill(0, (n - dz) * n); }
      if (dz < 0) { a.copyWithin(-dz * n, 0); a.fill(0, 0, -dz * n); }
      if (dx !== 0) for (let row = 0; row < n; row++) {
        const i = row * n;
        if (dx > 0) { a.copyWithin(i, i + dx, i + n); a.fill(0, i + n - dx, i + n); }
        else { a.copyWithin(i - dx, i, i + n + dx); a.fill(0, i, i - dx); }
      }
      a.fill(0, 0, n); a.fill(0, n * (n - 1));
      for (let row = 1; row < n - 1; row++) a[row * n] = a[(row + 1) * n - 1] = 0;
    }
    this.dirty = true;
  }

  /** Sweep a pressure foot along the segment (no holes or chains of circles at racing speed). */
  press(ax: number, az: number, bx: number, bz: number, hw: number, strength = 1, speed = 0): number {
    if (!(strength > 0 && hw > 0 && Number.isFinite(this.x0))) return 0;
    const { cell, n, x0, z0 } = this, dx = bx - ax, dz = bz - az, d2 = dx * dx + dz * dz;
    const size = Math.max(0.9 * cell, hw), radius = 1.96 * size;
    const tow = d2 > 1e-6 ? Math.min(1.24,speed/120) / Math.sqrt(d2) : 0;
    const left = Math.max(2, Math.floor((Math.min(ax, bx) - radius - x0) / cell));
    const right = Math.min(n - 3, Math.floor((Math.max(ax, bx) + radius - x0) / cell));
    const top = Math.max(2, Math.floor((Math.min(az, bz) - radius - z0) / cell));
    const bottom = Math.min(n - 3, Math.floor((Math.max(az, bz) + radius - z0) / cell));
    let count = 0;
    for (let z = top; z <= bottom; z++) for (let x = left; x <= right; x++) {
      const px = x0 + (x + 0.5) * cell - ax, pz = z0 + (z + 0.5) * cell - az;
      const t = d2 > 0 ? Math.min(1, Math.max(0, (px * dx + pz * dz) / d2)) : 0;
      const rx = px - t * dx, rz = pz - t * dz, r = Math.sqrt(rx * rx + rz * rz) / size;
      if (r >= 1.96) continue;
      const i = z * n + x, k = Math.min(1.24, strength);
      const core = Math.max(0, 1 - r * r), lip = Math.max(0, 1 - ((r - 1.37) / 0.59) ** 2);
      const h = this.h[i], target = k * (0.179 * lip * lip - 0.31 * core * core);
      this.h[i] = target < 0 ? Math.min(h, target) : h < -0.022 ? h : Math.max(h, target);
      const heat = Math.min(1, (core * 1.7 + lip * 0.09) * k);
      // Only the first passage through intact crust imparts momentum. A hovering pod holds its dimple.
      const impulse = Math.max(0, heat - this.hot[i]);
      const push = impulse * 2.44 / size;
      this.vx[i] = bound(this.vx[i] + (rx + cell * 0.5) * push + dx*tow*impulse, MAX_V);
      this.vz[i] = bound(this.vz[i] + (rz + cell * 0.5) * push + dz*tow*impulse, MAX_V);
      this.hot[i] = Math.max(this.hot[i], heat); count++;
      this.open[i] = Math.max(this.open[i],Math.min(1,heat*1.19 + lip*0.092*k));
    }
    if (count) {
      this.left = Math.min(this.left, left); this.right = Math.max(this.right, right);
      this.top = Math.min(this.top, top); this.bottom = Math.max(this.bottom, bottom);
      this.rest = 6; this.dirty = true;
    }
    return count;
  }

  step(dt: number, wind = 0) {
    if (!this.active || !(dt > 0)) return;
    this.carry += Math.min(0.1, dt);
    while (this.carry >= DT) {
      this.solve(wind); this.carry -= DT; this.rest -= DT;
      if (this.rest <= 0) { this.clear(); break; }
    }
    this.dirty = true;
  }

  private solve(wind: number) {
    const { n, h, vx, vz, hot, nextX, nextZ, nextHeat, open, nextOpen } = this;
    const k = DT / this.cell, gravity = k * 9.81, spread = k * 0.26 / this.cell;
    // No uniform current needs solving. Grow the touched region by the largest stencil radius per step.
    const left = this.left = Math.max(1, this.left - 2), right = this.right = Math.min(n - 2, this.right + 2);
    const top = this.top = Math.max(1, this.top - 2), bottom = this.bottom = Math.min(n - 2, this.bottom + 2);
    // Staggered pressure gradient and viscous drag: cooler material moves less easily.
    for (let z = top; z <= bottom; z++) for (let i = z * n + left, end = z * n + right; i <= end; i++) {
      // Shear-thinning melt: a cold film resists motion until pressure or
      // shear breaks the crust open. Upwind flux transports momentum, too.
      const x = vx[i], w = vz[i], cold = (1 - hot[i])**2 * (1-0.56*open[i]);
      const shear = (Math.abs(x-vx[i-n]) + Math.abs(w-vz[i-1]))/this.cell;
      const viscosity = spread*(0.42 + 1.83*cold/(1 + shear));
      const drag = 1 - DT*(1.15 + 1.94*cold);
      const j = x > 0 ? i-1 : i+1, l = w > 0 ? i-n : i+n;
      const ux = x + (vx[i-1]+vx[i+1]+vx[i-n]+vx[i+n]-4*x)*viscosity
        + k*(Math.abs(x)*(vx[j]-x)+Math.abs(w)*(vx[l]-x));
      const uz = w + (vz[i-1]+vz[i+1]+vz[i-n]+vz[i+n]-4*w)*viscosity
        + k*(Math.abs(x)*(vz[j]-w)+Math.abs(w)*(vz[l]-w));
      // Rising melt drives a shallow current from hot channels under neighbouring rafts.
      const px = (ux + gravity*(h[i]-h[i+1]+0.073*(hot[i]-hot[i+1])))*drag;
      const pz = (uz + gravity*(h[i]-h[i+n]+0.073*(hot[i]-hot[i+n])))*drag;
      const yieldFactor = Math.max(0, 1 - 0.086*DT*cold / (Math.sqrt(px*px+pz*pz) + 1e-6));
      nextX[i] = bound(px*yieldFactor, MAX_V);
      nextZ[i] = bound(pz*yieldFactor, MAX_V);
    }
    // Continuity, then upwind transport of the torn crust with the melt. No read ever crosses a window edge.
    for (let z = top; z <= bottom; z++) for (let i = z * n + left, end = z * n + right; i <= end; i++) {
      const out = nextX[i] - nextX[i - 1] + nextZ[i] - nextZ[i - n];
      h[i] = bound((h[i] - k * 1.46 * out) * 0.994, LAVA_HEIGHT);
      const x = (nextX[i] + nextX[i - 1]) * 0.5 + 0.46;
      const zVel = (nextZ[i] + nextZ[i - n]) * 0.5 + 0.24;
      const t = hot[i], adv = Math.abs(x) * (hot[x < 0 ? i + 1 : i - 1] - t) + Math.abs(zVel) * (hot[zVel < 0 ? i + n : i - n] - t);
      const diffusion = (hot[i - 1] + hot[i + 1] + hot[i - n] + hot[i + n] - 4 * t) * spread * 0.58;
      const loss = DT*((0.39+0.29*wind)*t + 0.53*t**4);
      const strain = Math.max(0,out/this.cell-0.12);
      const fissure = Math.min(0.42,strain*0.36)*(1-open[i]);
      nextHeat[i] = Math.min(1, Math.max(0, t + k*adv + diffusion - loss - 0.00032 + fissure*DT));
      const sheet = open[i];
      const carry = Math.abs(x)*(open[x<0 ? i+1 : i-1]-sheet) + Math.abs(zVel)*(open[zVel<0 ? i+n : i-n]-sheet);
      const freeze = Math.max(0,0.68-t) * (0.71+wind*0.21) + 0.53*Math.max(0,-out);
      nextOpen[i] = Math.min(1,Math.max(0,sheet + k*carry + DT*(fissure*1.59 - freeze*sheet - 0.041)));
    }
    this.vx = nextX; this.vz = nextZ; this.hot = nextHeat;
    this.nextX = vx; this.nextZ = vz; this.nextHeat = hot;
    this.open = nextOpen; this.nextOpen = open;
  }

  /** A single RGBA8 upload: displacement, exposed heat, flow x/z. */
  pack() {
    const { bytes, vx, vz, h, hot } = this;
    for (let i = 0; i < h.length; i++) {
      bytes[i * 4] = 128 + Math.round(h[i] * (127 / LAVA_HEIGHT));
      bytes[i * 4 + 1] = Math.round((hot[i]*0.78 + this.open[i]*0.22) * 255);
      bytes[i * 4 + 2] = 128 + Math.round(vx[i] * (127 / MAX_V));
      bytes[i * 4 + 3] = 128 + Math.round(vz[i] * (127 / MAX_V));
    }
    this.dirty = false;
  }

  private read(grid: Float32Array, x: number, z: number) {
    const u = Math.floor((x - this.x0) / this.cell), v = Math.floor((z - this.z0) / this.cell);
    return u >= 0 && u < this.n && v >= 0 && v < this.n ? grid[v * this.n + u] : 0;
  }
  at(x: number, z: number) { return this.read(this.h, x, z); }
  heatAt(x: number, z: number) { return this.read(this.hot, x, z); }
  openAt(x: number, z: number) { return this.read(this.open, x, z); }
}