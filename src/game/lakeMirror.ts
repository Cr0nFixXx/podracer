import * as THREE from 'three/webgpu';
import { uniform } from 'three/tsl';
import type { PodState } from './physics';
import type { TrackData } from './trackBuilder';
import { SURF, surfaceOf } from './surfaces';
import type { World } from './world';

/** Only beacons and the actual articulated pods are on this layer. It never
 * renders the terrain, shadow maps or another reflection, even on a water world. */
export const MIRROR_LAYER = 23;

/** SSR cannot see the underside of a pod, nor its off-screen tail. Use the
 * basin's known plane for these close objects and leave scenery to SSR. */
export class LakeMirror {
  readonly target = new THREE.RenderTarget(1, 1, { type: THREE.HalfFloatType, generateMipmaps: false });
  readonly amount = uniform(0);
  private camera = new THREE.PerspectiveCamera();
  private ambient = new THREE.HemisphereLight(0xeaf1ff, 0x857565, 1.32);
  private size = new THREE.Vector2();
  private forward = new THREE.Vector3();
  private clearColor = new THREE.Color();
  private members = new Map<THREE.Group, boolean>();

  constructor(private renderer: THREE.WebGPURenderer, private scene: THREE.Scene, private scale: number) {
    this.target.texture.name = 'LakeMirror.pods';
    this.resize();
    renderer.initRenderTarget(this.target);
    this.ambient.layers.set(MIRROR_LAYER);
    scene.add(this.ambient);
  }

  private resize() {
    this.renderer.getDrawingBufferSize(this.size);
    const res = Math.min(this.scale, Math.sqrt(1970000 / Math.max(1, this.size.x * this.size.y)));
    this.target.setSize(Math.max(1, Math.round(this.size.x * res)), Math.max(1, Math.round(this.size.y * res)));
  }

  private include(pod: PodState, visible: boolean) {
    const group = pod.visual?.group;
    if (!group || this.members.get(group) === visible) return;
    this.members.set(group, visible);
    group.traverse(o => visible ? o.layers.enable(MIRROR_LAYER) : o.layers.disable(MIRROR_LAYER));
  }

  /** Both pod LODs are visible during loading. Warm their actual mirror
   * pipelines with the same lights, camera, formats and attachments as in race. */
  warmup(view: THREE.PerspectiveCamera, pods: PodState[]) {
    for (const p of pods) this.include(p, true);
    const saved: THREE.Object3D[] = [];
    this.scene.traverse(obj => {
      if (obj.layers.isEnabled(MIRROR_LAYER) && obj.frustumCulled) { saved.push(obj); obj.frustumCulled = false; }
    });
    this.target.scissor.set(0, 0, 2, 2); this.target.scissorTest = true;
    try { this.reflect(view, view.position.y - 4); }
    finally {
      this.target.scissorTest = false;
      for (const obj of saved) obj.frustumCulled = true;
      for (const p of pods) this.include(p, false);
    }
  }

  draw(view: THREE.PerspectiveCamera, racer: PodState, pods: PodState[], td: TrackData) {
    this.amount.value = 0;
    if (racer.path !== 0) return;
    const samples = td.main.samples, s = samples[racer.idx];
    if (!s?.lake) return;
    const ice = s.surf === SURF.icelake, { liquid } = surfaceOf(s.surf);
    if (!ice && (!liquid || liquid === 'lava')) return;
    const level = (s.lakeY ?? s.y) + (ice ? 0.04 : -0.22);
    if (view.position.y < level + 0.2 || view.position.y > level + 52) return;
    let margin = 1;
    while (margin < 8 && samples[racer.idx - margin]?.lake && samples[racer.idx + margin]?.lake) margin++;
    this.amount.value = THREE.MathUtils.smoothstep(margin, 1, 8) * (ice || liquid === 'mirror' ? 0.72 : 0.47);
    if (!this.amount.value) return;

    this.resize();
    for (const pod of pods) {
      const near = pod.path === 0 && !!samples[pod.idx]?.lake && Math.abs(pod.pos.y - level) < 16 && pod.pos.distanceToSquared(view.position) < 86**2;
      this.include(pod, near);
    }
    this.reflect(view, level);
  }

  private reflect(view: THREE.PerspectiveCamera, level: number) {
    const r = this.renderer, v = this.camera;
    v.copy(view, false); v.layers.set(MIRROR_LAYER);
    v.position.y = level * 2 - view.position.y;
    view.getWorldDirection(this.forward); this.forward.y *= -1;
    // Reflect the camera and invert its up axis. The composite flips image Y back.
    v.up.set(0, 1, 0).applyQuaternion(view.quaternion);
    v.up.set(-v.up.x, v.up.y, -v.up.z);
    v.lookAt(this.forward.add(v.position));
    const lastTarget = r.getRenderTarget(), alpha = r.getClearAlpha();
    r.getClearColor(this.clearColor);
    try {
      r.setRenderTarget(this.target); r.setClearColor(0, 0);
      r.render(this.scene, v);
    } finally {
      r.setRenderTarget(lastTarget); r.setClearColor(this.clearColor, alpha);
    }
  }

  dispose() { this.members.clear(); this.scene.remove(this.ambient); this.target.dispose(); }
}

/** One representative per material in the main MRT, including the little flat
 * cave portals first seen on the approach to the ice lake, and its beacons. */
export function warmLakeSurfaces(world: World) {
  const beforeLake = new Set(['groundBlend', 'ground', 'caveRockFlat', 'caveRock', 'melt']);
  const saved: THREE.Mesh[] = [], seen = new Set<THREE.Material | THREE.Material[]>();
  const candidates = [...world.glossy];
  world.group.traverseVisible(obj => {
    if (obj instanceof THREE.Mesh && (obj.name === 'snowDeck' || obj.layers.isEnabled(MIRROR_LAYER) || beforeLake.has(obj.material.name))) candidates.push(obj);
  });
  for (const mesh of candidates) {
    if (!mesh.frustumCulled || seen.has(mesh.material)) continue;
    seen.add(mesh.material); saved.push(mesh); mesh.frustumCulled = false;
  }
  return () => { for (const mesh of saved) mesh.frustumCulled = true; };
}