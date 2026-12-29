// True 3D volumetric multi-strand energy binder geometry (material-free, node-CI safe).
// Packs 6 animated 3D layers into ONE single BufferGeometry per engine pair (0 extra draw calls):
//   kind 0 = 3D tubular core plasma filament
//   kind 1 = 3D outer ionization containment sheath
//   kind 2 = 3D helical orbiting lightning tubes (1..3 independent twisted 3D strands)
//   kind 3 = 3D sliding magnetic surge collar rings (2..3 traveling energy packets)
//   kind 4 = 3D layered coupler corona shells at both ends (inner hot core + outer halo)
//   kind 5 = 2 slender crossed hairline fork-spark ribbons inside the 3D volume
// Invariants preserved for CI & existing rigs:
//   - Every rest vertex stays strictly within `<= 0.36 m` of the centerline `a..b` (Voltspire `<= 0.4 m` hood check).
//   - Vertex `0` always sits at end A (`uv.x === 0`) and vertex `count - 1` at end B (`uv.x === 1`) (Quartett V-4 X morph check).
//   - Single shared `binderMaterial` (hero) and `sharedOpponentBinderMaterial` (rivals).
import * as THREE from 'three';

export interface BinderBuildOpts {
  /** Detail level (`segFor(quality, isOpponent)`): 14/20/28/40. */
  seg: number;
  /** Keep `seg < 40` extra lean for tight legacy q2 triangle budgets (e.g. `aldo`). */
  compact?: boolean;
  /** Optional vertex colour baked for the shared single-pipeline rival material. */
  vertCol?: THREE.Color;
  /** Which layers, and how strong: `BINDERS`. Without it the full bundle of the Cinder. */
  look?: BinderLook;
}

/** Strength of the layers. The shader knows six kinds of them and moves each its own way, a look only decides which ones there are (3ZA, 2026-12-28: until then
 *  every racer had the same bundle in another colour). Everything stays within 0.36 m of the axis. */
export interface BinderLook {
  /** radius of the core, of the veil round it (0: none) */ core: number; veil: number;
  /** orbiting strands: which of the three twists (slow, back, fast), and their radius */ strands: number[]; wire: number;
  /** travelling rings: how many, radius, half width */ rings: number; ring: number; band: number;
  /** half width of the sparks (0: none) */ sparks: number;
}
const FULL: BinderLook = { core: 0.056, veil: 0.145, strands: [0, 1, 2], wire: 0.022, rings: 3, ring: 0.215, band: 0.044, sparks: 0.34 };
const look = (o: Partial<BinderLook>): BinderLook => ({ core: 0.03, veil: 0, strands: [], wire: 0.022, rings: 0, ring: 0.2, band: 0.044, sparks: 0, ...o });
/** Racer → bundle. */
export const BINDERS: Record<string, BinderLook> = {
  cinder: FULL,
  // a heavy beam, hardly anything around it
  brute: look({ core: 0.115, veil: 0.2 }), teemo: look({ core: 0.095, veil: 0.17, rings: 1, ring: 0.2, band: 0.09 }), bastion: look({ core: 0.105, veil: 0.12, strands: [0], wire: 0.03 }),
  // a hair-thin thread that carries rings
  halo: look({ core: 0.018, rings: 5, ring: 0.3, band: 0.03 }), cyclone: look({ core: 0.03, rings: 4, ring: 0.27, band: 0.06, strands: [2], wire: 0.012 }), nautil: look({ core: 0.013, veil: 0.05, strands: [1], wire: 0.008, rings: 2, ring: 0.10, band: 0.018 }),
  // strands wound round nothing
  helix: look({ core: 0.012, strands: [0, 1], wire: 0.011, sparks: 0.16 }), khepra: look({ core: 0.02, strands: [0, 1, 2], wire: 0.034 }), vortex: look({ core: 0.014, strands: [2, 0], wire: 0.036, rings: 2, ring: 0.24, band: 0.03 }), kestrel: look({ core: 0.015, strands: [2, 1], wire: 0.009 }),
  // a thunderstorm: sparks and thin arcs, no veil
  volt: look({ core: 0.034, strands: [0, 1, 2], wire: 0.014, sparks: 0.34 }), vanta: look({ core: 0.05, strands: [1], wire: 0.02, sparks: 0.34 }), rattis: look({ core: 0.02, strands: [1, 2], wire: 0.016, sparks: 0.3 }), silex: look({ core: 0.045, sparks: 0.26, rings: 2, ring: 0.22, band: 0.02 }),
  // a soft veil with little in it
  aurora: look({ core: 0.024, veil: 0.2, strands: [0], wire: 0.012 }), vesper: look({ core: 0.018, veil: 0.16, rings: 2, ring: 0.26, band: 0.018 }), elana: look({ core: 0.03, veil: 0.11, strands: [2], wire: 0.02 }), aldo: look({ core: 0.04, veil: 0.18 }),
  // beads of light on a wire
  codex: look({ core: 0.02, rings: 7, ring: 0.105, band: 0.07 }), gpt01: look({ core: 0.045, veil: 0.13, rings: 4, ring: 0.18, band: 0.03 }), gasvaro: look({ core: 0.034, veil: 0.12, rings: 3, ring: 0.14, band: 0.05 }), odo: look({ core: 0.020, veil: 0.06, strands: [0], wire: 0.012, sparks: 0.22 }),
  // the slim ones
  mavik: look({ core: 0.05, sparks: 0.12 }), bomquad: look({ core: 0.044, strands: [0], wire: 0.026 }), manta: look({ core: 0.07, veil: 0.15, sparks: 0.2 }),
};

interface BBuf {
  pos: number[];
  nrm: number[];
  uv: number[];
  plane: number[];  // aPlane: float (kept for compatibility; strand/layer seed)
  bind: number[];   // aBind: vec4 (kind 0..5, strandId, localAngle/flag, radius)
  center: number[]; // aBindCenter: vec4 (cx, cy, cz, restPosY)
  span: number[];   // aBindSpan: vec4 (bx-ax, by-ay, bz-az, extraParam)
  idx: number[];
}

function pushV(
  b: BBuf,
  x: number, y: number, z: number,
  nx: number, ny: number, nz: number,
  u: number, v: number,
  plane: number,
  kind: number, strand: number, angleOrFlag: number, radius: number,
  cx: number, cy: number, cz: number,
  sx: number, sy: number, sz: number, extra = 0
) {
  b.pos.push(x, y, z);
  b.nrm.push(nx, ny, nz);
  b.uv.push(u, v);
  b.plane.push(plane);
  b.bind.push(kind, strand, angleOrFlag, radius);
  b.center.push(cx, cy, cz, y);
  b.span.push(sx, sy, sz, extra);
  return b.pos.length / 3 - 1;
}

/** Builds a right-handed orthonormal frame `(T, U, V)` along `a -> b`. */
function binderFrame(a: THREE.Vector3, b: THREE.Vector3) {
  const span = new THREE.Vector3().subVectors(b, a);
  const len = Math.max(0.05, span.length());
  const T = span.clone().divideScalar(len);
  const ref = Math.abs(T.z) > 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(0, 0, 1);
  const U = new THREE.Vector3().crossVectors(ref, T).normalize();
  const V = new THREE.Vector3().crossVectors(T, U).normalize();
  return { span, T, U, V };
}

/** Adds an open-ended 3D radial tube from `a` to `b` (`kind` 0 core, 1 sheath, or 2 helical lightning strand). */
function addTube(
  buf: BBuf,
  a: THREE.Vector3,
  b: THREE.Vector3,
  span: THREE.Vector3,
  U: THREE.Vector3,
  V: THREE.Vector3,
  steps: number,
  radial: number,
  radius: number,
  kind: 0 | 1 | 2,
  strand: number,
  planeSeed: number
) {
  const base = buf.pos.length / 3;
  const cols = radial + 1;
  const c = new THREE.Vector3();
  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    c.copy(a).lerp(b, f);
    // Keep rest bounding box strictly tight near ends and <= 0.36 m at mid-span.
    const rRest = kind === 1 ? radius * (0.45 + 0.55 * Math.sin(f * Math.PI)) : radius;
    for (let j = 0; j <= radial; j++) {
      const vj = j / radial;
      const ang = vj * Math.PI * 2;
      const ca = Math.cos(ang), sa = Math.sin(ang);
      const nx = U.x * ca + V.x * sa;
      const ny = U.y * ca + V.y * sa;
      const nz = U.z * ca + V.z * sa;
      pushV(
        buf,
        c.x + nx * rRest, c.y + ny * rRest, c.z + nz * rRest,
        nx, ny, nz,
        f, vj,
        planeSeed,
        kind, strand, ang, radius,
        c.x, c.y, c.z,
        span.x, span.y, span.z, 0
      );
    }
  }
  for (let i = 0; i < steps; i++) {
    for (let j = 0; j < radial; j++) {
      const p0 = base + i * cols + j;
      const p1 = p0 + 1;
      const p2 = p0 + cols;
      const p3 = p2 + 1;
      buf.idx.push(p0, p2, p1, p1, p2, p3);
    }
  }
}

/** Adds one compact 3D sliding magnetic surge collar ring (centered at `f = 0.5` at rest; glides in shader). */
function addSurgeRing(
  buf: BBuf,
  a: THREE.Vector3,
  b: THREE.Vector3,
  span: THREE.Vector3,
  T: THREE.Vector3,
  U: THREE.Vector3,
  V: THREE.Vector3,
  radial: number,
  majorR: number,
  halfWidth: number,
  strand: number,
  phase: number
) {
  const base = buf.pos.length / 3;
  const cols = radial + 1;
  const mid = new THREE.Vector3().copy(a).lerp(b, 0.5);
  // 2 axial rows forming a crisp beveled toroidal plasma collar band.
  for (let row = 0; row <= 2; row++) {
    const vr = row / 2; // 0 rear edge, 0.5 crest, 1 front edge
    const axOff = (vr * 2 - 1) * halfWidth;
    const rScale = row === 1 ? 1.0 : 0.78;
    const r = majorR * rScale;
    const nAx = row === 1 ? 0 : (vr * 2 - 1) * 0.55;
    for (let j = 0; j <= radial; j++) {
      const ang = (j / radial) * Math.PI * 2;
      const ca = Math.cos(ang), sa = Math.sin(ang);
      const rx = U.x * ca + V.x * sa;
      const ry = U.y * ca + V.y * sa;
      const rz = U.z * ca + V.z * sa;
      const nl = Math.hypot(rx, ry, rz) || 1;
      const nx = (rx / nl + T.x * nAx), ny = (ry / nl + T.y * nAx), nz = (rz / nl + T.z * nAx);
      const inv = 1 / (Math.hypot(nx, ny, nz) || 1);
      pushV(
        buf,
        mid.x + T.x * axOff + rx * r, mid.y + T.y * axOff + ry * r, mid.z + T.z * axOff + rz * r,
        nx * inv, ny * inv, nz * inv,
        0.5, vr,
        phase,
        3, strand, ang, majorR,
        mid.x, mid.y, mid.z,
        span.x, span.y, span.z, axOff
      );
    }
  }
  for (let row = 0; row < 2; row++) {
    for (let j = 0; j < radial; j++) {
      const p0 = base + row * cols + j;
      const p1 = p0 + 1;
      const p2 = p0 + cols;
      const p3 = p2 + 1;
      buf.idx.push(p0, p2, p1, p1, p2, p3);
    }
  }
}

/** Adds a crisp low-poly 3D UV-sphere coupler corona shell anchored strictly at `endPt` (`f = 0` or `1`). */
function addCoronaSphere(
  buf: BBuf,
  endPt: THREE.Vector3,
  span: THREE.Vector3,
  U: THREE.Vector3,
  V: THREE.Vector3,
  T: THREE.Vector3,
  f: 0 | 1,
  radius: number,
  wSeg: number,
  hSeg: number,
  layer: 0 | 1
) {
  const base = buf.pos.length / 3;
  const cols = wSeg + 1;
  for (let iy = 0; iy <= hSeg; iy++) {
    const v = iy / hSeg;
    const phi = v * Math.PI;
    const sp = Math.sin(phi), cp = Math.cos(phi);
    for (let ix = 0; ix <= wSeg; ix++) {
      const u = ix / wSeg;
      const th = u * Math.PI * 2;
      const ct = Math.cos(th), st = Math.sin(th);
      // Slightly elongated along `T` so the plasma bud shoots smoothly outward from the coupler tip.
      const lx = cp * 1.18, ly = sp * ct, lz = sp * st;
      const nx = T.x * lx + U.x * ly + V.x * lz;
      const ny = T.y * lx + U.y * ly + V.y * lz;
      const nz = T.z * lx + U.z * ly + V.z * lz;
      const inv = 1 / (Math.hypot(nx, ny, nz) || 1);
      pushV(
        buf,
        endPt.x + nx * radius, endPt.y + ny * radius, endPt.z + nz * radius,
        nx * inv, ny * inv, nz * inv,
        f, v,
        f * 2 + layer,
        4, layer, th, radius,
        endPt.x, endPt.y, endPt.z,
        span.x, span.y, span.z, phi
      );
    }
  }
  for (let iy = 0; iy < hSeg; iy++) {
    for (let ix = 0; ix < wSeg; ix++) {
      const p0 = base + iy * cols + ix;
      const p1 = p0 + 1;
      const p2 = p0 + cols;
      const p3 = p2 + 1;
      buf.idx.push(p0, p2, p1, p1, p2, p3);
    }
  }
}

/** Adds two slender crossed hairline fork-spark ribbons inside the 3D binder bundle (`halfW <= 0.34 m`). */
function addForkRibbons(
  buf: BBuf,
  a: THREE.Vector3,
  b: THREE.Vector3,
  span: THREE.Vector3,
  U: THREE.Vector3,
  V: THREE.Vector3,
  steps: number,
  halfW: number
) {
  const c = new THREE.Vector3();
  for (const plane of [0, 1]) {
    const base = buf.pos.length / 3;
    const axis = plane === 0 ? U : V;
    const norm = plane === 0 ? V : U;
    for (let i = 0; i <= steps; i++) {
      const f = i / steps;
      c.copy(a).lerp(b, f);
      for (const s of [-1, 1]) {
        pushV(
          buf,
          c.x + axis.x * s * halfW, c.y + axis.y * s * halfW, c.z + axis.z * s * halfW,
          norm.x, norm.y, norm.z,
          f, s > 0 ? 1 : 0,
          plane,
          5, plane, s, halfW,
          c.x, c.y, c.z,
          span.x, span.y, span.z, 0
        );
      }
      if (i < steps) {
        const p = base + i * 2, q = p + 2;
        buf.idx.push(p, p + 1, q, p + 1, q + 1, q);
      }
    }
  }
}

/** Builds one true 3D volumetric energy binder link between body-space coupler points `a` and `b`. */
export function buildBinder3D(a: THREE.Vector3, b: THREE.Vector3, opts: BinderBuildOpts): THREE.BufferGeometry {
  const { seg, compact = false, vertCol, look: K = FULL } = opts;
  const isRival = !!vertCol;
  const ultra = !isRival && seg >= 40;
  const hi = !isRival && seg >= 28 && !compact;
  const { span, T, U, V } = binderFrame(a, b);
  const buf: BBuf = { pos: [], nrm: [], uv: [], plane: [], bind: [], center: [], span: [], idx: [] };

  const cW = ultra ? 8 : hi ? 6 : 4;
  const cH = ultra ? 5 : 3;

  // 1. Left coupler corona FIRST so vertex 0 strictly has `uv.x === 0` (Quartett V-4 morph invariant!).
  addCoronaSphere(buf, a, span, U, V, T, 0, 0.125, cW, cH, 0);
  if (ultra || hi) addCoronaSphere(buf, a, span, U, V, T, 0, 0.255, cW, cH, 1);

  // 2. 3D tubular core plasma filament.
  const coreSteps = ultra ? 28 : hi ? 18 : isRival ? 12 : 14;
  const coreRad = ultra ? 6 : 4;
  addTube(buf, a, b, span, U, V, coreSteps, coreRad, K.core, 0, 0, 0);

  // 3. 3D outer ionization containment sheath (translucent Fresnel spindle).
  if (K.veil && (ultra || hi || seg >= 20)) {
    const shSteps = ultra ? 18 : hi ? 12 : 8;
    const shRad = ultra ? 6 : 4;
    addTube(buf, a, b, span, U, V, shSteps, shRad, K.veil, 1, 0, 1);
  }

  // 4. Independent true 3D helical orbiting lightning tubes.
  const helCount = Math.min(K.strands.length, ultra ? 3 : hi ? 2 : 1);
  const helSteps = ultra ? 24 : hi ? 14 : isRival ? 10 : 12;
  const helRad = ultra ? 4 : 3;
  for (let s = 0; s < helCount; s++) {
    const id = K.strands[s]; addTube(buf, a, b, span, U, V, helSteps, helRad, K.wire * (1 - s * 0.11), 2, id, 2 + id);
  }

  // 5. 3D sliding magnetic surge collar rings gliding from high-thrust to low-thrust bank.
  const ringCount = ultra ? K.rings : hi ? Math.min(2, K.rings) : isRival ? 0 : Math.min(1, K.rings);
  const ringRad = ultra ? 10 : 6;
  for (let s = 0; s < ringCount; s++) {
    addSurgeRing(buf, a, b, span, T, U, V, ringRad, K.ring, K.band, K === FULL ? s : 0, s / Math.max(1, ringCount)); // (one speed for all rings of a chain, they keep their distance)
  }

  // 6. Slender crossed hairline fork-spark ribbons inside the 3D bundle (strictly <= 0.34 m).
  if (K.sparks && (ultra || hi)) {
    addForkRibbons(buf, a, b, span, U, V, ultra ? 20 : 12, K.sparks);
  }

  // 7. Right coupler corona LAST so vertex `count - 1` strictly has `uv.x === 1` (Quartett V-4 morph invariant!).
  if (ultra || hi) addCoronaSphere(buf, b, span, U, V, T, 1, 0.255, cW, cH, 1);
  addCoronaSphere(buf, b, span, U, V, T, 1, 0.125, cW, cH, 0);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(buf.pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(buf.nrm, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(buf.uv, 2));
  geo.setAttribute('aPlane', new THREE.Float32BufferAttribute(buf.plane, 1));
  geo.setAttribute('aBind', new THREE.Float32BufferAttribute(buf.bind, 4));
  geo.setAttribute('aBindCenter', new THREE.Float32BufferAttribute(buf.center, 4));
  geo.setAttribute('aBindSpan', new THREE.Float32BufferAttribute(buf.span, 4));
  geo.setIndex(buf.idx);

  if (vertCol) {
    const n = buf.pos.length / 3;
    const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { col[i * 3] = vertCol.r; col[i * 3 + 1] = vertCol.g; col[i * 3 + 2] = vertCol.b; }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  }
  geo.computeBoundingSphere();
  geo.boundingSphere!.radius += 1.4;
  return geo;
}
