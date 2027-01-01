// ===== The halls of the station (issue #60, 2027-01-01) =====
// Three quarters of a lap now lie inside. Everything is half a honeycomb: the cross-section, the cells, the windows of the slants, the doors of the docks.
// A hall is made of few parts that repeat: a frame every 24 m, walls of 12 m between two frames, slants of glass or plates above them, a level roof with a
// truss full of lamps, a footbridge now and then, a gate at either end. Behind the parts runs a closed skin that follows the bend of the road exactly.
// All of it is our own design; where a hall stands and how large it is says moonPlan.ts.
import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { type P2, stuff, v3 } from '../buildings/kit';
import { ALARM, type Clad, DARK, GO, IRON, RUBBER, STEEL, WARM, Works } from '../buildings/parts';
import { dice } from '../buildings';
import { rowOf } from '../buildings/signs';
import type { Sample } from '../trackBuilder';
import { blinds } from '../render/blinds';
import { BAY, type Hall, type HallKind, hallOf, moonHalls, PROFILE } from './moonPlan';
import { HallSight } from './moonSight';
import { CourseSet, h2, type Input } from './shared';

const PI = Math.PI, side = [-1, 1];
/** measures the parts are made for; in the world they are stretched to the hall they stand in */
const WALL = 16.5, WIDE = 12, SLANT = 13.5, SIZES = [{ half: 36, high: 33.2 }, { half: 58, high: 40.7 }];
/** one repeat of the hull texture, metres (see moonTube.ts) */
const TILE = 14;
/** how far off a part is still drawn (m): walls, frames */
const NEAR = 720, FAR = 1700;

const PLATE = [stuff(0x8d9096, 0.54, 0), stuff(0x82868c, 0.56, 0), stuff(0x777b82, 0.58, 0)], DUSK = stuff(0x3c4047, 0.6, 1), AMBER = stuff(0xd1a22c, 0.55, 0), BLACK = stuff(0x1d1e21, 0.7, 0), GLASS = stuff(0x12161b, 0.06, 3);
const RUSTY = [stuff(0x5f5d5a, 0.62, 0), stuff(0x53514f, 0.64, 0), stuff(0x66605a, 0.62, 0)], ORE = stuff(0x4a4540, 0.92, 2), LUMP = [stuff(0x57514b, 0.9, 2), stuff(0x45403b, 0.92, 2), stuff(0x6e5a44, 0.86, 2)], BELT = stuff(0x8a6238, 0.58, 0);
const BONE = [stuff(0xa8a498, 0.5, 0), stuff(0x9b978c, 0.52, 0), stuff(0x8c897f, 0.55, 0)], PETROL = stuff(0x2f5a60, 0.5, 0), CRATE = [BONE[0], PETROL, stuff(0x54585f, 0.55, 0), stuff(0x7d5b3a, 0.58, 0), BONE[2], stuff(0x6d7178, 0.55, 0)];
const CELL = stuff(0xd9a868, 0.5, 4, 0), DIM = stuff(0x7a5c38, 0.5, 4, 0);
const PAINT: Record<HallKind, Clad> = { zellen: { tints: PLATE, big: 3.2, things: 0.3, field: 8 }, erz: { tints: RUSTY, big: 3.8, things: 0.34, field: 9 }, hangar: { tints: BONE, big: 4, things: 0.26, field: 9 } };

const hexa = (r: number, turn = 0): P2[] => Array.from({ length: 6 }, (_, i) => [Math.cos(turn + i * PI / 3) * r, Math.sin(turn + i * PI / 3) * r]);
/** a ring of six beams in the plane of the wall, its opening towards +z */
function comb(k: Works, x: number, y: number, z: number, r: number, w: number, deep: number) { k.at(x, y, z); const p = hexa(r); for (let i = 0; i < 6; i++) { const [a, b] = p[i], [c, d] = p[(i + 1) % 6], m = Math.hypot(c - a, d - b); k.at((a + c) / 2, (b + d) / 2, 0, 0, 0, Math.atan2(d - b, c - a)); k.box(m + w * 0.55, w, deep, 0.05, 1); k.pop(); } k.pop(); }
/** black and amber blocks along x */
function stripes(k: Works, x0: number, x1: number, y: number, z: number, h: number, d: number) { const n = Math.max(2, Math.round((x1 - x0) / 0.8)), w = (x1 - x0) / n; for (let i = 0; i < n; i++) { k.use(i % 2 ? AMBER : BLACK); k.at(x0 + (i + 0.5) * w, y + h / 2, z); k.box(w - 0.02, h, d, 0.03, 1); k.pop(); } }

// ---------------------------------------------------------------- walls: x along the wall, y up, +z into the hall
/** three tiers of cells behind galleries. `b`: the middle one is the lift with the post of the guard */
function cells(k: Works, b: boolean) {
  k.use(DUSK); k.block(0, 0, -0.35, WIDE + 0.1, WALL, 0.7, 0.04); k.clad(0, 0, 0.95, WIDE, 2.45, 1.9, { ...PAINT.zellen, sides: '+z', things: 0.55 }); stripes(k, -WIDE / 2, WIDE / 2, 2.45, 1.75, 0.24, 0.36);
  for (let t = 0; t < 3; t++) {
    const y0 = 2.72 + t * 4.6; k.gangway(0, y0, 1.1, WIDE, 1.5, 0, DARK);
    for (const x of [-4, 0, 4]) {
      if (b && x === 0) continue; const y = y0 + 2.28, d = k.dice(); k.use(k.batch(PLATE, x + 20, y, 6)); comb(k, x, y, 0.16, 1.86, 0.4, 0.62);
      k.use(d < 0.1 ? AMBER : DUSK); k.at(x, y, 0.02); k.extrude(hexa(1.66), 0, 0.12, 0.03, 0); k.pop(); k.use(STEEL); for (const q of [-0.9, 0.9]) { k.at(x + q * 1.15, y - 0.35, 0.2); k.box(0.24, 0.5, 0.2, 0.04, 1); k.pop(); }
      // a light behind the bars in every other cell, here and there a dead one; the lock says open or shut
      k.use(d < 0.52 ? CELL : d < 0.72 ? DIM : GLASS); k.at(x, y + 0.42, 0.13); k.extrude(hexa(0.78), 0, 0.05, 0.01, 0); k.pop(); k.use(BLACK); if (k.fine) for (const q of [-0.4, -0.13, 0.13, 0.4]) k.bar(v3(x + q, y - 0.3, 0.26), v3(x + q, y + 1.14, 0.26), 0.035, 5);
      k.use(d > 0.93 ? GO : ALARM); k.at(x + 1.95, y0 + 1.5, 0.28); k.box(0.16, 0.3, 0.12, 0.03, 1); k.pop();
    }
    for (const x of [-2, 2, 6]) { k.use(DUSK); k.block(x, y0, 0.14, 0.42, 4.5, 0.5, 0.05); }
  }
  if (b) {
    k.use(GLASS); k.prism(0, 2.6, 1.5, 1.62, WALL - 3.4, 6, 0); k.use(STEEL); for (const p of hexa(1.68)) k.bar(v3(p[0], 2.6, 1.5 + p[1]), v3(p[0], WALL - 0.8, 1.5 + p[1]), 0.11, 7); for (let y = 3; y < WALL - 1; y += 2.3) { k.up(0, y, 1.5); k.turn([[-0.1, 1.5], [-0.1, 1.82], [0.1, 1.82], [0.1, 1.5]], 6, 0.02); k.pop(); }
    k.use(WARM); k.block(0, 7.5, 1.5, 1.7, 0.1, 1.5, 0.02); k.block(0, 9.6, 1.5, 1.7, 0.1, 1.5, 0.02); k.use(PLATE[1]); k.clad(0, 7.2, 1.5, 3.3, 0.5, 3.3, { ...PAINT.zellen, big: 2 });
  } else k.line([v3(-5.5, 2.7, 0.5), v3(-5.5, WALL - 1.6, 0.5)], 0.12, STEEL, 0.4);
  k.clad(0, WALL - 1.25, 0.8, WIDE, 1.2, 1.5, { ...PAINT.zellen, sides: '+z', big: 2.4 }); k.use(WARM); k.block(0, WALL - 1.42, 1.2, WIDE - 0.8, 0.13, 0.24, 0.03);
}
/** the works: a belt with ore and its chute, or silos with the crusher */
function works(k: Works, b: boolean) {
  k.clad(0, 0, -0.25, WIDE + 0.1, WALL, 0.6, { ...PAINT.erz, sides: '+z' }); k.use(IRON); for (const x of [-3, 3]) k.block(x, 0, 0.3, 0.5, WALL, 0.55, 0.05); k.line([v3(-6, 13.6, 0.9), v3(6, 13.6, 0.9)], 0.36, IRON, 0.6); k.line([v3(-6, 12.5, 0.7), v3(6, 12.5, 0.7)], 0.2, BELT, 0.4);
  k.use(ORE); k.up(b ? -2 : 3.4, -0.2, 2.6); k.turn([[0, 3], [0.5, 2.6], [1.3, 1.5], [2, 0.5], [2.15, 0.02]], 13, 0.3); k.pop();
  if (!b) {
    k.use(BELT); for (const z of [1.1, 3.5]) { k.beam(v3(-6, 6.1, z), v3(6, 6.1, z), 0.22, 0.7); k.beam(v3(-6, 7.1, z), v3(6, 7.1, z), 0.09, 0.14); } k.use(RUBBER); k.block(0, 6.34, 2.3, WIDE, 0.1, 2.1, 0.02);
    k.use(STEEL); for (let x = -5.4; x < 6; x += 1.2) { k.at(x, 6.2, 2.3); k.cyl(0.16, -1.15, 1.15, 12, 0.02); k.pop(); } k.use(IRON); for (const x of [-4.4, 1.6]) for (const z of [1.1, 3.5]) { k.beam(v3(x - 1.1, 0, z), v3(x, 6, z), 0.26, 0.26); k.beam(v3(x + 1.1, 0, z), v3(x, 6, z), 0.26, 0.26); k.beam(v3(x - 0.7, 2.6, z), v3(x + 0.7, 2.6, z), 0.16, 0.16); }
    const n = k.fine ? 46 : 16; for (let i = 0; i < n; i++) { const r = 0.16 + k.dice() * 0.34; k.use(k.pick(LUMP)); k.at(-6 + 12 * (i + k.dice()) / n, 6.42 + r * 0.5, 2.3 + (k.dice() - 0.5) * 1.5, k.dice() * 3, k.dice() * 3, k.dice() * 3); k.box(r * 1.5, r * 1.2, r, r * 0.34, 1); k.pop(); }
    k.use(RUSTY[2]); k.up(3.4, 7.6, 2.3); k.turn([[0, 0.7], [1.6, 0.8], [3.6, 1.9], [4.2, 1.9], [4.2, 1.7]], 6, 0.06); k.pop(); stripes(k, 1.7, 5.1, 11.5, 4.0, 0.34, 0.14); k.ladder(-5.2, 0, 0.9, 12, 0, STEEL); k.gangway(-1, 9.6, 1.2, 7, 1.2, 0, DARK);
  } else {
    for (const x of [-3.2, 1]) k.vessel(x, 1.2, 2, 1.75, 11.4, k.pick(RUSTY), IRON, 4); k.use(IRON); for (const x of [-4.6, -1.8, -0.4, 2.4]) k.block(x, 0, 2, 0.4, 2, 2.6, 0.06);
    k.use(BELT); k.at(4.7, 3.6, 2.1); k.cyl(1.35, -1.3, 1.3, 22, 0.08); k.pop(); k.use(STEEL); for (let i = 0; i < 9; i++) { const a = i / 9 * 2 * PI; k.at(4.7 + Math.cos(a) * 1.4, 3.6 + Math.sin(a) * 1.4, 2.1, 0, 0, a); k.box(0.3, 0.34, 2.3, 0.05, 1); k.pop(); } k.use(IRON); for (const z of [0.5, 3.7]) k.block(4.7, 0, z, 2.3, 3.9, 0.45, 0.1);
    k.line([v3(-3.2, 12.4, 2), v3(-3.2, 14.6, 2), v3(1, 14.6, 2), v3(1, 12.4, 2)], 0.24, STEEL, 0.8); k.gangway(-1.1, 8.4, 4.1, 9, 1.1, 0, DARK); k.ladder(3.4, 0, 4.1, 8.4, 0, STEEL);
  }
  k.use(WARM); for (const x of [-4, 4]) k.block(x, 11.4, 0.5, 1.9, 0.16, 0.5, 0.03); k.use(ALARM); k.block(0, WALL - 1.2, 0.5, 0.34, 0.5, 0.34, 0.08);
}
/** a door for a transport, or shelves full of freight */
function docks(k: Works, b: boolean) {
  k.clad(0, 0, -0.25, WIDE + 0.1, WALL, 0.6, { ...PAINT.hangar, sides: '+z' });
  if (!b) {
    const y = 6.1; k.use(DUSK); comb(k, 0, y, 0.35, 5.75, 0.95, 1.5); k.use(AMBER); comb(k, 0, y, 1.12, 5.35, 0.22, 0.12);
    // six leaves that meet in the middle, each with a rib and a bolt
    for (let i = 0; i < 6; i++) { const a = i * PI / 3 + PI / 6; k.at(0, y, 0.18, 0, 0, a); k.use(k.pick([PLATE[0], PLATE[1], PETROL])); k.extrude([[0.35, 0], [4.55, -2.5], [4.55, 2.5]], 0, 0.28, 0.06, 0); k.use(DUSK); k.at(2.6, 0, 0.4); k.box(3.4, 0.42, 0.34, 0.06, 1); k.pop(); k.use(STEEL); k.at(3.9, 0, 0.62); k.cyl(0.34, -0.12, 0.16, 12, 0.04); k.pop(); k.pop(); }
    k.use(STEEL); k.at(0, y, 0.55); k.cyl(0.85, -0.2, 0.3, 24, 0.06); k.pop(); k.use(ALARM); for (const x of [-5.3, 5.3]) k.block(x, 11.3, 0.7, 0.4, 0.5, 0.4, 0.1); k.board(0, 12.5, 0.55, 7.4, rowOf('marke', 1), 0, BLACK); stripes(k, -5.8, 5.8, 0, 1.25, 0.34, 0.5);
    k.use(DUSK); for (const x of side) { k.beam(v3(x * 5.6, 14, 0.4), v3(x * 5.2, 13.2, 3.3), 0.5, 0.6); k.beam(v3(x * 5.2, 13.2, 3.3), v3(x * 4.6, 9.8, 3.9), 0.4, 0.5); k.use(AMBER); k.block(x * 4.6, 9.2, 3.9, 0.9, 0.7, 0.9, 0.1); k.use(DUSK); }
  } else {
    k.use(IRON); for (const x of [-5.8, -1.95, 1.95, 5.8]) for (const z of [0.7, 3.5]) k.block(x, 0, z, 0.3, 13, 0.3, 0.04); k.use(BELT); for (const y of [4.2, 8.4, 12.6]) for (const z of [0.7, 3.5]) k.beam(v3(-5.9, y, z), v3(5.9, y, z), 0.18, 0.34);
    for (const y of [0.1, 4.4, 8.6]) for (const x of [-3.87, 0, 3.87]) { if (k.dice() < 0.12) continue; const c = k.pick(CRATE), h = 3.1 + k.dice() * 0.5; k.use(c); k.block(x, y, 2.1, 3.4, h, 2.9, 0.07); if (k.fine) { k.use(c); for (let i = 0; i < 9; i++) k.block(x - 1.5 + i * 0.375, y + 0.25, 3.6, 0.17, h - 0.5, 0.12, 0.03); k.use(STEEL); for (const q of [-1.55, 1.55]) for (const g of [0.1, h - 0.3]) k.block(x + q, y + g, 3.58, 0.26, 0.24, 0.16, 0.03); } }
    k.board(0, 14.1, 0.5, 6, rowOf('streifen'), 0, BLACK);
  }
  k.use(WARM); k.block(0, WALL - 0.7, 0.7, WIDE - 1.6, 0.16, 0.5, 0.03);
}
/** armour along the edge of the road where the border of the course is solid up to 3 to 5 m: seen from the road (+z) a leaning shield on posts */
function shield(k: Works) {
  for (let i = 0; i < 4; i++) { const x = -4.5 + i * 3; k.at(x, 1.95, 0, -0.1, 0, 0); k.use(k.batch(RUSTY, x + 9, 1, 5)); k.plate(2.86, 3.7, 0.24, 0.06); k.use(IRON); k.at(0, 0.9, 0.18); k.box(2.5, 0.28, 0.16, 0.04, 1); k.pop(); k.at(0, -0.7, 0.18); k.box(2.5, 0.28, 0.16, 0.04, 1); k.pop(); k.pop(); k.use(DUSK); k.block(x + 1.5, 0, -0.45, 0.42, 4, 0.8, 0.06); }
  k.use(DUSK); k.block(0, -3, -0.3, WIDE, 3.2, 0.5, 0.05); stripes(k, -6, 6, 3.72, -0.12, 0.24, 0.3); k.use(WARM); for (const x of [-3, 3]) k.block(x, 3.42, 0.2, 1.5, 0.12, 0.14, 0.03);
}

// ---------------------------------------------------------------- slants: y from the wall up to the roof, +z into the hall
function glazed(k: Works) {
  k.use(DUSK); for (const x of side) k.block(x * (WIDE / 2 - 0.2), 0, 0, 0.4, SLANT, 0.8, 0.05); for (const y of [0.3, SLANT - 0.3]) { k.at(0, y, 0); k.box(WIDE, 0.6, 0.9, 0.05, 1); k.pop(); }
  // the window is a comb of its own: every edge once
  const r = 2.1, seen = new Set<string>(); k.use(STEEL); for (let c = -3; c <= 3; c++) for (let w = -1; w <= 5; w++) { const cx = c * r * 1.5, cy = (w + (c & 1 ? 0.5 : 0)) * r * 1.732 + 0.5, p = hexa(r); for (let i = 0; i < 6; i++) { const a: P2 = [cx + p[i][0], cy + p[i][1]], b: P2 = [cx + p[(i + 1) % 6][0], cy + p[(i + 1) % 6][1]], m: P2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], key = `${m[0].toFixed(1)}/${m[1].toFixed(1)}`; if (seen.has(key) || Math.abs(m[0]) > WIDE / 2 - 0.3 || m[1] < 0.6 || m[1] > SLANT - 0.6) continue; seen.add(key); k.at(m[0], m[1], 0, 0, 0, Math.atan2(b[1] - a[1], b[0] - a[0])); k.box(r + 0.1, 0.17, 0.5, 0.04, 1); k.pop(); } }
}
function plated(k: Works) {
  k.clad(0, 0, -0.1, WIDE, SLANT, 0.5, { ...PAINT.zellen, big: 4.4, sides: '+z', things: 0.24 }); k.use(DUSK); for (const y of [3.4, 10.2]) { k.at(0, y, 0.35); k.box(WIDE, 0.34, 0.5, 0.05, 1); k.pop(); } k.line([v3(-6, 6.4, 0.9), v3(6, 6.4, 0.9)], 0.55, STEEL, 0.9); k.line([v3(-6, 8.2, 0.55), v3(6, 8.2, 0.55)], 0.17, BELT, 0.3); k.use(WARM); k.at(0, 3.4, 0.64); k.box(WIDE - 2.4, 0.14, 0.1, 0.03, 1); k.pop();
}

// ---------------------------------------------------------------- across the road: x to the right, y up, +z towards the drivers who come
/** the corners of the cross-section for a hall of this size, moved inwards by `d` */
const corners = (half: number, high: number, d = 0): P2[] => PROFILE.map(([u, v], i) => [u * half - (i < 3 ? d : d * 0.4), v * high - (i > 1 ? d * 0.7 : 0)]);
const BOLT = hexa(0.1), DISC: P2[] = Array.from({ length: 12 }, (_, i) => [Math.cos(i * PI / 6), Math.sin(i * PI / 6)]);
function frame(k: Works, half: number, high: number, heavy: boolean, no: number) {
  const along = heavy ? 2.5 : 1.5, deep = heavy ? 1.7 : 1.1, p = corners(half, high, deep * 0.5 - 0.2), z = v3(0, 0, 1);
  for (const s of side) {
    for (let i = 0; i < 3; i++) {
      const a = v3(s * p[i][0], i ? p[i][1] : -9, 0), b = v3(s * p[i + 1][0], p[i + 1][1], 0), d = b.clone().sub(a), l = d.length(), m = a.clone().add(b).multiplyScalar(0.5), n = v3(-s * d.y * s, s * d.x * s, 0).normalize(); if (n.x * s > 0) n.negate();
      const bar = (o: number, q: number, w: number, h: number, long: number) => { k.aim(m.clone().addScaledVector(n, o).addScaledVector(z, q), d, z); k.box(w, h, long, 0.06, 1); k.pop(); };
      k.use(PLATE[(i + no) % 3]); bar(0, 0, deep, along * 0.62, l + 0.5); k.use(DUSK); bar(deep / 2, 0, 0.2, along, l + 0.4); bar(-deep / 2, 0, 0.2, along, l + 0.4); k.use(WARM); for (const q of side) bar(deep / 2 - 0.3, q * along * 0.47, 0.13, 0.1, l * 0.78);
      if (k.fine) { k.use(STEEL); const c = Math.round(l / (heavy ? 1.6 : 2.2)); for (let j = 0; j <= c; j++) for (const q of side) { k.aim(a.clone().addScaledVector(d, j / c).addScaledVector(n, deep / 2 + 0.12).addScaledVector(z, q * along * 0.36), n, z); if (heavy) k.extrude(BOLT, -0.06, 0.06, 0, 0); else k.box(0.17, 0.17, 0.12, 0.03, 1); k.pop(); } } // (turned on a lathe each of them had 208 triangles, four fifths of the whole frame)
    }
    // knees of six sides, a foot in hazard blocks
    for (let i = 1; i < 4; i++) { k.at(s * p[i][0], p[i][1], -along * 0.56); k.use(DUSK); k.extrude(hexa(heavy ? 1.75 : 1.25, PI / 6), 0, along * 1.12, 0.08, 0); k.pop(); for (const q of side) { k.at(s * p[i][0], p[i][1], q * along * 0.6); k.use(STEEL); k.extrude(DISC.map(([u, v]): P2 => [u * (heavy ? 0.7 : 0.45), v * (heavy ? 0.7 : 0.45)]), -0.08, 0.08, 0.03, 0); k.pop(); } }
  }
  // the truss under the roof, its lamps over the lanes
  const x = p[3][0] - 0.4, y = high - (heavy ? 2.5 : 2), n = Math.round(x * 2 / 3.4); k.truss(v3(-x, y, 0), v3(x, y, 0), heavy ? 2.5 : 1.9, along * 0.72, heavy ? 0.17 : 0.13, n, STEEL, DUSK);
  const lamps = Math.round(x / 4.4) * 2; for (let i = 0; i < lamps; i++) { const u = -x + (i + 0.5) * 2 * x / lamps, v = y - (heavy ? 1.7 : 1.35); k.use(DUSK); k.at(u, v, 0); k.box(2.6, 0.34, 1, 0.08, 1); k.pop(); k.use(WARM); k.at(u, v - 0.2, 0); k.box(2.2, 0.09, 0.66, 0.02, 1); k.pop(); }
  if (heavy) { k.board(0, y - 3.2, 0.3, 10, rowOf('marke', no), 0, BLACK); for (const s of side) k.bar(v3(s * 4, y - 2.4, 0.2), v3(s * 4, y - 1.2, 0.2), 0.09, 6); k.use(ALARM); for (const s of side) { k.up(s * 7.4, y - 2, 0); k.turn([[-0.3, 0.02], [-0.24, 0.3], [0.1, 0.34], [0.14, 0.02]], 14, 0.04); k.pop(); } }
}
/** the foot of a frame, hazard blocks towards the road: stands on the floor of its own side, which lies metres higher or lower where the road is banked */
function foot(k: Works, heavy: boolean) { const d = heavy ? 3.2 : 2.6, w = heavy ? 3.6 : 2.6; k.use(DUSK); k.block(0, -3, 0.5, w, 5.6, d, 0.14); for (let j = 0; j < 7; j++) { k.use(j % 2 ? AMBER : BLACK); k.at(0, 0.2 + j * 0.34, 0.5 + d / 2 + 0.05); k.box(w - 0.6, 0.33, 0.12, 0.02, 1); k.pop(); } k.use(STEEL); for (const x of side) { k.at(x * (w / 2 - 0.35), 2.68, 0.5); k.cyl(0.2, -0.3, 0.3, 8, 0.03); k.pop(); } }
/** what one sees of a hall from the moon: ribs over the hull where the frames stand, a collar at every knee, and on the roof what an airless house needs */
function rib(k: Works, half: number, high: number, unit: boolean) {
  const p = corners(half, high, -1.7), z = v3(0, 0, 1); for (const s of side) { for (let i = 0; i < 3; i++) { const a = v3(s * p[i][0], i ? p[i][1] : -12, 0), b = v3(s * p[i + 1][0], p[i + 1][1], 0), d = b.clone().sub(a); k.use(PLATE[i]); k.aim(a.clone().add(b).multiplyScalar(0.5), d, z); k.box(1.3, 1.9, d.length() + 0.7, 0.1, 1); k.pop(); } for (let i = 1; i < 4; i++) { k.at(s * p[i][0], p[i][1], -1.35); k.use(DUSK); k.extrude(hexa(1.5, PI / 6), 0, 2.7, 0.1, 0.02); k.pop(); } k.use(ALARM); k.at(s * (p[1][0] + 0.9), p[1][1], 0); k.box(0.5, 0.5, 0.7, 0.14, 1); k.pop(); }
  const x = p[3][0], y = p[3][1]; k.use(PLATE[1]); k.at(0, y, 0); k.box(x * 2, 1.3, 1.9, 0.1, 1); k.pop(); if (!unit) return;
  // radiators, a tank in its cradle, a hatch
  k.use(DUSK); for (let i = 0; i < 7; i++) k.block(-x * 0.55 + i * 1.5, y + 0.3, 7, 0.24, 2.8, 7.5, 0.05); k.block(-x * 0.55 + 4.5, y - 0.2, 7, 11, 0.6, 8.4, 0.08); k.use(BONE[0]); k.at(x * 0.45, y + 2.6, 7); k.cyl(1.9, -4.2, 4.2, 26, 0.4); k.pop(); k.use(DUSK); for (const q of [4.4, 9.6]) k.block(x * 0.45, y - 0.2, q, 4.6, 2, 0.7, 0.1); k.use(STEEL); k.up(x * 0.02, y + 0.2, 8); k.turn([[0, 1.5], [0.7, 1.5], [0.9, 1.2], [0.9, 0.01]], 6, 0.06); k.pop();
}
/** a footbridge from gallery to gallery */
function bridge(k: Works, half: number, high: number) {
  const y = high * 0.5 - 1.3, l = half * 2 - 5; k.gangway(0, y, 0, l, 2.6, 0, DARK); k.truss(v3(-l / 2, y - 1.15, 0), v3(l / 2, y - 1.15, 0), 1.7, 2.1, 0.13, Math.round(l / 2.6), STEEL, DUSK);
  for (const z of side) { stripes(k, -l / 2, l / 2, y - 0.2, z * 1.36, 0.42, 0.08); k.use(WARM); for (let x = -l / 2 + 3; x < l / 2; x += 6) k.block(x, y - 2.25, z * 0.9, 1.6, 0.12, 0.3, 0.03); } k.use(ALARM); for (const x of [-12, 12]) { k.up(x, y + 1.1, 1.3); k.turn([[0, 0.24], [0.1, 0.24], [0.4, 0.2], [0.5, 0.02]], 14, 0.03); k.pop(); }
  // the post over the middle of the road
  k.use(PLATE[1]); k.clad(0, y - 0.1, 0, 5.2, 0.5, 4.6, { ...PAINT.zellen, big: 2.4 }); k.use(GLASS); k.prism(0, y + 0.4, 0, 2.3, 2.3, 6, 0); k.use(DUSK); k.prism(0, y + 2.7, 0, 2.7, 0.5, 6, 0); k.use(CELL); k.block(0, y + 2.55, 0, 2.6, 0.1, 2.2, 0.02); k.use(STEEL); for (const q of hexa(2.38)) k.bar(v3(q[0], y + 0.4, q[1]), v3(q[0], y + 2.8, q[1]), 0.1, 6);
}
/** the front of a hall: a lintel over the whole road, pillars at its edges, teeth of the door that could come down */
function gate(k: Works, half: number, high: number) {
  const y = high * 0.6, X = half + 1, w = X * 2 + 4; k.clad(0, y, 0, w, high - y + 2.4, 4.2, { ...PAINT.zellen, big: 4.2, things: 0.4, sides: '+z-ztop' }); for (const s of side) { k.clad(s * (X + 0.2), -9, 0, 3.6, y + 9.2, 5, { ...PAINT.zellen, big: 3, things: 0.5 }); k.use(DUSK); for (const z of side) k.block(s * (X - 1.3), -9, z * 1.9, 1, y + 9.4, 1, 0.1); }
  k.use(DUSK); const ribs = Math.round(w / 5); for (let i = 0; i <= ribs; i++) k.block(-w / 2 + i * w / ribs, y - 0.2, 0, 0.7, high - y + 2.9, 5, 0.1); stripes(k, -X + 1, X - 1, y - 1, 0, 1, 3.6);
  for (const z of side) { k.board(0, y + 4.4, z * 2.75, 21, rowOf('marke', 0), z > 0 ? 0 : PI, BLACK); k.use(WARM); k.block(0, y + 0.5, z * 2.6, w - 8, 0.2, 0.24, 0.04); k.use(ALARM); for (const s of side) for (let i = 0; i < 3; i++) { k.at(s * (X - 5 - i * 2), y + 1.9, z * 2.5); k.box(0.7, 0.7, 0.5, 0.16, 1); k.pop(); } k.use(WARM); for (const s of side) for (let j = 0; j < 4; j++) { k.at(s * (X + 0.2), 1.6 + j * 4, z * 2.62); k.box(1.9, 0.18, 0.14, 0.03, 1); k.pop(); } }
}

// ---------------------------------------------------------------- put together
type V3 = [number, number, number];
/** how much higher the edge of the road lies on one side than its middle: bends are banked, by up to 6 m from edge to middle */
const edgeUp = (s: Sample, sd: number) => -sd * s.hw * s.bank;
/** a point of the cross-section in the world: `u` metres to the right, `y` above the road */
const spot = (s: Sample, u: number, y: number): V3 => [s.x + s.rx * u, s.y + s.ramp + y, s.z + s.rz * u];

export class MoonHalls extends CourseSet {
  readonly halls: Hall[]; private readonly parts: { m: THREE.Mesh; x: number; z: number; far2: number }[] = [];
  private readonly made = new Map<string, THREE.BufferGeometry>(); private frameNo = 0; private readonly seen = new THREE.Vector3(1e9, 0, 0);
  constructor(o: Input, hull: THREE.Material) {
    super(o, 'Stationshallen'); this.halls = moonHalls(o.td); if (!this.halls.length) return;
    const S = o.td.main.samples, N = S.length, W = (i: number) => S[((i % N) + N) % N], skin = this.keep(hull.clone()); skin.side = THREE.DoubleSide; skin.name = 'Hallenhaut';
    const glass = this.keep(new THREE.MeshPhysicalMaterial({ color: '#0b1216', roughness: 0.05, metalness: 0, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false })); glass.name = 'Hallenglas'; glass.envMapIntensity = 1.2;
    const lamps: THREE.Matrix4[] = [];
    // (glass for two bays, plates for two, the two sides in turn)
    const pane = (n: number, b: number, sd: number) => ((b + (sd > 0 ? 1 : 0) + n) % 4) < 2; const sight = new HallSight(o.td, this.halls, (n, i, sd) => pane(n, Math.floor((i - this.halls[n].from) / BAY), sd)); blinds.now = sight; this.group.userData.sight = sight; this.keep({ dispose: () => { if (blinds.now === sight) blinds.now = null; } });
    this.halls.forEach((h, n) => {
      const open = (b: number, sd: number) => pane(n, b, sd); this.here = n;
      for (let i = h.from, b = 0; i <= h.to; i += BAY, b++) {
        const s = W(i), r = hallOf(s)!, end = i === h.from || i === h.to, heavy = end || b % 5 === 0, size = r.half > 47 ? 1 : 0, Z = SIZES[size], across = this.across(s, r.half / Z.half, r.high / Z.high);
        this.add(`spant${size}${heavy ? `s${n % 4}` : 'l'}`, k => frame(k, Z.half, Z.high, heavy, n), across, s, FAR);
        if (end) this.add(`tor${size}`, k => gate(k, Z.half, Z.high), across, s, 1e5); else if (b % 5 === 3) this.add(`steg${size}`, k => bridge(k, Z.half, Z.high), across, s, FAR);
        if (!end) this.add(`rippe${size}${b % 3 === 1 ? 'g' : ''}`, k => rib(k, Z.half, Z.high, b % 3 === 1), across, s, FAR);
        for (const sd of side) this.add(heavy ? 'fuss_s' : 'fuss_l', k => foot(k, heavy), this.stand(s, sd, r.half - 1.5), s, NEAR);
        if (!end) lamps.push(new THREE.Matrix4().makeBasis(new THREE.Vector3(s.rx, 0, s.rz), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-s.tx, 0, -s.tz)).setPosition(...spot(s, 0, r.high - 4.6)));
        if (i === h.to) break; const q = W(i + BAY / 2), t = W(i + BAY), part = h.parts.find(p => i >= p.from && i < p.to) ?? h.parts[h.parts.length - 1];
        for (const sd of side) for (let c = 0; c < 2; c++) {
          const a = c ? q : s, e = c ? t : q, A = hallOf(a)!, E = hallOf(e)!, v = h2(i * 3 + sd, c + 5) > 0.5, no = h2(i + c, sd + 9), name = part.kind === 'zellen' ? (no < 0.24 ? 'zelle_b' : 'zelle_a') : part.kind === 'erz' ? (v ? 'erz_a' : 'erz_b') : (v ? 'dock_a' : 'dock_b');
          this.add(name, k => (part.kind === 'zellen' ? cells(k, name === 'zelle_b') : part.kind === 'erz' ? works(k, name === 'erz_b') : docks(k, name === 'dock_b')), this.between(a, e, sd, A.half - 0.5, E.half - 0.5, edgeUp(a, sd), edgeUp(e, sd), (0.5 * A.high - (edgeUp(a, sd) + edgeUp(e, sd)) / 2) / WALL), a, NEAR);
          const glas = open(b, sd); this.add(glas ? 'wabenfenster' : 'platten', k => (glas ? glazed(k) : plated(k)), this.slant(a, e, sd), a, glas ? FAR : NEAR);
          const wl = (x: Sample) => (sd > 0 ? x.wallR : x.wallL), hi = (x: Sample) => ((sd > 0 ? x.rockR : x.rockL) ? (sd > 0 ? x.hR : x.hL) : 0), top = Math.min(hi(a), hi(e)); if (top > 1) this.add('schild', shield, this.between(a, e, sd, wl(a) + 0.35, wl(e) + 0.35, edgeUp(a, sd) - 0.3, edgeUp(e, sd) - 0.3, (top + 0.3) / 4), a, NEAR);
        }
      }
      this.glass.length = 0; for (let i = h.from; i < h.to; i += BAY * 6) this.skin(W, i, Math.min(h.to, i + BAY * 6), (j, sd) => open(Math.floor((j - h.from) / BAY), sd), skin);
      if (this.glass.length) { const all = mergeGeometries(this.glass)!; for (const q of this.glass) q.dispose(); const x = new THREE.Mesh(this.keep(all), glass); x.name = 'Hallenfenster'; x.userData.hall = -2 - n; x.receiveShadow = true; this.group.add(x); } // (blended, so each of them is drawn on its own: one for a hall, not two for every 144 m)
    });
    const g = this.keep(new THREE.BoxGeometry(2.2, 0.1, 0.66)), im = new THREE.InstancedMesh(g, this.keep(new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffe2c2').multiplyScalar(0.9) })), lamps.length); // (the race hangs its moving lights on lamps of this name, raceLights.ts)
    lamps.forEach((m, i) => im.setMatrixAt(i, m)); im.name = 'vaultLamp'; im.userData.light = '#ffe2c2'; im.computeBoundingSphere(); this.group.add(im);
  }

  /** the hall the parts just added belong to, and its panes */ private here = 0; private readonly glass: THREE.BufferGeometry[] = [];
  private add(name: string, make: (k: Works) => void, at: THREE.Matrix4, s: Sample, far: number) {
    let g = this.made.get(name); if (!g) { const k = new Works(this.q, dice([...name].reduce((a, c) => a * 31 + c.charCodeAt(0), 7))); make(k); g = this.keep(k.build()); this.made.set(name, g); }
    const m = new THREE.Mesh(g, this.o.skins.solid); m.name = name; m.matrixAutoUpdate = false; m.matrix.copy(at); m.receiveShadow = true; m.castShadow = /^(spant|tor|steg|waben)/.test(name); m.userData.hall = /^rippe/.test(name) ? -1 : /^(tor|waben)/.test(name) ? -2 - this.here : this.here + 1; this.group.add(m); this.parts.push({ m, x: s.x, z: s.z, far2: far * far });
  }
  /** a part that spans the road: x to the right, z back towards the drivers */
  private across(s: Sample, kx: number, ky: number) { return new THREE.Matrix4().makeBasis(new THREE.Vector3(s.rx * kx, 0, s.rz * kx), new THREE.Vector3(0, ky, 0), new THREE.Vector3(-s.tx, 0, -s.tz)).setPosition(s.x, s.y + s.ramp, s.z); }
  /** a part at one sample on one side, `a` metres from the middle of the road, its back to the wall */
  private stand(s: Sample, sd: number, a: number) { return new THREE.Matrix4().makeBasis(new THREE.Vector3(-sd * s.tx, 0, -sd * s.tz), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-sd * s.rx, 0, -sd * s.rz)).setPosition(...spot(s, sd * a, edgeUp(s, sd))); }
  /** a part between two samples on one side: `a` and `e` metres from the middle of the road, its foot `la` and `le` above it, `ky` times as high as it was
   *  made. It rises and falls with the road. */
  private between(s: Sample, t: Sample, sd: number, a: number, e: number, la: number, le: number, ky: number) {
    const A = new THREE.Vector3(...spot(s, sd * a, la)), E = new THREE.Vector3(...spot(t, sd * e, le)), M = A.clone().add(E).multiplyScalar(0.5), X = sd > 0 ? A.clone().sub(E) : E.clone().sub(A); X.multiplyScalar(1.012 / WIDE);
    const n = new THREE.Vector3(-X.z, 0, X.x).negate().normalize(); return new THREE.Matrix4().makeBasis(X, new THREE.Vector3(0, ky, 0), this.inward(n, s, sd)).setPosition(M);
  }
  private inward(n: THREE.Vector3, s: Sample, sd: number) { return n.x * -sd * s.rx + n.z * -sd * s.rz < 0 ? n.negate() : n; }
  private slant(s: Sample, t: Sample, sd: number) {
    const p = (q: Sample, i: number) => { const r = hallOf(q)!; return new THREE.Vector3(...spot(q, sd * (PROFILE[i][0] * r.half - 0.4), PROFILE[i][1] * r.high - (i > 1 ? 0.3 : 0))); }, A = p(s, 1), E = p(t, 1), M = A.clone().add(E).multiplyScalar(0.5), up = p(s, 2).add(p(t, 2)).multiplyScalar(0.5).sub(M), X = (sd > 0 ? A.clone().sub(E) : E.clone().sub(A)).multiplyScalar(1.012 / WIDE);
    return new THREE.Matrix4().makeBasis(X, up.clone().multiplyScalar(1 / SLANT), X.clone().cross(up).normalize()).setPosition(M);
  }

  /** what closes a hall behind its parts, 144 m at a time: walls, plated slants, roof and outer foot in the hull of the station, panes, the floor beside the road */
  private skin(W: (i: number) => Sample, from: number, to: number, glazedAt: (i: number, sd: number) => boolean, hull: THREE.Material) {
    // (the picture of the hull has a row of lamps every 14 m. In a tube they light the way, in a hall with lamps of its own they made stripes of gold on
    //  every wall: here a band is cut into strips of at most 11 m, each of which takes the plates without the lamps)
    const sheet = (edge: (s: Sample) => { p: V3; v: number }[], skip?: (i: number) => boolean) => {
      const first = edge(W(from)), cuts = first.slice(1).map((q, k) => Math.max(1, Math.ceil(Math.hypot(q.p[0] - first[k].p[0], q.p[1] - first[k].p[1], q.p[2] - first[k].p[2]) / 11)));
      const rows = (s: Sample) => { const e = edge(s), out: { p: V3; v: number }[] = []; for (let k = 0; k + 1 < e.length; k++) { const a = e[k].p, b = e[k + 1].p, n = cuts[k], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / n; for (let j = 0; j < n; j++) for (const t of [j, j + 1]) out.push({ p: [a[0] + (b[0] - a[0]) * t / n, a[1] + (b[1] - a[1]) * t / n, a[2] + (b[2] - a[2]) * t / n], v: 0.015 + (t === j ? 0 : Math.min(0.8, l / TILE)) }); } return out; };
      const pos: number[] = [], uv: number[] = [], ind: number[] = []; let n = 0, last = -1;
      for (let i = from; ; i = Math.min(to, i + 2)) { const s = W(i), r = rows(s), base = pos.length / 3; for (const q of r) { pos.push(...q.p); uv.push(s.s / TILE, q.v); } if (last >= 0 && !skip?.(i - 1)) for (let k = 0; k + 1 < r.length; k += 2) { const a = last + k, b = base + k; ind.push(a, b, a + 1, a + 1, b, b + 1); } last = base; n++; if (i === to) break; }
      void n; if (!ind.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ind); g.computeVertexNormals(); return g;
    };
    const put = (g: THREE.BufferGeometry | null, m: THREE.Material, name: string, shade = true) => { if (!g) return; const x = new THREE.Mesh(this.keep(g), m); x.name = name; x.receiveShadow = true; x.castShadow = shade; x.userData.hall = name === 'Hallenboden' ? this.here + 1 : -2 - this.here; this.group.add(x); };
    /** corner `i` on side `sd`, `o` metres outside, and how far it is from the middle of the roof along the skin */
    const at = (s: Sample, sd: number, i: number, o = 0.9) => { const r = hallOf(s)!, u = PROFILE[i][0] * r.half + (i < 3 ? o : o * 0.5), y = PROFILE[i][1] * r.high + (i > 1 ? o : 0), d = PROFILE[3][0] * r.half, len = [d + 14 + 14 + 17, d + 28, d + 14, d]; return { p: spot(s, sd * u, y), v: sd * len[i] }; };
    put(sheet(s => [at(s, -1, 3), { p: spot(s, 0, hallOf(s)!.high + 1.7), v: 0 }, at(s, 1, 3)]), hull, 'Hallendach');
    for (const sd of side) {
      put(sheet(s => [at(s, sd, 3), at(s, sd, 2)]), hull, 'Hallenschräge'); put(sheet(s => [at(s, sd, 2), at(s, sd, 1)], i => glazedAt(i, sd)), hull, 'Hallenschräge'); const panes = sheet(s => [at(s, sd, 2, 0.1), at(s, sd, 1, 0.1)], i => !glazedAt(i, sd)); if (panes) this.glass.push(panes);
      // the outer wall goes down into the ground, however far that lies below the deck
      put(sheet(s => { const a = at(s, sd, 1), r = hallOf(s)!, b = spot(s, sd * (r.half + 0.9), 0), low = Math.min(b[1] - 2.5, this.o.heightAt(b[0], b[2]) - 2.5); return [a, { p: [b[0], b[1], b[2]], v: a.v + sd * 17 }, { p: [b[0] + s.rx * sd * 1.5, low, b[2] + s.rz * sd * 1.5], v: a.v + sd * (17 + b[1] - low) }]; }), hull, 'Hallenwand');
      // floor from the edge of the road to the wall: level with a deck, a step below dust
      put(sheet(s => { const r = hallOf(s)!, y = edgeUp(s, sd), d = s.surf === 21 ? -1.3 : -0.22; return [{ p: spot(s, sd * (s.hw - 0.2), y + d), v: 0 }, { p: spot(s, sd * (r.half + 0.9), y + d), v: sd * 7 }]; }), hull, 'Hallenboden');
    }
  }

  /** 3000 parts: what is behind three frames of the station needs no look at every picture */
  update(t: number, eye?: THREE.Vector3, pods?: { pos: THREE.Vector3; dead: number }[]) { super.update(t, eye, pods); if (!eye) return; const n = this.parts.length, cut = this.seen.distanceToSquared(eye) > 60 ** 2, step = cut ? 1 : 6; this.seen.copy(eye); /* (another camera, a respawn: all of them at once) */ for (let i = this.frameNo++ % step; i < n; i += step) { const p = this.parts[i], d = (p.x - eye.x) ** 2 + (p.z - eye.z) ** 2; p.m.visible = d < p.far2; } }
}
