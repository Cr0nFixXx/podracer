// ===== Conservative Horizon Culling & Tunnel-Portal Occlusion Culling (2026-12-22) =====
// Pure, Node-testable (imports only `three` + track types; no `three/webgpu`, TSL or DOM).
// Works identically on WebGPU and WebGL2, in solo and splitscreen, and preserves shadows via layers:
//  - Main cameras see layer 0 only.
//  - Sun shadow cameras (single map + CSM cascades) enable `SUN_SHADOW_LAYER` (21) alongside layer 0.
//  - Local `RaceLights` shadow cameras render `LOCAL_SHADOW_LAYER` (22) only (wired in step 2B).
//  - `LakeMirror` uses `MIRROR_LAYER` (23, untouched).
// Occluded meshes are NEVER hidden via `mesh.visible = false` (which belongs to distance/LOD managers);
// instead layer 0 is disabled and `SUN_SHADOW_LAYER` is enabled when the mesh must still cast sun shadows.
import * as THREE from 'three';
import { DS, TUNNEL_SHOULDER, tunnelCeiling, type Path, type Sample, type TrackData } from './trackBuilder';

/** Layer rendered by sun shadow cameras (single map + CSM) in addition to layer 0, skipped by main cameras. */
export const SUN_SHADOW_LAYER = 21;
/** Layer rendered exclusively by the two local `RaceLights` spotlight shadow maps. */
export const LOCAL_SHADOW_LAYER = 22;

export type CullKind = 'exterior' | 'track' | 'tunnel' | 'sealedOnly';

export interface CullStats {
  enabled: boolean;
  total: number;
  tested: number;
  frustumOut: number;
  horizonCulled: number;
  portalCulled: number;
  shadowKept: number;
  culledTris: number;
  rivalsCulled: number;
  inTunnel: boolean;
  portals: number;
  ms: number;
}

export interface CullHint {
  pathId?: number;
  idx?: number;
  upper?: boolean;
  /** Exact terrain height under the camera (if camera is below it, 2.5D terrain horizon culling is skipped). */
  groundY?: number;
  /** True when the camera is inside a non-opaque sunken tube (e.g. glass sea tube or zero-G tube). */
  skipHorizon?: boolean;
  /** Sun-shadow reach (m) for keeping occluded shadow casters on `SUN_SHADOW_LAYER`. */
  shadowReach?: number;
}

/** Toggle layer-0 visibility while preserving `MIRROR_LAYER`, `LOCAL_SHADOW_LAYER`, and `obj.visible`. */
export function setMeshOccluded(obj: THREE.Object3D, occluded: boolean, keepSunShadow: boolean) {
  const L = obj.layers;
  if (occluded) {
    L.disable(0);
    if (keepSunShadow) L.enable(SUN_SHADOW_LAYER); else L.disable(SUN_SHADOW_LAYER);
  } else {
    L.enable(0);
    L.disable(SUN_SHADOW_LAYER);
  }
}

// ===================== 1. Conservative Min-Height Terrain Grid =====================

const TERRAIN_SAFETY = 2.2; // metres subtracted from every cell's exact minimum rendered height
const SLOPE_EPS = 0.014;    // extra conservative elevation-slope margin (~0.8°)
const BOX_TOP_PAD = 1.6;    // metres added to candidate AABB max.y (covers road micro-displacement/sway)
const NO_H = -1e9;

/**
 * 2D grid storing a strict lower bound on the rendered terrain height across each `(cell × cell)` square.
 * Built either from the exact `17×17` quadtree terrain leaves (`stampLeaf`, zero extra `heightAt` calls)
 * or from a sampler function (`fromSampler`, for Node unit tests).
 */
export class MinHeightGrid {
  readonly x0: number;
  readonly z0: number;
  readonly cell: number;
  readonly nx: number;
  readonly nz: number;
  readonly data: Float32Array;
  private readonly touched: Uint8Array;

  constructor(minX: number, minZ: number, maxX: number, maxZ: number, cell: number) {
    this.x0 = minX;
    this.z0 = minZ;
    this.cell = Math.max(8, cell);
    this.nx = Math.max(1, Math.ceil((maxX - minX) / this.cell));
    this.nz = Math.max(1, Math.ceil((maxZ - minZ) / this.cell));
    this.data = new Float32Array(this.nx * this.nz).fill(1e9);
    this.touched = new Uint8Array(this.nx * this.nz);
  }

  /** Stamp a single quadtree terrain leaf (`(R+1)×(R+1)` vertices at the start of `pos`, `R = 16`). */
  stampLeaf(lx0: number, lz0: number, sz: number, pos: ArrayLike<number>, R = 16) {
    const inv = 1 / this.cell, nx = this.nx, nz = this.nz;
    const x1 = lx0 + sz, z1 = lz0 + sz;
    if (x1 <= this.x0 || lx0 >= this.x0 + nx * this.cell || z1 <= this.z0 || lz0 >= this.z0 + nz * this.cell) return;
    const n = R + 1, c = sz / R, d = this.data, t = this.touched;
    for (let j = 0; j < R; j++) {
      const qz0 = lz0 + j * c, qz1 = qz0 + c;
      const gz0 = Math.max(0, Math.floor((qz0 - this.z0) * inv));
      const gz1 = Math.min(nz - 1, Math.floor((qz1 - this.z0) * inv));
      if (gz0 > gz1) continue;
      const r0 = j * n, r1 = r0 + n;
      for (let i = 0; i < R; i++) {
        const qx0 = lx0 + i * c, qx1 = qx0 + c;
        const gx0 = Math.max(0, Math.floor((qx0 - this.x0) * inv));
        const gx1 = Math.min(nx - 1, Math.floor((qx1 - this.x0) * inv));
        if (gx0 > gx1) continue;
        const h00 = pos[(r0 + i) * 3 + 1], h10 = pos[(r0 + i + 1) * 3 + 1];
        const h01 = pos[(r1 + i) * 3 + 1], h11 = pos[(r1 + i + 1) * 3 + 1];
        const qMin = Math.min(h00, h10, h01, h11);
        for (let gz = gz0; gz <= gz1; gz++) {
          const row = gz * nx;
          for (let gx = gx0; gx <= gx1; gx++) {
            const k = row + gx;
            if (qMin < d[k]) d[k] = qMin;
            t[k] = 1;
          }
        }
      }
    }
  }

  /** Carve all non-bridge road corridors downward so a narrow road slot can never be falsely bridged. */
  carveTrack(td: TrackData) {
    const inv = 1 / this.cell, nx = this.nx, nz = this.nz, d = this.data;
    for (const p of td.paths) {
      const S = p.samples;
      for (let i = 0; i < S.length; i += 2) {
        const s = S[i];
        if (s.bridge) continue;
        const rad = s.hw + (s.caveW ?? 0) + 10;
        const yLow = s.y - Math.abs(s.bank) * s.hw - 4;
        const gx0 = Math.max(0, Math.floor((s.x - rad - this.x0) * inv));
        const gx1 = Math.min(nx - 1, Math.floor((s.x + rad - this.x0) * inv));
        const gz0 = Math.max(0, Math.floor((s.z - rad - this.z0) * inv));
        const gz1 = Math.min(nz - 1, Math.floor((s.z + rad - this.z0) * inv));
        for (let gz = gz0; gz <= gz1; gz++) {
          const row = gz * nx;
          for (let gx = gx0; gx <= gx1; gx++) {
            const k = row + gx;
            if (yLow < d[k]) d[k] = yLow;
          }
        }
      }
    }
  }

  /** Replace untouched cells with `NO_H` and subtract the safety margin. Call once after stamping. */
  finalize(safety = TERRAIN_SAFETY) {
    const d = this.data, t = this.touched;
    for (let i = 0; i < d.length; i++) d[i] = t[i] ? d[i] - safety : NO_H;
  }

  /** Helper for unit tests / fallback: sample 4 corners + centre per cell and apply 1-cell min-erosion. */
  static fromSampler(minX: number, minZ: number, maxX: number, maxZ: number, cell: number, fn: (x: number, z: number) => number, erode = false, safety = TERRAIN_SAFETY): MinHeightGrid {
    const g = new MinHeightGrid(minX, minZ, maxX, maxZ, cell);
    const { nx, nz, x0, z0, cell: c } = g;
    const raw = new Float32Array(nx * nz);
    for (let gz = 0; gz < nz; gz++) {
      const za = z0 + gz * c, zb = za + c, zm = za + c * 0.5;
      for (let gx = 0; gx < nx; gx++) {
        const xa = x0 + gx * c, xb = xa + c, xm = xa + c * 0.5;
        raw[gz * nx + gx] = Math.min(fn(xa, za), fn(xb, za), fn(xa, zb), fn(xb, zb), fn(xm, zm));
      }
    }
    for (let gz = 0; gz < nz; gz++) for (let gx = 0; gx < nx; gx++) {
      let m = raw[gz * nx + gx];
      if (erode) {
        for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
          const ix = gx + dx, iz = gz + dz;
          if (ix < 0 || ix >= nx || iz < 0 || iz >= nz) { m = NO_H; continue; }
          if (raw[iz * nx + ix] < m) m = raw[iz * nx + ix];
        }
      }
      g.data[gz * nx + gx] = m <= NO_H * 0.5 ? NO_H : m - safety;
      g.touched[gz * nx + gx] = m <= NO_H * 0.5 ? 0 : 1;
    }
    return g;
  }

  /** Conservative minimum over the grid cells covering the line segment `(ax, az) → (bx, bz)`. */
  minOnSegment(ax: number, az: number, bx: number, bz: number): number {
    const inv = 1 / this.cell;
    const iax = Math.floor((ax - this.x0) * inv), iaz = Math.floor((az - this.z0) * inv);
    const ibx = Math.floor((bx - this.x0) * inv), ibz = Math.floor((bz - this.z0) * inv);
    const gx0 = iax < ibx ? iax : ibx, gx1 = iax > ibx ? iax : ibx;
    const gz0 = iaz < ibz ? iaz : ibz, gz1 = iaz > ibz ? iaz : ibz;
    if (gx0 < 0 || gx1 >= this.nx || gz0 < 0 || gz1 >= this.nz) return NO_H;
    let m = 1e9;
    const d = this.data, nx = this.nx;
    for (let gz = gz0; gz <= gz1; gz++) {
      const row = gz * nx;
      for (let gx = gx0; gx <= gx1; gx++) {
        const v = d[row + gx];
        if (v < m) m = v;
      }
    }
    return m;
  }
}

// ===================== 2. Canyon-Wall Occluder Polylines =====================

/** Packed SoA-like contiguous opaque canyon-wall polyline (8 floats per vertex: bx, bz, rx, rz, nx, nz, yBot, yTop). */
export interface WallChain {
  count: number;
  v: Float32Array;
  minX: number; minZ: number; maxX: number; maxZ: number;
}

const WALL_STRIDE = 8;
const WALL_MAX_DIST = 720;

const wallOk = (s: Sample, side: -1 | 1): number => {
  const open = side > 0 ? s.openR : s.openL;
  const rock = side > 0 ? s.rockR : s.rockL;
  const H = side > 0 ? s.hR : s.hL;
  if (H < 8 || open || rock || s.gap || s.bridge || s.lake || s.underpass || s.roof > 0 || s.tun === 3) return 0;
  return H;
};

/** Extract contiguous solid canyon-wall polylines matching `world.ts`'s `okW` + `cliffProf` (rim lean `0.6 * H`). */
export function buildWallChains(td: TrackData, step = 4): WallChain[] {
  const out: WallChain[] = [];
  const pushChain = (buf: number[]) => {
    const count = buf.length / WALL_STRIDE;
    if (count < 3) return;
    let minX = 1e9, minZ = 1e9, maxX = -1e9, maxZ = -1e9;
    for (let i = 0; i < buf.length; i += WALL_STRIDE) {
      const bx = buf[i], bz = buf[i + 1], rx = buf[i + 2], rz = buf[i + 3];
      if (bx < minX) minX = bx; if (rx < minX) minX = rx;
      if (bx > maxX) maxX = bx; if (rx > maxX) maxX = rx;
      if (bz < minZ) minZ = bz; if (rz < minZ) minZ = rz;
      if (bz > maxZ) maxZ = bz; if (rz > maxZ) maxZ = rz;
    }
    out.push({ count, v: new Float32Array(buf), minX, minZ, maxX, maxZ });
  };
  for (const path of td.paths) {
    const S = path.samples, n = S.length;
    for (const side of [-1, 1] as const) {
      let buf: number[] = [];
      let i = 0;
      while (i < n) {
        const H0 = wallOk(S[i], side);
        if (!H0) { if (buf.length) { pushChain(buf); buf = []; } i++; continue; }
        // Advance conservatively: verify every intermediate sample between the previous vertex and `i` is also solid
        const s = S[i];
        const ex = s.x + s.rx * side * s.hw, ez = s.z + s.rz * side * s.hw;
        const ey = s.y + s.ramp - side * s.hw * s.bank + 0.16;
        // Conservative rim: pushed outward past max crag/fault (+4.0 m) and lowered by 2.2 m below actual rim
        const latFar = 0.6 + 0.6 * H0 + 4.0;
        buf.push(ex, ez, ex + s.rx * side * latFar, ez + s.rz * side * latFar, -s.rx * side, -s.rz * side, ey - 0.5, ey - 1.15 + H0 - 2.2);
        let next = Math.min(n - 1, i + step);
        if (next === i) break;
        let minTop = ey - 1.15 + H0 - 2.2, broken = -1;
        for (let k = i + 1; k <= next; k++) {
          const hk = wallOk(S[k], side);
          if (!hk) { broken = k; break; }
          const sk = S[k], eyk = sk.y + sk.ramp - side * sk.hw * sk.bank + 0.16;
          const tk = eyk - 1.15 + hk - 2.2;
          if (tk < minTop) minTop = tk;
        }
        if (broken >= 0) {
          // Close cleanly at the last valid sample before the break
          const last = broken - 1;
          if (last > i) {
            const sl = S[last], hl = wallOk(sl, side);
            const lx = sl.x + sl.rx * side * sl.hw, lz = sl.z + sl.rz * side * sl.hw;
            const ly = sl.y + sl.ramp - side * sl.hw * sl.bank + 0.16;
            const lf = 0.6 + 0.6 * hl + 4.0;
            buf[buf.length - 1] = Math.min(buf[buf.length - 1], minTop);
            buf.push(lx, lz, lx + sl.rx * side * lf, lz + sl.rz * side * lf, -sl.rx * side, -sl.rz * side, ly - 0.5, Math.min(minTop, ly - 1.15 + hl - 2.2));
          }
          pushChain(buf); buf = [];
          i = broken + 1;
        } else {
          buf[buf.length - 1] = Math.min(buf[buf.length - 1], minTop);
          i = next;
        }
      }
      if (buf.length) pushChain(buf);
    }
  }
  return out;
}

// ===================== 3. Opaque Tunnel / Cave Portal Zones =====================

export interface PortalQuad {
  /** 4 world-space corners (12 floats: BL, BR, TR, TL) enclosing the entire vault opening with generous margin. */
  corners: Float32Array;
  cx: number; cy: number; cz: number;
  /** Outward-pointing unit normal (into the exterior world). */
  nx: number; ny: number; nz: number;
  pathId: number;
  idx: number;
  /** +1 if portal is at `run.b`, -1 if at `run.a`. */
  dir: 1 | -1;
}

export interface TunnelRun {
  pathId: number;
  a: number;
  b: number;
  isCaveBranch: boolean;
  /** Sample indices `[from, to]` along this run where a grouped cave branch opens into it. */
  junctions: [number, number][];
}

export interface TunnelZone {
  id: number;
  runs: TunnelRun[];
  portals: PortalQuad[];
  box: THREE.Box3;
  sealed: boolean;
}

interface VisiblePortal {
  minX: number; minY: number; maxX: number; maxY: number;
  cx: number; cy: number; cz: number;
  nx: number; ny: number; nz: number;
}

function sectionCorners(s: Sample, padW: number, padBot: number, padTop: number, out: Float32Array) {
  const W = s.hw + TUNNEL_SHOULDER + (s.caveW ?? 0) + padW;
  const y0 = s.y + s.ramp;
  const yL = y0 + W * s.bank, yR = y0 - W * s.bank;
  const lx = s.x - s.rx * W, lz = s.z - s.rz * W;
  const rx = s.x + s.rx * W, rz = s.z + s.rz * W;
  const top = s.roof + padTop;
  // BL, BR, TR, TL
  out[0] = lx; out[1] = yL - padBot; out[2] = lz;
  out[3] = rx; out[4] = yR - padBot; out[5] = rz;
  out[6] = rx; out[7] = yR + top;    out[8] = rz;
  out[9] = lx; out[10] = yL + top;   out[11] = lz;
}

function makePortal(path: Path, idx: number, dir: 1 | -1): PortalQuad {
  const s = path.samples[idx];
  const corners = new Float32Array(12);
  sectionCorners(s, 5.0, 4.0, 5.5, corners);
  const cx = (corners[0] + corners[3] + corners[6] + corners[9]) * 0.25;
  const cy = (corners[1] + corners[4] + corners[7] + corners[10]) * 0.25;
  const cz = (corners[2] + corners[5] + corners[8] + corners[11]) * 0.25;
  const tl = Math.hypot(s.tx, s.tz) || 1;
  return { corners, cx, cy, cz, nx: (s.tx / tl) * dir, ny: 0, nz: (s.tz / tl) * dir, pathId: path.id, idx, dir };
}

/** Build sealed opaque tunnel/cave zones (skips glass sea tubes `tun === 2`, groups `isCave` branches with their host cave). */
export function buildTunnelZones(td: TrackData): TunnelZone[] {
  const zones: TunnelZone[] = [];
  const rawRuns: { path: Path; a: number; b: number; box: THREE.Box3; hasGlassOrGap: boolean }[] = [];
  for (const path of td.paths) {
    const S = path.samples, n = S.length;
    let a0 = -1;
    for (let i = 0; i < n; i++) {
      const on = S[i].roof > 0;
      if (on && a0 < 0) a0 = i;
      if ((!on || i === n - 1) && a0 >= 0) {
        const b0 = on ? i : i - 1;
        if (b0 - a0 >= 8) {
          const box = new THREE.Box3();
          let bad = false;
          for (let k = a0; k <= b0; k++) {
            const s = S[k];
            if (s.tun === 2 || s.gap) bad = true;
            const W = s.hw + TUNNEL_SHOULDER + (s.caveW ?? 0) + 14;
            const bankH = Math.abs(s.bank) * W;
            const y = s.y + s.ramp;
            if (s.x - W < box.min.x) box.min.x = s.x - W;
            if (s.x + W > box.max.x) box.max.x = s.x + W;
            if (s.z - W < box.min.z) box.min.z = s.z - W;
            if (s.z + W > box.max.z) box.max.z = s.z + W;
            if (y - bankH - 12 < box.min.y) box.min.y = y - bankH - 12;
            if (y + bankH + s.roof + 14 > box.max.y) box.max.y = y + bankH + s.roof + 14;
          }
          rawRuns.push({ path, a: a0, b: b0, box, hasGlassOrGap: bad });
        }
        a0 = -1;
      }
    }
  }

  // Create one zone per non-cave-branch run, then attach `isCave` branch runs to their host main-path cave zone
  const mainZones: TunnelZone[] = [];
  for (const rr of rawRuns) {
    if (rr.path.isCave) continue;
    const z: TunnelZone = {
      id: zones.length,
      runs: [{ pathId: rr.path.id, a: rr.a, b: rr.b, isCaveBranch: false, junctions: [] }],
      portals: [makePortal(rr.path, rr.a, -1), makePortal(rr.path, rr.b, 1)],
      box: rr.box.clone(),
      sealed: !rr.hasGlassOrGap,
    };
    zones.push(z);
    if (rr.path.id === 0) mainZones.push(z);
  }

  for (const rr of rawRuns) {
    if (!rr.path.isCave) continue;
    const mf = rr.path.mainFrom, mt = rr.path.mainTo;
    const host = mainZones.find(z => {
      const r0 = z.runs[0];
      return (mf >= r0.a - 24 && mf <= r0.b + 24) || (mt >= r0.a - 24 && mt <= r0.b + 24);
    });
    if (!host) continue;
    const r0 = host.runs[0];
    if (rr.hasGlassOrGap || mf < r0.a || mt > r0.b) { host.sealed = false; continue; }
    // Mark junction spans generously on the host run and merge the branch's AABB
    r0.junctions.push([Math.max(r0.a, mf - 45), Math.min(r0.b, mf + 45)]);
    r0.junctions.push([Math.max(r0.a, mt - 45), Math.min(r0.b, mt + 45)]);
    host.runs.push({ pathId: rr.path.id, a: rr.a, b: rr.b, isCaveBranch: true, junctions: [[rr.a, rr.b]] });
    host.box.union(rr.box);
  }

  // Verify no ungrouped openL/openR side opening exists inside a sealed zone (e.g. an open-air shortcut)
  for (const z of zones) {
    if (!z.sealed) continue;
    for (const r of z.runs) {
      if (r.isCaveBranch) continue;
      const S = td.paths[r.pathId].samples;
      for (let k = r.a + 3; k <= r.b - 3; k++) {
        const s = S[k];
        if ((s.openL || s.openR) && !r.junctions.some(([ja, jb]) => k >= ja && k <= jb)) {
          z.sealed = false;
          break;
        }
      }
      if (!z.sealed) break;
    }
  }
  return zones.filter(z => z.sealed);
}

// ===================== 4. Polar Horizon + Portal Culler =====================

export const HORIZON_BINS = 192; // 1.875° per azimuth bin
export const HORIZON_RINGS = [40, 65, 95, 135, 185, 250, 330, 430, 560, 720, 920, 1180, 1500, 1900, 2450, 3200] as const;
const NR = HORIZON_RINGS.length;
const TAU = Math.PI * 2;
const BIN_ANG = TAU / HORIZON_BINS;
const INV_BIN = HORIZON_BINS / TAU;
const PORTAL_MARGIN = 10; // camera must be ≥ 10 m inside every exterior portal
const PORTAL_NDC_PAD = 0.025;

const BIN_COS = new Float64Array(HORIZON_BINS + 1);
const BIN_SIN = new Float64Array(HORIZON_BINS + 1);
for (let i = 0; i <= HORIZON_BINS; i++) {
  const a = i * BIN_ANG;
  BIN_COS[i] = Math.cos(a);
  BIN_SIN[i] = Math.sin(a);
}

const BOX_EDGES: readonly [number, number][] = [
  [0, 1], [1, 3], [3, 2], [2, 0],
  [4, 5], [5, 7], [7, 6], [6, 4],
  [0, 4], [1, 5], [2, 6], [3, 7],
];

const wrapBin = (b: number) => ((b % HORIZON_BINS) + HORIZON_BINS) % HORIZON_BINS;
const wrapPi = (a: number) => {
  let x = a;
  while (x > Math.PI) x -= TAU;
  while (x < -Math.PI) x += TAU;
  return x;
};

/** Smallest ring index whose radius is `>= d`, or -1 if beyond the outermost ring. */
function ringForOccluder(d: number): number {
  for (let r = 0; r < NR; r++) if (HORIZON_RINGS[r] >= d) return r;
  return -1;
}

/** Largest ring index whose radius is strictly `< d`, or -1 if `d <= HORIZON_RINGS[0]`. */
function ringForQuery(d: number): number {
  if (d <= HORIZON_RINGS[0]) return -1;
  let lo = 0, hi = NR - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (HORIZON_RINGS[mid] < d) lo = mid; else hi = mid - 1;
  }
  return lo;
}

/** Entry distance `t >= 0` of 2D ray `(ox, oz) + t * (dx, dz)` into AABB `[minX, maxX] × [minZ, maxZ]`, or `Infinity`. */
function rayBoxEnter2D(ox: number, oz: number, dx: number, dz: number, minX: number, minZ: number, maxX: number, maxZ: number): number {
  let tmin = 0, tmax = Infinity;
  if (Math.abs(dx) < 1e-12) {
    if (ox < minX || ox > maxX) return Infinity;
  } else {
    const inv = 1 / dx;
    let t1 = (minX - ox) * inv, t2 = (maxX - ox) * inv;
    if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
    if (t1 > tmin) tmin = t1;
    if (t2 < tmax) tmax = t2;
    if (tmin > tmax) return Infinity;
  }
  if (Math.abs(dz) < 1e-12) {
    if (oz < minZ || oz > maxZ) return Infinity;
  } else {
    const inv = 1 / dz;
    let t1 = (minZ - oz) * inv, t2 = (maxZ - oz) * inv;
    if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
    if (t1 > tmin) tmin = t1;
    if (t2 < tmax) tmax = t2;
    if (tmin > tmax) return Infinity;
  }
  return tmin;
}

interface CullEntry {
  obj: THREE.Object3D;
  box: THREE.Box3;
  kind: CullKind;
  tris: number;
  occluded: boolean;
}

function meshTris(obj: THREE.Object3D): number {
  const m = obj as THREE.Mesh;
  if (!m.isMesh || !m.geometry) return 0;
  const g = m.geometry;
  const base = (g.index ? g.index.count : (g.attributes.position?.count ?? 0)) / 3;
  const im = obj as THREE.InstancedMesh;
  return Math.round(base * (im.isInstancedMesh ? im.count : 1));
}

export class WorldCuller {
  enabled = true;
  readonly stats: CullStats = {
    enabled: true, total: 0, tested: 0, frustumOut: 0, horizonCulled: 0,
    portalCulled: 0, shadowKept: 0, culledTris: 0, rivalsCulled: 0,
    inTunnel: false, portals: 0, ms: 0,
  };
  readonly zones: TunnelZone[];
  readonly walls: WallChain[];
  readonly grid: MinHeightGrid | null;

  private readonly td: TrackData | null;
  private readonly entries: CullEntry[] = [];
  private readonly wallHor = new Float32Array(HORIZON_BINS * NR);
  private readonly horizon = new Float32Array(HORIZON_BINS * NR);
  private readonly binGen = new Uint32Array(HORIZON_BINS);
  private gen = 0;

  // Per-frame prepared camera state (zero allocations)
  private camX = 0; private camY = 0; private camZ = 0; private camNear = 0.8;
  private viewE: ArrayLike<number> = new THREE.Matrix4().elements;
  private projE: ArrayLike<number> = new THREE.Matrix4().elements;
  private readonly frustum = new THREE.Frustum();
  private readonly pvMat = new THREE.Matrix4();
  private readonly vBuf = new Float64Array(24); // up to 8 view-space vertices
  private readonly qBuf = new Float32Array(12); // scratch cross-section quad
  private readonly rectOut = new Float64Array(4); // [minX, minY, maxX, maxY]
  private readonly visPortals: VisiblePortal[] = [];
  private activeZone: TunnelZone | null = null;
  private horizonActive = false;
  private wasSealed = false;
  /** True on the frame the camera transitions out of a 0-portal sealed tunnel (caller refreshes far CSM cascade). */
  justUnsealed = false;

  constructor(td: TrackData | null, grid: MinHeightGrid | null, walls?: WallChain[], zones?: TunnelZone[]) {
    this.td = td;
    this.grid = grid;
    this.walls = walls ?? (td ? buildWallChains(td) : []);
    this.zones = zones ?? (td ? buildTunnelZones(td) : []);
  }

  /** Register a static `Mesh` / `InstancedMesh` (or `sealedOnly` dynamic exterior mesh). */
  register(obj: THREE.Object3D, kind: CullKind, explicitBox?: THREE.Box3) {
    let box: THREE.Box3;
    if (explicitBox) {
      box = explicitBox.clone();
    } else if (kind === 'sealedOnly') {
      box = new THREE.Box3();
    } else {
      obj.updateMatrixWorld(true);
      const im = obj as THREE.InstancedMesh;
      const m = obj as THREE.Mesh;
      if (im.isInstancedMesh) {
        if (!im.boundingBox) im.computeBoundingBox();
        if (!im.boundingBox || im.boundingBox.isEmpty()) return;
        box = im.boundingBox.clone().applyMatrix4(im.matrixWorld);
      } else if (m.isMesh && m.geometry) {
        if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
        if (!m.geometry.boundingBox || m.geometry.boundingBox.isEmpty()) return;
        box = m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld);
      } else {
        box = new THREE.Box3().setFromObject(obj);
        if (box.isEmpty()) return;
      }
    }
    this.entries.push({ obj, box, kind, tris: meshTris(obj), occluded: false });
    this.stats.total = this.entries.length;
  }

  /** Restore every registered mesh to layer 0 (used when toggling culling off or before warmup). */
  restoreAll() {
    for (let i = 0; i < this.entries.length; i++) {
      const e = this.entries[i];
      if (e.occluded) { setMeshOccluded(e.obj, false, false); e.occluded = false; }
    }
    this.activeZone = null;
    this.visPortals.length = 0;
    this.horizonActive = false;
    this.justUnsealed = this.wasSealed;
    this.wasSealed = false;
  }

  /** Project a 4-corner quad (12 floats) into NDC `[minX, minY, maxX, maxY]`, clipped against `depth = near`. */
  private projectQuad(corners: ArrayLike<number>, out: Float64Array): boolean {
    const ve = this.viewE, pe = this.projE, vb = this.vBuf, near = this.camNear;
    for (let i = 0; i < 4; i++) {
      const o = i * 3, x = corners[o], y = corners[o + 1], z = corners[o + 2];
      vb[o] = ve[0] * x + ve[4] * y + ve[8] * z + ve[12];
      vb[o + 1] = ve[1] * x + ve[5] * y + ve[9] * z + ve[13];
      vb[o + 2] = ve[2] * x + ve[6] * y + ve[10] * z + ve[14];
    }
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity, cnt = 0;
    const acc = (vx: number, vy: number, vz: number) => {
      const cw = pe[3] * vx + pe[7] * vy + pe[11] * vz + pe[15];
      if (cw <= 1e-5) return;
      const inv = 1 / cw;
      const nx = (pe[0] * vx + pe[4] * vy + pe[8] * vz + pe[12]) * inv;
      const ny = (pe[1] * vx + pe[5] * vy + pe[9] * vz + pe[13]) * inv;
      if (nx < minX) minX = nx; if (nx > maxX) maxX = nx;
      if (ny < minY) minY = ny; if (ny > maxY) maxY = ny;
      cnt++;
    };
    for (let i = 0; i < 4; i++) {
      const oi = i * 3, di = -vb[oi + 2];
      if (di >= near) acc(vb[oi], vb[oi + 1], vb[oi + 2]);
      const j = (i + 1) & 3, oj = j * 3, dj = -vb[oj + 2];
      if ((di >= near) !== (dj >= near)) {
        const t = (near - di) / (dj - di);
        acc(vb[oi] + (vb[oj] - vb[oi]) * t, vb[oi + 1] + (vb[oj + 1] - vb[oi + 1]) * t, -near);
      }
    }
    if (!cnt || maxX < -1 || minX > 1 || maxY < -1 || minY > 1) return false;
    out[0] = Math.max(-1, minX); out[1] = Math.max(-1, minY);
    out[2] = Math.min(1, maxX);  out[3] = Math.min(1, maxY);
    return true;
  }

  /** Project a world AABB (8 corners, 12 edges) into NDC, clipped against `depth = near`. */
  private projectBox(box: THREE.Box3, out: Float64Array): boolean {
    const ve = this.viewE, pe = this.projE, vb = this.vBuf, near = this.camNear;
    const mn = box.min, mx = box.max;
    for (let i = 0; i < 8; i++) {
      const x = (i & 1) ? mx.x : mn.x;
      const y = (i & 2) ? mx.y : mn.y;
      const z = (i & 4) ? mx.z : mn.z;
      const o = i * 3;
      vb[o] = ve[0] * x + ve[4] * y + ve[8] * z + ve[12];
      vb[o + 1] = ve[1] * x + ve[5] * y + ve[9] * z + ve[13];
      vb[o + 2] = ve[2] * x + ve[6] * y + ve[10] * z + ve[14];
    }
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity, cnt = 0;
    const acc = (vx: number, vy: number, vz: number) => {
      const cw = pe[3] * vx + pe[7] * vy + pe[11] * vz + pe[15];
      if (cw <= 1e-5) return;
      const inv = 1 / cw;
      const nx = (pe[0] * vx + pe[4] * vy + pe[8] * vz + pe[12]) * inv;
      const ny = (pe[1] * vx + pe[5] * vy + pe[9] * vz + pe[13]) * inv;
      if (nx < minX) minX = nx; if (nx > maxX) maxX = nx;
      if (ny < minY) minY = ny; if (ny > maxY) maxY = ny;
      cnt++;
    };
    for (let i = 0; i < 8; i++) {
      const o = i * 3;
      if (-vb[o + 2] >= near) acc(vb[o], vb[o + 1], vb[o + 2]);
    }
    if (cnt < 8) {
      for (let e = 0; e < 12; e++) {
        const oi = BOX_EDGES[e][0] * 3, oj = BOX_EDGES[e][1] * 3;
        const di = -vb[oi + 2], dj = -vb[oj + 2];
        if ((di >= near) !== (dj >= near)) {
          const t = (near - di) / (dj - di);
          acc(vb[oi] + (vb[oj] - vb[oi]) * t, vb[oi + 1] + (vb[oj + 1] - vb[oi + 1]) * t, -near);
        }
      }
    }
    if (!cnt || maxX < -1 || minX > 1 || maxY < -1 || minY > 1) return false;
    out[0] = Math.max(-1, minX); out[1] = Math.max(-1, minY);
    out[2] = Math.min(1, maxX);  out[3] = Math.min(1, maxY);
    return true;
  }

  /** Detect if `(camX, camY, camZ)` sits strictly inside a sealed opaque `TunnelZone`. */
  private findActiveTunnel(hint?: CullHint): { zone: TunnelZone; run: TunnelRun; idx: number } | null {
    const td = this.td;
    if (!td || !this.zones.length) return null;
    const cx = this.camX, cy = this.camY, cz = this.camZ;
    const checkSample = (zone: TunnelZone, run: TunnelRun, idx: number) => {
      const s = td.paths[run.pathId].samples[idx];
      if (!s || !(s.roof > 0) || s.tun === 2) return false;
      const dx = cx - s.x, dz = cz - s.z;
      const along = Math.abs(dx * s.tx + dz * s.tz);
      if (along > DS * 2.5) return false;
      const lat = dx * s.rx + dz * s.rz;
      const halfW = s.hw + TUNNEL_SHOULDER + (s.caveW ?? 0) - 2.2;
      if (Math.abs(lat) >= halfW) return false;
      const roadY = s.y + s.ramp - lat * s.bank;
      if (cy <= roadY + 0.5 || cy >= roadY + tunnelCeiling(s, lat) - 1.2) return false;
      if (!run.isCaveBranch) {
        if ((idx - run.a) * DS < PORTAL_MARGIN || (run.b - idx) * DS < PORTAL_MARGIN) return false;
      }
      // Also ensure the camera is at least PORTAL_MARGIN inward of every exterior portal plane of this zone
      for (let i = 0; i < zone.portals.length; i++) {
        const p = zone.portals[i];
        const pd2 = (cx - p.cx) ** 2 + (cz - p.cz) ** 2;
        if (pd2 < (PORTAL_MARGIN + 2) ** 2) return false;
      }
      return true;
    };

    for (let zi = 0; zi < this.zones.length; zi++) {
      const z = this.zones[zi];
      if (cx < z.box.min.x || cx > z.box.max.x || cy < z.box.min.y || cy > z.box.max.y || cz < z.box.min.z || cz > z.box.max.z) continue;
      for (let ri = 0; ri < z.runs.length; ri++) {
        const r = z.runs[ri], S = td.paths[r.pathId].samples;
        let lo = r.a, hi = r.b;
        if (hint?.pathId === r.pathId && hint.idx !== undefined && hint.idx >= r.a - 30 && hint.idx <= r.b + 30) {
          lo = Math.max(r.a, hint.idx - 28); hi = Math.min(r.b, hint.idx + 28);
        }
        let best = -1, bd = 1e12;
        const step = hi - lo > 80 ? 4 : 1;
        for (let k = lo; k <= hi; k += step) {
          const s = S[k], d2 = (s.x - cx) ** 2 + (s.z - cz) ** 2;
          if (d2 < bd) { bd = d2; best = k; }
        }
        if (best < 0) continue;
        if (step > 1) {
          const b0 = Math.max(r.a, best - 4), b1 = Math.min(r.b, best + 4);
          for (let k = b0; k <= b1; k++) {
            const s = S[k], d2 = (s.x - cx) ** 2 + (s.z - cz) ** 2;
            if (d2 < bd) { bd = d2; best = k; }
          }
        }
        if (checkSample(z, r, best)) return { zone: z, run: r, idx: best };
      }
    }
    return null;
  }

  /** Compute conservative NDC rectangles of all exterior portals visible from inside `hit`. */
  private buildVisiblePortals(hit: { zone: TunnelZone; run: TunnelRun; idx: number }) {
    this.visPortals.length = 0;
    const td = this.td!;
    const { zone, run, idx } = hit;
    const ro = this.rectOut, qb = this.qBuf;
    const inJunction = (r: TunnelRun, k: number) => {
      for (let j = 0; j < r.junctions.length; j++) if (k >= r.junctions[j][0] && k <= r.junctions[j][1]) return true;
      return false;
    };
    for (let pi = 0; pi < zone.portals.length; pi++) {
      const p = zone.portals[pi];
      if (!this.projectQuad(p.corners, ro)) continue;
      let minX = ro[0], minY = ro[1], maxX = ro[2], maxY = ro[3];
      let alive = true;

      // Luebke-Georges portal-sequence clipping along unbranched intermediate cross-sections:
      // every straight ray exiting `p` must pass through every unbranched cross-section between the camera and `p`
      // (and, if the camera sits in a cave branch, through every unbranched neck section next to `p`!).
      const pRun = zone.runs.find(r => r.pathId === p.pathId)!;
      const S = td.paths[p.pathId].samples;
      const clipAt = (k: number) => {
        sectionCorners(S[k], 5.5, 4.5, 6.0, qb);
        if (!this.projectQuad(qb, ro)) { alive = false; return; }
        if (ro[0] > minX) minX = ro[0];
        if (ro[1] > minY) minY = ro[1];
        if (ro[2] < maxX) maxX = ro[2];
        if (ro[3] < maxY) maxY = ro[3];
        if (minX >= maxX || minY >= maxY) alive = false;
      };
      if (run.pathId === p.pathId && !run.isCaveBranch) {
        const dir = p.idx > idx ? 1 : -1;
        // Walk from 16 m ahead of the camera toward `p.idx`, skipping any branched span where a ray could detour
        if (!pRun.junctions.length) {
          for (let k = idx + dir * 8; alive && (dir > 0 ? k < p.idx - 4 : k > p.idx + 4); k += dir * 10) clipAt(k);
        } else {
          // Prefix from camera until the first junction
          for (let k = idx + dir * 8; alive && (dir > 0 ? k < p.idx - 4 : k > p.idx + 4); k += dir * 10) {
            if (inJunction(pRun, k)) break;
            clipAt(k);
          }
          // Suffix from portal inward until the last junction
          for (let k = p.idx - dir * 8; alive && (dir > 0 ? k > idx + 8 : k < idx - 8); k -= dir * 10) {
            if (inJunction(pRun, k)) break;
            clipAt(k);
          }
        }
      } else if (pRun) {
        // Camera is in a connected cave branch: any ray to exterior portal `p` still passes through `p`'s unbranched neck
        const dir = p.dir; // +1 at b, -1 at a
        for (let k = p.idx - dir * 8; alive && k > pRun.a + 4 && k < pRun.b - 4; k -= dir * 10) {
          if (inJunction(pRun, k)) break;
          clipAt(k);
        }
      }

      if (alive) {
        this.visPortals.push({
          minX: Math.max(-1, minX - PORTAL_NDC_PAD), minY: Math.max(-1, minY - PORTAL_NDC_PAD),
          maxX: Math.min(1, maxX + PORTAL_NDC_PAD),  maxY: Math.min(1, maxY + PORTAL_NDC_PAD),
          cx: p.cx, cy: p.cy, cz: p.cz, nx: p.nx, ny: p.ny, nz: p.nz,
        });
      }
    }
  }

  /** Rasterize nearby front-facing canyon-wall polylines into `wallHor` with zero joint gaps and conservative end trim. */
  private rasterizeWalls() {
    const wh = this.wallHor;
    wh.fill(NO_H);
    const cx = this.camX, cy = this.camY, cz = this.camZ;
    const commit = (b: number, slope: number, dist: number) => {
      const ri = ringForOccluder(dist);
      if (ri < 0) return;
      const k = wrapBin(b) * NR + ri;
      if (slope > wh[k]) wh[k] = slope;
    };

    for (let ci = 0; ci < this.walls.length; ci++) {
      const ch = this.walls[ci];
      if (cx < ch.minX - WALL_MAX_DIST || cx > ch.maxX + WALL_MAX_DIST || cz < ch.minZ - WALL_MAX_DIST || cz > ch.maxZ + WALL_MAX_DIST) continue;
      const v = ch.v, n = ch.count;
      let prevOk = false, prevU = 0, prevSlope = NO_H, prevDist = 0;
      let dir = 0; // +1 increasing u, -1 decreasing u
      let startB = 0, curB = 0, curSlope = 1e9, curDist = 0, havePending = false;
      let pendB = 0, pendSlope = NO_H, pendDist = 0;

      // Delay committing the latest completed bin by 1 so the last bin of every monotone run is trimmed (end-lean safety),
      // and skip the very first completed bin (`b === startB`) for the same reason!
      const emitBin = (b: number, sl: number, ds: number) => {
        if (b === startB) return;
        if (havePending) commit(pendB, pendSlope, pendDist);
        pendB = b; pendSlope = sl; pendDist = ds; havePending = true;
      };
      const resetRun = () => { dir = 0; havePending = false; };

      for (let i = 0; i < n; i++) {
        const o = i * WALL_STRIDE;
        const bx = v[o], bz = v[o + 1], rx = v[o + 2], rz = v[o + 3];
        const nx = v[o + 4], nz = v[o + 5], yBot = v[o + 6], yTop = v[o + 7];
        const dbx = bx - cx, dbz = bz - cz;
        const front = (-dbx) * nx + (-dbz) * nz;
        if (front <= 2.0 || cy < yBot - 0.5) { prevOk = false; resetRun(); continue; }
        const drx = rx - cx, drz = rz - cz;
        const dFar2 = drx * drx + drz * drz;
        if (dFar2 > WALL_MAX_DIST * WALL_MAX_DIST || dFar2 < 16) { prevOk = false; resetRun(); continue; }
        const dFar = Math.sqrt(dFar2);
        const dNear = Math.max(4, Math.hypot(dbx, dbz));
        const dy = yTop - cy;
        const slope = dy >= 0 ? dy / dFar : dy / dNear;
        const ang = Math.atan2(drz, drx);
        if (!prevOk) {
          prevOk = true; prevU = ang * INV_BIN; prevSlope = slope; prevDist = dFar;
          continue;
        }
        const da = wrapPi(ang - prevU * BIN_ANG);
        if (Math.abs(da) > Math.PI * 0.45) {
          resetRun(); prevU = ang * INV_BIN; prevSlope = slope; prevDist = dFar;
          continue;
        }
        const u = prevU + da * INV_BIN;
        const du = u - prevU;
        const segSlope = slope < prevSlope ? slope : prevSlope;
        const segDist = dFar > prevDist ? dFar : prevDist;
        if (Math.abs(du) > 1e-6) {
          const sDir = du > 0 ? 1 : -1;
          if (sDir !== dir) {
            resetRun();
            dir = sDir;
            if (dir > 0) {
              startB = Math.ceil(prevU); curB = startB; curSlope = 1e9; curDist = 0;
            } else {
              startB = Math.floor(prevU) - 1; curB = startB; curSlope = 1e9; curDist = 0;
            }
          }
          if (dir > 0) {
            while (u >= curB + 1) {
              const sl = segSlope < curSlope ? segSlope : curSlope;
              const ds = segDist > curDist ? segDist : curDist;
              emitBin(curB, sl, ds);
              curB++; curSlope = 1e9; curDist = 0;
            }
            if (u > curB) {
              if (segSlope < curSlope) curSlope = segSlope;
              if (segDist > curDist) curDist = segDist;
            }
          } else {
            while (u <= curB) {
              const sl = segSlope < curSlope ? segSlope : curSlope;
              const ds = segDist > curDist ? segDist : curDist;
              emitBin(curB, sl, ds);
              curB--; curSlope = 1e9; curDist = 0;
            }
            if (u < curB + 1) {
              if (segSlope < curSlope) curSlope = segSlope;
              if (segDist > curDist) curDist = segDist;
            }
          }
        }
        prevU = u; prevSlope = slope; prevDist = dFar;
      }
      resetRun();
    }
  }

  /** Lazily build the prefix-max horizon slopes for azimuth bin `bi` (terrain + canyon walls). */
  private ensureBin(bi: number) {
    if (this.binGen[bi] === this.gen) return;
    this.binGen[bi] = this.gen;
    const base = bi * NR, hor = this.horizon, wh = this.wallHor, g = this.grid;
    const cx = this.camX, cy = this.camY, cz = this.camZ;
    const c0 = BIN_COS[bi], s0 = BIN_SIN[bi], c1 = BIN_COS[bi + 1], s1 = BIN_SIN[bi + 1];
    let best = NO_H;
    const sampleArc = (R: number) => {
      if (!g) return;
      const arc = R * BIN_ANG;
      const steps = arc <= g.cell * 0.65 ? 1 : Math.min(6, Math.ceil(arc / (g.cell * 0.65)));
      let hMin = 1e9;
      let px = cx + c0 * R, pz = cz + s0 * R;
      for (let k = 1; k <= steps; k++) {
        const t = k / steps;
        // Chord between bin edges at radius R (slightly inside R, so still strictly <= R!)
        const qx = cx + (c0 + (c1 - c0) * t) * R;
        const qz = cz + (s0 + (s1 - s0) * t) * R;
        const hm = g.minOnSegment(px, pz, qx, qz);
        if (hm < hMin) hMin = hm;
        if (hMin <= NO_H * 0.5) return;
        px = qx; pz = qz;
      }
      const dy = hMin - cy;
      // Note: chord midpoint radius is R * cos(BIN_ANG/2) ≈ 0.99986 * R; use exact conservative denominator
      const sl = dy >= 0 ? dy / R : dy / (R * 0.999);
      if (sl > best) best = sl;
    };
    let prevR = 0;
    for (let r = 0; r < NR; r++) {
      const R = HORIZON_RINGS[r];
      if (g) {
        if (r > 0 && R - prevR > g.cell * 1.6) sampleArc((prevR + R) * 0.5);
        sampleArc(R);
      }
      const ws = wh[base + r];
      if (ws > best) best = ws;
      hor[base + r] = best;
      prevR = R;
    }
  }

  /** Prepare the culler for one camera pose (call once per view before `isBoxOccluded` or via `apply`). */
  prepare(camera: THREE.PerspectiveCamera, hint?: CullHint) {
    camera.updateMatrixWorld();
    this.camX = camera.position.x; this.camY = camera.position.y; this.camZ = camera.position.z;
    this.camNear = Math.max(0.05, camera.near);
    this.viewE = camera.matrixWorldInverse.elements;
    this.projE = camera.projectionMatrix.elements;
    this.pvMat.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    this.frustum.setFromProjectionMatrix(this.pvMat);

    this.activeZone = null;
    this.visPortals.length = 0;
    this.horizonActive = false;

    const hit = hint?.upper ? null : this.findActiveTunnel(hint);
    if (hit) {
      this.activeZone = hit.zone;
      this.buildVisiblePortals(hit);
    } else if (!hint?.skipHorizon && (this.grid || this.walls.length > 0)) {
      const aboveGround = hint?.groundY === undefined || this.camY >= hint.groundY + 0.5;
      if (aboveGround) {
        this.horizonActive = true;
        this.gen = (this.gen + 1) >>> 0;
        if (this.gen === 0) { this.binGen.fill(0); this.gen = 1; }
        this.rasterizeWalls();
      }
    }
    const sealed = !!this.activeZone && this.visPortals.length === 0;
    this.justUnsealed = this.wasSealed && !sealed;
    this.wasSealed = sealed;
  }

  /** True when the camera is currently inside a sealed opaque tunnel with zero visible exterior portals. */
  get isSealed(): boolean { return !!this.activeZone && this.visPortals.length === 0; }

  /** True when `box` intersects the prepared camera frustum. */
  inFrustum(box: THREE.Box3): boolean { return this.frustum.intersectsBox(box); }

  /** Test whether `box` (already known or assumed in frustum) is occluded by the active tunnel's portals. */
  isPortalOccluded(box: THREE.Box3, kind: CullKind): boolean {
    const z = this.activeZone;
    if (!z) return false;
    if (kind === 'sealedOnly') return this.visPortals.length === 0;
    if (kind !== 'exterior' && box.intersectsBox(z.box)) return false;
    if (this.visPortals.length === 0) return true;
    const ro = this.rectOut;
    if (!this.projectBox(box, ro)) return true;
    const mn = box.min, mx = box.max;
    for (let i = 0; i < this.visPortals.length; i++) {
      const p = this.visPortals[i];
      if (ro[2] < p.minX || ro[0] > p.maxX || ro[3] < p.minY || ro[1] > p.maxY) continue;
      // Box must reach to or beyond the portal's outward plane (with 6 m margin for portal-rim geometry)
      const px = p.nx >= 0 ? mx.x : mn.x, pz = p.nz >= 0 ? mx.z : mn.z;
      if ((px - p.cx) * p.nx + (pz - p.cz) * p.nz > -6.0) return false;
    }
    return true;
  }

  /** Test whether `box` is strictly below the conservative 2.5D terrain + canyon-wall horizon across its full azimuth span. */
  isHorizonOccluded(box: THREE.Box3): boolean {
    if (!this.horizonActive) return false;
    const cx = this.camX, cy = this.camY, cz = this.camZ;
    const minX = box.min.x, maxX = box.max.x, minZ = box.min.z, maxZ = box.max.z;
    const qx = cx < minX ? minX : cx > maxX ? maxX : cx;
    const qz = cz < minZ ? minZ : cz > maxZ ? maxZ : cz;
    const qdx = qx - cx, qdz = qz - cz;
    const dMin2 = qdx * qdx + qdz * qdz;
    if (dMin2 <= HORIZON_RINGS[0] * HORIZON_RINGS[0]) return false;
    const dMin = Math.sqrt(dMin2);
    const aRef = Math.atan2(qdz, qdx);
    let daMin = 0, daMax = 0, dMax2 = dMin2;
    for (let c = 0; c < 4; c++) {
      const kx = (c & 1) ? maxX : minX, kz = (c & 2) ? maxZ : minZ;
      const dx = kx - cx, dz = kz - cz;
      const d2 = dx * dx + dz * dz;
      if (d2 > dMax2) dMax2 = d2;
      const da = wrapPi(Math.atan2(dz, dx) - aRef);
      if (da < daMin) daMin = da;
      if (da > daMax) daMax = da;
    }
    const b0 = Math.floor((aRef + daMin) * INV_BIN);
    const b1 = Math.floor((aRef + daMax) * INV_BIN);
    if (b1 - b0 >= HORIZON_BINS >> 1) return false;
    const bQ = Math.floor(aRef * INV_BIN);
    const dy = box.max.y + BOX_TOP_PAD - cy;
    const dMax = Math.sqrt(dMax2);
    const globalSlope = (dy >= 0 ? dy / dMin : dy / dMax) + SLOPE_EPS;
    const riGlobal = ringForQuery(dMin);
    const hor = this.horizon;

    for (let b = b0; b <= b1; b++) {
      const bi = wrapBin(b);
      this.ensureBin(bi);
      if (riGlobal >= 0 && hor[bi * NR + riGlobal] > globalSlope) continue;
      // Exact wedge-distance refinement for wide tiles (e.g. 580 m StaticBatcher cells flanking a canyon):
      // if the closest point `q` lies outside bin `b`, the minimum distance of `box ∩ wedge(b)` lies on `ray(b)` or `ray(b+1)`.
      if (b === bQ) return false;
      const t0 = rayBoxEnter2D(cx, cz, BIN_COS[bi], BIN_SIN[bi], minX, minZ, maxX, maxZ);
      const t1 = rayBoxEnter2D(cx, cz, BIN_COS[bi + 1], BIN_SIN[bi + 1], minX, minZ, maxX, maxZ);
      const dBin = Math.min(t0, t1);
      if (!Number.isFinite(dBin) || dBin <= dMin) return false;
      const ri = ringForQuery(dBin);
      if (ri < 0) return false;
      const sl = (dy >= 0 ? dy / dBin : dy / dMax) + SLOPE_EPS;
      if (hor[bi * NR + ri] <= sl) return false;
    }
    return true;
  }

  /** Combined occlusion query for dynamic objects (e.g. rival pods). */
  isBoxOccluded(box: THREE.Box3, kind: CullKind = 'track'): boolean {
    if (!this.enabled) return false;
    if (this.activeZone) return this.isPortalOccluded(box, kind);
    if (kind === 'sealedOnly') return false;
    return this.isHorizonOccluded(box);
  }

  /** Run culling over all registered meshes for `camera` (call once per view right before rendering). */
  apply(camera: THREE.PerspectiveCamera, hint?: CullHint): CullStats {
    const st = this.stats;
    st.enabled = this.enabled;
    st.total = this.entries.length;
    st.tested = st.frustumOut = st.horizonCulled = st.portalCulled = st.shadowKept = st.culledTris = st.rivalsCulled = 0;
    if (!this.enabled) {
      this.restoreAll();
      st.inTunnel = false; st.portals = 0; st.ms = 0;
      return st;
    }
    const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
    this.prepare(camera, hint);
    const inTun = !!this.activeZone, sealed = this.isSealed;
    const shReach = (hint?.shadowReach ?? 720) + 180, shR2 = shReach * shReach;
    const cx = this.camX, cz = this.camZ;
    st.inTunnel = inTun;
    st.portals = this.visPortals.length;

    for (let i = 0; i < this.entries.length; i++) {
      const e = this.entries[i], obj = e.obj;
      if (!obj.visible) {
        if (e.occluded) { setMeshOccluded(obj, false, false); e.occluded = false; }
        continue;
      }
      if (e.kind === 'sealedOnly') {
        const occ = sealed;
        if (occ !== e.occluded) { setMeshOccluded(obj, occ, false); e.occluded = occ; }
        if (occ) { st.portalCulled++; st.culledTris += e.tris; }
        continue;
      }
      st.tested++;
      if (!this.frustum.intersectsBox(e.box)) {
        st.frustumOut++;
        // Restore layer 0: Three.js frustum-culls it in the camera pass and still uses it in shadow passes if needed
        if (e.occluded) { setMeshOccluded(obj, false, false); e.occluded = false; }
        continue;
      }
      let occ = false, byPortal = false;
      if (inTun) {
        occ = this.isPortalOccluded(e.box, e.kind);
        byPortal = occ;
      } else if (this.horizonActive) {
        occ = this.isHorizonOccluded(e.box);
      }
      if (occ) {
        let keepSh = false;
        if (obj.castShadow && !(sealed && e.kind === 'exterior')) {
          const mn = e.box.min, mx = e.box.max;
          const dx = cx < mn.x ? mn.x - cx : cx > mx.x ? cx - mx.x : 0;
          const dz = cz < mn.z ? mn.z - cz : cz > mx.z ? cz - mx.z : 0;
          keepSh = dx * dx + dz * dz <= shR2;
        }
        setMeshOccluded(obj, true, keepSh);
        e.occluded = true;
        if (byPortal) st.portalCulled++; else st.horizonCulled++;
        if (keepSh) st.shadowKept++;
        st.culledTris += e.tris;
      } else if (e.occluded) {
        setMeshOccluded(obj, false, false);
        e.occluded = false;
      }
    }
    st.ms = typeof performance !== 'undefined' ? +(performance.now() - t0).toFixed(3) : 0;
    return st;
  }
}
