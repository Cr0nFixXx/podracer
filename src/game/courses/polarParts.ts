// ===== Pressure hulls for the cold (2026-12-31, issue #48) =====
// The client: "Holzhäuser passen nicht ins Sci-Fi Setting." What stood on Ando Prime as halls of lime with wooden windows, a timber hut and
// log props is ONE way of building now, our own, the same as in tools/blender/polar.py: insulated shells between ring frames, a band of
// light, cooling fins, snow on the back. Used, patched, snowed in. No wood in here, and none beside a road of this world.
import { stuff, v3 } from '../buildings/kit';
import { DARK, GAP, STEEL, WARM, type Works } from '../buildings/parts';

const PI = Math.PI;
/** painted girders and frames, where timber used to be */
export const GIRDER = stuff(0x5b6873, 0.52, 0), FRAME = stuff(0x33373d, 0.5, 1);
/** the shells: bone white, slate blue, a patch of ochre */
export const HULL = stuff(0xbcc0c0, 0.54, 0), HULL2 = stuff(0x62707c, 0.56, 0), HULL3 = stuff(0xa8752f, 0.6, 0);
const SNOW = stuff(0xe9eef4, 0.84, 2);

/** half width `a`, half height `b`: a square with round corners (`mod` of `Kit.turn`) */
export const shell = (a: number, b: number, n = 4.4) => (th: number, _a: number, r: number) => r / ((Math.abs(Math.cos(th)) / a) ** n + (Math.abs(Math.sin(th)) / b) ** n) ** (1 / n);

export interface Hull { /** another storey stands on it: no fins and no snow in the middle */ under?: boolean; /** field with the door instead of a window, counted from -x */ door?: number }

/** A pressure hull lying along x, its floor at `y`, +z looks at the road. Returns the height of its back. */
export function hull(k: Works, x: number, y: number, z: number, w: number, d: number, h: number, o: Hull = {}): number {
  const D = k.dice, a = d / 2, b = h / 2, mod = shell(a, b), seg = k.fine ? 52 : 20, n = Math.max(2, Math.round(w / 3.3)), L = w / n, cy = y + b, x0 = x - w / 2;
  const along = (e: number, s: number, m: () => void) => { k.at(e, cy, z, 0, (s * PI) / 2, 0); m(); k.pop(); };
  // one field after the other, each with its own paint, a groove between them
  for (let i = 0; i < n; i++) { const u = D(); k.use(u < 0.6 ? HULL : u < 0.86 ? HULL2 : HULL3); along(x0 + i * L, 1, () => k.turn([[0.05, 0.9], [0.08, 0.97], [0.26, 1], [L - 0.26, 1], [L - 0.08, 0.97], [L - 0.05, 0.9]], seg, 0.03, { mod })); }
  k.use(FRAME); for (let i = 0; i <= n; i++) along(x0 + i * L, 1, () => k.turn([[-0.16, 0.9], [-0.16, 1.035], [0.16, 1.035], [0.16, 0.9]], seg, 0.02, { mod }));
  // the round ends, a hatch in each
  for (const s of [-1, 1]) { k.use(s > 0 ? HULL : HULL2); along(x + (s * w) / 2, s, () => k.turn([[0.12, 0.96], [0.42, 0.91], [0.78, 0.72], [1.0, 0.42], [1.05, 0.02]], seg, 0.1, { mod })); k.use(FRAME); along(x + s * (w / 2 + 0.96), s, () => { k.turn([[-0.1, 0.42 * b], [0.16, 0.42 * b], [0.2, 0.36 * b], [0.2, 0.02]], 22, 0.02); }); k.use(HULL3); along(x + s * (w / 2 + 1.17), s, () => k.turn([[0, 0.02], [0, 0.22 * b], [0.07, 0.2 * b], [0.07, 0.02]], 18, 0.01)); }
  // the band of light on the side of the road, deep in a frame of steel
  for (let i = 0; i < n; i++) { if (i === o.door) continue; const e = x0 + (i + 0.5) * L, ww = L * 0.6, hh = h * 0.24, yy = y + h * 0.45; k.use(FRAME); k.block(e, yy - 0.17, z + a - 0.2, ww + 0.36, hh + 0.34, 0.42, 0.1); k.use(D() < 0.78 ? WARM : GAP); k.block(e, yy, z + a - 0.02, ww, hh, 0.27, 0.05); if (k.fine) { k.use(FRAME); k.block(e, yy, z + a + 0.02, 0.08, hh, 0.28, 0.02); k.use(HULL2); k.block(e, yy + hh + 0.2, z + a + 0.06, ww + 0.5, 0.09, 0.62, 0.02); } }
  if (o.door !== undefined && o.door < n) { const e = x0 + (o.door + 0.5) * L; k.use(FRAME); k.block(e, y + h * 0.1, z + a - 0.22, 2, h * 0.66, 0.5, 0.12); k.use(HULL2); for (const s of [-0.42, 0.42]) k.block(e + s, y + h * 0.13, z + a + 0.02, 0.78, h * 0.58, 0.3, 0.05); k.use(WARM); for (const s of [-1, 1]) k.block(e + s * 0.92, y + h * 0.2, z + a + 0.2, 0.08, h * 0.42, 0.1, 0.02); k.use(HULL3); k.block(e, y + h * 0.79, z + a + 0.24, 2.5, 0.14, 1.15, 0.04); k.use(SNOW); k.block(e, y + h * 0.79 + 0.12, z + a + 0.24, 2.4, 0.24, 1.05, 0.1); }
  // a pipe along the foot, brackets on the frames
  if (k.fine) { k.use(STEEL); k.bar(v3(x0 + 0.3, y + h * 0.17, z + a + 0.12), v3(x + w / 2 - 0.3, y + h * 0.17, z + a + 0.12), 0.09, 8); k.use(DARK); for (let i = 1; i < n; i++) k.block(x0 + i * L, y + h * 0.17 - 0.16, z + a, 0.26, 0.32, 0.3, 0.03); }
  // the back: fins that give off heat on one side, old snow on the other
  const top = y + h, side = D() < 0.5 ? -1 : 1, free = o.under ? 0.17 : 0.44;
  if (!o.under) { const fw = Math.min(w * 0.36, 5.2), fx = x + side * w * 0.24, m = k.fine ? Math.max(6, Math.round(fw / 0.33)) : 4; k.use(FRAME); k.block(fx, top - 0.14, z, fw + 0.3, 0.3, d * 0.5, 0.05); k.use(HULL2); for (let i = 0; i < m; i++) k.block(fx - fw / 2 + ((i + 0.5) * fw) / m, top + 0.12, z, k.fine ? 0.09 : fw / m / 2, 0.62, d * 0.46, 0.02); }
  k.use(SNOW); for (const s of o.under ? [-1, 1] : [-side]) k.block(x + s * w * (o.under ? 0.4 : 0.24), top - 0.16, z - d * 0.04, w * free, 0.44 + 0.2 * D(), d * 0.7, 0.2);
  return top;
}

/** A round storey of a tower, `r` = its radius: shell between two rings, windows all round, a gallery on its shoulder. Returns the height above it. */
export function drum(k: Works, x: number, y: number, z: number, r: number, h: number, tint = HULL, deck = true): number {
  const D = k.dice, seg = k.fine ? 60 : 22, m = Math.max(8, Math.round(r * 2.6)), hh = Math.min(1.5, h * 0.24), yy = y + h * 0.46;
  k.up(x, y, z); k.use(tint); k.turn([[0.05, r * 0.88], [0.3, r * 0.97], [0.8, r], [h - 1.3, r], [h - 0.6, r * 0.95], [h - 0.1, r * 0.84]], seg, 0.12); k.use(FRAME); k.turn([[-0.12, r * 0.8], [-0.12, r * 1.02], [0.2, r * 1.02], [0.2, r * 0.8]], seg, 0.03); k.turn([[h * 0.4 - 0.12, r * 0.94], [h * 0.4 - 0.12, r * 1.03], [h * 0.4 + 0.12, r * 1.03], [h * 0.4 + 0.12, r * 0.94]], seg, 0.03);
  if (deck) { k.use(HULL2); k.turn([[h - 0.16, r * 0.7], [h - 0.16, r + 0.95], [h + 0.1, r + 0.95], [h + 0.1, r * 0.7]], seg, 0.04); k.use(SNOW); k.turn([[h + 0.08, r * 0.78], [h + 0.08, r + 0.7], [h + 0.34, r + 0.6], [h + 0.42, r * 0.84]], seg, 0.1); } k.pop();
  for (let i = 0; i < m; i++) { const t = (i / m) * PI * 2; k.at(x, 0, z, 0, t, 0); k.use(FRAME); k.block(0, yy - 0.13, r - 0.18, 1.5, hh + 0.26, 0.34, 0.06); k.use(D() < 0.72 ? WARM : GAP); k.block(0, yy, r - 0.03, 1.2, hh, 0.22, 0.04); k.pop(); }
  if (deck && k.fine) { k.use(STEEL); const at = (i: number, e: number) => v3(x + (r + 0.86) * Math.cos((i / 24) * 2 * PI), y + h + 0.1 + e, z + (r + 0.86) * Math.sin((i / 24) * 2 * PI)); for (const e of [0.55, 1.05]) k.tube(Array.from({ length: 25 }, (_, i) => at(i, e)), 0.035, 5, { cap: false }); for (let i = 0; i < 24; i++) k.bar(at(i, 0), at(i, 1.05), 0.03, 5); }
  return y + h;
}

/** a steel prop in two stages: painted sleeve below, bright rod above, a collar where they meet */
export function prop(k: Works, foot: ReturnType<typeof v3>, head: ReturnType<typeof v3>, r: number, sleeve = GIRDER) {
  const at = (t: number) => foot.clone().lerp(head, t); k.use(sleeve); k.bar(at(0), at(0.55), r, 12); k.use(STEEL); k.bar(at(0.55), at(1), r * 0.64, 12); k.use(FRAME); k.bar(at(0.525), at(0.58), r * 1.17, 12); k.bar(at(0.16), at(0.18), r * 1.1, 12);
}
