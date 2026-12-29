// ===== Frostspalt-Ring: what stands only on this course (plan step 2LA) =====
// Ahead of the grid a cloister climbs a spur of slate in five terraces, ropes with metal plates run from its tower into the forecourt. The three
// road tunnels are avalanche galleries: posts of stone and timber, on one side the light and the snow of the slope look in, rakes hold the snow
// above. In the cave thin ice lets daylight through, gear that nobody came back for stands frozen at the walls, melt water runs along them.
// The side gorge is a crevasse with bridges of ice from rim to rim and blue light deep in its walls.
// Everything here is looks only. It keeps off the road, the shapes the physics knows stay as they are.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { dice } from '../buildings';
import { stuff } from '../buildings/kit';
import { DARK, GAP, IRON, RUBBER, STEEL, WARM, Works } from '../buildings/parts';
import { done, masonry, type Piece } from '../buildings/pieces';
import { DAYLIGHT, glacierSkin } from '../render/glacier';
import { carve, ridgeWall } from '../rockField';
import { rockGeometryOf } from '../rockKit';
import { macroTexture, waterDetailTexture } from '../textures';
import { tunnelArc, TUNNEL_SHOULDER, type Sample, type TrackData } from '../trackBuilder';
import { AndoWorks } from './ando';
import { beside, CourseSet, h2, PI, reach, RUST, v3, type FaceOf, type Input, type Place } from './shared';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { abs, attribute, cameraPosition, clamp, cos, cross, dot, faceDirection, float, max, mix, normalLocal, normalMap, normalView, normalWorldGeometry, normalize, oneMinus, positionLocal, positionViewDirection, positionWorld, pow, sin, smoothstep, texture, time, transformNormalToView, uv, vec2, vec3, vec4, vertexColor } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
type V = THREE.Vector3;

const STONE = [stuff(0x5d6067, 0.86, 2), stuff(0x6b6e75, 0.86, 2), stuff(0x52555c, 0.86, 2)], SLATE = stuff(0x3b3d43, 0.72, 2), WOOD = stuff(0x5a3d2b, 0.84, 2), WOOD2 = stuff(0x6d4c36, 0.84, 2), COPPER = stuff(0x9a6b46, 0.4, 1), LIME = stuff(0xb8b2a6, 0.92, 6), SNOW = stuff(0xe9eef4, 0.84, 2), TARP = stuff(0x6e6a4e, 0.9, 3), OCHRE = stuff(0xa5742f, 0.62, 0), GREEN = stuff(0x4d6b62, 0.6, 0);

// ---------------------------------------------------------------- places
const GRID = 30, /** the cloister is built in metres and put up this much larger: from the grid it has to carry over 400 m of haze */ BIG = 1.4;
/** the cloister: ahead of the grid, off to one side, further from every road than it is wide */
export function cloisterSite(td: TrackData): { x: number; z: number; yaw: number; far: number } | null {
  if (td.def.id !== 'frost') return null; const s = td.main.samples[GRID], all = td.paths.flatMap(p => p.samples.filter((_, i) => i % 4 === 0)); let best: { x: number; z: number; yaw: number; far: number } | null = null;
  for (let a = 220; a <= 620; a += 15) for (const sd of [-1, 1]) for (let l = 75; l <= 330; l += 15) {
    const far = Math.hypot(a, l); if (Math.atan2(l, a) > 0.47 || (best && far >= best.far)) continue; const p = beside(s, sd * l, a); let edge = 1e9; for (const o of all) { edge = Math.min(edge, Math.hypot(o.x - p.x, o.z - p.z) - o.hw); if (edge < 92) break; }
    if (edge >= 92) best = { ...p, yaw: Math.atan2(s.x - p.x, s.z - p.z), far };
  }
  return best;
}
/** stretches of the main road under a built roof (first and last sample) */
export function galleriesOf(td: TrackData): [number, number][] { const S = td.main.samples, out: [number, number][] = []; let a = -1; for (let i = 0; i <= S.length; i++) { const on = i < S.length && S[i].roof > 0 && S[i].tun === 1; if (on && a < 0) a = i; if (!on && a >= 0) { if (i - a > 40) out.push([a, i - 1]); a = -1; } } return out; }
/** the cave of the main road */
export function caveOf(td: TrackData): [number, number] | null { const S = td.main.samples, a = S.findIndex(s => s.roof > 0 && s.tun === 3); if (a < 0) return null; let b = a; while (b + 1 < S.length && S[b + 1].roof > 0 && S[b + 1].tun === 3) b++; return [a, b]; }
export const GEAR = [0.13, 0.36, 0.6, 0.84];
/** samples of the crevasse that carry a bridge of ice */
export function bridgesOf(td: TrackData): { s: Sample; i: number }[] {
  if (td.def.id !== 'frost') return []; const p = td.paths.find(q => q.alt === 'gorge'); if (!p) return []; const S = p.samples, out: { s: Sample; i: number }[] = [];
  for (let i = 90; i < S.length - 90; i++) { const s = S[i]; if (Math.min(s.hL, s.hR) < 20.5 || (out.length && i - out[out.length - 1].i < 46 + 24 * h2(out.length, 5))) continue; out.push({ s, i }); } return out;
}
/** how thick a bridge is and how high it hangs: a little under the lower rim, its lowest icicle no less than 15 m over the road */
export function bridgeOf(s: Sample, i: number) { const rim = Math.min(s.hL, s.hR), thick = Math.max(1.6, Math.min(3 + 1.8 * h2(i, 4), rim + 0.6 - 17.6)); return { thick, y: Math.max(rim - 2.6, 17.6 + thick) }; }
export function frostPlaces(td: TrackData): Place[] { const c = cloisterSite(td); return c ? [{ x: c.x, z: c.z, r: 60 * BIG }] : []; }

// ---------------------------------------------------------------- the cloister
interface Step { y: number; h: number; w: number; z: number; d: number }
const STEPS: Step[] = [{ y: 0, h: 9, w: 70, z: 24, d: 17 }, { y: 9, h: 9.6, w: 58, z: 14, d: 15 }, { y: 18.6, h: 9, w: 47, z: 4.4, d: 14 }, { y: 27.6, h: 9.6, w: 35, z: -4.8, d: 13 }, { y: 37.2, h: 8.2, w: 24, z: -13, d: 12 }];
interface Rope { a: V; b: V; sag: number; n: number }

function eaves(k: Works, x: number, y: number, z: number, w: number, d: number, load = 0.8) {
  k.use(WOOD); const n = k.fine ? Math.round(w / 1.1) : 3; for (let i = 0; i <= n; i++) k.block(x - w / 2 + (i * w) / n, y - 0.34, z, 0.2, 0.32, d + 2.6, 0.03);
  k.use(SLATE); k.block(x, y, z, w + 3.1, 0.34, d + 3.1, 0.1); k.use(COPPER); for (const a of [-1, 1]) for (const b of [-1, 1]) k.block(x + a * (w / 2 + 1.5), y - 0.12, z + b * (d / 2 + 1.5), 0.4, 0.58, 0.4, 0.06);
  k.use(SNOW); k.block(x + 0.12, y + 0.3, z - 0.1, w + 2.7, load, d + 2.7, Math.min(0.44, load * 0.48));
}
/** a hall of lime over stone: windows with a deep wooden frame, some lit, a roof that carries the winter */
function hall(k: Works, x: number, y: number, z: number, w: number, d: number, h: number, floors: number) {
  let Y = y, W = w, D = d; for (let f = 0; f < floors; f++) {
    k.use(STONE[2]); k.block(x, Y, z, W + 0.5, 1.1, D + 0.5, 0.12); k.use(LIME); k.block(x, Y + 0.9, z, W, h - 0.9, D, 0.28);
    const n = Math.max(2, Math.round(W / 3.1)); for (let i = 0; i < n; i++) { const e = x - W / 2 + ((i + 0.5) * W) / n; k.use(WOOD); k.block(e, Y + h * 0.36, z + D / 2, 1.35, 2.5, 0.34, 0.05); k.block(e, Y + h * 0.36 + 2.5, z + D / 2 + 0.1, 2, 0.3, 0.56, 0.04); k.use(k.dice() < 0.72 ? WARM : GAP); k.block(e, Y + h * 0.36 + 0.25, z + D / 2 + 0.05, 0.86, 1.9, 0.3, 0.02); if (k.fine) { k.use(WOOD2); k.block(e, Y + h * 0.36 + 0.2, z + D / 2 + 0.16, 0.1, 2, 0.14, 0.01); } }
    k.use(COPPER); for (const s of [-1, 1]) k.block(x + s * (W / 2 - 0.5), Y + h * 0.3, z + D / 2 + 0.03, 0.18, h * 0.55, 0.12, 0.02); Y += h; eaves(k, x, Y, z, W, D, 0.72 + 0.4 * k.dice()); Y += 1.1; W *= 0.62; D *= 0.74; h *= 0.8;
  } return Y;
}
/** +z looks at the grid. `land` = height of the ground in this frame. */
function cloister(land: (x: number, z: number) => number, free: (x: number, z: number) => boolean, seed: number, q: number): { piece: Piece; ropes: Rope[]; wheel: V; tower: V } {
  const k = new Works(q, dice(seed)), D = k.dice, ropes: Rope[] = [], low = Math.min(...[-1, 0, 1].flatMap(a => [-1, 0, 1].map(b => land(a * 36, b * 26)))) - 2.5;
  STEPS.forEach((t, n) => {
    const y0 = n ? t.y - 1 : low, top = t.y + t.h; k.at(0, 0, 0, 0, 0, 0, 2); masonry(k, 0, y0 / 2, (t.z - t.d / 2) / 2, t.w / 2, (top - y0) / 2, t.d / 2, STONE, 0.95, 0.13); k.pop();
    // coping, parapet with gaps, old snow behind it
    k.use(SLATE); k.block(0, top, t.z - 0.4, t.w + 0.9, 0.34, 1.7, 0.1); k.use(STONE[1]); for (let x = -t.w / 2 + 1.6; x < t.w / 2 - 1; x += 3.4) k.block(x, top + 0.3, t.z - 0.3, 2.5, 0.95, 0.7, 0.12);
    k.use(SNOW); k.block(0, top + 0.02, t.z - 3.1, t.w - 1.4, 0.62, 4.4, 0.29); for (let i = 0; i < 5; i++) { const x = (D() - 0.5) * t.w * 0.86; k.block(x, top + 1.2, t.z - 0.32, 2.7, 0.34, 0.95, 0.16); }
    // buttresses, heating pipes with their risers
    k.use(STONE[2]); for (const s of [-1, 1]) for (const e of [0.17, 0.44]) k.block(s * t.w * e, y0, t.z + 0.5, 2.3, (top - y0) * (0.72 + 0.2 * D()), 1.7, 0.16);
    k.line([v3(-t.w * 0.42, top - 2.1, t.z + 0.65), v3(t.w * 0.36, top - 2.1, t.z + 0.65), v3(t.w * 0.36, top + 1.8, t.z + 0.65), v3(t.w * 0.36, top + 1.8, t.z - 2.4)], 0.3, COPPER, 1, 5); if (n % 2 === 0) k.line([v3(-t.w * 0.36, top - 3.1, t.z + 0.5), v3(t.w * 0.2, top - 3.1, t.z + 0.5)], 0.2, RUST, 0.8, 5);
  });
  // halls on the terraces, never two alike
  const on = (n: number) => STEPS[n].y + STEPS[n].h, back = (n: number, d: number) => (STEPS[n + 1] ? STEPS[n + 1].z : STEPS[n].z - 9) + d / 2 + 0.4;
  hall(k, -22, on(0), back(0, 5.4), 19, 5.4, 5.6, 1); hall(k, 13, on(0), back(0, 5), 27, 5, 6.1, 1); hall(k, -12, on(1), back(1, 5.2), 25, 5.2, 5.8, 2); hall(k, 17, on(1), back(1, 4.6), 13, 4.6, 5.2, 1); hall(k, 9, on(2), back(2, 5), 23, 5, 5.7, 1); hall(k, -14, on(2), back(2, 4.8), 11, 4.8, 6.6, 2); hall(k, -5, on(3), back(3, 4.6), 19, 4.6, 5.8, 1); hall(k, -5, on(4), back(4, 5.6), 11, 5.6, 5.4, 2);
  // flights of steps from terrace to terrace
  STEPS.forEach((t, n) => { const x = n % 2 ? t.w * 0.1 : -t.w * 0.3, m = Math.round((t.h + (n ? 0 : Math.max(0, -land(x, t.z + 2)))) / 0.36); k.stairs(x, n ? t.y : Math.min(0, land(x, t.z + 2)), t.z + 1.5, n % 2 ? -PI / 2 : PI / 2, 2.1, m, 0.36, 0.44, STONE[1]); });
  // the hoist: a beam swung out over three terraces, its basket half way
  const hx = -19, hy = on(2); k.use(WOOD); k.beam(v3(hx, hy, STEPS[2].z - 1.4), v3(hx, hy + 6.6, STEPS[2].z - 1.4), 0.6, 0.6); k.beam(v3(hx, hy + 6.2, STEPS[2].z - 4), v3(hx, hy + 7.2, STEPS[2].z + 8.6), 0.5, 0.5); k.beam(v3(hx, hy + 2.4, STEPS[2].z - 1.4), v3(hx, hy + 6.6, STEPS[2].z + 4), 0.32, 0.32);
  k.use(DARK); k.at(hx, hy + 7.1, STEPS[2].z + 8.4, 0, PI / 2, 0); k.turn([[-0.16, 0.1], [-0.16, 0.72], [0, 0.56], [0.16, 0.72], [0.16, 0.1]], 20, 0.02); k.pop(); k.use(RUBBER); k.bar(v3(hx - 0.1, hy + 7, STEPS[2].z + 9), v3(hx - 0.1, 14.6, STEPS[2].z + 9), 0.05, 6); k.bar(v3(hx, hy + 7.2, STEPS[2].z + 7.8), v3(hx, 9.6, STEPS[2].z + 5.6), 0.05, 6); k.use(WOOD2); k.block(hx, 11.6, STEPS[2].z + 9, 2.4, 1.3, 1.8, 0.08); k.use(TARP); k.block(hx, 12.7, STEPS[2].z + 9, 2, 0.9, 1.5, 0.3);
  // the tower, off the middle: storeys that shrink, a wheel of plates on its shoulder
  let y = on(4), W = 10.4; const tx = 7.4, tz = STEPS[4].z - 6.6; for (let i = 0; i < 4; i++) { const h = 7 - i * 0.7; k.at(0, 0, 0, 0, 0, 0, 2); masonry(k, tx / 2, y / 2, tz / 2, W / 2, h / 2, W / 2, STONE, 0.95, 0.1); k.pop(); for (const e of [-0.27, 0, 0.27]) { k.use(SLATE); k.block(tx + e * W, y + h * 0.34, tz + W / 2 + 0.05, 1, 2.9, 0.4, 0.04); k.use(D() < 0.8 ? WARM : GAP); k.block(tx + e * W, y + h * 0.34 + 0.2, tz + W / 2 + 0.18, 0.42, 2.5, 0.2, 0.02); } y += h; eaves(k, tx, y, tz, W, W, 0.6); y += 0.95; W *= 0.83; }
  k.use(COPPER); k.up(tx, y, tz); k.turn([[0, 0.02], [0, 1.6], [0.5, 1.6], [0.9, 0.7], [2.4, 0.55], [3, 1.15], [3.7, 1.15], [4.3, 0.34], [8.6, 0.04]], 24, 0.08); k.pop();
  const wheel = v3(tx, on(4) + 10.4, tz + 7.6), ring = (r: number) => Array.from({ length: 33 }, (_, i) => v3(wheel.x + r * Math.cos((i / 32) * 2 * PI), wheel.y + r * Math.sin((i / 32) * 2 * PI), wheel.z)); k.use(COPPER); k.tube(ring(4.6), 0.24, 9); k.tube(ring(2.9), 0.13, 7); k.use(IRON); for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI; k.bar(wheel, v3(wheel.x + 4.6 * Math.cos(a), wheel.y + 4.6 * Math.sin(a), wheel.z), 0.09, 6); } k.bar(v3(wheel.x, wheel.y, tz + 4), v3(wheel.x, wheel.y, wheel.z + 0.4), 0.34, 10);
  // masts in the forecourt and the ropes between them, the tower and the corners of the terraces
  const top = v3(tx, y + 3.4, tz), masts = ([[-47, 50], [-24, 66], [10, 70], [40, 54]] as const).filter(([x, z]) => free(x, z)).map(([x, z]) => { const g = land(x, z); k.use(STONE[0]); k.block(x, g - 1.2, z, 2.4, 2.6, 2.4, 0.2); k.use(WOOD); k.bar(v3(x, g + 1, z), v3(x, g + 14, z), 0.32, 9); k.use(COPPER); k.block(x, g + 13.7, z, 0.9, 0.7, 0.9, 0.12); return v3(x, g + 14, z); });
  for (const m of masts) ropes.push({ a: top, b: m, sag: 9, n: 46 }); for (let i = 1; i < masts.length; i++) ropes.push({ a: masts[i - 1], b: masts[i], sag: 2.6, n: 15 }); for (const [n, s] of [[1, -1], [2, 1], [0, 1], [3, -1]] as const) ropes.push({ a: top, b: v3(s * STEPS[n].w * 0.49, on(n) + 1.4, STEPS[n].z - 0.5), sag: 3.4, n: 24 });
  k.use(RUBBER); for (const r of ropes) k.cable(r.a, r.b, r.sag, 0.07, 26); return { piece: done(k), ropes, wheel, tower: top };
}

// ---------------------------------------------------------------- plates that ring in the wind
interface Plate { x: number; y: number; z: number; /** which way the rope runs */ yaw: number; size: number }
const onRope = (r: Rope, t: number) => v3(r.a.x + (r.b.x - r.a.x) * t, r.a.y + (r.b.y - r.a.y) * t - r.sag * 4 * t * (1 - t), r.a.z + (r.b.z - r.a.z) * t);
export function plateGeometry(list: Plate[], seed: number): THREE.BufferGeometry {
  const pos: number[] = [], nor: number[] = [], uvs: number[] = [], col: number[] = [], hang: number[] = [], line: number[] = [], idx: number[] = [], tones = [[0.62, 0.36, 0.2], [0.7, 0.52, 0.26], [0.3, 0.42, 0.37], [0.55, 0.55, 0.56]], P = [[-0.5, 0], [0.5, 0], [0.5, -1.02], [0, -1.4], [-0.5, -1.02]];
  list.forEach((p, n) => { const c = Math.cos(p.yaw), s = Math.sin(p.yaw), k = pos.length / 3, t = tones[Math.floor(h2(n, seed) * 3.99)], b = 0.8 + 0.3 * h2(n, seed + 1); for (const [u, v] of P) { pos.push(p.x + c * u * p.size, p.y + (v - 0.18) * p.size, p.z + s * u * p.size); nor.push(-s, 0, c); uvs.push(u, v); col.push(t[0] * b, t[1] * b, t[2] * b); hang.push(p.x, p.y, p.z, h2(n, seed + 2) * 6.28); line.push(c, s); } idx.push(k, k + 1, k + 2, k, k + 2, k + 3, k, k + 3, k + 4); });
  const g = new THREE.BufferGeometry(), put = (name: string, a: number[], size: number) => g.setAttribute(name, new THREE.Float32BufferAttribute(a, size)); put('position', pos, 3); put('normal', nor, 3); put('uv', uvs, 2); put('color', col, 3); put('aHang', hang, 4); put('aLine', line, 2); g.setIndex(idx); return g;
}
export function plateSkin(): THREE.MeshStandardNodeMaterial {
  const m = new THREE.MeshStandardNodeMaterial({ metalness: 0.94, roughness: 0.3, side: THREE.DoubleSide }), h = attribute('aHang', 'vec4'), l = attribute('aLine', 'vec2'), u = vec3(l.x, 0, l.y), t = time.mul(1.9).add(h.w), gust = sin(time.mul(0.31).add(h.x.mul(0.02))).mul(0.4).add(0.75); m.name = 'Klangplatten';
  const a = sin(t).mul(0.34).add(sin(t.mul(1.73).add(h.w.mul(2.1))).mul(0.2)).mul(gust), c = cos(a), s = sin(a), turn = (v: N): N => v.mul(c).add(cross(u, v).mul(s)).add(u.mul(dot(u, v)).mul(oneMinus(c)));
  m.positionNode = h.xyz.add(turn(positionLocal.sub(h.xyz))); m.normalNode = normalize(transformNormalToView(turn(normalLocal))).mul(faceDirection); m.colorNode = vec4(vertexColor().rgb, 1); return m;
}

// ---------------------------------------------------------------- galleries
/** What one sees through the openings of a gallery: a slope of snow a few metres outside, haze and sky above it. Drawn along the look, so it
 *  shifts behind the posts as a pod passes. `aBase` = height of the road. */
export function slopeWindow(): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }), p = positionWorld, rd = normalize(p.sub(cameraPosition)), n = normalize(normalWorldGeometry), out = abs(dot(rd, n)), base = attribute('aBase', 'float'), mac = macroTexture(); m.name = 'Hangfenster';
  const at = (d: number): N => p.add(rd.mul(float(d).div(max(out, 0.14)))), near = at(5), far = at(26), hump = texture(mac, near.xz.mul(1 / 37)).r.mul(3.4).add(texture(mac, near.xz.mul(1 / 9)).g.mul(0.8)), ridge = texture(mac, far.xz.mul(1 / 83)).r.mul(9);
  const inNear = smoothstep(-0.12, 0.12, base.add(1.7).add(hump).sub(near.y)), inFar = smoothstep(-0.4, 0.4, base.add(4.4).add(ridge).sub(far.y)), grain = texture(mac, near.xz.mul(1 / 3.1)).g.sub(0.5);
  const sky = mix(vec3(0.62, 0.7, 0.79), vec3(0.4, 0.52, 0.68), smoothstep(-0.05, 0.4, rd.y)), slope = mix(vec3(0.5, 0.6, 0.73), vec3(0.76, 0.82, 0.88), smoothstep(0.1, 0.9, ridge.div(9))), snow = mix(vec3(0.46, 0.57, 0.72), vec3(0.88, 0.92, 0.96), smoothstep(1.2, 4.4, hump).mul(0.8).add(grain.mul(0.5)).add(0.1));
  // flakes blown past
  const f = vec2(p.x.add(p.z).mul(0.7), p.y.mul(0.8)).add(vec2(time.mul(3.1), time.mul(0.9))), fl = smoothstep(0.8, 0.86, texture(mac, f.mul(0.31)).b.mul(0.55).add(texture(mac, f.mul(0.83).add(0.4)).b.mul(0.5)));
  m.colorNode = vec4(mix(mix(mix(sky, slope, inFar.mul(0.72)), snow, inNear), vec3(0.95, 0.97, 1), fl.mul(0.55)).mul(DAYLIGHT).mul(1.12), 1); return m;
}
const BAY = 8;
/** The lamps on the posts and the day in the openings, worked out per corner: a tunnel has no light of its own, stone in it was black.
 *  `lamps` in the frame of the geometry, `open` = the side the day comes from (+1 = -x). */
function glowOf(g: THREE.BufferGeometry, lamps: V[], open: number) {
  const p = g.attributes.position as THREE.BufferAttribute, n = g.attributes.normal as THREE.BufferAttribute, out = new Float32Array(p.count * 2), z = lamps.map(l => l.z), lo = Math.min(...z), step = Math.max(1, (Math.max(...z) - lo) / Math.max(1, lamps.length / 2 - 1)); const rows = new Map<number, V[]>(); for (const l of lamps) { const k = Math.round((l.z - lo) / step); (rows.get(k) ?? rows.set(k, []).get(k)!).push(l); }
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), w = p.getZ(i), k = Math.round((w - lo) / step); let a = 0; for (let j = k - 1; j <= k + 1; j++) for (const l of rows.get(j) ?? []) { const dx = l.x - x, dy = l.y - y, dz = l.z - w, d = Math.hypot(dx, dy, dz) || 1, c = (n.getX(i) * dx + n.getY(i) * dy + n.getZ(i) * dz) / d; a += Math.max(0, c * 0.75 + 0.25) / (1 + (d * d) / 11); } out[i * 2] = Math.min(1.4, a); out[i * 2 + 1] = Math.max(0, -open * n.getX(i) * 0.8 + 0.2) * (y < 13 ? 1 : 0.45) * (Math.sign(-x) === open ? 0.55 : 0.8); }
  g.setAttribute('aGlow', new THREE.BufferAttribute(out, 2));
}
/** the skin of the buildings with that light on it */
export function gallerySkin(base: THREE.Material): THREE.Material { const m = base.clone() as N, g = attribute('aGlow', 'vec2'); m.name = 'Galerie'; if (!m.emissiveNode) return m; m.emissiveNode = m.emissiveNode.add(m.colorNode.rgb.mul(vec3(1, 0.64, 0.34).mul(g.x).mul(1.5).add(vec3(0.6, 0.76, 0.98).mul(g.y).mul(DAYLIGHT).mul(0.62)))); return m; }
/** the wall of the vault: metres from the middle of the road at a height over it */
export function vaultAt(s: Sample, y: number) { const W = s.hw + TUNNEL_SHOULDER + (s.caveW ?? 0), H = s.roof; for (let a = 0; a <= PI / 2; a += 0.01) { const [x, h] = tunnelArc(a); if (h * H >= y) return x * W; } return 0; }
/** local frame of a sample (+z along the road, +x to its left) seen from another frame */
const into = (home: THREE.Matrix4, s: Sample) => home.clone().invert().multiply(new THREE.Matrix4().makeRotationY(Math.atan2(s.tx, s.tz)).setPosition(s.x, s.y + s.ramp, s.z));
function gallery(S: Sample[], [a, b]: [number, number], open: number, home: THREE.Matrix4, seed: number, q: number): Piece {
  const k = new Works(q, dice(seed)), D = k.dice, first = a + 5, lamps: V[] = [];
  for (let i = first, n = 0; i <= b - 4; i += BAY, n++) {
    const s = S[i], Wd = s.hw + TUNNEL_SHOULDER, H = s.roof, next = i + BAY <= b - 4 ? S[i + BAY] : null; k.push(into(home, s)); const bank = (x: number) => x * s.bank;
    // a rib of timber over the road, on posts of stone
    const pts: V[] = []; for (let t = 0; t <= 26; t++) { const [x, y] = tunnelArc((PI * t) / 26); if (y * H < 9.4) continue; pts.push(v3(x * (Wd - 0.75), y * (H - 0.8) + bank(x * Wd), 0)); } k.use(n % 2 ? WOOD : WOOD2); if (n % 2) k.tube(pts, 0.46, 8); /* (2LX: every other one is an arch of stone, ando.ts) */ if (k.fine && n % 2) { k.use(COPPER); for (const e of [0.12, 0.3, 0.5, 0.7, 0.88]) { const p = pts[Math.round(e * (pts.length - 1))]; k.at(p.x, p.y, p.z); k.box(1.05, 1.05, 0.42, 0.08, 1); k.pop(); } }
    for (const sd of [-1, 1]) {
      const x = -sd * (s.hw + 1.95), y = bank(x); k.use(STONE[n % 3]); k.block(x, y - 1.2, 0, 2.3, 2.5, 2.7, 0.16); k.use(STONE[(n + 1) % 3]); k.block(x, y + 1.3, 0, 1.75, 4.1, 2.1, 0.13); k.use(STONE[(n + 2) % 3]); k.block(x, y + 5.3, 0, 1.6, 3.7, 1.9, 0.13); k.use(SLATE); k.block(x, y + 8.9, 0, 2.2, 0.6, 2.6, 0.1); k.use(COPPER); for (const h of [3.1, 6.8]) k.block(x, y + h, 0, 1.92, 0.3, 2.26, 0.04);
      const lx = x + sd * 1.25; k.use(IRON); k.beam(v3(x + sd * 0.6, y + 7.9, 0), v3(lx, y + 7.9, 0), 0.12, 0.12); k.block(lx, y + 7.62, 0, 0.5, 0.12, 0.5, 0.03); k.block(lx, y + 6.86, 0, 0.44, 0.08, 0.44, 0.02); k.use(WARM); k.block(lx, y + 6.95, 0, 0.34, 0.66, 0.34, 0.06); lamps.push(v3(lx + sd * 0.4, y + 7.3, 0).applyMatrix4(into(home, s)));
      if (!next) continue; const inv = into(home, s).invert().multiply(into(home, next)), e = v3(-sd * (next.hw + 1.95), -sd * -1 * 0 + 9.8 + -sd * (next.hw + 1.95) * next.bank, 0).applyMatrix4(inv); k.use(WOOD); k.beam(v3(x, y + 9.8, 0), e, 0.62, 0.74); const mid = e.clone().add(v3(x, y + 9.8, 0)).multiplyScalar(0.5), yaw = Math.atan2(e.x - x, e.z);
      if (sd === open) { // the sill, and what the slope has pushed over it
        k.use(STONE[1]); k.block(mid.x, y - 0.8, mid.z, 1.5, 2.2, 13.4, 0.12, yaw); k.use(SNOW); k.block(mid.x + sd * 0.1, y + 1.1, mid.z + (D() - 0.5) * 3, 2.1, 0.7 + D() * 0.8, 8 + D() * 4, 0.34, yaw); k.block(mid.x + sd * 0.4, y - 0.5, mid.z + (D() - 0.5) * 5, 1.5, 0.9 + D() * 0.6, 4 + D() * 3, 0.42, yaw); k.use(DARK); for (const h of [2.6, 3.5]) k.beam(v3(x, y + h, 0.9), v3(e.x, e.y - 9.8 + h, e.z - 0.9), 0.12, 0.12);
      } else { // the side of the mountain: big stones, anchors, a drain that froze
        k.use(STONE[2]); for (const h of [0, 3.05, 6.1]) for (const f of [-1, 0, 1]) { k.use(STONE[(n + h + f + 3) % 3 | 0]); k.block(mid.x - sd * 0.5, y - 0.4 + h, mid.z + f * 4.4, 1.1 + D() * 0.16, 2.96, 4.3, 0.14, yaw); if (k.fine && h > 0 && f === 0) { k.use(RUST); k.block(mid.x + sd * 0.14, y + h + 0.7, mid.z, 0.3, 0.8, 0.8, 0.06, yaw); } } k.line([v3(x, y + 8.4, 1.2), v3(e.x, e.y - 1.4, e.z - 1.2)], 0.2, COPPER, 0.4, 4);
      }
    } k.pop();
  } const p = done(k); glowOf(p.solid, lamps, open); return p;
}
/** the openings of a gallery as one mesh in the world: a strip of wall between two posts */
function openings(S: Sample[], [a, b]: [number, number], open: number): THREE.BufferGeometry | null {
  const pos: number[] = [], nor: number[] = [], base: number[] = [], idx: number[] = []; for (let i = a + 5; i + BAY <= b - 4; i += BAY) { const from = pos.length / 3; for (let j = 0; j <= BAY; j++) { const s = S[i + j]; for (const y of [1, 3.6, 6.4, 9.7]) { const lat = open * Math.min(s.hw + 1.9, vaultAt(s, y) - 0.7); pos.push(s.x + s.rx * lat, s.y + s.ramp - lat * s.bank + y, s.z + s.rz * lat); nor.push(s.rx * open, 0, s.rz * open); base.push(s.y + s.ramp); } } for (let j = 0; j < BAY; j++) for (let r = 0; r < 3; r++) { const p = from + j * 4 + r; idx.push(p, p + 4, p + 1, p + 1, p + 4, p + 5); } }
  if (!idx.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aBase', new THREE.Float32BufferAttribute(base, 1)); g.setIndex(idx); return g;
}
/** rakes that hold the snow on the slopes over a gallery */
function rakes(S: Sample[], [a, b]: [number, number], home: THREE.Matrix4, o: Input, seed: number, q: number): Piece | null {
  const k = new Works(Math.min(q, 0.62), dice(seed)), D = k.dice, inv = home.clone().invert(); let n = 0;
  for (let i = a - 6; i <= b + 6; i += 11) for (const sd of [-1, 1]) for (const row of [0, 1, 2]) {
    const s = S[Math.max(0, Math.min(S.length - 1, i))], p = beside(s, sd * (s.hw + 27 + row * 17 + 4 * D()), (D() - 0.5) * 8), y = o.heightAt(p.x, p.z); if (o.edgeDist(p.x, p.z) < 15 || y < s.y + 5) continue; const e = 4, gx = o.heightAt(p.x + e, p.z) - o.heightAt(p.x - e, p.z), gz = o.heightAt(p.x, p.z + e) - o.heightAt(p.x, p.z - e), g = Math.hypot(gx, gz) / (2 * e); if (g < 0.22 || g > 1.3) continue; const yaw = Math.atan2(gx, gz);
    k.push(inv.clone().multiply(new THREE.Matrix4().makeRotationY(yaw).setPosition(p.x, y, p.z))); // (+z uphill)
    const L = 10 + D() * 3; k.use(DARK); for (const x of [-0.42, -0.14, 0.14, 0.42]) { k.beam(v3(x * L, -1.6, -0.5), v3(x * L, 3.5, 0.55), 0.24, 0.24); k.beam(v3(x * L, -1, -2.6), v3(x * L, 2.3, 0.1), 0.16, 0.16); } k.use(RUST); for (let h = 0; h < 5; h++) k.beam(v3(-L / 2, 0.55 + h * 0.7, 0.05 + h * 0.18), v3(L / 2, 0.55 + h * 0.7 + (D() - 0.5) * 0.08, 0.05 + h * 0.18), 0.2, 0.28); k.use(SNOW); k.at(0, 0.9 + 1.5 * g, 2.6, -Math.atan(g), 0, 0); k.box(L * 0.94, 2.3, 4.6, 0.9, 3); k.pop(); k.pop(); n++;
  } return n ? done(k) : null;
}

// ---------------------------------------------------------------- the cave
/** ice one looks through: hardly there where the look is straight, blue where it is long, cracks and air in it, frost on its shoulders */
export function clearIce(): THREE.MeshStandardNodeMaterial {
  const m = new THREE.MeshStandardNodeMaterial({ metalness: 0, transparent: true, depthWrite: false }), p = positionWorld, mac = macroTexture(), q = vec2(p.x.add(p.z.mul(0.83)), p.y.mul(1.1)); m.name = 'Klareis';
  const face = abs(dot(normalView, positionViewDirection)), long = pow(oneMinus(clamp(face, 0, 1)), 1.7), web = smoothstep(0.8, 0.93, texture(mac, q.mul(1 / 5.3)).b), air = smoothstep(0.55, 0.8, texture(mac, q.mul(1 / 2.3).add(0.31)).r.mul(0.6).add(texture(mac, q.mul(1 / 0.9)).g.mul(0.4))), frost = smoothstep(0.62, 1.02, normalWorldGeometry.y.add(texture(mac, q.mul(1 / 1.7)).g.sub(0.5).mul(0.7)));
  m.colorNode = vec4(mix(mix(vec3(0.045, 0.21, 0.32), vec3(0.42, 0.6, 0.68), max(web.mul(0.85), air.mul(0.5))), vec3(0.78, 0.84, 0.89), frost), 1); m.opacityNode = clamp(float(0.46).add(long.mul(0.46)).add(web.mul(0.34)).add(air.mul(0.22)).add(frost.mul(0.4)), 0, 0.97); m.roughnessNode = mix(float(0.05), float(0.6), max(frost, air.mul(0.5))); m.envMapIntensity = 1.3;
  m.normalNode = normalMap(vec4(texture(mac, q.mul(1 / 1.3)).rg.sub(0.5).mul(0.24).add(0.5), 1, 1)); return m;
}
/** a swell of ice on the wall: x away from it, z along, flat at the back. Kept inside the box given. */
export function iceMass(long: number, high: number, deep: number, seed: number): THREE.BufferGeometry {
  const A = 30, B = 16, pos: number[] = [], uvs: number[] = [], idx: number[] = [];
  for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) { const u = (i / A) * PI, v = (j / B) * PI * 0.5, c = Math.cos(v) ** 0.62, z = -Math.cos(u) * c, x = Math.sin(u) ** 0.7 * c, w = 1 - 0.13 * h2(Math.floor(i / 3) + seed, Math.floor(j / 3)) - 0.05 * h2(i + seed, j); pos.push(x * deep * w, Math.sin(v) ** 0.85 * high * w - 0.3, (z * long * w) / 2); uvs.push((z * long) / 4, (j / B) * high / 4); }
  for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { const p = j * (A + 1) + i; idx.push(p, p + A + 1, p + 1, p + 1, p + A + 1, p + A + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/** what the last party left: 0 a freight sled, 1 a drill on three legs, 2 a store, 3 a crawler. x away from the wall (0 … 2.6), z along. */
export function lostGear(kind: number, seed: number, q: number): Piece {
  const k = new Works(q, dice(seed)), D = k.dice; if (kind === 0) {
    k.use(WOOD2); for (const x of [0.6, 1.9]) k.tube([v3(x, 0.14, -3.2), v3(x, 0.12, 2.4), v3(x, 0.3, 3.1), v3(x, 0.9, 3.5)], 0.08, 7); for (let i = 0; i < 6; i++) k.block(1.25, 0.42, -2.7 + i * 1, 1.7, 0.09, 0.4, 0.02); k.use(OCHRE); k.block(1.15, 0.52, -1.7, 1.3, 1, 1.5, 0.05); k.use(GREEN); k.block(1.3, 0.52, 0.1, 1.2, 0.8, 1.6, 0.05); k.use(TARP); k.block(1.2, 1.3, 0, 1.4, 0.5, 1.9, 0.2); k.use(IRON); for (const z of [-2.1, -1.3, -0.3, 0.5]) k.block(1.2, 0.5, z, 1.42, 1.06, 0.06, 0.01); k.use(DARK); k.up(1.6, 0.5, 1.9); k.turn([[0, 0.2], [0.1, 0.22], [0.5, 0.16], [0.62, 0.05]], 14, 0.02); k.pop(); k.use(WARM); k.block(1.6, 0.68, 1.9, 0.2, 0.26, 0.2, 0.05); k.use(RUBBER); k.tube([v3(1.2, 0.3, 3.2), v3(1.3, 0.06, 3.9), v3(1.9, 0.05, 4.2)], 0.035, 6);
  } else if (kind === 1) {
    const top = v3(1.1, 5, 0); k.use(OCHRE); for (const [x, z] of [[0.3, -1.6], [0.4, 1.7], [2.4, 0.1]]) { k.bar(v3(x, 0, z), top, 0.1, 9); k.use(IRON); k.block(x, 0, z, 0.5, 0.12, 0.5, 0.03); k.use(OCHRE); } k.use(STEEL); k.bar(v3(1.1, 0.1, 0), v3(1.1, 4.6, 0), 0.09, 9); for (let i = 0; i < (k.fine ? 26 : 10); i++) { const a = i * 0.8, y = 0.2 + i * (k.fine ? 0.09 : 0.24); k.at(1.1 + 0.16 * Math.cos(a), y, 0.16 * Math.sin(a), 0.3, -a, 0); k.box(0.3, 0.035, 0.16, 0.01, 1); k.pop(); } k.use(DARK); k.block(1.1, 3.3, 0, 0.8, 0.9, 0.9, 0.1); k.at(0.9, 1.3, 1.3, 0, 0, PI / 2); k.turn([[-0.4, 0.4], [-0.34, 0.4], [-0.34, 0.2], [0.34, 0.2], [0.34, 0.4], [0.4, 0.4]], 18, 0.01); k.pop(); k.use(RUBBER); k.bar(v3(0.9, 1.5, 1.3), v3(1.1, 4.7, 0), 0.03, 5); k.use(WOOD2); k.block(1.5, 0, -2.6, 1.3, 0.8, 0.9, 0.04); k.block(1.45, 0.8, -2.55, 1.1, 0.5, 0.8, 0.04, 0.3);
  } else if (kind === 2) {
    for (let i = 0; i < 5; i++) { k.use(i % 2 ? GREEN : OCHRE); k.up(0.7 + (i % 2) * 0.95, i > 3 ? 1.16 : 0, -2.4 + Math.floor(i / 2) * 1.05); k.turn([[0, 0.02], [0, 0.4], [0.04, 0.43], [0.36, 0.41], [0.4, 0.44], [0.74, 0.41], [0.78, 0.44], [1.1, 0.42], [1.14, 0.38], [1.12, 0.02]], 18, 0.01); k.pop(); } k.use(WOOD2); for (const x of [0.4, 0.9]) k.bar(v3(x, 0, 1.2), v3(x - 0.25, 4.3, 1.5), 0.06, 6); for (let i = 0; i < 9; i++) k.bar(v3(0.4 - i * 0.026, 0.5 + i * 0.44, 1.2 + i * 0.03), v3(0.9 - i * 0.026, 0.5 + i * 0.44, 1.2 + i * 0.03), 0.035, 5); k.use(TARP); for (let i = 0; i < 4; i++) { k.up(1.6, 0.05 + i * 0.13, 2.7); k.turn([[-0.06, 0.34], [0, 0.42], [0.06, 0.48], [0.12, 0.42], [0.06, 0.34]], 20, 0.02); k.pop(); } k.use(STEEL); for (const z of [3.3, 3.6]) { k.bar(v3(1.2, 0.1, z), v3(0.5, 1.7, z + 0.2), 0.035, 6); k.block(0.5, 1.6, z + 0.2, 0.7, 0.09, 0.05, 0.01, D()); } k.use(DARK); k.block(1.3, 0, 0.4, 1, 0.55, 0.7, 0.05); k.use(WARM); k.block(1.72, 0.28, 0.4, 0.05, 0.12, 0.3, 0.01);
  } else {
    k.use(DARK); for (const x of [0.45, 2.15]) { k.block(x, 0.05, -0.8, 0.55, 0.8, 4.4, 0.24); if (k.fine) { k.use(RUBBER); for (let i = 0; i < 12; i++) k.block(x, 0.02, -2.8 + i * 0.36, 0.6, 0.07, 0.12, 0.02); k.use(DARK); } } k.use(OCHRE); k.block(1.3, 0.75, -0.9, 1.9, 1, 4.2, 0.16); k.block(1.3, 1.7, 0.1, 1.8, 1.25, 2, 0.2); k.use(GAP); k.block(1.3, 1.95, 1.06, 1.45, 0.75, 0.12, 0.04); k.block(1.3, 1.95, 0.1, 1.86, 0.7, 1.3, 0.05); k.use(SLATE); k.block(1.3, 2.93, 0.1, 1.95, 0.12, 2.2, 0.05); k.use(WOOD); for (const x of [0.6, 2]) k.tube([v3(x, 0.12, 1.4), v3(x, 0.1, 2.9), v3(x, 0.26, 3.4), v3(x, 0.7, 3.7)], 0.09, 7); k.use(STEEL); for (const x of [0.6, 2]) k.bar(v3(x, 0.2, 2.5), v3(1.3, 0.95, 1.3), 0.06, 6); k.bar(v3(0.7, 3, -0.4), v3(0.5, 4.5, -0.7), 0.025, 5); k.use(WARM); for (const x of [0.85, 1.75]) k.block(x, 1.15, 1.22, 0.24, 0.2, 0.08, 0.04); k.use(TARP); k.block(1.3, 1.7, -2, 1.6, 0.7, 1.6, 0.26);
  } return done(k);
}
/** melt water along the foot of the wall, a hand wide in places, still elsewhere */
export function rillSkin(): THREE.MeshStandardNodeMaterial {
  const m = new THREE.MeshStandardNodeMaterial({ metalness: 0, transparent: true, depthWrite: false }), u = uv(), run = time.mul(0.62), w = texture(macroTexture(), vec2(u.y.mul(1 / 23), 0.4)).r, side = abs(u.x.sub(0.5).sub(w.sub(0.5).mul(0.5))).mul(2), tile = waterDetailTexture(); m.name = 'Schmelzwasser';
  const n = texture(tile, vec2(u.x.mul(0.7), u.y.mul(0.31).sub(run.mul(0.5)))).rg.add(texture(tile, vec2(u.x.mul(1.3).add(0.4), u.y.mul(0.73).sub(run))).rg).sub(1); m.colorNode = vec4(vec3(0.018, 0.05, 0.06), 1); m.roughnessNode = float(0.045); m.envMapIntensity = 1.5;
  m.normalNode = normalMap(vec4(n.mul(0.22).add(0.5), 1, 1)); m.opacityNode = oneMinus(smoothstep(mix(0.45, 0.72, w), mix(0.62, 0.95, w), side)).mul(0.9); return m;
}
function rill(S: Sample[], [a, b]: [number, number], side: number): THREE.BufferGeometry { const pos: number[] = [], uvs: number[] = [], idx: number[] = []; for (let i = a + 2, n = 0; i <= b - 2; i += 2, n++) { const s = S[i]; for (const [k, d] of [[0, 0.25], [1, 2.9]]) { const lat = side * (s.hw + d); pos.push(s.x + s.rx * lat, s.y + s.ramp - lat * s.bank + 0.16, s.z + s.rz * lat); uvs.push(k, (i - a) * 2); } if (n) { const p = n * 2; idx.push(p - 2, p - 1, p, p - 1, p + 1, p); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(side > 0 ? idx.reverse() : idx); g.computeVertexNormals(); return g; }
/** drops one after the other down a thread, u.y = metres above the ground */
export function dripSkin(): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), u = uv(), seed = attribute('aSeed', 'float'); m.name = 'Tropfen'; const f = u.y.mul(0.17).add(time.mul(1.55)).add(seed).fract(), drop = smoothstep(0, 0.02, f).mul(oneMinus(smoothstep(0.02, 0.16, f))), line = oneMinus(abs(u.x.sub(0.5)).mul(2)); m.colorNode = vec4(vec3(0.6, 0.8, 0.92).mul(drop.mul(0.75).add(0.05)).mul(line), 1); return m;
}
/** thin ice in the vault with the day behind it, and the light that falls through */
export function skylightSkin(beam: boolean): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }), u = uv(), mac = macroTexture(); m.name = beam ? 'Lichtkegel' : 'Dünneis';
  if (beam) { const rib = texture(mac, vec2(u.x.mul(1.9), time.mul(0.006))).r.mul(0.7).add(texture(mac, vec2(u.x.mul(6.1), 0.3)).g.mul(0.5)), rim = pow(abs(dot(normalView, positionViewDirection)), 1.5); m.colorNode = vec4(vec3(0.42, 0.66, 0.86).mul(smoothstep(0.35, 0.9, rib).mul(0.8).add(0.2)).mul(pow(u.y, 1.25)).mul(rim).mul(DAYLIGHT).mul(0.24), 1); return m; }
  const r = u.sub(0.5).length().mul(2), n = texture(mac, u.mul(0.9)).r, web = smoothstep(0.78, 0.92, texture(mac, u.mul(2.3)).b); m.colorNode = vec4(mix(vec3(0.16, 0.5, 0.78), vec3(0.82, 0.95, 1), oneMinus(smoothstep(0.1, 0.85, r.add(n.sub(0.5).mul(0.6))))).mul(oneMinus(web.mul(0.65))).mul(oneMinus(smoothstep(0.55, 1, r.add(n.sub(0.5).mul(0.5))))).mul(DAYLIGHT).mul(1.05), 1); return m;
}

// ---------------------------------------------------------------- the crevasse
/** a bridge of ice from x = -left to right: thick at its ends, thin in the middle, snow on its back, icicles under it */
export function iceBridge(left: number, right: number, wide: number, thick: number, seed: number, fine: boolean): THREE.BufferGeometry {
  const A = fine ? 34 : 18, B = fine ? 20 : 12, pos: number[] = [], uvs: number[] = [], col: number[] = [], idx: number[] = [], L = left + right;
  for (let i = 0; i <= A; i++) { const t = i / A, e = Math.abs(2 * t - 1), x = -left + L * t, w = wide * (0.62 + 0.55 * e * e + 0.16 * Math.sin(t * 7 + seed)) * 0.5, up = 0.7 + 0.35 * h2(i, seed), low = thick * (0.42 + 1.25 * e ** 2.2), sway = Math.sin(t * 3.1 + seed) * 1.1; for (let j = 0; j <= B; j++) { const a = (j / B) * 2 * PI, c = Math.cos(a), s = Math.sin(a), k = 1 + 0.13 * (h2(Math.floor(i / 2) + seed, Math.floor((j % B) / 2)) - 0.5) + 0.05 * (h2(i, (j % B) + seed) - 0.5), sq = (v: number) => Math.sign(v) * Math.abs(v) ** 0.72; pos.push(x, (s > 0 ? sq(s) * up : sq(s) * low) * k, sq(c) * w * k + sway); uvs.push(x / 5, (j / B) * 3); const o = s > 0 ? 1 : 0.62 + 0.3 * h2(i, j); col.push(o, o, o); } }
  for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) { const p = i * (B + 1) + j; idx.push(p, p + 1, p + B + 1, p + 1, p + B + 2, p + B + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); const parts = [g.toNonIndexed()]; g.dispose();
  for (let n = 0; n < (fine ? 22 : 9); n++) { const t = 0.12 + 0.76 * h2(n, seed + 3), e = Math.abs(2 * t - 1), l = 0.6 + 1.8 * h2(n, seed + 4) ** 2, c = new THREE.ConeGeometry(0.1 + l * 0.07, l, 6, 2).rotateX(PI).translate(-left + L * t, -thick * (0.36 + 1.05 * e ** 2.2) - l * 0.42, Math.sin(t * 3.1 + seed) * 1.1 + (h2(n, seed + 5) - 0.5) * wide * 0.5), k = c.toNonIndexed(); k.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(k.attributes.position.count * 3).fill(0.72), 3)); parts.push(k); c.dispose(); }
  const all = mergeGeometries(parts)!; parts.forEach(p => p.dispose()); return all;
}
/** light deep in the ice: strongest at the foot of the wall, it breathes with the ice, not with time */
export function deepLightSkin(): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), u = uv(), mac = macroTexture(); m.name = 'Tiefenlicht';
  const a = texture(mac, vec2(u.x.mul(1 / 61), u.y.mul(0.13))).r, b = texture(mac, vec2(u.x.mul(1 / 13), u.y.mul(0.5))).g, seam = smoothstep(0.76, 0.93, texture(mac, vec2(u.x.mul(1 / 9), u.y.mul(0.35))).b); m.colorNode = vec4(mix(vec3(0.01, 0.16, 0.42), vec3(0.06, 0.52, 0.74), seam.mul(0.7).add(b.mul(0.3))).mul(pow(oneMinus(u.y), 1.6)).mul(smoothstep(0.28, 0.72, a).mul(0.85).add(0.2)).mul(b.mul(0.7).add(0.5)).mul(1.25), 1); return m;
}
/** On the very corners of the drawn wall, a hand's width before it: anything coarser cuts through its crags. */
function deepLight(S: Sample[], from: number, to: number, side: number, faceOf: FaceOf): THREE.BufferGeometry | null {
  const pos: number[] = [], uvs: number[] = [], idx: number[] = []; let last = -99, row = 0, J = 0; for (let i = from; i <= to; i++) { const s = S[i], f = faceOf(s, side); if (!f || (side > 0 ? s.hR : s.hL) < 9) continue; J = Math.ceil(f.length * 0.3); for (let j = 0; j < J; j++) { const lat = side * (s.hw + f[j * 2] - 0.14), y = f[j * 2 + 1]; pos.push(s.x + s.rx * lat, s.y + s.ramp - lat * s.bank + y, s.z + s.rz * lat); uvs.push(i * 2, Math.max(0, Math.min(1, y / 12))); } if (i - last < 7) for (let j = 0; j + 1 < J; j++) { const a = (row - 1) * J + j, b = a + J; idx.push(a, b, a + 1, a + 1, b, b + 1); } last = i; row++; }
  if (!idx.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

// ---------------------------------------------------------------- put up
export class Frostspalt extends CourseSet {
  private readonly works: AndoWorks;
  update(t: number, eye?: THREE.Vector3, pods?: { pos: THREE.Vector3; dead: number }[]) { super.update(t, eye, pods); this.works.update(t, eye); }
  constructor(o: Input) {
    super(o, 'Frostspalt-Ring'); this.works = this.keep(new AndoWorks(o)); this.group.add(this.works.group); const { td, edgeDist } = o, S = td.main.samples, q = this.q, fine = o.geometry >= 2, plain = (g: THREE.BufferGeometry, m: THREE.Material, name: string, to: THREE.Object3D = this.group, order = 4) => { const x = new THREE.Mesh(this.keep(g), m); x.name = name; x.renderOrder = order; to.add(x); return x; };
    // 1. the cloister on its spur
    const c = cloisterSite(td); if (c) {
      const base = o.heightAt(c.x, c.z), f = new THREE.Group(), cs = Math.cos(c.yaw), sn = Math.sin(c.yaw), world = (x: number, z: number) => ({ x: c.x + (x * cs + z * sn) * BIG, z: c.z + (z * cs - x * sn) * BIG }), land = (x: number, z: number) => { const p = world(x, z); return Math.max(-25, o.heightAt(p.x, p.z) - base) / BIG; }; f.position.set(c.x, base, c.z); f.rotation.y = c.yaw; f.scale.setScalar(BIG); this.group.add(f);
      const { piece, ropes, wheel } = cloister(land, (x, z) => { const p = world(x, z); return edgeDist(p.x, p.z) > 9; }, 811, q); this.put(piece, f, 'Kloster');
      const list: Plate[] = ropes.flatMap(r => Array.from({ length: r.n - 1 }, (_, i) => { const p = onRope(r, (i + 1) / r.n), e = onRope(r, (i + 1.1) / r.n); return { x: p.x, y: p.y, z: p.z, yaw: Math.atan2(e.z - p.z, e.x - p.x), size: 0.62 + 0.3 * h2(i, 7) }; })); for (let i = 0; i < 20; i++) { const a = (i / 20) * 2 * PI; list.push({ x: wheel.x + 4.6 * Math.cos(a), y: wheel.y + 4.6 * Math.sin(a) - 0.2, z: wheel.z, yaw: 0, size: 0.95 }); }
      const pl = this.solid(plateGeometry(list, 31), this.keep(plateSkin()), f, 'Klangplatten'); pl.frustumCulled = false;
      const cell = o.geometry >= 3 ? 0.1 : o.geometry >= 2 ? 0.14 : 0.2, rock = (x: number, z: number, turn: number, U: number, long: number, high: number, seed: number) => { const g = rockGeometryOf(carve(ridgeWall(td.def.theme, seed, long, high, 2.2, 0.24), cell), 'Klosterfels'); g.scale(U, U, U); const y = Math.min(land(x, z), 0) - 1, seat = new Float32Array(g.attributes.position.count * 4); for (let i = 0; i < seat.length; i += 4) { seat[i] = base + y * BIG; seat[i + 3] = 2.6; } g.setAttribute('aSeat', new THREE.BufferAttribute(seat, 4)); const m = this.solid(g, o.carved, f, 'Klosterfels'); m.position.set(x, y, z); m.rotation.y = turn; };
      rock(-2, -29, 0.05, 9.4, 10, 7.4, 23); rock(-46, -8, 0.95, 6.6, 6, 5.2, 41); rock(45, -12, -0.8, 6.4, 6, 4.6, 57);
    }
    // 2. galleries: posts, openings, rakes on the slopes
    const view = this.keep(slopeWindow()), inside = this.keep(gallerySkin(o.skins.solid)); galleriesOf(td).forEach((r, n) => {
      const mid = S[(r[0] + r[1]) >> 1], f = this.frame(mid); f.updateMatrixWorld(true); const up = (sd: number) => { const p = beside(mid, sd * (mid.hw + 50)); return o.heightAt(p.x, p.z); }, open = up(1) < up(-1) ? 1 : -1; this.solid(gallery(S, r, open, f.matrixWorld, 830 + n, q).solid, inside, f, 'Lawinengalerie'); const w = openings(S, r, open); if (w) plain(w, view, 'Hangfenster', this.group, 0); const k = rakes(S, r, f.matrixWorld, o, 850 + n, q); if (k) this.put(k, f, 'Schneerechen');
    });
    // 3. the cave: thin ice in the vault, what was left behind, melt water
    const cave = caveOf(td); if (cave) {
      const [a, b] = cave, L = b - a, ice = this.keep(clearIce()); GEAR.forEach((t, n) => { const s = S[Math.round(a + L * t)], sd = n % 2 ? 1 : -1, W = s.hw + TUNNEL_SHOULDER + (s.caveW ?? 0) + 0.7, f = this.frame(s, sd * (W - 0.25), 0, -sd * (W - 0.25) * s.bank); f.rotation.y += sd > 0 ? 0 : PI; this.put(lostGear(n, 870 + n, q), f, 'Zurückgelassenes'); plain(iceMass([15, 11, 13, 16][n], [6.4, 8.4, 7.2, 7][n], 3, 880 + n), ice, 'Klareis', f, 3).receiveShadow = true; });
      const water = this.keep(rillSkin()); for (const sd of [-1, 1]) plain(rill(S, cave, sd), water, 'Schmelzwasser', this.group, 2).receiveShadow = true;
      const pos: number[] = [], uvs: number[] = [], sd: number[] = [], idx: number[] = []; for (let n = 0; n < (fine ? 46 : 20); n++) { const s = S[a + 6 + Math.floor((L - 12) * h2(n, 3))], lat = (h2(n, 4) * 2 - 1) * s.hw, H = Math.min(s.roof, 30) * 0.8, p = beside(s, lat, (h2(n, 6) - 0.5) * 2), y = s.y + s.ramp - lat * s.bank; for (const t of [0, PI / 2]) { const k = pos.length / 3, dx = Math.cos(t) * 0.045, dz = Math.sin(t) * 0.045; for (const [u, v] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { pos.push(p.x + dx * u, y + v * H, p.z + dz * u); uvs.push(u * 0.5 + 0.5, v * H); sd.push(h2(n, 8)); } idx.push(k, k + 1, k + 2, k, k + 2, k + 3); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setAttribute('aSeed', new THREE.Float32BufferAttribute(sd, 1)); g.setIndex(idx); plain(g, this.keep(dripSkin()), 'Tropfen');
      const thin = this.keep(skylightSkin(false)), beam = this.keep(skylightSkin(true)); for (const [n, t] of [[0, 0.24], [1, 0.5], [2, 0.75]]) { const s = S[Math.round(a + L * t)], lat = (n - 1) * 7, f = this.frame(s, lat), R = 11 + n, H = s.roof - 1.1, disc = new THREE.PlaneGeometry(R * 2, R * 2.7, 12, 12).rotateX(PI / 2), p = disc.attributes.position as THREE.BufferAttribute, W = s.hw + TUNNEL_SHOULDER + (s.caveW ?? 0); for (let i = 0; i < p.count; i++) { const x = Math.min(0.98, Math.abs(p.getX(i) - lat) / W); p.setY(i, (1 - x ** 3) ** (1 / 3) * s.roof - 0.75); } plain(disc, thin, 'Dünneis', f); plain(new THREE.CylinderGeometry(R * 0.72, R * 1.2, H, 40, 1, true).translate(0, H / 2, 0), beam, 'Lichtkegel', f, 5); }
    }
    // 4. the crevasse: bridges from rim to rim, light in its walls
    const gorge = td.paths.find(p => p.alt === 'gorge'); if (gorge) {
      const skin = this.keep(glacierSkin()), G = gorge.samples; bridgesOf(td).forEach(({ s, i }, n) => { const { y, thick } = bridgeOf(s, i), l = o.faceOf(s, -1), r = o.faceOf(s, 1); if (!l || !r) return; const wide = 7 + 7 * h2(i, 2), f = this.frame(s, 0, 0, y); f.rotation.y += (h2(i, 3) - 0.5) * 0.5; this.solid(iceBridge(s.hw + reach(r, y) + 4.5, s.hw + reach(l, y) + 4.5, wide, thick, 900 + n, fine), skin, f, 'Eisbrücke'); });
      const glow = this.keep(deepLightSkin()); for (const sd of [-1, 1]) { const g = deepLight(G, 60, G.length - 60, sd, o.faceOf); if (g) plain(g, glow, 'Tiefenlicht'); }
    }
  }
}
