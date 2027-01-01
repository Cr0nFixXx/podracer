// ===== What buildings are made of (plan step 2G) =====
// One material for a whole start area: paint, metal, stone, cloth, light and signs are told apart by a number in every vertex. The world
// then lays its own on top: dust on the ledges, rust below the joints, snow, moss, salt or soot.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { calmGloss } from '../render/surface';
import { LeafMaterial } from '../flora/material';
import { gustAt, WIND } from '../flora/wind';
import { detailNormalTexture, macroTexture } from '../textures';
import { uniform } from '../render/shared';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { length, Fn, abs, attribute, clamp, float, floor, fract, fwidth, max, mix, normalLocal, normalMap, normalWorldGeometry, normalize, oneMinus, positionLocal, positionWorld, sin, smoothstep, texture, time, uv, vec2, vec3, vec4 } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

/** `go`: 0 = the start lights are red, 1 = green. The game sets it once per picture. */
export const STARTLIGHT: { value: number } & N = uniform(0);

interface Weather { /** what lies on ledges, linear */ on: [number, number, number]; /** how much of it */ cover: number; /** colour the runs below a joint take on (factor) */ run: [number, number, number]; streak: number; /** ground under chipped paint */ bare: [number, number, number]; /** roughness of what lies on top */ soft: number }
const WEATHER: Record<string, Weather> = {
  desert: { on: [0.4, 0.29, 0.18], cover: 0.8, run: [0.62, 0.42, 0.28], streak: 0.55, bare: [0.24, 0.15, 0.1], soft: 0.95 },
  ice: { on: [0.78, 0.82, 0.87], cover: 1, run: [0.6, 0.66, 0.74], streak: 0.35, bare: [0.3, 0.3, 0.31], soft: 0.7 },
  malastare: { on: [0.13, 0.125, 0.05], cover: 0.55, run: [0.4, 0.3, 0.16], streak: 0.85, bare: [0.24, 0.11, 0.06], soft: 0.8 },
  lava: { on: [0.12, 0.112, 0.105], cover: 0.85, run: [0.32, 0.28, 0.26], streak: 0.7, bare: [0.16, 0.13, 0.12], soft: 0.98 },
  jungle: { on: [0.062, 0.08, 0.02], cover: 0.95, run: [0.42, 0.44, 0.32], streak: 0.36, bare: [0.16, 0.12, 0.08], soft: 0.9 },
  aquilaris: { on: [0.5, 0.49, 0.43], cover: 0.4, run: [0.52, 0.5, 0.36], streak: 0.6, bare: [0.22, 0.27, 0.24], soft: 0.85 },
  oovo: { on: [0.12, 0.12, 0.118], cover: 0.75, run: [0.7, 0.7, 0.71], streak: 0.2, bare: [0.3, 0.3, 0.31], soft: 0.98 },
  crystal: { on: [0.72, 0.77, 0.84], cover: 0.95, run: [0.6, 0.66, 0.78], streak: 0.3, bare: [0.3, 0.3, 0.34], soft: 0.62 },
};
WEATHER.mesa = WEATHER.desert;

export function buildingSkin(theme: string, atlas: THREE.Texture): THREE.MeshStandardNodeMaterial {
  const w = WEATHER[theme] ?? WEATHER.desert, mat = new THREE.MeshStandardNodeMaterial(); mat.name = 'building'; mat.envMapIntensity = 0.9;
  const tint = attribute('tint', 'vec4'), mask = attribute('mask', 'vec4'), p = uv(), kind = mask.w.mul(8), is = (k: number): N => float(abs(kind.sub(k)).lessThan(0.5));
  const m = macroTexture(), a = texture(m, p.mul(0.043)), b = texture(m, p.mul(0.29).add(0.37)), run = texture(m, vec2(p.x.mul(0.71), p.y.mul(0.05)).add(0.13)), fine = texture(detailNormalTexture('grit'), p.mul(0.39));
  const up = normalize(normalWorldGeometry).y, wall = oneMinus(abs(up)), paint = is(0), metal = is(1), plaster = is(6), stone = max(is(2), plaster), light = is(4), sign = is(5), plain = oneMinus(max(light, sign));
  // 2OI: one flies through the forest worlds at arm's length. There stone is limestone (2), 7 is moss and 8 wood, roots and bark. Everywhere else stone is the render of the desert
  const forest = theme === 'jungle', lime = is(2), moss = is(7), wood = is(8), rough = forest ? plaster : stone;
  let col: N = tint.rgb.mul(tint.rgb).mul(mix(0.74, 1.18, a.r.mul(0.55).add(b.g.mul(0.45)))).mul(mix(float(1), fine.a.mul(0.5).add(0.75), rough));
  const wear = smoothstep(0.5, 0.6, mask.x.mul(0.46).add(b.r.mul(0.44)).add(fine.a.sub(0.5).mul(0.22))).mul(paint);
  col = mix(col, vec3(...w.bare).mul(fine.a.mul(0.5).add(0.75)), wear);
  // mud plaster: laid on by hand, cracked, and off in patches – there the brick shows, courses of 28 cm (even runs of dirt made it look like planks)
  const off = smoothstep(0.6, 0.65, b.r.mul(0.5).add(a.r.mul(0.33)).add(mask.x.mul(0.26)).add(fine.a.mul(0.09))).mul(plaster), seen = oneMinus(smoothstep(0.03, 0.16, fwidth(p.y).add(fwidth(p.x))));
  const row = floor(p.y.div(0.28)), at = fract(vec2(p.x.div(0.54).add(row.mul(0.5)), p.y.div(0.28))), joint = max(smoothstep(0.42, 0.49, abs(at.x.sub(0.5))), smoothstep(0.38, 0.47, abs(at.y.sub(0.5)))).mul(seen);
  col = mix(col, col.mul(vec3(0.52, 0.42, 0.34)).mul(joint.mul(0.55).oneMinus()).mul(fract(sin(row.mul(12.9).add(floor(p.x.div(0.54).add(row.mul(0.5))).mul(78.2))).mul(437.5)).mul(0.3).add(0.85)), off);
  col = col.mul(smoothstep(0.8, 0.92, b.b).mul(plaster).mul(oneMinus(off)).mul(0.3).oneMinus());
  // 2KV: sheets of metal have joints and rivets, and everything a grain that is only seen from close by
  const foot2 = fwidth(p.x).add(fwidth(p.y)), sheetU = p.x.div(1.62), sheetV = p.y.div(0.94).add(floor(sheetU).mul(0.37)), seamU = abs(sheetU.fract().sub(0.5)), seamV = abs(sheetV.fract().sub(0.5)), plated = max(paint, metal).mul(oneMinus(smoothstep(0.012, 0.05, foot2)));
  const seam = max(smoothstep(0.486, 0.497, seamU), smoothstep(0.477, 0.494, seamV)).mul(plated), rivet = oneMinus(smoothstep(0.018, 0.03, length(vec2(seamU.sub(0.455).mul(1.62), abs(p.y.div(0.16).fract().sub(0.5)).mul(0.16))))).mul(plated).mul(oneMinus(smoothstep(0.004, 0.014, foot2)));
  col = col.mul(seam.mul(0.5).oneMinus()).mul(rivet.mul(0.35).add(1)); const near = texture(detailNormalTexture('grit'), p.mul(forest ? moss.mul(4.6).add(2.7) : 2.7)), nearF = oneMinus(smoothstep(0.0035, 0.013, foot2)).mul(forest ? plain.mul(oneMinus(wood.mul(0.75))) : plain); col = col.mul(mix(float(1), near.a.mul(0.5).add(0.75), nearF));
  const own = forest ? forestStuff({ p, m, a, b, near, foot2, col, sky: mask.y, end: mask.z, lime, moss, wood }) : null; if (own) col = own.col;
  const drip = smoothstep(0.44, 0.78, run.b.mul(0.62).add(run.r.mul(0.42))).mul(wall).mul(w.streak).mul(plain).mul(mix(float(1), b.g.mul(0.42), plaster));
  col = mix(col, col.mul(vec3(...w.run)), drip);
  col = col.mul(oneMinus(mask.y.mul(0.6)));
  const lie = smoothstep(0.4, 0.88, up.add(b.r.sub(0.5).mul(0.6)).add(mask.y.mul(0.3))).mul(w.cover).mul(plain).mul(forest ? oneMinus(moss) : 1);
  col = mix(col, own ? own.green : vec3(...w.on).mul(b.g.mul(0.4).add(0.8)), lie);
  const pic = texture(atlas, p); col = mix(col, pic.rgb.mul(a.g.mul(0.35).add(0.72)), sign);
  col = mix(col, vec3(0.02), light); // (a lamp shines, it is not painted white: red turned pink in the sun)
  mat.colorNode = vec4(col, 1);
  const metalness = clamp(max(metal, wear.mul(0.7)).mul(oneMinus(lie)).mul(oneMinus(drip.mul(0.55))), 0, 1); mat.metalnessNode = metalness;
  const tilt = fine.xy.mul(2).sub(1).mul(mix(float(0.22), float(0.75), rough).mul(forest ? oneMinus(wood.mul(0.7)) : 1)).add(vec2(joint.mul(off).mul(0.4), 0)).add(a.rg.sub(0.5).mul(plaster).mul(0.34)).add(near.xy.mul(2).sub(1).mul(nearF).mul(0.3)).add(vec2(seam.mul(0.35), rivet.mul(0.5))).add(own ? own.tilt.mul(oneMinus(lie)).add(own.fuzz.mul(max(lie, moss))) : 0);
  mat.roughnessNode = calmGloss(clamp(mix(tint.a.add(fine.a.sub(0.5).mul(0.3)).add(drip.mul(0.12)).sub(mask.x.mul(metal).mul(0.08)), float(w.soft), lie), 0.09, 1), tilt);
  mat.normalNode = normalMap(vec4(tilt.mul(plain).mul(0.5).add(0.5), 1, 1));
  mat.aoNode = oneMinus(mask.y.mul(0.5));
  // 0 steady, 1 start lights, 2 warning lamps that turn, 3 fire, 4 (2OI) something alive that glows: no lamp, the folds stay dark
  const ch = mask.x.mul(4), on = (k: number): N => float(abs(ch.sub(k)).lessThan(0.5)), phase = positionWorld.x.mul(0.13).add(positionWorld.z.mul(0.17));
  const beat = smoothstep(0.55, 0.95, sin(time.mul(4.4).add(phase.mul(9)))), flicker = sin(time.mul(11).add(phase.mul(40))).mul(0.16).add(sin(time.mul(17.3).add(phase.mul(23))).mul(0.12)).add(0.9);
  const start = mix(vec3(1, 0.006, 0.002).mul(1.9), vec3(0.015, 0.9, 0.1).mul(1.8), STARTLIGHT), glow = tint.rgb.mul(tint.rgb);
  mat.emissiveNode = glow.mul(on(0)).mul(2.6).add(start.mul(on(1))).add(glow.mul(on(2)).mul(beat.mul(6).add(0.12))).add(glow.mul(on(3)).mul(flicker).mul(4.4)).add(glow.mul(on(4)).mul(oneMinus(mask.y).mul(0.5).add(0.07))).mul(light).add(pic.rgb.mul(pic.a).mul(sign).mul(2.4));
  return mat;
}

/** (2OI) What the forest builds with, from two metres away. No picture of its own: the two that are bound already, read along the beds of the stone and along the grain of the wood.
 *  A point is stone, wood or moss, never two of them: they share four reads, each at the place its own kind asks for (eight of them cost 5 ms from close by). */
function forestStuff(o: { p: N; m: THREE.Texture; a: N; b: N; near: N; foot2: N; col: N; sky: N; end: N; lime: N; moss: N; wood: N }): { col: N; tilt: N; /** moss, as it also grows on stone and wood */ green: N; fuzz: N } {
  const { p, m, a, b, near, foot2, lime, moss, wood } = o, close = oneMinus(smoothstep(0.005, 0.026, foot2)), mid = oneMinus(smoothstep(0.03, 0.14, foot2)), open = oneMinus(o.sky); let col: N = o.col;
  // limestone: beds of a hand's breadth, each with its own tone and some with iron in them, hairline cracks, pores, the strokes of the chisel where nobody has rubbed them off, lichen
  const warp = a.b.sub(0.5).mul(0.16), bed = texture(m, mix(vec2(p.x.mul(0.017), p.y.mul(0.47).add(warp)), vec2(p.x.mul(1.7), p.y.mul(0.052)), wood)), leaf = texture(m, mix(vec2(p.x.mul(0.07), p.y.mul(2.1).add(warp.mul(3))).add(0.21), vec2(p.x.mul(6.3), p.y.mul(0.19)).add(0.4), wood)), vein = texture(m, mix(p.mul(0.19).add(0.53), vec2(p.x.mul(0.66), p.y.mul(0.31)).add(0.7), wood)), spot = texture(m, p.mul(1.45).add(0.11));
  const bands = bed.g.sub(0.5).mul(0.62).add(leaf.r.sub(0.5).mul(0.42).mul(mid)), crack = oneMinus(smoothstep(0.004, 0.02, abs(vein.r.sub(0.5)))).mul(smoothstep(0.46, 0.6, vein.b)).mul(mid), pore = smoothstep(0.44, 0.3, near.a).mul(close).mul(smoothstep(0.36, 0.6, leaf.g));
  const stroke = p.x.mul(71).add(p.y.mul(88)).add(b.r.mul(5)).add(spot.r.mul(2.4)), dressed = smoothstep(0.5, 0.64, b.g).mul(close), lichen = smoothstep(0.58, 0.66, spot.g.mul(0.62).add(b.r.mul(0.42))).mul(open).mul(mid);
  let rock: N = col.mul(bands.add(1)); rock = mix(rock, rock.mul(vec3(1.16, 0.98, 0.78)), smoothstep(0.5, 0.72, bed.r)); rock = rock.mul(oneMinus(crack.mul(0.58))).mul(oneMinus(pore.mul(0.4))).mul(sin(stroke).mul(0.07).mul(dressed).add(1)); rock = mix(rock, vec3(0.33, 0.34, 0.24).mul(spot.b.mul(0.5).add(0.72)), lichen.mul(0.7)); col = mix(col, rock, lime);
  // wood: `p.y` runs along the grain (kits.ts). Fibres, splits that open in the dry season, knots, and the silver that sun and rain leave
  const long = bed, fibre = leaf, knot = vein, eye = smoothstep(0.66, 0.78, knot.g).mul(mid), split = smoothstep(0.58, 0.68, fibre.r.mul(0.66).add(long.b.mul(0.4))).mul(mid).mul(oneMinus(eye));
  let bark: N = col.mul(long.r.sub(0.5).mul(0.46).add(1)).mul(fibre.g.sub(0.5).mul(0.5).mul(mid).add(1)); const pale = bark.dot(vec3(0.3, 0.59, 0.11)); bark = mix(bark, vec3(pale).mul(vec3(1.22, 1.17, 1.06)), smoothstep(0.34, 0.66, a.g).mul(open).mul(0.5)); bark = bark.mul(oneMinus(split.mul(0.4))).mul(oneMinus(eye.mul(sin(knot.g.mul(120)).mul(0.14).add(0.3)))); bark = mix(bark, col.mul(vec3(0.84, 0.76, 0.62)).mul(near.a.mul(0.6).add(0.6)), o.end); col = mix(col, bark, wood);
  // moss: cushions of a few centimetres, bright at the tips, brown where it dries
  const tuft = mix(spot.r.sub(0.5).mul(0.42).add(0.5), near.a, close), soft = mix(vec3(0.026, 0.036, 0.008), vec3(0.19, 0.235, 0.05), smoothstep(0.3, 0.72, tuft)), green = mix(soft, vec3(0.13, 0.11, 0.042), smoothstep(0.56, 0.74, b.b).mul(0.6)).mul(0.82), fuzz = spot.xy.sub(0.5).mul(0.9).mul(mid).add(near.xy.mul(2).sub(1).mul(close).mul(0.9)); col = mix(col, green, moss);
  const grainy = fibre.g.sub(0.5).mul(1.1).add(split.mul(0.5)).mul(mid), cut = TSL.cos(stroke).mul(0.26).mul(dressed), ledge = leaf.r.sub(0.5).mul(0.75).mul(mid);
  return { col, green, fuzz, tilt: vec2(grainy, 0).mul(wood).mul(oneMinus(o.end)).add(vec2(cut.mul(0.63), cut.mul(0.78).add(ledge)).add(near.xy.mul(2).sub(1).mul(close).mul(0.35)).mul(lime)) };
}

/** Sails, flags and tents: the light falls through, the wind moves what is not tied down (`mask.x`). */
export function clothSkin(warm = 0): LeafMaterial {
  const mat = new LeafMaterial(); mat.name = 'cloth'; mat.side = THREE.DoubleSide; mat.metalness = 0; mat.envMapIntensity = 0.7;
  const tint = attribute('tint', 'vec4'), mask = attribute('mask', 'vec4'), p = uv(), m = macroTexture(), a = texture(m, p.mul(0.09)), b = texture(m, p.mul(0.47).add(0.2));
  const weave = sin(p.x.mul(260)).mul(sin(p.y.mul(260))).mul(0.05).add(1), base = tint.rgb.mul(tint.rgb).mul(mix(0.66, 1.12, a.r.mul(0.6).add(b.r.mul(0.4)))).mul(weave), seam = smoothstep(0.47, 0.49, abs(p.x.div(1.7).fract().sub(0.5))).mul(0.25);
  mat.colorNode = vec4(base.mul(oneMinus(seam)), 1); mat.roughnessNode = tint.a.mul(0.6).add(0.36); mat.leafNode = base.mul(0.62);
  if (warm) mat.emissiveNode = base.mul(vec3(1, 0.62, 0.3)).mul(warm).mul(oneMinus(mask.y));
  mat.positionNode = Fn(() => { const g = gustAt(positionWorldFlat()), ph = p.x.mul(0.9).add(p.y.mul(0.55)); const s = sin(WIND.time.mul(3.4).add(ph)).mul(0.6).add(sin(WIND.time.mul(6.1).add(ph.mul(2.3))).mul(0.28)); return positionLocal.add(normalLocal.mul(s.mul(mask.x).mul(clamp(g, 0, 1.6).mul(0.34).add(0.05)))); })();
  return mat;
}
/** place of a vertex before it is moved */
const positionWorldFlat = (): N => TSL.modelWorldMatrix.mul(vec4(TSL.positionGeometry, 1)).xz;

/** People in the stands: `coat` of the instance is their clothing, they shift from foot to foot. */
export function crowdSkin(cheer: { value: number } & N = uniform(0)): THREE.MeshStandardNodeMaterial {
  const mat = new THREE.MeshStandardNodeMaterial({ roughness: 0.86, metalness: 0 }); mat.name = 'crowd'; const tint = attribute('tint', 'vec4'), i = float(TSL.instanceIndex), bare = attribute('mask', 'vec4').z;
  mat.colorNode = vec4(tint.rgb.mul(tint.rgb).mul(mix(attribute('coat', 'vec3'), vec3(1), bare)), 1); // (faces and hair keep their own colour)
  mat.positionNode = Fn(() => { const t = time.mul(2.1).add(i.mul(2.399)), k = TSL.positionGeometry.y, wave = max(sin(time.mul(6.4).sub(positionLocal.z.mul(0.42)).add(sin(i.mul(5.3)).mul(0.5))), 0).mul(cheer); return positionLocal.add(vec3(sin(t).mul(0.035).mul(k), sin(t.mul(2)).abs().mul(0.03).add(wave.mul(0.42)), sin(t.mul(0.7)).mul(0.02).mul(k))); })(); // (`positionLocal` holds the place in the stand already: the height of the figure itself is in `positionGeometry`)
  return mat;
}
