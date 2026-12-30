// ===== How a plant is lit and how it moves (plan step 2F) =====
// One material for every woody plant and tuft of a world: what differs between the kinds comes with the mesh (`userData.plant`) or with the
// instance. Leaves let the light of the sun, of lamps and of the sky through, coloured by the leaf and dimmed by its veins.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import type { LeafAtlas } from './leafAtlas';
import { gustAt, washAt, WIND } from './wind';
import { uniform } from '../render/shared';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const {
  Fn, If, abs, attribute, cameraViewMatrix, clamp, dFdx, dFdy, dot, float, interleavedGradientNoise, length, mix, normalGeometry, normalView, normalize, positionGeometry, positionViewDirection, positionWorld,
  screenCoordinate, sin, smoothstep, step, texture, uv, varyingProperty, vec2, vec3, vec4,
} = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

/** 0 … 63, one step per picture while TRAA settles the pattern, 0 otherwise */
export const TICK: { value: number } & N = uniform(0);
/** the pattern that decides pixel by pixel between two stages of a plant: the same in every pass of a picture */
export const pattern = (): N => interleavedGradientNoise(screenCoordinate.xy.add(TICK.mul(5.588238)));

/** Light that comes out of a leaf on the side that lies in the shade. */
class LeafLight extends THREE.PhysicalLightingModel {
  direct(light: N, builder: N) {
    const through: N = builder.material.leafNode;
    if (through) {
      const behind = clamp(dot(normalView, light.lightDirection).negate().mul(0.72).add(0.28), 0, 1), toEye = clamp(dot(positionViewDirection.negate(), light.lightDirection), 0, 1), halo = toEye.mul(toEye).mul(toEye).mul(toEye);
      light.reflectedLight.directDiffuse.addAssign(light.lightColor.mul(through).mul(behind.mul(0.52).add(halo.mul(0.3))).mul(1 / Math.PI));
    }
    super.direct(light, builder);
  }
  indirectDiffuse(builder: N) {
    const through: N = builder.material.leafNode;
    if (through) builder.context.reflectedLight.indirectDiffuse.addAssign(builder.context.irradiance.mul(builder.context.ambientOcclusion).mul(through).mul(0.42 / Math.PI));
    super.indirectDiffuse(builder);
  }
  /** the sky does not mirror itself in a crown: every leaf turns its own way and hides half of it from the next (a milky film lay on the forest) */
  indirectSpecular(builder: N) { super.indirectSpecular(builder); builder.context.reflectedLight.indirectSpecular.mulAssign(0.38); }
}
export class LeafMaterial extends THREE.MeshStandardNodeMaterial {
  /** colour of the light that comes through, black = none */ leafNode: N = null;
  setupLightingModel() { return new LeafLight() as N; }
}

export const SNOW: [number, number, number] = [0.8, 0.85, 0.92];

/** What a mesh tells the shared material about its kind. */
export interface PlantState { plant: THREE.Vector4; /** from … to: comes in, from … to: goes out (m from the eye) */ window: THREE.Vector4 }
export const plantState = (height: number, sway: number, pace: number, soft: number): PlantState => ({ plant: new THREE.Vector4(height, sway, pace, soft), window: new THREE.Vector4(-2, -1, 1e6, 1e6 + 1) });

const VN: N = varyingProperty('vec3', 'vPlantN'), VA: N = varyingProperty('vec4', 'vPlantA'), VT: N = varyingProperty('vec4', 'vPlantT');

/** Colour, relief and light of a point: shared by the plant in the world and by its picture for the distance. */
function surface(atlas: LeafAtlas, kind: N, tint: N, normal: N) {
  const at = uv(), L = texture(atlas.color, at), E = texture(atlas.relief, at), K = mix(texture(atlas.bark, at), texture(atlas.bark, at.mul(vec2(1, 0.13)).add(vec2(0, 0.37))), 0.62), leaf = step(0.75, kind).toVar(), pillow = step(0.25, kind).mul(leaf.oneMinus()).toVar();
  const bark = tint.rgb.mul(2).mul(K.r.mul(K.r).mul(0.52).add(0.02)), alpha = mix(float(1), L.a, leaf);
  const px = dFdx(positionWorld), py = dFdy(positionWorld), ux = dFdx(at), uy = dFdy(at), T = normalize(px.mul(uy.y).sub(py.mul(ux.y)).add(1e-9)), B = normalize(py.mul(ux.x).sub(px.mul(uy.x)).add(1e-9));
  const dent = mix(K.gb.mul(2).sub(1).mul(0.85), E.xy.mul(2).sub(1).mul(0.5), leaf).mul(pillow.oneMinus()), n = normalize(normalize(normal).add(T.mul(dent.x)).add(B.mul(dent.y))).toVar();
  const color = mix(mix(bark, L.rgb.mul(tint.rgb).mul(2), leaf), vec3(...SNOW), pillow);
  return { alpha, leaf, pillow, n, color, gloss: mix(mix(float(0.93), E.a.mul(0.5).add(0.42), leaf), float(0.82), pillow), through: L.rgb.mul(tint.rgb).mul(vec3(1.8, 1.65, 0.42)).mul(E.b).mul(leaf), rough: K.a };
}

/** `leaf` = how much light a leaf of this world lets through. `source`: where place, turn and tone come from, default the attributes of the instance
 *  (iA = place and scale, iB = cos, sin, height against width, throw of the dice, iC = tone and snow) */
export function plantMaterial(atlas: LeafAtlas, leaf: number, winter: boolean, source?: () => { A: N; B: N; C: N }): LeafMaterial {
  const mat = new LeafMaterial(); mat.name = 'Pflanze'; mat.side = THREE.DoubleSide; mat.metalness = 0; mat.envMapIntensity = 0.75; mat.userData.world = true; // (`world`: the vertices stand in the world, see prepass.ts)
  const aux = attribute('aux', 'vec4'), tint = attribute('tint', 'vec4');
  const plant: N = uniform(new THREE.Vector4(5, 0.05, 1, 0)).onObjectUpdate(({ object }: N) => object.userData.state?.plant ?? null), win: N = uniform(new THREE.Vector4(-2, -1, 1e6, 1e6 + 1)).onObjectUpdate(({ object }: N) => object.userData.state?.window ?? null);
  mat.positionNode = Fn(() => {
    const own = source?.(), A: N = own ? own.A.toVar() : attribute('iA', 'vec4'), B: N = own ? own.B.toVar() : attribute('iB', 'vec4'), C: N = own ? own.C.toVar() : attribute('iC', 'vec4');
    const p = positionGeometry.toVar(), n = normalGeometry.toVar(), pillow = step(0.25, aux.x).mul(step(aux.x, 0.75)).toVar(), dist = length(A.xyz.sub(WIND.eye)).toVar();
    const show = smoothstep(win.x, win.y, dist).mul(smoothstep(win.z, win.w, dist).oneMinus()).mul(step(0.001, A.w)).toVar(), world = A.xyz.toVar();
    VA.assign(vec4(aux.x, aux.y, show, C.a)); VT.assign(vec4(tint.rgb.mul(mix(vec3(C.g), C.rgb, step(0.75, aux.x))).mul(2), smoothstep(win.x, win.y, dist)));
    VN.assign(vec3(n.x.mul(B.x).add(n.z.mul(B.y)), n.y, n.z.mul(B.x).sub(n.x.mul(B.y))));
    If(show.greaterThan(0), () => { // (outside its range the plant is a point: no pixel, no more work)
      if (winter) p.subAssign(vec3(0, 1, 0).mul(pillow.mul(aux.w).mul(0.6).mul(C.a.oneMinus())));
      const s = A.w, up = p.y.mul(s).mul(B.z).toVar(), x = p.x.mul(s), z = p.z.mul(s), H = plant.x.mul(s).mul(B.z).toVar(), k = clamp(up.div(H), 0, 1.2).toVar(), ph = B.w.mul(6.283).toVar(), g = gustAt(A.xz).toVar();
      world.addAssign(vec3(x.mul(B.x).add(z.mul(B.y)), up, z.mul(B.x).sub(x.mul(B.y))));
      const free = aux.w.mul(pillow.oneMinus()).toVar(), t = WIND.time, lean = g.mul(plant.y).mul(H).mul(k).mul(k).toVar(), swing = sin(t.mul(plant.z).add(ph)).mul(0.4).add(sin(t.mul(plant.z).mul(2.31).add(ph.mul(1.7))).mul(0.18)), across = vec2(WIND.dir.y, WIND.dir.x.negate());
      const push = WIND.dir.mul(lean.mul(swing.add(0.6))).add(across.mul(lean.mul(sin(t.mul(plant.z).mul(1.27).add(ph.mul(2.3)))).mul(0.32))).toVar();
      const wash = washAt(world).toVar(); push.addAssign(wash.xy.mul(k.mul(k)).mul(H).mul(plant.w));
      world.addAssign(vec3(push.x, dot(push, push).div(H.mul(2).add(0.2)).negate(), push.y));
      const phase = aux.z.mul(6.283), rustle = sin(t.mul(2.6).add(phase).add(ph)).mul(g.add(wash.z)).mul(free), quick = sin(t.mul(10.7).add(phase.mul(5)).add(uv().y.mul(11))).mul(g.add(wash.z.mul(1.6))).mul(free);
      world.addAssign(vec3(WIND.dir.x.mul(rustle), rustle.mul(0.55), WIND.dir.y.mul(rustle)).mul(0.11).add(VN.mul(quick).mul(0.035)).add(vec3(wash.x, wash.z.mul(-0.6), wash.y).mul(free).mul(0.5)));
    });
    return world;
  })();
  const s = surface(atlas, VA.x, VT, VN), noise = pattern(), solid = s.alpha.greaterThan(mix(float(0.36), float(0.62), noise));
  // (coming in and going out use the two halves of the same pattern: where one stage has a hole, the next one has a pixel)
  mat.maskNode = solid.and(noise.lessThan(VA.z).or(VA.z.greaterThan(0.999))).and(noise.greaterThanEqual(VT.a.oneMinus()).or(VT.a.greaterThan(0.999)));
  mat.maskShadowNode = s.alpha.greaterThan(0.42);
  const lying = winter ? smoothstep(0.7, 1.08, normalize(VN).y.add(s.gloss.sub(0.6).mul(0.9)).add(s.rough.sub(0.5).mul(0.25)).sub(s.leaf.mul(0.06))).mul(VA.w).mul(VA.y.mul(0.6).add(0.4)).mul(s.pillow.oneMinus()) : float(0);
  mat.colorNode = vec4(mix(s.color, vec3(...SNOW), lying), 1); mat.roughnessNode = clamp(mix(s.gloss, float(0.85), lying), 0.2, 1); mat.aoNode = VA.y;
  mat.normalNode = normalize(cameraViewMatrix.mul(vec4(s.n, 0)).xyz); mat.leafNode = s.through.mul(leaf).mul(VA.y).mul(lying.oneMinus()); void abs;
  return mat;
}

/** The plant without wind and place, for the views of the distance (`raum`: depth across the view, share of leaf, occlusion, snow). */
export function bakeMaterial(atlas: LeafAtlas, winter: boolean): THREE.MeshStandardNodeMaterial {
  const mat = new THREE.MeshStandardNodeMaterial(); mat.name = 'Pflanze Fernbild'; mat.side = THREE.DoubleSide; const aux = attribute('aux', 'vec4'), tint = attribute('tint', 'vec4'), s = surface(atlas, aux.x, tint, normalGeometry);
  const lying = winter ? smoothstep(0.7, 1.08, normalize(normalGeometry).y.add(s.gloss.sub(0.6).mul(0.9)).add(s.rough.sub(0.5).mul(0.25)).sub(s.leaf.mul(0.06))).mul(aux.y.mul(0.6).add(0.4)).mul(s.pillow.oneMinus()) : float(0);
  mat.maskNode = s.alpha.greaterThan(0.42); mat.colorNode = vec4(mix(s.color, vec3(...SNOW), lying).clamp(0, 1), 1); mat.normalNode = normalize(cameraViewMatrix.mul(vec4(s.n, 0)).xyz); mat.userData.leaf = s.leaf.mul(lying.oneMinus()); mat.userData.ao = aux.y; return mat;
}
