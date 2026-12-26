// ===== Lettering of the start areas (plan step 2G) =====
// Our own alphabet, drawn as strokes with cut corners, and brands that exist only here. Painted straight into a data texture: no font has
// to be loaded, and the checks in Node see the same picture as the game.
import * as THREE from 'three/webgpu';

type Stroke = [number, number, number, number];
/** strokes on a grid of 4 x 6, y upwards */
const S = (t: string): Stroke[] => t.split(' ').map(q => { const n = [...q].map(Number); return [n[0], n[1], n[2], n[3]]; });
const GLYPHS: Record<string, Stroke[]> = {
  A: S('0004 0426 2644 4440 0242'), B: S('0006 0636 3645 4543 4333 3303 3342 4241 4130 3000'), C: S('4636 3616 1605 0501 0110 1030 3040'), D: S('0006 0626 2644 4442 4220 2000'), E: S('4600 0006 0646 0333 0040'),
  F: S('0006 0646 0333'), G: S('4616 1605 0501 0110 1040 4043 4323'), H: S('0006 4046 0343'), I: S('2026'), J: S('4641 4130 3010 1001'), K: S('0006 0246 1340'), L: S('0600 0040'), M: S('0006 0623 2346 4640'), N: S('0006 0640 4046'),
  O: S('1636 3645 4541 4130 3010 1001 0105 0516'), P: S('0006 0636 3645 4543 4332 3202'), Q: S('1636 3645 4541 4130 3010 1001 0105 0516 2240'), R: S('0006 0636 3645 4543 4332 3202 2240'), S: S('4616 1605 0504 0413 1333 3342 4241 4130 3000'), T: S('0646 2620'),
  U: S('0601 0110 1030 3041 4146'), V: S('0602 0220 2042 4246'), W: S('0600 0023 2340 4046'), X: S('0046 0640'), Y: S('0624 2446 2420'), Z: S('0646 4600 0040'),
  0: S('1636 3645 4541 4130 3010 1001 0105 0516 1036'), 1: S('0426 2620 0040'), 2: S('0516 1636 3645 4543 4300 0040'), 3: S('0646 4623 2333 3342 4241 4130 3000'), 4: S('3036 3602 0242'), 5: S('4606 0603 0333 3342 4241 4130 3000'),
  6: S('4616 1604 0401 0110 1030 3041 4142 4233 3303'), 7: S('0646 4610'), 8: S('1636 3645 4544 4433 3313 1304 0405 0516 1302 0201 0110 1030 3041 4142 4233'), 9: S('4333 3303 0305 0516 1636 3645 4542 4230 3000'),
  '-': S('1333'), ':': S('2122 2425'), '/': S('0046'), '.': S('2021'),
};
/** Invented makers: engines, coolant, oil, bearings, lamps. */
export const BRANDS = ['VELUR ANTRIEBE', 'HALDENWERK', 'BRAMOS KUEHLUNG', 'TARRIK OELE', 'OHMTAL LAGER'];
/** The same letters on a canvas: `h` metres … pixels high, centred on (x, y), no wider than `room`. */
export function strokeText(c: CanvasRenderingContext2D, text: string, x: number, y: number, h: number, room = 1e9, bold = 0.95) {
  const u = Math.min(h / 6, room / (text.length * 5.6 - 1.6)), step = u * 5.6, x0 = x - (text.length * step - u * 1.6) / 2, y0 = y + u * 3; c.save(); c.strokeStyle = c.fillStyle; c.lineWidth = u * bold; c.lineCap = 'round'; c.beginPath();
  [...text].forEach((l, n) => { for (const [a, b, d, e] of GLYPHS[l] ?? []) { c.moveTo(x0 + n * step + a * u, y0 - b * u); c.lineTo(x0 + n * step + d * u, y0 - e * u); } }); c.stroke(); c.restore();
}
export const ROWS = 8, SIZE = 512;
export type Row = 'start' | 'ziel' | 'zeit' | 'marke' | 'streifen';
/** [u0, v0, width, height] of a row; brands are rows 2 … 6 */
export function rowOf(row: Row, n = 0): [number, number, number, number] { const k = row === 'start' ? 0 : row === 'ziel' ? 1 : row === 'streifen' ? 7 : row === 'zeit' ? 6 : 2 + (n % 4); return [0, k / ROWS, 1, 1 / ROWS]; }
/** width of a sign for its height */
export const RATIO = ROWS;

export interface Lettering { /** ground of the sign, its letters: 0 … 255 */ ground: [number, number, number]; ink: [number, number, number]; /** colour of the lit rows */ lit: [number, number, number]; stripe: [[number, number, number], [number, number, number]] }

function away(px: number, py: number, s: Stroke) { const dx = s[2] - s[0], dy = s[3] - s[1], t = Math.min(1, Math.max(0, ((px - s[0]) * dx + (py - s[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(px - s[0] - dx * t, py - s[1] - dy * t); }

/** rgb = colour, a = how much of it shines by itself */
export function signAtlas(o: Lettering, title: [string, string] = ['START', 'ZIEL']): THREE.DataTexture {
  const d = new Uint8Array(SIZE * SIZE * 4), h = SIZE / ROWS, lines = [title[0], title[1], ...BRANDS.slice(0, 4), '0:00.0  1/3', ''];
  lines.forEach((text, row) => {
    const lit = row < 2 || row === 6, unit = h / 9.4, step = unit * 5.6, wide = text.length * step - unit * 1.6, x0 = (SIZE - wide) / 2, y0 = (h - unit * 6) / 2, bold = lit ? 0.52 : 0.46;
    for (let y = 0; y < h; y++) for (let x = 0; x < SIZE; x++) {
      const i = ((row * h + y) * SIZE + x) * 4; let a = 0, c = o.ground, glow = 0;
      if (row === 7) { const q = ((x + y) / 32) % 2; c = q < 1 ? o.stripe[0] : o.stripe[1]; }
      else {
        const n = Math.floor((x - x0) / step), g = GLYPHS[text[n]]; if (g) { const px = (x - x0 - n * step) / unit, py = (y - y0) / unit; let m = 9; for (const s of g) m = Math.min(m, away(px, py, s)); a = Math.min(1, Math.max(0, (bold - m) * unit + 0.5)); }
        if (lit) glow = a; const rim = Math.min(x, SIZE - 1 - x, y, h - 1 - y); if (rim < 2) { a = lit ? 0.35 : 0.8; }
      }
      const ink = lit ? o.lit : o.ink; for (let k = 0; k < 3; k++) d[i + k] = c[k] + (ink[k] - c[k]) * a; d[i + 3] = glow * 255;
    }
  });
  const t = new THREE.DataTexture(d, SIZE, SIZE, THREE.RGBAFormat); t.name = 'Schilder'; t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; return t;
}
