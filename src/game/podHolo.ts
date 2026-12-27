// The projections beside each console (plan step 3I, note of 2026-12-27: "many do not look futuristic enough"). Two panes of smoked light float
// left and right of the pilot's view, thrown up from the console; the road between them stays free. Eight kinds of picture, all fed by the
// same drive data as the instruments (`GaugeRig.v`). Every racer has a pair, a size and colours of his own. One mesh, one draw.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { CH, type GaugeRig } from './gauges';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { Fn, If, abs, atan, attribute, clamp, cos, exp, float, floor, fract, fwidth, int, length, max, min, mix, oneMinus, select, sin, smoothstep, sqrt, step, uniform, uniformArray, uv, varying, vec2, vec3, vec4 } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

/** ring: speed and shafts · horizon: attitude · corridor: gates rushing past · drive: plan of the own pod · helix: both shafts as strands · wave: ground ahead · hex: heat · globe: course */
export type HoloKind = 'ring' | 'horizon' | 'corridor' | 'drive' | 'helix' | 'wave' | 'hex' | 'globe';
/** left pane, right pane, half width in degrees as the pilot sees it, share of the colour that comes from the binder (0 = colour of the panel), bend: 0 flat … 1 wrapped round the pilot */
export const HOLO: Record<string, [HoloKind, HoloKind, number, number, number]> = {
  aurora: ['drive', 'horizon', 9.5, 0.15, 0.6], brute: ['drive', 'corridor', 11, 0.2, 0.2], gasvaro: ['hex', 'drive', 10, 0.55, 0.5], bomquad: ['globe', 'drive', 10, 0.2, 0.4], mavik: ['wave', 'ring', 11, 0.6, 1], rattis: ['hex', 'corridor', 9, 0.1, 0.9], aldo: ['corridor', 'hex', 9.5, 0.75, 0.6], teemo: ['drive', 'globe', 10.5, 0.7, 0.3],
  elana: ['horizon', 'wave', 10, 0.55, 1], odo: ['globe', 'hex', 9.5, 0.7, 0.2], cyclone: ['ring', 'drive', 10, 0.3, 0.3], halo: ['ring', 'horizon', 10.5, 0.65, 1], manta: ['horizon', 'corridor', 11, 0.1, 0.7], volt: ['helix', 'hex', 10, 0.8, 0.4], kestrel: ['horizon', 'ring', 10, 0.2, 0.4], vanta: ['corridor', 'wave', 11, 0.45, 1],
  codex: ['drive', 'wave', 10, 0.45, 1], vesper: ['wave', 'globe', 10, 0.25, 0.6], bastion: ['drive', 'hex', 11, 0.05, 0.1], gpt01: ['hex', 'helix', 10.5, 0.35, 0.2], silex: ['corridor', 'drive', 9.5, 0, 0.8], nautil: ['wave', 'horizon', 9.5, 0.85, 0.3], vortex: ['ring', 'corridor', 10, 0.85, 0.6], khepra: ['globe', 'ring', 10.5, 0.45, 0.8], helix: ['helix', 'globe', 10.5, 0.4, 0.9], cinder: ['corridor', 'ring', 10.5, 0.6, 0.5],
};
const DEG = Math.PI / 180;
/** So many degrees left and right of straight ahead stay free: there are the engines and the road. */
export const HOLO_FREE = 10.5;
/** height of a pane as a share of its width */
const TALL = 0.8;

/** Both panes, each with a second layer behind it and the light cone below, in the space of the instruments. `eye` = the pilot's, `panel` = the instrument mesh they rise from. */
export function holoGeometry(id: string, panel: THREE.BufferGeometry, eye: THREE.Vector3) {
  const [, , wide, , bend] = HOLO[id] ?? ['ring', 'drive', 10, 0.3, 0.5], p = panel.attributes.position, seg = 14, pos: number[] = [], tex: number[] = [], lay: number[] = [], sid: number[] = [], idx: number[] = [], view: { lo: number; hi: number; mid: number }[] = [];
  let far = 0, n = 0; for (let i = 0; i < p.count; i++) { const x = p.getX(i) - eye.x, z = p.getZ(i) - eye.z; if (z > 0 && Math.abs(Math.atan2(x, z)) < 12 * DEG) { far += Math.hypot(x, z); n++; } } if (!n) return null; far = far / n * 1.03;
  const at = (a: number, e: number, d: number, mid: number) => { const flat = d / Math.cos(a - mid), r = d + (flat - d) * (1 - bend); return [eye.x - Math.sin(a) * r, eye.y + Math.tan(e) * d, eye.z + Math.cos(a) * r]; }; // (+x is the pilot's left)
  for (const side of [-1, 1]) {
    const mid = side * (HOLO_FREE + wide); let top = -24;
    // upper edge of the console below this pane, in degrees above the horizon
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) - eye.x, y = p.getY(i) - eye.y, z = p.getZ(i) - eye.z; if (z <= 0 || Math.abs(Math.atan2(-x, z) / DEG - mid) > wide) continue; top = Math.max(top, Math.atan2(y, Math.hypot(x, z)) / DEG); }
    const lo = Math.max(-9, Math.min(-1.5, top + 1.6)), hi = lo + 2 * wide * TALL, m = mid * DEG; view.push({ lo, hi, mid });
    for (const [layer, d, grow] of [[1, far * 1.14, 1.06], [0, far, 1]]) {
      const b = pos.length / 3, c = (lo + hi) / 2, half = (hi - lo) / 2 * grow;
      for (let i = 0; i <= seg; i++) for (const s of [0, 1]) { pos.push(...at(m + (i / seg - 0.5) * 2 * wide * grow * DEG, (c + (s * 2 - 1) * half) * DEG, d, m)); tex.push(i / seg, s); lay.push(layer); sid.push(side); }
      for (let i = 0; i < seg; i++) { const q = b + i * 2; idx.push(q, q + 2, q + 3, q, q + 3, q + 1); }
    }
    const b = pos.length / 3; for (const [x, y, z, u, v] of [[...at(m * 0.94, (lo - 5) * DEG, far * 0.97, m), 0.5, 0], [...at(m - wide * 0.9 * DEG, lo * DEG, far, m), 0, 1], [...at(m + wide * 0.9 * DEG, lo * DEG, far, m), 1, 1]] as number[][]) { pos.push(x, y, z); tex.push(u, v); lay.push(2); sid.push(side); } idx.push(b, b + 1, b + 2);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(tex, 2)); g.setAttribute('aLayer', new THREE.Float32BufferAttribute(lay, 1)); g.setAttribute('aSide', new THREE.Float32BufferAttribute(sid, 1)); g.setIndex(idx); g.computeBoundingSphere();
  g.userData.view = view; return g;
}

export function holoMaterial(id: string, rig: GaugeRig, main: THREE.Color, accent: THREE.Color) {
  // light on top of smoked glass: colour is added, `opacity` darkens what lies behind, so the picture holds against a bright sky
  const [left, right, , share] = HOLO[id] ?? ['ring', 'drive', 10, 0.3, 0.5], aspect = 1 / TALL, m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, side: THREE.DoubleSide, fog: false });
  const vals = uniformArray(rig.v as unknown as number[], 'float'), ch = (c: number): N => vals.element(int(c)), rich = (c: THREE.Color) => { const k = Math.max(c.r, c.g, c.b, 0.01); return new THREE.Color((c.r / k) ** 2.1, (c.g / k) ** 2.1, (c.b / k) ** 2.1); }, // (light on a bright sky turns pale: start from a deeper colour)
    M: N = uniform(rich(main.clone().lerp(accent, share))), A: N = uniform(rich(accent.clone().lerp(main, share * 0.4))), light = uniform(1), layer = varying(attribute('aLayer', 'float')), side_ = varying(attribute('aSide', 'float'));
  const lit = Fn(() => {
    const t = ch(CH.clock), run = ch(CH.run), speed = ch(CH.speed), q = uv().mul(2).sub(1).toVar(), p = vec2(q.x.mul(aspect), q.y).toVar(), aa = clamp(fwidth(p.y).mul(1.1), 0.002, 0.08).toVar(), r = length(p).toVar(), a = atan(p.x, p.y).div(Math.PI * 2).toVar(), back = step(0.5, layer).mul(step(layer, 1.5)).toVar();
    const ln = (d: N, w: number | N): N => oneMinus(smoothstep(float(w), aa.add(w), abs(d))), band = (x: N, lo: number | N, hi: number | N): N => smoothstep(float(lo).sub(aa), float(lo), x).mul(oneMinus(smoothstep(float(hi), aa.add(hi), x)));
    const state = (h: N): N => mix(vec3(1, 0.12, 0.05), mix(vec3(1, 0.62, 0.12), M, smoothstep(0.5, 0.75, h)), smoothstep(0.2, 0.42, h));
    const front = vec3(0).toVar(), rear = vec3(0).toVar();
    const paint = (kind: HoloKind) => {
    if (kind === 'ring') {
      const s = a.div(0.8).add(0.5), on = step(0, s).mul(step(s, 1)), cut = step(0.16, fract(s.mul(56)));
      front.addAssign(M.mul(band(r, 0.76, 0.89).mul(on).mul(cut).mul(mix(float(0.13), float(1), step(s, speed)))));
      front.addAssign(A.mul(band(r, 0.76, 0.93).mul(ln(s.sub(speed), 0.004)).mul(1.6)).add(M.mul(ln(r.sub(0.96), 0.004).mul(0.5))));
      const h = p.y.div(0.52).mul(0.5).add(0.5), side = select(p.x.lessThan(0), ch(CH.rpm0), ch(CH.rpm1)); front.addAssign(A.mul(band(r, 0.46, 0.55).mul(step(0.14, abs(p.x))).mul(step(0.2, fract(h.mul(14)))).mul(mix(float(0.12), float(0.9), step(h, side)))));
      rear.addAssign(M.mul(ln(r.sub(0.66), 0.006).mul(step(0.35, fract(a.mul(18).add(t.mul(0.07))))).add(ln(r.sub(0.34), 0.005).mul(step(0.5, fract(a.mul(8).sub(t.mul(0.16)))))).mul(0.55)));
    } else if (kind === 'horizon') {
      const ro = ch(CH.roll), x = p.x.mul(cos(ro)).sub(p.y.mul(sin(ro))), y = p.x.mul(sin(ro)).add(p.y.mul(cos(ro))).add(ch(CH.pitch).mul(2.4)), k = y.div(0.3), rung = ln(fract(k.add(0.5)).sub(0.5).mul(0.3), 0.007).mul(band(abs(x), 0.3, 0.62)).mul(step(0.4, abs(k)));
      front.addAssign(M.mul(rung.mul(0.6)).add(A.mul(ln(y, 0.012).mul(step(0.16, abs(x))).mul(1.2))).add(M.mul(max(ln(p.y, 0.012).mul(band(abs(p.x), 0.06, 0.24)), ln(r.sub(0.05), 0.008)).mul(1.3))));
      const edge = float(aspect * 0.86), tape = (v: N, s: number): N => band(p.x.mul(s), edge.sub(0.1), edge).mul(ln(fract(p.y.mul(3).add(v)).sub(0.5).div(3), 0.007)).add(ln(p.x.mul(s).sub(edge.add(0.03)), 0.005)); front.addAssign(M.mul(tape(speed.mul(24), -1).add(tape(ch(CH.height).mul(12), 1)).mul(0.75)));
      rear.addAssign(M.mul(step(y, -0.03).mul(max(ln(fract(float(0.3).div(max(y.negate(), 0.04)).add(run)).sub(0.5), 0.05), ln(fract(x.div(max(y.negate(), 0.05)).mul(0.5)).sub(0.5), 0.03))).mul(smoothstep(0, -0.6, y)).mul(0.45)));
    } else if (kind === 'corridor') {
      for (let i = 0; i < 6; i++) {
        const z = fract(float(i / 6).sub(run.mul(0.45))), s = float(0.2).div(z.mul(1.5).add(0.18)), c = vec2(ch(CH.roll).mul(z).mul(-1.5), ch(CH.pitch).mul(z).mul(1.6).sub(z.mul(0.05))), d = abs(p.sub(c)), gate = max(max(d.x.div(1.75), d.y), d.x.div(1.75).add(d.y).mul(0.74)).sub(s), near = oneMinus(z);
        front.addAssign(mix(A, M, near).mul(ln(gate, near.mul(0.014).add(0.003))).mul(near.mul(0.85).add(0.15)).mul(smoothstep(0, 0.12, z)));
      }
      const c = abs(p.x).mul(0.8).add(p.y), arrow = ln(fract(c.mul(4.5).sub(t.mul(2.2))).sub(0.5).mul(0.22), 0.028).mul(step(abs(p.x), 0.2)).mul(band(p.y, -0.42, 0.3)); front.addAssign(A.mul(arrow).mul(ch(CH.boost).mul(1.1).add(0.12)));
      const bar = band(p.y, -0.97, -0.9), s = p.x.div(aspect * 1.7).add(0.5); rear.addAssign(M.mul(bar.mul(step(0.12, fract(s.mul(40)))).mul(step(0, s)).mul(step(s, 1)).mul(mix(float(0.12), float(1), step(s, speed)))));
    } else if (kind === 'drive') {
      for (const s of [-1, 1]) {
        const hp = ch(s < 0 ? CH.hp0 : CH.hp1), rpm = ch(s < 0 ? CH.rpm0 : CH.rpm1), e = p.sub(vec2(s * 0.72, 0.24)), taper = float(0.17).sub(e.y.mul(-0.07)), out = max(abs(e.x).sub(taper), abs(e.y).sub(0.56)), h = e.y.add(0.56).div(1.12), c = state(hp);
        front.addAssign(c.mul(ln(out, 0.009).mul(1.1)).add(c.mul(step(out, -0.03).mul(step(h, hp)).mul(step(0.2, fract(h.mul(16)))).mul(0.34))).add(A.mul(step(abs(e.x), 0.035).mul(band(h, 0.06, 0.94)).mul(step(h, rpm)).mul(0.9))));
        const f = e.y.add(0.6).negate(), flame = step(0, f).mul(smoothstep(ch(CH.boost).mul(0.34).add(0.09), 0, f)).mul(oneMinus(smoothstep(0, 0.13, abs(e.x)))); front.addAssign(A.mul(flame).mul(1.2));
        rear.addAssign(M.mul(ln(p.x.sub(p.y.add(0.7).mul(s * 1.02)), 0.006).mul(band(p.y, -0.68, -0.33)).mul(0.6)));
      }
      const bolt = sin(p.x.mul(31).add(t.mul(23))).mul(sin(p.x.mul(13).sub(t.mul(17)))).mul(0.06); front.addAssign(A.mul(ln(p.y.sub(0.42).sub(bolt), 0.012).mul(step(abs(p.x), 0.55)).mul(ch(CH.binder)).mul(1.4)));
      const c = p.sub(vec2(0, -0.78)); front.addAssign(M.mul(ln(abs(c.x).mul(1.7).add(abs(c.y)).sub(0.17), 0.01).mul(1.1)));
    } else if (kind === 'helix') {
      const ph = p.x.mul(3.4).add(run.mul(2.2)), y0 = sin(ph).mul(ch(CH.rpm0).mul(0.34).add(0.36)), y1 = sin(ph.add(Math.PI)).mul(ch(CH.rpm1).mul(0.34).add(0.36)), z = cos(ph), ends = oneMinus(smoothstep(aspect * 0.72, aspect * 0.98, abs(p.x)));
      front.addAssign(M.mul(ln(p.y.sub(y0), z.mul(0.012).add(0.022))).mul(z.mul(0.35).add(0.75)).add(A.mul(ln(p.y.sub(y1), z.mul(-0.012).add(0.022))).mul(z.mul(-0.35).add(0.75))).mul(ends));
      const rung = ln(fract(ph.div(0.52)).sub(0.5).mul(0.16), 0.007).mul(band(p.y, min(y0, y1), max(y0, y1))); rear.addAssign(mix(M, A, step(0, p.y)).mul(rung).mul(ends).mul(0.7)); front.addAssign(M.mul(ln(abs(p.y).sub(0.93), 0.006).mul(step(abs(p.x).div(aspect), speed)).mul(0.9)));
    } else if (kind === 'wave') {
      for (let i = 0; i < 7; i++) {
        const z = float(i / 6), way = floor(run.mul(1.4)).add(i), x = p.x.mul(z.mul(0.8).add(1)), h = sin(x.mul(2.7).add(way.mul(1.9))).mul(sin(x.mul(5.3).sub(way.mul(2.7)))).mul(0.5).add(0.5).mul(speed.mul(0.24).add(0.12)).mul(oneMinus(z.mul(0.5))), y = float(-0.86).add(z.mul(1.35)).add(h);
        (i % 2 ? rear : front).addAssign(mix(A, M, z).mul(ln(p.y.sub(y), 0.011).add(oneMinus(smoothstep(0, 0.16, y.sub(p.y))).mul(step(p.y, y)).mul(0.12))).mul(oneMinus(z.mul(0.45))));
      }
      front.addAssign(A.mul(ln(p.x, 0.006).mul(band(p.y, 0.62, 0.95)).add(ln(abs(p.x).add(p.y.sub(0.55)).sub(0.1), 0.01).mul(band(p.y, 0.5, 0.66)))));
    } else if (kind === 'hex') {
      const s = p.mul(4.4), g = vec2(1, 1.7320508), c1 = floor(s.div(g)).add(0.5).mul(g), c2 = floor(s.div(g).sub(0.5)).add(1).mul(g), d1 = s.sub(c1), d2 = s.sub(c2), first = step(length(d1), length(d2)), d = abs(mix(d2, d1, first)), c = mix(c2, c1, first).div(4.4), hexagon = max(d.x, d.x.mul(0.5).add(d.y.mul(0.8660254))), far = length(c.mul(vec2(1 / aspect * 1.15, 1)));
      const lit = step(far, ch(CH.heat).mul(0.95).add(0.08)), hot = mix(M, vec3(1, 0.24, 0.05), smoothstep(0.5, 0.95, far)), pulse = sin(far.mul(9).sub(t.mul(3))).mul(0.2).add(0.8), inside = oneMinus(smoothstep(0.92, 1.02, far));
      front.addAssign(hot.mul(ln(hexagon.sub(0.42), 0.03).mul(0.75).add(oneMinus(smoothstep(0.3, 0.42, hexagon)).mul(0.36)).mul(lit).mul(pulse)).add(M.mul(ln(hexagon.sub(0.42), 0.02).mul(0.16))).mul(inside));
      rear.addAssign(A.mul(ln(max(abs(p.x).div(aspect), abs(p.y)).sub(0.97), 0.008).mul(step(0.5, max(abs(q.x), abs(q.y)))).mul(step(0.62, max(min(abs(q.x), abs(q.y)), 0))).mul(1.2)));
    } else {
      const R = 0.86, z = sqrt(max(float(R * R).sub(r.mul(r)), 0)), lat = p.y.div(R).asin(), lon = atan(p.x, z).add(run.mul(0.5)), on = step(r, R), grid = max(ln(fract(lon.div(0.5236)).sub(0.5).mul(0.5236).mul(cos(lat)), 0.012), ln(fract(lat.div(0.3927).add(0.5)).sub(0.5).mul(0.3927), 0.01));
      front.addAssign(M.mul(on.mul(grid).mul(z.mul(0.7).add(0.25)).mul(0.75).add(ln(r.sub(R), 0.01)).add(on.mul(exp(z.mul(-5))).mul(0.3)))); front.addAssign(A.mul(ln(lat, 0.03).mul(on).mul(step(fract(lon.div(Math.PI * 2)), speed)).mul(1.4)));
      const o = vec2(p.x.mul(0.94).add(p.y.mul(0.34)), p.y.mul(0.94).sub(p.x.mul(0.34)).mul(3.6)), orbit = length(o); rear.addAssign(A.mul(ln(orbit.sub(1.28), 0.02).mul(step(0.3, fract(atan(o.x, o.y).div(Math.PI * 2).mul(20).add(t.mul(0.4))))).mul(ch(CH.binder).mul(0.8).add(0.1))));
    }
    };
    If(side_.lessThan(0), () => paint(left)).Else(() => paint(right));
    // corner brackets and a hair line round the pane
    const rim = max(abs(q.x), abs(q.y)), corner = step(0.74, abs(q.x)).mul(step(0.7, abs(q.y))); front.addAssign(M.mul(ln(rim.sub(0.965), 0.007).mul(corner.mul(1.1).add(0.2)))); rear.addAssign(A.mul(ln(fract(p.y.mul(5)).sub(0.5).div(5), 0.004).mul(ln(abs(q.x).sub(0.93), 0.03)).mul(0.5)));
    // the picture trembles and tears when a side fails, and a hot drive pushes it towards red
    const sick = max(ch(CH.fault0), ch(CH.fault1)), rows = sin(q.y.mul(70).add(t.mul(3))).mul(0.12).add(0.88), torn = oneMinus(step(0.72, fract(sin(floor(q.y.mul(9)).mul(12.9).add(floor(t.mul(12)).mul(4.1))).mul(43758.5))).mul(sick).mul(0.85)), fade = smoothstep(1, 0.985, rim);
    const picture = mix(front, rear.mul(0.75), back).mul(rows).mul(torn).mul(fade), cone = M.mul(uv().y.oneMinus().mul(0.11).add(0.012)).mul(oneMinus(abs(q.x).mul(0.6))).mul(sin(uv().x.mul(90)).mul(0.25).add(0.75));
    const glass = fade.mul(step(layer, 0.5)).mul(q.y.mul(0.05).add(0.64)).mul(torn.mul(0.5).add(0.5));
    return vec4(mix(mix(picture, vec3(1, 0.16, 0.06).mul(TSL.luminance(picture)).mul(1.5), ch(CH.hot).mul(0.7)), cone, step(1.5, layer)).mul(light).mul(1.3).add(M.mul(glass).mul(0.05)).mul(ch(CH.power)), glass.mul(ch(CH.power)));
  })().toVar();
  m.colorNode = lit.rgb; m.opacityNode = lit.a; m.userData.u = { light };
  return m;
}
