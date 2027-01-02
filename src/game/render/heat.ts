// ===== 3D-3-2: the heat haze as a volume around the jet (shader). 3D-3-3b connects it: `render/grade.ts` reads it when `HEAT.mode` is 1 (default 0 = the old block) =====
// Until 3D-3 the haze is drawn in screen space (render/grade.ts, the block `heat`): ten projected segments, no depth test, so a pod or a wall in FRONT of the plume is bent as well.
// This is the same haze as a volume: every slot is a segment in WORLD space (exit, axis, length, radius, weight: `podHaze.ts` `HazeSlot`), and for every pixel the view ray is
// cut against it with the very formula of the CPU twin `hazeAt` (podHaze.ts; the unit test `tools/ci/podsHeat.ts` reads this file against the twin, line by line):
//  1. the view ray of the pixel in the world (from `projectionMatrixInverse` and `matrixWorld` as OWN uniforms: in the full-screen pass the camera nodes mean the camera of the screen quad),
//  2. per slot the nearest point between the ray and the axis segment, the cross profile (a Gauss-like `1 - smoothstep(edgeFrom, edgeTo, q^2)`), the fall towards the end,
//  3. the DEPTH GATE `hazeGate`: the scene depth (`textureLoad`, no sampler: the 16 of WebGPU stay untouched) is turned into a distance along this ray; a surface in front of the haze gets weight 0,
//  4. the pattern lives in plume coordinates (metres along the axis, angle around it) and runs along the axis with `time`: the shimmer stands in the air, not on the screen,
//  5. edge guard: the depth at the DISPLACED point is read once more; if a surface there is nearer than the haze the shift does not count (else the haze drags foreground edges along).
// Control: no slot, strength 0 or weight 0 returns exactly `clamp(uvS)` (the picture of the old path with no haze, acceptance A1: 0 pixels).
// No texture of its own (the scene depth comes from the caller), no normal, no vertex buffer. All numbers of the table come from `HAZE` (podHaze.ts), none is copied here.
// Known limit: in f32 a ray nearly parallel to an axis (|cos| > 0.999995, a view straight along the jet) makes `den` noisy; the result is clamped to the segment, so only the axial taper is
// off, in a tiny solid angle (the CPU twin runs in f64).
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { HAZE, HazeSlots } from '../podHaze';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const {
  Fn, If, abs, atan, clamp, cross, dot, float, ivec2, length, max, min, mix, normalize, perspectiveDepthToViewZ, screenUV, select, sin, smoothstep, texture, textureLoad, textureSize, uniform, vec2, vec3, vec4,
} = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

/** depth values at or above this are "no surface" (the sky), the same threshold as the sun shafts in grade.ts */
const SKY_DEPTH = 0.99995;
/** a distance far beyond any plume, used where the scene has no surface */
const NO_SURFACE = 1e6;
/** size of the shift in screen units at weight 1, as in the old path (grade.ts) */
const SHIFT = 0.0018;

/** The ten slots of a frame in uniforms (three `vec4` each), the camera of the pass, and the claim logic of `HazeSlots`. One instance for the game: `HEAT`. */
export class HeatField {
  readonly set = new HazeSlots();
  /** 0 = the old screen-space haze of grade.ts, 1 = this volume. Read ONCE when the grade pass is built (`Grade.build`), so a change needs a rebuild of the post chain. The game never sets it before 3D-3-5; the harness does (`heat=1`). */
  mode = 0;
  /** exit point (xyz) and length (w) */
  readonly oLen: N[] = Array.from({ length: HAZE.slots }, () => uniform(new THREE.Vector4()));
  /** axis, unit length (xyz) and radius at the exit (w) */
  readonly aRad: N[] = Array.from({ length: HAZE.slots }, () => uniform(new THREE.Vector4(0, 0, -1, 0)));
  /** weight (x); a slot with weight 0 (or no length, no radius) is skipped */
  readonly wPh: N[] = Array.from({ length: HAZE.slots }, () => uniform(new THREE.Vector4()));
  readonly camWorld: N = uniform(new THREE.Matrix4());
  readonly projInv: N = uniform(new THREE.Matrix4());
  readonly camPos: N = uniform(new THREE.Vector3());
  readonly near: N = uniform(0.1);
  readonly far: N = uniform(1000);
  /** `gfx.heatHaze`, smoothed by the caller; 0 = the haze is off */
  readonly strength: N = uniform(0);
  private frame = NaN;
  // 3D-3-3b: the pass that READS the slots (render/grade.ts) binds the camera, the game clock and the strength; the frame is then written once per render of that pass, by the hook on `camPos` (a uniform the shader reads anyway)
  private cam: THREE.PerspectiveCamera | null = null;
  private stampOf: (() => number) | null = null;
  private strengthOf: (() => number) | null = null;

  constructor() {
    this.camPos.onRenderUpdate(() => { this.tick(); }); // returns nothing on purpose: a uniform node takes a returned value as its new value
  }

  /** the pass tells the field whose camera to take, which game time stamps the frame (the one `PodJets.update` reports with) and how strong the haze is; one field, so the last caller wins (split screen: see report 3D-3) */
  bind(camera: THREE.PerspectiveCamera, stampOf: () => number, strengthOf: () => number): void {
    this.cam = camera; this.stampOf = stampOf; this.strengthOf = strengthOf;
  }

  /** writes the frame for the bound camera (returns the slot count); nothing bound = nothing written, 0 */
  tick(): number {
    if (!this.cam || !this.stampOf || !this.strengthOf) return 0;
    return this.update(this.cam, this.stampOf(), this.strengthOf());
  }

  /**
   * A pod engine reports its plume for the frame `stamp` (game time) at distance `dist` from the camera. Returns false when the slot was refused (ten nearer ones are taken, bad numbers).
   * `a` need not be a unit vector (it is normalised into the slot); a zero or non-finite axis is refused.
   */
  put(stamp: number, dist: number, o: THREE.Vector3, a: THREE.Vector3, len: number, radius: number, w: number): boolean {
    const l = a.length();
    if (!(l > 0) || l === Infinity) return false;
    const s = this.set.claim(stamp, dist);
    if (!s) return false;
    this.frame = stamp;
    s.ox = o.x; s.oy = o.y; s.oz = o.z; s.ax = a.x / l; s.ay = a.y / l; s.az = a.z / l; s.len = len; s.radius = radius; s.w = w;
    return true;
  }

  /** how many slots are taken in the frame `stamp` (a frame nobody reported in has none, whatever the last frame left) */
  count(stamp: number): number { return stamp === this.frame ? this.set.n : 0; }

  /** writes the frame into the uniforms: the slots taken in `stamp`, zero weight for the rest, the camera of the pass and the strength */
  update(camera: THREE.PerspectiveCamera, stamp: number, strength: number): number {
    const n = this.count(stamp);
    for (let i = 0; i < HAZE.slots; i++) {
      const s = this.set.slots[i];
      if (i < n) {
        this.oLen[i].value.set(s.ox, s.oy, s.oz, s.len);
        this.aRad[i].value.set(s.ax, s.ay, s.az, s.radius);
        this.wPh[i].value.set(s.w, 0, 0, 0);
      } else {
        this.oLen[i].value.set(0, 0, 0, 0);
        this.aRad[i].value.set(0, 0, -1, 0);
        this.wPh[i].value.set(0, 0, 0, 0);
      }
    }
    this.camWorld.value.copy(camera.matrixWorld);
    this.projInv.value.copy(camera.projectionMatrixInverse);
    this.camPos.value.setFromMatrixPosition(camera.matrixWorld);
    this.near.value = camera.near;
    this.far.value = camera.far;
    this.strength.value = Number.isFinite(strength) && strength > 0 ? strength : 0;
    return n;
  }
}

/** the one field of the game */
export const HEAT = new HeatField();

/**
 * The shifted sampling point of the scene colour for one pixel. `uvv` = the pixel (screen uv, origin top left as `screenUV`), `uvS` = the point the earlier stages (lens, rain)
 * already chose, `depthTex` = the scene depth (read with `textureLoad`), `time` = seconds, `aspect` = width / height. Returns `uvS` itself (clamped) where there is no haze.
 */
export function heatRefract(uvv: N, uvS: N, depthTex: N, time: N, aspect: N, field: HeatField = HEAT): N {
  const H = field;
  return Fn(() => {
    // ---- the view ray of this pixel in the world
    const ndc = vec2(uvv.x.mul(2).sub(1), float(1).sub(uvv.y.mul(2)));
    const pv = H.projInv.mul(vec4(ndc, 1, 1));
    const dView = normalize(pv.xyz.div(pv.w)).toVar();
    const dW = normalize(H.camWorld.mul(vec4(dView, 0)).xyz).toVar();
    const c = H.camPos;
    // ---- the scene depth of this pixel as a distance along the ray (no surface: far away, and the gate is 1)
    const dSz = vec2(textureSize(textureLoad(depthTex)));
    const maxPx = ivec2(dSz.sub(vec2(1.0)));
    const depthAt = (p: N) => float(textureLoad(depthTex, clamp(ivec2(p.mul(dSz)), ivec2(0), maxPx)));
    const d0 = depthAt(uvv).toVar();
    const sky = d0.greaterThanEqual(SKY_DEPTH);
    const sceneT = select(sky, float(NO_SURFACE), perspectiveDepthToViewZ(d0, H.near, H.far).div(dView.z)).toVar();

    const sum = float(0).toVar(), pat = vec2(0).toVar(), bestV = float(0).toVar(), bestT = float(0).toVar(), bestG = float(0).toVar();
    H.oLen.forEach((ol: N, i: number) => {
      const ar = H.aRad[i], wp = H.wPh[i];
      // a slot without weight, length or radius contributes exactly zero (and is not computed)
      If(ol.w.greaterThan(0).and(ar.w.greaterThan(0)).and(wp.x.greaterThan(0)), () => {
        const o = ol.xyz, len = ol.w, a = ar.xyz, rad = ar.w, w = wp.x;
        // nearest point between the view ray and the axis segment: clamp the segment, clamp the ray from 0, clamp the segment again
        const wv = c.sub(o);
        const b = dot(dW, a), dd = dot(dW, wv), e = dot(a, wv);
        const den = float(1).sub(b.mul(b));
        const z0 = select(den.greaterThan(1e-9), e.sub(b.mul(dd)).div(max(den, 1e-9)), e);
        const z1 = clamp(z0, 0, len);
        const t = max(b.mul(z1).sub(dd), 0);
        const z = clamp(e.add(b.mul(t)), 0, len);
        const rv = c.add(dW.mul(t)).sub(o.add(a.mul(z)));
        const u = z.div(len);
        // cross profile, fall towards the end, depth gate
        const q = length(rv).mul(float(1).sub(u.mul(HAZE.widen))).div(rad);
        const profile = float(1).sub(smoothstep(HAZE.edgeFrom, HAZE.edgeTo, q.mul(q)));
        const g = rad.mul(HAZE.gate);
        const gate = select(sky, float(1), float(1).sub(smoothstep(sceneT.sub(g), sceneT.add(g), t)));
        const v = w.mul(profile).mul(float(1).sub(u.mul(HAZE.fadeEnd))).mul(gate);
        If(v.greaterThan(0), () => {
          // the pattern in plume coordinates: metres along the axis z and the angle phi around it, running along the axis with the time
          const up = select(abs(a.y).lessThan(0.99), vec3(0, 1, 0), vec3(1, 0, 0));
          const p1 = normalize(cross(a, up));
          const p2 = cross(a, p1);
          const phi = atan(dot(rv, p2), dot(rv, p1).add(0.00001));
          const curl = sin(z.mul(3.1).add(phi.mul(2)).sub(time.mul(13)));
          const rise = z.mul(17).sub(time.mul(19)).add(curl.mul(2.6));
          const wob = vec2(sin(rise).add(sin(rise.mul(0.41).add(phi.mul(3))).mul(0.56)), sin(z.mul(7.3).add(phi.mul(2)).sub(time.mul(12)).add(curl)).mul(0.83));
          const roll = sin(z.mul(5.1).sub(phi.mul(2)).add(time.mul(10)).add(curl.mul(1.62)));
          sum.addAssign(v);
          pat.addAssign(wob.add(vec2(roll, roll.mul(0.32)).mul(0.51)).mul(v));
          If(v.greaterThan(bestV), () => { bestV.assign(v); bestT.assign(t); bestG.assign(g); });
        });
      });
    });

    // ---- the shift: the sum of all slots, clamped as in the twin (`hazeSum`), times the strength; the direction is the weighted pattern
    const amt = min(sum, HAZE.maxSum).mul(H.strength);
    const base = clamp(vec2(uvS), vec2(0.001), vec2(0.999));
    const out = vec2(base).toVar();
    If(amt.greaterThan(0), () => {
      const dir = pat.div(max(sum, 1e-6));
      const uvD = clamp(vec2(uvS).add(dir.div(vec2(aspect, 1.0)).mul(amt).mul(SHIFT)), vec2(0.001), vec2(0.999));
      // edge guard: a surface at the displaced point that is nearer than the haze cancels the shift (soft over the gate width)
      const zFume = bestT.mul(dView.z.negate());
      const dD = depthAt(uvD);
      const zD = select(dD.greaterThanEqual(SKY_DEPTH), float(NO_SURFACE), perspectiveDepthToViewZ(dD, H.near, H.far).negate());
      const keep = smoothstep(zFume.sub(bestG), zFume.add(bestG), zD);
      out.assign(mix(base, uvD, keep));
    });
    return out;
  })();
}

/**
 * A material for the count of `tools/ci/shaderlimits.ts` (through `podMaterialList`): it draws the scene colour at the point `heatRefract` chooses, with stand-in textures
 * (a 4 x 4 colour map and a 4 x 4 depth texture). The real pass binds the same two reads (colour, depth), so what this counts is what the game will bind.
 */
export function heatTestMaterial(): THREE.Material {
  const depth = new THREE.DepthTexture(4, 4);
  const colour = new THREE.DataTexture(new Uint8Array(4 * 4 * 4).fill(128), 4, 4);
  colour.needsUpdate = true;
  const m = new THREE.MeshBasicNodeMaterial();
  const uv = heatRefract(screenUV, screenUV, depth, uniform(0), uniform(1.6));
  m.colorNode = vec4(texture(colour, uv).level(0).rgb, 1);
  return m;
}
