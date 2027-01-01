// ===== 3D-2b-1: the exhaust jet (data per drive style and the CPU twin of the density) =====
// Until 3D-2b the plume behind a nozzle was two cones of sprite-like material (`flameOuter`, `flameCore`, `flameMaterial`): no volume, one shape for every engine. The jet of 3D-2b is a raymarched
// volume (render/exhaust.ts): a mantle, a white core, shock cells ("diamonds") and turbulence, its length and colour set by the drive style of the engine and by what the engine is doing.
// This file is the one place for the numbers. `JET_STYLE` is the table per `EngineStyle`, `jetSpec` turns it and the state of the engine (throttle, boost, pinch of the nozzle) into metres,
// `JET_SHAPE` holds every coefficient of the density formulas, and `jetRadius`, `jetMantle`, `jetCore`, `jetCells` are their CPU twins: the shader in render/exhaust.ts builds its nodes from
// the very same `JET_SHAPE` and the same `JetSpec` fields, so a unit check can read the numbers the picture uses.
// All lengths are in metres, `z` is the distance along the plume from its VIRTUAL SOURCE (inside the nozzle, at the flame body, `start` = 0.93 ... 1.69 m before the exit plane, measured in 3D-2a),
// `r` the distance from the axis. The volume is drawn from the exit plane on (a hull cylinder that began inside the nozzle would paint its wall over the engine hull), the formulas count from the source.
// Pure numbers, no three.js, nothing random: the unit checks and the Node bundles may import it (type-only import of `EngineStyle`, erased on bundling).
import type { EngineStyle } from './data';

/** What a drive style does to its jet. 1 = a standard turbine. */
export interface JetStyle {
  /** length of the plume */ len: number;
  /** width of the plume at the exit */ width: number;
  /** length of the white core, in plume lengths */ core: number;
  /** how many shock cells stay visible (the cells fade over `cells` pitches) */ cells: number;
  /** turbulence 0 ... 1 */ turb: number;
  /** share of the racer's glow colour in the mantle (the rest is hot orange-white) */ tint: number;
}

/** One entry per `EngineStyle` (`Record`: a new style does not compile until it has a jet). Needle and talon are long thin lances, slab, blade and sunburst wide and short fans. */
export const JET_STYLE: Record<EngineStyle, JetStyle> = {
  turbine: { len: 1.00, width: 1.00, core: 0.34, cells: 6, turb: 0.55, tint: 0.85 },
  long: { len: 1.25, width: 0.90, core: 0.40, cells: 7, turb: 0.45, tint: 0.80 },
  split: { len: 0.90, width: 1.00, core: 0.30, cells: 5, turb: 0.60, tint: 0.85 },
  heavy: { len: 1.10, width: 1.25, core: 0.32, cells: 5, turb: 0.70, tint: 0.90 },
  needle: { len: 1.70, width: 0.62, core: 0.50, cells: 10, turb: 0.30, tint: 0.70 },
  quad: { len: 0.85, width: 0.85, core: 0.28, cells: 5, turb: 0.65, tint: 0.90 },
  ring: { len: 0.90, width: 1.15, core: 0.26, cells: 4, turb: 0.75, tint: 0.95 },
  blade: { len: 0.80, width: 1.40, core: 0.24, cells: 4, turb: 0.70, tint: 1.00 },
  rotor: { len: 1.00, width: 1.00, core: 0.30, cells: 5, turb: 0.80, tint: 0.90 },
  hoop: { len: 0.95, width: 1.20, core: 0.26, cells: 4, turb: 0.70, tint: 0.95 },
  slab: { len: 1.05, width: 1.50, core: 0.28, cells: 4, turb: 0.50, tint: 0.90 },
  cage: { len: 1.00, width: 1.00, core: 0.30, cells: 5, turb: 0.70, tint: 0.90 },
  sunburst: { len: 0.75, width: 1.30, core: 0.22, cells: 3, turb: 0.90, tint: 1.00 },
  talon: { len: 1.35, width: 0.80, core: 0.42, cells: 8, turb: 0.40, tint: 0.75 },
  compressor: { len: 1.05, width: 1.10, core: 0.30, cells: 6, turb: 0.60, tint: 0.85 },
  scythe: { len: 0.85, width: 1.35, core: 0.25, cells: 4, turb: 0.75, tint: 0.95 },
  stack: { len: 0.80, width: 0.80, core: 0.28, cells: 5, turb: 0.65, tint: 0.90 },
  cryofan: { len: 1.00, width: 1.10, core: 0.30, cells: 6, turb: 0.60, tint: 0.55 },
  triad: { len: 0.90, width: 0.75, core: 0.30, cells: 5, turb: 0.65, tint: 0.90 },
  gyre: { len: 0.95, width: 1.20, core: 0.26, cells: 4, turb: 0.85, tint: 0.95 },
  vortex: { len: 1.10, width: 1.00, core: 0.34, cells: 5, turb: 0.95, tint: 0.90 },
  carapace: { len: 0.90, width: 1.35, core: 0.26, cells: 4, turb: 0.60, tint: 0.90 },
  induction: { len: 1.15, width: 0.95, core: 0.36, cells: 8, turb: 0.40, tint: 0.65 },
  axial: { len: 1.00, width: 1.00, core: 0.34, cells: 6, turb: 0.55, tint: 0.85 },
};

/** Every coefficient of the density formulas (the shader reads these, not its own numbers). */
export const JET_SHAPE = Object.freeze({
  /** the plume has made 63 % of its widening after this share of its length */ expand: 0.30,
  /** the barrel shocks fade over this share of the length */ barrelDecay: 0.50,
  /** mantle: `exp(-mantleQ q²) (1 - s)^mantleFade`, `q` = r / plume radius, `s` = z / length. 3D-2b-3-1: the fade was 1.4 and the visible plume ended after about half of the nominal length; 1.0 keeps the tail dense up to the end fade */ mantleQ: 3.2, mantleFade: 1.0,
  /** core: `exp(-coreQ q²) exp(-(z / coreLen)²)` */ coreQ: 14,
  /** cells: `wave^cellPow exp(-cellQ q²) exp(-z / (cellDecay pitch cells))`, faded in between `cellIn0` and `cellIn1` pitches. 3D-2b-3-1: the beads of 3D-2b-2 (cellPow 5, cellQ 22: a white dot a quarter of a pitch long) become soft lens shapes
   *  (a raised cosine about half a pitch wide, twice as wide across the axis), and more of them stay visible */ cellPow: 1.2, cellQ: 11, cellDecay: 0.8, cellIn0: 0.3, cellIn1: 1.0,
  /** the plume ends smoothly between this share of its length and the full length */ endFrom: 0.8,
  /** radius of the hull cylinder in widest plume radii */ boundK: 1.6,
  /** the density fades to 0 between this share of the hull radius and the wall */ edgeFrom: 0.8,
  /** steps of the march (the most a pixel ever takes) */ steps: 32,
  /** 3D-2b-3-4d: the least a pixel takes (a very short piece of ray) */ stepsMin: 4,
  /** 3D-2b-3-4d: the spacing of the march ACROSS the axis, in plume radii at the exit (`r0`). The thinnest structure is the white core: `exp(-coreQ q²)` is 1 / sqrt(2 coreQ) = 0.19 plume radii wide; a jittered sum with a spacing of 1.9 of these widths
   *  ripples by less than 1 % (2 exp(-2 pi² (width / spacing)²) = 0.8 %), so 0.36. The march used to be 2 `bound` / 32 = 0.2 here, whatever the piece of ray */ radStep: 0.36,
  /** 3D-2b-3-4d: the spacing of the march ALONG the axis, in pitches of the shock cells (a wave of the period `pitch`: about 6 samples per period) */ axStep: 0.17,
  /** 3D-2b-3-4e: a sample farther than this many plume radii from the axis (`r >= skipK rz`, `rz` = the plume radius at that z) pays for nothing: no noise, no exponentials, no shock cells. There the mantle `exp(-mantleQ q²)` is below 1e-5 even with
   *  the worst turbulence, the core and the cells below 1e-27 (`jetBeyondSkip`, held by tools/ci/podsJet.ts). The hull cylinder is 1.6 widest plume radii wide, much wider than the plume near the exit, so a large part of its pixels skip most steps */ skipK: 2.4,
});

/**
 * 3D-2b-3-5e-1: the boost lance, a thin calm spear on the axis that reaches past the end of the plume while the engine boosts (plan: docs/verlauf/teil3/3D-2b.md, section 3D-2b-3-5e-0). The shader of 3D-2b-3-5e-2 reads these numbers, not its own.
 * `from` ... `to`: the boost window (below `from` there is no lance, its two numbers are exactly 0; from `to` on it is full). `over`: at full boost it reaches `1 + over` plume lengths, at most `cap` metres.
 * `q`: the density across is `exp(-q (r / r0)²)`, sigma = 1 / sqrt(2 q) = 0.204 r0: not thinner than the core at the exit (0.19 plume radii), so the step rule `radStep` holds unchanged.
 * `inFrom` ... `inTo`: it grows out of the core between these shares of `coreLen` (no bar at the exit). `outFrom`: it fades out between this share of its length and its length. `emit`: the weight of its emission in the shader (the core has 5.0).
 */
export const JET_LANCE = Object.freeze({ from: 0.15, to: 0.85, over: 0.5, cap: 22, q: 12, inFrom: 0.5, inTo: 1.1, outFrom: 0.7, emit: 6.5 });

/** The jet of one engine in one state, in metres. */
export interface JetSpec {
  length: number; r0: number; rMax: number; coreLen: number; pitch: number; cells: number; cellAmp: number; barrel: number;
  turb: number; tint: number; gain: number; /** radius of the hull cylinder */ bound: number;
  /** 3D-2b-3-5e-1: the boost lance: its length in metres from the virtual source (0 without boost) */ lanceLen: number;
  /** 3D-2b-3-5e-1: its share of the brightness, 0 ... 1 (0 without boost) */ lanceGain: number;
}
export const newJetSpec = (): JetSpec => ({ length: 0, r0: 0, rMax: 0, coreLen: 0, pitch: 1, cells: 1, cellAmp: 0, barrel: 0, turb: 0, tint: 0, gain: 0, bound: 0, lanceLen: 0, lanceGain: 0 });

/**
 * 3D-2b-3-1: the nominal length is capped softly. It is linear up to `knee` and then approaches `max` (C1 at the knee, never above `max`). Without the cap the length grows with the nozzle radius without a limit:
 * the slab nozzles of the Manta (radius 1.18 m) gave 22 m at thrust 1 and 36 m at boost, a plume that filled the picture and burned out in the close views (3D-2b-3-0b measured 4.5 ... 22.3 m over the 26 racers).
 * The cap also bounds the hull cylinder (its length is the nominal length), so the cost of a volume has an upper limit.
 */
export const JET_CAP = Object.freeze({ knee: 10, max: 15 }); // I54-L: was 12 / 18, shortened in the same ratio as `JET_LEN_PER_R` (the client in issue #54: "a bit too long")

/**
 * I54-L (issue #54, verdict "Etwas zu lang aber sonst gut"): metres of nominal plume per metre of nozzle radius at thrust 1 and drive 1. 3D-2b-3-1 raised it from 18 to 21 to make the plume longer; the client found it
 * somewhat too long, so it is 18 again (-14.3 %). Width, brightness, colour, cells and the lance shape are untouched; the cap above and `JET_LANCE.cap` moved by the same ratio.
 */
export const JET_LEN_PER_R = 18;
const capLength = (L: number) => (L <= JET_CAP.knee ? L : JET_CAP.knee + (JET_CAP.max - JET_CAP.knee) * (1 - Math.exp(-(L - JET_CAP.knee) / (JET_CAP.max - JET_CAP.knee))));

const fin = (x: number) => (x === x && x !== Infinity && x !== -Infinity ? x : 0);
const clamp = (x: number, a: number, b: number) => Math.min(Math.max(fin(x), a), b);
const smooth = (a: number, b: number, x: number) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };

/**
 * The jet of an engine of `style` with a nozzle exit radius `radius` (m), at `throttle` 0 ... 1.35, `boost` 0 ... 1.35 and nozzle `pinch` 0 (wide open) ... 1 (cinched).
 * A NaN or an infinity counts as 0, every input is clamped. `out` is written and returned.
 */
export function jetSpec(style: EngineStyle, radius: number, throttle: number, boost: number, pinch: number, out: JetSpec = newJetSpec()): JetSpec {
  const st = JET_STYLE[style] ?? JET_STYLE.turbine;
  const R = clamp(radius, 0.05, 3), thr = clamp(throttle, 0, 1.35), b = clamp(boost, 0, 1.35), pn = clamp(pinch, 0, 1);
  const tq = Math.min(thr, 1), bq = Math.min(b, 1);
  // 3D-2b-3-1 had 21 m per metre of nozzle radius at thrust 1 (was 18); I54-L: back to 18 (`JET_LEN_PER_R`, issue #54). The idle plume is 18 x 0.155 = 2.79 m per metre of radius; the cap above keeps the extremes down
  const drive = 0.155 + 0.845 * Math.pow(tq, 0.9) + 0.6 * Math.pow(bq, 0.8) + 0.2 * (thr - tq) + 0.2 * (b - bq);
  out.length = capLength(JET_LEN_PER_R * R * st.len * drive);
  out.r0 = R * st.width * (0.9 - 0.3 * pn);
  out.rMax = out.r0 * (1.45 + 0.35 * tq);
  out.coreLen = Math.min(0.9 * out.length, out.length * st.core * (1 + 0.5 * bq));
  out.pitch = 2 * out.r0 * (1.2 + 0.9 * tq + 0.6 * bq);
  out.cells = st.cells;
  out.cellAmp = Math.min(1.0, 0.22 + 0.45 * pn + 0.20 * bq); // 3D-2b-3-1: wider cells need a lower peak (the shader weights a cell by 6)
  out.barrel = 0.08 + 0.14 * pn + 0.06 * bq; // 3D-2b-3-1: a deeper barrel makes the chain of lens shapes show in the outline
  out.turb = st.turb * (0.5 + 0.5 * tq);
  out.tint = st.tint;
  out.gain = 0.75 + 0.6 * tq + 0.4 * bq; // 3D-2b-3-1: at thrust 1 the plume was faint in daylight (gain 1.05, now 1.35)
  out.bound = out.rMax * (1 + out.barrel) * JET_SHAPE.boundK;
  // 3D-2b-3-5e-1: the boost lance. `lk` is 0 up to `from`: then BOTH numbers are exactly 0 and nothing above is touched (every other field is the same bit for bit); from `to` on it is 1. With a lance it is never shorter than the plume: `length` is at most JET_CAP.max (15 m since I54-L, was 18) and `cap` is 22 m (was 26)
  const lk = smooth(JET_LANCE.from, JET_LANCE.to, bq);
  out.lanceLen = lk > 0 ? Math.min(out.length * (1 + JET_LANCE.over * lk), JET_LANCE.cap) : 0;
  out.lanceGain = lk;
  return out;
}

/**
 * 3D-2b-3-3b-2: the damage look of the two engine sides, one number per side (index 0 = left, 1 = right). `PodVisual.update` writes them with the very values the old flames use, podJets.ts reads them.
 * `length`: the share of the plume that burns (the sputter below 15 % health: the hero's cone scale `sp`, a rival's `reach / bank.length`). `glow`: the share of the brightness (the hero's `sp`; a rival's `power`
 * without its throttle and boost part: the weakening below 35 % health times the sputter). 1 and 1 is an undamaged engine.
 */
export interface JetDamage { length: [number, number]; glow: [number, number] }
export const newJetDamage = (): JetDamage => ({ length: [1, 1], glow: [1, 1] });

/**
 * Applies the damage look to a spec: the plume gets shorter (its core with it) and the gain weaker, the widths stay (the old cone scaled only along its axis). 1 and 1 return `sp` untouched, bit for bit.
 * Out of range counts as clamped to 0 ... 1. NaN and infinity count as 1, NOT as 0 like the inputs of `jetSpec`: a broken damage value must not make the jet disappear.
 */
export function jetDamaged(sp: JetSpec, length: number, glow: number): JetSpec {
  const share = (x: number) => (Number.isFinite(x) ? Math.min(Math.max(x, 0), 1) : 1);
  const k = share(length), g = share(glow);
  if (k === 1 && g === 1) return sp;
  sp.length *= k; sp.coreLen *= k; sp.gain *= g;
  sp.lanceLen *= k; sp.lanceGain *= g; // 3D-2b-3-5e-1: a dying engine loses its lance first: it gets shorter with the plume and dimmer with the glow
  return sp;
}

/** The part of the volume that is drawn: from the exit plane (`z` = `start`) to the end of the plume. `radius` is the hull cylinder. At rest the plume can be shorter than `start`: then nothing is drawn. */
export function jetHull(sp: JetSpec, start: number): { z0: number; z1: number; radius: number; visible: boolean } {
  const z0 = clamp(start, 0, 10);
  // 3D-2b-3-5e-2: the boost lance reaches beyond the plume (`lanceLen` is 0 without boost: then this is the old hull, bit for bit; NaN counts as no lance)
  const z1 = Math.max(sp.length, sp.lanceLen > 0 ? sp.lanceLen : 0);
  return { z0, z1, radius: sp.bound, visible: z1 - z0 > 0.05 };
}

/**
 * 3D-2b-3-4d: how many steps of the march a piece of view ray takes. Until now every hull fragment took `JET_SHAPE.steps` (32) steps, however short its piece of ray was (the hero's hulls fill a third of the cockpit picture, mostly with short pieces
 * where the ray ends at the scene depth). Now the count follows the length `len` (m): the spacing `len / n` must not exceed `radStep r0` across the axis (the piece of ray advances `sinT` of its length across, `sinT` = the part of the ray direction
 * perpendicular to the jet axis) and `axStep pitch` along it (`cosT`), so `n = ceil(len max(|sinT| / (radStep r0), |cosT| / (axStep pitch)))`, at least `stepsMin`, at most `steps` (never MORE than before: a long ray keeps its old spacing).
 * Garbage in (NaN, infinity, a non-positive radius or pitch) gives the full march, the old picture. The shader in render/exhaust.ts builds the same formula from the same coefficients.
 */
export function jetSteps(sp: Pick<JetSpec, 'r0' | 'pitch'>, len: number, sinT: number, cosT: number, steps: number = JET_SHAPE.steps): number {
  const full = Math.max(1, Math.floor(fin(steps)));
  const hRad = sp.r0 * JET_SHAPE.radStep, hAx = sp.pitch * JET_SHAPE.axStep;
  if (![len, sinT, cosT, hRad, hAx].every(Number.isFinite) || hRad <= 0 || hAx <= 0) return full;
  const need = Math.max(Math.abs(sinT) / hRad, Math.abs(cosT) / hAx);
  return Math.min(full, Math.max(Math.min(JET_SHAPE.stepsMin, full), Math.ceil(Math.max(0, len) * need)));
}

/**
 * 3D-2b-3-4e: the shader skips a sample of the march when it lies at `r >= skipK rz` (`rz` = `jetRadius(sp, z)`). This is its CPU twin: true = skipped. Garbage (NaN, infinity) is NOT skipped: the sample is computed as before.
 */
export function jetSkipped(sp: JetSpec, z: number, r: number): boolean {
  const rz = jetRadius(sp, z);
  return Number.isFinite(r) && Number.isFinite(rz) && r >= JET_SHAPE.skipK * rz;
}

/**
 * 3D-2b-3-4e: the largest density of the three parts (mantle, core, cells) a skipped sample could have had, for the WORST turbulence the shader can add at this `z`. `noise` is the largest |n| of the noise value (`mx_noise_float`: 1).
 * At `r = skipK rz` the mantle is `exp(-mantleQ q²) (1 - s)^mantleFade (1 + 0.9 tb n)` with `q = skipK / (1 + 0.22 tb n)` and `tb = turb s^0.7`; `n` = +1 widens the plume the most (the smallest `q`) and raises the factor most, so the bound uses +|noise|.
 * The core and the cells see no turbulence (`q0 = r / rz`). The fades at the edge and at the end of the plume (both at most 1) are left out: they only lower the value. Held below 1e-5 by tools/ci/podsJet.ts for every style and state.
 */
export function jetBeyondSkip(sp: JetSpec, z: number, noise = 1): { mantle: number; core: number; cells: number } {
  const x = Math.max(0, fin(z)), s = Math.min(x / Math.max(fin(sp.length), 1e-6), 1), n = clamp(Math.abs(fin(noise)), 0, 1);
  const tb = sp.turb * Math.pow(s, 0.7), k = JET_SHAPE.skipK, q = k / (1 + 0.22 * tb * n);
  return {
    mantle: Math.exp(-JET_SHAPE.mantleQ * q * q) * Math.pow(1 - s, JET_SHAPE.mantleFade) * (1 + 0.9 * tb * n),
    core: Math.exp(-JET_SHAPE.coreQ * k * k),
    cells: Math.exp(-JET_SHAPE.cellQ * k * k) * sp.cellAmp,
  };
}

/** Radius of the plume `z` metres from its source: widens from `r0` to `rMax`, with barrel shocks (a neck at every multiple of `pitch`, a belly between). `jetRadius(sp, 0)` is exactly `r0`. */
export function jetRadius(sp: JetSpec, z: number): number {
  const x = Math.max(0, fin(z));
  const rm = sp.r0 + (sp.rMax - sp.r0) * (1 - Math.exp(-x / (JET_SHAPE.expand * sp.length)));
  const w = 0.5 * (1 - Math.cos((2 * Math.PI * x) / sp.pitch));
  return rm * (1 + sp.barrel * w * Math.exp(-x / (JET_SHAPE.barrelDecay * sp.length)));
}

/** 1 inside, 0 at the wall of the hull cylinder: the density fades out before the wall, so no edge is seen. */
export function jetEdge(sp: JetSpec, r: number): number { return 1 - smooth(JET_SHAPE.edgeFrom, 1, Math.max(0, fin(r)) / sp.bound); }
/** 1 up to `endFrom` of the length, 0 from the length on. */
export function jetEnd(sp: JetSpec, z: number): number { return 1 - smooth(JET_SHAPE.endFrom * sp.length, sp.length, Math.max(0, fin(z))); }

/** Mantle density (the glow colour of the racer). */
export function jetMantle(sp: JetSpec, z: number, r: number): number {
  const x = Math.max(0, fin(z)), q = Math.max(0, fin(r)) / jetRadius(sp, x), s = Math.min(x / sp.length, 1);
  return Math.exp(-JET_SHAPE.mantleQ * q * q) * Math.pow(1 - s, JET_SHAPE.mantleFade) * jetEnd(sp, x) * jetEdge(sp, r);
}
/** Core density (white-blue), only on the axis, gone after about `coreLen`. */
export function jetCore(sp: JetSpec, z: number, r: number): number {
  const x = Math.max(0, fin(z)), q = Math.max(0, fin(r)) / jetRadius(sp, x), c = x / sp.coreLen;
  return Math.exp(-JET_SHAPE.coreQ * q * q) * Math.exp(-c * c) * jetEnd(sp, x) * jetEdge(sp, r);
}
/**
 * 3D-2b-3-5e-1: the lance density, CPU twin of the shader term of 3D-2b-3-5e-2. 0 without a lance (`lanceLen` 0), otherwise `exp(-q (r / r0)²)` across, grown out of the core between `inFrom` and `inTo` shares of `coreLen`,
 * faded out between `outFrom` of the lance length and its length. On the axis it is 1 in between. The shader multiplies it by `lanceGain` and `JET_LANCE.emit`. No edge fade: at the hull wall it is below 1e-100 anyway.
 */
export function jetLance(sp: JetSpec, z: number, r: number): number {
  if (!(sp.lanceLen > 0) || !(sp.r0 > 0)) return 0;
  const x = Math.max(0, fin(z)), q = Math.max(0, fin(r)) / sp.r0;
  const grow = sp.coreLen > 0 ? smooth(JET_LANCE.inFrom * sp.coreLen, JET_LANCE.inTo * sp.coreLen, x) : 1;
  const fade = 1 - smooth(JET_LANCE.outFrom * sp.lanceLen, sp.lanceLen, x);
  return Math.exp(-JET_LANCE.q * q * q) * grow * fade;
}

/** Shock cells: bright at every multiple of `pitch` (the necks of the barrel), none right at the exit, fading over `cells` pitches. */
export function jetCells(sp: JetSpec, z: number, r: number): number {
  const x = Math.max(0, fin(z)), q = Math.max(0, fin(r)) / jetRadius(sp, x);
  const wave = 0.5 + 0.5 * Math.cos((2 * Math.PI * x) / sp.pitch);
  const fade = smooth(JET_SHAPE.cellIn0 * sp.pitch, JET_SHAPE.cellIn1 * sp.pitch, x);
  return Math.pow(wave, JET_SHAPE.cellPow) * Math.exp(-JET_SHAPE.cellQ * q * q) * Math.exp(-x / (JET_SHAPE.cellDecay * sp.pitch * sp.cells)) * fade * sp.cellAmp * jetEnd(sp, x) * jetEdge(sp, r);
}
