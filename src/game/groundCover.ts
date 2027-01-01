import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { ThemeDef } from './data';
import type { GfxSettings } from './settings';
import type { TerrainField } from './terrain';
import type { TrackData } from './trackBuilder';
import type { TexSet } from './textures';
import { sectorView, type SectorCell } from './sectorView';
import { registerScenery } from './trackMesh';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { abs, clamp, color, cos, interleavedGradientNoise, length, normalWorldGeometry, oneMinus, positionGeometry, positionLocal, positionView, positionWorld, pow, screenCoordinate, sin, smoothstep, texture, time, uv, vec3, vertexColor } = TSL;

/**
 * Ground cover: grass, reeds, ferns, flowers, bushes, desert agave, dry scrub, mossy logs, stones, pebbles,
 * ice shards, crystals, glowing fungi, volcanic scoria.
 *  - Fast placement: uses TerrainField.sampleCover() (1 spatial lookup per instance instead of 4 → ~3× faster load).
 *  - Two-tier LOD for bushes/shrubs: crisp 3D geometry in near range (≤ 185 m) + lightweight crossed-card
 *    botanical impostor silhouettes from 155 m out to 540 m with seamless dithered crossover (no sorting, no pop).
 *  - Stored per 150 m cell as InstancedMesh → frustum + distance culling, GPU wind sway.
 */
type Disp = { dispose: () => void }[];
type RGB = [number, number, number];
function h2(x: number, y: number) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }

function part(g: THREE.BufferGeometry, m: THREE.Matrix4 | null, colFn: (x: number, y: number, z: number) => RGB, upNormals = false, keepUv = false) {
  const ng = g.index ? g.toNonIndexed() : g; if (ng !== g) g.dispose();
  if (m) ng.applyMatrix4(m);
  if (ng.attributes.uv && !keepUv) ng.deleteAttribute('uv');
  if (!ng.attributes.normal) ng.computeVertexNormals();
  const p = ng.attributes.position as THREE.BufferAttribute; const c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const [r, gg, b] = colFn(p.getX(i), p.getY(i), p.getZ(i)); c[i * 3] = r; c[i * 3 + 1] = gg; c[i * 3 + 2] = b; }
  ng.setAttribute('color', new THREE.BufferAttribute(c, 3));
  if (upNormals) { const n = ng.attributes.normal as THREE.BufferAttribute; for (let i = 0; i < n.count; i++) { const x = n.getX(i) * 0.35, y = Math.abs(n.getY(i)) * 0.35 + 0.65, z = n.getZ(i) * 0.35; const l = Math.hypot(x, y, z); n.setXYZ(i, x / l, y / l, z / l); } }
  return ng;
}
const merge = (list: THREE.BufferGeometry[]) => { const g = mergeGeometries(list)!; list.forEach(x => x.dispose()); g.computeBoundingSphere(); return g; };
const M = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
function lumpy(g: THREE.BufferGeometry, amp: number, seed: number) {
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const k = 1 + (h2(Math.round(x * 5 + seed), Math.round(y * 5 + z * 3)) - 0.5) * amp + Math.sin(x * 3.1 + seed) * Math.sin(z * 2.7) * amp * 0.5; p.setXYZ(i, x * k, y * k, z * k); }
  g.deleteAttribute('normal'); g.computeVertexNormals(); return g;
}
const shade = (c: RGB, f: number): RGB => [c[0] * f, c[1] * f, c[2] * f];



function mossyLog(seed: number) {
// (2OH: it was a tube of seven sides in two flat colours. Now bark in ridges, a bend, a bough hole, ends torn to splinters, two stumps of boughs, moss only where rain lies)
  const r = (n: number) => { const v = Math.sin(seed * 12.9898 + n * 78.233) * 43758.5453; return v - Math.floor(v); }, SIDES = 18, RINGS = 11, L = 2.3, pos: number[] = [], idx: number[] = [], bend = (x: number) => 0.07 * Math.sin(x * 1.3 + r(1) * 6), girth = (x: number) => 0.215 - 0.03 * x + 0.018 * Math.sin(x * 5 + r(2) * 6);
  const ring = (x: number, k: number, torn: number) => { for (let a = 0; a < SIDES; a++) { const w = a / SIDES * Math.PI * 2, bark = 1 + 0.075 * Math.sin(w * 7 + x * 1.1 + r(3) * 6) + 0.045 * Math.sin(w * 13 - x * 2.3), q = girth(x) * bark * k; pos.push(x + torn * (0.5 + 0.5 * Math.sin(a * 2.7 + r(4) * 9)) , 0.17 + q * Math.cos(w) * 0.94, bend(x) + q * Math.sin(w)); } };
  const ends = [[-L / 2 + 0.16, 0.34, 0.06], [-L / 2 + 0.05, 0.72, -0.1], [-L / 2, 0.98, -0.13]], all: [number, number, number][] = [...ends as [number, number, number][]]; for (let i = 1; i < RINGS; i++) all.push([-L / 2 + L * i / RINGS, 1, 0]); all.push([L / 2, 0.98, 0.13], [L / 2 - 0.05, 0.7, 0.1], [L / 2 - 0.17, 0.32, -0.05]);
  for (const [x, k, t] of all) ring(x, k, t); for (let i = 0; i + 1 < all.length; i++) for (let a = 0; a < SIDES; a++) { const p0 = i * SIDES + a, p1 = i * SIDES + (a + 1) % SIDES, q0 = p0 + SIDES, q1 = p1 + SIDES; idx.push(p0, p1, q0, p1, q1, q0); }
  for (const [at, dir] of [[0, 1], [all.length - 1, -1]] as const) { const c = pos.length / 3, b = at * SIDES; pos.push(all[at][0] + dir * 0.03, 0.17, bend(all[at][0])); for (let a = 0; a < SIDES; a++) idx.push(c, b + (dir > 0 ? (a + 1) % SIDES : a), b + (dir > 0 ? a : (a + 1) % SIDES)); }
  for (const [x, w, len] of [[-0.42 + 0.2 * r(5), 0.7, 0.3], [0.5 - 0.2 * r(6), -0.95, 0.22]]) { const c = pos.length / 3, d = [0.35, Math.cos(w) * 0.94, Math.sin(w)], n = 7; for (const [t, k] of [[0.4, 0.085], [0.8, 0.062], [1, 0.05]]) for (let a = 0; a < n; a++) { const v = a / n * Math.PI * 2, o = girth(x) * 0.8 + len * t; pos.push(x + d[0] * len * t + k * Math.cos(v), 0.17 + d[1] * o - d[2] * k * Math.sin(v), bend(x) + d[2] * o + d[1] * k * Math.sin(v)); } for (let q = 0; q < 2; q++) for (let a = 0; a < n; a++) { const p0 = c + q * n + a, p1 = c + q * n + (a + 1) % n; idx.push(p0, p0 + n, p1, p1, p0 + n, p1 + n); } for (let a = 1; a + 1 < n; a++) idx.push(c + 2 * n, c + 2 * n + a + 1, c + 2 * n + a); }
  const log = new THREE.BufferGeometry(); log.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); log.setIndex(idx); log.computeVertexNormals();
  return part(log, null, (x, y) => { const core = Math.abs(x) > L / 2 - 0.1, moss = y > 0.27 + Math.sin(x * 4.1 + r(7) * 6) * 0.045 + Math.sin(x * 11) * 0.02, v = 0.86 + 0.28 * (0.5 + 0.5 * Math.sin(x * 23 + y * 41)); return core && y < 0.3 ? [0.15 * v, 0.095 * v, 0.05 * v] : moss ? [0.032 * v, 0.046 * v, 0.014 * v] : [0.056 * v, 0.038 * v, 0.025 * v]; });
}
function stone(seed: number, c: RGB, flat = 0.6, amp = 0.45, snow = false) {
  return part(lumpy(new THREE.IcosahedronGeometry(1, 1), amp, seed), M(0, 0.25, 0, 0, 0, 0, 1, flat, 1), (x, y, z) => {
    const v = 0.78 + h2(Math.round(x * 4), Math.round(y * 4 + z * 2)) * 0.38;
    if (snow && y > 0.28 + Math.sin(x * 5 + z * 3) * 0.08) return [0.92, 0.96, 1.0];
    return shade(c, v);
  });
}
function pebbles(seed: number, c: RGB) {
  const list: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 7; k++) { const a = h2(k, seed) * 6.28, d = Math.sqrt(h2(k + 3, seed)) * 0.6, r = 0.07 + h2(k + 6, seed) * 0.12; list.push(part(lumpy(new THREE.IcosahedronGeometry(1, 0), 0.4, seed + k), M(Math.cos(a) * d, r * 0.4, Math.sin(a) * d, 0, a, 0, r, r * 0.6, r), () => shade(c, 0.74 + h2(k, seed + 1) * 0.52))); }
  return merge(list);
}
function shards(seed: number, c: RGB, n = 3, r = 0.22, h = 1.2, sides = 5) {
  const list: THREE.BufferGeometry[] = [];
  for (let k = 0; k < n; k++) {
    const hh = h * (0.6 + h2(k, seed) * 0.6), rr = r * (0.7 + h2(k + 2, seed) * 0.5); const a = (k / n) * 6.28 + h2(k + 4, seed);
    const body = new THREE.CylinderGeometry(rr, rr * 1.12, hh * 0.72, sides); body.translate(0, hh * 0.36, 0);
    const tip = new THREE.ConeGeometry(rr, hh * 0.28, sides); tip.translate(0, hh * 0.86, 0);
    const m = M(Math.cos(a) * r * 1.2, 0, Math.sin(a) * r * 1.2, Math.cos(a) * 0.35, 0, Math.sin(a) * 0.35);
    list.push(part(body, m, () => shade(c, 0.84)), part(tip, m, () => shade(c, 1.18)));
  }
  return merge(list);
}
function fungus(seed: number) {
  const list: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 5; k++) {
    const a = h2(k, seed) * 6.28, d = k ? 0.2 + h2(k + 2, seed) * 0.4 : 0, s = 0.6 + h2(k + 5, seed) * 0.7;
    const st = new THREE.CylinderGeometry(0.05, 0.07, 0.32, 6); st.translate(0, 0.16, 0);
    const cap = new THREE.SphereGeometry(0.21, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2); cap.scale(1, 0.55, 1); cap.translate(0, 0.3, 0);
    const m = M(Math.cos(a) * d, 0, Math.sin(a) * d, 0, 0, 0, s);
    list.push(part(st, m, () => [0.82, 0.8, 0.7]), part(cap, m, () => [0.62, 0.88, 0.36]));
  }
  return merge(list);
}

/** `rock` = the stone's own colour: such a piece gets the world's rock photo set on top (see `coverMaterial`). */
interface Built { geo: THREE.BufferGeometry; lod?: THREE.BufferGeometry; h: number; rock?: RGB }
const rockOf = (c: RGB, mk: (c: RGB) => THREE.BufferGeometry, h: number): Built => ({ geo: mk(c), h, rock: c });
const GEO: Record<string, (s: number) => Built> = {
  log: s => ({ geo: mossyLog(s), h: 0.4 }),
  stone: s => rockOf([0.55, 0.42, 0.32], c => stone(s, c), 0.8),
  stoneGrey: s => rockOf([0.42, 0.42, 0.4], c => stone(s, c), 0.8),
  stoneViolet: s => rockOf([0.36, 0.3, 0.44], c => stone(s, c), 0.8),
  snowRock: s => rockOf([0.32, 0.36, 0.42], c => stone(s, c, 0.7, 0.45, true), 0.9),
  scoria: s => rockOf([0.12, 0.1, 0.09], c => stone(s, c, 0.65, 0.7), 0.8),
  ember: s => rockOf([0.1, 0.08, 0.07], c => stone(s, c, 0.75, 0.55), 0.9),
  pebbles: s => rockOf([0.5, 0.4, 0.3], c => pebbles(s, c), 0.2),
  pebblesGrey: s => rockOf([0.45, 0.45, 0.43], c => pebbles(s, c), 0.2),
  iceShard: s => ({ geo: shards(s, [0.62, 0.82, 0.98]), h: 1.3 }),
  crystal: s => ({ geo: shards(s, [0.78, 0.55, 1.0], 5, 0.12, 1.1, 6), h: 1.2 }),
  fungus: s => ({ geo: fungus(s), h: 0.4 }),
};

interface CoverType {
  geo: string; perKm: number; dMin: number; dMax: number; view: number; farView?: number;
  scale: [number, number]; cols?: string[]; slope: number; shadow?: boolean; wind?: number;
  cluster: number; clusterR: number; sink?: number; align?: number; blade?: boolean; rough?: number;
  glow?: 'crystal' | 'fungus' | 'ember' | 'ice'; bias?: number;
}
const W: string[] = ['#ffffff', '#ece6da', '#dcd4c6'];
const SETS: Record<string, CoverType[]> = {
  desert: [
    { geo: 'stone', perKm: 700, bias: 2.1, dMin: 2, dMax: 420, view: 380, scale: [0.25, 1.15], cols: W, slope: 0.9, cluster: 4, clusterR: 6, sink: 0.2, align: 0.8 },
    { geo: 'pebbles', perKm: 520, bias: 2.1, dMin: 0.6, dMax: 45, view: 110, scale: [0.6, 1.4], cols: W, slope: 0.8, cluster: 3, clusterR: 4, align: 1 },
  ],
  ice: [
    { geo: 'snowRock', perKm: 420, bias: 2.1, dMin: 2, dMax: 420, view: 400, scale: [0.4, 1.6], cols: W, slope: 0.9, cluster: 4, clusterR: 8, sink: 0.25, align: 0.8 },
    { geo: 'iceShard', perKm: 240, bias: 2.1, dMin: 3, dMax: 230, view: 270, scale: [0.6, 1.85], cols: W, slope: 0.6, cluster: 3, clusterR: 5, rough: 0.1, glow: 'ice' },
    { geo: 'pebblesGrey', perKm: 320, bias: 2.1, dMin: 0.6, dMax: 40, view: 100, scale: [0.6, 1.3], cols: W, slope: 0.8, cluster: 3, clusterR: 4, align: 1 },
  ],
  jungle: [
    { geo: 'log', perKm: 85, bias: 2.0, dMin: 4, dMax: 180, view: 210, scale: [0.9, 1.8], cols: W, slope: 0.45, cluster: 1, clusterR: 3, align: 0.9 },
  ],
  malastare: [
    { geo: 'fungus', perKm: 155, bias: 2.1, dMin: 3, dMax: 165, view: 195, scale: [0.8, 2.2], cols: W, slope: 0.5, cluster: 3, clusterR: 4, glow: 'fungus' },
    { geo: 'stoneGrey', perKm: 320, bias: 2.1, dMin: 2, dMax: 420, view: 380, scale: [0.3, 1.2], cols: W, slope: 0.9, cluster: 4, clusterR: 6, sink: 0.2, align: 0.8 },
  ],
  lava: [
    { geo: 'scoria', perKm: 680, bias: 2.1, dMin: 2, dMax: 450, view: 430, scale: [0.3, 1.55], cols: W, slope: 0.9, cluster: 5, clusterR: 8, sink: 0.25, align: 0.8, rough: 0.94 },
    { geo: 'ember', perKm: 155, bias: 2.1, dMin: 3, dMax: 265, view: 330, scale: [0.4, 1.35], cols: W, slope: 0.8, cluster: 3, clusterR: 6, sink: 0.25, glow: 'ember' },
  ],
  crystal: [
    { geo: 'iceShard', perKm: 110, bias: 2.1, dMin: 3, dMax: 260, view: 300, scale: [0.5, 1.7], cols: W, slope: 0.6, cluster: 3, clusterR: 6, rough: 0.12 } /* (2R: splinters of ice, no beds of glowing crystal) */,
    { geo: 'stoneGrey', perKm: 190, bias: 2.1, dMin: 2, dMax: 420, view: 380, scale: [0.3, 1.2], cols: W, slope: 0.9, cluster: 4, clusterR: 6, sink: 0.2, align: 0.8 },
  ],
  aquilaris: [
    { geo: 'stoneGrey', perKm: 280, bias: 2.1, dMin: 2, dMax: 400, view: 360, scale: [0.3, 1.25], cols: W, slope: 0.9, cluster: 4, clusterR: 6, sink: 0.2, align: 0.8 },
  ],
};
SETS.mesa = SETS.desert;

/** Metres per repeat of the rock photo set on ground-cover stones (the walls use 15 m – a stone of half a metre would show one blurred patch of it). */
const STONE_TILE = 3.5;

function coverMaterial(t: CoverType, H: number, isImpostor = false, tex?: { map: THREE.Texture; alpha: THREE.Texture }, rock?: { set: TexSet; own: RGB }) {
  const mat = new THREE.MeshStandardNodeMaterial({ vertexColors: true, side: t.blade || isImpostor || /bush|shrub/i.test(t.geo) ? THREE.DoubleSide : THREE.FrontSide });
  mat.roughness = t.rough ?? 0.86; mat.metalness = 0;
  if (tex) mat.map = tex.map;
  if (rock) {
    // Stones and pebbles carry the rock of the world's walls (2026-11-23). Flat vertex colours made them pale lumps beside the
    // photo-textured rock rows and spires – in the shade under a blue sky a desaturated brown turns light grey-blue. The set is
    // projected in world space from the three axes (the pieces have no UVs). The vertex colour stays as a tint: divided by the
    // stone's own mean colour it is ≈ 1 with the facet-to-facet variation, white snow caps, and HALF the hue of the piece (`corr`
    // takes the other half out: with the full hue the pebbles on orange sandstone turned signal orange).
    const k = 1 / STONE_TILE, pw = positionWorld, bw = pow(abs(normalWorldGeometry), vec3(4.0)), w = bw.div(bw.x.add(bw.y).add(bw.z).add(1e-5));
    const m = rock.set.map, mean = (rock.own[0] + rock.own[1] + rock.own[2]) / 3, corr = rock.own.map(c => Math.sqrt(mean / c) / mean);
    mat.colorNode = texture(m, pw.zy.mul(k)).rgb.mul(w.x).add(texture(m, pw.xz.mul(k)).rgb.mul(w.y)).add(texture(m, pw.xy.mul(k)).rgb.mul(w.z)).mul(vec3(corr[0], corr[1], corr[2]));
  }
  // Outline of a textured card (fern frond). The step is steep: far away the smaller mip levels hold 0.5 … 0.7 over the whole frond –
  // read as is, the dither below would thin the plant out to a haze.
  const cut = tex ? smoothstep(0.25, 0.55, texture(tex.alpha, uv()).r) : null;
  if (t.wind && !isImpostor) {
    const k = clamp(positionGeometry.y.div(H), 0, 1); const ph = positionLocal.x.mul(0.07).add(positionLocal.z.mul(0.05));
    mat.positionNode = positionLocal.add(vec3(sin(time.mul(1.9).add(ph)), 0, cos(time.mul(1.4).add(ph.mul(1.3)))).mul(k.mul(k)).mul(t.wind));
  }
  const d = length(positionView);
  if (isImpostor) {
    const far = t.farView ?? 500;
    mat.opacityNode = oneMinus(smoothstep(far * 0.78, far, d));
    mat.alphaTestNode = interleavedGradientNoise(screenCoordinate.xy).mul(0.96).add(0.02);
  } else if (!t.shadow) {
    const fade = oneMinus(smoothstep(t.view * 0.74, t.view, d));
    mat.opacityNode = cut ? cut.mul(fade) : fade;
    mat.alphaTestNode = interleavedGradientNoise(screenCoordinate.xy).mul(0.96).add(0.02);
  }
  if (t.glow === 'crystal') mat.emissiveNode = vertexColor().mul(0.5);
  else if (t.glow === 'ice') mat.emissiveNode = color('#3a8ac8').mul(0.22);
  else if (t.glow === 'fungus') mat.emissiveNode = color('#9aff5a').mul(smoothstep(0.24, 0.3, positionGeometry.y)).mul(0.32);
  else if (t.glow === 'ember') mat.emissiveNode = color('#ff5010').mul(smoothstep(0.86, 0.96, sin(positionGeometry.x.mul(9).add(positionGeometry.z.mul(5))).mul(sin(positionGeometry.y.mul(11).add(positionGeometry.x.mul(3)))).mul(0.5).add(0.5))).mul(2.1);
  return mat;
}


export function buildGroundCover(td: TrackData, theme: ThemeDef, gfx: GfxSettings, field: TerrainField, waterY: number, rng: () => number, group: THREE.Group, disp: Disp, rockSet?: TexSet) {
  const t0 = performance.now();
  let set = SETS[theme.id];
  const cells: SectorCell[] = [];
  if (!set) return { update: (cam: THREE.Vector3) => { void cam; }, count: 0, ms: 0 };
  // 260 m cells cut total InstancedMesh count & draw calls by ~3× while keeping tight frustum & distance culling
  const CELL = 260, PAD = CELL * 0.72; const S = td.main.samples, N = S.length; const km = (N * 2) / 1000; const det = Math.min(1.15, gfx.detail);
  const up = new THREE.Vector3(0, 1, 0), nrm = new THREE.Vector3(), q = new THREE.Quaternion(), qy = new THREE.Quaternion(), pos = new THREE.Vector3(), scl = new THREE.Vector3();
  const cov = { y: 0, edge: 0, gx: 0, gz: 0 };
  let total = 0;
  set.forEach((t, ti) => {
    const random = rng;
    const built = GEO[t.geo](17 + ti * 31);
    const mat = coverMaterial(t, built.h, false, undefined, built.rock && rockSet ? { set: rockSet, own: built.rock } : undefined); disp.push(built.geo, mat);
    if (built.rock) built.geo.name = t.geo; // (harness view `g_<name>`)
    const hasLod = !!(built.lod && t.farView);
    const lodMat = hasLod ? coverMaterial(t, built.h, true) : null;
    if (hasLod) disp.push(built.lod!, lodMat!);

    const byCell = new Map<string, { m: THREE.Matrix4[]; c: THREE.Color[]; x: number; z: number }>();
    const want = Math.round(t.perKm * km * det); let placed = 0, guard = 0;
    const minEdge = t.dMin * 0.7 + 0.4, slope2 = t.slope * t.slope;
    while (placed < want && guard++ < want * 3) {
      const s = S[Math.floor(random() * N)]; const side = random() < 0.5 ? -1 : 1; const e = t.dMin + (t.dMax - t.dMin) * Math.pow(random(), t.bias ?? 1.6);
      const cx = s.x + s.rx * side * (s.hw + e) + s.tx * (random() - 0.5) * 10, cz = s.z + s.rz * side * (s.hw + e) + s.tz * (random() - 0.5) * 10;
      const k = 1 + Math.floor(random() * t.cluster * 2);
      for (let j = 0; j < k && placed < want; j++) {
        const a = random() * Math.PI * 2, r = Math.sqrt(random()) * t.clusterR; const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
        field.sampleCover(x, z, cov);
        if (cov.edge < minEdge || cov.y < waterY + 0.4 || cov.gx * cov.gx + cov.gz * cov.gz > slope2) continue;
        const sc = t.scale[0] + (t.scale[1] - t.scale[0]) * Math.pow(random(), 1.5) * (1 - 0.35 * r / Math.max(1, t.clusterR));
        nrm.set(-cov.gx, 1, -cov.gz).normalize(); q.setFromUnitVectors(up, nrm); q.slerp(qy.identity(), 1 - (t.align ?? 0.35));
        qy.setFromAxisAngle(up, random() * Math.PI * 2); q.multiply(qy);
        const key = Math.floor(x / CELL) + ',' + Math.floor(z / CELL); let cell = byCell.get(key);
        if (!cell) { cell = { m: [], c: [], x: (Math.floor(x / CELL) + 0.5) * CELL, z: (Math.floor(z / CELL) + 0.5) * CELL }; byCell.set(key, cell); }
        // Keep placement and the shared random stream intact. Coherent patches of
        // sheltered, fuller growth alternate with dry vegetation and exposed scree.
        const pocket = 0.5 + 0.25 * Math.sin(0.039*x + 0.062*z) + 0.25 * Math.cos(0.076*x - 0.03*z);
        const aspect = 0.79 + h2(x, z) * 0.42;
        const lift = (0.85 + random() * 0.3) * (built.rock ? 1.13 - pocket * 0.38 : 0.72 + pocket * 0.54);
        cell.m.push(new THREE.Matrix4().compose(pos.set(x, cov.y - (t.sink ?? 0.02) * sc, z), q, scl.set(sc * aspect, sc * lift, sc / aspect)));
        const cc = new THREE.Color(t.cols ? t.cols[Math.floor(random() * t.cols.length)] : '#ffffff').multiplyScalar(0.81 + random() * 0.26);
        cc.r *= 1.11 - pocket*0.241; cc.g *= 0.941 + pocket*0.137; cc.b *= 0.827 + pocket*0.218;
        cell.c.push(cc);
        placed++;
      }
    }
    const sh2 = t.shadow ? (115 + PAD) ** 2 : 0;
    const switchD = t.view + PAD * 0.45;
    for (const cell of byCell.values()) {
      const im = new THREE.InstancedMesh(built.geo, mat, cell.m.length);
      cell.m.forEach((m, i) => { im.setMatrixAt(i, m); im.setColorAt(i, cell.c[i]); });
      im.castShadow = false; im.receiveShadow = true; im.computeBoundingSphere(); group.add(im);
      registerScenery(im);
      cells.push({ mesh: im, x: cell.x, z: cell.z, min2: 0, view2: hasLod ? switchD * switchD : (t.view + PAD) ** 2, shadow2: sh2 });
      if (hasLod) {
        // Strict non-overlapping cell handoff: near 3D mesh and far dome impostor are NEVER visible at the same time!
        const lim = new THREE.InstancedMesh(built.lod!, lodMat!, cell.m.length);
        cell.m.forEach((m, i) => { lim.setMatrixAt(i, m); lim.setColorAt(i, cell.c[i]); });
        lim.castShadow = false; lim.receiveShadow = true; lim.computeBoundingSphere(); group.add(lim);
        registerScenery(lim);
        const maxD = t.farView! + PAD;
        cells.push({ mesh: lim, x: cell.x, z: cell.z, min2: switchD * switchD, view2: maxD * maxD, shadow2: 0 });
      }
    }
    total += placed;
  });
  const update = sectorView(cells);
  return { update, count: total, ms: Math.round(performance.now() - t0) };
}
