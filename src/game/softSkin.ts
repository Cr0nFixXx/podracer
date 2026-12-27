import * as THREE from 'three';
import { RINGS, SPOKES, type Chassis, type CrushCage } from './softBody';
import type { HeroAssembly, RivalAssembly } from './podAssembly';

/** Folds of crushed sheet metal, -1..1: sharp crests, wide valleys, fixed to the place on the hull. */
const crease = (x: number, y: number, z: number) => {
  const a = Math.sin(z*11.3 + 2.1*Math.sin(x*3.7 + y*2.9)), b = Math.sin(z*5.1 - x*7.7 + y*6.3 + 1.3);
  return (1 - 2*Math.abs(a))*0.62 + (1 - 2*Math.abs(b))*0.38;
};

const factory = new WeakMap<THREE.BufferGeometry, Float32Array>();
/** Corners of a bucket as they left the works, also when its hull is dented by now. */
export const restPositions = (g: THREE.BufferGeometry) => factory.get(g) ?? (g.attributes.position.array as ArrayLike<number>);
/** `view` shares the corners of `g`: it shares what they were as well */
export const restAs = (view: THREE.BufferGeometry, g: THREE.BufferGeometry) => { const r = factory.get(g); if (r) factory.set(view, r); };

/** Interpolate four adjacent lattice nodes on each panel. Each build owns
 * its buckets, so a hit never edits the cached factory geometry of a rival. */
function attach(g: THREE.BufferGeometry, cage: CrushCage, pivot: THREE.Vector3, ownNormals = false) {
  const attr = g.getAttribute('position') as THREE.BufferAttribute;
  const normals = g.getAttribute('normal') as THREE.BufferAttribute;
  const originalNormals = new Float32Array(normals.array);
  const rest = new Float32Array(attr.array), { box } = cage; factory.set(g, rest);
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
  // wear mask of the forge (`aMask.x`): where the skin is folded the paint springs off
  const mask8 = g.getAttribute('aMask') as THREE.BufferAttribute | undefined, worn = mask8 && new Uint8Array(attr.count); if (mask8 && worn) for (let i = 0; i < attr.count; i++) worn[i] = (mask8.array as Uint8Array)[i*4];
  return (c?: CrushCage) => {
    const p = attr.array;
    if (!c) { p.set(rest); if (mask8 && worn) { for (let i = 0; i < attr.count; i++) (mask8.array as Uint8Array)[i*4] = worn[i]; mask8.needsUpdate = true; } }
    else {
      const d = c.delta, stride = SPOKES*3;
      for (let i = 0, k = 0; i < attr.count; i++, k+=5) {
        const a = binding[k], b = binding[k+1], u = binding[k+2], v = binding[k+3], mask = binding[k+4];
        for (let j = 0; j < 3; j++) {
          const t = a+j, s = b+j;
          const lower = (1-u)*d[t] + u*d[s], upper = (1-u)*d[t+stride] + u*d[s+stride];
          p[i*3+j] = rest[i*3+j] + mask*(lower + (upper-lower)*v);
        }
        // the cage is coarse. Sheet metal gives way in folds much finer than its hoops: they run round the barrel where it is crushed
        const j = i*3, dx = p[j]-rest[j], dy = p[j+1]-rest[j+1], dz = p[j+2]-rest[j+2], deep = Math.sqrt(dx*dx + dy*dy + dz*dz);
        if (deep > 0.02) {
          const fold = crease(rest[j], rest[j+1], rest[j+2]) * Math.min(0.034, (deep-0.02)*0.3), r = Math.hypot(rest[j]+pivot.x-box.x, rest[j+1]+pivot.y-box.y) || 1;
          p[j] += fold*(rest[j]+pivot.x-box.x)/r; p[j+1] += fold*(rest[j+1]+pivot.y-box.y)/r;
        }
        if (mask8 && worn) (mask8.array as Uint8Array)[i*4] = Math.max(worn[i], Math.min(235, (deep-0.012)*4200*(0.62 + 0.38*crease(rest[j]*1.7, rest[j+1]*1.7, rest[j+2]*1.7))));
      }
      if (mask8) mask8.needsUpdate = true;
    }
    attr.needsUpdate = true; if (ownNormals) return; // (torn edges draw a part of their triangles only: the others would lose their shading)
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
  const bindings = parts.map(() => ({ version: 0, draws: [] as ReturnType<typeof attach>[], late: [] as THREE.BufferGeometry[] }));
  let previous: Chassis | undefined;
  const deform = (frame?: Chassis) => {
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
      if (cage?.version && link.late.length) for (const g of link.late.splice(0)) link.draws.push(attach(g, cage, parts[i].pivot, true));
      for (const write of link.draws) write(cage);
      link.version = cage?.version ?? 0;
    }
    previous = frame;
  };
  /** torn edges and clamps (podWounds.ts) bend with the hull they sit on */
  const add = (where: 'cockpit' | number, g: THREE.BufferGeometry) => { const link = bindings[where === 'cockpit' ? parts.length - 1 : where]; if (link) { link.late.push(g); link.version = -1; } };
  return Object.assign(deform, { add });
}