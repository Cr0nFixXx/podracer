// ===== What walls hide (2027-01-01) =====
// The renderer leaves out what lies outside the picture. It does not know that a wall stands in front of something: inside the station of the prison
// moon it drew the next three halls, the land outside and every boulder on it, all behind closed steel, and the picture rate fell by a third.
// Whoever knows the walls of a course says here what they hide. Asked are the herds (herd.ts) and the list of everybody else (courseView.ts).
import type * as THREE from 'three/webgpu';

export interface Blinds {
  /** Gets ready for a camera. false = from there nothing is hidden */
  look(camera: THREE.Camera): boolean;
  /** Is a ball out of sight of the camera `look` was last asked for? It lies between the heights `low` and `top`. `hall` see `hallOfMesh` */
  hides(x: number, y: number, z: number, r: number, low: number, top: number, hall: number): boolean;
  /** Can a shadow of it fall on anything one of the last cameras sees? */
  shades(hall: number): boolean;
}
export const blinds: { now: Blinds | null } = { now: null };

/** made of these the land is always outside, whatever it is called */
const LAND = /^(terrain|rock)$/;
/** Where a mesh stands: n > 0 = inside the hall n - 1 (`userData.hall`), -1 = never inside one, -2 - n = it is the hull of the hall n, 0 = anywhere */
export function hallOfMesh(m: THREE.Mesh): number {
  const own = m.userData.hall as number | undefined; if (own !== undefined) return own;
  const mat = m.material as THREE.Material | THREE.Material[]; return !Array.isArray(mat) && LAND.test(mat?.name ?? '') ? -1 : 0;
}
