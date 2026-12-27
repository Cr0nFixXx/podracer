// Fairing plates on any surface, and what holds them: pipes with bending radii, bolts, hinges. After the demo racer (reference/pod-demo).
import * as THREE from 'three';
import { Stock, weave } from './stage';
import { turned } from './solids';

export type Surf = (u: number, v: number, o: THREE.Vector3) => void;
/** Relief on a plate, in fractions of its width and length. `d` = depth or height, `w` = width of a groove (metres), `n` = louvre count. */
export interface Feat { k: 'groove' | 'sink' | 'raise' | 'louver'; x0: number; x1: number; y0: number; y1: number; d: number; w?: number; n?: number }
export interface PlateOpts {
  /** thickness, chamfer, corner radius, mesh width, height of the underside over the surface (metres) */ th?: number; bev?: number; rad?: number; cell?: number; lift?: number;
  /** 1: dU × dV of the surface points outwards */ out?: 1 | -1;
  feat?: Feat[]; /** underside with stiffening ribs (a flap that opens shows it) */ back?: boolean;
  /** livery tag for a place on the surface, and its mode */ liv?: (u: number, v: number) => [number, number]; mode?: number;
}
const { PI, hypot, max, min, abs } = Math;
const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const ease = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/** Plate with rounded corners, chamfer, relief and side walls over S(u, v). The mesh is dense at edges and relief only. */
export function plate(S: Surf, u0: number, u1: number, v0: number, v1: number, o: PlateOpts = {}) {
  const th = o.th ?? 0.03, bev = min(o.bev ?? 0.007, th * 0.8), lift = o.lift ?? 0, sg = o.out ?? 1, cell = o.cell ?? 0.09, a = V(), b = V();
  let Lx = 0, Ly = 0;
  for (let i = 0; i < 16; i++) {
    S(u0 + (u1 - u0) * i / 16, (v0 + v1) / 2, a); S(u0 + (u1 - u0) * (i + 1) / 16, (v0 + v1) / 2, b); Lx += a.distanceTo(b);
    S((u0 + u1) / 2, v0 + (v1 - v0) * i / 16, a); S((u0 + u1) / 2, v0 + (v1 - v0) * (i + 1) / 16, b); Ly += a.distanceTo(b);
  }
  const rad = min(o.rad ?? 0.03, Lx * 0.45, Ly * 0.45), hx = Lx / 2, hy = Ly / 2, sl = 0.003;
  const F = (o.feat ?? []).map(f => ({ ...f, x0: f.x0 * Lx, x1: f.x1 * Lx, y0: f.y0 * Ly, y1: f.y1 * Ly }));
  const lines = (L: number, across: boolean) => {
    const rim = [0, bev * 0.4, bev, bev * 2.4, rad * 0.5, rad], all = [...rim, ...rim.map(x => L - x)];
    for (const f of F) {
      const p = across ? f.x0 : f.y0, q = across ? f.x1 : f.y1, w = f.w ?? 0.008; all.push(p - sl, p, q, q + sl);
      if (f.k === 'raise' && cell > 0.1) all.push(p + 0.022, q - 0.022); // (on a coarse mesh the wear of the edge would run across the whole face)
      if (f.k === 'groove') all.push(p + w, p + w + sl, q - w, q - w - sl);
      if (f.k === 'louver' && !across) for (let i = 0, n = f.n ?? 6; i < n; i++) { const h = (q - p) / n, y = p + i * h; all.push(y, y + h * 0.12, y + h * 0.22, y + h * 0.96); }
    }
    all.sort((x, y) => x - y); const r = [0];
    for (const x of all) { const last = r[r.length - 1], d = x - last; if (x > L + 1e-9 || d < 0.0008) continue; const k = Math.ceil(d / cell); for (let i = 1; i <= k; i++) r.push(last + d * i / k); }
    r[r.length - 1] = L; return r;
  };
  const X = lines(Lx, true), Y = lines(Ly, false), nx = X.length - 1, ny = Y.length - 1;
  const inside = (x: number, y: number, f: Feat, g = 0) => clamp((min(x - f.x0 - g, f.x1 - g - x, y - f.y0 - g, f.y1 - g - y) + sl) / sl);
  const p = V(), pu = V(), pv = V(), nrm = V(), eu = (u1 - u0) * 2e-3, ev = (v1 - v0) * 2e-3; let pu0 = 0, pv0 = 0;
  /** a point of the rectangle pulled onto the rounded outline; sets `p`, `nrm` and returns the distance to the rim */
  const at = (x: number, y: number) => {
    let px = x - hx, py = y - hy; const qx = abs(px) - (hx - rad), qy = abs(py) - (hy - rad); let d: number;
    if (qx > 0 && qy > 0) { const s = qx / rad, t = qy / rad, s2 = s * Math.sqrt(1 - t * t / 2), t2 = t * Math.sqrt(1 - s * s / 2); px = Math.sign(px) * (hx - rad + s2 * rad); py = Math.sign(py) * (hy - rad + t2 * rad); d = rad * (1 - hypot(s2, t2)); }
    else d = min(hx - abs(px), hy - abs(py));
    pu0 = u0 + (px + hx) / Lx * (u1 - u0); pv0 = v0 + (py + hy) / Ly * (v1 - v0);
    S(pu0, pv0, p); S(pu0 + eu, pv0, pu); S(pu0, pv0 + ev, pv); nrm.crossVectors(pu.sub(p), pv.sub(p)).normalize().multiplyScalar(sg);
    return { d: max(d, 0), x: px + hx, y: py + hy };
  };
  const skin = new Stock(), mode = o.mode ?? 0, rimH = th - bev + lift;
  weave(skin, nx, ny, (i, j, k) => {
    const q = at(X[i], Y[j]), t = clamp(q.d / bev); let h = rimH + bev * Math.sqrt(max(0, 1 - (1 - t) ** 2)), hollow = 0, edge = 1 - ease(bev * 0.6, bev * 2.4, q.d); const keep = ease(0, bev * 1.5, q.d);
    for (const f of F) {
      const m = inside(q.x, q.y, f), far = max(f.x0 - q.x, q.x - f.x1, f.y0 - q.y, q.y - f.y1); if (f.k !== 'raise' && far > 0 && far < 0.008) edge = max(edge, 0.7 * (1 - far / 0.008)); if (m <= 0) continue;
      if (f.k === 'sink') { h -= f.d * m * keep; hollow = max(hollow, m * 0.35); }
      else if (f.k === 'raise') { h += f.d * m * keep; if (far > -0.007) edge = 0.85; }
      else if (f.k === 'groove') { const g = m - inside(q.x, q.y, f, f.w ?? 0.008); h -= f.d * g * keep; hollow = max(hollow, g); }
      else { const z = (q.y - f.y0) / (f.y1 - f.y0) * (f.n ?? 6) % 1, s = z < 0.12 ? z / 0.12 : z < 0.22 ? 1 : 1 - (z - 0.22) / 0.78; h -= f.d * m * s * keep; hollow = max(hollow, m * s * 0.95); if (z > 0.9) edge = 0.7; }
    }
    k.x = p.x + nrm.x * h; k.y = p.y + nrm.y * h; k.z = p.z + nrm.z * h; k.s = q.x; k.t = q.y; k.edge = edge; k.hollow = hollow; if (o.liv) [k.lx, k.ly] = o.liv(pu0, pv0);
  }, { flip: sg < 0, mode });
  const ring: [number, number][] = [...X.slice(0, -1).map((x): [number, number] => [x, 0]), ...Y.slice(0, -1).map((y): [number, number] => [Lx, y]), ...X.slice(1).reverse().map((x): [number, number] => [x, Ly]), ...Y.slice(1).reverse().map((y): [number, number] => [0, y])];
  weave(skin, ring.length, 1, (i, j, k) => { // side wall down to the underside
    const q = ring[i % ring.length]; at(q[0], q[1]); const h = j ? rimH : lift;
    k.x = p.x + nrm.x * h; k.y = p.y + nrm.y * h; k.z = p.z + nrm.z * h; k.s = q[0] + q[1]; k.t = h; k.edge = j ? 0.8 : 0; k.hollow = j ? 0 : 0.7; if (o.liv) [k.lx, k.ly] = o.liv(pu0, pv0);
  }, { wrap: true, flip: sg < 0, mode });
  let back: THREE.BufferGeometry | null = null;
  if (o.back) {
    const st = new Stock(), n = max(14, Math.round(Lx / (cell * 0.45))), m = max(14, Math.round(Ly / (cell * 0.45))), cx = max(2, Math.round(Lx / 0.17)), cy = max(2, Math.round(Ly / 0.2));
    weave(st, n, m, (i, j, k) => {
      const q = at(i / n * Lx, j / m * Ly), rx = abs((i / n * cx) % 1 - 0.5) * 2, ry = abs((j / m * cy) % 1 - 0.5) * 2, rib = ease(0.7, 0.88, max(rx, ry)) * ease(0.008, 0.03, q.d), h = lift - rib * min(0.016, th * 0.7);
      k.x = p.x + nrm.x * h; k.y = p.y + nrm.y * h; k.z = p.z + nrm.z * h; k.s = q.x; k.t = q.y; k.hollow = (1 - rib) * 0.6; k.edge = rib * 0.45;
    }, { flip: sg > 0 });
    back = st.build();
  }
  return { skin: skin.build(), back };
}

/** Polyline with bending radii, the way a pipe is bent. */
export function bend(p: THREE.Vector3[], r: number, n = 5): THREE.Vector3[] {
  const out = [p[0].clone()];
  for (let i = 1; i < p.length - 1; i++) {
    const a = p[i - 1].clone().sub(p[i]), b = p[i + 1].clone().sub(p[i]), d = min(r, a.length() * 0.48, b.length() * 0.48); a.setLength(d).add(p[i]); b.setLength(d).add(p[i]);
    for (let k = 0; k <= n; k++) { const t = k / n; out.push(a.clone().multiplyScalar((1 - t) ** 2).addScaledVector(p[i], 2 * t * (1 - t)).addScaledVector(b, t * t)); }
  }
  out.push(p[p.length - 1].clone()); return out;
}
/** Tube along a finished path, with frames that do not twist. `ribs` per metre make a corrugated hose. */
export function sweep(path: THREE.Vector3[], r: number, n: number, o: { ribs?: number; amp?: number } = {}) {
  const N = path.length - 1, T = path.map((_, i) => path[min(i + 1, N)].clone().sub(path[max(i - 1, 0)]).normalize()), B: THREE.Vector3[] = [], L = [0];
  let b = V().crossVectors(T[0], abs(T[0].y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0)).normalize();
  for (let i = 0; i <= N; i++) { b = b.clone().addScaledVector(T[i], -b.dot(T[i])).normalize(); B.push(b); if (i) L.push(L[i - 1] + path[i].distanceTo(path[i - 1])); }
  const st = new Stock(), c = V();
  weave(st, n, N, (i, j, k) => {
    const a = i / n * 2 * PI, w = o.ribs ? 0.5 + 0.5 * Math.sin(L[j] * o.ribs * 2 * PI) : 0, q = r * (1 + w * (o.amp ?? 0.14)); c.crossVectors(T[j], B[j]);
    const x = Math.cos(a) * q, y = Math.sin(a) * q; k.x = path[j].x + B[j].x * x + c.x * y; k.y = path[j].y + B[j].y * x + c.y * y; k.z = path[j].z + B[j].z * x + c.z * y; k.s = a * r; k.t = L[j]; if (o.ribs) k.hollow = 1 - w;
  }, { wrap: true });
  return st.build();
}

/** Turns a part built along +Y so that it stands on `at` and points along `dir`. */
export function aim(at: THREE.Vector3, dir: THREE.Vector3) {
  return new THREE.Matrix4().compose(at, new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir.clone().normalize()), V(1, 1, 1));
}
/** Hexagon bolt on a washer, standing on the origin along +Y; `r` = half its width across corners. */
export function boltParts(r: number, fine: boolean) {
  return [turned(r * 1.45, r * 1.5, r * 0.28, fine ? 18 : 9).translate(0, r * 0.14, 0), turned(r, r, r * 0.72, 6).translate(0, r * 0.62, 0)];
}
/** Piano hinge of `n` knuckles along X, centred on the origin, with its pin. */
export function hingeParts(len: number, r: number, n: number, fine: boolean) {
  const w = len / n, out: THREE.BufferGeometry[] = [turned(r * 0.55, r * 0.55, len * 1.03, fine ? 12 : 8).rotateZ(PI / 2)];
  for (let i = 0; i < n; i++) out.push(turned(r, r, w * 0.9, fine ? 18 : 12).rotateZ(PI / 2).translate((i + 0.5) * w - len / 2, 0, 0));
  return out;
}
