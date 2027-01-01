// ===== Ilum (plan steps 2RA and 2RB): a place of ice that expects no visitors =====
// Two peoples, and they never met. The first cut halls into the ice and left: plain pillars, high narrow slits, seams of crystal laid into the stone, a door
// without a handle. The second came last season to find out who they were: tents, a mast, a drill, sledges, a wall of snow blocks against the wind. Between
// them stands what the glacier pushes up by itself. All parts are our own (tools/blender/stille.py).
import * as THREE from 'three/webgpu';
import { kitPart } from '../kits';
import { glacierSkin } from '../render/glacier';
import { carve, seracRock } from '../rockField';
import { rockGeometryOf } from '../rockKit';
import type { TerrainField } from '../terrain';
import type { Sample, TrackData } from '../trackBuilder';
import { footing, type Post } from './moon';
import { beside, CourseSet, h2, roadEdge, type Input, type Place } from './shared';

export const onIlum = (td: TrackData) => td.def.theme === 'crystal';

/** half the ground a part takes, metres, and how uneven that ground may be */
const TAKES: Record<string, [r: number, step: number]> = { hallentor: [25, 12], schlitzwand: [16, 6], windpfeifen: [9.5, 5], wachpfeiler_a: [3, 4], wachpfeiler_b: [5, 4], zeltlager: [12, 3.2], kuppelzelt: [9.5, 3], lagermast: [8.6, 5], eisbohrer: [9.5, 3], firnmauer: [13, 4], lastschlitten: [6.5, 3], eisfrachter: [28, 12] };
/** where the halls stand and where the ship lies: share of the course, side */
const HALLS: Record<string, [number, 1 | -1][]> = { crystal: [[0.243, 1], [0.609, 1], [0.143, -1], [0.817, -1]], prism: [[0.353, -1], [0.681, 1], [0.071, 1], [0.142, -1], [0.852, -1]] }; // (places with level ground, found by asking the land: 2027-01-01)
const SHIP: Record<string, [number, 1 | -1]> = { crystal: [0.443, 1], prism: [0.937, 1] };
const CAMP: [part: string, k: number][] = [['lagermast', 1], ['kuppelzelt', 1], ['eisbohrer', 1], ['lastschlitten', 1], ['firnmauer', 1], ['lastschlitten', 0.95]];
/** what stands alone: on the sprint mostly things of the expedition, on the ring mostly stones */
const LONE: Record<string, [string, number][]> = {
  crystal: [['wachpfeiler_a', 1], ['lastschlitten', 1.05], ['lagermast', 1], ['wachpfeiler_b', 1.05], ['firnmauer', 1], ['wachpfeiler_a', 1.1], ['eisbohrer', 1], ['windpfeifen', 0.95]],
  prism: [['wachpfeiler_a', 1.1], ['schlitzwand', 0.95], ['lagermast', 1], ['wachpfeiler_b', 1.1], ['windpfeifen', 1], ['wachpfeiler_a', 1], ['lastschlitten', 1], ['schlitzwand', 0.85]],
};

const known = new WeakMap<TrackData, Post[]>();
/** The open ground between a thing and the road: from where (the road edge at `s`), and how far it widens along the road, metres. */
interface Yard { p: Post; s: Sample; side: number; wide: number }
const yards = new WeakMap<TrackData, Yard[]>();
/** Every thing people have put up here. The same every time. */
export function ilumPosts(td: TrackData): Post[] {
  if (!onIlum(td)) return []; const had = known.get(td); if (had) return had;
  const S = td.main.samples, N = S.length, out: Post[] = [], open0: Yard[] = [], id = td.def.id, W = (i: number): Sample => S[td.main.closed ? ((i % N) + N) % N : Math.max(0, Math.min(N - 1, i))], edge = roadEdge(td);
  const free = (x: number, z: number, r: number) => out.every(o => (o.x - x) ** 2 + (o.z - z) ** 2 > (o.r + r + 2.5) ** 2);
  const put = (part: string, k: number, x: number, z: number, yaw: number, seed: number, clear: number): Post | null => { const [r0, step] = TAKES[part], r = r0 * k; if (edge(x, z) < r + clear || !free(x, z, r)) return null; const p: Post = { part, x, z, r, yaw, k, seed, step }; out.push(p); return p; };
  const open = (s: Sample) => !s.gap && !s.underpass && !s.bridge && !(s.roof > 0), face = (s: Sample, side: number) => Math.atan2(-side * s.rx, -side * s.rz), walled = (s: Sample, side: number) => (side > 0 ? s.hR : s.hL) > 14;
  /** the first free spot near a share of the course, out from the road */
  const seat = (part: string, k: number, at: number, side: number, from: number, to: number, clear: number, seed: number): { p: Post; s: Sample; i: number } | null => {
    for (let d = 0; d < 130; d += 10) for (const sg of d ? [1, -1] : [1]) { const i = Math.round(at * N) + sg * d, s = W(i); if (!open(s)) continue; for (let off = from; off <= to; off += 8) { const q = beside(s, side * (s.hw + off + TAKES[part][0] * k)), p = put(part, k, q.x, q.z, face(s, side), seed, clear); if (p) return { p, s, i }; } }
    return null;
  };
  // the halls first, and the pillars that lead up to them along the road
  (HALLS[id] ?? []).forEach(([at, side], n) => {
    const hall = seat('hallentor', n ? 1.06 : 1.2, at, side, 20, 70, 14, 100 + n); if (!hall) return; open0.push({ p: hall.p, s: hall.s, side, wide: 84 });
    for (let q = -5; q <= 5; q++) for (const sd of [side, -side]) { const s = W(hall.i + q * 15); if (!open(s) || walled(s, sd) || (sd !== side && Math.abs(q) % 2)) continue; const broken = h2(q + 9, n * 7 + sd) < 0.3, p = beside(s, sd * (s.hw + 7.5)); put(broken ? 'wachpfeiler_b' : 'wachpfeiler_a', 0.94 + 0.12 * h2(q, n + 3), p.x, p.z, face(s, sd) + (broken ? h2(q, 5) * 2 : 0), 200 + n * 20 + q, 3.2); }
    for (const [part, along] of [['schlitzwand', 46], ['windpfeifen', -44]] as const) { const s = W(hall.i + along / 2); for (let off = 16; off < 80; off += 8) { const p = beside(s, side * (s.hw + off + TAKES[part][0])); if (put(part, 1, p.x, p.z, face(s, side) + (h2(n, along) - 0.5) * 0.5, 300 + n, 9)) break; } }
  });
  { const q = SHIP[id]; const ship = q && seat('eisfrachter', 1, q[0], q[1], 18, 90, 14, 90); if (ship) open0.push({ p: ship.p, s: ship.s, side: q[1], wide: 70 }); }
  // camps of the expedition, one every kilometre, where the ice leaves room
  for (let i = 90, n = 0; i < N - 60; i += 430 + Math.round(90 * h2(n, 3)), n++) {
    const side = h2(n, 7) > 0.5 ? 1 : -1; let home: Post | null = null;
    for (const sd of [side, -side]) { for (let d = 0; d < 110 && !home; d += 22) { const s = W(i + d); if (!open(s) || walled(s, sd) || s.lake) continue; for (let off = 9; off < 62 && !home; off += 7) { const p = beside(s, sd * (s.hw + off + TAKES.zeltlager[0])); home = put('zeltlager', 1, p.x, p.z, face(s, sd) + (h2(n, 11) - 0.5) * 0.9, n * 17, 7); if (home) open0.push({ p: home, s, side: sd, wide: 46 }); } } if (home) break; }
    if (!home) continue; const pick = Math.floor(h2(n, 19) * CAMP.length), more = 3 + Math.floor(3 * h2(n, 21));
    for (let q = 0; q < more; q++) { const [part, k] = CAMP[(pick + q) % CAMP.length]; for (let t = 0; t < 20; t++) { const a = 2 * Math.PI * h2(n * 31 + q * 7, t + 23), d = home.r + TAKES[part][0] * k + 2 + 22 * h2(n * 13 + q, t + 29); if (put(part, k, home.x + Math.cos(a) * d, home.z + Math.sin(a) * d, home.yaw + (h2(q + 3, n + 9) - 0.5) * 1.6, n * 17 + q + 1, 6)) break; } }
  }
  // on their own, wherever a driver would see nothing for 70 to 110 m
  for (let i = 24, m = 0; i < N - 20; i += 34 + Math.round(22 * h2(m, 41)), m++) {
    const s = W(i); if (!open(s) || s.lake) continue; const side = h2(m, 43) > 0.5 ? 1 : -1, [part, k0] = LONE[id][m % LONE[id].length], k = k0 * (0.94 + 0.14 * h2(m, 53));
    for (const sd of [side, -side]) { let done = false; if (walled(s, sd)) continue; for (let off = 5; off < 62 && !done; off += 6) { const p = beside(s, sd * (s.hw + off + TAKES[part][0] * k)); const q = put(part, k, p.x, p.z, face(s, sd) + (h2(m, 47) - 0.5) * 0.9, 900 + m, 4.2); done = !!q; if (q) open0.push({ p: q, s, side: sd, wide: 34 }); } if (done) break; }
  }
  yards.set(td, open0); known.set(td, out); return out;
}
const ease = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Snow settles level round whatever stands long enough in the wind: a terrace under every hall, camp and ship. Without it a third of them found no ground
 *  to stand on and was left out (2027-01-01). A slope steeper than a terrace can hide stays as it is, the edge of a road is never touched. */
export function ilumLand(td: TrackData, field: TerrainField): TerrainField {
  if (!onIlum(td)) return field;
  type Bed = { x: number; z: number; y: number; r0: number; r1: number }; type Lane = { x: number; z: number; y: number; dx: number; dz: number; l: number; end: number; from: number; to: number };
  const base = field.heightAt, cover = field.sampleCover, far = field.farAt, C = 48, cells = new Map<number, [Bed[], Lane[]]>(), key = (x: number, z: number) => Math.floor(x / C) * 65536 + Math.floor(z / C);
  const file = (x0: number, x1: number, z0: number, z1: number, put: (q: [Bed[], Lane[]]) => void) => { for (let i = Math.floor(x0 / C); i <= Math.floor(x1 / C); i++) for (let j = Math.floor(z0 / C); j <= Math.floor(z1 / C); j++) { const k = i * 65536 + j; let q = cells.get(k); if (!q) cells.set(k, q = [[], []]); put(q); } };
  const posts = ilumPosts(td), yard = new Map((yards.get(td) ?? []).map(q => [q.p, q]));
  for (const p of posts) {
    const h = [base(p.x, p.z)]; for (const k of [0.5, 0.95]) for (let a = 0; a < 8; a++) h.push(base(p.x + p.r * k * Math.cos(a * 0.785), p.z + p.r * k * Math.sin(a * 0.785))); h.sort((a, b) => a - b); const rise = h[16] - h[0]; if (rise > Math.max(9.5, p.r * 1.1)) continue;
    // (a thing that faces the road does not sit in a hollow: up to six metres of snow lift it)
    const q = yard.get(p), edge = q ? q.s.y - q.side * q.s.hw * q.s.bank : 0, y = q ? Math.max(h[8], Math.min(h[8] + 6, edge - 1.5)) : h[8], bed: Bed = { x: p.x, z: p.z, y, r0: p.r * 0.94 + 1.5, r1: p.r * 1.16 + 6 + Math.max(rise, Math.abs(y - h[8])) * 0.8 };
    file(p.x - bed.r1, p.x + bed.r1, p.z - bed.r1, p.z + bed.r1, c => c[0].push(bed));
    if (!q) continue; const bx = q.s.x + q.s.rx * q.side * (q.s.hw + 2), bz = q.s.z + q.s.rz * q.side * (q.s.hw + 2), l = Math.hypot(bx - p.x, bz - p.z), lane: Lane = { x: p.x, z: p.z, y, dx: (bx - p.x) / l, dz: (bz - p.z) / l, l, end: edge, from: p.r * 0.95, to: p.r * 0.95 + q.wide }, w = lane.to + 18;
    file(Math.min(p.x, bx) - w, Math.max(p.x, bx) + w, Math.min(p.z, bz) - w, Math.max(p.z, bz) + w, c => c[1].push(lane));
  }
  /** height, and how much of the old slope is left */
  const level = (x: number, z: number, h: number): [number, number] => {
    const c = cells.get(key(x, z)); if (!c) return [h, 1]; let left = 1, road = -1; const clear = () => (road < 0 ? (road = ease(0.8, 4.5, field.edgeDist(x, z))) : road);
    // the yard: whatever stands higher than the line from the road to the foot of the thing is gone
    for (const a of c[1]) { const px = x - a.x, pz = z - a.z, t = (px * a.dx + pz * a.dz) / a.l; if (t < -0.12 || t > 1.02) continue; const top = a.y + (a.end - a.y) * Math.max(0, t) + 0.9; if (h <= top) continue; const u = Math.abs(px * a.dz - pz * a.dx), half = a.from + (a.to - a.from) * Math.max(0, t); if (u > half + 16) continue; const k = (1 - ease(half, half + 16, u)) * ease(-0.12, 0.02, t) * clear(); h += (top - h) * k; left *= 1 - k * 0.8; }
    for (const b of c[0]) { const d = Math.hypot(x - b.x, z - b.z); if (d >= b.r1) continue; const k = (1 - ease(b.r0, b.r1, d)) * clear(); h += (b.y - h) * k; left *= 1 - k; }
    return [h, left];
  };
  field.heightAt = (x, z) => level(x, z, base(x, z))[0];
  field.sampleCover = (x, z, out) => { cover(x, z, out); const [h, k] = level(x, z, out.y); out.y = h; out.gx *= k; out.gz *= k; };
  field.farAt = (x, z) => { const h = far(x, z); return h === null ? null : level(x, z, h)[0]; };
  return field;
}
/** what stands here, and the yards before the halls and the ship: no wall of ice and no boulder in the line of sight */
export const ilumPlaces = (td: TrackData): Place[] => { const P = ilumPosts(td).map(({ x, z, r }) => ({ x, z, r: r + 1.5 })); for (const q of yards.get(td) ?? []) if (q.wide > 60) for (const a of [-0.9, -0.5, 0.5, 0.9]) { const out = Math.hypot(q.p.x - q.s.x, q.p.z - q.s.z) - q.s.hw, f = 0.5; P.push({ x: q.s.x + q.s.rx * q.side * (q.s.hw + out * f) + q.s.tx * a * q.wide, z: q.s.z + q.s.rz * q.side * (q.s.hw + out * f) + q.s.tz * a * q.wide, r: 12 }); } return P; };

interface Far { m: THREE.Object3D; x: number; z: number; view2: number }
export class IceSanctum extends CourseSet {
  readonly posts: (Post & { y: number })[] = []; private readonly far: Far[] = [];
  constructor(o: Input) {
    super(o, 'Eisheiligtum');
    for (const p of ilumPosts(o.td)) {
      const K = kitPart(p.part), y = K ? footing(p, o.heightAt) : null; if (!K || y === null) continue; this.posts.push({ ...p, y });
      const m = new THREE.Mesh(K.geometry, o.skins.solid); m.name = p.part; m.position.set(p.x, y, p.z); m.rotation.y = p.yaw; m.scale.setScalar(p.k); m.castShadow = m.receiveShadow = true; this.group.add(m);
      const high = K.size.y * p.k; this.far.push({ m, x: p.x, z: p.z, view2: (high > 24 ? 2400 : high > 12 ? 1300 : 750) ** 2 });
    }
    this.seracs(o);
  }
  /** What the glacier pushes up: towers of ice in groups of three to seven, where its edge breaks. */
  private seracs(o: Input) {
    const { td, heightAt } = o, S = td.main.samples, N = S.length, edge = roadEdge(td), taken: Place[] = ilumPlaces(td), skin = this.keep(glacierSkin()), cells = new Map<string, { form: number; m: THREE.Matrix4 }[]>(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(), at = new THREE.Vector3();
    for (let i = 20, n = 0; i < N - 10; i += 34 + Math.round(30 * h2(n, 61)), n++) {
      const s = S[i]; if (s.gap || s.bridge || s.roof > 0) continue; const side = h2(n, 67) > 0.5 ? 1 : -1, out = 12 + 58 * h2(n, 71) ** 1.4, more = 3 + Math.floor(5 * h2(n, 73));
      for (let k = 0; k < more; k++) {
        const size = (k ? 2.6 : 5.4) + (k ? 4.2 : 5.6) * h2(n * 7 + k, 79), a = 2 * Math.PI * h2(n * 11 + k, 83), d = k ? 5 + 13 * h2(n * 13 + k, 89) : 0, p = beside(s, side * (s.hw + out + 4) + Math.cos(a) * d, Math.sin(a) * d), r = size * 1.15;
        if (edge(p.x, p.z) < r + 4 || taken.some(t => (t.x - p.x) ** 2 + (t.z - p.z) ** 2 < (t.r + r) ** 2)) continue;
        let lo = 1e9, hi = -1e9; for (let b = 0; b < 6; b++) { const y = heightAt(p.x + r * 0.7 * Math.cos(b * 1.047), p.z + r * 0.7 * Math.sin(b * 1.047)); lo = Math.min(lo, y); hi = Math.max(hi, y); } if (hi - lo > size * 1.3) continue;
        const tall = 1 + 0.75 * h2(n * 5 + k, 97), key = `${Math.floor(p.x / 520)}/${Math.floor(p.z / 520)}`, m = new THREE.Matrix4().compose(at.set(p.x, lo - 0.12 * size, p.z), q.setFromEuler(e.set((h2(n + k, 101) - 0.5) * 0.24, a * 3, (h2(n + k, 103) - 0.5) * 0.24)), one.set(size, size * tall, size)), l = cells.get(key); taken.push({ x: p.x, z: p.z, r: r * 0.8 });
        const item = { form: Math.floor(h2(n * 3 + k, 107) * 2), m }; if (l) l.push(item); else cells.set(key, [item]);
      }
    }
    const forms = [3, 7].map((seed, v) => this.keep(rockGeometryOf(carve(seracRock(seed), 0.16), `serac${v}`)));
    for (const l of cells.values()) for (const f of [0, 1]) {
      const own = l.filter(t => t.form === f); if (!own.length) continue; const m = new THREE.InstancedMesh(forms[f], skin, own.length); own.forEach((t, k) => m.setMatrixAt(k, t.m)); m.name = 'Eisbruch'; m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); this.group.add(m);
      const c = m.boundingSphere!.center; this.far.push({ m, x: c.x, z: c.z, view2: 1900 ** 2 });
    }
  }
  update(t: number, eye?: THREE.Vector3, pods?: { pos: THREE.Vector3; dead: number }[]) {
    super.update(t, eye, pods); if (!eye) return; for (const f of this.far) f.m.visible = (f.x - eye.x) ** 2 + (f.z - eye.z) ** 2 < f.view2;
  }
}
