// ===== Heulerschlucht-Sprint: what stands only on this course (plan step 2LB) =====
// Where the road lies across the wind, fangs of slate stand beside it. The wind has bored them through and howls in them, it tears snow off
// their edges and drives it over the road. In the two gorges with ice falls tongues of ice hang from the walls. Along the high road runs an
// old ropeway: masts under rime, cabins that still swing, one of them lit. The gallery below is an abandoned crystal mine: ribs and props,
// druses of honey-coloured crystal that light the ice, tubs, scaffolds, boarded drifts. The finish lies on a pass: beyond it the land drops away
// and the clouds lie below the road, crags stand in them like islands.
// Everything here is looks only. It keeps off the road, the shapes the physics knows stay as they are.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { dice } from '../buildings';
import { stuff } from '../buildings/kit';
import { ALARM, DARK, GAP, IRON, STEEL, WARM, Works } from '../buildings/parts';
import { done, masonry, type Piece } from '../buildings/pieces';
import { WX, WZ } from '../duneSand';
import { DAYLIGHT, glacierSkin } from '../render/glacier';
import { TO_SUN } from '../render/surface';
import { carve, fangRock, ridgeWall } from '../rockField';
import { rockGeometryOf } from '../rockKit';
import type { TerrainField } from '../terrain';
import { macroTexture } from '../textures';
import { tunnelArc, TUNNEL_SHOULDER, type Sample, type TrackData } from '../trackBuilder';
import { beside, CourseSet, h2, PI, reach, RUST, v3, type FaceOf, type Input, type Place } from './shared';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { abs, attribute, cameraPosition, cameraViewMatrix, clamp, dot, float, max, mix, normalMap, normalView, normalWorldGeometry, normalize, oneMinus, positionLocal, positionViewDirection, positionWorld, pow, sin, smoothstep, texture, time, uv, varying, vec2, vec3, vec4 } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
type V = THREE.Vector3;
const smooth = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

const WOOD = stuff(0x5a3d2b, 0.84, 2), WOOD2 = stuff(0x6d4c36, 0.84, 2), COPPER = stuff(0x9a6b46, 0.4, 1), SNOW = stuff(0xe9eef4, 0.84, 2), RIME = stuff(0xcfdce4, 0.6, 2), PANE = stuff(0x8fa3ad, 0.22, 0), HONEY = stuff(0xffa640, 0.5, 4, 0);
const STONE = [stuff(0x5d6067, 0.86, 2), stuff(0x6b6e75, 0.86, 2), stuff(0x52555c, 0.86, 2)], SLATE = stuff(0x3b3d43, 0.72, 2), PAINTS = [stuff(0xa24a2c, 0.58, 0), stuff(0xb98c3a, 0.6, 0), stuff(0x3f6670, 0.58, 0)];
/** local frame of a sample (+z along the road, +x to its left) seen from another frame */
const into = (home: THREE.Matrix4, s: Sample) => home.clone().invert().multiply(new THREE.Matrix4().makeRotationY(Math.atan2(s.tx, s.tz)).setPosition(s.x, s.y + s.ramp, s.z));
const deckOf = (td: TrackData) => td.paths.find(p => p.alt === 'deck')?.samples ?? [], mineOf = (td: TrackData) => td.paths.find(p => p.alt === 'mine')?.samples ?? [];

/** Metres to the nearest EDGE of any road. (The nearest middle is not enough: beside the narrow deck a road three times as wide lies closer.) */
export function edgesOf(td: TrackData): (x: number, z: number) => number {
  const cell = 80, grid = new Map<string, Sample[]>(); for (const p of td.paths) p.samples.forEach((s, i) => { if (i % 2) return; const k = `${Math.floor(s.x / cell)}/${Math.floor(s.z / cell)}`; (grid.get(k) ?? grid.set(k, []).get(k)!).push(s); });
  return (x, z) => { let m = 1e9; const gx = Math.floor(x / cell), gz = Math.floor(z / cell); for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (const s of grid.get(`${gx + a}/${gz + b}`) ?? []) m = Math.min(m, Math.hypot(s.x - x, s.z - z) - s.hw); return m > 1e8 ? 160 : m; };
}

// ---------------------------------------------------------------- fangs in the wind
export interface Fang { x: number; z: number; /** metres per unit, height in units */ U: number; kind: number; group: number; turn: number }
const KINDS = 5, HIGH = 5.8;
/** stretches where the road lies across the wind, and the fangs beside them; most on the side the wind comes from */
export function fangsOf(td: TrackData): { at: number[]; list: Fang[] } {
  if (td.def.id !== 'howler') return { at: [], list: [] }; const edgeDist = edgesOf(td); const S = td.main.samples, at: number[] = [], list: Fang[] = [];
  for (let i = 160; i < S.length - 420; i += 20) {
    if (at.length && i - at[at.length - 1] < 170) continue; let ok = true; for (let j = i - 60; j <= i + 60; j += 10) { const s = S[j]; if (s.canyon || s.roof > 0 || s.gap || s.ramp > 0 || Math.abs(s.tx * WZ - s.tz * WX) < 0.7) { ok = false; break; } } if (!ok) continue;
    const s = S[i], wind = Math.sign(s.rx * WX + s.rz * WZ), mine: Fang[] = []; // (+1: the wind blows to the right)
    for (let n = 0; n < 9; n++) {
      const lee = n > 6, sd = lee ? wind : -wind, a = (n - 3) * 15 + (h2(i, n) - 0.5) * 11, U = lee ? 2.6 + 1.2 * h2(i, n + 3) : 3.7 + 3 * h2(i, n + 3) * (1 - Math.abs(n - 3) * 0.12), p = beside(s, sd * (s.hw + 5 + U * 1.5 + (n % 3) * 9 + 4 * h2(i, n + 7)), lee ? (n - 7.5) * 46 : a);
      if (edgeDist(p.x, p.z) < U * 1.45 + 3.5 || mine.some(f => Math.hypot(f.x - p.x, f.z - p.z) < (f.U + U) * 0.95)) continue; mine.push({ ...p, U, kind: (n * 2 + at.length) % KINDS, group: at.length, turn: (h2(i, n + 11) - 0.5) * 0.5 });
    }
    if (mine.length > 3) { list.push(...mine); at.push(i); }
  } return { at, list };
}
/** the wind at a place beside fangs, 0 … 1: what one hears */
export function howlAt(at: V[], p: { x: number; y?: number; z: number }) { let k = 0; for (const c of at) k = Math.max(k, 1 - smooth(45, 190, Math.hypot(c.x - p.x, c.z - p.z))); return k; }
/** Snow torn off an edge: sheets that stream away with the wind and fray. u across, v = 0 … 1 downwind. */
export function bannerSkin(): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }), u = uv(), sd = attribute('aSeed', 'float'), mac = macroTexture(), run = time.mul(0.3).add(sd.mul(7.3)); m.name = 'Schneefahne';
  const big = texture(mac, vec2(u.x.mul(0.42).add(sd), u.y.mul(0.72).sub(run))).r, thin = texture(mac, vec2(u.x.mul(1.7).add(sd.mul(3)), u.y.mul(1.9).sub(run.mul(2.3)))).g, gust = texture(mac, vec2(sd.add(time.mul(0.021)), 0.31)).r;
  const body = smoothstep(0.4, 0.86, big.mul(0.56).add(thin.mul(0.42)).add(oneMinus(u.y).mul(0.24))), ragged = thin.sub(0.5).mul(0.42).add(big.sub(0.5).mul(0.3)), side = smoothstep(0.02, 0.36, u.x.add(ragged)).mul(smoothstep(0.02, 0.36, oneMinus(u.x).add(ragged))).mul(smoothstep(0, 0.07, u.y).mul(0.6).add(0.4)), far = oneMinus(smoothstep(0.12, 1, u.y)), face = smoothstep(0.03, 0.4, abs(dot(normalView, positionViewDirection))), near = smoothstep(4, 26, positionWorld.sub(cameraPosition).length());
  const ray = normalize(positionWorld.sub(cameraPosition)), glow = pow(clamp(dot(ray, TO_SUN), 0, 1), 7);
  m.colorNode = vec4(mix(vec3(0.7, 0.78, 0.88), vec3(0.95, 0.96, 0.97), body).add(vec3(1, 0.95, 0.89).mul(glow).mul(0.34)).mul(DAYLIGHT.mul(DAYLIGHT.mul(0.6).add(0.4)).add(0.005)), clamp(body.mul(side).mul(far).mul(gust.mul(1.6).add(0.22)).mul(face).mul(near).mul(smoothstep(0, 0.3, u.y).mul(0.55).add(0.45)), 0, 0.68)); return m;
}
/** Loose snow the wind drives over the road, a hand above it: long streaks across it. `aFade` = 0 at the rim. */
export function sweepSkin(): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }), p = positionWorld, mac = macroTexture(), a = p.x.mul(WX).add(p.z.mul(WZ)), c = p.z.mul(WX).sub(p.x.mul(WZ)); m.name = 'Schneefegen';
  const bend = texture(mac, vec2(a.mul(1 / 170), c.mul(1 / 80))).r.sub(0.5).mul(9), slow = texture(mac, vec2(a.mul(1 / 74).sub(time.mul(0.13)), c.add(bend).mul(1 / 15))).r, fast = texture(mac, vec2(a.mul(1 / 31).sub(time.mul(0.46)), c.add(bend.mul(0.6)).mul(1 / 6.5).add(0.37))).g, gust = texture(mac, vec2(a.mul(1 / 260).sub(time.mul(0.05)), c.mul(1 / 190))).g;
  const body = smoothstep(0.5, 0.84, slow.mul(0.62).add(fast.mul(0.42))).mul(smoothstep(0.3, 0.7, gust)); m.colorNode = vec4(vec3(0.88, 0.92, 0.96).mul(DAYLIGHT.mul(DAYLIGHT.mul(0.6).add(0.4)).add(0.007)), clamp(body.mul(attribute('aFade', 'float')).mul(0.62), 0, 0.6)); return m;
}
interface Sheet { pos: number[]; uvs: number[]; seed: number[]; idx: number[] }
/** the two sheets off one fang: one in the plane of its edge, one that spreads flat behind its tip */
function banners(o: Sheet, f: Fang, foot: number, lee: (t: number) => number, n: number) {
  const c = Math.cos(f.turn), s = Math.sin(f.turn), wx = WX * c - WZ * s, wz = WZ * c + WX * s, long = f.U * HIGH * 1.5 + 26, A = 6, B = 13, sd = h2(n, 5);
  for (const flat of [false, true]) { const from = o.pos.length / 3; for (let i = 0; i <= A; i++) for (let j = 0; j <= B; j++) {
    const u = i / A, v = j / B, t = flat ? 0.93 : 1 - (1 - u) * (0.2 + 0.42 * v), l = v * long, x = lee(t) * f.U * 0.94, side = flat ? (u - 0.5) * (1.2 + 15 * v ** 0.8) : Math.sin(v * 5 + n) * 1.6 * v, up = t * f.U * HIGH * 0.97 + Math.sin(v * 2.4) * (2.6 + 1.4 * sd) - v * v * (flat ? 5 : 3 + 9 * (1 - u)) + (flat ? Math.sin(u * 6 + n) * v : 0);
    o.pos.push(f.x + wx * (x + l) - wz * side, foot + up, f.z + wz * (x + l) + wx * side); o.uvs.push(u, v); o.seed.push(sd + (flat ? 0.43 : 0)); }
    for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) { const a = from + i * (B + 1) + j, b = a + B + 1; o.idx.push(a, b, a + 1, a + 1, b, b + 1); } }
}
const sheetGeometry = (o: Sheet) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o.pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(o.uvs, 2)); g.setAttribute('aSeed', new THREE.Float32BufferAttribute(o.seed, 1)); g.setIndex(o.idx); g.computeVertexNormals(); return g; };
function sweep(S: Sample[], mid: number): THREE.BufferGeometry {
  const pos: number[] = [], fade: number[] = [], idx: number[] = [], A = 26, B = 14; for (let i = 0; i <= A; i++) { const s = S[Math.max(0, Math.min(S.length - 1, mid - 65 + i * 5))]; for (let j = 0; j <= B; j++) { const w = (j / B) * 2 - 1, lat = w * (s.hw + 9); pos.push(s.x + s.rx * lat, s.y + s.ramp - lat * s.bank + 0.34 + 0.3 * h2(i, j), s.z + s.rz * lat); fade.push(smooth(0, 0.24, i / A) * smooth(0, 0.24, 1 - i / A) * smooth(1, 0.72, Math.abs(w))); } }
  for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) { const a = i * (B + 1) + j, b = a + B + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aFade', new THREE.Float32BufferAttribute(fade, 1)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

// ---------------------------------------------------------------- tongues of ice in the gorges
/** Ice that hangs from the rim of a gorge down its wall, on the drawn wall itself. Its lip is 8.5 m over the road, it never reaches past the road's edge. */
function tongue(S: Sample[], mid: number, side: number, faceOf: FaceOf, wide: number, deep: number, seed: number, fine: boolean): THREE.BufferGeometry | null {
  const face = (i: number) => { for (let k = 0; k <= 5; k++) for (const j of k ? [i + k, i - k] : [i]) { const s = S[j], f = s && faceOf(s, side); if (f && f.length > 5) return f; } return undefined; }, home = face(mid); if (!home) return null; const rim = home[home.length - 1] - 0.8; if (rim < 15) return null;
  const A = fine ? 30 : 16, B = fine ? 22 : 12, pos: number[] = [], uvs: number[] = [], col: number[] = [], idx: number[] = [], tips: number[][] = [], put = (u: number, y: number, d: number) => { const z = (u - 0.5) * wide, i = Math.max(0, Math.min(S.length - 1, mid + Math.round(z / 2))), s = S[i], f = face(i) ?? home, out = reach(f, y), lat = side * (s.hw + Math.max(0.7, out - d)); return [s.x + s.rx * lat, s.y + s.ramp - lat * s.bank + y, s.z + s.rz * lat]; };
  for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) {
    const u = i / A, v = j / B, e = Math.abs(2 * u - 1), low = 8.6 + (rim - 9) * (0.18 * h2(Math.floor(i / 2), seed) + 0.55 * e ** 2.4), y = low + (rim - low) * v, fold = 0.5 + 0.5 * Math.sin(u * wide * 1.15 + seed + 1.3 * Math.sin(u * 9)), d = deep * (1 - e ** 2.6) ** 0.7 * (0.3 + 0.7 * Math.sin(PI * Math.min(1, (1 - v) * 0.72 + 0.1))) * (0.72 + 0.28 * fold + 0.1 * h2(i + seed, j)) * smooth(-0.02, 0.09, v) - 0.25; pos.push(...put(u, y, d)); uvs.push((u * wide) / 4, y / 4); const g = 0.6 + 0.4 * fold; col.push(g, g, g); if (j === 1 && i > 1 && i < A - 1 && (fine || i % 2)) tips.push([u, y, d]);
  }
  for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { const p = j * (A + 1) + i, a = [p, p + 1, p + A + 1], b = [p + 1, p + A + 2, p + A + 1]; for (const t of [a, b]) idx.push(...(side > 0 ? t : [t[0], t[2], t[1]])); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); const parts = [g.toNonIndexed()]; g.dispose();
  tips.forEach(([u, y, d], n) => { const l = Math.min(0.7 + 2.6 * h2(n, seed + 2) ** 1.6, y - 8.2); if (l < 0.3) return; const p = put(u, y + 0.25, d * 0.7), k = new THREE.ConeGeometry(0.12 + l * 0.08, l, 6, 2).rotateX(PI).translate(p[0], p[1] - l * 0.45, p[2]), q = k.toNonIndexed(); q.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(q.attributes.position.count * 3).fill(0.9), 3)); k.dispose(); parts.push(q); });
  const all = mergeGeometries(parts)!; parts.forEach(p => p.dispose()); return all;
}

// ---------------------------------------------------------------- the ropeway along the high road
export interface Mast { i: number; s: Sample; x: number; z: number; ground: number; /** height of the ropes in the world */ top: number; yaw: number; end: boolean }
const ARM = 3.4;
/** masts beside the deck, one every 150 m or so, their feet clear of every road */
export function mastsOf(td: TrackData, heightAt: Input['heightAt']): { list: Mast[]; side: number } {
  if (td.def.id !== 'howler') return { list: [], side: 1 }; const edgeDist = edgesOf(td); const S = deckOf(td), row = (side: number) => { const out: Mast[] = []; for (let i = 90; i <= S.length - 70; i += 74) for (const o of [0, 8, -8, 16, -16, 24, -24]) { const s = S[Math.min(S.length - 60, i + o)], p = beside(s, side * (s.hw + 12)), ground = heightAt(p.x, p.z), top = s.y + 15.5, b = foot(top - ground); if (edgeDist(p.x, p.z) < b + 3.2 || top - ground < 12) continue; out.push({ i: Math.min(S.length - 60, i + o), s, ...p, ground, top, yaw: Math.atan2(s.tx, s.tz), end: false }); break; } return out; };
  // where the deck bends towards the ropes a straight span would cut across it: another mast stands there
  const at = (i: number, side: number): Mast | null => { for (const o of [0, 6, -6, 12, -12]) { const s = S[i + o], p = beside(s, side * (s.hw + 12)), ground = heightAt(p.x, p.z), top = s.y + 15.5; if (edgeDist(p.x, p.z) >= foot(top - ground) + 3.2 && top - ground >= 12) return { i: i + o, s, ...p, ground, top, yaw: 0, end: false }; } return null; };
  const cuts = (a: Mast, b: Mast) => { for (let t = 0.1; t < 0.95; t += 0.1) { const x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t; let d = 1e9; for (let i = a.i; i <= b.i; i += 3) d = Math.min(d, Math.hypot(S[i].x - x, S[i].z - z) - S[i].hw); if (d < ARM + 2.6) return true; } return false; };
  const a = row(1), b = row(-1), list = a.length >= b.length ? a : b; for (let turn = 0; turn < 2; turn++) for (let n = list.length - 2; n >= 0; n--) if (list[n + 1].i - list[n].i > 26 && cuts(list[n], list[n + 1])) { const m = at((list[n].i + list[n + 1].i) >> 1, list === a ? 1 : -1); if (m) list.splice(n + 1, 0, m); }
  list.forEach((m, n) => { const p = list[n - 1] ?? m, q = list[n + 1] ?? m; m.yaw = Math.atan2(q.x - p.x, q.z - p.z); m.end = n === 0 || n === list.length - 1; }); return { list, side: list === a ? 1 : -1 };
}
const foot = (H: number) => 1.5 + 0.052 * H;
/** One mast: four legs that lean in, crossed braces, a head of sheaves under a copper hood, rime on the side the wind comes from. y = 0 on the ground. */
function mast(H: number, wind: V, end: boolean, seed: number, q: number): Piece {
  const k = new Works(q, dice(seed)), b = foot(H), top = H - 1.9, bays = Math.max(3, Math.round(top / 7.5)), at = (t: number) => b + (0.95 - b) * t ** 0.86, P = (x: number, z: number, t: number) => v3(x * at(t), top * t, z * at(t)), C = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (const [x, z] of C) { k.use(STONE[0]); k.block(x * b, -2.6, z * b, 1.7, 3.5, 1.7, 0.12); k.use(SNOW); k.block(x * b + 0.2, 0.7, z * b, 1.5, 0.5, 1.6, 0.22); k.use(STEEL); for (let i = 0; i < bays; i++) k.beam(P(x, z, i / bays), P(x, z, (i + 1) / bays), 0.36 - 0.12 * (i / bays)); }
  for (let i = 0; i < bays; i++) { const a = i / bays, c = (i + 1) / bays; C.forEach(([x, z], n) => { const [X, Z] = C[(n + 1) % 4]; k.use(i % 3 === n % 3 ? RUST : STEEL); k.beam(P(x, z, c), P(X, Z, c), 0.15); if (k.fine || (i + n) % 2) { k.beam(P(x, z, a), P(X, Z, c), 0.12); k.beam(P(X, Z, a), P(x, z, c), 0.12); } }); }
  // rime: thick on the windward legs and braces, thicker the higher
  k.use(RIME); const up = wind.clone().multiplyScalar(-1); for (const [x, z] of C) if (x * up.x + z * up.z > -0.4) for (let i = 1; i < bays; i++) { const t = i / bays, o = up.clone().multiplyScalar(0.16 + 0.12 * t); k.beam(P(x, z, t).add(o), P(x, z, Math.min(1, t + 0.85 / bays)).add(o), 0.3 + 0.24 * t + 0.1 * k.dice()); }
  // the head
  k.use(DARK); k.block(0, top - 0.15, 0, 3, 0.3, 3, 0.05); k.use(PAINTS[0]); k.block(0, top + 0.15, 0, 2 * ARM + 2.2, 0.62, 0.66, 0.08); k.use(STEEL); for (const s of [-1, 1]) k.beam(v3(s * 1.1, top - 3.2, 0), v3(s * (ARM + 0.6), top + 0.2, 0), 0.2);
  for (const s of [-1, 1]) { const x = s * ARM; k.use(IRON); k.tube([v3(x, top + 0.95, -2), v3(x, top + 1.2, -0.7), v3(x, top + 1.2, 0.7), v3(x, top + 0.95, 2)], 0.14, 7); k.block(x, top + 0.6, 0, 0.5, 0.7, 0.9, 0.05); k.use(DARK); for (const z of [-1.7, -0.6, 0.6, 1.7]) { k.at(x + 0.2, top + 1.42 - 0.06 * Math.abs(z), z, 0, PI / 2, 0); k.turn([[-0.1, 0.02], [-0.1, 0.3], [-0.03, 0.22], [0.03, 0.22], [0.1, 0.3], [0.1, 0.02]], k.fine ? 18 : 10, 0.01); k.pop(); } k.use(SNOW); k.block(x, top + 0.8, 0.2, 0.62, 0.34, 1.5, 0.15); }
  k.use(COPPER); for (const s of [-1, 1]) { k.at(0, top + 3.1, s * 0.82, s * 0.62, 0, 0); k.box(4.2, 0.12, 2.1, 0.03, 1); k.pop(); } k.use(WOOD); for (const x of [-1.7, 1.7]) for (const z of [-1.1, 1.1]) k.beam(v3(x, top + 0.2, z), v3(x, top + 2.8, z), 0.18); k.use(SNOW); k.at(0, top + 3.34, 0.86, 0.62, 0, 0); k.box(4.1, 0.34, 1.9, 0.15, 1); k.pop();
  k.rail([v3(-1.6, top + 0.15, -1.6), v3(1.6, top + 0.15, -1.6), v3(1.6, top + 0.15, 1.6), v3(-1.6, top + 0.15, 1.6)], 1.05, STEEL); k.ladder(0, 1, -(at(0.5) + 0.15), top * 0.98, 0, STEEL); k.use(ALARM); k.block(0, top + 3.95, 0, 0.32, 0.42, 0.32, 0.08); k.use(DARK); k.block(0, top + 3.7, 0, 0.5, 0.28, 0.5, 0.05);
  if (end) { k.use(RUST); k.at(0, top + 0.9, 0, PI / 2, 0, 0); k.turn([[-0.2, ARM - 0.55], [-0.2, ARM + 0.12], [0, ARM - 0.06], [0.2, ARM + 0.12], [0.2, ARM - 0.55]], 48, 0.03); k.turn([[-0.35, 0.05], [-0.35, 0.6], [0.35, 0.6], [0.35, 0.05]], 20, 0.04); k.pop(); for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2; k.beam(v3(0.4 * Math.cos(a), top + 0.9, 0.4 * Math.sin(a)), v3((ARM - 0.6) * Math.cos(a), top + 0.9, (ARM - 0.6) * Math.sin(a)), 0.16); } }
  return done(k);
}
interface Span { a: V; b: V; sag: number }
const onSpan = (r: Span, t: number, out = v3()) => out.set(r.a.x + (r.b.x - r.a.x) * t, r.a.y + (r.b.y - r.a.y) * t - r.sag * 4 * t * (1 - t), r.a.z + (r.b.z - r.a.z) * t);
/** the ropes between two masts, sleeved in ice here and there, icicles under them. Relative to `home`. */
function ropes(list: Span[], home: V, seed: number, q: number): Piece {
  const k = new Works(Math.min(q, 0.62), dice(seed)), D = k.dice; for (const [n, r] of list.entries()) {
    const M = 22, p = Array.from({ length: M + 1 }, (_, i) => onSpan(r, i / M).sub(home)); k.use(DARK); k.tube(p, 0.09, 6); k.tube(p.map(o => o.clone().add(v3(0, -0.95 - 0.1 * Math.sin(n), 0))), 0.045, 5);
    k.use(RIME); for (let i = 1; i < M; i++) { if (h2(i, seed + n) < 0.35) continue; k.tube([p[i], p[i].clone().lerp(p[i + 1], 0.5), p[i + 1]], 0.15 + 0.07 * D(), 6); for (let c = 0; c < 3; c++) { const o = p[i].clone().lerp(p[i + 1], D()), l = 0.35 + 1.1 * D() ** 2; k.tube([o, o.clone().add(v3(0, -l, 0))], t => 0.085 * (1 - t) + 0.006, 5, { cap: false }); } }
  } return done(k);
}
/** A cabin under its rope (the rope is y = 0): barrel body of staves with copper hoops, a hanger bent round to one side, windows all round. Ice has grown on it. */
export function cabin(kind: number, seed: number, q: number): Piece {
  const k = new Works(q, dice(seed)), D = k.dice, paint = PAINTS[kind % 3], lit = kind === 1, y = -6.05, oval = (a: number, b: number, n = 4.2) => (th: number, _a: number, r: number) => (r * 1) / ((Math.abs(Math.cos(th)) / a) ** n + (Math.abs(Math.sin(th)) / b) ** n) ** (1 / n);
  k.use(IRON); k.block(0, 0.02, 0, 0.34, 0.3, 2.3, 0.06); for (const z of [-0.85, -0.3, 0.3, 0.85]) { k.at(0, 0.36, z, 0, PI / 2, 0); k.turn([[-0.09, 0.02], [-0.09, 0.27], [-0.02, 0.2], [0.02, 0.2], [0.09, 0.27], [0.09, 0.02]], k.fine ? 16 : 9, 0.01); k.pop(); } k.use(STEEL); k.tube([v3(0, 0, 0), v3(0.62, -0.35, 0), v3(1, -1.1, 0), v3(0.86, -2.2, 0), v3(0.2, -2.75, 0), v3(0, -3.05, 0)], 0.13, 8); for (const z of [-1.2, 1.2]) k.beam(v3(0, -2.9, 0), v3(0, -3.35, z), 0.12);
  const mod = oval(1.22, 2.3); k.use(WOOD); k.up(0, y, 0); k.turn([[0, 0.5], [0.06, 0.74], [0.42, 0.93], [1.05, 1], [1.4, 1]], 56, 0.05, { mod }); k.pop(); k.use(DARK); k.up(0, y + 1.38, 0); k.turn([[0, 0.965], [0.86, 0.95]], 56, 0.01, { mod }); k.pop(); k.use(paint); k.up(0, y + 2.2, 0); k.turn([[0, 0.94], [0.02, 1.05], [0.2, 1.05], [0.42, 0.9], [0.62, 0.55], [0.72, 0.05]], 56, 0.05, { mod }); k.pop(); k.up(0, y + 1.3, 0); k.turn([[0, 0.98], [0.02, 1.035], [0.16, 1.035], [0.18, 0.98]], 56, 0.02, { mod }); k.pop();
  k.use(COPPER); for (const h of [0.34, 0.86]) { k.up(0, y + h, 0); k.turn([[0, 0.86], [0, 0.99 + h * 0.012], [0.09, 1 + h * 0.012], [0.09, 0.86]], 56, 0.01, { mod }); k.pop(); }
  const hole = kind === 2, glass = lit ? WARM : PANE; for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) { const z = (i - 1.5) * 0.98, dark = hole && s > 0 && i > 1; k.use(dark ? GAP : glass); k.block(s * 1.17, y + 1.52, z, 0.1, 0.6, 0.76, 0.02); k.use(paint); k.block(s * 1.2, y + 1.4, z + 0.49, 0.12, 0.84, 0.12, 0.02); } k.use(glass); for (const x of [-0.45, 0.45]) k.block(x, y + 1.52, s * 2.2, 0.66, 0.6, 0.1, 0.02); }
  if (hole) { k.use(paint); k.at(1.55, y + 0.9, 1.1, 0.12, 0.5, -0.24); k.box(0.07, 1.75, 0.9, 0.02, 1); k.pop(); } k.use(DARK); for (const x of [-0.7, 0.7]) k.beam(v3(x, y - 0.12, -1.7), v3(x, y - 0.12, 1.7), 0.12);
  k.use(SNOW); k.up(0.06, y + 2.72, 0); k.turn([[0, 0.72], [0.16, 0.86], [0.42, 0.7], [0.56, 0.05]], 40, 0.09, { mod }); k.pop(); k.use(RIME); for (let i = 0; i < (k.fine ? 9 : 4); i++) k.block(-0.9 + D() * 1.6, y + 0.1 + D() * 1.9, -2.1 - D() * 0.25, 0.7 + D() * 0.6, 0.5 + D() * 0.7, 0.42, 0.18, D()); for (let i = 0; i < (k.fine ? 30 : 10); i++) { const a = (i / (k.fine ? 30 : 10)) * PI * 2, r = mod(a, 0, 1.05), o = v3(Math.cos(a) * r, y + 2.24, Math.sin(a) * r), l = 0.18 + 0.75 * D() ** 2; k.tube([o, o.clone().add(v3(0, -l, 0))], t => 0.05 * (1 - t) + 0.004, 5, { cap: false }); }
  return done(k);
}

// ---------------------------------------------------------------- the crystal mine
/** first and last sample of the gallery under rock */
export function shaftOf(td: TrackData): [number, number] | null { const S = mineOf(td), a = S.findIndex(s => s.roof > 0); if (a < 0) return null; let b = a; while (b + 1 < S.length && S[b + 1].roof > 0) b++; return [a, b]; }
/** where crystal grows: share of the way, side, angle on the vault (0 = foot, PI/2 = crown), size */
export const DRUSES: [number, number, number, number][] = [[0.045, 1, 0.31, 1.1], [0.11, -1, 0.1, 0.8], [0.17, -1, 0.34, 1.35], [0.24, 1, 0.1, 0.9], [0.31, 1, 1.35, 1.1], [0.38, -1, 0.3, 1.4], [0.45, -1, 0.1, 0.8], [0.52, 1, 0.35, 1.5], [0.59, 1, 0.1, 0.8], [0.66, -1, 1.3, 1.1], [0.73, -1, 0.12, 0.9], [0.8, 1, 0.33, 1.4], [0.87, -1, 0.29, 1.15], [0.95, 1, 0.1, 0.9]];
/** A point of the drawn vault: `u` metres along the road from sample `mid`, `ang` on the arc, `off` metres out of the ice towards the road. */
export function vaultAt(S: Sample[], mid: number, side: number, u: number, ang: number, off: number, swell?: Input['swell']): V {
  const f = Math.max(0, Math.min(S.length - 1.001, mid + u / 2)), i = Math.floor(f), [x, h] = tunnelArc(Math.max(0.005, Math.min(PI - 0.005, ang))), one = (n: number) => { const s = S[n], nz = (swell?.(n, side * x, h) ?? 0) - off, lat = side * x * (s.hw + TUNNEL_SHOULDER + (s.caveW ?? 0) + nz); return v3(s.x + s.rx * lat, s.y + s.ramp - lat * s.bank + h * (s.roof - 1.5 + nz) + 1.5, s.z + s.rz * lat); };
  return one(i).lerp(one(i + 1), f - i);
}
/** The wall round a druse, seen from its root: `on(x, y, off)` = x metres along the road, y metres up the wall, off metres out of it. */
export interface Seat { root: V; out: V; on: (x: number, y: number, off: number) => V }
export function seatOf(S: Sample[], mid: number, side: number, ang: number, R: number, swell?: Input['swell']): Seat {
  // (metres up the wall → angle on the arc: the arc is no circle, so the way along it is measured once)
  const root = vaultAt(S, mid, side, 0, ang, 0, swell), table: [number, number][] = [[0, ang]]; for (const d of [-1, 1]) { let p = root, way = 0; for (let a = ang + d * 0.012; a > 0.006 && a < PI - 0.006 && way < R * 1.5; a += d * 0.012) { const e = vaultAt(S, mid, side, 0, a, 0, swell); way += e.distanceTo(p); p = e; table.push([d * way, a]); } } table.sort((a, b) => a[0] - b[0]);
  const angle = (y: number) => { let k = 1; while (k < table.length - 1 && table[k][0] < y) k++; const [y0, a0] = table[k - 1], [y1, a1] = table[k]; return a0 + (a1 - a0) * Math.max(0, Math.min(1, (y - y0) / (y1 - y0 || 1))); }, on = (x: number, y: number, off: number) => vaultAt(S, mid, side, x, angle(y), off, swell).sub(root);
  const out = on(1.5, 0, 0).sub(on(-1.5, 0, 0)).cross(on(0, 1.5, 0).sub(on(0, -1.5, 0))).normalize(), s = S[mid]; if (out.x * s.rx * side + out.z * s.rz * side > 0 || (Math.abs(ang - PI / 2) < 0.4 && out.y > 0)) out.negate(); return { root, out, on };
}
/** A druse: a bed of six-sided crystals that grows out of the wall. A few long ones lead, the short ones close the gaps between them and run out in a crust. `aLit` = 0 at the root, 1 at the tip. */
export function druse({ out, on }: Seat, n: number, size: number, spread: number, flat: number, seed: number): THREE.BufferGeometry {
  const r = dice(seed), pos: number[] = [], lit: number[] = [], sd: number[] = [], Z = v3(0, 0, 1), q = new THREE.Quaternion(), p = v3(), lead = Math.max(3, Math.round(n * 0.07)), tri = (a: V, b: V, c: V, la: number, lb: number, lc: number, s: number) => { for (const [e, l] of [[a, la], [b, lb], [c, lc]] as [V, number][]) { pos.push(e.x, e.y, e.z); lit.push(l); sd.push(s); } };
  for (let i = 0; i < n; i++) {
    const long = i < lead, crust = i > n * 0.55, a = long ? (i / lead) * PI * 2 + r() : r() * PI * 2, d = long ? 0.1 + 0.42 * r() : crust ? 0.35 + 0.65 * Math.sqrt(r()) : 0.85 * Math.sqrt(r()), len = size * (long ? 1 - 0.3 * r() : crust ? 0.13 + 0.17 * r() : (0.3 + 0.38 * r()) * (1 - 0.35 * d * d)), w = len * (long ? 0.13 + 0.05 * r() : crust ? 0.24 + 0.12 * r() : 0.15 + 0.08 * r());
    const x = Math.cos(a) * d * spread, y = Math.sin(a) * d * spread * 0.8, foot = on(x, y, -0.06 * len), fan = on(x * 1.3, y * 1.3, 0).sub(on(0, 0, 0)).normalize(), dir = out.clone().addScaledVector(fan, d * 0.95 * flat).add(v3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(long ? 0.35 : 0.6)).normalize(), turn = r() * 6, s = r(); if (dir.dot(out) < 0.35) dir.addScaledVector(out, 0.5).normalize(); q.setFromUnitVectors(Z, dir);
    const ring = (l: number, k: number) => Array.from({ length: 6 }, (_, j) => { const b = turn + (j / 6) * PI * 2, c = 1 + 0.22 * Math.sin(j * 2.4 + i); return p.set(Math.cos(b) * w * k * c, Math.sin(b) * w * k * c, l).applyQuaternion(q).add(foot).clone(); }), lo = ring(0, 0.84), hi = ring(len * (0.7 + 0.14 * r()), 1), tip = v3((r() - 0.5) * w * 0.8, (r() - 0.5) * w * 0.5, len).applyQuaternion(q).add(foot);
    for (let j = 0; j < 6; j++) { const e = (j + 1) % 6; tri(lo[j], lo[e], hi[e], 0, 0, 0.78, s); tri(lo[j], hi[e], hi[j], 0, 0.78, 0.78, s); tri(hi[j], hi[e], tip, 0.78, 0.78, 1, s); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aLit', new THREE.Float32BufferAttribute(lit, 1)); g.setAttribute('aSeed', new THREE.Float32BufferAttribute(sd, 1)); g.computeVertexNormals(); return g;
}
/** honey-coloured crystal: dark and clear at the root, milky veils in it, light that wanders slowly along it */
export function honeyCrystal(): THREE.MeshStandardNodeMaterial {
  const m = new THREE.MeshStandardNodeMaterial({ metalness: 0, side: THREE.DoubleSide }), l = attribute('aLit', 'float'), sd = attribute('aSeed', 'float'), p = positionWorld, mac = macroTexture(); m.name = 'Honigkristall'; m.envMapIntensity = 1.7;
  const veil = texture(mac, vec2(p.x.add(p.z).mul(0.21).add(sd), p.y.mul(0.33))).r, spark = smoothstep(0.74, 0.92, texture(mac, vec2(p.x.sub(p.z).mul(0.5), p.y.mul(0.61).add(sd.mul(5)))).b), rim = pow(oneMinus(abs(dot(normalView, positionViewDirection))), 2.4), frost = smoothstep(0.55, 0.95, normalize(normalWorldGeometry).y).mul(smoothstep(0.35, 0.6, veil)), beat = texture(mac, vec2(sd.mul(0.7).add(time.mul(0.017)), 0.21)).r, facet = abs(dot(normalize(normalWorldGeometry), normalize(vec3(0.42, 0.77, 0.48)))); // (every face of a crystal lets another share of its light out)
  m.colorNode = vec4(mix(mix(vec3(0.13, 0.034, 0.004), vec3(0.42, 0.165, 0.022), l.mul(0.8).add(veil.mul(0.3))), vec3(0.8, 0.82, 0.84), frost.mul(0.7)), 1); m.roughnessNode = mix(veil.mul(0.12).add(0.05), float(0.7), frost);
  m.emissiveNode = mix(vec3(0.95, 0.2, 0.01), vec3(1, 0.4, 0.06), l).mul(oneMinus(l.mul(0.72)).mul(0.6).add(spark.mul(0.3)).add(rim.mul(0.42))).mul(facet.mul(facet).mul(1.3).add(0.14)).mul(beat.mul(0.9).add(0.3)).mul(oneMinus(frost.mul(0.8))).mul(1.05); return m;
}
/** the light of a druse on the ice round it: strongest at the root, broken by the cups of the ice. uv = −1 … 1 over the patch */
export function honeyLight(): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 }), u = uv(), p = positionWorld, mac = macroTexture(), sd = attribute('aSeed', 'float'); m.name = 'Kristallschein'; const r = u.length(), cup = texture(mac, vec2(p.x.add(p.z).mul(0.19), p.y.mul(0.27))).r, fine = texture(mac, vec2(p.x.sub(p.z).mul(0.6), p.y.mul(0.8))).g, beat = texture(mac, vec2(sd.mul(0.7).add(time.mul(0.017)), 0.21)).r;
  m.colorNode = vec4(mix(vec3(0.62, 0.2, 0.025), vec3(1, 0.55, 0.16), oneMinus(smoothstep(0, 0.55, r))).mul(pow(oneMinus(clamp(r, 0, 1)), 1.7)).mul(cup.mul(0.9).add(fine.mul(0.35)).add(0.15)).mul(beat.mul(0.7).add(0.6)).mul(1.15), 1); return m;
}
/** The light of a druse on the vault, `R` metres round it, and on the road below. On the vault it has the very corners of the drawn wall, a hand's breadth nearer:
 *  with a grid of its own the rough ice came through it in dark splinters. */
export function glowPatch(S: Sample[], mid: number, side: number, ang: number, R: number, seed: number, { swell, arc }: Pick<Input, 'swell' | 'arc'>, floor = false): THREE.BufferGeometry {
  const pos: number[] = [], uvs: number[] = [], sds: number[] = [], idx: number[] = [], sheet = (A: number, B: number, f: (i: number, j: number) => [V, number, number], flip = false) => { const from = pos.length / 3; for (let i = 0; i <= A; i++) for (let j = 0; j <= B; j++) { const [p, u, v] = f(i, j); pos.push(p.x, p.y, p.z); uvs.push(u, v); sds.push(seed); } for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) { const a = from + i * (B + 1) + j, b = a + B + 1; if (flip) idx.push(a, a + 1, b + 1, a, b + 1, b); else idx.push(a, a + 1, b, a + 1, b + 1, b); } };
  const n = Math.min(Math.ceil(R / 2), mid, S.length - 1 - mid), ring = arc ?? Array.from({ length: 29 }, (_, k) => tunnelArc((PI * k) / 28)), s0 = S[mid], [x0, h0] = tunnelArc(ang), at = (s: Sample, i: number, k: number, off: number) => { const [ax, ay] = ring[k], nz = (swell?.(i, ax, ay) ?? 0) - off, lat = ax * (s.hw + TUNNEL_SHOULDER + (s.caveW ?? 0) + nz); return v3(s.x + s.rx * lat, s.y + s.ramp - lat * s.bank + ay * (s.roof - 1.5 + nz) + (k === 0 || k === ring.length - 1 ? -2.2 : 1.5), s.z + s.rz * lat); };
  // (metres along the wall from the root to every corner of the ring)
  let root = 0, best = 9; ring.forEach(([ax, ay], k) => { const e = Math.hypot(ax - side * x0, ay - h0); if (e < best) { best = e; root = k; } }); const way = ring.map(() => 0); for (const d of [-1, 1]) for (let k = root + d; k >= 0 && k < ring.length; k += d) way[k] = way[k - d] + d * at(s0, mid, k, 0).distanceTo(at(s0, mid, k - d, 0));
  let lo = root, hi = root; while (lo > 0 && -way[lo] < R) lo--; while (hi < ring.length - 1 && way[hi] < R) hi++;
  if (!floor && n > 0 && hi > lo) sheet(n * 2, hi - lo, (i, j) => [at(S[mid - n + i], mid - n + i, lo + j, 0.07), ((i - n) * 2) / R, way[lo + j] / R]);
  if (floor) { const w = smooth(0, 1, ang), A = 18, B = 16; sheet(A, B, (i, j) => { const u = (i / A) * 2 - 1, v = (j / B) * 2 - 1, s = S[Math.max(0, Math.min(S.length - 1, mid + Math.round((u * R) / 2)))], lat = side * (s.hw + 2 - (v + 1) * R * 0.42), e = Math.min(1, Math.abs(lat) / s.hw); return [v3(s.x + s.rx * lat, s.y + s.ramp - lat * s.bank + (1 - e * e) * 0.2 + 0.29 + w * 0.01, s.z + s.rz * lat), u, v]; }, true); } // (the drawn road is 20 cm higher in its middle: a flat sheet dived under it)
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setAttribute('aSeed', new THREE.Float32BufferAttribute(sds, 1)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/** The vein a druse sits in: split slate that breaks through the ice, its rim lifted into slabs, ice and frost caught between them. Lies on the wall like the wall itself. */
function druseBed({ out, on }: Seat, side: number, spread: number, seed: number, q: number): Piece {
  const k = new Works(q, dice(seed)), D = k.dice, R = spread * 1.16, N = k.fine ? 44 : 22, rim = (a: number) => 0.72 + 0.2 * h2(Math.floor((a / (PI * 2)) * 13) % 13, seed) + 0.1 * Math.sin(a * 3 + seed) + 0.05 * Math.sin(a * 11 + seed * 2);
  k.use(SLATE); k.grid(N, k.fine ? 10 : 5, (u, v, o) => { const a = u * PI * 2, w = v * R * rim(a), c = Math.floor(u * N) % N, f = Math.round(v * 9), p = on(Math.cos(a) * w, Math.sin(a) * w * 0.84, 0.1 + 0.2 * (h2(c + f * 37, seed) - 0.35) + 0.16 * smooth(0.45, 0.8, v) - 0.85 * smooth(0.8, 1, v)); o.x = p.x; o.y = p.y; o.z = p.z; o.s = w; o.t = a * 2; o.c = 0.75 - v * 0.4; }, { flip: side > 0 });
  const X = on(1, 0, 0).sub(on(-1, 0, 0)).normalize(), slab = (a: number, w: number, lift: number, lean: number, sx: number, sy: number, sz: number) => { const p = on(Math.cos(a) * w, Math.sin(a) * w * 0.84, lift), away = p.clone().addScaledVector(out, -p.dot(out)).normalize(), n = out.clone().addScaledVector(away, lean).normalize(), x = X.clone().addScaledVector(n, -X.dot(n)).normalize(), m = new THREE.Matrix4().makeBasis(x, n.clone().cross(x), n).multiply(new THREE.Matrix4().makeRotationZ(D() * 6)).setPosition(p); k.push(m); k.box(sx, sy, sz, Math.min(sx, sy, sz) * 0.2, 1); k.pop(); };
  for (let i = 0; i < (k.fine ? 34 : 13); i++) { const a = ((i + D()) / (k.fine ? 34 : 13)) * PI * 2, s = 0.35 + 0.6 * D(); k.use(i % 4 === 1 ? RIME : i % 4 === 3 ? STONE[2] : SLATE); slab(a, R * rim(a) * (0.72 + 0.16 * D()), 0.06 + 0.1 * D(), 0.5 + 0.5 * D(), s * 1.25, s * 0.85, 0.2 + 0.3 * s); }
  for (let i = 0; i < (k.fine ? 16 : 5); i++) { const a = D() * PI * 2, s = 0.14 + 0.24 * D(); k.use(i % 3 ? SLATE : RIME); slab(a, R * rim(a) * (0.3 + 0.4 * D()), 0.16, 0.3, s, s * 0.8, s); } return done(k);
}
const TUBS = [0.07, 0.21, 0.35, 0.49, 0.63, 0.78, 0.9], DRIFTS = [0.13, 0.4, 0.62, 0.84], WORK = [0.17, 0.52, 0.8];
/** ribs, props and planks, lamps on a sagging wire, the narrow track with its tubs, boarded drifts, scaffolds: one stretch of the mine in the frame of `home` */
function timbering(S: Sample[], [a, b]: [number, number], from: number, to: number, home: THREE.Matrix4, seed: number, q: number): Piece {
  const k = new Works(q, dice(seed)), D = k.dice, STEP = 7, L = b - a, seen = (list: number[], i: number) => list.some(t => Math.abs(a + L * t - i) < STEP / 2);
  for (let i = from; i < to; i += STEP) {
    const s = S[i], next = i + STEP <= b - 2 ? S[i + STEP] : null, Wd = s.hw + TUNNEL_SHOULDER, H = s.roof, n = Math.round((i - a) / STEP), bank = (x: number) => x * s.bank; k.push(into(home, s)); const inv = next ? into(home, s).invert().multiply(into(home, next)) : null, there = (x: number, y: number) => v3(x, y + x * (next?.bank ?? 0), 0).applyMatrix4(inv!);
    const gone = h2(n, seed) < 0.14; k.use(n % 3 ? RUST : IRON); { const pts: V[] = []; for (let t = 0; t <= 24; t++) { const [x, y] = tunnelArc((PI * t) / 24); if (y * H < 8.6 || (gone && t > 14)) continue; pts.push(v3(x * (Wd - 0.7), y * (H - 0.75) + bank(x * Wd), 0)); } if (pts.length > 2) k.tube(pts, 0.3, 7); if (k.fine) { k.use(RIME); for (const p of pts) if (D() < 0.42) { const l = 0.3 + 1.3 * D() ** 2; k.tube([p.clone().add(v3(0, -0.2, (D() - 0.5) * 0.3)), p.clone().add(v3(0, -0.2 - l, 0))], t => 0.09 * (1 - t) + 0.006, 5, { cap: false }); } } }
    for (const sd of [-1, 1]) {
      const x = -sd * (s.hw + 2.35), y = bank(x), lean = (D() - 0.5) * 0.12; const log = D() < 0.5 ? WOOD : WOOD2, foot0 = v3(x + sd * 0.16, y - 0.5, lean * 4), head = v3(x, y + 8.9, 0); k.use(log); k.tube(Array.from({ length: 6 }, (_, c) => foot0.clone().lerp(head, c / 5).add(v3(0.07 * Math.sin(c * 2.1 + n), 0, 0.07 * Math.sin(c * 1.7 + n * 2)))), t => 0.42 - 0.1 * t + 0.03 * Math.sin(t * 23 + n), 9);
      if (h2(n, seed + 31 + sd) < 0.5) k.tube([v3(x + sd * 0.1, y + 5.2, 0), v3(x + sd * 0.05, y + 8.5, (n % 2 ? 1 : -1) * 2.9)], 0.2, 7); k.use(RIME); k.tube([foot0.clone().lerp(head, 0.45).add(v3(0, 0, -0.2)), foot0.clone().lerp(head, 0.96).add(v3(0, 0, -0.16))], t => 0.24 + 0.07 * Math.sin(t * 9 + n), 7);
      for (let c = 0; c < (k.fine ? 4 : 1); c++) { const s0 = 0.35 + 0.75 * D() ** 2; k.use(c % 3 === 0 ? RIME : c % 3 === 1 ? SLATE : SNOW); k.at(-sd * (s.hw + 2.6 + 0.5 * D()), y + s0 * 0.2, 1 + D() * 11, D() * 3, D() * 3, D() * 3); k.box(s0 * 1.3, s0, s0 * 1.1, s0 * 0.2, 1); k.pop(); } k.use(IRON); for (const h of [0.7, 8.1]) k.block(x + (h < 1 ? sd * 0.1 : 0), y + h, 0, 0.76, 0.24, 0.76, 0.03); k.use(COPPER); k.block(x - sd * 0.3, y + 8.7, 0, 1.3, 0.5, 0.9, 0.05);
      if (k.fine && D() < 0.55) { k.use(RIME); for (let c = 0; c < 4; c++) { const o = v3(x + (D() - 0.5) * 0.8, y + 8.66, (D() - 0.5) * 0.7), l = 0.3 + D(); k.tube([o, o.clone().add(v3(0, -l, 0))], t => 0.07 * (1 - t) + 0.005, 5, { cap: false }); } }
      if (next) { k.use(D() < 0.6 ? WOOD2 : WOOD); for (const h of [2.1, 4.6, 7]) if (h2(n * 3 + h, seed + sd) > 0.34) { const e = there(-sd * (next.hw + 2.75), h + (D() - 0.5) * 0.7), o = v3(x - sd * 0.4, y + h + (D() - 0.5) * 0.6, 0); k.use(D() < 0.6 ? WOOD2 : WOOD); k.beam(o, e, 0.12, 0.34 + 0.2 * D()); if (h2(n + h, seed + 41) < 0.6) { k.use(RIME); k.beam(o.clone().lerp(e, 0.08).add(v3(0, 0.24, 0)), o.clone().lerp(e, 0.5 + 0.4 * D()).add(v3(0, 0.24, 0)), 0.2, 0.14); } } if (h2(n, seed + 9 + sd) < 0.16) { k.use(WOOD); k.beam(v3(x + sd * 0.5, y - 0.2, 5), v3(x - sd * 0.5, y + 5.4, 6.4), 0.4, 0.4); } }
      if (sd < 0) { // the wire with its lamps, every third dead
        k.use(IRON); k.beam(v3(x, y + 7.6, 0), v3(x + sd * 1.15, y + 7.6, 0), 0.1); if (n % 2 === 0) { const lx = x + sd * 1.05; k.use(DARK); k.block(lx, y + 7.12, 0, 0.42, 0.34, 0.42, 0.05); k.use(n % 6 === 4 ? PANE : HONEY); k.block(lx, y + 6.72, 0, 0.3, 0.42, 0.3, 0.08); } if (next) { k.use(DARK); k.cable(v3(x + sd * 1.05, y + 7.55, 0), there(-sd * (next.hw + 2.35) + sd * 1.05, 7.55), 0.5, 0.035, 8); }
      } else if (next) { // the track
        for (const g of [0.92, 1.62]) { k.use(RUST); const e = there(-sd * (next.hw + g), 0.12); k.beam(v3(-sd * (s.hw + g), bank(-sd * (s.hw + g)) + 0.1, 0), e, 0.09, 0.14); } k.use(WOOD); const m = Math.round(k.fine ? 9 : 4); for (let c = 0; c < m; c++) { const e = there(-sd * (next.hw + 1.27), 0.03), o = v3(-sd * (s.hw + 1.27), bank(-sd * s.hw) + 0.03, 0).lerp(e, (c + 0.5) / m); k.block(o.x, o.y - 0.1, o.z, 1, 0.12, 0.24, 0.02, (D() - 0.5) * 0.1); }
        if (seen(TUBS, i)) for (let c = 0; c < 2; c++) { const over = h2(i, c) < 0.3, x0 = -sd * (s.hw + 1.36), y0 = bank(x0) + 0.22; k.at(x0, y0, 2 + c * 2.7, 0, 0, over ? -sd * 1.1 : 0); k.use(IRON); for (const z of [-0.6, 0.6]) for (const e of [-0.37, 0.37]) { k.at(e, 0.16, z, 0, PI / 2, 0); k.turn([[-0.05, 0.02], [-0.05, 0.24], [0.05, 0.24], [0.05, 0.02]], 12, 0.01); k.pop(); } k.use(c ? PAINTS[1] : RUST); k.block(0, 0.32, 0, 0.96, 0.8, 1.9, 0.09); k.use(DARK); k.block(0, 1.06, 0, 1.02, 0.12, 1.96, 0.03); k.use(GAP); k.block(0, 1.12, 0, 0.8, 0.08, 1.7, 0.02); if (!over) { k.use(HONEY); for (let e = 0; e < 4; e++) k.block((D() - 0.5) * 0.5, 1.12, (D() - 0.5) * 1.3, 0.16, 0.2 + D() * 0.2, 0.2, 0.05, D() * 3); k.use(RIME); for (let e = 0; e < 5; e++) k.block((D() - 0.5) * 0.5, 1.1, (D() - 0.5) * 1.3, 0.3, 0.2 + D() * 0.16, 0.34, 0.08, D() * 3); } k.pop(); }
      }
    }
    if (seen(DRIFTS, i)) { const sd = n % 2 ? 1 : -1, x = -sd * (Wd - 0.75), y = bank(x); k.use(GAP); k.block(x - sd * 0.1, y - 0.3, 3.4, 0.5, 5.6, 4.4, 0.04); k.use(WOOD); for (const z of [1, 5.8]) k.beam(v3(x + sd * 0.35, y - 0.4, z), v3(x + sd * 0.2, y + 5.7, z), 0.55); k.beam(v3(x + sd * 0.25, y + 5.5, 0.4), v3(x + sd * 0.25, y + 5.5, 6.4), 0.6); k.use(HONEY); k.block(x + sd * 0.12, y + 0.4, 3.4, 0.08, 4.4, 0.1, 0.02); k.block(x + sd * 0.12, y + 1.2, 2.2, 0.08, 2.6, 0.07, 0.02); k.use(WOOD2); for (const [h, t] of [[1.2, 0.1], [2.7, -0.14], [4.1, 0.05]]) k.beam(v3(x + sd * 0.42, y + h - t * 8, 0.9), v3(x + sd * 0.42, y + h + t * 8, 5.9), 0.1, 0.5); }
    if (seen(WORK, i)) { const sd = -(DRUSES.find(d => Math.abs(d[0] - (i - a) / L) < 0.012)?.[1] ?? 1), x = sd * (s.hw + 1.75), y = bank(x); k.use(DARK); for (const z of [-3.2, 0, 3.2]) for (const e of [-0.9, 0.9]) k.bar(v3(x + e, y - 0.2, z), v3(x + e, y + 8, z), 0.075, 6); for (const h of [3.1, 6.2]) { for (const z of [-3.2, 0, 3.2]) k.bar(v3(x - 1, y + h, z), v3(x + 1, y + h, z), 0.06, 6); k.use(WOOD2); for (const e of [-0.55, 0, 0.55]) k.beam(v3(x + e, y + h + 0.12, -3.7), v3(x + e, y + h + 0.12, 3.7), 0.5, 0.08); k.use(DARK); for (const e of [-0.9, 0.9]) k.bar(v3(x + e, y + h + 1.05, -3.2), v3(x + e, y + h + 1.05, 3.2), 0.05, 6); } k.ladder(x - sd * 0.95, y, -2.6, 7.2, PI / 2, STEEL); k.crate(x, y + 6.4, 1.9, 0.9, 0.6, 0.8, WOOD, 0.3); k.lamp(x - sd * 0.5, y + 6.9, -1.6, 0.36, WARM, DARK, sd > 0 ? PI / 2 : -PI / 2); k.use(HONEY); for (let c = 0; c < 5; c++) k.block(x + (D() - 0.5) * 0.5, y + 6.9, 1.9 + (D() - 0.5) * 0.5, 0.14, 0.3, 0.16, 0.04, D() * 3); }
    k.pop();
  } return done(k);
}
/** the winding tower over the mouth of the mine: two legs braced back, two wheels, a house for the winch under old snow */
function windingTower(ground: number, seed: number, q: number): Piece {
  const k = new Works(q, dice(seed)), H = 21, g = ground; for (const s of [-1, 1]) { k.use(STONE[1]); for (const [x, z] of [[-2.2, -2.2], [2.2, -2.2], [0, 9.5]]) if (z < 0 || s > 0) k.block(x, g - 2, z, 2, 2.9, 2, 0.14); k.use(WOOD); k.beam(v3(s * 2.2, g + 0.4, -2.2), v3(s * 1.5, g + H, 0), 0.62); k.beam(v3(s * 0.8, g + 0.4, 9.5), v3(s * 1.3, g + H - 0.6, 0.8), 0.52); }
  k.use(WOOD2); for (let i = 1; i < 6; i++) { const t = i / 6, w = 2.2 - 0.7 * t, z = -2.2 + 2.2 * t; k.beam(v3(-w, g + H * t, z), v3(w, g + H * t, z), 0.34); if (i < 5) { const u = (i + 1) / 6; k.beam(v3(-w, g + H * t, z), v3(2.2 - 0.7 * u, g + H * u, -2.2 + 2.2 * u), 0.2); } k.beam(v3(1.9 - 0.4 * t, g + H * t, -2.2 + 2.2 * t), v3(1, g + H * t, 9.5 - 8.7 * t), 0.22); k.beam(v3(-1.9 + 0.4 * t, g + H * t, -2.2 + 2.2 * t), v3(-1, g + H * t, 9.5 - 8.7 * t), 0.22); }
  k.use(DARK); k.block(0, g + H - 0.2, 0.2, 4.6, 0.4, 3.4, 0.06); for (const x of [-0.75, 0.75]) { k.use(RUST); k.at(x, g + H + 2, 0.2, 0, PI / 2, 0); k.turn([[-0.13, 1.62], [-0.13, 1.92], [0, 1.8], [0.13, 1.92], [0.13, 1.62]], 40, 0.02); k.turn([[-0.3, 0.03], [-0.3, 0.3], [0.3, 0.3], [0.3, 0.03]], 14, 0.02); k.pop(); for (let i = 0; i < 7; i++) { const a = (i / 7) * PI * 2; k.beam(v3(x, g + H + 2 + 0.25 * Math.sin(a), 0.2 + 0.25 * Math.cos(a)), v3(x, g + H + 2 + 1.7 * Math.sin(a), 0.2 + 1.7 * Math.cos(a)), 0.1); } k.use(IRON); k.beam(v3(x - 0.45, g + H, 0.2), v3(x - 0.45, g + H + 2.1, 0.2), 0.22); k.beam(v3(x + 0.45, g + H, 0.2), v3(x + 0.45, g + H + 2.1, 0.2), 0.22); k.use(DARK); k.bar(v3(x, g + H + 3.8, 0.6), v3(x * 0.6, g + 3.2, 13), 0.05, 5); k.bar(v3(x, g + H + 2, -1.6), v3(x, g + 0.5, -1.7), 0.05, 5); }
  k.use(COPPER); for (const s of [-1, 1]) { k.at(0, g + H + 5, 0.2 + s * 1.25, s * 0.55, 0, 0); k.box(3.6, 0.14, 3, 0.03, 1); k.pop(); } k.use(SNOW); k.at(0, g + H + 5.3, 1.45, 0.55, 0, 0); k.box(3.5, 0.44, 2.8, 0.2, 1); k.pop(); k.at(0, g + H + 5.3, -1.05, -0.55, 0, 0); k.box(3.5, 0.44, 2.8, 0.2, 1); k.pop(); k.use(WOOD); for (const x of [-1.6, 1.6]) for (const z of [-1.4, 1.8]) k.beam(v3(x, g + H, z), v3(x, g + H + 4.4, z), 0.2);
  k.at(0, 0, 0, 0, 0, 0); masonry(k, 0, g + 0.6, 15.2, 3.4, 2.4, 2.7, STONE, 0.8, 0.1); k.pop(); k.use(SLATE); for (const s of [-1, 1]) { k.at(0, g + 4.1, 15.2 + s * 1.6, s * 0.5, 0, 0); k.box(8, 0.22, 3.9, 0.04, 1); k.pop(); } k.use(SNOW); for (const s of [-1, 1]) { k.at(0, g + 4.45, 15.2 + s * 1.55, s * 0.5, 0, 0); k.box(7.8, 0.6, 3.6, 0.26, 1); k.pop(); } k.use(GAP); k.block(0.4, g + 1.9, 12.42, 1.9, 1.4, 0.2, 0.02); k.use(HONEY); k.block(-1.9, g + 1.4, 12.42, 0.8, 0.9, 0.14, 0.03); k.use(ALARM); k.block(0, g + H + 6, 0.2, 0.3, 0.4, 0.3, 0.07); return done(k);
}

// ---------------------------------------------------------------- the pass above the clouds
/** height of the clouds and of the ground below them, metres over the finish; how far the terrace reaches ahead of and beside the road */
export const CLOUDS = -13; const DEEP = -58, AHEAD = 30, BESIDE = 20;
const endOf = (td: TrackData) => td.main.samples[td.main.samples.length - 1];
/** 0 … 1: how far the land has given way at a place: ahead of the finish and to the left of its last 300 m */
export function abyssAt(td: TrackData, x: number, z: number): number {
  const e = endOf(td), dx = x - e.x, dz = z - e.z, a = dx * e.tx + dz * e.tz, l = dx * e.rx + dz * e.rz, d = Math.hypot(a, l), p = a - AHEAD, q = -l - e.hw - BESIDE, m = p > 0 && q > 0 ? Math.hypot(p, q) : Math.max(p, q); if (m <= 0 || a < -440) return 0;
  return smooth(0, 78, m) * (1 - smooth(30, 210, l - Math.max(0, a) * 0.62)) * smooth(-430, -290, a) * (1 - 0.93 * smooth(780, 1500, d));
}
export function howlerLand(td: TrackData, field: TerrainField): TerrainField {
  if (td.def.id !== 'howler') return field; const e = endOf(td), base = field.heightAt, open = (x: number, z: number, h: number) => { const k = abyssAt(td, x, z); if (k <= 0) return h; const low = e.y + DEEP + 7 * Math.sin(x * 0.011) * Math.cos(z * 0.013); return h <= low ? h : h - (h - low) * k; };
  field.heightAt = (x, z) => { const h = base(x, z), low = open(x, z, h); return low < h ? h + (low - h) * smooth(6, 34, field.edgeDist(x, z)) : h; };
  if (field.farAt) { const far = field.farAt; field.farAt = (...p: Parameters<typeof far>) => { const h = far(...p); return typeof h === 'number' ? open(p[0], p[1], h) as never : h; }; }
  return field;
}
/** The top of the clouds. The mesh carries the slow swell, the shader the billows; `aOver` = metres of air under it: it thins out where land comes up. */
export function cloudSkin(veil = false): THREE.MeshStandardNodeMaterial {
  const m = new THREE.MeshStandardNodeMaterial({ metalness: 0, roughness: 1, transparent: true, depthWrite: false }), mac = macroTexture(), P = positionWorld.xz, drift = vec2(WX, WZ).mul(time.mul(veil ? 7.5 : 2.6)); m.name = veil ? 'Wolkenschleier' : 'Wolkenmeer'; m.envMapIntensity = 1.15;
  const q = P.sub(drift), rise = (p: N): N => { const a = texture(mac, p.mul(1 / 410)).r, b = texture(mac, p.mul(1 / 137).add(a.mul(0.12))).g, c = texture(mac, p.mul(1 / 47).add(0.37)).r; return a.mul(9).add(b.mul(6.5)).add(c.mul(2.4)); }, h = rise(q), over = attribute('aOver', 'float');
  if (veil) { const f = texture(mac, q.mul(1 / 190)).r.mul(0.6).add(texture(mac, q.mul(1 / 53).add(0.2)).g.mul(0.45)); m.colorNode = vec4(0.9, 0.93, 0.97, 1); m.opacityNode = smoothstep(0.52, 0.82, f).mul(0.4).mul(smoothstep(2, 16, over)).mul(smoothstep(30, 140, positionWorld.sub(cameraPosition).length())); return m; }
  m.positionNode = positionLocal.add(vec3(0, rise(positionLocal.xz.sub(drift)).sub(9.5).mul(1.15), 0));
  const E = 3.5, dx = rise(q.add(vec2(E, 0))).sub(h).div(E), dz = rise(q.add(vec2(0, E))).sub(h).div(E), top = smoothstep(4.5, 12.5, h), fine = texture(mac, q.mul(1 / 17)).g;
  m.colorNode = vec4(mix(vec3(0.4, 0.5, 0.66), vec3(0.97, 0.975, 0.985), clamp(top.mul(0.95).add(fine.sub(0.4).mul(0.5)), 0, 1)), 1); m.emissiveNode = mix(vec3(0.02, 0.035, 0.06), vec3(0.15, 0.147, 0.142), top).mul(DAYLIGHT); m.aoNode = top.mul(0.4).add(0.6);
  m.normalNode = normalMap(vec4(vec2(dx, dz.negate()).mul(-1.9).add(0.5), 1, 1)); m.opacityNode = clamp(smoothstep(2.5, 15, over.add(h.sub(9).mul(0.8))).mul(0.985), 0, 1); return m;
}
function cloudGeometry(td: TrackData, heightAt: Input['heightAt'], y: number): THREE.BufferGeometry {
  const e = endOf(td), pos: number[] = [], over: number[] = [], uvs: number[] = [], idx: number[] = [], M = 104, line = (k: number, lo: number, hi: number) => { const t = (k / M) * 2 - 1; return t < 0 ? -Math.abs(lo) * (0.35 * -t + 0.65 * t * t) : hi * (0.35 * t + 0.65 * t * t); }, ok: boolean[] = [];
  for (let i = 0; i <= M; i++) for (let j = 0; j <= M; j++) { const a = line(i, 560, 2300), l = line(j, 2000, 1250) - 90, x = e.x + e.tx * a + e.rx * l, z = e.z + e.tz * a + e.rz * l, o = Math.min(40, e.y + y - heightAt(x, z)) * (1 - smooth(1700, 2250, Math.hypot(a, l))); pos.push(x, e.y + y, z); uvs.push(x / 100, -z / 100); over.push(o); ok.push(o > -4 && abyssAt(td, x, z) > 0.02 || o > 2 && Math.hypot(a, l) > 700); }
  for (let i = 0; i < M; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; if (ok[a] || ok[b] || ok[a + 1] || ok[b + 1]) idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setAttribute('aOver', new THREE.Float32BufferAttribute(over, 1)); g.setIndex(idx); g.computeVertexNormals(); const n = g.attributes.normal as THREE.BufferAttribute; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0); return g;
}
/** Heads of cloud that rise out of the layer: sheets that always face the eye, torn at the outline, round in the light. `aCorner` = −1 … 1, `aSize` = half width and height in metres. */
export function headSkin(): THREE.MeshStandardNodeMaterial {
  const m = new THREE.MeshStandardNodeMaterial({ metalness: 0, roughness: 1, transparent: true, depthWrite: false }), c = attribute('aCorner', 'vec2'), z = attribute('aSize', 'vec2'), sd = attribute('aSeed', 'float'), mac = macroTexture(); m.name = 'Wolkenkopf'; m.envMapIntensity = 1.15;
  const at = positionLocal.add(vec3(WX, 0, WZ).mul(sin(time.mul(0.021).add(sd.mul(6.3))).mul(9))), eye = normalize(cameraPosition.sub(at).mul(vec3(1, 0, 1))), right = vec3(eye.z, 0, eye.x.negate()); m.positionNode = at.add(right.mul(c.x.mul(z.x))).add(vec3(0, 1, 0).mul(c.y.mul(z.y)));
  const p = varying(c), e = varying(eye), r = varying(right), s = varying(sd), run = time.mul(0.0045), big = texture(mac, p.mul(vec2(0.2, 0.13)).add(vec2(s.mul(3.1).add(run), s.mul(1.7)))).r.sub(0.5), mid = texture(mac, p.mul(vec2(0.62, 0.4)).add(vec2(s.mul(5.7).sub(run), s))).g.sub(0.5), fine = texture(mac, p.mul(vec2(1.7, 1.1)).add(s.mul(2.3))).r.sub(0.5);
  const q = vec2(p.x, max(p.y, -0.2).mul(1.05)), d = q.length().add(big.mul(0.85)).add(mid.mul(0.5)).add(fine.mul(0.17)), body = oneMinus(smoothstep(0.42, 0.86, d)), n = vec3(p.x.add(mid.mul(1.5)).add(fine), p.y.mul(0.8).add(0.35).add(big.mul(1.4)).add(fine.mul(1.2)), 0.55);
  m.normalNode = normalize(cameraViewMatrix.mul(vec4(r.mul(n.x).add(vec3(0, 1, 0).mul(n.y)).add(e.mul(n.z)), 0)).xyz); const lift = smoothstep(-0.5, 0.75, p.y.add(big.mul(1.1)).add(mid.mul(0.7)));
  m.colorNode = vec4(mix(vec3(0.44, 0.53, 0.68), vec3(0.97, 0.975, 0.985), lift), 1); m.emissiveNode = mix(vec3(0.02, 0.035, 0.06), vec3(0.15, 0.147, 0.142), lift).mul(DAYLIGHT); m.opacityNode = body.mul(smoothstep(-0.95, -0.3, p.y)).mul(0.96); return m;
}
/** where they rise: a loose row close to the terrace, more and larger ones further out. Far ones first, they are drawn in this order. */
function headGeometry(td: TrackData, heightAt: Input['heightAt'], n: number): THREE.BufferGeometry {
  const e = endOf(td), list: { x: number; z: number; w: number; h: number; d: number; s: number }[] = []; for (let i = 0; i < n * 4 && list.length < n; i++) { const near = i < 26, d = near ? 95 + 120 * h2(i, 71) : 190 + 1250 * h2(i, 72) ** 1.2, az = near ? -1.75 + 2.1 * (i / 25) : -1.7 + 2.15 * h2(i, 73), a = Math.cos(az) * d, l = Math.sin(az) * d - (near ? 40 : 0), x = e.x + e.tx * a + e.rx * l, z = e.z + e.tz * a + e.rz * l; if (e.y + CLOUDS - heightAt(x, z) < 15) continue; const w = near ? 26 + 22 * h2(i, 74) : 44 + 80 * h2(i, 74) + d * 0.03; list.push({ x, z, w, h: w * (0.34 + 0.2 * h2(i, 75)), d: Math.hypot(a, l), s: h2(i, 76) }); }
  list.sort((a, b) => b.d - a.d); const pos: number[] = [], corner: number[] = [], size: number[] = [], seed: number[] = [], nor: number[] = [], idx: number[] = []; list.forEach((c, k) => { for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(c.x, e.y + CLOUDS + c.h * 0.42 - 2, c.z); corner.push(u, v); size.push(c.w, c.h); seed.push(c.s); nor.push(0, 1, 0); } idx.push(k * 4, k * 4 + 1, k * 4 + 2, k * 4, k * 4 + 2, k * 4 + 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aCorner', new THREE.Float32BufferAttribute(corner, 2)); g.setAttribute('aSize', new THREE.Float32BufferAttribute(size, 2)); g.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 1)); g.setIndex(idx); return g;
}
/** crags that stand out of the clouds, and the two ends of the ridge beside the terrace: ahead of the finish, to its right, metres per unit, length and height in units, turn, seed, foot under the finish */
const CRAGS: [number, number, number, number, number, number, number, number][] = [[340, -470, 17, 7, 5.4, 0.5, 61, DEEP], [610, -110, 20, 8, 5.2, -0.4, 67, DEEP], [820, -720, 26, 8, 5.6, 0.9, 73, DEEP], [190, -900, 21, 7, 5.5, 1.3, 79, DEEP], [980, 170, 27, 9, 5.2, -0.2, 83, DEEP], [96, 118, 9.5, 9, 3.4, -0.85, 89, -6], [-60, 104, 8, 7, 2.5, -1.35, 97, -4]];
/** A harp for the wind, as tall as a house: five bent ribs of timber, wires between them, tongues of metal that sing. The village at the pass hears the storm before it comes. */
function windHarp(ground: number, seed: number, q: number): Piece {
  const k = new Works(q, dice(seed)), D = k.dice, g = ground, R = 5, rib = (n: number, t: number) => { const s = n / (R - 1), h = 22 - 9.5 * s; return v3(-8.5 + n * 3.6 + 3.4 * Math.sin(t * PI * 0.5) * (1 - 0.3 * s), g + h * t, 2.6 * Math.sin(t * PI) * (0.5 - s) + 0.0); };
  k.at(0, 0, 0, 0, 0, 0); masonry(k, -1.4, g - 0.5, 0, 9.6, 1.3, 1.9, STONE, 0.8, 0.12); k.pop(); k.use(SNOW); k.block(-1.2, g + 0.76, 0.1, 18.2, 0.34, 3.2, 0.15);
  for (let n = 0; n < R; n++) { k.use(n % 2 ? WOOD2 : WOOD); k.tube(Array.from({ length: 13 }, (_, i) => rib(n, i / 12)), t => 0.42 - 0.24 * t, 9); k.use(COPPER); for (const t of [0.12, 0.45, 0.78]) { const p = rib(n, t), d = rib(n, t + 0.02).sub(p); k.aim(p, d); k.turn([[-0.2, 0.3], [-0.2, 0.47 - 0.24 * t], [0.2, 0.46 - 0.24 * t], [0.2, 0.3]], 16, 0.02); k.pop(); } k.use(SNOW); const e = rib(n, 1); k.block(e.x, e.y - 0.1, e.z, 0.5, 0.34, 0.5, 0.14); }
  for (let n = 0; n < R - 1; n++) for (let i = 0; i < (k.fine ? 11 : 6); i++) { const t = 0.16 + (i / (k.fine ? 11 : 6)) * 0.8, a = rib(n, t), b = rib(n + 1, Math.min(1, t * 1.08)); k.use(STEEL); k.bar(a, b, 0.024, 4); if ((i + n) % 2) { const p = a.clone().lerp(b, 0.3 + 0.4 * D()); k.use(COPPER); k.block(p.x, p.y - 0.66, p.z, 0.2, 0.62, 0.03, 0.01, D() * 2); } }
  k.lamp(-9.4, g + 1.9, 1.7, 0.42, WARM, DARK, 0.4); return done(k);
}
/** the hut at the pass: stone up to the sill, timber above, a roof that touches the snow at the back, light in every window */
function refuge(ground: number, seed: number, q: number): Piece {
  const k = new Works(q, dice(seed)), g = ground; k.at(0, 0, 0, 0, 0, 0); masonry(k, 0, g, 0, 6.2, 1.8, 4.1, STONE, 0.75, 0.12); k.pop(); k.use(WOOD); k.block(0, g + 1.8, 0, 11.8, 2.6, 7.6, 0.12); for (let i = 0; i < 9; i++) { const y = g + 4.4 + i * 0.42, w = 7.4 * (1 - i / 9.2); k.block(0, y, 0, 11.8, 0.42, w, 0.05); }
  k.use(SLATE); for (const s of [-1, 1]) { k.at(0, g + 6.15, s * 2.65, s * 0.86, 0, 0); k.box(13.6, 0.24, 7.6, 0.05, 1); k.pop(); } k.use(SNOW); for (const s of [-1, 1]) { k.at(0.2, g + 6.6, s * 2.6, s * 0.86, 0, 0); k.box(13.2, 0.72, 6.6, 0.32, 1); k.pop(); } for (let i = 0; i < 6; i++) k.block(-5 + i * 2.1, g + 0.2, -5.6 - 0.5 * h2(i, 3), 2.6, 2.3 + h2(i, 4), 2.8, 0.9);
  for (const x of [-3.7, -1.2, 3.9]) { k.use(WOOD2); k.block(x, g + 2.2, 3.82, 1.6, 1.5, 0.2, 0.04); k.use(WARM); k.block(x, g + 2.38, 3.9, 1.12, 1.12, 0.14, 0.03); k.use(WOOD2); k.block(x, g + 2.38, 3.98, 0.1, 1.12, 0.06, 0.01); } k.use(GAP); k.block(1.4, g + 1.5, 3.86, 1.3, 2.5, 0.2, 0.03); k.use(COPPER); k.block(1.4, g + 4.1, 4.1, 2.2, 0.16, 1, 0.03); k.use(STONE[2]); k.block(-4.3, g + 6.4, -1.4, 1.2, 4.2, 1.2, 0.1); k.use(SLATE); k.block(-4.3, g + 10.7, -1.4, 1.5, 0.2, 1.5, 0.04); k.lamp(2.7, g + 3.4, 4.3, 0.36, WARM, DARK, 0); k.bench(-2.4, g + 1.2, 5.2, 0, WOOD2); for (let i = 0; i < 4; i++) k.crate(5.2 + (i % 2) * 0.2, g + 0.8 + i * 0.62, 5 - i * 0.1, 1.1, 0.6, 0.9, i % 2 ? WOOD : PAINTS[2], 0.1 * i); return done(k);
}

// ---------------------------------------------------------------- places and the set
interface Spot { x: number; z: number; yaw: number }
/** hut, harp, tower: beside the finish and beside the mouth of the mine */
export function spotsOf(td: TrackData): { hut: Spot; harp: Spot; tower: Spot | null } {
  const e = endOf(td), at = (a: number, l: number, look: number): Spot => { const x = e.x + e.tx * a + e.rx * l, z = e.z + e.tz * a + e.rz * l; return { x, z, yaw: Math.atan2(e.tx * look + e.rx * -l - e.tx * a, e.tz * look + e.rz * -l - e.tz * a) }; }, M = mineOf(td), s = M[34]; let tower: Spot | null = null;
  if (s) for (const l of [27, -27, 34, -34, 42, -42]) { const p = beside(s, l), clear = Math.min(...td.paths.flatMap(q => q.samples.map(o => Math.hypot(o.x - p.x, o.z - p.z) - o.hw))); if (clear > 11) { tower = { ...p, yaw: Math.atan2(s.tx, s.tz) }; break; } }
  return { hut: at(-34, e.hw + 19, -150), harp: at(4, -(e.hw + 15), -170), tower };
}
export function howlerPlaces(td: TrackData): Place[] {
  if (td.def.id !== 'howler') return []; const { hut, harp, tower } = spotsOf(td), e = endOf(td);
  return [...fangsOf(td).list.map(f => ({ x: f.x, z: f.z, r: f.U * 1.5 })), ...mastsOf(td, () => -1e2).list.map(m => ({ x: m.x, z: m.z, r: 8 })), { ...hut, r: 13 }, { ...harp, r: 12 }, ...(tower ? [{ ...tower, r: 14 }] : []), ...CRAGS.slice(5).map(([a, l]) => ({ x: e.x + e.tx * a + e.rx * l, z: e.z + e.tz * a + e.rz * l, r: 34 }))];
}

export class Heulerschlucht extends CourseSet {
  private readonly cabins: { im: THREE.InstancedMesh; list: { r: Span; t: number; yaw: number; seed: number }[] }[] = [];
  private readonly wind: V[] = []; private readonly line = new THREE.Vector3(); private reachOfLine = 0;
  constructor(o: Input) {
    super(o, 'Heulerschlucht-Sprint'); const { td, heightAt } = o, edgeDist = edgesOf(td), S = td.main.samples, q = this.q, fine = o.geometry >= 2, cell = o.geometry >= 3 ? 0.09 : fine ? 0.13 : 0.2, e = endOf(td);
    const plain = (g: THREE.BufferGeometry, m: THREE.Material, name: string, order = 4) => { const x = new THREE.Mesh(this.keep(g), m); x.name = name; x.renderOrder = order; this.group.add(x); return x; };
    const seated = (g: THREE.BufferGeometry, foot: number) => { const seat = new Float32Array(g.attributes.position.count * 4); for (let i = 0; i < seat.length; i += 4) { seat[i] = foot; seat[i + 3] = 2.6; } g.setAttribute('aSeat', new THREE.BufferAttribute(seat, 4)); return g; };
    // 1. fangs, the snow they lose, and what of it crosses the road
    const { at, list } = fangsOf(td), kinds = Array.from({ length: KINDS }, (_, n) => fangRock(td.def.theme, 311 + n * 29, HIGH, 1.5)), stones = kinds.map((k, n) => rockGeometryOf(carve(k, cell), `Heulzahn ${n}`)), banner = this.keep(bannerSkin()), broom = this.keep(sweepSkin()), yaw = -Math.atan2(WZ, WX);
    at.forEach((i, g) => {
      const mine = list.filter(f => f.group === g), sheet: Sheet = { pos: [], uvs: [], seed: [], idx: [] }, parts = mine.map((f, n) => { const foot = heightAt(f.x, f.z) - 0.6, c = seated(stones[f.kind].clone(), foot); c.applyMatrix4(new THREE.Matrix4().makeRotationY(yaw - f.turn).scale(v3(f.U, f.U, f.U)).setPosition(f.x, foot, f.z)); if (f.U > 3.4) banners(sheet, f, foot, kinds[f.kind].lee, n + g * 11); return c; });
      const rock = mergeGeometries(parts); parts.forEach(p => p.dispose()); if (rock) this.solid(rock, o.carved, this.group, 'Heulzahn'); if (sheet.idx.length) plain(sheetGeometry(sheet), banner, 'Schneefahne'); plain(sweep(S, i), broom, 'Schneefegen', 3); this.wind.push(v3(S[i].x, S[i].y, S[i].z));
    }); stones.forEach(g => g.dispose());
    // 2. ice hanging in the gorges of the two ice falls
    const ice = this.keep(glacierSkin()); td.setPieces.filter(p => p.type === 'icefall').forEach((p, n) => { for (const sd of [-1, 1]) for (let k = 0; k < 9; k++) { const i = p.idx - 108 + k * 25 + Math.round(9 * h2(k, n + sd)); if (Math.abs(i - p.idx) < 9 || !S[i] || S[i].roof > 0 || S[i].gap) continue; const g = tongue(S, i, sd, o.faceOf, 13 + 12 * h2(k, 3 + sd), 4.6 + 4 * h2(k, 5 + n), n * 40 + k + sd, fine); if (g) this.solid(g, ice, this.group, 'Eiszunge'); } });
    // 3. the ropeway: masts, ropes, cabins
    const { list: masts } = mastsOf(td, heightAt), spans: Span[][] = []; masts.forEach((m, n) => {
      const f = new THREE.Group(); f.position.set(m.x, m.ground, m.z); f.rotation.y = m.yaw; this.group.add(f); const c = Math.cos(m.yaw), s = Math.sin(m.yaw), w = v3(WX * c - WZ * s, 0, WX * s + WZ * c); this.put(mast(m.top - m.ground, w, m.end, 900 + n, q), f, 'Seilbahnmast');
      const b = masts[n + 1]; if (!b) return; const arm = (o2: Mast, sd: number) => v3(o2.x + Math.cos(o2.yaw) * sd * ARM, o2.top - 0.18, o2.z - Math.sin(o2.yaw) * sd * ARM), long = Math.hypot(b.x - m.x, b.z - m.z), pair = [-1, 1].map(sd => ({ a: arm(m, sd), b: arm(b, sd), sag: Math.min(7, long * 0.026) })); spans.push(pair); const home = pair[0].a.clone().lerp(pair[1].b, 0.5), g = new THREE.Group(); g.position.copy(home); this.group.add(g); this.put(ropes(pair, home, 950 + n * 7, q), g, 'Tragseil');
    });
    for (let kind = 0; kind < 3; kind++) {
      const mine = spans.flatMap((p, n) => p.flatMap((r, s) => [0.27, 0.74].map((t, j) => ({ r, t: t + 0.1 * (h2(n, j + s * 3) - 0.5), yaw: Math.atan2(r.b.x - r.a.x, r.b.z - r.a.z), seed: h2(n * 5 + j, s) * 40, pick: Math.floor(h2(n * 7 + j * 3 + s, 21) * 4) })))).filter(c => c.pick === kind); if (!mine.length) continue;
      const g = this.keep(cabin(kind, 700 + kind, q).solid), im = new THREE.InstancedMesh(g, o.skins.solid, mine.length); im.name = 'Seilbahnkabine'; im.castShadow = im.receiveShadow = true; im.frustumCulled = false; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.keep(im); this.group.add(im); this.cabins.push({ im, list: mine });
    }
    if (masts.length) { for (const m of masts) this.line.add(v3(m.x, m.top, m.z)); this.line.divideScalar(masts.length); for (const m of masts) this.reachOfLine = Math.max(this.reachOfLine, Math.hypot(m.x - this.line.x, m.z - this.line.z)); } this.swing(0);
    // 4. the mine
    const M = mineOf(td), run = shaftOf(td); if (run) {
      const [a, b] = run, CH = 56; for (let i = a + 5, n = 0; i < b - 6; i += CH, n++) { const to = Math.min(b - 4, i + CH), f = this.frame(M[(i + to) >> 1]); f.updateMatrixWorld(true); this.put(timbering(M, run, i, to, f.matrixWorld, 1000 + n, q), f, 'Verzimmerung'); }
      const skin = this.keep(honeyCrystal()), shine = this.keep(honeyLight()); DRUSES.forEach(([t, sd, ang, size], n) => {
        const i = Math.round(a + (b - a) * t), long = ang > 1 ? 2.3 : ang > 0.2 ? 2.35 * size : 2 * size, spread = (ang < 0.2 ? 1.9 : ang > 1 ? 3.1 : 3.4) * size, seat = seatOf(M, i, sd, ang, spread * 1.6, o.swell);
        const g = druse(seat, Math.round((fine ? 170 : 58) * (ang < 0.2 ? 0.6 : 1)), long, spread, ang > 1 ? 0.75 : 0.95, 1200 + n); this.solid(g, skin, this.group, 'Honigkristall').position.copy(seat.root); for (const b0 of this.put(druseBed(seat, sd, spread, 1240 + n, q), this.group, 'Drusenbett')) b0.position.copy(seat.root); for (const floor of ang < 1 ? [false, true] : [false]) plain(glowPatch(M, i, sd, ang, (ang < 0.2 ? 13 : 20) * (0.75 + 0.3 * size), h2(n, 9), o, floor), shine, floor ? 'Pistenlicht' : 'Kristallschein', 5);
      });
    }
    // 5. the pass: clouds below the road, crags in them, hut and harp at its edge, poles with lamps
    const sea = this.keep(cloudSkin()), veil = this.keep(cloudSkin(true)), deck = plain(cloudGeometry(td, heightAt, CLOUDS), sea, 'Wolkenmeer', 1); deck.receiveShadow = true; plain(headGeometry(td, heightAt, fine ? 84 : 40), this.keep(headSkin()), 'Wolkenkopf', 3).frustumCulled = false; if (fine) plain(cloudGeometry(td, heightAt, CLOUDS + 7), veil, 'Wolkenschleier', 2);
    CRAGS.forEach(([a, l, U, long, high, turn, seed, foot]) => { const x = e.x + e.tx * a + e.rx * l, z = e.z + e.tz * a + e.rz * l; if (edgeDist(x, z) < U * long * 0.3 + 4) return; const y = foot > -20 ? Math.min(heightAt(x, z), e.y + 4) + foot * 0.4 : e.y + foot, g = seated(rockGeometryOf(carve(ridgeWall(td.def.theme, seed, long, high, 1.6, 0.42), cell * 1.35), 'Passfels'), y + 1), m = this.solid(g, o.carved, this.group, 'Passfels'); g.scale(U, U, U); m.position.set(x, y, z); m.rotation.y = turn + Math.atan2(e.tx, e.tz); });
    const { hut, harp, tower } = spotsOf(td), place = (s: Spot, make: (g: number) => Piece, name: string) => { const f = new THREE.Group(), y = heightAt(s.x, s.z); f.position.set(s.x, y, s.z); f.rotation.y = s.yaw; this.group.add(f); this.put(make(0), f, name); }; place(hut, g => refuge(g, 1301, q), 'Schutzhütte'); place(harp, g => windHarp(g, 1303, q), 'Windharfe'); if (tower) place(tower, g => windingTower(g, 1307, q), 'Förderturm');
    { const k = new Works(q, dice(1311)), home = v3(e.x, e.y, e.z), row: V[] = []; for (let n = 0; n < 24; n++) { const along = n < 7, a = along ? AHEAD - 9 : AHEAD - 9 - (n - 6) * 15, l = along ? e.hw + 14 - n * ((2 * e.hw + 26) / 6.5) : -(e.hw + BESIDE - 8), x = e.x + e.tx * a + e.rx * l, z = e.z + e.tz * a + e.rz * l; if (edgeDist(x, z) < 5) { row.push(v3(NaN)); continue; } const p = v3(x, heightAt(x, z), z).sub(home); row.push(p); k.use(WOOD2); k.bar(p.clone().add(v3(0, -0.7, 0)), p.clone().add(v3(0.1, 3.3, 0.06)), 0.13, 7); k.use(COPPER); k.block(p.x + 0.1, p.y + 3.24, p.z + 0.06, 0.4, 0.16, 0.4, 0.04); k.use(n % 2 ? PAINTS[0] : WARM); k.block(p.x + 0.1, p.y + (n % 2 ? 2.5 : 2.86), p.z + 0.06, 0.32, n % 2 ? 0.7 : 0.36, 0.32, 0.06); k.use(SNOW); k.block(p.x + 0.1, p.y + 3.4, p.z + 0.06, 0.42, 0.2, 0.42, 0.09); }
      k.use(DARK); row.forEach((p, n) => { const r = row[n + 1]; if (r && Number.isFinite(p.x + r.x) && p.distanceTo(r) < 24) for (const h of [1.3, 2.3]) k.cable(p.clone().add(v3(0.05, h, 0.03)), r.clone().add(v3(0.05, h, 0.03)), 0.5, 0.035, 8); }); const f = new THREE.Group(); f.position.copy(home); this.group.add(f); this.put(done(k), f, 'Randstangen'); }
  }
  /** cabins hang from their ropes and swing, each in its own time */
  private swing(t: number) { const m = new THREE.Matrix4(), p = v3(), a = new THREE.Quaternion(), b = new THREE.Quaternion(), one = v3(1, 1, 1), Y = v3(0, 1, 0), Z = v3(0, 0, 1); for (const { im, list } of this.cabins) { list.forEach((c, i) => { onSpan(c.r, c.t, p); p.y -= 0.1; m.compose(p, a.setFromAxisAngle(Y, c.yaw).multiply(b.setFromAxisAngle(Z, 0.05 + 0.055 * Math.sin(t * 0.83 + c.seed) + 0.03 * Math.sin(t * 0.31 + c.seed * 2))), one); im.setMatrixAt(i, m); }); im.instanceMatrix.needsUpdate = true; } }
  /** the wind in the fangs at a place, 0 … 1 */
  howl(p: { x: number; z: number }) { return howlAt(this.wind, p); }
  update(t: number, eye?: THREE.Vector3, pods?: { pos: THREE.Vector3; dead: number }[]) { super.update(t, eye, pods); if (!eye || Math.hypot(eye.x - this.line.x, eye.z - this.line.z) < this.reachOfLine + 700) this.swing(t); }
}
