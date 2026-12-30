// ===== Sun shadows: range, depth and soft ends (2026-11-23) =====
// Reported by the user after a test drive on „Ultra": „eine Schattenwand schiebt sich vor dem Pod her" – the shadow of a canyon wall
// ended in a line about 100 m ahead of the pod and travelled with it. Two causes, both fixed here:
//  1. Cascaded shadows („Ultra"): three's CSMShadowNode clones the sun's shadow camera for every cascade (near 20, far 620) and puts
//     each cascade's light `lightMargin` up-sun of the cascade's box. The far cascade's box is about 2000 m across – its depth range
//     ended in mid-air above the ground, so the far cascade shaded almost nothing and all shadows stopped at the split (104 m).
//     → every cascade gets a depth range that spans its whole box (`tune`), a bias in metres and a normal offset by its texel size.
//  2. One shadow map (other presets): outside the map a fragment simply counts as lit – a hard line 148 m ahead.
//     → a larger box, placed further ahead, and the shadow fades out over the outer fifth of the map (`fade` below).
// The light stands `SH_BACK` up-sun of what it shades. Two reasons: tall casters far up-sun still have to throw their shadow, and
// under a low sun (dusk: 4.5°) the square of the map lies stretched 13-fold on the ground – with the light only 360 m back, most of
// the map lay behind the light or beyond its far plane.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { CSMShadowNode } from 'three/examples/jsm/csm/CSMShadowNode.js';
import { uniform } from './render/shared';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { abs, dot, float, max, mix, positionWorld, shadow, smoothstep } = TSL;

/** Distance of the shadow light up-sun of its target (single map) / of a cascade's box (CSM `lightMargin`), metres. */
export const SH_BACK = 2000;
/** Single map: how far beyond its target the light still shades (the ground under a low sun: half the box ÷ tan 4.5°). */
export const SH_BEYOND = 2400;
/** One shadow map, by shadow quality 1 … 3: half width of the box, how far ahead of the player its centre lies, map size. */
export const SH_BOX = [
  { ext: 0, ahead: 0, map: 0 },
  // 2026-11-25, user: "Schatten-Auflösung erhöhen" – the maps were 1024 / 1536 / 2048 (23 / 20 / 18 cm per texel). With cascades
  // every cascade gets the map of the chosen quality: the near one (0 … 112 m) then has 8 cm per texel at quality 3.
  { ext: 120, ahead: 76, map: 2048 },  // reaches 196 m ahead, 12 cm per texel
  { ext: 150, ahead: 95, map: 3072 },  // 245 m, 10 cm
  { ext: 180, ahead: 115, map: 4096 }, // 295 m, 9 cm
] as const;
/** Cascaded shadows: where they end (they fade out over the last quarter) and where the crisp near cascade hands over. */
export const CSM_FAR = 700, CSM_SPLIT = 0.146;
/** Scenery (rock rows, scattered rocks) throws shadows up to this distance when the shadows are cascaded. */
const CSM_DECOR_REACH = 420;

type Cascade = { shadow: THREE.LightShadow & { autoUpdate: boolean; needsUpdate: boolean } };

// A fixed tent instead of screen-space jitter: nine hardware-filtered depth
// comparisons. Since three r188 the filter is a property of the shadow that
// `copy` hands on, so every cascade receives it with the clone of the sun's.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const tentFilter = ({ depthTexture, shadowCoord, shadow: source, depthLayer }: any) => {
  const delta = TSL.reference('radius', 'float', source).div(TSL.reference('mapSize', 'vec2', source));
  let sum = float(0);
  for (const x of [-1,0,1]) for (const y of [-1,0,1]) {
    let tap = TSL.texture(depthTexture, shadowCoord.xy.add(delta.mul(TSL.vec2(x,y))));
    if (depthTexture.isArrayTexture) tap = tap.depth(depthLayer);
    sum = sum.add(tap.compare(shadowCoord.z).mul((x ? 1 : 2)*(y ? 1 : 2)));
  }
  return sum.mul(1/16);
};

/** r188 measures the overlap of the cascades against `maxFar`, r187 did against the camera's far plane: 175 m instead of 13 m on the
 *  far cascade, which made its texels coarser. The boxes keep their old size until step 1E builds the new cascades. */
class SunCascades extends CSMShadowNode {
  _updateShadowBounds() {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const reach = this.maxFar, base = CSMShadowNode.prototype as any;
    this.maxFar = Math.max(reach, (this.camera as THREE.PerspectiveCamera | null)?.far ?? reach);
    try { base._updateShadowBounds.call(this); } finally { this.maxFar = reach; }
  }
}

/** One sun shadow map as the sun shafts read it (sunShafts.ts, 2026-12-05). */
export interface ShadowMapRef {
  /** world → shadow coordinate (three's `shadow.matrix`): x, y in 0 … 1 across the map, z = depth 0 … 1; written whenever the map is rendered */ matrix: THREE.Matrix4;
  /** the depth map (a comparison sampler) */ depth: THREE.DepthTexture; /** its layer, when several maps share one texture */ layer?: number;
  /** bias and map size are read from it */ shadow: THREE.LightShadow;
}

export interface SunShadow {
  /** cascaded shadows, or null (one map) */ csm: CSMShadowNode | null;
  /** texel of the single map in metres (the game snaps the shadow box to it), 0 = no shadows */ texel: number;
  /** centre of the single map: metres ahead of the player */ ahead: number;
  /** how far away scenery still has to throw shadows, metres */ reach: number;
  /** shadow quality switched live (single map only) */ setQuality(q: number): void;
  /** every frame, after the sun and its target have been placed: `centre` = the target, the two axes of the light's plane */
  update(centre: THREE.Vector3, right: THREE.Vector3, up: THREE.Vector3, /** where the pod flies (boxes of the next chain) */ along?: THREE.Vector3): void;
  /** the pod in the middle: it has a small map of its own (render/cascades.ts) */ own?: THREE.Object3D | null;
  /** the maps are boxes of a fixed place in the world (render/cascades.ts), not slices of the camera's view */ readonly boxed?: boolean;
  /** the camera's field of view changed: the cascades follow */ onFov(): void;
  /** The shadow maps in use: one – or the near and the far cascade. Empty until the first material has been built (three creates
   *  the maps then) and when the shadows were off at the start of the race. */
  maps(): ShadowMapRef[];
  dispose(): void;
}

export function setupSunShadow(sun: THREE.DirectionalLight, quality: number, cascaded: boolean): SunShadow {
  const state = { q: quality };
  (sun.shadow as unknown as { filterNode: unknown }).filterNode = tentFilter;
  const box = () => SH_BOX[Math.max(0, Math.min(3, state.q))] ?? SH_BOX[2];
  const cam = sun.shadow.camera as THREE.OrthographicCamera;
  const ext = uniform(1), centre = uniform(new THREE.Vector3()), right = uniform(new THREE.Vector3(1, 0, 0)), up = uniform(new THREE.Vector3(0, 0, 1));
  const applyBox = () => {
    const b = box(); if (!b.map) return;
    sun.shadow.mapSize.set(b.map, b.map);
    sun.shadow.radius = state.q >= 2 ? 1.34 : 1.14;
    cam.left = -b.ext; cam.right = b.ext; cam.top = b.ext; cam.bottom = -b.ext; cam.near = 20; cam.far = SH_BACK + SH_BEYOND; cam.updateProjectionMatrix();
    const texel = b.ext * 2 / b.map;
    sun.shadow.bias = -(0.3 + 0.5 * texel) / (cam.far - cam.near); // metres of depth → the map's 0 … 1
    sun.shadow.normalBias = Math.max(0.23, 2.15 * texel);
    ext.value = b.ext;
  };
  applyBox();

  let csm: CSMShadowNode | null = null, tuned = false, frame = 0;
  const farAt = new THREE.Vector3(1e9, 0, 0); // where the far cascade was last rendered
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let base: any = null;
  if (cascaded && quality > 0) {
    csm = new SunCascades(sun, { cascades: 2, maxFar: CSM_FAR, mode: 'custom', lightMargin: SH_BACK, customSplitsCallback: (_n: number, _near: number, _far: number, out: number[]) => { out.push(CSM_SPLIT, 1); } });
    csm.fade = true; sun.shadow.shadowNode = csm;
  } else {
    // one map: fade the shadow out towards the edge of the map (measured in the light's plane, where the map is a square).
    // (Installed even when the shadows are off at the start: they can be switched on while the race runs.)
    base = shadow(sun);
    const d = positionWorld.sub(centre), edge = max(abs(dot(d, right)), abs(dot(d, up))).div(ext);
    sun.shadow.shadowNode = mix(base, float(1), smoothstep(0.76, 0.97, edge));
  }
  /** Depth range, bias and normal offset of every cascade (their lights exist only after the first material has been built). */
  const tune = () => {
    const lights = (csm as unknown as { lights: Cascade[] } | null)?.lights; if (!lights || !lights.length) return false;
    lights.forEach((l, i) => {
      const sh = l.shadow, c = sh.camera as THREE.OrthographicCamera, size = c.right - c.left, texel = size / sh.mapSize.width;
      c.near = 20; c.far = SH_BACK + size + 40; c.updateProjectionMatrix(); // (`size` = the longest diagonal of the cascade's slice ≥ its depth along the light)
      sh.bias = -(0.3 + 0.5 * texel) / (c.far - c.near);
      sh.radius = i === 0 ? 1.45 : 1.08;
      sh.normalBias = Math.max(0.22, 1.88 * texel);
      sh.autoUpdate = i === 0; // the far cascade is rendered every second frame (see `update`)
    });
    return true;
  };

  return {
    csm,
    get texel() { const b = box(); return b.map ? b.ext * 2 / b.map : 0; },
    get ahead() { return box().ahead; },
    get reach() { const b = box(); return !b.map ? 150 : csm ? CSM_DECOR_REACH : Math.max(150, b.ext + b.ahead); },
    setQuality(q: number) { if (csm) return; state.q = q; applyBox(); },
    update(c, r, u) {
      centre.value.copy(c); right.value.copy(r); up.value.copy(u);
      if (!csm) return;
      if (!tuned) tuned = tune();
      // The far cascade holds the whole visible world (about 2 km across): render it every second frame. Its map and its matrix
      // stay a pair – three updates the matrix only when it renders the map – and its box has hundreds of metres of slack.
      // After a jump of the camera (respawn, replay cut, a still picture in the test harness) it is rendered at once.
      const lights = (csm as unknown as { lights: Cascade[] }).lights;
      if (tuned && lights[1] && ((frame++ & 1) === 0 || farAt.distanceToSquared(c) > 400)) { lights[1].shadow.needsUpdate = true; farAt.copy(c); }
    },
    onFov() { if (!csm || !csm.camera) return; csm.updateFrustums(); tuned = tune(); },
    maps() {
      if (csm) {
        const lights = (csm as unknown as { lights?: Cascade[] }).lights ?? [];
        const out = lights.map(l => ({ matrix: l.shadow.matrix, depth: l.shadow.map?.depthTexture as THREE.DepthTexture | null | undefined, shadow: l.shadow as THREE.LightShadow }));
        return out.length > 0 && out.every(m => !!m.depth) ? out as ShadowMapRef[] : [];
      }
      // (the node keeps its render target for good; `sun.shadow.map` is set to null when the quality is switched while the race runs)
      const depth = (base as { shadowMap?: { depthTexture?: THREE.DepthTexture | null } | null } | null)?.shadowMap?.depthTexture;
      return depth ? [{ matrix: sun.shadow.matrix, depth, shadow: sun.shadow }] : [];
    },
    dispose() { csm?.dispose(); base?.dispose?.(); },
  };
}
