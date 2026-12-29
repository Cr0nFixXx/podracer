// ===== Fresh snow (2LZA, 29.12.2026, Issue #37: "Der Pulverschnee sieht noch zu grob aus. Bitte feiner und realistischer.") =====
// Until then the finest thing in the snow was cloud noise 1.7 m wide: near the eye a smear with dents. Powder is the opposite. Its large
// shapes are soft and without dents, and what makes it snow is the grain on top, from five centimetres down to a few millimetres, which
// only the low sun brings out. One picture of grain (`detailNormalTexture('powder')`) is read at three widths; the mipmaps let each of
// them fade where it would be smaller than a pixel. The same snow lies on the powder fields (snowDeck.ts) and on the road (`snowPan`).
import * as TSLmod from 'three/tsl';
import { GLINT_ROUGH, WIND_DIR, glintGrains } from '../terrainMaterial';
import { detailNormalTexture, macroTexture } from '../textures';

// TSL typings are stricter than the runtime → loosely typed on purpose (see CLAUDE.md)
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { float, fwidth, length, mix, oneMinus, positionView, smoothstep, texture, vec2, vec3 } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
type RGB = [number, number, number];

/** Linear albedo. Fresh snow after PLAN.WORLDS (0.82 / 0.85 / 0.88), a crest and a hollow of it, and snow that has been driven on. */
export const FRESH: RGB = [0.825, 0.852, 0.882], FRESH_CREST: RGB = [0.9, 0.912, 0.928], PACKED: RGB = [0.7, 0.752, 0.812], CUT_FACE: RGB = [0.72, 0.795, 0.872];

/** `P` = place in metres (x, z). `packed` 0 … 1 = pressed snow: finer, harder, a little greyer. `ripple` 0 … 1 = how far the wind has combed it. */
export function freshSnow(P: N, packed: N, ripple: N): { col: N; tilt: N; rough: N } {
  const grain = detailNormalTexture('powder'), mac = macroTexture(), dist: N = length(positionView), slope = (t: N): N => t.xy.sub(128 / 255).mul(2);
  // (each width is turned its own way, so no two of them ever line up to a pattern)
  const turn = (c: number, s: number, m: number, o: number): N => vec2(P.x.mul(c).sub(P.y.mul(s)), P.x.mul(s).add(P.y.mul(c))).mul(1 / m).add(o);
  const wide = texture(grain, turn(0.93, 0.37, 7.7, 0.13)), mid = texture(grain, turn(0.62, -0.78, 1.93, 0.41)), fine = texture(grain, turn(0.28, 0.96, 0.57, 0.77)), near = oneMinus(smoothstep(5, 17, dist));
  const back = (t: N, c: number, s: number): N => { const v = slope(t); return vec2(v.x.mul(c).add(v.y.mul(s)), v.y.mul(c).sub(v.x.mul(s))); };
  // wind ripples: a hand wide, only in patches
  const a = P.x.mul(WIND_DIR[0]).add(P.y.mul(WIND_DIR[1])), b = P.y.mul(WIND_DIR[0]).sub(P.x.mul(WIND_DIR[1])), broad = texture(mac, P.mul(1 / 31)), comb = texture(detailNormalTexture('sastrugi'), vec2(b.mul(1 / 6.1), a.mul(1 / 4.3)).add(broad.rg.mul(0.35)));
  const combed = smoothstep(0.42, 0.66, broad.g.mul(0.55).add(broad.r.mul(0.45))).mul(ripple).mul(oneMinus(smoothstep(26, 90, dist)));
  const loose = oneMinus(packed), ridge = slope(comb), along = vec2(ridge.y.mul(WIND_DIR[0]).sub(ridge.x.mul(WIND_DIR[1])), ridge.y.mul(WIND_DIR[1]).add(ridge.x.mul(WIND_DIR[0])));
  let tilt: N = back(wide, 0.93, 0.37).mul(0.3).add(back(mid, 0.62, -0.78).mul(0.36)).add(back(fine, 0.28, 0.96).mul(near).mul(0.3)).mul(loose.mul(0.5).add(0.5)).add(along.mul(combed).mul(0.2));
  // light sinks into the gaps between the flakes: the grain shows in the colour too, but softly
  const pores = wide.a.sub(0.5).mul(0.1).add(mid.a.sub(0.5).mul(0.16)).add(fine.a.sub(0.5).mul(near).mul(0.12)), tone = broad.r.sub(0.5).mul(0.07).add(1).add(pores);
  const col = mix(vec3(...FRESH), vec3(...PACKED), packed.mul(0.85)).mul(tone);
  // crystals: a sparse set the size of a finger tip and a finer one close to the eye
  const g1 = glintGrains(P, dist), g2 = glintGrains(P.mul(2.3).add(7.1), dist.mul(1.9)), spark = g1.m.add(g2.m).mul(0.75).mul(loose.mul(0.7).add(0.3)).clamp(0, 0.6);
  tilt = mix(tilt, g1.tilt.mul(1.3).add(g2.tilt.mul(0.8)), spark);
  return { col, tilt, rough: mix(mix(float(0.86), float(0.66), packed).add(mid.a.sub(0.5).mul(0.1)), float(GLINT_ROUGH), spark) };
}

/** The snow of the road: pressed by the pods in wide bands, loose snow blown over it. In place of the lane picture (`pan: 'snow'`). */
export function snowPan(P: N): { col: N; tilt: N; rough: N; metal: N } {
  const mac = macroTexture(), a = P.x.mul(WIND_DIR[0]).add(P.y.mul(WIND_DIR[1])), b = P.y.mul(WIND_DIR[0]).sub(P.x.mul(WIND_DIR[1]));
  const foot = fwidth(P.x).add(fwidth(P.y)), pile = texture(mac, vec2(a.mul(1 / 83), b.mul(1 / 27))).r.mul(0.5).add(texture(mac, vec2(a.mul(1 / 19), b.mul(1 / 7.4)).add(0.31)).r.mul(0.32)).add(texture(mac, P.mul(1 / 2.6).add(0.57)).g.mul(0.18));
  const blown = smoothstep(0.43, float(0.58).add(foot.mul(0.2).clamp(0, 0.12)), pile), s = freshSnow(P, oneMinus(blown).mul(0.72), blown);
  return { ...s, metal: float(0) };
}
