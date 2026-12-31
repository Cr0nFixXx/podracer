import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { COAT, coated } from './render/coat';
import { macroTexture } from './textures';
import { braidNormal, carbonTexture, hazardTexture, hullTextures, interiorTextures, millFinish, type HullTex } from './podTextures';
import type { MatKey } from './podKit';
import { RUBS, RUB_DEPTH } from './podScuffs';
import type { styleChoices } from './styleChoices';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const {
  userData: userDataN, floor: floorN, abs, attribute, clamp, cos, cross, dFdx, dFdy, dot, float, fract, frontFacing, fwidth, inverseSqrt, length,
  cameraProjectionMatrix, materialColor, materialMetalness, materialRoughness, max, min, mix, modelViewMatrix, viewportSize,
  normalView, normalViewGeometry, normalWorldGeometry, normalize, oneMinus, positionLocal, positionView, positionViewDirection, pow, select, sin, smoothstep, step, texture, uniform, uv, vec2, vec3, vec4, vertexColor, sign } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
const ssInv = (a: number, b: number, x: N) => oneMinus(smoothstep(b, a, x));
/** Share of the opening a flap at `phi` takes while the nose nods: the shader's side of `FlapServos.share` (rotor.ts). Flap, hinge parts and rams all read it. */
const flapShare = (phi: N): N => oneMinus(max(userDataN('flapTilt', 'float').mul(cos(phi)).negate(), 0));

/** Stroke of a hinged part: its angle carries what moves it (`markOf` in forge/cell.ts). The CPU side is `FlapServos.drive` (rotor.ts). */
const flapDrive = (phi: N): N => {
  const k = floorN(phi.div(20 * Math.PI).add(0.5)), open = userDataN('flapAngle', 'float'), way = userDataN('flapSteer', 'float'), lag = k.sub(7).mul(0.05), nod = flapShare(phi);
  const late = max(userDataN('flapRun', 'float').sub(lag.mul(1.05)), 0).div(max(oneMinus(lag), 0.1)).mul(nod), arm = userDataN('flapVane', 'float').mul(oneMinus(k.sub(3).mul(0.3)));
  return select(k.lessThan(0.5), open.mul(nod), select(k.lessThan(1.5), way, select(k.lessThan(2.5), max(way, open.mul(0.45)), select(k.lessThan(6.5), arm, late))));
};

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

/** Pre-scaled derivative TBN for pod hulls (128× scale prevents float32 underflow; guards caps & silhouette edges). */
function safeHullNormal(sample: N, tuv: N, scale: number | N) {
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
  /** Treffermarken: the last HIT_MARKS hits on this hull – xyz = where (mesh-local), w = strength 0..1 (0 = none) */
  uHits: { value: THREE.Vector4 }[];
  /** where something slid along this bank (podScuffs.ts, `Stripes`) */ uRubs: { value: THREE.Vector4 }[];
  /** light of the energy binder on the paint: xyz = its end on this bank (mesh-local), w = strength (0 = none), and its colour */ uArc: { value: THREE.Vector4 }; uArcCol: { value: THREE.Color };
}
/** hit marks a hull material remembers (ring buffer, the oldest one is overwritten) */
export const HIT_MARKS = 4;

/** Fresh grooves of a rail (podScuffs.ts). The pod slides past it, so they run level along the flight on whatever shape, each begins and ends somewhere else, and
 *  the harder the rub the closer they lie. `edge` = down to the primer, `metal` = bright steel. Noise in the space of the part: the mask map is far too coarse, on
 *  a curved sheet it bent the grooves and smeared them into brown patches (31.12.2026). Far away the finest ones fade out instead of flickering. */
function grooves(press: N) {
  const y = TSL.positionGeometry.y, z = TSL.positionGeometry.z, px = fwidth(y), fade = (f: number) => oneMinus(smoothstep(0.3, 1.0, px.mul(f)));
  const n = TSL.mx_noise_float(vec2(y.mul(31), z.mul(0.5).add(3.1))).mul(0.6).mul(fade(31).mul(0.6).add(0.4)).add(TSL.mx_noise_float(vec2(y.mul(118).add(9.7), z.mul(1.3))).mul(0.46).mul(fade(118)));
  const at = mix(float(0.40), float(-0.12), smoothstep(0.52, 0.97, press)), soft = px.mul(24).add(0.035), on = smoothstep(0.3, 0.42, press);
  return { edge: smoothstep(at.sub(soft).sub(0.05), at.sub(0.03), n).mul(on), metal: smoothstep(at, at.add(soft), n).mul(on) };
}

/** Layers of a painted hull (plan step 3B), the same for the player and for Gegner: enamel, primer, bare metal, dirt, soot. `aMask` marks the
 *  real edges, hollows and hot ends of the geometry; the atlas adds only what is too small to be modelled. */
function enamel(tex: HullTex, tuv: N, paint: N, o: { wear: N; grime: N; rough: N; metal: N; /** scraped along something here, 0 … 0.93 */ rubbed?: N }) {
  const G = attribute('aMask', 'vec4'), rim = G.x, pit = G.y, hot = G.z;
  /** 1 on the remade cells (`ALLOY.polished` on a painted part): their joints and hatches are real, so the paint is smooth and draws none of its own */
  const work = step(0.4, G.w).mul(step(G.w, 0.6)), even = max(step(0.6, G.w), work), rough0 = oneMinus(even), own = (k: number) => mix(float(1), float(k), even);
  const mask = texture(tex.mask, tuv), dec = texture(tex.decal, tuv), relief = texture(tex.normal, tuv);
  const cloud = texture(tex.mask, uv().mul(0.217).add(vec2(0.31, 0.17))); // the same map almost five times as large: where wear and dirt gather
  const streak = texture(tex.mask, uv().mul(vec2(1.63, 0.105)).add(vec2(0.13, 0.4))).a;                   // … and drawn out along the airflow
  const grain = dec.a.sub(0.5).mul(2);
  const use = rim.mul(o.wear.mul(0.85).add(0.6)).add(mask.b.mul(own(0.12).mul(0.4))).add(cloud.g.sub(0.4).mul(own(0.7).mul(0.75))).add(grain.mul(own(0.5).mul(0.15))).sub(pit.mul(0.3)), at = float(0.7).sub(o.wear.mul(0.2));
  // work paint (`PAINT.worn`): it springs off where something wears at it, along the edges of a sheet and where the airflow throws sand against it, in small
  // chips with sharp outlines. The open face of a sheet keeps its paint: until 31.12.2026 the coarsest noise alone (43 cm) decided there, and a white sheet
  // looked like camouflage. Noise in the space of the part instead of the map: the map carries the joints of the drawn panels and turned every chip into a brick
  const at3 = TSL.positionGeometry.mul(vec3(1, 1, 0.62)), n1 = TSL.mx_noise_float(at3.mul(2.3)), n2 = TSL.mx_noise_float(at3.mul(16.0).add(3.7)), n3 = TSL.mx_noise_float(at3.mul(52.0).add(9.1));
  const windward = clamp(TSL.normalGeometry.z, 0.0, 1.0), stress = min(rim.mul(rim).mul(1.15), 0.42).add(windward.mul(0.15)).add(n1.mul(0.17)).add(o.wear.mul(0.36)).sub(pit.mul(0.14));
  const flake = stress.add(n2.mul(0.26)).add(n3.mul(0.33)).add(grain.mul(0.08));
  // scratches: where a sheet has given way (softSkin.ts raises `rim` there) the grooves run down to the metal, drawn out along the way of the blow
  const line = texture(tex.mask, vec2(TSL.positionGeometry.x.add(TSL.positionGeometry.y.mul(0.71)).mul(2.3), TSL.positionGeometry.z.mul(0.042).add(0.37))).a, scored = smoothstep(0.86, 0.94, line.mul(0.52).add(rim.mul(0.74))).mul(work).mul(step(0.45, rim)), rail = o.rubbed ? grooves(o.rubbed.mul(work)) : null;
  const primer = max(mix(smoothstep(at, at.add(0.06), use), smoothstep(0.395, 0.408, flake), work), rail ? max(scored, rail.edge) : scored), bare = max(mix(smoothstep(at.add(0.11), at.add(0.2), use), smoothstep(0.435, 0.455, flake), work), scored);
  const dirt = clamp(mask.a.mul(o.grime).mul(own(0.16).mul(0.75)).add(pit.mul(0.9)).add(smoothstep(0.22, 0.62, cloud.a).mul(own(0.55).mul(0.24))).add(smoothstep(0.2, 0.6, streak).mul(own(0.2).mul(0.34))).add(rim.mul(0.1)), 0.0, 1.0);
  const soot = smoothstep(0.4, 1.1, hot.add(cloud.a.sub(0.35).mul(0.55))).mul(0.78);
  // enamel: uneven in tone, bleached where the sun stands on it
  const faded = paint.mul(mix(mix(float(0.82), float(0.94), even), mix(float(1.08), float(1.03), even), cloud.g)), grey = dot(faded, vec3(0.3, 0.59, 0.11));
  let c: N = mix(faded, vec3(grey).mul(1.12), clamp(normalWorldGeometry.y.mul(0.08).add(cloud.g.mul(0.12)).add(0.03), 0.0, 0.25));
  c = mix(c, mix(c, vec3(grey).mul(vec3(1.04, 1.0, 0.92)), 0.30).mul(n2.mul(0.10).add(n1.mul(0.12)).add(0.62)), work);
  c = mix(c, vec3(0.024), dec.r.mul(rough0).mul(0.74)); c = mix(c, vec3(0.78, 0.56, 0.07), dec.g.mul(rough0).mul(0.9));
  c = mix(c, mix(vec3(0.115, 0.108, 0.1), vec3(0.27, 0.255, 0.235), grain.mul(0.4).add(0.5)).mul(mix(vec3(1), vec3(1.02, 0.86, 0.66), work)), primer);
  c = mix(c, mix(vec3(0.57, 0.575, 0.58), mix(vec3(0.20, 0.186, 0.172), vec3(0.38, 0.374, 0.364), n3.mul(0.7).add(n2.mul(0.5)).add(0.5).clamp(0, 1)), work), bare);
  c = c.mul(mix(vec3(1), vec3(0.36, 0.31, 0.26), clamp(dirt.mul(mix(float(0.86), float(1.05), work)), 0.0, 1.0))); c = mix(c, vec3(0.03, 0.027, 0.025), soot);
  if (rail) c = mix(c, vec3(0.60, 0.605, 0.61).mul(n3.mul(0.16).add(0.94)), rail.metal); // (nothing has had time to rust or to settle there)
  const worn = rail ? rail.metal : float(0), rough = mix(mix(mix(o.rough.mul(mix(mask.g.mul(0.55).add(0.7), mask.g.mul(0.14).add(0.66), even)), float(0.6), primer).add(work.mul(oneMinus(primer)).mul(0.22)), float(0.33).add(grain.mul(0.06)).add(work.mul(0.16)), bare).add(dirt.mul(0.28)).add(soot.mul(0.35)), float(0.34), worn);
  const metal = mix(mix(mix(o.metal, float(0.05), primer), float(0.95), bare).mul(oneMinus(dirt.mul(0.35))).mul(oneMinus(soot.mul(0.8))), float(0.95), worn);
  return { colour: c, rough, metal, /** 1 = enamel with its gloss */ clean: oneMinus(primer).mul(oneMinus(dirt.mul(0.65))).mul(oneMinus(soot)).mul(oneMinus(work.mul(0.92))), ao: mix(mask.r, float(1), even.mul(0.85)).mul(oneMinus(pit.mul(0.45))), hollow: clamp(dirt.mul(0.6).add(pit.mul(0.6)), 0.0, 1.0), mask, dec, relief, /** 1 = drawn relief and lamps, 0 = smooth */ drawn: rough0, /** how deep the paint is gone, 0 … 1: the step at a chip catches the light (`chipped`) */ gone: primer.mul(0.55).add(bare.mul(0.45)).mul(work) };
}

/** The step at the rim of a chip: paint is almost a millimetre thick on a pod that has been painted over for years. Height from the screen, so it costs no
 *  further texture; beyond some metres it is thinner than a pixel and fades by itself. `normalViewGeometry`, never `normalView`: the normal is made of this. */
function chipped(normal: N, gone: N) {
  const dx = dFdx(positionView), dy = dFdy(positionView), Ng = normalViewGeometry, r1 = cross(dy, Ng), r2 = cross(Ng, dx), det = dot(dx, r1), h = gone.mul(-0.0008);
  const grad = r1.mul(dFdx(h)).add(r2.mul(dFdy(h))).mul(sign(det)), flat = max(abs(det), 1e-9), tilt = grad.div(flat), steep = length(tilt);
  return normalize(normal.sub(tilt.mul(min(float(0.55).div(max(steep, 1e-4)), 1))));
}

/** Full hero hull material (player pod & Hangar showcase): 6 racing livery patterns, 3 paint finishes, chipped metal, scorch, heat glow & LEDs. */
export function hullMaterial(c1: string, c2: string, glow: string, livery: number, texSize: number, finish = 0, partColor: string = c2, relief = true) {
  const tex = hullTextures(texSize);
  const mat = new THREE.MeshPhysicalNodeMaterial();
  const baseMet = finish === 1 ? 0.91 : finish === 2 ? 0.03 : 0.08;
  const baseRgh = finish === 1 ? 0.26 : finish === 2 ? 0.68 : 0.4;
  const baseCoat = finish === 1 ? 0.4 : finish === 2 ? 0.03 : 0.45;
  mat.color = new THREE.Color(c1); mat.metalness = baseMet; mat.roughness = baseRgh;
  mat.clearcoat = baseCoat; mat.clearcoatRoughness = finish === 2 ? 0.45 : 0.19; mat.envMapIntensity = finish === 1 ? 1.2 : 0.95;
  const u = {
    uPaint2: uniform(new THREE.Color(c2)), uPaint3: uniform(new THREE.Color(partColor)), uGlowCol: uniform(new THREE.Color(glow)), uWear: uniform(0.28),
    uScorch: uniform(0), uHeat: uniform(0), uGrime: uniform(0.75), uLivery: uniform(livery),
    uHits: Array.from({ length: HIT_MARKS }, () => uniform(new THREE.Vector4(0, 0, 0, 0))), uRubs: Array.from({ length: RUBS }, () => uniform(new THREE.Vector4(0, 1, 0, 0))),
    uArc: uniform(new THREE.Vector4(0, 0, 0, 0)), uArcCol: uniform(new THREE.Color(1, 1, 1)),
  };
  mat.userData.u = u;
  const L = attribute('aLiv', 'vec3'); const tuv = panelUV(tex.height, relief, true);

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

  // (paint mode 4: the own colour of the add-on parts, 2026-11-25)
  // scrapes: a rail stands upright, so it only reaches what faces outward, on the middle of a round barrel and all over a flat flank, and the edge an
  // angular body stands out with (`h.z`). What lies further in than `RUB_DEPTH` it never meets: a fin on the middle of the gondola keeps its paint
  let rubbed: N = float(0); const flank = attribute('normal', 'vec3').x;
  for (const h of u.uRubs) {
    const out = positionLocal.x.mul(sign(h.w)), faces = flank.mul(sign(h.w)), reach = max(smoothstep(0.74, 0.95, faces).mul(max(step(50.0, h.z), smoothstep(h.z.sub(RUB_DEPTH), h.z.sub(RUB_DEPTH - 0.12), out))), smoothstep(h.z.sub(0.15), h.z.sub(0.05), out).mul(smoothstep(0.12, 0.35, faces)));
    rubbed = max(rubbed, abs(h.w).mul(oneMinus(smoothstep(0.55, 1.0, abs(positionLocal.z.sub(h.x)).div(h.y)))).mul(reach).mul(step(0.0, out)));
  }
  const P = enamel(tex, tuv, mix(mix(materialColor, u.uPaint2, livM), u.uPaint3, step(3.5, L.z)), { wear: u.uWear, grime: u.uGrime, rough: materialRoughness, metal: materialMetalness, rubbed });
  const hMask = P.mask, hDec = P.dec;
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
  const paint = mix(mix(P.colour, vec3(0.02, 0.018, 0.016), hScorch), vec3(0.62, 0.62, 0.66), hBare).mul(oneMinus(hitPit.mul(0.7)));
  mat.aoNode = P.ao;
  const gloss = clamp(mix(P.rough.add(hScorch.mul(0.35)), float(0.34), hBare), 0.1, 1.0), metal = mix(P.metal.mul(oneMinus(hScorch.mul(0.7))), float(0.95), hBare);
  const w = coated({ colour: paint, rough: gloss, metal, hollow: P.hollow, noise: hMask.b });
  const painted = w.colour; mat.colorNode = painted; mat.roughnessNode = w.rough; mat.metalnessNode = w.metal;
  mat.clearcoatNode = float(baseCoat).mul(P.clean).mul(oneMinus(hScorch)).mul(oneMinus(hBare));
  mat.clearcoatRoughnessNode = clamp(hDec.a.sub(0.5).mul(0.2).add(mat.clearcoatRoughness).add(P.hollow.mul(0.2)), 0.085, 0.8);
  // The panel relief lies in the enamel, the clear coat flows over it.
  const panelNormal = chipped(safeHullNormal(P.relief, tuv, P.drawn.mul(0.74).add(0.08)), P.gone);
  mat.normalNode = panelNormal;
  mat.clearcoatNormalNode = normalize(mix(normalViewGeometry, panelNormal, 0.4));
  // Session 17 – heat glow as the overheating indicator: it starts dull red at the nozzle (a = 0) and creeps forward along the engine as
  // the heat rises; the local temperature fades towards the front, so the colour runs yellow-white → orange → dark red and only reaches the
  // binder mount faintly at the limit.
  const hT = clamp(u.uHeat.mul(1.3).sub(a.mul(1.45)), 0.0, 1.3);
  const hCol = mix(mix(vec3(0.5, 0.03, 0.0), vec3(1.0, 0.3, 0.04), smoothstep(0.1, 0.5, hT)), vec3(1.0, 0.88, 0.4), smoothstep(0.55, 1.05, hT));
  const hGlow = hCol.mul(smoothstep(0.0, 0.35, hT).mul(0.85).add(pow(hT, 3.0).mul(1.5))).mul(hMask.a.mul(0.35).add(0.65)).mul(mix(smoothstep(0.5, 1.0, u.uHeat).mul(0.28), float(1.0), P.drawn)); // (a remade cell glows at its bare metal; its paint keeps its colour while racing and warms up from half the limit on: blue sheets at the nozzle turned pink before)
  // the binder lights the flank it is fixed to: its colour on the colour of the paint, falling off with the square of the distance
  const toArc = u.uArc.xyz.sub(TSL.positionLocal), farArc = TSL.length(toArc), faceArc = clamp(TSL.dot(TSL.normalGeometry, toArc.div(max(farArc, 0.05))), 0.0, 1.0);
  const arcLight = u.uArcCol.mul(painted.xyz.mul(0.85).add(0.05)).mul(faceArc.mul(0.9).add(0.1)).mul(u.uArc.w).div(farArc.mul(farArc).mul(2.1).add(0.16));
  mat.emissiveNode = u.uGlowCol.mul(hDec.b.mul(P.drawn).mul(1.3)).add(hGlow).add(arcLight);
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
  const mat = new THREE.MeshStandardNodeMaterial(); // (no `vertexColors`: three would multiply the paint of `colorNode` by it once more, near Gegner were redder than far ones)
  mat.envMapIntensity = 0.92;
  // One shared draw rotates each radial scoop and its normal around its exact tangential
  // hinge axis `T = (cos phi, -sin phi, 0)` while preserving `floatingStack` vertical morphs.
  mat.positionNode = TSL.Fn(() => {
    const hf = attribute('aFlap', 'vec4');     // hx, hy, hz, signedGain
    const fp = attribute('aFlapPhi', 'vec2');  // phi, restPosY
    const active = abs(hf.w).greaterThan(0.0001);
    const morphY = positionLocal.y.sub(fp.y);
    const hy = hf.y.add(morphY);
    const p = vec3(positionLocal.x.sub(hf.x), fp.y.sub(hf.y), positionLocal.z.sub(hf.z));
    const theta = hf.w.mul(flapDrive(fp.x));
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
  const P = enamel(tex, tuv, vertexColor().rgb, { wear: float(0.3), grime: float(0.76), rough: float(0.42), metal: float(0.08) }), hMask = P.mask, hDec = P.dec;
  // Session 20 – damage on Gegner pods: soot per MESH (userData.scorch: 0 intact … 1 burnt, set from that engine side's health).
  // One pipeline for all Gegner as before – the value travels with the object. EVERY mesh that uses this material must define it.
  const hScorch = clamp(userDataN('scorch', 'float').mul(hMask.a.mul(0.7).add(0.55)), 0.0, 0.92);
  const w = coated({ colour: mix(P.colour, vec3(0.02, 0.018, 0.016), hScorch), rough: clamp(P.rough.add(hScorch.mul(0.35)), 0.14, 1.0), metal: P.metal.mul(oneMinus(hScorch.mul(0.7))), hollow: P.hollow, noise: hMask.b });
  mat.colorNode = w.colour; mat.roughnessNode = w.rough; mat.metalnessNode = w.metal;
  mat.aoNode = P.ao;
  mat.normalNode = safeHullNormal(P.relief, tuv, P.drawn.mul(0.63).add(0.07));
  mat.emissiveNode = vec3(1.0, 0.68, 0.28).mul(hDec.b.mul(P.drawn).mul(0.9));
  mat.userData.shared = true;
  oppHullCache.set(key, mat);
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
  // on the lip the cone is as wide as the opening, only behind it the thrust draws it together and out (issue 32)
  const local = attribute('aJet', 'vec3'), port = attribute('aPort', 'vec4'), gape = attribute('aGape', 'vec3');
  const aim = userDataN('aim', 'vec3'), reach = userDataN('reach', 'float'), off = smoothstep(0.0, 0.3, t);
  const radial = local.xy.mul(mix(float(1), mix(1.1, 0.59, pinch), off)).mul(gape.x.mul(userDataN('open', 'float')).div(port.y).mul(oneMinus(t)).add(1));
  const back = local.z.add(port.x).mul(mix(float(1), reach, smoothstep(0.0, 0.12, t))).sub(port.x);
  mat.positionNode = positionLocal.sub(local).add(vec3(radial, 0)).sub(aim.mul(back));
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
const dark: Finish = ['#23272e', 0.82, 0.8, 0.2]; // (a stronger grain made big black panels look like wood)
const copper: Finish = ['#c47c49', 0.97, 0.46, 0.27];

export function sharedPodMaterials(texSize: number) {
  const hit = sharedCache.get(texSize); if (hit) return hit;
  const t = millFinish(); const it = interiorTextures();
  /** `temper`: how readily this metal shows the colours of heat. EVERY mesh with one of these materials needs `userData.glow` (0 cold … 1 at its limit). */
  const alloy = ([color, metalness, roughness, scale]: Finish, second?: Finish, temper = 1) => {
    const mat = new THREE.MeshStandardNodeMaterial({ color, metalness, roughness, envMapIntensity: 1.08 });
    const other = second && attribute('aFinish', 'float').greaterThan(0.5);
    const tint = second ? select(other, TSL.color(second[0]), materialColor.rgb) : materialColor.rgb;
    const metal = second ? select(other, float(second[1]), materialMetalness) : materialMetalness;
    const rough = second ? select(other, float(second[2]), materialRoughness) : materialRoughness;
    const bump = second ? select(other, float(second[3]), float(scale)) : scale;
    const G = attribute('aMask', 'vec4'), rim = G.x, pit = G.y, hot = G.z, kind = G.w.mul(8.0);
    // One packed sample for all four properties. Oxidation clouds dull the
    // recesses without turning the entire cylinder into a uniform grey tube.
    const f = texture(t.finish, uv()), mirror = step(abs(kind.sub(6.0)), 0.5), clean = mix(f.a, float(1.0), mirror.mul(0.88).add(step(abs(kind.sub(7.0)), 0.5).mul(0.7))); // `clean`: oxide clouds, next to none on a mirror finish
    let own: N = tint; // alloys of single parts inside the shared draw (`ALLOY` in forge/stage.ts)
    for (const [id, r, g, b] of [[1, 0.6, 0.57, 0.53], [2, 0.8, 0.61, 0.3], [3, 0.3, 0.25, 0.225], [4, 0.27, 0.265, 0.26], [5, 0.12, 0.25, 0.36], [6, 0.79, 0.81, 0.84], [7, 0.092, 0.095, 0.102]]) own = mix(own, vec3(r, g, b), step(abs(kind.sub(id)), 0.5));
    // temper colours, from straw over bronze and violet to blue, scaled grey at the nozzle itself
    const q = hot.add(f.a.sub(0.6).mul(0.34)).mul(smoothstep(0.04, 0.18, hot)).mul(temper);
    let heat: N = mix(vec3(1), vec3(1.04, 0.85, 0.55), smoothstep(0.1, 0.28, q)); heat = mix(heat, vec3(0.76, 0.46, 0.46), smoothstep(0.28, 0.42, q)); heat = mix(heat, vec3(0.32, 0.42, 0.78), smoothstep(0.42, 0.58, q));
    heat = mix(heat, vec3(0.56, 0.62, 0.66), smoothstep(0.58, 0.74, q)); heat = mix(heat, vec3(0.36, 0.31, 0.28), smoothstep(0.74, 0.96, q));
    const dirt = clamp(pit.mul(0.85).add(oneMinus(clean).mul(0.12)), 0.0, 1.0);
    const c = mix(own.mul(mix(vec3(0.46,0.39,0.35), vec3(1.07,1.08,1.09), clean)).mul(heat).mul(rim.mul(0.45).add(1)), vec3(0.05, 0.043, 0.036), dirt.mul(0.72));
    const w = coated({ colour: c, rough: mix(clamp(rough.mul(f.g).add(oneMinus(clean).mul(0.097)).sub(rim.mul(0.12)).add(dirt.mul(0.34)), 0.13, 0.97), dirt.mul(0.3).add(0.085), mirror), metal: metal.mul(f.b).mul(oneMinus(dirt.mul(0.55))), hollow: pit, noise: f.a });
    mat.colorNode = w.colour; mat.roughnessNode = w.rough; mat.metalnessNode = w.metal;
    mat.aoNode = f.r.mul(oneMinus(pit.mul(0.4)));
    mat.normalNode = safeHullNormal(texture(t.normal, uv()), uv(), float(bump).mul(oneMinus(mirror.mul(0.9))));
    // black-body glow of the hot end under load
    const T = hot.mul(userDataN('glow', 'float')), body = mix(mix(vec3(0.5, 0.025, 0.0), vec3(1.0, 0.31, 0.05), smoothstep(0.3, 0.65, T)), vec3(1.0, 0.8, 0.46), smoothstep(0.68, 1.0, T));
    mat.emissiveNode = body.mul(smoothstep(0.16, 0.95, T).pow(2)).mul(1.1 * temper);
    return mat;
  };
  const braid = braidNormal().clone(); braid.repeat.set(26, 6); braid.needsUpdate = true;
  const carbon = carbonTexture().clone(); carbon.repeat.set(3, 3); carbon.needsUpdate = true;
  const hazard = hazardTexture().clone(); hazard.repeat.set(5, 5); hazard.needsUpdate = true;
  const m: MaterialSet = {
    chrome: alloy(chrome), steel: alloy(steel), dark: alloy(dark, undefined, 0.5), copper: alloy(copper, undefined, 0.7),
    castAlloy: alloy(steel, dark), trimAlloy: alloy(copper, chrome),
    rubber: new THREE.MeshStandardMaterial({ color: '#151517', metalness: 0.08, roughness: 0.65, normalMap: braid, normalScale: new THREE.Vector2(0.7, 0.7) }),
    carbon: new THREE.MeshStandardMaterial({ map: carbon, bumpMap: carbon, bumpScale: 0.034, metalness: 0.27, roughness: 0.39, envMapIntensity: 1.04 }),
    // brighter than its texture: the tubs used to be black holes round the instruments
    interior: new THREE.MeshStandardMaterial({ color: new THREE.Color(2.3, 2.25, 2.2), map: it.map, normalMap: it.normal, normalScale: new THREE.Vector2(0.54, 0.54), emissiveMap: it.emissive, emissive: '#ffffff', emissiveIntensity: 0.85, roughness: 0.72, metalness: 0.1, side: THREE.DoubleSide }),
    leather: new THREE.MeshStandardMaterial({ color: '#53372b', roughness: 0.82, metalness: 0.0, bumpMap: t.finish, bumpScale: 0.018 }),
    visor: new THREE.MeshStandardMaterial({ color: '#0e1a24', metalness: 0.92, roughness: 0.14, envMapIntensity: 1.25 }),
    hazard: new THREE.MeshStandardMaterial({ map: hazard, roughnessMap: t.finish, roughness: 0.81, metalness: 0.22 }),
  };
  for (const mat of Object.values(m)) mat!.userData.shared = true;
  sharedCache.set(texSize, m);
  return m;
}

/** Light in a cabin: the instruments and their warnings shine on everything round them. The player's cockpit gets copies of the shared
 *  materials for it, so the scene needs no further lamp. `at` = where the light stands (body space), `glow` = its colour times strength. */
export function cabinMaterials(shared: Record<string, THREE.Material>) {
  const at = uniform(new THREE.Vector3()), glow = uniform(new THREE.Color(0, 0, 0)), to = at.sub(TSL.positionLocal), d = length(to).add(0.001).toVar(), face = max(dot(TSL.normalLocal, to.div(d)), 0).mul(0.82).add(0.18), light = glow.mul(face).div(d.mul(d).mul(7).add(1)).mul(oneMinus(smoothstep(0.45, 1.25, d)));
  const mats: Record<string, THREE.Material> = {};
  for (const key of ['leather', 'carbon', 'interior', 'rubber', 'steel', 'dark', 'chrome', 'copper', 'visor', 'hazard']) {
    const src = shared[key]; if (!src) continue; let m = src as THREE.MeshStandardNodeMaterial;
    if (m.isNodeMaterial) m = m.clone(); else { m = new THREE.MeshStandardNodeMaterial(); const to = m as unknown as Record<string, unknown>, from = src as unknown as Record<string, unknown>; for (const k of Object.keys(from)) if (!['uuid', 'id', 'version', 'type', 'userData', '_listeners'].includes(k) && !k.startsWith('is')) to[k] = from[k]; }
    if (key === 'leather') { m.color = new THREE.Color('#1b1e23'); m.roughness = 0.58; m.metalness = 0.12; } // (the player's cabin: woven composite, the brown hide looked like a car of the past)
    if (key === 'copper') { m.color = new THREE.Color('#2a2f37'); m.roughness = 0.3; m.metalness = 0.92; } // (pipes and windings of bare copper looked like a steam engine: dark titanium that carries light)
    m.userData = {}; m.emissiveNode = ((m.emissiveNode as N) ?? TSL.materialEmissive).add(TSL.diffuseColor.rgb.add(TSL.specularColor.mul(0.8)).mul(light)); if (key === 'copper') m.emissiveNode = (m.emissiveNode as N).add(glow.mul(1.5)); mats[key] = m;
  }
  return { mats, at: at as { value: THREE.Vector3 }, glow: glow as { value: THREE.Color } };
}

/** All canopy tints share the shader; only colour, opacity, metalness and roughness vary. */
const CANOPY: [string, number, number, number][] & { length: typeof styleChoices.canopy.length } = [
  ['#9fd4ff', 0.28, 0.1, 0.12], ['#20262e', 0.62, 0.2, 0.16], ['#ffab3d', 0.42, 0.15, 0.12],
  ['#dfe9f2', 0.86, 1.0, 0.05], ['#13cfeb', 0.65, 0.62, 0.095], ['#8b41c6', 0.61, 0.42, 0.13],
  ['#1eb999', 0.63, 0.37, 0.108], ['#bb1736', 0.71, 0.54, 0.104], ['#ffcb64', 0.78, 0.91, 0.069],
  ['#d86f46', 0.75, 0.82, 0.124], ['#12376c', 0.81, 0.48, 0.084], ['#b4f8de', 0.49, 0.56, 0.157],
];
/** Glass that carries the weather of the world (`COAT`): dust in patches, frost from thin places, drops that sit and drops that run aft. */
function weatherGlass(p: THREE.MeshStandardMaterialParameters) {
  const m = new THREE.MeshStandardNodeMaterial(p as object), D = COAT.dust as unknown as N, F = COAT.frost as unknown as N, W = COAT.wet as unknown as N, P = TSL.positionLocal, q = vec2(P.x, P.y.sub(P.z.mul(0.55)));
  const wide = texture(macroTexture(), q.mul(vec2(0.47, 0.39))), near = texture(macroTexture(), q.mul(vec2(2.9, 2.3)).add(0.37)), rnd = (c: N) => fract(sin(dot(c, vec2(12.9898, 78.233))).mul(43758.5453));
  const dust = smoothstep(0.42, 0.86, wide.r.mul(0.62).add(near.g.mul(0.44))).mul(D), frost = smoothstep(0.5, 0.92, near.b.mul(0.62).add(wide.g.mul(0.5))).mul(F);
  const drops = (cell: number, run: number) => { const g = vec2(q.x, q.y.add(TSL.time.mul(run))).mul(1 / cell), c = floorN(g), a = rnd(c), b = rnd(c.add(7.1)), o = fract(g).sub(0.5).sub(vec2(a.sub(0.5), b.sub(0.5)).mul(0.5)), r = b.mul(0.17).add(0.09), l = length(vec2(o.x, o.y.mul(run ? 0.45 : 1))).div(r); return { on: oneMinus(smoothstep(0.82, 1, l)).mul(step(float(1).sub(W.mul(run ? 0.34 : 0.7)), rnd(c.add(3.3)))), l, top: o.y.div(r) }; };
  const still = drops(0.021, 0), going = drops(0.034, 0.42), wet = max(still.on, going.on), bright = clamp(select(going.on.greaterThan(still.on), going.top, still.top).mul(0.5).add(0.5), 0, 1);
  m.colorNode = mix(mix(mix(materialColor.rgb, COAT.colour as unknown as N, clamp(dust.mul(1.5), 0, 1)), vec3(0.76, 0.84, 0.92), clamp(frost.mul(1.4), 0, 1)), mix(vec3(0.12, 0.14, 0.16), vec3(0.85, 0.9, 0.95), bright), wet.mul(0.75));
  m.opacityNode = clamp(TSL.materialOpacity.add(dust.mul(0.3)).add(frost.mul(0.38)).add(wet.mul(0.3)), 0, 0.96); m.roughnessNode = mix(materialRoughness.add(dust.mul(0.5)).add(frost.mul(0.45)).min(1), float(0.06), wet);
  return m;
}
const canopyCache: (THREE.MeshStandardMaterial | undefined)[] = [];
export function canopyGlass(tint: number) {
  const i = Math.max(0, Math.min(CANOPY.length - 1, Math.round(tint) || 0));
  let m = canopyCache[i];
  if (!m) { const [color, opacity, metalness, roughness] = CANOPY[i]; m = weatherGlass({ color, metalness, roughness, transparent: true, opacity, envMapIntensity: i === 3 ? 1.6 : 1.2, side: THREE.DoubleSide, depthWrite: false }) as unknown as THREE.MeshStandardMaterial; m.userData.shared = true; canopyCache[i] = m; }
  return m;
}

export function suitMaterial(color: string) {
  let m = suitCache.get(color);
  if (!m) { // ripstop cloth: fine weave with a stronger thread every 7 mm, faded at raised places and dark in seams (`aMask`)
    const n = new THREE.MeshStandardNodeMaterial({ color, roughness: 0.78, metalness: 0 }), q = uv(), G = attribute('aMask', 'vec4'), cell = q.mul(1 / 0.007), w = clamp(max(fwidth(cell.x), fwidth(cell.y)), 0, 1), near = oneMinus(smoothstep(0.25, 0.9, w));
    const thread = max(smoothstep(0.36, 0.48, abs(fract(cell.x).sub(0.5))), smoothstep(0.36, 0.48, abs(fract(cell.y).sub(0.5)))).mul(near), cloud = sin(q.x.mul(31).add(sin(q.y.mul(23)).mul(1.7))).mul(sin(q.y.mul(37).add(1.3))).mul(0.5).add(0.5);
    n.colorNode = materialColor.rgb.mul(mix(float(0.84), float(1.02), cloud)).mul(thread.mul(0.13).add(0.94)).mul(oneMinus(G.y.mul(0.55))).add(G.x.mul(0.05));
    n.roughnessNode = float(0.8).sub(cloud.mul(0.1)).sub(thread.mul(0.06)); m = n as unknown as THREE.MeshStandardMaterial; m.userData.shared = true; suitCache.set(color, m);
  }
  return m;
}
/** Session 20: skin tone per pilot (`PilotDef.skin`) – cached per colour like the suits, same shader for all. */
const skinCache = new Map<string, THREE.MeshStandardMaterial>();
export function skinMaterial(color: string) {
  let m = skinCache.get(color);
  if (!m) { // blotches and pores in the colour, blood shining through where the light grazes, a moist sheen on raised places
    const n = new THREE.MeshStandardNodeMaterial({ color, roughness: 0.58, metalness: 0 }), p = positionLocal.mul(1), s = (f: number, o: number) => sin(p.x.mul(f).add(sin(p.y.mul(f * 0.83).add(o)).mul(1.7))).mul(sin(p.y.mul(f * 1.13).add(sin(p.z.mul(f * 0.91)).mul(1.4)).add(o))), big = s(23, 0.4), small = s(71, 2.1), pores = s(640, 1.3), graze = pow(oneMinus(clamp(abs(normalViewGeometry.z), 0, 1)), 2.4);
    const spots = smoothstep(0.34, 0.62, big.mul(0.62).add(small.mul(0.42))); n.colorNode = materialColor.rgb.mul(big.mul(0.09).add(small.mul(0.06)).add(pores.mul(0.05)).add(1)).mul(mix(vec3(1), vec3(0.66, 0.6, 0.62), spots.mul(0.75)));
    n.roughnessNode = clamp(float(0.56).add(pores.mul(0.09)).sub(small.mul(0.1)), 0.3, 0.8); n.emissiveNode = materialColor.rgb.mul(vec3(0.95, 0.34, 0.22)).mul(graze.mul(0.05)); m = n as unknown as THREE.MeshStandardMaterial; m.userData.shared = true; skinCache.set(color, m);
  }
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
  const own = attribute('aJet', 'vec3'), port = attribute('aPort', 'vec4'), gape = attribute('aGape', 'vec3'), mid = positionLocal.sub(own); // (several cones on one engine: each keeps its own axis)
  const slim = mix(vec2(1, 1), userDataN('slim', 'vec2'), smoothstep(0.0, 0.3, t)).mul(gape.x.mul(userDataN('open', 'float')).div(port.y).mul(oneMinus(t)).add(1)).mul(bulge);
  const back = own.z.add(port.x).mul(mix(float(1), userDataN('reach', 'float'), smoothstep(0.0, 0.12, t))).sub(port.x);
  mat.positionNode = mid.add(vec3(own.x.mul(slim.x).add(fx), own.y.mul(slim.y).add(fy), back));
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
  const mat = new THREE.MeshStandardNodeMaterial({ metalness: 0.14, roughness: 0.58 });
  const uLift = uniform(new THREE.Vector2(0, 0));
  const uBankL = uniform(new THREE.Matrix4());
  const uBankR = uniform(new THREE.Matrix4());
  const uFlex = uniform(new THREE.Vector4(0.12, 0, 0, 0)); // x = sag, y = lateral whip, z = time, w = boost
  const L = attribute('aLiv', 'vec3'); // x = 0 (left) or 1 (right), y = 0 (cockpit anchor) .. 1 (engine pylon)
  const C = attribute('aCab', 'vec4'), lit = step(1.5, C.w), metal = clamp(C.w, 0.0, 1.0).mul(oneMinus(lit)); // colour and metal of the part, `LIGHT` in podLines.ts
  mat.colorNode = C.rgb.mul(oneMinus(lit.mul(0.94)));
  mat.metalnessNode = mix(float(0.12), float(0.9), metal);
  mat.roughnessNode = mix(float(0.6), float(0.3), metal);
  // a line of light carries pulses from the cockpit to the engine, faster under boost
  const beat = pow(cos(L.y.mul(5.0).sub(uFlex.z.mul(uFlex.w.mul(0.8).add(1.1))).mul(6.28318)).mul(0.5).add(0.5), 7.0);
  mat.emissiveNode = C.rgb.mul(lit).mul(uFlex.w.mul(0.7).add(0.95).add(beat.mul(1.5)));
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
  mat.normalNode = safeHullNormal(texture(braid, woven), woven, oneMinus(clamp(C.w, 0.0, 1.0)).mul(0.65));
  return mat;
}

/**
 * Shared convergent-nozzle petal material across player, rivals and hangar (1 pipeline for all pods).
 * `aPet`: (outX, outY, swing). `aPetMeta`: (tipFrac, kind, finish 0..5, plus 8 on stiff parts, uAcross 0..1).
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
  const stiff = M.z.greaterThan(7.5), fin = select(stiff, M.z.sub(8.0), M.z); // (`STIFF` in podNozzleForms.ts)
  const u = M.w;

  m.positionNode = TSL.Fn(() => {
    // Petals extend along -Z: closing (open < 0) extends tips slightly aft (-Z), flaring (open > 0) pulls forward (+Z).
    const axial = open.mul(tip).mul(0.085);
    const radial = vec2(A.x, A.y).mul(A.z).mul(open);
    const vector = gimbal.mul(A.z).mul(0.76);
    // Exact 2D rotation of the vertex normal in the petal's (radial, Z) plane as the iris opens/cinches.
    // Petals swing about 0.44 rad. Bells, shells and paddles of podNozzleForms.ts move far less: their tilt follows the way they really go.
    const ang = select(stiff, open.mul(A.z).div(tip.max(0.1)).mul(1.1), open.mul(0.44).mul(smoothstep(0.0, 0.12, tip)));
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
  // Stiff parts are turned and burnt metal: fine rings from the lathe, soot that runs aft in streaks, lips scorched brown instead of white chrome.
  const S = select(stiff, float(1), float(0)), at = TSL.positionGeometry;
  const streak = TSL.mx_noise_float(vec3(at.x.mul(6.5), at.y.mul(6.5), at.z.mul(1.5)));
  const soot = smoothstep(0.1, 0.9, streak.mul(0.6).add(tip.mul(0.72)).sub(0.04)).mul(S);
  const rings = TSL.mx_noise_float(vec3(at.x.mul(2.0), at.y.mul(2.0), at.z.mul(64.0))).mul(S);
  const burnt = smoothstep(0.55, 1.0, tip).mul(S).mul(0.86);
  const outerCol = outerBase.mul(mix(0.46, 1.0, edgeSeam)).add(spineGlint).mul(oneMinus(soot.mul(0.62))).mul(rings.mul(0.09).add(1.0));

  // Dark ceramic inner seal petals (kind 1), side shields (kind 2), chrome links (kind 3), copper collars (kind 4).
  const isSeal = kind.greaterThan(0.5), isDark = kind.greaterThan(1.5), isLink = kind.greaterThan(2.5), isCollar = kind.greaterThan(3.5);
  m.colorNode = select(isCollar, vec3(0.78, 0.48, 0.24),
    select(isLink, mix(vec3(0.90, 0.92, 0.96), vec3(0.30, 0.25, 0.235), burnt),
      select(isDark, vec3(0.10, 0.11, 0.13),
        select(isSeal, vec3(0.08, 0.09, 0.11), outerCol))));

  const isStealth = fin.greaterThan(0.5).and(fin.lessThan(1.5));
  m.metalnessNode = select(isLink, float(0.98),
    select(isCollar, float(0.95),
      select(isSeal.or(isDark), float(0.45),
        select(isStealth, float(0.38), float(0.92)))));
  m.roughnessNode = clamp(select(isLink, float(0.12).add(burnt.mul(0.3)),
    select(isCollar, float(0.24),
      select(isSeal.or(isDark), float(0.72),
        select(isStealth, float(0.64), float(0.26))))).add(pow(tip, 2.4).mul(0.36)).add(soot.mul(0.2)).add(rings.mul(0.07)), 0.10, 0.92);

  // Incandescent afterburner glow: restrained ember edge on outside, vivid furnace glow on inside (hardware frontFacing)!
  const isInside = frontFacing.not();
  const h = clamp(heat, 0.0, 1.2);
  const ember = mix(vec3(0.95, 0.26, 0.03), vec3(1.52, 0.78, 0.24), clamp(h.sub(0.35).mul(1.6), 0.0, 1.0));
  // deep in a bell it burns, towards the lip the ceramic shows: without this fall-off a pipe looks painted from the inside
  const deep = select(stiff, pow(oneMinus(tip), 1.7).mul(0.95).add(0.05), oneMinus(tip.mul(0.45)));
  const innerFurnace = mix(ember, glowCol.mul(1.32), 0.48).mul(float(0.22).add(h.mul(1.18))).mul(deep);
  // Petals glow over their whole back. Thick walls keep their colour and only redden from the lip forward, otherwise black ceramic turns to cream under boost.
  const outerRim = select(stiff, mix(vec3(0.72, 0.09, 0.012), vec3(1.05, 0.30, 0.05), clamp(h, 0.0, 1.0)).mul(h.mul(h)).mul(pow(tip, 3.0)).mul(0.42), ember.mul(h).mul(pow(tip, 1.55)).mul(0.78));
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
  m.normalNode = safeHullNormal(texture(millFinish().normal, uv()), uv(), 0.29);
  const hf = attribute('aFlap', 'vec4');    // hx, hy, hz, signedGain
  const fp = attribute('aFlapPhi', 'vec2'); // phi, restPosY
  const kind = attribute('aLiv', 'vec3').z; // 0 dark, 1 steel, 2 chrome, 3 copper, 4 anodized brass/gold
  m.positionNode = TSL.Fn(() => {
    const morphY = positionLocal.y.sub(fp.y);
    const hy = hf.y.add(morphY);
    const p = vec3(positionLocal.x.sub(hf.x), fp.y.sub(hf.y), positionLocal.z.sub(hf.z));
    const theta = hf.w.mul(flapDrive(fp.x));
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
  const L = attribute('aLiv', 'vec3');          // restLen, stage (0 barrel, 1 rod, 2 middle stage), kind (0 barrel, 1 rod, 2 copper collar, 3 middle stage)
  const rUV = uv();                             // ru, rv radial cross-section in metres
  m.positionNode = TSL.Fn(() => {
    const morphY = positionLocal.y.sub(aCowl.w);
    const cp = cos(phi), sp = sin(phi);
    const theta = aHinge.w.mul(flapDrive(phi));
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
    // the middle stage follows at half the way between the end of the barrel and the lug
    const midAlong = select(aFlapPt.w.greaterThan(0.5), mix(min(L.x.mul(0.62), curLen), curLen, 0.5), min(L.x.mul(0.3), curLen.mul(0.3)));
    const along = select(L.y.greaterThan(1.5), midAlong, select(L.y.greaterThan(0.5), rodAlong, barrelAlong));
    const radialOff = uVec.mul(rUV.x).add(vVec.mul(rUV.y));
    TSL.normalLocal.assign(normalize(radialOff));
    return p0.add(axis.mul(along)).add(radialOff);
  })();
  const isRod = L.y.greaterThan(0.5);
  const isCollar = L.z.greaterThan(1.5).and(L.z.lessThan(2.5));
  m.colorNode = select(isCollar, vec3(0.76, 0.46, 0.24), select(isRod, vec3(0.92, 0.94, 0.97), vec3(0.13, 0.14, 0.17)));
  m.metalnessNode = select(isCollar, float(0.95), select(isRod, float(0.98), float(0.78)));
  m.roughnessNode = select(isCollar, float(0.24), select(isRod, float(0.11), float(0.48)));
  m.userData.shared = true;
  ramMat = m;
  return m;
}
