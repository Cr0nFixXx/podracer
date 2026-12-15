import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PartBuilder } from './podKit';
import type { EngineGeo, EngineSpec } from './podParts';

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