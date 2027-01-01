// ===== The station the prison course runs through (plan step 2QF, 2027-01-01) =====
// The course ran over open dust with the station beside it. Now most of the lap lies INSIDE of block 07: halls that follow the road, each with work of its own.
//   cells  five rows of six-sided capsules, two galleries for the guards, a glazed pulpit with searchlights
//   dock   six-sided locks the capsules dock at, some of them open to the moon, capsules on a crane
//   air    columns of algae the block breathes with
//   works  the mains, compressors and valves of the cooling
// All shapes are our own (tools/blender/oovo.py). Where the halls stand follows from `TrackDef.halls` and the track alone, so land, rocks and towers keep clear of them
// (`insideHall`, `hallSpots`). The walls are modules of 16 m in Blender, bent to the road by their matrices: length, slope and lean of a module come from the two stations it
// stands between, an arch hides every joint. Roof, floor and the outside are swept along the same stations. The ceiling is solid (`td.overheads`), everything else is looks only.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import type { BuildingSet } from './buildings';
import { insideDetention } from './detention';
import { kitPart } from './kits';
import { uniform } from './render/shared';
import { DS, TUNNEL_SHOULDER, type Sample, type TrackData } from './trackBuilder';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
const { attribute, exp, float, max, positionGeometry, smoothstep, vec3 } = TSLmod as N;

export type HallKind = 'cells' | 'dock' | 'air' | 'works';
/** samples between two arches · metres of one module · half width arch and bulkhead are modelled for · height of the walls · rise of the vault · room between the border of the road and the wall · half width of the skylight */
const STEP = 8, MODULE = STEP * DS, HALF = 40, WALL = 24, RISE = 8, ROOM = 13, SKY = 6.9;
/** highest point of a hall over its road, outside (arch, sheet, fans) */
export const WALL_TOP = WALL + RISE + 6;
/** underside of the vault over the foot of the walls, `u` = -1 … 1 from wall to wall. The same formula as `bogenlinie` in oovo.py. */
export const crown = (u: number) => WALL + RISE * (1 - Math.pow(Math.min(1, Math.abs(u)), 2.4));

export interface Station { i: number; s: Sample; /** half width of the hall */ W: number; /** foot of the wall on either side */ yL: number; yR: number }
export interface Hall { kind: HallKind; at: Station[] }
const plans = new WeakMap<TrackData, Hall[]>(), insides = new WeakMap<TrackData, Uint8Array>();
const h2 = (a: number, b: number) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

/** The halls of a course, cut where the road jumps, forks, crosses itself or bends too tightly for a wall on the inside. */
export function stationHalls(td: TrackData): Hall[] {
  let out = plans.get(td); if (out) return out; out = []; plans.set(td, out); const want = td.def?.halls; if (!want) return out;
  const S = td.main.samples, n = S.length, list = out, at = (i: number) => S[((i % n) + n) % n];
  const bend = (i: number) => { let c = 0; for (let k = -8; k <= 8; k++) c += Math.abs(at(i + k).curv) / 17; return c; };
  const wide = (i: number) => { let w = 0; for (let k = -STEP; k <= STEP; k++) { const q = at(i + k); w = Math.max(w, q.hw, q.wallL || 0, q.wallR || 0); } return w + ROOM; };
  const fits = (i: number) => { for (let k = -10; k <= 10; k += 2) { const q = at(i + k); if (q.openL || q.openR || q.gap || q.ramp > 0 || q.zeroG || q.roof > 0 || q.bridge || q.canyon || q.lake) return false; } return wide(i) * bend(i) < 0.66; }; // (on the inside of a tighter bend the modules would be squeezed to a third of their length)
  // another road, or another stretch of this one, that passes through the room a hall takes up: outside of its walls or well above its roof there is no harm
  const crossed = (i: number) => { const s = at(i), side = wide(i) + 9, y = s.y + s.ramp; return td.paths.some(p => p.samples.some((o, j) => { if (p === td.main) { const d = Math.abs(j - ((i % n) + n) % n); if (Math.min(d, n - d) < 60) return false; } const dx = o.x - s.x, dz = o.z - s.z; if (Math.abs(dx) + Math.abs(dz) > 260 || Math.abs(dx * s.tx + dz * s.tz) > 14 || Math.abs(dx * s.rx + dz * s.rz) > side + o.hw) return false; const dy = o.y + o.ramp - y; return dy < WALL_TOP + 4 && dy > -14 - (o.roof || 0); })); };
  const make = (run: number[], kind: HallKind) => {
    const raw = run.map(wide); list.push({ kind, at: run.map((i, k) => { const s = at(i), y = s.y + s.ramp, lean = s.hw * s.bank; return { i: ((i % n) + n) % n, s, W: Math.max(...raw.map((w, j) => w - Math.abs(j - k) * 5)), yL: y + lean, yR: y - lean }; }) });
  };
  for (const [a, b, kind] of want) { const from = Math.round(a * n), m = Math.floor((Math.round(b * n) - from) / STEP); let run: number[] = []; for (let k = 0; k <= m + 1; k++) { const i = from + k * STEP; if (k <= m && fits(i) && !crossed(i)) run.push(i); else { if (run.length >= 5) make(run, kind); run = []; } } }
  for (const h of out) for (let i = h.at[0].i; i <= h.at[h.at.length - 1].i; i++) S[i].hall = true; // (the game reads it: echo, no drifting dust)
  return out;
}

/** a copy of a track has the halls of the one it was copied from (tests) */
export function plansOfHalls(copy: TrackData, of: TrackData) { plans.set(copy, stationHalls(of)); }

/** is this sample of the main road in a hall, or close to the mouth of one? */
export function insideHall(td: TrackData, i: number, margin = 14): boolean {
  let map = insides.get(td); if (!map) { const n = td.main.samples.length; map = new Uint8Array(n); insides.set(td, map); for (const h of stationHalls(td)) for (let k = h.at[0].i; k <= h.at[h.at.length - 1].i; k++) map[k] = 1; }
  const n = map.length; for (let k = -margin; k <= margin; k += 2) if (map[((i + k) % n + n) % n]) return true; return !!map[((i % n) + n) % n];
}
/** round spots the halls take up, for everything that looks for a free place */
export const hallSpots = (td: TrackData) => stationHalls(td).flatMap(h => h.at.filter((_, k) => k % 2 === 0 || k === h.at.length - 1).map(q => ({ x: q.s.x, z: q.s.z, r: q.W + 9, top: Math.max(q.yL, q.yR) + WALL + RISE + 8 })));
/** share of the lap that lies inside of the station: halls, corridors, tubes and the yard of the cells. The cave is a mine and does not count. */
export function indoors(td: TrackData): number { const S = td.main.samples; let n = 0; for (let i = 0; i < S.length; i++) if (insideHall(td, i, 0) || S[i].zeroG || (S[i].roof > 0 && S[i].tun !== 3) || insideDetention(td, i)) n++; return n / S.length; }

/** colour of the lamps in each kind of hall, linear */
const LAMP: Record<HallKind, readonly [number, number, number]> = { cells: [1, 0.83, 0.62], dock: [0.86, 0.93, 1], air: [0.92, 1, 0.84], works: [1, 0.76, 0.48] };
type Paint = readonly [colour: number, rough: number, kind: number];
const SHEET: Paint = [0x9a9da2, 0.5, 0], SHEET2: Paint = [0x74787f, 0.56, 0], SHEET3: Paint = [0x54585e, 0.6, 0], DARK: Paint = [0x3b3f46, 0.55, 1], OCHRE: Paint = [0xb9822a, 0.58, 0], GLOW: Paint = [0xffcf8c, 1, 4];
type P3 = readonly [number, number, number];

/** Corners of swept sheets in the format of the kits (`tint`, `mask`), with the light of the lamps in `aLit`. */
class Sheets {
  private pos: number[] = []; private nor: number[] = []; private uv: number[] = []; private tint: number[] = []; private mask: number[] = []; private lit: number[] = []; private idx: number[] = [];
  /** `rows[r][c]`; the picture runs along the rows and up the columns in metres */
  grid(rows: P3[][], paint: (r: number, c: number) => Paint, lit: (r: number, c: number) => P3, leave?: (r: number, c: number) => boolean) {
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c3 = new THREE.Vector3(), d = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), put = (p: P3, n: THREE.Vector3, u: number, v: number, t: Paint, l: P3) => { this.pos.push(...p); this.nor.push(n.x, n.y, n.z); this.uv.push(u, v); this.tint.push(...[16, 8, 0].map(s => Math.round(Math.pow(((t[0] >> s) & 255) / 255, 1.1) * 255)), Math.round(t[1] * 255)); this.mask.push(0, 0, 0, Math.round(t[2] / 8 * 255)); this.lit.push(...l); };
    let along = 0; for (let r = 0; r + 1 < rows.length; r++) {
      const mid = Math.floor(rows[r].length / 2), len = Math.hypot(rows[r + 1][mid][0] - rows[r][mid][0], rows[r + 1][mid][2] - rows[r][mid][2]); let up = 0;
      for (let c = 0; c + 1 < rows[r].length; c++) {
        const A = rows[r][c], B = rows[r][c + 1], C = rows[r + 1][c + 1], D = rows[r + 1][c]; a.set(...A); b.set(...B); c3.set(...C); d.set(...D); const wide = a.distanceTo(b); if (!leave?.(r, c)) {
          const nrm = e1.subVectors(c3, a).cross(e2.subVectors(d, b)).normalize(), at = this.pos.length / 3, t = paint(r, c); put(A, nrm, along, up, t, lit(r, c)); put(B, nrm, along, up + wide, t, lit(r, c + 1)); put(C, nrm, along + len, up + wide, t, lit(r + 1, c + 1)); put(D, nrm, along + len, up, t, lit(r + 1, c)); this.idx.push(at, at + 1, at + 2, at, at + 2, at + 3);
        } up += wide;
      } along += len;
    }
  }
  /** a pipe along points, `r` = the way to the right of the road at each of them */
  pipe(at: { p: P3; r: readonly [number, number] }[], radius: number, paint: (r: number, c: number) => Paint, lit: P3, n = 9) {
    this.grid(at.map(({ p, r }) => Array.from({ length: n + 1 }, (_, j): P3 => { const a = -j / n * Math.PI * 2, c = Math.cos(a) * radius; return [p[0] + r[0] * c, p[1] + Math.sin(a) * radius, p[2] + r[1] * c]; })), paint, (_, j) => { const k = 0.75 + 0.4 * Math.sin(-j / n * Math.PI * 2); return [lit[0] * k, lit[1] * k, lit[2] * k]; });
  }
  done(): THREE.BufferGeometry | null {
    if (!this.idx.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); g.setAttribute('tint', new THREE.BufferAttribute(new Uint8Array(this.tint), 4, true)); g.setAttribute('mask', new THREE.BufferAttribute(new Uint8Array(this.mask), 4, true)); g.setAttribute('aLit', new THREE.Float32BufferAttribute(this.lit, 3)); g.setIndex(this.idx); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
}

/** The skin of the buildings in the light of a hall: lamps under the roof and along the foot of the wall. The sun does not reach in here, and without this light a hall is as black as the sky. */
function litSkin(base: THREE.Material, light: N): THREE.MeshStandardNodeMaterial { const b = base as THREE.MeshStandardNodeMaterial, m = b.clone(); m.emissiveNode = (b.emissiveNode as N).add((b.colorNode as N).rgb.mul(light)); m.envMapIntensity = 0.28; m.name = 'Halle'; return m; }

const UP = new THREE.Vector3(0, 1, 0), lat = (q: Station, x: number): readonly [number, number] => [q.s.x + q.s.rx * x, q.s.z + q.s.rz * x];
/** module `k` of a wall: +x of the part looks into the hall, its length, slope and lean are those of the stretch between two stations */
export function wallMatrix(h: Hall, k: number, sd: 1 | -1): THREE.Matrix4 {
  const a = h.at[k], b = h.at[k + 1], p = lat(a, sd * a.W), q = lat(b, sd * b.W), ya = sd > 0 ? a.yR : a.yL, yb = sd > 0 ? b.yR : b.yL, z = new THREE.Vector3((q[0] - p[0]) * sd / MODULE, (yb - ya) * sd / MODULE, (q[1] - p[1]) * sd / MODULE), l = Math.hypot(z.x, z.z) || 1;
  return new THREE.Matrix4().makeBasis(new THREE.Vector3(z.z / l, 0, -z.x / l), UP, z).setPosition((p[0] + q[0]) / 2, (ya + yb) / 2, (p[1] + q[1]) / 2);
}
/** arch or bulkhead at a station, stretched to the width of the hall and leaning with its feet */
export function archMatrix(q: Station): THREE.Matrix4 { const k = q.W / HALF; return new THREE.Matrix4().makeBasis(new THREE.Vector3(q.s.rx * k, (q.yR - q.yL) / (2 * HALF), q.s.rz * k), UP, new THREE.Vector3(-q.s.rz, 0, q.s.rx)).setPosition(q.s.x, (q.yL + q.yR) / 2, q.s.z); }
/** something that hangs from the vault or stands on the floor between two stations, `x` metres to the right of the road, `y` over the feet */
function between(h: Hall, k: number, x: number, y: number, size = 1, turn = 0): THREE.Matrix4 {
  const a = h.at[k], b = h.at[k + 1], p = lat(a, x), q = lat(b, x), z = new THREE.Vector3(q[0] - p[0], 0, q[1] - p[1]).normalize(), lean = (s: Station) => (s.yL + s.yR) / 2 + (s.yR - s.yL) / 2 * Math.max(-1, Math.min(1, x / s.W)), m = new THREE.Matrix4().makeBasis(new THREE.Vector3(z.z, 0, -z.x), UP, z);
  return m.multiply(new THREE.Matrix4().makeRotationY(turn)).multiply(new THREE.Matrix4().makeScale(size, size, size)).setPosition((p[0] + q[0]) / 2, (lean(a) + lean(b)) / 2 + y, (p[1] + q[1]) / 2);
}

const sky = (kind: HallKind, k: number) => kind === 'cells' ? k % 4 !== 3 : kind === 'air' ? k % 5 !== 4 : kind === 'dock' ? k % 6 === 3 : k % 5 === 2;
/** which module stands where: every kind has a rhythm of its own, and the two sides never show the same at once */
function moduleAt(kind: HallKind, k: number, sd: 1 | -1, no: number): string {
  const j = k + (sd > 0 ? 0 : 3) + no; if (kind === 'cells') return j % 7 === 3 ? 'wachkanzel' : j % 11 === 8 ? 'hafentor' : 'zellenwand'; if (kind === 'dock') return j % 5 === 1 ? 'hafenfenster' : j % 5 === 3 ? 'hafenfenster' : j % 5 === 4 ? 'zellenwand' : 'hafentor'; if (kind === 'air') return j % 6 === 4 ? 'hafenfenster' : 'algenorgel'; return j % 6 === 2 ? 'hafentor' : j % 6 === 5 ? 'wachkanzel' : 'werkwand';
}

interface Out { td: TrackData; skins: Pick<BuildingSet, 'solid' | 'open'>; group: THREE.Group; keep: <T extends { dispose(): void }>(d: T) => T; /** hides a thing beyond `far` metres */ stay: (m: THREE.Object3D, x: number, z: number, far: number) => void }
const CHUNK = 8;

/** Puts the halls up. Returns what moves the cranes of the docks (`t` in seconds, only those within sight of `eye`), or null where a course has no halls. */
export function buildHalls(o: Out): ((t: number, eye?: THREE.Vector3) => void) | null {
  const { td } = o, halls = stationHalls(td), cranes: Crane[] = []; if (!halls.length || !kitPart('zellenwand')) return null; const root = new THREE.Group(); root.name = 'Block 07'; o.group.add(root);
  // height above the foot of the wall tells how much of the lamps a corner sees: most under the roof and right over the light along the floor
  const y: N = positionGeometry.y, fall: N = exp(max(float(22.5).sub(y), 0).mul(-0.13)).mul(0.85).add(exp(max(y.sub(0.8), 0).mul(-0.42)).mul(0.62)).add(0.2).mul(smoothstep(-3, 0, y)), wallSkins = {} as Record<HallKind, THREE.Material>; for (const k of Object.keys(LAMP) as HallKind[]) wallSkins[k] = o.keep(litSkin(o.skins.solid, vec3(uniform(new THREE.Color(...LAMP[k]))).mul(fall)));
  const sweep = o.keep(litSkin(o.skins.solid, attribute('aLit', 'vec3'))); sweep.side = THREE.DoubleSide; const outer = o.skins.open ?? o.skins.solid, lampAt: THREE.Matrix4[] = [];
  halls.forEach((h, no) => {
    const L = LAMP[h.kind], last = h.at.length - 1, tone = (k: number): P3 => [L[0] * k, L[1] * k, L[2] * k], open = new Set<string>();
    for (let c = 0; c < last; c += CHUNK) {
      const to = Math.min(last, c + CHUNK), parts = new Map<string, THREE.Matrix4[]>(), add = (part: string, m: THREE.Matrix4) => { const l = parts.get(part); if (l) l.push(m); else parts.set(part, [m]); }, hub = h.at[Math.floor((c + to) / 2)].s;
      for (let k = c; k < to; k++) {
        for (const sd of [1, -1] as const) { const part = moduleAt(h.kind, k, sd, no); add(part, wallMatrix(h, k, sd)); if (part === 'hafenfenster') open.add(`${k},${sd}`); }
        if (k > 0) add('hallenbogen', archMatrix(h.at[k])); if (sky(h.kind, k)) { const a = h.at[k], b = h.at[k + 1], m = between(h, k, 0, crown(0) + 0.95), e = m.elements, l = Math.hypot(b.s.x - a.s.x, b.s.z - a.s.z) / MODULE; for (let q = 8; q < 11; q++) e[q] *= l; e[9] = ((b.yL + b.yR) - (a.yL + a.yR)) / 2 / MODULE; add('oberlicht', m); }
        const room = Math.min(h.at[k].W - h.at[k].s.hw, h.at[k + 1].W - h.at[k + 1].s.hw), sd = (k + no) % 2 ? 1 : -1;
        if (h.kind === 'dock') { // a crane runs over three modules on one side, over the next three on the other
          const g = Math.floor(k / 3), side = (g + no) % 2 ? 1 : -1, near = Math.min(...[0, 1, 2, 3].map(j => h.at[Math.min(last, g * 3 + j)].W)), x = side * (near - 8.6), high = crown((near - 8.6) / near) - 2.6; add('kranbahn', between(h, k, x, high));
          if (k % 3 === 1 && k + 1 < last) { const K = kitPart('haengekapsel')!, m = new THREE.Mesh(K.geometry, wallSkins.dock); m.name = 'haengekapsel'; m.receiveShadow = true; m.matrixAutoUpdate = false; root.add(m); cranes.push({ m, h, k, x, y: high, beat: h2(k, no) * 6.28 }); o.stay(m, hub.x, hub.z, 1000); }
        }
        if ((h.kind === 'dock' || h.kind === 'works') && room > 12 && h2(k + no * 31, 7) < 0.42 && k > 0 && k < last - 1) add('containerstapel', between(h, k, -sd * (Math.max(h.at[k].s.hw, h.at[k + 1].s.hw) + 6.2), 0, 0.6, (h2(k, 9) - 0.5) * 0.5));
      }
      if (c === 0) add('hallenschott', archMatrix(h.at[0])); if (to === last) add('hallenschott', archMatrix(h.at[last]));
      for (const [part, list] of parts) { const K = kitPart(part); if (!K) continue; const m = o.keep(new THREE.InstancedMesh(K.geometry, wallSkins[h.kind], list.length)); list.forEach((q, i) => m.setMatrixAt(i, q)); m.name = part; m.receiveShadow = true; m.castShadow = part === 'hallenschott'; m.computeBoundingSphere(); root.add(m); o.stay(m, hub.x, hub.z, part === 'hallenschott' ? 3000 : 1150); }
      // ---- roof from inside and from outside, floor beside the road, the belly
      const inner = new Sheets(), shell = new Sheets(), rows = h.at.slice(c, to + 1), us = (q: Station) => [-1, -0.94, -0.82, -0.64, -0.42, -SKY / q.W, SKY / q.W, 0.42, 0.64, 0.82, 0.94, 1], roof = (q: Station, x: number, up: number): P3 => { const u = x / q.W, p = lat(q, x); return [p[0], (q.yL + q.yR) / 2 + (q.yR - q.yL) / 2 * Math.max(-1, Math.min(1, u)) + up, p[1]]; };
      inner.grid(rows.map(q => us(q).map(u => roof(q, u * q.W, crown(u) + 0.9))), (r, i) => (r + c + i) % 3 === 0 ? SHEET3 : (i + Math.floor((r + c) / 2)) % 4 === 1 ? DARK : SHEET2, (_, i) => tone(i < 2 || i > 9 ? 0.62 : 0.46), (r, i) => i === 5 && sky(h.kind, r + c));
      for (const u of [-0.82, -0.53, 0.53, 0.82]) inner.grid(rows.map(q => ([[-0.34, 0.9], [-0.34, 0.1], [0.34, 0.1], [0.34, 0.9]] as const).map(([x, up]) => roof(q, u * q.W + x, crown(u) + up))), () => SHEET3, (_, i) => tone(i === 1 || i === 2 ? 0.55 : 0.4)); // (purlins under the sheets, two mains and a bundle of cables)
      for (const [u, rad, drop] of [[-0.68, 0.78, 0.5], [0.66, 0.3, -0.1], [0.69, 0.3, -0.1], [0.3, 0.2, -0.3]] as const) inner.pipe(rows.map(q => ({ p: roof(q, u * q.W, crown(u) - drop), r: [q.s.rx, q.s.rz] as const })), rad, x => rad > 0.5 ? ((x + c) % 3 === 1 ? OCHRE : SHEET) : DARK, tone(0.5));
      for (const sd of [1, -1] as const) {
        const fine: { q: Station; s: Sample; f: number }[] = []; for (let k = c; k < to; k++) for (let j = 0; j < 4; j++) fine.push({ q: h.at[k], s: td.main.samples[(h.at[k].i + j * 2) % td.main.samples.length], f: j / 4 }); fine.push({ q: h.at[to], s: h.at[to].s, f: 0 });
        const edge = (s: Sample, x: number, drop: number): P3 => [s.x + s.rx * sd * x, s.y + s.ramp - sd * s.hw * s.bank - drop, s.z + s.rz * sd * x], width = (e: { q: Station; f: number }) => { const n = h.at.indexOf(e.q); return e.q.W + ((h.at[n + 1]?.W ?? e.q.W) - e.q.W) * e.f; };
        inner.grid(fine.map(e => [edge(e.s, e.s.hw - 0.6, 0.5), edge(e.s, e.s.hw + 0.7, 0.1), edge(e.s, e.s.hw + 1.9, 0.1), edge(e.s, e.s.hw + 2.5, 0.1), edge(e.s, Math.max(e.s.hw + 4, width(e) + 0.6), 0.1)]), (r, i) => i === 2 ? OCHRE : Math.floor(r / 2) % 5 === 0 ? DARK : SHEET3, (_, i) => tone(i === 4 ? 0.8 : 0.5));
      }
      const wall = 6.5, out = (q: Station, g = 0): P3[] => [roof(q, -(q.W + wall - 0.3 + g), -5.4), roof(q, -(q.W + wall + g), 20.4 + g * 0.4), roof(q, -(q.W + 2.4 + g * 0.7), 26.4 + g), ...[-0.72, -0.42].map(u => roof(q, u * q.W, crown(u) + 3.1 + g)), roof(q, -SKY - 0.7, crown(0) + 3.1 + g), roof(q, SKY + 0.7, crown(0) + 3.1 + g), ...[0.42, 0.72].map(u => roof(q, u * q.W, crown(u) + 3.1 + g)), roof(q, q.W + 2.4 + g * 0.7, 26.4 + g), roof(q, q.W + wall + g, 20.4 + g * 0.4), roof(q, q.W + wall - 0.3 + g, -5.4), roof(q, 0, -6.2), roof(q, -(q.W + wall - 0.3 + g), -5.4)];
      shell.grid(rows.map(q => out(q)), (r, i) => i > 10 ? DARK : i === 1 || i === 9 ? SHEET3 : (r + c) % 4 === 0 ? SHEET2 : SHEET, () => [0, 0, 0], (r, i) => (i === 5 && sky(h.kind, r + c)) || (i === 0 && open.has(`${r + c},-1`)) || (i === 10 && open.has(`${r + c},1`)));
      for (const sd of [1, -1]) shell.grid(rows.map(q => [roof(q, sd * (SKY - 0.1), crown(0) + 0.9), roof(q, sd * (SKY + 0.7), crown(0) + 3.1)]), () => DARK, () => [0, 0, 0], r => !sky(h.kind, r + c)); // (the thickness of the roof round a skylight)
      // what makes the outside a building and not a tube: a frame at every arch, bands of windows, mains over the roof, fans that carry the heat away
      for (const q of c ? rows.slice(1) : rows) { const rib = ([[-1.05, 0], [-0.8, 0.62], [0.8, 0.62], [1.05, 0]] as const).map(([o, g]) => out(q, g).slice(0, 12).map(([x, y, z]): P3 => [x + q.s.tx * o, y, z + q.s.tz * o])); shell.grid(rib, () => SHEET3, () => [0, 0, 0]); }
      rows.slice(0, -1).forEach((q, r) => { const b = rows[r + 1]; for (const sd of [1, -1]) if (!open.has(`${r + c},${sd}`)) for (const [y0, y1] of [[7.4, 7.9], [14.2, 15.1]]) { const P = (s: Station, y: number) => roof(s, sd * (s.W + wall - 0.3 + 0.3 * (y + 5.4) / 25.8 + 0.07), y), mixed = (y: number, f: number): P3 => { const A = P(q, y), B = P(b, y); return [A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f, A[2] + (B[2] - A[2]) * f]; }; shell.grid([0.14, 0.44, 0.56, 0.86].map(f => [mixed(y0, f), mixed(y1, f)]), x => x === 1 || h2(r + c, sd + x + y0) < 0.3 ? DARK : GLOW, () => [0, 0, 0]); } });
      for (const [u, rad] of [[-0.57, 0.62], [0.57, 0.4], [0.61, 0.4]]) shell.pipe(rows.map(q => ({ p: roof(q, u * q.W, crown(u) + 4.1), r: [q.s.rx, q.s.rz] as const })), rad, x => (x + c) % 4 === 2 ? OCHRE : SHEET2, [0, 0, 0], 8);
      { const K = kitPart('kuehlfaecher'), list: THREE.Matrix4[] = []; for (let k = c; k < to; k++) if ((k + no * 2) % 5 === 2) { const u = (k + no) % 2 ? 0.3 : -0.3, size = 0.42 + 0.12 * h2(k, 5); list.push(between(h, k, u * h.at[k].W, crown(u) + 1.7 - (K?.geometry.boundingBox?.min.y ?? 0) * size, size, (h2(k, 6) - 0.5) * 2)); } /* (its foot ends inside of the roof and does not hang into the hall) */ if (K && list.length) { const m = o.keep(new THREE.InstancedMesh(K.geometry, o.skins.solid, list.length)); list.forEach((q, i) => m.setMatrixAt(i, q)); m.name = 'kuehlfaecher'; m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); root.add(m); o.stay(m, hub.x, hub.z, 1800); } }
      for (const [g, mat, far, cast] of [[inner.done(), sweep, 1150, false], [shell.done(), outer, 4200, true]] as const) { if (!g) continue; const m = new THREE.Mesh(o.keep(g), mat); m.name = cast ? 'Hallenhülle' : 'Hallendach'; m.castShadow = cast; m.receiveShadow = true; root.add(m); o.stay(m, hub.x, hub.z, far); }
    }
    // the ceiling is solid, and every second arch carries a lamp that lights the racers (raceLights.ts looks for the name)
    for (let k = 0; k < last; k++) { const a = h.at[k], b = h.at[k + 1], i = (a.i + STEP / 2) % td.main.samples.length, low = Math.min(a.yL + a.yR, b.yL + b.yR) / 2; (td.overheads ??= []).push({ idx: i, y0: low + WALL + 3.6, y1: low + WALL + RISE + 5, half: MODULE / 2 + 0.3 }); if (k) lampAt.push(new THREE.Matrix4().makeBasis(new THREE.Vector3(a.s.rx, 0, a.s.rz), UP, new THREE.Vector3(-a.s.rz, 0, a.s.rx)).setPosition(...roofPoint(a, (k % 2 ? 0.34 : -0.34) * a.W))); }
  });
  corridors(o, root, sweep);
  if (lampAt.length) { const g = o.keep(new THREE.BoxGeometry(2.6, 0.24, 0.9)), m = o.keep(new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.32, 1.05) })), l = o.keep(new THREE.InstancedMesh(g, m, lampAt.length)); l.name = 'vaultLamp'; lampAt.forEach((q, i) => l.setMatrixAt(i, q)); l.computeBoundingSphere(); root.add(l); }
  const move = (t: number, eye?: THREE.Vector3) => { for (const c of cranes) if (t === 0 || !eye || (c.h.at[c.k].s.x - eye.x) ** 2 + (c.h.at[c.k].s.z - eye.z) ** 2 < 640 * 640) { slide(c, 0.82 * Math.sin(t * 0.12 + c.beat), 0.016 * Math.sin(t * 0.9 + c.beat * 3)); c.m.matrixWorldNeedsUpdate = true; } };
  move(0); return move;
}
interface Crane { m: THREE.Mesh; h: Hall; k: number; x: number; y: number; beat: number }
/** a capsule `f` modules away from the middle of its own, swinging by `swing` */
function slide(c: Crane, f: number, swing: number) {
  const g = c.k + 0.5 + f, k = Math.max(0, Math.min(c.h.at.length - 2, Math.floor(g))), a = c.h.at[k], b = c.h.at[k + 1], p = lat(a, c.x), q = lat(b, c.x), w = g - k, lean = (s: Station) => (s.yL + s.yR) / 2 + (s.yR - s.yL) / 2 * (c.x / s.W), dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz) || 1;
  c.m.matrix.makeBasis(new THREE.Vector3(dz / l, 0, -dx / l), UP, new THREE.Vector3(dx / l, 0, dz / l)).multiply(new THREE.Matrix4().makeRotationZ(swing)).setPosition(p[0] + dx * w, lean(a) + (lean(b) - lean(a)) * w + c.y, p[1] + dz * w);
}
/** The built tunnels between the halls are corridors: mains, a pipe and a line of light run along both walls, on the shoulder no racer reaches. */
function corridors(o: Out, root: THREE.Group, skin: THREE.Material) {
  const S = o.td.main.samples, warm = (k: number): P3 => [k, k * 0.86, k * 0.66]; for (let a = 0; a < S.length; a++) {
    if (!(S[a].roof > 0) || S[a].tun !== 1) continue; let b = a; while (b + 1 < S.length && S[b + 1].roof > 0 && S[b + 1].tun === 1) b++;
    const run = S.slice(a + 2, b - 1).filter((_, i) => i % 2 === 0), g = new Sheets(), at = (s: Sample, sd: number, inset: number, y: number): P3 => { const x = sd * (s.hw + TUNNEL_SHOULDER - inset); return [s.x + s.rx * x, s.y + s.ramp - x * s.bank + y, s.z + s.rz * x]; };
    for (const sd of [1, -1]) { for (const [inset, y, rad, p] of [[1.05, 5.9, 0.5, SHEET], [0.95, 7.2, 0.3, SHEET2], [0.75, 4.7, 0.13, OCHRE]] as const) g.pipe(run.map(s => ({ p: at(s, sd, inset, y), r: [s.rx, s.rz] as const })), rad, i => rad > 0.2 && (i + (sd > 0 ? 3 : 0)) % 7 === 0 ? DARK : p, warm(0.55)); g.grid(run.map(s => [at(s, sd, 0.3, 2.3), at(s, sd, 0.3, 2.75)]), i => i % 5 === 4 ? DARK : GLOW, () => [0, 0, 0]); }
    const geo = g.done(), mid = S[(a + b) >> 1]; if (geo) { const m = new THREE.Mesh(o.keep(geo), skin); m.name = 'Gangleitungen'; m.receiveShadow = true; root.add(m); o.stay(m, mid.x, mid.z, 900); } a = b;
  }
}
const roofPoint = (q: Station, x: number): [number, number, number] => { const p = lat(q, x), u = x / q.W; return [p[0], (q.yL + q.yR) / 2 + (q.yR - q.yL) / 2 * u + crown(u) - 1.15, p[1]]; };
/** pools of light on the road under every arch, for `pools` in courses/pipeworks.ts */
export function hallPools(td: TrackData): { i: number; x: number; r: number; c: [number, number, number]; beat: boolean }[][] { return stationHalls(td).map(h => h.at.slice(1, -1).flatMap((q, k) => ([1, -1] as const).map(sd => { const L = LAMP[h.kind], v = 0.15 + 0.05 * h2(q.i, sd); return { i: q.i, x: sd * q.s.hw * (k % 2 ? 0.34 : 0.6), r: 19, c: [L[0] * v, L[1] * v, L[2] * v] as [number, number, number], beat: false }; }))); }
