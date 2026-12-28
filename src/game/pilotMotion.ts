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
  const rest = position.array.slice(3*first, 3*end), direction = normal.array.slice(3*first, 3*end);
  // (no `DynamicDrawUsage`, see groundTracks.ts: only the ranges below are sent)
  return (bones: THREE.Matrix4[]) => {
    // Written out on purpose. This runs for every corner of every pilot in every picture, and `Vector3.toArray` got forty times slower here
    // as soon as some other module called it with a plain list instead of a Float32Array (measured in the test run, 27.12.2026).
    const P = position.array, N = normal.array;
    for (let i = first; i < end; i++) {
      const j = -tag.getZ(i); if (j <= 0) continue;
      const off = 3*(i-first), k = 3*i, m = bones[j].elements, x = rest[off], y = rest[off+1], z = rest[off+2], u = direction[off], v = direction[off+1], w = direction[off+2];
      P[k] = m[0]*x + m[4]*y + m[8]*z + m[12]; P[k+1] = m[1]*x + m[5]*y + m[9]*z + m[13]; P[k+2] = m[2]*x + m[6]*y + m[10]*z + m[14];
      const a = m[0]*u + m[4]*v + m[8]*w, b = m[1]*u + m[5]*v + m[9]*w, c = m[2]*u + m[6]*v + m[10]*w, l = Math.sqrt(a*a + b*b + c*c) || 1;
      N[k] = a/l; N[k+1] = b/l; N[k+2] = c/l;
    }
    for (const a of [position, normal]) {
      a.clearUpdateRanges(); a.addUpdateRange(3*first, 3*(end-first)); a.needsUpdate = true;
    }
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
  const bones = Array.from({ length: 11 }, () => new M()), raised = new V();
  // glass above the head: under a closed canopy the fist stays below it
  const pane = model.cockpit.get('glass')?.attributes.position; let ceiling = Infinity; if (pane) for (let i = 0; i < pane.count; i++) if (Math.abs(pane.getX(i)) < 0.45 && Math.abs(pane.getZ(i) - neck.z) < 0.5 && pane.getY(i) > neck.y + 0.12) ceiling = Math.min(ceiling, pane.getY(i));
  const euler = new THREE.Euler(), move = new M(), quat = new THREE.Quaternion();
  const axis = new V(), pole = new V(), a = new V(), b = new V(), h = new V(), d0 = new V(), d1 = new V();
  function pivot(m: THREE.Matrix4, point: THREE.Vector3, x: number, y: number, z: number) {
    return m.makeRotationFromEuler(euler.set(x,y,z)).setPosition(point).multiply(move.makeTranslation(-point.x,-point.y,-point.z));
  }
  function aim(m: THREE.Matrix4, from: THREE.Vector3, to: THREE.Vector3, start: THREE.Vector3, end: THREE.Vector3) {
    quat.setFromUnitVectors(d0.subVectors(to,from).normalize(), d1.subVectors(end,start).normalize());
    m.makeRotationFromQuaternion(quat).setPosition(start).multiply(move.makeTranslation(-from.x,-from.y,-from.z));
  }
  let last = -1, lean = 0, look = 0, push = 0, gPitch = 0, flinch = 0, mend = 0;
  /** `cheer`: 0 = both hands on the levers … 1 = the right arm of the pilot (-X) up in the air. `repair`: the left hand leaves its lever and works
   *  the hand pump on the side console, the driver bends over it and looks down. */
  return (t: number, steer: number, throttle: number, boost: number, brake: number, roll: number, shock: number, cheer = 0, repair = false) => {
    const dt = last < 0 ? 0.016 : clamp(t-last, 0, 0.125); last = t;
    const scan = Math.sin(1.31*t+phase) * (1-throttle);
    const turn = clamp(steer + roll*0.21,-1,1);
    look = THREE.MathUtils.damp(look, turn*0.56 + scan*0.42, 14, dt);
    lean = THREE.MathUtils.damp(lean, turn*0.295 + 0.036*scan, 6.2, dt);
    push = THREE.MathUtils.damp(push, throttle*0.092 + boost*0.148 - brake*0.138, 7.8, dt);
    // Subtle G-force torso reaction: lean forward under braking, press slightly back into the seat on boost.
    gPitch = THREE.MathUtils.damp(gPitch, brake*0.085 - boost*0.055 + throttle*0.025, 6.5, dt);
    flinch = Math.max(flinch*Math.exp(-dt*6), shock);
    mend = THREE.MathUtils.damp(mend, repair ? 1 : 0, 7.5, dt); if (mend < 0.002) mend = 0; const stroke = Math.sin(t*13.2 + phase);
    const breath = 0.028*Math.sin(3.24*t+phase);
    pivot(bones[1], hip, gPitch + push*0.35 + breath + flinch*0.085 + mend*(0.085 + 0.018*stroke), look*0.24, -lean - mend*0.13);
    pivot(bones[2], neck, -gPitch*0.55 - push*0.32 + flinch*0.167*Math.sin(t*26) + 0.037*Math.cos(1.94*t) + mend*0.2, look*(1 - mend*0.5) + mend*0.34, lean*0.64 + mend*0.06)
      .premultiply(bones[1]);
    for (let i = 0; i < 2; i++) {
      const arm = arms[i], j = 3 + i*3, side = i ? 1 : -1;
      if (rig.yoke) pivot(bones[j+2], arm.pivot, -gPitch*0.18, turn*0.34, -turn*0.16);
      else pivot(bones[j+2], arm.pivot, push*0.92 + side*turn*0.235, 0, -turn*0.105);
      a.copy(arm.a).applyMatrix4(bones[1]); h.copy(arm.h).applyMatrix4(bones[j+2]);
      const free = i === 0 ? cheer : mend;
      if (i === 1 && free > 0) { const l = arm.upper + arm.lower; raised.set(a.x + side*0.17*l, a.y - (0.6 - 0.085*stroke)*l, a.z + (0.42 + 0.03*stroke)*l); h.lerp(raised, free); }
      else if (free > 0.001) { const l = arm.upper + arm.lower, wave = Math.sin(t*7.4 + phase); raised.set(a.x + side*(0.2 + 0.11*wave)*l, Math.min(a.y + (0.9 - 0.03*wave*wave)*l, ceiling - 0.14), a.z + 0.16*l); h.lerp(raised, free); }
      axis.subVectors(h, a);
      const l = clamp(axis.length(), Math.abs(arm.upper-arm.lower)+1e-5, arm.upper+arm.lower-1e-5);
      axis.normalize();
      const reach = (l*l+arm.upper**2-arm.lower**2)/(2*l);
      pole.set(side*(0.09 + 0.3*free),-0.11,-0.02 - (i === 1 ? 0.2*free : 0)); pole.addScaledVector(axis,-pole.dot(axis)).normalize();
      b.copy(a).addScaledVector(axis, reach).addScaledVector(pole,Math.sqrt(Math.max(0,arm.upper**2-reach**2)));
      aim(bones[j], arm.a, arm.b, a, b); aim(bones[j+1],arm.b,arm.h,b,h);
      bones[9+i].copy(bones[free > 0.001 ? j+1 : j+2]);
    }
    for (const draw of draws) draw?.(bones);
  };
}