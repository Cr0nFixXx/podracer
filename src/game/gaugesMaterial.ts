// The one material of all instrument faces (gauges.ts): glass, printed cards, needles, drums. Values come from `GaugeRig.v`, lettering from a
// distance field, everything else is drawn in the shader. One texture, no uploads while driving.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { ATLAS_COLS, ATLAS_ROWS, CH, DIGIT0, DRUM_UV, FACE, glyphAtlas, type GaugeRig } from './gauges';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { Fn, If, abs, asin, atan, attribute, clamp, cos, cross, dFdx, dFdy, dot, exp, float, floor, fract, fwidth, int, length, mat3, max, min, mix, normalize, oneMinus, positionView, pow, select, sign, sin, smoothstep, sqrt, step, texture, uniform, uniformArray, uv, varying, vec2, vec3 } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

let atlas: THREE.DataTexture | null = null;
function lettering() {
  if (atlas) return atlas;
  const a = glyphAtlas(); atlas = new THREE.DataTexture(a.data, a.width, a.height, THREE.RedFormat, THREE.UnsignedByteType);
  atlas.minFilter = atlas.magFilter = THREE.LinearFilter; atlas.generateMipmaps = false; /* smaller levels would mix neighbouring letters, and the panel never gets far away */ atlas.unpackAlignment = 1; atlas.needsUpdate = true; return atlas;
}
const hash = (p: N) => fract(sin(p.mul(127.1).add(3.7)).mul(43758.5453));
/** 1 inside |d| < half, with a soft edge of width `aa` */
const line = (d: N, half: N, aa: N) => oneMinus(smoothstep(half, aa.add(half), abs(d)));
const ringed = (r: N, a: number, b: number, aa: N) => smoothstep(float(a).sub(aa), a, r).mul(oneMinus(smoothstep(b, aa.add(b), r)));

/** light of a dial by its `paper`: 1 warm white, 2 teal, 3 amber (0 = the light of the panel) */
const GLOW = [vec3(1), vec3(1, 0.87, 0.64), vec3(0.32, 1, 0.9), vec3(1, 0.62, 0.22)];

/** `accent` = the racer's own colour (binder, marks). */
export function gaugeMaterial(rig: GaugeRig, main: THREE.Color, accent: THREE.Color) {
  const mat = new THREE.MeshStandardNodeMaterial({ metalness: 0, roughness: 0.2, envMapIntensity: 0.55 });
  const vals = uniformArray(rig.v as unknown as number[], 'float'), light = uniform(1.45), cMain = uniform(main.clone()), cAccent = uniform(accent.clone());
  const F = varying(attribute('aFace', 'vec4')), I = varying(attribute('aInk', 'vec4')), S = varying(attribute('aScr', 'vec2')), at = (c: N) => vals.element(int(c)), ch = (c: number) => vals.element(int(c));
  const shade = Fn(() => {
    const kind = floor(F.x.add(0.5)).toVar(), is = (k: number) => step(abs(kind.sub(k)), 0.5), at4 = (k: number) => abs(kind.sub(k)).lessThan(0.5), tone = floor(I.x.add(0.5)), side = I.y, gate = floor(I.z.add(0.5)), style = I.w.toVar();
    const t = ch(CH.clock), v = at(clamp(floor(F.y.add(0.5)), 0, CH.run)).toVar(), f0 = ch(CH.fault0), f1 = ch(CH.fault1);
    const fault = select(side.lessThan(-0.5), f0, select(side.greaterThan(0.5), f1, max(f0, f1).mul(0.55))).toVar();
    // a failing side tears its lines apart and drops out for moments
    const row = floor(S.y.mul(2.2)), beat = floor(t.mul(13)), tear = step(oneMinus(fault.mul(0.42)), hash(row.add(beat.mul(0.37)))).mul(hash(row.add(beat)).sub(0.5)).toVar();
    const drop = oneMinus(step(0.62, hash(beat.add(side.mul(5)).add(11))).mul(fault).mul(0.8));
    const q = uv().toVar(), px = clamp(fwidth(q), 0.0004, 0.2).toVar(), shift = vec2(q.x.add(tear.mul(0.5)), q.y);
    // letters, digits, and the drums: a drum shows the next digit rising from below, bent round its cylinder
    const ten = pow(float(10), F.z), raw = v.div(ten), number = floor(raw.add(0.0005)), digit = number.sub(floor(number.div(10)).mul(10)), drum = is(FACE.drum), dark = step(number, 0.5).mul(F.w).mul(is(FACE.digit));
    const low = fract(raw.add(0.0005)), roll = select(F.w.lessThan(0.5), low, smoothstep(0.9, 1, low)).mul(drum), bent = asin(clamp(q.y.mul(2).sub(1), -1, 1).mul(0.97)).mul(1.45 / Math.PI).add(0.5).sub(roll).toVar(), next = floor(bent).negate().mul(drum), shown = digit.add(next).add(10);
    const index = select(at4(FACE.glyph), floor(F.z.add(0.5)), shown.sub(floor(shown.div(10)).mul(10)).add(DIGIT0)), cell = vec2(index.sub(floor(index.div(ATLAS_COLS)).mul(ATLAS_COLS)), floor(index.div(ATLAS_COLS)));
    const inCell = select(drum.greaterThan(0.5), vec2(mix(float(DRUM_UV[0]), float(DRUM_UV[2]), q.x), mix(float(DRUM_UV[1]), float(DRUM_UV[3]), bent.add(next))), clamp(shift, 0.01, 0.99));
    const field = texture(lettering(), cell.add(inCell).div(vec2(ATLAS_COLS, ATLAS_ROWS))).r, edge = clamp(fwidth(field).mul(0.75), 0.02, 0.3);
    const stroke = smoothstep(float(0.5).sub(edge), float(0.5).add(edge), field).mul(oneMinus(dark)).mul(max(max(is(FACE.glyph), is(FACE.digit)), drum)).toVar();
    // where the eye stands, seen from the panel (x right, y up, z out of the glass)
    const P = positionView, pX = dFdx(P), pY = dFdy(P), sX = dFdx(S), sY = dFdy(S), turn = sign(sX.x.mul(sY.y).sub(sX.y.mul(sY.x))), tX = normalize(pX.mul(sY.y).sub(pY.mul(sX.y)).add(1e-9)).mul(turn), tY = normalize(pY.mul(sX.x).sub(pX.mul(sY.x)).add(1e-9)).mul(turn), eye = normalize(P.negate());
    const look = vec3(dot(eye, tX), dot(eye, tY), abs(dot(eye, normalize(cross(tX, tY)))).max(0.25)).toVar();
    // colours
    const heatAt = (h: N) => mix(mix(vec3(0.3, 1, 0.5), vec3(1, 0.62, 0.12), smoothstep(0.45, 0.7, h)), vec3(1, 0.12, 0.05), smoothstep(0.72, 0.88, h));
    const stateCol = mix(vec3(1, 0.12, 0.05), mix(vec3(1, 0.62, 0.12), vec3(0.3, 1, 0.5), smoothstep(0.5, 0.75, v)), smoothstep(0.2, 0.42, v));
    const own = select(tone.lessThan(0.5), cMain, select(tone.lessThan(1.5), cAccent, select(tone.lessThan(2.5), cMain.mul(0.16).add(vec3(0.2, 0.24, 0.27)), select(tone.lessThan(3.5), vec3(1, 0.13, 0.06), vec3(0.3, 1, 0.5))))).toVar();
    const on = select(gate.lessThan(-0.5), float(1), select(style.lessThan(0), mix(float(0.12), float(1.35), step(style.negate(), at(max(gate, 0)))), mix(float(0.09), float(1.5), at(max(gate, 0))))); // a negative style: wakes at that level of its gate
    const lamp = vec3(1, 0.8, 0.55).mul(0.17), rows = sin(S.y.mul(62)).mul(0.12).add(0.88);
    const alb = vec3(0.006, 0.008, 0.01).toVar(), emi = vec3(0).toVar(), rough = float(0.2).toVar(), cover = float(1).toVar(), aa = px.x.mul(1.3).toVar(), r = length(q).toVar();

    If(kind.lessThan(0.5), () => { // glass: a lit shaft behind it, its walls and its back move against the frame as the head does
      const deep = F.y.max(0.05), half = vec2(F.z, F.w).mul(50), way = look.xy.div(look.z).toVar(), dx = half.x.add(S.x.mul(sign(way.x))).div(abs(way.x).max(1e-3)), dy = half.y.add(S.y.mul(sign(way.y))).div(abs(way.y).max(1e-3)), d = min(dx, dy), wall = step(d, deep).toVar();
      const b = S.sub(way.mul(deep)), g = max(oneMinus(smoothstep(0.02, 0.06, abs(fract(b.x.div(2)).sub(0.5)).mul(2))), oneMinus(smoothstep(0.02, 0.06, abs(fract(b.y.div(2)).sub(0.5)).mul(2)))), fall = oneMinus(clamp(length(b.div(half)).mul(0.62), 0, 1));
      emi.assign(cMain.mul(mix(fall.mul(0.014).add(0.003).add(g.mul(0.012)), d.div(deep).mul(0.02), wall)).mul(rows)); alb.assign(mix(vec3(0.006, 0.008, 0.01), vec3(0.028, 0.03, 0.033), wall));
    }).ElseIf(kind.lessThan(4.5), () => {
      const seg = max(F.z, 1), along = clamp(shift.x, 0, 1), part = fract(along.mul(seg)), slit = select(F.z.greaterThan(0.5), step(0.14, part).mul(step(part, 0.86)), float(1)), here = select(F.z.greaterThan(0.5), floor(along.mul(seg)).add(0.5).div(seg), along), isBar = is(FACE.bar);
      const bar = slit.mul(mix(float(0.1), float(1), step(here, v))).mul(isBar);
      // sweep: ring of segments, fine ticks inside, a bright leading edge
      const ang = atan(q.x, q.y).div(F.w).add(0.5), arcSeg = fract(clamp(ang, 0, 1).mul(seg)), inArc = step(0, ang).mul(step(ang, 1)), band = smoothstep(0.79, 0.81, r).mul(oneMinus(smoothstep(0.95, 0.97, r))).mul(step(0.1, arcSeg)).mul(step(arcSeg, 0.9));
      const tick = smoothstep(0.7, 0.715, r).mul(oneMinus(smoothstep(0.75, 0.765, r))).mul(step(abs(fract(ang.mul(seg.div(4)).add(0.5)).sub(0.5)), 0.05)), head = oneMinus(smoothstep(0, 0.03, abs(ang.sub(v)))).mul(band), arc = band.mul(mix(float(0.1), float(1), step(ang, v))).add(tick.mul(0.5)).mul(inArc).mul(is(FACE.arc));
      const barCol = select(F.w.lessThan(0.5), own, select(F.w.lessThan(1.5), heatAt(here), stateCol)), arcCol = mix(own, vec3(1, 0.3, 0.1), smoothstep(0.78, 0.95, ang)), glows = step(2.5, style).mul(oneMinus(isBar)), printed = step(0.5, style).mul(oneMinus(isBar)).mul(oneMinus(glows)), ink = select(style.lessThan(1.5), vec3(0.82, 0.84, 0.88), vec3(0.03, 0.03, 0.035));
      own.assign(mix(own, select(style.lessThan(3.5), GLOW[1], cMain.mul(0.75).add(0.3)), glows)); // (lettering that stands in the glass of a dial)
      emi.assign(own.mul(stroke).add(barCol.mul(bar)).add(arcCol.mul(arc.add(head.mul(0.8)))).mul(on).add(cMain.mul(0.007)).mul(rows)); emi.assign(mix(emi, ink.mul(lamp), printed)); alb.assign(mix(alb, ink, printed)); rough.assign(mix(rough, float(0.6), printed));
      cover.assign(max(max(stroke, bar), arc)); // letters and scales keep what they draw, so faces may overlap
    }).ElseIf(at4(FACE.card), () => { // printed dial at the bottom of its can: rim lamps, the shadow of the pointer, stains
      const n = abs(F.w), spin = step(F.w, -0.5), a = atan(q.x, q.y).div(F.z).add(0.5).add(v.sub(0.5).mul(spin)).toVar(), inside = step(-0.002, a).mul(step(a, 1.002)), major = abs(fract(a.mul(n).add(0.5)).sub(0.5)).div(n).mul(F.z).mul(r), minor = abs(fract(a.mul(n).mul(5).add(0.5)).sub(0.5)).div(n.mul(5)).mul(F.z).mul(r);
      // black glass with the scale drawn in light: an arc of segments up to the value, ticks above it, two dashed rings that float deeper in the can
      const tint = select(style.lessThan(0.5), cMain, select(style.lessThan(1.5), GLOW[1], select(style.lessThan(2.5), GLOW[2], GLOW[3]))).toVar(), way = look.xy.div(look.z), q2 = q.sub(way.mul(0.1)), q3 = q.sub(way.mul(0.2)), r2 = length(q2), r3 = length(q3), a2 = atan(q2.x, q2.y).div(Math.PI * 2), a3 = atan(q3.x, q3.y).div(Math.PI * 2);
      // (a turning card has a fixed mark at the top: its ticks travel, the arc stands still and fills all the same)
      const fixed = atan(q.x, q.y).div(F.z).add(0.5), here = step(0, fixed).mul(step(fixed, 1)), cells = n.mul(4), seg = fract(clamp(fixed, 0, 1).mul(cells)), cut = step(0.12, seg).mul(step(seg, 0.88)), arc = ringed(r, 0.73, 0.83, aa).mul(here), full = step(fixed, v), hot = mix(tint, vec3(1, 0.13, 0.04), smoothstep(0.76, 0.9, fixed));
      const ticks = max(line(major, 0.012, aa).mul(ringed(r, 0.86, 0.97, aa)), line(minor, 0.005, aa).mul(ringed(r, 0.9, 0.955, aa))).mul(inside), haze = exp(r.sub(0.78).div(0.13).pow(2).negate()).mul(here).mul(full).mul(0.1), rim = ringed(r, 0.975, 0.995, aa).mul(0.5);
      const deepRings = ringed(r2, 0.615, 0.632, aa).mul(step(0.35, fract(a2.mul(22).add(t.mul(0.05))))).mul(0.34).add(ringed(r3, 0.36, 0.374, aa).mul(step(0.55, fract(a3.mul(9).sub(t.mul(0.09))))).mul(0.26)), red = step(0.84, fixed).mul(here).mul(ringed(r, 0.845, 0.86, aa));
      emi.assign(hot.mul(arc.mul(cut).mul(mix(float(0.09), float(1), full))).add(tint.mul(ticks.mul(0.7).add(rim).add(deepRings).add(haze))).add(vec3(1, 0.12, 0.04).mul(red)).add(tint.mul(smoothstep(1.1, 0.2, r).mul(0.012))).mul(rows)); alb.assign(vec3(0.005, 0.007, 0.01)); rough.assign(0.09); cover.assign(oneMinus(step(1, r)));
    }).ElseIf(at4(FACE.needle), () => {
      // a bar of light in the air over the scale: it does not reach the middle, there a small lens throws it
      const na = v.sub(0.5).mul(F.z), al = q.x.mul(sin(na)).add(q.y.mul(cos(na))).toVar(), ac = abs(q.x.mul(cos(na)).sub(q.y.mul(sin(na)))).toVar(), broad = step(abs(F.w.sub(1)), 0.5), hair = step(1.5, F.w), tip = mix(mix(float(0.9), float(0.7), broad), float(0.95), hair), from = mix(mix(float(0.3), float(0.24), broad), float(0.4), hair), wide = mix(mix(float(0.026), float(0.045), broad), float(0.011), hair);
      const body = step(from, al).mul(step(al, tip)).mul(step(ac, wide.mul(smoothstep(from.sub(0.05), tip, al).mul(0.45).add(0.55)))), arrow = broad.mul(step(0.56, al)).mul(step(ac, float(0.9).sub(al).mul(0.42))).mul(step(al, 0.9)), lens = ringed(r, 0.07, 0.105, aa), dot_ = step(r, 0.03);
      alb.assign(vec3(0.01)); emi.assign(mix(own, vec3(1, 0.94, 0.86), step(ac, wide.mul(0.3)).mul(0.7)).mul(max(body, arrow)).mul(1.5).add(own.mul(lens.mul(0.8).add(dot_)))); rough.assign(0.2); cover.assign(max(max(body, arrow), max(lens, dot_)));
    }).ElseIf(at4(FACE.drum), () => {
      const bend = sqrt(max(oneMinus(q.y.mul(2).sub(1).pow(2).mul(0.94)), 0)), gap = step(0.03, q.x).mul(step(q.x, 0.97)), ink = select(style.greaterThan(0.5), GLOW[1], cMain.mul(0.75).add(0.3)), ground = vec3(0.008, 0.01, 0.013), lit = stroke.mul(bend.mul(0.85).add(0.15)).mul(gap);
      alb.assign(ground); emi.assign(ink.mul(lit).mul(0.95).add(cMain.mul(bend.mul(0.02)).mul(gap))); rough.assign(0.14);
    }).ElseIf(at4(FACE.ball), () => { // attitude ball, or the same picture on a flat glass
      const flat = step(0.5, F.z), x = q.x.mul(F.w), z = mix(sqrt(max(oneMinus(r.mul(r)), 0)), float(1), flat).toVar(), ro = ch(CH.roll), pi = ch(CH.pitch), x1 = x.mul(cos(ro)).sub(q.y.mul(sin(ro))), y1 = x.mul(sin(ro)).add(q.y.mul(cos(ro))), y2 = y1.mul(cos(pi)).sub(z.mul(sin(pi))), z2 = y1.mul(sin(pi)).add(z.mul(cos(pi)));
      const lat = mix(asin(clamp(y2, -1, 1)), y1.mul(0.55).sub(pi), flat).toVar(), lon = mix(atan(x1, z2), x1.mul(0.55), flat).toVar(), soft = aa.mul(1.2), k = lat.div(0.1745), rung = line(abs(fract(k.add(0.5)).sub(0.5)).mul(0.1745), 0.006, soft).mul(step(abs(lon), select(abs(fract(k.mul(0.5).add(0.25)).sub(0.5)).lessThan(0.25), float(0.2), float(0.34)))), mer = line(abs(fract(lon.div(0.5236).add(0.5)).sub(0.5)).mul(0.5236).mul(cos(lat)), 0.005, soft).mul(oneMinus(flat)), rim = line(lat, 0.016, soft);
      const col = mix(mix(vec3(0.05, 0.035, 0.025), own.mul(0.3).add(vec3(0.02, 0.04, 0.06)), smoothstep(aa.negate(), aa, lat)), vec3(0.95, 0.92, 0.84), max(max(rung, rim), mer.mul(0.35))).toVar(), nz = vec3(q.x, q.y, z), lit = mix(max(dot(nz, vec3(-0.34, 0.62, 0.71)), 0).mul(0.8).add(0.2), float(1), flat), spark = pow(max(dot(nz, vec3(-0.27, 0.46, 0.845)), 0), 70).mul(oneMinus(flat)), mark = max(line(q.y, 0.014, aa).mul(step(0.12, abs(x))).mul(step(abs(x), 0.36)), oneMinus(step(0.035, length(vec2(x, q.y)))));
      alb.assign(col.mul(lit).mul(mix(float(0.7), float(0.05), flat))); emi.assign(mix(col.mul(lit).mul(mix(float(0.3), float(0.72), flat)), vec3(1, 0.5, 0.1), mark).add(spark.mul(0.5))); rough.assign(0.24); cover.assign(max(flat, oneMinus(step(1, r))));
    }).ElseIf(at4(FACE.cell), () => {
      const x = abs(q.x), y = abs(q.y), d = select(F.w.lessThan(0.5), max(x, y), select(F.w.lessThan(1.5), max(x.mul(0.866).add(y.mul(0.5)), y), select(F.w.lessThan(2.5), r, x.add(y)))).toVar(), lit = select(F.z.lessThan(0), v, smoothstep(F.z.sub(0.012), F.z.add(0.012), v)), col = select(style.lessThan(0.5), own, select(style.lessThan(1.5), heatAt(F.z), stateCol));
      emi.assign(col.mul(mix(float(0.045), float(1.05), lit).mul(oneMinus(d.mul(d).mul(0.62))).add(smoothstep(0.78, 0.9, d).mul(0.09))).mul(on)); alb.assign(vec3(0.02, 0.022, 0.025)); cover.assign(oneMinus(step(0.97, d)));
    }).ElseIf(at4(FACE.moon), () => {
      const z = sqrt(max(oneMinus(r.mul(r)), 0)), ph = oneMinus(v).mul(Math.PI), lit = smoothstep(-0.05, 0.16, q.x.mul(sin(ph)).add(z.mul(cos(ph)))), seas = sin(q.x.mul(6).add(sin(q.y.mul(5)).mul(1.6))).mul(sin(q.y.mul(7).add(1.2))), pits = sin(q.x.mul(23).add(sin(q.y.mul(19)).mul(2))).mul(sin(q.y.mul(27).add(q.x.mul(5)))), col = mix(vec3(0.95, 0.94, 0.86), own, 0.3).mul(seas.mul(0.2).add(pits.mul(0.08)).add(0.78));
      emi.assign(col.mul(lit.mul(0.82).add(0.022)).mul(z.mul(0.4).add(0.6))); alb.assign(col.mul(0.12)); cover.assign(oneMinus(step(1, r))); rough.assign(0.6);
    }).ElseIf(at4(FACE.spiral), () => {
      const a = fract(atan(q.x, q.y).div(Math.PI * 2).add(1)), u = r.sub(0.2).div(0.76).mul(F.z).sub(a), k = floor(u.add(0.5)), s = k.add(a).div(F.z).toVar(), wide = oneMinus(smoothstep(0.27, 0.33, abs(u.sub(k)))).mul(step(0, s)).mul(step(s, 1)), part = fract(s.mul(F.w)), cut = step(0.08, part).mul(step(part, 0.92)), head = oneMinus(smoothstep(0, 0.02, abs(s.sub(v)))), col = mix(own, vec3(1, 0.3, 0.1), smoothstep(0.8, 0.95, s));
      const ink = wide.mul(cut).toVar(); emi.assign(col.mul(ink).mul(mix(float(0.07), float(1), step(s, v)).add(head.mul(0.7)))); cover.assign(ink);
    }).ElseIf(at4(FACE.wave), () => {
      const sum = float(0).toVar(), bow = sin(q.x.mul(Math.PI)); for (let i = 0; i < 6; i++) { const y = float((i + 0.5) / 6).add(bow.mul(v.mul(0.13).add(0.012)).mul(sin(q.x.mul(9 + i * 3.7).add(t.mul(2.3 + i * 0.7))).mul(0.62).add(sin(q.x.mul(21 + i * 4.3).sub(t.mul(4.9)).add(i)).mul(0.38)))); sum.addAssign(line(q.y.sub(y), px.y.mul(0.55), px.y.mul(1.1)).mul(i === 2 ? 1 : 0.42)); }
      emi.assign(own.mul(min(sum, 1))); cover.assign(sum);
    }).ElseIf(at4(FACE.tube), () => {
      const x = q.x.mul(2).sub(1), glass = smoothstep(0.62, 1, abs(x)), wet = step(0.5, style), top = v.sub(oneMinus(x.mul(x)).mul(0.02).mul(wet)), lit = step(q.y, top), glowing = exp(x.mul(x).mul(-5)).mul(sin(q.y.mul(37).sub(t.mul(19))).mul(sin(q.y.mul(11).add(t.mul(7)))).mul(0.2).add(0.8)).mul(lit).add(exp(x.mul(x).mul(-7)).mul(oneMinus(smoothstep(0, 0.05, abs(q.y.sub(v))))).mul(0.9)), liquid = lit.mul(oneMinus(x.mul(x)).mul(0.5).add(0.3)), shine = line(x.add(0.42), 0.07, px.x.mul(3));
      emi.assign(own.mul(mix(glowing, liquid, wet)).mul(oneMinus(glass.mul(0.55))).add(shine.mul(0.06))); alb.assign(vec3(0.02).add(glass.mul(0.05)).add(shine.mul(0.12))); rough.assign(0.12);
    }).ElseIf(at4(FACE.grid), () => {
      const g = vec2(q.x.mul(F.z), q.y.mul(F.w)), c = floor(g), f = abs(fract(g).sub(0.5)), box = oneMinus(smoothstep(0.33, 0.43, max(f.x, f.y))), h = hash(c.x.mul(7.3).add(c.y.mul(13.1)).add(floor(t.mul(2)))), y = c.y.add(0.5).div(F.w), lit = step(y, v.mul(hash(c.x.add(3)).mul(0.34).add(0.83)));
      emi.assign(mix(own.mul(h.mul(0.05).add(0.018)), mix(own, vec3(1, 0.36, 0.08), smoothstep(0.55, 0.95, y)).mul(h.mul(0.35).add(0.65)), lit).mul(box));
    }).ElseIf(at4(FACE.belt), () => {
      const u = fract(q.x.mul(F.z).add(abs(q.y.sub(0.5)).mul(0.9)).sub(ch(CH.run).mul(F.w))), mark = smoothstep(0.42, 0.47, u).mul(oneMinus(smoothstep(0.93, 0.98, u))), rail = smoothstep(0.42, 0.47, abs(q.y.sub(0.5)));
      emi.assign(own.mul(mark.mul(v.mul(0.95).add(0.05)).mul(step(abs(q.y.sub(0.5)), 0.36)).add(rail.mul(0.22))));
    }).ElseIf(at4(FACE.line), () => { // edge of a hood, a frame or a side console: light runs along it, faster and brighter with the thrust
      const s = q.x.mul(F.z), wave = fract(s.mul(1.6).sub(ch(CH.run).mul(0.8))), pulse = smoothstep(0.55, 0.98, wave).mul(oneMinus(smoothstep(0.985, 1, wave))), core = oneMinus(abs(q.y.mul(2).sub(1)).pow(2).mul(0.55)), warn = max(ch(CH.hot), ch(CH.hurt));
      emi.assign(mix(mix(cMain, cAccent, 0.62), vec3(1, 0.1, 0.04), warn.mul(0.8)).mul(core).mul(ch(CH.boost).mul(0.5).add(0.85).add(pulse.mul(0.9)))); alb.assign(vec3(0.02)); rough.assign(0.3);
    }).Else(() => { emi.assign(cMain.mul(pow(oneMinus(q.y), 2).mul(0.085).add(0.004))); alb.assign(vec3(0.03, 0.031, 0.033)); rough.assign(0.55); });

    TSL.Discard(cover.lessThan(0.02));
    emi.mulAssign(drop.mul(ch(CH.power)).mul(light));
    // cracks spread from one point of a side that is nearly gone
    const hitAt = vec2(side.mul(3.1).add(2.3), 2.6), d = S.sub(hitAt), rr = length(d).max(0.05), theta = atan(d.y, d.x).add(sin(rr.mul(1.9)).mul(0.09)).add(sin(rr.mul(5.3)).mul(0.03)), ray = theta.div(Math.PI * 2).mul(9), id = floor(ray), off = hash(id.add(side)).mul(0.6).add(0.2);
    const reach = hash(id.add(7)).mul(9).add(3), split = abs(fract(ray).sub(off)).mul(rr).mul(0.7), web = oneMinus(smoothstep(0.02, 0.075, split)).mul(oneMinus(smoothstep(reach.mul(0.7), reach, rr))).add(oneMinus(smoothstep(0.02, 0.09, abs(rr.sub(hash(id).mul(1.3).add(1.2))))).mul(0.8)), crack = min(web, 1).mul(smoothstep(0.55, 0.8, fault)).mul(oneMinus(is(FACE.spill))).toVar();
    return mat3(mix(alb, vec3(0.42, 0.45, 0.47), crack), emi.mul(oneMinus(crack.mul(0.8))).add(vec3(0.05, 0.06, 0.065).mul(crack)), vec3(mix(rough, float(0.62), crack), 0, 0));
  })().toVar();
  mat.colorNode = shade.element(0); mat.emissiveNode = shade.element(1); mat.roughnessNode = shade.element(2).x;
  mat.userData.u = { light, main: cMain, accent: cAccent };
  return mat;
}
