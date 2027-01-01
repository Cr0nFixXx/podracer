// ===== The tubes without gravity on the prison moon (plan step 2Q, 2027-01-01) =====
// A pressurised gallery between two blocks: a hull of cushioned plates, a steel frame every 22 m with clamps and lamp strips, a heavy bulkhead every
// fourth, and a band of windows on either side. Through them one sees the stars, the ringed planet and the other blocks go by.
// (Before, a smooth pipe of 24 faces, black and half transparent. All one saw of it from the cockpit were the blue dashes of its texture.)
//
// Everything keeps outside the circle of hw + 3 m the old pipe had: what a pod can touch is decided in trackBuilder.ts and has not changed.
import * as THREE from 'three/webgpu';
import type { Sample } from '../trackBuilder';

const DEG = Math.PI / 180;
/** the middle of the tube above the road, metres */
export const TUBE_LIFT = 7;
/** one repeat of the hull texture, metres: four plates along, six rows around, the lamps in the sixth (texCore.ts, `oovoWall`) */
const TILE = 14;
/** the two bands of windows, degrees around the tube: 0 = right, 90 = up */
const PANES: [number, number][] = [[27, 63], [117, 153]], HULL: [number, number][] = [[63, 117], [153, 387]];
/** samples between two frames, and every which one is a bulkhead */
const BAY = 12, HEAVY = 4;

type V3 = [number, number, number];
/** tint as the building skin wants it: the root of the reflectance, 0 … 255 */
const STEEL: V3 = [134, 137, 141], DARK: V3 = [84, 88, 93], AMBER: V3 = [156, 112, 46], LAMP: V3 = [255, 228, 192], RED: V3 = [255, 60, 40];
/** what the building skin takes a face for (skin.ts) */
const PAINT = 0, METAL = 1, LIGHT = 4;

class Frame {
  pos: number[] = []; nor: number[] = []; uv: number[] = []; tint: number[] = []; mask: number[] = []; ind: number[] = [];
  /** four corners counter-clockwise seen from outside, one normal (or one per corner), and how long the face is (m) */
  quad(c: V3[], n: V3 | V3[], w: number, h: number, tint: V3, kind: number, wear = 70, soil = 60) {
    const v = this.pos.length / 3, each = Array.isArray(n[0]) ? n as V3[] : null;
    c.forEach((p, i) => { this.pos.push(...p); this.nor.push(...(each ? each[i] : n as V3)); this.uv.push(i === 1 || i === 2 ? w : 0, i > 1 ? h : 0); this.tint.push(...tint, 150); this.mask.push(wear, soil, 0, kind * 32); });
    this.ind.push(v, v + 1, v + 2, v, v + 2, v + 3);
  }
  geometry() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('tint', new THREE.BufferAttribute(new Uint8Array(this.tint), 4, true)); g.setAttribute('mask', new THREE.BufferAttribute(new Uint8Array(this.mask), 4, true)); g.setIndex(this.ind); return g;
  }
}

/** a place in the tube: degrees around, metres from its middle, metres along the road */
const at = (s: Sample, a: number, r: number, z = 0): V3 => { const c = Math.cos(a * DEG) * r, u = Math.sin(a * DEG) * r; return [s.x + s.rx * c + s.tx * z, s.y + TUBE_LIFT + u, s.z + s.rz * c + s.tz * z]; };
const turn = (s: Sample, a: number, r: number, z: number): V3 => { const c = Math.cos(a * DEG) * r, u = Math.sin(a * DEG) * r, l = Math.hypot(r, z) || 1; return [(s.rx * c + s.tx * z) / l, u / l, (s.rz * c + s.tz * z) / l]; };

/** a bar of any section (r outwards, z along) bent around the tube from one angle to another; `tint` may change along it */
function hoop(f: Frame, s: Sample, R: number, section: [number, number][], a0: number, a1: number, step: number, tint: (a: number) => V3, kind: (a: number) => number, ends = true) {
  const n = Math.max(1, Math.round((a1 - a0) / step)), k = section.length;
  for (let e = 0; e < k; e++) {
    const [r0, z0] = section[e], [r1, z1] = section[(e + 1) % k], nr = z1 - z0, nz = r0 - r1, w = Math.hypot(nr, nz);
    for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n, m = (a + b) / 2; f.quad([at(s, a, R + r0, z0), at(s, a, R + r1, z1), at(s, b, R + r1, z1), at(s, b, R + r0, z0)], [turn(s, a, nr, nz), turn(s, a, nr, nz), turn(s, b, nr, nz), turn(s, b, nr, nz)], w, (b - a) * DEG * R, tint(m), kind(m), 120, 50); }
  }
  if (!ends || a1 - a0 > 359) return;
  for (const [a, d] of [[a0, -1], [a1, 1]] as const) { const c = section.map(([r, z]) => at(s, a, R + r, z)), up = turn(s, a + 90, d, 0); for (let i = 1; i + 1 < k; i++) f.quad(d > 0 ? [c[0], c[i], c[i + 1], c[0]] : [c[0], c[i + 1], c[i], c[0]], up, 0.4, 0.4, tint(a), kind(a)); }
}
/** a square bar along the road at one angle */
function rail(f: Frame, S: Sample[], from: number, to: number, R: number, a: number, half: number, deep: number, tint: V3) {
  for (let k = from; k < to; k += 2) {
    const s = S[k], q = S[Math.min(to, k + 2)], d = half / R / DEG, c = (o: Sample): V3[] => [at(o, a - d, R - deep), at(o, a + d, R - deep), at(o, a + d, R + 0.1), at(o, a - d, R + 0.1)], A = c(s), B = c(q), long = q.s - s.s;
    for (const [i, n] of [[0, turn(s, a, -1, 0)], [1, turn(s, a + 90, 1, 0)], [3, turn(s, a - 90, 1, 0)]] as [number, V3][]) f.quad([A[i], B[i], B[(i + 1) % 4], A[(i + 1) % 4]], n, long, half * 2, tint, METAL, 90, 70);
  }
}

/** section of a frame: a box girder with broken edges. r = 0 is the hull, inwards negative. */
const girder = (deep: number, half: number): [number, number][] => [[-deep, half - 0.22], [-deep + 0.22, half], [0.45, half], [0.7, half - 0.25], [0.7, -half + 0.25], [0.45, -half], [-deep + 0.22, -half], [-deep, -half + 0.22]];

export interface TubeParts { /** uv: for the wall material of the world */ hull: THREE.BufferGeometry; glass: THREE.BufferGeometry; /** tint and mask: for the building skin */ frame: THREE.BufferGeometry }
/** One tube between two samples of a path. `fine` 0 … 1. */
export function moonTube(S: Sample[], from: number, to: number, fine = 1): TubeParts {
  const f = new Frame(), step = fine > 0.7 ? 3 : fine > 0.4 ? 5 : 7.5;
  const sheet = (bands: [number, number][], off: number) => {
    const pos: number[] = [], nor: number[] = [], uv: number[] = [], ind: number[] = [];
    for (const [a0, a1] of bands) {
      const n = Math.max(4, Math.round((a1 - a0) / step)), base = pos.length / 3; let rows = 0;
      for (let k = from; ; k = Math.min(to, k + 2)) {
        const s = S[k], R = s.hw + 3 + off; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; pos.push(...at(s, a, R)); nor.push(...turn(s, a, 1, 0)); uv.push(s.s / TILE, (a - 90) * DEG * R / TILE + 5.5 / 6); }
        rows++; if (k === to) break;
      }
      for (let r = 0; r + 1 < rows; r++) for (let i = 0; i < n; i++) { const p = base + r * (n + 1) + i, q = p + n + 1; ind.push(p, p + 1, q, q, p + 1, q + 1); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ind); return g;
  };
  const frames: number[] = []; for (let k = from; k < to - BAY * 0.6; k += BAY) frames.push(k); frames.push(to);
  frames.forEach((k, n) => {
    const s = S[k], R = s.hw + 3, gate = n === 0 || n === frames.length - 1, heavy = gate || n % HEAVY === 0, deep = heavy ? 1.15 : 0.7, half = gate ? 1.5 : heavy ? 1.15 : 0.62, steel = () => STEEL;
    // (every frame stands outside the clear circle: its inner edge is the old wall)
    const B = R + deep; hoop(f, s, B, girder(deep, half), 0, 360, step, steel, () => METAL);
    // clamps across the girder, a pair of them wherever a plate of the hull ends
    for (let a = 9; a < 360; a += heavy ? 18 : 24) { if (a > 222 && a < 318) continue; /* (below the road) */ hoop(f, s, B, [[-deep - 0.12, half * 0.72], [-deep + 0.2, half + 0.14], [0.1, half + 0.14], [0.1, -half - 0.14], [-deep + 0.2, -half - 0.14], [-deep - 0.12, -half * 0.72]], a, a + 2.6, 2.6, () => DARK, () => METAL); }
    // lamps let into both cheeks of the frame, over the heads of the drivers
    for (const side of [-1, 1]) for (let a = 14; a < 166; a += heavy ? 9 : 19) { const z = side * (half + 0.03), e = a + (heavy ? 6.4 : 8.5); hoop(f, s, B, side > 0 ? [[-deep + 0.3, z], [-deep + 0.3, z + 0.05], [-deep + 0.48, z + 0.05], [-deep + 0.48, z]] : [[-deep + 0.48, z], [-deep + 0.48, z - 0.05], [-deep + 0.3, z - 0.05], [-deep + 0.3, z]], a, e, step, () => LAMP, () => LIGHT, false); }
    // a bulkhead wears hazard blocks beside the road, and a red lamp says which way its door would close
    if (heavy) for (const [a0, a1] of [[-14, 24], [156, 194]]) for (let a = a0; a < a1; a += 4.2) hoop(f, s, B, [[-deep - 0.05, half * 0.5], [-deep - 0.05, -half * 0.5], [-deep + 0.02, -half * 0.5], [-deep + 0.02, half * 0.5]], a, a + 1.9, 1.9, () => AMBER, () => PAINT, false);
    if (gate) for (const a of [84, 90, 96]) hoop(f, s, B, [[-deep - 0.16, 0.34], [-deep - 0.16, -0.34], [-deep, -0.34], [-deep, 0.34]], a - 1, a + 1, 2, () => RED, () => LIGHT, false);
  });
  // the windows: a sill above and below, one bar through the middle, a mullion every 3.6 m
  const R0 = S[from].hw + 3; for (const [a0, a1] of PANES) { rail(f, S, from, to, R0 + 0.3, a0, 0.34, 0.42, STEEL); rail(f, S, from, to, R0 + 0.3, a1, 0.34, 0.42, STEEL); rail(f, S, from, to, R0 + 0.3, (a0 + a1) / 2, 0.14, 0.34, DARK); for (let k = from + 2; k < to; k += 2) if ((k - from) % BAY) hoop(f, S[k], S[k].hw + 3.3, [[-0.28, 0.1], [0.06, 0.1], [0.06, -0.1], [-0.28, -0.1]], a0, a1, 6, () => DARK, () => METAL, false); }
  return { hull: sheet(HULL, 0.3), glass: sheet(PANES, 0.3), frame: f.geometry() };
}
