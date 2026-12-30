// ===== Sun shafts: light and shadow in the air (2026-12-05, user: "bessere, volumetrische sunrays/sonnenschatten") =====
// The air between the camera and what it sees carries haze. Where the sun reaches that haze, it scatters light towards the camera;
// where a canyon wall, an arch, a tree or a pod stands in the sun, it does not. This pass walks every view ray through the sun's
// shadow map and adds up how much of the air along it is lit – also with the sun off screen, which the screen-space rays of
// `post.ts` cannot show.
//  - Half resolution, `steps` shadow lookups per ray. Every ray starts at a different fraction of a step (interleaved gradient
//    noise); the composite averages 3 × 3 neighbours whose rays end at a similar depth: the noise is gone, silhouettes stay sharp.
//  - Near air weighs more: the air at distance t counts e^(−t / SHAFT_L). The samples are placed so that each stands for the same
//    weight – none is wasted on far air that hardly counts.
//  - What is drawn depends on the picture as a whole (`scene` = the mean lit share of all its rays: six samples of a small mip
//    level of the pass – NOT its smallest one: at a picture size that is no power of two, three's mip chain drops rows and
//    columns, and the last level is little more than the middle of the picture) – see SHAFT_DARK, SHAFT_HALF, SHAFT_LIT:
//      a picture of shadow with an opening in it – lit air adds sun-coloured light, also in front of the bright outside: the veil
//              of light in a tunnel mouth, a cave exit, the window of a hall;
//      half the picture in shadow – lit air adds light in front of dark surfaces only: the wedge of light in a shadowed canyon,
//              the beam between trees;
//      a picture of light – air in shadow darkens what lies behind it: the dark wedge behind a rock needle or an arch.
//    Where all the air is lit (open country) or none of it (a cave, a tunnel), nothing is drawn: the picture stays as it was.
//    The sky and the far country get no light at all (SHAFT_FAR): the sky is no surface behind air – lit, it only grew pale
//    whenever the pod dived into a shadowed canyon at dusk (measured: 25 … 61 of 255).
//    Tries of the same day that were dropped, each measured in the harness as the difference to the picture without shafts
//    (0 … 255): light for ALL lit air, light measured against the surroundings of the ray (a third of the picture) and light
//    in every picture that is not mostly lit – each laid a veil over sky and sunlit country as soon as the camera stood in the
//    shadow of a rock (10 … 85 brighter over the whole picture: washed out); darkening behind shadowed air alone and the plain
//    difference to the surroundings showed nothing.
//  - Only where a shadow map knows the answer: a sample beyond the map counts neither as lit nor as shadow, and a ray the maps
//    know little of draws little (a shaft fades towards the edge of the map instead of popping in).
//  - No overexposure: the light added never exceeds SHAFT_MAX times the sun colour (it bends towards that softly, so a weak shaft
//    keeps its full strength and a strong one does not wash out what lies behind it), and less on pixels that are bright already.
// The fourth step of the volumetrics slider („Ultra"). Needs the sun shadows: one map or the two cascades (sunShadow.ts).
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { CSM_FAR, CSM_SPLIT, type ShadowMapRef } from './sunShadow';
import { uniform } from './render/shared';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { Fn, If, Loop, abs, clamp, dot, exp, float, getViewPosition, interleavedGradientNoise, length, log, log2, luminance, max, min, oneMinus, pow, rtt, screenCoordinate, screenUV, smoothstep, step, texture, textureSize, vec2, vec4 } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

/** The air at distance t counts e^(−t / SHAFT_L): after this many metres it counts a good third. */
export const SHAFT_L = 110;
/** Cascaded shadows: how far the rays are walked, metres (the far cascade shades up to CSM_FAR and fades over its last quarter). */
export const SHAFT_REACH_CSM = 420;
/** One shadow map: how far the rays are walked, in half widths of the map's box (its centre lies 0.63 half widths ahead of the pod
 *  and the shadow fades out from 0.76 half widths on: 1.35 is where the map ends straight ahead). */
export const SHAFT_REACH_BOX = 1.35;
/** Forward scattering: 0 = the same in every direction, towards 1 = only when looking into the sun. */
const SHAFT_G = 0.55;
/** A ray whose air is all lit asks for this much of the sun colour (strength 1, looking into the sun, the picture all shadow
 *  otherwise) – what it gets is bent towards SHAFT_MAX. */
export const SHAFT_GLOW = 3.2;
/** The most light the shafts add, in parts of the sun colour: x asked for gives SHAFT_MAX · (1 − e^(−x / SHAFT_MAX)). */
export const SHAFT_MAX = 0.4;
/** … and one whose air is all in shadow, in a picture of light, loses this share of its brightness (at most 0.85). */
export const SHAFT_SHADE = 1.2;
/** The picture as a whole (`scene`, 0 = no ray has lit air, 1 = all have nothing but lit air), each pair = from where to where the
 *  thing fades:
 *   SHAFT_DARK – below it lit air glows whatever lies behind it (a picture of shadow with an opening in it);
 *   SHAFT_HALF – below it lit air glows in front of dark surfaces (half the picture in shadow);
 *   SHAFT_LIT  – above it air in shadow darkens what lies behind it (a picture of light). */
export const SHAFT_DARK = [0.1, 0.35] as const, SHAFT_HALF = [0.35, 0.7] as const, SHAFT_LIT = [0.5, 0.8] as const;
/** Half the picture in shadow: the light in front of dark surfaces gets this share of SHAFT_GLOW (at full strength the mist of a
 *  foggy dawn in the jungle hid a tunnel portal 150 m ahead: 66 of 255 brighter). */
export const SHAFT_BEAM = 0.6;
/** Light is added in front of surfaces up to SHAFT_FAR[0] metres away, less and less up to SHAFT_FAR[1], none beyond (the sky). */
export const SHAFT_FAR = [400, 1500] as const;

export interface SunShafts {
  /** the colour with the shafts in it (`prev` = the picture so far, a vec4 node) */
  apply(prev: N, scene: N): N;
  /** Estimated field illumination. Evaluate once per view in the lens meter. */
  mean(): N;
  /** every frame, before the picture is drawn: direction to the sun, its colour, strength (0 = the pass is not drawn; 1 = full
   *  daylight in clear air, more in hazy air) */
  set(sunDir: THREE.Vector3, sunColor: THREE.Color, strength: number): void;
  /** the pass was built before the shadow maps existed (it draws nothing): build the post-processing chain anew once they do */
  readonly pending: boolean;
  /** the half-resolution pass itself, an RTT node (tests read its render target back: r = lit share of the ray, g = air, b = phase × what the maps know) */
  readonly pass: N;
  dispose(): void;
}

/** `depthNode` = the depth of the scene pass, `shadows.maps()` is asked when the pass is built (the maps exist only after the first
 *  material of the scene has been built), `steps` = shadow lookups per ray. */
export function makeSunShafts(depthNode: N, camera: THREE.PerspectiveCamera, shadows: { maps(): ShadowMapRef[]; boxed?: boolean }, steps: number): SunShafts {
  const sunDir = uniform(new THREE.Vector3(0, 1, 0)), sunCol = uniform(new THREE.Color(1, 1, 1)), strength = uniform(0), reach = uniform(SHAFT_REACH_CSM);
  const camWorld = uniform(camera.matrixWorld), projInv = uniform(camera.projectionMatrixInverse); // (by reference: always the frame's camera)
  const bias = [uniform(0), uniform(0)];
  const state = { built: false, maps: [] as ShadowMapRef[] };
  /** this pixel's point in view space, and how far it is from the camera */
  const hit = () => { const vp = getViewPosition(screenUV, depthNode.sample(screenUV).r, projInv); return { vp, dist: max(length(vp), 1e-3) }; };
  /** share of the air's weight that lies in front of a surface `dist` metres away (0 … 1; the ray stops 0.6 m short of the surface) */
  const airTo = (dist: N) => oneMinus(exp(clamp(dist.sub(0.6), 0.0, reach).div(-SHAFT_L)));

  const march = Fn(() => {
    const maps = shadows.maps(); state.built = true; state.maps = maps;
    if (!maps.length) return vec4(0.0, 0.0, 0.0, 1.0);
    const mats = maps.map(m => uniform(m.matrix));
    const { vp, dist } = hit();
    const ro = camWorld.mul(vec4(0.0, 0.0, 0.0, 1.0)).xyz, dir = camWorld.mul(vec4(vp.div(dist), 0.0)).xyz;
    const air = airTo(dist), cosV = vp.z.negate().div(dist); // (view depth per metre along the ray: picks the cascade)
    /** x = is the point lit, y = does map `k` know it (0 outside the map)? `soft`: the map knows less and less towards its edge
     *  (the single map moves with the pod) */
    const tap = (k: number, p: N, soft: boolean) => {
      const c = mats[k].mul(vec4(p, 1.0)), uv = vec2(c.x, oneMinus(c.y)); // (as three's shadow lookup: y down)
      const edge = max(abs(uv.x.sub(0.5)), abs(uv.y.sub(0.5))).mul(2.0);
      const w = soft ? oneMinus(smoothstep(0.76, 0.97, edge)) : step(edge, 0.995);
      const map = texture(maps[k].depth, uv), layer = maps[k].layer;
      return vec2((layer === undefined ? map : map.depth(layer)).compare(c.z.add(bias[k])).mul(w), w);
    };
    const jit = interleavedGradientNoise(screenCoordinate), lit = vec2(0.0).toVar(); // (x = lit samples, y = samples the maps know)
    Loop(steps, ({ i }: { i: N }) => {
      const t = log(oneMinus(float(i).add(jit).div(steps).mul(air))).mul(-SHAFT_L); // equal shares of the air's weight
      const p = ro.add(dir.mul(t));
      if (maps.length > 1 && shadows.boxed) { // the near box where it knows the point, the far one everywhere else
        const c = mats[0].mul(vec4(p, 1.0)); If(max(abs(c.x.sub(0.5)), abs(c.y.sub(0.5))).lessThan(0.48), () => { lit.addAssign(tap(0, p, false)); }).Else(() => { lit.addAssign(tap(1, p, false)); });
      } else if (maps.length > 1) If(t.mul(cosV).lessThan(CSM_FAR * CSM_SPLIT * 0.97), () => { lit.addAssign(tap(0, p, false)); }).Else(() => { lit.addAssign(tap(1, p, false)); });
      else lit.addAssign(tap(0, p, true));
    });
    // forward scattering (Henyey-Greenstein, 1 when looking into the sun) on a floor of 0.2: a shaft seen from the side stays visible
    const mu = dot(dir, sunDir), g = SHAFT_G;
    const phase = pow(float((1 - g) * (1 - g)).div(float(1 + g * g).sub(mu.mul(2 * g))), 1.5).mul(0.8).add(0.2);
    // r = lit share of the ray's air (of what the maps know), g = all the air in front of the surface, b = phase × how much of the ray the maps know
    return vec4(lit.x.div(max(lit.y, 1e-3)), air, phase.mul(lit.y.div(steps)), 1.0);
  });
  // (mip levels: the composite reads the lit share of the whole picture from a small one)
  const rt = rtt(march(), null, null, { resolutionScale: 0.5, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });

  return {
    mean() {
      // Six readings of a small mip, not the biased last mip of an NPOT target.
      const lvl = log2(textureSize(rt).y.toFloat().div(4.0));
      let all: N = float(0.0);
      for (const v of [0.25, 0.75]) for (const u of [1 / 6, 0.5, 5 / 6]) all = all.add(rt.sample(vec2(u, v)).level(lvl).r);
      return all.div(6.0);
    },
    apply(prev: N, scene: N) {
      return Fn(() => {
        const b = prev.rgb, dist = hit().dist, air = airTo(dist);
        const size = vec2(textureSize(rt)), texel = vec2(1.0).div(size);
        // 3 × 3 neighbours of the half-resolution pass. Each gives the lit share of ITS ray; a neighbour whose ray ends at
        // another depth hardly counts (the floor of 0.02 only speaks when no neighbour fits – a thin mast against the sky).
        let sum: N = float(0.0), ws: N = float(0.0);
        for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) {
          const s = rt.sample(screenUV.add(vec2(x, y).mul(texel))).level(0);
          const w = max(oneMinus(abs(s.g.sub(air)).div(0.06)), 0.02).mul((2 - Math.abs(x)) * (2 - Math.abs(y)) / 16);
          sum = sum.add(s.r.mul(w)); ws = ws.add(w);
        }
        const share = clamp(sum.div(ws), 0.0, 1.0), lum = luminance(b);
        const k = rt.sample(screenUV).level(0).b.mul(air).mul(strength);
        // (test picture, harness query `shaftdbg`: red = lit share of the ray, green = the picture as a whole, blue = air in front of the surface)
        if ((globalThis as { __SHAFT_DEBUG?: boolean }).__SHAFT_DEBUG) return vec4(share, scene, air, 1.0);
        const mouth = oneMinus(smoothstep(SHAFT_DARK[0], SHAFT_DARK[1], scene)).mul(oneMinus(smoothstep(0.3, 1.5, lum)));
        const beam = oneMinus(smoothstep(SHAFT_HALF[0], SHAFT_HALF[1], scene)).mul(oneMinus(smoothstep(0.04, 0.3, lum))).mul(SHAFT_BEAM);
        const glow = k.mul(share).mul(max(mouth, beam)).mul(oneMinus(smoothstep(SHAFT_FAR[0], SHAFT_FAR[1], dist))).mul(SHAFT_GLOW);
        const shade = min(k.mul(oneMinus(share)).mul(smoothstep(SHAFT_LIT[0], SHAFT_LIT[1], scene)).mul(SHAFT_SHADE), 0.85);
        return vec4(b.mul(oneMinus(shade)).add(sunCol.mul(oneMinus(exp(glow.div(-SHAFT_MAX))).mul(SHAFT_MAX))), 1.0);
      })();
    },
    set(dir, col, k) {
      sunDir.value.copy(dir); sunCol.value.copy(col); strength.value = k;
      const m = state.maps;
      for (let i = 0; i < m.length; i++) bias[i].value = m[i].shadow.bias;
      if (m.length) reach.value = m.length > 1 ? SHAFT_REACH_CSM : SHAFT_REACH_BOX * (m[0].shadow.camera as THREE.OrthographicCamera).right;
      rt.autoUpdate = !state.built || k > 0.003; // (drawn at least once – its pipeline belongs to the warm-up – then only while there is light)
    },
    get pending() { return state.built && state.maps.length === 0; },
    pass: rt,
    dispose() { rt.dispose(); },
  };
}
