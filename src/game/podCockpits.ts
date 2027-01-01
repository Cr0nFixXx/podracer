// Cockpits: the gondola the pilot sits in. One design per pod (DESIGNS), built from a small kit of shared parts.
// Geometry only (merged per material key, cached) – no materials, no three/webgpu (bundled into the node CI).
//
// Conventions (cockpit-local space): +z = forward (towards the engines), +y = up, origin = cockpit centre.
//   The physical envelope of a cockpit is fixed by its layout (hw, len): nothing may hang lower than -(0.68·hw + 0.14).
//   `detail`: 0 = lite (Gegner below Ultra: silhouette + simple pilot) · 1 = full · 2 = ultra extras.
//   The pilot's head, torso and upper arms go into `pilot` (the cockpit camera hides them); forearms and hands stay in `parts`.
import * as THREE from 'three';
import { jointArm, winding } from './podCoils';
import { cableWinches } from './podMechanics';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { PilotHead } from './data';
import { PartBuilder, M4, boltRing, cyl, foil, lathe, loft, loftRim, prof, rbox, sectionPoint, sphere, torus, tube, type MatKey, type Section } from './podKit';
import type { BreakPart } from './podParts';
import type { PodLayout } from './podLayouts';
import { ALLOY, forge, forgeLevel, plate, studs, sweep, type Feat } from './forge';
import { cast, type CastStep } from './forge/cast';
import { GaugeSheet } from './gauges';
import { buildConsole } from './podConsoles';
import { GLOVE, forgeArm, forgeGlove, forgeHelmet, forgeLever, forgeTorso } from './pilotForge';
import { forgeHead } from './pilotHeads';

export type CockpitDetail = 0 | 1 | 2;
export interface CockpitInfo {
  /** centre of the pilot's head */ head: THREE.Vector3;
  /** where the cockpit camera sits (inside the head) */ eye: THREE.Vector3;
  /** left / right control-cable anchor */ anchors: [THREE.Vector3, THREE.Vector3];
}
export interface ArmRig { shoulder: THREE.Vector3; elbow: THREE.Vector3; hand: THREE.Vector3; pivot?: THREE.Vector3 }
export interface PilotRig { hip: THREE.Vector3; neck: THREE.Vector3; arms: ArmRig[]; yoke?: THREE.Vector3 }
/** A strut of the lift unit: its length (m) and where its upper end sits, which has to be in the hull. */
export interface Strut { long: number; end: THREE.Vector3 }
export interface CockpitGeo {
  rig: PilotRig;
  /** everything except the pilot's body */ parts: Map<string, THREE.BufferGeometry>;
  /** head, torso, upper arms */ pilot: Map<string, THREE.BufferGeometry>;
  /** live dash lamps (boost, heat, damage): one geometry of `lampCount` discs with LAMP_VERTS vertices each and a `color` attribute */
  lamps: THREE.BufferGeometry | null; lampCount: number;
  /** live instruments of the player's cockpit (gauges.ts), null where a design still has the plain dashboard */ gauges: THREE.BufferGeometry | null;
  /** Bruchteile of this cockpit (own geometry sets; the assembly decides whether they are separate meshes) */
  breakParts: BreakPart[];
  /** the struts between the lift unit and the hull, empty when the gondola has no carrier (`belly`) */ struts: Strut[];
  info: CockpitInfo;
}
/** vertices per lamp disc in `CockpitGeo.lamps` */
export const LAMP_VERTS = 12;

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const HALF = Math.PI / 2;

// ------------------------------------------------------------------ kit
/** Tub cross-section row: z (-0.5 rear .. 0.5 front, × len), half width, top height, bottom depth (× hw), super-ellipse exponent, opening 0..0.85 */
type Row = [number, number, number, number, number, number];
/** corner of a turned outline: radius, height, 1 = hard edge */
type Row3 = [number, number, (0 | 1)?];
interface Kit {
  /** design */ id: string; /** the pilot's eye, set with the pilot */ eye: THREE.Vector3; /** half width of the opening, set by `shell` */ wall: number;
  /** the stern stays open: a part from Blender closes it (`castIn`) */ tail?: boolean;
  rig?: PilotRig;
  pb: PartBuilder; pp: PartBuilder; hw: number; len: number; s: number; seg: number; d: CockpitDetail; head: PilotHead;
  /** fine parts only on full / ultra builds */ hi: boolean; ultra: boolean; /** what the triangle budget leaves for the outside: 0 everything · 1 no fasteners, no ribs · 2 the plain shell */ thrift: 0 | 1 | 2;
  lampAt: THREE.Vector3[]; lampN: THREE.Vector3; breaks: BreakPart[]; sheet: GaugeSheet | null; /** radius of the live lamps */ lampR: number; /** see CockpitGeo.struts */ struts: Strut[];
}
interface Tub { secs: Section[]; zA: number; zB: number; wMax: number; hBm: number; rimY: number; floorY: number; hip: THREE.Vector3; iB: number }
interface Pilot { head: THREE.Vector3; eye: THREE.Vector3; hands: THREE.Vector3[] }

function catmull(p0: number, p1: number, p2: number, p3: number, t: number) { const t2 = t * t, t3 = t2 * t; return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3); }
/** Cross-section at any place of a tub: `at` counts the rows from the stern. */
function station(T: Row[], hw: number, len: number, at: number): Section {
  const i = Math.max(0, Math.min(T.length - 2, Math.floor(at))), t = at - i, g = (j: number) => T[Math.max(0, Math.min(T.length - 1, j))];
  const f = (c: number) => catmull(g(i - 1)[c], g(i)[c], g(i + 1)[c], g(i + 2)[c], t);
  const e = t * t * (3 - 2 * t); const open = g(i)[5] + (g(i + 1)[5] - g(i)[5]) * e;
  return { z: f(0) * len, w: Math.max(0.02, f(1)) * hw, hT: Math.max(0.02, f(2)) * hw, hB: Math.max(0.02, f(3)) * hw, n: f(4), open: Math.max(0, Math.min(0.85, open)) };
}
/** Smoothly resample sparse rows into dense sections (scaled to metres). */
function resample(T: Row[], hw: number, len: number, perSpan: number): Section[] {
  const out: Section[] = [];
  for (let i = 0; i < T.length - 1; i++) for (let k = 0; k < perSpan; k++) out.push(station(T, hw, len, i + k / perSpan));
  const l = T[T.length - 1]; out.push({ z: l[0] * len, w: l[1] * hw, hT: l[2] * hw, hB: l[3] * hw, n: l[4], open: 0 });
  return out;
}

type Patch = (q: number, v: number, o: THREE.Vector3) => void;
/** Places for the fasteners along the border of a plate over q 0..1 and v0..v1. `out` as for `plate`. */
function rivets(F: Patch, v0: number, v1: number, out: 1 | -1, gap = 0.15) {
  const c = V(0, 0, 0), d = V(0, 0, 0), e = V(0, 0, 0), M: THREE.Matrix4[] = [], mid = (v0 + v1) / 2;
  const run = (q0: number, w0: number, q1: number, w1: number) => { let l = 0; F(q0, w0, c); for (let i = 1; i <= 6; i++) { F(q0 + (q1 - q0) * i / 6, w0 + (w1 - w0) * i / 6, d); l += c.distanceTo(d); c.copy(d); } return l; };
  const Lx = run(0, mid, 1, mid), Ly = run(0.5, v0, 0.5, v1); if (Lx < 0.16 || Ly < 0.16) return M; const iq = 0.022 / Lx, iv = 0.022 / Ly * (v1 - v0), eq = 1e-3, ev = (v1 - v0) * 1e-3;
  const put = (q: number, v: number) => { F(q + eq, v, d); F(q - eq, v, e); const T = d.clone().sub(e).normalize(); F(q, v + ev, d); F(q, v - ev, e); const N = T.clone().cross(d.clone().sub(e)).normalize().multiplyScalar(out); F(q, v, c); M.push(new THREE.Matrix4().makeBasis(T, N, T.clone().cross(N)).setPosition(c)); };
  const nq = Math.max(1, Math.round(Lx / gap)), nv = Math.max(1, Math.round(Ly / gap)); for (let i = 0; i <= nq; i++) for (const v of [v0 + iv, v1 - iv]) put(iq + (1 - 2 * iq) * i / nq, v); for (let i = 1; i < nv; i++) for (const q of [iq, 1 - iq]) put(q, v0 + iv + (v1 - v0 - 2 * iv) * i / nv);
  return M;
}
/** Outside of a tub from „Ultra“ on: forged panels with real joints on a dark frame, lines in a channel along the flank, fasteners.
 *  Every plate lies flush in the plain loft, so hull, sight lines and glass stay what they are. Joints and reliefs differ from racer to racer. */
function panelled(k: Kit, rows: Row[], secs: Section[], segC: number) {
  const { hw, len, pb } = k, th = 0.016, last = rows.length - 1, z0 = rows[0][0] * len, zr = (rows[last][0] - rows[0][0]) * len, lv = forgeLevel(), TAU = Math.PI * 2, seed = [...k.id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 997, 7);
  const thin = (v: number) => Math.max(0.006, v - th); pb.add('dark', loft((lv === 2 ? secs : secs.filter((_, i) => i % 2 === 0 || i === secs.length - 1)).map(s => ({ ...s, w: thin(s.w), hT: thin(s.hT), hB: thin(s.hB) })), lv === 2 ? segC : 26, 0, [!k.tail, true]));
  const at = (v: number) => station(rows, hw, len, Math.max(0, Math.min(last, v))), rim = (v: number) => (at(v).open ?? 0) * HALF, open = rows.map((r, i) => (r[5] > 0.001 ? i : -1)).filter(i => i >= 0), a = open.length ? open[0] - 1 : Math.floor(last / 2), b = open.length ? open[open.length - 1] + 1 : a;
  type Edge = (v: number) => number; const J = 0.0028, S = (q: number, v: number, o: THREE.Vector3) => { const s = at(v), [x, y] = sectionPoint(s, q); o.set(x, y, s.z); }, g: Edge = v => J / Math.max(0.08, at(v).w);
  const field = (e0: Edge, e1: Edge, v0: number, v1: number, feat: Feat[] = []) => {
    const dz = (v: number) => J / Math.max(0.02, Math.abs(at(v + 0.02).z - at(v - 0.02).z) / 0.04), a0 = v0 > 0 ? v0 + dz(v0) : v0 + 0.002, a1 = v1 < last ? v1 - dz(v1) : v1 - 0.002, p = (q: number, v: number) => e0(v) + g(v) + (e1(v) - e0(v) - 2 * g(v)) * q;
    const F = (q: number, v: number, o: THREE.Vector3) => S(p(q, v), v, o); pb.add('hull', plate(F, 0, 1, a0, a1, { th, bev: 0.0045, rad: 0.028, lift: -th, out: -1, feat, cell: lv === 2 ? 0.07 : 0.22, mode: 2, liv: (q, v) => [((p(q, v) / TAU) % 1 + 1) % 1, (at(v).z - z0) / zr] }).skin);
    const M = k.thrift ? [] : rivets(F, a0, a1, -1, lv === 2 ? 0.15 : 0.21); if (M.length) pb.add('steel', studs(M, 0.0062, lv === 2 ? 7 : 5));
  };
  const most = Math.max(...rows.map(r => r[5])) * HALF, A = Math.max(1.12 + (seed % 5) * 0.06, most + 0.3), B = Math.max(A + 0.5, 2.12 + (seed % 3) * 0.09), ch = 0.032, up: Edge = v => A - ch / at(v).w, down: Edge = v => A + ch / at(v).w, low: Edge = () => B, neg = (e: Edge): Edge => v => -e(v);
  const gills: Feat = { k: 'louver', x0: 0.24, x1: 0.76, y0: 0.24, y1: 0.76, d: 0.011, n: 4 + seed % 4 }, lid: Feat = { k: 'groove', x0: 0.3, x1: 0.7, y0: 0.26 + (seed % 4) * 0.05, y1: 0.8, d: 0.0035, w: 0.007 }, ribs: Feat[] = (k.thrift ? [] : lv === 2 ? [0.18, 0.42, 0.66] : [0.2, 0.62]).map(x => ({ k: 'raise', x0: x, x1: x + 0.16, y0: 0.08, y1: 0.92, d: 0.006 }));
  const tail = a > 1.4 ? [0, a * (0.42 + (seed % 3) * 0.07), a] : [0, a], bow = last - b > 1.4 ? [b, b + (last - b) * (0.4 + (seed % 4) * 0.06), last] : [b, last], mid = [a, a + (b - a) * (0.45 + (seed % 3) * 0.06), b];
  const closed = (v0: number, v1: number, i: number, front: boolean) => { field(neg(up), up, v0, v1, i ? [lid] : front ? [] : []); for (const s of [1, -1]) { const e: [Edge, Edge] = s > 0 ? [down, low] : [neg(low), neg(down)]; field(e[0], e[1], v0, v1, !front && i === tail.length - 2 ? [gills] : []); } field(low, () => TAU - B, v0, v1, i ? ribs : []); };
  for (let i = 0; i < tail.length - 1; i++) closed(tail[i], tail[i + 1], i, false); for (let i = 0; i < bow.length - 1; i++) closed(bow[i], bow[i + 1], bow.length - 2 - i, true);
  if (open.length) for (let i = 0; i < 2; i++) { for (const s of [1, -1]) { field(s > 0 ? rim : neg(up), s > 0 ? up : neg(rim), mid[i], mid[i + 1]); field(s > 0 ? down : neg(low), s > 0 ? low : neg(down), mid[i], mid[i + 1], i === seed % 2 ? [{ ...lid, x0: 0.2, x1: 0.8 }] : []); } field(low, () => TAU - B, mid[i], mid[i + 1], ribs); }
  // the channel along each flank: three lines under clips
  const v0 = tail[tail.length - 2] + 0.25, v1 = bow[1] - 0.25, keys: MatKey[] = seed % 2 ? ['copper', 'chrome', 'rubber'] : ['rubber', 'copper', 'steel'];
  for (const s of [1, -1]) { keys.forEach((key, i) => { const n = lv === 2 ? 30 : 18; pb.add(key, sweep(Array.from({ length: n + 1 }, (_, j) => { const v = v0 + (v1 - v0) * j / n, q = at(v), [x, y] = sectionPoint({ ...q, w: thin(q.w) + 0.004, hT: thin(q.hT) + 0.004, hB: thin(q.hB) + 0.004 }, A + (i - 1) * 0.017 / q.w); return V(s * x, y, q.z); }), 0.0066, lv === 2 ? 8 : 6)); });
    const c = 7; for (let i = 0; i <= c; i++) { const v = v0 + (v1 - v0) * (i + 0.1) / (c + 0.2), q = at(v), [x, y] = sectionPoint(q, A), [x2, y2] = sectionPoint(q, A + 0.02), tilt = Math.atan2(y2 - y, x2 - x); pb.add('steel', rbox(0.062, 0.008, 0.022, 0.003), M4.trs(s * x, y, q.z, 0, 0, s * tilt)); } }
}

/** Body of revolution round the upright axis (saucer, drum) from „Ultra“ on: sector plates on a dark frame, every other row half a step on.
 *  `p` = outline [radius, height] from the middle of the belly over the outside to the rim, `sz` stretches it along the pod. */
function turnedPanels(k: Kit, p: [number, number][], n: number, sz: number) {
  if (k.thrift) n = Math.max(6, Math.round(n * 0.5)); const th = 0.018, lv = forgeLevel(), TAU = Math.PI * 2, J = 0.0028, top = Math.max(...p.map(q => q[1])), low = Math.min(...p.map(q => q[1])), mid = (top + low) / 2, acc = [0]; for (let i = 1; i < p.length; i++) acc.push(acc[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const frame = lathe(prof(p.map(([r, y], i): [number, number, (0 | 1)?] => [Math.max(0, r - (i === p.length - 1 ? 0 : th)), mid + (y - mid) * (1 - th / Math.max(0.1, (top - low) / 2)), 1])), lv === 2 ? 64 : 30, 0); frame.rotateX(-HALF); k.pb.add('dark', frame, M4.trs(0, 0, 0, 0, 0, 0, 1, 1, sz));
  for (let i = 0; i < p.length - 1; i++) {
    const [r0, y0] = p[i], [r1, y1] = p[i + 1], l = Math.hypot(r1 - r0, y1 - y0), e = J / l; if (l < (k.thrift ? 0.12 : 0.05)) continue; const c = r0 < 0.05 ? 4 : n; // (a strip that narrow lies under the edge guard)
    for (let j = 0; j < c; j++) {
      const u0 = (j + (i % 2) / 2) / c * TAU, w = TAU / c, F: Patch = (q, v, o) => { const r = r0 + (r1 - r0) * v, g = Math.min(0.2, J / Math.max(0.02, r)), u = u0 + g + (w - 2 * g) * q; o.set(Math.sin(u) * r, y0 + (y1 - y0) * v, Math.cos(u) * r * sz); }, a = r0 < 0.05 ? 0.06 : e;
      const feat: Feat[] = k.thrift ? [] : i === 2 && j % 3 === 0 && l > 0.2 ? [{ k: 'louver', x0: 0.26, x1: 0.74, y0: 0.24, y1: 0.76, d: 0.012, n: 5 }] : j % 4 === 1 && l > 0.2 ? [{ k: 'groove', x0: 0.2, x1: 0.8, y0: 0.2, y1: 0.8, d: 0.0035, w: 0.007 }] : [];
      k.pb.add('hull', plate(F, 0, 1, a, 1 - e, { th, bev: 0.0045, rad: 0.026, lift: -th, out: 1, feat, cell: lv === 2 ? 0.07 : 0.22, mode: 2, liv: (q, v) => [((u0 + w * q) / TAU % 1 + 1) % 1, (acc[i] + (acc[i + 1] - acc[i]) * v) / acc[acc.length - 1]] }).skin);
      const M = k.thrift ? [] : rivets(F, a, 1 - e, 1, lv === 2 ? 0.15 : 0.21); if (M.length) k.pb.add('steel', studs(M, 0.0066, lv === 2 ? 7 : 5));
    }
  }
}

/** Lofted tub: painted outer shell, dark inner shell and chrome rim around the opening. */
/** `rim` and `lining` = materials of the edge and the inside. A lining of its own gets frames along the walls instead of the painted panels. */
function shell(k: Kit, rows: Row[], rim: MatKey = 'chrome', lining: MatKey = 'interior'): Tub {
  const { hw, len } = k;
  const secs = resample(rows, hw, len, k.d === 0 ? 2 : k.seg >= 40 ? 6 : k.seg >= 28 ? 4 : 3);
  const segC = k.d === 0 ? 14 : Math.max(24, k.seg);
  if (forgeLevel() && k.thrift < 2 && rows.some(r => r[5] > 0.001) && rows[0][5] === 0 && rows[rows.length - 1][5] === 0) panelled(k, rows, secs, segC); else k.pb.add('hull', loft(secs, segC, 2, [!k.tail, true]));
  let iA = secs.findIndex(s => (s.open ?? 0) > 0.001) - 1, iB = secs.length - 1;
  for (let j = secs.length - 1; j >= 0; j--) if ((secs[j].open ?? 0) > 0.001) { iB = j + 1; break; }
  const hasOpen = iA >= -1 && secs.some(s => (s.open ?? 0) > 0.001);
  iA = Math.max(0, iA); iB = Math.min(secs.length - 1, iB);
  const th = 0.05 * hw + 0.02;
  const sub = hasOpen ? secs.slice(iA, iB + 1) : secs.slice(Math.floor(secs.length * 0.3), Math.floor(secs.length * 0.7) + 1);
  if (hasOpen) {
    const inner: Section[] = sub.map(s => ({ ...s, w: s.w - th, hT: s.hT - th, hB: s.hB - th }));
    k.pb.add(lining, loft(inner, segC, 0, [true, true], true));
    if (k.hi) k.pb.add(rim, loftRim(sub, inner, segC));
    if (k.ultra && k.id !== 'gasvaro') for (const j of [0.16, 0.36, 0.56, 0.76].map(f => Math.round(f * (inner.length - 1)))) for (const sd of [-1, 1]) { // frames from the edge down to the floor, a stringer between them
      const s = inner[j], n = s.n ?? 2.4, at = (a: number, d: number) => V(sd * (s.w - d) * Math.abs(Math.cos(a)) ** (2 / n), (Math.sin(a) > 0 ? s.hT - d : s.hB - d) * Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** (2 / n), s.z), top = Math.max(0.1, Math.PI / 2 * (1 - (s.open ?? 0.5)) - 0.05);
      k.pb.add('steel', tube(Array.from({ length: 9 }, (_, i) => at(top - i / 8 * (top + 1.2), 0.012)), 0.0125, 20, 8)); for (const a of [top - 0.12, 0, -0.55]) { const p = at(a, 0.02); k.pb.add('chrome', cyl(0.009, 0.009, 0.012, 6).rotateZ(HALF), M4.t(p.x, p.y, p.z)); }
    }
  }
  const zA = sub[0].z, zB = sub[sub.length - 1].z; let wMax = 0, hBm = 0; for (const s of sub) { wMax = Math.max(wMax, s.w); hBm = Math.max(hBm, s.hB); }
  const mid = sub[Math.floor(sub.length / 2)];
  const rimY = mid.hT * Math.pow(Math.cos(((mid.open ?? 0.5) * Math.PI) / 2), 2 / (mid.n ?? 2.4));
  const floorY = -(mid.hB - th); k.wall = wMax - th;
  return { secs, zA, zB, wMax, hBm, rimY, floorY, hip: V(0, floorY * 0.5, zA + (zB - zA) * 0.4), iB };
}

/** Two rails that carry the seat on the floor of the tub (3ZX). The cushion used to end 6 to 18 cm above it, pilot and seat hung in the air. */
function pedestal(k: Kit, hip: THREE.Vector3, floorY: number) {
  const top = hip.y - 0.105, h = top - floorY + 0.012; if (!k.hi || h < 0.03) return;
  for (const sd of [-1, 1]) k.pb.add('dark', rbox(0.05, h, 0.38, 0.008), M4.t(hip.x + sd * 0.17, top - h / 2, hip.z + 0.06));
}

/** Padded bucket seat with headrest. */
/** `low` = a reclined seat under a closed canopy: it ends at the shoulders. With its head rest it stood out through the glass and the deck (Stiletto, 31.12.2026). */
function seat(k: Kit, hip: THREE.Vector3, lean = 0, low = false) {
  const m = (x: number, y: number, z: number, rx: number) => M4.trs(hip.x + x, hip.y + y, hip.z + z, rx - lean, 0, 0);
  k.pb.add('leather', rbox(0.56, 0.12, 0.5, 0.05), m(0, -0.06, 0.08, 0));
  const back = low ? 0.19 : 0.3; k.pb.add('leather', rbox(0.56, low ? 0.44 : 0.7, 0.12, 0.06), m(0, back * Math.cos(lean), -0.2 - back * Math.sin(lean), -0.15));
  if (k.hi && !low) k.pb.add('leather', rbox(0.3, 0.2, 0.12, 0.05), m(0, 0.78 * Math.cos(lean), -0.27 - 0.78 * Math.sin(lean), -0.15));
  if (k.ultra) {
    // The works racer has a bolted bucket, side bolsters and a five-point harness. It is visible in the cockpit camera.
    for (const sd of [-1, 1]) {
      k.pb.add('leather', rbox(0.085, 0.17, 0.43, 0.034), m(sd * 0.303, 0.13, 0.06, 0));
      k.pb.add('dark', rbox(0.043, 0.044, 0.59, 0.009), m(sd * 0.252, -0.045, 0.01, 0));
      k.pb.add('steel', rbox(0.058, 0.04, 0.42, 0.008), m(sd * 0.304, 0.055, 0.035, 0));
      for (const zz of [-0.12, 0, 0.12]) k.pb.add('chrome', cyl(0.011, 0.014, 0.022, 6).rotateZ(HALF), m(sd * 0.344, 0.177, 0.055 + zz, 0));
      k.pb.add('rubber', rbox(0.068, 0.29, 0.027, 0.01), m(sd * 0.143, 0.401 * Math.cos(lean), -0.04, -0.3));
    }
    k.pb.add('rubber', rbox(0.083, 0.24, 0.029, 0.01), m(0, 0.224, 0.23, -0.12));
    k.pb.add('steel', rbox(0.085, 0.069, 0.033, 0.01), m(0, 0.264, 0.251, -0.12));
    k.pb.add('glow', rbox(0.032, 0.011, 0.008), m(0.025, 0.268, 0.269, -0.12));
    k.pb.add('chrome', rbox(0.15, 0.022, 0.024, 0.006), m(0, 0.108, 0.196, -0.25));
  }
  if (k.seg >= 24 && !low) for (const sd of [-1, 1]) {
    const x = 0.244 * sd;
    k.pb.add('steel', tube([V(x, 0.027, -0.164), V(x, 0.495, -0.238), V(x * 0.52, 0.75, -0.309)], 0.021, 9, 5), m(0, 0, 0, 0));
    k.pb.add('dark', rbox(0.078, 0.159, 0.246), m(x, 0.47, -0.19, -0.15));
    if (k.ultra) for (let j = 0; j < 4; j++) k.pb.add('chrome', cyl(0.016, 0.016, 0.021, 6), m(x, 0.125 + j * 0.09, -0.289 - j * 0.013, HALF));
  }
}

/** Pilot figure. `lean` > 0 = leaning back (rad). `reach` = hand targets in cockpit space (default: on the control levers). */
function pilot(k: Kit, hip: THREE.Vector3, lean = 0, reach?: [THREE.Vector3, THREE.Vector3]): Pilot {
  const s = k.s, lite = k.d === 0, pp = k.pp;
  pp.joint = 1;
  const base = new THREE.Matrix4().compose(hip, new THREE.Quaternion().setFromEuler(new THREE.Euler(-lean, 0, 0)), V(s, s, s));
  const at = (m: THREE.Matrix4) => base.clone().multiply(m);
  const W = (p: THREE.Vector3) => p.clone().applyMatrix4(base);
  if (k.ultra) forgeTorso(pp, at, k.id !== 'gasvaro'); // six engines leave no room for the finest suit
  const torso = k.ultra ? null : lathe(prof([[0, 0], [0.16, 0, 1], [0.19, 0.12], [0.21, 0.32], [0.19, 0.44], [0.12, 0.52], [0.06, 0.56], [0, 0.57]]), lite ? 8 : 18, 0);
  if (torso) { torso.rotateX(-HALF); torso.scale(1.15, 1, 0.82); pp.add('suit', torso, at(M4.trs(0, 0, 0, 0.22, 0, 0))); }
  if (!lite && torso) {
    for (const sd of [-1, 1]) pp.add('leather', rbox(0.05, 0.5, 0.02, 0.01), at(M4.trs(sd * 0.09, 0.27, 0.19, 0.22, 0, sd * 0.12)));
    pp.add('chrome', cyl(0.035, 0.035, 0.02, 10), at(M4.trs(0, 0.25, 0.205, HALF + 0.22, 0, 0)));
    // Session 20: collar ring, shoulder pads and a chest unit
    pp.add('leather', torus(0.075, 0.03, 8, 18), at(M4.trs(0, 0.56, 0.12, HALF - 0.25, 0, 0)));
    for (const sd of [-1, 1]) pp.add('dark', sphere(0.1, 10, 6, 0, Math.PI * 2, 0, HALF), at(M4.trs(sd * 0.225, 0.47, 0.085, 0, 0, sd * -0.5, 1.1, 0.7, 1.2)));
    pp.add('dark', rbox(0.15, 0.1, 0.04, 0.012), at(M4.trs(0, 0.4, 0.2, 0.22, 0, 0)));
    pp.add('glow', rbox(0.05, 0.02, 0.012, 0.004), at(M4.trs(-0.03, 0.42, 0.224, 0.22, 0, 0)));
  }
  const head = V(0, 0.71, 0.17), kind = k.head, hs = lite ? 8 : 16, hr = lite ? 6 : 12;
  pp.joint = 2;
  const rig: PilotRig = { hip, neck: W(V(0, 0.562, 0.127)), arms: [] };
  k.rig = rig;
  if (k.ultra) forgeHead(pp, at, head, kind, k.id);
  else if (kind === 'snout') { // elongated predatory snout, swept brow horns, leather cap, big goggles
    pp.add('skin', sphere(0.115, hs, hr), at(M4.trs(head.x, head.y, head.z + 0.03, 0.18, 0, 0, 0.88, 0.92, 1.38)));
    pp.add('leather', sphere(0.124, hs, lite ? 5 : 10, 0, Math.PI * 2, 0, Math.PI * 0.55), at(M4.trs(head.x, head.y + 0.02, head.z - 0.02, -0.3, 0, 0, 0.94, 0.95, 1.15)));
    for (const sd of [-1, 1]) {
      pp.add('leather', cyl(0.012, 0.032, 0.14, lite ? 5 : 7), at(M4.trs(head.x + sd * 0.085, head.y + 0.09, head.z - 0.06, -0.75, 0, sd * -0.35)));
      if (!lite) pp.add('chrome', cyl(0.048, 0.052, 0.05, 12), at(M4.trs(head.x + sd * 0.058, head.y + 0.035, head.z + 0.13, HALF, 0, 0)));
      pp.add('glow', sphere(0.038, lite ? 6 : 10, lite ? 4 : 8), at(M4.trs(head.x + sd * 0.058, head.y + 0.035, head.z + 0.15, 0, 0, 0, 1, 0.8, 0.45)));
    }
  } else if (kind === 'crest') { // tall swept cranial fin, twin trailing head-tails, wrap visor
    pp.add('skin', sphere(0.112, hs, hr), at(M4.trs(head.x, head.y, head.z, -0.25, 0, 0, 0.9, 1.15, 1.25)));
    pp.add('suit', rbox(0.045, 0.14, 0.24, 0.018), at(M4.trs(head.x, head.y + 0.11, head.z - 0.06, -0.35, 0, 0)));
    for (const sd of [-1, 1]) pp.add('skin', tube([V(head.x + sd * 0.08, head.y + 0.02, head.z - 0.06), V(head.x + sd * 0.11, head.y - 0.1, head.z - 0.18), V(head.x + sd * 0.09, head.y - 0.24, head.z - 0.22)], 0.032, lite ? 4 : 8, lite ? 5 : 7), base);
    pp.add('visor', sphere(0.118, hs, lite ? 4 : 8, 0, Math.PI, Math.PI * 0.25, Math.PI * 0.32), at(M4.trs(head.x, head.y + 0.02, head.z + 0.02, 0, 0, 0, 1.02, 0.9, 1.05)));
  } else if (kind === 'aero') { // full-face armoured aero helmet, dorsal fin, glowing visor line
    pp.add('suit', sphere(0.138, hs, hr), at(M4.trs(head.x, head.y + 0.015, head.z, 0, 0, 0, 0.98, 1.06, 1.22)));
    pp.add('dark', rbox(0.04, 0.09, 0.26, 0.012), at(M4.trs(head.x, head.y + 0.13, head.z - 0.05, -0.2, 0, 0)));
    pp.add('visor', sphere(0.141, hs, lite ? 4 : 8, 0, Math.PI, Math.PI * 0.28, Math.PI * 0.34), at(M4.trs(head.x, head.y + 0.015, head.z + 0.015, 0, 0, 0, 1.0, 0.95, 1.2)));
    pp.add('glow', rbox(0.16, 0.016, 0.02, 0.004), at(M4.t(head.x, head.y + 0.02, head.z + 0.165)));
  } else if (kind === 'dome') { // broad pressurised dome helmet, rangefinder bar, twin antennae
    pp.add('chrome', sphere(0.136, hs, hr), at(M4.trs(head.x, head.y + 0.01, head.z, 0, 0, 0, 1.12, 0.96, 1.08)));
    pp.add('dark', rbox(0.24, 0.065, 0.09, 0.016), at(M4.t(head.x, head.y + 0.025, head.z + 0.11)));
    pp.add('glow', rbox(0.2, 0.026, 0.02, 0.005), at(M4.t(head.x, head.y + 0.025, head.z + 0.156)));
    if (!lite) for (const sd of [-1, 1]) pp.add('steel', cyl(0.008, 0.012, 0.16, 6), at(M4.trs(head.x + sd * 0.13, head.y + 0.11, head.z - 0.02, -0.3, 0, sd * -0.2)));
  } else if (kind === 'maul') { // Ursk: broad furry head, round ears, short muzzle, leather cap, small goggles
    pp.add('skin', sphere(0.135, hs, hr), at(M4.trs(head.x, head.y, head.z, 0, 0, 0, 1.1, 1, 1.05)));
    pp.add('skin', sphere(0.07, lite ? 6 : 10, lite ? 4 : 8), at(M4.trs(head.x, head.y - 0.04, head.z + 0.115, 0, 0, 0, 1, 0.8, 1)));
    pp.add('dark', sphere(0.022, 6, 4), at(M4.t(head.x, head.y - 0.025, head.z + 0.185)));
    pp.add('leather', sphere(0.142, hs, lite ? 5 : 10, 0, Math.PI * 2, 0, Math.PI * 0.42), at(M4.trs(head.x, head.y + 0.005, head.z - 0.01, -0.3, 0, 0, 1.1, 1.02, 1.08)));
    for (const sd of [-1, 1]) {
      pp.add('skin', sphere(0.045, lite ? 6 : 8, lite ? 4 : 6), at(M4.trs(head.x + sd * 0.11, head.y + 0.105, head.z - 0.01, 0, 0, 0, 1, 1, 0.5)));
      pp.add('visor', sphere(0.034, lite ? 6 : 10, lite ? 4 : 8, 0, Math.PI * 2, 0, HALF), at(M4.trs(head.x + sd * 0.056, head.y + 0.04, head.z + 0.122, HALF, 0, 0, 1, 0.5, 1)));
      if (!lite) pp.add('chrome', torus(0.036, 0.008, 5, 12), at(M4.t(head.x + sd * 0.056, head.y + 0.04, head.z + 0.128)));
    }
  } else if (kind === 'veil') { // Nerai: tall slender skull, glassy sail crest, dark eye band, two long trailing tendrils, neck ring
    pp.add('skin', sphere(0.108, hs, hr), at(M4.trs(head.x, head.y + 0.02, head.z, -0.15, 0, 0, 0.86, 1.28, 1.05)));
    pp.add('visor', sphere(0.112, hs, lite ? 4 : 8, 0, Math.PI, Math.PI * 0.32, Math.PI * 0.2), at(M4.trs(head.x, head.y + 0.03, head.z + 0.012, 0, 0, 0, 0.9, 1.1, 1.08)));
    pp.add('glass', fin([[-0.02, 0], [0.16, 0], [0.02, 0.24], [-0.2, 0.2]], 0.012), at(M4.t(head.x, head.y + 0.12, head.z - 0.04)));
    for (const sd of [-1, 1]) pp.add('skin', tube([V(head.x + sd * 0.07, head.y + 0.06, head.z - 0.07), V(head.x + sd * 0.1, head.y - 0.08, head.z - 0.2), V(head.x + sd * 0.07, head.y - 0.3, head.z - 0.26)], 0.02, lite ? 4 : 8, lite ? 4 : 6), base);
    if (!lite) pp.add('chrome', torus(0.085, 0.01, 5, 16), at(M4.trs(head.x, head.y - 0.1, head.z, HALF, 0, 0)));
  } else if (kind === 'horn') { // Brakkan: broad skull, bony brow plate, two forward-curving horns, steel jaw guard, small glowing eyes
    pp.add('skin', sphere(0.125, hs, hr), at(M4.trs(head.x, head.y, head.z, 0, 0, 0, 1.16, 0.96, 1.08)));
    pp.add('leather', rbox(0.24, 0.05, 0.14, 0.02), at(M4.trs(head.x, head.y + 0.085, head.z + 0.06, 0.25, 0, 0)));
    pp.add('steel', sphere(0.118, hs, lite ? 4 : 8, 0, Math.PI, Math.PI * 0.56, Math.PI * 0.3), at(M4.trs(head.x, head.y - 0.005, head.z + 0.015, 0, 0, 0, 1.14, 1, 1.12)));
    for (const sd of [-1, 1]) {
      pp.add('leather', tube([V(head.x + sd * 0.11, head.y + 0.06, head.z - 0.01), V(head.x + sd * 0.21, head.y + 0.1, head.z + 0.02), V(head.x + sd * 0.25, head.y + 0.2, head.z + 0.1)], 0.028, lite ? 4 : 8, lite ? 5 : 7), base);
      if (!lite) pp.add('leather', lathe(prof([[0.028, 0], [0, 0.09]]), 7, 0), at(M4.trs(head.x + sd * 0.25, head.y + 0.2, head.z + 0.1, -0.9, sd * 0.3, 0)));
      pp.add('glow', sphere(0.02, 6, 4), at(M4.t(head.x + sd * 0.05, head.y + 0.035, head.z + 0.125)));
    }
  } else if (kind === 'optic') { // Synth droid: drum-shaped sensor head, one big glowing lens, twin antennas, copper neck gimbal
    pp.add('steel', cyl(0.105, 0.115, 0.2, lite ? 8 : 16), at(M4.t(head.x, head.y + 0.005, head.z)));
    pp.add('dark', sphere(0.106, hs, lite ? 4 : 8, 0, Math.PI * 2, 0, HALF), at(M4.trs(head.x, head.y + 0.1, head.z, 0, 0, 0, 1, 0.5, 1)));
    pp.add('dark', cyl(0.062, 0.07, 0.05, lite ? 8 : 14), at(M4.trs(head.x, head.y + 0.02, head.z + 0.105, HALF, 0, 0)));
    pp.add('glow', sphere(0.046, lite ? 6 : 12, lite ? 4 : 8), at(M4.trs(head.x, head.y + 0.02, head.z + 0.125, 0, 0, 0, 1, 1, 0.5)));
    if (!lite) {
      pp.add('chrome', torus(0.064, 0.01, 5, 14), at(M4.t(head.x, head.y + 0.02, head.z + 0.132)));
      for (const sd of [-1, 1]) pp.add('steel', cyl(0.006, 0.01, 0.2, 5), at(M4.trs(head.x + sd * 0.11, head.y + 0.16, head.z - 0.03, -0.25, 0, sd * -0.3)));
      pp.add('copper', torus(0.07, 0.016, 5, 14), at(M4.trs(head.x, head.y - 0.11, head.z, HALF, 0, 0)));
    }
  } else { // 'goggles': classic flight helmet with chrome rim and twin racing goggles
    pp.add('skin', sphere(0.112, hs, hr), at(M4.trs(head.x, head.y - 0.015, head.z + 0.02, 0, 0, 0, 0.95, 1.05, 1)));
    pp.add('leather', sphere(0.13, hs, lite ? 5 : 12, 0, Math.PI * 2, 0, Math.PI * 0.64), at(M4.trs(head.x, head.y + 0.012, head.z - 0.015, -0.25, 0, 0, 1, 1.05, 1.1)));
    if (!lite) {
      pp.add('chrome', rbox(0.032, 0.04, 0.22, 0.008), at(M4.trs(head.x, head.y + 0.135, head.z - 0.02, -0.18, 0, 0)));
      pp.add('rubber', torus(0.122, 0.013, 6, 24), at(M4.trs(head.x, head.y + 0.035, head.z, HALF - 0.2, 0, 0)));
    }
    for (const sd of [-1, 1]) {
      if (!lite) pp.add('chrome', cyl(0.046, 0.05, 0.046, 14), at(M4.trs(head.x + sd * 0.052, head.y + 0.03, head.z + 0.105, HALF, 0, 0)));
      pp.add('visor', sphere(0.041, lite ? 6 : 12, lite ? 4 : 8, 0, Math.PI * 2, 0, HALF), at(M4.trs(head.x + sd * 0.052, head.y + 0.03, head.z + 0.128, HALF, 0, 0, 1, 0.45, 1)));
    }
  }
  // arms: shoulder → elbow belongs to the pilot body, elbow → hand + glove stays visible in the cockpit camera
  const hands: THREE.Vector3[] = [];
  [-1, 1].forEach((sd, i) => {
    const sh = W(V(sd * 0.22, 0.46, 0.09)), hd = reach ? reach[i].clone() : W(V(sd * 0.21, 0.31, 0.5)), see = W(V(0, head.y + 0.03, head.z + 0.03));
    if (hd.z > see.z + 0.1) { hd.y = Math.min(hd.y, see.y - 0.44 * s); hd.z = Math.min(hd.z, see.z + 0.36 * s); hd.x = sd * Math.max(Math.abs(hd.x), 0.25 * s); } // low and close: the hands never cover an instrument
    const el = sh.clone().lerp(hd, 0.5).add(V(sd * 0.09 * s, -0.11 * s, -0.02 * s));
    rig.arms.push({ shoulder: sh, elbow: el, hand: hd }); hands.push(hd);
    if (k.ultra) { forgeArm(pp, k.pb, sh, el, hd, s, sd, true, 3 + i * 3); forgeGlove(k.pb, el, hd, s, sd, true, 3 + i * 3); return; }
    pp.joint = 3 + i*3; k.pb.joint = 4 + i*3;
    if (!lite) pp.add('suit', sphere(0.085 * s, 12, 10), M4.t(sh.x, sh.y, sh.z));
    pp.add('suit', tube([sh, sh.clone().lerp(el, 0.55), el], 0.055 * s, lite ? 3 : 8, lite ? 5 : 10));
    k.pb.add('suit', tube([el, el.clone().lerp(hd, 0.55), hd], 0.05 * s, lite ? 3 : 8, lite ? 5 : 10));
    if (k.hi) k.pb.add('dark', sphere(0.058*s, 8, 5), M4.t(el.x, el.y, el.z));
    k.pb.joint = GLOVE + i;
    k.pb.add('leather', sphere(0.062 * s, lite ? 6 : 12, lite ? 5 : 10), M4.trs(hd.x, hd.y, hd.z + 0.02 * s, 0, 0, 0, 1, 0.9, 1.2));
  });
  k.pb.joint = 0;
  pp.joint = 0;
  k.eye = W(V(0, head.y + 0.03, head.z + 0.03)); return { head: W(head), eye: k.eye, hands };
}

/** The driver in full quality (pilotForge.ts) with both levers. Far and plain builds keep the simple figure. */
function rider(k: Kit, hip: THREE.Vector3, lean: number, reach: [THREE.Vector3, THREE.Vector3], floorY: number): Pilot {
  if (k.d === 0) { const p = pilot(k, hip, lean, reach); levers(k, p.hands, floorY); return p; }
  const s = k.s, { pp, pb, ultra } = k, base = new THREE.Matrix4().compose(hip, new THREE.Quaternion().setFromEuler(new THREE.Euler(-lean, 0, 0)), V(s, s, s)), at = (m: THREE.Matrix4) => base.clone().multiply(m), W = (p: THREE.Vector3) => p.clone().applyMatrix4(base), head = V(0, 0.735, 0.158);
  const rig: PilotRig = { hip, neck: W(V(0, 0.585, 0.127)), arms: [] }; k.rig = rig;
  pp.joint = 1; forgeTorso(pp, at, ultra); pp.joint = 2; forgeHelmet(pp, at, head, ultra);
  [-1, 1].forEach((sd, i) => {
    const sh = W(V(sd * 0.212, 0.45, 0.092)), hd = reach[i], el = sh.clone().lerp(hd, 0.5).add(V(sd * 0.085 * s, -0.115 * s, -0.03 * s)), foot = V(hd.x, floorY + 0.05, hd.z + 0.1), j = 3 + i * 3;
    rig.arms.push({ shoulder: sh, elbow: el, hand: hd, pivot: foot }); forgeArm(pp, pb, sh, el, hd, s, sd, ultra, j); forgeGlove(pb, el, hd, s, sd, ultra, j); forgeLever(pb, foot, hd, s, sd, ultra, j);
  });
  pp.joint = 0; pb.joint = 0;
  k.eye = W(V(0, 0.74, 0.2)); return { head: W(head), eye: k.eye, hands: reach };
}

/** Control levers under the hands. */
function levers(k: Kit, hands: THREE.Vector3[], floorY: number) {
  if (!k.hi) return;
  if (k.ultra) { hands.forEach((hd, i) => { const foot = V(hd.x, floorY + 0.05, hd.z + 0.1); k.rig!.arms[i].pivot = foot; forgeLever(k.pb, foot, hd, k.s, i ? 1 : -1, true, 3 + i * 3); }); k.pb.joint = 0; return; }
  for (const [i, hd] of hands.entries()) {
    const b = V(hd.x, floorY + 0.05, hd.z + 0.1);
    k.rig!.arms[i].pivot = b;
    k.pb.joint = 5+i*3;
    k.pb.add('steel', tube([b, V(hd.x, (b.y + hd.y) / 2, hd.z + 0.08), V(hd.x, hd.y - 0.07, hd.z)], 0.022, 8, 6));
    k.pb.add('rubber', cyl(0.032, 0.032, 0.12, 10), M4.t(hd.x, hd.y - 0.06, hd.z));
    k.pb.add('glow', sphere(0.018, 8, 6), M4.t(hd.x, hd.y + 0.01, hd.z + 0.03));
    k.pb.joint = 0;
  }
}

/** The console (podConsoles.ts). Pods that are only seen from outside keep a plain dark panel at the old place. */
function dash(k: Kit, pos: THREE.Vector3, dw: number, tilt = -0.65) {
  if (k.hi) { buildConsole(k); return; }
  const D = new THREE.Matrix4().compose(pos, new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, 0, 0)), V(1, 1, 1));
  k.pb.add('dark', rbox(dw, 0.06, 0.34, 0.03), D);
  k.lampN.set(0, 1, 0).transformDirection(D); k.lampAt = [-1, 0, 1].map(i => V(i * dw * 0.3, 0.036, -0.125).applyMatrix4(D));
}

type Glass = 'dome' | 'wrap' | 'bubble' | 'fly';
/** Windscreen with chrome frame, centred at `pos`, scaled (sx wide, sy high, sz long). */
function windscreen(k: Kit, kind: Glass, pos: THREE.Vector3, sx: number, sy: number, sz: number) {
  const m = M4.trs(pos.x, pos.y, pos.z, 0, 0, 0, sx, sy, sz), ws = k.d === 0 ? 12 : 28, hs = k.d === 0 ? 5 : 10;
  if (k.ultra) {
    // Hinge shoes where the frame ends (a full ring: at its widest place) and a wiper that lies on the outside of the glass. Built in
    // metres: the matrix of the screen would stretch them, and they used to float inside the tub as thin plates.
    const spot = (x: number, y: number, z: number, out = 1) => V(x * out, y * out, z * out).applyMatrix4(m), end: [number, number] = kind === 'fly' ? [0.81, 0.59] : [1, 0];
    for (const sd of [-1, 1]) { const q = spot(sd * end[0], 0, end[1]); k.pb.add('dark', rbox(0.062, 0.05, 0.15, 0.012), M4.t(q.x, q.y + 0.004, q.z)); k.pb.add('chrome', cyl(0.013, 0.015, 0.074, 10).rotateZ(HALF), M4.t(q.x, q.y + 0.014, q.z + 0.03)); }
    if (kind !== 'fly') {
      const on = (t: number, side: number, out: number) => { const y = 0.1 + 0.5 * t, x = -0.3 + 0.26 * t + side, z = Math.sqrt(Math.max(0, 1 - x * x - y * y)); return spot(x, y, z, out); };
      k.pb.add('steel', tube([on(0, 0, 1.012), on(0.35, 0, 1.03), on(0.7, 0, 1.024)], 0.0055, 10, 7)); k.pb.add('rubber', tube([on(0.12, 0.02, 1.008), on(0.42, 0.02, 1.01), on(0.75, 0.02, 1.01), on(1, 0.02, 1.008)], 0.005, 14, 6)); const q = on(0, 0, 1.006); k.pb.add('dark', cyl(0.016, 0.019, 0.024, 12), M4.t(q.x, q.y, q.z));
    }
  }
  if (kind === 'bubble') { // full canopy over the pilot
    k.pb.add('glass', sphere(1, ws, hs, 0, Math.PI * 2, 0, HALF), m);
    if (k.hi) { k.pb.add('chrome', torus(1, 0.02, 6, 28), m.clone().multiply(new THREE.Matrix4().makeRotationX(HALF))); k.pb.add('chrome', torus(1, 0.014, 5, 20, Math.PI), m); }
  } else if (kind === 'wrap') { // low swept band around the front half
    k.pb.add('glass', sphere(1, ws, hs, 0, Math.PI, Math.PI * 0.18, Math.PI * 0.32), m);
    if (k.hi) { k.pb.add('chrome', torus(1, 0.02, 6, 28, Math.PI), m.clone().multiply(new THREE.Matrix4().makeRotationX(HALF))); k.pb.add('chrome', torus(Math.sin(Math.PI * 0.18), 0.016, 5, 20, Math.PI), m.clone().multiply(M4.trs(0, Math.cos(Math.PI * 0.18), 0, HALF, 0, 0))); }
  } else if (kind === 'fly') { // tiny deflector
    k.pb.add('glass', sphere(1, ws, hs, Math.PI * 0.2, Math.PI * 0.6, Math.PI * 0.1, Math.PI * 0.4), m);
    if (k.hi) k.pb.add('chrome', torus(1, 0.03, 5, 16, Math.PI * 0.6), m.clone().multiply(M4.trs(0, 0, 0, HALF, 0, Math.PI * 0.2)));
  } else { // 'dome': quarter sphere in front of the pilot
    k.pb.add('glass', sphere(1, ws, hs, 0, Math.PI, 0, HALF), m);
    if (k.hi) k.pb.add('chrome', torus(1, 0.022, 6, 28, Math.PI), m.clone().multiply(new THREE.Matrix4().makeRotationX(HALF)));
  }
}

/** Cable anchor eyes on the front deck (the control cables of each side meet here). */
function anchors(k: Kit, a: [THREE.Vector3, THREE.Vector3]): [THREE.Vector3, THREE.Vector3] {
  for (const p of a) { k.pb.add('chrome', torus(0.06, 0.02, 6, k.hi ? 14 : 8), M4.trs(p.x, p.y, p.z, 0, HALF, 0)); k.pb.add('steel', rbox(0.1, 0.1, 0.16, 0.02), M4.t(p.x, p.y - 0.07, p.z)); }
  return a;
}
/** Default anchor points: on the tub two sections ahead of the opening. */
function tubAnchors(k: Kit, T: Tub) {
  const fr = T.secs[Math.min(T.secs.length - 1, T.iB + 2)];
  return anchors(k, [V(-fr.w * 0.45, fr.hT * 0.75 + 0.06, fr.z), V(fr.w * 0.45, fr.hT * 0.75 + 0.06, fr.z)]);
}
/** How far above the carrier its struts look for the hull (m). Without a limit the rear ones of the Aurora found the underside of a wing and ran 70 cm up through the gondola. */
const NEAR = 0.45;
/** The carrier of `belly` out of plain shapes: the same rails, corners, struts and coils for about 300 triangles instead of 3000. */
function leanCarrier(k: Kit, w: number, l: number, y: number, z: number) {
  const coils = l > w * 1.5 ? 3 : 2, r = Math.min(w * 0.4, l / coils * 0.44), rail = w / 2 - 0.028, end = l / 2 - 0.046;
  for (let i = 0; i < coils; i++) {
    const m = M4.trs(0, y, z + (i - (coils - 1) / 2) * (l - 0.1) / coils, HALF, 0, 0); // (its +z looks down)
    k.pb.add('dark', lathe(prof([[r * 0.8, -0.034], [r, -0.012, 1], [r, 0.03, 1], [0, 0.018]]), 12, 0), m); k.pb.add('glow', lathe(prof([[r * 0.88, 0.034], [r * 0.7, 0.034]]), 12, 0), m);
  }
  for (const s of [-1, 1]) {
    k.pb.add('dark', rbox(0.046, 0.06, end * 2, 0.012), M4.t(s * rail, y, z));
    for (const e of [-1, 1]) {
      const hull = k.pb.underside('hull', s * (rail - 0.03), z + e * end, y, y + NEAR) ?? y + 0.2, tall = Math.min(0.7, Math.max(0.05, hull + 0.02 - y)); k.struts.push({ long: tall, end: V(s * (rail - 0.006), y + tall, z + e * (end - 0.006)) });
      k.pb.add('steel', rbox(0.066, 0.072, 0.1, 0.012), M4.t(s * rail, y - 0.004, z + e * end)); k.pb.add('steel', cyl(0.014, 0.018, tall, 5, true), M4.t(s * (rail - 0.006), y + tall / 2, z + e * (end - 0.006)));
    }
  }
  for (const e of [-1, 1]) k.pb.add('steel', cyl(0.016, 0.016, rail * 2, 5, true).rotateZ(HALF), M4.t(0, y - 0.002, z + e * end));
}
/** Racers without the triangles for the modelled carrier on „Hoch“ (tools/ci/pods.ts: 92.000 for the player). */
const LEAN = new Set(['brute']);
/** Belly repulsor: an open carrier with lifting coils. Small builds (Gegner below „Ultra“) keep a plate with a glow strip. */
function belly(k: Kit, w: number, l: number, y: number, z: number) {
  const step = castStep(k);
  if (step !== null && (k.thrift === 2 || (!forgeLevel() && LEAN.has(k.id)))) { leanCarrier(k, w, l, y, z); return; }
  if (step !== null) { // (plan step 3ZR, leitwerk.py) an open carrier: rails link by link, coils in their pans, corners strutted to the hull
    // three racers stand close to their limit on „Ultra“ once every part of the player is fitted (tools/ci/pods.ts): plainer coils and rails for them
    const tight = forgeLevel() === 1 && (k.id === 'aurora' || k.id === 'brute' || k.id === 'odo'), plain: CastStep = tight ? 0 : step;
    const add = (name: string, m: THREE.Matrix4, at = step) => castIn(k.pb, name, at, m), coils = l > w * 1.5 ? 3 : 2, r = Math.min(w * 0.4, l / coils * 0.44) / 0.4, rail = w / 2 - 0.028, end = l / 2 - 0.046, links = Math.max(2, Math.round((end * 2 - 0.09) / 0.3)), long = (end * 2 - 0.09) / links;
    for (let i = 0; i < coils; i++) add('hub_spule', M4.trs(0, y, z + (i - (coils - 1) / 2) * (l - 0.1) / coils, 0, 0, 0, r, 1, r), plain);
    for (const s of [-1, 1]) {
      for (let i = 0; i < links; i++) add('hub_glied', M4.trs(s * rail, y, z + (i - (links - 1) / 2) * long, 0, 0, 0, s, 1, long / 0.3), plain);
      for (const e of [-1, 1]) {
        const foot = y + 0.058, hull = k.pb.underside('hull', s * (rail - 0.03), z + e * end, y, y + NEAR) ?? y + 0.2, tall = Math.min(0.7, Math.max(0.05, hull + 0.05 - foot)); k.struts.push({ long: tall, end: V(s * (rail - 0.031), foot + tall, z + e * (end - 0.006)) });
        add('hub_ecke', M4.trs(s * rail, y, z + e * end, 0, 0, 0, s, 1, e)); add('hub_strebe', M4.trs(s * (rail - 0.006), foot, z + e * (end - 0.006), 0, 0, 0, s, tall, e), plain);
      }
    }
    for (let i = 0; i <= coils; i++) { const at = i === 0 ? -end : i === coils ? end : (i - coils / 2) * (l - 0.1) / coils; k.pb.add('steel', cyl(0.016, 0.016, rail * 2 - 0.03, forgeLevel() === 2 ? 16 : tight || !forgeLevel() ? 6 : 10).rotateZ(HALF), M4.t(0, y - 0.002, z + at)); }
    return;
  }
  k.pb.add('dark', rbox(w, 0.07, l, 0.03), M4.t(0, y, z));
  k.pb.add('glow', rbox(w * 0.64, 0.025, l * 0.84, 0.01), M4.t(0, y - 0.045, z));
}
/** Thin swept plate (fin / winglet): polygon in the YZ plane (points [z, y]), `t` thick, painted in the secondary colour. */
function fin(pts: [number, number][], t: number) { const g = foil(pts, t, Math.min(0.012, t * 0.3)); g.rotateY(-HALF); return g; }
const SEC: [number, number, number] = [0, 0, 3];
/** A Bruchteil: built into its own part set. */
function part(k: Kit, id: string, center: THREE.Vector3, build: (pb: PartBuilder) => void) {
  const pb = new PartBuilder(); build(pb); k.breaks.push({ id, parts: pb.build() as Map<MatKey, THREE.BufferGeometry>, center });
}

/** Detail step of the parts modelled in Blender (forge/cast.ts), null = this build is too small for them and keeps its plain shapes. */
const castStep = (k: Kit): CastStep | null => (k.d === 0 || k.seg < 28 ? null : forgeLevel());
function castIn(pb: PartBuilder, name: string, step: CastStep, m: THREE.Matrix4) { for (const c of cast(name, step)) if (c.key === 'hull2') pb.add('hull', c.geo, m, SEC); else pb.add(c.key as MatKey, c.geo, m); }

// ------------------------------------------------------------------ the designs
type Design = (k: Kit) => CockpitInfo;

/** Aurora XR-7 – clean racing teardrop: wrap aero screen, twin headrest fairings, canards like the engine wings, gyro at the tail. */
const aurora: Design = (k) => {
  const { hw, len, pb } = k;
  const T = shell(k, [[-0.5, 0.12, 0.1, 0.1, 2.2, 0], [-0.44, 0.5, 0.34, 0.34, 2.3, 0], [-0.34, 0.84, 0.44, 0.5, 2.5, 0], [-0.22, 0.98, 0.4, 0.56, 2.6, 0.5], [-0.06, 1, 0.36, 0.57, 2.6, 0.6], [0.08, 0.95, 0.36, 0.54, 2.6, 0.5], [0.2, 0.82, 0.42, 0.47, 2.4, 0], [0.34, 0.56, 0.36, 0.36, 2.3, 0], [0.45, 0.26, 0.2, 0.2, 2.2, 0], [0.5, 0.05, 0.05, 0.05, 2, 0]]);
  seat(k, T.hip); const P = pilot(k, T.hip); levers(k, P.hands, T.floorY); pedestal(k, T.hip, T.floorY);
  dash(k, V(0, T.rimY - 0.06, T.zB - 0.2), Math.min(T.wMax * 1.3, 1.4));
  windscreen(k, 'wrap', V(0, T.rimY - 0.2, T.zB - 0.38 * (T.zB - T.zA)), T.wMax * 0.95, 0.72, 0.78);
  // twin streamlined headrest fairings
  for (const sd of [-1, 1]) pb.add('hull', loft([{ z: -0.62, w: 0.02, hT: 0.02, hB: 0.02 }, { z: -0.4, w: 0.13, hT: 0.2, hB: 0.1 }, { z: -0.1, w: 0.17, hT: 0.3, hB: 0.12 }, { z: 0.16, w: 0.13, hT: 0.2, hB: 0.1 }, { z: 0.3, w: 0.03, hT: 0.04, hB: 0.03 }], k.hi ? 12 : 6, 3), M4.t(sd * hw * 0.42, T.rimY + 0.06, T.zA + 0.1));
  // canards: flat plates like the engine wings
  for (const sd of [-1, 1]) {
    pb.add('hull', rbox(hw * 0.75, 0.04, 0.5, 0.015), M4.trs(sd * hw * 0.92, -0.04, len * 0.3, 0, sd * -0.32, sd * -0.1), SEC);
    if (k.hi) pb.add('steel', rbox(hw * 0.78, 0.05, 0.04, 0.01), M4.trs(sd * hw * 0.96, -0.04, len * 0.3 + 0.27, 0, sd * -0.32, sd * -0.1));
  }
  // Gyro stabiliser: a flywheel in two gimbal rings, carried by a fork behind the tail (Bruchteil: its loss costs turn, the fork stays)
  const gy = 0.16, gz = -len * 0.5 - 0.4, lean = 0.42, round = k.hi ? 22 : 10, fine = k.hi && forgeLevel() > 0;
  pb.add('steel', tube([V(0, 0.08, -len * 0.5 + 0.22), V(0, 0.12, gz + 0.3)], 0.05, 3, k.hi ? 8 : 5));
  for (const sd of [-1, 1]) pb.add('steel', tube([V(0, 0.12, gz + 0.31), V(sd * 0.21, 0.14, gz + 0.25), V(sd * 0.335, gy, gz + 0.04)], 0.024, k.hi ? 6 : 3, k.hi ? 6 : 4));
  part(k, 'gyro', V(0, gy, gz), g => {
    const inner = M4.trs(0, gy, gz, lean, 0, 0), on = (x: number, y: number, z: number) => inner.clone().multiply(M4.t(x, y, z));
    g.add('chrome', lathe(prof([[0.3, -0.03, 1], [0.328, -0.022], [0.328, 0.022], [0.3, 0.03, 1], [0.3, -0.03, 1]]), round, 0), M4.t(0, gy, gz)); // outer ring, faces backwards
    g.alloy = ALLOY.brass; g.add('copper', torus(0.255, 0.015, k.hi ? 5 : 4, round), inner); g.alloy = 0; // inner ring, tilted
    // heavy rim, thin web, hub: closed on both sides
    g.add('steel', lathe(prof([[0, 0.045], [0.045, 0.045, 1], [0.05, 0.012], [0.165, 0.01], [0.172, 0.03, 1], [0.222, 0.026, 1], [0.222, -0.026, 1], [0.172, -0.03, 1], [0.165, -0.01], [0.05, -0.012], [0.045, -0.045, 1], [0, -0.045]].reverse() as [number, number, (0 | 1)?][]), round, 0), inner);
    g.add('glow', torus(0.158, 0.007, 4, round), on(0, 0, -0.016));
    for (const sd of [-1, 1]) { g.add('dark', cyl(0.024, 0.024, 0.075, k.hi ? 8 : 5).rotateZ(HALF), M4.t(sd * 0.29, gy, gz)); if (k.hi) g.add('dark', rbox(0.07, 0.07, 0.05, 0.01), M4.t(sd * 0.335, gy, gz)); }
    g.add('chrome', cyl(0.012, 0.012, 0.53, 6), inner);
    if (!fine) return;
    for (let i = 0; i < 6; i++) { const u = i * Math.PI / 3; for (const z of [-0.012, 0.012]) g.add('dark', cyl(0.024, 0.024, 0.004, 14).rotateX(HALF), on(Math.sin(u) * 0.108, Math.cos(u) * 0.108, z)); } // holes in the web
    for (const sd of [-1, 1]) g.add('dark', cyl(0.03, 0.036, 0.05, 14), on(0, sd * 0.255, 0)); // bearings of the shaft
    g.add('chrome', boltRing(0.314, 12, 0.009, -0.024).rotateY(Math.PI), M4.t(0, gy, gz));
    g.add('rubber', tube([V(0.335, gy - 0.03, gz + 0.02), V(0.3, 0.05, gz + 0.16), V(0.12, 0.04, gz + 0.3), V(0.03, 0.08, gz + 0.36)], 0.011, 12, 7));
  });
  belly(k, T.wMax * 1.05, len * 0.5, -T.hBm - 0.03, 0);
  if (k.hi) for (const sd of [-1, 1]) pb.add('glow', sphere(0.04, 8, 6), M4.t(sd * hw * 0.5, 0, -len * 0.47));
  pb.add('chrome', lathe(prof([[0.05 * hw, 0], [0.035 * hw, 0.14], [0, 0.34]]), k.hi ? 14 : 6, 0), M4.t(0, 0, len * 0.5 - 0.02));
  return { head: P.head, eye: P.eye, anchors: tubAnchors(k, T) };
};

/** Stiletto N-2 – javelin dart: long nose probe, one tall fin, reclined pilot under a narrow canopy. */
const mavik: Design = (k) => {
  const { hw, len, pb } = k;
  const T = shell(k, [[-0.5, 0.1, 0.1, 0.1, 2.2, 0], [-0.42, 0.52, 0.34, 0.3, 2.4, 0], [-0.3, 0.84, 0.44, 0.46, 2.6, 0], [-0.2, 0.96, 0.42, 0.52, 2.6, 0.42], [-0.04, 1, 0.38, 0.54, 2.6, 0.5], [0.1, 0.92, 0.38, 0.5, 2.6, 0.4], [0.2, 0.76, 0.4, 0.42, 2.4, 0], [0.34, 0.46, 0.3, 0.3, 2.3, 0], [0.45, 0.2, 0.15, 0.15, 2.2, 0], [0.5, 0.06, 0.05, 0.05, 2, 0]]);
  const hip = V(0, T.floorY * 0.42, T.hip.z - 0.06), lean = 0.5;
  seat(k, hip, lean, true); const P = pilot(k, hip, lean, [V(-0.2 * k.s, hip.y + 0.26, hip.z + 0.62), V(0.2 * k.s, hip.y + 0.26, hip.z + 0.62)]); levers(k, P.hands, T.floorY); pedestal(k, hip, T.floorY);
  dash(k, V(0, T.rimY - 0.05, T.zB - 0.12), Math.min(T.wMax * 1.2, 1.0), -0.75);
  windscreen(k, 'bubble', V(0, T.rimY - 0.04, (T.zA + T.zB) * 0.5 - 0.02), T.wMax * 0.8, 0.5, (T.zB - T.zA) * 0.56); // narrow canopy over the reclined pilot
  // long nose probe (Bruchteil) that must not ice up: heater coils round the tube, three shields against hail and spray before the collar
  part(k, 'probe', V(0, 0, len * 0.5 + 0.5), g => {
    const n = k.hi ? 14 : 6, at = (z: number) => M4.t(0, 0, len * 0.5 - 0.04 + z), along = (z: number) => at(z).multiply(M4.trs(0, 0, 0, 0, HALF, 0));
    g.add('dark', lathe(prof([[0.07, 0], [0.064, 0.1, 1], [0.05, 0.13, 1], [0.03, 0.14]]), n, 0), at(0));
    g.add('chrome', lathe(prof([[0.034, 0.1], [0.03, 0.42], [0.021, 0.86], [0.012, 1.06], [0, 1.15]]), n, 0), at(0));
    winding((key, geo, m) => g.add(key, geo, m), 0.046, 0.17, along(0.25), k.hi ? 'copper' : 'dark');
    for (const [z, r] of k.hi ? [[0.44, 0.088], [0.52, 0.076], [0.6, 0.064]] : [[0.5, 0.08]]) g.add('hull', lathe(prof([[r, -0.045, 1], [r, -0.036, 1], [0.026, 0.012, 1], [0.024, -0.004, 1], [r * 0.94, -0.045, 1]]), n, 3), at(z));
    if (k.hi) { winding((key, geo, m) => g.add(key, geo, m), 0.03, 0.08, along(0.8)); g.add('glow', torus(0.034, 0.005, 4, n), at(0.69)); for (const s of [-1, 1]) g.add('steel', rbox(0.008, 0.012, 0.42, 0.002), at(0.35).multiply(M4.t(s * 0.038, 0.012, 0))); }
    g.add('glow', sphere(0.022, 6, 4), at(1.14));
  });
  // one tall swept dorsal fin (Bruchteil)
  part(k, 'fin', V(0, T.rimY + 0.5, -len * 0.3), g => {
    const step = castStep(k), m = M4.t(0, 0.28 * hw, -len * 0.5 + 0.12); if (step !== null) { castIn(g, 'stiletto_finne', step, m); return; } // (plan step 3ZR: leitwerk.py, same outline)
    g.add('hull', fin([[0, 0], [0.95, 0], [0.4, 0.95], [0.08, 0.98]], 0.05), m, SEC);
    if (k.hi) g.add('glow', sphere(0.03, 6, 4), M4.t(0, 0.28 * hw + 0.98, -len * 0.5 + 0.22));
  });
  if (k.hi) for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) pb.add('dark', rbox(0.02, 0.12 * hw, 0.16, 0.006), M4.trs(sd * hw * 0.97, -0.02, -len * 0.16 + i * 0.2, 0, sd * 0.5, 0));
  belly(k, T.wMax * 0.9, len * 0.5, -T.hBm - 0.02, 0);
  return { head: P.head, eye: P.eye, anchors: tubAnchors(k, T) };
};

/** Cicada C-5 – wasp scooter: slim striped body, open saddle frame with handlebars, tiny fly screen, stinger tail. */
const rattis: Design = (k) => {
  const { hw, len, pb } = k;
  // slim wasp body: thorax + striped abdomen (no tub – the pilot rides on top)
  const body: Section[] = [{ z: -0.5 * len, w: 0.03, hT: 0.03, hB: 0.03 }, { z: -0.4 * len, w: 0.26 * hw, hT: 0.2 * hw, hB: 0.22 * hw }, { z: -0.22 * len, w: 0.5 * hw, hT: 0.3 * hw, hB: 0.4 * hw }, { z: -0.06 * len, w: 0.36 * hw, hT: 0.2 * hw, hB: 0.34 * hw },
    { z: 0.1 * len, w: 0.52 * hw, hT: 0.26 * hw, hB: 0.44 * hw }, { z: 0.3 * len, w: 0.46 * hw, hT: 0.3 * hw, hB: 0.36 * hw }, { z: 0.44 * len, w: 0.24 * hw, hT: 0.2 * hw, hB: 0.2 * hw }, { z: 0.5 * len, w: 0.05, hT: 0.05, hB: 0.05 }];
  const bSeg = k.d === 0 ? 10 : Math.max(20, k.seg);
  const smooth = body.map(s => ({ ...s, n: 2.3 })); if (forgeLevel()) panelled(k, body.map((s): Row => [s.z / len, s.w / hw, s.hT / hw, s.hB / hw, 2.3, 0]), smooth, bSeg); else pb.add('hull', loft(smooth, bSeg, 2));
  // wasp stripes: thin bands of the secondary colour hugging the abdomen
  const bodyAt = (z: number): Section => { let i = 0; while (i < body.length - 2 && body[i + 1].z < z) i++; const a = body[i], b = body[i + 1], t = (z - a.z) / (b.z - a.z), m = (p: number, q: number) => (p + (q - p) * t) * 1.045; return { z, w: m(a.w, b.w), hT: m(a.hT, b.hT), hB: m(a.hB, b.hB), n: 2.3 }; };
  // (plan 3MF) four faceted shells slide out from under each other, first and second colour in turn
  const wider = (q: Section, k2: number): Section => ({ ...q, w: q.w * k2, hT: q.hT * k2, hB: q.hB * k2 });
  [-0.41, -0.32, -0.23, -0.14].forEach((z, i) => { const g = loft([wider(bodyAt(z * len), 1.1), wider(bodyAt((z + 0.02) * len), 1.09), bodyAt((z + 0.1) * len)], 10, i % 2 ? 2 : 3, [false, false]).toNonIndexed(); g.computeVertexNormals(); pb.add('hull', g); });
  // open tube frame + saddle
  const hip = V(0, 0.3 * hw + 0.02, -0.02 * len);
  for (const sd of [-1, 1]) {
    pb.add('steel', tube([V(sd * 0.3 * hw, 0.16 * hw, -0.3 * len), V(sd * 0.42 * hw, 0.36 * hw, -0.1 * len), V(sd * 0.36 * hw, 0.3 * hw, 0.2 * len), V(sd * 0.16 * hw, 0.2 * hw, 0.4 * len)], 0.035, k.hi ? 14 : 6, 6));
    if (k.hi) pb.add('steel', tube([V(sd * 0.42 * hw, 0.36 * hw, -0.1 * len), V(sd * 0.3 * hw, -0.1 * hw, 0.02 * len)], 0.028, 4, 6));
  }
  pb.add('leather', rbox(0.34, 0.1, 0.62, 0.045), M4.t(0, hip.y - 0.05, hip.z + 0.02));
  pb.add('leather', rbox(0.3, 0.2, 0.1, 0.04), M4.trs(0, hip.y + 0.07, hip.z - 0.32, -0.3, 0, 0));
  // handlebars on a steering stem; the pilot leans forward and grips them
  const hb = V(0, hip.y + 0.36 * k.s, hip.z + 0.56 * k.s), grip: [THREE.Vector3, THREE.Vector3] = [V(-0.27, hb.y, hb.z - 0.05), V(0.27, hb.y, hb.z - 0.05)];
  pb.add('steel', tube([V(0, 0.22 * hw, hb.z + 0.12), V(0, hb.y - 0.1, hb.z + 0.04), hb], 0.03, 6, 6));
  pb.joint = 5;
  pb.add('chrome', tube([grip[0], V(-0.12, hb.y + 0.03, hb.z + 0.02), hb, V(0.12, hb.y + 0.03, hb.z + 0.02), grip[1]], 0.022, k.hi ? 14 : 6, 6));
  for (const g of grip) pb.add('rubber', cyl(0.03, 0.03, 0.14, k.hi ? 10 : 6), M4.trs(g.x, g.y, g.z, 0, 0, HALF));
  pb.joint = 0;
  const P = pilot(k, hip, -0.42, grip);
  k.rig!.yoke = hb;
  dash(k, V(0, hb.y - 0.06, hb.z + 0.16), 0.26, -1.1); // small binnacle between the bars
  windscreen(k, 'fly', V(0, hb.y - 0.12, hb.z + 0.02), 0.34, 0.42, 0.36);
  // stinger tail (Bruchteil) and two small vanes
  part(k, 'stinger', V(0, 0, -0.5 * len - 0.3), g => { g.add('chrome', lathe(prof([[0, -0.72], [0.045, -0.25], [0.07, 0]]), k.hi ? 12 : 6, 0), M4.t(0, 0, -0.5 * len + 0.04)); /* profile runs towards +z: outward faces */ g.add('dark', torus(0.07, 0.02, 5, k.hi ? 12 : 6), M4.t(0, 0, -0.5 * len + 0.02)); });
  for (const sd of [-1, 1]) pb.add('hull', fin([[0, 0], [0.5, 0], [0.16, 0.34]], 0.03), M4.trs(sd * 0.2 * hw, 0.1 * hw, -0.47 * len, 0, 0, sd * -1.0), SEC);
  belly(k, 0.6 * hw, len * 0.5, -0.44 * hw - 0.02, 0.05 * len);
  if (k.hi) { pb.add('glow', sphere(0.05, 8, 6), M4.t(0, 0.04, 0.5 * len + 0.02)); for (const sd of [-1, 1]) pb.add('glow', sphere(0.03, 6, 4), M4.t(sd * 0.2 * hw, 0.05, -0.46 * len)); }
  return { head: P.head, eye: P.eye, anchors: anchors(k, [V(-0.3 * hw, 0.24 * hw, 0.36 * len), V(0.3 * hw, 0.24 * hw, 0.36 * len)]) };
};

/** Starling F-2 – bird: beak nose, swept winglets, long dorsal fin, split tail air-brake petals, chrome trim. */
const elana: Design = (k) => {
  const { hw, len, pb } = k;
  const T = shell(k, [[-0.5, 0.16, 0.12, 0.12, 2.3, 0], [-0.44, 0.56, 0.34, 0.32, 2.4, 0], [-0.32, 0.86, 0.38, 0.44, 2.6, 0.45], [-0.16, 0.94, 0.33, 0.48, 2.6, 0.58], [-0.02, 0.9, 0.32, 0.46, 2.6, 0.5], [0.1, 0.78, 0.36, 0.42, 2.5, 0], [0.26, 0.54, 0.34, 0.32, 2.4, 0], [0.4, 0.3, 0.26, 0.18, 2.2, 0], [0.5, 0.06, 0.08, 0.05, 2, 0]]);
  seat(k, T.hip); const P = pilot(k, T.hip); levers(k, P.hands, T.floorY); pedestal(k, T.hip, T.floorY);
  dash(k, V(0, T.rimY - 0.06, T.zB - 0.16), Math.min(T.wMax * 1.25, 1.2));
  windscreen(k, 'dome', V(0, T.rimY - 0.02, T.zB - 0.42 * (T.zB - T.zA)), T.wMax * 0.7, 0.36, 0.62);
  pb.add('chrome', lathe(prof([[0.07, 0], [0.05, 0.16], [0.012, 0.42], [0, 0.46]]), k.hi ? 12 : 6, 0), M4.trs(0, -0.03, len * 0.5 - 0.03, 0.2, 0, 0)); // down-turned beak
  // swept winglets (Bruchteile: grip) and the long dorsal fin (Bruchteil: turn)
  for (const sd of [-1, 1]) part(k, sd < 0 ? 'wingL' : 'wingR', V(sd * hw * 1.3, 0, -0.1 * len), g => {
    const w = foil([[0, 0], [0.78, 0.62], [0.86, 0.92], [0.52, 0.86], [0, 0.46]], 0.035, 0.01); w.rotateX(-HALF); // x = outwards, shape +y = backwards
    const m = M4.trs(sd * hw * 0.9, 0.02, 0.12 * len, 0, 0, sd * 0.14); if (sd < 0) m.multiply(M4.mirrorX());
    const step = castStep(k); if (step !== null) { w.dispose(); castIn(g, 'starling_schwinge', step, m); } else g.add('hull', w, m, SEC); // (plan step 3ZR: leitwerk.py, same outline)
    if (k.hi && step === null) g.add('glow', sphere(0.028, 6, 4), M4.t(sd * (hw * 0.9 + 0.84), 0.13, 0.12 * len - 0.9));
  });
  part(k, 'fin', V(0, 0.9, -0.3 * len), g => { const step = castStep(k), m = M4.t(0, 0.3 * hw, -0.5 * len + 0.06); if (step !== null) castIn(g, 'starling_finne', step, m); else g.add('hull', fin([[0, 0], [1.25, 0], [0.5, 1.12], [0.1, 1.18]], 0.06), m, SEC); });
  // split tail air-brake petals (Bruchteil: braking)
  for (const sd of [-1, 1]) part(k, sd < 0 ? 'petalL' : 'petalR', V(sd * 0.3, 0, -0.5 * len - 0.2), g => {
    const step = castStep(k), m = M4.trs(sd * 0.3 * hw, 0, -0.5 * len - 0.14, 0, sd * -0.42, 0); if (step === null) { g.add('hull', rbox(0.04, 0.42 * hw, 0.5, 0.012), m, SEC); return; }
    if (sd < 0) m.multiply(M4.mirrorX()); castIn(g, 'starling_bremsfeder', step, m);
  });
  if (k.hi) for (const sd of [-1, 1]) pb.add('chrome', tube([V(sd * hw * 0.5, T.rimY + 0.02, T.zA), V(sd * hw * 0.92, T.rimY - 0.02, (T.zA + T.zB) / 2), V(sd * hw * 0.52, T.rimY + 0.03, T.zB + 0.1), V(sd * 0.08, 0.2 * hw, len * 0.44)], 0.016, 20, 5));
  belly(k, T.wMax, len * 0.46, -T.hBm - 0.03, -0.04 * len);
  return { head: P.head, eye: P.eye, anchors: tubAnchors(k, T) };
};

/** Sextant S-6 – long spindle: bubble canopy, six-arm cable hub ("spider"), whisker antennas. */
const gasvaro: Design = (k) => {
  const { hw, len, pb } = k;
  const T = shell(k, [[-0.5, 0.05, 0.05, 0.05, 2.2, 0], [-0.4, 0.44, 0.3, 0.3, 2.3, 0], [-0.28, 0.82, 0.38, 0.44, 2.5, 0.4], [-0.14, 0.96, 0.34, 0.5, 2.6, 0.56], [0, 0.94, 0.34, 0.5, 2.6, 0.5], [0.12, 0.8, 0.38, 0.44, 2.5, 0], [0.26, 0.56, 0.34, 0.34, 2.3, 0], [0.4, 0.3, 0.2, 0.2, 2.2, 0], [0.5, 0.05, 0.05, 0.05, 2, 0]]);
  seat(k, T.hip); const P = pilot(k, T.hip); levers(k, P.hands, T.floorY); pedestal(k, T.hip, T.floorY);
  dash(k, V(0, T.rimY - 0.06, T.zB - 0.14), Math.min(T.wMax * 1.2, 1.1));
  windscreen(k, 'bubble', V(0, T.rimY - 0.05, (T.zA + T.zB) * 0.5), T.wMax * 0.86, 0.64, (T.zB - T.zA) * 0.5);
  // spider: a hub ring on the front deck, three cable arms per side
  const hz = 0.3 * len, hy = 0.26 * hw + 0.1;
  pb.add('steel', torus(0.2, 0.035, 6, k.hi ? 18 : 8), M4.trs(0, hy, hz, HALF, 0, 0));
  pb.add('dark', cyl(0.12, 0.15, 0.12, k.hi ? 12 : 6), M4.t(0, hy - 0.02, hz));
  if (k.hi) pb.add('glow', torus(0.1, 0.012, 5, 14), M4.trs(0, hy + 0.05, hz, HALF, 0, 0));
  const A: [THREE.Vector3, THREE.Vector3] = [V(-0.76, hy + 0.24, hz + 0.34), V(0.76, hy + 0.24, hz + 0.34)]; // the outermost arm tips carry the cables
  for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) {
    const tip = V(sd * (0.36 + i * 0.2), hy + 0.1 + i * 0.07, hz + 0.34 - (2 - i) * 0.2);
    pb.add('steel', tube([V(sd * 0.16, hy, hz), V(sd * (0.2 + i * 0.1), hy + 0.12, hz + 0.1), tip], 0.026, k.hi ? 8 : 4, 5));
    pb.add('copper', sphere(0.05, k.hi ? 8 : 5, k.hi ? 6 : 4), M4.t(tip.x, tip.y, tip.z));
  }
  // whisker antennas at the nose and tail
  for (const sd of [-1, 1]) for (const up of [0, 1]) {
    pb.add('dark', tube([V(sd * 0.08, 0.02, len * 0.46), V(sd * (0.3 + up * 0.14), 0.16 + up * 0.26, len * 0.5 + 0.34), V(sd * (0.44 + up * 0.2), 0.2 + up * 0.44, len * 0.5 + 0.86)], 0.011, k.hi ? 8 : 4, 4));
    if (k.hi) pb.add('glow', sphere(0.02, 6, 4), M4.t(sd * (0.44 + up * 0.2), 0.2 + up * 0.44, len * 0.5 + 0.86));
  }
  for (const sd of [-1, 1]) pb.add('hull', fin([[0, 0], [0.6, 0], [0.24, 0.5]], 0.035), M4.trs(sd * 0.1, 0.12 * hw, -0.48 * len, 0, 0, sd * -0.6), SEC);
  belly(k, T.wMax, len * 0.44, -T.hBm - 0.03, -0.02 * len);
  return { head: P.head, eye: P.eye, anchors: anchors(k, A) };
};

/** Gabbro TB-4 – armoured war sled: plated wedge nose with tusk spikes, slit screen, open roll cage, twin exhaust stacks. */
const brute: Design = (k) => {
  const { hw, len, pb } = k;
  const T = shell(k, [[-0.5, 0.62, 0.34, 0.34, 4.5, 0], [-0.44, 0.94, 0.4, 0.42, 4.5, 0], [-0.3, 1, 0.36, 0.44, 4.5, 0.5], [-0.1, 1, 0.32, 0.42, 4.5, 0.58], [0.06, 0.96, 0.3, 0.38, 4.5, 0.5], [0.18, 0.9, 0.3, 0.32, 4, 0], [0.34, 0.7, 0.2, 0.24, 3.6, 0], [0.5, 0.36, 0.06, 0.1, 3.2, 0]]);
  seat(k, T.hip); const P = pilot(k, T.hip); levers(k, P.hands, T.floorY); pedestal(k, T.hip, T.floorY);
  dash(k, V(0, T.rimY - 0.05, T.zB - 0.12), Math.min(T.wMax * 1.2, 1.5));
  // armoured slit screen: a heavy lower plate and a thin visor bar – the pilot looks through the gap between them
  const sz = T.zB - 0.06, eyeY = P.eye.y, loH = eyeY - 0.2 - T.rimY;
  pb.add('dark', rbox(T.wMax * 1.5, loH, 0.07, 0.02), M4.trs(0, T.rimY + loH / 2 - 0.02, sz, -0.3, 0, 0));
  pb.add('dark', rbox(T.wMax * 1.5, 0.08, 0.09, 0.02), M4.trs(0, eyeY + 0.24, sz - 0.2, -0.3, 0, 0));
  pb.add('glass', rbox(T.wMax * 1.4, 0.42, 0.02, 0.006), M4.trs(0, eyeY + 0.01, sz - 0.11, -0.3, 0, 0));
  for (const sd of [-1, 1]) pb.add('steel', rbox(0.06, 0.5, 0.08, 0.02), M4.trs(sd * T.wMax * 0.74, eyeY + 0.01, sz - 0.11, -0.3, 0, 0));
  // overlapping nose armour + tusk spikes
  for (let i = 0; i < 3; i++) pb.add('steel', rbox(hw * (1.5 - i * 0.34), 0.05, 0.42, 0.015), M4.trs(0, 0.2 * hw - i * 0.045, len * (0.24 + i * 0.09), 0.2, 0, 0));
  if (k.hi) pb.add('chrome', boltRing(0.3, 8, 0.022, 0), M4.trs(0, 0.2 * hw + 0.03, len * 0.24, -HALF + 0.2, 0, 0));
  for (const sd of [-1, 1]) part(k, sd < 0 ? 'tuskL' : 'tuskR', V(sd * hw * 0.8, 0, len * 0.5 + 0.3), g => {
    g.add('chrome', tube([V(sd * hw * 0.62, -0.1, len * 0.36), V(sd * hw * 0.86, -0.06, len * 0.5 + 0.1), V(sd * hw * 0.74, 0.1, len * 0.5 + 0.62)], 0.06, k.hi ? 10 : 5, 6));
    g.add('chrome', lathe(prof([[0.06, 0], [0, 0.26]]), 6, 0), M4.trs(sd * hw * 0.74, 0.1, len * 0.5 + 0.6, -0.32, sd * -0.2, 0));
  });
  // open roll cage
  const cz0 = T.hip.z - 0.42, cz1 = T.zB - 0.2, cy = T.rimY + 0.86 * k.s;
  for (const sd of [-1, 1]) pb.add('steel', tube([V(sd * T.wMax * 0.92, T.rimY, cz0), V(sd * T.wMax * 0.7, cy, cz0 + 0.08), V(sd * T.wMax * 0.62, cy - 0.04, (cz0 + cz1) / 2), V(sd * T.wMax * 0.86, T.rimY + 0.06, cz1)], 0.04, k.hi ? 16 : 6, 6));
  pb.add('steel', tube([V(-T.wMax * 0.7, cy, cz0 + 0.08), V(0, cy + 0.05, cz0 + 0.06), V(T.wMax * 0.7, cy, cz0 + 0.08)], 0.04, k.hi ? 8 : 4, 6));
  // twin exhaust stacks at the stern
  for (const sd of [-1, 1]) { pb.add('dark', cyl(0.09, 0.11, 0.7, k.hi ? 12 : 6), M4.trs(sd * hw * 0.62, 0.36, -len * 0.42, -0.26, 0, 0)); pb.add('copper', torus(0.095, 0.02, 5, k.hi ? 12 : 6), M4.trs(sd * hw * 0.62, 0.69, -len * 0.42 - 0.09, HALF - 0.26, 0, 0)); if (k.hi) pb.add('glow', new THREE.CircleGeometry(0.075, 10), M4.trs(sd * hw * 0.62, 0.66, -len * 0.42 - 0.08, -HALF - 0.26, 0, 0)); }
  const step = castStep(k); if (step !== null) castIn(k.pb, 'gabbro_heck', step, M4.t(0, 0, -len * 0.5)); // (plan step 3ZC: a winch, its stern goes with the engines)
  belly(k, T.wMax * 1.1, len * 0.5, -T.hBm - 0.03, -0.02 * len);
  return { head: P.head, eye: P.eye, anchors: tubAnchors(k, T) };
};

/** Quartett V-4 – flying saucer: disc hull, full glass dome, four outrigger arms like the X of its binders, light ring under the belly. */
const bomquad: Design = (k) => {
  const { hw, pb } = k; const R = hw * 1.02, n = k.d === 0 ? 14 : Math.max(28, k.seg);
  const outline: Row3[] = [[0, -0.5 * hw], [0.5 * R, -0.5 * hw, 1], [0.86 * R, -0.3 * hw], [R, -0.1 * hw, 1], [R, -0.02 * hw, 1], [0.84 * R, 0.14 * hw], [0.62 * R, 0.2 * hw, 1]];
  if (forgeLevel()) turnedPanels(k, outline.map(([r, y]) => [r, y]), 12, 1); else { const disc = lathe(prof(outline), n, 2); disc.rotateX(-HALF); pb.add('hull', disc); }
  const tub = lathe(prof([[0.62 * R, 0.2 * hw], [0.56 * R, 0.1 * hw], [0.5 * R, -0.36 * hw, 1], [0, -0.36 * hw]]), n, 0); tub.rotateX(-HALF); pb.add(k.hi ? 'leather' : 'interior', tub);
  if (k.hi) { pb.add('chrome', torus(0.62 * R, 0.022, 6, n), M4.trs(0, 0.2 * hw, 0, HALF, 0, 0)); pb.add('hazard', torus(R, 0.035, 5, n), M4.trs(0, -0.06 * hw, 0, HALF, 0, 0)); pb.add('chrome', boltRing(0.92 * R, 16, 0.02, 0), M4.trs(0, -0.02 * hw, 0, -HALF, 0, 0)); }
  if (k.ultra) for (let i = 0; i < 18; i++) { const a = (i + 0.5) / 18 * Math.PI * 2, rr = 0.535 * R, m = M4.trs(Math.sin(a) * rr, -0.13 * hw, Math.cos(a) * rr * 1, 0, a, 0); pb.add('steel', rbox(0.022, 0.44 * hw, 0.02, 0.006), m); if (i % 3 === 0) pb.add('leather', rbox(0.1, 0.3 * hw, 0.028, 0.012), m.clone().multiply(M4.t(0.08, 0.01, 0.004))); }
  const hip = V(0, -0.3 * hw, -0.12);
  seat(k, hip); const P = pilot(k, hip); levers(k, P.hands, -0.36 * hw); pedestal(k, hip, -0.36 * hw);
  dash(k, V(0, -0.02 * hw, 0.5 * R - 0.1), 0.7, -0.95);
  windscreen(k, 'bubble', V(0, 0.2 * hw, 0), 0.6 * R, 0.62 * R, 0.6 * R); // full dome
  // four outriggers in an X: a double link, an elbow with a ram, a coil at the tip (Bruchteile)
  [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([sx, sz]) => part(k, sx < 0 ? 'armL' : 'armR', V(sx * R, 0.2, sz * R), g =>
    jointArm((key, geo, m, liv) => g.add(key, geo, m, liv), V(sx * R * 0.62, 0.1 * hw, sz * R * 0.56), V(sx * R * 0.93, 0.31 * hw, sz * R * 0.8), V(sx * R * 1.17, 0.25 * hw, sz * R * 0.97), k.ultra ? 2 : k.hi ? 1 : 0)));
  // light ring under the belly + three repulsor domes
  pb.add('glow', torus(0.66 * R, 0.03, 5, n), M4.trs(0, -0.42 * hw, 0, HALF, 0, 0));
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; pb.add('dark', sphere(0.14, k.hi ? 10 : 6, k.hi ? 5 : 3, 0, Math.PI * 2, HALF, HALF), M4.t(Math.sin(a) * 0.34 * R, -0.5 * hw, Math.cos(a) * 0.34 * R)); }
  if (k.hi) pb.add('dark', cyl(0.012, 0.016, 0.7, 6), M4.t(-0.5 * R, 0.5, -0.5 * R));
  return { head: P.head, eye: P.eye, anchors: anchors(k, [V(-0.5 * R, 0.2 * hw + 0.02, 0.6 * R), V(0.5 * R, 0.2 * hw + 0.02, 0.6 * R)]) };
};

/** Boreas B-8 – cooler cockpit: finned radiator panels on both flanks, coolant tanks and vent stacks at the back, glowing coolant lines. */
const aldo: Design = (k) => {
  const { hw, len, pb } = k;
  const T = shell(k, [[-0.5, 0.4, 0.3, 0.3, 3, 0], [-0.44, 0.78, 0.42, 0.42, 3, 0], [-0.32, 0.92, 0.38, 0.48, 3, 0.5], [-0.16, 0.94, 0.33, 0.5, 2.8, 0.58], [-0.02, 0.9, 0.33, 0.48, 2.8, 0.5], [0.1, 0.8, 0.37, 0.43, 2.6, 0], [0.26, 0.6, 0.33, 0.35, 2.5, 0], [0.4, 0.38, 0.23, 0.23, 2.3, 0], [0.5, 0.1, 0.07, 0.08, 2, 0]]);
  seat(k, T.hip); const P = pilot(k, T.hip); levers(k, P.hands, T.floorY); pedestal(k, T.hip, T.floorY);
  dash(k, V(0, T.rimY - 0.06, T.zB - 0.16), Math.min(T.wMax * 1.25, 1.25));
  windscreen(k, 'dome', V(0, T.rimY - 0.02, T.zB - 0.42 * (T.zB - T.zA)), T.wMax * 0.74, 0.34, 0.58);
  // radiator panels: gill fins on each flank (Bruchteile: a leak costs cooling)
  for (const sd of [-1, 1]) part(k, sd < 0 ? 'radL' : 'radR', V(sd * hw * 1.1, 0, -0.05 * len), g => {
    g.add('dark', rbox(0.1, 0.5 * hw, 0.36 * len, 0.03), M4.trs(sd * (T.wMax + 0.06), -0.04 * hw, -0.06 * len, 0, 0, sd * -0.12));
    const nF = k.hi ? 11 : 4; for (let i = 0; i < nF; i++) g.add('steel', rbox(0.2, 0.46 * hw, 0.014, 0.004), M4.trs(sd * (T.wMax + 0.16), -0.04 * hw, -0.06 * len + (i / (nF - 1) - 0.5) * 0.32 * len, 0, sd * 0.42, sd * -0.12));
    g.add('glow', rbox(0.02, 0.03, 0.34 * len, 0.006), M4.trs(sd * (T.wMax + 0.12), 0.23 * hw, -0.06 * len, 0, 0, sd * -0.12));
  });
  // copper coolant lines along the flanks
  for (const sd of [-1, 1]) pb.add('copper', tube([V(sd * 0.3, 0.3 * hw, -0.44 * len), V(sd * T.wMax * 0.95, 0.24 * hw, -0.26 * len), V(sd * (T.wMax + 0.04), 0.26 * hw, 0.1 * len), V(sd * hw * 0.5, 0.2 * hw, 0.3 * len)], 0.032, k.hi ? 18 : 6, 6));
  // twin coolant tanks + vent stacks behind the seat
  for (const sd of [-1, 1]) {
    pb.add('steel', cyl(0.15, 0.15, 0.56, k.hi ? 14 : 7), M4.trs(sd * 0.22, 0.34 * hw + 0.08, -0.43 * len, HALF, 0, 0));
    if (k.hi) for (const z of [-0.18, 0.18]) pb.add('copper', torus(0.155, 0.016, 5, 14), M4.t(sd * 0.22, 0.34 * hw + 0.08, -0.43 * len + z));
    pb.add('dark', cyl(0.05, 0.07, 0.4, k.hi ? 10 : 5), M4.t(sd * 0.5 * hw, 0.4 * hw + 0.16, -0.36 * len));
    if (k.hi) pb.add('glow', new THREE.CircleGeometry(0.04, 8), M4.trs(sd * 0.5 * hw, 0.4 * hw + 0.365, -0.36 * len, -HALF, 0, 0));
  }
  belly(k, T.wMax, len * 0.48, -T.hBm - 0.03, -0.02 * len);
  pb.add('chrome', lathe(prof([[0.06 * hw, 0], [0.04 * hw, 0.12], [0, 0.3]]), k.hi ? 12 : 6, 0), M4.t(0, 0, len * 0.5 - 0.02));
  return { head: P.head, eye: P.eye, anchors: tubAnchors(k, T) };
};

/** Ironclad M-4 – turret tub: armoured drum with riveted plate bands, vision slits, a hatch lid propped open, bumper bars. */
const teemo: Design = (k) => {
  const { hw, len, pb } = k; const R = hw, n = k.d === 0 ? 12 : Math.max(24, k.seg);
  const sz = len / (2 * hw) * 0.9, outline: Row3[] = [[0, -0.54 * hw], [0.7 * R, -0.54 * hw, 1], [0.98 * R, -0.3 * hw, 1], [0.98 * R, 0.2 * hw, 1], [0.8 * R, 0.4 * hw, 1], [0.56 * R, 0.4 * hw, 1]];
  if (forgeLevel()) turnedPanels(k, outline.map(([r, y]) => [r, y]), 8, sz); else { const drum = lathe(prof(outline), n, 2); drum.rotateX(-HALF); pb.add('hull', drum, M4.trs(0, 0, 0, 0, 0, 0, 1, 1, sz)); }
  const well = lathe(prof([[0.56 * R, 0.4 * hw], [0.52 * R, 0.3 * hw], [0.5 * R, -0.4 * hw, 1], [0, -0.4 * hw]]), n, 0); well.rotateX(-HALF); if (k.hi) pb.alloy = ALLOY.iron; pb.add(k.hi ? 'steel' : 'interior', well, M4.trs(0, 0, 0, 0, 0, 0, 1, 1, sz)); pb.alloy = 0;
  // riveted plate bands (Bruchteile: the plates take the first hits) and vision slits
  for (const sd of [-1, 1]) part(k, sd < 0 ? 'plateL' : 'plateR', V(sd * R, 0, 0), g => {
    const a0 = sd > 0 ? 0.25 : Math.PI + 0.25;
    g.add('steel', lathe(prof([[R + 0.05, -0.24 * hw, 1], [R + 0.05, 0.14 * hw, 1], [R, 0.14 * hw, 1], [R, -0.24 * hw, 1], [R + 0.05, -0.24 * hw]]), k.hi ? 10 : 4, 0, a0, Math.PI - 0.5).rotateX(-HALF), M4.trs(0, 0, 0, 0, 0, 0, 1, 1, sz));
    if (k.hi) for (let i = 0; i < 6; i++) { const a = a0 + 0.2 + i * 0.44; g.add('chrome', cyl(0.024, 0.024, 0.02, 6), M4.trs(Math.sin(a) * (R + 0.055), -0.05 * hw, Math.cos(a) * (R + 0.055) * sz, 0, a, HALF)); }
  });
  for (const a of [0, 0.62, -0.62]) { pb.add('dark', rbox(0.34, 0.09, 0.05, 0.012), M4.trs(Math.sin(a) * 0.985 * R, 0.27 * hw, Math.cos(a) * 0.985 * R * sz, 0, a, 0)); pb.add('glass', rbox(0.28, 0.045, 0.02, 0.006), M4.trs(Math.sin(a) * R, 0.27 * hw, Math.cos(a) * R * sz, 0, a, 0)); }
  if (k.ultra) for (let i = 0; i < 18; i++) { const a = (i + 0.5) / 18 * Math.PI * 2, rr = 0.505 * R, m = M4.trs(Math.sin(a) * rr, -0.03 * hw, Math.cos(a) * rr * sz, 0, a, 0); pb.add('steel', rbox(0.022, 0.66 * hw, 0.02, 0.006), m); if (i % 3 === 0) pb.add('leather', rbox(0.1, 0.4 * hw, 0.028, 0.012), m.clone().multiply(M4.t(0.08, 0.01, 0.004))); }
  const hip = V(0, -0.36 * hw, -0.06);
  seat(k, hip); const P = pilot(k, hip); levers(k, P.hands, -0.4 * hw); pedestal(k, hip, -0.4 * hw);
  dash(k, V(0, 0.08 * hw, 0.4 * R * sz), 0.52, -1.0);
  // hatch lid propped open behind the pilot, with handle and stay
  pb.add('steel', cyl(0.56 * R, 0.56 * R, 0.05, k.hi ? 20 : 10), M4.trs(0, 0.4 * hw + 0.44, -0.56 * R * sz - 0.12, 1.2, 0, 0, 1, 1, 0.92));
  if (k.hi) { pb.add('chrome', torus(0.09, 0.016, 5, 12, Math.PI), M4.trs(0, 0.4 * hw + 0.5, -0.56 * R * sz - 0.06, 1.2 - HALF, 0, 0)); pb.add('steel', tube([V(0.3, 0.42 * hw, -0.3 * R * sz), V(0.34, 0.4 * hw + 0.36, -0.56 * R * sz - 0.04)], 0.018, 4, 5)); pb.add('chrome', boltRing(0.5 * R, 10, 0.02, 0), M4.trs(0, 0.4 * hw + 0.46, -0.56 * R * sz - 0.1, 1.2 - HALF, 0, 0, 1, 1, 1)); }
  // bumper bars front and rear
  for (const sg of [-1, 1]) pb.add('steel', tube([V(-0.8 * R, -0.2 * hw, sg * 0.66 * R * sz), V(-0.42 * R, -0.22 * hw, sg * (R * sz + 0.12)), V(0.42 * R, -0.22 * hw, sg * (R * sz + 0.12)), V(0.8 * R, -0.2 * hw, sg * 0.66 * R * sz)], 0.05, k.hi ? 12 : 5, 6));
  pb.add('glow', torus(0.52 * R, 0.026, 5, n), M4.trs(0, -0.56 * hw, 0, HALF, 0, 0));
  return { head: P.head, eye: P.eye, anchors: anchors(k, [V(-0.56 * R, 0.4 * hw + 0.04, 0.5 * R * sz), V(0.56 * R, 0.4 * hw + 0.04, 0.5 * R * sz)]) };
};

/** Widder W-3 – bulldozer: V-shaped ram prow with cow-catcher slats on hydraulic rams, open cage, hazard stripes. */
const odo: Design = (k) => {
  const { hw, len, pb } = k;
  const T = shell(k, [[-0.5, 0.7, 0.36, 0.36, 4.2, 0], [-0.44, 0.96, 0.42, 0.42, 4.2, 0], [-0.3, 1, 0.36, 0.44, 4.2, 0.5], [-0.1, 1, 0.32, 0.42, 4.2, 0.58], [0.06, 0.98, 0.3, 0.4, 4.2, 0.5], [0.2, 0.94, 0.34, 0.36, 4, 0], [0.38, 0.86, 0.3, 0.32, 3.8, 0], [0.5, 0.72, 0.2, 0.26, 3.6, 0]]);
  const step = castStep(k); if (step !== null) castIn(k.pb, 'widder_heck', step, M4.t(0, 0, -1.4)); // (plan step 3ZC: its stern goes with the engines)
  seat(k, T.hip); const P = pilot(k, T.hip); levers(k, P.hands, T.floorY); pedestal(k, T.hip, T.floorY);
  dash(k, V(0, T.rimY - 0.05, T.zB - 0.12), Math.min(T.wMax * 1.2, 1.4));
  windscreen(k, 'wrap', V(0, T.rimY - 0.16, T.zB - 0.36 * (T.zB - T.zA)), T.wMax * 0.9, 0.56, 0.6);
  // ram prow: V blade with hazard stripe + cow-catcher slats (Bruchteil: eats front hits until it drops). Until 2027-01-01 both blades turned the
  // wrong way: the V opened forwards, its post stood alone in front of it and the hydraulic rams came out through the blades (plan step 3ZZA).
  const z0 = len * 0.5 + 0.34;
  part(k, 'ram', V(0, -0.1, z0), g => {
    if (step !== null) castIn(g, 'widder_pflug', step, M4.t(0, 0, z0)); // (plan step 3ZZC: forged ploughshares, tines and stem from tragwerk.py)
    for (const sd of [-1, 1]) {
      g.add('hazard', rbox(1.5 * hw, 0.14, 0.15, 0.03), M4.trs(sd * 0.7 * hw, 0, z0 - 0.13, 0.25, sd * 0.42, 0)); if (step !== null) continue;
      g.add('steel', rbox(1.5 * hw, 0.46, 0.14, 0.04), M4.trs(sd * 0.7 * hw, -0.16, z0 - 0.16, 0.25, sd * 0.42, 0));
      const nS = k.hi ? 5 : 2; for (let i = 0; i < nS; i++) g.add('dark', rbox(0.05, 0.05, 0.5, 0.012), M4.trs(sd * (0.2 + i * 1.2 / nS) * hw, -0.36, z0 + 0.14 - (i / nS) * 0.5, 0.5, 0, 0));
    }
    if (step === null) g.add('steel', rbox(0.16, 0.5, 0.2, 0.04), M4.trs(0, -0.14, z0 + 0.14, 0.25, 0, 0));
  });
  // hydraulic rams bracing the prow
  for (const sd of [-1, 1]) { pb.add('dark', cyl(0.07, 0.07, 0.5, k.hi ? 10 : 6), M4.trs(sd * 0.56 * hw, -0.02, len * 0.5 - 0.16, HALF, sd * -0.22, 0)); pb.add('chrome', cyl(0.04, 0.04, 0.4, k.hi ? 8 : 5), M4.trs(sd * 0.47 * hw, -0.02, len * 0.5 + 0.16, HALF, sd * -0.22, 0)); }
  // open cage + hazard side panels + rear bumper
  const cz0 = T.hip.z - 0.4, cz1 = T.zB - 0.16, cy = T.rimY + 0.84 * k.s;
  for (const sd of [-1, 1]) {
    pb.add('steel', tube([V(sd * T.wMax * 0.94, T.rimY, cz0), V(sd * T.wMax * 0.78, cy, cz0 + 0.04), V(sd * T.wMax * 0.78, cy, cz1 - 0.2), V(sd * T.wMax * 0.92, T.rimY + 0.04, cz1)], 0.045, k.hi ? 14 : 6, 6));
    pb.add('hazard', rbox(0.03, 0.2 * hw, 0.3 * len, 0.008), M4.t(sd * (T.wMax + 0.012), -0.06 * hw, -0.1 * len));
  }
  for (const z of [cz0 + 0.04, cz1 - 0.2]) pb.add('steel', tube([V(-T.wMax * 0.78, cy, z), V(T.wMax * 0.78, cy, z)], 0.04, 2, 6));
  pb.add('steel', rbox(1.9 * hw, 0.16, 0.14, 0.04), M4.t(0, -0.2 * hw, -len * 0.5 - 0.08));
  if (k.hi) for (const sd of [-1, 1]) pb.add('glow', rbox(0.2, 0.06, 0.03, 0.01), M4.t(sd * 0.7 * hw, -0.2 * hw, -len * 0.5 - 0.16));
  belly(k, T.wMax * 1.1, len * 0.5, -T.hBm - 0.03, -0.02 * len);
  return { head: P.head, eye: P.eye, anchors: tubAnchors(k, T) };
};

// ------------------------------------------------------------------ Session 20 / Phase 3: the four new pods
/** Tarn Cyclone – rotorcraft tub: sturdy open tub with a blunt glazed nose, roll hoop with beacon, twin tail booms with tailplane and fins, skids. */
const cyclone: Design = (k) => {
  const { hw, len, pb } = k;
  const T = shell(k, [[-0.5, 0.62, 0.36, 0.4, 3.6, 0], [-0.42, 0.9, 0.42, 0.5, 3.6, 0], [-0.3, 1, 0.4, 0.56, 3.6, 0.5], [-0.1, 1, 0.36, 0.57, 3.6, 0.6], [0.08, 0.96, 0.36, 0.55, 3.4, 0.5], [0.22, 0.86, 0.42, 0.5, 3, 0], [0.38, 0.62, 0.36, 0.4, 2.6, 0], [0.5, 0.3, 0.2, 0.22, 2.3, 0]]);
  seat(k, T.hip); const P = pilot(k, T.hip); levers(k, P.hands, T.floorY); pedestal(k, T.hip, T.floorY);
  dash(k, V(0, T.rimY - 0.05, T.zB - 0.14), Math.min(T.wMax * 1.25, 1.4));
  windscreen(k, 'dome', V(0, T.rimY - 0.02, T.zB - 0.4 * (T.zB - T.zA)), T.wMax * 0.8, 0.4, 0.62);
  // roll hoop behind the pilot with a beacon on top
  const hz = T.hip.z - 0.46, hy = T.rimY + 0.82 * k.s;
  pb.add('steel', tube([V(-T.wMax * 0.9, T.rimY - 0.04, hz), V(-T.wMax * 0.66, hy, hz), V(0, hy + 0.07, hz), V(T.wMax * 0.66, hy, hz), V(T.wMax * 0.9, T.rimY - 0.04, hz)], 0.045, k.hi ? 18 : 6, 6));
  if (k.hi) { pb.add('dark', cyl(0.05, 0.06, 0.08, 8), M4.t(0, hy + 0.13, hz)); pb.add('glow', sphere(0.045, 8, 6), M4.t(0, hy + 0.2, hz)); }
  // twin tail booms carrying a tailplane with two fins (Bruchteil: its loss costs turn)
  const bz0 = -len * 0.4, bz1 = -len * 0.5 - 1.3, by = 0.1 * hw;
  for (const sd of [-1, 1]) {
    pb.add('steel', tube([V(sd * hw * 0.6, by, bz0), V(sd * hw * 0.68, by + 0.16, (bz0 + bz1) / 2), V(sd * hw * 0.68, by + 0.24, bz1)], 0.06, k.hi ? 10 : 4, 6));
    if (k.hi) pb.add('steel', tube([V(sd * hw * 0.66, by + 0.12, (bz0 + bz1) / 2 + 0.1), V(sd * hw * 0.4, T.rimY, -len * 0.47)], 0.025, 2, 5)); // brace
  }
  part(k, 'tail', V(0, by + 0.3, bz1), g => {
    g.add('hull', rbox(hw * 1.72, 0.05, 0.44, 0.015), M4.t(0, by + 0.26, bz1 - 0.05), SEC);
    for (const sd of [-1, 1]) g.add('hull', fin([[0, 0], [0.52, 0], [0.3, 0.54], [0.06, 0.58]], 0.04), M4.t(sd * hw * 0.68, by + 0.27, bz1 - 0.3), SEC);
    if (k.hi) for (const sd of [-1, 1]) g.add('glow', sphere(0.03, 6, 4), M4.t(sd * hw * 0.68, by + 0.86, bz1 - 0.2));
  });
  // landing skids under the tub
  for (const sd of [-1, 1]) {
    pb.add('steel', tube([V(sd * hw * 0.62, -T.hBm - 0.02, len * 0.34), V(sd * hw * 0.66, -T.hBm - 0.09, len * 0.24), V(sd * hw * 0.66, -T.hBm - 0.09, -len * 0.3), V(sd * hw * 0.62, -T.hBm - 0.03, -len * 0.38)], 0.032, k.hi ? 12 : 5, 5));
    if (k.hi) for (const z of [0.16, -0.2]) pb.add('steel', cyl(0.022, 0.022, 0.14, 5), M4.t(sd * hw * 0.64, -T.hBm - 0.02, len * z));
  }
  belly(k, T.wMax * 0.9, len * 0.44, -T.hBm - 0.03, -0.02 * len);
  if (k.hi) for (const sd of [-1, 1]) pb.add('glow', rbox(0.16, 0.05, 0.03, 0.01), M4.t(sd * hw * 0.34, 0.02, len * 0.49)); // nose lamps
  return { head: P.head, eye: P.eye, anchors: tubAnchors(k, T) };
};

/** Lyss Halo-9 – glass drop in a gimbal: slim boat hull under a long bubble canopy, a flat ring round the hull like the ring wings,
 *  a chrome arch over the canopy, tail sting. */
const halo: Design = (k) => {
  const { hw, len, pb } = k;
  const T = shell(k, [[-0.5, 0.04, 0.04, 0.04, 2.2, 0], [-0.4, 0.4, 0.2, 0.3, 2.3, 0], [-0.26, 0.78, 0.22, 0.48, 2.4, 0.62], [-0.08, 0.94, 0.2, 0.54, 2.5, 0.7], [0.1, 0.9, 0.2, 0.52, 2.5, 0.66], [0.26, 0.66, 0.22, 0.42, 2.4, 0], [0.4, 0.34, 0.18, 0.26, 2.2, 0], [0.5, 0.05, 0.05, 0.05, 2, 0]]);
  const lean = 0.22; seat(k, T.hip, lean); const P = pilot(k, T.hip, lean); levers(k, P.hands, T.floorY); pedestal(k, T.hip, T.floorY);
  dash(k, V(0, T.rimY - 0.04, T.zB - 0.14), Math.min(T.wMax * 1.2, 1.0));
  windscreen(k, 'bubble', V(0, T.rimY - 0.03, (T.zA + T.zB) * 0.5 - 0.04), T.wMax * 0.94, 0.8 * k.s, (T.zB - T.zA) * 0.57);
  // gimbal: a flat ring round the hull (secondary paint, light strip like the ring wings) on four stub struts
  const ax = hw * 1.26, az = len * 0.57, ry = T.rimY - 0.02, n = k.hi ? 40 : 14;
  const ring = (r: number, y: number) => M4.trs(0, y, 0, HALF, 0, 0, ax * r, az * r, 1);
  pb.add('hull', torus(1, 0.036, 6, n), ring(1, ry), SEC);
  pb.add('glow', torus(1, 0.011, 4, n), ring(1, ry + 0.04));
  for (const sd of [-1, 1]) { pb.add('steel', rbox(ax - T.wMax + 0.1, 0.05, 0.14, 0.015), M4.t(sd * (ax + T.wMax) / 2, ry, 0)); pb.add('steel', rbox(0.1, 0.05, 0.2, 0.015), M4.t(0, ry, sd * (az - 0.08))); }
  // chrome arch over the canopy (Bruchteil: its loss costs turn)
  part(k, 'arch', V(0, ry + 1, T.hip.z), g => {
    g.add('chrome', torus(1, 0.03, 6, k.hi ? 28 : 10, Math.PI), M4.trs(0, ry, T.hip.z - 0.08, 0, 0, 0, ax, 1.06 * k.s + 0.1, 1));
    if (k.hi) g.add('glow', sphere(0.035, 8, 6), M4.t(0, ry + 1.06 * k.s + 0.14, T.hip.z - 0.08));
  });
  // tail sting and two small stabiliser vanes
  pb.add('chrome', lathe(prof([[0, -0.6], [0.03, -0.2], [0.05, 0]]), k.hi ? 10 : 6, 0), M4.t(0, 0, -len * 0.5 + 0.03));
  for (const sd of [-1, 1]) pb.add('hull', fin([[0, 0], [0.4, 0], [0.12, 0.3]], 0.03), M4.trs(sd * 0.06, 0.04, -len * 0.47, 0, 0, sd * -0.9), SEC);
  belly(k, T.wMax * 0.8, len * 0.42, -T.hBm - 0.03, 0);
  const a = 0.62; // the cables meet the ring left and right of the nose
  return { head: P.head, eye: P.eye, anchors: anchors(k, [V(-Math.sin(a) * ax, ry + 0.07, Math.cos(a) * az), V(Math.sin(a) * ax, ry + 0.07, Math.cos(a) * az)]) };
};

/** Dorn Manta – low arrow sled: flat arrowhead hull, reclined pilot behind a wrap screen, delta wing plates, twin fins, slot lights at the stern. */
const manta: Design = (k) => {
  const { hw, len, pb } = k;
  const T = shell(k, [[-0.5, 0.86, 0.2, 0.3, 3.4, 0], [-0.42, 1, 0.26, 0.4, 3.4, 0], [-0.26, 0.98, 0.26, 0.46, 3.2, 0.56], [-0.06, 0.86, 0.24, 0.48, 3, 0.62], [0.12, 0.66, 0.24, 0.44, 2.8, 0.5], [0.26, 0.46, 0.26, 0.36, 2.6, 0], [0.4, 0.24, 0.16, 0.22, 2.4, 0], [0.5, 0.04, 0.04, 0.05, 2, 0]]);
  const hip = V(0, T.floorY * 0.42, T.hip.z - 0.08), lean = 0.42;
  seat(k, hip, lean); const P = pilot(k, hip, lean); levers(k, P.hands, T.floorY); pedestal(k, hip, T.floorY);
  dash(k, V(0, T.rimY - 0.04, T.zB - 0.12), Math.min(T.wMax * 1.1, 1.3), -0.8);
  windscreen(k, 'wrap', V(0, T.rimY - 0.2, T.zB - 0.36 * (T.zB - T.zA)), T.wMax * 0.9, 0.66, 0.86);
  // delta wing plates from the nose to the stern tips (Bruchteile: grip)
  for (const sd of [-1, 1]) part(k, sd < 0 ? 'deltaL' : 'deltaR', V(sd * hw * 1.1, 0, -0.2 * len), g => {
    const w = foil([[0, 0], [0.62 * hw, 0.74 * len], [0.7 * hw, 0.9 * len], [0, 0.82 * len]], 0.04, 0.012); w.rotateX(-HALF); // x = outwards, shape +y = backwards
    const m = M4.trs(sd * hw * 0.5, -0.06, 0.4 * len, 0, 0, sd * -0.07); if (sd < 0) m.multiply(M4.mirrorX());
    g.add('hull', w, m, SEC);
    if (k.hi) g.add('glow', sphere(0.03, 6, 4), M4.t(sd * hw * 1.18, -0.11, -0.47 * len));
  });
  // twin fins like the engines' (Bruchteile: turn)
  for (const sd of [-1, 1]) part(k, sd < 0 ? 'finL' : 'finR', V(sd * hw * 0.62, 0.4, -0.4 * len), g => g.add('hull', fin([[0, 0], [0.74, 0], [0.2, 0.52], [0.02, 0.55]], 0.04), M4.t(sd * hw * 0.62, 0.2 * hw, -0.5 * len + 0.02), SEC));
  // slot lights across the stern, chrome arrow tip, headrest fairing
  pb.add('dark', rbox(hw * 1.5, 0.1, 0.05, 0.015), M4.t(0, 0, -len * 0.5 - 0.01));
  pb.add('glow', rbox(hw * 1.36, 0.04, 0.03, 0.008), M4.t(0, 0, -len * 0.5 - 0.03));
  pb.add('chrome', lathe(prof([[0.04, 0], [0.026, 0.2], [0, 0.5]]), k.hi ? 10 : 6, 0), M4.t(0, 0, len * 0.5 - 0.03));
  pb.add('hull', loft([{ z: -0.5, w: 0.03, hT: 0.02, hB: 0.02 }, { z: -0.3, w: 0.2, hT: 0.2, hB: 0.06 }, { z: 0, w: 0.24, hT: 0.26, hB: 0.06 }, { z: 0.2, w: 0.06, hT: 0.05, hB: 0.03 }], k.hi ? 12 : 6, 3), M4.t(0, T.rimY + 0.02, T.zA + 0.34));
  belly(k, T.wMax * 0.9, len * 0.5, -T.hBm - 0.03, -0.08 * len);
  return { head: P.head, eye: P.eye, anchors: tubAnchors(k, T) };
};

/** Quill Voltspire – reactor ball: a closed bowl below, a glass ball inside a cage of hoops above (two hoops frame the view like
 *  A-pillars, the back is ribbed and plated), equipment pack behind the seat, console on a stalk, tall discharge mast on top.
 *  (First version: an open ball of five hoops – the user found the pod too open.) */
const volt: Design = (k) => {
  const { hw, pb } = k; const r = hw * 0.86, cy = 0.06, n = k.hi ? 36 : 12, tr = 0.028, yaw = 0.72, ri = r - 0.05, m = k.hi ? 8 : 4;
  // bowl: outer skin from the bottom up to the equator, rim, inner skin down to a flat floor
  const bowl: [number, number, (0 | 1)?][] = [];
  for (let i = 0; i <= m; i++) { const a = (i / m) * HALF; bowl.push([r * Math.sin(a), cy - r * Math.cos(a)]); }
  bowl[m][2] = 1; bowl.push([ri, cy, 1]);
  const aF = Math.acos(Math.min(0.99, (cy + 0.5 * hw) / ri)); // where the inner skin meets the floor (0.5·hw under the cockpit origin)
  for (let i = m - 1; i >= 1; i--) { const a = aF + (HALF - aF) * (i / m); bowl.push([ri * Math.sin(a), cy - ri * Math.cos(a)]); }
  bowl.push([ri * Math.sin(aF), -0.5 * hw, 1], [0, -0.5 * hw]);
  pb.add('hull', lathe(prof(bowl), n, 2).rotateX(-HALF));
  pb.add('steel', torus(r, tr * 1.2, 6, n), M4.trs(0, cy, 0, HALF, 0, 0));                       // rim on the equator
  // glass ball over the bowl, plated at the back (secondary paint) up to the lower rib ring
  pb.add('glass', sphere(r * 0.985, n, k.hi ? 10 : 5, 0, Math.PI * 2, 0, HALF), M4.t(0, cy, 0));
  pb.add('hull', sphere(r * 0.995, k.hi ? 14 : 6, k.hi ? 4 : 2, Math.PI * 1.5 - 0.9, 1.8, Math.acos(0.4), HALF - Math.acos(0.4)), M4.t(0, cy, 0), SEC);
  // cage: one hoop over the pilot from side to side, two diagonal hoops (pillars left and right of the view), ribs down the back
  const arc = (ry: number, a = Math.PI) => pb.add('steel', torus(r, tr, 6, Math.max(6, Math.round(n * a / (Math.PI * 2))), a), M4.trs(0, cy, 0, 0, ry, 0));
  arc(0); for (const sd of [-1, 1]) arc(HALF + sd * yaw);
  for (const b of k.hi ? [-0.5, 0, 0.5] : [0]) arc(HALF + b, HALF);                              // quarter ribs from the top joint down to the rear rim
  pb.add('steel', torus(r * Math.sqrt(1 - 0.72 * 0.72), tr * 0.8, 5, n), M4.trs(0, cy + 0.72 * r, 0, HALF, 0, 0));
  pb.add('steel', torus(r * Math.sqrt(1 - 0.4 * 0.4), tr * 0.8, 5, Math.max(6, n >> 1), Math.PI), M4.trs(0, cy + 0.4 * r, 0, -HALF, 0, 0)); // rib ring round the back
  if (k.hi) for (const a of [yaw, -yaw, HALF, -HALF, Math.PI - yaw, yaw - Math.PI]) pb.add('copper', sphere(0.05, 8, 6), M4.t(Math.sin(a) * r, cy, Math.cos(a) * r)); // joints on the rim
  const hip = V(0, -0.3 * hw, -0.1);
  seat(k, hip); const P = pilot(k, hip); levers(k, P.hands, -0.5 * hw); pedestal(k, hip, -0.5 * hw);
  // equipment pack behind the seat: capacitor block, two coils, feed line up the centre rib to the mast
  pb.add('dark', rbox(0.5, 0.3, 0.16, 0.03), M4.t(0, hip.y + 0.2, hip.z - 0.36));
  if (k.hi) {
    for (const sd of [-1, 1]) { pb.add('copper', torus(0.07, 0.02, 5, 10), M4.trs(sd * 0.14, hip.y + 0.42, hip.z - 0.36, HALF, 0, 0)); pb.add('glow', sphere(0.022, 6, 4), M4.t(sd * 0.2, hip.y + 0.26, hip.z - 0.27)); }
    pb.add('rubber', tube([V(0, hip.y + 0.36, hip.z - 0.4), V(0, cy + 0.5 * r, -0.8 * r), V(0, cy + 0.9 * r, -0.36 * r), V(0, cy + r - 0.02, -0.04)], 0.022, 10, 5));
  }
  // console on a stalk
  dash(k, V(0, cy + 0.01, r * 0.68), 0.46, -1.05);
  pb.add('steel', tube([V(0, -0.5 * hw, r * 0.36), V(0, cy - 0.2, r * 0.6), V(0, cy - 0.03, r * 0.68)], 0.03, 6, 6));
  // discharge mast (Bruchteil) on the top joint
  pb.add('dark', cyl(0.07, 0.09, 0.08, 10), M4.t(0, cy + r + 0.02, 0));
  part(k, 'mast', V(0, cy + r + 0.7, 0), g => {
    g.add('chrome', cyl(0.012, 0.028, 1.3, 6), M4.t(0, cy + r + 0.68, 0));
    for (let i = 0; i < 3; i++) g.add('dark', torus(0.07 - i * 0.015, 0.014, 5, k.hi ? 12 : 6), M4.trs(0, cy + r + 0.32 + i * 0.3, 0, HALF, 0, 0));
    g.add('glow', sphere(0.04, 8, 6), M4.t(0, cy + r + 1.35, 0));
  });
  // light ring under the bowl
  { const rg = 0.34 * hw, a = Math.asin(rg / r); pb.add('glow', torus(rg, 0.02, 5, n), M4.trs(0, cy - r * Math.cos(a) - 0.012, 0, HALF, 0, 0)); }
  return { head: P.head, eye: P.eye, anchors: anchors(k, [V(-Math.sin(yaw) * r, cy + 0.07, Math.cos(yaw) * r), V(Math.sin(yaw) * r, cy + 0.07, Math.cos(yaw) * r)]) };
};

/** A long needle nose, inset windscreen, swept tail sails and a removable diffuser. */
const kestrel: Design = k => {
  const { pb, hw, len, hi } = k;
  const t = shell(k, [
    [-0.5, 0.55, 0.27, 0.27, 3.4, 0], [-0.423, 0.88, 0.49, 0.376, 3.5, 0], [-0.316, 0.96, 0.508, 0.51, 3, 0],
    [-0.227, 1, 0.48, 0.554, 3.25, 0.51], [-0.05, 0.948, 0.394, 0.536, 3.2, 0.616], [0.079, 0.826, 0.34, 0.44, 2.71, 0.48],
    [0.169, 0.695, 0.306, 0.359, 2.46, 0], [0.317, 0.408, 0.208, 0.274, 2.23, 0], [0.485, 0.155, 0.087, 0.118, 2.37, 0], [0.5, 0.1, 0.05, 0.06, 2.4, 0],
  ]);
  const step = castStep(k); if (step !== null) castIn(k.pb, 'kestrel_heck', step, M4.t(0, 0, -2.14)); // (plan step 3ZC: its stern goes with the engines)
  seat(k, t.hip, 0.136); const P = pilot(k, t.hip, 0.136); levers(k, P.hands, t.floorY); pedestal(k, t.hip, t.floorY);
  dash(k, V(0, t.rimY - 0.049, t.zB - 0.263), 1.11);
  windscreen(k, 'wrap', V(0, t.rimY - 0.117, 0.017), 0.81, 0.729, 0.927);
  pb.add('dark', torus(0.622, 0.065, 5, hi ? 26 : 10, Math.PI), M4.trs(0, 0.401, t.zA + 0.08, -0.145));
  pb.add('hull', rbox(0.351, 0.135, 0.185, 0.032), M4.t(0, 1.009, t.zA), SEC);
  pb.add('glow', rbox(0.223, 0.034, 0.02), M4.t(0, 1.012, t.zA - 0.093));
  for (const s of [-1, 1]) {
    const sx = hw * s;
    const side = (x: number, y: number, z: number, tilt = 0) => M4.trs(x * sx, y, z, 0, 0, -s * tilt);
    pb.add('dark', fin([[-2, 0.007], [-1.286, 0.568], [-0.157, 0.215], [0.192, 0], [-0.54, -0.167]], 0.204), side(0.864, 0, 0));
    part(k, s < 0 ? 'sailL' : 'sailR', V(sx, 0.721, -1.62), g => {
      const root = side(0.829, 0.1, 0, 0.372);
      const step = castStep(k); if (step !== null) { castIn(g, 'kestrel_segel', step, s < 0 ? root.multiply(M4.mirrorX()) : root); return; } // (plan step 3ZS: leitwerk.py, same outline)
      g.add('hull', fin([[-2.531, 1.293], [-1.965, 1.251], [-0.346, 0.104], [-0.675, 0.028], [-1.95, 0.092]], 0.095), root);
      g.add('hull', fin([[-2.328, 0.993], [-1.62, 1.017], [-1.32, 0.795], [-2.223, 0.785]], 0.132), root, SEC);
      g.add('steel', fin([[-2.567, 1.343], [-1.951, 1.282], [-1.821, 1.18], [-2.482, 1.184]], 0.133), root);
      g.add('glow', sphere(0.052, 6, 4), root.clone().multiply(M4.t(0, 1.289, -2.505)));
    });
    pb.add('hull', loft([
      { z: -1.709, w: 0.047, hT: 0.115, hB: 0.092 }, { z: -1.029, w: 0.23, hT: 0.234, hB: 0.181 },
      { z: -0.441, w: 0.18, hT: 0.129, hB: 0.116 }, { z: 0.561, w: 0.021, hT: 0.038, hB: 0.043 },
    ], hi ? 16 : 7, 0), side(0.925, -0.165, 0));
    pb.add('steel', cyl(0.157, 0.205, 0.4, hi ? 14 : 7).rotateX(HALF), side(0.294, 0.03, -2.084));
    pb.add('dark', cyl(0.191, 0.194, 0.055, 12).rotateX(HALF), side(0.294, 0.03, -2.292));
    pb.add('glow', torus(0.129, 0.031, 5, hi ? 16 : 9), side(0.294, 0.03, -2.317));
    if (hi) {
      for (let j = 0; j < 3; j++) {
        const y = 0.091 + j * 0.05;
        pb.add(j === 1 ? 'copper' : 'dark', tube([V(0.744 * sx, y, -1.74), V(1.068 * sx, y, -0.732), V(0.94 * sx, y, -0.071), V(0.761 * sx, y * 0.51, 0.669)], 0.021, 15, 6));
      }
      for (let j = 0; j < 5; j++) pb.add('dark', rbox(0.378, 0.037, 0.043), M4.trs(s * 0.316, 0.408 + j * 0.032, -1.941 + j * 0.115, -0.48));
      pb.add('glow', rbox(0.059, 0.052, 0.407), M4.trs(s * 0.301, 0.012, 1.703, 0, -s * 0.376));
    }
  }
  part(k, 'diffuser', V(0, -0.285, -2.161), g => {
    g.add('hull', rbox(1.395, 0.127, 0.441, 0.039), M4.t(0, -0.278, -2.122), SEC);
    for (let j = -4; j <= 4; j++) g.add('steel', rbox(0.034, 0.231, 0.41), M4.trs(j * 0.15, -0.423, -2.147, -0.35));
  });
  belly(k, hw * 1.06, len * 0.421, -t.hBm - 0.034, -0.39);
  return { head: P.head, eye: P.eye, anchors: tubAnchors(k, t) };
};

/** A low lenticular cockpit nested in an inclined split repulsor ring. */
const vanta: Design = k => {
  const { pb, hw, hi } = k;
  const t = shell(k, [
    [-0.5, 0.13, 0.13, 0.16, 2, 0], [-0.39, 0.59, 0.39, 0.344, 2, 0], [-0.305, 0.86, 0.42, 0.411, 2.27, 0],
    [-0.146, 0.956, 0.374, 0.49, 2.18, 0.57], [0, 1, 0.351, 0.505, 2.12, 0.615], [0.169, 0.938, 0.334, 0.447, 2.41, 0.49],
    [0.308, 0.739, 0.366, 0.319, 2.4, 0], [0.449, 0.373, 0.235, 0.192, 2.44, 0], [0.5, 0.099, 0.106, 0.061, 2, 0],
  ]);
  seat(k, t.hip, 0.211); const P = pilot(k, t.hip, 0.211); levers(k, P.hands, t.floorY); pedestal(k, t.hip, t.floorY);
  dash(k, V(0, t.rimY - 0.042, t.zB - 0.37), 1.214);
  windscreen(k, 'bubble', V(0, t.rimY - 0.058, -0.074), 0.937, 0.867, 1.14);
  const hoop = (r: number, w: number) => torus(r, w, hi ? 7 : 4, hi ? 38 : 15).scale(1, 1.285, 1).rotateX(1.383);
  pb.add('hull', hoop(1.351, 0.123), undefined, SEC);
  pb.add('glow', hoop(1.447, 0.036));
  pb.add('steel', hoop(1.254, 0.051));
  for (const s of [-1, 1]) {
    const sx = s * hw;
    for (const f of [-1, 1]) {
      const m = M4.trs(sx * 0.88, 0.147 * f, 0.784 * f, 0, -s * f * 0.426, 0);
      pb.add('hull', rbox(0.771, 0.125, 0.34, 0.039), m);
      if (hi) for (const j of [-1, 1]) pb.add('steel', rbox(0.773, 0.087, 0.035), m.clone().multiply(M4.t(0, 0, j * 0.184)));
    }
    const root = M4.trs(s * 1.362, -0.028, -0.13, 0, 0, s * 0.33);
    part(k, `vane${s < 0 ? 'L' : 'R'}`, V(s * 1.43, -0.192, -0.452), g => {
      g.add('hull', fin([[-1.478, -0.624], [-0.31, -0.053], [0.752, 0.147], [0.48, -0.195], [-0.842, -0.599]], 0.21), root);
      g.add('hull', fin([[-1.095, -0.478], [-0.666, -0.24], [-0.341, -0.433], [-0.753, -0.59]], 0.241), root, SEC);
      g.add('glow', tube([V(0, -0.635, -1.4), V(0, -0.624, -0.853), V(0, -0.21, 0.41)], 0.026, 9, 5), root);
    });
    pb.add('dark', fin([[-1.364, -0.16], [-1.522, 0.47], [-1.176, 0.419], [-0.294, 0.03]], 0.189), M4.t(sx * 0.607, 0, 0));
    pb.add('glow', sphere(0.123, 9, 5), M4.trs(sx * 0.606, 0.219, -1.453, 0, 0, 0, 0.53, 1.26, 1));
    if (hi) for (let j = 0; j < 6; j++) {
      const a = j * 0.091, m = M4.trs(s * Math.cos(a) * 1.339, -Math.sin(a) * 0.325, -Math.sin(a) * 1.731, 0.18, a * s * -0.79);
      pb.add('chrome', rbox(0.264, 0.287, 0.059), m);
    }
  }
  belly(k, 1.027, 1.142, -t.hBm - 0.034, 0);
  return { head: P.head, eye: P.eye, anchors: anchors(k, [V(-1.063, 0.246, 1.092), V(1.063, 0.246, 1.092)]) };
};

// CODEX-01: the viewer's open boat with a small windscreen, two outrigger jets,
// swept rudders, orange head fairing and a whip aerial on its trailing edge.
const codex: Design = k => {
  const { pb, hw, hi } = k;
  const t = shell(k, [
    [-0.5, 0.258, 0.163, 0.142, 2.7, 0], [-0.41, 0.672, 0.291, 0.357, 2.3, 0], [-0.251, 0.914, 0.56, 0.519, 2.4, 0],
    [-0.172, 0.979, 0.517, 0.552, 2.5, 0.481], [-0.051, 1, 0.416, 0.561, 2.25, 0.639], [0.106, 0.95, 0.394, 0.511, 2.3, 0.57],
    [0.173, 0.886, 0.353, 0.461, 2.4, 0], [0.357, 0.596, 0.244, 0.384, 2.2, 0], [0.5, 0.148, 0.073, 0.128, 2.9, 0],
  ]);
  seat(k, t.hip, 0.13); const p = pilot(k, t.hip, 0.13); levers(k, p.hands, t.floorY); pedestal(k, t.hip, t.floorY);
  dash(k, V(0, t.rimY - 0.063, t.zB - 0.263), 1.14);
  windscreen(k, 'wrap', V(0, t.rimY - 0.09, 0.184), 0.867, 0.457, 0.944);
  pb.add('dark', fin([[-2.34, 0.068], [-1.181, 0.243], [-0.913, 0.843], [-1.19, 0.884]], 0.526), M4.t(0, 0.035, 0));
  pb.add('hull', fin([[-2.304, 0.128], [-1.233, 0.98], [-0.974, 0.923], [-1.409, 0.548]], 0.414));
  pb.add('steel', rbox(0.32, 0.135, 0.101, 0.029), M4.t(0, -0.038, 2.355));
  pb.add('glow', rbox(0.23, 0.028, 0.036), M4.t(0, -0.036, 2.411));
  for (const s of [-1, 1]) {
    const x = s * hw;
    pb.add('dark', fin([[-2.417, 0.094], [-2.09, 0.312], [-0.286, -0.342], [-1.104, -0.484]], 0.251), M4.t(x * 0.88, 0, 0));
    part(k, s < 0 ? 'rudderL' : 'rudderR', V(x, 0.486, -1.994), g => {
      const root = M4.trs(x * 0.873, 0, 0, 0, 0, -s * 0.168);
      g.add('hull', fin([[-2.701, 1.096], [-2.372, 1.09], [-0.625, -0.234], [-1.35, -0.132]], 0.116), root);
      g.add('hull', fin([[-2.132, 0.555], [-1.754, 0.622], [-1.586, 0.491], [-1.985, 0.411]], 0.13), root, SEC);
      g.add('chrome', fin([[-2.735, 1.127], [-2.391, 1.111], [-2.272, 1.021], [-2.621, 0.994]], 0.152), root);
    });
    pb.add('steel', cyl(0.154, 0.225, 1.83, hi ? 18 : 8).rotateX(HALF), M4.trs(0.91*x, -0.219, -1.493, 0.171));
    pb.add('dark', cyl(0.251, 0.244, 0.245, 12).rotateX(HALF), M4.t(0.91*x, -0.073, -2.274));
    pb.add('glow', torus(0.154, 0.027, 5, hi ? 22 : 8), M4.t(0.91*x, -0.073, -2.402));
    pb.add('dark', tube([V(0.191*x, -0.088, 2.311), V(0.818*x, -0.163, 1.039), V(x, -0.226, -0.103), V(0.925*x, -0.194, -1.52)], 0.055, hi ? 23 : 8, 6));
    if (hi) {
      pb.add('chrome', tube([V(0.43*x, -0.154, 1.974), V(0.832*x, -0.232, 1.013), V(x, -0.327, -0.114), V(0.911*x, -0.294, -1.462)], 0.031, 17, 6));
      pb.add('copper', tube([V(0.721*x, 0.203, 1.077), V(0.98*x, 0.145, 0.328), V(x, 0.113, -0.527), V(0.921*x, 0.076, -1.291)], 0.028, 21, 6));
      for (let i = 0; i < 5; i++) pb.add('steel', rbox(0.049, 0.157, 0.037), M4.trs(x * 1.028, 0.031, -0.166 + i * 0.089, -0.47));
    }
  }
  part(k, 'trim', V(0, 1.107, -1.773), g => {
    g.add('steel', cyl(0.011, 0.039, 1.256, 7), M4.trs(0, 1.084, -1.923, -0.452));
    g.add('glow', sphere(0.029, 7, 4), M4.t(0, 1.644, -2.197));
  });
  belly(k, 0.92, 2.188, -t.hBm - 0.043, -0.127);
  return { head: p.head, eye: p.eye, anchors: anchors(k, [V(-0.76, 0.199, 1.142), V(0.76, 0.199, 1.142)]) };
};

// Vesper: an oval pressure cabin, swept split booms, an annular thruster and two feelers.
const vesper: Design = k => {
  const { pb, hi } = k;
  const t = shell(k, [
    [-0.5, 0.352, 0.274, 0.318, 2, 0], [-0.339, 0.774, 0.441, 0.418, 2, 0], [-0.252, 0.85, 0.47, 0.521, 2, 0.44],
    [-0.1, 0.959, 0.38, 0.578, 2, 0.6], [0.069, 1, 0.354, 0.553, 2, 0.581], [0.204, 0.922, 0.371, 0.49, 2, 0],
    [0.394, 0.45, 0.179, 0.297, 2.27, 0], [0.5, 0.071, 0.041, 0.085, 2.1, 0],
  ]);
  seat(k, t.hip, 0.292); const p = pilot(k, t.hip, 0.292); levers(k, p.hands, t.floorY); pedestal(k, t.hip, t.floorY);
  dash(k, V(0, t.rimY - 0.053, t.zB - 0.258), 0.995);
  windscreen(k, 'bubble', V(0, 0.233, -0.22), 0.796, 0.768, 1.201);
  pb.add('steel', torus(0.326, 0.061, 6, hi ? 22 : 9), M4.t(0, 0, -1.828));
  pb.add('dark', cyl(0.305, 0.294, 0.191, hi ? 22 : 9).rotateX(HALF), M4.t(0, 0, -1.83));
  pb.add('glow', torus(0.216, 0.039, 5, hi ? 16 : 7), M4.t(0, 0, -1.926));
  for (const s of [-1, 1]) {
    const wing = M4.trs(0.695*s, 0, 0, 0, s * -0.219, -s * 0.382);
    pb.add('hull', fin([[-2.389, 0.87], [-0.989, 0.294], [0.732, 0.085], [0.293, -0.197], [-1.351, -0.016]], 0.182), wing);
    pb.add('hull', fin([[-2.415, 0.904], [-1.301, 0.416], [-1.526, 0.192]], 0.211), wing, SEC);
    pb.add('glow', tube([V(0, 0.072, -1.437), V(0, -0.092, -0.771), V(0, -0.184, 0.291)], 0.036, 9, 5), wing);
    part(k, s < 0 ? 'whiskerL' : 'whiskerR', V(s, 0, 1.394), g => {
      g.add('hull', fin([[0.284, 0.183], [2.331, -0.183], [0.665, -0.317]], 0.155), M4.trs(0.858*s, -0.017, 0, 0, 0.149*s), SEC);
      g.add('chrome', cyl(0.033, 0.067, 1.672, 6).rotateX(HALF), M4.trs(1.079*s, -0.161, 1.452, 0.069, 0.15*s));
      g.add('glow', sphere(0.058, 7, 5), M4.t(1.208*s, -0.217, 2.293));
    });
    if (hi) for (const i of [0, 1, 2]) pb.add(i === 1 ? 'copper' : 'dark', tube([V(0.332*s, -0.074, -1.794), V(0.91*s, 0.11 - 0.067*i, -0.569), V(0.941*s, 0.047 - 0.061*i, 0.386)], 0.031, 19, 6));
  }
  belly(k, 0.806, 1.398, -t.hBm - 0.015, 0);
  return { head: p.head, eye: p.eye, anchors: tubAnchors(k, t) };
};

// Bastion: industrial tug with a twin roll bar, radiator ears and a wide rear aerofoil.
const bastion: Design = k => {
  const { pb, hi } = k;
  const t = shell(k, [
    [-0.5, 0.687, 0.234, 0.325, 5.2, 0], [-0.363, 0.981, 0.497, 0.52, 5.8, 0], [-0.219, 1, 0.455, 0.541, 5.2, 0.47],
    [0, 0.948, 0.391, 0.513, 4.5, 0.538], [0.121, 0.869, 0.354, 0.484, 4.3, 0.446], [0.239, 0.848, 0.377, 0.458, 5.4, 0],
    [0.43, 0.723, 0.252, 0.336, 5.4, 0], [0.5, 0.571, 0.147, 0.188, 6.5, 0],
  ]);
  seat(k, t.hip); const p = pilot(k, t.hip); levers(k, p.hands, t.floorY); pedestal(k, t.hip, t.floorY);
  dash(k, V(0, t.rimY - 0.074, t.zB - 0.313), 1.398);
  windscreen(k, 'wrap', V(0, 0.277, 0.139), 0.946, 0.628, 0.942);
  for (const z of [-1.217, -0.92]) pb.add('dark', torus(0.713, 0.072, 6, hi ? 22 : 10, Math.PI), M4.t(0, 0.424, z));
  pb.add('steel', rbox(1.528, 0.151, 0.216, 0.037), M4.t(0, -0.112, 1.919));
  pb.add('hazard', rbox(0.849, 0.107, 0.049), M4.t(0, -0.092, 2.036));
  pb.add('interior', rbox(1.413, 0.389, 0.062), M4.t(0, -0.039, -1.944));
  for (let i = -4; i <= 4; i++) pb.add('chrome', rbox(0.032, 0.326, 0.04), M4.t(0.146*i, -0.046, -1.986));
  for (const s of [-1, 1]) {
    pb.add('dark', rbox(0.37, 0.625, 1.623, 0.074), M4.t(s*1.138, -0.145, -0.743));
    part(k, s < 0 ? 'ductL' : 'ductR', V(1.282*s, 0.068, -0.705), g => {
      g.add('hull', rbox(0.46, 0.54, 1.061, 0.083), M4.t(1.302*s, 0.072, -0.794), SEC);
      g.add('dark', rbox(0.039, 0.375, 0.843), M4.t(s*1.533, 0.072, -0.794));
      for (let j = -3; j <= 3; j++) g.add('steel', rbox(0.113, 0.365, 0.036).rotateY(s*0.61), M4.t(1.57*s, 0.071, -0.798 + 0.113*j));
      g.add('glow', rbox(0.297, 0.064, 0.041), M4.t(s*1.302, 0.224, -1.342));
    });
    pb.add('steel', tube([V(1.177*s, -0.389, -1.383), V(1.211*s, -0.397, 0.039), V(0.992*s, -0.286, 1.165), V(0.648*s, -0.179, 1.913)], 0.086, hi ? 16 : 6, 6));
    pb.add('dark', fin([[-2.182, 0.756], [-1.23, 0.093], [-1.971, 0.048]], 0.115), M4.t(0.838*s, 0, 0));
    if (hi) for (let i = 0; i < 4; i++) pb.add('steel', cyl(0.069, 0.078, 0.291, 7).rotateZ(HALF), M4.t(s * 0.917, 0.382, -1.247 + i * 0.289));
  }
  part(k, 'rail', V(0, 0.784, -2.015), g => {
    g.add('hull', rbox(3.164, 0.143, 0.507, 0.039), M4.trs(0, 0.742, -2.064, 0.173));
    g.add('glow', rbox(2.619, 0.048, 0.061), M4.t(0, 0.772, -2.313));
    for (const s of [-1, 1]) g.add('hull', rbox(0.089, 0.32, 0.719, 0.02), M4.t(1.555*s, 0.762, -2.072), SEC);
  });
  belly(k, 1.563, 2.394, -t.hBm - 0.027, 0);
  return { head: p.head, eye: p.eye, anchors: anchors(k, [V(-0.809, 0.327, 1.352), V(0.809, 0.327, 1.352)]) };
};

// GPT-01: swept pressure capsule. The two winches sit in the wing roots, not on the nose.
const gpt01: Design = k => {
  const { pb, hi } = k;
  const t = shell(k, [
    [-0.5,0.634,0.314,0.291,3.8,0],[-0.337,0.922,0.441,0.46,3.1,0],[-0.188,0.968,0.433,0.54,3.2,0.52],
    [0,0.912,0.394,0.558,3.4,0.626],[0.183,0.698,0.29,0.551,3.1,0.386],[0.289,0.535,0.198,0.514,3.6,0],
    [0.451,0.314,0.064,0.406,4.4,0],[0.5,0.253,0.04,0.335,4.7,0],
  ]);
  seat(k,t.hip,0.171); const p = pilot(k,t.hip,0.171); levers(k,p.hands,t.floorY); pedestal(k, t.hip, t.floorY);
  dash(k, V(0,t.rimY-0.054,t.zB-0.29), 1.051);
  windscreen(k,'bubble',V(0,0.231,-0.186),0.751,0.761,1.322);
  pb.add('dark',rbox(0.486,0.21,0.124),M4.t(0,-0.167,2.166));
  pb.add('glow',rbox(0.327,0.038,0.037),M4.t(0,-0.197,2.224));
  for (const s of [-1,1]) {
    const x = s*1.14, at = (z: number) => M4.t(x,0,z);
    const tubeZ = (r: number, length: number) => cyl(r,r,length,hi?20:9).rotateX(HALF);
    pb.add('dark',tubeZ(0.341,2.877),at(-0.589));
    pb.add('hull',tubeZ(0.389,1.029),at(0.167));
    pb.add('hull',tubeZ(0.397,0.147),at(0.391),SEC);
    pb.add('steel',tubeZ(0.351,0.126),at(0.779));
    for (const z of [0.853,-2.029]) {
      pb.add('glow',torus(0.239,0.033,5,hi?24:10), at(z));
      pb.add('steel',tubeZ(0.18,0.138),at(z));
    }
    const blade = (shape: [number,number][], depth: number) => foil(shape,depth,0.014,'x').rotateX(HALF);
    const wing = s < 0 ? M4.mirrorX() : M4.t(0,0,0);
    pb.add('dark',blade([[0.62,0.642],[1.249,0.67],[2.202,-1.668],[0.682,-1.88]],0.171),wing);
    part(k,s < 0 ? 'wingL' : 'wingR',V(s*1.89,0,-1.14), g => {
      g.add('hull',blade([[1.238,0.672],[2.332,-1.341],[2.233,-1.95],[1.216,-1.51]],0.234),wing,SEC);
      g.add('hull',blade([[1.241,0.697],[1.442,0.553],[2.372,-1.287],[2.312,-1.492],[1.332,0.019]],0.28),wing);
      g.add('steel',rbox(0.102,0.42,0.648,0.028),M4.trs(2.287*s,0,-1.62,0.22,-s*0.122));
    });
    const tail = M4.trs(s*0.973,0,0,0,0,-s*0.318);
    part(k,s < 0 ? 'tailL' : 'tailR',V(x,0.528,-1.49),g => {
      g.add('hull',fin([[-0.073,0.19],[-1.7,1.12],[-2.18,1.12],[-1.491,0.192]],0.123),tail,SEC);
      g.add('hull',fin([[-1.41,0.935],[-1.728,1.111],[-2.146,1.111],[-2.061,0.935]],0.15),tail);
    });
    pb.add('copper',tube([V(x,-0.24,0.68),V(x*0.831,-0.315,0.961),V(0.522*s,-0.287,0.899)],0.06,hi?14:5,6));
    if (hi) for (let i=0;i<4;i++) pb.add('chrome',tubeZ(0.357,0.033),at(-0.71-i*0.271));
  }
  part(k,'radiator',V(0,0.451,-1.766),g => {
    g.add('dark',rbox(1.126,0.199,0.605),M4.t(0,0.468,-1.707));
    for (let i=0;i<6;i++) g.add('steel',rbox(0.96-i*0.036,0.121,0.048),M4.trs(0,0.562,-1.49-i*0.088,0.34));
  });
  belly(k,0.814,2.427,-t.hBm-0.027,0);
  return { head:p.head,eye:p.eye,anchors:anchors(k,[V(-1.14,0.016,0.994),V(1.14,0.016,0.994)]) };
};

// A long split prow over a very small saddle. Both spars cradle the pilot up to the dash.
const silex: Design = k => {
  const { pb, hi } = k;
  const t = shell(k, [
    [-0.5,0.237,0.245,0.252,2,0],[-0.342,0.668,0.637,0.426,2,0],[-0.224,0.83,0.474,0.566,2.7,0.473],
    [-0.03,0.975,0.298,0.599,2.8,0.683],[0.078,0.871,0.292,0.551,2.4,0.557],
    [0.188,0.695,0.311,0.38,2.2,0],[0.273,0.431,0.271,0.264,2,0],[0.41,0.09,0.072,0.079,2,0],
  ]);
  seat(k,t.hip,0.235); const p = pilot(k,t.hip,0.235); levers(k,p.hands,t.floorY); pedestal(k, t.hip, t.floorY);
  dash(k, V(0,t.rimY-0.034,t.zB-0.249), 1.051);
  windscreen(k,'wrap',V(0,0.187,-0.061),0.713,0.567,1.19);
  for (const s of [-1,1]) {
    const yoke = M4.trs(0.742*s,0,0,0,-s*0.146,0.38*s);
    pb.add('hull',fin([[-1.232,0.045],[0.411,-0.229],[2.735,0.188],[1.547,0.214],[0.333,0.094]],0.248),yoke);
    pb.add('hull',fin([[0.174,-0.141],[2.68,0.167],[1.324,-0.141]],0.265),yoke,SEC);
    pb.add('glow',fin([[1.527,0.177],[2.54,0.186],[1.501,0.113]],0.279),yoke);
    pb.add('steel',tube([V(0.38*s,0.002,-1.717), V(0.88*s,-0.112,-0.608),V(0.709*s,-0.156,0.664),V(s*0.51,0.039,1.36)],0.083,hi?19:7,6));
    pb.add('copper',cyl(0.071,0.128,0.951,9).rotateX(HALF),M4.t(0.661*s,-0.032,0.65));
    pb.add('hull',fin([[-2.571,0.645],[-1.856,0.592],[0.062,0.087],[-1.558,0.032]],0.118),M4.trs(0.726*s,0,0,0,-0.236*s,-0.71*s),SEC);
    if (hi) for (let j=0;j<5;j++) pb.add('chrome',rbox(0.089,0.212,0.073),M4.trs(s*0.8,0.093,-0.831+j*0.131,-0.532));
  }
  part(k,'sail',V(0,1.02,-2.079),g => {
    g.add('hull',fin([[-2.796,1.515],[-2.226,1.515],[-1.174,0.32],[-1.923,0.126]],0.228));
    g.add('hull',fin([[-2.723,1.487],[-2.39,1.487],[-1.83,0.617]],0.255),undefined,SEC);
    g.add('glow',rbox(0.182,0.039,0.416),M4.t(0,1.537,-2.541));
  });
  for (const r of [0.113,0.198]) pb.add('glow',torus(r,0.029,5,hi?22:8),M4.t(0,-0.073,-2.412));
  belly(k,0.611,1.457,-t.hBm-0.029,-0.3);
  return { head:p.head,eye:p.eye,anchors:anchors(k,[V(-0.663,0.044,1.113),V(0.663,0.044,1.113)]) };
};

// Aquilaris hydrofoil: a low split bow, open roll cage and twin folding skids.
const nautil: Design = k => {
  const { pb, hi } = k;
  const t = shell(k, [
    [-0.5,0.44,0.276,0.292,3.4,0],[-0.418,0.732,0.501,0.472,3,0],[-0.289,0.811,0.461,0.54,2.9,0.331],
    [-0.047,0.847,0.309,0.583,2.58,0.587],[0.111,0.745,0.236,0.541,2.42,0.552],
    [0.234,0.678,0.151,0.461,3,0],[0.359,0.432,0.097,0.282,2.58,0],[0.5,0.102,0.049,0.132,3,0],
  ]);
  const step = castStep(k); if (step !== null) castIn(k.pb, 'nautil_heck', step, M4.t(0, 0, -1.81)); // (plan step 3ZC: its stern goes with the engines)
  // Raise the actual bucket, not just the camera. Keep the screen below the
  // sightline to a lowered engine even with the cockpit enlarged around the eye.
  const hip = V(0, 0.042, -0.446);
  seat(k,hip,0.153);
  const p = pilot(k,hip,0.153);
  levers(k,p.hands,t.floorY); pedestal(k, hip, t.floorY);
  dash(k, V(0,0.157,0.544), 1.175);
  windscreen(k,'wrap',V(0,0.181,0.162),0.824,0.293,0.718);
  pb.add('steel',tube([V(-0.786,0.178,-0.968),V(-0.571,0.935,-1.041),V(0,1.159,-1.193),V(0.571,0.935,-1.041),V(0.786,0.178,-0.968)],0.069,hi?24:10,7));
  for (const side of [-1,1]) {
    const x = (v: number) => side*v;
    const line = (r: number, y: number, z: number, len: number) => M4.trs(x(r), y, z, HALF, 0, 0, 1, len, 1);
    pb.add('steel',cyl(0.098,0.128,1,8),line(0.839,0.116,0.748,0.964));
    pb.add('chrome',torus(0.123,0.024,6,14),M4.t(x(0.839),0.116,1.145));
    for (const z of [-0.872,0.476]) pb.add('steel',cyl(0.079,0.137,0.704,9).rotateZ(HALF),M4.t(x(1.143),-0.147,z));
    for (const dz of [0,0.112]) pb.add(dz?'rubber':'copper',tube([V(x(0.859),0.109,1.078),V(x(0.982),0.124+dz,0.57),
      V(x(1.332),0.182+dz,0.081),V(x(1.177),0.441+dz,-0.634),V(x(0.815),0.261,-1.307)],0.049,hi?24:10,6));
    part(k,side < 0 ? 'floatL' : 'floatR',V(x(1.41),-0.167,-0.245),g => {
      const sail = M4.trs(x(1.412),-0.139,0,0,-side*0.082,-side*0.323);
      const step = castStep(k); if (step !== null) { castIn(g, 'nautil_schwimmer', step, side < 0 ? sail.multiply(M4.mirrorX()) : sail); return; } // (plan step 3ZS: leitwerk.py, same outline)
      g.add('hull',fin([[-1.731,-0.22],[-1.282,0.392],[-0.483,0.262],[1.392,0.053],[0.873,-0.172]],0.129),sail);
      g.add('hull',fin([[-1.638,-0.154],[-1.245,0.371],[-0.981,0.293],[-1.284,-0.148]],0.161),sail,SEC);
      g.add('steel',rbox(0.124,0.079,2.423,0.009),sail.clone().multiply(M4.t(0,-0.174,-0.361)));
      g.add('glow',rbox(0.102,0.039,0.913),sail.clone().multiply(M4.t(0,-0.231,-0.84)));
      if (hi) for (let i=0;i<5;i++) g.add('chrome',cyl(0.022,0.022,0.132,6).rotateZ(HALF),sail.clone().multiply(M4.t(0,-0.037,0.128*i)));
    });
    pb.add('hull',fin([[-1.901,0.081],[-1.684,0.521],[-1.242,0.519],[-0.577,-0.228]],0.17),M4.t(x(0.536),0,0),SEC);
    if (hi) for (let i=0;i<5;i++) pb.add('dark',rbox(0.241,0.076,0.055),M4.trs(x(0.329),0.384,-1.587+0.089*i,-0.31));
    pb.add('glow',rbox(0.356,0.043,0.055), M4.t(x(0.258),0.038,-1.83));
  }
  part(k,'vane',V(0,0.748,-1.41),g => {
    const step = castStep(k); if (step !== null) { for (const s of [-1,1]) castIn(g, 'nautil_finne', step, M4.trs(s*0.28,0,0,0,0,-s*0.48)); castIn(g, 'nautil_steg', step, M4.trs(0,0.883,-1.665,-0.109)); return; }
    for (const s of [-1,1]) {
      const root = M4.trs(s*0.28,0,0,0,0,-s*0.48);
      g.add('hull',fin([[-1.952,1.174],[-1.719,1.239],[-0.961,0.339],[-1.384,0.208]],0.112),root);
      g.add('hull',fin([[-1.938,1.167],[-1.716,1.227],[-1.579,1.055],[-1.86,1.012]],0.151),root,SEC);
    }
    g.add('steel',rbox(1.495,0.04,0.355),M4.trs(0,0.883,-1.665,-0.109));
  });
  belly(k,1.11,1.502,-t.hBm-0.019,0.018);
  return { head:p.head, eye:p.eye, anchors:anchors(k,[V(-0.839,0.189,1.23),V(0.839,0.189,1.23)]) };
};
// VORTEX-09: low divided bow, braced seat arch and the viewer's canted twin tail.
const vortex: Design = k => {
  const { pb, hi } = k;
  const t = shell(k, [
    [-0.5,0.68,0.28,0.34,3.1,0],[-0.409,0.948,0.473,0.43,3.5,0],[-0.26,0.99,0.422,0.51,3,0.33],
    [-0.09,0.964,0.311,0.537,2.8,0.61],[0.088,0.885,0.275,0.53,3,0.524],[0.212,0.799,0.23,0.506,2.8,0],
    [0.363,0.645,0.128,0.373,3.3,0],[0.481,0.382,0.054,0.302,4.3,0],[0.5,0.273,0.024,0.212,3.9,0],
  ]);
  seat(k,t.hip,0.16); const p=pilot(k,t.hip,0.16); levers(k,p.hands,t.floorY); pedestal(k, t.hip, t.floorY);
  dash(k, V(0,t.rimY-0.044,t.zB-0.362), 1.131);
  windscreen(k,'wrap',V(0,0.207,0.146),0.828,0.384,1.216);
  pb.add('steel',tube([V(-0.612,0.26,-1.331),V(-0.519,0.943,-1.37),V(0,1.098,-1.381),
    V(0.519,0.943,-1.37),V(0.612,0.26,-1.331)],0.069,hi?24:9,hi?9:5));
  pb.add('hull',rbox(0.427,0.104,1.178,0.014),M4.trs(0,0.132,1.724,0.166),SEC);
  if (hi) for (let j=0;j<6;j++) pb.add('dark',rbox(0.318,0.04,0.044,0.006),M4.trs(0,0.223-j*0.018,1.471+j*0.104,0.51));
  for (const s of [-1,1]) {
    const mirror=s<0 ? M4.mirrorX() : undefined;
    const rail=foil([[0.493,1.872],[0.851,1.941],[1.337,-0.38],[1.503,-1.966],[0.79,-2.151],[0.625,0.311]],0.208,0.015,'x').rotateX(HALF);
    pb.add('hull',rail,mirror,SEC);
    pb.add('steel',cyl(0.158,0.204,0.581,hi?16:7).rotateX(HALF),M4.t(s*0.789,0.025,1.684));
    if (hi) {
      pb.add('copper',tube([V(s*0.77,-0.116,1.652),V(s*1.166,-0.139,0.154),V(s*1.292,-0.172,-1.419),V(s*0.877,-0.2,-2.151)],0.054,19,6));
      pb.add('hull',rbox(0.332,0.152,1.304),M4.trs(s*1.24,0.104,-1.309,0,-s*0.15));
      for (let i=0;i<6;i++) pb.add('dark',rbox(0.092,0.192,0.042,0.007),M4.trs(s*1.217,0.116,-0.77+0.101*i,0.528));
    }
    const root=M4.trs(s*1.104,0,0,0,0,-s*0.294);
    part(k,s<0?'tailL':'tailR',V(s*1.356,0.608,-1.923),g=>{
      g.add('hull',fin([[-2.646,1.346],[-2.224,0.131],[-0.414,0.118],[-2.133,1.273]],0.127),root);
      g.add('hull',fin([[-2.657,1.371],[-2.226,1.373],[-0.425,0.132],[-1.016,0.219]],0.17),root,SEC);
      g.add('dark',fin([[-2.67,1.38],[-2.181,1.393],[-2.026,1.271],[-2.591,1.267]],0.185),root);
    });
    // Three small repulsor bells on each side of the heat exchanger.
    for (const [x,y,r] of [[0.725,0.054,0.329],[0.395,-0.245,0.208],[1.242,0.02,0.173]]) {
      pb.add('dark',cyl(r*1.15,r,0.82,hi?16:7).rotateX(HALF),M4.t(s*x,y,-2.046));
      pb.add('glow',cyl(r*0.713,r*0.713,0.03,hi?16:7).rotateX(HALF),M4.t(s*x,y,-2.468));
      if (hi) pb.add('chrome',torus(r*0.941,0.025,5,16),M4.t(s*x,y,-2.45));
    }
  }
  part(k,'intercooler',V(0,0.379,-2.184),g=>{
    g.add('dark',rbox(0.845,0.522,0.661),M4.t(0,0.387,-2.164));
    for(let j=0;j<5;j++) g.add('steel',rbox(0.73,0.033,0.115,0.006),M4.trs(0,0.2+j*0.084,-2.49,0.298));
  });
  belly(k,1.265,2.119,-t.hBm-0.024,0);
  return {head:p.head,eye:p.eye,anchors:anchors(k,[V(-0.787,0.196,1.791),V(0.787,0.196,1.791)])};
};

// Khepra's circular pressure tub sits between two overlapping shoulder shields.
const khepra: Design = k => {
  const {pb,hi,ultra}=k;
  const t = shell(k,[
    [-0.5,0.215,0.207,0.244,3,0],[-0.441,0.645,0.321,0.4,2.6,0],[-0.296,0.894,0.42,0.512,2.39,0],
    [-0.163,0.982,0.431,0.558,2.13,0.442],[0,1,0.389,0.569,2,0.56],[0.126,0.966,0.339,0.538,2.2,0.397],
    [0.279,0.851,0.296,0.462,2.61,0],[0.456,0.484,0.159,0.267,3,0],[0.5,0.183,0.086,0.135,3,0],
  ]);
  seat(k,t.hip,0.077); const p=pilot(k,t.hip,0.077); levers(k,p.hands,t.floorY); pedestal(k, t.hip, t.floorY);
  dash(k, V(0,t.rimY-0.051,t.zB-0.333), 1.236);
  windscreen(k,'bubble',V(0,0.265,-0.097),0.828,0.774,1.023);
  pb.add('steel',torus(1,0.064,5,hi?42:16),M4.trs(0,-0.102,0,HALF,0,0,1.248,1.75,1.1));
  for (const s of [-1,1]) {
    const socket=M4.t(0.872*s,0.104,1.246);
    pb.add('dark',cyl(0.235,0.279,0.648,hi?14:7).rotateX(HALF),socket);
    pb.add('hull',cyl(0.271,0.265,0.241,hi?16:7).rotateX(HALF),socket,SEC);
    if(hi) pb.add('glow',torus(0.166,0.021,5,18),M4.t(0.872*s,0.104,1.567));
    part(k,s<0?'shieldL':'shieldR',V(1.32*s,0.083,-0.225),g=>{
      const mount=M4.trs(s*1.167,0.035,-0.144,0,-0.108*s,0.274*s);
      const sections=[[-1.42,0.067,0.138],[-1.28,0.317,0.287],[-0.72,0.464,0.459],[0.017,0.55,0.48],
        [0.76,0.384,0.338],[1.286,0.178,0.194],[1.443,0.053,0.083]];
      g.add('hull',loft(sections.map(([z,w,h])=>({w,z,hT:h,hB:h*0.81,n:2.61})),hi?24:9,0),mount);
      g.add('hull',loft(sections.map(([z,w,h])=>({w:w*1.013,z,hT:h*0.223,hB:h*0.223,n:3})),hi?18:8,3),mount);
      if(hi) for(let j=0;j<6;j++) {
        const u=j*0.132;
        g.add('dark',rbox(0.512,0.062,0.064),mount.clone().multiply(M4.trs(0,0.387+u*0.129,u-0.83,0.282)));
      }
    });
    if (hi) {
      pb.add('copper',tube([V(0.976*s,-0.279,1.177),V(1.187*s,-0.407,0.528),V(1.216*s,-0.429,-0.61),V(0.657*s,-0.199,-1.447)],0.06,ultra?30:15,7));
      pb.add('steel',cyl(0.197,0.266,0.717,16).rotateX(HALF),M4.t(0.64*s,0.042,-1.419));
      pb.add('glow',torus(0.165,0.043,6,16),M4.t(0.64*s,0.042,-1.784));
    }
  }
  // Splayed brake fan, including its own detachable root, rather than a single fin.
  part(k,'rudder',V(0,0.72,-1.524),g=>{
    g.add('dark',rbox(1.123,0.318,0.609),M4.t(0,0.365,-1.358));
    for(let i=-3;i<=3;i++) {
      const angle=-0.328*i;
      const base=M4.trs(0,0.365,-1.346,0,0,angle);
      const end=0.948-0.047*Math.abs(i);
      g.add('hull',foil([[-0.043,0],[0.048,0],[0.156,end-0.031],[-0.122,end]],0.134,0.009).rotateX(-0.54),base,i%2?SEC:undefined);
      if(ultra) g.add('chrome',cyl(0.023,0.029,end,6).rotateX(-0.54),base.clone().multiply(M4.t(0,end*0.43,-end*0.271)));
    }
  });
  belly(k,1.453,1.81,-t.hBm-0.036,-0.022);
  return {head:p.head,eye:p.eye,anchors:anchors(k,[V(-0.872,0.232,1.491),V(0.872,0.232,1.491)])};
};

// Helix: a narrow open sled. The two long prongs carry independent cable cradles
// at their roots. The anchors stay on the tub even if a tip tears off.
const helix: Design = k => {
  const {pb,hi,ultra}=k;
  const t=shell(k,[
    [-0.5,0.259,0.245,0.184,4,0],[-0.426,0.635,0.356,0.353,3.6,0],[-0.303,0.772,0.402,0.47,2.44,0],
    [-0.189,0.891,0.433,0.504,2.82,0.573],[-0.051,0.953,0.371,0.561,2.89,0.661],
    [0.111,0.755,0.316,0.502,2.42,0.362],[0.216,0.609,0.224,0.448,2.676,0],
    [0.378,0.298,0.094,0.228,3.15,0],[0.5,0.062,0.039,0.069,3.7,0],
  ]);
  const step = castStep(k); if (step !== null) castIn(k.pb, 'helix_heck', step, M4.t(0, 0, -2.305)); // (plan step 3ZC: its stern goes with the engines)
  seat(k,t.hip,0.292);const p=pilot(k,t.hip,0.292);levers(k,p.hands,t.floorY); pedestal(k, t.hip, t.floorY);
  dash(k, V(0,t.rimY-0.05,t.zB-0.295), 0.926);
  windscreen(k,'fly',V(0,0.214,0.47),0.671,0.293,0.816);
  for (const s of [-1,1]) {
    const mirror=s<0 ? M4.mirrorX() : undefined;
    const plane = (points:[number,number][],depth:number)=>foil(points,depth,0.009,'x').rotateX(HALF);
    pb.add('hull',plane([[0.29,0.963],[0.855,1.167],[1.173,0.602],[1.98,-2.122],[1.461,-1.889],[0.502,-0.482]],0.212),mirror);
    pb.add('hull',plane([[1.067,0.662],[1.224,0.498],[2.044,-2.209],[1.826,-2.053]],0.29),mirror,SEC);
    pb.add('steel',rbox(0.29,0.299,1.207,0.043),M4.trs(s*0.833,0.013,0.714,0,-0.068*s));
    const keel = M4.trs(s*1.64,0,0,0,-0.084*s,0.382*s); if (step !== null) castIn(pb, 'helix_finne', step, s < 0 ? keel.multiply(M4.mirrorX()) : keel); // (plan step 3ZS: leitwerk.py, same outline)
    else pb.add('hull',fin([[-1.08,-0.012],[-1.976,0.813],[-2.207,0.966],[-1.969,0.064]],0.144),keel);
    part(k,s<0?'prongL':'prongR',V(0.98*s,-0.072,1.842),g=>{
      const m=M4.trs(0.812*s,-0.052,0.822,0.091,0.188*s);
      g.add('hull',loft([[-0.44,0.17,0.096],[0.104,0.229,0.171],[0.442,0.205,0.144],[1.318,0.134,0.116],[2.13,0.022,0.032]]
        .map(([z,w,h])=>({z,w,hT:h,hB:h,n:3.4})),hi?18:7,3),m);
      g.add('glow',rbox(0.078,0.032,0.847).rotateX(0.041),m.clone().multiply(M4.t(0,0.139,0.811)));
      g.add('hull',rbox(0.344,0.15,0.218),m.clone().multiply(M4.t(0,0.084,0.489)));
    });
    if(hi) {
      const x=s*1.114;
      pb.add('copper',tube([V(0.811*s,0.027,0.755),V(x,0.103,0.08),V(x*1.39,0.063,-1.457),V(x*1.56,0,-1.966)],0.051,ultra?29:12,7));
      for(let i=0;i<4;i++) pb.add('steel',rbox(0.11,0.095,0.068),M4.t(x+s*0.071*i,0.096,0.064-0.226*i));
      pb.add('dark',cyl(0.159,0.213,0.932,12).rotateX(HALF),M4.t(s*1.651,0,-1.591));
      pb.add('glow',torus(0.152,0.036,5,16),M4.t(s*1.651,0,-2.064));
    }
  }
  part(k,'capacitor',V(0,0.384,-1.87),g=>{
    g.add('hull',rbox(0.629,0.241,0.843,0.046),M4.t(0,0.28,-1.837),SEC);
    for (const s of [-1,1]) {
      g.add('copper',cyl(0.149,0.149,0.876,hi?14:7).rotateX(HALF),M4.t(0.168*s,0.427,-1.852));
      if(hi) for(let i=0;i<5;i++)g.add(i===2?'glow':'steel',torus(0.151,0.031,5,16),M4.t(s*0.168,0.427,-1.529-i*0.17));
    }
  });
  belly(k,0.984,2.131,-t.hBm-0.035,-0.138);
  return {head:p.head,eye:p.eye,anchors:anchors(k,[V(-0.817,0.228,1.069),V(0.817,0.228,1.069)])};
};

// Cinder: translate the viewer's long monocoque and vented shoulder pods into
// the racing tub. The pilot, instruments and winches use the shared moving rig.
const cinder: Design = k => {
  const { pb, hi, ultra } = k, step = castStep(k); k.tail = step !== null;
  const t = shell(k, [
    [-0.5,0.61,0.287,0.389,3.2,0],[-0.414,0.863,0.371,0.491,3.36,0],[-0.246,0.976,0.423,0.545,3,0],
    [-0.154,0.99,0.342,0.565,2.91,0.54],[0.016,0.985,0.328,0.563,2.88,0.625],[0.143,0.966,0.286,0.509,2.82,0],
    [0.231,0.878,0.264,0.491,2.78,0],[0.389,0.709,0.152,0.46,3.27,0],[0.48,0.409,0.072,0.359,3.71,0],
    [0.5,0.226,0.027,0.221,4,0],
  ], 'leather', 'carbon');
  seat(k,t.hip,0.182);
  const p = rider(k,t.hip,0.182,[V(-0.27,0.14,-0.03),V(0.27,0.14,-0.03)],t.floorY);
  pedestal(k, t.hip, t.floorY);
  dash(k, V(0, p.eye.y - 0.4, p.eye.z + 0.7), 1);
  windscreen(k,'dome',V(0,0.191,0.373),0.811,0.324,1.339);
  pb.add('steel',tube([V(-0.66,0.225,-1.03),V(-0.584,0.29,-0.965),V(-0.512,0.806,-1.102),V(-0.293,1.013,-1.165),
    V(0.293,1.013,-1.165),V(0.512,0.806,-1.102),V(0.584,0.29,-0.965),V(0.66,0.225,-1.03)],0.06,hi?26:8,hi?8:4));
  pb.add('dark',rbox(0.499,0.247,0.097,0.02),M4.t(0,-0.088,2.842));
  pb.add('steel',rbox(0.393,0.056,0.026),M4.t(0,-0.104,2.896));
  for (const s of [-1,1]) {
    const side = (x: number) => M4.t(x*s,0,0);
    const mirror = s<0 ? M4.mirrorX() : undefined;
    const nose = foil([[0.207,1.312],[0.696,1.36],[0.683,2.199],[0.379,2.752],[0.112,2.752]],0.082,0.008,'x');
    nose.rotateX(HALF+0.164).translate(0,0.527,0);
    pb.add('hull',nose,mirror,SEC);
    pb.add('dark',fin([[2.531,-0.179],[1.136,0.215],[-0.502,0.392],[-1.106,0.154],[-0.775,-0.391],[1.404,-0.381]],0.303),side(0.961));
    pb.add('hull',fin([[2.486,-0.04],[1.122,0.313],[-0.636,0.368],[-0.403,0.158],[1.473,0.085]],0.201),side(1.026));
    pb.add('hull',fin([[1.936,-0.115],[1.184,0.137],[-0.403,0.197],[-0.115,-0.234],[1.232,-0.348]],0.225),side(1.079),SEC);
    pb.add('steel',cyl(0.124,0.157,0.621,hi?16:7).rotateX(HALF),M4.t(1.113*s,-0.033,1.917));
    pb.add('dark',rbox(0.431,0.277,0.474,hi?0.037:0),M4.t(0.978*s,0.01,1.881));
    pb.add('copper',cyl(0.108,0.135,0.268,hi?10:6),M4.t(1.109*s,0.073,1.967));
    // The vented shoulders carry the two separate repulsor bells, not a third motor.
    if (step !== null) castIn(pb,'cinder_schulter',step,s<0 ? side(1.078).multiply(M4.mirrorX()) : side(1.078));
    else pb.add('dark',fin([[-0.193,0.096],[-0.864,0.55],[-1.796,0.58],[-2.661,0.046],[-1.696,-0.287],[-0.959,-0.43]],0.447),side(1.078));
    pb.add('hull',fin([[-0.6,0.308],[-1.291,0.607],[-2.088,0.539],[-2.344,0.218],[-1.967,-0.177],[-0.908,-0.295]],0.248),side(1.305));
    pb.add('dark',fin([[-1.05,0.298],[-1.366,0.422],[-2.17,0.362],[-1.864,-0.023],[-1.328,-0.106]],0.044),side(1.369));
    if (hi) {
      for (let j=0; j<5; j++) pb.add('steel',rbox(0.044,0.368,0.063),M4.trs(1.39*s,0.168,-1.302-j*0.148,0.502));
      pb.add('chrome',tube([V(0.618*s,-0.359,2.27),V(0.899*s,-0.448,1.87),V(1.083*s,-0.5,0.324),
        V(1.055*s,-0.332,-1.59),V(0.743*s,0,-1.79)],0.054,ultra?28:14,6));
      pb.add('copper',tube([V(1.121*s,-0.329,1.246),V(1.149*s,-0.274,0.177),V(1.168*s,-0.174,-0.151),
        V(1.217*s,0.154,-0.49),V(1.218*s,0.209,-1.06)],0.025,ultra?24:9,6));
    }
    if (step !== null) castIn(pb,'cinder_glocke',step,M4.t(s*0.931,0,-2.72));
    else {
      pb.add('steel',cyl(0.344,0.311,0.819,hi?20:8).rotateX(HALF),M4.t(s*0.931,0,-2.291));
      pb.add('dark',cyl(0.278,0.278,0.033,hi?20:8).rotateX(HALF),M4.t(s*0.931,0,-2.713));
      pb.add('glow',torus(0.209,0.039,4,hi?20:8),M4.t(s*0.931,0,-2.731));
    }
    const root = M4.trs(1.091*s,0,0,0,0,-s*0.245);
    part(k,s<0?'finL':'finR',V(1.331*s,0.767,-1.877),g=>{
      if (step !== null) { castIn(g,'cinder_flosse',step,root); return; }
      g.add('hull',fin([[-0.453,0.339],[-1.035,0.705],[-2.319,1.416],[-2.684,1.447],[-2.303,0.32]],0.128),root,SEC);
      g.add('hull',fin([[-1.828,1.164],[-2.309,1.461],[-2.698,1.468],[-2.601,1.187]],0.159),root);
      g.add('dark',fin([[-1.134,0.654],[-2.408,0.712],[-2.321,0.381]],0.175),root);
      g.add('glow',rbox(0.048,0.031,0.104),root.clone().multiply(M4.t(0,1.465,-2.603)));
    });
  }
  if (step !== null) castIn(pb,'cinder_heck',step,M4.t(0,0,-2.821));
  part(k,'cooler',V(0,0.392,-2.026),g=>{
    if (step !== null) { castIn(g,'cinder_kuehler',step,M4.trs(0,0.318,-2.02,-0.073)); return; }
    g.add('dark',rbox(1.062,0.33,1.041,hi?0.049:0),M4.t(0,0.318,-2.02));
    for (let j=0; j<8; j++) g.add('steel',rbox(1.022,0.124,0.061),M4.trs(0,0.489-j*0.007,-1.625-j*0.108,0.33));
    for (const s of [-1,1]) g.add('glow',rbox(0.379,0.042,0.034),M4.t(s*0.312,0.409,-2.546));
  });
  belly(k,1.21,2.03,-t.hBm-0.034,0);
  return {head:p.head,eye:p.eye,anchors:anchors(k,[V(-1.109,0.205,1.967),V(1.109,0.205,1.967)])};
};

const DESIGNS: Record<string, Design> = { aurora, mavik, rattis, elana, gasvaro, brute, bomquad, aldo, teemo, odo, cyclone, halo, manta, volt, kestrel, vanta, codex, vesper, bastion, gpt01, silex, nautil, vortex, khepra, helix, cinder };

function lampGeo(at: THREE.Vector3[], n: THREE.Vector3, r: number) {
  const q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), n.clone().normalize());
  const list = at.map(p => { const g = new THREE.CircleGeometry(r, LAMP_VERTS - 2); g.deleteAttribute('uv'); g.applyMatrix4(new THREE.Matrix4().compose(p.clone().addScaledVector(n, 0.004), q, V(1, 1, 1))); return g; });
  const mg = mergeGeometries(list, false)!; list.forEach(g => g.dispose());
  mg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(mg.attributes.position.count * 3).fill(0.05), 3));
  mg.computeBoundingSphere();
  return mg;
}

const cockpitCache = new Map<string, CockpitGeo>();
/** The cockpit of a pod: `layout.cockpit.design` (default: the pod's own id) picks the design. An unknown design throws. */
export function cockpitGeo(L: PodLayout, seg: number, head: PilotHead = 'goggles', detail: CockpitDetail = 1): CockpitGeo {
  const c = L.cockpit, id = c.design ?? ''; const key = `${id}|${c.hw}|${c.len}|${c.pilot}|${head}|${seg}|${detail}`;
  const hit = cockpitCache.get(key); if (hit) return hit;
  const made = forge(seg, () => makeCockpit(L, seg, head, detail)); cockpitCache.set(key, made); return made;
}
function makeCockpit(L: PodLayout, seg: number, head: PilotHead, detail: CockpitDetail): CockpitGeo {
  const c = L.cockpit, id = c.design ?? '';
  const design = DESIGNS[id];
  if (!design) throw new Error(`No cockpit design "${id}" – add it to DESIGNS in src/game/podCockpits.ts and name it in the pod's layout`);
  const k: Kit = { id, eye: V(0, 0.55, 0), wall: 0, pb: new PartBuilder(), pp: new PartBuilder(), hw: c.hw, len: c.len, s: c.pilot, seg, d: detail, head, hi: detail >= 1, ultra: detail >= 2, thrift: forgeLevel() !== 1 ? 0 : L.engines.length > 4 ? 2 : L.engines.length > 2 ? 1 : 0, lampAt: [], lampN: V(0, 1, 0), breaks: [], sheet: detail >= 1 ? new GaugeSheet() : null, lampR: 0.024, struts: [] };
  const info = design(k);
  if (k.hi) cableWinches(k.pb, info.anchors, k.ultra);
  if (k.lampAt.length !== 3) throw new Error(`cockpit design "${id}" has no dashboard (three live lamps are required)`);
  if (!k.rig) throw new Error(`Missing pilot in ${id}`);
  const out: CockpitGeo = { rig: k.rig, parts: k.pb.build() as Map<string, THREE.BufferGeometry>, pilot: k.pp.build() as Map<string, THREE.BufferGeometry>, lamps: lampGeo(k.lampAt, k.lampN, k.lampR), lampCount: 3, gauges: k.sheet?.shown.size ? k.sheet.build() : null, breakParts: k.breaks, struts: k.struts, info };
  return out;
}
/** ids of all cockpit designs (tests, tools) */
