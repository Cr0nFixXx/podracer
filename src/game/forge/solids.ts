// Boxes, turned parts and cut sheets with real chamfers. The faces keep flat normals and the chamfer blends from one to the next,
// so an edge catches the light like a rounded one for a fraction of the triangles. Chamfer vertices carry the edge mask.
import * as THREE from 'three';
import { Stock } from './stage';

export type P2 = [number, number];
const { PI, hypot, max, min } = Math;

/** Box with chamfered edges, centred on the origin (44 triangles; `fine`: rounded, 300). Same outer measures as BoxGeometry. */
export function bevelBox(w: number, h: number, d: number, b: number, fine = false) {
  const H = [w / 2, h / 2, d / 2], st = new Stock();
  b = min(b, H[0] * 0.9, H[1] * 0.9, H[2] * 0.9);
  // the projection of `projUV`: old and new parts carry the same grain
  const put = (p: number[], n: number[], axis: number, e: number) => st.vert(p[0], p[1], p[2], n[0], n[1], n[2], axis === 0 ? p[2] : p[0], axis === 1 ? p[2] : p[1], e);
  const unit = (k: number, s: number) => { const n = [0, 0, 0]; n[k] = s; return n; };
  if (fine) {
    const n = 2, rows = (q: number) => [2, 1, 0].map(i => -(q - b) - b * Math.tan(PI / 4 * i / n)).concat([0, 1, 2].map(i => q - b + b * Math.tan(PI / 4 * i / n)));
    for (let k = 0; k < 3; k++) for (const s of [-1, 1]) {
      const a = (k + 1) % 3, c = (k + 2) % 3, la = rows(H[a]), lc = rows(H[c]), N = la.length - 1, base = st.count;
      for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
        const p = [0, 0, 0], q = [0, 0, 0]; p[a] = la[i]; p[c] = lc[j]; p[k] = s * H[k];
        q[a] = max(b - H[a], min(H[a] - b, p[a])); q[c] = max(b - H[c], min(H[c] - b, p[c])); q[k] = s * (H[k] - b);
        const v = p.map((x, t) => x - q[t]), l = hypot(v[0], v[1], v[2]) || 1, m = v.map(x => x / l);
        put(q.map((x, t) => x + m[t] * b), m, k, i < n || i > N - n || j < n || j > N - n ? 1 : 0);
      }
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const v = base + j * (N + 1) + i, u = v + N + 1; if (s > 0) st.quad(v, v + 1, u + 1, u); else st.quad(v, u, u + 1, v + 1); }
    }
    return st.build();
  }
  for (let k = 0; k < 3; k++) for (const s of [-1, 1]) { // six faces
    const a = (k + 1) % 3, c = (k + 2) % 3;
    const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const p = [0, 0, 0]; p[k] = s * H[k]; p[a] = i * (H[a] - b); p[c] = j * (H[c] - b); return put(p, unit(k, s), k, 0); });
    if (s > 0) st.quad(q[0], q[1], q[2], q[3]); else st.quad(q[0], q[3], q[2], q[1]);
  }
  for (let a = 0; a < 3; a++) for (const s1 of [-1, 1]) for (const s2 of [-1, 1]) { // twelve chamfers along axis `a`
    const k = (a + 1) % 3, c = (a + 2) % 3;
    const at = (end: number, first: boolean) => { const p = [0, 0, 0]; p[a] = end * (H[a] - b); p[k] = s1 * (H[k] - (first ? 0 : b)); p[c] = s2 * (H[c] - (first ? b : 0)); return put(p, first ? unit(k, s1) : unit(c, s2), k, 1); };
    const q = [at(-1, true), at(1, true), at(1, false), at(-1, false)];
    if (s1 * s2 > 0) st.quad(q[0], q[3], q[2], q[1]); else st.quad(q[0], q[1], q[2], q[3]);
  }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) { // eight corners
    const s = [x, y, z], q = [0, 1, 2].map(k => put(s.map((v, t) => v * (H[t] - (t === k ? 0 : b))), unit(k, s[k]), 0, 1));
    if (x * y * z > 0) st.tri(q[0], q[1], q[2]); else st.tri(q[0], q[2], q[1]);
  }
  return st.build();
}

/** Closed cylinder or cone along Y with chamfered rims, in the frame of CylinderGeometry. Up to eight sides it is a prism with flat faces: a nut stays a nut. */
export function turned(rTop: number, rBot: number, h: number, seg: number) {
  const st = new Stock(), y = h / 2, flat = seg <= 8, big = max(rTop, rBot), b = min(0.008, h * 0.15, big * 0.12);
  const bt = rTop > b * 2.5 ? b : 0, bb = rBot > b * 2.5 ? b : 0;
  const l = hypot(h, rBot - rTop) || 1, nr = h / l, ny = (rBot - rTop) / l; // outward normal of the side in the (r, y) plane
  type Row = { r: number; y: number; nr: number; ny: number };
  const top: Row = { r: rTop + (rBot - rTop) * bt / h, y: y - bt, nr, ny }, bot: Row = { r: rBot + (rTop - rBot) * bb / h, y: bb - y, nr, ny };
  const capT: Row = { r: rTop - bt, y, nr: 0, ny: 1 }, capB: Row = { r: rBot - bb, y: -y, nr: 0, ny: -1 };
  const vert = (q: Row, i: number, face: number, e: number) => {
    const a = i / seg * 2 * PI, f = (flat ? face + 0.5 : i) / seg * 2 * PI, s = Math.sin(a), c = Math.cos(a);
    return st.vert(q.r * s, q.y, q.r * c, q.nr * Math.sin(f), q.ny, q.nr * Math.cos(f), a * big, q.y, e);
  };
  const strip = (lo: Row, up: Row, e: number) => {
    if (flat) { for (let i = 0; i < seg; i++) st.quad(vert(lo, i, i, e), vert(lo, i + 1, i, e), vert(up, i + 1, i, e), vert(up, i, i, e)); return; }
    const base = st.count; for (const q of [lo, up]) for (let i = 0; i <= seg; i++) vert(q, i, i, e);
    for (let i = 0; i < seg; i++) st.quad(base + i, base + i + 1, base + seg + 2 + i, base + seg + 1 + i);
  };
  strip(bot, top, 0); if (bt) strip(top, capT, 1); if (bb) strip(capB, bot, 1);
  for (const q of [capT, capB]) {
    if (q.r < 1e-5) continue; const base = st.count;
    for (let i = 0; i < seg; i++) { const a = i / seg * 2 * PI, x = q.r * Math.sin(a), z = q.r * Math.cos(a); st.vert(x, q.y, z, 0, q.ny, 0, x, z); }
    for (let i = 1; i < seg - 1; i++) if (q.ny > 0) st.tri(base, base + i, base + i + 1); else st.tri(base, base + i + 1, base + i);
  }
  return st.build();
}

/** Rounds the corners of a closed outline with `n` steps each. */
export function roundCorners(p: P2[], r: number, n: number): P2[] {
  const out: P2[] = [], N = p.length;
  p.forEach((q, i) => {
    const a = p[(i + N - 1) % N], b = p[(i + 1) % N], la = hypot(q[0] - a[0], q[1] - a[1]), lb = hypot(b[0] - q[0], b[1] - q[1]); if (la < 1e-6 || lb < 1e-6) return;
    const d = min(r, la * 0.42, lb * 0.42), s: P2 = [q[0] + (a[0] - q[0]) / la * d, q[1] + (a[1] - q[1]) / la * d], e: P2 = [q[0] + (b[0] - q[0]) / lb * d, q[1] + (b[1] - q[1]) / lb * d];
    for (let k = 0; k <= n; k++) { const t = k / n, A = (1 - t) ** 2, B = 2 * t * (1 - t), C = t * t; out.push([A * s[0] + B * q[0] + C * e[0], A * s[1] + B * q[1] + C * e[1]]); }
  });
  return out;
}

/** The corners of a drawing moved `d` inwards. Null when the sheet is small, or so narrow that the inner outline would cross itself. */
function innerCorners(c: P2[], d: number): P2[] | null {
  const n = c.length, xs = c.map(p => p[0]), ys = c.map(p => p[1]); if (min(max(...xs) - min(...xs), max(...ys) - min(...ys)) < d * 6) return null;
  const en = c.map((p, i): P2 => { const q = c[(i + 1) % n], l = hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[1] - p[1]) / l, (p[0] - q[0]) / l]; });
  const out = c.map((p, i): P2 => { const a = en[(i + n - 1) % n], b = en[i], x = a[0] + b[0], y = a[1] + b[1], l = hypot(x, y) || 1, k = d / max(0.45, Math.sqrt(max(0, (1 + a[0] * b[0] + a[1] * b[1]) / 2))); return [p[0] - x / l * k, p[1] - y / l * k]; });
  return out.every((p, i) => { const j = (i + 1) % n; return (out[j][0] - p[0]) * (c[j][0] - c[i][0]) + (out[j][1] - p[1]) * (c[j][1] - c[i][1]) > 0; }) ? out : null;
}

/** Cut sheet: the outline in XY, `depth` along Z, with rounded corners and chamfered rims. Outer measures as ExtrudeGeometry with the
 *  same `bevel`: the lids lie on the drawn outline, the rim stands `bevel` further out and the lids `bevel` further apart. */
export function sheet(pts: P2[], depth: number, bevel: number, fine = false) {
  const st = new Stock(); let area = 0;
  pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; area += p[0] * q[1] - q[0] * p[1]; });
  const src = (area < 0 ? [...pts].reverse() : pts).filter((p, i, all) => { const q = all[(i + 1) % all.length]; return hypot(q[0] - p[0], q[1] - p[1]) > 1e-6; });
  const steps = fine ? 3 : 2, own = min(0.003, depth * 0.2), c = roundCorners(src, min(0.018, max(0.004, bevel * 1.6)), steps), n = c.length;
  const lidZ = depth / 2 + max(0, bevel), rimZ = bevel > 0 ? depth / 2 : depth / 2 - own, lid = bevel > 0 ? 0 : -own, rim = max(0, bevel);
  const en = c.map((p, i): P2 => { const q = c[(i + 1) % n], l = hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[1] - p[1]) / l, (p[0] - q[0]) / l]; });
  const joint = c.map((_, i) => { const a = en[(i + n - 1) % n], b = en[i], x = a[0] + b[0], y = a[1] + b[1], l = hypot(x, y), dot = a[0] * b[0] + a[1] * b[1]; const m: P2 = l > 1e-6 ? [x / l, y / l] : b; return { m, k: 1 / max(0.5, Math.sqrt(max(0, (1 + dot) / 2))), soft: dot > 0.77 }; });
  const at = (i: number, off: number): P2 => [c[i][0] + joint[i].m[0] * joint[i].k * off, c[i][1] + joint[i].m[1] * joint[i].k * off];
  let run = 0;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, A = at(i, rim), B = at(j, rim), a = at(i, lid), b = at(j, lid), na = joint[i].soft ? joint[i].m : en[i], nb = joint[j].soft ? joint[j].m : en[i], to = run + hypot(c[j][0] - c[i][0], c[j][1] - c[i][1]);
    const v = (p: P2, z: number, q: P2 | number, s: number, e: number) => typeof q === 'number' ? st.vert(p[0], p[1], z, 0, 0, q, s, z, e) : st.vert(p[0], p[1], z, q[0], q[1], 0, s, z, e);
    st.quad(v(A, -rimZ, na, run, 0), v(B, -rimZ, nb, to, 0), v(B, rimZ, nb, to, 0), v(A, rimZ, na, run, 0));
    st.quad(v(A, rimZ, na, run, 1), v(B, rimZ, nb, to, 1), v(b, lidZ, 1, to, 1), v(a, lidZ, 1, run, 1));
    st.quad(v(a, -lidZ, -1, run, 1), v(b, -lidZ, -1, to, 1), v(B, -rimZ, nb, to, 1), v(A, -rimZ, na, run, 1));
    run = to;
  }
  // Larger sheets wear beyond the chamfer: a rim of 26 mm whose edge mask runs out to the inside.
  const rimmed = innerCorners(src, 0.026), outer = c.map((_, i) => at(i, lid)), corner = (i: number) => Math.floor(i / (steps + 1));
  const flat = (rimmed ?? outer).map(p => new THREE.Vector2(p[0], p[1])), faces = THREE.ShapeUtils.triangulateShape(flat, []);
  for (const s of [-1, 1]) {
    if (rimmed) for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, put = (p: P2, e: number) => st.vert(p[0], p[1], s * lidZ, 0, 0, s, p[0], p[1], e), a = put(outer[i], 0.6), b = put(outer[j], 0.6), d = put(rimmed[corner(j)], 0);
      if (s > 0) st.tri(a, b, d); else st.tri(a, d, b);
      if (corner(i) !== corner(j)) { const e = put(rimmed[corner(i)], 0); if (s > 0) st.tri(a, d, e); else st.tri(a, e, d); }
    }
    const base = st.count; for (const p of flat) st.vert(p.x, p.y, s * lidZ, 0, 0, s, p.x, p.y);
    for (const [i, j, k] of faces) { const p = flat[i], q = flat[j], r = flat[k], ccw = (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x) > 0; if (ccw === s > 0) st.tri(base + i, base + j, base + k); else st.tri(base + i, base + k, base + j); }
  }
  return st.build();
}
