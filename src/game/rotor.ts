import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PartBuilder } from './podKit';
import type { EngineGeo, EngineSpec } from './podParts';
import { bankLoad, thrustShift } from './driveLoad';

export const SPINNER_LOOKS = ['Werk', 'Spirale', 'Warnring', 'Komet', 'Turbine', 'Eiskern'] as const;

/** Planar UVs only on the cap. All blades sample the unpainted corner. */
export function spinnerUVs(g: THREE.BufferGeometry) {
  const p = g.attributes.position, uv = g.attributes.uv, c = g.attributes.color;
  const split = g.userData.capStart;
  let radius = 0.001;
  for (let i=split; i<p.count; i++) radius = Math.max(radius, Math.hypot(p.getX(i),p.getY(i)));
  for (let i=0; i<p.count; i++) {
    if (i < split) uv.setXY(i,0.01,0.01);
    else {
      uv.setXY(i,0.5+p.getX(i)*0.481/radius,0.5+p.getY(i)*0.481/radius);
      c.setXYZ(i,1,1,1);
    }
  }
  return g;
}

// The menu swatches and the rotating cap use the same engraved pattern.
export function spinnerPixels(id: number, n: number) {
  const bytes = new Uint8Array(n*n*4);
  for (let j=0; j<n; j++) for (let i=0; i<n; i++) {
    const x=(2*i+1)/n-1, y=(2*j+1)/n-1, r=Math.hypot(x,y), a=Math.atan2(y,x);
    const phase = Math.cos(a-6.7*r);
    let rgb = 0x202933;
    if (r>1.02) rgb=0xffffff;
    else if (id===1) rgb=phase>0.34 ? 0xfff3d4 : 0xc73312;
    else if (id===2) rgb=r<0.32 || (r>0.51 && r<0.83 && Math.sin(7*a+4*r)>0) ? 0xffbc23 : 0x1b1d20;
    else if (id===3) rgb=phase>0.92-r*0.68 ? 0xff642f : r<0.31 ? 0xb6c5cf : 0x22374b;
    else if (id===4) rgb=Math.cos(4*a+6*r)>0.24 ? 0xeeeada : 0x2b3d4c;
    else rgb=r<0.31 || Math.cos(3*a-4*r)>0.71 ? 0x84e8ff : 0x095b96;
    if (r<0.13) rgb=0xd9e0e4;
    const offset=4*(j*n+i), brushed=r<1 ? 0.949+0.05*Math.sin(r*393) : 1;
    bytes[offset]=(rgb>>16)*brushed; bytes[offset+1]=((rgb>>8)&255)*brushed; bytes[offset+2]=(rgb&255)*brushed; bytes[offset+3]=255;
  }
  return bytes;
}

export function spinnerMap(id: number) {
  const n = 256;
  const map = new THREE.DataTexture(spinnerPixels(id,n),n,n);
  map.colorSpace=THREE.SRGBColorSpace; map.generateMipmaps=true;
  map.minFilter=THREE.LinearMipmapLinearFilter; map.magFilter=THREE.LinearFilter; map.needsUpdate=true;
  return map;
}

// A periodic fan can appear reversed above half a blade spacing per frame.
export function shaftAdvance(angle: number, spin: number, blades: number) {
  const limit = 0.88*Math.PI / Math.max(3,blades);
  return limit * Math.tanh(angle*spin/limit);
}

/**
 * Fighter-jet convergent nozzle opening (matches `petalMaterial` `userData.open`).
 * Wide flared bell at idle (`+0.82`), visibly contracts across throttle (`-0.22` at full),
 * cinches razor-tight under boost (`-0.72`) and slightly tighter under overdrive/outer steering (`-0.84`).
 */
export function nozzleAperture(throttle: number, boost: number) {
  const t = THREE.MathUtils.clamp(throttle, 0, 1.35);
  const b = THREE.MathUtils.clamp(boost, 0, 1.35);
  const raw = 0.82 - 1.04 * Math.min(1, t) - 0.50 * Math.pow(Math.min(1, b), 0.82)
    - 0.16 * Math.max(0, t - 1) - 0.20 * Math.max(0, b - 1);
  return THREE.MathUtils.clamp(raw, -0.86, 0.86);
}

/** Normalized exit openness `0` (razor-tight pinch) .. `1` (wide-open idle bell) for exhaust plume matching. */
export function nozzleExitRatio(open: number) {
  return THREE.MathUtils.clamp((open + 0.84) / (0.84 + 0.82), 0, 1);
}

/** Normalized nozzle petal thermal glow (0 cold idle .. 1.18 peak boost/overdrive). */
export function nozzleHeat(throttle: number, boost: number, thermal = 0) {
  const t = THREE.MathUtils.clamp(throttle, 0, 1.35);
  const b = THREE.MathUtils.clamp(boost, 0, 1.35);
  const h = THREE.MathUtils.clamp(thermal, 0, 1.25);
  return THREE.MathUtils.clamp(0.06 * t + 0.62 * b + 0.42 * h, 0, 1.18);
}

export function servoTarget(side: number, steering: number, brake: number) {
  const inside = THREE.MathUtils.clamp(-side*steering,0,1);
  return 0.59*inside + (1-0.59*inside)*THREE.MathUtils.clamp(brake,0,1);
}

/**
 * Full aerodynamic flap demand (0 flush .. 1.05 full flare) reacting to idle hover cooling,
 * steering differential drag, braking/airbrake flare and high-pressure boost streamline lock-down.
 */
export function flapTarget(
  side: number,
  steering: number,
  brake: number,
  airbrake: number,
  throttle: number,
  boost: number,
  time = 0
) {
  const inside = THREE.MathUtils.clamp(-side * steering, 0, 1);
  const thr = THREE.MathUtils.clamp(throttle, 0, 1);
  const bst = THREE.MathUtils.clamp(boost, 0, 1);
  const ab = THREE.MathUtils.clamp(airbrake, 0, 1);
  const br = THREE.MathUtils.clamp(brake, 0, 1);
  const demand = Math.max(ab, br * 0.84);
  // Poised GEMINI MK-IV cooling stance at idle/hangar (exposes twin chrome pistons & steel ribs); streamlines smoothly as throttle rises.
  const idleT = 1 - THREE.MathUtils.smoothstep(thr, 0.10, 0.80);
  const breath = idleT * (0.32 + 0.032 * Math.sin(time * 2.0 + (side < 0 ? 0 : 0.95))) * (1 - bst);
  // Boost clamps steering flare down so the nacelle slices cleanly through the airstream.
  const steerGain = 0.62 * (1 - 0.62 * bst);
  const steerTerm = inside * steerGain;
  // Preserve differential bite when braking into a corner (inside flares further than outside).
  const base = Math.max(breath, steerTerm);
  const withBrake = base + (1 - base) * demand + 0.08 * inside * demand;
  // Slight outside-bank aerodynamic tuck while braking straight-into-turn, suppressed under full airbrake.
  const outsideBias = demand > 0.25 && ab < 0.5 ? (1 - 0.14 * THREE.MathUtils.clamp(side * steering, 0, 1)) : 1;
  // Subtle slipstream flutter proportional to opening and speed load.
  const raw = THREE.MathUtils.clamp(withBrake * outsideBias, 0, 1.05);
  const flutter = raw > 0.14 ? (0.011 + 0.015 * thr) * raw * Math.sin(time * (29 + (side < 0 ? 0 : 4.3))) : 0;
  return THREE.MathUtils.clamp(raw + flutter, 0, 1.06);
}

/** most that one half of a bank closes while the nose nods */
export const NOD = 0.55;

/** Player and near rivals drive the same servos, even when a rival changes LOD. */
export class FlapServos {
  private last = 0;
  private left = 0;
  private right = 0;
  private prevBoost = 0;
  private relief = 0;
  private vl = 0;
  private vr = 0;
  private air = 0;
  private level = 0;
  private yaw = 0;
  private vy = 0;
  private toe = 0;
  /** guide vanes of the compressor: -0.8 nearly shut at idle, 0.8 open at full thrust, a little further under boost */ vanes = -0.8;
  private runL = 0;
  private runR = 0;
  /** Against a nodding nose the bank works with one half only (plan step 3C): above 0 the nose drops and the lower flaps close by this share, below 0 it
   *  rises and the upper ones do. It only ever closes, so no flap passes the stop it was measured for. */
  tilt = 0;

  /** `pitch`: attitude of the pod, nose up positive, rad. What counts is the change against the last second, not the slope of the road. */
  step(time: number, steering: number, brake: number, airbrake: number, throttle?: number, boost = 0, pitch = 0) {
    const dt = THREE.MathUtils.clamp(time - this.last, 0, 0.1);
    this.last = time;
    this.level += (pitch - this.level) * (1 - Math.exp(-dt * 1.4));
    this.tilt += (THREE.MathUtils.clamp((this.level - pitch) * 7, -NOD, NOD) - this.tilt) * (1 - Math.exp(-dt * 10));
    const demand = Math.max(airbrake, brake * 0.82);
    // Rudders and steering flaps hang on lighter cylinders than the brake: they run past the mark a little and come back. The harder the air
    // pushes, the smaller their way. While braking the rudders of a pair spread against each other.
    const way = THREE.MathUtils.clamp(steering, -1, 1) * (1 - 0.36 * this.air), parts = Math.max(1, Math.ceil(dt * 150)), hy = dt / parts;
    for (let i = 0; i < parts; i++) { this.vy += ((way - this.yaw) * 260 - 19 * this.vy) * hy; this.yaw += this.vy * hy; }
    this.toe += (demand * 0.55 - this.toe) * (1 - Math.exp(-dt * 7));
    this.vanes += (1.6 * THREE.MathUtils.clamp(throttle ?? 0, 0, 1) + 0.25 * boost - 0.8 - this.vanes) * (1 - Math.exp(-dt * 6));
    // Keep exact legacy 4-arg response when called without throttle/boost.
    if (throttle === undefined && boost === 0) {
      const f = 1 - Math.exp(-dt * (demand ? 14 : 8));
      this.left += (servoTarget(-1, steering, demand) - this.left) * f;
      this.right += (servoTarget(1, steering, demand) - this.right) * f;
      return dt;
    }
    const bst = THREE.MathUtils.clamp(boost, 0, 1);
    // Accumulate the pressure actually vented. A fixed per-frame threshold
    // missed a normal boost release entirely above 100 fps.
    if (dt > 0) {
      const vented = Math.max(0, this.prevBoost - bst);
      this.relief = Math.min(0.116, this.relief * Math.exp(-dt * 6.5) + vented * 0.207);
    }
    this.prevBoost = bst;
    const thr = throttle ?? 0;
    this.air += (Math.min(1, thr) - this.air) * Math.min(1, dt * 3);
    const tgtL = THREE.MathUtils.clamp(flapTarget(-1, steering, brake, airbrake, thr, bst, time) + this.relief, 0, 1.06);
    const tgtR = THREE.MathUtils.clamp(flapTarget(1, steering, brake, airbrake, thr, bst, time) + this.relief, 0, 1.06);
    // Damped hydraulic cylinders carry velocity through reversals. Smaller
    // substeps keep the end stops stable at low frame rates and in the hangar.
    const count = Math.ceil(dt * 150), h = dt / Math.max(1, count);
    const rate = airbrake > 0.2 ? 34 : demand > 0.05 ? 27 : 22 + 14 * bst;
    for (let i=0; i<count; i++) {
      this.vl += ((tgtL - this.left) * rate*rate - 1.55*rate*this.vl) * h;
      this.vr += ((tgtR - this.right) * rate*rate - 1.55*rate*this.vr) * h;
      this.left = THREE.MathUtils.clamp(this.left + this.vl*h, 0, 1.06);
      this.right = THREE.MathUtils.clamp(this.right + this.vr*h, 0, 1.06);
    }
    // flaps that open one after another (`lag`) hang on a slower stroke of their own, a third of a second from end to end
    const follow = (r: number, open: number) => r + THREE.MathUtils.clamp((open - r) * 18, -4.6, 3.3) * dt;
    this.runL = follow(this.runL, 1.05 * this.left); this.runR = follow(this.runR, 1.05 * this.right);
    return dt;
  }

  /** Rudders of a bank, 1 = all the way towards its own side. */
  steer(side: number) { return -side * this.yaw + this.toe; }
  /** Stroke the late flaps of a bank read their turn from. */
  run(side: number) { return side < 0 ? this.runL : this.runR; }
  /** Stroke of a hinged part by what moves it (`markOf` in forge/cell.ts); the same lines stand in the shader (`flapDrive`, podMaterials.ts). */
  drive(mark: number, side: number, up: number) {
    if (mark === 1) return this.steer(side); const open = this.angle(side);
    if (mark === 2) return Math.max(this.steer(side), open * 0.45); if (mark > 2 && mark < 7) return this.vanes * (1 - 0.3 * (mark - 3)); if (!mark) return open * this.share(up);
    const lag = (mark - 7) * 0.05; return Math.max(0, this.run(side) - 1.05 * lag) / (1 - lag) * this.share(up);
  }

  /** Share of the opening a flap takes; `up` = cosine of its place on the engine: 1 on top, -1 below. The same line stands in the shader (`flapShare`, podMaterials.ts). */
  share(up: number) { return 1 - Math.max(0, -this.tilt * up); }

  /** An open flap flutters a little in the airstream (plan step 3C); flush it is still. One value per bank: flap, ribs and rams move as one. */
  angle(side: number) { return 1.05 * (side < 0 ? this.left : this.right) * (1 + 0.017 * this.air * Math.sin(this.last * 43 + side * 1.3) * Math.sin(this.last * 17)); }
}

/** The hub is modelled in engine space; the blades live at z=0 in fan space.
 * Bake the spinner and its asymmetric timing stripe into the moving draw, not
 * the cowl. Both states of a broken propeller share that same spinner. */
export function fitSpinner(eg: EngineGeo, spec: EngineSpec) {
  const cap = new PartBuilder().add('steel', eg.spinner).build().get('steel')!;
  cap.translate(0, 0, -eg.fanZ); cap.computeBoundingBox();
  const { min, max } = cap.boundingBox!;
  const metal = new THREE.Color(eg.fanMat === 'copper' ? '#bd7645' : eg.fanMat === 'chrome' ? '#b9bfc5' : eg.fanMat === 'steel' ? '#7d8892' : '#48515e');
  const enamel = new THREE.Color(spec.style === 'compressor' ? '#fc5215' : '#eab149');
  const bright = new THREE.Color('#edeedc'), hub = new THREE.Color('#abb6bc'), ink = new THREE.Color('#171c24');
  const merge = (blades: THREE.BufferGeometry) => {
    const g = mergeGeometries([blades, cap], false)!;
    const p = g.attributes.position, start = blades.attributes.position.count;
    const colors = new Float32Array(3 * p.count);
    // Bake dirt at the blade roots, abraded tips and the intake shadow into
    // the turning draw. Use actual radii, including nonstandard open fans.
    let inner = Infinity, outer = 0;
    for (let i = 0; i < start; i++) {
      const r2 = p.getX(i) ** 2 + p.getY(i) ** 2;
      inner = Math.min(inner, r2); outer = Math.max(outer, r2);
    }
    const depth = Math.max(0, eg.hard.mouth.z - eg.fanZ) / Math.max(eg.hard.mouth.ri, 0.1);
    const shade = 1 / (1 + Math.min(1.1, depth) * 0.73);
    for (let i = 0; i < p.count; i++) {
      if (i < start) {
        const r2 = p.getX(i) ** 2 + p.getY(i) ** 2;
        const reach = (r2 - inner) / Math.max(outer - inner, 0.0001);
        const facing = Math.abs(g.attributes.normal.getZ(i));
        const value = shade * (0.35 + 0.74 * reach + 0.18 * facing);
        colors[i*3] = metal.r * value * (0.86 + reach * 0.14);
        colors[i*3+1] = metal.g * value;
        colors[i*3+2] = metal.b * value * (1.22 - reach * 0.17);
        continue;
      }
      const t = (p.getZ(i) - min.z) / Math.max(0.001, max.z - min.z);
      const a = Math.atan2(p.getY(i), p.getX(i)) - t*2.93;
      const col = Math.cos(a) > 0.75 ? bright : Math.cos(a) > 0.35 ? ink : t > 0.36 && t < 0.92 ? enamel : hub;
      const shadow = (0.43 + 0.57 * THREE.MathUtils.smoothstep(t, 0, 0.41));
      colors[i*3] = col.r * shadow; colors[i*3+1] = col.g * shadow; colors[i*3+2] = col.b * shadow;
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    g.userData.capStart = start; if (blades.userData.wheels) g.userData.wheels = blades.userData.wheels; /* (podVeil.ts) */ g.computeBoundingSphere(); blades.dispose();
    return g;
  };
  eg.fan = merge(eg.fan);
  if (eg.fanLost) eg.fanLost = merge(eg.fanLost);
  cap.dispose();
}

export interface SteerPose {
  liftL: number; liftR: number; shift: number;
  rollL: number; rollR: number;
  yawL: number; yawR: number;
  pitchL: number; pitchR: number;
  dzL: number; dzR: number;
  gimbalX: number; gimbalY: number;
  ckYaw: number; ckRollAdd: number;
  cableSag: number; cableWhip: number;
  /** cockpit on its own air cushion (podHover.ts) */ ckLift: number; ckPitch: number;
}

/** Small visual motion on top of the physical suspension, never a new floor. */
class HoverRig {
  constructor(private phase: number) {}

  lift(t: number, side: number, height: number, turn: number, throttle: number, boost: number, scale: number) {
    const common = 0.029 * Math.sin(2.41 * t + this.phase);
    const wobble = 0.018 * Math.sin(3.32 * t + 1.42 * side + this.phase) + 0.009 * Math.cos(6.71 * t - side);
    const ride = (common + wobble) * (1 - 0.48 * throttle - 0.30 * boost);
    const outside = side * turn;
    const lift = (ride + Math.max(0.12 * outside, 0.034 * outside)) * scale;
    return THREE.MathUtils.clamp(lift, Math.min(0, -1.1 - height), Math.max(0, 1.95 - height));
  }
}

/**
 * Pure visual-only steering articulation (never alters physics or controls).
 * Coordinate convention: +Z forward, +Y up, -X screen-right (inside of steer > 0), +X screen-left.
 */
export class SteerRig {
  private readonly hover: HoverRig;
  constructor(phase = 0) { this.hover = new HoverRig(phase); }
  private last = -1;
  private steerS = 0;
  private steerV = 0;
  private prevYL = 0;
  private prevYR = 0;
  readonly pose: SteerPose = {
    liftL: 0, liftR: 0, shift: 0,
    rollL: 0, rollR: 0, yawL: 0, yawR: 0, pitchL: 0, pitchR: 0,
    dzL: 0, dzR: 0, gimbalX: 0, gimbalY: 0, ckYaw: 0, ckRollAdd: 0,
    cableSag: 0.14, cableWhip: 0, ckLift: 0, ckPitch: 0,
  };

  step(
    time: number,
    steer: number,
    rollCtl: number,
    throttle: number,
    boost: number,
    brake: number,
    airbrake: number,
    yL: number,
    yR: number,
    slideK = 0,
    scale = 1
  ): SteerPose {
    const reset = this.last < 0 || time < this.last;
    const dt = reset ? 0 : THREE.MathUtils.clamp(time - this.last, 0, 0.08);
    this.last = time;
    const st = THREE.MathUtils.clamp(steer, -1, 1);
    const thr = THREE.MathUtils.clamp(throttle, 0, 1);
    const bst = THREE.MathUtils.clamp(boost, 0, 1);
    const br = THREE.MathUtils.clamp(Math.max(airbrake, brake * 0.78), 0, 1);
    const sk = THREE.MathUtils.clamp(slideK, 0, 1);
    if (reset) { this.steerS = st; this.steerV = 0; }
    if (dt > 0) {
      // Integrate in small steps: one 80 ms frame used to make the spring oscillate indefinitely.
      const n = Math.ceil(dt * 120), h = dt / n, w = 16.5;
      for (let i = 0; i < n; i++) {
        this.steerV += ((st - this.steerS) * w * w - 1.48 * w * this.steerV) * h;
        this.steerS += this.steerV * h;
      }
    }
    const hvL = dt > 1e-4 ? THREE.MathUtils.clamp((yL - this.prevYL) / dt, -5, 5) : 0;
    const hvR = dt > 1e-4 ? THREE.MathUtils.clamp((yR - this.prevYR) / dt, -5, 5) : 0;
    this.prevYL = yL; this.prevYR = yR;

    const knife = (1 - THREE.MathUtils.clamp(Math.abs(rollCtl) * 1.15, 0, 1)) * scale;
    const s = this.steerS, rate = THREE.MathUtils.clamp(this.steerV, -6, 6);
    const inL = Math.max(0, s), inR = Math.max(0, -s);
    const p = this.pose;
    p.shift = thrustShift(s, thr, bst, br, rollCtl);
    p.liftL = this.hover.lift(time, -1, yL, s, thr, bst, knife);
    p.liftR = this.hover.lift(time, 1, yR, s, thr, bst, knife);
    // Differential bank into the turn (inside engine leans sharper; +rollZ dips -X / lifts +X).
    p.rollL = THREE.MathUtils.clamp((s * (0.16 + 0.085 * inL + 0.065 * sk) + rate * 0.013) * knife, -0.34, 0.34);
    p.rollR = THREE.MathUtils.clamp((s * (0.16 + 0.085 * inR + 0.065 * sk) + rate * 0.013) * knife, -0.34, 0.34);
    // The inner nacelle takes the tighter radius without losing the original angular limit.
    const yaw = s * (0.073 + 0.012 * sk) + rate * 0.006;
    p.yawL = THREE.MathUtils.clamp(-(yaw + 0.049 * inL * inL) * knife, -0.13, 0.13);
    p.yawR = THREE.MathUtils.clamp(-(yaw - 0.049 * inR * inR) * knife, -0.13, 0.13);
    // Fore-aft differential thrust stagger: outer turbine surges ahead, inner drags back.
    const stagger = THREE.MathUtils.clamp(
      (s * (0.28 + 0.16 * sk + 0.14 * br) + rate * 0.02) * (1 - 0.32 * bst) * scale,
      -0.52, 0.52
    );
    p.dzL = -stagger;
    p.dzR = stagger;
    // Restrained pitch (-rotX = nose up on accel/boost/climb; +rotX = nose down on brake/apex dip).
    const baseP = -0.022 * thr - 0.030 * bst + 0.040 * br;
    p.pitchL = THREE.MathUtils.clamp((baseP - hvL * 0.0055 + inL * 0.022 - inR * 0.014) * knife, -0.065, 0.065);
    p.pitchR = THREE.MathUtils.clamp((baseP - hvR * 0.0055 + inR * 0.022 - inL * 0.014) * knife, -0.065, 0.065);
    // Nozzle thrust-vectoring gimbal kicks exhaust opposite to the turn direction (+X for right turn).
    p.gimbalX = THREE.MathUtils.clamp((s * (0.82 + 0.32 * bst) + rate * 0.06) * scale, -1.15, 1.15);
    p.gimbalY = THREE.MathUtils.clamp(baseP * 4.2 * scale, -0.35, 0.35);
    // Exterior-only cockpit pendulum yaw & extra roll lean (zeroed in cockpit camera).
    p.ckYaw = THREE.MathUtils.clamp(-(s * (0.09 + 0.06 * sk) + rate * 0.011) * knife, -0.18, 0.18);
    p.ckRollAdd = THREE.MathUtils.clamp((s * (0.08 + 0.055 * sk) + rate * 0.009) * knife, -0.16, 0.16);
    // Control cable tension sag (slackens on idle/brake, locks taut on throttle/boost) and lateral whip.
    p.cableSag = THREE.MathUtils.clamp(0.16 * (1 - thr * 0.72 - bst * 0.34) + 0.10 * br, -0.05, 0.24);
    p.cableWhip = THREE.MathUtils.clamp((s * (0.14 + 0.11 * sk) + rate * 0.022) * scale, -0.28, 0.28);
    return p;
  }
}

const cycle = 2 * Math.PI;

class Outlet {
  readonly phase = new THREE.Vector2();
  load = 1; open = 0.82; pinch = 0; heat = 0; length = 0.24;
  throttle = 0; boost = 0;
  stroke = 0;

  step(dt: number, time: number, throttle: number, boost: number, thermal: number, load: number) {
    this.load = load;
    this.throttle = throttle * load; this.boost = boost * load;
    this.open = THREE.MathUtils.clamp(nozzleAperture(this.throttle, this.boost) + this.boost * 0.016 * Math.sin(time * 47), -0.86, 0.86);
    this.pinch = 1 - nozzleExitRatio(this.open);
    this.heat = nozzleHeat(this.throttle, this.boost, thermal);
    this.length = 0.24 + this.throttle * 0.68 + this.boost * 0.64;
    const pressure = THREE.MathUtils.clamp(0.1 + 0.45*this.throttle + 0.39*this.boost + Math.sin(time*9)*0.027, 0, 1);
    this.stroke += (pressure - this.stroke) * -Math.expm1(-dt * (pressure > this.stroke ? 10 : 5));
    // One gas harmonic has frequency 1.45x, so its common period is 20 turns.
    this.phase.x = (this.phase.x + dt * (14 + 20 * this.pinch)) % (20 * cycle);
    this.phase.y = (this.phase.y + dt * (8 + 14 * this.pinch)) % cycle;
  }
}

/** One clock per racer, not per draw or camera. Angular velocities are
 * integrated so changing thrust never replays all preceding race seconds. */
export class DriveRig {
  readonly left = new Outlet();
  readonly right = new Outlet();
  readonly field = new THREE.Vector4(0, 0, 0, 0);
  readonly aim = new THREE.Vector3(0, 0, -1);
  readonly rotation = new THREE.Euler();
  shift = 0;

  bank(side: number) { return side < 0 ? this.left : this.right; }

  step(dt: number, t: number, throttle: number, boost: number, heat: number, pose: SteerPose) {
    this.shift = pose.shift;
    this.left.step(dt, t, throttle, boost, heat, bankLoad(-1, pose.shift));
    this.right.step(dt, t, throttle, boost, heat, bankLoad(1, pose.shift));
    this.rotation.set(pose.gimbalY * 0.24, -pose.gimbalX * 0.20, 0);
    this.aim.set(0, 0, -1).applyEuler(this.rotation);
    if (dt <= 0) return;

    const turn = Math.abs(pose.shift), steer = THREE.MathUtils.smoothstep(turn, 0.06, 0.48);
    const forward = 1 - steer - Math.sign(pose.shift) * steer;
    const backward = -1 + steer - Math.sign(pose.shift) * steer;
    const f = this.field, speed = 0.68 + 0.88 * boost + 0.82 * turn;
    f.x = (1 + f.x + dt * forward * speed) % 1;
    f.y = (1 + f.y + dt * backward * (speed + 0.13)) % 1;
    f.z = (1 + f.z + dt * forward * (speed + 0.26)) % 1;
    f.w = (f.w + dt * (1 + 0.85 * boost + 0.45 * turn)) % (10 * cycle);
  }
}

/** Integrate angular velocity instead of multiplying the current throttle by
 * total race time (which jumps backwards on every throttle change). */
export class RotorClock {
  private last = -1;
  private rate = 6;
  /** how fast the shafts turn, rad/s */ get speed() { return this.rate; }
  step(time: number, throttle: number, boost: number) {
    const dt = this.last < 0 ? 0 : Math.min(0.12, Math.max(0, time - this.last));
    this.last = time;
    const goal = 5.8 + Math.max(0, throttle)*25.5 + boost*11;
    this.rate += (goal - this.rate) * (1 - Math.exp(-dt*(goal > this.rate ? 5.2 : 2.8)));
    return this.rate*dt;
  }
}