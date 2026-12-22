import * as THREE from 'three';
import type { HeroAssembly, RivalAssembly } from './podAssembly';

const V = THREE.Vector3, M = THREE.Matrix4;
const clamp = THREE.MathUtils.clamp;

/** Pivot rotations use the neutral mesh as bind pose. A single compact run of
 * the original vertex buffers is uploaded, with no additional material draws. */
function joints(g: THREE.BufferGeometry) {
  const tag = g.attributes.aLiv;
  let first = tag.count, end = 0;
  for (let i = 0; i < tag.count; i++) if (tag.getZ(i) < 0) { first = Math.min(first, i); end = i+1; }
  if (!end) return;
  const position = g.attributes.position as THREE.BufferAttribute, normal = g.attributes.normal as THREE.BufferAttribute;
  const span = end - first, base = 3 * first, len = 3 * span;
  const rest = new Float32Array(position.array.slice(base, base + len));
  const direction = new Float32Array(normal.array.slice(base, base + len));
  const jid = new Uint8Array(span);
  for (let k = 0; k < span; k++) { const j = -tag.getZ(first + k); jid[k] = j > 0 ? j : 0; }
  position.setUsage(THREE.DynamicDrawUsage); normal.setUsage(THREE.DynamicDrawUsage);
  return (bones: THREE.Matrix4[]) => {
    const pa = position.array as Float32Array, na = normal.array as Float32Array;
    for (let k = 0, off = 0, dst = base; k < span; k++, off += 3, dst += 3) {
      const j = jid[k]; if (!j) continue;
      const e = bones[j].elements;
      const rx = rest[off], ry = rest[off+1], rz = rest[off+2];
      pa[dst]   = e[0]*rx + e[4]*ry + e[8]*rz  + e[12];
      pa[dst+1] = e[1]*rx + e[5]*ry + e[9]*rz  + e[13];
      pa[dst+2] = e[2]*rx + e[6]*ry + e[10]*rz + e[14];
      // Rigid rotation+translation bone matrices preserve unit normal length
      const dx = direction[off], dy = direction[off+1], dz = direction[off+2];
      const nx = e[0]*dx + e[4]*dy + e[8]*dz, ny = e[1]*dx + e[5]*dy + e[9]*dz, nz = e[2]*dx + e[6]*dy + e[10]*dz;
      const inv = 1 / (Math.sqrt(nx*nx + ny*ny + nz*nz) || 1);
      na[dst] = nx*inv; na[dst+1] = ny*inv; na[dst+2] = nz*inv;
    }
    position.clearUpdateRanges(); position.addUpdateRange(base, len); position.needsUpdate = true;
    normal.clearUpdateRanges(); normal.addUpdateRange(base, len); normal.needsUpdate = true;
  };
}

/** Two-link inverse kinematics. The hand follows the lever, not the torso;
 * the elbow stays on the outside of the arm and bends through the turn. */
export function pilotMotion(model: HeroAssembly | RivalAssembly, phase: number) {
  const rig = model.pilotRig, c = model.layout.cockpit;
  const mount = (p: THREE.Vector3) => p.clone().add(new V(0, c.y, c.z));
  const hip = mount(rig.hip), neck = mount(rig.neck);
  const arms = rig.arms.map(({ shoulder, elbow, hand, pivot }) => ({
    a: mount(shoulder), b: mount(elbow), h: mount(hand), pivot: mount(rig.yoke ?? pivot ?? hand),
    upper: shoulder.distanceTo(elbow), lower: elbow.distanceTo(hand),
  }));
  const draws = [...model.cockpit.values()].map(joints);
  const bones = Array.from({ length: 9 }, () => new M());
  const euler = new THREE.Euler(), move = new M(), quat = new THREE.Quaternion();
  const axis = new V(), pole = new V(), a = new V(), b = new V(), h = new V(), d0 = new V(), d1 = new V();
  function pivot(m: THREE.Matrix4, point: THREE.Vector3, x: number, y: number, z: number) {
    return m.makeRotationFromEuler(euler.set(x,y,z)).setPosition(point).multiply(move.makeTranslation(-point.x,-point.y,-point.z));
  }
  function aim(m: THREE.Matrix4, from: THREE.Vector3, to: THREE.Vector3, start: THREE.Vector3, end: THREE.Vector3) {
    quat.setFromUnitVectors(d0.subVectors(to,from).normalize(), d1.subVectors(end,start).normalize());
    m.makeRotationFromQuaternion(quat).setPosition(start).multiply(move.makeTranslation(-from.x,-from.y,-from.z));
  }
  let last = -1, lean = 0, look = 0, push = 0, flinch = 0;
  return (t: number, steer: number, throttle: number, boost: number, brake: number, roll: number, shock: number) => {
    const dt = last < 0 ? 0.016 : clamp(t-last, 0, 0.125); last = t;
    const scan = Math.sin(1.31*t+phase) * (1-throttle);
    const turn = clamp(steer + roll*0.195,-1,1);
    look = THREE.MathUtils.damp(look, turn*0.48 + scan*0.42, 13, dt);
    lean = THREE.MathUtils.damp(lean, turn*0.241 + 0.036*scan, 5, dt);
    push = THREE.MathUtils.damp(push, throttle*0.086 + boost*0.136 - brake*0.124, 7, dt);
    flinch = Math.max(flinch*Math.exp(-dt*6), shock);
    const breath = 0.029*Math.sin(3.24*t+phase);
    pivot(bones[1], hip, push + breath + flinch*0.085, look*0.19, -lean);
    pivot(bones[2], neck, -push*0.63 + flinch*0.167*Math.sin(t*26) + 0.037*Math.cos(1.94*t), look, lean*0.59)
      .premultiply(bones[1]);
    for (let i = 0; i < 2; i++) {
      const arm = arms[i], j = 3 + i*3, side = i ? 1 : -1;
      if (rig.yoke) pivot(bones[j+2], arm.pivot, 0, turn*0.28, -turn*0.12);
      else pivot(bones[j+2], arm.pivot, push*0.86 + side*turn*0.139, 0, -turn*0.083);
      a.copy(arm.a).applyMatrix4(bones[1]); h.copy(arm.h).applyMatrix4(bones[j+2]);
      axis.subVectors(h, a);
      const l = clamp(axis.length(), Math.abs(arm.upper-arm.lower)+1e-5, arm.upper+arm.lower-1e-5);
      axis.normalize();
      const reach = (l*l+arm.upper**2-arm.lower**2)/(2*l);
      pole.set(side*0.09,-0.11,-0.02); pole.addScaledVector(axis,-pole.dot(axis)).normalize();
      b.copy(a).addScaledVector(axis, reach).addScaledVector(pole,Math.sqrt(Math.max(0,arm.upper**2-reach**2)));
      aim(bones[j], arm.a, arm.b, a, b); aim(bones[j+1],arm.b,arm.h,b,h);
    }
    for (const draw of draws) draw?.(bones);
  };
}