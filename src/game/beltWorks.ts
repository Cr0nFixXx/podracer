// ===== The long belt: a works on the horizon that nobody switched off (plan step 2NB, Aschefall-Sprint) =====
// A casting tower of seven tiers lets glowing blocks out on to a belt on stilts, the belt carries them over the valley to a press, two cranes with
// long arms swing over it, three stacks smoke. Everything runs by the clock of the world, for nobody. No window anywhere (the language of this
// planet). Made to be seen from 300 … 1100 m: few large shapes with an outline of their own. Looks only, far from every road.
// Frame of a site: +x along the belt, y = 0 the top of its footing.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { dice, type BuildingSet } from './buildings';
import { stuff } from './buildings/kit';
import { ALARM, DARK, GAP, IRON, Works } from './buildings/parts';
import { done, type Piece } from './buildings/pieces';
import { billetSkin } from './foundryLand';
import { plumeSkin, spoutGeometry, type Spout } from './render/plumes';
import { uniform } from './render/shared';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { attribute, cameraProjectionMatrix, cameraViewMatrix, exp, max, oneMinus, smoothstep, uv, vec3, vec4 } = TSL;
type V = THREE.Vector3;
const PI = Math.PI, v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const FIRED = stuff(0x8d867d, 0.72, 0), FADED = stuff(0x766f68, 0.76, 0), SCORCH = stuff(0x4d4844, 0.82, 0), STONE = stuff(0x3f3c39, 0.92, 2), PLATE = stuff(0x5a544f, 0.6, 1);

export interface BeltSite { x: number; y: number; z: number; yaw: number; size: number }
/** The belt from the tower to the press, and what a site of size 1 covers: metres from its middle along the belt and across it. */
export const BELT: { a: V; b: V } = { a: v3(-78, 41, 0), b: v3(85, 51, 0) }, LONG = 128, DEEP = 58;
const TOWER = -99, HALL = 102, CRANES: [number, number][] = [[-34, 40], [36, -42]], MAST = 70, STACKS: [number, number, number, number][] = [[-58, -34, 3.7, 76], [-43, -43, 3.1, 95], [-73, -42, 2.7, 58]], ROOF = 44, PRESS = { x: 92, low: 49.4, high: 68 };
const BLOCKS = 15;

/** One arm of a crane: `yaw` rad from the axis across the belt, `out` = metres the trolley has run out, `drop` = length of its rope. */
export function armAt(t: number, seed: number): { yaw: number; out: number; drop: number } { const a = t / 19 + seed * PI * 2; return { yaw: 1.2 * Math.sin(a), out: 34 + 17 * Math.sin(a * 1.7 + 1), drop: 20 + 10 * Math.sin(a * 2.3) }; }
/** The press, one stroke in 5.6 s: it falls, rests on the block, rises slowly. `up` 0 … 1, `hit` = the flash of the blow, 0 … 1. */
export const STROKE = 5.6;
export function ramAt(t: number): { up: number; hit: number } { const u = ((t / STROKE) % 1 + 1) % 1; if (u < 0.09) return { up: 1 - (u / 0.09) ** 2, hit: 0 }; const c = Math.min(1, Math.max(0, (u - 0.3) / 0.6)); return { up: c * c * (3 - 2 * c), hit: Math.exp(-(u - 0.09) * 15) }; }

/** tiles of one firing: never more than six per cent apart (2NT: three far tones by chance made a chessboard) */
const TILES = [stuff(0x847d75, 0.72, 0), stuff(0x8d867d, 0.72, 0), stuff(0x948c83, 0.72, 0)];
/** A block clad in fired tiles, `nc` × `nr` on a side; some have come off. Soot climbs from below, all across the joints. */
function tiled(k: Works, x: number, y: number, z: number, w: number, h: number, d: number, nc: number, nr: number, soot: number) {
  k.use(SCORCH); k.block(x, y, z, w - 0.9, h, d - 0.9, 0.12);
  for (const [len, dep, turn] of [[w, d, 0], [w, d, PI], [d, w, PI / 2], [d, w, -PI / 2]]) { k.at(x, y, z, 0, turn, 0); for (let j = 0; j < nr; j++) for (let i = 0; i < nc; i++) { const c = k.dice(); if (c < 0.05) continue; const rise = (j + 0.5) / nr, stain = Math.max(0, soot * (1.15 - rise * 1.5) + 0.3 * Math.sin(i * 0.9 + turn * 3 + y * 0.1) * soot); k.use(TILES[Math.floor(c * 97) % 3], 0, Math.min(0.85, stain)); k.at(-len / 2 + ((i + 0.5) * len) / nc, ((j + 0.5) * h) / nr, dep / 2 - 0.25 + 0.16 * k.dice()); k.plate(len / nc - 0.18, h / nr - 0.18, 0.5, 0.05); k.pop(); } k.pop(); }
}
function body(q: number): Piece {
  const k = new Works(q, dice(8801)), f = k.fine, { a, b } = BELT, at = (t: number, y = 0, z = 0) => a.clone().lerp(b, t).add(v3(0, y, z)), N = 6;
  k.use(STONE); k.block(TOWER, -46, 0, 47, 47.2, 47, 0.4); k.block(HALL, -46, 0, 52, 47.2, 46, 0.4);
  // the casting tower
  for (let t = 0; t < 7; t++) { const w = 38 - t * 3.1; tiled(k, TOWER, 1 + t * 12, 0, w, 11.7, w, f ? 11 : 4, f ? 4 : 2, t < 2 ? 0.7 : 0.25); k.use(DARK); k.block(TOWER, 12.3 + t * 12, 0, w - 1.4, 0.7, w - 1.4, 0.06); if (f) for (const e of [-1, 1]) { k.use(IRON); k.beam(v3(TOWER + (e * w) / 2, 1 + t * 12, w / 2 + 0.3), v3(TOWER + (e * w) / 2 - e * 1.5, 13 + t * 12, w / 2 - 1.2), 0.5, 0.7); } }
  k.use(SCORCH); k.block(TOWER, 85, 0, 13, 6, 13, 0.3); k.lamp(TOWER, 92.4, 0, 1.3, ALARM, DARK, 0); k.use(GAP); k.block(a.x - 3.4, a.y - 3.2, 0, 3.6, 8.2, 9.4, 0.12); k.use(IRON); for (const e of [-1, 1]) k.block(a.x - 2.4, a.y - 4, e * 5.6, 3, 10.4, 1.7, 0.12); k.block(a.x - 2.4, a.y + 5.2, 0, 3, 1.6, 13, 0.12);
  // the belt on its stilts, a hood of tiles over it that has holes by now
  for (const e of [-1, 1]) k.truss(at(0, -2.7, e * 4.1), at(1, -2.7, e * 4.1), 4.6, 1.3, 0.24, f ? 17 : 9, PLATE, IRON); k.use(DARK); k.beam(at(0, 0), at(1, 0), 7, 0.5); for (let i = 1; i < 15; i++) k.beam(at(i / 15, -4.6, -4.4), at(i / 15, -4.6, 4.4), 0.4, 0.5);
  for (let i = 0; i <= N; i++) { const p = at((i + 0.18) / (N + 0.36)); k.use(IRON); for (const e of [-1, 1]) { k.beam(v3(p.x, p.y - 4.8, e * 3.6), v3(p.x, -46, e * 15), 1.2, 1.7); for (const y of [0.34, 0.68]) if (e > 0) { const z = 3.6 + 11.4 * y * 0.9, Y = p.y - 4.8 - (p.y + 41) * y; k.beam(v3(p.x, Y, -z), v3(p.x, Y, z), 0.6, 0.8); } } }
  const n = f ? 44 : 22, step = 1 / n; for (let i = 0; i < n; i++) for (const e of [-1, 1]) { if (k.dice() < 0.16) continue; k.use(k.dice() < 0.55 ? FADED : FIRED); const p = at((i + 0.5) * step, 5.7, e * 2.3); k.at(p.x, p.y, p.z, e * 0.62, 0, Math.atan2(b.y - a.y, b.x - a.x)); k.box((b.x - a.x) * step - 0.16, 0.34, 4.9, 0.05, 1); k.pop(); if (i % 4 === 0) { k.use(IRON); k.beam(at((i + 0.02) * step, -0.4, e * 4.2), at((i + 0.02) * step, 4.5, e * 4.2), 0.34, 0.34); } }
  // the hall and the frame of the press on its roof
  tiled(k, HALL, 1, 0, 46, ROOF - 1, 40, f ? 14 : 5, f ? 13 : 4, 0.6); tiled(k, HALL + 12, ROOF, 0, 21, 13, 27, f ? 7 : 2, f ? 4 : 2, 0.2); k.use(IRON); for (const e of [-1, 1]) for (const z of [-20.4, 20.4]) k.block(HALL + e * 23.4, 1, z, 1.5, ROOF, 1.5, 0.12); for (const y of [15.4, 30.2, ROOF - 0.4]) k.block(HALL, y, 0, 47.2, 0.8, 41.2, 0.1); /* (a frame of steel holds the tiles) */ k.use(IRON); for (const x of [-7.5, 7.5]) for (const z of [-7, 7]) k.block(PRESS.x + x, ROOF, z, 2.2, 38, 2.2, 0.16); k.use(SCORCH); k.block(PRESS.x, ROOF + 36, 0, 20, 5.4, 18, 0.3); k.block(PRESS.x, ROOF, 0, 12, 4.4, 11, 0.3); for (const z of [-4, 4]) k.vessel(PRESS.x, ROOF + 41, z, 2.1, 7, PLATE, DARK, 2); k.lamp(PRESS.x, ROOF + 49.6, 0, 1.1, ALARM, DARK, 0); k.line([v3(PRESS.x - 14, ROOF + 1, 16), v3(PRESS.x - 14, 34, 22), v3(PRESS.x - 14, 26, 25), v3(PRESS.x - 30, 4, 25)], 0.9, PLATE, 3, 6);
  // masts of the cranes, stacks
  for (const [x, z] of CRANES) { k.truss(v3(x, -46, z), v3(x, MAST - 1, z), 4.6, 4.6, 0.36, f ? 17 : 9, PLATE, IRON); k.use(DARK); k.up(x, 0, z); k.turn([[MAST - 2, 0.4], [MAST - 2, 3.4], [MAST, 3.7], [MAST, 0.4]], 22, 0.1); k.pop(); k.use(STONE); k.block(x, -46, z, 11, 46.8, 11, 0.3); }
  for (const [x, z, r, h] of STACKS) { k.use(STONE); k.up(x, 0, z); k.turn([[-46, r * 1.9], [1, r * 1.8], [1, r * 1.3]], 26, 0.1); k.use(FADED); k.turn([[1, r * 1.28], [h * 0.45, r], [h, r * 0.86], [h, r * 0.6], [h - 5, r * 0.58]], f ? 34 : 18, 0.06); for (let i = 0; i < 5; i++) { const y = h * (0.16 + 0.19 * i), w = r * (1.24 - 0.38 * (0.16 + 0.19 * i)); k.use(i % 2 ? SCORCH : FIRED); k.turn([[y, w], [y, w + 0.34], [y + 3.2, w + 0.3], [y + 3.2, w - 0.05]], f ? 34 : 18, 0.05); } k.pop(); k.lamp(x, h + 1.2, z, 0.8, ALARM, DARK, 0); } return done(k);
}
/** The arm of a crane, the middle of its turntable at 0. */
function arm(q: number): Piece {
  const k = new Works(q, dice(8802)); k.truss(v3(-21, 2.6, 0), v3(61, 2.6, 0), 3.2, 2.6, 0.24, k.fine ? 17 : 9, PLATE, IRON); k.truss(v3(0, 1, 0), v3(0, 16, 0), 2.1, 2.1, 0.2, 3, PLATE, IRON); k.use(IRON); for (const [x, y] of [[46, 4.2], [24, 4.2], [-19, 4.2]]) k.bar(v3(0, 16, 0), v3(x, y, 0), 0.17, 6);
  k.use(SCORCH); k.block(-18.5, -2.4, 0, 6, 5, 4.6, 0.2); k.use(FADED); k.block(4.2, -2.4, 2.4, 4, 3.4, 2.6, 0.12); k.use(GAP); k.block(4.2, -1.2, 3.72, 2.6, 0.5, 0.1, 0.03); k.lamp(60.5, 5.2, 0, 0.9, ALARM, DARK, 0); return done(k);
}
function ram(q: number): Piece { const k = new Works(q, dice(8803)); k.use(IRON); k.block(0, 0, 0, 12.2, 5.4, 11, 0.3); k.use(SCORCH); k.block(0, 5.4, 0, 7, 3, 7, 0.2); k.use(PLATE); for (const z of [-3.2, 3.2]) k.block(0, 8.4, z, 1.6, 20, 1.6, 0.1); return done(k); }

const HIT = uniform(0);
/** The flash of the blow in the smoke: a soft disc that faces the eye. */
export function blowGlow(): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), r = uv().sub(0.5).mul(2).length(); m.name = 'Pressenglut'; m.vertexNode = cameraProjectionMatrix.mul(cameraViewMatrix.mul(vec4(attribute('aHome', 'vec3'), 1)).add(vec4(uv().sub(0.5).mul(2).mul(attribute('aWide', 'float')), 0, 0)));
  m.colorNode = vec4(vec3(1, 0.4, 0.1).mul(max(exp(r.mul(-3.6)).sub(0.028), 0)).mul(oneMinus(smoothstep(0.7, 1, r))).mul(HIT.mul(1.1).add(0.1)), 1); return m;
}

export class BeltWorks {
  readonly group = new THREE.Group(); private readonly gone: { dispose(): void }[] = []; private readonly home: THREE.Matrix4[]; private readonly arms: THREE.InstancedMesh; private readonly ropes: THREE.InstancedMesh; private readonly loads: THREE.InstancedMesh; private readonly rams: THREE.InstancedMesh; private readonly m = new THREE.Matrix4(); private readonly q = new THREE.Quaternion();
  constructor(readonly sites: BeltSite[], skins: BuildingSet, q: number) {
    this.group.name = 'Bandwerk'; const Y = v3(0, 1, 0), keep = <T extends { dispose(): void }>(d: T): T => { this.gone.push(d); return d; }; this.home = sites.map(s => new THREE.Matrix4().compose(v3(s.x, s.y, s.z), new THREE.Quaternion().setFromAxisAngle(Y, s.yaw), v3(s.size, s.size, s.size)));
    const many = (geo: THREE.BufferGeometry, mat: THREE.Material, n: number, name: string, casts = true) => { const im = new THREE.InstancedMesh(keep(geo), mat, n); im.name = name; im.castShadow = im.receiveShadow = casts; im.frustumCulled = false; keep(im); this.group.add(im); return im; }, only = (p: Piece) => { p.cloth?.dispose(); return p.solid; };
    const b = many(only(body(q)), skins.solid, sites.length, 'Bandwerk'); this.home.forEach((h, i) => b.setMatrixAt(i, h)); b.computeBoundingSphere(); b.frustumCulled = true;
    this.arms = many(only(arm(q)), skins.solid, sites.length * 2, 'Drehkran'); this.rams = many(only(ram(q)), skins.solid, sites.length, 'Presse'); const line = new Works(0.3, dice(1)); line.use(DARK); line.block(0, -1, 0, 0.5, 1, 0.5, 0.02); this.ropes = many(only(done(line)), skins.solid, sites.length * 2, 'Kranseil', false);
    this.loads = many(new THREE.BoxGeometry(4.4, 2.5, 3.2), keep(billetSkin()), sites.length * (BLOCKS + 3), 'Bandgut', false);
    const smoke: Spout[] = [], P = (h: THREE.Matrix4, x: number, y: number, z: number) => v3(x, y, z).applyMatrix4(h); this.home.forEach((h, i) => STACKS.forEach(([x, z, r, top], j) => smoke.push({ at: P(h, x, top, z), way: v3(0, (52 + 14 * j) * sites[i].size, 0), from: r * 1.1 * sites[i].size, to: (20 + 4 * j) * sites[i].size, n: 17, life: 21, seed: (i * 0.37 + j * 0.61) % 1, thick: 0.5, wild: 6 })));
    const s = new THREE.Mesh(keep(spoutGeometry(smoke)), keep(plumeSkin({ tint: [0.15, 0.142, 0.135], glow: [0.1, 0.03, 0.006], root: 7, drift: 64 }, 'Schlotrauch'))); s.name = 'Schlotrauch'; s.renderOrder = 6; this.group.add(s);
    const g = keep(new THREE.BufferGeometry()), at: number[] = [], wide: number[] = [], uvs: number[] = [], idx: number[] = []; this.home.forEach((h, i) => { for (const [x, y, w] of [[PRESS.x, PRESS.low, 34], [BELT.a.x, BELT.a.y + 1, 13]]) { const p = P(h, x, y, 0), k = at.length / 3; for (let c = 0; c < 4; c++) { at.push(p.x, p.y, p.z); wide.push(w * sites[i].size); uvs.push(c & 1, c >> 1); } idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }); for (const [name, data, w] of [['position', at, 3], ['aHome', at, 3], ['aWide', wide, 1], ['uv', uvs, 2]] as const) g.setAttribute(name, new THREE.Float32BufferAttribute(data, w)); g.setIndex(idx);
    const glow = new THREE.Mesh(g, keep(blowGlow())); glow.name = 'Pressenglut'; glow.frustumCulled = false; glow.renderOrder = 5; this.group.add(glow); this.update(0);
  }
  update(t: number) {
    const { m, q } = this, Y = v3(0, 1, 0), p = v3(), one = v3(1, 1, 1), s = v3(), { a, b } = BELT, press = ramAt(t); HIT.value = press.hit; let n = 0;
    this.home.forEach((h, i) => {
      // (the way the blocks run is the same on every site: one belt, seen from three sides)
      for (let k = 0; k < BLOCKS; k++) { const f = (((k + t * 0.29) / BLOCKS) % 1 + 1) % 1; p.lerpVectors(a, b, f); p.y += 1.6; this.loads.setMatrixAt(n++, m.compose(p, q.identity(), one).premultiply(h)); }
      this.rams.setMatrixAt(i, m.compose(p.set(PRESS.x, PRESS.low + 2 + (PRESS.high - PRESS.low - 2) * press.up * 0.62, 0), q.identity(), one).premultiply(h)); this.loads.setMatrixAt(n++, m.compose(p.set(PRESS.x, PRESS.low - 0.2, 0), q.identity(), s.set(1.5, press.up < 0.3 ? 0.7 : 1, 1.6)).premultiply(h));
      CRANES.forEach(([x, z], c) => { const e = armAt(t, (i * 0.31 + c * 0.47) % 1), yaw = (z > 0 ? PI / 2 : -PI / 2) + e.yaw, k = i * 2 + c; q.setFromAxisAngle(Y, yaw); this.arms.setMatrixAt(k, m.compose(p.set(x, MAST, z), q, one).premultiply(h)); p.set(x + Math.cos(yaw) * e.out, MAST + 1, z - Math.sin(yaw) * e.out); this.ropes.setMatrixAt(k, m.compose(p, q, s.set(1, e.drop, 1)).premultiply(h)); p.y -= e.drop + 1; this.loads.setMatrixAt(n++, m.compose(p, q, one).premultiply(h)); });
    });
    for (const im of [this.arms, this.ropes, this.loads, this.rams]) im.instanceMatrix.needsUpdate = true;
  }
  dispose() { for (const d of this.gone) d.dispose(); this.group.removeFromParent(); }
}
