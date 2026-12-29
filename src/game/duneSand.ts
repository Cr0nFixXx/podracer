// ===== Sand of the dunes as a layer of the terrain (plan step 2KC) =====
// Fine soft sand where a course has dunes: ripples a hand wide across the wind, longer swells under them, and a smooth face in the lee,
// where the sand slides. It is part of the ground material, so it follows every version of the terrain mesh. (Tried first: a sheet laid
// over the land. The mesh is coarser than a dune and came through everywhere.) Costs one texture, a map of where the sand lies.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { WIND_DIR } from './seaState';
import { detailNormalTexture, macroTexture } from './textures';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { abs, clamp, cos, float, fwidth, max, mix, oneMinus, sin, smoothstep, texture, vec2, vec3 } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

const L = Math.hypot(...WIND_DIR); export const WX = WIND_DIR[0] / L, WZ = WIND_DIR[1] / L;
/** metres per texel */ const CELL = 4;
export interface DuneMap { tex: THREE.DataTexture; x0: number; z0: number; w: number; d: number; /** colours in the troughs, on the flanks, on the crests */ palette: [string, string, string] }

/** `parts`: boxes that hold sand (centre and half size), `cover` = how much of the ground it hides at a point, 0 … 1 */
export function duneMap(parts: { x: number; z: number; r: number }[], cover: (x: number, z: number) => number, palette: [string, string, string]): DuneMap {
  const lo = (k: 'x' | 'z') => Math.min(...parts.map(p => p[k] - p.r)) - 2 * CELL, hi = (k: 'x' | 'z') => Math.max(...parts.map(p => p[k] + p.r)) + 2 * CELL;
  const x0 = lo('x'), z0 = lo('z'), nx = Math.ceil((hi('x') - x0) / CELL / 4) * 4, nz = Math.ceil((hi('z') - z0) / CELL), data = new Uint8Array(nx * nz);
  for (const p of parts) for (let j = Math.max(0, Math.floor((p.z - p.r - z0) / CELL)); j <= Math.min(nz - 1, (p.z + p.r - z0) / CELL); j++) for (let i = Math.max(0, Math.floor((p.x - p.r - x0) / CELL)); i <= Math.min(nx - 1, (p.x + p.r - x0) / CELL); i++) {
    const v = Math.round(255 * Math.min(1, Math.max(0, cover(x0 + (i + 0.5) * CELL, z0 + (j + 0.5) * CELL)))); if (v > data[j * nx + i]) data[j * nx + i] = v; }
  const tex = new THREE.DataTexture(data, nx, nz, THREE.RedFormat); tex.name = 'Dünenkarte'; tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.unpackAlignment = 1; tex.needsUpdate = true;
  return { tex, x0, z0, w: nx * CELL, d: nz * CELL, palette };
}

/** `P` = place on the ground (x, z), `n` = normal of the mesh. `tilt` leans the normal along x and z, as the other grounds do. */
export function duneLayer(o: DuneMap, P: N, n: N): { share: N; col: N; tilt: N; rough: N } {
  const [dark, mid, pale] = o.palette.map(c => { const q = new THREE.Color(c); return vec3(q.r, q.g, q.b) as N; }), mac = macroTexture(), TAU = 6.2832;
  const far = texture(mac, P.mul(1 / 53)), near = texture(mac, P.mul(1 / 8.7).add(0.31)), fine = texture(mac, P.mul(1 / 1.3).add(0.17)), a = P.x.mul(WX).add(P.y.mul(WZ)), foot = max(fwidth(a), fwidth(P.y.mul(WX).sub(P.x.mul(WZ))));
  const raw = texture(o.tex, P.sub(vec2(o.x0, o.z0)).div(vec2(o.w, o.d))).level(0).r, share = smoothstep(0.12, 0.62, raw.add(raw.mul(oneMinus(raw)).mul(near.r.sub(0.5).mul(2.2).add(far.b.sub(0.5))))).mul(smoothstep(0.68, 0.82, n.y)); // (loose sand lies up to some 35 degrees, a cliff under a dune stays bare)
  const lee = smoothstep(0.16, 0.42, n.x.mul(WX).add(n.z.mul(WZ))), p1 = a.add(far.r.mul(5)).add(near.r.mul(1.1)).mul(TAU / 0.34), p2 = a.add(far.g.mul(13)).add(near.g.mul(1.6)).mul(TAU / 3.3);
  // (a ripple finer than two pixels is left out: it would only shimmer)
  const f1 = oneMinus(smoothstep(0.05, 0.17, foot)).mul(oneMinus(lee)).mul(near.b.mul(0.7).add(0.45)), f2 = oneMinus(smoothstep(0.5, 1.6, foot)).mul(oneMinus(lee.mul(0.8))), grain = fine.rg.sub(0.5).mul(oneMinus(smoothstep(0.02, 0.1, foot))).mul(0.24);
  const lean = cos(p1).add(cos(p1.mul(2).add(0.6)).mul(0.35)).mul(0.3).mul(f1).add(cos(p2).mul(0.13).mul(f2));
  // where sand slides down the lee it leaves pale tongues
  const tongue = smoothstep(0.52, 0.74, texture(mac, vec2(P.x.mul(WZ).sub(P.y.mul(WX)).mul(0.13), a.mul(0.012))).r).mul(lee), tone = far.r.mul(0.46).add(near.g.mul(0.26)).add(sin(p1).mul(f1).mul(0.09)).add(sin(p2).mul(f2).mul(0.07)).add(tongue.mul(0.16)).add(0.16);
  const col = mix(mix(dark, mid, smoothstep(0.08, 0.42, tone)), pale, smoothstep(0.42, 0.84, tone)).mul(fine.b.mul(0.14).add(0.93));
  return { share: clamp(share, 0, 1), col, tilt: vec2(float(-WX).mul(lean), float(-WZ).mul(lean)).add(grain), rough: float(0.95).sub(abs(grain.x).mul(0.2)) };
}

/** The deep sand of the road (2KZE, 29.12.2026): the ripples of the dunes beside it in place of the lane picture. The tufts of that picture were half a metre
 *  long and drawn out by the low view: from the cockpit the road looked like fur. Here the finest thing is a grain of some millimetres (the picture of
 *  `powder`, which has no shape of its own), then ripples a hand wide with a sharp crest, then swells of three metres. `palette` = trough, flank, crest. */
export function dunePan(P: N, palette: [string, string, string]): { col: N; tilt: N; rough: N; metal: N } {
  const [dark, mid, pale] = palette.map(c => { const q = new THREE.Color(c); return vec3(q.r, q.g, q.b) as N; }), mac = macroTexture(), grain = detailNormalTexture('powder'), TAU = 6.2832;
  const far = texture(mac, P.mul(1 / 53)), near = texture(mac, P.mul(1 / 9.1).add(0.31)), a = P.x.mul(WX).add(P.y.mul(WZ)), b = P.y.mul(WX).sub(P.x.mul(WZ)), foot = max(fwidth(a), fwidth(b));
  const g1 = texture(grain, vec2(P.x.mul(0.83).sub(P.y.mul(0.56)), P.x.mul(0.56).add(P.y.mul(0.83))).mul(1 / 1.7)), g2 = texture(grain, vec2(P.x.mul(0.41).add(P.y.mul(0.91)), P.y.mul(0.41).sub(P.x.mul(0.91))).mul(1 / 0.61).add(0.37));
  // the crests wander and fork, and in some places the wind has wiped them out (a ripple finer than two pixels would only shimmer)
  const p1 = a.add(far.r.mul(4.6)).add(near.r.mul(0.95)).mul(TAU / 0.29), p2 = a.add(far.g.mul(12)).add(near.g.mul(1.5)).mul(TAU / 3.1), f1 = oneMinus(smoothstep(0.045, 0.15, foot)).mul(smoothstep(0.3, 0.58, near.b.mul(0.55).add(far.b.mul(0.45)))), f2 = oneMinus(smoothstep(0.5, 1.6, foot));
  const lean = cos(p1).add(cos(p1.mul(2).add(0.6)).mul(0.36)).mul(0.24).mul(f1).add(cos(p2).mul(0.1).mul(f2)), rub = g1.xy.sub(128 / 255).mul(0.5).add(g2.xy.sub(128 / 255).mul(0.42));
  const tone = far.r.mul(0.44).add(near.g.mul(0.24)).add(sin(p1).mul(f1).mul(0.075)).add(sin(p2).mul(f2).mul(0.06)).add(0.2), col = mix(mix(dark, mid, smoothstep(0.1, 0.42, tone)), pale, smoothstep(0.44, 0.86, tone).mul(0.8)).mul(g1.a.sub(0.5).mul(0.3).add(g2.a.sub(0.5).mul(0.2)).add(1));
  return { col, tilt: vec2(float(-WX).mul(lean), float(-WZ).mul(lean)).add(rub), rough: float(0.95), metal: float(0) };
}
