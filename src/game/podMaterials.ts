import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { coated } from './render/coat';
import { braidNormal, carbonTexture, hazardTexture, hullTextures, interiorTextures, millFinish } from './podTextures';
import type { MatKey } from './podKit';
import type { styleChoices } from './styleChoices';
import { BELLY, FAR_ALBEDO } from './podDust';
import { BLACKBODY, BLACKBODY_MAX, PETAL_HEAT_MAX, PETAL_TEMP_0 } from './podHeat';
import { PETAL_LAG, PETAL_OPEN_MAX, TAU } from './podPetals';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const {
  userData: userDataN, floor: floorN, abs, attribute, clamp, cos, cross, dFdx, dFdy, dot, float, fract, frontFacing, fwidth, inverseSqrt, length,
  cameraProjectionMatrix, materialColor, materialMetalness, materialRoughness, max, min, mix, modelViewMatrix, viewportSize,
  normalView, normalViewGeometry, normalize, oneMinus, positionLocal, positionView, positionViewDirection, pow, select, sin, smoothstep, step, texture, uniform, uv, vec2, vec3, vec4, vertexColor,
} = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
const ssInv = (a: number, b: number, x: N) => oneMinus(smoothstep(b, a, x));

/** Reproject the panel stack into its own tangent frame. Explicit gradients
 * keep the mip choice stable at bolt heads, cap seams and grazing angles. */
function panelUV(height: THREE.Texture, enabled: boolean, near: boolean): N {
  const base = uv();
  if (!enabled) return base;
  return TSL.Fn(() => {
    const dx = dFdx(base), dy = dFdy(base), p = positionView;
    const a = dFdx(p), b = dFdy(p), n = normalViewGeometry;
    const t = cross(b, n), v = cross(n, a);
    const T = t.mul(dx.x).add(v.mul(dy.x)), B = t.mul(dx.y).add(v.mul(dy.y));
    const area = max(dot(T,T), dot(B,B));
    const fade = ssInv(near ? 46 : 32, near ? 10 : 7, length(p)).mul(smoothstep(1e-17, 1e-14, area));
    const result = vec2(base).toVar();
    TSL.If(fade.greaterThan(0.001), () => {
      const eye = positionViewDirection;
      const ray = vec2(dot(eye,T), dot(eye,B)).mul(inverseSqrt(max(area,1e-17))).div(max(0.36,dot(n,eye)))
        .mul(fade).mul(near ? 0.011 : 0.008);
      const delta = (p: N) => texture(height,p).grad(dx,dy).r.sub(0.58);
      const first = delta(base).toVar();
      const depth = near ? mix(first, delta(base.add(ray.mul(first))), 0.63) : first;
      result.assign(base.add(ray.mul(depth)));
    });
    return result;
  })();
}

/** Global shared animation clock for all opponent flames & energy binders (1 uniform update/frame). */
export const podSharedTime = uniform(0);

/**
 * 3B-3c: the Rennstaub of the FIELD. One value for every rival, near, mid and far (the hero's pod wears with its own uniforms, `HullU` and `AlloyU`).
 * A rival has no state of its own: `podModel` sets `uDust` each frame from the hero's dust (the whole field has driven the same race), so this costs
 * one uniform instead of one per pod and no vertex buffer (the shared rival hull already reads 6 of 8). `uSoot` stays 0 and is never written: a rival has
 * no position along the engine to put soot on. At 0 every term that reads these is exactly neutral, a field as delivered looks as before.
 */
export const podFleetWear = { uDust: uniform(0), uSoot: uniform(0), uDustCol: uniform(new THREE.Color('#8a7d68')) };

/**
 * 3B-4b-2: the dust of THIS fragment when the pod carries `uDust`, belly first. The same term as `hullMaterial` writes inline (3B-4b-1; the numbers are `BELLY` of
 * podDust.ts, whose `bellyDust` is the CPU twin): the world up in view space from the camera matrix, the face from the geometry normal (never `normalView` or
 * `normalWorld`: those must not feed the normal or the roughness), no vertex buffer, no varying. Exactly `uDust` at 0 and at 1.
 * Only the hero's own alloys call it (`perPod`); the shared set of the rivals keeps `podFleetWear.uDust` unchanged.
 */
function bellyDustNode(uDust: N): N {
  const upView = TSL.cameraViewMatrix.mul(vec4(0, 1, 0, 0)).xyz;
  const belly = oneMinus(smoothstep(BELLY.lo, BELLY.hi, dot(normalize(normalViewGeometry), upView)));
  return clamp(uDust.add(uDust.mul(oneMinus(uDust)).mul(BELLY.gain).mul(belly.mul(2).sub(1))), 0.0, 1.0);
}

/**
 * 3B-5: the colour of glowing metal at temperature `h`, one table for every glowing part (`BLACKBODY` of podHeat.ts, whose `blackbody` is the CPU twin): a chain of
 * `mix` over the stops, each segment weighted by the clamped linear position of `h` in it, so the result is piecewise linear, the first colour below the first stop and
 * the last above the last. No texture, no vertex buffer, no varying; nothing here reads a normal.
 */
function blackbodyNode(h: N): N {
  let c: N = vec3(BLACKBODY[0][1], BLACKBODY[0][2], BLACKBODY[0][3]);
  for (let i = 1; i < BLACKBODY.length; i++) {
    const h0 = BLACKBODY[i - 1][0], h1 = BLACKBODY[i][0];
    c = mix(c, vec3(BLACKBODY[i][1], BLACKBODY[i][2], BLACKBODY[i][3]), clamp(h.sub(h0).div(h1 - h0), 0.0, 1.0));
  }
  return c;
}

/** Pre-scaled derivative TBN for pod hulls (128× scale prevents float32 underflow; guards caps & silhouette edges). */
function safeHullNormal(sample: N, tuv: N, scale: number) {
  const tsN = sample.xyz.mul(2).sub(1);
  const p = positionView, Nn = normalize(normalView);
  const dp1 = dFdx(p).mul(128.0), dp2 = dFdy(p).mul(128.0);
  const duv1 = dFdx(tuv).mul(128.0), duv2 = dFdy(tuv).mul(128.0);
  const dp2p = cross(dp2, Nn), dp1p = cross(Nn, dp1);
  const T = dp2p.mul(duv1.x).add(dp1p.mul(duv2.x));
  const B = dp2p.mul(duv1.y).add(dp1p.mul(duv2.y));
  const det = max(dot(T, T), dot(B, B));
  const quadJump = dot(dp1, dp1).add(dot(dp2, dp2));
  const valid = smoothstep(1e-7, 2e-6, det).mul(ssInv(90000.0, 20000.0, quadJump)).mul(ssInv(85.0, 18.0, length(p))).mul(scale);
  const sc = inverseSqrt(max(det, float(1e-7))).mul(valid);
  return normalize(T.mul(tsN.x.mul(sc)).add(B.mul(tsN.y.mul(sc)).add(Nn.mul(max(tsN.z, float(0.4))))));
}

export interface HullU {
  uPaint2: { value: THREE.Color }; /** the own colour of the add-on parts (paint mode 4) */ uPaint3: { value: THREE.Color }; uGlowCol: { value: THREE.Color }; uWear: { value: number }; uScorch: { value: number }; uHeat: { value: number }; uGrime: { value: number }; uLivery: { value: number };
  /** 3B-3 (podWear.ts): Rennstaub and Ruß 0..1 (0 = as delivered), and the colour of the dust (the world's, 3B-4 sets it from `COAT`) */
  uDust: { value: number }; uSoot: { value: number }; uDustCol: { value: THREE.Color };
  /** Treffermarken: the last HIT_MARKS hits on this hull – xyz = where (mesh-local), w = strength 0..1 (0 = none) */
  uHits: { value: THREE.Vector4 }[];
}
/** hit marks a hull material remembers (ring buffer, the oldest one is overwritten) */
export const HIT_MARKS = 4;

/** Full hero hull material (player pod & Hangar showcase): 6 racing livery patterns, 3 paint finishes, chipped metal, scorch, heat glow & LEDs. */
export function hullMaterial(c1: string, c2: string, glow: string, livery: number, texSize: number, finish = 0, partColor: string = c2, relief = true) {
  const tex = hullTextures(texSize);
  const mat = new THREE.MeshPhysicalNodeMaterial();
  const baseMet = finish === 1 ? 0.91 : finish === 2 ? 0.12 : 0.36;
  const baseRgh = finish === 1 ? 0.26 : finish === 2 ? 0.63 : 0.42;
  const baseCoat = finish === 1 ? 0.34 : finish === 2 ? 0.035 : 0.23;
  mat.color = new THREE.Color(c1); mat.metalness = baseMet; mat.roughness = baseRgh;
  mat.clearcoat = baseCoat; mat.clearcoatRoughness = finish === 2 ? 0.45 : 0.19; mat.envMapIntensity = finish === 1 ? 1.2 : 0.95;
  const u = {
    uPaint2: uniform(new THREE.Color(c2)), uPaint3: uniform(new THREE.Color(partColor)), uGlowCol: uniform(new THREE.Color(glow)), uWear: uniform(0.28),
    uScorch: uniform(0), uHeat: uniform(0), uGrime: uniform(0.75), uLivery: uniform(livery),
    uDust: uniform(0), uSoot: uniform(0), uDustCol: uniform(new THREE.Color('#8a7d68')),
    uHits: Array.from({ length: HIT_MARKS }, () => uniform(new THREE.Vector4(0, 0, 0, 0))),
  };
  mat.userData.u = u;
  const L = attribute('aLiv', 'vec3'); const tuv = panelUV(tex.height, relief, true);
  const hMask = texture(tex.mask, tuv), hDec = texture(tex.decal, tuv);
  // 3B-2a (ADR 0030, stage 2): the forge masks of a vertex. Only forge parts carry data (`aTint.a` >= 1/255, see forge/bridge.ts), old parts read 0 in all three
  // and look as before; light parts (kind glow, `aMask.w` >= 0.5) are skipped. Vertex buffers of this material: position, normal, uv, aLiv + these two = 6 (limit 8).
  // The shared opponent material below does not read them: it already reads 6 (position normal uv color aFlap aFlapPhi), two more would fill all 8 with no room left.
  const fTint = attribute('aTint', 'vec4'), fMask = attribute('aMask', 'vec4');
  const forgeV = step(0.5 / 255, fTint.w).mul(step(fMask.w, 0.45));
  const fEdge = fMask.x.mul(forgeV), fCav = fMask.y.mul(forgeV), fHot = fMask.z.mul(forgeV);

  const c = L.x, a = L.y; const cd = min(c, oneMinus(c));
  const aaC = fwidth(cd).mul(1.5).add(1e-4), aaA = fwidth(a).mul(1.5).add(1e-4);
  const side0 = abs(cd.sub(0.25).add(a.sub(0.5).mul(0.12))), side1 = abs(cd.sub(0.25));
  const aaS0 = fwidth(side0).mul(1.5).add(1e-4), aaS1 = fwidth(side1).mul(1.5).add(1e-4);
  const band = (x: N, cc: number, w: N, aa: N) => oneMinus(smoothstep(float(w).sub(aa), float(w).add(aa), abs(x.sub(cc))));
  const lv = ((livery % 6) + 6) % 6;
  // 6 distinct anti-aliased motorsport / Outer-Rim hull patterns:
  // 0 Klassik · 1 Doppelstreifen · 2 Flammenzacken · 3 Rennringe · 4 V-Chevron · 5 Karo-Rallye
  const eng = lv === 0 ? max(band(cd, 0.0, 0.06, aaC), band(a, 0.8, 0.035, aaA))
    : lv === 1 ? max(max(band(cd, 0.055, 0.02, aaC), band(cd, 0.0, 0.014, aaC)), step(0.86, a))
    : lv === 2 ? (() => { const ez = float(0.12).add(abs(fract(a.mul(5)).sub(0.5)).mul(0.16)); return oneMinus(smoothstep(ez.sub(aaC), ez.add(aaC), cd)).mul(step(0.14, a)); })()
    : lv === 3 ? max(max(band(a, 0.25, 0.042, aaA), band(a, 0.7, 0.042, aaA)), band(side1, 0.0, 0.03, aaS1).mul(step(0.3, a)).mul(step(a, 0.65)))
    : lv === 4 ? (() => { const ch = fract(a.mul(3.5).sub(cd.mul(1.8))); return max(smoothstep(0.58, 0.62, ch).mul(ssInv(0.9, 0.86, ch)).mul(step(0.12, a)).mul(step(a, 0.9)), step(0.91, a)); })()
    : (() => { const gx = step(0.5, fract(cd.mul(8.0))), gy = step(0.5, fract(a.mul(9.0))), chk = abs(gx.sub(gy)).mul(step(0.56, a)).mul(step(a, 0.86)); return max(chk, band(cd, 0.0, 0.045, aaC)); })();
  const ck0 = max(band(side0, 0.0, a.mul(0.02).add(0.035), aaS0), step(0.9, a));
  const ck = lv === 4 ? max(ck0, band(fract(a.mul(3.0).sub(cd.mul(1.5))), 0.5, float(0.16), aaA))
    : lv === 5 ? max(ck0, max(band(cd, 0.035, 0.016, aaC), band(cd, 0.085, 0.01, aaC)))
    : lv >= 2 ? max(ck0, band(cd, 0.0, 0.05, aaC)) : ck0;
  const livM = clamp(select(L.z.lessThan(0.5), float(0), select(L.z.greaterThan(2.5), float(1), select(L.z.lessThan(1.5), eng, ck))), 0.0, 1.0);

  const wt = oneMinus(u.uWear);
  const brushNoise = hDec.a.sub(0.5).mul(2);
  const normalSample = texture(tex.normal, tuv), hDetail = normalSample.a;
  const scuffed = smoothstep(wt.sub(0.13), wt.add(0.034), hMask.b.add(brushNoise.mul(0.071)).add(fEdge.mul(0.32)));
  const deepChip = smoothstep(0.75, 0.976, hMask.b.add(hDetail.mul(0.27)).add(fEdge.mul(0.14))).mul(smoothstep(0.16, 0.58, hDetail.add(scuffed.mul(0.18))));
  const primer = mix(vec3(0.069, 0.061, 0.052), vec3(0.31, 0.278, 0.235), brushNoise.mul(0.35).add(0.5));
  let col = mix(materialColor, u.uPaint2, livM);
  col = mix(col, u.uPaint3, step(3.5, L.z)); // paint mode 4: the own colour of the add-on parts (2026-11-25)
  col = mix(col, vec3(0.021), hDec.r.mul(0.88).mul(oneMinus(scuffed.mul(0.34))));
  col = mix(col, vec3(0.78, 0.56, 0.07), hDec.g.mul(oneMinus(scuffed.mul(0.4))));
  col = mix(col, primer, scuffed.mul(0.86));
  col = mix(col, vec3(0.59, 0.605, 0.635), deepChip);
  const hGrime = clamp(hMask.a.mul(u.uGrime).add(fCav.mul(0.5).mul(u.uGrime)), 0.0, 1.0);
  col = col.mul(mix(vec3(1), vec3(0.42, 0.36, 0.3), hGrime));
  const oil = smoothstep(0.62, 0.94, hMask.a.mul(brushNoise.mul(0.21).add(0.93)));
  col = mix(col, vec3(0.072, 0.056, 0.043), oil.mul(0.62));
  const hScorch0 = clamp(u.uScorch.mul(ssInv(0.72, 0.0, a)).mul(hMask.a.mul(0.7).add(0.55)), 0.0, 0.95);
  // Session 20 – Treffermarken (no real dents): where a hit landed the paint is burnt in a sooty patch with a ragged edge, scraped to
  // bare metal in its middle, with a dark pit at the centre. Distances are taken in the mesh's own space, so a mark stays put.
  let hitSoot: N = float(0), hitBare: N = float(0), hitPit: N = float(0);
  for (const h of u.uHits) {
    const d = length(positionLocal.sub(h.xyz)), r = h.w.mul(0.5).add(0.45); // patch radius 0.45 – 0.95 m
    hitSoot = max(hitSoot, h.w.mul(oneMinus(smoothstep(r.mul(0.5), r, d))));
    hitBare = max(hitBare, h.w.mul(oneMinus(smoothstep(r.mul(0.14), r.mul(0.3), d))));
    hitPit = max(hitPit, h.w.mul(oneMinus(smoothstep(r.mul(0.02), r.mul(0.12), d))));
  }
  const hSoot = clamp(hitSoot.mul(hMask.a.mul(0.8).add(0.8)), 0.0, 1.0), hBare = clamp(hitBare.mul(hMask.b.mul(0.7).add(0.62)), 0.0, 1.0);
  const hScorch = clamp(max(hScorch0, hSoot.mul(0.96)), 0.0, 0.96);
  col = mix(col, vec3(0.02, 0.018, 0.016), hScorch);
  col = mix(col, vec3(0.62, 0.62, 0.66), hBare).mul(oneMinus(hitPit.mul(0.7)));
  // 3B-3 – Rennstaub and Ruß, they grow over the race (podWear.ts). At 0 both factors are exactly 0, so a pod as delivered looks as before.
  // Dust: a matte film that settles in the recesses first (mask a, forge cavity) and is gone where a hit scraped to bare metal. Soot: a black deposit
  // behind the nozzles (a small = rear), thickest in the recesses.
  // 3B-4b – belly first (podDust.ts `bellyDust`, same numbers `BELLY`): the dust of this fragment from the pod's dust and how far the face looks at the ground.
  // The world up in view space comes from the camera matrix, the face from the geometry normal (no new vertex buffer, no new varying); exactly `uDust` at 0 and 1.
  const upView = TSL.cameraViewMatrix.mul(vec4(0, 1, 0, 0)).xyz;
  const belly = oneMinus(smoothstep(BELLY.lo, BELLY.hi, dot(normalize(normalViewGeometry), upView)));
  const dustHere = clamp(u.uDust.add(u.uDust.mul(oneMinus(u.uDust)).mul(BELLY.gain).mul(belly.mul(2).sub(1))), 0.0, 1.0);
  const dustK = clamp(dustHere.mul(hMask.a.mul(0.6).add(0.4).add(fCav.mul(0.35))), 0.0, 0.92).mul(oneMinus(hBare));
  const sootK = clamp(u.uSoot.mul(ssInv(0.5, 0.0, a)).mul(hMask.a.mul(0.5).add(0.62)), 0.0, 0.94).mul(oneMinus(hBare));
  col = mix(col, u.uDustCol.mul(dot(col, vec3(0.3, 0.55, 0.15)).mul(0.5).add(0.62)), dustK.mul(0.72));
  col = mix(col, vec3(0.017, 0.015, 0.014), sootK.mul(0.9));
  const brushing = hDec.a.sub(0.5).mul(ssInv(32, 4, length(positionView)));
  const lip = smoothstep(0.46, 0.91, hMask.b.add(fEdge.mul(0.3))).mul(oneMinus(hGrime)).mul(oneMinus(hScorch));
  const burnish = mix(col, vec3(0.54, 0.52, 0.47), lip.mul(0.47));
  // Cold grey abrasion at forward edges and warm deposits around the nozzle.
  // Reuse filtered mask channels rather than layering another detail texture.
  const deposits = ssInv(0.42, 0.015, a).mul(hGrime).mul(oneMinus(hBare));
  const weathered = mix(burnish, burnish.mul(vec3(0.56,0.39,0.28)), deposits);
  const paint0 = weathered.mul(hMask.r.mul(0.84).add(0.16)).mul(brushing.mul(0.31).add(0.92));
  // Heat tints of forge parts (straw, bronze, violet, blue, burnt grey), the sequence of the demo shader; 0 on old parts
  const lumP = dot(paint0, vec3(0.3, 0.55, 0.15));
  let paint: N = mix(paint0, vec3(0.86, 0.68, 0.42).mul(lumP.mul(1.35)), smoothstep(0.08, 0.32, fHot));
  paint = mix(paint, vec3(0.6, 0.41, 0.36).mul(lumP.mul(1.2)), smoothstep(0.34, 0.52, fHot));
  paint = mix(paint, vec3(0.36, 0.41, 0.56).mul(lumP.mul(1.1)), smoothstep(0.54, 0.7, fHot));
  paint = mix(paint, vec3(0.52, 0.47, 0.43).mul(lumP.mul(1.3)), smoothstep(0.7, 0.92, fHot));
  mat.aoNode = hMask.r.mul(oneMinus(hGrime.mul(0.37))).mul(oneMinus(fCav.mul(0.35)));
  const enamelRough = materialRoughness.mul(hMask.g.mul(0.84).add(0.56));
  const gloss = clamp(mix(mix(mix(enamelRough, hMask.g.mul(0.28).add(0.3), scuffed), float(0.35), deepChip).add(hGrime.mul(0.31)).add(hScorch.mul(0.42)).add(dustK.mul(0.34)).add(sootK.mul(0.26)).add(brushing.mul(0.07)).add(oil.mul(-0.13)), float(0.34), hBare), 0.1, 1.0);
  const metal = mix(mix(mix(materialMetalness, float(0.24), scuffed), float(0.96), max(deepChip,lip)).mul(oneMinus(hScorch.mul(0.7))).mul(oneMinus(hGrime.mul(0.25))).mul(oneMinus(oil.mul(0.38))).mul(oneMinus(dustK.mul(0.55))).mul(oneMinus(sootK.mul(0.6))), float(0.95), hBare);
  const w = coated({ colour: paint, rough: gloss, metal, hollow: hGrime, noise: hMask.b });
  mat.colorNode = w.colour; mat.roughnessNode = w.rough; mat.metalnessNode = w.metal;
  mat.clearcoatNode = float(baseCoat).mul(oneMinus(scuffed)).mul(oneMinus(deepChip)).mul(oneMinus(hGrime.mul(0.64))).mul(oneMinus(hScorch)).mul(oneMinus(hBare)).mul(oneMinus(oil)).mul(oneMinus(dustK.mul(0.85))).mul(oneMinus(sootK));
  mat.clearcoatRoughnessNode = clamp(brushing.mul(0.2).add(mat.clearcoatRoughness).add(hGrime.mul(0.14)).add(scuffed.mul(0.19)), 0.085, 0.8);
  // A second copy of the panel atlas at 6.37x repeated every seam in the clear coat.
  // Leave the brushing in roughness and use the actual panel relief just once.
  const panelNormal = safeHullNormal(normalSample, tuv, 1.03);
  mat.normalNode = panelNormal;
  mat.clearcoatNormalNode = normalize(mix(normalViewGeometry, panelNormal, 0.46));
  // Session 17 – heat glow as the overheating indicator: it starts dull red at the nozzle (a = 0) and creeps forward along the engine as
  // the heat rises; the local temperature fades towards the front, so the colour runs yellow-white → orange → dark red and only reaches the
  // binder mount faintly at the limit.
  const hT = clamp(u.uHeat.mul(1.3).sub(a.mul(1.45)), 0.0, 1.3);
  // 3B-5a – the colour is the one table of glowing metal (`blackbodyNode`, podHeat.ts), the same that the nozzle will read; at hT 0 the brightness factor below is exactly 0.
  const hCol = blackbodyNode(hT);
  const hGlow = hCol.mul(smoothstep(0.0, 0.35, hT).mul(0.85).add(pow(hT, 3.0).mul(1.5))).mul(hMask.a.mul(0.35).add(0.65));
  mat.emissiveNode = u.uGlowCol.mul(hDec.b.mul(1.3)).add(hGlow);
  return mat;
}

/**
 * SINGLE shared PBR hull pipeline across ALL 10 AI opponent pods!
 * Primary & secondary livery paint are pre-evaluated into vertex `color` so 10 rivals compile & bind
 * ONE single WebGPU pipeline instead of 10 separate NodeMaterials (eliminates start-grid lag!).
 */
const oppHullCache = new Map<number, THREE.MeshStandardNodeMaterial>();
export function sharedOpponentHullMaterial(texSize: number, relief = true) {
  const key = relief ? texSize : -texSize;
  const hit = oppHullCache.get(key); if (hit) return hit;
  const tex = hullTextures(texSize);
  const mat = new THREE.MeshStandardNodeMaterial({ vertexColors: true });
  mat.metalness = 0.48; mat.roughness = 0.28; mat.envMapIntensity = 0.92;
  // One shared draw rotates each radial scoop and its normal around its exact tangential
  // hinge axis `T = (cos phi, -sin phi, 0)` while preserving `floatingStack` vertical morphs.
  mat.positionNode = TSL.Fn(() => {
    const hf = attribute('aFlap', 'vec4');     // hx, hy, hz, signedGain
    const fp = attribute('aFlapPhi', 'vec2');  // phi, restPosY
    const active = abs(hf.w).greaterThan(0.0001);
    const morphY = positionLocal.y.sub(fp.y);
    const hy = hf.y.add(morphY);
    const p = vec3(positionLocal.x.sub(hf.x), fp.y.sub(hf.y), positionLocal.z.sub(hf.z));
    const theta = hf.w.mul(userDataN('flapAngle', 'float'));
    const cp = cos(fp.x), sp = sin(fp.x), ca = cos(theta), sa = sin(theta);
    const rot = (v: N) => {
      const lx = v.x.mul(cp).sub(v.y.mul(sp));
      const ly = v.x.mul(sp).add(v.y.mul(cp));
      const ny = ly.mul(ca).sub(v.z.mul(sa));
      const nz = ly.mul(sa).add(v.z.mul(ca));
      return vec3(lx.mul(cp).add(ny.mul(sp)), lx.negate().mul(sp).add(ny.mul(cp)), nz);
    };
    const rPos = rot(p).add(vec3(hf.x, hy, hf.z));
    TSL.normalLocal.assign(select(active, rot(TSL.normalLocal), TSL.normalLocal));
    return select(active, rPos, positionLocal);
  })();
  const tuv = panelUV(tex.height, relief, false);
  const hMask = texture(tex.mask, tuv), hDec = texture(tex.decal, tuv);
  const normalSample = texture(tex.normal, tuv), hDetail = normalSample.a, hWear = smoothstep(0.64, 0.79, hMask.b);
  const hDeep = smoothstep(0.76, 0.97, hMask.b.add(hDetail.mul(0.3)));
  const hGrime = clamp(hMask.a.mul(0.76), 0.0, 1.0);
  let col: N = vertexColor();
  col = mix(col, vec3(0.025), hDec.r.mul(0.88));
  col = mix(col, vec3(0.78, 0.56, 0.07), hDec.g);
  col = mix(col, vec3(0.15, 0.128, 0.105), hWear);
  col = mix(col, vec3(0.57, 0.58, 0.6), hDeep);
  col = col.mul(mix(vec3(1), vec3(0.44, 0.38, 0.32), hGrime));
  // Session 20 – damage on Gegner pods: soot per MESH (userData.scorch: 0 intact … 1 burnt, set from that engine side's health).
  // One pipeline for all Gegner as before – the value travels with the object. EVERY mesh that uses this material must define it.
  const hScorch = clamp(userDataN('scorch', 'float').mul(hMask.a.mul(0.7).add(0.55)), 0.0, 0.92);
  col = mix(col, vec3(0.02, 0.018, 0.016), hScorch);
  // 3B-3c – the Rennstaub of the field (`podFleetWear`): the film of `hullMaterial` with the panel atlas' dirt mask (no hit marks, no forge cavity here). At 0 the
  // factor is exactly 0, so a field as delivered looks as before. No new texture, no new vertex buffer.
  // 3B-4b-3 – belly first, as on the hero: `bellyDustNode` of the field's dust (exactly `uDust` at 0 and at 1), then the dirt mask of the atlas as before. The face comes from
  // `normalViewGeometry` (the normal this material already reads for its hull normal): no new vertex buffer, no new varying.
  const dustK = clamp(bellyDustNode(podFleetWear.uDust).mul(hMask.a.mul(0.6).add(0.4)), 0.0, 0.92);
  col = mix(col, podFleetWear.uDustCol.mul(dot(col, vec3(0.3, 0.55, 0.15)).mul(0.5).add(0.62)), dustK.mul(0.72));
  const paint = col.mul(hMask.r.mul(0.96).add(0.04));
  const gloss = clamp(mix(mix(hMask.g.mul(0.18).add(0.22), hMask.g.mul(0.26).add(0.28), hWear), float(0.34), hDeep).add(hGrime.mul(0.32)).add(hScorch.mul(0.42)).add(dustK.mul(0.34)), 0.14, 1.0);
  const metal = mix(mix(float(0.48), float(0.16), hWear), float(0.94), hDeep).mul(oneMinus(hGrime.mul(0.28))).mul(oneMinus(hScorch.mul(0.7))).mul(oneMinus(dustK.mul(0.55)));
  const w = coated({ colour: paint, rough: gloss, metal, hollow: hGrime, noise: hMask.b });
  mat.colorNode = w.colour; mat.roughnessNode = w.rough; mat.metalnessNode = w.metal;
  mat.aoNode = hMask.r;
  mat.normalNode = safeHullNormal(normalSample, tuv, 0.84);
  mat.emissiveNode = vec3(1.0, 0.68, 0.28).mul(hDec.b.mul(0.9));
  mat.userData.shared = true;
  oppHullCache.set(key, mat);
  return mat;
}

/**
 * 3B-3c: the hull of the far and mid stage of every rival (was a plain `MeshStandardMaterial({ vertexColors: true, metalness: 0.48, roughness: 0.34 })`), with the
 * Rennstaub of the field. The colour node reads the vertex colour itself, ONCE (`vertexColors` stays off, or the node material would multiply it a second time): that is
 * exactly what the plain material did, so at 0 the picture is the old one. There is no panel atlas in these stages, so the dust is the mean of the near stage's
 * (`0.6 * 0.5 + 0.4`), flat over the hull, with the same colour, roughness and metal terms.
 */
let oppFarHullMat: THREE.MeshStandardNodeMaterial | null = null;
export function sharedOpponentFarHullMaterial() {
  if (oppFarHullMat) return oppFarHullMat;
  const mat = new THREE.MeshStandardNodeMaterial({ metalness: 0.48, roughness: 0.60 }); // 3B-6d: roughness 0.34 -> 0.60 (measured: the glossy far stage read brighter than the near paint)
  const vc = vertexColor().rgb.mul(FAR_ALBEDO); // 3B-6d: the far and mid stage as dark as the near stage on average (3B-6b: they read 48 % / 52 % brighter)
  // 3B-4b-3 – the same belly term as the near stage (the far and mid geometry carry a `normal`, which a standard material reads anyway): near, mid and far stay one colour.
  const dustK = clamp(bellyDustNode(podFleetWear.uDust).mul(0.7), 0.0, 0.92);
  mat.colorNode = mix(vc, podFleetWear.uDustCol.mul(dot(vc, vec3(0.3, 0.55, 0.15)).mul(0.5).add(0.62)), dustK.mul(0.72));
  mat.roughnessNode = materialRoughness.add(dustK.mul(0.34));
  mat.metalnessNode = materialMetalness.mul(oneMinus(dustK.mul(0.55)));
  mat.userData.shared = true;
  return oppFarHullMat = mat;
}

/** SINGLE shared exhaust-plume pipeline for ALL AI opponent pods (glow colour baked in vertexColor). */
let oppFlameCache: THREE.MeshBasicNodeMaterial | null = null;
let distantGlow: THREE.MeshBasicNodeMaterial | undefined;
/** The far mesh also contains the coupling. Only its tagged exhaust cones
 * taper, pulse and turn off individually. UV.y increases towards the tip. */
export function distantExhaust() {
  if (distantGlow) return distantGlow;
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false });
  const tag = attribute('aLiv','vec3'), id = tag.x, jet = step(0.5,id), t = uv().y;
  const pressure = userDataN('power','float');
  // At shallow viewing angles a 30 cm outlet can fall between pixel centres.
  // Use the current render viewport (also correct for split views and SSR).
  const depth = modelViewMatrix.mul(vec4(positionLocal, 1)).z.negate();
  const pixel = depth.mul(2).div(max(1, viewportSize.y.mul(cameraProjectionMatrix.element(1).y)));
  const radius = length(tag.yz);
  const extra = clamp(pixel.mul(1.32).sub(radius), 0, 1.08);
  m.positionNode = positionLocal.add(vec3(tag.yz.mul(extra.div(max(radius, 0.01))), 0));

  // The point of a cone lies over the centre of the nozzle when seen from
  // behind. Show a hot core there while retaining the side-on tail fade.
  const axis = normalize(modelViewMatrix.mul(vec4(0,0,-1,0)).xyz);
  const rear = smoothstep(0.78, 0.99, dot(axis, positionViewDirection));
  const core = smoothstep(0.01, 0.54, t);
  const density = mix(oneMinus(smoothstep(0.11,1,t)), core.mul(0.57).add(0.43), rear);
  const live = oneMinus(userDataN('lost','float').div(pow(2, max(0,id.sub(1)))).floor().mod(2));
  const flicker = sin(t.mul(15).sub(podSharedTime.mul(20)).add(id)).mul(0.11).add(0.89);
  const white = mix(oneMinus(t).mul(0.7), core.mul(0.74), rear);
  m.colorNode = mix(vertexColor(), vec3(1.25,1.17,1), jet.mul(white)).mul(pressure.mul(0.43).add(1));
  m.opacityNode = mix(float(1),live.mul(flicker).mul(density).mul(pressure).clamp(),jet);
  m.forceSinglePass = true; m.userData.shared = true;
  return distantGlow = m;
}
/**
 * Supersonic exhaust plume shader with pinch-responsive Mach shock diamonds.
 * `pinch` (0 wide soft idle .. 1 razor-tight contracted boost): tightens shock-diamond frequency,
 * sharpens contrast, and intensifies the focused white-hot throat without blowing out bloom.
 */
function jetLight(t: N, angle: N, clock: N, core: boolean, pinch: N, phase: N) {
  const eye = abs(dot(normalViewGeometry, positionViewDirection)).clamp();
  const column = eye.mul(mix(0.56, 0.72, pinch)).add(core ? 0.44 : 0.28);
  const gas = sin(angle.mul(3.0).add(t.mul(14.0)).sub(phase.x))
    .add(cos(angle.mul(7.0).sub(t.mul(30.0)).add(phase.x.mul(1.45))).mul(0.42));
  const freq = mix(float(12.5), float(26.5), pinch);
  const cell = t.mul(freq).add(t.mul(t).mul(mix(5.0, 12.0, pinch))).sub(phase.y).add(gas.mul(mix(0.55, 0.24, pinch)));
  const diamondSharp = mix(float(3.2), float(7.5), pinch);
  const diamondAmp = mix(float(0.20), float(0.68), pinch);
  const shock = pow(max(sin(cell), float(0.0)), diamondSharp).mul(diamondAmp).add(mix(0.76, 0.56, pinch));
  const thread = sin(angle.mul(11.0).add(t.mul(8.0)).sub(clock.mul(12.0)).add(gas.mul(1.8))).mul(0.09).add(0.91);
  const expansion = t.add(gas.mul(mix(0.055, 0.022, pinch)).mul(t));
  const fadeIn = smoothstep(0.0, 0.035, t);
  const envelope = fadeIn.mul(oneMinus(smoothstep(0.08, 0.99, expansion))).mul(oneMinus(t.mul(mix(0.58, 0.36, pinch))));
  const alpha = envelope.mul(column).mul(thread).mul(shock).mul(core ? 1.48 : 1.15);
  const white = oneMinus(smoothstep(0.02, mix(0.48, 0.78, pinch), t)).mul(shock).mul(mix(0.72, 1.05, pinch));
  const diamond = pow(max(sin(cell), float(0.0)), diamondSharp.add(2.0)).mul(pinch).mul(oneMinus(t));
  return { alpha, shock, white: clamp(white.add(diamond.mul(core ? 0.85 : 0.42)), 0.0, 1.0) };
}

export function sharedOpponentFlameMaterial() {
  if (oppFlameCache) return oppFlameCache;
  const mat = new THREE.MeshBasicNodeMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const L = attribute('aLiv', 'vec3'); const t = oneMinus(L.y); const ang = L.x.mul(Math.PI * 2);
  const pinch = userDataN('pinch', 'float');
  const jet = jetLight(t, ang, podSharedTime, false, pinch, userDataN('jetPhase', 'vec2'));
  const local = attribute('aJet', 'vec3');
  const aim = userDataN('aim', 'vec3'), reach = userDataN('reach', 'float');
  const radial = local.xy.mul(mix(1.1, 0.59, pinch));
  mat.positionNode = positionLocal.sub(local).add(vec3(radial, 0)).sub(aim.mul(local.z).mul(reach));
  mat.colorNode = mix(vertexColor().rgb.mul(1.22), vec3(1.42, 1.32, 1.22), jet.white.mul(0.68));
  mat.opacityNode = clamp(jet.alpha.mul(userDataN('power', 'float')), 0, 0.94);
  mat.forceSinglePass = true;
  mat.userData.shared = true;
  oppFlameCache = mat;
  return mat;
}

/** SINGLE shared GPU-animated energy-binder pipeline for ALL AI opponent pods. */
let oppBinderCache: THREE.MeshBasicNodeMaterial | null = null;
/** Sharp triangle fold in [-1, 1] for crisp jagged lightning strands (no rubbery sine noodles). */
const triWave = (x: N) => abs(fract(x).mul(2.0).sub(1.0)).mul(2.0).sub(1.0);
const hash1 = (x: N) => fract(sin(x.mul(127.1)).mul(43758.5453));

/** Crisp 3-arc hairline forked micro-sparks rendered inside the 3D binder's slender `kind = 5` ribbons. */
function forkLook(f: N, y: N, t: N, plane: N, boost: N, instab: N): N {
  const c = y.mul(2.0).sub(1.0);
  const cf = clamp(f, 0.001, 0.999);
  const env = pow(max(sin(cf.mul(Math.PI)), float(0.0)), 0.72);
  const seed = plane.mul(19.37);
  const spread = float(0.92).add(instab.mul(0.65)).add(boost.mul(0.14));
  let arcs: N = float(0.0);
  const specs: [number, number, number, number, number, number][] = [
    [3.7, 25, 11.3, 49, 0.52, 0.34],
    [5.3, 33, 15.7, -64, 0.72, 0.44],
    [2.9, 21, 19.1, 79, 0.88, 0.58],
  ];
  specs.forEach(([f1, rate, f2, s2, amp, gate], k) => {
    const qt = floorN(t.mul(rate)).add(k * 13.7).add(seed);
    const ph = hash1(qt).mul(6.283);
    const zig = triWave(f.mul(f1).add(ph)).mul(0.62)
      .add(triWave(f.mul(f2).sub(t.mul(s2 * 0.14)).add(ph.mul(1.7))).mul(0.38));
    const offset = zig.mul(amp).mul(spread).mul(env);
    const on = step(clamp(float(gate).sub(boost.mul(0.14)).sub(instab.mul(0.16)), 0.10, 0.80), hash1(qt.mul(1.41).add(k * 5.3)));
    const dist = clamp(oneMinus(abs(c.sub(offset))), 0.0, 1.0);
    arcs = arcs.add(pow(dist, 68.0).mul(on).mul(k === 0 ? 0.90 : 0.72));
  });
  return arcs.mul(smoothstep(0.0, 0.05, f)).mul(ssInv(1.0, 0.95, f));
}

/**
 * Shared true 3D volumetric energy-binder node builder (hero & rivals).
 * Animates all 6 packed geometry kinds from `buildBinder3D` in one draw call:
 * 0 core tube · 1 ionization sheath · 2 helical lightning tubes · 3 sliding surge rings · 4 coupler coronae · 5 fork ribbons.
 */
function buildBinderNodes(baseCol: N, t: N, power: N, boost: N, instab: N, shift: N, field: N, bankL: N, bankR: N) {
  const vUv = uv();
  const f = vUv.x;
  const v = vUv.y;
  const plane = attribute('aPlane', 'float');
  const bind = attribute('aBind', 'vec4');        // kind, strand, localAng, radius
  const ctr = attribute('aBindCenter', 'vec4');   // cx, cy, cz, restPosY
  const spn = attribute('aBindSpan', 'vec4');     // sx, sy, sz, extra (axOff on rings, phi on corona)
  const kind = bind.x, strand = bind.y, ang = bind.z, rad = bind.w;
  const isCore = kind.lessThan(0.5);
  const isSheath = kind.greaterThan(0.5).and(kind.lessThan(1.5));
  const isHelix = kind.greaterThan(1.5).and(kind.lessThan(2.5));
  const isRing = kind.greaterThan(2.5).and(kind.lessThan(3.5));
  const isCorona = kind.greaterThan(3.5).and(kind.lessThan(4.5));

  // Shared sliding ring position along [0..1] (races from outer/high-thrust engine to inner engine when steering!).
  const absShift = abs(shift);
  const travel = select(strand.lessThan(0.5), field.x, select(strand.lessThan(1.5), field.y, field.z));
  const fRing = fract(plane.add(travel));
  const pulse = field.x.mul(6 * Math.PI);

  // Quantized electrical snap jitter shared between vertex displacement and fragment flicker.
  const qtCore = floorN(t.mul(32.0)).mul(0.73);
  const cf = clamp(f, 0.001, 0.999);
  const env = pow(max(sin(cf.mul(Math.PI)), float(0.0)), 0.68);
  const qtHel = floorN(t.mul(float(25.0).add(strand.mul(5.0)))).add(strand.mul(13.7));
  const helSeed = hash1(qtHel).mul(6.283);

  const posNode = TSL.Fn(() => {
    const morphY = positionLocal.y.sub(ctr.w);
    // Stacked engines move in bank-local Y before the assembly is rotated.
    const restA = ctr.xyz.sub(spn.xyz.mul(f)).add(vec3(0.0, morphY, 0.0));
    const restB = restA.add(spn.xyz);
    const pA = bankL.mul(vec4(restA, 1.0)).xyz;
    const pB = bankR.mul(vec4(restB, 1.0)).xyz;
    const spanVec = pB.sub(pA);
    const spanLen = max(length(spanVec), float(0.05));
    const T = spanVec.div(spanLen);
    const U = normalize(cross(vec3(0.0, 0.0, 1.0), T));
    const V = cross(T, U);

    const fEff = select(isRing, fRing, f);
    const envEff = pow(max(sin(clamp(fEff, 0.001, 0.999).mul(Math.PI)), float(0.0)), 0.68);
    const mid = mix(pA, pB, fEff);

    // Gentle magnetic bow + quantized 3D centerline snap jitter.
    const jitAmp = float(1.0).sub(boost.mul(0.28)).add(instab.mul(1.15));
    const jU = triWave(fEff.mul(3.8).add(qtCore)).mul(0.095)
      .add(sin(t.mul(56.0).sub(fEff.mul(22.0))).mul(0.025))
      .mul(jitAmp).mul(envEff);
    const jV = triWave(fEff.mul(4.5).sub(qtCore.mul(1.17))).mul(0.075)
      .mul(jitAmp).sub(shift.mul(0.11))
      .mul(envEff);
    const beamC = mid.add(U.mul(jU)).add(V.mul(jV));

    // Traveling radial compression swell on core & sheath (travels in the same direction as the sliding surge rings).
    const surgeWave = pow(max(sin(f.mul(18.0).sub(pulse)), float(0.0)), 4.0);
    const ca = cos(ang), sa = sin(ang);
    const radDir = U.mul(ca).add(V.mul(sa));

    // Kind 0: 3D core plasma tube.
    const rCore = rad.mul(float(1.0).sub(boost.mul(0.22)).add(surgeWave.mul(0.28))).mul(float(0.65).add(env.mul(0.45)));
    const pCore = beamC.add(radDir.mul(rCore));

    // Kind 1: 3D outer ionization containment sheath (spindle tapering at couplers).
    const rSheath = rad.mul(float(0.42).add(env.mul(0.72))).mul(float(1.0).sub(boost.mul(0.24))).mul(float(1.0).add(surgeWave.mul(0.14)));
    const pSheath = beamC.add(radDir.mul(rSheath));

    // Kind 2: 3D helical orbiting lightning tubes (distinct twist, spin direction, quantized kink).
    const twist = select(strand.lessThan(0.5), float(2.4), select(strand.lessThan(1.5), float(-3.4), float(4.3)));
    const spin = select(strand.lessThan(0.5), float(10.5), select(strand.lessThan(1.5), float(-13.8), float(17.2)));
    const orbBase = float(0.165).add(strand.mul(0.062)).mul(float(1.0).sub(boost.mul(0.18)).add(instab.mul(0.62)));
    const orbTheta = f.mul(twist).mul(6.28318).add(field.w.mul(spin)).add(strand.mul(2.094));
    const kink = triWave(f.mul(float(3.6).add(strand.mul(1.3))).add(helSeed)).mul(0.095).mul(float(1.0).add(instab.mul(0.95)));
    const orbR = orbBase.add(kink).mul(env);
    const orbC = beamC.add(U.mul(cos(orbTheta)).add(V.mul(sin(orbTheta))).mul(orbR));
    const rHel = rad.mul(float(0.28).add(env.mul(0.85))).mul(float(0.85).add(boost.mul(0.35)));
    const pHel = orbC.add(radDir.mul(rHel));

    // Kind 3: 3D sliding magnetic surge collar ring.
    const rRing = rad.mul(float(0.48).add(envEff.mul(0.72))).mul(float(1.0).sub(boost.mul(0.16))).mul(select(abs(spn.w).lessThan(0.005), float(1.0), float(0.76)));
    const axRing = spn.w.mul(float(1.0).add(boost.mul(0.42)));
    const pRing = beamC.add(T.mul(axRing)).add(radDir.mul(rRing));

    // Kind 4: 3D layered coupler corona spheres pinned strictly at pA (f=0) and pB (f=1).
    const cSpin = ang.add(t.mul(select(strand.lessThan(0.5), float(7.5), float(-5.2))));
    const cPhi = spn.w;
    const sp = sin(cPhi), cp = cos(cPhi);
    const cDir = normalize(T.mul(cp.mul(1.22)).add(U.mul(sp.mul(cos(cSpin)))).add(V.mul(sp.mul(sin(cSpin)))));
    const sideGain = mix(float(1.0).sub(shift.mul(0.34)), float(1.0).add(shift.mul(0.34)), f);
    const cPulse = float(1.0).add(sin(t.mul(39.0).add(f.mul(3.1))).mul(0.16)).add(cos(t.mul(67.0)).mul(0.10)).add(boost.mul(0.28));
    const pCorona = mid.add(cDir.mul(rad.mul(sideGain).mul(cPulse)));

    // Kind 5: slender crossed hairline fork-spark ribbons inside the 3D bundle.
    const ribAxis = select(strand.lessThan(0.5), U, V);
    const pRibbon = beamC.add(ribAxis.mul(ang.mul(rad)));

    const outPos = select(isCore, pCore,
      select(isSheath, pSheath,
        select(isHelix, pHel,
          select(isRing, pRing,
            select(isCorona, pCorona, pRibbon)))));
    const outNrm = select(isCorona, cDir, select(isCore.or(isSheath).or(isHelix).or(isRing), radDir, select(strand.lessThan(0.5), V, U)));
    TSL.normalLocal.assign(outNrm);
    return outPos;
  })();

  // Fragment Fresnel + calibrated HDR intensity (below bloom washout threshold 2.1).
  const ndv = abs(dot(normalize(normalViewGeometry), normalize(positionViewDirection))).clamp();
  const ends = smoothstep(0.0, 0.03, f).mul(ssInv(1.0, 0.97, f));
  const sputter = mix(float(1.0), float(0.42).add(step(0.22, hash1(floorN(t.mul(23.0)).add(plane.mul(3.7)))).mul(0.58)), instab);

  // Core tube: blazing white-hot plasma rod with synchronized surge pulse (counter-propagating when straight).
  const pMain = pow(max(sin(f.mul(20.0).sub(pulse)), float(0.0)), 6.0);
  const pEcho = pow(max(sin(f.mul(15.0).sub(field.y.mul(4 * Math.PI))), float(0.0)), 8.0).mul(oneMinus(absShift));
  const corePulse = float(0.82).add(pMain.mul(0.44)).add(pEcho.mul(0.24));
  const aCore = pow(max(ndv, float(0.0)), 1.15).mul(corePulse).mul(0.95).mul(ends);
  const wCore = clamp(float(0.68).add(pow(max(ndv, float(0.0)), 2.2).mul(0.32)), 0.0, 1.0);

  // Sheath: translucent spiraling magnetic containment cylinder.
  const spiral = sin(v.mul(18.849).add(f.mul(20.0)).sub(t.mul(16.0))).mul(0.35).add(0.65);
  const aSheath = pow(max(ndv, float(0.0)), 1.85).mul(spiral).mul(mix(0.20, 0.28, boost)).mul(env);

  // Helical lightning tubes: rapid flickering bright arcs.
  const helGate = clamp(float(0.20).sub(boost.mul(0.10)).sub(instab.mul(0.12)), 0.05, 0.55);
  const helOn = step(helGate, hash1(qtHel.mul(1.73).add(strand.mul(4.1))));
  const aHelix = pow(max(ndv, float(0.0)), 1.05).mul(helOn).mul(0.92).mul(ends);

  // Sliding surge rings: bright traveling torus energy collar.
  const envRing = sin(clamp(fRing, 0.01, 0.99).mul(Math.PI));
  const ringProfile = pow(max(sin(clamp(v, 0.0, 1.0).mul(Math.PI)), float(0.0)), 1.65);
  const aRing = ringProfile.mul(envRing).mul(float(0.58).add(boost.mul(0.36)).add(absShift.mul(0.28)));

  // Coupler coronae: soft glowing 3D orb shells at both ends, brighter on high-thrust side.
  const isOuterCorona = strand.greaterThan(0.5);
  const sideGlow = mix(float(1.0).sub(shift.mul(0.32)), float(1.0).add(shift.mul(0.32)), f);
  const cFlick = float(0.84).add(step(0.3, hash1(qtCore.add(f.mul(9.1)))).mul(0.28));
  const aCorona = pow(max(ndv, float(0.0)), select(isOuterCorona, float(2.8), float(1.3))).mul(select(isOuterCorona, float(0.42), float(0.96))).mul(sideGlow).mul(cFlick);
  const wCorona = select(isOuterCorona, float(0.05), float(0.46));

  // Fork ribbons: crisp hairline secondary micro-sparks.
  const aRibbon = forkLook(f, v, t, plane, boost, instab).mul(0.92);

  const alphaRaw = select(isCore, aCore,
    select(isSheath, aSheath,
      select(isHelix, aHelix,
        select(isRing, aRing,
          select(isCorona, aCorona, aRibbon)))));
  const whiteAmt = select(isCore, wCore,
    select(isSheath, float(0.04),
      select(isHelix, float(0.22),
        select(isRing, float(0.34),
          select(isCorona, wCorona, float(0.39))))));

  const gain = mix(float(1.29), float(1.64), boost);
  const colNode = mix(baseCol.mul(1.16), vec3(1.18, 1.22, 1.30), whiteAmt).mul(gain);
  const alphaNode = clamp(alphaRaw.mul(power).mul(sputter), 0.0, 0.98);
  return { posNode, colNode, alphaNode };
}

export function sharedOpponentBinderMaterial() {
  if (oppBinderCache) return oppBinderCache;
  const mat = new THREE.MeshBasicNodeMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const { posNode, colNode, alphaNode } = buildBinderNodes(vertexColor(), podSharedTime, float(0.92),
    userDataN('boost', 'float'), userDataN('instability', 'float'), userDataN('shift', 'float'),
    userDataN('field', 'vec4'), userDataN('bankL', 'mat4'), userDataN('bankR', 'mat4'));
  mat.positionNode = posNode;
  mat.colorNode = colNode;
  mat.opacityNode = alphaNode;
  mat.forceSinglePass = true;
  mat.userData.shared = true;
  oppBinderCache = mat;
  return mat;
}

/* ---------------------------------- shared (colour independent) ---------------------------------- */
type MaterialSet = Partial<Record<MatKey | 'castAlloy' | 'trimAlloy', THREE.Material>>;
const sharedCache = new Map<number, MaterialSet>();
const suitCache = new Map<string, THREE.MeshStandardMaterial>();

type Finish = [color: string, metalness: number, roughness: number, scale: number];
const chrome: Finish = ['#d3d9e0', 0.99, 0.26, 0.16];
const steel: Finish = ['#8b929b', 0.95, 0.52, 0.36];
const dark: Finish = ['#23272e', 0.82, 0.8, 0.5];
const copper: Finish = ['#c47c49', 0.97, 0.46, 0.27];

/** 3B-3b: the race condition of the hero's own six alloys (`userData.wearU` of each): the same three values `HullU` reads; 3B-4 sets the colour from `COAT` */
export interface AlloyU { uDust: { value: number }; uSoot: { value: number }; uDustCol: { value: THREE.Color } }
/** the six alloys a per-pod set replaces (podModel disposes them with the pod) */
export const ALLOY_KEYS = ['chrome', 'steel', 'dark', 'copper', 'castAlloy', 'trimAlloy'] as const;

/**
 * `perPod` (3B-3b, the player's pod): the six alloys are new instances with their own `wearU` (Rennstaub, Ruß), everything else stays the shared instance.
 * Never cached, the caller owns and disposes them. Without `perPod` nothing changes: one set for all pods, no dust or soot term in its shaders.
 */
export function sharedPodMaterials(texSize: number, perPod = false): MaterialSet {
  const hit = perPod ? undefined : sharedCache.get(texSize); if (hit) return hit;
  const t = millFinish(); const it = interiorTextures();
  const wearU = perPod ? { uDust: uniform(0), uSoot: uniform(0), uDustCol: uniform(new THREE.Color('#8a7d68')) } : podFleetWear;
  const alloy = ([color, metalness, roughness, scale]: Finish, second?: Finish) => {
    const mat = new THREE.MeshStandardNodeMaterial({ color, metalness, roughness, envMapIntensity: 1.08 });
    const other = second && attribute('aFinish', 'float').greaterThan(0.5);
    const tint = second ? select(other, TSL.color(second[0]), materialColor.rgb) : materialColor.rgb;
    const metal = second ? select(other, float(second[1]), materialMetalness) : materialMetalness;
    const rough = second ? select(other, float(second[2]), materialRoughness) : materialRoughness;
    const bump = second ? select(other, float(second[3]), float(scale)) : scale;
    // One packed sample for all four properties. Oxidation clouds dull the
    // recesses without turning the entire cylinder into a uniform grey tube.
    const f = texture(t.finish, uv());
    // 3B-2b (ADR 0030, stage 2): the forge masks of a vertex, with the gate of `hullMaterial` (`aTint.a` >= 1/255 and no light kind). Old parts read 0 in every
    // mask, so each term below is multiplied by 0 and they look as before; only forge parts wear at the edge, darken in the cavity, anneal in the heat and pull
    // their own base roughness in. Vertex buffers of an alloy: position, normal, uv + aTint, aMask (+ aFinish on castAlloy / trimAlloy) = 5 or 6 (limit 8).
    const fTint = attribute('aTint', 'vec4'), fMask = attribute('aMask', 'vec4');
    const forgeV = step(0.5 / 255, fTint.w).mul(step(fMask.w, 0.45));
    const fEdge = fMask.x.mul(forgeV), fCav = fMask.y.mul(forgeV), fHot = fMask.z.mul(forgeV);
    const eW = smoothstep(0.12, 0.85, fEdge), cavG = clamp(fCav.mul(0.62), 0.0, 0.7);
    let col: N = tint.mul(mix(vec3(0.46,0.39,0.35), vec3(1.07,1.08,1.09), f.a));
    // worn edge: bare, lighter metal (a bright metal gains less than a dark cast); cavity: oily dirt
    col = col.mul(float(1).add(eW.mul(max(float(0.75).sub(dot(col, vec3(0.3, 0.55, 0.15)).mul(0.55)), 0.15)))).add(vec3(0.045).mul(eW));
    col = col.mul(mix(vec3(1), vec3(0.42, 0.36, 0.3), cavG));
    // heat tints (straw, bronze, violet, blue, burnt grey), the sequence of the hull and of the demo shader; the luminance floor keeps them visible on dark cast
    const lumH = dot(col, vec3(0.3, 0.55, 0.15)).mul(0.8).add(0.1);
    col = mix(col, vec3(0.86, 0.68, 0.42).mul(lumH.mul(1.35)), smoothstep(0.08, 0.32, fHot));
    col = mix(col, vec3(0.6, 0.41, 0.36).mul(lumH.mul(1.2)), smoothstep(0.34, 0.52, fHot));
    col = mix(col, vec3(0.36, 0.41, 0.56).mul(lumH.mul(1.1)), smoothstep(0.54, 0.7, fHot));
    col = mix(col, vec3(0.52, 0.47, 0.43).mul(lumH.mul(1.3)), smoothstep(0.7, 0.92, fHot));
    mat.colorNode = col;
    mat.aoNode = f.r.mul(oneMinus(fCav.mul(0.45)));
    mat.metalnessNode = metal.mul(f.b).mul(oneMinus(cavG.mul(0.35)));
    // roughness: the old formula stays the path of old parts (clamp 0.13); a forge part takes 55 % of its own base roughness (chrome 0.08, steel 0.28, iron 0.55),
    // keeps the finish texture on top, polishes at the edge and dulls in the cavity (the lower clamp lets chrome stay glossy)
    const roughOld = rough.mul(f.g).add(oneMinus(f.a).mul(0.097));
    const roughForge = clamp(fTint.w.add(f.g.sub(0.5).mul(0.3)).add(oneMinus(f.a).mul(0.097)), 0.07, 0.97);
    const roughNew = mix(mix(roughOld, roughForge, 0.55).sub(eW.mul(0.1)), float(0.93), cavG.mul(0.6));
    mat.roughnessNode = mix(roughOld.clamp(0.13, 0.97), roughNew.clamp(0.08, 0.97), forgeV);
    mat.normalNode = safeHullNormal(texture(t.normal, uv()), uv(), bump);
    // 3B-3b – Rennstaub and Ruß on the alloys (podWear.ts), the one place that reads `wearU`: the hero's own set reads its own uniforms, the shared set of all rivals
    // reads `podFleetWear` (3B-3c, dust only: its soot stays 0).
    // The terms are those of `hullMaterial`, with what an alloy has instead of the hull's panel atlas: the oxidation cloud (1 - f.a) for the dust, the forge
    // cavity (`fCav`) for dust and soot (an alloy has no position along the engine, so soot sits in recesses, not "behind the nozzle"); a worn edge is wiped.
    // At 0 every factor is exactly 0 or 1, so a pod as delivered looks as before.
    {
      const wipe = oneMinus(eW.mul(0.8));
      // 3B-4b-2 / 3B-4b-3 – belly first, on the hero's own set (3B-4b-2) and now on the shared set of the rivals too (3B-4b-3, `wearU` is `podFleetWear` there): the dust
      // at this fragment is `bellyDustNode(uDust)`, exactly `uDust` at 0 and 1, so a field or a hero as delivered, and one covered all over, stay the old picture.
      const dustU = bellyDustNode(wearU.uDust);
      const dustK = clamp(dustU.mul(oneMinus(f.a).mul(0.45).add(0.4).add(fCav.mul(0.35))), 0.0, 0.92).mul(wipe);
      const sootK = clamp(wearU.uSoot.mul(fCav.mul(0.85).add(0.3)), 0.0, 0.9).mul(wipe);
      const dusty = mix(col, wearU.uDustCol.mul(dot(col, vec3(0.3, 0.55, 0.15)).mul(0.5).add(0.62)), dustK.mul(0.72));
      mat.colorNode = mix(dusty, vec3(0.017, 0.015, 0.014), sootK.mul(0.9));
      mat.roughnessNode = min((mat.roughnessNode as N).add(dustK.mul(0.34)).add(sootK.mul(0.26)), float(0.97));
      mat.metalnessNode = (mat.metalnessNode as N).mul(oneMinus(dustK.mul(0.55))).mul(oneMinus(sootK.mul(0.6)));
    }
    return mat;
  };
  if (perPod) {
    const mine: MaterialSet = { chrome: alloy(chrome), steel: alloy(steel), dark: alloy(dark), copper: alloy(copper), castAlloy: alloy(steel, dark), trimAlloy: alloy(copper, chrome) };
    for (const mat of Object.values(mine)) mat!.userData.wearU = wearU;
    return { ...sharedPodMaterials(texSize), ...mine } as MaterialSet;
  }
  const braid = braidNormal().clone(); braid.repeat.set(26, 6); braid.needsUpdate = true;
  const carbon = carbonTexture().clone(); carbon.repeat.set(3, 3); carbon.needsUpdate = true;
  const hazard = hazardTexture().clone(); hazard.repeat.set(5, 5); hazard.needsUpdate = true;
  const m: MaterialSet = {
    chrome: alloy(chrome), steel: alloy(steel), dark: alloy(dark), copper: alloy(copper),
    castAlloy: alloy(steel, dark), trimAlloy: alloy(copper, chrome),
    rubber: new THREE.MeshStandardMaterial({ color: '#151517', metalness: 0.08, roughness: 0.65, normalMap: braid, normalScale: new THREE.Vector2(0.7, 0.7) }),
    carbon: new THREE.MeshStandardMaterial({ map: carbon, bumpMap: carbon, bumpScale: 0.034, metalness: 0.27, roughness: 0.39, envMapIntensity: 1.04 }),
    interior: new THREE.MeshStandardMaterial({ map: it.map, normalMap: it.normal, normalScale: new THREE.Vector2(0.54, 0.54), emissiveMap: it.emissive, emissive: '#ffffff', emissiveIntensity: 0.85, roughness: 0.72, metalness: 0.1, side: THREE.DoubleSide }),
    leather: new THREE.MeshStandardMaterial({ color: '#53372b', roughness: 0.82, metalness: 0.0, bumpMap: t.finish, bumpScale: 0.018 }),
    visor: new THREE.MeshStandardMaterial({ color: '#0e1a24', metalness: 0.92, roughness: 0.14, envMapIntensity: 1.25 }),
    hazard: new THREE.MeshStandardMaterial({ map: hazard, roughnessMap: t.finish, roughness: 0.81, metalness: 0.22 }),
  };
  for (const mat of Object.values(m)) mat!.userData.shared = true;
  sharedCache.set(texSize, m);
  return m;
}

/** All canopy tints share the shader; only colour, opacity, metalness and roughness vary. */
const CANOPY: [string, number, number, number][] & { length: typeof styleChoices.canopy.length } = [
  ['#9fd4ff', 0.28, 0.1, 0.12], ['#20262e', 0.62, 0.2, 0.16], ['#ffab3d', 0.42, 0.15, 0.12],
  ['#dfe9f2', 0.86, 1.0, 0.05], ['#13cfeb', 0.65, 0.62, 0.095], ['#8b41c6', 0.61, 0.42, 0.13],
  ['#1eb999', 0.63, 0.37, 0.108], ['#bb1736', 0.71, 0.54, 0.104], ['#ffcb64', 0.78, 0.91, 0.069],
  ['#d86f46', 0.75, 0.82, 0.124], ['#12376c', 0.81, 0.48, 0.084], ['#b4f8de', 0.49, 0.56, 0.157],
];
const canopyCache: (THREE.MeshStandardMaterial | undefined)[] = [];
export function canopyGlass(tint: number) {
  const i = Math.max(0, Math.min(CANOPY.length - 1, Math.round(tint) || 0));
  let m = canopyCache[i];
  if (!m) { const [color, opacity, metalness, roughness] = CANOPY[i]; m = new THREE.MeshStandardMaterial({ color, metalness, roughness, transparent: true, opacity, envMapIntensity: i === 3 ? 1.6 : 1.2, side: THREE.DoubleSide, depthWrite: false }); m.userData.shared = true; canopyCache[i] = m; }
  return m;
}

export function suitMaterial(color: string) {
  let m = suitCache.get(color);
  if (!m) { m = new THREE.MeshStandardMaterial({ color, roughness: 0.66, metalness: 0.05 }); m.userData.shared = true; suitCache.set(color, m); }
  return m;
}
/** Session 20: skin tone per pilot (`PilotDef.skin`) – cached per colour like the suits, same shader for all. */
const skinCache = new Map<string, THREE.MeshStandardMaterial>();
export function skinMaterial(color: string) {
  let m = skinCache.get(color);
  if (!m) { m = new THREE.MeshStandardMaterial({ color, roughness: 0.64 }); m.userData.shared = true; skinCache.set(color, m); }
  return m;
}

/* ------------------------------------- hero player exhaust, binder & flex cables ------------------------------------- */
export interface FxU {
  uColor: { value: THREE.Color }; uTime: { value: number }; uPower: { value: number };
  uPinch?: { value: number }; uPhase?: { value: THREE.Vector2 }; uField?: { value: THREE.Vector4 };
  uLift?: { value: THREE.Vector2 }; uBankL?: { value: THREE.Matrix4 }; uBankR?: { value: THREE.Matrix4 };
  uBoost?: { value: number }; uInstability?: { value: number }; uShift?: { value: number };
}

export function flameMaterial(color: THREE.Color, core: boolean) {
  const mat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const u = { uColor: uniform(color.clone()), uTime: uniform(0), uPower: uniform(1), uPinch: uniform(0.2), uPhase: uniform(new THREE.Vector2()) };
  const L = attribute('aLiv', 'vec3'); const t = oneMinus(L.y);
  const ang = L.x.mul(Math.PI * 2);
  // Subtle supersonic helical flutter & breathing toward the tail (strictly zero at nozzle throat t = 0).
  const flutter = pow(t, 1.35).mul(mix(0.032, 0.018, u.uPinch));
  const fx = sin(u.uTime.mul(42.0).sub(t.mul(14.0))).mul(flutter);
  const fy = cos(u.uTime.mul(37.0).sub(t.mul(11.0))).mul(flutter);
  // Subtle radial standing shock-diamond pinch bulge along the plume when contracted under high thrust.
  const bulge = float(1.0).add(sin(t.mul(mix(12.0, 24.0, u.uPinch)).sub(u.uTime.mul(16.0))).mul(u.uPinch).mul(t.mul(oneMinus(t))).mul(0.22));
  mat.positionNode = vec3(positionLocal.x.mul(bulge).add(fx), positionLocal.y.mul(bulge).add(fy), positionLocal.z);
  const jet = jetLight(t, ang, u.uTime, core, u.uPinch, u.uPhase);
  const hotTip = mix(vec3(1.52, 1.44, 1.32), vec3(1.72, 1.66, 1.58), u.uPinch);
  mat.colorNode = mix(u.uColor.mul(core ? 1.52 : 1.16), hotTip, jet.white.mul(core ? 0.88 : 0.28));
  mat.opacityNode = clamp(jet.alpha.mul(u.uPower), 0.0, 0.94);
  mat.forceSinglePass = true;
  mat.userData.u = u;
  return mat;
}

/** True 3D volumetric energy binder anchored strictly to both articulating engine banks (`uBankL`/`uBankR`). */
export function binderMaterial(color: THREE.Color) {
  const mat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const u = {
    uColor: uniform(color.clone()), uTime: uniform(0), uPower: uniform(1),
    uLift: uniform(new THREE.Vector2(0, 0)),
    uBankL: uniform(new THREE.Matrix4()), uBankR: uniform(new THREE.Matrix4()),
    uBoost: uniform(0), uInstability: uniform(0), uShift: uniform(0), uField: uniform(new THREE.Vector4()),
  };
  const { posNode, colNode, alphaNode } = buildBinderNodes(u.uColor, u.uTime, u.uPower, u.uBoost, u.uInstability, u.uShift, u.uField, u.uBankL, u.uBankR);
  mat.positionNode = posNode;
  mat.colorNode = colNode;
  mat.opacityNode = alphaNode;
  mat.forceSinglePass = true;
  mat.userData.u = u;
  return mat;
}

/** Flexible GPU control-cable material: pinned rigidly to cockpit (`aLiv.y = 0`) and rolling/staggering engine bank (`aLiv.y = 1`). */
export function cableFlexMaterial() {
  const braid = braidNormal().clone(); braid.repeat.set(26, 6); braid.needsUpdate = true;
  const mat = new THREE.MeshStandardNodeMaterial({ color: '#17171a', metalness: 0.14, roughness: 0.58 });
  const uLift = uniform(new THREE.Vector2(0, 0));
  const uBankL = uniform(new THREE.Matrix4());
  const uBankR = uniform(new THREE.Matrix4());
  const uFlex = uniform(new THREE.Vector4(0.12, 0, 0, 0)); // x = sag, y = lateral whip, z = time, w = boost
  const L = attribute('aLiv', 'vec3'); // x = 0 (left) or 1 (right), y = 0 (cockpit anchor) .. 1 (engine pylon)
  const collar = smoothstep(0.012, 0.04, abs(fract(L.y.mul(5).add(0.5)).sub(0.5))).oneMinus();
  const fitting = max(collar, L.z);
  mat.colorNode = mix(materialColor, vec3(0.51, 0.359, 0.194), fitting);
  mat.metalnessNode = mix(float(0.14), float(0.88), fitting);
  mat.roughnessNode = mix(float(0.57), float(0.256), fitting);
  const mount = uniform(new THREE.Matrix4());
  // Move every vertex of the cockpit collar with the winch and every vertex of the motor saddle with the engine bank.
  const socket = mount.mul(vec4(positionLocal, 1.0));
  const mPos = select(L.x.lessThan(0.5), uBankL.mul(vec4(positionLocal, 1.0)), uBankR.mul(vec4(positionLocal, 1.0)));
  const span = mix(socket, mPos, L.y);
  // Zero displacement at L.y = 0 (cockpit) and L.y = 1 (pylon); organic catenary sag, whip and micro-hum mid-span.
  const arch = L.y.mul(oneMinus(L.y)).mul(4.0);
  const humAmp = float(0.004).add(uFlex.w.mul(0.014));
  const phase = L.x.mul(1.9);
  const humX = sin(uFlex.z.mul(41.0).add(L.y.mul(13.0)).add(phase)).mul(humAmp);
  const humY = cos(uFlex.z.mul(35.0).add(L.y.mul(11.0)).add(phase)).mul(humAmp.mul(0.75));
  mat.positionNode = span.xyz.div(span.w).add(vec3(uFlex.y.add(humX), uFlex.x.negate().add(humY), float(0.0)).mul(arch));
  mat.userData.mount = mount;
  mat.userData.uLift = uLift;
  mat.userData.uBankL = uBankL;
  mat.userData.uBankR = uBankR;
  mat.userData.uFlex = uFlex;
  const woven = uv().mul(vec2(26.0, 6.0));
  mat.normalNode = safeHullNormal(texture(braid, woven), woven, 0.65);
  return mat;
}

/**
 * Shared convergent-nozzle petal material across player, rivals and hangar (1 pipeline for all pods).
 * `aPet`: (outX, outY, swing). `aPetMeta`: (tipFrac, kind, finish 0..5, uAcross 0..1).
 * `userData.open`: +0.82 relaxed open bell -> -0.72.. -0.84 tightly cinched boost cone.
 * `userData.heat`: 0..1.18 incandescent glow (stronger on the inside ceramic liner, restrained on outside tips).
 * `userData.gimbal`: vec2 thrust-vectoring tip deflection (x/y) during steering.
 * `userData.glowCol`: THREE.Color of the engine's plasma exhaust for inner-liner reflection tint.
 */
let petalMat: THREE.MeshStandardNodeMaterial | null = null;
export function petalMaterial() {
  if (petalMat) return petalMat;
  const m = new THREE.MeshStandardNodeMaterial({ color: '#58606c', metalness: 0.9, roughness: 0.32, side: THREE.DoubleSide, envMapIntensity: 1.22 });
  const A = attribute('aPet', 'vec3');
  const M = attribute('aPetMeta', 'vec4'); // tipFrac, kind (0 outer, 1 seal, 2 dark casing, 3 chrome link, 4 copper collar), finish, uAcross
  // 3D-1: every petal opens on its own (podPetals.ts, CPU twin `petalOpen`): the common command `open` minus the lag of this petal's actuator times the rate of the command,
  // plus its share of the flutter (its own phase) and its static offset under load. With rate, flutter and spread all 0 (a resting engine) this is exactly `open`.
  const PV = attribute('aPetVar', 'vec3'); // lag 0.25..1, phase 0..1, bias -1..1 (0, 0, 0 for parts that do not move on their own)
  const open = clamp(
    userDataN('open', 'float')
      .sub(PV.x.mul(PETAL_LAG).mul(userDataN('petalRate', 'float')))
      .add(userDataN('petalFlutter', 'float').mul(sin(userDataN('petalPhase', 'float').add(PV.y.mul(TAU)))))
      .add(userDataN('petalSpread', 'float').mul(PV.z)),
    -PETAL_OPEN_MAX, PETAL_OPEN_MAX);
  const heat = userDataN('heat', 'float');
  const gimbal = userDataN('gimbal', 'vec2');
  const glowCol = userDataN('glowCol', 'color');

  const tip = clamp(M.x, 0.0, 1.0);
  const kind = M.y;
  const fin = M.z;
  const u = M.w;

  m.positionNode = TSL.Fn(() => {
    // Petals extend along -Z: closing (open < 0) extends tips slightly aft (-Z), flaring (open > 0) pulls forward (+Z).
    const axial = open.mul(tip).mul(0.085);
    const radial = vec2(A.x, A.y).mul(A.z).mul(open);
    const vector = gimbal.mul(A.z).mul(0.76);
    // Exact 2D rotation of the vertex normal in the petal's (radial, Z) plane as the iris opens/cinches.
    const ang = open.mul(0.44).mul(smoothstep(0.0, 0.12, tip));
    const ca = cos(ang), sa = sin(ang);
    const n = TSL.normalLocal;
    const nr = n.x.mul(A.x).add(n.y.mul(A.y));
    const nz = n.z;
    const nrNew = nr.mul(ca).sub(nz.mul(sa));
    const nzNew = nr.mul(sa).add(nz.mul(ca));
    const dNr = nrNew.sub(nr);
    const nTilted = normalize(vec3(n.x.add(A.x.mul(dNr)), n.y.add(A.y.mul(dNr)), nzNew));
    TSL.normalLocal.assign(select(A.z.greaterThan(0.001), nTilted, n));
    return positionLocal.add(vec3(radial.x.add(vector.x), radial.y.add(vector.y), axial));
  })();

  // 6 distinct tempered metallic/thermal gradients along `tip` [0..1] (hinge -> exhaust lip).
  // 0: heat-blued titanium (steel -> straw gold -> bronze -> violet -> cobalt blue -> scorched soot)
  const ti0 = mix(vec3(0.56, 0.60, 0.66), vec3(0.70, 0.59, 0.40), smoothstep(0.12, 0.36, tip));
  const ti1 = mix(ti0, vec3(0.40, 0.30, 0.50), smoothstep(0.38, 0.60, tip));
  const ti2 = mix(ti1, vec3(0.20, 0.35, 0.58), smoothstep(0.60, 0.80, tip));
  const cTitan = mix(ti2, vec3(0.09, 0.10, 0.12), smoothstep(0.84, 1.0, tip));
  // 1: stealth matte carbon-ceramic
  const cStealth = mix(vec3(0.15, 0.16, 0.19), vec3(0.07, 0.08, 0.09), smoothstep(0.35, 1.0, tip));
  // 2: bright brushed Inconel (silver-nickel -> warm amber-violet temper)
  const in0 = mix(vec3(0.68, 0.70, 0.73), vec3(0.66, 0.52, 0.38), smoothstep(0.25, 0.62, tip));
  const cInconel = mix(in0, vec3(0.24, 0.22, 0.30), smoothstep(0.68, 1.0, tip));
  // 3: copper-bronze induction alloy
  const cCopper = mix(mix(vec3(0.72, 0.44, 0.24), vec3(0.52, 0.26, 0.28), smoothstep(0.3, 0.7, tip)), vec3(0.11, 0.09, 0.10), smoothstep(0.78, 1.0, tip));
  // 4: obsidian-chrome (dark glossy gunmetal -> cool steel-blue temper)
  const cObsid = mix(vec3(0.24, 0.27, 0.33), vec3(0.16, 0.32, 0.48), smoothstep(0.35, 0.78, tip)).mul(mix(1.0, 0.42, smoothstep(0.82, 1.0, tip)));
  // 5: anodized desert-brass / gold
  const cBrass = mix(mix(vec3(0.78, 0.60, 0.26), vec3(0.56, 0.34, 0.18), smoothstep(0.35, 0.75, tip)), vec3(0.12, 0.10, 0.09), smoothstep(0.82, 1.0, tip));

  const outerBase = select(fin.greaterThan(4.5), cBrass,
    select(fin.greaterThan(3.5), cObsid,
      select(fin.greaterThan(2.5), cCopper,
        select(fin.greaterThan(1.5), cInconel,
          select(fin.greaterThan(0.5), cStealth, cTitan)))));
  // Crisp machined dark seam framing + bright dorsal center-spine highlight across each petal width.
  const edgeSeam = smoothstep(0.0, 0.14, u).mul(ssInv(1.0, 0.86, u));
  const spineGlint = pow(oneMinus(abs(u.mul(2.0).sub(1.0))), 5.0).mul(0.14);
  const outerCol = outerBase.mul(mix(0.46, 1.0, edgeSeam)).add(spineGlint);

  // Dark ceramic inner seal petals (kind 1), side shields (kind 2), chrome links (kind 3), copper collars (kind 4).
  const isSeal = kind.greaterThan(0.5), isDark = kind.greaterThan(1.5), isLink = kind.greaterThan(2.5), isCollar = kind.greaterThan(3.5);
  m.colorNode = select(isCollar, vec3(0.78, 0.48, 0.24),
    select(isLink, vec3(0.90, 0.92, 0.96),
      select(isDark, vec3(0.10, 0.11, 0.13),
        select(isSeal, vec3(0.08, 0.09, 0.11), outerCol))));

  const isStealth = fin.greaterThan(0.5).and(fin.lessThan(1.5));
  m.metalnessNode = select(isLink, float(0.98),
    select(isCollar, float(0.95),
      select(isSeal.or(isDark), float(0.45),
        select(isStealth, float(0.38), float(0.92)))));
  m.roughnessNode = clamp(select(isLink, float(0.12),
    select(isCollar, float(0.24),
      select(isSeal.or(isDark), float(0.72),
        select(isStealth, float(0.64), float(0.26))))).add(pow(tip, 2.4).mul(0.36)), 0.10, 0.92);

  // Incandescent afterburner glow: restrained ember edge on outside, vivid furnace glow on inside (hardware frontFacing)!
  const isInside = frontFacing.not();
  const h = clamp(heat, 0.0, 1.2);
  // 3B-5b – the ember colour is the one table of glowing metal (`blackbodyNode`, podHeat.ts, the hull's), read at `petalTemp(h)` = PETAL_TEMP_0 + h / PETAL_HEAT_MAX · (BLACKBODY_MAX − PETAL_TEMP_0):
  // at rest (h 0) that is the old idle ember to within 0.02 per channel, the plasma colour of the inside and every brightness factor below stay as they were.
  const ember = blackbodyNode(h.mul((BLACKBODY_MAX - PETAL_TEMP_0) / PETAL_HEAT_MAX).add(PETAL_TEMP_0));
  const innerFurnace = mix(ember, glowCol.mul(1.32), 0.48).mul(float(0.22).add(h.mul(1.18))).mul(oneMinus(tip.mul(0.45)));
  const outerRim = ember.mul(h).mul(pow(tip, 1.55)).mul(0.78);
  const nonPetal = isLink.or(isDark);
  m.emissiveNode = select(nonPetal, vec3(0.0), select(isCollar, glowCol.mul(h.mul(0.35)), select(isInside, innerFurnace, outerRim)));

  m.userData.shared = true; petalMat = m;
  return m;
}

/**
 * Shared GPU-hinged multi-material mechanical hardware for hero radial scoops (1 draw per bank).
 * Renders recessed dark gunmetal cavities, brushed steel stiffening ribs, gleaming chrome hinge pins,
 * and copper reinforcement bars rotating rigidly around each scoop's tangential axis `T`.
 */
/** 3C-4b: Winkelversatz des Ringsegments, zu dem das Stueck gehoert (`userData.flapOff`, vec4, Standard 0 = wie vorher). Die Segmente liegen bei 45, 135, 225 und 315 Grad,
 *  also mitten in den Vierteln: `k = floor(phi / (pi / 2))` (CPU-Zwilling: `ringSegIndex` in podRingServo.ts). Die Hardware folgt so dem eigenen Winkel ihres Segments. */
const ringOffsetNode = (phi: N): N => {
  const off = userDataN('flapOff', 'vec4');
  const q = floorN(phi.mul(2 / Math.PI));
  return select(q.lessThan(0.5), off.x, select(q.lessThan(1.5), off.y, select(q.lessThan(2.5), off.z, off.w)));
};

let hwMat: THREE.MeshStandardNodeMaterial | null = null;
export function flapHardwareMaterial() {
  if (hwMat) return hwMat;
  const m = new THREE.MeshStandardNodeMaterial({ color: '#c4ccd6', metalness: 0.88, roughness: 0.3, envMapIntensity: 1.18 });
  m.normalNode = safeHullNormal(texture(millFinish().normal, uv()), uv(), 0.29);
  const hf = attribute('aFlap', 'vec4');    // hx, hy, hz, signedGain
  const fp = attribute('aFlapPhi', 'vec2'); // phi, restPosY
  const kind = attribute('aLiv', 'vec3').z; // 0 dark, 1 steel, 2 chrome, 3 copper, 4 anodized brass/gold
  m.positionNode = TSL.Fn(() => {
    const morphY = positionLocal.y.sub(fp.y);
    const hy = hf.y.add(morphY);
    const p = vec3(positionLocal.x.sub(hf.x), fp.y.sub(hf.y), positionLocal.z.sub(hf.z));
    const theta = hf.w.mul(userDataN('flapAngle', 'float').add(ringOffsetNode(fp.x)));
    const cp = cos(fp.x), sp = sin(fp.x), ca = cos(theta), sa = sin(theta);
    const rot = (v: N) => {
      const lx = v.x.mul(cp).sub(v.y.mul(sp));
      const ly = v.x.mul(sp).add(v.y.mul(cp));
      const ny = ly.mul(ca).sub(v.z.mul(sa));
      const nz = ly.mul(sa).add(v.z.mul(ca));
      return vec3(lx.mul(cp).add(ny.mul(sp)), lx.negate().mul(sp).add(ny.mul(cp)), nz);
    };
    TSL.normalLocal.assign(rot(TSL.normalLocal));
    return rot(p).add(vec3(hf.x, hy, hf.z));
  })();
  const isSteel = kind.greaterThan(0.5), isChrome = kind.greaterThan(1.5), isCopper = kind.greaterThan(2.5), isBrass = kind.greaterThan(3.5);
  m.colorNode = select(isBrass, vec3(0.84, 0.66, 0.28), select(isCopper, vec3(0.76, 0.46, 0.24), select(isChrome, vec3(0.92, 0.94, 0.97), select(isSteel, vec3(0.58, 0.62, 0.67), vec3(0.11, 0.12, 0.15)))));
  m.metalnessNode = select(isBrass, float(0.96), select(isCopper, float(0.95), select(isChrome, float(0.98), select(isSteel, float(0.92), float(0.72)))));
  m.roughnessNode = select(isBrass, float(0.21), select(isCopper, float(0.24), select(isChrome, float(0.11), select(isSteel, float(0.29), float(0.52)))));
  m.userData.shared = true;
  hwMat = m;
  return m;
}

/**
 * Shared GPU-telescoping twin hydraulic actuator material for hero radial scoops (1 draw per bank).
 * The dark barrel & copper gland collar stay fixed at `aCowl`, while the gleaming chrome piston rod
 * extends smoothly to `aFlapPt` rotated around the scoop's tangential hinge axis `T = (cos phi, -sin phi, 0)`.
 */
let ramMat: THREE.MeshStandardNodeMaterial | null = null;
export function flapRamMaterial() {
  if (ramMat) return ramMat;
  const m = new THREE.MeshStandardNodeMaterial({ color: '#e6ebf2', metalness: 0.9, roughness: 0.3, envMapIntensity: 1.2 });
  const aCowl = attribute('aCowl', 'vec4');     // cx, cy, cz, restPosY
  const aFlapPt = attribute('aFlapPt', 'vec4'); // fx, fy, fz, t
  const aHinge = attribute('aHinge', 'vec4');   // hx, hy, hz, signedGain
  const phi = attribute('aFlapPhi', 'float');
  const L = attribute('aLiv', 'vec3');          // restLen, isRod, kind (0 barrel, 1 rod, 2 copper collar)
  const rUV = uv();                             // ru, rv radial cross-section in metres
  m.positionNode = TSL.Fn(() => {
    const morphY = positionLocal.y.sub(aCowl.w);
    const cp = cos(phi), sp = sin(phi);
    const theta = aHinge.w.mul(userDataN('flapAngle', 'float').add(ringOffsetNode(phi))); // 3C-4c-2a: der Zylinder folgt dem eigenen Winkel seines Ringsegments (flapOff, Standard 0)
    const ca = cos(theta), sa = sin(theta);
    const rx = aFlapPt.x.sub(aHinge.x), ry = aFlapPt.y.sub(aHinge.y), rz = aFlapPt.z.sub(aHinge.z);
    const lx = rx.mul(cp).sub(ry.mul(sp));
    const ly = rx.mul(sp).add(ry.mul(cp));
    const ny = ly.mul(ca).sub(rz.mul(sa));
    const nz = ly.mul(sa).add(rz.mul(ca));
    const p0 = vec3(aCowl.x, aCowl.y.add(morphY), aCowl.z);
    const p1 = vec3(aHinge.x.add(lx.mul(cp).add(ny.mul(sp))), aHinge.y.add(lx.negate().mul(sp).add(ny.mul(cp))).add(morphY), aHinge.z.add(nz));
    const diff = p1.sub(p0);
    const curLen = max(length(diff), float(0.04));
    const axis = diff.div(curLen);
    // `uVec = T` is strictly orthogonal to `axis` for every phi and theta (singularity-free).
    const uVec = vec3(cp, sp.negate(), float(0.0));
    const vVec = normalize(cross(axis, uVec));
    const barrelAlong = aFlapPt.w.mul(min(L.x, curLen));
    const rodAlong = select(aFlapPt.w.greaterThan(0.5), curLen, min(L.x.mul(0.12), curLen.mul(0.24)));
    const along = select(L.y.greaterThan(0.5), rodAlong, barrelAlong);
    const radialOff = uVec.mul(rUV.x).add(vVec.mul(rUV.y));
    TSL.normalLocal.assign(normalize(radialOff));
    return p0.add(axis.mul(along)).add(radialOff);
  })();
  const isRod = L.y.greaterThan(0.5);
  const isCollar = L.z.greaterThan(1.5);
  m.colorNode = select(isCollar, vec3(0.76, 0.46, 0.24), select(isRod, vec3(0.92, 0.94, 0.97), vec3(0.13, 0.14, 0.17)));
  m.metalnessNode = select(isCollar, float(0.95), select(isRod, float(0.98), float(0.78)));
  m.roughnessNode = select(isCollar, float(0.24), select(isRod, float(0.11), float(0.48)));
  m.userData.shared = true;
  ramMat = m;
  return m;
}
