// ===== Reflections of both post chains =====
// Moved out of post.ts unchanged (plan step 1B), so that the classic and the next chain mirror the same way. Step 1J replaces the
// screen-space part; the lake plane (lakeMirror.ts) stays.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import type { GfxSettings } from '../settings';
import type { LakeMirror } from '../lakeMirror';
import { ssr } from './ssr187.js';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const {
  Fn, clamp, float, max, metalness, min, mix, normalView, normalViewGeometry, normalize, oneMinus, perspectiveDepthToViewZ, roughness, screenUV,
  smoothstep, step, texture, textureSize, vec2, vec3, vec4,
} = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
const ssInv = (a: number, b: number, x: N) => oneMinus(smoothstep(b, a, x));

// Blue in the existing RGBA8 mirror buffer: 0..1/2 metal, 5/8..3/4 icy ground,
// 7/8 frozen lake, 1 liquid. Leave gaps for UNORM rounding at each boundary.
const ICE_SPREAD = 0.72;
const frozen = (tag: N) => step(0.5625, tag).mul(oneMinus(step(0.9375, tag)));

/** Four neighbours reject isolated rays and repair small holes. On ice, reuse
 * that cross for a light blur. r187 stores distance, not opacity, in alpha. */
function resolveMirror(tex: N, scale: number, sceneColor: N, sd: number, ice: N, mrNode: N) {
  const ray = (at: N) => tex.sample(at).level(0);
  const confidence = (r: N) => smoothstep(0.024, 0.183, r.a).mul(ssInv(96.0, 54.0, r.a));
  const center = ray(screenUV), hit = confidence(center);
  if (sd < 1 && !ice) return { rgb: center.rgb, hit };
  const pixel = vec2(1).div(vec2(textureSize(sceneColor)).mul(scale));
  const stepX = vec2(pixel.x, 0), stepY = vec2(0, pixel.y);
  const cross = [screenUV.sub(stepX), screenUV.add(stepX), screenUV.sub(stepY), screenUV.add(stepY)];
  let count = float(0), sum = vec3(0), peak = vec3(0);
  for (const at of cross) {
    const r = ray(at);
    let weight = confidence(r);
    // Do not borrow a metal reflection from the pod at the edge of a lake.
    if (ice) weight = weight.mul(mix(float(1), frozen(mrNode.sample(at).level(0).b), ice));
    count = count.add(weight);
    sum = sum.add(r.rgb.mul(weight));
    peak = max(peak, r.rgb.mul(weight));
  }
  const trusted = smoothstep(0.15, 1.67, count);
  const fill = smoothstep(3.33, 3.97, count).mul(oneMinus(hit));
  const clean = min(center.rgb, peak.mul(1.45).add(0.119));
  const rgb = sd < 1 ? center.rgb : mix(clean, sum.div(max(count, 1)), fill);
  const coverage = sd < 1 ? hit : hit.mul(trusted).add(fill.mul(0.88));
  if (!ice) return { rgb, hit: coverage };
  const spread = ice.mul(ICE_SPREAD).mul(trusted);
  const side = count.mul(0.25).mul(spread);
  const total = coverage.mul(oneMinus(spread)).add(side);
  return { rgb: mix(rgb, sum.div(max(count, 0.001)), side.div(max(total, 0.001))), hit: total };
}

/** Pod undersides and beacons come from a separate premultiplied target. Filter
 * colour and coverage together, at its own resolution, before compositing. */
function resolvePlane(target: THREE.Texture, ice: N) {
  const tex = texture(target), uv = vec2(screenUV.x, oneMinus(screenUV.y));
  const center = tex.sample(uv);
  const px = vec2(1).div(vec2(textureSize(tex)));
  const d = px.mul(0.92);
  const e = vec2(d.x, d.y.negate());
  const around = tex.sample(uv.add(d)).add(tex.sample(uv.sub(d)))
    .add(tex.sample(uv.add(e))).add(tex.sample(uv.sub(e)));
  const dx = vec2(px.x.mul(1.7), 0), dy = vec2(0, px.y.mul(2.15));
  const outer = tex.sample(uv.add(dx)).add(tex.sample(uv.sub(dx)))
    .add(tex.sample(uv.add(dy))).add(tex.sample(uv.sub(dy)));
  const filtered = around.mul(0.17).add(outer.mul(0.08));
  return mix(center, filtered, ice ? mix(float(0.73), float(0.82), ice) : float(0.73));
}

/** What a material hands to the reflections: the direction to mirror in, how strongly, and which kind of surface it is. */
export function mirrorSurface(env: { ice?: boolean }) {
  const opaqueAlpha = Fn((_p: N, builder: N) => float(builder?.material?.transparent && !builder?.material?.userData?.ground ? 0.0 : 1.0))(); // (blended ground, `fade: 'soft'`, IS the surface where it is drawn)
  // Preserve broad curvature and wakes, but don't turn every scratch in the
  // clear coat into a new ray direction. Micro normals still light the PBR pass.
  const mirrorNormal = normalize(mix(normalViewGeometry, normalView, mix(float(0.69), float(0.29), metalness)));
  const reflectivity = max(metalness.mul(ssInv(0.303, 0.168, roughness)), ssInv(0.218, 0.094, roughness).mul(0.91));
  const tag = Fn((_p: N, builder: N) => {
    const data = builder.material?.userData;
    if (data?.lake) return float(env.ice && data.ice ? 0.875 : 1);
    const regular = metalness.mul(0.5);
    if (!env.ice || !(data?.ice || data?.iceMask)) return regular;
    const road = metalness.mul(0.125).add(0.625);
    return data.ice ? road : mix(regular, road, data.iceMask);
  })();
  return { opaqueAlpha, mirrorNormal, reflectivity, tag };
}

export interface MirrorInputs {
  /** the picture so far (vec4) */ prev: N;
  /** what the rays find */ sceneColor: N;
  depthNode: N; /** view-space normal at a uv */ normal: N; /** r reflectivity, g roughness, b surface tag */ mrNode: N;
  camera: THREE.PerspectiveCamera; gfx: GfxSettings; ice: boolean; lakes?: LakeMirror; own(d: { dispose?: () => void }): void;
  /** false: only the planes of the lakes, the rays are part of the materials (mirror.ts) */ rays?: boolean;
}

/** The mirror planes of the lakes alone. */
function layLakes(prev: N, depthNode: N, mrNode: N, camera: THREE.PerspectiveCamera, icy: boolean, lakes: LakeMirror): N {
  return Fn(() => {
    const d = depthNode.sample(screenUV).r, vz = perspectiveDepthToViewZ(d, float(camera.near), float(camera.far)).negate(), mr = mrNode.sample(screenUV), ice = icy ? frozen(mr.b) : null;
    const border = min(screenUV, oneMinus(screenUV)), fade = ssInv(102.0, 42.0, vz).mul(smoothstep(0.0, 0.07, min(border.x, border.y))).mul(step(d, 0.9998));
    const lake = ice ? step(0.8125, mr.b) : smoothstep(0.7, 0.95, mr.b), plane = resolvePlane(lakes.target.texture, ice), coverage = lakes.amount.mul(lake).mul(fade).mul(ssInv(0.287, 0.102, mr.g));
    return vec4(prev.rgb.mul(oneMinus(plane.a.mul(coverage))).add(clamp(plane.rgb, vec3(0), vec3(2.18)).mul(coverage)), 1);
  })();
}

/** Uniform-flow, flicker-free SSR and the lake plane, laid over the picture so far. */
export function composeReflections({ prev, sceneColor, depthNode, normal, mrNode, camera, gfx, ice: icy, lakes, own, rays = true }: MirrorInputs): N {
  if (!rays) return lakes ? layLakes(prev, depthNode, mrNode, camera, icy, lakes) : prev;
  const camNear = float(camera.near), camFar = float(camera.far);
  // 2026-12-05: `binaryRefine` (shader detail ≥ 1) – a ray that passes behind a surface between two steps still counts as a hit
  // and is bisected onto the surface: no more gaps in the mirror image of thin things (rails, pylons, pods), and its edges are
  // sharp instead of stepped. „Ultra" (shader detail 2) also takes half as many steps again.
  const sd = gfx.shaderDetail ?? 1;
  const s = ssr(sceneColor, depthNode, normal, { metalnessNode: mrNode.r, roughnessNode: mrNode.g, camera, binaryRefine: sd >= 1 });
  s.resolutionScale = Math.max(0.25, Math.min(1, gfx.reflRes ?? 1)); // adjustable; „Hoch" and „Ultra": 100 % (2026-11-25; 75 % before, 35 % before Session 17)
  s.quality.value = sd >= 2 ? 0.94 : sd === 1 ? 0.64 : 0.29;
  s.maxDistance.value = 92; // closer, better-distributed ray steps instead of a soft smear at the horizon
  s.thickness.value = sd >= 2 ? 0.21 : 0.37;
  s.maxLuminance.value = 2.65;
  s.intensity.value = 1;
  s.screenEdgeFade.value = 0.075;
  s.screenEdgeFadeBlack = true;
  s.blurQuality = 1; // the sharp mask below only lets mirror-like surfaces through
  own(s);
  const ssrTex = (s as N).getTextureNode ? (s as N).getTextureNode() : s;
  return Fn(() => {
    // 100% uniform control flow
    const b = prev.rgb;
    const d = depthNode.sample(screenUV).r;
    const vz = perspectiveDepthToViewZ(d, camNear, camFar).negate();
    const mr = mrNode.sample(screenUV);
    const ice = icy ? frozen(mr.b) : null;
    const r = resolveMirror(ssrTex, s.resolutionScale, sceneColor, sd, ice, mrNode);
    const border = min(screenUV, oneMinus(screenUV));
    const fade = ssInv(102.0, 42.0, vz).mul(smoothstep(0.0, 0.07, min(border.x, border.y))).mul(step(d, 0.9998));
    // Only puddles / polished metal / mirror ice survive this roughness gate; sand grains cannot turn into a noisy mirror.
    const w = fade.mul(r.hit).mul(smoothstep(0.061, 0.425, mr.r)).mul(ssInv(0.287, 0.102, mr.g));
    const safeR = clamp(r.rgb, vec3(0.0), vec3(2.72));
    const lake = ice ? step(0.8125, mr.b) : smoothstep(0.7, 0.95, mr.b);
    const rawMetal = ice ? mix(mr.b.mul(2), clamp(mr.b.sub(0.625).mul(8), 0, 1), ice) : mr.b.mul(2);
    const metal = rawMetal.mul(oneMinus(lake));
    const lit = b.mul(oneMinus(w.mul(metal.mul(0.187).add(0.193)))).add(safeR.mul(w.mul(0.867)));
    if (!lakes) return vec4(lit, 1);
    const plane = resolvePlane(lakes.target.texture, ice);
    const coverage = lakes.amount.mul(lake).mul(fade).mul(ssInv(0.287, 0.102, mr.g));
    // Target colour is premultiplied. Don't add two copies of the same pod.
    return vec4(lit.mul(oneMinus(plane.a.mul(coverage))).add(clamp(plane.rgb, vec3(0), vec3(2.18)).mul(coverage)), 1);
  })();
}
