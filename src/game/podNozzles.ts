// Exhaust of every racer: which form it has, in which metal. Twenty-one forms are built in podNozzleForms.ts, here live the plan of all 26 racers, the iris
// of folded petals (Cinder, GPT-01) and the flat slot of the Manta.
// Material-free (no three/webgpu, TSL or DOM imports: bundled in node CI).
import * as THREE from 'three';
import { M4, PartBuilder, cyl, lathe, prof, radial, rbox, torus } from './podKit';
import { podIdForSpec } from './podFlaps';
import { buildNozzleForm, type NozzleForm } from './podNozzleForms';
import type { EngineSpec, HardPoints } from './podParts';

export type IrisStyle =
  | 'fighter'  // overlapping feathers with folded spines (Cinder)
  | 'bell'     // flared segments (GPT-01)
  | 'vector2d'; // flat slot between two rows of wedges (Manta)

/** Encoded in `aPetMeta.z` (0..5) and shaded in shared `petalMaterial()`. */
export type NozzleFinish = 0 | 1 | 2 | 3 | 4 | 5;
// 0 = heat-blued titanium (straw -> bronze -> violet -> cobalt -> soot)
// 1 = stealth dark matte carbon-ceramic
// 2 = bright brushed Inconel (warm silver -> amber-violet temper)
// 3 = industrial copper-bronze induction alloy
// 4 = glossy obsidian-chrome (dark gunmetal -> cool steel-blue temper)
// 5 = warm anodized desert-brass / gold & dark steel

export interface IrisPlan {
  style: IrisStyle;
  finish: NozzleFinish;
  /** Primary outer petal count on Ultra (scaled gently at lower `seg`). */
  petals: number;
  /** Axial length multiplier relative to baseline `hard.nozzle.z - hard.nozzle.tipZ`. */
  lenScale: number;
  /** Tip radius relative to hinge radius `rH` at neutral `open = 0`. */
  restTaper: number;
  /** Radial spine ridge bump height as fraction of `rH`. */
  ridge: number;
  /** Alternate-petal length accent. */
  tier: number;
}
/** `n`: how many bells, lobes, talons, slats, rings, rods, blades or flaps. `turn`: the second look of the form, see `NozzleForm`. */
export interface FormPlan { style: NozzleForm; finish: NozzleFinish; n?: number; turn?: boolean }
export type NozzlePlan = IrisPlan | FormPlan;
const isIris = (p: NozzlePlan): p is IrisPlan => 'petals' in p;

/** Nozzle of an older look (podClassics.ts). */
const CLASSIC_NOZZLES: Record<string, NozzlePlan> = { cyclone: { style: 'stack', finish: 0, n: 3 }, halo: { style: 'ring', finish: 2 }, aurora: { style: 'scarf', finish: 0 }, mavik: { style: 'plug', finish: 2 }, aldo: { style: 'grille', finish: 3, n: 7 }, elana: { style: 'split', finish: 2 }, vanta: { style: 'rift', finish: 1 }, codex: { style: 'grille', finish: 4, n: 3, turn: true }, gpt01: { style: 'bell',    finish: 2, petals: 16, lenScale: 1.42, restTaper: 0.80, ridge: 0.055, tier: 0.06 }, vortex: { style: 'swirl', finish: 0, n: 7 }, khepra: { style: 'jaws', finish: 5, turn: true }, bastion: { style: 'box', finish: 1 }, silex: { style: 'claw', finish: 4, n: 3 }, vesper: { style: 'lobes', finish: 2, n: 5, turn: true }, volt: { style: 'cage', finish: 3, n: 9 } };
/** One form for at most three racers, never the same form with the same number and look twice. */
export const POD_NOZZLES: Record<string, NozzlePlan> = {
  cinder:  { style: 'jet',     finish: 2, n: 14 },        // broad flaps, worked by rods from a ring
  gpt01:   { style: 'jet',     finish: 1, n: 26 },        // many slim flaps, cold metal, worked by rods from a ring like the tubes of its cooler
  kestrel: { style: 'teeth',   finish: 2, n: 15 },        // long smooth flaps, blunt teeth at the end
  manta:   { style: 'vector2d', finish: 1, petals: 6, lenScale: 1.55, restTaper: 0.84, ridge: 0.072, tier: 0.10 },
  aurora:  { style: 'ejector', finish: 0, n: 20 },        // two nozzles inside each other, cold air between them
  brute:   { style: 'battery', finish: 3, n: 6 },         // six pipes, six exhausts
  gasvaro: { style: 'lobes',   finish: 0, n: 6 },         // Sextant: six engines, six lobes
  bomquad: { style: 'horn',    finish: 5 },               // brass quartet
  mavik:   { style: 'teeth',   finish: 1, n: 9 },         // few broad flaps with teeth, like the joints of its sheets
  rattis:  { style: 'organ',   finish: 4, n: 3 },         // its own narrow one and three pipes off other wrecks, bolted to the same bulkhead
  aldo:    { style: 'lance',   finish: 3, n: 28 },        // long narrow flaps behind a ring of plates, burnt
  teemo:   { style: 'battery', finish: 3, n: 2 },         // two barrels on top of each other
  elana:   { style: 'ejector', finish: 2, n: 14 },        // smooth outside, a second nozzle within
  odo:     { style: 'battery', finish: 2, n: 3 },         // three burners, three exhausts
  cyclone: { style: 'falten',  finish: 0, n: 5 },         // five broad flaps like its five scoops, a pleated seal between two of them
  halo:    { style: 'kranz',   finish: 2, n: 9 },         // slim flaps, a small ring of its own round them: a halo behind the great one
  volt:    { style: 'delta',   finish: 3, n: 4 },         // four broad flaps behind its four fins: short and wide, the exit is a square
  vanta:   { style: 'ejector', finish: 1, n: 7 },         // seven broad splinters stand clear of the barrel, the hot nozzle glows behind them
  codex:   { style: 'teeth',   finish: 4, n: 5 },         // five broad leaves, cut like the cover of a folder
  vesper:  { style: 'gimbal',  finish: 2, n: 10 },        // behind a ball joint: the racer that changes its line fastest points its jet
  bastion: { style: 'kragen',  finish: 1, n: 8 },         // a heavy collar, eight short flaps as thick as its armour
  silex:   { style: 'delta',   finish: 4, n: 3 },         // three broad flaps, the exit is a triangle like its body
  nautil:  { style: 'organ',   finish: 2, n: 9 },         // nine cans feed nine small pipes round the great one
  vortex:  { style: 'drall',   finish: 0, n: 11 },        // heat-blued flaps that wind, they close like an iris
  khepra:  { style: 'glieder', finish: 5, n: 12 },        // three wreaths of bronze, jointed like the casings in front of them
  helix:   { style: 'organ',   finish: 0, n: 4, turn: true }, // long and narrow, four jets in the diagonals of its girder
};

export function nozzlePlanFor(podId: string): NozzlePlan {
  const plan = POD_NOZZLES[podId];
  if (!plan) throw new Error(`podNozzles: no nozzle plan for pod "${podId}"`);
  return plan;
}

export function nozzlePlanForSpec(spec: EngineSpec): NozzlePlan {
  const id = podIdForSpec(spec); return (spec.trim?.[0] === '1' && CLASSIC_NOZZLES[id]) || nozzlePlanFor(id);
}

interface PetalBuilder {
  pos: number[];
  pet: number[];  // aPet: outX, outY, swing
  meta: number[]; // aPetMeta: tipFrac, kind (0 outer, 1 seal, 2 dark rib, 3 chrome link, 4 copper/brass), finish, uAcross
  idx: number[];
}

function pushV(b: PetalBuilder, x: number, y: number, z: number, ox: number, oy: number, swing: number, tip: number, kind: number, finish: number, u: number) {
  b.pos.push(x, y, z);
  b.pet.push(ox, oy, swing);
  b.meta.push(tip, kind, finish, u);
  return b.pos.length / 3 - 1;
}

function pushQuad(b: PetalBuilder, a: number, c: number, d: number, e: number) {
  b.idx.push(a, c, d, a, d, e);
}

/** Tip-profile offset (in axial length fraction) and radial ridge factor for a petal at width coordinate u in [0, 1]. */
function petalProfile(style: IrisStyle, u: number, alt: number, tier: number): { lenF: number; widthF: number; ridgeF: number } {
  const mid = 1 - Math.abs(u * 2 - 1); // 0 at edges, 1 at center spine
  const tierCut = alt ? 1 - tier : 1;
  if (style === 'bell') return { lenF: (0.94 + 0.08 * mid) * tierCut, widthF: 0.90, ridgeF: mid * 0.75 };
  return { lenF: (0.94 + 0.08 * mid) * tierCut, widthF: 0.82, ridgeF: mid * 0.85 };
}

/** Adds one sculpted 3D folded/ribbed round-nozzle petal (plus optional mid axial ring & chrome actuator linkage). */
function addRoundPetal(
  b: PetalBuilder,
  style: IrisStyle,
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
  cols: 1 | 2, // 1 = flat, 2 = folded spine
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
    const bellCurve = style === 'bell' ? Math.sin(v * Math.PI) * 0.068 * rH : 0;
    const spanScale = 1 + (p.widthF - 1) * v;
    const a = aCenter + (u * 2 - 1) * halfSpan * spanScale;
    const ridgeBump = kind === 0 ? p.ridgeF * ridge * rH * (0.35 + 0.65 * Math.sin(v * Math.PI * 0.85)) : 0;
    const r = rH + (rT - rH) * v + bellCurve + ridgeBump - rDrop;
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
    const rodHalf = Math.min(halfSpan * 0.14, 0.024 / Math.max(0.25, rH)), ac = aCenter;
    {
      const r0 = rH + 0.058 * rH, r1 = rH + (rT - rH) * 0.56 + ridge * rH + 0.036 * rH;
      const z0 = zH + 0.10 * len, z1 = zH - 0.54 * len;
      const p00 = pushV(b, Math.cos(ac - rodHalf) * r0, Math.sin(ac - rodHalf) * r0, z0, ox, oy, 0, 0, 3, finish, 0.5);
      const p01 = pushV(b, Math.cos(ac + rodHalf) * r0, Math.sin(ac + rodHalf) * r0, z0, ox, oy, 0, 0, 3, finish, 0.5);
      const p10 = pushV(b, Math.cos(ac - rodHalf) * r1, Math.sin(ac - rodHalf) * r1, z1, ox, oy, swing * 0.54, 0.54, 3, finish, 0.5);
      const p11 = pushV(b, Math.cos(ac + rodHalf) * r1, Math.sin(ac + rodHalf) * r1, z1, ox, oy, swing * 0.54, 0.54, 3, finish, 0.5);
      pushQuad(b, p00, p10, p11, p01);
    }
  }
}

/** Flat slot of the Dorn Manta: two rows of wedges that steer up and down. */
function buildVector2DNozzle(
  b: PetalBuilder,
  plan: IrisPlan,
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
      const zTipMid = zH - len * (1 + (hi ? 0.14 : 0)); // serrated edge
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
  // Fixed cheeks on both sides of the slot.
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
  const b: PetalBuilder = { pos: [], pet: [], meta: [], idx: [] };
  const hi = seg >= 24, ultra = seg >= 40;
  if (!isIris(plan)) {
    const h = hard.nozzle; if (h.slot) throw new Error(`podNozzles: a round form on the flat nozzle of ${podIdForSpec(spec)}`);
    return buildNozzleForm(plan.style, { rH: h.r0 * 1.005, zH: h.z + 0.012 * spec.L, len: Math.max(0.28, h.z - h.tipZ), open: h.open, seg, finish: plan.finish, still: staticPb, zT: h.z + 0.07 * spec.L, rT: h.r0 / 1.04 * 0.68 }, plan.n, plan.turn);
  }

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

    const np = ultra ? plan.petals : Math.max(6, Math.round(plan.petals * (hi ? 0.78 : 0.56)));
    const step = (Math.PI * 2) / np, halfSpan = step * 0.47;
    const cols: 1 | 2 = hi ? 2 : 1, rows: 1 | 2 = ultra ? 2 : 1;

    for (let q = 0; q < np; q++) {
      const a = (q + 0.5) * step;
      const alt = q % 2;
      addRoundPetal(b, plan.style, plan.finish, a, halfSpan, rH, rT, zH, len, swing, plan.ridge, alt, plan.tier, 0, cols, rows, ultra, ultra);
      if (hi) {
        const aSeal = (q + 1.0) * step;
        const rHs = rH * 0.935, rTs = rT * 0.92;
        addRoundPetal(b, 'fighter', plan.finish, aSeal, step * 0.34, rHs, rTs, zH, len, swing * 0.92, 0, 0, 0, 1, 1, 1, false, false);
      }
    }

    // Static recessed afterburner internals inside the dark throat (centerbody cone + radial spraybars + twin flameholder ring).
    if (staticPb && hi) {
      const zThroat = hard.nozzle.z + 0.062 * spec.L;
      const coneR = rH * 0.24, coneLen = Math.min(0.46 * spec.L * 0.22, len * 0.52);
      staticPb.add(plan.finish === 5 ? 'copper' : 'dark', lathe(prof([[0.004, zThroat - coneLen], [coneR * 0.62, zThroat - coneLen * 0.48], [coneR, zThroat]]), ultra ? 12 : 8, 0));
      if (ultra) {
        staticPb.add('glow', torus(rH * 0.36, 0.022 * rH, 4, 14), M4.t(0, 0, zThroat - 0.02 * spec.L));
        staticPb.add(plan.finish === 5 ? 'copper' : 'steel', radial(() => rbox(0.028 * rH, rH * 0.52, 0.036 * rH).translate(0, rH * 0.48, zThroat - 0.015 * spec.L), 8));
        // Synchronizer ring ahead of the hinge.
        staticPb.add('steel', torus(rH * 1.06, 0.026 * rH, 5, 18), M4.t(0, 0, zH + 0.08 * len));
        staticPb.add('chrome', radial(() => cyl(0.016 * rH, 0.016 * rH, 0.14 * len, 5).rotateX(Math.PI / 2).translate(0, rH * 1.04, zH + 0.04 * len), Math.min(8, np)));
      }
    }
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
  g.setAttribute('aPet', new THREE.Float32BufferAttribute(b.pet, 3));
  g.setAttribute('aPetMeta', new THREE.Float32BufferAttribute(b.meta, 4));
  g.setIndex(b.idx);
  g.computeVertexNormals();
  const out = g.toNonIndexed();
  g.dispose();
  return out;
}
