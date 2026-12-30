// ===== What one picture really needs (plan step 4B, 30.12.2026, Issue #33) =====
// Fields of rocks and plants are drawn as instanced objects, one per shape and level. Three.js can only leave out a whole object, so every
// rock round the camera went into every pass: into the picture although it stood behind the camera, and into all shadow maps although the
// box round the pod is 18 m wide. On the Boonta-Kessel that was 78 of 113 million triangles per picture.
// `Sight` answers four questions for a ball: does the camera see it, does it throw into the near boxes (60 m, second sun), into the pod's own box or the light of a lamp, does
// it throw into the far box. The fields keep one list per answer. Nothing visible changes, only what nobody can see is left out.
import * as THREE from 'three/webgpu';

/** Layers of objects that only throw shadows. The camera of the picture sees none of them. `CAST_POD` is for a small
 *  box and for the lamps (30.12.2026): they shared the list of the 120 m box, and at the river 5.6 million triangles went into each of these maps. */
export const CAST_NEAR = 5, CAST_FAR = 6, CAST_POD = 7;
/** Layer of what stands behind something (render/behind.ts): not in the picture, but every shadow camera sees it. */
export const UNSEEN = 8;
/** Layer of what moves in the far box, set for the moment it is drawn over the kept country (render/cascades.ts). */
export const CAST_MOVE = 9;
/** Layer of the player's own pod for the moment its own small map is drawn (render/cascades.ts). */
export const OWN_POD = 10;

export interface ShadowBox { /** half width, m */ half: number; /** world -> -1 … 1 across the box */ matrix: THREE.Matrix4; far: boolean }
/** which list a box takes its casters from */ const POD = 0, NEAR = 1, FAR = 2, kindOf = (b: { half: number; far: boolean }) => (b.far ? FAR : b.half < 20 ? POD : NEAR);
interface Lamp { x: number; y: number; z: number; r: number }
/** The wedge is this much wider than the picture, and it is worked out again once the camera has turned or moved by less than that. */
const SPARE_TURN = 0.09, TURN = 0.045, SPARE_WAY = 8, WAY = 3.5;

export class Sight {
  /** nothing is left out: no camera yet, or it looks steeply up or down */ open = true;
  /** shadows have boxes of their own (next engine), so the lists for them count */ boxed = false;
  /** counts up whenever the lists have to be checked again */ version = 0;
  private x = 1e9; private z = 0; private y = 0; private yaw = 0; private half = 0; private lx = 0; private lz = 0; private rx = 0; private rz = 0; private fx = 0; private fz = 0;
  private boxes: { e: Float64Array; half: number; far: boolean; kind: number }[] = []; private lamps: Lamp[] = [];
  private readonly way = new THREE.Vector3(); private readonly corner = new THREE.Vector3(); private readonly here = new THREE.Vector3();

  /** Before a view is drawn. True when the lists have to be checked again. */
  set(camera: THREE.PerspectiveCamera, boxes: readonly ShadowBox[] | null, lamps: readonly Lamp[] = []): boolean {
    camera.updateMatrixWorld(); const eye = this.here.setFromMatrixPosition(camera.matrixWorld), way = camera.getWorldDirection(this.way), level = Math.hypot(way.x, way.z);
    let open = level < 0.3, half = 0; const yaw = Math.atan2(way.x, way.z);
    // the widest corner of the picture seen from above; a vertical wedge, so that the mirror image in a lake finds its rocks as well
    if (!open) for (let k = 0; k < 4; k++) {
      const c = this.corner.set(k & 1 ? 1 : -1, k & 2 ? 1 : -1, 0.5).unproject(camera).sub(eye), a = Math.atan2(c.x, c.z) - yaw; half = Math.max(half, Math.abs(Math.atan2(Math.sin(a), Math.cos(a))));
    }
    half += SPARE_TURN; if (half > 1.45) open = true;
    const turned = Math.abs(Math.atan2(Math.sin(yaw - this.yaw), Math.cos(yaw - this.yaw))), moved = Math.hypot(eye.x - this.x, eye.z - this.z), boxed = !!boxes?.length;
    // (the box of the country stands still for a while and then moves on at once, cascades.ts)
    const shifted = !!boxes?.some((b, i) => b.far && [12, 13, 14].some(k => b.matrix.elements[k] !== this.boxes[i]?.e[k]));
    if (open === this.open && boxed === this.boxed && !shifted && turned < TURN && moved < WAY && Math.abs(eye.y - this.y) < WAY && Math.abs(half - this.half) < 0.02 && this.version && lamps.length === this.lamps.length) return false;
    this.open = open; this.boxed = boxed; this.x = eye.x; this.y = eye.y; this.z = eye.z; this.yaw = yaw; this.half = half; this.fx = Math.sin(yaw); this.fz = Math.cos(yaw);
    this.lx = Math.sin(yaw - half); this.lz = Math.cos(yaw - half); this.rx = Math.sin(yaw + half); this.rz = Math.cos(yaw + half);
    this.boxes = (boxes ?? []).map(b => ({ e: Float64Array.from(b.matrix.elements), half: b.half, far: b.far, kind: kindOf(b) })); this.lamps = lamps.map(l => ({ ...l }));
    this.version++; return true;
  }
  /** a ball round (x, z) with radius `r` may be in the picture */
  sees(x: number, z: number, r: number): boolean {
    if (this.open) return true; const dx = x - this.x, dz = z - this.z, m = -(r + SPARE_WAY);
    return dx * this.fx + dz * this.fz > m && dx * this.lz - dz * this.lx > m && dz * this.rx - dx * this.rz > m;
  }
  /** its shadow may fall into the boxes of 60 m and of the second sun */
  throwsNear(x: number, y: number, z: number, r: number): boolean { return this.inBox(x, y, z, r, NEAR); }
  /** … into the small box round the pod, or into the light of a lamp that throws shadows */
  throwsPod(x: number, y: number, z: number, r: number): boolean {
    if (this.inBox(x, y, z, r, POD)) return true;
    for (const l of this.lamps) { const d = l.r + r + SPARE_WAY; if ((x - l.x) ** 2 + (y - l.y) ** 2 + (z - l.z) ** 2 < d * d) return true; } return false;
  }
  /** … into the box of the country */ throwsFar(x: number, y: number, z: number, r: number): boolean { return this.inBox(x, y, z, r, FAR); }
  private inBox(x: number, y: number, z: number, r: number, kind: number): boolean {
    for (const b of this.boxes) {
      if (b.kind !== kind) continue; const e = b.e, w = b.half + r + (b.far ? 24 : SPARE_WAY);
      if (Math.abs(e[0] * x + e[4] * y + e[8] * z + e[12]) * b.half < w && Math.abs(e[1] * x + e[5] * y + e[9] * z + e[13]) * b.half < w) return true;
    } return false;
  }
}

/** Every lamp of the scene that throws shadows, with its reach. Their shadow cameras get the layer of the near casters. */
export function shadowLamps(scene: THREE.Object3D): THREE.Light[] {
  const out: THREE.Light[] = []; scene.traverse(o => { const l = o as THREE.PointLight; if (l.isLight && l.castShadow && l.shadow && !(l as unknown as THREE.DirectionalLight).isDirectionalLight) { l.shadow.camera.layers.enable(CAST_POD); l.shadow.camera.layers.enable(UNSEEN); out.push(l); } }); return out;
}
const spot = new THREE.Vector3();
export const lampsOn = (list: readonly THREE.Light[]): Lamp[] => list.filter(l => l.visible && l.intensity > 0.01).map(l => { spot.setFromMatrixPosition(l.matrixWorld); const d = (l as THREE.PointLight).distance; return { x: spot.x, y: spot.y, z: spot.z, r: d > 0 ? d : 160 }; });
