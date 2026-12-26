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
} as const;
export const CHANNELS = 28;
export type Channel = keyof typeof CH;

export interface GaugeInput {
  /** km/h */ kmh: number; throttle: number; boost: number; /** 1 = limit */ heat: number;
  /** condition of the banks by the names of the code, 1 = intact */ hpL: number; hpR: number;
  /** opening of the brake flaps, 0 … 1 */ flapL: number; flapR: number;
  /** metres over the ground */ height: number; lap: number; overheat: boolean; boostCut: boolean;
}
/** Condition below which an instrument begins to fail, and full failure. */
export const FAULT_FROM = 0.5, FAULT_FULL = 0.12;
const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);

/** Turns the state of the pod into what the instruments show: needles have mass, a damaged side trembles, warnings blink. */
export class GaugeRig {
  readonly v = new Float32Array(CHANNELS);
  private t = 0; private started = false;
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
};
/** the digits lie side by side: the shader counts from DIGIT0 on */
export const GLYPHS = ' 0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ.-/%°:+';
export const DIGIT0 = 1, ATLAS_COLS = 8, ATLAS_ROWS = 6, CELL_W = 32, CELL_H = 48;
/** grid units per cell, and where the grid starts inside it */
const UW = 5.8, UH = 8.7, OX = 0.9, OY = 1.35, GAP = 0.675;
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
/** What a face shows. BACK glass of a screen · GLYPH fixed letter · DIGIT one digit of a number · BAR grows along u · ARC sweeps clockwise. */
export const FACE = { back: 0, glyph: 1, digit: 2, bar: 3, arc: 4 } as const;
/** main text · accent of the racer · quiet lettering · red · green */
export const TONE = { main: 0, accent: 1, quiet: 2, red: 3, green: 4 } as const;
export type Tone = keyof typeof TONE;
/** colour of a bar: one tone · green to red along its length (heat) · by its own value (condition) */
export type BarStyle = 'plain' | 'heat' | 'state';
const BAR_STYLE: Record<BarStyle, number> = { plain: 0, heat: 1, state: 2 };

interface Mark { tone?: Tone; /** which side's damage disturbs it: -1 pilot's left, 1 right, 0 both */ side?: -1 | 0 | 1; /** lights up with this channel */ gate?: Channel }

export class GaugeSheet {
  private pos: number[] = []; private nor: number[] = []; private uv: number[] = []; private face: number[] = []; private ink: number[] = []; private scr: number[] = []; private idx: number[] = [];
  private m = new THREE.Matrix4(); private n = new THREE.Vector3(); private side: -1 | 0 | 1 = 0; private layer = 0;
  /** what is on the panel, for the checks: every channel somebody can read */ readonly shown = new Set<Channel>();
  /** A new screen: `m` places its middle in cockpit space, w × h metres. */
  screen(m: THREE.Matrix4, w: number, h: number, side: -1 | 0 | 1 = 0) {
    this.m = m.clone(); this.n.set(0, 0, 1).transformDirection(m); this.side = side; this.layer = 0; this.quad(-w / 2, -h / 2, w / 2, h / 2, FACE.back, 0, w, h, {}); this.layer = 1; return this;
  }
  private quad(x0: number, y0: number, x1: number, y1: number, kind: number, ch: number, a: number, b: number, o: Mark, uv: [number, number, number, number] = [0, 0, 1, 1], turn = false) {
    const base = this.pos.length / 3, p = new THREE.Vector3(), z = this.layer * 0.0006;
    for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
      const x = i ? x1 : x0, y = j ? y1 : y0; p.set(x, y, z).applyMatrix4(this.m); this.pos.push(p.x, p.y, p.z); this.nor.push(this.n.x, this.n.y, this.n.z);
      const u = turn ? j : i, v = turn ? 1 - i : j; this.uv.push(uv[0] + (uv[2] - uv[0]) * u, uv[1] + (uv[3] - uv[1]) * v);
      this.face.push(kind, ch, a, b); this.ink.push(TONE[o.tone ?? 'main'], o.side ?? this.side, o.gate ? CH[o.gate] : -1, 0); this.scr.push(x * 100, y * 100);
    }
    this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3); if (o.gate) this.shown.add(o.gate);
  }
  /** Width of a line of text with capitals `h` metres high. */
  static width(s: string, h: number) { const u = h / 6; let w = 0; for (const c of s) { const [a, b] = span(c); w += (b - a + 2 * GAP) * u; } return w; }
  /** Text with capitals `h` high standing on y; `at` = where x lies in it: 0 left end, 0.5 middle, 1 right end. */
  text(s: string, x: number, y: number, h: number, o: Mark & { at?: number } = {}) {
    const u = h / 6; let px = x - GaugeSheet.width(s, h) * (o.at ?? 0);
    for (const c of s) { const [a, b] = span(c), w = (b - a + 2 * GAP) * u, i = GLYPHS.indexOf(c); if (i < 0) throw new Error(`no glyph "${c}"`); if (c !== ' ') this.glyph(px, y, a, b, u, FACE.glyph, 0, i, 0, o); px += w; }
    return this;
  }
  private glyph(px: number, y: number, a: number, b: number, u: number, kind: number, ch: number, fa: number, fb: number, o: Mark) {
    this.quad(px, y - 0.9 * u, px + (b - a + 2 * GAP) * u, y + 6.9 * u, kind, ch, fa, fb, o, [(a - GAP + OX) / UW, (OY - 0.9) / UH, (b + GAP + OX) / UW, (OY + 6.9) / UH]);
  }
  /** Number with `n` places before the point and `dec` after it; right end at x. Leading zeros stay dark. */
  digits(ch: Channel, x: number, y: number, h: number, n: number, dec = 0, o: Mark = {}) {
    const u = h / 6, w = (4 + 2 * GAP) * u; let px = x; this.shown.add(ch);
    for (let k = -dec; k < n; k++) { px -= w; this.glyph(px, y, 0, 4, u, FACE.digit, CH[ch], k, k > 0 ? 1 : 0, o); if (k === -1) { px -= (2 * GAP) * u; this.glyph(px, y, 0, 0, u, FACE.glyph, 0, GLYPHS.indexOf('.'), 0, o); } }
    return this;
  }
  /** Bar that fills with a channel, in `n` segments (0 = without gaps); `up` stands it upright. */
  bar(ch: Channel, x0: number, y0: number, x1: number, y1: number, n: number, style: BarStyle = 'plain', o: Mark & { up?: boolean } = {}) { this.shown.add(ch); this.quad(x0, y0, x1, y1, FACE.bar, CH[ch], n, BAR_STYLE[style], o, undefined, o.up); return this; }
  /** Sweep of `turn` radians round (x, y), open at the bottom. */
  arc(ch: Channel, x: number, y: number, r: number, turn: number, n: number, o: Mark = {}) { this.shown.add(ch); this.quad(x - r, y - r, x + r, y + r, FACE.arc, CH[ch], n, turn, o, [-1, -1, 1, 1]); return this; }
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
