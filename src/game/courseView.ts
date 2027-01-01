import * as T from 'three/webgpu';
import { blinds, hallOfMesh, type Blinds } from './render/blinds';
import { PER, SetCull } from './render/setCull';
import { trackTiles } from './trackMesh';

// Four horizontal perspective faces. Each bin spans a range of slopes, not
// a single test ray: narrow gaps in the terrain must never disappear.
const SCALE = 32, BINS = SCALE * 3, HALF = BINS / 2;
const GRID = 16, ROW = GRID + 1;
type Positions = T.BufferGeometry['attributes'][string];

export class RidgeMask {
  private eye = new T.Vector3();
  private direction = new T.Vector3();
  private near = 0;
  private low = new Float64Array(BINS * 4);
  private high = new Float64Array(BINS * 4);
  private depth = new Float64Array(BINS * 4);
  private entry = new Float64Array(BINS);

  clear(camera: T.PerspectiveCamera) {
    this.eye.setFromMatrixPosition(camera.matrixWorld);
    this.direction.setFromMatrixColumn(camera.matrixWorld, 2).negate();
    this.near = camera.near + 1;
    this.depth.fill(Infinity);
  }

  /** A proof of occlusion within a single continuous, opaque terrain leaf.
   * A ray above the entire first cross-section and below a later one must
   * cross a front-facing triangle. Never bridge seams, skirts or two leaves. */
  add(p: Positions, offset: number) {
    const ex = this.eye.x, ez = this.eye.z, ey = this.eye.y;
    const x = p.getX(offset) - ex, z = p.getZ(offset) - ez;
    const size = p.getX(offset + GRID) - p.getX(offset);
    if (!(size > 0)) return;
    const alongX = Math.abs(x + size/2) > Math.abs(z + size/2);
    const major = alongX ? x : z, minor = alongX ? z : x;
    const reverse = major + size/2 < 0;
    const face = ((alongX ? 2 : 0) + Number(reverse)) * BINS;
    const rowStep = alongX ? 1 : ROW, across = alongX ? ROW : 1;
    const dir = this.direction, forward = (alongX ? dir.x : dir.z) * (reverse ? -1 : 1);
    const side = alongX ? dir.z : dir.x;
    const cell = size / GRID;
    this.entry.fill(Infinity);
    for (let i = 0; i <= GRID; i += 4) {
      const row = reverse ? GRID-i : i;
      const base = offset + row * rowStep;
      const d = (alongX ? p.getX(base) - ex : p.getZ(base) - ez) * (reverse ? -1 : 1);
      if (d < 6) continue;
      const first = Math.max(0, Math.ceil((minor+0.15)*SCALE/d + HALF));
      const end = Math.min(BINS, Math.floor((minor+size-0.15)*SCALE/d + HALF));
      for (let bin=first; bin<end; bin++) {
        const a = (bin - HALF) * d / SCALE, b = a + d / SCALE;
        // Include every vertex between the two outside sample points.
        const from = Math.max(0,Math.floor((a-minor-0.1)/cell));
        const to = Math.min(GRID,Math.ceil((b-minor+0.1)/cell));
        let lo = Infinity, hi = -Infinity;
        for (let k=from; k<=to; k++) {
          const h = p.getY(base + across*k) - ey;
          lo = Math.min(lo,h); hi = Math.max(hi,h);
        }
        const bottom = this.entry[bin], top = (lo-0.35)/d, j = face + bin;
        if (top > bottom && (this.depth[j] === Infinity || top-bottom > this.high[j]-this.low[j])) {
          this.low[j] = bottom; this.high[j] = top; this.depth[j] = d + 0.5;
        }
        // Only use entry rays beyond the near plane, including tilted views.
        const depth = forward*d + Math.min(side*a, side*b) + Math.min(dir.y * (-d),dir.y * d);
        if (depth > this.near) this.entry[bin] = Math.min(bottom, (hi+0.35)/d);
      }
    }
  }

  hidden(box: T.Box3) {
    const x0 = box.min.x-this.eye.x, z0 = box.min.z-this.eye.z;
    const x1 = box.max.x-this.eye.x, z1 = box.max.z-this.eye.z;
    const alongX = Math.abs(x0+x1) > Math.abs(z0+z1);
    const a = alongX ? x0 : z0, b = alongX ? x1 : z1;
    const reverse = a+b < 0, near = reverse ? -b : a, far = reverse ? -a : b;
    if (near < 8) return false;
    const u = alongX ? z0 : x0, v = alongX ? z1 : x1;
    const first = Math.floor(HALF + u*SCALE/(u < 0 ? near : far));
    const last = Math.floor(HALF + v*SCALE/(v > 0 ? near : far));
    if (first < 0 || last >= BINS) return false;
    const y0 = box.min.y-this.eye.y, y1 = box.max.y-this.eye.y;
    const low = y0 / (y0 < 0 ? near : far), high = y1 / (y1 > 0 ? near : far);
    if (low < -1 || high > 1) return false;
    const face = ((alongX ? 2 : 0) + Number(reverse)) * BINS;
    for (let j=face+first; j<=face+last; j++) {
      if (this.depth[j] >= near || low <= this.low[j] || high >= this.high[j]) return false;
    }
    return true;
  }
}

type Submit = Parameters<T.StandardDrawingPipeline['pushRenderItem']>;
const identity = new T.Matrix4(), ball = new T.Sphere();

/** Three's ordinary sphere test runs first. Only the two race cameras use
 * this additional test; the mirror and every shadow pass retain their own
 * projection, full geometry, caster flags and layers. */
export class CoursePipeline extends T.StandardDrawingPipeline {
  private readonly sets = new SetCull(); private active = false; /** the walls round the camera, when they hide anything */ private blind: Blinds | null = null;
  private readonly mask = new RidgeMask();
  private readonly ground: T.Mesh[] = [];
  readonly stats = { rejected: 0, hidden: 0, trimmed: 0 };

  constructor(private readonly views: T.Camera[], world: T.Object3D) {
    super();
    world.traverse(o => {
      if (o instanceof T.Mesh && trackTiles.has(o) && o.geometry.hasAttribute('aSplat')) this.ground.push(o);
    });
  }

  override begin(camera: T.Camera, context: unknown) {
    super.begin(camera, context);
    // (a lamp of the race looks as well: what a wall hides from it throws no shadow in its light)
    this.active = false; this.blind = camera instanceof T.PerspectiveCamera && blinds.now?.look(camera) ? blinds.now : null;
    if (!(camera instanceof T.PerspectiveCamera) || !this.views.includes(camera)) return;
    this.active = true;
    this.stats.rejected = this.stats.hidden = this.stats.trimmed = 0;
    this.mask.clear(camera);
    for (const mesh of this.ground) {
      const mat = mesh.material;
      if (!mesh.visible || !mesh.frustumCulled || !mesh.layers.test(camera.layers) || !mesh.matrixWorld.equals(identity) ||
          mesh.geometry.drawRange.start !== 0 || mesh.geometry.drawRange.count !== Infinity ||
          Array.isArray(mat) || !mat.visible || mat.transparent || !mat.depthWrite || ('wireframe' in mat && mat.wireframe) ||
          super.isCulled(mesh, camera)) continue;
      const p = mesh.geometry.attributes.position;
      for (const part of trackTiles.get(mesh)!.pieces) {
        if (part.bounds.distanceToPoint(camera.position) < 560 && this._frustum.intersectsBox(part.bounds)) {
          this.mask.add(p, part.vertex);
        }
      }
    }
  }

  /** Outside the picture (of any camera, the shadow maps too), or behind the wall of a hall. Copies all over the course count field by field. */
  override isCulled(o: T.Object3D, camera: T.Camera): boolean {
    if (super.isCulled(o, camera)) return true; const m = o as T.Mesh & { boundingSphere?: T.Sphere | null }, B = this.blind; if (!o.frustumCulled || !m.geometry || (camera as T.Camera & { isArrayCamera?: boolean }).isArrayCamera) return false;
    const F = (o as T.InstancedMesh).isInstancedMesh && !o.userData.herd ? this.sets.fields(o as T.InstancedMesh) : null;
    if (F) { const hall = B ? hallOfMesh(m) : 0; for (let i = 0; i < F.length; i += PER) { ball.center.set(F[i], F[i + 1], F[i + 2]); ball.radius = F[i + 3]; if (this._frustum.intersectsSphere(ball) && !B?.hides(F[i], F[i + 1], F[i + 2], F[i + 3], F[i + 4], F[i + 5], hall)) return false; } return true; }
    if (!B) return false; const s = m.boundingSphere ?? m.geometry.boundingSphere; if (!s) return false; ball.copy(s).applyMatrix4(o.matrixWorld);
    return B.hides(ball.center.x, ball.center.y, ball.center.z, ball.radius, ball.center.y - ball.radius, ball.center.y + ball.radius, hallOfMesh(m));
  }

  private outside(box: T.Box3) {
    if (!this._frustum.intersectsBox(box)) return true;
    if (!this.mask.hidden(box)) return false;
    this.stats.hidden++;
    return true;
  }

  override pushRenderItem(list: unknown, o: T.Object3D, g: T.BufferGeometry, mat: T.Material,
    order: number, z: number, group: T.GeometryGroup | null, clip: Submit[7]) {
    const tile = this.active && o.frustumCulled && !group && trackTiles.get(o);
    if (tile && o.matrixWorld.equals(identity)) {
      if (this.outside(tile.bounds)) { this.stats.rejected++; return; }
      const parts = tile.pieces;
      if (parts.length > 1 && (g.drawRange.count === Infinity || (g.drawRange.start === 0 && g.drawRange.count === g.userData.whole))) { // (the strips are ranges of the full mesh: a coarser version for the distance lies elsewhere in the index and was not drawn at all, 2026-12-30)
        let first = 0, last = parts.length - 1;
        while (first <= last && this.outside(parts[first].bounds)) first++;
        if (first > last) { this.stats.rejected++; return; }
        while (last > first && this.outside(parts[last].bounds)) last--;
        // Retain all interior strips, including holes, in ONE indexed draw.
        if (first || last !== parts.length-1) {
          group = tile.range;
          group.start = parts[first].start;
          group.count = parts[last].end - group.start;
          this.stats.trimmed += (parts[parts.length-1].end - group.count) / 3;
        }
      }
    }
    super.pushRenderItem(list, o, g, mat, order, z, group, clip);
  }
}