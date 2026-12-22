// Bespoke, per-pod 3D headlight housings & flush navigation-marker sockets (2026-12-21).
// Material-free (no three/webgpu, TSL or DOM) so tools/ci/pods.ts and unit.ts audit it in Node.
// Every one of the 25 racers has its own entry in HEADLIGHT_SPECS, anchored into permanent
// (non-Bruchteil) engine geometry, clear of intakes/rotors and unobstructed along +Z.
import * as THREE from 'three';
import { M4, PartBuilder, cyl, lathe, prof, rbox, torus, type MatKey } from './podKit';

export type HeadlightKind = 'projector' | 'twin' | 'caged' | 'bar' | 'slit';

export interface PodLightSpec {
  /** Which engine inside each side's bank carries the headlight (0 = first/only; e.g. 1 = front/outer on teemo/gasvaro). */
  bankSlot: number;
  kind: HeadlightKind;
  /** Mount on the +X (right-bank) engine in engine-local space (mirrored cleanly for side = -1).
   *  Polar: `azDeg` (0 = +Y top, 90 = +X outboard) + `r` (permanent surface radius).
   *  Cartesian (flat/box engines): `xy: [x, y]` + optional `rollDeg` (default 0 = +Y up). */
  azDeg?: number;
  r?: number;
  xy?: [number, number];
  rollDeg?: number;
  /** Engine-local Z of the housing's mounting center (just behind the intake lip). */
  z: number;
  /** Uniform scale matched to the engine's proportions. */
  scale: number;
  /** Optional width stretch for wide lightbars. */
  wide?: number;
  /** Bezel/visor accent bucket (falls back to `steel` if the engine bank lacks it, so 0 extra draws). */
  trim: 'chrome' | 'steel' | 'copper';
  /** Realistic HDR emitter tint (linear RGB; warm halogen, crisp xenon, or cool laser-white). */
  tint: [number, number, number];
  /** Flush outboard navigation-marker seat on the same engine (or `navSlot` if specified), +X side. */
  nav: { slot?: number; azDeg?: number; r?: number; xy?: [number, number]; z: number };
}

export interface LightSocket {
  /** Side of the pod (-1 = internal left / screen-right / starboard, +1 = internal right / screen-left / port). */
  side: -1 | 1;
  /** Index into `PodLayout.engines`. */
  engine: number;
  /** Position in body-local rest space (exact lens center for headlights, flush lens center for nav markers). */
  pos: THREE.Vector3;
  /** Position of the mounting foot on the engine skin in body-local rest space (for contact checks). */
  seat: THREE.Vector3;
  /** Roll around +Z in bank-local space (radians; local +Y = outward normal, +Z = forward). */
  roll: number;
  /** Lens aperture width & height (metres, headlights) or marker scale. */
  w: number;
  h: number;
  /** 1 = single optic, 2 = twin optic, 4 = 4-cell lightbar. */
  optics: 1 | 2 | 4;
  /** 0 = circular optic(s), 1 = rounded-rectangular optic(s). */
  shape: 0 | 1;
  /** Housing depth behind the lens (for the low-LOD instanced fallback housing). */
  depth: number;
  /** Linear HDR emitter colour. */
  tint: [number, number, number];
}

export interface PodLightSockets {
  /** [side -1, side +1] forward headlights. */
  head: [LightSocket, LightSocket];
  /** [side -1 (starboard green), side +1 (port red)] flush side navigation markers. */
  nav: [LightSocket, LightSocket];
  /** True when full 3D housings were merged into the bank buckets (seg >= 20). */
  hasHousing: boolean;
}

const HALOGEN: [number, number, number] = [2.65, 2.32, 1.78];
const XENON: [number, number, number] = [2.35, 2.55, 3.0];
const LASER: [number, number, number] = [2.05, 2.6, 3.15];
const WARM_XENON: [number, number, number] = [2.5, 2.48, 2.35];

/** Every racer's tailored headlight & flush nav-marker placement (raycast-verified against permanent skin). */
export const HEADLIGHT_SPECS: Record<string, PodLightSpec> = {
  // ---- Classic 10 ----
  aurora:  { bankSlot: 0, kind: 'projector', azDeg: 46, r: 1.175, z: 4.18, scale: 1.02, trim: 'chrome', tint: XENON,      nav: { azDeg: 82, r: 1.175, z: 3.92 } },
  brute:   { bankSlot: 0, kind: 'caged',     azDeg: 55, r: 1.28,  z: 3.12, scale: 1.08, trim: 'steel',  tint: HALOGEN,    nav: { azDeg: 90, r: 1.28,  z: 2.86 } },
  gasvaro: { bankSlot: 1, kind: 'caged',     azDeg: 44, r: 0.815, z: 2.70, scale: 0.86, trim: 'steel',  tint: HALOGEN,    nav: { slot: 1, azDeg: 88, r: 0.81, z: 2.52 } },
  bomquad: { bankSlot: 0, kind: 'twin',      azDeg: 58, r: 0.62,  z: 3.56, scale: 0.78, trim: 'steel',  tint: WARM_XENON, nav: { azDeg: 92, r: 0.615, z: 3.52 } },
  mavik:   { bankSlot: 0, kind: 'projector', azDeg: 44, r: 0.49,  z: 3.72, scale: 0.72, trim: 'chrome', tint: LASER,      nav: { azDeg: 88, r: 0.49,  z: 3.45 } },
  rattis:  { bankSlot: 0, kind: 'slit',      azDeg: 38, r: 0.825, z: 2.74, scale: 0.90, trim: 'steel',  tint: LASER,      nav: { azDeg: 62, r: 0.82,  z: 2.52 } },
  aldo:    { bankSlot: 0, kind: 'projector', azDeg: 48, r: 1.025, z: 4.18, scale: 0.98, trim: 'copper', tint: WARM_XENON, nav: { azDeg: 88, r: 1.025, z: 3.98 } },
  teemo:   { bankSlot: 1, kind: 'caged',     azDeg: 82, r: 1.145, z: 2.24, scale: 1.00, trim: 'steel',  tint: HALOGEN,    nav: { slot: 1, azDeg: 102, r: 1.13, z: 2.02 } },
  elana:   { bankSlot: 0, kind: 'projector', azDeg: 42, r: 0.62,  z: 3.96, scale: 0.80, trim: 'chrome', tint: LASER,      nav: { azDeg: 88, r: 0.62,  z: 3.72 } },
  odo:     { bankSlot: 0, kind: 'caged',     azDeg: 48, r: 1.185, z: 3.22, scale: 1.08, trim: 'steel',  tint: HALOGEN,    nav: { azDeg: 88, r: 1.175, z: 2.95 } },
  // ---- Session 20 (4) ----
  cyclone: { bankSlot: 0, kind: 'caged',     azDeg: 42, r: 1.795, z: 2.02, scale: 0.96, trim: 'steel',  tint: HALOGEN,    nav: { azDeg: 86, r: 1.805, z: 1.88 } },
  halo:    { bankSlot: 0, kind: 'projector', azDeg: 48, r: 0.46,  z: 3.46, scale: 0.72, trim: 'chrome', tint: LASER,      nav: { azDeg: 88, r: 0.455, z: 3.22 } },
  manta:   { bankSlot: 0, kind: 'bar',       xy: [0.34, 0.32], rollDeg: 0, z: 3.96, scale: 0.92, wide: 1.18, trim: 'steel', tint: LASER, nav: { xy: [1.153, 0.05], z: 3.75 } },
  volt:    { bankSlot: 0, kind: 'bar',       azDeg: 36, r: 1.01,  z: 3.26, scale: 0.88, trim: 'chrome', tint: LASER,      nav: { azDeg: 86, r: 1.01,  z: 3.08 } },
  // ---- Arena (8) ----
  kestrel: { bankSlot: 0, kind: 'twin',      azDeg: 48, r: 1.315, z: 3.18, scale: 1.04, trim: 'steel',  tint: XENON,      nav: { azDeg: 86, r: 1.33,  z: 2.96 } },
  vanta:   { bankSlot: 0, kind: 'slit',      azDeg: 0,  r: 1.44,  z: 3.40, scale: 0.94, trim: 'steel',  tint: LASER,      nav: { azDeg: 0,  r: 1.46,  z: 2.98 } },
  codex:   { bankSlot: 0, kind: 'twin',      azDeg: 50, r: 1.195, z: 3.00, scale: 1.00, trim: 'steel',  tint: XENON,      nav: { azDeg: 84, r: 1.23,  z: 2.82 } },
  vesper:  { bankSlot: 0, kind: 'slit',      azDeg: 44, r: 0.84,  z: 3.56, scale: 0.88, trim: 'chrome', tint: LASER,      nav: { azDeg: 84, r: 0.90,  z: 3.32 } },
  bastion: { bankSlot: 0, kind: 'bar',       xy: [0.0, 1.31], rollDeg: 0, z: 4.08, scale: 1.00, wide: 1.32, trim: 'steel', tint: XENON, nav: { xy: [1.19, 0.85], z: 3.90 } },
  gpt01:   { bankSlot: 0, kind: 'twin',      azDeg: 50, r: 1.145, z: 2.76, scale: 0.96, trim: 'chrome', tint: LASER,      nav: { azDeg: 86, r: 1.165, z: 2.58 } },
  silex:   { bankSlot: 0, kind: 'slit',      azDeg: 56, r: 0.89,  z: 2.30, scale: 0.88, trim: 'steel',  tint: LASER,      nav: { azDeg: 86, r: 0.91,  z: 2.15 } },
  nautil:  { bankSlot: 0, kind: 'twin',      azDeg: 48, r: 1.02,  z: 3.08, scale: 0.92, trim: 'copper', tint: WARM_XENON, nav: { azDeg: 86, r: 1.08,  z: 2.90 } },
  // ---- 2026-12-20 Forge (3) ----
  varden:  { bankSlot: 0, kind: 'twin',      azDeg: 58, r: 1.07,  z: 3.12, scale: 1.00, trim: 'steel',  tint: XENON,      nav: { azDeg: 88, r: 1.075, z: 2.90 } },
  helion:  { bankSlot: 0, kind: 'bar',       azDeg: 35, r: 1.24,  z: 3.34, scale: 0.88, wide: 1.02, trim: 'chrome', tint: LASER, nav: { azDeg: 40, r: 1.24, z: 3.10 } },
  korsak:  { bankSlot: 0, kind: 'caged',     azDeg: 86, r: 0.955, z: 2.44, scale: 0.96, trim: 'copper', tint: HALOGEN,    nav: { azDeg: 98, r: 0.96,  z: 2.18 } },
};

export function podLightSpec(podId: string): PodLightSpec {
  const s = HEADLIGHT_SPECS[podId];
  if (!s) throw new Error(`No headlight spec for pod "${podId}" – add it to HEADLIGHT_SPECS in src/game/podLights.ts`);
  return s;
}

interface ArchetypeMeta {
  /** Center Y of the lens above the engine skin (before `scale`). */
  cy: number;
  /** Lens Z relative to mount `z` (before `scale`). */
  lz: number;
  /** Aperture width & height (before `scale` and `wide`). */
  w: number;
  h: number;
  /** Housing length (before `scale`). */
  depth: number;
  optics: 1 | 2 | 4;
  shape: 0 | 1;
}

const META: Record<HeadlightKind, ArchetypeMeta> = {
  projector: { cy: 0.125, lz: 0.145, w: 0.175, h: 0.175, depth: 0.34, optics: 1, shape: 0 },
  twin:      { cy: 0.115, lz: 0.135, w: 0.33,  h: 0.145, depth: 0.31, optics: 2, shape: 0 },
  caged:     { cy: 0.135, lz: 0.125, w: 0.27,  h: 0.155, depth: 0.29, optics: 1, shape: 1 },
  bar:       { cy: 0.068, lz: 0.105, w: 0.44,  h: 0.088, depth: 0.24, optics: 4, shape: 1 },
  slit:      { cy: 0.095, lz: 0.13,  w: 0.30,  h: 0.092, depth: 0.32, optics: 2, shape: 1 },
};

const DEG = Math.PI / 180;
const HALF = Math.PI / 2;

function seatPose(
  side: -1 | 1,
  azDeg: number | undefined,
  r: number | undefined,
  xy: [number, number] | undefined,
  rollDeg: number | undefined,
  z: number,
): { x: number; y: number; z: number; roll: number; nx: number; ny: number } {
  if (xy) {
    const roll = -side * (rollDeg ?? 0) * DEG;
    return { x: side * xy[0], y: xy[1], z, roll, nx: -Math.sin(roll), ny: Math.cos(roll) };
  }
  const a = side * (azDeg ?? 45) * DEG;
  const rad = r ?? 1;
  const nx = Math.sin(a), ny = Math.cos(a);
  return { x: nx * rad, y: ny * rad, z, roll: -a, nx, ny };
}

/** Computes the exact body-space headlight & nav-marker sockets for one side's engine bank. */
export function resolveBankLightSockets(
  podId: string,
  side: -1 | 1,
  mounts: { em: { x: number; y: number; z: number }; index: number }[],
): { head: LightSocket; nav: LightSocket; headLocal: THREE.Matrix4; navLocal: THREE.Matrix4; headSlot: number; navSlot: number } {
  const sp = podLightSpec(podId);
  const meta = META[sp.kind];
  const sc = sp.scale, wd = sp.wide ?? 1;
  const headSlot = Math.min(mounts.length - 1, sp.bankSlot);
  const hm = mounts[headSlot];
  const hp = seatPose(side, sp.azDeg, sp.r, sp.xy, sp.rollDeg, sp.z);
  const headLocal = M4.trs(hp.x, hp.y, hp.z, 0, 0, hp.roll);
  const seat = new THREE.Vector3(hm.em.x + hp.x, hm.em.y + hp.y, hm.em.z + hp.z);
  const pos = new THREE.Vector3(
    seat.x + hp.nx * meta.cy * sc,
    seat.y + hp.ny * meta.cy * sc,
    seat.z + meta.lz * sc,
  );
  const head: LightSocket = {
    side, engine: hm.index, pos, seat, roll: hp.roll,
    w: meta.w * sc * wd, h: meta.h * sc, optics: meta.optics, shape: meta.shape,
    depth: meta.depth * sc, tint: sp.tint,
  };

  const navSlot = Math.min(mounts.length - 1, sp.nav.slot ?? sp.bankSlot);
  const nm = mounts[navSlot];
  const isCartNav = !!sp.nav.xy;
  const np = seatPose(side, sp.nav.azDeg, sp.nav.r, sp.nav.xy, isCartNav ? 90 : undefined, sp.nav.z);
  // On Vanta the nav marker rides just outboard of the dorsal claw spine center so L/R remain distinct
  const navShiftX = podId === 'vanta' ? side * 0.14 : 0;
  const navLocal = M4.trs(np.x + navShiftX, np.y, np.z, 0, 0, np.roll);
  const nSeat = new THREE.Vector3(nm.em.x + np.x + navShiftX, nm.em.y + np.y, nm.em.z + np.z);
  const nPos = new THREE.Vector3(nSeat.x + np.nx * 0.028, nSeat.y + np.ny * 0.028, nSeat.z);
  const nav: LightSocket = {
    side, engine: nm.index, pos: nPos, seat: nSeat, roll: np.roll,
    w: 0.05, h: 0.024, optics: 1, shape: 1, depth: 0.16,
    tint: side < 0 ? [0.25, 2.6, 0.5] : [2.8, 0.22, 0.16],
  };
  return { head, nav, headLocal, navLocal, headSlot, navSlot };
}

/** Builds a sculpted, machined 3D headlight housing (local origin = engine skin, +Y = outward, +Z = forward).
 *  Uses only existing bank material buckets (`dark`, `steel`, `chrome`, optional `copper`) -> 0 extra draw calls! */
export function buildHeadlightHousing(
  spec: PodLightSpec,
  seg: number,
  hasKey: (k: MatKey) => boolean,
): Map<MatKey, THREE.BufferGeometry> {
  const pb = new PartBuilder();
  const hi = seg >= 28, ultra = seg >= 40;
  const sc = spec.scale, wd = spec.wide ?? 1;
  const meta = META[spec.kind];
  const pick = (k: MatKey): MatKey => hasKey(k) ? k : hasKey('steel') ? 'steel' : 'dark';
  const dark: MatKey = 'dark';
  const steel = pick('steel');
  const chrome = pick('chrome');
  const trim = pick(spec.trim);
  const S = (m: THREE.Matrix4) => M4.trs(0, 0, 0, 0, 0, 0, sc, sc, sc).multiply(m);
  const cy = meta.cy, lz = meta.lz;
  const rSeg = ultra ? 14 : hi ? 10 : 8;

  // Helper: recessed parabolic reflector bowl facing +Z (inner skin runs from back to front? lathe outer runs +Z,
  // so a flat-ish recessed dish + bright bezel ring stays strictly outward-facing toward +Z).
  const reflectorCup = (cx: number, r: number, zFront: number, depth: number) => {
    const cup = new THREE.CylinderGeometry(r * 0.94, r * 0.48, depth, rSeg, 1, true);
    cup.rotateX(HALF);
    // Flip to face inward/forward (+Z)
    const idx = cup.index!.array as Uint16Array | Uint32Array;
    for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; }
    cup.computeVertexNormals();
    pb.add(chrome, cup, S(M4.t(cx, cy, zFront - depth * 0.5)));
    // Dark projector optic bulb / Fresnel core in the back of the dish (reads like real glass in daylight)
    const back = new THREE.CircleGeometry(r * 0.52, rSeg);
    pb.add(chrome, back, S(M4.t(cx, cy, zFront - depth + 0.004)));
    const bulb = new THREE.SphereGeometry(r * 0.34, rSeg, 4, 0, Math.PI * 2, 0, HALF);
    bulb.rotateX(HALF);
    pb.add(dark, bulb, S(M4.t(cx, cy, zFront - depth * 0.85)));
  };

  if (spec.kind === 'projector') {
    // Contoured mounting pylon sunk 0.09 m into the engine barrel (zero gap on curved lathes)
    pb.add(dark, rbox(0.11, 0.16, 0.24, 0.01), S(M4.t(0, -0.01, -0.02)));
    pb.add(steel, rbox(0.145, 0.045, 0.27, 0.008), S(M4.t(0, 0.005, -0.02)));
    // Tapered bullet/teardrop pod barrel (profile runs -Z -> +Z for outward normals)
    const body = lathe(prof([
      [0.0, -0.19], [0.055, -0.175, 1], [0.092, -0.11], [0.106, 0.01, 1],
      [0.108, lz + 0.008, 1], [0.09, lz + 0.016, 1], [0.084, lz - 0.01],
    ]), rSeg, 0);
    pb.add(dark, body, S(M4.t(0, cy, 0)));
    // Machined front bezel ring + angled overhanging aero brow visor
    pb.add(trim, torus(0.098, 0.014, 5, rSeg), S(M4.t(0, cy, lz + 0.008)));
    // rotateX(-HALF) maps theta=0 (+Z) to +Y (upper overhanging aero brow visor)
    const brow = new THREE.CylinderGeometry(0.112, 0.112, 0.068, Math.max(6, rSeg >> 1), 1, true, -Math.PI * 0.42, Math.PI * 0.84);
    brow.rotateX(-HALF);
    pb.add(trim, brow, S(M4.trs(0, cy + 0.004, lz + 0.028, 0.16, 0, 0)));
    reflectorCup(0, 0.084, lz - 0.004, 0.052);
    if (hi) {
      for (const fz of [-0.09, -0.045]) pb.add(steel, torus(0.104, 0.007, 4, rSeg), S(M4.t(0, cy, fz)));
    }
  } else if (spec.kind === 'twin') {
    const w = 0.37 * wd, h = 0.175, d = 0.29;
    // Saddle foot sunk into engine skin + side gussets
    pb.add(dark, rbox(w * 0.78, 0.15, d * 0.82, 0.01), S(M4.t(0, -0.015, -0.02)));
    pb.add(steel, rbox(w * 0.88, 0.04, d * 0.88, 0.006), S(M4.t(0, 0.006, -0.02)));
    // Sculpted armored twin-barrel housing + overhanging upper brow + recessed front cavity
    pb.add(dark, rbox(w, h, d - 0.04, 0.022), S(M4.t(0, cy, -0.03)));
    pb.add(trim, rbox(w + 0.012, 0.028, 0.085, 0.006), S(M4.trs(0, cy + h * 0.47, lz - 0.005, 0.1, 0, 0)));
    pb.add(steel, rbox(0.024, h * 0.84, 0.055, 0.004), S(M4.t(0, cy, lz - 0.008)));
    for (const sx of [-1, 1]) {
      const bx = sx * 0.088 * wd;
      pb.add(dark, new THREE.CylinderGeometry(0.076, 0.08, 0.065, rSeg, 1, true).rotateX(HALF), S(M4.t(bx, cy, lz - 0.028)));
      pb.add(trim, torus(0.071, 0.011, 4, rSeg), S(M4.t(bx, cy, lz + 0.006)));
      reflectorCup(bx, 0.064, lz - 0.003, 0.042);
    }
    if (hi) {
      for (const sx of [-1, 1]) pb.add(steel, rbox(0.022, 0.09, 0.14, 0.004), S(M4.t(sx * (w * 0.5 + 0.006), cy - 0.01, -0.03)));
    }
  } else if (spec.kind === 'caged') {
    const w = 0.32 * wd, h = 0.20, d = 0.27;
    // Heavy bolted trunnion base + side yoke arms sunk deeply into the cowl
    pb.add(dark, rbox(w * 0.82, 0.16, 0.20, 0.01), S(M4.t(0, -0.02, -0.02)));
    for (const sx of [-1, 1]) {
      pb.add(steel, rbox(0.028, 0.18, 0.09, 0.005), S(M4.t(sx * (w * 0.5 + 0.012), cy * 0.55, -0.01)));
    }
    // Chunky armored rectangular floodlight body + beveled shroud walls (leaving recessed reflector cavity)
    pb.add(dark, rbox(w, h, d - 0.045, 0.016), S(M4.t(0, cy, -0.035)));
    pb.add(trim, rbox(w + 0.016, 0.028, 0.095, 0.005), S(M4.trs(0, cy + h * 0.48, lz - 0.002, 0.12, 0, 0))); // top hood
    pb.add(trim, rbox(w + 0.012, 0.024, 0.065, 0.004), S(M4.t(0, cy - h * 0.46, lz - 0.012))); // lower lip
    for (const sx of [-1, 1]) pb.add(trim, rbox(0.026, h, 0.072, 0.004), S(M4.t(sx * (w * 0.48), cy, lz - 0.008)));
    // Recessed chrome reflector plate + dark inner lens backing
    pb.add(chrome, rbox(w - 0.055, h - 0.052, 0.018, 0.003), S(M4.t(0, cy, lz - 0.024)));
    // Protective rock-guard cage bars in front of the lens (offset off-center so lens center ray stays clear!)
    for (const gy of [-0.038, 0.038]) {
      pb.add(steel, cyl(0.0065, 0.0065, w - 0.02, 5).rotateZ(HALF), S(M4.t(0, cy + gy, lz + 0.022)));
    }
    if (hi) {
      for (const gx of [-0.075 * wd, 0.075 * wd]) {
        pb.add(steel, cyl(0.006, 0.006, h - 0.02, 5), S(M4.t(gx, cy, lz + 0.022)));
      }
    }
  } else if (spec.kind === 'bar') {
    const w = 0.49 * wd, h = 0.118, d = 0.23;
    // Flush low-profile mounting skirt sunk into the flat deck / Venturi arch
    pb.add(dark, rbox(w * 0.92, 0.12, d * 0.88, 0.008), S(M4.t(0, -0.025, -0.015)));
    pb.add(dark, rbox(w, h, d - 0.03, 0.014), S(M4.t(0, cy, -0.022)));
    // Beveled top/bottom/side frame around recessed 4-cell LED/plasma trough
    pb.add(trim, rbox(w + 0.014, 0.02, 0.068, 0.004), S(M4.t(0, cy + h * 0.46, lz - 0.006)));
    pb.add(trim, rbox(w + 0.014, 0.018, 0.052, 0.004), S(M4.t(0, cy - h * 0.45, lz - 0.012)));
    for (const sx of [-1, 1]) pb.add(trim, rbox(0.024, h, 0.062, 0.004), S(M4.t(sx * (w * 0.485), cy, lz - 0.008)));
    pb.add(chrome, rbox(w - 0.048, h - 0.038, 0.014, 0.002), S(M4.t(0, cy, lz - 0.018)));
    if (hi) {
      // Optic-cell mullions sit behind the lens plane (z = lz - 0.004) so they frame the 4 cells cleanly
      for (const fx of [-0.25, 0, 0.25]) {
        pb.add(dark, rbox(0.012, h - 0.036, 0.022, 0.002), S(M4.t(fx * (w - 0.05), cy, lz - 0.008)));
      }
    }
  } else {
    // 'slit': sleek swept-back angular interceptor blade-lamp
    const w = 0.34 * wd, h = 0.125, d = 0.30;
    pb.add(dark, rbox(w * 0.72, 0.14, d * 0.78, 0.01), S(M4.t(0, -0.018, -0.03)));
    pb.add(dark, rbox(w, h, d - 0.04, 0.016), S(M4.trs(0, cy, -0.03, -0.06, 0, 0)));
    // Sharp overhanging visor blade + side cheeks
    pb.add(trim, rbox(w + 0.018, 0.022, 0.105, 0.004), S(M4.trs(0, cy + h * 0.46, lz - 0.002, 0.16, 0, 0)));
    pb.add(steel, rbox(w + 0.008, 0.018, 0.06, 0.003), S(M4.t(0, cy - h * 0.44, lz - 0.012)));
    for (const sx of [-1, 1]) pb.add(trim, rbox(0.024, h * 0.96, 0.075, 0.004), S(M4.trs(sx * (w * 0.48), cy, lz - 0.012, 0, -sx * 0.18, 0)));
    pb.add(chrome, rbox(w - 0.05, h - 0.042, 0.014, 0.002), S(M4.t(0, cy, lz - 0.018)));
    if (hi) pb.add(dark, rbox(0.018, h - 0.038, 0.024, 0.002), S(M4.t(0, cy, lz - 0.008)));
  }

  return pb.build() as Map<MatKey, THREE.BufferGeometry>;
}

/** Tiny flush dark-metal fairing bezel for the outboard port/starboard navigation marker (local +Y = outward). */
export function buildNavBezel(): Map<MatKey, THREE.BufferGeometry> {
  const pb = new PartBuilder();
  pb.add('dark', rbox(0.062, 0.068, 0.21, 0.012), M4.t(0, -0.008, 0));
  return pb.build() as Map<MatKey, THREE.BufferGeometry>;
}
