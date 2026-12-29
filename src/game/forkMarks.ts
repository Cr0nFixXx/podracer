// ===== What points the way at a fork in the desert (step 2KZF, 2026-12-29) =====
// The boards before the forks were made for the prison moon: a violet screen with white chevrons on a steel frame. On the three desert courses each has a
// mark of its own now, modelled in Blender (tools/blender/tatooine.py, `weiser_*`): plates of the freighter hung between two of its ribs, bronze louvres
// with light behind them between piers of rammed earth, swept wings on the mast of a storm watch. One reads the shape, and the light comes out of it.
// They stand where the boards stood (`prisonSpots`), so everything else that keeps clear of those still does.
import * as THREE from 'three/webgpu';
import { onTatooine } from './courses/tatooine';
import { kitPart, type KitPart } from './kits';
import type { ChevronSpot } from './prison';
import type { Sample, TrackData } from './trackBuilder';

/** half the width of a part at its own size, m */
const HALF = 7.7;

/** The part seen in a mirror: it points to the other side. The order of the corners is turned round as well, else one would look at its inside. */
export function mirrored(K: KitPart): THREE.BufferGeometry {
  const g = K.geometry.clone(), p = (g.getAttribute('position').array as Float32Array).slice(), n = (g.getAttribute('normal').array as Float32Array).slice(), a = g.index!.array, ix = new Uint32Array(a.length);
  for (let i = 0; i < p.length; i += 3) { p[i] = -p[i]; n[i] = -n[i]; } for (let t = 0; t < a.length; t += 3) { ix[t] = a[t]; ix[t + 1] = a[t + 2]; ix[t + 2] = a[t + 1]; }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
}

/** the part of a course, or undefined where the boards of old stay (other worlds, no parts loaded) */
export const forkPart = (td: TrackData) => onTatooine(td) ? kitPart(`weiser_${td.def.id}`) : undefined;

export interface MarkInput { td: TrackData; heightAt: (x: number, z: number) => number; /** metres to the nearest road edge */ edgeDist: (x: number, z: number) => number; /** metres from the edge of the road to the foot of the canyon wall */ room: (s: Sample, side: number) => number }
export interface MarkPlace { i: number; x: number; y: number; z: number; yaw: number; k: number; right: boolean; side: number }

/** Where the marks stand. A board was fourteen metres of screen on two posts and hung over whatever was there; a mark needs ground under its whole foot, all of
 *  it beside the road and in front of the rock. It looks for that along the last stretch before the fork, close to where the board was, and gets smaller if it must. */
export function forkPlaces({ td, heightAt, edgeDist, room }: MarkInput, boards: readonly ChevronSpot[]): MarkPlace[] {
  const S = td.main.samples, N = S.length, out: MarkPlace[] = [];
  for (const b of boards) {
    let best: MarkPlace | null = null, least = 1e9;
    for (let di = -96; di <= 40; di += 4) for (const k of [1.12, 0.96, 0.8]) {
      const i = b.i + di; if (!td.main.closed && (i < 0 || i >= N)) continue; const s = S[(i + N) % N]; if (s.gap || s.bridge || s.roof || s.ramp || s.underpass || s.lake || (b.side > 0 ? s.openR : s.openL)) continue;
      const wide = HALF * k, wall = Math.max(s.hw, (b.side > 0 ? s.wallR : s.wallL) || 0) - s.hw, off = wall + wide + 1.6, free = room(s, b.side) - off - wide; if (free < -0.5) continue;
      const edge = s.y - b.side * s.hw * s.bank, x = s.x + s.rx * b.side * (s.hw + off), z = s.z + s.rz * b.side * (s.hw + off); if (edgeDist(x, z) < off - 1.5 || out.some(o => Math.hypot(o.x - x, o.z - z) < 30)) continue;
      let lo = 1e9, hi = -1e9; for (const u of [-0.95, -0.45, 0, 0.45, 0.95]) for (const v of [-1.8, 1.8]) { const g = heightAt(x + s.rx * u * wide + s.tx * v, z + s.rz * u * wide + s.tz * v); lo = Math.min(lo, g); hi = Math.max(hi, g); } if (hi - lo > 3.4 || lo < edge - 5 || hi > edge + 3) continue;
      const cost = Math.abs(di + 8) + (1.12 - k) * 60 + (hi - lo) * 5 + Math.abs(s.curv) * 900; if (cost < least) { least = cost; best = { i: (i + N) % N, x, y: (lo * 2 + hi) / 3, z, yaw: Math.atan2(-s.tx, -s.tz) - b.side * 0.13, k, right: b.dir > 0, side: b.side }; }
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
