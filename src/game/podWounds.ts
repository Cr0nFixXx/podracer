// What a lost Bruchteil leaves on the pod (plan step 3G): torn sheet metal along the seam where it sat, stumps of its spars and lines – and
// the emergency clamps that hold a panel the pilot has patched up in flight. Geometry only, the node audit builds it as well. One mesh per
// bank and one for the cockpit, and it is drawn only while it has something to show.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ALLOY, MASK, Stock, bend, bevelBox, boltParts, setAlloy, sweep, weave } from './forge';
import type { BreakShow } from './podAssembly';
import { restPositions } from './softSkin';
import type { Bruchteil } from './podDamage';

export type Where = 'cockpit' | number;
type Buckets = Map<string, THREE.BufferGeometry>;
/** A place on the seam between a part and the hull: `n` out of the hull, `t` towards the part, `c` along the seam. */
export interface Joint { p: THREE.Vector3; n: THREE.Vector3; t: THREE.Vector3; c: THREE.Vector3 }
export interface Run { part: number; kind: 'torn' | 'clamp'; start: number; count: number }
export interface WoundGeo { where: Where; geo: THREE.BufferGeometry; runs: Run[] }
export interface Seam { part: number; where: Where; joints: Joint[]; /** hull below the part, bare once it is gone (three corners with normals, 18 numbers each) */ scar: number[]; /** cells of 7 cm the part covered */ under: Set<number>; /** longest side of the part, m */ size: number; /** its triangles */ tris: number }

/** hull this close to a part lies under it, m */
const REACH = 0.15;
/** 7 cm cell of a point */
const cell = (x: number, y: number, z: number) => (Math.round(x * 14) + 512) + (Math.round(y * 14) + 512) * 1024 + (Math.round(z * 14) + 512) * 1048576;
const NOT_SHEET = new Set(['glow', 'glass', 'suit', 'skin']);
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const { abs, cos, hypot, max, min, sin } = Math;

/** Small repeatable generator: the same racer tears the same way in every test and on every machine. */
function dice(seed: string) {
  let a = 2166136261; for (let i = 0; i < seed.length; i++) a = Math.imul(a ^ seed.charCodeAt(i), 16777619);
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** Points on the edges of the part's triangles, at most one per 6 cm cell. */
function samples(buckets: Buckets, ranges: { key: string; start: number; count: number }[]) {
  const out: THREE.Vector3[] = [], seen = new Set<number>(), a = V(), b = V(), q = V();
  const put = (p: THREE.Vector3) => { const k = (Math.round(p.x * 17) + 512) + (Math.round(p.y * 17) + 512) * 1024 + (Math.round(p.z * 17) + 512) * 1048576; if (!seen.has(k)) { seen.add(k); out.push(p.clone()); } };
  for (const { key, start, count } of ranges) {
    const g = buckets.get(key); if (!g?.index) continue; const p = restPositions(g), ix = g.index;
    for (let i = start; i < start + count; i += 3) for (let e = 0; e < 3; e++) {
      a.fromArray(p as number[], ix.getX(i + e) * 3); b.fromArray(p as number[], ix.getX(i + (e + 1) % 3) * 3); const n = min(80, Math.ceil(a.distanceTo(b) / 0.06));
      for (let k = 0; k < max(1, n); k++) put(q.lerpVectors(a, b, k / max(1, n)));
    }
  }
  return out;
}

/** Triangles of a bank (or the cockpit) inside `box` that stay whatever breaks off, sorted into cells of 15 cm. */
class Hull {
  private readonly cells = new Map<number, number[]>(); private readonly tris: number[] = []; private readonly nors: number[] = [];
  private readonly T = new THREE.Triangle(); private readonly q = V();
  constructor(buckets: Buckets, cut: Map<string, [number, number][]>, private readonly box: THREE.Box3) {
    const { min: lo, max: hi } = box, C = Hull.C, dim = [hi.x - lo.x, hi.y - lo.y, hi.z - lo.z].map(d => Math.ceil(d / C)), L = [lo.x, lo.y, lo.z], H = [hi.x - lo.x, hi.y - lo.y, hi.z - lo.z], from = [0, 0, 0], to = [0, 0, 0];
    for (const [key, g] of buckets) {
      if (NOT_SHEET.has(key) || !g.index) continue; const ix = g.index.array, P = restPositions(g), N = g.attributes.normal?.array, gone = cut.get(key) ?? []; let r = 0;
      for (let i = 0; i < ix.length; i += 3) {
        while (r < gone.length && i >= gone[r][1]) r++;
        if (r < gone.length && i >= gone[r][0]) { i = gone[r][1] - 3; continue; }
        const a = ix[i] * 3, b = ix[i + 1] * 3, c = ix[i + 2] * 3; let out = false;
        for (let k = 0; k < 3; k++) {
          const l = L[k], s = min(P[a + k], P[b + k], P[c + k]) - l, e = max(P[a + k], P[b + k], P[c + k]) - l;
          if (e < 0 || s > H[k]) { out = true; break; } from[k] = max(0, Math.floor(s / C)); to[k] = min(dim[k], Math.floor(e / C));
        }
        if (out) continue; const id = this.tris.length; this.tris.push(P[a], P[a + 1], P[a + 2], P[b], P[b + 1], P[b + 2], P[c], P[c + 1], P[c + 2]); if (N) this.nors.push(N[a], N[a + 1], N[a + 2], N[b], N[b + 1], N[b + 2], N[c], N[c + 1], N[c + 2]);
        for (let z = from[2]; z <= to[2]; z++) for (let y = from[1]; y <= to[1]; y++) for (let x = from[0]; x <= to[0]; x++) { const k = x + y * 256 + z * 65536, l = this.cells.get(k); if (l) l.push(id); else this.cells.set(k, [id]); }
      }
    }
  }
  static readonly C = 0.15;
  /** nearest point of the hull within REACH, and the way out of it there */
  touch(p: THREE.Vector3, at: THREE.Vector3, n: THREE.Vector3) {
    const { min: lo } = this.box, C = Hull.C, X = Math.floor((p.x - lo.x) / C), Y = Math.floor((p.y - lo.y) / C), Z = Math.floor((p.z - lo.z) / C), { T, q, tris: t } = this; let best = REACH;
    for (let r = 0; r < 27; r++) { // its own cell first: most samples need no other
      const s = r === 0 ? 13 : r <= 13 ? r - 1 : r, x = X + s % 3 - 1, y = Y + Math.floor(s / 3) % 3 - 1, z = Z + Math.floor(s / 9) - 1, l = x < 0 || y < 0 || z < 0 ? undefined : this.cells.get(x + y * 256 + z * 65536); if (!l) continue;
      if (r) { const gx = max(lo.x + x * C - p.x, p.x - lo.x - (x + 1) * C, 0), gy = max(lo.y + y * C - p.y, p.y - lo.y - (y + 1) * C, 0), gz = max(lo.z + z * C - p.z, p.z - lo.z - (z + 1) * C, 0); if (gx * gx + gy * gy + gz * gz > best * best) continue; }
      for (const i of l) { T.a.set(t[i], t[i + 1], t[i + 2]); T.b.set(t[i + 3], t[i + 4], t[i + 5]); T.c.set(t[i + 6], t[i + 7], t[i + 8]); T.closestPointToPoint(p, q); const d = q.distanceTo(p); if (d < best) { best = d; at.copy(q); T.getNormal(n); } }
    }
    return best < REACH && n.lengthSq() > 0.5;
  }
  /** the skin below a part, cut into small triangles: those whose middle lies in a covered cell and that look away from `mid` */
  scar(under: Set<number>, mid: THREE.Vector3, most: number) {
    // Only triangles near a covered cell are cut up. The cutter head of the Gabbro is so dense that cutting all of them cost half a second while the race loaded.
    const near = new Set<number>(); for (const k of under) near.add(((k % 1024) >> 2) + ((Math.floor(k / 1024) % 1024) >> 2) * 256 + (Math.floor(k / 1048576) >> 2) * 65536);
    const slot = (v: number) => (Math.round(v * 14) + 512) >> 2, covers = (a: number[], b: number[], c: number[]) => {
      const x1 = slot(max(a[0], b[0], c[0])), y0 = slot(min(a[1], b[1], c[1])), y1 = slot(max(a[1], b[1], c[1])), z0 = slot(min(a[2], b[2], c[2])), z1 = slot(max(a[2], b[2], c[2]));
      for (let x = slot(min(a[0], b[0], c[0])); x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) if (near.has(x + y * 256 + z * 65536)) return true;
      return false;
    };
    const out: number[] = [], t = this.tris, m = this.nors, e = max(0.075, min(0.22, Math.sqrt(under.size * 0.0051 * 3.3 / max(40, most))));
    const cut = (a: number[], b: number[], c: number[], deep: number) => {
      if (out.length >= most * 18 || !covers(a, b, c)) return; const l = [a, b, c].map((p, i) => { const q = [b, c, a][i]; return hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); }), k = l.indexOf(max(...l));
      if (l[k] > e && deep < 14) { const [p, q, r] = k === 0 ? [a, b, c] : k === 1 ? [b, c, a] : [c, a, b], h = p.map((v, i) => (v + q[i]) / 2); cut(p, h, r, deep + 1); cut(h, q, r, deep + 1); return; }
      if (under.has(cell((a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3))) out.push(...a, ...b, ...c);
    };
    const T = this.T, n = V();
    for (let i = 0; i < t.length; i += 9) {
      T.a.set(t[i], t[i + 1], t[i + 2]); T.b.set(t[i + 3], t[i + 4], t[i + 5]); T.c.set(t[i + 6], t[i + 7], t[i + 8]); T.getNormal(n); if (n.x * (T.a.x - mid.x) + n.y * (T.a.y - mid.y) <= 0.02 * hypot(T.a.x - mid.x, T.a.y - mid.y)) continue;
      const v = (k: number) => [t[i + k], t[i + k + 1], t[i + k + 2], ...(m.length ? [m[i + k], m[i + k + 1], m[i + k + 2]] : [n.x, n.y, n.z])]; cut(v(0), v(3), v(6), 0);
    }
    return out;
  }
}

/** The points of a contact patch that lie on its rim, or on the line where two sheets cross. In the middle of a flat seat nothing tears. */
function rim(touch: { p: THREE.Vector3; n: THREE.Vector3 }[]) {
  const R = 0.22, u = V(), v = V(), d = V(), out: { p: THREE.Vector3; n: THREE.Vector3; c: THREE.Vector3 }[] = [];
  for (const { p, n } of touch) {
    u.set(abs(n.y) < 0.9 ? 0 : 1, abs(n.y) < 0.9 ? 1 : 0, 0).cross(n).normalize(); v.crossVectors(n, u);
    let k = 0, x = 0, y = 0, xx = 0, yy = 0, xy = 0;
    for (const o of touch) { d.subVectors(o.p, p); if (o.p === p || d.lengthSq() > R * R) continue; const a = d.dot(u), b = d.dot(v); k++; x += a; y += b; xx += a * a; yy += b * b; xy += a * b; }
    if (k < 2) { out.push({ p, n, c: u.clone() }); continue; }
    x /= k; y /= k; xx /= k; yy /= k; xy /= k; const tr = xx + yy, root = Math.sqrt(max(0, tr * tr / 4 - (xx * yy - xy * xy))), wide = tr / 2 - root, long = tr / 2 + root;
    const line = wide < 0.2 * long, side = hypot(x, y) > 0.25 * R; if (!line && !side) continue;
    const a = 0.5 * Math.atan2(2 * xy, xx - yy), c = line ? u.clone().multiplyScalar(cos(a)).addScaledVector(v, sin(a)) : u.clone().multiplyScalar(-y).addScaledVector(v, x);
    out.push({ p, n, c: c.normalize() });
  }
  return out;
}

/** `n` points spread as evenly as the list allows */
function spread<T extends { p: THREE.Vector3 }>(list: T[], n: number, gap: number) {
  if (!list.length) return []; const out = [list[0]], far = list.map(o => o.p.distanceTo(list[0].p));
  while (out.length < n) { let k = 0; for (let i = 1; i < far.length; i++) if (far[i] > far[k]) k = i; if (far[k] < gap) break; out.push(list[k]); for (let i = 0; i < far.length; i++) far[i] = min(far[i], list[i].p.distanceTo(list[k].p)); }
  return out;
}

/** Seams of all Bruchteile of a model, or of part `only`: its buckets must still hold the index they were built with (`full`). `middle` = axis of the engine or cockpit next to a point, all in the space of the buckets of `where`. */
export function seams(banks: Buckets[], cockpit: Buckets, breaks: Map<string, BreakShow>, parts: readonly Bruchteil[], middle: (where: Where, at: THREE.Vector3) => THREE.Vector3, only = -1): Seam[] {
  const of = (w: Where) => (w === 'cockpit' ? cockpit : banks[w]), cuts = new Map<Where, Map<string, [number, number][]>>();
  for (const s of breaks.values()) for (const r of s.ranges) { let m = cuts.get(r.where); if (!m) cuts.set(r.where, m = new Map()); const l = m.get(r.key); if (l) l.push([r.start, r.start + r.count]); else m.set(r.key, [[r.start, r.start + r.count]]); }
  for (const m of cuts.values()) for (const l of m.values()) l.sort((a, b) => a[0] - b[0]);
  const out: Seam[] = [];
  parts.forEach((part, index) => {
    if (only >= 0 && index !== only) return; const show = breaks.get(part.id); if (!show) return; const byPlace = new Map<Where, BreakShow['ranges']>();
    for (const r of show.ranges) if (!NOT_SHEET.has(r.key) && !r.kit) { // (an add-on part is bolted on: the sheet tears, not its feet. With them the search would cover the whole engine)
      const l = byPlace.get(r.where); if (l) l.push(r); else byPlace.set(r.where, [r]); }
    for (const [where, ranges] of byPlace) {
      const S = samples(of(where), ranges); if (S.length < 4) continue; const box = new THREE.Box3().setFromPoints(S), dim = box.getSize(V()), size = max(dim.x, dim.y, dim.z), mid = middle(where, box.getCenter(V()));
      const hull = new Hull(of(where), cuts.get(where)!, box.clone().expandByScalar(REACH)), seen = new Set<number>(), touch: { p: THREE.Vector3; n: THREE.Vector3 }[] = [], at = V(), n = V(), away = V();
      for (const p of S) {
        if (!hull.touch(p, at, n)) continue; const k = cell(at.x, at.y, at.z); if (seen.has(k)) continue; seen.add(k);
        if (n.dot(away.set(at.x - mid.x, at.y - mid.y, 0)) < 0) n.negate(); touch.push({ p: at.clone(), n: n.clone() });
      }
      let line = rim(touch);
      if (line.length < 4) { // it hangs free (a probe, a ring on struts): it tears where it comes nearest to the middle
        const near = S.map(p => ({ p, d: hypot(p.x - mid.x, p.y - mid.y, max(0, abs(p.z - mid.z) - 1.2)) })).sort((a, b) => a.d - b.d).slice(0, max(6, Math.round(S.length * 0.05)));
        line = near.map(({ p }) => { const q = V(p.x - mid.x, p.y - mid.y, 0); if (q.length() < 0.05) q.set(0, 0, Math.sign(p.z - mid.z) || 1); q.normalize(); return { p: p.clone(), n: q, c: V(0, 0, 1).addScaledVector(q, -q.z).normalize() }; });
      }
      const joints = line.map(({ p, n: up, c }) => {
        const t = V(); for (const s of S) { const d = away.subVectors(s, p); if (d.lengthSq() < 0.09 && d.dot(up) > -0.01) t.add(d); }
        if (t.length() < 1e-3) t.copy(up); t.normalize(); if (c.lengthSq() < 0.5) c.set(0, 0, 1); c.addScaledVector(t, -c.dot(t)); if (c.length() < 0.1) c.crossVectors(t, up); return { p, n: up, t, c: c.normalize() };
      });
      const tris = ranges.reduce((s, r) => s + r.count / 3, 0); out.push({ part: index, where, joints, scar: hull.scar(seen, mid, max(60, min(900, Math.floor(tris * 0.3)))), under: seen, size, tris });
    }
  });
  return out;
}

/** heat of a stump: cold at the hull, glowing at the very end (further in it would show temper colours for good) */
function hotEnd(g: THREE.BufferGeometry, from: THREE.Vector3, len: number) {
  const m = g.attributes[MASK], p = g.attributes.position, q = V(); for (let i = 0; i < m.count; i++) m.setZ(i, max(0, min(0.62, (q.fromBufferAttribute(p, i).distanceTo(from) / len - 0.62) * 1.7))); return g;
}
/** A tongue of torn sheet: ragged end, rolled up by the force that tore it. */
function tongue(j: Joint, w: number, len: number, rnd: () => number) {
  const dir = j.t.clone().multiplyScalar(0.9).addScaledVector(j.n, 0.35).normalize(), up = V().crossVectors(j.c, dir).normalize(); if (up.dot(j.n) < 0) up.negate();
  const side = V().crossVectors(dir, up).normalize(), curl = (rnd() - 0.3) * 2, lean = (rnd() - 0.5) * 0.6, ph = rnd() * 6, nu = 3, nv = 4, reach = Array.from({ length: nu + 1 }, () => 0.45 + rnd() * 0.55), st = new Stock();
  for (const h of [0.0025, -0.0025]) weave(st, nu, nv, (i, k, K) => {
    const u = i / nu - 0.5, v = k / nv * reach[i], a = curl * v, ahead = len * (abs(curl) > 0.05 ? sin(a) / curl : v), lift = len * (abs(curl) > 0.05 ? (1 - cos(a)) / curl : 0) + 0.011 * sin(9 * u + 5 * v + ph) * v, wide = u * w * (1 - 0.3 * v) + lean * ahead;
    K.x = j.p.x - dir.x * 0.012 + side.x * wide + dir.x * ahead + up.x * (lift + h); K.y = j.p.y - dir.y * 0.012 + side.y * wide + dir.y * ahead + up.y * (lift + h); K.z = j.p.z - dir.z * 0.012 + side.z * wide + dir.z * ahead + up.z * (lift + h);
    K.s = u * w; K.t = v * len; K.edge = i === 0 || i === nu || k === nv ? 1 : 0.35; K.hollow = k ? 0 : 0.5;
  }, { flip: h < 0 });
  return hotEnd(setAlloy(st.build(), ALLOY.iron), j.p, len);
}
/** Raw metal where the part kept the paint off: a thin skin on the hull with a bright, ragged rim. */
function bareSkin(scar: number[], under: Set<number>) {
  const st = new Stock(); for (let i = 0; i < scar.length; i += 6) {
    const [x, y, z, nx, ny, nz] = scar.slice(i, i + 6), side = abs(nx) > abs(ny); let open = 0; for (const [a, b, c] of [[0.07, 0, 0], [-0.07, 0, 0], [0, 0.07, 0], [0, -0.07, 0], [0, 0, 0.07], [0, 0, -0.07]]) if (under.has(cell(x + a, y + b, z + c))) open++;
    st.vert(x + nx * 0.005, y + ny * 0.005, z + nz * 0.005, nx, ny, nz, side ? y : x, z, open < 3 ? 0.95 : 0.12, open < 3 ? 0 : 0.45); if (i % 18 === 12) { const k = st.count; st.tri(k - 3, k - 2, k - 1); }
  }
  return setAlloy(st.build(), ALLOY.burnt);
}
/** broken end of a tube */
function plug(at: THREE.Vector3, dir: THREE.Vector3, r: number) {
  const st = new Stock(), a = V(abs(dir.y) > 0.9 ? 1 : 0, abs(dir.y) > 0.9 ? 0 : 1, 0).cross(dir).normalize(), b = V().crossVectors(dir, a), n = 8, c = st.vert(at.x, at.y, at.z, dir.x, dir.y, dir.z, 0, 0, 1);
  for (let i = 0; i < n; i++) { const w = i / n * 2 * Math.PI, x = cos(w) * r, y = sin(w) * r, l = (i % 2 ? 0.7 : 0.1) * r; st.vert(at.x + a.x * x + b.x * y + dir.x * l, at.y + a.y * x + b.y * y + dir.y * l, at.z + a.z * x + b.z * y + dir.z * l, dir.x, dir.y, dir.z, x, y, 1); }
  for (let i = 0; i < n; i++) st.tri(c, c + 1 + i, c + 1 + (i + 1) % n); return st.build();
}
/** Spars and lines that ran into the part. */
function stumps(j: Joint[], size: number, rnd: () => number, fine: boolean) {
  const out: THREE.BufferGeometry[] = [], n = min(j.length, size > 0.9 ? 3 : 2);
  spread(j, n, 0.12).forEach((q, i) => {
    const dir = q.t.clone().multiplyScalar(0.85).addScaledVector(q.n, 0.5).normalize(), len = min(0.3, 0.12 + size * 0.07 + rnd() * 0.08), r = 0.011 + rnd() * 0.008, end = q.p.clone().addScaledVector(dir, len).addScaledVector(q.c, (rnd() - 0.5) * 0.14);
    const path = bend([q.p.clone().addScaledVector(dir, -0.04), q.p.clone().addScaledVector(dir, len * 0.55), end], 0.05, fine ? 5 : 2), last = end.clone().sub(path[path.length - 2]).normalize();
    out.push(hotEnd(setAlloy(sweep(path, r, fine ? 10 : 6), ALLOY.iron), q.p, len), hotEnd(plug(end, last, r), q.p, len));
    // a line next to it, hanging from its last clip
    const from = q.p.clone().addScaledVector(q.c, (i % 2 ? -1 : 1) * 0.05), out2 = from.clone().addScaledVector(dir, 0.07 + rnd() * 0.05), drop = out2.clone().add(V((rnd() - 0.5) * 0.08, -0.1 - rnd() * 0.12, (rnd() - 0.6) * 0.16));
    out.push(setAlloy(sweep(bend([from, out2, drop], 0.05, fine ? 6 : 3), 0.007, fine ? 8 : 5), ALLOY.burnt));
    for (let k = 0; k < 2; k++) out.push(setAlloy(sweep([drop, drop.clone().add(V((rnd() - 0.5) * 0.05, -0.02 - rnd() * 0.02, (rnd() - 0.5) * 0.05))], 0.0022, 4), ALLOY.brass));
  });
  return out;
}
/** An angle of anodised sheet across the seam: one leg on the hull, one on the part, a bolt through each. */
function clamp(j: Joint, fine: boolean) {
  const { p, n, t, c } = j, legs: [THREE.Vector3, THREE.Vector3][] = [], a = t.clone().negate().addScaledVector(n, t.dot(n)); if (a.length() < 0.35) a.crossVectors(c, n); a.normalize();
  const face = V().crossVectors(t, c), way = face.dot(a); if ((abs(way) > 0.3 ? way : face.dot(n)) < 0) face.negate(); legs.push([a, n], [t, face.normalize()]);
  const out: THREE.BufferGeometry[] = [], M = new THREE.Matrix4(), x = V(), z = V();
  for (const [leg, up] of legs) {
    z.copy(leg).addScaledVector(up, -leg.dot(up)).normalize(); x.crossVectors(up, z).normalize(); const set = (g: THREE.BufferGeometry, along: number, lift: number) => { M.makeBasis(x, up, z).setPosition(p.x + z.x * along + up.x * lift, p.y + z.y * along + up.y * lift, p.z + z.z * along + up.z * lift); return g.applyMatrix4(M); };
    out.push(set(setAlloy(bevelBox(0.058, 0.009, 0.115, 0.003, fine), ALLOY.anodised), 0.05, 0.007)); for (const b of boltParts(0.0115, fine)) out.push(set(b, 0.074, 0.0115));
  }
  return out;
}

/** Builds the torn seams and the clamps of a model, merged per bank and for the cockpit. */
export function woundGeometry(podId: string, list: Seam[], fine: boolean): WoundGeo[] {
  const places = new Map<Where, { list: THREE.BufferGeometry[]; runs: Run[]; at: number }>();
  for (const s of list) {
    if (!s.joints.length) continue; let P = places.get(s.where); if (!P) places.set(s.where, P = { list: [], runs: [], at: 0 }); const rnd = dice(`${podId}/${s.part}/${s.where}`), place = P;
    const add = (kind: Run['kind'], made: THREE.BufferGeometry[]) => { const count = made.reduce((k, g) => k + g.index!.count, 0); place.list.push(...made); place.runs.push({ part: s.part, kind, start: place.at, count }); place.at += count; };
    // never more triangles than the part takes away
    const gap = max(0.07, min(0.14, s.size * 0.07)), n = max(4, min(fine ? 34 : 18, Math.floor(s.tris * 0.3 / 48))), rich = fine && s.tris > 5000;
    add('torn', [...(s.scar.length ? [bareSkin(s.scar, s.under)] : []), ...spread(s.joints, n, gap).map(j => tongue(j, gap * (1.2 + rnd() * 0.8), min(0.3, 0.07 + s.size * 0.06 + rnd() * 0.11), rnd)), ...stumps(s.joints, s.size, rnd, rich)]);
    add('clamp', spread(s.joints, s.size > 1.2 ? 4 : 3, 0.16).flatMap(j => clamp(j, rich)));
  }
  return [...places].map(([where, P]) => { const geo = mergeGeometries(P.list, false); if (!geo) throw new Error(`pod wounds: cannot merge ${podId} ${where}`); P.list.forEach(g => g.dispose()); geo.computeBoundingSphere(); return { where, geo, runs: P.runs }; });
}

/** Frays the torn side of a flying piece: the corners next to the seam are pulled out of line, the same way each time. */
export function frayer(list: Seam[]) {
  const at = new Map<string, Joint[]>(); for (const s of list) at.set(`${s.part}/${s.where}`, spread(s.joints, 40, 0.06));
  const noise = (x: number, y: number, z: number) => { const s = sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
  return (part: number, where: Where, q: THREE.Vector3) => {
    let best = 0.15, j: Joint | null = null; for (const o of at.get(`${part}/${where}`) ?? []) { const d = o.p.distanceTo(q); if (d < best) { best = d; j = o; } } if (!j) return;
    const k = 1 - best / 0.15, a = noise(Math.round(q.x * 40), Math.round(q.y * 40), Math.round(q.z * 40)), b = noise(Math.round(q.z * 40) + 9, Math.round(q.x * 40), Math.round(q.y * 40));
    q.addScaledVector(j.t, k * a * 0.13).addScaledVector(j.c, k * (b - 0.5) * 0.07).addScaledVector(j.n, k * (a - 0.4) * 0.05);
  };
}

/** The wounds of one pod on screen. */
export class Wounds {
  private readonly meshes: { m: THREE.Mesh; full: ArrayLike<number>; runs: Run[] }[] = []; private lost = 0; private held = 0; private heat = 0;
  constructor(private readonly parent: (where: Where) => THREE.Object3D | undefined, private readonly material: THREE.Material) {}
  add(geos: WoundGeo[]) {
    this.meshes.push(...geos.flatMap(({ where, geo, runs }) => {
      const p = this.parent(where); if (!p) return []; const m = new THREE.Mesh(geo, this.material); m.name = `Risse-${where}`; m.visible = false; m.castShadow = false; m.receiveShadow = true; m.userData.glow = 0; p.add(m);
      return [{ m, full: (geo.index!.array as Uint32Array).slice(), runs }];
    })); this.draw();
  }
  /** bit i = part i is gone / is held by clamps */
  show(lost: number, held: number) {
    if (lost === this.lost && held === this.held) return; if (lost & ~this.lost) this.heat = 1; if (!lost) this.heat = 0; this.lost = lost; this.held = held; this.draw();
  }
  private draw() {
    for (const { m, full, runs } of this.meshes) {
      const ix = m.geometry.index!, to = ix.array as Uint32Array; let w = 0;
      for (const r of runs) if (((r.kind === 'torn' ? this.lost : this.held & ~this.lost) >> r.part) & 1) for (let i = r.start; i < r.start + r.count; i++) to[w++] = full[i];
      m.visible = w > 0; m.geometry.setDrawRange(0, w); ix.needsUpdate = true;
    }
  }
  /** the fresh edge glows and cools */
  step(dt: number) { if (this.heat <= 0) return; this.heat = max(0, this.heat - max(0, dt) / 3.5); const k = this.heat * this.heat; for (const { m } of this.meshes) m.userData.glow = k; }
  get drawn() { return this.meshes.reduce((n, { m }) => n + (m.visible ? m.geometry.drawRange.count / 3 : 0), 0); }
}

/** Seams, torn edges and clamps of one pod. A seam takes 10 to 90 ms, so it is worked out when it is first needed, one per picture. The race
 *  asks for all of them while it loads (`all`), a Gegner and the hangar never do. */
export class Scars {
  private sewn = 0; private readonly list: Seam[] = []; private readonly wounds: Wounds; private rag: ReturnType<typeof frayer> | null = null;
  /** `intact` = the buckets with every triangle in them, also those that are cut out of the picture by now; `keep` takes over new geometry, `bend` lets it follow the dents */
  constructor(private readonly o: { id: string; parts: readonly Bruchteil[]; breaks: Map<string, BreakShow>; intact: (where: Where) => Buckets; banks: number; middle: (where: Where, at: THREE.Vector3) => THREE.Vector3;
    parent: (where: Where) => THREE.Object3D | undefined; material: THREE.Material; fine: boolean; keep: (g: THREE.BufferGeometry) => void; bend: (where: Where, g: THREE.BufferGeometry) => void }) { this.wounds = new Wounds(o.parent, o.material); }
  private sew(i: number) {
    if ((this.sewn >> i) & 1) return; this.sewn |= 1 << i; const { o } = this, made = seams(Array.from({ length: o.banks }, (_, b) => o.intact(b)), o.intact('cockpit'), o.breaks, o.parts, o.middle, i);
    const geos = woundGeometry(o.id, made, o.fine); for (const w of geos) { o.keep(w.geo); o.bend(w.where, w.geo); } this.list.push(...made); this.rag = null; this.wounds.add(geos);
  }
  all() { this.o.parts.forEach((_, i) => this.sew(i)); }
  step(dt: number, lost: number, held: number) { const want = (lost | held) & ~this.sewn; if (want) this.sew(31 - Math.clz32(want & -want)); this.wounds.show(lost, held); this.wounds.step(dt); }
  /** tears the seam of a flying piece */
  readonly fray = (part: number, where: Where, q: THREE.Vector3) => { this.sew(part); (this.rag ??= frayer(this.list))(part, where, q); };
}
