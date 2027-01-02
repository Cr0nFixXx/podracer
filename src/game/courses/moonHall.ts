// ===== The halls of the station (issue #60, 2027-01-01) =====
// Three quarters of a lap now lie inside. The station is no tunnel and no friendly place: narrow necks open into shafts whose ranks of cells vanish in the
// dark, one wall near, the other far behind pillars and hanging cages. Light is pale, and it stands in islands.
// Everything is half a honeycomb: the cross-section, the cells, the windows of the slants, the doors of the docks.
// A hall is made of few parts that repeat: a frame every 24 m, walls of 12 m between two frames, slants of glass or plates above them, a level roof with a
// truss full of lamps, a footbridge now and then, a gate at either end. Behind the parts runs a closed skin that follows the bend of the road exactly.
// All of it is our own design; where a hall stands and how large it is says moonPlan.ts.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { type P2, stuff, v3 } from '../buildings/kit';
import { ALARM, type Clad, DARK, GO, IRON, RUBBER, STEEL, Works } from '../buildings/parts';
import { dice } from '../buildings';
import { rowOf } from '../buildings/signs';
import type { Sample } from '../trackBuilder';
import { blinds } from '../render/blinds';
import { AISLE, BARS, BAY, type Hall, type HallKind, type HallRoom, GATE, gapAt, hallOf, moonAisles, moonHalls, OPEN, profileOf, RANK, tunnelHalf, wallAt } from './moonPlan';
import { TUNNEL_DECK } from '../physics';
import { TUN_ARC } from '../tunnelShell';
import { HallSight } from './moonSight';
import { coldPlates, lampLit } from './moonSkin';
import { CourseSet, h2, type Input } from './shared';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const PI = Math.PI, side = [-1, 1];
/** measures the parts are made for; in the world they are stretched to the hall they stand in */
const WALL = 16.5, WIDE = 12, SLANT = 13.5;
/** the nearest size frames, ribs and bridges are made in: whoever needs another stretches one of these by a few per cent */
const sizeOf = (r: HallRoom) => ({ half: 12 * Math.max(3, Math.round(r.half / 12)), high: 12 * Math.max(3, Math.round(r.high / 12)), up: r.up > 0.74 ? 0.82 : r.up > 0.6 ? 0.66 : 0.5 });
/** one repeat of the hull texture, metres (see moonTube.ts) */
const TILE = 14;
/** how far off a part is still drawn (m): walls, frames */
const NEAR = 720, FAR = 1700;

const PLATE = [stuff(0x63676d, 0.54, 0), stuff(0x585c62, 0.56, 0), stuff(0x4e5258, 0.58, 0)], DUSK = stuff(0x3c4047, 0.6, 1), AMBER = stuff(0x9c7722, 0.55, 0), BLACK = stuff(0x1d1e21, 0.7, 0), GLASS = stuff(0x12161b, 0.06, 3);
const RUSTY = [stuff(0x4b4946, 0.62, 0), stuff(0x413f3d, 0.64, 0), stuff(0x524d48, 0.62, 0)], ORE = stuff(0x4a4540, 0.92, 2), LUMP = [stuff(0x57514b, 0.9, 2), stuff(0x45403b, 0.92, 2), stuff(0x6e5a44, 0.86, 2)], BELT = stuff(0x8a6238, 0.58, 0);
const BONE = [stuff(0x706e66, 0.5, 0), stuff(0x64625b, 0.52, 0), stuff(0x585650, 0.55, 0)], PETROL = stuff(0x2f5a60, 0.5, 0), CRATE = [BONE[0], PETROL, stuff(0x54585f, 0.55, 0), stuff(0x7d5b3a, 0.58, 0), BONE[2], stuff(0x6d7178, 0.55, 0)];
const CELL = stuff(0xb99c78, 0.5, 4, 0), DIM = stuff(0x4a4438, 0.5, 4, 0), /** the lamps of this place: pale, a little green, and few */ PALE = stuff(0xa4b8b6, 0.5, 4, 0);
const GRIM = [stuff(0x44484e, 0.58, 0), stuff(0x3a3e44, 0.6, 0), stuff(0x4d5056, 0.56, 0)];
const PAINT: Record<HallKind, Clad> = { zellen: { tints: PLATE, big: 3.2, things: 0.3, field: 8 }, erz: { tints: RUSTY, big: 3.8, things: 0.34, field: 9 }, hangar: { tints: BONE, big: 4, things: 0.26, field: 9 } };

const hexa = (r: number, turn = 0): P2[] => Array.from({ length: 6 }, (_, i) => [Math.cos(turn + i * PI / 3) * r, Math.sin(turn + i * PI / 3) * r]);
/** a ring of six beams in the plane of the wall, its opening towards +z */
function comb(k: Works, x: number, y: number, z: number, r: number, w: number, deep: number) { k.at(x, y, z); const p = hexa(r); for (let i = 0; i < 6; i++) { const [a, b] = p[i], [c, d] = p[(i + 1) % 6], m = Math.hypot(c - a, d - b); k.at((a + c) / 2, (b + d) / 2, 0, 0, 0, Math.atan2(d - b, c - a)); k.box(m + w * 0.55, w, deep, 0.05, 1); k.pop(); } k.pop(); }
/** black and amber blocks along x */
function stripes(k: Works, x0: number, x1: number, y: number, z: number, h: number, d: number) { const n = Math.max(2, Math.round((x1 - x0) / 0.8)), w = (x1 - x0) / n; for (let i = 0; i < n; i++) { k.use(i % 2 ? AMBER : BLACK); k.at(x0 + (i + 0.5) * w, y + h / 2, z); k.box(w - 0.02, h, d, 0.03, 1); k.pop(); } }

// ---------------------------------------------------------------- walls: x along the wall, y up, +z into the hall
/** three tiers of cells behind galleries. `b`: the middle one is the lift with the post of the guard */
function cells(k: Works, b: boolean, dead = false) {
  k.use(DUSK); k.block(0, 0, -0.35, WIDE + 0.1, WALL, 0.7, 0.04); k.clad(0, 0, 0.95, WIDE, 2.45, 1.9, { ...PAINT.zellen, sides: '+z', things: 0.55 }); stripes(k, -WIDE / 2, WIDE / 2, 2.45, 1.75, 0.24, 0.36);
  for (let t = 0; t < 3; t++) {
    const y0 = 2.72 + t * 4.6; k.gangway(0, y0, 1.1, WIDE, 1.5, 0, DARK);
    for (const x of [-4, 0, 4]) {
      if (b && x === 0) continue; const y = y0 + 2.28, d = k.dice(); k.use(k.batch(PLATE, x + 20, y, 6)); comb(k, x, y, 0.16, 1.86, 0.4, 0.62);
      k.use(d < 0.1 ? AMBER : DUSK); k.at(x, y, 0.02); k.extrude(hexa(1.66), 0, 0.12, 0.03, 0); k.pop(); k.use(STEEL); for (const q of [-0.9, 0.9]) { k.at(x + q * 1.15, y - 0.35, 0.2); k.box(0.24, 0.5, 0.2, 0.04, 1); k.pop(); }
      // a light behind the bars in every other cell, here and there a dead one; the lock says open or shut
      k.use(d < (dead ? 0.07 : 0.24) ? CELL : d < (dead ? 0.2 : 0.5) ? DIM : GLASS); k.at(x, y + 0.42, 0.13); k.extrude(hexa(0.78), 0, 0.05, 0.01, 0); k.pop(); k.use(BLACK); if (k.fine) for (const q of [-0.4, -0.13, 0.13, 0.4]) k.bar(v3(x + q, y - 0.3, 0.26), v3(x + q, y + 1.14, 0.26), 0.035, 5);
      k.use(d > 0.93 ? GO : ALARM); k.at(x + 1.95, y0 + 1.5, 0.28); k.box(0.16, 0.3, 0.12, 0.03, 1); k.pop();
    }
    for (const x of [-2, 2, 6]) { k.use(DUSK); k.block(x, y0, 0.14, 0.42, 4.5, 0.5, 0.05); }
  }
  if (b) {
    k.use(GLASS); k.prism(0, 2.6, 1.5, 1.62, WALL - 3.4, 6, 0); k.use(STEEL); for (const p of hexa(1.68)) k.bar(v3(p[0], 2.6, 1.5 + p[1]), v3(p[0], WALL - 0.8, 1.5 + p[1]), 0.11, 7); for (let y = 3; y < WALL - 1; y += 2.3) { k.up(0, y, 1.5); k.turn([[-0.1, 1.5], [-0.1, 1.82], [0.1, 1.82], [0.1, 1.5]], 6, 0.02); k.pop(); }
    k.use(PALE); k.block(0, 7.5, 1.5, 1.7, 0.1, 1.5, 0.02); k.block(0, 9.6, 1.5, 1.7, 0.1, 1.5, 0.02); k.use(PLATE[1]); k.clad(0, 7.2, 1.5, 3.3, 0.5, 3.3, { ...PAINT.zellen, big: 2 });
  } else k.line([v3(-5.5, 2.7, 0.5), v3(-5.5, WALL - 1.6, 0.5)], 0.12, STEEL, 0.4);
  k.clad(0, WALL - 1.25, 0.8, WIDE, 1.2, 1.5, { ...PAINT.zellen, sides: '+z', big: 2.4 }); if (b && !dead) { k.use(PALE); k.block(0, WALL - 1.42, 1.2, 3.4, 0.13, 0.24, 0.03); }
}
/** the wall of the works and the docks above the first rank: bare plates, ducts, a gallery nobody walks any more */
function above(k: Works, b: boolean) {
  k.clad(0, 0, -0.25, WIDE + 0.1, WALL, 0.6, { tints: GRIM, big: 4.6, things: 0.22, field: 9, sides: '+z' }); k.use(IRON); for (const x of [-4.2, 2.2]) k.block(x, 0, 0.35, 0.8, WALL, 0.8, 0.06); k.line([v3(-6, 4.2, 0.9), v3(6, 4.2, 0.9)], 0.62, IRON, 0.8); k.line([v3(-6, 12.4, 0.7), v3(6, 12.4, 0.7)], 0.24, BELT, 0.4);
  if (b) { k.gangway(0, 7.6, 1.2, WIDE, 1.5, 0, DARK); k.use(PALE); k.block(-1, 10.2, 0.5, 1.7, 0.14, 0.4, 0.03); k.ladder(4.6, 7.6, 0.9, WALL - 7.6, 0, STEEL); }
}
/** a pillar between the road and the far wall, six-sided like everything here; drawn 33 m high and stretched to the roof */
function pillar(k: Works) {
  k.use(GRIM[0]); k.prism(0, -4, 0, 2.5, 37, 6, 0); k.use(DUSK); for (const y of [0, 10.6, 21.2, 31.4]) k.prism(0, y, 0, 3.05, 1.3, 6, 0); k.use(IRON); for (const a of [0.5, 2.6, 4.7]) k.line([v3(Math.cos(a) * 2.75, 1, Math.sin(a) * 2.75), v3(Math.cos(a) * 2.75, 32, Math.sin(a) * 2.75)], 0.3, IRON, 0.8);
  stripes(k, -1.4, 1.4, 1.5, 2.32, 0.5, 0.12); stripes(k, -1.4, 1.4, 1.5, -2.32, 0.5, 0.12); k.use(ALARM); k.block(0, 7.2, 2.5, 0.42, 0.6, 0.36, 0.08); k.use(PALE); k.block(0, 4.4, 2.42, 0.2, 2.2, 0.14, 0.03);
}
/** cells for those the walls have no room for: three in a bunch on one cable, `drop` metres under the roof */
function cage(k: Works, drop: number) {
  for (const [x, z, y] of [[-3.1, 0, 0], [2.9, 2.2, -2.6], [1.6, -3.3, -5]] as const) {
    k.use(DUSK); k.prism(x, y, z, 2.7, 0.5, 6, 0); k.prism(x, y + 6.6, z, 2.7, 0.7, 6, 0); k.use(GRIM[1]); k.prism(x, y + 7.3, z, 1.5, 0.9, 6, 0); k.use(IRON); for (const [u, v] of hexa(2.45)) k.bar(v3(x + u, y + 0.4, z + v), v3(x + u, y + 6.7, z + v), 0.15, 6);
    if (k.fine) for (const [u, v] of hexa(2.1, PI / 6)) { k.bar(v3(x + u, y + 0.4, z + v), v3(x + u, y + 6.7, z + v), 0.055, 5); } k.use(y < -4 ? CELL : DIM); k.block(x, y + 6.3, z, 1, 0.14, 1, 0.03); k.bar(v3(x, y + 8, z), v3(0, 11.5, 0), 0.09, 6);
  }
  k.use(STEEL); k.prism(0, 11.2, 0, 0.7, 0.9, 6, 0); k.bar(v3(0, 12, 0), v3(0, 12 + drop, 0), 0.13, 6);
}
/** a beam with lamps across a room whose roof is too far up to light the road */
function lightBeam(k: Works, half: number) {
  const l = half * 2 - 3, y = 25; k.truss(v3(-l / 2, y, 0), v3(l / 2, y, 0), 2.3, 2, 0.16, Math.round(l / 3.4), STEEL, DUSK); const n = Math.round(l / 9); for (let i = 0; i < n; i++) { const x = -l / 2 + (i + 0.5) * l / n; k.use(DUSK); k.at(x, y - 1.5, 0); k.box(3, 0.4, 1.2, 0.08, 1); k.pop(); k.use(PALE); k.at(x, y - 1.74, 0); k.box(2.6, 0.1, 0.8, 0.02, 1); k.pop(); }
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
  k.use(PALE); for (const x of [-4, 4]) k.block(x, 11.4, 0.5, 1.9, 0.16, 0.5, 0.03); k.use(ALARM); k.block(0, WALL - 1.2, 0.5, 0.34, 0.5, 0.34, 0.08);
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
  k.use(PALE); k.block(b ? -3 : 3, WALL - 0.7, 0.7, 2.6, 0.16, 0.5, 0.03);
}
/** armour along the edge of the road where the border of the course is solid up to 3 to 5 m: seen from the road (+z) a leaning shield on posts */
function shield(k: Works) {
  for (let i = 0; i < 4; i++) { const x = -4.5 + i * 3; k.at(x, 1.95, 0, -0.1, 0, 0); k.use(k.batch(RUSTY, x + 9, 1, 5)); k.plate(2.86, 3.7, 0.24, 0.06); k.use(IRON); k.at(0, 0.9, 0.18); k.box(2.5, 0.28, 0.16, 0.04, 1); k.pop(); k.at(0, -0.7, 0.18); k.box(2.5, 0.28, 0.16, 0.04, 1); k.pop(); k.pop(); k.use(DUSK); k.block(x + 1.5, 0, -0.45, 0.42, 4, 0.8, 0.06); }
  k.use(DUSK); k.block(0, -3, -0.3, WIDE, 3.2, 0.5, 0.05); stripes(k, -6, 6, 3.72, -0.12, 0.24, 0.3); k.use(PALE); for (const x of [-3, 3]) k.block(x, 3.42, 0.2, 1.5, 0.12, 0.14, 0.03);
}

// ---------------------------------------------------------------- slants: y from the wall up to the roof, +z into the hall
function glazed(k: Works) {
  k.use(DUSK); for (const x of side) k.block(x * (WIDE / 2 - 0.2), 0, 0, 0.4, SLANT, 0.8, 0.05); for (const y of [0.3, SLANT - 0.3]) { k.at(0, y, 0); k.box(WIDE, 0.6, 0.9, 0.05, 1); k.pop(); }
  // the window is a comb of its own: every edge once
  const r = 2.1, seen = new Set<string>(); k.use(STEEL); for (let c = -3; c <= 3; c++) for (let w = -1; w <= 5; w++) { const cx = c * r * 1.5, cy = (w + (c & 1 ? 0.5 : 0)) * r * 1.732 + 0.5, p = hexa(r); for (let i = 0; i < 6; i++) { const a: P2 = [cx + p[i][0], cy + p[i][1]], b: P2 = [cx + p[(i + 1) % 6][0], cy + p[(i + 1) % 6][1]], m: P2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], key = `${m[0].toFixed(1)}/${m[1].toFixed(1)}`; if (seen.has(key) || Math.abs(m[0]) > WIDE / 2 - 0.3 || m[1] < 0.6 || m[1] > SLANT - 0.6) continue; seen.add(key); k.at(m[0], m[1], 0, 0, 0, Math.atan2(b[1] - a[1], b[0] - a[0])); k.box(r + 0.1, 0.17, 0.5, 0.04, 1); k.pop(); } }
}
function plated(k: Works) {
  k.clad(0, 0, -0.1, WIDE, SLANT, 0.5, { ...PAINT.zellen, big: 4.4, sides: '+z', things: 0.24 }); k.use(DUSK); for (const y of [3.4, 10.2]) { k.at(0, y, 0.35); k.box(WIDE, 0.34, 0.5, 0.05, 1); k.pop(); } k.line([v3(-6, 6.4, 0.9), v3(6, 6.4, 0.9)], 0.55, STEEL, 0.9); k.line([v3(-6, 8.2, 0.55), v3(6, 8.2, 0.55)], 0.17, BELT, 0.3);
}

// ---------------------------------------------------------------- across the road: x to the right, y up, +z towards the drivers who come
/** the corners of the cross-section for a hall of this size, moved inwards by `d` */
const corners = (half: number, high: number, d = 0, up = 0.5): P2[] => profileOf(up).map(([u, v], i) => [u * half - (i < 3 ? d : d * 0.4), v * high - (i > 1 ? d * 0.7 : 0)]);
const BOLT = hexa(0.1), DISC: P2[] = Array.from({ length: 12 }, (_, i) => [Math.cos(i * PI / 6), Math.sin(i * PI / 6)]);
function frame(k: Works, half: number, high: number, up: number, heavy: boolean, no: number) {
  const along = heavy ? 2.5 : 1.5, deep = heavy ? 1.7 : 1.1, p = corners(half, high, deep * 0.5 - 0.2, up), z = v3(0, 0, 1);
  for (const s of side) {
    for (let i = 0; i < 3; i++) {
      const a = v3(s * p[i][0], i ? p[i][1] : -9, 0), b = v3(s * p[i + 1][0], p[i + 1][1], 0), d = b.clone().sub(a), l = d.length(), m = a.clone().add(b).multiplyScalar(0.5), n = v3(-s * d.y * s, s * d.x * s, 0).normalize(); if (n.x * s > 0) n.negate();
      const bar = (o: number, q: number, w: number, h: number, long: number) => { k.aim(m.clone().addScaledVector(n, o).addScaledVector(z, q), d, z); k.box(w, h, long, 0.06, 1); k.pop(); };
      k.use(PLATE[(i + no) % 3]); bar(0, 0, deep, along * 0.62, l + 0.5); k.use(DUSK); bar(deep / 2, 0, 0.2, along, l + 0.4); bar(-deep / 2, 0, 0.2, along, l + 0.4); if (heavy && i === 0) { k.use(PALE); for (const q of side) bar(deep / 2 - 0.3, q * along * 0.47, 0.13, 0.1, Math.min(16, l * 0.5)); }
      if (k.fine) { k.use(STEEL); const c = Math.round(l / (heavy ? 1.6 : 2.2)); for (let j = 0; j <= c; j++) for (const q of side) { k.aim(a.clone().addScaledVector(d, j / c).addScaledVector(n, deep / 2 + 0.12).addScaledVector(z, q * along * 0.36), n, z); if (heavy) k.extrude(BOLT, -0.06, 0.06, 0, 0); else k.box(0.17, 0.17, 0.12, 0.03, 1); k.pop(); } } // (turned on a lathe each of them had 208 triangles, four fifths of the whole frame)
    }
    // knees of six sides, a foot in hazard blocks
    for (let i = 1; i < 4; i++) { k.at(s * p[i][0], p[i][1], -along * 0.56); k.use(DUSK); k.extrude(hexa(heavy ? 1.75 : 1.25, PI / 6), 0, along * 1.12, 0.08, 0); k.pop(); for (const q of side) { k.at(s * p[i][0], p[i][1], q * along * 0.6); k.use(STEEL); k.extrude(DISC.map(([u, v]): P2 => [u * (heavy ? 0.7 : 0.45), v * (heavy ? 0.7 : 0.45)]), -0.08, 0.08, 0.03, 0); k.pop(); } }
  }
  // the truss under the roof, its lamps over the lanes
  const x = p[3][0] - 0.4, y = high - (heavy ? 2.5 : 2), n = Math.round(x * 2 / 3.4); k.truss(v3(-x, y, 0), v3(x, y, 0), heavy ? 2.5 : 1.9, along * 0.72, heavy ? 0.17 : 0.13, n, STEEL, DUSK);
  const lamps = Math.round(x / 4.4) * 2; for (let i = 0; i < lamps; i++) { const u = -x + (i + 0.5) * 2 * x / lamps, v = y - (heavy ? 1.7 : 1.35); k.use(DUSK); k.at(u, v, 0); k.box(2.6, 0.34, 1, 0.08, 1); k.pop(); k.use(heavy && i % 2 ? PALE : GLASS); k.at(u, v - 0.2, 0); k.box(2.2, 0.09, 0.66, 0.02, 1); k.pop(); }
  if (heavy) { k.board(0, y - 3.2, 0.3, 10, rowOf('marke', no), 0, BLACK); for (const s of side) k.bar(v3(s * 4, y - 2.4, 0.2), v3(s * 4, y - 1.2, 0.2), 0.09, 6); k.use(ALARM); for (const s of side) { k.up(s * 7.4, y - 2, 0); k.turn([[-0.3, 0.02], [-0.24, 0.3], [0.1, 0.34], [0.14, 0.02]], 14, 0.04); k.pop(); } }
}
/** the foot of a frame, hazard blocks towards the road: stands on the floor of its own side, which lies metres higher or lower where the road is banked */
function foot(k: Works, heavy: boolean) { const d = heavy ? 3.2 : 2.6, w = heavy ? 3.6 : 2.6; k.use(DUSK); k.block(0, -3, 0.5, w, 5.6, d, 0.14); for (let j = 0; j < 7; j++) { k.use(j % 2 ? AMBER : BLACK); k.at(0, 0.2 + j * 0.34, 0.5 + d / 2 + 0.05); k.box(w - 0.6, 0.33, 0.12, 0.02, 1); k.pop(); } k.use(STEEL); for (const x of side) { k.at(x * (w / 2 - 0.35), 2.68, 0.5); k.cyl(0.2, -0.3, 0.3, 8, 0.03); k.pop(); } }
/** what one sees of a hall from the moon: ribs over the hull where the frames stand, a collar at every knee, and on the roof what an airless house needs */
function rib(k: Works, half: number, high: number, up: number, unit: boolean) {
  const p = corners(half, high, -1.7, up), z = v3(0, 0, 1); for (const s of side) { for (let i = 0; i < 3; i++) { const a = v3(s * p[i][0], i ? p[i][1] : -12, 0), b = v3(s * p[i + 1][0], p[i + 1][1], 0), d = b.clone().sub(a); k.use(PLATE[i]); k.aim(a.clone().add(b).multiplyScalar(0.5), d, z); k.box(1.3, 1.9, d.length() + 0.7, 0.1, 1); k.pop(); } for (let i = 1; i < 4; i++) { k.at(s * p[i][0], p[i][1], -1.35); k.use(DUSK); k.extrude(hexa(1.5, PI / 6), 0, 2.7, 0.1, 0.02); k.pop(); } k.use(ALARM); k.at(s * (p[1][0] + 0.9), p[1][1], 0); k.box(0.5, 0.5, 0.7, 0.14, 1); k.pop(); }
  const x = p[3][0], y = p[3][1]; k.use(PLATE[1]); k.at(0, y, 0); k.box(x * 2, 1.3, 1.9, 0.1, 1); k.pop(); if (!unit) return;
  // radiators, a tank in its cradle, a hatch
  k.use(DUSK); for (let i = 0; i < 7; i++) k.block(-x * 0.55 + i * 1.5, y + 0.3, 7, 0.24, 2.8, 7.5, 0.05); k.block(-x * 0.55 + 4.5, y - 0.2, 7, 11, 0.6, 8.4, 0.08); k.use(BONE[0]); k.at(x * 0.45, y + 2.6, 7); k.cyl(1.9, -4.2, 4.2, 26, 0.4); k.pop(); k.use(DUSK); for (const q of [4.4, 9.6]) k.block(x * 0.45, y - 0.2, q, 4.6, 2, 0.7, 0.1); k.use(STEEL); k.up(x * 0.02, y + 0.2, 8); k.turn([[0, 1.5], [0.7, 1.5], [0.9, 1.2], [0.9, 0.01]], 6, 0.06); k.pop();
}
/** a footbridge from gallery to gallery */
function bridge(k: Works, half: number, y: number) {
  const l = half * 2 - 5; k.gangway(0, y, 0, l, 2.6, 0, DARK); k.truss(v3(-l / 2, y - 1.15, 0), v3(l / 2, y - 1.15, 0), 1.7, 2.1, 0.13, Math.round(l / 2.6), STEEL, DUSK);
  for (const z of side) { stripes(k, -l / 2, l / 2, y - 0.2, z * 1.36, 0.42, 0.08); k.use(PALE); for (let x = -l / 2 + 3; x < l / 2; x += 6) k.block(x, y - 2.25, z * 0.9, 1.6, 0.12, 0.3, 0.03); } k.use(ALARM); for (const x of [-12, 12]) { k.up(x, y + 1.1, 1.3); k.turn([[0, 0.24], [0.1, 0.24], [0.4, 0.2], [0.5, 0.02]], 14, 0.03); k.pop(); }
  // the post over the middle of the road
  k.use(PLATE[1]); k.clad(0, y - 0.1, 0, 5.2, 0.5, 4.6, { ...PAINT.zellen, big: 2.4 }); k.use(GLASS); k.prism(0, y + 0.4, 0, 2.3, 2.3, 6, 0); k.use(DUSK); k.prism(0, y + 2.7, 0, 2.7, 0.5, 6, 0); k.use(CELL); k.block(0, y + 2.55, 0, 2.6, 0.1, 2.2, 0.02); k.use(STEEL); for (const q of hexa(2.38)) k.bar(v3(q[0], y + 0.4, q[1]), v3(q[0], y + 2.8, q[1]), 0.1, 6);
}
/** the front of a hall: a lintel over the whole road, pillars at its edges, teeth of the door that could come down */
function gate(k: Works, half: number, high: number) {
  const y = high * 0.6, X = half + 1, w = X * 2 + 4; k.clad(0, y, 0, w, high - y + 2.4, 4.2, { ...PAINT.zellen, big: 4.2, things: 0.4, sides: '+z-ztop' }); for (const s of side) { k.clad(s * (X + 0.2), -9, 0, 3.6, y + 9.2, 5, { ...PAINT.zellen, big: 3, things: 0.5 }); k.use(DUSK); for (const z of side) k.block(s * (X - 1.3), -9, z * 1.9, 1, y + 9.4, 1, 0.1); }
  k.use(DUSK); const ribs = Math.round(w / 5); for (let i = 0; i <= ribs; i++) k.block(-w / 2 + i * w / ribs, y - 0.2, 0, 0.7, high - y + 2.9, 5, 0.1); stripes(k, -X + 1, X - 1, y - 1, 0, 1, 3.6);
  for (const z of side) { k.board(0, y + 4.4, z * 2.75, 21, rowOf('marke', 0), z > 0 ? 0 : PI, BLACK); k.use(PALE); k.block(0, y + 0.5, z * 2.6, w - 8, 0.2, 0.24, 0.04); k.use(ALARM); for (const s of side) for (let i = 0; i < 3; i++) { k.at(s * (X - 5 - i * 2), y + 1.9, z * 2.5); k.box(0.7, 0.7, 0.5, 0.16, 1); k.pop(); } k.use(PALE); for (const s of side) for (let j = 0; j < 4; j++) { k.at(s * (X + 0.2), 1.6 + j * 4, z * 2.62); k.box(1.9, 0.18, 0.14, 0.03, 1); k.pop(); } }
}

// ---------------------------------------------------------------- the side aisles of the old tunnels
/** measures the bars are made for: half width and height of the tunnel, length of an opening */
const TUN = { half: 36, high: 25.5, long: OPEN * 2 };
/** how far the wall of a tunnel stands in from its foot, `v` = part of the height */
const bow = (v: number) => TUN.half * (1 - Math.cbrt(Math.max(0, 1 - v ** 3))), upAt = (v: number) => 1.5 + TUN.high * v;
/** what stands where the plates of the wall were: a sill, a lintel, upright bars bent like the wall, rails across them. Foot of the wall at z = 0, +z towards the road */
function bars(k: Works) {
  const v0 = TUN_ARC[BARS[0]][1], v1 = TUN_ARC[BARS[1]][1], L = TUN.long / 2, p = (x: number, t: number) => { const v = v0 + (v1 - v0) * t; return v3(x, t < 0.06 ? upAt(v0) * (t / 0.06) - 1.2 * (1 - t / 0.06) : upAt(v), bow(v) - 0.15); };
  k.use(DUSK); k.block(0, -2.4, -0.2, TUN.long, 2.5, 1.2, 0.1); k.beam(p(-L, 1), p(L, 1), 1.3, 1.1); stripes(k, -L, L, 0.1, 0.35, 0.34, 0.14);
  const n = 9, rows = k.fine ? 7 : 4; for (let i = 0; i <= n; i++) { const x = -L + 0.4 + (TUN.long - 0.8) * i / n, thick = i % 3 === 0; k.use(thick ? GRIM[0] : IRON); k.tube(Array.from({ length: rows + 1 }, (_, j) => p(x, j / rows)), thick ? 0.3 : 0.13, thick ? 8 : 6, { cap: false }); }
  k.use(IRON); for (const t of [0.24, 0.44, 0.64, 0.84]) k.beam(p(-L, t), p(L, t), 0.26, 0.5); k.use(ALARM); for (const x of [-L + 3.3, L - 3.3]) { const q = p(x, 0.24); k.block(x, q.y + 0.2, q.z + 0.35, 0.4, 0.5, 0.3, 0.08); }
  k.use(PALE); const q = p(0, 0.97); k.block(0, q.y - 1.1, q.z + 0.2, 5, 0.16, 0.3, 0.03);
}
/** a buttress against the outer wall of a block, seen from the moon only */
function buttress(k: Works) { k.use(GRIM[1]); k.block(0, -30, 0.9, 2.6, 48, 1.8, 0.12); k.use(DUSK); k.block(0, 15, 0.7, 3.4, 2, 2.4, 0.14); k.use(IRON); k.line([v3(1.9, -28, 0.5), v3(1.9, 15, 0.5)], 0.34, IRON, 0.8); }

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
    const S = o.td.main.samples, N = S.length, W = (i: number) => S[((i % N) + N) % N], skin = this.keep(coldPlates(hull, 'Hallenhaut', 0.55, 0)); skin.side = THREE.DoubleSide;
    const glass = this.keep(new THREE.MeshPhysicalMaterial({ color: '#0b1216', roughness: 0.05, metalness: 0, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false })); glass.name = 'Hallenglas'; glass.envMapIntensity = 1.2;
    const lamps: THREE.Matrix4[] = [];
    // (glass for two bays, plates for two, the two sides in turn)
    const pane = (n: number, b: number, sd: number) => ((b + (sd > 0 ? 1 : 0) + n) % 4) < 2; const sight = new HallSight(o.td, this.halls, (n, i, sd) => pane(n, Math.floor((i - this.halls[n].from) / BAY), sd)); blinds.now = sight; this.group.userData.sight = sight; this.keep({ dispose: () => { if (blinds.now === sight) blinds.now = null; } });
    this.halls.forEach((h, n) => {
      const open = (b: number, sd: number) => pane(n, b, sd); this.here = n;
      for (let i = h.from, b = 0; i <= h.to; i += BAY, b++) {
        const s = W(i), r = hallOf(s)!, end = i === h.from || i === h.to, part = h.parts.find(p => i >= p.from && i < p.to) ?? h.parts[h.parts.length - 1], neck = !end && part.from === i, Z = sizeOf(r), key = `${Z.half}_${Z.high}_${Z.up * 100}`, tall = r.high > 46, heavy = end || neck || (b % 5 === 0 && (r.up < 0.52 || Math.min(i - part.from, part.to - i) > 20)), across = this.across(s, r.half / Z.half, r.high / Z.high, r.mid);
        this.add(`spant${key}${heavy ? `s${n % 2}` : 'l'}`, k => frame(k, Z.half, Z.high, Z.up, heavy, n), across, s, FAR);
        if (end) this.add(`tor${key}`, k => gate(k, Z.half, Z.high), across, s, 1e5);
        else if (b % 5 === 3) for (const y of tall ? [15, 31, 47].slice(0, Math.max(1, Math.floor((r.high * r.up - 6) / 16))) : [r.high * 0.5 - 1.3]) { const Y = tall ? y : Math.round(y); this.add(`steg${Z.half}_${Y}`, k => bridge(k, Z.half, Y), this.across(s, r.half / Z.half, 1, r.mid), s, FAR); }
        if (!end) this.add(`rippe${key}${b % 3 === 1 ? 'g' : ''}`, k => rib(k, Z.half, Z.high, Z.up, b % 3 === 1), across, s, FAR);
        for (const sd of side) this.add(heavy ? 'fuss_s' : 'fuss_l', k => foot(k, heavy), this.stand(s, sd, wallAt(r, sd) - 1.5), s, NEAR);
        // islands of light: a lamp every 72 m, where the roof is far up on a beam of its own
        if (!end && b % 3 === 1) { if (tall) this.add(`balken${Z.half}`, k => lightBeam(k, Z.half), this.across(s, r.half / Z.half, 1, r.mid), s, FAR); lamps.push(new THREE.Matrix4().makeBasis(new THREE.Vector3(s.rx, 0, s.rz), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-s.tx, 0, -s.tz)).setPosition(...spot(s, 0, Math.min(23, r.high - 4.6)))); }
        if (i === h.to) break; const q = W(i + BAY / 2), t = W(i + BAY);
        // what stands and hangs in the room beside the road
        const Q = hallOf(q)!, far = part.wide, room = wallAt(Q, far) - q.hw - 6.5; if (room > 13) {
          this.add('pfeiler', pillar, this.stand(q, far, q.hw + 7.5 + Math.min(5, room * 0.16)).multiply(new THREE.Matrix4().makeScale(1, (Q.high - 1) / 33, 1)), q, FAR);
          if (room > 20 && b % 2 === 0 && part.kind !== 'hangar') { const y = 15 + 9 * h2(i, 31) + (tall ? 14 * h2(i, 37) : 0), drop = 6 * Math.max(1, Math.round((Q.high - y - 12) / 6)); this.add(`kaefig${drop}`, k => cage(k, drop), this.stand(s, far, s.hw + 8 + Math.max(6, room * (0.45 + 0.3 * h2(i, 41)))).multiply(new THREE.Matrix4().makeTranslation(0, y, 0)), s, FAR); }
        }
        for (const sd of side) for (let c = 0; c < 2; c++) {
          if (gapAt(h, i + c * BAY / 2, sd)) { const a = c ? q : s, e = c ? t : q, A = hallOf(a)!, E = hallOf(e)!; if (!c) this.add('pfeiler', pillar, this.stand(a, sd, wallAt(A, sd) - 1.2).multiply(new THREE.Matrix4().makeScale(0.9, (A.high * A.up + 2) / 33, 0.9)), a, FAR); this.add('schild', shield, this.between(a, e, sd, wallAt(A, sd), wallAt(E, sd), edgeUp(a, sd) - 0.3, edgeUp(e, sd) - 0.3, 0.72), a, NEAR); continue; }
          const a = c ? q : s, e = c ? t : q, A = hallOf(a)!, E = hallOf(e)!, v = h2(i * 3 + sd, c + 5) > 0.5, no = h2(i + c, sd + 9), la = edgeUp(a, sd), le = edgeUp(e, sd), ua = A.up * A.high, ue = E.up * E.high, ranks = Math.max(1, Math.round((ua + ue - la - le) / 2 / WALL));
          for (let t2 = 0; t2 < ranks; t2++) {
            const name = part.kind === 'zellen' ? (t2 ? 'zelle_o' : 'zelle_') + (t2 ? '' : no < 0.24 ? 'b' : 'a') : t2 ? (h2(i + t2, sd + c * 3 + 20) > 0.6 ? 'wand_b' : 'wand_a') : part.kind === 'erz' ? (v ? 'erz_a' : 'erz_b') : (v ? 'dock_a' : 'dock_b');
            this.add(name, k => (name[0] === 'z' ? cells(k, name === 'zelle_b', name === 'zelle_o') : name[0] === 'w' ? above(k, name === 'wand_b') : name[0] === 'e' ? works(k, name === 'erz_b') : docks(k, name === 'dock_b')), this.between(a, e, sd, wallAt(A, sd) - 0.5, wallAt(E, sd) - 0.5, la + (ua - la) * t2 / ranks, le + (ue - le) * t2 / ranks, ((ua + ue - la - le) / 2) / ranks / WALL), a, t2 ? FAR : NEAR);
          }
          const glas = open(b, sd); this.add(glas ? 'wabenfenster' : 'platten', k => (glas ? glazed(k) : plated(k)), this.slant(a, e, sd), a, glas ? FAR : NEAR);
          const wl = (x: Sample) => (sd > 0 ? x.wallR : x.wallL), hi = (x: Sample) => ((sd > 0 ? x.rockR : x.rockL) ? (sd > 0 ? x.hR : x.hL) : 0), top = Math.min(hi(a), hi(e)); if (top > 1) this.add('schild', shield, this.between(a, e, sd, wl(a) + 0.35, wl(e) + 0.35, la - 0.3, le - 0.3, (top + 0.3) / 4), a, NEAR);
        }
      }
      this.glass.length = 0; for (let i = h.from; i < h.to; i += BAY * 6) this.skin(W, i, Math.min(h.to, i + BAY * 6), (j, sd) => open(Math.floor((j - h.from) / BAY), sd), (j, sd) => gapAt(h, j, sd), skin);
      if (this.glass.length) { const all = mergeGeometries(this.glass)!; for (const q of this.glass) q.dispose(); const x = new THREE.Mesh(this.keep(all), glass); x.name = 'Hallenfenster'; x.userData.hall = -2 - n; x.receiveShadow = true; this.group.add(x); } // (blended, so each of them is drawn on its own: one for a hall, not two for every 144 m)
    });
    const g = this.keep(new THREE.BoxGeometry(2.2, 0.1, 0.66)), im = new THREE.InstancedMesh(g, this.keep(new THREE.MeshBasicMaterial({ color: new THREE.Color('#a9bcba').multiplyScalar(0.9) })), lamps.length); // (the race hangs its moving lights on lamps of this name, raceLights.ts)
    const cones = [...lamps]; this.aisles(W, skin, cones);
    lamps.forEach((m, i) => im.setMatrixAt(i, m)); this.group.add(this.shafts(cones)); im.name = 'vaultLamp'; im.userData.light = '#bccdcc'; im.computeBoundingSphere(); this.group.add(im);
  }

  /** Blocks of the station round the old tunnels. What the hull hides from inside a hall goes by the number -1: something outside (moonSight.ts) */
  private aisles(W: (i: number) => Sample, hull: THREE.Material, cones: THREE.Matrix4[]) {
    const haze: THREE.Matrix4[] = [], lit = this.keep(lampLit(this.o.skins.solid, 'Zellen im Lampenlicht', [0, 15.2, 9], 13, 8.5));
    /** the foot of the tunnel wall on one side above the middle of the road: the plane of a banked road, kept level from there on */
    const foot = (s: Sample, sd: number) => -sd * tunnelHalf(s) * s.bank, back = (s: Sample) => tunnelHalf(s) + AISLE, D = (s: Sample) => s.roof + TUNNEL_DECK, top = TUN_ARC[BARS[1]];
    moonAisles(this.o.td).forEach((q, n) => {
      const sd = q.side; this.here = -2; // (-2 + 1 = -1)
      for (let i = q.from, b = 0; i < q.to; i += GATE / 2, b++) {
        const a = W(i), e = W(i + GATE / 2), v = h2(i * 5 + sd, n + 3), name = n % 3 === 2 ? (v > 0.5 ? 'erz_a' : 'erz_b') : v < 0.2 ? 'zelle_b' : v < 0.45 ? 'zelle_a' : 'zelle_o';
        this.add(name, k => (name[0] === 'e' ? works(k, name === 'erz_b') : cells(k, name === 'zelle_b', name === 'zelle_o')), this.between(a, e, sd, back(a) - 0.6, back(e) - 0.6, foot(a, sd) - 0.45, foot(e, sd) - 0.45, 1), a, NEAR * 0.7, lit);
        if (b % 2) continue; const m = W(i + OPEN / 2), A = W(i), E = W(i + OPEN), w = tunnelHalf(m), X = new THREE.Vector3(...spot(A, sd * tunnelHalf(A), foot(A, sd))).sub(new THREE.Vector3(...spot(E, sd * tunnelHalf(E), foot(E, sd)))).multiplyScalar(sd / TUN.long);
        this.add('gitter', bars, new THREE.Matrix4().makeBasis(X, new THREE.Vector3(0, (m.roof - 1.5) / TUN.high, 0), new THREE.Vector3(-sd * m.rx, sd * m.bank, -sd * m.rz).multiplyScalar(w / TUN.half)).setPosition(...spot(m, sd * w, foot(m, sd))), m, FAR);
        const c = W(i + OPEN + 1); this.add('pfeiler', pillar, this.stand(c, sd, tunnelHalf(c) + 2.4).multiply(new THREE.Matrix4().makeScale(0.8, 0.62, 0.8)), c, NEAR);
        // the light is back there, not over the road: one sees the bars against it
        const g = W(i + 4), y = foot(g, sd) + 15.2, u = tunnelHalf(g) + AISLE * 0.52, turn = new THREE.Matrix4().makeBasis(new THREE.Vector3(g.tx, 0, g.tz), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-g.tz, 0, g.tx));
        this.add('schifflampe', k => { k.use(DUSK); k.block(0, 15.3, 0, 4.4, 0.5, 1.2, 0.08); for (const x of side) k.bar(v3(x * 1.6, 15.6, 0), v3(x * 1.6, 20, 0), 0.07, 6); k.use(PALE); k.block(0, 15.16, 0, 4, 0.14, 0.9, 0.03); }, this.stand(g, sd, u).multiply(new THREE.Matrix4().makeTranslation(0, foot(g, sd) - edgeUp(g, sd), 0)), g, NEAR);
        cones.push(turn.clone().setPosition(...spot(g, sd * u, y)).multiply(new THREE.Matrix4().makeScale(0.62, 0.64, 0.62)));
        haze.push(turn.clone().setPosition(...spot(g, sd * (tunnelHalf(g) + AISLE * 0.4), foot(g, sd) + 7.6)));
        this.add('strebe', buttress, this.stand(c, -sd, -(back(c) + 1.4)).multiply(new THREE.Matrix4().makeTranslation(0, foot(c, sd) - edgeUp(c, -sd), 0)), c, FAR);
      }
      // floor, back wall and leaning roof inside; outside the slant from the edge of the deck down to the wall, and the wall into the ground
      const inner = (s: Sample): V3 => spot(s, sd * top[0] * tunnelHalf(s), -sd * top[0] * tunnelHalf(s) * s.bank + 1.5 + (s.roof - 1.5) * top[1] + 0.3), edge = (s: Sample) => { const u = Math.max(s.hw + 1.5, tunnelHalf(s) - 1.5); return spot(s, sd * u, -sd * u * s.bank + D(s)); };
      const out = (s: Sample, y: number): V3 => spot(s, sd * (back(s) + 1.3), foot(s, sd) + y), low = (s: Sample) => { const p = out(s, 0); return Math.min(-3, this.o.heightAt(p[0], p[2]) - p[1] - 2.5); };
      for (let i = q.from; i < q.to; i += GATE * 6) {
        const e = Math.min(q.to, i + GATE * 6), put = (edges: (s: Sample) => { p: V3; v: number }[], name: string) => { const g = this.sheet(W, i, e, edges); if (!g) return; const x = new THREE.Mesh(this.keep(g), hull); x.name = name; x.receiveShadow = x.castShadow = true; x.userData.hall = -1; this.group.add(x); };
        put(s => [{ p: spot(s, sd * (tunnelHalf(s) - 0.7), foot(s, sd) - 0.45), v: 0 }, { p: spot(s, sd * (back(s) + 0.4), foot(s, sd) - 0.45), v: 1 }], 'Schiffboden');
        put(s => [{ p: spot(s, sd * (back(s) + 0.3), foot(s, sd) - 0.6), v: 0 }, { p: spot(s, sd * (back(s) + 0.3), foot(s, sd) + RANK), v: 1 }, { p: inner(s), v: 2 }], 'Schiffwand');
        put(s => [{ p: edge(s), v: 0 }, { p: out(s, RANK + 2.2), v: 1 }, { p: out(s, 0), v: 2 }, { p: out(s, low(s)), v: 3 }], 'Blockhaut');
      }
      // both ends are closed by a plate across
      for (const i of [q.from, q.to]) {
        const s = W(i), pos: number[] = [], uv: number[] = [], ind: number[] = [], u0 = Math.max(s.hw + 1.5, tunnelHalf(s) - 1.5), u1 = back(s) + 1.3, lowest = foot(s, sd) + low(s), y0 = -sd * u0 * s.bank + D(s), y1 = foot(s, sd) + RANK + 2.2;
        for (let c = 0; c < 4; c++) { const a = u0 + (u1 - u0) * c / 4, b = u0 + (u1 - u0) * (c + 1) / 4, ta = y0 + (y1 - y0) * c / 4, tb = y0 + (y1 - y0) * (c + 1) / 4, rows = Math.ceil((Math.max(ta, tb) - lowest) / 11); for (let k = 0; k < rows; k++) { const o = pos.length / 3; for (const [u, t, f] of [[a, ta, k], [b, tb, k], [a, ta, k + 1], [b, tb, k + 1]] as const) { pos.push(...spot(s, sd * u, lowest + (t - lowest) * f / rows)); uv.push(u / TILE, 0.015 + (f === k ? 0 : 0.78)); } ind.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); } }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ind); g.computeVertexNormals(); const x = new THREE.Mesh(this.keep(g), hull); x.name = 'Blockstirn'; x.castShadow = x.receiveShadow = true; x.userData.hall = -1; this.group.add(x);
      }
    });
    if (haze.length) this.group.add(this.dust(haze));
  }

  /** dust in the light of the aisles: a thin curtain behind the bars, brightest under the lamp, nothing at the floor */
  private dust(at: THREE.Matrix4[]) {
    const g = this.keep(new THREE.PlaneGeometry(GATE * 2 + 0.6, 15.6)), m = this.keep(new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); m.name = 'Dunst der Schiffe';
    const { color, cos, length, positionView, smoothstep, uv } = TSL, x = cos(uv().x.sub(0.5).mul(6.2832)).mul(0.5).add(0.5); m.colorNode = color('#8fa9a7'); m.opacityNode = smoothstep(0, 0.95, uv().y).mul(x.mul(0.75).add(0.25)).mul(smoothstep(5, 26, length(positionView))).mul(0.018);
    const im = new THREE.InstancedMesh(g, m, at.length); at.forEach((q, i) => im.setMatrixAt(i, q)); im.computeBoundingSphere(); im.name = 'Schiffsdunst'; im.renderOrder = 2; this.keep(im); return im;
  }

  /** the light of a lamp stands as a cone in the dust of the station */
  private shafts(lamps: THREE.Matrix4[]) {
    const g = this.keep(new THREE.CylinderGeometry(2.4, 12, 24, 28, 1, true)); g.translate(0, -12, 0); const m = this.keep(new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); m.name = 'Lichtkegel der Hallen';
    // (thick in the middle, nothing at its rim, and gone when one flies through it)
    const { abs, color, dot, length, normalView, positionView, positionViewDirection, pow, smoothstep, uv } = TSL, face = abs(dot(normalView, positionViewDirection)); m.colorNode = color('#9fb9b8'); m.opacityNode = pow(uv().y, 1.5).mul(pow(face, 2.4)).mul(smoothstep(6, 30, length(positionView))).mul(0.17);
    const im = new THREE.InstancedMesh(g, m, lamps.length); lamps.forEach((q, i) => im.setMatrixAt(i, q)); im.computeBoundingSphere(); im.name = 'Lichtkegel'; im.renderOrder = 3; this.keep(im); return im;
  }

  /** the hall the parts just added belong to, and its panes */ private here = 0; private readonly glass: THREE.BufferGeometry[] = [];
  private add(name: string, make: (k: Works) => void, at: THREE.Matrix4, s: Sample, far: number, mat: THREE.Material = this.o.skins.solid) {
    let g = this.made.get(name); if (!g) { const k = new Works(this.q, dice([...name].reduce((a, c) => a * 31 + c.charCodeAt(0), 7))); make(k); g = this.keep(k.build()); this.made.set(name, g); }
    const m = new THREE.Mesh(g, mat); m.name = name; m.matrixAutoUpdate = false; m.matrix.copy(at); m.receiveShadow = true; m.castShadow = /^(spant|tor|steg|waben|pfeiler|kaefig|balken|gitter)/.test(name); m.userData.hall = /^rippe/.test(name) ? -1 : /^(tor|waben)/.test(name) ? -2 - this.here : this.here + 1; this.group.add(m); this.parts.push({ m, x: s.x, z: s.z, far2: far * far });
  }
  /** a part that spans the road: x to the right, z back towards the drivers */
  private across(s: Sample, kx: number, ky: number, mid = 0) { return new THREE.Matrix4().makeBasis(new THREE.Vector3(s.rx * kx, 0, s.rz * kx), new THREE.Vector3(0, ky, 0), new THREE.Vector3(-s.tx, 0, -s.tz)).setPosition(s.x + s.rx * mid, s.y + s.ramp, s.z + s.rz * mid); }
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
    const p = (q: Sample, i: number) => { const r = hallOf(q)!, f = profileOf(r.up)[i]; return new THREE.Vector3(...spot(q, r.mid + sd * (f[0] * r.half - 0.4), f[1] * r.high - (i > 1 ? 0.3 : 0))); }, A = p(s, 1), E = p(t, 1), M = A.clone().add(E).multiplyScalar(0.5), up = p(s, 2).add(p(t, 2)).multiplyScalar(0.5).sub(M), X = (sd > 0 ? A.clone().sub(E) : E.clone().sub(A)).multiplyScalar(1.012 / WIDE);
    return new THREE.Matrix4().makeBasis(X, up.clone().multiplyScalar(1 / SLANT), X.clone().cross(up).normalize()).setPosition(M);
  }

  /** a band of plates along the road between two samples, its edges given for every one of them */
  private sheet(W: (i: number) => Sample, from: number, to: number, edge: (s: Sample) => { p: V3; v: number }[], skip?: (i: number) => boolean) {
    const cuts = edge(W(from)).slice(1).map(() => 1); for (let i = from; i <= to; i += 6) { const e = edge(W(i)); for (let k = 0; k < cuts.length; k++) cuts[k] = Math.max(cuts[k], Math.ceil(Math.hypot(e[k + 1].p[0] - e[k].p[0], e[k + 1].p[1] - e[k].p[1], e[k + 1].p[2] - e[k].p[2]) / 11)); } // (the room widens: as many strips as its largest place needs)
    const rows = (s: Sample) => { const e = edge(s), out: { p: V3; v: number }[] = []; for (let k = 0; k + 1 < e.length; k++) { const a = e[k].p, b = e[k + 1].p, n = cuts[k], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / n; for (let j = 0; j < n; j++) for (const t of [j, j + 1]) out.push({ p: [a[0] + (b[0] - a[0]) * t / n, a[1] + (b[1] - a[1]) * t / n, a[2] + (b[2] - a[2]) * t / n], v: 0.015 + (t === j ? 0 : Math.min(0.8, l / TILE)) }); } return out; };
    const pos: number[] = [], uv: number[] = [], ind: number[] = []; let n = 0, last = -1;
    for (let i = from; ; i = Math.min(to, i + 2)) { const s = W(i), r = rows(s), base = pos.length / 3; for (const q of r) { pos.push(...q.p); uv.push(s.s / TILE, q.v); } if (last >= 0 && !skip?.(i - 1)) for (let k = 0; k + 1 < r.length; k += 2) { const a = last + k, b = base + k; ind.push(a, b, a + 1, a + 1, b, b + 1); } last = base; n++; if (i === to) break; }
    void n; if (!ind.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ind); g.computeVertexNormals(); return g;
  }

  /** what closes a hall behind its parts, 144 m at a time: walls, plated slants, roof and outer foot in the hull of the station, panes, the floor beside the road */
  private skin(W: (i: number) => Sample, from: number, to: number, glazedAt: (i: number, sd: number) => boolean, gone: (i: number, sd: number) => boolean, hull: THREE.Material) {
    // (the picture of the hull has a row of lamps every 14 m. In a tube they light the way, in a hall with lamps of its own they made stripes of gold on
    //  every wall: here a band is cut into strips of at most 11 m, each of which takes the plates without the lamps)
    const sheet = (edge: (s: Sample) => { p: V3; v: number }[], skip?: (i: number) => boolean) => this.sheet(W, from, to, edge, skip);
    const put = (g: THREE.BufferGeometry | null, m: THREE.Material, name: string, shade = true) => { if (!g) return; const x = new THREE.Mesh(this.keep(g), m); x.name = name; x.receiveShadow = true; x.castShadow = shade; x.userData.hall = name === 'Hallenboden' ? this.here + 1 : -2 - this.here; this.group.add(x); };
    /** corner `i` on side `sd`, `o` metres outside, and how far it is from the middle of the roof along the skin */
    const at = (s: Sample, sd: number, i: number, o = 0.9) => { const r = hallOf(s)!, f = profileOf(r.up), u = f[i][0] * r.half + (i < 3 ? o : o * 0.5), y = f[i][1] * r.high + (i > 1 ? o : 0), d = f[3][0] * r.half, len = [d + 14 + 14 + 17, d + 28, d + 14, d]; return { p: spot(s, r.mid + sd * u, y), v: sd * len[i] }; };
    put(sheet(s => [at(s, -1, 3), { p: spot(s, hallOf(s)!.mid, hallOf(s)!.high + 1.7), v: 0 }, at(s, 1, 3)]), hull, 'Hallendach');
    for (const sd of side) {
      put(sheet(s => [at(s, sd, 3), at(s, sd, 2)]), hull, 'Hallenschräge'); put(sheet(s => [at(s, sd, 2), at(s, sd, 1)], i => glazedAt(i, sd) || gone(i, sd)), hull, 'Hallenschräge'); const panes = sheet(s => [at(s, sd, 2, 0.1), at(s, sd, 1, 0.1)], i => !glazedAt(i, sd) || gone(i, sd)); if (panes) this.glass.push(panes);
      // the outer wall goes down into the ground, however far that lies below the deck
      put(sheet(s => { const a = at(s, sd, 1), r = hallOf(s)!, b = spot(s, r.mid + sd * (r.half + 0.9), 0), low = Math.min(b[1] - 2.5, this.o.heightAt(b[0], b[2]) - 2.5); return [a, { p: [b[0], b[1], b[2]], v: a.v + sd * 17 }, { p: [b[0] + s.rx * sd * 1.5, low, b[2] + s.rz * sd * 1.5], v: a.v + sd * (17 + b[1] - low) }]; }, i => gone(i, sd)), hull, 'Hallenwand');
      // floor from the edge of the road to the wall: level with a deck, a step below dust
      put(sheet(s => { const r = hallOf(s)!, y = edgeUp(s, sd), d = s.surf === 21 ? -1.3 : -0.22; return [{ p: spot(s, sd * (s.hw - 0.2), y + d), v: 0 }, { p: spot(s, r.mid + sd * (r.half + 0.9), y + d), v: sd * 7 }]; }), hull, 'Hallenboden');
    }
  }

  /** 3000 parts: what is behind three frames of the station needs no look at every picture */
  update(t: number, eye?: THREE.Vector3, pods?: { pos: THREE.Vector3; dead: number }[]) { super.update(t, eye, pods); if (!eye) return; const n = this.parts.length, cut = this.seen.distanceToSquared(eye) > 60 ** 2, step = cut ? 1 : 6; this.seen.copy(eye); /* (another camera, a respawn: all of them at once) */ for (let i = this.frameNo++ % step; i < n; i += step) { const p = this.parts[i], d = (p.x - eye.x) ** 2 + (p.z - eye.z) ** 2; p.m.visible = d < p.far2; } }
}
