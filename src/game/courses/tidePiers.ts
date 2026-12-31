// ===== Aquilaris: what lifts the town up to the road, and the reef over the mouths of the sea tube (plan step 2P, 2026-12-31) =====
// The road runs 10 to 50 m above the water. A town that only floats lies below its edge: of 430 berths a driver saw a few masts. So quarters stand on
// pillars beside the road now, level with it: a calyx of shell lime on a shaft, a deck with a rail and lamps, footbridges from deck to deck.
// The sea tube came out of the water as a steel box with a flat plate round its mouth; a reef lies over both now. All forms are our own.
import * as THREE from 'three/webgpu';
import { dice } from '../buildings';
import { stuff } from '../buildings/kit';
import { STEEL, WARM, Works, type Seat } from '../buildings/parts';
import { done, type Piece } from '../buildings/pieces';
import { TUNNEL_DECK } from '../physics';
import { TUNNEL_SHOULDER, tunnelArc, type Sample } from '../trackBuilder';
import { h2, PI, v3 } from './shared';

const LIME = stuff(0xd3ccba, 0.86, 6), WET = stuff(0x46534b, 0.55, 6), GREEN = stuff(0x4d8a78, 0.5, 1), PLANK = stuff(0x8b7f69, 0.84, 2), CORAL = stuff(0xc26c4c, 0.6, 0);
/** radii the decks come in, and lengths of the shafts: what is too long goes into the bed of the sea */
export const DECKS = [6, 8, 10, 12.5, 15, 18] as const, SHAFTS = [14, 26, 40, 56, 74] as const;
export const deckFor = (r: number) => DECKS.find(d => d >= r) ?? DECKS[DECKS.length - 1];
export const shaftFor = (h: number) => SHAFTS.find(l => l >= h) ?? SHAFTS[SHAFTS.length - 1];
const throat = (R: number) => R * 0.3, neck = (R: number) => R * 1.2;

/** The calyx and its deck, top at y = 0. `seats` = places at the rail on the side of +z, where the road is. */
export function calyx(R: number, q: number): { piece: Piece; seats: Seat[] } {
  const k = new Works(q, dice(4100 + R * 7)), seg = k.fine ? 72 : 32, n = Math.round((2 * PI * (R + 0.7)) / 2.7), seats: Seat[] = [], ring = (i: number, r: number, y: number) => v3(r * Math.sin((i / n) * 2 * PI), y, r * Math.cos((i / n) * 2 * PI));
  // flutes that run up the calyx and end below its rim, like the ribs of a shell
  const flute = (th: number, a: number, r: number) => r * (1 + 0.045 * Math.cos(16 * th) * Math.min(1, Math.max(0, (-0.9 - a) / 2)) * Math.min(1, Math.max(0, (a + neck(R)) / 2)));
  k.use(LIME); k.up(0, 0, 0); k.turn([[-neck(R), throat(R)], [-R * 0.86, R * 0.35], [-R * 0.5, R * 0.52], [-R * 0.24, R * 0.77], [-0.95, R * 0.97], [-0.72, R + 0.9], [0, R + 0.9], [0, R * 0.12]], seg, 0.24, { mod: flute }); k.pop();
  k.use(GREEN); k.up(0, 0, 0); for (const [a, b, c] of [[-0.66, -0.1, R + 1.06], [-neck(R) - 0.1, -neck(R) + 0.7, throat(R) + 0.16]]) k.turn([[a, c - 0.3], [a, c], [b, c], [b, c - 0.3]], seg, 0.05); k.pop();
  // planks in a ring where people walk, a rail with lamps like pearls
  k.use(PLANK); if (k.fine) for (let i = 0, m = Math.round(2 * PI * R / 0.62); i < m; i++) { k.at(0, 0, 0, 0, (i / m) * 2 * PI, 0); k.at(0, 0.025, R - 0.35); k.box(0.54, 0.07, 2.1, 0.012, 1); k.pop(); k.pop(); }
  k.use(GREEN); for (let i = 0; i < n; i++) k.bar(ring(i, R + 0.7, 0), ring(i, R + 0.76, 1.16), 0.05, 7); for (const y of [0.62, 1.16]) k.tube(Array.from({ length: n + 1 }, (_, i) => ring(i, R + 0.7 + y * 0.05, y)), y > 1 ? 0.055 : 0.032, 7, { cap: false });
  for (let i = 0; i < n; i += 4) { const p = ring(i, R + 0.78, 1.16); k.use(STEEL); k.bar(p, p.clone().setY(1.95), 0.028, 5); k.use(WARM); k.up(p.x, 2.12, p.z); k.turn([[-0.2, 0.02], [-0.14, 0.14], [0, 0.2], [0.14, 0.14], [0.2, 0.02]], 14, 0.03); k.pop(); }
  // lamps under the calyx: at night the pillars stand in their own light
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * PI + 0.3; k.use(WARM); k.up(R * 0.66 * Math.sin(a), -R * 0.36 - 0.1, R * 0.66 * Math.cos(a)); k.turn([[-0.3, 0.05], [-0.22, 0.34], [0.05, 0.38]], 14, 0.04); k.pop(); }
  for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.2 + (k.dice() - 0.5) * 0.12, r = R - 0.1 - 1.1 * k.dice(); seats.push({ x: r * Math.sin(a), y: 0.05, z: r * Math.cos(a), yaw: a, stand: true }); }
  return { piece: done(k), seats };
}

/** The shaft below a calyx, from its neck `L` metres down, with bands, a ladder and a pipe. */
export function shaft(R: number, L: number, q: number): Piece {
  const k = new Works(q, dice(4300 + R * 5 + L)), r = throat(R), top = -neck(R), seg = k.fine ? 56 : 22, rows = Math.max(2, Math.round(L / 4)), wave = (th: number, a: number, w: number) => w * (1 + 0.03 * Math.cos(16 * th) + 0.02 * Math.sin(a * 0.7 + 2 * th));
  k.use(LIME); k.up(0, 0, 0); k.turn(Array.from({ length: rows + 1 }, (_, i) => [top - L + (i * L) / rows, r * (1 + 0.16 * (1 - i / rows) ** 2)] as [number, number]), seg, 0.02, { mod: wave }); k.pop();
  k.use(GREEN); for (let y = top - 6.5; y > top - L + 3; y -= 7.5) { k.up(0, y, 0); k.turn([[-0.26, r * 0.9], [-0.26, r * 1.2 + 0.08], [0.26, r * 1.2 + 0.08], [0.26, r * 0.9]], seg, 0.05); k.pop(); }
  if (k.fine) { k.use(STEEL); const z = r * 1.2 + 0.3; for (const x of [-0.27, 0.27]) k.bar(v3(x, top - L, z), v3(x, top + 0.5, z), 0.035, 6); for (let y = top - L + 0.4; y < top; y += 0.42) k.bar(v3(-0.27, y, z), v3(0.27, y, z), 0.02, 5); k.use(CORAL); k.bar(v3(z * 0.8, top - L, -z * 0.62), v3(z * 0.8, top + 0.4, -z * 0.62), 0.11, 9); }
  return done(k);
}

/** Where a shaft meets the sea: weed and barnacles, a dark wet collar. Origin on the water. */
export function tideline(R: number, q: number): Piece {
  const k = new Works(q, dice(4500 + R)), r = throat(R) * 1.17; k.use(WET); k.up(0, 0, 0); k.turn([[-3, r * 0.9], [-2.6, r * 1.1], [-0.4, r * 1.13], [0.7, r * 1.08], [1.5, r * 1.02], [1.7, r * 0.9]], k.fine ? 72 : 26, 0.1, { mod: (th, a, w) => w * (1 + 0.05 * Math.sin(9 * th + a * 2) + 0.035 * Math.sin(23 * th - a * 3)) }); k.pop();
  k.use(LIME); for (let i = 0, m = k.fine ? 46 : 12; i < m; i++) { const a = k.dice() * 2 * PI, y = 0.9 - 2 * k.dice() ** 0.7; k.at(0, y, 0, 0, a, 0); k.up(0, 0, r * 1.1); k.turn([[-0.1, 0.13], [0.05, 0.1], [0.12, 0.05], [0.09, 0.02]], 7, 0.01); k.pop(); k.pop(); } return done(k);
}

/** A footbridge that hangs a little, from rim to rim. Points in the frame of the mesh. */
export function footbridge(k: Works, a: THREE.Vector3, b: THREE.Vector3) {
  const L = a.distanceTo(b), sag = L * 0.035, yaw = Math.atan2(b.x - a.x, b.z - a.z), at = (t: number, up = 0) => { const p = a.clone().lerp(b, t); p.y += up - sag * 4 * t * (1 - t); return p; }, sx = Math.cos(yaw), sz = -Math.sin(yaw), n = Math.max(6, Math.round(L / (k.fine ? 0.52 : 1.4))), side = (t: number, s: number, up: number) => { const p = at(t, up); p.x += sx * s; p.z += sz * s; return p; };
  k.use(PLANK); for (let i = 0; i <= n; i++) { const p = at(i / n); k.block(p.x, p.y - 0.05, p.z, 1.9, 0.08, k.fine ? 0.44 : 1.2, 0.012, yaw); }
  const row = (s: number, up: number, m = 18) => Array.from({ length: m + 1 }, (_, i) => side(i / m, s, up)); k.use(GREEN); for (const s of [-0.92, 0.92]) { k.tube(row(s, -0.12), 0.09, 7, { cap: true }); k.tube(row(s, 1.08), 0.05, 6, { cap: true }); k.tube(row(s, 0.55), 0.028, 5, { cap: true }); for (let i = 0, m = Math.max(2, Math.round(L / 2.6)); i <= m; i++) k.bar(side(i / m, s, -0.1), side(i / m, s, 1.08), 0.036, 5); }
  k.use(WARM); for (let i = 1, m = Math.max(2, Math.round(L / 7)); i < m; i++) { const p = side(i / m, 0.92, 1.3); k.up(p.x, p.y, p.z); k.turn([[-0.16, 0.02], [-0.1, 0.12], [0.02, 0.16], [0.12, 0.1], [0.16, 0.02]], 12, 0.02); k.pop(); }
}

// ---------------------------------------------------------------- the reef over the mouths of the tube
const soft = (t: number) => t * t * (3 - 2 * t), val = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), u = soft(x - i), v = soft(y - j), a = h2(i, j), b = h2(i + 1, j), c = h2(i, j + 1), d = h2(i + 1, j + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
/** 0 … 1, four octaves */
const rough = (x: number, y: number) => 0.52 * val(x, y) + 0.26 * val(x * 2.1 + 7, y * 2.1 + 3) + 0.14 * val(x * 4.3 + 1, y * 4.3 + 9) + 0.08 * val(x * 9 + 5, y * 9 + 2);
/** how deep the beds of lime are washed out at a height, 0 … 1 */
const beds = (y: number, w: number) => { const t = (y + 2.2 * w) / 2.7, f = t - Math.floor(t); return soft(Math.min(1, Math.abs(f - 0.5) * 3.4)) * (0.55 + 0.45 * h2(Math.floor(t), 5)); };

/** Rock from sample `e` (the mouth) into the tube along `dir` until its roof lies under the sea. World coordinates minus `at`. */
export function reefHood(S: Sample[], e: number, dir: 1 | -1, seaY: number, at: THREE.Vector3, fine: boolean, room: (s: Sample, side: number, lat: number) => number): THREE.BufferGeometry {
  const NA = fine ? 132 : 56, NF = fine ? 26 : 9, seed = e * 0.13, P: number[] = [], U: number[] = [], I: number[] = []; let len = 4; while (len < 230) { const s = S[e + dir * len]; if (!s || !(s.roof > 0) || s.y + s.ramp + s.roof + TUNNEL_DECK + 8 < seaY) break; len++; }
  const put = (s: Sample, lat: number, up: number, along: number) => { P.push(s.x + s.rx * lat + s.tx * along - at.x, s.y + s.ramp + up - lat * s.bank - at.y, s.z + s.rz * lat + s.tz * along - at.z); U.push((lat + along) / 5.2, up / 5.2); };
  const limit = (s: Sample, sd: number) => room(s, sd, s.hw + TUNNEL_SHOULDER + 24);
  // the outline: a block with round shoulders, never the same twice, wide enough for the box of the tube
  const outline = (s: Sample, i: number, a: number, lim: [number, number]): [number, number] => {
    const th = -0.16 + (a / NA) * (PI + 0.32), c = Math.cos(th), q = Math.sin(th), Wd = s.hw + TUNNEL_SHOULDER, D = s.roof + TUNNEL_DECK, low = q < 0, rad = (Math.abs(c) ** 5 + Math.max(0, q) ** 5) ** -0.2, w = rough(i * 0.055 + seed, th * 2.3 + 4), g = rough(i * 0.21 + seed * 3, th * 7.5);
    const up = low ? q * 90 : q * rad * (D + 3.4 + 8 * w), wide = Math.min(lim[c > 0 ? 1 : 0], Wd + 12.4 + 9 * w); return [c * rad * (wide + 1.6 * g - 2.1 * beds(up + s.y, w) * Math.min(1, Math.abs(c) * 1.6)), up + (low ? 0 : 1.7 * g - 0.8)];
  };
  // the face round the mouth, from the frame out to the outline, broken into beds and blocks
  const m = S[e], lim0: [number, number] = [limit(m, -1), limit(m, 1)], H = m.roof - 1.5, Wd = m.hw + TUNNEL_SHOULDER;
  for (let r = 0; r <= NF; r++) for (let a = 0; a <= NA; a++) {
    const [ox, oy] = outline(m, 0, a, lim0), t = Math.max(0, Math.min(1, (a / NA) * 1.1 - 0.05)), [ax, ay] = tunnelArc(PI * t), ix = ax * (Wd + 0.5), iy = ay * (H + 0.6) + (ay > 0.02 ? 1.5 : -3.6), v = r / NF, lat = ix + (ox - ix) * v, up = iy + (oy - iy) * v, edge = Math.min(1, v / 0.16) * Math.min(1, (1 - v) / 0.12 + 0.25), w = rough(lat * 0.11 + seed, up * 0.13);
    put(m, lat, up, -dir * (0.5 + edge * (5.2 * w + 1.1 * rough(lat * 0.5, up * 0.5 + seed) - 1.9 * beds(up + m.y, w) * v)));
  }
  const strip = (from: number, rows: number, turn: boolean) => { for (let r = 0; r < rows; r++) for (let a = 0; a < NA; a++) { const p = from + r * (NA + 1) + a, q = p + NA + 1; if (turn) I.push(p, q, p + 1, p + 1, q, q + 1); else I.push(p, p + 1, q, p + 1, q + 1, q); } };
  strip(0, NF, dir > 0); const back = P.length / 3;
  for (let i = 0; i <= len; i++) { const s = S[Math.max(0, Math.min(S.length - 1, e + dir * i))], lim: [number, number] = [limit(s, -1), limit(s, 1)]; for (let a = 0; a <= NA; a++) { const [x, y] = outline(s, i, a, lim); put(s, x, y, i ? 0 : -dir * 1.6); } }
  strip(back, len, dir > 0);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); g.computeBoundingSphere(); return g;
}
