// ===== The layers of a canyon wall (step 2KZD, 2026-12-29) =====
// The walls had a relief of sine waves: one groove every nine metres, all the way up. From the road that read as a curtain, and where a rim was cut
// level as a row of battlements. Rock does not do that. It lies in layers, and each of them breaks in its own way: soft ones crumble back, hard ones
// stand as blocks of uneven width, some of which have fallen out, and water opens gullies wherever it likes.
// The pile of layers is the same over a whole course (it was laid down flat), so ledges, colours and edges line up from one wall to the next.
import { valueNoise } from './landRim';

const h1 = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const LOW = -340, HIGH = 700, FINE = 4;

export interface Bed { /** lower and upper edge, metres above the sea */ lo: number; hi: number; /** 0 crumbles … 1 stands */ hard: number; /** mean width of its blocks, m */ block: number }
/** what a cross-section has in common over its whole height */
export interface Column { along: number; key: number; /** noses and bays, m */ bay: number; /** gully: depth at the rim, m */ gully: number }

export class Strata {
  readonly beds: Bed[] = [];
  private readonly grid: Uint16Array;

  constructor(/** thickness of an ordinary layer, m */ readonly mean: number, readonly seed: number) {
    for (let y = LOW, i = 0; y < HIGH; i++) {
      const r = h1(i * 3.77 + seed), bank = h1(i * 1.31 + seed * 0.7) > 0.8, soft = !bank && h1(i * 5.93 + seed * 1.3) < 0.4;
      const thick = mean * (bank ? 1.6 + 1.9 * r : soft ? 0.24 + 0.4 * r : 0.45 + 0.9 * r);
      this.beds.push({ lo: y, hi: y + thick, hard: bank ? 1 : soft ? 0.1 + 0.2 * r : 0.55 + 0.35 * h1(i * 9.1 + seed), block: (bank ? 5.5 : 2.6) + (bank ? 9 : 5.5) * h1(i * 2.3 + seed * 1.9) }); y += thick;
    }
    this.grid = new Uint16Array((HIGH - LOW) * FINE); for (let k = 0, i = 0; k < this.grid.length; k++) { const y = LOW + (k + 0.5) / FINE; while (i < this.beds.length - 1 && y > this.beds[i].hi) i++; this.grid[k] = i; }
  }

  index(y: number) { return this.grid[Math.max(0, Math.min(this.grid.length - 1, Math.floor((y - LOW) * FINE)))]; }
  /** the edge between two layers that is nearest to a height */
  edge(y: number) { const b = this.beds[this.index(y)]; return y - b.lo < b.hi - y ? b.lo : b.hi; }
  /** the edge under a bank or a hard layer nearest to a height, within `reach`: that is where a wall steps back */
  shelf(y: number, reach: number) {
    let best = this.edge(y), least = 1e9; const i0 = this.index(y);
    for (let i = Math.max(0, i0 - 6); i < Math.min(this.beds.length, i0 + 7); i++) { const b = this.beds[i], d = Math.abs(b.hi - y); if (d > reach) continue; const v = d - 2.4 * b.hard * Math.min(2, (b.hi - b.lo) / this.mean); if (v < least) { least = v; best = b.hi; } }
    return best;
  }

  column(along: number, key: number): Column {
    const bay = 5.4 * Math.pow(valueNoise(along / 47, key + 3), 1.3) + 2.2 * valueNoise(along / 15.5, key + 8); let gully = 0;
    for (let c = Math.floor(along / 58) - 1, e = c + 2; c <= e; c++) {
      if (h1(c * 7.31 + key) > 0.62) continue; const at = (c + 0.12 + 0.76 * h1(c * 3.17 + key)) * 58, d = Math.abs(along - at) / (2.4 + 7 * Math.pow(h1(c * 9.73 + key), 1.6));
      if (d < 1) gully = Math.max(gully, (1 - d * d) * (1 - 0.6 * d) * (1.8 + 4.6 * h1(c * 4.91 + key)));
    }
    return { along, key, bay, gully };
  }

  /** How far the face stands back, metres. `y`: height, already bent with the layers · `f`: 0 foot … 1 rim · `soft`: how far crumbling layers go back */
  cut(c: Column, y: number, f: number, soft: number): number {
    const i = this.index(y), b = this.beds[i], t = (y - b.lo) / (b.hi - b.lo);
    const crumbled = soft * (1 - b.hard) * (0.7 + 1.9 * valueNoise(c.along / 19, i * 1.7 + c.key)) * Math.min(1, t / 0.2) * Math.min(1, 0.2 + (1 - t) / 0.14);
    const q = c.along / b.block + 2.3 * valueNoise(c.along / (b.block * 3.1), i * 2.9 + c.key), n = Math.floor(q), gap = Math.min(q - n, 1 - q + n) * b.block, own = n * 5.17 + i * 13.3 + c.key;
    const lost = h1(own) > 0.9 ? 1 + 2.1 * h1(own * 1.7 + 1) : 0, block = b.hard * (1.55 * Math.pow(h1(own + 2.3), 1.5) + lost) + b.hard * 0.5 * Math.max(0, 1 - gap / 0.75);
    return crumbled + block + c.bay + c.gully * (0.3 + 0.7 * f);
  }

  /** How much of the rim is missing at a place, metres: whole stretches of its topmost layer, and a notch where a gully comes down. (It used to lose blocks nine
   *  metres wide and up to two layers deep. Where the layers are thick, at the Dünenpass, that was a row of teeth against the sky.) */
  rim(c: Column, H: number): number {
    const q = c.along / 26 + 2.4 * valueNoise(c.along / 71, c.key + 21), n = Math.floor(q), r = h1(n * 6.13 + c.key * 1.3), at = Math.min(q - n, 1 - q + n) * 26;
    return Math.min(H * 0.12, (r > 0.56 ? (r - 0.56) * 2.27 * Math.min(4, this.mean) * Math.min(1, 0.25 + at / 5) : 0) + c.gully * 0.6);
  }
}

/** Bends a depth that asks for more than `lim` towards it instead of cutting it off: the relief gets flatter there, it does not vanish. */
export function within(d: number, lim: number): number { const a = lim * 0.62, w = lim - a; return d <= a ? d : a + w * (1 - Math.exp(-(d - a) / Math.max(0.05, w))); }
