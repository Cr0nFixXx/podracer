// ===== Glacier ice (plan step 2L) =====
// Ice one can look into: cracks just under the surface, veils of air and columns of bubbles further down, each drawn where the bent look meets
// its depth. Wind has laid a crust of snow over part of it. `glacierIce` is for ground, `glacierSkin` for towers and arches of ice.
// Costs no texture of its own, everything is read from the noise every ground binds anyway.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { WX, WZ } from '../duneSand';
import { detailNormalTexture, macroTexture } from '../textures';
import { uniform } from './shared';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { abs, attribute, cameraPosition, cameraViewMatrix, clamp, dot, float, floor, fract, fwidth, length, max, min, mix, normalize, normalMap, normalView, normalWorldGeometry, oneMinus, positionView, positionWorld, pow, select, sin, smoothstep, sqrt, step, texture, uv, vec2, vec3, vec4, vertexColor } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
type RGB = [number, number, number];

/** Daylight that comes through thin ice and through the openings of a roof: 1 by day, 0.05 at night. The game sets it. */
export const DAYLIGHT: { value: number } & N = uniform(1);

export interface GlacierLook { /** clear ice, and ice full of air (linear) */ deep: RGB; body: RGB; /** 0 … 1: how much of it the wind has crusted over */ crust: number; /** 0 … 1: how much of its inside shows */ clear: number }
export const GLACIER: Record<'road' | 'field' | 'lake', GlacierLook> = {
  // (glacier ice is 0.35 / 0.52 / 0.62, PLAN.WORLDS.md, measured without light on the road; the lake is black ice over deep water)
  road: { deep: [0.15, 0.29, 0.38], body: [0.36, 0.53, 0.63], crust: 0.52, clear: 0.7 },
  field: { deep: [0.16, 0.3, 0.39], body: [0.38, 0.55, 0.65], crust: 0.42, clear: 0.8 },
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
  // cracks that open while the ice is under strain (`userData.strain` of the mesh, see iceBreak.ts): dark where they gape, white where the edge breaks
  // They follow the lines on which two noises cross their mean: long, never closed, and they spread from place to place as the strain grows.
  const strain = uniform(0).onObjectUpdate(({ object }: N) => object?.userData.strain ?? 0), way = min(abs(texture(mac, side.mul(1 / 27).add(0.61)).r.sub(0.5)), abs(texture(mac, side.mul(1 / 15).add(0.17)).g.sub(0.5))), here = smoothstep(0, 0.22, strain.mul(1.35).sub(mid.g)), lip = oneMinus(smoothstep(strain.mul(0.012), strain.mul(0.05).add(0.002), way)).mul(here), gape = oneMinus(smoothstep(strain.mul(0.006), strain.mul(0.021).add(0.001), way)).mul(here);
  col = mix(mix(col, vec3(0.86, 0.92, 0.95), lip.mul(0.7)), vec3(0.006, 0.03, 0.055), gape);
  const cap = smoothstep(0.34, 0.6, n.y.add(mid.r.sub(0.5).mul(0.5)).add(fine.a.sub(0.5).mul(0.2))).toVar(); col = mix(col, vec3(0.82, 0.855, 0.89).mul(fine.a.mul(0.16).add(0.9)), cap.mul(oneMinus(gape.mul(0.9)))); m.colorNode = vec4(col, 1);
  m.roughnessNode = mix(mid.g.mul(0.34).add(0.2), float(0.8), cap); m.normalNode = normalMap(vec4(fine.xy.sub(0.5).mul(mix(float(0.75), float(0.4), cap)).add(0.5), 1, 1)); m.aoNode = smoothstep(0.3, 0.95, open).mul(0.6).add(0.4); void abs; return m;
}

// ---------------------------------------------------------------- ice on walls and in caves (2026-12-27)
/** Cups the draught of a cave melts into its ice: hollow in the middle, a sharp rim where two meet. rg = slope, b = rim, a = height. */
let cups: THREE.DataTexture | null = null;
export function cupTexture(): THREE.DataTexture {
  if (cups) return cups; const S = 256, n = 30, px: number[] = [], pz: number[] = []; let seed = 20261227; const r = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (let i = 0; i < n; i++) { // (spread evenly: of eight throws the one furthest from all others counts)
    let best = -1, bx = 0, bz = 0; for (let k = 0; k < 8; k++) { const x = r(), z = r(); let near = 9; for (let j = 0; j < i; j++) { const dx = Math.abs(x - px[j]), dz = Math.abs(z - pz[j]); near = Math.min(near, Math.hypot(Math.min(dx, 1 - dx), Math.min(dz, 1 - dz))); } if (near > best) { best = near; bx = x; bz = z; } } px.push(bx); pz.push(bz);
  }
  const h = new Float32Array(S * S), rim = new Float32Array(S * S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { let a = 9, b = 9; for (let i = 0; i < n; i++) { let dx = Math.abs((x + 0.5) / S - px[i]), dz = Math.abs((y + 0.5) / S - pz[i]); dx = Math.min(dx, 1 - dx); dz = Math.min(dz, 1 - dz); const d = Math.hypot(dx, dz * 1.35); if (d < a) { b = a; a = d; } else if (d < b) b = d; } h[y * S + x] = Math.min(1, (a / 0.15) ** 1.7); rim[y * S + x] = Math.max(0, 1 - (b - a) / 0.035); }
  const data = new Uint8Array(S * S * 4), at = (x: number, y: number) => h[((y + S) % S) * S + ((x + S) % S)];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const k = (y * S + x) * 4, sx = (at(x - 1, y) - at(x + 1, y)) * 9, sy = (at(x, y - 1) - at(x, y + 1)) * 9, l = Math.hypot(sx, sy, 1); data[k] = (sx / l * 0.5 + 0.5) * 255; data[k + 1] = (sy / l * 0.5 + 0.5) * 255; data[k + 2] = rim[y * S + x] * 255; data[k + 3] = at(x, y) * 255; }
  cups = new THREE.DataTexture(data, S, S, THREE.RGBAFormat); cups.name = 'Schmelzmulden'; cups.wrapS = cups.wrapT = THREE.RepeatWrapping; cups.generateMipmaps = true; cups.minFilter = THREE.LinearMipmapLinearFilter; cups.magFilter = THREE.LinearFilter; cups.anisotropy = 4; cups.needsUpdate = true; return cups;
}

/** Ice that hangs or stands in a cave (2LX): pale, full of long strands, its thin edges carry the light of the lamps. */
export function hangingIce(lamp: THREE.Color): THREE.MeshStandardNodeMaterial {
  const m = new THREE.MeshStandardNodeMaterial({ metalness: 0, side: THREE.DoubleSide }); m.name = 'Hoehleneis'; m.envMapIntensity = 0.5;
  const mac = macroTexture(), p = positionWorld, n = normalize(normalWorldGeometry), v = normalize(cameraPosition.sub(p)), thin = pow(oneMinus(abs(dot(n, v))), 1.6).toVar(), run = texture(mac, vec2(p.x.add(p.z).mul(1 / 1.7), p.y.mul(1 / 19))), cloud = texture(mac, vec2(p.x.sub(p.z).mul(1 / 6.1), p.y.mul(1 / 8.3)).add(0.41));
  const col = mix(mix(vec3(0.2, 0.4, 0.5), vec3(0.6, 0.74, 0.8), smoothstep(0.3, 0.72, cloud.r)), vec3(0.84, 0.9, 0.93), smoothstep(0.5, 0.8, run.g.mul(0.7).add(cloud.b.mul(0.3)))).toVar(); m.colorNode = vec4(col, 1); m.roughnessNode = run.r.mul(0.22).add(0.09);
  const l = vec3(lamp.r, lamp.g, lamp.b); m.emissiveNode = col.mul(l).mul(thin.mul(1.15).add(clamp(n.y.mul(0.35).add(0.42), 0.12, 0.8))).add(vec3(0.02, 0.13, 0.2).mul(l).mul(oneMinus(thin))); return m;
}

/** Water that froze while it ran over a cliff: curtains of ice in some stretches of a wall, bare rock between them. `m` = how much of a point is
 *  ice, `lean` = the relief of its strands as a tilt in the world. Read along the wall from both sides of the compass, so no stretch is smeared. */
export function iceSheet(): { m: N; col: N; rough: N; lean: N } {
  const mac = macroTexture(), p = positionWorld, n = normalize(normalWorldGeometry), xx = n.x.mul(n.x), zz = n.z.mul(n.z), w = smoothstep(0.3, 0.7, xx.div(xx.add(zz).add(1e-4))).toVar();
  const both = (u: number, v: number, o: number): N => mix(texture(mac, vec2(p.x.mul(1 / u).add(o), p.y.mul(1 / v))), texture(mac, vec2(p.z.mul(1 / u).add(o), p.y.mul(1 / v))), w);
  const land = texture(mac, p.xz.mul(1 / 210).add(0.31)).g, wide = both(31, 170, 0.1), run = both(5.3, 74, 0.6), grain = detailNormalTexture('sastrugi'), sx = texture(grain, vec2(p.x.mul(1 / 3.1), p.y.mul(1 / 24))).x.sub(0.5), sz = texture(grain, vec2(p.z.mul(1 / 3.1), p.y.mul(1 / 24))).x.sub(0.5);
  const fall = wide.r.mul(0.66).add(run.g.mul(0.15)).add(land.sub(0.5).mul(1.1)).add(0.095), m = smoothstep(0.46, 0.6, fall).mul(oneMinus(smoothstep(0.5, 0.74, n.y))).toVar();
  const thick = smoothstep(0.5, 0.82, fall), strand = run.b.mul(0.6).add(run.r.mul(0.4)); let col: N = mix(vec3(0.44, 0.57, 0.64), vec3(0.13, 0.31, 0.4), thick); col = mix(col, vec3(0.7, 0.78, 0.83), smoothstep(0.52, 0.86, strand).mul(0.72));
  return { m, col, rough: strand.mul(0.26).add(0.12), lean: vec3(sx.mul(oneMinus(w)), 0, sz.mul(w)).mul(1.7).mul(m) };
}

// ---------------------------------------------------------------- what old ice is made of (2LZG, 2027-01-01)
/** A glacier is a pile of winters, folded on its way down: clear blue ice, layers white with air, thin lines of grit, and the planes along which it broke.
 *  Soft clouds of noise stood here before and read as painted plaster (Issue #37). Every edge is about as wide as a pixel, so it is crisp from two metres and
 *  from two hundred. `P` = place, `into` = the same place a little behind the surface, `fold` / `sway` = soft noises 0 … 1 that bend the pile. */
function oldIce(P: N, into: N, fold: N, sway: N): { air: N; grit: N; crack: N; veil: N } {
  const mac = macroTexture(), h = P.y.mul(0.94).add(P.x.mul(0.2)).add(P.z.mul(0.13)).add(fold.mul(6.4)).add(sway.mul(1.3)).toVar(), px = max(fwidth(h), 1e-4).toVar();
  // one row of the noise read up the pile: layers of every width with a hard edge; a width finer than three pixels goes before it can shimmer
  const row = (k: number, o: number, cut: number): N => { const e = px.mul(3 / k).add(0.02); return smoothstep(float(cut).sub(e), float(cut).add(e), texture(mac, vec2(h.mul(1 / k), sway.mul(0.06).add(o))).r).mul(oneMinus(smoothstep(0.05 * k, 0.16 * k, px))); };
  const air = clamp(row(11.3, 0.37, 0.56).mul(0.46).add(row(3.4, 0.71, 0.57).mul(0.36)).add(row(1.05, 0.19, 0.58).mul(0.26)), 0, 1).mul(smoothstep(0.22, 0.5, sway).mul(0.55).add(0.45)).toVar();
  const y = h.mul(1 / 2.3).add(0.5), there = step(0.46, fract(sin(floor(y).mul(127.1)).mul(4375.85))), off = abs(fract(y).sub(0.5)).mul(2.3), grit = oneMinus(smoothstep(px.mul(0.5).add(0.012), px.mul(1.5).add(0.055), off)).mul(there).mul(smoothstep(0.36, 0.54, fold)).mul(clamp(float(0.1).div(px), 0, 1));
  // a plane of breaking: a bright hair where it comes out, and behind it a veil that is sharp on one side and lost on the other
  const plane = (n: RGB, t: RGB, space: number, o: number): [N, N] => {
    const q = dot(into, vec3(...n)).mul(1 / space).add(fold.mul(0.16)).add(sway.mul(0.03)).add(o).toVar(), w = max(fwidth(q), 1e-5), f = fract(q), on = smoothstep(0.53, 0.6, texture(mac, vec2(dot(into, vec3(...t)).mul(1 / (space * 4.7)), floor(q).mul(0.37).add(o))).g);
    return [oneMinus(smoothstep(w.mul(0.6).add(0.002), w.mul(1.5).add(0.0045), f)).mul(on).mul(clamp(float(0.014).div(w.add(0.004)), 0.25, 1)), pow(oneMinus(smoothstep(0, 0.36, f)), 2).mul(on)];
  }, A = plane([0.79, 0.33, 0.52], [-0.55, 0.1, 0.83], 6.1, 0.13), B = plane([-0.46, 0.41, 0.79], [0.86, 0.05, 0.5], 9.7, 0.57), C = plane([0.28, -0.74, 0.61], [0.9, 0.2, -0.4], 4.3, 0.81);
  return { air, grit, crack: max(A[0], max(B[0], C[0].mul(0.75))).toVar(), veil: clamp(A[1].add(B[1]).add(C[1].mul(0.6)), 0, 1).toVar() };
}

/** The inside of a glacier: cups of the draught on its surface, cracks, veils of air and grit at three depths behind it. `lamp` = light of the lamps
 *  in the tunnel, worked into the corners as `aLit` (without `level`); ice carries it on, so the glow reaches further than on rock. */
export function glacierVault(o: { lamp: THREE.Color; level?: number }): THREE.MeshStandardNodeMaterial {
  const m = new THREE.MeshStandardNodeMaterial({ metalness: 0, side: THREE.DoubleSide }); m.name = 'Gletscherhoehle'; m.envMapIntensity = 0.42;
  const mac = macroTexture(), cup = cupTexture(), p = positionWorld, bw = pow(abs(normalWorldGeometry), vec3(4)), w = bw.div(bw.x.add(bw.y).add(bw.z).add(1e-5)).toVar(), look = normalize(p.sub(cameraPosition)).toVar(), far = length(positionView);
  const tri = (t: THREE.Texture, at: N, k: number, off = 0): N => texture(t, at.zy.mul(k).add(off)).mul(w.x).add(texture(t, at.xz.mul(k).add(off)).mul(w.y)).add(texture(t, at.xy.mul(k).add(off)).mul(w.z)), deep = (d: number): N => p.add(look.mul(d));
  const wide = tri(mac, p, 1 / 23).toVar(), mid = tri(mac, p, 1 / 6.1, 0.37).toVar(), close = oneMinus(smoothstep(14, 44, far)).toVar(), bed = oldIce(p, deep(0.3), wide.r, mid.g), foam = smoothstep(0.66, 0.78, tri(mac, deep(0.12), 1 / 0.92, 0.55).r).mul(close);
  const clear = smoothstep(0.34, 0.68, wide.b.mul(0.6).add(mid.g.mul(0.4))); let col: N = mix(vec3(0.008, 0.066, 0.15), vec3(0.052, 0.225, 0.375), clear);
  col = mix(col, vec3(0.15, 0.42, 0.57), bed.veil.mul(0.72)); col = mix(col, vec3(0.41, 0.615, 0.73), bed.air.mul(0.8)); col = mix(col, vec3(0.6, 0.73, 0.785), foam.mul(0.38)); col = mix(col, vec3(0.8, 0.885, 0.92), bed.crack.mul(0.62)); col = mix(col, vec3(0.07, 0.074, 0.078), bed.grit.mul(0.64));
  // cups in three sizes: two the eye meets from the road, the finest only from close by. Their floors lie in the dark, their rims are thin and carry light.
  const slope = (uvp: N): N => { const bent = uvp.add(wide.rg.sub(0.5).mul(7)), a = texture(cup, bent.mul(vec2(1 / 13, 1 / 10))), b = texture(cup, bent.mul(1 / 4.1).add(0.4)), c = texture(cup, bent.mul(1 / 1.45).add(0.7)).mul(close); return vec4(a.xy.sub(0.5).mul(2.1).add(b.xy.sub(0.5).mul(1.0)).add(c.xy.sub(close.mul(0.5)).mul(0.62)), a.z.mul(0.62).add(b.z.mul(0.42)).add(c.z.mul(0.3)), a.w.mul(0.55).add(b.w.mul(0.33)).add(c.w.mul(0.12))); }, X = slope(p.zy).toVar(), Y = slope(p.xz).toVar(), Z = slope(p.xy).toVar(), hold = oneMinus(smoothstep(70, 260, far)).toVar(), rim = smoothstep(0.34, 0.92, X.z.mul(w.x).add(Y.z.mul(w.y)).add(Z.z.mul(w.z))).mul(hold), floorOf = mix(float(0.6), X.w.mul(w.x).add(Y.w.mul(w.y)).add(Z.w.mul(w.z)), hold).toVar();
  col = mix(col.mul(floorOf.mul(0.62).add(0.62)), vec3(0.64, 0.79, 0.85), rim.mul(0.3)); m.colorNode = vec4(col, 1);
  const tilt = vec3(0, X.y, X.x).mul(w.x).add(vec3(Y.x, 0, Y.y).mul(w.y)).add(vec3(Z.x, Z.y, 0).mul(w.z)).mul(hold).toVar(); m.normalNode = normalize(normalize(normalView).add(cameraViewMatrix.mul(vec4(tilt, 0)).xyz)); m.roughnessNode = mid.r.mul(0.14).add(0.09).add(bed.air.mul(0.2)).add(bed.grit.mul(0.3)).add(smoothstep(40, 200, far).mul(0.2));
  const amount: N = o.level === undefined ? attribute('aLit', 'float') : float(o.level), lamp = vec3(o.lamp.r, o.lamp.g, o.lamp.b); // (lamps shine on the ice, and a part of their light runs on inside it and comes out blue)
  m.emissiveNode = col.mul(lamp).mul(amount).mul(clamp(tilt.y.mul(0.95).add(tilt.x.add(tilt.z).mul(0.3)).add(1), 0.22, 2)).mul(1.85).add(vec3(0.02, 0.15, 0.285).mul(lamp).mul(amount.max(1e-4).sqrt()).mul(clear.mul(0.75).add(0.25)).mul(bed.air.mul(0.7).oneMinus()).mul(floorOf.mul(0.7).add(0.4)).mul(0.85)).mul(mix(float(0.42), float(1), clamp(DAYLIGHT, 0, 1))); return m; // (at night the picture is exposed for long: with the glow of the day the vault turned white)
}

/** The faces of the ice courses (step 2LR, 2026-12-29). `glacier`: banks of ice as they froze, summer after summer – white and full of air where the sun has
 *  worked on them, blue in the depth, a thin line of grit between two years, upright cracks. `slate`: the rock stays rock, water has frozen on it in curtains.
 *  Snow lies on every edge that is flat enough to hold it. `rock` = colour of the stone under it, `grain` = its height, `up` = how far the face looks up. */
/** `alp`: the summits (2LW): dark brown and grey rock, snow only where the face lets it lie – couloirs, ledges, the shoulder of a ridge. */
/** `sharp` (2LZC, Issue #37): rock from render/crag.ts, which brings its joints at every distance. `up` = how far the finished face looks up, `h` = its height 0 … 1. */
export function coldWall(kind: 'glacier' | 'slate' | 'alp', rock: N, grain: N, up: N, sharp?: { up: N; h: N }): { col: N; rough: N; ice: N; snow: N; /** relief of the ice as a tilt in the world */ lean?: N } {
  if (kind === 'glacier') { // (2LX: not one wall of ice from end to end: every few hundred metres the mountain itself comes to the road)
    const a = coldFace('glacier', rock, grain, up, sharp), b = coldFace('alp', rock, grain, up, sharp), at = positionWorld, t = texture(macroTexture(), at.xz.mul(1 / 540).add(0.17)).r.add(texture(macroTexture(), at.xz.mul(1 / 97)).g.sub(0.5).mul(0.05)), k = smoothstep(0.485, 0.515, /* (wide stretches only: a strip of ice between two of rock is a waterfall to the eye) */ t.add(at.y.mul(0.0007))).toVar();
    return { col: mix(a.col, b.col, k), rough: mix(a.rough, b.rough, k), ice: oneMinus(k), snow: mix(a.snow, b.snow, k), lean: a.lean };
  }
  return coldFace(kind, rock, grain, up, sharp);
}
function coldFace(kind: 'glacier' | 'slate' | 'alp', rock: N, grain: N, up: N, sharp?: { up: N; h: N }): { col: N; rough: N; ice: N; snow: N; lean?: N } {
  const mac = macroTexture(), p = positionWorld, n = normalize(normalWorldGeometry), xx = n.x.mul(n.x), zz = n.z.mul(n.z), w = smoothstep(0.3, 0.7, xx.div(xx.add(zz).add(1e-4))).toVar();
  const both = (u: number, v: number, o: number): N => mix(texture(mac, vec2(p.x.mul(1 / u).add(o), p.y.mul(1 / v))), texture(mac, vec2(p.z.mul(1 / u).add(o), p.y.mul(1 / v))), w);
  const wide = both(67, 41, 0.21).toVar(), far = smoothstep(38, 170, length(cameraPosition.sub(p))), near = mix(both(7.3, 5.1, 0.57), both(29, 21, 0.33), far).toVar(); // (from afar the small picture showed its repeat as rows of dots)
  // snow: on the steps, in the joints, blown against the foot of a face
  // (with sharp rock: on the ledges of the relief itself, and in its joints)
  const snow = (sharp ? smoothstep(0.44, 0.58, mix(up, sharp.up, 0.62).add(near.r.sub(0.5).mul(0.2)).add(sharp.h.oneMinus().sub(0.5).mul(0.2))) : smoothstep(0.34, 0.6, up.add(near.r.sub(0.5).mul(0.42)).add(grain.sub(0.5).mul(0.24)))).toVar(), white: N = vec3(0.8, 0.835, 0.875).mul(near.g.mul(0.12).add(0.93));
  const calm = sharp ? rock.mul(both(143, 83, 0.71).g.mul(0.62).add(0.7)) : mix(rock, vec3(0.142, 0.136, 0.134), far.mul(0.82)).mul(mix(float(1), both(143, 83, 0.71).g.mul(1.1).add(0.45), far)); // (from afar the picture of the stone lay on a whole mountain like a wall of bricks)
  if (kind === 'alp') {
    // (a mountain is seen from two hundred metres: what repeats every thirty reads as rows of dots. Out there three widths that never meet again decide, with a hard edge: snow ends where the rock begins)
    const q = p.add(vec3(wide.r.sub(0.5), wide.g.sub(0.5).mul(0.7), wide.b.sub(0.5)).mul(58)), bent = (u: number, v: number, o: number): N => mix(texture(mac, vec2(q.x.mul(1 / u).add(o), q.y.mul(1 / v))), texture(mac, vec2(q.z.mul(1 / u).add(o), q.y.mul(1 / v))), w); // (laid on bent, or every one of them shows its own grid)
    const broad = bent(173, 97, 0.13).r.mul(0.38).add(bent(59, 37, 0.77).b.mul(0.4)).add(bent(29, 19, 0.41).r.mul(0.22)), patch = mix(near.r.sub(0.5).mul(0.6), broad.sub(0.47).mul(1.15), far), lies = sharp ? mix(up, sharp.up, 0.6).add(patch.mul(0.42)).add(wide.g.sub(0.5).mul(0.2)).add(sharp.h.oneMinus().sub(0.5).mul(0.26)) : up.add(patch).add(wide.g.sub(0.5).mul(0.24)).add(grain.sub(0.5).mul(mix(float(0.3), float(0.09), far))), full = (sharp ? smoothstep(0.54, 0.6, lies) : smoothstep(0.53, 0.6, lies)).toVar(), dust = (sharp ? smoothstep(0.4, 0.55, lies).mul(0.34) : smoothstep(0.3, 0.55, lies).mul(0.42)), layer = texture(mac, vec2(p.y.add(p.x.mul(0.16)).add(wide.b.mul(21)).mul(1 / 8.7), 0.19)).g, bed = texture(mac, vec2(p.y.add(wide.r.mul(38)).mul(1 / 31), 0.53)).r;
    const stone = calm.mul(mix(vec3(0.5, 0.5, 0.52), vec3(1.12, 1.02, 0.92), smoothstep(0.25, 0.75, wide.r.mul(0.5).add(bed.mul(0.5))))).mul(layer.mul(0.9).add(0.55));
    return { col: mix(mix(stone, white.mul(0.82), dust), white, full), rough: mix(float(0.88), float(0.78), full), ice: float(0), snow: full };
  }
  if (kind === 'slate') {
    const s = iceSheet(), hang = s.m.mul(smoothstep(0.6, 0.74, wide.g.mul(0.6).add(near.b.mul(0.2)).add(0.14))).toVar(), dust = smoothstep(0.12, 0.36, up.add(near.b.sub(0.5).mul(0.3).mul(far.mul(0.9).oneMinus()))).mul(0.46), stone = calm.mul(mix(vec3(0.82, 0.86, 0.94), vec3(1.34, 1.3, 1.24), wide.r));
    let col: N = mix(stone, white.mul(0.8), dust); col = mix(col, s.col, hang.mul(0.92)); // (a curtain here and there: most of the gorge is dark stone)
    return { col: mix(col, white, snow), rough: mix(mix(float(0.86), s.rough, hang), float(0.78), snow), ice: hang, snow };
  }
  // 2LZB (Issue #37: no painted plastic). A cliff of ice breaks: hollow faces with sharp rims, two sizes of them, level bands of old summers right through all of it
  // and now and then a straight cleft one looks into. (Before, the lines on which two noises cross their mean stood for cracks: they read as squiggles of paint.)
  const along = select(w.greaterThan(0.5), p.z, p.x), cup = cupTexture(), sway = wide.rg.sub(0.5), big = texture(cup, vec2(along.add(sway.x.mul(17)).mul(1 / 37), p.y.add(sway.y.mul(13)).mul(1 / 43))).toVar(), small = texture(cup, vec2(along.add(p.y.mul(0.23)).mul(1 / 10.3), p.y.sub(along.mul(0.17)).add(sway.y.mul(5)).mul(1 / 12.7)).add(0.37)).toVar();
  const bend = wide.g.mul(5.5), year = texture(mac, vec2(p.y.add(bend).mul(1 / 23), 0.37)).toVar(), thin = texture(mac, vec2(p.y.add(bend.mul(0.7)).mul(1 / 6.1), 0.71)).r, close = oneMinus(far.mul(0.75)), gap0 = length(cameraPosition.sub(p)), hand = oneMinus(smoothstep(22, 64, gap0)).toVar(), tiny = texture(cup, vec2(along.add(sway.y.mul(3)).mul(1 / 3.3), p.y.add(along.mul(0.11)).mul(1 / 3.9)).add(0.63)).toVar(), old = oldIce(p, p.add(normalize(p.sub(cameraPosition)).mul(0.4)), wide.g, near.r);
  const fresh = oneMinus(big.a).mul(0.58).add(oneMinus(small.a).mul(0.42).mul(close)), deep = smoothstep(0.38, 0.76, wide.b.mul(0.5).add(fresh.mul(0.09)).add(year.r.mul(0.38)).add(near.b.mul(0.06))).toVar();
  let col: N = mix(vec3(0.63, 0.715, 0.765), vec3(0.2, 0.4, 0.5), deep); col = mix(col, vec3(0.79, 0.85, 0.883), smoothstep(0.5, 0.8, near.g.mul(0.46).add(grain.mul(0.3)).add(big.a.mul(0.24))).mul(0.3)); // (sun crust)
  // (2LZG) the winters it is made of, and the planes it broke along
  col = mix(col, vec3(0.13, 0.33, 0.44), oneMinus(old.air).mul(deep.mul(0.62).add(0.16))); col = mix(col, vec3(0.77, 0.84, 0.875), old.air.mul(0.74)); col = mix(col, vec3(0.3, 0.53, 0.645), old.veil.mul(0.5));
  // a face that leans up sees the sky, one that leans down sees the snow in the shade; the rim between two of them is white and thin
  const lean = big.g.sub(0.5).mul(1.0).add(small.g.sub(0.5).mul(0.7).mul(close)).add(tiny.g.sub(0.5).mul(0.5).mul(hand)), run = big.r.sub(0.5).mul(1.0).add(small.r.sub(0.5).mul(0.7).mul(close)).add(tiny.r.sub(0.5).mul(0.5).mul(hand)), rim = max(max(big.b.mul(0.75), small.b.mul(0.6).mul(close)), tiny.b.mul(0.42).mul(hand)); col = col.mul(lean.mul(0.5).add(1)).mul(mix(float(1), small.a.mul(0.16).add(0.9), close)).mul(mix(float(1), tiny.a.mul(0.2).add(0.88), hand)); col = mix(col, vec3(0.86, 0.91, 0.935), rim.mul(0.5).mul(smoothstep(0.36, 0.66, wide.g.mul(0.6).add(near.r.mul(0.4)))));  // (only where the ice broke lately: rims all over read as a net)
  const lane = along.mul(1 / 29).add(sway.x.mul(0.62)).add(near.r.sub(0.5).mul(0.02)), id = floor(lane), there = step(0.52, fract(sin(id.mul(91.17)).mul(4373.7))), gap = texture(mac, vec2(id.mul(0.371), p.y.mul(1 / 47))).r.sub(0.36).max(0).mul(0.034), cleft = oneMinus(smoothstep(gap.mul(0.45), gap.add(0.0006), abs(fract(lane).sub(0.5)))).mul(there); col = mix(col, vec3(0.03, 0.15, 0.23), cleft.mul(0.88)); // (one looks into the ice there)
  col = mix(col, vec3(0.045, 0.18, 0.26), old.crack.mul(0.52));
  const grit = max(smoothstep(0.66, 0.78, thin).mul(smoothstep(0.35, 0.6, wide.r)).mul(0.5), old.grit); col = mix(col, vec3(0.17, 0.174, 0.18), grit.mul(0.6)); const side = step(0.5, w);
  return { col: mix(col, white, snow), rough: mix(mix(float(0.46), float(0.2), deep).add(grit.mul(0.3)).add(rim.mul(0.12)), float(0.78), snow), ice: float(1), snow, lean: vec3(run.mul(oneMinus(side)), lean, run.mul(side)).mul(oneMinus(snow.mul(0.8))).mul(1.15) };
}
