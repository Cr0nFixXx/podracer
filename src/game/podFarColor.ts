// ===== 3B-6d: the far stage of the rivals takes the mean colour of the mid stage =====
// The mid stage of a rival is its near model frozen (`rivalMid`): the livery of the hull plus the flat tints of steel, chrome, copper, carbon and so
// on, and a small share of dark parts. The far stage is a hull of its own (`buildOpponentFarGeo`) with another share of paint and second colour,
// without the grey steel and with up to half of its surface in dark parts (Helix: 50 % against 6 %). With the same material it reads brighter or
// more colourful than the mid stage on most racers (3B-6b measured +48 % and +52 % against the near stage; the baked means of far and mid differ
// by up to a factor 1.5 in brightness and by a whole channel in hue, Bericht 3B-6d).
// The cure works on the baked vertex colours of the far hull only: its area-weighted mean becomes the one that makes the whole far stage (hull and
// dark parts) as bright as the whole mid stage. Nothing in the shader, no vertex buffer, no texture. Pure numbers, no three.js, so that the unit
// checks and the Node bundles may import it.
export interface Rgb { r: number; g: number; b: number }

/** Smallest and largest gain per channel: a hull that is far off in one channel is moved a long way by the gain, the rest by the shift. */
export const GAIN = { min: 0.5, max: 2 } as const;
/** The mean albedo (linear) that both stages give their dark parts (dark metal, rubber, glass, leather): they carry no baked colour, so the match has to assume one. */
export const DARK_ALBEDO = 0.05;
/** The target is kept inside this band: a hull is never matched to black or to a white that the shader would read as a light source. */
export const TARGET = { min: 0.02, max: 0.95 } as const;

/** The area-weighted mean of the per-vertex colour over the triangles (`pos`, `col`: three values per vertex; `index`: null = three vertices per triangle in a row). `null` for no area. */
export function meanColor(pos: ArrayLike<number>, col: ArrayLike<number>, index: ArrayLike<number> | null): Rgb | null {
  const tris = index ? Math.floor(index.length / 3) : Math.floor(pos.length / 9);
  let area = 0, r = 0, g = 0, b = 0;
  for (let t = 0; t < tris; t++) {
    const i0 = index ? index[t * 3] : t * 3, i1 = index ? index[t * 3 + 1] : t * 3 + 1, i2 = index ? index[t * 3 + 2] : t * 3 + 2;
    const a = triArea(pos, i0, i1, i2);
    area += a;
    r += a * (col[i0 * 3] + col[i1 * 3] + col[i2 * 3]) / 3;
    g += a * (col[i0 * 3 + 1] + col[i1 * 3 + 1] + col[i2 * 3 + 1]) / 3;
    b += a * (col[i0 * 3 + 2] + col[i1 * 3 + 2] + col[i2 * 3 + 2]) / 3;
  }
  return area > 0 ? { r: r / area, g: g / area, b: b / area } : null;
}

function triArea(pos: ArrayLike<number>, i0: number, i1: number, i2: number): number {
  const ax = pos[i1 * 3] - pos[i0 * 3], ay = pos[i1 * 3 + 1] - pos[i0 * 3 + 1], az = pos[i1 * 3 + 2] - pos[i0 * 3 + 2];
  const bx = pos[i2 * 3] - pos[i0 * 3], by = pos[i2 * 3 + 1] - pos[i0 * 3 + 1], bz = pos[i2 * 3 + 2] - pos[i0 * 3 + 2];
  const cx = ay * bz - az * by, cy = az * bx - ax * bz, cz = ax * by - ay * bx;
  return 0.5 * Math.sqrt(cx * cx + cy * cy + cz * cz);
}

/** The surface area of the triangles (same arguments as `meanColor`, no colour needed). */
export function surfaceArea(pos: ArrayLike<number>, index: ArrayLike<number> | null): number {
  const tris = index ? Math.floor(index.length / 3) : Math.floor(pos.length / 9);
  let area = 0;
  for (let t = 0; t < tris; t++) area += triArea(pos, index ? index[t * 3] : t * 3, index ? index[t * 3 + 1] : t * 3 + 1, index ? index[t * 3 + 2] : t * 3 + 2);
  return area;
}

/** The gain per channel that moves the mean `from` onto the mean `to`, within `GAIN`; a channel that is black in `from` (nothing to scale) gets 1. */
export function colorGain(from: Rgb, to: Rgb): Rgb {
  const k = (f: number, t: number) => (f > 1e-4 ? Math.min(GAIN.max, Math.max(GAIN.min, t / f)) : 1);
  return { r: k(from.r, to.r), g: k(from.g, to.g), b: k(from.b, to.b) };
}

/** Multiplies the colour array (three values per vertex) in place by `gain`, every value at most 1 (an albedo above 1 gives light back that it never got). */
export function applyGain(col: { length: number; [i: number]: number }, gain: Rgb): void {
  for (let i = 0; i + 2 < col.length; i += 3) {
    col[i] = Math.min(1, col[i] * gain.r); col[i + 1] = Math.min(1, col[i + 1] * gain.g); col[i + 2] = Math.min(1, col[i + 2] * gain.b);
  }
}

/** The mean colour the far HULL must have so that the far stage as a whole (hull and dark parts, the dark parts at `DARK_ALBEDO`) has the mean colour of the mid stage as a whole.
 *  `mid`: mean colour of the mid hull; the four areas: hull and dark parts of the mid and of the far stage. `null` when a hull has no area. */
export function farTarget(mid: Rgb, midHull: number, midDark: number, farHull: number, farDark: number): Rgb | null {
  if (!(farHull > 0) || !(midHull > 0)) return null;
  const f = (c: number) => {
    const whole = (midHull * c + midDark * DARK_ALBEDO) / (midHull + midDark);
    return Math.min(TARGET.max, Math.max(TARGET.min, (whole * (farHull + farDark) - farDark * DARK_ALBEDO) / farHull));
  };
  return { r: f(mid.r), g: f(mid.g), b: f(mid.b) };
}

/** Brings the area-weighted mean of the colour array onto `target`, in place: first the gain (`GAIN`), then, for what the gain cannot reach (a channel that is 0 on most of the hull and 1 on a
 *  few faces stays put under a gain), up to three rounds of a shift of all vertices; every value stays within 0..1. */
export function matchMean(pos: ArrayLike<number>, col: { length: number; [i: number]: number }, index: ArrayLike<number> | null, target: Rgb): void {
  const m0 = meanColor(pos, col, index);
  if (!m0) return;
  applyGain(col, colorGain(m0, target));
  const c01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
  for (let round = 0; round < 3; round++) {
    const m = meanColor(pos, col, index)!;
    const dr = target.r - m.r, dg = target.g - m.g, db = target.b - m.b;
    if (Math.abs(dr) + Math.abs(dg) + Math.abs(db) < 1e-4) break;
    for (let i = 0; i + 2 < col.length; i += 3) { col[i] = c01(col[i] + dr); col[i + 1] = c01(col[i + 1] + dg); col[i + 2] = c01(col[i + 2] + db); }
  }
}
