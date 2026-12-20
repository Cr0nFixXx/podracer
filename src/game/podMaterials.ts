import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { braidNormal, carbonTexture, hazardTexture, hullTextures, interiorTextures } from './podTextures';
import type { MatKey } from './podKit';
import type { styleChoices } from './styleChoices';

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

/** Global shared animation clock for all opponent flames & energy binders (1 uniform update/frame). */
export const podSharedTime = uniform(0);

/** Pre-scaled derivative TBN for pod hulls (128× scale prevents float32 underflow; guards caps & silhouette edges). */
function safeHullNormal(nTex: THREE.Texture, tuv: N, scale: number) {
  const tsN = texture(nTex, tuv).xyz.mul(2).sub(1);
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
  /** Treffermarken: the last HIT_MARKS hits on this hull – xyz = where (mesh-local), w = strength 0..1 (0 = none) */
  uHits: { value: THREE.Vector4 }[];
}
/** hit marks a hull material remembers (ring buffer, the oldest one is overwritten) */
export const HIT_MARKS = 4;

/** Full hero hull material (player pod & Hangar showcase): 6 racing livery patterns, 3 paint finishes, chipped metal, scorch, heat glow & LEDs. */
export function hullMaterial(c1: string, c2: string, glow: string, livery: number, texSize: number, finish = 0, partColor: string = c2) {
  const tex = hullTextures(texSize);
  const mat = new THREE.MeshPhysicalNodeMaterial();
  const baseMet = finish === 1 ? 0.88 : finish === 2 ? 0.2 : 0.48;
  const baseRgh = finish === 1 ? 0.17 : finish === 2 ? 0.62 : 0.32;
  const baseCoat = finish === 1 ? 0.82 : finish === 2 ? 0.06 : 0.55;
  mat.color = new THREE.Color(c1); mat.metalness = baseMet; mat.roughness = baseRgh;
  mat.clearcoat = baseCoat; mat.clearcoatRoughness = finish === 2 ? 0.45 : 0.19; mat.envMapIntensity = finish === 1 ? 1.2 : 0.95;
  const u = {
    uPaint2: uniform(new THREE.Color(c2)), uPaint3: uniform(new THREE.Color(partColor)), uGlowCol: uniform(new THREE.Color(glow)), uWear: uniform(0.28),
    uScorch: uniform(0), uHeat: uniform(0), uGrime: uniform(0.75), uLivery: uniform(livery),
    uHits: Array.from({ length: HIT_MARKS }, () => uniform(new THREE.Vector4(0, 0, 0, 0))),
  };
  mat.userData.u = u;
  const L = attribute('aLiv', 'vec3'); const tuv = uv();
  const hMask = texture(tex.mask, tuv), hDec = texture(tex.decal, tuv);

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
  const scuffed = smoothstep(wt.sub(0.085), wt.add(0.055), hMask.b.add(brushNoise.mul(0.045)));
  const deepChip = smoothstep(0.75, 0.976, hMask.b.add(hDetail.mul(0.27))).mul(smoothstep(0.16, 0.58, hDetail.add(scuffed.mul(0.18))));
  const primer = mix(vec3(0.125, 0.105, 0.086), vec3(0.24, 0.212, 0.171), brushNoise.mul(0.35).add(0.5));
  let col = mix(materialColor, u.uPaint2, livM);
  col = mix(col, u.uPaint3, step(3.5, L.z)); // paint mode 4: the own colour of the add-on parts (2026-11-25)
  col = mix(col, vec3(0.021), hDec.r.mul(0.88).mul(oneMinus(scuffed.mul(0.34))));
  col = mix(col, vec3(0.78, 0.56, 0.07), hDec.g.mul(oneMinus(scuffed.mul(0.4))));
  col = mix(col, primer, scuffed.mul(0.86));
  col = mix(col, vec3(0.59, 0.605, 0.635), deepChip);
  const hGrime = clamp(hMask.a.mul(u.uGrime), 0.0, 1.0);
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
  const brushing = hDec.a.sub(0.5).mul(ssInv(32, 4, length(positionView)));
  mat.colorNode = col.mul(hMask.r.mul(0.96).add(0.04)).mul(brushing.mul(0.13).add(1));
  const enamelRough = materialRoughness.mul(hMask.g.mul(0.55).add(0.72));
  mat.roughnessNode = clamp(mix(mix(mix(enamelRough, hMask.g.mul(0.28).add(0.3), scuffed), float(0.35), deepChip).add(hGrime.mul(0.31)).add(hScorch.mul(0.42)).add(brushing.mul(0.07)).add(oil.mul(-0.13)), float(0.34), hBare), 0.1, 1.0);
  mat.metalnessNode = mix(mix(mix(materialMetalness, float(0.16), scuffed), float(0.95), deepChip).mul(oneMinus(hScorch.mul(0.7))).mul(oneMinus(hGrime.mul(0.25))).mul(oneMinus(oil.mul(0.38))), float(0.95), hBare);
  mat.clearcoatNode = float(baseCoat).mul(oneMinus(scuffed)).mul(oneMinus(deepChip)).mul(oneMinus(hGrime.mul(0.64))).mul(oneMinus(hScorch)).mul(oneMinus(hBare)).mul(oneMinus(oil));
  mat.clearcoatRoughnessNode = clamp(brushing.mul(0.2).add(mat.clearcoatRoughness).add(hGrime.mul(0.14)).add(scuffed.mul(0.19)), 0.085, 0.8);
  // A second copy of the panel atlas at 6.37x repeated every seam in the clear coat.
  // Leave the brushing in roughness and use the actual panel relief just once.
  const panelNormal = safeHullNormal(tex.normal, tuv, 0.77);
  mat.normalNode = panelNormal;
  mat.clearcoatNormalNode = normalize(mix(normalViewGeometry, panelNormal, 0.46));
  // Session 17 – heat glow as the overheating indicator: it starts dull red at the nozzle (a = 0) and creeps forward along the engine as
  // the heat rises; the local temperature fades towards the front, so the colour runs yellow-white → orange → dark red and only reaches the
  // binder mount faintly at the limit.
  const hT = clamp(u.uHeat.mul(1.3).sub(a.mul(1.45)), 0.0, 1.3);
  const hCol = mix(mix(vec3(0.5, 0.03, 0.0), vec3(1.0, 0.3, 0.04), smoothstep(0.1, 0.5, hT)), vec3(1.0, 0.88, 0.4), smoothstep(0.55, 1.05, hT));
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
export function sharedOpponentHullMaterial(texSize: number) {
  const hit = oppHullCache.get(texSize); if (hit) return hit;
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
  const tuv = uv();
  const hMask = texture(tex.mask, tuv), hDec = texture(tex.decal, tuv);
  const hDetail = texture(tex.normal, tuv).a, hWear = smoothstep(0.64, 0.79, hMask.b);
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
  mat.colorNode = col.mul(hMask.r.mul(0.96).add(0.04));
  mat.roughnessNode = clamp(mix(mix(hMask.g.mul(0.18).add(0.22), hMask.g.mul(0.26).add(0.28), hWear), float(0.34), hDeep).add(hGrime.mul(0.32)).add(hScorch.mul(0.42)), 0.14, 1.0);
  mat.metalnessNode = mix(mix(float(0.48), float(0.16), hWear), float(0.94), hDeep).mul(oneMinus(hGrime.mul(0.28))).mul(oneMinus(hScorch.mul(0.7)));
  mat.normalNode = safeHullNormal(tex.normal, tuv, 0.61);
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
/**
 * Supersonic exhaust plume shader with pinch-responsive Mach shock diamonds.
 * `pinch` (0 wide soft idle .. 1 razor-tight contracted boost): tightens shock-diamond frequency,
 * sharpens contrast, and intensifies the focused white-hot throat without blowing out bloom.
 */
function jetLight(t: N, angle: N, clock: N, core: boolean, pinch: N) {
  const eye = abs(dot(normalViewGeometry, positionViewDirection)).clamp();
  const column = eye.mul(mix(0.56, 0.72, pinch)).add(core ? 0.44 : 0.28);
  const flowSpd = mix(14.0, 34.0, pinch);
  const gas = sin(angle.mul(3.0).add(t.mul(14.0)).sub(clock.mul(flowSpd)))
    .add(cos(angle.mul(7.0).sub(t.mul(30.0)).add(clock.mul(flowSpd.mul(1.45)))).mul(0.42));
  const freq = mix(float(12.5), float(26.5), pinch);
  const cell = t.mul(freq).add(t.mul(t).mul(mix(5.0, 12.0, pinch))).sub(clock.mul(mix(8.0, 22.0, pinch))).add(gas.mul(mix(0.55, 0.24, pinch)));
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
  const jet = jetLight(t, ang, podSharedTime, false, pinch);
  mat.colorNode = mix(vertexColor().rgb.mul(1.22), vec3(1.42, 1.32, 1.22), jet.white.mul(0.68));
  // Every rival plume mesh must define `power` and `pinch` (plus `gimbal` for optional steering vector).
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

/**
 * Multi-layer crackling plasma coupling shared by hero and rivals:
 * razor-thin white-hot core filament, 5 quantized jagged lightning forks (distinct per crossed plane),
 * dual counter-propagating surge pulses, hot coupler-end corona flares, and restrained ionization sheath.
 * Returns [whiteAmount, alpha].
 */
function boltLook(f: N, y: N, t: N, plane: N, boost: N, instability: N): [N, N] {
  const c = y.mul(2.0).sub(1.0);
  const ac = clamp(oneMinus(abs(c)), 0.0, 1.0);
  const cf = clamp(f, 0.001, 0.999);
  const env = pow(max(sin(cf.mul(Math.PI)), float(0.0)), 0.68);
  const seed = plane.mul(19.37);
  const qtCore = floorN(t.mul(34.0)).mul(0.61).add(seed);
  const coreJitter = triWave(f.mul(4.5).add(qtCore)).mul(0.055)
    .add(triWave(f.mul(11.0).sub(t.mul(9.0)).add(seed)).mul(0.028))
    .mul(env)
    .mul(float(1.0).sub(boost.mul(0.35)).add(instability.mul(1.15)));
  const coreDist = clamp(oneMinus(abs(c.sub(coreJitter))), 0.0, 1.0);
  const core = pow(coreDist, mix(float(24.0), float(34.0), boost)).mul(mix(0.95, 1.15, boost));
  const sheath = pow(ac, mix(float(4.8), float(6.2), boost)).mul(0.24);

  // 5 independent jagged arcs: 3 tight rapid plasma whips + 2 wider erratic outer fork discharges.
  const spread = float(1.0).add(instability.mul(0.62)).add(boost.mul(0.18));
  let arcs: N = float(0.0);
  const specs: [number, number, number, number, number, number, number][] = [
    [3.1, 24, 9.7, 51, 0.34, 0.22, 62],
    [4.3, 31, 13.1, -63, 0.44, 0.28, 66],
    [5.7, 27, 16.3, 74, 0.54, 0.34, 72],
    [2.3, 19, 19.7, -88, 0.72, 0.52, 78],
    [6.9, 37, 23.3, 97, 0.84, 0.62, 84],
  ];
  specs.forEach(([f1, rate, f2, s2, amp, gate, sharp], k) => {
    const qt = floorN(t.mul(rate)).add(k * 13.7).add(seed);
    const ph = hash1(qt).mul(6.283);
    const zig = triWave(f.mul(f1).add(ph)).mul(0.62)
      .add(triWave(f.mul(f2).sub(t.mul(s2 * 0.14)).add(ph.mul(1.7))).mul(0.38));
    const offset = zig.mul(amp).mul(spread).mul(env);
    const dynGate = clamp(float(gate).sub(boost.mul(0.14)).sub(instability.mul(0.12)), 0.08, 0.82);
    const on = step(dynGate, hash1(qt.mul(1.37).add(k * 5.1)));
    const dist = clamp(oneMinus(abs(c.sub(offset))), 0.0, 1.0);
    arcs = arcs.add(pow(dist, sharp).mul(on).mul(k < 3 ? 0.92 : 0.72));
  });

  // Dual counter-propagating plasma packets racing L->R and R->L between couplers.
  const spd = mix(float(3.6), float(6.8), boost);
  const pFwd = pow(max(sin(f.mul(9.4).sub(t.mul(spd)).mul(3.14159)), float(0.0)), 8.0);
  const pRev = pow(max(sin(f.mul(7.6).add(t.mul(spd.mul(1.18))).add(seed)), float(0.0)), 10.0);
  const pulse = float(0.74).add(pFwd.mul(0.55)).add(pRev.mul(0.42)).add(boost.mul(0.24));

  // Localized corona flares anchored right where the plasma leaps out of each coupler sphere.
  const endFlare = pow(oneMinus(cf), 11.0).add(pow(cf, 11.0)).mul(pow(ac, 4.0)).mul(0.85);
  const ends = smoothstep(0.0, 0.03, f).mul(ssInv(1.0, 0.97, f));

  // Sporadic voltage sputter dips on damaged engines (never cuts the binder completely dark).
  const sputter = mix(float(1.0), float(0.38).add(step(0.22, hash1(floorN(t.mul(23.0)).add(seed))).mul(0.62)), instability);
  const white = clamp(core.mul(0.88).add(arcs.mul(0.68)).add(endFlare.mul(0.62)), 0.0, 1.0);
  const alpha = core.add(sheath).add(arcs.mul(0.95)).mul(pulse).mul(ends).add(endFlare).mul(sputter);
  return [white, alpha];
}

export function sharedOpponentBinderMaterial() {
  if (oppBinderCache) return oppBinderCache;
  const mat = new THREE.MeshBasicNodeMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const vUv = uv(); const f = vUv.x; const plane = attribute('aPlane', 'float');
  const env = pow(max(sin(clamp(f, 0.001, 0.999).mul(Math.PI)), float(0.0)), 0.72);
  const qt = floorN(podSharedTime.mul(28.0)).mul(0.73).add(plane.mul(5.1));
  const jigY = triWave(f.mul(3.4).add(qt)).mul(0.16).add(sin(podSharedTime.mul(58.0).sub(f.mul(24.0))).mul(0.05));
  const jigZ = triWave(f.mul(4.1).sub(qt.mul(1.2))).mul(0.11);
  mat.positionNode = positionLocal.add(vec3(0.0, env.mul(float(0.08).add(jigY)), env.mul(jigZ)));
  const [wh, al] = boltLook(f, vUv.y, podSharedTime, plane, float(0.2), float(0.0));
  mat.colorNode = mix(vertexColor().mul(1.12), vec3(1.16, 1.18, 1.24), wh).mul(1.58);
  mat.opacityNode = clamp(al.mul(0.95), 0.0, 1.0);
  mat.userData.shared = true;
  oppBinderCache = mat;
  return mat;
}

/* ---------------------------------- shared (colour independent) ---------------------------------- */
const sharedCache = new Map<number, Partial<Record<MatKey, THREE.Material>>>();
const suitCache = new Map<string, THREE.MeshStandardMaterial>();

export function sharedPodMaterials(texSize: number) {
  const hit = sharedCache.get(texSize); if (hit) return hit;
  const t = hullTextures(texSize); const it = interiorTextures();
  const braid = braidNormal().clone(); braid.repeat.set(26, 6); braid.needsUpdate = true;
  const carbon = carbonTexture().clone(); carbon.repeat.set(3, 3); carbon.needsUpdate = true;
  const hazard = hazardTexture().clone(); hazard.repeat.set(5, 5); hazard.needsUpdate = true;
  const m: Partial<Record<MatKey, THREE.Material>> = {
    chrome: new THREE.MeshStandardMaterial({ color: '#e2e6ec', metalness: 0.96, roughness: 0.17, envMapIntensity: 1.12, normalMap: t.normal, normalScale: new THREE.Vector2(0.13, 0.13) }),
    steel: new THREE.MeshStandardMaterial({ color: '#8d929b', metalness: 0.9, roughness: 0.42, roughnessMap: t.mask, envMapIntensity: 1.08, normalMap: t.normal, normalScale: new THREE.Vector2(0.34, 0.34) }),
    dark: new THREE.MeshStandardMaterial({ color: '#202228', metalness: 0.76, roughness: 0.56, roughnessMap: t.mask, envMapIntensity: 0.94, normalMap: t.normal, normalScale: new THREE.Vector2(0.42, 0.42) }),
    copper: new THREE.MeshStandardMaterial({ color: '#b9713d', metalness: 0.95, roughness: 0.31, envMapIntensity: 1.08, normalMap: t.normal, normalScale: new THREE.Vector2(0.25, 0.25) }),
    rubber: new THREE.MeshStandardMaterial({ color: '#151517', metalness: 0.08, roughness: 0.65, normalMap: braid, normalScale: new THREE.Vector2(0.7, 0.7) }),
    carbon: new THREE.MeshStandardMaterial({ map: carbon, metalness: 0.27, roughness: 0.39, envMapIntensity: 1.04 }),
    interior: new THREE.MeshStandardMaterial({ map: it.map, emissiveMap: it.emissive, emissive: '#ffffff', emissiveIntensity: 0.85, roughness: 0.72, metalness: 0.1, side: THREE.DoubleSide }),
    leather: new THREE.MeshStandardMaterial({ color: '#4a3226', roughness: 0.74, metalness: 0.0 }),
    visor: new THREE.MeshStandardMaterial({ color: '#0e1a24', metalness: 0.92, roughness: 0.14, envMapIntensity: 1.25 }),
    hazard: new THREE.MeshStandardMaterial({ map: hazard, roughness: 0.52, metalness: 0.22 }),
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
  uPinch?: { value: number };
  uLift?: { value: THREE.Vector2 }; uBankL?: { value: THREE.Matrix4 }; uBankR?: { value: THREE.Matrix4 };
  uBoost?: { value: number }; uInstability?: { value: number }; uShift?: { value: number };
}

export function flameMaterial(color: THREE.Color, core: boolean) {
  const mat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const u = { uColor: uniform(color.clone()), uTime: uniform(0), uPower: uniform(1), uPinch: uniform(0.2) };
  const L = attribute('aLiv', 'vec3'); const t = oneMinus(L.y);
  const ang = L.x.mul(Math.PI * 2);
  // Subtle supersonic helical flutter & breathing toward the tail (strictly zero at nozzle throat t = 0).
  const flutter = pow(t, 1.35).mul(mix(0.032, 0.018, u.uPinch));
  const fx = sin(u.uTime.mul(42.0).sub(t.mul(14.0))).mul(flutter);
  const fy = cos(u.uTime.mul(37.0).sub(t.mul(11.0))).mul(flutter);
  // Subtle radial standing shock-diamond pinch bulge along the plume when contracted under high thrust.
  const bulge = float(1.0).add(sin(t.mul(mix(12.0, 24.0, u.uPinch)).sub(u.uTime.mul(16.0))).mul(u.uPinch).mul(t.mul(oneMinus(t))).mul(0.22));
  mat.positionNode = vec3(positionLocal.x.mul(bulge).add(fx), positionLocal.y.mul(bulge).add(fy), positionLocal.z);
  const jet = jetLight(t, ang, u.uTime, core, u.uPinch);
  const hotTip = mix(vec3(1.52, 1.44, 1.32), vec3(1.72, 1.66, 1.58), u.uPinch);
  mat.colorNode = mix(u.uColor.mul(core ? 1.52 : 1.16), hotTip, jet.white.mul(core ? 0.88 : 0.28));
  mat.opacityNode = clamp(jet.alpha.mul(u.uPower), 0.0, 0.94);
  mat.forceSinglePass = true;
  mat.userData.u = u;
  return mat;
}

/** GPU-animated energy binder anchored strictly to both rolling/yawing/staggering engine banks (`uBankL`/`uBankR`). */
export function binderMaterial(color: THREE.Color) {
  const mat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const u = {
    uColor: uniform(color.clone()), uTime: uniform(0), uPower: uniform(1),
    uLift: uniform(new THREE.Vector2(0, 0)),
    uBankL: uniform(new THREE.Matrix4()), uBankR: uniform(new THREE.Matrix4()),
    uBoost: uniform(0), uInstability: uniform(0),
  };
  const vUv = uv(); const f = vUv.x; const plane = attribute('aPlane', 'float');
  const env = pow(max(sin(clamp(f, 0.001, 0.999).mul(Math.PI)), float(0.0)), 0.72);
  const endA = u.uBankL.mul(vec4(positionLocal, 1.0)).xyz;
  const endB = u.uBankR.mul(vec4(positionLocal, 1.0)).xyz;
  const basePos = mix(endA, endB, f);
  const amp = float(1.0).sub(u.uBoost.mul(0.28)).add(u.uInstability.mul(0.85));
  const qt = floorN(u.uTime.mul(30.0)).mul(0.73).add(plane.mul(6.7));
  const jigY = triWave(f.mul(3.6).add(qt)).mul(0.18).add(sin(u.uTime.mul(64.0).sub(f.mul(27.0))).mul(0.055)).mul(amp);
  const jigZ = triWave(f.mul(4.3).sub(qt.mul(1.15))).mul(0.12).mul(amp);
  mat.positionNode = basePos.add(vec3(0.0, env.mul(float(0.09).add(jigY)), env.mul(jigZ)));
  const [wh, al] = boltLook(f, vUv.y, u.uTime, plane, u.uBoost, u.uInstability);
  // Calibrated peak luminance keeps the core razor-bright without blowing out bloom.
  mat.colorNode = mix(u.uColor.mul(1.15), vec3(1.18, 1.2, 1.28), wh).mul(mix(1.58, 1.92, u.uBoost));
  mat.opacityNode = clamp(al.mul(u.uPower), 0.0, 1.0);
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
  mat.normalNode = safeHullNormal(braid, uv().mul(vec2(26.0, 6.0)), 0.65);
  return mat;
}

/**
 * Shared convergent-nozzle petal material across player, rivals and hangar (1 pipeline for all 25 pods).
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
  const open = userDataN('open', 'float');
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
  const ember = mix(vec3(0.95, 0.26, 0.03), vec3(1.52, 0.78, 0.24), clamp(h.sub(0.35).mul(1.6), 0.0, 1.0));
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
let hwMat: THREE.MeshStandardNodeMaterial | null = null;
export function flapHardwareMaterial() {
  if (hwMat) return hwMat;
  const m = new THREE.MeshStandardNodeMaterial({ color: '#c4ccd6', metalness: 0.88, roughness: 0.3, envMapIntensity: 1.18 });
  const hf = attribute('aFlap', 'vec4');    // hx, hy, hz, signedGain
  const fp = attribute('aFlapPhi', 'vec2'); // phi, restPosY
  const kind = attribute('aLiv', 'vec3').z; // 0 dark, 1 steel, 2 chrome, 3 copper, 4 anodized brass/gold
  m.positionNode = TSL.Fn(() => {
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
    const theta = aHinge.w.mul(userDataN('flapAngle', 'float'));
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
