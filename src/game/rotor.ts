import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PartBuilder } from './podKit';
import type { EngineGeo, EngineSpec } from './podParts';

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
 * Positive at idle (relaxed open bell), contracts steadily with throttle, and
 * cinches tightest under boost without inverting round or slot petals.
 */
export function nozzleAperture(throttle: number, boost: number) {
  const t = THREE.MathUtils.clamp(throttle, 0, 1);
  const b = THREE.MathUtils.clamp(boost, 0, 1);
  return 0.52 - 0.66 * t - 0.34 * Math.pow(b, 0.85);
}

/** Normalized nozzle petal thermal glow (0 cold idle .. 1.15 peak boost/overdrive). */
export function nozzleHeat(throttle: number, boost: number, thermal = 0) {
  const t = THREE.MathUtils.clamp(throttle, 0, 1);
  const b = THREE.MathUtils.clamp(boost, 0, 1);
  const h = THREE.MathUtils.clamp(thermal, 0, 1.25);
  return THREE.MathUtils.clamp(0.08 * t + 0.58 * b + 0.42 * h, 0, 1.15);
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
  // Subtle poised cooling breath at idle/hangar; streamlines smoothly down as throttle rises.
  const idleT = 1 - THREE.MathUtils.smoothstep(thr, 0.05, 0.72);
  const breath = idleT * (0.19 + 0.028 * Math.sin(time * 2.1 + (side < 0 ? 0 : 0.9))) * (1 - bst);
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

/** Player and near rivals drive the same servos, even when a rival changes LOD. */
export class FlapServos {
  private last = 0;
  private left = 0;
  private right = 0;
  private prevBoost = 0;
  private relief = 0;

  step(time: number, steering: number, brake: number, airbrake: number, throttle?: number, boost = 0) {
    const dt = THREE.MathUtils.clamp(time - this.last, 0, 0.1);
    this.last = time;
    const demand = Math.max(airbrake, brake * 0.82);
    // Keep exact legacy 4-arg response when called without throttle/boost.
    if (throttle === undefined && boost === 0) {
      const f = 1 - Math.exp(-dt * (demand ? 14 : 8));
      this.left += (servoTarget(-1, steering, demand) - this.left) * f;
      this.right += (servoTarget(1, steering, demand) - this.right) * f;
      return dt;
    }
    const bst = THREE.MathUtils.clamp(boost, 0, 1);
    if (this.prevBoost - bst > 0.08 && dt > 0) {
      this.relief = Math.max(this.relief, Math.min(0.11, (this.prevBoost - bst) * 0.28));
    }
    this.prevBoost = bst;
    this.relief *= Math.exp(-dt * 6.5);
    const thr = throttle ?? 0;
    const tgtL = THREE.MathUtils.clamp(flapTarget(-1, steering, brake, airbrake, thr, bst, time) + this.relief, 0, 1.06);
    const tgtR = THREE.MathUtils.clamp(flapTarget(1, steering, brake, airbrake, thr, bst, time) + this.relief, 0, 1.06);
    const rateFor = (cur: number, tgt: number) => {
      if (airbrake > 0.2 && tgt > cur) return 18;
      if (bst > 0.25 && tgt < cur) return 20;
      if (demand > 0.05) return 14;
      return tgt > cur ? 13 : 8.5;
    };
    this.left += (tgtL - this.left) * (1 - Math.exp(-dt * rateFor(this.left, tgtL)));
    this.right += (tgtR - this.right) * (1 - Math.exp(-dt * rateFor(this.right, tgtR)));
    return dt;
  }

  angle(side: number) { return 1.05 * (side < 0 ? this.left : this.right); }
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
    for (let i = 0; i < p.count; i++) {
      if (i < start) { metal.toArray(colors, i*3); continue; }
      const t = (p.getZ(i) - min.z) / Math.max(0.001, max.z - min.z);
      const a = Math.atan2(p.getY(i), p.getX(i)) - t*2.93;
      const col = Math.cos(a) > 0.75 ? bright : Math.cos(a) > 0.35 ? ink : t > 0.36 && t < 0.92 ? enamel : hub;
      col.toArray(colors, i*3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    g.userData.capStart = start; g.computeBoundingSphere(); blades.dispose();
    return g;
  };
  eg.fan = merge(eg.fan);
  if (eg.fanLost) eg.fanLost = merge(eg.fanLost);
  cap.dispose();
}

/** Integrate angular velocity instead of multiplying the current throttle by
 * total race time (which jumps backwards on every throttle change). */
export class RotorClock {
  private last = -1;
  private rate = 6;
  step(time: number, throttle: number, boost: number) {
    const dt = this.last < 0 ? 0 : Math.min(0.12, Math.max(0, time - this.last));
    this.last = time;
    const goal = 5.8 + Math.max(0, throttle)*25.5 + boost*11;
    this.rate += (goal - this.rate) * (1 - Math.exp(-dt*(goal > this.rate ? 5.2 : 2.8)));
    return this.rate*dt;
  }
}