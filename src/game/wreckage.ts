import * as THREE from 'three';
import { bodyToWorld, type PodState } from './physics';
import { frameAt, nearestOnPath, type Path } from './trackBuilder';
import { bedHeight } from './roadBed';
import { surfaceOf } from './surfaces';
import { damageModel } from './podDamage';
import { COCKPIT_SWAY } from './podDesigns';
import type { HeroAssembly, RivalAssembly } from './podAssembly';

const metal: Record<string, number> = { dark: 0x232936, carbon: 0x36373b, copper: 0xcc7941, chrome: 0xc3ccd3, steel: 0x686d78 };
export const MAX_WRECKAGE = 96;
const BARE = new THREE.Color(0x8d9096);

/** Copy just the original index runs before Hider compacts a damaged mesh.
 * Position data is sampled later, at separation, including the actual dent. */
export function fragmentSource(model: HeroAssembly | RivalAssembly, id: string, paint: string[], /** tears the seam of a piece (podWounds.ts) */ fray?: (part: number, where: 'cockpit' | number, q: THREE.Vector3) => void) {
  return pieceSource(model, damageModel(id).parts.map(p => p.id), paint, fray);
}
/** colour of one corner of a torn-off piece, `q` = where it was on the pod */
function dye(rgb: THREE.Color, g: THREE.BufferGeometry, i: number, key: string, paint: string[], q: THREE.Vector3) {
  rgb.set(key === 'hull' ? paint[g.attributes.aLiv?.getZ(i) > 2.5 ? 1 : 0] : metal[key] ?? 0x626a70);
  if (key === 'hull') { // what tears off is no longer clean: bare at its edges and along the grooves (`aMask.x`, see softSkin.ts), sooty in patches
    const w = g.attributes.aMask ? g.attributes.aMask.getX(i) : 0, line = Math.sin(q.x * 61 + q.y * 47) * Math.sin(q.x * 23 - q.y * 31 + 1.7), soot = 0.5 + 0.5 * Math.sin(q.x * 3.1 + 1.3 * Math.sin(q.z * 2.3)) * Math.sin(q.z * 1.9 + q.y * 2.7);
    rgb.lerp(BARE, Math.min(1, Math.max(0, w * 0.9 + (line > 0.55 ? 0.5 : 0) - 0.12))).multiplyScalar(1 - 0.62 * soot * soot);
  }
  return rgb.multiplyScalar(0.81);
}
/** A flap as a piece of its own, the way it stands in the moment it is torn off its hinge. `geo` lies in the space of its bank, `off` = where that bank is. */
export function flapPiece(geo: THREE.BufferGeometry, hinge: THREE.Vector3, turn: THREE.Quaternion, off: THREE.Vector3, paint: string[]) {
  const P = geo.attributes.position, pos = new Float32Array(P.count * 3), tint = new Float32Array(P.count * 3), q = new THREE.Vector3(), rgb = new THREE.Color(), piece = new THREE.BufferGeometry();
  for (let i = 0; i < P.count; i++) { q.fromBufferAttribute(P, i).sub(hinge).applyQuaternion(turn).add(hinge).add(off).toArray(pos, i * 3); dye(rgb, geo, i, 'hull', paint, q).toArray(tint, i * 3); }
  piece.setAttribute('position', new THREE.BufferAttribute(pos, 3)); piece.setAttribute('color', new THREE.BufferAttribute(tint, 3)); if (geo.index) piece.setIndex(geo.index.clone());
  piece.computeVertexNormals(); piece.computeBoundingBox(); return piece;
}
/** The same for any breakable parts of an assembly, by their ids: the sheets of the bodywork as well (podShell.ts). */
export function pieceSource(model: HeroAssembly | RivalAssembly, ids: string[], paint: string[], fray?: (part: number, where: 'cockpit' | number, q: THREE.Vector3) => void) {
  const source = ids.map(part => {
    const ranges = model.breaks.get(part)?.ranges ?? [];
    return ranges.flatMap(({ key, finish, where, start, count }) => {
      if (key === 'glow' || key === 'glass') return [];
      const bank = where === 'cockpit' ? null : model.banks[where];
      const g = (bank?.buckets ?? model.cockpit).get(key);
      if (!g?.index || !count) return [];
      return [{ key: finish ?? key, where, bank, g, indices: g.index.array.slice(start, start + count) }];
    });
  });
  return (index: number, p: PodState, clock: number) => {
    const pieces: THREE.BufferGeometry[] = [];
    for (const { g, indices, bank, key, where } of source[index] ?? []) {
      const pos: number[] = [], tint: number[] = [], faces: number[] = [];
      const remap = new Map<number, number>();
      const q = new THREE.Vector3(), rgb = new THREE.Color();
      const off = bank ? bank.pivot.clone() : new THREE.Vector3(p.ckX ?? 0, p.ckY ?? 0, p.ckZ ?? 0);
      if (bank) off.y += (bank.side < 0 ? p.engYL : p.engYR) ?? 0;
      const sway = new THREE.Euler((p.ckZ ?? 0)*COCKPIT_SWAY.pitch, 0, -(p.ckX ?? 0)*COCKPIT_SWAY.roll);
      for (const i of indices) {
        let slot = remap.get(i);
        if (slot === undefined) {
          slot = remap.size; remap.set(i, slot);
          q.fromBufferAttribute(g.attributes.position, i); fray?.(index, where, q);
          if (bank && model.ride && g.userData.suspension) {
            (g.userData.suspension as number[]).forEach((e, k) => { q.y += g.morphAttributes.position![k].getY(i) * model.ride!.at(e, clock); });
          } else if (!bank && p.isPlayer) q.applyEuler(sway);
          q.add(off); pos.push(q.x, q.y, q.z);
          dye(rgb, g, i, key, paint, q); tint.push(rgb.r, rgb.g, rgb.b);
        }
        faces.push(slot);
      }
      const piece = new THREE.BufferGeometry();
      piece.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      piece.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3));
      piece.setIndex(faces); piece.computeVertexNormals(); piece.computeBoundingBox();
      const extent = piece.boundingBox!.getSize(q);
      if (extent.lengthSq() < 0.025) { piece.dispose(); continue; }
      pieces.push(piece);
    }
    return pieces;
  };
}

interface Flight {
  mesh: THREE.Mesh; spin: THREE.Vector3; velocity: THREE.Vector3; age: number;
  radius: number; path: Path; idx: number; sleeping: boolean;
}

/** Detached pieces are visual only. Resting fragments stay for later laps;
 * recycle the oldest sleeper first, never grow the budget with race length. */
export class Wreckage {
  readonly group = new THREE.Group();
  private readonly metal = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.47, roughness: 0.58, side: THREE.DoubleSide });
  private readonly flights: Flight[] = [];
  private readonly axis = new THREE.Vector3();
  private readonly q = new THREE.Quaternion();
  private readonly seedMesh = new THREE.Mesh(new THREE.BoxGeometry(0.001,0.001,0.001), this.metal);
  constructor() {
    this.group.name = 'Persistent wreckage';
    const seed = this.seedMesh;
    seed.geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(3*seed.geometry.attributes.position.count), 3));
    seed.frustumCulled = false; seed.visible = false; seed.receiveShadow = true;
    this.group.add(seed);
  }
  warm(on: boolean) { this.seedMesh.visible = on; }
  get resting() { return this.flights.reduce((n, a) => n + Number(a.sleeping), 0); }

  /** `speed` = how fast the pod was: when it blows up the physics has already stopped it */
  emit(p: PodState, bodyZ: number, path: Path, pieces: THREE.BufferGeometry[], speed: THREE.Vector3 = p.vel) {
    for (const geo of pieces) {
      if (this.flights.length >= MAX_WRECKAGE) this.remove(Math.max(0, this.flights.findIndex(f => f.sleeping)));
      const mesh = new THREE.Mesh(geo, this.metal);
      geo.computeBoundingBox(); geo.boundingBox!.getCenter(mesh.position);
      const dir = Math.sign(mesh.position.x) || 1;
      geo.translate(-mesh.position.x, -mesh.position.y, -mesh.position.z);
      geo.computeBoundingSphere(); mesh.name = 'Detached component'; mesh.receiveShadow = true;
      bodyToWorld(p, bodyZ, mesh.position);
      mesh.rotation.set(p.pitch, p.yaw, p.roll, 'YXZ');
      const kick = 3 + Math.random()*7;
      const velocity = new THREE.Vector3(dir*kick, 4+Math.random()*5, -4-Math.random()*6)
        .applyQuaternion(mesh.quaternion).addScaledVector(speed, 0.46);
      const spin = new THREE.Vector3(0.36+Math.random(), 0.4-Math.random(), dir*0.68).normalize();
      this.flights.push({ mesh, velocity, spin, radius: geo.boundingSphere!.radius, path, idx: p.idx, age: 0, sleeping: false });
      this.group.add(mesh);
    }
  }

  update(dt: number, terrain: (x: number, z: number) => number) {
    if (dt <= 0) return;
    for (let i = this.flights.length - 1; i >= 0; i--) {
      const f = this.flights[i]; if (f.sleeping) continue;
      const { mesh, velocity: v, path } = f, pos = mesh.position;
      f.age += dt;
      f.idx = nearestOnPath(path, pos.x, pos.z, f.idx, 9, 9);
      const fr = frameAt(path, f.idx, pos.x, pos.z), s = fr.s;
      const onDeck = Math.abs(fr.lat) < fr.hw && !fr.gap;
      const floor = onDeck ? fr.groundY - 0.08 + bedHeight(s, pos.x, pos.z, fr.lat) : terrain(pos.x, pos.z);
      const liquid = onDeck && surfaceOf(s.surf).liquid;
      v.y -= (fr.zeroG ? 0.4 : 31)*dt;
      v.multiplyScalar(Math.exp(-dt*(fr.zeroG ? 0.18 : 1.45)));
      pos.addScaledVector(v, dt);
      mesh.rotateOnAxis(f.spin, dt*(4.3 + Math.min(8, v.length()*0.22)));
      if (liquid || fr.gap || fr.zeroG || !Number.isFinite(floor)) {
        if (f.age > 7 || (liquid && pos.y < floor - f.radius)) this.remove(i);
        continue;
      }
      if (pos.y > floor + Math.min(0.24, 0.26*f.radius) && f.age < 7) continue;
      pos.y = floor + Math.min(0.24, 0.26*f.radius);
      v.set(v.x*0.52, Math.abs(v.y)*0.34, v.z*0.52);
      if (v.lengthSq() > 1.8 && f.age < 7) continue;
      // Rest the broad face on the bank, then use the actual lowest support
      // point. Bounding spheres leave detached wings floating above the road.
      const size = mesh.geometry.boundingBox!.getSize(this.axis);
      const thin = size.y <= Math.min(size.x, size.z) ? 1 : size.x < size.z ? 0 : 2;
      const normal = new THREE.Vector3(0,1,0);
      if (onDeck) {
        const slope = roadSlope(path, f.idx);
        normal.set(s.rx*s.bank-s.tx*slope, 1, s.rz*s.bank-s.tz*slope).normalize();
      }
      this.axis.set(0,0,0).setComponent(thin, 1).applyQuaternion(mesh.quaternion);
      if (this.axis.dot(normal) < 0) this.axis.negate();
      mesh.quaternion.premultiply(this.q.setFromUnitVectors(this.axis, normal));
      const points = mesh.geometry.attributes.position;
      let support = 0;
      for (let j = 0; j < points.count; j++) support = Math.min(support,
        this.axis.fromBufferAttribute(points, j).applyQuaternion(mesh.quaternion).dot(normal));
      pos.y = floor - support/normal.y + 0.018;
      mesh.updateMatrix(); mesh.matrixAutoUpdate = false;
      f.sleeping = true;
    }
  }

  private remove(index: number) {
    const [{ mesh }] = this.flights.splice(index, 1);
    mesh.removeFromParent(); mesh.geometry.dispose();
  }
  dispose() {
    while (this.flights.length) this.remove(this.flights.length-1);
    this.seedMesh.geometry.dispose(); this.metal.dispose(); this.group.clear();
  }
}

function roadSlope(path: Path, i: number) {
  const a = path.samples[i], b = path.samples[i+1] ?? a;
  return (b.y + b.ramp - a.y - a.ramp) / Math.max(0.1, Math.hypot(b.x-a.x,b.z-a.z));
}