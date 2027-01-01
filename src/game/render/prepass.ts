// ===== Pre-pass of the next chain =====
// Draws the solid scene once without light and stores what the screen-space effects need: depth, two normals, material and motion.
// The lit pass comes afterwards and can therefore read occlusion and contact shadows WHILE it lights a surface, instead of darkening
// the finished picture (that painted the outlines the classic chain is known for).
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { mirrorSurface } from './reflections';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const {
  Fn, cameraViewMatrix, metalness, modelViewMatrix, mrt, normalView, packNormalToOctahedral, pass, perspectiveDepthToViewZ, positionLocal, positionWorld,
  roughness, sample, unpackOctahedralToNormal, uniform, vec4, velocity, velocityViewZ,
} = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

/** Where a point of the surface was one frame ago, as a screen offset (xy, clip space) and a change of view depth (z).
 *  - Most objects: three's own node, which knows the previous matrix of the object, of the instance and of the batch.
 *  - Materials that move their vertices (wind, waves, furrows, dents): three compares the moved vertex with the unmoved one, and a
 *    resting ground gets a speed. They are carried rigidly with their object; the sway itself is smaller than a pixel per frame.
 *  - `userData.seen`: a pane that shows something far behind it (seaView.ts): the place that is seen there, in the world. Its depth stays that of the pane.
 *  - `userData.world`: a mesh that follows the camera in steps while its vertices stay in the world (sand, snow, water and lava decks). */
const motion = Fn((_p: N, builder: N) => {
  const m = builder?.material, v = velocity as N;
  if (m?.userData?.seen) { const q = vec4(m.userData.seen, 1), a = v.currentProjectionMatrix.mul(cameraViewMatrix.mul(q)), b = v.previousProjectionMatrix.mul(v.previousCameraViewMatrix.mul(q)); return vec4(a.xy.div(a.w).sub(b.xy.div(b.w)).add(velocity.mul(0)), velocityViewZ, 1); }
  if (!m?.positionNode && !m?.vertexNode && !m?.userData?.world) return vec4(velocity, velocityViewZ, 1);
  const world = !!m.userData?.world, here = world ? cameraViewMatrix.mul(vec4(positionWorld, 1)) : modelViewMatrix.mul(vec4(positionLocal, 1));
  const there = world ? v.previousCameraViewMatrix.mul(vec4(positionWorld, 1)) : v.previousCameraViewMatrix.mul(v.previousModelWorldMatrix).mul(vec4(positionLocal, 1));
  const a = v.currentProjectionMatrix.mul(here), b = v.previousProjectionMatrix.mul(there);
  // (the node itself has to take part, otherwise three does not refresh its matrices for this object)
  return vec4(a.xy.div(a.w).sub(b.xy.div(b.w)).add(velocity.mul(0)), here.z.sub(there.z), 1);
});

export class Prepass {
  readonly pass: N; readonly depth: N; readonly depthTex: THREE.DepthTexture;
  /** r reflectivity, g roughness, b surface tag, a metalness */ readonly surface: N;
  /** xy clip space, z view depth */ readonly velocity: N;
  /** the shading normal in view space, bump and all */ readonly normal: N;
  /** the calmer normal reflections use */ readonly mirrorNormal: N;
  private readonly near = uniform(0.8); private readonly far = uniform(9500);

  constructor(scene: THREE.Scene, private camera: THREE.PerspectiveCamera, env: { ice?: boolean }) {
    const p = this.pass = pass(scene, camera); p.name = 'Vorpass'; p.transparent = false;
    const { mirrorNormal, reflectivity, tag } = mirrorSurface(env);
    // the normals take the colour attachment: nothing asks for the lit colour, so this pass computes no light
    p.setMRT(mrt({ output: vec4(packNormalToOctahedral(normalView), packNormalToOctahedral(mirrorNormal)), surface: vec4(reflectivity, roughness, tag, metalness), velocity: motion() }));
    p.getTexture('surface').type = THREE.UnsignedByteType;
    const normals = p.getTexture('output'); normals.minFilter = normals.magFilter = THREE.NearestFilter; // (octahedral normals cannot be filtered across their folds)
    const n = p.getTextureNode('output');
    this.normal = sample((at: N) => unpackOctahedralToNormal(n.sample(at).rg)); this.mirrorNormal = sample((at: N) => unpackOctahedralToNormal(n.sample(at).ba));
    this.surface = p.getTextureNode('surface'); this.velocity = p.getTextureNode('velocity');
    this.depth = p.getTextureNode('depth'); this.depthTex = p.getTexture('depth');
    this.solidGround(scene);
  }
  /** view-space z (negative) at a uv */
  viewZ(at: N): N { return perspectiveDepthToViewZ(this.depth.sample(at).r, this.near, this.far); }

  /** Road edges blend into the country (`fade: 'soft'`) and are transparent for three, but they ARE the ground: they join this pass. */
  private solidGround(scene: THREE.Scene) {
    let list: THREE.Material[] | null = null;
    const draw = this.pass.updateBefore.bind(this.pass);
    this.pass.updateBefore = (frame: N) => {
      this.near.value = this.camera.near; this.far.value = this.camera.far;
      if (!list) { const set = new Set<THREE.Material>(); scene.traverse(o => { const m = (o as THREE.Mesh).material; for (const q of Array.isArray(m) ? m : m ? [m] : []) if (q.transparent && q.userData?.ground) set.add(q); }); list = [...set]; }
      for (const m of list) m.transparent = false;
      try { draw(frame); } finally { for (const m of list) m.transparent = true; }
    };
  }
  dispose() { this.pass.dispose?.(); }
}
