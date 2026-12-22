import * as THREE from 'three';
import { RINGS, SPOKES, type Chassis, type CrushCage } from './softBody';
import type { HeroAssembly, RivalAssembly } from './podAssembly';

/** Interpolate four adjacent lattice nodes on each panel. Each build owns
 * its buckets, so a hit never edits the cached factory geometry of a rival. */
function attach(g: THREE.BufferGeometry, cage: CrushCage, pivot: THREE.Vector3) {
  const attr = g.getAttribute('position') as THREE.BufferAttribute;
  const normals = g.getAttribute('normal') as THREE.BufferAttribute;
  const originalNormals = new Float32Array(normals.array);
  const rest = new Float32Array(attr.array), { box } = cage;
  const count = attr.count;
  const idx = new Uint16Array(count * 2);
  const wts = new Float32Array(count * 4); // precomputed masked bilinear weights (w00, w10, w01, w11)
  for (let i = 0; i < count; i++) {
    const o = i * 3;
    const x = (rest[o] + pivot.x - box.x)/box.rx;
    const y = (rest[o+1] + pivot.y - box.y)/box.ry;
    const r2 = x*x + y*y;
    const a = (Math.atan2(y, x)/(Math.PI*2)+1)*SPOKES, af = Math.floor(a);
    const z = THREE.MathUtils.clamp(((rest[o+2]+pivot.z-box.z)/box.rz+1)*0.5, 0, 1)*(RINGS-1);
    const slice = Math.min(RINGS-2, Math.floor(z));
    const u = a - af, v = z - slice, mask = Math.min(1, r2*1.24);
    const i2 = i * 2, i4 = i * 4, mv0 = (1 - v) * mask, mv1 = v * mask;
    idx[i2] = (slice*SPOKES + af%SPOKES)*3;
    idx[i2+1] = (slice*SPOKES + (af+1)%SPOKES)*3;
    wts[i4] = (1 - u) * mv0; wts[i4+1] = u * mv0; wts[i4+2] = (1 - u) * mv1; wts[i4+3] = u * mv1;
  }
  attr.setUsage(THREE.DynamicDrawUsage);
  let lastShape = 0;
  return (c?: CrushCage) => {
    const p = attr.array as Float32Array;
    if (!c) p.set(rest);
    else {
      const d = c.delta, stride = SPOKES*3;
      for (let i = 0, o = 0, i2 = 0, i4 = 0; i < count; i++, o += 3, i2 += 2, i4 += 4) {
        const a = idx[i2], b = idx[i2+1], a1 = a + stride, b1 = b + stride;
        const w00 = wts[i4], w10 = wts[i4+1], w01 = wts[i4+2], w11 = wts[i4+3];
        p[o]   = rest[o]   + w00*d[a]   + w10*d[b]   + w01*d[a1]   + w11*d[b1];
        p[o+1] = rest[o+1] + w00*d[a+1] + w10*d[b+1] + w01*d[a1+1] + w11*d[b1+1];
        p[o+2] = rest[o+2] + w00*d[a+2] + w10*d[b+2] + w01*d[a1+2] + w11*d[b1+2];
      }
    }
    attr.needsUpdate = true;
    // Keep factory split normals when the damage is reset. Only rebuild
    // lighting on the damaged parts, not all 22 racers every frame.
    if (!c || c.strain < 0.003) {
      if (lastShape) { normals.array.set(originalNormals); normals.needsUpdate = true; lastShape = 0; }
    } else if (Math.abs(lastShape - c.strain) > 0.035 || (!lastShape && c.strain > 0.003)) {
      g.computeVertexNormals();
      lastShape = c.strain;
    }
  };
}

export function softSkin(model: HeroAssembly | RivalAssembly) {
  const parts = [...model.banks, { buckets: model.cockpit, pivot: new THREE.Vector3() }];
  const bindings = parts.map(() => ({ version: 0, draws: [] as ReturnType<typeof attach>[] }));
  let previous: Chassis | undefined;
  return (frame?: Chassis) => {
    if (!frame && !previous) return;
    for (let i = 0; i < parts.length; i++) {
      const link = bindings[i], cage = frame?.cages[i];
      if (frame === previous && link.version === (cage?.version ?? 0)) continue;
      if (cage?.version && !link.draws.length) {
        for (const [key, g] of parts[i].buckets) {
          if (i === 2 && !['hull','carbon','steel','copper'].includes(key)) continue;
          link.draws.push(attach(g, cage, parts[i].pivot));
        }
        const bank = model.banks[i];
        if (bank && 'engines' in bank) for (const engine of bank.engines) {
          for (const leaf of engine.flaps) link.draws.push(attach(leaf.geo, cage, bank.pivot));
        }
      }
      for (const write of link.draws) write(cage);
      link.version = cage?.version ?? 0;
    }
    previous = frame;
  };
}