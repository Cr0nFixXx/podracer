// Room for add-on parts (plan step 3L): the air-brake flaps swing up to a metre and a half away from the skin. A part that stands in their way
// would be cut by every braking. This map holds how low a flap ever passes over each spot of an engine, closed, half open and fully open.
// Numbers and geometry only: the node audit uses it too.
import * as THREE from 'three';

/** An air-brake flap as the assembly hands it out (podAssembly.ts `HeroFlap`): geometry in bank space, turning about `hinge`. */
interface Swing { geo: THREE.BufferGeometry; hinge: THREE.Vector3; sign: number; phi: number; gain?: number }
export interface Sweep {
  key: string;
  /** Nothing swings through the strip `u` ± `du` (angle from the top, on a slab engine metres across) from `z0` to `z1` below height `top` (radius, on a slab y). */
  free(u: number, du: number, z0: number, z1: number, top: number): boolean;
  /** the same with angles, on a slab engine too: its flanks and its belly */ around(u: number, du: number, z0: number, z1: number, top: number): boolean;
  /** +1 = the pod's outer flank is the engine's +x side, -1 = the other one */ out: -1 | 1;
  /** how far a part may reach towards the middle of the pod, from the engine's axis */ inner: number;
}
/** fully open: the largest angle of `FlapServos.angle` */
const OPEN = 1.05;
const NU = 120, Z0 = -8, DZ = 0.05, NZ = 320, HALF_SPAN = 3;
const cache = new Map<string, Sweep>();

/** `off` = where the engine sits in its bank. */
export function flapSweep(key: string, flaps: readonly Swing[], off: THREE.Vector3, slab: boolean, out: -1 | 1 = 1, inner = 99): Sweep {
  const hit = cache.get(key); if (hit) return hit;
  const low = new Float32Array(NU * NZ).fill(99), across = slab ? new Float32Array(NU * NZ).fill(99) : low;
  const turnBin = (u: number) => Math.floor((u + Math.PI) / (2 * Math.PI) * NU), wideBin = (x: number) => Math.floor((x + HALF_SPAN) / (2 * HALF_SPAN) * NU);
  const q = new THREE.Quaternion(), axis = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), p = new THREE.Vector3();
  for (const f of flaps) {
    const at = f.geo.attributes.position, idx = f.geo.index; if (!idx) continue; axis.set(Math.cos(f.phi), -Math.sin(f.phi), 0);
    for (const open of [0, 0.25, 0.5, 0.75, 1]) {
      q.setFromAxisAngle(axis, f.sign * (f.gain ?? 1) * OPEN * open);
      const turn = (v: THREE.Vector3, i: number) => v.fromBufferAttribute(at, idx.getX(i)).sub(f.hinge).applyQuaternion(q).add(f.hinge).sub(off);
      for (let i = 0; i < idx.count; i += 3) {
        turn(a, i); turn(b, i + 1); turn(c, i + 2);
        const n = Math.max(1, Math.ceil(Math.max(a.distanceTo(b), a.distanceTo(c), b.distanceTo(c)) / 0.045));
        for (let s = 0; s <= n; s++) for (let t = 0; t <= n - s; t++) {
          p.copy(a).multiplyScalar((n - s - t) / n).addScaledVector(b, s / n).addScaledVector(c, t / n); const z = Math.floor((p.z - Z0) / DZ); if (z < 0 || z >= NZ) continue;
          const k = ((turnBin(Math.atan2(p.x, p.y)) % NU) + NU) % NU * NZ + z, h = Math.hypot(p.x, p.y); if (h < low[k]) low[k] = h;
          if (slab && p.y > 0) { const x = wideBin(p.x), i = x * NZ + z; if (x >= 0 && x < NU && p.y < across[i]) across[i] = p.y; }
        }
      }
    }
  }
  const clear = (map: Float32Array, i0: number, i1: number, z0: number, z1: number, top: number, wrap: boolean) => {
    const j0 = Math.max(0, Math.floor((z0 - Z0) / DZ)), j1 = Math.min(NZ - 1, Math.floor((z1 - Z0) / DZ));
    for (let i = i0; i <= i1; i++) { if (!wrap && (i < 0 || i >= NU)) continue; const r = ((i % NU) + NU) % NU * NZ; for (let j = j0; j <= j1; j++) if (map[r + j] < top + 0.012) return false; }
    return true;
  };
  const around: Sweep['around'] = (u, du, z0, z1, top) => clear(low, turnBin(u - du), turnBin(u + du), z0, z1, top, true);
  const sweep: Sweep = { key, out, inner, around, free: slab ? (u, du, z0, z1, top) => clear(across, wideBin(u - du), wideBin(u + du), z0, z1, top, false) : around };
  if (cache.size >= 60) cache.delete(cache.keys().next().value!); cache.set(key, sweep); return sweep;
}

/** Looks for a free place near the first of `us`: moved along the engine inside `lo` .. `hi` or over to one of the other `us`, whichever is nearer. null: there is none. */
export function findRoom(sweep: Sweep | undefined, us: number[], du: number, z0: number, z1: number, top: number, lo = z0, hi = z1, around = false): { u: number; dz: number } | null {
  const free = sweep && (around ? sweep.around : sweep.free);
  if (!free) return { u: us[0], dz: 0 };
  let best: { u: number; dz: number } | null = null, cost = Infinity;
  us.forEach(u => {
    for (let k = 0; k <= 46; k++) for (const dz of k ? [-0.07 * k, 0.07 * k] : [0]) {
      const c = 0.07 * k + 0.45 * Math.abs(u - us[0]); if (c >= cost || z0 + dz < lo - 1e-6 || z1 + dz > hi + 1e-6 || !free(u, du, z0 + dz, z1 + dz, top)) continue;
      best = { u, dz }; cost = c;
    }
  });
  return best;
}
