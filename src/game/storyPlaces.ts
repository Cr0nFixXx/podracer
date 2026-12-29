// ===== Places where something has happened (plan step 2D, 2026-12-26) =====
// Builds what `storySites.ts` has placed. Every design is this game's own; the crash sites are made of its own racers, taken apart. One mesh
// per place with colour, metal, gloss and glow in its corners, one material per world: it rusts, runs and – the rule of the plan – whatever
// has lain for long is grown over: sand, snow, ash or moss lies on top of it and has gathered at its foot. Look only, nothing is solid.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { PODS, type ThemeDef } from './data';
import { assembleRival } from './podAssembly';
import { LITTER_VIEW, type LitterSpot } from './litter';
import { STORY_SCALE, type StorySite } from './storySites';
import { detailNormalTexture, macroTexture } from './textures';
import { mulberry32 } from './trackBuilder';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { abs, attribute, clamp, faceDirection, float, max, mix, normalWorldGeometry, normalize, oneMinus, positionWorld, select, smoothstep, texture, transformNormalToView, vec2, vec3 } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
type Land = (x: number, z: number) => number;

interface Look { /** what gathers on it: colour, how much on top, how high at the foot (m) */ cover: string; top: number; foot: number; rust: number; paint: string[]; cloth: string[]; stone: string; lamp: string; /** what a burst pipe has left behind */ stain: string; /** timber the water has carried */ wood?: string }
const LOOKS: Record<string, Look> = {
  desert: { cover: '#b39d7d', top: 0.62, foot: 0.8, rust: 0.75, paint: ['#8f8374', '#7a5b45', '#5c676c', '#a08a60'], cloth: ['#9c5232', '#c2ae88', '#5b6d76'], stone: '#9c8770', lamp: '#ffc27a', stain: '#6d5b44' },
  mesa: { cover: '#a2866e', top: 0.6, foot: 0.8, rust: 0.8, paint: ['#8a7f72', '#74523d', '#606a6b', '#9c8258'], cloth: ['#8f4a30', '#bca782', '#4f6570'], stone: '#80685a', lamp: '#ffc27a', stain: '#5e4a3a' },
  ice: { cover: '#e6edf4', top: 1, foot: 1.1, rust: 0.25, paint: ['#a84f2d', '#8c969d', '#4e5a62', '#b8963e'], cloth: ['#a8472a', '#cfcbbf', '#3f5a6e'], stone: '#7b8793', lamp: '#ffd9a0', stain: '#bcd3e2' },
  malastare: { cover: '#4f5a35', top: 0.6, foot: 0.75, rust: 0.95, paint: ['#7a8450', '#6b5a40', '#565e5c', '#93803e'], cloth: ['#8b7f3d', '#a39a80', '#4f5c4d'], stone: '#6e6d5c', lamp: '#d9ff8a', stain: '#a8a23c' },
  lava: { cover: '#2e2926', top: 0.8, foot: 0.7, rust: 0.55, paint: ['#6b6864', '#80552d', '#414448', '#8a7a68'], cloth: ['#6e3a26', '#7d7468', '#3c3f45'], stone: '#3a3431', lamp: '#ff9a4a', stain: '#8a7c3a' },
  jungle: { cover: '#3b5026', top: 0.95, foot: 1.3, rust: 0.9, paint: ['#7b7f66', '#6b5138', '#52605a', '#8b8050'], cloth: ['#7f5a34', '#9b9474', '#3f5b50'], stone: '#6d695b', lamp: '#ffe0a0', stain: '#4a4a2c', wood: '#57452f' },
  aquilaris: { cover: '#b3a180', top: 0.3, foot: 0.6, rust: 0.85, paint: ['#c4c0b4', '#2f5c70', '#9c4630', '#7e8a8c'], cloth: ['#a04a30', '#cbc4ae', '#2f6173'], stone: '#8a8475', lamp: '#ffe2ac', stain: '#6f7c70', wood: '#a3937a' },
  oovo: { cover: '#6f7177', top: 0.85, foot: 0.75, rust: 0, paint: ['#a5a7a9', '#6c7076', '#a8722f', '#54585e'], cloth: ['#a8a6a0', '#7d8086', '#a5652c'], stone: '#5d5f65', lamp: '#cfe4ff', stain: '#8d8f94' },
  crystal: { cover: '#dde5ee', top: 1, foot: 1, rust: 0.12, paint: ['#a84f2c', '#8b949a', '#46525a', '#a58c4c'], cloth: ['#a5482b', '#cdc9be', '#3d566a'], stone: '#8b97a5', lamp: '#ffdca6', stain: '#c3d4e4' },
};
const METAL: Record<string, string> = { dark: '#232936', carbon: '#36373b', copper: '#a8673a', chrome: '#a9b0b6', steel: '#686d78', interior: '#2c2c2e', hazard: '#8a7440' };

/** The one material of all places of a world. `aMat`: metal, gloss, height over the ground (m), glow. `aGlow`: light of the place's own lamps,
 *  worked out per corner when it is built: a real lamp would cost every material in the scene, and at noon nobody sees it anyway. */
function relicMaterial(look: Look): THREE.MeshStandardNodeMaterial {
  const mat = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide }); mat.name = 'story';
  // (the normal of the mesh and never `normalWorld`: that one is made here, see docs/regeln/grafik.md)
  const n: N = normalize(normalWorldGeometry).mul(faceDirection), p = positionWorld, a = attribute('aMat', 'vec4'), lit = attribute('aGlow', 'float'), own = attribute('color', 'vec3'), m = macroTexture();
  const flat = abs(n.y).greaterThan(0.7), east = abs(n.x).greaterThan(abs(n.z)), q = select(flat, p.xz, select(east, p.zy, p.xy)), side = oneMinus(abs(n.y));
  const big = texture(m, q.mul(1 / 6.7)), mid = texture(m, q.mul(1 / 1.7).add(0.37)), run = texture(m, vec2(q.x.mul(0.83), q.y.mul(0.045))).r, grain = texture(detailNormalTexture('grit'), q.mul(1 / 0.9));
  const metal = a.x, rusty = smoothstep(0.5, 0.74, mid.g.mul(0.42).add(big.r.mul(0.3)).add(run.mul(side).mul(0.3))).mul(metal).mul(look.rust);
  const streak = smoothstep(0.5, 0.78, run).mul(side).mul(0.45);
  let col: N = own.mul(mix(float(0.7), float(1.14), big.r)).mul(mix(float(0.86), float(1.1), mid.g)).mul(oneMinus(streak));
  col = mix(col, mix(vec3(0.105, 0.042, 0.018), vec3(0.2, 0.086, 0.033), mid.r), rusty);
  // what the wind brings: on what lies level, and a skirt around the foot that is higher here and lower there
  const skirt = oneMinus(smoothstep(look.foot * 0.25, look.foot, a.z.add(mid.r.sub(0.5).mul(look.foot * 1.1)))), lid = smoothstep(0.42, 0.86, n.y.add(mid.r.sub(0.5).mul(0.5))).mul(look.top);
  const cover = clamp(max(skirt, lid.mul(smoothstep(0.2, 0.62, big.g.add(mid.g.mul(0.3))))), 0, 1).mul(oneMinus(clamp(a.w, 0, 1)));
  const c = new THREE.Color(look.cover);
  mat.colorNode = mix(col, vec3(c.r, c.g, c.b).mul(mix(float(0.78), float(1.1), mid.g)), cover);
  mat.metalnessNode = metal.mul(oneMinus(cover)).mul(oneMinus(rusty.mul(0.85)));
  mat.roughnessNode = clamp(mix(mix(a.y.add(mid.r.sub(0.5).mul(0.3)), float(0.88), rusty), float(0.93), cover), 0.16, 1);
  const lamp = new THREE.Color(look.lamp);
  mat.emissiveNode = own.mul(a.w).mul(3.2).add(mix(col, vec3(c.r, c.g, c.b), cover).mul(vec3(lamp.r, lamp.g, lamp.b)).mul(lit));
  const g = grain.xy.mul(2).sub(1).mul(mix(float(0.34), float(0.7), max(cover, rusty)));
  mat.normalNode = transformNormalToView(normalize(n.add(select(flat, vec3(g.x, 0, g.y), select(east, vec3(0, g.y, g.x), vec3(g.x, g.y, 0))))));
  return mat;
}

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const wave = (x: number, y: number, z: number) => Math.sin(x * 1.7 + z * 0.9) * Math.cos(y * 1.3 - x * 0.6) * 0.6 + Math.sin(z * 3.1 + y * 2.3 + x * 1.1) * 0.4;
type Finish = readonly [metal: number, rough: number, glow?: number];
const STEEL: Finish = [0.85, 0.46], PAINT: Finish = [0.35, 0.58], DULL: Finish = [0, 0.92], CLOTH: Finish = [0, 0.96], RUBBER: Finish = [0, 0.8], LAMP: Finish = [0, 0.5, 1];

/** One mesh at a place. An instanced one of a single instance: that is what the view distance and the shadow switch of the decor work with. */
function single(g: THREE.BufferGeometry, mat: THREE.Material, name: string, at: { x: number; y: number; z: number }): THREE.InstancedMesh {
  const m = new THREE.InstancedMesh(g, mat, 1); m.setMatrixAt(0, new THREE.Matrix4().makeTranslation(at.x, at.y, at.z)); m.name = name; m.receiveShadow = true; m.computeBoundingBox(); m.computeBoundingSphere(); return m;
}

/** Everything of one place in one mesh. Local axes: +z = the way the pods fly, +x × `road` = towards the road, y = over the ground. */
class Place {
  private readonly lamps: THREE.Vector4[] = []; private pos: number[] = []; private nor: number[] = []; private col: number[] = []; private mat: number[] = []; private idx: number[] = [];
  readonly turn: THREE.Matrix4; readonly road: number; readonly R: () => number; /** metres of the world per unit here */ readonly k: number;
  constructor(readonly s: StorySite, private land: Land, readonly look: Look, /** share of the small things, 0.4 … 1 */ readonly detail: number, scale?: number) { this.k = scale ?? STORY_SCALE[s.kind] ?? 1; this.turn = new THREE.Matrix4().makeRotationY(s.yaw).scale(new THREE.Vector3(this.k, this.k, this.k)); this.road = s.side; this.R = mulberry32(s.seed); }
  /** height of the ground over the middle of the place */
  ground(x: number, z: number): number { const c = Math.cos(this.s.yaw) * this.k, n = Math.sin(this.s.yaw) * this.k; return (this.land(this.s.x + x * c + z * n, this.s.z - x * n + z * c) - this.s.y) / this.k; }
  pick<T>(l: readonly T[]): T { return l[Math.floor(this.R() * l.length) % l.length]; }
  get paint() { return this.pick(this.look.paint); }
  /** a place and a turn; `seat`: y counts from the ground right there */
  at(x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx, seat = true): THREE.Matrix4 { return new THREE.Matrix4().compose(V(x, y + (seat ? this.ground(x, z) : 0), z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), V(sx, sy, sz)); }
  add(g: THREE.BufferGeometry, m: THREE.Matrix4, color: string, f: Finish, bend?: (v: THREE.Vector3) => void): void {
    if (bend) { const q = g.attributes.position as THREE.BufferAttribute, v = V(); for (let i = 0; i < q.count; i++) { bend(v.fromBufferAttribute(q, i)); q.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); }
    if (!g.attributes.normal) g.computeVertexNormals();
    const w = this.turn.clone().multiply(m), nm = new THREE.Matrix3().getNormalMatrix(w), p = g.attributes.position, n = g.attributes.normal, own = g.attributes.color, base = this.pos.length / 3, v = V(), c = new THREE.Color(color);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(w); this.pos.push(v.x, v.y, v.z); const low = v.y - (this.land(this.s.x + v.x, this.s.z + v.z) - this.s.y);
      v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); this.nor.push(v.x, v.y, v.z); this.mat.push(f[0], f[1], Math.min(20, low), f[2] ?? 0);
      if (own) this.col.push(own.getX(i), own.getY(i), own.getZ(i)); else this.col.push(c.r, c.g, c.b);
    }
    const flip = w.determinant() < 0, count = g.index?.count ?? p.count, id = (k: number) => base + (g.index ? g.index.getX(k) : k);
    for (let k = 0; k < count; k += 3) this.idx.push(id(k), id(k + (flip ? 2 : 1)), id(k + (flip ? 1 : 2)));
    g.dispose();
  }
  box(w: number, h: number, d: number, m: THREE.Matrix4, color: string, f: Finish = PAINT, r = 0.06) { this.add(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w * 0.45, h * 0.45, d * 0.45)), m, color, f); }
  drum(r0: number, r1: number, h: number, m: THREE.Matrix4, color: string, f: Finish = STEEL, seg = 16, open = false) { this.add(new THREE.CylinderGeometry(r1, r0, h, seg, 1, open), m, color, f); }
  /** a round bar between two points; `seat` = both heights count from the ground */
  bar(a: THREE.Vector3, b: THREE.Vector3, r: number, color: string, f: Finish = STEEL, seg = 6, seat = false) {
    if (seat) { a = a.clone(); b = b.clone(); a.y += this.ground(a.x, a.z); b.y += this.ground(b.x, b.z); }
    const d = b.clone().sub(a), l = d.length(); this.add(new THREE.CylinderGeometry(r, r, l, seg, 1), new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.divideScalar(l)), V(1, 1, 1)), color, f);
  }
  /** a rope, cable or bent pipe through points */
  line(pts: THREE.Vector3[], r: number, color: string, f: Finish = RUBBER, steps = pts.length * 5) { this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), steps, r, 6), new THREE.Matrix4(), color, f); }
  /** a sheet of metal, bent and torn off */
  sheet(w: number, d: number, m: THREE.Matrix4, color: string, f: Finish, curl: number) { const k = this.R() * 6; this.add(new THREE.PlaneGeometry(w, d, 5, 5), m, color, f, v => { const rim = Math.abs(v.x) > w * 0.49 || Math.abs(v.y) > d * 0.49, t = rim ? 1 - 0.3 * this.R() ** 2 : 1; v.x *= t; v.y *= t; v.z = curl * (v.x * v.x / w - v.y * 0.3) + wave(v.x * 2 + k, v.y * 2, k) * 0.06 * w; v.x += wave(v.y * 3, k, 1) * 0.07 * w; }); }
  /** a splinter: five to seven corners at uneven distances, folded once */
  torn(L: number, narrow: number, m: THREE.Matrix4, color: string, f: Finish) { const n = 5 + Math.floor(this.R() * 3), pos = [0, 0, 0], idx: number[] = [], fold = 0.25 + 0.5 * this.R(); for (let k = 0; k < n; k++) { const a = (k + 0.35 * this.R()) / n * Math.PI * 2, d = L * (0.24 + 0.28 * this.R()), x = Math.cos(a) * d, y = Math.sin(a) * d * narrow; pos.push(x, y, Math.abs(x) * fold); idx.push(0, 1 + k, 1 + (k + 1) % n); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); this.add(g, m, color, f); }
  /** cloth that hangs from its upper edge, `sag` = how far that edge dips */
  cloth(w: number, h: number, m: THREE.Matrix4, color: string, sag = 0.1) { const k = this.R() * 9; this.add(new THREE.PlaneGeometry(w, h, 14, 8), m, color, CLOTH, v => { const t = v.x / w + 0.5, u = 0.5 - v.y / h; v.z = Math.sin(t * 19 + k + u * 1.4) * 0.07 * (0.3 + u) * Math.min(1.6, w) + u * u * 0.12; v.y -= sag * 4 * t * (1 - t) + (u > 0.95 ? wave(t * 8, k, 0) * 0.09 * h : 0); }); }
  /** a lamp and the light it throws on the place, `reach` = how far that carries (m) */
  lamp(x: number, y: number, z: number, r = 0.13, seat = false, reach = 4 + r * 22) { const m = this.at(x, y, z, 0, 0, 0, 1, 1, 1, seat), v = V().setFromMatrixPosition(m).applyMatrix4(this.turn); this.lamps.push(new THREE.Vector4(v.x, v.y, v.z, reach)); this.add(new THREE.SphereGeometry(r, 10, 8), m, this.look.lamp, LAMP); }
  crate(x: number, y: number, z: number, w: number, h: number, d: number, ry: number, tilt = 0) { const c = this.paint, m = this.at(x, y + h / 2, z, tilt, ry, tilt * 0.6); this.box(w, h, d, m, c, PAINT, 0.05); for (const k of [-0.33, 0.33]) this.box(w * 1.03, h * 1.03, 0.07, m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, k * d)), '#4b4d50', STEEL, 0.02); }
  barrel(x: number, z: number, lying = false) { const m = this.at(x, lying ? 0.33 : 0.5, z, lying ? Math.PI / 2 : 0, this.R() * 6, 0), c = this.paint; this.drum(0.34, 0.34, 1, m, c, PAINT, 18); for (const k of [-0.48, -0.16, 0.16, 0.48]) this.drum(0.365, 0.365, 0.05, m.clone().multiply(new THREE.Matrix4().makeTranslation(0, k, 0)), c, STEEL, 18); }
  /** a three-legged lattice tower: foot at the ground, `lean` = how far its tip has been pushed over */
  lattice(x: number, z: number, h: number, foot: number, tip: number, lean: number, color: string, deep = 1.5): (t: number) => THREE.Vector3 {
    const y0 = this.ground(x, z) - deep, a0 = this.R() * 6, dir = this.R() * 6, mid = (t: number) => V(x + Math.cos(dir) * lean * t * t, y0 + (h + deep) * t, z + Math.sin(dir) * lean * t * t), leg = (k: number, t: number) => { const w = foot + (tip - foot) * t, a = a0 + k * Math.PI * 2 / 3; return mid(t).add(V(Math.cos(a) * w, 0, Math.sin(a) * w)); };
    const n = Math.max(6, Math.round((h + deep) / (foot * 1.55))), thick = 0.045 + foot * 0.035;
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const t0 = i / n, t1 = (i + 1) / n; this.bar(leg(k, t0), leg(k, t1), thick, color, STEEL, 7); this.bar(leg(k, t0), leg((k + 1) % 3, t0), thick * 0.55, color, STEEL, 5); if (this.R() > 0.05) this.bar(leg(k, t0), leg((k + (i % 2 ? 1 : 2)) % 3, t1), thick * 0.5, color, STEEL, 5); }
    return mid;
  }
  build(mat: THREE.Material): THREE.InstancedMesh {
    const g = new THREE.BufferGeometry(), n = this.pos.length / 3, glow = new Float32Array(n);
    for (const l of this.lamps) for (let i = 0; i < n; i++) { const x = l.x - this.pos[i * 3], y = l.y - this.pos[i * 3 + 1], z = l.z - this.pos[i * 3 + 2], d = Math.hypot(x, y, z) + 0.2, u = d / l.w; if (u > 1) continue; const face = (x * this.nor[i * 3] + y * this.nor[i * 3 + 1] + z * this.nor[i * 3 + 2]) / d; glow[i] += Math.max(0, 0.25 + 0.75 * face) * (1 - u * u) ** 2 * 1.5; }
    g.setAttribute('aGlow', new THREE.BufferAttribute(glow, 1)); g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3)); g.setAttribute('aMat', new THREE.Float32BufferAttribute(this.mat, 4)); g.setIndex(this.idx);
    const m = single(g, mat, `story ${this.s.kind}`, this.s); m.castShadow = true; return m;
  }
}

/** Loose earth that has been moved: a grid on the drawn land in the picture of the ground beside the road (`aFade`, materials.ts). */
type Earth = (x0: number, x1: number, z0: number, z1: number, cell: number, rise: (x: number, z: number) => [height: number, share: number, /** burnt black, 0 … 1 */ burnt?: number]) => void;
/** Soot on whatever ground there is. Seen only, it neither hides nor holds anything: what lies under it keeps its relief. */
function sootMaterial(): THREE.MeshStandardNodeMaterial {
  const mat = new THREE.MeshStandardNodeMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }); mat.name = 'story soot';
  const p = positionWorld, m = macroTexture(), n = texture(m, p.xz.mul(1 / 3.1)), k = texture(m, p.xz.mul(1 / 0.83).add(0.4));
  mat.colorNode = vec3(0.012, 0.0105, 0.0095).mul(k.r.add(0.6)); mat.roughnessNode = float(0.97); mat.metalnessNode = float(0);
  mat.opacityNode = smoothstep(0.22, 0.78, attribute('aFade', 'float').mul(1.5).sub(oneMinus(n.g.mul(0.62).add(k.g.mul(0.38))).mul(0.62))).mul(0.9);
  return mat;
}

// ---- the places -------------------------------------------------------------------------------------------------------------------------

/** one of the game's own racers, come down hard: a furrow, three parts of it, and a fan of splinters the way it was flying */
function crash(p: Place, earth: Earth) {
  const { R } = p, def = PODS[Math.floor(R() * PODS.length)], a = assembleRival(def, 14, 'goggles', def.colors), k0 = R() * 20;
  const part = (from: Map<string, THREE.BufferGeometry>, m: THREE.Matrix4, z0: number, z1: number, soot: number) => {
    for (const [key, src] of from) {
      if (/glow|glass|suit|leather|skin|visor/.test(key)) continue; const g = src.clone(), q = g.attributes.position, idx: number[] = [], n = g.index?.count ?? q.count, id = (i: number) => (g.index ? g.index.getX(i) : i);
      for (let i = 0; i < n; i += 3) { const t = [id(i), id(i + 1), id(i + 2)]; if (t.every(j => q.getZ(j) > z0 && q.getZ(j) < z1 && Math.abs(q.getX(j)) < 2.2)) idx.push(...t); }
      if (!idx.length) { g.dispose(); continue; } g.setIndex(idx); g.morphAttributes = {}; const c = g.attributes.color as THREE.BufferAttribute | undefined; if (c) for (let i = 0; i < c.count; i++) { const s = 1 - soot * (0.5 + 0.5 * wave(q.getX(i) + k0, q.getY(i), q.getZ(i))); c.setXYZ(i, c.getX(i) * s, c.getY(i) * s, c.getZ(i) * s); }
      // crumpled: the front third is pushed in, dents all over
      p.add(g, m, METAL[key] ?? '#626a70', key === 'hull' ? PAINT : STEEL, v => { const t = Math.max(0, (v.z - (z0 + (z1 - z0) * 0.62)) / (z1 - z0)); v.z -= t * t * 3.2; v.x += wave(v.x * 1.4 + k0, v.y * 1.4, v.z * 1.1) * (0.07 + t * 0.5); v.y += wave(v.y * 1.6, v.z * 1.2 + k0, v.x * 1.5) * (0.07 + t * 0.42); });
    }
  };
  const c = a.cockpit.get('hull')!; c.computeBoundingBox(); const b = c.boundingBox!, len = b.max.z - b.min.z, sway = (R() - 0.5) * 0.7, side = R() < 0.5 ? -1 : 1;
  const local = (x: number, y: number, z: number, rx: number, ry: number, rz: number, mz: number) => p.at(x, y, z, rx, ry, rz).multiply(new THREE.Matrix4().makeTranslation(0, 0, -mz));
  part(a.cockpit, local(0, -0.35, 2, 0.13, sway, side * (0.5 + R() * 0.5), (b.min.z + b.max.z) / 2), b.min.z - 0.4, b.max.z + 0.3, 0.35);
  // one engine has bored itself into the ground and stands there, tail up: that is what one sees over the row of rocks. Made a third larger
  // than in the race – the other racers fly past at 110 m/s and 60 m away
  const nose = (m: Map<string, THREE.BufferGeometry>) => { let z = -9; for (const [key, g] of m) if (!/glow|glass/.test(key)) { g.computeBoundingBox(); z = Math.max(z, g.boundingBox!.max.z); } return z; };
  a.banks.forEach((e, k) => {
    if (!k) { const z = nose(e.buckets), steep = 0.86 + R() * 0.2, big = 1.32; part(e.buckets, p.at(-side * 4.4, -1.7, 1.4, steep, sway - side * 0.5, side * (0.1 + R() * 0.2), big).multiply(new THREE.Matrix4().makeTranslation(0, 0, -z)), -9, 9, 0.7); return; }
    part(e.buckets, local(side * (4.6 + R() * 2), 0.5, 8 + R() * 3, -0.12, sway + side * 1.1, 1.6 + R(), 0), -9, 9, 0.6);
  });
  p.line([V(-side * 2.4, 0.5, -1), V(-side * 1.2, 0.2, 0.6), V(-side * 0.4, 0.3, 0.2), V(0, 0.8, 1.4)].map(v => v.setY(v.y + p.ground(v.x, v.z))), 0.06, '#222326'); p.line([V(-side * 2.6, 0.7, 0), V(-side * 3.4, 0.15, 3), V(-side * 1.6, 0.1, 5), V(side * 0.4, 0.1, 4.6)].map(v => v.setY(v.y + p.ground(v.x, v.z))), 0.045, '#5a3a2a');
  for (let i = 0; i < 95 * p.detail; i++) { const d = 2.5 + 21 * Math.pow(R(), 1.5), w = (R() - 0.5) * (0.6 + 0.5 * R()), x = Math.sin(w + sway * 0.6) * d, z = 1 + Math.cos(w) * d, s = 0.1 + 0.75 * Math.pow(R(), 2.6), hue = R() < 0.4 ? def.colors[R() < 0.6 ? 0 : 1] : METAL[p.pick(['steel', 'dark', 'copper', 'chrome'])]; if (R() < 0.75) p.sheet(s, s * (0.4 + R()), p.at(x, s * 0.1, z, -Math.PI / 2 + (R() - 0.5) * 1.3, R() * 6, (R() - 0.5)), hue, STEEL, 0.5 * (R() - 0.3)); else p.bar(V(x, 0.05, z), V(x + (R() - 0.5) * 2 * s, 0.05 + R() * s, z + (R() - 0.5) * 2 * s), 0.02 + 0.03 * R(), hue, STEEL, 5, true); }
  // the furrow: thrown up at both sides, deepest where the hull came to rest, and a wall of earth in front of it
  const mid = (z: number) => (z < 0 ? -sway * 0.12 * z * z / 18 : 0), wide = 1.5 + len * 0.12;
  earth(-9, 9, -31, 7, 0.55, (x, z) => { const t = Math.min(1, (z + 31) / 26), u = Math.abs(x - mid(z)) / (wide * (0.55 + 0.45 * t)), end = 1 - THREE.MathUtils.smoothstep(z, 2.5, 6.5), ripple = 0.75 + 0.5 * wave(x * 1.3 + k0, z * 0.9, 2); const rim = Math.exp(-((u - 1.25) ** 2) * 7) * 0.62 * t * ripple, nose = Math.exp(-((z - 4.6) ** 2) * 0.6 - x * x * 0.12) * 0.75; const stuck = Math.hypot(x + side * 4.4, z - 1.6), hole = 0.85 * Math.exp(-((stuck - 1.7) ** 2) * 1.6) * ripple, burnt = Math.max(Math.exp(-(((x - mid(z)) / 3.4) ** 2 + ((z - 0.8) / 5.6) ** 2)) * 1.05, Math.exp(-(stuck ** 2) / 7), 0.72 * Math.exp(-((x - mid(z)) ** 2) / 2.2) * THREE.MathUtils.smoothstep(z, -24, -6) * end); return [rim * end + nose + hole + 0.03, Math.max(0, Math.min(1, Math.max((2.3 - u) * 0.9 * Math.min(1, (z + 31) / 5) * Math.max(end, nose), 1.25 - stuck / 3.4))), burnt]; });
  for (const g of a.owned) g.dispose();
}

/** a stretch of an old hauler's hull, plundered down to its ribs; somebody lives in it */
function hull(p: Place, earth: Earth) {
  const { R } = p, r = 4 + R() * 1.1, n = 7 + Math.floor(R() * 4), gap = 2.1, lie = r * 0.16, c = p.paint, tone = p.paint, arc = (rad: number, a0: number, a1: number, z0: number, z1: number, m: THREE.Matrix4, col: string, f: Finish) => { const g = new THREE.CylinderGeometry(rad, rad, z1 - z0, Math.max(2, Math.round((a1 - a0) * 9)), 2, true, a0, a1 - a0); g.rotateX(Math.PI / 2); g.translate(0, 0, (z0 + z1) / 2); p.add(g, m, col, f, v => { const k = wave(v.x, v.y, v.z * 0.7 + r) * 0.06; v.x *= 1 + k * 0.5; v.y *= 1 + k * 0.5; }); };
  const m = p.at(0, lie, 0, 0.05 * (R() - 0.5), (R() - 0.5) * 0.5, 0.1 * (R() - 0.5)), z = (i: number) => (i - (n - 1) / 2) * gap, open = p.road > 0 ? 1 : -1;
  for (let i = 0; i < n; i++) { const broken = i > n - 3 ? 0.35 + R() * 0.4 : 0, g = new THREE.TorusGeometry(r, 0.13, 7, 40, Math.PI * (1.2 - broken)); g.rotateZ(-0.1 * Math.PI); p.add(g, m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, z(i))), '#55585c', STEEL); }
  for (const a of [0.12, 0.6, 1.2, Math.PI / 2, 1.95, 2.55, 3.02]) { const len = n - 1 - (R() < 0.5 ? 1 : 0), x = Math.cos(a) * (r - 0.05), y = Math.sin(a) * (r - 0.05); p.add(new THREE.CylinderGeometry(0.07, 0.07, len * gap, 6), m.clone().multiply(new THREE.Matrix4().makeTranslation(x, y, z(0) + len * gap / 2)).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)), '#4e5155', STEEL); }
  // (cylinder angle 0 = +z before the turn, i.e. straight down afterwards: the skin runs from one side over the top to the other)
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < 7; k++) { const a = Math.PI * (0.42 + k * 0.166), high = k > 1 && k < 5, bay = open > 0 ? k < 2 : k > 4; if (R() < (bay ? 0.72 : high ? 0.42 : 0.12) + i / n * 0.3) continue; arc(r + 0.09, a, a + Math.PI * 0.16, z(i) + 0.04, z(i + 1) - 0.04, m, R() < 0.7 ? c : tone, PAINT); }
  p.box(r * 1.5, 0.12, (n - 2) * gap, m.clone().multiply(new THREE.Matrix4().makeTranslation(0, -lie * 0.6, -gap / 2)), '#4a4a48', STEEL);
  for (let i = 0; i < 5; i++) p.crate((R() - 0.5) * r, 0.1, z(1 + i) * 0.8, 0.6 + R() * 0.6, 0.5 + R() * 0.5, 0.7 + R() * 0.7, R() * 3);
  // washing between the ribs, an awning towards the road, a lamp in the middle
  const line = V(open * r * 0.55, r * 0.66, z(1)), to = V(open * r * 0.55, r * 0.66, z(n - 3)); p.bar(line, to, 0.018, '#8d8474', CLOTH, 4); for (let k = 0; k < 6; k++) p.cloth(0.7 + R() * 0.7, 0.8 + R() * 0.8, p.at(line.x, line.y - 0.55, line.z + (to.z - line.z) * (k + 0.5) / 6, 0, Math.PI / 2, 0, 1, 1, 1, false), p.pick(p.look.cloth), 0.05);
  p.add(new THREE.PlaneGeometry(4.6, 3.4, 12, 8), p.at(open * (r + 1.5), 2.6, z(2), -Math.PI / 2 + 0.1, 0, 0), p.pick(p.look.cloth), CLOTH, v => { v.z = -0.35 * Math.cos(v.x * 0.68) * Math.cos(v.y * 0.9) + 0.2; }); for (const [x, y] of [[r + 3.1, -2.1], [r + 3.1, 2.1]]) p.bar(V(open * x, -0.2, z(2) + y), V(open * x, 2.6, z(2) + y), 0.05, '#6b5a44', DULL, 6, true);
  p.lamp(0, r * 0.6, z(2), 0.16); p.barrel(open * (r + 1), z(3) + 1); p.barrel(open * (r + 1.8), z(3) + 1.4);
  earth(-r - 5, r + 5, z(0) - 5, z(n - 1) + 5, 0.8, (x, q) => { const u = Math.abs(x) / r, e = Math.max(0, 1 - Math.max(0, Math.abs(q) - n * gap / 2) / 4); return [Math.exp(-((u - 1.05) ** 2) * 6) * 0.95 * e * (0.7 + 0.5 * wave(x, q * 0.5, 1)) * (x * open > 0 ? 0.35 : 1), Math.max(0, 1 - Math.abs(u - 1) * 1.1) * e]; });
}

/** a drilling rig the dune has half swallowed */
function drill(p: Place, earth: Earth) {
  const { R } = p, h = p.s.top, foot = 1.4 + h * 0.085, c = p.pick(['#6b6a64', '#75614a', '#5f6668']), lean = 0.08 + R() * 0.06, m = p.at(0, -0.6, 0, 0, R() * 1.5, lean), P = (x: number, y: number, z: number) => V(x, y, z).applyMatrix4(m), leg = (i: number, t: number) => { const w = foot + (0.7 - foot) * t; return P(i & 1 ? w : -w, h * t, i & 2 ? w : -w); }, n = Math.max(6, Math.round(h / 3)), order = [0, 1, 3, 2];
  for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const a = order[k], b = order[(k + 1) % 4], t0 = i / n, t1 = (i + 1) / n; p.bar(leg(a, t0), leg(a, t1), 0.11, c); p.bar(leg(a, t1), leg(b, t1), 0.06, c, STEEL, 5); if (R() > 0.08) p.bar(leg(i % 2 ? a : b, t0), leg(i % 2 ? b : a, t1), 0.05, c, STEEL, 5); }
  p.bar(P(0, h * 0.98, 0), P(0, -1, 0), 0.13, '#8a8d90'); p.drum(0.5, 0.5, 0.5, m.clone().multiply(new THREE.Matrix4().makeTranslation(0, h * 0.99, 0)).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)), '#4c4f52'); p.box(foot * 2.3, 0.2, foot * 2.3, m.clone().multiply(new THREE.Matrix4().makeTranslation(0, h * 0.16, 0)), '#54504a', STEEL);
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(q => q.map(v => v * foot * 1.1))) p.bar(P(x, h * 0.16, z), P(x, h * 0.16 + 1, z), 0.035, c, STEEL, 5); p.line([P(0, h * 0.95, 0.4), P(1.6, h * 0.5, 2.6), P(2.9, h * 0.2, 3.4), V(4.6, p.ground(4.6, 5) + 0.1, 5)], 0.07, '#26262a');
  p.box(3.2, 2.5, 4.4, p.at(p.road * 5.6, 1, -1.6, 0.03, 0.2, -0.05), p.paint, PAINT, 0.12); p.box(0.06, 1.1, 2.6, p.at(p.road * 7.24, 1.35, -1.9, 0.03, 0.2, -0.05), '#101214', [0.2, 0.25]); p.drum(0.24, 0.24, 2.4, p.at(p.road * 5, 3, -3), '#3c3c3e'); p.lamp(...P(0, h * 1.02, 0).toArray(), 0.2);
  for (let k = 0; k < 9; k++) p.bar(V(-5.5 + k * 0.3, 0.16 + (k % 2) * 0.24, -5), V(-5.3 + k * 0.3, 0.2 + (k % 2) * 0.24, 4), 0.12, '#7c7468', STEEL, 8, true);
  earth(-11, 11, -11, 11, 0.9, (x, z) => { const d = Math.hypot(x + p.road * 2.2, z * 0.8 + 1), y = 2.9 * Math.exp(-d * d / 26) * (0.9 + 0.25 * wave(x * 0.4, z * 0.4, 3)); return [y, Math.min(1, y * 2.2)]; });
}

/** a radio mast the wind has bent, held by what is left of its ropes – or a relay tower that comes up from far below the road */
function mast(p: Place) {
  const { R, s } = p, big = s.kind === 'relay', h = s.top, c = p.pick(['#8b8f92', '#7a5a45', '#9a9488']), mid = p.lattice(0, 0, h, big ? 2.1 + h * 0.03 : 0.95, big ? 0.9 : 0.42, h * (big ? 0.03 : 0.12) * (0.4 + R()), c, big ? 3 : 1.2);
  for (let t = big ? 0.45 : 0.62; t < 0.99; t += big ? 0.27 : 0.4) { const o = mid(t), w = big ? 2.1 - t : 0.9; p.box(w * 2, 0.1, w * 2, p.at(o.x, o.y, o.z, 0, t * 5, 0, 1, 1, 1, false), '#4f5255', STEEL, 0.03); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + t * 5; p.bar(V(o.x + Math.cos(a) * w, o.y, o.z + Math.sin(a) * w), V(o.x + Math.cos(a) * w, o.y + 0.95, o.z + Math.sin(a) * w), 0.025, c, STEEL, 4); } }
  for (let k = 0; k < (big ? 5 : 3); k++) { const t = 0.86 + k * 0.03, o = mid(t), a = R() * 6, d = big ? 1.25 : 0.75, m = p.at(o.x + Math.cos(a) * d * 1.5, o.y, o.z + Math.sin(a) * d * 1.5, 0, -a, Math.PI / 2, 1, 1, 1, false); p.drum(d, d, d * 0.7, m, p.pick(['#c9c7c0', '#a7a9aa', p.look.paint[0]]), PAINT, 22); p.drum(d * 0.9, d * 0.9, d * 0.74, m, '#3b3e41', STEEL, 22); }
  const tip = mid(1); p.bar(tip, tip.clone().add(V(0.3, big ? 3.4 : 1.9, 0.1)), 0.035, c, STEEL, 5); p.lamp(tip.x, tip.y + 0.3, tip.z, big ? 0.42 : 0.28);
  if (!big) for (let k = 0; k < 3; k++) { const a = k * 2.1 + 0.5, x = Math.cos(a) * 7.4, z = Math.sin(a) * 7.4, o = mid(0.64), gone = k === 1; if (gone) p.line([o, V(o.x + x * 0.25, o.y * 0.55, o.z + z * 0.3), V(x * 0.6, p.ground(x * 0.6, z * 0.6) + 0.05, z * 0.6), V(x * 0.8, p.ground(x * 0.8, z * 0.7) + 0.04, z * 0.7)], 0.02, '#4b4b4d', STEEL); else p.bar(o, V(x, p.ground(x, z), z), 0.02, '#4b4b4d', STEEL, 4); p.box(0.7, 0.8, 0.7, p.at(x, 0.1, z, 0, a, 0), p.look.stone, DULL, 0.08); }
  const y = big ? 0 : 0; p.box(1.3, 1.9, 0.9, p.at(p.road * (big ? 3.4 : 1.8), y + 0.85, 1.4, 0, 0.3, 0.04), p.paint, PAINT); p.box(0.9, 0.5, 0.05, p.at(p.road * (big ? 3.4 : 1.8), 1.35, 1.87, 0, 0.3, 0.04), '#15181b', [0.3, 0.2]);
  for (let k = 0; k < 2; k++) p.box(2.1, 0.06, 1.2, p.at(-p.road * 2.6, 0.8, -1.6 + k * 1.6, 0.05, 0.2, 0.62), '#161c2a', [0.4, 0.18], 0.02);
}

/** stores somebody meant to come back for: crates under a tarpaulin, drums, a spare rotor */
function dump(p: Place) {
  const { R } = p, n = Math.round(8 + 7 * p.detail);
  for (let i = 0; i < n; i++) { const w = 0.9 + R() * 0.7, col = i % 4, row = Math.floor(i / 4) % 2, up = Math.floor(i / 8), h = 0.8 + R() * 0.35; p.crate(-2.4 + col * 1.55 + (R() - 0.5) * 0.2, up * 1.05, -1.8 + row * 1.7 + (R() - 0.5) * 0.25, w, h, 1.1 + R() * 0.4, (R() - 0.5) * 0.3, up ? 0.02 : 0); }
  p.add(new THREE.PlaneGeometry(5.4, 4.6, 22, 18), p.at(-0.9, 2.15, -1, -Math.PI / 2, 0, 0), p.pick(p.look.cloth), CLOTH, v => { const e = Math.max(Math.abs(v.x) / 2.7, Math.abs(v.y) / 2.3), d = Math.max(0, e - 0.62) / 0.38; v.z = 0.06 * wave(v.x * 2, v.y * 2, 1) - d * d * 1.5 - (v.x > 1 ? 0.5 * (v.x - 1) : 0); }); p.line([V(-3.6, 0.9, -3.2), V(-0.9, 2.3, -3.1), V(1.8, 1.1, -3.2)].map(v => v.setY(v.y + p.ground(v.x, v.z))), 0.025, '#8a8272', CLOTH);
  for (let k = 0; k < 7; k++) p.barrel(3.3 + (k % 3) * 0.76 + R() * 0.1, -2 + Math.floor(k / 3) * 0.8, false); p.barrel(4.4, 1.9, true); p.barrel(2.1, 3.4, true);
  const m = p.at(p.road * 3.4, 1.05, 2.6, 0.35, p.road * 1.2, 0), hub = (g: THREE.BufferGeometry, c: string) => p.add(g, m, c, STEEL); hub(new THREE.CylinderGeometry(0.34, 0.42, 0.5, 20).rotateX(Math.PI / 2) as THREE.BufferGeometry, '#5b5e62'); hub(new THREE.TorusGeometry(1.25, 0.05, 8, 40) as THREE.BufferGeometry, '#6d7074'); for (let k = 0; k < 18; k++) { const g = new THREE.BoxGeometry(0.17, 0.85, 0.03, 1, 4, 1), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const t = (q.getY(i) + 0.42) * 0.9, x = q.getX(i), z = q.getZ(i); q.setXYZ(i, x * Math.cos(t) - z * Math.sin(t), q.getY(i) + 0.8, x * Math.sin(t) + z * Math.cos(t)); } g.computeVertexNormals(); g.rotateZ(k * Math.PI / 9); hub(g, '#8f9396'); }
  p.box(2, 0.1, 0.8, p.at(p.road * 5.4, 0.95, -0.4, 0, 0.4, 0), '#6c5a43', DULL); for (const x of [-0.8, 0.8]) p.bar(V(p.road * 5.4 + x * 0.92, 0, -0.4 - x * 0.37), V(p.road * 5.4 + x * 0.92, 0.9, -0.4 - x * 0.37), 0.05, '#5b4d3b', DULL, 5, true); p.lamp(p.road * 5.2, 1.18, -0.3, 0.12, true);
}

/** a pipeline that burst long ago, with what ran out of it */
function pipe(p: Place, earth: Earth) {
  const { R } = p, x = -p.road * 1.5, r = 0.72, y = 1.75, c = p.paint, seg = 3.8, seat = (z: number) => p.ground(x, z) + y, tube = (z0: number, z1: number, rad: number, dx: number, dy: number, col: string) => p.bar(V(x + dx, seat(z0) + dy, z0), V(x + dx, seat(z1) + dy, z1), rad, col, PAINT, 22);
  for (let k = -3; k < 4; k++) { const z0 = k * seg + (k >= 0 ? 1.1 : 0), z1 = (k + 1) * seg - (k < 0 && k > -2 ? 1.1 : 0); if (k === 0) { tube(1.4, z1 + 0.4, r, 0, -0.25, c); } else tube(z0, z1, r, 0, 0, c); for (const z of [z0 + 0.12, z1 - 0.12]) p.add(new THREE.TorusGeometry(r + 0.05, 0.1, 8, 26), p.at(x, y, z), '#54565a', STEEL); tube(k * seg, (k + 1) * seg, 0.17, -1.15, 0.25, '#7a6d58'); const zs = k * seg + seg / 2; p.box(2.9, 0.22, 0.5, p.at(x - 0.4, 0.86, zs), '#4d4f52', STEEL); for (const q of [-1.5, 0.75]) p.box(0.3, 1.9, 0.42, p.at(x + q, 0.05, zs), p.look.stone, DULL, 0.05); }
  // torn open like a flower
  for (const [z, w] of [[-1.05, 1], [1.45, -1]] as const) for (let k = 0; k < 7; k++) { const a = k * 0.9 + R() * 0.3; p.sheet(0.62, 1 + R() * 0.7, p.at(x + Math.cos(a) * r, y + Math.sin(a) * r - (w < 0 ? 0.25 : 0), z, 0, 0, a - Math.PI / 2).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2 - w * (0.5 + R() * 0.7))), c, STEEL, 0.5); }
  p.add(new THREE.TorusGeometry(0.42, 0.045, 8, 24), p.at(x, y + r + 0.55, -2 * seg + 1, Math.PI / 2), '#9a3a26', PAINT); p.bar(V(x, seat(-2 * seg + 1) + r, -2 * seg + 1), V(x, seat(-2 * seg + 1) + r + 0.55, -2 * seg + 1), 0.06, '#54565a');
  const g = new THREE.SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), k0 = R() * 9; p.add(g, p.at(x + p.road * 0.8, -0.15, 0.3, 0, 0, 0, 3.9, 1.7, 4.3), p.look.stain, [0.05, 0.38], v => { const k = 1 + 0.22 * wave(v.x * 3 + k0, v.y * 2, v.z * 3) + 0.1 * Math.sin(Math.atan2(v.z, v.x) * 9 + k0); v.x *= k; v.z *= k; v.y *= 0.72 + 0.35 * wave(v.x * 2.4, k0, v.z * 2.4); });
  for (let k = 0; k < 9; k++) { const a = R() * 6, h = 0.4 + R() * 0.9; p.add(new THREE.ConeGeometry(0.09 + R() * 0.07, h, 6), p.at(x + Math.cos(a) * r * 0.7, y - r - h / 2 + 0.05 + (Math.sin(a) + 1) * 0.1, (R() < 0.5 ? -1 : 1) * (1.2 + R() * 1.1), Math.PI), p.look.stain, [0.05, 0.3]); }
  earth(-6, 7, -15, 16, 0.9, (q, z) => [0.32 * Math.exp(-((q - x) ** 2) * 0.35) * (0.8 + 0.4 * wave(q, z * 0.6, 4)), Math.max(0, 1 - Math.abs(q - x) / 3.2) * Math.min(1, (15 - Math.abs(z)) / 3)]);
}

/** a tracked digger, left where it broke down. Where rocks fall from the sky one of them has cut it in two. */
function crawler(p: Place, halved: boolean) {
  const { R } = p, c = p.paint, ry = (R() - 0.5) * 0.9 + (p.road > 0 ? 0.5 : -0.5), tilt = 0.04 + R() * 0.09;
  const half = (m: THREE.Matrix4, z0: number, z1: number, front: boolean) => {
    const L = z1 - z0, zc = (z0 + z1) / 2, M = (x: number, y: number, z: number, rx = 0, rz = 0) => m.clone().multiply(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, rz)), V(1, 1, 1)));
    p.box(3, 1.5, L, M(0, 1.75, zc), c, PAINT, 0.18); p.box(3.3, 0.16, L * 0.96, M(0, 2.55, zc), '#4c4e50', STEEL);
    for (const x of [-2.05, 2.05]) { p.box(0.72, 0.84, L * 0.94, M(x, 0.78, zc), '#33353a', STEEL, 0.4); const n = Math.round(L / 0.36); for (let k = 0; k <= n; k++) for (const y of [0.24, 1.32]) p.box(0.95, 0.11, 0.27, M(x, y, z0 + L * (0.02 + 0.96 * k / n)), '#494b4e', STEEL, 0.03); for (let k = 0; k < Math.round(L / 1.1); k++) p.drum(0.34, 0.34, 0.8, M(x, 0.72, z0 + 0.6 + k * 1.1, 0, Math.PI / 2), '#54565a', STEEL, 14); }
    if (front) { p.box(1.7, 1.75, 2, M(-0.6, 3.45, z1 - 1.3), c, PAINT, 0.14); p.box(1.5, 0.8, 0.06, M(-0.6, 3.75, z1 - 0.3, -0.12), '#0f1215', [0.2, 0.16]); p.box(0.06, 0.75, 1.5, M(-1.46, 3.75, z1 - 1.3), '#0f1215', [0.2, 0.16]); p.box(0.4, 0.5, 3.6, M(1, 3.2, z1 + 0.8, -0.25), '#7c5a2c', PAINT); p.box(0.34, 0.4, 3, M(1, 2.5, z1 + 3.6, 0.55), '#7c5a2c', PAINT); p.drum(0.7, 0.7, 2.6, M(1, 1.15, z1 + 4.7, 0, Math.PI / 2), '#4a4c50', STEEL, 18); for (let k = 0; k < 30; k++) { const a = k * 2.4, q = -1.15 + (k / 30) * 2.3; p.add(new THREE.ConeGeometry(0.08, 0.3, 5), M(1 + q, 1.15 + Math.cos(a) * 0.8, z1 + 4.7 + Math.sin(a) * 0.8, a), '#8d9093', STEEL); } p.lamp(...V(-0.6, 4.5, z1 - 0.5).applyMatrix4(m).toArray(), 0.12, false, 7); for (const x of [-1.25, 1.25]) p.lamp(...V(x, 2.2, z1 + 0.25).applyMatrix4(m).toArray(), 0.14, false, 8); p.lamp(...V(1, 3.35, z1 + 2.4).applyMatrix4(m).toArray(), 0.1, false, 6); }
    else { p.box(2.2, 0.9, 1.7, M(0, 3, z0 + 1.2), '#55575a', STEEL); for (const x of [-0.6, 0.6]) p.drum(0.15, 0.13, 1.7, M(x, 3.9, z0 + 0.8), '#2f2f31'); }
  };
  const m = p.at(0, -0.2, 0, tilt, ry, tilt * 1.4); if (!halved) { half(m, -3.6, 0.2, false); half(m, 0.2, 3.6, true); return; }
  half(m, -3.6, -0.5, false); half(p.at(1.6, 0.1, 3.6, -0.32, ry + 0.5, 0.42), -1.6, 2, true); for (let k = 0; k < 34 * p.detail; k++) { const a = R() * 6.3, d = 1 + R() * 6; p.sheet(0.2 + R() * 0.7, 0.2 + R() * 0.6, p.at(Math.cos(a) * d, 0.08, 1 + Math.sin(a) * d, -Math.PI / 2 + (R() - 0.5), a, 0), p.pick([c, '#4c4e50', '#33353a']), STEEL, 0.4); }
}

/** stones piled up for someone who did not come back, poles made of turbine blades, strips of cloth */
function cairn(p: Place) {
  const { R } = p; let y = -0.25, r = 1.25; for (let k = 0; k < 8; k++) { const h = r * (0.62 + R() * 0.25), g = new THREE.IcosahedronGeometry(1, 3), s = R() * 20; p.add(g, p.at((R() - 0.5) * 0.18, y + h * 0.5, (R() - 0.5) * 0.18, (R() - 0.5) * 0.12, R() * 6, (R() - 0.5) * 0.12, r, h * 0.62, r * (0.8 + R() * 0.3)), p.look.stone, DULL, v => v.multiplyScalar(1 + 0.16 * wave(v.x * 2 + s, v.y * 2, v.z * 2) + 0.05 * wave(v.x * 7, v.y * 7 + s, v.z * 7))); y += h; r *= 0.76 + R() * 0.08; }
  const n = 5 + Math.floor(R() * 4); for (let k = 0; k < n; k++) { const a = (k + 0.3 * R()) / n * Math.PI * 2, d = 2.7 + R() * 1.1, h = 2.7 + R() * 2.2, x = Math.cos(a) * d, z = Math.sin(a) * d, m = p.at(x, h * 0.46, z, (R() - 0.5) * 0.24, R() * 6, (R() - 0.5) * 0.24), tw = 0.5 + R() * 0.5; p.add(new THREE.BoxGeometry(0.34, h, 0.045, 2, 10, 1), m, p.pick(['#8c8f92', '#74706a', '#9a8f80']), STEEL, v => { const t = v.y / h + 0.5, u = v.x * (1 - t * 0.45), q = t * tw; v.x = u * Math.cos(q) - v.z * Math.sin(q); v.z = u * Math.sin(q) + v.z * Math.cos(q); }); p.cloth(0.34, 1.1 + R() * 0.8, p.at(x, h * 0.72, z, 0, R() * 6, 0), p.pick(p.look.cloth), 0); }
  p.drum(0.3, 0.42, 0.24, p.at(p.road * 1.9, 0.3, 0.4), '#5b4a38', STEEL, 18, true); p.lamp(p.road * 1.9, 0.38, 0.4, 0.2, true);
}

/** an expedition's camp the storm has gone through */
function tents(p: Place, earth: Earth) {
  const { R } = p; [[-2.6, -1.6, 1], [2.9, 0.6, 0.55], [-0.4, 4, 0.8]].forEach(([x, z, up], i) => { const c = p.look.cloth[i % p.look.cloth.length], k = R() * 9, r = 2 + R() * 0.4; p.add(new THREE.SphereGeometry(r, 30, 16, 0, Math.PI * 2, 0, Math.PI / 2), p.at(x, -0.05, z, 0, R() * 6, 0), c, CLOTH, v => { const a = Math.atan2(v.z, v.x), t = v.y / r; v.y *= up * (0.86 + 0.14 * Math.abs(Math.cos(a * 3))); if (up < 0.9) { v.y *= 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(a + k)); v.x += t * 0.5; v.y += 0.12 * wave(v.x * 3 + k, v.z * 3, 1); } }); for (let q = 0; q < 3; q++) { const a = q * 1.05 + k; p.line([-1, -0.72, 0, 0.72, 1].map(t => V(x + Math.cos(a) * r * t * 1.02, p.ground(x, z) + r * Math.sqrt(1 - t * t * 0.98) * up * 1.01, z + Math.sin(a) * r * t * 1.02)), 0.028, '#7c7a74', STEEL, 16); } });
  p.box(1.1, 0.12, 2.8, p.at(p.road * 4.7, 0.42, 3.2, 0.05, 0.5, 0.03), '#7a6446', DULL); for (const x of [-0.45, 0.45]) p.line([V(p.road * 4.7 + x, 0.1, 1.6), V(p.road * 4.7 + x, 0.12, 4.2), V(p.road * 4.7 + x + 0.4, 0.55, 5)].map(v => v.setY(v.y + p.ground(v.x, v.z))), 0.05, '#5e5648', DULL); for (let k = 0; k < 4; k++) p.crate(p.road * 4.6 + (R() - 0.5) * 0.5, 0.5 + (k > 1 ? 0.55 : 0), 2.6 + (k % 2) * 1, 0.6, 0.5, 0.7, 0.5 + R() * 0.3);
  p.bar(V(0.4, 0, 0.3), V(0.9, 4.8, 0.5), 0.05, '#8d8b84', STEEL, 7, true); p.cloth(1.3, 0.7, p.at(1.5, 4.3, 0.5, 0, 0.3, 0), p.look.cloth[0], 0.12); p.drum(0.28, 0.24, 0.36, p.at(p.road * 1.6, 0.36, 2.4), '#48494c', STEEL, 16); p.lamp(-2.6, 1, -1.6, 0.2, true); for (let k = 0; k < 5; k++) p.crate((R() - 0.5) * 8, -0.12, (R() - 0.5) * 8, 0.6, 0.45, 0.8, R() * 6, 0.25);
  earth(-9, 9, -8, 10, 0.8, (x, z) => { let y = 0; for (const [a, b] of [[-3.6, -3], [3.4, -0.8], [-1.2, 2.4]]) y += 1.15 * Math.exp(-((x - a) ** 2 * 0.16 + (z - b) ** 2 * 0.3)); return [y, Math.min(1, y * 1.7)]; });
}

/** a small research submarine, stranded at low water, and the nets of whoever fishes here */
function boat(p: Place, earth: Earth) {
  const { R } = p, c = p.pick(['#a9502f', '#8f9a9c', '#3d6673']), prof = [[0, -4.2], [0.55, -4], [1.15, -3.2], [1.45, -1.6], [1.5, 0.6], [1.36, 2.2], [0.95, 3.3], [0.42, 3.9], [0, 4.05]].map(([r, z]) => new THREE.Vector2(r, z)), m = p.at(0, 1.05, 0, 0.12, (R() - 0.5) * 1.2, 0.34 * (R() < 0.5 ? -1 : 1)), M = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => m.clone().multiply(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(1, 1, 1)));
  p.add(new THREE.LatheGeometry(new THREE.SplineCurve(prof).getPoints(44), 40).rotateX(Math.PI / 2) as THREE.BufferGeometry, m, c, PAINT); for (const z of [-2.6, -0.4, 1.9]) p.add(new THREE.TorusGeometry(z > 1 ? 1.42 : 1.5, 0.06, 8, 40), M(0, 0, z), '#5b5e60', STEEL);
  for (const z of [-1.6, 0.6, 2.2]) for (const x of [-1, 1]) { const r = z > 2 ? 1.33 : 1.47; p.add(new THREE.TorusGeometry(0.32, 0.07, 8, 22), M(x * r * 0.93, r * 0.36, z, 0, Math.PI / 2, 0), '#8a8d8e', STEEL); p.drum(0.3, 0.3, 0.05, M(x * r * 0.93, r * 0.36, z, 0, 0, Math.PI / 2), '#0d1416', [0.2, 0.12], 20); }
  p.drum(0.72, 0.62, 1, M(0, 1.8, -0.3), c, PAINT, 24); p.drum(0.6, 0.6, 0.09, M(0.55, 2.7, -0.3, 0, 0, 1.1), '#6e7274', STEEL, 24); for (const x of [-1.75, 1.75]) p.drum(0.36, 0.36, 3.6, M(x, -0.75, 0, Math.PI / 2), '#565a5e', STEEL, 18); for (let k = 0; k < 4; k++) p.box(0.07, 1.5, 0.9, M(Math.sin(k * 1.571 + 0.785) * 0.95, Math.cos(k * 1.571 + 0.785) * 0.95, -3.7, 0, 0, -k * 1.571 - 0.785), '#5f6366', STEEL, 0.03); p.lamp(...V(0, 0.5, 4.05).applyMatrix4(m).toArray(), 0.16);
  for (let k = 0; k < 3; k++) p.bar(V(p.road * 4.6, -0.3, -4 + k * 3.6), V(p.road * 4.6 + 0.2, 3.6, -4 + k * 3.6), 0.08, '#6a5b48', DULL, 7, true); for (let k = 0; k < 2; k++) for (let q = 0; q < 9; q++) { const z0 = -4 + k * 3.6, y0 = p.ground(p.road * 4.6, z0) + 3.4, t = q / 8; p.line([V(p.road * 4.7, y0 - t * 1.9, z0), V(p.road * 4.7 + 0.15, y0 - 0.45 - t * 1.9, z0 + 1.8), V(p.road * 4.7, y0 - t * 1.9, z0 + 3.6)], 0.014, '#5d6f6c', CLOTH, 8); p.bar(V(p.road * 4.72, y0 - 0.3, z0 + 0.2 + t * 3.2), V(p.road * 4.78, y0 - 2.2, z0 + 0.2 + t * 3.2), 0.012, '#5d6f6c', CLOTH, 4); }
  for (let k = 0; k < 4; k++) p.barrel(-p.road * (3 + R()), -2 + k * 1.1, R() < 0.5); earth(-6, 6, -7, 7, 0.7, (x, z) => { const y = 0.8 * Math.exp(-(x * x * 0.16 + z * z * 0.05)) * (0.8 + 0.4 * wave(x, z, 2)); return [y, Math.min(1, y * 2)]; });
}

/** a cargo capsule that came down on its parachute */
function capsule(p: Place, earth: Earth) {
  const { R } = p, c = p.paint, m = p.at(0, 0.9, 0, 0.12 + R() * 0.2, R() * 6, 0.25 * (R() - 0.5) + 0.2), M = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => m.clone().multiply(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(1, 1, 1))), prof = [[0, -1.5], [1.4, -1.45], [2.05, -1.05], [2.12, -0.4], [1.75, 0.9], [1.25, 2], [0.8, 2.25], [0, 2.3]].map(([r, y]) => new THREE.Vector2(r, y));
  p.add(new THREE.LatheGeometry(prof, 40), m, c, PAINT); for (const [y, r] of [[-0.75, 2.12], [0.25, 1.98], [1.35, 1.58]]) p.add(new THREE.TorusGeometry(r, 0.07, 8, 44), M(0, y, 0, Math.PI / 2), '#4f5256', STEEL); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; p.box(0.14, 2.7, 0.1, M(Math.cos(a) * 1.84, 0.35, Math.sin(a) * 1.84, 0, -a + Math.PI / 2, 0).multiply(new THREE.Matrix4().makeRotationX(-0.33)), '#5d6064', STEEL, 0.03); }
  p.box(1.3, 1.5, 0.1, M(0, 0.1, 1.98, -0.3), '#121416', [0.1, 0.4]); p.box(1.35, 1.55, 0.12, M(1.7, -0.5, 2.5, -1.3, 0.4, 0), c, PAINT); p.lamp(...V(0, 2.55, 0).applyMatrix4(m).toArray(), 0.15); for (let k = 0; k < 4; k++) p.crate(p.road * (2.4 + R() * 1.6), -0.05, 1.5 + R() * 2.5, 0.6 + R() * 0.3, 0.5, 0.7, R() * 6, 0.12);
  const cl = p.pick(p.look.cloth), k0 = R() * 9, px = -p.road * 3.6, pz = -3.4; p.add(new THREE.CircleGeometry(4.6, 60), p.at(px, 0.12, pz, -Math.PI / 2, 0, 0), cl, CLOTH); const g = new THREE.RingGeometry(0.2, 4.6, 56, 14); p.add(g, p.at(px, 0.16, pz, -Math.PI / 2, 0, 0), cl, CLOTH, v => { const a = Math.atan2(v.y, v.x), r = Math.hypot(v.x, v.y); v.z = 0.5 * Math.exp(-r * 0.3) * (1 + Math.sin(a * 7 + k0)) + 0.16 * Math.abs(Math.sin(a * 13 + r * 0.8)) + 0.3 * Math.max(0, wave(v.x * 0.7 + k0, v.y * 0.7, 1)); });
  const top = V(0, 2.3, 0).applyMatrix4(m); for (let k = 0; k < 9; k++) { const a = k * 0.7, x = px + Math.cos(a) * 4.3, z = pz + Math.sin(a) * 4.3; p.line([top, V((top.x + x) / 2 + (R() - 0.5), p.ground((top.x + x) / 2, (top.z + z) / 2) + 0.1 + (k % 3) * 0.3, (top.z + z) / 2), V(x, p.ground(x, z) + 0.12, z)], 0.017, '#a59d8a', CLOTH, 12); }
  earth(-6, 6, -6, 6, 0.6, (x, z) => { const d = Math.hypot(x, z), y = 0.72 * Math.exp(-((d - 2.9) ** 2) * 1.3) * (0.75 + 0.45 * wave(x, z, 5)); return [y + 0.02, Math.max(0, Math.min(1, (4.8 - d) * 0.8))]; });
}

/** what is left of an old hall: drums of columns, a gate, steps that lead nowhere */
function ruin(p: Place, earth: Earth) {
  const { R } = p, c = p.look.stone, worn = (k: number) => (v: THREE.Vector3) => { const q = 1 + 0.05 * wave(v.x * 2.1 + k, v.y * 2.1, v.z * 2.1) + 0.025 * wave(v.x * 6, v.y * 6 + k, v.z * 6); v.x *= q; v.z *= q; v.y += 0.05 * wave(v.x * 3, k, v.z * 3); }, block = (w: number, h: number, d: number, m: THREE.Matrix4) => p.add(new THREE.BoxGeometry(w, h, d, Math.ceil(w * 2), Math.ceil(h * 2), Math.ceil(d * 2)), m, c, DULL, worn(R() * 30)), drum = (r: number, h: number, m: THREE.Matrix4) => p.add(new THREE.CylinderGeometry(r * 0.96, r, h, 18, 4), m, c, DULL, worn(R() * 30));
  for (let k = 0; k < 3; k++) block(9.6 - k * 1.3, 0.55, 12 - k * 1.3, p.at(0, k * 0.42 - 0.35, 0, 0.01, 0, 0.012));
  const cols: [number, number][] = [[-3, -4], [3, -4], [-3, -0.6], [3, -0.6], [-3, 2.8], [3, 2.8]]; cols.forEach(([x, z], i) => { const n = i < 2 ? 4 : Math.floor(R() * 4); let y = 0.9; for (let k = 0; k < n; k++) { const h = 1.35; drum(0.62, h, p.at(x + (R() - 0.5) * 0.12 * k, y + h / 2, z + (R() - 0.5) * 0.12 * k, 0, R() * 6, 0)); y += h; } if (n < 4) for (let k = 0; k < 2; k++) drum(0.6, 1.2, p.at(x * (1.5 + R() * 0.7), 0.42, z + (R() - 0.5) * 4, Math.PI / 2, R() * 6, 0.1)); });
  block(8, 0.95, 1.3, p.at(0, 6.7, -4, 0, 0, 0.012)); block(3.2, 0.7, 1.15, p.at(0.5, 7.5, -4, 0, 0.02, -0.02)); block(4.4, 0.8, 1.1, p.at(p.road * 3.4, 0.9, 5.6, 0.28, 0.7, 0.14)); block(1.9, 1.1, 1, p.at(0, 1.35, 0.6, 0, 0.05, 0)); p.drum(0.34, 0.5, 0.28, p.at(0, 2.05, 0.6), '#6a563c', STEEL, 20, true); p.lamp(0, 2.12, 0.6, 0.2, true);
  for (let k = 0; k < 24 * p.detail; k++) { const a = R() * 6.3, d = 5 + R() * 5, s = 0.2 + R() * R() * 0.9; p.add(new THREE.IcosahedronGeometry(s, 1), p.at(Math.cos(a) * d, s * 0.2, Math.sin(a) * d, R() * 3, R() * 3, 0), c, DULL, v => v.multiplyScalar(1 + 0.3 * wave(v.x * 5 + k, v.y * 5, v.z * 5))); }
  earth(-10, 10, -10, 10, 0.9, (x, z) => { const y = 1.7 * Math.exp(-((x + p.road * 5) ** 2 * 0.09 + (z - 1) ** 2 * 0.035)) * (0.85 + 0.3 * wave(x * 0.6, z * 0.6, 7)); return [y, Math.min(1, y * 1.9)]; });
}

/** over a canyon: two old carrying cables; where the walls are high enough a gondola still hangs on them, its lamp is on */
function span(p: Place, flags = false) {
  const { R, s } = p, w = (s.wide ?? 40) / 2 + 4, h = s.high ?? 14, sag = Math.min(3.2, h * 0.14), at = (t: number, z: number, d = 0) => V(-w + 2 * w * t, h - sag * 4 * t * (1 - t) - d, z); for (const z of [-0.7, 0.7]) p.line(Array.from({ length: 13 }, (_, k) => at(k / 12, z)), 0.05, '#4a4b4d', STEEL, 40); for (const x of [-w, w]) { p.box(1.2, 2, 2.8, p.at(x, h, 0, 0, 0, 0, 1, 1, 1, false), '#5a5c5f', STEEL); p.bar(V(x, h - 1, 0), V(x * 1.06, h - 6, 0), 0.22, '#5a5c5f'); }
  if (flags) { // (Ando Prime: no cabin on a rope, the client does not want one there. A long line of weathered flags between the two cliffs, lamps in it)
    for (let k = 0, n = Math.max(24, Math.round(w * 1.1)); k < n; k++) { const o = at((k + 0.5) / n, 0.7 - (k % 2) * 1.4), l = 0.9 + R() * 0.55; if (k % 9 === 4) { p.bar(o, V(o.x, o.y - 0.5, o.z), 0.02, '#4a4b4d', STEEL, 5); p.lamp(o.x, o.y - 0.68, o.z, 0.2); } else p.cloth(0.95 + R() * 0.5, l, p.at(o.x, o.y - l / 2, o.z, 0, (R() - 0.5) * 0.4, (R() - 0.5) * 0.12, 1, 1, 1, false), p.look.cloth[k % p.look.cloth.length], 0.09); }
    return;
  }
  if (h > 19) { const o = at(0.32 + R() * 0.36, 0, 0), c = p.paint, B = (x: number, y: number, z: number) => p.at(o.x + x, o.y + y, o.z + z, 0, 0, 0.03, 1, 1, 1, false); p.box(0.3, 0.5, 2, B(0, 0.1, 0), '#3f4144', STEEL); p.bar(V(o.x, o.y, 0), V(o.x + 0.1, o.y - 2, 0), 0.08, '#3f4144'); p.box(2.6, 2.4, 3.4, B(0.1, -3.2, 0), c, PAINT, 0.25); for (const x of [-1.32, 1.32]) p.box(0.04, 0.9, 2.5, B(0.1 + x, -2.9, 0), p.look.lamp, [0, 0.4, 0.4], 0.01); for (const z of [-1.72, 1.72]) p.box(1.9, 0.9, 0.04, B(0.1, -2.9, z), p.look.lamp, [0, 0.4, 0.4], 0.01); return; }
  for (let k = 1; k < 9; k++) { const o = at(k / 9 + (R() - 0.5) * 0.04, 0.7), l = 0.5 + R() * 0.7; if (R() < 0.45) { p.bar(o, V(o.x, o.y - 0.4, o.z), 0.015, '#4a4b4d', STEEL, 4); p.lamp(o.x, o.y - 0.5, o.z, 0.14); } else p.cloth(0.6 + R() * 0.7, l, p.at(o.x, o.y - l / 2, o.z, 0, 0, 0, 1, 1, 1, false), p.pick(p.look.cloth), 0.03); }
}

/** under the ceiling of a tunnel: an air duct that has come down at one end, its lamps still burn */
function duct(p: Place) {
  const { R, s } = p, x = (R() < 0.5 ? -1 : 1) * (s.wide ?? 40) * 0.13, h = (s.high ?? 14) - 1.5, c = p.paint, y = (z: number) => h - (z > 3 ? (z - 3) ** 2 * 0.03 : 0), n = 7; for (let k = 0; k < n; k++) { const z0 = -8 + k * 2.4, z1 = z0 + 2.34; p.bar(V(x, y(z0), z0), V(x, y(z1), z1), 0.52, c, PAINT, 18); p.add(new THREE.TorusGeometry(0.56, 0.05, 6, 22), p.at(x, y(z1), z1, 0, 0, 0, 1, 1, 1, false), '#505357', STEEL); if (k < 5) for (const q of [-0.6, 0.6]) p.bar(V(x + q, y(z0 + 1), z0 + 1), V(x + q, h + 1.4, z0 + 1), 0.025, '#505357', STEEL, 4); }
  for (let k = 0; k < 6; k++) p.sheet(0.5, 0.5 + R() * 0.5, p.at(x + Math.cos(k) * 0.5, y(8.8) + Math.sin(k) * 0.5, 8.9, 0.6, 0, k - 1.57, 1, 1, 1, false), c, STEEL, 0.5); for (let k = 0; k < 4; k++) { const z = -6 + k * 3.2; p.line([V(x - 0.8, h + 0.7, z), V(x - 0.9 - R(), h - 0.7 - R() * 0.9, z + 1.2), V(x - 0.7, h + 0.6, z + 3)], 0.035, '#242427'); }
  for (let k = 0; k < 3; k++) { const z = -5 + k * 4.4; p.box(0.5, 0.16, 1.5, p.at(-x * 0.6, h + 0.4, z, 0, 0, 0, 1, 1, 1, false), '#45484c', STEEL); p.box(0.36, 0.05, 1.3, p.at(-x * 0.6, h + 0.3, z, 0, 0, 0, 1, 1, 1, false), p.look.lamp, k === 1 ? DULL : LAMP, 0.02); }
}

/** on a lake: a work platform on drums, with a hut and a hoist */
function raft(p: Place) {
  const { R } = p, c = p.paint, y = 0.45, B = (x: number, h: number, z: number, rx = 0, ry = 0, rz = 0) => p.at(x, y + h, z, rx, ry, rz, 1, 1, 1, false); for (const x of [-1.9, 0, 1.9]) for (const z of [-3, -1, 1, 3]) p.drum(0.46, 0.46, 1.8, B(x, -0.35, z, 0, 0, Math.PI / 2), p.pick([c, '#7d6b50', '#5e6468']), PAINT, 16); for (let k = 0; k < 11; k++) p.box(5.8, 0.1, 0.62, B(0, 0.16 + R() * 0.03, -3.6 + k * 0.72, 0, (R() - 0.5) * 0.03, 0), p.pick(['#77654b', '#6a5a45', '#80715a']), DULL, 0.02);
  p.box(2.6, 2.3, 2.6, B(-1.2, 1.4, -1.9), c, PAINT, 0.08); p.box(3, 0.12, 3, B(-1.2, 2.62, -1.9, 0.1), '#4e5053', STEEL); p.box(0.05, 0.7, 1.1, B(0.13, 1.65, -1.9), p.look.lamp, [0, 0.4, 0.35], 0.01); p.bar(V(1.9, y + 0.2, 2.4), V(1.9, y + 5.2, 2.4), 0.09, '#5b5e61'); p.bar(V(1.9, y + 4.7, 2.4), V(-1, y + 5.4, 3.2), 0.07, '#5b5e61'); p.bar(V(1.9, y + 3.4, 2.4), V(0.2, y + 5.1, 2.9), 0.05, '#5b5e61'); p.line([V(-1, y + 5.3, 3.2), V(-1, y + 2.6, 3.2)], 0.018, '#3c3c3e', STEEL, 4); p.crate(-1, y + 1.7 - p.ground(-1, 3.2), 3.2, 0.8, 0.7, 0.9, 0.3); p.lamp(1.9, y + 5.35, 2.4, 0.17); for (let k = 0; k < 3; k++) p.cloth(0.7, 0.9, B(-2.4 + k * 0.9, 1.6, -0.5), p.pick(p.look.cloth), 0.03);
}

/** One piece of what lies about (litter.ts), at (x, z) of its cell. */
// ---- the mountains of Ando Prime (plan step 2L) -----------------------------------------------------------------------------------------
const ICE: Finish = [0, 0.13], SNOW: Finish = [0, 0.95];
/** a broken block: ice, or snow that has set hard */
function block(p: Place, x: number, y: number, z: number, r: number, flat: number, color: string, f: Finish) { const s = p.R() * 30, n = 5, cut = Array.from({ length: n }, () => V(p.R() - 0.5, p.R() - 0.35, p.R() - 0.5).normalize()); p.add(new THREE.IcosahedronGeometry(1, 4), p.at(x, y, z, p.R() * 0.7, p.R() * 6, p.R() * 0.7, r, r * flat, r * (0.75 + p.R() * 0.5)), color, f, v => { for (const c of cut) { const d = v.dot(c) - 0.62; if (d > 0) v.addScaledVector(c, -d); } v.multiplyScalar(1 + 0.09 * wave(v.x * 3 + s, v.y * 3, v.z * 3)); }); }

/** a cable car the glacier has caught: it hangs no more, but somebody left the light on */
function gondola(p: Place, earth: Earth) {
  const { R } = p, c = p.pick(['#a5472b', '#b58a35', '#3f6277']), tip = 0.2 + R() * 0.1, m = p.at(0, 0.95, 0, -0.1, 0.35 * p.road, tip * p.road), M = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => m.clone().multiply(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(1, 1, 1)));
  p.box(2.5, 1.15, 4.7, M(0, -0.72, 0), c, PAINT, 0.24); p.box(2.5, 0.42, 4.7, M(0, 1.02, 0), c, PAINT, 0.2); p.box(2.2, 0.16, 4.2, M(0, 1.3, 0), '#8b9196', STEEL, 0.06); p.box(2.62, 0.16, 4.86, M(0, -1.2, 0), '#4d5257', STEEL, 0.05);
  for (const x of [-1, 1]) for (let k = 0; k < 5; k++) { p.box(0.13, 1.1, 0.16, M(x * 1.17, 0.34, -2.16 + k * 1.08), c, PAINT, 0.04); if (k < 4) p.box(0.05, 0.92, 0.9, M(x * 1.13, 0.34, -1.62 + k * 1.08), x === p.road && k === 2 ? '#0c1114' : p.look.lamp, x === p.road && k === 2 ? [0.1, 0.2] : [0, 0.3, 0.42]); }
  for (const z of [-1, 1]) p.box(2, 0.92, 0.05, M(0, 0.34, z * 2.16), p.look.lamp, [0, 0.3, 0.32]); p.box(0.06, 2, 1, M(p.road * 1.29, -0.16, 1.66, 0, 0.25 * p.road, 0), '#93999d', STEEL, 0.03); p.lamp(...V(0, 0.25, 0).applyMatrix4(m).toArray(), 0.12, false, 9);
  // the arm it hung from, its wheels, and the rope that came down with it
  const top = V(0, 4.3, 0).applyMatrix4(m), foot = V(0, 1.3, 0.5).applyMatrix4(m), foot2 = V(0, 1.3, -0.5).applyMatrix4(m); p.bar(foot, top, 0.09, '#5f656a'); p.bar(foot2, top, 0.09, '#5f656a'); p.box(0.24, 0.3, 2.1, M(0, 4.35, 0), '#5f656a', STEEL, 0.05); for (const z of [-0.8, -0.27, 0.27, 0.8]) p.drum(0.24, 0.24, 0.13, M(0.18, 4.6, z, 0, 0, Math.PI / 2), '#3e4347', STEEL, 20);
  const x0 = -p.road * 6.2, h = 11.8, mid = p.lattice(x0, -4.6, h, 1.05, 0.5, 1.1, '#7f858a', 1.5), head = mid(1); p.box(0.4, 0.36, 5.4, p.at(head.x, head.y, head.z, 0, 0.3, 0.04, 1, 1, 1, false), '#7f858a', STEEL, 0.05); for (const s of [-2.3, 2.3]) for (let k = 0; k < 3; k++) p.drum(0.3, 0.3, 0.14, p.at(head.x + 0.24, head.y + 0.32, head.z + s + (k - 1) * 0.6, 0, 0.3, Math.PI / 2, 1, 1, 1, false), '#43484c', STEEL, 20);
  p.line([V(head.x, head.y + 0.6, head.z + 2.3), V((head.x + top.x) / 2, (head.y + top.y) / 2 - 1.7, (head.z + top.z) / 2 + 0.7), top.clone().add(V(0, 0.55, 0)), V(top.x + p.road * 3, top.y - 1.6, top.z + 1.5), V(p.road * 6.4, p.ground(p.road * 6.4, 3.4) + 0.1, 3.4), V(p.road * 8, p.ground(p.road * 8, 3.7) + 0.06, 3.7)], 0.05, '#4a4c4e', STEEL, 60);
  // ice has grown round it and hangs from the roof
  for (let k = 0; k < 11; k++) { const a = k / 11 * Math.PI * 2 + R() * 0.3, d = 1.7 + R() * 1.6; block(p, Math.cos(a) * d * 0.95, 0.15 + R() * 0.3, Math.sin(a) * d * 1.35, 0.75 + R() * 0.85, 0.75, p.pick(['#8db8cb', '#a9cbd8', '#7aaabf']), ICE); }
  for (let k = 0; k < 26; k++) { const side = k % 2 ? 1 : -1, l = 0.35 + R() * 1.05, w = V(side * 1.22, 1.24, (R() - 0.5) * 4.4).applyMatrix4(m); p.add(new THREE.ConeGeometry(0.045 + R() * 0.05, l, 6), p.at(w.x, w.y - l / 2, w.z, Math.PI, 0, 0, 1, 1, 1, false), '#b4d3df', ICE); }
  earth(-7, 7, -8, 8, 0.8, (x, z) => { const y = 1.1 * Math.exp(-((x + p.road * 1.6) ** 2 * 0.13 + z * z * 0.045)) * (0.85 + 0.3 * wave(x, z, 3)); return [y, Math.min(1, y * 1.8)]; });
}

/** the end of an avalanche, and the engine of somebody who did not get away; the poles are from those who came to look */
function slide(p: Place, earth: Earth) {
  const { R } = p, k0 = R() * 9, c = p.paint, tall = (x: number, z: number) => { const a = Math.atan2(z, x), d = Math.hypot(x * 0.92, z) / (8.6 + 1.5 * Math.sin(a * 3 + k0) + 0.9 * Math.sin(a * 7 - k0)); return Math.max(0, 1 - d) ** 0.8 * 4.3 * (0.86 + 0.24 * wave(x * 0.6 + k0, z * 0.6, 2)); };
  earth(-12, 12, -12, 12, 0.8, (x, z) => { const y = tall(x, z); return [y, Math.min(1, y * 2.4)]; });
  for (let k = 0; k < 34; k++) { const a = R() * 6.28, d = 2.5 + 7.6 * Math.sqrt(R()), x = Math.cos(a) * d, z = Math.sin(a) * d, r = (0.3 + 1.05 * R() ** 2) * (d > 7 ? 1.15 : 0.9); block(p, x, tall(x, z) + r * 0.12, z, r, 0.72, p.pick(['#e3eaf1', '#d3dee8', '#c0d2de']), SNOW); }
  // the engine, nose down in the snow
  const y = tall(p.road * 2.6, 0.8), m = p.at(p.road * 2.6, y + 1.5, 0.8, -0.95, p.road * 0.9, 0.18), M = (x: number, h: number, z: number, rx = 0, ry = 0, rz = 0) => m.clone().multiply(new THREE.Matrix4().compose(V(x, h, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(1, 1, 1))), prof = [[0.92, -3.1], [1.14, -2.7], [1.2, -1.6], [1.12, 0.2], [0.96, 1.5], [0.74, 2.5], [0.66, 2.7], [0.58, 2.62], [0.62, 1.6]].map(([q, h]) => new THREE.Vector2(q, h));
  p.add(new THREE.LatheGeometry(new THREE.SplineCurve(prof).getPoints(50), 44), M(0, 0, 0), c, PAINT); for (const [h, q] of [[-1.5, 1.24], [0.1, 1.17], [1.5, 1.0]]) p.add(new THREE.TorusGeometry(q, 0.06, 8, 44), M(0, h, 0, Math.PI / 2), '#565b5f', STEEL); p.drum(0.62, 0.5, 0.3, M(0, 2.35, 0), '#17191b', [0.4, 0.5], 32);
  for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2; p.box(0.05, 0.62, 0.17, M(Math.cos(a) * 0.66, 2.86, Math.sin(a) * 0.66, 0, -a, 0).multiply(new THREE.Matrix4().makeRotationZ(-0.24 - 0.2 * R())), '#6d5a4c', STEEL, 0.02); } for (let k = 0; k < 4; k++) { const a = k * 1.571 + 0.5; p.line([V(Math.cos(a) * 1.16, -1, Math.sin(a) * 1.16), V(Math.cos(a) * 1.3, 0.2, Math.sin(a) * 1.3), V(Math.cos(a) * 1.08, 1.5, Math.sin(a) * 1.08)].map(v => v.applyMatrix4(m)), 0.06, '#8a5e3c', STEEL, 14); }
  for (const s of [-1, 1]) { const a = V(0, 0.4, s * 1.1).applyMatrix4(m); p.bar(a, a.clone().add(V(-p.road * (1.5 + R()), 1.3 + R(), s * 1.2)), 0.11, '#62676b', STEEL, 8); } p.lamp(...V(0, 2.5, 0).applyMatrix4(m).toArray(), 0.1, false, 5);
  for (let k = 0; k < 7; k++) { const x = p.road * (5.6 - k * 1.5), z = 4.4 + Math.sin(k) * 1.2, h = tall(x, z); p.bar(V(x, p.ground(x, z) + h - 0.4, z), V(x + 0.1 * (R() - 0.5), p.ground(x, z) + h + 2.6, z), 0.035, '#c2632f', PAINT, 6); if (k % 2 === 0) p.cloth(0.62, 0.42, p.at(x + 0.33, h + 2.3, z, 0, 0.2, 0), p.look.cloth[0], 0.05); }
  for (let k = 0; k < 3; k++) { const x = -p.road * (3 + k * 2), z = (R() - 0.5) * 8, h = tall(x, z); p.bar(V(x - 1.6, p.ground(x, z) + h - 0.5, z - 1), V(x + 1.2, p.ground(x, z) + h + 1.3 + R(), z + 0.9), 0.14, '#4f4238', DULL, 8); }
}

/** a place to sit out of the wind: a niche of old stone, dug free this morning. The figure in it has no face, only folded hands round a ring */
function niche(p: Place, earth: Earth) {
  const { R } = p, st = p.look.stone, yaw = p.road > 0 ? Math.PI / 2 : -Math.PI / 2, T = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => p.at(0, 0, 0, 0, yaw, 0).multiply(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(1, 1, 1))), rough = (w: number, h: number, d: number, m: THREE.Matrix4, tone = st) => { const s = R() * 20; p.add(new THREE.BoxGeometry(w, h, d, 6, 6, 4), m, tone, DULL, v => { const q = 0.05 * wave(v.x * 2.3 + s, v.y * 2.3, v.z * 2.3); v.x += q; v.y += q * 0.6; v.z += q; }); };
  for (let k = 0; k < 3; k++) rough(6.4 - k * 1.1, 0.42, 4.6 - k * 0.9, T(0, 0.1 + k * 0.4, 0.5 - k * 0.35)); // (z = towards the road)
  rough(5.4, 5.6, 0.9, T(0, 3.6, -1.7), '#5a5e64'); for (const x of [-1, 1]) for (let k = 0; k < 6; k++) rough(0.95 + (k % 2) * 0.22, 0.62, 1.7, T(x * 1.95, 1.55 + k * 0.62, -0.7, 0, 0, (R() - 0.5) * 0.02), k % 2 ? st : '#6c747d');
  for (let k = 0; k < 9; k++) { const a = Math.PI * (k + 0.5) / 9, q = 1.96; rough(0.98, 0.7, 1.75, T(Math.cos(a) * q, 5.2 + Math.sin(a) * q * 0.86, -0.7, 0, 0, a), k === 4 ? '#8d6a45' : k % 2 ? st : '#6c747d'); }
  rough(6.6, 0.4, 3, T(0, 7.45, -0.5, 0.03)); rough(5.4, 0.34, 2.5, T(0, 7.85, -0.55, 0.03), '#5a5e64');
  // the figure: a robe in long folds, a head bowed under a hood
  const robe = [[1.12, 0], [1.16, 0.16], [1.02, 0.55], [0.86, 1.2], [0.74, 1.75], [0.6, 2.15], [0.34, 2.38], [0, 2.42]].map(([q, h]) => new THREE.Vector2(q, h)); p.add(new THREE.LatheGeometry(new THREE.SplineCurve(robe).getPoints(40), 56), T(0, 1.22, -0.72), '#8e969e', DULL, v => { const a = Math.atan2(v.z, v.x), t = Math.min(1, v.y / 2.2); v.x *= 1 + 0.05 * Math.sin(a * 15) * (1 - t); v.z *= (1 + 0.05 * Math.sin(a * 15) * (1 - t)) * 0.8; if (v.z > 0) v.z += 0.22 * Math.exp(-((v.y - 0.5) ** 2) * 5); });
  p.add(new THREE.SphereGeometry(0.46, 28, 20), T(0, 3.82, -0.58, 0.3), '#8e969e', DULL, v => { v.y *= 1.16; if (v.z > 0.24) v.z = 0.24 - (v.z - 0.24) * 0.9; }); p.add(new THREE.TorusGeometry(0.4, 0.07, 10, 34), T(0, 2.5, 0.12, 0.25), '#a8743f', STEEL); for (const x of [-1, 1]) p.add(new THREE.SphereGeometry(0.2, 14, 10), T(x * 0.34, 2.32, 0.1, 0, 0, x * 0.5), '#8e969e', DULL, v => { v.y *= 1.5; });
  // a bowl of fire, plates on a rope that chime, the broom of whoever keeps the place
  p.drum(0.24, 0.5, 0.36, T(1.5, 1.42, 1.1), '#5a4634', STEEL, 22, true); const fire = V(1.5, 1.62, 1.1).applyMatrix4(T(0, 0, 0)); p.lamp(fire.x, fire.y, fire.z, 0.24, false, 8);
  const rope = Array.from({ length: 9 }, (_, k) => V(-3.4 + k * 0.85, 6.7 - 1.15 * Math.sin((k / 8) * Math.PI), 0.95)); p.line(rope.map(v => v.clone().applyMatrix4(T(0, 0, 0))), 0.03, '#55493c', CLOTH, 40); rope.forEach((v, k) => { if (k && k < 8) p.box(0.24, 0.46, 0.02, T(v.x, v.y - 0.32, v.z, 0, (R() - 0.5) * 1.2, 0), k % 2 ? '#a8743f' : '#93999d', STEEL, 0.008); }); p.bar(V(-2.5, 1.35, 0.6).applyMatrix4(T(0, 0, 0)), V(-2.75, 4.1, -0.2).applyMatrix4(T(0, 0, 0)), 0.035, '#6e5a42', DULL, 6); p.add(new THREE.ConeGeometry(0.24, 0.7, 14), T(-2.47, 1.2, 0.68, 0.2), '#a08a5c', CLOTH);
  earth(-7, 7, -7, 7, 0.75, (x, z) => { const a = x * p.road, y = 1.9 * Math.exp(-((a + 2.6) ** 2 * 0.1 + z * z * 0.05)) + 1.25 * (Math.exp(-((a - 1.8) ** 2 * 0.3 + (z - 4.3) ** 2 * 0.42)) + Math.exp(-((a - 1.8) ** 2 * 0.3 + (z + 4.3) ** 2 * 0.42))), free = a > -0.6 && a < 5 && Math.abs(z) < 2.4 ? 0 : 1; return [y * free, Math.min(1, y * 1.8) * free]; });
}

function piece(p: Place, q: LitterSpot, x: number, z: number) {
  const { R, look } = p, L = q.size, wood = look.wood ?? '#8a7b66', dx = Math.sin(q.yaw), dz = Math.cos(q.yaw);
  /** lying on the land from end to end; `lift` = how far its middle line stays above it */
  const lay = (lift: number, roll = 0) => { const a = p.ground(x - dx * L / 2, z - dz * L / 2), b = p.ground(x + dx * L / 2, z + dz * L / 2); return p.at(x, (a + b) / 2 + lift, z, Math.PI / 2 - Math.atan2(b - a, L), q.yaw, roll, 1, 1, 1, false); };
  switch (q.kind) {
    case 'log': {
      const r = 0.05 + L * 0.036, k = R() * 9, m = lay(r * 0.45), bow = (y: number) => Math.sin(y / L * 2.6 + k) * L * 0.035;
      p.add(new THREE.CylinderGeometry(r * 0.6, r, L, 9, 7), m, wood, DULL, v => { const s = 1 + 0.16 * wave(v.x * 6 + k, v.y * 1.3, v.z * 6); v.x = v.x * s + bow(v.y); v.z *= s; });
      for (let i = 0; i < 2 + L * 0.5; i++) { const y = (R() - 0.3) * L * 0.62, a = R() * 6.28, l = L * (0.05 + 0.13 * R()), g = new THREE.CylinderGeometry(r * 0.1, r * 0.3, l, 5, 1); g.translate(0, l / 2 + r * 0.6, 0); p.add(g, m.clone().multiply(new THREE.Matrix4().makeTranslation(bow(y), y, 0)).multiply(new THREE.Matrix4().makeRotationY(a)).multiply(new THREE.Matrix4().makeRotationZ(-1.15)), wood, DULL); }
      if (L > 3.4) for (let i = 0; i < 7; i++) { const a = i * 0.9 + R() * 0.4, l = r * (2 + 2.4 * R()), g = new THREE.CylinderGeometry(r * 0.08, r * 0.3, l, 5, 2); g.translate(0, l / 2, 0); p.add(g, m.clone().multiply(new THREE.Matrix4().makeTranslation(bow(-L / 2), -L / 2 + 0.05, 0)).multiply(new THREE.Matrix4().makeRotationY(a)).multiply(new THREE.Matrix4().makeRotationZ(1.3 + R() * 0.5)), wood, DULL); }
      break;
    }
    case 'plank': p.add(new THREE.BoxGeometry(0.17 + 0.14 * q.tint, L, 0.045, 1, 4, 1), lay(0.03, Math.PI / 2 + (R() - 0.5) * 0.3), wood, DULL, v => { v.z += Math.sin(v.y / L * 2.4 + q.tint * 6) * 0.05; }); break;
    case 'net': { const c = p.pick(['#4d6a66', '#6a5b48', '#3f5663']), k = R() * 9; p.add(new THREE.SphereGeometry(L / 2, 18, 8, 0, 6.2832, 0, Math.PI / 2), p.at(x, -0.04, z, 0, q.yaw, 0, 1, 0.34, 0.8), c, CLOTH, v => v.multiplyScalar(1 + 0.3 * wave(v.x * 3 + k, v.y * 5, v.z * 3) + 0.08 * wave(v.x * 11, v.y * 11 + k, v.z * 11))); for (let i = 0; i < 6; i++) { const a = R() * 6.28, d = L * (0.2 + 0.4 * R()); p.add(new THREE.SphereGeometry(0.11, 8, 6), p.at(x + Math.cos(a) * d, 0.1, z + Math.sin(a) * d), i % 2 ? '#b8502c' : '#d6d0bf', PAINT); } break; }
    case 'drum': p.barrel(x, z, q.tint < 0.42); break;
    case 'crate': p.crate(x, -0.04, z, L, L * (0.55 + 0.3 * q.tint), L * (0.8 + 0.5 * R()), q.yaw, (R() - 0.5) * 0.12); break;
    case 'rotor': { const r = L / 2, m = p.at(x, 0.1, z, -Math.PI / 2 + (R() - 0.5) * 0.35, q.yaw, 0), n = 9; p.add(new THREE.TorusGeometry(r * 0.95, r * 0.045, 5, 26), m, '#6d7074', STEEL); p.drum(r * 0.24, r * 0.3, r * 0.34, m.clone().multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)), '#55585c', STEEL, 12); for (let i = 0; i < n; i++) if (R() > 0.14) { const g = new THREE.BoxGeometry(r * 0.2, r * 0.68, 0.025, 1, 2, 1); g.rotateY(0.6); g.translate(0, r * 0.6, 0); g.rotateZ(i / n * 6.2832); p.add(g, m, '#8f9396', STEEL); } break; }
    case 'pipe': { const r = 0.12 + 0.17 * q.tint; p.add(new THREE.CylinderGeometry(r, r, L, 13, 1, true), lay(r * 0.7), p.paint, PAINT); p.add(new THREE.TorusGeometry(r * 1.12, r * 0.16, 5, 14), lay(r * 0.7).multiply(new THREE.Matrix4().makeTranslation(0, L * 0.47, 0)).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)), '#54565a', STEEL); break; }
    case 'panel': { const c = R() < 0.6 ? PODS[Math.floor(q.tint * PODS.length) % PODS.length].colors[R() < 0.7 ? 0 : 1] : p.paint; p.sheet(L, L * (0.45 + 0.4 * R()), p.at(x, L * 0.05, z, -Math.PI / 2 + (R() - 0.5) * 0.7, q.yaw, (R() - 0.5) * 0.4), c, PAINT, 0.45 * R()); break; }
    case 'strut': p.add(new THREE.CylinderGeometry(0.022 + 0.02 * q.tint, 0.03 + 0.02 * q.tint, L, 5, 4), lay(0.05), '#7c8084', STEEL, v => { v.x += Math.sin(v.y / L * 3 + q.tint * 6) * L * 0.09; }); break;
    case 'shard': p.torn(L * 1.5, 0.45 + 0.5 * R(), p.at(x, L * 0.1, z, -Math.PI / 2 + (R() - 0.5) * 1.1, q.yaw, (R() - 0.5) * 0.9), R() < 0.45 ? PODS[Math.floor(q.tint * PODS.length) % PODS.length].colors[0] : METAL[p.pick(['steel', 'steel', 'copper', 'chrome'])], STEEL); break;
    default: break; // (stones come from the rock kit)
  }
}
/** Cells of the three rings (m): what is seen from close by only is switched in small cells. */
const CELLS = [120, 230, 340];
export interface Litter { meshes: { mesh: THREE.InstancedMesh; x: number; z: number; view: number; /** half of its cell's diagonal, m */ pad: number }[]; pieces: number; triangles: number }
export function addLitter(spots: LitterSpot[], theme: ThemeDef, group: THREE.Object3D, disp: { dispose: () => void }[], o: { land: Land; material: THREE.Material; seed: number }): Litter {
  const look = LOOKS[theme.id] ?? LOOKS.desert, cells = new Map<string, { x: number; z: number; ring: 0 | 1 | 2; list: LitterSpot[] }>(), out: Litter = { meshes: [], pieces: 0, triangles: 0 };
  for (const q of spots) { if (q.kind === 'stone') continue; const c = CELLS[q.ring], i = Math.floor(q.x / c), j = Math.floor(q.z / c), key = `${q.ring},${i},${j}`; let e = cells.get(key); if (!e) cells.set(key, (e = { x: (i + 0.5) * c, z: (j + 0.5) * c, ring: q.ring, list: [] })); e.list.push(q); }
  let n = 0;
  for (const c of cells.values()) {
    const site: StorySite = { kind: 'dump', i: 0, side: 1, x: c.x, y: o.land(c.x, c.z), z: c.z, r: 0, top: 0, yaw: 0, seed: o.seed + 101 * n++ }, p = new Place(site, o.land, look, 1, 1); for (const q of c.list) piece(p, q, q.x - c.x, q.z - c.z);
    const m = p.build(o.material); m.name = `litter ${c.ring}`; m.castShadow = c.ring > 0; group.add(m); disp.push(m.geometry); out.meshes.push({ mesh: m, x: c.x, z: c.z, view: LITTER_VIEW[c.ring], pad: CELLS[c.ring] * 0.71 }); out.pieces += c.list.length; out.triangles += m.geometry.index!.count / 3;
  }
  return out;
}

export interface StoryPlaces { material: THREE.Material; sites: StorySite[]; meshes: { mesh: THREE.InstancedMesh; site: StorySite }[]; triangles: number }
/** Both materials of these places, for the check of the shaders (tools/ci/shaderlimits.ts). */
export const storyMaterials = (themeId: string): THREE.Material[] => [relicMaterial(LOOKS[themeId] ?? LOOKS.desert), sootMaterial()];
export function addStoryPlaces(sites: StorySite[], theme: ThemeDef, group: THREE.Object3D, disp: { dispose: () => void }[], o: { /** height of the DRAWN land */ land: Land; /** the stony ground beside the road, blended by `aFade`, and the order it is drawn in */ soil: THREE.Material; soilOrder: number; /** metres per tile of its picture */ tile: number; detail: number }): StoryPlaces {
  const look = LOOKS[theme.id] ?? LOOKS.desert, mat = relicMaterial(look), out: StoryPlaces = { material: mat, sites, meshes: [], triangles: 0 }; disp.push(mat); let soot: THREE.MeshStandardNodeMaterial | null = null;
  for (const s of sites) {
    const free = s.kind === 'span' || s.kind === 'duct' || s.kind === 'raft', p = new Place(s, free ? () => s.y : o.land, look, Math.min(1, Math.max(0.4, o.detail)));
    const earth: Earth = (x0, x1, z0, z1, cell, rise) => {
      const nx = Math.ceil((x1 - x0) / cell), nz = Math.ceil((z1 - z0) / cell), pos: number[] = [], uv: number[] = [], fade: number[] = [], idx: number[] = [], burnt: number[] = [], v = V();
      for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = x0 + (x1 - x0) * i / nx, z = z0 + (z1 - z0) * j / nz, [h, w, b = 0] = rise(x, z), edge = i === 0 || j === 0 || i === nx || j === nz; v.set(x, p.ground(x, z) + 0.05 + Math.max(0, h), z).applyMatrix4(p.turn); pos.push(v.x, v.y, v.z); uv.push((s.x + v.x) / o.tile, (s.z + v.z) / o.tile); fade.push(edge ? 0 : Math.min(1, Math.max(0, w))); burnt.push(edge ? 0 : Math.min(1, Math.max(0, b))); }
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; if (fade[a] + fade[a + 1] + fade[b] + fade[b + 1] > 0) idx.push(a, b, a + 1, a + 1, b, b + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aFade', new THREE.Float32BufferAttribute(fade, 1)); g.setIndex(idx); g.computeVertexNormals();
      const m = single(g, o.soil, 'story earth', s); m.renderOrder = o.soilOrder; group.add(m); disp.push(g); out.meshes.push({ mesh: m, site: s }); out.triangles += idx.length / 3;
      if (!burnt.some(b => b > 0)) return;
      const id: number[] = []; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; if (burnt[a] + burnt[a + 1] + burnt[b] + burnt[b + 1] > 0) id.push(a, b, a + 1, a + 1, b, b + 1); }
      const q = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv']) q.setAttribute(k, g.attributes[k]); q.setAttribute('aFade', new THREE.Float32BufferAttribute(burnt, 1)); q.setIndex(id);
      if (!soot) { soot = sootMaterial(); disp.push(soot); } const f = single(q, soot, 'story soot', { x: s.x, y: s.y + 0.03, z: s.z }); f.renderOrder = o.soilOrder + 1; group.add(f); disp.push(q); out.meshes.push({ mesh: f, site: s }); out.triangles += id.length / 3;
    };
    switch (s.kind) {
      case 'crash': crash(p, earth); break; case 'hull': hull(p, earth); break; case 'drill': drill(p, earth); break; case 'mast': case 'relay': mast(p); break; case 'dump': dump(p); break; case 'pipe': pipe(p, earth); break;
      case 'gondola': gondola(p, earth); break; case 'slide': slide(p, earth); break; case 'niche': niche(p, earth); break;
      case 'crawler': crawler(p, theme.id === 'oovo'); break; case 'cairn': cairn(p); break; case 'tents': tents(p, earth); break; case 'boat': boat(p, earth); break; case 'capsule': capsule(p, earth); break; case 'ruin': ruin(p, earth); break; case 'span': span(p, theme.id === 'ice'); break; case 'duct': duct(p); break; case 'raft': raft(p); break;
    }
    const m = p.build(mat); group.add(m); disp.push(m.geometry); out.meshes.push({ mesh: m, site: s }); out.triangles += m.geometry.index!.count / 3;
  }
  return out;
}
