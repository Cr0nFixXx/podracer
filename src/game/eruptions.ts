// ===== The craters of the lava world are at work (step 2NZB, 2027-01-02, issue #43: "much darker and more threatening") =====
// A thin brown thread of smoke stood over each volcano. Now a column of ash boils out of it up to the ceiling of smoke (render/smokeDeck.ts): black billows
// with the fire of the crater in their folds, small flashes inside them, blown over at the top. Lumps of melt fly out on real paths and cool on the way.
// More columns stand far out behind the mountains, so that the land burns on every side. Everything follows from the time alone: a replay and the
// second player see the same. Looks only, far from every road. Own design, no model and no picture from outside.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { uniform } from './render/shared';
import { DECK, GLOW, SPARK, type Vent } from './render/smokeDeck';
import { TO_SUN } from './render/surface';
import { macroTexture } from './textures';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { abs, attribute, cameraPosition, clamp, dot, exp, float, floor, fract, length, max, mix, normalize, oneMinus, positionLocal, pow, sin, smoothstep, step, texture, time, vec2, vec3 } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

/** rows of a column: enough for a smooth bend */
const ROWS = 40;
/** lumps in the fountain of one crater, and the pull on them (m/s²) */
const LUMPS = 190, G = 9.81;
/** far columns: how many, and how far from the middle of the course beyond its own reach (m) */
export const FAR = { count: 5, from: 3300, to: 5200 } as const;
/** Height of a column over the rim of its crater: into the ceiling, whatever the mountain measures. */
export const columnHeight = (v: Vent, roadY: number) => Math.max(640, roadY + DECK.high * 1.3 - v.y);
/** Highest a lump flies over the rim (m), for a start speed of `up` m/s. */
export const lumpRise = (up: number) => (up * up) / (2 * G);
/** Start speed upwards of lump `k` (0 … 1). */
export const lumpSpeed = (k: number) => 44 + 42 * k * k;

const hash = (x: N): N => fract(sin(x.mul(127.1).add(3.7)).mul(43758.5453));
/** billow noise: round bodies, narrow seams (0) between them */
const puffy = (x: N): N => clamp(abs(x.mul(2).sub(1)).mul(2.3), 0, 1);

/** Places of the far columns: round the course, at uneven angles and distances, on the floor behind the mountains. */
export function farVents(mid: { x: number; z: number }, reach: number, floorY: number, rng: () => number): Vent[] {
  const turn = rng() * Math.PI * 2;
  return Array.from({ length: FAR.count }, (_, i) => { const a = turn + ((i + 0.55 * (rng() - 0.5)) / FAR.count) * Math.PI * 2, r = reach + FAR.from + rng() * (FAR.to - FAR.from); return { x: mid.x + Math.cos(a) * r, y: floorY, z: mid.z + Math.sin(a) * r, scale: 2 + rng() * 1.1 }; });
}

export class Eruptions {
  readonly group = new THREE.Group();
  /** brightness of the sky: set with every change of hour or weather */ readonly sky = uniform(0.05);
  private readonly disp: { dispose: () => void }[] = [];

  constructor(readonly near: Vent[], readonly far: Vent[], roadY: number, rng: () => number) {
    this.group.name = 'Ausbruch'; const all = [...near.map(v => ({ v, far: 0 })), ...far.map(v => ({ v, far: 1 }))]; if (!all.length) return;
    this.columns(all.map(q => ({ ...q, high: q.far ? 1500 + 420 * q.v.scale : columnHeight(q.v, roadY), seed: rng() * 40 })));
    if (near.length) this.fountains(near, rng);
  }

  private columns(list: { v: Vent; far: number; high: number; seed: number }[]) {
    const per = (ROWS + 1) * 2, n = list.length * per, pos = new Float32Array(n * 3), cor = new Float32Array(n * 2), par = new Float32Array(n * 4), far = new Float32Array(n), idx: number[] = [];
    list.forEach((q, c) => {
      for (let r = 0; r <= ROWS; r++) for (let s = 0; s < 2; s++) { const k = c * per + r * 2 + s; pos.set([q.v.x, q.v.y - 24, q.v.z], k * 3); cor.set([s ? 1 : -1, r / ROWS], k * 2); par.set([q.high, (q.far ? 150 : 82) * q.v.scale, (q.far ? 520 : 365) * q.v.scale, q.seed], k * 4); far[k] = q.far; }
      for (let r = 0; r < ROWS; r++) { const a = c * per + r * 2; idx.push(a, a + 1, a + 3, a, a + 3, a + 2); }
    });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aCorner', new THREE.BufferAttribute(cor, 2)); g.setAttribute('aParam', new THREE.BufferAttribute(par, 4)); g.setAttribute('aFar', new THREE.BufferAttribute(far, 1)); g.setIndex(idx);
    const c = attribute('aCorner', 'vec2'), p = attribute('aParam', 'vec4'), away = attribute('aFar', 'float'), v = c.y, u = c.x, H = p.x, seed = p.w;
    // ---- shape: narrow over the crater, wide and blown over where it meets the ceiling
    const wind = vec3(0.86, 0, 0.51), mid = positionLocal.add(vec3(0, v.mul(H), 0)).add(wind.mul(pow(v, 2.1).mul(H).mul(0.42))), to = cameraPosition.sub(mid), right = normalize(vec3(to.z, 0, to.x.negate()).add(vec3(1e-4, 0, 0))), half = mix(p.y, p.z, pow(v, 0.95)).mul(smoothstep(0.62, 1, v).mul(1.5).add(1));
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }); m.name = 'Aschesäule'; m.positionNode = mid.add(right.mul(u.mul(half)));
    // ---- billows, in metres: they rise and turn over, the small ones faster
    const mac = macroTexture(), size = away.mul(1.5).add(1), P = vec2(u.mul(half), v.mul(H)).div(size), rise = time.div(size), q1 = texture(mac, vec2(P.x, P.y.sub(rise.mul(15))).div(610).add(seed)), b1 = q1.rg.sub(0.5), at2 = vec2(P.x, P.y.sub(rise.mul(21))).div(232).add(b1.mul(0.4)).add(seed.mul(1.7)), q2 = texture(mac, at2), b2 = q2.rg.sub(0.5), q3 = texture(mac, vec2(P.x, P.y.sub(rise.mul(29))).div(88).add(b2.mul(0.34)).add(seed.mul(2.3)));
    const p2 = puffy(q2.r), p3 = puffy(q3.r), body = q1.r.mul(0.5).add(p2.mul(0.32)).add(p3.mul(0.18)), lee = texture(mac, at2.add(vec2(0.034, 0.05))).r, top2 = clamp(q2.r.sub(lee).mul(6), -1, 1); // > 0: this side of a body looks up and into the light
    const rim = abs(u).add(float(0.47).sub(body).mul(1.05)), top = oneMinus(smoothstep(0.66, 1, v.add(body.sub(0.45).mul(0.42))));
    m.opacityNode = clamp(oneMinus(smoothstep(0.55, 0.69, rim)).mul(top).mul(smoothstep(0, 0.012, v)).mul(mix(float(0.985), float(0.95), away)), 0, 1);
    // ---- light: the grey sky from above, a little of the sun on its side, the crater from below and out of the folds
    const S = this.sky as N, side = dot(right, TO_SUN).mul(u).mul(0.16), cleft = oneMinus(smoothstep(0.02, 0.26, p2)).mul(0.8).add(oneMinus(smoothstep(0.03, 0.3, p3)).mul(0.4)).min(1), round = oneMinus(u.mul(u)).max(0).sqrt(), grey = vec3(0.95, 0.955, 1).mul(S).mul(clamp(float(0.2).add(top2.mul(0.24)).add(p2.mul(0.16)).add(side).mul(round.mul(0.55).add(0.45)).mul(oneMinus(cleft.mul(0.72))), 0.025, 0.8));
    const lift = v.mul(H).div(size), pulse = texture(mac, vec2(time.mul(0.05).add(seed), 0.61)).level(0).r.mul(1.2).add(0.4), down = max(top2.negate(), 0), slit = oneMinus(smoothstep(0.0, 0.13, p2)).mul(0.9).add(oneMinus(smoothstep(0.0, 0.15, p3)).mul(0.35)).min(1), fire = vec3(...GLOW).mul(pulse).mul(exp(lift.mul(-1 / 46)).mul(slit.mul(1.1).add(down.mul(0.3)).add(0.16)).add(exp(lift.mul(-1 / 150)).mul(slit.mul(0.3).add(down.mul(0.05)))));
    // ---- flashes inside the ash: small, short, now here and now there
    const beat = floor(time.mul(6.5).add(seed.mul(9))), dice = hash(beat.mul(0.173).add(seed)), dy = v.sub(hash(beat.mul(0.31).add(seed)).mul(0.62).add(0.12)).div(0.1), dx = u.sub(hash(beat.mul(0.47).add(seed)).sub(0.5)).div(0.34), near = exp(dx.mul(dx).add(dy.mul(dy)).negate()), twig = oneMinus(smoothstep(0.002, 0.011, abs(q2.g.sub(0.5).add(q3.r.sub(0.5).mul(0.16))))), flash = vec3(...SPARK).mul(step(0.945, dice)).mul(near.mul(near).mul(twig).mul(2.6).add(near.mul(0.045).mul(p2.mul(0.7).add(0.3))));
    const haze = clamp(exp(length(to).mul(-1 / 14000)).oneMinus(), 0, 0.42);
    m.colorNode = mix(grey.add(fire).add(flash), vec3(0.95, 0.96, 1).mul(S).mul(0.3), haze); // (the air in front of a far one is the grey of the ceiling, not the brown of the ground)
    const mesh = new THREE.Mesh(g, m); mesh.name = 'Aschesäule'; mesh.frustumCulled = false; mesh.renderOrder = 5; this.group.add(mesh); this.disp.push(g, m);
  }

  /** Lumps of melt on their paths: thrown out in bursts, white-orange at the mouth, dark red where they fall. */
  private fountains(near: Vent[], rng: () => number) {
    const n = near.length * LUMPS, pos = new Float32Array(n * 12), cor = new Float32Array(n * 8), dir = new Float32Array(n * 16), own = new Float32Array(n * 16), idx: number[] = [];
    near.forEach((v, c) => { for (let k = 0; k < LUMPS; k++) {
      const o = c * LUMPS + k, a = rng() * Math.PI * 2, up = lumpSpeed(rng()), out = 2.5 + 15 * Math.pow(rng(), 1.6), life = (2 * up) / G + 2.6, s = (1.5 + 3.1 * Math.pow(rng(), 2.4)) * v.scale, start = rng(), r0 = rng() * 15 * v.scale, burst = rng();
      for (let e = 0; e < 4; e++) { const i = o * 4 + e; pos.set([v.x + Math.cos(a) * r0, v.y - 17, v.z + Math.sin(a) * r0], i * 3); cor.set([e & 1 ? 1 : -1, e & 2 ? 1 : -1], i * 2); dir.set([Math.cos(a) * out, up, Math.sin(a) * out, life], i * 4); own.set([start, s, burst, c * 3.1 + 0.7], i * 4); }
      idx.push(o * 4, o * 4 + 1, o * 4 + 3, o * 4, o * 4 + 3, o * 4 + 2);
    } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aCorner', new THREE.BufferAttribute(cor, 2)); g.setAttribute('aThrow', new THREE.BufferAttribute(dir, 4)); g.setAttribute('aOwn', new THREE.BufferAttribute(own, 4)); g.setIndex(idx);
    const c = attribute('aCorner', 'vec2'), w = attribute('aThrow', 'vec4'), q = attribute('aOwn', 'vec4'), turn = time.div(w.w).add(q.x), t = fract(turn).mul(w.w), round = floor(turn);
    // (a crater does not throw evenly: it swells for some seconds and falls quiet again, each in its own rhythm)
    const swell = sin(time.mul(0.47).add(q.w.mul(2.3))).mul(0.5).add(sin(time.mul(0.19).add(q.w)).mul(0.5)).mul(0.5).add(0.56), on = step(hash(round.mul(0.37).add(q.z.mul(17))), swell);
    const at = positionLocal.add(w.xyz.mul(t)).sub(vec3(0, t.mul(t).mul(G / 2), 0)), speed = vec3(w.x, w.y.sub(t.mul(G)), w.z), ahead = normalize(speed), to = normalize(cameraPosition.sub(at)), side = normalize(TSL.cross(ahead, to)), fast = clamp(length(speed).div(46), 0, 2), old = clamp(t.div(w.w), 0, 1);
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false }); m.name = 'Glutbrocken';
    m.positionNode = at.add(side.mul(c.x).add(ahead.mul(c.y).mul(fast.mul(1.25).add(0.9))).mul(q.y).mul(on).mul(oneMinus(old.mul(0.35))));
    const r = length(c), heat = oneMinus(smoothstep(0.02, 0.95, old)); m.colorNode = mix(vec3(0.34, 0.03, 0.004), vec3(3.1, 1.02, 0.235), heat.mul(heat)).mul(exp(r.mul(r).mul(-3.2))).mul(oneMinus(smoothstep(0.72, 1, r))).mul(oneMinus(smoothstep(0.86, 1, old)));
    const mesh = new THREE.Mesh(g, m); mesh.name = 'Glutbrocken'; mesh.frustumCulled = false; mesh.renderOrder = 7; this.group.add(mesh); this.disp.push(g, m);
  }

  dispose() { for (const d of this.disp) d.dispose(); this.group.clear(); }
}
