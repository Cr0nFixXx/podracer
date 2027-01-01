// ===== What escapes from pipes: steam, smoke, burning gas, vapour that is sucked in (plan step 2MA) =====
// Puffs live in the shader: every one is a quad that always faces the eye, its age comes from the clock and its own seed. Nothing is moved
// by the processor. Light of lamps that hang in a tunnel is worked out once per corner (`bakeLamps`) and laid over the paint of the
// building parts (`lampLit`): real lights would cost every lit material a texture.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { WX, WZ } from '../duneSand';
import { macroTexture } from '../textures';
import { DAYLIGHT } from './glacier';
import { uniform } from './shared';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { attribute, cameraProjectionMatrix, cameraViewMatrix, clamp, cos, exp, float, fract, max, mix, modelWorldMatrix, normalMap, oneMinus, positionWorld, pow, sin, smoothstep, sqrt, texture, time, uv, varying, vec2, vec3, vec4 } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
type V = THREE.Vector3;

/** Clock of the race, s: what blows in step with a gate has to know it. The course sets it once per picture. */
export const RACE: { value: number } & N = uniform(0);

/** One spout. `way` = where a puff ends up (m), `from` … `to` = its size, `n` puffs live at once, each for `life` s. */
export interface Spout { at: V; way: V; from: number; to: number; n: number; life: number; seed: number; /** 0 … 1 */ thick?: number; /** blows only for the share `duty` of a period of the race, starting at `phase` (0 … 1) */ beat?: { period: number; phase: number; duty: number }; /** m a puff wanders about */ wild?: number }

export function spoutGeometry(list: Spout[]): THREE.BufferGeometry {
  const total = list.reduce((a, s) => a + s.n, 0), n = total * 4, home = new Float32Array(n * 3), way = new Float32Array(n * 3), puff = new Float32Array(n * 4), beat = new Float32Array(n * 4), dense = new Float32Array(n), uvs = new Float32Array(n * 2), idx: number[] = []; let k = 0;
  const box = new THREE.Box3();
  for (const s of list) {
    box.expandByPoint(s.at); box.expandByPoint(s.at.clone().add(s.way).addScalar(s.to)); box.expandByPoint(s.at.clone().add(s.way).addScalar(-s.to));
    for (let i = 0; i < s.n; i++) {
      const q = (s.seed + i * 0.61803399) % 1; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
      for (let c = 0; c < 4; c++, k++) { home.set([s.at.x, s.at.y, s.at.z], k * 3); way.set([s.way.x, s.way.y, s.way.z], k * 3); puff.set([(i + q) / s.n, 1 / s.life, s.from, s.to], k * 4); beat.set([s.beat?.period ?? 0, s.beat?.phase ?? 0, s.beat?.duty ?? 1, s.wild ?? s.to * 0.35], k * 4); dense[k] = s.thick ?? 0.7; uvs.set([c & 1, c >> 1], k * 2); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(home, 3)); g.setAttribute('aWay', new THREE.BufferAttribute(way, 3)); g.setAttribute('aPuff', new THREE.BufferAttribute(puff, 4)); g.setAttribute('aBeat', new THREE.BufferAttribute(beat, 4)); g.setAttribute('aThick', new THREE.BufferAttribute(dense, 1)); g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2)); g.setIndex(idx);
  g.boundingBox = box; g.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); return g;
}
export interface PlumeLook { /** colour in daylight */ tint: [number, number, number]; /** what lamps and fires add near its root, linear */ glow?: [number, number, number]; /** how fast that light is lost on the way up (2.2 = slowly, smoke 9) */ root?: number; /** m the wind carries it off over its life */ drift?: number; /** fire instead of vapour */ fire?: boolean; /** underground: this much light instead of the day outside (white steam glared in the dark pump room) */ inside?: number }
export function plumeSkin(look: PlumeLook, name: string): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: !look.fire, ...(look.fire ? { blending: THREE.AdditiveBlending } : {}) }); m.name = name;
  const puff = attribute('aPuff', 'vec4'), beat = attribute('aBeat', 'vec4'), way = attribute('aWay', 'vec3'), home = attribute('position', 'vec3'), seed = puff.x, age = fract(time.mul(puff.y).add(seed)), slow = oneMinus(pow(oneMinus(age), 1.7)), wild = beat.w;
  const turn = seed.mul(41.7), sway = vec3(sin(turn.add(age.mul(3.1))), sin(turn.mul(1.7).add(age.mul(2.3))).mul(0.45), cos(turn.mul(1.3).add(age.mul(2.7)))).mul(wild).mul(slow);
  // (the spouts stand in the frame of their part of the course: without its matrix the smoke of the burning hollow rose at the middle of the world)
  const at = modelWorldMatrix.mul(vec4(home.add(way.mul(slow)), 1)).xyz.add(sway).add(vec3(WX, 0, WZ).mul(age.mul(age)).mul(look.drift ?? 0)), size = mix(puff.z, puff.w, sqrt(age)), spin = turn.add(age.mul(fract(seed.mul(7.3)).sub(0.5)).mul(2.6)), c = uv().sub(0.5).mul(2), corner = vec2(c.x.mul(cos(spin)).sub(c.y.mul(sin(spin))), c.x.mul(sin(spin)).add(c.y.mul(cos(spin)))).mul(size);
  const eye = cameraViewMatrix.mul(vec4(at, 1)); m.vertexNode = cameraProjectionMatrix.mul(eye.add(vec4(corner, 0, 0)));
  // (in step with the race: 1 while it blows, soft at both ends; a period of 0 = it never stops)
  const ph = fract(RACE.div(max(beat.x, 0.01)).add(beat.y)), blow = mix(float(1), smoothstep(0, 0.03, ph).mul(oneMinus(smoothstep(beat.z.mul(0.75), beat.z.add(0.04), ph))), smoothstep(0.005, 0.02, beat.x));
  const vAge = varying(age), vSeed = varying(seed), vDepth = varying(eye.z.negate()), vBlow = varying(blow), vThick = varying(attribute('aThick', 'float')), mac = macroTexture();
  const n1 = texture(mac, c.mul(0.17).add(vSeed.mul(vec2(3.7, 7.9))).add(vAge.mul(0.09))).r, n2 = texture(mac, c.mul(0.46).add(vSeed.mul(vec2(9.1, 2.3))).sub(vAge.mul(0.16))).g, r = c.length();
  const body = oneMinus(smoothstep(0.12, 0.98, r.add(n1.sub(0.5).mul(1.15)).add(n2.sub(0.5).mul(0.5)))), life = smoothstep(0, 0.07, vAge).mul(pow(oneMinus(vAge), 1.25)), near = smoothstep(1.2, 9, vDepth);
  const alpha = clamp(body.mul(life).mul(vThick).mul(vBlow).mul(near), 0, 0.92);
  if (look.fire) { const heat = body.mul(oneMinus(vAge)); m.colorNode = vec4(mix(mix(vec3(0.7, 0.06, 0.005), vec3(1, 0.3, 0.03), smoothstep(0.1, 0.5, heat)), vec3(1, 0.72, 0.28), smoothstep(0.5, 0.95, heat)).mul(alpha).mul(2.7), 1); return m; }
  const day = look.inside ? float(look.inside) : DAYLIGHT.mul(DAYLIGHT.mul(0.62).add(0.38)).add(0.008), shade = mix(float(0.62), float(1.08), n1.mul(0.6).add(c.y.mul(0.2)).add(0.3)); // (lit from above)
  m.colorNode = vec4(vec3(...look.tint).mul(day).mul(shade).add(vec3(...(look.glow ?? [0, 0, 0])).mul(pow(oneMinus(vAge), look.root ?? 2.2)).mul(n2.mul(0.7).add(0.5))), alpha); return m;
}

/** Broad, low flames over a liquid that burns. uv in metres along the sheet and 0 … 1 upwards, `aSeed` its own beat. */
export function blazeSkin(): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false }), u = uv(), sd = attribute('aSeed', 'float'), edge = attribute('aEdge', 'float'), mac = macroTexture(), t = time.add(sd.mul(17.3)); m.name = 'Seebrand';
  const big = texture(mac, vec2(u.x.mul(1 / 21).add(sd), u.y.mul(0.3).sub(t.mul(0.21)))).r, mid = texture(mac, vec2(u.x.mul(1 / 7.3).add(sd.mul(3.1)), u.y.mul(0.62).sub(t.mul(0.55)))).g, thin = texture(mac, vec2(u.x.mul(1 / 2.6), u.y.mul(1.2).sub(t.mul(1.05)).add(sd))).r, beat = texture(mac, vec2(sd.add(time.mul(0.17)), 0.6)).g.mul(0.5).add(0.74);
  const k = smoothstep(0.3, 0.66, big.mul(0.6).add(mid.mul(0.38)).add(thin.mul(0.2)).add(oneMinus(u.y).mul(0.36)).sub(u.y.mul(0.5)).sub(0.1)).mul(edge).mul(smoothstep(0, 0.05, u.y)), heat = k.mul(oneMinus(u.y.mul(0.72)));
  m.colorNode = vec4(mix(mix(vec3(0.62, 0.05, 0.004), vec3(1, 0.27, 0.02), smoothstep(0.08, 0.48, heat)), vec3(1, 0.7, 0.24), smoothstep(0.5, 0.95, heat)).mul(k).mul(beat).mul(2.5), 1); return m;
}
/** Sheets of flame that cross each other, `wide` × `high` metres each. */
export function blazeGeometry(list: { p: V; wide: number; high: number; seed: number }[]): THREE.BufferGeometry {
  const pos: number[] = [], uvs: number[] = [], sd: number[] = [], ed: number[] = [], idx: number[] = [], A = 8, B = 5;
  for (const { p, wide, high, seed } of list) for (let c = 0; c < 2; c++) {
    const from = pos.length / 3, a = seed * 6.283 + c * 1.57, w = wide * (c ? 0.72 : 1), cs = Math.cos(a), sn = Math.sin(a); for (let i = 0; i <= A; i++) for (let j = 0; j <= B; j++) { const e = i / A, v = j / B, x = (e - 0.5) * w, bow = Math.sin(e * 7 + seed * 20) * wide * 0.07, lean = high * 0.42 * v ** 1.6; pos.push(p.x + cs * x - sn * bow + WX * lean, p.y + v * high, p.z + sn * x + cs * bow + WZ * lean); uvs.push(x + seed * 90, v); sd.push((seed + c * 0.37) % 1); ed.push(Math.min(1, 4 * e * (1 - e) * 1.5)); }
    for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) { const e = from + i * (B + 1) + j, f = e + B + 1; idx.push(e, f, e + 1, e + 1, f, f + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setAttribute('aSeed', new THREE.Float32BufferAttribute(sd, 1)); g.setAttribute('aEdge', new THREE.Float32BufferAttribute(ed, 1)); g.setIndex(idx); g.computeBoundingSphere(); return g;
}
/** Liquid methane with oil on it. `burn` = parts of it are on fire: they glow through the film. Flat, uv unused, places from the world. */
export function slickSkin(burn: boolean): THREE.MeshStandardNodeMaterial {
  const m = new THREE.MeshStandardNodeMaterial({ metalness: 0, transparent: !burn, depthWrite: burn }), p = positionWorld.xz, mac = macroTexture(), drift = vec2(WX, WZ).mul(time.mul(0.35)); m.name = burn ? 'Brennender See' : 'Methanlache'; m.envMapIntensity = burn ? 0.22 : 0.9;
  const wide = texture(mac, p.mul(1 / 61).sub(drift.mul(1 / 61))), mid = texture(mac, p.mul(1 / 17).add(wide.rg.mul(0.16)).sub(drift.mul(1 / 34))), fine = texture(mac, p.mul(1 / 4.7).sub(drift.mul(1 / 9))), film = smoothstep(0.44, 0.62, wide.r.mul(0.55).add(mid.g.mul(0.45)));
  m.colorNode = vec4(mix(vec3(0.045, 0.078, 0.022), vec3(0.014, 0.0125, 0.01), film), burn ? 1 : clamp(attribute('aRim', 'float').mul(1.7).sub(mid.r.mul(0.75)), 0, 0.93)); m.roughnessNode = (burn ? mix(float(0.42), float(0.3), film) : mix(float(0.2), float(0.07), film)).add(fine.g.mul(0.08));
  m.normalNode = normalMap(vec4(fine.rg.sub(0.5).mul(0.16).add(mid.rg.sub(0.5).mul(0.2)).add(0.5), 1, 1));
  if (burn) { const run = texture(mac, p.mul(1 / 29).add(time.mul(vec2(0.011, -0.007)))).r, lick = texture(mac, p.mul(1 / 6.5).sub(time.mul(vec2(0.05, 0.032)))).g, hot = smoothstep(0.38, 0.66, run.mul(0.62).add(lick.mul(0.4))); m.emissiveNode = mix(vec3(0.42, 0.035, 0.002), vec3(1, 0.42, 0.07), hot).mul(hot).mul(lick.mul(0.8).add(0.5)).mul(1.9); }
  return m;
}
/** Vapour that a fan draws in. uv.x = round the axis (0 … 1), uv.y = 0 far out … 1 in the mouth. */
export function drawSkin(): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }), u = uv(), sd = attribute('aSeed', 'float'), mac = macroTexture(), run = time.mul(0.3); m.name = 'Methansog';
  const swirl = u.x.add(u.y.mul(0.55)).add(sd), a = texture(mac, vec2(swirl.mul(3), u.y.mul(0.62).sub(run.mul(0.55)).add(sd.mul(5)))).r, b = texture(mac, vec2(swirl.mul(7), u.y.mul(1.7).sub(run.mul(1.4)))).g, c = texture(mac, vec2(swirl.mul(13).add(0.3), u.y.mul(2.9).sub(run.mul(2.5)))).r;
  const body = pow(smoothstep(0.4, 0.86, a.mul(0.5).add(b.mul(0.38)).add(c.mul(0.24)).add(u.y.mul(0.05))), 1.6), ends = smoothstep(0, 0.22, u.y).mul(oneMinus(smoothstep(0.93, 1, u.y))), near = smoothstep(2, 14, positionWorld.sub(TSL.cameraPosition).length()), day = DAYLIGHT.mul(DAYLIGHT.mul(0.6).add(0.4)).add(0.012);
  m.colorNode = vec4(mix(vec3(0.15, 0.225, 0.055), vec3(0.34, 0.4, 0.17), b).mul(day), clamp(body.mul(ends).mul(near).mul(attribute('aThick', 'float')), 0, 0.34)); return m;
}
/** Light a lamp throws on the ground: additive, no edge. uv = −1 … 1, `aTint` its colour, w > 0: it beats like a warning lamp. */
export function poolSkin(): THREE.MeshBasicNodeMaterial {
  // (2QE, 2027-01-01: both sides. `pools` winds its triangles downwards, so from above this light was never drawn, neither on Malastare nor in the pit)
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 }), u = uv(), t = attribute('aTint', 'vec4'), p = positionWorld, small = texture(macroTexture(), p.xz.mul(1 / 5.3)).r; m.name = 'Lampenschein';
  m.colorNode = vec4(t.rgb.mul(exp(u.length().mul(-3.1)).sub(0.045).max(0)).mul(small.mul(0.8).add(0.5)).mul(mix(float(1), beaconBeat(), t.w)), 1); return m;
}

/** warning lamps turn: a beam comes round every two seconds, neighbours one after the other */
export const beaconBeat = (): N => pow(max(sin(time.mul(3.1).add(positionWorld.x.mul(0.021)).add(positionWorld.z.mul(0.027))), 0), 5).mul(1.9).add(0.05);
const fireBeat = (): N => texture(macroTexture(), vec2(time.mul(0.29), 0.37)).g.mul(0.9).add(texture(macroTexture(), vec2(time.mul(0.83), 0.71)).r.mul(0.35)).add(0.32);
export interface Lamp { p: V; c: [number, number, number]; /** light at one metre */ k: number; /** goes into the channel that beats */ beat?: boolean }
/** Light of `lamps` on every corner of `g`, both in the same frame. `aGlow`: rgb steady, w what beats (its colour belongs to the material). */
export function bakeLamps(g: THREE.BufferGeometry, lamps: Lamp[], reach = 36): THREE.BufferGeometry {
  const p = g.attributes.position, n = g.attributes.normal, out = new Float32Array(p.count * 4);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), nx = n.getX(i), ny = n.getY(i), nz = n.getZ(i); for (const l of lamps) { const dx = l.p.x - x, dy = l.p.y - y, dz = l.p.z - z, d2 = dx * dx + dy * dy + dz * dz; if (d2 > reach * reach) continue; const d = Math.sqrt(d2) + 1e-4, f = ((nx * dx + ny * dy + nz * dz) / d) * 0.82 + 0.18; if (f <= 0) continue; const e = (l.k * f) / (d2 + 5); if (l.beat) out[i * 4 + 3] += e; else { out[i * 4] += e * l.c[0]; out[i * 4 + 1] += e * l.c[1]; out[i * 4 + 2] += e * l.c[2]; } } }
  g.setAttribute('aGlow', new THREE.BufferAttribute(out, 4)); return g;
}
/** The skin of the building parts under the light of `bakeLamps`. `beat`: red warning lamps, or a fire. */
export function lampLit(skin: THREE.Material, beat: 'beacon' | 'fire', name: string): THREE.Material {
  const m = skin.clone() as THREE.MeshStandardNodeMaterial, own = (skin as THREE.MeshStandardNodeMaterial).colorNode as N; m.name = name; if (!own) return m;
  const l = attribute('aGlow', 'vec4'), light = l.rgb.add((beat === 'beacon' ? vec3(1, 0.045, 0.015).mul(beaconBeat()) : vec3(1, 0.36, 0.09).mul(fireBeat())).mul(l.w)); m.emissiveNode = ((skin as THREE.MeshStandardNodeMaterial).emissiveNode as N ?? vec3(0)).add(own.rgb.mul(light)); return m;
}
