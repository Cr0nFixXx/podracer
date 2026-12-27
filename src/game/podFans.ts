// Schuppenfächer (plan step 3C): a fan of scales on one side of an engine. The middle scale is a painted flap, its neighbours are bare metal and
// open less the further out they sit, like a cone that dries. Tongues under the joints keep the fan closed while it spreads. Shut, everything
// lies flush in the bay of a Segmentring. Each engine of a bank turns its fan to where it has room.
// Engine space: z forward, phi = 0 on top, increasing towards +X. Material-free, runs in the node audit.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ALLOY, Stock, forgeLevel } from './forge';
import { M4, cyl, lathe, prof, rbox, torus, type PartBuilder } from './podKit';
import { JOINT, hingeOf, liveryTag, onCowling, paintOf, skinAt, thickOf, type SegmentRing } from './podRings';

const { PI, sin, cos, sqrt, max, hypot } = Math;
/** half the width of a scale at `s` (0 hinge … 1 tip), as a share of its root */
const taper = (s: number) => (s < 0.45 ? 1 : sqrt(1 - ((s - 0.45) / 0.55) ** 2 * 0.92));

/** Curved plate between the angles `u0` and `u1` with a rounded tip, in the space of its hinge. `drop` = its outside under the skin, `t` = thickness. */
export function plateOf(ring: SegmentRing, u0: number, u1: number, drop: number, t: number, rows: number, cols: number, /** another outline (middle and half width at `s`) and a thickness that changes (`q` = -1 … 1 across) */ o: { form?: (s: number) => [number, number]; thick?: (s: number, q: number) => number } = {}) {
  const h = hingeOf(ring), a = ring.z0 + JOINT / 2, b = ring.z1 - JOINT / 2, uc = (u0 + u1) / 2, hu = (u1 - u0) / 2, top = new Stock(), under = new Stock();
  const at = (i: number, j: number, d: number) => { const s = i / rows, z = b - s * (b - a), q = 2 * j / cols - 1, [mid, wide] = o.form ? o.form(s) : [0, taper(s)], u = uc + (mid + q * wide) * hu, r = skinAt(ring, z) - drop - (d && o.thick ? o.thick(s, q) : d); return { x: sin(u) * r, y: cos(u) * r - h.r, z: z - h.z, u, r, s }; };
  for (const [st, d, sign] of [[top, 0, 1], [under, t, -1]] as [Stock, number, 1 | -1][]) {
    for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) { const p = at(i, j, d); st.vert(p.x, p.y, p.z, sin(p.u) * sign, cos(p.u) * sign, 0, p.u * p.r, p.z, cols > 2 && (i === 0 || i === rows || j === 0 || j === cols) ? 0.6 : 0, sign < 0 ? 0.4 : 0); } // (on a coarse plate the wear of the rim would run across all of it)
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const k = i * (cols + 1) + j, m = k + cols + 1; if (sign > 0) st.quad(k, k + 1, m + 1, m); else st.quad(k, m, m + 1, k + 1); }
  }
  // the rim, once round: along the hinge, down one flank, across the tip, up the other
  const loop: [number, number][] = [...Array.from({ length: cols }, (_, j): [number, number] => [0, j]), ...Array.from({ length: rows }, (_, i): [number, number] => [i, cols]), ...Array.from({ length: cols }, (_, j): [number, number] => [rows, cols - j]), ...Array.from({ length: rows }, (_, i): [number, number] => [rows - i, 0])];
  loop.forEach(([i, j], n) => {
    const [i2, j2] = loop[(n + 1) % loop.length], p = at(i, j, 0), q = at(i2, j2, 0), P = at(i, j, t), Q = at(i2, j2, t), du = (q.u - p.u) * p.r, ds = p.z - q.z, l = hypot(du, ds) || 1, nu = ds / l, ns = -du / l;
    const v = (o: typeof p, e: number) => top.vert(o.x, o.y, o.z, cos(o.u) * nu, -sin(o.u) * nu, -ns, o.u * o.r, o.z, e); top.quad(v(p, 0.8), v(P, 0), v(Q, 0), v(q, 0.8));
  });
  return { top: top.build(), under: under.build() };
}

const halfOf = (ring: SegmentRing) => ring.fan!.step / 2 - JOINT / 2 / skinAt(ring, (ring.z0 + ring.z1) / 2);
/** Scales on each side of the middle one. The tuned air brake gives the engines with room (all but the first of a bank) one pair more. */
export const pairsOf = (ring: SegmentRing, slot: number, tier: number) => ring.fan!.pairs + (tier > 0 && slot > 0 ? 1 : 0);
/** How far scale `k` opens compared with the middle one; the second stage of the tuning fills the fan. */
export const shareOf = (k: number, tier: number) => 1 - (tier > 1 ? 0.13 : 0.21) * Math.abs(k);

/** The painted scale in the middle, in the space of its hinge. */
export function middleScale(ring: SegmentRing, seg: number) {
  const lv = forgeLevel(), half = halfOf(ring), [outside, inside] = paintOf(ring), g = plateOf(ring, -half, half, 0, thickOf(ring), lv === 2 ? 14 : lv ? 9 : seg >= 24 ? 5 : 3, lv === 2 ? 6 : lv ? 4 : seg >= 24 ? 2 : 1);
  const out = mergeGeometries([liveryTag(g.top, outside), liveryTag(g.under, inside)], false)!; g.top.dispose(); g.under.dispose(); return out;
}

export interface Scale { k: number; share: number; /** 0 dark, 1 steel, 4 brass */ parts: [THREE.BufferGeometry, 0 | 1 | 4][] }
/** The bare scales beside it, each in the space of its own hinge at `k` steps from the middle. */
export function sideScales(ring: SegmentRing, pairs: number, tier: number): Scale[] {
  const lv = forgeLevel(), half = halfOf(ring), t = thickOf(ring), rows = lv === 2 ? 12 : lv ? 8 : 4, cols = lv === 2 ? 5 : lv ? 3 : 2, h = hingeOf(ring), out: Scale[] = [];
  for (let n = 1; n <= pairs; n++) for (const e of [-1, 1]) {
    const body = plateOf(ring, -half, half, 0, t, rows, cols), tongue = plateOf(ring, ...(e > 0 ? [-half - 0.17, -half + 0.03] : [half - 0.03, half + 0.17]) as [number, number], t + 0.005, 0.009, lv ? 6 : 3, 1), metal = n % 2 ? 0 : 4;
    const parts: Scale['parts'] = [[body.top, metal], [body.under, 1], [tongue.top, 0], [tongue.under, 1]]; // (gunmetal and brass while shut, seen from behind a braking racer shows the bright inside)
    if (lv) { const l = (ring.z1 - ring.z0) * 0.62; parts.push([rbox(0.028, 0.026, l, 0.006).translate(0, skinAt(ring, ring.z1) - t - 0.012 - h.r, -l * 0.62), 1]); } // stiffening rib inside
    out.push({ k: n * e, share: shareOf(n, tier), parts });
  }
  return out;
}
/** The same for a Gegner: painted plates in its hull. */
export function rivalScales(ring: SegmentRing, pairs: number, tier: number, seg: number) {
  const half = halfOf(ring), [outside, inside] = paintOf(ring), out: { k: number; share: number; geo: THREE.BufferGeometry }[] = [];
  for (let n = 1; n <= pairs; n++) for (const e of [-1, 1]) {
    const g = plateOf(ring, -half - (e > 0 ? 0.1 : 0), half + (e < 0 ? 0.1 : 0), 0.002, 0.02, seg < 20 ? 2 : 5, seg < 20 ? 1 : 2); // (no tongue: the plate itself reaches under its neighbour)
    out.push({ k: n * e, share: shareOf(n, tier), geo: mergeGeometries([liveryTag(g.top, n % 2 ? inside : outside), liveryTag(g.under, inside)], false)! }); g.top.dispose(); g.under.dispose();
  }
  return out;
}

/** Cowling from angle `a` to `b` over the length of the ring, painted like the rest of the engine. */
export function cowlArc(pb: PartBuilder, ring: SegmentRing, a: number, b: number, seg: number, L: number, off: THREE.Vector3) {
  const rows = prof([ring.skin[0], ring.skin[ring.skin.length - 1]].map(([r, z]): [number, number] => [r, z])), turn = 2 * PI;
  while (a < b - 1e-6) { // the livery tag jumps from 1 to 0 on top: a piece ends there
    const base = Math.floor(a / turn + 1e-9) * turn, end = Math.min(b, base + turn), steps = max(2, Math.round((end - a) / turn * seg));
    pb.add('hull', onCowling(lathe(rows, steps, 1, a - base, end - a), L, Math.abs(end - base - turn) < 1e-6), M4.t(off.x, off.y, off.z)); a = end;
  }
}
/** The shut part of the cowling round the fan. `mid` = middle of the fan on this engine, `off` = its place in the bank. */
export function fanCowl(pb: PartBuilder, ring: SegmentRing, mid: number, pairs: number, seg: number, L: number, off: THREE.Vector3) {
  const wide = (pairs + 0.5) * ring.fan!.step; cowlArc(pb, ring, mid + wide, mid - wide + 2 * PI, seg, L, off);
}

/** What the open fan shows: a ribbed casing and the ring main that feeds the burners. */
export function fanBay(pb: PartBuilder, ring: SegmentRing, seg: number) {
  const { floor: f, z0, z1 } = ring, lv = forgeLevel(), mid = (z0 + z1) / 2; if (!lv) { if (seg >= 24) pb.add('copper', torus(f + 0.05, 0.022, 4, 16), M4.t(0, 0, mid)); return; }
  const n = lv === 2 ? 40 : 22; pb.alloy = ALLOY.titan; for (const s of [0.24, 0.76]) pb.add('steel', lathe(prof([[f, z0 + (z1 - z0) * s - 0.03], [f + 0.045, z0 + (z1 - z0) * s], [f, z0 + (z1 - z0) * s + 0.03]]), n, 0)); pb.alloy = ALLOY.own;
  pb.add('copper', torus(f + 0.05, 0.026, lv === 2 ? 8 : 5, n), M4.t(0, 0, mid));
}

/** Pin of a scale: one bar along its hinge. */
export const scalePin = (ring: SegmentRing) => cyl(0.012, 0.012, 2 * sin(halfOf(ring)) * skinAt(ring, ring.z1) * 0.7, 6).rotateZ(PI / 2).translate(0, -0.03, -0.012);
