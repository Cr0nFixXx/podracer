import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PartBuilder, M4, cyl, rbox, torus, tube } from './podKit';
import type { EngineGeo, EngineSpec } from './podParts';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const HALF = Math.PI / 2;
const sides = [-1, 1];

/** Twin feed rails and a gimballed exit. Tangential frames on the shoulder keep
 * the hardware out of the swept area of the air brakes, even on the flat pods. */
export function driveTrain(pb: PartBuilder, eg: EngineGeo, seg: number) {
  const { body, nozzle, mouth, bottomMax } = eg.hard;
  const s = Math.min(1.09, body.r), span = body.zB - body.zA;
  const len = Math.min(2.48, Math.max(0.54, span * 0.83)), z = body.zA + span * 0.48;
  const ultra = seg >= 40;
  for (const side of sides) {
    const phi = side * 0.43;
    const seat = body.slot ? M4.t(side * body.slot[0] * 0.337, body.slot[1], z)
      : M4.trs(body.r * Math.sin(phi), body.r * Math.cos(phi), z, 0, 0, -phi);
    const frame = (x: number, y: number, u: number) => seat.clone().multiply(M4.t(x*s, y*s, u*len));
    const ram = (r: number, length: number, n = 6) => cyl(r*s, r*s, length*len, n).rotateX(HALF);
    pb.add('dark', rbox(0.25*s, 0.146*s, len, 0.01), frame(0, 0.04, 0));
    pb.add('chrome', ram(0.059, 0.92), frame(0, 0.198, 0));
    pb.add('copper', ram(0.106, 0.44, ultra ? 14 : 7), frame(0, 0.198, -0.14));
    for (const dir of sides) {
      pb.add('steel', rbox(0.253*s, 0.29*s, 0.087*len, 0.011), frame(0, 0.148, dir*0.424));
      pb.add('dark', ram(0.128, 0.048), frame(0, 0.198, -0.14 + dir*0.218));
      if (ultra) {
        pb.add('chrome', cyl(0.079*s, 0.079*s, 0.308*s, 10).rotateZ(HALF), frame(0, 0.216, dir*0.424));
        for (const x of sides) pb.add('copper', cyl(0.047*s, 0.047*s, 0.031*s, 6).rotateZ(HALF), frame(x*0.158, 0.216, dir*0.424));
        pb.add('steel', ram(0.116, 0.021, 10), frame(0, 0.198, -0.14 + dir*0.174));
      }
    }
    if (seg >= 24) {
      const end = V(side * 0.067, eg.pylon.y - 0.241, eg.pylon.z);
      const start = V(0, 0, 0).applyMatrix4(frame(0, 0.222, 0.423));
      const middle = start.clone().lerp(end, 0.5); middle.y += 0.131*s;
      pb.add('rubber', tube([start, middle, end], 0.036*s, ultra ? 14 : 6, 5));
      pb.add('chrome', ram(0.113, 0.046), frame(0, 0.197, 0.239));
    }
    if (ultra) {
      // Helical spring around the exposed piston rod, coiling between two stops.
      const wire = Array.from({ length: 41 }, (_, i) => {
        const turn = i * Math.PI / 4;
        return V(Math.cos(turn)*0.086*s, (0.198+Math.sin(turn)*0.086)*s, len*(0.104+i*0.003));
      });
      pb.add('steel', tube(wire, 0.009*s, 44, 4), seat);
      pb.add('dark', ram(0.071, 0.716), frame(-side*0.172, 0.086, -0.044));
      pb.add('glow', rbox(0.062*s, 0.031*s, len*0.47), frame(-side*0.174, 0.149, -0.024));
      const pipe = [V(-0.168*side*s, 0.104*s, -len*0.33), V(-0.161*side*s, 0.224*s, -len*0.392), V(0, 0.253*s, -len*0.409)];
      pb.add('copper', tube(pipe, 0.028*s, 9, 5), seat);
    }
  }

  // Actuator shoes bridge the shoulder to the nozzle. The forward pins are
  // visible from the chase camera. No elements enter the boost iris itself.
  if (seg < 24) return;
  const count = ultra ? 10 : 6;
  for (let i = 0; i < count; i++) {
    const u = (i + 0.5) / count, a = Math.PI * 2 * u, f = i < count / 2 ? 1 : -1;
    const r = Math.min(nozzle.r0 + 0.04*s, bottomMax - 0.079*s);
    const m = nozzle.slot ? M4.trs(nozzle.slot[0] * (4*(u % 0.5) - 1) * 0.87, f*(nozzle.slot[1]+0.065), nozzle.z, 0, 0, f < 0 ? Math.PI : 0)
      : M4.trs(Math.sin(a)*r, Math.cos(a)*r, nozzle.z, 0, 0, -a);
    pb.add('dark', rbox(0.152*s, 0.153*s, 0.229*s, 0.007), m.clone().multiply(M4.t(0, 0, s*0.109)));
    pb.add('chrome', cyl(0.04*s, 0.046*s, 0.372*s, 5).rotateX(1.28), m.clone().multiply(M4.t(0, s*0.065, s*0.314)));
    if (ultra) {
      pb.add('steel', cyl(0.069*s, 0.072*s, 0.313*s, 7).rotateX(1.22), m.clone().multiply(M4.t(0, s*0.151, s*0.567)));
      pb.add('copper', cyl(0.053*s, 0.056*s, 0.206*s, 7).rotateZ(HALF), m.clone().multiply(M4.t(0, 0, s*0.066)));
      pb.add('steel', cyl(0.047*s, 0.04*s, 0.056*s, 6).rotateX(HALF), m.clone().multiply(M4.t(0, 0, -s*0.022)));
    }
  }
  // Rear-quarter chase-visible hardware: dark recessed radiator-gill beds (under the live louvers),
  // twin pressure accumulators with steel straps, and crossover coolant manifold.
  const zGill = body.zA + span * 0.22, gillLen = Math.min(0.86 * s, Math.max(0.36, span * 0.28));
  for (const side of sides) {
    const phi = side * 0.62;
    const gm = body.slot ? M4.t(side * body.slot[0] * 0.52, body.slot[1], zGill)
      : M4.trs(body.r * Math.sin(phi), body.r * Math.cos(phi), zGill, 0, 0, -phi);
    pb.add('dark', new THREE.BoxGeometry(0.24 * s, 0.045 * s, gillLen), gm.clone().multiply(M4.t(0, 0.01 * s, 0)));
    pb.add('glow', new THREE.BoxGeometry(0.16 * s, 0.012 * s, gillLen * 0.82), gm.clone().multiply(M4.t(0, 0.028 * s, 0)));
    if (ultra) {
      // Anodized copper hydraulic accumulator bottle + clamping bands on the aft upper-quarter
      const ap = side * 0.92, az = Math.max(nozzle.z + 0.34 * s, body.zA + span * 0.08);
      const ar = body.slot ? 0 : Math.min(body.r * 0.96, eg.hard.sideMax - 0.14 * s);
      const am = body.slot ? M4.t(side * body.slot[0] * 0.72, body.slot[1] * 0.92, az)
        : M4.trs(ar * Math.sin(ap), ar * Math.cos(ap), az, 0, 0, -ap);
      pb.add('copper', cyl(0.056 * s, 0.056 * s, 0.36 * s, 8).rotateX(HALF), am.clone().multiply(M4.t(0, 0.048 * s, 0)));
      for (const dz of [-0.11, 0.11]) pb.add('steel', cyl(0.064 * s, 0.064 * s, 0.04 * s, 8).rotateX(HALF), am.clone().multiply(M4.t(0, 0.048 * s, dz * s)));
      pb.add('chrome', cyl(0.024 * s, 0.036 * s, 0.07 * s, 6).rotateX(HALF), am.clone().multiply(M4.t(0, 0.048 * s, -0.20 * s)));
      // Braided bypass hose looping from accumulator toward the nozzle collar
      const p0 = V(0, 0.05 * s, -0.18 * s).applyMatrix4(am);
      const p2 = body.slot ? V(side * body.slot[0] * 0.45, body.slot[1] * 0.85, nozzle.z + 0.16 * s)
        : V(Math.sin(side * 0.72) * (nozzle.r0 + 0.02 * s), Math.cos(side * 0.72) * (nozzle.r0 + 0.02 * s), nozzle.z + 0.18 * s);
      const p1 = p0.clone().lerp(p2, 0.5); p1.y += 0.07 * s;
      pb.add('rubber', tube([p0, p1, p2], 0.022 * s, 8, 5));
    }
  }
  if (!nozzle.slot && seg >= 28) {
    const rCol = Math.min(nozzle.r0 + 0.03 * s, bottomMax - 0.06 * s);
    pb.add('steel', torus(rCol, 0.018 * s, 4, ultra ? 20 : 14), M4.t(0, 0, nozzle.z + 0.24 * s));
  }
  if (!ultra) return;
  // Break up the outer rim with eight locking segments, or two banks of
  // machined clamps on vertically stacked and rectangular air intakes.
  for (let i = 0; i < 8; i++) {
    const f = i < 4 ? 1 : -1, a = (i + 0.5) * Math.PI * 0.25;
    const r = mouth.r * 0.963;
    const m = mouth.slot ? M4.trs(((i % 4) - 1.5)*mouth.slot[0]*0.475, f*mouth.slot[1], mouth.z, 0, 0, f < 0 ? Math.PI : 0)
      : M4.trs(r*Math.sin(a), r*Math.cos(a), mouth.z, 0, 0, -a);
    pb.add('dark', rbox(0.145*s, 0.067*s, 0.188*s), m.clone().multiply(M4.t(0, 0, -0.063*s)));
    pb.add('steel', rbox(0.08*s, 0.057*s, 0.137*s), m.clone().multiply(M4.t(0, 0.031*s, -0.027*s)));
    pb.add('copper', cyl(0.026*s, 0.025*s, 0.04*s, 6), m.clone().multiply(M4.t(0, 0.064*s, -0.013*s)));
  }
}

/**
 * Single merged, GPU-animated moving-parts mesh per engine (`mechMaterial`, zero per-frame CPU vertex work):
 *  kind 0: counter-rotating rear exhaust turbine wheel (+ 2nd intake compressor stage at seg >= 28)
 *  kind 1: 4 reciprocating shoulder hydraulic pump pistons & crosshead collars
 *  kind 2: active thermal radiator gills (hinge open with heat/throttle/boost)
 *  kind 3: telescoping chrome airbrake actuator rams (track the curved steering/brake flaps)
 *  kind 4: sliding afterburner/boost shroud ring & axial push-rods
 *  kind 5: twin active rear-shoulder aero trim vanes (deflect on steer, flare on brake)
 * Attributes: position, normal, uv, color, aMech(kind, px, py, pz), aAxis(ax, ay, az, param).
 */
export function buildEngineMech(eg: EngineGeo, spec: EngineSpec, seg: number): THREE.BufferGeometry | undefined {
  if (seg < 20) return undefined;
  const { body, nozzle, mouth, tail, bottomMax, sideMax } = eg.hard;
  const hi = seg >= 28, ultra = seg >= 40;
  const s = Math.max(0.45, Math.min(1.09, body.r)), span = body.zB - body.zA;
  const len = Math.min(2.48, Math.max(0.54, span * 0.83)), zMid = body.zA + span * 0.48;
  const list: THREE.BufferGeometry[] = [];
  const tmpC = new THREE.Color();

  const add = (
    raw: THREE.BufferGeometry, m: THREE.Matrix4 | null, hex: number,
    kind: number, piv: [number, number, number], axis: [number, number, number], param: number,
  ) => {
    const g = raw.index ? raw.clone() : raw.clone();
    raw.dispose();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k);
    if (m) g.applyMatrix4(m);
    if (!g.attributes.normal) g.computeVertexNormals();
    const n = g.attributes.position.count;
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2));
    if (!g.index) { const ix = new Uint32Array(n); for (let i = 0; i < n; i++) ix[i] = i; g.setIndex(new THREE.BufferAttribute(ix, 1)); }
    const col = new Float32Array(n * 3), mech = new Float32Array(n * 4), ax = new Float32Array(n * 4);
    tmpC.setHex(hex);
    for (let i = 0; i < n; i++) {
      col[i * 3] = tmpC.r; col[i * 3 + 1] = tmpC.g; col[i * 3 + 2] = tmpC.b;
      mech[i * 4] = kind; mech[i * 4 + 1] = piv[0]; mech[i * 4 + 2] = piv[1]; mech[i * 4 + 3] = piv[2];
      ax[i * 4] = axis[0]; ax[i * 4 + 1] = axis[1]; ax[i * 4 + 2] = axis[2]; ax[i * 4 + 3] = param;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('aMech', new THREE.BufferAttribute(mech, 4));
    g.setAttribute('aAxis', new THREE.BufferAttribute(ax, 4));
    g.morphAttributes = {}; g.clearGroups();
    list.push(g);
  };

  // 0. Counter-rotating rear exhaust turbine wheel (silhouetted directly against the glowing throat!)
  const zWheel = nozzle.z + Math.min(0.036 * spec.L, 0.28);
  if (!nozzle.slot) {
    const rw = nozzle.r0 * 0.64, nb = ultra ? 12 : hi ? 9 : 7;
    const piv: [number, number, number] = [0, 0, zWheel];
    add(new THREE.CylinderGeometry(rw * 0.30, rw * 0.34, 0.08 * s, ultra ? 10 : 7).rotateX(HALF), M4.t(0, 0, zWheel), 0x3b404a, 0, piv, [0, 0, 1], -1.35);
    for (let i = 0; i < nb; i++) {
      const a = (i / nb) * Math.PI * 2;
      const bm = M4.trs(Math.sin(a) * rw * 0.62, Math.cos(a) * rw * 0.62, zWheel, 0, 0, -a).multiply(M4.trs(0, 0, 0, 0, 0.52, 0));
      add(new THREE.BoxGeometry(rw * 0.14, rw * 0.66, 0.024 * s), bm, i % 2 ? 0x5c6370 : 0x8a6246, 0, piv, [0, 0, 1], -1.35);
    }
    if (hi) add(new THREE.TorusGeometry(rw * 0.94, rw * 0.032, 4, ultra ? 16 : 12), M4.t(0, 0, zWheel), 0x454b56, 0, piv, [0, 0, 1], -1.35);
    // Secondary counter-rotating compressor stage inside enclosed intakes
    if (hi && !eg.openRotor && !mouth.slot && mouth.ri > 0.28) {
      const rc = mouth.ri * 0.78, zc = eg.fanZ - Math.min(0.14, 0.022 * spec.L), nb2 = ultra ? 10 : 7;
      const piv2: [number, number, number] = [0, 0, zc];
      for (let i = 0; i < nb2; i++) {
        const a = (i / nb2) * Math.PI * 2 + 0.2;
        const bm = M4.trs(Math.sin(a) * rc * 0.58, Math.cos(a) * rc * 0.58, zc, 0, 0, -a).multiply(M4.trs(0, 0, 0, 0, -0.48, 0));
        add(new THREE.BoxGeometry(rc * 0.15, rc * 0.72, 0.02 * s), bm, 0x7c8490, 0, piv2, [0, 0, 1], -0.82);
      }
    }
  } else {
    const [sw, sh] = nozzle.slot, rw = Math.min(sh * 0.68, sw * 0.28);
    for (const fx of [-0.55, 0, 0.55]) {
      const cx = fx * sw, piv: [number, number, number] = [cx, 0, zWheel], dir = fx === 0 ? 1.4 : -1.4;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const bm = M4.trs(cx + Math.sin(a) * rw * 0.52, Math.cos(a) * rw * 0.52, zWheel, 0, 0, -a).multiply(M4.trs(0, 0, 0, 0, 0.45, 0));
        add(new THREE.BoxGeometry(rw * 0.18, rw * 0.85, 0.025), bm, 0x5c6370, 0, piv, [0, 0, 1], dir);
      }
    }
  }

  // 1. Reciprocating shoulder hydraulic pump pistons & sliding crosshead collars (on driveTrain rails)
  const stroke = Math.min(0.14 * s, len * 0.11);
  for (let si = 0; si < 2; si++) {
    const side = sides[si], phi = side * 0.43;
    const seat = body.slot ? M4.t(side * body.slot[0] * 0.337, body.slot[1], zMid)
      : M4.trs(body.r * Math.sin(phi), body.r * Math.cos(phi), zMid, 0, 0, -phi);
    const count = hi ? 2 : 1;
    for (let k = 0; k < count; k++) {
      const u = k === 0 ? 0.18 : -0.32, ph = si * Math.PI * 0.5 + k * Math.PI;
      const fm = seat.clone().multiply(M4.t(0, 0.198 * s, u * len));
      const p = V(0, 0, 0).applyMatrix4(fm);
      add(new THREE.CylinderGeometry(0.124 * s, 0.124 * s, 0.11 * len, ultra ? 10 : 6).rotateX(HALF), fm, k === 0 ? 0xd9e0e8 : 0xd48752, 1, [p.x, p.y, p.z], [0, 0, stroke], ph);
      if (ultra) {
        add(new THREE.BoxGeometry(0.28 * s, 0.075 * s, 0.055 * len), seat.clone().multiply(M4.t(0, 0.24 * s, u * len)), 0x9aa2ae, 1, [p.x, p.y, p.z], [0, 0, stroke], ph);
      }
    }
  }

  // 2. Active thermal radiator gills (hinge outward on heat, throttle & boost)
  const nGills = ultra ? 5 : hi ? 4 : 3;
  const zGill = body.zA + span * 0.22, gillLen = Math.min(0.86 * s, Math.max(0.36, span * 0.28));
  const slatL = (gillLen / nGills) * 0.86;
  for (const side of sides) {
    const phi = body.slot ? 0 : side * 0.62;
    const gm = body.slot ? M4.t(side * body.slot[0] * 0.52, body.slot[1], zGill)
      : M4.trs(body.r * Math.sin(phi), body.r * Math.cos(phi), zGill, 0, 0, -phi);
    const tang: [number, number, number] = [Math.cos(phi), -Math.sin(phi), 0];
    for (let k = 0; k < nGills; k++) {
      const dz = ((k + 0.5) / nGills - 0.5) * gillLen + slatL * 0.45;
      const hp = V(0, 0.036 * s, dz).applyMatrix4(gm);
      const sm = gm.clone().multiply(M4.t(0, 0.04 * s, dz - slatL * 0.5));
      add(new THREE.BoxGeometry(0.22 * s, 0.018 * s, slatL), sm, k % 2 ? 0x8f97a3 : 0x525864, 2, [hp.x, hp.y, hp.z], tang, k * 0.55 + (side > 0 ? 1.1 : 0));
    }
  }

  // 3. Telescoping chrome hydraulic actuator rams linking the barrel to each curved steering/brake flap
  for (const f of eg.flaps) {
    const out = -f.sign, chord = f.curve?.chord ?? 1.4, fh = f.curve?.h ?? 0.9;
    const rodLen = Math.min(0.68, chord * 0.34);
    const ys = ultra ? [-0.17 * fh, 0.17 * fh] : [0];
    for (const dy of ys) {
      const px = f.pivot.x - out * 0.11, py = f.pivot.y + dy, pz = f.pivot.z - chord * 0.14;
      const piv: [number, number, number] = [px, py, pz];
      // Outer dark cylinder + inner gleaming chrome piston rod (tucked cleanly inside the closed flap)
      add(new THREE.CylinderGeometry(0.022 * s, 0.022 * s, rodLen, 5).rotateX(HALF), M4.t(px + out * 0.02, py, pz - rodLen * 0.5), 0xe2e8f0, 3, piv, [out, 0, 0], 0.55);
      if (hi) add(new THREE.CylinderGeometry(0.034 * s, 0.034 * s, rodLen * 0.42, 6).rotateX(HALF), M4.t(px + out * 0.01, py, pz - rodLen * 0.21), 0x383d47, 3, piv, [out, 0, 0], 0.05);
    }
  }

  // 4. Sliding afterburner/boost shroud collar & axial push-rods (slides aft & expands slightly under boost)
  const shStroke = Math.min(0.18, 0.14 * s);
  const zSh = nozzle.z + 0.11 * s;
  if (!nozzle.slot) {
    const rSh = Math.min(nozzle.r0 + 0.048 * s, bottomMax - 0.08 * s, sideMax - 0.08 * s);
    const nSeg = ultra ? 10 : hi ? 8 : 6;
    for (let i = 0; i < nSeg; i++) {
      const a = (i / nSeg) * Math.PI * 2;
      const sm = M4.trs(Math.sin(a) * rSh, Math.cos(a) * rSh, zSh, 0, 0, -a);
      add(new THREE.BoxGeometry(rSh * (Math.PI * 1.45 / nSeg), 0.042 * s, 0.14 * s), sm, i % 2 ? 0x6f7784 : 0x3c414b, 4, [0, 0, zSh], [0, 0, -shStroke], 0.032 * s);
      if (hi && i % 2 === 0) {
        add(new THREE.CylinderGeometry(0.019 * s, 0.019 * s, 0.26 * s, 5).rotateX(HALF), sm.clone().multiply(M4.t(0, 0.024 * s, 0.14 * s)), 0xd8dfe8, 4, [0, 0, zSh], [0, 0, -shStroke], 0.018 * s);
      }
    }
  } else {
    const [sw, sh] = nozzle.slot;
    for (const sy of sides) {
      add(new THREE.BoxGeometry(sw * 1.55, 0.045, 0.14), M4.t(0, sy * (sh + 0.045), zSh), 0x6f7784, 4, [0, 0, zSh], [0, 0, -shStroke], 0.02);
    }
  }

  // 5. Twin active rear-shoulder aero trim vanes (low-profile so tunnel clearance on stacked pods stays untouched)
  if (hi) {
    const zV = Math.max(nozzle.z + 0.28 * s, tail.z + 0.08);
    const vH = Math.min(0.18 * s, 0.16), vC = 0.42 * s;
    for (const side of sides) {
      const phi = body.slot ? 0 : side * 0.48;
      const rV = body.slot ? body.slot[1] : Math.min(tail.y * 0.96, body.r * 0.96);
      const px = body.slot ? side * body.slot[0] * 0.42 : Math.sin(phi) * rV;
      const py = body.slot ? rV : Math.cos(phi) * rV;
      const ax: [number, number, number] = [Math.sin(phi), Math.cos(phi), 0];
      const vm = M4.trs(px, py, zV, 0, 0, -phi).multiply(M4.trs(0, vH * 0.45, -vC * 0.35, -0.18, 0, 0));
      add(new THREE.BoxGeometry(0.024 * s, vH, vC), vm, 0xa8b0bc, 5, [px, py, zV], ax, side);
    }
  }

  if (!list.length) return undefined;
  const merged = mergeGeometries(list, false);
  list.forEach(g => g.dispose());
  if (!merged) throw new Error(`buildEngineMech: failed to merge moving parts for ${spec.style}`);
  merged.computeBoundingSphere(); merged.computeBoundingBox();
  return merged;
}

/** Steering-cable reels: metal cheeks and a return line attached to the
 * cockpit anchor, never to the pilot (the reels remain in cockpit view). */
export function cableWinches(pb: PartBuilder, anchors: THREE.Vector3[], ultra: boolean) {
  for (const p of anchors) {
    const side = Math.sign(p.x);
    const at = (x: number, y: number, z: number) => M4.t(p.x + side*x, p.y + y, p.z + z);
    pb.add('dark', rbox(0.213, 0.139, 0.336, 0.008), at(0, -0.128, -0.037));
    pb.add('copper', cyl(0.088, 0.088, 0.158, 10).rotateZ(HALF), at(0, -0.031, -0.067));
    for (const s of sides) pb.add('steel', cyl(0.117, 0.117, 0.026, 10).rotateZ(HALF), at(s*0.089, -0.031, -0.067));
    if (!ultra) continue;
    pb.add('chrome', cyl(0.051, 0.051, 0.24, 8).rotateZ(HALF), at(0, -0.031, -0.067));
    pb.add('rubber', tube([V(0, 0, 0), V(0.101*side, 0.034, -0.201), V(0.108*side, -0.013, -0.388), V(0.064*side, -0.141, -0.55)], 0.029, 16, 6), at(0.023, -0.047, -0.065));
    for (let i = 0; i < 5; i++) pb.add('dark', torus(0.092, 0.012, 4, 12), at(0.031*(i-2), -0.031, -0.067).multiply(M4.trs(0, 0, 0, 0, HALF)));
    for (const z of [-0.153, 0.087]) pb.add('chrome', cyl(0.027, 0.028, 0.051, 6), at(0.073, -0.06, z));
  }
}