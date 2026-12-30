// Bespoke, high-detail convergent-divergent exhaust nozzle designs for all podracers.
// Replaces the legacy 1-quad-per-petal trapezoids with 12 distinct 3D architectures,
// 6 tempered metallic/thermal finishes, folded ribbed outer primary petals, alternating
// recessed dark ceramic inner seal petals, animated sliding actuator linkages, and
// recessed afterburner flameholder cones / radial spraybars.
// Material-free (no three/webgpu, TSL or DOM imports — bundled in node CI).
import * as THREE from 'three';
import { M4, PartBuilder, cyl, lathe, prof, radial, rbox, torus } from './podKit';
import { podIdForSpec } from './podFlaps';
import type { EngineSpec, HardPoints } from './podParts';
import { petalMean, petalSeed, petalVar, type PetalVar } from './podPetals';

export type NozzleStyle =
  | 'fighter'  // F-16/F-110 overlapping turkey-feather iris with folded dorsal spines
  | 'chevron'  // F-35/F-119 stealth sawtooth serrated pointed chevron petals
  | 'vector2d' // F-22 2D rectangular thrust-vectoring twin-wedge slot jaws (Manta)
  | 'quad'     // 4 chunky armored box-clamshell vectoring paddles (Bastion)
  | 'hex'      // 6 broad interlocked chamfered hexagonal heavy petals
  | 'octo'     // 8 brutalist stepped heavy industrial damper jaws
  | 'scallop'  // Organic curved lotus/chitin leaf petals with rounded tips
  | 'lance'    // Elongated slim high-Mach spear-tipped supersonic needle iris
  | 'bell'     // Contoured flared De Laval rocket-bell segmented petals
  | 'crown'    // Alternating long-and-short tiered predatory plasma crown
  | 'tri'      // 3 bold primary curved claw petals + 3 recessed secondary petals
  | 'cage';    // Open electromagnetic induction vane petals around exposed glow ring

/** Encoded in `aPetMeta.z` (0..5) and shaded in shared `petalMaterial()`. */
export type NozzleFinish = 0 | 1 | 2 | 3 | 4 | 5;
// 0 = heat-blued titanium (straw -> bronze -> violet -> cobalt -> soot)
// 1 = stealth dark matte carbon-ceramic
// 2 = bright brushed Inconel (warm silver -> amber-violet temper)
// 3 = industrial copper-bronze induction alloy
// 4 = glossy obsidian-chrome (dark gunmetal -> cool steel-blue temper)
// 5 = warm anodized desert-brass / gold & dark steel

export interface NozzlePlan {
  style: NozzleStyle;
  finish: NozzleFinish;
  /** Primary outer petal count on Ultra (scaled gently at lower `seg` for multi-engine pods). */
  petals: number;
  /** Axial length multiplier relative to baseline `hard.nozzle.z - hard.nozzle.tipZ`. */
  lenScale: number;
  /** Tip radius relative to hinge radius `rH` at neutral `open = 0` (0.72..0.96). */
  restTaper: number;
  /** Radial spine ridge bump height as fraction of `rH` (0.02..0.09). */
  ridge: number;
  /** Tip cutout / alternate-petal length accent (0..0.32). */
  tier: number;
  /** Include recessed glowing centerbody flameholder cone in static throat. */
  cone: boolean;
  /** Include radial afterburner spraybar struts on Ultra/Hoch. */
  spraybars: boolean;
  /** Keep `seg <= 28` geometry lean to preserve tight legacy q2 triangle budgets. */
  compact?: boolean;
}

export const POD_NOZZLES: Record<string, NozzlePlan> = {
  // ---- Iconic flagship & compressor turbines ----
  vortex:     { style: 'crown',    finish: 0, petals: 16, lenScale: 1.48, restTaper: 0.78, ridge: 0.065, tier: 0.24, cone: true,  spraybars: true },
  gpt01:      { style: 'bell',     finish: 2, petals: 16, lenScale: 1.42, restTaper: 0.80, ridge: 0.055, tier: 0.06, cone: true,  spraybars: true },
  codex:      { style: 'chevron',  finish: 4, petals: 14, lenScale: 1.38, restTaper: 0.77, ridge: 0.062, tier: 0.16, cone: true,  spraybars: true },
  cinder:     { style: 'fighter',  finish: 2, petals: 18, lenScale: 1.34, restTaper: 0.79, ridge: 0.059, tier: 0.10, cone: true,  spraybars: true },
  aurora:     { style: 'bell',     finish: 0, petals: 14, lenScale: 1.28, restTaper: 0.81, ridge: 0.058, tier: 0.08, cone: true,  spraybars: true },
  kestrel:    { style: 'crown',    finish: 5, petals: 12, lenScale: 1.38, restTaper: 0.78, ridge: 0.062, tier: 0.24, cone: true,  spraybars: true },
  // ---- High-Mach slim needle / long racers ----
  aldo:       { style: 'lance',    finish: 2, petals: 12, lenScale: 1.22, restTaper: 0.75, ridge: 0.052, tier: 0.12, cone: true,  spraybars: true,  compact: true },
  mavik:      { style: 'lance',    finish: 4, petals: 12, lenScale: 1.38, restTaper: 0.74, ridge: 0.056, tier: 0.14, cone: true,  spraybars: true },
  elana:      { style: 'chevron',  finish: 2, petals: 12, lenScale: 1.32, restTaper: 0.76, ridge: 0.054, tier: 0.18, cone: true,  spraybars: true },
  // ---- Heavy armored / industrial bruisers ----
  brute:      { style: 'octo',     finish: 3, petals: 8,  lenScale: 1.36, restTaper: 0.84, ridge: 0.086, tier: 0.14, cone: true,  spraybars: true },
  odo:        { style: 'hex',      finish: 5, petals: 6,  lenScale: 1.30, restTaper: 0.85, ridge: 0.088, tier: 0.10, cone: false, spraybars: true },
  teemo:      { style: 'hex',      finish: 3, petals: 6,  lenScale: 1.30, restTaper: 0.84, ridge: 0.082, tier: 0.08, cone: true,  spraybars: true },
  bastion:    { style: 'quad',     finish: 1, petals: 4,  lenScale: 1.40, restTaper: 0.86, ridge: 0.092, tier: 0.06, cone: false, spraybars: true },
  cyclone:    { style: 'fighter',  finish: 0, petals: 14, lenScale: 1.34, restTaper: 0.79, ridge: 0.064, tier: 0.04, cone: true,  spraybars: true },
  // ---- Flat stealth / 2D vectoring ----
  manta:      { style: 'vector2d', finish: 1, petals: 6,  lenScale: 1.55, restTaper: 0.84, ridge: 0.072, tier: 0.10, cone: false, spraybars: true },
  // ---- Multi-engine clusters ----
  gasvaro:    { style: 'fighter',  finish: 0, petals: 10, lenScale: 1.24, restTaper: 0.78, ridge: 0.056, tier: 0.06, cone: false, spraybars: false, compact: true },
  bomquad:    { style: 'fighter',  finish: 5, petals: 10, lenScale: 1.28, restTaper: 0.77, ridge: 0.060, tier: 0.10, cone: true,  spraybars: true },
  // ---- Organic / ring-wing / curved shells ----
  khepra:     { style: 'scallop',  finish: 5, petals: 10, lenScale: 1.36, restTaper: 0.82, ridge: 0.074, tier: 0.12, cone: true,  spraybars: true },
  nautil:     { style: 'scallop',  finish: 3, petals: 12, lenScale: 1.32, restTaper: 0.80, ridge: 0.064, tier: 0.16, cone: true,  spraybars: true },
  halo:       { style: 'scallop',  finish: 2, petals: 12, lenScale: 1.38, restTaper: 0.79, ridge: 0.052, tier: 0.08, cone: true,  spraybars: true },
  // ---- Predatory / triangular / claw ----
  silex:      { style: 'tri',      finish: 4, petals: 6,  lenScale: 1.40, restTaper: 0.78, ridge: 0.080, tier: 0.28, cone: true,  spraybars: true },
  rattis:     { style: 'tri',      finish: 5, petals: 6,  lenScale: 1.30, restTaper: 0.77, ridge: 0.076, tier: 0.26, cone: false, spraybars: true },
  vanta:      { style: 'crown',    finish: 1, petals: 10, lenScale: 1.36, restTaper: 0.79, ridge: 0.064, tier: 0.25, cone: true,  spraybars: true },
  // ---- Open electromagnetic induction cage nozzles ----
  volt:       { style: 'cage',     finish: 3, petals: 12, lenScale: 1.40, restTaper: 0.80, ridge: 0.056, tier: 0.16, cone: true,  spraybars: true },
  helix:      { style: 'cage',     finish: 4, petals: 12, lenScale: 1.44, restTaper: 0.78, ridge: 0.058, tier: 0.18, cone: true,  spraybars: true },
  vesper:     { style: 'cage',     finish: 0, petals: 10, lenScale: 1.38, restTaper: 0.76, ridge: 0.054, tier: 0.20, cone: true,  spraybars: true },
};

export function nozzlePlanFor(podId: string): NozzlePlan {
  const plan = POD_NOZZLES[podId];
  if (!plan) throw new Error(`podNozzles: no nozzle plan for pod "${podId}"`);
  return plan;
}

export function nozzlePlanForSpec(spec: EngineSpec): NozzlePlan {
  return nozzlePlanFor(podIdForSpec(spec));
}

interface PetalBuilder {
  pos: number[];
  pet: number[];  // aPet: outX, outY, swing
  meta: number[]; // aPetMeta: tipFrac, kind (0 outer, 1 seal, 2 dark rib, 3 chrome link, 4 copper/brass), finish, uAcross
  var: number[];  // aPetVar (3D-1): lag, phase, bias of the petal the vertex belongs to (podPetals.ts); 0, 0, 0 for parts that do not move on their own
  cur: PetalVar;  // the value `pushV` writes: set before each petal is added, back to zeros afterwards
  idx: number[];
}

function pushV(b: PetalBuilder, x: number, y: number, z: number, ox: number, oy: number, swing: number, tip: number, kind: number, finish: number, u: number) {
  b.pos.push(x, y, z);
  b.pet.push(ox, oy, swing);
  b.meta.push(tip, kind, finish, u);
  b.var.push(b.cur[0], b.cur[1], b.cur[2]);
  return b.pos.length / 3 - 1;
}

function pushQuad(b: PetalBuilder, a: number, c: number, d: number, e: number) {
  b.idx.push(a, c, d, a, d, e);
}

/** Tip-profile offset (in axial length fraction) and radial ridge factor for a petal at width coordinate u in [0, 1]. */
function petalProfile(style: NozzleStyle, u: number, alt: number, tier: number): { lenF: number; widthF: number; ridgeF: number } {
  const mid = 1 - Math.abs(u * 2 - 1); // 0 at edges, 1 at center spine
  const tierCut = alt ? 1 - tier : 1;
  switch (style) {
    case 'chevron':
      return { lenF: (0.76 + 0.30 * mid) * tierCut, widthF: 0.86, ridgeF: mid };
    case 'lance':
      return { lenF: (0.72 + 0.38 * mid) * tierCut, widthF: 0.56, ridgeF: mid * 0.9 };
    case 'scallop':
      return { lenF: (0.82 + 0.22 * Math.sin(u * Math.PI)) * tierCut, widthF: 0.78, ridgeF: Math.sin(u * Math.PI) };
    case 'bell':
      return { lenF: (0.94 + 0.08 * mid) * tierCut, widthF: 0.90, ridgeF: mid * 0.75 };
    case 'crown':
      return { lenF: (alt ? 0.68 : 0.94 + 0.14 * mid) * (alt ? 1 : 1), widthF: alt ? 0.72 : 0.68, ridgeF: mid };
    case 'tri':
      return { lenF: (alt ? 0.58 : 0.90 + 0.20 * mid), widthF: alt ? 0.68 : 0.74, ridgeF: mid * 1.1 };
    case 'quad':
    case 'hex':
      return { lenF: (0.92 + 0.08 * mid) * tierCut, widthF: 0.84, ridgeF: mid * 0.95 };
    case 'octo':
      return { lenF: (0.88 + 0.14 * (mid > 0.4 ? 1 : mid * 2.5)) * tierCut, widthF: 0.86, ridgeF: mid };
    case 'cage':
      return { lenF: (0.84 + 0.22 * mid) * tierCut, widthF: 0.52, ridgeF: mid * 0.85 };
    default: // 'fighter'
      return { lenF: (0.94 + 0.08 * mid) * tierCut, widthF: 0.82, ridgeF: mid * 0.85 };
  }
}

/** Adds one sculpted 3D folded/ribbed round-nozzle petal (plus optional mid axial ring & chrome actuator linkage). */
function addRoundPetal(
  b: PetalBuilder,
  style: NozzleStyle,
  finish: NozzleFinish,
  aCenter: number,
  halfSpan: number,
  rH: number,
  rT: number,
  zH: number,
  len: number,
  swing: number,
  ridge: number,
  alt: number,
  tier: number,
  kind: 0 | 1,
  cols: 1 | 2 | 4, // 1 = flat, 2 = 3D folded dorsal spine ridge, 4 = beveled chunky paddle
  rows: 1 | 2,     // 1 = single axial segment, 2 = contoured bell/convergent curve
  addLink: boolean,
  addThickness: boolean
) {
  const ox = Math.cos(aCenter), oy = Math.sin(aCenter);
  const grid: number[][] = [];
  const samplePt = (u: number, v: number, rDrop = 0): [number, number, number, number, number] => {
    const p = kind === 1
      ? { lenF: 0.86, widthF: 0.72, ridgeF: 0 }
      : petalProfile(style, u, alt, tier);
    const localLen = len * p.lenF;
    const z = zH - v * localLen;
    const bellCurve = style === 'bell' ? Math.sin(v * Math.PI) * 0.068 * rH
      : style === 'scallop' ? Math.sin(v * Math.PI) * 0.052 * rH
        : style === 'octo' ? (v > 0.45 && v < 0.85 ? 0.032 * rH : 0) : 0;
    const spanScale = 1 + (p.widthF - 1) * v;
    const a = aCenter + (u * 2 - 1) * halfSpan * spanScale;
    const bevelDrop = cols === 4 && (u === 0 || u === 1) ? -0.022 * rH : 0;
    const ridgeBump = kind === 0 ? p.ridgeF * ridge * rH * (0.35 + 0.65 * Math.sin(v * Math.PI * 0.85)) : 0;
    const r = rH + (rT - rH) * v + bellCurve + ridgeBump + bevelDrop - rDrop;
    return [Math.cos(a) * r, Math.sin(a) * r, z, swing * v * p.lenF, v * p.lenF];
  };
  for (let ri = 0; ri <= rows; ri++) {
    const v = ri / rows;
    const rowIds: number[] = [];
    for (let ci = 0; ci <= cols; ci++) {
      const u = ci / cols;
      const [x, y, z, d, tf] = samplePt(u, v);
      rowIds.push(pushV(b, x, y, z, ox, oy, d, tf, kind, finish, u));
    }
    grid.push(rowIds);
  }
  for (let ri = 0; ri < rows; ri++) {
    for (let ci = 0; ci < cols; ci++) {
      pushQuad(b, grid[ri][ci], grid[ri + 1][ci], grid[ri + 1][ci + 1], grid[ri][ci + 1]);
    }
  }
  // Machined 3D petal rim thickness (left/right side skirts + rear exhaust-lip cap) so Ultra petals never look paper-thin!
  if (addThickness && kind === 0) {
    const wall = Math.max(0.018, 0.036 * rH);
    const tipInner: number[] = [];
    for (let ci = 0; ci <= cols; ci++) {
      const u = ci / cols;
      const [x, y, z, d, tf] = samplePt(u, 1, wall);
      tipInner.push(pushV(b, x, y, z, ox, oy, d, tf, 2, finish, u));
    }
    for (let ci = 0; ci < cols; ci++) {
      pushQuad(b, grid[rows][ci], tipInner[ci], tipInner[ci + 1], grid[rows][ci + 1]);
    }
    for (const side of [0, cols]) {
      const u = side / cols;
      const innerCol: number[] = [];
      for (let ri = 0; ri <= rows; ri++) {
        const [ix, iy, iz, id, tf] = samplePt(u, ri / rows, wall);
        innerCol.push(pushV(b, ix, iy, iz, ox, oy, id, tf, 2, finish, u));
      }
      for (let ri = 0; ri < rows; ri++) {
        if (side === 0) pushQuad(b, grid[ri][0], innerCol[ri], innerCol[ri + 1], grid[ri + 1][0]);
        else pushQuad(b, grid[ri][cols], grid[ri + 1][cols], innerCol[ri + 1], innerCol[ri]);
      }
    }
  }
  // Crisp raised sliding chrome actuator linkage rod(s) bridging the casing rim to the hinged petal spine.
  if (addLink && kind === 0 && !alt) {
    const twin = style === 'quad' || style === 'hex' || style === 'octo';
    const rodOffs = twin ? [-halfSpan * 0.28, halfSpan * 0.28] : [0];
    const rodHalf = Math.min(halfSpan * 0.14, 0.024 / Math.max(0.25, rH));
    for (const ro of rodOffs) {
      const ac = aCenter + ro;
      const r0 = rH + 0.058 * rH, r1 = rH + (rT - rH) * 0.56 + (twin ? ridge * 0.45 : ridge) * rH + 0.036 * rH;
      const z0 = zH + 0.10 * len, z1 = zH - 0.54 * len;
      const p00 = pushV(b, Math.cos(ac - rodHalf) * r0, Math.sin(ac - rodHalf) * r0, z0, ox, oy, 0, 0, 3, finish, 0.5);
      const p01 = pushV(b, Math.cos(ac + rodHalf) * r0, Math.sin(ac + rodHalf) * r0, z0, ox, oy, 0, 0, 3, finish, 0.5);
      const p10 = pushV(b, Math.cos(ac - rodHalf) * r1, Math.sin(ac - rodHalf) * r1, z1, ox, oy, swing * 0.54, 0.54, 3, finish, 0.5);
      const p11 = pushV(b, Math.cos(ac + rodHalf) * r1, Math.sin(ac + rodHalf) * r1, z1, ox, oy, swing * 0.54, 0.54, 3, finish, 0.5);
      pushQuad(b, p00, p10, p11, p01);
    }
  }
}

/** Builds Dorn Manta's F-22-inspired 2D rectangular thrust-vectoring twin-wedge slot nozzle. */
function buildVector2DNozzle(
  b: PetalBuilder,
  plan: NozzlePlan,
  hard: HardPoints,
  seg: number
) {
  const [ws, hs0] = hard.nozzle.slot!;
  const zH = hard.nozzle.z + 0.03;
  const baseLen = Math.max(0.25, hard.nozzle.z - hard.nozzle.tipZ);
  const len = baseLen * plan.lenScale;
  const hs = hs0 + 0.032;
  const hsT = hs * plan.restTaper;
  // Calibrate swing so idle (`+0.82`) stays <= hard.nozzle.open and full boost (`-0.82`) stays > 0.045 m.
  const maxOpenSwing = Math.max(0.05, (hard.nozzle.open - hsT) / 0.88);
  const maxPinchSwing = Math.max(0.05, (hsT - 0.048) / 0.88);
  const swing = Math.min(maxOpenSwing, maxPinchSwing, hs * 0.72);
  const hi = seg >= 24, ultra = seg >= 40;
  const n = ultra ? 6 : hi ? 4 : 3;

  for (const sy of [-1, 1]) {
    for (let q = 0; q < n; q++) {
      const x0 = -ws + (q + 0.04) / n * 2 * ws;
      const x1 = -ws + (q + 0.96) / n * 2 * ws;
      const xm = (x0 + x1) * 0.5;
      const zTipMid = zH - len * (1 + (hi ? 0.14 : 0)); // serrated F-22 chevron tip
      const zTipSide = zH - len * 0.90;
      const yRidge = hsT + (hi ? 0.022 : 0);
      const a0 = pushV(b, x0, sy * hs, zH, 0, sy, 0, 0, 0, plan.finish, 0);
      const a1 = pushV(b, x1, sy * hs, zH, 0, sy, 0, 0, 0, plan.finish, 1);
      if (hi) {
        const am = pushV(b, xm, sy * (hs + 0.012), zH, 0, sy, 0, 0, 0, plan.finish, 0.5);
        const t0 = pushV(b, x0, sy * hsT, zTipSide, 0, sy, swing * 0.92, 0.92, 0, plan.finish, 0);
        const tm = pushV(b, xm, sy * yRidge, zTipMid, 0, sy, swing, 1, 0, plan.finish, 0.5);
        const t1 = pushV(b, x1, sy * hsT, zTipSide, 0, sy, swing * 0.92, 0.92, 0, plan.finish, 1);
        if (sy > 0) { pushQuad(b, a0, am, tm, t0); pushQuad(b, am, a1, t1, tm); }
        else { pushQuad(b, a0, t0, tm, am); pushQuad(b, am, tm, t1, a1); }
        // Recessed dark inner seal liner plate underneath each jaw.
        const s0 = pushV(b, x0, sy * (hs - 0.022), zH, 0, sy, 0, 0, 1, plan.finish, 0);
        const s1 = pushV(b, x1, sy * (hs - 0.022), zH, 0, sy, 0, 0, 1, plan.finish, 1);
        const st0 = pushV(b, x0, sy * (hsT - 0.022), zH - len * 0.86, 0, sy, swing * 0.86, 0.86, 1, plan.finish, 0);
        const st1 = pushV(b, x1, sy * (hsT - 0.022), zH - len * 0.86, 0, sy, swing * 0.86, 0.86, 1, plan.finish, 1);
        if (sy > 0) pushQuad(b, s0, s1, st1, st0); else pushQuad(b, s0, st0, st1, s1);
      } else {
        const t0 = pushV(b, x0, sy * hsT, zH - len, 0, sy, swing, 1, 0, plan.finish, 0);
        const t1 = pushV(b, x1, sy * hsT, zH - len, 0, sy, swing, 1, 0, plan.finish, 1);
        if (sy > 0) pushQuad(b, a0, a1, t1, t0); else pushQuad(b, a0, t0, t1, a1);
      }
      if (ultra && q % 2 === 0) {
        const rw = 0.032;
        const l0 = pushV(b, xm - rw, sy * (hs + 0.048), zH + 0.08, 0, sy, 0, 0, 3, plan.finish, 0.5);
        const l1 = pushV(b, xm + rw, sy * (hs + 0.048), zH + 0.08, 0, sy, 0, 0, 3, plan.finish, 0.5);
        const l2 = pushV(b, xm - rw, sy * (hsT + 0.046), zH - len * 0.54, 0, sy, swing * 0.54, 0.54, 3, plan.finish, 0.5);
        const l3 = pushV(b, xm + rw, sy * (hsT + 0.046), zH - len * 0.54, 0, sy, swing * 0.54, 0.54, 3, plan.finish, 0.5);
        if (sy > 0) pushQuad(b, l0, l1, l3, l2); else pushQuad(b, l0, l2, l3, l1);
      }
    }
  }
  // Angled twin fixed stealth side-cheek shields enclosing the F-22 2D vectoring slot.
  for (const sx of [-1, 1]) {
    const cx = sx * (ws + 0.03);
    const c0 = pushV(b, cx, hs, zH, 0, 0, 0, 0, 2, plan.finish, 0);
    const c1 = pushV(b, cx, -hs, zH, 0, 0, 0, 0, 2, plan.finish, 1);
    const c2 = pushV(b, cx, -hs * 0.72, zH - len * 0.92, 0, 0, 0, 0.92, 2, plan.finish, 1);
    const c3 = pushV(b, cx, hs * 0.72, zH - len * 0.92, 0, 0, 0, 0.92, 2, plan.finish, 0);
    if (sx > 0) pushQuad(b, c0, c1, c2, c3); else pushQuad(b, c0, c3, c2, c1);
  }
}

/**
 * Builds the bespoke animated nozzle petal geometry for one engine (shared `petalMaterial`),
 * and optionally adds static recessed afterburner internals (flameholder cone, radial spraybars,
 * and collar ring) into `staticPb`.
 */
export function buildPodNozzle(
  spec: EngineSpec,
  hard: HardPoints,
  seg: number,
  staticPb?: PartBuilder
): THREE.BufferGeometry {
  const plan = nozzlePlanForSpec(spec);
  const b: PetalBuilder = { pos: [], pet: [], meta: [], var: [], cur: [0, 0, 0], idx: [] };
  const hi = seg >= 24, ultra = seg >= 40;
  const lean = !!plan.compact && !ultra;

  if (hard.nozzle.slot) {
    buildVector2DNozzle(b, plan, hard, seg);
    if (staticPb && hi) {
      const [ws, hs] = hard.nozzle.slot;
      const zi = hard.nozzle.z + 0.04;
      for (let i = -2; i <= 2; i++) {
        staticPb.add('dark', rbox(0.036, hs * 1.4, 0.08), M4.t(i * ws * 0.36, 0, zi));
      }
      if (ultra) {
        staticPb.add('glow', rbox(ws * 1.72, 0.028, 0.03), M4.t(0, 0, zi - 0.01));
      }
    }
  } else {
    const rH = hard.nozzle.r0 * 1.005;
    const zH = hard.nozzle.z + 0.012 * spec.L;
    const baseLen = Math.max(0.28, hard.nozzle.z - hard.nozzle.tipZ);
    const len = baseLen * plan.lenScale;
    const rT = rH * plan.restTaper;
    // Calibrate swing so idle (`+0.82`) stays safely inside `hard.nozzle.open` and full boost (`-0.84`) stays > 0.24 * rH!
    const maxOpenSwing = Math.max(0.08, (hard.nozzle.open - rT - plan.ridge * rH - 0.01) / 0.90);
    const maxPinchSwing = Math.max(0.08, (rT - rH * 0.24) / 0.92);
    const swing = Math.min(maxOpenSwing, maxPinchSwing, rH * 0.48);

    const fixedCount = plan.style === 'quad' || plan.style === 'hex' || plan.style === 'tri' || plan.style === 'octo';
    const np = fixedCount
      ? plan.petals
      : ultra ? plan.petals
        : hi ? Math.max(6, Math.round(plan.petals * (lean ? 0.62 : 0.78)))
          : Math.max(6, Math.round(plan.petals * 0.56));
    const phase = plan.style === 'quad' ? Math.PI * 0.25 : plan.style === 'tri' ? -Math.PI * 0.5 : 0;
    const step = (Math.PI * 2) / np;
    const halfSpan = step * (plan.style === 'cage' ? 0.34 : 0.47);
    const cols: 1 | 2 | 4 = ultra && fixedCount ? 4 : (ultra || hi) ? 2 : 1;
    const rows: 1 | 2 = ultra && (plan.style === 'bell' || plan.style === 'scallop' || plan.style === 'octo' || plan.style === 'crown' || plan.style === 'fighter') ? 2 : 1;
    const wantSeals = (ultra || (hi && !lean)) && plan.style !== 'cage';
    const wantLinks = ultra && plan.style !== 'scallop' && plan.style !== 'cage';
    const wantThick = ultra && (!plan.compact || fixedCount);

    // 3D-1: every petal moves on its own (podPetals.ts); its links and ribs belong to it, the seal between two petals follows both (the mean of the two neighbours).
    const seed = petalSeed(plan.style, plan.finish, np);
    const pv: PetalVar[] = [];
    for (let q = 0; q < np; q++) pv.push(petalVar(q, np, seed));
    for (let q = 0; q < np; q++) {
      const a = phase + (q + 0.5) * step;
      const alt = q % 2;
      b.cur = pv[q];
      addRoundPetal(b, plan.style, plan.finish, a, halfSpan, rH, rT, zH, len, swing, plan.ridge, alt, plan.tier, 0, cols, rows, wantLinks, wantThick);
      if (wantSeals) {
        const aSeal = phase + (q + 1.0) * step;
        const rHs = rH * 0.935, rTs = rT * 0.92;
        b.cur = petalMean(pv[q], pv[(q + 1) % np]);
        addRoundPetal(b, 'fighter', plan.finish, aSeal, step * 0.34, rHs, rTs, zH, len, swing * 0.92, 0, 0, 0, 1, 1, 1, false, false);
      }
    }
    b.cur = [0, 0, 0]; // the induction collar of the cage nozzles below is a fixed ring

    // Optional exposed copper/glow induction collar ring on `cage` nozzles (animated slightly inside the vanes).
    if (plan.style === 'cage' && hi) {
      const segR = ultra ? 12 : 8;
      const rc = rT * 0.90, zc = zH - len * 0.48, band = 0.045 * rH;
      for (let i = 0; i < segR; i++) {
        const a0 = (i / segR) * Math.PI * 2, a1 = ((i + 1) / segR) * Math.PI * 2, am = (a0 + a1) * 0.5;
        const p0 = pushV(b, Math.cos(a0) * rc, Math.sin(a0) * rc, zc + band, Math.cos(am), Math.sin(am), swing * 0.48, 0.48, 4, plan.finish, 0);
        const p1 = pushV(b, Math.cos(a1) * rc, Math.sin(a1) * rc, zc + band, Math.cos(am), Math.sin(am), swing * 0.48, 0.48, 4, plan.finish, 1);
        const p2 = pushV(b, Math.cos(a1) * rc, Math.sin(a1) * rc, zc - band, Math.cos(am), Math.sin(am), swing * 0.48, 0.48, 4, plan.finish, 1);
        const p3 = pushV(b, Math.cos(a0) * rc, Math.sin(a0) * rc, zc - band, Math.cos(am), Math.sin(am), swing * 0.48, 0.48, 4, plan.finish, 0);
        pushQuad(b, p0, p3, p2, p1);
      }
    }

    // Static recessed afterburner internals inside the dark throat (centerbody cone + radial spraybars + twin flameholder ring).
    if (staticPb && (ultra || (hi && !lean))) {
      const zThroat = hard.nozzle.z + 0.062 * spec.L;
      if (plan.cone) {
        const cSeg = ultra ? 12 : 8;
        const coneR = rH * 0.24, coneLen = Math.min(0.46 * spec.L * 0.22, len * 0.52);
        const coneGeo = lathe(prof([[0.004, zThroat - coneLen], [coneR * 0.62, zThroat - coneLen * 0.48], [coneR, zThroat]]), cSeg, 0);
        staticPb.add(plan.finish === 3 || plan.finish === 5 ? 'copper' : 'dark', coneGeo);
        if (ultra) {
          staticPb.add('glow', torus(rH * 0.36, 0.022 * rH, 4, 14), M4.t(0, 0, zThroat - 0.02 * spec.L));
        }
      }
      if (plan.spraybars && ultra) {
        const nb = plan.style === 'tri' || plan.style === 'hex' ? 6 : 8;
        staticPb.add(
          plan.finish === 5 ? 'copper' : 'steel',
          radial(() => rbox(0.028 * rH, rH * 0.52, 0.036 * rH).translate(0, rH * 0.48, zThroat - 0.015 * spec.L), nb)
        );
      }
      // Subtle outer synchronizer actuator ring ahead of the nozzle hinge on Ultra.
      if (ultra && !plan.compact) {
        staticPb.add('steel', torus(rH * 1.06, 0.026 * rH, 5, 18), M4.t(0, 0, zH + 0.08 * len));
        staticPb.add('chrome', radial(() => cyl(0.016 * rH, 0.016 * rH, 0.14 * len, 5).rotateX(Math.PI / 2).translate(0, rH * 1.04, zH + 0.04 * len), Math.min(8, np), phase));
      }
    }
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
  g.setAttribute('aPet', new THREE.Float32BufferAttribute(b.pet, 3));
  g.setAttribute('aPetMeta', new THREE.Float32BufferAttribute(b.meta, 4));
  g.setAttribute('aPetVar', new THREE.Float32BufferAttribute(b.var, 3));
  g.setIndex(b.idx);
  g.computeVertexNormals();
  const out = g.toNonIndexed();
  g.dispose();
  return out;
}
