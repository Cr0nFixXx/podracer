// ===== What stands along the river of the Dschungelfluss-Sprint (step 2OA, 2026-12-29) =====
// Two green hedges and a brown road between them: that was the course. Now it follows a river through limestone, and people live on it. All shapes are our own,
// modelled in Blender (tools/blender/baroonda.py). Long ago the river people built round towers of cut stone with a gutter winding down them, the forest has taken
// them back; today they live on stilts beside them under roofs of shells, lift water with bucket wheels and let roots grow into gates and arches.
// Where everything stands on land follows from the track alone (`standsOf`), so that canyon, rocks and stories keep clear of it. What stands in the water asks the
// river (river.ts). Looks only: nothing here is known to the physics.
import type { Loose } from '../breakage/kitBreak';
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { vaultDepth } from '../iceVaults';
import { kitPart } from '../kits';
import { valueNoise } from '../landRim';
import type { CanyonPlan } from '../canyon';
import type { River, RiverRow } from '../river';
import { overStream } from '../riverRun';
import { TUNNEL_SHOULDER, tunnelProfile, type Sample, type TrackData } from '../trackBuilder';
import { isStory, storyFloor } from './ando';
import { beside, CourseSet, h2, heap, v3, type Input, type Lump, type Place } from './shared';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const { attribute, float, sin, time, vec3, vec4, vertexColor } = TSLmod as any;

/** the courses of the jungle world that have been made anew */
export const onBaroonda = (td: TrackData) => td.def.id === 'jungle';
/** the ring under the roof of the forest (step 2OB): a kit and a land of its own, courses/canopy.ts */
export const onRing = (td: TrackData) => td.def.id === 'canopy';
/** either of the two: gates, edges and marks of their own, nothing of steel, no advertising */
export const onForest = (td: TrackData) => onBaroonda(td) || onRing(td);

/** a thing of the kit at a place of the world */
export interface Home { part: string; x: number; y: number; z: number; yaw: number; k: number }
export interface Stand { /** the two masts of one line of lanterns carry the same number */ line?: number; part: string; i: number; side: 1 | -1; /** metres beyond the road edge */ out: number; x: number; z: number; yaw: number; k: number; /** ground it needs */ r: number; /** it stands on the bed of the swamp */ lake?: boolean }
const seen = new WeakMap<TrackData, Stand[]>();
/** the model's +x looks at the road */
const facing = (s: Sample, side: number) => Math.atan2(side * s.rz, -side * s.rx);

type Spot = readonly [at: number, side: 1 | -1, out: number, size: number];
const TOWERS: readonly Spot[] = [[0.034, 1, 62, 1], [0.226, 1, 58, 0.92], [0.348, -1, 60, 1], [0.492, -1, 60, 1.05], [0.592, -1, 58, 0.95], [0.718, -1, 72, 1.12], [0.8, 1, 60, 1], [0.873, -1, 60, 0.95], [0.915, 1, 62, 1.05], [0.972, -1, 80, 1.1]];
const GATES = [0.038, 0.08, 0.119, 0.195, 0.25, 0.354, 0.406, 0.432, 0.488, 0.532, 0.602, 0.632, 0.692, 0.735, 0.776, 0.812, 0.866, 0.906, 0.944];
const GUARDS = [0.044, 0.258, 0.312, 0.438, 0.742, 0.822];
const RUINS: readonly Spot[] = [[0.025, 1, 38, 1], [0.113, 1, 36, 0.95], [0.19, 1, 38, 1], [0.243, 1, 36, 1], [0.403, -1, 32, 0.9], [0.432, 1, 38, 1.05], [0.566, 1, 36, 1], [0.625, 1, 36, 1], [0.73, -1, 38, 0.95], [0.786, 1, 38, 1], [0.887, -1, 38, 1], [0.936, 1, 38, 1], [0.959, -1, 50, 1.1]];
const HOUSES: readonly Spot[] = [[0.022, 1, 26, 1], [0.03, 1, 28, 1.1], [0.117, 1, 24, 1], [0.122, 1, 40, 1.05], [0.199, 1, 24, 1], [0.232, 1, 24, 1.05], [0.237, 1, 42, 1], [0.254, 1, 24, 1], [0.352, -1, 25, 1], [0.409, -1, 23, 0.95], [0.437, 1, 25, 1], [0.487, -1, 25, 1.05], [0.497, -1, 30, 1], [0.561, 1, 25, 1], [0.571, 1, 40, 1.05], [0.584, -1, 25, 1], [0.599, -1, 27, 1.1], [0.606, -1, 44, 1], [0.617, 1, 24, 1], [0.633, 1, 26, 1.05], [0.711, -1, 32, 1.05], [0.724, -1, 34, 1], [0.737, -1, 30, 1.1], [0.774, 1, 24, 1], [0.793, 1, 26, 1.05], [0.807, 1, 28, 1], [0.862, -1, 25, 1], [0.88, -1, 27, 1.05], [0.894, -1, 28, 1], [0.905, 1, 26, 1.05], [0.924, 1, 27, 1], [0.93, 1, 46, 1.1], [0.947, 1, 28, 1], [0.964, -1, 36, 1.1], [0.968, -1, 58, 1]];
/** in the swamp a whole village stands in the water */
const LAKE_HOUSES: readonly Spot[] = [[0.1385, 1, 15, 1.1], [0.142, 1, 34, 1], [0.1445, -1, 17, 1.05], [0.149, -1, 36, 1.1], [0.152, 1, 16, 1], [0.1555, 1, 38, 1.1], [0.158, -1, 15, 1.1], [0.1625, -1, 33, 1], [0.166, 1, 17, 1.05], [0.169, -1, 18, 1], [0.1725, -1, 38, 1.1]];
/** (2OE) places that tell a story, where nothing stood: the boat yard of the river people, their old water clock */
const STORIES: readonly (readonly [string, number, 1 | -1, number])[] = [['bootswerft', 0.2275, 1, 1.1], ['bootswerft', 0.6304, 1, 1.08], ['bootswerft', 0.7192, -1, 1.08], ['wasseruhr', 0.6624, 1, 1.12], ['wasseruhr', 0.1265, 1, 1.12], ['wasseruhr', 0.9758, -1, 1.12]];
const LINES = [0.028, 0.05, 0.076, 0.115, 0.193, 0.203, 0.23, 0.24, 0.257, 0.346, 0.36, 0.38, 0.398, 0.41, 0.426, 0.485, 0.497, 0.54, 0.566, 0.586, 0.61, 0.628, 0.66, 0.688, 0.715, 0.728, 0.77, 0.79, 0.803, 0.862, 0.878, 0.892, 0.91, 0.926, 0.94, 0.96, 0.971];

/** the coves of the river that can be flown (riverRun.ts): sample in their middle, side of the road, half their length in metres */
export const covesOf = (td: TrackData) => (td.def?.streams ?? []).flatMap(d => (d.coves ?? []).map(([at, more, half]) => ({ i: Math.round((d.from + (d.to - d.from) * at) * td.main.samples.length), side: d.side, more, half }))).filter(c => !!td.main.samples[c.i]?.stream);
export function standsOf(td: TrackData): Stand[] {
  let out = seen.get(td); if (out) return out; out = []; seen.set(td, out); if (!onBaroonda(td)) return out;
  const S = td.main.samples, N = S.length, list = out, at = (i: number) => S[Math.max(0, Math.min(N - 1, i))], roads = td.paths.flatMap(p => p.samples.filter((_, j) => j % 3 === 0));
  const edge = (x: number, z: number) => { let d = 1e9; for (const q of roads) d = Math.min(d, Math.hypot(q.x - x, q.z - z) - q.hw); return d; };
  const calm = (s: Sample, lake = false) => !s.gap && !s.roof && !s.bridge && !s.underpass && s.ramp === 0 && !s.openL && !s.openR && !!s.lake === lake;
  /** the nearest place to a fraction of the course where the ground beside the road is free */
  const put = (part: string, f: number, side: 1 | -1, far: number, r: number, k = 1, turn = 0, lake = false): Stand | null => {
    for (let q = 0; q <= 22; q++) for (const w of q ? [1, -1] : [1]) {
      const i = Math.round(f * N) + q * 9 * w; if (i < 60 || i > N - 44) continue; const s = at(i); if (!calm(s, lake) || !calm(at(i - 16), lake) || !calm(at(i + 16), lake)) continue; if (lake && ((side > 0 ? s.lakeR : s.lakeL) ?? 0) < far + r) continue;
      const p = beside(s, side * (s.hw + far)); if (edge(p.x, p.z) < Math.min(far * 0.86, r + 3) || list.some(o => Math.hypot(o.x - p.x, o.z - p.z) < Math.max(9.3, 0.9 * (o.r + r)))) continue;
      const g: Stand = { part, i, side, out: far, x: p.x, z: p.z, yaw: facing(s, side) + turn, k, r, lake }; list.push(g); return g;
    }
    return null;
  };
  GATES.forEach((f, n) => { put('wurzeltor', f, 1, 8.5, 8, 0.98 + 0.1 * h2(n, 3)); put('wurzeltor', f + 0.0032 * (n % 2 ? 1 : -1), -1, 8.5, 8, 0.94 + 0.12 * h2(n, 5)); });
  for (const [f, sd, d, k] of TOWERS) put('quellturm', f, sd, d, 25 * k, k, (h2(f * 71, 4) - 0.5) * 0.6);
  for (const f of GUARDS) for (const sd of [1, -1] as const) put('quellwaechter', f, sd, 12, 8, 1.12, 0);
  for (const [f, sd, d, k] of RUINS) put('stufenruine', f, sd, d, 17 * k, k, (h2(f * 57, 8) - 0.5) * 0.9);
  for (const [f, sd, d, k] of HOUSES) put('pfahlhaus', f, sd, d, 10.5 * k, k, (h2(f * 41, 6) - 0.5) * 1.3);
  for (const [f, sd, d, k] of LAKE_HOUSES) put('pfahlhaus', f, sd, d, 10 * k, k, (h2(f * 43, 7) - 0.5) * 1.8, true);
  for (const c of covesOf(td)) for (const [n, u] of [-0.34, 0.02, 0.4].entries()) { const i = c.i + Math.round(u * c.half / 2), s = at(i); if (!s.stream || (n === 1 && c.half < 70)) continue; const far = s.stream.b + s.stream.rim - s.hw + 14.5 + 4 * h2(i, 3), k = 0.86 + 0.24 * h2(i, 5), p = beside(s, c.side * (s.hw + far)); if (list.some(o => Math.hypot(o.x - p.x, o.z - p.z) < 0.9 * (o.r + 10 * k)) || edge(p.x, p.z) < 10) continue; list.push({ part: 'pfahlhaus', i, side: c.side, out: far, x: p.x, z: p.z, yaw: facing(s, c.side) + (h2(i, 7) - 0.5) * 0.9, k, r: 10 * k, lake: false }); } // (2OC)
  LINES.forEach((f, n) => {
    for (let q = 0; q <= 12; q++) {
      const i = Math.round(f * N) + (q % 2 ? -1 : 1) * Math.ceil(q / 2) * 8; if (i < 70 || i > N - 50) continue; const s = at(i); if (![-10, 0, 10].every(o => calm(at(i + o)))) continue;
      const two = ([1, -1] as const).map(sd => ({ sd, p: beside(s, sd * (s.hw + 7.5)) })); if (two.some(({ p }) => edge(p.x, p.z) < 5 || list.some(o => Math.hypot(o.x - p.x, o.z - p.z) < Math.max(9.3, 0.9 * (o.r + 3))))) continue;
      for (const { sd, p } of two) list.push({ part: 'seilmast', line: n, i, side: sd, out: 7.5, x: p.x, z: p.z, yaw: facing(s, sd), k: 1.5, r: 3 }); break;
    }
  });
  for (let n = 0; n < 26; n++) { const f = 0.02 + n * 0.0372 + 0.008 * h2(n, 12), sd = h2(n, 13) > 0.5 ? 1 : -1; put('leuchtpilze', f, sd, 6 + 8 * h2(n, 14), 2.4, 0.45 + 0.45 * h2(n, 15), h2(n, 16) * 6); }
  for (const [part, f, sd, k] of STORIES) put(part, f, sd, 20, 15 * k, k); // (2OE: they come last, so that everything before them stays where it was)
  return out;
}
/** ground the canyon has to leave open */
export const baroondaPlaces = (td: TrackData): Place[] => standsOf(td).filter(s => !s.lake).map(s => ({ x: s.x, z: s.z, r: s.r }));

/** Where no tree stands: on the banks of the river, in the narrows, and on every stretch where one looks at rock or water. Between them the forest comes down to
 *  the road in groups. `edge`: metres to the nearest road edge. */
const riverView = (part: string) => part === 'quellturm' ? 36 : part === 'stufenruine' ? 24 : part === 'pfahlhaus' ? 15 : part === 'quellwaechter' ? 11 : isStory(part) ? 24 : 0;
/** what is built is to be seen from the road: nothing grows between the two */
export function sightLines(td: TrackData, stands: Stand[], view: (part: string) => number): (x: number, z: number) => boolean {
  const looks = stands.flatMap(s => { const wide = view(s.part); if (!wide) return []; const q = td.main.samples[s.i], back = td.main.samples[Math.max(0, s.i - 34)], e = beside(q, s.side * q.hw * 0.6), f = beside(back, s.side * back.hw * 0.3); return [{ ax: e.x, az: e.z, x: s.x, z: s.z, w: wide * s.k }, ...(wide > 20 ? [{ ax: f.x, az: f.z, x: s.x, z: s.z, w: wide * 0.62 }] : [])]; });
  // (a wood asks this some hundred thousand times: every cell of forty metres knows the few views that touch it)
  const C = 40, cells = new Map<number, typeof looks>(), key = (i: number, j: number) => i * 65536 + j; for (const l of looks) { const w = l.w + C; for (let i = Math.floor((Math.min(l.ax, l.x) - w) / C); i <= Math.floor((Math.max(l.ax, l.x) + w) / C); i++) for (let j = Math.floor((Math.min(l.az, l.z) - w) / C); j <= Math.floor((Math.max(l.az, l.z) + w) / C); j++) { const k = key(i, j), q = cells.get(k); if (q) q.push(l); else cells.set(k, [l]); } }
  return (x, z) => cells.get(key(Math.floor(x / C), Math.floor(z / C)))?.some(l => { const dx = l.x - l.ax, dz = l.z - l.az, t = Math.max(0, Math.min(1, ((x - l.ax) * dx + (z - l.az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - l.ax - dx * t, z - l.az - dz * t) < l.w * (0.35 + 0.65 * t); }) ?? false;
}
export function openGround(td: TrackData, plan: CanyonPlan, river: River | null, o: { /** what stands here, and how wide the view of each part stays */ stands: Stand[]; view: (part: string) => number; /** share of the ground left open: near the road, behind */ open: readonly [number, number] } = { stands: standsOf(td), view: riverView, open: [0.63, 0.5] }) {
  const S = td.paths.flatMap(p => p.samples.map(s => ({ s, path: p.id }))), CELL = 60, grid = new Map<number, { s: Sample; path: number }[]>(), key = (x: number, z: number) => Math.floor(x / CELL) * 65536 + Math.floor(z / CELL);
  S.forEach((q, i) => { if (i % 3) return; const k = key(q.s.x, q.s.z), l = grid.get(k); if (l) l.push(q); else grid.set(k, [q]); });
  const seen2 = sightLines(td, o.stands, o.view);
  // `lone` (2OC): palms, tall ferns and big leaves do not wait for a group of trees, they stand on banks and in the open as well – never in the way of a pod, never in a view
  return (x: number, z: number, lone = false): boolean => {
    if (river?.wet(x, z, lone ? 1 : 5) || seen2(x, z)) return true; let best: { s: Sample; path: number } | null = null, d = 1e9; const a = Math.floor(x / CELL), b = Math.floor(z / CELL);
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (const q of grid.get((a + i) * 65536 + b + j) ?? []) { const e = Math.hypot(q.s.x - x, q.s.z - z) - q.s.hw; if (e < d) { d = e; best = q; } }
    if (!best || d > 74) return false; const lat = (x - best.s.x) * best.s.rx + (z - best.s.z) * best.s.rz, side = lat >= 0 ? 1 : -1, w = plan.place(best.s), fall = w ? plan.fall[w[0]][side > 0 ? 1 : 0][w[1]] : 0, foot = plan.footAt(best.s, side);
    if (best.s.stream && best.s.stream.side === side && Math.abs(lat) > best.s.stream.b + best.s.stream.rim + 5) return valueNoise((x * 0.8 + z * 0.6) / 31 + 4.1, (z * 0.8 - x * 0.6) / 31 + 9.7) < 0.3; // (2OC: the forest closes in on the far shore)
    if (lone) { const w = best.s.stream?.side === side ? best.s.stream : null; if (w) return Math.abs(lat) < w.b + w.rim + 3; return d < 4.5 || d > foot + 3 || valueNoise((x * 0.8 - z * 0.6) / 24 + 2.9, (z * 0.8 + x * 0.6) / 24 + 5.3) < 0.38; }
    if (fall > 1.5) return d < foot + 3; if (foot < 7) return d < 9; if (d < 5) return true;
    // groups of trees, some sixty metres long, on a third of the way; behind them, before the wall, single ones
    return valueNoise((x * 0.8 + z * 0.6) / 46 + 7.3, (z * 0.8 - x * 0.6) / 46 - 3.1) < (d < 30 ? o.open[0] : o.open[1]);
  };
}

/** Lanterns on ropes over the road, one mesh. `aLamp`: 1 where a corner glows. */
const GLOW = [0xffb060, 0xff8a4a, 0x7fd8c8, 0xffd48a, 0xe86a5a];
function lampLines(lines: { a: THREE.Vector3; b: THREE.Vector3; sag: number }[], from = 0): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [], paint = (g: THREE.BufferGeometry, c: THREE.Color, lamp: number) => { const n = g.attributes.position.count, col = new Float32Array(n * 3), l = new Float32Array(n).fill(lamp); for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aLamp', new THREE.BufferAttribute(l, 1)); g.deleteAttribute('uv'); parts.push(g.index ? g.toNonIndexed() : g); };
  const rope = new THREE.Color(0x2a241d), hood = new THREE.Color(0x6a5230), c = new THREE.Color();
  lines.forEach(({ a, b, sag }, m0) => {
    const n = m0 + from, at = (t: number) => a.clone().lerp(b, t).add(v3(0, -4 * sag * t * (1 - t), 0)), L = a.distanceTo(b); paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 13 }, (_, i) => at(i / 12))), 36, 0.055, 5), rope, 0);
    const m = Math.floor(L / 3.1); for (let i = 1; i < m; i++) { const p = at(i / m), k = 0.8 + 0.5 * h2(i, n + 3), drop = 0.35 + 0.9 * h2(i, n + 8); paint(new THREE.CylinderGeometry(0.02, 0.02, drop, 4).translate(p.x, p.y - drop / 2, p.z), rope, 0); paint(new THREE.SphereGeometry(0.34 * k, 14, 10).scale(1, 1.32, 1).translate(p.x, p.y - drop - 0.4 * k, p.z), c.setHex(GLOW[Math.floor(h2(i, n + 1) * 5)]), 1); paint(new THREE.ConeGeometry(0.3 * k, 0.26 * k, 12).translate(p.x, p.y - drop + 0.06 * k, p.z), hood, 0); }
  });
  const g = mergeGeometries(parts)!; parts.forEach(q => q.dispose()); return g;
}
function lampSkin(): THREE.Material { const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.5, metalness: 0 }), l = attribute('aLamp', 'float'); m.name = 'Lichterleine'; m.colorNode = vec4(vertexColor().rgb.mul(l.mul(-0.45).add(1)), 1); m.emissiveNode = vertexColor().rgb.mul(vec3(1, 0.86, 0.7)).mul(l).mul(sin(time.mul(1.7)).mul(0.08).add(float(1.55))); return m; }

/** (2OH) What breaks when a fast pod flies through it, now that the land is open: radius and middle of its body in the frame of the part, and into how many pieces. */
const FRAGILE: Record<string, { r: number; at?: readonly [number, number]; n: number }> = { pfahlhaus: { r: 5.2, n: 38 }, seilmast: { r: 0.8, n: 9 }, flusslaterne: { r: 0.45, n: 5 }, leuchtpilze: { r: 1.4, n: 9 }, landesteg: { r: 2.2, at: [4, 0], n: 14 }, flussboot: { r: 2.5, n: 9 }, schoepfwerk: { r: 3.2, at: [1.5, 1], n: 14 }, schoepfrad: { r: 3, n: 10 }, treibholz: { r: 3, at: [-2, 0.5], n: 8 } };
/** What does not: circles round the walls of the big buildings, measured from their triangles between 0.6 and 8 m above the ground ([x, z, radius], size 1). */
const BODY: Record<string, readonly (readonly [number, number, number])[]> = {
  quellturm: [[0.5, 0.5, 15], [5.5, -21.5, 2], [16.5, -9.5, 2], [2.5, 18.5, 2]], stufenruine: [[1.5, 0.5, 8.6], [2.5, -6.5, 3.6], [7.5, 10.5, 1.3], [10.5, -3.5, 1.3], [-7.5, 6.5, 1.3]], quellwaechter: [[0.5, 0.5, 5], [5.5, -0.5, 1.8]], wurzeltor: [[-0.5, -0.5, 5.6], [3.5, -6.5, 1.3]],
  bootswerft: [[3.5, -0.5, 8.6], [1.5, 7.5, 4], [8.5, 10.5, 2.6], [-9.5, -6.5, 1.8], [0.5, -10.5, 1.8], [8.5, -11.5, 1.8], [-9.5, 0.5, 1.2]], wasseruhr: [[2.5, -0.5, 8.6], [2.5, 1.5, 8.6], [-13.5, 3.5, 1.8], [-6.5, -8.5, 1.2], [-7.5, 5.5, 1.2], [-4.5, 10.5, 1.2]],
};
/** Every building of the course as a pod meets it. The land no longer ends before them: one flies up to the wall, round it, or through it. */
export function baroondaSolids(td: TrackData): (Place & { breakable?: boolean })[] {
  return standsOf(td).flatMap(s => { const c = Math.cos(s.yaw), q = Math.sin(s.yaw), put = ([a, b]: readonly [number, number], r: number, breakable?: boolean) => ({ x: s.x + (a * c + b * q) * s.k, z: s.z + (b * c - a * q) * s.k, r: r * s.k, breakable }), f = FRAGILE[s.part]; return f ? [put(f.at ?? [0, 0], f.r, true)] : (BODY[s.part] ?? []).map(([a, b, r]) => put([a, b], r)); });
}

export class Flusstal extends CourseSet {
  /** what breaks (breakage/kitBreak.ts) */ readonly loose: Loose[] = []; /** what stands in the water and does not break */ readonly hard: { x: number; z: number; r: number }[] = [];
  private readonly things: { m: THREE.Object3D; x: number; z: number; far: number }[] = []; private readonly wheels: { m: THREE.Object3D; speed: number }[] = [];
  constructor(o: Input) {
    super(o, 'Dschungelfluss'); const { td, heightAt } = o, S = td.main.samples, lines: { a: THREE.Vector3; b: THREE.Vector3; sag: number; line: number }[] = [], masts = new Map<number, THREE.Vector3>(), up = v3(0, 1, 0);
    for (const s of standsOf(td)) {
      const m = this.show(s.part, s.k); if (!m) continue; const q = S[s.i], road = q.y + q.ramp - s.side * q.hw * q.bank, r = s.r * 0.55, ground = [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].map(([a, b]) => heightAt(s.x + a, s.z + b)), low = Math.min(...ground), mid = ground.reduce((a, b) => a + b, 0) / 5;
      // (plinths and stilts go eight metres into the ground: the foot follows the middle of its ground, never far below the road it belongs to)
      const y = s.lake ? (q.lakeY ?? q.y) - 1.4 : isStory(s.part) ? storyFloor(ground, road) : Math.max(Math.min(mid, low + 5) - 0.3, s.out < 24 ? road - 4.6 : -1e9); m.position.set(s.x, y, s.z); m.rotation.y = s.yaw; this.stay(m, s.part === 'quellturm' ? 3200 : s.part === 'leuchtpilze' ? 420 : s.part === 'seilmast' ? 900 : 1500, s.line);
      if (s.line !== undefined) { const top = v3(0.8, 14.2, 0).multiplyScalar(s.k).applyAxisAngle(up, s.yaw).add(m.position), other = masts.get(s.line); if (other) lines.push({ a: other, b: top, sag: 2.4, line: s.line }); else masts.set(s.line, top); }
      if (s.part === 'quellturm') this.path(s);
    }
    if (lines.length) { const m = this.keep(lampSkin()); for (const [n, l] of lines.entries()) { const g = this.keep(lampLines([l], n)), x = new THREE.Mesh(g.translate(-l.a.x, -l.a.y, -l.a.z), m); x.name = 'Lichterleinen'; x.castShadow = true; x.position.copy(l.a); this.group.add(x); this.stay(x, 900); for (const q of this.loose) if (q.line === l.line) q.with = x; } } // (2OH: each line on its own, it comes down with its mast)
    if (o.river) { this.water(o.river); this.coves(); } this.underground(); this.update(0);
  }
  private show(part: string, k: number, mat?: THREE.Material): THREE.Mesh | null { const K = kitPart(part); if (!K) return null; const m = new THREE.Mesh(K.geometry, mat ?? this.o.skins.solid); m.name = part; m.scale.setScalar(k); m.castShadow = m.receiveShadow = true; this.group.add(m); return m; }
  private stay(m: THREE.Object3D, far: number, line?: number) { this.things.push({ m, x: m.position.x, z: m.position.z, far: far * far }); if (m.name === 'uferwrack') this.hard.push({ x: m.position.x, z: m.position.z, r: 4.2 * m.scale.x }); const f = FRAGILE[m.name]; if (f) this.loose.push({ mesh: m, part: m.name, line, ...f }); }
  /** a way of lamps from the road to the door of a tower: two rows, never quite straight */
  private path(t: Stand) {
    const { td, edgeDist, heightAt } = this.o, s = td.main.samples[t.i], door = v3(26 * t.k, 0, 0).applyAxisAngle(v3(0, 1, 0), t.yaw).add(v3(t.x, 0, t.z)), gate = beside(s, t.side * (s.hw + 8)), dx = door.x - gate.x, dz = door.z - gate.z, L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, n = Math.floor(L / 7.5);
    for (let i = 0; i <= n; i++) for (const w of [1, -1]) { const q = i / Math.max(1, n), bend = 5 * Math.sin(q * Math.PI * 1.4 + t.i), x = gate.x + dx * q - uz * (w * 3.4 + bend), z = gate.z + dz * q + ux * (w * 3.4 + bend); if (edgeDist(x, z) < 5) continue; const m = this.show('flusslaterne', 1.1 + 0.25 * h2(i, t.i + w)); if (!m) return; m.position.set(x, heightAt(x, z) - 0.1, z); m.rotation.y = h2(i, w + 5) * 6; this.stay(m, 520); }
  }
  /** (2OC) The coves of the river that can be flown: a jetty on the far shore, boats beside it, lanterns along the water, floating leaves where it lies still. */
  private coves() {
    const { td, heightAt } = this.o, S = td.main.samples;
    for (const c of covesOf(td)) {
      const put = (part: string, i: number, off: number, k: number, y: number | null, turn: number, far: number) => { const s = S[i]; if (!s?.stream) return; const p = beside(s, c.side * (s.stream.b + s.stream.rim * 0.4 + off)), m = this.show(part, k); if (!m) return; m.position.set(p.x, y === null ? heightAt(p.x, p.z) - 0.15 : s.stream.y + y, p.z); m.rotation.y = facing(s, c.side) + turn; this.stay(m, far); }, d = (q: number) => h2(c.i, q);
      put('landesteg', c.i + 9, 12.5, 1, 0.15, (d(1) - 0.5) * 0.3, 900); [-19, -5, 21].forEach((o, n) => put('flussboot', c.i + Math.round(o * Math.min(1, c.half / 90)), 5.5 + 1.5 * d(n + 4), 0.95 + 0.15 * d(n + 8), 0.02, Math.PI / 2 + (d(n + 12) - 0.5) * 1.2, 800));
      const n = Math.max(4, Math.round(c.half / 13)); for (let q = 0; q <= n; q++) { const i = c.i + Math.round((q / n - 0.5) * c.half * 0.8); put('flusslaterne', i, S[i]?.stream ? S[i].stream!.rim * 0.6 + 6 + 2 * h2(i, 3) : 0, 1.1 + 0.3 * h2(i, 5), null, h2(i, 6) * 6, 520); }
      for (let q = 0; q < 7; q++) { const i = c.i + Math.round((h2(c.i, q + 40) - 0.5) * c.half * 0.85); put('blattteller', i, 1.5 + 6 * h2(i, q + 50), 0.7 + 0.5 * h2(i, q + 60), 0.03, h2(i, q + 70) * 6, 460); }
    }
  }
  /** bucket wheels where the river runs, driftwood where it rests, blocks where it falls, and what it has washed up */
  private water(river: River) {
    const { heightAt, td } = this.o, over = overStream(td), stones: Lump[][] = []; let wheel = 0, wreck = 0, no = 0;
    const seat = (m: THREE.Mesh, r: RiverRow, e: number, y: number, yaw: number, far: number) => { const o = r.side * (r.s.hw + e); m.position.set(r.s.x + r.s.rx * o, y, r.s.z + r.s.rz * o); m.rotation.y = yaw; this.stay(m, far); };
    for (const rows of river.reaches) {
      const heapOf: Lump[] = []; rows.forEach((r, k) => {
        const { s } = r, lane = (e: number, size: number) => { const o = r.side * (s.hw + e); return over(s.x + s.rx * o, s.z + s.rz * o, size); } /* (2OC: nothing stands where pods fly over the water) */, wide = r.e1 - r.e0, along = Math.atan2(-s.tz, s.tx), d = (q: number) => h2(r.i + r.path * 911, q + r.side); wheel += 4; wreck += 4;
        if (wheel > 300 && k > 8 && k < rows.length - 8 && Math.abs(r.run) > 1.6 && wide > 22 && !lane(r.e0 + 8.5, 9)) {
          const m = this.show('schoepfwerk', 1), w = this.show('schoepfrad', 1); if (m && w) { wheel = 0; const flip = r.side > 0 ? Math.PI : 0; seat(m, r, r.e0 + 8.5, r.y - 0.25, along + flip, 1300); w.rotation.order = 'YXZ'; seat(w, r, r.e0 + 8.5, r.y + 6.25, along + flip, 1300); this.wheels.push({ m: w, speed: -Math.sign(r.run) * (flip ? -1 : 1) * Math.min(1.1, 0.16 * Math.abs(r.run) + 0.12) }); }
        }
        if (wreck > 620 && k > 6 && k < rows.length - 6 && wide > 20 && !lane(r.e0 + 7, 9)) { const m = this.show('uferwrack', 1.15); if (m) { wreck = 0; seat(m, r, r.e0 + 7, r.y - 0.9, along + (d(3) - 0.5) * 1.4, 1100); } }
        if (d(1) < (Math.abs(r.run) < 2.2 ? 0.085 : 0.03)) { const e = r.e0 + 4 + (wide - 8) * (d(4) < 0.6 ? 0.12 * d(5) : d(5)), m = lane(e, 5) ? null : this.show('treibholz', 0.7 + 0.7 * d(2)); if (m) seat(m, r, e, r.y - 0.75, along + (d(6) - 0.5) * 2.4, 700); }
        if (Math.abs(r.run) > 2.6 || d(7) < 0.16) for (let n = 0; n < (Math.abs(r.run) > 4 ? 2 : 1); n++) { const e = r.e0 + 3 + (wide - 6) * d(8 + n), o = r.side * (s.hw + e), x = s.x + s.rx * o, z = s.z + s.rz * o, big = 0.8 + 2.3 * d(12 + n) ** 2; if (!lane(e, big)) heapOf.push({ x, y: Math.max(heightAt(x, z), r.y - big * 0.75), z, r: big }); }
      });
      if (heapOf.length) stones.push(heapOf);
    }
    for (const l of stones) for (let i = 0; i < l.length; i += 60) { const part = l.slice(i, i + 60), at = v3(part[0].x, part[0].y, part[0].z), m = new THREE.Mesh(this.keep(heap(part, 700 + no++ * 91, at)), this.o.stone); m.name = 'Flussblöcke'; m.position.copy(at); m.castShadow = m.receiveShadow = true; this.group.add(m); this.stay(m, 1100); }
  }
  /** Arches of root in the tunnels; in the cave columns of limestone, curtains of root, glowing mushrooms and two guardians. Nothing stands on the road. */
  private underground() {
    const { td } = this.o, turn = new THREE.Matrix4(), lean = new THREE.Matrix4(), up = v3(0, 1, 0);
    for (const path of td.paths) {
      const S = path.samples, runs: [number, number, number][] = []; let from = -1;
      for (let i = 0; i <= S.length; i++) { const on = i < S.length && S[i].roof > 0 && (from < 0 || S[i].tun === S[from].tun); if (on && from < 0) from = i; if (!on && from >= 0) { if (i - from > 12) runs.push([from, i - 1, S[from].tun ?? 1]); from = i < S.length && S[i].roof > 0 ? i : -1; } }
      for (const [a, b, kind] of runs) {
        if (kind === 1 || kind === 4) { for (let i = a + 6; i <= b - 5; i += 13) { const s = S[i], m = this.show('wurzelbogen', 1); if (!m) return; lean.set(1, 0, 0, 0, s.bank, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1); turn.compose(v3(s.x, s.y + s.ramp + 1.5, s.z), new THREE.Quaternion().setFromAxisAngle(up, Math.atan2(s.tx, s.tz)), v3(1, 1, 1)).multiply(lean).scale(v3((s.hw + TUNNEL_SHOULDER - 0.2) / 28, (s.roof - 1.75) / 26, 1)); m.matrixAutoUpdate = false; m.matrix.copy(turn); this.things.push({ m, x: s.x, z: s.z, far: 620 * 620 }); } continue; }
        if (kind !== 3) continue;
        const put = (part: string, i: number, lat: number, y: number, k: THREE.Vector3, yaw: number, mat?: THREE.Material) => { const s = S[i], m = this.show(part, 1, mat); if (!m) return; m.scale.copy(k); m.position.set(s.x + s.rx * lat, s.y + s.ramp - lat * s.bank + y, s.z + s.rz * lat); m.rotation.y = yaw; this.stay(m, 480); }, even = (k: number) => v3(k, k, k);
        for (let i = a + 10, n = 0; i < b - 10; i += 5, n++) {
          const s = S[i], W = s.hw + TUNNEL_SHOULDER, H = s.roof - 1.5, d = (q: number) => h2(i + path.id * 911, q), roofAt = (lat: number) => 1.5 + H * tunnelProfile(Math.min(1, Math.abs(lat) / W)), sd = (n % 2 ? 1 : -1) as 1 | -1, free = (q: number) => [-9, 0, 9].every(o2 => { const t = S[i + o2]; return t && !(q > 0 ? t.openR : t.openL); });
          { const lat = (d(1) - 0.5) * 1.3 * W, y = roofAt(lat), back = Math.max(0, vaultDepth('karst', s.x + s.rx * lat, s.y + y, s.z + s.rz * lat, 1 - Math.abs(lat / W) ** 3)); put('tropffeld', i, lat, y + back + 0.2, v3(1.3 + 1.1 * d(2), Math.max(0.35, Math.min(1.7, (y - 17) / 6.4)), 1.3 + 1.1 * d(3)), d(4) * 6); }
          if (n % 2 === 0 && free(sd)) { const deep = Math.max(0, vaultDepth('karst', s.x + sd * s.rx * W, s.y + 5, s.z + sd * s.rz * W, 0)), lat = sd * (s.hw + 2.5 + Math.max(0, deep - 1.6) * 0.5), k = 0.7 + 0.42 * d(5) + deep * 0.06; put('kalksaeule', i, lat, 0.1, v3(k, (roofAt(lat) + 2.4) / 27, k), d(6) * 6); }
          if (n % 2 === 1 && free(-sd)) { const y = 11 + 7 * d(7), l = Math.cbrt(Math.max(0, 1 - ((y - 1.5) / H) ** 3)), back = Math.max(0, vaultDepth('karst', s.x - sd * s.rx * W * l, s.y + y, s.z - sd * s.rz * W * l, 1 - l)); put('wurzelvorhang', i, -sd * (W * l + 0.7 + back), y, even(1.05 + 0.75 * d(8)), facing(s, -sd)); }
          if (n % 2 === 0 && free(-sd)) { const deep = Math.max(0, vaultDepth('karst', s.x - sd * s.rx * W, s.y + 2, s.z - sd * s.rz * W, 0)); put('leuchtpilze', i, -sd * (s.hw + 2.6 + deep * 0.6), 0.1, even(1.1 + 1.3 * d(9)), d(10) * 6); }
        }
        if (!path.isCave) for (const [t, sd] of [[0.3, 1], [0.68, -1]] as const) { const i = Math.round(a + (b - a) * t), s = S[i]; if (sd > 0 ? s.openR : s.openL) continue; put('quellwaechter', i, sd * (s.hw + 5 + Math.max(0, vaultDepth('karst', s.x + sd * s.rx * (s.hw + 5), s.y + 4, s.z + sd * s.rz * (s.hw + 5), 0)) * 0.6), 0, even(0.62), facing(s, sd)); }
      }
    }
  }
  /** the villages of ambience.ts in the shapes of this course */
  village(homes: readonly Home[]) { for (const h of homes) { const m = this.show(h.part, h.k); if (!m) return; m.position.set(h.x, h.y, h.z); m.rotation.y = h.yaw; this.stay(m, h.part === 'pfahlhaus' ? 1300 : 420); } }
  update(t: number, eye?: THREE.Vector3, pods?: { pos: THREE.Vector3; dead: number }[]) {
    super.update(t, eye, pods); if (eye) for (const q of this.things) q.m.visible = !q.m.userData.down && (eye.x - q.x) ** 2 + (eye.z - q.z) ** 2 < q.far; for (const w of this.wheels) if (w.m.visible) w.m.rotation.z = t * w.speed;
  }
}
