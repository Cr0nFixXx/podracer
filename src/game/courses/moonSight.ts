// ===== What one sees from inside a hall of the station (2027-01-01) =====
// A hall is a closed corridor: upright walls of steel, slanted panes above them, a roof, a gate at either end. From the eye 256 rays go out level with the
// ground. Each says how far it is to the wall, and between which two slopes it gets out: under the lintel of a gate, or up through a pane. What lies behind
// the wall and outside that gap is out of sight. Bends do the most: three halls in a row are one picture of 300 m.
import type * as THREE from 'three/webgpu';
import type { Sample, TrackData } from '../trackBuilder';
import type { Blinds } from '../render/blinds';
import { gapAt, type Hall, hallOf, profileOf } from './moonPlan';

const RAYS = 256, MASK = RAYS - 1, TURN = RAYS / (2 * Math.PI), STEP = 6;
/** the closed skin runs this far outside the clear width (m), and so close (m) to a pane one looks at what stands behind it */
const SKIN = 0.9, CLOSE = 140;
const COS = Float64Array.from({ length: RAYS }, (_, b) => Math.cos(b / TURN)), SIN = Float64Array.from({ length: RAYS }, (_, b) => Math.sin(b / TURN));
/** what a ray met: a sample (>= 0) with the side of the wall, or one of the two gates */
const GATE_A = -1, GATE_B = -2, NOTHING = -9;
interface Gate { x: number; y: number; z: number; /** level, out of the hall */ ox: number; oz: number; half: number; /** height of the opening */ free: number }

export class HallSight implements Blinds {
  private readonly cells = new Map<string, number[]>(); private readonly gates: Gate[][] = []; private readonly C = 90;
  private ex = NaN; private ey = NaN; private ez = NaN; /** the hall the eye is in, -1 = none */ hall = -1; private some = false; /** hides nothing any more (the harness compares with and without) */ off = false;
  /** metres to the wall, and the gap a ray gets out through (slopes, lo > hi = none) */
  private readonly far = new Float64Array(RAYS); private readonly lo = new Float64Array(RAYS); private readonly hi = new Float64Array(RAYS); private readonly hit = new Int32Array(RAYS); private readonly wall = new Int8Array(RAYS);
  /** halls of the last cameras: splitscreen has two, and both share the shadows */ private readonly lately: number[][] = [[], [], [], []]; private turn = 0;

  /** `open`: is there a pane in the slant at sample `i` (as the hall counts them) on side `sd`? */
  constructor(private readonly td: TrackData, readonly halls: Hall[], private readonly open: (hall: number, i: number, sd: number) => boolean) {
    halls.forEach((h, n) => {
      for (let i = h.from; i <= h.to; i += 3) { const s = this.at(i), k = `${Math.floor(s.x / this.C)}/${Math.floor(s.z / this.C)}`, l = this.cells.get(k); if (l) l.push(n, i); else this.cells.set(k, [n, i]); }
      this.gates.push([[h.from, -1], [h.to, 1]].map(([i, d]) => { const s = this.at(i), r = hallOf(s)!, l = Math.hypot(s.tx, s.tz) || 1; return { x: s.x + s.rx * r.mid, y: s.y + s.ramp, z: s.z + s.rz * r.mid, ox: d * s.tx / l, oz: d * s.tz / l, half: r.half + 2, free: r.high * 0.6 + 2 }; }));
    });
  }
  private at(i: number): Sample { const S = this.td.main.samples, N = S.length; return S[((i % N) + N) % N]; }

  look(camera: THREE.Camera): boolean { if (this.off) return false; const e = camera.matrixWorld.elements; return this.stand(e[12], e[13], e[14]); }
  /** the same for a point */
  stand(x: number, y: number, z: number): boolean {
    if (x === this.ex && y === this.ey && z === this.ez) return this.some;
    this.ex = x; this.ey = y; this.ez = z; this.hall = -1; if (!this.halls.length) return (this.some = false);
    // the nearest sample that has a hall round it
    let best = 1e9, n = -1, i = 0; const a = Math.floor(x / this.C), b = Math.floor(z / this.C);
    for (let u = a - 1; u <= a + 1; u++) for (let v = b - 1; v <= b + 1; v++) { const l = this.cells.get(`${u}/${v}`); if (l) for (let k = 0; k < l.length; k += 2) { const s = this.at(l[k + 1]), d = (s.x - x) ** 2 + (s.z - z) ** 2; if (d < best) { best = d; n = l[k]; i = l[k + 1]; } } }
    if (n >= 0) {
      const h = this.halls[n], s = this.at(i), r = hallOf(s)!, lat = (x - s.x) * s.rx + (z - s.z) * s.rz - r.mid, along = (x - s.x) * s.tx + (z - s.z) * s.tz, up = y - s.y - s.ramp;
      if (Math.abs(lat) < r.half + 0.4 && up > -14 && up < r.high + 1 && !(i === h.from && along < -0.5) && !(i >= h.to - 2 && along > (h.to - i) * 2.1 + 0.5) && Math.abs(along) < 16) { this.hall = n; this.cast(n, i, lat); }
    }
    const now = this.lately[this.turn = (this.turn + 1) & 3]; now.length = 0;
    if (this.hall >= 0) now.push(this.hall); else this.gates.forEach((g, k) => { if (g.some(q => { const f = (x - q.x) * q.ox + (z - q.z) * q.oz; return f > -30 && Math.hypot(x - q.x, z - q.z) < 320; })) now.push(k); });
    return (this.some = true);
  }

  private cast(n: number, i: number, lat: number) {
    const h = this.halls[n], { far, lo, hi, hit, wall, ex, ey, ez } = this; far.fill(1e9); hit.fill(NOTHING);
    const ray = (ax: number, az: number, bx: number, bz: number, what: number, sd: number) => {
      const dx = bx - ax, dz = bz - az, from = Math.atan2(az, ax); let turn = Math.atan2(bz, bx) - from; if (turn > Math.PI) turn -= 2 * Math.PI; else if (turn < -Math.PI) turn += 2 * Math.PI;
      const up = ax * dz - az * dx, last = Math.floor(Math.max(from, from + turn) * TURN);
      for (let k = Math.ceil(Math.min(from, from + turn) * TURN); k <= last; k++) { const b = k & MASK, t = up / (COS[b] * dz - SIN[b] * dx); if (t > 0 && t < far[b]) { far[b] = t; hit[b] = what; wall[b] = sd; } }
    };
    const edge = (j: number, sd: number): [number, number] => { const s = this.at(j), q = hallOf(s)!, u = q.mid + sd * (q.half + SKIN); return [s.x + s.rx * u - ex, s.z + s.rz * u - ez]; };
    for (const sd of [-1, 1]) { let [px, pz] = edge(h.from, sd); for (let j = h.from; j < h.to;) { const e = Math.min(h.to, j + STEP), [qx, qz] = edge(e, sd); ray(px, pz, qx, qz, j, sd); px = qx; pz = qz; j = e; } }
    for (const [j, what] of [[h.from, GATE_A], [h.to, GATE_B]]) { const [ax, az] = edge(j, -1), [bx, bz] = edge(j, 1); ray(ax, az, bx, bz, what, 0); }
    for (let b = 0; b < RAYS; b++) {
      const what = hit[b], D = far[b]; lo[b] = Infinity; hi[b] = -Infinity;
      if (what === NOTHING) { lo[b] = -Infinity; hi[b] = Infinity; continue; } // (a crack between two pieces of wall: better too much than a hole)
      if (what < 0) { const g = this.gates[n][what === GATE_A ? 0 : 1]; lo[b] = -Infinity; hi[b] = Math.max(0.02, (g.y + g.free - ey) / Math.max(1, D)) + 0.01; continue; }
      const sd = wall[b], s = this.at(what), r = hallOf(s)!, c = lat * sd, prof = profileOf(r.up), part = Math.min(1, Math.max(0.05, (prof[2][0] * r.half - c) / Math.max(0.5, r.half - c)));
      // the pane leans inwards: a steep ray leaves the hall earlier than one that just clears the sill
      const first = i + (what - i) * part; let glass = false; const A = Math.floor(Math.min(first, what)) - 2, E = Math.ceil(Math.max(first, what)) + STEP + 2; for (let j = A; j <= E && !glass; j += 4) glass = this.open(n, Math.max(h.from, Math.min(h.to - 1, j)), sd);
      const floor = s.y + s.ramp; let gap = false; for (let j = A; j <= E && !gap; j += 4) gap = gapAt(h, Math.max(h.from, Math.min(h.to - 1, j)), sd);
      if (gap) { lo[b] = -Infinity; hi[b] = (floor + prof[2][1] * r.high + 4 - ey) / Math.max(1, D * part) + 0.01; continue; } // (a gallery: no wall, no pane, only pillars)
      if (!glass) continue; lo[b] = (floor + prof[1][1] * r.high - 4 - ey) / D - 0.006; hi[b] = (floor + prof[2][1] * r.high + 4 - ey) / Math.max(1, D * part) + 0.01;
    }
  }

  hides(x: number, y: number, z: number, r: number, low: number, top: number, hall: number): boolean {
    const dx = x - this.ex, dz = z - this.ez, d = Math.hypot(dx, dz), near = Math.max(0, d - r);
    if (this.hall < 0) { // from outside: what stands in a hall is seen through its gates, or through a pane from close by
      if (hall <= 0 || near < CLOSE) return false; for (const g of this.gates[hall - 1]) if (this.through(g, x, y, z, r)) return false; return true;
    }
    const beyond = hall === -1 || (hall > 0 && hall !== this.hall + 1) || (hall < -1 && hall !== -2 - this.hall), far = d + r, up = top - this.ey, down = low - this.ey, { lo, hi } = this;
    let a = 0, e = MASK; if (d > r + 0.01) { const m = Math.atan2(dz, dx), w = Math.asin(Math.min(1, r / d)); a = Math.floor((m - w) * TURN) - 1; e = Math.ceil((m + w) * TURN) + 1; if (e - a > MASK) { a = 0; e = MASK; } }
    for (let k = a; k <= e; k++) {
      const b = k & MASK, D = this.far[b]; if (!beyond && near < D + 2) return false;
      const n = Math.max(0.5, near, beyond ? D : 0); if ((up > 0 ? up / n : up / far) > lo[b] && (down > 0 ? down / far : down / n) < hi[b]) return false;
    }
    return true;
  }
  /** does the line from the eye to a ball behind a gate pass its opening? */
  private through(g: Gate, x: number, y: number, z: number, r: number): boolean {
    const f = (this.ex - g.x) * g.ox + (this.ez - g.z) * g.oz, behind = (g.x - x) * g.ox + (g.z - z) * g.oz; if (f < -2 || behind < -r - 4) return false; if (behind <= r + 4 || f < 4) return true;
    const t = f / (f + behind), R = r * t + 3, px = this.ex + (x - this.ex) * t, py = this.ey + (y - this.ey) * t, pz = this.ez + (z - this.ez) * t; return Math.abs((px - g.x) * -g.oz + (pz - g.z) * g.ox) < g.half + R && py - g.y < g.free + R && py - g.y > -12 - R;
  }
  shades(hall: number): boolean { return this.off || hall <= 0 || this.lately.some(l => l.includes(hall - 1)); }
}
