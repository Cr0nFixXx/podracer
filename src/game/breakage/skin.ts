// ===== What breakable things are made of (plan step 2H) =====
// One material for all of them. Where a piece stands comes out of a small texture (two texels per piece: place and turn), so a whole kind of
// thing is one draw call, broken or not. Dirt and grain are laid on in the frame of the WHOLE thing: they stay on a piece while it flies.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { detailNormalTexture, macroTexture, type TexSet } from '../textures';
import { calmGloss } from '../render/surface';
import { MOST } from './shapes';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { Fn, abs, attribute, cameraPosition, cameraViewMatrix, clamp, cross, dot, exp, float, fract, int, ivec2, max, mix, normalGeometry, normalize, oneMinus, positionGeometry, positionWorld, pow, select, sin, smoothstep, texture, textureLoad, time, varying, vec2, vec3, vec4 } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

/** texels in a row of the state texture: two per piece, then one for the thing (seconds since it broke or −1, its own number, how hot it is) */
export const WIDE = MOST * 2 + 1;
const COVER: Record<string, { on: [number, number, number]; k: number }> = {
  desert: { on: [0.4, 0.29, 0.18], k: 0.75 }, mesa: { on: [0.36, 0.21, 0.13], k: 0.75 }, ice: { on: [0.78, 0.82, 0.87], k: 1 }, malastare: { on: [0.13, 0.125, 0.05], k: 0.5 }, lava: { on: [0.1, 0.094, 0.09], k: 0.85 },
  jungle: { on: [0.07, 0.1, 0.03], k: 0.7 }, aquilaris: { on: [0.5, 0.49, 0.43], k: 0.3 }, oovo: { on: [0.13, 0.13, 0.128], k: 0.8 }, crystal: { on: [0.72, 0.77, 0.84], k: 0.9 },
};
const spin = (q: N, v: N): N => { const t = cross(q.xyz, v).mul(2); return v.add(t.mul(q.w)).add(cross(q.xyz, t)); };

export function breakSkin(theme: string, rock: TexSet, state: THREE.Texture): THREE.MeshStandardNodeMaterial {
  const mat = new THREE.MeshStandardNodeMaterial(); mat.name = 'breakable'; mat.envMapIntensity = 0.9; mat.userData.world = true; // (its pieces stand in the world, the mesh itself never moves: see `motion` in prepass.ts)
  const w = COVER[theme] ?? COVER.desert, row = int(attribute('aObj', 'float')), piece = int(attribute('aPiece', 'float')), read = (x: N): N => textureLoad(state, ivec2(x, row));
  const stand = read(piece.mul(2)), turn = read(piece.mul(2).add(1)), own = varying(read(int(MOST * 2)));
  mat.positionNode = Fn(() => stand.xyz.add(spin(turn, positionGeometry.mul(stand.w))))();
  const q = normalize(varying(turn)), rest = attribute('aRest', 'vec3'), tint = attribute('aTint', 'vec4'), a = attribute('aMat', 'vec4'), kind = a.x.mul(255 / 16), is = (k: number): N => float(abs(kind.sub(k)).lessThan(0.5)), n0 = normalize(normalGeometry);
  const paint = is(0), metal = is(1), stone = is(2), wood = is(3), ice = is(4), lamp = is(5), stripes = is(6), cloth = is(7), crystal = is(8), clear = max(ice, crystal), coat = max(paint, stripes), age = own.x, whole = float(age.lessThan(0));
  // the largest side decides the plane the grain lies in; every thing starts at another place of it
  const flat = abs(n0.y).greaterThan(0.71), east = abs(n0.x).greaterThan(abs(n0.z)), p = select(flat, rest.xz, select(east, rest.zy, rest.xy)).add(own.y.mul(7.31)), side = oneMinus(abs(n0.y));
  const m = macroTexture(), big = texture(m, p.mul(0.11)), mid = texture(m, p.mul(0.43).add(0.37)), run = texture(m, vec2(p.x.mul(0.83), p.y.mul(0.06))).r, grit = texture(detailNormalTexture('grit'), p.mul(0.9)), rc = texture(rock.map, p.mul(0.27)), rn = texture(rock.normalMap, p.mul(0.27));
  let col: N = tint.rgb.mul(tint.rgb).mul(mix(float(0.74), float(1.16), big.r.mul(0.6).add(mid.g.mul(0.4))));
  const line = float(fract(rest.x.add(rest.y.mul(1.0)).mul(1.35)).greaterThan(0.5)); col = mix(col, vec3(0.022, 0.021, 0.02), line.mul(stripes));
  const chipped = smoothstep(0.5, 0.6, a.y.mul(0.42).add(mid.r.mul(0.42)).add(grit.a.sub(0.5).mul(0.3))).mul(coat); col = mix(col, vec3(0.2, 0.12, 0.08).mul(grit.a.mul(0.6).add(0.7)), chipped);
  const drip = smoothstep(0.46, 0.78, run.mul(0.7).add(big.g.mul(0.36))).mul(side).mul(max(coat, metal)); col = mix(col, col.mul(vec3(0.55, 0.42, 0.33)), drip.mul(0.6));
  const grain = sin(p.x.mul(9).add(mid.r.mul(9)).add(p.y.mul(0.7))).mul(0.5).add(0.5); col = mix(col, col.mul(mix(float(0.62), float(1.12), grain.mul(0.6).add(grit.a.mul(0.4)))), wood);
  col = mix(col, rc.rgb.mul(mix(float(0.8), float(1.15), big.g)), stone);
  col = mix(col, col.mul(mix(float(0.72), float(1.1), sin(p.x.mul(130)).mul(sin(p.y.mul(130))).mul(0.5).add(0.5))), cloth);
  // clear ice and crystal: the light goes in, comes back from the cracks behind the surface and out along the edges
  const eye = normalize(cameraPosition.sub(positionWorld)), nw0 = spin(q, n0), rim = pow(oneMinus(clamp(abs(dot(nw0, eye)), 0, 1)), 2.2), veins = smoothstep(0.44, 0.5, big.b.mul(0.55).add(mid.b.mul(0.45))).mul(oneMinus(smoothstep(0.5, 0.58, big.b.mul(0.55).add(mid.b.mul(0.45)))));
  const inside = mix(col.mul(0.34), col.mul(1.05).add(0.06), clamp(rim.mul(0.7).add(veins.mul(0.75)).add(mid.g.mul(0.2)), 0, 1)); col = mix(col, inside, clear);
  const lie = smoothstep(0.42, 0.9, n0.y.add(mid.r.sub(0.5).mul(0.7))).mul(w.k).mul(oneMinus(lamp)).mul(oneMinus(crystal.mul(0.7))), foot = oneMinus(smoothstep(0.05, 0.55, rest.y.add(mid.g.sub(0.5).mul(0.5)))).mul(w.k).mul(oneMinus(clear)), dust = max(lie, foot);
  col = mix(col, vec3(...w.on).mul(mid.g.mul(0.4).add(0.8)), dust); col = mix(col, vec3(0.03), lamp);
  mat.colorNode = vec4(col, 1);
  mat.metalnessNode = clamp(metal.add(chipped.mul(0.5)), 0, 1).mul(oneMinus(dust)).mul(oneMinus(drip.mul(0.5)));
  const tilt = mix(grit.xy.mul(2).sub(1).mul(mix(float(0.24), float(0.6), max(wood, cloth)).mul(oneMinus(clear.mul(0.75)))), rn.xy.mul(2).sub(1).mul(1.1), stone);
  mat.roughnessNode = calmGloss(clamp(mix(mix(tint.a, rn.a, stone).add(grit.a.sub(0.5).mul(0.28)).add(drip.mul(0.12)), float(0.94), dust), 0.08, 1), tilt);
  // the grain tilts the normal in the frame of the thing, then the whole piece is turned
  const bent = normalize(n0.add(select(flat, vec3(tilt.x, 0, tilt.y), select(east, vec3(0, tilt.y, tilt.x), vec3(tilt.x, tilt.y, 0)))));
  mat.normalNode = normalize(cameraViewMatrix.mul(vec4(spin(q, bent), 0)).xyz);
  // the lamp turns while the thing stands, stutters when it is hit and goes out; a crystal gives back its light when it snaps
  const beat = smoothstep(0.25, 0.95, sin(time.mul(5.2).add(own.y.mul(40)))).mul(0.85).add(0.15), dying = exp(age.mul(-1.6)).mul(float(sin(age.mul(61)).greaterThan(-0.2))), base = tint.rgb.mul(tint.rgb), snap = exp(max(age, 0).mul(-0.55)).mul(oneMinus(whole));
  mat.emissiveNode = base.mul(lamp).mul(mix(dying.mul(2), beat.mul(2.3), whole)).add(base.mul(crystal).mul(rim.mul(0.4).add(veins.mul(0.3)).add(0.05).add(snap.mul(rim.mul(0.9).add(veins.mul(0.5)).add(0.16))))).add(base.mul(ice).mul(rim.mul(0.1)));
  return mat;
}
