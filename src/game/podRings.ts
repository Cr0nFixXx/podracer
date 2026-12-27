// Segmentring (plan step 3C): brake and steering flaps cut out of the cowling. Flap and fixed panel are made from one surface, so the
// joint is the same 4 mm all round and a closed flap lies flush. Under it is a real bay: casing, rails, burner capsules, lines.
// Engine space: z forward, phi = 0 on top, increasing towards +X. Material-free, runs in the node audit.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ALLOY, bend, ensureMask, forgeLevel, plate, sweep, type Feat, type Surf } from './forge';
import { M4, cyl, heatAlong, lathe, prof, rbox, torus, type PartBuilder } from './podKit';

export interface SegmentRing {
  /** panels of the full ring · the ones that move, counted from the top over the outer flank */ n: number; moving: number[];
  /** outside of the panels, rear to front: [radius, z] */ skin: [number, number][];
  /** the flap lies between these stations and is hinged at the front one: it opens backwards, the way the air helps */ z0: number; z1: number;
  /** radius of the floor of the bay */ floor: number;
  /** cooling grille on the panels of the inner flank: [radius, z] */ vent: [number, number];
  /** below „Ultra“ the flaps are plain slabs and the bay holds only the big pieces: for racers whose triangle budget dates from before the ring. 2 = on „Ultra“ and „Extrem“ as well (four engines) */ lean?: boolean | 2;
  /** thickness of the flaps (default 28 mm) */ thick?: number;
  /** Spreizkiemen: steel combs under every flap, on the same hinge (podGills.ts) */ gills?: Gills;
  /** Schuppenfächer: one fan per engine instead of panels all round (podFans.ts) */ fan?: Fan;
  /** Schwenkflügel: slender blades in trays instead of panels (podWings.ts) */ wings?: Wings;
  /** Lamellenfeld: shutters over a radiator instead of panels (podSlats.ts). `at` = middle of each field · `half` = half its width (rad) · `n` = slats · `gain` = how far they open */
  slats?: { at: number[]; half: number; n: number; gain: number[] };
  /** how far the flaps of the inner flank open compared with the outer ones (tuned air brake), so they stay clear of the other engine */ innerGain?: number;
  /** livery modes of a flap, outside and inside (default: second colour outside, first one inside). Seen from behind a braking racer shows the inside */ paint?: [number, number];
}
/** `half` = half width of a comb · `ram` = place of the rams beside the combs · `foot`, `lug` = where a ram stands on the floor and grips the flap, metres behind the hinge */
export interface Gills { combs: number; half: number; ram: number; foot: number; lug: number }
/** `pairs` = scales on each side of the middle one · `step` = width of a scale (rad) · `at` = middle of the fan on each engine of a bank, from the top outwards · `gain` = how far its middle scale opens */
export interface Fan { pairs: number; step: number; at: number[]; gain: number[] }
/** `at` = the blades round the engine, from the top outwards · `half` = half the width of a tray (rad) · `gain` = how far each one opens */
export interface Wings { at: number[]; half: number; gain: number[]; /** outline: a swept blade (default) or the wing of an insect, widest near its tip */ form?: 'blade' | 'wasp' }
export const paintOf = (ring: SegmentRing) => ring.paint ?? [3, 0];
/** joint between two panels (metres) */
export const JOINT = 0.004;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export const CINDER_RING: SegmentRing = { n: 12, moving: [1, 2, 4, 5], skin: [[1.113, 1.407], [1.29, 1.681], [1.311, 2.582], [1.211, 2.616]], z0: 1.5, z1: 2.572, floor: 0.94, vent: [1.293, 1.969] };
/** Aurora XR-7: ten panels in the cylindrical part of the cowling. The third one (108°) stays shut on both flanks, the wing plate runs through it. */
export const AURORA_RING: SegmentRing = { n: 10, moving: [1, 2, 4], skin: [[1.15, 2.37], [1.15, 2.7], [1.15, 3.1], [1.15, 3.43]], z0: 2.4, z1: 3.4, floor: 0.86, vent: [1.137, 2.9], lean: true, paint: [0, 3] };

/** Vrak Splitter-X: two gills on each flank, on the lines of the X that its intake is split along. The panels on top, below and beside them stay shut. */
export const BRUTE_RING: SegmentRing = { n: 8, moving: [1, 3], skin: [[1.5, 0.12], [1.5, 1.0], [1.5, 1.5], [1.5, 1.93]], z0: 0.15, z1: 1.9, floor: 1.16, vent: [1.487, 1.05], lean: true, paint: [3, 0], thick: 0.042, innerGain: 0.68, gills: { combs: 3, half: 0.4, ram: 0.47, foot: 0.34, lug: 0.98 } };

/** Quadra Lumber: eight panels between the last band and the coil ring of each of its four engines. The three on the outer flank open, above, beside and below. */
export const QUADRA_RING: SegmentRing = { n: 8, moving: [1, 2, 3], skin: [[0.6072, 1.93], [0.6072, 2.25], [0.6072, 2.65], [0.6072, 2.96]], z0: 1.955, z1: 2.93, floor: 0.41, vent: [0.594, 2.45], lean: 2, paint: [3, 0], thick: 0.026 };

/** Hollo Needle: four blades in the tapering bow, open they stand in an X. The radii follow the needle outline of the engine. */
export const NEEDLE_RING: SegmentRing = { n: 4, moving: [], skin: [[0.5327, 2.12], [0.519, 2.5], [0.5039, 2.9], [0.4873, 3.32]], z0: 2.15, z1: 3.29, floor: 0.38, vent: [0.5, 2.7], lean: true, paint: [3, 0], thick: 0.03, wings: { at: [Math.PI / 4, 3 * Math.PI / 4, -Math.PI / 4, -3 * Math.PI / 4], half: 0.32, gain: [1.2, 1.12, 1.2, 1.12] } };

/** Beerak Fireflare: a field of four slats on each shoulder, in the cylindrical part before the last band. */
export const FLARE_RING: SegmentRing = { n: 4, moving: [], skin: [[1, 2.46], [1, 2.9], [1, 3.3], [1, 3.74]], z0: 2.49, z1: 3.71, floor: 0.79, vent: [0.98, 3.1], lean: true, paint: [3, 0], thick: 0.026, slats: { at: [0.86, -0.86], half: 0.36, n: 4, gain: [1.12, 1.12] } };

/** Tyr Vespa: four short, broad wings before the last band, above and below the big blade wing. */
export const WASP_RING: SegmentRing = { n: 4, moving: [], skin: [[0.8075, 1.46], [0.8075, 1.8], [0.8075, 2.15], [0.8075, 2.5]], z0: 1.49, z1: 2.47, floor: 0.68, vent: [0.79, 2], lean: true, paint: [3, 0], thick: 0.026, wings: { at: [Math.PI / 4, 3 * Math.PI / 4, -Math.PI / 4, -3 * Math.PI / 4], half: 0.27, gain: [1.16, 1.06, 1.16, 1.06], form: 'wasp' } };

/** Tenroc 6-Fach: a fan on each of its engines, turned away from the other two of the bank: the inner one down, the outer one outwards, the upper one up and out. */
export const GASVARO_RING: SegmentRing = { n: 15, moving: [], skin: [[0.8, 1.5], [0.8, 1.8], [0.8, 2.2], [0.8, 2.5]], z0: 1.505, z1: 2.495, floor: 0.6, vent: [0.79, 2], lean: true, paint: [3, 0], thick: 0.024, fan: { pairs: 2, step: Math.PI / 7.5, at: [Math.PI, 1.68, 0.7], gain: [0.72, 0.98, 0.98] } };

/** Tuning „Luftbremse“: a flap cannot outgrow its opening, so more panels of the ring move. The ones on the inner flank that open as well:
 *  the outermost pair on tier 1 (one of two on a ring with only two), all of them on tier 2 (same numbers as `moving`, mirrored to the other flank). */
export const innerMoving = (ring: SegmentRing, tier: number) => tier >= 2 ? ring.moving : tier !== 1 ? [] : ring.moving.length < 3 ? [ring.moving[0]] : [ring.moving[0], ring.moving[ring.moving.length - 1]];
/** Radius of the outside at station z. */
export function skinAt(ring: SegmentRing, z: number) {
  const s = ring.skin; let i = 0; while (i < s.length - 2 && z > s[i + 1][1]) i++;
  const [r0, z0] = s[i], [r1, z1] = s[i + 1]; return r0 + (r1 - r0) * Math.max(0, Math.min(1, (z - z0) / (z1 - z0)));
}
/** Hinge axis: just under the skin at the front joint. */
export const hingeOf = (ring: SegmentRing) => ({ r: skinAt(ring, ring.z1) - 0.009, z: ring.z1 - 0.007 });
/** The sparing build of a `lean` ring, on „Niedrig“ to „Hoch“ (`lean: 2` = on every step). */
export const isLean = (ring: SegmentRing) => ring.lean === 2 || (!!ring.lean && !forgeLevel());
/** Does panel `i` open on one of the flanks? */
export const opens = (ring: SegmentRing, i: number) => { const k = (i + ring.n) % ring.n; return ring.moving.includes(k) || ring.moving.includes(ring.n - k); };
export const thickOf = (ring: SegmentRing) => ring.thick ?? 0.028;
const halfOf = (ring: SegmentRing) => Math.PI / ring.n - JOINT / 2 / skinAt(ring, (ring.z0 + ring.z1) / 2);

/** Player flap of a `lean` ring: the slab with closed flanks, two ribs inside and the signal band. Around 130 triangles instead of 1,400. */
function leanFlap(ring: SegmentRing, half: number, a: number, b: number, h: { r: number; z: number }) {
  const THICK = thickOf(ring);
  const [outside, inside] = paintOf(ring), steps = 6, zs = [a, ring.skin[1][1], b], out: [THREE.BufferGeometry, number][] = [], place = (g: THREE.BufferGeometry) => g.translate(0, -h.r, -h.z);
  out.push([place(lathe(prof(zs.map((z): [number, number, 1] => [skinAt(ring, z), z, 1])), steps, 3, -half, half * 2)), outside]);
  out.push([place(lathe(prof([[skinAt(ring, b), b, 1], ...[...zs].reverse().map((z): [number, number, 1] => [skinAt(ring, z) - THICK, z, 1]), [skinAt(ring, a), a, 1]]), steps, 3, -half, half * 2)), inside]);
  for (const s of [-1, 1]) { // the flanks
    const at = (z: number, d: number) => V(Math.sin(s * half) * (skinAt(ring, z) - d), Math.cos(half) * (skinAt(ring, z) - d), z), n = V(s * Math.cos(half), -Math.sin(half), 0), P: number[] = [], N: number[] = [], T: number[] = [], I: number[] = [];
    zs.forEach(z => { for (const d of [0, THICK]) { const p = at(z, d); P.push(p.x, p.y, p.z); N.push(n.x, n.y, n.z); T.push(z, d); } });
    for (let i = 0; i < zs.length - 1; i++) { const k = i * 2; I.push(...(s > 0 ? [k, k + 1, k + 2, k + 1, k + 3, k + 2] : [k, k + 2, k + 1, k + 1, k + 2, k + 3])); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); out.push([place(g), outside]);
  }
  for (const x of [-0.5, 0.5]) { const u = x * half, r = skinAt(ring, (a + b) / 2) - THICK - 0.012; out.push([place(rbox(0.018, 0.03, (b - a) * 0.8).applyMatrix4(M4.trs(Math.sin(u) * r, Math.cos(u) * r, (a + b) / 2, 0, 0, -u))), inside]); }
  out.push([place(lathe(prof([[skinAt(ring, a + 0.035) + 0.0015, a + 0.035], [skinAt(ring, a + 0.115) + 0.0015, a + 0.115]]), steps, 3, -half * 0.86, half * 1.72)), inside]);
  return out;
}

/** Gives a painted part its wear mask and the livery mode `mode`. */
export function liveryTag(g: THREE.BufferGeometry, mode: number) {
  ensureMask(g); const n = g.attributes.position.count, l = new Float32Array(n * 3); for (let i = 0; i < n; i++) { l[i * 3] = 0.25; l[i * 3 + 1] = 0.7; l[i * 3 + 2] = mode; } g.setAttribute('aLiv', new THREE.BufferAttribute(l, 3)); return g;
}

/** The flap in the space of its hinge (x tangential, y outwards, z forward), painted as `paint` says. */
export function ringFlap(ring: SegmentRing, seg: number): THREE.BufferGeometry {
  const [outside, inside] = paintOf(ring), h = hingeOf(ring), half = halfOf(ring), a = ring.z0 + JOINT / 2, b = ring.z1 - JOINT / 2, tag = liveryTag, THICK = thickOf(ring);
  const tagged = (list: [THREE.BufferGeometry, number][]) => { const g = mergeGeometries(list.map(([p, mode]) => tag(p, mode)), false)!; list.forEach(([p]) => p.dispose()); return g; };
  const S: Surf = (u, v, o) => { const r = skinAt(ring, v); o.set(Math.sin(u) * r, Math.cos(u) * r - h.r, v - h.z); };
  if (seg >= 20 && isLean(ring)) return tagged(leanFlap(ring, half, a, b, h));
  if (seg < 20) { // Gegner up to „Hoch“: one closed curved slab
    const rows: [number, number, 1][] = [], zs = [a, ring.skin[1][1], b]; for (const z of zs) rows.push([skinAt(ring, z), z, 1]); for (const z of [...zs].reverse()) rows.push([skinAt(ring, z) - THICK, z, 1]); rows.push([skinAt(ring, a), a, 1]);
    const g = lathe(prof(rows), 3, 3, -half, half * 2).translate(0, -h.r, -h.z), at = g.attributes.position; tag(g, outside);
    for (let i = 0; i < at.count; i++) if (Math.hypot(at.getX(i), at.getY(i) + h.r) < skinAt(ring, at.getZ(i) + h.z) - THICK / 2) g.attributes.aLiv.setZ(i, inside); return g;
  }
  const lv = forgeLevel(), fine = lv === 2, feat: Feat[] = lv && ring.gills
    // armour in three slabs with a pair of grips, a rough joint between them
    ? [...[[0.05, 0.31], [0.36, 0.66], [0.71, 0.95]].map(([y0, y1]): Feat => ({ k: 'raise', x0: 0.06, x1: 0.94, y0, y1, d: 0.0025 })), ...[0.17, 0.71].map((x0): Feat => ({ k: 'sink', x0, x1: x0 + 0.12, y0: 0.45, y1: 0.57, d: 0.009 }))]
    : lv
    ? [{ k: 'groove', x0: 0.07, x1: 0.93, y0: 0.06, y1: 0.94, d: 0.003, w: 0.006 }, { k: 'louver', x0: 0.3, x1: 0.7, y0: 0.3, y1: 0.62, d: 0.013, n: 6 }, { k: 'sink', x0: 0.14, x1: 0.24, y0: 0.7, y1: 0.88, d: 0.005 }, { k: 'raise', x0: 0.76, x1: 0.86, y0: 0.7, y1: 0.88, d: 0.0025 }]
    : [{ k: 'louver', x0: 0.3, x1: 0.7, y0: 0.3, y1: 0.62, d: 0.013, n: 4 }];
  const { skin, back } = plate(S, -half, half, a, b, { th: THICK, bev: 0.005, rad: 0.024, lift: -THICK, out: -1, back: true, feat, cell: ring.gills ? (fine ? 0.08 : 0.16) : fine ? 0.045 : lv ? 0.08 : 0.24 });
  const parts = [tag(skin, outside), tag(back!, inside)];
  if (lv) { // signal band at the trailing edge, 1.5 mm of enamel
    parts.push(tag(plate(S, -half * 0.86, half * 0.86, a + 0.035, a + 0.115, { th: 0.0015, bev: 0.0004, rad: 0.008, out: -1, cell: 0.08 }).skin, inside));
  }
  const g = mergeGeometries(parts, false)!; parts.forEach(p => p.dispose()); return g;
}

/** What stays: the panel itself where nothing moves, and the two lips that frame a flap. `at` = its place on the ring. */
export function ringPanel(pb: PartBuilder, ring: SegmentRing, phi: number, moving: boolean, seg: number, L: number, off = V(0, 0, 0)) {
  const half = halfOf(ring), steps = seg >= 40 ? 8 : seg >= 24 ? 4 : 2, m = M4.t(off.x, off.y, off.z), s = ring.skin, r = (z: number) => skinAt(ring, z);
  const hull = (rows: [number, number, (0 | 1)?][]) => pb.add('hull', heatAlong(lathe(prof(rows), steps, paintOf(ring)[0], phi - half, half * 2), -L / 2, L), m);
  if (moving) {
    hull([[s[0][0], s[0][1]], [r(ring.z0 - JOINT / 2), ring.z0 - JOINT / 2], [r(ring.z0) - 0.05, ring.z0 - JOINT / 2]]);
    hull([[r(ring.z1) - 0.05, ring.z1 + JOINT / 2], [r(ring.z1 + JOINT / 2), ring.z1 + JOINT / 2], [s[3][0], s[3][1]]]);
    return;
  }
  hull(s.map(([a, z]): [number, number] => [a, z]));
  if (seg < 24) return;
  const at = (q: number, z: number) => m.clone().multiply(M4.trs(Math.sin(phi) * q, Math.cos(phi) * q, z, 0, 0, -phi));
  const [q, z] = ring.vent; pb.add('dark', rbox(0.29, 0.03, 0.276), at(q, z)); for (let j = 0; j < 5; j++) pb.add('steel', rbox(0.267, 0.034, 0.023).rotateX(0.56), at(q + 0.022, z - 0.095 + j * 0.053));
}

/** Livery tag of a piece of the cowling: its place along the whole engine (length `L`), so a pattern runs on through every piece.
 *  `crown` = the piece ends at the top from the left, where the tag round the engine is 1 and not 0. */
export function onCowling(g: THREE.BufferGeometry, L: number, crown = false) {
  const l = g.attributes.aLiv, p = g.attributes.position;
  for (let i = 0; i < l.count; i++) { l.setY(i, Math.max(0, Math.min(1, p.getZ(i) / L + 0.5))); if (crown && l.getX(i) < 0.5) l.setX(i, 1); }
  return g;
}

/** The panels that stay shut on both flanks, painted like the cowling. The one on top is made of two halves: the tag jumps from 1 to 0 there. */
export function ringFixed(pb: PartBuilder, ring: SegmentRing, seg: number, L: number) {
  const half = halfOf(ring), steps = seg >= 40 ? 8 : seg >= 24 ? 4 : 2, rows = prof(ring.skin.map(([r, z]): [number, number] => [r, z]));
  for (let i = 0; i < ring.n; i++) {
    if (opens(ring, i)) continue;
    const phi = i * 2 * Math.PI / ring.n;
    if (i) pb.add('hull', onCowling(lathe(rows, steps, 1, phi - half, half * 2), L));
    else { pb.add('hull', onCowling(lathe(rows, steps / 2, 1, -half, half), L, true)); pb.add('hull', onCowling(lathe(rows, steps / 2, 1, 0, half), L)); }
  }
}

/** The bay under the ring, the same on both flanks: casing with ribs, a rail under every joint, one burner capsule per panel with its lines. */
export function ringBay(pb: PartBuilder, ring: SegmentRing, seg: number) {
  const THICK = thickOf(ring), { n, floor: f, z0, z1 } = ring, hi = seg >= 24, lv = forgeLevel(), mid = (z0 + z1) / 2, len = z1 - z0 - 0.03, step = Math.PI * 2 / n, top = Math.min(skinAt(ring, z0), skinAt(ring, mid)) - THICK - 0.02;
  if (!hi) return;
  const lean = isLean(ring), at = (a: number, r: number, z: number) => M4.trs(Math.sin(a) * r, Math.cos(a) * r, z, 0, 0, -a), round = lv ? 48 : seg;
  pb.alloy = ALLOY.titan; if (!lean) pb.add('steel', lathe(prof([[f, z0 + 0.02], [f + 0.018, z0 + 0.05], [f + 0.018, z1 - 0.05], [f, z1 - 0.02]]), round, 0));
  if (!lean) for (const z of [0.2, 0.5, 0.8]) pb.add('steel', lathe(prof([[f, z0 + len * z - 0.02], [f + 0.042, z0 + len * z - 0.016, 1], [f + 0.042, z0 + len * z + 0.016, 1], [f, z0 + len * z + 0.02]]), round, 0));
  for (let i = 0; i < n; i++) {
    const a = i * step, rail = a + step / 2, c = f + 0.105;
    pb.alloy = ALLOY.own; if (opens(ring, i) || opens(ring, i + 1)) pb.add('steel', rbox(0.046, top - f, len, 0.01), at(rail, (top + f) / 2, mid));
    if (!opens(ring, i)) continue; // nobody ever sees what lies under a panel that stays shut
    pb.alloy = ALLOY.brass; pb.add('copper', cyl(0.052, 0.052, len * 0.52, lv ? 16 : lean ? 6 : 7).rotateX(Math.PI / 2), at(a - 0.075, c, mid + 0.06));
    pb.alloy = ALLOY.own; if (!lean) pb.add('chrome', cyl(0.06, 0.06, 0.045, lv ? 16 : 7).rotateX(Math.PI / 2), at(a - 0.075, c, mid - 0.13));
    pb.add('dark', rbox(0.13, 0.075, 0.2, 0.01), at(a + 0.1, f + 0.055, mid + 0.2));
    if (!lv || lean) continue;
    pb.add('steel', cyl(0.03, 0.042, 0.09, 12).rotateX(-Math.PI / 2), at(a - 0.075, c, mid + 0.06 + len * 0.26 + 0.04));
    for (let k = 0; k < 4; k++) pb.add('steel', rbox(0.115, 0.012, 0.018, 0.002), at(a + 0.1, f + 0.098, mid + 0.13 + k * 0.046));
    for (const z of [-0.42, -0.14, 0.14, 0.42]) pb.add('chrome', cyl(0.011, 0.011, 0.012, 6), at(rail, top + 0.003, mid + len * z));
    // bent lines: fuel to the capsule, a black loom to the control box
    const line = (pts: [number, number, number][], r: number, k: 'copper' | 'rubber' | 'chrome') => pb.add(k, sweep(bend(pts.map(([u, q, z]) => V(Math.sin(a + u) * q, Math.cos(a + u) * q, z)), 0.045, lv === 2 ? 6 : 4), r, lv === 2 ? 9 : 6));
    line([[-0.075, c + 0.05, mid - 0.06], [-0.075, c + 0.105, mid - 0.06], [0.03, c + 0.105, mid - 0.16], [0.03, f + 0.02, mid - 0.3]], 0.0085, 'copper');
    line([[0.1, f + 0.05, mid + 0.1], [0.1, f + 0.06, mid - 0.08], [0.19, f + 0.05, mid - 0.18], [0.19, f + 0.05, mid - len * 0.44]], 0.011, 'rubber');
    line([[-0.2, f + 0.05, mid - len * 0.45], [-0.2, f + 0.05, mid + len * 0.45]], 0.013, 'chrome');
  }
  // ignition harness round the engine
  pb.alloy = ALLOY.own; if (lv && !lean) for (const [r, z] of [[f + 0.2, mid + len * 0.44], [f + 0.17, mid + len * 0.4]]) pb.add('copper', torus(r, 0.0105, 6, 72), M4.t(0, 0, z));
}
