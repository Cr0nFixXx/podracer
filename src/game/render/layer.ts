// ===== A picture worked out from the pre-pass right before the lit pass draws (plan steps 1D, 1J) =====
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const { ivec2, screenUV, texture, textureLoad, textureSize, vec2 } = TSLmod as any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

/** A picture worked out from the pre-pass right before the lit pass draws. The materials bind it as a plain texture: a node with a pass of
 *  its own (`rtt`) would be set up – and compiled – again with every material that is built, in the middle of a race too. */
export class Layer {
  readonly target: THREE.RenderTarget; private readonly quad = new THREE.QuadMesh(new THREE.NodeMaterial()); private state: N; private readonly size = new THREE.Vector2();
  constructor(name: string, node: N, type: THREE.TextureDataType) {
    this.target = new THREE.RenderTarget(1, 1, { depthBuffer: false, type }); this.target.texture.name = name;
    const m = this.quad.material as THREE.NodeMaterial; m.name = name; m.fragmentNode = node; this.quad.name = name;
  }
  at(where: N): N { return texture(this.target.texture).sample(where); }
  /** the very pixel, unfiltered and without a sampler (a packed number must not be mixed with its neighbour) */
  texel(): N { const t = this.target.texture; return textureLoad(t, ivec2(screenUV.mul(vec2(textureSize(textureLoad(t)))))); }
  draw(renderer: THREE.WebGPURenderer) {
    this.state = THREE.RendererUtils.resetRendererState(renderer, this.state);
    const s = renderer.getDrawingBufferSize(this.size); this.target.setSize(s.x, s.y);
    renderer.setRenderTarget(this.target); this.quad.render(renderer);
    THREE.RendererUtils.restoreRendererState(renderer, this.state);
  }
  dispose() { this.target.dispose(); (this.quad.material as THREE.Material).dispose(); }
}
