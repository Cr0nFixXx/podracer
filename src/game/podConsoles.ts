// The 26 consoles (plan step 3I): every racer has a workplace of its own. Parts have depth – cans, recessed screens, hoods, tubes, rails –
// and every instrument shows drive data (gauges.ts). Geometry only: no materials, no browser code.
//
// Desk space: seen from the pilot's eye, x to his right, y up, z ahead. A console is drawn at about 0.65 m and scaled by `u` towards the
// eye: the picture stays the same, only the place in the tub changes. Local frames (`at`, `on`): x right, y up, z towards the pilot.
import * as THREE from 'three';
import { M4, cyl, lathe, prof, rbox, sphere, torus, tube, type MatKey, type PartBuilder } from './podKit';
import { ALLOY, boltParts } from './forge';
import { GaugeSheet, screenAt, type BarStyle, type Channel, type SHAPE, type Tone } from './gauges';

type M = THREE.Matrix4; type P3 = [number, number, number]; type Side = -1 | 1;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), HALF = Math.PI / 2, SEC: P3 = [0, 0, 3], SIDES = [-1, 1] as const;

export interface DeskKit { id: string; pb: PartBuilder; hi: boolean; ultra: boolean; sheet: GaugeSheet | null; lampAt: THREE.Vector3[]; lampN: THREE.Vector3; lampR: number; /** the pilot's eye */ eye: THREE.Vector3; /** half width of the opening */ wall: number }

// ------------------------------------------------------------------ readings
interface Read { label: string; /** for narrow fields */ short?: string; ten?: number; ch: Channel; num?: Channel; n?: number; dec?: number; style?: BarStyle; tone?: Tone; side?: -1 | 0 | 1 }
const bank = (s: Side) => (s < 0 ? 0 : 1) as 0 | 1;
const rpm = (s: Side): Read => ({ label: 'WELLE', ch: `rpm${bank(s)}`, num: `turns${bank(s)}`, n: 3, ten: 2, side: s }); // hundreds of turns
const flap = (s: Side): Read => ({ label: 'KLAPPE', short: 'KLAP', ch: `flap${bank(s)}`, side: s });
const hp = (s: Side): Read => ({ label: 'ZUSTAND', short: 'ZUST', ch: `hp${bank(s)}`, num: `state${bank(s)}`, n: 3, style: 'state', side: s });
const HEAT: Read = { label: 'TEMP °C', short: 'GRAD', ch: 'heat', num: 'celsius', n: 4, style: 'heat' }, BOOST: Read = { label: 'LADER', short: 'BAR', ch: 'boost', num: 'bar', n: 1, dec: 1, tone: 'accent' };
const LINK: Read = { label: 'BINDER', short: 'BIND', ch: 'binder', num: 'link', n: 3, tone: 'accent' }, HIGH: Read = { label: 'BODEN M', short: 'BODEN', ch: 'height', num: 'metres', n: 2, dec: 1 };
const styleOf = (r: Read) => (r.style === 'heat' ? 1 : r.style === 'state' ? 2 : 0);
/** width of a number `h` high */
const wide = (n: number, dec: number, h: number) => ((n + dec) * 5.35 + (dec ? 1.35 : 0)) * h / 6;

/** `num`: channel, places before and after the point; `h`: height of the figure; `bar`: a short bar below the unit, `state` colours it by condition.
 *  Looks: a ring of segments, or of lamps in the shape `lamps`; `inner`: a second, narrower ring for another channel; `sea`: traces swell below the figure */
interface RoundOpts { num: [Channel, number, number?]; h: number; unit: string; ticks?: number; turn?: number; bar?: Channel; state?: boolean; lamps?: keyof typeof SHAPE; inner?: [Channel, Tone]; sea?: Channel; deep?: number; key?: MatKey; alloy?: number; rim?: number; lip?: number; bolts?: number; side?: -1 | 0 | 1 }
interface CrtOpts { deep?: number; key?: MatKey; back?: MatKey; hood?: MatKey; hoodLen?: number; frame?: number; side?: -1 | 0 | 1; glass?: number; liv?: P3 }

/** A sheet bent along `pts` (x right, y up), reaching from z0 to z1 (towards the pilot), `t` thick. */
function ribbon(pts: [number, number][], z0: number, z1: number, t: number, n: number, drop: number) {
  const P = new THREE.CatmullRomCurve3(pts.map(p => V(p[0], p[1], 0)), false, 'centripetal').getPoints(n), pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = []; let s = 0;
  P.forEach((p, i) => {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(n, i + 1)], l = Math.hypot(b.x - a.x, b.y - a.y) || 1, nx = -(b.y - a.y) / l, ny = (b.x - a.x) / l, h = t / 2; if (i) s += p.distanceTo(P[i - 1]);
    for (const [k, z, ax, ay, az] of [[1, z0, nx, ny, 0], [1, z1, nx, ny, 0], [1, z1, 0, 0, 1], [-1, z1, 0, 0, 1], [-1, z1, -nx, -ny, 0], [-1, z0, -nx, -ny, 0]]) { pos.push(p.x + nx * h * k, p.y + ny * h * k - (z === z1 ? drop : 0), z); nor.push(ax, ay, az); uv.push(s, z); }
    if (i < n) { const o = i * 6, q = o + 6; idx.push(o, o + 1, q + 1, o, q + 1, q, o + 2, o + 3, q + 3, o + 2, q + 3, q + 2, o + 5, q + 5, q + 4, o + 5, q + 4, o + 4); }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  return { g, edge: P.map(p => V(p.x, p.y - drop, z1)) };
}

class Desk {
  readonly S: GaugeSheet | null; readonly pb: PartBuilder; readonly fine: boolean; /** 1, less for a racer whose engines use up the budget */ readonly round: number;
  constructor(readonly k: DeskKit, readonly u: number, private readonly up = 0) { this.S = k.sheet; if (k.sheet) k.sheet.eye = k.eye; this.pb = k.pb; this.fine = k.ultra; this.round = k.id === 'gasvaro' ? 0.6 : 1; }
  /** a place in cockpit space (+x there is the pilot's left) */
  p(x: number, y: number, z: number) { const { eye } = this.k, { u } = this; return V(eye.x - x * u, eye.y + (y + this.up) * u, eye.z + z * u); }
  /** frame of a part that looks at the eye; `lean`, `yaw`: how much of the way it turns */
  at(x: number, y: number, z: number, lean = 0.8, yaw = 0.85): M { return screenAt(this.p(x, y, z), Math.atan2(-y - this.up, Math.hypot(x, z)) * lean, -Math.atan2(x, z) * yaw).scale(V(this.u, this.u, this.u)); }
  /** upright frame without any turn */
  flat(x: number, y: number, z: number): M { return screenAt(this.p(x, y, z), 0).scale(V(this.u, this.u, this.u)); }
  on(m: M, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0): M { return m.clone().multiply(M4.trs(x, y, z, rx, ry, rz)); }
  alloy(a: number, make: () => void) { const was = this.pb.alloy; this.pb.alloy = a; make(); this.pb.alloy = was; }

  /** (2026-12-27: large sheets of bare metal made the desks look old. They are dark composite now, metal is left for what moves) */
  box(key: MatKey, w: number, h: number, d: number, m: M, r = 0.006, liv?: P3) { if (key === 'steel' && w > 0.24 && h > 0.05) key = 'carbon'; this.pb.add(key, rbox(w, h, d, this.fine ? Math.min(r, w * 0.45, h * 0.45, d * 0.45) : 0), m, liv); }
  rod(key: MatKey, m: M, pts: P3[], r: number, seg = 10) { this.pb.add(key, tube(pts.map(p => V(...p)), r, this.fine ? Math.round(seg * 2 * this.round) : Math.max(2, seg >> 2), this.fine ? Math.round(10 * this.round) : 4), m); }
  /** rod through places seen from the eye */
  beam(key: MatKey, pts: P3[], r: number, seg = 10) { this.pb.add(key, tube(pts.map(p => this.p(...p)), r * this.u, this.fine ? seg * 2 : Math.max(2, seg >> 1), this.fine ? 12 : 5)); }
  /** a pair of bars that carry a panel, from one place to the other as seen from the eye (3ZZA: nine desks had a part that touched nothing) */
  brace(a: P3, b: P3, r = 0.011) { for (const s of SIDES) this.beam('dark', [[s * a[0], a[1], a[2]], [s * b[0], b[1], b[2]]], r, 2); }
  disc(key: MatKey, r: number, h: number, m: M, seg = 24, r1 = r) { this.pb.add(key, cyl(r1, r, h, this.fine ? seg : Math.max(6, seg >> 1)).rotateX(HALF), m); }
  ball(key: MatKey, r: number, m: M) { this.pb.add(key, sphere(r, this.fine ? 18 : 8, this.fine ? 12 : 5), m); }
  bolts(m: M, at: [number, number][], r = 0.0042) { if (this.fine) for (const [x, y] of at) for (const g of boltParts(r, false)) this.pb.add('chrome', g.rotateX(HALF), this.on(m, x, y)); }
  corners(m: M, w: number, h: number, r = 0.0042) { this.bolts(m, [[-w, -h], [w, -h], [w, h], [-w, h]], r); }
  /** glare shield along a curve, with a padded or metal edge */
  brow(key: MatKey, m: M, pts: [number, number][], z0: number, z1: number, t = 0.012, edge?: [MatKey, number], drop = 0.006, liv?: P3) {
    const { g, edge: e } = ribbon(pts, z0, z1, t, this.fine ? 44 : 10, drop); this.pb.add(key, g, m, liv);
    if (this.S) { const r = edge?.[1] ?? t / 2; this.strip_(m, e.map(q => V(q.x, q.y - r * 0.35, q.z + r * 0.96 + 0.0012)), 0.0066, V(0, 1, 0)); }
    if (edge) this.pb.add(edge[0], tube(e, edge[1], this.fine ? Math.round(56 * this.round) : 10, this.fine ? Math.round(12 * this.round) : 4), m);
  }
  /** line of light in the frame `m` */
  strip_(m: M, pts: THREE.Vector3[], w: number, up: THREE.Vector3, ring = false) { const c = V(0, 0, 0).applyMatrix4(m); this.S?.strand(pts.map(q => q.applyMatrix4(m)), w * this.u, ring ? c : up.transformDirection(m), ring); }
  /** Round housing: tube, flange, bezel, and an inner wall lit by the display. */
  can(m: M, r: number, o: { deep?: number; key?: MatKey; alloy?: number; rim?: number; lip?: number; bolts?: number } = {}) {
    const deep = o.deep ?? 0.04, rim = Math.min(0.009, o.rim ?? 0.009), lip = o.lip ?? 0.006, key: MatKey = o.key === 'hull' ? o.key : 'dark', seg = this.fine ? Math.round(48 * this.round) : 12;
    this.alloy(o.alloy === ALLOY.brass ? ALLOY.anodised : o.alloy ?? 0, () => this.pb.add(key, lathe(prof(this.fine ? [[r + rim * 0.5, -deep - 0.014, 1], [r + rim * 0.5, -0.014, 1], [r + rim, -0.011, 1], [r + rim, lip * 0.35], [r + rim * 0.72, lip, 1], [r + rim * 0.2, lip * 0.75], [r, 0, 1], [r * 0.985, -deep, 1]]
      : [[r + rim, -deep, 1], [r + rim, lip, 1], [r, lip * 0.4, 1], [r * 0.985, -deep, 1]]), seg, 0), m));
    const n = this.fine ? 32 : 8; if (this.S) for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2, i0 = r * 0.975, i1 = r * 0.992; this.S.spill(m, [Math.cos(b) * i0, Math.sin(b) * i0, -deep], [Math.cos(a) * i0, Math.sin(a) * i0, -deep], [Math.cos(a) * i1, Math.sin(a) * i1, -0.002], [Math.cos(b) * i1, Math.sin(b) * i1, -0.002]); }
    if (this.S) { const N = this.fine ? 40 : 16; this.strip_(m, Array.from({ length: N + 1 }, (_, i) => V(Math.cos(i / N * 6.28319) * (r + rim * 0.62), Math.sin(i / N * 6.28319) * (r + rim * 0.62), lip + 0.0016)), 0.0034, V(0, 0, 1), true); }
    if (o.bolts && !this.S) this.bolts(this.on(m, 0, 0, lip * 0.9), Array.from({ length: o.bolts }, (_, i) => [Math.cos((i + 0.5) / o.bolts! * 6.283) * (r + rim * 0.52), Math.sin((i + 0.5) / o.bolts! * 6.283) * (r + rim * 0.52)]), rim * 0.24);
  }
  /** A can with a dark bottom; lit faces drawn next stand in it. */
  well(m: M, r: number, o: { deep?: number; key?: MatKey; alloy?: number; rim?: number; lip?: number; bolts?: number; side?: -1 | 0 | 1 } = {}) { const deep = o.deep ?? 0.03; this.can(m, r, { ...o, deep }); this.disc('carbon', r * 0.99, 0.004, this.on(m, 0, 0, -deep - 0.001), 28); return this.S?.plane(this.on(m, 0, 0, -deep + 0.0015), o.side ?? 0); }
  /** Round display in a can: a ring fills with `ch`, the figure stands in its middle, unit and a short bar below it. */
  display(at: M, x: number, y: number, r: number, ch: Channel, o: RoundOpts) {
    const S = this.well(this.on(at, x, y), r, { deep: 0.022, ...o }); if (!S) return; const [num, n, dec = 0] = o.num, { h } = o, turn = o.turn ?? 4.5, ticks = o.ticks ?? 24, uh = Math.max(0.0134, r * 0.15), foot = o.sea ? -h * 0.1 : -h * 0.36, line = o.sea ? foot + h * 1.22 : foot - uh * 1.42;
    if (o.lamps) { const R = r * 0.86, big = Math.min(r * 0.085, turn * R / ticks * 0.43); for (let i = 0; i < ticks; i++) { const t = (i + 0.5) / ticks, a = (t - 0.5) * turn; S.cell(ch, t, Math.sin(a) * R, Math.cos(a) * R, big, big, o.lamps, { tone: t > 0.86 ? 'red' : t > 0.7 ? 'accent' : 'main' }); } }
    else S.arc(ch, 0, 0, r * 0.95, turn, ticks);
    if (o.inner) S.arc(o.inner[0], 0, 0, r * 0.73, turn, Math.round(ticks * 0.7), { tone: o.inner[1] });
    if (o.sea) S.wave(o.sea, -r * 0.62, -r * 0.66, r * 0.62, foot - h * 0.2, { tone: 'accent' });
    S.digits(num, wide(n, dec, h) / 2 - (n > 3 ? wide(1, 0, h) * 0.36 : 0), foot, h, n, dec).text(o.unit, 0, line, uh, { at: 0.5, tone: 'quiet' }); // (three of four places are lit most of the time: they stand in the middle)
    if (o.bar) S.bar(o.bar, -r * 0.33, line - r * 0.155, r * 0.33, line - r * 0.07, 9, o.state ? 'state' : 'plain');
  }
  /** Screen at the bottom of a frame: four beams, lit inner walls, a hood if wanted. Returns the plane of the glass. */
  crt(m: M, w: number, h: number, o: CrtOpts = {}) {
    const { deep = 0.018, frame = 0.013 } = o, key: MatKey = o.key === 'hull' ? o.key : 'dark', f = Math.min(frame, 0.0095), d = deep + 0.01;
    this.box(o.back ?? 'carbon', w + f * 2.6, h + f * 2.6, 0.03, this.on(m, 0, 0, -deep - 0.017), 0.01);
    for (const s of SIDES) { this.box(key, w + f * 2, f, d, this.on(m, 0, s * (h / 2 + f / 2), -d / 2 + 0.004), 0.0035, o.liv); this.box(key, f, h, d, this.on(m, s * (w / 2 + f / 2), 0, -d / 2 + 0.004), 0.0035, o.liv); }
    if (this.S && f > 0.0085) { const X = w / 2 + f * 0.98, Y = h / 2 + f * 0.98, z = 0.0062; for (const k of SIDES) { this.strip_(m, [V(-X, k * Y, z), V(X, k * Y, z)], 0.0032, V(0, 1, 0)); this.strip_(m, [V(k * X, -Y, z), V(k * X, Y, z)], 0.0032, V(1, 0, 0)); } }
    if (o.hood) this.box(o.hood, w + f * 2 + 0.024, 0.013, o.hoodLen ?? 0.05, this.on(m, 0, h / 2 + f + 0.007, (o.hoodLen ?? 0.05) * 0.3, 0.1), 0.006);
    const S = this.S; if (S) { const x = w / 2, y = h / 2, z = -deep + 0.001; S.spill(m, [x, y, z], [-x, y, z], [-x, y, 0.003], [x, y, 0.003]).spill(m, [-x, -y, z], [x, -y, z], [x, -y, 0.003], [-x, -y, 0.003]).spill(m, [-x, y, z], [-x, -y, z], [-x, -y, 0.003], [-x, y, 0.003]).spill(m, [x, -y, z], [x, y, z], [x, y, 0.003], [x, -y, 0.003]); S.screen(this.on(m, 0, 0, -deep + 0.0005), w, h, o.side ?? 0, o.glass ?? 1.4); }
    return S;
  }
  /** Lettering printed on a part. */
  tag(m: M, s: string, x: number, y: number, h = 0.0132, at = 0.5, ink = 1) { this.S?.plane(m).text(s, x, y, h, { at, w: ink }); }

  /** One further reading on the plane chosen last; (x, y) = lower left corner of its field. */
  meter(r: Read, x: number, y: number, w: number, how: 'bar' | 'num' | 'up' | 'tube' | 'cells' | 'arc', o: { h?: number; tall?: number; n?: number; shape?: keyof typeof SHAPE; wet?: boolean; label?: string } = {}) {
    const S = this.S; if (!S) return; const h = S.fit(o.h ?? 0.0142), m = { tone: r.tone, side: r.side, ten: r.ten }, dim = { tone: 'quiet' as Tone, side: r.side }, cx = x + w / 2, n = r.n ?? 0, dec = r.dec ?? 0, room = how === 'bar' || how === 'cells' ? w * 0.56 : how === 'arc' ? w * 0.7 : w * 1.04, label = o.label ?? (r.short && GaugeSheet.width(r.label, h) > room ? r.short : r.label);
    if (how === 'bar') { const nw = r.num ? wide(n, dec, h * 1.15) + 0.006 : 0; const x0 = x + Math.max(w * 0.4, GaugeSheet.width(label, h) + 0.007), x1 = x + w - nw; S.text(label, x, y, h, dim); if (x1 - x0 > 0.022) S.bar(r.ch, x0, y - 0.0005, x1, y + h * 1.12, Math.max(4, Math.round((x1 - x0) / 0.0075)), r.style ?? 'plain', m); else S.bar(r.ch, x, y - 0.0075, x + w, y - 0.004, 0, r.style ?? 'plain', m); if (r.num) S.digits(r.num, x + w, y, h * 1.15, n, dec, { side: r.side, ten: r.ten }); }
    else if (how === 'num') { const H = h * 1.45; S.text(label, cx, y + H + h * 0.62, h, { ...dim, at: 0.5 }).bar(r.ch, x + 0.004, y - 0.0085, x + w - 0.004, y - 0.0045, 0, r.style ?? 'plain', m); if (r.num) S.digits(r.num, cx + wide(n, dec, H) / 2, y, H, n, dec, m); }
    else if (how === 'up') { const t = o.tall ?? 0.09; S.bar(r.ch, cx - 0.008, y + h + 0.006, cx + 0.008, y + h + 0.006 + t, Math.round(t / 0.0075), r.style ?? 'plain', { ...m, up: true }).text(label, cx, y, h, { ...dim, at: 0.5 }); }
    else if (how === 'tube') { const t = o.tall ?? 0.09; S.tube(r.ch, cx - 0.0085, y + h + 0.007, cx + 0.0085, y + h + 0.007 + t, { ...m, w: o.wet ? 1 : 0 }).text(label, cx, y, h, { ...dim, at: 0.5 }); }
    else if (how === 'cells') { const c = o.n ?? 8, x0 = x + Math.max(w * 0.42, GaugeSheet.width(label, h) + 0.008), s = (x + w - x0) / c; S.text(label, x, y, h, dim); for (let i = 0; i < c; i++) S.cell(r.ch, (i + 0.5) / c, x0 + (i + 0.5) * s, y + h / 2, s * 0.44, h * 0.58, o.shape ?? 'box', { ...m, w: styleOf(r) }); }
    else { const R = w / 2; S.arc(r.ch, cx, y + R, R, 4.5, 18, m).text(label, cx, y + R * 0.36, 0.0128, { ...dim, at: 0.5 }); if (r.num) S.digits(r.num, cx + wide(n, dec, h * 1.3) / 2, y + R * 0.9, h * 1.3, n, dec, { side: r.side, ten: r.ten }); }
  }
  /** A row of readings in a recessed strip of its own. */
  strip(m: M, w: number, reads: Read[], how: 'num' | 'bar' = 'num', o: CrtOpts = {}) { this.crt(m, w, how === 'num' ? 0.068 : 0.034, o); const c = (w - 0.01) / reads.length; reads.forEach((r, i) => this.meter(r, -w / 2 + 0.008 + i * c, how === 'num' ? -0.0215 : -0.0072, c - 0.006, how)); }
  /** HITZE, SCHUB AUS, SCHADEN: one strip, three tiles or a stack. */
  warn(m: M, w: number, how: 'strip' | 'tiles' | 'stack' = 'strip', key: MatKey = 'carbon') {
    const W = [['HITZE', 'hot'], ['SCHUB AUS', 'cut'], ['SCHADEN', 'hurt']] as const, h = 0.0142;
    if (how === 'strip') { this.crt(m, w, 0.026, { deep: 0.008, key, frame: 0.008 }); W.forEach(([s, gate], i) => this.S?.text(s, (i - 1) * (w / 2 - 0.007), -h / 2, h, { at: i / 2, gate, tone: 'red' })); return; }
    W.forEach(([s, gate], i) => { const at = how === 'tiles' ? this.on(m, (i - 1) * w / 3) : this.on(m, 0, (1 - i) * 0.041); this.crt(at, 0.124, 0.024, { deep: 0.007, key, frame: 0.006 })?.text(s, 0, -h / 2, h, { at: 0.5, gate, tone: 'red' }); });
  }
  /** The three live lamps: boost, heat, damage. */
  lamps(m: M, at: [number, number][], r = 0.0066) {
    const { k } = this; k.lampR = r * this.u; k.lampN.set(0, 0, 1).transformDirection(m); k.lampAt = at.map(([x, y]) => V(x, y, 0.0035).applyMatrix4(m));
    for (const [x, y] of at) if (this.fine) { this.disc('dark', r * 1.5, 0.006, this.on(m, x, y, 0.001), 18); this.pb.add('chrome', torus(r * 1.32, r * 0.3, 6, 20), this.on(m, x, y, 0.0042)); }
  }
  // ---------------------------------------------------------------- controls
  toggles(m: M, n: number, gap = 0.027, vertical = false) { for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * gap, b = this.on(m, vertical ? 0 : a, vertical ? a : 0), up = (i * 7) % 3 !== 1; if (this.fine) { this.disc('steel', 0.0085, 0.006, this.on(b, 0, 0, 0.002), 6); this.pb.add('chrome', cyl(0.0042, 0.0026, 0.026, 8).rotateX(HALF), this.on(b, 0, up ? 0.0055 : -0.0055, 0.015, up ? -0.45 : 0.45)); } else this.box('chrome', 0.006, 0.02, 0.012, this.on(b, 0, 0, 0.006)); } }
  knob(m: M, r = 0.017, key: MatKey = 'dark') { this.disc(key, r, 0.02, this.on(m, 0, 0, 0.01), 20, r * 0.88); if (!this.fine) return; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; this.pb.add(key, rbox(0.0032, 0.0032, 0.017, 0), this.on(m, Math.cos(a) * r, Math.sin(a) * r, 0.0095)); } this.box('chrome', 0.0034, r * 0.9, 0.003, this.on(m, 0, r * 0.42, 0.021), 0.001); }
  guard(m: M, w = 0.034) { this.box('hull', w, w * 1.1, 0.02, this.on(m, 0, 0, 0.013, -0.3), 0.005); if (this.fine) for (const s of SIDES) this.box('steel', 0.005, w * 1.3, 0.03, this.on(m, s * (w / 2 + 0.004), 0, 0.012), 0.0015); }
  /** round control with a ring of light; (2026-12-27) no spokes any more, they looked like the valves of a boiler */
  wheel(m: M, r: number, _key: MatKey = 'hull', _liv?: P3) { if (this.S) this.strip_(m, Array.from({ length: 25 }, (_, i) => V(Math.cos(i / 24 * 6.28319) * r, Math.sin(i / 24 * 6.28319) * r, r * 0.16 + 0.001)), 0.0042, V(0, 0, 1), true); this.pb.add('dark', torus(r, r * 0.15, this.fine ? 10 : 4, this.fine ? 32 : 10), m); this.disc('carbon', r * 0.84, 0.006, this.on(m, 0, 0, -0.002), 24); }
  slats(key: MatKey, m: M, w: number, h: number, n: number, tip = 0.5) { for (let i = 0; i < n; i++) this.box(key, w, h / n * 0.62, 0.004, this.on(m, 0, (i - (n - 1) / 2) * h / n, 0, tip), 0.0012); }
  /** winding along x */
  coil(key: MatKey, m: M, len: number, r: number, wire: number, turns: number) { if (!this.fine) { this.pb.add(key, cyl(r + wire, r + wire, len, 9).rotateZ(HALF), m); return; } this.pb.add(key, tube(Array.from({ length: turns * 12 + 1 }, (_, i) => { const a = i / 12 * 6.283; return V((i / (turns * 12) - 0.5) * len, Math.cos(a) * r, Math.sin(a) * r); }), wire, turns * 14, 7), m); }
  pipe(key: MatKey, m: M, pts: P3[], r: number, clamps = 2) { this.rod(key, m, pts, r, 12); if (!this.fine || this.round < 1) return; const c = new THREE.CatmullRomCurve3(pts.map(p => V(...p))); for (let i = 0; i < clamps; i++) { const t = (i + 0.7) / (clamps + 0.4), a = c.getPointAt(t), q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), c.getTangentAt(t)); this.pb.add('steel', cyl(r * 1.28, r * 1.28, r * 0.9, 16), m.clone().multiply(new THREE.Matrix4().compose(a, q, V(1, 1, 1)))); } }
  /** Side consoles along the walls of the tub, from the panel back past the pilot's elbows: they carry the depth of the room. */
  flanks(kind: 'switches' | 'levers' | 'pipes' | 'vents' | 'coils' | 'breakers' | 'pads' | 'tanks', key: MatKey, liv?: P3, y = -0.43, x0 = 0.64) {
    const x = Math.min(x0, this.k.wall / this.u - 0.1); if (!(x > 0.36)) return;
    for (const s of SIDES) {
      const m = this.on(this.flat(s * x, y, 0.36), 0, 0, 0, 0, s * 0.05, s * 0.2), top = (dx: number, dz: number) => this.on(m, dx, 0.052, dz, -HALF);
      this.box(key, 0.2, 0.1, 0.62, m, 0.02, liv); this.box('leather', 0.034, 0.026, 0.6, this.on(m, -s * 0.092, 0.05, 0), 0.012); this.strip_(m, Array.from({ length: 4 }, (_, i) => V(-s * 0.1105, 0.05, -0.29 + i * 0.062)), 0.0048, V(-s * 0.5, 0.86, 0));
      if (kind === 'switches') { this.toggles(this.on(top(s * 0.02, -0.17), 0, 0), 5, 0.026); this.toggles(this.on(top(s * 0.02, -0.08), 0, 0), 5, 0.026); this.knob(top(s * 0.045, 0.02), 0.021); this.knob(top(-s * 0.02, 0.02), 0.015); }
      else if (kind === 'levers') for (const dz of [-0.14, -0.04]) { this.box('dark', 0.05, 0.01, 0.09, this.on(m, s * 0.02, 0.054, dz), 0.003); this.rod('steel', m, [[s * 0.02, 0.05, dz], [s * 0.02, 0.1, dz - 0.02], [s * 0.02, 0.135, dz - 0.03]], 0.0065, 4); this.ball('hull', 0.018, this.on(m, s * 0.02, 0.143, dz - 0.032)); }
      else if (kind === 'pipes') for (let i = 0; i < 3; i++) this.pipe((['copper', 'steel', 'rubber'] as const)[i], m, [[s * (i * 0.034 - 0.03), 0.062, -0.34], [s * (i * 0.034 - 0.03), 0.066, 0], [s * (i * 0.034 - 0.036), 0.06, 0.3]], 0.0125 - i * 0.002, 3);
      else if (kind === 'vents') { this.slats('steel', this.on(m, s * 0.01, 0.056, -0.13, -HALF), 0.12, 0.2, this.fine ? 9 : 5, 0.45); this.knob(top(s * 0.01, 0.06), 0.02); }
      else if (kind === 'coils') this.coil('copper', this.on(m, s * 0.015, 0.075, -0.1, 0, HALF), 0.34, 0.032, 0.007, 14);
      else if (kind === 'breakers') for (let i = 0; i < 4; i++) { this.box('dark', 0.1, 0.022, 0.05, this.on(m, s * 0.012, 0.058, -0.21 + i * 0.075), 0.004); this.box('hull', 0.03, 0.03, 0.02, this.on(m, s * 0.012 + (i % 2 ? 0.022 : -0.022), 0.078, -0.21 + i * 0.075, 0, 0, i % 2 ? -0.3 : 0.3), 0.005, SEC); }
      else if (kind === 'pads') { this.box('leather', 0.15, 0.03, 0.42, this.on(m, s * 0.01, 0.062, -0.02), 0.014); if (this.fine) for (let i = 0; i < 3; i++) this.box('dark', 0.13, 0.004, 0.005, this.on(m, s * 0.01, 0.0785, -0.14 + i * 0.11), 0.001); }
      else { this.pb.add('steel', cyl(0.05, 0.05, 0.3, this.fine ? 24 : 8).rotateX(HALF), this.on(m, s * 0.012, 0.074, -0.1)); for (const dz of [-0.2, 0]) this.box('dark', 0.11, 0.05, 0.02, this.on(m, s * 0.012, 0.074, dz), 0.004); this.ball('copper', 0.024, this.on(m, s * 0.012, 0.074, 0.07)); }
    }
  }
}

// ------------------------------------------------------------------ the consoles
interface Console { /** scale towards the eye: smaller = nearer */ u: number; /** raises the whole console, desk units */ up?: number; /** light of the lettering */ main: P3; make: (d: Desk) => void }

/** Aurora XR-7: wreaths of round lamps in deep brass cans under a leather cowl with three humps. */
const aurora: Console = { u: 0.94, main: [1, 0.84, 0.6], make: d => {
  const c = d.at(0, -0.315, 0.67), brass = { alloy: ALLOY.brass, lamps: 'round' as const, deep: 0.026 };
  d.brow('leather', c, [[-0.52, -0.05], [-0.43, 0.035], [-0.31, 0.078], [-0.2, 0.08], [-0.11, 0.125], [0, 0.148], [0.11, 0.125], [0.2, 0.08], [0.31, 0.078], [0.43, 0.035], [0.52, -0.05]], -0.11, 0.055, 0.014, ['leather', 0.013]);
  d.box('hull', 0.98, 0.21, 0.02, d.on(c, 0, -0.025, -0.072), 0.008); d.display(c, 0, 0.022, 0.098, 'speed', { ...brass, num: ['kmh', 4], h: 0.034, unit: 'KM/H', ticks: 30, bar: 'boost', rim: 0.013, bolts: 6 });
  for (const s of SIDES) { d.display(c, s * 0.208, 0, 0.068, `rpm${bank(s)}`, { ...brass, num: [`turns${bank(s)}`, 5], h: 0.0185, unit: 'WELLE', ticks: 22, side: s }); d.display(c, s * 0.355, -0.03, 0.053, s < 0 ? 'heat' : 'boost', { ...brass, num: s < 0 ? ['celsius', 4] : ['bar', 1, 1], h: 0.0185, unit: s < 0 ? '°C' : 'BAR', ticks: 16 }); }
  const b = d.at(0, -0.475, 0.62); d.box('leather', 0.92, 0.1, 0.04, d.on(b, 0, 0, -0.062), 0.014);
  for (const s of SIDES) { d.crt(d.on(b, s * 0.315, 0), 0.23, 0.068, { key: 'steel', side: s }); d.meter(hp(s), -0.105, 0.011, 0.21, 'bar'); d.meter(flap(s), -0.105, -0.023, 0.21, 'bar'); }
  d.strip(b, 0.34, [HEAT, LINK, HIGH, BOOST], 'num', { key: 'steel' });
  d.warn(d.at(0, -0.4, 0.63), 0.36, 'strip', 'leather'); d.lamps(d.on(c, 0, 0, 0.002), [[0.128, 0.086], [-0.128, 0.086], [0.133, 0.0645]]); d.flanks('levers', 'leather');
  for (const s of SIDES) d.pipe('copper', c, [[s * 0.42, -0.02, -0.03], [s * 0.5, -0.03, 0.01], [s * 0.56, -0.12, 0.03], [s * 0.57, -0.26, 0.04]], 0.011, 3);
} };

/** Gabbro TB-4: heavy iron rings like bore casings, in each a round display; the sample for desks without pointers, cards and drums (2026-12-28). */
const brute: Console = { u: 1.02, up: 0.05, main: [1, 0.68, 0.3], make: d => {
  const c = d.at(0, -0.36, 0.68), iron = { alloy: ALLOY.iron, key: 'steel' as MatKey, bolts: 8, rim: 0.02, lip: 0.016, deep: 0.024 };
  d.alloy(ALLOY.iron, () => { d.box('steel', 0.62, 0.24, 0.05, d.on(c, 0, 0, -0.065), 0.016); for (const s of SIDES) { d.box('steel', 0.3, 0.29, 0.045, d.on(c, s * 0.38, -0.01, -0.078, 0, -s * 0.2, s * 0.05), 0.016); } });
  d.box('hazard', 0.6, 0.026, 0.034, d.on(c, 0, 0.136, -0.045), 0.006); d.display(c, 0, -0.006, 0.112, 'speed', { ...iron, num: ['kmh', 4], h: 0.038, unit: 'KM/H', ticks: 32, bar: 'boost' });
  for (const s of SIDES) {
    d.display(c, s * 0.385, -0.006, 0.096, `rpm${bank(s)}`, { ...iron, num: [`turns${bank(s)}`, 5], h: 0.0265, unit: 'WELLE', ticks: 26, side: s, bar: `hp${bank(s)}`, state: true });
    d.display(c, s * 0.222, -0.07, 0.058, s < 0 ? 'heat' : 'boost', { ...iron, rim: 0.014, bolts: 6, num: s < 0 ? ['celsius', 4] : ['bar', 1, 1], h: 0.0205, unit: s < 0 ? '°C' : 'BAR', ticks: 16 }); d.tag(d.on(c, s * 0.222, 0.012, -0.012), s < 0 ? 'HITZE' : 'LADER', 0, 0);
  }
  d.strip(d.at(0, -0.572, 0.64), 0.76, [hp(-1), flap(-1), HEAT, BOOST, LINK, HIGH, flap(1), hp(1)], 'num', { key: 'dark', frame: 0.016 });
  d.warn(d.on(c, 0, 0.178, -0.05), 0.42, 'tiles', 'dark'); d.lamps(d.on(c, 0, 0, 0), [[0.15, 0.098], [0, 0.122], [-0.15, 0.098]], 0.009); d.flanks('breakers', 'dark');
} };

/** Sextant S-6: one can per engine, hung in a tube frame like the engines of that side, each with a cable of its own. */
const gasvaro: Console = { u: 0.9, up: 0.0, main: [0.62, 1, 0.84], make: d => {
  const c = d.at(0, -0.35, 0.66); d.box('hull', 0.17, 0.27, 0.05, d.on(c, 0, -0.005, -0.078), 0.02, SEC); for (const s of SIDES) d.rod('steel', c, [[s * 0.06, -0.055, -0.06], [s * 0.19, -0.055, -0.05]], 0.009, 2);
  d.crt(d.on(c, 0, 0.055), 0.13, 0.115, { deep: 0.024, hood: 'rubber' })?.arc('speed', 0, -0.012, 0.062, 3.8, 24).digits('kmh', 0.04, -0.028, 0.0225, 4).text('KM/H', 0, -0.05, 0.0132, { at: 0.5, tone: 'quiet' });
  d.crt(d.on(c, 0, -0.075), 0.13, 0.08, { deep: 0.012 }); [HEAT, BOOST, LINK, HIGH].forEach((r, i) => d.meter({ ...r, label: ['GRAD', 'BAR', 'BIND', 'HOCH'][i] }, -0.061, 0.021 - i * 0.0185, 0.122, 'bar', { h: 0.0128 }));
  for (const s of SIDES) {
    const at: [number, number][] = [[0.185, -0.055], [0.385, -0.055], [0.285, 0.07]], reads = [rpm(s), hp(s), flap(s)];
    for (let i = 0; i < 3; i++) { const a = at[i], b = at[(i + 1) % 3]; d.rod('steel', c, [[s * a[0], a[1], -0.05], [s * b[0], b[1], -0.05]], 0.009, 2); const m = d.on(c, s * a[0], a[1], 0.004 * i, 0, -s * 0.1); d.well(m, 0.056, { deep: 0.026, rim: 0.012, bolts: 4, side: s }); d.meter(reads[i], -0.054, -0.054, 0.108, 'arc', { h: i ? 0.0165 : 0.0142 }); d.pipe('rubber', c, [[s * a[0], a[1] - 0.05, -0.04], [s * (a[0] * 0.9), a[1] - 0.13, -0.02], [s * (0.2 + i * 0.022), -0.24, 0], [s * (0.13 + i * 0.022), -0.34, 0.01]], 0.0085, 2); }
  }
  d.warn(d.on(c, 0, 0.158, -0.02), 0.36, 'strip', 'steel'); d.lamps(d.on(c, 0, -0.008, -0.004), [[0.05, 0], [0, 0], [-0.05, 0]], 0.0055); d.flanks('pipes', 'dark', undefined, -0.44, 0.6);
} };

/** Quartett V-4: an attitude ball floats in its ring, four small rings stand for the four engines. */
const bomquad: Console = { u: 0.66, up: 0.075, main: [1, 0.93, 0.5], make: d => {
  const c = d.at(0, -0.36, 0.66), S = d.S; d.well(d.on(c, 0, 0.02), 0.112, { deep: 0.012, rim: 0.016, lip: 0.02, bolts: 12, alloy: ALLOY.titan }); S?.plane(d.on(c, 0, 0.02, 0.012)).ball(0, 0, 0.088); S?.plane(d.on(c, 0, 0.02, -0.004)).arc('speed', 0, 0, 0.111, 4.8, 48);
  for (const [r, ry] of [[0.137, 0], [0.15, 0.2]] as const) d.pb.add('chrome', torus(r, 0.0045, d.fine ? 8 : 4, d.fine ? 56 : 16), d.on(c, 0, 0.02, -0.004, 0.12, ry)); for (const s of SIDES) d.disc('steel', 0.014, 0.05, d.on(c, s * 0.15, 0.02, -0.01, 0, HALF), 14);
  for (const s of SIDES) [rpm(s), hp(s)].forEach((r, i) => { const m = d.on(c, s * (0.26 + i * 0.1), i ? -0.055 : 0.065); d.well(m, 0.054, { rim: 0.013, side: s, alloy: ALLOY.titan }); d.meter(r, -0.052, -0.052, 0.104, 'arc', { h: i ? 0.017 : 0.0142 }); d.rod('steel', m, [[0, 0, -0.052], [-s * 0.07, -0.02, -0.054], [-s * 0.14, -0.03, -0.034]], 0.008, 4); });
  d.crt(d.on(c, 0, -0.127, 0.02), 0.172, 0.046, { deep: 0.009, key: 'chrome', frame: 0.009 })?.digits('kmh', 0.026, -0.0125, 0.03, 4).text('KM/H', 0.033, -0.0125, 0.0134, { tone: 'quiet' }).bar('speed', -0.078, -0.0195, 0.078, -0.0165, 0);
  d.strip(d.at(0, -0.588, 0.62), 0.72, [flap(-1), HEAT, BOOST, LINK, HIGH, flap(1)], 'num', { key: 'chrome' });
  d.brow('hull', c, [[-0.5, -0.03], [-0.4, 0.06], [-0.25, 0.15], [-0.12, 0.165], [0, 0.17], [0.12, 0.165], [0.25, 0.15], [0.4, 0.06], [0.5, -0.03]], -0.07, 0.02, 0.012, ['chrome', 0.006], 0.004, SEC); d.warn(d.on(c, 0, 0.2, -0.03), 0.34, 'strip', 'steel'); d.lamps(d.on(c, 0, 0, 0.004), [[0.2, -0.11], [0.225, -0.11], [0.25, -0.11]], 0.007); d.flanks('coils', 'steel');
} };

/** Stiletto N-2: nothing but a hair-thin pane; numbers float in the air above a needle-shaped projector. */
const mavik: Console = { u: 0.94, main: [1, 0.62, 0.66], make: d => {
  const c = d.at(0, -0.352, 0.7, 0.6), S = d.S; for (const y of [-0.125, 0.117]) d.rod('glow', c, [[-0.306, y, 0], [0, y, 0], [0.306, y, 0]], 0.0022, 2); for (const s of SIDES) { d.rod('steel', c, [[s * 0.312, -0.16, -0.01], [s * 0.316, 0, 0], [s * 0.306, 0.115, 0]], 0.0042, 6); d.rod('steel', c, [[s * 0.312, -0.16, -0.01], [s * 0.2, -0.2, -0.03], [0, -0.215, -0.05]], 0.006, 6); d.ball('glow', 0.006, d.on(c, s * 0.306, 0.118)); } d.box('visor', 0.604, 0.062, 0.003, d.on(c, 0, 0.082, 0.002), 0.0014);
  d.pb.add('hull', lathe(prof([[0.002, -0.32], [0.028, -0.12], [0.034, 0], [0.026, 0.09, 1], [0.021, 0.094, 1], [0.019, 0.084]]), d.fine ? 28 : 8, 0), d.on(c, 0, -0.215, -0.01)); d.disc('glow', 0.018, 0.004, d.on(c, 0, -0.215, 0.076), 20); d.brace([0.012, -0.625, 0.93], [0.095, -0.755, 1.06], 0.012); // (legs of the projector)
  S?.plane(d.on(c, 0, 0, 0.012)).digits('kmh', 0.088, -0.035, 0.05, 4).text('KM/H', 0.1, -0.035, 0.0135, { tone: 'quiet' }).arc('speed', 0, -0.012, 0.124, 2.1, 60).arc('binder', 0, -0.012, 0.1, 1.5, 30, { tone: 'accent' }).text('RUNDE', -0.165, 0.082, 0.0142, { at: 0.5 }).digits('lap', -0.112, 0.082, 0.0155, 1).digits('metres', 0.212, 0.082, 0.0155, 2, 1).text('BODEN', 0.108, 0.082, 0.0142, {}).bar('height', 0.108, 0.073, 0.212, 0.076, 0);
  for (const s of SIDES) { const i = bank(s), x = s * 0.285; S?.bar(`rpm${i}`, x - 0.006, -0.085, x + 0.006, 0.07, 34, 'plain', { up: true, side: s }).bar(`flap${i}`, x - s * 0.019 - 0.004, -0.085, x - s * 0.019 + 0.004, 0.07, 0, 'plain', { up: true, side: s, tone: 'accent' }).digits(`turns${i}`, s < 0 ? -0.175 : 0.262, 0.056, 0.0145, 3, 0, { side: s, ten: 2 }).text('ZUSTAND', s * 0.215, 0.026, 0.0132, { at: 0.5, tone: 'quiet', side: s }).digits(`state${i}`, s * 0.215 + 0.022, -0.002, 0.019, 3, 0, { side: s }).bar(`hp${i}`, s * 0.215 - 0.04, -0.013, s * 0.215 + 0.04, -0.0095, 0, 'state', { side: s }); }
  S?.digits('celsius', -0.19, -0.075, 0.017, 4).text('GRAD C', -0.18, -0.075, 0.0132, { tone: 'quiet' }).bar('heat', -0.255, -0.087, -0.11, -0.083, 0, 'heat').digits('bar', 0.165, -0.075, 0.017, 1, 1).text('BAR', 0.175, -0.075, 0.0132, { tone: 'quiet' }).bar('boost', 0.12, -0.087, 0.255, -0.083, 0, 'plain', { tone: 'accent' });
  (['HITZE', 'SCHUB AUS', 'SCHADEN'] as const).forEach((s, i) => S?.text(s, (i - 1) * 0.15, -0.108, 0.0142, { at: 0.5, gate: (['hot', 'cut', 'hurt'] as const)[i], tone: 'red' })); d.lamps(d.on(c, 0, -0.2, 0.02), [[0.075, 0], [0.095, 0], [0.115, 0]], 0.005); d.flanks('pads', 'hull', SEC, -0.45, 0.58);
} };

/** Cicada C-5: a honeycomb on a stalk over the handlebars; cells stand at different depths and fill with light. */
const rattis: Console = { u: 0.48, up: 0.07, main: [1, 0.76, 0.32], make: d => {
  const c = d.at(0, -0.325, 0.66), S = d.S, R = 0.03, w = R * 1.732, hex = (x: number, y: number, z: number, key: MatKey) => { if (d.fine) d.pb.add(key, cyl(R * 1.02, R * 1.06, 0.05, 6).rotateX(HALF), d.on(c, x, y, z - 0.027)); };
  d.beam('steel', [[0, -0.42, 0.68], [0, -0.52, 0.58], [0, -0.75, 0.36]], 0.022, 6); d.pb.add('dark', cyl(0.24, 0.225, 0.025, 6).rotateX(HALF).rotateZ(HALF / 3), d.on(c, 0, 0, -0.06));
  const ring: [number, number][] = []; for (let q = -2; q <= 2; q++) for (let r = -2; r <= 2; r++) if (Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)) === 2) ring.push([w * (q + r / 2), 1.5 * R * r]);
  ring.sort((a, b) => ((Math.atan2(a[0], a[1]) + 9.42478) % 6.28319) - ((Math.atan2(b[0], b[1]) + 9.42478) % 6.28319)).forEach(([x, y], i) => { const z = (i * 5 % 3) * 0.006; hex(x, y, z, 'dark'); S?.plane(d.on(c, x, y, z)).cell('speed', (i + 0.5) / 12, 0, 0, R * 0.93, R * 0.93, 'hex'); });
  d.pb.add('steel', cyl(0.078, 0.082, 0.03, 6).rotateX(HALF), d.on(c, 0, 0, -0.03)); d.pb.add('carbon', cyl(0.072, 0.072, 0.004, 6).rotateX(HALF), d.on(c, 0, 0, -0.0145)); S?.plane(d.on(c, 0, 0, -0.012)).digits('kmh', 0.0535, -0.013, 0.03, 4).text('KM/H', 0, -0.043, 0.0135, { at: 0.5, tone: 'quiet' }).text('RUNDE', -0.006, 0.032, 0.0128, { at: 0.5, tone: 'quiet' }).digits('lap', 0.044, 0.032, 0.0128, 1);
  for (const s of SIDES) [[rpm(s), 0], [hp(s), 1], [flap(s), 2]].forEach(([r, col]) => { const read = r as Read, cx = s * (0.215 + (col as number) * w), y0 = -0.09 + ((col as number) % 2) * 0.045 - 0.02; for (let i = 0; i < 4 - ((col as number) >> 1); i++) { const y = y0 + i * R * 1.5, x = cx + (i % 2 ? s * w / 2 : 0), z = -0.008 - (col as number) * 0.006; hex(x, y, z, 'dark'); S?.plane(d.on(c, x, y, z), s).cell(read.ch, (i + 0.5) / (4 - ((col as number) >> 1)), 0, 0, R * 0.9, R * 0.9, 'hex', { w: styleOf(read) }); } const top = 3 - ((col as number) >> 1), head = d.on(c, cx + (top % 2 ? s * w / 2 : 0), y0 + top * R * 1.5 + 0.0445, 0.002); d.box('dark', 0.043, 0.022, 0.006, head, 0.003); S?.plane(d.on(head, 0, 0, 0.0036), s).text(['WEL', 'ZUS', 'KLA'][col as number], 0, -0.0066, 0.0128, { at: 0.5 }); });
  d.strip(d.at(0, -0.497, 0.6), 0.46, [HEAT, BOOST, LINK, HIGH], 'num', { key: 'steel' });
  d.warn(d.on(c, 0, 0.142, -0.02), 0.36, 'tiles', 'dark'); d.lamps(d.on(c, 0, 0, -0.01), [[0.115, 0.105], [0, 0.118], [-0.115, 0.105]], 0.007); for (const s of SIDES) { d.rod('steel', c, [[s * 0.18, 0.1, -0.02], [s * 0.25, 0.14, 0], [s * 0.33, 0.13, 0.03]], 0.005, 8); d.ball('glow', 0.011, d.on(c, s * 0.332, 0.129, 0.031)); }
} };

/** Boreas B-8: one long temperature band sweeps round the pilot, a radiator of copper blades above it. */
const aldo: Console = { u: 0.95, up: 0.045, main: [0.66, 0.88, 1], make: d => {
  const S = d.S, n = 36, at = (t: number, y: number, z = 0) => { const a = (t - 0.5) * 1.36; return d.at(Math.sin(a) * 0.66, y, Math.cos(a) * 0.66 + z, 0.8, 1); };
  for (let i = 0; i < n; i++) S?.plane(at((i + 0.5) / n, -0.31)).cell('heat', (i + 0.5) / n, 0, 0, 0.0104, 0.026, 'box', { w: 1 });
  for (let i = 0; i < 9; i++) { const t = (i + 0.5) / 9; d.box('carbon', 0.108, 0.085, 0.02, d.on(at(t, -0.31), 0, 0, -0.02), 0.004); for (const s of SIDES) d.box('steel', 0.106, 0.012, 0.03, d.on(at(t, -0.31), 0, s * 0.037, -0.002), 0.004); }
  const blades = d.fine ? 46 : 15; for (let i = 0; i < blades; i++) d.box('copper', 0.0035, 0.05, 0.05, d.on(at((i + 0.5) / blades, -0.225, -0.01), 0, 0, 0, 0.2), 0.001); d.beam('copper', Array.from({ length: 9 }, (_, i) => { const a = (i / 8 - 0.5) * 1.4; return [Math.sin(a) * 0.655, -0.2, Math.cos(a) * 0.655] as P3; }), 0.011, 18); d.beam('copper', Array.from({ length: 9 }, (_, i) => { const a = (i / 8 - 0.5) * 1.4; return [Math.sin(a) * 0.65, -0.252, Math.cos(a) * 0.65] as P3; }), 0.008, 18);
  const c = d.at(0, -0.43, 0.64); d.crt(c, 0.3, 0.12, { deep: 0.02, hood: 'dark' })?.digits('kmh', 0.075, -0.018, 0.055, 4).text('KM/H', 0.088, -0.018, 0.0142, { tone: 'quiet' }).bar('speed', -0.14, -0.046, 0.14, -0.034, 40).digits('celsius', -0.088, 0.018, 0.0165, 4).text('GRAD C', -0.142, 0.042, 0.0128, { tone: 'quiet' });
  for (const s of SIDES) { const m = d.at(s * 0.29, -0.43, 0.58); d.crt(m, 0.2, 0.11, { deep: 0.014, side: s }); [rpm(s), hp(s), flap(s)].forEach((r, i) => d.meter(r, -0.094, 0.026 - i * 0.031, 0.188, 'bar', { h: 0.0135 })); }
  const b = d.at(0, -0.54, 0.61); d.box('dark', 0.5, 0.05, 0.03, d.on(b, 0, 0, -0.02), 0.01); S?.plane(b); [BOOST, LINK, HIGH].forEach((r, i) => d.meter(r, -0.235 + i * 0.162, -0.006, 0.146, 'bar', { h: 0.0135 })); d.warn(d.at(0, -0.262, 0.65), 0.38, 'strip', 'copper'); d.lamps(d.on(c, 0, 0, 0.004), [[0.17, 0.05], [0.17, 0.025], [0.17, 0]]); d.flanks('vents', 'dark');
} };

/** Ironclad M-4: armoured rings of hexagonal lamps on copper pipes, valves with hand wheels, rivets. */
const teemo: Console = { u: 0.47, up: 0.06, main: [1, 0.7, 0.36], make: d => {
  const c = d.at(0, -0.33, 0.66), ring = { alloy: ALLOY.brass, rim: 0.015, lip: 0.012, bolts: 8, deep: 0.022, lamps: 'hex' as const };
  d.alloy(ALLOY.iron, () => d.box('steel', 1.02, 0.12, 0.05, d.on(c, 0, -0.12, -0.05), 0.02)); d.strip_(c, [V(-0.5, -0.066, -0.0235), V(0.5, -0.066, -0.0235)], 0.0052, V(0, 1, 0));
  const place: [number, number, number, Channel, string, [Channel, number, number?], number, number][] = [[0, 0.03, 0.092, 'speed', 'KM/H', ['kmh', 4], 0.032, 20], [-0.205, 0.0, 0.062, 'rpm0', 'WELLE', ['turns0', 5], 0.0165, 14], [0.205, 0.0, 0.062, 'rpm1', 'WELLE', ['turns1', 5], 0.0165, 14], [-0.355, 0.045, 0.056, 'heat', '°C', ['celsius', 4], 0.0185, 12], [0.355, 0.045, 0.056, 'boost', 'BAR', ['bar', 1, 1], 0.0215, 12]];
  for (const [x, y, r, ch, unit, num, h, ticks] of place) { d.display(c, x, y, r, ch, { ...ring, unit, num, h, ticks, side: ch === 'rpm0' ? -1 : ch === 'rpm1' ? 1 : 0, bar: x ? undefined : 'boost' }); d.pipe('copper', c, [[x, y - r, -0.03], [x, -0.1, -0.03], [x * 0.97, -0.13, -0.04], [x * 0.95, -0.17, -0.09]], 0.013, 1); }
  for (const s of SIDES) { d.wheel(d.on(c, s * 0.115, -0.105, 0.02), 0.034, 'hull'); d.wheel(d.on(c, s * 0.455, -0.085, 0.016), 0.03, 'hull'); }
  const b = d.at(0, -0.56, 0.62); d.alloy(ALLOY.iron, () => d.box('steel', 0.98, 0.12, 0.04, d.on(b, 0, 0, -0.055), 0.02)); d.corners(d.on(b, 0, 0, -0.034), 0.465, 0.045, 0.007); d.strip(b, 0.76, [hp(-1), flap(-1), HEAT, BOOST, LINK, HIGH, flap(1), hp(1)], 'num', { key: 'copper' });
  d.warn(d.on(c, 0, 0.158, -0.03), 0.42, 'tiles', 'copper'); d.lamps(d.on(c, 0, -0.112, -0.02), [[0.028, 0], [0, 0], [-0.028, 0]], 0.0085); d.flanks('pipes', 'dark');
} };

/** Starling F-2: a gull-wing blade of polished metal; hairlines draw what other racers print. */
const elana: Console = { u: 0.95, up: 0.015, main: [1, 0.9, 0.95], make: d => {
  const c = d.at(0, -0.34, 0.66), S = d.S, gull: [number, number][] = [[-0.6, 0.035], [-0.46, 0.078], [-0.3, 0.092], [-0.15, 0.062], [0, 0.03], [0.15, 0.062], [0.3, 0.092], [0.46, 0.078], [0.6, 0.035]];
  d.brow('hull', c, gull, -0.09, 0.04, 0.008, ['chrome', 0.0045], 0.004, SEC); d.brow('hull', c, gull.map(([x, y]) => [x * 0.93, y * 0.35 - 0.135] as [number, number]), -0.05, 0.03, 0.007, ['chrome', 0.0038], 0.002);
  d.box('carbon', 0.98, 0.17, 0.012, d.on(c, 0, -0.03, -0.045), 0.005); S?.screen(d.on(c, 0, -0.03, -0.038), 0.94, 0.15, 0, 2.6).wave('boost', -0.2, -0.066, 0.2, 0.034, { tone: 'accent' }).digits('kmh', 0.08, -0.03, 0.054, 4, 0, { lift: 0.016 }).text('KM/H', 0, -0.058, 0.0135, { at: 0.5, tone: 'quiet', lift: 0.016 }).arc('speed', 0, -0.13, 0.215, 1.5, 90, { lift: 0.008 });
  for (const s of SIDES) { const i = bank(s); [[`rpm${i}`, 'WEL', 'plain'], [`hp${i}`, 'ZUS', 'state'], [`flap${i}`, 'KLA', 'plain']].forEach(([ch, l, st], k) => { const x = s * (0.222 + k * 0.047), y = 0.012 - k * 0.006; S?.bar(ch as Channel, x - 0.0014, -0.03, x + 0.0014, y + 0.034, 0, st as BarStyle, { up: true, side: s, lift: 0.006 }).cell(ch as Channel, -1, x, -0.0355, 0.0042, 0.0042, 'diamond', { side: s, tone: 'accent', lift: 0.006 }).text(l, x, -0.06, 0.0128, { at: 0.5, tone: 'quiet', side: s }); }); S?.digits(`turns${i}`, s * 0.22 + 0.0195, 0.052, 0.0138, 3, 0, { side: s, ten: 2 }).digits(`state${i}`, s * 0.271 + 0.0195, 0.052, 0.0138, 3, 0, { side: s }); }
  d.strip(d.at(0, -0.505, 0.63), 0.56, [HEAT, BOOST, LINK, HIGH], 'num', { key: 'chrome', frame: 0.006, back: 'chrome' });
  d.warn(d.on(c, 0, 0.074, -0.03), 0.38, 'strip', 'chrome'); d.lamps(d.on(c, 0, -0.03, -0.034), [[0.142, 0.056], [0.158, 0.056], [0.174, 0.056]], 0.0045); d.flanks('pads', 'hull', SEC);
} };

/** Widder W-3: the panel hangs in four springs between rubber bumpers; a bar shows the last blow. */
const odo: Console = { u: 1, up: 0.06, main: [0.8, 1, 0.5], make: d => {
  const c = d.at(0, -0.345, 0.68), S = d.S; d.box('rubber', 1.02, 0.07, 0.09, d.on(c, 0, 0.115, -0.05), 0.034); d.box('rubber', 1.0, 0.05, 0.08, d.on(c, 0, -0.158, -0.05), 0.024); if (d.fine) for (let i = 0; i < 9; i++) d.box('dark', 0.012, 0.074, 0.094, d.on(c, (i - 4) * 0.115, 0.115, -0.05), 0.004);
  for (const s of SIDES) for (const y of [0.055, -0.115]) { d.coil('steel', d.on(c, s * 0.445, y, -0.03, 0, 0, s * (y > 0 ? 0.5 : -0.5)), 0.12, 0.019, 0.0048, 7); d.disc('chrome', 0.008, 0.02, d.on(c, s * 0.395, y - 0.02 * Math.sign(y), -0.012), 10); }
  d.box('dark', 0.78, 0.215, 0.035, d.on(c, 0, -0.03, -0.045), 0.02); d.crt(d.on(c, 0, 0.022), 0.6, 0.06, { deep: 0.016, key: 'rubber', frame: 0.018 });
  for (let i = 0; i < 14; i++) for (const s of SIDES) S?.cell('shock', (i + 0.5) / 14, s * (0.012 + (i + 0.5) * 0.0198), 0.004, 0.0088, 0.017, 'box', { w: 1 }); S?.text('STOSS', 0, -0.0275, 0.0128, { at: 0.5, tone: 'quiet' });
  d.crt(d.on(c, 0, -0.082), 0.24, 0.08, { deep: 0.016, key: 'steel' })?.digits('kmh', 0.055, -0.02, 0.048, 4).text('KM/H', 0.065, -0.02, 0.0135, { tone: 'quiet' }).bar('speed', -0.112, -0.034, 0.112, -0.027, 0);
  for (const s of SIDES) { d.crt(d.on(c, s * 0.262, -0.082), 0.2, 0.08, { deep: 0.012, key: 'steel', side: s }); [rpm(s), hp(s), flap(s)].forEach((r, i) => d.meter(r, -0.095, 0.017 - i * 0.0235, 0.19, 'cells', { h: 0.0135, n: 7, shape: 'box' })); }
  d.strip(d.at(0, -0.575, 0.63), 0.6, [HEAT, BOOST, LINK, HIGH], 'num', { key: 'rubber' });
  d.warn(d.on(c, 0, 0.115, 0.004), 0.42, 'tiles', 'dark'); d.lamps(d.on(c, 0, 0, -0.024), [[0.342, 0.03], [0.342, 0.012], [0.342, -0.006]]); d.flanks('breakers', 'rubber');
} };

/** Tarn Cyclone: two housings built like the rotors, in the window of each the shaft speed stands over a running band of light. */
const cyclone: Console = { u: 1.02, up: 0.02, main: [1, 0.78, 0.5], make: d => {
  const c = d.at(0, -0.33, 0.68), S = d.S; for (const s of SIDES) {
    const m = d.on(c, s * 0.285, 0.02, -0.03, 0, -s * 0.12), i = bank(s); d.pb.add('steel', cyl(0.078, 0.078, 0.27, d.fine ? 40 : 12).rotateZ(HALF), m); for (const e of [-0.145, 0.145]) { d.pb.add('dark', cyl(0.094, 0.094, 0.022, d.fine ? 40 : 12).rotateZ(HALF), d.on(m, e)); if (d.fine) for (let k = 0; k < 10; k++) d.pb.add('chrome', cyl(0.005, 0.005, 0.027, 6).rotateZ(HALF), d.on(m, e, Math.cos(k * 0.628) * 0.078, Math.sin(k * 0.628) * 0.078)); }
    d.crt(d.on(m, 0, 0, 0.092), 0.248, 0.078, { deep: 0.012, key: 'dark', frame: 0.0092, side: s })?.digits(`turns${i}`, 0.112, -0.0125, 0.042, 5).bar(`rpm${i}`, -0.116, -0.031, 0.116, -0.021, 30); for (const y of [-0.053, 0.0625]) d.box('steel', 0.29, y > 0 ? 0.022 : 0.016, 0.02, d.on(m, 0, y, 0.078), 0.005); d.tag(d.on(m, 0, 0, 0.0892), s < 0 ? 'WELLE LINKS' : 'WELLE RECHTS', 0, 0.0562, 0.0132); S?.plane(d.on(m, 0, -0.068, 0.07), s).belt(`rpm${i}`, -0.13, -0.008, 0.13, 0.008, 12, s); d.box('dark', 0.28, 0.026, 0.012, d.on(m, 0, -0.068, 0.061), 0.004);
  }
  d.box('hull', 0.23, 0.21, 0.05, d.on(c, 0, 0, -0.078), 0.02, SEC); d.display(c, 0, 0.032, 0.082, 'speed', { alloy: ALLOY.brass, lamps: 'diamond', num: ['kmh', 4], h: 0.028, unit: 'KM/H', ticks: 22, rim: 0.012 });
  const b = d.at(0, -0.51, 0.63); d.crt(b, 0.84, 0.092, { key: 'dark', deep: 0.014 }); [hp(-1), flap(-1), HEAT, BOOST, LINK, HIGH, flap(1), hp(1)].forEach((r, i) => d.meter({ ...r, label: ['ZUSTAND', 'KLAPPE', 'HITZE', 'LADER', 'BINDER', 'BODEN', 'KLAPPE', 'ZUSTAND'][i] }, -0.415 + i * 0.104, -0.04, 0.1, 'tube', { tall: 0.052, wet: true, h: 0.0128 }));
  d.crt(d.on(c, 0, -0.088, 0.004), 0.19, 0.03, { deep: 0.006, key: 'dark', frame: 0.007 })?.digits('celsius', -0.028, -0.008, 0.0165, 4).text('°C', -0.022, -0.008, 0.0134, { tone: 'quiet' }).digits('metres', 0.066, -0.008, 0.0165, 2, 1).text('M', 0.072, -0.008, 0.0134, { tone: 'quiet' });
  d.warn(d.on(c, 0, 0.152, -0.02), 0.4, 'tiles', 'steel'); d.lamps(d.on(c, 0, 0, -0.022), [[0.09, 0.09], [-0.09, 0.09], [0.09, -0.028]], 0.007); d.flanks('levers', 'dark');
} };

/** Lyss Halo-9: a large ring carries every scale, its middle stays open for the view. */
const halo: Console = { u: 1.02, up: 0.07, main: [0.6, 1, 0.95], make: d => {
  const c = d.at(0, -0.335, 0.67), S = d.S, m = d.on(c, 0, 0.022).scale(V(0.93, 0.93, 0.93)), T = (r: number, t: number, key: MatKey, z = 0) => d.pb.add(key, torus(r, t, d.fine ? 12 : 5, d.fine ? 80 : 24), d.on(m, 0, 0, z)); T(0.208, 0.0105, 'chrome'); T(0.148, 0.006, 'steel', 0.004); T(0.102, 0.0045, 'steel', 0.008);
  for (let i = 0; i < 5; i++) { const a = Math.PI * (0.5 + (i - 2) * 0.36) + Math.PI, x = Math.cos(a), y = Math.sin(a); d.rod('steel', m, [[x * 0.1, y * 0.1, 0.006], [x * 0.215, y * 0.215, -0.004]], 0.0045, 2); }
  S?.plane(d.on(m, 0, 0, 0.004)).arc('speed', 0, 0, 0.206, 4.9, 72).arc('heat', 0, 0, 0.146, 1.5, 16, { tone: 'accent' }); for (const s of SIDES) S?.plane(d.on(m, 0, 0, 0.006, 0, 0, -s * 1.62), s).arc(`rpm${bank(s)}`, 0, 0, 0.146, 1.5, 20);
  d.crt(d.on(m, 0, -0.012, 0.002), 0.13, 0.05, { deep: 0.006, key: 'chrome', frame: 0.005 })?.digits('kmh', 0.058, -0.017, 0.034, 4); d.tag(d.on(m, 0, 0, 0.008), 'KM/H', 0, -0.062, 0.0135); d.lamps(d.on(m, 0, 0, 0.012), [[0.052, 0.055], [0, 0.07], [-0.052, 0.055]], 0.006);
  for (const s of SIDES) { const q = d.on(c, s * 0.355, -0.012, 0.01, 0, -s * 0.16); [hp(s), flap(s)].forEach((r, i) => { const w = d.on(q, s * (i ? 0.052 : -0.052), i ? -0.052 : 0.036); T; d.pb.add('chrome', torus(0.056, 0.005, d.fine ? 10 : 4, d.fine ? 44 : 14), w); d.disc('carbon', 0.053, 0.006, d.on(w, 0, 0, -0.008), 28); S?.plane(d.on(w, 0, 0, -0.003), s); d.meter(r, -0.052, -0.052, 0.104, 'arc', { h: 0.0165 }); }); d.rod('chrome', c, [[s * 0.21, -0.02, -0.004], [s * 0.27, -0.03, -0.01], [s * 0.36, 0.0, -0.01]], 0.006, 6); d.rod('chrome', c, [[s * 0.42, -0.06, -0.004], [s * 0.5, -0.1, 0.0], [s * 0.6, -0.12, 0.0]], 0.007, 6); }
  d.brace([0.25, -0.588, 0.67], [0.365, -0.495, 0.777]); d.strip(d.at(0, -0.585, 0.63), 0.56, [HEAT, BOOST, LINK, HIGH], 'num', { key: 'chrome' }); d.warn(d.on(c, 0, 0.243, -0.02), 0.32, 'strip', 'chrome'); d.flanks('pads', 'hull', SEC);
} };

/** Dorn Manta: a wide artificial horizon between folded matt plates. */
const manta: Console = { u: 1.3, main: [1, 0.86, 0.5], make: d => {
  const c = d.at(0, -0.35, 0.66), S = d.S; for (const s of SIDES) { d.box('dark', 0.5, 0.022, 0.13, d.on(c, s * 0.235, 0.104, -0.02, 0.12, 0, s * 0.035), 0.004); d.box('dark', 0.34, 0.2, 0.016, d.on(c, s * 0.41, -0.03, -0.035, 0, -s * 0.3), 0.003); d.box('hull', 0.022, 0.23, 0.05, d.on(c, s * 0.262, -0.012, -0.005, 0, 0, s * 0.12), 0.003, SEC); }
  d.crt(d.on(c, 0, 0.005), 0.46, 0.17, { deep: 0.024, key: 'dark', frame: 0.017 })?.ball(0, 0, 0.23, 0.085, 2.7).digits('kmh', -0.122, 0.016, 0.03, 4, 0, { lift: 0.008 }).text('KM/H', -0.177, 0.056, 0.0135, { at: 0.5, lift: 0.008 }).digits('metres', 0.219, 0.016, 0.03, 2, 1, { lift: 0.008 }).text('BODEN M', 0.172, 0.056, 0.0135, { at: 0.5, lift: 0.008 }).bar('speed', -0.226, -0.02, -0.13, -0.013, 0, 'plain', { lift: 0.008 }).bar('height', 0.13, -0.02, 0.226, -0.013, 0, 'plain', { lift: 0.008 });
  for (const s of SIDES) { d.crt(d.on(c, s * 0.395, -0.02, 0.01, 0, -s * 0.3), 0.17, 0.15, { deep: 0.012, key: 'dark', side: s }); [rpm(s), flap(s), hp(s)].forEach((r, i) => d.meter(r, -0.082 + i * 0.056, -0.066, 0.052, 'up', { tall: 0.082, h: 0.0128, label: ['WEL', 'KLA', 'ZUS'][i] })); S?.digits(`turns${bank(s)}`, -0.004, 0.054, 0.0138, 3, 0, { ten: 2 }).digits(`state${bank(s)}`, 0.078, 0.054, 0.0138, 3); }
  const b = d.at(0, -0.51, 0.62); d.box('dark', 0.74, 0.066, 0.03, d.on(b, 0, 0, -0.055, 0.1), 0.004); d.crt(b, 0.66, 0.042, { key: 'dark' }); [HEAT, BOOST, LINK].forEach((r, i) => d.meter(r, -0.322 + i * 0.217, -0.007, 0.205, 'bar', { h: 0.0142 })); d.warn(d.on(c, 0, 0.132, -0.02), 0.44, 'strip', 'dark'); d.lamps(d.on(c, 0, 0, 0.004), [[0.05, -0.0905], [0, -0.0905], [-0.05, -0.0905]], 0.0052); d.flanks('switches', 'dark', undefined, -0.45, 0.7);
} };

/** Quill Voltspire: glowing gas in glass tubes behind a cage, discharges between copper posts. */
const volt: Console = { u: 0.76, up: 0.045, main: [0.82, 0.74, 1], make: d => {
  const c = d.at(0, -0.35, 0.66), S = d.S; d.alloy(ALLOY.burnt, () => { d.box('steel', 0.96, 0.05, 0.09, d.on(c, 0, -0.115, -0.03), 0.014); d.box('steel', 0.9, 0.028, 0.06, d.on(c, 0, 0.118, -0.03), 0.01); }); d.box('carbon', 0.9, 0.22, 0.012, d.on(c, 0, 0, -0.055), 0.004);
  const set: Read[] = [flap(-1), hp(-1), rpm(-1), HEAT, BOOST, rpm(1), hp(1), flap(1)], xs = [-0.4, -0.33, -0.255, -0.17, 0.17, 0.255, 0.33, 0.4]; set.forEach((r, i) => { const m = d.on(c, xs[i], 0, -0.012), big = i === 2 || i === 5; const w = big ? 0.021 : 0.0145; for (const y of [-0.084, 0.095]) d.disc('copper', w * 1.25, 0.022, d.on(m, 0, y, 0, HALF), 18); S?.plane(m, r.side ?? 0).tube(r.ch, -w, -0.074, w, 0.085, { tone: r.tone ?? (r.ch === 'heat' ? 'red' : 'main') }).text(['KLAP', 'ZUST', 'WELLE', 'HITZE', 'LADER', 'WELLE', 'ZUST', 'KLAP'][i], 0, -0.122, 0.0132, { at: 0.5, w: 1, lift: 0.033 }); });
  for (const x of [-0.445, -0.365, -0.292, -0.213, 0.213, 0.292, 0.365, 0.445]) d.rod('steel', c, [[x, -0.1, 0.012], [x, 0, 0.02], [x, 0.11, 0.012]], 0.0034, 4);
  d.well(d.on(c, 0, 0.0), 0.106, { deep: 0.04, rim: 0.016, bolts: 8, alloy: ALLOY.burnt })?.wave('binder', -0.095, -0.004, 0.095, 0.09, { tone: 'accent' }).digits('kmh', 0.062, -0.042, 0.036, 4, 0, { lift: 0.02 }).text('KM/H', 0, -0.068, 0.0135, { at: 0.5, tone: 'quiet', lift: 0.02 }).arc('speed', 0, 0, 0.103, 4.4, 40, { lift: 0.008 });
  d.strip(d.at(0, -0.54, 0.62), 0.6, [HEAT, BOOST, LINK, HIGH], 'num', { key: 'copper' }); for (const s of SIDES) { d.pb.add('copper', cyl(0.006, 0.018, 0.03, d.fine ? 16 : 6), d.on(c, s * 0.445, 0.142, -0.02)); d.ball('glow', 0.0085, d.on(c, s * 0.445, 0.16, -0.02)); }
  d.warn(d.on(c, 0, 0.158, -0.03), 0.42, 'strip', 'copper'); d.lamps(d.on(c, 0, -0.115, 0.016), [[0.03, 0], [0, 0], [-0.03, 0]], 0.0062); d.flanks('coils', 'dark');
} };

/** Kestrel VX-9: two large displays with two rings each (shaft outside, condition inside), a twin-hump cowl of carbon. */
const kestrel: Console = { u: 1.06, up: 0.03, main: [1, 0.86, 0.5], make: d => {
  const c = d.at(0, -0.335, 0.68); d.brow('carbon', c, [[-0.5, -0.08], [-0.44, 0.04], [-0.32, 0.115], [-0.2, 0.128], [-0.09, 0.09], [0, 0.066], [0.09, 0.09], [0.2, 0.128], [0.32, 0.115], [0.44, 0.04], [0.5, -0.08]], -0.12, 0.05, 0.009, ['steel', 0.006]); d.box('carbon', 0.9, 0.22, 0.014, d.on(c, 0, -0.02, -0.05), 0.005);
  for (const s of SIDES) { d.display(c, s * 0.206, 0.006, 0.096, `rpm${bank(s)}`, { num: [`turns${bank(s)}`, 5], h: 0.0192, unit: 'WELLE', ticks: 40, inner: [`hp${bank(s)}`, 'green'], side: s, deep: 0.03, rim: 0.012 }); d.display(d.on(c, s * 0.352, -0.062, 0.03, 0, -s * 0.22), 0, 0, 0.045, s < 0 ? 'heat' : 'boost', { num: s < 0 ? ['celsius', 4] : ['bar', 1, 1], h: 0.0165, unit: s < 0 ? '°C' : 'BAR', ticks: 14 }); }
  d.display(c, 0, -0.034, 0.068, 'speed', { num: ['kmh', 4], h: 0.0245, unit: 'KM/H', ticks: 28 }); d.strip(d.at(0, -0.515, 0.63), 0.84, [flap(-1), HEAT, BOOST, LINK, HIGH, flap(1)], 'num', { key: 'steel' });
  d.warn(d.on(c, 0, 0.108, -0.02), 0.34, 'strip', 'carbon'); d.lamps(d.on(c, 0, 0, -0.03), [[0.045, 0.058], [0, 0.064], [-0.045, 0.058]]); d.flanks('switches', 'carbon');
} };

/** Vanta Rift: three shards of black glass; dim figures lie deep inside, claws of ceramic hold them. */
const vanta: Console = { u: 1.06, up: 0.045, main: [0.72, 0.52, 1], make: d => {
  const c = d.at(0, -0.34, 0.68), S = d.S, shard = (m: M, w: number, h: number, side: -1 | 0 | 1) => { d.box('visor', w + 0.03, h + 0.03, 0.05, d.on(m, 0, 0, -0.03, 0, 0, side * 0.04), 0.016); d.box('visor', w * 0.5, h * 0.4, 0.04, d.on(m, (side || 1) * w * 0.4, h * 0.45, -0.034, 0, 0, side * 0.5 + 0.2), 0.008); return S?.screen(d.on(m, 0, 0, -0.0035), w, h, side, 6.5); };
  shard(c, 0.34, 0.21, 0)?.digits('kmh', 0.11, -0.03, 0.062, 4).text('KM/H', 0, -0.056, 0.0142, { at: 0.5, tone: 'quiet' }).arc('speed', 0, -0.036, 0.13, 2.5, 34).bar('binder', -0.15, -0.092, 0.15, -0.085, 0, 'plain', { tone: 'accent' }).digits('link', 0.156, -0.074, 0.0138, 3, 0, { tone: 'accent' }).text('BINDER', -0.156, -0.074, 0.0132, { tone: 'quiet' });
  for (const s of SIDES) { shard(d.on(c, s * 0.345, 0.012, 0.03, 0, -s * 0.34, -s * 0.05), 0.25, 0.18, s); [rpm(s), hp(s), flap(s), s < 0 ? HEAT : BOOST].forEach((r, i) => d.meter(r, -0.115, 0.048 - i * 0.037, 0.23, 'bar')); for (const [x, y, k] of [[0.18, 0.13, 1], [0.49, 0.11, 0.8]] as const) d.pb.add('dark', lathe(prof([[0.001, 0.11 * k], [0.008, 0.05 * k], [0.016, -0.04], [0.012, -0.09]]), d.fine ? 20 : 6, 0), d.on(c, s * x, y - 0.02, -0.02, -1.1, 0, -s * 0.35)); d.rod('glow', c, [[s * 0.176, -0.118, -0.004], [s * 0.184, 0, 0.002], [s * 0.172, 0.1, -0.004]], 0.0024, 6); }
  const b = d.at(0, -0.535, 0.63); d.brace([0.22, -0.532, 0.64], [0.305, -0.43, 0.715]); d.box('visor', 0.5, 0.05, 0.03, d.on(b, 0, 0, -0.017), 0.012); S?.screen(b, 0.48, 0.036, 0, 4); d.meter(HIGH, -0.23, -0.007, 0.21, 'bar'); S?.text('RUNDE', 0.06, -0.007, 0.0142, { tone: 'quiet' }).digits('lap', 0.17, -0.007, 0.0165, 1); d.warn(d.on(c, 0, 0.142, -0.01), 0.36, 'strip', 'visor'); d.lamps(d.on(b, 0, 0, 0.001), [[0.225, 0], [0.205, 0], [0.19, 0]], 0.0052); d.flanks('pads', 'dark');
} };

/** CODEX-01: a rack of plug-in units with handles; blocks of light instead of pointers. */
const codex: Console = { u: 1.2, main: [0.62, 1, 0.92], make: d => {
  const c = d.at(0, -0.35, 0.66), S = d.S, unit = (x: number, w: number, side: -1 | 0 | 1, z: number) => { const m = d.on(c, x, 0, z); d.box('steel', w - 0.006, 0.236, 0.04, d.on(m, 0, 0, -0.052), 0.005); for (const y of [-0.104, 0.104]) { d.rod('chrome', m, [[-w * 0.24, y, -0.024], [-w * 0.24, y, 0.004], [w * 0.24, y, 0.004], [w * 0.24, y, -0.024]], 0.0036, 6); d.bolts(d.on(m, 0, y, -0.025), [[-w * 0.41, 0], [w * 0.41, 0]], 0.005); } d.crt(d.on(m, 0, 0, -0.018), w - 0.034, 0.158, { deep: 0.008, frame: 0.007, key: 'dark', side }); };
  d.box('hull', 1.04, 0.03, 0.12, d.on(c, 0, 0.142, -0.03), 0.01); d.box('hull', 1.04, 0.026, 0.1, d.on(c, 0, -0.14, -0.03), 0.01, SEC); for (const s of SIDES) d.box('hull', 0.026, 0.3, 0.12, d.on(c, s * 0.52, 0, -0.03), 0.01);
  unit(0, 0.31, 0, 0.012); S?.digits('kmh', 0.103, -0.026, 0.074, 4); for (let i = 0; i < 20; i++) S?.cell('speed', (i + 0.5) / 20, (i - 9.5) * 0.0134, -0.052, 0.0055, 0.0135, 'box', { tone: i > 15 ? 'accent' : 'main' }); S?.text('KM/H', -0.13, 0.0575, 0.0135, { tone: 'quiet' }).text('RUNDE', 0.045, 0.0575, 0.0135, { tone: 'quiet' }).digits('lap', 0.132, 0.0575, 0.0145, 1);
  for (const s of SIDES) { unit(s * 0.244, 0.17, s, 0); [rpm(s), hp(s), flap(s)].forEach((r, k) => { const x = (k - 1) * 0.044; for (let i = 0; i < 9; i++) S?.cell(r.ch, (i + 0.5) / 9, x, -0.042 + i * 0.0112, 0.0172, 0.0044, 'box', { side: s, w: styleOf(r) }); S?.text(['WEL', 'ZUS', 'KLA'][k], x, -0.068, 0.0132, { at: 0.5, tone: 'quiet' }); }); S?.digits(`turns${bank(s)}`, 0.063, 0.0605, 0.0138, 3, 0, { ten: 2 }); unit(s * 0.42, 0.16, 0, -0.012); (s < 0 ? [HEAT, HIGH] : [BOOST, LINK]).forEach((r, i) => { d.meter(r, -0.06, 0.012 - i * 0.066, 0.12, 'num', { h: 0.0135 }); }); }
  d.warn(d.on(c, 0, 0.182, -0.02), 0.44, 'tiles', 'steel'); d.lamps(d.on(c, 0, 0.142, 0.031), [[0.04, 0], [0, 0], [-0.04, 0]], 0.0066); d.tag(d.on(c, 0.36, 0.142, 0.0315), 'CODEX-01', 0, -0.007, 0.014); d.flanks('switches', 'steel', undefined, -0.46, 0.7);
} };

/** Vesper K-6: a moon that wanes when the binder loses power, stars for the speed along a crescent. */
const vesper: Console = { u: 1.06, up: 0.045, main: [0.72, 1, 0.94], make: d => {
  const c = d.at(0, -0.345, 0.68), S = d.S, arc = (t: number, r: number): [number, number] => { const a = (t - 0.5) * 2.5; return [Math.sin(a) * r * 1.62, Math.cos(a) * r - 0.075]; };
  d.brow('hull', c, Array.from({ length: 9 }, (_, i) => arc(i / 8, 0.262)), -0.1, 0.035, 0.012, ['copper', 0.008], 0.004); d.brow('copper', c, Array.from({ length: 9 }, (_, i) => arc(0.11 + i / 8 * 0.78, 0.205)), -0.04, 0.0, 0.006); d.box('carbon', 0.72, 0.2, 0.012, d.on(c, 0, -0.03, -0.045), 0.005);
  for (let i = 0; i < 26; i++) { const [x, y] = arc((i + 0.5) / 26, 0.232), big = i % 5 === 2; S?.plane(d.on(c, x, y, -0.004)).cell('speed', (i + 0.5) / 26, 0, 0, big ? 0.0115 : 0.0072, big ? 0.0115 : 0.0072, big ? 'diamond' : 'round', { tone: i > 21 ? 'red' : 'main' }); } d.brow('dark', c, Array.from({ length: 9 }, (_, i) => arc(i / 8, 0.232)), -0.03, -0.008, 0.036);
  d.can(d.on(c, 0, 0.012), 0.088, { deep: 0.02, rim: 0.013, lip: 0.012, alloy: ALLOY.brass, bolts: 12 }); S?.plane(d.on(c, 0, 0.012, -0.018)).moon('binder', 0, 0, 0.087); d.lamps(d.on(c, 0, 0, 0.002), [[0.1, -0.058], [-0.1, -0.058], [-0.084, -0.078]], 0.006);
  for (const s of SIDES) { d.crt(d.on(c, s * 0.225, -0.032, -0.012, 0, -s * 0.14), 0.2, 0.128, { deep: 0.012, key: 'copper', side: s }); [rpm(s), hp(s), flap(s)].forEach((r, i) => d.meter(r, -0.092, 0.032 - i * 0.036, 0.184, 'bar', { h: 0.0135 })); d.coil('copper', d.on(c, s * 0.41, -0.07, -0.01, 0, 0, s * 0.9), 0.17, 0.03, 0.0062, 9); }
  const b = d.at(0, -0.53, 0.63); d.brace([0.455, -0.355, 0.715], [0.55, -0.435, 0.64]); d.crt(b, 0.74, 0.068, { key: 'copper' })?.digits('kmh', 0.066, -0.023, 0.046, 4).text('KM/H', 0.074, -0.023, 0.0135, { tone: 'quiet' }); d.meter(HEAT, -0.36, -0.0215, 0.11, 'num'); d.meter(LINK, -0.23, -0.0215, 0.1, 'num'); d.meter(HIGH, 0.14, -0.0215, 0.1, 'num'); d.meter(BOOST, 0.252, -0.0215, 0.1, 'num'); d.warn(d.on(c, 0, -0.118, 0.012), 0.36, 'strip', 'copper'); d.flanks('coils', 'hull', SEC);
} };

/** Bastion R-4: freighter gear – knife switches, conduit, a red mushroom button, two small green tubes. */
const bastion: Console = { u: 1.12, up: 0.075, main: [0.5, 1, 0.56], make: d => {
  const c = d.at(0, -0.35, 0.68); d.box('hull', 1.02, 0.25, 0.05, d.on(c, 0, 0, -0.065), 0.02, SEC); d.box('hazard', 1.02, 0.026, 0.052, d.on(c, 0, 0.132, -0.06), 0.006); d.corners(d.on(c, 0, 0, -0.04), 0.485, 0.1, 0.009);
  for (const s of SIDES) { d.crt(d.on(c, s * 0.18, 0.024), 0.2, 0.15, { deep: 0.03, key: 'dark', frame: 0.02, hood: 'dark', hoodLen: 0.075, side: s }); [rpm(s), hp(s), flap(s), s < 0 ? HEAT : BOOST].forEach((r, i) => d.meter(r, -0.094, 0.045 - i * 0.0335, 0.188, 'cells', { h: 0.0135, n: 8, shape: 'box' })); }
  for (const s of SIDES) for (let i = 0; i < 2; i++) { const m = d.on(c, s * (0.352 + i * 0.09), 0.02, -0.036); d.box('dark', 0.062, 0.16, 0.022, m, 0.005); for (const y of [-0.055, 0.055]) d.box('copper', 0.03, 0.022, 0.03, d.on(m, 0, y, 0.018), 0.003); d.rod('steel', m, [[-0.011, -0.05, 0.026], [-0.011, 0.02, 0.05], [-0.011, 0.075, 0.062]], 0.0045, 4); d.rod('steel', m, [[0.011, -0.05, 0.026], [0.011, 0.02, 0.05], [0.011, 0.075, 0.062]], 0.0045, 4); d.pb.add('hull', cyl(0.0115, 0.0115, 0.056, d.fine ? 16 : 6).rotateZ(HALF), d.on(m, 0, 0.08, 0.064)); }
  d.disc('dark', 0.026, 0.02, d.on(c, 0, 0.055, -0.03), 24); d.disc('hazard', 0.034, 0.006, d.on(c, 0, 0.055, -0.038), 24); d.pb.add('hull', sphere(0.024, d.fine ? 24 : 8, d.fine ? 12 : 4), d.on(c, 0, 0.055, -0.014)); d.tag(d.on(c, 0, 0, -0.0385), 'NOTAUS', 0, 0.006, 0.0132);
  d.crt(d.at(0, -0.475, 0.63), 0.5, 0.07, { deep: 0.018, key: 'dark', frame: 0.018 })?.digits('kmh', -0.06, -0.022, 0.044, 4).text('KM/H', -0.052, -0.022, 0.0135, { tone: 'quiet' }).bar('speed', -0.235, 0.029, 0.235, 0.032, 0); d.meter(HEAT, 0.022, -0.0225, 0.1, 'num'); d.meter(HIGH, 0.132, -0.0225, 0.1, 'num');
  const b = d.at(0, -0.575, 0.6); d.crt(b, 0.5, 0.03, { key: 'dark' }); d.meter(LINK, -0.24, -0.007, 0.23, 'bar'); d.meter(BOOST, 0.01, -0.007, 0.23, 'bar');
  for (const s of SIDES) d.pipe('steel', c, [[s * 0.5, 0.1, -0.02], [s * 0.56, 0.06, 0.02], [s * 0.57, -0.1, 0.03], [s * 0.56, -0.26, 0.04]], 0.016, 3); d.warn(d.on(c, 0, 0.17, -0.05), 0.42, 'tiles', 'dark'); d.lamps(d.on(c, 0, 0, -0.036), [[0.028, -0.055], [0, -0.055], [-0.028, -0.055]], 0.0085); d.flanks('breakers', 'hull', SEC);
} };

/** GPT-01: a lattice of cold light, frosted pipes, copper coolers left and right. */
const gpt01: Console = { u: 1.16, up: 0.035, main: [0.66, 0.92, 1], make: d => {
  const c = d.at(0, -0.345, 0.66), S = d.S; d.crt(c, 0.4, 0.2, { deep: 0.034, key: 'chrome', frame: 0.016 })?.grid('heat', -0.196, -0.096, 0.196, 0.096, 28, 14).digits('kmh', 0.092, -0.03, 0.064, 4, 0, { lift: 0.018 }).text('KM/H', -0.182, 0.056, 0.0145, { lift: 0.012 }).bar('speed', -0.18, 0.082, 0.18, 0.09, 0, 'plain', { lift: 0.012 }).digits('celsius', 0.182, 0.056, 0.0158, 4, 0, { lift: 0.012 }).text('GRAD C', 0.108, 0.056, 0.0132, { at: 1, lift: 0.012 });
  for (const s of SIDES) { const n = d.fine ? 17 : 6; for (let i = 0; i < n; i++) d.box('copper', 0.004, 0.2, 0.05, d.on(c, s * (0.235 + (i + 0.5) / n * 0.085), 0, -0.02, 0, s * 0.12), 0.001); for (const y of [-0.07, 0, 0.07]) d.rod('copper', c, [[s * 0.225, y, -0.02], [s * 0.33, y, -0.02]], 0.007, 2); d.crt(d.on(c, s * 0.425, -0.006, 0.02, 0, -s * 0.3), 0.17, 0.17, { deep: 0.014, key: 'chrome', side: s }); [rpm(s), hp(s), flap(s)].forEach((r, i) => d.meter(r, -0.082 + i * 0.056, -0.076, 0.052, 'up', { tall: 0.1, h: 0.0128, label: ['WEL', 'ZUS', 'KLA'][i] })); S?.digits(`turns${bank(s)}`, 0.0, 0.064, 0.0132, 3, 0, { ten: 2 }).digits(`state${bank(s)}`, 0.08, 0.064, 0.0132, 3); d.pipe('chrome', c, [[s * 0.24, 0.14, -0.05], [s * 0.36, 0.15, -0.03], [s * 0.52, 0.12, 0.02], [s * 0.6, 0, 0.07]], 0.013, 3); d.pipe('chrome', c, [[s * 0.23, 0.17, -0.06], [s * 0.37, 0.182, -0.04], [s * 0.55, 0.15, 0.02], [s * 0.64, 0.02, 0.07]], 0.009, 3); }
  const b = d.at(0, -0.52, 0.62); d.brace([0.16, -0.405, 0.7], [0.16, -0.525, 0.645]); d.crt(b, 0.66, 0.046, { key: 'copper' }); [BOOST, LINK].forEach((r, i) => d.meter(r, -0.322 + i * 0.217, -0.007, 0.205, 'cells', { n: 9, shape: 'diamond' })); d.meter(HIGH, 0.112, -0.007, 0.205, 'bar'); d.warn(d.on(c, 0, 0.142, -0.01), 0.38, 'strip', 'copper'); d.lamps(d.on(c, 0, -0.108, 0.005), [[0.04, 0], [0, 0], [-0.04, 0]], 0.0056); d.flanks('tanks', 'hull', SEC, -0.45, 0.7);
} };

/** Silex V3: three rails of running light lead from the pilot to the nose, one for each field. */
const silex: Console = { u: 1.14, up: 0.105, main: [1, 0.92, 0.55], make: d => {
  const S = d.S, c = d.at(0, -0.35, 0.7, 1.25), run = (x: number, w: number, ch: Channel, tone: Tone, side: -1 | 0 | 1, yaw: number) => { const m = d.on(c, x, 0.02, 0, 0, yaw); d.box('dark', w + 0.034, 0.36, 0.03, d.on(m, 0, 0, -0.022), 0.008); for (const s of SIDES) { d.box('steel', 0.011, 0.36, 0.034, d.on(m, s * (w / 2 + 0.01), 0, -0.002), 0.004); if (d.fine) for (let i = 0; i < 7; i++) d.box('copper', 0.02, 0.022, 0.04, d.on(m, s * (w / 2 + 0.012), (i - 3) * 0.05, -0.006), 0.003); } S?.plane(d.on(m, 0, 0, -0.005), side).belt(ch, -w / 2, -0.175, w / 2, 0.175, 9, 1, { up: true, tone, side }); };
  run(0, 0.1, 'speed', 'main', 0, 0); for (const s of SIDES) { run(s * 0.172, 0.062, `rpm${bank(s)}`, 'accent', s, -s * 0.16); run(s * 0.29, 0.042, `flap${bank(s)}`, 'main', s, -s * 0.26); }
  const a = d.at(0, -0.465, 0.6); d.crt(a, 0.26, 0.085, { deep: 0.018, key: 'steel', hood: 'dark' })?.digits('kmh', 0.058, -0.02, 0.05, 4).text('KM/H', 0.066, -0.02, 0.0135, { tone: 'quiet' }).bar('speed', -0.12, -0.035, 0.12, -0.029, 0);
  for (const s of SIDES) { d.crt(d.at(s * 0.265, -0.465, 0.55), 0.2, 0.085, { deep: 0.014, key: 'steel', side: s }); [rpm(s), hp(s), flap(s)].forEach((r, i) => d.meter(r, -0.095, 0.018 - i * 0.025, 0.19, 'bar', { h: 0.0132 })); d.rod('rubber', c, [[s * 0.29, 0.2, -0.02], [s * 0.42, 0.14, 0.02], [s * 0.52, 0, 0.06], [s * 0.54, -0.14, 0.08]], 0.012, 10); }
  const b = d.at(0, -0.555, 0.535); d.crt(b, 0.56, 0.034, { key: 'dark' }); [HEAT, BOOST, LINK, HIGH].forEach((r, i) => d.meter(r, -0.275 + i * 0.139, -0.007, 0.13, 'bar', { h: 0.0132 })); d.warn(d.on(c, 0, 0.222, -0.01), 0.36, 'strip', 'steel'); d.lamps(d.on(a, 0, 0, 0.0045), [[0.05, -0.0478], [0, -0.0478], [-0.05, -0.0478]], 0.0048); d.flanks('switches', 'hull', SEC, -0.45, 0.62);
} };

/** Nautil IX: diving gear – a porthole with bolts, a water column for the ground clearance, a telegraph lever. Winches and engines stay in
 *  view past it (`cockpit sight`): the plate is narrow, the columns stand outside, the pipe stays between the dials. */
const nautil: Console = { u: 1.05, up: 0.085, main: [0.62, 1, 0.86], make: d => {
  const c = d.at(0, -0.4, 0.66), S = d.S, port = { alloy: ALLOY.brass, key: 'copper' as MatKey }; d.box('hull', 0.68, 0.2, 0.03, d.on(c, 0, -0.02, -0.085), 0.024, SEC); d.display(c, 0, 0.03, 0.112, 'speed', { ...port, num: ['kmh', 4], h: 0.037, unit: 'KM/H', ticks: 36, sea: 'boost', rim: 0.03, lip: 0.014, bolts: 10, deep: 0.036 });
  for (const s of SIDES) { d.display(c, s * 0.24, -0.01, 0.066, `rpm${bank(s)}`, { ...port, num: [`turns${bank(s)}`, 5], h: 0.018, unit: 'WELLE', ticks: 20, bar: `hp${bank(s)}`, state: true, rim: 0.018, bolts: 6, side: s }); const m = d.on(c, s * 0.402, 0, -0.005); for (const y of [-0.098, 0.058]) d.disc('copper', 0.026, 0.024, d.on(m, 0, y, 0, HALF), 20); S?.plane(m, 0).tube(s < 0 ? 'height' : 'boost', -0.018, -0.087, 0.018, 0.047, { w: 1, tone: s < 0 ? 'main' : 'accent' }); d.box('dark', 0.078, 0.024, 0.01, d.on(m, -s * 0.004, -0.121, 0.03), 0.004); d.tag(d.on(m, -s * 0.004, -0.121, 0.0358), s < 0 ? 'BODEN' : 'LADER', 0, -0.0066, 0.0134); if (S) for (let i = 0; i < 5; i++) S.plane(d.on(m, -s * 0.024, -0.081 + i * 0.03, 0.004)).text(String(s < 0 ? i * 1.5 : i).slice(0, 3), 0, -0.0065, 0.0128, { at: s < 0 ? 0 : 1, w: 1 }); }
  d.pipe('copper', c, [[-0.24, 0.05, -0.05], [-0.2, 0.088, -0.06], [-0.1, 0.13, -0.07], [0, 0.146, -0.07], [0.1, 0.13, -0.07], [0.2, 0.088, -0.06], [0.24, 0.05, -0.05]], 0.013, 4);
  const b = d.at(0, -0.575, 0.62); d.strip(b, 0.78, [hp(-1), flap(-1), HEAT, BOOST, LINK, HIGH, flap(1), hp(1)], 'num', { key: 'copper', frame: 0.017 });
  d.wheel(d.on(c, 0.486, -0.095, 0.02), 0.04, 'copper'); d.alloy(ALLOY.brass, () => { d.disc('steel', 0.05, 0.02, d.on(c, -0.47, -0.09, -0.01), 28); d.rod('steel', c, [[-0.47, -0.09, 0.004], [-0.462, -0.03, 0.03], [-0.455, 0.01, 0.036]], 0.0065, 5); }); d.ball('rubber', 0.016, d.on(c, -0.454, 0.018, 0.037)); d.warn(d.on(c, 0, -0.118, -0.03), 0.34, 'strip', 'copper'); d.lamps(d.on(c, 0, 0, -0.036), [[0.15, 0.055], [0.15, 0.035], [0.15, 0.015]], 0.0075); d.flanks('pipes', 'hull', SEC, -0.5);
} };

/** VORTEX-09: one huge boost display on a stalk with a shift light, the speed as its inner ring, charge pipes with clamps on both sides. */
const vortex: Console = { u: 1.16, up: 0.04, main: [1, 0.74, 0.46], make: d => {
  const c = d.at(0, -0.34, 0.66), S = d.S; d.box('carbon', 1.0, 0.16, 0.02, d.on(c, 0, -0.06, -0.06), 0.008); for (const s of SIDES) d.brow('carbon', c, ([[0.5, 0.01], [0.4, 0.028], [0.3, 0.034], [0.21, 0.028], [0.143, 0.02]] as [number, number][]).map(([x, y]) => [s * x, y] as [number, number]).sort((a, b) => a[0] - b[0]), -0.12, 0.02, 0.008, ['hull', 0.007]);
  d.display(d.on(c, 0, 0, 0.035), 0, 0.02, 0.122, 'boost', { key: 'chrome', num: ['bar', 1, 1], h: 0.05, unit: 'BAR', turn: 4.6, ticks: 36, inner: ['speed', 'accent'], rim: 0.016, lip: 0.012, deep: 0.036 }); d.pb.add('dark', cyl(0.03, 0.05, 0.14, d.fine ? 20 : 8), d.on(c, 0, -0.15, -0.03));
  d.pb.add('dark', cyl(0.018, 0.022, 0.04, d.fine ? 20 : 8).rotateX(HALF), d.on(c, 0.112, 0.128, 0.03)); S?.plane(d.on(c, 0.112, 0.128, 0.0512)).cell('speed', 0.82, 0, 0, 0.016, 0.016, 'round', { tone: 'red' });
  for (const s of SIDES) { d.pipe('chrome', c, [[s * 0.15, 0.07, -0.1], [s * 0.26, 0.088, -0.06], [s * 0.42, 0.07, -0.02], [s * 0.54, -0.02, 0.05], [s * 0.6, -0.18, 0.12]], 0.029, 4); if (d.fine) d.rod('hull', c, [[s * 0.33, 0.085, -0.045], [s * 0.38, 0.079, -0.032], [s * 0.42, 0.07, -0.02]], 0.0325, 6); const m = d.on(c, s * 0.27, -0.068, 0, 0, -s * 0.16); d.crt(m, 0.23, 0.12, { deep: 0.018, key: 'carbon', side: s, hood: 'carbon' }); [rpm(s), hp(s), flap(s)].forEach((r, i) => d.meter(r, -0.108, 0.028 - i * 0.034, 0.216, 'bar')); }
  const b = d.at(0, -0.525, 0.61); d.crt(b, 0.72, 0.074, { key: 'carbon', deep: 0.014 })?.digits('kmh', 0.226, -0.025, 0.049, 4).text('KM/H', 0.234, -0.025, 0.0135, { tone: 'quiet' }).bar('speed', -0.35, 0.0315, 0.35, 0.0345, 0); d.meter(HEAT, -0.35, -0.0235, 0.1, 'num'); d.meter(LINK, -0.245, -0.0235, 0.095, 'num'); d.meter(HIGH, -0.145, -0.0235, 0.095, 'num', { label: 'BODEN' }); d.warn(d.on(c, 0, 0.166, 0.01), 0.42, 'tiles', 'carbon'); d.lamps(d.on(c, 0, 0, -0.046), [[0.44, -0.03], [0.44, -0.06], [0.44, -0.09]], 0.0085); d.flanks('tanks', 'carbon', undefined, -0.45, 0.68);
} };

/** Khepra S6: overlapping shells of dark bronze; signs wake one after the other with the speed. */
const khepra: Console = { u: 1.0, up: 0.045, main: [1, 0.82, 0.42], make: d => {
  const c = d.at(0, -0.34, 0.68), S = d.S; d.alloy(ALLOY.burnt, () => { for (let i = 2; i >= 0; i--) for (const s of SIDES) d.brow('steel', c, (i ? [[s * (0.04 + i * 0.13), 0.125 - i * 0.02], [s * (0.14 + i * 0.15), 0.135 - i * 0.03], [s * (0.25 + i * 0.15), 0.07 - i * 0.03], [s * (0.31 + i * 0.13), -0.05 - i * 0.02]] : [[s * 0.04, 0.125], [s * 0.13, 0.136], [s * 0.21, 0.108], [s * 0.268, 0.05]]).sort((a, b) => a[0] - b[0]) as [number, number][], -0.1 + i * 0.01, 0.03 - i * 0.018, 0.016, ['steel', 0.009]); d.box('steel', 0.56, 0.2, 0.04, d.on(c, 0, -0.01, -0.06), 0.03); });
  [...'abcdefghi'].forEach((g, i) => { const x = (i - 4) * 0.056, m = d.on(c, x, 0.062 - Math.abs(i - 4) ** 2 * 0.0016, -0.012 - Math.abs(i - 4) * 0.002, 0, 0, -(i - 4) * 0.035); d.box('dark', 0.05, 0.066, 0.022, d.on(m, 0, 0, -0.013), 0.009); S?.plane(m).text(g, 0, -0.0185, 0.037, { at: 0.5, gate: 'speed', w: -(i + 0.5) / 9 }); });
  d.crt(d.on(c, 0, -0.045), 0.3, 0.085, { deep: 0.02, key: 'steel', back: 'dark' })?.digits('kmh', 0.078, -0.024, 0.056, 4).text('KM/H', 0.088, -0.024, 0.0135, { tone: 'quiet' }).text('RUNDE', -0.144, 0.022, 0.0128, { tone: 'quiet' }).digits('lap', -0.128, -0.004, 0.0165, 1);
  for (const s of SIDES) { const m = d.on(c, s * 0.3, -0.052, 0.012, 0, -s * 0.22); d.alloy(ALLOY.brass, () => d.can(d.on(m, 0, 0), 0.068, { rim: 0.014, deep: 0.02, bolts: 6 })); d.disc('carbon', 0.067, 0.004, d.on(m, 0, 0, -0.021), 28); S?.plane(d.on(m, 0, 0, -0.018), s).arc(`rpm${bank(s)}`, 0, 0, 0.066, 4.6, 20).arc(`hp${bank(s)}`, 0, 0, 0.051, 4.6, 14, { tone: 'green' }).arc(`flap${bank(s)}`, 0, 0, 0.039, 4.6, 10, { tone: 'accent' }).digits(`state${bank(s)}`, 0.021, -0.0065, 0.0155, 3).text('WELLE', 0, -0.056, 0.0128, { at: 0.5, tone: 'quiet' }); d.pb.add('hull', lathe(prof([[0.001, 0.2], [0.014, 0.1], [0.024, -0.02], [0.018, -0.07]]), d.fine ? 22 : 7, 0), d.on(c, s * 0.47, 0.05, -0.02, -1.25, 0, -s * 0.5), SEC); }
  const b = d.at(0, -0.53, 0.63); d.brace([0.2, -0.36, 0.73], [0.2, -0.55, 0.69]); d.alloy(ALLOY.burnt, () => d.box('steel', 0.86, 0.076, 0.03, d.on(b, 0, 0, -0.056), 0.02)); d.crt(b, 0.74, 0.048, { key: 'steel' }); [HEAT, BOOST, LINK, HIGH].forEach((r, i) => d.meter(r, -0.362 + i * 0.184, -0.007, 0.172, 'bar', { h: 0.0138 }));
  d.warn(d.on(c, 0, 0.166, -0.03), 0.42, 'tiles', 'dark'); d.lamps(d.on(c, 0, 0, -0.034), [[0.2, 0.012], [0.2, -0.008], [0.2, -0.028]], 0.007); d.flanks('pads', 'dark');
} };

/** Helix Q-7: the speed winds up along a spiral between two copper windings. */
const helix: Console = { u: 1.14, up: 0.025, main: [0.66, 1, 0.9], make: d => {
  const c = d.at(0, -0.345, 0.67); d.well(d.on(c, 0, 0.012), 0.122, { deep: 0.022, rim: 0.014, bolts: 9, alloy: ALLOY.titan })?.spiral('speed', 0, 0, 0.12, 2.6, 64); d.disc('steel', 0.031, 0.022, d.on(c, 0, 0.012, -0.012), 28); d.pb.add('copper', torus(0.034, 0.005, d.fine ? 8 : 4, d.fine ? 36 : 12), d.on(c, 0, 0.012, 0));
  for (const s of SIDES) { d.coil('copper', d.on(c, s * 0.29, 0.058, -0.02, 0, 0, -s * 0.06), 0.26, 0.036, 0.0078, 12); d.pb.add('dark', cyl(0.024, 0.024, 0.3, d.fine ? 18 : 6).rotateZ(HALF), d.on(c, s * 0.29, 0.058, -0.02, 0, 0, -s * 0.06)); for (const e of [0.148, 0.436]) d.disc('steel', 0.05, 0.014, d.on(c, s * e, 0.058 - (e - 0.29) * 0.06, -0.02, 0, HALF), 26); const m = d.on(c, s * 0.29, -0.052, 0.004, 0, -s * 0.18); d.crt(m, 0.25, 0.094, { deep: 0.016, key: 'steel', side: s }); [rpm(s), hp(s), flap(s)].forEach((r, i) => d.meter(r, -0.118, 0.022 - i * 0.0285, 0.236, i ? 'cells' : 'bar', { h: 0.0138, n: 12, shape: 'round' })); }
  const b = d.at(0, -0.51, 0.62); d.crt(b, 0.62, 0.074, { key: 'steel', deep: 0.014 })?.digits('kmh', 0.062, -0.025, 0.049, 4).text('KM/H', 0.07, -0.025, 0.0135, { tone: 'quiet' }).bar('speed', -0.3, 0.0315, 0.3, 0.0345, 0); d.meter(HEAT, -0.306, -0.0235, 0.095, 'num'); d.meter(BOOST, -0.208, -0.0235, 0.08, 'num'); d.meter(LINK, 0.136, -0.0235, 0.08, 'num'); d.meter(HIGH, 0.222, -0.0235, 0.084, 'num', { label: 'BODEN' });
  d.warn(d.on(c, 0, 0.172, -0.01), 0.36, 'strip', 'steel'); d.lamps(d.on(c, 0, 0.012, 0.0005), [[0.012, 0], [-0.006, 0.0105], [-0.006, -0.0105]], 0.0062); d.flanks('coils', 'dark', undefined, -0.45, 0.66);
} };

/** Cinder CX-32: three screens at different depths under a padded cowl, a switch shelf that comes towards the hands. */
const cinder: Console = { u: 1.1, main: [1, 0.84, 0.62], make: d => {
  const c = d.at(0, -0.305, 0.69, 0.85), W = 0.36, H = 0.205; d.brow('leather', c, [[-0.66, 0.02], [-0.56, 0.112], [-0.38, 0.146], [-0.18, 0.148], [0, 0.148], [0.18, 0.148], [0.38, 0.146], [0.56, 0.112], [0.66, 0.02]], -0.12, 0.05, 0.016, ['leather', 0.014], 0.006);
  d.box('carbon', 1.02, 0.25, 0.018, d.on(c, 0, -0.012, -0.075), 0.006); d.crt(c, W, H, { deep: 0.034, key: 'steel', frame: 0.015 })?.arc('speed', 0, -0.05, 0.146, 2.3, 40).digits('kmh', 0.0965, -0.046, 0.054, 4, 0, { lift: 0.012 }).text('KM/H', 0, -0.07, 0.0148, { at: 0.5, tone: 'quiet' }).text('LADER', -0.17, -0.094, 0.0155, { tone: 'quiet' }).bar('boost', -0.095, -0.0945, 0.1, -0.078, 24, 'plain', { tone: 'accent' }).digits('bar', 0.17, -0.094, 0.0175, 1, 1).text('RUNDE', -0.17, 0.076, 0.0155, { tone: 'quiet' }).digits('lap', -0.152, 0.048, 0.022, 1).text('BODEN M', 0.17, 0.076, 0.0155, { at: 1, tone: 'quiet' }).digits('metres', 0.17, 0.048, 0.022, 2, 1);
  for (const s of SIDES) { const m = d.on(c, s * 0.345, -0.008, 0.05, 0, -s * 0.36); d.crt(m, 0.27, 0.19, { deep: 0.022, key: 'steel', frame: 0.014, side: s, hood: 'carbon', hoodLen: 0.03 })?.text(s < 0 ? 'LINKS' : 'RECHTS', -0.127, 0.062, 0.0168, { tone: 'accent' }).digits(`turns${bank(s)}`, 0.127, 0.06, 0.021, 5); [{ ...rpm(s), num: undefined }, flap(s), hp(s), s < 0 ? { ...HEAT, side: 0 as const } : { ...LINK, side: 0 as const }].forEach((r, i) => d.meter(r, -0.127, 0.022 - i * 0.0355, 0.254, 'bar', { h: 0.0152 })); d.rod('steel', c, [[s * 0.44, -0.02, -0.02], [s * 0.6, -0.06, 0.02], [s * 0.72, -0.08, 0.06]], 0.015, 6); for (const [x, r, key] of [[0.13, 0.011, 'rubber'], [0.165, 0.008, 'copper'], [0.195, 0.0095, 'rubber']] as const) d.rod(key, c, [[s * x, -0.1, -0.07], [s * (x + 0.03), -0.2, -0.02], [s * (x + 0.01), -0.33, 0.02], [s * (x - 0.05), -0.46, 0.02]], r, 9); }
  const f = d.at(0, -0.47, 0.6, 0.45); d.box('carbon', 0.52, 0.09, 0.05, d.on(f, 0, 0, -0.03), 0.016); for (const s of SIDES) { d.guard(d.on(f, s * 0.215, 0.004)); d.knob(d.on(f, s * 0.145, 0.002, -0.003)); } d.toggles(d.on(f, 0, -0.016, -0.004), 7, 0.031); d.warn(d.on(c, 0, H / 2 + 0.028, 0.004), 0.4, 'strip', 'leather'); d.lamps(d.on(f, 0, 0, -0.0045), [[0.062, 0.026], [0, 0.026], [-0.062, 0.026]], 0.0062); d.flanks('switches', 'carbon', undefined, -0.42, 0.68);
  d.box('carbon', 0.24, 0.5, 0.12, d.on(d.flat(0, -0.78, 0.74), 0, 0, 0, -0.16), 0.03);
} };

export const CONSOLES: Record<string, Console> = { aurora, brute, gasvaro, bomquad, mavik, rattis, aldo, teemo, elana, odo, cyclone, halo, manta, volt, kestrel, vanta, codex, vesper, bastion, gpt01, silex, nautil, vortex, khepra, helix, cinder };
export function buildConsole(k: DeskKit) { const c = CONSOLES[k.id]; if (!c) throw new Error(`No console for "${k.id}" in podConsoles.ts`); c.make(new Desk(k, c.u, c.up)); }
/** colour of the lettering in a cockpit (linear) */
export const consoleLight = (design: string): P3 => CONSOLES[design]?.main ?? [1, 0.84, 0.62];
