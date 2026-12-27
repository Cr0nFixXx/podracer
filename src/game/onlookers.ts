// ===== People beside the road (plan step 2J) =====
// Small groups where people would stand: in front of the camps, and on the edge of higher ground with a view of the road. They shift from
// foot to foot, some carry a flag or a lantern; when a pod comes they throw up their arms and jump, and calm down when it is gone.
// Never on or near a road, never on a slope, never on the airless moon (unit.ts, "life: onlookers …"). Only the groups near the camera are
// drawn: the instances are filled anew when the choice changes, so that a track full of people costs no more than one stand.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import type { AmbSite } from './ambience';
import { COATS, dice } from './buildings';
import type { ThemeDef } from './data';
import type { StorySite } from './storySites';
import type { TerrainField } from './terrain';
import type { TrackData } from './trackBuilder';
import type { PodPos } from './wildlife';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { Fn, abs, attribute, clamp, cos, float, instanceIndex, length, max, mix, positionGeometry, positionLocal, sin, smoothstep, step, time, vec3, vec4 } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

export interface Person { x: number; y: number; z: number; yaw: number; size: number; coat: [number, number, number]; /** 0 nothing · 1 flag · 2 lantern */ holds: 0 | 1 | 2; cloth: [number, number, number] }
export interface Group { x: number; y: number; z: number; where: 'camp' | 'edge'; i: number; people: Person[] }

/** free ground to every road edge (m) · how far from it a group may stand · ground above the road that counts as an edge with a view (m) */
export const KEEP = 7.5, OUT: [number, number] = [9, 46], RISE: [number, number] = [2.2, 24];
/** Groups on a track, by the detail setting; the distance between two of them along the road (m). */
export const groupsWanted = (detail: number, N: number) => Math.round(Math.min(16, Math.max(6, (N / 3000) * 11)) * Math.min(1, 0.45 + detail * 0.55));
const APART = 190, NEAR = 430, SLOTS = 10, MOST = 12, HEAR = 130;
const FLAGS: Record<string, string[]> = { desert: ['#b4532d', '#e0b65c', '#356c70'], ice: ['#a53a2e', '#f0ead8', '#35557c'], malastare: ['#c9a227', '#5e6b2f', '#d8d2ba'], lava: ['#d2571e', '#2a2624', '#c9b79c'], jungle: ['#c8407a', '#2f8a5a', '#f0c94a'], aquilaris: ['#1f7f93', '#f3efe2', '#e07a4a'], crystal: ['#d86a2a', '#efe6d2', '#4a5c9a'] };
FLAGS.mesa = FLAGS.desert;
const lin = (hex: string | number, k = 1): [number, number, number] => { const c = new THREE.Color(hex); return [c.r * k, c.g * k, c.b * k]; };

/** Where people stand. The same track gives the same people. */
export function onlookerSpots(td: TrackData, theme: ThemeDef, field: Pick<TerrainField, 'heightAt' | 'edgeDist'> & { wet?: (x: number, z: number) => boolean }, camps: Pick<AmbSite, 'x' | 'z' | 'r' | 'i' | 'side' | 'kind' | 'path'>[], stories: Pick<StorySite, 'kind' | 'x' | 'z' | 'r' | 'i' | 'side'>[], sea: number, detail: number, seed: number, taken: { x: number; z: number; r: number }[] = []): Group[] {
  const out: Group[] = []; if (!COATS[theme.id] || theme.id === 'oovo') return out;
  const S = td.main.samples, N = S.length, roll = dice(seed), want = groupsWanted(detail, N), coats = COATS[theme.id], flags = FLAGS[theme.id] ?? FLAGS.desert;
  const near = (a: number, b: number) => { const d = Math.abs(a - b); return td.main.closed ? Math.min(d, N - d) : d; }, step = Math.hypot(S[1].x - S[0].x, S[1].z - S[0].z) || 2;
  const level = (x: number, z: number, y: number, r: number, most: number) => { for (let k = 0; k < 6; k++) { const a = k * 1.047, h = field.heightAt(x + Math.cos(a) * r, z + Math.sin(a) * r); if (Math.abs(h - y) > most) return false; } return true; };
  const open = (x: number, z: number, r: number) => !taken.some(t => (t.x - x) ** 2 + (t.z - z) ** 2 < (t.r + r) ** 2);
  /** a group of `n` round (x, z), all of them looking at sample `i` of the road */
  const stand = (x: number, z: number, i: number, where: Group['where'], n: number) => {
    const s = S[i], dx = s.x - x, dz = s.z - z, d = Math.hypot(dx, dz) || 1, fx = dx / d, fz = dz / d, people: Person[] = [];
    for (let k = 0; k < n * 4 && people.length < n; k++) { // (a loose line two deep, not a drill)
      const row = k % 3 === 2 ? 1 : 0, along = (roll() - 0.5) * (2.2 + n * 0.62), back = row * 1.25 + roll() * 0.7, px = x + fz * along - fx * back, pz = z - fx * along - fz * back, py = field.heightAt(px, pz);
      // (where the road runs above the land its bank comes down to it over some metres: nobody stands in that)
      if (field.edgeDist(px, pz) < (s.y - py > 0.8 ? 16 : KEEP) || field.wet?.(px, pz) || py < sea + 0.6 || !level(px, pz, py, 0.8, 0.55) || !open(px, pz, 0.3) || people.some(p => (p.x - px) ** 2 + (p.z - pz) ** 2 < 0.42)) continue;
      const t = roll(), holds = t < 0.2 ? 1 : t < 0.36 ? 2 : 0; people.push({ x: px, y: py, z: pz, yaw: Math.atan2(s.x - px, s.z - pz) + (roll() - 0.5) * 0.7, size: 0.9 + roll() * 0.2, coat: lin(coats[Math.floor(roll() * coats.length)], 0.75 + roll() * 0.45), holds, cloth: lin(flags[Math.floor(roll() * flags.length)]) });
    }
    if (people.length < 3) return false;
    // (at least one flag and one lantern in every group)
    for (const thing of [1, 2] as const) if (!people.some(p => p.holds === thing)) (people.find(p => !p.holds) ?? people.filter(p => p.holds !== thing)[1]).holds = thing;
    out.push({ x, y: field.heightAt(x, z), z, where, i, people }); return true;
  };
  const free = (i: number) => !out.some(g => near(g.i, i) * step < APART), size = () => 4 + Math.floor(roll() * (MOST - 4 + 1));
  // in front of the camps and the tents, on the side of the road
  for (const c of [...camps.filter(c => c.path === 0 && c.kind === 'camp'), ...stories.filter(q => q.kind === 'tents' || q.kind === 'capsule')]) {
    if (out.length >= want * 0.6) break; const i = ((c.i % N) + N) % N, s = S[i]; if (!free(i) || s.roof > 0 || s.gap) continue;
    const dx = s.x - c.x, dz = s.z - c.z, d = Math.hypot(dx, dz) || 1; for (const k of [0.82, 1.05, 0.6]) { const x = c.x + (dx / d) * c.r * k, z = c.z + (dz / d) * c.r * k; if (field.edgeDist(x, z) > KEEP + 1 && stand(x, z, i, 'camp', size())) break; }
  }
  // on higher ground beside the road, not behind a wall of rock that hides it
  for (let t = 0; t < 1400 && out.length < want; t++) {
    const i = Math.floor(roll() * N), s = S[i], side = roll() < 0.5 ? -1 : 1; if (!free(i) || s.roof > 0 || s.gap || s.zeroG || s.bridge || s.underpass || s.ramp > 0) continue;
    const d = OUT[0] + roll() * (OUT[1] - OUT[0]), lat = side * (s.hw + d), x = s.x + s.rx * lat, z = s.z + s.rz * lat, y = field.heightAt(x, z), up = y - s.y;
    if (field.edgeDist(x, z) < KEEP + 1.5 || field.wet?.(x, z) || y < sea + 1 || up < (t < 900 ? RISE[0] : -1.5) || up > RISE[1] || !level(x, z, y, 2.6, 1.1) || !open(x, z, 3.5)) continue;
    // (the line from their eyes to the middle of the road stays above the ground)
    let sees = true; for (let k = 1; k < 9 && sees; k++) { const f = k / 9, gx = x + (s.x - x) * f, gz = z + (s.z - z) * f; if (field.edgeDist(gx, gz) < 1) break; if (field.heightAt(gx, gz) > y + 1.7 + (s.y + 1.5 - y - 1.7) * f) sees = false; }
    if (sees) stand(x, z, i, 'edge', size());
  }
  return out;
}

const merged = (parts: { g: THREE.BufferGeometry; limb: number; skin: number }[]) => {
  const list = parts.map(({ g, limb, skin }) => { const f = g.index ? g.toNonIndexed() : g, n = f.attributes.position.count; f.setAttribute('part', new THREE.BufferAttribute(new Float32Array(n * 2).map((_, i) => (i % 2 ? skin : limb)), 2)); f.deleteAttribute('uv'); return f; });
  const n = list.reduce((a, f) => a + f.attributes.position.count, 0), o = new THREE.BufferGeometry();
  for (const [name, k] of [['position', 3], ['normal', 3], ['part', 2]] as const) { const a = new Float32Array(n * k); let at = 0; for (const f of list) { a.set(f.attributes[name].array as Float32Array, at); at += f.attributes[name].count * k; } o.setAttribute(name, new THREE.BufferAttribute(a, k)); }
  list.forEach(f => f.dispose()); return o;
};
/** One figure, 1.75 m: coat, hood, trousers, two arms that hinge at the shoulder. `part` = (limb: 0 body, 1 left arm, 2 right arm, 3 hat · 0 coat, 1 skin, 2 dark, 3 hair or hood). */
export function figure(): THREE.BufferGeometry {
  const T = (r0: number, r1: number, h: number, x: number, y: number, z: number, seg = 8, rx = 0, rz = 0) => new THREE.CylinderGeometry(r0, r1, h, seg).rotateX(rx).rotateZ(rz).translate(x, y, z), B = (r: number, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1) => new THREE.SphereGeometry(r, 10, 7).scale(sx, sy, sz).translate(x, y, z);
  return merged([
    ...[-1, 1].flatMap(s => [{ g: T(0.075, 0.065, 0.84, s * 0.1, 0.44, 0), limb: 0, skin: 2 }, { g: B(0.085, s * 0.1, 0.05, 0.05, 0.9, 0.6, 1.5), limb: 0, skin: 2 }]),
    { g: T(0.17, 0.235, 0.6, 0, 1.02, 0, 10), limb: 0, skin: 0 }, { g: B(0.2, 0, 1.33, 0, 1.12, 0.62, 0.74), limb: 0, skin: 0 }, { g: T(0.215, 0.215, 0.05, 0, 0.98, 0, 10), limb: 0, skin: 2 },
    { g: T(0.055, 0.065, 0.12, 0, 1.45, 0), limb: 0, skin: 1 }, { g: B(0.108, 0, 1.6, 0.015, 0.9, 1.12, 1), limb: 0, skin: 1 }, { g: B(0.119, 0, 1.632, -0.026, 1, 1, 0.98), limb: 0, skin: 3 }, { g: T(0.115, 0.27, 0.045, 0, 1.675, 0, 12), limb: 3, skin: 0 }, { g: T(0.095, 0.125, 0.11, 0, 1.74, 0, 12), limb: 3, skin: 0 },
    ...[-1, 1].flatMap(s => [{ g: T(0.05, 0.058, 0.32, s * 0.235, 1.2, 0, 7), limb: s < 0 ? 1 : 2, skin: 0 }, { g: T(0.042, 0.05, 0.3, s * 0.235, 0.92, 0.02, 7), limb: s < 0 ? 1 : 2, skin: 0 }, { g: B(0.05, s * 0.235, 0.75, 0.03), limb: s < 0 ? 1 : 2, skin: 1 }]),
  ]);
}

/** Moves a vertex of an instance by `to − from`, both in the figure's own frame. (three has put the instance in its place already when the
 *  material moves the vertex: `positionLocal` is a point of the world there, a turn round a shoulder would go round the middle of the map.)
 *  `way` = sine and cosine of the heading times the size. */
const moved = (to: N, from: N): N => { const w = attribute('way', 'vec2'), d = to.sub(from); return positionLocal.add(vec3(d.x.mul(w.y).add(d.z.mul(w.x)), d.y.mul(length(w)), d.z.mul(w.y).sub(d.x.mul(w.x)))); };

/** how high the arms go and how far they swing, from the mood of an instance (0 calm … 1 a pod is passing) */
const SHOULDER = 1.36;
export function figureSkin() {
  const mat = new THREE.MeshStandardNodeMaterial({ roughness: 0.88, metalness: 0 }); mat.name = 'Leute am Rand';
  const part = attribute('part', 'vec2'), who = attribute('who', 'vec4'), i = float(instanceIndex), own = positionGeometry, skin = mix(vec3(0.5, 0.31, 0.2), vec3(0.16, 0.085, 0.05), sin(i.mul(5.7)).mul(0.5).add(0.5));
  // (every third wears a hat, every fourth a hood of the coat's cloth, the others their hair)
  const kind = i.mul(0.618).fract(), hat = step(kind, 0.34), hood = step(0.76, kind), hair = mix(mix(vec3(0.035, 0.024, 0.018), vec3(0.17, 0.1, 0.045), sin(i.mul(3.3)).mul(0.5).add(0.5)), who.xyz.mul(0.85), hood);
  mat.colorNode = vec4(mix(mix(mix(who.xyz, skin, step(0.5, part.y)), vec3(0.03, 0.028, 0.027), step(1.5, part.y)), hair, step(2.5, part.y)), 1);
  mat.positionNode = Fn(() => {
    const mood = clamp(who.w, 0, 1), t = time.mul(mix(1.7, 7.5, mood)).add(i.mul(2.399)), arm = step(0.5, part.x).mul(step(part.x, 2.5)), brim = step(2.5, part.x), left = step(part.x, 1.5).mul(arm);
    // (arms: a turn round the shoulder. calm 0.1 rad, in the heat of it straight up, each in its own beat)
    const up = mood.mul(2.75).add(sin(t.add(left.mul(1.9))).mul(mix(0.07, 0.34, mood))).mul(arm), y = own.y.sub(SHOULDER), z = own.z, c = cos(up), s = sin(up);
    const p = vec3(own.x, mix(own.y, y.mul(c).add(z.mul(s)).add(SHOULDER), arm), mix(own.z, z.mul(c).sub(y.mul(s)), arm)).toVar();
    p.assign(mix(p, vec3(0, 1.6, 0), brim.mul(hat.oneMinus()))); // (a hat nobody wears is folded into the head)
    const hop = max(sin(t.mul(1.13)), 0).mul(mood).mul(0.26), lean = sin(time.mul(1.3).add(i.mul(1.7))).mul(0.022).mul(p.y);
    return moved(p.add(vec3(lean, hop.add(abs(sin(time.mul(2.1).add(i))).mul(0.012)), 0)), own);
  })();
  return mat;
}
/** a pole of 2.9 m with a cloth of 1.3 × 0.8 m that the wind and the bearer move */
export function flagSkin() {
  const mat = new THREE.MeshStandardNodeMaterial({ roughness: 0.82, metalness: 0, side: THREE.DoubleSide }); mat.name = 'Fahnen';
  const part = attribute('part', 'vec2'), who = attribute('who', 'vec4'), i = float(instanceIndex), stripe = step(0.62, part.y.fract());
  mat.colorNode = vec4(mix(vec3(0.05, 0.045, 0.04), mix(who.xyz, vec3(0.8, 0.76, 0.66), stripe.mul(0.85)), step(0.001, part.x)), 1); mat.emissiveNode = who.xyz.mul(0.05).mul(step(0.001, part.x));
  mat.positionNode = Fn(() => {
    const mood = clamp(who.w, 0, 1), t = time.mul(mix(3.1, 8, mood)).add(i.mul(1.9)), free = part.x, w = sin(t.add(free.mul(4.6))).mul(free).mul(0.16).add(sin(t.mul(2.1).add(free.mul(9))).mul(free).mul(0.05));
    const p = positionGeometry.add(vec3(0, free.mul(free).mul(-0.14).mul(mood.oneMinus().mul(0.8).add(0.2)), w)), tilt = sin(time.mul(mix(0.8, 3.4, mood)).add(i)).mul(mix(0.05, 0.42, mood));
    return moved(vec3(p.x.mul(cos(tilt)).sub(p.y.mul(sin(tilt))), p.x.mul(sin(tilt)).add(p.y.mul(cos(tilt))).add(mood.mul(0.45)), p.z), positionGeometry);
  })();
  return mat;
}
function flag() {
  const pole = new THREE.CylinderGeometry(0.016, 0.022, 2.9, 6).translate(0, 1.45, 0).toNonIndexed(), cloth = new THREE.PlaneGeometry(1.3, 0.8, 12, 3).translate(0.665, 2.46, 0).toNonIndexed();
  const join = (name: string, k: number, a: Float32Array, b: Float32Array) => { const v = new Float32Array(a.length + b.length); v.set(a); v.set(b, a.length); return [name, new THREE.BufferAttribute(v, k)] as const; }, o = new THREE.BufferGeometry(), P = cloth.attributes.position;
  for (const [n, a] of [join('position', 3, pole.attributes.position.array as Float32Array, P.array as Float32Array), join('normal', 3, pole.attributes.normal.array as Float32Array, cloth.attributes.normal.array as Float32Array), join('part', 2, new Float32Array(pole.attributes.position.count * 2), Float32Array.from({ length: P.count * 2 }, (_, i) => (i % 2 ? (P.getY(i >> 1) - 2.06) / 0.81 : Math.max(0.002, (P.getX(i >> 1) - 0.015) / 1.3))))]) o.setAttribute(n, a);
  pole.dispose(); cloth.dispose(); return o;
}
function lantern() {
  const g = [new THREE.CylinderGeometry(0.014, 0.014, 0.16, 5).translate(0, 0.84, 0.05), new THREE.CylinderGeometry(0.075, 0.09, 0.05, 8).translate(0, 0.75, 0.05), new THREE.CylinderGeometry(0.055, 0.055, 0.16, 8).translate(0, 0.645, 0.05), new THREE.CylinderGeometry(0.085, 0.07, 0.04, 8).translate(0, 0.545, 0.05)].map(x => x.toNonIndexed()), n = g.reduce((a, x) => a + x.attributes.position.count, 0), o = new THREE.BufferGeometry(), p = new Float32Array(n * 3), q = new Float32Array(n * 3), l = new Float32Array(n * 2); let at = 0;
  g.forEach((x, k) => { p.set(x.attributes.position.array as Float32Array, at * 3); q.set(x.attributes.normal.array as Float32Array, at * 3); for (let i = 0; i < x.attributes.position.count; i++) l[(at + i) * 2] = k === 2 ? 1 : 0; at += x.attributes.position.count; x.dispose(); });
  o.setAttribute('position', new THREE.BufferAttribute(p, 3)); o.setAttribute('normal', new THREE.BufferAttribute(q, 3)); o.setAttribute('part', new THREE.BufferAttribute(l, 2)); return o;
}
export function lanternSkin() {
  const mat = new THREE.MeshStandardNodeMaterial({ roughness: 0.5, metalness: 0.4 }); mat.name = 'Handlampen'; const lit = attribute('part', 'vec2').x, who = attribute('who', 'vec4'), i = float(instanceIndex);
  const flicker = sin(time.mul(9).add(i.mul(3.1))).mul(0.08).add(sin(time.mul(23).add(i)).mul(0.05)).add(1); mat.colorNode = vec4(mix(vec3(0.05), vec3(0.9, 0.6, 0.25), lit), 1); mat.emissiveNode = vec3(1, 0.52, 0.17).mul(lit).mul(flicker).mul(3.2);
  mat.positionNode = Fn(() => { const mood = clamp(who.w, 0, 1), up = mood.mul(1.1), s = sin(time.mul(mix(1.1, 6.5, mood)).add(i.mul(2.1))).mul(mix(0.03, 0.2, mood)); return moved(positionGeometry.add(vec3(s, up, smoothstep(0, 1, mood).mul(0.12))), positionGeometry); })();
  return mat;
}

export class Onlookers {
  readonly group = new THREE.Group(); readonly spots: Group[]; private readonly mood: Float32Array; private shown = ''; private frame = 0; private last = -1; private list: number[] = [];
  private readonly sets: { mesh: THREE.InstancedMesh; way: THREE.InstancedBufferAttribute; who: THREE.InstancedBufferAttribute; holds: 0 | 1 | 2; index: number[] }[] = [];
  constructor(spots: Group[], disp: { dispose: () => void }[]) {
    this.spots = spots; this.mood = new Float32Array(spots.length); this.group.name = 'Leute am Rand'; if (!spots.length) return;
    const set = (geo: THREE.BufferGeometry, mat: THREE.Material, n: number, holds: 0 | 1 | 2, name: string) => { const who = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), way = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2); who.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('who', who); geo.setAttribute('way', way); const mesh = new THREE.InstancedMesh(geo, mat, n); mesh.name = name; mesh.count = 0; mesh.frustumCulled = false; mesh.castShadow = holds !== 2; mesh.receiveShadow = true; this.group.add(mesh); this.sets.push({ mesh, way, who, holds, index: [] }); disp.push(geo, mat, mesh); };
    set(figure(), figureSkin(), SLOTS * MOST, 0, 'Leute am Rand'); set(flag(), flagSkin(), SLOTS * 6, 1, 'Fahnen'); set(lantern(), lanternSkin(), SLOTS * 6, 2, 'Handlampen');
  }
  /** once per frame: who is near enough to be drawn, and how excited they are */
  update(t: number, eye?: THREE.Vector3, pods?: PodPos[]) {
    if (!this.spots.length) return; const { spots, mood } = this, dt = this.last < 0 ? 0 : Math.min(0.1, Math.max(0, t - this.last)); let calm = true; this.last = t;
    spots.forEach((g, k) => { let hear = 0; if (pods) for (const p of pods) if (!(p.dead > 0)) { const d = Math.hypot(p.pos.x - g.x, p.pos.z - g.z); if (d < HEAR) hear = Math.max(hear, Math.min(1, (HEAR - d) / 55)); } const to = hear, was = mood[k]; mood[k] += (to - was) * Math.min(1, dt * (to > was ? 5 : 0.55)); if (mood[k] > 0.004 || was > 0.004) calm = false; });
    if (this.frame++ % 15 === 0 || !this.shown) {
      const eyes = [eye, pods?.[0]?.pos].filter((v): v is THREE.Vector3 => !!v), away = (g: Group) => (eyes.length ? Math.min(...eyes.map(e => Math.hypot(e.x - g.x, e.z - g.z))) : 0), list = spots.map((g, k) => ({ k, d: away(g) })).filter(q => q.d < NEAR).sort((a, b) => a.d - b.d).slice(0, SLOTS).map(q => q.k).sort((a, b) => a - b), key = list.join() || '-';
      if (key !== this.shown) { this.shown = key; this.list = list; this.fill(); }
    }
    if (!calm) this.moods();
  }
  private fill() {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), s = new THREE.Vector3();
    for (const set of this.sets) {
      let n = 0; set.index.length = 0; const most = set.mesh.instanceMatrix.count;
      for (const k of this.list) for (const w of this.spots[k].people) { if (n >= most || (set.holds && w.holds !== set.holds)) continue;
        // (flag and lantern in the right hand: beside and a little in front of the body)
        const c = Math.cos(w.yaw), t = Math.sin(w.yaw), dx = set.holds ? 0.27 : 0, dz = set.holds === 1 ? 0.12 : 0; q.setFromAxisAngle(up, w.yaw); set.mesh.setMatrixAt(n, m.compose(p.set(w.x + c * dx + t * dz, w.y - 0.03, w.z - t * dx + c * dz), q, s.setScalar(w.size)));
        const col = set.holds === 1 ? w.cloth : w.coat; set.who.setXYZW(n, col[0], col[1], col[2], this.mood[k]); set.way.setXY(n, t * w.size, c * w.size); set.index.push(k); n++; }
      set.mesh.count = n; set.mesh.visible = n > 0; set.mesh.instanceMatrix.needsUpdate = set.who.needsUpdate = set.way.needsUpdate = true;
    }
  }
  private moods() { for (const { who, index } of this.sets) { index.forEach((k, i) => who.setW(i, this.mood[k])); if (index.length) who.needsUpdate = true; } }
  /** how excited group `k` is, 0 … 1 (for the checks) */ excitement(k: number) { return this.mood[k]; }
}
