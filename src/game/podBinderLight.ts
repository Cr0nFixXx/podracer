// Light of the energy binder on whatever lies below it (plan step 3D). No scene light: every lamp costs each material of the world two
// texture places. A box round the binder reads the finished depth instead and adds the light where the ground, a rock or a wall really is.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { lightOnly } from './render/exhaust';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { Fn, cameraFar, cameraNear, cameraWorldMatrix, clamp, dot, max, oneMinus, perspectiveDepthToViewZ, positionView, smoothstep, sqrt, userData, vec4, viewportDepthTexture } = TSL;

/** The light ends here (m). */
const REACH = 7;
let cache: THREE.MeshBasicNodeMaterial | null = null, box: THREE.BoxGeometry | null = null;

/** One material for all racers: `userData.lamp` = place in the world and strength, `userData.tone` = colour. */
export function floorLight() {
  if (cache) return cache;
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, side: THREE.BackSide, fog: false });
  lightOnly(m, Fn(() => {
    const lamp = userData('lamp', 'vec4'), z = perspectiveDepthToViewZ(viewportDepthTexture().r, cameraNear, cameraFar);
    const ground = cameraWorldMatrix.mul(vec4(positionView.xyz.mul(z.div(positionView.z)), 1)).xyz, way = lamp.xyz.sub(ground).toVar(), d2 = dot(way, way).toVar();
    // the hull has its own share of this light (`uArc`), so only what lies below the drive counts
    const below = smoothstep(0.55, 1.05, way.y), edge = oneMinus(clamp(d2.div(REACH * REACH), 0, 1)), facing = way.y.div(sqrt(max(d2, 0.01))).mul(0.8).add(0.2);
    return userData('tone', 'vec3').mul(lamp.w).mul(edge.mul(edge)).mul(facing.max(0)).mul(below).div(d2.add(0.6));
  })());
  m.userData.shared = true;
  return cache = m;
}

/** Hangs the light on the frame of a racer; `at` = middle of its binder there. */
export class BinderLight {
  readonly mesh: THREE.Mesh;
  private readonly lamp = new THREE.Vector4(); private readonly tone = new THREE.Vector3(); private readonly world = new THREE.Vector3();
  constructor(frame: THREE.Object3D, private readonly at: THREE.Vector3) {
    box ??= new THREE.BoxGeometry(REACH * 2, REACH * 1.2, REACH * 2);
    const m = this.mesh = new THREE.Mesh(box, floorLight()); m.name = 'Binderlicht'; m.position.copy(at).y -= REACH * 0.4; m.renderOrder = 1; m.castShadow = m.receiveShadow = false; m.visible = false;
    m.userData.lamp = this.lamp; m.userData.tone = this.tone; frame.add(m);
    // (the matrices of this picture are ready only now)
    m.onBeforeRender = () => { this.world.copy(this.at).applyMatrix4(frame.matrixWorld); this.lamp.x = this.world.x; this.lamp.y = this.world.y; this.lamp.z = this.world.z; };
  }
  set(power: number, colour: THREE.Color) { this.mesh.visible = power > 0.02; this.lamp.w = power; this.tone.set(colour.r, colour.g, colour.b); }
}
