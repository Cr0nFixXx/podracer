// ===== Oovo IV (plan step 2Q): a moon that keeps people =====
// One station, grown along the road: blocks of cells in honeycomb towers and terraces, and round each of them what keeps it alive or locked: air tanks,
// radiators, airlocks under bags of dust, docking arms, watch needles. Between the blocks lies what did not come back. All parts are our own
// (tools/blender/haft.py). Where they stand is worked out from the road alone, so that rocks, stories and craters keep clear of them.
import * as THREE from 'three/webgpu';
import { detentionLayout } from '../detention';
import { kitPart } from '../kits';
import type { Sample, TrackData } from '../trackBuilder';
import { MoonHalls } from './moonHall';
import { hallDist } from './moonPlan';
import { beside, CourseSet, h2, type Input, type Place } from './shared';

export const MOON = ['oovo', 'executioner'];
export const onMoon = (td: TrackData) => td.def.theme === 'oovo';
export interface Post extends Place { part: string; yaw: number; k: number; seed: number; /** m the ground under it may rise or fall */ step: number }

/** half the ground a part takes, metres (without the kit: the places are asked for before it is loaded), and how uneven that ground may be */
const TAKES: Record<string, [r: number, step: number]> = { wabenturm_a: [12, 7], wabenturm_b: [10, 7], wabenwand: [20, 6], schleuse: [11, 3.4], andockarm: [24, 6], kabelmast: [9, 6], erzgreifer: [14, 4.4], tankbund: [13, 3.2], solarfaecher: [11, 5], strahlerwand: [12, 4.4], bohrwurm: [10, 2.6], transporter: [15, 3], streugut: [10, 2.4], prallwand: [11, 3], parabol: [9, 6], wachnadel: [8, 6] };
/** the heart of a block and what stands round it. The Henker-Sprint is given up: there the wrecks lie between the towers */
const HEART = ['wabenturm_a', 'wabenwand', 'wabenturm_b', 'wabenturm_a', 'erzgreifer', 'wabenwand'];
const ROUND: Record<string, [string, number][]> = {
  oovo: [['schleuse', 1], ['tankbund', 0.9], ['wachnadel', 1.05], ['strahlerwand', 1], ['andockarm', 0.95], ['wabenturm_b', 0.85], ['prallwand', 1], ['parabol', 0.9], ['kabelmast', 1], ['solarfaecher', 0.95]],
  executioner: [['streugut', 1.1], ['transporter', 1], ['prallwand', 1], ['wachnadel', 1.05], ['schleuse', 1], ['bohrwurm', 1.1], ['wabenturm_b', 0.85], ['strahlerwand', 1], ['kabelmast', 1], ['tankbund', 0.9]],
};
const LONE: Record<string, [string, number][]> = {
  oovo: [['prallwand', 1.05], ['solarfaecher', 1.05], ['schleuse', 0.95], ['kabelmast', 1.05], ['bohrwurm', 1.1], ['parabol', 1], ['strahlerwand', 0.95], ['wachnadel', 1.1], ['erzgreifer', 0.95], ['andockarm', 0.9]],
  executioner: [['streugut', 1.2], ['bohrwurm', 1.15], ['prallwand', 1.05], ['transporter', 1.05], ['solarfaecher', 1], ['wachnadel', 1.1], ['streugut', 1.1], ['parabol', 1], ['schleuse', 0.95], ['kabelmast', 1]],
};

/** What is mirrored and how it is lit inside the station (render/room.ts): bare sheet metal and pale, tired lamps (a warm white until 2027-01-01: too friendly for a prison). With the pale blue of the other
 *  worlds and walls taken from a dark palette the deck of every tunnel was a black hole. */
export function stationRoom(): { wall: THREE.Color; floor: THREE.Color; lamp: Record<number, THREE.Color> } {
  const lamp = (k: number) => new THREE.Color('#c3cfcc').multiplyScalar(k * 0.72); return { wall: new THREE.Color('#94979b'), floor: new THREE.Color('#7f8387'), lamp: { 1: lamp(1.9), 2: lamp(1.5), 3: lamp(1.25), 4: lamp(1.9), 5: lamp(1.5), /* the halls: their roof hangs three times as high, and what hangs there is pale and tired */ 6: new THREE.Color('#aebfbf').multiplyScalar(4.6) } };
}

const known = new WeakMap<TrackData, Post[]>();
/** Every post of the station. The same every time. */
export function moonPosts(td: TrackData): Post[] {
  if (!onMoon(td)) return []; const had = known.get(td); if (had) return had;
  const S = td.main.samples, N = S.length, out: Post[] = [], id = td.def.id, W = (i: number): Sample => S[td.main.closed ? ((i % N) + N) % N : Math.max(0, Math.min(N - 1, i))];
  // metres to the edge of the nearest road of any kind, bridges and tubes too
  const C = 64, cells = new Map<string, Sample[]>(); for (const p of td.paths) p.samples.forEach((s, i) => { if (s.gap || i % 3) return; const k = `${Math.floor(s.x / C)}/${Math.floor(s.z / C)}`, l = cells.get(k); if (l) l.push(s); else cells.set(k, [s]); });
  const wall = hallDist(td), edge = (x: number, z: number) => { let best = wall(x, z); const a = Math.floor(x / C), b = Math.floor(z / C); for (let i = a - 2; i <= a + 2; i++) for (let j = b - 2; j <= b + 2; j++) for (const s of cells.get(`${i}/${j}`) ?? []) { const d = Math.hypot(s.x - x, s.z - z) - Math.max(s.hw, s.roof > 0 ? s.hw + 9 : 0); if (d < best) best = d; } return best; };
  const campus = detentionLayout(td), free = (x: number, z: number, r: number) => out.every(o => (o.x - x) ** 2 + (o.z - z) ** 2 > (o.r + r + 3) ** 2) && campus.every(b => (b.x - x) ** 2 + (b.z - z) ** 2 > (b.r + r) ** 2);
  const put = (part: string, k: number, x: number, z: number, yaw: number, seed: number, clear: number): Post | null => { const [r0, step] = TAKES[part], r = r0 * k; if (edge(x, z) < r + clear || !free(x, z, r)) return null; const p: Post = { part, x, z, r, yaw, k, seed, step }; out.push(p); return p; };
  const open = (s: Sample) => !s.gap && !s.underpass, face = (s: Sample, side: number) => Math.atan2(-side * s.rx, -side * s.rz);
  // blocks: every 210 to 300 m one, now on this side, now on that
  let n = 0; for (let i = 30; i < N - 30; i += 104 + Math.round(48 * h2(n, 3)), n++) {
    const s = W(i); if (!open(s)) continue; const first = h2(n, 7) > 0.5 ? 1 : -1; let home: Post | null = null;
    for (const side of [first, -first]) {
      if ((side > 0 ? s.hR : s.hL) > 14) continue;
      for (let off = 9; off < 90 && !home; off += 7) { const part = HEART[(n + (off > 50 ? 2 : 0)) % HEART.length], k = 1 + 0.18 * h2(n, 13), p = beside(s, side * (s.hw + off + TAKES[part][0] * k)); home = put(part, k, p.x, p.z, face(s, side) + (h2(n, 11) - 0.5) * 0.5, n * 17, 8); }
      if (!home) continue; const pick = Math.floor(h2(n, 19) * ROUND[id].length), more = 3 + Math.floor(3 * h2(n, 21));
      for (let q = 0; q < more; q++) { const [part, k] = ROUND[id][(pick + q * 3) % ROUND[id].length]; for (let t = 0; t < 16; t++) { const a = 2 * Math.PI * h2(n * 31 + q * 7, t + 23), d = home.r + TAKES[part][0] * k + 5 + 30 * h2(n * 13 + q, t + 29); if (put(part, k * (0.94 + 0.14 * h2(q, n + 5)), home.x + Math.cos(a) * d, home.z + Math.sin(a) * d, home.yaw + (h2(q + 3, n + 9) - 0.5) * 1.5, n * 17 + q + 1, 7)) break; } }
      break;
    }
  }
  // on their own, close to the road, wherever a driver would see nothing for 70 to 130 m
  for (let i = 18, m = 0; i < N - 18; i += 32 + Math.round(26 * h2(m, 41)), m++) {
    const s = W(i); if (!open(s)) continue; const side = h2(m, 43) > 0.5 ? 1 : -1, [part, k0] = LONE[id][m % LONE[id].length], k = k0 * (0.92 + 0.2 * h2(m, 53));
    for (const sd of [side, -side]) { let done = false; if ((sd > 0 ? s.hR : s.hL) > 10) continue; for (let off = 6; off < 48 && !done; off += 6) { const p = beside(s, sd * (s.hw + off + TAKES[part][0] * k)); done = !!put(part, k, p.x, p.z, face(s, sd) + (h2(m, 47) - 0.5) * 0.9, 900 + m, 5); } if (done) break; }
  }
  known.set(td, out); return out;
}
export const moonPlaces = (td: TrackData): Place[] => moonPosts(td).map(({ x, z, r }) => ({ x, z, r: r + 2 }));

/** how high a post stands: on the lowest ground under it, its foot reaches 3 to 6 m down. null: the ground is too steep */
export function footing(p: Post, heightAt: Input['heightAt']): number | null {
  let lo = 1e9, hi = -1e9; for (let a = 0; a < 8; a++) for (const k of [0.35, 0.7]) { const y = heightAt(p.x + p.r * k * Math.cos(a * 0.785), p.z + p.r * k * Math.sin(a * 0.785)); lo = Math.min(lo, y); hi = Math.max(hi, y); }
  const mid = heightAt(p.x, p.z); return Math.max(hi, mid) - lo > p.step ? null : Math.min(mid, lo + 0.45 * (Math.max(hi, mid) - lo)) - 0.12;
}

export class MoonStation extends CourseSet {
  readonly posts: (Post & { y: number })[] = []; private readonly far: { m: THREE.InstancedMesh | THREE.Mesh; x: number; z: number; view2: number }[] = [];
  private readonly halls: MoonHalls | null = null;
  constructor(o: Input) {
    super(o, 'Haftstation'); if (o.hull) { this.halls = this.keep(new MoonHalls(o, o.hull)); this.group.add(this.halls.group); }
    for (const p of moonPosts(o.td)) {
      const K = kitPart(p.part), y = K ? footing(p, o.heightAt) : null; if (!K || y === null) continue; this.posts.push({ ...p, y });
      const m = new THREE.Mesh(K.geometry, o.skins.solid); m.name = p.part; m.position.set(p.x, y, p.z); m.rotation.y = p.yaw; m.scale.setScalar(p.k); m.castShadow = m.receiveShadow = true; this.group.add(m);
      const high = K.size.y * p.k; this.far.push({ m, x: p.x, z: p.z, view2: (high > 26 ? 2600 : high > 12 ? 1500 : 800) ** 2 });
    }
    this.ropeway();
  }
  /** a cable from mast to mast where two of them see each other */
  private ropeway() {
    const masts = this.posts.filter(p => p.part === 'kabelmast'), line: THREE.Vector3[] = [], up = new THREE.Vector3(0, 1, 0);
    masts.forEach((a, i) => masts.forEach((b, j) => { if (j <= i || Math.hypot(a.x - b.x, a.z - b.z) > 260) return; const from = new THREE.Vector3(a.x, a.y + 26 * a.k, a.z), to = new THREE.Vector3(b.x, b.y + 26 * b.k, b.z), long = from.distanceTo(to); if (from.lerp(to, 0.5).y - long * 0.045 < Math.max(...[0.3, 0.5, 0.7].map(t => this.o.heightAt(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t))) + 15) return; line.push(new THREE.Vector3(a.x, a.y + 26 * a.k, a.z), to); }));
    for (let i = 0; i < line.length; i += 2) {
      const [a, b] = [line[i], line[i + 1]], long = a.distanceTo(b), pts = Array.from({ length: 13 }, (_, q) => { const t = q / 12; return a.clone().lerp(b, t).addScaledVector(up, -long * 0.18 * t * (1 - t)); });
      const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.11, 5), n = g.attributes.position.count; g.setAttribute('tint', new THREE.BufferAttribute(new Uint8Array(n * 4).map((_, q) => (q % 4 === 3 ? 150 : 74)), 4, true)); g.setAttribute('mask', new THREE.BufferAttribute(new Uint8Array(n * 4).map((_, q) => [0, 255, 0, 32][q % 4]), 4, true));
      const m = new THREE.Mesh(this.keep(g), this.o.skins.solid); m.name = 'Seilbahn'; m.castShadow = false; this.group.add(m);
    }
  }
  update(t: number, eye?: THREE.Vector3, pods?: { pos: THREE.Vector3; dead: number }[]) {
    super.update(t, eye, pods); this.halls?.update(t, eye, pods); if (!eye) return; for (const f of this.far) f.m.visible = (f.x - eye.x) ** 2 + (f.z - eye.z) ** 2 < f.view2;
  }
}
