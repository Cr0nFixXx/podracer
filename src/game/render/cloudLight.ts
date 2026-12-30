// ===== Light on dust, smoke and spray (plan step 1K, next chain) =====
// Until now a billow was a disc in the colour its engine gave it, a little darker on the side away from the sun. It kept that brightness in
// the shadow of a cliff and next to a burning nozzle. Here a cloud gets what a surface at its place would get: the sun through the same shadow
// boxes as the ground, the sky from above, more light where one looks through a thin rim towards the sun, and the glow of the engines nearby.
// In open daylight all of it adds up to about 1, so the colours the emitters were tuned for stay what they were.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import type { ShadowMapRef } from '../sunShadow';
import { uniform } from './shared';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { Fn, If, abs, dot, float, max, mix, oneMinus, pow, smoothstep, texture, vec2, vec3, vec4 } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

/** Glowing nozzles that light the dust around them, the same number as in the air (airVolume.ts). */
export const CLOUD_LAMPS = 4;
/** Shares in open daylight: what always comes from the sun, what depends on the side that faces it, and the sky. */
export const SHARE = { flat: 0.2, side: 0.6, sky: 0.46, forward: 3.4 } as const;

export class CloudLight {
  private readonly toSun: N; private readonly lamps = Array.from({ length: CLOUD_LAMPS }, () => ({ at: uniform(new THREE.Vector3()), colour: uniform(new THREE.Color(0, 0, 0)) }));
  /** colour of the sky light against that of the sun (its mean is 1: it tints, it does not brighten) */ private readonly skyTint = uniform(new THREE.Color(0.92, 0.98, 1.1)); private readonly sunTint = uniform(new THREE.Color(1.06, 1, 0.9));
  /** light of a lightning flash, colour times strength (black = none) */ readonly flash = new THREE.Color(0, 0, 0); private readonly flashNode = uniform(this.flash);
  constructor(private readonly shadows: { maps(): ShadowMapRef[] } | null, sun: N) { this.toSun = sun; }

  /** 1 = the sun reaches this point. The boxes are looked up when the shader is written: by then the ground has made them. */
  private open(p: N): N {
    return Fn(() => {
      const maps = this.shadows?.maps() ?? [], lit = float(1).toVar(); if (!maps.length) return lit;
      const at = maps.map(m => uniform(m.matrix).mul(vec4(p, 1)).xyz.toVar()), rim = at.map(c => max(abs(c.x.sub(0.5)), abs(c.y.sub(0.5))));
      const look = (k: number): N => { const m = maps[k], c = at[k], t = texture(m.depth, vec2(c.x, oneMinus(c.y))); return (m.layer === undefined ? t : t.depth(m.layer)).compare(c.z.sub(0.0004)); };
      if (maps.length > 1) If(rim[0].lessThan(0.48), () => { lit.assign(look(0)); }).Else(() => { If(rim[1].lessThan(0.49), () => { lit.assign(look(1)); }); });
      else If(rim[0].lessThan(0.49), () => { lit.assign(look(0)); });
      return lit;
    })();
  }

  /** What the colour of a billow is multiplied with. `at` world position of the pixel, `size` of the cloud (m), `side` 0 … 1 how far this side
   *  faces the sun, `up` −1 … 1 how far it faces the sky, `look` cosine between the view and the way to the sun, `thick` 0 … 1 how dense it is
   *  here, `noise` 0 … 1, `direct` 0 … 1 how much sun there is at all (0 at night, under a roof). */
  shade({ at, size, side, up, look, thick, noise, direct }: { at: N; size: N; side: N; up: N; look: N; thick: N; noise: N; direct: N }): N {
    return Fn(() => {
      // (the edge of a shadow runs through the depth of the cloud, not along a line on the flat picture it is drawn as)
      const sun = this.open(at.add(this.toSun.mul(noise.sub(0.5).mul(size)))).toVar();
      const rim = pow(max(look, 0), 5).mul(oneMinus(thick.mul(0.75))).mul(SHARE.forward), own = oneMinus(thick.mul(0.24));
      const day = this.sunTint.mul(sun.mul(side.mul(SHARE.side).add(SHARE.flat).add(rim)).mul(own)).add(this.skyTint.mul(up.mul(0.22).add(0.9).mul(SHARE.sky)));
      const glow = vec3(0).toVar();
      for (const l of this.lamps) { const way = l.at.sub(at), d2 = dot(way, way); glow.addAssign(l.colour.mul(float(1).div(d2.mul(0.22).add(1)).mul(oneMinus(smoothstep(100, 900, d2))))); }
      return mix(vec3(1), day, direct).add(glow).add(this.flashNode.mul(up.mul(0.3).add(0.7)));
    })();
  }

  private readonly beamAt = uniform(new THREE.Vector3()); private readonly beamWay = uniform(new THREE.Vector3(0, 0, 1)); private readonly beamPower = uniform(0);
  /** the head lamp that shines into the rain, null = off */
  beam(at: THREE.Vector3 | null, to?: THREE.Vector3, power = 0) { this.beamPower.value = at && to ? power : 0; if (at && to) { this.beamAt.value.copy(at); this.beamWay.value.copy(to).sub(at).normalize(); } }
  /** Light a falling drop or flake throws at the eye: it is a small lens, so lamps behind and beside it, the sun ahead and a flash of lightning
   *  make it flare up. `p` = its place, `look` = the way from the eye to it. For the vertex stage: once per drop, not per pixel. */
  drop(p: N, look: N): N {
    return Fn(() => {
      const glow = this.flashNode.mul(0.9).toVar();
      for (const l of this.lamps) { const way = l.at.sub(p); glow.addAssign(l.colour.mul(4.2).div(dot(way, way).mul(0.05).add(1))); }
      const out = p.sub(this.beamAt), far = dot(out, out).sqrt().max(0.5), cone = smoothstep(0.84, 0.985, dot(out.div(far), this.beamWay));
      glow.addAssign(vec3(0.87, 0.94, 1).mul(cone.mul(this.beamPower).mul(5.5).div(far.mul(0.07).add(1).pow(2))));
      return glow.add(this.sunTint.mul(pow(max(dot(look, this.toSun), 0), 14).mul(0.9)));
    })();
  }

  /** `colour` null = off */
  lamp(i: number, at: THREE.Vector3 | null, colour?: THREE.Color, gain = 1) { const l = this.lamps[i]; if (!l) return; if (!at || !colour) { l.colour.value.setRGB(0, 0, 0); return; } l.at.value.copy(at); l.colour.value.copy(colour).multiplyScalar(gain); }
  /** colours of sun and sky as they are now, brought to a mean of 1 */
  tint(sun: THREE.Color, sky: THREE.Color) { const even = (c: THREE.Color, out: THREE.Color, k: number) => { const m = Math.max(1e-3, (c.r + c.g + c.b) / 3); out.setRGB(1 + (c.r / m - 1) * k, 1 + (c.g / m - 1) * k, 1 + (c.b / m - 1) * k); }; even(sun, this.sunTint.value, 0.5); even(sky, this.skyTint.value, 0.4); }
}
