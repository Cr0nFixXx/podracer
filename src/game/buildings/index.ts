// ===== A start area in the world: near and far build, people, lights (plan step 2G) =====
import * as THREE from 'three/webgpu';
import { uniform } from 'three/tsl';
import { buildStart, LETTERS, person, type StartBuilt, type StartInput } from './start';
import { buildingSkin, clothSkin, crowdSkin } from './skin';
import { signAtlas } from './signs';

export { STARTLIGHT } from './skin';
/** clothing by world: what people wear against its weather */
export const COATS: Record<string, number[]> = {
  desert: [0xd9c39a, 0xb8824e, 0x8c4f38, 0xe8dcc0, 0x5f7f7a, 0x9a8564], ice: [0x8f3d30, 0xd8cdb6, 0x47597e, 0x6b4a36, 0x9aa3ad, 0xb06a3c], malastare: [0x7c7f48, 0xc2b574, 0x5a4a36, 0x9c5b34, 0x3f4636, 0xa8a27e], lava: [0x5a5450, 0xb35a28, 0x8a8078, 0x3c3836],
  jungle: [0xc48a3e, 0x3f7a62, 0xb1503c, 0xd8c794, 0x6d8a4a, 0x7a5a40], aquilaris: [0xe6e2d4, 0x3b8598, 0xd98c58, 0x7fa9a4, 0x35566a, 0xc9b88e], oovo: [0x6b7078, 0x4a4f58, 0xc79a34, 0x8b9098], crystal: [0xce6a34, 0xddd3bf, 0x52628a, 0x7a828c, 0x9c4636],
};
COATS.mesa = COATS.desert;
const NEAR = 260, PEOPLE = 380, CAST = 120;

/** One set of materials for everything that is built in a world. */
export interface BuildingSet { solid: THREE.Material; cloth: THREE.Material; /** the same skin seen from both sides, for parts that are open shells (`skinFor`) */ open?: THREE.Material; dispose: () => void }
export function buildingSet(theme: string): BuildingSet { const atlas = signAtlas(LETTERS[theme] ?? LETTERS.desert), solid = buildingSkin(theme, atlas), cloth = clothSkin(theme === 'crystal' ? 0.55 : 0); return { solid, cloth, dispose: () => { atlas.dispose(); solid.dispose(); cloth.dispose(); } }; }
/** Parts from Blender that are open somewhere: a cap of grass, teeth of an excavator, a hood. Found with tools/harness/rueckseiten.ts (2NZ, 2027-01-01): the racer passes
 *  them from the side they have no face on, and sees the sky through them. Both sides cost nothing here, every kind of part is a mesh of its own anyway. */
export const OPEN_PARTS: ReadonlySet<string> = new Set(['kreidegrat', 'kreidenadel', 'schalenhaus', 'schieferzahn', 'grubenzahn', 'schaufelrad', 'krantor', 'Schmelzrinne', 'Rührwerk', 'Hebewerk']);
export const skinFor = (skins: Pick<BuildingSet, 'solid' | 'open'>, part: string): THREE.Material => (OPEN_PARTS.has(part) ? skins.open ?? skins.solid : skins.solid);
/** how finely the pieces along the road are built, by the geometry setting */
export const pieceQuality = (geometry: number) => (geometry >= 3 ? 0.85 : geometry >= 2 ? 0.62 : 0.4);

export function dice(seed: number) { let a = seed | 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
/** Ground a start area takes beside the road, in its own frame: nothing else may stand there. */
export const START_ROOM = { side: 47, back: 82, ahead: 46 };

export interface StartPlace { theme: string; /** see StartInput */ front?: number; /** a stand from the kit, one on each side of the grid */ rang?: { geometry: THREE.BufferGeometry; material: THREE.Material } | null; /** the materials of the world; without them the area makes its own */ skins?: BuildingSet; hw: number; x: number; y: number; z: number; yaw: number; heightAt: (x: number, z: number) => number; finish: boolean; seed: number; /** geometry setting 1 … 3 */ geometry: number; /** 0 … 1.6 */ detail: number }

export class StartArea {
  readonly group = new THREE.Group(); readonly trees: StartBuilt['trees']; readonly triangles: number; private readonly near: THREE.Object3D[] = []; private readonly far: THREE.Object3D[] = []; private readonly people: THREE.InstancedMesh[] = []; private readonly rubbish: { dispose: () => void }[] = []; private readonly at = new THREE.Vector3();
  /** 0 calm … 1 a pod is passing: the stands jump in a wave (plan step 2J) */ readonly cheer = uniform(0); private last = -1;
  constructor(o: StartPlace) {
    this.o = o;
    const c = Math.cos(o.yaw), n = Math.sin(o.yaw), drop: StartInput['drop'] = (x, z) => Math.max(-44, o.heightAt(o.x + c * x + n * z, o.z - n * x + c * z) - o.y), keep = <T extends { dispose: () => void }>(d: T) => { this.rubbish.push(d); return d; };
    const g = this.group; g.name = o.finish ? 'Zielanlage' : 'Startanlage'; g.position.set(o.x, o.y, o.z); g.rotation.y = o.yaw; g.updateMatrixWorld(true); this.at.set(o.x, o.y, o.z);
    const { solid, cloth } = o.skins ?? keep(buildingSet(o.theme)), make = (q: number) => buildStart({ theme: o.theme, front: o.front, rang: !!o.rang, hw: o.hw, drop, finish: o.finish, dice: dice(o.seed), q });
    const put = (b: StartBuilt, list: THREE.Object3D[], name: string) => { for (const [geo, mat] of [[b.solid, solid], [b.cloth, cloth]] as const) if (geo) { const m = new THREE.Mesh(keep(geo), mat); m.name = name; m.castShadow = m.receiveShadow = true; g.add(m); list.push(m); } };
    // (geometry „Leicht“ sees the plain build at every distance: no hatches, bolts and tools)
    const a = make(o.geometry >= 3 ? 1 : o.geometry >= 2 ? 0.62 : 0.4); put(a, this.near, 'Startanlage nah'); if (o.geometry >= 2) put(make(0.4), this.far, 'Startanlage fern'); else this.far.push(...this.near); this.trees = a.trees; this.triangles = a.solid.index!.count / 3;
    if (o.rang) for (const sd of [-1, 1]) { const m = new THREE.Mesh(o.rang.geometry, o.rang.material); m.name = 'Rang'; m.position.set(sd * (o.hw + 26), 0, -40); m.rotation.y = sd * Math.PI / 2; m.castShadow = m.receiveShadow = true; g.add(m); this.near.push(m); if (this.far[0] !== this.near[0]) this.far.push(m); } // (see `stand` in start.ts: same frame)
    const r = dice(o.seed + 7), coats = COATS[o.theme] ?? COATS.desert, share = Math.min(1, 0.35 + o.detail * 0.5), col = new THREE.Color(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), s3 = new THREE.Vector3();
    if (a.seats.length) { const mat = keep(crowdSkin(this.cheer)); for (const stand of [true, false]) {
      const list = a.seats.filter(s => s.stand === stand && r() < share); if (!list.length) continue; const geo = keep(person(stand)), im = new THREE.InstancedMesh(geo, mat, list.length), coat = new Float32Array(list.length * 3);
      list.forEach((s, i) => { const k = 0.92 + r() * 0.16; im.setMatrixAt(i, m4.compose(p.set(s.x, s.y, s.z), q.setFromAxisAngle(up, s.yaw), s3.set(k, k * (0.95 + r() * 0.1), k))); col.setHex(coats[Math.floor(r() * coats.length)]).multiplyScalar(0.7 + r() * 0.5); coat.set([col.r, col.g, col.b], i * 3); });
      geo.setAttribute('coat', new THREE.InstancedBufferAttribute(coat, 3)); im.computeBoundingSphere(); im.name = stand ? 'Leute' : 'Zuschauer'; im.receiveShadow = true; g.add(im); this.people.push(im); keep(im);
    } }
    this.update(this.at);
  }
  private readonly o: StartPlace;
  private toWorld(x: number, z: number): [number, number] { const c = Math.cos(this.o.yaw), n = Math.sin(this.o.yaw); return [this.o.x + c * x + n * z, this.o.z - n * x + c * z]; }
  /** whether a circle at (x, z) touches the ground of the pits and stands */
  covers(x: number, z: number, r: number) { const { o } = this, c = Math.cos(o.yaw), n = Math.sin(o.yaw), dx = x - o.x, dz = z - o.z, lx = Math.abs(c * dx - n * dz), lz = n * dx + c * dz; return lx < o.hw + START_ROOM.side + r && lz > -START_ROOM.back - r && lz < START_ROOM.ahead + r; }
  /** trodden ground: no grass in the pits and under the stands */
  glades() { const out: { x: number; z: number; r: number }[] = []; for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) { const [x, z] = this.toWorld(s * (this.o.hw + 12.5), -34 + i * 14); out.push({ x, z, r: 9.5 }); } for (let i = 0; i < 4; i++) { const [x, z] = this.toWorld(s * (this.o.hw + 34), -67 + i * 18); out.push({ x, z, r: 13 }); } } return out; }
  /** the great trees of the jungle, for the plants module */
  planted() { return this.trees.map((t, i) => { const [x, z] = this.toWorld(t.x, t.z); return { id: t.id, x, y: this.o.y + t.y, z, yaw: i * 2.399, size: t.size }; }); }
  /** once per frame: how loud the stands are */
  react(t: number, pods?: { pos: THREE.Vector3; dead: number }[]) { const dt = this.last < 0 ? 0 : Math.min(0.1, Math.max(0, t - this.last)); this.last = t; let to = 0; if (pods) for (const p of pods) if (!(p.dead > 0)) to = Math.max(to, Math.min(1, (170 - p.pos.distanceTo(this.at)) / 70)); const c = this.cheer as { value: number }; c.value += (Math.max(0, to) - c.value) * Math.min(1, dt * (to > c.value ? 3 : 0.5)); }
  /** once per view: the build for the distance of the camera */
  update(eye?: THREE.Vector3) { if (!eye) return; const d = this.at.distanceTo(eye), near = d < NEAR; for (const m of this.near) m.visible = near; for (const m of this.far) m.visible = (this.far[0] === this.near[0] || !near) && d < 2600; for (const m of this.people) { m.visible = d < PEOPLE; m.castShadow = d < CAST; } }
  dispose() { this.group.removeFromParent(); for (const d of this.rubbish) d.dispose(); }
}
