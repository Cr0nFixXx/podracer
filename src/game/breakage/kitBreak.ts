// ===== Huts, masts, jetties and lanterns that fall into their own boards (step 2OH, 2027-01-01, Issue #39) =====
// What stands in land that can be flown is no wall: a fast pod goes through a hut on stilts. The pieces are the ones it was built of in Blender. Boards, posts and roof
// slats that hang together as triangles are found once per part, neighbours are bundled into some two dozen pieces, and those fly the way everything else breaks here
// (motion.ts). They share corners and material with the thing that stood there, so nothing has to be compiled in the middle of a race. When all pieces lie still they
// become one mesh again.
import * as THREE from 'three/webgpu';
import { kitPart } from '../kits';
import type { Solid } from '../openLand';
import type { Particles } from '../particles';
import type { Obstacle } from '../trackBuilder';
import type { TrackEvent } from '../../net/protocol';
import { Pile, ROW, type Body, type Road } from './motion';

/** ids of these things in the messages of an online race start here (below: obstacles, light things, rails) */
export const KIT_ID = 900000;
/** something of a course that breaks: what is drawn, which part of the kit it is, and its body (radius and middle in the frame of the part, at size 1) */
export interface Loose { mesh: THREE.Object3D; part: string; r: number; at?: readonly [number, number]; /** into how many pieces */ n: number; /** goes with it (the lanterns between two masts) */ line?: number; with?: THREE.Object3D }
interface Bit { geometry: THREE.BufferGeometry; body: Body; /** its corners */ own: Uint32Array }
interface Thing extends Loose { id: number; obstacle: Obstacle | null; home: { x: number; z: number; lat: number } | null; x: number; y: number; z: number; k: number; i: number; pile: Pile | null; bits: THREE.Mesh[]; rest: THREE.Mesh | null }

const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), V = new THREE.Vector3(), C = new THREE.Color(), UP = new THREE.Vector3(0, 1, 0), fine = (v: number, k: number) => Math.round(v * k) / k;

/** The pieces of a part: triangles that share a corner belong together, then the nearest are bundled. */
export function splitPart(pos: Float32Array, idx: ArrayLike<number>, most: number): number[][] {
  const n = pos.length / 3, seen = new Map<number, number>(), weld = new Int32Array(n), g = (v: number) => Math.round(v * 500) + 32768;
  for (let i = 0; i < n; i++) { const key = (g(pos[i * 3]) * 65536 + g(pos[i * 3 + 1])) * 65536 + g(pos[i * 3 + 2]); let v = seen.get(key); if (v === undefined) seen.set(key, v = seen.size); weld[i] = v; }
  const up = new Int32Array(seen.size).map((_, i) => i), root = (a: number) => { while (up[a] !== a) a = up[a] = up[up[a]]; return a; };
  for (let t = 0; t < idx.length; t += 3) { const a = root(weld[idx[t]]); up[root(weld[idx[t + 1]])] = a; up[root(weld[idx[t + 2]])] = root(a); }
  const parts = new Map<number, { t: number[]; c: number[] }>(); for (let t = 0; t < idx.length; t += 3) { const r = root(weld[idx[t]]); let p = parts.get(r); if (!p) parts.set(r, p = { t: [], c: [0, 0, 0] }); p.t.push(t); for (let q = 0; q < 3; q++) for (let a = 0; a < 3; a++) p.c[a] += pos[idx[t + q] * 3 + a]; }
  const list = [...parts.values()].sort((a, b) => b.t.length - a.t.length || a.t[0] - b.t[0]); for (const p of list) p.c = p.c.map(v => v / (p.t.length * 3)); if (!list.length) return [];
  // middles as far from each other as possible, every board goes to the nearest
  const seeds = [list[0]], far = list.map(p => dist(p.c, list[0].c)); while (seeds.length < Math.min(most, list.length)) { let b = 0; for (let i = 1; i < list.length; i++) if (far[i] > far[b]) b = i; if (far[b] < 1e-3) break; seeds.push(list[b]); list.forEach((p, i) => { far[i] = Math.min(far[i], dist(p.c, list[b].c)); }); }
  const out: number[][] = seeds.map(() => []); for (const p of list) { let b = 0, bd = 1e9; seeds.forEach((s, i) => { const d = dist(p.c, s.c); if (d < bd) { bd = d; b = i; } }); out[b].push(...p.t); } return out.filter(t => t.length);
}
const dist = (a: number[], b: number[]) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;

export class KitBreak {
  readonly group = new THREE.Group(); private readonly things: Thing[] = []; private readonly parts = new Map<string, Bit[]>(); private readonly cut = new Map<string, THREE.BufferAttribute>(); private readonly fresh: Thing[] = []; private now = 0;
  constructor(list: readonly Loose[], private readonly ground: Road, sampleAt: (x: number, z: number) => number) {
    this.group.name = 'Trümmer'; list.forEach((l, n) => { const m = l.mesh; this.things.push({ ...l, id: KIT_ID + n, obstacle: null, home: null, x: m.position.x, y: m.position.y, z: m.position.z, k: m.scale.x, i: sampleAt(m.position.x, m.position.z), pile: null, bits: [], rest: null }); });
  }
  /** what a pod meets */
  solids(): Solid[] {
    return this.things.map(t => { const [a, b] = t.at ?? [0, 0], w = t.mesh.rotation.y, c = Math.cos(w), s = Math.sin(w); return { x: t.x + (a * c + b * s) * t.k, y: this.level(t) - 1, z: t.z + (b * c - a * s) * t.k, r: t.r * t.k, breakable: true, is: o => { t.obstacle = o; t.home = { x: o.x, z: o.z, lat: o.lat }; } }; });
  }
  private level(t: Thing) { this.ground.at(t.x, t.z, t.i); return Math.max(t.y, this.ground.y); }
  private bitsOf(part: string, most: number): Bit[] {
    const key = `${part}/${most}`; let b = this.parts.get(key); if (b) return b; b = []; const K = kitPart(part); if (!K) return b;
    // (stilts and plinths reach eight metres into the ground: what flies ends where the ground was)
    const cut = Float32Array.from(K.pos); for (let i = 1; i < cut.length; i += 3) if (cut[i] < -0.4) cut[i] = -0.4; const at = new THREE.BufferAttribute(cut, 3); this.cut.set(part, at);
    for (const list of splitPart(K.pos, K.idx, most)) {
      const ix = new Uint32Array(list.length * 3), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], own = new Set<number>(); list.forEach((t, j) => { for (let q = 0; q < 3; q++) { const v = K.idx[t + q]; ix[j * 3 + q] = v; own.add(v); } });
      for (const v of own) for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], cut[v * 3 + a]); hi[a] = Math.max(hi[a], cut[v * 3 + a]); }
      const g = new THREE.BufferGeometry(), src = K.geometry; for (const name of Object.keys(src.attributes)) g.setAttribute(name, name === 'position' ? at : src.attributes[name]); g.setIndex(new THREE.BufferAttribute(K.pos.length / 3 > 65535 ? ix : new Uint16Array(ix), 1));
      const c = lo.map((v, a) => (v + hi[a]) / 2) as [number, number, number], h = lo.map((v, a) => Math.max(0.06, (hi[a] - v) / 2)) as [number, number, number], far = Math.hypot(...h); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(...c), far); g.boundingBox = new THREE.Box3(new THREE.Vector3(...lo), new THREE.Vector3(...hi));
      // (a post has no base to stand on, it falls over)
      const tall = h[1] > 1.5 * Math.max(h[0], h[2]), feet = tall ? [1, -1].flatMap(s => [0, s * h[1], 0, h[0], s * h[1] * 0.82, 0, -h[0], s * h[1] * 0.82, 0, 0, s * h[1] * 0.82, h[2], 0, s * h[1] * 0.82, -h[2]]) : undefined;
      b.push({ geometry: g, body: { c, h, m: Math.min(3.4, 0.7 + far * 0.42), feet }, own: Uint32Array.from(own) });
    }
    this.parts.set(key, b); return b;
  }

  /** a pod of this machine went through it */
  broke(o: Obstacle, vel: { x: number; y: number; z: number }, nx: number, nz: number, ms: number, self: number): TrackEvent | null {
    const t = this.things.find(q => q.obstacle === o); if (!t) return null; const e: TrackEvent = { k: 'brk', o: t.id, t: Math.round(ms), v: [fine(vel.x, 100), fine(vel.y, 100), fine(vel.z, 100)], n: [fine(nx, 1000), fine(nz, 1000)] }; this.take(e, self); return e;
  }
  /** an event of this machine or of another one */
  take(e: TrackEvent, by: number): void {
    if (e.k !== 'brk') return; const t = this.things[e.o - KIT_ID]; if (!t || t.pile) return; const o = t.obstacle; if (o && !o.broken) { o.broken = true; o.x = 1e9; o.z = 1e9; o.lat = 1e6; }
    const bits = this.bitsOf(t.part, t.n), mat = (t.mesh as THREE.Mesh).material; if (!bits.length) return; t.mesh.updateMatrix(); const q = t.mesh.quaternion;
    t.pile = new Pile(bits.map(b => b.body), { x: t.x, y: t.y, z: t.z, q: [q.x, q.y, q.z, q.w], scale: t.k }, t.id * 31 + 5, this.ground, t.i); t.pile.hit({ t: e.t, by, v: e.v, n: e.n });
    t.mesh.userData.down = true; t.mesh.visible = false; if (t.with) { t.with.userData.down = true; t.with.visible = false; }
    t.bits = bits.map(b => { const m = new THREE.Mesh(b.geometry, mat); m.name = `Trümmer ${t.part}`; m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; this.group.add(m); return m; }); this.pose(t, bits); this.fresh.push(t);
  }
  private place(t: Thing, b: Bit, k: number) { const s = t.pile!.s, o = k * ROW; M.compose(P.set(s[o], s[o + 1], s[o + 2]), Q.set(s[o + 6], s[o + 7], s[o + 8], s[o + 9]), S.setScalar(t.k)); return M.multiply(MOVE.makeTranslation(-b.body.c[0], -b.body.c[1], -b.body.c[2])); }
  private pose(t: Thing, bits: Bit[]) { t.bits.forEach((m, k) => { m.matrix.copy(this.place(t, bits[k], k)); m.matrixWorldNeedsUpdate = true; }); }
  step(ms: number): void {
    this.now = ms; for (const t of this.things) { if (!t.pile || t.rest) continue; const bits = this.bitsOf(t.part, t.n); if (t.pile.advance(ms)) this.pose(t, bits); if (!t.pile.awake && ms - t.pile.blow!.t > 900) this.settle(t, bits); }
  }
  /** everything lies still: one mesh instead of two dozen */
  private settle(t: Thing, bits: Bit[]) {
    const src = (t.mesh as THREE.Mesh).geometry, p = this.cut.get(t.part)!, n = src.attributes.normal, pos = new Float32Array(p.count * 3), nor = new Float32Array(p.count * 3);
    bits.forEach((b, k) => { const m = this.place(t, b, k); for (const v of b.own) { V.fromBufferAttribute(p, v).applyMatrix4(m); pos.set([V.x - t.x, V.y - t.y, V.z - t.z], v * 3); V.fromBufferAttribute(n, v).transformDirection(m); nor.set([V.x, V.y, V.z], v * 3); } });
    const g = new THREE.BufferGeometry(); for (const name of Object.keys(src.attributes)) if (name !== 'position' && name !== 'normal') g.setAttribute(name, src.attributes[name]); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(src.index); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, (t.mesh as THREE.Mesh).material); m.name = `Trümmer ${t.part}`; m.position.set(t.x, t.y, t.z); m.castShadow = m.receiveShadow = true; this.group.add(m); t.rest = m; for (const b of t.bits) b.removeFromParent(); t.bits = [];
  }
  /** dust and splinters where something has just burst */
  look(particles: Particles, eye: THREE.Vector3): void {
    for (const t of this.fresh.splice(0)) { const big = t.r * t.k; P.set(t.x, this.level(t) + Math.min(3.5, 0.6 + big * 0.5), t.z); if (P.distanceToSquared(eye) > 420 * 420) continue; const v = t.pile!.blow!.v; V.set(v[0], v[1], v[2]).multiplyScalar(0.3); C.set('#8d7a58');
      for (let k = 0, n = big > 3 ? 4 : 1; k < n; k++) { S.set(P.x + Math.cos(k * 1.7) * big * 0.5, P.y + k * 0.7, P.z + Math.sin(k * 1.7) * big * 0.5); particles.dust(S, V, C, big > 3 ? 14 : 6); } particles.sparks(P, UP, V, big > 3 ? 14 : 5); }
  }
  /** the next race: everything stands again */
  restart(): void {
    for (const t of this.things) { const o = t.obstacle; if (o && t.home) { o.broken = false; o.x = t.home.x; o.z = t.home.z; o.lat = t.home.lat; } if (!t.pile) continue; for (const b of t.bits) b.removeFromParent(); t.rest?.geometry.dispose(); t.rest?.removeFromParent(); t.bits = []; t.rest = null; t.pile = null; t.mesh.userData.down = false; if (t.with) t.with.userData.down = false; } this.fresh.length = 0;
  }
  /** for the checks: what is broken, and how much of it still moves */
  state() { return { all: this.things.length, broken: this.things.filter(t => t.pile).length, moving: this.things.reduce((a, t) => a + (t.pile?.awake ?? 0), 0), now: this.now }; }
  dispose(): void { for (const l of this.parts.values()) for (const b of l) b.geometry.dispose(); for (const t of this.things) t.rest?.geometry.dispose(); this.group.removeFromParent(); }
}
const MOVE = new THREE.Matrix4();
