// ===== What buildings are made of (plan step 2G) =====
// One material for a whole start area: paint, metal, stone, cloth, light and signs are told apart by a number in every vertex. The world
// then lays its own on top: dust on the ledges, rust below the joints, snow, moss, salt or soot.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { calmGloss } from '../render/surface';
import { WIND_DIR } from '../seaState';
import { LeafMaterial } from '../flora/material';
import { gustAt, WIND } from '../flora/wind';
import { detailNormalTexture, macroTexture } from '../textures';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { Fn, abs, attribute, clamp, float, floor, fract, fwidth, max, mix, normalLocal, normalMap, normalWorldGeometry, normalize, oneMinus, positionLocal, positionWorld, sin, smoothstep, texture, time, uniform, uv, vec2, vec3, vec4 } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

/** `go`: 0 = the start lights are red, 1 = green. The game sets it once per picture. */
export const STARTLIGHT: { value: number } & N = uniform(0);

interface Weather { /** what lies on ledges, linear */ on: [number, number, number]; /** how much of it */ cover: number; /** colour the runs below a joint take on (factor) */ run: [number, number, number]; streak: number; /** ground under chipped paint */ bare: [number, number, number]; /** hoarfrost on the sides that face the wind, 0 … 1 */ rime?: number; /** roughness of what lies on top */ soft: number }
const WEATHER: Record<string, Weather> = {
  desert: { on: [0.4, 0.29, 0.18], cover: 0.8, run: [0.62, 0.42, 0.28], streak: 0.55, bare: [0.24, 0.15, 0.1], soft: 0.95 },
  ice: { on: [0.78, 0.82, 0.87], cover: 1, run: [0.6, 0.66, 0.74], streak: 0.35, bare: [0.3, 0.3, 0.31], soft: 0.7 },
  malastare: { on: [0.13, 0.125, 0.05], cover: 0.55, run: [0.4, 0.3, 0.16], streak: 0.85, bare: [0.24, 0.11, 0.06], soft: 0.8 },
  lava: { on: [0.12, 0.112, 0.105], cover: 0.85, run: [0.32, 0.28, 0.26], streak: 0.7, bare: [0.16, 0.13, 0.12], soft: 0.98 },
  jungle: { on: [0.062, 0.08, 0.02], cover: 0.95, run: [0.42, 0.44, 0.32], streak: 0.36, bare: [0.16, 0.12, 0.08], soft: 0.9 },
  aquilaris: { on: [0.5, 0.49, 0.43], cover: 0.4, run: [0.52, 0.5, 0.36], streak: 0.6, bare: [0.22, 0.27, 0.24], soft: 0.85 },
  oovo: { on: [0.12, 0.12, 0.118], cover: 0.75, run: [0.7, 0.7, 0.71], streak: 0.2, bare: [0.3, 0.3, 0.31], soft: 0.98 },
  crystal: { on: [0.72, 0.77, 0.84], cover: 0.95, run: [0.6, 0.66, 0.78], streak: 0.3, bare: [0.3, 0.3, 0.34], soft: 0.62, rime: 0.8 },
};
WEATHER.mesa = WEATHER.desert;

export function buildingSkin(theme: string, atlas: THREE.Texture): THREE.MeshStandardNodeMaterial {
  const w = WEATHER[theme] ?? WEATHER.desert, mat = new THREE.MeshStandardNodeMaterial(); mat.name = 'building'; mat.envMapIntensity = 0.9;
  const tint = attribute('tint', 'vec4'), mask = attribute('mask', 'vec4'), p = uv(), kind = mask.w.mul(8), is = (k: number): N => float(abs(kind.sub(k)).lessThan(0.5));
  const m = macroTexture(), a = texture(m, p.mul(0.043)), b = texture(m, p.mul(0.29).add(0.37)), run = texture(m, vec2(p.x.mul(0.71), p.y.mul(0.05)).add(0.13)), fine = texture(detailNormalTexture('grit'), p.mul(0.39));
  const up = normalize(normalWorldGeometry).y, wall = oneMinus(abs(up)), paint = is(0), metal = is(1), plaster = is(6), stone = max(is(2), plaster), light = is(4), sign = is(5), plain = oneMinus(max(light, sign));
  let col: N = tint.rgb.mul(tint.rgb).mul(mix(0.74, 1.18, a.r.mul(0.55).add(b.g.mul(0.45)))).mul(mix(float(1), fine.a.mul(0.5).add(0.75), stone));
  const wear = smoothstep(0.5, 0.6, mask.x.mul(0.46).add(b.r.mul(0.44)).add(fine.a.sub(0.5).mul(0.22))).mul(paint);
  col = mix(col, vec3(...w.bare).mul(fine.a.mul(0.5).add(0.75)), wear);
  // mud plaster: laid on by hand, cracked, and off in patches – there the brick shows, courses of 28 cm (even runs of dirt made it look like planks)
  // (2026-12-28: a third of every wall was off, with hard rims and dark brick below – the houses wore camouflage. Now it goes at corners and
  //  where the ground splashes, in small pieces, and round every hole the top coat is worn thin first)
  const bare_ = b.r.mul(0.42).add(a.r.mul(0.24)).add(mask.x.mul(0.34)).add(mask.y.mul(0.16)).add(fine.a.mul(0.1)), thin = smoothstep(0.56, 0.74, bare_).mul(plaster);
  const off = smoothstep(0.725, 0.765, bare_).mul(plaster), seen = oneMinus(smoothstep(0.03, 0.16, fwidth(p.y).add(fwidth(p.x))));
  const row = floor(p.y.div(0.28)), at = fract(vec2(p.x.div(0.54).add(row.mul(0.5)), p.y.div(0.28))), joint = max(smoothstep(0.42, 0.49, abs(at.x.sub(0.5))), smoothstep(0.38, 0.47, abs(at.y.sub(0.5)))).mul(seen);
  col = col.mul(mix(vec3(1), vec3(0.88, 0.83, 0.77), thin)); col = mix(col, col.mul(vec3(0.76, 0.66, 0.57)).mul(joint.mul(0.55).oneMinus()).mul(fract(sin(row.mul(12.9).add(floor(p.x.div(0.54).add(row.mul(0.5))).mul(78.2))).mul(437.5)).mul(0.3).add(0.85)), off);
  col = col.mul(smoothstep(0.8, 0.92, b.b).mul(plaster).mul(oneMinus(off)).mul(0.3).oneMinus());
  const drip = smoothstep(0.44, 0.78, run.b.mul(0.62).add(run.r.mul(0.42))).mul(wall).mul(w.streak).mul(plain).mul(mix(float(1), b.g.mul(0.42), plaster));
  col = mix(col, col.mul(vec3(...w.run)), drip);
  col = col.mul(oneMinus(mask.y.mul(0.6)));
  const lie = smoothstep(0.4, 0.88, up.add(b.r.sub(0.5).mul(0.6)).add(mask.y.mul(0.3))).mul(w.cover).mul(plain).mul(oneMinus(mask.z.mul(0.86))); // (`mask.z`: driven over every lap, nothing settles there. Set in bridgework.ts)
  col = mix(col, vec3(...w.on).mul(b.g.mul(0.4).add(0.8)), lie);
  // hoarfrost grows against the wind: on the sides that face it, from the foot up, along edges and out of every joint
  let ice: N = float(0);
  if (w.rime) {
    const face = normalize(normalWorldGeometry).xz.dot(vec2(...WIND_DIR).negate()).mul(0.5).add(0.5), grow = b.r.mul(0.4).add(a.g.mul(0.3)).add(fine.a.mul(0.14)).add(face.mul(0.3)).add(mask.x.mul(0.1)).add(mask.y.mul(0.16));
    ice = smoothstep(0.56, 0.84, grow).mul(wall).mul(plain).mul(w.rime).mul(mix(float(0.45), float(1), stone)); col = mix(col, vec3(...w.on).mul(fine.a.mul(0.34).add(0.7)), ice);
  }
  const pic = texture(atlas, p); col = mix(col, pic.rgb.mul(a.g.mul(0.35).add(0.72)), sign);
  col = mix(col, vec3(0.02), light); // (a lamp shines, it is not painted white: red turned pink in the sun)
  mat.colorNode = vec4(col, 1);
  const metalness = clamp(max(metal, wear.mul(0.7)).mul(oneMinus(lie)).mul(oneMinus(ice)).mul(oneMinus(drip.mul(0.55))), 0, 1); mat.metalnessNode = metalness;
  const tilt = fine.xy.mul(2).sub(1).mul(mix(float(0.22), float(0.75), stone)).add(vec2(joint.mul(off).mul(0.4), 0)).add(a.rg.sub(0.5).mul(plaster).mul(0.34));
  mat.roughnessNode = calmGloss(clamp(mix(tint.a.add(fine.a.sub(0.5).mul(0.3)).add(drip.mul(0.12)).sub(mask.x.mul(metal).mul(0.08)), float(w.soft), max(lie, ice)), 0.09, 1), tilt);
  mat.normalNode = normalMap(vec4(tilt.mul(plain).mul(0.5).add(0.5), 1, 1));
  mat.aoNode = oneMinus(mask.y.mul(0.5));
  // 0 steady, 1 start lights, 2 warning lamps that turn, 3 fire
  const ch = mask.x.mul(4), on = (k: number): N => float(abs(ch.sub(k)).lessThan(0.5)), phase = positionWorld.x.mul(0.13).add(positionWorld.z.mul(0.17));
  const beat = smoothstep(0.55, 0.95, sin(time.mul(4.4).add(phase.mul(9)))), flicker = sin(time.mul(11).add(phase.mul(40))).mul(0.16).add(sin(time.mul(17.3).add(phase.mul(23))).mul(0.12)).add(0.9);
  const start = mix(vec3(1, 0.006, 0.002).mul(1.9), vec3(0.015, 0.9, 0.1).mul(1.8), STARTLIGHT), glow = tint.rgb.mul(tint.rgb);
  mat.emissiveNode = glow.mul(on(0)).mul(2.6).add(start.mul(on(1))).add(glow.mul(on(2)).mul(beat.mul(6).add(0.12))).add(glow.mul(on(3)).mul(flicker).mul(4.4)).mul(light).add(pic.rgb.mul(pic.a).mul(sign).mul(2.4));
  return mat;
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
