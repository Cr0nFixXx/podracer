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

const wear = new WeakMap<THREE.BufferGeometry, Uint8Array>();
/** Wear of every corner without any dent (`aMask.x`, 0 … 255): as it left the works, and what has been scraped off since (podScuffs.ts). */
export function baseWear(g: THREE.BufferGeometry) {
  const m = g.getAttribute('aMask') as THREE.BufferAttribute | undefined; let w = wear.get(g); if (w || !m) return w;
  w = new Uint8Array(m.count); for (let i = 0; i < m.count; i++) w[i] = (m.array as Uint8Array)[i*4]; wear.set(g, w); return w;
}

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
  let lastShape = 0, dented = false;
  // The folds hang on the place on the hull alone: worked out once per corner, when a dent first gets there. They were half of the time
  // of a hit, and a hit is worked out for every picture until the sheet has come to rest.
  const folds = new Float32Array(attr.count * 2).fill(NaN), live = new Uint8Array(RINGS * SPOKES), bent = new Uint8Array(attr.count);
  const foldAt = (i: number, fine: 0 | 1) => { const k = i*2 + fine, f = fine ? 1.7 : 1, v = folds[k]; return v === v ? v : (folds[k] = crease(rest[i*3]*f, rest[i*3+1]*f, rest[i*3+2]*f)); };
  /** New light for the bent corners. What is still straight keeps the normals it left the works with, hard edges included. */
  const relight = () => {
    const idx = g.index?.array, n = normals.array, p = attr.array; if (!idx) { g.computeVertexNormals(); return; }
    for (let i = 0; i < bent.length; i++) { const k = i*3; if (bent[i]) n[k] = n[k+1] = n[k+2] = 0; else { n[k] = originalNormals[k]; n[k+1] = originalNormals[k+1]; n[k+2] = originalNormals[k+2]; } }
    for (let t = 0; t + 2 < idx.length; t += 3) {
      const i = idx[t], j = idx[t+1], k = idx[t+2]; if (!bent[i] && !bent[j] && !bent[k]) continue;
      const a = i*3, b = j*3, c = k*3, ux = p[c]-p[b], uy = p[c+1]-p[b+1], uz = p[c+2]-p[b+2], vx = p[a]-p[b], vy = p[a+1]-p[b+1], vz = p[a+2]-p[b+2];
      const nx = uy*vz - uz*vy, ny = uz*vx - ux*vz, nz = ux*vy - uy*vx;
      if (bent[i]) { n[a] += nx; n[a+1] += ny; n[a+2] += nz; } if (bent[j]) { n[b] += nx; n[b+1] += ny; n[b+2] += nz; } if (bent[k]) { n[c] += nx; n[c+1] += ny; n[c+2] += nz; }
    }
    for (let i = 0; i < bent.length; i++) if (bent[i]) {
      const k = i*3, l = Math.sqrt(n[k]*n[k] + n[k+1]*n[k+1] + n[k+2]*n[k+2]);
      if (l > 1e-12) { n[k] /= l; n[k+1] /= l; n[k+2] /= l; } else { n[k] = originalNormals[k]; n[k+1] = originalNormals[k+1]; n[k+2] = originalNormals[k+2]; } // (its triangles are cut out of the picture)
    }
    normals.needsUpdate = true;
  };
  // wear mask of the forge (`aMask.x`): where the skin is folded the paint springs off
  const mask8 = g.getAttribute('aMask') as THREE.BufferAttribute | undefined, worn = baseWear(g);
  return (c?: CrushCage) => {
    const p = attr.array;
    if (!c) { p.set(rest); if (mask8 && worn) { for (let i = 0; i < attr.count; i++) (mask8.array as Uint8Array)[i*4] = worn[i]; mask8.needsUpdate = true; } }
    else {
      const d = c.delta, stride = SPOKES*3; let moved = false;
      for (let n = 0, q = 0; n < live.length; n++, q += 3) live[n] = Math.abs(d[q]) + Math.abs(d[q+1]) + Math.abs(d[q+2]) > 1e-5 ? 1 : 0;
      for (let i = 0, k = 0; i < attr.count; i++, k+=5) {
        const a = binding[k], b = binding[k+1], u = binding[k+2], v = binding[k+3], mask = binding[k+4], na = a/3, nb = b/3;
        if (!live[na] && !live[nb] && !live[na+SPOKES] && !live[nb+SPOKES]) { // nothing has given way round here
          if (dented) { p[i*3] = rest[i*3]; p[i*3+1] = rest[i*3+1]; p[i*3+2] = rest[i*3+2]; bent[i] = 0; if (mask8 && worn) (mask8.array as Uint8Array)[i*4] = worn[i]; }
          continue;
        }
        moved = true;
        for (let j = 0; j < 3; j++) {
          const t = a+j, s = b+j;
          const lower = (1-u)*d[t] + u*d[s], upper = (1-u)*d[t+stride] + u*d[s+stride];
          p[i*3+j] = rest[i*3+j] + mask*(lower + (upper-lower)*v);
        }
        // the cage is coarse. Sheet metal gives way in folds much finer than its hoops: they run round the barrel where it is crushed
        const j = i*3, dx = p[j]-rest[j], dy = p[j+1]-rest[j+1], dz = p[j+2]-rest[j+2], deep = Math.sqrt(dx*dx + dy*dy + dz*dz); bent[i] = deep > 1e-4 ? 1 : 0;
        if (deep > 0.02) {
          const fold = foldAt(i, 0) * Math.min(0.034, (deep-0.02)*0.3), r = Math.hypot(rest[j]+pivot.x-box.x, rest[j+1]+pivot.y-box.y) || 1;
          p[j] += fold*(rest[j]+pivot.x-box.x)/r; p[j+1] += fold*(rest[j+1]+pivot.y-box.y)/r;
        }
        if (mask8 && worn) (mask8.array as Uint8Array)[i*4] = deep > 0.012 ? Math.max(worn[i], Math.min(235, (deep-0.012)*4200*(0.62 + 0.38*foldAt(i, 1)))) : worn[i];
      }
      if (!moved && !dented) return; // this part of the pod is as it left the works: nothing to send to the card, no light to work out
      dented = moved; if (mask8) mask8.needsUpdate = true;
    }
    if (!c) { dented = false; bent.fill(0); }
    attr.needsUpdate = true; if (ownNormals) return; // (torn edges draw a part of their triangles only: the others would lose their shading)
    // Keep factory split normals when the damage is reset. Only rebuild
    // lighting on the damaged parts, not all 22 racers every frame.
    if (!c || c.strain < 0.003) {
      if (lastShape) { normals.array.set(originalNormals); normals.needsUpdate = true; lastShape = 0; }
    } else if (Math.abs(lastShape - c.strain) > 0.035 || (!lastShape && c.strain > 0.003)) {
      relight();
      lastShape = c.strain;
    }
  };
}

/** Bends the meshes of a racer after its cages (softBody.ts). A hit is worked out for every picture until the sheet has come to rest, and one
 *  hit reaches every mesh of a bank: with `slice` (ms) the work is spread over the next pictures, one mesh after the other in turn, so no
 *  picture waits for all of them. Without it a call finishes everything. */
export function softSkin(model: HeroAssembly | RivalAssembly, slice = Infinity) {
  const parts = [...model.banks, { buckets: model.cockpit, pivot: new THREE.Vector3() }];
  type Draw = { g: THREE.BufferGeometry; late: boolean; write?: ReturnType<typeof attach> };
  /** `next` = whose turn it is · `left` = how many meshes do not show the newest state of the cage yet */
  const bindings = parts.map(() => ({ version: 0, draws: [] as Draw[], late: [] as THREE.BufferGeometry[], next: 0, left: 0 }));
  let previous: Chassis | undefined, turn = 0;
  const deform = (frame?: Chassis) => {
    if (!frame && !previous) return;
    const other = frame !== previous, until = other || slice === Infinity ? Infinity : performance.now() + slice; let open = 0;
    for (let i = 0; i < parts.length; i++) {
      const link = bindings[i], cage = frame?.cages[i];
      if (other || link.version !== (cage?.version ?? 0)) {
        if (cage?.version && !link.draws.length) {
          for (const [key, g] of parts[i].buckets) if (i !== 2 || ['hull','carbon','steel','copper'].includes(key)) link.draws.push({ g, late: false });
          const bank = model.banks[i];
          if (bank && 'engines' in bank) for (const engine of bank.engines) for (const leaf of engine.flaps) link.draws.push({ g: leaf.geo, late: false });
        }
        if (cage?.version && link.late.length) for (const g of link.late.splice(0)) link.draws.push({ g, late: true });
        link.left = link.draws.length; link.version = cage?.version ?? 0;
      }
      open += link.left;
    }
    previous = frame;
    // one step = measuring one mesh against its cage (once), or bending it. At least one step a picture, and the parts take turns
    while (open > 0) {
      const link = bindings[turn = (turn + 1) % parts.length], cage = frame?.cages[turn]; if (!link.left) continue;
      const d = link.draws[link.next %= link.draws.length];
      if (cage?.version && !d.write) { d.write = attach(d.g, cage, parts[turn].pivot, d.late); turn += parts.length - 1; }
      else { d.write?.(cage); link.next++; link.left--; open--; }
      if (performance.now() > until) return;
    }
  };
  /** torn edges and clamps (podWounds.ts) bend with the hull they sit on */
  const add = (where: 'cockpit' | number, g: THREE.BufferGeometry) => { const link = bindings[where === 'cockpit' ? parts.length - 1 : where]; if (link) { link.late.push(g); link.version = -1; } };
  return Object.assign(deform, { add });
}
