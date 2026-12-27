// Live instruments (plan step 3I). A panel is a set of flat faces in ONE mesh: backgrounds, bars, arcs, letters and digits. The numbers
// sit in a small array (`GaugeRig.v`) that the shader reads (gaugesMaterial.ts), so a frame costs one draw and no texture upload.
// Geometry, lettering and drive data only: no materials and no browser code, all of it runs in the node checks.
//
// Panel space, as the PILOT sees it: x to his right, y up, z towards him (metres). The pod flies along +z with +x on the pilot's LEFT
// (physics.ts), so the engine the code calls right (`hpR`, bank +1) stands on his left. Channels ending in 0 are his left, in 1 his right.
import * as THREE from 'three';

// ------------------------------------------------------------------ drive data
/** channels 0 … 13 run from 0 to 1 (bars, arcs, lamps), the rest are plain numbers for digits */
export const CH = {
  speed: 0, rpm0: 1, rpm1: 2, heat: 3, boost: 4, binder: 5, flap0: 6, flap1: 7, height: 8, hp0: 9, hp1: 10, hot: 11, cut: 12, hurt: 13,
  fault0: 14, fault1: 15, clock: 16, power: 17, kmh: 18, turns0: 19, turns1: 20, celsius: 21, bar: 22, metres: 23, link: 24, state0: 25, state1: 26, lap: 27,
  /** last hard knock, fading */ shock: 28, /** attitude of the cockpit, rad */ pitch: 29, roll: 30, /** distance on the running bands */ run: 31,
} as const;
export const CHANNELS = 32;
export type Channel = keyof typeof CH;

export interface GaugeInput {
  /** km/h */ kmh: number; throttle: number; boost: number; /** 1 = limit */ heat: number;
  /** condition of the banks by the names of the code, 1 = intact */ hpL: number; hpR: number;
  /** opening of the brake flaps, 0 … 1 */ flapL: number; flapR: number;
  /** metres over the ground */ height: number; lap: number; overheat: boolean; boostCut: boolean;
  /** nose up and right side down are positive, rad */ pitch?: number; roll?: number;
}
/** Condition below which an instrument begins to fail, and full failure. */
export const FAULT_FROM = 0.5, FAULT_FULL = 0.12;
const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);

/** Turns the state of the pod into what the instruments show: needles have mass, a damaged side trembles, warnings blink. */
export class GaugeRig {
  readonly v = new Float32Array(CHANNELS);
  private t = 0; private started = false; private lastSpeed = 0; private lastHp = 1;
  /** `full` = speed at the end of the scale, km/h */
  constructor(readonly full = 1000) {}
  private to(c: number, goal: number, dt: number, rate: number) { this.v[c] = this.started ? this.v[c] + (goal - this.v[c]) * (1 - Math.exp(-dt * rate)) : goal; }
  step(dt: number, s: GaugeInput) {
    const { v } = this, blink = Math.sin(this.t * 13) > -0.2 ? 1 : 0; this.t = (this.t + dt) % 3600; const t = this.t;
    const hp = [clamp(s.hpR), clamp(s.hpL)], flap = [s.flapR, s.flapL], thr = clamp(s.throttle), low = Math.min(hp[0], hp[1]);
    this.to(CH.kmh, Math.max(0, s.kmh), dt, 14); v[CH.speed] = clamp(v[CH.kmh] / this.full);
    for (const i of [0, 1]) {
      const fault = clamp((FAULT_FROM - hp[i]) / (FAULT_FROM - FAULT_FULL)), shiver = fault * (Math.sin(t * (31 + i * 5)) * 0.6 + Math.sin(t * (77 - i * 9)) * 0.4);
      this.to(CH.rpm0 + i, clamp((0.2 + 0.68 * thr + 0.12 * clamp(s.boost)) * (1 - 0.3 * fault)), dt, thr > v[CH.rpm0 + i] ? 5 : 3);
      const shown = clamp(v[CH.rpm0 + i] + shiver * 0.045); v[CH.turns0 + i] = Math.round(shown * 24000 / 100) * 100;
      this.to(CH.flap0 + i, clamp(flap[i]), dt, 24); this.to(CH.hp0 + i, hp[i], dt, 5); this.to(CH.fault0 + i, fault, dt, 6); v[CH.state0 + i] = Math.round(v[CH.hp0 + i] * 100);
    }
    this.to(CH.heat, clamp(s.heat / 1.15), dt, 4); v[CH.celsius] = Math.round(180 + v[CH.heat] * 1.15 * 860);
    this.to(CH.boost, clamp(0.12 * thr + 0.88 * s.boost), dt, 9); v[CH.bar] = 1 + 3.2 * v[CH.boost];
    const loose = clamp((0.55 - low) / 0.55); this.to(CH.binder, clamp((0.7 + 0.3 * thr) * (1 - 0.55 * loose) + loose * 0.12 * Math.sin(t * 23)), dt, 12); v[CH.link] = Math.round(v[CH.binder] * 100);
    this.to(CH.metres, clamp(s.height, 0, 99), dt, 11); v[CH.height] = clamp(v[CH.metres] / 6);
    v[CH.hot] = s.overheat || s.heat > 0.85 ? blink : 0; v[CH.cut] = s.boostCut ? blink : 0; v[CH.hurt] = low < 0.3 ? blink : 0;
    // a knock: speed that is gone from one picture to the next, or condition lost
    const pull = this.started && dt > 0 ? Math.abs(s.kmh - this.lastSpeed) / 3.6 / dt : 0, hit = Math.max((pull - 55) / 160, (this.lastHp - low) * 7); this.lastSpeed = s.kmh; this.lastHp = low;
    v[CH.shock] = clamp(Math.max(v[CH.shock] - dt * 0.38, hit)); this.to(CH.pitch, clamp(s.pitch ?? 0, -1.2, 1.2), dt, 9); this.to(CH.roll, clamp(s.roll ?? 0, -3.1, 3.1), dt, 11); v[CH.run] = (v[CH.run] + dt * v[CH.kmh] * 0.011) % 4096;
    v[CH.clock] = t; v[CH.lap] = s.lap; this.to(CH.power, 1, dt, 2.2); this.started = true;
  }
}

// ------------------------------------------------------------------ lettering
/* Strokes on a grid of 4 x 6, cut corners: "xy-xy-…" is one line, a blank starts the next. Drawn for this game. */
const STROKES: Record<string, string> = {
  A: '00-04-26-44-40 02-42', B: '00-06-36-45-44-33-03 33-42-41-30-00', C: '45-36-16-05-01-10-30-41', D: '00-06-36-45-41-30-00', E: '46-06-00-40 03-33', F: '46-06-00 03-33',
  G: '45-36-16-05-01-10-30-41-43-23', H: '00-06 40-46 03-43', I: '00-06', J: '36-31-20-10-01', K: '00-06 46-03-40', L: '06-00-40', M: '00-06-23-46-40', N: '00-06-40-46',
  O: '05-16-36-45-41-30-10-01-05', P: '00-06-36-45-44-33-03', Q: '05-16-36-45-41-30-10-01-05 22-40', R: '00-06-36-45-44-33-03 23-40', S: '45-36-16-05-04-13-33-42-41-30-10-01',
  T: '06-46 26-20', U: '06-01-10-30-41-46', V: '06-20-46', W: '06-10-23-30-46', X: '00-46 06-40', Y: '06-23-46 23-20', Z: '06-46-00-40',
  0: '05-16-36-45-41-30-10-01-05', 1: '04-26-20 00-40', 2: '05-16-36-45-44-00-40', 3: '05-16-36-45-44-33-42-41-30-10-01 13-33', 4: '30-36-02-42', 5: '46-06-04-34-43-41-30-10-01',
  6: '45-36-16-05-01-10-30-41-42-33-03', 7: '06-46-10', 8: '13-04-05-16-36-45-44-33-13-02-01-10-30-41-42-33', 9: '01-10-30-41-45-36-16-05-04-13-43',
  '.': '00-00', '-': '03-33', '/': '00-46', '%': '00-46 05-05 41-41', '°': '05-16-25-14-05', ':': '01-01 04-04', '+': '03-43 21-25',
  // signs of the Khepra, invented for this racer: lower-case letters stand for them
  a: '20-26 04-26-44 11-31', b: '03-26-43-20-03', c: '00-06-40 13-46', d: '20-23 05-23-45 00-40', e: '06-00-40-46 23-26', f: '03-43 16-10 36-30', g: '00-23-40 06-23-46 03-43', h: '26-03-20 26-43-20 23-23', i: '06-46-23-06 23-20',
};
/** the digits lie side by side: the shader counts from DIGIT0 on */
export const GLYPHS = ' 0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ.-/%°:+abcdefghi';
export const DIGIT0 = 1, ATLAS_COLS = 8, ATLAS_ROWS = 7, CELL_W = 32, CELL_H = 48;
/** grid units per cell, and where the grid starts inside it */
const UW = 5.8, UH = 8.7, OX = 0.9, OY = 1.35, GAP = 0.675;
/** part of a cell that one digit of a drum shows */
export const DRUM_UV = [(OX - GAP) / UW, (OY - 0.9) / UH, (4 + GAP + OX) / UW, (OY + 6.9) / UH] as const;
const lines = (c: string) => (STROKES[c] ?? '').split(' ').filter(Boolean).map(l => l.split('-').map(p => [Number(p[0]), Number(p[1])] as const));
const span = (c: string): [number, number] => { const xs = lines(c).flat().map(p => p[0]); return xs.length ? [Math.min(...xs), Math.max(...xs)] : [0, 2]; };

/** Distance field of all glyphs, one byte per texel: 128 = edge of a stroke, brighter = inside. Row 0 is the bottom. */
export function glyphAtlas() {
  const W = ATLAS_COLS * CELL_W, H = ATLAS_ROWS * CELL_H, out = new Uint8Array(W * H), half = 0.42;
  [...GLYPHS].forEach((c, i) => {
    const cx = (i % ATLAS_COLS) * CELL_W, cy = Math.floor(i / ATLAS_COLS) * CELL_H, segs = lines(c).flatMap(l => l.length === 1 || (l.length === 2 && l[0][0] === l[1][0] && l[0][1] === l[1][1]) ? [[l[0], l[0]]] : l.slice(1).map((p, k) => [l[k], p]));
    for (let y = 0; y < CELL_H; y++) for (let x = 0; x < CELL_W; x++) {
      const px = (x + 0.5) / CELL_W * UW - OX, py = (y + 0.5) / CELL_H * UH - OY; let d = 9;
      for (const [a, b] of segs) { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, k = l ? clamp(((px - a[0]) * dx + (py - a[1]) * dy) / l) : 0; d = Math.min(d, Math.hypot(px - a[0] - dx * k, py - a[1] - dy * k)); }
      out[(cy + y) * W + cx + x] = Math.round(clamp(0.5 + (half - d) / 1.8) * 255);
    }
  });
  return { data: out, width: W, height: H };
}

// ------------------------------------------------------------------ faces
/** What a face shows. BACK glass of a screen · GLYPH fixed letter · DIGIT one digit of a number · BAR grows along u · ARC sweeps clockwise ·
 *  CARD printed dial · NEEDLE its pointer · DRUM rolling digit · BALL attitude · CELL lights from a threshold on · MOON phase · SPIRAL band ·
 *  WAVE traces · TUBE column behind glass · GRID field of cells · BELT running marks · SPILL light of a display on its frame. */
export const FACE = { back: 0, glyph: 1, digit: 2, bar: 3, arc: 4, card: 5, needle: 6, drum: 7, ball: 8, cell: 9, moon: 10, spiral: 11, wave: 12, tube: 13, grid: 14, belt: 15, spill: 16, /** a line of light along an edge */ line: 17 } as const;
/** card stock */
export const PAPER = { black: 0, ivory: 1, enamel: 2, brass: 3 } as const;
/** pointer: tapered · broad arrow · hairline */
export const NEEDLE = { taper: 0, arrow: 1, hair: 2 } as const;
export const SHAPE = { box: 0, hex: 1, round: 2, diamond: 3 } as const;
/** main text · accent of the racer · quiet lettering · red · green */
export const TONE = { main: 0, accent: 1, quiet: 2, red: 3, green: 4 } as const;
export type Tone = keyof typeof TONE;
/** colour of a bar: one tone · green to red along its length (heat) · by its own value (condition) */
export type BarStyle = 'plain' | 'heat' | 'state';
const BAR_STYLE: Record<BarStyle, number> = { plain: 0, heat: 1, state: 2 };

interface Mark { tone?: Tone; /** which side's damage disturbs it: -1 pilot's left, 1 right, 0 both */ side?: -1 | 0 | 1; /** lights up with this channel */ gate?: Channel; /** printed instead of lit: 1 light ink, 2 dark ink; negative: wakes once the gate passes that level; other faces use it as their style */ w?: number; /** metres in front of the panel */ lift?: number }

/** Lettering is at least this high on a 1080 screen (79° camera), field of the letter with its margins. */
export const LEAST_PX = 15;
const PX = 1080 / 2 / Math.tan(79 / 360 * Math.PI);

export class GaugeSheet {
  /** the pilot's eye in the space of the panel's matrices: lettering grows until it can be read from there */ eye: THREE.Vector3 | null = null; private least = 0;
  private pos: number[] = []; private nor: number[] = []; private uv: number[] = []; private face: number[] = []; private ink: number[] = []; private scr: number[] = []; private idx: number[] = [];
  private m = new THREE.Matrix4(); private n = new THREE.Vector3(); private side: -1 | 0 | 1 = 0; private layer = 0;
  /** what is on the panel, for the checks: every channel somebody can read */ readonly shown = new Set<Channel>();
  /** A new screen: `m` places its middle in cockpit space, w × h metres. */
  screen(m: THREE.Matrix4, w: number, h: number, side: -1 | 0 | 1 = 0, deep = 1.4) {
    this.plane(m, side); this.layer = 0; this.quad(-w / 2, -h / 2, w / 2, h / 2, FACE.back, deep, w, h, {}); this.layer = 1; return this;
  }
  /** The same without glass: what follows stands free in the air (projection) or on a part of its own. */
  plane(m: THREE.Matrix4, side: -1 | 0 | 1 = 0) {
    this.m = m.clone(); this.n.set(0, 0, 1).transformDirection(m); this.side = side; this.layer = 1; this.least = 0; const e = m.elements;
    if (this.eye) { const see = this.eye.clone().sub(new THREE.Vector3(e[12], e[13], e[14])), d = see.length(), up = new THREE.Vector3(e[4], e[5], e[6]); see.divideScalar(d); this.least = LEAST_PX * 1.02 * d / (PX * 1.3 * up.addScaledVector(see, -up.dot(see)).length()); }
    return this;
  }
  /** height at which lettering is really drawn on the plane chosen last */
  fit(h: number) { return Math.max(h, this.least); }
  private quad(x0: number, y0: number, x1: number, y1: number, kind: number, ch: number, a: number, b: number, o: Mark, uv: [number, number, number, number] = [0, 0, 1, 1], turn = false) {
    const base = this.pos.length / 3, p = new THREE.Vector3(), z = o.lift ?? this.layer * 0.0006;
    for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
      const x = i ? x1 : x0, y = j ? y1 : y0; p.set(x, y, z).applyMatrix4(this.m); this.pos.push(p.x, p.y, p.z); this.nor.push(this.n.x, this.n.y, this.n.z);
      const u = turn ? j : i, v = turn ? 1 - i : j; this.uv.push(uv[0] + (uv[2] - uv[0]) * u, uv[1] + (uv[3] - uv[1]) * v);
      this.face.push(kind, ch, a, b); this.ink.push(TONE[o.tone ?? 'main'], o.side ?? this.side, o.gate ? CH[o.gate] : -1, o.w ?? 0); this.scr.push(x * 100, y * 100);
    }
    this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3); if (o.gate) this.shown.add(o.gate);
  }
  /** Width of a line of text with capitals `h` metres high. */
  static width(s: string, h: number) { const u = h / 6; let w = 0; for (const c of s) { const [a, b] = span(c); w += (b - a + 2 * GAP) * u; } return w; }
  /** Text with capitals `h` high standing on y; `at` = where x lies in it: 0 left end, 0.5 middle, 1 right end. */
  text(s: string, x: number, y: number, h: number, o: Mark & { at?: number } = {}) {
    h = this.fit(h);
    const u = h / 6; let px = x - GaugeSheet.width(s, h) * (o.at ?? 0);
    for (const c of s) { const [a, b] = span(c), w = (b - a + 2 * GAP) * u, i = GLYPHS.indexOf(c); if (i < 0) throw new Error(`no glyph "${c}"`); if (c !== ' ') this.glyph(px, y, a, b, u, FACE.glyph, 0, i, 0, o); px += w; }
    return this;
  }
  private glyph(px: number, y: number, a: number, b: number, u: number, kind: number, ch: number, fa: number, fb: number, o: Mark) {
    this.quad(px, y - 0.9 * u, px + (b - a + 2 * GAP) * u, y + 6.9 * u, kind, ch, fa, fb, o, [(a - GAP + OX) / UW, (OY - 0.9) / UH, (b + GAP + OX) / UW, (OY + 6.9) / UH]);
  }
  /** Number with `n` places before the point and `dec` after it; right end at x. Leading zeros stay dark. */
  digits(ch: Channel, x: number, y: number, h: number, n: number, dec = 0, o: Mark & { /** leaves out so many of the last places: 17900 → 179 */ ten?: number } = {}) {
    h = this.fit(h); const ten = o.ten ?? 0;
    const u = h / 6, w = (4 + 2 * GAP) * u; let px = x; this.shown.add(ch);
    for (let k = -dec; k < n; k++) { px -= w; this.glyph(px, y, 0, 4, u, FACE.digit, CH[ch], k + ten, k > 0 ? 1 : 0, o); if (k === -1) { px -= (2 * GAP) * u; this.glyph(px, y, 0, 0, u, FACE.glyph, 0, GLYPHS.indexOf('.'), 0, o); } }
    return this;
  }
  /** Bar that fills with a channel, in `n` segments (0 = without gaps); `up` stands it upright. */
  bar(ch: Channel, x0: number, y0: number, x1: number, y1: number, n: number, style: BarStyle = 'plain', o: Mark & { up?: boolean } = {}) { this.shown.add(ch); this.quad(x0, y0, x1, y1, FACE.bar, CH[ch], n, BAR_STYLE[style], o, undefined, o.up); return this; }
  /** Sweep of `turn` radians round (x, y), open at the bottom. */
  arc(ch: Channel, x: number, y: number, r: number, turn: number, n: number, o: Mark = {}) { this.shown.add(ch); this.quad(x - r, y - r, x + r, y + r, FACE.arc, CH[ch], n, turn, o, [-1, -1, 1, 1]); return this; }
  /** Printed dial with `n` main divisions; negative `n`: the card itself turns under a fixed mark. `w` = PAPER. */
  card(ch: Channel, x: number, y: number, r: number, turn: number, n: number, o: Mark = {}) { this.shown.add(ch); this.quad(x - r, y - r, x + r, y + r, FACE.card, CH[ch], turn, n, { ...o, lift: o.lift ?? 0 }, [-1, -1, 1, 1]); return this; }
  needle(ch: Channel, x: number, y: number, r: number, turn: number, kind: keyof typeof NEEDLE = 'taper', o: Mark = {}) { this.shown.add(ch); this.quad(x - r, y - r, x + r, y + r, FACE.needle, CH[ch], turn, NEEDLE[kind], { ...o, lift: o.lift ?? 0.006 }, [-1, -1, 1, 1]); return this; }
  /** Rolling digits, right end at x: `lowest` = decade of the last drum. */
  drum(ch: Channel, x: number, y: number, h: number, n: number, lowest = 0, o: Mark = {}) { this.shown.add(ch); const w = h * 0.66; for (let k = 0; k < n; k++) this.quad(x - (k + 1) * w, y, x - k * w - h * 0.03, y + h, FACE.drum, CH[ch], lowest + k, k ? 1 : 0, o); return this; }
  /** Attitude: a ball, or with `flat` a rectangle of that width to height. */
  ball(x: number, y: number, rx: number, ry = rx, flat = 0, o: Mark = {}) { this.shown.add('roll').add('pitch'); this.quad(x - rx, y - ry, x + rx, y + ry, FACE.ball, CH.roll, flat ? 1 : 0, flat || 1, o, [-1, -1, 1, 1]); return this; }
  /** One field that lights up once the channel passes `from`; `w`: 0 own colour, 1 by temperature, 2 by condition. */
  cell(ch: Channel, from: number, x: number, y: number, rx: number, ry: number, shape: keyof typeof SHAPE, o: Mark = {}) { this.shown.add(ch); this.quad(x - rx, y - ry, x + rx, y + ry, FACE.cell, CH[ch], from, SHAPE[shape], o, [-1, -1, 1, 1]); return this; }
  moon(ch: Channel, x: number, y: number, r: number, o: Mark = {}) { this.shown.add(ch); this.quad(x - r, y - r, x + r, y + r, FACE.moon, CH[ch], 0, 0, o, [-1, -1, 1, 1]); return this; }
  spiral(ch: Channel, x: number, y: number, r: number, turns: number, n: number, o: Mark = {}) { this.shown.add(ch); this.quad(x - r, y - r, x + r, y + r, FACE.spiral, CH[ch], turns, n, o, [-1, -1, 1, 1]); return this; }
  wave(ch: Channel, x0: number, y0: number, x1: number, y1: number, o: Mark = {}) { this.shown.add(ch); this.quad(x0, y0, x1, y1, FACE.wave, CH[ch], 0, 0, o); return this; }
  /** Glass tube with a column in it: `w` 0 glowing gas, 1 liquid. */
  tube(ch: Channel, x0: number, y0: number, x1: number, y1: number, o: Mark = {}) { this.shown.add(ch); this.quad(x0, y0, x1, y1, FACE.tube, CH[ch], 0, 0, o); return this; }
  grid(ch: Channel, x0: number, y0: number, x1: number, y1: number, cols: number, rows: number, o: Mark = {}) { this.shown.add(ch); this.quad(x0, y0, x1, y1, FACE.grid, CH[ch], cols, rows, o); return this; }
  /** Marks that run along with the speed, as bright as the channel is high. */
  belt(ch: Channel, x0: number, y0: number, x1: number, y1: number, n: number, dir: 1 | -1, o: Mark & { up?: boolean } = {}) { this.shown.add(ch); this.quad(x0, y0, x1, y1, FACE.belt, CH[ch], n, dir, o, undefined, o.up); return this; }
  /** Wall next to a display, lit by it: p0 p1 at the glass, p2 p3 at the outer edge (in the space of `m`). */
  spill(m: THREE.Matrix4, p0: number[], p1: number[], p2: number[], p3: number[]) {
    const base = this.pos.length / 3, q = [p0, p1, p2, p3].map(a => new THREE.Vector3(a[0], a[1], a[2]).applyMatrix4(m)), n = q[1].clone().sub(q[0]).cross(q[3].clone().sub(q[0])).normalize();
    q.forEach((p, i) => { this.pos.push(p.x, p.y, p.z); this.nor.push(n.x, n.y, n.z); this.uv.push(i === 1 || i === 2 ? 1 : 0, i > 1 ? 1 : 0); this.face.push(FACE.spill, 0, 0, 0); this.ink.push(0, 0, -1, 0); this.scr.push(0, 0); });
    this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3); return this;
  }
  /** A line of light along `pts` (space of the panel), `w` wide, lying across `up`. Its uv.x runs once along the whole line. */
  strand(pts: THREE.Vector3[], w: number, up: THREE.Vector3, ring = false) { // (`ring`: `up` is the middle of a circle, the line lies in its plane)
    let len = 0; const at = pts.map((p, i) => (len += i ? p.distanceTo(pts[i - 1]) : 0)), rise = up.clone(); const mid = up.clone(), h = new THREE.Vector3();
    for (let i = 1; i < pts.length; i++) {
      if (ring) up = rise.copy(pts[i - 1]).add(pts[i]).multiplyScalar(0.5).sub(mid).normalize(); h.copy(up).multiplyScalar(w / 2);
      const base = this.pos.length / 3, a = pts[i - 1], b = pts[i], n = b.clone().sub(a).cross(up).normalize(); if (this.eye && n.dot(this.eye.clone().sub(a)) < 0) n.negate();
      for (const [q, k, u] of [[a, -1, at[i - 1]], [b, -1, at[i]], [b, 1, at[i]], [a, 1, at[i - 1]]] as const) { this.pos.push(q.x + h.x * k, q.y + h.y * k, q.z + h.z * k); this.nor.push(n.x, n.y, n.z); this.uv.push(u / len, k > 0 ? 1 : 0); this.face.push(FACE.line, 0, len, 0); this.ink.push(1, 0, -1, 0); this.scr.push(0, 0); }
      const flip = b.clone().sub(a).cross(up).dot(n) < 0; if (flip) this.idx.push(base, base + 2, base + 1, base, base + 3, base + 2); else this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
    return this;
  }
  build() {
    const g = new THREE.BufferGeometry(), f = (name: string, a: number[], n: number) => g.setAttribute(name, new THREE.Float32BufferAttribute(a, n));
    f('position', this.pos, 3); f('normal', this.nor, 3); f('uv', this.uv, 2); f('aFace', this.face, 4); f('aInk', this.ink, 4); f('aScr', this.scr, 2); g.setIndex(this.idx); g.computeBoundingSphere(); g.computeBoundingBox();
    g.userData.shown = [...this.shown]; return g;
  }
}
/** Place of a screen in cockpit space: middle, tilt back from upright, turn towards the pilot's left (+) or right (-). */
export function screenAt(at: THREE.Vector3, tilt: number, turn = 0) {
  return new THREE.Matrix4().makeRotationY(Math.PI + turn).multiply(new THREE.Matrix4().makeRotationX(-tilt)).setPosition(at);
}
