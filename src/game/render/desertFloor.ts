// ===== Blown sand of the desert world (remake of Tatooine, 2026-12-28) =====
// The floor of a canyon was one even surface from wall to wall, and where road, land and rock met there was a line. Here the wind has laid
// sand over all of it: long tongues along the wind that fill the hollows of the hard ground first and thin out into streaks, with ripples
// on them. The picture hangs on the place in the world alone, so a tongue that begins on the land runs over the edge of the road and up to
// the foot of the wall without a seam. Hard ground stays bare between them: that change is what a driver sees the speed by.
import * as TSLmod from 'three/tsl';
import { WIND_DIR } from '../seaState';
import { macroTexture } from '../textures';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { clamp, color, cos, float, fwidth, length, mix, oneMinus, sin, smoothstep, texture, vec2 } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

/** colour of the sand of a course in its hollows and on its crests */
export interface SandTones { low: string; high: string; /** more sand everywhere, −1 … 1 */ more?: number }

/** Lengths of the fine and the broad ripples, metres. Aeolian ripples in coarse desert sand measure 10 to 70 cm, the broad ones some 5 m. */
const FINE = 0.58, BROAD = 5.3;

/** `P` metres in the world · `height` 0 … 1, relief of the hard ground (its hollows fill first) · `more` −1 … 1 less or more sand here.
 *  `m` = how much of the ground is sand, `tilt` = slope of its surface (x, z of the world). */
export function blownSand(P: N, height: N, tones: SandTones, more: N = float(0)): { m: N; col: N; tilt: N } {
  const mac = macroTexture(), [wx, wz] = WIND_DIR, along = P.x.mul(wx).add(P.y.mul(wz)), over = P.y.mul(wx).sub(P.x.mul(wz)), foot = length(fwidth(P));
  const wide = texture(mac, vec2(along.mul(1 / 330), over.mul(1 / 104)).add(0.19)), tongue = texture(mac, vec2(along.mul(1 / 92), over.mul(1 / 17.5)).add(wide.rg.sub(0.5).mul(0.6)).add(0.43));
  const fray = texture(mac, vec2(along.mul(1 / 13.7), over.mul(1 / 4.3)).add(tongue.rg.mul(0.23)));
  // (the noise lies round 0.5: a little less than half of the floor is sand)
  const deep = wide.g.mul(0.4).add(tongue.r.mul(0.5)).add(fray.g.mul(0.19)).add(more).add(tones.more ?? 0).sub(0.56), m = smoothstep(0, 0.13, deep.sub(height.sub(0.5).mul(0.2))).toVar();
  // ripples lie across the wind and bend where the tongue bends; each length fades out before a pixel swallows it
  const near = oneMinus(smoothstep(0.05, 0.2, foot)), far = oneMinus(smoothstep(0.5, 1.7, foot)), bend = tongue.g.mul(4.6).add(fray.r.mul(1.15));
  const a = along.mul(Math.PI * 2 / FINE).add(bend.mul(6)).add(over.mul(0.9)), b = along.mul(Math.PI * 2 / BROAD).add(bend.mul(2.1)).add(over.mul(0.23)), body = smoothstep(0.02, 0.2, deep);
  const slope = cos(a).mul(near).mul(0.17).add(cos(b).mul(far).mul(0.085)).mul(body);
  const tone = clamp(tongue.g.mul(0.62).add(fray.r.mul(0.5)).add(wide.b.mul(0.2)).sub(0.14).add(sin(a).mul(near).mul(0.1)).add(sin(b).mul(far).mul(0.07)), 0, 1);
  return { m, col: mix(color(tones.low), color(tones.high), tone), tilt: vec2(wx, wz).mul(slope).add(fray.rb.sub(0.5).mul(near).mul(0.12)) };
}
