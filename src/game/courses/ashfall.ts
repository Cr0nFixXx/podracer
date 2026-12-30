// ===== Aschefall-Sprint: what stands only on this course (plan step 2NB) =====
// Down the flank of a volcano, through ash that falls in every weather (ashRain.ts). The two long ways under ground are each other's opposite: the
// cave is a hearth, wide and hot, melt runs down its walls into gutters beside the road and the sky looks in through holes in the roof. The last
// tunnel is the cold main of the works, close with pipes that are white with rime. Between them an arch of volcanic glass (render/obsidian.ts,
// set up in setPieces.ts), on the horizon the long belt (beltWorks.ts). The finish lies in an old crater, a lake of melt on both sides of it.
// Looks only: everything keeps off the road or hangs under the roof, and follows from the clock.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { AshVeils } from '../ashRain';
import { BeltWorks, DEEP, type BeltSite } from '../beltWorks';
import { dice } from '../buildings';
import { stuff } from '../buildings/kit';
import { COOL, DARK, IRON, Works } from '../buildings/parts';
import { done, type Piece } from '../buildings/pieces';
import { meltLight } from '../lavaCrust';
import { DAYLIGHT } from '../render/glacier';
import { bakeLamps, type Lamp, lampLit, plumeSkin, type Spout, spoutGeometry } from '../render/plumes';
import type { TerrainField } from '../terrain';
import { macroTexture } from '../textures';
import { type Sample, type TrackData, TUNNEL_SHOULDER, tunnelCeiling, tunnelProfile } from '../trackBuilder';
import { vaultAt } from './howler';
import { lightSheet, tubeLight, tubeOf } from './magma';
import { CourseSet, type Input, PI, type Place, v3 } from './shared';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { abs, attribute, clamp, dot, exp, float, max, mix, normalView, oneMinus, positionViewDirection, positionWorld, pow, smoothstep, texture, time, uv, vec2, vec3, vec4 } = TSL;
type V = THREE.Vector3;
const smooth = (a: number, b: number, x: number) => { const c = Math.min(1, Math.max(0, (x - a) / (b - a))); return c * c * (3 - 2 * c); };

// ---------------------------------------------------------------- the crater round the finish
/** `R` = mean radius of the rim (m), `crest` = its height over the land, `under` = how far the floor lies under the level of the melt. */
export const BOWL = { R: 392, crest: 68, under: 7.5, shore: 24 };
export function bowlAt(td: TrackData): { x: number; z: number } | null { if (td.def.id !== 'ashfall') return null; const S = td.main.samples, s = S[S.length - 24]; return { x: s.x, z: s.z }; }
/** the level of the melt in the lava world, as world.ts works it out */
export const meltOf = (td: TrackData, avgY: number): number => Math.min(avgY - 14, td.bounds.minY - 8);
const rimAt = (a: number) => 1 + 0.075 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 7 + 2.1) + 0.022 * Math.sin(a * 15 + 0.4), crestAt = (a: number) => 1 + 0.3 * Math.sin(a * 2 + 0.6) + 0.17 * Math.sin(a * 5 + 1.9) + 0.09 * Math.sin(a * 11);
/** A rim that broke off steeply inwards and runs out gently, and a floor below the melt, which fills it by itself. No land closer than 24 m to a road moves. */
export function ashfallLand(td: TrackData, field: TerrainField): TerrainField {
  const c = bowlAt(td); if (!c) return field; const base = field.heightAt, far = field.farAt, floor = meltOf(td, field.avgY) - BOWL.under, reach = BOWL.R * 1.95;
  const shape = (x: number, z: number, h: number) => {
    const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz); if (d > reach) return h; const e = field.edgeDist(x, z); if (e < BOWL.shore) return h; const a = Math.atan2(dz, dx), u = d / (BOWL.R * rimAt(a));
    const up = u < 1 ? smooth(0.77, 1, u) ** 1.5 : (1 - smooth(1, 1.78, u)) ** 1.35, step = 1 + 0.05 * Math.sin(u * 46 + a * 5), lake = (1 - smooth(0.68, 0.84, u)) * smooth(BOWL.shore, BOWL.shore + 22, e); let y = h; if (y > floor) y += (floor + 1.6 * Math.sin(x * 0.031) * Math.cos(z * 0.027) - y) * lake; return y + BOWL.crest * crestAt(a) * up * step * smooth(BOWL.shore, 128, e);
  };
  field.heightAt = (x, z) => shape(x, z, base(x, z)); field.farAt = (x, z) => { const h = far(x, z); return h === null ? null : shape(x, z, h); }; return field;
}

// ---------------------------------------------------------------- the works on the horizon
/** Middle, direction and size of the three belts: ahead of the start, ahead of the wide middle part, and across the valley of the lake of melt. */
export const SITES: [number, number, number, number][] = [[1260, 285, 1.42, 1.45], [2396, 1023, 0.64, 1.55], [2623, 493, 0.72, 1.55]]; // (the third stood across the side road first: tools/ci/unit.ts measures all of them against every road)
export function sitesOf(td: TrackData, heightAt: Input['heightAt']): BeltSite[] {
  return td.def.id !== 'ashfall' ? [] : SITES.map(([x, z, yaw, size]) => { const c = Math.cos(yaw) * size, s = Math.sin(yaw) * size; let y = 0; for (const u of [-99, -50, 0, 50, 102]) y += heightAt(x + c * u, z - s * u) / 5; return { x, y: y + 2, z, yaw, size }; });
}
/** Ground nothing else may stand on: the works, and the lake (people would stand in the melt). */
export function ashfallPlaces(td: TrackData): Place[] {
  if (td.def.id !== 'ashfall') return []; const out: Place[] = []; for (const [x, z, yaw, size] of SITES) for (const u of [-92, -46, 0, 46, 92]) out.push({ x: x + Math.cos(yaw) * u * size, z: z - Math.sin(yaw) * u * size, r: DEEP * size });
  const c = bowlAt(td)!, near = td.main.samples.slice(-260), R = BOWL.R * 0.82; for (let x = -R; x <= R; x += 46) for (let z = -R; z <= R; z += 46) { if (Math.hypot(x, z) > R) continue; const X = c.x + x, Z = c.z + z; if (near.every(s => (s.x - X) ** 2 + (s.z - Z) ** 2 > (s.hw + 52) ** 2)) out.push({ x: X, z: Z, r: 33 }); } return out;
}

// ---------------------------------------------------------------- the hearth
/** Melt that runs down the wall of the cave: `mid` = sample, `wide` = half its width at the foot, `top` = where it comes out (angle on the vault). */
export interface Fall { mid: number; side: number; wide: number; top: number; seed: number }
const shut = (s: Sample, side: number) => !(side > 0 ? s.openR : s.openL);
export function fallsOf(S: Sample[], [a, b]: [number, number], n: number): Fall[] {
  const r = dice(7301), out: Fall[] = []; for (let c = 0; c < n * 6 && out.length < n; c++) { const mid = Math.round(a + 18 + (b - a - 36) * ((c * 0.61803 + 0.07 * r()) % 1)), side = c % 2 ? 1 : -1; let whole = true; for (let i = mid - 18; i <= mid + 18; i++) if (!S[i] || !shut(S[i], side)) whole = false; if (!whole || out.some(o => o.side === side && Math.abs(o.mid - mid) < 23)) continue; out.push({ mid, side, wide: 2.4 + 3.3 * r(), top: 0.66 + 0.6 * r(), seed: r() }); } return out;
}
/** Only the falls behind whose wall no side road runs: the rock between two roads is thin in places. */
export function apart(td: TrackData, falls: Fall[], swell: Input['swell']): Fall[] {
  const S = td.main.samples, more = td.paths.slice(1).flatMap(p => p.samples); return falls.filter(f => [-1, 0, 1].every(x => [0.02, f.top * 0.5, f.top].every(ang => { const p = vaultAt(S, f.mid, f.side, x * f.wide, ang, 0.4, swell); return more.every(s => (s.x - p.x) ** 2 + (s.z - p.z) ** 2 > (s.hw + 1.5) ** 2); })));
}
const mesh = (pos: number[], uvs: number[], seed: number[], idx: number[]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 1)); g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere(); return g; };
const weave = (idx: number[], from: number, rows: number, cols: number) => { for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const p = from + i * (cols + 1) + j, q = p + cols + 1; idx.push(p, p + 1, q, p + 1, q + 1, q); } };
/** Sheets that lie on the drawn wall, `grow` times as wide as the falls, `off` m in front of it. uv.x across, uv.y metres down. */
export function fallSheets(S: Sample[], falls: Fall[], grow: number, off: number, swell: Input['swell'], fine: boolean): THREE.BufferGeometry {
  const pos: number[] = [], uvs: number[] = [], sd: number[] = [], idx: number[] = [], R = fine ? 20 : 11, C = fine ? 8 : 4;
  for (const f of falls) { const from = pos.length / 3; let down = 0, was: V | null = null; for (let i = 0; i <= R; i++) { const k = i / R, ang = f.top * (grow > 1 ? 1.12 : 1) * (1 - k) + 0.006, w = f.wide * grow * (0.42 + 0.58 * smooth(0, 0.7, k)); for (let j = 0; j <= C; j++) { const x = (j / C) * 2 - 1, p = vaultAt(S, f.mid, f.side, x * w + 0.7 * Math.sin(k * 5 + f.seed * 20) * (1 - k), ang, off + (grow > 1 ? 0 : 0.34 * (1 - x * x)), swell); if (j === C >> 1) { if (was) down += p.distanceTo(was); was = p; } pos.push(p.x, p.y, p.z); uvs.push(j / C, down); sd.push(f.seed); } } weave(idx, from, R, C); } return mesh(pos, uvs, sd, idx);
}
/** Gutters along the foot of the wall that carry the melt away, downhill. */
export function gutters(S: Sample[], falls: Fall[]): THREE.BufferGeometry {
  const pos: number[] = [], uvs: number[] = [], sd: number[] = [], idx: number[] = []; for (const f of falls) {
    const from = pos.length / 3, down = S[f.mid + 9].y < S[f.mid - 9].y ? 1 : -1, n = 13 + Math.floor(5 * f.seed); let rows = -1; for (let i = -3; i <= n; i++) { const s = S[f.mid + i * down], end = smooth(0, 3, i + 3.4) * smooth(0, 5, n + 0.6 - i); rows++; for (let j = 0; j <= 4; j++) { const d = 1.95 + (j / 4 - 0.5) * 2.5 * end, lat = f.side * (s.hw + d); pos.push(s.x + s.rx * lat, s.y + s.ramp - lat * s.bank + 0.64, s.z + s.rz * lat); uvs.push(j / 4, (i + 3) * 2); sd.push(f.seed + 0.31); } } weave(idx, from, rows, 4);
  } return mesh(pos, uvs, sd, idx);
}
/** Running melt with a ragged edge, clots of crust are carried along. */
export function meltfallSkin(): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }), mac = macroTexture(), sd = attribute('aSeed', 'float'), u = uv(), x = abs(u.x.sub(0.5).mul(2)); m.name = 'Schmelzfall';
  // metres across and metres down. It is thick and slow, the middle runs ahead of the edges (at 3 m/s the smoothing over time drew every detail into fibres)
  const X = u.x.mul(7), Y = u.y.sub(time.mul(mix(float(1.3), float(0.55), x))), bend = texture(mac, vec2(X.mul(0.05).add(sd.mul(5)), Y.mul(0.031))).rg.sub(0.5), p = vec2(X.add(bend.x.mul(2.8)), Y.mul(0.82).add(bend.y.mul(3.2)));
  const big = texture(mac, p.mul(0.085).add(sd.mul(7))).r, fine = texture(mac, p.mul(0.23).add(sd.mul(3))).g, net = texture(mac, p.mul(0.14).add(sd.mul(2.3))).b, rag = x.add(fine.sub(0.5).mul(0.62)).add(bend.y.mul(0.6)); m.maskNode = rag.lessThan(0.92);
  // plates of crust ride on it, dark, with glowing cracks; between them the open melt. More of them towards the rim, and the lower it gets the cooler it is
  const skin = smoothstep(0.41, 0.56, big.mul(0.6).add(fine.mul(0.4)).add(x.mul(0.2)).sub(0.045)), crack = smoothstep(0.6, 0.86, net), melt = fine.sub(0.5).mul(0.5).add(0.66), plate = crack.mul(0.4).add(fine.sub(0.5).mul(0.16)).add(0.2);
  m.colorNode = meltLight(clamp(mix(melt, plate, skin.mul(0.92)).sub(smoothstep(0.5, 0.92, rag).mul(0.24)).sub(u.y.mul(0.007)), 0.05, 0.9)).mul(1.3); return m;
}
/** What a fall throws on the rock beside it. */
export function meltfallGlow(): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), x = abs(uv().x.sub(0.5).mul(2)), mac = macroTexture(), sd = attribute('aSeed', 'float'), beat = texture(mac, vec2(time.mul(0.23).add(sd), 0.43)).g.mul(0.5).add(0.72), rock = texture(mac, positionWorld.xz.add(positionWorld.y.mul(0.7)).mul(1 / 5)).r.mul(0.9).add(0.35); m.name = 'Schmelzschein';
  m.colorNode = vec4(vec3(1, 0.3, 0.055).mul(max(exp(x.mul(-3.1)).sub(0.046), 0)).mul(beat).mul(rock).mul(0.34), 1); return m;
}

/** A point under the vault `lat` m beside the middle of the road at sample `at` (any number), `off` m below the rock. */
export function crownAt(S: Sample[], at: number, lat: number, off: number, swell?: Input['swell']): V {
  const f = Math.max(0, Math.min(S.length - 1.001, at)), i = Math.floor(f), one = (n: number) => { const s = S[n], W = s.hw + TUNNEL_SHOULDER + (s.caveW ?? 0), x = Math.max(-0.98, Math.min(0.98, lat / W)), h = tunnelProfile(Math.abs(x)), nz = (swell?.(n, x, h) ?? 0) - off, l = x * (W + nz); return v3(s.x + s.rx * l, s.y + s.ramp - l * s.bank + h * (s.roof - 1.5 + nz) + 1.5, s.z + s.rz * l); }; return one(i).lerp(one(i + 1), f - i);
}
/** Holes in the roof: one in each part of the cave, where it stands highest, 88 m apart at least (2NR: the cave is shorter since a second road leaves it). */
export interface Hole { mid: number; lat: number; r: number; seed: number }
export function holesOf(S: Sample[], [a, b]: [number, number], n: number): Hole[] {
  const r = dice(7311), out: Hole[] = []; for (let c = 0; c < n; c++) { const from = Math.round(a + 26 + ((b - a - 52) * c) / n), to = Math.round(a + 26 + ((b - a - 52) * (c + 0.86)) / n); let mid = Math.max(from, c ? out[c - 1].mid + 44 : from); for (let i = mid; i <= to; i++) if (S[i].roof > S[mid].roof) mid = i; out.push({ mid, lat: (r() - 0.5) * S[mid].hw * 0.7, r: 6.6 + 3.8 * r(), seed: r() }); } return out;
}
/** Three meshes: the sky in the holes, the light that falls through, and where it lands. */
export function holeMeshes(S: Sample[], holes: Hole[], swell: Input['swell']): { sky: THREE.BufferGeometry; beam: THREE.BufferGeometry; spot: THREE.BufferGeometry } {
  const make = () => ({ pos: [] as number[], uvs: [] as number[], sd: [] as number[], idx: [] as number[] }), sky = make(), beam = make(), spot = make(), A = 30, R = 6; for (const h of holes) {
    const ground = (at: number, lat: number) => { const s = S[Math.max(0, Math.min(S.length - 1, Math.round(at)))]; return v3(s.x + s.rx * lat, s.y + s.ramp - lat * s.bank + 0.42, s.z + s.rz * lat); };
    for (const [o, big, low] of [[sky, 1, false], [spot, 1.75, true]] as const) { const from = o.pos.length / 3; for (let i = 0; i <= R; i++) for (let j = 0; j <= A; j++) { const w = (j / A) * PI * 2, k = (i / R) * h.r * big, along = (Math.cos(w) * k) / 2, across = Math.sin(w) * k, p = low ? ground(h.mid + along, Math.max(-S[h.mid].hw + 0.6, Math.min(S[h.mid].hw - 0.6, h.lat + across))) : crownAt(S, h.mid + along, h.lat + across, 0.24, swell); o.pos.push(p.x, p.y, p.z); o.uvs.push(0.5 + (Math.cos(w) * i) / R / 2, 0.5 + (Math.sin(w) * i) / R / 2); o.sd.push(h.seed); } weave(o.idx, from, R, A); }
    const from = beam.pos.length / 3; for (let i = 0; i <= 5; i++) for (let j = 0; j <= A; j++) { const w = (j / A) * PI * 2, k = i / 5, r = h.r * (0.62 + 0.95 * k), hi = crownAt(S, h.mid + (Math.cos(w) * h.r * 0.62) / 2, h.lat + Math.sin(w) * h.r * 0.62, 0.3, swell), lo = ground(h.mid + (Math.cos(w) * r) / 2, h.lat + Math.sin(w) * r), p = hi.lerp(lo, k); beam.pos.push(p.x, p.y, p.z); beam.uvs.push(j / A, 1 - k); beam.sd.push(h.seed); } weave(beam.idx, from, 5, A);
  } const end = (o: ReturnType<typeof make>) => mesh(o.pos, o.uvs, o.sd, o.idx); return { sky: end(sky), beam: end(beam), spot: end(spot) };
}
/** The day over the hole, its broken edge, the shaft of light with ash in it, and the patch where it lands. */
export function holeSkin(what: 'sky' | 'beam' | 'spot'): THREE.MeshBasicNodeMaterial {
  const add = what !== 'sky', m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, ...(add ? { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false } : {}) }), u = uv(), mac = macroTexture(), sd = attribute('aSeed', 'float'); m.name = { sky: 'Himmelsloch', beam: 'Ascheschacht', spot: 'Lichtfleck' }[what];
  if (what === 'beam') { const fall = texture(mac, vec2(u.x.mul(2).add(sd), u.y.mul(0.5).add(time.mul(0.045)))).g, thread = texture(mac, vec2(u.x.mul(6).add(sd.mul(3)), u.y.mul(0.21).add(time.mul(0.02)))).r, rim = pow(abs(dot(normalView, positionViewDirection)), 2.3); m.colorNode = vec4(vec3(0.72, 0.62, 0.52).mul(smoothstep(0.36, 0.8, fall.mul(0.6).add(thread.mul(0.5)))).mul(u.y.mul(0.8).add(0.2)).mul(rim).mul(DAYLIGHT.mul(DAYLIGHT)).mul(0.21), 1); return m; }
  const p = u.sub(0.5).mul(2), r = p.length().add(texture(mac, p.mul(0.33).add(sd.mul(7))).r.sub(0.5).mul(0.62)).add(texture(mac, p.mul(1.1).add(sd)).b.sub(0.5).mul(0.2));
  if (what === 'spot') { m.colorNode = vec4(vec3(0.34, 0.3, 0.262).mul(oneMinus(smoothstep(0.25, 0.98, r))).mul(texture(mac, positionWorld.xz.mul(1 / 3)).g.mul(0.7).add(0.5)).mul(DAYLIGHT).mul(0.62), 1); return m; }
  const cloud = texture(mac, p.mul(0.21).add(sd).add(time.mul(0.003))).r, day = mix(vec3(0.62, 0.5, 0.39), vec3(1, 0.93, 0.85), cloud).mul(DAYLIGHT).add(vec3(0.014, 0.008, 0.005)); m.maskNode = r.lessThan(0.93); m.colorNode = mix(day, vec3(0.032, 0.029, 0.027).mul(DAYLIGHT.mul(2.4).add(0.25)), smoothstep(0.56, 0.72, r)); return m;
}

// ---------------------------------------------------------------- the cold main
/** samples of the last built tunnel of the road */
export function mainOf(S: Sample[]): [number, number] | null { let run: [number, number] | null = null, a = -1; for (let i = 0; i <= S.length; i++) { const on = i < S.length && S[i].roof > 0 && S[i].tun === 1; if (on && a < 0) a = i; if (!on && a >= 0) { if (i - a > 30) run = [a, i - 1]; a = -1; } } return run; }
const RIME = stuff(0xc9d6de, 0.92, 3), HOAR = stuff(0x93a3ae, 0.82, 0), LEAD = stuff(0x4c5358, 0.6, 1), STRAP = stuff(0x33383c, 0.62, 1);
/** the three pipes on each side: metres over the road, radius, metres beside its edge */
export const PIPES: [number, number, number][] = [[1.75, 0.62, 1.5], [3.75, 0.5, 1.62], [5.45, 0.36, 1.52]];
export interface Stretch { piece: Piece; home: V; lamps: Lamp[]; leaks: Spout[] }
/** 60 m of the main in one mesh, places relative to `home`: pipes on both walls and two ducts under the roof, rime growing on them, cold lamps between. */
export function coldStretch(S: Sample[], from: number, to: number, q: number): Stretch {
  const k = new Works(q, dice(8300 + from)), r = k.dice, mid = S[(from + to) >> 1], home = v3(mid.x, mid.y, mid.z), P = (i: number, lat: number, up: number) => { const s = S[Math.max(0, Math.min(S.length - 1, i))]; return v3(s.x + s.rx * lat, s.y + s.ramp - lat * s.bank + up, s.z + s.rz * lat).sub(home); }, lamps: Lamp[] = [], leaks: Spout[] = [], way = (lat: (s: Sample) => number, up: (s: Sample) => number) => { const p: V[] = []; for (let i = from; i < to; i += 5) p.push(P(i, lat(S[i]), up(S[i]))); p.push(P(to, lat(S[to]), up(S[to]))); return p; };
  const rime = (p: V[], R: number, share: number) => { for (let i = 1; i < p.length; i++) for (let c = 0; c < 2; c++) { if (r() > share) continue; const l = 0.7 + 1.9 * r(), g = R * (1.12 + 0.3 * r()); k.use(r() < 0.6 ? RIME : HOAR); k.aim(p[i - 1].clone().lerp(p[i], (c + 0.2 + 0.6 * r()) / 2), p[i].clone().sub(p[i - 1])); k.turn([[-l, R * 1.01], [-l * 0.55, g * 0.96], [-l * 0.1, g * 1.08], [l * 0.4, g], [l, R * 1.01]], k.fine ? 13 : 8, 0.06, { mod: (th, a, w) => w * (1 + 0.07 * Math.sin(th * 5 + a * 7 + i) + 0.05 * Math.sin(th * 9 - a * 4)) }); k.pop(); } };
  for (const e of [-1, 1]) {
    PIPES.forEach(([up, R, off], n) => { const p = way(s => e * (s.hw + off), () => up); k.line(p, R, n === 1 ? LEAD : HOAR, R * 2, 6); rime(p, R, n === 0 ? 0.85 : 0.6); });
    for (let i = from + 2; i < to; i += 5) { const h = S[i].hw; k.use(STRAP); k.beam(P(i, e * (h + 2.25), 0.4), P(i, e * (h + 2.05), 6.6), 0.24, 0.34); for (const [up, R] of PIPES) k.beam(P(i, e * (h + 2.2), up - R - 0.12), P(i, e * (h + 0.95), up - R - 0.12), 0.18, 0.22); }
    for (let i = from + (e > 0 ? 4 : 9); i < to; i += 11) { const s = S[i], p = P(i, e * (s.hw + 1.25), 7.2), yaw = Math.atan2(-s.rx * e, -s.rz * e); k.lamp(p.x, p.y, p.z, 0.62, COOL, DARK, yaw); lamps.push({ p: P(i, e * (s.hw + 0.6), 7.1), c: [0.5, 0.76, 1], k: 21 }); if (r() < 0.62) leaks.push({ at: P(i + 3, e * (s.hw + 1.1), PIPES[1][0]), way: P(i + 3 + Math.round(3 * r()), e * (s.hw - 3.4), 0.5).sub(P(i + 3, e * (s.hw + 1.1), PIPES[1][0])), from: 0.24, to: 2.3, n: 9, life: 2.6 + r(), seed: r(), thick: 0.42, wild: 0.5 }); }
    // the duct under the roof: its lowest point, rime and all, stays within the 2.6 m that belong to the roof
    const R = 0.84, d = way(() => e * 8.4, s => tunnelCeiling(s, 8.4) - 1.1); k.line(d, R, LEAD, R * 2, 5); rime(d, R, 0.5); k.use(IRON); for (let i = from + 2; i < to; i += 5) { const y = tunnelCeiling(S[i], 8.4); k.beam(P(i, e * 8.4, y - 0.8), P(i, e * 8.4, y + 0.9), 0.24, 0.24); }
  } return { piece: done(k), home, lamps, leaks };
}

export class Aschegrund extends CourseSet {
  private readonly veils: AshVeils | null = null; private readonly belts: BeltWorks;
  constructor(o: Input) {
    super(o, 'Aschegrund'); const { td, swell } = o, S = td.main.samples, fine = this.q > 0.5, add = (g: THREE.BufferGeometry, m: THREE.Material, name: string, order = 0) => { const x = new THREE.Mesh(this.keep(g), this.keep(m)); x.name = name; x.renderOrder = order; this.group.add(x); return x; };
    this.belts = this.keep(new BeltWorks(sitesOf(td, o.heightAt), o.skins, this.q)); this.group.add(this.belts.group);
    const run = tubeOf(S); if (run) {
      const falls = apart(td, fallsOf(S, run, fine ? 17 : 10), swell); add(fallSheets(S, falls, 1, 0.36, swell, fine), meltfallSkin(), 'Schmelzfall'); add(gutters(S, falls), meltfallSkin(), 'Schmelzrinne'); add(fallSheets(S, falls, 2.9, 0.12, swell, fine), meltfallGlow(), 'Schmelzschein', 4);
      const foot = (f: Fall) => vaultAt(S, f.mid, f.side, 0, 0.02, 0.6, swell), glow = falls.map(f => ({ p: [foot(f), vaultAt(S, f.mid, f.side, 0, f.top * 0.5, 0.6, swell)], across: [], wide: [0.5 + 0.2 * f.wide], way: [], seed: f.seed })); if (o.dust) add(lightSheet(S, run, glow, fine), tubeLight(o.floor, { steady: true }), 'Röhrenlicht', 2);
      add(spoutGeometry(falls.map((f): Spout => ({ at: foot(f).add(v3(0, 0.3, 0)), way: v3(0, 9 + 4 * f.seed, 0), from: 1, to: 4.6, n: 7, life: 4.4, seed: f.seed, thick: 0.3, wild: 1.2 }))), plumeSkin({ tint: [0.2, 0.19, 0.18], glow: [0.5, 0.13, 0.02], root: 3, inside: 0.05 }, 'Schmelzdunst'), 'Schmelzdunst', 6);
      const h = holeMeshes(S, holesOf(S, run, 4), swell); add(h.sky, holeSkin('sky'), 'Himmelsloch'); add(h.beam, holeSkin('beam'), 'Ascheschacht', 5); add(h.spot, holeSkin('spot'), 'Lichtfleck', 3);
    }
    const main = mainOf(S); if (main) {
      const lit = this.keep(lampLit(o.skins.solid, 'beacon', 'Kühlstrang bei Lampenlicht')), leaks: Spout[] = []; for (let a = main[0] + 1; a < main[1] - 6; a += 30) { const c = coldStretch(S, a, Math.min(main[1] - 1, a + 30), this.q), g = new THREE.Group(); g.position.copy(c.home); this.group.add(g); this.solid(bakeLamps(c.piece.solid, c.lamps, 24), lit, g, 'Kühlstrang'); c.piece.cloth?.dispose(); for (const l of c.leaks) leaks.push({ ...l, at: l.at.clone().add(c.home) }); }
      if (leaks.length) add(spoutGeometry(leaks), plumeSkin({ tint: [0.8, 0.88, 0.94], inside: 0.1 }, 'Kältedampf'), 'Kältedampf', 6); if (o.dust) add(lightSheet(S, main, [], fine), tubeLight(o.floor, { steady: true, lamp: [0.34, 0.5, 0.66], keep: 0.07 }), 'Kühllicht', 2);
    }
    if (o.dust) { this.veils = this.keep(new AshVeils()); this.group.add(this.veils.mesh); } this.update(0);
  }
  override update(t: number, eye?: THREE.Vector3, pods?: { pos: THREE.Vector3; dead: number }[]) { super.update(t, eye, pods); this.belts.update(t); this.veils?.update(t); }
}
