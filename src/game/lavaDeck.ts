import * as THREE from 'three/webgpu';
import { abs, float, max, smoothstep, texture, uniform, vec2 } from 'three/tsl';
import { LavaField, LAVA_HEIGHT } from './lavaField';
import { WakeLayer } from './waterField';
import type { TrackData } from './trackBuilder';
import type { PodState } from './physics';

export type LavaDeck = ReturnType<typeof buildLavaDeck>;
export type LavaLook = LavaDeck['look'];

/** One texture for the whole volcanic track. The basin mesh and its shading read the same height. */
export function buildLavaDeck(level: number, resources: { dispose(): void }[]) {
  const wake = new WakeLayer('lava'), field = new LavaField(level);
  const { n, cell } = field;
  const tex = new THREE.DataTexture(field.bytes, n, n, THREE.RGBAFormat);
  tex.magFilter = tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true; resources.push(tex);
  const low = uniform(new THREE.Vector2()), direction = new THREE.Vector3();
  const toM = LAVA_HEIGHT * 255 / 127, offset = 128 / 255;
  const coords = (p: THREE.Node<'vec2'>) => {
    const uv = p.sub(low).div(n * cell), r = abs(uv.sub(0.5));
    const fade = smoothstep(0.369, 0.48, max(r.x, r.y)).oneMinus();
    return { uv, fade };
  };
  const look = {
    lift(p: THREE.Node<'vec2'>) {
      const { uv, fade } = coords(p);
      return texture(tex, uv).level(float(0)).r.sub(offset).mul(toM).mul(fade);
    },
    read(p: THREE.Node<'vec2'>) {
      const { uv, fade } = coords(p), t = texture(tex, uv);
      const u = vec2(1 / n, 0), v = vec2(0, 1 / n);
      const x = texture(tex, uv.add(u)).r.sub(texture(tex, uv.sub(u)).r);
      const z = texture(tex, uv.add(v)).r.sub(texture(tex, uv.sub(v)).r);
      return {
        heat: t.g.mul(fade), flow: t.ba.sub(offset).mul(fade), rise: t.r.sub(offset).mul(fade),
        slope: vec2(x, z).mul(toM / (2 * cell)).mul(fade),
      };
    },
  };
  return {
    field, look,
    update(cam: THREE.Camera, dt: number, td: TrackData, pods: PodState[] | null, wind: number) {
      cam.getWorldDirection(direction);
      field.moveTo(cam.position.x + direction.x * 22, cam.position.z + direction.z * 22);
      low.value.set(field.x0, field.z0);
      if (pods) wake.step(pods, td, field);
      field.step(dt, wind);
      if (field.dirty) { field.pack(); tex.needsUpdate = true; }
    },
  };
}