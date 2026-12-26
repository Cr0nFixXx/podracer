// The one material of all instrument faces (gauges.ts): glass in front, light behind it. Values come from `GaugeRig.v`, lettering from a
// distance field, everything else is drawn in the shader. One texture, no uploads while driving.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { ATLAS_COLS, ATLAS_ROWS, CH, DIGIT0, FACE, glyphAtlas, type GaugeRig } from './gauges';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { Fn, abs, atan, attribute, clamp, float, floor, fract, fwidth, int, length, max, min, mix, oneMinus, pow, select, sin, smoothstep, step, texture, uniform, uniformArray, uv, varying, vec2, vec3 } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

let atlas: THREE.DataTexture | null = null;
function lettering() {
  if (atlas) return atlas;
  const a = glyphAtlas(); atlas = new THREE.DataTexture(a.data, a.width, a.height, THREE.RedFormat, THREE.UnsignedByteType);
  atlas.minFilter = atlas.magFilter = THREE.LinearFilter; atlas.generateMipmaps = false; /* smaller levels would mix neighbouring letters, and the panel never gets far away */ atlas.unpackAlignment = 1; atlas.needsUpdate = true; return atlas;
}
const hash = (p: N) => fract(sin(p.mul(127.1).add(3.7)).mul(43758.5453));

/** `accent` = the racer's own colour (binder, marks). */
export function gaugeMaterial(rig: GaugeRig, main: THREE.Color, accent: THREE.Color) {
  const mat = new THREE.MeshStandardNodeMaterial({ metalness: 0, roughness: 0.2, envMapIntensity: 0.55 });
  const vals = uniformArray(rig.v as unknown as number[], 'float'), light = uniform(1.25), cMain = uniform(main.clone()), cAccent = uniform(accent.clone());
  const F = varying(attribute('aFace', 'vec4')), I = varying(attribute('aInk', 'vec4')), S = varying(attribute('aScr', 'vec2')), at = (c: N) => vals.element(int(c)), ch = (c: number) => vals.element(int(c));
  const shade = Fn(() => {
    const kind = floor(F.x.add(0.5)).toVar(), is = (k: number) => step(abs(kind.sub(k)), 0.5), tone = floor(I.x.add(0.5)), side = I.y, gate = floor(I.z.add(0.5));
    const t = ch(CH.clock), v = at(floor(F.y.add(0.5))).toVar(), f0 = ch(CH.fault0), f1 = ch(CH.fault1);
    const fault = select(side.lessThan(-0.5), f0, select(side.greaterThan(0.5), f1, max(f0, f1).mul(0.55))).toVar();
    // a failing side tears its lines apart and drops out for moments
    const row = floor(S.y.mul(2.2)), beat = floor(t.mul(13)), tear = step(oneMinus(fault.mul(0.42)), hash(row.add(beat.mul(0.37)))).mul(hash(row.add(beat)).sub(0.5)).toVar();
    const drop = oneMinus(step(0.62, hash(beat.add(side.mul(5)).add(11))).mul(fault).mul(0.8));
    const q = uv().toVar(), shift = vec2(q.x.add(tear.mul(0.5)), q.y);
    // letters and digits
    const ten = pow(float(10), F.z), number = floor(v.div(ten).add(0.0005)), digit = number.sub(floor(number.div(10)).mul(10)), dark = step(number, 0.5).mul(F.w).mul(is(FACE.digit));
    const index = select(kind.greaterThan(1.5), digit.add(DIGIT0), floor(F.z.add(0.5))), cell = vec2(index.sub(floor(index.div(ATLAS_COLS)).mul(ATLAS_COLS)), floor(index.div(ATLAS_COLS)));
    const field = texture(lettering(), cell.add(clamp(shift, 0.01, 0.99)).div(vec2(ATLAS_COLS, ATLAS_ROWS))).r, edge = clamp(fwidth(field).mul(0.75), 0.02, 0.3);
    const stroke = smoothstep(float(0.5).sub(edge), float(0.5).add(edge), field).mul(oneMinus(dark)).mul(max(is(FACE.glyph), is(FACE.digit)));
    // bars: lit up to the value, the rest of the scale stays faintly visible
    const seg = max(F.z, 1), along = clamp(shift.x, 0, 1), part = fract(along.mul(seg)), slit = select(F.z.greaterThan(0.5), step(0.14, part).mul(step(part, 0.86)), float(1)), here = select(F.z.greaterThan(0.5), floor(along.mul(seg)).add(0.5).div(seg), along);
    const lit = step(here, v), heatCol = mix(mix(vec3(0.3, 1, 0.5), vec3(1, 0.62, 0.12), smoothstep(0.45, 0.7, here)), vec3(1, 0.12, 0.05), smoothstep(0.72, 0.88, here));
    const stateCol = mix(vec3(1, 0.12, 0.05), mix(vec3(1, 0.62, 0.12), vec3(0.3, 1, 0.5), smoothstep(0.5, 0.75, v)), smoothstep(0.2, 0.42, v)), isBar = is(FACE.bar);
    const bar = slit.mul(mix(float(0.1), float(1), lit)).mul(isBar);
    // sweep: ring of segments, fine ticks inside, a bright leading edge
    const r = length(q), ang = atan(q.x, q.y).div(F.w).add(0.5), arcSeg = fract(clamp(ang, 0, 1).mul(seg)), inArc = step(0, ang).mul(step(ang, 1)), ring = smoothstep(0.79, 0.81, r).mul(oneMinus(smoothstep(0.95, 0.97, r))).mul(step(0.1, arcSeg)).mul(step(arcSeg, 0.9));
    const tick = smoothstep(0.7, 0.715, r).mul(oneMinus(smoothstep(0.75, 0.765, r))).mul(step(abs(fract(ang.mul(seg.div(4)).add(0.5)).sub(0.5)), 0.05)), head = oneMinus(smoothstep(0, 0.03, abs(ang.sub(v)))).mul(ring);
    const arc = ring.mul(mix(float(0.1), float(1), step(ang, v))).add(tick.mul(0.5)).mul(inArc).mul(is(FACE.arc));
    // colour
    const own = select(tone.lessThan(0.5), cMain, select(tone.lessThan(1.5), cAccent, select(tone.lessThan(2.5), vec3(0.3, 0.36, 0.4), select(tone.lessThan(3.5), vec3(1, 0.13, 0.06), vec3(0.3, 1, 0.5)))));
    const style = F.w, barCol = select(style.lessThan(0.5), own, select(style.lessThan(1.5), heatCol, stateCol)), arcCol = mix(own, vec3(1, 0.3, 0.1), smoothstep(0.78, 0.95, ang));
    const on = select(gate.lessThan(-0.5), float(1), mix(float(0.09), float(1.5), at(max(gate, 0))));
    let c: N = own.mul(stroke).add(barCol.mul(bar)).add(arcCol.mul(arc.add(head.mul(0.8)))).mul(on);
    // the glass itself: a breath of light at the back, fine rows
    const rows = sin(S.y.mul(62)).mul(0.12).add(0.88); c = c.add(cMain.mul(0.007)).mul(rows);
    c = c.mul(drop).mul(ch(CH.power)).mul(light);
    // cracks spread from one point of a side that is nearly gone
    const hitAt = vec2(side.mul(3.1).add(2.3), 2.6), d = S.sub(hitAt), rr = length(d).max(0.05), theta = atan(d.y, d.x).add(sin(rr.mul(1.9)).mul(0.09)).add(sin(rr.mul(5.3)).mul(0.03)), ray = theta.div(Math.PI * 2).mul(9), id = floor(ray), off = hash(id.add(side)).mul(0.6).add(0.2);
    const reach = hash(id.add(7)).mul(9).add(3), line = abs(fract(ray).sub(off)).mul(rr).mul(0.7), web = oneMinus(smoothstep(0.02, 0.075, line)).mul(oneMinus(smoothstep(reach.mul(0.7), reach, rr))).add(oneMinus(smoothstep(0.02, 0.09, abs(rr.sub(hash(id).mul(1.3).add(1.2))))).mul(0.8)), crack = min(web, 1).mul(smoothstep(0.55, 0.8, fault)).toVar();
    // only the back is a closed face: letters and scales keep what they draw, so faces may overlap (their rims fade into the same glass)
    TSL.Discard(is(FACE.back).lessThan(0.5).and(max(max(stroke, bar), arc).lessThan(0.02)));
    return TSL.vec4(c.mul(oneMinus(crack.mul(0.8))).add(vec3(0.05, 0.06, 0.065).mul(crack)), crack);
  })().toVar();
  mat.colorNode = mix(vec3(0.006, 0.008, 0.01), vec3(0.42, 0.45, 0.47), shade.w); mat.emissiveNode = shade.xyz; mat.roughnessNode = mix(float(0.2), float(0.62), shade.w);
  mat.userData.u = { light, main: cMain, accent: cAccent };
  return mat;
}
