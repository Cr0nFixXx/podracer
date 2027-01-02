// ===== How broken things move (plan step 2H, 2026-12-26) =====
// Pure: no three, no browser, no dice of the machine. Where the pieces of a crate end up depends on two things only: the blow (one small
// message) and the road. Every machine of an online race works it out for itself and gets the same heap, to the last bit:
//  - a fixed step (1/90 s) counted from the moment of the blow, never from the picture,
//  - only + − × ÷ and √, which every browser rounds alike. sin, cos, pow and hypot do not,
//  - a message that comes late is no problem: the pile starts again at the blow and catches up.
// Pieces touch the road and its walls, not each other, and never a pod: what a hit costs is up to the physics and stays as it was.

export const HZ = 90, DT = 1 / HZ, GRAVITY = 24;
/** A piece that is still on the move after this many steps is put to rest (a barrel on a long slope). */
const LONGEST = HZ * 15;
const MOST_SPEED = 36, MOST_SPIN = 19;

/** One piece: its middle and half its size in the frame of the whole thing. `round` = a drum that rolls about its own y axis. */
export interface Body { c: [number, number, number]; h: [number, number, number]; round?: boolean; /** 1 = as heavy as a crate panel */ m: number; /** the points it can stand on, from its middle (x, y, z one after the other); without them the corners of its box */ feet?: number[] }
/** The hit that broke it: race clock in ms, speed of what hit it, direction from the thing to that (x, z). `by` settles a tie. */
export interface Blow { t: number; by: number; v: [number, number, number]; n: [number, number] }
/** Air or a blast going over loose pieces: where, which way (x, z), how strong (m/s), how far (m). */
export interface Wave { t: number; by: number; at: [number, number, number]; d: [number, number]; p: number; r: number }
export interface Stand { x: number; y: number; z: number; /** quaternion */ q: [number, number, number, number]; scale: number }

/** The samples of a road as the pieces see it (trackBuilder.ts, `Sample` fits). */
export interface RoadPoint { x: number; y: number; z: number; tx: number; tz: number; rx: number; rz: number; bank: number; hw: number; ramp: number; gap?: boolean; openL?: boolean; openR?: boolean; /** open land beside the road (riverCourse.ts): its side, metres to the level part, height, width */ glade?: Land; gladeToo?: Land }
interface Land { side: -1 | 1; gap: number; level: number; fly: number }
const fine = (v: number, k: number) => Math.round(v * k) / k;

/** The road under a point, taken from its samples alone: the drawn land differs from machine to machine with the graphics settings. */
export class Road {
  y = 0; nx = 0; ny = 1; nz = 0; lat = 0; hw = 0; rx = 1; rz = 0; i = 0; /** nothing below: a gap, or over an open edge */ none = false;
  private readonly s: RoadPoint[]; /** open land left and right of a sample */ private readonly land: [Land | null, Land | null][];
  constructor(s: readonly RoadPoint[], private closed: boolean) { // (rounded once: the angle functions that laid the road differ in the last bit between browsers)
    this.s = s.map(p => ({ x: fine(p.x, 4096), y: fine(p.y, 4096), z: fine(p.z, 4096), tx: fine(p.tx, 65536), tz: fine(p.tz, 65536), rx: fine(p.rx, 65536), rz: fine(p.rz, 65536), bank: fine(p.bank, 65536), hw: fine(p.hw, 4096), ramp: fine(p.ramp || 0, 4096), gap: p.gap, openL: p.openL, openR: p.openR }));
    const on = (p: RoadPoint, side: number): Land | null => { const g = p.glade?.side === side ? p.glade : p.gladeToo?.side === side ? p.gladeToo : null; return g && { side: g.side, gap: fine(g.gap, 4096), level: fine(g.level, 4096), fly: fine(g.fly, 4096) }; }; this.land = s.map(p => [on(p, -1), on(p, 1)]);
  }
  at(x: number, z: number, hint: number) {
    const S = this.s, n = S.length; let i = hint, d = 0;
    for (let k = 0; k < 90; k++) {
      const s = S[i], j = i + 1 < n ? i + 1 : this.closed ? 0 : i, q = S[j], half = ((q.x - s.x) * s.tx + (q.z - s.z) * s.tz) * 0.5 || 1;
      d = (x - s.x) * s.tx + (z - s.z) * s.tz;
      if (d > half && j !== i) i = j; else if (d < -half && (i > 0 || this.closed)) i = i > 0 ? i - 1 : n - 1; else break;
    }
    const s = S[i], fwd = d >= 0, j = fwd ? (i + 1 < n ? i + 1 : this.closed ? 0 : i) : (i > 0 ? i - 1 : this.closed ? n - 1 : i), q = S[j];
    const run = (q.x - s.x) * s.tx + (q.z - s.z) * s.tz, slope = run > 0.2 || run < -0.2 ? (q.y + (q.ramp || 0) - s.y - (s.ramp || 0)) / run : 0;
    const lat = (x - s.x) * s.rx + (z - s.z) * s.rz, ax = -slope * s.tx + s.bank * s.rx, az = -slope * s.tz + s.bank * s.rz, l = 1 / Math.sqrt(ax * ax + 1 + az * az);
    this.i = i; this.lat = lat; this.hw = s.hw; this.rx = s.rx; this.rz = s.rz;
    this.y = fine(s.y + (s.ramp || 0) + slope * d - lat * s.bank, 2048); this.nx = fine(ax * l, 4096); this.ny = fine(l, 4096); this.nz = fine(az * l, 4096);
    this.none = !!s.gap || (lat > s.hw + 0.3 && !!s.openR) || (lat < -s.hw - 0.3 && !!s.openL);
    // on open land the ground goes down over a low bank and on level, as `frameAt` (trackBuilder.ts) has it for the pods
    const k = lat > 0 ? 1 : 0, g = this.land[i][k], out = (lat > 0 ? lat : -lat) - s.hw; if (!g || s.gap) return;
    this.hw = s.hw + g.fly; if (out <= 0) return;
    const h = this.land[j][k] ?? g, fall = run > 0.2 || run < -0.2 ? (h.level - g.level) / run : 0, edge = s.y + (s.ramp || 0) + slope * d - g.side * s.hw * s.bank + 0.26, wide = g.gap > 5.6 ? g.gap : 5.6, t = out < wide ? out / wide : 1, u = t * t * (3 - 2 * t), m = 1 / Math.sqrt(1 + fall * fall);
    this.y = fine(edge + (g.level + fall * d + 0.12 - edge) * u, 2048); this.nx = fine(-fall * s.tx * m, 4096); this.ny = fine(m, 4096); this.nz = fine(-fall * s.tz * m, 4096); this.none = false;
  }
}

/** whole-number dice: the same row of numbers everywhere */
export function dice(seed: number) { let a = seed | 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** place 0 … 2, speed 3 … 5, turn 6 … 9, spin 10 … 12, road sample 13, calm steps 14, state 15 (0 moving, 1 at rest, 2 gone) */
export const ROW = 16;
export const MOVING = 0, RESTING = 1, GONE = 2;

/** The pieces of one thing after it broke. */
export class Pile {
  readonly s: Float64Array; blow: Blow | null = null; /** steps since the blow */ n = 0; /** pieces that move */ awake = 0; readonly waves: Wave[] = [];
  private next = 0;
  constructor(readonly bodies: readonly Body[], readonly stand: Stand, private seed: number, private road: Road, private hint: number) { this.s = new Float64Array(bodies.length * ROW); this.whole(); }

  /** every piece where it belongs, nothing has happened yet */
  private whole() {
    const { x, y, z, q, scale } = this.stand;
    this.bodies.forEach((b, k) => {
      const o = k * ROW, s = this.s, [cx, cy, cz] = b.c, r = turn(q[0], q[1], q[2], q[3], cx * scale, cy * scale, cz * scale);
      s.fill(0, o, o + ROW); s[o] = x + r[0]; s[o + 1] = y + r[1]; s[o + 2] = z + r[2]; s[o + 6] = q[0]; s[o + 7] = q[1]; s[o + 8] = q[2]; s[o + 9] = q[3]; s[o + 13] = this.hint; s[o + 15] = RESTING;
    });
    this.n = 0; this.awake = 0; this.next = 0;
  }

  /** It is hit. False when an earlier blow is known already: on two machines the same crate can be hit at once, the first hit counts. */
  hit(b: Blow): boolean {
    const a = this.blow; if (a && (a.t < b.t || (a.t === b.t && a.by <= b.by))) return false;
    this.blow = b; this.start(); return true;
  }
  /** A wave goes over it. One that comes late sends the pile back to the blow. */
  push(w: Wave) {
    if (!this.blow || w.t < this.blow.t || this.waves.some(o => o.t === w.t && o.by === w.by)) return;
    let k = this.waves.length; while (k > 0 && (this.waves[k - 1].t > w.t || (this.waves[k - 1].t === w.t && this.waves[k - 1].by > w.by))) k--;
    this.waves.splice(k, 0, w); if (this.stepOf(w.t) < this.n) this.start();
  }
  private stepOf(t: number) { return Math.max(0, Math.ceil((t - this.blow!.t) * HZ / 1000)); }

  private start() {
    this.whole(); const { v, n } = this.blow!, s = this.s, rnd = dice(this.seed), speed = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]), size = this.stand.scale;
    const fl = Math.sqrt(v[0] * v[0] + v[2] * v[2]) || 1, sx = -v[2] / fl, sz = v[0] / fl; // across the way it flew
    this.bodies.forEach((b, k) => {
      const o = k * ROW, rx = s[o] - this.stand.x, ry = s[o + 1] - this.stand.y, rz = s[o + 2] - this.stand.z, flat = Math.sqrt(rx * rx + rz * rz) + 0.25;
      const near = Math.max(-1, Math.min(1, (rx * n[0] + rz * n[1]) / flat)); // the side that was hit flies farthest
      const part = (0.05 + 0.21 * rnd()) * (1 + 0.35 * near) / (0.5 + 0.5 * b.m), out = 2.4 + 4.2 * rnd(), across = (rnd() - 0.5) * speed * 0.13;
      let vx = v[0] * part + rx / flat * out + sx * across, vy = Math.max(0, v[1]) * 0.2 + 1.6 + 4.6 * rnd() + speed * 0.018, vz = v[2] * part + rz / flat * out + sz * across;
      const sp = Math.sqrt(vx * vx + vy * vy + vz * vz); if (sp > MOST_SPEED) { const f = MOST_SPEED / sp; vx *= f; vy *= f; vz *= f; }
      const rr = rx * rx + ry * ry + rz * rz + 0.4, whirl = 2.5 + speed * 0.035;
      let wx = (ry * vz - rz * vy) / rr * 0.45 + (rnd() - 0.5) * 2 * whirl, wy = (rz * vx - rx * vz) / rr * 0.45 + (rnd() - 0.5) * 2 * whirl, wz = (rx * vy - ry * vx) / rr * 0.45 + (rnd() - 0.5) * 2 * whirl;
      const sw = Math.sqrt(wx * wx + wy * wy + wz * wz); if (sw > MOST_SPIN) { const f = MOST_SPIN / sw; wx *= f; wy *= f; wz *= f; }
      s[o + 3] = vx; s[o + 4] = vy; s[o + 5] = vz; s[o + 10] = wx; s[o + 11] = wy; s[o + 12] = wz; s[o + 15] = MOVING;
    });
    this.awake = this.bodies.length; void size;
  }

  /** On to race time `ms`, at most `most` steps. True when a piece has moved. */
  advance(ms: number, most = 900): boolean {
    if (!this.blow) return false;
    const to = Math.floor((ms - this.blow.t) * HZ / 1000); let moved = false;
    while (this.n < to && most > 0) {
      while (this.next < this.waves.length && this.stepOf(this.waves[this.next].t) <= this.n) this.sweep(this.waves[this.next++]);
      if (!this.awake) { this.n = this.next < this.waves.length ? Math.min(to, Math.max(this.n + 1, this.stepOf(this.waves[this.next].t))) : to; continue; }
      for (let k = 0; k < this.bodies.length; k++) if (this.s[k * ROW + 15] === MOVING) this.step(k);
      this.n++; most--; moved = true;
    }
    return moved;
  }
  /** straight to where everything lies still (too many pieces in the air at once) */
  settle() { for (let k = 0; this.awake && k < LONGEST * 2; k++) { while (this.next < this.waves.length && this.stepOf(this.waves[this.next].t) <= this.n) this.sweep(this.waves[this.next++]); for (let i = 0; i < this.bodies.length; i++) if (this.s[i * ROW + 15] === MOVING) this.step(i); this.n++; } }

  private sweep(w: Wave) {
    const s = this.s;
    this.bodies.forEach((b, k) => {
      const o = k * ROW; if (s[o + 15] === GONE) return;
      const x = s[o] - w.at[0], y = s[o + 1] - w.at[1], z = s[o + 2] - w.at[2], d = Math.sqrt(x * x + y * y + z * z); if (d >= w.r) return;
      const f = w.p * (1 - d / w.r) / (0.45 + 0.55 * b.m), l = 1 / (Math.sqrt(x * x + z * z) + 0.4), side = ((k * 7 + 3) % 5 - 2) * 0.16;
      s[o + 3] += w.d[0] * f + x * l * f * 0.55 - w.d[1] * f * side; s[o + 4] += f * 0.36; s[o + 5] += w.d[1] * f + z * l * f * 0.55 + w.d[0] * f * side;
      s[o + 10] += w.d[1] * f * 0.55; s[o + 11] += side * f; s[o + 12] -= w.d[0] * f * 0.55;
      if (s[o + 15] === RESTING) { s[o + 15] = MOVING; this.awake++; } s[o + 14] = 0;
    });
  }

  private step(k: number) {
    const s = this.s, o = k * ROW, b = this.bodies[k], size = this.stand.scale, hx = b.h[0] * size, hy = b.h[1] * size, hz = b.h[2] * size, g = this.road;
    let vx = s[o + 3], vy = s[o + 4] - GRAVITY * DT, vz = s[o + 5], wx = s[o + 10], wy = s[o + 11], wz = s[o + 12];
    let px = s[o] + vx * DT, py = s[o + 1] + vy * DT, pz = s[o + 2] + vz * DT, qx = s[o + 6], qy = s[o + 7], qz = s[o + 8], qw = s[o + 9];
    const h = DT * 0.5, ax = qx + h * (wx * qw + wy * qz - wz * qy), ay = qy + h * (wy * qw + wz * qx - wx * qz), az = qz + h * (wz * qw + wx * qy - wy * qx), aw = qw - h * (wx * qx + wy * qy + wz * qz);
    const ql = 1 / Math.sqrt(ax * ax + ay * ay + az * az + aw * aw); qx = ax * ql; qy = ay * ql; qz = az * ql; qw = aw * ql;
    g.at(px, pz, s[o + 13]); s[o + 13] = g.i; let touched = false;
    if (g.none) { if (py < g.y - 70) { s[o + 15] = GONE; this.awake--; return; } }
    else {
      const wall = g.hw - 0.3; // the walls of the road hold the pieces: what lies on it stays on it
      if (g.lat > wall || g.lat < -wall) {
        const side = g.lat > 0 ? 1 : -1, over = g.lat * side - wall, vl = (vx * g.rx + vz * g.rz) * side; if (over < 6) { px -= g.rx * side * over; pz -= g.rz * side * over; }
        if (vl > 0) { const f = side * vl * 1.4; vx -= g.rx * f; vz -= g.rz * f; wy *= 0.6; }
      }
      // rows of the rotation matrix
      const m0 = 1 - 2 * (qy * qy + qz * qz), m1 = 2 * (qx * qy - qz * qw), m2 = 2 * (qx * qz + qy * qw), m3 = 2 * (qx * qy + qz * qw), m4 = 1 - 2 * (qx * qx + qz * qz), m5 = 2 * (qy * qz - qx * qw), m6 = 2 * (qx * qz - qy * qw), m7 = 2 * (qy * qz + qx * qw), m8 = 1 - 2 * (qx * qx + qy * qy);
      const gap = (py - g.y) * g.ny, ix = 3 / (hy * hy + hz * hz), iy = 3 / (hx * hx + hz * hz), iz = 3 / (hx * hx + hy * hy); // (mass 1: only the shape matters here)
      let deep = 0;
      const touch = (rx: number, ry: number, rz: number) => {
        const d = gap + rx * g.nx + ry * g.ny + rz * g.nz; if (d >= 0) return;
        touched = true; if (-d > deep) deep = -d;
        const ux = vx + wy * rz - wz * ry, uy = vy + wz * rx - wx * rz, uz = vz + wx * ry - wy * rx, un = ux * g.nx + uy * g.ny + uz * g.nz; if (un >= 0) return;
        // how the piece answers a push along (dx, dy, dz) at this corner
        const push = (dx: number, dy: number, dz: number, want: number, most: number) => {
          const cx = ry * dz - rz * dy, cy = rz * dx - rx * dz, cz = rx * dy - ry * dx, lx = (m0 * cx + m3 * cy + m6 * cz) * ix, ly = (m1 * cx + m4 * cy + m7 * cz) * iy, lz = (m2 * cx + m5 * cy + m8 * cz) * iz;
          const tx = m0 * lx + m1 * ly + m2 * lz, ty = m3 * lx + m4 * ly + m5 * lz, tz = m6 * lx + m7 * ly + m8 * lz, j = Math.min(most, want / (1 + cx * tx + cy * ty + cz * tz));
          vx += dx * j; vy += dy * j; vz += dz * j; wx += tx * j; wy += ty * j; wz += tz * j; return j;
        };
        const jn = push(g.nx, g.ny, g.nz, -un * (un < -2.2 ? 1.3 : 1), 1e9);
        const sx = vx + wy * rz - wz * ry, sy = vy + wz * rx - wx * rz, sz = vz + wx * ry - wy * rx, sn = sx * g.nx + sy * g.ny + sz * g.nz, fx = sx - g.nx * sn, fy = sy - g.ny * sn, fz = sz - g.nz * sn, fl = Math.sqrt(fx * fx + fy * fy + fz * fz);
        if (fl > 1e-4) push(-fx / fl, -fy / fl, -fz / fl, fl, jn * 0.62);
      };
      for (let pass = 0; pass < 2; pass++) if (b.round) {
        const kn = m1 * g.nx + m4 * g.ny + m7 * g.nz, dx = -g.nx + m1 * kn, dy = -g.ny + m4 * kn, dz = -g.nz + m7 * kn, dl = Math.sqrt(dx * dx + dy * dy + dz * dz);
        for (let e = -1; e <= 1; e += 2) {
          const ex = m1 * hy * e, ey = m4 * hy * e, ez = m7 * hy * e;
          if (dl > 0.12) { const f = hx / dl; touch(ex + dx * f, ey + dy * f, ez + dz * f); }
          else for (let c = 0; c < 4; c++) { const u = c === 0 ? hx : c === 1 ? -hx : 0, w = c === 2 ? hx : c === 3 ? -hx : 0; touch(ex + m0 * u + m2 * w, ey + m3 * u + m5 * w, ez + m6 * u + m8 * w); }
        }
      } else if (b.feet) { const f = b.feet, m = f.length; if (gap < hx + hy + hz) for (let c = 0; c < m; c += 3) { const e = pass ? m - 3 - c : c, x = f[e] * size, y = f[e + 1] * size, z = f[e + 2] * size; touch(m0 * x + m1 * y + m2 * z, m3 * x + m4 * y + m5 * z, m6 * x + m7 * y + m8 * z); } }
      else if (gap < hx + hy + hz) for (let c = pass ? 7 : 0; pass ? c >= 0 : c < 8; c += pass ? -1 : 1) {
        const x = c & 1 ? hx : -hx, y = c & 2 ? hy : -hy, z = c & 4 ? hz : -hz; touch(m0 * x + m1 * y + m2 * z, m3 * x + m4 * y + m5 * z, m6 * x + m7 * y + m8 * z);
      }
      if (deep > 0.004) { const f = Math.min(deep - 0.004, 0.5) * 0.35; px += g.nx * f; py += g.ny * f; pz += g.nz * f; }
    }
    const air = 1 - 0.03 * DT, roll = touched ? 1 - (b.round ? 1.9 : 3.6) * DT : 1 - 0.1 * DT, slide = touched ? 1 - (b.round ? 0.4 : 1.1) * DT : 1;
    vx *= air * slide; vy *= air; vz *= air * slide; wx *= roll; wy *= roll; wz *= roll;
    if (touched) { // what rolls or tips is stopped by a constant drag as well, otherwise a drum creeps down every slope
      const w = Math.sqrt(wx * wx + wy * wy + wz * wz), stop = (b.round ? 2.6 : 5) * DT, f = w > stop ? 1 - stop / w : 0; wx *= f; wy *= f; wz *= f;
      const l = Math.sqrt(vx * vx + vz * vz), drag = 2.4 * DT, e = l > drag ? 1 - drag / l : 0; vx *= e; vz *= e;
    }
    const slow = touched && vx * vx + vy * vy + vz * vz < 0.12 && wx * wx + wy * wy + wz * wz < 0.3; s[o + 14] = slow ? s[o + 14] + 1 : 0;
    s[o] = px; s[o + 1] = py; s[o + 2] = pz; s[o + 6] = qx; s[o + 7] = qy; s[o + 8] = qz; s[o + 9] = qw;
    if (s[o + 14] > 14 || (touched && this.n > LONGEST)) { vx = vy = vz = wx = wy = wz = 0; s[o + 14] = 0; s[o + 15] = RESTING; this.awake--; }
    s[o + 3] = vx; s[o + 4] = vy; s[o + 5] = vz; s[o + 10] = wx; s[o + 11] = wy; s[o + 12] = wz;
  }

  /** where everything lies, for a comparison between machines */
  get print(): string { let h = 2166136261; const v = new DataView(this.s.buffer); for (let i = 0; i < this.s.byteLength; i += 4) { h ^= v.getUint32(i, true); h = Math.imul(h, 16777619); } return (h >>> 0).toString(16); }
}

function turn(qx: number, qy: number, qz: number, qw: number, x: number, y: number, z: number): [number, number, number] {
  const tx = 2 * (qy * z - qz * y), ty = 2 * (qz * x - qx * z), tz = 2 * (qx * y - qy * x);
  return [x + qw * tx + qy * tz - qz * ty, y + qw * ty + qz * tx - qx * tz, z + qw * tz + qx * ty - qy * tx];
}
