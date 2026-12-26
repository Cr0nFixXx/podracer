// Surfaces of revolution about Z with rounded corners. An arc of less than a full turn becomes a plate: its long edges are rounded
// and closed with side walls, so the gaps between panels show metal instead of a paper edge.
import * as THREE from 'three';
import { Stock } from './stage';

export interface ProfilePt { r: number; z: number; hard?: boolean }
interface Row { r: number; z: number; nr: number; nz: number; s: number; e: number; c: number }
const { PI, hypot, max, min } = Math;
/** On a plate the wear of an edge runs this far into the face (metres), thinning out. */
const BAND = 0.03;

/** Profile rows with their normals. Corners over 37° (or marked `hard`) get a small radius: convex ones wear, concave ones hold dirt.
 *  `band`: the wear runs on into the faces beside the corner. */
function rowsOf(profile: ProfilePt[], fine: boolean, band: boolean): Row[] {
  const P = profile.filter((p, i) => !i || hypot(p.r - profile[i - 1].r, p.z - profile[i - 1].z) > 1e-6), out: Row[] = []; let s = 0;
  const way = (a: ProfilePt, b: ProfilePt) => { const r = b.r - a.r, z = b.z - a.z, l = hypot(r, z) || 1; return { r: r / l, z: z / l, l }; };
  const put = (r: number, z: number, nr: number, nz: number, e = 0, c = 0) => { const q = out[out.length - 1], l = hypot(nr, nz) || 1; if (q) s += hypot(r - q.r, z - q.z); out.push({ r: max(0, r), z, nr: nr / l, nz: nz / l, s, e, c }); };
  P.forEach((p, i) => {
    const a = i ? way(P[i - 1], p) : null, b = i < P.length - 1 ? way(p, P[i + 1]) : null;
    if (!a || !b) { const d = a ?? b ?? { r: 0, z: 1 }; put(p.r, p.z, d.z, -d.r); return; }
    const turn = a.r * b.z - a.z * b.r, dot = a.r * b.r + a.z * b.z;
    if (dot > (p.hard ? 0.97 : 0.8)) { put(p.r, p.z, a.z + b.z, -a.r - b.r); return; }
    const R = min(fine ? 0.009 : 0.007, a.l * 0.32, b.l * 0.32), n = fine ? 4 : 2, worn = band && turn > 0;
    if (worn && a.l > (R + BAND) * 2.2) put(p.r - a.r * (R + BAND), p.z - a.z * (R + BAND), a.z, -a.r);
    for (let k = 0; k <= n; k++) {
      const t = k / n, A = (1 - t) ** 2, B = 2 * t * (1 - t), C = t * t, w = Math.sin(PI * t);
      let nr = a.z * (1 - t) + b.z * t, nz = -a.r * (1 - t) - b.r * t; if (hypot(nr, nz) < 0.05) { nr = a.r; nz = a.z; } // (the sheet folds back on itself)
      put(A * (p.r - a.r * R) + B * p.r + C * (p.r + b.r * R), A * (p.z - a.z * R) + B * p.z + C * (p.z + b.z * R), nr, nz, turn > 0 ? (worn ? 0.6 + 0.4 * w : w) : 0, turn > 0 ? 0 : w);
    }
    if (worn && b.l > (R + BAND) * 2.2) put(p.r + b.r * (R + BAND), p.z + b.z * (R + BAND), b.z, -b.r);
  });
  return out;
}

/** Same frame, UVs and livery tags as `lathe` in podKit.ts: phi = 0 is the top (+Y), increasing towards +X. */
export function revolve(profile: ProfilePt[], seg: number, mode: number, phi0: number, len: number, fine: boolean) {
  const st = new Stock(), plate = len < 2 * PI - 1e-4 && profile.length > 2, rows = rowsOf(profile, fine, plate);
  let z0 = Infinity, z1 = -Infinity, big = 0; for (const p of profile) { z0 = min(z0, p.z); z1 = max(z1, p.z); big = max(big, p.r); }
  const zr = max(1e-4, z1 - z0), b = plate ? min(0.007, big * len * 0.08) : 0, db = big > 0 ? b / big : 0;
  const cols: { phi: number; side: number; e: number }[] = [], worn = plate && len * big > BAND * 6, in0 = worn ? db + BAND / big : db, inner = worn ? max(1, seg - 2) : seg;
  if (plate) cols.push({ phi: phi0, side: -1, e: 1 });
  if (worn) cols.push({ phi: phi0 + db, side: 0, e: 0.6 });
  for (let i = 0; i <= inner; i++) cols.push({ phi: phi0 + in0 + (len - 2 * in0) * i / inner, side: 0, e: 0 });
  if (worn) cols.push({ phi: phi0 + len - db, side: 0, e: 0.6 });
  if (plate) cols.push({ phi: phi0 + len, side: 1, e: 1 });
  const tag = (phi: number, z: number) => { st.liv = [((phi / (2 * PI)) % 1 + 1) % 1, (z - z0) / zr, mode]; };
  for (const q of rows) for (const { phi, side, e } of cols) {
    const s = Math.sin(phi), c = Math.cos(phi), r = q.r - (side ? q.nr * b : 0), z = q.z - (side ? q.nz * b : 0), k = side ? 0.35 : 1, t = side * 0.94;
    tag(phi, q.z); st.vert(r * s, r * c, z, q.nr * s * k + c * t, q.nr * c * k - s * t, q.nz * k, phi * max(0.12, q.r), q.s, max(e, q.e), q.c);
  }
  const W = cols.length;
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < W - 1; i++) { const a = j * W + i; st.quad(a, a + W, a + W + 1, a + 1); }
  if (plate) { // side walls: the cross-section of the plate, closed along its open back
    const flat = rows.map(q => new THREE.Vector2(q.z - q.nz * b, max(0, q.r - q.nr * b)));
    if (Math.abs(THREE.ShapeUtils.area(flat)) > 1e-6) {
      const faces = THREE.ShapeUtils.triangulateShape(flat, []);
      for (const side of [-1, 1]) {
        const phi = side < 0 ? phi0 : phi0 + len, s = Math.sin(phi), c = Math.cos(phi), base = st.count;
        for (const p of flat) { tag(phi, p.x); st.vert(p.y * s, p.y * c, p.x, side * c, -side * s, 0, p.x, p.y, 0, 0.35); }
        for (const [i, j, k] of faces) { // (z, r) plane: counter-clockwise there faces -phi
          const p = flat[i], q = flat[j], r = flat[k], ccw = (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x) > 0;
          if (ccw === side < 0) st.tri(base + i, base + j, base + k); else st.tri(base + i, base + k, base + j);
        }
      }
    }
  }
  return st.build();
}
