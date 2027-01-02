// ===== Ash that never stops falling (plan step 2NB, Aschefall-Sprint) =====
// The flakes are the snow of the particle system in another colour (`Particles.initAmbient('ash')`). Here is what the whole course shares: how
// thick it falls at a moment, and the tall veils that drift over the land. One sees a veil on the horizon before the view closes in. All of it
// follows from the clock of the world, so that a replay and a second player stand in the same ash. Looks only: nobody gets slower in it.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { dice } from './buildings';
import { WX, WZ } from './duneSand';
import { DAYLIGHT } from './render/glacier';
import { macroTexture } from './textures';
import { uniform } from './render/shared';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { attribute, cameraPosition, float, fract, mix, oneMinus, smoothstep, texture, time, uv, varying, vec2, vec3, vec4 } = TSL;

/** the course on which it falls in every weather */
export const fallsAsh = (course: string): boolean => course === 'ashfall';
/** Seconds from one wave to the next, when the first one comes, and how dense the haze is at its height (1/m). At 0.0042 a rival shows from some
 *  400 m on: three seconds at 130 m/s. Do not raise it. */
export const WAVE_EVERY = 46, WAVE_FIRST = 14, ASH_THICK = 0.0042;
/** what lies on the pods after a while (sRGB) */
export const ASH_GREY = '#7c7874';

const ease = (a: number, b: number, x: number) => { const c = Math.min(1, Math.max(0, (x - a) / (b - a))); return c * c * (3 - 2 * c); };
/** 0 = it falls quietly … 1 = the wave stands over the road. Rises in 8 s, stays 6 s, clears in 11 s. */
export function ashWave(t: number): number {
  if (t < WAVE_FIRST) return 0; const n = Math.floor((t - WAVE_FIRST) / WAVE_EVERY), u = t - WAVE_FIRST - n * WAVE_EVERY;
  return (0.68 + 0.32 * Math.abs(Math.sin(n * 2.4 + 1))) * ease(0, 8, u) * (1 - ease(14, 25, u));
}
/** The haze of this moment: what the weather brings, thickened by the wave and never thinned. `scale` = draw distance and haze of the settings. */
export const ashHaze = (own: number, wave: number, scale = 1): number => own + Math.max(0, ASH_THICK * scale - own) * wave;

/** How many veils drift about, in a square of `SPAN` metres round the eye, and how fast the wind takes them along (m/s). */
export const VEILS = 15, SPAN = 2600, PACE = 7.5;
const WAVE = uniform(0);
/** A veil: streaks of ash that hang from the smoke, thicker in a wave. Turned to the eye, gone near it and far out. */
export function veilSkin(): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }), home = attribute('aHome', 'vec3'), size = attribute('aSize', 'vec2'), u = uv(), mac = macroTexture(); m.name = 'Aschefahne';
  const rel = fract(home.xy.mul(SPAN).add(vec2(WX, WZ).mul(time.mul(PACE))).sub(cameraPosition.xz).div(SPAN).add(0.5)).sub(0.5).mul(SPAN), far = rel.length(), dir = rel.div(far.max(1)), wide = u.x.sub(0.5).mul(size.x), lean = u.y.mul(size.y).mul(0.17);
  m.positionNode = vec3(cameraPosition.x.add(rel.x).sub(dir.y.mul(wide)).add(lean.mul(WX)), cameraPosition.y.sub(80).add(u.y.mul(size.y)), cameraPosition.z.add(rel.y).add(dir.x.mul(wide)).add(lean.mul(WZ)));
  const seen = varying(smoothstep(230, 560, far).mul(oneMinus(smoothstep(1010, 1290, far)))), sd = varying(home.z), big = texture(mac, vec2(u.x.mul(size.x).div(330).add(sd.mul(7)), u.y.mul(size.y).div(1500).add(time.mul(0.011)))).r, thin = texture(mac, vec2(u.x.mul(size.x).div(74).add(sd.mul(3)), u.y.mul(size.y).div(560).add(time.mul(0.029)))).g;
  const streak = smoothstep(0.32, 0.74, big.mul(0.64).add(thin.mul(0.42))), edge = smoothstep(0, 0.24, u.x).mul(oneMinus(smoothstep(0.76, 1, u.x))), high = oneMinus(smoothstep(0.5, 1, u.y));
  m.colorNode = vec4(mix(vec3(0.0065, 0.0062, 0.006), vec3(0.031, 0.0295, 0.029), DAYLIGHT) /* (2NZB: falling ash is darker than the smoke behind it; before, the sheets hung there like beams of light) */.mul(thin.mul(0.4).add(0.8)), streak.mul(edge).mul(high).mul(seen).mul(mix(float(0.3), float(0.74), WAVE))); return m;
}
export class AshVeils {
  readonly mesh: THREE.Mesh;
  constructor(n = VEILS) {
    const r = dice(9101), home: number[] = [], size: number[] = [], uvs: number[] = [], idx: number[] = [], pos: number[] = [];
    for (let i = 0; i < n; i++) { const x = r(), z = r(), w = 190 + 300 * r(), h = 210 + 170 * r(), s = r(); for (let c = 0; c < 4; c++) { pos.push(0, 0, 0); home.push(x, z, s); size.push(w, h); uvs.push(c & 1, c >> 1); } idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2); }
    const g = new THREE.BufferGeometry(); for (const [name, data, k] of [['position', pos, 3], ['aHome', home, 3], ['aSize', size, 2], ['uv', uvs, 2]] as const) g.setAttribute(name, new THREE.Float32BufferAttribute(data, k)); g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, veilSkin()); this.mesh.name = 'Aschefahne'; this.mesh.frustumCulled = false; this.mesh.renderOrder = 7;
  }
  update(t: number) { WAVE.value = ashWave(t); }
  dispose() { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); this.mesh.removeFromParent(); }
}
