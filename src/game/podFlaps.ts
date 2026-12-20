// Completely redesigned radial GEMINI MK-IV-inspired airbrake / steering scoop flaps,
// GPU-hinged multi-material mechanical hardware (dark cavity, steel stiffening ribs,
// chrome hinge pins, copper bars, louvers) and GPU-telescoping twin hydraulic rams.
// Individual configuration for all 25 podracers.
// Material-free (no three/webgpu, TSL or DOM imports — bundled in node CI).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { M4, PartBuilder, cyl, heatAlong, projUV, type MatKey } from './podKit';
import type { EngineSpec, FlapGeo, HardPoints } from './podParts';

export type ScoopShape = 'gemini' | 'taper' | 'lance' | 'aegis' | 'carapace' | 'falcon' | 'stealth' | 'fork';

export interface ScoopMount {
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
  /** Optional per-scoop opening direction override (+1 forward / -1 aft). */
  dir?: 1 | -1;
  /** Per-scoop flare gain multiplier (0.72..1.02). */
  flare?: number;
  /** True = center/hero scoop painted in secondary accent armor (with primary racing stripe). */
  accent?: boolean;
  /** Barrel wrap camber radius (m); 0 = flat plate. Default derived from `r`. */
  camber?: number;
  /** Hydraulic piston cowl-foot inward recess depth (m). */
  inset?: number;
  /** Skip twin pistons below Ultra to keep multi-engine pods sleek. */
  compact?: boolean;
}

export interface PodFlapConfig {
  shape: ScoopShape;
  dir: 1 | -1;
  thick: number;
  stripe: number;
  /** Subtle asymmetric hinge-to-tip styling note for deterministic uniqueness across all 25 racers. */
  mounts: ScoopMount[];
}

export interface FlapMeta {
  phi: number;
  dir: 1 | -1;
  w: number;
  chord: number;
  thick: number;
  inset: number;
  compact: boolean;
  shape: ScoopShape;
  stripe: number;
  accent: boolean;
  camber: number;
}

const PI = Math.PI;
const D = (deg: number) => (deg * PI) / 180;

/**
 * Helper for a classic GEMINI MK-IV radial 3-scoop outer-arc crown (upper, center-accent, lower)
 * that leaves the inner Energy Binder quadrant (alpha = -90°) completely unobstructed.
 */
function crown3(
  anglesDeg: [number, number, number],
  r: number,
  z: number,
  w: [number, number, number],
  chord: [number, number, number],
  opts?: { flare?: [number, number, number]; dir?: 1 | -1; slot?: number; inset?: number; camber?: number; zOff?: [number, number, number]; rOff?: [number, number, number] }
): ScoopMount[] {
  const fl = opts?.flare ?? [0.84, 0.96, 0.80];
  const zo = opts?.zOff ?? [0, 0, 0];
  const ro = opts?.rOff ?? [0, 0, 0];
  return [0, 1, 2].map(i => ({
    slot: opts?.slot,
    alpha: D(anglesDeg[i]),
    r: r + ro[i],
    z: z + zo[i],
    w: w[i],
    chord: chord[i],
    dir: opts?.dir,
    flare: fl[i],
    accent: i === 1,
    inset: opts?.inset,
    camber: opts?.camber,
  }));
}

/**
 * Individual radial scoop flap configurations for ALL 25 podracers.
 * Every mount is measured against each engine's actual cowl radius, hardpoints, binder coupler,
 * cable pylon, engineExtras, wide/low tolerances and tunnel-vault clearance.
 */
export const POD_FLAPS: Record<string, PodFlapConfig> = {
  // 1. VORTEX-09 — flagship twin-compressor, classic GEMINI MK-IV 3-scoop forward intake crown.
  vortex: {
    shape: 'gemini', dir: 1, thick: 0.048, stripe: 0.25,
    mounts: crown3([38, 90, 134], 1.385, 0.36, [0.78, 0.86, 0.72], [2.18, 2.34, 1.98], {
      flare: [0.86, 0.98, 0.78], inset: 0.17, rOff: [0, 0.015, -0.01],
    }),
  },
  // 2. GPT-01 — cryofan, broad forward 3-scoop crown over the 8-plate fairing.
  gpt01: {
    shape: 'gemini', dir: 1, thick: 0.046, stripe: 0.23,
    mounts: crown3([34, 86, 130], 1.295, 0.44, [0.76, 0.84, 0.70], [2.08, 2.24, 1.92], {
      flare: [0.85, 0.96, 0.78], inset: 0.17,
    }),
  },
  // 3. CODEX-01 — compressor, faceted beveled 3-scoop forward crown framing the intake lip (clears runner at 127°).
  codex: {
    shape: 'taper', dir: 1, thick: 0.046, stripe: 0.24,
    mounts: crown3([50, 92, 152], 1.285, 0.96, [0.68, 0.78, 0.64], [1.96, 2.14, 1.84], {
      flare: [0.84, 0.95, 0.76], inset: 0.16, zOff: [-0.04, 0, -0.06],
    }),
  },
  // 4. Aurora XR-7 — long Anakin-style twin turbine, upper/outer-biased crown clearing driveTrain (25°), vent (43°) and wing plate (y = -0.32).
  aurora: {
    shape: 'gemini', dir: 1, thick: 0.048, stripe: 0.24,
    mounts: crown3([46, 80, 142], 1.195, 1.92, [0.66, 0.76, 0.66], [2.42, 2.58, 2.18], {
      flare: [0.88, 0.98, 0.74], inset: 0.16, zOff: [-0.10, 0, -0.14],
    }),
  },
  // 5. Kestrel VX-9 — sunburst, 3 aft-swept interceptor petals hinging behind the split front strakes.
  kestrel: {
    shape: 'taper', dir: -1, thick: 0.046, stripe: 0.22,
    mounts: crown3([54, 92, 134], 1.205, 0.86, [0.68, 0.78, 0.64], [1.98, 2.14, 1.82], {
      flare: [0.86, 0.96, 0.78], inset: 0.16,
    }),
  },
  // 6. Beerak Fireflare — extra-long cooling turbine, elongated twin-ribbed lance forward scoops (clears dorsal loop & vent at 43°).
  aldo: {
    shape: 'lance', dir: 1, thick: 0.044, stripe: 0.22,
    mounts: crown3([54, 92, 134], 1.055, 1.66, [0.62, 0.70, 0.58], [2.58, 2.78, 2.34], {
      flare: [0.84, 0.95, 0.76], inset: 0.15,
    }).map(m => ({ ...m, compact: true })),
  },
  // 7. Vrak Splitter-X — massive Split-X heavy barrel, 3 aft-swept notched armored blast-doors behind the 4 intake petals.
  brute: {
    shape: 'aegis', dir: -1, thick: 0.054, stripe: 0.28,
    mounts: crown3([58, 96, 136], 1.565, 1.72, [0.86, 0.94, 0.80], [2.30, 2.46, 2.12], {
      flare: [0.82, 0.94, 0.76], inset: 0.19, zOff: [-0.10, 0, -0.12],
    }),
  },
  // 8. Mandrel Ram — brutal heavy barrel, 3 chamfered forward armored scoops behind the ram hoop.
  odo: {
    shape: 'aegis', dir: 1, thick: 0.052, stripe: 0.27,
    mounts: crown3([54, 92, 134], 1.345, 0.98, [0.80, 0.88, 0.72], [2.16, 2.30, 1.96], {
      flare: [0.82, 0.92, 0.75], inset: 0.18,
    }),
  },
  // 9. Teemo Pagali — 4-engine tandem (slot 0 = rear-lower at y=-0.4, slot 1 = front-upper at y=1.45).
  teemo: {
    shape: 'aegis', dir: 1, thick: 0.050, stripe: 0.26,
    mounts: [
      // Rear-lower engine: 2 upper-outer armored blast scoops clearing driveTrain (25°), vent (43°) & outer skirt.
      { slot: 0, alpha: D(56), r: 1.295, z: 0.52, w: 0.74, chord: 1.74, flare: 0.84, accent: false, inset: 0.17, compact: true },
      { slot: 0, alpha: D(88), r: 1.295, z: 0.58, w: 0.78, chord: 1.84, flare: 0.94, accent: true,  inset: 0.17, compact: true },
      // Front-upper engine: 2 wide staggered outer crown scoops (keeps vault clearance tight on Magma!).
      { slot: 1, alpha: D(60), r: 1.295, z: 0.56, w: 0.76, chord: 1.82, flare: 0.92, accent: true,  inset: 0.17, compact: true },
      { slot: 1, alpha: D(112), r: 1.295, z: 0.50, w: 0.72, chord: 1.74, flare: 0.84, accent: false, inset: 0.17, compact: true },
    ],
  },
  // 10. Khepra S6 — overlapping armored beetle scutes, 3 arched scalloped aft-swept carapace scoops (clears lower hooked runner).
  khepra: {
    shape: 'carapace', dir: -1, thick: 0.052, stripe: 0.26,
    mounts: crown3([52, 88, 120], 1.505, 0.96, [0.78, 0.86, 0.70], [1.94, 2.10, 1.76], {
      flare: [0.84, 0.96, 0.78], inset: 0.19, rOff: [-0.01, 0.02, 0.01],
    }),
  },
  // 11. Mavik Hollo — razor-slim needle interceptor, 3 sleek forward lance scoops.
  mavik: {
    shape: 'lance', dir: 1, thick: 0.036, stripe: 0.21,
    mounts: crown3([56, 92, 134], 0.625, 1.48, [0.40, 0.45, 0.37], [2.24, 2.40, 2.04], {
      flare: [0.88, 0.98, 0.80], inset: 0.12,
    }),
  },
  // 12. Elana Mak — bird-wing needle racer, 3 aft-swept slender falcon scoops (distinct from Mavik's forward scoops).
  elana: {
    shape: 'falcon', dir: -1, thick: 0.040, stripe: 0.22,
    mounts: crown3([54, 90, 134], 0.785, 2.74, [0.50, 0.56, 0.45], [2.38, 2.54, 2.18], {
      flare: [0.88, 0.98, 0.80], inset: 0.13, zOff: [-0.14, 0, -0.16],
    }),
  },
  // 13. Rattis Tyr — wasp blade engine, 3 forward scoops cleanly bracketing driveTrain (25°/43°) and horizontal blade wing (90°).
  rattis: {
    shape: 'falcon', dir: 1, thick: 0.042, stripe: 0.23,
    mounts: [
      { alpha: D(58),  r: 0.875, z: 0.82, w: 0.58, chord: 2.04, flare: 0.96, accent: true,  inset: 0.14 },
      { alpha: D(124), r: 0.875, z: 0.82, w: 0.56, chord: 1.94, flare: 0.86, accent: false, inset: 0.14 },
      { alpha: D(154), r: 0.865, z: 0.76, w: 0.50, chord: 1.82, flare: 0.80, accent: false, inset: 0.14 },
    ],
  },
  // 14. Tarn Cyclone — open propfan inside front guard hoop, 3 aft-swept compact beveled scoops behind the hoop.
  cyclone: {
    shape: 'taper', dir: -1, thick: 0.046, stripe: 0.24,
    mounts: crown3([56, 92, 132], 1.275, 0.48, [0.74, 0.82, 0.66], [1.72, 1.86, 1.60], {
      flare: [0.86, 0.96, 0.78], inset: 0.16,
    }),
  },
  // 15. Lyss Halo-9 — slim core inside giant 1.7 m ring wing, 3 arc-curved ring-hugging aft spoiler scoops.
  halo: {
    shape: 'carapace', dir: -1, thick: 0.042, stripe: 0.24,
    mounts: crown3([48, 90, 128], 1.715, 0.96, [0.88, 0.96, 0.78], [1.58, 1.72, 1.48], {
      flare: [0.86, 0.98, 0.78], inset: 0.11, camber: 1.74,
    }),
  },
  // 16. Dorn Manta — flat stealth slab (W=1.50, R=0.50), 3 wide flat F-15/B-2 split-deck dorsal speedbrake doors!
  manta: {
    shape: 'stealth', dir: -1, thick: 0.044, stripe: 0.24,
    mounts: [
      { alpha: D(0), pos: [ 1.04, 0.525], z: 2.38, w: 0.72, chord: 1.96, flare: 0.96, accent: true,  camber: 0, inset: 0.12 },
      { alpha: D(0), pos: [ 0.00, 0.565], z: 2.08, w: 0.58, chord: 1.84, dir: 1, flare: 0.88, accent: false, camber: 0, inset: 0.12 },
      { alpha: D(0), pos: [-1.02, 0.525], z: 2.28, w: 0.68, chord: 1.88, flare: 0.86, accent: false, camber: 0, inset: 0.12 },
    ],
  },
  // 17. Quill Voltspire — open truss cage, 3 notched twin-prong induction scoops hinged on the front solid collar, sweeping aft over the cage.
  volt: {
    shape: 'fork', dir: -1, thick: 0.044, stripe: 0.23,
    mounts: crown3([42, 90, 132], 1.005, 3.08, [0.64, 0.72, 0.58], [2.12, 2.28, 1.94], {
      flare: [0.86, 0.96, 0.78], inset: 0.14,
    }),
  },
  // 18. Vanta Rift — ceramic claws + luminous rotating cell, 3 curved falcon forward scoops framing the cell.
  vanta: {
    shape: 'falcon', dir: 1, thick: 0.044, stripe: 0.22,
    mounts: crown3([40, 88, 132], 1.025, -1.78, [0.66, 0.74, 0.58], [2.16, 2.34, 1.96], {
      flare: [0.86, 0.98, 0.78], inset: 0.15,
    }),
  },
  // 19. Vesper K-6 — slender tension armature, 3 curved crescent-tip falcon scoops over the aft tapered cowl (clear of forward sickle wings).
  vesper: {
    shape: 'falcon', dir: 1, thick: 0.040, stripe: 0.22,
    mounts: crown3([44, 92, 134], 0.775, -3.18, [0.54, 0.62, 0.48], [1.96, 2.12, 1.78], {
      flare: [0.86, 0.96, 0.78], inset: 0.13,
    }),
  },
  // 20. Bastion R-4 — heavy flat-sided twin-scoop stack (SLOT[1.21, 1.17]), 3 massive flat rectangular-chamfered stealth blast doors!
  bastion: {
    shape: 'stealth', dir: -1, thick: 0.052, stripe: 0.27,
    mounts: [
      { alpha: D(0),   pos: [0.00,  1.265], z:  0.48, w: 0.92, chord: 2.18, flare: 0.88, accent: false, camber: 0, inset: 0.16 },
      { alpha: D(90),  pos: [1.315, 0.08 ], z:  0.46, w: 1.02, chord: 2.28, flare: 0.96, accent: true,  camber: 0, inset: 0.16 },
      { alpha: D(180), pos: [0.00, -1.255], z:  0.42, w: 0.86, chord: 2.02, flare: 0.78, accent: false, camber: 0, inset: 0.15 },
    ],
  },
  // 21. Silex V3 — triangular 3-rail cage (rails at 0°/120°/240°), 3 notched fork scoops sitting cleanly between the rails.
  silex: {
    shape: 'fork', dir: -1, thick: 0.042, stripe: 0.21,
    mounts: crown3([52, 82, 158], 0.845, -1.36, [0.52, 0.58, 0.48], [2.02, 2.18, 1.86], {
      flare: [0.88, 0.98, 0.80], inset: 0.13,
    }),
  },
  // 22. Nautil IX — axial tidal drive with exposed piston banks, 3 ribbed aft-swept carapace scoops aft of side strake (-1.45).
  nautil: {
    shape: 'carapace', dir: -1, thick: 0.044, stripe: 0.23,
    mounts: crown3([70, 94, 118], 1.025, -1.68, [0.46, 0.50, 0.44], [1.56, 1.66, 1.48], {
      flare: [0.86, 0.96, 0.78], inset: 0.14, zOff: [0, 0, -0.10],
    }),
  },
  // 23. Helix Q-7 — two-start helical induction cage, 3 notched fork forward scoops on the aft shroud collar.
  helix: {
    shape: 'fork', dir: 1, thick: 0.042, stripe: 0.22,
    mounts: crown3([56, 92, 134], 0.915, -3.52, [0.56, 0.64, 0.50], [2.04, 2.18, 1.88], {
      flare: [0.88, 0.98, 0.80], inset: 0.14,
    }),
  },
  // 24. Tenroc 6-Fach (Gasvaro) — 3 engines per bank (slot 0 = inner-low, slot 1 = outer-low, slot 2 = upper).
  // 5 coordinated scoops per cluster form ONE dramatic unified crown with zero inter-barrel or driveTrain overlap!
  gasvaro: {
    shape: 'taper', dir: 1, thick: 0.040, stripe: 0.23,
    mounts: [
      { slot: 0, alpha: D(148), r: 0.825, z: 0.78, w: 0.50, chord: 1.84, flare: 0.80, accent: false, inset: 0.13, compact: true },
      { slot: 1, alpha: D(84),  r: 0.845, z: 0.82, w: 0.56, chord: 2.00, flare: 0.96, accent: true,  inset: 0.13, compact: true },
      { slot: 1, alpha: D(134), r: 0.835, z: 0.76, w: 0.50, chord: 1.84, flare: 0.84, accent: false, inset: 0.13, compact: true },
      { slot: 2, alpha: D(58),  r: 0.845, z: 0.84, w: 0.54, chord: 1.94, flare: 0.92, accent: true,  inset: 0.13, compact: true },
      { slot: 2, alpha: D(-48), r: 0.845, z: 0.84, w: 0.50, chord: 1.84, flare: 0.82, accent: false, inset: 0.13, compact: true },
    ],
  },
  // 25. Quadra Lumber (Bomquad) — 4 floatingStack slim engines (slot 0 = lower, slot 1 = upper).
  // Identical scoop count & geometry on lower and upper so `stackTargets` splits hardware & rams cleanly at count/2!
  bomquad: {
    shape: 'gemini', dir: 1, thick: 0.038, stripe: 0.24,
    mounts: [
      { slot: 0, alpha: D(58),  r: 0.635, z: 1.02, w: 0.48, chord: 1.94, flare: 0.94, accent: true,  inset: 0.11, compact: true },
      { slot: 0, alpha: D(116), r: 0.635, z: 1.02, w: 0.46, chord: 1.86, flare: 0.84, accent: false, inset: 0.11, compact: true },
      { slot: 1, alpha: D(58),  r: 0.635, z: 1.02, w: 0.48, chord: 1.94, flare: 0.94, accent: true,  inset: 0.11, compact: true },
      { slot: 1, alpha: D(116), r: 0.635, z: 1.02, w: 0.46, chord: 1.86, flare: 0.84, accent: false, inset: 0.11, compact: true },
    ],
  },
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
  }
}

export function flapConfigFor(podId: string): PodFlapConfig {
  const cfg = POD_FLAPS[podId];
  if (!cfg) throw new Error(`podFlaps: no flap config for pod "${podId}"`);
  return cfg;
}

/**
 * Builds the 2D scoop silhouette in (u, v) where u is tangential width (centered at 0)
 * and v runs strictly from 0 (hinge root) to `c` (scoop tip).
 * Designed directly from the GEMINI MK-IV tapered beveled scoop in the reference demo.
 */
function makeScoopShape(shape: ScoopShape, w: number, c: number, lite: boolean): THREE.Shape {
  const hw = w * 0.5;
  const s = new THREE.Shape();
  if (lite) {
    // Crisp low-poly silhouette for distant/rival q2 (keeps `gasvaro` well below its rival budget).
    const shW = shape === 'aegis' || shape === 'stealth' ? 1.12 : shape === 'lance' ? 1.04 : 1.18;
    const tipW = shape === 'aegis' || shape === 'stealth' ? 0.82 : shape === 'lance' ? 0.34 : 0.48;
    s.moveTo(-hw * 0.88, 0);
    s.lineTo(-hw * shW, c * 0.28);
    s.lineTo(-hw * tipW, c);
    s.lineTo(hw * tipW, c);
    s.lineTo(hw * shW, c * 0.28);
    s.lineTo(hw * 0.88, 0);
    s.closePath();
    return s;
  }
  switch (shape) {
    case 'gemini':
      // Signature GEMINI MK-IV demo scoop: proud rounded shoulder + sweeping quadratic taper to clipped bevel nose.
      s.moveTo(-hw * 0.86, 0);
      s.lineTo(-hw * 1.18, c * 0.28);
      s.quadraticCurveTo(-hw * 1.02, c * 0.80, -hw * 0.48, c);
      s.lineTo(hw * 0.48, c);
      s.quadraticCurveTo(hw * 1.02, c * 0.80, hw * 1.18, c * 0.28);
      s.lineTo(hw * 0.86, 0);
      break;
    case 'taper':
      // Faceted aerospace interceptor scoop with crisp shoulder chine and angled nose bevel.
      s.moveTo(-hw * 0.88, 0);
      s.lineTo(-hw * 1.20, c * 0.24);
      s.lineTo(-hw * 1.06, c * 0.56);
      s.lineTo(-hw * 0.60, c * 0.90);
      s.lineTo(-hw * 0.38, c);
      s.lineTo(hw * 0.38, c);
      s.lineTo(hw * 0.60, c * 0.90);
      s.lineTo(hw * 1.06, c * 0.56);
      s.lineTo(hw * 1.20, c * 0.24);
      s.lineTo(hw * 0.88, 0);
      break;
    case 'lance':
      // Elongated high-speed razor scoop with subtle concave mid-waist and narrow tip.
      s.moveTo(-hw * 0.90, 0);
      s.lineTo(-hw * 1.12, c * 0.18);
      s.quadraticCurveTo(-hw * 0.78, c * 0.62, -hw * 0.28, c);
      s.lineTo(hw * 0.28, c);
      s.quadraticCurveTo(hw * 0.78, c * 0.62, hw * 1.12, c * 0.18);
      s.lineTo(hw * 0.90, 0);
      break;
    case 'aegis':
      // Heavy chamfered armored cowl blast-door with central intake relief notch at the tip.
      s.moveTo(-hw * 0.94, 0);
      s.lineTo(-hw * 1.14, c * 0.16);
      s.lineTo(-hw * 1.08, c * 0.78);
      s.lineTo(-hw * 0.80, c);
      s.lineTo(-hw * 0.24, c);
      s.lineTo(-hw * 0.14, c * 0.89);
      s.lineTo(hw * 0.14, c * 0.89);
      s.lineTo(hw * 0.24, c);
      s.lineTo(hw * 0.80, c);
      s.lineTo(hw * 1.08, c * 0.78);
      s.lineTo(hw * 1.14, c * 0.16);
      s.lineTo(hw * 0.94, 0);
      break;
    case 'carapace':
      // Smooth arched organic beetle/nautilus shell scoop.
      s.moveTo(-hw * 0.84, 0);
      s.quadraticCurveTo(-hw * 1.24, c * 0.36, -hw * 0.82, c * 0.84);
      s.quadraticCurveTo(-hw * 0.42, c * 1.02, 0, c);
      s.quadraticCurveTo(hw * 0.42, c * 1.02, hw * 0.82, c * 0.84);
      s.quadraticCurveTo(hw * 1.24, c * 0.36, hw * 0.84, 0);
      break;
    case 'falcon':
      // Aggressive swept gull-wing scoop with notched trailing flanks and clipped tip.
      s.moveTo(-hw * 0.82, 0);
      s.lineTo(-hw * 1.24, c * 0.32);
      s.lineTo(-hw * 0.92, c * 0.46);
      s.lineTo(-hw * 0.98, c * 0.68);
      s.lineTo(-hw * 0.42, c);
      s.lineTo(hw * 0.42, c);
      s.lineTo(hw * 0.98, c * 0.68);
      s.lineTo(hw * 0.92, c * 0.46);
      s.lineTo(hw * 1.24, c * 0.32);
      s.lineTo(hw * 0.82, 0);
      break;
    case 'stealth':
      // Crisp angular flat F-15/F-22 speedbrake door with chevron-cut tip.
      s.moveTo(-hw * 0.98, 0);
      s.lineTo(-hw * 1.02, c * 0.72);
      s.lineTo(-hw * 0.72, c * 0.92);
      s.lineTo(0, c);
      s.lineTo(hw * 0.72, c * 0.92);
      s.lineTo(hw * 1.02, c * 0.72);
      s.lineTo(hw * 0.98, 0);
      break;
    case 'fork':
      // High-tech notched induction scoop with recessed twin-prong split tip.
      s.moveTo(-hw * 0.88, 0);
      s.lineTo(-hw * 1.18, c * 0.28);
      s.lineTo(-hw * 0.86, c * 0.78);
      s.lineTo(-hw * 0.56, c);
      s.lineTo(-hw * 0.28, c);
      s.lineTo(-hw * 0.16, c * 0.74);
      s.lineTo(hw * 0.16, c * 0.74);
      s.lineTo(hw * 0.28, c);
      s.lineTo(hw * 0.56, c);
      s.lineTo(hw * 0.86, c * 0.78);
      s.lineTo(hw * 1.18, c * 0.28);
      s.lineTo(hw * 0.88, 0);
      break;
  }
  s.closePath();
  return s;
}

/** Smooth cylindrical wrap in flap-local space so every curved scoop hugs its engine barrel. */
function camberDrop(lx: number, w: number, camberR: number): number {
  if (camberR <= 0.05) return 0;
  return Math.min(w * 0.13, (lx * lx) / (2 * camberR));
}

function warpScoop(g: THREE.BufferGeometry, w: number, c: number, camberR: number) {
  const pos = g.attributes.position as THREE.BufferAttribute;
  const invC = 1 / Math.max(0.15, c);
  for (let i = 0; i < pos.count; i++) {
    const lx = pos.getX(i), ly = pos.getY(i), lz = pos.getZ(i);
    const u = THREE.MathUtils.clamp(Math.abs(lz) * invC, 0, 1);
    const taper = 1 - 0.28 * u;
    const drop = camberDrop(lx, w, camberR) * (0.28 + 0.72 * THREE.MathUtils.smoothstep(u, 0, 0.26));
    pos.setY(i, ly * taper - drop);
  }
  g.computeVertexNormals();
}

/** Builds a single scoop's `hull` geometry in hinge-centered flap-local space (lx = tangent, ly = radial out, lz = dir * axial). */
function buildScoopHullLocal(m: FlapMeta, seg: number, scaleW = 1, scaleC = 1, scaleT = 1): { geo: THREE.BufferGeometry; outThick: number } {
  const w = m.w * scaleW, c = m.chord * scaleC, thick = m.thick * scaleT;
  const lite = seg < 20, hi = seg >= 28, ultra = seg >= 40;
  const bevel = ultra ? Math.min(0.014, thick * 0.30) : 0;
  const coreDepth = Math.max(0.018, thick - bevel * 2);
  const shape = makeScoopShape(m.shape, w, c, lite);
  const ext = new THREE.ExtrudeGeometry(shape, {
    depth: coreDepth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: ultra ? 2 : 1,
    curveSegments: ultra ? 6 : hi ? 2 : 1,
  });
  // Map (u, v, d) -> (lx = u, ly = radial out [0..thick], lz = dir * v) with det = +1 (zero winding flip).
  if (m.dir > 0) {
    ext.rotateX(Math.PI / 2);
    ext.translate(0, coreDepth + bevel, 0);
  } else {
    ext.rotateX(-Math.PI / 2);
    ext.translate(0, bevel, 0);
  }
  // Subdivide isn't needed for mild quadratic camber on extruded polygon; warp smoothly.
  warpScoop(ext, w, c, m.camber);
  projUV(ext);

  const PRI: [number, number, number] = [0, 0, 0];
  const SEC: [number, number, number] = [0, 0, 3];
  const baseMode = m.accent ? SEC : PRI;
  const stripeMode = m.accent ? PRI : SEC;
  const pb = new PartBuilder();
  pb.add('hull', ext, undefined, baseMode);

  // Bold contrasting central racing stripe + outer spine crown (signature GEMINI MK-IV look).
  if (!lite) {
    const sLen = c * (m.shape === 'fork' ? 0.62 : 0.76);
    const sW = w * m.stripe;
    const sH = 0.012;
    const stripe = new THREE.BoxGeometry(sW, sH, sLen);
    stripe.translate(0, thick * 0.88 + sH * 0.25, m.dir * (c * 0.12 + sLen * 0.5));
    warpScoop(stripe, w, c, m.camber);
    pb.add('hull', stripe, undefined, stripeMode);
  }

  // Raised beveled outer cheek ridge strips for crisp multi-tier aerospace relief on Ultra.
  if (ultra && scaleC >= 0.85) {
    const rLen = c * (m.shape === 'fork' ? 0.58 : 0.64);
    for (const sx of [-1, 1]) {
      const rx = sx * w * 0.30;
      const ridge = new THREE.BoxGeometry(w * 0.075, 0.010, rLen);
      ridge.translate(rx, thick * 0.86, m.dir * (c * 0.10 + rLen * 0.5));
      warpScoop(ridge, w, c, m.camber);
      pb.add('hull', ridge, undefined, baseMode);
    }
  }

  const built = pb.build().get('hull')!;
  return { geo: built, outThick: thick };
}

/** Resolves a `ScoopMount` into engine-space `pivot`, `phi`, `FlapMeta` and clamped safety margins. */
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
  const pivot = new THREE.Vector3(px, py, mount.z);
  const meta: FlapMeta = {
    phi, dir, w: mount.w, chord: mount.chord, thick: cfg.thick,
    inset: mount.inset ?? 0.14, compact: !!mount.compact,
    shape: cfg.shape, stripe: cfg.stripe, accent: !!mount.accent, camber,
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
    geo.userData.flapMeta = { ...meta, thick: outThick };
    list.push({ geo, pivot, sign: -meta.dir, phi: meta.phi, dir: meta.dir, gain: mount.flare ?? 0.9 });
  }
  specFlapCache.set(key, list);
  return list;
}

/**
 * Applies `Luftbremse` tuning (tier 1 = larger primary scoops, tier 2 = radial cascade double scoops
 * with an exact 12 mm closed gap along the outward normal `N = (sin phi, cos phi, 0)`).
 */
export function tuneAirbrakeFlaps(
  base: FlapGeo[],
  tier: number,
  pb?: PartBuilder
): FlapGeo[] {
  if (tier < 1) return base;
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

/** Tags a single flap-local hardware sub-piece for `flapHardwareMaterial()` (exact radial GPU rotation). */
function tagHardwarePiece(
  localGeo: THREE.BufferGeometry,
  hinge: THREE.Vector3,
  phi: number,
  signedGain: number,
  kind: 0 | 1 | 2 | 3 // 0 = dark gunmetal, 1 = brushed steel, 2 = chrome, 3 = copper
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
  kind: 0 | 1 | 2, // 0 = dark barrel, 1 = chrome rod, 2 = copper seal gland
  sides: number
): THREE.BufferGeometry {
  const dx = flapPt.x - cowl.x, dy = flapPt.y - cowl.y, dz = flapPt.z - cowl.z;
  const restLen = Math.max(0.08, Math.hypot(dx, dy, dz));
  const axis = new THREE.Vector3(dx / restLen, dy / restLen, dz / restLen);
  // Tangential hinge pin axis `T` is strictly perpendicular to `axis` for all phi and theta (zero singularity).
  const uVec = new THREE.Vector3(Math.cos(phi), -Math.sin(phi), 0);
  const vVec = new THREE.Vector3().crossVectors(axis, uVec).normalize();

  const t0 = kind === 0 ? 0.0 : kind === 1 ? 0.12 : 0.56;
  const t1 = kind === 0 ? 0.62 : kind === 1 ? 1.0 : 0.64;
  const rad = kind === 0 ? radius : kind === 1 ? radius * 0.54 : radius * 1.24;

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
      liv[k * 3] = restLen; liv[k * 3 + 1] = kind === 1 ? 1 : 0; liv[k * 3 + 2] = kind;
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
  /** One merged GPU-hinged mechanical detail mesh per hero bank (null on rivals). */
  hardware: THREE.BufferGeometry | null;
  /** One merged GPU-telescoping dual-piston mesh per hero bank (null on rivals). */
  rams: THREE.BufferGeometry | null;
  /** Per-engine static cowl-side hinge clevis brackets and piston foot mounts (preserves floatingStack count/2 split). */
  perEngineCowl: Map<MatKey, THREE.BufferGeometry>[];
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
  const toBank = (hinge: THREE.Vector3, phi: number, lx: number, ly: number, lz: number) => {
    const c = Math.cos(phi), s = Math.sin(phi);
    return new THREE.Vector3(hinge.x + lx * c + ly * s, hinge.y - lx * s + ly * c, hinge.z + lz);
  };

  engines.forEach((eng, slot) => {
    const cowlPb = new PartBuilder();
    const rawFlaps: FlapGeo[] = [];
    for (const mount of mountsForSlot(cfg, slot)) {
      const { pivot, meta } = resolveMount(cfg, mount, bankSide, eng.hard);
      const { geo, outThick } = buildScoopHullLocal(meta, seg);
      geo.applyMatrix4(M4.trs(0, 0, 0, 0, 0, -meta.phi));
      geo.userData.flapMeta = { ...meta, thick: outThick };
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

      if (isOpponent) return;
      if (fi >= primaryCount) {
        const meta2 = f.geo.userData.flapMeta as FlapMeta | undefined;
        const pin2 = cyl(0.015, 0.015, (meta2?.w ?? 0.5) * 0.78, 6).rotateZ(Math.PI / 2);
        cowlPb.add('chrome', pin2, M4.trs(hinge.x, hinge.y, hinge.z, 0, 0, -phi));
        return;
      }
      const meta = f.geo.userData.flapMeta as FlapMeta | undefined;
      if (!meta) return;
      const { w, chord, inset, compact, camber } = meta;
      const signedGain = f.sign * gain;

      // ---- 1. GPU-hinged multi-material mechanical scoop hardware (rotates with scoop) ----
      // Machined horizontal chrome hinge pin spanning the scoop root (GEMINI MK-IV hingePinGeo).
      const pin = cyl(0.028, 0.028, w * 0.88, ultra ? 8 : 5).rotateZ(Math.PI / 2);
      pin.translate(0, 0.016, 0);
      hwPieces.push(tagHardwarePiece(pin, hinge, phi, signedGain, 2));

      // Twin brushed-steel hinge clevis knuckles straddling the root pin.
      for (const sx of [-1, 1]) {
        const kx = sx * w * 0.30;
        const kn = new THREE.BoxGeometry(0.056, 0.068, 0.11);
        kn.translate(kx, 0.014 - camberDrop(kx, w, camber) * 0.25, dir * 0.03);
        hwPieces.push(tagHardwarePiece(kn, hinge, phi, signedGain, 1));
      }

      // Recessed dark gunmetal underside cavity pocket (visible when the scoop flares open!).
      const cavLen = chord * (meta.shape === 'fork' ? 0.56 : 0.70);
      const cav = new THREE.BoxGeometry(w * 0.58, 0.020, cavLen);
      cav.translate(0, -0.008, dir * (chord * 0.10 + cavLen * 0.5));
      hwPieces.push(tagHardwarePiece(cav, hinge, phi, signedGain, 0));

      // Twin prominent brushed-steel underside stiffening ribs (GEMINI MK-IV flapRibGeo).
      const ribLen = chord * (meta.shape === 'fork' ? 0.58 : 0.72);
      const ribOffs = compact && !ultra ? [0] : [-0.26 * w, 0.26 * w];
      for (const rx of ribOffs) {
        const ry = -0.022 - camberDrop(rx, w, camber) * 0.45;
        const rib = new THREE.BoxGeometry(0.038, 0.048, ribLen);
        rib.translate(rx, ry, dir * (chord * 0.08 + ribLen * 0.5));
        hwPieces.push(tagHardwarePiece(rib, hinge, phi, signedGain, 1));
      }

      if (hi) {
        // Transverse copper reinforcement tie-bar & twin piston-lug clevises inside the scoop pocket.
        const bar = new THREE.BoxGeometry(w * 0.58, 0.030, 0.062);
        bar.translate(0, -0.024, dir * chord * 0.54);
        hwPieces.push(tagHardwarePiece(bar, hinge, phi, signedGain, 3));
        for (const rx of ribOffs) {
          const lug = new THREE.BoxGeometry(0.054, 0.062, 0.11);
          lug.translate(rx, -0.030 - camberDrop(rx, w, camber) * 0.45, dir * chord * 0.55);
          hwPieces.push(tagHardwarePiece(lug, hinge, phi, signedGain, 1));
        }
      }
      if (ultra && !compact) {
        // Crisp recessed transverse aero-louver bars inside the open scoop cavity.
        for (let li = 0; li < 3; li++) {
          const lz = dir * chord * (0.24 + li * 0.14);
          const lv = new THREE.BoxGeometry(w * 0.48, 0.018, 0.048);
          lv.rotateX(dir * 0.35);
          lv.translate(0, -0.018, lz);
          hwPieces.push(tagHardwarePiece(lv, hinge, phi, signedGain, 0));
        }
      }

      // ---- 2. GPU-telescoping TWIN paired hydraulic pistons (dark barrel + chrome rod + copper gland) ----
      const rRam = THREE.MathUtils.clamp(0.017 + 0.008 * eng.spec.R, 0.018, 0.028);
      const ramSides = ultra ? 7 : 5;
      const ramXs = (hi && !compact) || ultra ? [-0.26 * w, 0.26 * w] : [0];
      for (const rx of ramXs) {
        const drop = camberDrop(rx, w, camber) * 0.45;
        const cowlPt = toBank(hinge, phi, rx, -inset - drop * 0.5, dir * chord * 0.22);
        const flapPt = toBank(hinge, phi, rx, -0.022 - drop, dir * chord * 0.55);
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
        const pad = toBank(hinge, phi, 0, -inset, dir * chord * 0.22);
        cowlPb.add('dark', new THREE.BoxGeometry(w * 0.62, 0.056, 0.11), M4.trs(pad.x, pad.y, pad.z, 0, 0, -phi));
      }
    });
    perEngine.push(bankEntries);
    perEngineCowl.push(cowlPb.build());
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
    hardware: finish(hwPieces, 1.8),
    rams: finish(ramPieces, 1.2),
    perEngineCowl,
  };
}
