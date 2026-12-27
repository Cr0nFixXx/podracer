// ===== What covers the ground: grass, herbs, moss, lichen (plan step 2F) =====
// Nothing is stored per plant. The land is divided into tiles, the processor only lists the tiles in view, and the card works out every
// plant from the number of its cell: place, size, colour, whether it grows at all. The same cell always gives the same plant.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import type { LeafAtlas } from './leafAtlas';
import { LeafMaterial, plantMaterial, plantState } from './material';
import { growTuft } from './plant';
import type { Cover } from './species';
import { gustAt, washAt, WIND } from './wind';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const {
  Fn, If, abs, atan, attribute, cameraViewMatrix, clamp, cos, dot, float, floor, fract, instanceIndex, int, ivec2, length, max, min, mix, normalize, positionGeometry, sin, smoothstep, step, textureLoad, uint, uniform, uniformArray,
  varyingProperty, vec2, vec3, vec4,
} = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

/** height, growth 0 … 1, wetness 0 … 1, dryness of the colour 0 … 1 */
export type GroundSample = (x: number, z: number, out: Float32Array) => void;

/** The land around the eye as a small table of numbers that moves with it: only the rows that come in are asked for. */
export class CoverWindow {
  readonly data: Float32Array; readonly texture: THREE.DataTexture; private i0 = 1e9; private j0 = 1e9; private readonly out = new Float32Array(4); asked = 0;
  constructor(readonly n: number, readonly cell: number, private readonly sample: GroundSample) { this.data = new Float32Array(n * n * 4); this.texture = new THREE.DataTexture(this.data as Float32Array<ArrayBuffer>, n, n, THREE.RGBAFormat, THREE.FloatType); this.texture.name = 'Bodenfenster'; this.texture.minFilter = this.texture.magFilter = THREE.NearestFilter; this.texture.needsUpdate = true; }
  private put(i: number, j: number) { const m = this.n - 1; this.sample(i * this.cell, j * this.cell, this.out); this.data.set(this.out, ((j & m) * this.n + (i & m)) * 4); this.asked++; }
  update(x: number, z: number) {
    const { n, cell } = this, i0 = Math.round(x / cell) - n / 2, j0 = Math.round(z / cell) - n / 2, di = i0 - this.i0, dj = j0 - this.j0; if (!di && !dj) return; this.asked = 0;
    if (Math.abs(di) >= n || Math.abs(dj) >= n) { for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) this.put(i0 + i, j0 + j); }
    else {
      const from = di > 0 ? this.i0 + n : i0, to = di > 0 ? i0 + n : this.i0; for (let i = from; i < to; i++) for (let j = j0; j < j0 + n; j++) this.put(i, j);
      const a = dj > 0 ? this.j0 + n : j0, b = dj > 0 ? j0 + n : this.j0, keep0 = Math.max(i0, this.i0), keep1 = Math.min(i0, this.i0) + n; for (let j = a; j < b; j++) for (let i = keep0; i < keep1; i++) this.put(i, j);
    }
    this.i0 = i0; this.j0 = j0; this.texture.needsUpdate = true;
  }
  /** the same reading the card does */
  read(x: number, z: number, out: Float32Array) { const { n, cell, data } = this, m = n - 1, u = x / cell, v = z / cell, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, q = (p: number, o: number, k: number) => data[((o & m) * n + (p & m)) * 4 + k]; for (let k = 0; k < 4; k++) out[k] = (q(i, j, k) * (1 - a) + q(i + 1, j, k) * a) * (1 - b) + (q(i, j + 1, k) * (1 - a) + q(i + 1, j + 1, k) * a) * b; return out; }
}

// ---- one hash for the card and for the tests: whole numbers, so both agree to the last bit
export function cellHash(x: number, z: number, salt: number) { let h = (Math.imul(x, 374761393) + Math.imul(z, 668265263) + Math.imul(salt, 1274126177)) >>> 0; h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; return (h ^ (h >>> 16)) >>> 0; }
const hashNode = (cell: N, salt: number): N => { const h = uint(cell.x).mul(uint(374761393)).add(uint(cell.y).mul(uint(668265263))).add(uint(Math.imul(salt, 1274126177) >>> 0)).toVar(); h.assign(h.bitXor(h.shiftRight(uint(13))).mul(uint(1274126177))); return h.bitXor(h.shiftRight(uint(16))); };
const two = (h: N): N => vec2(float(h.bitAnd(uint(65535))), float(h.shiftRight(uint(16)))).div(65535);

export interface Layer { name: string; /** m */ tile: number; /** plants along one side of a tile */ side: number; from: number; to: number; salt: number }
const TILES = 512;

/** the tiles of a layer in view, as numbers the shader reads */
class Field {
  readonly tiles = Array.from({ length: TILES }, () => new THREE.Vector4()); readonly node: N = uniformArray(this.tiles, 'vec4'); readonly ring: N; count = 0; private readonly seen = new THREE.Matrix4(); private readonly frustum = new THREE.Frustum(); private readonly box = new THREE.Box3(); private readonly m = new THREE.Matrix4(); private asked = -1;
  constructor(readonly layer: Layer, private readonly window: CoverWindow) { this.ring = uniform(new THREE.Vector4(layer.from > 0 ? layer.from * 0.84 : -2, layer.from > 0 ? layer.from : -1, layer.to * 0.8, layer.to)); }
  look(camera: THREE.Camera, eye: THREE.Vector3) {
    this.m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); if (this.m.equals(this.seen) && this.asked === this.window.asked) return; this.seen.copy(this.m); this.asked = this.window.asked; this.frustum.setFromProjectionMatrix(this.m, camera.coordinateSystem);
    const { tile, from, to } = this.layer, r = Math.ceil(to / tile), ti = Math.floor(eye.x / tile), tj = Math.floor(eye.z / tile), h = new Float32Array(4), near: [number, number, number][] = [];
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const x = (ti + i) * tile, z = (tj + j) * tile, dx = Math.max(x - eye.x, 0, eye.x - x - tile), dz = Math.max(z - eye.z, 0, eye.z - z - tile), d = Math.hypot(dx, dz); if (d > to || Math.hypot(Math.max(Math.abs(x - eye.x), Math.abs(x + tile - eye.x)), Math.max(Math.abs(z - eye.z), Math.abs(z + tile - eye.z))) < from * 0.84) continue; this.window.read(x + tile / 2, z + tile / 2, h); this.box.min.set(x - 0.6, h[0] - tile * 0.7 - 1, z - 0.6); this.box.max.set(x + tile + 0.6, h[0] + tile * 0.7 + 2.2, z + tile + 0.6); if (this.frustum.intersectsBox(this.box)) near.push([d, ti + i, tj + j]); }
    if (near.length > TILES) near.sort((a, b) => a[0] - b[0]); this.count = Math.min(TILES, near.length); for (let k = 0; k < this.count; k++) this.tiles[k].set(near[k][1], near[k][2], 0, 0);
  }
}

/** Where the plant of this instance stands: xz, its four throws of the dice, the ground under it and how large it is (0 = none). */
function place(field: Field, window: CoverWindow, share: N, steep = 1.15) {
  const { side, tile, salt } = field.layer, per = side * side, k = int(instanceIndex), t = field.node.element(k.div(int(per))), q = k.mod(int(per)), cell = ivec2(int(t.x), int(t.y)).mul(int(side)).add(ivec2(q.mod(int(side)), q.div(int(side)))).toVar();
  const a = two(hashNode(cell, salt)).toVar(), b = two(hashNode(cell, salt + 1)).toVar(), xz = vec2(cell).add(a).mul(tile / side).toVar(), m = window.n - 1, g = xz.div(window.cell).toVar(), i = floor(g).toVar(), f = g.sub(i).toVar();
  const at = (x: number, y: number): N => textureLoad(window.texture, ivec2(int(i.x).add(int(x)), int(i.y).add(int(y))).bitAnd(ivec2(int(m), int(m)))), g00 = at(0, 0).toVar(), g10 = at(1, 0).toVar(), g01 = at(0, 1).toVar(), g11 = at(1, 1).toVar(), G = mix(mix(g00, g10, f.x), mix(g01, g11, f.x), f.y).toVar();
  const grad = vec2(mix(g10.x.sub(g00.x), g11.x.sub(g01.x), f.y), mix(g01.x.sub(g00.x), g11.x.sub(g10.x), f.x)).div(window.cell).toVar(), dist = length(vec3(xz.x, G.x, xz.y).sub(WIND.eye)).toVar();
  // (between two heights of the table lies a cliff: what stood there would hang in the air)
  const size = step(b.x, G.y.mul(share)).mul(step(dot(grad, grad), steep * steep)).mul(smoothstep(field.ring.x, field.ring.y, dist)).mul(smoothstep(field.ring.z, field.ring.w, dist).oneMinus()).toVar();
  return { xz, a, b, G, grad, dist, size };
}

/** A tuft: `blades` of `segs` pieces. position = side, way up, number; blade = foot (x, z), direction, lean; form = height, width, hue.
 *  `bunch`: the blades of one plant, upright in the middle and falling outwards at the rim, instead of a piece of lawn */
function tuft(blades: number, segs: number, seed: number, bunch = false) {
  const p: number[] = [], b: number[] = [], f: number[] = [], idx: number[] = []; let s = seed; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let k = 0; k < blades; k++) { const a = k * 2.39996 + r(), d = Math.sqrt((k + 0.3) / blades), look = [Math.cos(a) * d, Math.sin(a) * d, a + (r() - 0.5) * (bunch ? 1.1 : 1.6), bunch ? (0.35 + r() * 0.75) * (0.25 + 1.35 * d) : 0.35 + r() * 1.1], form = [(0.55 + r() * 0.6) * (bunch ? 1.12 - 0.34 * d : 1), 0.7 + r() * 0.6, r()], v = p.length / 3; for (let j = 0; j <= segs; j++) for (const side of j === segs ? [0] : [-1, 1]) { p.push(side, j / segs, k); b.push(...look); f.push(...form); } for (let j = 0; j < segs; j++) { const q = v + j * 2; if (j === segs - 1) idx.push(q, q + 1, q + 2); else idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('blade', new THREE.BufferAttribute(new Float32Array(b), 4)); g.setAttribute('form', new THREE.BufferAttribute(new Float32Array(f), 3)); g.setIndex(idx); g.instanceCount = 0; return g;
}

const GN: N = varyingProperty('vec3', 'vGrasN'), GC: N = varyingProperty('vec4', 'vGrasC');
function grassMaterial(field: Field, window: CoverWindow, c: Cover, leaf: number, thick: number): LeafMaterial {
  const mat = new LeafMaterial(); mat.name = 'Gras'; mat.side = THREE.DoubleSide; mat.metalness = 0; mat.roughness = 0.78; mat.envMapIntensity = 0.7; mat.userData.world = true; const blade = attribute('blade', 'vec4'), form = attribute('form', 'vec3');
  mat.positionNode = Fn(() => {
    const o = place(field, window, float(1)), t = positionGeometry.y, out = vec3(o.xz.x, o.G.x, o.xz.y).toVar();
    If(o.size.greaterThan(0), () => {
      const H = mix(float(c.h[0]), float(c.h[1]), o.b.y.mul(o.b.y).mul(0.65).add(o.G.z.mul(0.35))).mul(form.x).mul(o.size).mul(o.G.y.mul(0.45).add(0.62)).toVar(), yaw = blade.z.add(o.a.x.mul(6.283)), d = vec2(cos(yaw), sin(yaw)).toVar(), across = vec2(d.y, d.x.negate());
      const foot = vec2(blade.x.mul(cos(o.a.y.mul(6.283))).sub(blade.y.mul(sin(o.a.y.mul(6.283)))), blade.x.mul(sin(o.a.y.mul(6.283))).add(blade.y.mul(cos(o.a.y.mul(6.283))))).mul(c.clump ? o.b.y.mul(1.1).add(0.55).mul(c.clump) : float(field.layer.tile / field.layer.side * 0.62)).toVar(), g = gustAt(o.xz).toVar(), wash = washAt(vec3(o.xz.x, o.G.x, o.xz.y)).toVar();
      const swing = sin(WIND.time.mul(3.1).add(o.a.x.mul(6.283)).add(blade.z)).mul(0.34).add(0.62), push = d.mul(blade.w.mul(c.lean)).add(WIND.dir.mul(g.mul(swing).mul(0.85))).add(wash.xy.mul(1.15)).toVar(), bow = clamp(length(push), 0, 1.35).toVar(), k = t.mul(t);
      const w = max(float(c.w * thick).mul(form.y), o.dist.mul(0.00085)).mul(float(1).sub(t.mul(t).mul(0.92))), xz = o.xz.add(foot).add(push.mul(H).mul(k).mul(0.72)).add(across.mul(positionGeometry.x).mul(w)), rise = H.mul(t).mul(float(1).sub(bow.mul(bow).mul(k).mul(0.34))).mul(float(1).sub(clamp(wash.z, 0, 1).mul(t).mul(0.6)));
      out.assign(vec3(xz.x, o.G.x.add(dot(o.grad, foot)).add(rise).sub(0.015), xz.y));
      GN.assign(normalize(vec3(o.grad.x.negate(), 1.15, o.grad.y.negate()).add(vec3(d.x, 0, d.y).mul(0.34)).add(vec3(across.x, 0, across.y).mul(positionGeometry.x.mul(0.45)))));
      const dry = clamp(o.G.w.mul(0.75).add(form.z.sub(0.5).mul(0.55)).add(o.b.y.sub(0.5).mul(0.3)), 0, 1), tip = mix(vec3(...c.tip), vec3(...c.dry), dry.mul(dry)).mul(form.z.mul(0.4).add(0.8)); GC.assign(vec4(mix(vec3(...c.foot), tip, smoothstep(0.02, 0.85, t)), t));
    });
    return out;
  })();
  mat.colorNode = vec4(GC.rgb, 1); mat.normalNode = normalize(cameraViewMatrix.mul(vec4(GN, 0)).xyz); mat.aoNode = GC.w.mul(0.62).add(0.38); mat.leafNode = GC.rgb.mul(vec3(1.5, 1.4, 0.6)).mul(GC.w).mul(leaf); return mat;
}

/** Moss as low cushions, lichen as crusts that grow outwards in rings: a round patch of ground. */
const PC: N = varyingProperty('vec4', 'vPolster'), PN: N = varyingProperty('vec3', 'vPolsterN'), PT: N = varyingProperty('vec4', 'vPolsterT');
function patchMaterial(field: Field, window: CoverWindow, colours: [readonly number[], readonly number[]], amount: number, moss: boolean): THREE.MeshStandardNodeMaterial {
  const mat = new THREE.MeshStandardNodeMaterial(); mat.name = moss ? 'Moos' : 'Flechte'; mat.metalness = 0; mat.roughness = moss ? 0.96 : 0.9; mat.envMapIntensity = 0.6; mat.userData.world = true;
  mat.positionNode = Fn(() => {
    const o = place(field, window, float(amount)), out = vec3(o.xz.x, o.G.x, o.xz.y).toVar();
    If(o.size.greaterThan(0), () => {
      const R = o.b.y.mul(o.b.y).mul(moss ? 0.3 : 0.5).add(moss ? 0.09 : 0.1).mul(o.size).toVar(), p = positionGeometry.xz.toVar(), r = length(p).toVar(), a = atan(p.y, p.x).toVar(), rim = float(1).add(sin(a.mul(3).add(o.a.x.mul(9))).mul(0.16)).add(sin(a.mul(5).add(o.a.y.mul(12))).mul(0.1)).toVar(), xz = p.mul(R).mul(rim).toVar();
      const lump = moss ? sin(xz.x.mul(21).add(o.a.x.mul(20))).mul(sin(xz.y.mul(19).add(o.a.y.mul(20)))).mul(0.12).add(1) : float(1), high = (moss ? max(float(1).sub(r.mul(r)), 0).pow(0.6).mul(R).mul(0.36).mul(lump).sub(0.02) : max(float(1).sub(r), 0).mul(0.02).add(0.006)).toVar();
      out.assign(vec3(o.xz.x.add(xz.x), o.G.x.add(dot(o.grad, xz)).add(high), o.xz.y.add(xz.y))); const slope = moss ? r.mul(r).mul(1.15) : float(0); PN.assign(normalize(vec3(p.x.mul(slope).sub(o.grad.x), 1, p.y.mul(slope).sub(o.grad.y)))); PC.assign(vec4(o.xz.add(xz), r, o.b.y)); PT.assign(vec4(o.a, R, o.G.z));
    });
    return out;
  })();
  const q = PC.xy, close = smoothstep(5, 16, length(vec3(q.x, WIND.eye.y, q.y).sub(WIND.eye))).oneMinus(), grain = sin(q.x.mul(61).add(sin(q.y.mul(47)).mul(2))).mul(sin(q.y.mul(57).add(sin(q.x.mul(43)).mul(2)))).mul(close), blot = sin(q.x.mul(17).add(sin(q.y.mul(13)).mul(1.7))).mul(0.5).add(0.5), rings = fract(PC.z.mul(3.2).add(PT.x.mul(3)).add(grain.mul(0.08))), k = clamp(blot.mul(0.55).add(PT.x.mul(0.45)).add(grain.mul(moss ? 0.12 : 0.16)), 0, 1);
  const base = mix(vec3(...colours[0]), vec3(...colours[1]), k); mat.colorNode = vec4(moss ? base.mul(PC.z.mul(PC.z).mul(-0.45).add(1.05)).mul(grain.mul(0.16).add(0.95)) : base.mul(smoothstep(0.1, 0.55, abs(rings.sub(0.5)).mul(2)).mul(0.3).add(0.78)), 1); mat.normalNode = normalize(cameraViewMatrix.mul(vec4(normalize(PN.add(vec3(grain, 0, blot.sub(0.5)).mul(moss ? 0.2 : 0.1))), 0)).xyz);
  if (!moss) mat.maskNode = PC.z.add(grain.mul(0.16)).add(blot.sub(0.5).mul(0.35)).lessThan(0.8); mat.aoNode = moss ? min(float(1), PC.z.oneMinus().mul(0.4).add(0.75)) : float(1); return mat;
}
const disc = (rings: number, n: number) => { const p: number[] = [0, 0, 0], idx: number[] = []; for (let j = 1; j <= rings; j++) for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2 + (j % 2) * (Math.PI / n), r = Math.pow(j / rings, 0.8); p.push(Math.cos(a) * r, 0, Math.sin(a) * r); } for (let k = 0; k < n; k++) idx.push(0, 1 + ((k + 1) % n), 1 + k); for (let j = 1; j < rings; j++) for (let k = 0; k < n; k++) { const a = 1 + (j - 1) * n + k, b = 1 + (j - 1) * n + ((k + 1) % n), c = a + n, d = b + n; idx.push(a, b, c, b, d, c); } const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.setIndex(idx); g.instanceCount = 0; return g; };

export class Meadow {
  readonly group = new THREE.Group(); private readonly parts: { mesh: THREE.Mesh; geo: THREE.InstancedBufferGeometry; field: Field; share: number }[] = []; private readonly eye = new THREE.Vector3();
  /** `detail` 0.3 … 1.6 as in the settings */
  constructor(readonly window: CoverWindow, private readonly cover: Cover, atlas: LeafAtlas, leaf: number, winter: boolean, detail: number) {
    this.group.name = 'Wiese'; const q = Math.min(1, Math.max(0.2, detail / 1.6)), far = 70 + 95 * q, dense = (n: number) => Math.max(5, Math.round(n * Math.sqrt(q)));
    // tufts along one side of a tile; the layers further out are thinner and draw wider blades
    const row = (tile: number, thin: number) => Math.max(4, Math.round(tile * Math.sqrt(cover.grass * q) * thin)), bunch = !!cover.clump;
    // (from „Hoch“ upwards the land far off fills up: a tuft out there is nine corners, and only the many make a slope look grown over)
    const rich = 1 + 0.5 * Math.max(0, (q - 0.625) / 0.375);
    const add = (layer: Layer, geo: THREE.InstancedBufferGeometry, make: (f: Field) => THREE.Material, share: number) => {
      const field = new Field(layer, window), mesh = new THREE.Mesh(geo, make(field)); mesh.name = `Wiese ${layer.name}`; mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.castShadow = false; this.group.add(mesh); this.parts.push({ mesh, geo, field, share });
      mesh.onBeforeRender = (_r, _s, camera) => { field.look(camera, this.eye); geo.instanceCount = field.count * layer.side * layer.side; };
      return mesh;
    };
    if (cover.grass > 0) {
      add({ name: 'Gras nah', tile: 5, side: row(5, 1), from: -1, to: 20 * (0.6 + 0.4 * q), salt: 11 }, tuft(bunch ? 19 : 7, 3, 5, bunch), f => grassMaterial(f, window, cover, leaf, 1), 1); const a = 20 * (0.6 + 0.4 * q), b = 58 * (0.6 + 0.4 * q);
      add({ name: 'Gras mittel', tile: 9, side: row(9, 0.85), from: a, to: b, salt: 23 }, tuft(bunch ? 11 : 5, 2, 9, bunch), f => grassMaterial(f, window, cover, leaf, 1.35), 1); add({ name: 'Gras fern', tile: 14, side: row(14, (bunch ? 0.72 : 0.61) * rich), from: b, to: far, salt: 37 }, tuft(bunch ? 5 : 3, 1, 13, bunch), f => grassMaterial(f, window, cover, leaf, 2.3), 1);
    }
    if (cover.herbs > 0) {
      const g0 = growTuft(atlas, { tile: cover.herb, leaves: 7, len: cover.herbSize, wide: 0.8, stand: 1.1, droop: 0.25, tint: [[0.85, 0.85, 0.85], [1.15, 1.15, 1.15]], flutter: 0.5, round: 0.6 }, 77, false), geo = new THREE.InstancedBufferGeometry(); geo.setIndex(g0.index); for (const k of Object.keys(g0.attributes)) geo.setAttribute(k, g0.attributes[k]); geo.instanceCount = 0;
      add({ name: 'Kräuter', tile: 8, side: dense(9), from: -1, to: 62 * (0.6 + 0.4 * q), salt: 51 }, geo, f => plantMaterial(atlas, leaf, winter, () => { const o = place(f, window, float(Math.min(1, cover.herbs))), yaw = o.a.x.mul(6.283); return { A: vec4(o.xz.x, o.G.x.sub(0.01), o.xz.y, o.size.mul(o.b.y.mul(0.9).add(0.6))), B: vec4(cos(yaw), sin(yaw), float(1), o.a.y), C: vec4(vec3(...cover.herbTint).mul(o.b.y.mul(0.3).add(0.42)).mul(mix(vec3(1), vec3(1.25, 1.02, 0.6), o.G.w)), float(0)) }; }), cover.herbs).userData.state = plantState(cover.herbSize * 1.2, 0.12, 2.4, 0.5);
    }
    if (cover.moss > 0) add({ name: 'Moos', tile: 7, side: dense(9), from: -1, to: 46 * (0.6 + 0.4 * q), salt: 71 }, disc(4, 12), f => patchMaterial(f, window, cover.mossTint, cover.moss, true), cover.moss);
    if (cover.crust > 0) add({ name: 'Flechten', tile: 7, side: dense(8), from: -1, to: 55 * (0.6 + 0.4 * q), salt: 91 }, disc(3, 12), f => patchMaterial(f, window, cover.crustTint, cover.crust, false), cover.crust);
  }
  update(eye: THREE.Vector3) { this.eye.copy(eye); this.window.update(eye.x, eye.z); }
  /** How many plants stand in the picture of a camera, worked out as the card does it: one line per layer. */
  census(camera: THREE.Camera): Record<string, number> {
    const out: Record<string, number> = {}, g = new Float32Array(4), p = new THREE.Vector3(), m = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    for (const { field, share } of this.parts) { field.look(camera, this.eye); const { side, tile, salt, from, to, name } = field.layer; let n = 0; for (let k = 0; k < field.count; k++) for (let i = 0; i < side * side; i++) { const cx = field.tiles[k].x * side + (i % side), cz = field.tiles[k].y * side + Math.floor(i / side), a = cellHash(cx, cz, salt), b = cellHash(cx, cz, salt + 1), x = (cx + (a & 65535) / 65535) * tile / side, z = (cz + (a >>> 16) / 65535) * tile / side; this.window.read(x, z, g); if ((b & 65535) / 65535 > g[1] * Math.min(1, share)) continue; const d = Math.hypot(x - this.eye.x, g[0] - this.eye.y, z - this.eye.z); if (d > to || d < from * 0.84) continue; p.set(x, g[0] + 0.2, z).applyMatrix4(m); if (Math.abs(p.x) <= 1 && Math.abs(p.y) <= 1 && p.z <= 1) n++; } out[name] = n; }
    void this.cover; return out;
  }
  dispose() { for (const p of this.parts) { p.geo.dispose(); (p.mesh.material as THREE.Material).dispose(); } this.window.texture.dispose(); }
}
