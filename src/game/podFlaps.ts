// Brake and steering flaps of the racers: silhouettes, places and mechanics per racer, all designs of our own.
// Two ways of building: the Segmentring (podRings.ts, plan step 3C) is cut out of the cowling and lies flush when closed; the older
// scoops ride on the cowling and are replaced racer by racer (plan 3M). GPU-hinged hardware and telescoping rams serve both.
// Material-free (no three/webgpu, TSL or DOM imports: bundled in node CI).
import * as THREE from 'three';
import { cellOf, cellZone, flapHinge, isCell, type CellPlan } from './podCells';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { M4, PartBuilder, cyl, heatAlong, projUV, rbox, type MatKey } from './podKit';
import type { EngineSpec, FlapGeo, HardPoints } from './podParts';
import { forge, hingeParts, border, flapShell, studs, mirrored, sweep, type Klappe } from './forge';
import { combs, rivalCombs } from './podGills';
import { fanCowl, middleScale, pairsOf, rivalScales, scalePin, sideScales } from './podFans';
import { AURORA_RING, BRUTE_RING, CINDER_RING, GASVARO_RING, hingeOf, innerMoving, isLean, ringFlap, ringPanel, skinAt, type SegmentRing, NEEDLE_RING, QUADRA_RING, FLARE_RING, WASP_RING } from './podRings';
import { wingBlade, wingPin } from './podWings';
import { bareSlats, firstSlat, rivalSlats, slatHinge, slatPin } from './podSlats';

export type ScoopShape =
  | 'segment'  // panel of a Segmentring, flush with the cowling (podRings.ts)
  | 'spaten'   // straight-sided blade, stepped in at two thirds, with a notched square tip
  | 'gemini'   // tapered scoop with proud shoulder & clipped bevel nose
  | 'paddle'   // broad brutalist curved high-drag racing paddle
  | 'taper'    // faceted hexagonal aerospace interceptor scoop
  | 'lance'    // ultra-long needle-thin razor scoop with spear tip
  | 'fang'     // asymmetric hooked predator blade (pairs symmetrically with opposite skew)
  | 'aegis'    // heavy chamfered armored blast-door with central U-notch
  | 'carapace' // smooth arched organic beetle/nautilus shell with scalloped tip
  | 'falcon'   // stepped gull-wing aerodynamic scoop with double flank notches
  | 'stealth'  // crisp angular F-15/F-22 diamond-chevron speedbrake door
  | 'fork'     // deep twin-prong split tuning-fork induction scoop
  | 'trident'  // aggressive three-pronged crown scoop (flanking tusks + central spire)
  | 'scythe'   // sweeping asymmetric curved crescent-sickle blade
  | 'louvre';  // skeletonized pierced dive-brake frame with cut-through slots

export type TrimStyle = 'stripe' | 'twin' | 'tip' | 'frame' | 'band' | 'chevron' | 'none';
export type HwStyle = 'joch' | 'ribbed' | 'heavy' | 'truss' | 'sleek' | 'organic';
export type RamLayout = 'single' | 'twin' | 'triple';

export interface ScoopMount {
  /** flat body: middle of the flap, metres off the axis */ dx?: number;
  /** index into the flaps of the remade cell */ cut?: number;
  /** Which bank-local engine slot this scoop belongs to (omit for all engines on the bank, default 0). */
  slot?: number;
  /** Canonical radial angle around +Z (0 = top +Y, PI/2 = straight outboard, PI = bottom -Y). Actual phi = bankSide * alpha. */
  alpha: number;
  /** Mounting radius from engine axis (m). Ignored when `pos` is given (flat deck engines). */
  r?: number;
  /** Explicit canonical hinge (xOutboard, y) in engine space for flat slab/stack decks. */
  pos?: [number, number];
  /** Hinge axial Z coordinate in engine space (m). */
  z: number;
  /** Tangential width of the scoop at the hinge root (m). */
  w: number;
  /** Axial length of the scoop from hinge to tip (m). */
  chord: number;
  /** Optional per-scoop silhouette override (allows mixing shapes on the same racer). */
  shape?: ScoopShape;
  /** Optional per-scoop opening direction override (+1 forward / -1 aft). */
  dir?: 1 | -1;
  /** Per-scoop flare gain multiplier (0.70..1.05). */
  flare?: number;
  /** True = painted in secondary accent armor (with primary trim). */
  accent?: boolean;
  /** Barrel wrap camber radius (m); 0 = flat plate. Default derived from `r`. */
  camber?: number;
  /** Outward (+) or inward (-) tip curl along radial normal N at the scoop tip (m). */
  tipCurl?: number;
  /** Canonical asymmetric tangential sweep/skew at the tip (fraction of width `w`; mirrored automatically per bankSide). */
  skew?: number;
  /** Optional pierced ventilation slots cut through this scoop (`0 | 2 | 3`). */
  perforate?: 0 | 2 | 3;
  /** Optional upturned aerodynamic side guard flanges along the scoop flanks. */
  winglets?: boolean;
  /** Optional trim override for this mount. */
  trim?: TrimStyle;
  /** Optional hydraulic piston layout override for this mount. */
  rams?: RamLayout;
  /** Hydraulic piston cowl-foot inward recess depth (m). */
  inset?: number;
  /** Trim secondary detail below Ultra to stay well inside tight q2 budgets on legacy/multi-engine pods. */
  compact?: boolean;
}

export interface PodFlapConfig {
  shape: ScoopShape;
  dir: 1 | -1;
  thick: number;
  stripe: number;
  trim: TrimStyle;
  hwStyle: HwStyle;
  rams: RamLayout;
  mounts: ScoopMount[];
  /** the ring its flaps are cut from; shape `segment` */
  ring?: SegmentRing;
  /** the remade cell its flaps are cut from (podCells.ts) */
  cell?: CellPlan;
}

export interface FlapMeta {
  ring?: SegmentRing;
  /** flap of a remade cell */ cut?: { plan: CellPlan; k: Klappe };
  phi: number;
  dir: 1 | -1;
  w: number;
  chord: number;
  thick: number;
  inset: number;
  compact: boolean;
  shape: ScoopShape;
  stripe: number;
  trim: TrimStyle;
  hwStyle: HwStyle;
  rams: RamLayout;
  accent: boolean;
  camber: number;
  tipCurl: number;
  skew: number;
  perforate: 0 | 2 | 3;
  winglets: boolean;
  /** Engine-space hinge Z (used to clamp hydraulic piston cowl feet onto the solid cowl). */
  mountZ: number;
  /** True on bankSide = -1 so asymmetric 2D shapes (`fang`, `scythe`) mirror cleanly in 3D without negative-scale normals. */
  mirror: boolean;
}

const PI = Math.PI;
const D = (deg: number) => (deg * PI) / 180;

/**
 * Helper for a radial 3-scoop crown (upper, center-accent, lower) with full per-scoop overrides.
 */
function crown3(
  anglesDeg: [number, number, number],
  r: number,
  z: number,
  w: [number, number, number],
  chord: [number, number, number],
  opts?: {
    flare?: [number, number, number];
    dir?: 1 | -1;
    slot?: number;
    inset?: number;
    camber?: number;
    tipCurl?: number;
    winglets?: boolean;
    perforate?: 0 | 2 | 3;
    compact?: boolean;
    zOff?: [number, number, number];
    rOff?: [number, number, number];
    shapes?: [ScoopShape?, ScoopShape?, ScoopShape?];
    skews?: [number, number, number];
  }
): ScoopMount[] {
  const fl = opts?.flare ?? [0.84, 0.98, 0.80];
  const zo = opts?.zOff ?? [0, 0, 0];
  const ro = opts?.rOff ?? [0, 0, 0];
  return [0, 1, 2].map(i => ({
    slot: opts?.slot,
    alpha: D(anglesDeg[i]),
    r: r + ro[i],
    z: z + zo[i],
    w: w[i],
    chord: chord[i],
    shape: opts?.shapes?.[i],
    dir: opts?.dir,
    flare: fl[i],
    accent: i === 1,
    inset: opts?.inset,
    camber: opts?.camber,
    tipCurl: opts?.tipCurl,
    skew: opts?.skews?.[i],
    winglets: opts?.winglets,
    perforate: opts?.perforate,
    compact: opts?.compact,
  }));
}

/**
 * Bespoke radial scoop flap configurations for the full roster.
 * - Counts per bank vary from 2 to 6 scoops.
 * - Uses all 14 silhouettes, 7 trim styles, 6 hardware rigs, and single/twin/triple pistons.
 * - some front-scoop racers reach forward past the intake rim (+0.85..+1.75 m past mouth.z),
 *   contrasted with flush-cowl, mid-body, aft-swept, and opposing butterfly clamshell layouts.
 * - Every mount stays clear of the inner Energy Binder quadrant (alpha = -90°).
 */
/** Flaps cut out of a Segmentring: one per moving panel, hinged at its front joint. `flare` = how far each of them opens. */
const cutFrom = (ring: SegmentRing, flare: number[]): PodFlapConfig => {
  const h = hingeOf(ring), step = 2 * PI / ring.n;
  return {
    shape: 'segment', dir: -1, thick: 0.028, stripe: 0, trim: 'none', hwStyle: 'sleek', rams: 'twin', ring,
    mounts: ring.moving.map((i, k) => ({ alpha: i * step, r: h.r, z: h.z, w: step * skinAt(ring, (ring.z0 + ring.z1) / 2), chord: ring.z1 - ring.z0, flare: flare[k] })),
  };
};
/** Flaps of a remade cell: each one names its place, its hinge and how far it opens. */
const cellFrom = (id: string): PodFlapConfig => {
  const plan = cellOf(id)!;
  return { shape: 'segment', dir: -1, thick: 0.03, stripe: 0, trim: 'none', hwStyle: 'sleek', rams: 'twin', cell: plan,
    mounts: plan.flaps.map((k, i) => { const h = flapHinge(plan.skin, k), end = (v: Klappe['z0']) => (typeof v === 'number' ? v : v(k.at)); return { alpha: k.at, r: h.r, z: h.z, dir: k.dir, w: 2 * k.half * h.r, chord: end(k.z1) - end(k.z0), flare: k.gain, cut: i, ...(k.x ? { dx: k.x[0] } : {}), ...(k.slot === undefined ? {} : { slot: k.slot }) }; }) };
};
/** One fan of scales per engine: its middle scale is the flap. */
const slatsFrom = (ring: SegmentRing): PodFlapConfig => {
  const h = hingeOf(ring), S = ring.slats!;
  return { shape: 'segment', dir: -1, thick: 0.026, stripe: 0, trim: 'none', hwStyle: 'sleek', rams: 'single', ring, mounts: S.at.map((alpha, k) => ({ alpha, r: h.r, z: h.z, w: 2 * S.half * skinAt(ring, ring.z1), chord: ring.z1 - ring.z0, flare: S.gain[k] })) };
};
const wingsFrom = (ring: SegmentRing): PodFlapConfig => {
  const h = hingeOf(ring), W = ring.wings!;
  return { shape: 'segment', dir: -1, thick: 0.03, stripe: 0, trim: 'none', hwStyle: 'sleek', rams: 'single', ring, mounts: W.at.map((alpha, k) => ({ alpha, r: h.r, z: h.z, w: 2 * W.half * skinAt(ring, ring.z1), chord: ring.z1 - ring.z0, flare: W.gain[k] })) };
};
const fanFrom = (ring: SegmentRing): PodFlapConfig => {
  const h = hingeOf(ring), F = ring.fan!;
  return { shape: 'segment', dir: -1, thick: 0.024, stripe: 0, trim: 'none', hwStyle: 'sleek', rams: 'single', ring, mounts: F.at.map((alpha, slot) => ({ slot, alpha, r: h.r, z: h.z, w: F.step * skinAt(ring, ring.z1), chord: ring.z1 - ring.z0, flare: F.gain[slot] })) };
};
export const POD_FLAPS: Record<string, PodFlapConfig> = {
  // 1. Aurora XR-7 — Segmentring behind the intake lip: three of the ten panels, above and below the wing plate.
  aurora: cutFrom(AURORA_RING, [0.97, 0.9, 0.94]),
  // 2. VORTEX-09 (mouthZ 2.90, spikeZ 3.10).
  // 3 bold staggered `gemini` intake scoops overhanging +1.35 m past the intake lip.
  vortex: {
    shape: 'gemini', dir: 1, thick: 0.050, stripe: 0.25, trim: 'stripe', hwStyle: 'ribbed', rams: 'twin',
    mounts: crown3([38, 90, 134], 1.385, 1.65, [0.78, 0.88, 0.74], [2.42, 2.60, 2.22], {
      flare: [0.88, 1.00, 0.80], inset: 0.17, tipCurl: 0.08, winglets: true,
      rOff: [0, 0.015, -0.01], zOff: [-0.06, 0, -0.08],
    }),
  },
  // 3. GPT-01 — 5-PETAL FLOWER CROWN (mouthZ 2.98, spikeZ 3.21).
  // 5 alternating `gemini`/`taper` scoops wrapping 200° around the cryofan intake, overhanging +1.10 m!
  gpt01: {
    shape: 'gemini', dir: 1, thick: 0.046, stripe: 0.22, trim: 'twin', hwStyle: 'joch', rams: 'twin',
    mounts: [
      { alpha: D(-28), r: 1.285, z: 1.88, w: 0.56, chord: 1.88, shape: 'taper',  flare: 0.80, accent: false, inset: 0.16, rams: 'single' },
      { alpha: D(30),  r: 1.290, z: 1.92, w: 0.62, chord: 2.02, shape: 'gemini', flare: 0.88, accent: true,  inset: 0.16 },
      { alpha: D(84),  r: 1.295, z: 1.94, w: 0.68, chord: 2.14, shape: 'gemini', flare: 0.98, accent: true,  inset: 0.17 },
      { alpha: D(128), r: 1.290, z: 1.90, w: 0.60, chord: 1.96, shape: 'taper',  flare: 0.84, accent: false, inset: 0.16 },
      { alpha: D(168), r: 1.280, z: 1.86, w: 0.54, chord: 1.80, shape: 'taper',  flare: 0.76, accent: false, inset: 0.15, rams: 'single' },
    ],
  },
  // 4. CODEX-01 — 4-SCOOP QUAD DIAMOND CROWN (mouthZ 3.23, spikeZ 3.70).
  // 4 crisp faceted pierced `taper` scoops overhanging +1.23 m past the compressor rim!
  codex: {
    shape: 'taper', dir: 1, thick: 0.046, stripe: 0.24, trim: 'chevron', hwStyle: 'ribbed', rams: 'twin',
    mounts: [
      { alpha: D(-24), r: 1.275, z: 2.04, w: 0.58, chord: 2.05, flare: 0.82, accent: false, inset: 0.15, tipCurl: -0.02, perforate: 2, rams: 'single' },
      { alpha: D(50),  r: 1.285, z: 2.08, w: 0.66, chord: 2.26, flare: 0.90, accent: true,  inset: 0.16, tipCurl: -0.02, perforate: 2 },
      { alpha: D(94),  r: 1.285, z: 2.10, w: 0.72, chord: 2.36, flare: 0.98, accent: true,  inset: 0.16, tipCurl: -0.02, perforate: 2 },
      { alpha: D(154), r: 1.280, z: 2.02, w: 0.60, chord: 2.06, flare: 0.80, accent: false, inset: 0.15, tipCurl: -0.02, rams: 'single' },
    ],
  },
  // 5. Beerak Fireflare — Lamellenfeld: a shutter of four slats over a radiator on each shoulder.
  aldo: slatsFrom(FLARE_RING),
  // 6. Hollo Needle — Schwenkflügel: four blades in trays round the bow, open they stand in an X.
  mavik: wingsFrom(NEEDLE_RING),
  // 7. Elana Mak — 4-FEATHER AFT GULL-WING ECHELON (mouthZ 4.25, dir -1).
  elana: {
    shape: 'falcon', dir: -1, thick: 0.040, stripe: 0.21, trim: 'frame', hwStyle: 'sleek', rams: 'single',
    mounts: [
      { alpha: D(46),  r: 0.775, z: 2.86, w: 0.44, chord: 2.15, flare: 0.84, accent: false, inset: 0.12, compact: true },
      { alpha: D(84),  r: 0.780, z: 2.58, w: 0.50, chord: 2.42, flare: 0.98, accent: true,  inset: 0.12, compact: true },
      { alpha: D(122), r: 0.780, z: 2.74, w: 0.48, chord: 2.24, flare: 0.90, accent: false, inset: 0.12, compact: true },
      { alpha: D(158), r: 0.775, z: 2.42, w: 0.42, chord: 1.96, flare: 0.78, accent: false, inset: 0.12, compact: true },
    ],
  },
  // 8. Vrak Splitter-X — Spreizkiemen: two armoured covers per flank with three steel combs each, open they stand in an X.
  brute: cutFrom(BRUTE_RING, [0.96, 0.8]),
  // 9. Mandrel Ram (Odo) — 3 BRUTAL OVERHANGING RAM-COWL PADDLES (mouthZ 3.50, +0.93 m overhang!).
  // Hooked inward slightly like a spiked battering jaw framing the front ram hoop, triple pistons on Ultra.
  odo: {
    shape: 'paddle', dir: 1, thick: 0.062, stripe: 0.28, trim: 'band', hwStyle: 'heavy', rams: 'triple',
    mounts: crown3([54, 94, 136], 1.335, 2.05, [0.86, 0.96, 0.78], [2.20, 2.38, 2.04], {
      flare: [0.84, 0.96, 0.76], inset: 0.18, tipCurl: -0.06, winglets: true, compact: true,
    }),
  },
  // 10. Tyr Vespa — Schwenkflügel in the outline of insect wings, two above and two below the blade wing.
  rattis: wingsFrom(WASP_RING),
  // 11. Tenroc 6-Fach — Schuppenfächer: five scales on every engine, turned to where it has room.
  gasvaro: fanFrom(GASVARO_RING),
  // 12. Quadra Lumber — Segmentring: three flush flaps on the outer flank of every engine (nothing reaches past the intakes any more).
  bomquad: cutFrom(QUADRA_RING, [0.92, 0.96, 0.9]),
  // 13. Teemo Pagali — 4-SCOOP HYBRID TANDEM (mouthZ 2.50: aft heavy doors below + overhanging cowcatchers +0.98 m above!).
  teemo: {
    shape: 'paddle', dir: 1, thick: 0.052, stripe: 0.26, trim: 'band', hwStyle: 'heavy', rams: 'twin',
    mounts: [
      { slot: 0, alpha: D(56),  r: 1.295, z: 1.12, w: 0.82, chord: 1.88, dir: -1, shape: 'aegis',  flare: 0.84, accent: false, inset: 0.17, perforate: 2, compact: true },
      { slot: 0, alpha: D(92),  r: 1.295, z: 1.06, w: 0.88, chord: 2.00, dir: -1, shape: 'aegis',  flare: 0.94, accent: true,  inset: 0.17, perforate: 2, compact: true },
      { slot: 1, alpha: D(56),  r: 1.295, z: 1.38, w: 0.80, chord: 2.10, dir:  1, shape: 'paddle', flare: 0.96, accent: true,  inset: 0.17, tipCurl: 0.07, winglets: true, compact: true },
      { slot: 1, alpha: D(112), r: 1.295, z: 1.32, w: 0.76, chord: 1.96, dir:  1, shape: 'paddle', flare: 0.84, accent: false, inset: 0.17, tipCurl: 0.05, compact: true },
    ],
  },
  // 14. Kestrel VX-9 — 4-SCOOP SPLIT-SCISSOR HYBRID (mouthZ 3.44: 2 forward overhanging +1.01 m + 2 aft pierced louvres!).
  kestrel: {
    shape: 'falcon', dir: -1, thick: 0.046, stripe: 0.22, trim: 'twin', hwStyle: 'truss', rams: 'twin',
    mounts: [
      { alpha: D(36),  r: 1.325, z: 2.40, w: 0.66, chord: 2.08, dir:  1, shape: 'falcon', flare: 0.98, accent: true,  inset: 0.16, tipCurl: 0.06 },
      { alpha: D(134), r: 1.315, z: 2.34, w: 0.64, chord: 1.98, dir:  1, shape: 'falcon', flare: 0.88, accent: false, inset: 0.16, tipCurl: 0.05 },
      { alpha: D(90),  r: 1.210, z: 0.86, w: 0.74, chord: 2.06, dir: -1, shape: 'louvre', flare: 0.94, accent: true,  inset: 0.16, perforate: 3 },
      { alpha: D(158), r: 1.205, z: 0.78, w: 0.60, chord: 1.76, dir: -1, shape: 'louvre', flare: 0.78, accent: false, inset: 0.15, perforate: 2, rams: 'single' },
    ],
  },
  // 15. Tarn Cyclone — 5-PETAL PERFORATED WWII DIVE-BRAKE RING (dir -1 behind the open rotor hoop).
  cyclone: {
    shape: 'louvre', dir: -1, thick: 0.046, stripe: 0.24, trim: 'band', hwStyle: 'heavy', rams: 'single',
    mounts: [
      { alpha: D(-28), r: 1.275, z: 0.44, w: 0.56, chord: 1.68, flare: 0.80, accent: false, inset: 0.16, perforate: 3 },
      { alpha: D(42),  r: 1.275, z: 0.48, w: 0.64, chord: 1.80, flare: 0.90, accent: true,  inset: 0.16, perforate: 3 },
      { alpha: D(88),  r: 1.280, z: 0.50, w: 0.68, chord: 1.88, flare: 0.98, accent: true,  inset: 0.16, perforate: 3, rams: 'twin' },
      { alpha: D(130), r: 1.275, z: 0.46, w: 0.62, chord: 1.76, flare: 0.86, accent: false, inset: 0.16, perforate: 3 },
      { alpha: D(168), r: 1.270, z: 0.40, w: 0.54, chord: 1.62, flare: 0.76, accent: false, inset: 0.15, perforate: 2 },
    ],
  },
  // 16. Lyss Halo-9 — 6-PETAL FEATHERED IRIS RING CROWN wrapping 200° around the 1.72 m ring wing!
  halo: {
    shape: 'carapace', dir: -1, thick: 0.042, stripe: 0.22, trim: 'none', hwStyle: 'sleek', rams: 'single',
    mounts: [-30, 12, 52, 90, 126, 162].map((deg, i) => ({
      alpha: D(deg), r: 1.725, z: 0.96, w: i === 3 ? 0.74 : 0.64, chord: i === 3 ? 1.72 : 1.56,
      flare: 0.78 + (i === 3 ? 0.22 : i === 2 || i === 4 ? 0.14 : 0.04),
      accent: i % 2 === 1, camber: 1.74, tipCurl: -0.04, inset: 0.11,
    })),
  },
  // 17. Dorn Manta — 4-DOOR F-15/B-2 SPLIT-DECK SPEEDBRAKE SUITE (flat stealth slab, W=1.50, R=0.50).
  manta: {
    shape: 'stealth', dir: -1, thick: 0.046, stripe: 0.24, trim: 'frame', hwStyle: 'sleek', rams: 'twin',
    mounts: [
      { alpha: D(0), pos: [ 0.00, 0.565], z: 2.25, w: 0.98, chord: 2.38, dir: -1, flare: 1.00, accent: true,  camber: 0, inset: 0.12, perforate: 2 },
      { alpha: D(0), pos: [ 1.08, 0.520], z: 2.36, w: 0.64, chord: 1.88, dir: -1, flare: 0.88, accent: false, camber: 0, inset: 0.12, rams: 'single' },
      { alpha: D(0), pos: [-1.04, 0.520], z: 2.28, w: 0.62, chord: 1.86, dir: -1, flare: 0.84, accent: false, camber: 0, inset: 0.12, rams: 'single' },
      { alpha: D(0), pos: [ 0.00, 0.535], z: 2.48, w: 0.88, chord: 1.80, dir:  1, flare: 0.86, accent: false, camber: 0, inset: 0.12, shape: 'spaten', tipCurl: 0.03 },
    ],
  },
  // 18. Bastion R-4 — 4-DOOR OPPOSING CLAMSHELL FORTRESS (flat-sided stack, SLOT[1.21, 1.17]).
  bastion: {
    shape: 'aegis', dir: -1, thick: 0.058, stripe: 0.27, trim: 'band', hwStyle: 'heavy', rams: 'triple',
    mounts: [
      // Opposing split-butterfly clamshell doors on the massive flat outer flank!
      { alpha: D(90),  pos: [1.310,  0.10], z: -0.22, w: 1.06, chord: 1.62, dir:  1, shape: 'aegis',  flare: 0.96, accent: true,  camber: 0, inset: 0.16, perforate: 2 },
      { alpha: D(90),  pos: [1.310,  0.10], z: -0.44, w: 1.06, chord: 1.62, dir: -1, shape: 'aegis',  flare: 0.96, accent: true,  camber: 0, inset: 0.16, perforate: 2 },
      // Giant perforated dorsal intake hood (flush near front rim).
      { alpha: D(0),   pos: [0.00,  1.430], z:  2.35, w: 1.18, chord: 1.92, dir:  1, shape: 'louvre', flare: 0.86, accent: false, camber: 0, inset: 0.16, perforate: 3 },
      // Broad ventral aft blast door.
      { alpha: D(180), pos: [0.00, -1.255], z:  0.42, w: 1.02, chord: 2.08, dir: -1, shape: 'paddle', flare: 0.78, accent: false, camber: 0, inset: 0.15, rams: 'twin' },
    ],
  },
  // 19. Quill Voltspire — 4-PRONG STAGGERED INDUCTION CROWN (dir -1 over the glowing plasma coil cage).
  volt: {
    shape: 'fork', dir: -1, thick: 0.044, stripe: 0.22, trim: 'frame', hwStyle: 'truss', rams: 'single',
    mounts: [
      { alpha: D(-22), r: 1.015, z: 3.04, w: 0.56, chord: 1.96, flare: 0.80, accent: false, inset: 0.14, tipCurl: 0.05 },
      { alpha: D(46),  r: 1.015, z: 3.08, w: 0.64, chord: 2.24, flare: 0.90, accent: true,  inset: 0.14, tipCurl: 0.05 },
      { alpha: D(94),  r: 1.020, z: 3.10, w: 0.70, chord: 2.38, flare: 0.98, accent: true,  inset: 0.14, tipCurl: 0.06, rams: 'twin' },
      { alpha: D(138), r: 1.015, z: 3.02, w: 0.58, chord: 2.02, flare: 0.82, accent: false, inset: 0.14, tipCurl: 0.04 },
    ],
  },
  // 20. Vanta Rift — 4-SCOOP OPPOSING BUTTERFLY CLAMSHELL (front `falcon` + aft `trident` splitting in X!).
  vanta: {
    shape: 'falcon', dir: 1, thick: 0.046, stripe: 0.22, trim: 'chevron', hwStyle: 'truss', rams: 'twin',
    mounts: [
      { alpha: D(48),  r: 1.055, z: -0.34, w: 0.68, chord: 2.12, dir:  1, shape: 'falcon',  flare: 0.98, accent: true,  inset: 0.15, tipCurl: 0.08 },
      { alpha: D(128), r: 1.055, z: -0.34, w: 0.64, chord: 1.98, dir:  1, shape: 'falcon',  flare: 0.88, accent: false, inset: 0.15, tipCurl: 0.06 },
      { alpha: D(48),  r: 1.055, z: -0.60, w: 0.68, chord: 2.10, dir: -1, shape: 'trident', flare: 0.94, accent: false, inset: 0.15, tipCurl: 0.08 },
      { alpha: D(128), r: 1.055, z: -0.60, w: 0.64, chord: 1.96, dir: -1, shape: 'trident', flare: 0.84, accent: true,  inset: 0.15, tipCurl: 0.06 },
    ],
  },
  // 21. Vesper K-6 — 2 ASYMMETRIC SWEEPING `scythe` SICKLES + 1 LONG CENTER `lance`!
  vesper: {
    shape: 'scythe', dir: 1, thick: 0.042, stripe: 0.20, trim: 'tip', hwStyle: 'truss', rams: 'single',
    mounts: crown3([46, 92, 138], 0.785, -3.14, [0.58, 0.48, 0.54], [2.28, 2.52, 2.12], {
      flare: [0.90, 1.00, 0.84], inset: 0.13, tipCurl: 0.05,
      shapes: ['scythe', 'lance', 'scythe'], skews: [0.34, 0, -0.34],
    }),
  },
  // 22. Silex V3 — 3-BLADE PREDATOR `trident` + `fang` MIXED ARRAY (between the 0°/120°/240° rails).
  silex: {
    shape: 'trident', dir: -1, thick: 0.044, stripe: 0.21, trim: 'twin', hwStyle: 'truss', rams: 'single',
    mounts: crown3([50, 82, 158], 0.850, -1.36, [0.54, 0.64, 0.50], [2.10, 2.38, 1.98], {
      flare: [0.88, 1.00, 0.80], inset: 0.13, tipCurl: 0.04,
      shapes: ['fang', 'trident', 'fang'], skews: [-0.24, 0, 0.24],
    }),
  },
  // 23. Nautil IX — 3 AFT SCALLOPED HYDRO-CARAPACE SHELLS + 1 NOSE DORSAL HOOD!
  nautil: {
    shape: 'carapace', dir: -1, thick: 0.044, stripe: 0.23, trim: 'none', hwStyle: 'organic', rams: 'twin',
    mounts: [
      { alpha: D(70),  r: 1.025, z: -1.68, w: 0.48, chord: 1.56, dir: -1, flare: 0.86, accent: false, inset: 0.14, tipCurl: -0.05, rams: 'single' },
      { alpha: D(94),  r: 1.030, z: -1.68, w: 0.54, chord: 1.70, dir: -1, flare: 0.96, accent: true,  inset: 0.14, tipCurl: -0.05 },
      { alpha: D(118), r: 1.025, z: -1.78, w: 0.46, chord: 1.48, dir: -1, flare: 0.78, accent: false, inset: 0.14, tipCurl: -0.04, rams: 'single' },
      // Sleek forward flush nose-brow scoop sitting ahead of the piston bank.
      { alpha: D(46),  r: 0.975, z:  1.45, w: 0.64, chord: 1.92, dir:  1, shape: 'spaten', flare: 0.92, accent: true, inset: 0.14, tipCurl: 0.04 },
    ],
  },
  // 24. Khepra S6 — 4-WING ARMORED SCARAB ELYTRA (2 huge curved beetle wings + 2 flared lower gill-fangs!).
  khepra: {
    shape: 'carapace', dir: -1, thick: 0.054, stripe: 0.26, trim: 'band', hwStyle: 'organic', rams: 'twin',
    mounts: [
      { alpha: D(-28), r: 1.500, z: 0.86, w: 0.60, chord: 1.74, shape: 'fang',     flare: 0.80, accent: false, inset: 0.18, skew: -0.22, rams: 'single' },
      { alpha: D(42),  r: 1.505, z: 1.06, w: 0.88, chord: 2.24, shape: 'carapace', flare: 0.94, accent: false, inset: 0.19, tipCurl: -0.08, skew:  0.18 },
      { alpha: D(80),  r: 1.515, z: 1.04, w: 0.94, chord: 2.38, shape: 'carapace', flare: 1.02, accent: true,  inset: 0.19, tipCurl: -0.09, skew: -0.16 },
      { alpha: D(110), r: 1.505, z: 0.76, w: 0.58, chord: 1.68, shape: 'fang',     flare: 0.84, accent: false, inset: 0.18, skew:  0.22, rams: 'single' },
    ],
  },
  // 25. Helix Q-7 — 4-BLADE HELICAL TWIN-STAGE `fork` + `trident` (2 aft shroud + 2 forward nose shroud!).
  helix: {
    shape: 'fork', dir: 1, thick: 0.044, stripe: 0.22, trim: 'frame', hwStyle: 'truss', rams: 'single',
    mounts: [
      { alpha: D(58),  r: 0.915, z: -3.48, w: 0.58, chord: 2.16, dir: 1, shape: 'fork',    flare: 0.90, accent: false, inset: 0.14 },
      { alpha: D(132), r: 0.915, z: -3.48, w: 0.56, chord: 2.04, dir: 1, shape: 'fork',    flare: 0.84, accent: false, inset: 0.14 },
      { alpha: D(46),  r: 0.895, z:  2.80, w: 0.54, chord: 1.94, dir: 1, shape: 'trident', flare: 0.98, accent: true,  inset: 0.13, tipCurl: 0.04 },
      { alpha: D(124), r: 0.895, z:  2.76, w: 0.52, chord: 1.86, dir: 1, shape: 'trident', flare: 0.88, accent: false, inset: 0.13, tipCurl: 0.04 },
    ],
  },
  // 26. Cinder CX-32 — Segmentring: four of the twelve panels behind the intake lip, between the fixed fences.
  cinder: cutFrom(CINDER_RING, [0.98, 0.93, 0.88, 0.84]),
};

/** Maps an EngineSpec (from engineGeo/engineKit without podId) to its canonical pod flap config. */
export function podIdForSpec(spec: EngineSpec): string {
  switch (spec.style) {
    case 'turbine': return 'aurora';
    case 'split': return 'brute';
    case 'quad': return 'gasvaro';
    case 'ring': return 'bomquad';
    case 'needle': return spec.L <= 8 ? 'mavik' : 'elana';
    case 'blade': return 'rattis';
    case 'long': return 'aldo';
    case 'heavy': return spec.L <= 6 ? 'teemo' : 'odo';
    case 'rotor': return 'cyclone';
    case 'hoop': return 'halo';
    case 'slab': return 'manta';
    case 'cage': return 'volt';
    case 'sunburst': return 'kestrel';
    case 'talon': return 'vanta';
    case 'compressor': return 'codex';
    case 'scythe': return 'vesper';
    case 'stack': return 'bastion';
    case 'cryofan': return 'gpt01';
    case 'triad': return 'silex';
    case 'gyre': return 'nautil';
    case 'vortex': return 'vortex';
    case 'carapace': return 'khepra';
    case 'induction': return 'helix';
    case 'axial': return 'cinder';
  }
}

const cellConfigs = new Map<string, PodFlapConfig>();
export function flapConfigFor(podId: string): PodFlapConfig {
  if (isCell(podId)) { let c = cellConfigs.get(podId); if (!c) cellConfigs.set(podId, c = cellFrom(podId)); return c; }
  const cfg = POD_FLAPS[podId];
  if (!cfg) throw new Error(`podFlaps: no flap config for pod "${podId}"`);
  return cfg;
}

/**
 * Builds one of 14 distinct 2D scoop silhouettes in (u, v) where u is tangential width
 * (centered at 0) and v runs from 0 (hinge root) to `c` (scoop tip).
 * Optionally punches crisp rectangular pierced cooling slots (`Shape.holes`) when `perforate > 0`.
 */
function makeScoopShape(shape: ScoopShape, w: number, c: number, lite: boolean, perforate: 0 | 2 | 3, mirror = false): THREE.Shape {
  const hw = w * 0.5;
  const mx = mirror ? -1 : 1;
  const s = new THREE.Shape();
  if (lite) {
    // Crisp low-poly silhouette for rival q2 (keeps every legacy pod safely inside budget).
    const broad = shape === 'aegis' || shape === 'stealth' || shape === 'paddle' || shape === 'louvre';
    const slim = shape === 'lance' || shape === 'scythe';
    const shW = broad ? 1.12 : slim ? 1.04 : 1.18;
    const tipW = broad ? 0.80 : slim ? 0.30 : 0.48;
    s.moveTo(-hw * 0.88, 0);
    s.lineTo(-hw * shW, c * 0.30);
    s.lineTo(-hw * tipW, c);
    s.lineTo(hw * tipW, c);
    s.lineTo(hw * shW, c * 0.30);
    s.lineTo(hw * 0.88, 0);
    s.closePath();
    return s;
  }
  switch (shape) {
    case 'spaten': {
      // Straight flanks, one step inwards at two thirds, clipped corners and a notch in the square tip.
      const right: [number, number][] = [[0.9, 0], [1.08, 0.07], [1.08, 0.6], [0.82, 0.68], [0.82, 0.93], [0.64, 1], [0.2, 1], [0.12, 0.955]];
      s.moveTo(-hw * 0.9, 0); for (const [x, y] of right.slice(1)) s.lineTo(-hw * x, c * y); for (const [x, y] of [...right].reverse()) s.lineTo(hw * x, c * y);
      break;
    }
    case 'gemini':
      // Proud shoulder + sweeping quadratic taper to clipped bevel nose.
      s.moveTo(-hw * 0.86, 0);
      s.lineTo(-hw * 1.18, c * 0.28);
      s.quadraticCurveTo(-hw * 1.02, c * 0.80, -hw * 0.48, c);
      s.lineTo(hw * 0.48, c);
      s.quadraticCurveTo(hw * 1.02, c * 0.80, hw * 1.18, c * 0.28);
      s.lineTo(hw * 0.86, 0);
      break;
    case 'paddle':
      // Broad high-drag heavy curved racing paddle with strong flared tip shoulders.
      s.moveTo(-hw * 0.90, 0);
      s.lineTo(-hw * 1.12, c * 0.20);
      s.lineTo(-hw * 1.22, c * 0.56);
      s.lineTo(-hw * 1.16, c * 0.84);
      s.quadraticCurveTo(-hw * 0.98, c * 0.99, -hw * 0.68, c);
      s.lineTo(hw * 0.68, c);
      s.quadraticCurveTo(hw * 0.98, c * 0.99, hw * 1.16, c * 0.84);
      s.lineTo(hw * 1.22, c * 0.56);
      s.lineTo(hw * 1.12, c * 0.20);
      s.lineTo(hw * 0.90, 0);
      break;
    case 'taper':
      // Faceted hexagonal aerospace interceptor scoop with sharp shoulder chine and triple-chamfered nose.
      s.moveTo(-hw * 0.88, 0);
      s.lineTo(-hw * 1.20, c * 0.24);
      s.lineTo(-hw * 1.06, c * 0.56);
      s.lineTo(-hw * 0.60, c * 0.90);
      s.lineTo(-hw * 0.36, c);
      s.lineTo(hw * 0.36, c);
      s.lineTo(hw * 0.60, c * 0.90);
      s.lineTo(hw * 1.06, c * 0.56);
      s.lineTo(hw * 1.20, c * 0.24);
      s.lineTo(hw * 0.88, 0);
      break;
    case 'lance':
      // Elongated high-speed razor scoop with subtle concave mid-waist and sharp spear point.
      s.moveTo(-hw * 0.90, 0);
      s.lineTo(-hw * 1.10, c * 0.16);
      s.lineTo(-hw * 0.84, c * 0.44);
      s.lineTo(-hw * 0.48, c * 0.76);
      s.lineTo(0, c);
      s.lineTo(hw * 0.48, c * 0.76);
      s.lineTo(hw * 0.84, c * 0.44);
      s.lineTo(hw * 1.10, c * 0.16);
      s.lineTo(hw * 0.90, 0);
      break;
    case 'fang':
      // Asymmetric predatory hooked blade (mirrored cleanly in 2D on bankSide = -1; skew amplifies the sweep).
      s.moveTo(mx * -hw * 0.88, 0);
      s.lineTo(mx * -hw * 1.18, c * 0.24);
      s.lineTo(mx * -hw * 1.06, c * 0.58);
      s.lineTo(mx * -hw * 0.38, c * 0.92);
      s.lineTo(mx * hw * 0.26, c);
      s.lineTo(mx * hw * 0.64, c * 0.72);
      s.lineTo(mx * hw * 0.52, c * 0.52);
      s.lineTo(mx * hw * 0.96, c * 0.28);
      s.lineTo(mx * hw * 0.84, 0);
      break;
    case 'aegis':
      // Heavy chamfered armored cowl blast-door with central U-notch relief at the tip.
      s.moveTo(-hw * 0.94, 0);
      s.lineTo(-hw * 1.14, c * 0.18);
      s.lineTo(-hw * 1.12, c * 0.52);
      s.lineTo(-hw * 1.08, c * 0.80);
      s.lineTo(-hw * 0.80, c);
      s.lineTo(-hw * 0.26, c);
      s.lineTo(-hw * 0.16, c * 0.86);
      s.lineTo(hw * 0.16, c * 0.86);
      s.lineTo(hw * 0.26, c);
      s.lineTo(hw * 0.80, c);
      s.lineTo(hw * 1.08, c * 0.80);
      s.lineTo(hw * 1.12, c * 0.52);
      s.lineTo(hw * 1.14, c * 0.18);
      s.lineTo(hw * 0.94, 0);
      break;
    case 'carapace':
      // Smooth arched organic beetle/nautilus shell scoop with soft double-lobed scalloped lip.
      s.moveTo(-hw * 0.84, 0);
      s.quadraticCurveTo(-hw * 1.24, c * 0.36, -hw * 0.84, c * 0.82);
      s.quadraticCurveTo(-hw * 0.44, c * 1.02, 0, c * 0.94);
      s.quadraticCurveTo(hw * 0.44, c * 1.02, hw * 0.84, c * 0.82);
      s.quadraticCurveTo(hw * 1.24, c * 0.36, hw * 0.84, 0);
      break;
    case 'falcon':
      // Stepped gull-wing scoop with notched flanks and clipped tip.
      s.moveTo(-hw * 0.82, 0);
      s.lineTo(-hw * 1.24, c * 0.30);
      s.lineTo(-hw * 0.90, c * 0.44);
      s.lineTo(-hw * 0.98, c * 0.68);
      s.lineTo(-hw * 0.42, c);
      s.lineTo(hw * 0.42, c);
      s.lineTo(hw * 0.98, c * 0.68);
      s.lineTo(hw * 0.90, c * 0.44);
      s.lineTo(hw * 1.24, c * 0.30);
      s.lineTo(hw * 0.82, 0);
      break;
    case 'stealth':
      // Crisp angular flat F-15/F-22 speedbrake door with chevron-cut tip.
      s.moveTo(-hw * 0.98, 0);
      s.lineTo(-hw * 1.02, c * 0.42);
      s.lineTo(-hw * 1.02, c * 0.72);
      s.lineTo(-hw * 0.72, c * 0.92);
      s.lineTo(0, c);
      s.lineTo(hw * 0.72, c * 0.92);
      s.lineTo(hw * 1.02, c * 0.72);
      s.lineTo(hw * 1.02, c * 0.42);
      s.lineTo(hw * 0.98, 0);
      break;
    case 'fork':
      // High-tech notched induction scoop with deep twin-prong split tip.
      s.moveTo(-hw * 0.88, 0);
      s.lineTo(-hw * 1.18, c * 0.28);
      s.lineTo(-hw * 0.86, c * 0.78);
      s.lineTo(-hw * 0.56, c);
      s.lineTo(-hw * 0.28, c);
      s.lineTo(-hw * 0.16, c * 0.68);
      s.lineTo(hw * 0.16, c * 0.68);
      s.lineTo(hw * 0.28, c);
      s.lineTo(hw * 0.56, c);
      s.lineTo(hw * 0.86, c * 0.78);
      s.lineTo(hw * 1.18, c * 0.28);
      s.lineTo(hw * 0.88, 0);
      break;
    case 'trident':
      // Aggressive three-pronged crown scoop (short flanking tusks + long central spire).
      s.moveTo(-hw * 0.88, 0);
      s.lineTo(-hw * 1.22, c * 0.30);
      s.lineTo(-hw * 0.94, c * 0.78);
      s.lineTo(-hw * 0.66, c * 0.78);
      s.lineTo(-hw * 0.52, c * 0.58);
      s.lineTo(-hw * 0.30, c * 0.64);
      s.lineTo(-hw * 0.18, c);
      s.lineTo(hw * 0.18, c);
      s.lineTo(hw * 0.30, c * 0.64);
      s.lineTo(hw * 0.52, c * 0.58);
      s.lineTo(hw * 0.66, c * 0.78);
      s.lineTo(hw * 0.94, c * 0.78);
      s.lineTo(hw * 1.22, c * 0.30);
      s.lineTo(hw * 0.88, 0);
      break;
    case 'scythe':
      // Sweeping asymmetric curved crescent-sickle blade hugging the outer curve.
      s.moveTo(mx * -hw * 0.84, 0);
      s.lineTo(mx * -hw * 1.18, c * 0.26);
      s.quadraticCurveTo(mx * -hw * 0.92, c * 0.68, mx * -hw * 0.08, c);
      s.quadraticCurveTo(mx * hw * 0.28, c * 0.94, mx * hw * 0.42, c * 0.78);
      s.quadraticCurveTo(mx * -hw * 0.06, c * 0.66, mx * hw * 0.36, c * 0.36);
      s.lineTo(mx * hw * 0.88, c * 0.20);
      s.lineTo(mx * hw * 0.76, 0);
      break;
    case 'louvre':
      // Industrial octagonal dive-brake frame designed around pierced cross-slots.
      s.moveTo(-hw * 0.92, 0);
      s.lineTo(-hw * 1.10, c * 0.14);
      s.lineTo(-hw * 1.06, c * 0.82);
      s.lineTo(-hw * 0.72, c);
      s.lineTo(hw * 0.72, c);
      s.lineTo(hw * 1.06, c * 0.82);
      s.lineTo(hw * 1.10, c * 0.14);
      s.lineTo(hw * 0.92, 0);
      break;
  }
  s.closePath();

  // Real cut-through rectangular cooling/dive-brake slots (strictly inside the solid frame).
  const slots = perforate > 0 ? perforate : shape === 'louvre' ? 3 : 0;
  if (slots > 0 && shape !== 'lance' && shape !== 'scythe' && shape !== 'fork' && shape !== 'trident') {
    const vStart = 0.24, vEnd = shape === 'aegis' || shape === 'stealth' || shape === 'louvre' ? 0.74 : 0.64;
    const bandH = (vEnd - vStart) / slots;
    for (let i = 0; i < slots; i++) {
      const v0 = c * (vStart + i * bandH + bandH * 0.24);
      const v1 = c * (vStart + (i + 1) * bandH - bandH * 0.24);
      const midU = (v0 + v1) / (2 * c);
      const sw = hw * (shape === 'taper' || shape === 'falcon' ? (0.56 - midU * 0.28) : 0.62);
      if (sw < 0.04 || v1 - v0 < 0.06) continue;
      const hole = new THREE.Path();
      hole.moveTo(-sw, v0);
      hole.lineTo(sw, v0);
      hole.lineTo(sw, v1);
      hole.lineTo(-sw, v1);
      hole.closePath();
      s.holes.push(hole);
    }
  }
  return s;
}

/** The hinge stays tangent; the rest of the leaf follows an arc, rather than
 * a planar chord through the casing. Flat decks have a shallower pressed arch. */
function camberDrop(lx: number, w: number, camberR: number): number {
  const radius = Math.max(w * 0.72, camberR);
  return radius * (1 - Math.cos(lx / radius));
}

/** Shared local-space warp so scoop plate, trim strips, winglets, underside hardware and ram anchors stay 100% locked together. */
function warpCoords(
  lx: number,
  ly: number,
  lz: number,
  w: number,
  c: number,
  camberR: number,
  tipCurl: number,
  skew: number
): [number, number, number] {
  const u = THREE.MathUtils.clamp(Math.abs(lz) / Math.max(0.15, c), 0, 1);
  const r = Math.max(w * 0.72, camberR);
  const skin = ly * (1 - 0.22 * u) + tipCurl * u * u;
  const x = lx + skew * w * u * u;
  const a = x / r, wrap = 0.52 + 0.48 * THREE.MathUtils.smoothstep(u, 0, 0.19);
  return [x + ((r + skin) * Math.sin(a) - x) * wrap,
    skin - (r + skin) * (1 - Math.cos(a)) * wrap, lz];
}

// ExtrudeGeometry only triangulates the outline. Bisect long transverse edges
// on both adjacent faces, including bevels and the true cut-through vent walls.
function sliceLeaf(g: THREE.ExtrudeGeometry, span: number, m: FlapMeta) {
  const input = g.attributes.position, points: number[] = [];
  const arc = (v: THREE.Vector3) => v.x + m.skew * m.w * Math.min(1, Math.abs(v.z/m.chord))**2;
  function cut(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) {
    const x = arc(a), y = arc(b), z = arc(c);
    const ab = Math.max(Math.abs(x-y),Math.abs(a.x-b.x));
    const bc = Math.max(Math.abs(y-z),Math.abs(b.x-c.x));
    const ca = Math.max(Math.abs(z-x),Math.abs(c.x-a.x));
    const widest = Math.max(ab,bc,ca);
    if (widest <= span) {
      points.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z);
      return;
    }
    if (bc > ab && bc >= ca) [a,b,c] = [b,c,a];
    else if (ca > ab && ca > bc) [a,b,c] = [c,a,b];
    const m = a.clone().lerp(b,0.5);
    cut(a,m,c); cut(m,b,c);
  }
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i=0; i<input.count; i+=3) cut(a.fromBufferAttribute(input,i), b.fromBufferAttribute(input,i+1), c.fromBufferAttribute(input,i+2));
  g.clearGroups(); g.deleteAttribute('uv'); g.deleteAttribute('normal');
  g.setAttribute('position', new THREE.Float32BufferAttribute(points,3));
}

function warpGeo(g: THREE.BufferGeometry, m: FlapMeta, w = m.w, c = m.chord) {
  const pos = g.attributes.position as THREE.BufferAttribute;
  if (!g.attributes.normal) g.computeVertexNormals();
  const normal = g.attributes.normal;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const [nx, ny, nz] = warpCoords(x, y, z, w, c, m.camber, m.tipCurl, m.skew);
    pos.setXYZ(i, nx, ny, nz);
    // Smooth only the two skins. Keep vents, edges and bevels crisp.
    if (Math.abs(normal.getY(i)) > 0.999) {
      const u = Math.min(1, Math.abs(z) / c), side = Math.sign(normal.getY(i));
      const angle = (x + m.skew*w*u*u) / Math.max(w*0.72,m.camber) * (0.52 + 0.48*THREE.MathUtils.smoothstep(u,0,0.19));
      const dz = Math.sign(z)*(0.22*y - 2*m.tipCurl*u) / c;
      const scale = side / Math.sqrt(1+dz*dz);
      normal.setXYZ(i, scale*Math.sin(angle), scale*Math.cos(angle), scale*dz);
    } else {
      const a = x / Math.max(w*0.72,m.camber), vx = normal.getX(i), vy = normal.getY(i);
      normal.setXYZ(i, vx*Math.cos(a)+vy*Math.sin(a), vy*Math.cos(a)-vx*Math.sin(a), normal.getZ(i));
    }
  }
}

/** Builds a single scoop's `hull` geometry in hinge-centered flap-local space (lx = tangent, ly = radial out, lz = dir * axial). */
function buildScoopHullLocal(m: FlapMeta, seg: number): { geo: THREE.BufferGeometry; outThick: number } {
  const { w, chord: c, thick, dir, shape, trim } = m;
  if (m.cut) { const { plan, k } = m.cut; return { geo: forge(seg, () => flapShell(plan.skin, k, m.phi, seg, -2 * plan.skin.rows[0][0])), outThick: thick }; }
  if (m.ring) { const ring = m.ring; return { geo: forge(seg, () => (ring.slats ? firstSlat(ring, seg) : ring.wings ? wingBlade(ring, seg) : ring.fan ? middleScale(ring, seg) : ringFlap(ring, seg))), outThick: thick }; }
  const lite = seg < 20, hi = seg >= 28, ultra = seg >= 40;
  const bevel = ultra ? Math.min(0.014, thick * 0.30) : 0;
  const coreDepth = Math.max(0.018, thick - bevel * 2);
  // Punch real holes on Ultra everywhere, and on Hoch for non-compact pods (zero budget overrun on old pods).
  const perf: 0 | 2 | 3 = ultra ? m.perforate : (hi && !m.compact ? m.perforate : 0);
  const s = makeScoopShape(shape, w, c, lite, perf, m.mirror);
  const ext = new THREE.ExtrudeGeometry(s, {
    depth: coreDepth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: ultra ? 2 : 1,
    curveSegments: ultra ? 6 : hi ? 2 : 1,
  });
  // Map (u, v, d) -> (lx = u, ly = radial out [0..thick], lz = dir * v) with det = +1 (zero winding flip).
  if (dir > 0) {
    ext.rotateX(Math.PI / 2);
    ext.translate(0, coreDepth + bevel, 0);
  } else {
    ext.rotateX(-Math.PI / 2);
    ext.translate(0, bevel, 0);
  }
  sliceLeaf(ext, w * (ultra ? 0.218 : hi ? 0.39 : 0.53), m);
  warpGeo(ext, m);
  projUV(ext);

  const PRI: [number, number, number] = [0, 0, 0];
  const SEC: [number, number, number] = [0, 0, 3];
  const baseMode = m.accent ? SEC : PRI;
  const trimMode = m.accent ? PRI : SEC;
  const pb = new PartBuilder();
  pb.add('hull', ext, undefined, baseMode);

  const segZ = (Math.abs(m.tipCurl) > 0.01 || Math.abs(m.skew) > 0.01) && hi ? (ultra ? 4 : 2) : 1;
  const addBox = (bx: number, by: number, bz: number, bw: number, bh: number, bd: number, mode: [number, number, number], sz = segZ) => {
    const g = new THREE.BoxGeometry(bw, bh, bd, Math.ceil(bw/w*(ultra ? 6 : 3)), 1, sz);
    g.translate(bx, by, bz);
    warpGeo(g, m);
    pb.add('hull', g, undefined, mode);
  };

  // Distinct outer paint trim styles (skip center stripes when pierced by holes or on fork/scythe).
  const isSplitCenter = perf > 0 || shape === 'fork' || shape === 'louvre' || shape === 'scythe';
  if (!lite && trim !== 'none') {
    const ty = thick * 0.88 + 0.005;
    if (trim === 'stripe' && !isSplitCenter) {
      const sLen = c * 0.72;
      addBox(0, ty, dir * (c * 0.12 + sLen * 0.5), w * m.stripe, 0.011, sLen, trimMode);
    } else if (trim === 'twin' || (trim === 'stripe' && isSplitCenter)) {
      const sLen = c * 0.64;
      for (const sx of [-1, 1]) addBox(sx * w * 0.28, ty, dir * (c * 0.12 + sLen * 0.5), w * 0.11, 0.011, sLen, trimMode);
    } else if (trim === 'tip') {
      // Contrasting painted tip.
      const tipLen = c * 0.20;
      const tipW = w * (shape === 'spaten' ? 0.62 : shape === 'paddle' ? 0.86 : 0.42);
      addBox(0, ty, dir * (c * 0.74 + tipLen * 0.5), tipW, 0.012, tipLen, trimMode, 1);
      if (hi && !isSplitCenter) {
        addBox(0, ty, dir * (c * 0.40), w * 0.14, 0.010, c * 0.44, trimMode);
      }
    } else if (trim === 'frame') {
      const fLen = c * 0.62;
      for (const sx of [-1, 1]) addBox(sx * w * 0.36, ty, dir * (c * 0.10 + fLen * 0.5), w * 0.085, 0.012, fLen, trimMode);
      addBox(0, ty, dir * (c * 0.12), w * 0.72, 0.012, c * 0.08, trimMode, 1);
    } else if (trim === 'band') {
      addBox(0, ty, dir * (c * 0.17), w * 0.86, 0.013, c * 0.11, trimMode, 1);
      if (hi && perf === 0) addBox(0, ty, dir * (c * 0.54), w * 0.78, 0.012, c * 0.09, trimMode, 1);
    } else if (trim === 'chevron') {
      for (const sx of [-1, 1]) {
        const g = new THREE.BoxGeometry(w * 0.42, 0.012, c * 0.09, ultra ? 3 : 2);
        g.rotateY(sx * dir * 0.42);
        g.translate(sx * w * 0.16, ty, dir * c * (perf > 0 ? 0.80 : 0.58));
        warpGeo(g, m);
        pb.add('hull', g, undefined, trimMode);
      }
    }
  }

  // Optional upturned aerodynamic side-fence winglets (they give a scoop its depth).
  if (m.winglets && (ultra || (hi && !m.compact))) {
    const fLen = c * 0.58;
    const fH = Math.min(0.095, w * 0.115);
    for (const sx of [-1, 1]) {
      const fg = new THREE.BoxGeometry(0.022, fH, fLen, 1, 1, segZ);
      fg.translate(sx * w * 0.43, thick * 0.65 + fH * 0.42, dir * (c * 0.08 + fLen * 0.5));
      warpGeo(fg, m);
      pb.add('hull', fg, undefined, baseMode);
    }
  }

  // Raised beveled outer cheek ridge strips for extra aerospace relief on Ultra.
  if (ultra && !isSplitCenter && trim !== 'frame') {
    const rLen = c * 0.58;
    for (const sx of [-1, 1]) {
      addBox(sx * w * 0.31, thick * 0.86, dir * (c * 0.10 + rLen * 0.5), w * 0.072, 0.010, rLen, baseMode);
    }
  }

  const built = pb.build().get('hull')!;
  return { geo: built, outThick: thick };
}

/** Resolves a `ScoopMount` into engine-space `pivot` and `FlapMeta`. */
function resolveMount(
  cfg: PodFlapConfig,
  mount: ScoopMount,
  bankSide: -1 | 1,
  hard: HardPoints
): { pivot: THREE.Vector3; meta: FlapMeta } {
  const dir = mount.dir ?? cfg.dir;
  const phi = bankSide * mount.alpha;
  let px: number, py: number, camber: number;
  if (mount.pos) {
    px = bankSide * mount.pos[0];
    py = mount.pos[1];
    camber = mount.camber ?? 0;
  } else {
    const r = mount.r ?? (hard.body.r + 0.04);
    px = Math.sin(phi) * r;
    py = Math.cos(phi) * r;
    camber = mount.camber !== undefined ? mount.camber : r;
  }
  if (mount.dx) px += (phi < 0 !== mount.alpha < 0 ? -1 : 1) * mount.dx; // (flat body: the hinge sits in the middle of its flap)
  const pivot = new THREE.Vector3(px, py, mount.z);
  const meta: FlapMeta = {
    phi,
    dir,
    w: mount.w,
    chord: mount.chord,
    thick: cfg.thick,
    inset: mount.inset ?? 0.14,
    compact: !!mount.compact,
    shape: mount.shape ?? cfg.shape,
    stripe: cfg.stripe,
    trim: mount.trim ?? cfg.trim,
    hwStyle: cfg.hwStyle,
    rams: mount.rams ?? cfg.rams,
    accent: !!mount.accent,
    camber: camber > 0 ? camber : mount.w * 1.64,
    tipCurl: mount.tipCurl ?? 0,
    skew: bankSide * (mount.skew ?? 0),
    perforate: mount.perforate ?? ((mount.shape ?? cfg.shape) === 'louvre' ? 3 : 0),
    winglets: !!mount.winglets,
    mountZ: mount.z,
    mirror: (bankSide < 0) !== ((mount.skew ?? 0) < 0),
    ring: cfg.ring,
    ...(cfg.cell ? { cut: { plan: cfg.cell, k: cfg.cell.flaps[mount.cut ?? 0] }, thick: cfg.cell.flaps[mount.cut ?? 0].th } : {}),
  };
  return { pivot, meta };
}

/** Returns mounts matching a given engine `slot` within its bank. */
function mountsForSlot(cfg: PodFlapConfig, slot: number): ScoopMount[] {
  const hasSlots = cfg.mounts.some(m => m.slot !== undefined);
  return hasSlots ? cfg.mounts.filter(m => (m.slot ?? 0) === slot) : cfg.mounts;
}

const specFlapCache = new Map<string, FlapGeo[]>();

/**
 * Canonical `side = +1` flap array stored on `EngineGeo.flaps` (for `engineKit`, `kitSize`,
 * `heat:` and `Treffermarken:` unit tests). `podAssembly.ts` uses `assembleBankFlaps` directly
 * so both `-1` and `+1` banks get exact mirrored `phi` with `det = +1` normals.
 */
export function buildEngineFlapsForSpec(spec: EngineSpec, hard: HardPoints, seg: number, bankSide: -1 | 1 = 1): FlapGeo[] {
  const key = `${spec.style}|${spec.L}|${spec.R}|${seg}|${bankSide}`;
  const hit = specFlapCache.get(key);
  if (hit) return hit;
  const podId = podIdForSpec(spec);
  const cfg = flapConfigFor(podId);
  const list: FlapGeo[] = [];
  for (const mount of mountsForSlot(cfg, 0)) {
    const { pivot, meta } = resolveMount(cfg, mount, bankSide, hard);
    const { geo, outThick } = buildScoopHullLocal(meta, seg);
    geo.applyMatrix4(M4.trs(0, 0, 0, 0, 0, -meta.phi));
    heatAlong(geo, -spec.L / 2, spec.L, pivot.z);
    geo.userData = { flapMeta: { ...meta, thick: outThick } };
    list.push({ geo, pivot, sign: -meta.dir, phi: meta.phi, dir: meta.dir, gain: mount.flare ?? 0.9 });
  }
  specFlapCache.set(key, list);
  return list;
}

/**
 * Applies `Luftbremse` tuning (tier 1 = larger primary scoops, tier 2 = radial cascade double scoops
 * with an exact 12 mm closed gap along the outward normal `N = (sin phi, cos phi, 0)`).
 * A Segmentring opens wider and gets further panels on its inner flank instead (`innerMoving`): every flap stays flush.
 */
export function tuneAirbrakeFlaps(
  base: FlapGeo[],
  tier: number,
  pb?: PartBuilder
): FlapGeo[] {
  if (tier < 1) return base;
  if ((base[0]?.geo.userData.flapMeta as FlapMeta | undefined)?.cut) return base.map(f => { const geo = f.geo.clone(); geo.userData = { ...f.geo.userData }; return { ...f, geo, gain: (f.gain ?? 0.9) * (1 + 0.055 * tier) }; }); // (it already takes the whole opening: it just opens wider)
  const ring = (base[0]?.geo.userData.flapMeta as FlapMeta | undefined)?.ring;
  if (ring) {
    const wider = (f: FlapGeo) => (f.gain ?? 0.9) * (ring.wings || ring.slats ? 1 + 0.055 * tier : 1.06);
    const own = base.map(f => { const geo = f.geo.clone(); geo.userData = { ...f.geo.userData }; return { ...f, geo, gain: wider(f) }; });
    if (ring.fan || ring.wings || ring.slats) return own; // (the further scales of a fan belong to the mechanics; blades just open wider)
    return [...own, ...innerMoving(ring, tier).map(i => { // the same panel, turned to the mirrored place on the ring
      const f = base[ring.moving.indexOf(i)], phi = f.phi ?? 0, geo = f.geo.clone().applyMatrix4(M4.trs(0, 0, 0, 0, 0, 2 * phi));
      geo.userData = { ...f.geo.userData, flapMeta: { ...(f.geo.userData.flapMeta as FlapMeta), phi: -phi } };
      return { ...f, geo, phi: -phi, pivot: new THREE.Vector3(-f.pivot.x, f.pivot.y, f.pivot.z), gain: wider(f) * (ring.innerGain ?? 1) };
    })];
  }
  const scaleInFrame = (f: FlapGeo, sw: number, st: number, sc: number) => {
    const phi = f.phi ?? 0;
    const g = f.geo.clone();
    g.applyMatrix4(M4.trs(0, 0, 0, 0, 0, phi));
    g.scale(sw, st, sc);
    g.applyMatrix4(M4.trs(0, 0, 0, 0, 0, -phi));
    return g;
  };
  const out: FlapGeo[] = base.map(f => {
    const meta = f.geo.userData.flapMeta as FlapMeta | undefined;
    const geo = scaleInFrame(f, 1.09, 1.0, 1.11);
    geo.userData = meta ? { ...f.geo.userData, flapMeta: { ...meta, w: meta.w * 1.09, chord: meta.chord * 1.11 } } : {};
    return { ...f, geo };
  });
  if (tier >= 2) {
    for (const f of base) {
      const phi = f.phi ?? 0;
      const meta = f.geo.userData.flapMeta as FlapMeta | undefined;
      const th = meta?.thick ?? 0.046;
      const w = meta?.w ?? 0.65;
      const nx = Math.sin(phi), ny = Math.cos(phi);
      // Offset the secondary hinge strictly along the radial normal `N` so the 12 mm closed gap stays exact.
      const pivot = f.pivot.clone().add(new THREE.Vector3(nx * (th + 0.012), ny * (th + 0.012), 0));
      const geo = scaleInFrame(f, 0.78, 0.78, 0.66);
      geo.userData = meta ? { ...f.geo.userData, flapMeta: { ...meta, w: w * 0.78, chord: meta.chord * 0.66, thick: th * 0.78 } } : {};
      out.push({ geo, pivot, sign: f.sign, phi, dir: f.dir ?? (f.sign < 0 ? 1 : -1), gain: (f.gain ?? 0.9) * 1.48 });
      if (pb) {
        const pin = cyl(0.016, 0.016, w * 0.62, 6).rotateZ(Math.PI / 2);
        pb.add('chrome', pin, M4.trs(pivot.x, pivot.y, pivot.z, 0, 0, -phi));
      }
    }
  }
  return out;
}

type HwKind = 0 | 1 | 2 | 3 | 4; // 0 dark, 1 steel, 2 chrome, 3 copper, 4 anodized brass/gold

/** Tags a single flap-local hardware sub-piece for `flapHardwareMaterial()` (exact radial GPU rotation). */
function tagHardwarePiece(
  localGeo: THREE.BufferGeometry,
  hinge: THREE.Vector3,
  phi: number,
  signedGain: number,
  kind: HwKind
): THREE.BufferGeometry {
  const g = localGeo.clone();
  localGeo.dispose();
  for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name);
  g.applyMatrix4(M4.trs(hinge.x, hinge.y, hinge.z, 0, 0, -phi));
  if (!g.attributes.normal) g.computeVertexNormals();
  const pos = g.attributes.position as THREE.BufferAttribute;
  const n = pos.count;
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2));
  const liv = new Float32Array(n * 3);
  const aFlap = new Float32Array(n * 4);
  const aPhi = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    liv[i * 3 + 2] = kind;
    aFlap[i * 4] = hinge.x;
    aFlap[i * 4 + 1] = hinge.y;
    aFlap[i * 4 + 2] = hinge.z;
    aFlap[i * 4 + 3] = signedGain;
    aPhi[i * 2] = phi;
    aPhi[i * 2 + 1] = pos.getY(i);
  }
  g.setAttribute('aLiv', new THREE.Float32BufferAttribute(liv, 3));
  g.setAttribute('aFlap', new THREE.Float32BufferAttribute(aFlap, 4));
  g.setAttribute('aFlapPhi', new THREE.Float32BufferAttribute(aPhi, 2));
  if (!g.index) {
    const idx = new Uint32Array(n);
    for (let i = 0; i < n; i++) idx[i] = i;
    g.setIndex(new THREE.BufferAttribute(idx, 1));
  }
  return g;
}

/** Builds one concentric tube segment of a radial GPU-telescoping hydraulic piston. */
function makeRadialRamTube(
  cowl: THREE.Vector3,
  flapPt: THREE.Vector3,
  hinge: THREE.Vector3,
  phi: number,
  signedGain: number,
  radius: number,
  kind: 0 | 1 | 2 | 3, // 0 = dark barrel, 1 = chrome rod, 2 = copper seal gland, 3 = middle stage of a long ram
  sides: number
): THREE.BufferGeometry {
  const dx = flapPt.x - cowl.x, dy = flapPt.y - cowl.y, dz = flapPt.z - cowl.z;
  const restLen = Math.max(0.08, Math.hypot(dx, dy, dz));
  const axis = new THREE.Vector3(dx / restLen, dy / restLen, dz / restLen);
  // Tangential hinge pin axis `T` is strictly perpendicular to `axis` for all phi and theta (zero singularity).
  const uVec = new THREE.Vector3(Math.cos(phi), -Math.sin(phi), 0);
  const vVec = new THREE.Vector3().crossVectors(axis, uVec).normalize();

  const t0 = kind === 0 ? 0.0 : kind === 1 ? 0.12 : kind === 3 ? 0.3 : 0.56;
  const t1 = kind === 0 ? 0.62 : kind === 1 ? 1.0 : kind === 3 ? 0.81 : 0.64;
  const rad = kind === 0 ? radius : kind === 1 ? radius * 0.54 : kind === 3 ? radius * 0.77 : radius * 1.24;

  const verts = (sides + 1) * 2;
  const pos = new Float32Array(verts * 3);
  const nrm = new Float32Array(verts * 3);
  const uv = new Float32Array(verts * 2);
  const liv = new Float32Array(verts * 3);
  const aCowl = new Float32Array(verts * 4);
  const aFlapPt = new Float32Array(verts * 4);
  const aHinge = new Float32Array(verts * 4);
  const idx: number[] = [];

  for (let row = 0; row < 2; row++) {
    const t = row === 0 ? t0 : t1;
    const along = t * restLen;
    for (let i = 0; i <= sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      const cs = Math.cos(a), sn = Math.sin(a);
      const ru = cs * rad, rv = sn * rad;
      const k = row * (sides + 1) + i;
      const nx = uVec.x * cs + vVec.x * sn;
      const ny = uVec.y * cs + vVec.y * sn;
      const nz = uVec.z * cs + vVec.z * sn;
      const px = cowl.x + axis.x * along + uVec.x * ru + vVec.x * rv;
      const py = cowl.y + axis.y * along + uVec.y * ru + vVec.y * rv;
      const pz = cowl.z + axis.z * along + uVec.z * ru + vVec.z * rv;
      pos[k * 3] = px; pos[k * 3 + 1] = py; pos[k * 3 + 2] = pz;
      nrm[k * 3] = nx; nrm[k * 3 + 1] = ny; nrm[k * 3 + 2] = nz;
      uv[k * 2] = ru; uv[k * 2 + 1] = rv;
      liv[k * 3] = restLen; liv[k * 3 + 1] = kind === 3 ? 2 : kind === 1 ? 1 : 0; liv[k * 3 + 2] = kind;
      aCowl[k * 4] = cowl.x; aCowl[k * 4 + 1] = cowl.y; aCowl[k * 4 + 2] = cowl.z; aCowl[k * 4 + 3] = py;
      aFlapPt[k * 4] = flapPt.x; aFlapPt[k * 4 + 1] = flapPt.y; aFlapPt[k * 4 + 2] = flapPt.z; aFlapPt[k * 4 + 3] = t;
      aHinge[k * 4] = hinge.x; aHinge[k * 4 + 1] = hinge.y; aHinge[k * 4 + 2] = hinge.z; aHinge[k * 4 + 3] = signedGain;
    }
  }
  const aPhi = new Float32Array(verts);
  aPhi.fill(phi);
  for (let i = 0; i < sides; i++) {
    const a = i, b = i + 1, c = sides + 1 + i, d = c + 1;
    idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('aLiv', new THREE.BufferAttribute(liv, 3));
  g.setAttribute('aCowl', new THREE.BufferAttribute(aCowl, 4));
  g.setAttribute('aFlapPt', new THREE.BufferAttribute(aFlapPt, 4));
  g.setAttribute('aHinge', new THREE.BufferAttribute(aHinge, 4));
  g.setAttribute('aFlapPhi', new THREE.BufferAttribute(aPhi, 1));
  g.setIndex(idx);
  return g;
}

/** Computes piston cowl-foot and flap-lug axial offsets (in metres along `dir`), clamped strictly onto the solid cowl. */
export function computeRamOffsets(mountZ: number, dir: 1 | -1, chord: number, hard: HardPoints): { cowlOff: number; flapOff: number } {
  const maxSolid = dir > 0 ? Math.max(0.20, hard.mouth.z - 0.22 - mountZ) : Math.max(0.20, mountZ - (hard.nozzle.z + 0.22));
  const cowlOff = THREE.MathUtils.clamp(chord * 0.20, 0.14, Math.min(chord * 0.36, maxSolid));
  const flapOff = THREE.MathUtils.clamp(Math.max(cowlOff + 0.44, chord * 0.46), cowlOff + 0.32, chord * 0.72);
  return { cowlOff, flapOff };
}

export interface BankFlapEntry {
  /** Bank-space geometry (so Treffermarken and softSkin stay exact). */
  geo: THREE.BufferGeometry;
  /** Bank-space hinge position. */
  hinge: THREE.Vector3;
  sign: number;
  phi: number;
  dir: 1 | -1;
  gain: number;
}

export interface BankFlapBuild {
  perEngine: BankFlapEntry[][];
  /** One merged GPU-hinged multi-material mechanical detail mesh per hero bank (null on rivals). */
  hardware: THREE.BufferGeometry | null;
  /** One merged GPU-telescoping hydraulic piston mesh per hero bank (null on rivals). */
  rams: THREE.BufferGeometry | null;
  /** Per-engine static cowl-side hinge clevis brackets and piston foot mounts. */
  perEngineCowl: Map<MatKey, THREE.BufferGeometry>[];
  /** vertices of each engine inside `hardware` and `rams`, in the order of the engines (podRide.ts) */
  runs: { hardware: number[]; rams: number[] };
}

/**
 * Builds the complete side-aware, engine-slot-aware radial flap assembly for one engine bank
 * (both hero pods and near rivals). Never applies negative-scale mirroring — normals are exact.
 */
export function assembleBankFlaps(
  podId: string,
  engines: { off: THREE.Vector3; spec: EngineSpec; hard: HardPoints }[],
  bankSide: -1 | 1,
  seg: number,
  airbrakeTier: number,
  isOpponent: boolean
): BankFlapBuild {
  const cfg = flapConfigFor(podId);
  const hi = seg >= 28, ultra = seg >= 40;
  const perEngine: BankFlapEntry[][] = [];
  const perEngineCowl: Map<MatKey, THREE.BufferGeometry>[] = [];
  const hwPieces: THREE.BufferGeometry[] = [];
  const ramPieces: THREE.BufferGeometry[] = [];
  const runs: BankFlapBuild['runs'] = { hardware: [], rams: [] };
  const toBank = (hinge: THREE.Vector3, phi: number, lx: number, ly: number, lz: number) => {
    const c = Math.cos(phi), s = Math.sin(phi);
    return new THREE.Vector3(hinge.x + lx * c + ly * s, hinge.y - lx * s + ly * c, hinge.z + lz);
  };

  engines.forEach((eng, slot) => {
    /** hinges, three-stage rams and their feet on the floor of the bay */
    const mechanics = (ring: SegmentRing, hinge: THREE.Vector3, phi: number, signedGain: number, dir: 1 | -1) => forge(seg, () => {
      const h = hingeOf(ring), G = ring.gills, near = G ? G.foot : 0.2, far = G ? G.lug : 0.66, thick = G ? 0.046 : 0.031, fine = seg >= 56, y = (x: number, z: number, under: number) => Math.sqrt(Math.max(0, (skinAt(ring, h.z + z) - under) ** 2 - x * x)) - h.r;
      for (const x of G ? [-G.ram, G.ram] : [-0.17, 0.17]) {
        for (const g of isLean(ring) ? [cyl(0.013, 0.013, 0.15, 6).rotateZ(PI / 2)] : hingeParts(0.15, 0.013, hi ? 3 : 1, fine)) hwPieces.push(tagHardwarePiece(g.translate(x, y(x, -0.01, 0.042), -0.012), hinge, phi, signedGain, 1));
        const foot = Math.sqrt(ring.floor ** 2 - x * x) - h.r + 0.05, from = toBank(hinge, phi, x, foot, dir * near), to = toBank(hinge, phi, x, y(x, dir * far, G ? 0.09 : 0.05), dir * far), n = ultra ? 12 : 7;
        for (const [k, r] of [[0, thick], ...(isLean(ring) ? [] : [[3, thick]]), [1, thick], ...(ultra ? [[2, thick]] : [])] as [0 | 1 | 2 | 3, number][]) ramPieces.push(makeRadialRamTube(from, to, hinge, phi, signedGain, r, k, n));
        const pad = toBank(hinge, phi, x, foot - 0.02, dir * near); cowlPb.add('dark', rbox(0.1, 0.05, 0.12, 0.008), M4.trs(pad.x, pad.y, pad.z, 0, 0, -phi));
        const lug = new THREE.BoxGeometry(0.05, 0.04, 0.09).translate(x, y(x, dir * far, G ? 0.066 : 0.045), dir * far); hwPieces.push(tagHardwarePiece(lug, hinge, phi, signedGain, 0));
      }
      if (G) for (const c of combs(ring)) for (const [g, metal] of c.parts) hwPieces.push(tagHardwarePiece(g, hinge, phi, signedGain * c.share, metal));
    });
    const cowlPb = new PartBuilder();
    if (cfg.cell) { const plan = cfg.cell; forge(seg, () => cellZone(cowlPb, plan, slot, bankSide, seg, eng.spec.L, eng.off)); }
    if (cfg.ring?.fan) { const ring = cfg.ring; forge(seg, () => fanCowl(cowlPb, ring, bankSide * ring.fan!.at[slot], pairsOf(ring, slot, airbrakeTier), seg, eng.spec.L, eng.off)); }
    else if (cfg.ring && !cfg.ring.wings && !cfg.ring.slats) { const ring = cfg.ring, inner = innerMoving(ring, airbrakeTier); forge(seg, () => { for (const i of ring.moving) for (const side of [1, -1]) ringPanel(cowlPb, ring, side * bankSide * i * 2 * PI / ring.n, side > 0 || inner.includes(i), seg, eng.spec.L, eng.off); }); }
    const rawFlaps: FlapGeo[] = [];
    for (const mount of mountsForSlot(cfg, slot)) {
      const { pivot, meta } = resolveMount(cfg, mount, bankSide, eng.hard);
      const { geo, outThick } = buildScoopHullLocal(meta, seg);
      geo.applyMatrix4(M4.trs(0, 0, 0, 0, 0, -meta.phi));
      geo.userData = { flapMeta: { ...meta, thick: outThick } };
      rawFlaps.push({ geo, pivot, sign: -meta.dir, phi: meta.phi, dir: meta.dir, gain: mount.flare ?? 0.9 });
    }
    const tuned = airbrakeTier > 0 ? tuneAirbrakeFlaps(rawFlaps, airbrakeTier) : rawFlaps;
    if (tuned !== rawFlaps) rawFlaps.forEach(f => f.geo.dispose());

    const bankEntries: BankFlapEntry[] = [];
    const primaryCount = mountsForSlot(cfg, slot).length;
    tuned.forEach((f, fi) => {
      const phi = f.phi ?? 0;
      const dir = f.dir ?? (f.sign < 0 ? 1 : -1);
      const gain = f.gain ?? 0.9;
      heatAlong(f.geo, -eng.spec.L / 2, eng.spec.L, f.pivot.z);
      const hinge = new THREE.Vector3(eng.off.x + f.pivot.x, eng.off.y + f.pivot.y, eng.off.z + f.pivot.z);
      f.geo.translate(hinge.x, hinge.y, hinge.z);
      bankEntries.push({ geo: f.geo, hinge, sign: f.sign, phi, dir, gain });

      /** hinge of the scale `k` steps beside the middle one */
      const beside = (ring: SegmentRing, k: number) => { const a = phi + k * ring.fan!.step, r = hingeOf(ring).r; return { a, at: new THREE.Vector3(eng.off.x + Math.sin(a) * r, eng.off.y + Math.cos(a) * r, hinge.z) }; };
      if (isOpponent) {
        if (cfg.ring?.fan) for (const c of rivalScales(cfg.ring, pairsOf(cfg.ring, slot, airbrakeTier), airbrakeTier, seg)) {
          const { a, at } = beside(cfg.ring, c.k); heatAlong(c.geo, -eng.spec.L / 2, eng.spec.L, f.pivot.z); c.geo.applyMatrix4(M4.trs(at.x, at.y, at.z, 0, 0, -a)); bankEntries.push({ geo: c.geo, hinge: at, sign: f.sign, phi: a, dir, gain: gain * c.share });
        }
        if (cfg.ring?.slats) for (const c of rivalSlats(cfg.ring, seg)) {
          const at = slatHinge(cfg.ring, c.i, phi, eng.off); heatAlong(c.geo, -eng.spec.L / 2, eng.spec.L, at.z - eng.off.z); c.geo.applyMatrix4(M4.trs(at.x, at.y, at.z, 0, 0, -phi)); bankEntries.push({ geo: c.geo, hinge: at, sign: f.sign, phi, dir, gain: gain * c.share });
        }
        if (cfg.ring?.gills) for (const c of rivalCombs(cfg.ring, seg)) { // (painted slats in the hull, each on its own hinge there)
          heatAlong(c.geo, -eng.spec.L / 2, eng.spec.L, f.pivot.z); c.geo.applyMatrix4(M4.trs(hinge.x, hinge.y, hinge.z, 0, 0, -phi)); bankEntries.push({ geo: c.geo, hinge, sign: f.sign, phi, dir, gain: gain * c.share });
        }
        return;
      }
      if (fi >= primaryCount && !cfg.ring) {
        const meta2 = f.geo.userData.flapMeta as FlapMeta | undefined;
        const pin2 = cyl(0.015, 0.015, (meta2?.w ?? 0.5) * 0.78, 6).rotateZ(Math.PI / 2);
        cowlPb.add('chrome', pin2, M4.trs(hinge.x, hinge.y, hinge.z, 0, 0, -phi));
        return;
      }
      const meta = f.geo.userData.flapMeta as FlapMeta | undefined;
      if (!meta) return;
      const { w, chord, inset, compact, hwStyle, shape, mountZ } = meta;
      const signedGain = f.sign * gain;
      if (meta.cut) { // hinge line, rams with their feet on the core, lugs, fasteners
        const { plan: { skin: C, core }, k } = meta.cut, h = flapHinge(C, k), off = k.x ? k.x[0] * (phi < 0 !== k.at < 0 ? -1 : 1) : 0, y = (x: number, z: number, under: number) => { if (k.x) { const q = C.phiOf(off + x * Math.cos(phi), h.z + z, Math.cos(phi) < 0); return C.r(q, h.z + z) * Math.abs(Math.cos(q)) - under - h.r; } const a = phi + Math.asin(THREE.MathUtils.clamp(x / h.r, -0.9, 0.9)), r = C.r(a, h.z + z) - under; return r * Math.cos(a - phi) - h.r; }, bar = k.bar ?? 0.032, fine = seg >= 56;
        forge(seg, () => {
          const knuckles = seg < 28 ? 1 : Math.max(2, Math.round(w / 0.34)), reach = w * 0.4;
          for (let i = 0; i < knuckles; i++) { const x = knuckles < 2 ? 0 : -reach + 2 * reach * i / (knuckles - 1); for (const g of ultra ? hingeParts(0.17, 0.017, 3, fine) : [cyl(0.016, 0.016, 0.17, 6).rotateZ(PI / 2)]) hwPieces.push(tagHardwarePiece(g.translate(x, y(x, 0, 0.034), 0), hinge, phi, signedGain, 1)); }
          for (const x of seg < 28 ? k.rams.slice(0, 1) : k.rams) {
            const foot = (k.x ? core : Math.sqrt(Math.max(0.01, core ** 2 - x * x))) - h.r + 0.045, from = toBank(hinge, phi, x, foot, dir * k.foot), to = toBank(hinge, phi, x, y(x, dir * k.lug, k.th + 0.045), dir * k.lug), n = ultra ? 14 : 7;
            for (const kind of (ultra ? [0, 3, 1, 2] : [0, 1]) as (0 | 1 | 2 | 3)[]) ramPieces.push(makeRadialRamTube(from, to, hinge, phi, signedGain, bar, kind, n));
            const pad = toBank(hinge, phi, x, foot - 0.03, dir * k.foot); cowlPb.add('dark', rbox(bar * 3.6, 0.06, bar * 4.4, 0.01), M4.trs(pad.x, pad.y, pad.z, 0, 0, -phi)); if (ultra) for (const s of [-1, 1]) cowlPb.add('steel', rbox(bar * 0.5, bar * 2.6, bar * 2.4, 0.006), M4.trs(pad.x, pad.y, pad.z, 0, 0, -phi).multiply(M4.t(s * bar * 1.35, 0.035, 0)));
            hwPieces.push(tagHardwarePiece(rbox(bar * 3.4, 0.022, bar * 4.6, 0.006).translate(x, y(x, dir * k.lug, k.th + 0.008), dir * k.lug), hinge, phi, signedGain, 0)); for (const s of [-1, 1]) hwPieces.push(tagHardwarePiece(rbox(bar * 0.5, bar * 2.2, bar * 2.4, 0.005).translate(x + s * bar * 1.25, y(x, dir * k.lug, k.th + 0.04), dir * k.lug), hinge, phi, signedGain, 1));
          }
          if (ultra) { // fasteners along the border, copper coolers inside a shutter
            const back = new THREE.Matrix4().makeRotationZ(phi).multiply(M4.t(eng.off.x - hinge.x, eng.off.y - hinge.y, eng.off.z - hinge.z));
            hwPieces.push(tagHardwarePiece(studs(border(C, { ...k, ...(phi < 0 !== k.at < 0 ? mirrored(k) : {}), at: phi }, k.th > 0.05 ? 0.2 : 0.15, 0.045).map(m => m.premultiply(back)), k.th > 0.05 ? 0.018 : 0.0095, fine ? 8 : 6), hinge, phi, signedGain, 1));
            if (k.inside === 'rohr') for (const z of [0.3, 0.55, 0.8]) hwPieces.push(tagHardwarePiece(sweep(Array.from({ length: 13 }, (_, i) => { const x = (i / 6 - 1) * w * 0.36; return new THREE.Vector3(x, y(x, dir * chord * z, k.th + 0.012), dir * chord * z); }), 0.015, 7), hinge, phi, signedGain, 3));
          }
        });
        return;
      }
      if (meta.ring?.slats) { // a ram under the first slat, the others hang on their own pins
        const ring = meta.ring, h = hingeOf(ring), r = skinAt(ring, ring.z1) - h.r, from = toBank(hinge, phi, 0, ring.floor + 0.1 - h.r, dir * 0.02), to = toBank(hinge, phi, 0, r - 0.044, dir * 0.17);
        for (const [k, q] of [[0, 0.02], [1, 0.02], ...(ultra ? [[2, 0.02]] : [])] as [0 | 1 | 2, number][]) ramPieces.push(makeRadialRamTube(from, to, hinge, phi, signedGain, q, k, ultra ? 10 : 6));
        forge(seg, () => { hwPieces.push(tagHardwarePiece(slatPin(ring), hinge, phi, signedGain, 2)); for (const c of bareSlats(ring)) { const at = slatHinge(ring, c.i, phi, eng.off), g = signedGain * c.share; for (const [geo2, metal] of c.parts) hwPieces.push(tagHardwarePiece(geo2, at, phi, g, metal)); if (ultra) hwPieces.push(tagHardwarePiece(slatPin(ring), at, phi, g, 2)); } });
        return;
      }
      if (meta.ring?.wings) { // one slim ram and the pin
        const ring = meta.ring, h = hingeOf(ring), z = 0.6, from = toBank(hinge, phi, 0, skinAt(ring, h.z - 0.24) - h.r - 0.05, dir * 0.24), to = toBank(hinge, phi, 0, skinAt(ring, h.z - z) - h.r - 0.034, dir * z);
        for (const [k, r] of [[0, 0.021], [1, 0.021], ...(ultra ? [[2, 0.021]] : [])] as [0 | 1 | 2, number][]) ramPieces.push(makeRadialRamTube(from, to, hinge, phi, signedGain, r, k, ultra ? 10 : 6));
        hwPieces.push(tagHardwarePiece(wingPin(ring), hinge, phi, signedGain, 1)); return;
      }
      if (meta.ring?.fan) { // the scales beside the painted one, and a ram under each that opens far
        const ring = meta.ring, h = hingeOf(ring), under = skinAt(ring, ring.z1) - h.r; forge(seg, () => {
          const ram = (at: THREE.Vector3, a: number, g: number, r: number) => {
            const from = toBank(at, a, 0, ring.floor + 0.03 - h.r, dir * 0.2), to = toBank(at, a, 0, under - 0.045, dir * 0.6); for (const [k, q] of [[0, r], [1, r], ...(ultra ? [[2, r]] : [])] as [0 | 1 | 2, number][]) ramPieces.push(makeRadialRamTube(from, to, at, a, g, q, k, ultra ? 10 : 6));
          };
          ram(hinge, phi, signedGain, 0.027); hwPieces.push(tagHardwarePiece(scalePin(ring), hinge, phi, signedGain, 1));
          for (const c of sideScales(ring, pairsOf(ring, slot, airbrakeTier), airbrakeTier)) { const { a, at } = beside(ring, c.k), g = signedGain * c.share; for (const [geo2, metal] of c.parts) hwPieces.push(tagHardwarePiece(geo2, at, a, g, metal)); if (ultra) { hwPieces.push(tagHardwarePiece(scalePin(ring), at, a, g, 1)); if (Math.abs(c.k) === 1) ram(at, a, g, 0.02); } }
        });
        return;
      }
      if (meta.ring) { mechanics(meta.ring, hinge, phi, signedGain, dir); return; }
      const { cowlOff, flapOff } = computeRamOffsets(mountZ, dir, chord, eng.hard);
      const perfActive = ultra ? meta.perforate : (hi && !compact ? meta.perforate : 0);
      const openCenter = perfActive > 0 || shape === 'fork' || shape === 'louvre';
      const hwSegZ = (Math.abs(meta.tipCurl) > 0.01 || Math.abs(meta.skew) > 0.01) && ultra ? 3 : 1;

      const pushHwBox = (lx: number, ly: number, lz: number, bw: number, bh: number, bd: number, kind: HwKind, sz = 1, rx = 0, ry = 0) => {
        const g = new THREE.BoxGeometry(bw, bh, bd, Math.ceil(bw/w*(ultra ? 6 : 3)), 1, sz);
        if (rx) g.rotateX(rx);
        if (ry) g.rotateY(ry);
        g.translate(lx, ly, lz);
        warpGeo(g, meta);
        hwPieces.push(tagHardwarePiece(g, hinge, phi, signedGain, kind));
      };

      // ---- 1. GPU-hinged multi-material mechanical scoop hardware (6 distinct `HwStyle`s!) ----
      // Full-width chrome/steel root hinge pin (heavier tube on `heavy` & `joch`).
      const pinR = hwStyle === 'heavy' ? 0.036 : hwStyle === 'joch' ? 0.032 : hwStyle === 'sleek' ? 0.022 : 0.028;
      const pin = cyl(pinR, pinR, w * 0.90, ultra ? 8 : 5).rotateZ(Math.PI / 2);
      pin.translate(0, 0.016, 0);
      hwPieces.push(tagHardwarePiece(pin, hinge, phi, signedGain, hwStyle === 'organic' ? 4 : 2));

      // Hinge clevis knuckles straddling the root pin.
      const knKind: HwKind = hwStyle === 'heavy' ? 0 : hwStyle === 'organic' ? 3 : 1;
      for (const sx of [-1, 1]) {
        pushHwBox(sx * w * 0.30, 0.014, dir * 0.03, 0.056, 0.068, 0.11, knKind);
      }

      const ribLen = chord * (shape === 'fork' ? 0.56 : shape === 'trident' ? 0.54 : 0.70);
      const ribZ = dir * (chord * 0.08 + ribLen * 0.5);
      // Recessed dark underside pocket (omitted when the scoop has real cut-through holes so daylight shines right through!).
      if (!openCenter) {
        pushHwBox(0, -0.008, dir * (chord * 0.10 + ribLen * 0.48), w * 0.58, 0.018, ribLen * 0.94, 0, hwSegZ);
      }

      if (hwStyle === 'joch') {
        // Bold brushed-steel side-flange stiffening rails + warm anodized brass/gold cross-yoke.
        const offs = compact && !ultra ? [0] : [-0.28 * w, 0.28 * w];
        for (const rx of offs) pushHwBox(rx, -0.024, ribZ, 0.044, 0.056, ribLen, 1, hwSegZ);
        if (hi) pushHwBox(0, -0.026, dir * flapOff, w * 0.64, 0.036, 0.072, 4);
        if (ultra && !openCenter) {
          pushHwBox(0, -0.020, dir * chord * 0.28, w * 0.56, 0.024, 0.058, 3);
          pushHwBox(0, -0.020, dir * chord * 0.68, w * 0.42, 0.022, 0.054, 4);
        }
      } else if (hwStyle === 'heavy') {
        // Brutalist thick dark/steel box-truss + triple ribs on Ultra + chunky brass tie-rod.
        const offs = compact && !ultra ? [-0.24 * w, 0.24 * w] : ultra ? [-0.30 * w, 0, 0.30 * w] : [-0.26 * w, 0.26 * w];
        for (const rx of offs) pushHwBox(rx, -0.032, ribZ, 0.052, 0.068, ribLen, 0, hwSegZ);
        if (hi) pushHwBox(0, -0.034, dir * flapOff, w * 0.72, 0.042, 0.088, 4);
        if (ultra) {
          pushHwBox(0, 0.018, dir * 0.03, 0.072, 0.078, 0.13, 1); // center 3rd hinge knuckle
          pushHwBox(0, -0.028, dir * chord * 0.22, w * 0.68, 0.034, 0.074, 1);
        }
      } else if (hwStyle === 'truss') {
        // Skeletonized open lattice: twin chrome side-bars + diagonal cross-straps on Ultra.
        const offs = compact && !ultra ? [0] : [-0.24 * w, 0.24 * w];
        for (const rx of offs) pushHwBox(rx, -0.022, ribZ, 0.030, 0.042, ribLen, 2, hwSegZ);
        if (hi) pushHwBox(0, -0.024, dir * flapOff, w * 0.54, 0.028, 0.058, 3);
        if (ultra && !openCenter) {
          for (const sgn of [-1, 1]) pushHwBox(0, -0.020, dir * chord * 0.34, w * 0.52, 0.018, 0.032, 1, 1, 0, sgn * 0.48);
        }
      } else if (hwStyle === 'sleek') {
        // Flush low-drag aerodynamic single spine + crisp chrome leading-edge seal bar.
        pushHwBox(0, -0.018, ribZ, Math.max(0.038, w * 0.12), 0.036, ribLen, 1, hwSegZ);
        if (hi) pushHwBox(0, -0.020, dir * flapOff, w * 0.46, 0.024, 0.052, 2);
      } else if (hwStyle === 'organic') {
        // Curved copper central spine + nested anodized brass rib arches.
        pushHwBox(0, -0.022, ribZ, Math.max(0.042, w * 0.14), 0.046, ribLen, 3, hwSegZ);
        if (hi) {
          pushHwBox(0, -0.024, dir * flapOff, w * 0.58, 0.032, 0.068, 4);
          if (ultra) pushHwBox(0, -0.020, dir * chord * 0.68, w * 0.42, 0.026, 0.058, 3);
        }
      } else {
        // Default `ribbed`: twin steel ribs + copper tie-bar + 3 recessed Ultra louvers.
        const offs = compact && !ultra ? [0] : [-0.26 * w, 0.26 * w];
        for (const rx of offs) pushHwBox(rx, -0.022, ribZ, 0.038, 0.048, ribLen, 1, hwSegZ);
        if (hi) pushHwBox(0, -0.024, dir * flapOff, w * 0.58, 0.030, 0.062, 3);
        if (ultra && !compact && !openCenter) {
          for (let li = 0; li < 3; li++) {
            pushHwBox(0, -0.018, dir * chord * (0.24 + li * 0.14), w * 0.48, 0.018, 0.048, 0, 1, dir * 0.35);
          }
        }
      }

      // ---- 2. GPU-telescoping single/twin/triple hydraulic pistons (anchored strictly on solid cowl!) ----
      const wantRams = meta.rams;
      const ramXs =
        wantRams === 'single' ? [0]
          : wantRams === 'triple' ? (ultra ? [-0.30 * w, 0, 0.30 * w] : compact ? [0] : [-0.25 * w, 0.25 * w])
            : ((hi && !compact) || ultra ? [-0.26 * w, 0.26 * w] : [0]);
      const rRam = THREE.MathUtils.clamp((0.017 + 0.008 * eng.spec.R) * (ramXs.length === 1 ? 1.18 : 1.0), 0.018, 0.030);
      const ramSides = ultra ? 7 : 5;
      for (const rx of ramXs) {
        const [wx, wy, wz] = warpCoords(rx, -0.022, dir * flapOff, w, chord, meta.camber, meta.tipCurl, meta.skew);
        const cowlDrop = camberDrop(rx, w, meta.camber) * 0.45;
        const cowlPt = toBank(hinge, phi, rx, -inset - cowlDrop * 0.5, dir * cowlOff);
        const flapPt = toBank(hinge, phi, wx, wy, wz);
        ramPieces.push(makeRadialRamTube(cowlPt, flapPt, hinge, phi, signedGain, rRam, 0, ramSides));
        ramPieces.push(makeRadialRamTube(cowlPt, flapPt, hinge, phi, signedGain, rRam, 1, ramSides));
        if (ultra) ramPieces.push(makeRadialRamTube(cowlPt, flapPt, hinge, phi, signedGain, rRam, 2, ramSides));
      }

      // ---- 3. Static cowl-side hinge clevis brackets & actuator foot mounts (bolted to engine) ----
      if (ultra || (hi && !compact)) {
        for (const sx of [-1, 1]) {
          const foot = toBank(hinge, phi, sx * w * 0.38, -0.024, -dir * 0.02);
          cowlPb.add('dark', new THREE.BoxGeometry(0.068, 0.078, 0.14), M4.trs(foot.x, foot.y, foot.z, 0, 0, -phi));
        }
        const pad = toBank(hinge, phi, 0, -inset, dir * cowlOff);
        cowlPb.add('dark', new THREE.BoxGeometry(w * 0.62, 0.056, 0.11), M4.trs(pad.x, pad.y, pad.z, 0, 0, -phi));
      }
    });
    perEngine.push(bankEntries);
    perEngineCowl.push(cowlPb.build());
    for (const [list, to] of [[hwPieces, runs.hardware], [ramPieces, runs.rams]] as const) to.push(list.reduce((n, g) => n + g.attributes.position.count, 0) - to.reduce((n, v) => n + v, 0));
  });

  const finish = (list: THREE.BufferGeometry[], pad: number) => {
    if (!list.length) return null;
    const mg = mergeGeometries(list, false)!;
    list.forEach(g => g.dispose());
    mg.computeBoundingSphere();
    mg.boundingSphere!.radius += pad;
    return mg;
  };

  return {
    perEngine,
    hardware: finish(hwPieces, 2.1),
    rams: finish(ramPieces, 1.4),
    perEngineCowl,
    runs,
  };
}
