// ===== Sun shadows of the next chain: three boxes round the pod (plan step 1E) =====
// The classic chain spreads one map over 300 m (10 cm per texel) or two over the view of the camera (8 cm): a cooling fin, a cable or
// the gap under an engine is smaller than that, and the pod seemed to float. Here every box has a fixed size and a centre of its own:
//  0  9 m   the player's own pod        every frame. Since 30.12.2026 ONLY that pod: what else throws a shadow there stands in box 1, and the
//             shader takes the darker of the two. Crowns above the road had filled this map up to thirty times over, 19 ms at the river.
//             The pod itself is left out of box 1, its coarse shadow would lie as a pattern on the fine one.
//  1  60 m  rivals, gates, near rocks   every frame (their shadows would trail behind them otherwise)
//  2  700 m the country                 every second frame (matrix and map stay a pair, a jump of the camera renders it at once)
//     With `keep` (WebGPU, 30.12.2026) the country is drawn once into a layer of its own and stays until the pod has flown `STAND` metres.
//     What moves in it (rivals, cranes) is drawn over a copy of it in every second frame. The rim, where the shadows of the country end,
//     goes with the pod as before, so nothing steps when the box moves on.
// The three maps are the layers of ONE texture. The lit pass may bind 16 textures per shader stage and the country alone needs 13: three maps
// of their own went over that limit, and then the GPU draws nothing. The price: all layers have the same size.
// Each box moves in whole texels of its own map, so no edge crawls while the camera flies. The soft rim grows with the distance to
// what throws the shadow; that distance is felt with comparison lookups alone, so WebGL2 draws the same picture.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { CAST_FAR, CAST_MOVE, CAST_NEAR, OWN_POD, UNSEEN, type ShadowBox } from '../sight';
import { TUNE } from './tuning';
import { SH_BACK, type ShadowMapRef, type SunShadow } from '../sunShadow';
import { uniform } from './shared';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { Fn, If, abs, cos, float, interleavedGradientNoise, max, min, mix, positionWorld, reference, screenCoordinate, shadow, sin, smoothstep, texture, vec2, vec4 } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

/** Half width of the boxes (m). */
export const RING = [9, 60, 700] as const;
/** Size of each layer by shadow quality 1 … 3. On the pod that is 12, 6 and 4.4 mm per texel (it was 80 mm with the classic cascades). */
export const RING_MAP = [0, 1536, 3072, 4096] as const;
/** Where a box hands over to the next one, as a share of its half width. */
const EDGE = [0.86, 0.97] as const;
/** The centre of the middle and of the far box lies this far ahead of the pod (m): more of what the camera sees. */
const LEAD = [0, 26, 260] as const;
/** Scenery throws shadows up to this distance (as with the classic cascades). */
const DECOR_REACH = 420;
/** `keep`: how far the pod may leave the middle of the far box (m) – its map reaches that much further –, pictures between two looks for what
 *  moves, and looks after which something at rest belongs to the country again. */
export const STAND = 48; const LOOK = 12, RESTED = 40;
/** The disc of the sun: metres of soft rim per metre between the obstacle and its shadow (0.53 degrees). */
const SUN_DISC = 0.0093, TAPS = 9;

/** What a shadow of three needs from a light: a place, a target, a shadow. */
class BoxLight extends THREE.Object3D { target = new THREE.Object3D(); shadow!: THREE.DirectionalLight['shadow']; castShadow = true; }

/** A second sun (hotLand.ts): its shadow falls only near the pod, in one more layer of the same texture – no material binds anything new. */
export interface Twin { light: THREE.DirectionalLight; /** towards it */ dir: THREE.Vector3 }
export const TWIN_HALF = 32;

export interface PodCascades extends SunShadow { readonly rings: readonly { readonly half: number; readonly light: BoxLight; readonly matrix: THREE.Matrix4 }[]; /** every box that needs casters, the one of the second sun too (sight.ts) */ readonly boxes: readonly ShadowBox[]; /** world -> -1 … 1 across the ground that shows shadows of the country */ readonly rim: THREE.Matrix4; /** for measurements: how often the country was drawn, and what moves in it */ readonly kept: { drawn: number; moving: number } }

/** `reach` 0.6 … 1.4 scales the far box: shadows further out, each of its texels covers more ground then */
export function setupPodCascades(sun: THREE.DirectionalLight, scene: THREE.Object3D, quality: number, temporal = true, reach = 1, twin: Twin | null = null, keep = false): PodCascades {
  const KEPT = RING.length + (twin ? 1 : 0), LAYERS = KEPT + (keep ? 1 : 0), tr = new THREE.Vector3(), tu = new THREE.Vector3();
  const state = { q: Math.max(0, Math.min(3, quality)), frame: 0 }, tick = uniform(0);
  const last = new THREE.Vector3(1e9, 0, 0), dir = new THREE.Vector3(), at = new THREE.Vector3(), basis = new THREE.Matrix4(), ahead = new THREE.Vector3(0, 0, 1);
  const map = () => RING_MAP[state.q] || 1024;
  let sheet: { shadowMap: THREE.RenderTarget; depthTexture: THREE.DepthTexture } | null = null;
  /** the one target of all three boxes, made with the first material */
  const target = (_s: unknown, builder: N) => {
    if (sheet) return sheet;
    const m = map(), depthTexture = new (THREE.DepthTexture as N)(m, m, THREE.UnsignedIntType, undefined, undefined, undefined, undefined, undefined, undefined, undefined, LAYERS) as THREE.DepthTexture;
    depthTexture.name = 'Sonnenschatten'; depthTexture.compareFunction = THREE.LessEqualCompare;
    const shadowMap = builder.createRenderTarget(m, m, { count: 0, depth: LAYERS, useArrayDepthTexture: true }) as THREE.RenderTarget; shadowMap.depthTexture = depthTexture;
    return (sheet = { shadowMap, depthTexture });
  };
  /** the player's own pod, and what of it throws a shadow in this picture */
  let own: THREE.Object3D | null = null; const parts: THREE.Mesh[] = [];
  const podParts = () => { parts.length = 0; if (own?.parent) own.traverseVisible(c => { const m = c as THREE.Mesh; if (m.isMesh && m.castShadow && m.geometry) parts.push(m); }); return parts; };
  const makeBox = (half: number, i: number) => {
    const light = new BoxLight(), sh = (light.shadow = sun.shadow.clone()); light.name = `Sonne ${half} m`;
    const cam = sh.camera as THREE.OrthographicCamera; cam.left = -half; cam.right = half; cam.top = half; cam.bottom = -half;
    const far = SH_BACK + half * 2 + 400, range = far - 20; cam.near = 20; cam.far = far; cam.updateProjectionMatrix(); if (i) { cam.layers.enable(half > 200 ? CAST_FAR : CAST_NEAR); cam.layers.enable(UNSEEN); } else cam.layers.set(OWN_POD);
    const texel = uniform(0.01), box = uniform(new THREE.Matrix4());
    sh.autoUpdate = false; sh.needsUpdate = true;
    (sh as unknown as { filterNode: unknown }).filterNode = softEdge(range, texel, i, temporal, tick);
    scene.add(light, light.target);
    const node = shadow(light, sh) as N; node.depthLayer = i; node.setupRenderTarget = target;
    const draw = node.renderShadow.bind(node); node.renderShadow = (frame: N) => {
      const pod = i < 2 ? podParts() : []; for (const m of pod) if (i) m.castShadow = false; else m.layers.enable(OWN_POD);
      frame.renderer.setRenderTarget(node.shadowMap, i); try { draw(frame); } finally { for (const m of pod) if (i) m.castShadow = true; else m.layers.disable(OWN_POD); }
    };
    return { half, light, texel, box, range, matrix: box.value as THREE.Matrix4, node };
  };
  const rings = RING.map(h => (h === RING[2] ? h * reach + (keep ? STAND : 0) : h)).map(makeBox), second = twin ? makeBox(TWIN_HALF, RING.length) : null, every = second ? [...rings, second] : rings;
  const size = () => every.forEach(r => {
    const m = map(), t = r.half * 2 / m, sh = r.light.shadow; r.texel.value = t; sh.mapSize.set(m, m); sh.needsUpdate = true;
    // offsets in metres that follow the texel: 5 mm on the pod, where the old maps needed 30 cm
    sh.bias = -(0.004 + 0.6 * t) / r.range; sh.normalBias = 0.006 + 1.5 * t;
  });
  size();
  /** The map lies round the middle of the pod as it is drawn and reaches round all of it: outside of it no other box shows its shadow.
   *  (the point the physics steer lies up to 13 m from the middle of the model: parts of the shadow were missing) */
  const middle = new THREE.Vector3();
  const fit = () => {
    const r = rings[0], cam = r.light.shadow.camera as THREE.OrthographicCamera, balls: THREE.Sphere[] = [], room = new THREE.Box3(), ball = new THREE.Box3(), into = new THREE.Matrix4(), local = new THREE.Matrix4(); let far = 0; if (!own) return; own.updateWorldMatrix(true, true); into.copy(own.matrixWorld).invert();
    for (const m of podParts()) { if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); const s = m.geometry.boundingSphere!.clone().applyMatrix4(local.multiplyMatrices(into, m.matrixWorld)); if (Number.isFinite(s.radius)) { balls.push(s); room.union(s.getBoundingBox(ball)); } }
    if (!balls.length) return; room.getCenter(middle); for (const s of balls) far = Math.max(far, s.center.distanceTo(middle) + s.radius);
    const half = Math.max(RING[0], Math.min(16, far / EDGE[0])); if (Math.abs(half - r.half) < 0.05) return; r.half = half; cam.left = cam.bottom = -half; cam.right = cam.top = half; cam.updateProjectionMatrix(); size();
  };

  // ---- the kept country
  const last2 = rings[2], rim = keep ? (uniform(new THREE.Matrix4()) as N) : last2.box, kept = { drawn: 0, moving: 0 }, anchor = new THREE.Vector3(1e9, 0, 0), sunWas = new THREE.Vector3(), flat = new THREE.Vector3();
  let fresh = true, dirty = false, roots: THREE.Object3D[] = []; const known = new WeakMap<THREE.Object3D, { e: Float64Array; version: number; still: number; moves: boolean }>(), casters: THREE.Mesh[] = [], ball = new THREE.Sphere(), spot4 = new THREE.Vector4();
  /** has this object moved since the last look? A group that moves takes everything in it along. */
  const moves = (o: THREE.Object3D): boolean => {
    const e = o.matrixWorld.elements, version = (o as THREE.InstancedMesh).isInstancedMesh && (o.layers.mask & 1) ? (o as THREE.InstancedMesh).instanceMatrix.version : 0; let s = known.get(o);
    if (!s) { known.set(o, { e: Float64Array.from(e), version, still: 0, moves: false }); return false; }
    let same = s.version === version; for (let i = 0; same && i < 16; i++) same = s.e[i] === e[i];
    if (same) { if (s.moves && ++s.still > RESTED) s.moves = false; } else { s.e.set(e); s.version = version; s.still = 0; s.moves = true; } return s.moves;
  };
  const watch = () => {
    const found: THREE.Object3D[] = [], walk = (o: THREE.Object3D) => { if (!o.visible || (o as THREE.Light).isLight || o instanceof BoxLight) return; if (o !== scene && moves(o)) { found.push(o); return; } for (const c of o.children) walk(c); };
    walk(scene); if (found.length !== roots.length || found.some((o, i) => o !== roots[i])) fresh = true; roots = found; kept.moving = found.length;
  };
  /** everything that moves and throws, as it stands in this picture (a rival changes its meshes with the distance) */
  const gather = () => { casters.length = 0; for (const o of roots) if (o.parent) o.traverseVisible(c => { const m = c as THREE.Mesh; if (m.isMesh && m.castShadow && m.geometry) casters.push(m); }); return casters; };
  /** its shadow leaves the box of 60 m and falls into this one */
  const reaches = (m: THREE.Mesh): boolean => {
    const im = m as THREE.InstancedMesh, s = im.isInstancedMesh ? (im.boundingSphere ?? (im.computeBoundingSphere(), im.boundingSphere)) : (m.geometry.boundingSphere ?? (m.geometry.computeBoundingSphere(), m.geometry.boundingSphere)); if (!s) return true;
    ball.copy(s).applyMatrix4(m.matrixWorld); const c = (r: typeof last2) => { spot4.set(ball.center.x, ball.center.y, ball.center.z, 1).applyMatrix4(r.matrix); return Math.max(Math.abs(spot4.x), Math.abs(spot4.y)) * r.half; };
    return c(rings[1]) + ball.radius > rings[1].half * EDGE[0] && c(last2) - ball.radius < last2.half;
  };
  if (keep) {
    const node = last2.node, sh = last2.light.shadow, cam = sh.camera as THREE.OrthographicCamera, draw = (Object.getPrototypeOf(node) as N).renderShadow.bind(node) as (f: N) => void, from = new THREE.Box3(), to = new THREE.Vector3(0, 0, 2);
    node.renderShadow = (frame: N) => {
      const r = frame.renderer, list = gather(), mask = cam.layers.mask;
      if (fresh) { for (const m of list) m.castShadow = false; r.setRenderTarget(node.shadowMap, KEPT); try { draw(frame); } finally { for (const m of list) m.castShadow = true; } fresh = false; dirty = true; kept.drawn++; }
      const over = list.filter(reaches); if (!dirty && !over.length) return;
      const m = sheet!.shadowMap.width; from.min.set(0, 0, KEPT); from.max.set(m, m, KEPT + 1); r.copyTextureToTexture(sheet!.depthTexture, sheet!.depthTexture, from, to); dirty = over.length > 0; if (!dirty) return;
      const clear = r.autoClear; for (const q of over) q.layers.enable(CAST_MOVE); cam.layers.set(CAST_MOVE); r.autoClear = false; r.setRenderTarget(node.shadowMap, 2);
      try { draw(frame); } finally { cam.layers.mask = mask; r.autoClear = clear; for (const q of over) q.layers.disable(CAST_MOVE); }
    };
  }

  sun.shadow.shadowNode = Fn(() => {
    const p = positionWorld, lit = float(1).toVar(), far = (k: number): N => { const q = abs((k === 2 ? rim : rings[k].box).mul(vec4(p, 1)).xy); return max(q.x, q.y); };
    const a = far(0).toVar(), b = far(1).toVar(), c = far(2).toVar();
    // (only the box a point lies in is read, two of them in the narrow band where one hands over; near the pod its own map comes on top)
    If(c.lessThan(EDGE[1]).and(b.greaterThan(EDGE[0])), () => { lit.assign(mix(rings[2].node, float(1), smoothstep(0.7, EDGE[1], c))); });
    If(b.lessThan(EDGE[1]), () => { lit.assign(mix(rings[1].node, lit, smoothstep(EDGE[0], EDGE[1], b))); });
    If(a.lessThan(EDGE[1]), () => { lit.assign(min(lit, mix(rings[0].node, float(1), smoothstep(EDGE[0], EDGE[1], a)))); });
    return lit;
  })();
  if (twin && second) twin.light.shadow.shadowNode = Fn(() => {
    const q = abs(second.box.mul(vec4(positionWorld, 1)).xy), rim = max(q.x, q.y).toVar(), lit = float(1).toVar();
    If(rim.lessThan(EDGE[1]), () => { lit.assign(mix(second.node, float(1), smoothstep(0.72, EDGE[1], rim))); });
    return lit;
  })();
  /** puts one box round `at`, on whole texels of its own map */
  const settle = (r: ReturnType<typeof makeBox>, right: THREE.Vector3, up: THREE.Vector3, to: THREE.Vector3) => {
    const t = r.half * 2 / map(), u = Math.round(at.dot(right) / t) * t, v = Math.round(at.dot(up) / t) * t, w = at.dot(to);
    at.set(0, 0, 0).addScaledVector(right, u).addScaledVector(up, v).addScaledVector(to, w);
    r.light.target.position.copy(at); r.light.position.copy(at).addScaledVector(to, SH_BACK); r.light.updateMatrixWorld(true); r.light.target.updateMatrixWorld(true);
    // world -> -1 … 1 across the box
    basis.makeBasis(right, up, to).setPosition(at).invert(); r.matrix.makeScale(1 / r.half, 1 / r.half, 1).multiply(basis);
    r.light.shadow.needsUpdate = true;
  };

  return {
    csm: null, rings, get own() { return own; }, set own(o: THREE.Object3D | null) { if (o === own) return; own = o; fit(); }, boxes: every.filter(r => r !== rings[0]).map(r => ({ half: r.half, matrix: r.matrix, far: r.half > 200 })), rim: rim.value as THREE.Matrix4, kept, texel: 0, ahead: 0, boxed: true,
    get reach() { return state.q ? DECOR_REACH * reach : 150; },
    setQuality(q: number) { state.q = Math.max(0, Math.min(3, q)); size(); last.set(1e9, 0, 0); fresh = true; },
    /** `centre` = the pod, `right` and `up` = the axes of the light's plane, `along` = where the pod flies */
    update(centre, right, up, along) {
      dir.crossVectors(right, up).normalize(); if (dir.dot(sun.position.clone().sub(sun.target.position)) < 0) dir.negate();
      if (along) ahead.copy(along); state.frame++; tick.value = state.frame % 64;
      const jumped = last.distanceToSquared(centre) > 900; last.copy(centre);
      rings.forEach((r, i) => {
        if (i === 2 && keep) {
          at.copy(centre).addScaledVector(ahead, LEAD[2]); const h = RING[2] * reach; basis.makeBasis(right, up, dir).setPosition(at).invert(); (rim.value as THREE.Matrix4).makeScale(1 / h, 1 / h, 1).multiply(basis);
          if (state.frame % LOOK === 0) watch(); flat.subVectors(at, anchor);
          if (jumped || Math.max(Math.abs(flat.dot(right)), Math.abs(flat.dot(up))) > STAND * 0.95 || sunWas.distanceToSquared(dir) > 2.5e-7) { anchor.copy(at); sunWas.copy(dir); settle(r, right, up, dir); fresh = true; }
          else if (fresh || dirty || (roots.length && !(state.frame & 1))) r.light.shadow.needsUpdate = true;
          return;
        }
        if (i === 2 && !jumped && (state.frame & 1)) return;
        if (i === 0 && own?.parent) { own.updateWorldMatrix(true, false); at.copy(middle).applyMatrix4(own.matrixWorld); } else at.copy(centre).addScaledVector(ahead, LEAD[i]);
        settle(r, right, up, dir);
      });
      if (twin && second && twin.light.intensity > 0.02) { // (below the horizon it throws nothing: the last map stays, nobody sees it)
        tr.set(twin.dir.z, 0, -twin.dir.x); if (tr.lengthSq() < 1e-6) tr.set(1, 0, 0); tr.normalize(); tu.crossVectors(twin.dir, tr).normalize();
        at.copy(centre).addScaledVector(ahead, 9); settle(second, tr, tu, twin.dir);
      }
    },
    onFov() { /* the boxes do not depend on the camera */ },
    maps() {
      const s = sheet; if (!s || !state.q) return [];
      return rings.slice(1).map((r, k): ShadowMapRef => ({ matrix: r.light.shadow.matrix, depth: s.depthTexture, layer: k + 1, shadow: r.light.shadow as THREE.LightShadow }));
    },
    dispose() { sheet?.shadowMap.dispose(); for (const r of every) { r.node.dispose?.(); r.light.shadow.dispose(); r.light.target.removeFromParent(); r.light.removeFromParent(); } },
  };
}

/** Nine lookups on a disc that turns from pixel to pixel. Two of them first ask „is it still dark if I stand 1.2 m / 9 m closer to the
 *  sun?“ – what is dark there has a far obstacle, and its rim is wide. */
function softEdge(range: number, texel: N, ring: number, temporal: boolean, tick: N) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return ({ depthTexture, shadowCoord, shadow: source, depthLayer }: any) => {
    const soft = TUNE.shadowSoft as unknown as N, look = (uv: N, z: N): N => texture(depthTexture, uv).depth(depthLayer).compare(z), step = float(1).div(reference('mapSize', 'vec2', source).x), z = shadowCoord.z, at = shadowCoord.xy;
    const near = float(1).sub(look(at, z.sub(1.2 / range))), distant = float(1).sub(look(at, z.sub(9 / range)));
    const metres = float(ring === 0 ? 0.6 : 1.6).add(near.mul(5)).add(distant.mul(26)).mul(SUN_DISC).mul(soft), wide = metres.div(texel).clamp(1.1, soft.mul(ring === 0 ? 14 : 5).max(1.1)).mul(step).toVar();
    const turn = temporal ? interleavedGradientNoise(screenCoordinate.xy.add(tick.mul(5.588238))).mul(Math.PI * 2) : float(0.6), sum = float(0).toVar();
    for (let i = 0; i < TAPS; i++) { const r = Math.sqrt((i + 0.5) / TAPS), a = turn.add(i * 2.39996323); sum.addAssign(look(at.add(vec2(cos(a), sin(a)).mul(wide).mul(r)), z)); }
    return sum.div(TAPS);
  };
}
