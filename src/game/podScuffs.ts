// Scrapes along the bodywork (plan step 3ZJ, issue 32). A pod that only brushes a rail or a rival takes no damage and gets no dent (physics.ts: below
// `SOFT` a wall costs nothing), but where it rubbed the paint is gone. The painted sheets draw their grooves from a wear value (`scored` in podMaterials.ts).
// On the player's pod `Stripes` gives the shader the places, exact to the pixel: a sheet has too few corners for that (2000 to 3100 a bank on „Hoch“).
// The Gegner share one material, there `Scuffs` raises the wear mask of the corners (`aMask.x`): softSkin.ts raises the same mask in a fold and never sinks
// below `baseWear`, so a dent does not wipe a scrape away. No texture and no draw call either way, the same on WebGPU and WebGL2.
// Looks only: the race takes nothing from here. No material in here, runs in the node audit.
import * as THREE from 'three';
import { baseWear, restPositions } from './softSkin';

/** m/s towards the obstacle below which a contact costs nothing: it scrapes and does not burn or dent */
export const SOFT = 9;
/** One bank of engines as podAssembly.ts builds it. */
export interface Flank { pivot: THREE.Vector3; side: number; buckets: Map<string, THREE.BufferGeometry> }

const { abs, floor, max, min, sin, hypot } = Math, unit = (v: number) => min(1, max(0, v)), ease = (v: number) => { const t = unit(v); return t * t * (3 - 2 * t); };
/** slices along the flight, m, and how many of them there are either side of the middle of a bank */
const STEP = 0.1, HALF = 120;
/** wear of a soft and of a hard scrape: on the player's pod, and on a Gegner, whose few corners spread it over a whole sheet */
const SOFTLY = 0.64, BARE = 0.93, FAINT = 0.5, DEEP = 0.6;
/** forged paint: `aMask.w` of `ALLOY.polished` on a painted part, the range the shader calls `work` */
const painted = (w: number) => w >= 102 && w <= 153;

/** The corners of one mesh that can be scraped, in order along the flight, so that a contact looks at the few near it only. */
class Coat {
  readonly ids: Uint32Array; private readonly at = new Uint32Array(HALF * 2 + 1); readonly rest: ArrayLike<number>; readonly wear: Uint8Array; private readonly fresh: Uint8Array; private readonly mask: THREE.BufferAttribute;
  constructor(readonly g: THREE.BufferGeometry) {
    this.mask = g.getAttribute('aMask') as THREE.BufferAttribute; this.wear = baseWear(g)!; this.fresh = this.wear.slice(); this.rest = restPositions(g);
    const m = this.mask.array as Uint8Array, n = this.mask.count, slot = (i: number) => max(0, min(HALF * 2 - 1, floor(this.rest[i * 3 + 2] / STEP) + HALF)), at = this.at; let many = 0;
    for (let i = 0; i < n; i++) if (painted(m[i * 4 + 3])) { at[slot(i) + 1]++; many++; }
    for (let k = 0; k < HALF * 2; k++) at[k + 1] += at[k];
    this.ids = new Uint32Array(many); const next = at.slice(); for (let i = 0; i < n; i++) if (painted(m[i * 4 + 3])) this.ids[next[slot(i)]++] = i;
  }
  /** every corner between two slices, with its slice */
  near(k0: number, k1: number, each: (i: number, k: number) => void) { for (let k = max(0, k0); k <= min(HALF * 2 - 1, k1); k++) for (let j = this.at[k]; j < this.at[k + 1]; j++) each(this.ids[j], k); }
  /** wears corner `i` down to `v`, 0 … 255. A dent that is there already stays as worn as it is */
  rub(i: number, v: number) { const m = this.mask.array as Uint8Array; if (v <= this.wear[i]) return; this.wear[i] = v; if (m[i * 4] < v) m[i * 4] = v; }
  send() { this.mask.needsUpdate = true; }
  clear() { const m = this.mask.array as Uint8Array; for (const i of this.ids) { if (m[i * 4] === this.wear[i]) m[i * 4] = this.fresh[i]; this.wear[i] = this.fresh[i]; } this.send(); }
}

/** Scrapes one bank of the player's pod remembers, and how the shader reads one: x = middle along the flight (bank space), y = half its length, m,
 *  z = how far out the pod is at its widest there, m: an angular body touches with the edge between two facets, w = wear 0 … 0.93, negative on the left bank. */
export const RUBS = 4;
const NOWHERE = 99;
export class Stripes {
  /** `side` = which bank · `from`, `to` = where its engines begin and end along the flight, bank space */
  constructor(private readonly slots: readonly THREE.Vector4[], private readonly side: number, private readonly from: number, private readonly to: number, /** how far out the bodywork is at a place along the flight */ private readonly wide: (z: number) => number = () => NOWHERE) { this.clear(); }
  private crest(a: number, b: number) { let m = -Infinity; for (let i = 0; i <= 6; i++) m = max(m, this.wide(a + (b - a) * i / 6)); return Number.isFinite(m) ? m : NOWHERE; }
  /** `z` in bank space. Rubbed again at the same place a stripe grows longer and deeper, a new place takes the faintest one. */
  rub(z: number, speed: number) {
    const v = min(speed, 20), half = 0.6 + 0.1 * v, worn = SOFTLY + (BARE - SOFTLY) * (0.25 + 0.75 * ease((v - 2) / 12)); if (z < this.from - half * 0.5 || z > this.to + half * 0.5) return false; // (that was the cockpit)
    const same = this.slots.find(s => s.w && abs(s.x - z) < (s.y + half) * 0.55);
    if (same) { const a = min(same.x - same.y, z - half), b = max(same.x + same.y, z + half); same.set((a + b) / 2, min((b - a) / 2, (this.to - this.from) / 2 + 0.3), this.crest(a, b), this.side * min(BARE, max(abs(same.w), worn) + 0.012)); return true; }
    this.slots.reduce((a, b) => (abs(b.w) < abs(a.w) ? b : a)).set(z, half, this.crest(z - half, z + half), this.side * worn); return true;
  }
  clear() { for (const s of this.slots) s.set(0, 1, NOWHERE, 0); }
}
/** Side of the pod a contact lies on (1 right, -1 left), 0 when it was met head-on: that is a blow, not a scrape. `nx nz` = away from the obstacle, body space. */
export const flankOf = (nx: number, nz: number) => { const l = hypot(nx, nz) || 1; return abs(nx) / l < 0.35 ? 0 : nx < 0 ? 1 : -1; };

/** What the rails and the player have left on the bodywork of a Gegner. */
export class Scuffs {
  private readonly coats = new Map<Flank, Coat | undefined>(); private used = false; private turn = 0;
  constructor(private readonly banks: readonly Flank[]) {}
  private coatOf(b: Flank) { if (!this.coats.has(b)) { const g = b.buckets.get('hull'), c = g?.getAttribute('aMask') ? new Coat(g) : undefined; this.coats.set(b, c?.ids.length ? c : undefined); } return this.coats.get(b); }
  /** Something slid along the pod. `z` = place of the contact along the flight, `nx nz` = direction away from the obstacle, both in body space (x right,
   *  z forward), `speed` = how fast the pod moved towards it, m/s. true when paint came off. */
  rub(z: number, nx: number, nz: number, speed: number) {
    const side = flankOf(nx, nz), v = min(speed, 20), half = 0.6 + 0.1 * v, force = ease((v - 2) / 12), seed = 2.4 * this.turn++; let any = false; if (!side) return false;
    for (const b of this.banks) {
      if (b.side * side <= 0) continue; const c = this.coatOf(b); if (!c) continue; const mid = z - b.pivot.z, n = c.g.attributes.normal; let hit = false;
      c.near(floor((mid - half) / STEP) + HALF, floor((mid + half) / STEP) + HALF, i => {
        // the same rule as in the shader of the player's pod: a rail stands upright and reaches what faces outward
        const out = n.getX(i) * side; if (out < 0.74 || c.rest[i * 3] * side <= 0) return; const zi = c.rest[i * 3 + 2], press = ease((out - 0.74) / 0.21) * (1 - ease((abs(zi - mid) / half - 0.55) / 0.45)); if (press < 0.04) return;
        const band = 0.8 + 0.2 * sin(c.rest[i * 3 + 1] * 43 + 1.4 * sin(zi * 1.9 + seed)), old = c.wear[i] / 255, want = FAINT + (DEEP - FAINT) * band * (0.3 + 0.7 * force);
        // rubbed twice at the same place: a little deeper every time
        c.rub(i, Math.round(255 * min(DEEP, max(old + (want - old) * press, old > FAINT - 0.06 ? old + 0.03 * press : 0)))); hit = true;
      });
      if (hit) { c.send(); any = true; }
    }
    this.used ||= any; return any;
  }
  /** a new racer, fresh paint */
  clear() { if (!this.used) return; this.used = false; for (const c of this.coats.values()) c?.clear(); }
}
