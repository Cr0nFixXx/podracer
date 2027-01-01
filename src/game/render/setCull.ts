// ===== Copies all over the course, looked at field by field (2027-01-01) =====
// For three a set of copies (InstancedMesh) is one ball round all of them. Scree, wrecks, pillars and guard towers stand along the whole lap, their ball
// holds every camera: each of the 200 sets of a course went through every pass, five shadow maps included, mostly to draw nothing. Here the copies of a
// standing set are sorted into fields of 64 m, and the set is drawn when one of these fields is in sight.
import * as THREE from 'three/webgpu';

const CELL = 64, /** questions a set has to answer alike before it counts as standing */ CALM = 40;
/** six numbers for each field: middle, radius, lowest and highest point */
export const PER = 6;
interface Known { version: number; count: number; calm: number; at: [number, number, number, number]; fields: Float64Array | null; /** its author drew the ball larger than its copies: the card moves them (flocks, dust) */ loose: boolean }

export class SetCull {
  private readonly known = new WeakMap<THREE.InstancedMesh, Known>();
  /** the fields of a set, null = it moves, or nobody knows yet whether it does */
  fields(im: THREE.InstancedMesh): Float64Array | null {
    const e = im.matrixWorld.elements, v = im.instanceMatrix.version, k = this.known.get(im);
    if (!k) { this.known.set(im, { version: v, count: im.count, calm: 0, at: [e[12], e[13], e[14], e[0]], fields: null, loose: im.instanceMatrix.usage === THREE.DynamicDrawUsage || im.geometry.type === 'InstancedBufferGeometry' }); return null; }
    if (k.loose) return null; const { at } = k;
    if (k.version !== v || k.count !== im.count || at[0] !== e[12] || at[1] !== e[13] || at[2] !== e[14] || at[3] !== e[0]) { k.version = v; k.count = im.count; k.at = [e[12], e[13], e[14], e[0]]; k.calm = 0; k.fields = null; return null; }
    if (k.fields) return k.fields; if (++k.calm < CALM || !im.count) return null;
    const f = fieldsOf(im), s = im.boundingSphere; let a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (let i = 0; i < f.length; i += PER) for (let j = 0; j < 3; j++) { a[j] = Math.min(a[j], f[i + j] - f[i + 3]); b[j] = Math.max(b[j], f[i + j] + f[i + 3]); }
    if (s && s.radius * im.matrixWorld.getMaxScaleOnAxis() > Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 2 * 1.1 + 4) { k.loose = true; return null; }
    return (k.fields = f);
  }
}

const _m = new THREE.Matrix4(), _c = new THREE.Vector3();
export function fieldsOf(im: THREE.InstancedMesh): Float64Array {
  const g = im.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); const s = g.boundingSphere!, cells = new Map<string, number[]>();
  for (let i = 0; i < im.count; i++) {
    im.getMatrixAt(i, _m); _m.premultiply(im.matrixWorld); const r = s.radius * _m.getMaxScaleOnAxis(); if (!(r > 0)) continue; _c.copy(s.center).applyMatrix4(_m); // (a copy of size 0 is one that has been put away)
    const key = `${Math.floor(_c.x / CELL)}/${Math.floor(_c.z / CELL)}`, q = cells.get(key); if (!q) cells.set(key, [_c.x - r, _c.y - r, _c.z - r, _c.x + r, _c.y + r, _c.z + r]);
    else { q[0] = Math.min(q[0], _c.x - r); q[1] = Math.min(q[1], _c.y - r); q[2] = Math.min(q[2], _c.z - r); q[3] = Math.max(q[3], _c.x + r); q[4] = Math.max(q[4], _c.y + r); q[5] = Math.max(q[5], _c.z + r); }
  }
  const out = new Float64Array(cells.size * PER); let n = 0; for (const q of cells.values()) { out.set([(q[0] + q[3]) / 2, (q[1] + q[4]) / 2, (q[2] + q[5]) / 2, Math.hypot(q[3] - q[0], q[4] - q[1], q[5] - q[2]) / 2, q[1], q[4]], n); n += PER; } return out;
}
