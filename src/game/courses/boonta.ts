// ===== Boonta-Kessel: what stands only on this course (plan step 2KA) =====
// Three passages under the road have fallen in here and there: holes in vault and hood let both suns in, rubble lies at the walls, timber holds
// what is left. At the arch the wind has bored through a wall of rock and sand runs out of the holes. At the rolling rock nets hold a slope
// that has already crushed a cargo glider. The turbine once watered fields: its channel stands dry and broken on both sides of the road.
// Everything here is looks only. It keeps off the road, the shapes the physics knows stay as they are.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { dice, type BuildingSet } from '../buildings';
import { stuff, type P2 } from '../buildings/kit';
import { ALARM, DARK, IRON, STEEL, WARM, Works } from '../buildings/parts';
import { done, type Piece } from '../buildings/pieces';
import { HOT } from '../render/hotLand';
import { carve, windWall } from '../rockField';
import { rockGeometryOf } from '../rockKit';
import { macroTexture } from '../textures';
import { TUNNEL_SHOULDER, tunnelArc, tunnelCeiling, type Sample, type TrackData } from '../trackBuilder';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { abs, clamp, dot, float, length, normalView, oneMinus, positionLocal, positionViewDirection, smoothstep, texture, time, uniform, uv, vec2, vec3, vec4 } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
const PI = Math.PI, v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), h2 = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const WOOD = stuff(0x6b4b33, 0.86, 2), WOOD2 = stuff(0x7d6047, 0.88, 2), CLAY = stuff(0xa98a68, 0.93, 2), PLASTER = stuff(0xcdb896, 0.92, 2), RUST = stuff(0x7d5540, 0.74, 0), TIN = stuff(0x95908a, 0.5, 1), OCHRE = stuff(0xb48d54, 0.62, 0), TEAL = stuff(0x5b7f79, 0.62, 0), CLOTH = stuff(0x9a7a58, 0.9, 3), JAR = stuff(0x9c6f50, 0.82, 2);

// ---------------------------------------------------------------- holes in the passages
/** a place where vault and hood have fallen in: middle sample, metres beside the centre line, half length in samples, half width in metres */
export interface Skylight { i: number; lat: number; along: number; across: number }
/** the passages of the main road carry timber instead of steel ribs */
export const timbered = (td: TrackData, path: { id: number; samples: Sample[] }, ra: number) => td.def.id === 'boonta' && path.id === 0 && path.samples[ra].tun === 4;
/** The holes of one passage (samples ra … rb): 32 to 42 m long, left and right in turn. A driver sees the vault 17 m up at a flat angle, a short
 *  hole is only a slit to him. None under another road: the bridge above needs its hood. Where the cover is thick (outer third) it holds. */
export function skylightsOf(td: TrackData, path: { id: number; samples: Sample[] }, ra: number, rb: number): Skylight[] {
  if (!timbered(td, path, ra)) return [];
  const S = path.samples, out: Skylight[] = []; let sd = h2(ra, 3) < 0.5 ? -1 : 1;
  const covered = (x: number, z: number) => td.paths.some(p => p.samples.some((q, j) => j % 3 === 0 && !(p.id === path.id && j > ra - 70 && j < rb + 70) && Math.hypot(q.x - x, q.z - z) < q.hw + 12));
  for (let i = ra + 14; i <= rb - 14; i++) {
    const n = out.length + ra, along = 8 + 2.5 * h2(n, 11), across = 6.6 + 2.2 * h2(n, 13), lat = sd * S[i].hw * 0.37; let free = i - along > ra + 4 && i + along < rb - 4;
    for (const u of [-1, -0.5, 0, 0.5, 1]) for (const w of [-1, 1]) { if (!free) break; const q = S[Math.round(i + u * along)], l = lat + w * across; if (covered(q.x + q.rx * l, q.z + q.rz * l)) free = false; }
    if (!free) continue; out.push({ i, lat, along, across }); sd = -sd; i += Math.round(along * 2 + 11);
  }
  return out;
}
/** whether the cell between two rings at `lat` is open. The edge is torn: no two cells of the rim agree. */
export const openAt = (list: Skylight[], i0: number, i1: number, lat: number) => { const m = (i0 + i1) / 2; return list.some(l => Math.abs((m - l.i) / l.along) ** 2.7 + Math.abs((lat - l.lat) / l.across) ** 2.7 < 0.8 + 0.4 * h2(m, Math.round(lat * 0.4))); };

// ---------------------------------------------------------------- broken rock
/** One broken block. Flat faces and hard edges, not a pebble. */
function block(r: number, seed: number) {
  const g0 = new THREE.IcosahedronGeometry(r, 1), g = g0.index ? g0.toNonIndexed() : g0, p = g.attributes.position as THREE.BufferAttribute, q = dice(seed), cut = Array.from({ length: 5 }, () => { const a = q() * PI * 2, b = q() * 2 - 1, c = Math.sqrt(1 - b * b); return [c * Math.cos(a), b, c * Math.sin(a), 0.52 + q() * 0.3]; }), sx = 0.8 + q() * 0.7, sy = 0.55 + q() * 0.4, sz = 0.8 + q() * 0.6;
  for (let i = 0; i < p.count; i++) { let x = p.getX(i) / r, y = p.getY(i) / r, z = p.getZ(i) / r; for (const [a, b, c, d] of cut) { const e = x * a + y * b + z * c - d; if (e > 0) { x -= a * e; y -= b * e; z -= c * e; } } p.setXYZ(i, x * r * sx, y * r * sy, z * r * sz); }
  g.computeVertexNormals(); const u = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) u.setXY(i, (p.getX(i) + p.getZ(i)) / 4.6, p.getY(i) / 4.6);
  const c = new Float32Array(p.count * 3).fill(0.86 + q() * 0.14); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
}
interface Lump { x: number; y: number; z: number; r: number }
/** many blocks in one mesh, places relative to `at` */
function heap(list: Lump[], seed: number, at: THREE.Vector3) {
  const parts = list.map((l, i) => { const g = block(l.r, seed + i * 17); g.applyMatrix4(new THREE.Matrix4().compose(v3(l.x - at.x, l.y - at.y, l.z - at.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(h2(i, 1) * 6, h2(i, 2) * 6, h2(i, 3) * 6)), v3(1, 1, 1))); return g; });
  const g = mergeGeometries(parts)!; parts.forEach(q => q.dispose()); return g;
}

// ---------------------------------------------------------------- sand that runs and dust that turns (next chain only: they take their light from HOT)
/** a veil of falling sand: strands of half a metre inside a sheet, thinner towards its edges and its foot. Metres in the geometry itself. */
export function pourSkin(sand: THREE.Color) {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }), a = uv().x, h = uv().y, px = positionLocal.x, y = positionLocal.y; m.name = 'Rieselsand';
  const seed = uniform(0).onObjectUpdate(({ object }: N) => object?.userData.seed ?? 0), T = time;
  const drift = texture(macroTexture(), vec2(seed, y.mul(0.011).add(T.mul(0.05)))).g.sub(0.5).mul(oneMinus(h)).mul(5), x = px.add(drift);
  const big = texture(macroTexture(), vec2(x.mul(0.17).add(seed), y.mul(0.017).add(T.mul(0.19)))).r, thin = texture(macroTexture(), vec2(x.mul(0.62).add(seed.mul(1.7)), y.mul(0.034).add(T.mul(0.43)))).g, fine = texture(macroTexture(), vec2(x.mul(1.9).add(seed), y.mul(0.09).add(T.mul(1.02)))).r;
  const rim = smoothstep(0, 0.46, a).mul(smoothstep(0, 0.46, oneMinus(a))), body = smoothstep(0.52, 0.8, big.mul(0.46).add(thin.mul(0.44)).add(fine.mul(0.16)).add(rim.mul(0.13)).add(h.mul(0.06))), edge = smoothstep(0, 0.35, rim), face = smoothstep(0.08, 0.5, abs(dot(normalView, positionViewDirection)));
  m.colorNode = vec4(vec3(sand.r, sand.g, sand.b).mul(HOT.dust).mul(fine.mul(0.5).add(0.86)), clamp(body.mul(edge).mul(face).mul(smoothstep(0, 0.03, oneMinus(h))).mul(h.mul(0.42).add(0.4)), 0, 0.78)); return m;
}
/** the cloud where it lands: soft, rising, never a hard edge */
export function puffSkin(sand: THREE.Color) {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }), p = uv().sub(vec2(0.5, 0.16)).mul(vec2(2, 1.25)), x = positionLocal.x, y = positionLocal.y; m.name = 'Aufschlagstaub';
  const seed = uniform(0).onObjectUpdate(({ object }: N) => object?.userData.seed ?? 0);
  const big = texture(macroTexture(), vec2(x.mul(0.05).add(seed), y.mul(0.06).sub(time.mul(0.035)))).r, thin = texture(macroTexture(), vec2(x.mul(0.14).sub(time.mul(0.01)), y.mul(0.15).sub(time.mul(0.07)).add(seed))).g, face = smoothstep(0.1, 0.55, abs(dot(normalView, positionViewDirection)));
  m.colorNode = vec4(vec3(sand.r, sand.g, sand.b).mul(HOT.dust).mul(0.96), clamp(smoothstep(0.15, 1, length(p).add(big.sub(0.5).mul(0.9)).add(thin.sub(0.5).mul(0.5))).oneMinus().mul(smoothstep(0, 0.12, uv().y)).mul(face).mul(0.36), 0, 0.36)); return m;
}
export function swirlSkin(sand: THREE.Color, R: number) {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }), p = positionLocal.xz, r = length(p).div(R), a = TSL.atan(p.y, p.x).div(PI * 2); m.name = 'Turbinenstaub';
  const arm = a.add(r.mul(0.55)).sub(time.mul(0.09)), big = texture(macroTexture(), vec2(arm.mul(2), r.mul(0.8).sub(time.mul(0.05)))), thin = texture(macroTexture(), vec2(arm.mul(5), r.mul(1.9).sub(time.mul(0.12))));
  const body = smoothstep(0.42, 0.8, big.r.mul(0.62).add(thin.g.mul(0.5))); m.colorNode = vec4(vec3(sand.r, sand.g, sand.b).mul(HOT.dust), clamp(body.mul(smoothstep(0.12, 0.4, r)).mul(smoothstep(0.62, 1, r).oneMinus()).mul(float(0.5)), 0, 0.5)); return m;
}

// ---------------------------------------------------------------- the pieces, in the frame of a sample: +z along the road, +x to its LEFT (lat = -x)
const archesOf = (ra: number, rb: number) => { const out: number[] = []; for (let i = ra + 7; i <= rb - 6; i += 11) out.push(i); return out; };
/** where the lanterns of a passage hang: sample, metres beside the centre line, metres above the road. Their light is baked into the rock (world.ts, `litAt`). */
export const lanternsOf = (S: Sample[], ra: number, rb: number) => archesOf(ra, rb).map((i, f) => { const a = tunnelArc(NODES[f % 2 ? 1 : NODES.length - 2]); return { i, lat: a[0] * (S[i].hw + TUNNEL_SHOULDER - 1.3), up: a[1] * (S[i].roof - 2.8) - 0.7 }; });
const NODES = [0.14, 0.34, 0.6, 0.92, 1.24, PI / 2, PI - 1.24, PI - 0.92, PI - 0.6, PI - 0.34, PI - 0.14];
/** Timber arches in a passage, purlins and planks between them, broken where the vault has come down, with jars and bales of the caravans that used it. */
function shoring(S: Sample[], ra: number, rb: number, at: THREE.Vector3, holes: Skylight[], seed: number, q: number): Piece {
  const k = new Works(q, dice(seed)), p = (i: number, lat: number, up: number) => { const s = S[i]; return v3(s.x + s.rx * lat - at.x, s.y + s.ramp - lat * s.bank + up - at.y, s.z + s.rz * lat - at.z); };
  const lats = (i: number, n: number, d: number) => tunnelArc(NODES[n])[0] * (S[i].hw + TUNNEL_SHOULDER - d), node = (i: number, n: number, d = 0.58) => { const s = S[i]; return p(i, lats(i, n, d), tunnelArc(NODES[n])[1] * (s.roof - 1.5 - d) + 1.5); };
  /** a beam that ends in splinters */
  const stub = (a: THREE.Vector3, b: THREE.Vector3, w: number, h: number) => { const e = a.clone().lerp(b, 0.24 + 0.26 * k.dice()), d = b.clone().sub(a).normalize(); k.beam(a, e, w, h); for (let j = 0; j < 4; j++) { const o = v3((k.dice() - 0.5) * w * 0.7, (k.dice() - 0.5) * h * 0.7, (k.dice() - 0.5) * w * 0.7), f = e.clone().add(o); k.beam(f.clone().addScaledVector(d, -0.4), f.clone().addScaledVector(d, 0.5 + k.dice() * 1.5).add(v3(0, -0.25 * k.dice(), 0)), w * 0.24, h * 0.2); } };
  const frames = archesOf(ra, rb), last = NODES.length - 1;
  frames.forEach((i, f) => {
    const s = S[i], next = frames[f + 1], open = (n: number) => openAt(holes, i, i, (lats(i, n, 0.6) + lats(i, n + 1, 0.6)) / 2);
    for (const sd of [-1, 1]) { const n = sd > 0 ? 0 : last, foot = p(i, sd * (s.hw + TUNNEL_SHOULDER - 0.62), -1.2); k.use(f % 3 ? WOOD : WOOD2); k.beam(foot, node(i, n), 1.1, 1.15); k.use(CLAY); const b = p(i, sd * (s.hw + TUNNEL_SHOULDER - 0.9), 0); k.block(b.x, b.y - 0.9, b.z, 1.9, 1.7, 1.9, 0.16, Math.atan2(s.tx, s.tz)); }
    for (let n = 0; n < last; n++) { const a = node(i, n), b = node(i, n + 1); k.use((n + f) % 4 ? WOOD : WOOD2); if (open(n)) { if (!open(n - 1) && n > 0) stub(a, b, 0.95, 0.9); if (!open(n + 1) && n + 1 < last) stub(b, a, 0.95, 0.9); } else k.beam(a, b, 0.95, 0.9); }
    k.use(DARK); for (let n = 0; n <= last; n++) { if (open(Math.min(n, last - 1)) && open(Math.max(0, n - 1))) continue; const c = node(i, n), d = node(i, Math.min(last, n + 1)).sub(node(i, Math.max(0, n - 1))); k.aim(c, d); k.box(1.12, 1.08, 0.7, 0.05, 1); k.pop(); }
    // purlins to the next arch, planks behind them, braces in the plane of the wall
    if (next !== undefined) for (let n = 0; n <= last; n++) {
      const gone = openAt(holes, i, next, lats(i, n, 0.6)), a = node(i, n, 0.36), b = node(next, n, 0.36); k.use(n % 2 ? WOOD2 : WOOD);
      if (gone) { if (k.dice() < 0.6) stub(a, b, 0.5, 0.46); if (k.dice() < 0.6) stub(b, a, 0.5, 0.46); continue; } if (n % 2 === 0 || k.dice() < 0.75) k.beam(a, b, 0.5, 0.46);
      const low = n <= 1 ? n : n >= last - 1 ? last - n : -1; if (low < 0) continue; const m = n <= 1 ? n + 1 : n - 1, a2 = node(i, m, 0.12), b2 = node(next, m, 0.12), a1 = node(i, n, 0.12), b1 = node(next, n, 0.12);
      for (let r = 0; r < 5; r++) { if (k.dice() < 0.3) continue; const t = (r + 0.5) / 5, cut = k.dice() < 0.2 ? 0.4 + 0.4 * k.dice() : 1, x = a1.clone().lerp(a2, t), y = b1.clone().lerp(b2, t + (k.dice() - 0.5) * 0.05); k.use(k.dice() < 0.4 ? WOOD : WOOD2); k.beam(x, x.clone().lerp(y, cut), 0.16, 0.72); }
      if (low === 0 && f % 2 === 0) { const sd = n ? -1 : 1; k.use(WOOD); k.beam(p(i, sd * (s.hw + TUNNEL_SHOULDER - 0.75), 0.8), node(next, n ? last - 1 : 1, 0.8), 0.5, 0.6); }
    }
    // a lantern from the shoulder of the arch, jars and bales at its foot
    const sd = f % 2 ? 1 : -1, l = node(i, sd > 0 ? 1 : last - 1, 1.3); k.use(IRON); k.bar(l.clone().add(v3(0, 0.6, 0)), l.clone().add(v3(0, -1.5, 0)), 0.04, 5); k.use(DARK); k.up(l.x, l.y - 2.7, l.z); k.turn([[0, 0.1], [0.06, 0.5], [0.12, 0.52], [1.02, 0.44], [1.24, 0.1]], 12, 0.03); k.pop(); k.use(WARM); k.up(l.x, l.y - 2.52, l.z); k.turn([[0, 0.1], [0.02, 0.55], [0.72, 0.5], [0.76, 0.1]], 12, 0.02); k.pop();
    for (const e of [-1, 1]) if (k.dice() < 0.55) for (let j = 0, n = 3 + Math.floor(k.dice() * 5); j < n; j++) {
      const u = Math.min(rb, i + 1 + Math.floor(j * 0.9)), r = 0.5 + k.dice() * 0.42, w = p(u, e * (S[u].hw + 1.4 + k.dice() * 0.95), -0.1), yaw = Math.atan2(S[u].tx, S[u].tz) + (k.dice() - 0.5) * 0.7;
      if (k.dice() < 0.62) { const tall = r * (2.2 + k.dice()), prof: P2[] = [[0, r * 0.45], [tall * 0.36, r], [tall * 0.72, r * 0.72], [tall * 0.88, r * 0.36], [tall, r * 0.46]]; k.use(k.dice() < 0.7 ? JAR : PLASTER); if (k.dice() < 0.2) k.aim(v3(w.x, w.y + r * 0.8, w.z), v3(S[u].tx, 0, S[u].tz)); else k.up(w.x, w.y, w.z); k.turn(prof, 16, r * 0.12); k.pop(); } // (one that fell lies along the wall)
      else { k.use(CLOTH); k.block(w.x, w.y, w.z, 1.5, 1, 1.8, 0.24, yaw); if (k.dice() < 0.5) k.block(w.x, w.y + 0.98, w.z, 1.3, 0.8, 1.5, 0.22, yaw + 0.3); }
    }
  });
  return done(k);
}
/** metres beyond the road edge at which the drawn canyon wall stands `y` m above the road (`face`: pairs of metres and height, foot to rim) */
function reach(face: Float32Array, y: number) { for (let k = 0; k + 3 < face.length; k += 2) if (y <= face[k + 3]) { const t = Math.max(0, (y - face[k + 1]) / Math.max(1e-3, face[k + 3] - face[k + 1])); return face[k] + (face[k + 2] - face[k]) * t; } return face[face.length - 2]; }
type FaceOf = (s: Sample, side: number) => Float32Array | undefined;
/** The world keeps the wall in heights of the world; here they are metres above the road, banked as the road is. */
const overRoad = (of: FaceOf): FaceOf => { const seen = new Map<Sample, Float32Array | undefined>(); return (s, side) => { if (!seen.has(s)) { const f = of(s, side), out = f && f.slice(); if (out) for (let k = 0; k < out.length; k += 2) out[k + 1] -= s.y + s.ramp - side * (s.hw + out[k]) * s.bank; seen.set(s, out); } return seen.get(s); }; };
interface Catch { i: number; y: number; r: number }
/** Net of cable over a canyon wall, held at the rim by leaning posts. It bulges where a rock hangs in it. `caught`: those rocks. */
function netting(S: Sample[], face: FaceOf, i0: number, i1: number, sd: number, at: THREE.Vector3, caught: Catch[], seed: number, q: number): Piece {
  const k = new Works(q, dice(seed)), p = (i: number, lat: number, up: number) => { const s = S[i]; return v3(s.x + s.rx * sd * lat - at.x, s.y + s.ramp - sd * lat * s.bank + up - at.y, s.z + s.rz * sd * lat - at.z); };
  const col: { i: number; f: Float32Array; H: number }[] = []; for (let i = i0; i <= i1; i++) { const f = face(S[i], sd); if (f) col.push({ i, f, H: f[f.length - 1] }); } if (col.length < 6) return done(k);
  const ROWS = q >= 0.6 ? 11 : 7, bulge = (i: number, y: number) => caught.reduce((m, c) => { const d = Math.hypot((i - c.i) * 2, y - c.y) / (c.r * 2.1); return Math.max(m, d < 1 ? c.r * 1.5 * (1 - d * d) : 0); }, 0);
  const pt = (c: number, w: number) => { const { i, f, H } = col[c], y = 1.4 + (H - 1.9) * w, slack = 0.35 * Math.sin(w * PI) * (0.6 + 0.8 * h2(c, seed)); return p(i, S[i].hw + Math.max(0.25, reach(f, y) - 0.45 - slack - bulge(i, y)), y); };
  k.use(STEEL); for (let r = 0; r <= ROWS; r++) k.tube(col.map((_, c) => pt(c, r / ROWS)), r === 0 || r === ROWS ? 0.085 : r % 3 ? 0.045 : 0.06, 5, { cap: false });
  for (let c = 0; c < col.length; c += q >= 0.6 ? 1 : 2) k.tube(Array.from({ length: ROWS + 1 }, (_, r) => pt(c, r / ROWS)), c % 6 ? 0.045 : 0.075, 5, { cap: false });
  let tip: THREE.Vector3 | null = null; for (let c = 0; c < col.length; c += 6) {
    const { i, f, H } = col[c], x = S[i].hw + reach(f, H), foot = p(i, x + 1.6, H - 1.4), head = p(i, x - 0.7, H + 4.6 + k.dice() * 0.8); k.use(c % 12 ? RUST : OCHRE); k.beam(foot, head, 0.34, 0.34); k.use(CLAY); const g = p(i, x + 1.7, H); k.block(g.x, g.y - 1.6, g.z, 1.5, 1.9, 1.5, 0.12, Math.atan2(S[i].tx, S[i].tz));
    k.use(IRON); k.bar(head, p(i, x + 8, H + 0.2), 0.04, 5); k.bar(head, pt(c, 1), 0.045, 5); if (tip) for (const y of [0, 0.34, 0.68]) k.cable(tip.clone().add(v3(0, -y * 4.6, 0)), head.clone().add(v3(0, -y * 4.6, 0)), 0.3, y ? 0.04 : 0.06, 6); tip = head;
    const low = pt(c, 0), peg = p(i, S[i].hw + Math.max(0.7, reach(f, 0.4) - 0.5), 0); k.bar(low, peg, 0.05, 5); k.use(DARK); k.block(peg.x, peg.y - 0.3, peg.z, 0.7, 0.55, 0.7, 0.06, Math.atan2(S[i].tx, S[i].tz));
  }
  return done(k);
}
/** A cargo glider that stood in the wrong place: flat hull, broken in two, a lift ring torn off, bales thrown out. Nose along +z, belly at 0. */
function crushedGlider(seed: number, q: number): Piece {
  const k = new Works(q, dice(seed)), skin = { tints: [OCHRE, TEAL, TIN, OCHRE, RUST, PLASTER], big: 1.7, things: 0.35, thick: 0.07 };
  const ring = (x: number, y: number, z: number, rx: number, rz: number) => { k.at(x, y, z, PI / 2 + rx, 0, rz); k.use(RUST); k.torus(1.25, 0.26, 0, 28, 9); k.use(DARK); for (let b = 0; b < 5; b++) { k.at(0, 0, 0, 0, 0, (b / 5) * PI * 2); k.box(0.16, 2.3, 0.07, 0.02, 1); k.pop(); } k.pop(); };
  k.at(0.2, 0.7, 4.3, 0.1, 0.12, -0.16); k.clad(0, 0, 0, 4.4, 1.6, 6.6, { ...skin, sides: '+x-x+z' }); k.use(TIN); k.at(0, 1.62, 0); k.plate(4.5, 0.12, 6.4, 0.03); k.pop(); k.use(DARK); k.at(0, 1.5, 3.0, 0.5, 0, 0); k.box(2.6, 0.9, 0.12, 0.04, 1); k.pop(); ring(3.4, 0.7, 1.4, 0.16, 0.24); k.use(RUST); k.beam(v3(2.1, 0.9, 1.4), v3(2.6, 0.8, 1.4), 0.5, 0.36); k.pop();
  k.at(-0.6, 0.25, -3.4, -0.26, -0.34, 0.2); k.clad(0, 0, 0, 4.4, 2.1, 5.8, { ...skin, sides: '+x-x-z' }); ring(-3.4, 0.8, -0.6, -0.2, -0.3); k.use(RUST); k.beam(v3(-2.1, 1, -0.6), v3(-2.6, 0.9, -0.6), 0.5, 0.36); for (const s of [-1, 1]) { k.at(s * 1.5, 2.1, -2.2, 0.16, 0, s * 0.2); k.plate(0.12, 1.9, 1.5, 0.03); k.pop(); }
  k.use(RUST); for (let i = 0; i < 4; i++) { k.at(0, 1, 3 + i * 0.5); k.box(4.2 - i * 0.3, 0.14, 0.14, 0.02, 1); k.pop(); for (const s of [-1, 1]) k.bar(v3(s * (2.1 - i * 0.16), 0.1, 3 + i * 0.5), v3(s * (2 - i * 0.2), 2 - i * 0.22, 3.05 + i * 0.5), 0.07, 6); } k.pop();
  ring(5.4, 0.35, -4.6, 1.2, 0.3); for (let i = 0; i < 9; i++) { k.use(i % 3 ? CLOTH : TEAL); k.block(2.6 + k.dice() * 4, -0.12, -3 + k.dice() * 7, 0.8 + k.dice() * 0.5, 0.55 + k.dice() * 0.4, 0.9 + k.dice() * 0.5, 0.12, k.dice() * 3); }
  k.use(IRON); k.cable(v3(1.8, 1.6, 0.6), v3(-1.2, 1.5, -0.9), 0.5, 0.05); k.cable(v3(0.4, 1.9, 0.8), v3(0.2, 1.7, -0.8), 0.8, 0.04); return done(k);
}
/** A dry water channel on trestles, `l` metres outwards along +x, its near end broken off and hanging. `ground(x)` from its foot. */
function channel(l: number, y: number, ground: (x: number) => number, seed: number, q: number): Piece {
  const k = new Works(q, dice(seed)), n = Math.max(2, Math.round(l / 9)), step = l / n;
  for (let i = 0; i <= n; i++) { const x = i * step, g = ground(x); k.use(CLAY); for (const z of [-1, 1]) { k.beam(v3(x, g - 1, z * 1.75), v3(x, y - 0.5, z * 1.05), 0.62, 0.7); } k.use(PLASTER); k.block(x, y - 0.75, 0, 1.1, 0.6, 3.6, 0.1); k.use(WOOD); for (let h = g + 2.2; h < y - 2; h += 3.1) k.beam(v3(x, h, -1.6), v3(x, h + 1.4, 1.6), 0.16, 0.18); }
  for (let i = 0; i < n; i++) { const x = (i + 0.5) * step, hang = i === 0 ? 1 : 0; if (i > 0 && k.dice() < 0.12) continue; k.at(hang ? x + 0.8 : x, hang ? y - 1.4 : y, 0, 0, 0, hang ? 0.3 : (k.dice() - 0.5) * 0.02); k.use(i % 3 ? CLAY : PLASTER); k.block(0, -0.2, 0, step - 0.15, 0.32, 2.5, 0.05); for (const z of [-1, 1]) k.block(0, 0.05, z * 1.1, step - 0.15, 1.15, 0.3, 0.05); k.use(RUST); for (const e of [-0.4, 0.05, 0.42]) { k.at(e * step, 0.55, 0); k.box(0.18, 1.5, 2.7, 0.03, 1); k.pop(); } k.pop(); }
  k.line([v3(l * 0.55, y + 0.9, 1.5), v3(l * 0.55, y + 0.9, 3.2), v3(l * 0.55, ground(l * 0.55) + 1.1, 3.2), v3(l * 0.55 - 7, ground(l * 0.5) + 1, 3.6)], 0.34, RUST, 1); return done(k);
}
/** A guyed radio mast with dishes and a hut at its foot. */
function mast(h: number, ground: (x: number, z: number) => number, seed: number, q: number): Piece {
  const k = new Works(q, dice(seed)), g = ground(0, 0); k.foot(0, 0, 3, 3, g + 0.4, g, CLAY); k.truss(v3(0, g + 0.2, 0), v3(0, g + h, 0), 1.1, 1.1, 0.075, Math.round(h / 2.3), RUST, TIN);
  k.use(IRON); for (let a = 0; a < 3; a++) for (const f of [0.52, 0.94]) { const w = (a / 3) * PI * 2 + 0.4, R = 9 + f * 9, x = Math.cos(w) * R, z = Math.sin(w) * R; k.cable(v3(0, g + h * f, 0), v3(x, ground(x, z), z), 0.5, 0.04); }
  for (let i = 0; i < 4; i++) { const y = g + h * (0.42 + i * 0.14), w = k.dice() * 6.28, r = 0.8 + k.dice() * 0.9; k.at(Math.cos(w) * 1, y, Math.sin(w) * 1, 0, -w + PI / 2, 0); k.use(i % 2 ? PLASTER : TIN); k.turn([[0, r * 0.16], [r * 0.1, r * 0.5], [r * 0.32, r], [r * 0.36, r * 0.98], [r * 0.14, r * 0.46]], 26, 0.02); k.use(DARK); k.bar(v3(0, 0, 0.1), v3(0, 0, r * 0.9), 0.04, 6); k.pop(); }
  k.use(ALARM); k.at(0, g + h + 0.5, 0); k.box(0.3, 0.5, 0.3, 0.06, 1); k.pop(); k.clad(3.4, g - 0.1, 0.6, 3.2, 2.7, 2.6, { tints: [PLASTER, CLAY, TEAL, TIN], big: 1.6, things: 0.5 }); k.use(WOOD); k.at(3.4, g + 2.75, 0.6, 0, 0, 0.05); k.box(4, 0.16, 3.4, 0.03, 1); k.pop(); return done(k);
}

// ---------------------------------------------------------------- putting it up
interface Place { x: number; z: number; r: number }
interface Input { td: TrackData; heightAt: (x: number, z: number) => number; /** metres to the nearest edge of a road */ edgeDist: (x: number, z: number) => number; /** the drawn canyon wall, see `reach` */ faceOf: FaceOf; skins: BuildingSet; /** masonry of the land, and the skin of carved rock */ stone: THREE.Material; carved: THREE.Material; sand: THREE.Color; /** geometry setting 1 … 3 */ geometry: number; /** the next chain lights dust and sand */ dust: boolean }
const LEFT = -1, RIGHT = 1;
const runsOf = (S: Sample[]) => { const out: [number, number][] = []; let a = -1; S.forEach((s, i) => { const on = s.roof > 0 && s.tun === 4; if (on && a < 0) a = i; if (!on && a >= 0) { out.push([a, i - 1]); a = -1; } }); return out; };
const beside = (s: Sample, lat: number, along = 0) => ({ x: s.x + s.rx * lat + s.tx * along, z: s.z + s.rz * lat + s.tz * along });
/** how far the wall at the arch and the channel reach before they would meet another road */
function room(s: Sample, from: number, to: number, side: number, edgeDist: Input['edgeDist'], margin: number) { let l = from; for (let d = from; d <= to; d += 3) { const p = beside(s, side * d); if (edgeDist(p.x, p.z) < margin && d > from + 6) break; l = d; } return l; }

/** Ground the set pieces of this course take: rocks and stories keep clear of it. */
export function boontaPlaces(td: TrackData): Place[] {
  if (td.def.id !== 'boonta') return []; const S = td.main.samples, out: Place[] = [];
  for (const sp of td.setPieces) {
    const s = S[sp.idx]; if (sp.type === 'arch') for (const sd of [LEFT, RIGHT]) for (let d = 14; d < 56; d += 10) out.push({ ...beside(s, sd * (s.hw + d)), r: 8 });
    if (sp.type === 'boulder') for (const a of [-80, -56, -32, 24, 48, 72, 90]) out.push({ ...beside(s, sp.lat * (s.hw + 17), a), r: 12 });
    if (sp.type === 'rotor') for (const sd of [LEFT, RIGHT]) for (let d = 10; d < 60; d += 8) out.push({ ...beside(s, sd * (s.hw + d)), r: 5 });
  }
  const s = S[td.startIdx]; for (const [lat, along] of MASTS) out.push({ ...beside(s, Math.sign(lat) * (s.hw + Math.abs(lat)), along), r: 6 }); return out;
}
const MASTS: [number, number][] = [[-60, -46], [64, 22], [72, -78]];

export class BoontaKessel {
  readonly group = new THREE.Group(); readonly gone: { dispose(): void }[] = []; private readonly runs: THREE.Mesh[] = []; private readonly arch: { state?: number } | null = null;
  constructor(o: Input) {
    const { td, heightAt, edgeDist } = o, S = td.main.samples, q = o.geometry >= 3 ? 0.85 : o.geometry >= 2 ? 0.62 : 0.4, G = this.group; G.name = 'Boonta-Kessel';
    const keep = <T extends { dispose(): void }>(d: T) => { this.gone.push(d); return d; }, frame = (s: Sample, lat = 0, along = 0, y = 0) => { const g = new THREE.Group(), p = beside(s, lat, along); g.position.set(p.x, s.y + s.ramp + y, p.z); g.rotation.y = Math.atan2(s.tx, s.tz); G.add(g); return g; };
    const solid = (g: THREE.BufferGeometry, m: THREE.Material, to: THREE.Object3D, name: string) => { const x = new THREE.Mesh(keep(g), m); x.castShadow = x.receiveShadow = true; x.name = name; to.add(x); return x; };
    const put = (p: Piece, to: THREE.Object3D, name: string) => { solid(p.solid, o.skins.solid, to, name); if (p.cloth) solid(p.cloth, o.skins.cloth, to, name); };
    /** height of the land from the road at a point in the frame of a sample (x to the left) */
    const from = (s: Sample) => (x: number, z: number) => { const p = beside(s, -x, z); return Math.max(-30, heightAt(p.x, p.z) - s.y - s.ramp); };

    // 1. the passages
    for (const [ra, rb] of runsOf(S)) {
      const at = v3(S[ra].x, S[ra].y + S[ra].ramp, S[ra].z), holder = new THREE.Group(), holes = skylightsOf(td, td.main, ra, rb); holder.position.copy(at); G.add(holder); put(shoring(S, ra, rb, at, holes, 4100 + ra, q), holder, 'Verbau');
      holes.forEach((l, n) => {
        const list: Lump[] = [], s = S[l.i], add = (i: number, lat: number, up: number, r: number) => { const f = Math.floor(i), a = S[f], b = S[f + 1] ?? a, t = i - f, y = a.y + (b.y - a.y) * t + a.ramp; list.push({ x: a.x + (b.x - a.x) * t + a.rx * lat, y: y - lat * a.bank + up, z: a.z + (b.z - a.z) * t + a.rz * lat, r }); };
        for (let c = 0; c < 104; c++) { // the torn rim: broken stone between vault and hood, thick where the cover is thick
          const w = (c / 104) * PI * 2, k = 1.03 + 0.17 * h2(c, l.i), pw = (v: number) => Math.sign(v) * Math.abs(v) ** 0.74, i = l.i + pw(Math.cos(w)) * l.along * k, lat = l.lat + pw(Math.sin(w)) * l.across * k, low = tunnelCeiling(S[Math.round(i)], lat) + 0.5, high = s.roof + 0.7; add(i, lat, low + (high - low) * h2(c, 5), 0.9 + 1.35 * h2(c, l.i + 3) ** 1.6); }
        const sd = Math.sign(l.lat); for (let c = 0; c < 72; c++) { const t = h2(c, n + 7) + h2(c, n + 9) - 1, d = Math.abs(t), out = 1.2 + h2(c, 21) * 2.2, r = 0.32 + 1.15 * h2(c, 33) ** 2 * (1 - d * 0.5); add(l.i + t * (l.along + 2), sd * (s.hw + Math.max(out, r + 0.55)), r * 0.3 + (1 - d) * (out - 0.9) * 1.25 * h2(c, 41), r); } // what fell, at the foot of the wall
        solid(heap(list, 900 + l.i, at), o.stone, holder, 'Bruch');
      });
    }
    // 2. the wall the wind has bored through, with the sand that runs out of it
    const sand = o.sand, pour = o.dust ? keep(pourSkin(sand)) : null, puff = o.dust ? keep(puffSkin(sand)) : null, sheet = (w: number, h: number, wide: number) => { const g = keep(new THREE.PlaneGeometry(1, h, 6, 8)), p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * w * (1 + (wide - 1) * (0.5 - p.getY(i) / h))); g.computeBoundingSphere(); return g; };
    /** sand from (x, y1, z) down to y0: two crossed sheets `w` m wide at the top, and the cloud where they land */
    const stream = (to: THREE.Object3D, x: number, y1: number, z: number, y0: number, w: number, seed: number, yaw = 0) => {
      if (!pour || !puff || y1 - y0 < 2) return []; const out: THREE.Mesh[] = [], add = (g: THREE.BufferGeometry, m: THREE.Material, y: number, turn: number) => { const x2 = new THREE.Mesh(g, m); x2.position.set(x, y, z); x2.rotation.y = turn; x2.userData.seed = seed + turn; x2.renderOrder = 4; to.add(x2); out.push(x2); };
      const h = y1 - y0, g = sheet(w, h, 1.5), g2 = sheet(w * 0.55, h, 1.8), c = sheet(w * 1.5 + 5, 3.4 + w * 0.5, 1); add(g, pour, (y0 + y1) / 2, yaw); add(g2, pour, (y0 + y1) / 2, yaw + PI / 2); for (const t of [0.2, 0.2 + PI / 3, 0.2 + PI * 2 / 3]) add(c, puff, y0 + (3.4 + w * 0.5) / 2 - 0.25, yaw + t); return out;
    };
    const arch = td.setPieces.find(p => p.type === 'arch'); if (arch) {
      this.arch = arch as { state?: number }; const s = S[arch.idx], U = 7, f = frame(s), land = from(s);
      for (const sd of [LEFT, RIGHT]) {
        const near = s.hw + 13.5, far = room(s, near, near + 45, sd, edgeDist, 9), l = far - near; if (l < 16) continue;
        const mid = near + l / 2, low = Math.min(...[0, 0.5, 1].map(t => land(-sd * (near + l * t), 0))), base = Math.max(-6, Math.min(2, land(-sd * mid, 0))), rock = windWall(td.def.theme, arch.idx + sd * 7, l / U, 5, Math.max(1.4, (base - low) / U + 1.6)), g = rockGeometryOf(carve(rock, o.geometry >= 3 ? 0.085 : o.geometry >= 2 ? 0.12 : 0.18), 'Windwand');
        g.scale(U, U, U); if (sd === RIGHT) g.rotateY(PI); const seat = new Float32Array(g.attributes.position.count * 4); for (let i = 0; i < seat.length; i += 4) { seat[i] = s.y + s.ramp + base; seat[i + 3] = 2.6; } g.setAttribute('aSeat', new THREE.BufferAttribute(seat, 4)); const w = solid(g, o.carved, f, 'Windwand'); // (`aSeat`: sand banked up at its foot, materials.ts)
        w.position.set(-sd * mid, base, 0); // (its high end stands at the arch)
        for (const [hx, hy, hr] of rock.holes) stream(f, -sd * mid + (sd === RIGHT ? -1 : 1) * hx * U, base + (hy - hr * 0.8) * U, 0.9, land(-sd * mid + (sd === RIGHT ? -1 : 1) * hx * U, 0.9), 1.6 + hr * 2.6, hx * 9 + sd);
      }
      const R = arch.hw + 8; for (const [lat, w, seed] of [[-0.5, 3.4, 3], [0.14, 2.2, 11], [0.6, 4.6, 23]] as const) { const x = -lat * arch.hw, y = -3 + Math.sqrt(Math.max(0, 1 - (x / R) ** 2)) * R * 1.18 - 5.6; this.runs.push(...stream(f, x, y, 0.5, -lat * arch.hw * s.bank, w, seed)); }
    }
    // 3. the slope that comes down: nets over the canyon wall, a glider that did not get away, rock along the rim and at the foot
    const roll = td.setPieces.find(p => p.type === 'boulder'); if (roll) {
      const sd = roll.lat >= 0 ? RIGHT : LEFT, m = roll.idx, at = v3(S[m].x, S[m].y + S[m].ramp, S[m].z), holder = new THREE.Group(); holder.position.copy(at); G.add(holder);
      const wall = overRoad(o.faceOf), face = (i: number) => wall(S[i], sd), spot = (i: number, lat: number, up: number) => { const s = S[i]; return v3(s.x + s.rx * sd * lat - at.x, s.y + s.ramp - sd * lat * s.bank + up - at.y, s.z + s.rz * sd * lat - at.z); }, list: Lump[] = [], lay = (v: THREE.Vector3, r: number) => { list.push({ x: v.x, y: v.y, z: v.z, r }); };
      const wreck = m + 24; for (const [a, b, seed] of [[m - 44, m - 7, 61], [m + 8, m + 46, 67]] as const) {
        const caught: Catch[] = []; for (let c = 0; c < 9; c++) { const i = Math.round(a + 3 + (b - a - 6) * h2(c, seed)), f = face(i); if (!f || Math.abs(i - wreck) < 7) continue; const H = f[f.length - 1], y = H * (0.22 + 0.55 * h2(c, seed + 3)), r = 0.8 + 1.5 * h2(c, seed + 5) ** 2; caught.push({ i, y, r }); lay(spot(i, S[i].hw + Math.max(r * 1.25 + 0.3, reach(f, y) - 0.35 - r * 0.55), y), r); }
        const f = face(wreck); if (f && a > m) caught.push({ i: wreck, y: f[f.length - 1] * 0.52, r: 3.4 });
        put(netting(S, wall, a, b, sd, at, caught, seed, q), holder, 'Fangnetz');
      }
      for (let c = 0; c < 110; c++) { const i = Math.round(m - 46 + 94 * h2(c, 71)), f = face(i); if (!f) continue; const H = f[f.length - 1], top = c % 3 > 0, r = top ? 0.5 + 2.1 * h2(c, 79) ** 2.2 : 0.35 + 0.9 * h2(c, 79) ** 2; if (top) { if (Math.abs(i - m) < 5) continue; lay(spot(i, S[i].hw + reach(f, H) + 1.2 + r * 0.6 + 9 * h2(c, 83) ** 1.8, H + r * 0.3), r); } else lay(spot(i, S[i].hw + Math.max(reach(f, 0.6) + 0.1, 0.4 + r * 1.3), r * 0.25), r); }
      const f = face(wreck); if (f) { // nose down against the wall, its deck towards the road
        const s = S[wreck], H = f[f.length - 1], y = H * 0.52, size = Math.min(1.35, Math.max(0.8, H / 15)), g = new THREE.Group(), Z = v3(s.tx * 0.34, -1, s.tz * 0.34).normalize(), Y = v3(-s.rx * sd, 0.12, -s.rz * sd), X = v3().crossVectors(Y, Z).normalize(); Y.crossVectors(Z, X).normalize();
        const glider = crushedGlider(77, q); glider.solid.computeBoundingBox(); g.position.copy(spot(wreck, s.hw + Math.max(glider.solid.boundingBox!.max.y * size + 0.4, reach(f, y) - 0.2), y)); // (deck and fittings stay outside the road)
        g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)); g.scale.setScalar(size); holder.add(g); put(glider, g, 'Lastgleiter');
        lay(spot(wreck - 1, s.hw + Math.max(3.9, reach(f, y + 5) - 1.4), y + 5.2), 2.9); lay(spot(wreck + 3, s.hw + Math.max(2.6, reach(f, y + 2) - 0.9), y + 1.4), 1.8); lay(spot(wreck - 3, s.hw + Math.max(1.9, reach(f, y - 3) - 0.6), y - 4), 1.3);
      }
      solid(heap(list, 1700, v3()), o.stone, holder, 'Bergsturz');
    }
    // 4. the turbine and its dry channel
    const wheel = td.setPieces.find(p => p.type === 'rotor'); if (wheel) {
      const s = S[wheel.idx]; for (const sd of [LEFT, RIGHT]) { const near = s.hw + 7.5, far = room(s, near, near + 54, sd, edgeDist, 8), l = far - near; if (l < 14) continue; const f = frame(s, sd * near), land = from(s), top = 9.5; if (sd === RIGHT) f.rotation.y += PI; put(channel(l, top, x => land(-sd * (near + x), 0), 83 + sd, q), f, 'Wasserrinne'); }
      if (o.dust) { const R = wheel.armLen + 9, g = keep(new THREE.RingGeometry(2.6, R, 56, 5)); g.rotateX(-PI / 2); const m = new THREE.Mesh(g, keep(swirlSkin(sand, R))); m.position.set(wheel.x, wheel.y + 0.55, wheel.z); m.renderOrder = 4; G.add(m); const m2 = m.clone(); m2.position.y += 0.85; m2.rotation.y = 1.9; m2.scale.setScalar(0.86); G.add(m2); }
    }
    // 5. masts round the start
    { const s = S[td.startIdx], land = from(s); MASTS.forEach(([lat, along], i) => { const L = Math.sign(lat) * (s.hw + Math.abs(lat)), p = beside(s, L, along); if (edgeDist(p.x, p.z) < 12) return; put(mast(34 + i * 6, (x, z) => land(-L + x, along + z), 91 + i, q), frame(s, L, along), 'Funkmast'); }); }
  }
  /** the streams over the road end when the arch has come down */
  update() { const on = HOT.columns.value > 0.02 && !((this.arch?.state ?? 0) > 0); for (const m of this.runs) m.visible = on; }
  dispose() { for (const d of this.gone) d.dispose(); this.group.removeFromParent(); }
}
