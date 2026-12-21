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
    // Subtle machined base-flange fastener ring + fine concentric lathe brushing (keep r > 1.02 pure white for blades!)
    let brushed = 1;
    if (r <= 1.0) {
      const boltRing = Math.abs(r - 0.89) < 0.028 && Math.cos(a * 12) > 0.88;
      if (boltRing) rgb = 0x5c646e;
      const groove = Math.abs(r - 0.14) < 0.012 || Math.abs(r - 0.84) < 0.008 ? 0.68 : 1;
      const edgeWear = r > 0.94 ? 0.88 : 1;
      brushed = (0.93 + 0.055 * Math.sin(r * 393) + 0.025 * Math.sin(r * 911 + a * 2)) * groove * edgeWear;
    }
    const offset=4*(j*n+i);
    bytes[offset]=Math.min(255,(rgb>>16)*brushed); bytes[offset+1]=Math.min(255,((rgb>>8)&255)*brushed); bytes[offset+2]=Math.min(255,(rgb&255)*brushed); bytes[offset+3]=255;
  }
  return bytes;
}

export function spinnerMap(id: number) {
  const n = 512;
  const map = new THREE.DataTexture(spinnerPixels(id,n),n,n);
  map.colorSpace=THREE.SRGBColorSpace; map.generateMipmaps=true; map.anisotropy=8;
  map.minFilter=THREE.LinearMipmapLinearFilter; map.magFilter=THREE.LinearFilter; map.needsUpdate=true;
  return map;
}

// A periodic fan can appear reversed above half a blade spacing per frame.
export function shaftAdvance(angle: number, spin: number, blades: number) {
  const limit = 0.88*Math.PI / Math.max(3,blades);
  return limit * Math.tanh(angle*spin/limit);
}

export function servoTarget(side: number, steering: number, brake: number) {
  const inside = THREE.MathUtils.clamp(-side*steering,0,1);
  return 0.59*inside + (1-0.59*inside)*THREE.MathUtils.clamp(brake,0,1);
}

/** Player and near rivals drive the same servos, even when a rival changes LOD. */
export class FlapServos {
  private last = 0;
  private left = 0;
  private right = 0;
  private dynL = 0; private dynR = 0;
  private velL = 0; private velR = 0;
  private brakeK = 0;

  step(time: number, steering: number, brake: number, airbrake: number) {
    const dt = THREE.MathUtils.clamp(time - this.last, 0, 0.1);
    this.last = time;
    const demand = Math.max(airbrake, brake * 0.82);
    const tL = servoTarget(-1, steering, demand), tR = servoTarget(1, steering, demand);
    const f = 1 - Math.exp(-dt * (demand ? 14 : 8));
    this.left += (tL - this.left) * f;
    this.right += (tR - this.right) * f;
    if (dt > 0) {
      // Sub-stepped under-damped hydraulic spring for crisp snap-open overshoot & organic settle on hero pods
      const n = Math.max(1, Math.ceil(dt / 0.016)), h = dt / n;
      const w = demand > 0.2 ? 22 : 16, z = demand > 0.2 ? 0.56 : 0.68;
      for (let i = 0; i < n; i++) {
        this.velL += ((tL - this.dynL) * w * w - 2 * z * w * this.velL) * h; this.dynL = Math.max(0, this.dynL + this.velL * h);
        this.velR += ((tR - this.dynR) * w * w - 2 * z * w * this.velR) * h; this.dynR = Math.max(0, this.dynR + this.velR * h);
      }
      this.brakeK += (demand - this.brakeK) * (1 - Math.exp(-dt * 12));
    }
    return dt;
  }

  angle(side: number) { return 1.05 * (side < 0 ? this.left : this.right); }

  /** Expressive hero-pod flap angle: hydraulic overshoot, outboard/inboard differential, boost tuck & aero-buffet. */
  dynamicAngle(side: number, outboard: boolean, time: number, boost = 0, speedN = 0.6) {
    const base = side < 0 ? this.dynL : this.dynR;
    const flankScale = outboard ? 1.04 : THREE.MathUtils.lerp(0.68, 0.88, this.brakeK);
    // Clamp flaps slightly tighter against the curved nacelle when boosting hard (unless braking)
    const tuck = 1 - THREE.MathUtils.clamp(boost, 0, 1) * (1 - this.brakeK) * 0.22;
    const buffet = base > 0.06
      ? (Math.sin(time * 31 + (side < 0 ? 0 : 1.9) + (outboard ? 0 : 0.9)) * 0.022
        + Math.sin(time * 53 + (outboard ? 1.3 : 0.2)) * 0.011) * base * (0.4 + 0.6 * THREE.MathUtils.clamp(speedN, 0, 1.3))
      : 0;
    return Math.max(0, 1.08 * base * flankScale * tuck + buffet);
  }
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