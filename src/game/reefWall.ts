// ===== Beds in the walls of the ocean world (step 2PH, 2027-01-02) =====
// The cliffs beside the two courses of Aquilaris were a smooth swelling sheet: beside a waterfall they looked like a cushion. Chalk and reef limestone lie in beds.
// Some stand back behind their neighbours, soft ones are washed out, and clefts run down through them. The wall only ever steps BACK from the road, so it never
// comes closer than what a racer hits, and at the height a racer flies at it stays within a hand's breadth of it.
const hash = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const soft = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const wave = (x: number, k: number) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return hash(i + k * 57.3) * (1 - u) + hash(i + 1 + k * 57.3) * u; };
/** rows of the wall's net: a bed is two metres thick, one row every sixty centimetres shows its edges */
export const BED_ROWS = (geometry: number) => (geometry >= 3 ? 47 : geometry === 2 ? 30 : 12);

/** How far the wall stands back at one point, m. `along` metres along the road, `y` height in the world (beds lie level from one cross-section to the next), `up` metres over the road. */
export function bedRelief(along: number, y: number, up: number, side: number): number {
  const tilt = 1.5 * (wave(along / 46, side + 3) - 0.5) + 0.5 * (wave(along / 11, side + 8) - 0.5), v = y + tilt, q = (v + 0.62 * Math.sin(v * 0.83 + side)) / 1.95, n = Math.floor(q), t = q - n;
  const back = (m: number) => hash(m * 3.17 + side * 0.7) * (0.45 + 1.1 * wave(along / 17 + m * 5.3, m * 0.37 + side)), bed = back(n - 1) + (back(n) - back(n - 1)) * soft(0, 0.2, t) + 0.16 * t;
  const cleft = soft(0.66, 0.94, wave(along / 8.5 + 0.12 * v, side * 4 + 21)) * (0.5 + 0.9 * wave(v / 5.5, along * 0.01 + 31)), grain = 0.34 * wave(along / 3.1 + v * 0.21, side + 44) + 0.2 * wave(v / 0.9, along * 0.05 + 47);
  return Math.max(0, 1.5 * bed + 1.5 * cleft + grain) * (0.16 + 0.84 * soft(4.5, 9.5, up));
}
