import * as THREE from 'three/webgpu';
import { uniform } from 'three/tsl';
import type { PodState } from './physics';
import type { TrackData } from './trackBuilder';
import { SURF, surfaceOf } from './surfaces';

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

  constructor(private renderer: THREE.WebGPURenderer, private scene: THREE.Scene, private scale: number) {
    this.target.texture.name = 'LakeMirror.pods';
    renderer.initRenderTarget(this.target);
    this.ambient.layers.set(MIRROR_LAYER);
    scene.add(this.ambient);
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

    const r = this.renderer, v = this.camera;
    r.getDrawingBufferSize(this.size);
    const res = Math.min(this.scale, Math.sqrt(1970000 / (this.size.x * this.size.y)));
    this.target.setSize(Math.max(1, Math.round(this.size.x * res)), Math.max(1, Math.round(this.size.y * res)));
    v.copy(view, false); v.layers.set(MIRROR_LAYER);
    v.position.y = level * 2 - view.position.y;
    view.getWorldDirection(this.forward); this.forward.y *= -1;
    // Reflect the camera and invert its up axis. The composite flips image Y back.
    v.up.set(0, 1, 0).applyQuaternion(view.quaternion);
    v.up.set(-v.up.x, v.up.y, -v.up.z);
    v.lookAt(this.forward.add(v.position));
    for (const pod of pods) {
      const near = pod.path === 0 && !!samples[pod.idx]?.lake && Math.abs(pod.pos.y - level) < 16 && pod.pos.distanceToSquared(view.position) < 86**2;
      pod.visual?.group.traverse(o => near ? o.layers.enable(MIRROR_LAYER) : o.layers.disable(MIRROR_LAYER));
    }
    const lastTarget = r.getRenderTarget(), alpha = r.getClearAlpha();
    r.getClearColor(this.clearColor);
    try {
      r.setRenderTarget(this.target); r.setClearColor(0, 0);
      r.render(this.scene, v);
    } finally {
      r.setRenderTarget(lastTarget); r.setClearColor(this.clearColor, alpha);
    }
  }

  dispose() { this.scene.remove(this.ambient); this.target.dispose(); }
}