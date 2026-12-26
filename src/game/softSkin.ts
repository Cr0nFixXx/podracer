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
  const binding = new Float32Array(attr.count*5);
  for (let i = 0; i < attr.count; i++) {
    const x = (rest[i*3] + pivot.x - box.x)/box.rx;
    const y = (rest[i*3+1] + pivot.y - box.y)/box.ry;
    const r = Math.sqrt(x*x + y*y);
    const a = (Math.atan2(y, x)/(Math.PI*2)+1)*SPOKES;
    const z = THREE.MathUtils.clamp(((rest[i*3+2]+pivot.z-box.z)/box.rz+1)*0.5, 0, 1)*(RINGS-1);
    const slice = Math.min(RINGS-2, Math.floor(z)), k = i*5;
    binding[k] = (slice*SPOKES + Math.floor(a)%SPOKES)*3;
    binding[k+1] = (slice*SPOKES + (Math.floor(a)+1)%SPOKES)*3;
    binding[k+2] = a - Math.floor(a); binding[k+3] = z - slice;
    binding[k+4] = Math.min(1, r*r*1.24);
  }
  // (no `DynamicDrawUsage`, see groundTracks.ts: it is sent when `needsUpdate` says so, not with every pass)
  let lastShape = 0;
  return (c?: CrushCage) => {
    const p = attr.array;
    if (!c) p.set(rest);
    else {
      const d = c.delta, stride = SPOKES*3;
      for (let i = 0, k = 0; i < attr.count; i++, k+=5) {
        const a = binding[k], b = binding[k+1], u = binding[k+2], v = binding[k+3], mask = binding[k+4];
        for (let j = 0; j < 3; j++) {
          const t = a+j, s = b+j;
          const lower = (1-u)*d[t] + u*d[s], upper = (1-u)*d[t+stride] + u*d[s+stride];
          p[i*3+j] = rest[i*3+j] + mask*(lower + (upper-lower)*v);
        }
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