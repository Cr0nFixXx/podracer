// ===== 3D-2b-2: the exhaust jet as a raymarched volume (prototype, one engine) =====
// Until 3D-2b the plume was two cones of additive material (`flameOuter`, `flameCore`, `flameMaterial`): a surface, no depth in it. This is a volume: a closed hull cylinder (radius `bound`, from the exit plane to
// the end of the plume, drawn `BackSide` and additive, so every pixel it covers is added exactly once and the camera may be inside), and in its fragment shader the view ray is cut against the cylinder ANALYTICALLY (ray
// against infinite cylinder around the jet axis, against the two end planes) and walked in `JET_SHAPE.steps` steps with a start that changes from pixel to pixel (no TRAA in the harness: the step is small, the
// start is the interleaved gradient noise, no film grain on purpose). In every step the density is the closed formula of podJet.ts, built from the very same `JET_SHAPE` and `JetSpec` fields (its CPU twin
// `jetMantle`, `jetCore`, `jetCells` is held by tools/ci/podsJet.ts), plus turbulence from a noise that is carried along the plume.
//  - The formulas count from the VIRTUAL SOURCE inside the nozzle (`z' = z + start`), the volume is drawn from the exit plane on: a hull cylinder that began inside the nozzle would paint its wall over the engine hull.
//  - No texture (the 16-texture limit of WebGPU stays untouched), no normal (`normalWorld` / `normalView` are taboo in nodes), no `Game.ts` call yet: the harness (`tools/harness/pods.ts`, option `jet`) places it.
//  - 3D-2b-3-2 (`opts.depth`): the cut with the ground. The depth test sees the hull WALL, not the plume inside it, so where the hull meets the ground the plume used to stop at the wall. With `depth` the material does not depth-test at all; the shader reads the
//    depth of the opaque scene (`viewportDepthTexture`, the pattern of the soft particles in particles.ts), turns it into a distance along THIS view ray and ends the march there: the plume runs exactly up to the ground (or a pod) and is hidden behind it.
//    Without `depth` everything is as before (hull wall, depth test, no texture). This is the ONLY texture of the module and only in this one material (own shader: nothing is added to the 16 of any other).
//  - 3D-2b-3-4d: the number of steps follows the piece of ray. Until then every hull fragment took `JET_SHAPE.steps` (32) steps, however short its piece was, and in the cockpit the hero's two hulls fill a third of the picture (3D-2b-3-4c: +2.06 ms).
//    Now `n = clamp(ceil(len max(sinθ / (radStep r0), cosθ / (axStep pitch))), stepsMin, steps)` (CPU twin `jetSteps`): the spacing stays fine enough for the thinnest structure (the core across, the shock cells along), a short piece takes few steps.
//  - 3D-2b-3-4e: a sample farther than `skipK` (2.4) plume radii from the axis does no work (`If(r < skipK rz)` around the density block; CPU twins `jetSkipped` and `jetBeyondSkip`: the density there is below 1e-5 for every style and state).
//    The hull cylinder is 1.6 widest plume radii wide, so near the exit most of its pixels skip most steps (3D-2b-3-3c-0: the trial measured +0.79 ms instead of +0.99 ms in the cockpit).
//  - Known limits of the prototype: the turbulence is not in the CPU twin, no TRAA.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { JET_LANCE, JET_SHAPE, jetHull, type JetSpec } from '../podJet';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { Break, Fn, If, Loop, abs, ceil, clamp, cameraFar, cameraNear, cameraPosition, cos, dot, exp, float, interleavedGradientNoise, length, max, min, mix, mx_noise_float, normalize, perspectiveDepthToViewZ, positionView, positionWorld, pow, screenCoordinate, select, smoothstep, sqrt, uniform, vec3, vec4, viewportDepthTexture } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

const S = JET_SHAPE, L = JET_LANCE, TAU = Math.PI * 2;
const Z = new THREE.Vector3(0, 0, 1);

export interface JetVolume {
  mesh: THREE.Mesh;
  /** The number of steps of the march (compile-time constant of the shader). */
  readonly steps: number;
  /** 3D-2b-3-2: true = the march ends at the depth of the opaque scene (the plume meets the ground), false = the hull wall decides (the old way). Compile-time choice of the shader. */
  readonly depth: boolean;
  /**
   * Place and shape the jet: `origin` = the centre of the nozzle exit plane (world), `axis` = the direction the plume runs in (world, aft), `start` = how far the virtual source lies inside the nozzle (m),
   * `color` = the racer's glow colour, `hot` 0 ... 1 = how far the core is warm white instead of blue-white, `clock` = seconds (turbulence).
   */
  set(origin: THREE.Vector3, axis: THREE.Vector3, sp: JetSpec, start: number, color: THREE.Color, hot: number, clock: number): void;
  dispose(): void;
}

/**
 * `opts.depth`: the march ends at the scene depth (3D-2b-3-2). `opts.depthNode` (3D-2b-3-3a, only read with `depth`): the node that reads the scene depth. Every `viewportDepthTexture()` instance copies the framebuffer once per render(),
 * so the jets of one pod pass ONE node (podJets.ts) and pay one copy; without it the volume makes its own.
 */
export function makeJetVolume(steps: number = S.steps, opts: { depth?: boolean; depthNode?: N } = {}): JetVolume {
  const withDepth = !!opts.depth;
  const u = {
    origin: uniform(new THREE.Vector3()), axis: uniform(new THREE.Vector3(0, 0, 1)), ex: uniform(new THREE.Vector3(1, 0, 0)), ey: uniform(new THREE.Vector3(0, 1, 0)),
    color: uniform(new THREE.Color(1, 0.45, 0.1)), start: uniform(1), z1: uniform(5), bound: uniform(1), length: uniform(7), r0: uniform(0.36), rMax: uniform(0.65), coreLen: uniform(2.4),
    pitch: uniform(1.5), cells: uniform(6), cellAmp: uniform(0.35), barrel: uniform(0.04), turb: uniform(0.5), tint: uniform(0.85), gain: uniform(1), hot: uniform(0), clock: uniform(0),
    lanceLen: uniform(0), lanceGain: uniform(0), // 3D-2b-3-5e-1/-2: the boost lance (podJet.ts `jetLance` is the CPU twin); both are 0 without boost, the term below sits behind them
  };

  // ---- the formulas of podJet.ts, node by node (z = metres from the virtual source, r = distance from the axis) ----
  const radius = (z: N): N => {
    const rm = u.r0.add(u.rMax.sub(u.r0).mul(float(1).sub(exp(z.negate().div(u.length.mul(S.expand))))));
    const w = float(0.5).mul(float(1).sub(cos(z.mul(TAU).div(u.pitch))));
    return rm.mul(float(1).add(u.barrel.mul(w).mul(exp(z.negate().div(u.length.mul(S.barrelDecay))))));
  };
  const edge = (r: N): N => float(1).sub(smoothstep(S.edgeFrom, 1, r.div(u.bound)));
  const endF = (z: N): N => float(1).sub(smoothstep(u.length.mul(S.endFrom), u.length, z));

  const material = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide });
  material.fog = false; // an additive plume must not be mixed towards the fog colour
  material.forceSinglePass = true;
  material.depthTest = !withDepth; // with `depth` the shader does the occlusion itself, per pixel and exactly (a hull wall behind the ground would otherwise hide the part of the plume in front of it)

  material.colorNode = Fn(() => {
    // view ray in world space, relative to the jet frame
    const ro = cameraPosition, rd = normalize(positionWorld.sub(cameraPosition));
    const oc = ro.sub(u.origin), zo = dot(oc, u.axis), zd = dot(rd, u.axis);
    const ocp = oc.sub(u.axis.mul(zo)), rdp = rd.sub(u.axis.mul(zd));
    const a = max(dot(rdp, rdp), 1e-6), b = dot(ocp, rdp), c = dot(ocp, ocp).sub(u.bound.mul(u.bound)), disc = b.mul(b).sub(a.mul(c));
    const sq = sqrt(max(disc, 0)), t0c = b.negate().sub(sq).div(a), t1c = b.negate().add(sq).div(a);
    const zdS = select(abs(zd).lessThan(1e-5), select(zd.lessThan(0), float(-1e-5), float(1e-5)), zd);
    const tzA = zo.negate().div(zdS), tzB = u.z1.sub(zo).div(zdS);
    const tEnter = max(max(t0c, min(tzA, tzB)), 0);
    let tExit = min(t1c, max(tzA, tzB));
    if (withDepth) {
      // The hull fragment and the scene point behind this pixel lie on ONE view ray, and the view-space z of a point on it grows linearly with the distance: t(scene) = t(hull fragment) * viewZ(scene) / viewZ(hull fragment).
      // Both z are negative, the ratio is positive; a pixel with no geometry (depth 1) gives viewZ = -far, so far away that nothing is clamped.
      const tHull = length(positionWorld.sub(cameraPosition)), sceneZ = perspectiveDepthToViewZ(opts.depthNode ?? viewportDepthTexture(), cameraNear, cameraFar);
      tExit = min(tExit, tHull.mul(sceneZ.div(positionView.z)));
    }
    const acc = vec3(0, 0, 0).toVar(), through = float(1).toVar();

    If(disc.greaterThan(0).and(tExit.greaterThan(tEnter)), () => {
      // 3D-2b-3-4d: the step count follows the piece of ray (CPU twin `jetSteps` in podJet.ts): the spacing across the axis (the part `sqrt(a)` of the unit ray direction perpendicular to it) at most S.radStep plume radii at the exit,
      // along the axis (`zd`) at most S.axStep pitches, at least S.stepsMin and at most `steps` steps. A short piece (the ray ends at the scene depth or at the edge of the hull) no longer pays for 32 steps.
      const len = tExit.sub(tEnter), need = max(sqrt(a).div(u.r0.mul(S.radStep)), abs(zd).div(u.pitch.mul(S.axStep)));
      const nSteps = clamp(ceil(len.mul(need)), S.stepsMin, steps), dt = len.div(nSteps), jit = interleavedGradientNoise(screenCoordinate);
      const mantleCol = mix(vec3(1.0, 0.66, 0.34), u.color, u.tint), coreCol = mix(vec3(0.62, 0.8, 1.0), vec3(1.0, 0.93, 0.8), u.hot), cellCol = vec3(0.86, 0.94, 1.0);
      Loop(steps, ({ i }: { i: N }) => {
        If(float(i).greaterThanEqual(nSteps), () => { Break(); });
        const t = tEnter.add(float(i).add(jit).mul(dt)), p = ro.add(rd.mul(t)), rel = p.sub(u.origin);
        const z = dot(rel, u.axis), zv = max(z.add(u.start), 0), radial = rel.sub(u.axis.mul(z)), r = length(radial);
        const s = min(zv.div(u.length), 1), rz = radius(zv);
        // 3D-2b-3-4e: a sample beyond `skipK` plume radii from the axis has no density worth the work (CPU twins `jetSkipped` and `jetBeyondSkip`: below 1e-5 for every style and state): no noise, no exponentials, no cells
        If(r.lessThan(rz.mul(S.skipK)), () => {
          // turbulence: noise carried along the plume, silent at the exit, growing with the length
          const n = mx_noise_float(vec3(dot(rel, u.ex).mul(1.7), dot(rel, u.ey).mul(1.7), zv.mul(1.1).sub(u.clock.mul(7.5)))), tb = u.turb.mul(pow(s, 0.7));
          const q = r.div(rz.mul(float(1).add(tb.mul(0.22).mul(n)))), shape = endF(zv).mul(edge(r));
          const mantle = exp(q.mul(q).mul(-S.mantleQ)).mul(pow(max(float(1).sub(s), 0), S.mantleFade)).mul(shape).mul(max(float(1).add(tb.mul(0.9).mul(n)), 0));
          const q0 = r.div(rz), cc = zv.div(u.coreLen);
          const core = exp(q0.mul(q0).mul(-S.coreQ)).mul(exp(cc.mul(cc).negate())).mul(shape);
          const wave = float(0.5).add(float(0.5).mul(cos(zv.mul(TAU).div(u.pitch))));
          const cell = pow(wave, S.cellPow).mul(exp(q0.mul(q0).mul(-S.cellQ))).mul(exp(zv.negate().div(u.pitch.mul(u.cells).mul(S.cellDecay))))
            .mul(smoothstep(u.pitch.mul(S.cellIn0), u.pitch.mul(S.cellIn1), zv)).mul(u.cellAmp).mul(shape);
          const emit = mantleCol.mul(mantle.mul(2.4)).add(coreCol.mul(core.mul(5.0))).add(cellCol.mul(cell.mul(6.0)));
          acc.addAssign(emit.mul(through).mul(dt));
          // 3D-2b-3-5e-2: the boost lance, a thin calm spear on the axis that reaches beyond the plume (CPU twin `jetLance`; every number by name from JET_LANCE). Without boost only this test is paid.
          If(u.lanceGain.greaterThan(0).and(u.lanceLen.greaterThan(0)), () => {
            const ql = r.div(u.r0), grow = smoothstep(u.coreLen.mul(L.inFrom), u.coreLen.mul(L.inTo).add(1e-6), zv), fade = float(1).sub(smoothstep(u.lanceLen.mul(L.outFrom), u.lanceLen, zv));
            const lance = exp(ql.mul(ql).mul(-L.q)).mul(grow).mul(fade);
            acc.addAssign(coreCol.mul(lance.mul(u.lanceGain).mul(L.emit)).mul(through).mul(dt));
          });
          through.mulAssign(exp(mantle.mul(1.4).add(core).mul(dt).mul(-0.9)));
        });
      });
    });
    return vec4(acc.mul(u.gain), 1);
  })();

  const geo = new THREE.CylinderGeometry(1, 1, 1, 24, 1, false);
  geo.rotateX(Math.PI / 2); geo.translate(0, 0, 0.5); // axis along +z, from 0 to 1
  const mesh = new THREE.Mesh(geo, material);
  mesh.frustumCulled = false; mesh.renderOrder = 12; mesh.castShadow = false; mesh.receiveShadow = false; mesh.name = 'exhaust-jet';

  const axis = new THREE.Vector3(), helper = new THREE.Vector3(), ex = new THREE.Vector3(), ey = new THREE.Vector3();
  return {
    mesh, steps, depth: withDepth,
    set(origin, dir, sp, start, color, hot, clock) {
      axis.copy(dir).normalize();
      helper.set(Math.abs(axis.y) < 0.99 ? 0 : 1, Math.abs(axis.y) < 0.99 ? 1 : 0, 0);
      ex.crossVectors(helper, axis).normalize(); ey.crossVectors(axis, ex);
      const hull = jetHull(sp, start), zLen = Math.max(0.05, hull.z1 - hull.z0);
      mesh.visible = hull.visible;
      mesh.position.copy(origin); mesh.quaternion.setFromUnitVectors(Z, axis); mesh.scale.set(hull.radius, hull.radius, zLen);
      u.origin.value.copy(origin); u.axis.value.copy(axis); u.ex.value.copy(ex); u.ey.value.copy(ey); u.color.value.copy(color);
      u.start.value = start; u.z1.value = zLen; u.bound.value = hull.radius; u.length.value = sp.length; u.r0.value = sp.r0; u.rMax.value = sp.rMax; u.coreLen.value = sp.coreLen;
      u.pitch.value = sp.pitch; u.cells.value = sp.cells; u.cellAmp.value = sp.cellAmp; u.barrel.value = sp.barrel; u.turb.value = sp.turb; u.tint.value = sp.tint; u.gain.value = sp.gain;
      u.lanceLen.value = sp.lanceLen; u.lanceGain.value = sp.lanceGain; // 3D-2b-3-5e-1
      u.hot.value = hot; u.clock.value = clock;
    },
    dispose() { geo.dispose(); material.dispose(); },
  };
}
