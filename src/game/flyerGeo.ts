// Flight decor: craft on fixed routes in three layers, terraces with guests and holo boards. All shapes are inventions of this game.
// Geometry only (no materials, no three/webgpu, no DOM – the node checks build every model): each kind is ONE body geometry with
// vertex colours, in metres, nose towards +z, and one geometry of everything that glows (engines, lamps, the holo picture).
// `flyers.ts` instances and moves them.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** layers of the sky from below: porter (working drone), ferry, saddler (freight) · terrace = guests above the stands · holo = a board */
export type FlyerKind = 'porter' | 'ferry' | 'saddler' | 'terrace' | 'holo';
export type FlyerPlan = Record<FlyerKind, number>;

/** Busy freight routes and sparse shuttle links on the other worlds. */
export const FLYERS_BEFORE = 40, FLYERS_SHARE = 0.72;
/** How many flyers a world gets: `scale` = graphics detail × track-length density, as `place()` scaled the airships. */
export function flyerTotal(scale: number): number { return Math.min(42, Math.floor(Math.floor(FLYERS_BEFORE * scale) * FLYERS_SHARE)); }
/** `hadAirships` selects the higher capacity of the trade hubs. */
export function flyerPlan(themeId: string, hadAirships: boolean, scale: number): FlyerPlan {
  const pl: FlyerPlan = { porter: 0, ferry: 0, saddler: 0, terrace: 0, holo: 0 }, total = flyerTotal(scale);
  /** `n` craft in layers: drones below, ferries between, freight on top – every layer that has a share gets at least one */
  const layers = (n: number, low: number, mid: number) => { pl.porter = low ? Math.max(1, Math.round(n * low)) : 0; pl.ferry = mid ? Math.max(1, Math.min(n - pl.porter, Math.round(n * mid))) : 0; pl.saddler = n - pl.porter - pl.ferry; };
  pl.holo = Math.max(2, Math.min(6, Math.round(total * 0.13)));
  if (!hadAirships) {
    const local = Math.max(4, Math.min(14, Math.round(5.2*scale)));
    // (the moon and the foundries of Mustafar see freight, everybody else is visited by a ferry)
    if (themeId === 'oovo' || themeId === 'lava') layers(local, 0.55, 0); else layers(local, 0.6, 0.4);
    return pl;
  }
  pl.holo = Math.min(pl.holo, total);
  const rest = total - pl.holo;
  if (themeId === 'aquilaris') layers(rest, 0.4, 0.4);
  else { pl.terrace = Math.min(6, Math.max(2, Math.round(total * 0.26)), Math.max(0, rest - 3)); layers(rest - pl.terrace, 0.45, 0.25); }
  return pl;
}

type V3 = [number, number, number];
type Col = V3 | ((x: number, y: number, z: number) => V3);
const TAU = Math.PI * 2;
const C = (hex: string): V3 => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
const hash = (a: number, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

/** A part ready to merge: non-indexed, no uv, vertex colours. `flat`: every face gets its own normal (plates, boxes). */
function part(g: THREE.BufferGeometry, col: Col, flat = false): THREE.BufferGeometry {
  const n = g.index ? g.toNonIndexed() : g; if (n !== g) g.dispose();
  n.deleteAttribute('uv'); if (flat || !n.attributes.normal) n.computeVertexNormals();
  const p = n.attributes.position, a = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const c = typeof col === 'function' ? col(p.getX(i), p.getY(i), p.getZ(i)) : col; a[i * 3] = c[0]; a[i * 3 + 1] = c[1]; a[i * 3 + 2] = c[2]; }
  n.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return n;
}
function merge(parts: THREE.BufferGeometry[]): THREE.BufferGeometry { const g = mergeGeometries(parts)!; parts.forEach(p => p.dispose()); g.computeBoundingSphere(); g.computeBoundingBox(); return g; }
/** Skin over `n` cross-sections (rings of the same number of points, each a closed loop), ends closed with a fan. */
function loft(rings: V3[][], capA = true, capB = true): THREE.BufferGeometry {
  const m = rings[0].length, P: number[] = [], idx: number[] = [];
  for (const r of rings) for (const v of r) P.push(v[0], v[1], v[2]);
  for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < m; i++) { const a = k * m + i, b = k * m + (i + 1) % m, c = a + m, d = b + m; idx.push(a, b, c, b, d, c); }
  const cap = (k: number, flip: boolean) => { const r = rings[k], c = P.length / 3; let x = 0, y = 0, z = 0; for (const v of r) { x += v[0]; y += v[1]; z += v[2]; } P.push(x / m, y / m, z / m); for (let i = 0; i < m; i++) { const a = k * m + i, b = k * m + (i + 1) % m; if (flip) idx.push(c, b, a); else idx.push(c, a, b); } };
  if (capA) cap(0, true); if (capB) cap(rings.length - 1, false);
  // which way the rings run decides which side is out: a solid with its faces inside out (negative volume) gets them turned
  let vol = 0; for (let t = 0; t < idx.length; t += 3) { const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3; vol += P[a] * (P[b + 1] * P[c + 2] - P[b + 2] * P[c + 1]) - P[a + 1] * (P[b] * P[c + 2] - P[b + 2] * P[c]) + P[a + 2] * (P[b] * P[c + 1] - P[b + 1] * P[c]); }
  if (vol < 0) for (let t = 0; t < idx.length; t += 3) { const k = idx[t + 1]; idx[t + 1] = idx[t + 2]; idx[t + 2] = k; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/** Solid of revolution about the y axis: profile points (radius, y) from the top centre to the bottom centre. */
function revolve(profile: [number, number][], seg: number, sx = 1, sz = 1): THREE.BufferGeometry {
  const rings: V3[][] = profile.map(([r, y]) => Array.from({ length: seg }, (_, i) => { const a = -i / seg * TAU; return [Math.cos(a) * r * sx, y, Math.sin(a) * r * sz] as V3; }));
  return loft(rings, true, true);
}
/** Round tube along a polyline. */
function tube(pts: V3[], r: number | number[], sides = 6): THREE.BufferGeometry {
  const rings: V3[][] = []; let u = new THREE.Vector3(0, 1, 0);
  for (let j = 0; j < pts.length; j++) {
    const a = pts[Math.max(0, j - 1)], b = pts[Math.min(pts.length - 1, j + 1)], t = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
    if (Math.abs(u.dot(t)) > 0.95) u = new THREE.Vector3(1, 0, 0);
    u = u.clone().addScaledVector(t, -u.dot(t)).normalize(); const v = new THREE.Vector3().crossVectors(t, u), rr = typeof r === 'number' ? r : r[j];
    rings.push(Array.from({ length: sides }, (_, i) => { const an = i / sides * TAU, c = Math.cos(an) * rr, s = Math.sin(an) * rr; return [pts[j][0] + v.x * c + u.x * s, pts[j][1] + v.y * c + u.y * s, pts[j][2] + v.z * c + u.z * s] as V3; }));
  }
  return loft(rings, true, true);
}
const boxG = (w: number, h: number, d: number, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
// ------------------------------------------------------------------ craft of this game (plan step 2J): shapes and names of their own
/** shroud of a turbine round the z axis: radius to its middle, thickness, length */
const shroud = (x: number, y: number, z: number, r: number, t: number, l: number, seg = 22) => { const g = new THREE.TorusGeometry(r, t, 7, seg).scale(1, 1, l / (2 * t)).translate(x, y, z); g.computeVertexNormals(); return g; };
const rod = (r0: number, r1: number, l: number, x: number, y: number, z: number, seg = 10) => new THREE.CylinderGeometry(r0, r1, l, seg).rotateX(Math.PI / 2).translate(x, y, z); // (`r0` = its front end)
/** ringed turbine: shroud, hub and swirl vanes into `body`, the light of its exhaust into `glow` */
function turbine(body: THREE.BufferGeometry[], glow: THREE.BufferGeometry[], x: number, y: number, z: number, r: number, l: number, coat: Col, dark: Col) {
  body.push(part(shroud(x, y, z, r, r * 0.17, l), coat), part(rod(r * 0.08, r * 0.26, l * 1.25, x, y, z + l * 0.05), dark), part(shroud(x, y, z + l * 0.36, r * 1.13, r * 0.07, l * 0.16), dark));
  for (let k = 0; k < 7; k++) body.push(part(boxG(r * 0.86, r * 0.07, l * 0.42, r * 0.52).rotateX(0.5).rotateZ(k / 7 * TAU).translate(x, y, z), dark, true));
  glow.push(new THREE.RingGeometry(r * 0.28, r * 0.84, 20).rotateY(Math.PI).translate(x, y, z - l * 0.4));
}

/** Sattelfrachter, the heavy layer: a spine of girders, six-sided drums slung over it in pairs like saddlebags, the bridge a lantern under
 *  the bow, four ringed turbines on swept booms, a comb of aerials at the stern. */
function saddlerGeometry() {
  const body: THREE.BufferGeometry[] = [], glow: THREE.BufferGeometry[] = [];
  const STEEL = C('#8c8d86'), DARK = C('#2f3337'), BAND = C('#24272a'), GLASS = C('#0f1a20'), DRUMS = ['#b98638', '#3e6c70', '#94452f', '#cbbfa4', '#5a6845', '#7a5c74'].map(C), half = 21, top = 1.9, low = -1.0;
  for (const [x, y] of [[-1.35, top], [1.35, top], [0, low]]) body.push(part(tube([[x, y, -half], [x, y, half]], 0.27, 6), STEEL));
  for (let k = 0; k < 10; k++) { const a = -half + k * 4.2, m = a + 2.1, b = a + 4.2; for (const s of [-1, 1]) body.push(part(tube([[s * 1.35, top, a], [0, low, m], [s * 1.35, top, b]], 0.13, 4), STEEL)); body.push(part(tube([[-1.35, top, a], [1.35, top, b]], 0.1, 4), STEEL)); }
  for (let k = 0; k < 5; k++) { const z = -14.2 + k * 7; for (const s of [-1, 1]) {
    const col = DRUMS[(k * 2 + (s > 0 ? 1 : 0) + (k >> 1)) % DRUMS.length], x = s * 4.05, y = -1.35;
    body.push(part(rod(2.35, 2.35, 6.1, x, y, z, 6), (_x, _y, pz) => (hash(Math.round(pz * 1.3), k + s) > 0.82 ? [col[0] * 0.72, col[1] * 0.72, col[2] * 0.72] as V3 : col), true), part(rod(1.5, 1.5, 6.5, x, y, z, 6), DARK, true));
    for (const d of [-1.9, 1.9]) body.push(part(rod(2.5, 2.5, 0.42, x, y, z + d, 6), BAND, true));
  } for (const d of [-1.9, 1.9]) body.push(part(tube([[-4.05, 1.1, z + d], [-1.5, 2.45, z + d], [1.5, 2.45, z + d], [4.05, 1.1, z + d]], 0.2, 5), BAND)); }
  body.push(part(revolve([[0.25, 1.5], [1.7, 1.15], [2.25, 0.3], [2.25, -1.0], [1.55, -1.9], [0.3, -2.2]], 10, 1, 1.2).translate(0, -2.6, 19.2), (_x, y) => (y < -2.45 && y > -3.55 ? GLASS : y > -1.8 ? STEEL : DRUMS[3])));
  body.push(part(tube([[0, low, 17], [0, -1.6, 19.2]], 0.5, 6), DARK));
  for (let k = -2; k <= 2; k++) glow.push(boxG(0.42, 0.5, 0.12).translate(0, -3.0, 2.72).rotateY(k * 0.42).translate(0, 0, 19.2));
  for (const [z, w, sweep] of [[12.5, 10.2, -2.6], [-13.5, 11.4, -3.4]]) for (const s of [-1, 1]) { body.push(part(tube([[s * 1.35, top, z], [s * w * 0.6, top + 1.0, z + sweep * 0.45], [s * (w - 2.2), top + 1.1, z + sweep]], [0.42, 0.34, 0.3], 6), STEEL)); turbine(body, glow, s * w, top + 1.1, z + sweep, 2.0, 3.4, DRUMS[2], DARK); }
  for (let k = 0; k < 4; k++) body.push(part(tube([[-0.9 + k * 0.6, top, -20.2], [-0.9 + k * 0.6, top + 3.6 + (k % 2) * 1.7, -20.6]], [0.09, 0.04], 5), DARK)); body.push(part(boxG(2.6, 0.14, 0.14, 0, top + 3.0, -20.5), DARK, true));
  return { body: merge(body), glow: merge(glow) };
}

/** Kielfähre, the middle layer: an upright blade of a hull, bow and stern drawn up like a new moon, two rows of lit windows along it and a
 *  pair of turbines on short stubs low at the keel. */
function ferryGeometry() {
  const body: THREE.BufferGeometry[] = [], glow: THREE.BufferGeometry[] = [];
  const HULL = C('#d8d2c2'), KEEL = C('#7b3326'), LINE = C('#29424c'), DARK = C('#2b2f33'), n = 22, half = 17;
  const mid = (z: number) => 5.2 * (z / half) ** 2, room = (z: number) => Math.max(0.02, 1 - (Math.abs(z) / half) ** 2.2), up = (z: number) => mid(z) + 3.9 * room(z) ** 0.55, down = (z: number) => mid(z) - 5.4 * room(z) ** 0.75, wide = (z: number) => 1.75 * room(z) ** 0.6;
  body.push(part(loft(Array.from({ length: n + 1 }, (_, k) => { const z = -half + (2 * half * k) / n, u = up(z), d = down(z), w = wide(z), c = (u + d) / 2, h = (u - d) / 2; return Array.from({ length: 36 }, (_, i) => { const a = (i / 36) * TAU, s = Math.sin(a), e = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.62; return [e * w * (s < 0 ? 1 + s * 0.55 : 1 - s * 0.2), c + s * h, z] as V3; }); })),
    (_x, y, z) => { const t = y - mid(z); return t < -2.3 ? KEEL : t < -1.95 ? LINE : t > 2.9 ? LINE : HULL; }));
  for (const s of [-1, 1]) {
    for (const [row, count] of [[1.55, 15], [-0.35, 17]]) for (let k = 0; k < count; k++) { const z = (k - (count - 1) / 2) * 1.55; glow.push(boxG(0.1, 0.62, 0.86).translate(s * (wide(z) * 0.985 + 0.01), mid(z) + row, z)); }
    body.push(part(tube([[s * 0.7, -3.4, -2.5], [s * 3.3, -3.9, -3.6]], [0.8, 0.55], 8), KEEL)); turbine(body, glow, s * 5.0, -3.9, -3.8, 1.45, 4.2, HULL, DARK);
    body.push(part(tube([[s * 0.5, -4.6, 5.4], [s * 2.2, -5.9, 5.0]], [0.24, 0.12], 6), DARK), part(boxG(0.5, 0.2, 4.6, s * 2.3, -6.0, 4.4), DARK, true)); // (the skids it lands on)
  }
  for (let k = 0; k < 6; k++) { const z = -10.5 + k * 4.2; body.push(part(boxG(0.34, 0.75, 1.5, 0, up(z) + 0.12, z), LINE, true)); }
  body.push(part(tube([[0, up(-13), -13], [0, up(-13) + 3.4, -14.6]], [0.12, 0.05], 5), DARK)); glow.push(boxG(0.3, 0.3, 0.3, 0, up(-13) + 3.5, -14.65));
  return { body: merge(body), glow: merge(glow) };
}

/** Ringträger, the low layer: a working drone. An open ring, three ducted fans set into it, the pilot-less brain in the middle, a crate on
 *  four cables below. */
function porterGeometry() {
  const body: THREE.BufferGeometry[] = [], glow: THREE.BufferGeometry[] = [];
  const COAT = C('#c9762c'), DARK = C('#2c3034'), PALE = C('#b9b7ac'), CRATE = C('#5c7168'), BAND = C('#33403b'), R = 3.4;
  const flat = (g: THREE.BufferGeometry) => g.rotateX(Math.PI / 2);
  for (let k = 0; k < 3; k++) { const a0 = (k / 3) * TAU + Math.PI / 2 + 0.44, a1 = a0 + TAU / 3 - 0.88; body.push(part(tube(Array.from({ length: 7 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / 6; return [Math.cos(a) * R, 0, Math.sin(a) * R] as V3; }), 0.26, 6), COAT)); }
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * TAU + Math.PI / 2, x = Math.cos(a) * R, z = Math.sin(a) * R;
    body.push(part(flat(shroud(0, 0, 0, 1.42, 0.2, 0.95, 20)).translate(x, 0, z), PALE), part(new THREE.CylinderGeometry(0.24, 0.32, 0.8, 9).translate(x, 0, z), DARK), part(tube([[x * 0.2, 0.05, z * 0.2], [x * 0.62, 0.05, z * 0.62]], 0.2, 6), DARK));
    for (let b = 0; b < 5; b++) body.push(part(boxG(1.15, 0.05, 0.3, 0.68).rotateX(0.42).rotateY((b / 5) * TAU).translate(x, 0.1, z), DARK, true));
    glow.push(boxG(0.2, 0.16, 0.2, x * 1.44, 0.05, z * 1.44));
  }
  body.push(part(revolve([[0.1, 0.78], [0.7, 0.62], [1.02, 0.12], [0.9, -0.4], [0.35, -0.62]], 14), (_x, y) => (y > 0.3 ? COAT : DARK)), part(rod(0.2, 0.34, 0.5, 0, 0.1, 1.05), DARK)); glow.push(new THREE.CircleGeometry(0.19, 10).translate(0, 0.1, 1.32), new THREE.CircleGeometry(0.4, 12).rotateX(Math.PI / 2).translate(0, -0.64, 0));
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) body.push(part(tube([[x * 0.5, -0.45, z * 0.5], [x * 1.25, -3.1, z * 1.05]], 0.045, 4), DARK));
  body.push(part(boxG(2.7, 1.75, 2.3, 0, -4.0, 0), CRATE, true)); for (const x of [-0.95, 0.95]) body.push(part(boxG(0.24, 1.9, 2.42, x, -4.0, 0), BAND, true)); body.push(part(boxG(2.82, 0.2, 2.42, 0, -3.1, 0), BAND, true));
  return { body: merge(body), glow: merge(glow) };
}

/** Schwebeterrasse: a half-moon balcony that lifts a dozen guests above the stands. Its round side with the rail looks at the road (+z), two
 *  ducted fans sit under the straight side, bunting hangs between the lamp posts. */
function terraceGeometry() {
  const body: THREE.BufferGeometry[] = [], glow: THREE.BufferGeometry[] = [];
  const DECK = C('#6f665a'), TRIM = C('#b5532f'), DARK = C('#2d3135'), PALE = C('#d9d0bb'), CLOTH = ['#a34a32', '#d5b06a', '#3f7674', '#e4dcc6', '#6d5a8a', '#58713f', '#c27c3a'].map(C), SKIN = ['#8a5a3c', '#c99770', '#5f3c28', '#dcb08c'].map(C);
  const rim = (a: number, r = 1): [number, number] => [Math.cos(a) * 4.2 * r, Math.sin(a) * 3.9 * r - 1.3], arc = Array.from({ length: 19 }, (_, i) => (i / 18) * Math.PI), slab = (y: number, r: number) => arc.map(a => { const [x, z] = rim(a, r); return [x, y, z] as V3; });
  body.push(part(loft([slab(0, 1), slab(-0.16, 1.03), slab(-0.42, 1.0), slab(-0.75, 0.62)]), (_x, y) => (y > -0.05 ? DECK : y > -0.3 ? TRIM : DARK)));
  for (const y of [0.55, 1.05]) body.push(part(tube(arc.map(a => { const [x, z] = rim(a, 0.97); return [x, y, z] as V3; }), y > 1 ? 0.055 : 0.032, 5), y > 1 ? PALE : DARK));
  for (let i = 0; i < 19; i += 2) { const [x, z] = rim(arc[i], 0.97); body.push(part(tube([[x, -0.05, z], [x, 1.05, z]], 0.035, 4), DARK)); }
  for (const s of [-1, 1]) {
    body.push(part(new THREE.TorusGeometry(0.82, 0.13, 6, 18).scale(1, 1, 2.2).rotateX(Math.PI / 2).translate(s * 2.75, -0.55, -2.15), PALE), part(boxG(1.5, 0.06, 0.24).rotateY(0.6).translate(s * 2.75, -0.5, -2.15), DARK, true), part(boxG(1.5, 0.06, 0.24).rotateY(2.2).translate(s * 2.75, -0.5, -2.15), DARK, true));
    body.push(part(tube([[s * 3.95, 0, -1.25], [s * 3.95, 2.9, -1.25], [s * 3.5, 3.2, -1.05]], [0.07, 0.05, 0.04], 5), DARK)); glow.push(new THREE.SphereGeometry(0.17, 8, 6).translate(s * 3.42, 3.1, -1.02));
  }
  for (let k = 0; k < 13; k++) { const t = (k + 0.5) / 13, x = -3.95 + 7.9 * t, y = 2.85 - 0.75 * Math.sin(Math.PI * t), f = new THREE.CylinderGeometry(0.2, 0.01, 0.42, 3).scale(1, 1, 0.16).translate(x, y - 0.2, -1.25); body.push(part(f, CLOTH[k % CLOTH.length], true)); }
  body.push(part(tube(Array.from({ length: 9 }, (_, i) => [-3.95 + 7.9 * (i / 8), 2.88 - 0.75 * Math.sin((Math.PI * i) / 8), -1.25] as V3), 0.02, 4), DARK), part(boxG(5.2, 0.42, 0.5, 0, 0.21, -0.95), TRIM, true));
  for (let k = 0; k < 12; k++) { const a = 0.28 + (k % 7) * 0.43 + (k > 6 ? 0.22 : 0), [x, z] = rim(a, k > 6 ? 0.5 : 0.8), c = CLOTH[(k * 3 + 1) % CLOTH.length], s = SKIN[k % 4], h = 0.94 + hash(k, 3) * 0.14, g: THREE.BufferGeometry[] = [];
    g.push(part(new THREE.CylinderGeometry(0.15, 0.25, 1.22 * h, 8).translate(0, 0.61 * h, 0), c), part(new THREE.SphereGeometry(0.2, 8, 5).scale(1.15, 0.7, 0.8).translate(0, 1.24 * h, 0), c), part(new THREE.SphereGeometry(0.125, 8, 6).translate(0, 1.52 * h, 0.01), s));
    for (const q of [-1, 1]) g.push(part(tube((k + (q > 0 ? 1 : 0)) % 3 ? [[q * 0.2, 1.26 * h, 0], [q * 0.29, 0.95 * h, 0.1], [q * 0.2, 0.86 * h, 0.27]] : [[q * 0.2, 1.26 * h, 0], [q * 0.33, 1.55 * h, 0.05], [q * 0.27, 1.92 * h, 0.08]], 0.045, 5), c));
    for (const f of g) { f.rotateY((hash(k, 7) - 0.5) * 0.7).translate(x, 0, z); body.push(f); } }
  return { body: merge(body), glow: merge(glow) };
}

// ------------------------------------------------------------------ holo billboard
/** Picture of a holo billboard, metres. */
export const HOLO_W = 10, HOLO_H = 5.6;
/** Holo billboard: a small projector that hovers beside the track – a bar with two emitter prongs on a repulsor puck – and the
 *  picture it throws above itself. The picture is the glow geometry: two quads back to back (it reads the right way round from
 *  both sides) with texture coordinates 0 … 1; `flyers.ts` maps them onto one advertisement of the atlas. */
function holoGeometry() {
  const body: THREE.BufferGeometry[] = [];
  const METAL = C('#4d525a'), DARK = C('#25282d'), LAMP = C('#9fd8ff');
  body.push(part(boxG(HOLO_W * 0.86, 0.34, 0.6, 0, 0, 0), METAL, true), part(tube([[0, -0.17, 0], [0, -0.75, 0]], [0.7, 0.45], 10), DARK));
  for (const sd of [-1, 1]) { body.push(part(boxG(0.22, 1.15, 0.22, sd * HOLO_W * 0.43, 0.7, 0), METAL, true), part(boxG(0.34, 0.12, 0.34, sd * HOLO_W * 0.43, 1.3, 0), LAMP, true)); }
  body.push(part(boxG(HOLO_W * 0.7, 0.06, 0.2, 0, 0.2, 0), LAMP, true));
  const y0 = 1.5, P: number[] = [], UV: number[] = [], idx: number[] = [];
  for (const back of [0, 1]) { // front faces +z, the back −z with the picture mirrored back
    const o = P.length / 3, s = back ? -1 : 1;
    P.push(-s * HOLO_W / 2, y0, 0, s * HOLO_W / 2, y0, 0, s * HOLO_W / 2, y0 + HOLO_H, 0, -s * HOLO_W / 2, y0 + HOLO_H, 0); UV.push(0, 0, 1, 0, 1, 1, 0, 1); idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  const pic = new THREE.BufferGeometry(); pic.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); pic.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); pic.setIndex(idx); pic.computeVertexNormals(); pic.computeBoundingBox(); pic.computeBoundingSphere();
  return { body: merge(body), glow: pic };
}

/** The model of a flyer: `body` with vertex colours, `glow` = what shines (null: nothing). Built fresh on every call – the caller owns and disposes it. */
export function flyerGeometry(kind: FlyerKind): { body: THREE.BufferGeometry; glow: THREE.BufferGeometry | null } {
  switch (kind) {
    case 'porter': return porterGeometry();
    case 'ferry': return ferryGeometry();
    case 'saddler': return saddlerGeometry();
    case 'terrace': return terraceGeometry();
    case 'holo': return holoGeometry();
  }
}
