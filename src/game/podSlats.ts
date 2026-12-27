// Lamellenfeld (plan step 3C, first on the Beerak Fireflare): a shutter of broad slats over a radiator in the cowling. Shut it is part of the
// skin. When the racer brakes or turns, every slat tips up on its own hinge, and the glowing core behind it shows. The first slat of a field is
// painted and a mesh of its own, the others are bare metal in the mechanics mesh; on a Gegner all of them lie in the hull.
// Engine space: z forward, phi = 0 on top, increasing towards +X. Material-free, runs in the node audit.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ALLOY, forgeLevel } from './forge';
import { M4, cyl, rbox, type PartBuilder } from './podKit';
import { cowlArc, plateOf } from './podFans';
import { hingeOf, liveryTag, paintOf, skinAt, thickOf, type SegmentRing } from './podRings';

const { PI, sin, cos } = Math;
/** The stretch of the ring that slat `i` covers, counted from the front. */
export function slatRing(ring: SegmentRing, i: number): SegmentRing { const len = (ring.z1 - ring.z0) / ring.slats!.n, z1 = ring.z1 - i * len; return { ...ring, z0: z1 - len, z1 }; }
/** How far slat `i` opens compared with the first one: the field spreads towards the back. */
export const slatShare = (ring: SegmentRing, i: number) => 0.88 + 0.12 * (i + 1) / ring.slats!.n;
const slatPlate = (ring: SegmentRing, i: number, rows: number, cols: number) => { const sub = slatRing(ring, i), half = ring.slats!.half - 0.004 / skinAt(ring, sub.z1), t = thickOf(ring); return plateOf(sub, -half, half, 0, t, rows, cols, { form: () => [0, 1], thick: s => t * (1 - 0.5 * s) }); };

/** The painted slat at the front of a field, in the space of its hinge. */
export function firstSlat(ring: SegmentRing, seg: number) {
  const lv = forgeLevel(), [outside, inside] = paintOf(ring), g = slatPlate(ring, 0, lv ? 4 : seg >= 24 ? 2 : 1, lv === 2 ? 12 : lv ? 8 : seg >= 24 ? 5 : 3), h = hingeOf(ring), parts = [liveryTag(g.top, outside), liveryTag(g.under, inside)];
  if (seg >= 24) parts.push(liveryTag(rbox(0.05, 0.03, 0.08, 0.005).translate(0, skinAt(ring, ring.z1) - h.r - thickOf(ring) - 0.012, -0.17), inside));
  const out = mergeGeometries(parts, false)!; parts.forEach(p => p.dispose()); return out;
}
/** The bare slats behind it, each in the space of its own hinge: steel outside, warm copper inside, which is what a racer behind sees. */
export function bareSlats(ring: SegmentRing): { i: number; share: number; parts: [THREE.BufferGeometry, 1 | 2 | 3][] }[] {
  const lv = forgeLevel(); return Array.from({ length: ring.slats!.n - 1 }, (_, k) => { const i = k + 1, g = slatPlate(ring, i, lv ? 3 : 1, lv === 2 ? 10 : lv ? 7 : 5); return { i, share: slatShare(ring, i), parts: [[g.top, 1], [g.under, 3]] }; });
}
/** The same for a Gegner, painted, in its hull. */
export function rivalSlats(ring: SegmentRing, seg: number) {
  const [outside, inside] = paintOf(ring); return Array.from({ length: ring.slats!.n - 1 }, (_, k) => { const i = k + 1, g = slatPlate(ring, i, 1, seg < 20 ? 3 : 5), geo = mergeGeometries([liveryTag(g.top, i % 2 ? inside : outside), liveryTag(g.under, inside)], false)!; g.top.dispose(); g.under.dispose(); return { i, share: slatShare(ring, i), geo }; });
}
/** Hinge of slat `i` of the field at `phi` on an engine at `off`. */
export function slatHinge(ring: SegmentRing, i: number, phi: number, off: THREE.Vector3) { const h = hingeOf(slatRing(ring, i)); return new THREE.Vector3(off.x + sin(phi) * h.r, off.y + cos(phi) * h.r, off.z + h.z); }
/** The bare slats as plain flaps in bank space, for those who look for room that no flap sweeps through. */
export function slatSwing<F extends { sign: number; phi: number; gain?: number }>(ring: SegmentRing, first: readonly F[], off: THREE.Vector3) {
  return first.flatMap(f => Array.from({ length: ring.slats!.n - 1 }, (_, k) => { const hinge = slatHinge(ring, k + 1, f.phi, off), g = slatPlate(ring, k + 1, 1, 2); g.under.dispose(); return { geo: g.top.applyMatrix4(M4.trs(hinge.x, hinge.y, hinge.z, 0, 0, -f.phi)), hinge, sign: f.sign, phi: f.phi, gain: (f.gain ?? 1) * slatShare(ring, k + 1) }; }));
}
/** Hinge pin of one slat. */
export const slatPin = (ring: SegmentRing) => cyl(0.012, 0.012, 2 * sin(ring.slats!.half) * skinAt(ring, ring.z1) * 0.96, 6).rotateZ(PI / 2).translate(0, -0.03, -0.012);

/** What stays on the engine: cowling between the fields, the frames, and behind the slats a radiator of burnt fins, copper tubes and glowing coolant. */
export function slatBay(pb: PartBuilder, ring: SegmentRing, seg: number, L: number) {
  const S = ring.slats!, lv = forgeLevel(), turn = 2 * PI, r = skinAt(ring, ring.z1), [zA, zB] = [ring.skin[0][1], ring.skin[ring.skin.length - 1][1]], mid = (zA + zB) / 2, long = zB - zA - 0.03;
  const slots = S.at.map(a => ((a % turn) + turn) % turn).sort((a, b) => a - b), at = (a: number, q: number, z: number) => M4.trs(sin(a) * q, cos(a) * q, z, 0, 0, -a), box = (w: number, h: number, d: number) => (lv === 2 ? rbox(w, h, d, 0.004) : new THREE.BoxGeometry(w, h, d));
  slots.forEach((a, i) => cowlArc(pb, ring, a + S.half, (slots[i + 1] ?? slots[0] + turn) - S.half, seg, L, new THREE.Vector3()));
  const deep = r - ring.floor;
  for (const a of slots) {
    for (const s of [-1, 1]) { pb.add('dark', new THREE.BoxGeometry(0.012, deep, long), at(a + s * S.half, r - deep / 2 - 0.002, mid)); if (seg >= 24) pb.add('steel', box(0.026, 0.02, long + 0.05), at(a + s * (S.half + 0.016), r + 0.002, mid)); }
    pb.add('glow', new THREE.BoxGeometry(2 * sin(S.half) * ring.floor * 0.82, 0.008, long * 0.94), at(a, ring.floor + 0.012, mid));
    if (seg < 20) continue;
    const fins = lv === 2 ? 30 : lv ? 20 : seg >= 24 ? 9 : 6, wide = 2 * sin(S.half) * (r - 0.08) * 0.94; pb.alloy = ALLOY.burnt;
    for (let i = 0; i < fins; i++) pb.add('steel', box(wide, deep * 0.5, 0.012), at(a, ring.floor + deep * 0.34, mid + ((i + 0.5) / fins - 0.5) * long * 0.95));
    pb.alloy = ALLOY.own; if (seg < 24) continue;
    for (const u of lv ? [-0.72, -0.24, 0.24, 0.72] : [-0.5, 0.5]) pb.add('copper', cyl(0.021, 0.021, long * 0.96, lv ? 9 : 5).rotateX(PI / 2), at(a + u * S.half, ring.floor + deep * 0.62, mid));
    for (const z of [zA + 0.05, zB - 0.05]) pb.add('copper', cyl(0.03, 0.03, wide, lv ? 9 : 6).rotateZ(PI / 2), at(a, ring.floor + deep * 0.5, z)); // the headers that join the tubes
  }
}
