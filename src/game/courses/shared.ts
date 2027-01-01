// ===== What the courses share when they put up scenery of their own (plan steps 2KA to 2RB) =====
// Frames, broken rock, the drawn canyon wall, a crowd. Everything built with it is looks only and keeps off the road.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { COATS, dice, type BuildingSet } from '../buildings';
import { stuff } from '../buildings/kit';
import type { Seat } from '../buildings/parts';
import type { Piece } from '../buildings/pieces';
import { crowdSkin } from '../buildings/skin';
import { person } from '../buildings/start';
import type { Path, Sample, TrackData } from '../trackBuilder';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { abs, max, mix, oneMinus, pow, sin, smoothstep, time, uniform, uv, vec3, vec4 } = TSL;

export const PI = Math.PI, v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), h2 = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export const WOOD = stuff(0x6b4b33, 0.86, 2), WOOD2 = stuff(0x7d6047, 0.88, 2), CLAY = stuff(0xa98a68, 0.93, 6), PLASTER = stuff(0xc6ae8b, 0.92, 6), RUST = stuff(0x7d5540, 0.74, 0), TIN = stuff(0x95908a, 0.5, 1), OCHRE = stuff(0xb48d54, 0.62, 0), TEAL = stuff(0x5b7f79, 0.62, 0), CLOTH = stuff(0x9a7a58, 0.9, 3), JAR = stuff(0x9c6f50, 0.82, 2);

/** cross-section of something built of mud by hand: a square with round corners, never quite straight (`mod` of `Kit.turn`) */
export const loam = (seed: number, n = 7) => (th: number, a: number, r: number) => r * (Math.abs(Math.cos(th)) ** n + Math.abs(Math.sin(th)) ** n) ** (-1 / n) * (1 + 0.011 * Math.sin(a * 1.3 + seed) + 0.009 * Math.sin(3 * th + a * 0.7 + seed * 2));

/** An open fire: two crossed sheets, the tongue is drawn in the shader. `userData.seed` of the mesh sets its beat. */
export function flameSkin() {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }), u = uv(); m.name = 'Flamme';
  const seed = uniform(0).onObjectUpdate(({ object }: { object: THREE.Object3D }) => object?.userData.seed ?? 0), t = time.mul(3.1).add(seed), sway = sin(u.y.mul(4.6).sub(t.mul(1.6))).mul(0.22).add(sin(u.y.mul(10.4).sub(t.mul(2.7)).add(1.3)).mul(0.11)).mul(u.y);
  const half = pow(max(oneMinus(u.y), 1e-3), 0.72).mul(0.62).mul(sin(t.mul(2.2).add(u.y.mul(6.5))).mul(0.14).add(0.86)), d = abs(u.x.sub(0.5).mul(2).sub(sway)).div(max(half, 1e-3));
  const body = oneMinus(smoothstep(0.45, 1, d)).mul(smoothstep(0, 0.06, u.y)), core = oneMinus(smoothstep(0, 0.62, d)).mul(oneMinus(u.y)); m.colorNode = vec4(mix(vec3(1.5, 0.3, 0.035), vec3(1.9, 1.15, 0.34), core), body.mul(mix(0.45, 0.95, core))); return m;
}
export function flameGeometry(w: number, h: number) { const a = new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), b = a.clone().rotateY(PI / 2), g = mergeGeometries([a, b])!; a.dispose(); b.dispose(); return g; }

// ---------------------------------------------------------------- broken rock
/** One broken block. Flat faces and hard edges, not a pebble. */
export function block(r: number, seed: number) {
  const g0 = new THREE.IcosahedronGeometry(r, 1), g = g0.index ? g0.toNonIndexed() : g0, p = g.attributes.position as THREE.BufferAttribute, q = dice(seed), cut = Array.from({ length: 5 }, () => { const a = q() * PI * 2, b = q() * 2 - 1, c = Math.sqrt(1 - b * b); return [c * Math.cos(a), b, c * Math.sin(a), 0.52 + q() * 0.3]; }), sx = 0.8 + q() * 0.7, sy = 0.55 + q() * 0.4, sz = 0.8 + q() * 0.6;
  for (let i = 0; i < p.count; i++) { let x = p.getX(i) / r, y = p.getY(i) / r, z = p.getZ(i) / r; for (const [a, b, c, d] of cut) { const e = x * a + y * b + z * c - d; if (e > 0) { x -= a * e; y -= b * e; z -= c * e; } } p.setXYZ(i, x * r * sx, y * r * sy, z * r * sz); }
  g.computeVertexNormals(); const u = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) u.setXY(i, (p.getX(i) + p.getZ(i)) / 4.6, p.getY(i) / 4.6);
  const c = new Float32Array(p.count * 3).fill(0.86 + q() * 0.14); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
}
export interface Lump { x: number; y: number; z: number; r: number }
/** many blocks in one mesh, places relative to `at` */
export function heap(list: Lump[], seed: number, at: THREE.Vector3) {
  const parts = list.map((l, i) => { const g = block(l.r, seed + i * 17); g.applyMatrix4(new THREE.Matrix4().compose(v3(l.x - at.x, l.y - at.y, l.z - at.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(h2(i, 1) * 6, h2(i, 2) * 6, h2(i, 3) * 6)), v3(1, 1, 1))); return g; });
  const g = mergeGeometries(parts)!; parts.forEach(q => q.dispose()); return g;
}

// ---------------------------------------------------------------- places
/** metres beyond the road edge at which the drawn canyon wall stands `y` m above the road (`face`: pairs of metres and height, foot to rim) */
export function reach(face: Float32Array, y: number) { for (let k = 0; k + 3 < face.length; k += 2) if (y <= face[k + 3]) { const t = Math.max(0, (y - face[k + 1]) / Math.max(1e-3, face[k + 3] - face[k + 1])); return face[k] + (face[k + 2] - face[k]) * t; } return face[face.length - 2]; }
export type FaceOf = (s: Sample, side: number) => Float32Array | undefined;
/** The world keeps the wall in heights of the world; here they are metres above the road, banked as the road is. */
export const overRoad = (of: FaceOf): FaceOf => { const seen = new Map<Sample, Float32Array | undefined>(); return (s, side) => { if (!seen.has(s)) { const f = of(s, side), out = f && f.slice(); if (out) for (let k = 0; k < out.length; k += 2) out[k + 1] -= s.y + s.ramp - side * (s.hw + out[k]) * s.bank; seen.set(s, out); } return seen.get(s); }; };
export interface Place { x: number; z: number; r: number }
export interface Input { /** the material of the walls that are built in this world */ hull?: THREE.Material; /** is a point inside the caves of all other paths than this one? `m` shrinks (> 0) or grows (< 0) them */ inCave?: (path: Path, x: number, y: number, z: number, m: number) => boolean; /** the material of the land (`terrainMaterial`), for what lies against it */ land?: THREE.Material; td: TrackData; heightAt: (x: number, z: number) => number; /** metres to the nearest edge of a road */ edgeDist: (x: number, z: number) => number; /** the drawn canyon wall, see `reach` */ faceOf: FaceOf; skins: BuildingSet; /** masonry of the land, and the skin of carved rock */ stone: THREE.Material; carved: THREE.Material; /** rock under ground that brings its own light (rockParts.ts), by the name of its mesh */ caves?: (rock: string) => THREE.Material | undefined; sand: THREE.Color; /** cracked mud that thins out by the attribute `aFade`, where the course has a salt pan */ crust?: THREE.Material; /** loose rippled sand, thinned out the same way */ /** metres the wall of a cave is pushed out at sample `i` of its road, at the point (x, h) of the unit arc */ swell?: (i: number, x: number, h: number) => number; /** the corners a vault is drawn with, on the unit arc */ arc?: readonly [number, number][]; /** geometry setting 1 … 3 */ geometry: number; /** the next chain lights dust and sand */ dust: boolean; /** colour map of the road in the long cave (12 m a tile, world x and z), where the course lights it */ floor?: THREE.Texture }
export const LEFT = -1, RIGHT = 1;
export const beside = (s: Sample, lat: number, along = 0) => ({ x: s.x + s.rx * lat + s.tx * along, z: s.z + s.rz * lat + s.tz * along });
/** Metres from a point to the edge of the nearest road of any kind, bridges and tubes too (a tunnel counts with the rock round it), up to some 130 m. */
export function roadEdge(td: TrackData): (x: number, z: number) => number {
  const C = 64, cells = new Map<string, Sample[]>(); for (const p of td.paths) p.samples.forEach((s, i) => { if (s.gap || i % 3) return; const k = `${Math.floor(s.x / C)}/${Math.floor(s.z / C)}`, l = cells.get(k); if (l) l.push(s); else cells.set(k, [s]); });
  return (x, z) => { let best = 1e9; const a = Math.floor(x / C), b = Math.floor(z / C); for (let i = a - 2; i <= a + 2; i++) for (let j = b - 2; j <= b + 2; j++) for (const s of cells.get(`${i}/${j}`) ?? []) { const d = Math.hypot(s.x - x, s.z - z) - Math.max(s.hw, s.roof > 0 ? s.hw + 9 : 0); if (d < best) best = d; } return best; };
}
/** how far the wall at the arch and the channel reach before they would meet another road */
/** Metres from a point to the edge of the nearest BRIDGE (up to some 90 m, beyond that 1e9). `edgeDist` shapes the land and therefore only knows the
 *  roads that lie on it: a harbour crane stood in the middle of a bridge (2026-12-31). What ends below the deck (`top`, m) may stand under it. */
export function deckDist(td: TrackData): (x: number, z: number, top?: number) => number {
  const C = 64, cells = new Map<string, Sample[]>();
  for (const p of td.paths) p.samples.forEach((s, i) => { if (!s.bridge || s.gap || i % 3) return; const k = `${Math.floor(s.x / C)}/${Math.floor(s.z / C)}`, l = cells.get(k); if (l) l.push(s); else cells.set(k, [s]); });
  return (x, z, top = 1e9) => {
    let best = 1e9; const a = Math.floor(x / C), b = Math.floor(z / C);
    for (let i = a - 2; i <= a + 2; i++) for (let j = b - 2; j <= b + 2; j++) for (const s of cells.get(`${i}/${j}`) ?? []) { if (top < s.y + s.ramp - 4) continue; const d = Math.hypot(s.x - x, s.z - z) - s.hw; if (d < best) best = d; }
    return best;
  };
}
export function room(s: Sample, from: number, to: number, side: number, edgeDist: Input['edgeDist'], margin: number) { let l = from; for (let d = from; d <= to; d += 3) { const p = beside(s, side * d); if (edgeDist(p.x, p.z) < margin && d > from + 6) break; l = d; } return l; }


/** Group, frames and disposal of one course. */
export class CourseSet {
  readonly group = new THREE.Group(); readonly q: number; private readonly gone: { dispose(): void }[] = []; private readonly crowds: Crowd[] = [];
  constructor(protected readonly o: Input, name: string) { this.group.name = name; this.q = o.geometry >= 3 ? 0.85 : o.geometry >= 2 ? 0.62 : 0.4; }
  keep<T extends { dispose(): void }>(d: T) { this.gone.push(d); return d; }
  /** a group beside a sample: +z along the road, +x to its LEFT (lat = -x), y = 0 on the road */
  frame(s: Sample, lat = 0, along = 0, y = 0) { const g = new THREE.Group(), p = beside(s, lat, along); g.position.set(p.x, s.y + s.ramp + y, p.z); g.rotation.y = Math.atan2(s.tx, s.tz); this.group.add(g); return g; }
  solid(g: THREE.BufferGeometry, m: THREE.Material, to: THREE.Object3D, name: string) { const x = new THREE.Mesh(this.keep(g), m); x.castShadow = x.receiveShadow = true; x.name = name; to.add(x); return x; }
  put(p: Piece, to: THREE.Object3D, name: string) { const out = [this.solid(p.solid, this.o.skins.solid, to, name)]; if (p.cloth) out.push(this.solid(p.cloth, this.o.skins.cloth, to, name)); return out; }
  /** height of the land over the road at a point in the frame of a sample */
  land(s: Sample) { return (x: number, z: number) => { const p = beside(s, -x, z); return Math.max(-30, this.o.heightAt(p.x, p.z) - s.y - s.ramp); }; }
  /** how loud the wind howls at a place, 0 … 1 (only where a course has something for it to howl in) */
  howl(p: { x: number; z: number }): number { void p; return 0; }
  people(seats: Seat[], to: THREE.Object3D, share: number, seed: number) { const c = this.keep(new Crowd(seats, to, share, seed, this.o.td.def.theme)); this.crowds.push(c); return c; }
  update(t: number, eye?: THREE.Vector3, pods?: { pos: THREE.Vector3; dead: number }[]) { for (const c of this.crowds) c.update(t, eye, pods); }
  dispose() { for (const d of this.gone) d.dispose(); this.group.removeFromParent(); }
}

/** People on tiers: they jump when a pod passes, and are drawn only from near. */
export class Crowd {
  private readonly cheer = uniform(0); private readonly meshes: THREE.InstancedMesh[] = []; private readonly rubbish: { dispose(): void }[] = []; private readonly at = new THREE.Vector3(); private last = -1;
  constructor(seats: Seat[], to: THREE.Object3D, share: number, seed: number, theme: string) {
    const r = dice(seed), mat = crowdSkin(this.cheer), coats = COATS[theme] ?? COATS.desert, col = new THREE.Color(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = v3(0, 1, 0), p = v3(), k3 = v3(); this.rubbish.push(mat);
    for (const stand of [true, false]) {
      const list = seats.filter(s => s.stand === stand && r() < share); if (!list.length) continue; const geo = person(stand), im = new THREE.InstancedMesh(geo, mat, list.length), coat = new Float32Array(list.length * 3);
      list.forEach((s, i) => { const k = 0.92 + r() * 0.16; im.setMatrixAt(i, m4.compose(p.set(s.x, s.y, s.z), q.setFromAxisAngle(up, s.yaw), k3.set(k, k * (0.95 + r() * 0.1), k))); col.setHex(coats[Math.floor(r() * coats.length)]).multiplyScalar(0.7 + r() * 0.5); coat.set([col.r, col.g, col.b], i * 3); });
      geo.setAttribute('coat', new THREE.InstancedBufferAttribute(coat, 3)); im.computeBoundingSphere(); im.name = 'Zuschauer'; im.receiveShadow = true; to.add(im); this.meshes.push(im); this.rubbish.push(geo, im);
    }
    to.updateWorldMatrix(true, false); to.getWorldPosition(this.at);
  }
  update(t: number, eye?: THREE.Vector3, pods?: { pos: THREE.Vector3; dead: number }[]) {
    if (eye) { const d = this.at.distanceTo(eye); for (const m of this.meshes) { m.visible = d < 420; m.castShadow = d < 130; } }
    const dt = this.last < 0 ? 0 : Math.min(0.1, Math.max(0, t - this.last)), c = this.cheer as unknown as { value: number }; this.last = t; let to = 0; if (pods) for (const p of pods) if (!(p.dead > 0)) to = Math.max(to, Math.min(1, (190 - p.pos.distanceTo(this.at)) / 70)); c.value += (Math.max(0, to) - c.value) * Math.min(1, dt * (to > c.value ? 3 : 0.5));
  }
  dispose() { for (const d of this.rubbish) d.dispose(); for (const m of this.meshes) m.removeFromParent(); }
}
