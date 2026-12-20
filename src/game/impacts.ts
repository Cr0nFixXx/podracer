import { clamp01, sstep } from './texCore';

/** Section in crater radii. A collapsed floor, a terrace on the inner wall,
 * a sharp lip and a long ejecta apron. The central uplift belongs to large pits. */
export function impactSection(t: number, uplift: number) {
  if (t >= 1.68) return 0;
  const bowl = -0.223 * (1 - sstep(0.29, 1.015, t));
  const step = 0.029 * sstep(0.57, 0.684, t) * (1 - sstep(0.69, 0.81, t));
  const lip = 0.102 * sstep(0.76, 1, t) * (1 - sstep(1, 1.41, t));
  const apron = 0.035 * sstep(0.95, 1.13, t) * (1 - sstep(1.13, 1.68, t));
  return bowl + step + lip + apron + uplift * 0.095 * (1 - sstep(0, 0.235, t));
}

/** The impact layer is stamped in tile space before generating the mip chain.
 * Wrapping the writes instead of the distances keeps cut rims continuous. */
export function stampImpacts(h: Float32Array, tone: Float32Array, n: number) {
  let seed = 31339;
  const random = () => (seed = (Math.imul(seed,1664525)+1013904223)>>>0) / 4294967296;
  for (let j=0; j<330; j++) {
    const x = n*random(), y = n*random(), r = n*(0.004 + 0.046*random()**5);
    const skew = 0.81 + random()*0.25, tilt = (random()-0.5)*0.24;
    for (let v = Math.ceil(y-2.2*r); v<=y+2.2*r; v++) for (let u = Math.ceil(x-2.2*r); u<=x+2.2*r; u++) {
      const i = ((v+n)%n)*n + (u+n)%n;
      const t = Math.hypot(u-x+(v-y)*tilt, (v-y)/skew) / r;
      if (t >= 1.68) continue;
      const dh = impactSection(t, 0);
      h[i] += dh * (0.86 + r*0.056);
      tone[i] = clamp01(tone[i] + dh * 1.68);
    }
  }
}