// Brake and steering flaps of the racers: silhouettes, places and mechanics per racer, all designs of our own.
// Every flap is cut out of the skin of its cell (podCells.ts) and lies flush when closed. This file places the flaps, hinges and rams.
import * as THREE from 'three';
import { cellOf, cellZone, flapHinge, isCell, type CellPlan } from './podCells';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { M4, PartBuilder, cyl, heatAlong, rbox, type MatKey } from './podKit';
import type { EngineSpec, FlapGeo, HardPoints } from './podParts';
import { ALLOY, border, flapCast, flapShell, forge, hingeParts, type Klappe, MARK, markOf, mirrored, studs, sweep } from './forge';
import { cast, type CastPiece, type CastStep } from './forge/cast';
import { splitTrim, withTrim } from './podTrim';
import HINGES from './podHinges.json';

export type ScoopShape =
  | 'segment'  // cut out of the skin of a cell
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
  /** the same place on both banks instead of the mirrored one (`Klappe.same`) */ same?: true;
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
  /** the remade cell its flaps are cut from (podCells.ts) */
  cell?: CellPlan;
}

export interface FlapMeta {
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
/** Flaps of a remade cell: each one names its place, its hinge and how far it opens. */
const cellFrom = (id: string): PodFlapConfig => {
  const plan = cellOf(id)!;
  return { shape: 'segment', dir: -1, thick: 0.03, stripe: 0, trim: 'none', hwStyle: 'sleek', rams: 'twin', cell: plan,
    mounts: plan.flaps.map((k, i) => { const h = flapHinge(plan.skin, k), end = (v: Klappe['z0']) => (typeof v === 'number' ? v : v(k.at)); return { alpha: k.at, r: h.r, z: h.z, dir: k.dir, w: 2 * k.half * h.r, chord: end(k.z1) - end(k.z0), flare: k.gain, cut: i, ...(k.x ? { dx: k.x[0] } : {}), ...(k.hinge ? { pos: [k.hinge[0], k.hinge[1]] as [number, number], camber: 0 } : {}), ...(k.slot === undefined ? {} : { slot: k.slot }), ...(k.same ? { same: k.same } : {}) }; }) };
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
  if (!isCell(podId)) throw new Error(`podFlaps: no flaps for racer "${podId}"`);
  let c = cellConfigs.get(podId); if (!c) cellConfigs.set(podId, c = cellFrom(podId)); return c;
}

/** Builds a single scoop's `hull` geometry in hinge-centered flap-local space (lx = tangent, ly = radial out, lz = dir * axial). */
function buildScoopHullLocal(m: FlapMeta, seg: number): { geo: THREE.BufferGeometry; outThick: number } {
  const { plan, k } = m.cut!; return { geo: forge(seg, () => flapShell(plan.skin, k, m.phi, seg, -2 * plan.skin.rows[0][0])), outThick: m.thick };
}

/** Resolves a `ScoopMount` into engine-space `pivot` and `FlapMeta`. */
function resolveMount(
  cfg: PodFlapConfig,
  mount: ScoopMount,
  bankSide: -1 | 1,
  hard: HardPoints
): { pivot: THREE.Vector3; meta: FlapMeta } {
  const dir = mount.dir ?? cfg.dir;
  if (mount.same) bankSide = 1;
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
  const key = `${spec.style}|${spec.L}|${spec.R}|${seg}|${bankSide}|${spec.trim ?? ''}`;
  const hit = specFlapCache.get(key);
  if (hit) return hit;
  const podId = withTrim(podIdForSpec(spec), spec.trim);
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

/** Tuning „Luftbremse“: every flap stays on its hinge and opens wider, 5.5 % per step. */
export function tuneAirbrakeFlaps(base: FlapGeo[], tier: number): FlapGeo[] {
  if (tier < 1) return base;
  return base.map(f => { const geo = f.geo.clone(); geo.userData = { ...f.geo.userData }; return { ...f, geo, gain: (f.gain ?? 0.9) * (1 + 0.055 * tier) }; });
}

type HwKind = 0 | 1 | 2 | 3 | 4; // 0 dark, 1 steel, 2 chrome, 3 copper, 4 anodized brass/gold

const kindOf = (c: CastPiece): HwKind => (c.key === 'copper' ? (c.alloy === ALLOY.brass ? 4 : 3) : c.key === 'chrome' || c.alloy === ALLOY.polished ? 2 : c.key === 'steel' && c.alloy !== ALLOY.graphite ? 1 : 0);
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

export interface BankFlapEntry {
  /** Bank-space geometry (so Treffermarken and softSkin stay exact). */
  geo: THREE.BufferGeometry;
  /** Bank-space hinge position. */
  hinge: THREE.Vector3;
  sign: number;
  phi: number;
  dir: 1 | -1;
  gain: number;
  /** what moves it (`markOf` in forge/cell.ts) */ mark: number;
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

/** Bearings a flap hangs in (podHinges.json, measured by tools/ci/podsHinges.ts): an eye round the shaft of the hinge, one or two struts down to the engine, a
 *  bolted foot under each. Until 3ZZJ only the rams held a flap, and with the bodywork off its hinge stood up to 60 cm in the air. They stand still: part of the cowl. `fine` = nothing hides them; behind a sheet a plain form is enough until it is torn off. */
function bearings(pb: PartBuilder, list: number[][], hinge: THREE.Vector3, engine: THREE.Vector3, phi: number, fine: boolean) {
  const X = new THREE.Vector3(Math.cos(phi), -Math.sin(phi), 0), Y = new THREE.Vector3(Math.sin(phi), Math.cos(phi), 0), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1), was = pb.alloy;
  const put = (key: MatKey, alloy: number, g: THREE.BufferGeometry, m: THREE.Matrix4) => { pb.alloy = alloy; pb.add(key, g, m); };
  /** round bar between two places */
  const rod = (key: MatKey, alloy: number, a: THREE.Vector3, b: THREE.Vector3, r0: number, r1 = r0, n = fine ? 12 : 5) => { const d = b.clone().sub(a), l = d.length(); if (l > 1e-3) put(key, alloy, cyl(r1, r0, l, n), new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(up, d.divideScalar(l)), one)); };
  const eyes = list.map(([x]) => hinge.clone().addScaledVector(X, x / 1000).addScaledVector(Y, -0.016));
  list.forEach((q, i) => {
    const e = eyes[i], feet: THREE.Vector3[] = []; for (let k = 1; k + 2 < q.length; k += 3) feet.push(new THREE.Vector3(q[k], q[k + 1], q[k + 2]).multiplyScalar(0.001));
    rod('dark', ALLOY.graphite, e.clone().addScaledVector(X, -0.027), e.clone().addScaledVector(X, 0.027), 0.030, 0.030, fine ? 18 : 6); if (fine) rod('steel', ALLOY.polished, e.clone().addScaledVector(X, -0.034), e.clone().addScaledVector(X, 0.034), 0.021, 0.021, 14);
    const mid = feet.map(f => { // the strut runs a little into the engine, the foot lies on it
      const n = new THREE.Vector3(f.x, f.y, 0).normalize(), at = f.clone().add(engine), M = new THREE.Matrix4().makeBasis(new THREE.Vector3(n.y, -n.x, 0), n, new THREE.Vector3(0, 0, 1));
      rod('steel', ALLOY.titan, at.clone().addScaledVector(n, -0.012), e, 0.021, 0.015); put('dark', ALLOY.graphite, fine ? rbox(0.092, 0.016, 0.078, 0.005) : new THREE.BoxGeometry(0.092, 0.016, 0.078), M.clone().setPosition(at.clone().addScaledVector(n, 0.004)));
      if (fine) for (const sx of [-1, 1]) for (const sz of [-1, 1]) put('steel', ALLOY.polished, cyl(0.007, 0.007, 0.012, 6), M.clone().setPosition(at.clone().addScaledVector(n, 0.016)).multiply(M4.t(sx * 0.034, 0, sz * 0.027)));
      return at.lerp(e, 0.46); });
    if (fine && mid.length > 1 && feet.every(f => f.clone().add(engine).distanceTo(e) > 0.20)) rod('steel', ALLOY.graphite, mid[0], mid[1], 0.010);
  });
  if (eyes.length > 1) rod('chrome', ALLOY.polished, eyes[0], eyes[eyes.length - 1], 0.0125); pb.alloy = was;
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
  const ultra = seg >= 40;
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
    const cowlPb = new PartBuilder();
    if (cfg.cell) { const plan = cfg.cell; forge(seg, () => cellZone(cowlPb, plan, slot, bankSide, seg, eng.spec.L, eng.off)); }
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
    tuned.forEach(f => {
      const phi = f.phi ?? 0;
      const dir = f.dir ?? (f.sign < 0 ? 1 : -1);
      const gain = f.gain ?? 0.9;
      heatAlong(f.geo, -eng.spec.L / 2, eng.spec.L, f.pivot.z);
      const hinge = new THREE.Vector3(eng.off.x + f.pivot.x, eng.off.y + f.pivot.y, eng.off.z + f.pivot.z);
      f.geo.translate(hinge.x, hinge.y, hinge.z);
      const meta = f.geo.userData.flapMeta as FlapMeta | undefined, own = meta?.cut?.k, mark = own ? markOf(own) : 0;
      bankEntries.push({ geo: f.geo, hinge, sign: f.sign, phi, dir, gain, mark });
      if (isOpponent) return;
      if (!meta) return;
      if (own && cfg.cell) { // under „Ultra“ the bearings are only there where the sheets in front of them are off: nobody sees them otherwise
        const mounts = (HINGES as unknown as Record<string, (number[][][] | null)[]>)[splitTrim(podId)[0]]?.[cfg.cell.flaps.indexOf(own)], bare = cfg.cell.sheets?.at(hinge.z - eng.off.z) === 1;
        if (mounts && (ultra || bare)) bearings(cowlPb, mounts[phi < 0 !== own.at < 0 ? 1 : 0], hinge, eng.off, phi, ultra && bare);
      }
      if (own?.cast) { // from Blender: its ribs and hinge eyes come with it, the rams run between the two points it names
        const mirror = phi < 0 !== own.at < 0, x = mirror ? -1 : 1;
        for (const c of flapCast(own, mirror, seg)) if (c.key !== 'hull' && c.key !== 'hull2') hwPieces.push(tagHardwarePiece(c.geo, hinge, phi + MARK * mark, f.sign * gain, kindOf(c)));
        for (const [foot, eye] of own.struts ?? []) {
          const from = new THREE.Vector3(eng.off.x + x * foot[0], eng.off.y + foot[1], eng.off.z + foot[2]), to = toBank(hinge, phi, x * eye[0], eye[1], eye[2]);
          for (const kind of (ultra ? [0, 3, 1, 2] : [0, 1]) as (0 | 1 | 2 | 3)[]) ramPieces.push(makeRadialRamTube(from, to, hinge, phi + MARK * mark, f.sign * gain, own.bar ?? 0.034, kind, ultra ? 14 : 7));
        }
        return;
      }
      const { w, chord } = meta;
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
    });
    if (!isOpponent) for (const l of cfg.cell?.levers ?? []) for (const c of cast(l.cast, (seg < 40 ? 0 : seg < 56 ? 1 : 2) as CastStep)) hwPieces.push(tagHardwarePiece(c.geo, new THREE.Vector3(...l.p).add(eng.off), l.at + MARK * (3 + l.ring), l.gain, kindOf(c)));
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
