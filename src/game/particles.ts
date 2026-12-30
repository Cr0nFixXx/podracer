import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { ventForce } from './liquidVents';
import { macroTexture } from './textures';
import { CloudLight } from './render/cloudLight';
import { DustField } from './render/dustField';
import type { ShadowMapRef } from './sunShadow';
import type { EngineSmoke } from './failure';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
const { cameraFar, cameraNear, cameraViewMatrix, dot, normalize, vec2, clamp, color, cos, exp, float, fract, hash, instanceIndex, instancedBufferAttribute, length, max: tslMax, min: tslMin, mix, oneMinus, perspectiveDepthToViewZ, positionView, positionWorld, pow, sin, smoothstep, sqrt, step, texture, uniform, uv, varying, vec3, vec4, viewportDepthTexture } = TSL;

/** Soft round disc with early edge falloff (no square corners). */
const softDisc = () => pow(tslMax(oneMinus(length(uv().sub(0.5)).mul(2.0)), 0.0), 1.7);

/** 2026-12-05 – how a particle is drawn (the last value of `Pool.spawn`). Shader detail 0 draws every one as the plain disc.
 *  - `DISC` (0): the soft round disc – clumps, drops, glow.
 *  - 0 … 1 (`PUFF` = 1): a billow – the disc is eaten away by noise, more as it ages, each one turned differently, and it is shaded
 *    like a ball lit by the sun. Dust, smoke, spray, snow powder, flames.
 *  - `STREAK` (−1): a spark – drawn out along its path across the screen (as a camera with an open shutter sees it). */
export const DISC = 0, PUFF = 1, STREAK = -1;
/** 2026-12-05 – moon dust (user: "feiner aufwirbelnder mondstaub"): a WHIRLING particle. Styles from 2 – written by `whirlStyle`,
 *  read by `readStyle` and, in TSL, by the pool's shader:
 *    2 + r  a grain that whirls · 3 + r  a billow that whirls · 4 + r and 5 + r  the same, turning the other way
 *  `r` (0 … 0.99) = how wide its whirl gets, as a share of `WHIRL_R`.
 *  The particle flies its way like every other one; on top it circles round that way – out at the ground, up at the outside, back
 *  in above: what the downwash of an engine does with loose dust. `turn` +1 = the engine on the side the game's lateral axis points
 *  to, −1 = the other one: its mirror image.
 *  `WHIRL_W` rad/s a particle turns once the whirl has calmed · `WHIRL_SPIN` rad/s more at its birth, gone at the rate
 *  `WHIRL_SLOW` 1/s (right behind the engine the dust is torn round, further back it only drifts) · `WHIRL_K` rad per second of
 *  spawn time: particles spawned one after the other lie along a spiral · `WHIRL_R` m: the widest whirl · `WHIRL_GROW` 1/s: how
 *  fast it opens · `WHIRL_FLAT`: its height as a share of its width (it lies on the ground) · `WHIRL_JITTER` rad: how far a
 *  particle sits off the spiral. */
export const WHIRL_W = 1.8, WHIRL_SPIN = 9, WHIRL_SLOW = 2.5, WHIRL_K = 70, WHIRL_R = 1.7, WHIRL_GROW = 3, WHIRL_FLAT = 0.6, WHIRL_JITTER = 1.4;
export const whirlStyle = (turn: number, billow: boolean, radius: number) => 2 + (turn < 0 ? 2 : 0) + (billow ? 1 : 0) + Math.min(0.99, Math.max(0, radius));
// A whirl occupies four codes starting at 2. Engine smoke stores the interval
// in eighth-metres in the unused multiples of four, without a new attribute.
const SPACING_STEPS = 8;
export const smokeSpacing = (style: number) => Math.floor(Math.max(0, style - 2) / 4) / SPACING_STEPS;
/** How thin a wake is, 0 = a closed cloud … 1 = single puffs (2026-12-27, a wish of the second agent: alone they stood as dabs in the air). `want` = puffs per frame at 60 fps. */
export const wakeThin = (want: number): number => Math.min(1, Math.max(0, (2.6 - want) / 2));
/** How bright dust stands in the air, as a factor on its colour by day (2026-12-27). A cloud without sun kept its full daylight colour, a wake
 *  at night was a row of glowing balls. `light` = `snowLight` of the game: 1 by day, 0.4 at night. The glow of the nozzles comes on top. */
export const wakeShade = (light: number, roofed: boolean): number => { const dark = Math.min(1, Math.max(0, (1 - light) / 0.6)); return roofed ? 0.6 - 0.3 * dark : 1 - 0.84 * dark; };
/** What a style value says (the shader reads the same): a whirl or not, which way, how much of a billow, a streak, how wide. */
export const readStyle = (style: number) => {
  if (style < 1.5) return { whirl: false, turn: 0, billow: Math.min(1, Math.max(0, style)), streak: style < -0.5, radius: 0 };
  const w = (style - 2) % 4, neg = w >= 2, q = neg ? w - 2 : w;
  return { whirl: true, turn: neg ? -1 : 1, billow: q >= 1 ? 1 : 0, streak: false, radius: q - Math.floor(q) };
};
/** Where the whirl has carried a particle `age` seconds after it was spawned at pool time `t0`: metres from its own way, into `out`.
 *  (`vx`, `vz`) = the horizontal velocity it was spawned with (the axis of the whirl), `seed` 0 … 1 = its own place in the whirl.
 *  THE SAME SUM STANDS IN THE POOL'S SHADER (`whirl`, below) – change both. */
export const whirlOffset = (age: number, t0: number, style: number, vx: number, vz: number, seed: number, out: [number, number, number]): [number, number, number] => {
  const st = readStyle(style); if (!st.whirl || age <= 0) { out[0] = out[1] = out[2] = 0; return out; }
  const l = Math.max(Math.hypot(vx, vz), 1e-3), ax = vx / l, az = vz / l; // the way it travels; the lateral axis is (az, −ax)
  const ph = WHIRL_W * age + WHIRL_SPIN * (1 - Math.exp(-WHIRL_SLOW * age)) / WHIRL_SLOW + WHIRL_K * t0 + (seed - 0.5) * WHIRL_JITTER, R = WHIRL_R * st.radius * (1 - Math.exp(-WHIRL_GROW * age));
  const c = st.turn * Math.cos(ph) * R;
  out[0] = az * c; out[1] = (1 + Math.sin(ph)) * WHIRL_FLAT * R; out[2] = -ax * c; return out;
};
/** How much more room the soft pool gets on a track with moon dust (regolith): the fine grains live two seconds, a field of pods
 *  throws thousands. None with shader detail 0 – there the wake is the dust trail of before. */
export const MOON_DUST_ROOM = 5200;
export const moonDustRoom = (hasRegolith: boolean, shaderDetail: number) => (hasRegolith && shaderDetail >= 1 ? MOON_DUST_ROOM : 0);
export const rivalTrailReach = (detail: number) => detail >= 2 ? 385 : detail >= 1 ? 270 : 156;

/** Keep the regular fine-particle budget, but on Ultra let the broad lunar
 * billows follow the full pack. Detail 0 uses the plain dust emitter instead. */
export const MOON_WAKE_REACH = 260, MOON_WAKE_FADE = 90;
export function moonWakeFar(dist: number, onRegolith: boolean, detail: number) {
  if (!onRegolith || detail < 1) return 0;
  const reach = detail >= 2 ? rivalTrailReach(detail) : MOON_WAKE_REACH;
  return THREE.MathUtils.clamp((reach - dist) / MOON_WAKE_FADE, 0, 1);
}
/** Dust hangs in the air of the mines of a moon (2026-12-05): how many motes are spawned ahead of the player per frame at a particle
 *  amount of 1 – in a cave (`tun` 3) under its roof, on a track with regolith, from shader detail 1. */
export const MINE_MOTES = 8;
export const mineMotes = (roofed: boolean, tun: number, hasRegolith: boolean, fine: boolean) => (roofed && tun === 3 && hasRegolith && fine ? MINE_MOTES : 0);
/** The light the (unlit) moon dust stands in, as a factor on its colour: the sky in the open (`light` 0 … 1, as for the snow); under
 *  a roof the lamps of the place – the sodium yellow of a mine (`tun` 3), the cold white of a station tunnel. */
export const dustShade = (roofed: boolean, tun: number, light: number, out: THREE.Color) => (!roofed ? out.setRGB(light, light, light) : tun === 3 ? out.setRGB(0.59, 0.41, 0.235) : out.setRGB(0.435, 0.475, 0.56));
/** 2026-12-05 – finer snow (user: "mehr und feinerer schnee"): how many times more flakes fall than there are other weather particles,
 *  by the particle setting. A flake is a seventh to two thirds as wide as before (most are small), so even four times as many cover
 *  less of the screen.
 *  Below 0.6 („Niedrig") the count stays what it was. */
export const snowFlakes = (amount: number) => (amount >= 1 ? 4 : amount >= 0.6 ? 2 : 1);
/** … and the most there are */
export const SNOW_CAP = 16000;
/** How many ambient weather particles there are (`initAmbient`): `amount` = the particle setting, `dense` = how thick the weather
 *  gets in this race (1 … 2.2). */
export const ambientCount = (type: string, amount: number, dense: number) => {
  const more = type === 'snow' ? snowFlakes(amount) : 1;
  return Math.max(1, Math.min(more > 1 ? SNOW_CAP : 4200, Math.floor(1500 * amount * dense * more)));
};
/** width of a flake: the smallest and the largest, metres (most are small: the width grows with the square of a random number) ·
 *  share of the flakes that fall close to the camera (a box of SNOW_NEAR m; the others fill the distance) */
export const SNOW_SIZE: [number, number] = [0.024, 0.133], SNOW_NEAR_SHARE = 0.61, SNOW_NEAR = 42;
/** The flakes are unlit and the ice world is bright: a white flake in front of snow or an overcast sky cannot be seen. So every
 *  flake has its own tone between a shaded blue-grey (it shows against sky and snow) and white (it shows against trees, rock and ice);
 *  most are on the shaded side. */
const SNOW_SHADE = new THREE.Color(0.35, 0.43, 0.59), SNOW_LIT = new THREE.Color(1, 1, 1);
/** … and flakes of ash (plan step 2NB): dark ones show against the sky, pale ones against black rock */
const ASH_SHADE = new THREE.Color(0.062, 0.059, 0.056), ASH_LIT = new THREE.Color(0.6, 0.572, 0.545), /** broad thin flakes, larger than those of snow */ ASH_BIG = 1.8;
/** a flake that moves across the view is drawn as a short stroke: the way it travels in this many seconds, at most SNOW_STROKE
 *  times its width (longer and it reads as rain) */
const SNOW_SHUTTER = 0.0036, SNOW_STROKE = 3.8;
/** What the two pools share: the sun for the shading of the billows, the camera's velocity for the streaks, ONE copy of the scene depth. */
interface PoolFx { detail: number; big: boolean; sun: N; lit: N; camVel: N; depth: N | null; /** next chain: sun, shadow, sky and lamps on the billows */ cloud: CloudLight | null; /** next chain on WebGPU: pods stir what this pool has thrown (only the soft one) */ stirred: boolean }

/**
 * High-speed, clear-sightline particle pools (WebGPU + WebGL2):
 *  - Clamps projected billboard size in `sizeNode` against `-positionView.z` and zeroes vertices behind/near
 *    the camera (`vz < 1.2 m`). Eliminates full-screen 4K overdraw spikes at race start AND eliminates giant
 *    flashing inverted sprites when exhaust/dust/weather particles pass through the chase camera!
 *  - Smooth camera near-fade (`2.5..8 m`) keeps driver visibility crystal-clear when drafting a rival.
 *  - Ambient weather runs 100% on the GPU (zero CPU loop, zero buffer upload).
 */
/**
 * Session 10 – GPU-simulated pool: the CPU only writes spawn records (ring buffer, partial uploads); the vertex shader integrates
 * the closed-form trajectory `p(t) = p0 + v0·(1-e^-kt)/k - g·(t - (1-e^-kt)/k)/k` (same drag/gravity model as the old CPU loop),
 * size/colour/alpha ramps and death. No per-frame CPU loop, no per-frame full-buffer upload. Works on WebGPU and WebGL2.
 */
class Pool {
  max: number; head = 0; live = 0; time = 0;
  private dirty = 0; private dirtyStart = 0;
  aPos: THREE.InstancedBufferAttribute; aVel: THREE.InstancedBufferAttribute; aC0: THREE.InstancedBufferAttribute; aC1: THREE.InstancedBufferAttribute; aMisc: THREE.InstancedBufferAttribute;
  private attrs: THREE.InstancedBufferAttribute[];
  private uTime = uniform(0);
  sprite: THREE.Sprite; mat: THREE.PointsNodeMaterial; readonly field: DustField | null = null;
  constructor(max: number, additive: boolean, fx: PoolFx) {
    this.max = max;
    const stirred = fx.stirred && !additive, Record = stirred ? THREE.StorageInstancedBufferAttribute : THREE.InstancedBufferAttribute; // (a compute shader reads storage only)
    const mk = () => new Record(new Float32Array(max * 4), 4); // (no `DynamicDrawUsage`: three would send all of it with every picture instead of the ranges `flush` names)
    this.aPos = mk(); this.aVel = mk(); this.aC0 = mk(); this.aC1 = mk(); this.aMisc = mk(); // (p0,t0) (v0,life) (c0,alpha) (c1,drag) (s0,s1,grav,style)
    this.attrs = [this.aPos, this.aVel, this.aC0, this.aC1, this.aMisc];
    const mat = new THREE.PointsNodeMaterial({
      transparent: true, depthWrite: false, alphaTest: 0.012,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, sizeAttenuation: true,
    });
    const A = instancedBufferAttribute(this.aPos), B = instancedBufferAttribute(this.aVel), C0 = instancedBufferAttribute(this.aC0), C1 = instancedBufferAttribute(this.aC1), M = instancedBufferAttribute(this.aMisc);
    const age = this.uTime.sub(A.w), life = tslMax(B.w, float(1e-4)), t = clamp(age.div(life), 0.0, 1.0);
    const alive = step(float(0.0), age).mul(step(age, B.w.sub(1e-5)));
    const k = tslMax(C1.w, float(0.02)), f1 = oneMinus(exp(k.negate().mul(age))).div(k);
    if (stirred) this.field = new DustField(max, { pos: this.aPos, vel: this.aVel, c1: this.aC1, misc: this.aMisc }, this.uTime);
    const thrown: N = A.xyz.add(B.xyz.mul(f1)).sub(vec3(0, 1, 0).mul(M.z.mul(age.sub(f1)).div(k))), path: N = this.field ? thrown.add(this.field.offset()) : thrown;
    const size: N = mix(M.x, M.y, t);
    // Strict camera-plane guard: zero size behind/at camera, max ~16% viewport height when close -> 0 overdraw lag!
    const vz = positionView.z.negate();
    // (2026-12-05, shader detail ≥ 1: the cap – 7 % of the picture's height – made every billow further away than a few metres the same
    //  small ball, a wake read as a string of beads. Close to the camera it stays; from 10 m it opens to 10 %, with `big` to 15 %.)
    const capNear = additive ? 0.16 : 0.14, capFar = fx.detail < 1 ? capNear : fx.big ? 0.3 : 0.2;
    const maxWorldSz = tslMax(vz.sub(1.1), float(0.0)).mul(fx.detail < 1 ? float(capNear) : mix(float(capNear), float(capFar), smoothstep(10.0, 36.0, vz)));
    const nearFade = smoothstep(additive ? 2.0 : 3.0, additive ? 6.0 : 8.5, vz); // Session 17: the player's own dust / spray was invisible (faded out up to 12 m)
    // A long-lived billow needs a short attack on every preset. The basic
    // shader still renders only a soft disc; it doesn't sample the noise maps.
    const wh: N = step(float(1.5), M.w);
    const whirlTag = tslMax(M.w.sub(2), float(0));
    const packed = additive ? float(0) : TSL.floor(whirlTag.mul(0.25));
    // Project the expanding interval between two parcels along the trail.
    // Stretch the quad along that axis and let the edges spread as it slows.
    // Foreshorten in chase view, and bypass both effects for ordinary dust.
    const trail = (center: N) => additive ? center : TSL.Fn(() => {
      const point = vec3(center).toVar();
      TSL.If(packed.greaterThan(0).and(alive.greaterThan(0)), () => {
        const view = cameraViewMatrix.mul(vec4(center, 1)).xyz;
        const velocity = cameraViewMatrix.mul(vec4(B.xyz, 0)).xyz;
        const depth = tslMax(view.z.negate(), 0.1);
        const across = velocity.xy.add(view.xy.mul(velocity.z.div(depth)));
        const screenSpeed = length(across);
        const axis = across.div(tslMax(screenSpeed, 0.001));
        const speed = length(velocity);
        const slip = mix(0.79, k.mul(f1).mul(0.88).add(0.12), smoothstep(12, 52, speed));
        const sideView = screenSpeed.div(tslMax(1, speed)).clamp();
        const gap = packed.mul(1 / SPACING_STEPS).mul(slip).mul(sideView);
        const limit = tslMax(depth.sub(3), 0).div(TSL.cameraProjectionMatrix.element(1).y);
        const reach = tslMin(limit.mul(0.8), gap.mul(fx.detail ? 2.8 : 3.65));
        const spread = tslMin(limit.mul(0.14), size.mul(0.55).mul(slip)).mul(sideView);
        const corner = TSL.positionGeometry.xy;
        const xy = axis.mul(dot(corner, axis)).mul(reach).add(corner.mul(spread));
        point.addAssign(TSL.cameraWorldMatrix.mul(vec4(xy, 0, 0)).xyz);
      });
      return point;
    })();
    const onset = additive && fx.detail < 1 ? t.mul(8.0) : mix(t.mul(8.0), age.mul(14.0), wh);
    const fadeIO: N = C0.w.mul(tslMin(onset, float(1.0))).mul(oneMinus(t)).mul(alive);
    if (fx.detail < 1) {
      mat.positionNode = trail(path);
      mat.sizeNode = tslMin(size.mul(1.45).mul(alive), maxWorldSz).mul(step(float(1.2), vz));
      const opacity = additive ? fadeIO : TSL.select(packed.greaterThan(0), tslMin(0.94, fadeIO.mul(1.62)), fadeIO);
      const c = varying(vec4(mix(C0.xyz, C1.xyz, t), opacity));
      mat.colorNode = c.xyz;
      mat.opacityNode = c.w.mul(softDisc()).mul(nearFade);
    } else {
      // ---- 2026-12-05: billows, streaks, soft edges (see DISC / PUFF / STREAK) ----
      const streak: N = step(M.w, float(-0.5));
      // a whirling particle (styles from 2, `whirlStyle`): which way it turns, grain or billow, how wide
      const wv: N = whirlTag.sub(packed.mul(4)), wNeg: N = step(float(2.0), wv), wq: N = wv.sub(wNeg.mul(2.0));
      const puff: N = mix(clamp(M.w, 0.0, 1.0), step(float(1.0), wq), wh);
      const s1: N = hash(instanceIndex), s2: N = hash(instanceIndex.add(7919)), ph: N = s1.mul(6.2832);
      // a billow drifts on the eddies of the air: a small closed-form swirl that grows from nothing (no state, as the rest of the path)
      const swirl: N = vec3(sin(age.mul(1.9).add(ph)), sin(age.mul(1.3).add(ph.mul(1.7))).mul(0.55), cos(age.mul(1.6).add(ph.mul(2.3))))
        .mul(size.mul(0.16)).mul(puff).mul(tslMin(age.mul(1.5), float(1.0)));
      // the whirl of the moon dust (the pure `whirlOffset` above is the same sum – change both): round the way the particle travels,
      // out at the ground, up at the outside, back in above; it opens with age, and its place on the circle comes from the time it
      // was spawned – so the particles of one wake lie along a spiral that turns
      const hv: N = vec3(B.x, 0.0, B.z), ax: N = hv.div(tslMax(length(hv), float(1e-3)));
      const wph: N = age.mul(WHIRL_W).add(oneMinus(exp(age.mul(-WHIRL_SLOW))).mul(WHIRL_SPIN / WHIRL_SLOW)).add(A.w.mul(WHIRL_K)).add(s1.sub(0.5).mul(WHIRL_JITTER));
      const wR: N = fract(wq).mul(WHIRL_R).mul(oneMinus(exp(age.mul(-WHIRL_GROW)))).mul(wh);
      const whirl: N = vec3(ax.z, 0.0, ax.x.negate()).mul(oneMinus(wNeg.mul(2.0)).mul(cos(wph))).add(vec3(0.0, 1.0, 0.0).mul(sin(wph).add(1.0).mul(WHIRL_FLAT))).mul(wR);
      mat.positionNode = trail(path.add(swirl).add(whirl));
      // a streak: the particle's velocity against the camera's, across the screen (the same construction as the rain streaks)
      const eK: N = oneMinus(k.mul(f1)); // = e^(-k·age)
      const velW: N = B.xyz.mul(eK).sub(vec3(0, 1, 0).mul(M.z.mul(oneMinus(eK)).div(k))).sub(fx.camVel);
      const pV: N = positionView, vV: N = cameraViewMatrix.mul(vec4(velW, 0.0)).xyz;
      const sdir: N = pV.xy.mul(vV.z).sub(vV.xy.mul(pV.z));
      const rHat: N = normalize(pV), vPerp: N = vV.sub(rHat.mul(dot(vV, rHat)));
      const stretch: N = mix(float(1.0), clamp(length(vPerp).mul(0.028).div(tslMax(size, float(0.02))), 1.0, 7.0), streak); // ≈ 1/36 s of exposure
      mat.sizeNode = tslMin(size.mul(stretch).mul(1.45).mul(alive), maxWorldSz).mul(step(float(1.2), vz));
      // per particle, the same at its four corners: colour + alpha · (billow, age, streak, stretch) · (turn, place in the noise) · (sun, soft length)
      const c = varying(vec4(mix(C0.xyz, C1.xyz, t), fadeIO.div(sqrt(stretch)))); // (a longer streak is not a brighter spark)
      const vK = varying(vec4(puff, t, streak, stretch));
      const ang: N = ph.add(age.mul(s2.sub(0.5)).mul(0.9));
      const vR = varying(vec4(cos(ang), sin(ang), s1.mul(7.31), s2.mul(5.17)));
      const vS = varying(vec4(cameraViewMatrix.mul(vec4(fx.sun, 0.0)).xyz, clamp(size.mul(0.3), 0.2, 2.0)));
      const vD = varying(normalize(sdir.add(vec2(1e-4, 0.0))));

      const q: N = uv().sub(0.5), r: N = length(q).mul(2.0);
      const disc: N = pow(tslMax(oneMinus(r), 0.0), 1.7);
      // the billow: two octaves of the tiling noise, turned with the particle; the threshold climbs with age – it frays, then dissolves
      const qr: N = vec2(q.x.mul(vR.x).sub(q.y.mul(vR.y)), q.x.mul(vR.y).add(q.y.mul(vR.x)));
      const mt = macroTexture();
      const curl: N = texture(mt, qr.mul(0.42).add(vR.zw));
      const n1: N = curl.r;
      const eddy = qr.mul(1.15).add(vR.wz).add(vK.y.mul(0.12));
      // The growing outer folds of a smoke plume turn at a different speed to its core.
      const folded = additive ? eddy : eddy.add(curl.gb.sub(0.5).mul(vK.y.mul(0.21).add(0.05)));
      const n2: N = texture(mt, folded).g;
      // Dust and smoke: no two outlines alike (2026-12-27). The place in the cloud is pushed about by slow noise and drawn out along the way it
      // travels, so that one puff alone is a torn wisp and not a ball – where the wake is thin they stand one by one.
      const lane: N = vec2(vD.y.negate(), vD.x), slim: N = mix(float(1.06), float(1.52), fract(vR.z.mul(3.7)));
      const drawn: N = additive ? q : mix(q, vD.mul(dot(q, vD).mul(0.84)).add(lane.mul(dot(q, lane).mul(slim))), vK.x).add(vec2(curl.g, curl.r).sub(0.5).mul(vK.y.mul(0.34).add(0.62)).mul(vK.x));
      const density = !additive && fx.detail >= 2
        ? n1.mul(0.48).add(n2.mul(0.34)).add(texture(mt, folded.mul(2.94).sub(vK.y.mul(0.32))).r.mul(0.18))
        : n1.mul(0.6).add(n2.mul(0.4));
      // (a bell without a core, and the noise decides more than the radius: overlapping billows run into one cloud instead of
      //  standing side by side as balls)
      // (a glowing billow is a flame: ragged from the first moment – as a full bell it is an orange ball)
      const body: N = additive ? oneMinus(smoothstep(0.0, 1.0, r)) : oneMinus(smoothstep(0.0, 0.94, length(drawn).mul(2.0))).mul(oneMinus(smoothstep(0.7, 1.0, r)));
      const erode: N = additive ? mix(float(0.3), float(0.72), vK.y) : mix(float(0.21), float(0.64), vK.y);
      const full: N = clamp(body.mul(density.mul(additive ? 1.8 : 1.82).add(additive ? 0.2 : 0.17)).sub(erode).div(oneMinus(erode)), 0.0, 1.0), billow: N = additive ? full : full.mul(full.mul(0.55).add(0.45)); // (the last bit thins out slowly: no cut edge)
      const along: N = dot(q, vD), across: N = dot(q, vec2(vD.y.negate(), vD.x));
      const line: N = pow(tslMax(oneMinus(across.abs().mul(3.4).mul(vK.w)), 0.0), 1.7).mul(oneMinus(smoothstep(0.2, 0.5, along.abs())));
      const shape: N = mix(mix(disc, billow, vK.x), line, vK.z);
      if (additive) mat.colorNode = c.xyz; // glowing: no shading
      else {
        // shaded like a ball in the sun (never brighter than the colour it was given – unlit sprites already over-expose on bright
        // worlds): half-Lambert on a noise-roughened sphere normal; looking towards the sun the thin rim lets the light through
        const nrm: N = normalize(vec3(drawn.mul(0.85).add(vec2(n1, n2).sub(0.5).mul(2.2)), sqrt(tslMax(oneMinus(r.mul(r)), 0.0)).mul(0.6).add(0.5)));
        const lit: N = dot(nrm, vS.xyz).mul(0.5).add(0.5);
        const through: N = pow(tslMax(vS.z.negate(), 0.0), 2.0).mul(oneMinus(billow)).mul(0.45);
        const optical = billow.mul(density).mul(0.24);
        const scatter = lit.mul(0.49).add(0.55).sub(optical).add(through);
        if (fx.cloud) {
          const sky = cameraViewMatrix.mul(vec4(0, 1, 0, 0)).xyz, eye = normalize(positionView);
          mat.colorNode = c.xyz.mul(fx.cloud.shade({ at: positionWorld, size: vS.w.mul(3), side: lit, up: dot(nrm, sky), look: dot(eye, vS.xyz), thick: billow, noise: n2, direct: fx.lit.mul(vK.x) }));
        } else mat.colorNode = c.xyz.mul(mix(float(1), clamp(scatter, 0.32, 1.0), fx.lit.mul(vK.x)));
      }
      let op: N = c.w.mul(shape).mul(nearFade);
      // soft edges: where a particle cuts into the ground, a wall or a pod it fades over `soft length` instead of ending in a line
      if (fx.depth) op = op.mul(clamp(perspectiveDepthToViewZ(fx.depth, cameraNear, cameraFar).negate().sub(positionView.z.negate()).div(vS.w), 0.0, 1.0));
      mat.opacityNode = op;
    }
    this.mat = mat;
    this.sprite = new THREE.Sprite(mat); this.sprite.count = 0; this.sprite.frustumCulled = false;
    this.sprite.renderOrder = additive ? 5 : 4;
  }
  /** `style`: `DISC`, `STREAK`, how much of a billow it is (0 … `PUFF`) or a whirl (`whirlStyle`) */
  spawn(p: THREE.Vector3, v: THREE.Vector3, life: number, s0: number, s1: number, c0: THREE.Color, c1: THREE.Color, a: number, drag: number, grav: number, style = DISC, born = this.time) {
    const i4 = this.head * 4; this.head = (this.head + 1) % this.max;
    if (this.dirty === 0) this.dirtyStart = i4 / 4; if (this.dirty < this.max) this.dirty++;
    const P = this.aPos.array as Float32Array, V = this.aVel.array as Float32Array, A0 = this.aC0.array as Float32Array, A1 = this.aC1.array as Float32Array, M = this.aMisc.array as Float32Array;
    P[i4] = p.x; P[i4 + 1] = p.y; P[i4 + 2] = p.z; P[i4 + 3] = born;
    V[i4] = v.x; V[i4 + 1] = v.y; V[i4 + 2] = v.z; V[i4 + 3] = life;
    A0[i4] = c0.r; A0[i4 + 1] = c0.g; A0[i4 + 2] = c0.b; A0[i4 + 3] = a;
    A1[i4] = c1.r; A1[i4 + 1] = c1.g; A1[i4 + 2] = c1.b; A1[i4 + 3] = drag;
    M[i4] = s0; M[i4 + 1] = s1; M[i4 + 2] = grav; M[i4 + 3] = style;
  }
  update(dt: number) {
    this.time += dt; this.uTime.value = this.time;
    if (this.dirty > 0) {
      const n = this.dirty, st = this.dirtyStart, wrap = st + n > this.max;
      for (const at of this.attrs) {
        // Ranges are ADDED (the renderer clears them after uploading). The old code cleared them here first – if two updates ran
        // without a render in between, the earlier spawns were never uploaded. Too many pending ranges → one full upload.
        if (at.updateRanges.length > 24 || n >= this.max) at.clearUpdateRanges();
        if (n >= this.max) { /* empty range list = full upload */ }
        else if (wrap) { at.addUpdateRange(st * 4, (this.max - st) * 4); at.addUpdateRange(0, (st + n - this.max) * 4); }
        else at.addUpdateRange(st * 4, n * 4);
        at.needsUpdate = true;
      }
      this.live = Math.min(this.max, wrap ? this.max : Math.max(this.live, st + n));
      this.dirty = 0;
    }
    this.sprite.count = this.live;
  }
  /** Re-uploads all spawn records (tests that run many updates without rendering). */
  fullUpload() { for (const at of this.attrs) { at.clearUpdateRanges(); at.needsUpdate = true; } }
  clear() {
    (this.aVel.array as Float32Array).fill(0); this.aVel.clearUpdateRanges(); this.aVel.needsUpdate = true;
    this.head = 0; this.live = 0; this.dirty = 0; this.sprite.count = 0;
  }
  dispose() { this.mat.dispose(); this.field?.dispose(); }
}

const _v = new THREE.Vector3(), _p = new THREE.Vector3(), _c = new THREE.Color();
const _c2 = new THREE.Color(), _c3 = new THREE.Color(), _c4 = new THREE.Color();
const WHITE = new THREE.Color(1, 1, 1);
const C_EXH1 = new THREE.Color(0.55, 0.14, 0.05);
const C_SPARK0 = new THREE.Color(2.2, 1.6, 0.7), C_SPARK1 = new THREE.Color(1.3, 0.35, 0.05);
const C_SMK_DK = new THREE.Color(0.12, 0.11, 0.1), C_SMK_LT = new THREE.Color(0.42, 0.42, 0.42);
const C_OIL_COOL = new THREE.Color(0.148, 0.18, 0.225);
const C_FIRE0 = new THREE.Color(2.0, 0.95, 0.28), C_FIRE1 = new THREE.Color(0.75, 0.15, 0.03);
const C_FLAME_OUT = new THREE.Color(0.1, 0.42, 0.04);
const C_VSMK0 = new THREE.Color(0.14, 0.12, 0.12), C_VSMK1 = new THREE.Color(0.26, 0.23, 0.23);
const C_VSTM0 = new THREE.Color(0.88, 0.9, 0.94), C_VSTM1 = new THREE.Color(0.78, 0.84, 0.88);
const C_VEMB0 = new THREE.Color(2.0, 0.82, 0.2), C_VEMB1 = new THREE.Color(0.75, 0.1, 0.02);
const C_MELT0 = new THREE.Color(2.3, 0.86, 0.13), C_MELT1 = new THREE.Color(0.5, 0.045, 0.006);
const C_GAS0 = new THREE.Color(0.16, 0.5, 1.25), C_GAS1 = new THREE.Color(0.62, 1.2, 0.3), C_GAS2 = new THREE.Color(0.2, 0.3, 0.05);
const C_VSPK0 = new THREE.Color(1.4, 1.0, 1.9), C_VSPK1 = new THREE.Color(0.6, 0.3, 1.1);
const C_EXP0 = new THREE.Color(2.4, 1.35, 0.45), C_EXP1 = new THREE.Color(0.95, 0.15, 0.03);
const C_EXPS0 = new THREE.Color(0.16, 0.14, 0.13), C_EXPS1 = new THREE.Color(0.32, 0.32, 0.32);
const UP_V = new THREE.Vector3(0, 1, 0), ZERO_V = new THREE.Vector3();
// (The sprites are unlit and the ice world is exposed brightly: anything lighter than a mid blue-grey comes out pure white and does not
//  show against the snow. So the thrown snow is a shaded blue-grey mass that lightens as it thins out, with white clumps flying in it.)
const C_SNOW = new THREE.Color(0.27, 0.35, 0.51), C_SNOW_LIT = new THREE.Color(0.62, 0.69, 0.82), C_CLUMP = new THREE.Color(0.96, 0.98, 1), C_POWDER = new THREE.Color(0.46, 0.54, 0.68);
/** moon dust, as factors on the wake colour of the regolith: the grains that glint and the dull ones, the wisps, the billows, the haze */
const MOON_LIGHT = 2.6, MOON_DULL = 1.2, MOON_WISP = 1.25, MOON_BODY = 1.0, MOON_HAZE = 0.9, MOON_MOTE = 4.5;
const C_SPRAY = new THREE.Color(0.74, 0.8, 0.86), C_SPLASH = new THREE.Color(0.86, 0.9, 0.95), C_AB0 = new THREE.Color(2.2, 2.3, 2.6);

export class Particles {
  add: Pool; alpha: Pool; amount: number; rateScale = 1;
  ambient: THREE.Sprite | null = null;
  private ambCam = uniform(new THREE.Vector3());
  private ambTime = uniform(0);
  private windTravel = uniform(new THREE.Vector2());
  private windVelocity = uniform(new THREE.Vector2());
  private airPulse = uniform(0);
  private ambFade = uniform(1); // 0 under roofs (tunnels, covered shortcuts)
  private ambLight = uniform(1); // brightness of the (unlit) snow flakes: lower under a dark sky
  private ambVel = uniform(new THREE.Vector3()); private prevCam = new THREE.Vector3(); private camSet = false; private ambN = 1;
  group = new THREE.Group();
  private sun = uniform(new THREE.Vector3(0, 1, 0)); private lit = uniform(1);
  /** Shader detail ≥ 1: the fine layers (grains in the dust, droplets in the spray, the veil that stays in the air, the second billow of
   *  smoke). With shader detail 0 the emitters spawn exactly what they did before 2026-12-05. */
  fine: boolean;
  /** `extraAlpha`: more room in the soft (non-glowing) pool – a track with a powder field needs it for the snow the pods plough up.
   *  `detail`: shader detail 0–2 (`GfxSettings.shaderDetail`) – 0 plain discs as before 2026-12-05, from 1 billows and streaks. */
  /** next chain only */ readonly cloud: CloudLight | null = null;
  /** `next`: the next chain. The billows are lit through its sun shadows (render/cloudLight.ts), and where `compute` runs the pods stir them
   *  (render/dustField.ts). Without it everything is as in the classic chain. */
  constructor(amount: number, extraAlpha = 0, detail = 1, next?: { shadows: { maps(): ShadowMapRef[] } | null; compute: boolean }) {
    if (next && detail >= 1) this.cloud = new CloudLight(next.shadows, this.sun);
    this.amount = amount; this.fine = detail >= 1;
    // (2026-12-05) Soft edges from a particle amount of 1 („Hoch", „Ultra"). One node for both pools: three copies the scene depth
    // once per frame for it – at the first particle sprite, after everything opaque. Below that amount nobody pays for the copy.
    // Pool sizes: as before up to an amount of 1; above it („Ultra", 1.5) there is room for the fine layers of a whole field of pods.
    const big = amount > 1 && this.fine;
    const fx: PoolFx = { detail, big, sun: this.sun, lit: this.lit, camVel: this.ambVel, depth: this.fine && amount >= 1 ? viewportDepthTexture() : null, cloud: this.cloud, stirred: !!this.cloud && !!next?.compute };
    const full = big && !!this.cloud; // (30,000 in all: nothing has to die early to make room for the wake of a whole field of pods)
    this.add = new Pool(full ? 8000 : big ? 4200 : Math.min(3200, Math.floor(2400 * amount) + 300), true, fx);
    this.alpha = new Pool((full ? 22000 : big ? 5200 : Math.min(2200, Math.floor(1600 * amount) + 300)) + Math.floor(extraAlpha * Math.min(1, amount)), false, fx);
    this.group.add(this.alpha.sprite, this.add.sprite);
  }
  /** The sun (or moon) for the shading of the billows: `dir` points at it, `k` 0 … 1 = how much direct light there is (0 at night, in
   *  a storm, under a roof: flat colour as before). */
  setLight(dir: THREE.Vector3, k: number) { this.sun.value.copy(dir); this.lit.value = Math.max(0, Math.min(1, k)); }
  private pixelWorld = uniform(0.003);
  setScale(h: number) { this.pixelWorld.value = Math.min(0.005, Math.max(0.0011, 3.45 / Math.max(1, h))); }
  setFrameDt(dt: number) { this.rateScale = Math.min(1.5, dt * 60); }
  chance(n: number) { return Math.random() < n * this.amount * this.rateScale; }

  /** Prime both dynamic sprite pools with 1 off-screen particle so warmup() compiles their GPU pipelines. */
  seedWarmup(cam: THREE.Vector3) {
    _p.set(cam.x, cam.y - 200, cam.z); _v.set(0, 0, 0);
    this.add.spawn(_p, _v, 0.5, 0.05, 0.05, WHITE, WHITE, 0.01, 0, 0);
    this.alpha.spawn(_p, _v, 0.5, 0.05, 0.05, WHITE, WHITE, 0.01, 0, 0);
    this.add.update(0.001); this.alpha.update(0.001);
  }

  /** 0..1 share of the ambient weather particles that is drawn (rain getting heavier, snow easing off …). */
  setAmbientAmount(f: number) { if (this.ambient) this.ambient.count = Math.max(1, Math.round(this.ambN * Math.max(0, Math.min(1, f)))); }

  /** Integrate in metres: a changing wind must not teleport all drops. */
  windStep(dt: number, x: number, z: number, gust: number) {
    const w = this.windVelocity.value as THREE.Vector2;
    const f = 1 - Math.exp(-dt*2.35);
    w.x += (x-w.x)*f; w.y += (z-w.y)*f;
    this.windTravel.value.addScaledVector(w, dt);
    this.airPulse.value += (gust-this.airPulse.value)*f;
  }
  setAmbientFade(f: number) { this.ambFade.value = f; }
  /** Brightness of the falling snow (1 = day): the flakes are unlit, at night they would glow. */
  setAmbientLight(f: number) { this.ambLight.value = f; }
  /** Shattered obstacle: dust burst + sparks (the solid chunks come from DebrisPool). */
  debris(p: THREE.Vector3, vel: THREE.Vector3, col: THREE.Color) { this.dust(p, vel, col, 10); this.sparks(p, UP_V, vel, 10); }
  /** Session 15 – dust trail dragged behind a pod: low, widening puffs; denser, longer and larger with speed. */
  trail(p: THREE.Vector3, vel: THREE.Vector3, tone: THREE.Color, speed: number, alpha: number, veil = 1, side = 1, shade = 1) {
    const col = _c4.copy(tone).multiplyScalar(shade); // (`shade`: `wakeShade` of the place)
    const back = this.rateScale / 60, turbulence = Math.min(1, speed / 105);
    // The puffs are dragged along in the pod's slipstream (80 % of its velocity, strong drag): they stay between engines and cockpit for
    // the first ~0.3 s – where they are visible – and only then fall behind. (With 20 % they were left behind before they had faded in.)
    const want = Math.min(3, 0.6 + speed * 0.02) * this.amount * this.rateScale;
    const n = Math.floor(want) + (Math.random() < (want % 1) ? 1 : 0), lone = wakeThin(want / Math.max(this.rateScale, 1e-3)); // (few puffs: wider and fainter ones that run into each other, not dabs)
    for (let i = 0; i < n; i++) {
      _v.set((Math.random() - 0.5) * 6, 1.2 + Math.random() * 2.6, (Math.random() - 0.5) * 6).addScaledVector(vel, 0.8);
      _p.set(p.x + (Math.random() - 0.5) * 1.6, p.y, p.z + (Math.random() - 0.5) * 1.6);
      if (this.fine) _p.addScaledVector(vel, -Math.random() * back);
      const style = this.fine && i % 2 === 0 ? whirlStyle(side, true, turbulence * (0.47 + 0.42 * Math.random())) : PUFF;
      this.alpha.spawn(_p, _v, (0.8 + Math.random() * 0.7) * (1 + 0.35 * lone), (2.1 + Math.random() * 0.8) * (1 + 0.8 * lone), (5.4 + speed * 0.035 + Math.random() * 3) * (1 + 0.6 * lone), col, col, (style === PUFF ? alpha : alpha * 0.78) * (1 - 0.5 * lone), 3.2, -0.5, style);
    }
    if (!this.fine) return;
    // 2026-12-05 – two fine layers in the billows. Grains: small specks thrown up and outwards that fall back in short arcs – they
    // are what makes the wake read as thrown material and not as fog (in the dust's own light colour: darker ones do not show
    // against the ground) …
    const wg = Math.min(3.4, 0.5 + speed * 0.026) * this.amount * this.rateScale;
    for (let i = Math.floor(wg) + (Math.random() < (wg % 1) ? 1 : 0); i > 0; i--) {
      _v.set((Math.random() - 0.5) * 16, 2.5 + Math.random() * 7, (Math.random() - 0.5) * 16).addScaledVector(vel, 0.74);
      _p.set(p.x + (Math.random() - 0.5) * 2.4, p.y + Math.random() * 0.3, p.z + (Math.random() - 0.5) * 2.4);
      _p.addScaledVector(vel, -Math.random() * back);
      this.alpha.spawn(_p, _v, 0.32 + Math.random() * 0.4, 0.094 + Math.random() * 0.133, 0.054, col, col, Math.min(0.9, alpha * 2.4), 1.5, 17, whirlStyle(side, false, 0.17 + 0.34 * turbulence));
    }
    // … and a thin veil that stays in the air where the pod went through: low, slow, three seconds. It is what a follower flies into, so
    // it is thin (a fifth of a puff), and `veil` thins it further for a pod close ahead of the camera.
    if (veil > 0 && this.chance(0.2)) {
      _v.set((Math.random() - 0.5) * 3, 0.3 + Math.random() * 0.7, (Math.random() - 0.5) * 3).addScaledVector(vel, 0.3);
      _p.set(p.x + (Math.random() - 0.5) * 2.6, p.y + 0.4, p.z + (Math.random() - 0.5) * 2.6);
      this.alpha.spawn(_p, _v, 2.1 + Math.random() * 1.2, 2.6, 6.5 + Math.random() * 3, col, col, alpha * 0.2 * veil, 1.2, -0.12, PUFF);
    }
  }

  /** A hot droplet turns into dark scoria as it falls. Only the brief molten core adds light. */
  ejecta(p: THREE.Vector3, vel: THREE.Vector3, speed: number, side: number, strength: number, exposure = 0) {
    if (!this.fine || !this.chance(Math.min(0.88,speed/138)*strength)) return;
    const inv = side / Math.max(1, speed), spread = 2.9+Math.random()*6.7;
    _p.copy(p).addScaledVector(vel, -Math.random() * this.rateScale / 60);
    _v.set(vel.z*inv*spread,3.74+Math.random()*(5.6+exposure*3),-vel.x*inv*spread).addScaledVector(vel,0.59);
    const size = 0.136 + Math.random()*0.251;
    _c.copy(C_VEMB1).lerp(C_FIRE0,exposure);
    this.alpha.spawn(_p,_v,0.89,size,size*0.91,_c,C_SMK_DK,0.96,1.86,15);
    this.add.spawn(_p,_v,0.273+exposure*0.22,size*1.23,0.075,C_VEMB0,C_VEMB1,0.58,1.86,15,STREAK);
    // Hot droplets shed smaller streaks that are quickly caught by the wind.
    for (let i=0;i<Math.floor(exposure*3);i++) {
      _v.x += this.windVelocity.value.x*0.081 + Math.random()*4-2;
      _v.z += this.windVelocity.value.y*0.081 + Math.random()*4-2;
      _v.y += Math.random()*1.3;
      this.add.spawn(_p,_v,0.413,0.117,0.022,C_VEMB0,C_VEMB1,0.69,2.6,13,STREAK);
    }
  }

  /** 2026-12-05 – finer snow: what a pod whirls up over snow besides the billows of `trail`. Ice crystals – small specks thrown up
   *  and outwards that sink slowly (half of them in the snow's shaded tone, or they would not show against the white ground) – and a
   *  thin haze of powder that hangs over the track for three seconds. `k` = how much (1 = the player, less for a rival). */
  snowDust(p: THREE.Vector3, vel: THREE.Vector3, speed: number, k = 1, light = 1) {
    if (!this.fine) return;
    const w = Math.min(4.2, 0.8 + speed * 0.028) * k * this.amount * this.rateScale;
    for (let i = Math.floor(w) + (Math.random() < (w % 1) ? 1 : 0); i > 0; i--) {
      _v.set((Math.random() - 0.5) * 18, 2 + Math.random() * 7.5, (Math.random() - 0.5) * 18).addScaledVector(vel, 0.72);
      _p.set(p.x + (Math.random() - 0.5) * 2.6, p.y + Math.random() * 0.5, p.z + (Math.random() - 0.5) * 2.6);
      _c.copy(Math.random() < 0.5 ? C_SNOW_LIT : C_CLUMP).multiplyScalar(light);
      this.alpha.spawn(_p, _v, 0.7 + Math.random() * 0.7, 0.09 + Math.random() * 0.1, 0.05, _c, _c, 0.88, 2.0, 6);
    }
    if (this.chance(0.16 * k)) {
      _v.set((Math.random() - 0.5) * 3, 0.5 + Math.random() * 1.1, (Math.random() - 0.5) * 3).addScaledVector(vel, 0.28);
      _p.set(p.x + (Math.random() - 0.5) * 3, p.y + 0.6, p.z + (Math.random() - 0.5) * 3);
      _c.copy(C_POWDER).multiplyScalar(light);
      this.alpha.spawn(_p, _v, 2.4 + Math.random() * 1.4, 2.4, 7.5 + Math.random() * 3.5, _c, _c, 0.085, 1.1, -0.1, PUFF);
    }
  }
  /** 2026-12-05 – moon dust (user: "feiner aufwirbelnder mondstaub"): the wake of ONE engine over regolith, in place of `trail`.
   *  Four layers, all thin – what flies is mostly fine:
   *  - grains of 6–13 cm, half of them glinting in the low sun, half dull, thrown up and out; in the low gravity they hang for
   *    two seconds and whirl round the wake (`whirlStyle`),
   *  - wisps: billows of a third of a metre that whirl with them and open to a metre and a half,
   *  - a few wider billows, the soft body of the wake (a third as dense as the puffs of `trail`, and narrower),
   *  - a haze that hangs low over the road for five seconds after the pod has gone.
   *  `side` −1 / +1 = the engine bank (the two whirl against each other) · `k` = how much (1 = the player) · `far` 0 … 1 = how far
   *  the pod is from the camera: grains and wisps are smaller than a pixel there and are left out, the billows get wider and denser
   *  instead – from afar a wake is a soft band, not a row of beads · `veil` = share of the haze (less for a pod close ahead of the
   *  camera) · `shade` = the light of the place (`dustShade`).
   *  Every particle is set back along the pod's way by up to one frame of travel: spawned at one point per frame they stand in
   *  clumps 2 m apart at racing speed.
   *  With shader detail 0 it is the dust trail of before. */
  moonDust(p: THREE.Vector3, vel: THREE.Vector3, col: THREE.Color, speed: number, alpha: number, side = 1, k = 1, far = 0, veil = 1, shade: THREE.Color = WHITE) {
    if (!this.fine) { this.trail(p, vel, col, speed, alpha, veil); return; }
    const turn = side < 0 ? -1 : 1, rate = k * this.amount * this.rateScale, back = -this.rateScale / 60, near = 1 - Math.min(1, Math.max(0, far)), fr = 1 - near;
    const wg = Math.min(6.5, 0.8 + speed * 0.052) * near * rate;
    for (let i = Math.floor(wg) + (Math.random() < (wg % 1) ? 1 : 0); i > 0; i--) {
      _v.set((Math.random() - 0.5) * 22, 1.5 + Math.random() * 6, (Math.random() - 0.5) * 22).addScaledVector(vel, 0.78);
      _p.set(p.x + (Math.random() - 0.5) * 2.4, p.y + Math.random() * 0.3, p.z + (Math.random() - 0.5) * 2.4).addScaledVector(vel, Math.random() * back);
      _c.copy(col).multiplyScalar(Math.random() < 0.5 ? MOON_LIGHT : MOON_DULL).multiply(shade);
      this.alpha.spawn(_p, _v, 1.4 + Math.random() * 1.0, 0.06 + Math.random() * 0.075, 0.05, _c, _c, 0.9, 2.4, 2.2, whirlStyle(turn, false, 0.35 + Math.random() * 0.64));
    }
    const ww = Math.min(3, 0.4 + speed * 0.022) * (1 - 0.6 * fr) * rate;
    for (let i = Math.floor(ww) + (Math.random() < (ww % 1) ? 1 : 0); i > 0; i--) {
      _v.set((Math.random() - 0.5) * 9, 1 + Math.random() * 2.5, (Math.random() - 0.5) * 9).addScaledVector(vel, 0.8);
      _p.set(p.x + (Math.random() - 0.5) * 1.8, p.y + Math.random() * 0.2, p.z + (Math.random() - 0.5) * 1.8).addScaledVector(vel, Math.random() * back);
      _c.copy(col).multiplyScalar(MOON_WISP).multiply(shade);
      this.alpha.spawn(_p, _v, 0.9 + Math.random() * 0.6, 0.35, 1.0 + Math.random() * 0.8, _c, _c, alpha * 0.6, 3.0, -0.2, whirlStyle(turn, true, 0.5 + Math.random() * 0.49));
    }
    const wb = Math.min(0.9, 0.2 + speed * 0.007) * (1 + fr) * rate;
    for (let i = Math.floor(wb) + (Math.random() < (wb % 1) ? 1 : 0); i > 0; i--) {
      _v.set((Math.random() - 0.5) * 5, 0.8 + Math.random() * 2, (Math.random() - 0.5) * 5).addScaledVector(vel, 0.8);
      _p.set(p.x + (Math.random() - 0.5) * 1.6, p.y, p.z + (Math.random() - 0.5) * 1.6).addScaledVector(vel, Math.random() * back);
      _c.copy(col).multiplyScalar(MOON_BODY).multiply(shade);
      this.alpha.spawn(_p, _v, 1.0 + Math.random() * 0.7, 1.4 * (1 + 0.6 * fr), (2.6 + speed * 0.012 + Math.random() * 1.4) * (1 + 0.25 * fr), _c, _c, alpha * 0.3 * (1 + 0.5 * fr), 3.2, -0.4, whirlStyle(turn, true, 0.45 + Math.random() * 0.5));
    }
    if (veil > 0 && this.chance(0.22 * k)) {
      _v.set((Math.random() - 0.5) * 3, 0.25 + Math.random() * 0.5, (Math.random() - 0.5) * 3).addScaledVector(vel, 0.3);
      _p.set(p.x + (Math.random() - 0.5) * 3, p.y + 0.5, p.z + (Math.random() - 0.5) * 3);
      _c.copy(col).multiplyScalar(MOON_HAZE).multiply(shade);
      this.alpha.spawn(_p, _v, 3.8 + Math.random() * 1.4, 3, 8 + Math.random() * 3, _c, _c, alpha * 0.16 * veil, 1.2, -0.08, PUFF);
    }
  }
  /** 2026-12-05 – one mote of the dust that hangs in the air of a mine: a speck of 8–18 cm that barely moves. It is drawn as a
   *  stroke while the camera flies past it (`STREAK`): the air of the mine is seen, and the speed in it. `shade` = the light of the
   *  place (`dustShade`). Only with shader detail ≥ 1. */
  mote(p: THREE.Vector3, col: THREE.Color, shade: THREE.Color = WHITE) {
    if (!this.fine) return;
    _v.set((Math.random() - 0.5) * 1.2, (Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 1.2);
    _c.copy(col).multiplyScalar(MOON_MOTE).multiply(shade);
    this.alpha.spawn(p, _v, 1.05 + Math.random() * 0.9, 0.08 + Math.random() * 0.1, 0.08, _c, _c, 0.8, 0, 0, STREAK);
  }
  /** A bank peels a thin, fast sheet off its bow. The dense fragments travel
   * ballistically; only the aerosol gets carried far downwind. */
  bowSpray(p: THREE.Vector3, vel: THREE.Vector3, ox: number, oz: number, load: number,
    wind: number, light: number, tint: THREE.Color = C_SPRAY) {
    const speed = Math.hypot(vel.x,vel.z), run = Math.min(1.45,speed/105);
    const impact = Math.min(1, Math.max(0, -vel.y/14));
    const rate = Math.min(2.3,load*(0.38+0.98*run+0.47*impact)) * this.rateScale*this.amount; // (2OC: more of it with speed, less at a crawl)
    if (!(rate > 0)) return;
    const drift = this.windVelocity.value;
    const count = (n: number) => Math.floor(n*rate+Math.random());
    const side = Math.min(1.2, Math.max(0.72,1+(ox*vel.x+oz*vel.z)*0.009));
    const burst = (2.7 + run*5.9 + 3.12*impact)*side;
    _c.copy(tint).lerp(C_SPLASH,0.24).multiplyScalar(light);
    _c2.copy(_c).multiplyScalar(0.68);
    _c3.copy(_c).lerp(WHITE,0.22*light);
    const emit = (distance: number, forward: number, lateral: number, up: number, gust: number) => {
      // Distribute births over the last frame's sweep rather than one ball per frame.
      const back = Math.random()*this.rateScale/60;
      _p.set(p.x+ox*distance-vel.x*back,p.y+0.04+Math.random()*0.21,p.z+oz*distance-vel.z*back);
      _v.set(forward*vel.x+ox*lateral+drift.x*gust,up,forward*vel.z+oz*lateral+drift.y*gust);
    };
    // At race speed a large opaque puff reads as a bead. Keep the heavy
    // fragments small and let the lighter mist carry the continuous veil.
    for (let i=count(3.25); i>0; i--) {
      const u = Math.random();
      emit(u*0.83,0.78+0.105*u,4.2+u*9.8,burst*(1.1-0.67*u),0.064);
      this.alpha.spawn(_p,_v,0.31+0.21*u,0.18+0.09*u,0.91+u*0.69,_c3,_c2,0.37-0.13*u,1.9,15,PUFF);
    }
    if (!this.fine) return;
    for (let i=count(4.52+1.45*wind); i>0; i--) {
      const u = Math.random(), spray = 0.58 + Math.random()*0.94;
      emit(u*1.06,0.69+0.204*u,6.21+12.8*u,burst*spray,0.135);
      const r = 0.057+Math.random()*0.133;
      this.alpha.spawn(_p,_v,0.38+0.27*spray,r,r*0.5,_c3,_c,0.9,1.32,18,i%3 ? STREAK : DISC);
    }
    for (let i=count(0.93+0.85*wind); i>0; i--) {
      emit(0.62,0.57,4.21+Math.random()*5.4,1.43+Math.random()*2.64,0.39);
      this.alpha.spawn(_p,_v,1.06+Math.random()*0.68,1.26,4.76+2.86*wind,_c,_c2,0.106,2.97,-0.16,PUFF);
    }
  }

  /** The wall of water a fast pod throws up on both sides of its track (2OC, Issue #39): torn sheets that rise outwards and fall back in drops, and a haze that hangs
   *  over the water behind it. `k` = 0 … 1 with the speed, `share` = how much of it this pod shows, (ox, oz) = outwards. */
  wakePlume(p: THREE.Vector3, vel: THREE.Vector3, ox: number, oz: number, k: number, share: number, light: number, tint: THREE.Color = C_SPRAY) {
    k = Math.min(1, k); const rate = k * share * this.amount * this.rateScale; if (!(rate > 0)) return;
    _c.copy(tint).lerp(WHITE, 0.4).multiplyScalar(light); _c2.copy(_c).multiplyScalar(0.8);
    const count = (n: number) => Math.floor(n * rate + Math.random()), from = (wide: number) => { const back = Math.random() * this.rateScale / 60, out = 0.5 + wide * Math.random(); _p.set(p.x + ox * out - vel.x * back, p.y + 0.08 + Math.random() * 0.3, p.z + oz * out - vel.z * back); };
    for (let i = count(5.2); i > 0; i--) { const u = Math.random(), go = 0.5 + 0.22 * u; from(1.7); _v.set(vel.x * go + ox * (4.5 + 10 * u * k), 4.6 + (3 + 4.4 * k) * Math.random(), vel.z * go + oz * (4.5 + 10 * u * k)); this.alpha.spawn(_p, _v, 0.7 + 0.5 * Math.random(), 0.42, 2.5 + 3.1 * k + 1.5 * u, _c, _c2, 0.2 + 0.12 * k, 1.5, 10, PUFF); }
    if (!this.fine) return;
    for (let i = count(10); i > 0; i--) { const u = Math.random(), go = 0.6 + 0.22 * u, r = 0.06 + 0.13 * Math.random(); from(2.2); _v.set(vel.x * go + ox * (5 + 13 * u * k), 5.5 + (3.5 + 6.5 * k) * Math.random(), vel.z * go + oz * (5 + 13 * u * k)); this.alpha.spawn(_p, _v, 0.55 + 0.55 * Math.random(), r, r * 0.45, _c, _c, 0.86, 0.8, 16, i % 4 ? STREAK : DISC); }
    for (let i = count(0.85); i > 0; i--) { from(3.4); _v.set(vel.x * 0.3 + ox * 3, 1.4 + 1.6 * Math.random(), vel.z * 0.3 + oz * 3); this.alpha.spawn(_p, _v, 1.7 + 1.1 * Math.random(), 1.7, 7 + 3 * k, _c, _c2, 0.085, 2.4, -0.12, PUFF); }
  }

  /** Rooster tail of fine spray thrown up from a wet road – taller and denser with speed. */
  spray(p: THREE.Vector3, vel: THREE.Vector3, speed: number, alphaScale = 1, col: THREE.Color = C_SPRAY) {
    const want = Math.min(4, 0.7 + speed * 0.018) * this.amount * this.rateScale;
    const n = Math.floor(want) + (Math.random() < (want % 1) ? 1 : 0);
    for (let i = 0; i < n; i++) {
      _v.set((Math.random() - 0.5) * 7, 2.2 + Math.random() * 3.4 + speed * 0.03, (Math.random() - 0.5) * 7).addScaledVector(vel, 0.78); // carried along in the slipstream
      _p.set(p.x + (Math.random() - 0.5) * 3.2, p.y, p.z + (Math.random() - 0.5) * 3.2);
      this.alpha.spawn(_p, _v, 0.55 + Math.random() * 0.5, 0.9, 3.6 + speed * 0.028 + Math.random() * 2.5, col, col, 0.3 * alphaScale, 3.0, 7, 0.8);
    }
    if (!this.fine) return;
    // 2026-12-05: single drops in the mist – small, bright, on ballistic paths (higher and further out than the mist carries)
    const wd = Math.min(3, 0.4 + speed * 0.02) * this.amount * this.rateScale;
    for (let i = Math.floor(wd) + (Math.random() < (wd % 1) ? 1 : 0); i > 0; i--) {
      const dir = 1/Math.max(1, Math.hypot(vel.x, vel.z));
      const fan = (Math.random() > 0.5 ? 1 : -1)*(2.1 + Math.random()*Math.min(13, speed*0.112));
      _v.set(vel.z*dir*fan, 2.45 + Math.random()*6.1 + speed*0.028, -vel.x*dir*fan).addScaledVector(vel, 0.68);
      _p.set(p.x + (Math.random() - 0.5) * 2.6, p.y + Math.random() * 0.3, p.z + (Math.random() - 0.5) * 2.6);
      this.alpha.spawn(_p, _v, 0.38 + Math.random() * 0.4, 0.13 + Math.random() * 0.12, 0.06, col, col, Math.min(0.85, 0.6 * alphaScale), 1.3, 19);
    }
  }
  /** Methane rain (2026-11-23): a boost sets the rain behind the engine alight – a flame trail several pod lengths long. `back` =
   *  unit vector pointing backwards, `col` = colour of the flame (it burns out towards a dark green). */
  flameTrail(p: THREE.Vector3, back: THREE.Vector3, baseVel: THREE.Vector3, col: THREE.Color, scale = 1) {
    const want = 2.4 * this.amount * this.rateScale * scale;
    for (let i = Math.floor(want) + (Math.random() < (want % 1) ? 1 : 0); i > 0; i--) {
      const sp = 8 + Math.random() * 22;
      _v.copy(baseVel).multiplyScalar(0.6).addScaledVector(back, sp); _v.x += (Math.random() - 0.5) * 5; _v.y += 0.5 + Math.random() * 3.5; _v.z += (Math.random() - 0.5) * 5;
      _p.set(p.x + (Math.random() - 0.5) * 0.7, p.y + (Math.random() - 0.5) * 0.5, p.z + (Math.random() - 0.5) * 0.7);
      this.add.spawn(_p, _v, 0.4 + Math.random() * 0.45, 1.5 + Math.random() * 0.7, 0.3, col, C_FLAME_OUT, 0.6, 1.5, -3, 0.7);
    }
  }
  /** 3D snow (2026-11-23): an engine ploughs through a drift. `(ox, oz)` = unit vector pointing outwards from the pod, `amount` 0 … 1.3
   *  = how much snow stands in the engine's way. Three kinds of particles:
   *  a sheet thrown up and outwards that falls back in an arc (the bow wave) – small bright clumps on ballistic paths – fine powder
   *  that is whirled up and hangs in the air over the trench. */
  plough(p: THREE.Vector3, vel: THREE.Vector3, ox: number, oz: number, amount: number, light = 1) {
    const sp = Math.hypot(vel.x, vel.z), k = amount * this.amount * this.rateScale, cnt = (w: number) => Math.floor(w) + (Math.random() < (w % 1) ? 1 : 0);
    // (the sprites are unlit: `light` = brightness of the scene, 1 by day – at night white snow dust must not glow)
    _c.copy(C_SNOW).multiplyScalar(light); _c2.copy(C_SNOW_LIT).multiplyScalar(light); _c3.copy(C_CLUMP).multiplyScalar(light); _c4.copy(C_POWDER).multiplyScalar(light);
    // (As the dust wakes: the snow is carried along at most of the pod's speed and slowed by strong drag – it stays beside engines and
    //  cockpit for the first 0.3 s, where the chase camera sees it. Thrown at rest it would be behind the camera before it has faded in.)
    for (let i = cnt((2.9 + sp * 0.023) * k); i > 0; i--) { // the sheet
      const out = 10 + Math.random() * 18;
      _v.set(vel.x * 0.86 + ox * out + (Math.random() - 0.5) * 4, 8 + Math.random() * 12 + sp * 0.03, vel.z * 0.86 + oz * out + (Math.random() - 0.5) * 4);
      _p.set(p.x + (Math.random() - 0.5) * 2 + ox * Math.random() * 1.2, p.y + Math.random() * 1.4, p.z + (Math.random() - 0.5) * 2 + oz * Math.random() * 1.2);
      this.alpha.spawn(_p, _v, 0.75 + Math.random() * 0.5, 2.6, 6.5 + Math.random() * 3.5, _c, _c2, 0.85, 2.6, 15, 0.75);
    }
    for (let i = cnt(3 * k); i > 0; i--) { // clumps
      const out = 5 + Math.random() * 18;
      _v.set(vel.x * 0.9 + ox * out + (Math.random() - 0.5) * 6, 6 + Math.random() * 14, vel.z * 0.9 + oz * out + (Math.random() - 0.5) * 6);
      _p.set(p.x + (Math.random() - 0.5) * 1.2, p.y + Math.random() * 0.8, p.z + (Math.random() - 0.5) * 1.2);
      this.alpha.spawn(_p, _v, 0.6 + Math.random() * 0.5, 0.5 + Math.random() * 0.5, 0.3, _c3, _c3, 0.95, 1.6, 24);
    }
    if (this.fine) for (let i = cnt(3.5 * k); i > 0; i--) { // 2026-12-05 – ice crystals: a fine spray of specks high above the bow wave
      const out = 3 + Math.random() * 22;
      _v.set(vel.x * 0.84 + ox * out + (Math.random() - 0.5) * 9, 9 + Math.random() * 16, vel.z * 0.84 + oz * out + (Math.random() - 0.5) * 9);
      _p.set(p.x + (Math.random() - 0.5) * 1.6, p.y + Math.random() * 1.2, p.z + (Math.random() - 0.5) * 1.6);
      this.alpha.spawn(_p, _v, 0.8 + Math.random() * 0.7, 0.08 + Math.random() * 0.1, 0.04, Math.random() < 0.5 ? _c2 : _c3, _c3, 0.9, 1.8, 13);
    }
    for (let i = cnt(0.7 * k); i > 0; i--) { // fine powder
      const out = 1 + Math.random() * 7;
      _v.set(vel.x * 0.6 + ox * out + (Math.random() - 0.5) * 7, 1.5 + Math.random() * 5.5, vel.z * 0.6 + oz * out + (Math.random() - 0.5) * 7);
      _p.set(p.x + (Math.random() - 0.5) * 2.4, p.y + Math.random() * 1.6, p.z + (Math.random() - 0.5) * 2.4);
      this.alpha.spawn(_p, _v, 1.6 + Math.random() * 1.3, 1.6, 6.5 + Math.random() * 4.5, _c4, _c4, 0.22, 3.0, -0.5, PUFF);
    }
  }
  /** Tiny short-lived splash crown where a rain drop hits the road. */
  /** `vel` = speed of what the drop hits (a pod), so that the crown stays on it */
  splash(p: THREE.Vector3, col: THREE.Color = C_SPLASH, vel?: THREE.Vector3) { _v.set(0, 1.3, 0); if (vel) _v.add(vel); this.alpha.spawn(p, _v, 0.13 + Math.random() * 0.09, 0.06, 0.46, col, col, 0.36, 0.5, 6); }

  /** Clean plasma exhaust sparks (no blinding grey smoke behind healthy pods!). */
  exhaust(p: THREE.Vector3, back: THREE.Vector3, baseVel: THREE.Vector3, col: THREE.Color, power: number, boost: number, scale = 1) {
    const want = (0.73 + 0.62*power + boost*2.84) * this.amount * this.rateScale * scale;
    const n = Math.floor(want) + (Math.random() < (want % 1) ? 1 : 0);
    for (let i = 0; i < n; i++) {
      _p.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5);
      const swirl = Math.random()*Math.PI*2, speed = 14 + power*14 + Math.random()*10;
      _v.copy(back).multiplyScalar(speed).add(baseVel).addScaledVector(_p, 6.2);
      _p.copy(p); _p.x += back.z*Math.sin(swirl)*0.197; _p.z -= back.x*Math.sin(swirl)*0.197;
      _p.y += Math.cos(swirl)*0.197;
      const width = 0.036 + Math.random()*0.028 + boost*0.012;
      this.add.spawn(_p, _v, 0.062 + Math.random()*0.048, width, 0.011, col, C_EXH1, 0.83, 1.15, 1.9, STREAK);
    }
    // Stored pressure decays asymptotically. A residual mist must not keep
    // emitting full-size white cores after the pilot closes the valve.
    const core = THREE.MathUtils.smoothstep(boost, 0.045, 1);
    if (core > 0 && this.chance(0.7 * core * scale)) {
      _v.copy(back).multiplyScalar(27 + 13 * core + Math.random() * 9).add(baseVel);
      this.add.spawn(p, _v, 0.049 + 0.042 * core + Math.random() * 0.02, 0.19 + 0.26 * core, 0.073, C_AB0, col, 0.66 * core, 1.2, 0);
    }
  }

  /** Ground-hugging repulsor dust wisp (stays low below eye-line & translucent so leaders never blind followers!). */
  dust(p: THREE.Vector3, vel: THREE.Vector3, col: THREE.Color, n = 1, alphaScale = 1) {
    const isImpact = n >= 6;
    for (let i = 0; i < n; i++) {
      if (!isImpact && !this.chance(0.32 * alphaScale)) continue;
      const spread = isImpact ? 10 : 7;
      const lift = isImpact ? Math.random() * 3.5 : 0.15 + Math.random() * 0.7; // stays hugging the road surface!
      _v.set((Math.random() - 0.5) * spread, lift, (Math.random() - 0.5) * spread).addScaledVector(vel, 0.2);
      _p.set(p.x + (Math.random() - 0.5) * 2.6, p.y, p.z + (Math.random() - 0.5) * 2.6);
      const s1 = isImpact ? 5.5 + Math.random() * 3.5 : 2.1 + Math.random() * 1.1;
      const op = (isImpact ? 0.18 : 0.075) * alphaScale;
      this.alpha.spawn(_p, _v, 0.65 + Math.random() * 0.45, 0.7, s1, col, col, op, 1.6, 0.2, PUFF);
    }
  }

  sparks(p: THREE.Vector3, normal: THREE.Vector3, vel: THREE.Vector3, n = 16) {
    n = Math.min(48, Math.ceil(n * this.amount));
    for (let i = 0; i < n; i++) {
      _p.set((Math.random() - 0.5) * 18, Math.random() * 14, (Math.random() - 0.5) * 18);
      _v.copy(normal).multiplyScalar(8 + Math.random() * 18).addScaledVector(vel, 0.6).add(_p);
      this.add.spawn(p, _v, 0.19 + Math.random()*0.34, 0.052 + Math.random()*0.069, 0.014, C_SPARK0, C_SPARK1, 0.94, 1.06, 25, STREAK);
    }
  }

  /** Velocity inheritance connects the smoke to the moving outlet. Older
   * billows slow in the slipstream, expand and rise as their density falls. */
  engineTrail(p: THREE.Vector3, aft: THREE.Vector3, vel: THREE.Vector3, source: EngineSmoke, count: number,
    dt: number, throttle: number, player: boolean, backlight = 0) {
    if (!count) return;
    const level = source.level, opacity = (player ? 0.742 : 0.53) * level;
    const velocity = vel.length(), travel = Math.min(1, velocity / 115);
    const size = 0.59 + level * (1.24 + travel * 0.83);
    const speed = 3.2 + 3.4 * throttle + level * 1.32;
    const interval = source.spacing(Math.max(speed, velocity));
    const pitch = Math.round(interval * SPACING_STEPS) * 4;
    const eddyPitch = Math.round(interval * SPACING_STEPS * 0.48) * 4;
    // Strong directional light is not the same as a bright background: the
    // sun is still visible in Oovo's open tubes. Use the local light state.
    _c.copy(C_SMK_LT).lerp(C_SMK_DK, level).multiplyScalar((1 - 0.85 * level) ** 2);
    _c.lerp(C_OIL_COOL, backlight * 0.91);
    _c2.copy(_c).lerp(C_SMK_LT, 0.14 + backlight * 0.33);
    for (let i = count - 1; i >= 0; i--) {
      const age = source.age(i), born = this.alpha.time + dt - age;
      const s = Math.random() - 0.5, side = s < 0 ? -1 : 1;
      // The pool advances after spawning. Backtrack the nozzle and stamp its
      // actual release time so fast pods don't leave clumps at frame borders.
      _p.copy(p).addScaledVector(aft, 0.18).addScaledVector(vel, -age);
      _v.copy(vel).multiplyScalar(0.954).addScaledVector(aft, speed);
      _v.x += s * 1.45; _v.y += 2.05 + Math.sin(born * 11.7) * 0.56 + Math.random() * 1.03;
      _v.z += (Math.random()-0.5) * 1.51;
      this.alpha.spawn(_p, _v, 0.77 + 1.18*level + Math.random()*0.39, size, 3.15 + level*3.58,
        _c, _c2, opacity * (0.94 + s*0.21), 0.93, -1.32, pitch + whirlStyle(side, true, 0.12+level*0.09), born);
      if (this.fine && Math.random()<0.38*level) {
        _v.multiplyScalar(0.86); _v.y += 0.78;
        this.alpha.spawn(_p, _v, 1.8+1.06*level, size*1.07, 5.1+level*1.6, _c, _c2, opacity*0.43, 0.89, -0.66,
          eddyPitch + whirlStyle(side, true, 0.19+level*0.32), born);
      }
    }
  }

  /** Intermittent smoke at an impact or terrain vent. */
  smoke(p: THREE.Vector3, vel: THREE.Vector3, dark: number, alphaScale = 1) {
    if (!this.chance(0.24 * alphaScale)) return;
    _v.set((Math.random() - 0.5) * 1.8, 2.2 + Math.random() * 1.6, (Math.random() - 0.5) * 1.8).addScaledVector(vel, 0.28);
    _c.copy(C_SMK_DK).lerp(C_SMK_LT, 1 - dark);
    this.alpha.spawn(p, _v, 0.9 + Math.random() * 0.5, 0.65, 2.8, _c, _c, 0.16 * alphaScale, 1.2, -1.5, PUFF);
    // 2026-12-05: every second puff leaves a larger, slower billow behind that rolls on for two seconds and greys as it thins –
    // the trail of a damaged engine is a ribbon in the air, not a string of beads
    if (this.fine && Math.random() < 0.5) {
      _v.multiplyScalar(0.55); _c2.copy(_c).lerp(C_SMK_LT, 0.6);
      _p.copy(p).addScaledVector(vel, -Math.random() * this.rateScale / 60);
      const swirl = whirlStyle(Math.random() < 0.5 ? -1 : 1, true, 0.3 + dark * 0.32);
      this.alpha.spawn(_p, _v, 1.7 + Math.random() * 0.9, 1.0, 4.4 + Math.random() * 1.8, _c, _c2, 0.13 * alphaScale, 0.8, -1.0, swirl);
    }
  }

  /** A pod was rammed (2026-11-25): a short burst of fire where it was hit and dark smoke that rises over the pod and stays with it
   *  for a moment. `k` 0 … 1 = how hard. (Smoke alone, between two dark pods, does not show: the fire is what the eye catches.) */
  ramPuff(p: THREE.Vector3, vel: THREE.Vector3, k: number) {
    const m = Math.min(1, this.amount + 0.4), nf = Math.max(2, Math.ceil((3 + 5 * k) * m)), ns = Math.max(3, Math.ceil((6 + 8 * k) * m));
    for (let i = 0; i < nf; i++) {
      _v.set((Math.random() - 0.5) * 8, 2 + Math.random() * 5, (Math.random() - 0.5) * 8).addScaledVector(vel, 0.92);
      _p.set(p.x + (Math.random() - 0.5) * 1.2, p.y + 0.3 + Math.random() * 0.9, p.z + (Math.random() - 0.5) * 1.2);
      this.add.spawn(_p, _v, 0.16 + Math.random() * 0.16, 1.3 + k, 2.8 + k * 1.2, C_FIRE0, C_FIRE1, 0.75, 1.2, -2, 0.8);
    }
    for (let i = 0; i < ns; i++) {
      _v.set((Math.random() - 0.5) * 6, 3 + Math.random() * 5, (Math.random() - 0.5) * 6).addScaledVector(vel, 0.86);
      _p.set(p.x + (Math.random() - 0.5) * 1.6, p.y + 0.6 + Math.random() * 1.2, p.z + (Math.random() - 0.5) * 1.6);
      this.alpha.spawn(_p, _v, 0.7 + Math.random() * 0.5, 2, 5.5 + k * 2, C_SMK_DK, C_SMK_LT, 0.5 + 0.2 * k, 0.9, -2, PUFF);
    }
  }

  fire(p: THREE.Vector3, vel: THREE.Vector3, alphaScale = 1) {
    if (!this.chance(0.45 * alphaScale)) return;
    _v.set((Math.random() - 0.5) * 2.5, 1.8 + Math.random() * 2.5, (Math.random() - 0.5) * 2.5).addScaledVector(vel, 0.45);
    this.add.spawn(p, _v, 0.26 + Math.random() * 0.2, 1.3, 0.35, C_FIRE0, C_FIRE1, 0.62 * alphaScale, 1.2, -2.5, 0.8);
  }

  shimmer(p: THREE.Vector3, n: THREE.Vector3, col: THREE.Color) {
    const k = Math.min(16, Math.ceil(9 * this.amount));
    for (let i = 0; i < k; i++) {
      _v.set((Math.random() - 0.5) * 7, (Math.random() - 0.2) * 6, (Math.random() - 0.5) * 7).addScaledVector(n, 2.5);
      _p.set(p.x + (Math.random() - 0.5) * 2.2, p.y + (Math.random() - 0.3) * 2.2, p.z + (Math.random() - 0.5) * 2.2);
      this.add.spawn(_p, _v, 0.25 + Math.random() * 0.22, 0.7, 0.1, col, col, 0.72, 2.5, 0);
    }
  }

  /** a fountain in a lava lake (2026-12-26): clots thrown up by the gas under the crust, they fall back and go dark on the way */
  private fountain(p: THREE.Vector3, k: number) {
    for (let n = 3.4 * this.amount * this.rateScale * (0.35 + 0.65 * k); n > 0; n--) {
      if (n < 1 && Math.random() > n) break;
      const up = (6 + 9.5 * Math.random() ** 0.6) * (0.45 + 0.55 * k), a = Math.random() * 6.283, out = 0.4 + 2.5 * Math.random() ** 2, big = Math.random() < 0.3;
      _p.set(p.x + Math.cos(a) * 0.7, p.y, p.z + Math.sin(a) * 0.7); _v.set(Math.cos(a) * out, up, Math.sin(a) * out);
      this.add.spawn(_p, _v, up / 4.9 + 0.12, big ? 0.62 : 0.3, big ? 0.34 : 0.13, C_MELT0, C_MELT1, 0.95, 0.06, 9.8, big ? DISC : STREAK);
    }
  }
  /** a tongue of burning methane over its lake: blue at the foot, green above, gone within a second */
  private flare(p: THREE.Vector3, k: number) {
    for (let n = 2.6 * this.amount * this.rateScale * k; n > 0; n--) {
      if (n < 1 && Math.random() > n) break;
      const low = Math.random() < 0.4; _p.set(p.x + (Math.random() - 0.5) * 1.3, p.y + 0.2, p.z + (Math.random() - 0.5) * 1.3); _v.set((Math.random() - 0.5) * 1.4, (low ? 4 : 9) + 4 * Math.random(), (Math.random() - 0.5) * 1.4);
      this.add.spawn(_p, _v, low ? 0.32 : 0.6, 1.5, low ? 0.5 : 0.25, low ? C_GAS0 : C_GAS1, C_GAS2, 0.34, 0.9, -2.2, PUFF);
    }
  }

  vent(p: THREE.Vector3, type: string) {
    if (type === 'lava' || type === 'flare') { const k = ventForce({ x: p.x, z: p.z, type }, this.add.time); if (k > 0.02) { if (type === 'lava') this.fountain(p, k); else this.flare(p, k); } return; }
    if (type === 'spray') { // drops and fine mist at the foot of a fall
      if (!this.chance(0.7)) return; const a = Math.random() * 6.283, out = 1.2 + 3.4 * Math.random(), fine = Math.random() < 0.35;
      _p.set(p.x + Math.cos(a) * 1.4, p.y, p.z + Math.sin(a) * 1.4); _v.set(Math.cos(a) * out, fine ? 2.2 + Math.random() * 2 : 2.4 + Math.random() * 4.6, Math.sin(a) * out);
      this.alpha.spawn(_p, _v, fine ? 2.4 : 0.95, fine ? 0.9 : 0.09, fine ? 4.2 : 0.16, C_VSTM0, C_VSTM1, fine ? 0.09 : 0.55, fine ? 0.9 : 0.25, fine ? 0.6 : 9.8, fine ? PUFF : DISC); return;
    }
    if (!this.chance(type === 'sparkle' ? 0.15 : 0.16)) return;
    _p.set(p.x + (Math.random() - 0.5) * 3, p.y, p.z + (Math.random() - 0.5) * 3);
    if (type === 'smoke') { _v.set((Math.random() - 0.5) * 2, 6 + Math.random() * 4, (Math.random() - 0.5) * 2); this.alpha.spawn(_p, _v, 4.0 + Math.random() * 2.0, 4.5, 20, C_VSMK0, C_VSMK1, 0.28, 0.3, -0.5, PUFF); }
    else if (type === 'steam') { _v.set((Math.random() - 0.5) * 1.5, 3 + Math.random() * 3, (Math.random() - 0.5) * 1.5); this.alpha.spawn(_p, _v, 3.2 + Math.random() * 1.6, 2.5, 13, C_VSTM0, C_VSTM1, 0.16, 0.4, -0.3, PUFF); }
    else if (type === 'embers') { _v.set((Math.random() - 0.5) * 4, 8 + Math.random() * 10, (Math.random() - 0.5) * 4); this.add.spawn(_p, _v, 1.6 + Math.random() * 1.5, 0.48, 0.18, C_VEMB0, C_VEMB1, 0.85, 0.5, 4); }
    else { _v.set((Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3); _p.set(p.x + (Math.random() - 0.5) * 6, p.y + (Math.random() - 0.5) * 6, p.z + (Math.random() - 0.5) * 6); this.add.spawn(_p, _v, 1.3, 0.42, 0.1, C_VSPK0, C_VSPK1, 0.8, 1, 0); }
  }

  explosion(p: THREE.Vector3) {
    const n = Math.min(120, Math.ceil(95 * this.amount));
    for (let i = 0; i < n; i++) {
      _v.set(Math.random() - 0.5, Math.random() - 0.3, Math.random() - 0.5).normalize().multiplyScalar(10 + Math.random() * 28);
      this.add.spawn(p, _v, 0.42 + Math.random() * 0.6, 2.2 + Math.random() * 2.2, 0.8, C_EXP0, C_EXP1, 0.9, 2.5, 3, 0.85);
    }
    for (let i = 0; i < n >> 1; i++) {
      _v.set(Math.random() - 0.5, Math.random(), Math.random() - 0.5).normalize().multiplyScalar(5 + Math.random() * 11);
      this.alpha.spawn(p, _v, 1.3 + Math.random() * 1.1, 2.6, 9, C_EXPS0, C_EXPS1, 0.38, 1.5, -1, PUFF);
    }
    if (this.fine) { // 2026-12-05: a column of smoke that stands over the wreck for four seconds, and burning scraps on long arcs
      for (let i = Math.ceil(10 * Math.min(1.5, this.amount)); i > 0; i--) {
        _v.set((Math.random() - 0.5) * 5, 1.5 + Math.random() * 4.5, (Math.random() - 0.5) * 5);
        _p.set(p.x + (Math.random() - 0.5) * 3, p.y + Math.random() * 2, p.z + (Math.random() - 0.5) * 3);
        this.alpha.spawn(_p, _v, 2.6 + Math.random() * 1.8, 3, 9 + Math.random() * 4, C_EXPS0, C_EXPS1, 0.5, 0.7, -0.8, PUFF);
      }
      for (let i = Math.ceil(14 * Math.min(1.5, this.amount)); i > 0; i--) {
        _v.set(Math.random() - 0.5, Math.random() * 0.9 + 0.1, Math.random() - 0.5).normalize().multiplyScalar(16 + Math.random() * 30);
        this.add.spawn(p, _v, 0.9 + Math.random() * 0.9, 0.5, 0.16, C_EXP0, C_EXP1, 0.95, 0.5, 26, STREAK);
      }
    }
    this.sparks(p, UP_V, ZERO_V, 36);
  }

  /** `wind` (0..1) slants rain/snow/dust and speeds them up, `dense` scales the count (storms, gusts). */
  /** `tint`: colour of the drops instead of the type's own (methane rain) */
  initAmbient(type: string, wind = 0, dense = 1, tint?: string) {
    const ash = type === 'ash', snow = type === 'snow' || ash, n = ambientCount(snow ? 'snow' : type, this.amount, dense); // Session 16: far denser weather
    const colors: Record<string, string> = { dust: '#e8c8a0', snow: '#ffffff', embers: '#ff7020', spores: '#d8ff9a', rain: '#cfdcee', sparkle: '#e0b0ff', ash: '#a09a93' };
    const vel: Record<string, [number, number, number]> = { dust: [8 + wind * 26, 0.5, 3 + wind * 10], snow: [2 + wind * 18, -4 - wind * 2, 1 + wind * 8], embers: [1 + wind * 6, 3, 0.5], spores: [0.5 + wind * 3, 0.4, 0.3], rain: [1 + wind * 16, -40, 0.5 + wind * 7], sparkle: [0.3, 0.6, 0.2], ash: [1.6 + wind * 13, -2.1 - wind * 1.5, 0.9 + wind * 6] };
    const add = type === 'embers' || type === 'sparkle' || type === 'spores';
    const v = vel[type] ?? [2, -2, 1];
    // Rain needs density near the camera (thin streaks vanish beyond ~40 m) → smaller wrap volume; wind-driven snow likewise
    const id = instanceIndex; const span = float(type === 'rain' ? 64.0 : ash || (type === 'snow' && wind > 0.3) ? 96.0 : 150.0);
    const seedPos = vec3(hash(id), hash(id.add(1999)), hash(id.add(4099))).mul(span);
    const ph = hash(id.add(7919)).mul(6.2832);
    const t = this.ambTime, rain = type === 'rain';
    const mass = hash(id.add(2213)), terminal = rain ? mass.mul(0.45).add(0.76) : float(1);
    const sail = rain ? oneMinus(mass.mul(0.42)) : hash(id.add(8031)).mul(0.413).add(0.81);
    const travel = this.windTravel.mul(sail);
    const drift = vec3(travel.x.add(sin(t.add(ph)).mul(0.46)), t.mul(v[1]).mul(terminal), travel.y.add(cos(t.mul(0.7).add(ph)).mul(0.46)));
    let wrapped: N = fract(seedPos.add(drift).sub(this.ambCam).div(span).add(0.5)).sub(0.5).mul(span).add(this.ambCam);
    // 2026-12-05 – finer snow. Every flake has its own width, its own speed of fall and its own flutter; more than half of them fall
    // in a small box round the camera (fine snow close by), the rest fills the distance. On top of that the air itself swirls: flakes
    // near each other are carried the same way (curtains of snow in a gust), further with more wind.
    let flake: { sz: N; h2: N; tone: N } | null = null;
    if (snow) {
      const h1 = hash(id.add(311)), h2 = hash(id.add(5381)), h3 = hash(id.add(9973));
      // Three independently wrapped volumes keep pin-sized powder near the viewer at racing speed.
      const inner = step(h1, float(0.16));
      const spanS: N = mix(mix(span, float(SNOW_NEAR), step(h1, float(SNOW_NEAR_SHARE))), float(25), inner);
      const seedS: N = vec3(hash(id), hash(id.add(1999)), hash(id.add(4099))).mul(spanS);
      const fall: N = h2.mul(0.5).add(0.75), carry: N = fall.mul(0.3).add(0.7), swayA: N = h3.mul(0.65).add(0.25), swayF: N = h2.add(0.6);
      const driftS: N = vec3(
        travel.x.mul(carry).add(sin(t.mul(swayF).add(ph)).mul(swayA)), t.mul(v[1]).mul(fall),
        travel.y.mul(carry).add(cos(t.mul(swayF.mul(0.8)).add(ph)).mul(swayA)));
      wrapped = fract(seedS.add(driftS).sub(this.ambCam).div(spanS).add(0.5)).sub(0.5).mul(spanS).add(this.ambCam);
      const swirl = this.airPulse.mul(2.26).add(0.63 + 0.92*wind);
      wrapped = wrapped.add(vec3(
        sin(wrapped.z.mul(0.071).add(t.mul(0.9))), sin(wrapped.x.mul(0.053).add(t.mul(0.7))).mul(0.35), cos(wrapped.x.mul(0.067).sub(t.mul(0.8)))).mul(swirl));
      const h4 = hash(id.add(1237));
      flake = { sz: h3.mul(h3).mul(SNOW_SIZE[1] - SNOW_SIZE[0]).add(SNOW_SIZE[0]).mul(oneMinus(inner.mul(0.38))).mul(ash ? ASH_BIG : 1), h2, tone: ash ? h4 : h4.mul(h4) };
    }
    // Swirls move whole pockets of air rather than jittering each particle.
    const eddy = sin(wrapped.z.mul(0.182).sub(t.mul(1.42))).add(cos(wrapped.x.mul(0.216).add(t.mul(0.977))));
    const mixWind = this.airPulse.mul(0.77).add(0.38);
    if (!rain) wrapped = wrapped.add(vec3(eddy, eddy.mul(0.56), sin(wrapped.y.mul(0.331).add(t))).mul(mixWind));
    const gustOpacity = varying(eddy.mul(mixWind).mul(0.117).add(0.833));
    const vx = this.windVelocity.x.mul(sail), vzWind = this.windVelocity.y.mul(sail);
    const vz = positionView.z.negate();
    const baseSz = rain ? 1.2 : type === 'dust' ? 0.24 : type === 'snow' ? 0.27 + wind * 0.13 : 0.2;
    const mat = new THREE.PointsNodeMaterial({
      transparent: true, depthWrite: false, alphaTest: 0.02,
      blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, sizeAttenuation: true,
    });
    mat.positionNode = wrapped;
    // Never expand into giant screen-filling quads when ambient particles cross camera.position!
    mat.sizeNode = tslMin(float(baseSz), tslMax(vz.sub(2.0), float(0.0)).mul(rain ? 0.1 : 0.05)).mul(step(float(2.2), vz));
    const ambientTint = color(new THREE.Color(tint ?? colors[type]).multiplyScalar(add ? 1.3 : 1));
    mat.colorNode = ambientTint;
    if (rain) {
      // Session 13: each drop is motion-blurred along its SCREEN-SPACE velocity relative to the camera (rain velocity − pod velocity):
      // standing → near-vertical wind-slanted lines; fast → long streaks rushing past the edges, short dots straight ahead.
      const vRel = vec3(vx, terminal.mul(v[1]), vzWind).sub(this.ambVel);
      const pV = cameraViewMatrix.mul(vec4(wrapped, 1.0)).xyz, vV = cameraViewMatrix.mul(vec4(vRel, 0.0)).xyz;
      const sdir = pV.xy.mul(vV.z).sub(vV.xy.mul(pV.z));                 // d/dt of the projected position (up to a positive factor)
      const rHat = normalize(pV), vPerp = vV.sub(rHat.mul(dot(vV, rHat)));
      const lenW = clamp(length(vPerp).mul(0.021), 0.35, 3.4);            // streak length in metres (≈ 21 ms exposure)
      const dirV = varying(normalize(sdir.add(vec2(1e-4, 0.0)))), lenV = varying(lenW);
      mat.sizeNode = tslMin(lenW.mul(1.1), tslMax(vz.sub(2.0), float(0.0)).mul(0.14)).mul(step(float(2.2), vz));
      const q = uv().sub(0.5), along = dot(q, dirV), across = dot(q, vec2(dirV.y.negate(), dirV.x));
      const px = tslMax(float(0.011), vz.mul(this.pixelWorld).mul(0.215));
      const width = varying(mass.mul(0.022).add(0.012));
      const wUv = tslMax(width, px).div(lenV.mul(1.1));
      const streak = oneMinus(smoothstep(wUv.mul(0.45), wUv, across.abs())).mul(oneMinus(smoothstep(0.3, 0.46, along.abs())));
      const taper = smoothstep(-0.43, 0.39, along).mul(0.68).add(0.41);
      mat.opacityNode = streak.mul(taper).mul(clamp(width.div(px), 0.27, 1)).mul(gustOpacity).mul(smoothstep(2.5, 7.0, vz)).mul(this.ambFade);
      const base: N = ambientTint.mul(varying(terminal)).mul(this.ambLight.mul(0.55).add(0.45));
      // (next chain: threads of light where the engines, the head lamp, the sun or a flash shine through them)
      mat.colorNode = this.cloud ? base.add(ambientTint.mul(varying(this.cloud.drop(wrapped, normalize(wrapped.sub(this.ambCam)))))) : base;
    } else if (flake) {
      // A flake is never smaller than about two pixels (a point of width w at distance d is w · half the screen height / d pixels
      // wide) – far away it is enlarged to that and fainter instead, so the distance fills with fine specks. Across the view it is
      // a short stroke along its way on the screen (as the rain is drawn).
      const px: N = tslMax(vz.mul(this.pixelWorld), float(0.001)), szS: N = tslMax(flake.sz, px), thin: N = clamp(flake.sz.div(px), 0.34, 1.0);
      const vRel = vec3(vx, flake.h2.mul(0.5).add(0.75).mul(v[1]), vzWind).sub(this.ambVel);
      const pV = cameraViewMatrix.mul(vec4(wrapped, 1.0)).xyz, vV = cameraViewMatrix.mul(vec4(vRel, 0.0)).xyz;
      const sdir = pV.xy.mul(vV.z).sub(vV.xy.mul(pV.z));
      const rHat = normalize(pV), vPerp = vV.sub(rHat.mul(dot(vV, rHat)));
      const lenW: N = clamp(length(vPerp).mul(SNOW_SHUTTER), szS, szS.mul(SNOW_STROKE));
      const dirV = varying(normalize(sdir.add(vec2(1e-4, 0.0)))), rV = varying(szS.div(lenW).mul(0.5)); // (radius of the flake, in uv of the square)
      // it tumbles: now its broad side catches the light, now its edge · a stroke spreads its light over its length
      const lightV = varying(sin(t.mul(flake.h2.mul(5.0).add(3.0)).add(ph)).mul(0.16).add(0.84).mul(thin).mul(sqrt(szS.div(lenW))));
      mat.sizeNode = tslMin(lenW.mul(1.05), tslMax(vz.sub(2.0), float(0.0)).mul(0.14)).mul(step(float(2.2), vz));
      const q = uv().sub(0.5), along = dot(q, dirV), across = dot(q, vec2(dirV.y.negate(), dirV.x));
      const dCap = length(vec2(tslMax(along.abs().sub(float(0.5).sub(rV)), 0.0), across));
      const tumble = varying(cos(t.mul(2.2).add(ph)).mul(0.13).add(0.87));
      const cap = rV.mul(tumble);
      mat.opacityNode = oneMinus(smoothstep(cap.mul(0.32), cap, dCap)).mul(lightV).mul(gustOpacity).mul(smoothstep(2.5, 6.2, vz)).mul(this.ambFade);
      mat.colorNode = mix(color(ash ? ASH_SHADE : SNOW_SHADE), color(ash ? ASH_LIT : tint ? new THREE.Color(tint) : SNOW_LIT), varying(flake.tone)).mul(this.ambLight).mul(this.cloud ? varying(this.cloud.drop(wrapped, normalize(wrapped.sub(this.ambCam))).mul(0.55)).add(1) : float(1));
    } else mat.opacityNode = softDisc().mul(type === 'dust' ? 0.32 : 0.8).mul(gustOpacity).mul(smoothstep(2.5, 7.0, vz)).mul(this.ambFade);
    const sp = new THREE.Sprite(mat); sp.count = n; sp.frustumCulled = false;
    this.ambient = sp; this.ambN = n;
    this.group.add(sp);
  }

  update(dt: number, cam: THREE.Vector3, t: number) {
    this.add.update(dt); this.alpha.update(dt);
    if (dt > 1e-4) { // smoothed camera velocity → rain streak direction/length
      if (this.camSet) { _v.copy(cam).sub(this.prevCam).divideScalar(dt); if (_v.lengthSq() < 300 * 300) this.ambVel.value.lerp(_v, Math.min(1, dt * 8)); }
      this.prevCam.copy(cam); this.camSet = true;
    }
    this.ambCam.value.copy(cam);
    this.ambTime.value = t;
  }
  /** splitscreen (2026-12-12): rain and snow round another camera – where it is and how it moves (the streaks) – before its view is drawn */
  setView(cam: THREE.Vector3, vel: THREE.Vector3) { this.ambCam.value.copy(cam); this.ambVel.value.copy(vel); }
  clear() { this.add.clear(); this.alpha.clear(); }
  dispose() { this.add.dispose(); this.alpha.dispose(); (this.ambient?.material as THREE.Material | undefined)?.dispose(); }
}
export { WHITE };
