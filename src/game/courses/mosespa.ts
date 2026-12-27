// ===== Mos-Espa-Arena: what stands only on this course (plan step 2KB) =====
// A half round of tiers cut into the rock looks down on the first straight, sails keep the sun off it. At the lock of the scrap yard a crane
// swings a magnet with a load of plate. On the salt pan lie the shells of gutted hulls. Under the high road stands a farm that caught dew
// with nets; its belt has stopped and the sand has settled on it. Before the finish the road crosses a river that ran dry, a jetty is left.
// Everything here is looks only. It keeps off the road, the shapes the physics knows stay as they are.
import * as THREE from 'three/webgpu';
import { dice } from '../buildings';
import { ALARM, DARK, IRON, RUBBER, STEEL, WARM, Works } from '../buildings/parts';
import { done, type Piece } from '../buildings/pieces';
import type { TerrainField } from '../terrain';
import type { Sample, TrackData } from '../trackBuilder';
import { beside, CLAY, CLOTH, CourseSet, h2, heap, LEFT, OCHRE, overRoad, PI, PLASTER, reach, RIGHT, RUST, TEAL, TIN, v3, WOOD, WOOD2, type Input, type Lump, type Place } from './shared';

const smooth = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const piece = (td: TrackData, type: string) => td.setPieces.find(p => p.type === type);

// ---------------------------------------------------------------- where things stand
/** the half round: sample on the first straight, side, metres from the road edge to the middle of its floor */
const BOWL = { i: 168, side: RIGHT, off: 27, r0: 30, rows: 13, tread: 2.15, rise: 1.22, wall: 3.6 };
const BOWL_R = BOWL.r0 + BOWL.rows * BOWL.tread;
/** hulls on the salt pan: share of the pan, side, metres beyond the road edge, size, form */
const HULLS: [number, number, number, number, number][] = [[0.06, 1, 30, 1.7, 0], [0.14, -1, 44, 2.2, 1], [0.22, 1, 62, 2.4, 2], [0.31, -1, 25, 1.2, 0], [0.39, 1, 36, 1.9, 1], [0.48, -1, 56, 2.5, 0], [0.56, 1, 24, 1.15, 2], [0.65, -1, 34, 2, 2], [0.74, 1, 50, 2.3, 1], [0.84, -1, 34, 1.6, 1], [0.94, 1, 32, 1.7, 0]];
const pan = (S: Sample[]): [number, number] => { let a = -1, best: [number, number] = [0, 0]; const id = S.map(s => s.surf); const wide = (i: number) => S[i].hw > 40; for (let i = 0; i <= S.length; i++) { const on = i < S.length && wide(i) && (a < 0 || id[i] === id[Math.min(S.length - 1, a + 40)] || i < a + 40); if (on && a < 0) a = i; if (!on && a >= 0) { if (i - a > best[1] - best[0] && i - 1 < S.length * 0.94 && a > S.length * 0.7) best = [a, i - 1]; a = -1; } } return best; };
/** towers of the dew farm: samples of the high road */
const farm = (td: TrackData) => { const p = td.paths.find(q => q.id !== 0 && !q.isCave && !q.samples.some(s => s.roof > 0)); return p ? { p, at: [0.2, 0.31, 0.42, 0.53, 0.64, 0.75].map((f, k) => ({ i: Math.round(p.samples.length * f), side: k % 2 ? 1 : -1 })) } : null; };

export function mosespaPlaces(td: TrackData): Place[] {
  if (td.def.id !== 'mosespa') return []; const S = td.main.samples, out: Place[] = [], b = S[BOWL.i];
  for (const [l, a, r] of [[BOWL.off, 0, 40], [BOWL.off + 34, 0, 46], [BOWL.off + 14, 42, 34], [BOWL.off + 14, -42, 34]]) out.push({ ...beside(b, BOWL.side * (b.hw + l), a), r });
  const [p0, p1] = pan(S); for (const [f, sd, off, size] of HULLS) { const s = S[Math.round(p0 + (p1 - p0) * f)]; out.push({ ...beside(s, sd * (s.hw + off)), r: 14 * size }); }
  const gate = piece(td, 'gate'); if (gate) { const s = S[gate.idx]; for (const a of [-6, 14, 34]) out.push({ ...beside(s, RIGHT * (s.hw + 24), a), r: 13 }); }
  const f = farm(td); if (f) for (const t of f.at) { const s = f.p.samples[t.i]; out.push({ ...beside(s, t.side * (s.hw + 19)), r: 10 }); }
  return out;
}

/** The dry river: its middle line crosses the road at the swinging bridge. The bed sinks up to 5 m, never within 9 m of a road. */
const RIVER = { width: 15, depth: 5, long: 330 };
function riverLine(td: TrackData) { const b = piece(td, 'bridge')!, s = td.main.samples[b.idx]; return (u: number) => { const w = 26 * Math.sin(u / 58) + 9 * Math.sin(u / 21 + 1); return { x: s.x + s.rx * u + s.tx * w, z: s.z + s.rz * u + s.tz * w }; }; }
export function dryBed(td: TrackData, field: TerrainField): TerrainField {
  if (td.def.id !== 'mosespa' || !piece(td, 'bridge')) return field; const line = riverLine(td), pts: { x: number; z: number; u: number }[] = []; for (let u = -RIVER.long; u <= RIVER.long; u += 7) pts.push({ ...line(u), u });
  const base = field.heightAt, x0 = Math.min(...pts.map(p => p.x)) - 40, x1 = Math.max(...pts.map(p => p.x)) + 40, z0 = Math.min(...pts.map(p => p.z)) - 40, z1 = Math.max(...pts.map(p => p.z)) + 40;
  field.heightAt = (x, z) => { const h = base(x, z); if (x < x0 || x > x1 || z < z0 || z > z1) return h; let d = 1e9, u = 0; for (const p of pts) { const e = Math.hypot(p.x - x, p.z - z); if (e < d) { d = e; u = p.u; } } if (d > RIVER.width * 1.7) return h; const free = smooth(9, 24, field.edgeDist(x, z)) * (1 - smooth(RIVER.long * 0.7, RIVER.long, Math.abs(u))); return h - RIVER.depth * free * (1 - smooth(RIVER.width * 0.45, RIVER.width * 1.35, d + 2.2 * Math.sin(u / 9))); };
  return field;
}

/** Cracked mud on the bed of the river, thinning out towards its banks and before every road. */
function mudGeometry(td: TrackData, heightAt: Input['heightAt'], edgeDist: Input['edgeDist'], at: THREE.Vector3): THREE.BufferGeometry {
  const line = riverLine(td), COLS = 10, L = RIVER.long * 0.92, pos: number[] = [], uv: number[] = [], fade: number[] = [], idx: number[] = []; let row = -1;
  for (let u = -L; u <= L; u += 3.5) {
    const p = line(u), n = line(u + 1), l = Math.hypot(n.x - p.x, n.z - p.z), dx = (n.x - p.x) / l, dz = (n.z - p.z) / l, r0 = pos.length / 3; if (edgeDist(p.x, p.z) < 7) { row = -1; continue; }
    for (let c = 0; c <= COLS; c++) { const w = (c / COLS - 0.5) * 2, off = w * RIVER.width * 1.3, x = p.x - dz * off, z = p.z + dx * off; pos.push(x - at.x, heightAt(x, z) + 0.13 - at.y, z - at.z); uv.push(x / 11, z / 11); fade.push((1 - smooth(0.42, 0.98, Math.abs(w) + 0.16 * Math.sin(u / 7 + w * 3))) * smooth(7, 17, edgeDist(x, z)) * (1 - smooth(L * 0.72, L, Math.abs(u)))); }
    if (row >= 0) for (let c = 0; c < COLS; c++) idx.push(row + c, row + c + 1, r0 + c, row + c + 1, r0 + c + 1, r0 + c); row = r0;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aFade', new THREE.Float32BufferAttribute(fade, 1)); g.setIndex(idx); g.computeVertexNormals();
  const N = g.attributes.normal as THREE.BufferAttribute; let up = 0; for (let i = 0; i < N.count; i++) up += N.getY(i); if (up < 0) { for (let i = 0; i < idx.length; i += 3) { const t = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = t; } g.setIndex(idx); g.computeVertexNormals(); } return g;
}

// ---------------------------------------------------------------- the half round
/** Tiers cut into the rock: every step has faces of its own, crown and back are rough. The open side looks along -x of the frame … +x is away from the road. */
function bowlRock(ground: (x: number, z: number) => number): THREE.BufferGeometry {
  const { r0, rows, tread, rise, wall } = BOWL, prof: [number, number, number][] = [[r0, -2.5, 0.1], [r0, wall, 0.12]]; for (let k = 0; k < rows; k++) { const r = r0 + (k + 1) * tread, y = wall + k * rise; prof.push([r, y, 0.05]); if (k < rows - 1) prof.push([r, y + rise, 0.05]); }
  const top = wall + (rows - 1) * rise; prof.push([BOWL_R, top + 4.4, 0.9], [BOWL_R + 3.4, top + 5.6, 1.5], [BOWL_R + 7.5, top + 4.6, 2.2], [BOWL_R + 12, top - 2, 2.6], [BOWL_R + 17, top * 0.55, 3], [BOWL_R + 25, -6, 2]);
  const N = 132, A = 1.76, pos: number[] = [], uv: number[] = [], col: number[] = [], idx: number[] = [];
  const at = (k: number, i: number) => { const t = i / N, a = (t - 0.5) * 2 * A, [r, y, rough] = prof[k], end = smooth(0.86, 1, Math.abs(t - 0.5) * 2), n = (h2(i, k) - 0.5) * 0.5 + 0.5 * Math.sin(i * 0.41 + k * 1.7) + 0.4 * Math.sin(i * 0.17 + k), R = r + rough * n; const x = Math.cos(a) * R, z = Math.sin(a) * R, g = ground(x, z); return [x, k === prof.length - 1 ? Math.min(y, g - 1.5) : y * (1 - 0.5 * end) + rough * 0.35 * (h2(i, k + 40) - 0.5), z]; };
  let run = 0; for (let k = 0; k + 1 < prof.length; k++) {
    const l = Math.hypot(prof[k + 1][0] - prof[k][0], prof[k + 1][1] - prof[k][1]), riser = k % 2 === 0, base = pos.length / 3;
    for (let i = 0; i <= N; i++) for (const e of [0, 1]) { const p = at(k + e, i); pos.push(...p); uv.push((i / N) * 2 * A * prof[k][0] / 5.2, (run + l * e) / 5.2); const c = (riser ? 0.8 : 1) * (0.88 + 0.12 * h2(i, k + e)); col.push(c, c, c); }
    for (let i = 0; i < N; i++) { const a = base + i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } run += l;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/** what is built into it: stairs, gates in the wall, sails on masts, the box of the judges, people */
function bowlFittings(seed: number, q: number): { p: Piece; seats: Works['seats'] } {
  const k = new Works(q, dice(seed)), { r0, rows, tread, rise, wall } = BOWL, A = 1.47, on = (a: number, r: number, y: number) => v3(Math.cos(a) * r, y, Math.sin(a) * r), top = wall + (rows - 1) * rise;
  const aisles = Array.from({ length: 7 }, (_, i) => -1.2 + i * 0.4);
  for (const a of aisles) for (let r = 0; r < rows - 1; r++) for (const e of [0, 1]) { const c = on(a, r0 + (r + 1) * tread - 0.28 - (1 - e) * 0.5, wall + r * rise); k.use(e ? PLASTER : CLAY); k.block(c.x, c.y - 0.02, c.z, 1.9, rise * (e ? 0.68 : 0.35), 0.52, 0.03, PI / 2 - a); }
  for (let r = 0; r < rows; r++) { const R = r0 + (r + 0.62) * tread, n = Math.floor((2 * A * R) / 0.92); for (let i = 0; i < n; i++) { const a = -A + (i + 0.5) * (2 * A / n) + (k.dice() - 0.5) * 0.006; if (aisles.some(b => Math.abs(a - b) * R < 1.15) || k.dice() > 0.56 || (Math.abs(a) < 0.13 && r < 5)) continue; const up = k.dice() < 0.3, c = on(a, R, wall + r * rise); k.crew(c.x, c.y + (up ? 0 : 0.42), c.z, -PI / 2 - a + (k.dice() - 0.5) * 0.6, up); } }
  // a bench along every row, broken by the aisles
  for (let r = 0; r < rows; r++) { k.use(r % 3 ? WOOD : WOOD2); for (let j = 0; j <= aisles.length; j++) { const a0 = j ? aisles[j - 1] + 1.3 / (r0 + r * tread) : -A + 0.05, a1 = j < aisles.length ? aisles[j] - 1.3 / (r0 + r * tread) : A - 0.05, n = 3; for (let m = 0; m < n; m++) { if (Math.abs((a0 + a1) / 2) < 0.02 && r < 5) continue; k.beam(on(a0 + (a1 - a0) * (m + 0.02) / n, r0 + (r + 0.76) * tread, wall + r * rise + 0.38), on(a0 + (a1 - a0) * (m + 0.98) / n, r0 + (r + 0.76) * tread, wall + r * rise + 0.38), 0.52, 0.1); } } }
  // gates in the foot of the wall, a lamp over each
  for (const a of [-1, -0.6, -0.2, 0.2, 0.6, 1]) { const c = on(a, r0 - 0.05, 0); k.at(c.x, 0, c.z, 0, -PI / 2 - a, 0); k.use(DARK); k.block(0, 0, -0.35, 3.4, 2.7, 0.9, 0.05); k.use(WOOD); for (const s of [-1, 1]) k.beam(v3(s * 1.85, -0.2, 0.25), v3(s * 1.7, 3, 0.25), 0.34, 0.4); k.beam(v3(-2.2, 3, 0.25), v3(2.2, 3.05, 0.25), 0.42, 0.44); k.use(IRON); for (let b = -3; b <= 3; b++) k.bar(v3(b * 0.46, 0, 0.16), v3(b * 0.46, 2.7, 0.16), 0.045, 5); k.lamp(0, 3.45, 0.5, 0.36, WARM, DARK, PI); k.pop(); }
  // masts along the crown, sails down to posts in the tiers
  const M = 9, tint = [OCHRE, CLOTH, TEAL, PLASTER, RUST]; const mast = (i: number) => -A + 0.12 + (i / (M - 1)) * (2 * A - 0.24);
  for (let i = 0; i < M; i++) { const a = mast(i), b = on(a, BOWL_R + 2.2, top + 4.6), h = on(a, BOWL_R + 4.4, top + 15 + 1.4 * h2(i, 5)); k.use(WOOD); k.beam(b, h, 0.5, 0.5); k.use(IRON); k.cable(h, on(a, BOWL_R + 14, top - 2), 0.4, 0.05); const f = on(a, r0 + tread * 5.6, wall + 5 * rise), t = f.clone().add(v3(0, 8.4 - 1.1 * h2(i, 7), 0)); k.use(WOOD2); k.beam(f, t, 0.26, 0.26); k.use(IRON); k.cable(t, on(a, r0 + 0.4, wall), 0.3, 0.035); if (h2(i, 9) < 0.5) k.flag(h.x, h.y - 0.4, h.z, 3.2, 1.5, 2.6, tint[i % 5], WOOD, -a + PI / 2); }
  for (let i = 0; i + 1 < M; i++) { if (i === 5) continue; const a = mast(i) + 0.012, b = mast(i + 1) - 0.012, hi = (x: number, j: number) => on(x, BOWL_R + 4.2, top + 14.4 + 1.4 * h2(j, 5)), lo = (x: number, j: number) => on(x, r0 + tread * 5.6, wall + 5 * rise + 8.2 - 1.1 * h2(j, 7)); k.sail([hi(a, i), hi(b, i + 1), lo(b, i + 1), lo(a, i)], 2.6, tint[(i * 2) % 5], 1, 12); }
  // the box of the judges: the nose of an old hull on two brackets, over the middle gate
  k.at(r0 + 1.6, wall + 1.1, 0, 0, -PI / 2, 0); k.use(WOOD); for (const s of [-1, 1]) k.beam(v3(s * 3, -3.4, 1.7), v3(s * 3.2, 0.1, 4.2), 0.42, 0.5); k.clad(0, 0, 1.6, 9, 2.1, 5.4, { tints: [PLASTER, OCHRE, TEAL, PLASTER], big: 2, things: 0.4, sides: '+x-x+z' }); k.use(WOOD2); k.block(0, 2.1, 1.6, 9.3, 0.16, 5.7, 0.03); for (const s of [-1, 1]) for (const z of [-0.9, 4.1]) k.beam(v3(s * 4.4, 2.2, z), v3(s * 4.4, 5.6, z), 0.2, 0.2); k.sail([v3(-5, 6, -1.4), v3(5, 6, -1.4), v3(5, 5.4, 5.2), v3(-5, 5.4, 5.2)], 0.5, RUST, 0.6, 8); k.bulbs(v3(-4.4, 5.3, 4.1), v3(4.4, 5.3, 4.1), 0.5, 8); for (let i = 0; i < 9; i++) k.crew(-3.6 + i * 0.9, 2.26, 3.3 - (i % 2) * 1.1, (k.dice() - 0.5) * 0.7, true); k.pop();
  return { p: done(k), seats: k.seats };
}

// ---------------------------------------------------------------- scrap
/** The shell of a hull: ribs along a keel, half of the plating gone. Nose along +z, middle at 0, lies on y = 0 … 2R. */
function hullShell(form: number, seed: number, q: number): Piece {
  const k = new Works(q, dice(seed)), L = [30, 26, 38][form], R = [5.2, 6.4, 4.6][form], flat = [0.82, 0.7, 1][form], n = [10, 8, 13][form], sec = q >= 0.6 ? 10 : 7, skin = [TIN, PLASTER, RUST, OCHRE, TIN, CLAY];
  const w = (t: number) => [Math.sin(PI * Math.min(1, 0.16 + t * 0.7)) ** 0.7, 1 - 0.72 * smooth(0.62, 1, t) - 0.12 * smooth(0.3, 0, t), Math.sin(PI * (0.1 + 0.8 * t)) ** 0.55][form], pt = (t: number, a: number, out = 0) => { const r = R * w(t); return v3(Math.cos(a) * (r + out), R * flat + Math.sin(a) * (r * flat + out), (t - 0.5) * L); };
  const open = (i: number) => 0.12 + 0.34 * h2(i, seed + 3); // how far down the ribs have come away on the upper side
  for (let i = 0; i <= n; i++) { const t = i / n, a0 = PI / 2 + open(i), a1 = PI / 2 + PI * 2 - open(i + 9), m = 15; k.use(i % 3 ? RUST : IRON); k.tube(Array.from({ length: m + 1 }, (_, j) => pt(t, a0 + ((a1 - a0) * j) / m, -0.2)), 0.26, 6, { cap: true }); }
  k.use(IRON); for (const a of [-PI / 2, -PI / 2 + 0.7, -PI / 2 - 0.7, 0.1, PI - 0.1]) k.tube(Array.from({ length: 12 }, (_, j) => pt(j / 11, a, -0.34)), a === -PI / 2 ? 0.34 : 0.15, 6, { cap: true });
  for (let i = 0; i < n; i++) for (let j = 0; j < sec; j++) {
    const a = PI / 2 + 0.1 + ((j + 0.5) / sec) * (PI * 2 - 0.2), up = Math.sin(a), gone = up > 0.7 ? 0.62 : up > 0.2 ? 0.3 : 0.08; if (k.dice() < gone) continue; const t0 = i / n, t1 = (i + 1) / n, half = (PI * 2 - 0.2) / sec / 2, p0 = pt((t0 + t1) / 2, a, 0.05), c0 = pt(t0, a), c1 = pt(t1, a), s0 = pt((t0 + t1) / 2, a - half), s1 = pt((t0 + t1) / 2, a + half), along = c1.clone().sub(c0), across = s1.clone().sub(s0), N = across.clone().cross(along).normalize(); if (N.dot(v3(p0.x, p0.y - R * flat, 0)) < 0) N.negate();
    k.use(k.pick(skin)); k.aim(p0, N, along.clone().normalize()); const W = across.length() * 0.97, H = along.length() * 0.97; const bent = k.dice() < 0.12; if (bent) k.at(0, H * 0.3, 0.7, 0.5, 0, 0); k.plate(W, H * (k.dice() < 0.2 ? 0.6 : 1), 0.12, 0.03); if (k.fine && k.dice() < 0.3) { k.use(DARK); k.at(0, 0, 0.08); k.box(W * 0.3, H * 0.3, 0.1, 0.03, 1); k.pop(); } if (bent) k.pop(); k.pop();
  }
  k.use(DARK); for (let i = 1; i < n; i += 2) { const p0 = pt(i / n, -PI / 2, -0.7); k.at(p0.x, p0.y, p0.z); k.box(R * w(i / n) * 1.5, 0.22, 0.4, 0.04, 1); k.pop(); }
  k.use(RUBBER); for (let i = 0; i < 6; i++) { const t = 0.15 + 0.7 * k.dice(), a = pt(t, PI / 2 + open(1) + 0.3, -0.5), b = pt(Math.min(0.95, t + 0.1), 0.4, -0.5); k.cable(a, b, 2 + k.dice() * 2, 0.07, 8); }
  return done(k);
}
/** plates, pipes, drums and a gutted engine on one pile */
function scrapPile(r: number, seed: number, q: number): Piece {
  const k = new Works(q, dice(seed)), D = k.dice, n = Math.round(26 * r / 4), skin = [TIN, RUST, PLASTER, OCHRE, TEAL, CLAY, IRON]; k.use(RUST); k.up(0, -0.4, 0); k.turn([[0, r * 1.05], [r * 0.2, r * 0.8], [r * 0.42, r * 0.34], [r * 0.5, 0.1]], 11, 0.1); k.pop();
  for (let i = 0; i < n; i++) { const a = D() * PI * 2, d = Math.sqrt(D()) * r, y = (1 - d / r) * r * 0.5; k.use(k.pick(skin)); k.at(Math.cos(a) * d, y + 0.1, Math.sin(a) * d, D() * 1.4 - 0.7, D() * 6, D() * 1.4 - 0.7); const z = D(); if (z < 0.55) k.plate(1 + D() * 2.4, 0.8 + D() * 1.8, 0.1, 0.03); else if (z < 0.8) k.bar(v3(0, 0, -1.6 - D() * 1.6), v3(0, 0, 1.6 + D() * 1.4), 0.09 + D() * 0.12, 8); else k.box(0.9 + D(), 0.8 + D() * 0.7, 1 + D(), 0.08, 1); k.pop(); }
  for (let i = 0; i < 4; i++) { const a = D() * 6.28; k.drum(Math.cos(a) * r * 1.05, -0.1, Math.sin(a) * r * 1.05, k.pick([RUST, OCHRE, TEAL])); } k.engine(r * 0.5, r * 0.18, -r * 0.6, D() * 6, RUST); return done(k);
}
/** the crane that stands still, up to its ring */
function craneTower(h: number, ground: number, q: number): Piece {
  const k = new Works(q, dice(311)); k.foot(0, 0, 8, 8, 1, ground, CLAY); k.truss(v3(0, 0.8, 0), v3(0, h, 0), 3.4, 2.6, 0.17, Math.round(h / 3.4), RUST, IRON); k.use(IRON); k.up(0, h, 0); k.turn([[0, 1.2], [0, 2.3], [0.7, 2.3], [0.7, 1.4]], 32, 0.05); k.pop(); k.ladder(1.9, 1, 0, h - 1.5, PI / 2); for (const s of [-1, 1]) for (const t of [-1, 1]) { k.use(IRON); k.cable(v3(s * 1.3, h * 0.86, t * 1.3), v3(s * 11, ground, t * 11), 0.5, 0.05); } return done(k);
}
/** what turns: jib along +z, counterweight, cabin, cable, magnet and its load. Its foot is the ring. */
function craneArm(l: number, drop: number, q: number): Piece {
  const k = new Works(q, dice(317)); k.use(OCHRE); k.truss(v3(0, 2.6, -11), v3(0, 3.4, l), 2, 1.1, 0.13, Math.round(l / 2.6), OCHRE, RUST); k.use(RUST); k.beam(v3(0, 0.6, 0), v3(0, 9.5, -1.4), 0.7, 0.7); k.use(IRON); k.bar(v3(0, 9.4, -1.4), v3(0, 4.4, l * 0.72), 0.07, 6); k.bar(v3(0, 9.4, -1.4), v3(0, 3.8, -10), 0.09, 6); for (let i = 0; i < 3; i++) { k.use(i % 2 ? CLAY : PLASTER); k.block(0, 0.6 - i * 0.02, -10.6 + i * 1.5, 3, 2.6, 1.35, 0.08); }
  k.clad(2.1, 0.8, 1.8, 2.1, 2.5, 2.7, { tints: [TEAL, PLASTER, OCHRE], big: 1.4, things: 0.5 }); k.use(DARK); k.at(2.1, 2.3, 3.2); k.box(1.7, 1.1, 0.12, 0.04, 1); k.pop(); k.lamp(2.1, 3.7, 1.9, 0.5, WARM, DARK, PI); k.use(ALARM); k.at(0, 4.4, l); k.box(0.35, 0.35, 0.35, 0.08, 1); k.pop();
  k.use(IRON); for (const s of [-0.28, 0.28]) k.bar(v3(s, 2.8, l - 3), v3(s, -drop, l - 3), 0.045, 5); k.use(DARK); k.up(0, -drop - 1.2, l - 3); k.turn([[0, 0.4], [0, 2.4], [0.7, 2.5], [1.05, 1.2], [1.3, 0.4]], 34, 0.06); k.pop(); k.use(OCHRE); k.up(0, -drop - 0.72, l - 3); k.turn([[0, 2.42], [0, 2.56], [0.2, 2.56], [0.2, 2.42]], 34, 0.02); k.pop();
  const skin = [TIN, RUST, PLASTER, TEAL, IRON]; for (let i = 0; i < 13; i++) { const a = k.dice() * 6.28, d = k.dice() * 1.9; k.use(k.pick(skin)); k.at(Math.cos(a) * d, -drop - 1.5 - k.dice() * 1.7, l - 3 + Math.sin(a) * d, 1.57 + (k.dice() - 0.5) * 1.5, k.dice() * 6, (k.dice() - 0.5) * 1.5); if (k.dice() < 0.7) k.plate(1.1 + k.dice() * 2.2, 0.9 + k.dice() * 1.5, 0.1, 0.03); else k.bar(v3(0, 0, -1.4), v3(0, 0, 1.6), 0.13, 7); k.pop(); } return done(k);
}

// ---------------------------------------------------------------- the dew farm
/** A mast with four nets that caught the dew of the night, a gutter round its foot and a tank. `g` = ground under it. */
function dewTower(h: number, g: number, seed: number, q: number): Piece {
  const k = new Works(q, dice(seed)), top = g + h; k.foot(0, 0, 5, 5, g + 0.6, g, CLAY); k.truss(v3(0, g + 0.5, 0), v3(0, top, 0), 1.5, 0.8, 0.1, Math.round(h / 2.6), RUST, IRON); k.use(IRON); for (const y of [0.3, 0.98]) for (let a = 0; a < 4; a++) { const w = (a / 4) * PI * 2 + 0.3, l = y > 0.5 ? 5.2 : 6.6; k.bar(v3(0, g + h * y, 0), v3(Math.cos(w) * l, g + h * y + (y > 0.5 ? -0.6 : 0), Math.sin(w) * l), 0.09, 6); }
  for (let a = 0; a < 4; a++) { const w = (a / 4) * PI * 2 + 0.3, on = (l: number, y: number) => v3(Math.cos(w) * l, g + h * y, Math.sin(w) * l); if (a === seed % 4) { k.sail([on(0.9, 0.95), on(4.9, 0.93), on(3.4, 0.62), on(0.9, 0.6)], 0.5, CLOTH, 1, 8); continue; } k.sail([on(0.9, 0.96), on(5, 0.94), on(6.3, 0.32), on(0.9, 0.33)], 0.7, a % 2 ? PLASTER : TEAL, 1, 10); }
  k.use(TIN); k.up(0, g + 2.2, 0); k.turn([[0, 6.4], [0.1, 7.2], [0.75, 7.4], [0.75, 7.2], [0.25, 7], [0.2, 6.4]], 30, 0.03); k.pop(); k.use(WOOD); for (let a = 0; a < 8; a++) { const w = (a / 8) * PI * 2; k.beam(v3(Math.cos(w) * 6.9, g - 0.6, Math.sin(w) * 6.9), v3(Math.cos(w) * 6.9, g + 2.2, Math.sin(w) * 6.9), 0.24, 0.24); }
  k.vessel(8.8, g - 0.2, 2.2, 1.9, 4.6, PLASTER, RUST, 3); k.line([v3(7, g + 2.5, 0.6), v3(8.8, g + 2.5, 0.8), v3(8.8, g + 4.4, 2.2)], 0.17, RUST, 0.5); return done(k);
}
/** The belt beside the high road: rollers, a torn belt, sand that settled on it. */
function conveyor(S: Sample[], a: number, b: number, sd: number, at: THREE.Vector3, q: number): Piece {
  const k = new Works(q, dice(331)), p = (i: number, lat: number, up: number) => { const s = S[i]; return v3(s.x + s.rx * sd * lat - at.x, s.y + s.ramp - sd * lat * s.bank + up - at.y, s.z + s.rz * sd * lat - at.z); };
  for (let i = a; i < b; i += 4) { const j = Math.min(b, i + 4), w0 = S[i].hw + 2.2, w1 = S[j].hw + 2.2; k.use(RUST); for (const e of [0, 2.4]) k.beam(p(i, w0 + e, -0.5), p(j, w1 + e, -0.5), 0.22, 0.55); k.use(IRON); k.beam(p(i, w0 - 1.1, -1.5), p(i, w0 + 2.6, -0.9), 0.2, 0.26); k.use(STEEL); k.bar(p(i, w0 + 0.15, -0.12), p(i, w0 + 2.25, -0.12), 0.17, 9); k.bar(p(i + 2 > b ? b : i + 2, w0 + 0.15, -0.12), p(i + 2 > b ? b : i + 2, w0 + 2.25, -0.12), 0.17, 9);
    const torn = h2(i, 5) < 0.14; if (torn) { k.use(RUBBER); k.beam(p(i, w0 + 1.2, 0.02), p(i, w0 + 1.7, -3.2), 1.7, 0.05); continue; } k.use(RUBBER); k.beam(p(i, w0 + 1.2, 0.08), p(j, w1 + 1.2, 0.08), 1.9, 0.05); if (h2(i, 9) < 0.55) { const c = p(i, w0 + 1.2, 0.05), r = 0.6 + 0.5 * h2(i, 11); k.use(CLAY); k.up(c.x, c.y, c.z); k.turn([[0, r * 1.25], [r * 0.34, r * 0.7], [r * 0.52, 0.08]], 12, 0.05); k.pop(); } }
  return done(k);
}
/** A jetty that stands high and dry: piles, planks, two mooring rings, a ladder into the bed. Along +x from the bank. */
function jetty(ground: (x: number, z: number) => number, seed: number, q: number): Piece {
  const k = new Works(q, dice(seed)), L = 19; for (let i = 0; i <= 5; i++) for (const s of [-1, 1]) { const x = i * L / 5, g = ground(x, s * 1.7); k.use(i % 2 ? WOOD : WOOD2); k.beam(v3(x, g - 1.2, s * 1.7), v3(x + (k.dice() - 0.5) * 0.4, 1.7 + k.dice() * 0.5, s * 1.7), 0.42, 0.42); }
  k.use(WOOD); for (const s of [-1, 1]) k.beam(v3(-1, 0.62, s * 1.6), v3(L, 0.56, s * 1.6), 0.3, 0.36); for (let i = 0; i < 40; i++) { if (k.dice() < 0.12) continue; const x = -1 + (i + 0.5) * (L + 1) / 40; k.use(k.dice() < 0.5 ? WOOD : WOOD2); k.at(x, 0.84, (k.dice() - 0.5) * 0.3, 0, (k.dice() - 0.5) * 0.06, 0); k.box(0.42, 0.1, 3.9 + k.dice() * 0.4, 0.02, 1); k.pop(); }
  k.use(IRON); for (const x of [L * 0.45, L * 0.9]) { k.at(x, 1.1, 1.85, PI / 2, 0, 0); k.torus(0.42, 0.06, 0, 20, 7); k.pop(); } k.ladder(L + 0.3, ground(L, 0), 0, 1 - ground(L, 0), -PI / 2, WOOD); k.crate(2, 0.9, 0.9, 1.1, 0.8, 0.9, OCHRE, 0.3); k.drum(3.4, 0.9, -0.9, TEAL); k.drum(4.2, 0.9, -0.7, RUST); return done(k);
}

export class MosEspa extends CourseSet {
  private arm: THREE.Object3D | null = null;
  constructor(o: Input) {
    super(o, 'Mos-Espa-Arena'); const { td, edgeDist } = o, S = td.main.samples, q = this.q;
    // 1. the half round (frame: +x away from the road)
    { const s = S[BOWL.i], f = this.frame(s, BOWL.side * (s.hw + BOWL.off)), land = this.land(s), side = -BOWL.side, half = new THREE.Group(); half.rotation.y = side > 0 ? 0 : PI; f.add(half); const g = (x: number, z: number) => land(side * (s.hw + BOWL.off) + side * x, side * z);
      const low = Math.min(g(BOWL_R, 0), g(BOWL_R * 0.7, 40), g(BOWL_R * 0.7, -40)); half.position.y = Math.max(-3, Math.min(1.5, g(6, 0))); const y = half.position.y; this.solid(bowlRock((x, z) => Math.max(low, g(x, z)) - y), o.stone, half, 'Halbrund'); const { p, seats } = bowlFittings(401, q); this.put(p, half, 'Ränge'); this.people(seats, half, q >= 0.8 ? 0.8 : q >= 0.6 ? 0.55 : 0.3, 403);
    }
    // 2. shells on the salt pan
    { const [p0, p1] = pan(S), forms = [0, 1, 2].map(i => hullShell(i, 420 + i * 7, q)), piles = [0, 1].map(i => scrapPile(3.6 + i, 450 + i, q)); let shared = 0;
      HULLS.forEach(([f, sd, off, size, form], n) => { const s = S[Math.round(p0 + (p1 - p0) * f)], lat = sd * (s.hw + off), c = beside(s, lat); if (edgeDist(c.x, c.z) < 8 * size + 6) return; const g = this.frame(s, lat), y = this.land(s)(-lat, 0); g.position.y += y - (0.7 + 0.9 * h2(n, 3)) * size; g.rotation.y += (h2(n, 5) - 0.5) * 1.1 + (n % 2 ? PI : 0); g.scale.setScalar(size); const roll = new THREE.Group(); roll.rotation.set((h2(n, 7) - 0.5) * 0.24, 0, (h2(n, 9) - 0.5) * 1.1); g.add(roll);
        for (const [geo, mat] of [[forms[form].solid, o.skins.solid]] as const) { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; m.name = 'Rumpfschale'; roll.add(m); shared++; }
        if (n % 2 === 0) { const l2 = lat + sd * 13 * size, a2 = 11 * size, c2 = beside(s, l2, a2); if (edgeDist(c2.x, c2.z) > 9) { const h = this.frame(s, l2, a2); h.position.y += this.land(s)(-l2, a2); h.rotation.y += n; const m = new THREE.Mesh(piles[(n / 2) % 2].solid, o.skins.solid); m.castShadow = m.receiveShadow = true; m.name = 'Schrotthaufen'; h.add(m); } }
      }); for (const f of [...forms, ...piles]) { this.keep(f.solid); f.cloth?.dispose(); } void shared;
    }
    // 3. the crane at the lock
    const gate = piece(td, 'gate'); if (gate) {
      const s = S[gate.idx + 8], sd = RIGHT, face = overRoad(o.faceOf)(s, sd), rim = face ? face[face.length - 1] : 0, lat = sd * (s.hw + (face ? reach(face, rim) : 0) + 13), f = this.frame(s, lat), ground = this.land(s)(-lat, 0), h = Math.max(24, 42 - rim); f.position.y += rim; this.put(craneTower(h, Math.min(0, ground - rim), q), f, 'Magnetkran');
      const arm = new THREE.Group(); arm.position.y = h + 0.7; f.add(arm); this.put(craneArm(30, 9, q), arm, 'Magnetkran'); this.arm = arm; for (const [x, z, r] of [[-9, 16, 4.6], [-15, -8, 3.8], [6, 22, 3.6]]) { const l2 = lat - x, c = beside(s, l2, z); if (edgeDist(c.x, c.z) < 9) continue; const g = this.frame(s, l2, z); g.position.y += this.land(s)(-l2, z); this.put(scrapPile(r, 470 + r * 10, q), g, 'Schrotthaufen'); }
    }
    // 4. the farm under the high road
    const fm = farm(td); if (fm) {
      const P = fm.p.samples; fm.at.forEach((t, k) => { const s = P[t.i], lat = t.side * (s.hw + 19), c = beside(s, lat); if (edgeDist(c.x, c.z) < 13) return; const f = this.frame(s, lat), g = this.land(s)(-lat, 0); this.put(dewTower(20 + 7 * h2(k, 3), g, 500 + k, q), f, 'Tauturm'); });
      const a = Math.round(P.length * 0.36), b = Math.min(P.length - 30, a + 150), at = v3(P[a].x, P[a].y + P[a].ramp, P[a].z), g = new THREE.Group(); g.position.copy(at); this.group.add(g); this.put(conveyor(P, a, b, LEFT, at, q), g, 'Förderband');
    }
    // 5. the river that ran dry: stones in its bed, a jetty on its bank
    const bridge = piece(td, 'bridge'); if (bridge) {
      const line = riverLine(td), s0 = S[bridge.idx], at = v3(s0.x, s0.y + s0.ramp, s0.z), list: Lump[] = []; for (let c = 0; c < 420; c++) { const u = (h2(c, 1) - 0.5) * 2 * RIVER.long * 0.8, p = line(u), n = line(u + 1), dx = n.x - p.x, dz = n.z - p.z, l = Math.hypot(dx, dz), e = (h2(c, 2) - 0.5) * 2, w = e * RIVER.width * (0.55 + 0.5 * h2(c, 4)), x = p.x - (dz / l) * w, z = p.z + (dx / l) * w; if (edgeDist(x, z) < 6) continue; const r = 0.25 + 1.5 * h2(c, 3) ** 3; list.push({ x: x - at.x, y: o.heightAt(x, z) + r * 0.2 - at.y, z: z - at.z, r }); }
      if (list.length) { const g = new THREE.Group(); g.position.copy(at); this.group.add(g); this.solid(heap(list, 2100, v3()), o.stone, g, 'Flussbett'); }
      if (o.crust) { const g = new THREE.Group(); g.position.copy(at); this.group.add(g); const m = this.solid(mudGeometry(td, o.heightAt, edgeDist, at), o.crust, g, 'Trockenschlamm'); m.castShadow = false; }
      for (const sd of [LEFT, RIGHT]) { const u = sd * (s0.hw + 46), p = line(u), n = line(u + sd), yaw = Math.atan2(-(n.z - p.z), n.x - p.x) + PI / 2, bank = v3(p.x - Math.cos(yaw) * 17, 0, p.z + Math.sin(yaw) * 17); if (edgeDist(bank.x, bank.z) < 14 || edgeDist(p.x, p.z) < 16) continue; const y = o.heightAt(bank.x, bank.z), g = new THREE.Group(); g.position.set(bank.x, y, bank.z); g.rotation.y = yaw; this.group.add(g); this.put(jetty((x, z) => o.heightAt(bank.x + Math.cos(yaw) * x + Math.sin(yaw) * z, bank.z - Math.sin(yaw) * x + Math.cos(yaw) * z) - y, 520 + sd, q), g, 'Anleger'); }
    }
  }
  update(t: number, eye?: THREE.Vector3, pods?: { pos: THREE.Vector3; dead: number }[]) { super.update(t, eye, pods); if (this.arm) this.arm.rotation.y = PI / 2 + 0.55 * Math.sin(t * 0.11) + 0.05 * Math.sin(t * 0.7); }
}
