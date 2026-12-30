// ===== What points the way at a fork in the desert (step 2KZF, 2026-12-29) =====
// The boards before the forks were made for the prison moon: a violet screen with white chevrons on a steel frame. On the three desert courses each has a
// mark of its own now, modelled in Blender (tools/blender/tatooine.py, `weiser_*`): plates of the freighter hung between two of its ribs, bronze louvres
// with light behind them between piers of rammed earth, swept wings on the mast of a storm watch. One reads the shape, and the light comes out of it.
// They stand where the boards stood (`prisonSpots`), so everything else that keeps clear of those still does.
// 2LV (Issue #37): Ando Prime has two of its own as well (tools/blender/ando.py) – leaning slabs of slate with glowing slots, a wing of horn and sailcloth.
// There they also stand in the bends, where black panels hung whose backs one saw from half the course (`turnMarks`).
import * as THREE from 'three/webgpu';
import { onAndo } from './courses/ando';
import { onReef, onTide } from './courses/aquilaris';
import { onIlum, onPrism } from './courses/ilum';
import { onGas, onMalastare } from './courses/malastare';
import { onAsh, onMustafar } from './courses/mustafar';
import { dressed, onMoon } from './courses/oovo';
import { onBaroonda, onForest } from './courses/baroonda';
import { onTatooine } from './courses/tatooine';
import { kitPart, type KitPart } from './kits';
import type { ChevronSpot } from './prison';
import type { Sample, TrackData } from './trackBuilder';
import type { Guide } from './turnGuides';

/** half the width of a part at its own size, m */
const HALF = 7.7;

/** The part seen in a mirror: it points to the other side. The order of the corners is turned round as well, else one would look at its inside. */
export function mirrored(K: KitPart): THREE.BufferGeometry {
  const g = K.geometry.clone(), p = (g.getAttribute('position').array as Float32Array).slice(), n = (g.getAttribute('normal').array as Float32Array).slice(), a = g.index!.array, ix = new Uint32Array(a.length);
  for (let i = 0; i < p.length; i += 3) { p[i] = -p[i]; n[i] = -n[i]; } for (let t = 0; t < a.length; t += 3) { ix[t] = a[t]; ix[t + 1] = a[t + 2]; ix[t + 2] = a[t + 1]; }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
}

/** the part of a course, or undefined where the boards of old stay (other worlds, no parts loaded) */
export const forkPart = (td: TrackData) => onTatooine(td) || onAndo(td) || onForest(td) || dressed(td) ? kitPart(`weiser_${td.def.id}`) : undefined;

export interface MarkInput { td: TrackData; heightAt: (x: number, z: number) => number; /** metres to the nearest road edge */ edgeDist: (x: number, z: number) => number; /** metres from the edge of the road to the foot of the canyon wall */ room: (s: Sample, side: number) => number; /** highest point drawn on top of the land (`drawnTops`), -Infinity where there is none */ tops?: (x: number, z: number) => number }
export interface MarkPlace { i: number; x: number; y: number; z: number; yaw: number; k: number; right: boolean; side: number; /** from how many of the three distances before it the arrows are in full view */ seen: number }

const CELL = 2.5, OFF = 16384, slot = (x: number, z: number) => (Math.floor(x / CELL) + OFF) * 65536 + Math.floor(z / CELL) + OFF;
/** How high the rim, the walls and the rubble really stand near some places. The land under them is metres lower: two marks of the first version stood on it,
 *  up to the tips of their arrows inside the rock that lies beside the road. */
export function drawnTops(parts: Iterable<THREE.BufferGeometry>, near: readonly { x: number; z: number }[], reach = 190): (x: number, z: number) => number {
  const top = new Map<number, number>();
  for (const g of parts) {
    if (!g.boundingSphere) g.computeBoundingSphere(); const c = g.boundingSphere!; if (!near.some(q => Math.hypot(q.x - c.center.x, q.z - c.center.z) < c.radius + reach)) continue;
    const p = g.getAttribute('position').array as Float32Array, ix = g.index!.array;
    for (let t = 0; t < ix.length; t += 3) {
      const a = ix[t] * 3, b = ix[t + 1] * 3, d = ix[t + 2] * 3; if (!near.some(q => Math.abs(q.x - p[a]) < reach && Math.abs(q.z - p[a + 2]) < reach)) continue;
      const n = Math.max(1, Math.min(12, Math.ceil(Math.max(Math.hypot(p[b] - p[a], p[b + 2] - p[a + 2]), Math.hypot(p[d] - p[a], p[d + 2] - p[a + 2])) / 2)));
      for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) { const u = i / n, v = j / n, w = 1 - u - v, y = p[a + 1] * w + p[b + 1] * u + p[d + 1] * v, k = slot(p[a] * w + p[b] * u + p[d] * v, p[a + 2] * w + p[b + 2] * u + p[d + 2] * v), h = top.get(k); if (h === undefined || y > h) top.set(k, y); }
    }
  }
  return (x, z) => top.get(slot(x, z)) ?? -Infinity;
}

/** Where the marks stand. A board was fourteen metres of screen on two posts and hung over whatever was there; a mark needs ground under its whole foot, all of
 *  it beside the road and in front of the rock. It looks for that along the last stretch before the fork, close to where the board was. It never stands lower
 *  than the road (its feet reach nine metres down), and of all places the one wins that a pilot sees from far away: from 48, 80 and 112 m nothing may hide it. */
export function forkPlaces({ td, heightAt, edgeDist, room, tops }: MarkInput, boards: readonly ChevronSpot[]): MarkPlace[] {
  const S = td.main.samples, N = S.length, out: MarkPlace[] = [], ground = (x: number, z: number) => Math.max(heightAt(x, z), tops?.(x, z) ?? -Infinity);
  for (const b of boards) {
    let best: MarkPlace | null = null, least = 1e9;
    // (where the side the branch leaves on is all rock it stands on the other side of the road. It is the arrows that point the way, not the place)
    for (const side of [b.side, -b.side]) for (let di = -130; di <= 40; di += 4) for (const k of [1.5, 1.3, 1.1, 0.95, 0.8]) {
      const i = b.i + di; if (!td.main.closed && (i < 60 || i >= N)) continue; const s = S[(i + N) % N]; if (s.gap || s.bridge || s.roof || s.ramp || s.underpass || s.lake || (side > 0 ? s.openR : s.openL)) continue;
      const wide = HALF * k, wall = Math.max(s.hw, (side > 0 ? s.wallR : s.wallL) || 0) - s.hw, off = wall + wide + 1.6, free = room(s, side) - off - wide; if (free < -0.5) continue;
      const edge = s.y - side * s.hw * s.bank, x = s.x + s.rx * side * (s.hw + off), z = s.z + s.rz * side * (s.hw + off); if (edgeDist(x, z) < off - 1.5 || out.some(o => Math.hypot(o.x - x, o.z - z) < 30)) continue;
      let lo = 1e9, hi = -1e9; for (const u of [-0.95, -0.45, 0, 0.45, 0.95]) for (const v of [-1.8, 1.8]) { const px = x + s.rx * u * wide + s.tx * v, pz = z + s.rz * u * wide + s.tz * v; lo = Math.min(lo, heightAt(px, pz)); hi = Math.max(hi, ground(px, pz)); }
      const y = Math.max(edge + 0.6, hi - 1.7 * k); if (y > edge + 9 || lo < y - 8 * k) continue; // (higher up nobody looks, and its feet must reach the ground)
      let seen = 0; for (const n of [24, 40, 56]) { const e = S[(((i - n) % N) + N) % N], ey = e.y + e.ramp + 4.5, L = Math.hypot(x - e.x, z - e.z), ay = y + 5 * k; let free2 = true; for (let d = 4; d < L - 4 && free2; d += 4) { const t = d / L; free2 = ground(e.x + (x - e.x) * t, e.z + (z - e.z) * t) < ey + (ay - ey) * t; } if (free2) seen++; }
      const cost = Math.abs(di + 8) * 0.7 + (1.5 - k) * 42 + (3 - seen) * 55 + Math.abs(s.curv) * 900 + Math.max(0, y - edge - 3) * 5 + (side === b.side ? 0 : 45); if (cost < least) { least = cost; best = { i: (i + N) % N, x, y, z, yaw: Math.atan2(-s.tx, -s.tz) - side * 0.13, k, right: b.dir > 0, side, seen }; }
    }
    if (best) out.push(best);
  }
  return out;
}

export function forkMarks(o: MarkInput, boards: readonly ChevronSpot[], skin: THREE.Material): { group: THREE.Group; dispose(): void } | null {
  const K = forkPart(o.td); if (!K || !boards.length) return null;
  const group = new THREE.Group(); group.name = 'Abzweigweiser'; let left: THREE.BufferGeometry | undefined;
  for (const at of forkPlaces(o, boards)) {
    // the part points to its own +x. Its front looks at the pods that come, so that is their right
    const m = new THREE.Mesh(at.right ? K.geometry : (left ??= mirrored(K)), skin); m.name = 'Weiser'; m.position.set(at.x, at.y, at.z); m.rotation.y = at.yaw; m.scale.setScalar(at.k); m.castShadow = m.receiveShadow = true; group.add(m);
  }
  return { group, dispose: () => { left?.dispose(); } };
}

/** What points into a bend on the ice courses: the part of the forks, on the ground where the panel hung. A straight across a lake has lamps left and right. */
export function turnMarks(td: TrackData, guides: readonly Guide[], groundAt: (x: number, z: number) => number, skin: THREE.Material): { group: THREE.Group; dispose(): void } | null {
  const K = onAndo(td) || onForest(td) || dressed(td) ? forkPart(td) : undefined, lamp = kitPart(onMalastare(td) ? (onGas(td) ? 'gaslaterne' : 'siedelampe') : onMustafar(td) ? (onAsh(td) ? 'aschelaterne' : 'glutlampe') : onIlum(td) ? (onPrism(td) ? 'sonnenstein' : 'wegkristall') : onMoon(td) ? (td.def.id === 'executioner' ? 'notlampe' : 'bahnleuchte') : onTide(td) ? (onReef(td) ? 'quallenlampe' : 'bakenlaterne') : td.def.id === 'frost' ? 'wegleuchte' : onBaroonda(td) ? 'flusslaterne' : onForest(td) ? 'harzlaterne' : 'hornleuchte'); if (!K || !guides.length) return null;
  const group = new THREE.Group(); group.name = 'Kurvenweiser'; let left: THREE.BufferGeometry | undefined;
  for (const q of guides) {
    if (q.turn === 0 && !lamp) continue;
    const c = Math.cos(q.yaw), s = Math.sin(q.yaw), wide = q.turn === 0 ? 0 : HALF * 0.8; let lo = 1e9, hi = -1e9; for (const u of [-1, 0, 1]) { const h = groundAt(q.x + c * u * wide, q.z - s * u * wide); lo = Math.min(lo, h); hi = Math.max(hi, h); }
    // (on a lake the ice carries it. On land its foot reaches nine metres down: it stands on the highest ground under it, never below the edge of the road)
    const lake = !!td.paths[q.path].samples[q.idx].lake, y = lake ? q.foot : Math.max(q.foot + 0.2, hi - 0.6); if (!lake && (lo < y - 8.5 || y > q.foot + 7)) continue; // (higher up nobody looks)
    const m = new THREE.Mesh(q.turn === 0 ? lamp!.geometry : q.turn > 0 ? K.geometry : (left ??= mirrored(K)), skin); m.name = q.turn === 0 ? 'Seeleuchte' : 'Kurvenweiser'; m.position.set(q.x, y, q.z); m.rotation.y = q.yaw; if (q.turn === 0) m.scale.setScalar(1.9); m.castShadow = m.receiveShadow = true; group.add(m);
  }
  return { group, dispose: () => { left?.dispose(); } };
}
