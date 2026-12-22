import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { braidTextures, carbonTextures, fabricTextures, hazardTextures, hullTextures, interiorTextures, leatherTextures, metalTextures, skinTextures } from './podTextures';
import type { MatKey } from './podKit';
import type { styleChoices } from './styleChoices';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const {
  Fn, If, userData: userDataN, floor: floorN, abs, attribute, clamp, cos, cross, dFdx, dFdy, dot, float, fract, fwidth, inverseSqrt, length,
  cameraProjectionMatrix, materialColor, materialMetalness, materialRoughness, max, min, mix, modelViewMatrix, viewportSize,
  normalView, normalViewGeometry, normalize, oneMinus, positionLocal, positionView, positionViewDirection, pow, select, sin, smoothstep, sqrt, step, texture, uniform, uv, vec2, vec3, vec4, vertexColor,
} = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
const ssInv = (a: number, b: number, x: N) => oneMinus(smoothstep(b, a, x));

/** Global shared animation clock for all opponent flames & energy binders (1 uniform update/frame). */
export const podSharedTime = uniform(0);

/** 4-step refined parallax offset for hero pod hulls (recessed seams, louvres, hex grates & hatches; 0 cost past 30 m). */
function safeHullParallax(detailTex: THREE.Texture, uvIn: N, scale: number) {
  return Fn(() => {
    const p = positionView, d = length(p);
    const duv1 = dFdx(uvIn), duv2 = dFdy(uvIn);
    const dp1 = dFdx(p).mul(128.0), dp2 = dFdy(p).mul(128.0);
    const su1 = duv1.mul(128.0), su2 = duv2.mul(128.0);
    const Nn = normalize(normalViewGeometry);
    const dp2p = cross(dp2, Nn), dp1p = cross(Nn, dp1);
    const T = dp2p.mul(su1.x).add(dp1p.mul(su2.x));
    const B = dp2p.mul(su1.y).add(dp1p.mul(su2.y));
    const det = max(dot(T, T), dot(B, B));
    const quadJump = dot(dp1, dp1).add(dot(dp2, dp2));
    const fade = ssInv(30.0, 6.0, d).mul(smoothstep(1e-7, 2e-6, det)).mul(ssInv(60000.0, 14000.0, quadJump));
    const out = vec3(uvIn.x, uvIn.y, 0.0).toVar();
    If(fade.greaterThan(0.015), () => {
      const inv = inverseSqrt(max(det, float(1e-7)));
      const V = normalize(p.negate());
      const Vt = vec3(dot(V, T.mul(inv)), dot(V, B.mul(inv)), dot(V, Nn));
      const P = clamp(Vt.xy.div(max(Vt.z, 0.36)), vec2(-1.25), vec2(1.25)).mul(scale).mul(fade);
      const readD = (q: N) => float(0.62).sub(texture(detailTex, q).grad(duv1, duv2).r);
      const d0 = readD(uvIn);
      const d1 = readD(uvIn.sub(P.mul(d0)));
      const dm = mix(d0, d1, 0.6);
      const d2 = readD(uvIn.sub(P.mul(dm)));
      const df = mix(dm, d2, 0.55);
      const shifted = uvIn.sub(P.mul(df));
      out.assign(vec3(shifted.x, shifted.y, max(float(0), df).mul(fade)));
    });
    return out;
  })();
}

/** Pre-scaled derivative TBN for pod hulls (128× scale prevents float32 underflow; guards caps & silhouette edges). */
function safeHullNormal(nTex: THREE.Texture, tuv: N, scale: number, baseUv: N = tuv) {
  const tsN = texture(nTex, tuv).xyz.mul(2).sub(1);
  const p = positionView, Nn = normalize(normalView);
  const dp1 = dFdx(p).mul(128.0), dp2 = dFdy(p).mul(128.0);
  const duv1 = dFdx(baseUv).mul(128.0), duv2 = dFdy(baseUv).mul(128.0);
  const dp2p = cross(dp2, Nn), dp1p = cross(Nn, dp1);
  const T = dp2p.mul(duv1.x).add(dp1p.mul(duv2.x));
  const B = dp2p.mul(duv1.y).add(dp1p.mul(duv2.y));
  const det = max(dot(T, T), dot(B, B));
  const quadJump = dot(dp1, dp1).add(dot(dp2, dp2));
  const valid = smoothstep(1e-7, 2e-6, det).mul(ssInv(95000.0, 20000.0, quadJump)).mul(ssInv(95.0, 18.0, length(p))).mul(scale);
  const sc = inverseSqrt(max(det, float(1e-7))).mul(valid);
  return normalize(T.mul(tsN.x.mul(sc)).add(B.mul(tsN.y.mul(sc)).add(Nn.mul(max(tsN.z, float(0.28))))));
}

export interface HullU {
  uPaint2: { value: THREE.Color }; /** the own colour of the add-on parts (paint mode 4) */ uPaint3: { value: THREE.Color }; uGlowCol: { value: THREE.Color }; uWear: { value: number }; uScorch: { value: number }; uHeat: { value: number }; uGrime: { value: number }; uLivery: { value: number };
  /** Treffermarken: the last HIT_MARKS hits on this hull – xyz = where (mesh-local), w = strength 0..1 (0 = none) */
  uHits: { value: THREE.Vector4 }[];
}
/** hit marks a hull material remembers (ring buffer, the oldest one is overwritten) */
export const HIT_MARKS = 4;

/** Full hero hull material (player pod & Hangar showcase): 6 racing livery patterns, 3 paint finishes, chipped metal, scorch, heat glow & LEDs. */
export function hullMaterial(c1: string, c2: string, glow: string, livery: number, texSize: number, finish = 0, partColor: string = c2) {
  const tex = hullTextures(texSize);
  const mat = new THREE.MeshPhysicalNodeMaterial();
  // Physically calibrated finishes (avoids muddy 0.48 half-metal "plastic" enamel; bare chips are true 0.95 metal!)
  const baseMet = finish === 1 ? 0.88 : finish === 2 ? 0.12 : 0.20;
  const baseRgh = finish === 1 ? 0.21 : finish === 2 ? 0.64 : 0.33;
  const baseCoat = finish === 1 ? 0.86 : finish === 2 ? 0.04 : 0.72;
  mat.color = new THREE.Color(c1); mat.metalness = baseMet; mat.roughness = baseRgh;
  mat.clearcoat = baseCoat; mat.clearcoatRoughness = finish === 2 ? 0.48 : finish === 1 ? 0.10 : 0.14;
  mat.envMapIntensity = finish === 1 ? 1.32 : finish === 2 ? 0.92 : 1.15;
  const u = {
    uPaint2: uniform(new THREE.Color(c2)), uPaint3: uniform(new THREE.Color(partColor)), uGlowCol: uniform(new THREE.Color(glow)), uWear: uniform(0.28),
    uScorch: uniform(0), uHeat: uniform(0), uGrime: uniform(0.78), uLivery: uniform(livery),
    uHits: Array.from({ length: HIT_MARKS }, () => uniform(new THREE.Vector4(0, 0, 0, 0))),
  };
  mat.userData.u = u;
  const L = attribute('aLiv', 'vec3'); const rawUv = uv();
  const pom = safeHullParallax(tex.detail, rawUv, 0.018);
  const tuv = pom.xy, pomD = pom.z;
  const hMask = texture(tex.mask, tuv), hDec = texture(tex.decal, tuv), hDet = texture(tex.detail, tuv);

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
  const hDetail = texture(tex.normal, tuv).a;
  const panelTone = hDet.g.sub(0.5).mul(2); // -1..1 per-panel "used-universe" variation
  const flake = hDet.b.sub(0.5).mul(2);
  const weldM = hDet.a.mul(0.55); // fasteners, weld beads & sharp chamfered edges
  const scuffed = smoothstep(wt.sub(0.085), wt.add(0.055), hMask.b.add(brushNoise.mul(0.045)));
  const deepChip = max(
    smoothstep(0.72, 0.96, hMask.b.add(hDetail.mul(0.29))).mul(smoothstep(0.14, 0.54, hDetail.add(scuffed.mul(0.22)))),
    smoothstep(0.52, 0.88, weldM.add(u.uWear.mul(0.28))).mul(0.68),
  );
  const primer = mix(vec3(0.115, 0.098, 0.078), vec3(0.245, 0.215, 0.168), brushNoise.mul(0.35).add(0.5));
  let col = mix(materialColor, u.uPaint2, livM);
  col = mix(col, u.uPaint3, step(3.5, L.z)); // paint mode 4: the own colour of the add-on parts (2026-11-25)
  // Subtle per-panel value & warm/cool shift + metallic-flake sparkle on Metallic finish
  col = col.mul(vec3(float(1).add(panelTone.mul(0.10)), float(1).add(panelTone.mul(0.085)), float(1).add(panelTone.mul(0.065))));
  if (finish === 1) col = col.mul(float(1).add(flake.mul(0.09)));
  // Subtle exhaust-end heat-temper patina on engine hulls (skip cockpit livery mode 2)
  const isEng = oneMinus(step(1.5, L.z).mul(step(L.z, 2.5)));
  const aft = ssInv(0.26, 0.0, a).mul(isEng);
  const temper = mix(mix(vec3(1.0), vec3(0.86, 0.72, 0.56), smoothstep(0.05, 0.45, aft)), vec3(0.42, 0.36, 0.44), smoothstep(0.5, 0.95, aft));
  col = col.mul(mix(vec3(1.0), temper, 0.58));
  col = mix(col, vec3(0.02), hDec.r.mul(0.86).mul(oneMinus(scuffed.mul(0.36))));
  col = mix(col, vec3(0.78, 0.56, 0.07), hDec.g.mul(oneMinus(scuffed.mul(0.42))));
  col = mix(col, primer, scuffed.mul(0.86));
  col = mix(col, mix(vec3(0.56, 0.58, 0.62), vec3(0.74, 0.76, 0.80), brushNoise.mul(0.3).add(0.5)), deepChip);
  const hGrime = clamp(hMask.a.mul(u.uGrime), 0.0, 1.0);
  col = col.mul(mix(vec3(1), vec3(0.38, 0.33, 0.27), hGrime));
  const oil = smoothstep(0.58, 0.90, hMask.a.mul(brushNoise.mul(0.2).add(0.95)));
  col = mix(col, vec3(0.055, 0.042, 0.032), oil.mul(0.68));
  const hScorch0 = clamp(u.uScorch.mul(ssInv(0.74, 0.0, a)).mul(hMask.a.mul(0.72).add(0.55)), 0.0, 0.95);
  // Treffermarken: ragged soot patch, subtle heat-blued rim, scraped bare steel, dark recessed pit.
  let hitSoot: N = float(0), hitBare: N = float(0), hitPit: N = float(0);
  for (const h of u.uHits) {
    const d = length(positionLocal.sub(h.xyz)), r = h.w.mul(0.5).add(0.45);
    hitSoot = max(hitSoot, h.w.mul(oneMinus(smoothstep(r.mul(0.5), r, d))));
    hitBare = max(hitBare, h.w.mul(oneMinus(smoothstep(r.mul(0.14), r.mul(0.3), d))));
    hitPit = max(hitPit, h.w.mul(oneMinus(smoothstep(r.mul(0.02), r.mul(0.12), d))));
  }
  const hSoot = clamp(hitSoot.mul(hMask.a.mul(0.8).add(0.8)), 0.0, 1.0), hBare = clamp(hitBare.mul(hMask.b.mul(0.7).add(0.62)), 0.0, 1.0);
  const hScorch = clamp(max(hScorch0, hSoot.mul(0.96)), 0.0, 0.96);
  col = mix(col, vec3(0.018, 0.016, 0.015), hScorch);
  const heatRim = clamp(hBare.mul(oneMinus(hBare)).mul(3.4), 0, 1);
  col = mix(col, vec3(0.34, 0.38, 0.56), heatRim.mul(0.45));
  col = mix(col, vec3(0.66, 0.68, 0.72), hBare).mul(oneMinus(hitPit.mul(0.74)));
  // Realistic blackbody heat glow: starts past ~28 % heat at the nozzle (a = 0), creeps forward and radiates
  // brightest out of recessed panel seams, vents & louvers instead of washing painted armor/flaps flat white.
  // Every mesh using `hullMaterial` defines `userData.heatK` (1 = engine hull, 0.14 = slipstream-cooled flap, 0 = cockpit).
  const heatK = userDataN('heatK', 'float');
  const hT = clamp(u.uHeat.sub(0.28).mul(1.28).sub(a.mul(1.95)), 0.0, 1.25).mul(heatK);
  // Shift glowing-hot paint toward dark thermal oxide so cool-hued hulls (e.g. blue Aurora) glow ember-orange, not pastel pink.
  const hOxide = smoothstep(0.06, 0.68, hT);
  col = mix(col, vec3(0.055, 0.042, 0.038), hOxide.mul(0.76));
  const brushing = hDec.a.sub(0.5).mul(ssInv(36, 4, length(positionView)));
  const ao = clamp(hMask.r.mul(mix(float(1.0), float(0.72), pomD.mul(1.6))), 0.22, 1.0);
  mat.aoNode = ao;
  mat.colorNode = col.mul(ao.mul(0.80).add(0.20)).mul(brushing.mul(0.14).add(1));
  const panelNormal = safeHullNormal(tex.normal, tuv, 1.08, rawUv);
  mat.normalNode = panelNormal;
  mat.clearcoatNormalNode = normalize(mix(normalViewGeometry, panelNormal, 0.52));
  const enamelRough = materialRoughness.mul(hMask.g.mul(0.62).add(0.68)).add(flake.mul(0.045));
  let rgh: N = mix(mix(mix(enamelRough, hMask.g.mul(0.28).add(0.42), scuffed), float(0.26), deepChip)
    .add(hGrime.mul(0.34)).add(hScorch.mul(0.44)).add(brushing.mul(0.08)).add(oil.mul(-0.22)), float(0.27), hBare);
  // Subtle normal-variance specular AA keeps sharp rivets/seams crisp without aliasing
  const dnx = dFdx(panelNormal), dny = dFdy(panelNormal);
  rgh = sqrt(clamp(rgh.mul(rgh).add(clamp(dot(dnx, dnx).add(dot(dny, dny)).mul(0.12), 0.0, 0.12)), 0.008, 1.0));
  mat.roughnessNode = clamp(rgh, 0.09, 1.0);
  mat.metalnessNode = clamp(mix(mix(mix(materialMetalness, float(0.08), scuffed), float(0.95), deepChip)
    .mul(oneMinus(hScorch.mul(0.72))).mul(oneMinus(hGrime.mul(0.28))).mul(oneMinus(oil.mul(0.45))), float(0.95), hBare), 0.0, 1.0);
  mat.clearcoatNode = float(baseCoat).mul(oneMinus(scuffed)).mul(oneMinus(deepChip)).mul(oneMinus(hGrime.mul(0.7))).mul(oneMinus(hScorch)).mul(oneMinus(hBare)).mul(oneMinus(oil.mul(0.5))).mul(oneMinus(hOxide.mul(0.6)));
  mat.clearcoatRoughnessNode = clamp(brushing.mul(0.18).add(mat.clearcoatRoughness).add(hGrime.mul(0.18)).add(scuffed.mul(0.22)).add(flake.mul(0.03)), 0.07, 0.82);
  const seam = clamp(oneMinus(hMask.r).mul(1.35).add(oneMinus(hDet.r).mul(0.55)), 0.0, 1.0);
  const hMaskK = mix(float(0.18), float(1.48), seam).mul(hMask.a.mul(0.28).add(0.72));
  const hCol = mix(
    mix(vec3(0.45, 0.018, 0.002), vec3(1.05, 0.17, 0.012), smoothstep(0.12, 0.58, hT)),
    vec3(1.42, 0.48, 0.055),
    smoothstep(0.68, 1.18, hT),
  );
  const hGlow = hCol.mul(smoothstep(0.0, 0.42, hT).mul(0.54).add(pow(hT, 2.4).mul(0.82))).mul(hMaskK);
  mat.emissiveNode = u.uGlowCol.mul(hDec.b.mul(1.3)).add(hGlow);
  return mat;
}

/**
 * SINGLE shared PBR hull pipeline across ALL 10 AI opponent pods!
 * Primary & secondary livery paint are pre-evaluated into vertex `color` so 10 rivals compile & bind
 * ONE single WebGPU pipeline instead of 10 separate NodeMaterials (eliminates start-grid lag!).
 */
const oppHullCache = new Map<number, THREE.MeshStandardNodeMaterial>();
export function sharedOpponentHullMaterial(texSize: number) {
  const hit = oppHullCache.get(texSize); if (hit) return hit;
  const tex = hullTextures(texSize);
  // Note: `colorNode` reads `vertexColor()` directly; do NOT set `vertexColors: true` (NodeMaterial would multiply it twice!).
  const mat = new THREE.MeshStandardNodeMaterial();
  mat.metalness = 0.48; mat.roughness = 0.28; mat.envMapIntensity = 0.96;
  // Operate on the deformed, suspended hull in bank space. One shared draw
  // rotates the normals and vertices around each leaf's own vertical pin.
  mat.positionNode = TSL.Fn(() => {
    const hinge = attribute('aFlap', 'vec3');
    const pivot = vec3(hinge.x, 0, hinge.y);
    const angle = hinge.z.mul(userDataN('flapAngle', 'float'));
    const c = cos(angle), s = sin(angle);
    const turn = (p: N) => vec3(p.x.mul(c).add(p.z.mul(s)), p.y, p.z.mul(c).sub(p.x.mul(s)));
    TSL.normalLocal.assign(turn(TSL.normalLocal));
    return turn(positionLocal.sub(pivot)).add(pivot);
  })();
  const tuv = uv();
  const hMask = texture(tex.mask, tuv), hDec = texture(tex.decal, tuv), hDet = texture(tex.detail, tuv);
  const hDetail = texture(tex.normal, tuv).a, hWear = smoothstep(0.62, 0.78, hMask.b);
  const hDeep = max(smoothstep(0.74, 0.96, hMask.b.add(hDetail.mul(0.3))), smoothstep(0.58, 0.92, hDet.a).mul(0.55));
  const hGrime = clamp(hMask.a.mul(0.78), 0.0, 1.0);
  const pTone = hDet.g.sub(0.5).mul(0.24).add(1.0);
  let col: N = vertexColor().mul(pTone);
  col = mix(col, vec3(0.022), hDec.r.mul(0.86));
  col = mix(col, vec3(0.78, 0.56, 0.07), hDec.g);
  col = mix(col, vec3(0.145, 0.122, 0.098), hWear);
  col = mix(col, vec3(0.64, 0.66, 0.70), hDeep);
  col = col.mul(mix(vec3(1), vec3(0.40, 0.35, 0.29), hGrime));
  // Session 20 – damage on Gegner pods: soot per MESH (userData.scorch: 0 intact … 1 burnt, set from that engine side's health).
  // One pipeline for all Gegner as before – the value travels with the object. EVERY mesh that uses this material must define it.
  const hScorch = clamp(userDataN('scorch', 'float').mul(hMask.a.mul(0.7).add(0.55)), 0.0, 0.92);
  col = mix(col, vec3(0.018, 0.016, 0.015), hScorch);
  mat.aoNode = clamp(hMask.r, 0.18, 1.0);
  mat.colorNode = col.mul(hMask.r.mul(0.86).add(0.14));
  mat.roughnessNode = clamp(mix(mix(hMask.g.mul(0.24).add(0.22), hMask.g.mul(0.26).add(0.40), hWear), float(0.27), hDeep).add(hGrime.mul(0.34)).add(hScorch.mul(0.44)), 0.12, 1.0);
  mat.metalnessNode = mix(mix(float(0.22), float(0.08), hWear), float(0.94), hDeep).mul(oneMinus(hGrime.mul(0.28))).mul(oneMinus(hScorch.mul(0.72)));
  mat.normalNode = safeHullNormal(tex.normal, tuv, 0.88);
  mat.emissiveNode = vec3(1.0, 0.68, 0.28).mul(hDec.b.mul(0.9));
  mat.userData.shared = true;
  oppHullCache.set(texSize, mat);
  return mat;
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
/** Viewing a tapered jet from behind used to attenuate virtually its entire
 * surface. A hot column radiates through the gas, not just along its normals. */
function jetLight(t: N, angle: N, clock: N, core: boolean) {
  const eye = abs(dot(normalViewGeometry, positionViewDirection)).clamp();
  const column = eye.mul(0.63).add(core ? 0.42 : 0.29);
  const gas = sin(angle.mul(3).add(t.mul(12)).sub(clock.mul(16)))
    .add(cos(angle.mul(7).sub(t.mul(28)).add(clock.mul(24))).mul(0.43));
  const cell = t.mul(16.7).add(t.mul(t).mul(9.4)).add(gas.mul(0.41));
  const shock = pow(abs(sin(cell)), 5).mul(0.41).add(0.62);
  const thread = sin(angle.mul(11).add(t.mul(6)).add(gas.mul(2))).mul(0.085).add(0.91);
  const expansion = t.add(gas.mul(0.037).mul(t));
  const envelope = oneMinus(smoothstep(0.06, 0.99, expansion)).mul(oneMinus(t.mul(0.46)));
  const alpha = envelope.mul(column).mul(thread).mul(shock).mul(core ? 1.5 : 1.17);
  return { alpha, shock, white: oneMinus(smoothstep(0.02,0.71,t)).mul(shock) };
}

export function sharedOpponentFlameMaterial() {
  if (oppFlameCache) return oppFlameCache;
  const mat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const L = attribute('aLiv', 'vec3'); const t = oneMinus(L.y); const ang = L.x.mul(Math.PI * 2);
  const jet = jetLight(t, ang, podSharedTime, false);
  mat.colorNode = mix(vertexColor().rgb.mul(1.27), vec3(1.47, 1.31, 1.18), jet.white.mul(0.73));
  // Session 20 – a damaged engine side burns weaker and sputters: plume strength per MESH (userData.power, 1 = healthy).
  // EVERY mesh that uses this material must define it.
  mat.opacityNode = clamp(jet.alpha.mul(userDataN('power', 'float')), 0, 1);
  mat.forceSinglePass = true;
  mat.userData.shared = true;
  oppFlameCache = mat;
  return mat;
}

/** SINGLE shared GPU-animated energy-binder pipeline for ALL AI opponent pods. */
let oppBinderCache: THREE.MeshBasicNodeMaterial | null = null;
/** Session 14 – energy binder look shared by player and rivals: white-hot core, soft halo, two forked arcs that wander across the
 *  ribbon, 24 Hz random strobe and bright pulses racing from engine to engine. Returns [white amount, opacity]. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function boltLook(f: any, y: any, t: any): [any, any] {
  // Session 17: finer and several at once – a hair-thin core plus four thin arcs that wander independently across the ribbon and
  // flicker on and off on their own; bright pulses still race from engine to engine.
  const c = y.mul(2).sub(1), ac = oneMinus(abs(c));
  const core = pow(ac, 17.0).mul(0.92), halo = pow(ac, 2.9).mul(0.36);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let arcs: any = float(0.0);
  const A: [number, number, number, number, number][] = [[21, 33, 47, 58, 0.5], [17, -41, 61, 77, 0.62], [29, 52, 39, -66, 0.72], [13, -27, 71, 93, 0.8]];
  A.forEach(([f1, s1, f2, s2, amp], k) => {
    const wv = sin(f.mul(f1).add(t.mul(s1)).add(k * 1.7)).mul(amp * 0.7).add(sin(f.mul(f2).sub(t.mul(s2))).mul(amp * 0.3));
    const on = step(0.28, fract(sin(floorN(t.mul(17.0 + k * 3)).add(k * 7.1).mul(91.7)).mul(43758.5)));
    arcs = arcs.add(pow(oneMinus(clamp(abs(c.sub(wv)), 0.0, 1.0)), 48.0).mul(on));
  });
  const pulse = pow(sin(f.mul(9.0).sub(t.mul(24.0))).mul(0.5).add(0.5), 6.0).mul(0.8);
  const ends = smoothstep(0.0, 0.05, f).mul(ssInv(1.0, 0.95, f));
  return [clamp(core.add(arcs.mul(0.71)).mul(0.73), 0.0, 1.0), core.add(halo).add(arcs.mul(0.95)).mul(pulse.add(0.75)).mul(ends)];
}

export function sharedOpponentBinderMaterial() {
  if (oppBinderCache) return oppBinderCache;
  const mat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const vUv = uv(); const f = vUv.x; const env = sin(f.mul(Math.PI));
  const jigY = sin(podSharedTime.mul(36.0).add(f.mul(14.0))).mul(0.26).add(sin(podSharedTime.mul(71.0).sub(f.mul(31.0))).mul(0.1));
  const jigZ = cos(podSharedTime.mul(27.0).add(f.mul(11.0))).mul(0.16);
  mat.positionNode = positionLocal.add(vec3(0.0, env.mul(float(0.16).add(jigY)), env.mul(jigZ)));
  const [wh, al] = boltLook(f, vUv.y, podSharedTime);
  mat.colorNode = mix(vertexColor(), vec3(1), wh).mul(1.55);
  mat.opacityNode = clamp(al.mul(0.95), 0.0, 1.0);
  mat.userData.shared = true;
  oppBinderCache = mat;
  return mat;
}

/* ---------------------------------- shared (colour independent) ---------------------------------- */
const sharedCache = new Map<number, Partial<Record<MatKey, THREE.Material>>>();
const suitCache = new Map<string, THREE.MeshStandardMaterial>();

function rep<T extends THREE.Texture>(t: T, rx: number, ry: number): T {
  const c = t.clone() as T; c.repeat.set(rx, ry); c.needsUpdate = true; return c;
}
export function sharedPodMaterials(_texSize: number) {
  // Secondary PBR textures are resolution-independent: share one material/texture/bind-group set across hero (2048) & rivals (1024).
  const hit = sharedCache.get(0); if (hit) return hit;
  const mt = metalTextures(), it = interiorTextures(), br = braidTextures(), cb = carbonTextures(), hz = hazardTextures(), lt = leatherTextures();
  const m: Partial<Record<MatKey, THREE.Material>> = {
    chrome: new THREE.MeshStandardMaterial({ color: '#e6ebf2', map: rep(mt.brushed.map, 2, 2), roughnessMap: rep(mt.brushed.rough, 2, 2), normalMap: rep(mt.brushed.normal, 2, 2), normalScale: new THREE.Vector2(0.18, 0.18), metalness: 0.98, roughness: 0.24, envMapIntensity: 1.32 }),
    steel: new THREE.MeshStandardMaterial({ color: '#9aa0aa', map: rep(mt.brushed.map, 3, 3), roughnessMap: rep(mt.brushed.rough, 3, 3), normalMap: rep(mt.brushed.normal, 3, 3), normalScale: new THREE.Vector2(0.46, 0.46), metalness: 0.92, roughness: 0.56, envMapIntensity: 1.18 }),
    dark: new THREE.MeshStandardMaterial({ color: '#2b2f38', map: rep(mt.cast.map, 3, 3), roughnessMap: rep(mt.cast.rough, 3, 3), normalMap: rep(mt.cast.normal, 3, 3), normalScale: new THREE.Vector2(0.62, 0.62), metalness: 0.80, roughness: 0.68, envMapIntensity: 1.02 }),
    copper: new THREE.MeshStandardMaterial({ color: '#d48752', map: rep(mt.copper.map, 2, 2), roughnessMap: rep(mt.copper.rough, 2, 2), normalMap: rep(mt.copper.normal, 2, 2), normalScale: new THREE.Vector2(0.38, 0.38), metalness: 0.95, roughness: 0.48, envMapIntensity: 1.24 }),
    rubber: new THREE.MeshStandardMaterial({ color: '#202126', map: rep(br.map, 26, 6), roughnessMap: rep(br.rough, 26, 6), normalMap: rep(br.normal, 26, 6), normalScale: new THREE.Vector2(0.95, 0.95), metalness: 0.18, roughness: 0.88, envMapIntensity: 0.85 }),
    carbon: new THREE.MeshPhysicalMaterial({ map: rep(cb.map, 4, 4), roughnessMap: rep(cb.rough, 4, 4), normalMap: rep(cb.normal, 4, 4), normalScale: new THREE.Vector2(0.48, 0.48), metalness: 0.22, roughness: 0.62, clearcoat: 0.58, clearcoatRoughness: 0.22, envMapIntensity: 1.15 }),
    interior: new THREE.MeshStandardMaterial({ map: it.map, emissiveMap: it.emissive, normalMap: it.normal, normalScale: new THREE.Vector2(0.68, 0.68), roughnessMap: it.rough, emissive: '#ffffff', emissiveIntensity: 0.92, roughness: 1.0, metalness: 0.14, side: THREE.DoubleSide }),
    leather: new THREE.MeshStandardMaterial({ color: '#ffffff', map: rep(lt.map, 3, 3), roughnessMap: rep(lt.rough, 3, 3), normalMap: rep(lt.normal, 3, 3), normalScale: new THREE.Vector2(0.65, 0.65), roughness: 0.96, metalness: 0.0, envMapIntensity: 0.65 }),
    visor: new THREE.MeshPhysicalMaterial({ color: '#0c1824', metalness: 0.88, roughness: 0.08, clearcoat: 1.0, clearcoatRoughness: 0.04, iridescence: 0.28, iridescenceIOR: 1.35, envMapIntensity: 1.45 }),
    hazard: new THREE.MeshStandardMaterial({ map: rep(hz.map, 4, 4), roughnessMap: rep(hz.rough, 4, 4), normalMap: rep(hz.normal, 4, 4), normalScale: new THREE.Vector2(0.45, 0.45), roughness: 0.95, metalness: 0.24, envMapIntensity: 0.9 }),
  };
  for (const mat of Object.values(m)) mat!.userData.shared = true;
  sharedCache.set(0, m);
  return m;
}

/** All canopy tints share the shader; only colour, opacity, metalness and roughness vary. */
const CANOPY: [string, number, number, number][] & { length: typeof styleChoices.canopy.length } = [
  ['#9fd4ff', 0.28, 0.1, 0.12], ['#20262e', 0.62, 0.2, 0.16], ['#ffab3d', 0.42, 0.15, 0.12],
  ['#dfe9f2', 0.86, 1.0, 0.05], ['#13cfeb', 0.65, 0.62, 0.095], ['#8b41c6', 0.61, 0.42, 0.13],
  ['#1eb999', 0.63, 0.37, 0.108], ['#bb1736', 0.71, 0.54, 0.104], ['#ffcb64', 0.78, 0.91, 0.069],
  ['#d86f46', 0.75, 0.82, 0.124], ['#12376c', 0.81, 0.48, 0.084], ['#b4f8de', 0.49, 0.56, 0.157],
];
const canopyCache: (THREE.MeshPhysicalMaterial | undefined)[] = [];
export function canopyGlass(tint: number) {
  const i = Math.max(0, Math.min(CANOPY.length - 1, Math.round(tint) || 0));
  let m = canopyCache[i];
  if (!m) {
    const [color, opacity, metalness, roughness] = CANOPY[i];
    m = new THREE.MeshPhysicalMaterial({ color, metalness, roughness: roughness * 0.82, clearcoat: 1.0, clearcoatRoughness: 0.05, ior: 1.52, reflectivity: 0.92, transparent: true, opacity, envMapIntensity: i === 3 ? 1.7 : 1.38, side: THREE.DoubleSide, depthWrite: false });
    m.userData.shared = true; canopyCache[i] = m;
  }
  return m;
}

export function suitMaterial(color: string) {
  let m = suitCache.get(color);
  if (!m) {
    const fb = fabricTextures();
    m = new THREE.MeshStandardMaterial({ color, map: fb.map, normalMap: fb.normal, normalScale: new THREE.Vector2(0.45, 0.45), roughnessMap: fb.rough, roughness: 0.96, metalness: 0.04, envMapIntensity: 0.58 });
    m.userData.shared = true; suitCache.set(color, m);
  }
  return m;
}
/** Session 20: skin tone per pilot (`PilotDef.skin`) – cached per colour like the suits, same shader for all. */
const skinCache = new Map<string, THREE.MeshStandardMaterial>();
export function skinMaterial(color: string) {
  let m = skinCache.get(color);
  if (!m) {
    const sk = skinTextures();
    m = new THREE.MeshStandardMaterial({ color, normalMap: sk.normal, normalScale: new THREE.Vector2(0.28, 0.28), roughnessMap: sk.rough, roughness: 0.94, metalness: 0.0, envMapIntensity: 0.52 });
    m.userData.shared = true; skinCache.set(color, m);
  }
  return m;
}

/* ------------------------------------- hero player exhaust, binder & flex cables ------------------------------------- */
export interface FxU {
  uColor: { value: THREE.Color }; uTime: { value: number }; uPower: { value: number };
  uLift?: { value: THREE.Vector2 }; uMotorL?: { value: THREE.Matrix4 }; uMotorR?: { value: THREE.Matrix4 };
}

export function flameMaterial(color: THREE.Color, core: boolean) {
  const mat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const u = { uColor: uniform(color.clone()), uTime: uniform(0), uPower: uniform(1) };
  const L = attribute('aLiv', 'vec3'); const t = oneMinus(L.y);
  const ang = L.x.mul(Math.PI * 2);
  const jet = jetLight(t, ang, u.uTime, core);
  mat.colorNode = mix(u.uColor.mul(core ? 1.59 : 1.18), vec3(1.65,1.51,1.33), jet.white.mul(core ? 0.89 : 0.18));
  mat.opacityNode = clamp(jet.alpha.mul(u.uPower), 0.0, 0.94);
  mat.forceSinglePass = true;
  mat.userData.u = u;
  return mat;
}

/** GPU-animated energy binder strictly pinned to both 6-DOF articulated engine banks (`uMotorL` / `uMotorR`). */
export function binderMaterial(color: THREE.Color) {
  const mat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const u = {
    uColor: uniform(color.clone()), uTime: uniform(0), uPower: uniform(1),
    uLift: uniform(new THREE.Vector2(0, 0)), uMotorL: uniform(new THREE.Matrix4()), uMotorR: uniform(new THREE.Matrix4()),
  };
  const vUv = uv(); const f = vUv.x; const env = sin(f.mul(Math.PI));
  const pL = u.uMotorL.mul(vec4(positionLocal, 1)).xyz;
  const pR = u.uMotorR.mul(vec4(positionLocal, 1)).xyz;
  const anchored = mix(pL, pR, f);
  const surge = clamp(u.uPower.sub(0.8), 0.0, 0.8).mul(0.45).add(1.0);
  const jigY = sin(u.uTime.mul(38.0).add(f.mul(14.0))).mul(0.27).add(sin(u.uTime.mul(67.0).sub(f.mul(29.0))).mul(0.13));
  const jigZ = cos(u.uTime.mul(29.0).add(f.mul(11.0))).mul(0.17);
  mat.positionNode = anchored.add(vec3(0.0, env.mul(float(0.18).add(jigY.mul(surge))), env.mul(jigZ.mul(surge))));
  const [wh, al] = boltLook(f, vUv.y, u.uTime);
  mat.colorNode = mix(u.uColor, vec3(1), wh).mul(1.8);
  mat.opacityNode = clamp(al.mul(u.uPower), 0.0, 1.0);
  mat.userData.u = u;
  return mat;
}

/** Flexible GPU control-cable material: rigidly pinned to cockpit winch (`aLiv.y = 0`) and 6-DOF engine pylon (`aLiv.y = 1`),
 *  with dynamic tension (taut on boost, slack on brake) and slipstream flutter along the free span. */
export function cableFlexMaterial() {
  const br = braidTextures();
  const mat = new THREE.MeshStandardNodeMaterial({ color: '#24262c', metalness: 0.28, roughness: 0.54, envMapIntensity: 1.05 });
  const uLift = uniform(new THREE.Vector2(0, 0));
  const uMotorL = uniform(new THREE.Matrix4()), uMotorR = uniform(new THREE.Matrix4());
  const uFlex = uniform(new THREE.Vector4(0, 0, 0, 0)); // x = sagDelta (+taut/-slack), y = flutterAmp, z = latWhip, w = time
  const L = attribute('aLiv', 'vec3'); // x = 0 (left) or 1 (right), y = 0 (cockpit anchor) .. 1 (engine pylon)
  const bUv = uv().mul(vec2(26.0, 6.0));
  const bCol = texture(br.map, bUv).r, bRgh = texture(br.rough, bUv).r;
  const collar = smoothstep(0.012, 0.04, abs(fract(L.y.mul(5).add(0.5)).sub(0.5))).oneMinus();
  const fitting = max(collar, L.z);
  mat.colorNode = mix(materialColor.mul(bCol.mul(0.85).add(0.35)), vec3(0.58, 0.41, 0.22), fitting);
  mat.metalnessNode = mix(float(0.36), float(0.92), fitting);
  mat.roughnessNode = mix(clamp(bRgh.mul(0.78), 0.28, 0.85), float(0.24), fitting);
  // Zero at both ferrules (w = 0 and w = 1); applied before homogeneous mix so cockpit viewScale projection stays exact.
  const env = L.y.mul(oneMinus(L.y)).mul(4.0);
  const ph = uFlex.w.mul(29.0).add(L.y.mul(9.5)).add(L.x.mul(2.1));
  const vibY = sin(ph).mul(0.7).add(sin(ph.mul(1.73)).mul(0.3)).mul(uFlex.y);
  const vibX = cos(ph.mul(0.83)).mul(uFlex.y.mul(0.65)).add(uFlex.z);
  const pFlex = positionLocal.add(vec3(vibX, uFlex.x.add(vibY), float(0)).mul(env));
  const mount = uniform(new THREE.Matrix4());
  const socket = mount.mul(vec4(pFlex, 1));
  const mL = uMotorL.mul(vec4(pFlex, 1)).xyz, mR = uMotorR.mul(vec4(pFlex, 1)).xyz;
  const motor = vec4(mix(mL, mR, L.x), 1);
  const span = mix(socket, motor, L.y);
  mat.positionNode = span.xyz.div(span.w);
  mat.userData.mount = mount;
  mat.normalNode = safeHullNormal(br.normal, bUv, 0.92);
  mat.userData.uLift = uLift;
  mat.userData.uMotorL = uMotorL;
  mat.userData.uMotorR = uMotorR;
  mat.userData.uFlex = uFlex;
  return mat;
}

/** Nozzle petals of every pod (player, rivals, hangar) share ONE heat-tempered Inconel/titanium material.
 *  Per-mesh `userData`: `open` (-0.15..1.1), `vecX` / `vecY` (2-axis thrust-vectoring deflection). */
let petalMat: THREE.MeshStandardNodeMaterial | null = null;
export function petalMaterial() {
  if (petalMat) return petalMat;
  const m = new THREE.MeshStandardNodeMaterial({ color: '#454952', metalness: 0.9, roughness: 0.34, envMapIntensity: 1.22, side: THREE.DoubleSide });
  const A = attribute('aPet', 'vec3'), open = userDataN('open', 'float');
  const vecX = userDataN('vecX', 'float'), vecY = userDataN('vecY', 'float');
  const t = clamp(A.z.mul(2.1), 0.0, 1.0);
  // Realistic heat-tempered titanium/Inconel tint: gunmetal root -> straw bronze -> violet-blue -> sooty tip
  const streak = sin(positionLocal.x.mul(38).add(positionLocal.y.mul(38))).mul(0.06).add(1.0);
  let tc: N = mix(vec3(0.28, 0.30, 0.34), vec3(0.42, 0.31, 0.21), smoothstep(0.08, 0.38, t));
  tc = mix(tc, vec3(0.23, 0.24, 0.38), smoothstep(0.38, 0.72, t));
  tc = mix(tc, vec3(0.11, 0.10, 0.11), smoothstep(0.72, 1.0, t));
  m.colorNode = tc.mul(streak);
  m.roughnessNode = clamp(mix(float(0.28), float(0.54), smoothstep(0.45, 1.0, t)).add(streak.sub(1.0).mul(0.9)), 0.2, 0.72);
  m.metalnessNode = mix(float(0.92), float(0.72), smoothstep(0.7, 1.0, t));
  // Radial iris flare + 2-axis thrust vectoring + subtle axial hinge-arc pullback so feathers don't stretch
  const pullZ = abs(open).mul(0.14);
  m.positionNode = positionLocal.add(vec3(A.x.mul(open).add(vecX), A.y.mul(open).add(vecY), pullZ).mul(A.z));
  // Inner exhaust-facing petal face glows molten cherry-orange; outer face stays readable heat-tempered Inconel.
  const radDot = dot(TSL.normalLocal, vec3(A.x, A.y, 0.0));
  const inner = mix(float(0.26), float(1.0), ssInv(0.35, -0.25, radDot));
  const glowT = clamp(max(open.sub(0.12), float(0)).mul(t), 0.0, 1.1);
  m.emissiveNode = mix(vec3(0.68, 0.075, 0.006), vec3(1.22, 0.34, 0.03), glowT).mul(pow(glowT, float(1.85))).mul(inner).mul(0.72);
  m.userData.shared = true; petalMat = m;
  return m;
}

/** SINGLE shared GPU-animated metallic material for all 6 live engine mechanisms (`buildEngineMech`).
 *  Every mesh using it must define `userData.{mSpin, mPhase, mBoost, mHeat, mFlap, mSteer, mSide}`. */
let mechMat: THREE.MeshStandardNodeMaterial | null = null;
export function mechMaterial() {
  if (mechMat) return mechMat;
  const mt = metalTextures();
  const m = new THREE.MeshStandardNodeMaterial({ vertexColors: true, metalness: 0.9, roughness: 0.34, envMapIntensity: 1.24 });
  const mSpin = userDataN('mSpin', 'float'), mPhase = userDataN('mPhase', 'float');
  const mBoost = userDataN('mBoost', 'float'), mHeat = userDataN('mHeat', 'float');
  const mFlap = userDataN('mFlap', 'float'), mSteer = userDataN('mSteer', 'float'), mSide = userDataN('mSide', 'float');
  const rotAxis = (v: N, k: N, ang: N) => {
    const c = cos(ang), s = sin(ang);
    return v.mul(c).add(cross(k, v).mul(s)).add(k.mul(dot(k, v).mul(oneMinus(c))));
  };
  m.positionNode = Fn(() => {
    const mc = attribute('aMech', 'vec4'), ax = attribute('aAxis', 'vec4');
    const kind = mc.x, piv = mc.yzw, dir = ax.xyz, param = ax.w;
    const rel = positionLocal.sub(piv);
    const n0 = TSL.normalLocal;
    const outP = vec3(positionLocal).toVar(), outN = vec3(n0).toVar();
    If(kind.lessThan(0.5), () => {
      // 0: counter-rotating turbine / compressor wheel
      const ang = mSpin.mul(param);
      outP.assign(piv.add(rotAxis(rel, dir, ang)));
      outN.assign(rotAxis(n0, dir, ang));
    }).ElseIf(kind.lessThan(1.5), () => {
      // 1: reciprocating shoulder hydraulic pump pistons
      outP.assign(positionLocal.add(dir.mul(sin(mPhase.add(param)))));
    }).ElseIf(kind.lessThan(2.5), () => {
      // 2: active thermal radiator gills (ripple open with heat/throttle/boost)
      const ang = clamp(mHeat.add(sin(mPhase.mul(0.22).add(param)).mul(0.06).mul(mHeat)), 0.0, 1.05).mul(0.64);
      outP.assign(piv.add(rotAxis(rel, dir, ang)));
      outN.assign(rotAxis(n0, dir, ang));
    }).ElseIf(kind.lessThan(3.5), () => {
      // 3: telescoping airbrake actuator rams (pinned at barrel, extend & swing toward curved flap)
      const isOut = step(0.0, dir.x.mul(mSide));
      const fa = mFlap.mul(mix(float(0.72), float(1.0), isOut));
      const ext = vec3(rel.x, rel.y, rel.z.mul(float(1.0).add(fa.mul(param))));
      const ang = dir.x.negate().mul(fa).mul(0.78);
      const up = vec3(0, 1, 0);
      outP.assign(piv.add(rotAxis(ext, up, ang)));
      outN.assign(rotAxis(n0, up, ang));
    }).ElseIf(kind.lessThan(4.5), () => {
      // 4: sliding afterburner/boost shroud collar & push-rods
      const radLen = max(length(rel.xy), float(0.001));
      const radOut = vec3(rel.x.div(radLen), rel.y.div(radLen), float(0)).mul(param.mul(mBoost));
      outP.assign(positionLocal.add(dir.mul(mBoost)).add(radOut));
    }).Else(() => {
      // 5: active rear-shoulder aero trim vanes
      const ang = mSteer.mul(0.42).add(param.mul(mFlap).mul(0.24));
      outP.assign(piv.add(rotAxis(rel, dir, ang)));
      outN.assign(rotAxis(n0, dir, ang));
    });
    TSL.normalLocal.assign(outN);
    return outP;
  })();
  const mUv = uv().mul(2.0);
  m.roughnessNode = clamp(texture(mt.brushed.rough, mUv).r.mul(0.55).add(0.14), 0.16, 0.62);
  m.normalNode = safeHullNormal(mt.brushed.normal, mUv, 0.32);
  m.userData.shared = true; mechMat = m;
  return m;
}
