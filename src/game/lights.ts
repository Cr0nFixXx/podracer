import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import type { HeroAssembly, RivalAssembly } from './podAssembly';
import { engineGeo } from './podParts';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { abs, dot, normalView, positionViewDirection, pow, uniform, uv, vec3 } = TSL;

/** Two banks of white projectors, with a coloured position strip on each brow. */
export const runningLights = [
  new THREE.Color(2.4, 2.6, 3.1), new THREE.Color(2.4, 2.6, 3.1),
  new THREE.Color(0.25, 2.6, 0.5), new THREE.Color(2.8, 0.22, 0.16),
];

// Angle from the crown, number of projector cells, total span, height, colour.
// Negative angles place the cluster inboard, between the steering vanes.
const lampPlans: Record<string, [number, number, number, number, number]> = {
  aurora:  [-13, 3, 0.42, 0.075, 0xffedcf], brute:  [0,  2, 0.74, 0.150, 0xffd49c],
  gasvaro: [-16, 3, 0.64, 0.17, 0xfff1ce], bomquad:[-62, 2, 0.44, 0.16, 0xfce7b4],
  mavik:   [-35, 1, 0.36, 0.14, 0xa6e8ff], rattis: [10, 2, 0.55, 0.18, 0xe0ffef],
  aldo:    [-53, 3, 0.78, 0.19, 0xffdea9], teemo:  [180, 2, 0.62, 0.11, 0xffe8bc],
  elana:   [-28, 1, 0.45, 0.14, 0xcfe5ff], odo:    [180, 3, 0.72, 0.085, 0xffdaaa], // (a light bar under the chin)
  cyclone: [15,  3, 0.83, 0.15, 0xe1f9ff], halo:   [-79, 1, 0.32, 0.13, 0xd5f4ff],
  manta:   [0,   2, 0.71, 0.14, 0xc1e1ff], volt:   [-69, 3, 0.72, 0.18, 0xd9ddff],
  kestrel: [-28, 2, 0.46, 0.105, 0xffebcb], vanta:  [-73, 1, 0.51, 0.23, 0xc4dfff],
  codex:   [-71, 2, 0.69, 0.21, 0xbceaff], vesper: [-26, 3, 0.61, 0.15, 0xf4deff],
  bastion: [0,   3, 0.96, 0.20, 0xffe8c2], gpt01:  [-77, 2, 0.81, 0.19, 0xb7f3ff],
  silex:   [-50, 3, 0.57, 0.18, 0xf2dcff], nautil: [-19, 1, 0.30, 0.095, 0xe4fffa],
  vortex:  [-48, 3, 0.91, 0.23, 0xfff1d8], khepra: [9,  2, 0.63, 0.24, 0xffdb99],
  helix:   [-31, 2, 0.36, 0.090, 0xbcefff], cinder: [-18, 2, 0.36, 0.085, 0xffe4bb],
};

/** Where the lamps of an engine with an architecture of its own sit (plan step 3ZC): distance from its axis and place along it. In its mouth they stood in
 *  the way of the air: a bar on the collar, on the crown of the nacelle, under the chin. */
const lampSeats: Record<string, [number, number]> = { cinder: [1.335, 2.86], aurora: [1.083, 3.96], teemo: [1.070, 2.27] };

/** Near: relative to the actual moving engine, including its visual spacing.
 * Far: seated on the simplified barrel instead of a hidden articulated bank. */
export function lampSockets(id: string, model: HeroAssembly | RivalAssembly, seg: number, intake = 0, near?: THREE.Object3D) {
  const [degrees, count, span, height, tint] = lampPlans[id];
  return model.banks.map(({ pivot, side }) => {
    const list = model.layout.engines;
    let index = -1, front = -Infinity;
    list.forEach((e, i) => {
      if (Math.sign(e.x) !== side) return;
      const lip = e.z + engineGeo(e.spec, seg).hard.mouth.z;
      if (lip > front) { index = i; front = lip; }
    });
    const e = list[index], mouth = engineGeo(e.spec, seg).hard.mouth;
    const width = (span - 0.013 * (count - 1)) / count;
    const radius = (mouth.r + mouth.ri) * 0.5;
    const angle = degrees * Math.PI / 180;
    const length = intake ? 0.45 : 0.32;
    const fit = (offset: number, far: boolean) => {
      const seat = far ? undefined : lampSeats[id], r = far ? 0.82 * e.spec.R : seat?.[0] ?? radius;
      const roof = !far && id === 'brute', phi = mouth.slot || roof ? 0 : side * (angle + offset / r);
      let x = Math.sin(phi) * r, y = Math.cos(phi) * r;
      let z = far ? e.spec.L / 2 : seat?.[1] ?? mouth.z;
      // Slotted intakes have a lip rather than a circular rim. The Splitter
      // carries its lamp on the fixed crown, not its detachable nose petals.
      if (mouth.slot) {
        x = side * (mouth.slot[0] * 0.51 + offset);
        y = id === 'bastion' ? 0.5 : mouth.slot[1] + 0.068;
        if (!far && id === 'bastion') z -= 0.07;
      } else if (roof) { x = offset; y = 1.497; z = 3.34; } // (flat on the crown of the collar. Until 2026-12-30 it stood 34 cm above the steel, where the old hull had been)
      else if (!far && id === 'odo') { y = -1.075; z = 3.30; }
      const origin = new THREE.Vector3(e.x + x, e.y + y, e.z + z + (intake && !far ? 0.255 : 0.122));
      if (!far) origin.sub(pivot);
      return new THREE.Matrix4().makeRotationZ(-phi).setPosition(origin);
    };
    const size = new THREE.Vector3(width, height, length);
    const cells = (far: boolean) => Array.from({ length: count }, (_, i) =>
      fit((i - (count-1) / 2) * (width + 0.013), far).scale(size));
    const aim = new THREE.Matrix4().makeRotationX(0.066);
    const cone = (far: boolean) => new THREE.Matrix4().copyPosition(fit(0, far)).multiply(aim);
    return { index, side, near, cells: cells(false), distant: cells(true), cone: cone(false), farCone: cone(true),
      tint: new THREE.Color(tint).multiply(runningLights[side < 0 ? 0 : 1]), world: new THREE.Matrix4(), output: 0 };
  });
}

// The back of the machined casing sinks into the lip. The glass is recessed
// behind a double chamfer, with a reflector, heat fins and an inset marker.
function projector() {
  const vertices: number[] = [], colors: number[] = [], zones: number[] = [];
  const shell = new THREE.Color();
  type Point = [number, number, number];
  const quad = (a: Point, b: Point, c: Point, d: Point, hex: number, zone = 0) => {
    shell.setHex(hex);
    for (const p of [a,b,c,a,c,d]) { vertices.push(...p); colors.push(shell.r,shell.g,shell.b); zones.push(zone); }
  };
  const ring = (w: number, h: number, z: number): Point[] => [
    [-w,-h*0.56,z],[-w*0.8,-h,z],[w*0.8,-h,z],[w,-h*0.56,z],
    [w,h*0.57,z],[w*0.8,h,z],[-w*0.8,h,z],[-w,h*0.57,z],
  ];
  let prev = ring(0.36,0.37,-1);
  const join = (w: number, h: number, z: number, hex: number, zone = 0) => {
    const next = ring(w,h,z);
    for (let j=0;j<8;j++) { const k=(j+1)%8; quad(prev[j],prev[k],next[k],next[j],hex,zone); }
    prev=next;
  };
  join(0.5,0.5,-0.24,0x373a3f);
  join(0.5,0.5,0.024,0x16191d);
  join(0.465,0.44,0.083,0xb8baba);
  join(0.403,0.36,0.083,0x565960);
  join(0.37,0.315,-0.042,0x0c0f15);
  join(0.28,0.232,-0.013,0x97aab9,0.27);
  join(0,0,0.025,0xbac5cd,1);
  for (const x of [-0.135,0.135]) quad([x-0.013,-0.25,0.035],[x+0.013,-0.25,0.035],
    [x+0.013,0.25,0.035],[x-0.013,0.25,0.035],0x6b8996,0.48);
  for (const z of [-0.49,-0.35]) {
    const y = 0.51 + z * 0.12;
    quad([-0.34,y,z],[0.34,y,z],[0.34,y,z-0.057],[-0.34,y,z-0.057],0x94836c);
  }
  quad([-0.33,0.502,-0.06],[0.33,0.502,-0.06],[0.33,0.502,-0.185],[-0.33,0.502,-0.185],0x655144,-1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(vertices,3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors,3));
  g.setAttribute('lampZone', new THREE.Float32BufferAttribute(zones,1));
  g.computeVertexNormals();
  return g;
}

interface FittedPod {
  body: THREE.Object3D; engines: THREE.Object3D[]; engineOut: boolean[]; lamps: ReturnType<typeof lampSockets>;
}

/** A single opaque draw for all active headlight assemblies. */
export class Headlights {
  readonly mesh;
  private readonly flux;
  private readonly matrix = new THREE.Matrix4();
  private readonly dir = new THREE.Vector3();
  private readonly pos = new THREE.Vector3();

  constructor(count: number) {
    const g = projector(), n = count * 6;
    this.flux = new THREE.InstancedBufferAttribute(new Float32Array(n*4),4).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('lampFlux',this.flux);
    const m = new THREE.MeshStandardNodeMaterial({ vertexColors: true, metalness: 0.71, roughness: 0.28 });
    const zone = TSL.attribute('lampZone','float'), flux = TSL.attribute('lampFlux','vec4');
    const signal = TSL.mix(vec3(runningLights[2]),vec3(runningLights[3]),TSL.step(0,flux.w));
    m.emissiveNode = flux.xyz.mul(TSL.max(zone,0)).add(signal.mul(TSL.max(zone.negate(),0)).mul(abs(flux.w)));
    this.mesh = new THREE.InstancedMesh(g,m,n); this.mesh.name = 'intakeProjectors';
    this.mesh.frustumCulled = false; this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  }
  begin() { this.mesh.count = 0; }

  write(v: FittedPod, light: number, hpL: number, hpR: number, spot?: THREE.SpotLight | null) {
    let power = 0;
    if (spot) { spot.position.setScalar(0); spot.target.position.setScalar(0); }
    for (let i=0;i<v.lamps.length;i++) {
      const socket = v.lamps[i], far = socket.near?.visible === false, frame = far ? v.body : v.engines[i];
      frame.updateWorldMatrix(true, false);
      const hp = socket.side < 0 ? hpL : hpR;
      const output = v.engineOut[socket.index] ? 0 : THREE.MathUtils.smoothstep(hp, 6, 32);
      socket.output = output;
      const k = (0.16 + light * 0.84) * output;
      const tint = socket.tint;
      for (const cell of far ? socket.distant : socket.cells) {
        this.mesh.setMatrixAt(this.mesh.count, this.matrix.multiplyMatrices(frame.matrixWorld,cell));
        this.flux.setXYZW(this.mesh.count++, k*tint.r,k*tint.g,k*tint.b, socket.side*k*0.54);
      }
      socket.world.multiplyMatrices(frame.matrixWorld, far ? socket.farCone : socket.cone);
      if (spot) {
        spot.position.addScaledVector(this.pos.setFromMatrixPosition(socket.world), output);
        spot.target.position.addScaledVector(this.dir.set(0,0,1).transformDirection(socket.world), output);
        power += output;
      }
    }
    if (spot && power > 0) {
      spot.position.multiplyScalar(1 / power);
      spot.target.position.normalize().multiplyScalar(57).add(spot.position);
      spot.color.copy(v.lamps[0].tint).multiplyScalar(0.37);
    }
    return power / 2;
  }

  end() {
    this.mesh.visible = this.mesh.count > 0;
    this.mesh.instanceMatrix.needsUpdate = this.flux.needsUpdate = true;
  }
  dispose() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.mesh.dispose(); }
}

/** Soft light cone: narrow at the lamp (z = 0), 30 m long along +Z. Additive, brightest at the lamp, fading along the beam and
 *  towards its silhouette (no hard cone edge). `strength` 0..1 = how dark it is (lights fade in at dusk). */
export function makeBeams(count: number) {
  const geo = new THREE.CylinderGeometry(0.092, 3.3, 30, 18, 1, true); geo.rotateX(-Math.PI / 2); geo.translate(0, 0, 15);
  const strength = uniform(0);
  const mat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
  const facing = abs(dot(normalView, positionViewDirection));          // 1 = surface faces the camera, 0 = silhouette
  mat.colorNode = TSL.attribute('beamFlux','vec3');
  const flux = new THREE.InstancedBufferAttribute(new Float32Array(count*3),3).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('beamFlux',flux);
  mat.opacityNode = pow(uv().y, 1.8).mul(pow(facing, 1.7)).mul(strength).mul(0.075);
  const mesh = new THREE.InstancedMesh(geo, mat, count); mesh.frustumCulled = false; mesh.renderOrder = 4; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mat.forceSinglePass = true;
  return { mesh, flux, strength: strength as { value: number } };
}
