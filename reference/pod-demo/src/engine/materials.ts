import * as THREE from "three/webgpu";
import * as TSL from "three/tsl";
import type { TexSet } from "./assets";

/* TSL-Knoten sind dynamisch typisiert. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type N = any;
const {
  attribute, uv, texture, uniform, mix, smoothstep, step, abs, max, clamp, vec3, float, normalMap,
  normalWorldGeometry, positionGeometry, mx_noise_float, select, positionViewDirection, normalView, dot, pow,
} = TSL as N;

/** Gemeinsame Laufzeit-Parameter aller Materialien. */
export const U = {
  time: uniform(0) as N,
  wet: uniform(0) as N,
  rain: uniform(0) as N,
  dirt: uniform(1) as N,
  dust: uniform(new THREE.Color(0.17, 0.145, 0.115)) as N,
  lamp: uniform(1) as N,
  heat: uniform(0.2) as N,
  repulsor: uniform(1) as N,
  brake: uniform(0) as N,
};

/** Universelles Oberflächenmaterial: Lack, Metall, Guss, Gummi/Verbund und Leuchtelemente. */
export function surfaceMaterial(tex: TexSet) {
  const m = new THREE.MeshStandardNodeMaterial();
  m.name = "Surface";
  const tint = attribute("tint", "vec4"), mask = attribute("mask", "vec4");
  const base = tint.rgb.mul(tint.rgb);
  const edge = mask.x, cav = mask.y, hot = mask.z, kind = mask.w.mul(8);
  const is = (k: number) => step(abs(kind.sub(k)), 0.5);
  const isPaint = is(0), isMetal = is(1), isCast = is(2), isSoft = is(3), isGlow = is(4);

  const q = uv();
  const pa = texture(tex.paint_a, q.mul(0.83));
  const pb = texture(tex.paint_a, q.mul(2.7).add(0.31));
  const pn = texture(tex.paint_n, q.mul(0.83));
  const br = texture(tex.brush_n, q.mul(1.55));
  const cs = texture(tex.cast_n, q.mul(2.3));
  const n1 = mx_noise_float(positionGeometry.mul(2.3));
  const n2 = mx_noise_float(positionGeometry.mul(12.5));

  // Abnutzung: Kanten zuerst, dann Kratzerfelder aus dem Scan
  const ew = edge.mul(0.86).add(n1.mul(0.34)).add(n2.mul(0.24)).add(pa.z.sub(0.32).mul(0.5));
  const wear = smoothstep(0.76, 0.92, ew);
  const primer = smoothstep(0.58, 0.74, ew).mul(wear.oneMinus());
  const scratch = smoothstep(0.42, 0.78, pa.x).mul(smoothstep(0.02, 0.42, n1));
  const hair = smoothstep(0.55, 0.95, pb.x).mul(smoothstep(0.1, 0.5, n2.add(n1.mul(0.6)))).mul(0.55);
  const bare = clamp(max(wear, max(scratch, hair)), 0, 1).mul(isPaint);

  const streak = pa.y;
  let paint: N = base.mul(streak.mul(0.42).oneMinus()).mul(n1.mul(0.05).add(0.98));
  paint = mix(paint, vec3(0.06, 0.052, 0.046), primer.mul(0.78));
  const steel = vec3(0.47, 0.455, 0.43).mul(br.z.mul(0.5).add(0.72));

  // Anlassfarben: Stroh -> Bronze -> Violett -> Blau -> verbranntes Grau
  const h = clamp(hot.add(n1.mul(hot).mul(0.28)).add(br.z.sub(0.4).mul(hot).mul(0.25)), 0, 1);
  const lum = dot(base, vec3(0.3, 0.55, 0.15));
  let anneal: N = mix(base, vec3(0.86, 0.68, 0.42).mul(lum.mul(1.35)), smoothstep(0.08, 0.32, h));
  anneal = mix(anneal, vec3(0.6, 0.41, 0.36).mul(lum.mul(1.2)), smoothstep(0.34, 0.52, h));
  anneal = mix(anneal, vec3(0.36, 0.41, 0.56).mul(lum.mul(1.1)), smoothstep(0.54, 0.7, h));
  anneal = mix(anneal, vec3(0.52, 0.47, 0.43).mul(lum.mul(1.3)), smoothstep(0.7, 0.92, h));
  anneal = anneal.mul(mix(float(1), n2.mul(0.35).add(0.7), smoothstep(0.8, 1, h)));
  const metal = anneal.mul(mix(br.z.mul(0.55).add(0.72), cs.z.mul(-0.55).add(1.14), isCast));

  const up = normalWorldGeometry.y;
  const grime = clamp(
    cav.mul(0.82).add(smoothstep(0.5, 1, up).mul(n1.mul(0.5).add(0.42)).mul(0.36)).add(smoothstep(0.3, 0.8, streak).mul(0.35).mul(isPaint)),
    0, 0.92,
  ).mul(U.dirt).mul(isGlow.oneMinus());

  let col: N = mix(paint, steel, bare).mul(isPaint).add(metal.mul(isMetal.add(isCast))).add(base.mul(n2.mul(0.12).add(0.96)).mul(isSoft));
  col = mix(col, U.dust.mul(n2.mul(0.25).add(0.62)), grime.mul(mix(float(0.62), float(0.9), cav)));

  const r0 = tint.a;
  let rough: N = mix(r0.add(pa.z.sub(0.32).mul(0.55)), br.z.mul(0.45).add(0.2), bare).add(primer.mul(0.25)).mul(isPaint);
  rough = rough.add(r0.add(br.z.sub(0.42).mul(0.5)).mul(isMetal)).add(r0.add(cs.z.sub(0.35).mul(0.55)).mul(isCast)).add(r0.add(cs.z.sub(0.35).mul(0.25)).mul(isSoft)).add(isGlow.mul(0.4));
  rough = mix(rough, float(0.93), grime);

  // Wasserfilm: dunkler, glatter, auf Oberseiten stärker
  const film = U.wet.mul(smoothstep(-0.4, 0.55, up).mul(0.6).add(0.4)).mul(isGlow.oneMinus());
  rough = mix(rough, pa.z.mul(0.16).add(0.05), film.mul(0.86));
  col = col.mul(mix(float(1), float(0.72), film.mul(isMetal.add(isCast).oneMinus().mul(0.6).add(0.4))));

  const metalness = bare.add(isMetal).add(isCast.mul(0.92)).mul(grime.oneMinus());
  const nxy = pn.xy.mul(2).sub(1).mul(isPaint).mul(0.55)
    .add(br.xy.mul(2).sub(1).mul(isMetal.add(bare.mul(0.7))).mul(0.6))
    .add(cs.xy.mul(2).sub(1).mul(isCast.mul(0.9).add(isSoft.mul(0.4))));

  const ch = mask.x.mul(4);
  const level = select(ch.lessThan(0.5), U.lamp, select(ch.lessThan(1.5), U.heat, select(ch.lessThan(2.5), U.repulsor, U.brake)));

  m.colorNode = mix(clamp(col, 0, 1), vec3(0.03), isGlow);
  m.roughnessNode = clamp(rough, 0.045, 1);
  m.metalnessNode = clamp(metalness, 0, 1);
  m.normalNode = normalMap(vec3(nxy.mul(0.5).add(0.5), 1));
  m.aoNode = cav.mul(0.72).oneMinus();
  m.emissiveNode = base.mul(level).mul(isGlow);
  return m;
}

/** Goldbedampftes Rauchglas mit Fresnel-Deckkraft und Schlieren. */
export function glassMaterial(tex: TexSet) {
  const m = new THREE.MeshStandardNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide });
  m.name = "Glass";
  const g = texture(tex.paint_a, uv().mul(1.4));
  const f = pow(abs(dot(positionViewDirection, normalView)).oneMinus(), 4);
  m.colorNode = vec3(0.3, 0.2, 0.095);
  m.roughnessNode = clamp(g.z.sub(0.3).mul(0.35).add(0.05), 0.03, 0.4);
  m.metalnessNode = float(0.75);
  m.opacityNode = clamp(f.mul(0.6).add(0.3).add(g.y.mul(0.14)), 0, 0.96);
  return m;
}

export function decalMaterial(atlas: THREE.Texture, tex: TexSet) {
  const m = new THREE.MeshStandardNodeMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  m.name = "Decal";
  const t = texture(atlas, uv());
  const w = texture(tex.paint_a, positionGeometry.zy.mul(2.1).add(0.17));
  const worn = smoothstep(0.55, 0.95, w.x).mul(0.72).add(smoothstep(0.55, 0.9, w.y).mul(0.3));
  m.colorNode = t.rgb.mul(w.y.mul(0.35).oneMinus());
  m.opacityNode = t.a.mul(clamp(worn, 0, 1).oneMinus());
  m.roughnessNode = mix(float(0.5), float(0.14), U.wet);
  m.metalnessNode = float(0);
  return m;
}

export function screenMaterial(map: THREE.Texture) {
  const m = new THREE.MeshStandardNodeMaterial();
  m.name = "Display";
  m.colorNode = vec3(0.01);
  m.roughnessNode = float(0.12);
  m.metalnessNode = float(0);
  m.emissiveNode = texture(map, uv()).rgb.mul(1.6);
  return m;
}
