// ===== Loose ground over the rim of a built road (plan step 2C, 2026-12-26) =====
// A deck used to end in a ruler line: slab, rail foot, embankment, land. Now the ground of the land comes up the embankment, buries the rim
// and runs onto the deck in tongues of uneven length, where it thins out. It is a mesh in the picture of the land itself (blended by
// `aFade`, materials.ts), not a stain painted into the material of the deck. Look only: collision, suspension and the racing line do
// not know it. It stays below the height a pod hovers at and never reaches further in than `REACH`.
import * as THREE from 'three/webgpu';
import { bedHeight } from './roadBed';
import { SURF } from './surfaces';
import type { Path, Sample } from './trackBuilder';

/** longest tongue on the deck (m) · side of the heap, rise per metre: flat where the land is near, steeper the lower it lies · how far out each of them reaches for the land (m) */
export const REACH = 6.4, SLOPE = [0.62, 0.8, 1.05] as const, FAR = [12, 16, 25] as const;

/** A built deck on solid land. Where something else ends the road – bridge, tunnel, lake – nothing gathers. */
export function banked(s: Sample, side: number): boolean {
  return (s.surf === SURF.road || s.surf === SURF.deck) && !s.gap && !s.lake && !s.bridge && !s.underpass && !s.zeroG && s.ramp === 0 && !(s.roof > 0) && !s.tun &&
    !(side > 0 ? s.rockR : s.rockL);
}

/** a throw of the dice for a place on the line, 0 … 1, the same in every run */
const dice = (n: number, seed: number) => { let h = Math.imul(n ^ (seed * 374761393), 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** One number 0 … 1 that wanders along the road, smooth. */
export function wander(x: number, seed: number): number { const i = Math.floor(x), f = x - i, k = f * f * (3 - 2 * f); return dice(i, seed) * (1 - k) + dice(i + 1, seed) * k; }
/** How far the ground runs onto the deck, metres inwards from the rim, `along` metres down the road: single tongues, each with its own
 *  place, length and breadth, and bare rim between them. No line parallel to the rim survives the next tongue. */
export function tongue(along: number, side: number): number {
  const seed = side > 0 ? 17 : 91, cell = Math.floor(along / EVERY); let far = 0;
  for (let c = cell - 1; c <= cell + 1; c++) {
    // Long and short take turns. With every length left to chance neighbours of like length grew together into a band whose front ran
    // straight on for 10 m; a front that has to swing by 2 m and more every few metres cannot (measured: tools/harness/rand.mjs).
    const long = (c & 1) === 0, mid = (c + 0.26 + 0.48 * dice(c, seed)) * EVERY, half = (long ? 1.25 : 0.9) + 0.75 * dice(c, seed + 3), u = Math.abs(along - mid) / half;
    if (u < 1) far = Math.max(far, (long ? 3.9 + (REACH - 4.2) * dice(c, seed + 7) : 1.6 + 0.9 * dice(c, seed + 7)) * (1 - u * u) * (1 - 0.25 * u));
  }
  const r = Math.max(0.15, 0.35 + far + 2.2 * (wander(along / 1.55, seed + 19) - 0.5)); // (and frayed in between)
  // the longest ones bend towards `REACH` instead of being cut off there: a cut would be a straight tip of its own
  return r < NEAR_END ? r : NEAR_END + (REACH - NEAR_END) * (1 - Math.exp(-(r - NEAR_END) / (REACH - NEAR_END)));
}
const NEAR_END = REACH - 1.6;
const EVERY = 3.8;

export interface BankSite {
  paths: Path[];
  /** 2QF: places with a floor of plates beside the road, no loose ground is blown against the rim there */
  bare?: (path: Path, i: number) => boolean;
  /** height of the drawn land */ land: (x: number, z: number) => number;
  /** distance to the nearest road edge (m, negative on a road) */ edgeDist: (x: number, z: number) => number;
  /** cells across the deck (its raised lip is one of them), lift of natural grounds over the deck, metres per tile of the picture */ across: number; lift: number; tile: number;
}
/** columns of the strip: metres inwards from the rim, then shares of the way out to the land */
const IN = [7.2, 5.4, 4, 2.9, 2, 1.2, 0.5, 0], OUTW = [0.2, 0.48, 0.76, 1], OUT_FADE = [1, 1, 0.66, 0], COLS = IN.length + OUTW.length;

/** All banks of a track in one geometry (position, uv, normal, aFade), or null where no deck stands on land. */
export function bankGeometry({ paths, land, edgeDist, across, lift, tile, bare }: BankSite): THREE.BufferGeometry | null {
  const pos: number[] = [], uv: number[] = [], fade: number[] = [], ind: number[] = [];
  for (const path of paths) {
    const S = path.samples, n = S.length, last = path.closed ? n : n - 1;
    for (const side of [-1, 1]) {
      const deckAt = S.map((s, i) => banked(s, side) && (path.id === 0 || (i > 72 && i < n - 73)) && !bare?.(path, i));
      // it runs on over the first metres of a natural road, whose own shoulder takes over there
      const on = deckAt.map((v, i) => { if (v) return true; const s = S[i]; if (!(s.surf > 0) || s.lake || s.gap || s.bridge || s.roof > 0 || s.ramp || (side > 0 ? s.openR : s.openL)) return false; for (let d = -7; d <= 7; d++) { const k = path.closed ? (i + d + n) % n : i + d; if (deckAt[k]) return true; } return false; });
      // samples to the nearest place without a bank: it begins and ends flat
      const dist = new Float32Array(n).fill(1e6);
      for (const dir of [1, -1]) { let d = 0; for (let k = 0, m = path.closed ? 2 * n : n; k < m; k++) { const i = dir > 0 ? k % n : n - 1 - (k % n); d = on[i] ? d + 1 : 0; if ((k >= n || !path.closed) && d < dist[i]) dist[i] = d; } }
      let prev = -1;
      for (let j = 0; j < last * 2 + 1; j++) { // (rows of one metre, half of them between two samples)
        const i = (j >> 1) % n, q = S[i], next = S[path.closed ? (i + 1) % n : Math.min(n - 1, i + 1)], half = j & 1, both = on[i] && (!half || on[path.closed ? (i + 1) % n : Math.min(n - 1, i + 1)]);
        if (!both) { prev = -1; continue; }
        const l = (a: number, b: number) => (half ? (a + b) / 2 : a), s: Sample = half ? { ...q, x: l(q.x, next.x), y: l(q.y, next.y), z: l(q.z, next.z), rx: l(q.rx, next.rx), rz: l(q.rz, next.rz), hw: l(q.hw, next.hw), bank: l(q.bank, next.bank), s: q.s + 1 } : q;
        const e0 = Math.min(1, dist[i] / 5), ease = e0 * e0 * (3 - 2 * e0), wall = (side > 0 ? s.hR : s.hL) > 0 && !(side > 0 ? s.rockR : s.rockL), along = s.s + path.id * 977, reach = tongue(along, side), crest = 0.05 + 0.095 * reach, lipStart = 1 - 2 / across;
        // (a natural ground lies a hand higher at its seam: the bank must not dive under it)
        const over = s.surf > 0 && s.surf !== SURF.deck ? 0.1 : 0;
        const deck = (lat: number) => { const e = Math.min(1, Math.abs(lat) / s.hw), lip = s.surf === SURF.road && e > lipStart ? 0.18 * (e - lipStart) / (1 - lipStart) : 0; return over + s.y - lat * s.bank + (1 - e * e) * 0.2 + lip + bedHeight(s, s.x + s.rx * lat, s.z + s.rz * lat, lat); };
        const rim = deck(side * s.hw), top = rim + crest * ease, point = (d: number) => { const lat = side * (s.hw + d); return [s.x + s.rx * lat, s.z + s.rz * lat] as const; };
        // (at the mouth of a branch the other road lies right beside the rim, a few metres on there is land between the two again)
        if (side > 0 ? s.openR : s.openL) { const [x, z] = point(1.8); if (edgeDist(x, z) < 1.2) { prev = -1; continue; } }
        // outwards: down the slope until the land is met, some more metres to thin out on it
        let far = 2.4 + 2.2 * wander(along / 1.7, side + 70), high = false, slope: number = SLOPE[0];
        if (!wall) {
          // (the lower the land, the steeper the side: an embankment of loose ground instead of the bare wall under the deck)
          high = true; for (let v = 0; v < SLOPE.length && high; v++) { slope = SLOPE[v]; for (let d = 1; d <= FAR[v]; d += 0.75) { const [x, z] = point(d); if (top - slope * d <= land(x, z) + 0.05) { far = d + 1.6 + 3.4 * wander(along / 5.3, side + 40); high = false; break; } } }
          if (high) far = 0.5 + 1.1 * wander(along / 1.9, side + 90); else while (far > 1.2) { const [x, z] = point(far); if (edgeDist(x, z) > far * 0.5) break; far *= 0.7; }
        }
        const base = pos.length / 3, ramp = 0.75 + 0.34 * reach;
        IN.forEach(d => { const [x, z] = point(-d), t = Math.min(1, Math.max(0, (reach + 0.3 - d) / ramp + (d && d < 7 ? 0.3 * (wander(along / 2.3 + d * 5.7, side * 31 + 400) - 0.5) : 0)));
          pos.push(x, deck(side * (s.hw - d)) + lift + 0.03 + crest * ease * Math.pow(Math.max(0, 1 - d / (reach + 0.6)), 1.6), z); uv.push(x / tile, z / tile); fade.push(d >= 7 ? 0 : t * ease); });
        OUTW.forEach((k, c) => {
          const d = far * k, [x, z] = point(d);
          // against a wall the heap climbs, elsewhere it follows its slope down to the land
          const y = wall ? top + lift + (0.12 + crest * 1.6) * k * ease : high ? top + lift - 1.2 * d /* (it hangs down the side of the deck, not out into the air) */ : Math.max(top + lift - slope * d, land(x, z) + 0.1 + 0.08 * (1 - k));
          pos.push(x, y, z); uv.push(x / tile, z / tile); fade.push((wall ? 1 : high ? [0.8, 0.45, 0.15, 0][c] : OUT_FADE[c]) * ease);
        });
        if (prev >= 0) for (let c = 0; c < COLS - 1; c++) { const a = prev + c, b = base + c; if (side > 0) ind.push(a, a + 1, b, a + 1, b + 1, b); else ind.push(a, b, a + 1, a + 1, b, b + 1); }
        prev = base;
      }
    }
  }
  if (!ind.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aFade', new THREE.Float32BufferAttribute(fade, 1));
  g.setIndex(ind); g.computeVertexNormals(); return g;
}
