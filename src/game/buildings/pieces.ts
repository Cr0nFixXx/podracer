// ===== Gates, rotors, swing bridges, chutes and tunnel mouths in the language of their planet (plan step 2G) =====
// Until 2026-12-26 one black steel gate, one striped rotor and one glowing hoop stood on all eight planets. Here every planet says how it
// builds a pier, a girder, a wall, a door and an arm; the pieces of the race are put together from that. Our own designs throughout.
// What the race knows of them (heights, widths, swing, timing) stays in setPieces.ts, trackDetail.ts and world.ts.
// Frame of all pieces: x across the road, y up, z the way the pods fly.
import * as THREE from 'three/webgpu';
import { type Mat, stuff, v3 } from './kit';
import { ALARM, BRASS, type Clad, type Dice, GAP, IRON, RUBBER, STEEL, WARM, Works } from './parts';
import { rowOf } from './signs';

const PI = Math.PI, side = [-1, 1] as const;

/** courses of squared stone round a core */
export function masonry(k: Works, x: number, y: number, z: number, w: number, h: number, d: number, mats: Mat[], course = 0.95, rough = 0.09) {
  k.use(GAP); k.block(x, y, z, w - 0.3, h, d - 0.3, 0.02); const rows = Math.max(1, Math.round(h / (course * (k.fine ? 1 : 2.6)))), H = h / rows;
  for (let r = 0; r < rows; r++) for (const [len, dep, turn] of [[w, d, 0], [w, d, PI], [d, w, PI / 2], [d, w, -PI / 2]] as const) {
    k.at(x, y + (r + 0.5) * H, z, 0, turn, 0); let a = -len / 2 + (r % 2 ? 0 : -0.35); while (a < len / 2 - 0.05) { const l = Math.min(len / 2 - a, (1.1 + k.dice() * 1.3) * (k.fine ? 1 : 2)); if (l < 0.25) break; const out = (k.dice() - 0.4) * rough; k.use(k.pick(mats)); k.at(a + l / 2, 0, dep / 2 - 0.2 + out); k.plate(l - 0.04, H - 0.035, 0.5, 0.04); k.pop(); a += l; } k.pop();
  }
}

export interface Tongue {
  /** foundations and plinths */ base: Mat; /** its lamps */ lamp?: Mat; /** frames of signs and lamps */ frame: Mat; /** what moves towards a pod is striped in these */ warn: [Mat, Mat];
  /** a piece of wall, standing on y */ wall(k: Works, x: number, y: number, z: number, w: number, h: number, d: number): void;
  /** a tower from y0 to y1 on the side `s` of the road */ pier(k: Works, x: number, y0: number, y1: number, w: number, d: number, s: number): void;
  /** a girder over the road, its underside at y */ girder(k: Works, x0: number, x1: number, y: number, h: number, d: number): void;
  /** the leaf of a door, bottom at 0, centred */ leaf?(k: Works, w: number, h: number): void;
  /** the striped edge of what moves towards a pod, `h` high round y and `d` deep (default: blocks in the colours of `warn`) */ edge?(k: Works, x: number, y: number, w: number, h: number, d: number): void;
  /** the beam of a rotor or boom along +x, 2.5 m high round y = 0 */ beam?(k: Works, x0: number, x1: number): void;
  /** 4 m of the shaft of a bridge pier, some 3.9 m thick */ column?(k: Works): void;
  /** one segment of the frame round a tunnel mouth: `l` long along x, its outside at +y */ stone(k: Works, l: number, i: number): void;
}

// ---------------------------------------------------------------- 1 desert: towers of clay grown round a steel mast, a lens of old tube between them
// (Until 2026-12-28 a pier was a stack of boxes in five colours: next to real rock that read as toy bricks.)
const desert = ((): Tongue => {
  const CLAY = stuff(0xb08660, 0.94, 2), CLAY2 = stuff(0xa47c58, 0.94, 2), SAND = stuff(0xba9670, 0.93, 2), RUST = stuff(0x7d4f36, 0.76, 0), TIN = stuff(0x847d74, 0.55, 1), OCHRE = stuff(0xa9814a, 0.7, 0), WOOD = stuff(0x5f4634, 0.86, 2), SOOT = stuff(0x2a2521, 0.9, 2), CLOTH = stuff(0x9c5238, 0.92, 3), hull: Clad = { tints: [CLAY, CLAY2, CLAY, SAND, CLAY2, CLAY], big: 4.6, things: 0.12 };
  const PAINT = stuff(0x8a775c, 0.66, 0), PAINT2 = stuff(0x786750, 0.7, 0);
  return {
    base: CLAY2, frame: WOOD, warn: [OCHRE, stuff(0x4a3428, 0.8, 0)], wall: (k, x, y, z, w, h, d) => { k.clad(x, y, z, w, h, d, hull); },
    pier(k, x, y0, y1, w, d, way) {
      const s = way ?? (x < 0 ? -1 : 1), a = Math.max(y0, 0), H = Math.max(3, y1 - a), R = Math.max(w, d) * 0.66, lump = k.dice() * 6, at = (t: number) => R * (1.52 - 1.28 * t + 0.62 * t * t);
      // (towards the road it is cut off straight: a pod passes there. `inner` = how far a point at angle `c` = cos may reach)
      const lim = w * 0.6 + 0.1, inner = (r: number, c: number) => (c * -s > 0.05 ? Math.min(r, lim / (c * -s)) : r);
      // the body: wide foot, waist, a collar under the mast – never round, never the same twice
      const prof: [number, number][] = [[Math.min(y0, a - 0.4), at(0) * 1.04]]; for (let i = 0; i <= 9; i++) { const t = i / 9 * 0.8; prof.push([a + H * t, at(t) * (1 + 0.035 * Math.sin(i * 2.3 + lump))]); } prof.push([a + H * 0.815, at(0.8) * 1.13], [a + H * 0.865, at(0.8) * 1.13], [a + H * 0.88, at(0.8) * 0.62], [a + H * 0.88, 0.02]);
      k.use(CLAY); k.up(x, 0, 0); k.turn(prof, k.fine ? 40 : 20, 0.07, { mod: (t, y, r) => inner(r * (1 + 0.045 * Math.cos(5 * t + lump) + 0.03 * Math.sin(3 * t + y * 0.7 + lump) + 0.018 * Math.sin(11 * t - y * 1.3)), Math.cos(t)) }); k.pop();
      // ribs that carry it, thick at the ground, gone at two thirds of the height
      const ribs = 5; for (let i = 0; i < ribs; i++) { const t0 = (i + 0.35) / ribs * PI * 2 + lump, top = 0.5 + 0.24 * k.dice(), p = [0, 0.12, 0.28, 0.46, 0.66, 0.85, 1].map(u => { const t = u * top, r = at(t) * (1.02 + 0.3 * (1 - u) ** 1.6); const c = Math.cos(t0 + 0.05 * u), q = inner(r, c); return v3(x + c * q, a - 0.5 + (H * t + 0.5) * 1, Math.sin(t0 + 0.05 * u) * q); }); k.use(i % 2 ? CLAY2 : SAND); k.tube(p, R * 0.17, k.fine ? 9 : 6); }
      for (const t of [0.24, 0.55]) { k.use(RUST); k.up(x, a + H * t, 0); k.torus(Math.min(at(t), lim * 1.02) * 1.03, R * 0.05, 0, k.fine ? 30 : 16, 6); k.pop(); }
      // the mast it was built round comes out at the top
      k.use(TIN); k.bar(v3(x, a + H * 0.8, 0), v3(x, y1 + 0.35, 0), R * 0.3, k.fine ? 14 : 8); k.use(IRON); for (const t of [0.9, 0.97]) { k.up(x, a + H * t, 0); k.turn([[-0.12, R * 0.28], [-0.12, R * 0.5], [0.12, R * 0.5], [0.12, R * 0.28]], 18, 0.03); k.pop(); }
      // a doorway to the inside, warm light behind it, pipes up the side, guys to the ground
      { const t = 0.36, r = Math.min(at(t), lim); k.at(x - s * r * 0.97, a + H * t, 0, 0, PI / 2, 0); k.use(CLAY2); k.box(R * 0.8, R * 1.15, 0.4, 0.16, 2); k.use(SOOT); k.at(0, 0, 0); k.box(R * 0.52, R * 0.86, 0.46, 0.08, 1); k.pop(); k.use(WARM); k.at(0, R * 0.24, 0); k.box(R * 0.3, R * 0.1, 0.52, 0.03, 1); k.pop(); k.pop(); }
      k.use(RUBBER); for (const z of [-0.34, -0.2, 0.42]) { const p = [0, 0.2, 0.42, 0.63, 0.8].map(t => v3(x - s * Math.min(at(t), lim) * 1.02 * Math.cos(z), a - 0.3 + H * t + (t ? 0 : -0.2), at(t) * 1.07 * Math.sin(z * 2.1))); k.tube(p, 0.09 + 0.05 * k.dice(), 6); }
      if (k.fine) { k.use(IRON); for (const z of side) k.cable(v3(x + s * R * 0.3, y1 - H * 0.05, z * 0.3), v3(x + s * (at(0) + 4.6 + 2 * k.dice()), a - 0.5, z * (3.2 + 2 * k.dice())), 0.35, 0.035, 8); }
    },
    girder(k, x0, x1, y, h, d) { // a lens of three old tubes: two below, one that arches over them
      const L = x1 - x0, n = Math.max(6, Math.round(L / (k.fine ? 2.6 : 4.6))), cx = (x0 + x1) / 2, u = (x: number) => (x - cx) / (L / 2), over = (x: number) => y + h * (0.46 + 0.42 * (1 - u(x) ** 2)), X = (i: number) => x0 + i * L / n, low = y + 0.2;
      k.use(TIN); for (const z of side) k.tube(Array.from({ length: n + 1 }, (_, i) => v3(X(i), low, z * d * (0.3 + 0.1 * (1 - u(X(i)) ** 2)))), 0.17, k.fine ? 9 : 6); k.use(RUST); k.tube(Array.from({ length: n + 1 }, (_, i) => v3(X(i), over(X(i)), 0)), 0.24, k.fine ? 11 : 7);
      for (let i = 0; i <= n; i++) { const x = X(i), w = d * (0.3 + 0.1 * (1 - u(x) ** 2)); k.use(IRON); for (const z of side) { k.bar(v3(x, low, z * w), v3(x, over(x), 0), 0.075, 6); if (i < n) k.bar(v3(x, i % 2 ? low : over(x), i % 2 ? z * w : 0), v3(X(i + 1), i % 2 ? over(X(i + 1)) : low, i % 2 ? 0 : z * w), 0.055, 5); } k.bar(v3(x, low, -w), v3(x, low, w), 0.08, 6); }
      // what has been hung on it over the years: sun-bleached covers, a slack cable, two rows of cloth
      for (let i = 1; i < n - 1; i++) { const x = X(i) + L / n / 2, r = k.dice(); if (r < 0.3) { k.use(r < 0.12 ? RUST : i % 2 ? SAND : CLAY2); for (const z of side) { k.at(x, (low + over(x)) / 2, z * d * 0.235, z * -0.42, 0, 0); k.box(L / n * 0.86, (over(x) - low) * 0.8, 0.09, 0.03, 1); k.pop(); } } }
      k.use(RUBBER); for (const z of side) k.cable(v3(x0, y + h * 0.42, z * d * 0.2), v3(x1, y + h * 0.42, z * d * 0.2), 0.3, 0.06, 18);
      if (k.fine && h > 1.4) for (let i = 1; i < n; i += 3) { const x = X(i), t = over(x); k.use(IRON); k.bar(v3(x, t, 0), v3(x, t + 1.5, 0), 0.04, 5); k.sail([v3(x + 0.04, t + 1.45, 0), v3(x + 1.7, t + 1.25, 0.25), v3(x + 1.55, t + 0.8, 0.3), v3(x + 0.04, t + 0.85, 0)], 0.08, CLOTH, 0.4, 6); }
    },
    // 4 m of a pier under the elevated road: clay poured round a bundle of tubes, a rusted hoop where two casts meet
    column(k) { k.up(0, 0, 0); k.use(CLAY); k.turn([[0, 1.5], [0, 1.86], [1.3, 1.8], [2.7, 1.8], [4, 1.86], [4, 1.5]], 36, 0.02, { mod: (t, y, r) => r * (0.93 + 0.07 * Math.abs(Math.cos(t * 4)) + 0.012 * Math.sin(t * 13 + y * 2.2)) }); k.use(RUST); k.turn([[-0.14, 1.84], [-0.14, 2.03], [0.14, 2.03], [0.14, 1.84]], 24, 0.03); k.pop(); k.use(IRON); for (const a of [0.4, 0.62]) k.bar(v3(Math.cos(a) * 2.02, 0, Math.sin(a) * 2.02), v3(Math.cos(a) * 2.02, 4, Math.sin(a) * 2.02), 0.09, 6); },
    // a door of one piece: ribbed steel under sun-bleached paint, a faded band across it, two struts that rust
    leaf(k, w, h) {
      k.at(0, h / 2, 0); k.use(PAINT2); k.box(w - 0.1, h - 0.1, 0.5, 0.05, 1); const n = Math.max(6, Math.round(w / 1.25)); k.use(PAINT); for (let i = 0; i < n; i++) { k.at(-w / 2 + (i + 0.5) * w / n, 0, 0); k.box(w / n * 0.56, h - 0.9, 0.86, 0.12, 2); k.pop(); }
      k.use(IRON); for (const y of [-h / 2 + 0.2, h * 0.08, h / 2 - 0.2]) { k.at(0, y, 0); k.box(w, 0.36, 1.02, 0.05, 1); k.pop(); } for (const x of side) { k.at(x * (w / 2 - 0.16), 0, 0); k.box(0.34, h, 1.02, 0.05, 1); k.pop(); }
      k.use(OCHRE); for (const z of side) { k.at(0, h * 0.27, z * 0.45); k.box(w - 0.7, h * 0.13, 0.05, 0.01, 1); k.pop(); } k.use(RUST); for (const z of side) for (const x of side) k.bar(v3(x * (w / 2 - 0.4), -h / 2 + 0.4, z * 0.52), v3(x * w * 0.05, h * 0.08, z * 0.52), 0.13, 8);
      if (k.fine) { k.use(TIN); for (let i = 0; i <= n; i += 2) for (const z of side) for (const y of [-h / 2 + 0.2, h * 0.08, h / 2 - 0.2]) { k.at(-w / 2 + i * w / n, y, z * 0.53); k.box(0.13, 0.13, 0.06, 0.03, 1); k.pop(); } } k.pop();
    },
    stone(k, l, i) { k.use([CLAY, CLAY2, SAND][(i * 7) % 3]); const v = ((i * 37) % 11) / 11; k.at(0, 0.12 * v, 0); k.box(l - 0.03, 1.42 + 0.2 * v, 1.95 + 0.25 * v, 0.2, 2); k.pop(); if (i % 9 === 4) { k.use(RUST); k.at(0, 0.05, 0); k.box(0.34, 1.86, 2.36, 0.05, 1); k.pop(); } },
  };
})();

// ---------------------------------------------------------------- 2 ice: squared rock, painted girders, copper bands, dark roofs that carry snow (timber until 2026-12-31, issue #48)
const ice = ((): Tongue => {
  const ROCK = [stuff(0x5d6067, 0.86, 2), stuff(0x6b6e75, 0.86, 2), stuff(0x52555c, 0.86, 2)], SLATE = stuff(0x3b3d43, 0.72, 2), GIRDER = stuff(0x5b6873, 0.52, 0), FRAME = stuff(0x33373d, 0.5, 1), COPPER = stuff(0x9a6b46, 0.4, 1), RED = stuff(0xa84634, 0.7, 0), CREAM = stuff(0xe4dcc8, 0.7, 0);
  const roof = (k: Works, x: number, y: number, w: number, d: number) => { k.use(GIRDER); const n = k.fine ? Math.max(3, Math.round(w / 0.9)) : 0; for (let i = 0; i <= n && n; i++) { k.at(x - w / 2 + i * (w / n), y - 0.14, 0); k.box(0.16, 0.24, d + 1.3, 0.02, 1); k.pop(); } k.use(SLATE); k.block(x, y, 0, w + 1.5, 0.28, d + 1.7, 0.09); k.block(x, y + 0.28, 0, w + 0.7, 0.24, d + 0.8, 0.07); };
  return {
    base: ROCK[2], frame: GIRDER, warn: [RED, CREAM], wall: (k, x, y, z, w, h, d) => masonry(k, x, y, z, w, h, d, ROCK),
    pier(k, x, y0, y1, w, d) { const n = Math.max(1, Math.round((y1 - Math.max(y0, 0)) / 9)), a = Math.max(y0, 0); if (y0 < 0) masonry(k, x, y0, 0, w * 1.3, -y0 + 0.4, d * 1.25, ROCK, 1.3); for (let i = 0; i < n; i++) { const H = (y1 - a) / n, W = w * (1.12 - 0.12 * i), D = d * (1.1 - 0.1 * i); masonry(k, x, a + i * H, 0, W, H, D, ROCK); k.use(COPPER); for (const e of side) for (const f of [0.32, 0.72]) k.block(x + e * (W / 2 + 0.04), a + (i + f) * H, 0, 0.1, 0.28, D * 0.8, 0.03); if (k.fine) { k.use(WARM); k.block(x, a + (i + 0.45) * H, -D / 2 - 0.06, 0.2, 1.5, 0.05, 0.01); } roof(k, x, a + (i + 1) * H, W, D); } },
    girder(k, x0, x1, y, h, d) { const L = x1 - x0, cx = (x0 + x1) / 2, n = Math.max(4, Math.round(L / 2.6)); k.use(GIRDER); for (const z of side) { k.at(cx, y + 0.3, z * d * 0.36); k.box(L, 0.6, 0.55, 0.06, 1); k.pop(); k.at(cx, y + h - 0.25, z * d * 0.36); k.box(L, 0.42, 0.45, 0.05, 1); k.pop(); } for (let i = 0; i <= n; i++) { const x = x0 + i * L / n; k.use(FRAME); for (const z of side) { k.at(x, y + h / 2, z * d * 0.36); k.box(0.34, h - 0.5, 0.34, 0.04, 1); k.pop(); } if (i < n) for (const z of side) k.beam(v3(x, y + 0.55, z * d * 0.36), v3(x + L / n, y + h - 0.45, z * d * 0.36), 0.2); k.use(COPPER); k.at(x, y + 0.3, 0); k.box(0.2, 0.74, d * 0.72 + 0.66, 0.03, 1); k.pop(); } roof(k, cx, y + h, L, d * 0.8); },
    leaf(k, w, h) { const n = Math.max(4, Math.round(w / 0.62)); for (let i = 0; i < n; i++) { k.use(i % 3 ? GIRDER : FRAME); k.at(-w / 2 + (i + 0.5) * w / n, h / 2, (i % 2) * 0.06); k.box(w / n - 0.03, h, 0.8, 0.05, 1); k.pop(); } k.use(COPPER); for (const y of [0.14, 0.42, 0.7, 0.93]) { k.at(0, h * y, 0); k.box(w + 0.05, 0.42, 1.06, 0.04, 1); k.pop(); if (k.fine) for (let i = 0; i < n; i++) for (const z of side) k.bolt(v3(-w / 2 + (i + 0.5) * w / n, h * y, z * 0.53), v3(0, 0, z), 0.09); } },
    beam(k, x0, x1) { k.use(GIRDER); k.at((x0 + x1) / 2, 0, 0); k.box(x1 - x0, 1.9, 1.15, 0.16, 2); k.pop(); const n = Math.max(3, Math.round((x1 - x0) / 1.9)); for (let i = 0; i < n; i++) { const x = x0 + (i + 0.5) * (x1 - x0) / n; k.use(i % 2 ? RED : CREAM); k.at(x, 0, 0); k.box((x1 - x0) / n * 0.62, 2.12, 1.28, 0.05, 1); k.pop(); k.use(COPPER); k.at(x + (x1 - x0) / n * 0.42, 0, 0); k.box(0.24, 2.5, 1.36, 0.04, 1); k.pop(); } },
    stone(k, l, i) { k.use(ROCK[i % 3]); k.box(l - 0.05, 1.7 + (i % 2) * 0.22, 2.2, 0.07, 1); if (i % 6 === 3) { k.use(COPPER); k.at(0, 0.05, 0); k.box(0.3, 2.06, 2.36, 0.04, 1); k.pop(); } },
  };
})();

// ---------------------------------------------------------------- 3 malastare: vessels and riveted pipe, yellow ladders, hand wheels
const malastare = ((): Tongue => {
  const OLIVE = stuff(0x7f7f56, 0.55, 0), RUST = stuff(0x84543a, 0.75, 0), CREAM = stuff(0xc6bf9c, 0.5, 0), PIPE = stuff(0x9c9a8c, 0.42, 1), YELLOW = stuff(0xcfa93c, 0.55, 0), BLACK = stuff(0x26261f, 0.7, 0), MOSS = stuff(0x76764f, 0.58, 0), DRAB = stuff(0x88875f, 0.54, 0), plates: Clad = { tints: [OLIVE, MOSS, DRAB, OLIVE, MOSS, DRAB, OLIVE, RUST], big: 2.8, things: 0.2 };
  const wheel = (k: Works, x: number, y: number, z: number, r: number, s: number) => { k.at(x, y, z); k.use(RUST); k.torus(r, r * 0.09, 0, 28, 7); for (let i = 0; i < 5; i++) { const a = i * PI * 0.4; k.bar(v3(0, 0, s * 0.05), v3(Math.cos(a) * r, Math.sin(a) * r, 0), r * 0.055, 6); } k.pop(); k.use(PIPE); k.bar(v3(x, y, z - s * 0.6), v3(x, y, z + s * 0.12), r * 0.13, 9); };
  const pipe = (k: Works, x0: number, x1: number, y: number, z: number, r: number, m: Mat, step: number) => { k.use(m); k.tube([v3(x0, y, z), v3(x1, y, z)], r, 20); const n = Math.max(2, Math.round((x1 - x0) / step)); k.use(RUST); for (let i = 0; i <= n; i++) { k.at(x0 + i * (x1 - x0) / n, y, z, 0, PI / 2, 0); k.turn([[-0.11, r * 0.98], [-0.11, r * 1.13], [0.11, r * 1.13], [0.11, r * 0.98]], 24, 0.02); if (k.fine && i % 3 === 0) k.boltRing(r * 1.07, -0.11, 8, 0.06, -1); k.pop(); } };
  return {
    base: RUST, lamp: stuff(0xd8f08a, 0.5, 4, 0), frame: BLACK, warn: [YELLOW, BLACK], wall: (k, x, y, z, w, h, d) => { k.clad(x, y, z, w, h, d, plates); },
    pier(k, x, y0, y1, w, d, s) { const r = Math.min(w, d) * 0.56, a = Math.max(y0, 0.2); if (y0 < 0) { k.use(RUST); k.block(x, y0, 0, r * 2.5, a - y0 + 0.1, r * 2.5, 0.08); } k.vessel(x, a, 0, r, y1 - a, s > 0 ? OLIVE : CREAM, RUST, Math.max(2, Math.round((y1 - a) / 4))); k.ladder(x, a + 0.3, -r - 0.28, (y1 - a) * 0.9, 0, YELLOW); k.line([v3(x + s * (r + 0.4), a, 0.5), v3(x + s * (r + 0.4), y1 * 0.82, 0.5), v3(x + s * r * 0.4, y1 * 0.82 + 0.9, 0.5)], 0.18, PIPE, 0.7); if (k.fine) wheel(k, x, 3.2, -r - 0.42, 0.46, -1); },
    girder(k, x0, x1, y, h, d) { const two = d > 3.4, r = two ? Math.min(h * 0.36, d * 0.23) : Math.min(h * 0.44, d * 0.5); for (const z of two ? [-d * 0.25, d * 0.25] : [0]) pipe(k, x0, x1, y + r + 0.15, z, r, z > 0 ? CREAM : OLIVE, 3.1); k.use(YELLOW); const t = y + r * 2 + 0.3; k.at((x0 + x1) / 2, t, 0); k.box(x1 - x0, 0.12, Math.min(d * 0.7, 2.2), 0.02, 1); k.pop(); for (const z of side) k.rail([v3(x0, t, z * Math.min(d * 0.34, 1.05)), v3(x1, t, z * Math.min(d * 0.34, 1.05))], 1.0, YELLOW); k.line([v3(x0, t + 0.35, -d * 0.12), v3(x1, t + 0.35, -d * 0.12)], 0.12, PIPE, 0.5, 4); if (k.fine) for (const f of [0.3, 0.72]) wheel(k, x0 + (x1 - x0) * f, y + r, -d * (two ? 0.5 : 0.52) - 0.1, 0.42, -1); },
    leaf(k, w, h) { k.clad(0, 0, 0, w, h, 0.9, { ...plates, big: 3, things: 0, sides: '+z-z' }); k.use(YELLOW); for (const x of side) { k.at(x * (w / 2 - 0.25), h / 2, 0); k.box(0.5, h, 1.1, 0.05, 1); k.pop(); } for (const z of side) { wheel(k, 0, h * 0.62, z * 0.78, Math.min(1.5, w * 0.24), z); k.use(PIPE); for (const x of side) k.bar(v3(x * 0.3, h * 0.62, z * 0.55), v3(x * (w / 2 - 0.4), h * 0.62, z * 0.55), 0.11, 8); } },
    beam(k, x0, x1) { pipe(k, x0, x1, 0, 0, 0.62, OLIVE, 1.7); const n = Math.max(3, Math.round((x1 - x0) / 1.7)); for (let i = 0; i < n; i++) { k.use(i % 2 ? YELLOW : BLACK); k.at(x0 + (i + 0.5) * (x1 - x0) / n, 0, 0, 0, PI / 2, 0); k.turn([[-0.52, 0.6], [-0.52, 0.72], [0.52, 0.72], [0.52, 0.6]], 24, 0.03); k.pop(); } for (const y of side) pipe(k, x0, x1, y * 1.0, 0, 0.2, PIPE, 3.4); },
    column(k) { k.up(0, 0, 0); k.use(OLIVE); k.turn([[0, 1.5], [0, 1.95], [4, 1.95], [4, 1.5]], 20, 0.02); k.use(RUST); k.turn([[1.84, 1.94], [1.84, 2.16], [2.16, 2.16], [2.16, 1.94]], 20, 0.03); k.pop(); k.use(PIPE); k.bar(v3(2.3, 0, 0.5), v3(2.3, 4, 0.5), 0.16, 7); },
    stone(k, l, i) { k.use(i % 7 === 3 ? RUST : OLIVE); k.at(0, 0, 0, 0, PI / 2, 0); k.turn([[-l / 2 - 0.04, 0.7], [-l / 2 - 0.04, 0.88], [l / 2 + 0.04, 0.88], [l / 2 + 0.04, 0.7]], 18, 0.02); if (i % 2) { k.use(RUST); k.turn([[-0.1, 0.86], [-0.1, 1.06], [0.1, 1.06], [0.1, 0.86]], 18, 0.02); if (k.fine && i % 6 === 1) k.boltRing(0.97, -0.1, 8, 0.07, -1); } k.pop(); if (i % 9 === 4) { k.use(YELLOW); k.at(0, 0, -0.95); k.box(l * 0.7, 0.5, 0.1, 0.02, 1); k.pop(); } },
  };
})();

// ---------------------------------------------------------------- 4 lava: fired tiles on black iron, light that comes from below
const lava = ((): Tongue => {
  const TILE = [stuff(0xb9aea0, 0.42, 2), stuff(0xa79a8b, 0.46, 2), stuff(0x8e8378, 0.5, 2), stuff(0x5b534d, 0.6, 2)], SOOT = stuff(0x34302e, 0.7, 1), ASH = stuff(0x4c4642, 0.62, 1), ORANGE = stuff(0xc45f28, 0.55, 0), HOT = stuff(0xff5414, 0.5, 4, 3), tiles: Clad = { tints: [TILE[0], TILE[1], TILE[2], TILE[1], TILE[3]], big: 1.25, gap: 0.07, things: 0, thick: 0.16 }, iron: Clad = { tints: [SOOT, ASH, SOOT], big: 3, things: 0.14, thick: 0.14 };
  return {
    base: SOOT, lamp: HOT, frame: SOOT, warn: [ORANGE, stuff(0x1f1c1b, 0.7, 0)], wall: (k, x, y, z, w, h, d) => { k.clad(x, y, z, w, h, d, iron); },
    pier(k, x, y0, y1, w, d) { const a = Math.max(y0, 0) + 3.4; k.use(SOOT); for (const e of side) for (const f of side) k.beam(v3(x + e * w * 0.62, y0, f * d * 0.62), v3(x + e * w * 0.42, a, f * d * 0.42), 0.42); for (const f of side) { k.bar(v3(x - w * 0.55, Math.max(y0, 0) + 0.3, f * d * 0.56), v3(x + w * 0.45, a, f * d * 0.44), 0.12, 6); k.bar(v3(x + w * 0.55, Math.max(y0, 0) + 0.3, f * d * 0.56), v3(x - w * 0.45, a, f * d * 0.44), 0.12, 6); } k.use(HOT); k.block(x, a - 0.12, 0, w * 0.8, 0.08, d * 0.8, 0.01); k.use(SOOT); k.block(x, a - 0.04, 0, w * 1.12, 0.3, d * 1.12, 0.04); const n = Math.max(2, Math.round((y1 - a) / 5)); for (let i = 0; i < n; i++) { const H = (y1 - a) / n, f = 1 - 0.16 * Math.sin(PI * (i + 0.5) / n * 0.9); k.clad(x, a + 0.26 + i * H, 0, w * f, H - 0.1, d * f, tiles); k.use(SOOT); k.block(x, a + 0.1 + (i + 1) * H, 0, w * f + 0.4, 0.24, d * f + 0.4, 0.03); } },
    girder(k, x0, x1, y, h, d) { const L = x1 - x0, cx = (x0 + x1) / 2, n = Math.max(4, Math.round(L / 2.4)); k.use(SOOT); for (const f of [0.12, h - 0.12]) { k.at(cx, y + f, 0); k.box(L, 0.24, d, 0.03, 1); k.pop(); } for (const z of side) { k.at(cx, y + h / 2, z * d * 0.3); k.box(L, h - 0.3, 0.16, 0.02, 1); k.pop(); } for (let i = 0; i <= n; i++) { k.use(i % 4 ? SOOT : ASH); k.at(x0 + i * L / n, y + h / 2, 0); k.box(0.16, h - 0.3, d * 0.94, 0.02, 1); k.pop(); } k.use(HOT); for (let i = 0; i < n; i += 2) { k.at(x0 + (i + 0.5) * L / n, y - 0.02, 0); k.box(L / n * 0.7, 0.05, d * 0.22, 0.01, 1); k.pop(); } k.use(ORANGE); const t = x0 + L * 0.22; k.block(t, y + h, 0, 2.2, 0.8, d * 0.7, 0.08); k.use(IRON); for (const e of side) for (const z of side) { k.at(t + e * 0.8, y + h + 0.05, z * d * 0.38, 0, 0, 0); k.turn([[-0.12, 0.02], [-0.12, 0.34], [0.12, 0.34], [0.12, 0.02]], 16, 0.03); k.pop(); } },
    leaf(k, w, h) { k.clad(0, 0, 0, w, h, 0.96, { ...iron, big: 3.4, sides: '+z-z' }); k.use(HOT); for (const z of side) for (const y of [0.3, 0.52, 0.74]) { k.at(0, h * y, z * 0.56); k.box(w * 0.7, 0.12, 0.06, 0.01, 1); k.pop(); } k.use(SOOT); for (const x of [-0.42, 0, 0.42]) { k.at(x * w, h / 2, 0); k.box(0.5, h, 1.3, 0.05, 1); k.pop(); } },
    stone(k, l, i) { k.use(SOOT); k.at(0, -0.2, 0); k.box(l + 0.02, 1.1, 1.7, 0.03, 1); k.pop(); k.use(TILE[i % 3]); k.at(0, 0.52, 0); k.box(l - 0.09, 0.4, 2.0, 0.05, 1); k.pop(); for (const z of side) { k.use(TILE[(i + 1) % 3]); k.at(0, 0.0, z * 0.92); k.box(l - 0.09, 0.86, 0.2, 0.04, 1); k.pop(); } if (i % 3 === 1) { k.use(HOT); k.at(0, -0.77, 0); k.box(l * 0.8, 0.05, 0.36, 0.01, 1); k.pop(); } },
  };
})();

// ---------------------------------------------------------------- 5 jungle: trunks, lashings, thatch, lanterns
const jungle = ((): Tongue => {
  const BARK = stuff(0x6e5a45, 0.94, 2), WOOD = stuff(0x8a6846, 0.84, 2), PALE = stuff(0xa98a63, 0.86, 2), ROPE = stuff(0xa38d62, 0.94, 3), LEAF = stuff(0x5b7a3a, 0.9, 3), S1 = stuff(0xc98b3a, 0.9, 3), S2 = stuff(0x3f7d6a, 0.9, 3), STONE = [stuff(0x8b8772, 0.88, 2), stuff(0x7a7762, 0.88, 2), stuff(0x99947d, 0.88, 2)];
  const lash = (k: Works, x: number, y: number, z: number, r: number, along = false) => { k.use(ROPE); k.at(x, y, z, along ? 0 : PI / 2, along ? PI / 2 : 0, 0); for (let i = 0; i < (k.fine ? 4 : 1); i++) { k.turn([[-0.22 + i * 0.12, r], [-0.22 + i * 0.12, r + 0.07], [-0.12 + i * 0.12, r + 0.07], [-0.12 + i * 0.12, r]], 18, 0.03); } k.pop(); };
  return {
    base: STONE[1], frame: WOOD, warn: [S1, BARK], wall: (k, x, y, z, w, h, d) => { const n = Math.max(3, Math.round(w / 0.5)); for (let i = 0; i < n; i++) { k.use(i % 3 ? PALE : WOOD); k.bar(v3(x - w / 2 + (i + 0.5) * w / n, y, z), v3(x - w / 2 + (i + 0.5) * w / n, y + h, z), Math.min(d * 0.5, w / n * 0.5), 9); } k.use(ROPE); for (const f of [0.2, 0.8]) for (const e of side) k.bar(v3(x - w / 2, y + h * f, z + e * d * 0.5), v3(x + w / 2, y + h * f, z + e * d * 0.5), 0.07, 6); },
    pier(k, x, y0, y1, w, d, s) { const a = Math.max(y0, 0); masonry(k, x, y0 - 0.2, 0, w * 1.5, a - y0 + 1.2, d * 1.5, STONE, 1.3, 0.16); for (let i = 0; i < 3; i++) { const t = i * 2.094 + s, r = Math.min(w, d) * 0.3, q = (y: number, f: number) => v3(x + Math.cos(t + f * 0.9) * w * 0.3, y, Math.sin(t + f * 0.9) * d * 0.3); k.use(i ? WOOD : BARK); k.tube([q(y0, 0), q(a + (y1 - a) * 0.35, 0.35), q(a + (y1 - a) * 0.7, 0.7), q(y1 + 0.8, 1)], f => r * (1.15 - 0.35 * f), 11); } for (let i = 1; i < 5; i++) lash(k, x, a + (y1 - a) * i / 5, 0, Math.min(w, d) * 0.62); k.use(LEAF); k.up(x, y1 + 0.5, 0); k.turn([[-0.2, 0.05], [-0.25, w * 1.05], [0.05, w], [0.9, w * 0.45], [1.7, 0.04]], 16, 0.05); k.pop(); if (k.fine) { k.use(ROPE); k.bar(v3(x - s * w * 0.7, 8.4, 0), v3(x - s * w * 0.7, 7.2, 0), 0.03, 5); k.use(WARM); k.at(x - s * w * 0.7, 6.95, 0); k.box(0.34, 0.5, 0.34, 0.12, 1); k.pop(); } },
    girder(k, x0, x1, y, h, d) { const r = Math.min(0.42, h * 0.2), L = x1 - x0, n = Math.max(3, Math.round(L / 3.2)), sag = 0.25; k.use(WOOD); for (const z of [-d * 0.3, 0, d * 0.3]) k.tube([v3(x0, y + r + 0.1 + sag, z), v3(x0 + L * 0.3, y + r + 0.05, z), v3(x1 - L * 0.3, y + r + 0.05, z), v3(x1, y + r + 0.1 + sag, z)], r, 10); for (let i = 0; i <= n; i++) { const x = x0 + i * L / n; k.use(ROPE); k.at(x, y + r + 0.1, 0); k.box(0.5, r * 2.3, d * 0.6 + r * 2.3, r * 0.6, 1); k.pop(); k.use(WOOD); for (const z of side) k.bar(v3(x, y + r, z * d * 0.32), v3(x, y + h, z * d * 0.32), 0.1, 7); } k.use(ROPE); for (const z of side) for (const f of [0.6, 0.94]) k.cable(v3(x0, y + h * f, z * d * 0.32), v3(x1, y + h * f, z * d * 0.32), 0.2, 0.055, 18); for (let i = 0; i < n; i += 2) { const x = x0 + (i + 0.5) * L / n; k.sail([v3(x - 1.4, y + h, d * 0.32), v3(x + 1.4, y + h, d * 0.32), v3(x + 1.4, y + h + 0.5, -d * 0.32), v3(x - 1.4, y + h + 0.5, -d * 0.32)], 0.2, (i / 2) % 2 ? S1 : S2, 0.6, 7); } },
    beam(k, x0, x1) { k.use(BARK); k.tube([v3(x0, 0, 0), v3((x0 + x1) / 2, 0.06, 0), v3(x1, 0, 0)], f => 0.66 - 0.1 * f, 13); const n = Math.max(3, Math.round((x1 - x0) / 2)); for (let i = 0; i < n; i++) lash(k, x0 + (i + 0.5) * (x1 - x0) / n, 0, 0, 0.68, true); },
    column(k) { for (let j = 0; j < 4; j++) { const a = j * PI / 2 + 0.4; k.use(j % 2 ? WOOD : BARK); k.tube([v3(Math.cos(a) * 1.05, 0, Math.sin(a) * 1.05), v3(Math.cos(a + 0.3) * 1.05, 4, Math.sin(a + 0.3) * 1.05)], 0.86, 9, { cap: false }); } lash(k, 0, 2, 0, 1.9); },
    stone(k, l, i) { const a = i * 1.7; for (let j = 0; j < 3; j++) { const t = a * 0.32 + j * 2.094, r = 0.42 - 0.05 * j; k.use(j ? WOOD : BARK); const y = Math.sin(t) * 0.5, z = Math.cos(t) * 0.6, u = (a + 1.7) * 0.32 + j * 2.094; k.tube([v3(-l / 2 - 0.08, y, z), v3(l / 2 + 0.08, Math.sin(u) * 0.5, Math.cos(u) * 0.6)], r, 9, { cap: false }); } if (i % 5 === 2) lash(k, 0, 0, 0, 1.02, true); if (i % 4 === 1) { k.use(LEAF); k.at((k.dice() - 0.5) * l, 0.75, (k.dice() - 0.5) * 1.2, k.dice() - 0.5, k.dice() * 6, k.dice() - 0.5); k.box(0.9, 0.24, 0.7, 0.1, 1); k.pop(); } },
  };
})();

// ---------------------------------------------------------------- 6 ocean: tusks and ribs, pearl skin between green metal
const aquilaris = ((): Tongue => {
  const LIME = stuff(0xd9d5c6, 0.7, 2), PEARL = stuff(0xc7d3cf, 0.42, 0), GREEN = stuff(0x6e9a90, 0.5, 1), BLUE = stuff(0x2f6f86, 0.5, 0), CORAL = stuff(0xe0935c, 0.6, 0);
  return {
    base: LIME, lamp: stuff(0xbfeef2, 0.5, 4, 0), frame: GREEN, warn: [CORAL, PEARL], wall: (k, x, y, z, w, h, d) => { k.use(PEARL); k.block(x, y, z, w, h, d * 0.8, 0.12); k.use(GREEN); const n = Math.max(2, Math.round(w / 1.6)); for (let i = 0; i <= n; i++) k.bar(v3(x - w / 2 + i * w / n, y, z - d * 0.42), v3(x - w / 2 + i * w / n, y + h, z - d * 0.42), 0.09, 7); },
    pier(k, x, y0, y1, w, d, s) { const a = Math.max(y0, 0); k.use(LIME); k.up(x + s * w * 0.4, 0, 0); k.turn([[y0, 0.02], [y0, w * 1.0], [a - 0.3, w * 1.0], [a + 0.5, w * 0.86], [a + 1.5, 0.02]], 30, 0.12); k.pop(); const H = y1 - a, p = (t: number, z: number, out: number) => v3(x + s * (out + w * 0.2 + w * 1.5 * Math.sin(PI * t) * (0.4 + 0.6 * (1 - t))) - s * w * 0.12 * t, a + 0.4 + H * t, z * (0.35 + 0.75 * t)); for (const [z, r, o] of [[-d * 0.36, 0.2, 0], [0, 0.3, 0.5], [d * 0.36, 0.2, 0]] as const) { k.use(GREEN); k.tube(Array.from({ length: 11 }, (_, i) => p(i / 10, z, o * w * 0.4)), t => r * w * (0.62 - 0.3 * t), 10); } k.use(PEARL); for (const f of [false, true]) k.grid(k.seg(14, 6), k.seg(20, 8), (u, v, g) => { const z = (u - 0.5) * d * 0.72, q = p(v, z, 0.2 * w * (1 - (u * 2 - 1) ** 2) + (f ? 0.05 : -0.05)); g.x = q.x; g.y = q.y; g.z = q.z; g.s = u * d; g.t = v * H; g.c = 0; g.e = 0; }, { flip: (s > 0) === f }); k.use(WARM); const q = p(1, 0, 0.1); k.at(q.x, q.y + 0.5, 0); k.box(0.3, 0.3, 0.3, 0.11, 1); k.pop(); },
    girder(k, x0, x1, y, h, d) { const L = x1 - x0, n = Math.max(5, Math.round(L / (k.fine ? 1.7 : 3.4))), up = (x: number) => 0.55 * Math.cos(((x - (x0 + x1) / 2) / L) * PI), line = (oy: number, z: number) => Array.from({ length: 13 }, (_, i) => { const x = x0 + i * L / 12; return v3(x, y + oy + up(x), z); }); k.use(GREEN); for (const z of side) { k.tube(line(0.25, z * d * 0.34), 0.2, 9); k.tube(line(h * 0.86, z * d * 0.2), 0.13, 8); } for (let i = 0; i <= n; i++) { const x = x0 + i * L / n, b = y + 0.25 + up(x); k.tube(Array.from({ length: 7 }, (_, j) => { const t = j / 6 * PI; return v3(x, b + Math.sin(t) * h * 0.72, Math.cos(t) * d * 0.4); }), 0.1, 7, { cap: false }); } k.use(PEARL); for (const f of [false, true]) k.grid(k.seg(40, 12), 8, (u, v, g) => { const x = x0 + u * L, t = (0.12 + v * 0.76) * PI, r = f ? 1.0 : 0.97; g.x = x; g.y = y + 0.25 + up(x) + Math.sin(t) * h * 0.74 * r; g.z = Math.cos(t) * d * 0.41 * r; g.s = u * L; g.t = v * 4; g.c = 0; g.e = 0; }, { flip: f }); },
    beam(k, x0, x1) { const L = x1 - x0; k.use(PEARL); k.at(x0, 0, 0, 0, -PI / 2, 0); k.turn([[0, 0.02], [0.05, 0.5], [L * 0.2, 0.95], [L * 0.55, 1.0], [L * 0.9, 0.72], [L, 0.02]], 26, 0.06, { mod: (t, _a, r) => r * (1 - 0.32 * Math.abs(Math.cos(t))) }); for (let i = 0; i < 4; i++) { const a = L * (0.16 + i * 0.22), r = [0.9, 1.03, 1.0, 0.86][i]; k.use(i % 2 ? BLUE : CORAL); k.turn([[a, r - 0.1], [a, r + 0.05], [a + L * 0.1, r + 0.05], [a + L * 0.1, r - 0.1]], 26, 0.02, { mod: (t, _a, q) => q * (1 - 0.32 * Math.abs(Math.cos(t))) }); } k.pop(); },
    column(k) { k.up(0, 0, 0); k.use(LIME); k.turn([[0, 1.5], [0, 1.9], [4, 1.9], [4, 1.5]], 32, 0.02, { mod: (t, _a, r) => r * (0.94 + 0.06 * Math.cos(t * 8)) }); k.use(GREEN); k.turn([[1.9, 1.86], [1.9, 2.06], [2.1, 2.06], [2.1, 1.86]], 20, 0.03); k.pop(); },
    stone(k, l, i) { k.use(PEARL); k.at(0, 0, 0, 0, PI / 2, 0); k.turn([[-l / 2 - 0.03, 0.5], [-l / 2 - 0.03, 0.82], [0, 0.98], [l / 2 + 0.03, 0.82], [l / 2 + 0.03, 0.5]], 16, 0.05); k.pop(); if (i % 2 === 0) { k.use(GREEN); k.at(-l / 2, 0, 0, 0, PI / 2, 0); k.torus(0.94, 0.11, 0, 20, 7); k.pop(); } if (i % 6 === 3) { k.use(WARM); k.at(0, -0.92, 0); k.box(0.4, 0.12, 0.3, 0.04, 1); k.pop(); } },
  };
})();

// ---------------------------------------------------------------- 7 moon: plates, hexagons, a little worn ochre
// (2027-01-01, plan step 2Q: yellow and black in a chequer on every edge made toys of the gates, and their lamps were the only blue ones left)
const oovo = ((): Tongue => {
  const PLATE = [stuff(0x787c81, 0.5, 1), stuff(0x6c7076, 0.53, 1), stuff(0x838689, 0.55, 1)], DUSK = stuff(0x3c4047, 0.6, 1), YELLOW = stuff(0xa0752f, 0.6, 0), BLACK = stuff(0x1d1e21, 0.7, 0), COLD = stuff(0xffe2c2, 0.5, 4, 0), wall: Clad = { tints: PLATE, big: 2.8, things: 0.2 };
  // A black beam between two steel trims, slanted bars of worn ochre let into both faces. (Blocks in a chequer read as toy bricks.)
  const edge = (k: Works, x: number, y: number, w: number, h: number, d: number) => {
    k.use(BLACK); k.at(x, y, 0); k.box(w, h, d * 0.97, 0.03, 1); k.pop(); const n = Math.max(4, Math.round(w / (h * 1.9))), step = w / n, wide = step * 0.3, LEAN = 0.62, long = (h - wide * Math.sin(LEAN)) / Math.cos(LEAN);
    k.use(YELLOW); for (const z of side) for (let i = 0; i < n; i++) { k.at(x - w / 2 + (i + 0.5) * step, y, z * d * 0.488, 0, 0, -LEAN); k.box(wide, long, 0.05, 0.01, 1); k.pop(); }
    k.use(DUSK); for (const s of side) { k.at(x, y + s * h * 0.5, 0); k.box(w, 0.11, d * 1.02, 0.03, 1); k.pop(); }
  };
  return {
    base: DUSK, lamp: COLD, frame: BLACK, warn: [YELLOW, BLACK], edge, wall: (k, x, y, z, w, h, d) => { k.clad(x, y, z, w, h, d, wall); },
    pier(k, x, y0, y1, w, d, s) { const r = Math.min(w, d) * 0.66, h = y1 - y0, rows = Math.max(3, Math.round(h / 2.6)), H = h / rows, ap = r * Math.cos(PI / 6); k.use(DUSK); k.prism(x, y0, 0, r * 0.94, h, 6, PI / 6); for (let f = 0; f < 6; f++) { const a = f * PI / 3; for (let j = 0; j < rows; j++) { k.at(x + Math.cos(a) * ap, y0 + (j + 0.5) * H, Math.sin(a) * ap, 0, PI / 2 - a, 0); k.use(k.pick(PLATE)); k.plate(r * 0.97, H - 0.08, 0.2, 0.04); if (k.fine && k.dice() < 0.2) { k.use(DUSK); k.at(0, 0, 0.14); k.box(r * 0.5, 0.5, 0.12, 0.03, 1); k.pop(); } k.pop(); } } k.use(COLD); k.at(x - s * (ap + 0.14), Math.max(y0, 0) + (y1 - Math.max(y0, 0)) * 0.5, 0); k.box(0.06, (y1 - Math.max(y0, 0)) * 0.66, 0.2, 0.02, 1); k.pop(); k.use(DUSK); k.prism(x, y1, 0, r * 1.12, 0.45, 6, PI / 6); },
    girder(k, x0, x1, y, h, d) { const L = x1 - x0, cx = (x0 + x1) / 2; k.clad(cx, y + 0.8, 0, L, h - 0.8, d * 0.9, { ...wall, big: 3.2, sides: '+z-z' }); edge(k, cx, y + 0.42, L, 0.8, d * 0.94); k.use(DUSK); const m = Math.max(3, Math.round(L / 4.6)); for (let i = 0; i <= m; i++) { k.at(x0 + i * L / m, y + h / 2 + 0.3, 0); k.box(0.46, h, d, 0.06, 1); k.pop(); } },
    // A pressure door: cushions of steel between ribs, a round lock in the middle and four rods that bolt it into its frame.
    leaf(k, w, h) {
      const y0 = 0.7, H = h - y0, W = w - 0.8, rows = Math.max(4, Math.round(H / 1.55)), cols = Math.max(3, Math.round(W / 2.6)), a = W / cols, b = H / rows, my = y0 + H * 0.5;
      k.use(DUSK); k.at(0, y0 + H / 2, 0); k.box(W, H, 0.5, 0.02, 1); k.pop();
      for (const z of side) {
        for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { k.use(PLATE[(i * 2 + j + (k.dice() > 0.7 ? 1 : 0)) % 3]); k.at(-W / 2 + (i + 0.5) * a, y0 + (j + 0.5) * b, z * 0.33, 0, z > 0 ? 0 : PI, 0); k.box(a - 0.22, b - 0.22, 0.2, 0.09, 2); k.pop(); }
        k.use(DUSK); for (let j = 1; j < rows; j++) { k.at(0, y0 + j * b, z * 0.4); k.box(W, 0.13, 0.22, 0.03, 1); k.pop(); }
        for (const x of side) { k.use(PLATE[2]); k.at(x * W * 0.3, my, z * 0.46); k.box(0.42, H, 0.24, 0.05, 1); k.pop(); }
        k.use(STEEL); const rod = (x0: number, y1: number, x1: number, y2: number) => k.bar(v3(x0, y1, z * 0.62), v3(x1, y2, z * 0.62), 0.13, 10); rod(-1.1, my, -w / 2 + 0.3, my); rod(1.1, my, w / 2 - 0.3, my); rod(0, my + 1.1, 0, h - 0.2); rod(0, my - 1.1, 0, y0 + 0.1);
        for (const [x, y] of [[-w * 0.36, my], [w * 0.36, my], [0, my + H * 0.33], [0, my - H * 0.3]]) { k.use(DUSK); k.at(x, y, z * 0.56); k.box(0.62, 0.62, 0.34, 0.07, 1); k.pop(); }
        k.at(0, my, z * 0.42, z * PI / 2, 0, 0); k.use(DUSK); k.prism(0, 0, 0, 1.34, 0.22, 28); k.use(PLATE[2]); k.prism(0, 0.2, 0, 1.08, 0.16, 28); k.use(BLACK); k.prism(0, 0.34, 0, 0.62, 0.1, 28); k.use(STEEL); k.prism(0, 0.42, 0, 0.26, 0.16, 6); for (let i = 0; i < 12; i++) k.prism(Math.cos(i * PI / 6) * 1.2, 0.2, Math.sin(i * PI / 6) * 1.2, 0.07, 0.07, 6); k.pop();
      }
      k.use(DUSK); for (const x of side) { k.at(x * (w / 2 - 0.2), h / 2, 0); k.box(0.4, h, 1.2, 0.04, 1); k.pop(); } k.at(0, h - 0.16, 0); k.box(w, 0.32, 1.16, 0.04, 1); k.pop();
    },
    stone(k, l, i) { k.use(PLATE[i % 3]); k.box(l - 0.05, 1.5, 1.9, 0.09, 1); k.use(i % 4 === 1 ? YELLOW : BLACK); for (const z of side) { k.at(0, -0.3, z * 0.98); k.box(l - 0.02, 0.42, 0.08, 0.01, 1); k.pop(); } if (i % 4 === 0) { k.use(DUSK); k.at(0, 0.1, 0); k.box(0.42, 1.74, 2.14, 0.05, 1); k.pop(); } if (i % 5 === 2) { k.use(COLD); k.at(0, -0.77, 0); k.box(l * 0.6, 0.05, 0.3, 0.01, 1); k.pop(); } },
  };
})();

// ---------------------------------------------------------------- 8 crystal: an expedition on the ice – insulated hulls between dark ribs, on blocks of cut ice
// (Until 2027-01-01 quilted cloth in orange, cream and navy: beside real ice it read as the tiles of a bathroom.)
const crystal = ((): Tongue => {
  const ICE = [stuff(0xa9c6d8, 0.16, 2), stuff(0x97b7cc, 0.2, 2), stuff(0xc0d6e2, 0.24, 2)], HULL = [stuff(0x9f9b8f, 0.62, 0), stuff(0x918e83, 0.66, 0), stuff(0xaaa698, 0.58, 0)], RIB = stuff(0x353b42, 0.58, 1), RUST = stuff(0x7e4630, 0.7, 0), SNOW = stuff(0xdde6ec, 0.92, 3), COLD = stuff(0xcfeaff, 0.5, 4, 0), wall: Clad = { tints: [HULL[0], HULL[1], HULL[2], HULL[0], HULL[1]], big: 2.4, things: 0.16 };
  const LEAN = 0.5;
  /** slanted bars of worn rust let into both faces of a dark beam */
  const bars = (k: Works, x: number, y: number, w: number, h: number, d: number) => { const n = Math.max(3, Math.round(w / (h * 1.8))), step = w / n, wide = step * 0.34, long = (h - wide * Math.sin(LEAN)) / Math.cos(LEAN); k.use(RUST); for (const z of side) for (let i = 0; i < n; i++) { k.at(x - w / 2 + (i + 0.5) * step, y, z * d * 0.5, 0, 0, -LEAN); k.box(wide, long, 0.05, 0.012, 1); k.pop(); } };
  /** snow the wind has left on a ledge: never one even board */
  const drift = (k: Works, x0: number, x1: number, y: number, d: number, h: number) => { const n = Math.max(2, Math.round((x1 - x0) / 2.3)), w = (x1 - x0) / n; k.use(SNOW); for (let i = 0; i < n; i++) { const t = h * (0.45 + 0.75 * k.dice()); k.at(x0 + (i + 0.5) * w, y + t * 0.3, (k.dice() - 0.5) * d * 0.14); k.box(w * 1.12, t, d * (0.74 + 0.2 * k.dice()), t * 0.48, 3); k.pop(); } };
  const icicles = (k: Works, x0: number, x1: number, y: number, z: number, step: number) => { if (!k.fine) return; k.use(ICE[2]); for (let x = x0; x < x1; x += step * (0.35 + 1.3 * k.dice())) { const l = 0.25 + 1.15 * k.dice() * k.dice(); k.up(x, y, z); k.turn([[-l, 0.008], [-l * 0.35, 0.045], [0, 0.1], [0, 0.0]], 7, 0); k.pop(); } };
  return {
    base: ICE[1], lamp: COLD, frame: RIB, warn: [RUST, HULL[2]], wall: (k, x, y, z, w, h, d) => masonry(k, x, y, z, w, h, d, ICE, 1.1, 0.05),
    edge(k, x, y, w, h, d) { k.use(RIB); k.at(x, y, 0); k.box(w, h, d * 0.97, 0.04, 1); k.pop(); bars(k, x, y, w, h * 0.86, d * 0.97); },
    pier(k, x, y0, y1, w, d, s) {
      const a = Math.max(y0, 0), f = a + 1.5, H = y1 - f, W = w * 0.96, D = d * 0.8, rows = Math.max(2, Math.round(H / 3.3)); masonry(k, x, y0, 0, w * 1.5, a - y0 + 1.6, d * 1.45, ICE, 1.0, 0.07);
      k.clad(x, f, 0, W, H, D, wall); k.use(RIB); for (const e of side) for (const z of side) { k.at(x + e * W * 0.5, f + H / 2, z * D * 0.5); k.box(0.34, H, 0.34, 0.06, 1); k.pop(); }
      for (let i = 0; i <= rows; i++) { k.at(x, f + i * H / rows, 0); k.box(W + 0.5, 0.3, D + 0.5, 0.06, 1); k.pop(); } k.use(RUST); k.at(x, f + H * (rows - 0.5) / rows, 0); k.box(W + 0.1, H / rows * 0.34, D + 0.1, 0.03, 1); k.pop();
      k.use(COLD); k.at(x - s * (W * 0.5 + 0.06), f + H * 0.42, 0); k.box(0.06, H * 0.56, 0.16, 0.02, 1); k.pop(); k.use(STEEL); for (const z of side) k.cable(v3(x + s * 0.4, y1 * 0.92, z * D * 0.5), v3(x + s * (w * 0.5 + 5.5), a - 0.4, z * 5), 0.25, 0.032, 8);
      drift(k, x - W * 0.62, x + W * 0.62, y1 + 0.15, D * 1.1, 0.55); k.use(RIB); k.bar(v3(x, y1, 0), v3(x, y1 + 1.5, 0), 0.07, 7); k.use(ALARM); k.at(x, y1 + 1.6, 0); k.box(0.3, 0.34, 0.3, 0.1, 1); k.pop();
    },
    girder(k, x0, x1, y, h, d) {
      const L = x1 - x0, cx = (x0 + x1) / 2, m = Math.max(3, Math.round(L / 4.4)); k.clad(cx, y + 0.5, 0, L, h - 0.5, d * 0.84, { ...wall, big: 3, sides: '+z-z' });
      k.use(RIB); k.at(cx, y + 0.3, 0); k.box(L, 0.6, d * 0.94, 0.05, 1); k.pop(); k.at(cx, y + h - 0.12, 0); k.box(L, 0.24, d * 0.96, 0.05, 1); k.pop(); for (let i = 0; i <= m; i++) { k.at(x0 + i * L / m, y + h / 2, 0); k.box(0.36, h, d * 0.95, 0.06, 1); k.pop(); }
      for (const z of side) { bars(k, cx, y + 0.3, L * 0.36, 0.46, d * 0.94 * (z > 0 ? 1 : 1)); icicles(k, x0 + 0.5, x1 - 0.5, y + 0.02, z * d * 0.45, 0.85); } k.use(COLD); for (let i = 0; i < m; i++) for (const z of side) { k.at(x0 + (i + 0.5) * L / m, y + h * 0.56, z * d * 0.435); k.box(L / m * 0.3, 0.1, 0.05, 0.02, 1); k.pop(); }
      drift(k, x0, x1, y + h, d * 0.9, 0.8);
    },
    // A sliding door: ribs in a herringbone that carry the cold of the leaf to its edge, a slit of light in the middle
    leaf(k, w, h) {
      const H = h - 0.5, half = w / 2 - 0.62, rows = Math.max(4, Math.round(H / 1.28)), b = H / rows, drop = half * Math.tan(LEAN * 0.62), long = half / Math.cos(LEAN * 0.62); k.use(RIB); k.at(0, h / 2, 0); k.box(w - 0.3, h - 0.1, 0.56, 0.03, 1); k.pop();
      for (const z of side) {
        for (let j = -Math.ceil(drop / b); j < rows; j++) for (const s of side) {
          const y = 0.35 + (j + 0.5) * b + drop * 0.5, lo = y - drop * 0.5, hi = y + drop * 0.5; if (lo < 0.35 || hi > h - 0.35) { const q = Math.min(1, Math.max(0, lo < 0.35 ? (hi - 0.35) / drop : (h - 0.35 - lo) / drop)); if (q < 0.22) continue; const x = lo < 0.35 ? s * (0.32 + half * (1 - q / 2)) : s * (0.32 + half * q / 2), cy = lo < 0.35 ? hi - drop * q / 2 : lo + drop * q / 2; k.use(HULL[(j + 20) % 3]); k.at(x, cy, z * 0.34, 0, 0, s * LEAN * 0.62); k.box(long * q - 0.06, b * 0.7, 0.2, 0.08, 2); k.pop(); continue; }
          k.use(j % 4 === 1 ? RUST : HULL[(j + 20 + (k.dice() > 0.7 ? 1 : 0)) % 3]); k.at(s * (0.32 + half / 2), y, z * 0.34, 0, 0, s * LEAN * 0.62); k.box(long - 0.06, b * 0.7, 0.2, 0.08, 2); k.pop();
        }
        k.use(RIB); k.at(0, h / 2, z * 0.4); k.box(0.64, h - 0.2, 0.3, 0.05, 1); k.pop(); k.use(COLD); k.at(0, h * 0.58, z * 0.555); k.box(0.13, h * 0.44, 0.04, 0.015, 1); k.pop();
      }
      k.use(RIB); for (const x of side) { k.at(x * (w / 2 - 0.17), h / 2, 0); k.box(0.34, h, 1.06, 0.05, 1); k.pop(); } for (const y of [0.15, h - 0.17]) { k.at(0, y, 0); k.box(w, 0.32, 1.1, 0.05, 1); k.pop(); }
    },
    beam(k, x0, x1) { const L = x1 - x0, cx = (x0 + x1) / 2, n = Math.max(3, Math.round(L / 2.4)); k.clad(cx, -0.84, 0, L, 1.68, 1.02, { ...wall, big: 2 }); k.use(RIB); for (const y of side) { k.at(cx, y * 0.94, 0); k.box(L, 0.3, 1.16, 0.05, 1); k.pop(); } for (let i = 0; i <= n; i++) { k.at(x0 + i * L / n, 0, 0); k.box(0.26, 2.06, 1.2, 0.05, 1); k.pop(); } for (let i = 0; i < n; i += 2) bars(k, x0 + (i + 0.5) * L / n, 0, L / n * 0.72, 1.1, 1.08); },
    stone(k, l, i) { k.use(ICE[i % 3]); k.box(l - 0.05, 1.5 + (i % 2) * 0.2, 2.0, 0.05, 1); if (i % 5 === 2) { k.use(RIB); k.at(0, 0.06, 0); k.box(0.42, 1.94, 2.3, 0.05, 1); k.pop(); k.use(i % 10 === 2 ? RUST : HULL[0]); k.at(0, 1.1, 0); k.box(0.7, 0.18, 2.36, 0.06, 1); k.pop(); } },
  };
})();

const TONGUES: Record<string, Tongue> = { desert, mesa: desert, ice, malastare, lava, jungle, aquilaris, oovo, crystal };
export const tongue = (theme: string): Tongue => TONGUES[theme] ?? desert;
export interface Piece { solid: THREE.BufferGeometry; cloth: THREE.BufferGeometry | null }
export const done = (k: Works): Piece => ({ solid: k.build(), cloth: k.cloth.tris ? k.cloth.build() : null });

/** A sign over a straight. `y0` = lowest point the race allows, `y1` = highest, `ground` = land under the left (+x) and right pier. */
export function buildGantry(o: { theme: string; span: number; y0: number; y1: number; ground: [number, number]; brand: number; dice: Dice; q: number }): Piece {
  const k = new Works(o.q, o.dice), L = tongue(o.theme), h = Math.min(1.5, o.span * 0.09), g = o.y0 + h + 0.35; for (const s of side) { k.foot(s * o.span, 0, 3, 3, Math.min(0.2, o.ground[s > 0 ? 0 : 1] + 0.3), o.ground[s > 0 ? 0 : 1], L.base); L.pier(k, s * o.span, Math.min(0.2, o.ground[s > 0 ? 0 : 1]), o.y1 + 0.2, 2.0, 2.0, s); }
  L.girder(k, -o.span, o.span, g, o.y1 - g, 1.8); for (const s of side) k.board(0, o.y0 + h / 2 + 0.12, s * 0.12, h * 8, rowOf('marke', o.brand), s > 0 ? 0 : PI, L.frame, s < 0);
  k.use(L.frame); for (const x of [-0.42, 0.42]) k.bar(v3(x * h * 8, o.y0 + h, 0), v3(x * h * 8, g + 0.4, 0), 0.08, 7);
  for (let i = 0; i < 4; i++) { const x = (i - 1.5) * h * 2.2; k.use(L.frame); k.bar(v3(x, g + 0.2, -0.7), v3(x, g - 0.1, -1.7), 0.05, 6); k.at(x, g - 0.18, -1.75, 0.5, 0, 0); k.box(0.5, 0.2, 0.3, 0.04, 1); k.pop(); k.use(WARM); k.at(x, g - 0.29, -1.72, 0.5, 0, 0); k.box(0.42, 0.03, 0.22, 0.01, 1); k.pop(); }
  return done(k);
}

/** The housing of the three sliding doors: two piers, the girder the doors vanish in, the rails between the bays. */
export function buildGate(o: { theme: string; span: number; bays: number[]; ground: [number, number]; /** height of the road edges where the road floats: a deck joins it to the piers */ deck?: [number, number]; low: number; top: number; dice: Dice; q: number }): Piece {
  const k = new Works(o.q, o.dice), L = tongue(o.theme); for (const s of side) { const g = o.ground[s > 0 ? 0 : 1]; L.pier(k, s * o.span, g, o.top, 3.5, 4.6, s); if (o.deck) { k.use(L.base); k.block(s * (o.span - 2.2), o.deck[s > 0 ? 0 : 1] - 2.3, 0, 6.5, 2.2, 5.6, 0.1); } }
  L.girder(k, -o.span - 1.2, o.span + 1.2, o.low, o.top - o.low, 4.9); for (const x of o.bays) { L.wall(k, x, o.low - 5.2, 0, 0.95, 5.4, 2.1); k.use(L.frame); for (const z of side) { k.at(x, o.low - 2.6, z * 1.12); k.box(0.3, 5.2, 0.14, 0.02, 1); k.pop(); } }
  return done(k);
}
/** One door, bottom at 0: the leaf, a striped shoe, two rods that go up into the housing. */
export function buildLeaf(o: { theme: string; w: number; h: number; dice: Dice; q: number }): Piece {
  const k = new Works(o.q, o.dice), L = tongue(o.theme); if (L.leaf) { k.at(0, 0.55, 0); L.leaf(k, o.w, o.h - 0.55); k.pop(); } else L.wall(k, 0, 0.55, 0, o.w, o.h - 0.55, 0.95);
  if (L.edge) L.edge(k, 0, 0.42, o.w, 0.62, 1.34); else { const n = Math.max(4, Math.round(o.w / 1.1)); for (let i = 0; i < n; i++) { k.use(L.warn[i % 2]); k.at(-o.w / 2 + (i + 0.5) * o.w / n, 0.42, 0); k.box(o.w / n - 0.02, 0.62, 1.34, 0.05, 1); k.pop(); } } k.use(STEEL); for (const x of [-0.3, 0.3]) k.bar(v3(x * o.w, o.h, 0), v3(x * o.w, o.h + 8.4, 0), 0.26, 10); return done(k);
}
/** What stands still of a rotor: plinth and post. */
export function buildPost(o: { theme: string; dice: Dice; q: number }): Piece {
  const k = new Works(o.q, o.dice), L = tongue(o.theme); k.use(L.base); k.up(0, 0, 0); k.turn([[-2.7, 0.02], [-2.7, 4.0], [0.0, 3.6], [0.35, 3.1], [0.85, 2.9], [0.85, 0.02]], 30, 0.1); k.pop(); L.pier(k, 0, 0.8, 7.7, 2.3, 2.3, 1); return done(k);
}
/** What turns: the drum and `arms` beams of `len` metres, round y = 1.9. */
export function buildArms(o: { theme: string; arms: number; len: number; dice: Dice; q: number }): Piece {
  const k = new Works(o.q, o.dice), L = tongue(o.theme); k.use(IRON); k.up(0, 1.05, 0); k.turn([[0, 1.2], [0, 2.4], [1.9, 2.4], [1.9, 1.2]], 30, 0.12); k.use(BRASS); for (const a of [0.35, 1.45]) k.turn([[a, 2.36], [a, 2.5], [a + 0.12, 2.5], [a + 0.12, 2.36]], 30, 0.02); k.pop();
  for (let i = 0; i < o.arms; i++) { k.at(0, 1.9, 0, 0, -(i / o.arms) * PI * 2, 0); if (L.beam) L.beam(k, 1.7, o.len - 0.7); else plank(k, L, 1.7, o.len - 0.7); tip(k, L, o.len - 0.6); k.pop(); } return done(k);
}
function plank(k: Works, L: Tongue, x0: number, x1: number) { L.wall(k, (x0 + x1) / 2, -1.1, 0, x1 - x0, 2.2, 1.05); const n = Math.max(3, Math.round((x1 - x0) / 1.5)); for (let i = 0; i < n; i++) { k.use(L.warn[i % 2]); for (const y of side) { k.at(x0 + (i + 0.5) * (x1 - x0) / n, y * 1.02, 0); k.box((x1 - x0) / n - 0.03, 0.46, 1.32, 0.05, 1); k.pop(); } } }
function tip(k: Works, L: Tongue, x: number) { k.use(L.warn[0]); k.at(x, 0, 0); k.box(1.2, 3.3, 1.8, 0.16, 2); k.pop(); k.use(L.warn[1]); for (const y of side) { k.at(x, y * 0.9, 0); k.box(1.28, 0.5, 1.88, 0.06, 1); k.pop(); } }
/** Post of a swing barrier, its foot on the ground, its head at `top`. */
export function buildStump(o: { theme: string; ground: number; edge: number; top: number; s: number; dice: Dice; q: number }): Piece { const k = new Works(o.q, o.dice), L = tongue(o.theme); k.foot(0, 0, 4.2, 4.2, o.edge + 0.15, o.ground, L.base); L.pier(k, 0, o.edge, o.top, 2.7, 2.7, o.s); return done(k); }
/** The barrier itself, from its post along `dir`. */
export function buildBoom(o: { theme: string; len: number; dir: number; dice: Dice; q: number }): Piece { const k = new Works(o.q, o.dice), L = tongue(o.theme); k.at(0, 0, 0, 0, o.dir > 0 ? 0 : PI, 0); if (L.beam) L.beam(k, 1.2, o.len + 0.7); else plank(k, L, 1.2, o.len + 0.7); tip(k, L, o.len + 1.2); k.pop(); return done(k); }
/** The slide the great stone rolls down: `lean` turns it towards the road. */
export function buildChute(o: { theme: string; x: number; s: number; ground: number; mast: [number, number]; dice: Dice; q: number }): Piece {
  const k = new Works(o.q, o.dice), L = tongue(o.theme), { x, s } = o; for (const [dx, y, z] of [[-2.5, 5.6, -2.7], [-2.5, 5.6, 2.7], [2.5, 3.3, -2.7], [2.5, 3.3, 2.7]]) { k.use(L.base); k.block(x + s * dx, o.ground, z, 1.8, Math.max(1, y - 1.2 - o.ground), 1.6, 0.1); k.use(L.frame); k.bar(v3(x + s * dx, y - 1.4, z), v3(x + s * dx, y, z), 0.3, 9); }
  k.at(x, 5.2, 0, 0, 0, -s * 0.48); L.wall(k, 0, -0.45, 0, 10, 0.8, 8.4); for (const z of side) { L.wall(k, 0, 0.2, z * 4.1, 10, 1.9, 0.7); const n = 7; for (let i = 0; i < n; i++) { k.use(L.warn[i % 2]); k.at(-5 + (i + 0.5) * 10 / n, 2.2, z * 4.1); k.box(10 / n - 0.03, 0.3, 0.86, 0.04, 1); k.pop(); } } k.pop();
  k.use(L.frame); k.bar(v3(o.mast[0], o.mast[1], -4.8), v3(o.mast[0], 9.6, -4.8), 0.24, 10); return done(k);
}

/** One course of a bridge pier, 4 m high, bottom at 0. */
/** What carries an elevated road from below: `strut` = a tube of 1 m along z with a flange at its end (stretched to its length), `rib` = an arch
 *  under the deck, x −1 … 1 from side to side (stretched to the width), its top at 0. */
export function buildSoffit(o: { theme: string; dice: Dice; q: number }): { strut: Piece; rib: Piece } {
  const L = tongue(o.theme), a = new Works(o.q, o.dice), b = new Works(o.q, o.dice), n = 24, low = (u: number) => -0.5 - 0.9 * u * u;
  a.use(STEEL); a.bar(v3(0, 0, -0.5), v3(0, 0, 0.5), 0.19, 8); a.use(IRON); a.at(0, 0, -0.485); a.box(0.62, 0.62, 0.02, 0.004, 1); a.pop();
  // (upright and level faces only: x is stretched to half the width of a road, a slanted tube would stick out by metres)
  for (let i = 0; i < n; i++) { const u = -1 + (i + 0.5) * 2 / n, y = low(u); b.use(L.base); b.at(u, y / 2, 0); b.box(2 / n, -y, 0.3, 0.001, 1); b.pop(); b.use(IRON); b.at(u, y, 0); b.box(2 / n, 0.17, 0.78, 0.001, 1); b.pop(); if (i % 4 === 1) { b.at(u, y / 2, 0); b.box(0.012, -y, 0.66, 0.001, 1); b.pop(); } }
  return { strut: done(a), rib: done(b) };
}
export function buildColumn(o: { theme: string; dice: Dice; q: number }): Piece { const k = new Works(o.q, o.dice), L = tongue(o.theme); if (L.column) L.column(k); else L.wall(k, 0, 0, 0, 3.9, 4, 3.9); return done(k); }
/** The frame round a tunnel mouth: segments along `at(t)` (0 … 1, from the right foot over the crown to the left one), legs down to `foot`. */
export function buildMouth(o: { theme: string; at: (t: number) => [number, number]; foot: number; dice: Dice; q: number }): Piece { const k = new Works(o.q, o.dice); frame(k, o); return done(k); }
function frame(k: Works, o: { theme: string; at: (t: number) => [number, number]; foot: number }, lamps = 0) {
  const L = tongue(o.theme), pts: [number, number][] = [], fine = 160; const raw = Array.from({ length: fine + 1 }, (_, i) => o.at(i / fine)); raw.unshift([raw[0][0], o.foot]); raw.push([raw[raw.length - 1][0], o.foot]);
  let total = 0; for (let i = 1; i < raw.length; i++) total += Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]); const n = Math.max(12, Math.round(total / 1.35)), step = total / n; let i = 1, left = 0, acc = 0; pts.push(raw[0]);
  while (pts.length <= n && i < raw.length) { const [ax, ay] = raw[i - 1], [bx, by] = raw[i], l = Math.hypot(bx - ax, by - ay); left = step * pts.length - acc; if (left <= l + 1e-6) pts.push([ax + (bx - ax) * left / l, ay + (by - ay) * left / l]); else { acc += l; i++; } }
  for (let j = 1; j < pts.length; j++) { const [ax, ay] = pts[j - 1], [bx, by] = pts[j]; k.at((ax + bx) / 2, (ay + by) / 2, 0, 0, 0, Math.atan2(by - ay, bx - ax) + PI); L.stone(k, Math.hypot(bx - ax, by - ay), j); if (lamps && j % lamps === Math.floor(lamps / 2) && Math.max(ay, by) > 2) { k.use(L.frame); k.at(0, -1.12, 0); k.box(0.7, 0.3, 0.9, 0.06, 1); k.pop(); k.use(L.lamp ?? WARM); k.at(0, -1.3, 0); k.box(0.56, 0.1, 0.74, 0.03, 1); k.pop(); } k.pop(); }
}
/** A checkpoint: an arch of the same stones across the open road, lamps on its inside. `ground` = land under the left (+x) and right foot. */
export function buildHoop(o: { theme: string; R: number; rise: number; ground: [number, number]; /** a floating road carries the arch itself: the height of its edges */ deck?: [number, number]; dice: Dice; q: number }): Piece {
  const k = new Works(o.q, o.dice), L = tongue(o.theme); frame(k, { theme: o.theme, at: t => [Math.cos(PI * t) * o.R, Math.sin(PI * t) * o.R * o.rise], foot: -0.4 }, 4);
  for (const s of side) { const i = s > 0 ? 0 : 1, g = o.ground[i]; k.foot(s * o.R, 0, 4.6, 5, Math.max(0.3, Math.min(1.4, g + 1.2)), g, L.base); if (o.deck) { k.use(L.base); k.block(s * (o.R - 3.2), o.deck[i] - 1.8, 0, 7.8, 1.35, 3.6, 0.1); } } return done(k);
}
