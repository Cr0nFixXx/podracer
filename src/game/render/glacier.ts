// ===== Glacier ice (plan step 2L) =====
// Ice one can look into: cracks just under the surface, veils of air and columns of bubbles further down, each drawn where the bent look meets
// its depth. Wind has laid a crust of snow over part of it. `glacierIce` is for ground, `glacierSkin` for towers and arches of ice.
// Costs no texture of its own, everything is read from the noise every ground binds anyway.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { WX, WZ } from '../duneSand';
import { detailNormalTexture, macroTexture } from '../textures';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { abs, cameraPosition, clamp, dot, float, floor, fract, fwidth, length, max, mix, normalMap, normalWorldGeometry, normalize, oneMinus, positionWorld, sin, smoothstep, sqrt, texture, uv, vec2, vec3, vec4, vertexColor } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
type RGB = [number, number, number];

export interface GlacierLook { /** clear ice, and ice full of air (linear) */ deep: RGB; body: RGB; /** 0 … 1: how much of it the wind has crusted over */ crust: number; /** 0 … 1: how much of its inside shows */ clear: number }
export const GLACIER: Record<'road' | 'field' | 'lake', GlacierLook> = {
  road: { deep: [0.045, 0.115, 0.15], body: [0.2, 0.32, 0.38], crust: 0.52, clear: 0.7 },
  field: { deep: [0.05, 0.125, 0.16], body: [0.24, 0.36, 0.42], crust: 0.42, clear: 0.8 },
  lake: { deep: [0.012, 0.04, 0.056], body: [0.07, 0.14, 0.175], crust: 0.3, clear: 1 },
};
const CRUST: [RGB, RGB] = [[0.6, 0.67, 0.75], [0.84, 0.87, 0.9]];

/** `P` = place on the ground (x, z) in metres */
export function glacierIce(look: GlacierLook, P: N): { col: N; tilt: N; rough: N; crust: N } {
  const mac = macroTexture(), v = normalize(cameraPosition.sub(positionWorld)).xz, into = v.negate().div(sqrt(float(1.716).sub(dot(v, v)))); // (the look is bent as it enters: metres sideways per metre of depth)
  const foot = max(fwidth(P.x), fwidth(P.y)), at = (d: number, k: number, o: number): N => texture(mac, P.add(into.mul(d)).mul(1 / k).add(o));
  const wide = texture(mac, P.mul(1 / 61)), mid = texture(mac, P.mul(1 / 17).add(0.21)), small = texture(mac, P.mul(1 / 2.9).add(0.55)), near = oneMinus(smoothstep(0.02, 0.12, foot));
  let col: N = mix(vec3(...look.deep), vec3(...look.body), smoothstep(0.3, 0.72, wide.r.mul(0.62).add(mid.g.mul(0.38))));
  // veils of air: the same sheet met at three depths reads as a curtain that hangs down into the ice
  const veil = smoothstep(0.62, 0.86, at(0.14, 11, 0.13).b).mul(0.44).add(smoothstep(0.64, 0.88, at(0.5, 11, 0.13).b).mul(0.3)).add(smoothstep(0.66, 0.9, at(1.05, 11, 0.13).b).mul(0.2)); col = mix(col, vec3(0.47, 0.6, 0.66), veil.mul(look.clear * 0.8));
  // grit the glacier has picked up, deep inside
  col = col.mul(oneMinus(smoothstep(0.66, 0.8, at(0.8, 5.7, 0.77).r).mul(0.5 * look.clear)));
  // cracks: a wide net and a fine one just under the surface
  const web = smoothstep(0.83, 0.945, at(0.04, 4.3, 0.4).b), hair = smoothstep(0.86, 0.96, at(0.02, 1.27, 0.7).b).mul(near); col = mix(col, vec3(0.7, 0.8, 0.85), max(web.mul(0.62), hair.mul(0.42)));
  // bubbles froze one above the other: one place, three depths
  const CELL = 0.58; let foam: N = float(0); for (const [d, w] of [[0.12, 0.5], [0.24, 0.32], [0.38, 0.2]]) { const q = P.add(into.mul(d)).div(CELL), id = floor(q), f = fract(q).sub(0.5), h = fract(sin(vec3(dot(id, vec2(127.1, 311.7)), dot(id, vec2(269.5, 183.3)), dot(id, vec2(419.2, 371.9)))).mul(43758.5453)), r = h.z.mul(h.z).mul(0.2).add(0.03), l = length(f.sub(h.xy.sub(0.5).mul(0.5))); foam = foam.add(oneMinus(smoothstep(r.mul(0.82), r, l)).mul(smoothstep(r.mul(0.35), r, l).mul(0.55).add(0.45)).mul(smoothstep(0.55, 0.6, h.x.add(h.z).mul(0.5))).mul(w)); }
  col = mix(col, vec3(0.66, 0.77, 0.82), foam.mul(oneMinus(smoothstep(0.012, 0.055, foot))).mul(look.clear));
  // the crust: long tongues along the wind, a clear rim
  const a = P.x.mul(WX).add(P.y.mul(WZ)), b = P.y.mul(WX).sub(P.x.mul(WZ)), pile = texture(mac, vec2(a.mul(1 / 47), b.mul(1 / 12.5))).r.mul(0.56).add(mid.r.mul(0.22)).add(small.g.mul(0.22)), rim = 0.66 - 0.32 * look.crust, crust = smoothstep(rim, float(rim + 0.035).add(clamp(foot.mul(0.3), 0, 0.1)), pile).toVar();
  const ripple = texture(detailNormalTexture('sastrugi'), P.mul(1 / 3.4)), snow = mix(vec3(...CRUST[0]), vec3(...CRUST[1]), smoothstep(0.2, 0.75, pile.sub(rim).mul(2.2).add(ripple.a.mul(0.4)))); col = mix(col, snow, crust);
  // scoured ice is dull, clear ice is not
  const dull = smoothstep(0.42, 0.72, mid.g.mul(0.6).add(small.r.mul(0.4))), rough = mix(dull.mul(0.24).add(0.085).add(web.mul(0.16)), float(0.68), crust);
  const swell = wide.rg.sub(0.5).mul(0.03).add(mid.rb.sub(0.5).mul(0.045)), tilt = mix(swell.add(vec2(web.sub(hair), hair).mul(0.05)), ripple.xy.mul(2).sub(1).mul(near.mul(0.42).add(0.1)), crust);
  return { col, tilt, rough, crust };
}

/** Skin for things made of ice: blue where the light goes deep, white where weather has broken the surface, old snow on every ledge. */
export function glacierSkin(): THREE.MeshStandardNodeMaterial {
  const m = new THREE.MeshStandardNodeMaterial({ metalness: 0 }); m.name = 'Gletschereis'; m.envMapIntensity = 0.95;
  const mac = macroTexture(), p = positionWorld, n = normalize(normalWorldGeometry), side = vec2(p.x.add(p.z.mul(0.71)), p.y.mul(1.07).add(p.x.mul(0.13)).sub(p.z.mul(0.09)));
  const big = texture(mac, side.mul(1 / 19)), mid = texture(mac, side.mul(1 / 5.3).add(0.37)), fine = texture(detailNormalTexture('sastrugi'), uv().mul(0.9)), beds = texture(mac, vec2(p.y.mul(0.21).add(big.r.mul(0.35)), 0.37)).r, open = vertexColor().r;
  let col: N = mix(vec3(0.075, 0.2, 0.275), vec3(0.36, 0.5, 0.575), smoothstep(0.25, 0.7, big.g.mul(0.45).add(mid.r.mul(0.3)).add(beds.mul(0.25)))); col = mix(col, vec3(0.6, 0.7, 0.755), smoothstep(0.5, 0.78, mid.g.mul(0.55).add(fine.a.mul(0.45))).mul(0.75)); // (weathered faces)
  col = mix(vec3(0.02, 0.105, 0.17), col, smoothstep(0.42, 0.86, open)); col = mix(col, vec3(0.7, 0.8, 0.85), smoothstep(0.86, 0.95, mid.b).mul(0.4));
  const cap = smoothstep(0.34, 0.6, n.y.add(mid.r.sub(0.5).mul(0.5)).add(fine.a.sub(0.5).mul(0.2))).toVar(); col = mix(col, vec3(0.82, 0.855, 0.89).mul(fine.a.mul(0.16).add(0.9)), cap); m.colorNode = vec4(col, 1);
  m.roughnessNode = mix(mid.g.mul(0.34).add(0.2), float(0.8), cap); m.normalNode = normalMap(vec4(fine.xy.sub(0.5).mul(mix(float(0.75), float(0.4), cap)).add(0.5), 1, 1)); m.aoNode = smoothstep(0.3, 0.95, open).mul(0.6).add(0.4); void abs; return m;
}
