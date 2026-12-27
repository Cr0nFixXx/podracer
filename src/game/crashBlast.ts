// The explosion of a pod (plan step 3H): a ball of fire with volume, the pressure wave that runs ahead of it and its light on everything
// around. A short march through a box: no texture, no scene light. Four blasts at most, every value travels with its mesh.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { Break, Fn, If, Loop, abs, cameraFar, cameraNear, cameraPosition, cameraWorldMatrix, clamp, cos, dot, exp, float, length, max, min, mix, normalView, normalize, oneMinus, perspectiveDepthToViewZ, positionView, positionWorld, pow, sin, smoothstep, sqrt, userData, vec3, vec4, viewportDepthTexture } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

/** seconds the fire lives, and the wave ahead of it */
export const FIRE_LIFE = 1.7, WAVE_LIFE = 0.42;
/** half the box in radii of the ball */
const BOX = 1.45;

/** distance along the ray through this pixel to what stands there already */
const sceneAt = (): N => { const z = perspectiveDepthToViewZ(viewportDepthTexture().r, cameraNear, cameraFar); return length(positionView).mul(z.div(positionView.z)); };

/** Fire and smoke in front-to-back order: `rgb` is light that is already weighted, `a` what it hides. */
export function fireMaterial(steps: number) {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, side: THREE.BackSide, fog: false });
  m.blending = THREE.CustomBlending; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.blendSrcAlpha = THREE.OneFactor; m.blendDstAlpha = THREE.OneMinusSrcAlphaFactor;
  const out = Fn(() => {
    const age = userData('age', 'float'), R = userData('size', 'float'), seed = userData('seed', 'float'), eye = cameraPosition.sub(userData('at', 'vec3')).div(R).toVar(), dir = normalize(positionWorld.sub(cameraPosition)).toVar();
    // the way through the box, in radii, ended by whatever stands in it
    const inv = vec3(1).div(dir.add(vec3(1e-5))), a = vec3(-BOX).sub(eye).mul(inv), b = vec3(BOX).sub(eye).mul(inv), lo = min(a, b), hi = max(a, b), t0 = max(max(lo.x, max(lo.y, lo.z)), 0).toVar(), t1 = min(min(hi.x, min(hi.y, hi.z)), sceneAt().div(R)).toVar();
    const dt = max(t1.sub(t0), 0).div(steps).toVar(), light = vec3(0).toVar(), clear = float(1).toVar();
    const grow = oneMinus(exp(age.mul(-4.6))), wide = grow.mul(0.72).add(0.26).toVar(), rise = age.mul(0.34).toVar(), old = clamp(age.div(FIRE_LIFE), 0, 1).toVar(), roll = age.mul(2.1).toVar();
    Loop(steps, ({ i }: N) => {
      If(clear.lessThan(0.03), () => { Break(); });
      const p = eye.add(dir.mul(t0.add(dt.mul(float(i).add(0.5))))).sub(vec3(0, rise, 0)).toVar();
      // a mushroom: wide above, drawn in below, rolling over at its edge
      const flat = vec3(p.x, p.y.mul(mix(float(1), float(1.22), old)), p.z), q = length(flat).div(wide.mul(clamp(p.y.mul(0.24).add(0.96), 0.7, 1.15))).toVar();
      const s = p.mul(3.4).add(vec3(seed, roll.mul(-0.9).add(seed.mul(0.7)), seed.mul(1.3))).toVar();
      const w1 = sin(s.y.mul(1.31).add(roll)).mul(0.9).toVar(), w2 = sin(s.z.mul(1.17).sub(roll.mul(0.7))).mul(0.9).toVar(), w3 = sin(s.x.mul(1.43).add(roll.mul(0.5))).mul(0.9).toVar();
      const n1 = sin(s.x.add(w1)).mul(sin(s.y.add(w2))).add(sin(s.z.add(w3)).mul(0.6)).mul(0.62);
      const n2 = sin(s.x.mul(2.7).add(w2.mul(1.8))).mul(sin(s.y.mul(2.9).sub(w3.mul(1.7)))).add(sin(s.z.mul(2.6).add(w1.mul(1.9))).mul(0.5)).mul(0.33);
      const n3 = sin(s.x.mul(6.1).sub(w3.mul(3))).mul(sin(s.z.mul(5.7).add(w1.mul(2.8)))).mul(sin(s.y.mul(5.3).add(w2.mul(3.1)))).mul(0.24);
      const n = n1.add(n2).add(n3).toVar(), edge = q.add(n.mul(old.mul(0.24).add(0.3))).toVar();
      const thick = smoothstep(1.02, 0.5, edge).mul(oneMinus(smoothstep(0.62, 1, old))).toVar();
      const heat = clamp(float(1.22).sub(age.mul(1.12)).sub(q.mul(0.5)).sub(n.mul(0.62)), 0, 1.15).toVar();
      const glow = mix(mix(vec3(0.42, 0.028, 0.004), vec3(1, 0.24, 0.03), smoothstep(0.18, 0.55, heat)), vec3(1, 0.62, 0.24), smoothstep(0.6, 1.15, heat)).mul(pow(heat, 2.1)).mul(mix(float(2.7), float(2.1), smoothstep(0, 0.3, age)));
      const stop = thick.mul(mix(float(4.4), float(7), smoothstep(0.05, 0.45, old))).toVar(), gone = exp(stop.mul(dt).negate()).toVar();
      // soot takes over from outside, lit a little from above
      const soot = vec3(0.034, 0.03, 0.028).mul(clamp(p.y.mul(0.5).add(0.9), 0.35, 1.5));
      light.addAssign(clear.mul(oneMinus(gone)).mul(glow.add(soot))); clear.mulAssign(gone);
    });
    return vec4(light, oneMinus(clear));
  })().toVar();
  m.colorNode = out.rgb; m.opacityNode = out.a; return m;
}

/** The pressure wave: a thin shell of squeezed air, bright only where one looks along it. */
export function waveMaterial() {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.FrontSide, fog: false }), t = clamp(userData('age', 'float').div(WAVE_LIFE), 0, 1), rim = oneMinus(abs(dot(normalize(positionView.negate()), normalView)));
  m.colorNode = vec3(1, 0.88, 0.74).mul(pow(rim, 2.4)).mul(oneMinus(t).mul(oneMinus(t))).mul(smoothstep(0, 0.12, rim)).mul(oneMinus(smoothstep(0.86, 1, rim))).mul(0.13); m.opacityNode = float(1); return m;
}

/** Light of the fire on ground, rock and walls, read from the finished depth like the one of the binder (podBinderLight.ts). */
export function blazeMaterial() {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, side: THREE.BackSide, fog: false });
  m.colorNode = Fn(() => {
    const z = perspectiveDepthToViewZ(viewportDepthTexture().r, cameraNear, cameraFar), hit = cameraWorldMatrix.mul(vec4(positionView.mul(z.div(positionView.z)), 1)).xyz, way = userData('at', 'vec3').sub(hit).toVar(), d2 = dot(way, way).toVar(), reach = userData('reach', 'float');
    const edge = oneMinus(clamp(d2.div(reach.mul(reach)), 0, 1)), facing = way.y.div(sqrt(max(d2, 0.01))).mul(0.6).add(0.4).max(0), flicker = sin(userData('age', 'float').mul(47)).mul(cos(userData('age', 'float').mul(31))).mul(0.12).add(1);
    return vec3(1, 0.42, 0.13).mul(edge.mul(edge)).mul(facing).mul(flicker).mul(userData('power', 'float')).div(d2.mul(0.012).add(1));
  })(); m.opacityNode = float(1); return m;
}

interface Blast { ball: THREE.Mesh; wave: THREE.Mesh; blaze: THREE.Mesh; t: number; at: THREE.Vector3; vel: THREE.Vector3; size: number }
/** fires that cling to a wreck at the same time */ const FLAMES = 6;
/** strength of the light after `t` seconds: the flash, then the burning cloud */
export const blazePower = (t: number) => (t < 0 || t > FIRE_LIFE ? 0 : (2.3 * Math.exp(-t * 7) + 0.75 * Math.exp(-t * 1.5)) * (1 - t / FIRE_LIFE));

export class Blasts {
  readonly group = new THREE.Group(); private readonly pool: Blast[] = []; private next = 0; private readonly own: { dispose(): void }[] = []; private readonly flames: THREE.Mesh[] = []; private lit = 0;
  /** `steps` of the march; 0 = none of it (low settings keep the sprites alone) */
  constructor(steps: number) {
    this.group.name = 'Explosionen'; if (steps <= 0) return; const box = new THREE.BoxGeometry(2 * BOX, 2 * BOX, 2 * BOX), shell = new THREE.IcosahedronGeometry(1, 5), room = new THREE.BoxGeometry(2, 2, 2), mats = [fireMaterial(steps), waveMaterial(), blazeMaterial()]; this.own.push(box, shell, room, ...mats);
    for (let i = 0; i < 4; i++) {
      const [ball, wave, blaze] = [box, shell, room].map((g, j) => { const m = new THREE.Mesh(g, mats[j]); m.visible = false; m.castShadow = m.receiveShadow = false; m.renderOrder = [5, 4, 1][j]; m.userData = { age: 0, size: 6, seed: i * 2.7, at: new THREE.Vector3(), reach: 20, power: 0 }; this.group.add(m); return m; });
      this.pool.push({ ball, wave, blaze, t: -1, at: new THREE.Vector3(), vel: new THREE.Vector3(), size: 6 });
    }
    for (let i = 0; i < FLAMES; i++) { const m = new THREE.Mesh(box, mats[0]); m.name = 'Wrackfeuer'; m.visible = false; m.renderOrder = 5; m.userData = { age: 0.4, size: 1.6, seed: i * 5.1, at: new THREE.Vector3() }; this.group.add(m); this.flames.push(m); }
  }
  /** `vel` = speed of what blew up: the ball drifts along and is slowed by the air */
  fire(at: THREE.Vector3, size: number, vel?: THREE.Vector3) {
    const b = this.pool[this.next++ % this.pool.length]; if (!b) return; b.t = 0; b.size = size; b.at.copy(at); if (vel) b.vel.copy(vel).multiplyScalar(0.8); else b.vel.set(0, 0, 0); for (const m of [b.ball, b.wave, b.blaze]) { m.position.copy(at); (m.userData.at as THREE.Vector3).copy(at); m.userData.size = size; m.userData.age = 0; }
    b.ball.userData.seed = (at.x * 0.37 + at.z * 0.73) % 40; b.ball.scale.setScalar(size); b.blaze.userData.reach = size * 4.2; b.blaze.scale.setScalar(size * 4.2);
  }
  update(dt: number) {
    for (const b of this.pool) {
      if (b.t < 0) continue; b.t += Math.max(0, dt); if (b.t > FIRE_LIFE) { b.t = -1; b.ball.visible = b.wave.visible = b.blaze.visible = false; continue; }
      b.vel.multiplyScalar(Math.exp(-2.4 * Math.max(0, dt))); b.at.addScaledVector(b.vel, Math.max(0, dt)); for (const m of [b.ball, b.wave, b.blaze]) { m.position.copy(b.at); (m.userData.at as THREE.Vector3).copy(b.at); }
      b.ball.visible = b.blaze.visible = true; b.wave.visible = b.t < WAVE_LIFE; b.ball.userData.age = b.wave.userData.age = b.blaze.userData.age = b.t; b.blaze.userData.power = blazePower(b.t); b.wave.scale.setScalar(b.size * (0.3 + 4.4 * Math.pow(b.t / WAVE_LIFE, 0.72)));
    }
  }
  /** Fires of the wrecks, set anew for every picture: `douse`, then one `burn` per piece. `k` = how much is left of the fire, 1 … 0. */
  douse() { for (const m of this.flames) m.visible = false; this.lit = 0; }
  burn(at: THREE.Vector3, size: number, k: number, t: number) {
    const m = this.flames[this.lit]; if (!m || k <= 0.04) return; this.lit++; const live = 1 + 0.16 * Math.sin(t * 9.3 + size * 40) * Math.sin(t * 5.7), s = size * (0.45 + 0.55 * k) * live; m.visible = true; m.position.copy(at); (m.userData.at as THREE.Vector3).copy(at); m.scale.setScalar(s); m.userData.size = s;
    m.userData.age = 0.36 + 0.34 * (1 - k) + 0.05 * Math.sin(t * 7.1); m.userData.seed = (size * 37 + t * 2.6) % 60; // (the noise wanders through the ball: the flames climb)
  }
  /** how bright the brightest fire burns now (0 = none) */ get power() { return this.pool.reduce((s, b) => Math.max(s, blazePower(b.t)), 0); }
  /** shows one blast while the pipelines are compiled */ warm(on: boolean) { const b = this.pool[0]; if (b && b.t < 0) { b.ball.visible = b.wave.visible = b.blaze.visible = on; } }
  dispose() { for (const o of this.own) o.dispose(); this.group.removeFromParent(); }
}
