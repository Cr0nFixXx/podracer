// ===== What stands at the edge of the roads (2026-12-29, round 8 of issue #33; Ando Prime 2026-12-30) =====
// The signs before a fork, the lamp masts at its mouth and the guard rail were those of the prison moon and stood on every course: a violet board, a
// bare pole, the rail of a motorway. The desert has its own now, one kind per course, modelled in Blender (tools/blender/wegrand.py): the fin of
// the wreck, an arrow of limestone and copper, a wind vane of sailcloth. Ando Prime (hochland.py) has a blind of copper blades and a vane of wind
// blades, slate walls with a heating pipe and strings the ice has grown on. Look only: the border the physics knows stays where it was.
import * as THREE from 'three';
import { bridgeKit } from './bridgework';
import { kitPart } from './kits';
import type { ChevronSpot, FloodSpot } from './prison';
import type { Path, Sample, TrackData } from './trackBuilder';

/** Height of the arrow above the foot of a sign and of a mast as they are drawn, length of one piece of the edge (m). */
export const ARROW = 9, MAST = 21, EDGE = 4;
const UP = new THREE.Vector3(0, 1, 0);

/** Has this course a wayside of its own? */
export const waysideKit = (td: TrackData): boolean => bridgeKit(td.def.id) && ['weiser', 'mast'].every(k => !!kitPart(`${k}_${td.def.id}`)) && !!kitPart(`rand_${td.def.id}_a`);

/** A sign stands across the road and points to the side its way leaves: it is drawn for the right and turned round for the left. Where the ground lies far
 *  below the road it stands on the arm under the road's edge (`arm` = height of that arm). */
export function signMatrix(b: ChevronSpot, s: Sample, arm: number | null): THREE.Matrix4 {
  const foot = arm ?? b.foot, k = arm === null ? Math.min(1.05, Math.max(0.8, (b.y - b.foot) / ARROW)) : 0.8, x = new THREE.Vector3(s.rx, 0, s.rz).multiplyScalar(b.dir).normalize();
  return new THREE.Matrix4().makeBasis(x, UP, x.clone().cross(UP)).scale(new THREE.Vector3(k, k, k)).setPosition(b.x, foot, b.z);
}
/** The head of a mast has to be where the lamps shine from (`f.top`). A mast grows by a third at most, below that it stands on a column (`plinth` = its height). */
export function mastMatrix(f: FloodSpot): { m: THREE.Matrix4; plinth: number } {
  const k = Math.min(1.35, f.top / MAST), plinth = Math.max(0, f.top - MAST * k), yaw = Math.atan2(f.ax - f.x, f.az - f.z);
  return { m: new THREE.Matrix4().makeRotationY(yaw).scale(new THREE.Vector3(k, k, k)).setPosition(f.x, f.y + plinth, f.z), plinth };
}

/** Pieces of the edge, one every 4 m where the old rail ran, in runs that can be culled. */
export class Edge {
  private runs: { a: THREE.Matrix4[]; b: THREE.Matrix4[] }[] = []; private n = 0; private last: Path | null = null; private cells = new Map<string, { p: Path; i: number }[]>();
  constructor(td: TrackData) { for (const p of td.paths) p.samples.forEach((s, i) => { const k = `${Math.floor(s.x / 48)},${Math.floor(s.z / 48)}`; let l = this.cells.get(k); if (!l) this.cells.set(k, (l = [])); l.push({ p, i }); }); }
  /** Does this point lie on another road (or on a far part of its own)? The border of the main road ran on across the mouth of an arm, 4 m into it. */
  private onRoad(v: THREE.Vector3, own: Path, at: number): boolean {
    const cx = Math.floor(v.x / 48), cz = Math.floor(v.z / 48);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const { p, i } of this.cells.get(`${cx + a},${cz + b}`) ?? []) {
      if (p === own && Math.abs(i - at) < 40) continue; const s = p.samples[i], x = v.x - s.x, z = v.z - s.z; if (Math.abs(x * s.tx + z * s.tz) > 1.6 || Math.abs(v.y - s.y - s.ramp) > 5) continue;
      const lat = x * s.rx + z * s.rz; if (Math.abs(lat) < Math.min(s.hw, lat > 0 ? s.wallR : s.wallL) + 0.4) return true;
    } return false;
  }
  /** `base` = height of the road at its edge, `lat` = where the border is (signed) */
  add(path: Path, i: number, side: number, lat: number, base: (s: Sample, lat: number) => number) {
    const S = path.samples, p = S[Math.max(0, i - 1)], q = S[Math.min(S.length - 1, i + 1)], s = S[i]; if (p === q) return;
    if (path !== this.last || this.n % 48 === 0) { this.runs.push({ a: [], b: [] }); this.last = path; }
    const out = side * 0.16, at = (c: Sample) => new THREE.Vector3(c.x + c.rx * (lat + out), base(c, side * c.hw) + 0.02, c.z + c.rz * (lat + out));
    const x = new THREE.Vector3(s.rx * side, 0, s.rz * side), z = at(q).sub(at(p)); if (z.x * s.tx + z.z * s.tz < 0.62 * Math.hypot(q.x - p.x, q.z - p.z)) return; /* (inside a kink the border runs back over itself: pieces lay across the mouth of the Kielsteg) */ z.normalize(); if (z.dot(x.clone().cross(UP)) < 0) z.negate();
    const y = z.clone().cross(x).normalize(), k = this.n++, wob = Math.sin(k * 2.7 + i) * 0.03, m = new THREE.Matrix4().makeBasis(x.applyAxisAngle(y, wob), y, z.applyAxisAngle(y, wob)).setPosition(at(s));
    if ([-1.9, 0, 1.9].some(q => this.onRoad(new THREE.Vector3(0.3, 0.4, q).applyMatrix4(m), path, i))) return;
    const run = this.runs[this.runs.length - 1]; (k % 5 === 2 ? run.b : run.a).push(m);
  }
  get count() { return this.n; }
  places(): THREE.Matrix4[] { return this.runs.flatMap(r => [...r.a, ...r.b]); }
  build(course: string, mat: THREE.Material, group: THREE.Group) {
    for (const r of this.runs) for (const [list, kind] of [[r.a, 'a'], [r.b, 'b']] as const) {
      const K = kitPart(`rand_${course}_${kind}`); if (!K || !list.length) continue; const m = new THREE.InstancedMesh(K.geometry, mat, list.length);
      list.forEach((t, i) => m.setMatrixAt(i, t)); m.name = 'Strassenrand'; m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); group.add(m);
    }
  }
}

/** Signs and masts at the forks. The lamps themselves, their beams and their light belong to prison.ts. */
export function addWayside(td: TrackData, spots: { floods: FloodSpot[]; boards: (ChevronSpot & { arm?: number })[] }, mat: THREE.Material, group: THREE.Group) {
  const stand = (part: string, m: THREE.Matrix4) => { const K = kitPart(part); if (!K) return; const o = new THREE.Mesh(K.geometry, mat); o.name = part.startsWith('weiser') ? 'Abzweigweiser' : 'Lichtmast'; o.applyMatrix4(m); o.castShadow = o.receiveShadow = true; group.add(o); };
  for (const b of spots.boards) stand(`weiser_${td.def.id}`, signMatrix(b, td.main.samples[b.i], b.arm ?? null));
  for (const f of spots.floods) stand(`mast_${td.def.id}`, mastMatrix(f).m);
}
