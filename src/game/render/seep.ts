// ===== What gas and oil leave behind on their own (plan step 2MB) =====
// Blisters: skins of mineral full of glowing gas, they swell on the rock and some burst. Resin: hydrocarbon that dripped for ages, black at
// the root and amber at the tip, or pale where it froze out of a cold pipe. Rime on a methane shore, the glass of a pressure capsule.
// No picture of its own is loaded: everything reads the macro noise all materials share.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { macroTexture } from '../textures';
import { DAYLIGHT } from './glacier';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { abs, attribute, clamp, dot, float, fract, mix, normalViewGeometry, oneMinus, positionLocal, positionViewDirection, positionWorld, pow, sin, smoothstep, step, texture, time, uv, vec2, vec3, vec4 } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
type V = THREE.Vector3;
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/** Colours of the gas, linear: amber (0), a dull gold green (0.5), cold sea green (1). */
const GAS: [number, number, number][] = [[1, 0.5, 0.1], [0.66, 0.86, 0.2], [0.2, 0.8, 0.52]];
export function gasColour(tone: number): [number, number, number] { const t = Math.max(0, Math.min(1, tone)) * 2, i = Math.min(1, Math.floor(t)), f = t - i; return [0, 1, 2].map(c => GAS[i][c] + (GAS[i + 1][c] - GAS[i][c]) * f) as [number, number, number]; }
const gasNode = (tone: N): N => mix(mix(vec3(...GAS[0]), vec3(...GAS[1]), clamp(tone.mul(2), 0, 1)), vec3(...GAS[2]), clamp(tone.mul(2).sub(1), 0, 1));

// ---------------------------------------------------------------- blisters
/** `p` = its foot on the rock, `n` = out of the rock, `r` = its size when it is full */
export interface Blister { p: V; n: V; r: number; seed: number; tone: number }
/** a little more than half a ball each, pinched at the foot; `aFoot` is where it shrinks to when it bursts */
export function blisterGeometry(list: Blister[], sides: number, rows: number): THREE.BufferGeometry {
  const per = (sides + 1) * (rows + 1), pos = new Float32Array(list.length * per * 3), nor = new Float32Array(pos.length), foot = new Float32Array(pos.length), sd = new Float32Array(list.length * per * 2), idx: number[] = [], X = V3(), Y = V3(), d = V3(); let k = 0;
  for (const b of list) {
    const from = k; X.set(Math.abs(b.n.y) > 0.9 ? 1 : 0, Math.abs(b.n.y) > 0.9 ? 0 : 1, 0).cross(b.n).normalize(); Y.crossVectors(b.n, X);
    for (let j = 0; j <= rows; j++) { const a = (j / rows) * 1.92; for (let i = 0; i <= sides; i++, k++) {
      const th = (i / sides) * Math.PI * 2, wob = b.r * (1 + (0.07 * Math.sin(th * 2 + b.seed * 40) + 0.05 * Math.sin(th * 3 - b.seed * 70)) * Math.sin(a)); d.set(0, 0, 0).addScaledVector(X, Math.cos(th) * Math.sin(a)).addScaledVector(Y, Math.sin(th) * Math.sin(a)).addScaledVector(b.n, Math.cos(a) * 0.92);
      pos.set([b.p.x + d.x * wob + b.n.x * b.r * 0.28, b.p.y + d.y * wob + b.n.y * b.r * 0.28, b.p.z + d.z * wob + b.n.z * b.r * 0.28], k * 3); d.normalize(); nor.set([d.x, d.y, d.z], k * 3); foot.set([b.p.x, b.p.y, b.p.z], k * 3); sd.set([b.seed, b.tone], k * 2);
    } }
    for (let j = 0; j < rows; j++) for (let i = 0; i < sides; i++) { const a = from + j * (sides + 1) + i, c = a + sides + 1; if (j) idx.push(a, c, a + 1); idx.push(a + 1, c, c + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('aFoot', new THREE.BufferAttribute(foot, 3)); g.setAttribute('aSeed', new THREE.BufferAttribute(sd, 2)); g.setIndex(idx); g.computeBoundingSphere(); return g;
}
export function blisterSkin(): THREE.MeshStandardNodeMaterial {
  const m = new THREE.MeshStandardNodeMaterial({ metalness: 0 }), foot = attribute('aFoot', 'vec3'), sd = attribute('aSeed', 'vec2'), p = positionWorld, mac = macroTexture(); m.name = 'Leuchtblasen'; m.envMapIntensity = 1.15;
  // three in ten fill up slowly and burst, the others only breathe
  const turn = fract(time.div(fract(sd.x.mul(7.7)).mul(17).add(9)).add(sd.x)), bursts = step(0.7, fract(sd.x.mul(13.7))), breath = sin(time.mul(0.9).add(sd.x.mul(40))).mul(0.045).add(0.955), full = mix(float(0.14), float(1), smoothstep(0, 0.62, turn)).mul(oneMinus(smoothstep(0.962, 0.984, turn).mul(0.86)));
  m.positionNode = foot.add(positionLocal.sub(foot).mul(mix(breath, full, bursts)));
  const through = pow(clamp(abs(dot(normalViewGeometry, positionViewDirection)), 0, 1), 1.5), veil = texture(mac, vec2(p.x.add(p.z).mul(0.33), p.y.mul(0.4)).add(sd.x)).r, vein = texture(mac, vec2(p.x.sub(p.z).mul(0.9), p.y.mul(1.1)).add(sd.x.mul(3))).b, beat = texture(mac, vec2(sd.x.mul(0.7).add(time.mul(0.021)), 0.43)).r, gas = gasNode(sd.y);
  m.colorNode = vec4(mix(vec3(0.05, 0.048, 0.026), gas.mul(0.2), veil), 1); m.roughnessNode = veil.mul(0.16).add(0.1);
  // (gas glows by the way the eye looks through it: bright in the middle, a dark skin at the rim with veins of mineral)
  m.emissiveNode = gas.mul(through.mul(0.95).add(0.1)).mul(veil.mul(0.95).add(0.3)).mul(oneMinus(smoothstep(0.62, 0.9, vein).mul(0.55))).mul(beat.mul(0.85).add(0.42)).mul(smoothstep(0.86, 0.96, turn).mul(bursts).mul(0.9).add(1)).mul(0.72); return m;
}
/** Light of a carpet on the rock and the road round it. uv = −1 … 1 over the patch, the seed carries the colour in its fraction. */
export function seepLight(): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 }), u = uv(), p = positionWorld, mac = macroTexture(), sd = attribute('aSeed', 'float'); m.name = 'Blasenschein';
  const r = u.length(), rough = texture(mac, vec2(p.x.add(p.z).mul(0.17), p.y.mul(0.23))).r, fine = texture(mac, vec2(p.x.sub(p.z).mul(0.53), p.y.mul(0.71))).g, beat = texture(mac, vec2(sd.mul(3.1).add(time.mul(0.019)), 0.29)).r;
  m.colorNode = vec4(gasNode(fract(sd)).mul(pow(oneMinus(clamp(r, 0, 1)), 1.9)).mul(rough.mul(0.95).add(fine.mul(0.4)).add(0.1)).mul(beat.mul(0.6).add(0.6)).mul(0.62), 1); return m;
}

// ---------------------------------------------------------------- resin and frozen condensate
/** One strand from its root to its tip: points on its axis and its size at every one of them. */
export interface Strand { pts: V[]; r: number[]; seed: number }
export function strandGeometry(list: Strand[], sides: number): THREE.BufferGeometry {
  let n = 0; for (const s of list) n += s.pts.length * (sides + 1); const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), at = new Float32Array(n * 2), idx: number[] = []; let k = 0; const T = V3(), X = V3(), Y = V3(), d = V3();
  for (const s of list) {
    const L = s.pts.length, from = k; X.set(0, 0, 0);
    for (let j = 0; j < L; j++) {
      T.subVectors(s.pts[Math.min(j + 1, L - 1)], s.pts[Math.max(j - 1, 0)]); const run = Math.max(T.length(), 1e-4); T.divideScalar(run); if (!j) X.set(Math.abs(T.y) > 0.9 ? 1 : 0, Math.abs(T.y) > 0.9 ? 0 : 1, 0); X.addScaledVector(T, -X.dot(T)).normalize(); Y.crossVectors(T, X); const slope = (s.r[Math.min(j + 1, L - 1)] - s.r[Math.max(j - 1, 0)]) / run;
      for (let i = 0; i <= sides; i++, k++) { const a = (i / sides) * Math.PI * 2, lobe = 1 + 0.11 * Math.sin(a * 2 + s.seed * 23 + j * 0.31) + 0.07 * Math.sin(a * 3 - s.seed * 41 - j * 0.5); d.set(0, 0, 0).addScaledVector(X, Math.cos(a)).addScaledVector(Y, Math.sin(a)); const w = s.r[j] * lobe, p = s.pts[j]; pos.set([p.x + d.x * w, p.y + d.y * w, p.z + d.z * w], k * 3); d.addScaledVector(T, -slope).normalize(); nor.set([d.x, d.y, d.z], k * 3); at.set([j / (L - 1), s.seed], k * 2); }
    }
    for (let j = 0; j + 1 < L; j++) for (let i = 0; i < sides; i++) { const a = from + j * (sides + 1) + i, b = a + sides + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('aDrip', new THREE.BufferAttribute(at, 2)); g.setIndex(idx); g.computeBoundingSphere(); return g;
}
/** A drop that grew where it hangs (or stands, `d` upwards): rings of growth, a bead at the tip while it still drips. */
export function drip(p: V, d: V, r: number, seed: number, rows = 10, bead = 1): Strand {
  const side = V3(Math.cos(seed * 40), 0, Math.sin(seed * 40)), pts: V[] = [], rs: number[] = []; for (let j = 0; j <= rows; j++) { const t = j / rows; pts.push(p.clone().addScaledVector(d, t).addScaledVector(side, r * 0.45 * t * Math.sin(t * 2.6 + seed * 9))); rs.push(j === rows ? 0.004 : r * (((1 - t) ** 1.05 * 0.88 + 0.075) * (1 + 0.1 * Math.sin(t * 17 + seed * 30) + 0.06 * Math.sin(t * 41 + seed * 9)) + 0.1 * bead * Math.exp(-(((t - 0.92) / 0.05) ** 2)))); } return { pts, r: rs, seed };
}
/** `tar` = black resin with an amber tip, `pale` = wax and rime that froze out of a cold pipe */
export function resinSkin(kind: 'tar' | 'pale'): THREE.MeshStandardNodeMaterial {
  const m = new THREE.MeshStandardNodeMaterial({ metalness: 0 }), at = attribute('aDrip', 'vec2'), p = positionWorld, mac = macroTexture(), veil = texture(mac, vec2(p.x.add(p.z).mul(0.24).add(at.y), p.y.mul(0.31))).r, fine = texture(mac, vec2(p.x.sub(p.z).mul(0.83), p.y.mul(0.52).add(at.y.mul(4)))).g, rim = pow(oneMinus(clamp(abs(dot(normalViewGeometry, positionViewDirection)), 0, 1)), 2.1); m.name = kind === 'tar' ? 'Harz' : 'Kondensat'; m.envMapIntensity = kind === 'tar' ? 1.7 : 0.9;
  if (kind === 'tar') {
    const ripe = smoothstep(0.34, 1, at.x.add(veil.sub(0.5).mul(0.6))); m.colorNode = vec4(mix(vec3(0.015, 0.0108, 0.0072), vec3(0.23, 0.092, 0.017), ripe), 1); m.roughnessNode = fine.mul(0.2).add(0.09);
    m.emissiveNode = vec3(0.7, 0.23, 0.022).mul(rim.mul(0.8).add(0.08)).mul(ripe).mul(veil.mul(0.8).add(0.3)).mul(0.24); return m;
  }
  // old wax is stained where water ran, fresh frost is white and rough
  const ring = sin(at.x.mul(38).add(veil.mul(9)).add(at.y.mul(20))).mul(0.5).add(0.5), stain = smoothstep(0.46, 0.76, texture(mac, vec2(p.x.add(p.z).mul(0.71), p.y.mul(0.06).add(at.y))).r), frost = smoothstep(0.3, 0.86, fine.mul(0.5).add(veil.mul(0.4)).add(at.x.mul(0.1))), body = mix(vec3(0.42, 0.375, 0.25), vec3(0.58, 0.55, 0.42), veil.mul(0.6).add(ring.mul(0.4)));
  m.colorNode = vec4(mix(mix(body, vec3(0.25, 0.19, 0.095), stain.mul(0.5)), vec3(0.66, 0.68, 0.64), frost.mul(0.55)), 1); // (streaks along the strand, no patches: hard edges between frost and wax looked like the hide of a cow) m.roughnessNode = mix(veil.mul(0.18).add(0.3), float(0.82), frost);
  m.emissiveNode = vec3(0.62, 0.54, 0.32).mul(rim).mul(DAYLIGHT).mul(0.055); return m;
}

// ---------------------------------------------------------------- rime and glass
/** Rime on a shore: a crust that is torn at both edges. `aRim` 0 … 1 = how sure it lies here. */
export function rimeSkin(): THREE.MeshStandardNodeMaterial {
  const m = new THREE.MeshStandardNodeMaterial({ metalness: 0, alphaTest: 0.5, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 }), p = positionWorld.xz, mac = macroTexture(), big = texture(mac, p.mul(1 / 13)).r, small = texture(mac, p.mul(1 / 2.7)).g, tiny = texture(mac, p.mul(1 / 0.8)).r; m.name = 'Reifrand'; m.envMapIntensity = 0.8;
  m.colorNode = vec4(mix(vec3(0.42, 0.43, 0.36), vec3(0.76, 0.78, 0.74), small.mul(0.7).add(tiny.mul(0.4))), clamp(attribute('aRim', 'float').mul(1.55).sub(big.mul(0.55)).sub(small.mul(0.4)).add(0.18), 0, 1)); m.roughnessNode = float(0.86).sub(smoothstep(0.7, 0.9, tiny).mul(0.45)); return m;
}
/** Glass of a pressure capsule: thick, a little dirty, it shows who sits behind it. */
export function capsuleGlass(): THREE.MeshStandardNodeMaterial {
  const m = new THREE.MeshStandardNodeMaterial({ metalness: 0, transparent: true, depthWrite: false, side: THREE.DoubleSide }), p = positionWorld, mac = macroTexture(), dirt = texture(mac, vec2(p.x.add(p.z).mul(0.37), p.y.mul(0.21))).r, rim = pow(oneMinus(clamp(abs(dot(normalViewGeometry, positionViewDirection)), 0, 1)), 3); m.name = 'Kapselglas'; m.envMapIntensity = 1.35;
  const film = smoothstep(0.52, 0.85, dirt); m.colorNode = vec4(mix(vec3(0.014, 0.019, 0.015), vec3(0.2, 0.185, 0.115), film.mul(0.6)), clamp(rim.mul(0.5).add(film.mul(0.14)).add(0.07), 0, 0.8)); m.roughnessNode = film.mul(0.3).add(0.045); return m;
}
