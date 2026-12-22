// ===== Fluid water, the part that draws (2026-12-05) – the data and the rules are in waterField.ts =====
// The field's bytes are one texture (two channels: height, foam; n × n, wrap = repeat). A water material reads it at
// `world xz / window size` – the toroidal addressing of the field and the repeat of the texture are the same thing, so the lookup
// needs no origin (as the dynamic sand does, sandDeck.ts). From three reads it takes the slope of the waves (they are lit and they
// mirror the sky like the swell itself), their height (crests are lighter) and the foam. A mesh that is fine enough also reads the
// height in the vertex stage and is lifted by it. Everything fades out towards the edge of the window and with distance.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { WakeLayer, WaveField, WAVE_RANGE, WAVE_SNAP, waveGrid } from './waterField';
import type { PodState } from './physics';
import type { TrackData } from './trackBuilder';
import type { WindForcing } from './seaState';

// TSL typings are stricter than the runtime → loosely typed on purpose (see CLAUDE.md)
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { Fn, If, abs, float, max, oneMinus, smoothstep, texture, uniform, vec2, vec4 } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

/** the middle of the window lies this far ahead of the camera, metres (along its view, on the ground) */
export const WAVE_AHEAD = 34;
/** the waves of the field fade out between these distances from the camera, metres */
export const WAVE_FADE: [number, number] = [58, 98];

/** Background water and lava behind the local, displaced XZ sheets. */
export function liquidPlane(width: number, depth: number, material: THREE.Material) {
  // Liquid shaders already derive Y-up normals in world XZ. Rotating the mesh
  // would rotate those normals a second time, unlike the displaced lake grid.
  const plane = new THREE.PlaneGeometry(width, depth).rotateX(-Math.PI / 2);
  return new THREE.Mesh(plane, material);
}

/** What a water material reads (terrainMaterial.ts → `waterMaterial`, option `fx.sim`). */
export interface WaveLook {
  /** At a point of the water (`wxz` = world x, z; `dist` = distance from the camera): `grad` = slope of the waves (∂h/∂x, ∂h/∂z),
   *  `h` = their height in metres, `foam` = 0 … 1. All three are faded already. */
  ripple: (wxz: N, dist: N) => { grad: N; h: N; foam: N };
  /** The height alone, metres, for the vertex stage (one read of the largest mip level). */
  lift: (wxz: N, dist: N) => N;
}
export interface WaterDeck {
  field: WaveField; look: WaveLook;
  farField: WaveField;
  /** Particle emitters reuse one result per game; no per-bank GPU readback. */
  sampleWake(x: number, z: number, distance: number, out: WakeSample): WakeSample;
  /** Per frame: the window follows the camera. */
  follow: (cam: THREE.Camera) => void;
  /** Per frame, after the physics, while a race runs: every pod close over a lake presses the water under its engine banks. */
  press: (pods: PodState[], td: TrackData) => void;
  /** Per frame, after it: the waves run, then the upload. */
  settle: (dt: number, weather?: WindForcing) => void;
}

interface WakeSample { height: number; foam: number }

/** `level` = the graphics setting „Dynamischer Boden und Wasser" (1 | 2). */
export function buildWaterDeck(level: number, disp: { dispose: () => void }[]): WaterDeck | null {
  const grid = waveGrid(level); if (!grid) return null;
  // A coarse wake cascade follows the race pack. Keep the 50 cm near grid for
  // drops and the camera pod; no rain simulation on the remote grid.
  const near = cascade(new WaveField(grid.n, grid.cell), WAVE_AHEAD, WAVE_FADE, disp);
  const far = cascade(new WaveField(level > 1 ? 256 : 192, 2), level > 1 ? 146 : 102, [191, 386], disp);
  return {
    field: near.field, farField: far.field,
    sampleWake(x, z, distance, out) {
      // Match the rendered crossfade. Summing the fields unweighted would
      // double the wake close to the camera, where both grids contain it.
      const a = near.weight(x, z, distance);
      const b = (1 - a) * far.weight(x, z, distance);
      out.height = a ? near.field.at(x, z) * a : 0;
      out.foam = a ? near.field.foamAt(x, z) * a : 0;
      if (b) {
        out.height += b * far.field.at(x, z);
        out.foam += b * far.field.foamAt(x, z);
      }
      return out;
    },
    follow(cam) { near.follow(cam); far.follow(cam); },
    press(pods, td) { near.press(pods, td); far.press(pods, td); },
    settle(dt, weather) { near.settle(dt, weather); far.settle(dt); },
    look: {
      ripple(x, d) {
        const outer = oneMinus(near.fade(x, d));
        const a = near.look.ripple(x, d), b = far.rippleGated(x, d, outer);
        return { grad: a.grad.add(b.grad), h: a.h.add(b.h), foam: a.foam.add(b.foam) };
      },
      lift: (x, d) => near.look.lift(x, d).add(far.look.lift(x, d).mul(oneMinus(near.fade(x, d)))),
    },
  };
}

function cascade(field: WaveField, ahead: number, range: [number, number], disp: { dispose: () => void }[]) {
  const wake = new WakeLayer('water', field.cell), { n, cell, size } = field, half = size / 2;
  const tex = new THREE.DataTexture(field.bytes, n, n, THREE.RGFormat, THREE.UnsignedByteType);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false;
  tex.colorSpace = THREE.NoColorSpace; tex.needsUpdate = true; field.dirty = false;
  disp.push(tex);
  const centre: N = uniform(new THREE.Vector2(0, 0));
  // (the window moves in steps of WAVE_SNAP: around the point the camera asked for it reaches at least half − WAVE_SNAP / 2; the
  //  waves themselves are swallowed over the last 6 m – the fade ends before that)
  const edge0 = half - WAVE_SNAP / 2 - 22, edge1 = half - WAVE_SNAP / 2 - 8, toM = (255 / 127) * WAVE_RANGE;
  const fade = (wxz: N, dist: N): N => {
    const d: N = abs(wxz.sub(centre));
    return oneMinus(smoothstep(edge0, edge1, max(d.x, d.y))).mul(oneMinus(smoothstep(range[0], range[1], dist)));
  };
  function weight(x: number, z: number, distance: number) {
    const edge = Math.max(Math.abs(x - centre.value.x), Math.abs(z - centre.value.y));
    return (1 - THREE.MathUtils.smoothstep(edge, edge0, edge1)) *
      (1 - THREE.MathUtils.smoothstep(distance, range[0], range[1]));
  }
  const rippleGated = (wxz: N, dist: N, gate?: N) => {
    // Lossless early-out: `tex` has no mipmaps (`.level(0)` is identical); skip 5 reads outside the active wake band.
    const res = Fn(() => {
      const k0 = fade(wxz, dist), k = gate ? k0.mul(gate) : k0;
      const out = vec4(0.0).toVar();
      If(k.greaterThan(0.001), () => {
        const uvF: N = wxz.div(size), e = 1 / n;
        const s0: N = texture(tex, uvF).level(0);
        const hx: N = texture(tex, uvF.add(vec2(e, 0))).level(0).r, hz: N = texture(tex, uvF.add(vec2(0, e))).level(0).r;
        const bx: N = texture(tex, uvF.sub(vec2(e, 0))).level(0).r, bz: N = texture(tex, uvF.sub(vec2(0, e))).level(0).r;
        const foam = s0.g.add(max(float(0), s0.r.mul(4).sub(hx.add(hz).add(bx).add(bz))).mul(0.28));
        out.assign(vec4(vec2(hx.sub(bx), hz.sub(bz)).mul(toM / (2*cell)).mul(k), s0.r.sub(128 / 255).mul(toM).mul(k), foam.mul(k)));
      });
      return out;
    })();
    return { grad: res.xy, h: res.z, foam: res.w };
  };
  const ripple = (wxz: N, dist: N) => rippleGated(wxz, dist);
  const lift = (wxz: N, dist: N): N => texture(tex, wxz.div(size)).level(0).r.sub(128 / 255).mul(toM).mul(fade(wxz, dist));
  const dir = new THREE.Vector3();
  return {
    field, fade, weight, rippleGated, look: { ripple, lift },
    follow: (cam: THREE.Camera) => {
      cam.getWorldDirection(dir); // (not normalised on the ground: a camera that looks down has its water close by)
      const x = cam.position.x + dir.x * ahead, z = cam.position.z + dir.z * ahead;
      centre.value.set(x, z); field.moveTo(x, z);
    },
    press: (pods: PodState[], td: TrackData) => { wake.step(pods, td, field); },
    settle: (dt: number, weather?: WindForcing) => { field.step(dt, weather); if (field.dirty) { tex.needsUpdate = true; field.dirty = false; } },
  };
}
