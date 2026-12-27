// Spreizkiemen (plan step 3C): a flap of a Segmentring with steel combs on the same hinge. Cover and combs open to different angles and fan
// out like the gill of a fish; closed, the combs lie stacked in the bay. The rest of this file is the look that goes with it: hot fins on the
// floor of the bay, a cooler in two halves along the spine, weld beads, a bare steel fin.
// Engine space: z forward, phi = 0 on top, increasing towards +X. Material-free, runs in the node audit.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ALLOY, MASK, Stock, ensureMask, forgeLevel, plate, sheet, type P2, type Surf } from './forge';
import { M4, cyl, extrude, foil, lathe, prof, projUV, rbox, type PartBuilder } from './podKit';
import { hingeOf, liveryTag, opens, paintOf, skinAt, thickOf, type SegmentRing } from './podRings';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), { PI, sin, cos, sqrt, max, min, hypot } = Math;
/** room a comb takes under the cover (metres) */
const LAYER = 0.036;

/** What a comb is made of, in the space of its hinge. The number is the metal of the flap hardware: 0 dark, 1 steel, 4 brass. */
export interface Comb { /** part of the cover's angle it opens to */ share: number; parts: [THREE.BufferGeometry, 0 | 1 | 4][] }

/** Radius of comb `k` (1 = the one right under the cover) while everything is shut. */
export const combRadius = (ring: SegmentRing, k: number) => skinAt(ring, (ring.z0 + ring.z1) / 2) - thickOf(ring) - 0.012 - LAYER * (k - 0.5);

function comb(ring: SegmentRing, k: number, teeth: number, lv: number): Comb {
  const G = ring.gills!, h = hingeOf(ring), r = combRadius(ring, k), s0 = 0.2, s1 = (ring.z1 - ring.z0) * (0.95 - 0.09 * k), len = s1 - s0, wide = (lv ? 0.58 : 0.4) / teeth, metal = k % 2 ? 1 : 0, parts: Comb['parts'] = [];
  const at = (x: number, s: number) => M4.trs(sin(x / r) * r, cos(x / r) * r - h.r, -s, 0, 0, -x / r), box = (w: number, t: number, l: number) => (lv ? rbox(w, t, l, 0.004) : projUV(new THREE.BoxGeometry(w, t, l)));
  for (let i = 0; i < teeth; i++) { // the teeth, half as wide at the tip
    const x = G.half * 0.94 * (2 * i / (teeth - 1) - 1), g = box(wide, 0.018, len), p = g.attributes.position;
    for (let j = 0; j < p.count; j++) p.setX(j, p.getX(j) * (0.75 + 0.5 * p.getZ(j) / len));
    parts.push([g.applyMatrix4(at(x, (s0 + s1) / 2)), metal]);
    if (lv) parts.push([projUV(new THREE.BoxGeometry(wide * 0.62, 0.026, 0.07)).applyMatrix4(at(x, s1 - 0.025)), 4]);
  }
  // the spine that holds them and, on fine models, a tie half way along
  const bar = (s: number, l: number, t: number) => lathe(prof([[r + t, -s - l / 2, 1], [r + t, -s + l / 2, 1], [r - t, -s + l / 2, 1], [r - t, -s - l / 2, 1], [r + t, -s - l / 2, 1]]), lv ? 6 : 3, 0, -G.half / r, 2 * G.half / r).translate(0, -h.r, 0);
  parts.push([bar(s0, 0.11, 0.012), 0]); if (lv) parts.push([bar(s0 + len * 0.52, 0.045, 0.013), 1]);
  // two arms to the hinge pin, side by side with those of the other combs
  if (lv) for (const e of [-1, 1]) { const x = e * (G.half * 0.7 - 0.05 * k), y = cos(x / r) * r - h.r, l = hypot(s0, y); parts.push([box(0.034, 0.024, l).rotateX(Math.asin(y / l)).translate(x, y / 2, -s0 / 2), 0]); }
  return { share: 1 - k / (G.combs + 1), parts };
}

/** The combs of a gill on the player pod: they join the merged mechanics of the bank, no draw of their own. */
export function combs(ring: SegmentRing): Comb[] {
  const lv = forgeLevel(); return Array.from({ length: ring.gills!.combs }, (_, i) => comb(ring, i + 1, lv === 2 ? 9 : lv ? 7 : 5, lv));
}
/** The combs of a Gegner: painted slats in its hull, each with a hinge of its own there. */
export function rivalCombs(ring: SegmentRing, seg: number): { geo: THREE.BufferGeometry; share: number }[] {
  return Array.from({ length: ring.gills!.combs }, (_, i) => {
    const c = comb(ring, i + 1, seg < 20 ? 3 : 5, 0), geo = mergeGeometries(c.parts.map(([g]) => liveryTag(g, paintOf(ring)[0])), false)!; c.parts.forEach(([g]) => g.dispose());
    return { geo, share: c.share };
  });
}

/** Sets how hot a part runs (0 cold … 1 at the limit of the engine), by place. */
function hot(g: THREE.BufferGeometry, by: (x: number, y: number, z: number) => number) {
  const m = ensureMask(g).attributes[MASK], p = g.attributes.position;
  for (let i = 0; i < m.count; i++) m.setZ(i, max(0, min(1, by(p.getX(i), p.getY(i), p.getZ(i)))));
  return g;
}

/** The bay under the gills: a rail under every joint and, across the floor, the cooling fins that glow through the combs when they open. */
export function gillBay(pb: PartBuilder, ring: SegmentRing, seg: number) {
  if (seg < 24) return;
  const { n, floor: f, z0, z1 } = ring, G = ring.gills!, lv = forgeLevel(), mid = (z0 + z1) / 2, len = z1 - z0 - 0.03, step = 2 * PI / n, top = skinAt(ring, mid) - thickOf(ring) - 0.02, w = G.half * 0.96 / f, high = 0.105;
  const at = (a: number, r: number, z: number) => M4.trs(sin(a) * r, cos(a) * r, z, 0, 0, -a);
  for (let i = 0; i < n; i++) {
    const a = i * step;
    if (opens(ring, i) || opens(ring, i + 1)) pb.add('steel', rbox(0.05, top - f, len, 0.01), at(a + step / 2, (top + f) / 2, mid));
    if (!opens(ring, i)) continue;
    const count = lv === 2 ? 15 : lv ? 9 : 4;
    pb.alloy = ALLOY.titan;
    for (let k = 0; k < count; k++) {
      const z = z0 + 0.12 + (len - 0.22) * k / (count - 1);
      pb.add('steel', hot(lathe(prof([[f - 0.004, z - 0.013, 1], [f + high, z - 0.008, 1], [f + high, z + 0.008, 1], [f - 0.004, z + 0.013, 1]]), lv === 2 ? 8 : lv ? 5 : 2, 0, a - w, 2 * w), (x, y) => 1 - 0.45 * (hypot(x, y) - f) / high));
    }
    pb.alloy = ALLOY.own;
    if (lv) for (const s of [-1, 1]) pb.add('copper', cyl(0.017, 0.017, len * 0.96, 8).rotateX(PI / 2), at(a + s * (w + 0.022), f + 0.02, mid)); // feed and return of the fins
  }
}

/** Closed prism through a flat outline: sixteen triangles for five corners, without a chamfer. */
function prism(pts: P2[], depth: number) {
  const st = new Stock(), n = pts.length; let area = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % n]; area += p[0] * q[1] - q[0] * p[1]; });
  const c = area < 0 ? [...pts].reverse() : pts, z = depth / 2;
  for (const s of [1, -1]) { const b = st.count; for (const p of c) st.vert(p[0], p[1], s * z, 0, 0, s, p[0], p[1]); for (let i = 1; i < n - 1; i++) if (s > 0) st.tri(b, b + i, b + i + 1); else st.tri(b, b + i + 1, b + i); }
  c.forEach((p, i) => { const q = c[(i + 1) % n], l = hypot(q[0] - p[0], q[1] - p[1]) || 1, x = (q[1] - p[1]) / l, y = (p[0] - q[0]) / l, v = (a: P2, zz: number, t: number) => st.vert(a[0], a[1], zz, x, y, 0, t, zz); st.quad(v(p, -z, 0), v(q, -z, l), v(q, z, l), v(p, z, 0)); });
  return st.build();
}

/** Cooler along the spine in two halves with an open gap between them. Its lamellae lean back and are hottest at the gap.
 *  `R` radius of the barrel · `bay` = from here on the opening of the upper gills begins (narrower) · `pylon` = the halves pass the cable pylon on both sides. */
export function spineCooler(pb: PartBuilder, R: number, zA: number, zB: number, bay: number, pylon: number, seg: number) {
  const lv = forgeLevel(), n = lv === 2 ? 24 : lv ? 19 : seg >= 24 ? 9 : 6, low = (x: number) => sqrt(R * R - x * x) - 0.03, crest = R * 1.24, notch = R * 1.045;
  const outer = (z: number) => (z > bay ? R * 0.353 : R * 0.437), inner = (z: number) => (z > pylon ? R * 0.2 : R * 0.067);
  pb.alloy = ALLOY.titan;
  for (let k = 0; k < n; k++) {
    const z = zA + (zB - zA) * k / (n - 1), xo = outer(z), xi = inner(z), peak = xo - 0.09, y0 = notch + (crest - notch) * (xi - R * 0.067) / (peak - R * 0.067);
    for (const s of [-1, 1]) {
      const pts: P2[] = [[s * xi, low(xi)], [s * xo, low(xo)], [s * xo, crest - 0.08], [s * peak, crest], [s * xi, y0]];
      const g = hot(lv ? sheet(pts, 0.018, 0.003, lv === 2) : prism(pts, 0.03), (x, y) => (1 - 0.5 * (Math.abs(x) - xi) / (xo - xi)) * (1 - 0.12 * (y - low(xo)) / (crest - low(xo)))); // (blue at the rim when cold, dull red there near the limit)
      pb.add('steel', g.translate(0, -R, 0).rotateX(-0.3), M4.t(0, R, z));
    }
  }
  pb.alloy = ALLOY.own;
  // the frame that holds them; on fine models two hot lines run through the gap
  for (const s of [-1, 1]) for (const [a, b, x] of [[zA - 0.05, bay - 0.03, R * 0.448], [bay + 0.02, zB + 0.05, R * 0.364]]) pb.add('dark', rbox(0.034, 0.17, b - a), M4.t(s * x, low(x) + 0.05, (a + b) / 2));
  if (lv) for (const s of [-1, 1]) pb.add('copper', hot(cyl(0.02, 0.02, pylon - zA + 0.1, 8).rotateX(PI / 2), () => 0.8), M4.t(s * 0.055, R + 0.035, (zA + pylon) / 2 - 0.05));
}

/** Weld bead along `path`: half a round whose size pulses, one ripple per `pitch` metres. `up` = away from the metal at a point of the path.
 *  The path may bend, not turn a corner: a corner is where two beads meet. */
export function bead(path: THREE.Vector3[], up: (p: THREE.Vector3) => THREE.Vector3, r: number, pitch: number, sides = 4) {
  const L = [0]; for (let i = 1; i < path.length; i++) L.push(L[i - 1] + path[i].distanceTo(path[i - 1]));
  const total = L[L.length - 1], n = max(2, Math.round(total / pitch) * 2), st = new Stock(), p = V(0, 0, 0), t = V(0, 0, 0); let k = 1;
  const ring = (i: number, tilt: number) => {
    const s = total * i / n; k = 1; while (k < L.length - 1 && L[k] < s) k++;
    p.copy(path[k - 1]).lerp(path[k], (s - L[k - 1]) / max(1e-6, L[k] - L[k - 1])); t.copy(path[k]).sub(path[k - 1]).normalize();
    const u = up(p).normalize(), b = V(0, 0, 0).crossVectors(u, t).normalize(), q = r * (i % 2 ? 1 : 0.72) * (1 + 0.1 * sin(i * 2.4)), off = r * 0.16 * sin(i * 1.7), at = st.count;
    for (let j = 0; j <= sides; j++) {
      const a = PI * j / sides, c = cos(a), e = sin(a), nx = b.clone().multiplyScalar(c).addScaledVector(u, e).addScaledVector(t, tilt).normalize(), v = p.clone().addScaledVector(b, c * q * 1.25 + off).addScaledVector(u, e * q * 0.8 - 0.001);
      st.vert(v.x, v.y, v.z, nx.x, nx.y, nx.z, s, a * r, i % 2 ? 0.7 : 0, i % 2 ? 0 : 0.8);
    }
    return at;
  };
  for (let i = 0; i < n; i++) { // every step has its own two rings, so the ripples keep their edges
    const tilt = i % 2 ? 0.45 : -0.45, a = ring(i, tilt), b = ring(i + 1, tilt);
    for (let j = 0; j < sides; j++) st.quad(a + j, a + j + 1, b + j + 1, b + j);
  }
  return st.build();
}
const outwards = (p: THREE.Vector3) => V(p.x, p.y, 0);
/** Bead round a rectangle on a barrel of radius `r`: `u` ± `du` from the top, `z0` to `z1`. */
export function weldRound(pb: PartBuilder, r: number, u: number, du: number, z0: number, z1: number) {
  const lv = forgeLevel(); if (!lv) return;
  const at = (a: number, z: number) => V(sin(a) * r, cos(a) * r, z), arc = (a: number, b: number, z: number) => Array.from({ length: 9 }, (_, i) => at(a + (b - a) * i / 8, z)), pitch = lv === 2 ? 0.024 : 0.05;
  pb.alloy = ALLOY.burnt;
  for (const path of [arc(u - du, u + du, z1), [at(u + du, z1), at(u + du, z0)], arc(u + du, u - du, z0), [at(u - du, z0), at(u - du, z1)]]) pb.add('steel', bead(path, outwards, 0.013, pitch, lv === 2 ? 6 : 4));
  pb.alloy = ALLOY.own;
}
/** Repair plates of raw iron, welded on where the barrel has been holed: [angle, half width, z0, z1]. */
export function patches(pb: PartBuilder, R: number, list: [number, number, number, number][]) {
  if (!forgeLevel()) return;
  const S: Surf = (u, v, o) => o.set(sin(u) * R, cos(u) * R, v);
  for (const [u, du, z0, z1] of list) {
    pb.alloy = ALLOY.iron; pb.add('steel', plate(S, u - du, u + du, z0, z1, { th: 0.009, bev: 0.002, rad: 0.03, out: -1, cell: 0.12 }).skin); pb.alloy = ALLOY.own;
    weldRound(pb, R + 0.004, u, du + 0.004, z0 - 0.006, z1 + 0.006);
  }
}

/** Upright fin of bare steel with a painted cheek on both sides and a ground cutting edge in front. Outlines in (aft, up), root on y = 0, placed by `m`. */
export function steelFin(pb: PartBuilder, m: THREE.Matrix4, core: P2[], cheek: P2[], edge: [P2, P2], paint: [number, number, number]) {
  const lv = forgeLevel(), turn = (g: THREE.BufferGeometry) => g.rotateY(PI / 2);
  pb.alloy = ALLOY.iron; pb.add('steel', turn(foil(core, 0.1, 0.02)), m); pb.alloy = ALLOY.own;
  for (const s of [-1, 1]) pb.add('hull', turn(lv ? extrude(cheek, 0.016, 0.004) : prism(cheek, 0.024)).translate(s * 0.038, 0, 0), m, paint);
  const [a, b] = edge, dx = b[0] - a[0], dy = b[1] - a[1], l = hypot(dx, dy);
  pb.alloy = ALLOY.polished; pb.add('chrome', rbox(0.062, 0.07, l, 0.02), m.clone().multiply(M4.trs(0, (a[1] + b[1]) / 2, -(a[0] + b[0]) / 2, Math.atan2(dy, dx)))); pb.alloy = ALLOY.own;
  if (!lv) return;
  // bolts along the rim of the cheeks, beads along the root
  for (const s of [-1, 1]) {
    cheek.forEach((p, i) => { const q = cheek[(i + 1) % cheek.length], cx = cheek.reduce((k, c) => k + c[0], 0) / cheek.length, cy = cheek.reduce((k, c) => k + c[1], 0) / cheek.length, n = max(2, Math.round(hypot(q[0] - p[0], q[1] - p[1]) / 0.22));
      for (let j = 0; j < n; j++) { const x = p[0] + (q[0] - p[0]) * j / n, y = p[1] + (q[1] - p[1]) * j / n, d = hypot(cx - x, cy - y) || 1; pb.add('chrome', cyl(0.013, 0.015, 0.016, 6).rotateZ(-s * PI / 2), m.clone().multiply(M4.t(s * 0.052, y + (cy - y) / d * 0.05, -(x + (cx - x) / d * 0.05)))); } });
    const x0 = min(...core.map(p => p[0])), x1 = core[1][0]; pb.alloy = ALLOY.burnt; pb.add('steel', bead([V(s * 0.052, 0.05, -x0 - 0.02), V(s * 0.052, 0.05, -x1 + 0.02)], () => V(s, 0.7, 0), 0.015, lv === 2 ? 0.024 : 0.05), m); pb.alloy = ALLOY.own;
  }
}
