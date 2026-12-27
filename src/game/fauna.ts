// ===== Animals and working machines of the eight worlds (plan step 2J) =====
// All of them are inventions of this game, described in PLAN.WORLDS.md: names, build and colours of their own. Bodies are lofted over cross-sections, so
// a flank runs into a neck without a joint. Every model looks along +Z and stands on y = 0. The channel `aAnim` tells wildlife.ts what moves:
// 0 nothing · 1 and 2 the two pairs of legs · 3 neck and head · for wings a signed weight, 0 at the body, ±1 at the tip.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export type RGB = [number, number, number];
type P3 = [number, number, number];
/** a cross-section: middle, half width, half height */
type Ring = [number, number, number, number, number];
type Paint = (along: number, up: number, p: THREE.Vector3) => RGB;
type Anim = number | ((x: number, y: number, z: number) => number);

const mix = (a: RGB, b: RGB, t: number): RGB => { const k = Math.min(1, Math.max(0, t)); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; };
const hex = (s: string, k = 1): RGB => { const c = new THREE.Color(s); return [c.r * k, c.g * k, c.b * k]; };
/** cheap mottling without a texture */
const mottle = (p: THREE.Vector3, f: number) => 0.5 + 0.5 * Math.sin(p.x * f * 1.3 + Math.sin(p.z * f * 0.7) * 2.1) * Math.sin(p.y * f + p.z * f * 0.9 + Math.sin(p.x * f) * 1.7);
/** dark back, pale belly: animals lose their own shadow that way */
const shaded = (back: RGB, belly: RGB, spots?: { c: RGB; f: number; k: number }): Paint => (_u, up, p) => { const c = mix(belly, back, 0.5 + up * 0.9); return spots ? mix(c, spots.c, (mottle(p, spots.f) > 0.62 ? spots.k : 0) * Math.max(0, up + 0.5)) : c; };

function done(g: THREE.BufferGeometry, paint: Paint | RGB, anim: Anim): THREE.BufferGeometry {
  const f = g.index ? g.toNonIndexed() : g; if (f !== g) g.dispose(); if (f.attributes.uv) f.deleteAttribute('uv'); if (!f.attributes.normal) f.computeVertexNormals();
  const P = f.attributes.position as THREE.BufferAttribute, N = f.attributes.normal as THREE.BufferAttribute, c = new Float32Array(P.count * 3), a = new Float32Array(P.count), v = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const q = typeof paint === 'function' ? paint(0, N.getY(i), v) : paint; c.set(q, i * 3); a[i] = typeof anim === 'function' ? anim(v.x, v.y, v.z) : anim; }
  f.setAttribute('color', new THREE.BufferAttribute(c, 3)); f.setAttribute('aAnim', new THREE.BufferAttribute(a, 1)); return f;
}
/** A body over cross-sections, rounded between them (Catmull-Rom). `ragged` = a coat: every second line of the skin stands out by this share. */
function loft(rings: Ring[], seg: number, sub: number, paint: Paint | RGB, anim: Anim = 0, ragged = 0): THREE.BufferGeometry {
  const at = (i: number) => rings[Math.max(0, Math.min(rings.length - 1, i))], n = (rings.length - 1) * sub, pos: number[] = [], idx: number[] = [];
  const spline = (t: number): Ring => { const i = Math.min(rings.length - 2, Math.floor(t)), f = t - i, a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2); return b.map((_, k) => { const v = 0.5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f * f * f); return k > 2 ? Math.max(0.0005, v) : v; }) as Ring; };
  const T = new THREE.Vector3(), R = new THREE.Vector3(), U = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  for (let j = 0; j <= n; j++) {
    const t = j / sub, q = spline(t), a = spline(Math.max(0, t - 0.05)), b = spline(Math.min(rings.length - 1, t + 0.05)); T.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
    // (the frame of the first section is carried along the body: a leg that turns from one side of the plumb line to the other must not twist)
    if (!j) { R.crossVectors(Y, T); if (R.lengthSq() < 0.02) R.set(1, 0, 0); } R.addScaledVector(T, -R.dot(T)).normalize(); U.crossVectors(T, R);
    for (let i = 0; i < seg; i++) { const w = (i / seg) * Math.PI * 2, k = 1 + ragged * (((i + (j >> 1)) & 1) ? 1 : -0.35) * (0.6 + 0.4 * Math.sin(j * 2.3 + i)), c = Math.cos(w) * q[3] * k, s = Math.sin(w) * q[4] * k; pos.push(q[0] + R.x * c + U.x * s, q[1] + R.y * c + U.y * s, q[2] + R.z * c + U.z * s); }
  }
  for (let j = 0; j < n; j++) for (let i = 0; i < seg; i++) { const a = j * seg + i, b = j * seg + ((i + 1) % seg), c = a + seg, d = b + seg; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return done(g, paint, anim);
}
/** a limb through joints, its thickness at each */
const limb = (pts: P3[], r: number[], paint: Paint | RGB, anim: Anim, flat = 1, seg = 7) => loft(pts.map((p, i) => [p[0], p[1], p[2], r[i], r[i] * flat] as Ring), seg, 3, paint, anim);
/** a thin sheet from a grid of points, seen from both sides */
function sheet(nu: number, nv: number, f: (u: number, v: number) => P3, paint: (u: number, v: number) => RGB, anim: (u: number, v: number) => number): THREE.BufferGeometry {
  const pos: number[] = [], col: number[] = [], an: number[] = [], idx: number[] = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { pos.push(...f(i / nu, j / nv)); col.push(...paint(i / nu, j / nv)); an.push(anim(i / nu, j / nv)); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; idx.push(a, c, b, b, c, d, a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aAnim', new THREE.Float32BufferAttribute(an, 1)); g.setIndex(idx);
  const o = g.toNonIndexed(); g.dispose(); o.computeVertexNormals(); return o;
}
const place = (g: THREE.BufferGeometry, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1)));
const block = (w: number, h: number, d: number, x: number, y: number, z: number, c: RGB, rx = 0, ry = 0, rz = 0) => done(place(new THREE.BoxGeometry(w, h, d), x, y, z, rx, ry, rz), c, 0);
const drum = (r: number, l: number, x: number, y: number, z: number, c: RGB, across = true, seg = 18) => done(place(new THREE.CylinderGeometry(r, r, l, seg), x, y, z, 0, 0, across ? Math.PI / 2 : 0), c, 0);
const all = (l: THREE.BufferGeometry[]) => { const g = mergeGeometries(l)!; l.forEach(x => x.dispose()); g.computeBoundingSphere(); return g; };
const both = (f: (s: 1 | -1) => THREE.BufferGeometry[]) => [...f(-1), ...f(1)];

/** Dromak: load carrier of the dry worlds. Stilts of legs with broad pads keep the belly off the hot ground, a ribbed sail on the back gives the heat away. */
export function dromak(hide = '#8d7a62', sail = '#b4552f'): THREE.BufferGeometry {
  const back = hex(hide), belly = mix(back, [0.86, 0.78, 0.64], 0.55), dark = mix(back, [0.12, 0.11, 0.13], 0.62), S = hex(sail), skin = shaded(back, belly, { c: dark, f: 2.6, k: 0.6 });
  const legs = both(s => [[1.15, 1], [-1.2, 2]].flatMap(([z, c], i) => { const ch = s > 0 ? c : 3 - c, k = i ? 1 : -1; return [limb([[s * 0.42, 3.1, z], [s * 0.56, 2.05, z + 0.34 * k], [s * 0.52, 0.95, z - 0.2 * k], [s * 0.54, 0.14, z]], [0.3, 0.17, 0.105, 0.12], skin, ch), done(place(new THREE.SphereGeometry(0.27, 10, 6), s * 0.54, 0.09, z + 0.07).scale(1, 1, 1), dark, ch)]; }));
  const ribs = 9, arch = (u: number) => 0.18 + 1.55 * Math.sin(Math.PI * (0.06 + 0.88 * u)) ** 0.8, along = (u: number) => 1.25 - 2.7 * u;
  const fan = sheet(ribs * 3, 7, (u, v) => [Math.sin(u * ribs * Math.PI * 2) * 0.035 * v, 3.62 + arch(u) * v, along(u) - 0.3 * v], (u, v) => mix(mix(dark, S, v * 1.5), [0.93, 0.66, 0.36], Math.max(0, v - 0.62) * 1.7 + (Math.abs(Math.sin(u * ribs * Math.PI)) < 0.2 ? -0.3 : 0)), () => 0);
  return all([
    loft([[0, 3.25, -2.05, 0.02, 0.02], [0, 3.28, -1.85, 0.34, 0.36], [0, 3.22, -1.1, 0.56, 0.6], [0, 3.05, 0.1, 0.68, 0.78], [0, 3.2, 1.15, 0.6, 0.7], [0, 3.55, 1.75, 0.36, 0.44]], 16, 5, skin),
    loft([[0, 3.4, 1.55, 0.36, 0.46], [0, 3.95, 2.05, 0.23, 0.29], [0, 4.6, 2.3, 0.17, 0.21], [0, 5.05, 2.62, 0.18, 0.2], [0, 5.06, 3.05, 0.2, 0.19], [0, 4.86, 3.62, 0.12, 0.1], [0, 4.8, 3.78, 0.02, 0.02]], 12, 4, skin, 3),
    ...both(s => [done(place(new THREE.SphereGeometry(0.055, 8, 6), s * 0.18, 5.13, 3.02), [0.02, 0.02, 0.025], 3), limb([[s * 0.13, 5.18, 2.78], [s * 0.34, 5.36, 2.6], [s * 0.42, 5.3, 2.4]], [0.05, 0.075, 0.01], dark, 3, 0.35, 6)]),
    fan, ...Array.from({ length: ribs }, (_, i) => { const u = (i + 0.5) / ribs; return limb([[0, 3.6, along(u)], [0, 3.62 + arch(u) * 0.55, along(u) - 0.17], [0, 3.62 + arch(u) * 1.03, along(u) - 0.31]], [0.05, 0.035, 0.012], dark, 0, 1, 5); }),
    limb([[0, 3.3, -1.95], [0, 2.95, -2.35], [0, 2.4, -2.5]], [0.1, 0.05, 0.03], skin, 0), done(place(new THREE.SphereGeometry(0.13, 8, 6), 0, 2.3, -2.52), dark, 0), ...legs,
  ]);
}
/** Firnhorn: climber on the ledges of Ando Prime. A coat in shags down to the knees, one upright crest of horn on the brow that clears the snow. */
export function firnhorn(): THREE.BufferGeometry {
  const coat = hex('#aeb9c6'), pale = hex('#eef2f4'), dark = hex('#4b5866'), horn = hex('#7d6a55'), fur: Paint = (_u, up, p) => mix(mix(dark, coat, 0.45 + up * 0.7), pale, (mottle(p, 3.1) > 0.55 ? 0.5 : 0) + Math.max(0, p.y - 2) * 0.6);
  return all([
    loft([[0, 1.45, -1.55, 0.03, 0.03], [0, 1.5, -1.35, 0.5, 0.55], [0, 1.52, -0.5, 0.72, 0.8], [0, 1.78, 0.45, 0.82, 0.98], [0, 1.95, 1.1, 0.6, 0.78], [0, 1.85, 1.45, 0.4, 0.5]], 22, 6, fur, 0, 0.075),
    loft([[0, 0.98, -1.2, 0.5, 0.18], [0, 0.86, 0.1, 0.72, 0.26], [0, 1.0, 1.0, 0.58, 0.22]], 20, 5, (_u, _up, p) => mix(dark, coat, mottle(p, 5) * 0.7), 0, 0.2), // (the shags under the belly)
    loft([[0, 1.95, 1.3, 0.4, 0.46], [0, 1.9, 1.75, 0.3, 0.36], [0, 1.68, 2.15, 0.21, 0.23], [0, 1.56, 2.38, 0.13, 0.12], [0, 1.55, 2.44, 0.02, 0.02]], 12, 4, (u, up, p) => mix(fur(u, up, p), dark, p.z > 2 ? 0.8 : 0), 3, 0.04),
    loft([[0, 2.12, 1.72, 0.2, 0.07], [0, 2.5, 1.86, 0.27, 0.06], [0, 2.95, 1.72, 0.2, 0.045], [0, 3.2, 1.45, 0.05, 0.015]], 10, 5, (_u, _up, p) => mix(horn, pale, (Math.sin(p.y * 26) > 0.4 ? 0.35 : 0) + Math.max(0, p.y - 2.8)), 3),
    ...both(s => [limb([[s * 0.3, 2.02, 1.55], [s * 0.52, 1.92, 1.42], [s * 0.6, 1.76, 1.36]], [0.07, 0.085, 0.01], coat, 3, 0.4, 6), done(place(new THREE.SphereGeometry(0.05, 8, 6), s * 0.27, 1.93, 1.84), [0.02, 0.02, 0.03], 3),
      ...([[0.82, 1], [-1.0, 2]] as const).flatMap(([z, c]) => { const ch = s > 0 ? c : 3 - c; return [limb([[s * 0.42, 1.35, z], [s * 0.46, 0.72, z + 0.05], [s * 0.45, 0.16, z]], [0.27, 0.19, 0.15], fur, ch, 1, 9), done(place(new THREE.CylinderGeometry(0.15, 0.19, 0.17, 8), s * 0.45, 0.085, z + 0.02), dark, ch)]; })]),
    limb([[0, 1.62, -1.45], [0, 1.4, -1.8], [0, 0.95, -1.86]], [0.13, 0.15, 0.02], fur, 0),
  ]);
}
/** Moosrücken: quiet giant of the swamps. Six pillars of legs, a back like a hill on which moss and ferns grow, the head low over the ground. */
export function moosruecken(): THREE.BufferGeometry {
  const hide = hex('#4e4a3c'), belly = hex('#8b8064'), moss = hex('#3f6a2c'), light = hex('#7fa043'), skin: Paint = (_u, up, p) => mix(mix(belly, hide, 0.5 + up), mix(moss, light, mottle(p, 1.7)), Math.max(0, up - 0.28 + (mottle(p, 0.8) - 0.5) * 0.5) * 2.2);
  const ferns = Array.from({ length: 34 }, (_, i) => { const a = i * 2.399, r = Math.sqrt(i / 34), x = Math.cos(a) * r * 2.1, z = Math.sin(a) * r * 3.7 - 0.4, y = 6.95 * Math.sqrt(Math.max(0.2, 1 - (x / 3) ** 2 - ((z + 0.3) / 5.6) ** 2)), h = 0.5 + (i % 5) * 0.17; return sheet(1, 4, (u, v) => [x + Math.cos(a) * v * h * 0.7 + (u - 0.5) * 0.34 * Math.sin(Math.PI * (0.15 + 0.85 * v)) * Math.sin(a), y + h * v * (1.35 - v * 0.7), z + Math.sin(a) * v * h * 0.7 - (u - 0.5) * 0.34 * Math.sin(Math.PI * (0.15 + 0.85 * v)) * Math.cos(a)], (_u, v) => mix(moss, light, v), () => 0); });
  return all([
    loft([[0, 4.4, -5.6, 0.05, 0.05], [0, 4.5, -5.1, 1.3, 1.1], [0, 4.7, -2.8, 2.6, 2.1], [0, 4.85, 0.2, 2.95, 2.4], [0, 4.6, 2.9, 2.3, 1.95], [0, 4.1, 4.5, 1.25, 1.15]], 26, 6, skin, 0, 0.012),
    loft([[0, 4.2, 4.1, 1.25, 1.2], [0, 3.55, 5.5, 0.86, 0.8], [0, 2.75, 6.7, 0.72, 0.6], [0, 2.3, 7.7, 0.66, 0.46], [0, 2.1, 8.5, 0.52, 0.28], [0, 2.05, 8.75, 0.05, 0.04]], 16, 5, skin),
    ...both(s => [done(place(new THREE.SphereGeometry(0.1, 8, 6), s * 0.6, 2.75, 7.35), [0.02, 0.02, 0.02], 0), ...([[3.1, 1], [0, 2], [-3.2, 1]] as const).map(([z, c]) => limb([[s * 1.75, 4.3, z], [s * 2.0, 2.4, z + 0.1], [s * 1.95, 0.9, z], [s * 1.98, 0.02, z + 0.05]], [0.95, 0.7, 0.62, 0.78], skin, s > 0 ? c : 3 - c, 1, 11))]),
    limb([[0, 4.5, -5.3], [0, 3.4, -6.8], [0, 2.4, -7.6]], [0.5, 0.3, 0.05], skin, 0), ...ferns,
  ]);
}

/** A flyer of `span` metres to each side: slim body, wings as sheets that bend at the wrist. */
function winged(o: { span: number; chord: number; sweep: number; body: number; back: RGB; belly: RGB; tip: RGB; tail: 'fork' | 'fan' | 'thread'; pairs?: number; round?: number }): THREE.BufferGeometry {
  const { span, chord, sweep, body: L } = o, wing = (s: 1 | -1, z: number, k: number) => sheet(7, 3, (u, v) => { const c = chord * k * (o.round ? Math.sin(Math.PI * (0.1 + 0.82 * u)) ** 0.6 : 1 - u * 0.82) * (0.5 - v); return [s * span * k * u, span * 0.06 * Math.sin(u * Math.PI), z + c - sweep * k * u * u + (u < 0.45 ? 0.12 * chord * u : 0)]; }, (u, v) => mix(mix(o.back, o.belly, v * 0.5), o.tip, Math.max(0, u - 0.62) * 2.6), u => s * u);
  const tail = o.tail === 'fork' ? both(s => [sheet(1, 2, (u, v) => [s * (0.02 + v * span * 0.16 + u * 0.05 * span * (1 - v)), 0, -L * 0.42 - v * span * 0.42], () => o.back, () => 0)]) : o.tail === 'fan' ? [sheet(6, 1, (u, v) => [(u - 0.5) * span * 0.5 * v, 0.01, -L * 0.4 - v * span * 0.32 * (1 - Math.abs(u - 0.5) * 0.4)], (_u, v) => mix(o.back, o.tip, v), () => 0)] : [limb([[0, 0, -L * 0.4], [0, 0.02, -L * 1.3], [0, -0.03, -L * 2.3]], [L * 0.05, L * 0.022, L * 0.004], o.tip, 0, 1, 5)];
  return all([loft([[0, 0, -L * 0.5, L * 0.01, L * 0.01], [0, 0, -L * 0.25, L * 0.09, L * 0.08], [0, 0, L * 0.12, L * 0.14, L * 0.13], [0, L * 0.05, L * 0.36, L * 0.1, L * 0.1], [0, L * 0.03, L * 0.5, L * 0.015, L * 0.012]], 9, 4, shaded(o.back, o.belly)), ...both(s => o.pairs === 2 ? [wing(s, L * 0.2, 1), wing(s, -L * 0.16, 0.72)] : [wing(s, L * 0.08, 1)]), ...tail]);
}
/** Schneelerche: white with slate wing tips, a forked tail; whole flights burst out of the drifts. */
export const schneelerche = () => winged({ span: 0.62, chord: 0.3, sweep: 0.26, body: 0.62, back: hex('#dfe8f0'), belly: hex('#ffffff'), tip: hex('#3d4a58'), tail: 'fork' });
/** Thermiksegler: the soaring flyer of the dry and the burnt worlds, broad wings, a fan of a tail. */
export const thermiksegler = (c: string, tip: string) => winged({ span: 1.7, chord: 0.72, sweep: 0.3, body: 1.25, back: hex(c), belly: mix(hex(c), [0.8, 0.7, 0.55], 0.5), tip: hex(tip), tail: 'fan' });
/** Blattgleiter: shaped like a leaf, ribbed, trailing a thread; sails from crown to crown. */
export const blattgleiter = () => winged({ span: 0.85, chord: 1.0, sweep: 0.42, body: 0.8, back: hex('#2f7a3a'), belly: hex('#b7c95a'), tip: hex('#c2417c'), tail: 'thread', round: 1 });
/** Küstensegler of Aquilaris: narrow wings, dark trailing edge. */
export const kuestensegler = () => winged({ span: 1.15, chord: 0.34, sweep: 0.4, body: 0.85, back: hex('#6f8796'), belly: hex('#f4f1e8'), tip: hex('#1f2a33'), tail: 'fan' });
/** Dunstfalter of Malastare: two pairs of dull wings. */
export const dunstfalter = () => winged({ span: 0.85, chord: 0.6, sweep: 0.1, body: 0.6, back: hex('#5a5a34'), belly: hex('#a8a45c'), tip: hex('#c98a2e'), tail: 'thread', pairs: 2, round: 1 });
/** Reifmotte: four pale wings that shine by themselves; it gathers on crystals and scatters when a pod passes. */
export const reifmotte = () => winged({ span: 0.4, chord: 0.34, sweep: 0.05, body: 0.3, back: [1.5, 1.25, 2.1], belly: [1.2, 1.5, 2.2], tip: [2.4, 1.9, 2.6], tail: 'fork', pairs: 2, round: 1 });

/** A small runner: flat body, legs in pairs (channels 1 and 2). */
function runner(o: { L: number; w: number; h: number; back: RGB; belly: RGB; spots?: RGB; legs: number; reach: number; tail: number }): THREE.BufferGeometry {
  const { L, w, h } = o, paint = shaded(o.back, o.belly, o.spots ? { c: o.spots, f: 9 / L, k: 0.9 } : undefined);
  return all([loft([[0, h, -L * 0.5, w * 0.25, h * 0.2], [0, h * 1.1, -L * 0.2, w, h * 0.5], [0, h * 1.15, L * 0.15, w * 0.9, h * 0.52], [0, h * 1.15, L * 0.38, w * 0.62, h * 0.4], [0, h * 0.95, L * 0.55, w * 0.1, h * 0.1]], 9, 3, paint), ...(o.tail ? [limb([[0, h, -L * 0.45], [0, h * 0.8, -L * 0.8], [L * 0.05, h * 0.5, -L * (0.6 + o.tail)]], [w * 0.4, w * 0.22, w * 0.03], paint, 0, 0.7, 6)] : []),
    ...both(s => Array.from({ length: o.legs }, (_, i) => { const z = L * (0.3 - 0.62 * i / Math.max(1, o.legs - 1)); return limb([[s * w * 0.8, h, z], [s * (w + o.reach * 0.55), h * 1.5, z + L * 0.03], [s * (w + o.reach), 0.01, z - L * 0.02]], [h * 0.16, h * 0.11, h * 0.05], paint, (i + (s > 0 ? 0 : 1)) % 2 + 1, 1, 5); }))]);
}
/** Glasläufer: palm-long lizards, half clear as salt; they dash over the pans in swarms. */
export const glaslaeufer = () => runner({ L: 0.62, w: 0.085, h: 0.12, back: hex('#8fb9b0'), belly: hex('#e9efe4'), spots: hex('#c9773f'), legs: 3, reach: 0.17, tail: 0.75 });
/** Röhrenkrabbe: broad as a plate, eight legs and two brushes, lives on the crust of pipes. */
export const roehrenkrabbe = () => all([runner({ L: 0.42, w: 0.27, h: 0.17, back: hex('#8a5a30'), belly: hex('#cdb27a'), spots: hex('#3d4a2a'), legs: 4, reach: 0.3, tail: 0 }), ...both(s => [limb([[s * 0.17, 0.2, 0.2], [s * 0.3, 0.28, 0.4], [s * 0.16, 0.16, 0.52]], [0.03, 0.035, 0.03], hex('#b98a4a'), 0, 1, 6), done(place(new THREE.ConeGeometry(0.07, 0.15, 9), s * 0.14, 0.12, 0.58, 1.3), hex('#e3d6a4'), 0)])]);
/** Glutfloh: a drop of dark shell with seams that glow; leaps out of the cracks before the ground shakes. */
export const glutfloh = () => all([loft([[0, 0.12, -0.3, 0.01, 0.01], [0, 0.2, -0.16, 0.12, 0.15], [0, 0.24, 0.04, 0.15, 0.17], [0, 0.18, 0.2, 0.09, 0.1], [0, 0.14, 0.27, 0.01, 0.01]], 10, 4, (_u, _up, p) => (Math.sin(p.z * 34) > 0.72 ? [2.6, 0.8, 0.16] : [0.06, 0.045, 0.045])), ...both(s => [limb([[s * 0.09, 0.18, -0.08], [s * 0.2, 0.4, -0.2], [s * 0.21, 0.02, -0.05]], [0.035, 0.028, 0.012], [0.1, 0.07, 0.06], 0, 1, 5), limb([[s * 0.07, 0.12, 0.12], [s * 0.16, 0.16, 0.2], [s * 0.17, 0.01, 0.24]], [0.02, 0.015, 0.008], [0.1, 0.07, 0.06], 0, 1, 5)])]);

/** Gasblase: a floating bladder with ribs, a skirt of threads under it; drifts in chains over the methane. */
export const gasblase = () => all([loft([[0, -0.95, 0, 0.12, 0.12], [0, -0.7, 0, 0.55, 0.55], [0, 0.1, 0, 1.05, 1.05], [0, 0.85, 0, 0.7, 0.7], [0, 1.12, 0, 0.02, 0.02]], 20, 6, (_u, up, p) => { const rib = Math.abs(Math.sin(Math.atan2(p.x, p.z) * 5)) > 0.92 ? 0.5 : 0; return mix(mix(hex('#9aa04a'), hex('#e6d98a'), 0.5 + up * 0.5), hex('#5b4a22'), rib); }), ...Array.from({ length: 9 }, (_, i) => { const a = i * 0.698, r = 0.3 + (i % 3) * 0.1, l = 1.4 + (i % 4) * 0.5; return limb([[Math.cos(a) * r, -0.8, Math.sin(a) * r], [Math.cos(a) * r * 1.4, -0.8 - l * 0.5, Math.sin(a) * r * 1.4], [Math.cos(a + 0.5) * r, -0.8 - l, Math.sin(a + 0.5) * r]], [0.045, 0.03, 0.008], hex('#c7a45a'), 0, 1, 5); })]);
/** Laternenqualle: a bell with a light in it, in chains under the surface. */
export const laternenqualle = () => all([loft([[0, 0.55, 0, 0.02, 0.02], [0, 0.45, 0, 0.42, 0.42], [0, 0.12, 0, 0.62, 0.62], [0, -0.12, 0, 0.55, 0.55]], 18, 5, (_u, up) => mix([0.25, 0.9, 1.15], [0.7, 1.5, 1.7], 0.5 + up * 0.5)), done(new THREE.SphereGeometry(0.2, 12, 8), [2.6, 2.2, 1.3], 0), ...Array.from({ length: 6 }, (_, i) => { const a = i * 1.047; return limb([[Math.cos(a) * 0.4, -0.1, Math.sin(a) * 0.4], [Math.cos(a) * 0.5, -0.7, Math.sin(a) * 0.5], [Math.cos(a + 0.6) * 0.35, -1.5, Math.sin(a + 0.6) * 0.35]], [0.04, 0.03, 0.006], [0.3, 0.9, 1.1], 0, 1, 5); })]);
/** Segelrochen: wide flat fins and an upright sail; leaps out of the surf beside the track. */
export const segelrochen = () => { const back = hex('#2f5566'), belly = hex('#e8e2d2'), tip = hex('#d9833b'); return all([loft([[0, 0, -1.3, 0.05, 0.04], [0, 0.03, -0.6, 0.38, 0.17], [0, 0.05, 0.25, 0.52, 0.22], [0, 0.02, 0.95, 0.3, 0.13], [0, 0, 1.25, 0.04, 0.02]], 14, 5, shaded(back, belly)), ...both(s => [sheet(9, 5, (u, v) => { const c = 1.75 * (1 - u) ** 0.7 * (0.5 - v); return [s * (0.3 + 1.75 * u), 0.03 + 0.1 * Math.sin(u * 3.1), c + 0.12 - 0.5 * u * u]; }, (u, v) => mix(mix(back, belly, v * 0.2), tip, Math.max(0, u - 0.7) * 2.4), u => s * u)]), sheet(6, 5, (u, v) => [0, 0.16 + v * 1.0 * Math.sin(Math.PI * (0.12 + 0.8 * u)), 0.6 - 1.3 * u - v * 0.35], (u, v) => mix(back, tip, v * 0.9 + (Math.sin(u * 40) > 0.6 ? 0.2 : 0)), () => 0), limb([[0, 0, -1.2], [0, 0.03, -2.3], [0, -0.05, -3.3]], [0.05, 0.025, 0.005], back, 0, 1, 6)]); };

/** Walzenmühle: a mill for ore that grinds what it rolls over. Three drums carry it, a chute drops the slag behind, a mast holds the lamps. */
export function walzenmuehle(): THREE.BufferGeometry {
  const rust = hex('#7c4a2c'), plate = hex('#5d6266'), dark = hex('#26282b'), ochre = hex('#b98d3e'), lamp: RGB = [2.4, 1.7, 0.8];
  const teeth = ([[8.6, 3.1], [-0.6, 3.1], [-9.4, 2.5]] as const).flatMap(([z, r]) => [drum(r, 12.5, 0, r, z, dark, true, 26), ...Array.from({ length: 13 }, (_, i) => { const a = (i / 13) * Math.PI * 2; return block(12.7, 0.34, 0.5, 0, r + Math.sin(a) * r, z + Math.cos(a) * r, plate, -a); }), ...both(s => [drum(r * 0.45, 1.1, s * 6.6, r, z, ochre, true, 14)])]);
  const truss = both(s => Array.from({ length: 7 }, (_, i) => block(0.3, 5.2, 0.3, s * 6.4, 8.2, -9 + i * 3, plate, i & 1 ? 0.55 : -0.55)));
  return all([...teeth, ...both(s => [block(0.9, 1.2, 25, s * 6.4, 6.1, -0.6, rust), block(0.7, 0.8, 20, s * 6.4, 10.6, -0.8, rust)]), ...truss, block(11, 5.4, 9, 0, 9.4, 3.2, rust), block(9, 0.7, 11, 0, 12.4, 3, plate), block(7, 3.6, 5.5, 0, 14.4, 4.2, ochre), block(6.4, 1.1, 0.3, 0, 14.9, 7.05, lamp), done(place(new THREE.CylinderGeometry(3.2, 1.3, 4.6, 6), 0, 11.2, -5.2), plate, 0), block(3, 0.5, 13, 0, 6.6, -14.2, plate, 0.42), ...both(s => [block(0.35, 1.2, 13, s * 1.6, 7.1, -14.2, rust, 0.42)]), drum(0.35, 11, 3.6, 20, 2.5, plate, false, 8), block(3.6, 0.6, 0.7, 3.6, 25.4, 2.9, lamp), ...[-2.6, -1.2].map(x => drum(0.55, 5, x, 15.5, 0.2, dark, false, 12))]);
}
/** Lastgleiter: a flat sled between two pontoons, its load lashed on top, the driver in a cage at one corner. */
export function lastgleiter(): THREE.BufferGeometry {
  const deck = hex('#6f6a5c'), hull = hex('#3f6472'), dark = hex('#22262a'), load = hex('#a35f34'), glow: RGB = [0.9, 1.7, 2.2];
  return all([block(2.1, 0.22, 4.4, 0, 0.55, -0.1, deck), ...both(s => [loft([[s * 1.35, 0.38, -2.5, 0.12, 0.1], [s * 1.35, 0.42, -1.9, 0.33, 0.27], [s * 1.35, 0.42, 1.3, 0.36, 0.3], [s * 1.35, 0.46, 2.5, 0.2, 0.16], [s * 1.35, 0.5, 2.8, 0.02, 0.02]], 12, 4, hull), block(0.34, 0.2, 0.06, s * 1.35, 0.42, -2.52, glow)]), block(1.5, 0.95, 1.6, -0.12, 1.14, -1.1, load), block(1.1, 0.7, 1.2, 0.24, 1.0, 0.45, hex('#8c8a7e'), 0, 0.2), drum(0.33, 1.4, -0.5, 1.92, -1.1, hex('#58705a')), ...both(s => [block(0.05, 0.05, 3.6, s * 0.95, 1.05, -0.4, dark)]), block(0.75, 0.6, 0.7, 0.55, 0.95, 1.75, dark), ...([[0.2, 1.4], [0.92, 1.4], [0.2, 2.1], [0.92, 2.1]] as const).map(([x, z]) => block(0.05, 1.05, 0.05, x, 1.6, z, deck)), block(0.85, 0.06, 0.85, 0.56, 2.12, 1.75, hull)]);
}
