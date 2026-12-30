// ===== The number at a point of the noise lattice, remembered (plan step 4C, 30.12.2026) =====
// Land, rim and walls ask the same value noise, and its number at a lattice point came from `Math.sin` every time: 15 of the 97 s it took to
// load the Boonta-Kessel. Neighbouring questions mostly fall into the same few cells, so the last answers are kept in one table (a newer point
// takes the place of an older one). What comes back is the very same double as before, bit by bit: `tools/ci/gleich.ts` compares whole courses.
const SIZE = 1 << 17, MASK = SIZE - 1;
const atX = new Int32Array(SIZE), atY = new Int32Array(SIZE), value = new Float64Array(SIZE).fill(NaN);

const fresh = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };

/** 0 … 1 for whole numbers x, y; anything else is worked out without the table. */
export function lattice(x: number, y: number): number {
  const i = x | 0, j = y | 0; if (i !== x || j !== y) return fresh(x, y);
  const h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263), k = (h ^ (h >>> 15)) & MASK;
  if (atX[k] === i && atY[k] === j) { const v = value[k]; if (v === v) return v; } // (NaN: nothing kept here yet)
  atX[k] = i; atY[k] = j; return value[k] = fresh(i, j);
}
