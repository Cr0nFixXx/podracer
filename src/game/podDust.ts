// ===== 3B-4: the colour of the dust a pod carries =====
// The Rennstaub of 3B-3 (`podWear.ts`) used one fixed colour (`#8a7d68`, linear in the working space) on every world. It now settles in the colour
// of the ground of the world the race is in (sand, ash, frost) and, while a dust storm lies over the field, in the colour of that storm (`COAT`),
// so the weather coat and the race dust do not show two tones.
// Pure numbers, no three.js (`Rgb` is satisfied by a `THREE.Color`): the unit checks and the Node bundles may import it. At dust 0 the colour does
// not matter (the film is multiplied by 0), so a field as delivered stays bit for bit the old picture whatever colour is set.
export interface Rgb { r: number; g: number; b: number }

/** The weights the hull shaders use to read the brightness of a colour: `dot(col, vec3(0.3, 0.55, 0.15))` (they sum to 1). */
export const LUM_W = { r: 0.3, g: 0.55, b: 0.15 } as const;
/** The brightness (same weights, linear) a dust colour keeps: dark enough that snow does not bleach the paint, bright enough that ash does not turn it black. The old fixed colour sits at 0.21, inside. */
export const DUST_LUM = { min: 0.12, max: 0.42 } as const;

export const lumOf = (c: Rgb) => c.r * LUM_W.r + c.g * LUM_W.g + c.b * LUM_W.b;

/** The colour of the world, brought into the band of brightness the film can carry: the hue (the ratio of the three channels) is kept, a colour inside the band is copied unchanged, black becomes a neutral grey. */
export function dustTone(c: Rgb, out: Rgb): Rgb {
  const l = lumOf(c);
  if (!(l > 1e-6)) { out.r = out.g = out.b = DUST_LUM.min; return out; }
  const k = l < DUST_LUM.min ? DUST_LUM.min / l : l > DUST_LUM.max ? DUST_LUM.max / l : 1;
  out.r = c.r * k; out.g = c.g * k; out.b = c.b * k;
  return out;
}

const tw: Rgb = { r: 0, g: 0, b: 0 }, ts: Rgb = { r: 0, g: 0, b: 0 };
/** The dust colour of a pod: the tone of the world's ground, blended towards the tone of the storm by `stormAmt` (0 … 1, `COAT.dust`; NaN and below 0 count as 0). `out` is written and returned. */
export function raceDustRgb(world: Rgb, storm: Rgb, stormAmt: number, out: Rgb): Rgb {
  dustTone(world, tw); dustTone(storm, ts);
  const t = stormAmt > 0 ? (stormAmt < 1 ? stormAmt : 1) : 0;
  out.r = tw.r + (ts.r - tw.r) * t; out.g = tw.g + (ts.g - tw.g) * t; out.b = tw.b + (ts.b - tw.b) * t;
  return out;
}
