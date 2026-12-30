// ===== All plants of one kind in a world: near ones as meshes, far ones as spatial pictures (plan step 2F) =====
// The near stages hold only what stands around the camera, one draw each. Everything beyond is ONE draw for the whole world: a card per
// plant with its colour, normal and depth from twelve sides. Which stage shows is decided pixel by pixel, so nothing pops.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { ImpostorAtlas } from 'three/examples/jsm/utils/ImpostorAtlas.js';
import type { LeafAtlas } from './leafAtlas';
import { bakeMaterial, LeafMaterial, pattern, plantState, type PlantState } from './material';
import { CAST_FAR, CAST_NEAR, CAST_POD, type Sight } from '../sight';
import { gustAt, WIND } from './wind';
import { uniform, uniformArray } from '../render/shared';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const {
  Break, Fn, If, Loop, abs, atan, attribute, cameraPosition, cameraProjectionMatrix, cameraViewMatrix, clamp, cos, cross, dFdx, dFdy, dot, float, floor, fract, int, length, max, mix, mod, normalize, positionGeometry, positionWorld,
  round, select, sin, smoothstep, step, texture, varyingProperty, vec2, vec3, vec4,
} = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

export interface StandSpec {
  name: string; near: THREE.BufferGeometry; mid: THREE.BufferGeometry; /** m at scale 1 */ height: number; sway: number; pace: number; /** how far the air of a pod bends the whole plant, 0 … 1 */ soft: number;
  /** near to middle, middle to far, end of sight: metres for a plant of scale 1 */ reach: [number, number, number]; leaf: number; winter: boolean; /** texels across one view */ texels: number; shadow: boolean;
}
export interface Plant { x: number; y: number; z: number; yaw: number; scale: number; /** height against width */ tall: number; tone: [number, number, number]; snow: number }

const CELL = 64, STEP = 5, BAND = 0.16;
const instanced = (base: THREE.BufferGeometry, n: number) => {
  const g = new THREE.InstancedBufferGeometry(); g.setIndex(base.index); for (const k of Object.keys(base.attributes)) g.setAttribute(k, base.attributes[k]);
  g.setAttribute('iA', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4)); g.setAttribute('iB', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4)); g.setAttribute('iC', new THREE.InstancedBufferAttribute(new Uint8Array(n * 4), 4, true)); g.instanceCount = 0; return g;
};
const card = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(12).fill(0).map((_, i) => (i % 3 === 2 ? 1 : 0)), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };

/** one instanced object and the plants in it */ interface Part { mesh: THREE.Mesh; geo: THREE.InstancedBufferGeometry; ids: number[] }
interface Stage extends Part { state: PlantState; from: number; to: number; /** the plants at this distance, all round the camera */ all: number[]; /** what only throws shadows (sight.ts) */ near: Part | null; pod: Part | null; far: Part | null }

export class Stand {
  readonly plants: Plant[] = []; readonly group = new THREE.Group(); private a!: Float32Array; private b!: Float32Array; private c!: Uint8Array; private readonly grid = new Map<number, number[]>();
  private readonly stages: Stage[] = []; private sight: Sight | null = null; private ball = 1; private readonly holder = new THREE.Group(); private far: { mesh: THREE.Mesh; geo: THREE.InstancedBufferGeometry; window: THREE.Vector4 } | null = null; private atlas: ImpostorAtlas | null = null;
  private readonly last = new THREE.Vector3(1e9, 0, 0); private reachOf = 1; private tallest = 1; private bias = 1; private readonly dirty = new Set<number>();
  constructor(readonly spec: StandSpec, private readonly leaves: LeafAtlas, private readonly mat: LeafMaterial) { this.group.name = `Bestand ${spec.name}`; }

  /** after the last plant has been set */
  finish() {
    const { plants, spec } = this, n = plants.length; if (!n) return; this.a = new Float32Array(n * 4); this.b = new Float32Array(n * 4); this.c = new Uint8Array(n * 4);
    plants.forEach((p, i) => { this.write(i, p); const key = this.key(p.x, p.z), list = this.grid.get(key); if (list) list.push(i); else this.grid.set(key, [i]); this.tallest = Math.max(this.tallest, p.scale); });
    for (const [geo, from, to] of [[spec.near, 0, spec.reach[0]], [spec.mid, spec.reach[0], spec.reach[1]]] as const) {
      const g = instanced(geo, Math.min(n, 1400)), m = new THREE.Mesh(g, this.mat), state = plantState(spec.height, spec.sway, spec.pace, spec.soft); m.name = `${spec.name} ${from ? 'mittel' : 'nah'}`; m.frustumCulled = false; m.receiveShadow = true; m.castShadow = spec.shadow; m.userData.state = state; m.visible = false; this.group.add(m); this.stages.push({ mesh: m, geo: g, state, from, to, ids: [], all: [], near: null, pod: null, far: null });
    }
    this.setReach(1);
  }
  private key(x: number, z: number) { return Math.floor(x / CELL) * 100003 + Math.floor(z / CELL); }
  private write(i: number, p: Plant) {
    this.a.set([p.x, p.y, p.z, p.scale], i * 4); this.b.set([Math.cos(p.yaw), Math.sin(p.yaw), p.tall, (Math.sin(p.x * 12.9898 + p.z * 78.233) * 43758.5453) % 1], i * 4); if (this.b[i * 4 + 3] < 0) this.b[i * 4 + 3] += 1;
    for (let k = 0; k < 3; k++) this.c[i * 4 + k] = Math.max(0, Math.min(255, p.tone[k] * 127.5)); this.c[i * 4 + 3] = Math.max(0, Math.min(255, p.snow * 255));
  }
  /** takes away what stands where something else was built */
  clear(free: (x: number, z: number) => boolean) { this.plants.forEach((p, i) => { if (p.scale > 0 && free(p.x, p.z)) { p.scale = 0; this.a[i * 4 + 3] = 0; } }); this.last.x = 1e9; if (this.far) this.far.geo.attributes.iA.needsUpdate = true; }
  setReach(bias: number) {
    this.bias = bias; const [r0, r1, r2] = this.spec.reach.map(r => r * bias), b = (r: number) => [r * (1 - BAND), r] as const; this.reachOf = r1;
    if (this.stages[0]) { this.stages[0].state.window.set(-2, -1, ...b(r0)); this.stages[1].state.window.set(...b(r0), ...b(r1)); } if (this.far) this.far.window.set(...b(r1), ...b(r2)); this.last.x = 1e9;
  }

  /** the views for the distance; needs the renderer, once */
  bake(renderer: THREE.WebGPURenderer) {
    const { plants, spec } = this; if (!plants.length || this.far) return; const src = new THREE.Mesh(spec.near, bakeMaterial(this.leaves, spec.winter)), box = spec.near.boundingBox!, centre = box.getCenter(new THREE.Vector3()), pos = spec.near.attributes.position; let R = 0; for (let i = 0; i < pos.count; i++) R = Math.max(R, Math.hypot(pos.getX(i) - centre.x, pos.getZ(i) - centre.z)); R = R * 1.02 + 1e-4;
    const at = this.atlas = new ImpostorAtlas(src) as N, m = src.material as N, back = vec3(cameraViewMatrix.element(0).z, cameraViewMatrix.element(1).z, cameraViewMatrix.element(2).z); at.azimuths = 12; at.elevations = 3; at.maxElevation = 0.8; at.tileWidth = spec.texels; at.samples = 4;
    at.outputs = { raum: vec4(dot(positionWorld.sub(vec3(centre.x, centre.y, centre.z)), back).div(R).mul(0.5).add(0.5), m.userData.leaf, m.userData.ao, 1) }; at.bake(renderer); m.dispose();
    const n = plants.length, geo = instanced(card(), n); (geo.attributes.iA.array as Float32Array).set(this.a); (geo.attributes.iB.array as Float32Array).set(this.b); (geo.attributes.iC.array as Uint8Array).set(this.c); geo.instanceCount = n;
    const window = new THREE.Vector4(), mesh = new THREE.Mesh(geo, farMaterial(at, window, spec)); mesh.name = `${spec.name} fern`; mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.castShadow = spec.shadow; this.group.add(mesh); this.far = { mesh, geo, window }; this.setReach(this.bias);
  }

  /** what stands near the camera; called for every view before it is drawn */
  update(eye: THREE.Vector3) {
    if (!this.stages.length) return; const { last, plants } = this; if (this.far && this.dirty.size) { (this.far.geo.attributes.iC.array as Uint8Array).set(this.c); this.far.geo.attributes.iC.needsUpdate = true; }
    if (last.distanceToSquared(eye) < STEP * STEP && !this.dirty.size) return; last.copy(eye); this.dirty.clear();
    const R = this.reachOf + STEP * 2, found: number[] = []; for (let gx = Math.floor((eye.x - R) / CELL); gx <= Math.floor((eye.x + R) / CELL); gx++) for (let gz = Math.floor((eye.z - R) / CELL); gz <= Math.floor((eye.z + R) / CELL); gz++) { const l = this.grid.get(gx * 100003 + gz); if (l) for (const i of l) if (plants[i].scale > 0) found.push(i); }
    for (const s of this.stages) {
      const lo = Math.max(0, s.from * this.bias * (1 - BAND) - STEP * 1.5), hi = s.to * this.bias + STEP * 1.5, cap = s.geo.attributes.iA.count; s.all = [];
      for (const i of found) { if (s.all.length >= cap) break; const p = plants[i], d = Math.hypot(p.x - eye.x, p.y - eye.y, p.z - eye.z); if (d >= lo && d <= hi) s.all.push(i); }
    }
    this.spread(true);
  }
  /** Right before a view is drawn: a plant behind the camera or outside a shadow box is not drawn there. */
  sift(sight: Sight) {
    const split = sight.boxed; this.sight = sight; if (!this.stages.length) return;
    if (split && this.spec.shadow && !this.stages[0].near) {
      this.ball = this.reachOfBall();
      const twin = (s: Stage, layer: number): Part => { const geo = instanced(s === this.stages[0] ? this.spec.near : this.spec.mid, s.geo.attributes.iA.count), mesh = new THREE.Mesh(geo, this.mat); mesh.name = s.mesh.name; mesh.frustumCulled = false; mesh.castShadow = true; mesh.visible = false; mesh.layers.set(layer); mesh.userData.state = s.state; this.holder.add(mesh); return { mesh, geo, ids: [] }; };
      for (const s of this.stages) { s.near = twin(s, CAST_NEAR); s.pod = twin(s, CAST_POD); s.far = twin(s, CAST_FAR); } this.group.add(this.holder);
    }
    if (!this.spec.shadow && this.ball === 1) this.ball = this.reachOfBall();
    this.holder.visible = split; for (const s of this.stages) s.mesh.castShadow = this.spec.shadow && !split; this.spread(false);
  }
  private reachOfBall() { let r = 1; for (const g of [this.spec.near, this.spec.mid]) { if (!g.boundingSphere) g.computeBoundingSphere(); const b = g.boundingSphere!; r = Math.max(r, b.radius + b.center.length()); } return r + this.spec.sway + 1; }
  private spread(fresh: boolean) {
    const s = this.sight, q = this.plants, r = (i: number) => this.ball * q[i].scale * Math.max(1, q[i].tall);
    for (const g of this.stages) {
      this.fill(g, s?.boxed ? g.all.filter(i => s.sees(q[i].x, q[i].z, r(i))) : g.all, fresh); if (!s?.boxed || !g.near || !g.pod || !g.far) continue;
      this.fill(g.near, g.all.filter(i => s.throwsNear(q[i].x, q[i].y, q[i].z, r(i))), fresh); this.fill(g.pod, g.all.filter(i => s.throwsPod(q[i].x, q[i].y, q[i].z, r(i))), fresh); this.fill(g.far, g.all.filter(i => s.throwsFar(q[i].x, q[i].y, q[i].z, r(i))), fresh);
    }
  }
  private fill(part: Part, ids: number[], fresh: boolean) {
    const was = part.ids; if (!fresh && was.length === ids.length && ids.every((v, k) => v === was[k])) return; part.ids = ids; const { iA: A, iB: B, iC: C } = part.geo.attributes; let n = 0;
    for (const i of ids) { (A.array as Float32Array).set(this.a.subarray(i * 4, i * 4 + 4), n * 4); (B.array as Float32Array).set(this.b.subarray(i * 4, i * 4 + 4), n * 4); (C.array as Uint8Array).set(this.c.subarray(i * 4, i * 4 + 4), n * 4); n++; }
    part.geo.instanceCount = n; part.mesh.visible = n > 0; if (n) for (const t of [A, B, C] as THREE.InstancedBufferAttribute[]) { t.clearUpdateRanges(); t.addUpdateRange(0, n * 4); t.needsUpdate = true; }
  }
  /** plants with snow on them within `r` metres; `shed` takes a share of it down */
  around(x: number, z: number, r: number, visit: (p: Plant, i: number) => void) { for (let gx = Math.floor((x - r) / CELL); gx <= Math.floor((x + r) / CELL); gx++) for (let gz = Math.floor((z - r) / CELL); gz <= Math.floor((z + r) / CELL); gz++) for (const i of this.grid.get(gx * 100003 + gz) ?? []) { const p = this.plants[i]; if (p.scale > 0 && (p.x - x) ** 2 + (p.z - z) ** 2 < r * r) visit(p, i); } }
  shed(i: number, left: number) { const p = this.plants[i]; p.snow = Math.min(p.snow, left); this.c[i * 4 + 3] = p.snow * 255; this.dirty.add(i); }
  get triangles() { return this.stages.reduce((t, s) => t + (s.geo.index!.count / 3) * s.geo.instanceCount, 0) + (this.far ? this.far.geo.instanceCount * 2 : 0); }
  dispose() { this.spec.near.dispose(); this.spec.mid.dispose(); for (const s of this.stages) for (const p of [s, s.near, s.pod, s.far]) p?.geo.dispose(); if (this.far) { this.far.geo.dispose(); (this.far.mesh.material as THREE.Material).dispose(); } (this.atlas as N)?.dispose?.(); }
}

/** A card that turns to the eye and mixes the two views beside it, each shifted by the depth it holds: the crown keeps its volume. */
function farMaterial(at: N, window: THREE.Vector4, spec: StandSpec): LeafMaterial {
  const mat = new LeafMaterial(); mat.name = 'Pflanze fern'; mat.metalness = 0; mat.roughness = 0.88; mat.envMapIntensity = 0.75; mat.side = THREE.DoubleSide; mat.userData.world = true;
  const views = at.azimuths as number, heights = at.halfHeights as number[], rows = heights.length, rise = 0.8 / (rows - 1), half = at.halfWidth as number, c: THREE.Vector3 = at.center, turnStep = (2 * Math.PI) / views, hh: N = uniformArray(heights, 'float'), anchor: N = uniformArray(heights.map((_: number, i: number) => c.y * Math.cos(i * rise)), 'float'), win: N = uniform(window), centre = vec3(c.x, c.y, c.z);
  const A = attribute('iA', 'vec4'), B = attribute('iB', 'vec4'), C = attribute('iC', 'vec4'), V: N = varyingProperty('vec4', 'vFern'), F: N = varyingProperty('vec4', 'vFernT'), Y: N = varyingProperty('vec4', 'vFernY'), t: { [k: string]: THREE.Texture } = at.textures;
  mat.positionNode = Fn(() => {
    const dist = length(A.xyz.sub(WIND.eye)).toVar(), show = smoothstep(win.x, win.y, dist).mul(smoothstep(win.z, win.w, dist).oneMinus()).mul(step(0.001, A.w)).toVar(), world = A.xyz.toVar(); F.assign(vec4(C.rgb.mul(2), show)); Y.assign(vec4(B.x, B.y, C.a, smoothstep(win.x, win.y, dist)));
    If(show.greaterThan(0), () => {
      const scale = vec3(A.w, A.w.mul(B.z), A.w), local = (d: N): N => vec3(d.x.mul(B.x).sub(d.z.mul(B.y)), d.y, d.x.mul(B.y).add(d.z.mul(B.x))).div(scale), perspective = cameraProjectionMatrix.element(3).w.lessThan(0.5), sky = vec3(cameraViewMatrix.element(0).z, cameraViewMatrix.element(1).z, cameraViewMatrix.element(2).z);
      const eye = select(perspective, local(cameraPosition.sub(A.xyz)).sub(centre), local(sky)).toVar(), forward = normalize(eye).toVar(), flat = max(length(eye.xz), 1e-5).toVar(), right = vec3(eye.z, 0, eye.x.negate()).div(flat).toVar(), up = cross(forward, right).toVar();
      const turn = atan(eye.x, eye.z).div(turnStep).add(views).toVar(), row = round(clamp(atan(eye.y, flat).div(rise), 0, rows - 1)).toVar(), h = hh.element(int(row)), y = positionGeometry.y.mul(2).sub(1).mul(h), lift = anchor.element(int(row)).sub(c.y * 1).mul(0), p = centre.add(right.mul(positionGeometry.x.mul(half))).add(up.mul(y.add(lift))).toVar();
      V.assign(vec4(positionGeometry.x, positionGeometry.y, turn, row));
      // (seen by the eye the card stands half a crown in front of the stem, scaled so that it covers the same pixels: its foot would sink into the ground otherwise)
      const near = select(perspective, max(float(1).sub(float(half * 0.8).div(max(length(eye), 1e-4))), 0.5), float(1)); p.assign(select(perspective, centre.add(eye).add(p.sub(centre).sub(eye).mul(near)), p)); p.mulAssign(scale);
      world.addAssign(vec3(p.x.mul(B.x).add(p.z.mul(B.y)), p.y, p.z.mul(B.x).sub(p.x.mul(B.y))));
      const H = scale.y.mul(spec.height), k = clamp(p.y.div(H), 0, 1.2), lean = gustAt(A.xz).mul(spec.sway).mul(H).mul(k).mul(k), swing = sin(WIND.time.mul(spec.pace).add(B.w.mul(6.283))).mul(0.4).add(0.6); world.addAssign(vec3(WIND.dir.x, 0, WIND.dir.y).mul(lean.mul(swing)));
    });
    return world;
  })();
  const grid = vec2(views, rows), view = floor(V.z.add(1e-4)), part = fract(V.z.add(1e-4)), row = floor(V.w.add(0.5)), aspect = float(1).div(vec2(at.tileSize.x, at.tileSize.y)).mul(0.5), gx = dFdx(V.xy).mul(vec2(0.5, -1)).div(grid), gy = dFdy(V.xy).mul(vec2(0.5, -1)).div(grid);
  const where = (k: N, x: N): N => vec2(mod(view.add(k), views), row).add(clamp(vec2(x.mul(0.5).add(0.5), V.y.oneMinus()), aspect, float(1).sub(aspect))).div(grid), look = (name: string, k: N, x: N): N => texture(t[name], where(k, x)).grad(gx, gy);
  // A view was taken from up to 30° beside the eye. The look goes through its depth from the front to the back and stops at the first thing it meets:
  // one single reading would miss a stem, and two stems would stand there.
  const side = (k: number): { x: N; w: N } => { const d = part.sub(k).mul(turnStep), found = Fn(() => {
    const cd = cos(d).toVar(), sd = sin(d).toVar(), x = V.x.mul(cd).toVar(), open = float(1).toVar();
    Loop(5, ({ i }: { i: N }) => { const z = float(0.8).sub(float(i).mul(0.4)), at = V.x.mul(cd).add(z.mul(sd)), here = look('raum', float(k), at).x.mul(2).sub(1).toVar(); If(here.greaterThanEqual(z.mul(cd).sub(V.x.mul(sd))), () => { x.assign(V.x.mul(cd).add(clamp(here, z, z.add(0.4)).mul(sd))); open.assign(0); Break(); }); });
    void open; return x;
  })().toVar(); return { x: found, w: (k ? part : part.oneMinus()).mul(step(abs(found), 1)) }; };
  const a = side(0), b = side(1), ca = look('albedo', float(0), a.x).toVar(), cb = look('albedo', float(1), b.x).toVar(), wa = ca.a.mul(smoothstep(0.06, 0.94, a.w)).toVar(), wb = cb.a.mul(smoothstep(0.06, 0.94, b.w)).toVar(), sum = wa.add(wb).toVar(), blend = (p: N, q: N): N => p.mul(wa).add(q.mul(wb)).div(max(sum, 1e-3));
  const color = blend(ca, cb).rgb, n = blend(look('normal', float(0), a.x), look('normal', float(1), b.x)).xyz.mul(2).sub(1), info = blend(look('raum', float(0), a.x), look('raum', float(1), b.x)), noise = pattern();
  const nw = normalize(vec3(n.x.mul(Y.x).add(n.z.mul(Y.y)), n.y, n.z.mul(Y.x).sub(n.x.mul(Y.y)))), body = sum.greaterThan(mix(float(0.3), float(0.56), noise));
  mat.maskNode = body.and(noise.greaterThanEqual(Y.w.oneMinus()).or(Y.w.greaterThan(0.999))).and(noise.lessThan(F.w).or(F.w.greaterThan(0.999))); mat.maskShadowNode = sum.greaterThan(0.4);
  mat.colorNode = vec4(color.mul(F.rgb).mul(info.z.mul(0.42).add(0.6)), 1); mat.normalNode = normalize(cameraViewMatrix.mul(vec4(nw, 0)).xyz); mat.aoNode = info.z; mat.leafNode = color.mul(F.rgb).mul(vec3(1.25, 1.15, 0.38)).mul(info.y).mul(spec.leaf * 0.8).mul(info.z); void smoothstep; void fract;
  return mat;
}
